/* Brawl: el tajo Fuerte de Darian con Desgarro, su animación de referencia (docs/brawl/darian-animacion.md, §2).
   Cada pose es un cuerpo entero descrito por sus puntos, como en Torvrena y Laia. Coordenadas en píxeles desde los
   pies, mirando a la derecha. D: el brazo que le queda (el cercano a la cámara, de carne viva, con Desgarro) y la pierna
   cercana; L: la pierna lejana. Donde estaba el otro brazo, el muñón de carne del dominio (en el hombro de delante, en
   tres cuartos de frente). Es enorme por estatura y armadura, no por músculo (está mal alimentado): cadera a 30 px del suelo, cuello a 52, cabeza a 59; muslo 15 y pierna 14,5.
   Orden de capas: capa y pelo, muñón, pierna lejana, pierna cercana, faldón, torso, almófar, cabeza, Desgarro y el brazo
   de carne. */
import { arco, lerp, polvo, q, rayas } from "./torvrena-fuerte.ts";
import type { Concepto, V } from "./torvrena-fuerte.ts";
import { ik } from "./pixel.ts";
import { almofar, brazoCarne, cabezaDarian, capaDarian, desgarro, faldonDarian, mantoDarian, munon, peloDarian, piernaDarian, torsoDarian, venasEmpunadura } from "./darian-piezas.ts";
import type { CaraDarian, ManoDarian, OpcionesDesgarro } from "./darian-piezas.ts";

const gr = (x: number) => (x * Math.PI) / 180;

/* ---------- La pose ---------- */

export interface BrazoD { h: V; c: V; m: V; tipo: ManoDarian; ang: number }   // ang: hacia dónde va Desgarro (grados)
export interface PoseD {
  nombre: string; texto: string;
  C: V; W: V; N: V; cab: V; inc: number;                  // inc en grados (+ mira abajo)
  cara: CaraDarian;
  bD: BrazoD;
  munon: { largo: number; hacia: V; ondula?: number };    // el tentáculo del muñón: cuánto se estira y hacia dónde
  pL: [V, V, V, V]; pD: [V, V, V, V];                     // cadera, rodilla, tobillo, punta
  capa?: V; faldon?: V; pelo?: V;                         // vuelos (inercia)
  espada?: OpcionesDesgarro;                              // dientes, ojo, latido
  brazoDetras?: boolean;                                  // el brazo alzado sobre la cabeza va por detrás de ella
  plata?: boolean;                                        // el pelo plateado (Injerto del Dominio y la Barrera de Demasiado Terco)
  pulso?: number;                                         // un bulto de carne que sube por el brazo hacia la espada (0 hombro, 1 mano)
  efectos?: (g: CanvasRenderingContext2D, m: MarcasD) => void;
  fondo?: (g: CanvasRenderingContext2D, m: MarcasD) => void;
}
/* Dónde quedó cada cosa en el lienzo tras pintar: la punta y el filo de Desgarro, el ojo, la mano y la punta del muñón */
export type MarcasD = { punta: V; filo: V; ojo: V; mano?: V; munon?: V };

const Pq = (p: V): V => q(p[0], p[1]);

export function pintarPoseD(g: CanvasRenderingContext2D, p: PoseD, m: MarcasD): void {
  const C = Pq(p.C), W = Pq(p.W), N = Pq(p.N), cab = Pq(p.cab), inc = gr(p.inc);
  const d1: V = [W[0] - N[0], W[1] - N[1]], l1 = Math.hypot(d1[0], d1[1]) || 1, f1: V = [-d1[1] / l1, d1[0] / l1];
  const fr: V = f1[0] < 0 ? [-f1[0], -f1[1]] : f1;   // hacia delante
  capaDarian(g, N, C, p.capa ?? [0, 0]);
  // el muñón, en el hombro de delante (por detrás del torso: asoma por el borde)
  const hombroL: V = [N[0] + fr[0] * 6.5, N[1] + fr[1] * 6.5 + 2];
  munon(g, hombroL, Pq(p.munon.hacia), p.munon.largo, p.munon.ondula ?? 0);
  { const h = Pq(p.munon.hacia), dx = h[0] - hombroL[0], dy = h[1] - hombroL[1], d = Math.hypot(dx, dy) || 1, l = 2 + Math.max(5, p.munon.largo);
    m.munon = [hombroL[0] + (dx / d) * l, hombroL[1] + (dy / d) * l]; }
  m.mano = Pq(p.bD.m);
  piernaDarian(g, Pq(p.pL[0]), Pq(p.pL[1]), Pq(p.pL[2]), Pq(p.pL[3]), false);
  piernaDarian(g, Pq(p.pD[0]), Pq(p.pD[1]), Pq(p.pD[2]), Pq(p.pD[3]), true);
  faldonDarian(g, W, C, Math.max(12, Math.min(24, q(0, 0)[1] - C[1] - 6)), p.faldon ?? [0, 0]);
  torsoDarian(g, N, W, C);
  mantoDarian(g, N, W);
  almofar(g, N, cab);
  // el pelo sale del yelmo por detrás y cae sobre la malla del hombro
  peloDarian(g, cab, inc, p.pelo ?? [0, 0], !!p.plata);
  const brazo = () => {
    const r = desgarro(g, Pq(p.bD.m), gr(p.bD.ang), p.espada ?? {});
    m.punta = r.punta; m.filo = r.filo;
    brazoCarne(g, Pq(p.bD.h), Pq(p.bD.c), Pq(p.bD.m), p.bD.tipo, p.espada?.late ?? 0, p.pulso);
    venasEmpunadura(g, Pq(p.bD.m), gr(p.bD.ang), p.espada?.late ?? 0);
  };
  if (p.brazoDetras) brazo();
  m.ojo = cabezaDarian(g, cab, inc, p.cara).ojo;
  if (!p.brazoDetras) brazo();
}

/* Un fotograma del juego: la pose y sus efectos (que pueden cambiar sin cambiar la pose, como una estela) */
export interface FotogramaD { pose: PoseD; efectos?: (g: CanvasRenderingContext2D, m: MarcasD) => void }
export function conceptoDeFotogramaD(f: FotogramaD): Concepto {
  const m: MarcasD = { punta: [0, 0], filo: [0, 0], ojo: [0, 0] }, p = f.pose, ef = f.efectos;
  return { nombre: p.nombre, texto: p.texto, cuerpo: (g) => pintarPoseD(g, p, m), fondo: p.fondo && ((g) => p.fondo!(g, m)), efectos: ef && ((g) => ef(g, m)) };
}

export function conceptoD(p: PoseD): Concepto {
  const m: MarcasD = { punta: [0, 0], filo: [0, 0], ojo: [0, 0] };
  return { nombre: p.nombre, texto: p.texto, cuerpo: (g) => pintarPoseD(g, p, m), fondo: p.fondo && ((g) => p.fondo!(g, m)), efectos: p.efectos && ((g) => p.efectos!(g, m)) };
}

/* Mezcla de dos poses: puntos y ángulos se interpolan (los ángulos por el camino corto); lo que no se mezcla (la cara,
   la mano) lo da la pose más cercana */
const mv = (a: V, b: V, k: number): V => lerp(a, b, k);
const mn = (a: number, b: number, k: number) => a + (b - a) * k;
const mAng = (a: number, b: number, k: number) => a + ((((b - a) % 360) + 540) % 360 - 180) * k;
const mp = (a: [V, V, V, V], b: [V, V, V, V], k: number): [V, V, V, V] => [mv(a[0], b[0], k), mv(a[1], b[1], k), mv(a[2], b[2], k), mv(a[3], b[3], k)];
export function mezclaD(a: PoseD, b: PoseD, k: number, nombre = `${a.nombre} → ${b.nombre}`): PoseD {
  const c = k < 0.5 ? a : b;
  return {
    ...c, nombre, efectos: undefined, fondo: undefined,
    C: mv(a.C, b.C, k), W: mv(a.W, b.W, k), N: mv(a.N, b.N, k), cab: mv(a.cab, b.cab, k), inc: mn(a.inc, b.inc, k),
    bD: { h: mv(a.bD.h, b.bD.h, k), c: mv(a.bD.c, b.bD.c, k), m: mv(a.bD.m, b.bD.m, k), tipo: c.bD.tipo, ang: mAng(a.bD.ang, b.bD.ang, k) },
    munon: { largo: mn(a.munon.largo, b.munon.largo, k), hacia: mv(a.munon.hacia, b.munon.hacia, k), ondula: mn(a.munon.ondula ?? 0, b.munon.ondula ?? 0, k) },
    pL: mp(a.pL, b.pL, k), pD: mp(a.pD, b.pD, k),
    capa: mv(a.capa ?? [0, 0], b.capa ?? [0, 0], k), faldon: mv(a.faldon ?? [0, 0], b.faldon ?? [0, 0], k), pelo: mv(a.pelo ?? [0, 0], b.pelo ?? [0, 0], k),
    espada: { dientes: c.espada?.dientes, ojo: mn(a.espada?.ojo ?? 1, b.espada?.ojo ?? 1, k), late: mn(a.espada?.late ?? 0, b.espada?.late ?? 0, k), rojo: c.espada?.rojo,
      largo: a.espada?.largo != null || b.espada?.largo != null ? mn(a.espada?.largo ?? 40, b.espada?.largo ?? 40, k) : undefined,
      mira: a.espada?.mira != null && b.espada?.mira != null ? mAng(a.espada.mira, b.espada.mira, k) : c.espada?.mira },
  };
}

/* Una pierna con la rodilla resuelta (cinemática inversa). La rodilla se dobla siempre hacia donde apunta el pie, nunca
   al revés (25-dic-2026: la pierna de atrás llevaba la rodilla forzada hacia atrás con el pie hacia delante) */
export function pz(cad: V, tob: V, punta: V): [V, V, V, V] {
  const adelante = Math.sign(punta[0] - tob[0]) || 1;
  const a = ik(cad, tob, 15, 14.5, 1), b = ik(cad, tob, 15, 14.5, -1);
  const rod = (a[0] - b[0]) * adelante >= 0 ? a : b;
  return [cad, [Math.round(rod[0] * 2) / 2, Math.round(rod[1] * 2) / 2], tob, punta];
}

/* ---------- Las cuatro poses clave ---------- */

/* 1. Preparación: alta y estrecha. Carga el peso en la pierna de atrás y alza a Desgarro por encima del hombro, con la
   hoja hacia arriba y atrás; el muñón apunta al rival. Desgarro despierta: el ojo se abre a medias. */
export const PREPARA: PoseD = {
  nombre: "1. Preparación",
  texto: "Carga el peso en la pierna de atrás y alza a Desgarro por encima del hombro, la hoja hacia arriba y atrás; el muñón de carne apunta al rival. La espada abre el ojo a medias. Silueta alta y estrecha.",
  C: [-1, -29], W: [-3, -40], N: [-5, -52], cab: [-3, -59], inc: -4,
  cara: { ojos: "entornados" },
  bD: { h: [-11, -49], c: [-16, -58], m: [-11, -66], tipo: "agarre", ang: -118 },
  brazoDetras: true,
  munon: { largo: 2, hacia: [18, -46], ondula: 0.5 },
  pD: pz([-4, -29], [-8, 0], [-2, 0]), pL: pz([2, -29], [10, -1], [16, 0]),
  capa: [0, 1], faldon: [0, 0], pelo: [0, 0],
  espada: { dientes: 3, ojo: 0.5, late: 0 },
};

/* 2. Carga: ancha y baja. Abre las piernas y se hunde; el pecho se gira hacia la cámara y Desgarro se va muy atrás y
   abajo, con el brazo estirado; los tentáculos del muñón se estiran hacia delante, de contrapeso. La espada palpita y
   abre el ojo del todo. */
export const CARGA: PoseD = {
  nombre: "2. Carga",
  texto: "Abre las piernas y se hunde, con el pecho hacia la cámara; Desgarro se va muy atrás y abajo, el brazo estirado, y los tentáculos del muñón se estiran hacia delante, de contrapeso. La espada palpita con el ojo abierto. Silueta ancha y baja.",
  C: [-2, -25], W: [-3, -36], N: [-4, -48], cab: [-2, -55], inc: 4,
  cara: { ojos: "abiertos" },
  bD: { h: [-10, -46], c: [-19, -42], m: [-26, -37], tipo: "agarre", ang: 158 },
  munon: { largo: 8, hacia: [22, -40], ondula: 2 },
  pD: pz([-6, -25], [-17, 0], [-11, 0]), pL: pz([2, -25], [15, 0], [21, 0]),
  capa: [-2, 2], faldon: [0, 1], pelo: [-1, 0],
  espada: { dientes: 3, ojo: 1, late: 1 },
};

/* 3. Impacto: diagonal larga. Se vuelca entero hacia delante y Desgarro cae en diagonal de arriba abajo; el brazo y la
   hoja en línea, la pierna de atrás estirada del todo. Los dientes muerden: una salpicadura roja en el filo. */
export const IMPACTO: PoseD = {
  nombre: "3. Impacto",
  texto: "Se vuelca entero hacia delante y Desgarro cae en diagonal de arriba abajo, el brazo y la hoja en línea; la pierna de atrás estirada del todo. Los dientes de la hoja muerden. Silueta larga, del pie de atrás a la punta.",
  C: [4, -25], W: [8, -35], N: [12, -46], cab: [15, -52], inc: 14,
  cara: { ojos: "abiertos" },
  bD: { h: [6, -43], c: [15, -40], m: [24, -36], tipo: "agarre", ang: 34 },
  munon: { largo: 3, hacia: [6, -62], ondula: 3 },
  pD: pz([1, -25], [-17, -1], [-12, 0]), pL: pz([6, -25], [18, 0], [24, 0]),
  capa: [-8, -5], faldon: [-4, -1], pelo: [-6, -2],
  espada: { dientes: 3, ojo: 1, late: 0.4 },
  efectos: (g, m) => {
    // la estela del tajo: un arco de arriba abajo por delante, por fuera de la hoja
    arco(g, q(10, -40), 32, 42, -100, 30);
    // la mordida: gotas rojas que saltan del filo
    const f = m.filo;
    for (const [dx, dy] of [[3, -3], [6, -1], [2, -6], [7, -5]] as V[]) { g.fillStyle = "#9a1c28"; g.fillRect(Math.round(f[0] + dx), Math.round(f[1] + dy), 2, 1); }
  },
  fondo: (g) => polvo(g, q(-18, 0), -1, 4),
};

/* 4. Seguimiento: doblada. El peso de Desgarro lo arrastra: la hoja sigue hasta morder el suelo delante de él y él se
   dobla encima; la espada palpita hinchada (se ha alimentado) y el muñón se agita detrás. */
export const SIGUE: PoseD = {
  nombre: "4. Seguimiento",
  texto: "El peso de Desgarro lo arrastra: la hoja sigue hasta morder el suelo delante de él y él se dobla encima; la espada palpita hinchada y el muñón se agita detrás. Silueta doblada.",
  C: [3, -27], W: [6, -37], N: [9, -48], cab: [12, -54], inc: 20,
  cara: { ojos: "entornados" },
  bD: { h: [3, -44], c: [9, -38], m: [13, -31], tipo: "agarre", ang: 62 },
  munon: { largo: 4, hacia: [0, -60], ondula: 5 },
  pD: pz([0, -27], [-11, -1], [-6, 0]), pL: pz([5, -27], [14, 0], [20, 0]),
  capa: [3, -1], faldon: [2, 0], pelo: [3, 0],
  espada: { dientes: 3, ojo: 0.7, late: 1 },
  efectos: (g, m) => {
    const p = m.punta;
    rayas(g, [[[p[0] - 6, p[1] - 2], [p[0] - 10, p[1] - 7]], [[p[0] + 3, p[1] - 2], [p[0] + 6, p[1] - 7]]]);
  },
  fondo: (g, m) => { polvo(g, [m.punta[0], q(0, 0)[1]], 1, 4); },
};

export const CLAVES_DARIAN: PoseD[] = [PREPARA, CARGA, IMPACTO, SIGUE];
export const CONCEPTOS_DARIAN: Concepto[] = CLAVES_DARIAN.map(conceptoD);
