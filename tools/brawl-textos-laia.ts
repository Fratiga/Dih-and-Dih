/* Brawl: los nombres y las descripciones de los dibujos de Laia, en JSON, para la hoja de evaluación en PDF
   (tools/brawl-pdf-laia.py). Desde la raíz: node tools/brawl-textos-laia.ts > <carpeta>/textos.json */
import { POSES_LAIA } from "../app/src/brawl/arte/laia-repertorio.ts";
import { CLAVES_LAIA } from "../app/src/brawl/arte/laia-estocada.ts";
const t: Record<string, string> = {};
for (const p of [...Object.values(POSES_LAIA).flat(), ...CLAVES_LAIA]) if (p.texto) t[p.nombre] = p.texto;
console.log(JSON.stringify(t, null, 1));
