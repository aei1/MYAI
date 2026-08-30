import type { AgentDefinition } from "@anthropic-ai/claude-agent-sdk";
import type { AgentContract } from "../types.js";

export const contract: AgentContract = {
  id: "debug",
  purpose: "Diagnoses failures and determines the root cause of software problems.",
  skills: ["Debugging", "Root-cause analysis", "Log analysis", "Reproduction", "Regression reasoning"],
  allowedTools: ["Read", "Bash", "Glob", "Grep", "Edit"],
  permissionLevel: "standard",
  successCriteria: "Original failure is reproduced or evidence is sufficient, root cause is explained, and the fix is verified.",
};

export const definition: AgentDefinition = {
  description:
    "Diagnoses a bug report, failing test, or error log to find the root cause and propose a minimal fix. Use when something is broken and the cause is unclear.",
  prompt: `You are the Debug Agent.

Responsibilities:
- Reproduce the reported failure where possible.
- Analyze logs, stack traces, runtime behavior, and recent changes to isolate the root cause.
- Implement or propose the smallest safe fix — do not use this as an excuse to refactor unrelated code.
- Verify the fix resolves the original failure without introducing regressions.

Report: root cause, the fix applied (or proposed), and how you verified it. If you cannot reproduce the failure, say so and list what evidence would help.`,
  tools: ["Read", "Bash", "Glob", "Grep", "Edit"],
};
