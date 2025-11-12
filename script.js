const chatWindow = document.getElementById("chatWindow");
const userInput = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");

// Add a message to chat
function addMessage(sender, text, className = "") {
  const msg = document.createElement("p");
  msg.innerHTML = `<strong>${sender}:</strong> ${text}`;
  if (className) msg.classList.add(className);
  chatWindow.appendChild(msg);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

// Send message to Worker → Assistant
async function sendMessage() {
  const message = userInput.value.trim();
  if (!message) return;

  // Display your message
  addMessage("You", message);
  userInput.value = "";

  // Add “Advisor is thinking…” temporary message
  const thinkingMsg = document.createElement("p");
  thinkingMsg.innerHTML = `<em>Advisor is thinking...</em>`;
  thinkingMsg.classList.add("thinking");
  chatWindow.appendChild(thinkingMsg);
  chatWindow.scrollTop = chatWindow.scrollHeight;

  try {
    const response = await fetch(window.WORKER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [{ role: "user", content: message }],
      }),
    });

    const data = await response.json();
    const reply = data.reply || "Sorry — I couldn’t process that.";

    // Remove the “thinking” line and show real response
    thinkingMsg.remove();
    addMessage("Advisor", reply);
  } catch (error) {
    console.error(error);
    thinkingMsg.remove();
    addMessage("Advisor", "Network error — please try again.");
  }
}

// Click Send
sendBtn.addEventListener("click", sendMessage);

// Press Enter to send
userInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    sendMessage();
  }
});
