/* Brawl: la Orden imperiosa de Ryn, su animación de referencia (docs/brawl/ryn-animacion.md, §2).
   Cada pose es un cuerpo entero descrito por sus puntos (como Torvrena, Cassius y Hooey): así las claves se dibujan como
   ilustraciones y los intermedios salen de mezclarlas. Coordenadas en píxeles desde los pies, mirando a la derecha.
   D: brazo y pierna cercanos a la cámara; L: lejanos. Medidas: cadera a 24 px del suelo, talle a 31, cuello a 40,
   cabeza a 46,5; muslo 12,5 y pierna 12; brazo 8 y antebrazo 8.
   Orden de capas: melena de atrás, laúd a la espalda, brazo lejano, piernas, falda, corpiño, cabeza, gargantilla, brazo
   cercano y daga (si el brazo lejano pasa por delante, va después del cuerpo). */
import { ik } from "./pixel.ts";
import { lerp, q } from "./torvrena-fuerte.ts";
import type { Concepto, V } from "./torvrena-fuerte.ts";
import { ballestaRyn, brazoRyn, cabezaRyn, chispasGlamour, dagaRyn, faldaRyn, gargantilla, laudRyn, ondaOrden, peloAtras, piernaRyn, torsoRyn } from "./ryn-piezas.ts";
import type { CaraRyn, ManoRyn } from "./ryn-piezas.ts";

const gr = (x: number) => (x * Math.PI) / 180;

/* ---------- La pose ---------- */

export interface BrazoR { h: V; c: V; m: V; tipo: ManoRyn; caida?: V }
export type Pierna = [V, V, V, V];
export interface PoseR {
  nombre: string; texto: string;
  C: V; W: V; N: V; cab: V; inc: number;                  // inc en grados (+ mira abajo)
  frente?: number;                                        // 0 de perfil, 1 con el pecho de frente
  cara: CaraRyn;
  pelo?: V;                                               // inercia de la melena
  bL: BrazoR; bD: BrazoR;
  pL: Pierna; pD: Pierna;
  falda?: { vuelo?: V; abre?: number; largo?: number };
  daga?: { mano: "D" | "L"; ang: number };                // en grados
  bLDelante?: boolean;
  laud?: { p: V; ang: number; cuerdas?: boolean };       // el laúd en las manos, delante (sin él, a la espalda); ang en grados
  ballesta?: number;                                      // la ballesta de mano en la mano cercana, apuntando (grados)
  oculto?: boolean;                                       // no se dibuja (el Paso feérico, entre desaparecer y aparecer)
  fondo?: (g: CanvasRenderingContext2D, m: MarcasR) => void;
  efectos?: (g: CanvasRenderingContext2D, m: MarcasR) => void;
}
export type MarcasR = { dedo: V; boca: V; pecho: V; punta: V; mano: V; manoL: V; cab: V };
export const marcasR = (): MarcasR => ({ dedo: [0, 0], boca: [0, 0], pecho: [0, 0], punta: [0, 0], mano: [0, 0], manoL: [0, 0], cab: [0, 0] });

const Pq = (p: V): V => q(p[0], p[1]);
/* Una pierna con la rodilla resuelta (cinemática inversa), doblada hacia delante (adelante 1) o hacia atrás (-1) */
export function pz(cad: V, tob: V, punta: V, adelante = 1): Pierna {
  const a = ik(cad, tob, 12.5, 12, 1), b = ik(cad, tob, 12.5, 12, -1);
  const rod = (a[0] - b[0]) * adelante >= 0 ? a : b;
  return [cad, [Math.round(rod[0] * 2) / 2, Math.round(rod[1] * 2) / 2], tob, punta];
}

/* La estatura (24-dic-2026): Ryn mide 1,49 m, bien bajita. Las poses se describen con las medidas de arriba y se
   dibujan encogidas desde los pies; los anchos (corpiño, falda, pelo) y la cabeza no se encogen, así que queda más
   baja, algo más anchita y con la cabeza proporcionalmente mayor */
export const ESTATURA = 0.86;
function encoger(p: PoseR): PoseR {
  const e = (v: V): V => [v[0] * ESTATURA, v[1] * ESTATURA];
  const eb = (b: BrazoR): BrazoR => ({ ...b, h: e(b.h), c: e(b.c), m: e(b.m) });
  const ep = (x: Pierna): Pierna => [e(x[0]), e(x[1]), e(x[2]), e(x[3])];
  // la cabeza, que no se encoge, sube un poco para que se siga viendo el cuello con la gargantilla
  const cab = e(p.cab);
  return { ...p, C: e(p.C), W: e(p.W), N: e(p.N), cab: [cab[0], cab[1] - 1.5], bL: eb(p.bL), bD: eb(p.bD), pL: ep(p.pL), pD: ep(p.pD), laud: p.laud && { ...p.laud, p: e(p.laud.p) } };
}

export function pintarPoseR(g: CanvasRenderingContext2D, p0: PoseR, m: MarcasR): void {
  const p = encoger(p0);
  const C = Pq(p.C), W = Pq(p.W), N = Pq(p.N), cab = Pq(p.cab), inc = gr(p.inc);
  m.cab = cab; m.mano = Pq(p.bD.m); m.manoL = Pq(p.bL.m); m.pecho = lerp(N, W, 0.4); m.boca = cab;
  if (p.oculto) return;
  const suelo = q(0, 0)[1];
  peloAtras(g, cab, inc, p.pelo ?? [0, 0]);
  // el laúd a la espalda, en diagonal, con el mástil asomando por encima del hombro de atrás
  if (!p.laud) laudRyn(g, [N[0] - 3.5, N[1] + 7], gr(-118), false);
  const brazo = (b: BrazoR, cerca: boolean) => {
    brazoRyn(g, Pq(b.h), Pq(b.c), Pq(b.m), cerca, b.tipo, b.caida);
    if (cerca && p.ballesta !== undefined) ballestaRyn(g, Pq(b.m), gr(p.ballesta));
    if (p.daga && (p.daga.mano === "D") === cerca) m.punta = dagaRyn(g, Pq(b.m), gr(p.daga.ang));
    if (b.tipo === "senala") { const d = [Pq(b.m)[0] - Pq(b.c)[0], Pq(b.m)[1] - Pq(b.c)[1]], l = Math.hypot(d[0], d[1]) || 1; m.dedo = [Pq(b.m)[0] + (d[0] / l) * 4.5, Pq(b.m)[1] + (d[1] / l) * 4.5]; }
  };
  if (!p.bLDelante) brazo(p.bL, false);
  piernaRyn(g, Pq(p.pL[0]), Pq(p.pL[1]), Pq(p.pL[2]), Pq(p.pL[3]), false);
  piernaRyn(g, Pq(p.pD[0]), Pq(p.pD[1]), Pq(p.pD[2]), Pq(p.pD[3]), true);
  faldaRyn(g, W, C, suelo, { vuelo: p.falda?.vuelo, abre: p.falda?.abre, largo: p.falda?.largo, rodillas: [Pq(p.pL[1]), Pq(p.pD[1])], piernas: [[Pq(p.pL[0]), Pq(p.pL[1]), Pq(p.pL[2])], [Pq(p.pD[0]), Pq(p.pD[1]), Pq(p.pD[2])]] });
  torsoRyn(g, N, W, p.frente ?? 0.4);
  m.pecho = lerp(N, W, 0.4);
  // la gargantilla antes que la cabeza: la barbilla la tapa por arriba, nunca al revés
  gargantilla(g, N, inc);
  m.boca = cabezaRyn(g, cab, inc, p.cara, p.pelo ?? [0, 0]).boca;
  if (p.bLDelante) brazo(p.bL, false);
  // el laúd en las manos va entre el cuerpo y el brazo cercano (la mano que rasguea queda encima de las cuerdas)
  if (p.laud) laudRyn(g, Pq(p.laud.p), gr(p.laud.ang), p.laud.cuerdas ?? true, 1.3, true);
  brazo(p.bD, true);
}

export function conceptoR(p: PoseR): Concepto {
  const m = marcasR();
  return { nombre: p.nombre, texto: p.texto, cuerpo: (g) => pintarPoseR(g, p, m), fondo: p.fondo && ((g) => p.fondo!(g, m)), efectos: p.efectos && ((g) => p.efectos!(g, m)) };
}

/* Mezcla de dos poses: puntos y ángulos se interpolan; lo que no se mezcla (la cara, la mano, las capas) lo da la
   pose más cercana. */
const mv = (a: V, b: V, k: number): V => lerp(a, b, k);
const mn = (a: number, b: number, k: number) => a + (b - a) * k;
/* Los brazos pasan de una pose a otra en arco: se mezclan los ángulos del brazo y del antebrazo (por el camino corto) y
   sus largos, no los puntos, que en línea recta acortaban el brazo al cruzar por delante del cuerpo (27-dic-2026) */
const angulo = (d: V) => Math.atan2(d[1], d[0]);
function mezclaAng(a: number, b: number, k: number): number {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
}
function arco(h0: V, c0: V, m0: V, h1: V, c1: V, m1: V, k: number): [V, V, V] {
  const h = mv(h0, h1, k);
  const a1 = mezclaAng(angulo([c0[0] - h0[0], c0[1] - h0[1]]), angulo([c1[0] - h1[0], c1[1] - h1[1]]), k);
  const a2 = mezclaAng(angulo([m0[0] - c0[0], m0[1] - c0[1]]), angulo([m1[0] - c1[0], m1[1] - c1[1]]), k);
  const l1 = mn(Math.hypot(c0[0] - h0[0], c0[1] - h0[1]), Math.hypot(c1[0] - h1[0], c1[1] - h1[1]), k);
  const l2 = mn(Math.hypot(m0[0] - c0[0], m0[1] - c0[1]), Math.hypot(m1[0] - c1[0], m1[1] - c1[1]), k);
  const c: V = [h[0] + Math.cos(a1) * l1, h[1] + Math.sin(a1) * l1];
  return [h, c, [c[0] + Math.cos(a2) * l2, c[1] + Math.sin(a2) * l2]];
}
const mbR = (a: BrazoR, b: BrazoR, k: number): BrazoR => {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const [h, c, m] = arco(a.h, a.c, a.m, b.h, b.c, b.m, k);
  return { h, c, m, tipo: k < 0.5 ? a.tipo : b.tipo, caida: mv(a.caida ?? [0, 1], b.caida ?? [0, 1], k) };
};
/* Las piernas: cadera, tobillo y punta en línea; la rodilla se vuelve a resolver con los largos del muslo y la pierna
   (en línea recta la pierna se encogía a medio camino), del lado de la rodilla mezclada */
const lado = (x: Pierna) => Math.sign((x[1][0] - x[0][0]) * (x[2][1] - x[0][1]) - (x[1][1] - x[0][1]) * (x[2][0] - x[0][0]));
const mpR = (a: Pierna, b: Pierna, k: number): Pierna => {
  if (k <= 0) return a;
  if (k >= 1) return b;
  // si las dos poses doblan la rodilla hacia lados distintos, la pierna gira en arco (la rodilla no cambia de lado de golpe)
  if (lado(a) !== lado(b) && lado(a) !== 0 && lado(b) !== 0) { const [c0, r0, t0] = arco(a[0], a[1], a[2], b[0], b[1], b[2], k); return [c0, r0, t0, [t0[0] + mn(a[3][0] - a[2][0], b[3][0] - b[2][0], k), t0[1] + mn(a[3][1] - a[2][1], b[3][1] - b[2][1], k)]]; }
  const cad = mv(a[0], b[0], k), tob = mv(a[2], b[2], k), guia = mv(a[1], b[1], k);
  const r1 = ik(cad, tob, 12.5, 12, 1), r2 = ik(cad, tob, 12.5, 12, -1);
  const rod = Math.hypot(r1[0] - guia[0], r1[1] - guia[1]) <= Math.hypot(r2[0] - guia[0], r2[1] - guia[1]) ? r1 : r2;
  return [cad, rod, tob, mv(a[3], b[3], k)];
};
export function mezclaR(a: PoseR, b: PoseR, k: number, nombre = `${a.nombre} → ${b.nombre}`): PoseR {
  const c = k < 0.5 ? a : b;
  return {
    ...c, nombre, efectos: undefined, fondo: undefined,
    C: mv(a.C, b.C, k), W: mv(a.W, b.W, k), N: mv(a.N, b.N, k), cab: mv(a.cab, b.cab, k), inc: mn(a.inc, b.inc, k),
    frente: mn(a.frente ?? 0.4, b.frente ?? 0.4, k), pelo: mv(a.pelo ?? [0, 0], b.pelo ?? [0, 0], k),
    bL: mbR(a.bL, b.bL, k), bD: mbR(a.bD, b.bD, k), pL: mpR(a.pL, b.pL, k), pD: mpR(a.pD, b.pD, k),
    falda: { vuelo: mv(a.falda?.vuelo ?? [0, 0], b.falda?.vuelo ?? [0, 0], k), abre: mn(a.falda?.abre ?? 0, b.falda?.abre ?? 0, k), largo: mn(a.falda?.largo ?? 1, b.falda?.largo ?? 1, k) },
    daga: a.daga && b.daga && a.daga.mano === b.daga.mano ? { mano: a.daga.mano, ang: (mezclaAng(gr(a.daga.ang), gr(b.daga.ang), k) * 180) / Math.PI } : c.daga,   // por el camino corto
    laud: a.laud && b.laud ? { ...c.laud!, p: mv(a.laud.p, b.laud.p, k), ang: (mezclaAng(gr(a.laud.ang), gr(b.laud.ang), k) * 180) / Math.PI } : c.laud,
    ballesta: a.ballesta !== undefined && b.ballesta !== undefined ? mn(a.ballesta, b.ballesta, k) : c.ballesta,
  };
}

/* ---------- Las cuatro poses clave ---------- */

/* 1. Aplomo: alta y estrecha. Erguida, de tres cuartos de frente y con la barbilla alta, se echa la melena atrás con la
   mano lejana; la daga cuelga en la cercana, junto a la falda. Las piernas juntas, el peso en la de atrás. */
export const APLOMO: PoseR = {
  nombre: "1. Aplomo",
  texto: "Erguida y de tres cuartos de frente, con la barbilla alta, se echa la melena atrás con una mano; la daga cuelga en la otra, junto a la falda. Las piernas algo abiertas y el peso en la de atrás: se coloca para que la miren. Silueta alta y estrecha.",
  C: [0, -24], W: [0.5, -31], N: [0, -40.5], cab: [1, -47], inc: -10, frente: 1,
  cara: { ojos: "entornados", boca: "seria" }, pelo: [-6, -3],   // la melena, echada atrás por la mano
  // de tres cuartos, el hombro cercano queda en el lado de atrás del torso y el lejano en el de delante
  // el codo bien atrás y la mano en la coronilla: más adelante, la manga cruzaba la mejilla
  bD: { h: [-3.5, -39], c: [-11, -45], m: [-7.5, -55], tipo: "abierta", caida: [-1, 1] },
  bL: { h: [3.5, -39], c: [5.5, -32], m: [6, -25.5], tipo: "agarre" },
  pL: pz([2.5, -24], [4.5, -1], [8.5, 0]), pD: pz([-2, -24], [-3.5, -1], [1, 0]),
  daga: { mano: "L", ang: 95 },
};

/* 2. Gesto: retorcida hacia atrás. El pecho se gira de frente y el brazo cercano sube arriba y atrás, con el índice
   en alto, como quien va a señalar desde un escenario; el otro brazo, con la daga, se adelanta de contrapeso. Un pie
   avanza de puntillas y la barbilla sube: toma aire para la orden. */
export const GESTO: PoseR = {
  nombre: "2. Gesto",
  texto: "El pecho de frente y el brazo cercano arriba y atrás con el índice en alto, como quien va a señalar desde un escenario; la daga se adelanta de contrapeso. Un pie avanza de puntillas y la barbilla sube: toma aire. Silueta retorcida hacia atrás.",
  C: [-1, -24], W: [-1.5, -31], N: [-3, -40], cab: [-2, -46.5], inc: -16, frente: 1.2,
  cara: { ojos: "entornados", ceno: true, boca: "seria" }, pelo: [-3, 1],   // cae hacia atrás al echarse atrás
  // el brazo sube por detrás de la cabeza y la manga cae hacia la espalda: por delante tapaba la cara
  // la mano bien por encima de la cabeza (la cabeza no se encoge con la estatura y el brazo sí)
  bD: { h: [-6, -39], c: [-11, -47], m: [-11.5, -57], tipo: "senala", caida: [-1, 0.3] },
  bL: { h: [1.5, -39], c: [6, -35], m: [10, -31], tipo: "agarre" },
  pL: pz([1.5, -24], [7.5, -1.5], [11.5, 0]), pD: pz([-3, -24], [-5, -1], [-0.5, 0]),
  daga: { mano: "L", ang: 105 }, falda: { vuelo: [1, 0] },
};

/* 3. Orden: diagonal larga del pie de atrás a la punta del dedo. Se lanza hacia delante con el brazo cercano estirado
   del todo, señalando al rival; la pierna de atrás se estira, la daga se va atrás de contrapeso. Abre la boca: la
   palabra sale, y la magia con ella (anillos que se abren desde el dedo y chispas del Glamour). */
export const ORDEN: PoseR = {
  nombre: "3. Orden",
  texto: "Se lanza hacia delante con el brazo estirado del todo, señalando al rival; la pierna de atrás se estira y la daga se va atrás de contrapeso. Abre la boca y la palabra sale con la magia: anillos que se abren desde el dedo y chispas del Glamour. Silueta en diagonal larga.",
  C: [1, -23], W: [3, -30], N: [6, -39], cab: [8.5, -46], inc: -4, frente: 0.45,
  cara: { ojos: "abiertos", ceno: true, boca: "orden" }, pelo: [-8, -3],   // ondea hacia atrás con el impulso
  // el brazo que señala pasa por debajo de la barbilla: a su altura tapaba la boca justo al dar la orden
  bD: { h: [4.5, -37], c: [12, -37.5], m: [19.5, -39], tipo: "senala", caida: [-1, 0.8] },
  bL: { h: [3.5, -38.5], c: [-2, -36], m: [-7.5, -33], tipo: "agarre" },
  pL: pz([2.5, -23], [9, -1], [13.5, 0]), pD: pz([-0.5, -23], [-11, -1.5], [-7, 0], -1),
  daga: { mano: "L", ang: 200 }, falda: { vuelo: [-5, -1], abre: 2 },
  efectos: (g, m) => { ondaOrden(g, m.dedo, 1, 0.85); chispasGlamour(g, m.pecho, 11, 7, 3); },
};

/* 4. Remate: compacta y vertical. Se endereza con la mano en la cadera y la daga baja; la barbilla alta y una media
   sonrisa: «obedece». La melena y la falda aún se asientan. */
export const REMATE: PoseR = {
  nombre: "4. Remate",
  texto: "De tres cuartos de frente, carga el peso en una cadera, con la mano en ella y el codo bien abierto; la daga baja y la cabeza ladeada, con una media sonrisa: «obedece». La melena y la falda aún se están asentando y quedan unas chispas. Silueta compacta y vertical.",
  C: [1.5, -24], W: [0.5, -31], N: [-0.5, -40.5], cab: [0.5, -47], inc: -14, frente: 1,
  cara: { ojos: "entornados", boca: "sonrisa" }, pelo: [-2.5, 0.5],   // todavía se mece (hacia delante se escondía tras el cuerpo)
  // la mano en la cadera de este lado (el de atrás, de tres cuartos) y el codo bien abierto
  bD: { h: [-4, -39], c: [-10, -34.5], m: [-5, -27.5], tipo: "puno" },
  bL: { h: [4, -39], c: [6, -32.5], m: [5.5, -26], tipo: "agarre" },
  // el peso en la pierna de delante, la otra suelta y un poco cruzada
  pL: pz([3, -24], [4, -1], [8.5, 0]), pD: pz([0, -24], [2, -1.5], [6, 0]),
  daga: { mano: "L", ang: 118 }, falda: { vuelo: [2, 0] },
  efectos: (g, m) => chispasGlamour(g, m.pecho, 9, 4, 9),
};

export const CLAVES_RYN: PoseR[] = [APLOMO, GESTO, ORDEN, REMATE];
export const CONCEPTOS_RYN: Concepto[] = CLAVES_RYN.map(conceptoR);
