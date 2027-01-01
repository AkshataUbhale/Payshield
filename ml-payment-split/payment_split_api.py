"""Decision-support API. It never performs or authorizes a payment."""
from __future__ import annotations

import json
import os
from pathlib import Path

import joblib
import pandas as pd
from flask import Flask, jsonify, render_template, request

from data_schema import FEATURE_COLUMNS, rule_based_prediction, validate_prediction

BASE_DIR = Path(__file__).resolve().parent
ARTIFACT_DIR = BASE_DIR / "artifacts"
MODEL_PATH = ARTIFACT_DIR / "payment_split_pipeline.joblib"
METADATA_PATH = ARTIFACT_DIR / "payment_split_model_metadata.json"


def load_artifacts():
    if not MODEL_PATH.exists() or not METADATA_PATH.exists():
        return None, None
    try:
        return joblib.load(MODEL_PATH), json.loads(METADATA_PATH.read_text(encoding="utf-8"))
    except Exception:
        return None, None


def create_app() -> Flask:
    app = Flask(__name__)
    model, metadata = load_artifacts()

    @app.get("/")
    def index():
        return render_template("index.html")

    @app.get("/health")
    def health():
        return jsonify({"status": "ok", "model_loaded": model is not None, "fallback_available": True})

    @app.get("/model-info")
    def model_info():
        if metadata is None:
            return jsonify({
                "model_loaded": False,
                "mode": "rule_based_fallback",
                "message": "Real resolved PayShield disputes are required before model training.",
            })
        return jsonify({"model_loaded": True, **metadata})

    @app.post("/predict")
    def predict():
        try:
            features = validate_prediction(request.get_json(silent=True))
        except ValueError as error:
            return jsonify({"success": False, "message": str(error)}), 400

        warnings = ["Decision support only; a human reviewer must approve the final split."]
        raw_prediction = rule_based_prediction(features)
        model_version = "rule-fallback-1.0.0"
        used_model = False
        interval = {"lower": max(0.0, raw_prediction - 20), "upper": min(100.0, raw_prediction + 20), "coverage": None}

        if model is not None and metadata is not None:
            try:
                raw_prediction = float(model.predict(pd.DataFrame([features], columns=FEATURE_COLUMNS))[0])
                residual = float(metadata.get("prediction_interval_residual", 20.0))
                interval = {
                    "lower": max(0.0, raw_prediction - residual),
                    "upper": min(100.0, raw_prediction + residual),
                    "coverage": 0.90,
                }
                model_version = metadata["model_version"]
                used_model = True
            except Exception:
                warnings.append("Model inference unavailable; rule-based recommendation used.")
        else:
            warnings.append("No production model is loaded because sufficient real reviewed disputes are not available.")

        prediction = round(max(0.0, min(100.0, raw_prediction)), 2)
        return jsonify({
            "success": True,
            "model_version": model_version,
            "recommendation_type": "random_forest" if used_model else "rule_based",
            "freelancer_payment_percent": prediction,
            "client_refund_percent": round(100.0 - prediction, 2),
            "prediction_interval": {key: round(value, 2) if isinstance(value, float) else value for key, value in interval.items()},
            "review_required": True,
            "warnings": warnings,
        })

    @app.errorhandler(500)
    def internal_error(_error):
        return jsonify({"success": False, "message": "Internal prediction service error"}), 500

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.getenv("PORT", "8000")), debug=False)
