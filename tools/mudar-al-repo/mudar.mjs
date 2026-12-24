// Mueve al repositorio (GitHub Pages) archivos que hoy se sirven desde Supabase Storage, para que no gasten su ancho de banda.
//   * Música de fondo (bucket musica_fondos) -> assets/musica-fondos/<archivo>, sin cambiarla.
//   * Fanarts subidos (bucket fanarts)       -> assets/fanarts/subidos/<8 letras del id>-<nombre>.webp (PNG/JPG pasan a WebP;
//     GIF, WebP y PNG animados se copian tal cual). El original queda en %USERPROFILE%\respaldo-fanarts-supabase.
// Uso:  npm install sharp   (una vez, en esta carpeta)
//       node mudar.mjs <lista.json>      con { "musica_fondos": [archivo, ...], "fanarts": [ruta, ...] }
// Escribe mapa.json al lado de la lista: { musica_fondos: { archivo: ruta nueva }, fanarts: { ruta: ruta nueva } }.
// Después hay que subir los archivos, esperar a que GitHub Pages los publique y cambiar los enlaces en la base (docs/ancho-de-banda.md).
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const BASE = "https://ilicqboqelrjuvtslaxd.supabase.co/storage/v1/object/public";
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, "$1"), "..", "..");
const RESPALDO = process.env.RESPALDO_FANARTS || path.join(process.env.USERPROFILE || ".", "respaldo-fanarts-supabase");
const listaRuta = process.argv[2];
if (!listaRuta) { console.log("Falta la lista: node mudar.mjs <lista.json>"); process.exit(1); }
const lista = JSON.parse(fs.readFileSync(listaRuta, "utf8"));
const mapa = { musica_fondos: {}, fanarts: {} };
const enc = r => r.split("/").map(encodeURIComponent).join("/");

async function bajar(bucket, ruta, destino) {
  if (fs.existsSync(destino) && fs.statSync(destino).size > 0) return fs.readFileSync(destino);
  const r = await fetch(`${BASE}/${bucket}/${enc(ruta)}`);
  if (r.status !== 200) throw new Error(`bajada ${r.status}`);
  const b = Buffer.from(await r.arrayBuffer());
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, b);
  return b;
}
const esPngAnimado = b => b.subarray(0, 64 * 1024).includes(Buffer.from("acTL"));

let mal = 0;
for (const archivo of lista.musica_fondos || []) {
  const nuevo = `assets/musica-fondos/${archivo}`;
  try { await bajar("musica_fondos", archivo, path.join(REPO, nuevo)); mapa.musica_fondos[archivo] = nuevo; }
  catch (e) { mal++; console.log("ERROR música", archivo, e.message); }
}
for (const ruta of lista.fanarts || []) {
  try {
    const orig = await bajar("fanarts", ruta, path.join(RESPALDO, ruta));
    const [id, nombre] = ruta.split("/");
    const base = `${id.slice(0, 8)}-${nombre.replace(/\.[^.]+$/, "").replace(/\.+$/, "")}`;
    const ext = (nombre.split(".").pop() || "").toLowerCase();
    let salida = orig, extSal = ext;
    if ((ext === "png" && !esPngAnimado(orig)) || ext === "jpg" || ext === "jpeg") {
      const webp = await sharp(orig).rotate().resize({ width: 2560, height: 2560, fit: "inside", withoutEnlargement: true }).webp({ quality: 90 }).toBuffer();
      if (webp.length < orig.length * 0.9) { salida = webp; extSal = "webp"; }
    }
    const nuevo = `assets/fanarts/subidos/${base}.${extSal}`;
    fs.mkdirSync(path.join(REPO, "assets/fanarts/subidos"), { recursive: true });
    fs.writeFileSync(path.join(REPO, nuevo), salida);
    mapa.fanarts[ruta] = nuevo;
    console.log(`${(orig.length / 1048576).toFixed(2)} -> ${(salida.length / 1048576).toFixed(2)} MB  ${nuevo}`);
  } catch (e) { mal++; console.log("ERROR fanart", ruta, e.message); }
}
fs.writeFileSync(path.join(path.dirname(listaRuta), "mapa.json"), JSON.stringify(mapa, null, 1));
console.log(`música ${Object.keys(mapa.musica_fondos).length}, fanarts ${Object.keys(mapa.fanarts).length}, errores ${mal}`);
