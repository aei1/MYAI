# Multi-Agent AI System (MVP)

A working implementation of the MVP configuration from the *Multi-Agent AI System
Specification*: an AI Orchestrator that delegates to nine specialist agents, backed
by the Claude Agent SDK, with a permission gateway, memory, and error recovery —
exposed through a web chat UI.

## Agents included (MVP scope)

| Agent | Role |
|---|---|
| **AI Orchestrator** | Top-level agent. Understands the request, delegates, consolidates results. |
| Planning | Breaks a goal into an ordered, verifiable task list. |
| Code Generation | Implements features/fixes/refactors. |
| Code Review | Read-only review of diffs for bugs and risk. |
| Test | Writes and runs tests, reports evidence. |
| Debug | Root-causes failures and proposes minimal fixes. |
| Documentation | Keeps docs in sync with the actual implementation. |
| Memory | Persists and retrieves durable project facts (`data/memory.json`). |
| Security & Permission Gateway | Explains risk; the real enforcement is code-level (see below). |
| Error Recovery | Diagnoses failures and recommends retry vs. escalate. |

The other 19 agents from the full spec (Architecture, Backend, Frontend, Database,
DevOps, Security, Performance, API Integration, tutors, Research, Personal Assistant,
QA, Monitoring, UI/UX, Graphic Design) are intentionally **not** built yet — the spec's
own recommendation is to stabilize this core first. Adding one later means writing an
`AgentDefinition` + `AgentContract` under `server/src/agents/` and registering it in
`server/src/agents/index.ts`; no other redesign is required.

## How it maps to the spec

- **Standard Agent Contract** (`server/src/types.ts`): every agent carries an
  `AgentContract` (purpose, skills, allowed tools, permission level, success criteria)
  even though routing itself is handled by the Claude Agent SDK's subagent mechanism.
- **Security & Permission Gateway** is enforced for real in
  `server/src/security/gateway.ts`: every tool call from every agent passes through
  `PermissionGateway.canUseTool`, which classifies risk (destructive commands, secrets
  paths, financial/deploy-sounding tool names) and pauses — via a promise — until a
  human clicks Approve/Deny in the chat UI. This is the concrete implementation of the
  spec's "require human approval for destructive, financial, privacy-sensitive, or
  high-impact actions" rule.
- **Error Recovery** is split in two: bounded retry of a whole task is a code-level
  loop (`server/src/orchestrator/runTask.ts`, max 2 retries with backoff), while
  diagnosing *why* something failed is delegated to the conversational `error-recovery`
  agent.
- **Audit log**: every tool call and approval decision is appended to
  `data/audit-log.json`.

## Setup

```bash
cd multi-agent-ai-system
npm install
cp .env.example .env   # then fill in ANTHROPIC_API_KEY
npm run dev
```

Open http://localhost:3000.

## Project layout

```
server/src/
  index.ts              Express app: /api/session, /api/chat (SSE), /api/approve, /api/agents
  types.ts              Standard Agent Contract + risk/approval/audit types
  agents/                One file per specialist (AgentDefinition + AgentContract) + orchestrator prompt
  orchestrator/runTask.ts  Bounded-retry wrapper around query()
  security/              Risk classification, approval gate, audit log
  memory/store.ts         JSON-file memory persistence
  tools/memoryTools.ts    In-process MCP tools (memory_get/set/list/delete) exposed to the Memory agent
web/                    Static chat UI (no build step): sidebar of agents, streaming chat, approval cards
data/                   Runtime state: memory.json, audit-log.json (gitignored)
```

## Known limitations (MVP)

- Sessions and pending approvals are kept in memory — restarting the server drops them.
- Risk classification is a small heuristic pattern list, not a full policy engine; tune
  it in `server/src/security/gateway.ts` before trusting it with anything real.
- Conversation continuity relies on the SDK's `resume` option keyed by the session id
  returned in its message stream; verify this against the installed SDK version if you
  see context not persisting across turns.
