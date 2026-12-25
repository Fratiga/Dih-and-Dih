/* Brawl: los nombres y las descripciones de los dibujos de Darian, en JSON, para la hoja de evaluación en PDF
   (tools/brawl-pdf-darian.py). Desde la raíz: node tools/brawl-textos-darian.ts > <carpeta>/textos.json */
import { POSES_DARIAN } from "../app/src/brawl/arte/darian-repertorio.ts";
const t: Record<string, string> = {};
for (const p of Object.values(POSES_DARIAN).flat()) if (p.texto) t[p.nombre] = p.texto;
console.log(JSON.stringify(t, null, 1));
