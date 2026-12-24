// Puente local para probar La Hueste de los Dados contra el SQL de verdad, sin tocar producción.
// Sirve los archivos del repositorio y responde a POST /rpc/<función> ejecutándola en la base de pruebas de Docker
// (contenedor cartas-pruebas, base HUESTE_BD o «hueste») como el admin de prueba, con su sesión simulada.
// Uso: node tools/hueste-local.mjs [puerto]   y abre http://localhost:8870/app/dist-hueste/hueste.html?local
import http from "node:http";
import { spawn } from "node:child_process";
import { readFile, stat, writeFile } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";

const RAIZ = resolve(import.meta.dirname, "..");
const PUERTO = Number(process.argv[2] || 8870);
const BD = process.env.HUESTE_BD || "hueste";
const USUARIO = process.env.HUESTE_USUARIO || "00000000-0000-0000-0000-0000000000a1";

// Firma de cada función pública: el orden y el tipo de sus argumentos
const FIRMAS = {
  hueste_estado: [],
  hueste_cronica: [["p_limite", "int"]],
  hueste_fabricar: [["p_dado", "text"], ["p_ejemplares", "uuid[]"]],
  hueste_empezar: [["p_cliente", "uuid"], ["p_zona", "text"], ["p_grado", "int"], ["p_dados", "text[]"]],
  hueste_ir: [["p_exp", "uuid"], ["p_paso", "int"], ["p_opcion", "int"]],
  hueste_relanzar: [["p_exp", "uuid"], ["p_paso", "int"], ["p_indices", "int[]"]],
  hueste_combatir: [["p_exp", "uuid"], ["p_paso", "int"], ["p_formacion", "jsonb"]],
  hueste_elegir: [["p_exp", "uuid"], ["p_paso", "int"], ["p_opcion", "int"], ["p_objetivo", "jsonb"]],
  hueste_abandonar: [["p_exp", "uuid"]],
};

const literal = (v) => {
  const s = typeof v === "string" ? v : JSON.stringify(v);
  if (s.includes("$h$")) throw new Error("valor no permitido");
  return `$h$${s}$h$`;
};
function valor(v, tipo) {
  if (v === null || v === undefined) return `null::${tipo}`;
  if (tipo === "int[]") return `array[${(v || []).map((x) => String(Math.trunc(Number(x)))).join(",")}]::int[]`;
  if (tipo === "text[]" || tipo === "uuid[]") return `array[${(v || []).map((x) => literal(String(x))).join(",")}]::${tipo}`;
  if (tipo === "jsonb") return `${literal(v)}::jsonb`;
  if (tipo === "int") return `${Math.trunc(Number(v))}::int`;
  return `${literal(String(v))}::${tipo}`;
}

function psql(sql) {
  return new Promise((res) => {
    const p = spawn("docker", ["exec", "-i", "cartas-pruebas", "psql", "-U", "postgres", "-d", BD, "-tA", "-q", "-v", "ON_ERROR_STOP=1"]);
    let out = "", err = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (err += d));
    p.on("close", (code) => res({ code, out, err }));
    p.stdin.end(sql);
  });
}

async function rpc(fn, args) {
  const firma = FIRMAS[fn];
  if (!firma) return { status: 404, body: { message: "función desconocida", hint: "" } };
  const lista = firma.map(([n, t]) => valor(args?.[n], t)).join(", ");
  const sql = `begin;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"${USUARIO}","role":"authenticated"}', true) \\g /dev/null
select coalesce(to_jsonb(${fn}(${lista}))::text, 'null');
commit;`;
  const r = await psql(sql);
  if (r.code !== 0) {
    const msg = (r.err.match(/ERROR:\s+(.*)/) || [, r.err])[1].trim();
    const hint = (r.err.match(/HINT:\s+(.*)/) || [, ""])[1].trim();
    return { status: 400, body: { message: msg, hint, code: "P0001" } };
  }
  const linea = r.out.split("\n").map((l) => l.trim()).filter(Boolean).pop() || "null";
  return { status: 200, body: JSON.parse(linea) };
}

const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".woff2": "font/woff2" };

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://x");
    if (req.method === "POST" && url.pathname.startsWith("/rpc/")) {
      let cuerpo = "";
      for await (const c of req) cuerpo += c;
      const r = await rpc(url.pathname.slice(5), cuerpo ? JSON.parse(cuerpo) : {});
      res.writeHead(r.status, { "content-type": "application/json" });
      res.end(JSON.stringify(r.body));
      return;
    }
    // captura del lienzo del juego (para revisar el arte sin depender de la ventana): POST /captura con un data URL PNG
    if (req.method === "POST" && url.pathname === "/captura") {
      let cuerpo = "";
      for await (const c of req) cuerpo += c;
      const nombre = (url.searchParams.get("n") || "captura").replace(/[^a-z0-9_-]/gi, "");
      await writeFile(join(RAIZ, "tools", "hueste", "hojas", nombre + ".png"), Buffer.from(cuerpo.replace(/^data:image\/png;base64,/, ""), "base64"));
      res.writeHead(200).end("ok");
      return;
    }
    let ruta = normalize(join(RAIZ, decodeURIComponent(url.pathname)));
    if (!ruta.startsWith(RAIZ)) { res.writeHead(403).end(); return; }
    if ((await stat(ruta).catch(() => null))?.isDirectory()) ruta = join(ruta, "index.html");
    const datos = await readFile(ruta);
    res.writeHead(200, { "content-type": TIPOS[extname(ruta)] || "application/octet-stream", "cache-control": "no-store" });
    res.end(datos);
  } catch {
    res.writeHead(404).end("no encontrado");
  }
}).listen(PUERTO, () => console.log(`Hueste local en http://localhost:${PUERTO}/app/dist-hueste/hueste.html?local (base ${BD})`));
