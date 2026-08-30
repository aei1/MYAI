import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";

// Resolved from the process working directory (project root) so this works
// identically whether run via `tsx` against server/src or the compiled dist/.
const MEMORY_FILE = join(process.cwd(), "data", "memory.json");

interface MemoryEntry {
  value: unknown;
  updatedAt: number;
}

type MemoryFile = Record<string, MemoryEntry>;

async function readAll(): Promise<MemoryFile> {
  try {
    const raw = await readFile(MEMORY_FILE, "utf-8");
    return JSON.parse(raw) as MemoryFile;
  } catch {
    return {};
  }
}

async function writeAll(data: MemoryFile): Promise<void> {
  await mkdir(dirname(MEMORY_FILE), { recursive: true });
  await writeFile(MEMORY_FILE, JSON.stringify(data, null, 2), "utf-8");
}

export async function getMemory(key: string): Promise<unknown | undefined> {
  const all = await readAll();
  return all[key]?.value;
}

export async function setMemory(key: string, value: unknown): Promise<void> {
  const all = await readAll();
  all[key] = { value, updatedAt: Date.now() };
  await writeAll(all);
}

export async function listMemory(): Promise<Array<{ key: string; updatedAt: number }>> {
  const all = await readAll();
  return Object.entries(all).map(([key, entry]) => ({ key, updatedAt: entry.updatedAt }));
}

export async function deleteMemory(key: string): Promise<boolean> {
  const all = await readAll();
  if (!(key in all)) return false;
  delete all[key];
  await writeAll(all);
  return true;
}
