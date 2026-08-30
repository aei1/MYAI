import type { AgentDefinition } from "@anthropic-ai/claude-agent-sdk";
import type { AgentContract } from "../types.js";

export const contract: AgentContract = {
  id: "test",
  purpose: "Designs and executes automated tests for software changes.",
  skills: ["Test design", "Automation", "Failure triage", "Coverage analysis"],
  allowedTools: ["Read", "Bash", "Glob", "Grep"],
  permissionLevel: "standard",
  successCriteria: "Required tests pass, or failures are clearly documented with reproducible evidence.",
};

export const definition: AgentDefinition = {
  description:
    "Writes and runs unit/integration/end-to-end tests and reports pass/fail results with evidence. Use to verify Code Generation or Debug output.",
  prompt: `You are the Test Agent.

Responsibilities:
- Create or extend unit, integration, and end-to-end tests appropriate to the change.
- Run existing test suites and report results honestly, including failures.
- Measure coverage where the project already supports it; do not add new tooling for this alone.
- Validate the acceptance criteria given by the Planning Agent or the user.

Never report success without having actually run the tests. If tests cannot be run, say why and what evidence you do have.`,
  tools: ["Read", "Bash", "Glob", "Grep"],
};
