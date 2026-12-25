/* Brawl: recorre los menús del juego compilado (portada, menú principal, selección, mapa de
   escenarios) pulsando teclas y guarda capturas a tamaño de pantalla. Imprime los errores de la página.

   Uso: node tools/brawl-menus.mjs <carpeta de salida> [--dist carpeta] [--ancho 1920] [--pasos "..."]
   Pasos, separados por comas:
     espera:MS        esperar
     tecla:CODIGO     pulsar una tecla (Enter, Escape, ArrowDown, Space...)
     clic:TEXTO       pulsar el botón cuyo texto empieza por TEXTO
     captura:NOMBRE   guardar NOMBRE.png
     js:CODIGO        ejecutar código en la página (sin comas; p. ej. brawlMapa.irA(...) no vale, usa js con ;)
   Por defecto: portada, menú, selección, mapa de escenarios, la atalaya en el mapa y su vista previa. */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const SALIDA = path.resolve(args[0] || path.join(os.tmpdir(), "brawl-menus"));
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const DIST = path.resolve(opt("dist", path.join(RAIZ, "app/dist-brawl")));
const ANCHO = Number(opt("ancho", "1920")), ALTO = Math.round(ANCHO * 9 / 16);
const PASOS = opt("pasos", "espera:9000,captura:1-portada,tecla:Enter,espera:3500,captura:2-menu,tecla:Enter,espera:1500,captura:3-seleccion,clic:Elegir escenario,espera:3000,captura:4-mapa,tecla:ArrowUp,espera:2500,captura:5-espesura,tecla:ArrowUp,espera:2500,tecla:Enter,espera:4500,captura:6-previa").split(",");

const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".json": "application/json", ".svg": "image/svg+xml" };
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
  if (d.method === "Runtime.exceptionThrown") console.error("Error en la página:", d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
  if (d.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(d.params.type)) console.error(`consola (${d.params.type}):`, d.params.args.map((a) => a.value ?? a.description).join(" "));
});
const cdp = (method, params = {}) => new Promise((ok, mal) => { const id = ++nId; pend.set(id, (d) => (d.error ? mal(new Error(`${method}: ${d.error.message}`)) : ok(d.result))); ws.send(JSON.stringify({ id, method, params })); });
const evaluar = async (expr) => { const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const TECLAS = { Enter: 13, Escape: 27, Space: 32, ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39, Backspace: 8 };

try {
  await cdp("Page.enable"); await cdp("Runtime.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: ANCHO, height: ALTO, deviceScaleFactor: 1, mobile: false });
  const url = `${ORIGEN}/app/dist-brawl/brawl.html`;
  await cdp("Page.navigate", { url }); await esperar(600);
  await evaluar(`localStorage.setItem("compendioAdmin","1"); true`);
  await cdp("Page.navigate", { url });
  fs.mkdirSync(SALIDA, { recursive: true });
  for (const p of PASOS) {
    const [k, ...resto] = p.split(":"), v = resto.join(":");
    if (k === "espera") await esperar(Number(v));
    else if (k === "tecla") {
      const base = { code: v, key: v === "Space" ? " " : v, windowsVirtualKeyCode: TECLAS[v] ?? 0 };
      await cdp("Input.dispatchKeyEvent", { type: "keyDown", ...base }); await cdp("Input.dispatchKeyEvent", { type: "keyUp", ...base });
    } else if (k === "clic") {
      const ok = await evaluar(`(() => { const b = [...document.querySelectorAll("button")].find(b => b.textContent.trim().startsWith(${JSON.stringify(v)})); if (b) b.click(); return !!b; })()`);
      if (!ok) console.error(`No encuentro el botón «${v}»`);
    } else if (k === "js") {
      console.log(await evaluar(v.replaceAll(";", ",")));
    } else if (k === "captura") {
      const shot = await cdp("Page.captureScreenshot", { format: "png" });
      const f = path.join(SALIDA, `${v}.png`); fs.writeFileSync(f, Buffer.from(shot.data, "base64")); console.log(f);
    }
  }
} finally {
  try { ws.close(); } catch { /* nada */ }
  chrome.kill(); servidor.close();
  setTimeout(() => { try { fs.rmSync(perfil, { recursive: true, force: true }); } catch { /* aún en uso */ } }, 1500);
}
