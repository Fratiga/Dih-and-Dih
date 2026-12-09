/* Pruebas de los controles del 9-dic-2026: especiales con movimientos de palanca (sim/movimientos.ts), sin botón de
   Especial; agarre especial con Ligero y Medio; y la burla.
   Desde app/: node tests/brawl-controles.test.ts */
import { Partida } from "../src/brawl/sim/partida.ts";
import { B } from "../src/brawl/sim/tipos.ts";
import type { Luchador } from "../src/brawl/sim/tipos.ts";
import { U } from "../src/brawl/sim/cfg.ts";
import { detectar } from "../src/brawl/sim/movimientos.ts";
import { MANIQUI_LIGERO } from "../src/brawl/datos/maniquies.ts";
import { TORVRENA } from "../src/brawl/datos/personajes/torvrena.ts";
import { DUEL_PRUEBA } from "../src/brawl/datos/escenarios.ts";

let fallos = 0, ok = 0;
const afirma = (c: boolean, m: string) => { if (c) ok++; else { fallos++; console.log("FALLA:", m); } };
function partida() {
  const p = new Partida({ escenario: DUEL_PRUEBA, jugadores: [{ pj: TORVRENA, equipo: 0 }, { pj: MANIQUI_LIGERO, equipo: 1 }], vidas: 3, tiempo: 0, fuegoAmigo: false, semilla: 3 });
  p.paso([0, 0]);
  const [t, r] = p.luchadores;
  t.x = 300 * U; t.dir = 1; r.x = 480 * U; r.dir = -1;
  p.paso([0, 0]); p.paso([0, 0]);
  return { p, t, r };
}
/* Mete una secuencia de entradas (una por tick) y devuelve el primer golpe que empieza */
function secuencia(p: Partida, t: Luchador, entradas: number[], despues = 4): string | null {
  let golpe: string | null = null;
  for (const e of [...entradas, ...Array(despues).fill(0)]) { p.paso([e, 0]); if (!golpe && t.estado === "ataque") golpe = t.golpe; }
  return golpe;
}
const { ABA, DER, IZQ, LIG, MED, FUE } = B;

// 1. El detector, en notación numérica
afirma(detectar([5, 2, 3, 6])?.mov === "neutral", "2-3-6 es el especial neutro");
afirma(detectar([5, 2, 1, 4])?.mov === "lado", "2-1-4 es el de lado");
afirma(detectar([5, 2, 3, 6, 9])?.mov === "arriba", "2-3-6-9 es el de arriba (termina con la palanca arriba)");
afirma(detectar([5, 2, 3, 9])?.mov === "arriba", "2-3-9 también vale para el de arriba");
afirma(detectar([5, 2, 3, 6, 6])?.mov === "neutral", "2-3-6 sin llegar arriba sigue siendo el neutro");
afirma(detectar([5, 6, 2, 3])?.mov !== "arriba", "el antiguo 6-2-3 ya no es el de arriba");
afirma(detectar([5, 2, 5, 2])?.mov === "abajo", "2-5-2 es el de abajo");
afirma(detectar([6, 6, 6, 2, 3, 6])?.mov === "neutral", "andando hacia delante y haciendo 2-3-6 sale el neutro");
afirma(detectar([2, 2, 2, 2])?.mov !== "abajo", "mantener abajo no es el especial de abajo (hay que soltar entre medias)");
afirma(detectar([2, 3, 6, 5, 5, 5, 5, 5, 5, 5, 5])?.mov === undefined, "si el golpe llega mucho después, ya no cuenta");

// 2. En el juego: cada movimiento + golpe saca su especial
{ const { p, t } = partida(); afirma(secuencia(p, t, [ABA, ABA | DER, DER, DER | LIG]) === "esp_neutral", "↓↘→ + Ligero: arpón encadenado"); }
{ const { p, t } = partida(); const g = secuencia(p, t, [ABA, ABA | IZQ, IZQ, IZQ | LIG]); afirma(g === "esp_lado" && t.dir === 1, `↓↙← + Ligero: estudiar, mirando adonde miraba (${g}, mira ${t.dir})`); }
{ const { p, t } = partida(); afirma(secuencia(p, t, [ABA, ABA | DER, DER, DER | B.ARR, DER | B.ARR | MED]) === "esp_arriba", "↓↘→↗ + Medio: escalada"); }
{ const { p, t } = partida(); afirma(secuencia(p, t, [ABA, 0, ABA, ABA | LIG]) === "esp_abajo", "↓·↓ + Ligero: trampa"); }
{ const { p, t } = partida(); afirma(secuencia(p, t, [ABA, ABA, ABA, ABA | LIG]) === "ligero_abajo", "abajo mantenido + Ligero: el golpe agachado, no un especial"); }
{ const { p, t } = partida(); afirma(secuencia(p, t, [DER, DER, DER, DER, ABA, ABA | DER, DER | LIG]) === "esp_neutral", "andando y ↓↘→ + Ligero: el neutro, no la escalada"); }
{ const { p, t } = partida(); afirma(secuencia(p, t, [LIG]) === "ligero", "Ligero solo sigue siendo el Ligero"); }
// en el aire, la versión aérea
{
  const { p, t } = partida();
  p.paso([B.SAL, 0]); for (let i = 0; i < 8; i++) p.paso([0, 0]);
  afirma(secuencia(p, t, [ABA, ABA | DER, DER, DER | LIG]) === "esp_neutral_aire", "en el aire, ↓↘→ + Ligero: arpón en picado");
}
// con Fuerte, potenciado si hay medidor; Medio y Fuerte, la definitiva
{ const { p, t } = partida(); t.medidor = 100; const g = secuencia(p, t, [ABA, ABA | DER, DER, DER | FUE]); afirma(g === "esp_neutral" && t.ex && t.medidor === 0, `↓↘→ + Fuerte con medidor: especial potenciado (${g}, ex ${t.ex})`); }
{
  const { p, t } = partida(); t.medidor = 0;
  const vistos = new Set<string>();
  for (const e of [ABA, ABA | DER, DER, DER | FUE, ...Array(50).fill(0)]) { p.paso([e, 0]); if (t.golpe) vistos.add(t.golpe); }
  afirma(vistos.has("esp_neutral") && !vistos.has("fuerte"), `↓↘→ + Fuerte sin medidor: el especial normal y no sale además el Fuerte (${[...vistos]})`);
}
{ const { p, t } = partida(); t.medidor = 300; afirma(secuencia(p, t, [ABA, ABA | DER, DER, DER | MED | FUE]) === "definitiva", "↓↘→ + Medio y Fuerte con 3 segmentos: Cacería"); }

// 3. Agarre especial: Ligero y Medio a la vez con el rival agarrado
{
  const { p, t, r } = partida();
  r.x = 326 * U;
  p.paso([B.AGA, 0]);
  for (let i = 0; i < 12 && t.estado !== "agarrando"; i++) p.paso([0, 0]);
  afirma(t.estado === "agarrando", `agarra al rival (${t.estado})`);
  p.paso([LIG | MED, 0]);
  afirma(t.golpe === "agarre_especial", `Ligero + Medio: agarre especial (${t.golpe})`);
}

// 4. La burla: en el suelo, un segundo sin cajas; en el aire no sale
{
  const { p, t } = partida();
  p.paso([B.BUR, 0]);
  afirma(t.estado === "ataque" && t.golpe === "burla", "Burla en el suelo: provoca");
  let n = 1;
  while (t.estado === "ataque" && n < 100) { p.paso([0, 0]); n++; }
  afirma(n >= TORVRENA.golpes.burla!.total && n <= TORVRENA.golpes.burla!.total + 1, `la burla dura ${TORVRENA.golpes.burla!.total} ticks (${n})`);
}
{
  const { p, t } = partida();
  p.paso([B.SAL, 0]); for (let i = 0; i < 8; i++) p.paso([0, 0]);
  p.paso([B.BUR, 0]);
  afirma(t.golpe !== "burla", "en el aire no hay burla");
}

console.log(`${ok} bien, ${fallos} fallos`);
if (fallos) process.exitCode = 1;
