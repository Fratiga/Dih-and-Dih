/* Brawl: comprueba que las rodillas de Laia se doblan hacia delante (el muslo adelante, la espinilla atrás) en todas sus
   poses, también las de la propuesta de dirección. 26-dic-2026: la regla de antes («hacia los dedos») fallaba con el pie
   de puntillas hacia atrás.
   Desde la raíz: node tools/brawl-rodillas-laia.ts */
import { POSES_LAIA } from "../app/src/brawl/arte/laia-repertorio.ts";
import { CLAVES_LAIA } from "../app/src/brawl/arte/laia-estocada.ts";
import { POSES_DIRECCION_LAIA } from "../app/src/brawl/arte/laia-direccion.ts";
type V = [number, number];
let mal = 0, total = 0;
const revisa = (nombre: string, lado: string, p: [V, V, V, V]) => {
  const [cad, rod, tob] = p;
  const lx = tob[0] - cad[0], ly = tob[1] - cad[1];
  const sr = lx * (rod[1] - cad[1]) - ly * (rod[0] - cad[0]);
  const dobla = sr / (Math.hypot(lx, ly) || 1);
  total++;
  if (dobla > 1) { mal++; console.log(`hacia atrás: ${nombre} (${lado}) ${dobla.toFixed(1)} px`); }
};
for (const p of [...Object.values(POSES_LAIA).flat(), ...CLAVES_LAIA, ...Object.values(POSES_DIRECCION_LAIA).flat()]) { revisa(p.nombre, "cercana", p.pD); revisa(p.nombre, "lejana", p.pL); }
console.log(`${total} piernas, ${mal} con la rodilla hacia atrás`);
