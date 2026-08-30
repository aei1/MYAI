import "dotenv/config";
import express, { type Request, type Response } from "express";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { runTask } from "./orchestrator/runTask.js";
import { PermissionGateway } from "./security/gateway.js";
import { specialistContracts } from "./agents/index.js";
import type { PendingApproval } from "./types.js";

// Resolved from the process working directory (project root) so this works
// identically whether run via `tsx` against server/src or the compiled dist/.
const WEB_DIR = join(process.cwd(), "web");
const PORT = Number(process.env.PORT ?? 3000);

interface SessionState {
  gateway: PermissionGateway;
  sdkSessionId?: string;
  notify: (approval: PendingApproval) => void;
}

const sessions = new Map<string, SessionState>();

function getOrCreateSession(sessionId: string): SessionState {
  let state = sessions.get(sessionId);
  if (!state) {
    const created: SessionState = {
      gateway: undefined as unknown as PermissionGateway,
      notify: () => {},
    };
    created.gateway = new PermissionGateway(sessionId, (approval) => created.notify(approval));
    sessions.set(sessionId, created);
    state = created;
  }
  return state;
}

function sseWrite(res: Response, event: string, data: unknown): void {
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

const app = express();
app.use(express.json());
app.use(express.static(WEB_DIR));

app.get("/api/agents", (_req: Request, res: Response) => {
  res.json({ specialists: specialistContracts });
});

app.post("/api/chat", async (req: Request, res: Response) => {
  const { sessionId, message } = req.body as { sessionId?: string; message?: string };

  if (!sessionId || !message) {
    res.status(400).json({ error: "sessionId and message are required" });
    return;
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    res.status(500).json({ error: "Server is missing ANTHROPIC_API_KEY. Set it in .env and restart." });
    return;
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  const session = getOrCreateSession(sessionId);
  session.notify = (approval) => sseWrite(res, "approval_request", approval);

  try {
    for await (const event of runTask({
      sessionId,
      message,
      resumeSdkSessionId: session.sdkSessionId,
      gateway: session.gateway,
    })) {
      if (event.type === "done") {
        session.sdkSessionId = event.sessionId ?? session.sdkSessionId;
      }
      sseWrite(res, event.type, event);
    }
  } catch (err) {
    sseWrite(res, "error", { message: err instanceof Error ? err.message : String(err) });
  } finally {
    res.end();
  }
});

app.post("/api/approve", (req: Request, res: Response) => {
  const { sessionId, approvalId, approved } = req.body as {
    sessionId?: string;
    approvalId?: string;
    approved?: boolean;
  };

  if (!sessionId || !approvalId || typeof approved !== "boolean") {
    res.status(400).json({ error: "sessionId, approvalId, and approved (boolean) are required" });
    return;
  }

  const session = sessions.get(sessionId);
  if (!session) {
    res.status(404).json({ error: "Unknown session" });
    return;
  }

  const ok = session.gateway.resolveApproval(approvalId, approved);
  res.json({ ok });
});

app.post("/api/session", (_req: Request, res: Response) => {
  const sessionId = randomUUID();
  getOrCreateSession(sessionId);
  res.json({ sessionId });
});

app.listen(PORT, () => {
  console.log(`Multi-agent orchestrator listening on http://localhost:${PORT}`);
});
