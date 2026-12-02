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

/* ---------- Golpes de suelo ----------
   Fotogramas (golpeT) de cada dibujo alineados con las cajas del golpe (datos/personajes/torvrena.ts): la pose de
   impacto se ve mientras la caja está activa. En perfil el brazo izquierdo (lejano) hace de contrapeso detrás. */
type Clave = [number, Pose];
function enSecuencia(claves: Clave[], t: number): Pose {
  let p = claves[0][1];
  for (const [d, x] of claves) if (t >= d) p = x;
  return p;
}
const COLETAS_ATRAS: [number, number, number, number, number][] = [[6, -52, 170, -2, 17], [8, -50, 162, -2, 16]];

/* Ligero: tajo corto y seco desde el hombro, sin mover los pies apenas */
const LIGERO_AMAGO: Pose = con(GUARDIA, {
  nombre: "Ligero: amago", texto: "Despega la hachuela del hombro de un tirón: el codo baja y adelanta, la hoja se queda arriba.",
  C: [0, -24], W: [1, -33], N: [2, -45], cab: [1, -48], cara: { ojos: "atentos" },
  bD: { h: [-9, -42], c: [-14, -35], m: [-12, -47], tipo: "agarre", ang: -150 },
  hacha: { ang: -150, detras: true },
  bL: { h: [10, -43], c: [15, -36], m: [11, -30] },
});
const LIGERO_TAJO: Pose = {
  nombre: "Ligero: tajo", texto: "Tajo corto de muñeca: el hombro entra delante, el pecho se pone de perfil y la hoja cae hacia delante a la altura del pecho; el otro brazo atrás.",
  C: [2, -23], W: [5, -32], N: [9, -43], vista: "perfil", cab: [12, -46], inc: 0.15, cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [6, -42], c: [-2, -37], m: [-8, -33] },
  bD: { h: [8, -40], c: [16, -38], m: [24, -36], tipo: "agarre", ang: -25 },
  hacha: { ang: -25 },
  pL: { cad: [5, -23], rod: [12, -13], tob: [15, -3], punta: [21, -1] },
  pD: { cad: [-1, -22], rod: [-4, -12], tob: [-9, -3], punta: [-3, -1] },
  coletas: COLETAS_ATRAS, cola: [-3, -21, 175, 3, 10],
  fondo: (g) => arco(g, q(8, -40), 15, 23, -95, 5),
};
const LIGERO_VUELTA: Pose = con(LIGERO_AMAGO, { nombre: "Ligero: vuelta", texto: "La hachuela vuelve al hombro con el mismo camino corto.", bD: { h: [-10, -42], c: [-14, -33], m: [-12, -45], tipo: "agarre", ang: -130 }, hacha: { ang: -130, detras: true } });
const LIGERO: Clave[] = [[0, LIGERO_AMAGO], [3, LIGERO_TAJO], [8, LIGERO_VUELTA], [12, GUARDIA]];

/* Medio: barrido horizontal desde atrás, con la cadera */
const MEDIO_CARGA: Pose = {
  nombre: "Medio: carga", texto: "Se lleva la hachuela atrás y abajo, junto a la cadera, girando el tronco; la mano libre apunta al rival.",
  C: [-2, -23], W: [-3, -32], N: [-4, -44], vista: "tres", cab: [-4, -47], inc: 0, vcab: "perfil", cara: { ojos: "atentos" },
  bL: { h: [6, -42], c: [13, -41], m: [20, -43], tipo: "abierta" },
  bD: { h: [-11, -41], c: [-15, -32], m: [-17, -25], tipo: "agarre", ang: 170 },
  hacha: { ang: 170 },
  pL: { cad: [2, -23], rod: [9, -13], tob: [12, -3], punta: [18, -1] },
  pD: { cad: [-6, -23], rod: [-9, -12], tob: [-11, -3], punta: [-5, -1] },
  coletas: [[-9, -57, 110, -3, 16], [-6, -55, 100, -3, 15]], cola: [-7, -22, 150, 6, 14],
};
const MEDIO_BARRIDO: Pose = {
  nombre: "Medio: barrido", texto: "Puente: la cadera arranca hacia el rival y la hachuela pasa pegada al costado, rezagada, con su borrón.",
  C: [1, -22], W: [4, -31], N: [8, -42], vista: "perfil", cab: [11, -45], inc: 0.15, cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [6, -41], c: [10, -34], m: [16, -32] },
  bD: { h: [6, -39], c: [3, -30], m: [7, -24], tipo: "agarre", ang: -150 },
  hacha: { ang: -150 },
  pL: { cad: [6, -22], rod: [14, -13], tob: [18, -3], punta: [24, -1] },
  pD: { cad: [0, -21], rod: [-5, -12], tob: [-11, -4], punta: [-6, -1] },
  coletas: COLETAS_ATRAS, cola: [-4, -21, 178, 2, 9],
  fondo: (g) => fantasmas(g, [[q(-14, -26), 170, 0.25]]),
};
const MEDIO_TAJO: Pose = {
  nombre: "Medio: tajo", texto: "Barre a la altura del pecho con el brazo estirado y la hoja de cara al rival; zancada larga, el otro brazo atrás de contrapeso.",
  C: [4, -21], W: [10, -29], N: [16, -39], vista: "perfil", cab: [19, -42], inc: 0.3, cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [12, -40], c: [4, -36], m: [-5, -33] },
  bD: { h: [14, -37], c: [22, -35], m: [31, -34], tipo: "agarre", ang: -75 },
  hacha: { ang: -75 },
  pL: { cad: [7, -21], rod: [17, -13], tob: [22, -3], punta: [28, -1] },
  pD: { cad: [1, -20], rod: [-8, -12], tob: [-17, -5], punta: [-12, -1] },
  coletas: [[15, -52, 176, -2, 18], [17, -50, 168, -2, 17]], cola: [-1, -21, 182, -1, 8],
  falda: { vuelo: [-5, -2] },
  fondo: (g) => arco(g, q(14, -37), 19, 28, -175, -25),
  efectos: (g) => polvo(g, q(28, 0), 1, 3),
};
const MEDIO_INERCIA: Pose = con(MEDIO_TAJO, {
  nombre: "Medio: inercia", texto: "La hoja sigue de largo por delante y baja; el cuerpo aguanta la zancada.",
  bD: { h: [14, -37], c: [22, -31], m: [29, -24], tipo: "agarre", ang: 35 }, hacha: { ang: 35 }, inc: 0.4,
  fondo: (g) => fantasmas(g, [[q(31, -34), -75, 0.22]]),
  efectos: undefined,
});
const MEDIO_VUELTA: Pose = con(GUARDIA, {
  nombre: "Medio: vuelta", texto: "Recoge la zancada y se sube la hachuela al hombro.",
  C: [0, -23], W: [1, -32], N: [1, -44], cab: [0, -47],
  bD: { h: [-9, -42], c: [-14, -33], m: [-11, -45], tipo: "agarre", ang: -128 }, hacha: { ang: -128, detras: true },
});
const MEDIO: Clave[] = [[0, MEDIO_CARGA], [5, MEDIO_BARRIDO], [7, MEDIO_TAJO], [11, MEDIO_INERCIA], [16, MEDIO_VUELTA], [21, GUARDIA]];

/* Se incorpora de cuclillas a la guardia (los golpes agachados terminan de pie) */
const INCORPORA: Pose = con(GUARDIA, {
  nombre: "Se incorpora", texto: "Sube de cuclillas a la guardia empujando con las piernas.",
  C: [-1, -20], W: [0, -29], N: [0, -41], cab: [-1, -44],
  bL: { h: [9, -39], c: [14, -31], m: [10, -25] },
  bD: { h: [-9, -38], c: [-13, -28], m: [-11, -39], tipo: "agarre", ang: -122 }, hacha: { ang: -122, detras: true },
  pL: { cad: [3, -20], rod: [9, -12], tob: [8, -3], punta: [14, -1] },
  pD: { cad: [-5, -20], rod: [-8, -10], tob: [-8, -3], punta: [-2, -1] },
  coletas: [[-6, -54, 102, -3, 16], [-3, -52, 94, -3, 15]], cola: [-6, -19, 155, 6, 14],
});

/* Ligero abajo: patada baja desde cuclillas */
const LA_RECOGE: Pose = con(AGACHADA, {
  nombre: "Ligero abajo: recoge", texto: "En cuclillas, recoge la rodilla de delante para patear.",
  pD: { cad: [-4, -15], rod: [5, -14], tob: [5, -6], punta: [10, -4] },
});
const LA_PATADA: Pose = con(AGACHADA, {
  nombre: "Ligero abajo: patada", texto: "Patada baja y seca con el talón a los tobillos del rival, echada atrás para alargarla; la mano libre se apoya en el suelo.",
  C: [-3, -15], W: [-3, -24], N: [-3, -36], cab: [-3, -39], inc: -0.1, cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [6, -34], c: [8, -24], m: [6, -15], tipo: "abierta" },
  bD: { h: [-12, -33], c: [-16, -23], m: [-14, -34], tipo: "agarre", ang: -125 },
  pD: { cad: [-2, -15], rod: [8, -12], tob: [20, -9], punta: [25, -10] },
  pL: { cad: [2, -15], rod: [6, -6], tob: [0, -3], punta: [6, -1] },
  efectos: (g) => rayas(g, [[q(4, -11), q(12, -10)]]),
});
const LIGERO_ABAJO: Clave[] = [[0, LA_RECOGE], [3, LA_PATADA], [8, LA_RECOGE], [11, INCORPORA]];

/* Medio abajo: hachazo barriendo a ras de suelo */
const MA_CARGA: Pose = con(AGACHADA, {
  nombre: "Medio abajo: carga", texto: "Agachada, lleva la hachuela atrás a ras de suelo; la mano libre adelante, en la rodilla.",
  bD: { h: [-6, -33], c: [-12, -26], m: [-18, -19], tipo: "agarre", ang: 175 }, hacha: { ang: 175 },
  cara: { ojos: "atentos" },
});
const MA_BARRE: Pose = {
  nombre: "Medio abajo: barrido", texto: "Se lanza agachada hacia delante y barre los tobillos con la hachuela a ras de suelo, el filo abajo; el otro brazo atrás.",
  C: [3, -14], W: [8, -22], N: [14, -32], vista: "perfil", cab: [17, -35], inc: 0.35, cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [10, -32], c: [3, -27], m: [-4, -24] },
  bD: { h: [12, -30], c: [20, -22], m: [28, -15], tipo: "agarre", ang: 10 }, hacha: { ang: 10 },
  pL: { cad: [6, -14], rod: [15, -9], tob: [16, -3], punta: [22, -1] },
  pD: { cad: [0, -13], rod: [-7, -5], tob: [-15, -3], punta: [-10, -1] },
  coletas: [[13, -45, 176, -2, 16], [15, -43, 168, -2, 15]], cola: [-1, -13, 180, 0, 8],
  fondo: (g) => arco(g, q(12, -30), 14, 22, 150, 45),
  efectos: (g) => polvo(g, q(34, 0), 1, 3),
};
const MA_RECOGE: Pose = con(MA_BARRE, { nombre: "Medio abajo: recoge", texto: "Recoge la hachuela pegada al suelo.", bD: { h: [12, -30], c: [16, -21], m: [20, -15], tipo: "agarre", ang: 60 }, hacha: { ang: 60 }, fondo: undefined, efectos: undefined });
const MEDIO_ABAJO: Clave[] = [[0, MA_CARGA], [6, MA_BARRE], [12, MA_RECOGE], [17, AGACHADA], [20, INCORPORA]];

/* Fuerte abajo: hachazo al suelo a dos manos, cargable */
const FA_ALZA: Pose = {
  nombre: "Fuerte abajo: alza", texto: "Agachada, alza la hachuela por encima de la cabeza con las dos manos; la espalda arqueada. Es la pose que aguanta al cargar.",
  C: [-2, -17], W: [-3, -26], N: [-4, -38], vista: "frente", cab: [-3, -41], inc: 0.1, vcab: "perfil", cara: { ojos: "furia", boca: "dientes", brasa: true },
  bL: { h: [5, -37], c: [9, -50], m: [-2, -62] },
  bD: { h: [-11, -36], c: [-15, -50], m: [-4, -63], tipo: "agarre", ang: -150 }, hacha: { ang: -150 },
  pL: { cad: [2, -17], rod: [11, -11], tob: [11, -3], punta: [17, -1] },
  pD: { cad: [-6, -17], rod: [-12, -9], tob: [-12, -3], punta: [-6, -1] },
  coletas: [[-11, -51, 115, -3, 15], [-7, -49, 105, -3, 14]], cola: [-7, -15, 150, 7, 14],
  orden: { bL: "delante" },
  efectos: (g) => humo(g, q(5, -49)),
};
const FA_GOLPE: Pose = {
  nombre: "Fuerte abajo: golpe", texto: "Descarga a dos manos contra el suelo, por delante: el tronco se dobla sobre el golpe, la hoja revienta el suelo y salta polvo.",
  C: [2, -16], W: [8, -24], N: [15, -33], vista: "perfil", cab: [19, -35], inc: 0.6, cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [12, -33], c: [18, -24], m: [24, -18] },
  bD: { h: [14, -31], c: [20, -22], m: [26, -16], tipo: "agarre", ang: 75 }, hacha: { ang: 75 },
  pL: { cad: [5, -16], rod: [14, -11], tob: [16, -3], punta: [22, -1] },
  pD: { cad: [-1, -15], rod: [-8, -7], tob: [-15, -3], punta: [-10, -1] },
  coletas: [[17, -44, 120, -3, 16], [19, -42, 110, -3, 15]], cola: [-1, -15, 165, 4, 12],
  fondo: (g) => arco(g, q(13, -32), 16, 25, -100, 70),
  efectos: (g) => { polvo(g, q(28, 0), -1, 3); polvo(g, q(38, 0), 1, 4); },
};
const FA_SACA: Pose = con(FA_GOLPE, {
  nombre: "Fuerte abajo: saca", texto: "Saca la hoja del suelo tirando con las dos manos, el peso atrás.",
  C: [0, -17], W: [5, -26], N: [10, -36], cab: [13, -39], inc: 0.3,
  bL: { h: [8, -35], c: [14, -27], m: [20, -21] }, bD: { h: [9, -33], c: [15, -25], m: [21, -19], tipo: "agarre", ang: 55 }, hacha: { ang: 55 },
  fondo: undefined, efectos: (g) => polvo(g, q(34, 0), 1, 2),
});
const FUERTE_ABAJO: Clave[] = [[0, AGACHADA], [3, FA_ALZA], [14, FA_GOLPE], [24, FA_SACA], [34, MA_CARGA], [37, AGACHADA], [40, INCORPORA]];

/* Antiaéreo: tajo hacia arriba a dos manos desde abajo, cargable */
const AA_CARGA: Pose = con(AGACHADA, {
  nombre: "Antiaéreo: carga", texto: "Agachada, baja la hachuela entre las piernas agarrándola con las dos manos, mirando arriba. Aguanta aquí al cargar.",
  inc: -0.3, cara: { ojos: "furia", boca: "dientes", brasa: true },
  bL: { h: [10, -34], c: [11, -26], m: [6, -18] },
  bD: { h: [-6, -33], c: [-2, -24], m: [4, -17], tipo: "agarre", ang: 120 }, hacha: { ang: 120 },
  orden: { bL: "delante" },
});
const AA_TAJO: Pose = {
  nombre: "Antiaéreo: tajo", texto: "Se estira de golpe hacia arriba con las dos manos sobre la cabeza y la hoja barre el aire por encima; se pone de puntillas y la falda sube.",
  C: [0, -28], W: [0, -37], N: [0, -49], vista: "frente", cab: [-1, -52], inc: -0.2, vcab: "tres", cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [8, -48], c: [13, -61], m: [4, -75] },
  bD: { h: [-8, -48], c: [-13, -61], m: [-1, -76], tipo: "agarre", ang: -80 }, hacha: { ang: -80 },
  pL: { cad: [4, -28], rod: [5, -16], tob: [5, -5], punta: [9, -2] },
  pD: { cad: [-4, -28], rod: [-5, -16], tob: [-6, -5], punta: [-3, -2] },
  coletas: [[-6, -63, 100, 3, 16], [5, -63, 80, -3, 16]], cola: [-5, -26, 140, 6, 14],
  falda: { vuelo: [0, 2] },
  orden: { bL: "delante" },
  fondo: (g) => arco(g, q(0, -48), 18, 28, 120, 280),
};
const AA_BAJA: Pose = con(AA_TAJO, {
  nombre: "Antiaéreo: baja", texto: "Baja de puntillas con la hachuela todavía arriba, a la espalda.",
  C: [0, -24], W: [0, -33], N: [0, -45], cab: [-1, -48], inc: 0,
  bL: { h: [8, -44], c: [11, -54], m: [5, -61] }, bD: { h: [-8, -44], c: [-12, -54], m: [-6, -61], tipo: "agarre", ang: -140 }, hacha: { ang: -140 },
  pL: GUARDIA.pL, pD: GUARDIA.pD, fondo: undefined,
});
const ANTIAEREO: Clave[] = [[0, AGACHADA], [3, AA_CARGA], [12, AA_TAJO], [22, AA_BAJA], [34, LIGERO_VUELTA], [38, GUARDIA]];

/* Golpe en carrera: embestida con el hombro y la hachuela por delante */
const CARRERA_ENVISTE: Pose = {
  nombre: "Carrera: embestida", texto: "Sin frenar, mete el hombro y la hachuela de plano por delante y embiste con todo el peso, volcada y con los pies arrastrando.",
  C: [3, -20], W: [9, -28], N: [16, -38], vista: "perfil", cab: [19, -41], inc: 0.4, cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [12, -39], c: [18, -32], m: [22, -36] },
  bD: { h: [14, -36], c: [19, -29], m: [24, -26], tipo: "agarre", ang: -50 }, hacha: { ang: -50 },
  pL: { cad: [6, -20], rod: [15, -12], tob: [20, -3], punta: [26, -1] },
  pD: { cad: [0, -19], rod: [-8, -11], tob: [-16, -4], punta: [-11, -1] },
  coletas: [[15, -51, 178, -2, 18], [17, -49, 170, -2, 17]], cola: [-1, -20, 185, -2, 6],
  falda: { vuelo: [-6, -2] },
  efectos: (g) => { polvo(g, q(-14, 0), -1, 4); rayas(g, [[q(-30, -36), q(-18, -36)], [q(-32, -26), q(-20, -26)]]); },
};
const CARRERA_ARRANQUE: Pose = con(CARRERA_ENVISTE, { nombre: "Carrera: arranque", texto: "Baja el hombro para embestir.", inc: 0.2, bD: { h: [14, -36], c: [10, -29], m: [16, -30], tipo: "agarre", ang: -60 }, hacha: { ang: -60 }, efectos: undefined });
const CARRERA_FRENA: Pose = con(CARRERA_ENVISTE, {
  nombre: "Carrera: frena", texto: "Se clava echándose atrás para parar el empujón.",
  C: [1, -21], W: [3, -30], N: [5, -42], cab: [7, -45], inc: 0.05,
  bL: { h: [3, -41], c: [9, -36], m: [13, -40], tipo: "abierta" }, bD: { h: [4, -39], c: [0, -31], m: [1, -44], tipo: "agarre", ang: -130 }, hacha: { ang: -130, detras: true },
  efectos: (g) => polvo(g, q(26, 0), 1, 3),
});
const CARRERA: Clave[] = [[0, CARRERA_ARRANQUE], [5, CARRERA_ENVISTE], [16, CARRERA_FRENA], [26, MEDIO_VUELTA], [31, GUARDIA]];

const GOLPES_SUELO: Partial<Record<IdGolpe, Clave[]>> = {
  ligero: LIGERO, medio: MEDIO, ligero_abajo: LIGERO_ABAJO, medio_abajo: MEDIO_ABAJO,
  fuerte_abajo: FUERTE_ABAJO, antiaereo: ANTIAEREO, carrera: CARRERA,
};

/* ---------- Qué dibujo toca ---------- */

export interface Dibujo { c: Concepto; giro?: number }
const D = (p: Pose, giro?: number): Dibujo => ({ c: concepto(p), giro });

export function dibujoRepertorio(l: Luchador, _golpe: Golpe | null): Dibujo | null {
  const U = 100, vy = l.vy / U;
  if (l.estado === "ataque" && l.golpe) {
    const claves = GOLPES[l.golpe];
    return claves ? D(enSecuencia(claves, l.golpeT)) : null;
  }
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
/* Golpes ya dibujados en el estilo nuevo, con sus claves (fotograma de inicio y pose) */
const GOLPES: Partial<Record<IdGolpe, Clave[]>> = { ...GOLPES_SUELO };
export const CLAVES_GOLPES = GOLPES;
export { GUARDIA, con, mover, arco, fantasmas, rayas, humo, bocanada, usarPaleta };
export type { IdGolpe };
