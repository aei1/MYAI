const messagesEl = document.getElementById("messages");
const formEl = document.getElementById("chat-form");
const inputEl = document.getElementById("chat-input");
const sendBtn = document.getElementById("send-btn");
const agentListEl = document.getElementById("agent-list");

let sessionId = null;

async function init() {
  const res = await fetch("/api/session", { method: "POST" });
  const data = await res.json();
  sessionId = data.sessionId;

  const agentsRes = await fetch("/api/agents");
  const agentsData = await agentsRes.json();
  renderAgentList(agentsData.specialists ?? []);
}

function renderAgentList(specialists) {
  agentListEl.innerHTML = "";
  const card = (name, purpose) => {
    const div = document.createElement("div");
    div.className = "agent-card";
    div.innerHTML = `<div class="name">${escapeHtml(name)}</div><div class="purpose">${escapeHtml(purpose)}</div>`;
    return div;
  };
  agentListEl.appendChild(card("Orchestrator", "Central coordinator — routes work to the agents below."));
  for (const spec of specialists) {
    agentListEl.appendChild(card(spec.id, spec.purpose));
  }
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function addMessage(role, text) {
  const div = document.createElement("div");
  div.className = `msg ${role}`;
  div.textContent = text;
  messagesEl.appendChild(div);
  scrollToBottom();
  return div;
}

function addToolBadge(label) {
  const div = document.createElement("div");
  div.className = "tool-badge";
  div.textContent = label;
  messagesEl.appendChild(div);
  scrollToBottom();
}

function addErrorMessage(text) {
  const div = document.createElement("div");
  div.className = "error-msg";
  div.textContent = `⚠ ${text}`;
  messagesEl.appendChild(div);
  scrollToBottom();
}

function addApprovalCard(approval) {
  const div = document.createElement("div");
  div.className = "approval-card";
  div.innerHTML = `
    <div class="title">Approval needed: ${escapeHtml(approval.toolName)}</div>
    <div>${escapeHtml(approval.reason)}</div>
    <div class="actions">
      <button class="approve">Approve</button>
      <button class="deny">Deny</button>
    </div>
  `;
  messagesEl.appendChild(div);
  scrollToBottom();

  const decide = async (approved) => {
    div.classList.add("resolved");
    div.querySelector(".actions").innerHTML = approved ? "Approved" : "Denied";
    await fetch("/api/approve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId, approvalId: approval.id, approved }),
    });
  };

  div.querySelector(".approve").addEventListener("click", () => decide(true));
  div.querySelector(".deny").addEventListener("click", () => decide(false));
}

function scrollToBottom() {
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

async function sendMessage(message) {
  addMessage("user", message);
  sendBtn.disabled = true;

  let assistantBubble = null;
  const ensureBubble = () => {
    if (!assistantBubble) assistantBubble = addMessage("assistant", "");
    return assistantBubble;
  };

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId, message }),
    });

    if (!res.ok || !res.body) {
      const errData = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
      addErrorMessage(errData.error ?? "Request failed.");
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let sepIndex;
      while ((sepIndex = buffer.indexOf("\n\n")) !== -1) {
        const rawEvent = buffer.slice(0, sepIndex);
        buffer = buffer.slice(sepIndex + 2);
        handleSseEvent(rawEvent, ensureBubble);
      }
    }
  } catch (err) {
    addErrorMessage(err instanceof Error ? err.message : String(err));
  } finally {
    sendBtn.disabled = false;
  }
}

function handleSseEvent(rawEvent, ensureBubble) {
  let eventType = "message";
  let dataLine = "";
  for (const line of rawEvent.split("\n")) {
    if (line.startsWith("event:")) eventType = line.slice(6).trim();
    else if (line.startsWith("data:")) dataLine += line.slice(5).trim();
  }
  if (!dataLine) return;

  let payload;
  try {
    payload = JSON.parse(dataLine);
  } catch {
    return;
  }

  switch (eventType) {
    case "text": {
      const bubble = ensureBubble();
      bubble.textContent += payload.text;
      scrollToBottom();
      break;
    }
    case "tool_use":
      addToolBadge(`🔧 ${payload.name}`);
      break;
    case "approval_request":
      addApprovalCard(payload.approval ?? payload);
      break;
    case "error":
      addErrorMessage(payload.message ?? "Unknown error.");
      break;
    case "done":
      break;
    default:
      break;
  }
}

formEl.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = inputEl.value.trim();
  if (!text) return;
  inputEl.value = "";
  sendMessage(text);
});

inputEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    formEl.requestSubmit();
  }
});

init();
