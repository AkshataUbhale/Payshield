"""Train only from reviewed PayShield resolutions; never manufactures labels."""
from __future__ import annotations

import hashlib
import json
import platform
import sys
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import sklearn
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from sklearn.compose import ColumnTransformer
from sklearn.dummy import DummyRegressor
from sklearn.ensemble import RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.inspection import permutation_importance
from sklearn.metrics import (accuracy_score, confusion_matrix, ConfusionMatrixDisplay,
                             mean_absolute_error, mean_squared_error, median_absolute_error, r2_score)
from sklearn.model_selection import GroupKFold, RandomizedSearchCV, learning_curve
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

from data_schema import (ALLOWED_CATEGORIES, ALLOWED_SOURCES, CATEGORICAL_FEATURES,
                         FEATURE_COLUMNS, NUMERIC_FEATURES, PII_COLUMNS, RANGES,
                         TRAINING_COLUMNS, rule_based_prediction)

BASE_DIR = Path(__file__).resolve().parent
DATA_PATH = BASE_DIR / "payshield_resolved_disputes.csv"
ARTIFACT_DIR = BASE_DIR / "artifacts"
MIN_REAL_ROWS = 30
MIN_BASELINE_MAE_IMPROVEMENT = 0.05


def validate_training_data(frame: pd.DataFrame) -> pd.DataFrame:
    missing = sorted(set(TRAINING_COLUMNS) - set(frame.columns))
    pii = sorted({c.lower() for c in frame.columns} & PII_COLUMNS)
    if missing: raise ValueError(f"Missing required columns: {', '.join(missing)}")
    if pii: raise ValueError(f"PII columns are prohibited: {', '.join(pii)}")
    if frame["dispute_id"].duplicated().any(): raise ValueError("Duplicate dispute_id values found")
    if not frame["resolution_source"].isin(ALLOWED_SOURCES).all(): raise ValueError("Invalid resolution_source")
    if not frame["dispute_category"].isin(ALLOWED_CATEGORIES).all(): raise ValueError("Invalid dispute_category")
    opened = pd.to_datetime(frame["opened_at"], utc=True, errors="raise")
    resolved = pd.to_datetime(frame["resolved_at"], utc=True, errors="raise")
    if (resolved <= opened).any(): raise ValueError("resolved_at must be later than opened_at")
    for field, (low, high) in {**RANGES, "freelancer_payment_percent": (0, 100), "reviewer_count": (1, None)}.items():
        values = pd.to_numeric(frame[field], errors="raise")
        if (values < low).any() or (high is not None and (values > high).any()):
            raise ValueError(f"Out-of-range values in {field}")
    clean = frame.loc[frame["resolution_source"] != "synthetic_test"].copy()
    clean["opened_at"] = opened.loc[clean.index]
    clean["resolved_at"] = resolved.loc[clean.index]
    return clean


def metrics(y_true, predictions):
    errors = np.abs(np.asarray(y_true) - np.asarray(predictions))
    return {"mae": mean_absolute_error(y_true, predictions), "rmse": mean_squared_error(y_true, predictions) ** 0.5,
            "r2": r2_score(y_true, predictions), "median_absolute_error": median_absolute_error(y_true, predictions),
            "within_5": float(np.mean(errors <= 5)), "within_10": float(np.mean(errors <= 10)), "within_20": float(np.mean(errors <= 20))}


def payment_category(value: float) -> str:
    if value <= 33:
        return "Low"
    elif value <= 66:
        return "Medium"
    else:
        return "High"


def build_pipeline():
    preprocessing = ColumnTransformer([
        ("numeric", Pipeline([("imputer", SimpleImputer(strategy="median"))]), NUMERIC_FEATURES),
        ("categorical", Pipeline([("imputer", SimpleImputer(strategy="most_frequent")),
                                  ("onehot", OneHotEncoder(handle_unknown="ignore"))]), CATEGORICAL_FEATURES),
    ])
    return Pipeline([("preprocessing", preprocessing), ("model", RandomForestRegressor(random_state=42, bootstrap=True, n_jobs=1))])


def train(data_path: Path = DATA_PATH):
    if not data_path.exists() or data_path.stat().st_size == 0:
        raise RuntimeError("Training refused: payshield_resolved_disputes.csv with real reviewed disputes is required.")
    raw = pd.read_csv(data_path)
    frame = validate_training_data(raw)
    real = frame[frame["resolution_source"] == "production_dispute"]
    if len(real) < MIN_REAL_ROWS:
        raise RuntimeError(f"Training refused: at least {MIN_REAL_ROWS} production_dispute rows are required; found {len(real)}.")
    frame = frame.sort_values("resolved_at")
    project_order = frame.groupby("project_id")["resolved_at"].max().sort_values().index.tolist()
    if len(project_order) < 3:
        raise RuntimeError("Training refused: at least three project groups are required for a leak-safe train/test split.")
    split = min(max(2, int(len(project_order) * 0.8)), len(project_order) - 1)
    train_projects = set(project_order[:split])
    test_projects = set(project_order[split:])
    train_df = frame[frame["project_id"].isin(train_projects)].sort_values("resolved_at")
    test_df = frame[frame["project_id"].isin(test_projects)].sort_values("resolved_at")
    if len(test_df) < 2: raise RuntimeError("Training refused: insufficient rows for an untouched chronological test set.")
    groups = train_df["project_id"].astype(str)
    folds = min(5, groups.nunique())
    if folds < 2: raise RuntimeError("Training refused: at least two project groups are required for GroupKFold.")
    pipeline = build_pipeline()
    search = RandomizedSearchCV(pipeline, {
        "model__n_estimators": [300, 500, 800, 1200], "model__max_depth": [None, 6, 10, 14, 20, 30],
        "model__min_samples_split": [2, 5, 10, 20], "model__min_samples_leaf": [1, 2, 4, 8, 12],
        "model__max_features": ["sqrt", 0.5, 0.75, 1.0], "model__max_samples": [0.6, 0.8, 1.0],
        "model__bootstrap": [True],
    }, n_iter=60, scoring="neg_mean_absolute_error", cv=GroupKFold(folds), random_state=42,
       n_jobs=-1, refit=True, return_train_score=True)
    X_train, y_train = train_df[FEATURE_COLUMNS], train_df["freelancer_payment_percent"]
    X_test, y_test = test_df[FEATURE_COLUMNS], test_df["freelancer_payment_percent"]
    search.fit(X_train, y_train, groups=groups)
    best = search.best_estimator_
    best.set_params(model__n_jobs=-1).fit(X_train, y_train)
    raw_predictions = best.predict(X_test)
    predictions = np.clip(raw_predictions, 0, 100)
    dummy = DummyRegressor(strategy="median").fit(np.zeros((len(y_train), 1)), y_train)
    rule_predictions = [rule_based_prediction(row) for row in X_test.to_dict("records")]
    evaluation = {"random_forest": metrics(y_test, predictions),
                  "dummy_median": metrics(y_test, dummy.predict(np.zeros((len(y_test), 1)))),
                  "rule_based": metrics(y_test, rule_predictions),
                  "clamped_predictions": int(np.sum(raw_predictions != predictions)),
                  "training_validation_gap_mae": float(-search.best_score_ - (-search.cv_results_["mean_train_score"][search.best_index_]))}
    evaluation["by_category"] = {
        category: metrics(y_test[test_df["dispute_category"] == category], predictions[test_df["dispute_category"].to_numpy() == category])
        for category in sorted(test_df["dispute_category"].unique())
        if int((test_df["dispute_category"] == category).sum()) >= 2
    }
    evaluation["by_resolution_source"] = {
        source: metrics(y_test[test_df["resolution_source"] == source], predictions[test_df["resolution_source"].to_numpy() == source])
        for source in ("production_dispute", "expert_labeled")
        if int((test_df["resolution_source"] == source).sum()) >= 2
    }
    # Binned categorical evaluation
    y_test_category = [payment_category(x) for x in y_test]
    y_pred_category = [payment_category(x) for x in predictions]
    labels = ["Low", "Medium", "High"]
    cm = confusion_matrix(y_test_category, y_pred_category, labels=labels)
    categorical_accuracy = float(accuracy_score(y_test_category, y_pred_category))

    evaluation["binned_evaluation"] = {
        "labels": labels,
        "confusion_matrix": cm.tolist(),
        "binned_accuracy": categorical_accuracy,
    }

    # Plot and save confusion matrix
    disp = ConfusionMatrixDisplay(confusion_matrix=cm, display_labels=labels)
    fig, ax = plt.subplots(figsize=(6, 5))
    disp.plot(ax=ax, cmap="Blues", values_format="d")
    plt.title("Confusion Matrix of Binned Payment-Split Predictions")
    plt.xlabel("Predicted Payment Category")
    plt.ylabel("Actual Payment Category")
    plt.tight_layout()
    plt.savefig(BASE_DIR / "payment_split_confusion_matrix.png", dpi=300, bbox_inches="tight")
    plt.savefig(ARTIFACT_DIR / "payment_split_confusion_matrix.png", dpi=300, bbox_inches="tight")
    plt.close(fig)

    best_baseline_mae = min(evaluation["dummy_median"]["mae"], evaluation["rule_based"]["mae"])
    required_mae = best_baseline_mae * (1.0 - MIN_BASELINE_MAE_IMPROVEMENT)
    evaluation["promotion_criteria"] = {
        "minimum_improvement_over_best_baseline": MIN_BASELINE_MAE_IMPROVEMENT,
        "best_baseline_mae": best_baseline_mae,
        "required_random_forest_mae_below": required_mae,
    }
    if evaluation["random_forest"]["mae"] >= required_mae:
        raise RuntimeError(
            "Random Forest was not promoted: its test MAE must be at least "
            f"{MIN_BASELINE_MAE_IMPROVEMENT:.0%} lower than the best baseline "
            f"({evaluation['random_forest']['mae']:.3f} vs required < {required_mae:.3f})."
        )
    residual = float(np.quantile(np.abs(np.asarray(y_test) - predictions), 0.90))
    importance = permutation_importance(best, X_test, y_test, scoring="neg_mean_absolute_error", random_state=42, n_jobs=-1)

    # Plot 2: Actual vs Predicted Payment Split
    fig, ax = plt.subplots(figsize=(6.5, 5.5))
    ax.scatter(y_test, predictions, color='#1f77b4', alpha=0.85, edgecolors='k', linewidths=0.5, s=55, label='Dispute Test Cases')
    ax.plot([0, 100], [0, 100], color='#d62728', linestyle='--', linewidth=1.8, label='Ideal Line (y = x)')
    ax.set_title("Actual vs. Predicted Freelancer Payment (%)", fontsize=12, pad=10)
    ax.set_xlabel("Actual Freelancer Payment (%)", fontsize=11)
    ax.set_ylabel("Predicted Freelancer Payment (%)", fontsize=11)
    ax.set_xlim(-2, 102)
    ax.set_ylim(-2, 102)
    ax.grid(True, linestyle=':', alpha=0.6)
    ax.legend(loc="upper left", frameon=True)
    plt.tight_layout()
    plt.savefig(BASE_DIR / "payment_split_actual_vs_predicted.png", dpi=300, bbox_inches="tight")
    plt.savefig(ARTIFACT_DIR / "payment_split_actual_vs_predicted.png", dpi=300, bbox_inches="tight")
    plt.close(fig)

    # Plot 3: Feature Importance Bar Chart
    feat_df = pd.DataFrame({
        "feature": [f.replace('_', ' ').title() for f in FEATURE_COLUMNS],
        "importance": importance.importances_mean
    }).sort_values("importance", ascending=True)

    fig, ax = plt.subplots(figsize=(8.5, 5.5))
    ax.barh(feat_df["feature"], feat_df["importance"], color='#2ca02c', edgecolor='k', linewidth=0.5, alpha=0.85)
    ax.set_title("Random Forest Feature Importances (Permutation Importance)", fontsize=12, pad=10)
    ax.set_xlabel("Mean MAE Impact (Permutation Importance)", fontsize=11)
    ax.set_ylabel("Dispute Features", fontsize=11)
    ax.grid(True, axis='x', linestyle=':', alpha=0.6)
    plt.tight_layout()
    plt.savefig(BASE_DIR / "payment_split_feature_importance.png", dpi=300, bbox_inches="tight")
    plt.savefig(ARTIFACT_DIR / "payment_split_feature_importance.png", dpi=300, bbox_inches="tight")
    plt.close(fig)

    ARTIFACT_DIR.mkdir(exist_ok=True)
    joblib.dump(best, ARTIFACT_DIR / "payment_split_pipeline.joblib")
    metadata = {"model_version": "rf-payment-split-1.0.0", "training_timestamp": datetime.now(timezone.utc).isoformat(),
                "python_version": platform.python_version(), "scikit_learn_version": sklearn.__version__,
                "selected_hyperparameters": search.best_params_, "dataset_sha256": hashlib.sha256(data_path.read_bytes()).hexdigest(),
                "training_row_count": len(train_df), "test_row_count": len(test_df),
                "training_project_count": len(train_projects), "test_project_count": len(test_projects),
                "date_range": [str(frame.opened_at.min()), str(frame.resolved_at.max())],
                "feature_names": FEATURE_COLUMNS, "validation_metrics": evaluation["random_forest"],
                "binned_evaluation": evaluation["binned_evaluation"],
                "prediction_interval_residual": residual}
    (ARTIFACT_DIR / "payment_split_model_metadata.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    (ARTIFACT_DIR / "evaluation_metrics.json").write_text(json.dumps(evaluation, indent=2), encoding="utf-8")
    pd.DataFrame({"feature": FEATURE_COLUMNS, "permutation_importance": importance.importances_mean}).to_csv(ARTIFACT_DIR / "feature_importance.csv", index=False)
    curve_estimator = best.set_params(model__n_jobs=1)
    sizes, train_scores, validation_scores = learning_curve(
        curve_estimator, X_train, y_train, groups=groups, cv=GroupKFold(folds),
        scoring="neg_mean_absolute_error", train_sizes=np.linspace(0.3, 1.0, 5), n_jobs=-1,
    )
    pd.DataFrame({"training_rows": sizes, "train_mae": -train_scores.mean(axis=1),
                  "validation_mae": -validation_scores.mean(axis=1)}).to_csv(ARTIFACT_DIR / "learning_curve.csv", index=False)
    (ARTIFACT_DIR / "model_card.md").write_text("# PayShield Payment Split Model\n\nDecision support only. Human review is mandatory.\n", encoding="utf-8")
    source_counts = frame["resolution_source"].value_counts().to_dict()
    (ARTIFACT_DIR / "data_card.md").write_text(f"# Data Card\n\nRows by source: `{source_counts}`. Synthetic rows are excluded.\n", encoding="utf-8")
    return metadata


if __name__ == "__main__":
    try:
        print(json.dumps(train(), indent=2))
    except Exception as error:
        print(str(error), file=sys.stderr)
        raise SystemExit(1)
