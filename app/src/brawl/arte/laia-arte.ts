/* Brawl: el arte de Laia en el juego (arte/laia-repertorio.ts, arte/laia-estocada.ts, arte/laia-piezas.ts). Va en su
   propio módulo para tocar lo mínimo arte/indice.ts, que comparten todos los personajes. El dibujo de cada luchador se
   calcula una vez por fotograma y lo reutilizan las capas de detrás y de encima. */
import type { Golpe, Luchador } from "../sim/tipos.ts";
import type { Concepto } from "./torvrena-fuerte.ts";
import { CONTORNO } from "./torvrena-fuerte.ts";
import { contornear, crearLienzos } from "./pixel.ts";
import { anotarEstadoL, conceptoDeFotogramaL, dibujoAtrapadoL, dibujoDerrotaL, dibujoEntradaL, dibujoLaia, dibujoVictoriaL } from "./laia-repertorio.ts";
import type { DibujoL } from "./laia-repertorio.ts";
import { cabezaLaia, cuelloPiel, melenaLaia } from "./laia-piezas.ts";

const ANCHO = 128;
function enEspejo(c: Concepto): Concepto {
  const espejar = (f?: (g: CanvasRenderingContext2D) => void) => f && ((g: CanvasRenderingContext2D) => { g.save(); g.translate(ANCHO, 0); g.scale(-1, 1); f(g); g.restore(); });
  return { ...c, cuerpo: espejar(c.cuerpo)!, fondo: espejar(c.fondo), efectos: espejar(c.efectos) };
}

/* El momento de la partida (entrada en la cuenta atrás; victoria y derrota al terminar): lo reenvía arte/indice.ts */
let momento = { cuenta: 0, fin: -1, ganadores: [] as number[] };
export function usarMomentoLaia(m: { cuenta: number; fin: number; ganadores: number[] }): void { momento = m; }

/* Lo recorrido en el estado de andar o correr (los pies atados a la distancia: no patinan) */
const recorridos = new WeakMap<Luchador, { estado: string; x: number; d: number; tick: number }>();
function recorrido(l: Luchador, tick: number): number {
  const r = recorridos.get(l);
  if (!r || r.estado !== l.estado) { recorridos.set(l, { estado: l.estado, x: l.x, d: 0, tick }); return 0; }
  if (r.tick !== tick) { r.d += Math.abs(l.x - r.x) / 100; r.x = l.x; r.tick = tick; }
  return r.d;
}

const dibujos = new WeakMap<Luchador, { c: Concepto; giro: number; tick: number }>();
function dibujoDe(l: Luchador, golpe: Golpe | null, tick: number): { c: Concepto; giro: number } | null {
  const ya = dibujos.get(l);
  if (ya && ya.tick === tick) return ya;
  let d: DibujoL | null = null;
  const enMomento = momento.cuenta > 0 || (momento.fin >= 0 && l.estado !== "ko" && l.estado !== "fuera");
  if (momento.cuenta > 0) d = dibujoEntradaL(150 - momento.cuenta);
  else if (enMomento) d = momento.ganadores.includes(l.idx) ? dibujoVictoriaL(momento.fin) : dibujoDerrotaL(momento.fin);
  if (!d) {
    const trampa = l.marcas.find((m) => m.tipo === "atrapado");
    const dist = recorrido(l, tick);
    if (trampa && (l.estado === "quieto" || l.estado === "caminar")) d = dibujoAtrapadoL(Math.max(0, 50 - trampa.t));
    else d = dibujoLaia(l, golpe, (ciclo) => 0.25 + dist / ciclo);
  }
  if (!d) return null;
  const c = conceptoDeFotogramaL(d.f);
  const r = { c: d.espejo ? enEspejo(c) : c, giro: d.giro ?? 0, tick };
  dibujos.set(l, r);
  return r;
}
let tickActual = 0;

export const laiaArte = {
  ANCHO: 128, ALTO: 112, OX: 64, OY: 104,
  dibujar(g: CanvasRenderingContext2D, l: Luchador, golpe: Golpe | null, tick: number): void {
    tickActual = tick;
    anotarEstadoL(l);
    const d = dibujoDe(l, golpe, tick);
    if (d) d.c.cuerpo(g);
  },
  detras(g: CanvasRenderingContext2D, l: Luchador, golpe: Golpe | null, tick: number): void {
    dibujoDe(l, golpe, tick)?.c.fondo?.(g);
  },
  encima(g: CanvasRenderingContext2D, l: Luchador, golpe: Golpe | null, tick: number): void {
    dibujoDe(l, golpe, tick)?.c.efectos?.(g);
  },
  retrato(g: CanvasRenderingContext2D): void {
    const lz = crearLienzos(32, 32);
    melenaLaia(lz.ga, [16, 18], 0, 14);
    cuelloPiel(lz.ga, [16, 30], 0);
    cabezaLaia(lz.ga, [16, 19], 0.05, { ojo: "entorna" });
    contornear(lz, g, CONTORNO);
  },
  giro(l: Luchador, golpe: Golpe | null): number { return dibujoDe(l, golpe, tickActual)?.giro ?? 0; },
  mano(): [number, number] | null { return null; },
};

/* Para revisar (grabador y hoja de evaluación): el nombre del dibujo de Laia que se ve en este fotograma */
export const nombreDibujoLaia = (l: Luchador): string => dibujos.get(l)?.c.nombre ?? "";
