/* Ficha de tiempos de los ligeros y medios antes y después del ritmo lento (datos/ritmo.ts, ×1,35). Imprime, por golpe:
   primer fotograma activo (arranque), fotogramas activos, total, recuperación tras lo activo y la recuperación si falla
   (+ CFG.FALLO_RECUPERACION). Desde app/: node tests/diag-ritmo.ts */
import { TORVRENA, TORVRENA_BASE } from "../src/brawl/datos/personajes/torvrena.ts";
import { CASSIUS, CASSIUS_BASE } from "../src/brawl/datos/personajes/cassius.ts";
import { GOLPES_LENTOS } from "../src/brawl/datos/ritmo.ts";
import { CFG } from "../src/brawl/sim/cfg.ts";
import type { DefPersonaje, Golpe } from "../src/brawl/sim/tipos.ts";
const ficha = (g: Golpe) => {
  const ini = Math.min(...g.cajas.map((c) => c.ini)), fin = Math.max(...g.cajas.map((c) => c.fin));
  return { ini, act: fin - ini + 1, total: g.total, rec: g.total - fin };
};
for (const [nombre, base, nuevo] of [["Torvrena", TORVRENA_BASE, TORVRENA], ["Cassius", CASSIUS_BASE, CASSIUS]] as [string, DefPersonaje, DefPersonaje][]) {
  console.log(`\n${nombre}: golpe | arranque antes → después | activos | total | recuperación (fallado +${CFG.FALLO_RECUPERACION})`);
  for (const id of GOLPES_LENTOS) {
    const a = base.golpes[id], b = nuevo.golpes[id];
    if (!a || !b || !a.cajas.length) continue;
    const x = ficha(a), y = ficha(b);
    console.log(`${id.padEnd(16)} | ${x.ini} → ${y.ini} | ${x.act} → ${y.act} | ${x.total} → ${y.total} | ${x.rec} → ${y.rec}`);
  }
}
