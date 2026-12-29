/* Brawl: ¿caen las cajas de golpe de Torvrena sobre lo que se dibuja? (28-dic-2026, regla del usuario: el efecto sigue
   el golpe y la caja es un poco más grande que el efecto). Para cada golpe con caja del repertorio recorre sus ticks
   activos con el dibujo real y mira si el punto que golpea (arte/torvrena-efectos.ts, el mismo del efecto) cae dentro
   de las cajas activas de cada tick, metidas 2 px. Si no, propone una caja que envuelva su recorrido con un margen.
   El fuerte (arte/torvrena-fuerte.ts) y el arranque (barre a los dos lados) no pasan por aquí.
   Uso, desde app/: node ../tools/brawl-cajas-torvrena.ts [margen=5] */
import { Partida } from "../app/src/brawl/sim/partida.ts";
import { MANIQUI_LIGERO } from "../app/src/brawl/datos/maniquies.ts";
import { TORVRENA } from "../app/src/brawl/datos/personajes/torvrena.ts";
import { DUEL_PRUEBA } from "../app/src/brawl/datos/escenarios.ts";
import { dibujoRepertorio, puntosT } from "../app/src/brawl/arte/torvrena-repertorio.ts";
import { puntoDeGolpeT } from "../app/src/brawl/arte/torvrena-efectos.ts";
const margen = Number(process.argv[2] ?? 5);
const p = new Partida({ escenario: DUEL_PRUEBA, jugadores: [{ pj: TORVRENA, equipo: 0 }, { pj: MANIQUI_LIGERO, equipo: 1 }], vidas: 3, tiempo: 0, fuegoAmigo: false, semilla: 1 });
p.paso([0, 0]);
const l = p.luchadores[0];
let n = 100;
for (const [id, g] of Object.entries(TORVRENA.golpes)) {
  if (!g || !g.cajas.some((k) => k.dano > 0) || id === "levantarse" || id === "fuerte") continue;
  const ini = Math.min(...g.cajas.map((k) => k.ini)), fin = Math.max(...g.cajas.map((k) => k.fin));
  l.estado = "ataque"; l.golpe = id as never; l.golpeN = n++; l.vy = 0; l.suelo = g.aereo ? -1 : 0;
  const pts: { t: number; v: [number, number] }[] = [];
  let punto: ReturnType<typeof puntoDeGolpeT> | null = null;
  for (let t = 0; t <= fin; t++) {
    l.golpeT = t;
    const d = dibujoRepertorio(l, g);
    if (!d?.pose || t < ini - 1) continue;
    const P = puntosT(d.pose);
    punto ??= puntoDeGolpeT(id, P, g.cajas[0]);
    const v = P[punto];
    if (v) pts.push({ t, v: [v[0], v[1]] });
  }
  // dentro: en cada tick activo, el punto cae en alguna caja activa metida 2 px
  const activos = pts.filter((x) => x.t >= ini);
  const dentro = activos.filter((x) => g.cajas.some((k) => x.t >= k.ini && x.t <= k.fin && x.v[0] >= k.x + 2 && x.v[0] <= k.x + k.w - 2 && x.v[1] >= k.y + 2 && x.v[1] <= k.y + k.h - 2)).length;
  // la propuesta no encoge: la caja de antes unida al recorrido activo de lo que golpea, con el margen
  const k0 = g.cajas[0], act = activos.length ? activos : pts;
  const xs = [...act.map((x) => x.v[0] - margen), ...act.map((x) => x.v[0] + margen), k0.x, k0.x + k0.w], ys = [...act.map((x) => x.v[1] - margen), ...act.map((x) => x.v[1] + margen), k0.y, k0.y + k0.h];
  const x0 = Math.floor(Math.min(...xs)), x1 = Math.ceil(Math.max(...xs)), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
  const cajas = g.cajas.map((k) => `c(${k.x}, ${k.y}, ${k.w}, ${k.h})`).join(" ");
  console.log(`${id.padEnd(16)} ${String(punto).padEnd(7)} dentro ${dentro}/${activos.length}  ${cajas}  propuesta c(${x0}, ${y0}, ${x1 - x0}, ${y1 - y0})  recorrido ${pts.map((x) => x.v.map(Math.round).join(",")).join(" → ")}`);
}
