/* Brawl: el repertorio de Torvrena en el estilo nuevo (docs/brawl/torvrena-animacion.md), más allá del fuerte, el
   arpón de caza, el reposo y el desplazamiento (arte/torvrena-fuerte.ts). Cada dibujo es una pose de cuerpo entero
   descrita con sus puntos (cadera C, cintura W, cuello N, brazos, piernas, cabeza, hachuela...) y dibujada con las
   mismas piezas que el fuerte, que es la animación de referencia. Coordenadas en píxeles desde los pies, mirando a la
   derecha. Brazo izquierdo (L): el libre, lejano a la cámara. Brazo derecho (D): el de la hachuela, cercano. */
import type { Golpe, IdGolpe, Luchador } from "../sim/tipos.ts";
import {
  arco, arponEnMano, bocanada, brazo, cabeza, colaGata, coleta, falda, fantasmas, hachuelaEnMano, humo, muslosFalda,
  pierna, piernaIK, polvo, q, rayas, sum, torso, usarPaleta,
} from "./torvrena-fuerte.ts";
import type { Cara, Concepto, Muslo, TipoMano, V, Vista, VistaCabeza } from "./torvrena-fuerte.ts";

/* ---------- La pose ---------- */

export interface Brazo { h: V; c: V; m: V; tipo?: TipoMano; ang?: number; cerca?: boolean }
export interface Pierna { cad: V; rod?: V; tob: V; punta?: V }
export interface Pose {
  nombre: string;
  texto: string;
  C: V; W: V; N: V; vista: Vista;
  cab: V; inc?: number; vcab?: VistaCabeza; cara?: Cara;
  bL: Brazo; bD: Brazo;
  /* hachuela: ángulo en grados; por defecto en la mano derecha. detras: se dibuja antes que el cuerpo (al hombro) */
  hacha?: { ang: number; m?: V; largo?: number; detras?: boolean } | false;
  pL: Pierna; pD: Pierna;
  falda?: { vuelo?: V; caida?: V; largo?: number; norm?: boolean };   // norm: muslos normalizados (piernas cruzadas)
  cola?: [number, number, number, number, number];
  coletas?: [number, number, number, number, number][];
  arpon?: { ang: number; mano?: "L" | "D"; m?: V };
  /* orden: el brazo izquierdo por delante del cuerpo (pecho hacia la cámara) o detrás (por defecto); el derecho
     detrás del torso (por defecto delante); la cabeza encima de los brazos */
  orden?: { bL?: "detras" | "delante"; bD?: "detras" | "delante"; cabezaEncima?: boolean };
  fondo?: (g: CanvasRenderingContext2D) => void;
  efectos?: (g: CanvasRenderingContext2D) => void;
  dx?: number;
}
const Pq = (p: V): V => q(p[0], p[1]);
const rad = (gr: number) => (gr * Math.PI) / 180;

function dibujarPierna(g: CanvasRenderingContext2D, p: Pierna, cerca: boolean): Muslo {
  const cad = Pq(p.cad), tob = Pq(p.tob), punta = p.punta ? Pq(p.punta) : sum(tob, [6, 2]);
  if (p.rod) { pierna(g, cad, Pq(p.rod), tob, punta, cerca); return { cad, rod: Pq(p.rod) }; }
  return { cad, rod: piernaIK(g, cad, tob, punta, cerca) };
}
function dibujarBrazo(g: CanvasRenderingContext2D, b: Brazo, cerca: boolean): void {
  brazo(g, Pq(b.h), Pq(b.c), Pq(b.m), b.cerca ?? cerca, b.tipo ?? "puno", b.ang !== undefined ? rad(b.ang) : undefined);
}
function dibujarHacha(g: CanvasRenderingContext2D, p: Pose): void {
  if (p.hacha === false) return;
  const h = p.hacha ?? { ang: p.bD.ang ?? -120 };
  hachuelaEnMano(g, Pq(h.m ?? p.bD.m), rad(h.ang), h.largo ?? 15);
}
function dibujarArpon(g: CanvasRenderingContext2D, p: Pose, mano: "L" | "D"): void {
  if (!p.arpon || (p.arpon.mano ?? "L") !== mano) return;
  arponEnMano(g, Pq(p.arpon.m ?? (mano === "L" ? p.bL.m : p.bD.m)), p.arpon.ang);
}

export function pintarPose(g: CanvasRenderingContext2D, p: Pose): void {
  const o = p.orden ?? {};
  const hachaDetras = p.hacha && p.hacha.detras;
  if (hachaDetras) dibujarHacha(g, p);
  if (o.bL !== "delante") { dibujarBrazo(g, p.bL, false); dibujarArpon(g, p, "L"); }
  if (o.bD === "detras") { if (!hachaDetras) dibujarHacha(g, p); dibujarBrazo(g, p.bD, true); dibujarArpon(g, p, "D"); }
  for (const [x, y, a, c, l] of p.coletas ?? [[-8, -58, 105, -3, 16], [-5, -56, 96, -3, 15]]) coleta(g, q(x, y), a, c, l);
  { const [x, y, a, c1, c2] = p.cola ?? [-6, -22, 150, 6, 15]; colaGata(g, q(x, y), a, c1, c2); }
  const mL = dibujarPierna(g, p.pL, false), mD = dibujarPierna(g, p.pD, true);
  const f = p.falda ?? {};
  // la falda se apoya en los muslos de verdad (la rodilla nunca la atraviesa); los normalizados solo si se piden,
  // para piernas que se cruzan al dar un paso
  falda(g, p.vista, Pq(p.W), Pq(p.C), f.norm === true ? muslosFalda(mL, mD) : [mL, mD], { vuelo: f.vuelo, caida: f.caida, largo: f.largo });
  torso(g, p.vista, Pq(p.N), Pq(p.W), Pq(p.C));
  const cab = () => cabeza(g, Pq(p.cab), p.inc ?? 0, p.vcab ?? (p.vista === "perfil" ? "perfil" : p.vista === "espalda" || p.vista === "tresEspalda" ? "perfil" : "tres"), p.cara ?? { ojos: "entornados" }, Pq(p.N));
  if (!o.cabezaEncima) cab();
  if (o.bL === "delante") { dibujarBrazo(g, p.bL, true); dibujarArpon(g, p, "L"); }
  if (o.bD !== "detras") { if (!hachaDetras) dibujarHacha(g, p); dibujarBrazo(g, p.bD, true); dibujarArpon(g, p, "D"); }
  if (o.cabezaEncima) cab();
}
export function concepto(p: Pose): Concepto {
  return { nombre: p.nombre, texto: p.texto, cuerpo: (g) => pintarPose(g, p), fondo: p.fondo, efectos: p.efectos, dx: p.dx };
}

/* Poses a partir de otra: cambia solo lo que se da */
const con = (b: Pose, c: Partial<Pose>): Pose => ({ ...b, ...c });
/* Mover una pose entera (para subirla o bajarla en el aire sin redibujarla) */
function mover(p: Pose, dx: number, dy: number): Pose {
  const m = (v: V): V => [v[0] + dx, v[1] + dy];
  const mb = (b: Brazo): Brazo => ({ ...b, h: m(b.h), c: m(b.c), m: m(b.m) });
  const mp = (x: Pierna): Pierna => ({ cad: m(x.cad), rod: x.rod && m(x.rod), tob: m(x.tob), punta: x.punta && m(x.punta) });
  return {
    ...p, C: m(p.C), W: m(p.W), N: m(p.N), cab: m(p.cab), bL: mb(p.bL), bD: mb(p.bD), pL: mp(p.pL), pD: mp(p.pD),
    hacha: p.hacha ? { ...p.hacha, m: p.hacha.m && m(p.hacha.m) } : p.hacha,
    cola: p.cola && [p.cola[0] + dx, p.cola[1] + dy, p.cola[2], p.cola[3], p.cola[4]],
    coletas: p.coletas?.map(([x, y, a, c, l]) => [x + dx, y + dy, a, c, l] as [number, number, number, number, number]),
  };
}

/* ---------- La guardia (la pose base: el reposo de arte/torvrena-fuerte.ts) ---------- */

const GUARDIA: Pose = {
  nombre: "Guardia", texto: "La pose base: plantada, la hachuela al hombro y la mano en la cadera.",
  C: [-1, -24], W: [-1, -33], N: [-2, -45], vista: "tres", cab: [-3, -48], inc: -0.1,
  bL: { h: [8, -43], c: [14, -35], m: [8, -29] },
  bD: { h: [-11, -42], c: [-15, -32], m: [-13, -43], tipo: "agarre", ang: -120 },
  hacha: { ang: -120, detras: true },
  pL: { cad: [3, -24], rod: [6, -12], tob: [8, -3], punta: [14, -1] },
  pD: { cad: [-5, -24], rod: [-7, -12], tob: [-8, -3], punta: [-2, -1] },
  falda: { vuelo: [1, 0], norm: false },
};

/* ---------- Agacharse, saltar, en el aire y aterrizar ---------- */

const AGACHADA: Pose = {
  nombre: "Agachada", texto: "En cuclillas, pesada, con las rodillas abiertas, la hachuela al hombro y la mano libre apoyada en la rodilla.",
  C: [-1, -15], W: [1, -24], N: [2, -36], vista: "tres", cab: [2, -39], inc: 0, cara: { ojos: "atentos" },
  bL: { h: [11, -34], c: [15, -26], m: [12, -19] },
  bD: { h: [-7, -33], c: [-11, -23], m: [-9, -34], tipo: "agarre", ang: -125 },
  hacha: { ang: -125, detras: true },
  pL: { cad: [3, -15], rod: [12, -12], tob: [9, -3], punta: [15, -1] },
  pD: { cad: [-5, -15], rod: [-9, -8], tob: [-8, -3], punta: [-2, -1] },
  coletas: [[-4, -49, 100, -3, 15], [-1, -47, 92, -3, 14]], cola: [-6, -13, 165, 6, 12],
  falda: { vuelo: [0, 1] },
};
const IMPULSO: Pose = {
  ...AGACHADA, nombre: "Impulso", texto: "Se encoge para saltar: el peso cae en las piernas, el tronco se inclina, la mano libre baja para impulsar y las coletas se quedan arriba un instante.",
  C: [-1, -17], W: [1, -26], N: [3, -37], cab: [3, -40], inc: 0.08,
  bL: { h: [12, -35], c: [14, -27], m: [18, -22], tipo: "abierta" },
  bD: { h: [-6, -34], c: [-10, -24], m: [-8, -35], tipo: "agarre", ang: -125 },
  coletas: [[-3, -50, 82, -3, 15], [0, -48, 75, -3, 14]],
  pL: { cad: [3, -17], rod: [11, -11], tob: [8, -3], punta: [14, -1] },
  pD: { cad: [-5, -17], rod: [-7, -9], tob: [-8, -3], punta: [-2, -1] },
};
const SUBE: Pose = {
  nombre: "Sube", texto: "Sale despedida hacia arriba, estirada: las piernas cuelgan con las puntas abajo, la falda se queda atrás tirando hacia abajo, el brazo libre sube y las coletas cuelgan.",
  C: [0, -29], W: [0, -38], N: [0, -50], vista: "tres", cab: [-1, -53], inc: -0.12, cara: { ojos: "atentos" },
  bL: { h: [10, -48], c: [16, -54], m: [17, -62] },
  bD: { h: [-9, -47], c: [-13, -37], m: [-11, -48], tipo: "agarre", ang: -118 },
  hacha: { ang: -118, detras: true },
  pL: { cad: [3, -29], rod: [6, -18], tob: [5, -9], punta: [8, -4] },
  pD: { cad: [-4, -29], rod: [-5, -18], tob: [-7, -9], punta: [-5, -4] },
  coletas: [[-6, -63, 98, 2, 16], [-3, -61, 90, 2, 15]], cola: [-5, -27, 120, 5, 12],
  falda: { vuelo: [0, 2] },
};
const CUMBRE: Pose = {
  nombre: "Cumbre", texto: "En lo alto, recogida: rodillas arriba, la falda flota un instante, el brazo libre abierto para equilibrarse y las coletas sueltas en el aire.",
  C: [-1, -30], W: [-1, -39], N: [-1, -51], vista: "tres", cab: [-2, -54], inc: -0.05, cara: { ojos: "atentos" },
  bL: { h: [9, -49], c: [16, -46], m: [22, -47], tipo: "abierta" },
  bD: { h: [-10, -48], c: [-14, -38], m: [-12, -49], tipo: "agarre", ang: -122 },
  hacha: { ang: -122, detras: true },
  pL: { cad: [3, -30], rod: [11, -25], tob: [7, -17], punta: [12, -14] },
  pD: { cad: [-5, -30], rod: [2, -24], tob: [-4, -16], punta: [1, -13] },
  coletas: [[-7, -64, 130, -5, 15], [-4, -62, 120, -5, 14]], cola: [-6, -28, 170, 4, 12],
  // con las rodillas arriba la falda se apoya en los muslos de verdad: los normalizados la dejan colgando y las piernas
  // asoman por debajo como rayas blancas
  falda: { vuelo: [0, -2], norm: false },
};
const CAE: Pose = {
  nombre: "Cae", texto: "Cae con las piernas estiradas para recibir el suelo; la falda y las coletas suben con el aire y el brazo libre sube abierto.",
  C: [-1, -27], W: [-1, -36], N: [-1, -48], vista: "tres", cab: [-2, -51], inc: 0.05, cara: { ojos: "atentos" },
  bL: { h: [9, -46], c: [16, -50], m: [20, -56], tipo: "abierta" },
  bD: { h: [-10, -45], c: [-14, -35], m: [-12, -46], tipo: "agarre", ang: -124 },
  hacha: { ang: -124, detras: true },
  pL: { cad: [3, -27], rod: [7, -16], tob: [6, -6], punta: [11, -4] },
  pD: { cad: [-5, -27], rod: [-6, -16], tob: [-9, -6], punta: [-5, -3] },
  coletas: [[-7, -61, 215, 4, 15], [-4, -59, 225, 4, 14]], cola: [-6, -25, 200, -4, -8],
  falda: { vuelo: [0, -4] },
};
const ATERRIZA: Pose = {
  ...AGACHADA, nombre: "Aterriza", texto: "Llega al suelo con todo el peso: se aplasta más que al agacharse, la falda y las coletas caen de golpe y levanta polvo.",
  C: [-1, -14], W: [1, -23], N: [3, -34], cab: [3, -37], inc: 0.12, cara: { ojos: "entornados" },
  bL: { h: [12, -32], c: [17, -26], m: [21, -22], tipo: "abierta" },
  bD: { h: [-6, -31], c: [-10, -21], m: [-8, -32], tipo: "agarre", ang: -128 },
  hacha: { ang: -128, detras: true },
  pL: { cad: [3, -14], rod: [12, -11], tob: [9, -3], punta: [15, -1] },
  pD: { cad: [-5, -14], rod: [-9, -7], tob: [-9, -3], punta: [-3, -1] },
  coletas: [[-2, -47, 120, -3, 15], [1, -45, 112, -3, 14]],
  falda: { vuelo: [0, 2] },
  efectos: (g) => { polvo(g, q(14, 0), 1, 3); polvo(g, q(-10, 0), -1, 3); },
};
/* Voltereta del doble salto: recogida en bola, gira todo el dibujo */
const BOLA: Pose = {
  nombre: "Voltereta", texto: "Doble salto: se recoge en bola, con las rodillas al pecho y la hachuela pegada al hombro, y da una vuelta hacia delante.",
  C: [-1, -30], W: [1, -38], N: [3, -48], vista: "tres", cab: [5, -50], inc: 0.4, cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [12, -46], c: [17, -40], m: [14, -33] },
  bD: { h: [-6, -45], c: [-10, -36], m: [-8, -46], tipo: "agarre", ang: -130 },
  hacha: { ang: -130, detras: true },
  pL: { cad: [3, -30], rod: [13, -33], tob: [10, -23], punta: [15, -21] },
  pD: { cad: [-5, -30], rod: [5, -31], tob: [1, -22], punta: [6, -20] },
  coletas: [[-2, -60, 150, -6, 14], [1, -58, 140, -6, 13]], cola: [-6, -28, 200, 5, 10],
  falda: { norm: false },
};
const ESQUIVA_AIRE: Pose = {
  nombre: "Esquiva en el aire", texto: "Se encoge de lado para dejar pasar el golpe: el hombro libre por delante, los brazos recogidos y las piernas juntas.",
  C: [-2, -29], W: [-1, -38], N: [1, -49], vista: "tres", cab: [0, -52], inc: -0.25, cara: { ojos: "entornados", boca: "dientes" },
  bL: { h: [10, -47], c: [9, -40], m: [3, -42] },
  bD: { h: [-8, -46], c: [-12, -36], m: [-10, -47], tipo: "agarre", ang: -130 },
  hacha: { ang: -130, detras: true },
  pL: { cad: [2, -29], rod: [7, -20], tob: [2, -12], punta: [6, -9] },
  pD: { cad: [-5, -29], rod: [-1, -19], tob: [-6, -11], punta: [-2, -8] },
  coletas: [[-6, -63, 120, -4, 15], [-3, -61, 112, -4, 14]], cola: [-6, -27, 160, 6, 12],
  orden: { bL: "delante" },
};
const INDEFENSA: Pose = {
  ...CAE, nombre: "Indefensa", texto: "Sin saltos ni recursos, cae vencida: los brazos arriba, la cabeza hacia atrás, las piernas sueltas y la hachuela colgando de la mano.",
  inc: -0.35, cara: { ojos: "entornados", boca: "dientes" },
  bL: { h: [9, -46], c: [13, -55], m: [12, -64], tipo: "abierta" },
  bD: { h: [-10, -45], c: [-15, -54], m: [-13, -63], tipo: "agarre", ang: -70 },
  hacha: { ang: -70 },
  pL: { cad: [3, -27], rod: [9, -18], tob: [7, -9], punta: [11, -5] },
  pD: { cad: [-5, -27], rod: [-8, -18], tob: [-12, -10], punta: [-9, -5] },
  orden: { bD: "detras" },
};

/* ---------- Qué dibujo toca ---------- */

export interface Dibujo { c: Concepto; giro?: number }
const D = (p: Pose, giro?: number): Dibujo => ({ c: concepto(p), giro });

export function dibujoRepertorio(l: Luchador, _golpe: Golpe | null): Dibujo | null {
  const U = 100, vy = l.vy / U;
  switch (l.estado) {
    case "agachado": return D(AGACHADA);
    case "presalto": return D(IMPULSO);
    case "aterrizaje": return D(l.t < 3 ? ATERRIZA : AGACHADA);
    case "aire": {
      // doble salto: una voltereta hacia delante en los primeros 16 ticks
      if (l.saltosUsados > 0 && l.t < 16) return D(BOLA, (l.t / 16) * Math.PI * 2);
      return D(vy < -2.2 ? SUBE : vy > 2.2 ? CAE : CUMBRE);
    }
    case "esquivaAire": return D(ESQUIVA_AIRE);
    case "indefenso": return D(INDEFENSA);
    default: return null;
  }
}
/* Todos los dibujos del repertorio, para la hoja de revisión */
export const POSES_REPERTORIO: Record<string, Pose[]> = {
  "Aire y suelo": [AGACHADA, IMPULSO, SUBE, CUMBRE, CAE, BOLA, ESQUIVA_AIRE, INDEFENSA, ATERRIZA],
};
export { GUARDIA, con, mover, arco, fantasmas, rayas, humo, bocanada, usarPaleta };
export type { IdGolpe };
