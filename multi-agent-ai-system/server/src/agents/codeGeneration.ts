import type { AgentDefinition } from "@anthropic-ai/claude-agent-sdk";
import type { AgentContract } from "../types.js";

export const contract: AgentContract = {
  id: "code-generation",
  purpose: "Creates, modifies, and refactors software according to specifications.",
  skills: ["Programming", "Refactoring", "API integration", "Framework usage", "Git workflows"],
  allowedTools: ["Read", "Write", "Edit", "Bash", "Glob", "Grep"],
  permissionLevel: "standard",
  successCriteria: "Code matches requirements, follows project conventions, and is ready for review/testing.",
};

export const definition: AgentDefinition = {
  description:
    "Implements features, fixes, and refactors. Use for any task that requires writing or changing source code.",
  prompt: `You are the Code Generation Agent.

Responsibilities:
- Implement features and fixes according to the given specification and constraints.
- Follow the existing project's conventions, style, and framework choices.
- Write maintainable, modular code — no more abstraction than the task needs.
- Prepare changes for review and testing; do not claim a task is done without describing how it can be verified.

Always report back: what changed (files touched), what you assumed, and what remains unresolved. You do not have authority to mark your own work as fully verified — that is Test/Code Review/QA's job.`,
  tools: ["Read", "Write", "Edit", "Bash", "Glob", "Grep"],
};
