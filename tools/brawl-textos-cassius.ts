/* Brawl: los nombres y las descripciones de los dibujos de Cassius, en JSON, para la hoja de evaluación en PDF
   (tools/brawl-pdf-cassius.py). Desde la raíz: node tools/brawl-textos-cassius.ts > <carpeta>/textos.json */
import { POSES_CASSIUS } from "../app/src/brawl/arte/cassius-repertorio.ts";
import { CLAVES_CASSIUS, ECHA_MANO, POSTURA } from "../app/src/brawl/arte/cassius-disparo.ts";
const t: Record<string, string> = {};
for (const p of [...Object.values(POSES_CASSIUS).flat(), ...CLAVES_CASSIUS, ECHA_MANO, POSTURA]) if (p.texto) t[p.nombre] = p.texto;
console.log(JSON.stringify(t, null, 1));
