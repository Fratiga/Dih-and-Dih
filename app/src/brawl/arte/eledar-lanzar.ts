/* Brawl: Lanzar carta, la animación de referencia de Eledar (docs/brawl/eledar-animacion.md, §2).
   Cada pose es un cuerpo entero descrito por sus puntos, como en Torvrena y Cassius: cadera C, cintura W, cuello N,
   cabeza, brazos y piernas. Coordenadas en píxeles desde los pies, mirando a la derecha. D: brazo y pierna cercanos a
   la cámara (el brazo que lanza); L: lejanos (la mano del mazo).
   Medidas: cadera a 28 px del suelo, cuello a 48 y cabeza a 56 (cuello largo: con la cabeza más baja, el brazo que lanza le tapaba la boca); muslo 14 y pierna 14; brazo 10 y antebrazo 10.
   Orden de capas: faldón de atrás, brazo lejano, pierna lejana, pierna cercana, torso, faldón de delante, cabeza,
   brazo cercano (y su carta). */
import { lerp, q } from "./torvrena-fuerte.ts";
import type { Concepto, V } from "./torvrena-fuerte.ts";
import { ik } from "./pixel.ts";
import { brazoEledar, cabezaEledar, cartaEledar, destellos, estelaCarta, faldonAtras, faldonDelante, piernaEledar, torsoEledar } from "./eledar-piezas.ts";
import type { CaraEledar, ManoEledar, Palo } from "./eledar-piezas.ts";

const gr = (x: number) => (x * Math.PI) / 180;

/* ---------- La pose ---------- */

export interface BrazoE { h: V; c: V; m: V; tipo: ManoEledar; ang?: number }    // ang: hacia dónde apunta la carta o el mazo (grados)
export type PiernaE = [V, V, V, V];                                              // cadera, rodilla, tobillo, punta
export interface PoseE {
  nombre: string; texto: string;
  C: V; W: V; N: V; cab: V; inc: number;                                       // inc en grados (+ mira abajo)
  cara: CaraEledar;
  bL: BrazoE; bD: BrazoE;
  pL: PiernaE; pD: PiernaE;
  vuelo?: V;                                                                    // hacia dónde se van los faldones
  palo?: Palo;                                                                  // el palo de la carta en juego
  bLDelante?: boolean;                                                          // el brazo del mazo pasa por delante del pecho
  bDDetras?: boolean;                                                           // el brazo que lanza va por detrás del cuerpo (armado)
  carta?: { p: V; ang: number; brillo?: number };                              // una carta suelta (la que vuela)
  efectos?: (g: CanvasRenderingContext2D, m: MarcasE) => void;
  fondo?: (g: CanvasRenderingContext2D, m: MarcasE) => void;
}
export type MarcasE = { mano: V; carta: V; boca: V };

const Pq = (p: V): V => q(p[0], p[1]);
/* Una pierna con la rodilla resuelta (cinemática inversa), doblada hacia delante (1) o hacia atrás (-1) */
export function pz(cad: V, tob: V, punta: V, adelante = 1): PiernaE {
  const a = ik(cad, tob, 14, 14, 1), b = ik(cad, tob, 14, 14, -1);
  const rod = (a[0] - b[0]) * adelante >= 0 ? a : b;
  return [cad, [Math.round(rod[0] * 2) / 2, Math.round(rod[1] * 2) / 2], tob, punta];
}

export function pintarPoseE(g: CanvasRenderingContext2D, p: PoseE, m: MarcasE): void {
  const C = Pq(p.C), W = Pq(p.W), N = Pq(p.N);
  const palo = p.palo ?? "bastos";
  const rod: [V, V] = [Pq(p.pL[1]), Pq(p.pD[1])];
  const brazoL = () => brazoEledar(g, Pq(p.bL.h), Pq(p.bL.c), Pq(p.bL.m), false, p.bL.tipo, p.bL.ang ?? -90, palo);
  const brazoD = () => brazoEledar(g, Pq(p.bD.h), Pq(p.bD.c), Pq(p.bD.m), true, p.bD.tipo, p.bD.ang ?? -90, palo);
  faldonAtras(g, W, C, rod, p.vuelo);
  if (p.bDDetras) brazoD();
  if (!p.bLDelante) brazoL();
  piernaEledar(g, Pq(p.pL[0]), Pq(p.pL[1]), Pq(p.pL[2]), Pq(p.pL[3]), false);
  piernaEledar(g, Pq(p.pD[0]), Pq(p.pD[1]), Pq(p.pD[2]), Pq(p.pD[3]), true);
  torsoEledar(g, N, W, C);
  faldonDelante(g, W, C, rod, p.vuelo);
  m.boca = cabezaEledar(g, Pq(p.cab), gr(p.inc), p.cara).boca;
  if (p.bLDelante) brazoL();
  if (!p.bDDetras) brazoD();
  m.mano = Pq(p.bD.m);
  if (p.carta) { m.carta = Pq(p.carta.p); cartaEledar(g, m.carta, gr(p.carta.ang), palo, p.carta.brillo ?? 1); }
}

export function conceptoE(p: PoseE): Concepto {
  const m: MarcasE = { mano: [0, 0], carta: [0, 0], boca: [0, 0] };
  return { nombre: p.nombre, texto: p.texto, cuerpo: (g) => pintarPoseE(g, p, m), fondo: p.fondo && ((g) => p.fondo!(g, m)), efectos: p.efectos && ((g) => p.efectos!(g, m)) };
}

/* Mezcla de dos poses: puntos y ángulos se interpolan; lo que no se mezcla (la cara, las manos, el orden) lo da la más
   cercana */
const mv = (a: V, b: V, k: number): V => lerp(a, b, k);
const mbE = (a: BrazoE, b: BrazoE, k: number): BrazoE => ({ h: mv(a.h, b.h, k), c: mv(a.c, b.c, k), m: mv(a.m, b.m, k), tipo: k < 0.5 ? a.tipo : b.tipo, ang: (a.ang ?? -90) + ((b.ang ?? -90) - (a.ang ?? -90)) * k });
const mpE = (a: PiernaE, b: PiernaE, k: number): PiernaE => [mv(a[0], b[0], k), mv(a[1], b[1], k), mv(a[2], b[2], k), mv(a[3], b[3], k)];
export function mezclaE(a: PoseE, b: PoseE, k: number, nombre = `${a.nombre} → ${b.nombre}`): PoseE {
  const c = k < 0.5 ? a : b;
  return {
    ...c, nombre, efectos: undefined, fondo: undefined,
    C: mv(a.C, b.C, k), W: mv(a.W, b.W, k), N: mv(a.N, b.N, k), cab: mv(a.cab, b.cab, k), inc: a.inc + (b.inc - a.inc) * k,
    bL: mbE(a.bL, b.bL, k), bD: mbE(a.bD, b.bD, k), pL: mpE(a.pL, b.pL, k), pD: mpE(a.pD, b.pD, k),
    vuelo: mv(a.vuelo ?? [0, 0], b.vuelo ?? [0, 0], k),
  };
}

/* ---------- Las cuatro poses clave de Lanzar carta ---------- */

/* 1. Saca: alta y estrecha. Erguido, el mazo pegado al pecho en la mano lejana; con la cercana saca una carta y la
   sube junto a la cara, entre dos dedos, con un giro de muñeca. Sonríe: el truco empieza. */
export const SACA: PoseE = {
  nombre: "1. Saca",
  texto: "Erguido, con el mazo pegado al pecho en la mano lejana, saca una carta con la cercana y la sube junto a la cara, entre dos dedos, con un giro de muñeca. Sonríe: el truco empieza. Silueta alta y estrecha.",
  C: [0, -28], W: [0, -38], N: [1, -48], cab: [3, -56.5], inc: 0,
  cara: { boca: "sonrisa" },
  bL: { h: [-1, -46], c: [2, -39], m: [6, -40], tipo: "mazo", ang: -80 },
  // la carta, delante de la cara pero sin taparla
  bD: { h: [3, -46], c: [11, -42], m: [15, -47], tipo: "carta", ang: -95 },
  pL: pz([1, -28], [4, -1], [9, 0]), pD: pz([-1, -28], [-2, -1], [3, 0]),
  bLDelante: true,
  efectos: (g, m) => destellos(g, [m.mano[0], m.mano[1] - 6], "bastos"),
};

/* 2. Arma: compacta y enroscada. Se gira hacia atrás y cruza el brazo de lanzar por delante del pecho, con la muñeca
   armada y la carta junto al hombro de atrás; el peso cae en la pierna de atrás y la de delante solo apoya la punta.
   El mazo, recogido contra el pecho. */
export const ARMA: PoseE = {
  nombre: "2. Arma",
  texto: "Se enrosca hacia atrás: cruza el brazo de lanzar por delante del pecho con la muñeca armada y la carta junto al hombro de atrás. El peso cae en la pierna de atrás y la de delante solo apoya la punta; el mazo, recogido contra el pecho. Silueta compacta y enroscada.",
  C: [-2, -27], W: [-3, -37], N: [-4, -47], cab: [-2, -55.5], inc: -6,
  cara: { boca: "seria" },
  bL: { h: [-6, -45], c: [-3, -38], m: [1, -40], tipo: "mazo", ang: -70 },
  bD: { h: [-2, -45], c: [4, -41], m: [-7, -46], tipo: "carta", ang: 160 },
  pL: pz([-1, -27], [7, -2], [11, 0]), pD: pz([-3, -27], [-8, -1], [-3, 0]),
  vuelo: [2, 0],
  bLDelante: false,
};

/* 3. Lanza: una línea larga del pie de atrás a la mano. El brazo se suelta entero de un latigazo, la muñeca rompe y la
   carta sale volando con la estela de su palo; el cuerpo se vuelca de perfil detrás del brazo, la pierna de atrás
   estirada y los faldones al viento. El mazo, atrás, de contrapeso. */
export const LANZA: PoseE = {
  nombre: "3. Lanza",
  texto: "Latigazo: el brazo se suelta entero, la muñeca rompe y la carta sale con la estela de su palo. El cuerpo se vuelca de perfil detrás del brazo, con la pierna de atrás estirada y los faldones al viento; el mazo se va atrás, de contrapeso. Silueta larga hacia delante.",
  C: [2, -25], W: [5, -35], N: [8, -45], cab: [11, -54], inc: 6,
  cara: { boca: "abierta" },
  bL: { h: [6, -44], c: [0, -40], m: [-5, -36], tipo: "mazo", ang: -120 },
  bD: { h: [8, -44], c: [17, -46], m: [26, -47], tipo: "abierta" },
  pL: pz([4, -25], [15, -1], [20, 0]), pD: pz([0, -25], [-13, -2], [-9, 0], -1),
  vuelo: [-6, -3],
  carta: { p: [42, -48], ang: 0, brillo: 1 },
  efectos: (g, m) => estelaCarta(g, [m.mano[0] + 1, m.mano[1]], [m.carta[0] - 5, m.carta[1]], "bastos"),
};

/* 4. Remate: abierta. El brazo sigue hacia arriba con los dedos abiertos, el gesto de mago que cierra el truco; con la
   otra mano abre el mazo en abanico, atrás y abajo. El peso en el pie de delante y el talón de atrás levantado. Guiña
   un ojo. */
export const REMATE: PoseE = {
  nombre: "4. Remate",
  texto: "«¿Lo has visto?»: el brazo sigue hacia arriba con los dedos abiertos, el gesto de mago que cierra el truco, y con la otra mano abre el mazo en abanico, atrás y abajo. El peso en el pie de delante, el talón de atrás levantado, y guiña un ojo. Silueta abierta.",
  C: [3, -27], W: [4, -37], N: [5, -47], cab: [7, -55.5], inc: -4,
  cara: { boca: "sonrisa", ojo: "guino" },
  bL: { h: [3, -46], c: [-3, -41], m: [-8, -37], tipo: "abanico" },
  bD: { h: [6, -46], c: [14, -47], m: [21, -55], tipo: "abierta" },
  pL: pz([5, -27], [11, -1], [16, 0]), pD: pz([1, -27], [-6, -3], [-3, 0], -1),
  vuelo: [-2, 0],
  efectos: (g, m) => destellos(g, m.mano, "bastos"),
};

export const CLAVES_ELEDAR: PoseE[] = [SACA, ARMA, LANZA, REMATE];
export const CONCEPTOS_ELEDAR: Concepto[] = CLAVES_ELEDAR.map(conceptoE);
