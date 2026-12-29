/* Brawl: el arte de Ryn en el juego (arte/ryn-repertorio.ts, arte/ryn-orden.ts, arte/ryn-piezas.ts). Va en su propio
   módulo para tocar lo mínimo arte/indice.ts, que comparten todos los personajes. El dibujo de cada luchador se calcula
   una vez por fotograma y lo reutilizan las capas de detrás y de encima.
   - La paleta es la de su estación (recursos.estacion: una por partida), no la del jugador.
   - La melena y la falda reciben además la inercia de la velocidad: al correr se van atrás y al caer suben.
   - El Manto de majestad la hace resplandecer mientras dura. */
import type { Golpe, Luchador } from "../sim/tipos.ts";
import type { Concepto, V } from "./torvrena-fuerte.ts";
import { CONTORNO } from "./torvrena-fuerte.ts";
import { contornear, crearLienzos } from "./pixel.ts";
import { anotarEstadoR, conceptoDeFotogramaR, dibujoAtrapadoR, dibujoDerrotaR, dibujoEntradaR, dibujoRyn, dibujoVictoriaR } from "./ryn-repertorio.ts";
import type { DibujoR } from "./ryn-repertorio.ts";
import { cabezaRyn, chispasGlamour, peloAtras, usarPaletaR, usarTiempoR, usarVientoR } from "./ryn-piezas.ts";
import { mezclaR } from "./ryn-orden.ts";
import type { PoseR } from "./ryn-orden.ts";

const ANCHO = 128;
function enEspejo(c: Concepto): Concepto {
  const espejar = (f?: (g: CanvasRenderingContext2D) => void) => f && ((g: CanvasRenderingContext2D) => { g.save(); g.translate(ANCHO, 0); g.scale(-1, 1); f(g); g.restore(); });
  return { ...c, cuerpo: espejar(c.cuerpo)!, fondo: espejar(c.fondo), efectos: espejar(c.efectos) };
}

/* El momento de la partida (entrada en la cuenta atrás; victoria y derrota al terminar): lo reenvía arte/indice.ts */
let momento = { cuenta: 0, fin: -1, ganadores: [] as number[] };
export function usarMomentoRyn(m: { cuenta: number; fin: number; ganadores: number[] }): void { momento = m; }

/* Lo recorrido en el estado de andar o correr (los pies atados a la distancia: no patinan) */
const recorridos = new WeakMap<Luchador, { estado: string; x: number; d: number; tick: number }>();
function recorrido(l: Luchador, tick: number): number {
  const r = recorridos.get(l);
  if (!r || r.estado !== l.estado) { recorridos.set(l, { estado: l.estado, x: l.x, d: 0, tick }); return 0; }
  if (r.tick !== tick) { r.d += Math.abs(l.x - r.x) / 100; r.x = l.x; r.tick = tick; }
  return r.d;
}

const lim = (v: number, a: number) => Math.max(-a, Math.min(a, v));
/* La inercia de la velocidad, que se suma a la de la pose: hacia atrás al avanzar y hacia arriba al caer. La de la
   melena va con un muelle (28-dic-2026, el usuario: «muy tieso al moverse y correr»): al arrancar se queda atrás, al
   frenar sigue de largo y vuelve, y se balancea un poco antes de asentarse. El viento (lo rápido que va y lo que se
   mueve el muelle) hace que las ondas viajen y las puntas aleteen (ryn-piezas.ts) */
const muelles = new WeakMap<Luchador, { p: V; v: V; tick: number; viento: number }>();
function conInercia(d: DibujoR, l: Luchador, tick: number): DibujoR {
  const p = d.f.pose;
  if (p.oculto) return d;
  const vx = (l.vx * l.dir) / 100, vy = l.vy / 100;
  const ix = lim(-vx * 1.1, 5), iy = lim(-vy * 0.9, 5);
  /* El muelle sigue la melena entera: la de la pose más la inercia. Amortiguado casi del todo y con la velocidad
     limitada (29-dic-2026, el usuario: «al saltar y sobre todo al terminar de caer se sacude un montón, al terminar de
     correr también»): al aterrizar la velocidad pasa de golpe a cero y el muelle rebotaba; y cada pose trae su propia
     melena, que antes saltaba sin suavizar */
  const pelo = p.pelo ?? [0, 0];
  const obj: V = [pelo[0] + ix, pelo[1] + iy];
  let m = muelles.get(l);
  if (!m) { m = { p: [...obj] as V, v: [0, 0], tick: tick - 1, viento: 0 }; muelles.set(l, m); }
  if (m.tick !== tick) {
    for (const k of [0, 1] as const) {
      m.v[k] = (m.v[k] + (obj[k] - m.p[k]) * 0.1) * 0.62;
      m.v[k] = lim(m.v[k], 1.2);
      m.p[k] += m.v[k];
    }
    m.viento = Math.min(1, Math.hypot(vx, vy) / 5 + Math.hypot(m.v[0], m.v[1]) * 0.15);
    m.tick = tick;
  }
  const vu = p.falda?.vuelo ?? [0, 0];
  return { ...d, f: { ...d.f, pose: { ...p, pelo: [m.p[0], m.p[1]], falda: { ...p.falda, vuelo: [vu[0] + ix * 0.6, vu[1] + (l.suelo >= 0 ? 0 : iy * 0.6)] } } } };
}
const vientoDe = (l: Luchador) => muelles.get(l)?.viento ?? 0;

/* Al cambiar de estado, la pose nueva sale de la que se estaba viendo, en unos fotogramas, en lugar de empezar en seco
   (27-dic-2026, revisión: «termina un ataque y vuelve a guardia como si el cuerpo se reiniciara»). Al recibir un golpe,
   casi al instante. No se mezcla si el dibujo gira entero (tumbada, rueda), se refleja (el giro) o desaparece */
const transiciones = new WeakMap<Luchador, { clave: string; ult: DibujoR | null; desde: PoseR | null; t0: number; n: number; tick: number; res: DibujoR | null }>();
const claveDe = (l: Luchador) => (momento.cuenta > 0 ? "entrada" : momento.fin >= 0 && l.estado !== "ko" && l.estado !== "fuera" ? "fin"
  : l.estado === "ataque" ? `ataque:${l.golpe}`
  : l.estado === "aire" ? `aire:${l.caidaRapida ? 1 : 0}:${l.saltosUsados}:${l.pared !== 0 ? 1 : 0}` : l.estado);
function duracion(antes: string, ahora: string): number {
  if (ahora === "aturdido" || ahora === "ko" || ahora === "agarrado" || ahora === "paralizado") return 2;
  if (ahora === "aterrizaje") return 4;
  if (ahora.startsWith("ataque:")) return 3;
  if (antes.startsWith("ataque:")) return 8;
  if (ahora === "quieto" || ahora === "agachado") return 6;
  return 4;
}
const curva = (u: number) => u * u * (3 - 2 * u);
function conTransicion(d: DibujoR, l: Luchador, tick: number): DibujoR {
  let tr = transiciones.get(l);
  if (!tr) { tr = { clave: claveDe(l), ult: null, desde: null, t0: 0, n: 0, tick: -1, res: null }; transiciones.set(l, tr); }
  if (tr.tick === tick && tr.res) return tr.res;
  const clave = claveDe(l), ult = tr.ult;
  if (clave !== tr.clave) {
    const puede = ult && !ult.f.pose.oculto && !d.f.pose.oculto && Math.abs((ult.giro ?? 0) - (d.giro ?? 0)) < 0.01 && !!ult.espejo === !!d.espejo;
    tr.desde = puede ? ult!.f.pose : null; tr.t0 = tick; tr.n = duracion(tr.clave, clave); tr.clave = clave;
  }
  let res = d;
  if (tr.desde && tick - tr.t0 < tr.n) {
    const k = curva((tick - tr.t0 + 1) / (tr.n + 1));
    res = { ...d, f: { ...d.f, pose: { ...mezclaR(tr.desde, d.f.pose, k, d.f.pose.nombre), efectos: d.f.pose.efectos, fondo: d.f.pose.fondo } } };
  } else tr.desde = null;
  tr.ult = res; tr.tick = tick; tr.res = res;
  return res;
}

/* El dibujo que toca este tick (sin pintar): lo usan el juego y la auditoría de continuidad (tools/brawl-auditar-ryn.ts) */
export function elegirDibujoRyn(l: Luchador, golpe: Golpe | null, tick: number): DibujoR | null {
  let d: DibujoR | null = null;
  const enMomento = momento.cuenta > 0 || (momento.fin >= 0 && l.estado !== "ko" && l.estado !== "fuera");
  if (momento.cuenta > 0) d = dibujoEntradaR(150 - momento.cuenta);
  else if (enMomento) d = momento.ganadores.includes(l.idx) ? dibujoVictoriaR(momento.fin) : dibujoDerrotaR(momento.fin);
  if (!d) {
    const trampa = l.marcas.find((mm) => mm.tipo === "atrapado");
    const dist = recorrido(l, tick);
    if (trampa && (l.estado === "quieto" || l.estado === "caminar")) d = dibujoAtrapadoR(Math.max(0, 50 - trampa.t));
    else d = dibujoRyn(l, golpe, (ciclo) => (dist / ciclo) % 1, tick);
  }
  if (!d) return null;
  d = conInercia(d, l, tick);
  d = conTransicion(d, l, tick);
  // el Manto de majestad: chispas del Glamour a su alrededor mientras dura
  const manto = l.recursos.manto ?? 0;
  if (manto > 0 && !d.f.pose.oculto) {
    const prev = d.f.efectos;
    d = { ...d, f: { ...d.f, efectos: (g, mm) => { prev?.(g, mm); chispasGlamour(g, mm.pecho, 12 + ((tick >> 4) & 1), manto < 60 ? 3 : 6, tick); } } };
  }
  return d;
}

const dibujos = new WeakMap<Luchador, { c: Concepto; giro: number; tick: number; m: string }>();
function dibujoDe(l: Luchador, golpe: Golpe | null, tick: number): { c: Concepto; giro: number } | null {
  // en la cuenta atrás y al final el reloj de la partida no avanza: el momento también cuenta para reutilizar el dibujo
  const ya = dibujos.get(l), m = `${momento.cuenta}:${momento.fin}`;
  if (ya && ya.tick === tick && ya.m === m) return ya;
  const d = elegirDibujoRyn(l, golpe, tick);
  if (!d) return null;
  const c = conceptoDeFotogramaR(d.f);
  const r = { c: d.espejo ? enEspejo(c) : c, giro: d.giro ?? 0, tick, m };
  dibujos.set(l, r);
  return r;
}
let tickActual = 0;
/* Antes de pintar: la paleta de su estación y el reloj de la melena (cada luchador con su fase) */
function preparar(l: Luchador, tick: number): void {
  usarPaletaR(l.recursos.estacion ?? 0);
  usarTiempoR(tick + l.idx * 41);
  usarVientoR(vientoDe(l));
}

export const rynArte = {
  ANCHO: 128, ALTO: 112, OX: 64, OY: 104,
  dibujar(g: CanvasRenderingContext2D, l: Luchador, golpe: Golpe | null, tick: number): void {
    tickActual = tick;
    anotarEstadoR(l);
    preparar(l, tick);
    const d = dibujoDe(l, golpe, tick);
    if (d) d.c.cuerpo(g);
  },
  detras(g: CanvasRenderingContext2D, l: Luchador, golpe: Golpe | null, tick: number): void {
    preparar(l, tick);
    dibujoDe(l, golpe, tick)?.c.fondo?.(g);
  },
  encima(g: CanvasRenderingContext2D, l: Luchador, golpe: Golpe | null, tick: number): void {
    preparar(l, tick);
    dibujoDe(l, golpe, tick)?.c.efectos?.(g);
  },
  /* el retrato del marcador, con la paleta de la última Ryn dibujada */
  retrato(g: CanvasRenderingContext2D): void {
    const lz = crearLienzos(32, 32);
    peloAtras(lz.ga, [15, 19], 0, [0, 0], 0.35);
    cabezaRyn(lz.ga, [15, 19], 0, { ojos: "entornados", boca: "seria" }, [0, 0]);
    contornear(lz, g, CONTORNO);
  },
  giro(l: Luchador, golpe: Golpe | null): number { return dibujoDe(l, golpe, tickActual)?.giro ?? 0; },
  mano(): [number, number] | null { return null; },
};

/* Para revisar (grabador y hoja de evaluación): el nombre del dibujo de Ryn que se ve en este fotograma */
export const nombreDibujoRyn = (l: Luchador): string => dibujos.get(l)?.c.nombre ?? "";
