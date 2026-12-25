/* Brawl: los nombres y las descripciones de los dibujos de Eledar, en JSON, para la hoja de evaluación en PDF
   (tools/brawl-pdf-eledar.py). Desde la raíz: node tools/brawl-textos-eledar.ts > <carpeta>/textos.json */
import { POSES_ELEDAR } from "../app/src/brawl/arte/eledar-repertorio.ts";
import { CLAVES_ELEDAR, GUARDIA } from "../app/src/brawl/arte/eledar-lanzar.ts";
const t: Record<string, string> = {};
for (const p of [...Object.values(POSES_ELEDAR).flat(), ...CLAVES_ELEDAR, GUARDIA]) if (p.texto) t[p.nombre] = p.texto;
console.log(JSON.stringify(t, null, 1));
