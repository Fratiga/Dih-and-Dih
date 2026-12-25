/* Brawl: la estocada a fondo de Laia (el Fuerte), su animación de referencia (docs/brawl/laia-animacion.md, §2).
   Cada pose es un cuerpo entero descrito por sus puntos, como en Torvrena y Cassius. Coordenadas en píxeles desde los
   pies, mirando a la derecha. D: brazo y pierna cercanos a la cámara; L: lejanos. Su arma es la daga, empuñada al revés
   como un ladrón; el estoque va envainado en la cadera y solo lo saca para la estocada a fondo (24-dic-2026, el usuario:
   «es más un ladrón que un espadachín»). Medidas: cadera a 26 px del suelo, cuello a 46, cabeza a 52; muslo 13,5 y pierna 13; brazo y antebrazo 9.
   Orden de capas: arma y brazo lejanos, abrigo (espalda y faldones), piernas, torso, vaina, borde delantero del abrigo,
   cuello de piel, melena, cabeza, arma y brazo cercanos. */
import { polvo, q, rayas } from "./torvrena-fuerte.ts";
import type { Concepto, V } from "./torvrena-fuerte.ts";
import { lerp } from "./torvrena-fuerte.ts";
import { ik } from "./pixel.ts";
import { abrigoDelante, abrigoLaia, brazoLaia, cabezaLaia, cuelloPiel, daga, estoque, melenaLaia, piernaLaia, torsoLaia, vainaLaia } from "./laia-piezas.ts";
import type { CaraLaia, ManoLaia } from "./laia-piezas.ts";

const gr = (x: number) => (x * Math.PI) / 180;

/* ---------- La pose ---------- */

export type ArmaL = "estoque" | "daga" | "daga_reves";
export interface BrazoL { h: V; c: V; m: V; tipo: ManoLaia; ang?: number; arma?: ArmaL }   // ang: hacia dónde apunta su arma (grados; la daga al revés apunta al lado contrario)
export interface PoseL {
  nombre: string; texto: string;
  C: V; W: V; N: V; cab: V; inc: number;                  // inc en grados (+ mira abajo)
  cara: CaraLaia;
  bL: BrazoL; bD: BrazoL;
  pL: [V, V, V, V]; pD: [V, V, V, V];                     // cadera, rodilla, tobillo, punta
  abrigo?: V;                                             // vuelo de los faldones
  melena?: V;                                             // vuelo de la melena
  vaina?: "llena" | "vacia";                              // la vaina del estoque en la cadera (llena: el estoque dentro)
  efectos?: (g: CanvasRenderingContext2D, m: MarcasL) => void;
  fondo?: (g: CanvasRenderingContext2D, m: MarcasL) => void;
}
export type MarcasL = { punta: V; puntaL: V };

const Pq = (p: V): V => q(p[0], p[1]);

export function pintarPoseL(g: CanvasRenderingContext2D, p: PoseL, m: MarcasL): void {
  const C = Pq(p.C), W = Pq(p.W), N = Pq(p.N), cab = Pq(p.cab), inc = gr(p.inc);
  const arma = (b: BrazoL): V | null => {
    if (b.ang === undefined || !b.arma) return null;
    return b.arma === "estoque" ? estoque(g, Pq(b.m), gr(b.ang)) : daga(g, Pq(b.m), gr(b.ang), b.arma === "daga_reves");
  };
  // el arma y el brazo lejanos, por detrás del cuerpo
  m.puntaL = arma(p.bL) ?? m.puntaL;
  brazoLaia(g, Pq(p.bL.h), Pq(p.bL.c), Pq(p.bL.m), false, p.bL.tipo);
  abrigoLaia(g, N, W, C, p.abrigo ?? [0, 0]);
  // la melena, suelta, cae sobre la espalda del abrigo y por detrás del torso: por encima del torso tapaba el pecho (se
  // leía de perfil) y por detrás del abrigo no se veía (parecía pelo corto)
  // (no más larga que hasta el suelo: en las poses bajas se metía por él)
  melenaLaia(g, cab, inc, Math.max(10, Math.min(32, q(0, 0)[1] - cab[1] - 6)), p.melena ?? [0, 0]);
  piernaLaia(g, Pq(p.pL[0]), Pq(p.pL[1]), Pq(p.pL[2]), Pq(p.pL[3]), false);
  piernaLaia(g, Pq(p.pD[0]), Pq(p.pD[1]), Pq(p.pD[2]), Pq(p.pD[3]), true);
  torsoLaia(g, N, W, C);
  // la vaina cuelga de la cadera hacia atrás y abajo, según la inclinación del cuerpo (fija, salía como un palo en las
  // poses tumbadas, agachadas o en el aire)
  if (p.vaina) {
    const eje = Math.atan2(C[1] - W[1], C[0] - W[0]);
    vainaLaia(g, Pq([p.C[0] + 2, p.C[1] - 1]), p.vaina === "llena", eje + gr(58));
  }
  abrigoDelante(g, N, W, C, p.abrigo ?? [0, 0]);
  cuelloPiel(g, N, inc);
  cabezaLaia(g, cab, inc, p.cara);
  m.punta = arma(p.bD) ?? m.punta;
  brazoLaia(g, Pq(p.bD.h), Pq(p.bD.c), Pq(p.bD.m), true, p.bD.tipo);
}

export function conceptoL(p: PoseL): Concepto {
  const m: MarcasL = { punta: [0, 0], puntaL: [0, 0] };
  return { nombre: p.nombre, texto: p.texto, cuerpo: (g) => pintarPoseL(g, p, m), fondo: p.fondo && ((g) => p.fondo!(g, m)), efectos: p.efectos && ((g) => p.efectos!(g, m)) };
}

/* Mezcla de dos poses: puntos y ángulos se interpolan; lo que no se mezcla (la cara, la mano) lo da la más cercana */
const mv = (a: V, b: V, k: number): V => lerp(a, b, k);
const mn = (a: number, b: number, k: number) => a + (b - a) * k;
const mb = (a: BrazoL, b: BrazoL, k: number): BrazoL => ({ h: mv(a.h, b.h, k), c: mv(a.c, b.c, k), m: mv(a.m, b.m, k), tipo: k < 0.5 ? a.tipo : b.tipo, arma: (k < 0.5 ? a : b).arma, ang: a.ang !== undefined && b.ang !== undefined ? mn(a.ang, b.ang, k) : (k < 0.5 ? a : b).ang });
const mp = (a: [V, V, V, V], b: [V, V, V, V], k: number): [V, V, V, V] => [mv(a[0], b[0], k), mv(a[1], b[1], k), mv(a[2], b[2], k), mv(a[3], b[3], k)];
export function mezclaL(a: PoseL, b: PoseL, k: number, nombre = `${a.nombre} → ${b.nombre}`): PoseL {
  const c = k < 0.5 ? a : b;
  return {
    ...c, nombre, efectos: undefined, fondo: undefined,
    C: mv(a.C, b.C, k), W: mv(a.W, b.W, k), N: mv(a.N, b.N, k), cab: mv(a.cab, b.cab, k), inc: mn(a.inc, b.inc, k),
    bL: mb(a.bL, b.bL, k), bD: mb(a.bD, b.bD, k), pL: mp(a.pL, b.pL, k), pD: mp(a.pD, b.pD, k),
    abrigo: mv(a.abrigo ?? [0, 0], b.abrigo ?? [0, 0], k), melena: mv(a.melena ?? [0, 0], b.melena ?? [0, 0], k),
  };
}

/* Una pierna con la rodilla resuelta (cinemática inversa), doblada hacia delante (adelante 1) o hacia atrás (-1) */
export function pz(cad: V, tob: V, punta: V, adelante = 1): [V, V, V, V] {
  const a = ik(cad, tob, 13.5, 13, 1), b = ik(cad, tob, 13.5, 13, -1);
  const rod = (a[0] - b[0]) * adelante >= 0 ? a : b;
  return [cad, [Math.round(rod[0] * 2) / 2, Math.round(rod[1] * 2) / 2], tob, punta];
}

/* ---------- Las cuatro poses clave ---------- */

/* 1. Recoge: compacta. Agazapado y de perfil, el peso en la pierna de atrás: echa mano a la empuñadura del estoque, en
   la cadera, y tiene la daga delante, empuñada al revés, de guardia. Lo mira de reojo bajo el flequillo. */
export const RECOGE: PoseL = {
  nombre: "1. Recoge",
  texto: "Agazapado, el peso en la pierna de atrás: echa mano a la empuñadura del estoque en la cadera y guarda con la daga delante, empuñada al revés. Silueta compacta, el muelle cargado.",
  C: [-4, -23], W: [-3, -32], N: [-1, -43], cab: [1, -49], inc: 8,
  cara: { ojo: "entorna" },
  bD: { h: [0, -41], c: [-2, -33], m: [1, -25], tipo: "agarre" },
  // la daga al revés, con la hoja hacia abajo por delante del pecho (a lo largo del antebrazo la tapaba el cuerpo)
  bL: { h: [-2, -42], c: [5, -38], m: [11, -41], tipo: "agarre", ang: -90, arma: "daga_reves" },
  pD: pz([-3, -23], [9, -1], [15, 0]), pL: pz([-5, -23], [-13, -1], [-8, 0], -1),
  vaina: "llena", abrigo: [0, 1], melena: [1, 0],
};

/* 2. Impulso: diagonal hacia delante. La pierna de atrás lo dispara y, al salir, desenvaina: el estoque sale de la
   cadera hacia delante; la daga se va atrás con el brazo libre. */
export const IMPULSO: PoseL = {
  nombre: "2. Impulso",
  texto: "La pierna de atrás lo dispara y desenvaina al salir: el estoque sale de la cadera hacia delante y la daga se va atrás con el brazo libre. Silueta en diagonal.",
  C: [2, -25], W: [5, -33], N: [9, -43], cab: [12, -49], inc: 12,
  cara: { ojo: "abierto" },
  bD: { h: [10, -41], c: [15, -35], m: [21, -35], tipo: "agarre", ang: -6, arma: "estoque" },
  bL: { h: [6, -42], c: [0, -45], m: [-7, -47], tipo: "agarre", ang: -90, arma: "daga_reves" },
  pD: pz([3, -25], [14, -12], [19, -11]), pL: pz([1, -25], [-14, -2], [-10, 0], -1),
  vaina: "vacia", abrigo: [-6, -3], melena: [-12, -9],
  efectos: (g) => polvo(g, q(-12, 0), -1, 3),
};

/* 3. A fondo: larga y baja. La pierna de delante doblada sobre el pie, la de atrás estirada del todo; el tronco se vuelca
   detrás de la punta y el brazo del estoque queda en línea con ella. El brazo libre, con la daga, estirado atrás y
   arriba de contrapeso. Los faldones y la melena se van atrás. */
export const A_FONDO: PoseL = {
  nombre: "3. A fondo",
  texto: "A fondo: la pierna de delante doblada sobre el pie y la de atrás estirada; el tronco y el brazo en línea con la punta del estoque, el brazo de la daga estirado atrás de contrapeso. Silueta larga y baja, del pie de atrás a la punta.",
  C: [1, -19], W: [5, -27], N: [10, -37], cab: [13, -43], inc: 10,
  cara: { ojo: "abierto", boca: "dientes" },
  bD: { h: [12, -36], c: [21, -37], m: [30, -38], tipo: "agarre", ang: -2, arma: "estoque" },
  bL: { h: [8, -37], c: [0, -41], m: [-7, -46], tipo: "agarre", ang: -90, arma: "daga_reves" },
  pD: pz([3, -19], [20, -1], [26, 0]), pL: pz([-1, -19], [-22, -1], [-18, 0], -1),
  vaina: "vacia", abrigo: [-9, -5], melena: [-19, -15],
  efectos: (g, m) => {
    // la estela de la estocada, por encima y por debajo de la hoja (sin taparla ni tapar la mano), y un destello
    const p = m.punta;
    rayas(g, [[[p[0] - 18, p[1] - 3], [p[0] - 4, p[1] - 3]], [[p[0] - 16, p[1] + 3], [p[0] - 5, p[1] + 3]]]);
    g.fillStyle = "#fff6e0"; g.fillRect(Math.round(p[0]), Math.round(p[1]) - 2, 1, 5); g.fillRect(Math.round(p[0]) - 2, Math.round(p[1]), 5, 1);
  },
  fondo: (g) => polvo(g, q(-20, 0), -1, 4),
};

/* 4. Vuelve: erguida. Recoge la pierna de delante y sacude el estoque hacia abajo antes de envainarlo; la daga ya vuelve
   a estar delante, de guardia. Los faldones y la melena se le vienen hacia delante por la inercia. */
export const VUELVE: PoseL = {
  nombre: "4. Vuelve",
  texto: "Recoge la pierna de delante y sacude el estoque hacia abajo antes de envainarlo; la daga vuelve a estar delante, de guardia. Los faldones y la melena se le vienen hacia delante. Silueta erguida.",
  C: [-1, -26], W: [0, -35], N: [1, -46], cab: [3, -52], inc: 2,
  cara: { ojo: "entorna" },
  bD: { h: [2, -44], c: [7, -38], m: [10, -34], tipo: "agarre", ang: 32, arma: "estoque" },
  bL: { h: [-1, -44], c: [5, -40], m: [11, -43], tipo: "agarre", ang: -90, arma: "daga_reves" },
  pD: pz([0, -26], [8, -1], [13, 0]), pL: pz([-2, -26], [-9, -1], [-4, 0], -1),
  vaina: "vacia", abrigo: [3, 1], melena: [4, 1],
  // la sacudida: dos rayitas cortas junto a la punta, en el sentido del golpe
  efectos: (g, m) => rayas(g, [[[m.punta[0] - 1, m.punta[1] - 7], [m.punta[0] + 2, m.punta[1] - 3]], [[m.punta[0] + 3, m.punta[1] - 8], [m.punta[0] + 5, m.punta[1] - 5]]]),
};

export const CLAVES_LAIA: PoseL[] = [RECOGE, IMPULSO, A_FONDO, VUELVE];
export const CONCEPTOS_LAIA: Concepto[] = CLAVES_LAIA.map(conceptoL);
