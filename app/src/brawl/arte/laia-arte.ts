/* Brawl: el arte de Laia en el juego (arte/laia-repertorio.ts, arte/laia-estocada.ts, arte/laia-piezas.ts). Va en su
   propio módulo para tocar lo mínimo arte/indice.ts, que comparten todos los personajes. El dibujo de cada luchador se
   calcula una vez por fotograma y lo reutilizan las capas de detrás y de encima. */
import type { Golpe, Luchador } from "../sim/tipos.ts";
import type { Concepto } from "./torvrena-fuerte.ts";
import { CONTORNO } from "./torvrena-fuerte.ts";
import { contornear, crearLienzos } from "./pixel.ts";
import { conceptoDeFotogramaL, dibujoLaia } from "./laia-repertorio.ts";
import { cabezaLaia, cuelloPiel, melenaLaia } from "./laia-piezas.ts";

const dibujos = new WeakMap<Luchador, { c: Concepto; giro: number; tick: number }>();
function dibujoDe(l: Luchador, golpe: Golpe | null, tick: number): { c: Concepto; giro: number } | null {
  const ya = dibujos.get(l);
  if (ya && ya.tick === tick) return ya;
  // la fase de los ciclos (andar, correr) con el tiempo en el estado (el repertorio completo la atará a la distancia)
  const d = dibujoLaia(l, golpe, (ciclo) => l.t / ciclo);
  if (!d) return null;
  const r = { c: conceptoDeFotogramaL(d.f), giro: d.giro ?? 0, tick };
  dibujos.set(l, r);
  return r;
}
let tickActual = 0;

export const laiaArte = {
  ANCHO: 128, ALTO: 112, OX: 64, OY: 104,
  dibujar(g: CanvasRenderingContext2D, l: Luchador, golpe: Golpe | null, tick: number): void {
    tickActual = tick;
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
