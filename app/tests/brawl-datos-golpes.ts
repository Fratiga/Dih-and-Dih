/* Brawl: tabla de datos de fotogramas de un personaje (arranque, activos, total, aterrizaje).
   Uso: node tests/brawl-datos-golpes.ts */
import { TORVRENA } from "../src/brawl/datos/personajes/torvrena.ts";
import { completarAereos } from "../src/brawl/sim/aereos.ts";
import { AGARRE_COMUN } from "../src/brawl/sim/agarres.ts";
import type { Golpe, IdGolpe } from "../src/brawl/sim/tipos.ts";

const golpes: Partial<Record<IdGolpe, Golpe>> = { ...AGARRE_COMUN, ...TORVRENA.golpes };
completarAereos(golpes);
console.log("golpe | arranque | activos | total | recuperación | aterrizaje");
for (const [id, g] of Object.entries(golpes) as [IdGolpe, Golpe][]) {
  if (!g) continue;
  let ini = 0, fin = 0;
  if (g.cajas.length) { ini = Math.min(...g.cajas.map((c) => c.ini)); fin = Math.max(...g.cajas.map((c) => c.fin)); }
  else if (g.proyectil) { ini = g.proyectil.t; fin = g.proyectil.t; }
  else if (g.lanzamiento) { ini = g.lanzamiento.t; fin = g.lanzamiento.t; }
  const act = ini ? `${ini}-${fin}` : "-";
  const rec = ini ? g.total - fin : "-";
  console.log(`${id} | ${ini || "-"} | ${act} | ${g.total} | ${rec} | ${g.aterrizaje ?? ""}`);
}
