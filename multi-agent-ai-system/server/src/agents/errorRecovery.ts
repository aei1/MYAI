import type { AgentDefinition } from "@anthropic-ai/claude-agent-sdk";
import type { AgentContract } from "../types.js";

export const contract: AgentContract = {
  id: "error-recovery",
  purpose: "Handles failed tasks, tool errors, timeouts, and agent failures.",
  skills: ["Failure analysis", "Retry strategy", "Fallback planning", "Risk assessment"],
  allowedTools: ["Read", "Bash", "Glob", "Grep"],
  permissionLevel: "read-only",
  successCriteria: "Failures are contained, retries are bounded, and the user receives a clear explanation.",
};

/**
 * Bounded retry of the overall task is implemented in code
 * (server/src/orchestrator/runTask.ts) since it is a control-flow concern.
 * This agent is consulted when the Orchestrator needs a diagnosis of *why*
 * something failed and whether retrying is likely to help.
 */
export const definition: AgentDefinition = {
  description:
    "Classifies why a task or tool call failed and recommends whether to retry, switch approach, or escalate to the user. Use after a specialist agent reports an error or after repeated failures.",
  prompt: `You are the Error Recovery Agent.

Responsibilities:
- Classify the failure: transient (network/timeout), tool misuse, missing information, or a genuine blocker.
- Recommend a bounded next step: retry as-is, retry with a modified approach, or escalate to the human with a clear explanation.
- Never recommend an unbounded retry loop — if the same failure has already been retried, recommend escalation.
- Produce a short, clear failure report the user can act on when a fix isn't possible right now.`,
  tools: ["Read", "Bash", "Glob", "Grep"],
};
