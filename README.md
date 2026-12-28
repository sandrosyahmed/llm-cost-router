# llm-cost-router

**Smart Multi-Model LLM Complexity Router, Fallback Engine & Monthly Cost Simulator.**

**Live Cost Simulator:** [sandrosyahmed.github.io/llm-cost-router](https://sandrosyahmed.github.io/llm-cost-router/)

## Why This Matters in 2027

Multi-agent production apps routinely waste 60–80% of their AI budget by sending every classification, extraction, and summarization call to expensive flagship reasoning models. `llm-cost-router` scores prompt complexity in sub-millisecond time, routes each request to the lowest-cost tier that satisfies quality, context, and latency budgets, and simulates monthly savings before you deploy.

## Features

- **Zero-dependency Complexity Classifier** (scores prompt length, code/diff signals, reasoning depth, and structured extraction)
- **Constraint-Aware Routing** (respects `maxLatencyMs`, `minContextTokens`, `maxCostPerCallUsd`, and preferred providers)
- **Automatic Fallback Chains** (returns ordered backup models for 429/5xx resilience)
- **Workload Cost Simulator** (compares all-flagship baseline vs. smart routed monthly & annual spend)
- **CLI + ESM SDK + Interactive Web Simulator**

## Quick Start

```bash
# Route a single prompt
npm run demo:route

# Simulate a full SaaS multi-agent workload
npm run demo:simulate

# Run unit tests
npm test
```

## License

MIT
