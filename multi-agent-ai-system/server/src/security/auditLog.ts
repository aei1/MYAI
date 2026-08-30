import { appendFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { AuditEvent } from "../types.js";

// Resolved from the process working directory (project root) so this works
// identically whether run via `tsx` against server/src or the compiled dist/.
const AUDIT_FILE = join(process.cwd(), "data", "audit-log.json");

export async function recordAuditEvent(event: AuditEvent): Promise<void> {
  await mkdir(dirname(AUDIT_FILE), { recursive: true });
  await appendFile(AUDIT_FILE, `${JSON.stringify(event)}\n`, "utf-8");
}
