import type { AgentDefinition } from "@anthropic-ai/claude-agent-sdk";
import type { AgentContract } from "../types.js";

import * as planning from "./planning.js";
import * as codeGeneration from "./codeGeneration.js";
import * as codeReview from "./codeReview.js";
import * as test from "./test.js";
import * as debug from "./debug.js";
import * as documentation from "./documentation.js";
import * as memory from "./memory.js";
import * as securityGateway from "./securityGateway.js";
import * as errorRecovery from "./errorRecovery.js";

export { ORCHESTRATOR_SYSTEM_PROMPT } from "./orchestrator.js";

/** The 9 MVP specialist subagents the Orchestrator can delegate to. */
export const specialistAgents: Record<string, AgentDefinition> = {
  planning: planning.definition,
  "code-generation": codeGeneration.definition,
  "code-review": codeReview.definition,
  test: test.definition,
  debug: debug.definition,
  documentation: documentation.definition,
  memory: memory.definition,
  "security-permission-gateway": securityGateway.definition,
  "error-recovery": errorRecovery.definition,
};

export const specialistContracts: AgentContract[] = [
  planning.contract,
  codeGeneration.contract,
  codeReview.contract,
  test.contract,
  debug.contract,
  documentation.contract,
  memory.contract,
  securityGateway.contract,
  errorRecovery.contract,
];
