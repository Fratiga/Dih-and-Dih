// node sacar.js pagina.html salida.json : abre la página en Chrome sin ventana y guarda window.__datos
const { spawn } = require("child_process");
const fs = require("fs");
const RAIZ = "C:/Users/mherr/OneDrive/Desktop/dnd/dnd_compendio";
const WebSocket = require(RAIZ + "/servidor/estocatta/node_modules/ws");
const puerto = 9300 + Math.floor(Math.random() * 400);
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", "--disable-gpu", "--allow-file-access-from-files", "--remote-debugging-port=" + puerto, "--user-data-dir=" + __dirname + "/perfil-sacar", "about:blank"], { stdio: "ignore" });
const dormir = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let obj = null;
  for (let i = 0; i < 60 && !obj; i++) { await dormir(250); try { obj = (await (await fetch(`http://127.0.0.1:${puerto}/json/list`)).json()).find(t => t.type === "page"); } catch (e) {} }
  const ws = new WebSocket(obj.webSocketDebuggerUrl); await new Promise(r => ws.on("open", r));
  let id = 0; const pend = new Map();
  ws.on("message", d => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cmd = (method, params) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
  await cmd("Page.enable");
  await cmd("Page.navigate", { url: process.argv[2] });
  for (let i = 0; i < 120; i++) { await dormir(400); const r = await cmd("Runtime.evaluate", { expression: "!!window.__listo", returnByValue: true }); if (r.result.result.value) break; }
  const r = await cmd("Runtime.evaluate", { expression: "window.__datos", returnByValue: true });
  fs.writeFileSync(process.argv[3], r.result.result.value || "null"); console.log("guardado", process.argv[3]);
  chrome.kill(); process.exit(0);
})().catch(e => { console.error(e); chrome.kill(); process.exit(1); });
