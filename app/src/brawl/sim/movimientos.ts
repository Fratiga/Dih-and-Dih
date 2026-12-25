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
/* lo que se guarda de historia: lo bastante para la ventana más larga de un movimiento propio (la media luna del
   Hechizo de mentira de Hooey, 26; con 15 no le salía al usuario con el teclado, 24-dic-2026) */
export const VENTANA_MAX = 30;
export const LARGO_HISTORIA = VENTANA_MAX + MARGEN_GOLPE;

/* ¿La historia de direcciones (de la más antigua a la actual) termina con un movimiento? Si caben varios, gana el que
   terminó más tarde (andar hacia delante y hacer ↓↘→ contiene también →↓↘, pero lo último fue →); a igualdad, el orden
   de SECUENCIAS. */
/* Movimientos propios de un personaje (DefPersonaje.movimientos): «2,3|6,9» → predicados. Se guardan ya traducidos. */
export interface SecuenciaPropia { mov: string; pasos: ((d: number) => boolean)[]; ventana: number }
const traducidas = new WeakMap<object, SecuenciaPropia[]>();
export function secuenciasPropias(def: { movimientos?: { pasos: string; golpe: string; ventana?: number }[] }): SecuenciaPropia[] | null {
  if (!def.movimientos) return null;
  let s = traducidas.get(def);
  if (!s) {
    s = def.movimientos.map((m) => ({
      mov: m.golpe, ventana: m.ventana ?? VENTANA_MOVIMIENTO,
      pasos: m.pasos.split(",").map((alt) => { const ok = alt.split("|").map(Number); return (d: number) => ok.includes(d); }),
    }));
    traducidas.set(def, s);
  }
  return s;
}

/* Espejo de una dirección numérica (izquierda por derecha) */
const ESPEJO = [0, 3, 2, 1, 6, 5, 4, 9, 8, 7];

/* hist: direcciones. Sin miradas, ya vienen relativas a hacia dónde mira (las pruebas del detector). Con miradas,
   vienen en absoluto (como si mirara a la derecha) y cada movimiento se lee según hacia dónde miraba al empezarlo:
   así ←→ o la media luna que empieza hacia atrás funcionan aunque pulsar ← le dé la vuelta a mitad del movimiento.
   Devuelve también hacia dónde se leyó (dir). */
export function detectar(hist: number[], propias: SecuenciaPropia[] | null = null, miradas?: (1 | -1)[]): { mov: string; ini: number; dir: 1 | -1 } | null {
  if (!miradas) { const m = detectarRel(hist, propias); return m ? { ...m, dir: 1 } : null; }
  let mejor: { mov: string; ini: number; dir: 1 | -1; fin: number } | null = null;
  for (const o of [1, -1] as const) {
    const rel = o === 1 ? hist : hist.map((d) => ESPEJO[d]);
    const m = detectarRel(rel, propias, (ini) => miradas[ini] === o);
    if (m && (!mejor || m.fin > mejor.fin)) mejor = { ...m, dir: o };
  }
  return mejor && { mov: mejor.mov, ini: mejor.ini, dir: mejor.dir };
}
function detectarRel(hist: number[], propias: SecuenciaPropia[] | null, valeInicio: (ini: number) => boolean = () => true): { mov: string; ini: number; fin: number } | null {
  const n = hist.length;
  let mejor: { mov: string; ini: number; fin: number } | null = null, mejorFin = -1;
  const lista: [string, ((d: number) => boolean)[], number][] = propias ? propias.map((p) => [p.mov, p.pasos, p.ventana]) : SECUENCIAS.map(([m, ps]) => [m, ps, VENTANA_MOVIMIENTO]);
  for (const [mov, pasos, ventana] of lista) {
    // buscar la secuencia hacia atrás: el último paso en los últimos MARGEN_GOLPE ticks y todo dentro de la ventana
    let i = pasos.length - 1, fin = -1, j = n - 1;
    for (; j >= 0 && n - 1 - j <= LARGO_HISTORIA; j--) {
      if (pasos[i](hist[j])) {
        if (i === pasos.length - 1) { if (n - 1 - j > MARGEN_GOLPE) break; fin = j; }
        if (--i < 0) break;
      }
    }
    // el primer paso puede estar mantenido varios ticks (← con el teclado) y, mientras, darle la vuelta: vale cualquier
    // tick de ese tramo en que todavía miraba hacia donde empezó (antes solo se miraba el último, ya girado)
    let ini = j;
    if (i < 0 && !valeInicio(ini)) for (let k = j - 1; k >= 0 && pasos[0](hist[k]); k--) if (valeInicio(k)) { ini = k; break; }
    if (i < 0 && fin - ini <= ventana && fin > mejorFin && valeInicio(ini)) { mejor = { mov, ini, fin }; mejorFin = fin; }
  }
  return mejor;
}
