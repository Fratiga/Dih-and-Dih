/* Brawl: ajusta las cajas de golpe de Cassius a lo que se dibuja (27-dic-2026, regla del usuario: el efecto sigue el
   golpe y la caja es un poco más grande que el efecto). Para cada golpe con caja recorre sus ticks activos con el
   dibujo real (las proporciones largas de arte/cassius-disparo.ts) y, con el punto que golpea (arte/cassius-efectos.ts,
   el mismo que usa el efecto), propone la caja que envuelve su recorrido, desde un tick antes de pegar, con un margen.
   Uso, desde app/: node ../tools/brawl-cajas-cassius.ts [margen=5] */
import { Partida } from "../app/src/brawl/sim/partida.ts";
import { U } from "../app/src/brawl/sim/cfg.ts";
import { MANIQUI_LIGERO } from "../app/src/brawl/datos/maniquies.ts";
import { CASSIUS } from "../app/src/brawl/datos/personajes/cassius.ts";
import { DUEL_PRUEBA } from "../app/src/brawl/datos/escenarios.ts";
import { dibujoCassius } from "../app/src/brawl/arte/cassius-repertorio.ts";
import { puntoDeGolpeC, puntosC } from "../app/src/brawl/arte/cassius-efectos.ts";
const margen = Number(process.argv[2] ?? 5);
const p = new Partida({ escenario: DUEL_PRUEBA, jugadores: [{ pj: CASSIUS, equipo: 0 }, { pj: MANIQUI_LIGERO, equipo: 1 }], vidas: 3, tiempo: 0, fuegoAmigo: false, semilla: 1 });
p.paso([0, 0]);
const l = p.luchadores[0];
let n = 100;
for (const [id, g] of Object.entries(CASSIUS.golpes)) {
  // el arranque barre a los dos lados y el agarre no hace daño: sus cajas se quedan
  if (!g || !g.cajas.some((k) => k.dano > 0) || id === "levantarse") continue;
  const ini = Math.min(...g.cajas.map((k) => k.ini)), fin = Math.max(...g.cajas.map((k) => k.fin));
  l.estado = "ataque"; l.golpe = id as never; l.golpeN = n++; l.vy = 0; l.suelo = g.aereo ? -1 : 0;
  const hist: ReturnType<typeof puntosC>[] = [];
  for (let t = 0; t <= fin; t++) { l.golpeT = t; const d = dibujoCassius(l, g, () => 0); if (d && t >= ini - 1) hist.push(puntosC(d.f.pose)); }
  const punto = puntoDeGolpeC(id, hist[1] ?? hist[0], g.cajas[0]);
  const pts = hist.map((h) => h[punto]).filter((v): v is [number, number] => !!v);
  const xs = pts.map((v) => v[0]), ys = pts.map((v) => v[1]);
  let x0 = Math.floor(Math.min(...xs) - margen), x1 = Math.ceil(Math.max(...xs) + margen), y0 = Math.floor(Math.min(...ys) - margen), y1 = Math.ceil(Math.max(...ys) + margen);
  // tamaño mínimo (un pisotón casi quieto no se queda con una caja diminuta)
  if (x1 - x0 < 12) { const c = (x0 + x1) / 2; x0 = Math.floor(c - 6); x1 = x0 + 12; }
  if (y1 - y0 < 10) { const c = (y0 + y1) / 2; y0 = Math.floor(c - 5); y1 = y0 + 10; }
  const k = g.cajas[0];
  console.log(`${id.padEnd(16)} ${punto.padEnd(7)} antes c(${k.x}, ${k.y}, ${k.w}, ${k.h})  ahora c(${x0}, ${y0}, ${x1 - x0}, ${y1 - y0})  recorrido ${pts.map((v) => v.map(Math.round).join(",")).join(" → ")}`);
}
void U;
