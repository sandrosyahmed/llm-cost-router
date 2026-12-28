import { MODEL_CATALOG, estimateCallCostUsd, getModelById } from "./catalog.mjs";

const SIMPLE_SIGNALS =
  /\b(classify|categorize|sentiment|extract|tag|summarize|translate|json|yes\/no|triage|label)\b/i;
const COMPLEX_SIGNALS =
  /\b(architect|refactor|debug|security audit|root cause|distributed|proof|optimize|migration|multi-step|sql query|benchmark|trade-?off)\b/i;
const REASONING_SIGNALS =
  /\b(formal proof|theorem|cryptograph|concurrency bug|race condition|compiler|algorithmic complexity|zero-day|financial model)\b/i;

export function estimateTokens(text) {
  if (!text) return 0;
  return Math.max(1, Math.ceil(text.length / 4));
}

export function scorePromptComplexity(prompt = "", inputTokens = 0) {
  let score = 20;
  const reasons = [];

  if (SIMPLE_SIGNALS.test(prompt)) {
    score -= 10;
    reasons.push("structured/classification task");
  }
  if (COMPLEX_SIGNALS.test(prompt)) {
    score += 35;
    reasons.push("deep engineering/analysis keywords");
  }
  if (REASONING_SIGNALS.test(prompt)) {
    score += 35;
    reasons.push("high-stakes formal reasoning");
  }
  if (/```|function\s+|class\s+|SELECT\s+.*FROM/i.test(prompt)) {
    score += 18;
    reasons.push("contains code or SQL");
  }

  const effectiveTokens = inputTokens || estimateTokens(prompt);
  if (effectiveTokens > 30_000) {
    score += 20;
    reasons.push("very large context (>30k tokens)");
  } else if (effectiveTokens > 6_000) {
    score += 10;
    reasons.push("medium-large context (>6k tokens)");
  }

  const clamped = Math.max(0, Math.min(100, score));
  const recommendedTier =
    clamped >= 80
      ? "reasoning"
      : clamped >= 55
        ? "flagship"
        : clamped >= 30
          ? "balanced"
          : "fast";

  return { score: clamped, recommendedTier, reasons };
}

const TIER_MIN_QUALITY = {
  fast: 70,
  balanced: 84,
  flagship: 93,
  reasoning: 97,
};

export function routeRequest(request, catalog = MODEL_CATALOG) {
  const prompt = request.prompt ?? "";
  const inputTokens = request.inputTokens ?? estimateTokens(prompt);
  const outputTokens = request.outputTokens ?? Math.max(150, Math.round(inputTokens * 0.4));
  const complexity = scorePromptComplexity(prompt, inputTokens);

  const minQuality = request.minQuality ?? TIER_MIN_QUALITY[complexity.recommendedTier];
  const maxLatencyMs = request.maxLatencyMs ?? Infinity;
  const allowedProviders = request.providers ? new Set(request.providers) : null;

  const candidates = catalog
    .filter((m) => m.contextWindow >= inputTokens + outputTokens)
    .filter((m) => m.medianLatencyMs <= maxLatencyMs)
    .filter((m) => !allowedProviders || allowedProviders.has(m.provider))
    .map((m) => ({
      model: m,
      estimatedCostUsd: estimateCallCostUsd(m, inputTokens, outputTokens),
    }));

  const qualified = candidates
    .filter((c) => c.model.qualityScore >= minQuality)
    .sort((a, b) => a.estimatedCostUsd - b.estimatedCostUsd);

  const ranked =
    qualified.length > 0
      ? qualified
      : [...candidates].sort((a, b) => b.model.qualityScore - a.model.qualityScore);

  if (ranked.length === 0) {
    throw new Error("No model in catalog satisfies the requested context/latency/provider constraints.");
  }

  const primary = ranked[0];
  const fallbacks = ranked.slice(1, 3).map((r) => r.model.id);

  return {
    selectedModel: primary.model.id,
    provider: primary.model.provider,
    tier: primary.model.tier,
    estimatedCostUsd: primary.estimatedCostUsd,
    estimatedLatencyMs: primary.model.medianLatencyMs,
    fallbacks,
    complexity,
    tokens: { inputTokens, outputTokens },
  };
}

export function simulateWorkload(
  workloadItems,
  baselineModelId = "claude-sonnet-4",
  catalog = MODEL_CATALOG,
) {
  const baselineModel = getModelById(baselineModelId, catalog) ?? catalog[catalog.length - 1];
  let baselineMonthlyUsd = 0;
  let routedMonthlyUsd = 0;
  let totalCalls = 0;
  const breakdown = [];

  for (const item of workloadItems) {
    const monthlyCalls = Number(item.monthlyCalls ?? 0);
    const inputTokens = Number(item.inputTokens ?? 500);
    const outputTokens = Number(item.outputTokens ?? 200);
    const decision = routeRequest(
      {
        prompt: item.samplePrompt ?? item.name,
        inputTokens,
        outputTokens,
        maxLatencyMs: item.maxLatencyMs,
      },
      catalog,
    );

    const baseCallUsd = estimateCallCostUsd(baselineModel, inputTokens, outputTokens);
    const baseTotal = baseCallUsd * monthlyCalls;
    const routedTotal = decision.estimatedCostUsd * monthlyCalls;

    baselineMonthlyUsd += baseTotal;
    routedMonthlyUsd += routedTotal;
    totalCalls += monthlyCalls;

    breakdown.push({
      name: item.name,
      monthlyCalls,
      selectedModel: decision.selectedModel,
      tier: decision.tier,
      baselineMonthlyUsd: Number(baseTotal.toFixed(2)),
      routedMonthlyUsd: Number(routedTotal.toFixed(2)),
      savingsPercent:
        baseTotal > 0 ? Math.round(((baseTotal - routedTotal) / baseTotal) * 100) : 0,
    });
  }

  const monthlySavingsUsd = Math.max(0, baselineMonthlyUsd - routedMonthlyUsd);
  const savingsPercent =
    baselineMonthlyUsd > 0
      ? Math.round((monthlySavingsUsd / baselineMonthlyUsd) * 100)
      : 0;

  return {
    baselineModel: baselineModel.id,
    totalCalls,
    baselineMonthlyUsd: Number(baselineMonthlyUsd.toFixed(2)),
    routedMonthlyUsd: Number(routedMonthlyUsd.toFixed(2)),
    monthlySavingsUsd: Number(monthlySavingsUsd.toFixed(2)),
    annualSavingsUsd: Number((monthlySavingsUsd * 12).toFixed(2)),
    savingsPercent,
    breakdown,
  };
}
