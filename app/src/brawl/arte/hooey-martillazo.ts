/* Brawl: el martillazo Fuerte de Hooey, su animación de referencia (docs/brawl/hooey-animacion.md, §2).
   Cada pose es un cuerpo entero descrito por sus puntos, como en Torvrena y Cassius, pero el cuerpo de Hooey no tiene
   huesos: es una masa que se aplasta y se estira. La masa se describe con la base C, los hombros N (donde cuelga la
   capa), el centro de la cabeza y el medio ancho; el tronco se estira o se aplasta según la distancia de C a N, y
   adelgaza cuando se estira (la masa se conserva). Coordenadas en píxeles desde los pies, mirando a la derecha.
   Orden de capas: martillo (si va por detrás), capa, brazo lejano, pierna lejana, masa, pierna cercana, cara, cuello
   de la capa, sombrero, martillo (si va por delante), mano lejana sobre el mango y brazo cercano. */
import { q } from "./torvrena-fuerte.ts";
import { OY } from "./torvrena.ts";
import type { Concepto, V } from "./torvrena-fuerte.ts";
import { lerp, por, rayas, res, sum, uni, polvo } from "./torvrena-fuerte.ts";
import {
  brazoHooey, capaCuello, capaHooey, caraHooey, esquirlas, grietas, manoHooey, martilloHooey, masa, piernaHooey, sombreroHooey, vibra,
} from "./hooey-piezas.ts";
import type { CaraHooey, Elipse, ManoHooey } from "./hooey-piezas.ts";
import { HOO, puntosElipse } from "./hooey-piezas.ts";
import { disco, poligono } from "./pixel.ts";

const gr = (x: number) => (x * Math.PI) / 180;

/* ---------- La pose ---------- */

export interface BrazoH { h: V; c: V; m: V; tipo: ManoHooey }
export interface PoseH {
  nombre: string; texto: string;
  C: V; N: V; cab: V; inc: number;                         // inc en grados (+ mira abajo)
  ancho: number;                                            // medio ancho del tronco
  panza?: number;                                           // la barriga se adelanta (+) o se mete (-)
  onda?: number;                                            // la superficie ondula (rebote)
  cara: CaraHooey;
  bL: BrazoH; bD: BrazoH;
  pL: [V, V, V, V]; pD: [V, V, V, V];                       // cadera, rodilla, pie, punta
  capa?: V;                                                 // vuelo del bajo de la capa
  sombrero?: { ang?: number; punta?: V; alza?: number };    // inclinación extra (grados), doblez de la punta, separación
  // el martillo: en la mano D (o en la L), a dos manos salvo «una»; ang en grados (del puño a la cabeza)
  martillo?: { ang: number; cara?: number; detras?: boolean; mano?: "D" | "L"; una?: boolean; suelto?: V };
  panzaLlena?: number;                                      // tiene a alguien dentro (Tragar): la barriga se hincha y se le ve la sombra
  gordo?: number;                                           // el brazo cercano hinchado (el Pulso)
  patas?: boolean;                                          // saca las patas (solo para patear: el usuario, 25-dic-2026, lo quiere como una babosa)
  ola?: number;                                             // la base de babosa ondula al deslizarse (fase)
  aire?: boolean;                                           // en el aire: la base es el fondo redondo de una gota, no la base plana
  bLDelante?: boolean;                                      // el brazo lejano pasa por delante del cuerpo (agarrar, cubrirse)
  efectos?: (g: CanvasRenderingContext2D, m: MarcasH) => void;
  fondo?: (g: CanvasRenderingContext2D, m: MarcasH) => void;
}
export type MarcasH = { golpe: V; cabezaMartillo: V; boca: V; centro: V };

const Pq = (p: V): V => q(p[0], p[1]);

/* La base de babosa, a ras de suelo en las poses de suelo (la base de la masa a menos de 12 px del suelo) y pegada a
   la masa en el aire o colgado. y: altura de C en el lienzo */
function piso(yC: number): number {
  const y = yC - OY;   // altura en la pose (0 = el suelo)
  return y > -12 && y < -1 ? OY - 6.4 : yC + 2;
}
/* Las elipses de la masa para una pose: tronco (a lo largo de C→N), base ancha (sobre los pies) y cabeza con morro */
export function partesMasa(p: PoseH): { partes: Elipse[]; centro: V; rx: number; ry: number } {
  const C = Pq(p.C), N = Pq(p.N), cab = Pq(p.cab);
  const eje = res(N, C), largo = Math.hypot(eje[0], eje[1]), ang = Math.atan2(eje[1], eje[0]);
  // de 22 px de tronco en reposo: más largo, más estrecho; más corto, más ancho
  const k = 22 / Math.max(10, largo), ancho = p.ancho * Math.sqrt(k);
  const delante: V = uni([-eje[1], eje[0]]);   // perpendicular al eje, hacia la cara (mirando a la derecha)
  const frente: V = delante[0] < 0 ? por(delante, -1) : delante;
  const medio = sum(lerp(C, N, 0.45), por(frente, p.panza ?? 0));
  const inc = gr(p.inc);
  const partes: Elipse[] = [
    { c: medio, rx: largo / 2 + 4, ry: ancho, ang, onda: p.onda, fase: 0 },
    // la base de babosa: la parte de abajo de la masa, ancha, que baja hasta el suelo y se funde con el cuerpo (25-dic-2026:
    // un disco plano aparte, con su luz propia, se veía separado). En el aire, el fondo redondo de una gota
    p.aire ? { c: sum(C, [1, -1]), rx: ancho + 1.5, ry: 6.5, ang: 0, onda: p.onda ? p.onda * 0.5 : 0, fase: 0.7, sinLuz: true }
      : { c: [C[0] + 1, piso(C[1])], rx: ancho * 1.05 + 3, ry: 7, ang: 0, onda: p.ola !== undefined ? 1.6 : p.onda ? p.onda * 0.5 : 0, fase: p.ola ?? 0.7, sinLuz: true },
    { c: cab, rx: 10.5, ry: 8, ang: inc },
    { c: sum(cab, [Math.cos(inc) * 7 + Math.sin(inc) * 1.6, Math.sin(inc) * 7 - Math.cos(inc) * 1.6]), rx: 5.6, ry: 4.2, ang: inc },
  ];
  return { partes, centro: medio, rx: largo / 2 + 4, ry: ancho };
}

export function pintarPoseH(g: CanvasRenderingContext2D, p: PoseH, m: MarcasH): void {
  const C = Pq(p.C), N = Pq(p.N), cab = Pq(p.cab), inc = gr(p.inc);
  const { partes, centro, rx, ry } = partesMasa(p);
  m.centro = centro;
  const enL = p.martillo?.mano === "L";
  const mart = () => {
    if (!p.martillo) return;
    // suelto: el martillo en el suelo o en el aire, lejos de las manos (lanzado, caído)
    const desde = p.martillo.suelto ? Pq(p.martillo.suelto) : Pq(enL ? p.bL.m : p.bD.m);
    const r = martilloHooey(g, desde, gr(p.martillo.ang), p.martillo.cara ?? 1, p.martillo.una || p.martillo.suelto ? 1.5 : 6);
    m.cabezaMartillo = r.centro; m.golpe = r.golpe;
  };
  if (p.martillo?.detras) mart();
  capaHooey(g, N, C, ry, p.capa ?? [0, 0]);
  if (!p.bLDelante) brazoHooey(g, Pq(p.bL.h), Pq(p.bL.c), Pq(p.bL.m), false, p.bL.tipo);
  if (p.patas) piernaHooey(g, Pq(p.pL[0]), Pq(p.pL[1]), Pq(p.pL[2]), Pq(p.pL[3]), false);
  masa(g, partes, [sum(centro, [-ry * 0.3, rx * 0.25]), sum(centro, [ry * 0.2, rx * 0.45])]);
  if (p.panzaLlena) panza(g, centro, ry, p.panzaLlena);
  if (p.patas) piernaHooey(g, Pq(p.pD[0]), Pq(p.pD[1]), Pq(p.pD[2]), Pq(p.pD[3]), true);
  m.boca = caraHooey(g, cab, inc, p.cara).boca;
  // el cuello de la capa: del broche, bajo el morro, a la nuca
  const d: V = [Math.cos(inc), Math.sin(inc)], u: V = [d[1], -d[0]];
  // el cuello de la capa llega hasta donde la capa sale por el hombro de atrás (capaHooey): con el cuerpo aplastado y
  // ancho, una nuca fija quedaba dentro de la masa y el cuello se cortaba a media espalda
  const ax = uni(res(C, N)), bk: V = [-ax[1], ax[0]], L = Math.hypot(C[0] - N[0], C[1] - N[1]);
  const garganta = sum(sum(cab, por(d, 3)), por(u, -8.2)), nuca = sum(sum(N, por(bk, ry * 0.75 + 3)), por(ax, L * 0.04));
  // el hombro de delante, a la altura del pecho; con el cuerpo estirado no baja más (si no, la tira cuelga como una corbata)
  const hombro = sum(sum(N, por(bk, -ry * 0.78)), por(ax, Math.min(L * 0.32, 5)));
  capaCuello(g, garganta, nuca, hombro);
  const s = p.sombrero ?? {};
  const angS = inc + gr(s.ang ?? -8);
  const base = sum(sum(cab, por(d, -0.6)), por(u, 7.2 + (s.alza ?? 0)));
  sombreroHooey(g, base, angS, s.punta ?? [0, 0]);
  if (!p.martillo?.detras) mart();
  if (p.bLDelante) brazoHooey(g, Pq(p.bL.h), Pq(p.bL.c), Pq(p.bL.m), false, p.bL.tipo);
  // la mano lejana, que también agarra el mango, se ve sobre él (a dos manos)
  else if (p.martillo && !p.martillo.una && !p.martillo.suelto && !enL) manoHooey(g, Pq(p.bL.m), uni(res(Pq(p.bL.m), Pq(p.bL.c))), false, p.bL.tipo);
  brazoHooey(g, Pq(p.bD.h), Pq(p.bD.c), Pq(p.bD.m), true, p.bD.tipo, p.gordo ?? 1);
}

/* La barriga llena: el que se ha tragado se ve como una sombra dentro de la masa, con burbujas alrededor */
function panza(g: CanvasRenderingContext2D, c: V, ry: number, k: number): void {
  const r = Math.max(5, ry * 0.75 * k);
  poligono(g, puntosElipse({ c: sum(c, [1, 2]), rx: r, ry: r * 1.15, ang: 0.3 }, 18), HOO.slimeN);
  poligono(g, puntosElipse({ c: sum(c, [0, 1]), rx: r * 0.55, ry: r * 0.7, ang: 0.3 }, 14), "#1d4520");
  for (const [dx, dy] of [[-r * 0.8, -r * 0.6], [r * 0.7, r * 0.5], [r * 0.2, -r * 1.1]] as V[]) { disco(g, c[0] + dx, c[1] + dy, 1, HOO.slimeL); }
}

export function conceptoH(p: PoseH): Concepto {
  const m: MarcasH = { golpe: [0, 0], cabezaMartillo: [0, 0], boca: [0, 0], centro: [0, 0] };
  return { nombre: p.nombre, texto: p.texto, cuerpo: (g) => pintarPoseH(g, p, m), fondo: p.fondo && ((g) => p.fondo!(g, m)), efectos: p.efectos && ((g) => p.efectos!(g, m)) };
}

/* Mezcla de dos poses: puntos y ángulos se interpolan; lo que no se mezcla (la cara, la mano, las capas) lo da la
   pose más cercana. */
const mv = (a: V, b: V, k: number): V => lerp(a, b, k);
const mn = (a: number, b: number, k: number) => a + (b - a) * k;
/* ángulos por el camino corto (de 170 a -170 son 20 grados, no 340: si no, el martillo daba casi una vuelta) */
const mAng = (a: number, b: number, k: number) => a + ((((b - a) % 360) + 540) % 360 - 180) * k;
const mbH = (a: BrazoH, b: BrazoH, k: number): BrazoH => ({ h: mv(a.h, b.h, k), c: mv(a.c, b.c, k), m: mv(a.m, b.m, k), tipo: k < 0.5 ? a.tipo : b.tipo });
const mpH = (a: [V, V, V, V], b: [V, V, V, V], k: number): [V, V, V, V] => [mv(a[0], b[0], k), mv(a[1], b[1], k), mv(a[2], b[2], k), mv(a[3], b[3], k)];
export function mezclaH(a: PoseH, b: PoseH, k: number, nombre = `${a.nombre} → ${b.nombre}`): PoseH {
  const c = k < 0.5 ? a : b;
  return {
    ...c, nombre, efectos: undefined, fondo: undefined,
    C: mv(a.C, b.C, k), N: mv(a.N, b.N, k), cab: mv(a.cab, b.cab, k), inc: mn(a.inc, b.inc, k),
    ancho: mn(a.ancho, b.ancho, k), panza: mn(a.panza ?? 0, b.panza ?? 0, k), onda: mn(a.onda ?? 0, b.onda ?? 0, k),
    bL: mbH(a.bL, b.bL, k), bD: mbH(a.bD, b.bD, k), pL: mpH(a.pL, b.pL, k), pD: mpH(a.pD, b.pD, k),
    capa: mv(a.capa ?? [0, 0], b.capa ?? [0, 0], k),
    sombrero: { ang: mn(a.sombrero?.ang ?? -8, b.sombrero?.ang ?? -8, k), punta: mv(a.sombrero?.punta ?? [0, 0], b.sombrero?.punta ?? [0, 0], k), alza: mn(a.sombrero?.alza ?? 0, b.sombrero?.alza ?? 0, k) },
    martillo: a.martillo && b.martillo && (a.martillo.mano ?? "D") === (b.martillo.mano ?? "D") && !a.martillo.suelto === !b.martillo.suelto
      ? { ...c.martillo!, ang: mAng(a.martillo.ang, b.martillo.ang, k), suelto: a.martillo.suelto && b.martillo.suelto ? mv(a.martillo.suelto, b.martillo.suelto, k) : undefined }
      : c.martillo,
    panzaLlena: mn(a.panzaLlena ?? 0, b.panzaLlena ?? 0, k), gordo: mn(a.gordo ?? 1, b.gordo ?? 1, k),
    ola: a.ola !== undefined && b.ola !== undefined ? mn(a.ola, b.ola, k) : c.ola,
  };
}

/* La segunda mano va en el mango, unos píxeles más allá de la primera */
const enMango = (m: V, ang: number, a: number): V => [m[0] + Math.cos(gr(ang)) * a, m[1] + Math.sin(gr(ang)) * a];

/* ---------- Las cuatro poses clave ---------- */

/* 1. Preparación: baja y ancha. Se aplasta como un muelle con las piernas abiertas y agarra el mango con las dos manos;
   la cabeza del martillo arrastra por el suelo, detrás de él. */
const ANG_PREPARA = 162;
export const PREPARA: PoseH = {
  nombre: "1. Preparación",
  texto: "Se aplasta como un muelle, con la base desparramada, y agarra el mango con las dos manos; la cabeza del martillo arrastra por el suelo detrás de él, levantando polvo. Silueta baja y ancha.",
  C: [-1, -7], N: [-5, -24], cab: [-1, -28], inc: -4, ancho: 14, panza: 1.5,
  cara: { ceno: true },
  // el hombro cercano, bajo: así el cuello de la capa se ve pasar por debajo de la cabeza hasta la espalda
  bD: { h: [-3, -15], c: [-8, -13], m: [-12, -11], tipo: "agarre" },
  bL: { h: [-2, -21], c: [-9, -15], m: enMango([-12, -11], ANG_PREPARA, 6), tipo: "agarre" },
  pL: [[4, -7], [11, -6], [11, 0], [17, 0]], pD: [[-5, -7], [-11, -5], [-11, 0], [-5, 0]],
  capa: [-5, -3], sombrero: { ang: -14, punta: [-3, -2] },
  martillo: { ang: ANG_PREPARA, cara: -1, detras: true },
  fondo: (g, m) => polvo(g, sum(m.cabezaMartillo, [4, 5]), -1, 4),
};

/* 2. Carga: alta y estrecha. Se estira todo lo que da de sí, arqueado hacia atrás, con el martillo por encima de la
   cabeza y la cabeza de hierro colgando detrás de la espalda. La masa adelgaza al estirarse y la barriga se adelanta. */
const ANG_CARGA = 140;
export const CARGA: PoseH = {
  nombre: "2. Carga",
  texto: "Se estira todo lo que da de sí, arqueado hacia atrás, con el martillo por encima de la cabeza y el hierro colgando a su espalda. Los brazos suben por detrás de la cabeza y él sigue mirando al rival con el ceño fruncido; la masa adelgaza y la barriga se adelanta. Silueta alta y estrecha.",
  C: [-1, -9], N: [-4, -38], cab: [1, -44], inc: -8, ancho: 11, panza: 3,
  cara: { ceno: true },
  // las manos, arriba y atrás, apartadas del sombrero (si no, tapan la punta del cono)
  bD: { h: [-6, -36], c: [-15, -45], m: [-14, -57], tipo: "agarre" },
  bL: { h: [-9, -35], c: [-18, -44], m: enMango([-14, -57], ANG_CARGA, 6), tipo: "agarre" },
  pL: [[3, -9], [6, -5], [6, 0], [12, 0]], pD: [[-4, -9], [-6, -5], [-8, -1], [-3, 0]],
  capa: [1, 2], sombrero: { ang: 8, punta: [8, -1] },
  martillo: { ang: ANG_CARGA, cara: -1, detras: true },
};

/* 3. Impacto: larga y plana hacia delante. Se vuelca entero detrás del martillo y se aplasta contra el golpe: el tronco
   corto y ancho, la pierna de atrás estirada y la cabeza del martillo clavada en el suelo, de cara. Grita. */
const ANG_IMPACTO = 16;
export const IMPACTO: PoseH = {
  nombre: "3. Impacto",
  texto: "Se vuelca entero detrás del martillo y se aplasta contra el golpe: tronco corto y ancho, la masa estirada hacia atrás y el hierro clavado de cara en el suelo, con grietas y esquirlas. Silueta larga y plana hacia delante.",
  C: [2, -7], N: [13, -21], cab: [20, -22], inc: 18, ancho: 14, panza: 2,
  cara: {},
  bD: { h: [12, -20], c: [17, -16], m: [21, -12], tipo: "agarre" },
  bL: { h: [9, -22], c: [16, -17], m: enMango([21, -12], ANG_IMPACTO, 6), tipo: "agarre" },
  pL: [[6, -7], [13, -8], [16, 0], [22, 0]], pD: [[-2, -7], [-9, -4], [-15, -1], [-10, 0]],
  capa: [-5, -7], sombrero: { ang: 4, punta: [5, 3] },
  martillo: { ang: ANG_IMPACTO, cara: 1 },
  fondo: (g, m) => grietas(g, m.golpe, q(0, 0)[1]),
  efectos: (g, m) => {
    esquirlas(g, m.golpe);
    const p = m.golpe;
    rayas(g, [[[p[0] - 7, p[1] - 8], [p[0] - 11, p[1] - 16]], [[p[0], p[1] - 12], [p[0], p[1] - 21]], [[p[0] + 7, p[1] - 8], [p[0] + 11, p[1] - 16]]]);
  },
};

/* 4. Rebote: compacta. El golpe ha sido tan fuerte que a él también le tiembla todo: la masa ondula, el sombrero se le
   ha ido hacia delante y el martillo rebota un palmo sobre el suelo.  */
const ANG_REBOTE = 28;
export const REBOTE: PoseH = {
  nombre: "4. Rebote",
  texto: "Al golpe le sigue el temblor: la masa ondula, el sombrero se le va hacia delante y el martillo rebota un palmo sobre el suelo. Silueta compacta.",
  C: [1, -8], N: [4, -30], cab: [8, -35], inc: 4, ancho: 12, onda: 2.4,
  cara: {},
  bD: { h: [6, -26], c: [11, -22], m: [15, -16], tipo: "agarre" },
  bL: { h: [3, -27], c: [10, -21], m: enMango([15, -16], ANG_REBOTE, 6), tipo: "agarre" },
  pL: [[4, -8], [9, -4], [9, 0], [15, 0]], pD: [[-3, -8], [-4, -4], [-5, 0], [1, 0]],
  capa: [-2, 1], sombrero: { ang: 12, punta: [3, -1] },
  martillo: { ang: ANG_REBOTE, cara: 1 },
  efectos: (g, m) => {
    vibra(g, m.centro, 12);
    const p = m.golpe;
    for (const dx of [-5, 0, 5]) g.fillStyle = "#e8e0cc", g.fillRect(Math.round(p[0] + dx), Math.round(p[1] + 3), 2, 1);
  },
};

export const CLAVES_HOOEY: PoseH[] = [PREPARA, CARGA, IMPACTO, REBOTE];
export const CONCEPTOS_HOOEY: Concepto[] = CLAVES_HOOEY.map(conceptoH);
