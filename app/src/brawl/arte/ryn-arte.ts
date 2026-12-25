/* Brawl: el arte de Ryn en el juego (arte/ryn-repertorio.ts, arte/ryn-orden.ts, arte/ryn-piezas.ts). Va en su propio
   módulo para tocar lo mínimo arte/indice.ts, que comparten todos los personajes. El dibujo de cada luchador se calcula
   una vez por fotograma y lo reutilizan las capas de detrás y de encima.
   - La paleta es la de su estación (recursos.estacion: una por partida), no la del jugador.
   - La melena y la falda reciben además la inercia de la velocidad: al correr se van atrás y al caer suben.
   - El Manto de majestad la hace resplandecer mientras dura. */
import type { Golpe, Luchador } from "../sim/tipos.ts";
import type { Concepto } from "./torvrena-fuerte.ts";
import { CONTORNO } from "./torvrena-fuerte.ts";
import { contornear, crearLienzos } from "./pixel.ts";
import { anotarEstadoR, conceptoDeFotogramaR, dibujoAtrapadoR, dibujoDerrotaR, dibujoEntradaR, dibujoRyn, dibujoVictoriaR } from "./ryn-repertorio.ts";
import type { DibujoR } from "./ryn-repertorio.ts";
import { cabezaRyn, chispasGlamour, peloAtras, usarPaletaR, usarTiempoR } from "./ryn-piezas.ts";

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
/* La inercia de la velocidad, que se suma a la de la pose: hacia atrás al avanzar y hacia arriba al caer */
function conInercia(d: DibujoR, l: Luchador): DibujoR {
  const p = d.f.pose;
  if (p.oculto) return d;
  const vx = (l.vx * l.dir) / 100, vy = l.vy / 100;
  const ix = lim(-vx * 1.1, 5), iy = lim(-vy * 0.9, 5);
  if (Math.abs(ix) < 0.4 && Math.abs(iy) < 0.4) return d;
  const pelo = p.pelo ?? [0, 0], vu = p.falda?.vuelo ?? [0, 0];
  return { ...d, f: { ...d.f, pose: { ...p, pelo: [pelo[0] + ix, pelo[1] + iy], falda: { ...p.falda, vuelo: [vu[0] + ix * 0.6, vu[1] + (l.suelo >= 0 ? 0 : iy * 0.6)] } } } };
}

const dibujos = new WeakMap<Luchador, { c: Concepto; giro: number; tick: number; m: string }>();
function dibujoDe(l: Luchador, golpe: Golpe | null, tick: number): { c: Concepto; giro: number } | null {
  // en la cuenta atrás y al final el reloj de la partida no avanza: el momento también cuenta para reutilizar el dibujo
  const ya = dibujos.get(l), m = `${momento.cuenta}:${momento.fin}`;
  if (ya && ya.tick === tick && ya.m === m) return ya;
  let d: DibujoR | null = null;
  const enMomento = momento.cuenta > 0 || (momento.fin >= 0 && l.estado !== "ko" && l.estado !== "fuera");
  if (momento.cuenta > 0) d = dibujoEntradaR(150 - momento.cuenta);
  else if (enMomento) d = momento.ganadores.includes(l.idx) ? dibujoVictoriaR(momento.fin) : dibujoDerrotaR(momento.fin);
  if (!d) {
    const trampa = l.marcas.find((mm) => mm.tipo === "atrapado");
    const dist = recorrido(l, tick);
    if (trampa && (l.estado === "quieto" || l.estado === "caminar")) d = dibujoAtrapadoR(Math.max(0, 50 - trampa.t));
    else d = dibujoRyn(l, golpe, (ciclo) => (dist / ciclo) % 1);
  }
  if (!d) return null;
  d = conInercia(d, l);
  // el Manto de majestad: chispas del Glamour a su alrededor mientras dura
  const manto = l.recursos.manto ?? 0;
  if (manto > 0 && !d.f.pose.oculto) {
    const prev = d.f.efectos;
    d = { ...d, f: { ...d.f, efectos: (g, mm) => { prev?.(g, mm); chispasGlamour(g, mm.pecho, 12 + ((tick >> 4) & 1), manto < 60 ? 3 : 6, tick); } } };
  }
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
