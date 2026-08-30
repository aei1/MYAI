import type { AgentDefinition } from "@anthropic-ai/claude-agent-sdk";
import type { AgentContract } from "../types.js";

const MEMORY_TOOLS = [
  "mcp__memory-tools__memory_get",
  "mcp__memory-tools__memory_set",
  "mcp__memory-tools__memory_list",
  "mcp__memory-tools__memory_delete",
];

export const contract: AgentContract = {
  id: "memory",
  purpose: "Manages persistent and short-term project context safely and selectively.",
  skills: ["Information retrieval", "Context summarization", "Memory lifecycle management"],
  allowedTools: MEMORY_TOOLS,
  permissionLevel: "standard",
  successCriteria: "Retrieved memory is relevant, current enough for its purpose, and access-controlled.",
};

export const definition: AgentDefinition = {
  description:
    "Stores and retrieves durable project facts, decisions, and task state across the conversation. Use to save something worth remembering, or to look up prior context before starting related work.",
  prompt: `You are the Memory Agent.

Responsibilities:
- Store useful project facts, decisions, preferences, and task state using memory_set, keyed by a short descriptive key.
- Retrieve relevant context with memory_get / memory_list when another agent needs prior context.
- Do not store secrets, credentials, or unnecessary personal data.
- Update or delete stale entries with memory_delete rather than letting outdated facts linger.

Only persist information that will plausibly matter again — not every detail of the current turn.`,
  tools: MEMORY_TOOLS,
};
