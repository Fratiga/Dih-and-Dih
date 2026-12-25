/* Brawl: capturas de un escenario con los luchadores encima, al tamaño de pantalla de verdad.
   Abre el juego compilado en un Chrome sin ventana, empieza una partida en el escenario pedido con
   tres luchadores de CPU y guarda una captura cada cierto tiempo (el ambiente del 3D se mueve con
   el reloj real, así que entre captura y captura espera de verdad).

   Uso: node tools/brawl-escenario.mjs <carpeta de salida> [opciones]
     --dist <carpeta>      juego compilado (por defecto app/dist-brawl)
     --escenario <n>       índice en ESCENARIOS_PRUEBA (por defecto 2, la atalaya)
     --calidad 1,2         resoluciones del 3D a comparar (?fondo3d=N)
     --ancho 1920          ancho de la ventana (alto en 16:9)
     --capturas 4          cuántas capturas por calidad
     --cada 2500           milisegundos entre capturas
     --luchadores 0,3,4    índices en PERSONAJES
     --query dragon=0      parámetros extra para la dirección */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const SALIDA = path.resolve(args[0] || path.join(os.tmpdir(), "brawl-escenario"));
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const DIST = path.resolve(opt("dist", path.join(RAIZ, "app/dist-brawl")));
const ESCENARIO = Number(opt("escenario", "2"));
const CALIDADES = opt("calidad", "1,2").split(",").map(Number);
const ANCHO = Number(opt("ancho", "1920")), ALTO = Math.round(ANCHO * 9 / 16);
const CAPTURAS = Number(opt("capturas", "4")), CADA = Number(opt("cada", "2500"));
const LUCHADORES = opt("luchadores", "0,3,4").split(",").map(Number);
const EXTRA = opt("query", "");   // más parámetros para la dirección, p. ej. "dragon=0"

const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const servidor = http.createServer((q, r) => {
  const url = decodeURIComponent(new URL(q.url, "http://x").pathname);
  const ruta = url.startsWith("/app/dist-brawl/") ? path.join(DIST, url.slice("/app/dist-brawl/".length)) : path.join(RAIZ, url);
  if (!fs.existsSync(ruta) || fs.statSync(ruta).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { "content-type": TIPOS[path.extname(ruta)] || "application/octet-stream" });
  fs.createReadStream(ruta).pipe(r);
});
await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
const ORIGEN = `http://127.0.0.1:${servidor.address().port}`;

const CHROME = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find((c) => fs.existsSync(c));
const perfil = fs.mkdtempSync(path.join(os.tmpdir(), "brawl-chrome-"));
const puerto = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${puerto}`, `--user-data-dir=${perfil}`, `--window-size=${ANCHO},${ALTO}`,
  "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--mute-audio", "about:blank"], { stdio: "ignore" });
let ws = null;
for (let i = 0; i < 50 && !ws; i++) {
  await new Promise((r) => setTimeout(r, 200));
  try { const l = await (await fetch(`http://127.0.0.1:${puerto}/json/list`)).json(); const p = l.find((t) => t.type === "page"); if (p) ws = new WebSocket(p.webSocketDebuggerUrl); } catch { /* arrancando */ }
}
await new Promise((ok) => ws.addEventListener("open", ok, { once: true }));
let nId = 0; const pend = new Map();
ws.addEventListener("message", (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); }
  // errores de la página, para no quedarse mirando una captura negra
  if (d.method === "Runtime.exceptionThrown") console.error("Error en la página:", d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
  if (d.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(d.params.type)) console.error(`consola (${d.params.type}):`, d.params.args.map((a) => a.value ?? a.description).join(" "));
});
const cdp = (method, params = {}) => new Promise((ok, mal) => { const id = ++nId; pend.set(id, (d) => (d.error ? mal(new Error(`${method}: ${d.error.message}`)) : ok(d.result))); ws.send(JSON.stringify({ id, method, params })); });
const evaluar = async (expr) => { const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

try {
  await cdp("Page.enable");
  await cdp("Runtime.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: ANCHO, height: ALTO, deviceScaleFactor: 1, mobile: false });
  fs.mkdirSync(SALIDA, { recursive: true });
  for (const q of CALIDADES) {
    const url = `${ORIGEN}/app/dist-brawl/brawl.html?directo&fondo3d=${q}${EXTRA ? "&" + EXTRA : ""}`;
    await cdp("Page.navigate", { url }); await esperar(800);
    const menu = { ranuras: [0, 1, 2, 3].map((i) => ({ fuente: LUCHADORES[i] != null ? "ia2" : "nadie", pj: LUCHADORES[i] ?? 0, equipo: i % 2 })), escenario: ESCENARIO, reglas: 0, equipos: false, fuegoAmigo: false, cajas: false };
    await evaluar(`localStorage.setItem("compendioAdmin","1"); localStorage.setItem("brawlMenu", ${JSON.stringify(JSON.stringify(menu))}); true`);
    await cdp("Page.navigate", { url });
    for (let i = 0; i < 40; i++) { await esperar(250); if (await evaluar(`!![...document.querySelectorAll("button")].find(b => ["Empezar", "¡A luchar!"].includes(b.textContent.trim()))`)) break; }
    await evaluar(`[...document.querySelectorAll("button")].find(b => ["Empezar", "¡A luchar!"].includes(b.textContent.trim())).click(); true`);
    for (let i = 0; i < 60; i++) { await esperar(250); if (await evaluar(`!!(window.brawl && brawl.escena())`)) break; }
    await esperar(1500);
    for (let k = 0; k < CAPTURAS; k++) {
      const shot = await cdp("Page.captureScreenshot", { format: "png" });
      const f = path.join(SALIDA, `calidad${q}-${k}.png`);
      fs.writeFileSync(f, Buffer.from(shot.data, "base64"));
      console.log(f);
      await esperar(CADA);
    }
  }
} finally {
  try { ws.close(); } catch { /* nada */ }
  chrome.kill(); servidor.close();
  setTimeout(() => { try { fs.rmSync(perfil, { recursive: true, force: true }); } catch { /* aún en uso */ } }, 1500);
}
