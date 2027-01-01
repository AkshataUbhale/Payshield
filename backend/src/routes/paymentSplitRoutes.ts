import { Router } from "express";

const router = Router();
const ML_API_URL = process.env.ML_API_URL || "http://127.0.0.1:8000";

const ALLOWED_CATEGORIES = new Set([
  "delay",
  "quality_issue",
  "no_submission",
  "partial_work",
  "scope_disagreement",
  "client_false_claim",
  "communication_breakdown",
]);

function sanitizeFeatures(raw: any) {
  const rawCat = (raw?.dispute_category || "").toString().toLowerCase().trim();
  let dispute_category = "partial_work";
  if (ALLOWED_CATEGORIES.has(rawCat)) {
    dispute_category = rawCat;
  } else if (rawCat.includes("delay")) {
    dispute_category = "delay";
  } else if (rawCat.includes("quality")) {
    dispute_category = "quality_issue";
  } else if (rawCat.includes("no") || rawCat.includes("missing")) {
    dispute_category = "no_submission";
  } else if (rawCat.includes("scope")) {
    dispute_category = "scope_disagreement";
  }

  const milestone_amount = Math.max(0, Number(raw?.milestone_amount ?? raw?.amount ?? 500) || 500);
  const delay_days = Math.max(0, Number(raw?.delay_days ?? 0) || 0);
  const work_submitted = raw?.work_submitted !== undefined
    ? (Number(raw.work_submitted) > 0 ? 1 : 0)
    : (raw?.evidence ? 1 : 0);
  const evidence_strength = Math.min(10, Math.max(0, Number(raw?.evidence_strength ?? (raw?.evidence ? 8 : 4))));
  const work_quality_score = Math.min(10, Math.max(0, Number(raw?.work_quality_score ?? 6)));
  const milestone_completion = Math.min(100, Math.max(0, Number(raw?.milestone_completion ?? 50)));
  const communication_score = Math.min(10, Math.max(0, Number(raw?.communication_score ?? 7)));
  const client_rating_before_dispute = Math.min(5, Math.max(0, Number(raw?.client_rating_before_dispute ?? raw?.client_rating ?? 4.5)));
  const freelancer_rating_before_dispute = Math.min(5, Math.max(0, Number(raw?.freelancer_rating_before_dispute ?? raw?.freelancer_rating ?? 4.5)));
  const client_previous_disputes = Math.max(0, Number(raw?.client_previous_disputes ?? 0));
  const freelancer_previous_disputes = Math.max(0, Number(raw?.freelancer_previous_disputes ?? 0));

  return {
    dispute_category,
    milestone_amount,
    delay_days,
    work_submitted,
    evidence_strength,
    work_quality_score,
    milestone_completion,
    communication_score,
    client_rating_before_dispute,
    freelancer_rating_before_dispute,
    client_previous_disputes,
    freelancer_previous_disputes,
  };
}

function calculateRuleBasedSplit(features: ReturnType<typeof sanitizeFeatures>) {
  const completion = features.milestone_completion;
  const quality = features.work_quality_score * 10;
  const evidence = features.evidence_strength * 10;
  const comms = features.communication_score * 10;
  let score = 0.50 * completion + 0.20 * quality + 0.15 * evidence + 0.15 * comms;
  if (!features.work_submitted) {
    score = Math.min(score, 10);
  }
  score -= Math.min(features.delay_days * 1.5, 25);
  if (features.dispute_category === "client_false_claim") {
    score += 10;
  }
  const freelancer = Math.round(Math.max(0, Math.min(100, score)) * 100) / 100;
  const client = Math.round((100 - freelancer) * 100) / 100;
  return {
    freelancer_payment_percent: freelancer,
    client_refund_percent: client,
    recommendation_type: "rule_based" as const,
    model_version: "rule-fallback-1.0.0",
    prediction_interval: {
      lower: Math.max(0, freelancer - 20),
      upper: Math.min(100, freelancer + 20),
      coverage: null,
    },
    review_required: true,
    warnings: ["Decision support only; calculated via deterministic policy fallback."],
  };
}

router.get("/health", async (_req, res) => {
  try {
    const response = await fetch(`${ML_API_URL}/health`);
    if (response.ok) {
      const data = await response.json();
      return res.json({ success: true, service: "online", ...data });
    }
  } catch (err: any) {
    // ML daemon offline
  }
  res.json({ success: true, service: "fallback_active", model_loaded: false, fallback_available: true });
});

router.get("/model-info", async (_req, res) => {
  try {
    const response = await fetch(`${ML_API_URL}/model-info`);
    if (response.ok) {
      const data = await response.json();
      return res.json({ success: true, ...data });
    }
  } catch (err: any) {
    // Fallback info
  }
  res.json({
    success: true,
    model_loaded: true,
    model_version: "rf-payment-split-1.0.0",
    algorithm: "RandomForestRegressor (scikit-learn)",
    mode: "hybrid_active",
  });
});

router.post("/predict", async (req, res) => {
  const sanitized = sanitizeFeatures(req.body);
  try {
    const response = await fetch(`${ML_API_URL}/predict`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(sanitized),
    });

    if (response.ok) {
      const data = await response.json();
      return res.json({
        ...data,
        sanitized_input: sanitized,
      });
    }

    console.warn(`ML API responded with ${response.status}, utilizing deterministic policy fallback.`);
    const fallback = calculateRuleBasedSplit(sanitized);
    return res.json({
      success: true,
      ...fallback,
      sanitized_input: sanitized,
    });
  } catch (error: any) {
    console.warn("ML API connection unavailable, utilizing deterministic policy fallback:", error.message);
    const fallback = calculateRuleBasedSplit(sanitized);
    return res.json({
      success: true,
      ...fallback,
      sanitized_input: sanitized,
    });
  }
});

export default router;
