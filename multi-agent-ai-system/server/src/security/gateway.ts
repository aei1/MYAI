import { randomUUID } from "node:crypto";
import type { PermissionResult } from "@anthropic-ai/claude-agent-sdk";
import type { PendingApproval, RiskClassification } from "../types.js";
import { recordAuditEvent } from "./auditLog.js";

const DESTRUCTIVE_PATTERNS = [
  /\brm\s+-rf\b/i,
  /\bdrop\s+table\b/i,
  /\btruncate\s+table\b/i,
  /\bdelete\s+from\b/i,
  /--force\b/i,
  /\breset\s+--hard\b/i,
  /\bmkfs\b/i,
  /\bshutdown\b/i,
  /\bformat\s+[a-z]:/i,
];

const SENSITIVE_PATH_PATTERNS = [/\.env\b/i, /credentials/i, /secrets?\.(json|ya?ml)/i, /\.git\/config/i];

const HIGH_RISK_TOOL_NAME_PATTERNS = [/deploy/i, /publish/i, /transfer/i, /purchase/i, /\bpay\b/i, /send_?money/i];

/**
 * Heuristic risk classifier standing in for the Security & Permission Gateway
 * agent described in the spec. Anything destructive, financial, or touching
 * secrets is flagged for human approval; everything else is auto-approved.
 */
export function classifyRisk(toolName: string, input: unknown): RiskClassification {
  const serializedInput = safeStringify(input);

  if (HIGH_RISK_TOOL_NAME_PATTERNS.some((p) => p.test(toolName))) {
    return { level: "high", reason: `Tool "${toolName}" is categorized as high-impact.`, requiresApproval: true };
  }

  if (DESTRUCTIVE_PATTERNS.some((p) => p.test(serializedInput))) {
    return { level: "high", reason: "Command matches a destructive-operation pattern.", requiresApproval: true };
  }

  if (SENSITIVE_PATH_PATTERNS.some((p) => p.test(serializedInput))) {
    return { level: "medium", reason: "Action touches a secrets/credentials-related path.", requiresApproval: true };
  }

  if (toolName === "Bash" || toolName === "Write" || toolName === "Edit") {
    return { level: "low", reason: "Routine file/command operation.", requiresApproval: false };
  }

  return { level: "low", reason: "No risk indicators detected.", requiresApproval: false };
}

function safeStringify(value: unknown): string {
  try {
    return JSON.stringify(value) ?? "";
  } catch {
    return String(value);
  }
}

interface PendingEntry {
  approval: PendingApproval;
  resolve: (approved: boolean) => void;
}

/**
 * Per-session gate that the Claude Agent SDK's `canUseTool` hook delegates to.
 * High/medium risk actions are parked until a human calls resolveApproval().
 */
export class PermissionGateway {
  private pending = new Map<string, PendingEntry>();

  constructor(
    private readonly sessionId: string,
    private readonly onApprovalRequested: (approval: PendingApproval) => void,
  ) {}

  async canUseTool(toolName: string, input: Record<string, unknown>): Promise<PermissionResult> {
    const risk = classifyRisk(toolName, input);
    await recordAuditEvent({
      timestamp: Date.now(),
      sessionId: this.sessionId,
      type: "tool_use",
      detail: { toolName, risk: risk.level },
    });

    if (!risk.requiresApproval) {
      return { behavior: "allow" };
    }

    const approval: PendingApproval = {
      id: randomUUID(),
      sessionId: this.sessionId,
      toolName,
      input,
      reason: risk.reason,
      createdAt: Date.now(),
    };

    await recordAuditEvent({
      timestamp: Date.now(),
      sessionId: this.sessionId,
      type: "approval_requested",
      detail: { approvalId: approval.id, toolName, reason: risk.reason },
    });

    const decision = await new Promise<boolean>((resolve) => {
      this.pending.set(approval.id, { approval, resolve });
      this.onApprovalRequested(approval);
    });

    await recordAuditEvent({
      timestamp: Date.now(),
      sessionId: this.sessionId,
      type: "approval_decided",
      detail: { approvalId: approval.id, decision },
    });

    return decision ? { behavior: "allow" } : { behavior: "deny", message: "Denied by user via approval gate." };
  }

  resolveApproval(approvalId: string, approved: boolean): boolean {
    const entry = this.pending.get(approvalId);
    if (!entry) return false;
    this.pending.delete(approvalId);
    entry.resolve(approved);
    return true;
  }

  listPending(): PendingApproval[] {
    return [...this.pending.values()].map((e) => e.approval);
  }
}
