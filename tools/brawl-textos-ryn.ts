/* Brawl: los nombres y las descripciones de los dibujos de Ryn, en JSON, para la hoja de evaluación en PDF
   (tools/brawl-pdf-ryn.py). Desde la raíz: node tools/brawl-textos-ryn.ts > <carpeta>/textos.json
   Con «atlas», la lista de nombres en el orden del atlas de poses (concepto-ryn.html del visor, ?guardar=…):
   node tools/brawl-textos-ryn.ts atlas > <carpeta>/atlas-ryn.json */
import { POSES_RYN } from "../app/src/brawl/arte/ryn-repertorio.ts";
const todas = Object.values(POSES_RYN).flat();
if (process.argv[2] === "atlas") {
  const vistos = new Set<string>();
  console.log(JSON.stringify(todas.filter((p) => !vistos.has(p.nombre) && !!vistos.add(p.nombre)).map((p) => p.nombre)));
} else {
  const t: Record<string, string> = {};
  for (const p of todas) if (p.texto) t[p.nombre] = p.texto;
  console.log(JSON.stringify(t, null, 1));
}
