/* Informe de cajas de golpe de Torvrena frente a su dibujo: por golpe y fotograma, la pose, dónde está la hoja y qué
   cajas están activas. No es una prueba: sirve para auditar la cobertura (docs/combat-design-reference.md).
   Desde app/: node tests/brawl-auditoria-cajas.ts [prefijo del golpe] */
import { CLAVES_GOLPES } from "../src/brawl/arte/torvrena-repertorio.ts";
import { TORVRENA } from "../src/brawl/datos/personajes/torvrena.ts";
import { completarAereos } from "../src/brawl/sim/aereos.ts";
type V = [number, number];
const golpes: any = { ...TORVRENA.golpes };
completarAereos(golpes);
const filtro = process.argv[2];
function hoja(p: any): { m: V; cab: V } | null {
  if (p.hacha === false) return null;
  const h = p.hacha ?? { ang: p.bD.ang ?? -120 };
  const m: V = h.m ?? p.bD.m, a = (h.ang * Math.PI) / 180, l = h.largo ?? 15;
  return { m, cab: [Math.round(m[0] + Math.cos(a) * l), Math.round(m[1] + Math.sin(a) * l)] };
}
for (const [id, claves] of Object.entries(CLAVES_GOLPES as any)) {
  if (filtro && !id.startsWith(filtro)) continue;
  const g = golpes[id];
  if (!g) continue;
  console.log(`\n== ${id} total ${g.total} cajas ${JSON.stringify((g.cajas ?? []).map((c: any) => [c.x, c.y, c.x + c.w, c.y + c.h, c.ini, c.fin]))}`);
  const cl = claves as [number, any][];
  for (let t = 0; t < g.total; t++) {
    let i = 0; for (let k = 0; k < cl.length; k++) if (t >= cl[k][0]) i = k;
    const p = cl[i][1];
    const h = hoja(p);
    const act = (g.cajas ?? []).filter((c: any) => t >= c.ini && t <= c.fin).map((c: any) => `[${c.x},${c.y}..${c.x + c.w},${c.y + c.h}]`).join(" ");
    if (t === cl[i][0] || act) console.log(`t${String(t).padStart(2)} ${p.nombre.padEnd(34)} mano ${h ? h.m : "-"} hoja→ ${h ? h.cab : "-"} ${act ? "ACTIVA " + act : ""}`);
  }
}
