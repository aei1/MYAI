import { query } from "@anthropic-ai/claude-agent-sdk";
import { ORCHESTRATOR_SYSTEM_PROMPT, specialistAgents } from "../agents/index.js";
import { memoryToolServer } from "../tools/memoryTools.js";
import { PermissionGateway } from "../security/gateway.js";
import { recordAuditEvent } from "../security/auditLog.js";
import type { PendingApproval } from "../types.js";

export type OrchestratorEvent =
  | { type: "text"; text: string }
  | { type: "tool_use"; name: string; input: unknown }
  | { type: "tool_result"; name: string; content: unknown }
  | { type: "approval_request"; approval: PendingApproval }
  | { type: "done"; sessionId?: string }
  | { type: "error"; message: string };

const MAX_RETRIES = 2;
const RETRY_BACKOFF_MS = 1000;

interface RunTaskArgs {
  sessionId: string;
  message: string;
  resumeSdkSessionId?: string;
  gateway: PermissionGateway;
}

/**
 * Runs one user turn through the Orchestrator (top-level agent), which can
 * delegate to the specialist subagents. Wraps the SDK call with a bounded
 * retry loop standing in for the Error Recovery Agent's control-flow role.
 */
export async function* runTask(args: RunTaskArgs): AsyncGenerator<OrchestratorEvent> {
  const { sessionId, message, resumeSdkSessionId, gateway } = args;
  let attempt = 0;
  let lastSdkSessionId: string | undefined = resumeSdkSessionId;

  while (attempt <= MAX_RETRIES) {
    try {
      const stream = query({
        prompt: message,
        options: {
          systemPrompt: ORCHESTRATOR_SYSTEM_PROMPT,
          agents: specialistAgents,
          mcpServers: { "memory-tools": memoryToolServer },
          resume: resumeSdkSessionId,
          permissionMode: "default",
          canUseTool: async (request: any) => {
            const toolName: string = request?.tool?.name ?? request?.name ?? "unknown_tool";
            const input = request?.input ?? request?.arguments ?? {};
            return gateway.canUseTool(toolName, input);
          },
        },
      });

      for await (const sdkMessage of stream as AsyncIterable<any>) {
        if (sdkMessage?.session_id) lastSdkSessionId = sdkMessage.session_id;

        switch (sdkMessage?.type) {
          case "text":
            yield { type: "text", text: sdkMessage.text };
            break;
          case "tool_use":
            yield { type: "tool_use", name: sdkMessage.name, input: sdkMessage.input };
            break;
          case "tool_result":
            yield { type: "tool_result", name: sdkMessage.name, content: sdkMessage.content };
            break;
          case "assistant": {
            const blocks = sdkMessage?.message?.content;
            if (Array.isArray(blocks)) {
              for (const block of blocks) {
                if (block?.type === "text" && typeof block.text === "string") {
                  yield { type: "text", text: block.text };
                } else if (block?.type === "tool_use") {
                  yield { type: "tool_use", name: block.name, input: block.input };
                }
              }
            }
            break;
          }
          default:
            break;
        }
      }

      yield { type: "done", sessionId: lastSdkSessionId };
      return;
    } catch (err) {
      attempt += 1;
      const errMessage = err instanceof Error ? err.message : String(err);

      if (attempt > MAX_RETRIES) {
        await recordAuditEvent({
          timestamp: Date.now(),
          sessionId,
          type: "task_failed",
          detail: { message: errMessage, attempts: attempt },
        });
        yield { type: "error", message: `Task failed after ${attempt} attempt(s): ${errMessage}` };
        return;
      }

      await recordAuditEvent({
        timestamp: Date.now(),
        sessionId,
        type: "task_retry",
        detail: { message: errMessage, attempt },
      });
      await new Promise((resolve) => setTimeout(resolve, RETRY_BACKOFF_MS * attempt));
    }
  }
}
