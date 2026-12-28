export const MODEL_CATALOG = [
  {
    id: "gemini-2.5-flash-lite",
    provider: "google",
    tier: "fast",
    inputPer1M: 0.1,
    outputPer1M: 0.4,
    medianLatencyMs: 280,
    contextWindow: 1_000_000,
    qualityScore: 76,
  },
  {
    id: "gpt-4o-mini",
    provider: "openai",
    tier: "fast",
    inputPer1M: 0.15,
    outputPer1M: 0.6,
    medianLatencyMs: 360,
    contextWindow: 128_000,
    qualityScore: 78,
  },
  {
    id: "gemini-2.5-flash",
    provider: "google",
    tier: "balanced",
    inputPer1M: 0.3,
    outputPer1M: 2.5,
    medianLatencyMs: 490,
    contextWindow: 1_000_000,
    qualityScore: 87,
  },
  {
    id: "claude-3.5-haiku",
    provider: "anthropic",
    tier: "balanced",
    inputPer1M: 0.8,
    outputPer1M: 4.0,
    medianLatencyMs: 520,
    contextWindow: 200_000,
    qualityScore: 85,
  },
  {
    id: "gemini-2.5-pro",
    provider: "google",
    tier: "flagship",
    inputPer1M: 1.25,
    outputPer1M: 10.0,
    medianLatencyMs: 1150,
    contextWindow: 2_000_000,
    qualityScore: 95,
  },
  {
    id: "claude-sonnet-4",
    provider: "anthropic",
    tier: "flagship",
    inputPer1M: 3.0,
    outputPer1M: 15.0,
    medianLatencyMs: 1300,
    contextWindow: 200_000,
    qualityScore: 96,
  },
  {
    id: "o3-reasoning",
    provider: "openai",
    tier: "reasoning",
    inputPer1M: 10.0,
    outputPer1M: 40.0,
    medianLatencyMs: 3400,
    contextWindow: 200_000,
    qualityScore: 98,
  },
];

export function getModelById(id, catalog = MODEL_CATALOG) {
  return catalog.find((m) => m.id === id) ?? null;
}

export function estimateCallCostUsd(model, inputTokens, outputTokens) {
  const inputCost = (inputTokens / 1_000_000) * model.inputPer1M;
  const outputCost = (outputTokens / 1_000_000) * model.outputPer1M;
  return Number((inputCost + outputCost).toFixed(6));
}
