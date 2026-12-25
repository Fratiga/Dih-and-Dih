/* Brawl: el repertorio de Laia (docs/brawl/laia-animacion.md). De momento, la animación de referencia entera en el juego
   (la estocada a fondo, el Fuerte, con sus intermedios) y una guardia de ladrón que respira para el resto de estados,
   con un salto y un paso sencillos. El repertorio completo, por bloques, viene después (guía de animación, §6).
   Coordenadas en píxeles desde los pies, mirando a la derecha. */
import type { Golpe, Luchador } from "../sim/tipos.ts";
import type { Concepto, V } from "./torvrena-fuerte.ts";
import { A_FONDO, IMPULSO, RECOGE, VUELVE, mezclaL, pintarPoseL, pz } from "./laia-estocada.ts";
import type { MarcasL, PoseL } from "./laia-estocada.ts";

export interface FotogramaL { pose: PoseL; fase: string; efectos?: (g: CanvasRenderingContext2D, m: MarcasL) => void }
export interface DibujoL { f: FotogramaL; giro?: number; espejo?: boolean }
const F = (pose: PoseL, efectos = pose.efectos, giro?: number, espejo = false): DibujoL => ({ f: { pose, fase: pose.nombre, efectos }, giro, espejo });

export function conceptoDeFotogramaL(f: FotogramaL): Concepto {
  const m: MarcasL = { punta: [0, 0], puntaL: [0, 0] };
  return {
    nombre: f.pose.nombre, texto: f.fase, cuerpo: (g) => pintarPoseL(g, f.pose, m),
    fondo: f.pose.fondo && ((g) => f.pose.fondo!(g, m)), efectos: f.efectos && ((g) => f.efectos!(g, m)),
  };
}

/* ---------- Herramientas ---------- */
const con = (p: PoseL, c: Partial<PoseL>): PoseL => ({ ...p, ...c });
/* El tronco de arriba (cuello, cabeza y brazos) se desplaza; la cintura, la mitad; la cadera y las piernas, nada */
function tronco(p: PoseL, dx: number, dy: number): PoseL {
  if (!dx && !dy) return p;
  const m = (v: V): V => [v[0] + dx, v[1] + dy];
  return { ...p, W: [p.W[0] + Math.round(dx / 2), p.W[1] + Math.round(dy / 2)], N: m(p.N), cab: m(p.cab), bL: { ...p.bL, h: m(p.bL.h), c: m(p.bL.c), m: m(p.bL.m) }, bD: { ...p.bD, h: m(p.bD.h), c: m(p.bD.c), m: m(p.bD.m) } };
}
const respiro = (t: number, periodo: number, amp = 1) => Math.round((0.5 - 0.5 * Math.cos(((t % periodo) / periodo) * Math.PI * 2)) * amp);
type Clave = [number, PoseL];
/* Antes de cada clave, uno o dos intermedios hacia ella (más cerca del destino: arranca rápido y llega seco) */
function enSecuencia(claves: Clave[], t: number): PoseL {
  let i = 0;
  for (let k = 0; k < claves.length; k++) if (t >= claves[k][0]) i = k;
  const [a, A] = claves[i];
  if (i + 1 < claves.length) {
    const [b, B] = claves[i + 1];
    const hueco = b - a;
    if (hueco >= 6 && t === b - 2) return mezclaL(A, B, 0.35);
    if (hueco >= 3 && t === b - 1) return mezclaL(A, B, 0.7);
  }
  return A;
}

/* ---------- Guardia, envainar, salto y paso ---------- */

/* La guardia del ladrón: agazapado y de perfil, la daga al revés delante del pecho, el estoque envainado en la cadera y
   la otra mano suelta junto a la empuñadura. Mira de reojo bajo el flequillo. */
export const GUARDIA: PoseL = {
  nombre: "Guardia",
  texto: "Agazapado, la daga al revés delante del pecho y el estoque envainado en la cadera, con la otra mano cerca de la empuñadura.",
  C: [-2, -25], W: [-1, -34], N: [0, -45], cab: [2, -51], inc: 6,
  cara: { ojo: "entorna" },
  bD: { h: [1, -43], c: [0, -35], m: [3, -29], tipo: "abierta" },
  bL: { h: [-1, -43], c: [5, -38], m: [11, -41], tipo: "agarre", ang: -90, arma: "daga_reves" },
  pD: pz([-1, -25], [9, -1], [14, 0]), pL: pz([-3, -25], [-10, -1], [-5, 0], -1),
  vaina: "llena", abrigo: [0, 1], melena: [0, 0],
};
/* Envaina: de vuelta a la guardia, mete el estoque en la vaina de la cadera, con la hoja hacia atrás y abajo */
export const ENVAINA: PoseL = {
  nombre: "Envaina",
  texto: "Mete el estoque en la vaina de la cadera, con la hoja hacia atrás y abajo, sin dejar de mirar al rival; la daga sigue delante.",
  C: [-1, -25], W: [0, -34], N: [1, -45], cab: [3, -51], inc: 4,
  cara: { ojo: "entorna" },
  bD: { h: [2, -43], c: [3, -35], m: [2, -28], tipo: "agarre", ang: 150, arma: "estoque" },
  bL: { h: [-1, -43], c: [5, -38], m: [11, -41], tipo: "agarre", ang: -90, arma: "daga_reves" },
  pD: pz([0, -25], [9, -1], [14, 0]), pL: pz([-2, -25], [-9, -1], [-4, 0], -1),
  vaina: "vacia", abrigo: [1, 1], melena: [1, 0],
};
const SALTO: PoseL = con(GUARDIA, {
  nombre: "Salto", texto: "En el aire, recogido, con las rodillas arriba y la daga delante.",
  C: [-1, -27], W: [0, -36], N: [1, -47], cab: [3, -53],
  pD: pz([0, -27], [8, -12], [12, -11]), pL: pz([-2, -27], [-4, -12], [0, -9], -1),
  abrigo: [-1, -3], melena: [-1, -3],
});
const PASO_A: PoseL = con(GUARDIA, { nombre: "Paso", pD: pz([-1, -25], [10, -1], [15, 0]), pL: pz([-3, -25], [-11, -2], [-7, 0], -1) });
const PASO_B: PoseL = con(GUARDIA, { nombre: "Paso B", C: [-2, -26], pD: pz([-1, -26], [2, -3], [7, -2]), pL: pz([-3, -26], [-3, -1], [2, 0], -1) });

/* ---------- La estocada a fondo (el Fuerte), en el juego ----------
   Tiempos del golpe (datos/personajes/laia.ts): impulso en el 8, activo del 13 al 15, total 44. Echa mano a la
   empuñadura (0-6), desenvaina al salir (7-11), a fondo y lo sostiene durante el impacto (12-19), vuelve (20-33), envaina
   (34-39) y vuelve a la guardia. */
export const FUERTE_CLAVES: Clave[] = [
  [0, mezclaL(GUARDIA, RECOGE, 0.5, "Guardia → Recoge")], [2, RECOGE], [7, IMPULSO], [12, A_FONDO], [20, mezclaL(A_FONDO, VUELVE, 0.45, "A fondo → Vuelve")],
  [25, VUELVE], [34, ENVAINA], [40, mezclaL(ENVAINA, GUARDIA, 0.6, "Envaina → Guardia")],
];
export function fotogramaFuerte(t: number): FotogramaL {
  const pose = enSecuencia(FUERTE_CLAVES, t);
  return { pose, fase: "estocada a fondo", efectos: pose.efectos };
}

/* ---------- Qué dibujo toca ---------- */
export function dibujoLaia(l: Luchador, _golpe: Golpe | null, fase: (ciclo: number) => number): DibujoL | null {
  if (l.estado === "ataque" && l.golpe === "fuerte") return { f: fotogramaFuerte(l.golpeT) };
  switch (l.estado) {
    case "caminar": case "correr": return F(Math.floor(fase(l.estado === "correr" ? 28 : 40) * 2) % 2 ? PASO_B : PASO_A);
    case "aire": case "presalto": case "esquivaAire": case "indefenso": return F(SALTO);
    default: return F(tronco(GUARDIA, 0, respiro(l.t, 90)));
  }
}
