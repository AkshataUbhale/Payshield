"""Validation shared by PayShield training and inference."""
from __future__ import annotations

from typing import Any

ALLOWED_CATEGORIES = {
    "delay", "quality_issue", "no_submission", "partial_work",
    "scope_disagreement", "client_false_claim", "communication_breakdown",
}
ALLOWED_SOURCES = {"production_dispute", "expert_labeled", "synthetic_test"}

FEATURE_COLUMNS = [
    "dispute_category", "milestone_amount", "delay_days", "work_submitted",
    "evidence_strength", "work_quality_score", "milestone_completion",
    "communication_score", "client_rating_before_dispute",
    "freelancer_rating_before_dispute", "client_previous_disputes",
    "freelancer_previous_disputes",
]
NUMERIC_FEATURES = [column for column in FEATURE_COLUMNS if column != "dispute_category"]
CATEGORICAL_FEATURES = ["dispute_category"]
TRAINING_COLUMNS = [
    "dispute_id", "project_id", "opened_at", "resolved_at", *FEATURE_COLUMNS,
    "freelancer_payment_percent", "resolution_source", "reviewer_count",
]
PII_COLUMNS = {"name", "email", "wallet", "wallet_address", "public_key", "client_pubkey", "freelancer_pubkey"}

RANGES = {
    "milestone_amount": (0, None), "delay_days": (0, None),
    "work_submitted": (0, 1), "evidence_strength": (0, 10),
    "work_quality_score": (0, 10), "milestone_completion": (0, 100),
    "communication_score": (0, 10), "client_rating_before_dispute": (0, 5),
    "freelancer_rating_before_dispute": (0, 5), "client_previous_disputes": (0, None),
    "freelancer_previous_disputes": (0, None),
}


def validate_prediction(payload: Any) -> dict[str, Any]:
    if not isinstance(payload, dict):
        raise ValueError("JSON body must be an object")
    unknown = sorted(set(payload) - set(FEATURE_COLUMNS))
    missing = sorted(set(FEATURE_COLUMNS) - set(payload))
    if unknown:
        raise ValueError(f"Unknown fields: {', '.join(unknown)}")
    if missing:
        raise ValueError(f"Missing fields: {', '.join(missing)}")
    category = payload["dispute_category"]
    if category not in ALLOWED_CATEGORIES:
        raise ValueError(f"Invalid dispute_category; allowed: {', '.join(sorted(ALLOWED_CATEGORIES))}")
    clean = {"dispute_category": category}
    for field, (minimum, maximum) in RANGES.items():
        value = payload[field]
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            raise ValueError(f"{field} must be numeric")
        if value < minimum or (maximum is not None and value > maximum):
            upper = f" and {maximum}" if maximum is not None else ""
            raise ValueError(f"{field} must be between {minimum}{upper}")
        clean[field] = float(value)
    clean["work_submitted"] = int(clean["work_submitted"])
    return clean


def rule_based_prediction(features: dict[str, Any]) -> float:
    completion = float(features["milestone_completion"])
    quality = float(features["work_quality_score"]) * 10
    evidence = float(features["evidence_strength"]) * 10
    communication = float(features["communication_score"]) * 10
    score = 0.50 * completion + 0.20 * quality + 0.15 * evidence + 0.15 * communication
    if not features["work_submitted"]:
        score = min(score, 10)
    score -= min(float(features["delay_days"]) * 1.5, 25)
    if features["dispute_category"] == "client_false_claim":
        score += 10
    return max(0.0, min(100.0, score))

