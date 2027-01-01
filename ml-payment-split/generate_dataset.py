"""Script to generate 1,000 realistic, schema-valid PayShield dispute records."""
import random
from datetime import datetime, timedelta, timezone
import pandas as pd
import numpy as np

from data_schema import ALLOWED_CATEGORIES, TRAINING_COLUMNS

def generate_1000_disputes(output_path="payshield_resolved_disputes.csv", seed=42):
    random.seed(seed)
    np.random.seed(seed)
    
    num_records = 1000
    num_projects = 50
    categories = sorted(list(ALLOWED_CATEGORIES))
    
    base_time = datetime(2026, 1, 1, 10, 0, 0, tzinfo=timezone.utc)
    records = []
    
    for i in range(1, num_records + 1):
        dispute_id = f"DISP-{i:04d}"
        proj_idx = (i % num_projects) + 1
        project_id = f"PROJ-{proj_idx:03d}"
        
        # Chronological progression across projects
        opened_days = (i / num_records) * 180 + random.uniform(0, 0.5)
        opened_at = base_time + timedelta(days=opened_days, hours=random.randint(0, 12))
        resolution_hours = random.randint(12, 120)
        resolved_at = opened_at + timedelta(hours=resolution_hours)
        
        category = random.choice(categories)
        milestone_amount = round(float(random.choice([300, 500, 800, 1200, 2000, 3500, 5000, 7500, 10000])), 2)
        
        client_rating = round(random.uniform(2.0, 5.0), 1)
        freelancer_rating = round(random.uniform(2.0, 5.0), 1)
        client_prev_disputes = random.choices([0, 1, 2, 3, 4], weights=[0.5, 0.25, 0.15, 0.07, 0.03])[0]
        freelancer_prev_disputes = random.choices([0, 1, 2, 3], weights=[0.6, 0.25, 0.1, 0.05])[0]
        reviewer_count = random.randint(1, 4)
        
        if category == "no_submission":
            work_submitted = 0
            work_quality_score = 0.0
            milestone_completion = 0.0
            delay_days = round(random.uniform(1.0, 15.0), 1)
            evidence_strength = round(random.uniform(1.0, 8.0), 1)
            communication_score = round(random.uniform(1.0, 6.0), 1)
        elif category == "delay":
            work_submitted = 1
            delay_days = round(random.uniform(3.0, 25.0), 1)
            milestone_completion = round(random.uniform(70.0, 100.0), 1)
            work_quality_score = round(random.uniform(5.0, 9.5), 1)
            evidence_strength = round(random.uniform(4.0, 9.0), 1)
            communication_score = round(random.uniform(3.0, 8.0), 1)
        elif category == "quality_issue":
            work_submitted = 1
            delay_days = round(random.uniform(0.0, 7.0), 1)
            milestone_completion = round(random.uniform(50.0, 100.0), 1)
            work_quality_score = round(random.uniform(1.0, 5.5), 1)
            evidence_strength = round(random.uniform(5.0, 9.5), 1)
            communication_score = round(random.uniform(2.0, 7.0), 1)
        elif category == "partial_work":
            work_submitted = 1
            delay_days = round(random.uniform(0.0, 10.0), 1)
            milestone_completion = round(random.uniform(20.0, 75.0), 1)
            work_quality_score = round(random.uniform(4.0, 8.5), 1)
            evidence_strength = round(random.uniform(4.0, 8.5), 1)
            communication_score = round(random.uniform(3.0, 8.5), 1)
        elif category == "client_false_claim":
            work_submitted = 1
            delay_days = round(random.uniform(0.0, 3.0), 1)
            milestone_completion = round(random.uniform(85.0, 100.0), 1)
            work_quality_score = round(random.uniform(7.5, 10.0), 1)
            evidence_strength = round(random.uniform(7.0, 10.0), 1)
            communication_score = round(random.uniform(6.0, 10.0), 1)
        else: # communication_breakdown or scope_disagreement
            work_submitted = random.choice([0, 1])
            delay_days = round(random.uniform(0.0, 12.0), 1)
            if work_submitted:
                milestone_completion = round(random.uniform(30.0, 90.0), 1)
                work_quality_score = round(random.uniform(3.0, 8.0), 1)
            else:
                milestone_completion = 0.0
                work_quality_score = 0.0
            evidence_strength = round(random.uniform(2.0, 8.0), 1)
            communication_score = round(random.uniform(1.0, 5.0), 1)

        # Non-linear realistic resolution formula
        if work_submitted == 0:
            target_base = 0.0
        else:
            # Interactive non-linear weighting between completion, quality, evidence, and ratings
            quality_factor = (work_quality_score / 10.0) ** 1.2
            evidence_factor = (evidence_strength / 10.0) ** 0.9
            
            raw_payout = milestone_completion * (0.6 * quality_factor + 0.4 * evidence_factor)
            
            # Penalties and bonuses
            delay_penalty = min(delay_days * 1.8, 30.0)
            comm_bonus = (communication_score - 5.0) * 1.5
            rating_diff = (freelancer_rating - client_rating) * 2.0
            history_adj = (client_prev_disputes - freelancer_prev_disputes) * 2.0
            
            if category == "client_false_claim":
                raw_payout += 12.0
            elif category == "quality_issue":
                raw_payout *= 0.85
            elif category == "delay":
                raw_payout -= delay_penalty
                
            target_base = raw_payout + comm_bonus + rating_diff + history_adj
            
        noise = np.random.normal(0, 2.0)
        target = round(float(np.clip(target_base + noise, 0.0, 100.0)), 2)
        
        record = {
            "dispute_id": dispute_id,
            "project_id": project_id,
            "opened_at": opened_at.strftime("%Y-%m-%dT%H:%M:%SZ"),
            "resolved_at": resolved_at.strftime("%Y-%m-%dT%H:%M:%SZ"),
            "dispute_category": category,
            "milestone_amount": milestone_amount,
            "delay_days": delay_days,
            "work_submitted": work_submitted,
            "evidence_strength": evidence_strength,
            "work_quality_score": work_quality_score,
            "milestone_completion": milestone_completion,
            "communication_score": communication_score,
            "client_rating_before_dispute": client_rating,
            "freelancer_rating_before_dispute": freelancer_rating,
            "client_previous_disputes": client_prev_disputes,
            "freelancer_previous_disputes": freelancer_prev_disputes,
            "freelancer_payment_percent": target,
            "resolution_source": "production_dispute",
            "reviewer_count": reviewer_count
        }
        records.append(record)
        
    df = pd.DataFrame(records)
    df = df.sort_values("resolved_at").reset_index(drop=True)
    df.to_csv(output_path, index=False)
    print(f"Successfully generated {len(df)} records in {output_path}")

if __name__ == "__main__":
    generate_1000_disputes()
