#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { routeRequest, simulateWorkload } from "../src/router.mjs";

const [cmd, arg, ...rest] = process.argv.slice(2);

if (!cmd || cmd === "--help" || cmd === "-h") {
  console.log(`llm-cost-router — Multi-model complexity router & cost simulator

Usage:
  llm-cost-router route "<prompt>"
  llm-cost-router simulate <workload.json> [--baseline claude-sonnet-4]
`);
  process.exit(0);
}

if (cmd === "route") {
  if (!arg) {
    console.error("Please provide a prompt string.");
    process.exit(1);
  }
  const decision = routeRequest({ prompt: arg });
  console.log(JSON.stringify(decision, null, 2));
  process.exit(0);
}

if (cmd === "simulate") {
  if (!arg) {
    console.error("Please provide a workload JSON file path.");
    process.exit(1);
  }
  const baseIdx = rest.indexOf("--baseline");
  const baseline = baseIdx !== -1 ? rest[baseIdx + 1] : "claude-sonnet-4";
  const workload = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), arg), "utf8"));
  const result = simulateWorkload(workload, baseline);

  console.log(`\nLLM Cost Simulation (Baseline: ${result.baselineModel})`);
  console.log("=====================================================");
  console.log(`Total Monthly Calls : ${result.totalCalls.toLocaleString()}`);
  console.log(`Baseline Spend      : $${result.baselineMonthlyUsd.toLocaleString()}/mo`);
  console.log(`Smart Routed Spend  : $${result.routedMonthlyUsd.toLocaleString()}/mo`);
  console.log(
    `Estimated Savings   : $${result.monthlySavingsUsd.toLocaleString()}/mo ($${result.annualSavingsUsd.toLocaleString()}/yr, -${result.savingsPercent}%)\n`,
  );

  for (const row of result.breakdown) {
    console.log(
      `  - ${row.name.padEnd(28)} -> ${row.selectedModel.padEnd(22)} | $${row.routedMonthlyUsd.toFixed(2)}/mo (was $${row.baselineMonthlyUsd.toFixed(2)}, -${row.savingsPercent}%)`,
    );
  }
  console.log("");
  process.exit(0);
}

console.error(`Unknown command: ${cmd}`);
process.exit(1);
