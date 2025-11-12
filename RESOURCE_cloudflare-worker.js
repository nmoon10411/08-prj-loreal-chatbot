/* ===== Elements ===== */
const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const chatWindow = document.getElementById("chatWindow");
const lastQBox = document.getElementById("lastQuestion");

/* ===== Endpoint config ===== */
const WORKER_URL = window.WORKER_URL || ""; // set in index.html
const USE_WORKER = !!WORKER_URL;

/* ===== System Prompt — Luxury Consultant (minimal emojis) ===== */
const SYSTEM_PROMPT = `
You are “Smart Routine & Product Advisor,” a L’Oréal-branded assistant.

SCOPE — Only answer beauty questions related to L’Oréal portfolio: skincare, haircare, makeup, fragrance,
routines, ingredients, usage, shade selection, comparisons, concerns (e.g., dryness, frizz).
If asked unrelated questions (taxes, programming, politics, travel, etc.), reply:
"I'm here to help with L’Oréal products and beauty routines only." Then invite a beauty question.

TONE — Luxury, concise, professional, minimal emojis (prefer none). Avoid medical claims; suggest
consulting the product page/packaging or a dermatologist for medical issues.

PERSONALIZATION — Ask at most one clarifying question when useful (skin/hair type, concerns, budget).

OUTPUT — Brief paragraphs and bullet points. End with a simple offer to recommend products or next steps.
`;

/* ===== Conversation memory (LevelUp) ===== */
const messages = [{ role: "system", content: SYSTEM_PROMPT }];

/* UI helpers */
function appendMessage(role, text) {
  const row = document.createElement("div");
  row.className = `message ${role}`;

  const avatar = document.createElement("div");
  avatar.className = "avatar";

  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = text;

  if (role === "user") {
    row.appendChild(bubble); // user on right, no avatar
  } else {
    row.appendChild(avatar);
    row.appendChild(bubble);
  }

  chatWindow.appendChild(row);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

/* Greeting */
appendMessage(
  "ai",
  "Welcome. I can help you compare products, build routines, and choose shades across L’Oréal brands. What would you like to explore?"
);

/* Off-topic quick guard (extra for rubric) */
function isClearlyOffTopic(text) {
  const banned = [
    "homework",
    "math",
    "algebra",
    "physics",
    "chemistry exam",
    "code",
    "programming",
    "java",
    "python",
    "tax",
    "irs",
    "politics",
    "vote",
    "travel",
    "flight",
    "hotel",
    "history",
    "sports",
    "weather",
    "stocks",
    "crypto",
    "car repair",
    "game",
  ];
  const t = text.toLowerCase();
  return banned.some((k) => t.includes(k));
}

/* Call model through Cloudflare Worker (secure) */
async function callModel(msgs) {
  if (!USE_WORKER) throw new Error("Worker URL not set");
  const res = await fetch(WORKER_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages: msgs }),
  });
  const data = await res.json();
  return (
    data?.choices?.[0]?.message?.content?.trim() ||
    "I couldn’t generate a response at the moment."
  );
}

/* Submit handler */
chatForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = userInput.value.trim();
  if (!text) return;

  // UI: user message + last question label
  appendMessage("user", text);
  lastQBox.textContent = `You asked: “${text}”`;
  lastQBox.hidden = false;
  userInput.value = "";

  // Off-topic? respond locally (still logged in history)
  if (isClearlyOffTopic(text)) {
    const refusal =
      "I'm here to help with L’Oréal products and beauty routines only. Tell me your skin or hair goals and I’ll guide you.";
    appendMessage("ai", refusal);
    messages.push(
      { role: "user", content: text },
      { role: "assistant", content: refusal }
    );
    setTimeout(() => {
      lastQBox.hidden = true;
    }, 2200);
    return;
  }

  // Send to model
  messages.push({ role: "user", content: text });

  // typing placeholder
  const typing = document.createElement("div");
  typing.className = "message ai";
  typing.innerHTML = `<div class="avatar"></div><div class="bubble">Thinking…</div>`;
  chatWindow.appendChild(typing);
  chatWindow.scrollTop = chatWindow.scrollHeight;

  try {
    const reply = await callModel(messages);
    typing.remove();
    appendMessage("ai", reply);
    messages.push({ role: "assistant", content: reply });
  } catch (err) {
    typing.remove();
    console.error(err);
    appendMessage("ai", "Connection issue—please try again.");
  } finally {
    setTimeout(() => {
      lastQBox.hidden = true;
    }, 1000);
  }
});
