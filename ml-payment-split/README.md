# PayShield ML Payment-Split Service

This Flask service provides decision support for dispute reviewers. It never releases or refunds funds.

## Local setup

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
```

From the repository root:

```bash
npm run dev:ml
npm run test:ml
```

The service exposes `GET /health`, `GET /model-info`, and `POST /predict`. Without approved model artifacts, `/predict` deliberately uses the documented rule fallback and reports that human review is required.

## Real-data workflow

1. An administrator records the human-approved final split through the dispute-resolution form.
2. Export PII-free closed disputes with `npm run export:resolved-disputes -w backend`.
3. Review `payshield_resolved_disputes.csv` and run `npm run train:ml`.

Training refuses missing data, synthetic-only data, fewer than 30 production resolutions, invalid schemas, leakage-prone splits, or a Random Forest that does not outperform both baselines.

Projects whose ID starts with `DEMO-` or whose title starts with `[DEMO]` are blocked from production resolution records and excluded again during export. A dispute must have a stored ML feature snapshot and a non-empty human rationale before it can become a training record.

Successful training writes the fitted pipeline, metadata, metrics, feature importance, learning curve, model card, and data card to `ml-payment-split/artifacts/`. Restart the ML service after training so it loads the newly promoted model.
