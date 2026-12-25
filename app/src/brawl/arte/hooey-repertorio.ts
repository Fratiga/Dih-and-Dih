/* Brawl: el repertorio de Hooey Magoo (docs/brawl/hooey-animacion.md). Cada dibujo es una pose de cuerpo entero (PoseH,
   arte/hooey-martillazo.ts) en su estilo: una masa pesada que se aplasta al cargar el peso y se estira al lanzarse; con
   el martillo, lento y brutal; sin él, a puñetazos de masa; con gestos de perro en la espera.
   Coordenadas en píxeles desde los pies, mirando a la derecha. D: brazo y pierna cercanos a la cámara; L: lejanos.
   Medidas: base de la masa a 8 px del suelo, hombros a 30, centro de la cabeza a 36; muslo 5,5 y pierna 5. */
import type { Golpe, IdGolpe, Luchador } from "../sim/tipos.ts";
import { tiempoDibujo } from "../datos/ritmo.ts";
import { ik, linea, rect } from "./pixel.ts";
import { arco, polvo, q, rayas } from "./torvrena-fuerte.ts";
import type { Concepto, V } from "./torvrena-fuerte.ts";
import { CARGA, IMPACTO, PREPARA, REBOTE, mezclaH, pintarPoseH } from "./hooey-martillazo.ts";
import type { BrazoH, MarcasH, PoseH } from "./hooey-martillazo.ts";
import { HOO, esquirlas, vibra } from "./hooey-piezas.ts";

/* ---------- Herramientas ---------- */

type Pierna = [V, V, V, V];
/* Una pierna de rana con la rodilla resuelta, doblada hacia delante (adelante 1) o hacia atrás (-1) */
export function pz(cad: V, pie: V, punta: V, adelante = 1): Pierna {
  const a = ik(cad, pie, 5.6, 5.2, 1), b = ik(cad, pie, 5.6, 5.2, -1);
  const rod = (a[0] - b[0]) * adelante >= 0 ? a : b;
  return [cad, [Math.round(rod[0] * 2) / 2, Math.round(rod[1] * 2) / 2], pie, punta];
}
const con = (p: PoseH, cambios: Partial<PoseH>, nombre?: string, texto?: string): PoseH => ({ ...p, ...cambios, ...(nombre ? { nombre } : {}), ...(texto ? { texto } : {}) });
const mb = (b: BrazoH, f: (v: V) => V): BrazoH => ({ ...b, h: f(b.h), c: f(b.c), m: f(b.m) });
/* El tronco de arriba (hombros, cabeza y brazos) se desplaza; la base y las piernas, nada */
function tronco(p: PoseH, dx: number, dy: number): PoseH {
  if (!dx && !dy) return p;
  const m = (v: V): V => [v[0] + dx, v[1] + dy];
  return { ...p, N: m(p.N), cab: m(p.cab), bL: mb(p.bL, m), bD: mb(p.bD, m) };
}
/* Todo el cuerpo se desplaza */
function mover(p: PoseH, dx: number, dy: number): PoseH {
  if (!dx && !dy) return p;
  const m = (v: V): V => [v[0] + dx, v[1] + dy];
  const mp = (x: Pierna): Pierna => [m(x[0]), m(x[1]), m(x[2]), m(x[3])];
  return { ...p, C: m(p.C), N: m(p.N), cab: m(p.cab), bL: mb(p.bL, m), bD: mb(p.bD, m), pL: mp(p.pL), pD: mp(p.pD), martillo: p.martillo?.suelto ? { ...p.martillo, suelto: m(p.martillo.suelto) } : p.martillo };
}
/* Aplastar (k < 0) o estirar (k > 0) la masa desde los pies: lo de arriba sube o baja y se estrecha o se ensancha */
function masaK(p: PoseH, k: number): PoseH {
  if (!k) return p;
  const x0 = p.C[0], f = (v: V): V => [x0 + (v[0] - x0) * (1 - k * 0.5), v[1] * (1 + k)];
  return { ...p, N: f(p.N), cab: f(p.cab), C: [p.C[0], p.C[1] * (1 + k)], ancho: p.ancho * (1 - k * 0.6), bL: mb(p.bL, f), bD: mb(p.bD, f) };
}
/* Respiración en escalones de un píxel */
const respiro = (t: number, periodo: number, amp = 1) => Math.round((0.5 - 0.5 * Math.cos(((t % periodo) / periodo) * Math.PI * 2)) * amp);
/* Poses sostenidas en ciclo, con un dibujo de paso entre cada dos */
function ciclo(claves: [number, PoseH][], periodo: number, t: number): PoseH {
  const x = ((t % periodo) + periodo) % periodo;
  let i = 0;
  for (let k = 0; k < claves.length; k++) if (x >= claves[k][0]) i = k;
  const A = claves[i][1], fin = i + 1 < claves.length ? claves[i + 1][0] : periodo, B = claves[(i + 1) % claves.length][1];
  return x === fin - 1 && A !== B ? mezclaH(A, B, 0.5) : A;
}
/* Claves de un golpe: [fotograma desde el que vale, pose]; antes de cada clave, uno o dos intermedios hacia ella */
type Clave = [number, PoseH];
function enSecuencia(claves: Clave[], t: number): PoseH {
  let i = 0;
  for (let k = 0; k < claves.length; k++) if (t >= claves[k][0]) i = k;
  const [a, A] = claves[i];
  if (i + 1 < claves.length) {
    const [b, B] = claves[i + 1];
    const hueco = b - a;
    if (hueco >= 6 && t === b - 2) return mezclaH(A, B, 0.35);
    if (hueco >= 3 && t === b - 1) return mezclaH(A, B, 0.7);
  }
  return A;
}
const ma = (a: PoseH, b: PoseH, k = 0.5) => mezclaH(a, b, k);
/* Trazo de un golpe: tres rayas paralelas del punto de a al de b */
const trazo = (de: V, a: V, ancho = 3) => (g: CanvasRenderingContext2D) => {
  const n: V = [-(a[1] - de[1]), a[0] - de[0]], l = Math.hypot(n[0], n[1]) || 1, o = (k: number): V => [(n[0] / l) * k, (n[1] / l) * k];
  rayas(g, [[q(de[0] - o(ancho)[0], de[1] - o(ancho)[1]), q(a[0] - o(ancho)[0], a[1] - o(ancho)[1])], [q(de[0], de[1]), q(a[0], a[1])], [q(de[0] + o(ancho)[0], de[1] + o(ancho)[1]), q(a[0] + o(ancho)[0], a[1] + o(ancho)[1])]]);
};
const arcoGolpe = (c: V, r0: number, r1: number, a0: number, a1: number) => (g: CanvasRenderingContext2D) => arco(g, q(c[0], c[1]), r0, r1, a0, a1);
/* Gotas de masa que salen despedidas (al aplastarse o recibir) */
function gotas(g: CanvasRenderingContext2D, c: V, n: number, r: number): void {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI * (0.15 + (0.7 * i) / Math.max(1, n - 1)), p = q(c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r * 0.7);
    rect(g, p[0], p[1], 2, 2, HOO.slimeS); rect(g, p[0], p[1], 1, 1, HOO.slimeL);
  }
}

/* ---------- Reposo ---------- */

/* La guardia: erguido como un perro grande sentado en dos patas, con el martillo apoyado en el suelo delante y la mano
   encima del mango; la otra, en la barriga */
export const GUARDIA: PoseH = {
  nombre: "Guardia", texto: "Erguido, con el martillo apoyado de cabeza en el suelo delante y la mano encima del mango; la otra, sobre la barriga.",
  C: [0, -8], N: [-1, -30], cab: [3, -36], inc: 0, ancho: 12, panza: 1,
  cara: {},
  bD: { h: [4, -22], c: [9, -21], m: [11, -28], tipo: "agarre" },
  bL: { h: [-2, -23], c: [3, -17], m: [7, -16], tipo: "abierta" },
  pL: pz([3, -8], [6, 0], [12, 0]), pD: pz([-3, -8], [-5, 0], [1, 0], -1),
  capa: [0, 0], sombrero: { ang: -8 },
  martillo: { ang: 87, cara: 1, una: true },
};
const GUARDIA_B = con(GUARDIA, { C: [1, -8], N: [0, -29], cab: [4, -35], ancho: 12.6, bL: { h: [-1, -22], c: [4, -16], m: [8, -15], tipo: "abierta" }, pL: pz([4, -8], [7, 0], [13, 0]), pD: pz([-2, -8], [-4, 0], [2, 0], -1), capa: [-1, 0] }, "Guardia: cambia el peso", "Se deja caer sobre la otra pierna: la masa se ladea y se ensancha un poco.");
/* gestos de perro (bio: «más de uno lo confunda con un perro») */
const LADEA = con(GUARDIA, { cab: [4, -36], inc: -18, sombrero: { ang: -14, punta: [-2, 0] } }, "Ladea la cabeza", "Ladea la cabeza como un perro que oye algo raro.");
const OLFATEA = con(GUARDIA, { N: [0, -30], cab: [6, -37], inc: -12, efectos: (g) => { const a = q(15, -38), b = q(15, -34); linea(g, a[0], a[1], a[0] + 2, a[1], HOO.dientes, 1); linea(g, b[0], b[1], b[0] + 3, b[1], HOO.dientes, 1); } }, "Olfatea", "Estira el morro y olfatea el aire.");
const SENTADO_PERRO: PoseH = con(GUARDIA, {
  C: [-2, -4], N: [-3, -26], cab: [1, -32], inc: -4, ancho: 13,
  // el martillo, tumbado en el suelo sin soltarlo (suelto, saltaba de la mano al suelo de un fotograma a otro)
  bD: { h: [2, -18], c: [7, -10], m: [9, -3], tipo: "agarre" }, bL: { h: [0, -19], c: [5, -10], m: [5, 0], tipo: "abierta" },
  pL: pz([2, -4], [8, 0], [13, 0]), pD: pz([-5, -4], [-6, 0], [-1, 0], -1),
  martillo: { ang: 0, cara: 1, una: true }, capa: [-2, 2],
}, "Se sienta", "Se sienta como un perro, con una mano apoyada delante y la otra sobre el martillo tumbado en el suelo.");
const BUCLE_REPOSO: [number, PoseH][] = [[0, GUARDIA], [80, GUARDIA_B], [150, LADEA], [190, GUARDIA], [250, OLFATEA], [285, GUARDIA_B], [340, SENTADO_PERRO], [410, GUARDIA]];
function reposo(t: number): PoseH {
  const x = t % 460;
  let i = 0;
  for (let k = 0; k < BUCLE_REPOSO.length; k++) if (x >= BUCLE_REPOSO[k][0]) i = k;
  const A = BUCLE_REPOSO[i][1], [b, B] = BUCLE_REPOSO[(i + 1) % BUCLE_REPOSO.length];
  const fin = i + 1 < BUCLE_REPOSO.length ? b : 460;
  const p = fin - x <= 1 ? mezclaH(A, B, 0.75) : fin - x <= 3 ? mezclaH(A, B, 0.4) : A;
  // la masa respira: se aplasta y se estira en escalones de un píxel
  return tronco(p, 0, respiro(t, 96));
}
/* En furia: encorvado, el martillo a dos manos y la masa hinchada; tiembla */
const GUARDIA_FURIA: PoseH = con(GUARDIA, {
  C: [0, -8], N: [1, -29], cab: [6, -33], inc: 10, ancho: 13.5, panza: 2, cara: { ceno: true },
  bD: { h: [4, -22], c: [10, -18], m: [12, -24], tipo: "agarre" }, bL: { h: [1, -23], c: [8, -18], m: [9, -27], tipo: "agarre" },
  pL: pz([4, -8], [9, 0], [15, 0]), pD: pz([-4, -8], [-8, 0], [-2, 0], -1),
  martillo: { ang: -62, cara: 1 }, capa: [-2, -1],
}, "Guardia en furia", "Encorvado y con la masa hinchada, aprieta el martillo a dos manos, levantado: no espera, quiere pegar.");

/* ---------- Desplazamiento ----------
   Andar: el paso corto y pesado de una masa; cada pie apoyado se queda quieto en el suelo mientras el cuerpo avanza
   (ciclos atados a la distancia, arte/indice.ts) y la masa se aplasta al cargar el peso. El martillo, al hombro. */
/* CICLO_ANDAR: lo que avanza en un ciclo de dos pasos; con 22 movía las piernas demasiado rápido para lo despacio que
   anda (el usuario, 24-dic-2026). La zancada es la mitad del ciclo, para que el pie apoyado no patine */
export const CICLO_ANDAR = 32, CICLO_CORRER = 34;
function pie(f: number, off: number, L: number, alzar: number): V {
  const t = ((f % 1) + 1) % 1;
  if (t < 0.5) return [off + L / 2 - L * (t / 0.5), 0];
  const u = (t - 0.5) / 0.5;
  return [off - L / 2 + L * u, -alzar * Math.sin(Math.PI * u)];
}
export function andar(f: number): PoseH {
  const a = f * Math.PI * 2, bote = Math.round(Math.abs(Math.sin(a * 2)) * 1.2), k = 0.05 * Math.cos(a * 4);
  const L = CICLO_ANDAR / 2, pd = pie(f, -1, L, 3), pl = pie(f + 0.5, 3, L, 3);
  const C: V = [0, -9 - bote];
  const base: PoseH = {
    nombre: "Andar", texto: "Paso corto y pesado de masa, con el martillo al hombro; la masa se aplasta cada vez que carga el peso en un pie.",
    C, N: [1, -30 - bote], cab: [5, -36 - bote], inc: 4, ancho: 12, panza: 1, cara: {},
    bD: { h: [2, -25 - bote], c: [7, -31 - bote], m: [3, -33 - bote], tipo: "agarre" },
    bL: { h: [-2, -23 - bote], c: [-2 + 4 * Math.cos(a), -16 - bote], m: [-1 + 6 * Math.cos(a), -13 - bote], tipo: "abierta" },
    pL: pz([3, C[1]], [pl[0], pl[1]], [pl[0] + 6, pl[1]]), pD: pz([-3, C[1]], [pd[0], pd[1]], [pd[0] + 6, pd[1]], -1),
    capa: [-1 - Math.cos(a), 0], sombrero: { ang: -6, punta: [Math.round(Math.cos(a * 2)), 0] },
    martillo: { ang: 205, cara: 1, una: true },
  };
  return masaK(base, k);
}
/* Correr: inclinado hacia delante, arrastrando el martillo por detrás con la cabeza rascando el suelo */
export function correr(f: number): PoseH {
  const a = f * Math.PI * 2, bote = Math.round(Math.abs(Math.sin(a * 2)) * 2.4), k = 0.08 * Math.cos(a * 4);
  const pd = pie(f, 1, 17, 5), pl = pie(f + 0.5, 5, 17, 5);
  const C: V = [2, -9 - bote];
  const base: PoseH = {
    nombre: "Correr", texto: "Corre volcado hacia delante, arrastrando el martillo detrás con la cabeza rascando el suelo; la masa bota y se estira a cada zancada.",
    C, N: [9, -29 - bote], cab: [14, -33 - bote], inc: 12, ancho: 12, panza: 0, cara: {},
    bD: { h: [3, -24 - bote], c: [-4, -19 - bote], m: [-9, -15 - bote], tipo: "agarre" },
    bL: { h: [6, -24 - bote], c: [11 + 3 * Math.cos(a), -20 - bote], m: [15 + 4 * Math.cos(a), -21 - bote], tipo: "puno" },
    pL: pz([5, C[1]], [pl[0], pl[1]], [pl[0] + 6, pl[1]]), pD: pz([-1, C[1]], [pd[0], pd[1]], [pd[0] + 6, pd[1]], -1),
    capa: [-6, -3 - bote], sombrero: { ang: -16, punta: [-4, -2] },
    martillo: { ang: 160 - bote * 2, cara: -1, una: true, detras: true },
  };
  return masaK(base, k);
}
const ARRANCA: PoseH = con(correr(0.25), {
  C: [0, -7], N: [8, -25], cab: [13, -28], inc: 18, ancho: 13.5,
  pL: pz([4, -7], [10, 0], [16, 0]), pD: pz([-3, -7], [-10, -1], [-5, 0], -1), capa: [-5, -1],
}, "Arranca", "Se agacha y empuja con la pierna de atrás: la masa se aplasta antes de salir disparada.");
const DERRAPE: PoseH = con(GUARDIA, {
  C: [-2, -8], N: [-6, -27], cab: [-2, -32], inc: -10, ancho: 13.5,
  bD: { h: [-2, -22], c: [4, -17], m: [8, -14], tipo: "agarre" }, bL: { h: [-5, -24], c: [-10, -28], m: [-14, -30], tipo: "abierta" },
  pL: pz([2, -8], [11, 0], [17, 0]), pD: pz([-5, -8], [-6, 0], [0, 0], -1),
  martillo: { ang: 30, cara: 1, una: true }, capa: [5, -2], sombrero: { ang: 0, punta: [4, 0] },
}, "Derrape", "Clava el pie de delante y se echa atrás con todo el peso; el martillo se le va hacia delante por la inercia y la masa se desparrama.");
const PIVOTE: PoseH = con(GUARDIA, {
  C: [0, -8], N: [0, -29], cab: [1, -35], inc: -4, ancho: 13,
  bD: { h: [3, -22], c: [6, -18], m: [5, -16], tipo: "agarre" }, bL: { h: [-3, -23], c: [-7, -19], m: [-9, -15], tipo: "abierta" },
  pL: pz([3, -8], [4, 0], [8, 0]), pD: pz([-3, -8], [-3, 0], [3, 0], -1),
  martillo: { ang: 25, cara: 1, una: true }, capa: [-3, 0],
}, "Pivote", "Gira sobre los pies, con la masa todavía yéndose hacia el lado de antes.");
const ASIENTA: PoseH = con(masaK(GUARDIA, -0.08), {}, "Asienta", "La masa se asienta tras frenar: un pequeño aplastamiento y vuelve a su forma.");

/* ---------- Agacharse, saltar y caer ---------- */

export const AGACHADO: PoseH = con(GUARDIA, {
  C: [0, -6], N: [2, -21], cab: [6, -25], inc: 6, ancho: 15,
  bD: { h: [5, -15], c: [10, -12], m: [12, -16], tipo: "agarre" }, bL: { h: [0, -15], c: [5, -9], m: [8, -8], tipo: "abierta" },
  pL: pz([3, -6], [8, 0], [14, 0]), pD: pz([-4, -6], [-7, 0], [-1, 0], -1),
  martillo: { ang: 18, cara: 1, una: true }, capa: [-1, 1],
}, "Agachado", "Agachado: la masa aplastada y ancha, pegada al suelo, con el martillo apoyado delante.");
const IMPULSO: PoseH = con(AGACHADO, { C: [0, -5], N: [1, -18], cab: [5, -22], ancho: 16.5, capa: [0, 2] }, "Impulso", "Se aplasta todo lo que puede, como un muelle, antes de saltar.");
const SUBE: PoseH = {
  nombre: "Sube", texto: "Sube estirado y estrecho, con los brazos arriba y el martillo levantado; las piernas cuelgan.",
  C: [0, -10], N: [0, -38], cab: [2, -45], inc: -6, ancho: 9.5, cara: {},
  bD: { h: [2, -34], c: [6, -42], m: [7, -50], tipo: "agarre" }, bL: { h: [-3, -34], c: [-7, -42], m: [-8, -49], tipo: "abierta" },
  pL: pz([2, -10], [3, -2], [8, -1]), pD: pz([-2, -10], [-3, -1], [2, 0], -1),
  capa: [0, 4], sombrero: { ang: -4, punta: [0, -3] },
  martillo: { ang: -150, cara: 1, una: true, detras: true },
};
const CUMBRE: PoseH = {
  nombre: "Cumbre", texto: "Arriba del todo: redondo como una bola, con los brazos y las piernas abiertos y el martillo atrás.",
  C: [0, -12], N: [0, -32], cab: [4, -37], inc: 2, ancho: 13, cara: {},
  bD: { h: [3, -27], c: [10, -29], m: [15, -26], tipo: "agarre" }, bL: { h: [-3, -27], c: [-9, -30], m: [-13, -28], tipo: "abierta" },
  pL: pz([3, -12], [7, -6], [12, -6]), pD: pz([-3, -12], [-6, -6], [-1, -5], -1),
  capa: [-2, 0], sombrero: { ang: -8 },
  martillo: { ang: -20, cara: 1, una: true },
};
const CAE: PoseH = {
  nombre: "Cae", texto: "Cae estirado hacia abajo: la masa se alarga hacia los pies, los brazos se le van arriba y la capa sube.",
  C: [0, -7], N: [0, -31], cab: [3, -37], inc: 4, ancho: 10.5, cara: {},
  bD: { h: [2, -29], c: [7, -36], m: [9, -43], tipo: "agarre" }, bL: { h: [-3, -29], c: [-7, -36], m: [-9, -42], tipo: "abierta" },
  pL: pz([2, -7], [4, 0], [9, 0]), pD: pz([-2, -7], [-3, 0], [2, 0], -1),
  capa: [0, -8], sombrero: { ang: -6, punta: [0, 3] },
  martillo: { ang: -105, cara: 1, una: true, detras: true },
};
const CAE_RAPIDA: PoseH = con(CAE, {
  N: [0, -33], cab: [2, -39], ancho: 9, bD: { h: [2, -31], c: [5, -38], m: [4, -45], tipo: "agarre" }, bL: { h: [-2, -31], c: [-4, -38], m: [-3, -45], tipo: "puno" },
  pL: pz([1, -7], [2, 1], [6, 1]), pD: pz([-1, -7], [-1, 1], [3, 1], -1), capa: [0, -11], martillo: { ang: -95, cara: 1, una: true, detras: true },
}, "Caída rápida", "Se deja caer como una gota pesada, con la punta hacia el suelo: todo estirado hacia abajo.");
const ATERRIZA: PoseH = con(IMPULSO, { C: [0, -4], N: [1, -16], cab: [5, -20], ancho: 18, capa: [0, 3], efectos: (g) => gotas(g, [0, -6], 4, 20) }, "Aterriza", "Aterriza aplastado como un charco gordo, salpicando gotas de masa.");
const PATALEA_A: PoseH = con(CUMBRE, { ancho: 14.5, N: [0, -30], bD: { h: [3, -26], c: [11, -24], m: [16, -20], tipo: "agarre" }, bL: { h: [-3, -26], c: [-10, -23], m: [-15, -18], tipo: "abierta" }, pL: pz([3, -12], [9, -8], [14, -9]), pD: pz([-3, -12], [-9, -9], [-4, -6], -1) }, "Doble salto", "Se infla de golpe para saltar en el aire: los brazos y las piernas hacia fuera.");
const PATALEA_B: PoseH = con(SUBE, { ancho: 9 }, "Doble salto B", "Y se estira de nuevo hacia arriba.");
const ESQUIVA_AIRE: PoseH = con(CUMBRE, {
  C: [0, -16], N: [0, -24], cab: [5, -27], inc: 6, ancho: 17, bD: { h: [3, -20], c: [10, -19], m: [14, -18], tipo: "abierta" }, bL: { h: [-3, -20], c: [-10, -19], m: [-14, -18], tipo: "abierta" },
  pL: pz([3, -16], [8, -13], [13, -13]), pD: pz([-3, -16], [-8, -13], [-3, -12], -1), martillo: { ang: 0, cara: 1, una: true }, capa: [0, 0],
}, "Esquiva en el aire", "Se aplana como un disco en el aire y el golpe le pasa por encima o por debajo.");
const INDEFENSO_A: PoseH = con(CUMBRE, { inc: 30, cab: [6, -35], bD: { h: [3, -27], c: [8, -33], m: [12, -38], tipo: "abierta" }, bL: { h: [-3, -27], c: [-8, -33], m: [-11, -38], tipo: "abierta" }, martillo: { ang: 60, cara: 1, una: true }, sombrero: { ang: 10, punta: [3, 2] } }, "Indefenso", "Sin fuerzas, se le escurre todo hacia arriba mientras cae.");
const INDEFENSO_B: PoseH = con(INDEFENSO_A, { inc: 20, ancho: 12, bD: { h: [3, -27], c: [9, -31], m: [14, -34], tipo: "abierta" }, bL: { h: [-3, -27], c: [-9, -31], m: [-13, -35], tipo: "abierta" } }, "Indefenso B", "Agita los brazos de masa, sin poder hacer nada.");
const SALTO_PARED: PoseH = con(SUBE, { C: [2, -10], N: [-2, -37], cab: [0, -43], inc: -14, pL: pz([2, -10], [8, -6], [12, -7]), pD: pz([-2, -10], [4, -3], [8, -4]) }, "Salto en la pared", "Se despega de la pared estirándose hacia arriba, con las piernas todavía pegadas a ella.");

/* ---------- Defensa y reacciones ---------- */

const CUBRE: PoseH = con(AGACHADO, {
  C: [0, -7], N: [0, -25], cab: [3, -29], inc: 14, ancho: 15, cara: { ceno: true },
  bD: { h: [4, -20], c: [10, -22], m: [11, -28], tipo: "agarre" }, bL: { h: [1, -21], c: [8, -24], m: [10, -32], tipo: "agarre" },
  martillo: { ang: -90, cara: 1 },
}, "Se cubre", "Se encoge detrás del martillo de pie, con la masa endurecida y apretada.");
const CUBRE_GOLPE: PoseH = con(masaK(CUBRE, -0.08), { cab: [1, -27] }, "Encaja", "Encaja el golpe: la masa se aplasta y el martillo tiembla.");
const ROTA_A: PoseH = con(GUARDIA, {
  N: [-2, -28], cab: [0, -33], inc: -16, ancho: 12.5, onda: 2,
  bD: { h: [2, -22], c: [6, -14], m: [7, -8], tipo: "abierta" }, bL: { h: [-4, -22], c: [-8, -15], m: [-8, -9], tipo: "abierta" },
  martillo: { ang: 10, cara: 1, una: true, suelto: [6, -3] }, sombrero: { ang: 16, punta: [2, 2] },
}, "Guardia rota", "La masa se le ablanda y se le cae el martillo: tiembla mareado con el sombrero torcido.");
const ROTA_B: PoseH = con(ROTA_A, { N: [0, -28], cab: [2, -33], inc: 12, onda: 2.6, sombrero: { ang: -8, punta: [-2, 2] } }, "Guardia rota B", "Se tambalea hacia el otro lado.");
const AGAZAPA: PoseH = con(IMPULSO, {
  C: [0, -3], N: [1, -10], cab: [5, -13], inc: 6, ancho: 21, bD: { h: [4, -7], c: [10, -5], m: [14, -3], tipo: "abierta" }, bL: { h: [-2, -7], c: [-8, -5], m: [-12, -3], tipo: "abierta" },
  pL: pz([3, -3], [8, 0], [13, 0]), pD: pz([-3, -3], [-8, 0], [-3, 0], -1), martillo: { ang: 0, cara: 1, una: true, suelto: [-4, -3] }, capa: [0, 2], sombrero: { ang: 0 },
}, "Esquiva: charco", "Se deshace en un charco bajo con el sombrero encima: lo que viene por arriba le pasa por encima.");
const CHARCO: PoseH = con(AGAZAPA, { ancho: 23, cab: [7, -11], capa: [-4, 1] }, "Rueda: charco", "Se escurre por el suelo hecho charco, con el sombrero flotando encima.");
const GOLPEADO: PoseH = {
  nombre: "Golpeado", texto: "El golpe le hunde la masa: se dobla hacia atrás como gelatina, con el sombrero levantado.",
  C: [-1, -8], N: [-7, -27], cab: [-6, -33], inc: -24, ancho: 13, onda: 2.4, cara: {},
  bD: { h: [-3, -22], c: [3, -26], m: [8, -29], tipo: "abierta" }, bL: { h: [-6, -24], c: [-11, -26], m: [-15, -24], tipo: "abierta" },
  pL: pz([3, -8], [6, 0], [12, 0]), pD: pz([-3, -8], [-6, 0], [0, 0], -1),
  capa: [5, -2], sombrero: { ang: -20, alza: 2, punta: [4, 0] },
  martillo: { ang: 45, cara: 1, una: true },
};
const GOLPEADO_LEVE: PoseH = con(ma(GUARDIA, GOLPEADO, 0.5), {}, "Golpeado leve", "Un golpe flojo: la masa se hunde un poco y vuelve.");
const GOLPEADO_ESPALDA: PoseH = con(GOLPEADO, { N: [4, -27], cab: [7, -32], inc: 22, capa: [-4, -3], sombrero: { ang: 10, alza: 2, punta: [-3, 1] } }, "Golpeado por la espalda", "El golpe por detrás lo dobla hacia delante.");
const DESPEDIDO_A: PoseH = con(GOLPEADO, {
  C: [0, -14], N: [-6, -32], cab: [-5, -38], inc: -30, ancho: 12, onda: 3,
  bD: { h: [-2, -28], c: [4, -34], m: [9, -38], tipo: "abierta" }, bL: { h: [-5, -29], c: [-11, -34], m: [-15, -38], tipo: "abierta" },
  pL: pz([3, -14], [9, -9], [14, -10]), pD: pz([-3, -14], [-7, -8], [-2, -6], -1), capa: [6, 2], sombrero: { ang: -26, alza: 4, punta: [5, 2] },
}, "Despedido", "Sale despedido con la masa ondulando, los brazos y las piernas atrás.");
const DESPEDIDO_B: PoseH = con(DESPEDIDO_A, { inc: -20, ancho: 13.5, onda: 3.4, bD: { h: [-2, -28], c: [5, -31], m: [11, -33], tipo: "abierta" } }, "Despedido B", "La masa sigue ondulando mientras vuela.");
const DESPEDIDO_ESPALDA: PoseH = con(DESPEDIDO_A, { N: [5, -31], cab: [9, -35], inc: 26, capa: [-5, 0] }, "Despedido por la espalda", "Despedido hacia delante, doblado sobre sí mismo.");
const TUMBADO: PoseH = {
  nombre: "Tumbado", texto: "Tumbado de espaldas, aplastado como un charco gordo, con el sombrero caído sobre la cara y el martillo al lado.",
  C: [-6, -5], N: [-18, -9], cab: [-24, -11], inc: -80, ancho: 9, cara: {},
  bD: { h: [-14, -10], c: [-9, -15], m: [-4, -16], tipo: "abierta" }, bL: { h: [-16, -9], c: [-20, -4], m: [-22, -1], tipo: "abierta" },
  pL: pz([-3, -5], [3, -8], [7, -11]), pD: pz([-6, -4], [1, -3], [4, -6]),
  capa: [-4, 2], sombrero: { ang: -10, punta: [0, 0] },
  martillo: { ang: 0, cara: 1, una: true, suelto: [6, -3] },
};
const DESPEGA: PoseH = con(TUMBADO, { N: [-16, -12], cab: [-21, -15], inc: -60 }, "Despega", "Se despega del suelo como una masa pegajosa.");
const SENTADO: PoseH = con(SENTADO_PERRO, { cab: [0, -31], inc: -10 }, "Sentado", "Se sienta, todavía blando.");
const RODILLA: PoseH = con(AGACHADO, { bD: { h: [5, -15], c: [9, -9], m: [12, -3], tipo: "agarre" }, martillo: { ang: -5, cara: 1, una: true } }, "Se levanta", "Recoge la masa y el martillo para levantarse.");
const INCORPORA: PoseH = con(ma(AGACHADO, GUARDIA, 0.6), {}, "Se incorpora", "Recupera la forma de un tirón.");
const TRASTABILLA: PoseH = con(GUARDIA, { N: [-4, -29], cab: [-2, -35], inc: -12, onda: 1.6, bL: { h: [-4, -23], c: [-10, -25], m: [-14, -23], tipo: "abierta" }, capa: [3, 0] }, "Trastabilla", "Rebota hacia atrás y la masa tiembla.");
const AGARRADO_A: PoseH = con(GUARDIA, {
  N: [-3, -29], cab: [-1, -34], inc: -8, onda: 1.4, cara: { ceno: true },
  bD: { h: [2, -23], c: [8, -24], m: [12, -25], tipo: "puno" }, bL: { h: [-3, -23], c: [3, -22], m: [8, -24], tipo: "puno" },
  martillo: { ang: 180, cara: 1, una: true, suelto: [-8, -3] },
}, "Agarrado", "Lo tienen agarrado: empuja con las dos manos de masa.");
const AGARRADO_B: PoseH = con(AGARRADO_A, { N: [-6, -28], cab: [-5, -33], inc: -16, ancho: 13, bD: { h: [-2, -23], c: [-8, -24], m: [-12, -22], tipo: "puno" } }, "Agarrado: tira", "Tira hacia atrás estirándose como un chicle.");
const AGARRADO_C: PoseH = con(AGARRADO_A, { ancho: 14, onda: 2.4 }, "Agarrado: se retuerce", "Se retuerce intentando escurrirse.");
const ATRAPADO_A: PoseH = con(AGACHADO, { N: [-4, -22], cab: [-2, -27], inc: -10, cara: { ceno: true }, bD: { h: [0, -15], c: [3, -9], m: [4, -3], tipo: "puno" }, bL: { h: [-3, -15], c: [0, -9], m: [2, -3], tipo: "puno" }, martillo: { ang: 0, cara: 1, una: true, suelto: [8, -3] } }, "Atrapado", "El pie atrapado: tira de la pierna con las dos manos.");
const ATRAPADO_B: PoseH = con(ATRAPADO_A, { N: [-8, -21], cab: [-6, -25], ancho: 16 }, "Atrapado: tirón", "Tira estirándose hacia atrás.");
const PARADO: PoseH = con(GOLPEADO_LEVE, { onda: 1 }, "Parado", "Le han parado el golpe: se queda congelado un momento.");
const COLGADO_A: PoseH = {
  nombre: "Colgado", texto: "Colgado del borde por una mano, estirado como un chicle, con el martillo en la otra.",
  C: [-2, 6], N: [0, -14], cab: [-3, -16], inc: -30, ancho: 10, cara: { ceno: true },
  bD: { h: [1, -14], c: [4, -22], m: [6, -30], tipo: "agarre" }, bL: { h: [-3, -12], c: [-6, -4], m: [-6, 2], tipo: "agarre" },
  pL: pz([0, 6], [2, 14], [6, 14]), pD: pz([-3, 6], [-3, 15], [1, 15], -1),
  capa: [-2, 4], sombrero: { ang: -10 }, martillo: { ang: 95, cara: 1, una: true, mano: "L", detras: true },
};
const COLGADO_B: PoseH = con(COLGADO_A, { C: [-2, 8], ancho: 9, pL: pz([0, 8], [3, 16], [7, 16]) }, "Colgado B", "Se balancea estirado del borde.");
const TREPA: PoseH = con(COLGADO_A, { C: [0, -4], N: [2, -20], cab: [5, -24], inc: 10, pL: pz([2, -4], [6, 2], [10, 2]), pD: pz([-2, -4], [-2, 4], [2, 4], -1) }, "Trepa", "Se encarama al borde tirando de la masa.");

/* ---------- Golpes de suelo ----------
   Tiempos de las claves en los datos sin el ritmo lento (datos/personajes/hooey.ts, HOOEY_BASE): el dibujo los estira
   solo en los ligeros y medios (datos/ritmo.ts). */

/* Ligero, «Pum te pego» (activo 5-7): el puñetazo sin martillo, con el brazo libre por delante del cuerpo (el
   martillo se queda apoyado en el suelo con la otra mano) */
const PUM_ARMA: PoseH = con(GUARDIA, {
  C: [-1, -8], N: [-4, -29], cab: [0, -35], inc: -4, ancho: 12.8, cara: { ceno: true },
  bL: { h: [-3, -24], c: [-7, -22], m: [-6, -28], tipo: "puno" }, bLDelante: true,
  pL: pz([3, -8], [7, 0], [13, 0]), pD: pz([-4, -8], [-7, 0], [-1, 0], -1), capa: [1, 0],
}, "Pum te pego: arma", "Echa atrás el puño de masa, encogiendo el cuerpo.");
const PUM_DA: PoseH = con(GUARDIA, {
  C: [2, -8], N: [6, -29], cab: [10, -34], inc: 8, ancho: 11.6, cara: { ceno: true },
  // a la altura del pecho, por debajo del morro (a la altura de la cara se confundía con él)
  bL: { h: [5, -23], c: [16, -24], m: [27, -24], tipo: "puno" }, bLDelante: true,
  pL: pz([5, -8], [11, 0], [17, 0]), pD: pz([-2, -8], [-7, 0], [-1, 0], -1), capa: [-3, -1],
  efectos: trazo([22, -24], [32, -24], 2),
}, "Pum te pego", "¡Pum! El brazo de masa se estira de golpe hacia delante y el cuerpo va detrás.");
const PUM_SIGUE: PoseH = con(PUM_DA, { N: [4, -29], cab: [8, -34], onda: 1.4, bL: { h: [4, -23], c: [12, -23], m: [19, -23], tipo: "puno" }, efectos: undefined }, "Pum te pego: recoge", "El brazo vuelve como un chicle y la masa tiembla.");

/* Medio (activo 10-13): barrido de martillo a la altura del pecho */
const MED_ARMA: PoseH = {
  nombre: "Barrido: arma", texto: "Se tuerce hacia atrás con el martillo a dos manos a la altura del hombro, apuntando atrás.",
  C: [-1, -8], N: [-5, -29], cab: [-1, -35], inc: -6, ancho: 12.5, cara: { ceno: true },
  bD: { h: [-3, -24], c: [-8, -27], m: [-12, -29], tipo: "agarre" }, bL: { h: [-5, -25], c: [-9, -28], m: [-6, -29], tipo: "agarre" },
  pL: pz([3, -8], [9, 0], [15, 0]), pD: pz([-4, -8], [-8, 0], [-2, 0], -1),
  capa: [2, 0], sombrero: { ang: -12 }, martillo: { ang: 188, cara: -1, detras: true },
};
const MED_DA: PoseH = {
  nombre: "Barrido", texto: "Barre de lado a lado con todo el cuerpo detrás: el martillo pasa a la altura del pecho, los brazos estirados.",
  C: [2, -8], N: [7, -28], cab: [11, -33], inc: 10, ancho: 11.8, cara: { ceno: true },
  bD: { h: [6, -24], c: [12, -27], m: [17, -29], tipo: "agarre" }, bL: { h: [4, -25], c: [9, -28], m: [13, -29], tipo: "agarre" },
  pL: pz([5, -8], [12, 0], [18, 0]), pD: pz([-2, -8], [-9, 0], [-3, 0], -1),
  capa: [-5, -2], sombrero: { ang: -4, punta: [-3, 0] }, martillo: { ang: -4, cara: 1 },
  efectos: arcoGolpe([2, -28], 22, 32, -150, -10),
};
const MED_SIGUE: PoseH = con(MED_DA, {
  N: [8, -27], cab: [12, -31], inc: 16, onda: 1, bD: { h: [6, -23], c: [11, -20], m: [14, -16], tipo: "agarre" }, bL: { h: [4, -24], c: [9, -21], m: [11, -18], tipo: "agarre" },
  martillo: { ang: 40, cara: 1 }, efectos: undefined,
}, "Barrido: sigue", "El martillo le arrastra al otro lado y baja; la masa se le tambalea detrás.");

/* Fuerte: el martillazo (la referencia, arte/hooey-martillazo.ts) con su dibujo de paso por encima de la cabeza */
const MARTILLO_ARRIBA: PoseH = {
  nombre: "Martillazo: por encima", texto: "El martillo pasa por encima de la cabeza: todo el cuerpo se estira hacia delante, detrás del arma.",
  C: [0, -9], N: [4, -37], cab: [9, -41], inc: 12, ancho: 10, cara: { ceno: true },
  bD: { h: [2, -35], c: [5, -46], m: [7, -55], tipo: "agarre" }, bL: { h: [0, -35], c: [3, -45], m: [6, -49], tipo: "agarre" },
  pL: pz([3, -9], [8, 0], [14, 0]), pD: pz([-3, -9], [-7, -1], [-2, 0], -1),
  capa: [-4, 0], sombrero: { ang: -14, punta: [-5, -1] }, martillo: { ang: -78, cara: 1, detras: true },
  efectos: arcoGolpe([2, -40], 26, 36, -200, -70),
};

/* Ligero abajo (activo 4-6): puñetazo bajo, agachado */
const LAB_ARMA: PoseH = con(AGACHADO, { bL: { h: [-1, -15], c: [-4, -12], m: [-2, -16], tipo: "puno" }, bLDelante: true, cara: { ceno: true }, martillo: { ang: 160, cara: 1, una: true, detras: true } }, "Puñetazo bajo: arma", "Agachado, recoge el puño.");
const LAB_DA: PoseH = con(AGACHADO, { C: [1, -6], N: [5, -20], cab: [9, -23], bL: { h: [4, -13], c: [14, -11], m: [24, -10], tipo: "puno" }, bLDelante: true, cara: { ceno: true }, martillo: { ang: 160, cara: 1, una: true, detras: true }, efectos: trazo([20, -10], [30, -10], 2) }, "Puñetazo bajo", "Lanza el puño de masa a ras de suelo.");

/* Medio abajo (activo 9-12): barrido de martillo a ras de suelo */
const MAB_ARMA: PoseH = con(AGACHADO, {
  N: [-2, -20], cab: [2, -24], inc: -4, cara: { ceno: true }, bD: { h: [-1, -15], c: [-7, -12], m: [-11, -10], tipo: "agarre" }, bL: { h: [-3, -15], c: [-8, -13], m: [-6, -10], tipo: "agarre" },
  martillo: { ang: 182, cara: -1, detras: true }, capa: [2, 1],
}, "Barrido bajo: arma", "Agachado, lleva el martillo atrás pegado al suelo.");
const MAB_DA: PoseH = con(AGACHADO, {
  C: [2, -6], N: [7, -19], cab: [11, -22], inc: 10, cara: { ceno: true }, bD: { h: [6, -14], c: [12, -12], m: [16, -11], tipo: "agarre" }, bL: { h: [4, -15], c: [9, -13], m: [12, -11], tipo: "agarre" },
  martillo: { ang: 2, cara: 1 }, capa: [-4, -1], efectos: (g) => { arcoGolpe([2, -10], 24, 32, -170, -5)(g); polvo(g, q(40, 0), 1, 4); },
}, "Barrido bajo", "Barre a ras de suelo con el martillo, levantando polvo.");
const MAB_SIGUE: PoseH = con(MAB_DA, { N: [8, -18], cab: [12, -21], bD: { h: [6, -14], c: [11, -10], m: [13, -6], tipo: "agarre" }, martillo: { ang: 25, cara: 1 }, efectos: undefined, onda: 1 }, "Barrido bajo: sigue", "El martillo se le va y la masa tiembla.");

/* Fuerte abajo (activo 17-20): el barrigazo. Se estira hacia arriba, se deja caer de barriga y la masa se desparrama a
   los dos lados */
const BAR_ALZA: PoseH = con(SUBE, { C: [0, -10], N: [1, -40], cab: [4, -46], inc: -6, ancho: 9, cara: { ceno: true }, bD: { h: [2, -36], c: [5, -44], m: [6, -51], tipo: "agarre" }, bL: { h: [-2, -36], c: [-5, -44], m: [-5, -50], tipo: "puno" }, pL: pz([2, -10], [3, -1], [8, 0]), pD: pz([-2, -10], [-3, -1], [2, 0], -1), martillo: { ang: -95, cara: 1, una: true, detras: true }, capa: [0, 4] }, "Barrigazo: se alza", "Se estira de puntillas todo lo alto que puede, con los brazos arriba.");
const BAR_CAE: PoseH = {
  nombre: "Barrigazo: cae", texto: "Se deja caer hacia delante como un árbol, tieso.",
  C: [2, -8], N: [14, -24], cab: [20, -26], inc: 40, ancho: 10, cara: { ceno: true },
  bD: { h: [12, -24], c: [18, -30], m: [22, -35], tipo: "agarre" }, bL: { h: [10, -24], c: [15, -30], m: [19, -34], tipo: "puno" },
  pL: pz([4, -8], [3, -1], [8, 0]), pD: pz([0, -8], [-3, -2], [1, 0], -1),
  capa: [-4, -6], sombrero: { ang: 0, punta: [-4, -2] }, martillo: { ang: -60, cara: 1, una: true, detras: true },
};
const BAR_PLAF: PoseH = {
  nombre: "Barrigazo", texto: "¡Plaf! Cae de barriga y la masa se desparrama a los dos lados, salpicando: el golpe alcanza delante y detrás.",
  C: [-12, -4], N: [12, -6], cab: [20, -9], inc: 70, ancho: 7, cara: { ceno: true },
  bD: { h: [10, -6], c: [17, -4], m: [24, -2], tipo: "abierta" }, bL: { h: [8, -7], c: [14, -8], m: [20, -8], tipo: "abierta" },
  pL: pz([-14, -4], [-19, -6], [-23, -9]), pD: pz([-16, -4], [-21, -2], [-26, -4]),
  capa: [-6, -6], sombrero: { ang: 10, punta: [3, 0] }, martillo: { ang: 0, cara: 1, una: true, suelto: [24, -3] },
  efectos: (g) => { gotas(g, [0, -4], 6, 30); polvo(g, q(30, 0), 1, 5); polvo(g, q(-30, 0), -1, 5); },
};
const BAR_DESPEGA: PoseH = con(BAR_PLAF, { N: [10, -12], cab: [17, -15], inc: 40, ancho: 9, onda: 2, efectos: undefined }, "Barrigazo: se despega", "Se despega del suelo como una masa pegajosa.");

/* Ligero arriba (activo 4-7): puñetazo hacia arriba */
const LAR_ARMA: PoseH = con(AGACHADO, { bL: { h: [0, -15], c: [4, -10], m: [6, -14], tipo: "puno" }, bLDelante: true, cara: { ceno: true } }, "Puñetazo arriba: arma", "Se agacha y recoge el puño.");
const LAR_DA: PoseH = con(GUARDIA, { N: [2, -32], cab: [5, -37], inc: -14, ancho: 10.5, bL: { h: [4, -28], c: [10, -42], m: [13, -56], tipo: "puno" }, bLDelante: true, cara: { ceno: true }, efectos: trazo([13, -50], [14, -62], 2) }, "Puñetazo arriba", "El brazo de masa se estira de golpe hacia arriba.");

/* Medio arriba (activo 9-12): arco del martillo por encima de la cabeza, de delante a atrás */
const MAR_ARMA: PoseH = con(MED_DA, { N: [4, -28], cab: [8, -33], bD: { h: [4, -23], c: [10, -20], m: [14, -16], tipo: "agarre" }, bL: { h: [2, -24], c: [8, -21], m: [11, -18], tipo: "agarre" }, martillo: { ang: 30, cara: 1 }, efectos: undefined }, "Arco: arma", "Baja el martillo por delante de las rodillas para coger impulso.");
const MAR_DA: PoseH = con(MARTILLO_ARRIBA, { N: [1, -37], cab: [5, -42], inc: -6, martillo: { ang: -95, cara: -1, detras: true }, efectos: arcoGolpe([0, -40], 24, 34, -50, -130) }, "Arco", "Sube el martillo por delante y lo pasa por encima de la cabeza.");
const MAR_SIGUE: PoseH = con(MAR_DA, { N: [-3, -35], cab: [0, -40], inc: -16, bD: { h: [-2, -34], c: [-6, -43], m: [-10, -49], tipo: "agarre" }, bL: { h: [-4, -34], c: [-8, -42], m: [-11, -46], tipo: "agarre" }, martillo: { ang: -150, cara: -1, detras: true }, efectos: undefined }, "Arco: sigue", "El martillo sigue hacia atrás y le arrastra.");

/* Antiaéreo, Fuerte hacia arriba (activo 14-19): martillazo de abajo arriba */
const AA_ARMA: PoseH = con(MAB_ARMA, { cara: { ceno: true }, ancho: 15.5 }, "Martillazo arriba: arma", "Se aplasta con el martillo atrás, pegado al suelo, como un muelle.");
const AA_SUBE: PoseH = con(MED_DA, { N: [6, -30], cab: [10, -35], inc: 4, bD: { h: [5, -26], c: [11, -30], m: [15, -35], tipo: "agarre" }, bL: { h: [3, -26], c: [9, -30], m: [12, -33], tipo: "agarre" }, martillo: { ang: -40, cara: 1 }, efectos: arcoGolpe([4, -28], 22, 32, 180, 290) }, "Martillazo arriba: sube", "Lo saca de abajo hacia delante y arriba, estirándose.");
const AA_ARRIBA: PoseH = con(MARTILLO_ARRIBA, { N: [3, -40], cab: [6, -45], inc: -8, ancho: 9, martillo: { ang: -88, cara: 1, detras: true }, efectos: trazo([7, -70], [7, -86], 3) }, "Martillazo arriba", "Estirado del todo, el martillo arriba: lo que estuviera encima sale volando.");

/* Corriendo, Ligero (activo 6-14): se lanza de barriga y resbala */
const PANZA_LANZA: PoseH = con(BAR_CAE, { C: [2, -10], N: [12, -24], cab: [18, -25], inc: 30, capa: [-6, -5] }, "Panzada: se lanza", "Se tira de cabeza hacia delante.");
const PANZA_DESLIZA: PoseH = con(BAR_PLAF, {
  C: [-8, -5], N: [12, -8], cab: [20, -11], ancho: 8.5, bD: { h: [10, -8], c: [18, -9], m: [26, -9], tipo: "puno" }, bL: { h: [8, -9], c: [15, -11], m: [22, -12], tipo: "puno" },
  martillo: { ang: 180, cara: -1, una: true, suelto: [-14, -3] }, efectos: (g) => { polvo(g, q(-18, 0), -1, 4); rayas(g, [[q(-30, -4), q(-40, -4)], [q(-30, -10), q(-42, -10)]]); },
}, "Panzada", "Resbala de barriga por el suelo con los puños por delante.");

/* Pulso (Fuerte corriendo, activo 14-17): el brazo se le hincha el triple y suelta un puñetazo enorme */
const PUL_ARMA: PoseH = con(DERRAPE, { cara: { ceno: true }, bD: { h: [-2, -24], c: [-8, -26], m: [-12, -24], tipo: "puno" }, gordo: 1.6, martillo: { ang: 150, cara: 1, una: true, mano: "L", detras: true }, bL: { h: [-4, -23], c: [-7, -20], m: [-9, -18], tipo: "agarre" } }, "Pulso: frena", "Frena en seco, planta los pies y echa atrás el brazo, que ya empieza a hincharse.");
const PUL_HINCHA: PoseH = con(PUL_ARMA, { gordo: 2.4, C: [-1, -8], N: [-4, -28], cab: [0, -33], ancho: 13, onda: 1 }, "Pulso: se hincha", "El brazo se le hincha el triple mientras tiembla de fuerza.");
const PUL_DA: PoseH = con(PUM_DA, { bD: { h: [5, -26], c: [15, -28], m: [26, -29], tipo: "puno" }, bL: { h: [3, -24], c: [-3, -21], m: [-6, -19], tipo: "agarre" }, bLDelante: false, gordo: 2.6, martillo: { ang: 150, cara: 1, una: true, mano: "L", detras: true }, efectos: (g) => { trazo([22, -29], [36, -29], 4)(g); } }, "Pulso", "¡El puñetazo de las apuestas de fuerza! El brazo hinchado sale disparado con todo el peso detrás.");
const PUL_SIGUE: PoseH = con(PUL_DA, { gordo: 1.6, onda: 2, efectos: undefined }, "Pulso: se deshincha", "El brazo se deshincha poco a poco, temblando.");

/* La burla: se rasca detrás de la oreja con el pie o se sacude como un perro mojado (sin efecto) */
const RASCA_A: PoseH = con(SENTADO_PERRO, { cab: [1, -32], inc: -22, pD: pz([-4, -4], [2, -18], [5, -24]), sombrero: { ang: -22, punta: [-2, 0] } }, "Burla: se rasca", "Sentado, se rasca detrás de la oreja con el pie, como un perro.");
const RASCA_B: PoseH = con(RASCA_A, { pD: pz([-4, -4], [1, -16], [4, -21]) }, "Burla: se rasca B", "Y otra vez.");
const SACUDE_A: PoseH = con(GUARDIA, { N: [-4, -29], cab: [-1, -34], inc: -20, onda: 3.2, ancho: 13.5, martillo: { ang: 0, cara: 1, una: true, suelto: [8, -3] }, bD: { h: [2, -22], c: [-3, -24], m: [-7, -22], tipo: "abierta" }, bL: { h: [-3, -22], c: [-9, -21], m: [-13, -18], tipo: "abierta" }, capa: [5, -3], sombrero: { ang: -24, punta: [5, 0] }, efectos: (g) => gotas(g, [-2, -26], 4, 20) }, "Burla: se sacude", "Se sacude como un perro mojado: la masa se retuerce hacia un lado...");
const SACUDE_B: PoseH = con(SACUDE_A, { N: [4, -29], cab: [8, -34], inc: 20, bD: { h: [4, -22], c: [10, -24], m: [14, -22], tipo: "abierta" }, bL: { h: [1, -22], c: [6, -21], m: [10, -18], tipo: "abierta" }, capa: [-5, -3], sombrero: { ang: 10, punta: [-5, 0] }, efectos: (g) => gotas(g, [2, -26], 4, 20) }, "Burla: se sacude B", "...y hacia el otro, salpicando gotas.");

/* Levantarse con golpe (activo 8-12): se incorpora barriendo a los dos lados con el martillo */
const LEV_BARRE: PoseH = con(MAB_DA, { C: [0, -5], ancho: 16, efectos: (g) => { arcoGolpe([0, -8], 24, 32, -170, -10)(g); arcoGolpe([0, -8], 24, 32, 190, 350)(g); } }, "Levantarse: barre", "Se levanta de un salto barriendo con el martillo a los dos lados.");

const GOLPES_SUELO: Partial<Record<IdGolpe, Clave[]>> = {
  ligero: [[0, PUM_ARMA], [5, PUM_DA], [9, PUM_SIGUE], [14, GUARDIA]],
  medio: [[0, ma(GUARDIA, MED_ARMA, 0.5)], [4, MED_ARMA], [10, MED_DA], [14, MED_SIGUE], [22, ma(MED_SIGUE, GUARDIA)], [27, GUARDIA]],
  fuerte: [[0, ma(GUARDIA, PREPARA, 0.5)], [4, PREPARA], [11, CARGA], [16, MARTILLO_ARRIBA], [18, IMPACTO], [26, REBOTE], [38, ma(REBOTE, GUARDIA)], [44, GUARDIA]],
  ligero_abajo: [[0, LAB_ARMA], [4, LAB_DA], [8, ma(LAB_DA, AGACHADO)], [12, AGACHADO]],
  medio_abajo: [[0, ma(AGACHADO, MAB_ARMA)], [3, MAB_ARMA], [9, MAB_DA], [13, MAB_SIGUE], [21, AGACHADO]],
  fuerte_abajo: [[0, ma(GUARDIA, BAR_ALZA)], [4, BAR_ALZA], [11, BAR_ALZA], [14, BAR_CAE], [17, BAR_PLAF], [27, BAR_DESPEGA], [36, AGACHADO], [42, GUARDIA]],
  ligero_arriba: [[0, LAR_ARMA], [4, LAR_DA], [8, ma(LAR_DA, GUARDIA)], [12, GUARDIA]],
  medio_arriba: [[0, ma(GUARDIA, MAR_ARMA)], [3, MAR_ARMA], [9, MAR_DA], [11, MAR_SIGUE], [19, ma(MAR_SIGUE, GUARDIA)], [25, GUARDIA]],
  antiaereo: [[0, ma(GUARDIA, AA_ARMA)], [4, AA_ARMA], [10, AA_ARMA], [14, AA_SUBE], [16, AA_ARRIBA], [26, ma(AA_ARRIBA, GUARDIA)], [38, GUARDIA]],
  carrera: [[0, PANZA_LANZA], [6, PANZA_DESLIZA], [20, BAR_DESPEGA], [27, AGACHADO], [31, GUARDIA]],
  esp_k_pulso: [[0, PUL_ARMA], [6, PUL_HINCHA], [14, PUL_DA], [20, PUL_SIGUE], [32, ma(PUL_SIGUE, GUARDIA)], [38, GUARDIA]],
  levantarse: [[0, DESPEGA], [6, LEV_BARRE], [14, AGACHADO], [22, INCORPORA], [26, GUARDIA]],
};

/* ---------- Aéreos ----------
   Medio y Fuerte con el martillo; Ligero con el cuerpo. Cada uno con anticipación, golpe con su trazo y seguimiento;
   los de Ligero se recuperan hacia la pose del salto que toca según la velocidad (como los de Cassius) */
const A = (nombre: string, texto: string, c: Partial<PoseH>): PoseH => ({ ...CUMBRE, nombre, texto, efectos: undefined, ...c });
const BR = (h: V, c: V, m: V, tipo: BrazoH["tipo"] = "agarre"): BrazoH => ({ h, c, m, tipo });

/* Neutro Medio (activo 7-14): una vuelta entera con el martillo a su alrededor */
const ANE_ARMA = A("Vuelta: arma", "Se encoge con el martillo detrás, a dos manos.", { ancho: 12, bD: BR([-2, -27], [-8, -26], [-11, -22]), bL: BR([-4, -27], [-9, -25], [-7, -22]), martillo: { ang: 170, cara: -1, detras: true }, cara: { ceno: true } });
const ANE_A = A("Vuelta", "El martillo pasa por delante, a la altura de la barriga, y él gira detrás.", { bD: BR([3, -26], [10, -24], [14, -21]), bL: BR([1, -26], [7, -24], [10, -21]), martillo: { ang: 10, cara: 1 }, cara: { ceno: true }, efectos: arcoGolpe([0, -26], 20, 30, 150, 30) });
const ANE_B = A("Vuelta B", "Y sigue por encima, por detrás de la cabeza.", { bD: BR([0, -30], [2, -38], [-1, -44]), bL: BR([-2, -30], [-1, -38], [-4, -42]), martillo: { ang: -140, cara: 1, detras: true }, cara: { ceno: true }, efectos: arcoGolpe([0, -28], 20, 30, -30, -150) });

/* Adelante Medio (activo 9-13): martillazo de frente en el aire */
const AAD_ARMA = A("Martillazo aéreo: arma", "Levanta el martillo por encima de la cabeza, echándose atrás.", { N: [-2, -32], cab: [2, -37], inc: -10, bD: BR([0, -30], [-2, -40], [-6, -47]), bL: BR([-2, -30], [-4, -39], [-7, -44]), martillo: { ang: -150, cara: 1, detras: true }, cara: { ceno: true } });
const AAD_DA = A("Martillazo aéreo", "Lo baja de frente con todo el cuerpo detrás: el hierro pasa por delante, de arriba abajo.", { N: [4, -31], cab: [9, -34], inc: 18, bD: BR([5, -28], [12, -29], [17, -27]), bL: BR([3, -28], [9, -29], [13, -27]), martillo: { ang: 30, cara: 1 }, cara: { ceno: true }, efectos: arcoGolpe([4, -32], 22, 32, -80, 40) });
const AAD_SIGUE = A("Martillazo aéreo: sigue", "El martillo le arrastra hacia abajo y la masa se le dobla encima.", { N: [5, -29], cab: [10, -31], inc: 30, onda: 1.2, bD: BR([5, -26], [10, -20], [12, -14]), bL: BR([3, -26], [8, -20], [9, -15]), martillo: { ang: 80, cara: 1 } });

/* Atrás Medio (activo 7-10): culazo de masa hacia atrás */
const AAT_ARMA = A("Culazo: se encoge", "Se hace una bola, mirando atrás de reojo.", { ancho: 11.5, N: [2, -31], cab: [6, -36], inc: 8, pL: pz([3, -12], [8, -9], [12, -10]), pD: pz([-3, -12], [2, -9], [5, -9]) });
const AAT_DA = A("Culazo", "Suelta la masa del trasero hacia atrás de golpe, como un saco: la mitad de abajo se le estira hacia el rival.", { C: [-9, -14], N: [3, -30], cab: [8, -33], inc: 14, ancho: 13, panza: -1, pL: pz([-6, -14], [-1, -8], [3, -8]), pD: pz([-10, -14], [-6, -8], [-3, -7]), bD: BR([4, -26], [10, -30], [14, -33], "abierta"), bL: BR([2, -26], [8, -30], [11, -34], "abierta"), efectos: trazo([-20, -18], [-31, -18], 3) });
const AAT_SIGUE = A("Culazo: rebota", "La masa rebota de vuelta y tiembla.", { onda: 2 });

/* Arriba Medio (activo 7-11): el martillo hacia arriba, por encima de la cabeza */
const AAR_ARMA = A("Martillo arriba: arma", "Baja el martillo delante para coger impulso.", { bD: BR([3, -26], [8, -20], [11, -15]), bL: BR([1, -26], [6, -20], [8, -16]), martillo: { ang: 60, cara: 1 }, cara: { ceno: true } });
const AAR_DA = A("Martillo arriba", "Lo sube de delante a arriba con los brazos estirados: el hierro barre por encima de la cabeza.", { N: [0, -34], cab: [3, -40], inc: -10, ancho: 11, bD: BR([2, -32], [4, -42], [5, -50]), bL: BR([0, -32], [2, -41], [2, -47]), martillo: { ang: -95, cara: -1, detras: true }, cara: { ceno: true }, efectos: arcoGolpe([0, -40], 22, 32, -10, -120) });
const AAR_SIGUE = A("Martillo arriba: sigue", "El martillo sigue hacia atrás.", { bD: BR([-1, -31], [-5, -40], [-10, -44]), bL: BR([-3, -31], [-7, -39], [-11, -41]), martillo: { ang: -160, cara: -1, detras: true } });

/* Abajo Medio (activo 11-15): martillo en picado, por debajo de los pies */
const AAB_ARMA = A("Picado: arma", "Sube el martillo por encima de la cabeza, encogiendo las piernas.", { bD: BR([1, -30], [3, -40], [1, -48]), bL: BR([-1, -30], [1, -39], [-1, -45]), martillo: { ang: -100, cara: 1, detras: true }, pL: pz([3, -12], [8, -9], [12, -10]), pD: pz([-3, -12], [1, -8], [5, -8]), cara: { ceno: true } });
const AAB_DA = A("Picado", "Lo clava hacia abajo entre los pies con los brazos estirados: el hierro por debajo de él.", { C: [0, -16], N: [2, -36], cab: [6, -40], inc: 26, ancho: 11, bD: BR([3, -30], [5, -20], [6, -12]), bL: BR([1, -30], [3, -20], [3, -13]), martillo: { ang: 88, cara: 1 }, pL: pz([3, -16], [9, -12], [13, -14]), pD: pz([-3, -16], [-7, -12], [-4, -10], -1), cara: { ceno: true }, efectos: trazo([7, 4], [7, 14], 3) });
const AAB_SIGUE = A("Picado: sigue", "El martillo tira de él hacia abajo.", { C: [0, -14], N: [1, -34], cab: [5, -38], inc: 18, bD: BR([3, -28], [5, -19], [5, -11]), bL: BR([1, -28], [3, -19], [2, -12]), martillo: { ang: 95, cara: 1 }, onda: 1 });

/* Ligeros: con el cuerpo */
/* en los de Ligero el martillo va atrás, colgando de una mano, para que no tape el golpe del cuerpo */
const ATRAS_UNA = { ang: 150, cara: 1, una: true, detras: true } as const;
const ANL_ARMA = A("Se infla: encoge", "Se encoge un instante.", { ancho: 10, N: [0, -30], cab: [3, -35], martillo: ATRAS_UNA, bD: BR([1, -26], [-3, -22], [-6, -20]) });
const ANL_DA = A("Se infla", "Se infla de golpe en todas direcciones, como un globo, con los brazos y las piernas fuera: un empujón de masa.", { ancho: 21, panza: 2, N: [0, -35], cab: [4, -41], bD: BR([6, -25], [15, -26], [21, -25], "abierta"), bL: BR([-6, -25], [-15, -26], [-21, -25], "abierta"), pL: pz([5, -12], [11, -6], [16, -6]), pD: pz([-5, -12], [-11, -6], [-6, -4], -1), martillo: { ang: 0, cara: 1, una: true, suelto: [24, -28] }, efectos: (g) => { vibra(g, [0, -26], 22); } });
const AAL_DA = A("Puñetazo aéreo", "Un puñetazo de masa hacia delante.", { bL: BR([4, -24], [15, -25], [25, -25], "puno"), bLDelante: true, cara: { ceno: true }, martillo: ATRAS_UNA, bD: BR([1, -26], [-3, -22], [-6, -20]), efectos: trazo([20, -25], [30, -25], 2) });
const ATL_DA = A("Codazo de masa", "Echa atrás el codo de masa sin mirar.", { bD: BR([-2, -25], [-12, -25], [-19, -23], "puno"), bL: BR([2, -26], [8, -22], [11, -20]), martillo: { ang: 60, cara: 1, una: true, mano: "L" }, efectos: trazo([-16, -24], [-26, -24], 2) });
const ARL_DA = A("Cabezazo", "Se estira de cabeza hacia arriba: el sombrero por delante.", { N: [1, -36], cab: [3, -43], inc: -20, ancho: 10, martillo: { ang: 110, cara: 1, una: true }, bD: BR([2, -30], [7, -27], [11, -25], "abierta"), bL: BR([-2, -30], [-7, -27], [-11, -25], "abierta"), sombrero: { ang: -6, punta: [0, -4] }, efectos: trazo([2, -66], [2, -76], 2) });
const ABL_DA = A("Pisotón de rana", "Estira de golpe las dos patas de rana hacia abajo.", { C: [0, -12], martillo: ATRAS_UNA, bD: BR([1, -26], [-3, -22], [-6, -20]), pL: pz([3, -12], [4, -2], [9, -1]), pD: pz([-3, -12], [-3, -2], [2, -1], -1), efectos: trazo([3, 2], [3, 10], 2) });

/* Fuertes */
const MOL_A = A("Molinete", "Hace girar el martillo a su alrededor a dos manos: delante...", { bD: BR([3, -26], [11, -24], [15, -22]), bL: BR([1, -26], [8, -24], [11, -21]), martillo: { ang: 0, cara: 1 }, cara: { ceno: true }, efectos: arcoGolpe([0, -28], 22, 34, 120, 0) });
const MOL_B = A("Molinete: arriba", "...arriba...", { bD: BR([1, -30], [3, -40], [3, -47]), bL: BR([-1, -30], [1, -39], [0, -44]), martillo: { ang: -90, cara: 1, detras: true }, cara: { ceno: true }, efectos: arcoGolpe([0, -30], 22, 34, 30, -90) });
const MOL_C = A("Molinete: atrás", "...detrás...", { bD: BR([-2, -27], [-9, -26], [-13, -23]), bL: BR([-4, -27], [-10, -25], [-12, -22]), martillo: { ang: 180, cara: 1, detras: true }, cara: { ceno: true }, efectos: arcoGolpe([0, -28], 22, 34, -60, -180) });
const MOL_D = A("Molinete: abajo", "...y por debajo.", { bD: BR([1, -24], [3, -16], [3, -10]), bL: BR([-1, -24], [1, -16], [0, -11]), martillo: { ang: 90, cara: 1 }, cara: { ceno: true }, efectos: arcoGolpe([0, -26], 22, 34, -150, -270) });
const AADF_DA = A("Gran martillazo aéreo", "El martillazo de suelo en el aire: lo baja por encima de la cabeza con todo el peso, de arriba abajo por delante.", { N: [5, -30], cab: [10, -32], inc: 26, ancho: 13, bD: BR([6, -27], [13, -25], [17, -20]), bL: BR([4, -27], [11, -25], [14, -21]), martillo: { ang: 50, cara: 1 }, cara: { ceno: true }, efectos: arcoGolpe([4, -34], 24, 36, -100, 50) });
const ATF_ARMA = A("Martillazo atrás: arma", "Cruza el martillo por delante del cuerpo.", { bD: BR([3, -26], [9, -27], [13, -31]), bL: BR([1, -26], [7, -27], [10, -30]), martillo: { ang: -10, cara: -1 }, cara: { ceno: true } });
const ATF_DA = A("Martillazo atrás", "Lo lanza hacia atrás de un giro, sin mirar: el hierro barre detrás de él.", { N: [-3, -31], cab: [1, -36], inc: -6, bD: BR([-2, -27], [-11, -28], [-18, -27]), bL: BR([-4, -27], [-12, -27], [-15, -26]), martillo: { ang: 182, cara: -1, detras: true }, cara: { ceno: true }, efectos: arcoGolpe([-2, -30], 24, 34, 120, 220) });
const ARF_DA = A("Martillo arriba a dos manos", "Lo empuja hacia arriba con los brazos estirados del todo, estirándose entero.", { N: [0, -38], cab: [2, -44], inc: -8, ancho: 9.5, bD: BR([2, -35], [3, -46], [3, -56]), bL: BR([0, -35], [1, -45], [0, -53]), martillo: { ang: -90, cara: 1, detras: true }, pL: pz([2, -10], [3, -2], [7, -1]), pD: pz([-2, -10], [-3, -2], [1, -1], -1), cara: { ceno: true }, efectos: trazo([3, -84], [3, -96], 3) });
const ABF_DA = A("Cae como una piedra", "Cae en picado con el martillo por delante y la masa apretada encima, como una roca.", { C: [0, -18], N: [1, -36], cab: [5, -39], inc: 30, ancho: 12, bD: BR([3, -30], [5, -21], [6, -14]), bL: BR([1, -30], [3, -21], [3, -15]), martillo: { ang: 90, cara: 1 }, pL: pz([3, -18], [9, -15], [13, -17]), pD: pz([-3, -18], [-8, -15], [-5, -12], -1), capa: [0, -10], cara: { ceno: true }, efectos: (g) => { trazo([7, 4], [7, 16], 3)(g); rayas(g, [[q(-8, -44), q(-8, -56)], [q(12, -44), q(12, -56)]]); } });

const GOLPES_AIRE: Partial<Record<IdGolpe, Clave[]>> = {
  aire_neutro: [[0, ANE_ARMA], [7, ANE_A], [10, ANE_B], [13, ANE_A], [18, ma(ANE_A, CUMBRE)], [24, CUMBRE]],
  aire_adelante: [[0, AAD_ARMA], [9, AAD_DA], [13, AAD_SIGUE], [20, ma(AAD_SIGUE, CUMBRE)], [26, CUMBRE]],
  aire_atras: [[0, AAT_ARMA], [7, AAT_DA], [11, AAT_SIGUE], [18, CUMBRE]],
  aire_arriba: [[0, AAR_ARMA], [7, AAR_DA], [11, AAR_SIGUE], [18, ma(AAR_SIGUE, CUMBRE)], [23, CUMBRE]],
  aire_abajo: [[0, AAB_ARMA], [11, AAB_DA], [16, AAB_SIGUE], [24, ma(AAB_SIGUE, CUMBRE)], [30, CUMBRE]],
  aire_neutro_l: [[0, ANL_ARMA], [4, ANL_DA], [9, con(ANL_DA, { efectos: undefined }, "Se infla: sigue")]],
  aire_adelante_l: [[0, ma(CUMBRE, ANL_ARMA)], [4, AAL_DA], [8, con(AAL_DA, { efectos: undefined }, "Puñetazo aéreo: sigue")]],
  aire_atras_l: [[0, ma(CUMBRE, ANL_ARMA)], [4, ATL_DA], [8, con(ATL_DA, { efectos: undefined }, "Codazo de masa: sigue")]],
  aire_arriba_l: [[0, ANL_ARMA], [4, ARL_DA], [8, con(ARL_DA, { efectos: undefined }, "Cabezazo: sigue")]],
  aire_abajo_l: [[0, con(ANL_ARMA, { pL: pz([3, -12], [8, -9], [12, -10]), pD: pz([-3, -12], [1, -8], [5, -8]) })], [5, ABL_DA], [10, con(ABL_DA, { efectos: undefined }, "Pisotón de rana: sigue")]],
  aire_neutro_f: [[0, ANE_ARMA], [10, MOL_A], [13, MOL_B], [16, MOL_C], [19, MOL_D], [22, ma(MOL_D, CUMBRE)], [30, CUMBRE]],
  aire_adelante_f: [[0, AAD_ARMA], [13, AADF_DA], [17, AAD_SIGUE], [26, ma(AAD_SIGUE, CUMBRE)], [34, CUMBRE]],
  aire_atras_f: [[0, ATF_ARMA], [12, ATF_DA], [17, ma(ATF_DA, CUMBRE)], [28, CUMBRE]],
  aire_arriba_f: [[0, AAR_ARMA], [11, ARF_DA], [17, ma(ARF_DA, CUMBRE)], [28, CUMBRE]],
  aire_abajo_f: [[0, AAB_ARMA], [12, ABF_DA], [30, AAB_SIGUE], [38, CUMBRE]],
};
/* La pose libre del salto según la velocidad vertical (la que dibuja el estado «aire») */
export const poseAireLibre = (vy: number): PoseH => (vy < -2.2 ? SUBE : vy < -0.9 ? mezclaH(SUBE, CUMBRE, 0.5) : vy <= 0.9 ? CUMBRE : vy <= 2.2 ? mezclaH(CUMBRE, CAE, 0.5) : CAE);
/* Desde qué tiempo (en los datos sin ritmo) se recupera cada aéreo ligero hacia la pose libre del salto */
const RECUPERA_AIRE: Partial<Record<IdGolpe, number>> = { aire_neutro_l: 11, aire_adelante_l: 10, aire_atras_l: 10, aire_arriba_l: 10, aire_abajo_l: 12 };
const RECUPERA_EN = 7;

/* ---------- Especiales ---------- */

/* Tragar (activo 6-11): la masa se abre por delante y engulle; no tiene boca: se abre un hueco en la barriga */
const hueco = (c: V, r: number) => (g: CanvasRenderingContext2D) => {
  const p = q(c[0], c[1]);
  g.fillStyle = "#173019"; g.beginPath(); g.ellipse(p[0], p[1], r * 0.6, r, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = HOO.slimeS; g.fillRect(Math.round(p[0] - r * 0.6), Math.round(p[1] - r), 1, Math.round(r * 2));
};
const TRA_ABRE: PoseH = con(GUARDIA, { C: [0, -8], N: [2, -29], cab: [5, -35], inc: 4, ancho: 13.5, panza: 3, cara: { ceno: true }, bL: BR([-1, -23], [4, -26], [8, -30], "abierta"), bD: { h: [4, -22], c: [7, -18], m: [8, -14], tipo: "agarre" }, martillo: { ang: 150, cara: 1, una: true, detras: true }, efectos: hueco([11, -18], 4) }, "Tragar: se abre", "La masa se le abre por delante en un hueco oscuro: se prepara para engullir.");
const TRA_ENGULLE: PoseH = con(TRA_ABRE, { C: [3, -8], N: [8, -28], cab: [12, -33], inc: 12, ancho: 14.5, panza: 5, bL: BR([5, -24], [14, -27], [22, -26], "abierta"), bLDelante: true, efectos: (g) => { hueco([16, -18], 7)(g); trazo([20, -18], [28, -18], 3)(g); } }, "Tragar", "Se lanza hacia delante con la masa abierta y los brazos rodeando: engulle lo que tenga delante.");
const TRA_CIERRA: PoseH = con(GUARDIA, { onda: 2, cara: { ceno: true } }, "Tragar: se cierra", "La masa se cierra de golpe y tiembla.");
const TRAGADO_A: PoseH = con(GUARDIA, { ancho: 15, panza: 3, panzaLlena: 1, cara: { ceno: true } }, "Lo tiene dentro", "Con el rival dentro, la barriga hinchada y su sombra a la vista.");
const TRAGADO_B: PoseH = con(masaK(TRAGADO_A, -0.1), { onda: 1.6 }, "Lo mastica", "Lo mastica apretando la masa: se aplasta y tiembla.");
const ESC_CARGA: PoseH = con(masaK(TRAGADO_A, -0.12), { N: [-3, -27], cab: [0, -32], inc: -10 }, "Escupe: coge aire", "Se echa atrás, apretando la barriga.");
const ESC_DA: PoseH = con(TRAGADO_A, { C: [2, -8], N: [8, -28], cab: [12, -32], inc: 14, panzaLlena: 0.3, ancho: 12.5, bL: BR([5, -24], [12, -22], [18, -20], "abierta"), bLDelante: true, efectos: (g) => { gotas(g, [16, -22], 5, 14); trazo([18, -20], [30, -20], 3)(g); } }, "Escupe", "Lo escupe de un empujón de barriga, con un chorro de gotas.");
const ESC_ARRIBA: PoseH = con(ESC_DA, { C: [0, -9], N: [1, -34], cab: [3, -41], inc: -30, bL: BR([2, -30], [5, -40], [6, -48], "abierta"), efectos: (g) => { gotas(g, [2, -46], 5, 12); trazo([3, -50], [3, -62], 3)(g); } }, "Escupe arriba", "Lo escupe hacia arriba, estirándose.");

/* Hechizo de mentira (activo 28-31): los gestos de un conjuro que no conjura nada, y martillazo */
const chispa = (c: V) => (g: CanvasRenderingContext2D) => {
  const p = q(c[0], c[1]);
  for (const [dx, dy] of [[0, -3], [3, 0], [0, 3], [-3, 0]] as V[]) rect(g, p[0] + dx, p[1] + dy, 1, 1, "#fff3c4");
  rect(g, p[0], p[1], 1, 1, "#ffffff");
};
// la mano que conjura, por delante y por encima del morro (sobre la cabeza no se leía: verde oscuro sobre verde)
const HEC_A: PoseH = con(GUARDIA, { N: [-1, -31], cab: [2, -37], inc: -12, bL: BR([2, -26], [12, -33], [19, -42], "abierta"), bLDelante: true, efectos: chispa([22, -46]) }, "Hechizo: gesto", "Alza la mano con los dedos abiertos, muy serio, como un mago de verdad.");
const HEC_B: PoseH = con(GUARDIA, { N: [0, -31], cab: [3, -37], inc: -6, onda: 1, bL: BR([2, -25], [13, -27], [22, -31], "abierta"), bLDelante: true, efectos: chispa([25, -34]) }, "Hechizo: otro gesto", "Hace otro gesto, más amplio, removiendo el aire.");
const HEC_NADA: PoseH = con(GUARDIA, { N: [1, -29], cab: [5, -34], inc: 16, bL: BR([3, -23], [12, -24], [19, -26], "abierta"), bLDelante: true, efectos: (g) => { const p = q(20, -30); g.fillStyle = "#8a8496"; g.fillRect(p[0], p[1], 2, 2); g.fillRect(p[0] + 2, p[1] - 3, 1, 1); } }, "Hechizo: nada", "Se mira la mano: no ha pasado nada. Solo un hilillo de humo.");
const HEC_ALZA: PoseH = con(MARTILLO_ARRIBA, { efectos: undefined }, "Hechizo: martillo", "Así que alza el martillo de golpe.");
const HEC_DA: PoseH = con(IMPACTO, { nombre: "Hechizo: martillazo", texto: "Y remata con un martillazo, que eso sí sabe hacerlo." });

/* Estirarse hacia arriba (activo 8-14 y 18-20): la recuperación; la masa se estira como un chicle */
const EST_ENCOGE: PoseH = con(IMPULSO, { cara: { ceno: true } }, "Estirarse: se encoge", "Se aplasta para coger impulso.");
const EST_ESTIRA: PoseH = {
  nombre: "Estirarse", texto: "Se estira hacia arriba como un chicle, con el brazo por delante para agarrar lo que toque.",
  C: [0, -10], N: [0, -52], cab: [2, -58], inc: -10, ancho: 6.5, cara: { ceno: true },
  // el brazo que agarra pasa por detrás de la cabeza y la mano asoma por encima del sombrero (por delante lo cruzaba)
  bL: BR([1, -50], [3, -70], [4, -88], "abierta"), bD: { h: [-1, -48], c: [-4, -56], m: [-5, -64], tipo: "agarre" },
  pL: pz([2, -10], [2, -2], [6, -1]), pD: pz([-2, -10], [-2, -2], [2, -1], -1),
  capa: [0, 6], sombrero: { ang: -4, punta: [0, -4] }, martillo: { ang: -95, cara: 1, una: true, detras: true },
  efectos: trazo([4, -92], [4, -102], 2),
};
const EST_ARRIBA: PoseH = con(EST_ESTIRA, { N: [0, -46], cab: [3, -52], ancho: 8, bL: BR([1, -44], [4, -62], [6, -80], "puno"), efectos: undefined }, "Estirarse: arriba", "Arriba del todo, la masa se recoge con lo que haya cogido.");

/* Entrar en furia: se hincha y tiembla (no tiene boca: el rugido es la masa) */
const FUR_HINCHA: PoseH = con(masaK(GUARDIA_FURIA, -0.12), { ancho: 15 }, "Furia: se hincha", "Se aplasta y se hincha, apretando el martillo.");
const FUR_RUGE: PoseH = con(GUARDIA_FURIA, { N: [0, -33], cab: [3, -40], inc: -14, ancho: 16, panza: 3, onda: 2.2, bD: BR([4, -26], [11, -32], [13, -40]), bL: BR([-2, -27], [-10, -32], [-14, -38], "puno"), martillo: { ang: -80, cara: 1, una: true }, efectos: (g) => vibra(g, [0, -26], 18) }, "Furia", "Se hincha entero con el martillo en alto y tiembla de rabia: la furia.");
/* Magia salvaje 2: teletransporte (se deshace en un charco que burbujea y aparece al otro lado) */
const TELE_A: PoseH = con(AGAZAPA, { cara: { ceno: true }, onda: 2 }, "Teletransporte: se deshace", "Se deshace en un charco que burbujea...");
/* Magia salvaje 4: el martillo arrojadizo */
const LAN_ARMA: PoseH = con(MED_ARMA, { nombre: "Lanza el martillo: arma", texto: "Echa el martillo atrás a dos manos para lanzarlo." });
const LAN_SUELTA: PoseH = con(MED_DA, { martillo: undefined, bD: { h: [6, -24], c: [13, -27], m: [19, -30], tipo: "abierta" }, bL: BR([4, -25], [10, -28], [15, -31], "abierta"), efectos: undefined }, "Lanza el martillo", "Lo suelta de un barrido: el martillo sale girando.");
const LAN_ESPERA: PoseH = con(GUARDIA, { martillo: undefined, bD: { h: [4, -22], c: [10, -24], m: [15, -27], tipo: "abierta" }, bL: BR([-2, -23], [3, -17], [7, -16], "abierta"), cara: { ceno: true } }, "Espera el martillo", "Espera con la mano tendida a que vuelva.");

/* La definitiva, Furia total */
const DEF_SALTA: PoseH = con(SUBE, { cara: { ceno: true }, bD: BR([2, -34], [2, -45], [0, -53]), bL: BR([0, -34], [0, -44], [-3, -50]), martillo: { ang: -110, cara: 1, detras: true } }, "Furia total: salta", "Salta con el martillo en alto, a dos manos, hinchado de rabia.");
const DEF_CAE: PoseH = con(AAB_DA, { nombre: "Furia total: cae", texto: "Cae con el martillo por delante, a plomo." });
const DEF_IMPACTO: PoseH = con(IMPACTO, { nombre: "Furia total: impacto", texto: "¡Golpea el suelo! La onda recorre toda la plataforma.", efectos: (g, m) => { esquirlas(g, m.golpe); esquirlas(g, [m.golpe[0] - 30, m.golpe[1]]); rayas(g, [[q(-40, -2), q(-60, -2)], [q(60, -2), q(80, -2)]]); } });

/* ---------- Agarres ---------- */

const AGA_ALCANZA: PoseH = con(GUARDIA, { C: [2, -8], N: [7, -28], cab: [11, -33], inc: 10, ancho: 12, bL: BR([5, -24], [15, -25], [25, -25], "abierta"), bLDelante: true, bD: { h: [6, -22], c: [14, -22], m: [22, -22], tipo: "abierta" }, martillo: { ang: 180, cara: 1, una: true, suelto: [-10, -3] }, cara: { ceno: true } }, "Agarre: alcanza", "Estira los dos brazos de masa, más largos que los de nadie, para agarrar.");
const AGA_FALLA: PoseH = con(AGA_ALCANZA, { onda: 1.6, bL: BR([5, -24], [12, -24], [18, -23], "puno"), bD: { h: [6, -22], c: [11, -21], m: [16, -20], tipo: "puno" }, cara: {} }, "Agarre: falla", "Los brazos vuelven vacíos como un chicle.");
const SUJETA: PoseH = con(AGA_ALCANZA, { bL: BR([5, -24], [11, -26], [16, -28], "agarre"), bD: { h: [6, -22], c: [11, -20], m: [16, -18], tipo: "agarre" } }, "Sujeta", "Lo tiene sujeto con las dos manos de masa.");
const LAN_DELANTE: PoseH = con(MED_DA, { martillo: { ang: 180, cara: 1, una: true, suelto: [-10, -3] }, bL: BR([4, -25], [12, -29], [19, -32], "abierta"), bLDelante: true, bD: { h: [6, -24], c: [13, -27], m: [19, -30], tipo: "abierta" }, efectos: trazo([22, -32], [34, -36], 3) }, "Lanzar adelante", "Lo empuja de un barrigazo hacia delante.");
const LAN_ATRAS_SUBE: PoseH = con(SUJETA, { N: [2, -31], cab: [4, -37], inc: -12, bL: BR([2, -28], [4, -38], [2, -46], "agarre"), bD: { h: [1, -27], c: [3, -37], m: [1, -44], tipo: "agarre" } }, "Lanzar atrás: lo levanta", "Lo levanta por encima de la cabeza.");
const LAN_ATRAS: PoseH = con(LAN_ATRAS_SUBE, { N: [-4, -31], cab: [-1, -36], inc: -20, bL: BR([-2, -28], [-9, -34], [-15, -36], "abierta"), bD: { h: [-3, -27], c: [-10, -32], m: [-16, -33], tipo: "abierta" }, efectos: arcoGolpe([-2, -34], 16, 24, -60, -180) }, "Lanzar atrás", "Y lo tira por encima del hombro hacia atrás.");
const LAN_ARRIBA: PoseH = con(LAN_ATRAS_SUBE, { N: [1, -36], cab: [3, -42], ancho: 10, bL: BR([2, -33], [4, -44], [4, -54], "abierta"), bD: { h: [0, -32], c: [2, -43], m: [1, -52], tipo: "abierta" }, efectos: trazo([3, -60], [3, -72], 3) }, "Lanzar arriba", "Lo lanza hacia arriba estirándose entero.");
const LAN_ABAJO_ALZA: PoseH = con(MARTILLO_ARRIBA, { nombre: "Lanzar abajo: el martillo", texto: "Lo suelta en el suelo y alza el martillo.", efectos: undefined });
const LAN_ABAJO: PoseH = con(IMPACTO, { nombre: "Lanzar abajo", texto: "Martillazo contra el suelo, sobre el rival." });
const AG_GOLPE: PoseH = con(SUJETA, { N: [9, -28], cab: [13, -32], inc: 18, onda: 1, cara: { ceno: true } }, "Agarrado: cabezazo", "Le da un cabezazo blando con el sombrero.");
const AG_APRIETA: PoseH = con(SUJETA, { ancho: 14, bL: BR([5, -24], [12, -28], [15, -30], "agarre"), bD: { h: [6, -22], c: [12, -18], m: [15, -16], tipo: "agarre" }, onda: 1.6, cara: { ceno: true } }, "Agarrado: aprieta", "Lo estruja con la masa.");

const GOLPES_KIT: Partial<Record<IdGolpe, Clave[]>> = {
  esp_neutral: [[0, ma(GUARDIA, TRA_ABRE)], [3, TRA_ABRE], [6, TRA_ENGULLE], [12, TRA_CIERRA], [24, GUARDIA]],
  esp_k_escupe: [[0, ESC_CARGA], [3, ESC_DA], [12, ma(ESC_DA, GUARDIA)], [18, GUARDIA]],
  esp_k_escupe_arriba: [[0, ESC_CARGA], [3, ESC_ARRIBA], [12, ma(ESC_ARRIBA, GUARDIA)], [18, GUARDIA]],
  esp_k_escupe_atras: [[0, ESC_CARGA], [4, ESC_DA], [13, ma(ESC_DA, GUARDIA)], [19, GUARDIA]],
  esp_lado: [[0, HEC_A], [8, HEC_B], [16, HEC_NADA], [22, HEC_ALZA], [28, HEC_DA], [34, REBOTE], [44, ma(REBOTE, GUARDIA)], [48, GUARDIA]],
  esp_arriba: [[0, EST_ENCOGE], [6, EST_ESTIRA], [16, EST_ARRIBA], [26, CUMBRE]],
  esp_abajo: [[0, FUR_HINCHA], [10, FUR_RUGE], [30, GUARDIA_FURIA]],
  esp_k_tele: [[0, TELE_A], [8, TELE_A], [12, ma(TELE_A, GUARDIA_FURIA)], [16, GUARDIA_FURIA]],
  esp_k_lanza: [[0, LAN_ARMA], [10, LAN_SUELTA], [17, LAN_ESPERA]],
  agarre: [[0, ma(GUARDIA, AGA_ALCANZA)], [4, AGA_ALCANZA], [10, AGA_FALLA], [20, GUARDIA]],
  lanzar_adelante: [[0, SUJETA], [6, ma(SUJETA, MED_ARMA)], [10, LAN_DELANTE], [20, GUARDIA]],
  lanzar_atras: [[0, SUJETA], [5, LAN_ATRAS_SUBE], [12, LAN_ATRAS], [22, GUARDIA]],
  lanzar_arriba: [[0, SUJETA], [5, ma(SUJETA, AGACHADO)], [10, LAN_ARRIBA], [20, GUARDIA]],
  lanzar_abajo: [[0, SUJETA], [6, LAN_ABAJO_ALZA], [18, LAN_ABAJO], [28, REBOTE], [33, GUARDIA]],
  agarre_ligero: [[0, SUJETA], [3, AG_GOLPE], [9, SUJETA]],
  agarre_medio: [[0, SUJETA], [5, AG_APRIETA], [12, AG_GOLPE], [18, SUJETA]],
  agarre_fuerte: [[0, SUJETA], [8, AG_APRIETA], [17, LAN_DELANTE], [28, GUARDIA]],
  agarre_especial: [[0, SUJETA], [6, LAN_ATRAS_SUBE], [10, LAN_ARRIBA], [20, GUARDIA]],
};
const GOLPES: Partial<Record<IdGolpe, Clave[]>> = { ...GOLPES_SUELO, ...GOLPES_AIRE, ...GOLPES_KIT };

/* ---------- Partida: entrada, victoria y derrota ---------- */

const ENTRA_CHARCO: PoseH = con(AGAZAPA, { nombre: "Entrada: charco", texto: "Llega hecho un charco, con el sombrero flotando encima..." });
const ENTRA_SUBE: PoseH = con(SUBE, { nombre: "Entrada: se levanta", texto: "...se levanta de golpe..." });
const VIC_ALZA: PoseH = con(SUBE, { nombre: "Victoria: martillo en alto", texto: "Alza el martillo estirándose de contento.", bD: BR([2, -34], [4, -45], [3, -54]), martillo: { ang: -90, cara: 1, una: true }, pL: pz([2, -10], [3, 0], [8, 0]), pD: pz([-2, -10], [-3, 0], [2, 0], -1) });
const VIC_BOTA: PoseH = con(masaK(VIC_ALZA, -0.14), { nombre: "Victoria: bota", texto: "Y bota como un perro contento." });
const DERROTA_CHARCO: PoseH = con(CHARCO, { nombre: "Derrota: charco", texto: "Derrotado, se queda hecho un charco triste con el sombrero encima.", onda: 1, martillo: { ang: 0, cara: 1, una: true, suelto: [10, -3] } });

/* ---------- El dibujo de cada fotograma ---------- */

export interface FotogramaH { pose: PoseH; fase: string; efectos?: (g: CanvasRenderingContext2D, m: MarcasH) => void }
export interface DibujoH { f: FotogramaH; giro?: number; espejo?: boolean }
const F = (pose: PoseH, efectos = pose.efectos, giro?: number, espejo = false): DibujoH => ({ f: { pose, fase: pose.nombre, efectos }, giro, espejo });

/* Estado anterior de cada luchador (los dibujos de paso) y lado del último golpe recibido */
const previos = new WeakMap<Luchador, { estado: string; anterior: string }>();
export function anotarEstadoH(l: Luchador): void {
  const a = previos.get(l);
  if (!a) previos.set(l, { estado: l.estado, anterior: "" });
  else if (a.estado !== l.estado) { a.anterior = a.estado; a.estado = l.estado; }
}
const anterior = (l: Luchador) => previos.get(l)?.anterior ?? "";
const empujes = new WeakMap<Luchador, number>();
function golpeRecibido(l: Luchador): { atras: boolean; leve: boolean } {
  const vx = l.ix || l.vx, lado = Math.sign(vx) || -l.dir;
  if (l.t <= 1) empujes.set(l, lado * l.dir);
  return { atras: (empujes.get(l) ?? -1) > 0, leve: l.aturdido < 16 };
}
/* En furia: ceño siempre y la guardia encorvada */
const conFuria = (p: PoseH, furia: boolean): PoseH => (furia ? { ...p, cara: { ...p.cara, ceno: true } } : p);

export function dibujoHooey(l: Luchador, golpe: Golpe | null, fase: (ciclo: number) => number): DibujoH | null {
  const U = 100, vy = l.vy / U, R = l.recursos, furia = (R.enFuria ?? 0) > 0;
  const Fx = (p: PoseH, ef?: FotogramaH["efectos"], giro?: number, espejo = false) => F(conFuria(p, furia), ef ?? p.efectos, giro, espejo);
  if (l.estado === "ataque" && l.golpe) {
    const t = l.golpeT, id = l.golpe;
    // Tragar: con el rival dentro, lo mastica (se aplasta en cada mordisco: 14, 26 y 38)
    if (id === "esp_k_traga") {
      const muerde = [14, 26, 38].some((x) => t >= x && t < x + 4);
      return Fx(muerde ? TRAGADO_B : tronco(TRAGADO_A, 0, respiro(t, 12)));
    }
    // la definitiva: el grito, el salto, la caída y el impacto según dónde esté
    if (id === "definitiva") {
      if (t < 10) return Fx(t < 4 ? FUR_HINCHA : FUR_RUGE);
      // tras caer: el impacto y, al final, ya en furia
      if (R.onda) return Fx(t < 62 ? DEF_IMPACTO : t < 68 ? REBOTE : GUARDIA_FURIA);
      return Fx(l.suelo >= 0 && t > 12 ? DEF_IMPACTO : vy < 0 ? DEF_SALTA : DEF_CAE);
    }
    // la burla: se rasca o se sacude (una o la otra, alternando)
    if (id === "burla") {
      if (l.golpeN % 2) return Fx(ciclo([[0, SENTADO_PERRO], [8, RASCA_A], [14, RASCA_B], [20, RASCA_A], [26, RASCA_B], [32, RASCA_A], [38, RASCA_B], [46, SENTADO_PERRO], [54, GUARDIA]], 60, t));
      return Fx(ciclo([[0, GUARDIA], [6, SACUDE_A], [12, SACUDE_B], [18, SACUDE_A], [24, SACUDE_B], [30, SACUDE_A], [36, SACUDE_B], [44, GUARDIA]], 60, t));
    }
    // el hechizo potenciado: esta vez sí sale algo (chispas de colores)
    const claves = GOLPES[id];
    if (!claves) return null;
    let pose = enSecuencia(claves, tiempoDibujo(id, t));
    const rec = RECUPERA_AIRE[id];
    if (rec !== undefined) {
      const k = Math.min(1, Math.max(0, (tiempoDibujo(id, t) - rec) / RECUPERA_EN));
      if (k > 0) pose = mezclaH(pose, poseAireLibre(vy), k * k * (3 - 2 * k));
    }
    // la carga sostenida (Fuerte, barrigazo, antiaéreo): tiembla de fuerza en escalones de un píxel
    if (golpe?.carga && t === golpe.carga.t && l.carga > 0) pose = tronco(pose, (l.carga >> 1) & 1, -(Math.min(l.carga, 40) / 20 | 0));
    // el martillo lanzado (Magia salvaje 4): mientras vuela, sin martillo en la mano
    if (id === "esp_k_lanza" && R.martillo && t >= 10) pose = { ...pose, martillo: undefined };
    return Fx(pose);
  }
  switch (l.estado) {
    case "quieto": {
      if (l.t < 4 && (anterior(l) === "agachado" || anterior(l) === "aterrizaje")) return Fx(mezclaH(AGACHADO, GUARDIA, 0.6));
      if (anterior(l) === "correr" && l.t < 16) {
        if (l.t < 3) return Fx(mezclaH(correr(0.5), DERRAPE, 0.5));
        if (l.t < 8) return Fx(DERRAPE);
        return Fx(mezclaH(DERRAPE, ASIENTA, (l.t - 8) / 8));
      }
      if (l.t < 5 && anterior(l) === "girar") return Fx(ASIENTA);
      if (furia) return Fx(tronco(GUARDIA_FURIA, (l.t >> 1) & 1, respiro(l.t, 30)));
      return Fx(reposo(l.t));
    }
    case "caminar": return Fx(andar(fase(CICLO_ANDAR)));
    case "correr": return Fx(l.t < 6 ? mezclaH(ARRANCA, correr(fase(CICLO_CORRER)), l.t / 6) : correr(fase(CICLO_CORRER)));
    case "girar": return Fx(l.t < 3 ? DERRAPE : l.t < 6 ? PIVOTE : mezclaH(PIVOTE, ARRANCA, 0.5), undefined, 0, l.t >= 5);
    case "agachado": return Fx(l.t < 2 && ["quieto", "caminar", "correr"].includes(anterior(l)) ? mezclaH(GUARDIA, AGACHADO, 0.5) : AGACHADO);
    case "presalto": return Fx(IMPULSO);
    case "aterrizaje": return Fx(l.t < 3 ? ATERRIZA : l.t < 6 ? IMPULSO : AGACHADO);
    case "aire": {
      if (l.pared !== 0 && l.t < 12) return Fx(SALTO_PARED);
      if (l.saltosUsados > 0 && l.t < 10) return Fx(l.t < 5 ? PATALEA_A : PATALEA_B);
      if (l.caidaRapida) return Fx(CAE_RAPIDA);
      return Fx(poseAireLibre(vy));
    }
    case "esquivaAire": return Fx(ESQUIVA_AIRE);
    case "borde": return Fx(l.t < 3 ? mover(COLGADO_A, 0, 2) : ciclo([[0, COLGADO_A], [12, COLGADO_B]], 24, l.t));
    case "subirBorde": return Fx(l.t < 8 ? TREPA : l.t < 13 ? RODILLA : INCORPORA);
    case "agarrando": return Fx(SUJETA);
    case "guardia": return Fx(l.aturdido > 0 ? CUBRE_GOLPE : tronco(CUBRE, (l.t >> 2) & 1 ? 1 : 0, 0));
    case "guardiaRota": return Fx(Math.floor(l.t / 14) % 2 ? ROTA_B : ROTA_A);
    case "esquiva": return Fx(AGAZAPA);
    case "rodar": return Fx(CHARCO);
    case "aturdido": {
      const { atras, leve } = golpeRecibido(l);
      if (l.suelo >= 0 && !l.volteo) return Fx(atras ? GOLPEADO_ESPALDA : leve ? GOLPEADO_LEVE : GOLPEADO);
      if (atras) return Fx(DESPEDIDO_ESPALDA);
      return Fx(Math.floor(l.t / 5) % 2 ? DESPEDIDO_B : DESPEDIDO_A);
    }
    case "tumbado": return Fx(TUMBADO, undefined, 0, (empujes.get(l) ?? -1) > 0);
    case "levantar": return Fx(l.t < 3 ? DESPEGA : l.t < 7 ? SENTADO : l.t < 13 ? RODILLA : INCORPORA, undefined, 0, l.t < 3 && (empujes.get(l) ?? -1) > 0);
    case "tech": return Fx(l.t < 8 ? CHARCO : INCORPORA);
    case "rebote": return Fx(TRASTABILLA);
    case "agarrado": return Fx(ciclo([[0, AGARRADO_A], [8, AGARRADO_B], [16, AGARRADO_A], [22, AGARRADO_C], [30, AGARRADO_A]], 34, l.t));
    case "paralizado": return Fx(PARADO);
    case "reaparicion": return Fx(GUARDIA);
    case "ko": return Fx(Math.floor(l.t / 5) % 2 ? DESPEDIDO_B : DESPEDIDO_A);
    case "indefenso": return Fx(ciclo([[0, INDEFENSO_A], [6, INDEFENSO_B]], 12, l.t));
    default: return null;
  }
}
/* Transición entre estados (24-dic-2026, el usuario veía saltos bruscos del martillo): al cambiar de estado o de golpe,
   cuatro fotogramas mezclan el último dibujo con el nuevo. Recibir un golpe no se suaviza: tiene que ser seco */
const SECOS = new Set(["aturdido", "ko", "tumbado", "agarrado", "guardiaRota", "paralizado"]);
const suaves = new WeakMap<Luchador, { clave: string; desde: PoseH | null; t: number; ultima: PoseH | null; espejo: boolean }>();
export function suavizarH(l: Luchador, d: DibujoH | null): DibujoH | null {
  if (!d) return d;
  const clave = `${l.estado}|${l.estado === "ataque" ? l.golpe : ""}`;
  let s = suaves.get(l);
  if (!s) { s = { clave, desde: null, t: 9, ultima: null, espejo: !!d.espejo }; suaves.set(l, s); }
  if (s.clave !== clave) { s.desde = SECOS.has(l.estado) || s.espejo !== !!d.espejo ? null : s.ultima; s.t = 0; s.clave = clave; }
  let pose = d.f.pose;
  if (s.desde && s.t < 4) { pose = mezclaH(s.desde, pose, (s.t + 1) / 5, pose.nombre); s.t++; }
  s.ultima = pose; s.espejo = !!d.espejo;
  return pose === d.f.pose ? d : { ...d, f: { ...d.f, pose, efectos: d.f.efectos } };
}
/* La trampa de Torvrena sobre Hooey: tira del pie */
export function dibujoAtrapadoH(t: number): DibujoH { return F(ciclo([[0, ATRAPADO_A], [10, ATRAPADO_B]], 20, t)); }
/* Entrada, victoria y derrota (con su propio reloj) */
export function dibujoEntradaH(t: number): DibujoH | null {
  if (t < 0) return null;
  if (t < 30) return F(tronco(ENTRA_CHARCO, 0, respiro(t, 10)), (g) => gotas(g, [0, -6], 3, 14 + (t % 10)));
  if (t < 36) return F(mezclaH(ENTRA_CHARCO, IMPULSO, 0.5));
  if (t < 42) return F(IMPULSO);
  if (t < 50) return F(ENTRA_SUBE);
  if (t < 58) return F(mezclaH(ENTRA_SUBE, GUARDIA, 0.5));
  if (t < 84) return F(tronco(GUARDIA, 0, respiro(t, 24)));
  return null;
}
export function dibujoVictoriaH(t: number): DibujoH {
  if (t < 60) return F(ciclo([[0, VIC_ALZA], [10, VIC_BOTA], [16, VIC_ALZA]], 20, t));
  if (t < 64) return F(mezclaH(VIC_ALZA, SENTADO_PERRO, 0.5));
  return F(tronco(SENTADO_PERRO, 0, respiro(t, 30)));
}
export function dibujoDerrotaH(t: number): DibujoH { return F(tronco(DERROTA_CHARCO, 0, respiro(t, 40))); }
export function conceptoDeFotogramaH(f: FotogramaH): Concepto {
  const m: MarcasH = { golpe: [0, 0], cabezaMartillo: [0, 0], boca: [0, 0], centro: [0, 0] };
  return { nombre: f.pose.nombre, texto: f.fase, cuerpo: (g) => pintarPoseH(g, f.pose, m), efectos: f.efectos ? (g) => f.efectos!(g, m) : undefined, fondo: f.pose.fondo ? (g) => f.pose.fondo!(g, m) : undefined };
}

export { ASIENTA, ARRANCA, DERRAPE, PIVOTE, IMPULSO, SUBE, CUMBRE, CAE, CAE_RAPIDA, ATERRIZA, CUBRE, GOLPEADO, TUMBADO };
export const POSES_HOOEY: Record<string, PoseH[]> = {
  "Reposo y desplazamiento": [GUARDIA, GUARDIA_B, LADEA, OLFATEA, SENTADO_PERRO, GUARDIA_FURIA, andar(0), andar(0.25), andar(0.5), andar(0.75), correr(0), correr(0.25), correr(0.5), correr(0.75), ARRANCA, DERRAPE, PIVOTE, ASIENTA],
  "Aire": [AGACHADO, IMPULSO, SUBE, CUMBRE, CAE, CAE_RAPIDA, ATERRIZA, PATALEA_A, PATALEA_B, ESQUIVA_AIRE, INDEFENSO_A, INDEFENSO_B, SALTO_PARED],
  "Golpes de suelo": [PUM_ARMA, PUM_DA, PUM_SIGUE, MED_ARMA, MED_DA, MED_SIGUE, PREPARA, CARGA, MARTILLO_ARRIBA, IMPACTO, REBOTE, LAB_ARMA, LAB_DA, MAB_ARMA, MAB_DA, MAB_SIGUE, BAR_ALZA, BAR_CAE, BAR_PLAF, BAR_DESPEGA, LAR_ARMA, LAR_DA, MAR_ARMA, MAR_DA, MAR_SIGUE, AA_ARMA, AA_SUBE, AA_ARRIBA, PANZA_LANZA, PANZA_DESLIZA, PUL_ARMA, PUL_HINCHA, PUL_DA, PUL_SIGUE, RASCA_A, RASCA_B, SACUDE_A, SACUDE_B, LEV_BARRE],
  "Aéreos": [ANE_ARMA, ANE_A, ANE_B, AAD_ARMA, AAD_DA, AAD_SIGUE, AAT_ARMA, AAT_DA, AAT_SIGUE, AAR_ARMA, AAR_DA, AAR_SIGUE, AAB_ARMA, AAB_DA, AAB_SIGUE, ANL_ARMA, ANL_DA, AAL_DA, ATL_DA, ARL_DA, ABL_DA, MOL_A, MOL_B, MOL_C, MOL_D, AADF_DA, ATF_ARMA, ATF_DA, ARF_DA, ABF_DA],
  "Especiales": [TRA_ABRE, TRA_ENGULLE, TRA_CIERRA, TRAGADO_A, TRAGADO_B, ESC_CARGA, ESC_DA, ESC_ARRIBA, HEC_A, HEC_B, HEC_NADA, HEC_ALZA, HEC_DA, EST_ENCOGE, EST_ESTIRA, EST_ARRIBA, FUR_HINCHA, FUR_RUGE, TELE_A, LAN_ARMA, LAN_SUELTA, LAN_ESPERA, DEF_SALTA, DEF_CAE, DEF_IMPACTO],
  "Agarres": [AGA_ALCANZA, AGA_FALLA, SUJETA, LAN_DELANTE, LAN_ATRAS_SUBE, LAN_ATRAS, LAN_ARRIBA, LAN_ABAJO_ALZA, LAN_ABAJO, AG_GOLPE, AG_APRIETA],
  "Partida": [ENTRA_CHARCO, ENTRA_SUBE, VIC_ALZA, VIC_BOTA, DERROTA_CHARCO],
  "Defensa y reacciones": [CUBRE, CUBRE_GOLPE, ROTA_A, ROTA_B, AGAZAPA, CHARCO, GOLPEADO, GOLPEADO_LEVE, GOLPEADO_ESPALDA, DESPEDIDO_A, DESPEDIDO_B, DESPEDIDO_ESPALDA, TUMBADO, DESPEGA, SENTADO, RODILLA, INCORPORA, TRASTABILLA, AGARRADO_A, AGARRADO_B, AGARRADO_C, ATRAPADO_A, ATRAPADO_B, PARADO, COLGADO_A, COLGADO_B, TREPA],
};
export type { Concepto, MarcasH, Golpe, IdGolpe, Luchador };
