import { createSdkMcpServer, tool } from "@anthropic-ai/claude-agent-sdk";
import { z } from "zod";
import { getMemory, setMemory, listMemory, deleteMemory } from "../memory/store.js";

const memoryGet = tool(
  "memory_get",
  "Retrieve a previously stored project fact, decision, or preference by key.",
  { key: z.string().describe("Memory key to look up") },
  async ({ key }) => {
    const value = await getMemory(key);
    return {
      content: [
        {
          type: "text",
          text: value === undefined ? `No memory found for key "${key}".` : JSON.stringify(value),
        },
      ],
    };
  },
);

const memorySet = tool(
  "memory_set",
  "Store or update a project fact, decision, preference, or task state under a key.",
  {
    key: z.string().describe("Memory key"),
    value: z.string().describe("Value to store (plain text or JSON string)"),
  },
  async ({ key, value }) => {
    await setMemory(key, value);
    return { content: [{ type: "text", text: `Stored memory "${key}".` }] };
  },
);

const memoryList = tool(
  "memory_list",
  "List all stored memory keys and when they were last updated.",
  {},
  async () => {
    const entries = await listMemory();
    return { content: [{ type: "text", text: JSON.stringify(entries) }] };
  },
);

const memoryDelete = tool(
  "memory_delete",
  "Delete a stored memory entry by key (use when information becomes stale or irrelevant).",
  { key: z.string() },
  async ({ key }) => {
    const removed = await deleteMemory(key);
    return { content: [{ type: "text", text: removed ? `Deleted "${key}".` : `No entry for "${key}".` }] };
  },
);

export const memoryToolServer = createSdkMcpServer({
  name: "memory-tools",
  version: "1.0.0",
  instructions:
    "Use these tools to persist and retrieve approved project context across tasks. Do not store secrets or sensitive personal data.",
  tools: [memoryGet, memorySet, memoryList, memoryDelete],
});
