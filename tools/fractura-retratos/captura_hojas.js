// Captura las hojas de revisión de adornos (hoja_adornos.html) con Chrome sin ventana, a tamaño real.
// node tools/fractura-retratos/captura_hojas.js <carpeta de salida> [facción ...]   (con el servidor local en :8852)
const { spawn } = require("child_process");
const fs = require("fs"), path = require("path");
const WebSocket = require(path.join(__dirname, "../../servidor/estocatta/node_modules/ws"));
const salida = process.argv[2], pedidas = process.argv.slice(3);
const FAC = { "caballeros-del-reino": 13, "trono-de-ceniza": 14, mravec: 13, "santos-de-asmodeo": 12, "hijos-del-acero": 12, "compania-dorada": 14, "academia-arcana-de-dolbred": 13, nikaalia: 12, okran: 19, seosan: 11, pelgiria: 10, nernib: 13, balutia: 13, heroes: 15, criaturas: 11 };
const puerto = 9300 + Math.floor(Math.random() * 400);
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", "--disable-gpu", "--remote-debugging-port=" + puerto, "--user-data-dir=" + path.join(salida, "perfil-" + puerto), "--window-size=1000,1000", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
const dormir = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let obj = null;
  for (let i = 0; i < 60 && !obj; i++) { await dormir(250); try { obj = (await (await fetch(`http://127.0.0.1:${puerto}/json/list`)).json()).find(t => t.type === "page"); } catch (e) { /* aún no */ } }
  const ws = new WebSocket(obj.webSocketDebuggerUrl); await new Promise(r => ws.on("open", r));
  let id = 0; const pend = new Map();
  ws.on("message", d => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cmd = (method, params) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
  await cmd("Page.enable");
  for (const f of (pedidas.length ? pedidas : Object.keys(FAC))) for (let desde = 0; desde < FAC[f]; desde += 12) {
    await cmd("Page.navigate", { url: `http://localhost:8852/tools/fractura-retratos/hoja_adornos.html?f=${f}&desde=${desde}` });
    await dormir(3500);
    const r = await cmd("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1000, height: 1000, scale: 1 } });
    fs.writeFileSync(path.join(salida, `${f}-${desde}.png`), Buffer.from(r.result.data, "base64"));
    console.log("hecha", f, desde);
  }
  ws.close(); chrome.kill(); process.exit(0);
})().catch(e => { console.error(e); chrome.kill(); process.exit(1); });
