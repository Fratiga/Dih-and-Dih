/* Brawl: movimientos de palanca para los especiales (9-dic-2026, docs/juego-de-pelea.md y docs/combat-design-reference.md).
   No hay botón de Especial: un especial es un movimiento de la dirección seguido de un golpe (Ligero, Medio o Fuerte).
   Las direcciones se leen en notación numérica, relativas a hacia dónde mira el luchador:
     7 8 9     ↖ ↑ ↗
     4 5 6     ← · →        6 = hacia delante, 4 = hacia atrás
     1 2 3     ↙ ↓ ↘
   Cada movimiento es una secuencia que tiene que aparecer en orden (puede haber otras direcciones entre medias) dentro de
   la ventana; el golpe tiene que llegar poco después de la última dirección. */
import { B } from "./tipos.ts";
import type { Entrada } from "./tipos.ts";

export type Movimiento = "neutral" | "lado" | "arriba" | "abajo";

/* Dirección numérica de una entrada mirando hacia dir */
export function numpad(e: Entrada, dir: 1 | -1): number {
  const h = ((e & B.DER) ? 1 : 0) - ((e & B.IZQ) ? 1 : 0), v = ((e & B.ARR) ? 1 : 0) - ((e & B.ABA) ? 1 : 0);
  const f = h * dir;   // hacia delante = 1
  return 5 + f + (v > 0 ? 3 : v < 0 ? -3 : 0);
}

/* Las secuencias (si caben varias gana la que terminó más tarde; a igualdad, el orden de la lista):
   arriba  ↓↘→↗ (2369): el cuarto de círculo que termina con la palanca arriba; vale también ↓↘↗. Antes era →↓↘
           (el puño del dragón), que al usuario le costaba hacer (9-dic-2026)
   neutral ↓↘→ (236): hacia delante, el cuarto de círculo de los proyectiles
   lado    ↓↙← (214): el cuarto de círculo hacia atrás
   abajo   ↓·↓ (2·2): dos veces abajo, soltando entre medias */
const SECUENCIAS: [Movimiento, ((d: number) => boolean)[]][] = [
  ["arriba", [(d) => d === 2, (d) => d === 3 || d === 6, (d) => d === 9]],
  ["neutral", [(d) => d === 2, (d) => d === 3, (d) => d === 6]],
  ["lado", [(d) => d === 2, (d) => d === 1, (d) => d === 4]],
  ["abajo", [(d) => d === 2 || d === 1 || d === 3, (d) => d >= 4, (d) => d === 2 || d === 1 || d === 3]],
];
export const VENTANA_MOVIMIENTO = 15;   // ticks en que tiene que caber la secuencia
export const MARGEN_GOLPE = 6;          // ticks máximos entre la última dirección de la secuencia y el golpe
export const LARGO_HISTORIA = VENTANA_MOVIMIENTO + MARGEN_GOLPE;

/* ¿La historia de direcciones (de la más antigua a la actual) termina con un movimiento? Si caben varios, gana el que
   terminó más tarde (andar hacia delante y hacer ↓↘→ contiene también →↓↘, pero lo último fue →); a igualdad, el orden
   de SECUENCIAS. */
export function detectar(hist: number[]): { mov: Movimiento; ini: number } | null {
  const n = hist.length;
  let mejor: { mov: Movimiento; ini: number } | null = null, mejorFin = -1;
  for (const [mov, pasos] of SECUENCIAS) {
    // buscar la secuencia hacia atrás: el último paso en los últimos MARGEN_GOLPE ticks y todo dentro de la ventana
    let i = pasos.length - 1, fin = -1, j = n - 1;
    for (; j >= 0 && n - 1 - j <= LARGO_HISTORIA; j--) {
      if (pasos[i](hist[j])) {
        if (i === pasos.length - 1) { if (n - 1 - j > MARGEN_GOLPE) break; fin = j; }
        if (--i < 0) break;
      }
    }
    if (i < 0 && fin - j <= VENTANA_MOVIMIENTO && fin > mejorFin) { mejor = { mov, ini: j }; mejorFin = fin; }
  }
  return mejor;
}
