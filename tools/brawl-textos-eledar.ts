/* Brawl: los nombres y las descripciones de los dibujos de Eledar, en JSON, para la hoja de evaluación en PDF
   (tools/brawl-pdf-eledar.py). Desde la raíz: node tools/brawl-textos-eledar.ts > <carpeta>/textos.json
   Con «atlas», la lista de nombres en el orden del atlas de poses (concepto-eledar.html del visor, ?guardar=…):
   node tools/brawl-textos-eledar.ts atlas > <carpeta>/atlas-eledar.json */
import { POSES_ELEDAR } from "../app/src/brawl/arte/eledar-repertorio.ts";
import { CLAVES_ELEDAR, ENSENA, GUARDIA } from "../app/src/brawl/arte/eledar-lanzar.ts";
const todas = [GUARDIA, ...Object.values(POSES_ELEDAR).flat(), ...CLAVES_ELEDAR, ENSENA];
if (process.argv[2] === "atlas") {
  const vistos = new Set<string>();
  console.log(JSON.stringify(todas.filter((p) => !vistos.has(p.nombre) && !!vistos.add(p.nombre)).map((p) => p.nombre)));
} else {
  const t: Record<string, string> = {};
  for (const p of todas) if (p.texto) t[p.nombre] = p.texto;
  console.log(JSON.stringify(t, null, 1));
}
