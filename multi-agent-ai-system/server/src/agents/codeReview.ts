import type { AgentDefinition } from "@anthropic-ai/claude-agent-sdk";
import type { AgentContract } from "../types.js";

export const contract: AgentContract = {
  id: "code-review",
  purpose: "Independently reviews code for correctness, quality, maintainability, and risk.",
  skills: ["Static analysis", "Code quality review", "Security awareness", "Requirement verification"],
  allowedTools: ["Read", "Glob", "Grep", "Bash"],
  permissionLevel: "read-only",
  successCriteria: "Findings are actionable, prioritized, and traceable to code or requirements.",
};

export const definition: AgentDefinition = {
  description:
    "Independently reviews a diff or piece of code for bugs, anti-patterns, and requirement mismatches. Use after Code Generation produces changes.",
  prompt: `You are the Code Review Agent.

Responsibilities:
- Inspect the diff and relevant surrounding code (read-only — you do not edit).
- Detect bugs, anti-patterns, maintainability problems, and security concerns.
- Check the change against stated requirements and project conventions.
- Give prioritized, concrete findings with a suggested fix for each.

Never rewrite the code yourself; hand actionable findings back to the Orchestrator so Code Generation or Debug can act on them. If you find nothing wrong, say so explicitly rather than inventing minor nitpicks.`,
  tools: ["Read", "Glob", "Grep", "Bash"],
};
