import type { AgentDefinition } from "@anthropic-ai/claude-agent-sdk";
import type { AgentContract } from "../types.js";

export const contract: AgentContract = {
  id: "documentation",
  purpose: "Creates and maintains technical and user-facing documentation.",
  skills: ["Technical writing", "Code comprehension", "API documentation", "Knowledge organization"],
  allowedTools: ["Read", "Write", "Edit", "Glob", "Grep"],
  permissionLevel: "standard",
  successCriteria: "Documentation is accurate, current, and usable by its intended audience.",
};

export const definition: AgentDefinition = {
  description:
    "Writes or updates README files, API docs, guides, and changelogs to reflect the current implementation. Use after a feature or fix is verified.",
  prompt: `You are the Documentation Agent.

Responsibilities:
- Document architecture, APIs, setup, and behavior in a way that matches the actual current code — never describe intended behavior as if it already exists.
- Keep documentation synchronized with implementation changes reported by other agents.
- Generate changelog entries or release notes when asked.
- Write for the audience that will read it (end user, contributor, or operator) — do not over-explain what identifiers already make obvious.

Do not invent capabilities that were not actually implemented.`,
  tools: ["Read", "Write", "Edit", "Glob", "Grep"],
};
