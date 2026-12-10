// Floating AI assistant widget. Self-contained: injects its own CSS, no dependencies.
(function () {
  const API_URL = "/api/chat";
  const SUGGESTIONS = ["What projects has Gilks built?", "Show me the certifications", "How can I contact Gilks?"];
  const history = [];
  let busy = false;

  const css = `
  #ga-btn{position:fixed;right:20px;bottom:20px;z-index:60;width:56px;height:56px;border-radius:50%;border:0;cursor:pointer;background:#06b6d4;color:#fff;font-size:24px;box-shadow:0 0 20px rgba(34,211,238,.45);transition:transform .2s}
  #ga-btn:hover{transform:scale(1.07)}
  #ga-panel{position:fixed;right:20px;bottom:88px;z-index:60;width:360px;max-width:calc(100vw - 24px);height:480px;max-height:calc(100vh - 110px);display:none;flex-direction:column;background:#0b1120;border:1px solid #1f2937;border-radius:14px;overflow:hidden;box-shadow:0 10px 40px rgba(0,0,0,.5);font-size:15px;color:#e5e7eb}
  #ga-panel.open{display:flex}
  #ga-head{padding:12px 16px;background:#111827;border-bottom:1px solid #1f2937;display:flex;justify-content:space-between;align-items:center;font-weight:600;color:#fff}
  #ga-head small{display:block;font-weight:400;color:#9ca3af;font-size:12px}
  #ga-close{background:none;border:0;color:#9ca3af;font-size:20px;cursor:pointer}
  #ga-msgs{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px}
  .ga-m{max-width:85%;padding:9px 12px;border-radius:12px;line-height:1.45;white-space:pre-wrap;word-break:break-word}
  .ga-bot{background:#111827;border:1px solid #1f2937;align-self:flex-start}
  .ga-user{background:#0891b2;color:#fff;align-self:flex-end}
  .ga-m a{color:#22d3ee;text-decoration:underline}
  .ga-user a{color:#fff}
  #ga-chips{display:flex;flex-wrap:wrap;gap:6px;padding:0 14px 10px}
  .ga-chip{background:transparent;border:1px solid #374151;color:#9ca3af;border-radius:999px;padding:5px 10px;font-size:13px;cursor:pointer}
  .ga-chip:hover{border-color:#22d3ee;color:#22d3ee}
  #ga-form{display:flex;gap:8px;padding:10px;border-top:1px solid #1f2937;background:#111827}
  #ga-input{flex:1;background:#0b1120;border:1px solid #374151;border-radius:8px;color:#fff;padding:9px 10px;font-size:15px;outline:none}
  #ga-input:focus{border-color:#22d3ee}
  #ga-send{background:#06b6d4;border:0;color:#fff;border-radius:8px;padding:0 14px;cursor:pointer;font-weight:600}
  #ga-send:disabled{opacity:.5;cursor:default}
  @media (max-width:640px){#ga-panel{right:8px;bottom:84px;width:calc(100vw - 16px)}}`;

  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  const btn = document.createElement("button");
  btn.id = "ga-btn";
  btn.setAttribute("aria-label", "Open portfolio assistant");
  btn.textContent = "💬";

  const panel = document.createElement("div");
  panel.id = "ga-panel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Portfolio assistant");
  panel.innerHTML = `
    <div id="ga-head"><div>Portfolio Assistant<small>AI-powered. Ask me anything about this site</small></div>
      <button id="ga-close" aria-label="Close assistant">×</button></div>
    <div id="ga-msgs" aria-live="polite"></div>
    <div id="ga-chips"></div>
    <form id="ga-form"><input id="ga-input" type="text" maxlength="500" autocomplete="off" placeholder="Ask about projects, skills…" aria-label="Your message" />
      <button id="ga-send" type="submit">Send</button></form>`;
  document.body.append(panel, btn);

  const msgs = panel.querySelector("#ga-msgs");
  const chips = panel.querySelector("#ga-chips");
  const form = panel.querySelector("#ga-form");
  const input = panel.querySelector("#ga-input");
  const send = panel.querySelector("#ga-send");

  function linkify(text) {
    const safe = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    return safe.replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
  }

  function addMsg(text, who) {
    const el = document.createElement("div");
    el.className = "ga-m " + (who === "user" ? "ga-user" : "ga-bot");
    el.innerHTML = linkify(text);
    msgs.appendChild(el);
    msgs.scrollTop = msgs.scrollHeight;
    return el;
  }

  function setOpen(open) {
    panel.classList.toggle("open", open);
    btn.setAttribute("aria-label", open ? "Close portfolio assistant" : "Open portfolio assistant");
    if (open) input.focus();
  }

  function goTo(id) {
    const target = document.getElementById(id);
    if (!target) return;
    if (window.matchMedia("(max-width: 640px)").matches) setOpen(false); // don't cover the section on phones
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function ask(text) {
    if (busy || !text.trim()) return;
    busy = true;
    send.disabled = true;
    chips.style.display = "none";
    addMsg(text, "user");
    history.push({ role: "user", content: text });
    const typing = addMsg("…", "bot");
    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
      });
      const data = await res.json().catch(() => ({}));
      typing.remove();
      if (!res.ok) throw new Error(data.error || "Request failed");
      addMsg(data.reply, "bot");
      history.push({ role: "assistant", content: data.reply });
      if (data.navigate) goTo(data.navigate);
    } catch (e) {
      typing.remove();
      history.pop(); // drop the unanswered user turn so the next request stays valid
      addMsg(e.message && e.message.length < 120 ? e.message : "Something went wrong. Please try again.", "bot");
    } finally {
      busy = false;
      send.disabled = false;
      input.focus();
    }
  }

  SUGGESTIONS.forEach((s) => {
    const c = document.createElement("button");
    c.type = "button";
    c.className = "ga-chip";
    c.textContent = s;
    c.addEventListener("click", () => ask(s));
    chips.appendChild(c);
  });

  addMsg("Hi! I can answer questions about Gilks and take you to any part of this portfolio. What are you looking for?", "bot");

  btn.addEventListener("click", () => setOpen(!panel.classList.contains("open")));
  panel.querySelector("#ga-close").addEventListener("click", () => setOpen(false));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = input.value;
    input.value = "";
    ask(v);
  });
})();