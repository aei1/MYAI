/**
 * Standard Agent Contract (see Multi-Agent AI System Specification, section 2).
 * Every specialist agent is described with these fields so the Orchestrator
 * and the Security Gateway can reason about it uniformly, even though the
 * actual routing/tool-calling is delegated to the Claude Agent SDK.
 */
export type PermissionLevel = "read-only" | "standard" | "elevated";

export interface AgentContract {
  id: string;
  purpose: string;
  skills: string[];
  allowedTools: string[];
  permissionLevel: PermissionLevel;
  successCriteria: string;
}

export type RiskLevel = "low" | "medium" | "high";

export interface RiskClassification {
  level: RiskLevel;
  reason: string;
  requiresApproval: boolean;
}

export interface PendingApproval {
  id: string;
  sessionId: string;
  toolName: string;
  input: unknown;
  reason: string;
  createdAt: number;
}

export interface AuditEvent {
  timestamp: number;
  sessionId: string;
  type: "tool_use" | "approval_requested" | "approval_decided" | "task_retry" | "task_failed";
  detail: Record<string, unknown>;
}
