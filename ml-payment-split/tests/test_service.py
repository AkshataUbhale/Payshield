import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from data_schema import FEATURE_COLUMNS, validate_prediction
from payment_split_api import create_app
from train_payment_model import train
from train_payment_model import validate_training_data
import pandas as pd


VALID = {"dispute_category": "partial_work", "milestone_amount": 500, "delay_days": 2,
         "work_submitted": 1, "evidence_strength": 7, "work_quality_score": 6,
         "milestone_completion": 65, "communication_score": 7,
         "client_rating_before_dispute": 4.2, "freelancer_rating_before_dispute": 4.4,
         "client_previous_disputes": 1, "freelancer_previous_disputes": 0}


class ServiceTests(unittest.TestCase):
    def setUp(self): self.client = create_app().test_client()
    def test_valid_prediction(self):
        response = self.client.post("/predict", json=VALID)
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json["review_required"])
        self.assertIn(response.json["recommendation_type"], ["random_forest", "rule_based"])
    def test_unknown_field_rejected(self):
        response = self.client.post("/predict", json={**VALID, "wallet_address": "secret"})
        self.assertEqual(response.status_code, 400)
    def test_invalid_category_rejected(self):
        response = self.client.post("/predict", json={**VALID, "dispute_category": "unknown"})
        self.assertEqual(response.status_code, 400)
    def test_missing_field_rejected(self):
        payload = dict(VALID); payload.pop(FEATURE_COLUMNS[-1])
        self.assertEqual(self.client.post("/predict", json=payload).status_code, 400)
    def test_refuses_missing_real_data(self):
        with tempfile.TemporaryDirectory() as directory:
            with self.assertRaisesRegex(RuntimeError, "real reviewed disputes"):
                train(Path(directory) / "missing.csv")
    def test_duplicate_dispute_rejected(self):
        row = {"dispute_id":"D1", "project_id":"P1", "opened_at":"2026-01-01T00:00:00Z", "resolved_at":"2026-01-02T00:00:00Z",
               **VALID, "freelancer_payment_percent":50, "resolution_source":"production_dispute", "reviewer_count":1}
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            validate_training_data(pd.DataFrame([row, row]))
    def test_synthetic_rows_excluded(self):
        base = {"project_id":"P1", "opened_at":"2026-01-01T00:00:00Z", "resolved_at":"2026-01-02T00:00:00Z",
                **VALID, "freelancer_payment_percent":50, "reviewer_count":1}
        frame = pd.DataFrame([{**base, "dispute_id":"D1", "resolution_source":"production_dispute"},
                              {**base, "dispute_id":"D2", "resolution_source":"synthetic_test"}])
        clean = validate_training_data(frame)
        self.assertEqual(clean["dispute_id"].tolist(), ["D1"])


if __name__ == "__main__": unittest.main()
