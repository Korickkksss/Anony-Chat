const http = require("http");
const { WebSocketServer } = require("ws");

const html = "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<title>StrangerChat \u2013 talk to someone random</title>\n<style>\n  :root{--bg:#f5f6fa;--card:#fff;--me:#4f46e5;--mebtx:#fff;--them:#e6e8ef;--tx:#1b1e27;--mut:#6b7280}\n  :root[data-theme=dark]{--bg:#0f1115;--card:#181b22;--them:#262b36;--tx:#e8eaf0;--mut:#8b92a5}\n  header div{display:flex;gap:12px;align-items:center}\n  #theme{padding:6px 10px;background:var(--them);color:var(--tx);font-size:16px}\n  *{box-sizing:border-box}\n  html,body{height:100%;margin:0;background:var(--bg);color:var(--tx);font-family:system-ui,sans-serif}\n  #app{max-width:640px;height:100%;margin:auto;display:flex;flex-direction:column}\n  header{padding:14px 16px;display:flex;justify-content:space-between;align-items:center}\n  header b{font-size:18px} header span{color:var(--mut);font-size:13px}\n  #log{flex:1;overflow-y:auto;padding:8px 16px;display:flex;flex-direction:column;gap:6px}\n  .m{max-width:78%;padding:8px 12px;border-radius:16px;word-wrap:break-word;white-space:pre-wrap}\n  .me{align-self:flex-end;background:var(--me);color:#fff} .them{align-self:flex-start;background:var(--them)}\n  .sys{align-self:center;color:var(--mut);font-size:13px}\n  #bar{display:flex;gap:8px;padding:12px 16px;padding-bottom:calc(12px + env(safe-area-inset-bottom,0px))}\n  input{flex:1;padding:12px;border-radius:12px;border:0;background:var(--card);color:var(--tx);font-size:16px}\n  button{padding:12px 16px;border:0;border-radius:12px;background:var(--me);color:#fff;font-size:15px;cursor:pointer}\n  button.alt{background:var(--them);color:var(--tx)} button:disabled,input:disabled{opacity:.5}\n</style>\n</head>\n<body>\n<div id=\"app\">\n  <header><b>StrangerChat</b><div><span id=\"count\"></span><button id=\"theme\" title=\"Toggle dark mode\">\ud83c\udf19</button></div></header>\n  <div id=\"log\"></div>\n  <div id=\"bar\">\n    <button id=\"go\">Start</button>\n    <input id=\"txt\" placeholder=\"Say something nice...\" maxlength=\"500\" autocomplete=\"off\" disabled>\n    <button id=\"snd\" disabled>Send</button>\n  </div>\n</div>\n<script>\nconst log = document.getElementById(\"log\"), txt = document.getElementById(\"txt\"),\n      go = document.getElementById(\"go\"), snd = document.getElementById(\"snd\"),\n      count = document.getElementById(\"count\");\nlet ws, chatting = false, typingEl = null, typingTimer, lastTyping = 0;\n\nfunction add(cls, text){\n  const d = document.createElement(\"div\"); d.className = \"m \" + cls; d.textContent = text;\n  log.appendChild(d); log.scrollTop = log.scrollHeight; return d;\n}\nfunction state(s){\n  chatting = s === \"chat\";\n  txt.disabled = snd.disabled = !chatting;\n  go.textContent = s === \"idle\" ? \"Start\" : (s === \"wait\" ? \"Cancel\" : \"Next\");\n  go.className = s === \"idle\" ? \"\" : \"alt\";\n  if (chatting) txt.focus();\n}\nfunction connect(){\n  ws = new WebSocket((location.protocol === \"https:\" ? \"wss://\" : \"ws://\") + location.host);\n  ws.onopen = () => add(\"sys\", \"Connected. Press Start to meet a stranger.\");\n  ws.onclose = () => { state(\"idle\"); add(\"sys\", \"Disconnected. Reconnecting...\"); setTimeout(connect, 2000); };\n  ws.onmessage = e => {\n    const m = JSON.parse(e.data);\n    if (m.t === \"online\") count.textContent = m.n + \" online\";\n    if (m.t === \"waiting\") { log.innerHTML = \"\"; add(\"sys\", \"Looking for someone...\"); state(\"wait\"); }\n    if (m.t === \"matched\") { log.innerHTML = \"\"; add(\"sys\", \"You're chatting with a stranger. Say hi!\"); state(\"chat\"); }\n    if (m.t === \"left\") { add(\"sys\", \"Stranger has left.\"); state(\"idle\"); }\n    if (m.t === \"idle\") state(\"idle\");\n    if (m.t === \"msg\") { typingEl && typingEl.remove(); typingEl = null; add(\"them\", m.text); }\n    if (m.t === \"typing\") {\n      if (!typingEl) typingEl = add(\"sys\", \"Stranger is typing...\");\n      clearTimeout(typingTimer);\n      typingTimer = setTimeout(() => { typingEl && typingEl.remove(); typingEl = null; }, 1500);\n    }\n  };\n}\nfunction sendMsg(){\n  const t = txt.value.trim(); if (!t || !chatting) return;\n  ws.send(JSON.stringify({ t: \"msg\", text: t })); add(\"me\", t); txt.value = \"\";\n}\ngo.onclick = () => {\n  if (go.textContent === \"Cancel\") return ws.send(JSON.stringify({ t: \"stop\" }));\n  ws.send(JSON.stringify({ t: \"find\" }));\n};\nsnd.onclick = sendMsg;\ntxt.onkeydown = e => { if (e.key === \"Enter\") sendMsg(); };\ntxt.oninput = () => { const n = Date.now(); if (n - lastTyping > 1000) { lastTyping = n; ws.send(JSON.stringify({ t: \"typing\" })); } };\nconst root = document.documentElement, tb = document.getElementById(\"theme\");\nfunction setTheme(t){ root.dataset.theme = t; tb.textContent = t === \"dark\" ? \"\u2600\ufe0f\" : \"\ud83c\udf19\"; try{localStorage.setItem(\"theme\",t)}catch(e){} }\nlet saved = null; try{saved = localStorage.getItem(\"theme\")}catch(e){}\nsetTheme(saved || (matchMedia(\"(prefers-color-scheme: dark)\").matches ? \"dark\" : \"light\"));\ntb.onclick = () => setTheme(root.dataset.theme === \"dark\" ? \"light\" : \"dark\");\nconnect();\n</script>\n</body>\n</html>\n";
const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(html);
});
const wss = new WebSocketServer({ server });

let waiting = null;
const send = (ws, o) => ws.readyState === 1 && ws.send(JSON.stringify(o));
const online = () => wss.clients.size;
const broadcastCount = () => wss.clients.forEach(c => send(c, { t: "online", n: online() }));

function leave(ws) {
  if (waiting === ws) waiting = null;
  if (ws.partner) {
    send(ws.partner, { t: "left" });
    ws.partner.partner = null;
    ws.partner = null;
  }
}
function find(ws) {
  leave(ws);
  if (waiting && waiting !== ws && waiting.readyState === 1) {
    ws.partner = waiting; waiting.partner = ws;
    send(ws, { t: "matched" }); send(waiting, { t: "matched" });
    waiting = null;
  } else {
    waiting = ws;
    send(ws, { t: "waiting" });
  }
}

wss.on("connection", ws => {
  ws.partner = null; ws.last = 0;
  broadcastCount();
  ws.on("message", raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (m.t === "find") return find(ws);
    if (m.t === "stop") { leave(ws); return send(ws, { t: "idle" }); }
    if (!ws.partner) return;
    if (m.t === "msg") {
      const now = Date.now();
      if (now - ws.last < 300) return; // basic rate limit
      ws.last = now;
      const text = String(m.text || "").slice(0, 500);
      if (text.trim()) send(ws.partner, { t: "msg", text });
    }
    if (m.t === "typing") send(ws.partner, { t: "typing" });
  });
  ws.on("close", () => { leave(ws); broadcastCount(); });
});

server.listen(process.env.PORT || 3000, () => console.log("Running on :" + (process.env.PORT || 3000)));
