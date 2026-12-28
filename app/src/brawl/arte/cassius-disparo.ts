/* Brawl: el disparo cargado de Cassius, su animación de referencia (docs/brawl/cassius-animacion.md, §2).
   Cada pose es un cuerpo entero descrito por sus puntos (como el repertorio de Torvrena): así las claves se dibujan
   como ilustraciones y los intermedios salen de mezclarlas. Coordenadas en píxeles desde los pies, mirando a la
   derecha. Brazo de la ballesta (D): el cercano a la cámara. Brazo L: el lejano.
   Orden de capas: brazo lejano, pierna lejana, pierna cercana, entrepierna, torso, poncho, brazo cercano (con el
   poncho cayendo sobre su hombro), ballesta y cabeza (la cabeza va antes del brazo si este pasa por delante de ella). */
import { lerp, marcas, polvo, q, rayas } from "./torvrena-fuerte.ts";
import type { Concepto, TipoMano, V } from "./torvrena-fuerte.ts";
import { disco, ik } from "./pixel.ts";
import {
  ballesta, brazoCassius, brilloCarga, cabezaCassius, entrepierna, fundaCassius, humoCigarro, piernaCassius, ponchoCassius, ponchoSobreHombro, sombreroCassius, torsoCassius,
} from "./cassius-piezas.ts";
import type { CaraCassius } from "./cassius-piezas.ts";

const gr = (x: number) => (x * Math.PI) / 180;

/* ---------- La pose ---------- */

export interface BrazoC { h: V; c: V; m: V; tipo: TipoMano; ang?: number; palma?: boolean }   // ang en grados (empuñadura); palma: la mano abierta grande (bofetada)
export interface PoseC {
  nombre: string; texto: string;
  C: V; W: V; N: V;
  cab: V; inc: number; ala?: number; alza?: number; pelo?: V; cara: CaraCassius;   // inc en grados
  bL: BrazoC; bD: BrazoC;
  pL: [V, V, V, V]; pD: [V, V, V, V];                     // cadera, rodilla, tobillo, punta
  poncho: { frente: number; vuelo?: V; lado?: V };
  ballesta?: { ang: number; tensa: number; brillo?: number; virote?: boolean; abajo?: V };   // en la mano D
  cabezaAntes?: boolean;                                   // la cabeza se dibuja antes del brazo D (el brazo pasa por delante)
  bDBajoPoncho?: boolean;                                  // el brazo cercano cuelga bajo el poncho (solo asoma la mano)
  bLDelante?: boolean;                                     // el brazo lejano pasa por delante del cuerpo (cubrirse, agarrar)
  pDDetras?: boolean;                                      // la pierna cercana va por detrás de la lejana (al cruzarlas)
  sinPoncho?: boolean;                                     // sin la esquina del poncho sobre el hombro cercano
  sombreroMano?: number;                                   // lleva el sombrero en la mano cercana, girado tantos grados
  sinFunda?: boolean;                                      // no dibujar la ballesta enfundada en la cadera
  fondo?: (g: CanvasRenderingContext2D, m: Marcas) => void;
  efectos?: (g: CanvasRenderingContext2D, m: Marcas) => void;
}
export type Marcas = { cig: V; virote: V; boca: V };

const Pq = (p: V): V => q(p[0], p[1]);

/* ---------- Proporciones: larguirucho ----------
   Las poses se describen con unas medidas y se dibujan con otras: piernas y brazos más largos, el cuello más largo y el
   torso estrecho (revisión del usuario, 10-dic-2026: «un flacucho desgarbado»). No es estirar el sprite: cada hueso se
   alarga en su dirección y, en los brazos doblados, la mano se queda donde estaba (en la cadera, en el sombrero, en la
   empuñadura) y el codo se recoloca con cinemática inversa, así que sale más afuera, huesudo. Los brazos casi estirados
   (apuntar, empujar) se alargan enteros. Al final, todo sube o baja para que los pies sigan donde estaban. */
const K_PIERNA = 1.17, K_BRAZO = 1.2, CUELLO = 2.5;
const largas = new WeakMap<PoseC, PoseC>();
const dist = (a: V, b: V) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const ext = (o: V, v: V, k: number): V => [o[0] + (v[0] - o[0]) * k, o[1] + (v[1] - o[1]) * k];
function brazoLargo(b: BrazoC, h: V): BrazoC {
  const sup = dist(b.h, b.c), inf = dist(b.c, b.m);
  const recto = dist(b.h, b.m) >= 0.92 * (sup + inf);
  if (recto || sup < 1 || inf < 1) {
    const c = ext(h, [b.c[0] + h[0] - b.h[0], b.c[1] + h[1] - b.h[1]], K_BRAZO);
    return { ...b, h, c, m: [c[0] + (b.m[0] - b.c[0]) * K_BRAZO, c[1] + (b.m[1] - b.c[1]) * K_BRAZO] };
  }
  // la mano se queda; el codo, del mismo lado que estaba, con los huesos más largos
  const L1 = sup * K_BRAZO, L2 = inf * K_BRAZO;
  const a = ik(h, b.m, L1, L2, 1), z = ik(h, b.m, L1, L2, -1);
  const lado = (c: V) => Math.sign((b.m[0] - h[0]) * (c[1] - h[1]) - (b.m[1] - h[1]) * (c[0] - h[0]));
  const original = lado(b.c);
  const c = lado(a) === original ? a : z;
  return { ...b, h, c };
}
export function alargar(p: PoseC): PoseC {
  const ya = largas.get(p);
  if (ya) return ya;
  const pierna = (x: [V, V, V, V]): [V, V, V, V] => {
    const rod = ext(x[0], x[1], K_PIERNA);
    const tob: V = [rod[0] + (x[2][0] - x[1][0]) * K_PIERNA, rod[1] + (x[2][1] - x[1][1]) * K_PIERNA];
    return [x[0], rod, tob, [tob[0] + x[3][0] - x[2][0], tob[1] + x[3][1] - x[2][1]]];
  };
  // el cuello se alarga hacia arriba del tronco: cuello, cabeza y hombros suben
  const dN = dist(p.N, p.W) || 1, u: V = [((p.N[0] - p.W[0]) / dN) * CUELLO, ((p.N[1] - p.W[1]) / dN) * CUELLO];
  const sube = (v: V): V => [v[0] + u[0], v[1] + u[1]];
  const pL = pierna(p.pL), pD = pierna(p.pD);
  // los pies siguen donde estaban: el más bajo de antes y el de ahora a la misma altura
  const bajo = (x: [V, V, V, V]) => Math.max(x[2][1], x[3][1]);
  const dy = Math.max(bajo(p.pL), bajo(p.pD)) - Math.max(bajo(pL), bajo(pD));
  const m = (v: V): V => [v[0], v[1] + dy];
  const mp = (x: [V, V, V, V]): [V, V, V, V] => [m(x[0]), m(x[1]), m(x[2]), m(x[3])];
  const mb = (b: BrazoC): BrazoC => ({ ...b, h: m(b.h), c: m(b.c), m: m(b.m) });
  const r: PoseC = {
    ...p,
    C: m(p.C), W: m(p.W), N: m(sube(p.N)), cab: m(sube(p.cab)),
    bL: mb(brazoLargo(p.bL, sube(p.bL.h))), bD: mb(brazoLargo(p.bD, sube(p.bD.h))),
    pL: mp(pL), pD: mp(pD),
  };
  largas.set(p, r);
  return r;
}

export function pintarPoseC(g: CanvasRenderingContext2D, p0: PoseC, m: Marcas): void {
  const p = alargar(p0);
  const C = Pq(p.C), W = Pq(p.W), N = Pq(p.N);
  const brazoL = () => brazoCassius(g, Pq(p.bL.h), Pq(p.bL.c), Pq(p.bL.m), false, p.bL.tipo, gr(p.bL.ang ?? 0));
  const brazoD = () => brazoCassius(g, Pq(p.bD.h), Pq(p.bD.c), Pq(p.bD.m), true, p.bD.tipo, gr(p.bD.ang ?? 0), p.bD.palma);
  const piernaL = () => piernaCassius(g, Pq(p.pL[0]), Pq(p.pL[1]), Pq(p.pL[2]), Pq(p.pL[3]), false);
  const piernaD = () => piernaCassius(g, Pq(p.pD[0]), Pq(p.pD[1]), Pq(p.pD[2]), Pq(p.pD[3]), true);
  if (!p.bLDelante) brazoL();
  if (p.pDDetras) { piernaD(); piernaL(); } else { piernaL(); piernaD(); }
  entrepierna(g, C, Pq(p.pL[1]), Pq(p.pD[1]));
  torsoCassius(g, N, W, C);
  if (p.bDBajoPoncho) brazoD();
  // la ballesta enfundada en la cadera de atrás, colgando hacia el suelo, cuando no la lleva en la mano
  if (!p.ballesta && !p.sinFunda) {
    const eje = Math.atan2(C[1] - N[1], C[0] - N[0]), atras: V = [Math.cos(eje + Math.PI / 2), Math.sin(eje + Math.PI / 2)];
    const f: V = [C[0] + atras[0] * 3.2, C[1] + atras[1] * 3.2];
    fundaCassius(g, f, eje + 0.12);
  }
  ponchoCassius(g, N, C, { frente: p.poncho.frente, vuelo: p.poncho.vuelo, lado: p.poncho.lado, rodillas: [Pq(p.pL[1]), Pq(p.pD[1])] });
  // el cuello de este dibujo, para el muelle de la tela (el retraso del poncho al moverse el cuerpo)
  marcas.cuello = N;
  let cabezaPuesta = false;
  const cabeza = () => {
    if (cabezaPuesta) return;
    cabezaPuesta = true;
    m.cig = cabezaCassius(g, Pq(p.cab), gr(p.inc), p.cara, p.ala ?? 0, p.alza ?? 0, p.pelo ?? [0, 0]);
    const d: V = [Math.cos(gr(p.inc)), Math.sin(gr(p.inc))];
    m.boca = [Pq(p.cab)[0] + d[0] * 5.6 - d[1] * 3, Pq(p.cab)[1] + d[1] * 5.6 + d[0] * 3];
  };
  // con la cabeza antes y el brazo lejano por delante (cubrirse), los dos brazos pasan por delante de la cara
  if (p.cabezaAntes && p.bLDelante) cabeza();
  if (p.bLDelante) brazoL();
  if (p.cabezaAntes) cabeza();
  if (!p.bDBajoPoncho) { brazoD(); if (!p.sinPoncho) ponchoSobreHombro(g, Pq(p.bD.h), Pq(p.bD.c)); }
  if (p.ballesta) {
    const b = p.ballesta;
    m.virote = ballesta(g, Pq(p.bD.m), gr(b.ang), b.tensa, b.brillo ?? 0, b.abajo ?? [0, 1], b.virote ?? b.tensa > 0.5);
  }
  if (!p.cabezaAntes) cabeza();
  if (p.sombreroMano !== undefined) sombreroCassius(g, Pq(p.bD.m), gr(p.sombreroMano));
}

export function conceptoC(p: PoseC): Concepto {
  const m: Marcas = { cig: [0, 0], virote: [0, 0], boca: [0, 0] };
  return { nombre: p.nombre, texto: p.texto, cuerpo: (g) => pintarPoseC(g, p, m), fondo: p.fondo && ((g) => p.fondo!(g, m)), efectos: p.efectos && ((g) => p.efectos!(g, m)) };
}

/* Mezcla de dos poses: los puntos y los ángulos se interpolan; lo que no se puede mezclar (la cara, el tipo de mano,
   el orden) lo da la pose más cercana. */
const mv = (a: V, b: V, k: number): V => lerp(a, b, k);
const mn = (a: number, b: number, k: number) => a + (b - a) * k;
const mo = (a: V | undefined, b: V | undefined, k: number): V => lerp(a ?? [0, 0], b ?? [0, 0], k);
function mb(a: BrazoC, b: BrazoC, k: number): BrazoC {
  return { h: mv(a.h, b.h, k), c: mv(a.c, b.c, k), m: mv(a.m, b.m, k), tipo: k < 0.5 ? a.tipo : b.tipo, ang: mn(a.ang ?? 0, b.ang ?? 0, k) };
}
const mp = (a: [V, V, V, V], b: [V, V, V, V], k: number): [V, V, V, V] => [mv(a[0], b[0], k), mv(a[1], b[1], k), mv(a[2], b[2], k), mv(a[3], b[3], k)];
export function mezclaC(a: PoseC, b: PoseC, k: number, nombre = `${a.nombre} → ${b.nombre}`): PoseC {
  const cerca = k < 0.5 ? a : b;
  const ba = a.ballesta, bb = b.ballesta;
  return {
    nombre, texto: "",
    C: mv(a.C, b.C, k), W: mv(a.W, b.W, k), N: mv(a.N, b.N, k),
    cab: mv(a.cab, b.cab, k), inc: mn(a.inc, b.inc, k), ala: mn(a.ala ?? 0, b.ala ?? 0, k), alza: mn(a.alza ?? 0, b.alza ?? 0, k), pelo: mo(a.pelo, b.pelo, k), cara: cerca.cara,
    bL: mb(a.bL, b.bL, k), bD: mb(a.bD, b.bD, k), pL: mp(a.pL, b.pL, k), pD: mp(a.pD, b.pD, k),
    poncho: { frente: mn(a.poncho.frente, b.poncho.frente, k), vuelo: mo(a.poncho.vuelo, b.poncho.vuelo, k), lado: mo(a.poncho.lado, b.poncho.lado, k) },
    ballesta: ba && bb ? { ang: mn(ba.ang, bb.ang, k), tensa: k < 0.5 ? ba.tensa : bb.tensa, brillo: k < 0.5 ? ba.brillo : bb.brillo, virote: k < 0.5 ? ba.virote : bb.virote, abajo: k < 0.5 ? ba.abajo : bb.abajo } : cerca.ballesta,
    cabezaAntes: cerca.cabezaAntes, sombreroMano: cerca.sombreroMano, bDBajoPoncho: cerca.bDBajoPoncho, bLDelante: cerca.bLDelante, pDDetras: cerca.pDDetras, sinPoncho: cerca.sinPoncho,
    efectos: undefined,
  };
}

/* ---------- Las cuatro poses clave ---------- */

export const DESENFUNDA: PoseC = {
  nombre: "1. Desenfunda",
  texto: "La saca de la funda de un tirón y la trae por delante de la cadera, todavía apuntando al suelo: el codo atrás, el hombro encogido, un poco encorvado sobre el arma. La barbilla alta hacia el rival, la sonrisa enorme y la otra mano suelta atrás. Silueta alta y estrecha, con el codo como pico.",
  C: [0, -27], W: [0, -35], N: [1, -46],
  cab: [3, -52], inc: -6, ala: 0.05, cara: { boca: "sonrisa", cigarro: 14 },
  bL: { h: [-1, -44], c: [-6, -37], m: [-9, -31], tipo: "abierta" },
  bD: { h: [-1, -43], c: [-7, -37], m: [4, -33], tipo: "agarre", ang: 55 },
  pL: [[2, -27], [6, -14], [7, -2], [12, -1]], pD: [[-2, -27], [-3, -14], [-5, -2], [0, -1]],
  poncho: { frente: 0.6, vuelo: [-2, 0], lado: [-2, 1] },
  ballesta: { ang: 55, tensa: 1, abajo: [-1, 0] },
  efectos: (g, m) => humoCigarro(g, m.cig),
};

/* La postura de tiro: la carga sin brillo ni sudor (de aquí sale y aquí vuelve cada disparo) */
export const POSTURA: PoseC = {
  nombre: "Postura",
  texto: "La postura de tiro: de perfil, el brazo estirado y la ballesta en línea con él, la otra mano en la cadera.",
  C: [-1, -27], W: [-2, -35], N: [-2, -46],
  cab: [0, -52], inc: -4, cara: { boca: "sonrisa", cigarro: 8 },
  bL: { h: [-3, -44], c: [-9, -38], m: [-5, -32], tipo: "puno" },
  bD: { h: [-1, -44], c: [8, -44], m: [17, -44], tipo: "agarre", ang: 0 },
  pL: [[1, -27], [6, -14], [10, -2], [15, -1]], pD: [[-3, -27], [-7, -14], [-10, -2], [-5, -1]],
  poncho: { frente: 0.1, lado: [1, -4] },
  ballesta: { ang: 0, tensa: 1 },
  efectos: (g, m) => humoCigarro(g, m.cig),
};

export const CARGA: PoseC = {
  ...POSTURA,
  nombre: "2. Carga",
  texto: "De perfil, el brazo estirado del todo y la ballesta en línea con él, recta hacia el rival; la otra mano en la cadera. Erguido y un poco echado atrás, las piernas abiertas de lado. El brazo alzado levanta el costado del poncho. Todo quieto menos la punta del virote, que brilla, y una gota de sudor que lo delata. Silueta en «T» tumbada.",
  cara: { boca: "dientes", cigarro: 8, sudor: 1 },
  ballesta: { ang: 0, tensa: 1, brillo: 2 },
  efectos: (g, m) => { brilloCarga(g, m.virote, 2); humoCigarro(g, m.cig); },
};

export const DISPARO: PoseC = {
  nombre: "3. Disparo",
  texto: "El retroceso le puede: la ballesta salta hacia arriba, el cuerpo se va hacia atrás en diagonal, el pie de delante resbala con la punta levantada y el de atrás aguanta doblado. El sombrero se le levanta, la boca se abre y el poncho se le va hacia delante. El otro brazo, atrás de contrapeso. Silueta en diagonal hacia atrás, la contraria a la de un golpe.",
  C: [-4, -25], W: [-7, -33], N: [-10, -44],
  cab: [-11, -51], inc: -18, ala: -0.35, alza: 3, pelo: [3, -1], cara: { boca: "abierta", cigarro: -30 },
  bL: { h: [-11, -41], c: [-18, -44], m: [-25, -41], tipo: "abierta" },
  bD: { h: [-8, -41], c: [0, -43], m: [8, -51], tipo: "agarre", ang: -40 },
  pL: [[-2, -25], [5, -15], [13, -4], [17, -7]], pD: [[-6, -25], [-13, -14], [-11, -2], [-6, -1]],
  poncho: { frente: 0.2, vuelo: [8, -1], lado: [3, -3] },
  ballesta: { ang: -40, tensa: 0 },
  cabezaAntes: true,
  efectos: (g) => {
    rayas(g, [[q(30, -48), q(54, -48)], [q(34, -45), q(50, -45)], [q(36, -51), q(48, -51)]]);
    polvo(g, q(17, 0), 1, 3);
    polvo(g, q(-11, 0), -1, 2);
  },
};

export const PRESUME: PoseC = {
  nombre: "4. Presume",
  texto: "Se recompone como si nada: alza la ballesta inclinada por delante de la cara y le echa encima una bocanada de su cigarro, para que parezca que humea como un revólver (una ballesta no echa humo: es puro postureo). Echado atrás sobre la pierna de atrás, la de delante cruzada con la punta en el suelo, la otra mano en la cadera. Silueta compacta y vertical.",
  C: [-2, -27], W: [-3, -35], N: [-3, -46],
  cab: [-1, -52], inc: 4, ala: -0.1, cara: { boca: "sopla", cigarro: 50 },
  bL: { h: [-4, -44], c: [-10, -38], m: [-6, -32], tipo: "puno" },
  bD: { h: [-2, -44], c: [4, -36], m: [10, -40], tipo: "agarre", ang: -50 },
  pL: [[0, -27], [-1, -14], [4, -2], [8, -2]], pD: [[-4, -27], [-6, -14], [-7, -2], [-2, -1]],
  poncho: { frente: 0.5, vuelo: [-1, 0], lado: [1, -2] },
  ballesta: { ang: -50, tensa: 1, virote: false, abajo: [1, 0] },
  cabezaAntes: true,
  efectos: (g, m) => bocanadaSobre(g, m.boca, m.virote, 1),
};

/* La bocanada sale de los labios y envuelve la punta de la ballesta (k de 0 a 1: cuánto ha llegado) */
export function bocanadaSobre(g: CanvasRenderingContext2D, boca: V, punta: V, k: number): void {
  const n = Math.max(1, Math.round(k * 4));
  for (let i = 0; i <= n; i++) {
    const p = lerp(boca, punta, (i / 4) * Math.min(1, k * 1.1));
    g.save(); g.globalAlpha = 0.45 + i * 0.08; disco(g, p[0], p[1] - i * 0.5, i < 2 ? 1 : 2, "#d9d2ca"); g.restore();
  }
}

export const CLAVES_CASSIUS: PoseC[] = [DESENFUNDA, CARGA, DISPARO, PRESUME];
export const CONCEPTOS_CASSIUS: Concepto[] = CLAVES_CASSIUS.map(conceptoC);

/* ---------- Intermedios y temporización ----------
   Ticks a 60 por segundo. Desenfundar es el especial ↓↙← (sale de la funda a la postura); en la postura, Ligero
   mantenido carga (nivel 1 a los 30 ticks, 2 a los 70) y al soltar dispara. El disparo cargado del todo termina
   presumiendo, y eso alarga su recuperación (es castigable: no se puede contener). */

/* Anticipación de desenfundar: echa la mano atrás, a la funda, y recoge el cuerpo (la ballesta aún no se ve) */
export const ECHA_MANO: PoseC = {
  nombre: "Echa mano",
  texto: "Anticipación: la mano baja a la funda de la cadera de atrás, el codo se dispara hacia arriba y el cuerpo se recoge un poco.",
  C: [0, -26], W: [-1, -34], N: [-1, -45],
  cab: [1, -51], inc: 2, ala: 0.1, cara: { boca: "sonrisa", cigarro: 18 },
  bL: { h: [0, -43], c: [5, -37], m: [9, -32], tipo: "abierta" },
  bD: { h: [-2, -43], c: [-12, -40], m: [-8, -29], tipo: "agarre", ang: 100 },
  pL: [[2, -26], [6, -13], [7, -2], [12, -1]], pD: [[-2, -26], [-4, -13], [-5, -2], [0, -1]],
  poncho: { frente: 0.5, vuelo: [0, 0], lado: [-3, 1] },
  efectos: (g, m) => humoCigarro(g, m.cig),
};

export interface Fotograma { pose: PoseC; fase: string; efectos?: (g: CanvasRenderingContext2D, m: Marcas) => void }

const conCara = (p: PoseC, cara: CaraCassius): PoseC => ({ ...p, cara });
/* Desenfundar: t de 0 a 13 */
export function fotogramaDesenfundar(t: number): Fotograma {
  if (t <= 2) return { pose: ECHA_MANO, fase: "desenfundar", efectos: ECHA_MANO.efectos };
  if (t <= 5) return { pose: DESENFUNDA, fase: "desenfundar", efectos: DESENFUNDA.efectos };
  if (t <= 7) return { pose: mezclaC(DESENFUNDA, POSTURA, 0.55), fase: "desenfundar" };
  if (t <= 9) return { pose: mezclaC(DESENFUNDA, POSTURA, 0.88), fase: "desenfundar" };
  // asienta: la ballesta se pasa un pelo hacia arriba y vuelve
  if (t <= 11) return { pose: { ...POSTURA, bD: { ...POSTURA.bD, m: [17, -45], ang: -4 }, ballesta: { ang: -4, tensa: 1 } }, fase: "desenfundar", efectos: POSTURA.efectos };
  return { pose: POSTURA, fase: "postura", efectos: POSTURA.efectos };
}
/* Cargando: t ticks con el botón mantenido. El brillo crece por niveles; con la carga llena le tiembla el pulso
   (un píxel cada dos fotogramas) y suda. */
export const NIVEL_1 = 30, NIVEL_2 = 70;
export const nivelCarga = (t: number) => (t >= NIVEL_2 ? 2 : t >= NIVEL_1 ? 1 : 0);
export function fotogramaCarga(t: number): Fotograma {
  const nivel = nivelCarga(t);
  const tiembla = nivel === 2 && (t >> 1) & 1 ? -1 : 0;
  const pose: PoseC = {
    ...CARGA,
    cara: nivel === 2 ? CARGA.cara : { boca: "dientes", cigarro: 8 },
    bD: { ...CARGA.bD, m: [17, -44 + tiembla] },
    ballesta: { ang: 0, tensa: 1, brillo: nivel },
  };
  return { pose, fase: `carga ${nivel}`, efectos: (g, m) => { brilloCarga(g, m.virote, nivel, t); humoCigarro(g, m.cig); } };
}
/* El disparo al soltar: t desde que suelta. lleno: con la carga completa termina presumiendo. Devuelve null al acabar. */
export function fotogramaDisparo(t: number, lleno: boolean): Fotograma | null {
  // el virote sale recto hacia la mira (a la altura de la postura): estela que se aleja
  const rayasVirote = (g: CanvasRenderingContext2D) => rayas(g, [[q(24 + t * 6, -48), q(46 + t * 6, -48)], [q(28 + t * 6, -45), q(42 + t * 6, -45)]]);
  // un disparo flojo no lo echa atrás del todo: solo la mitad del retroceso
  const retro = lleno ? DISPARO : mezclaC(POSTURA, DISPARO, 0.5, "3. Disparo (flojo)");
  if (t <= 1) return { pose: mezclaC(CARGA, retro, 0.6, "Suelta"), fase: "disparo", efectos: (g) => rayasVirote(g) };
  if (t <= 5) return { pose: { ...retro, cara: DISPARO.cara, cabezaAntes: true }, fase: "disparo", efectos: (g) => { if (t <= 3) rayasVirote(g); if (lleno) { polvo(g, q(17, 0), 1, 3); polvo(g, q(-11, 0), -1, 2); } } };
  // con el cigarro apuntando arriba, el humo le cruzaría la cara: en el retroceso no se dibuja
  if (t <= 8) return { pose: mezclaC(retro, lleno ? PRESUME : POSTURA, 0.4), fase: "recupera", efectos: () => {} };
  if (!lleno) {
    if (t <= 11) return { pose: mezclaC(retro, POSTURA, 0.8), fase: "recupera" };
    if (t <= 13) return { pose: POSTURA, fase: "recupera", efectos: POSTURA.efectos };
    return null;
  }
  if (t <= 11) return { pose: mezclaC(retro, PRESUME, 0.8), fase: "presume" };
  if (t <= 40) {
    // la bocanada sale y llega a la punta; luego respira satisfecho (la ballesta sube un píxel)
    const k = Math.min(1, (t - 12) / 14), b = t > 30 ? 1 : 0;
    const pose = conCara({ ...PRESUME, bD: { ...PRESUME.bD, m: [10, -40 - b] } }, { boca: t < 28 ? "sopla" : "sonrisa", cigarro: t < 28 ? 50 : 10 });
    return { pose, fase: "presume", efectos: (g, m) => { if (t < 34) bocanadaSobre(g, m.boca, m.virote, k); else humoCigarro(g, m.cig); } };
  }
  if (t <= 43) return { pose: mezclaC(PRESUME, POSTURA, 0.45), fase: "recupera" };
  if (t <= 46) return { pose: mezclaC(PRESUME, POSTURA, 0.85), fase: "recupera" };
  return null;
}

/* La demostración entera, para revisar: desenfunda, espera, carga hasta el final, dispara y presume; después un
   disparo flojo sin cargar. */
export function demostracion(): Fotograma[] {
  const fs: Fotograma[] = [];
  for (let t = 0; t <= 13; t++) fs.push(fotogramaDesenfundar(t));
  for (let t = 0; t < 12; t++) fs.push({ pose: POSTURA, fase: "postura", efectos: POSTURA.efectos });
  for (let t = 0; t <= 80; t++) fs.push(fotogramaCarga(t));
  for (let t = 0; ; t++) { const f = fotogramaDisparo(t, true); if (!f) break; fs.push(f); }
  for (let t = 0; t < 16; t++) fs.push({ pose: POSTURA, fase: "postura", efectos: POSTURA.efectos });
  for (let t = 0; t < 6; t++) fs.push(fotogramaCarga(t));
  for (let t = 0; ; t++) { const f = fotogramaDisparo(t, false); if (!f) break; fs.push(f); }
  for (let t = 0; t < 20; t++) fs.push({ pose: POSTURA, fase: "postura", efectos: POSTURA.efectos });
  return fs;
}
export function conceptoDeFotograma(f: Fotograma): Concepto {
  const m: Marcas = { cig: [0, 0], virote: [0, 0], boca: [0, 0] };
  // el humo del cigarro no se corta entre dibujos: si el fotograma no dice otra cosa, sigue saliendo
  const ef = f.efectos ?? ((g: CanvasRenderingContext2D, mm: Marcas) => humoCigarro(g, mm.cig));
  // el fondo (detrás del cuerpo): las estelas de los golpes (arte/cassius-efectos.ts)
  return { nombre: f.pose.nombre, texto: f.fase, cuerpo: (g) => pintarPoseC(g, f.pose, m), fondo: f.pose.fondo && ((g) => f.pose.fondo!(g, m)), efectos: (g) => ef(g, m) };
}
