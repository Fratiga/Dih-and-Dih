/* Brawl: los nombres y las descripciones de los dibujos de Hooey, en JSON, para la hoja de evaluación en PDF
   (tools/brawl-pdf-hooey.py). Desde la raíz: node tools/brawl-textos-hooey.ts > <carpeta>/textos.json */
import { POSES_HOOEY } from "../app/src/brawl/arte/hooey-repertorio.ts";
import { CLAVES_HOOEY } from "../app/src/brawl/arte/hooey-martillazo.ts";
const t: Record<string, string> = {};
for (const p of [...Object.values(POSES_HOOEY).flat(), ...CLAVES_HOOEY]) if (p.texto) t[p.nombre] = p.texto;
console.log(JSON.stringify(t, null, 1));
