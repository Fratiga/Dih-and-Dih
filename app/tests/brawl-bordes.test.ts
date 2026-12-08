/* Pruebas de bordes, salto en pared, recuperación una vez por vuelo, golpes al correr y golpes hacia arriba.
   Desde app/: node tests/brawl-bordes.test.ts */
import { Partida } from "../src/brawl/sim/partida.ts";
import { B } from "../src/brawl/sim/tipos.ts";
import type { Luchador } from "../src/brawl/sim/tipos.ts";
import { U } from "../src/brawl/sim/cfg.ts";
import { MANIQUI_LIGERO } from "../src/brawl/datos/maniquies.ts";
import { TORVRENA } from "../src/brawl/datos/personajes/torvrena.ts";
import { DUEL_PRUEBA } from "../src/brawl/datos/escenarios.ts";

let fallos = 0, ok = 0;
const afirma = (c: boolean, m: string) => { if (c) ok++; else { fallos++; console.log("FALLA:", m); } };
function partida() {
  const p = new Partida({ escenario: DUEL_PRUEBA, jugadores: [{ pj: TORVRENA, equipo: 0 }, { pj: MANIQUI_LIGERO, equipo: 1 }], vidas: 3, tiempo: 0, fuegoAmigo: false, semilla: 3 });
  p.paso([0, 0]);
  const [t, r] = p.luchadores;
  r.x = 470 * U; r.y = 250 * U;
  return { p, t };
}
const enAire = (l: Luchador, x: number, y: number, vy = 0) => { l.x = x * U; l.y = y * U; l.vx = 0; l.vy = vy * U; l.ix = l.iy = 0; l.suelo = -1; l.estado = "aire"; l.t = 0; };
const enSuelo = (l: Luchador, x: number, dir: 1 | -1 = 1) => { l.x = x * U; l.y = 250 * U; l.vx = l.vy = l.ix = l.iy = 0; l.suelo = 0; l.estado = "quieto"; l.t = 0; l.dir = dir; };
const pasos = (p: Partida, n: number, ent: number | ((i: number) => number)) => { for (let i = 0; i < n; i++) p.paso([typeof ent === "number" ? ent : ent(i), 0]); };

// 1. Agarrarse al borde izquierdo de la plataforma principal (x 130, y 250) al caer pegada a él
{
  const { p, t } = partida();
  enAire(t, 112, 300, 1);
  pasos(p, 6, 0);
  afirma(t.estado === "borde", `cae junto a la esquina y se agarra al borde (está en ${t.estado})`);
  afirma(t.dir === 1, "colgada, mira hacia la plataforma");
  // 2. Arriba: sube y queda de pie encima, dentro
  pasos(p, 8, 0);
  pasos(p, 30, B.ARR);
  afirma(t.estado === "quieto" && t.suelo >= 0 && t.x > 130 * U, `con Arriba sube y queda de pie encima (${t.estado}, x ${Math.round(t.x / U)})`);
}
// 3. Abajo: se suelta y no se vuelve a agarrar enseguida
{
  const { p, t } = partida();
  enAire(t, 112, 300, 1);
  pasos(p, 14, 0);
  pasos(p, 2, B.ABA);
  afirma(t.estado === "aire" && t.bordeEspera > 0, `con Abajo se suelta (${t.estado})`);
}
// 4. El especial hacia arriba, una sola vez por vuelo
{
  const { p, t } = partida();
  enAire(t, 60, 120, 0);
  pasos(p, 1, B.ARR | B.ESP);
  afirma(t.golpe === "esp_arriba", "en el aire sale la escalada");
  pasos(p, 40, 0);
  t.estado = "aire"; t.t = 0;   // aunque saliera de la indefensión (por ejemplo, tocando una pared)
  pasos(p, 1, B.ARR | B.ESP);
  afirma(t.golpe !== "esp_arriba", "no se puede volver a usar en el mismo vuelo");
  t.golpe = null; enAire(t, 300, 236, 2); pasos(p, 12, 0);   // cae y aterriza de verdad
  afirma(!t.recuperacionUsada, "al tocar suelo se recupera");
}
// 5. Salto en pared empujando hacia la pared (a la izquierda de la plataforma, por debajo del borde)
{
  const { p, t } = partida();
  enAire(t, 114, 330, 1);
  pasos(p, 1, B.SAL | B.DER);
  afirma(t.paredUsada && t.vy < 0 && t.dir === -1, `salta de la pared aunque empuje hacia ella (paredUsada ${t.paredUsada}, vy ${t.vy})`);
}
// 6. Al correr, cada botón su golpe
for (const [boton, esperado] of [[B.LIG, "carrera"], [B.MED, "medio"], [B.FUE, "fuerte"]] as const) {
  const { p, t } = partida();
  enSuelo(t, 200);
  pasos(p, 14, B.DER | B.COR);
  afirma(t.estado === "correr", "está corriendo");
  pasos(p, 1, B.DER | B.COR | boton);
  afirma(t.golpe === esperado, `corriendo, ${boton === B.LIG ? "Ligero" : boton === B.MED ? "Medio" : "Fuerte"} saca ${esperado} (sale ${t.golpe})`);
}
// 7. Golpes hacia arriba de suelo
for (const [boton, esperado] of [[B.LIG, "ligero_arriba"], [B.MED, "medio_arriba"], [B.FUE, "antiaereo"]] as const) {
  const { p, t } = partida();
  enSuelo(t, 300);
  pasos(p, 1, B.ARR | boton);
  afirma(t.golpe === esperado, `Arriba + botón saca ${esperado} (sale ${t.golpe})`);
}

console.log(`${ok} bien, ${fallos} fallos`);
if (fallos) process.exit(1);
