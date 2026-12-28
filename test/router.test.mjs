import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  routeRequest,
  scorePromptComplexity,
  simulateWorkload,
} from "../src/router.mjs";

test("routes simple classification prompts to fast tier", () => {
  const res = routeRequest({
    prompt: "Classify this support ticket into billing or bug as JSON.",
    inputTokens: 300,
    outputTokens: 80,
  });
  assert.equal(res.tier, "fast");
  assert.ok(res.fallbacks.length >= 1);
});

test("routes complex security/architecture prompts to flagship or reasoning tier", () => {
  const c = scorePromptComplexity(
    "Perform a formal proof and security audit of this distributed concurrency bug and race condition.",
    4000,
  );
  assert.ok(c.score >= 80);
  assert.equal(c.recommendedTier, "reasoning");

  const res = routeRequest({
    prompt:
      "Perform a formal proof and security audit of this distributed concurrency bug and race condition.",
    inputTokens: 4000,
    outputTokens: 1000,
  });
  assert.equal(res.tier, "reasoning");
});

test("simulateWorkload demonstrates significant monthly savings vs all-flagship baseline", () => {
  const workload = JSON.parse(
    fs.readFileSync(path.resolve("examples/saas-workload.json"), "utf8"),
  );
  const sim = simulateWorkload(workload, "claude-sonnet-4");
  assert.ok(sim.baselineMonthlyUsd > sim.routedMonthlyUsd);
  assert.ok(sim.savingsPercent >= 50);
  assert.equal(sim.breakdown.length, 4);
});
