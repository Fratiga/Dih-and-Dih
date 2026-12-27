/* Brawl: el arte de Darian en el juego (arte/darian-repertorio.ts, arte/darian-tajo.ts, arte/darian-piezas.ts). Va en
   su propio módulo para tocar lo mínimo arte/indice.ts, que comparten todos los personajes. El dibujo de cada luchador se
   calcula una vez por fotograma y lo reutilizan las capas de detrás y de encima. */
import type { Golpe, Luchador } from "../sim/tipos.ts";
import type { Concepto } from "./torvrena-fuerte.ts";
import { CONTORNO } from "./torvrena-fuerte.ts";
import { contornear, crearLienzos } from "./pixel.ts";
import { anotarEstadoD, conceptoDeFotogramaDarian, dibujoAtrapadoD, dibujoDarian, dibujoDerrotaD, dibujoEntradaD, dibujoVictoriaD } from "./darian-repertorio.ts";
import type { DibujoD } from "./darian-repertorio.ts";
import { cabezaDarian, peloDarian } from "./darian-piezas.ts";

const ANCHO = 128;
function enEspejo(c: Concepto): Concepto {
  const espejar = (f?: (g: CanvasRenderingContext2D) => void) => f && ((g: CanvasRenderingContext2D) => { g.save(); g.translate(ANCHO, 0); g.scale(-1, 1); f(g); g.restore(); });
  return { ...c, cuerpo: espejar(c.cuerpo)!, fondo: espejar(c.fondo), efectos: espejar(c.efectos) };
}

/* El momento de la partida (entrada en la cuenta atrás; victoria y derrota al terminar): lo reenvía arte/indice.ts */
let momento = { cuenta: 0, fin: -1, ganadores: [] as number[] };
export function usarMomentoDarian(m: { cuenta: number; fin: number; ganadores: number[] }): void { momento = m; }

/* Lo recorrido en el estado de andar o correr (los pies atados a la distancia: no patinan) */
const recorridos = new WeakMap<Luchador, { estado: string; x: number; d: number; tick: number }>();
function recorrido(l: Luchador, tick: number): number {
  const r = recorridos.get(l);
  if (!r || r.estado !== l.estado) { recorridos.set(l, { estado: l.estado, x: l.x, d: 0, tick }); return 0; }
  if (r.tick !== tick) { r.d += Math.abs(l.x - r.x) / 100; r.x = l.x; r.tick = tick; }
  return r.d;
}

const dibujos = new WeakMap<Luchador, { c: Concepto; giro: number; tick: number; m: string }>();
function dibujoDe(l: Luchador, golpe: Golpe | null, tick: number): { c: Concepto; giro: number } | null {
  // en la cuenta atrás y al final el reloj de la partida no avanza: el momento también cuenta para reutilizar el dibujo
  const ya = dibujos.get(l), m = `${momento.cuenta}:${momento.fin}`;
  if (ya && ya.tick === tick && ya.m === m) return ya;
  let d: DibujoD | null = null;
  const enMomento = momento.cuenta > 0 || (momento.fin >= 0 && l.estado !== "ko" && l.estado !== "fuera");
  if (momento.cuenta > 0) d = dibujoEntradaD(150 - momento.cuenta);
  else if (enMomento) d = momento.ganadores.includes(l.idx) ? dibujoVictoriaD(momento.fin) : dibujoDerrotaD(momento.fin);
  if (!d) {
    const trampa = l.marcas.find((mm) => mm.tipo === "atrapado");
    const dist = recorrido(l, tick);
    if (trampa && (l.estado === "quieto" || l.estado === "caminar")) d = dibujoAtrapadoD(Math.max(0, 50 - trampa.t));
    else d = dibujoDarian(l, golpe, (ciclo) => (dist / ciclo) % 1, l.reloj);
  }
  if (!d) return null;
  const c = conceptoDeFotogramaDarian(d.f);
  const r = { c: d.espejo ? enEspejo(c) : c, giro: d.giro ?? 0, tick, m };
  dibujos.set(l, r);
  return r;
}
let tickActual = 0;

/* Lienzo con margen: los dibujos se hacen en el de 128×112 (pies en 64,104), pero los rastros de los golpes grandes se
   salen de él y quedaban cortados en recto. Se dibuja todo desplazado MARGEN px dentro de uno mayor. */
const MARGEN = 28;
const conMargen = (g: CanvasRenderingContext2D, f?: (g: CanvasRenderingContext2D) => void): void => {
  if (!f) return;
  g.save(); g.translate(MARGEN, MARGEN); f(g); g.restore();
};
export const darianArte = {
  ANCHO: 128 + 2 * MARGEN, ALTO: 112 + 2 * MARGEN, OX: 64 + MARGEN, OY: 104 + MARGEN,
  dibujar(g: CanvasRenderingContext2D, l: Luchador, golpe: Golpe | null, tick: number): void {
    tickActual = tick;
    anotarEstadoD(l);
    const d = dibujoDe(l, golpe, tick);
    if (d) conMargen(g, d.c.cuerpo);
  },
  detras(g: CanvasRenderingContext2D, l: Luchador, golpe: Golpe | null, tick: number): void {
    conMargen(g, dibujoDe(l, golpe, tick)?.c.fondo);
  },
  encima(g: CanvasRenderingContext2D, l: Luchador, golpe: Golpe | null, tick: number): void {
    conMargen(g, dibujoDe(l, golpe, tick)?.c.efectos);
  },
  retrato(g: CanvasRenderingContext2D): void {
    const lz = crearLienzos(32, 32);
    peloDarian(lz.ga, [16, 17], 0);
    cabezaDarian(lz.ga, [16, 17], 0, { ojos: "entornados" });
    contornear(lz, g, CONTORNO);
  },
  giro(l: Luchador, golpe: Golpe | null): number { return dibujoDe(l, golpe, tickActual)?.giro ?? 0; },
  mano(): [number, number] | null { return null; },
};

/* Para revisar (grabador y hoja de evaluación): el nombre del dibujo de Darian que se ve en este fotograma */
export const nombreDibujoDarian = (l: Luchador): string => dibujos.get(l)?.c.nombre ?? "";
