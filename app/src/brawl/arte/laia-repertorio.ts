/* Brawl: el repertorio de Laia (docs/brawl/laia-animacion.md). Cada dibujo es una pose de cuerpo entero (PoseL,
   arte/laia-estocada.ts) en su estilo: un ladrón ligero y preciso, agazapado, con la daga empuñada al revés en la mano
   lejana y el estoque envainado en la cadera, que solo saca para la estocada a fondo, el antiaéreo, la Estocada al cielo y
   el remate de la definitiva. La mano cercana queda libre: la honda, los agarres, robar.
   Coordenadas en píxeles desde los pies, mirando a la derecha. D: brazo y pierna cercanos; L: lejanos (la daga).
   Medidas: cadera a 25 px del suelo, cuello a 45, cabeza a 51; muslo 13,5 y pierna 13; brazo y antebrazo 9. */
import type { Golpe, IdGolpe, Luchador } from "../sim/tipos.ts";
import { tiempoDibujo } from "../datos/ritmo.ts";
import { ik } from "./pixel.ts";
import { arco, polvo, q, rayas } from "./torvrena-fuerte.ts";
import type { Concepto, V } from "./torvrena-fuerte.ts";
import { A_FONDO, IMPULSO, RECOGE, VUELVE, mezclaL, pintarPoseL, pz } from "./laia-estocada.ts";
import type { BrazoL, MarcasL, PoseL } from "./laia-estocada.ts";
import type { ManoLaia } from "./laia-piezas.ts";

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
type Pierna = [V, V, V, V];
/* Un brazo con el codo resuelto (cinemática inversa), hacia abajo salvo que se pida arriba */
function codo(h: V, m: V, arriba = false): V {
  const a = ik(h, m, 9, 9, 1), b = ik(h, m, 9, 9, -1);
  const c = (a[1] > b[1]) !== arriba ? a : b;
  return [Math.round(c[0] * 2) / 2, Math.round(c[1] * 2) / 2];
}
const Bz = (h: V, m: V, tipo: ManoLaia = "abierta", extra: Partial<BrazoL> = {}, arriba = false): BrazoL => ({ h, c: codo(h, m, arriba), m, tipo, ...extra });
/* La daga, en la mano lejana: al revés (de ladrón) o derecha (para las puñaladas) */
const Dg = (h: V, m: V, ang: number, reves = true, arriba = false): BrazoL => Bz(h, m, "agarre", { ang, arma: reves ? "daga_reves" : "daga" }, arriba);
const Es = (h: V, m: V, ang: number, arriba = false): BrazoL => Bz(h, m, "agarre", { ang, arma: "estoque" }, arriba);
const con = (p: PoseL, c: Partial<PoseL>): PoseL => ({ ...p, efectos: undefined, fondo: undefined, ...c });
/* Una pose a partir de la guardia: nombre, texto y lo que cambia */
const P = (nombre: string, texto: string, c: Partial<PoseL>): PoseL => ({ ...GUARDIA, efectos: undefined, fondo: undefined, nombre, texto, ...c });
/* El tronco de arriba (cuello, cabeza y brazos) se desplaza; la cintura, la mitad; la cadera y las piernas, nada */
function tronco(p: PoseL, dx: number, dy: number): PoseL {
  if (!dx && !dy) return p;
  const m = (v: V): V => [v[0] + dx, v[1] + dy];
  return { ...p, W: [p.W[0] + Math.round(dx / 2), p.W[1] + Math.round(dy / 2)], N: m(p.N), cab: m(p.cab), bL: { ...p.bL, h: m(p.bL.h), c: m(p.bL.c), m: m(p.bL.m) }, bD: { ...p.bD, h: m(p.bD.h), c: m(p.bD.c), m: m(p.bD.m) } };
}
/* Todo el cuerpo se desplaza */
function mover(p: PoseL, dx: number, dy: number): PoseL {
  if (!dx && !dy) return p;
  const m = (v: V): V => [v[0] + dx, v[1] + dy];
  const mp = (x: Pierna): Pierna => [m(x[0]), m(x[1]), m(x[2]), m(x[3])];
  return { ...p, C: m(p.C), W: m(p.W), N: m(p.N), cab: m(p.cab), bL: { ...p.bL, h: m(p.bL.h), c: m(p.bL.c), m: m(p.bL.m) }, bD: { ...p.bD, h: m(p.bD.h), c: m(p.bD.c), m: m(p.bD.m) }, pL: mp(p.pL), pD: mp(p.pD) };
}
const respiro = (t: number, periodo: number, amp = 1) => Math.round((0.5 - 0.5 * Math.cos(((t % periodo) / periodo) * Math.PI * 2)) * amp);
/* Poses sostenidas en ciclo, con un dibujo de paso entre cada dos */
function ciclo(claves: [number, PoseL][], periodo: number, t: number): PoseL {
  const x = ((t % periodo) + periodo) % periodo;
  let i = 0;
  for (let k = 0; k < claves.length; k++) if (x >= claves[k][0]) i = k;
  const A = claves[i][1], fin = i + 1 < claves.length ? claves[i + 1][0] : periodo, B = claves[(i + 1) % claves.length][1];
  return x === fin - 1 && A !== B ? mezclaL(A, B, 0.5) : A;
}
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
/* Estela en arco (centro c en coordenadas de pose) y rayas rectas, para que los golpes se lean */
/* (las de la daga, finas: 2 px; gruesas parecían hojas de guadaña) */
const estela = (cx: number, cy: number, r0: number, _r1: number, a0: number, a1: number) => (g: CanvasRenderingContext2D) => arco(g, q(cx, cy), r0, r0 + 2, a0, a1);
const rayasDe = (x0: number, y0: number, x1: number, y1: number) => (g: CanvasRenderingContext2D) => {
  const n = [-(y1 - y0), x1 - x0], l = Math.hypot(n[0], n[1]) || 1, o = (k: number): V => [(n[0] / l) * k, (n[1] / l) * k];
  rayas(g, [[q(x0 + o(-3)[0], y0 + o(-3)[1]), q(x1 + o(-3)[0], y1 + o(-3)[1])], [q(x0 + o(3)[0], y0 + o(3)[1]), q(x1 + o(3)[0], y1 + o(3)[1])]]);
};

/* ---------- Guardia y reposo ---------- */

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
const GUARDIA_B = P("Guardia: cambia el peso", "Pasa el peso a la pierna de atrás y baja un poco la daga, sin dejar de mirar.", {
  C: [-3, -25], W: [-2, -34], N: [-1, -45], cab: [1, -51], inc: 8,
  bD: Bz([0, -43], [2, -30]), bL: Dg([-2, -43], [10, -38], -90),
  pD: pz([-2, -25], [10, -1], [15, 0]), pL: pz([-4, -25], [-11, -1], [-6, 0], -1), abrigo: [-1, 1],
});
const GIRA_DAGA = P("Hace girar la daga", "Juega con la daga: la hace girar entre los dedos delante del pecho, sin mirarla.", {
  bL: Dg([-1, -43], [10, -43], -60, false), cara: { ojo: "entorna" }, inc: 10,
});
const TOCA_PELO = P("Se aparta el pelo", "Se aparta el flequillo de la cara con la mano libre; se le vuelve a caer.", {
  bD: Bz([1, -43], [-3, -53], "abierta", {}, true), inc: 2, cara: { ojo: "abierto" },
});
/* El bucle del reposo (360 fotogramas): cambia el peso, juega con la daga y se aparta el pelo */
const BUCLE_REPOSO: [number, PoseL][] = [[0, GUARDIA], [80, GUARDIA_B], [150, GIRA_DAGA], [186, GUARDIA_B], [240, TOCA_PELO], [262, GUARDIA]];
function reposo(t: number): PoseL {
  const x = t % 360;
  let i = 0;
  for (let k = 0; k < BUCLE_REPOSO.length; k++) if (x >= BUCLE_REPOSO[k][0]) i = k;
  const A = BUCLE_REPOSO[i][1], [b, B] = BUCLE_REPOSO[(i + 1) % BUCLE_REPOSO.length], fin = i + 1 < BUCLE_REPOSO.length ? b : 360;
  let p = fin - x <= 1 ? mezclaL(A, B, 0.75) : fin - x <= 3 ? mezclaL(A, B, 0.4) : A;
  // la daga da vueltas: cada 4 fotogramas, un cuarto de vuelta
  if (A === GIRA_DAGA) p = { ...p, bL: { ...p.bL, ang: -60 + ((x >> 2) % 4) * 90, arma: ((x >> 2) % 2) ? "daga_reves" : "daga" } };
  return tronco(p, 0, respiro(t, 90));
}

/* ---------- Desplazamiento ----------
   Ciclos atados a la distancia (arte/laia-arte.ts): lo que avanza el cuerpo en un ciclo es lo que el pie apoyado recorre
   hacia atrás, así no patina. Anda agazapado y sigiloso; corre bajo y rápido, con la melena y el abrigo detrás. */
const ZANCADA_ANDAR = 24, ZANCADA_CORRER = 30, APOYO_ANDAR = 0.55, APOYO_CORRER = 0.4;
export const CICLO_ANDAR = Math.round(ZANCADA_ANDAR / APOYO_ANDAR), CICLO_CORRER = Math.round(ZANCADA_CORRER / APOYO_CORRER);
function pie(fase: number, zancada: number, alza: number, apoyo: number): V {
  const f = ((fase % 1) + 1) % 1;
  if (f < apoyo) return [zancada / 2 - (f / apoyo) * zancada, -1];
  const k = (f - apoyo) / (1 - apoyo);
  return [-zancada / 2 + k * zancada, -1 - Math.sin(k * Math.PI) * alza];
}
export function andar(fase: number): PoseL {
  const f = ((fase % 1) + 1) % 1, bote = 2 - Math.round(Math.abs(Math.sin(f * Math.PI * 2)) * 2);
  const tD = pie(f, ZANCADA_ANDAR, 4, APOYO_ANDAR), tL = pie(f + 0.5, ZANCADA_ANDAR, 4, APOYO_ANDAR);
  const C: V = [0, -24 + bote], mece = Math.round(Math.sin(f * Math.PI * 2));
  return P("Andar", "Anda agazapado y sigiloso, con la daga baja delante y la mano libre suelta.", {
    C, W: [1, -33 + bote], N: [2, -44 + bote], cab: [4, -50 + bote], inc: 8,
    bD: Bz([3, -42 + bote], [-2 - mece * 2, -30 + bote]), bL: Dg([1, -42 + bote], [10, -36 + bote], -90),
    pD: pz(C, tD, [tD[0] + 5, tD[1] + 1]), pL: pz(C, tL, [tL[0] + 5, tL[1] + 1]),
    abrigo: [-1 - mece, 0], melena: [-1 - mece, 0],
  });
}
export function correr(fase: number): PoseL {
  const f = ((fase % 1) + 1) % 1, vuelo = Math.round((0.5 - 0.5 * Math.cos(f * Math.PI * 4)) * 2), y = -23 - vuelo;
  const tD = pie(f, ZANCADA_CORRER, 8, APOYO_CORRER), tL = pie(f + 0.5, ZANCADA_CORRER, 9, APOYO_CORRER);
  const C: V = [2, y], a = Math.cos(f * Math.PI * 2);
  const pl = (t: V): V => [t[0] + 3, t[1]];
  return P("Correr", "Corre bajo y rápido, volcado hacia delante; el brazo libre bracea, la daga va atrás y la melena y el abrigo se quedan detrás.", {
    C, W: [7, y - 8], N: [12, y - 18], cab: [15, y - 24], inc: 22, cara: { ojo: "abierto" },
    bD: Bz([12, y - 17], [12 + a * 8, y - 9 - Math.abs(a) * 3]), bL: Dg([10, y - 17], [3 - a * 3, y - 11], -90),
    pD: pz(C, pl(tD), [pl(tD)[0] + 5, tD[1] + 1]), pL: pz(C, pl(tL), [pl(tL)[0] + 5, tL[1] + 1]),
    abrigo: [-8, -3 - vuelo], melena: [-13, -5 - vuelo],
  });
}
const ARRANCA = P("Arranca", "El primer empujón: se vuelca hacia delante de golpe, con la pierna de atrás estirada.", {
  C: [1, -22], W: [6, -30], N: [11, -40], cab: [14, -46], inc: 20,
  bD: Bz([11, -39], [4, -30]), bL: Dg([9, -39], [2, -34], -90),
  pD: pz([2, -22], [10, -2], [15, -1]), pL: pz([0, -22], [-13, -2], [-9, 0], -1), abrigo: [-6, -2], melena: [-9, -3],
});
const DERRAPE = P("Derrape", "Frena en seco: echado atrás, el talón de delante clavado y resbalando, la mano libre abierta para equilibrarse.", {
  C: [-3, -22], W: [-5, -31], N: [-6, -42], cab: [-4, -48], inc: -6, cara: { ojo: "abierto" },
  bD: Bz([-4, -40], [5, -42]), bL: Dg([-7, -40], [-12, -35], -90),
  pD: pz([-2, -22], [11, -1], [16, -2]), pL: pz([-4, -22], [-9, -1], [-4, 0], -1), abrigo: [6, -1], melena: [8, 0],
  efectos: (g) => polvo(g, q(14, 0), 1, 3),
});
const PIVOTE = P("Pivote", "Gira sobre la punta del pie, de frente un momento, con la melena y el abrigo dando la vuelta detrás.", {
  C: [0, -25], W: [0, -34], N: [0, -45], cab: [0, -51], inc: 0, cara: { ojo: "abierto" },
  bD: Bz([2, -43], [6, -33]), bL: Dg([-2, -43], [-6, -34], -90),
  pD: pz([1, -25], [4, -1], [8, 0]), pL: pz([-1, -25], [-4, -1], [0, 0], -1), abrigo: [-4, 0], melena: [-6, 1],
});
const ASIENTA = P("Asienta", "Asienta el peso tras frenar y vuelve a la guardia.", { C: [-2, -24], W: [-1, -33], N: [0, -44], cab: [2, -50] });

/* ---------- Agacharse, saltar y caer ---------- */
const AGACHADO = P("Agachado", "Agachado muy bajo, como quien se esconde, con la daga lista delante.", {
  C: [-2, -14], W: [0, -22], N: [2, -32], cab: [4, -38], inc: 10,
  bD: Bz([3, -30], [8, -18]), bL: Dg([1, -30], [10, -26], -90),
  pD: pz([-1, -14], [8, -1], [13, 0]), pL: pz([-3, -14], [-9, -1], [-4, 0], -1), abrigo: [0, -2], melena: [0, 2],
});
const IMPULSO_S = P("Impulso", "Se agacha para coger impulso.", {
  C: [-2, -18], W: [-1, -26], N: [1, -37], cab: [3, -43], inc: 10,
  bD: Bz([2, -35], [-2, -24]), bL: Dg([0, -35], [6, -28], -90),
  pD: pz([-1, -18], [8, -1], [13, 0]), pL: pz([-3, -18], [-9, -1], [-4, 0], -1), melena: [0, 2],
});
const SUBE = P("Sube", "Sube estirado, los pies juntos abajo; la melena y el abrigo cuelgan por debajo.", {
  C: [0, -29], W: [1, -38], N: [2, -49], cab: [4, -55], inc: -4, cara: { ojo: "abierto" },
  bD: Bz([3, -47], [-4, -58], "abierta", {}, true), bL: Dg([1, -47], [9, -44], -90),
  pD: pz([1, -29], [3, -15], [5, -4]), pL: pz([-1, -29], [-1, -15], [1, -3], -1), abrigo: [0, 5], melena: [0, 6],
});
const CUMBRE = P("Cumbre", "Arriba del todo: recogido, las rodillas al pecho y la daga delante.", {
  C: [-1, -27], W: [0, -36], N: [1, -47], cab: [3, -53],
  bD: Bz([2, -45], [8, -40]), bL: Dg([0, -45], [10, -46], -90),
  pD: pz([0, -27], [8, -14], [12, -12]), pL: pz([-2, -27], [-4, -14], [0, -10], -1), abrigo: [-1, -2], melena: [-1, -2],
});
const CAE = P("Cae", "Cae con las piernas estiradas buscando el suelo; la melena y los faldones se le suben.", {
  C: [0, -27], W: [0, -36], N: [1, -47], cab: [3, -53], cara: { ojo: "abierto" },
  bD: Bz([2, -45], [9, -49], "abierta", {}, true), bL: Dg([0, -45], [-6, -48], -90),
  pD: pz([1, -27], [5, -13], [8, -2]), pL: pz([-1, -27], [-4, -13], [-2, -1], -1), abrigo: [0, -6], melena: [0, -9],
});
const CAE_RAPIDA = P("Caída rápida", "Se deja caer en picado, recto, con los brazos pegados al cuerpo; el pelo hacia arriba.", {
  C: [0, -28], W: [0, -37], N: [1, -48], cab: [2, -54], inc: 8,
  bD: Bz([2, -46], [3, -32]), bL: Dg([0, -46], [2, -34], -90),
  pD: pz([1, -28], [2, -14], [3, -1]), pL: pz([-1, -28], [-1, -14], [0, -1], -1), abrigo: [0, -9], melena: [0, -13],
});
const ATERRIZA = P("Aterriza", "Aterriza flexionando las rodillas, ligero, casi sin ruido.", {
  C: [-2, -17], W: [0, -25], N: [2, -36], cab: [4, -42], inc: 12,
  bD: Bz([3, -34], [9, -24]), bL: Dg([1, -34], [-5, -28], -90),
  pD: pz([-1, -17], [8, -1], [13, 0]), pL: pz([-3, -17], [-9, -1], [-4, 0], -1), abrigo: [0, -1], melena: [0, 3],
  efectos: (g) => polvo(g, q(0, 0), 0, 3),
});
const SALTO_PARED = P("Salto en la pared", "Se impulsa en la pared con el pie de atrás y sale despedido hacia delante, la melena atrás.", {
  C: [0, -28], W: [3, -36], N: [6, -46], cab: [9, -51], inc: 12, cara: { ojo: "abierto" },
  bD: Bz([7, -44], [14, -48], "abierta", {}, true), bL: Dg([5, -44], [-2, -40], -90),
  pD: pz([1, -28], [9, -18], [13, -16]), pL: pz([-1, -28], [-12, -22], [-15, -26], -1), abrigo: [-6, -2], melena: [-10, -3],
});
const ESQUIVA_AIRE = P("Esquiva en el aire", "Se envuelve en el abrigo, hecho un ovillo, y se aparta.", {
  C: [-1, -27], W: [0, -35], N: [1, -44], cab: [3, -49], inc: 20,
  bD: Bz([2, -42], [6, -36]), bL: Dg([0, -42], [5, -38], -90),
  pD: pz([0, -27], [7, -17], [3, -12]), pL: pz([-2, -27], [4, -16], [0, -11], -1), abrigo: [4, -4], melena: [3, -3],
});
const INDEFENSO_A = P("Indefenso", "Cae sin control, los brazos y las piernas sueltos, dando vueltas.", {
  C: [0, -27], W: [-1, -36], N: [-2, -47], cab: [-1, -53], inc: -14, cara: { ojo: "abierto_mucho", boca: "o" },
  bD: Bz([0, -45], [8, -52], "abierta", {}, true), bL: Dg([-3, -45], [-10, -50], -90, true, true),
  pD: pz([1, -27], [9, -15], [12, -8]), pL: pz([-1, -27], [-6, -14], [-5, -7], -1), abrigo: [3, -6], melena: [3, -9],
});
const INDEFENSO_B = con(INDEFENSO_A, { nombre: "Indefenso B", bD: Bz([0, -45], [-6, -52], "abierta", {}, true), bL: Dg([-3, -45], [6, -52], -90, true, true), pD: pz([1, -27], [6, -14], [3, -6]), pL: pz([-1, -27], [-9, -16], [-12, -9], -1) });

/* ---------- Golpes de suelo ---------- */
/* Ligero: una cuchillada corta de revés, de dentro afuera */
const LIG_ARMA = P("Cuchillada: arma", "Recoge la daga junto al pecho, el codo atrás.", { bL: Dg([-1, -43], [3, -42], -90), cab: [2, -51], inc: 8 });
const LIG_DA = P("Cuchillada", "Suelta el brazo de la daga hacia delante: la hoja, al revés, corta de dentro afuera a la altura del pecho.", {
  C: [-1, -25], W: [1, -34], N: [3, -45], cab: [5, -51], inc: 6, cara: { ojo: "abierto" },
  bL: Dg([1, -43], [16, -41], 30), bD: Bz([3, -43], [-3, -32]),
  pD: pz([0, -25], [11, -1], [16, 0]), pL: pz([-2, -25], [-10, -1], [-5, 0], -1), abrigo: [-2, 1],
  efectos: estela(8, -41, 8, 13, -40, 40),
});
const LIG_SIGUE = P("Cuchillada: sigue", "El brazo sigue de largo y vuelve.", { bL: Dg([0, -43], [12, -37], 70), C: [-1, -25], W: [0, -34] });
/* Medio: dos puñaladas seguidas, con la daga ya derecha */
const MED_ARMA = P("Dos puñaladas: arma", "Cambia la daga de mano... no: le da la vuelta en la mano para pinchar, y la echa atrás.", { bL: Dg([-1, -43], [0, -40], 0, false), inc: 8 });
const MED_DA1 = P("Dos puñaladas: la primera", "Primera puñalada, recta al pecho, con el cuerpo detrás.", {
  C: [0, -25], W: [2, -34], N: [5, -44], cab: [7, -50], inc: 6, cara: { ojo: "abierto" },
  bL: Dg([3, -42], [18, -42], 0, false), bD: Bz([5, -42], [0, -31]),
  pD: pz([1, -25], [12, -1], [17, 0]), pL: pz([-1, -25], [-10, -1], [-5, 0], -1), efectos: rayasDe(10, -42, 22, -42),
});
const MED_RECOGE = con(MED_DA1, { nombre: "Dos puñaladas: recoge", bL: Dg([3, -42], [8, -40], 0, false), efectos: undefined });
const MED_DA2 = P("Dos puñaladas: la segunda", "La segunda, más baja y más lejos, adelantando el pie.", {
  C: [2, -23], W: [5, -32], N: [8, -42], cab: [10, -48], inc: 10, cara: { ojo: "abierto", boca: "dientes" },
  bL: Dg([6, -40], [21, -36], 10, false), bD: Bz([8, -40], [1, -30]),
  pD: pz([3, -23], [15, -1], [20, 0]), pL: pz([1, -23], [-10, -1], [-5, 0], -1), abrigo: [-3, 0], efectos: rayasDe(12, -37, 26, -35),
});
/* Ligero abajo: tajo al tobillo, agachado */
const LA_ARMA = con(AGACHADO, { nombre: "Tajo al tobillo: arma", texto: "Agachado, echa la daga atrás.", bL: Dg([1, -30], [-2, -26], -90) });
const LA_DA = con(AGACHADO, { nombre: "Tajo al tobillo", texto: "Barre la daga a ras de suelo, a los tobillos del rival.", bL: Dg([1, -30], [16, -10], 20), efectos: estela(6, -14, 8, 12, -10, 70) });
/* Medio abajo: barrido con la daga, estirado */
const MA_ARMA = con(AGACHADO, { nombre: "Barrido: arma", texto: "Muy bajo, gira el cuerpo y lleva la daga atrás.", inc: 14, bL: Dg([0, -30], [-6, -22], -90) });
const MA_DA = P("Barrido", "Se estira a ras de suelo y barre con la daga por delante, la pierna de atrás estirada.", {
  C: [0, -13], W: [4, -21], N: [8, -30], cab: [11, -35], inc: 18, cara: { ojo: "abierto" },
  bL: Dg([6, -28], [22, -10], 10, false), bD: Bz([8, -28], [5, -16]),
  pD: pz([1, -13], [10, -1], [15, 0]), pL: pz([-1, -13], [-14, -1], [-10, 0], -1), abrigo: [-4, -2], efectos: estela(8, -14, 10, 16, -20, 60),
});
/* Fuerte abajo: se desliza por el suelo con la daga por delante */
const FA_ARMA = con(AGACHADO, { nombre: "Desliza: arma", texto: "Se agacha y se tira al suelo hacia delante.", C: [0, -14], inc: 18 });
const FA_DESLIZA = P("Desliza", "Se desliza de lado por el suelo, la pierna de delante estirada y la daga por delante.", {
  C: [-2, -8], W: [-4, -15], N: [-6, -24], cab: [-4, -30], inc: -10, cara: { ojo: "abierto" },
  bL: Dg([-5, -22], [10, -10], 0, false), bD: Bz([-4, -22], [-10, -6]),
  pD: pz([-1, -8], [11, -3], [18, -2]), pL: pz([-3, -8], [6, -2], [2, -1], -1), abrigo: [-6, -1], melena: [-8, 2],
  efectos: (g) => { polvo(g, q(-4, 0), -1, 4); rayasDe(-12, -6, -26, -6)(g); },
});
const FA_LEVANTA = con(AGACHADO, { nombre: "Desliza: se levanta", texto: "Se levanta de un brinco al final del resbalón." });
/* Ligero arriba: cuchillada hacia arriba */
const LAR_ARMA = P("Cuchillada arriba: arma", "Baja la daga junto a la cadera.", { bL: Dg([-1, -43], [4, -32], -90), C: [-2, -23] });
const LAR_DA = P("Cuchillada arriba", "Saca la daga hacia arriba por delante de la cara, estirándose sobre las puntas.", {
  C: [-1, -27], W: [0, -36], N: [1, -47], cab: [3, -53], inc: -10, cara: { ojo: "abierto" },
  bL: Dg([0, -45], [6, -61], -80, false, true), bD: Bz([2, -45], [-4, -34]),
  pD: pz([0, -27], [8, -1], [13, -1]), pL: pz([-2, -27], [-7, -2], [-3, -1], -1), efectos: estela(3, -52, 8, 12, -120, -30),
});
/* Medio arriba: arco con la daga por encima de la cabeza */
const MAR_ARMA = P("Arco arriba: arma", "Lleva la daga delante y abajo, girando la muñeca.", { bL: Dg([-1, -43], [12, -34], 20, false), inc: 8 });
const MAR_DA = P("Arco arriba", "Pasa la daga en arco por encima de la cabeza, de delante atrás; la cara apartada.", {
  C: [-2, -26], W: [-2, -35], N: [-2, -46], cab: [0, -52], inc: -14, cara: { ojo: "abierto" },
  bL: Dg([-3, -44], [-3, -62], -100, false, true), bD: Bz([0, -44], [6, -36]),
  efectos: estela(-1, -50, 11, 16, -170, -10),
});
const MAR_SIGUE = con(MAR_DA, { nombre: "Arco arriba: sigue", texto: "Acaba detrás, por encima del hombro.", bL: Dg([-3, -44], [-12, -54], -150, false, true), efectos: undefined });
/* Antiaéreo (Fuerte arriba): desenvaina hacia arriba */
const AA_ECHA = P("Desenvaina arriba: echa mano", "Agachado, echa mano a la empuñadura del estoque.", {
  C: [-2, -19], W: [-1, -28], N: [1, -38], cab: [3, -44], inc: 6, bD: Bz([2, -36], [1, -20], "agarre"),
  pD: pz([-1, -19], [8, -1], [13, 0]), pL: pz([-3, -19], [-9, -1], [-4, 0], -1),
});
const AA_SACA = P("Desenvaina arriba", "Desenvaina de abajo arriba en un tajo, estirándose: el estoque sube por delante.", {
  C: [0, -27], W: [1, -36], N: [2, -47], cab: [4, -53], inc: -8, cara: { ojo: "abierto" },
  bD: Es([3, -45], [10, -56], -62, true), bL: Dg([1, -45], [-5, -40], -90), vaina: "vacia",
  pD: pz([1, -27], [8, -1], [13, -1]), pL: pz([-1, -27], [-7, -1], [-3, 0], -1), efectos: estela(4, -48, 14, 22, -80, 10),
});
const AA_ARRIBA = con(AA_SACA, { nombre: "Desenvaina arriba: en lo alto", texto: "El estoque, recto hacia arriba, con todo el cuerpo estirado detrás.", bD: Es([3, -45], [5, -62], -88, true), efectos: rayasDe(6, -70, 6, -84) });
const AA_ENVAINA = P("Desenvaina arriba: envaina", "Baja el estoque y lo envaina.", { bD: Es([1, -43], [2, -28], 150), vaina: "vacia" });
/* Carrera (Ligero corriendo): resbalón con cuchillada */
const CA_SALE = con(correr(0.25), { nombre: "Resbalón: sale", texto: "Corriendo, baja el cuerpo para resbalar." });
const CA_TAJO = P("Resbalón", "Resbala hacia delante muy bajo y corta con la daga a la altura de la cintura.", {
  C: [1, -16], W: [5, -24], N: [9, -34], cab: [12, -40], inc: 16, cara: { ojo: "abierto" },
  bL: Dg([7, -32], [22, -28], 20), bD: Bz([9, -32], [2, -24]),
  pD: pz([2, -16], [13, -1], [18, -1]), pL: pz([0, -16], [-12, -1], [-8, 0], -1), abrigo: [-6, -2], melena: [-9, -2],
  efectos: (g) => { estela(10, -28, 10, 15, -40, 40)(g); polvo(g, q(-6, 0), -1, 3); },
});
/* Burla: lanza la daga al aire y la recoge sin mirar */
const BUR_LANZA = P("Burla: lanza la daga", "Lanza la daga al aire, dando vueltas, y no la mira.", {
  bL: Bz([-1, -43], [6, -56], "abierta", {}, true), inc: 4, cara: { ojo: "entorna", boca: "mueca" },
});
const BUR_COGE = P("Burla: la recoge", "La recoge al vuelo sin mirarla, al revés, como si nada.", { bL: Dg([-1, -43], [9, -44], -90), cara: { ojo: "entorna", boca: "mueca" } });
/* Levantarse con un barrido */
const LEV_BARRE = P("Se levanta barriendo", "Se levanta girando con la daga a ras de suelo.", {
  C: [0, -12], W: [2, -20], N: [4, -30], cab: [6, -35], inc: 14, bL: Dg([3, -28], [18, -10], 10), bD: Bz([5, -28], [-8, -10]),
  pD: pz([1, -12], [10, -1], [15, 0]), pL: pz([-1, -12], [-12, -1], [-8, 0], -1), efectos: estela(0, -12, 12, 18, -10, 190),
});

/* ---------- Aéreos (Medio; los de Ligero y Fuerte usan los mismos dibujos a su tiempo) ---------- */
const AN_ARMA = con(CUMBRE, { nombre: "Giro aéreo: se recoge", texto: "Se hace un ovillo con la daga contra el pecho." });
const AN_TAJO = con(CUMBRE, { nombre: "Giro aéreo", texto: "Gira en el aire estirado, con la daga por fuera, cortando todo alrededor.", bL: Dg([0, -45], [14, -40], 0, false), pD: pz([0, -27], [9, -18], [14, -16]), efectos: estela(2, -38, 12, 18, -150, 60) });
const AAD_ARMA = con(CUMBRE, { nombre: "Puñalada aérea: arma", texto: "Echa la daga atrás, recogido.", bL: Dg([0, -45], [-3, -42], 0, false) });
const AAD_DA = con(CUMBRE, { nombre: "Puñalada aérea", texto: "Se estira de frente con la daga derecha: una puñalada recta.", C: [0, -28], N: [4, -47], cab: [6, -52], inc: 8, bL: Dg([3, -45], [19, -42], 0, false), pD: pz([1, -28], [6, -15], [2, -9]), efectos: rayasDe(10, -42, 24, -42) });
const AAD_SIGUE = con(AAD_DA, { nombre: "Puñalada aérea: recoge", bL: Dg([3, -45], [10, -40], 0, false), efectos: undefined });
const AAT_ARMA = con(CUMBRE, { nombre: "Patada atrás: arma", texto: "Recoge la pierna y mira por encima del hombro." });
const AAT_PATADA = con(CUMBRE, { nombre: "Patada atrás", texto: "Suelta la bota hacia atrás, estirada, con el cuerpo volcado hacia delante.", C: [0, -28], W: [3, -35], N: [7, -44], cab: [10, -49], inc: 18, pL: pz([-1, -28], [-12, -27], [-20, -26], -1), pD: pz([1, -28], [4, -16], [7, -12]), efectos: rayasDe(-18, -26, -28, -26) });
const AAR_ARMA = con(CUMBRE, { nombre: "Tajo aéreo arriba: arma", texto: "Baja la daga." });
const AAR_DA = con(SUBE, { nombre: "Tajo aéreo arriba", texto: "Corta hacia arriba por encima de la cabeza, estirado.", bL: Dg([1, -47], [2, -66], -90, false, true), efectos: estela(2, -54, 10, 15, -150, -30) });
const AAB_ARMA = con(CUMBRE, { nombre: "Puñalada abajo: arma", texto: "Alza la daga con el puño, recogido.", bL: Dg([0, -45], [4, -56], 90, true, true) });
const AAB_DA = con(CUMBRE, { nombre: "Puñalada abajo", texto: "Clava la daga hacia abajo con todo el peso; las piernas abiertas.", bL: Dg([0, -45], [3, -22], 90, false), pD: pz([0, -27], [9, -17], [13, -9]), pL: pz([-2, -27], [-9, -17], [-11, -9], -1), efectos: rayasDe(3, -12, 3, -2) });

/* ---------- Especiales ---------- */
/* La honda: la saca, la hace girar por encima de la cabeza y suelta */
const correa = (h: V, a: number) => (g: CanvasRenderingContext2D) => {
  const m = q(h[0], h[1]), p: V = [m[0] + Math.cos(a) * 8, m[1] + Math.sin(a) * 8];
  g.fillStyle = "#6a4a30";
  for (let i = 0; i <= 8; i++) g.fillRect(Math.round(m[0] + (p[0] - m[0]) * (i / 8)), Math.round(m[1] + (p[1] - m[1]) * (i / 8)), 1, 1);
  g.fillStyle = "#9a958e"; g.fillRect(Math.round(p[0]) - 1, Math.round(p[1]) - 1, 2, 2);
};
const HON_SACA = P("Honda: la saca", "Saca la honda del abrigo con la mano libre.", { bD: Bz([1, -43], [-3, -50], "agarre", {}, true), cara: { ojo: "abierto" } });
const HON_GIRA = P("Honda: la hace girar", "La hace girar por encima de la cabeza, con la piedra silbando.", { bD: Bz([1, -43], [-3, -61], "agarre", {}, true), inc: 2, cara: { ojo: "abierto" } });
const HON_SUELTA = P("Honda: suelta", "Suelta la piedra con un latigazo del brazo hacia delante.", {
  C: [0, -25], W: [2, -34], N: [4, -45], cab: [6, -51], cara: { ojo: "abierto" },
  bD: Bz([4, -43], [16, -46], "abierta"), pD: pz([1, -25], [12, -1], [17, 0]), efectos: estela(4, -48, 10, 14, -110, -20),
});
/* Leer las intenciones: lo mira fijo, con el ojo muy abierto, listo para apartarse */
const LEE = P("Lee las intenciones", "Se queda quieto, mirándolo fijo con el ojo muy abierto, la daga lista y el peso en la punta de los pies.", {
  C: [-2, -24], W: [-1, -33], N: [1, -44], cab: [4, -50], inc: 2, cara: { ojo: "abierto_mucho" },
  bL: Dg([-1, -42], [9, -44], -90), bD: Bz([1, -42], [-3, -30]),
  efectos: (g) => { const p = q(9, -51); g.fillStyle = "#e8eef6"; g.fillRect(p[0], p[1] - 2, 1, 5); g.fillRect(p[0] - 2, p[1], 5, 1); },
});
const LEE_MARCA = P("Lee las intenciones: lo ha leído", "Le señala con la punta de la daga: ya sabe lo que va a hacer.", { bL: Dg([-1, -43], [14, -45], 0, false), cara: { ojo: "entorna", boca: "mueca" } });
/* El contraataque: aparece agachado a su espalda y le da la puñalada */
const CONTRA_APARECE = con(AGACHADO, { nombre: "Contraataque: aparece", texto: "Aparece agachado a la espalda del rival, salido de la nada." });
const CONTRA_DA = P("Contraataque", "La puñalada por la espalda, subiendo desde abajo con todo el cuerpo.", {
  C: [1, -22], W: [4, -31], N: [7, -41], cab: [9, -47], inc: 10, cara: { ojo: "abierto", boca: "dientes" },
  bL: Dg([5, -39], [20, -40], -10, false), bD: Bz([7, -39], [0, -28]),
  pD: pz([2, -22], [13, -1], [18, 0]), pL: pz([0, -22], [-11, -1], [-7, 0], -1), abrigo: [-4, 0], efectos: rayasDe(12, -40, 26, -41),
});
/* Estocada al cielo: desenvaina en diagonal hacia arriba y sale volando detrás de la punta */
const CIELO_ARMA = con(AA_ECHA, { nombre: "Estocada al cielo: echa mano", texto: "Se agacha con la mano en la empuñadura." });
const CIELO_SUBE = P("Estocada al cielo", "Sale volando en diagonal detrás de la punta del estoque, todo el cuerpo en línea con él.", {
  C: [0, -26], W: [3, -35], N: [6, -45], cab: [9, -50], inc: -12, cara: { ojo: "abierto" },
  bD: Es([7, -43], [16, -55], -55, true), bL: Dg([5, -43], [-3, -38], -90), vaina: "vacia",
  pD: pz([1, -26], [4, -13], [2, -3]), pL: pz([-1, -26], [-5, -13], [-6, -2], -1), abrigo: [-3, 5], melena: [-5, 7],
  efectos: rayasDe(22, -64, 30, -74),
});
const CIELO_GIRA = con(CUMBRE, { nombre: "Estocada al cielo: arriba", texto: "Arriba, recogido, con el estoque todavía fuera.", bD: Es([2, -45], [10, -46], 20), vaina: "vacia" });
/* Esconderse: se envuelve en el abrigo y se agazapa (luego se ve casi transparente) */
const ESC_ENVUELVE = P("Se esconde: se envuelve", "Se envuelve en el abrigo, subiéndose el cuello de piel, y empieza a desaparecer.", {
  C: [-2, -21], W: [-1, -30], N: [0, -40], cab: [2, -46], inc: 14,
  bD: Bz([1, -38], [6, -40], "agarre"), bL: Dg([-1, -38], [5, -35], -90),
  pD: pz([-1, -21], [8, -1], [13, 0]), pL: pz([-3, -21], [-9, -1], [-4, 0], -1), abrigo: [3, 1], melena: [1, 1],
});
const ESC_AGAZAPA = con(AGACHADO, { nombre: "Se esconde: agazapado", texto: "Agazapado y quieto, fundido con el fondo." });
/* La definitiva: desaparece, aparece detrás y le acribilla */
const DEF_DESAPARECE = con(ESC_ENVUELVE, { nombre: "Por la espalda: desaparece", texto: "Se envuelve en el abrigo y desaparece." });
const DEF_PUN_A = con(CONTRA_DA, { nombre: "Por la espalda: puñalada", texto: "Una puñalada tras otra, muy rápidas, a la espalda." });
const DEF_PUN_B = con(MED_DA2, { nombre: "Por la espalda: otra puñalada", texto: "Y otra, más baja." });

/* ---------- Agarres ---------- */
const AGA_ALCANZA = P("Agarre: alcanza", "Se lanza a agarrar con la mano libre, rápido, la daga atrás.", {
  C: [1, -24], W: [3, -33], N: [6, -43], cab: [8, -49], inc: 10,
  bD: Bz([7, -41], [20, -40], "abierta"), bL: Dg([4, -41], [-2, -36], -90),
  pD: pz([2, -24], [12, -1], [17, 0]), pL: pz([0, -24], [-10, -1], [-5, 0], -1),
});
const AGA_FALLA = con(AGA_ALCANZA, { nombre: "Agarre: falla", texto: "Agarra el aire y se queda un momento desequilibrado.", cara: { ojo: "abierto", boca: "o" }, bD: Bz([7, -41], [18, -36], "puno") });
const SUJETA = P("Sujeta", "Lo sujeta por la ropa con la mano libre y le pone la daga delante.", {
  C: [0, -25], W: [1, -34], N: [3, -44], cab: [5, -50], inc: 6,
  bD: Bz([4, -42], [14, -40], "agarre"), bL: Dg([2, -42], [12, -46], -90),
});
const LZ_ADE = P("Lanzar adelante", "Le da un empujón con el hombro y lo aparta.", { C: [2, -24], N: [8, -43], cab: [10, -49], inc: 12, bD: Bz([7, -41], [18, -42], "abierta"), pD: pz([3, -24], [14, -1], [19, 0]), efectos: rayasDe(14, -38, 24, -38) });
const LZ_ATR_A = P("Lanzar atrás: gira", "Lo coge y gira, pasándolo por delante.", { inc: -6, bD: Bz([1, -43], [10, -44], "agarre"), C: [-1, -25] });
const LZ_ATR_B = P("Lanzar atrás", "Lo suelta detrás de sí, aprovechando el giro.", { C: [-3, -25], N: [-3, -45], cab: [-1, -51], inc: -8, bD: Bz([-1, -43], [-14, -42], "abierta"), efectos: rayasDe(-12, -40, -24, -40) });
const LZ_ARR = P("Lanzar arriba", "Le pega un rodillazo hacia arriba.", { pD: pz([-1, -25], [8, -34], [7, -26]), C: [-2, -27], N: [0, -47], cab: [2, -53], bD: Bz([1, -45], [8, -50], "agarre", {}, true), efectos: rayasDe(8, -38, 8, -50) });
const LZ_ABA = P("Lanzar abajo", "Le pone la zancadilla y lo tumba de un empujón.", { C: [0, -22], N: [5, -40], cab: [8, -45], inc: 20, bD: Bz([6, -38], [14, -26], "abierta"), pD: pz([1, -22], [12, -3], [17, -1]), efectos: (g) => polvo(g, q(16, 0), 1, 4) });
const ROBA = P("Manos largas", "Le mete la mano en el bolsillo mientras lo sujeta, sin que se dé cuenta.", { bD: Bz([3, -42], [12, -30], "abierta"), cara: { ojo: "entorna", boca: "mueca" } });
const ROBA_GUARDA = P("Manos largas: se lo guarda", "Se guarda lo robado en el abrigo.", { bD: Bz([1, -43], [4, -36], "puno") });
const TOCA_CARA = P("Forma ajena: le toca la cara", "Le pone la mano en la cara para tomar su forma.", { bD: Bz([4, -42], [14, -48], "abierta", {}, true), cara: { ojo: "abierto_mucho" } });
const CAMBIA = P("Forma ajena: cambia", "La cara se le rompe en pedazos y debajo asoma otra.", { bD: Bz([1, -43], [-3, -50], "abierta", {}, true), cara: { ojo: "cerrado" },
  efectos: (g) => { for (const [x, y] of [[0, -58], [8, -56], [10, -50], [-4, -54], [6, -60]] as V[]) { const p = q(x, y); g.fillStyle = "#f3e0d0"; g.fillRect(p[0], p[1], 2, 1); g.fillStyle = "#0d0b10"; g.fillRect(p[0] + 2, p[1], 1, 1); } } });
const RODILLAZO = P("Rodillazo", "Un rodillazo corto al que tiene sujeto.", { pD: pz([-1, -25], [9, -30], [8, -22]), bD: Bz([2, -43], [13, -40], "agarre") });
const POMO = P("Golpe con el pomo", "Le golpea con el pomo de la daga.", { bL: Dg([0, -43], [13, -45], -90), bD: Bz([2, -43], [12, -40], "agarre"), inc: 10, efectos: rayasDe(14, -46, 20, -46) });

/* ---------- Defensa y reacciones ---------- */
const CUBRE = P("Se cubre", "Se cubre con el antebrazo de la daga cruzado delante, encogido.", {
  C: [-3, -23], W: [-2, -32], N: [-1, -42], cab: [1, -48], inc: 10,
  bL: Dg([-1, -41], [6, -45], -90), bD: Bz([1, -41], [5, -46], "puno", {}, true),
  pD: pz([-2, -23], [8, -1], [13, 0]), pL: pz([-4, -23], [-10, -1], [-5, 0], -1),
});
const CUBRE_GOLPE = tronco(CUBRE, -2, 1);
const ROTA_A = P("Guardia rota", "Mareado, tambaleándose, con la daga colgando.", { C: [-2, -25], N: [-4, -45], cab: [-3, -51], inc: -10, cara: { ojo: "cerrado", boca: "o" }, bL: Dg([-4, -43], [0, -30], 120), bD: Bz([-2, -43], [-6, -30]) });
const ROTA_B = con(ROTA_A, { nombre: "Guardia rota B", N: [1, -45], cab: [3, -51], inc: 14 });
const AGAZAPA = con(AGACHADO, { nombre: "Esquiva", texto: "Se agacha de golpe y se aparta." });
const RUEDA = P("Rueda", "Rueda por el suelo hecho un ovillo, envuelto en el abrigo.", {
  C: [0, -14], W: [1, -20], N: [2, -27], cab: [4, -31], inc: 30, bD: Bz([3, -26], [7, -18]), bL: Dg([1, -26], [5, -16], -90),
  pD: pz([1, -14], [7, -6], [2, -2]), pL: pz([-1, -14], [5, -5], [0, -1], -1), abrigo: [2, -2], melena: [2, -2],
});
const GOLPEADO = P("Golpeado", "El golpe lo echa atrás: la cabeza se le va, el pelo por delante de la cara.", {
  C: [-2, -25], W: [-4, -34], N: [-7, -44], cab: [-7, -50], inc: -18, cara: { ojo: "cerrado", boca: "dientes" },
  bL: Dg([-6, -42], [0, -36], -90), bD: Bz([-5, -42], [4, -45], "abierta"),
  pD: pz([-1, -25], [8, -1], [13, 0]), pL: pz([-3, -25], [-11, -1], [-6, 0], -1), abrigo: [4, 0], melena: [6, -2],
});
const GOLPEADO_LEVE = mezclaL(GUARDIA, GOLPEADO, 0.5, "Golpeado leve");
const GOLPEADO_ESPALDA = P("Golpeado por la espalda", "Le pegan por detrás: se arquea hacia delante.", {
  C: [0, -25], W: [3, -34], N: [6, -43], cab: [9, -48], inc: 20, cara: { ojo: "cerrado", boca: "dientes" },
  bL: Dg([5, -41], [12, -34], -90), bD: Bz([6, -41], [-2, -38], "abierta"), abrigo: [-3, -2], melena: [-5, -2],
});
const DESPEDIDO_A = P("Despedido", "Sale despedido hacia atrás, los brazos y las piernas abiertos, el abrigo hinchado.", {
  C: [0, -27], W: [-2, -36], N: [-4, -46], cab: [-4, -52], inc: -20, cara: { ojo: "cerrado", boca: "o" },
  bL: Dg([-3, -44], [-10, -52], -90, true, true), bD: Bz([-2, -44], [8, -50], "abierta", {}, true),
  pD: pz([1, -27], [10, -20], [16, -16]), pL: pz([-1, -27], [4, -14], [6, -6], -1), abrigo: [6, -5], melena: [8, -8],
});
const DESPEDIDO_B = con(DESPEDIDO_A, { nombre: "Despedido B", bL: Dg([-3, -44], [-12, -46], -90), bD: Bz([-2, -44], [6, -54], "abierta", {}, true), pD: pz([1, -27], [8, -14], [12, -8]) });
const DESPEDIDO_ESPALDA = P("Despedido por la espalda", "Sale despedido hacia delante, doblado.", {
  C: [0, -27], W: [3, -35], N: [7, -43], cab: [10, -47], inc: 30, cara: { ojo: "cerrado", boca: "o" },
  bL: Dg([6, -41], [14, -36], -90), bD: Bz([7, -41], [-2, -46], "abierta", {}, true), pD: pz([1, -27], [-6, -18], [-12, -20], -1), abrigo: [-6, -5], melena: [-9, -6],
});
const TUMBADO = P("Tumbado", "Tumbado boca arriba, con la melena desparramada por el suelo.", {
  C: [-4, -4], W: [-11, -5], N: [-19, -6], cab: [-25, -6], inc: -90, cara: { ojo: "cerrado" },
  bL: Dg([-18, -6], [-14, -12], -90), bD: Bz([-18, -6], [-24, -14], "abierta", {}, true),
  pD: pz([-3, -4], [7, -10], [14, -2]), pL: pz([-5, -4], [6, -4], [15, -1], -1), abrigo: [-6, 3], melena: [-12, 6], vaina: "llena",
});
const SENTADO = P("Sentado", "Se sienta de un brinco, apoyado en la mano libre.", {
  C: [-2, -8], W: [-3, -17], N: [-3, -27], cab: [-1, -33], inc: 4, bD: Bz([-3, -25], [-10, -10], "abierta"), bL: Dg([-4, -25], [4, -20], -90),
  pD: pz([-1, -8], [8, -12], [13, -1]), pL: pz([-3, -8], [6, -5], [10, -1], -1), abrigo: [-2, 2],
});
const RODILLA = P("Rodilla", "Con una rodilla en el suelo, se impulsa para levantarse.", {
  C: [-2, -16], W: [-1, -25], N: [1, -35], cab: [3, -41], inc: 8, bD: Bz([2, -33], [8, -20]), bL: Dg([0, -33], [8, -30], -90),
  pD: pz([-1, -16], [8, -1], [13, 0]), pL: pz([-3, -16], [-6, -2], [-14, -1], -1),
});
const INCORPORA = con(IMPULSO_S, { nombre: "Se incorpora", texto: "Se incorpora a la guardia." });
const TRASTABILLA = P("Trastabilla", "Trastabilla hacia atrás, braceando.", { C: [-3, -25], N: [-5, -45], cab: [-4, -51], inc: -10, bD: Bz([-3, -43], [5, -48], "abierta", {}, true), bL: Dg([-6, -43], [-12, -38], -90), pD: pz([-2, -25], [6, -1], [11, 0]), pL: pz([-4, -25], [-13, -2], [-9, 0], -1), cara: { ojo: "abierto", boca: "o" } });
const AGARRADO_A = P("Agarrado", "Lo tienen agarrado: empuja el brazo que lo sujeta con la mano libre.", { C: [-2, -25], N: [-3, -45], cab: [-1, -51], inc: -4, bD: Bz([-1, -43], [8, -42], "abierta"), bL: Dg([-4, -43], [-6, -32], 120), cara: { ojo: "entorna", boca: "dientes" } });
const AGARRADO_B = con(AGARRADO_A, { nombre: "Agarrado: tira", texto: "Tira hacia atrás para soltarse.", C: [-4, -25], N: [-6, -45], cab: [-4, -51], bD: Bz([-5, -43], [4, -41], "agarre") });
const AGARRADO_C = con(AGARRADO_A, { nombre: "Agarrado: patalea", texto: "Le da patadas en la espinilla.", pD: pz([-1, -25], [7, -12], [12, -10]) });
const ATRAPADO_A = P("Atrapado", "El pie atrapado: tira de la pierna con las dos manos.", { C: [-2, -22], N: [2, -38], cab: [5, -43], inc: 26, bD: Bz([2, -36], [8, -12], "agarre"), bL: Dg([1, -36], [6, -14], -90), cara: { ojo: "abierto", boca: "dientes" } });
const ATRAPADO_B = tronco(ATRAPADO_A, -2, -1);
const PARADO = P("Parado", "La parada del rival lo deja paralizado, con la daga desviada.", { bL: Dg([-1, -43], [-6, -50], -90, true, true), cara: { ojo: "abierto_mucho", boca: "o" }, inc: -10 });

/* ---------- Bordes ---------- */
const COLGADO_A = P("Colgado", "Colgado del borde con la mano libre, la daga en la otra; la melena y el abrigo cuelgan.", {
  C: [-2, 14], W: [-1, 5], N: [0, -6], cab: [-1, -12], inc: -10, cara: { ojo: "abierto" },
  bD: Bz([1, -4], [4, -21], "agarre", {}, true), bL: Dg([-1, -4], [-6, 6], 90),
  pD: pz([-1, 14], [1, 27], [2, 38]), pL: pz([-3, 14], [-4, 27], [-3, 38], -1), abrigo: [0, 4], melena: [0, 6], vaina: "llena",
});
const COLGADO_B = con(COLGADO_A, { nombre: "Colgado B", pD: pz([-1, 14], [3, 27], [6, 37]), abrigo: [2, 4] });
const TREPA = P("Trepa", "Sube al borde de un brinco.", { C: [-2, -8], N: [2, -26], cab: [4, -32], inc: 20, bD: Bz([3, -24], [8, -6], "agarre"), pD: pz([-1, -8], [6, -2], [10, -1]), pL: pz([-3, -8], [-6, 4], [-4, 14], -1) });

/* ---------- Partida ---------- */
const ENTRA_SOMBRA = con(ESC_AGAZAPA, { nombre: "Entrada: sale de las sombras", texto: "Aparece agazapado, saliendo de la sombra, y se desenvuelve del abrigo." });
const ENTRA_DAGA = P("Entrada: saca la daga", "Se levanta y saca la daga dándole una vuelta, mirando de reojo.", { bL: Dg([-1, -43], [10, -48], -60, false), cara: { ojo: "entorna" } });
const VIC_GIRA = P("Victoria: hace girar la daga", "Hace girar la daga en la mano, aburrido.", { bL: Dg([-1, -43], [10, -44], -60, false), cara: { ojo: "entorna" }, inc: 2 });
const VIC_GUARDA = P("Victoria: se la guarda", "Guarda la daga en el abrigo y se aparta el pelo de la cara.", { bL: Bz([-1, -43], [3, -38], "puno"), bD: Bz([1, -43], [-3, -53], "abierta", {}, true), cara: { ojo: "abierto" } });
const DERROTA_SENTADO = P("Derrota: sentado", "Sentado en el suelo, abrazado a las rodillas, con el pelo tapándole la cara.", {
  C: [-3, -6], W: [-2, -15], N: [-1, -25], cab: [1, -29], inc: 26, cara: { ojo: "cerrado" },
  bD: Bz([0, -23], [8, -16], "abierta"), bL: Dg([-2, -23], [7, -14], -90), pD: pz([-2, -6], [6, -16], [9, -1]), pL: pz([-4, -6], [4, -15], [7, -1], -1), abrigo: [-2, 3], melena: [0, 3],
});
const DERROTA_MIRA = con(DERROTA_SENTADO, { nombre: "Derrota: levanta la vista", inc: 6, cab: [2, -30], cara: { ojo: "entorna" } });

/* ---------- La estocada a fondo (el Fuerte) y envainar ---------- */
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
/* Tiempos del golpe (datos/personajes/laia.ts): impulso en el 8, activo del 13 al 15, total 44 */
export const FUERTE_CLAVES: Clave[] = [
  [0, mezclaL(GUARDIA, RECOGE, 0.5, "Guardia → Recoge")], [2, RECOGE], [7, IMPULSO], [12, A_FONDO], [20, mezclaL(A_FONDO, VUELVE, 0.45, "A fondo → Vuelve")],
  [25, VUELVE], [34, ENVAINA], [40, mezclaL(ENVAINA, GUARDIA, 0.6, "Envaina → Guardia")],
];
export function fotogramaFuerte(t: number): FotogramaL {
  const pose = enSecuencia(FUERTE_CLAVES, t);
  return { pose, fase: "estocada a fondo", efectos: pose.efectos };
}

/* ---------- Los golpes: claves en los tiempos de sus datos (los ligeros y medios, sin el ritmo lento) ---------- */
const ma = (a: PoseL, b: PoseL, k = 0.5) => mezclaL(a, b, k);
const GOLPES: Partial<Record<IdGolpe, Clave[]>> = {
  ligero: [[0, LIG_ARMA], [4, LIG_DA], [8, LIG_SIGUE], [12, GUARDIA]],
  medio: [[0, MED_ARMA], [6, MED_DA1], [8, MED_RECOGE], [10, MED_DA2], [16, ma(MED_DA2, GUARDIA)], [21, GUARDIA]],
  ligero_abajo: [[0, LA_ARMA], [4, LA_DA], [9, ma(LA_DA, AGACHADO)], [12, AGACHADO]],
  medio_abajo: [[0, MA_ARMA], [8, MA_DA], [14, ma(MA_DA, AGACHADO)], [20, AGACHADO]],
  fuerte_abajo: [[0, FA_ARMA], [6, FA_DESLIZA], [20, FA_LEVANTA], [30, GUARDIA]],
  ligero_arriba: [[0, LAR_ARMA], [4, LAR_DA], [9, ma(LAR_DA, GUARDIA)], [13, GUARDIA]],
  medio_arriba: [[0, MAR_ARMA], [8, MAR_DA], [12, MAR_SIGUE], [19, ma(MAR_SIGUE, GUARDIA)], [23, GUARDIA]],
  antiaereo: [[0, AA_ECHA], [11, AA_SACA], [14, AA_ARRIBA], [24, AA_ENVAINA], [34, GUARDIA]],
  carrera: [[0, CA_SALE], [5, CA_TAJO], [16, ma(CA_TAJO, GUARDIA)], [24, GUARDIA]],
  burla: [[0, GUARDIA], [6, BUR_LANZA], [34, BUR_COGE], [52, GUARDIA]],
  levantarse: [[0, SENTADO], [6, LEV_BARRE], [16, RODILLA], [22, INCORPORA]],
  // aéreos de Medio
  aire_neutro: [[0, AN_ARMA], [6, AN_TAJO], [13, ma(AN_TAJO, CUMBRE)], [20, CUMBRE]],
  aire_adelante: [[0, AAD_ARMA], [7, AAD_DA], [11, AAD_SIGUE], [18, CUMBRE]],
  aire_atras: [[0, AAT_ARMA], [6, AAT_PATADA], [11, ma(AAT_PATADA, CUMBRE)], [17, CUMBRE]],
  aire_arriba: [[0, AAR_ARMA], [6, AAR_DA], [11, ma(AAR_DA, CUMBRE)], [17, CUMBRE]],
  aire_abajo: [[0, AAB_ARMA], [9, AAB_DA], [15, ma(AAB_DA, CUMBRE)], [24, CUMBRE]],
  // especiales
  esp_neutral: [[0, HON_SACA], [4, HON_GIRA], [11, HON_SUELTA], [18, ma(HON_SUELTA, GUARDIA)], [24, GUARDIA]],
  esp_neutral_aire: [[0, con(HON_SACA, { pD: CUMBRE.pD, pL: CUMBRE.pL })], [4, con(HON_GIRA, { pD: CUMBRE.pD, pL: CUMBRE.pL })], [11, con(HON_SUELTA, { pD: CUMBRE.pD, pL: CUMBRE.pL })], [20, CUMBRE]],
  esp_lado: [[0, ma(GUARDIA, LEE, 0.6)], [3, LEE], [23, LEE_MARCA], [32, GUARDIA]],
  esp_k_contra: [[0, CONTRA_APARECE], [4, CONTRA_DA], [10, ma(CONTRA_DA, GUARDIA)], [18, GUARDIA]],
  esp_arriba: [[0, CIELO_ARMA], [5, CIELO_SUBE], [16, CIELO_GIRA]],
  esp_abajo: [[0, ma(GUARDIA, ESC_ENVUELVE)], [4, ESC_ENVUELVE], [12, ESC_AGAZAPA], [18, ma(ESC_AGAZAPA, GUARDIA)]],
  // agarres
  agarre: [[0, ma(GUARDIA, AGA_ALCANZA)], [5, AGA_ALCANZA], [12, AGA_FALLA], [24, GUARDIA]],
  lanzar_adelante: [[0, SUJETA], [7, LZ_ADE], [16, GUARDIA]],
  lanzar_atras: [[0, SUJETA], [5, LZ_ATR_A], [10, LZ_ATR_B], [20, GUARDIA]],
  lanzar_arriba: [[0, SUJETA], [7, LZ_ARR], [16, GUARDIA]],
  lanzar_abajo: [[0, SUJETA], [8, LZ_ABA], [20, GUARDIA]],
  agarre_ligero: [[0, SUJETA], [4, ROBA], [10, ROBA_GUARDA], [15, GUARDIA]],
  agarre_medio: [[0, SUJETA], [6, RODILLAZO], [14, GUARDIA]],
  agarre_fuerte: [[0, SUJETA], [12, POMO], [24, GUARDIA]],
  agarre_especial: [[0, SUJETA], [6, TOCA_CARA], [13, CAMBIA], [26, GUARDIA]],
};
/* Las versiones de Ligero (_l) y Fuerte (_f) de los aéreos duran 0,75 y 1,35 veces la de Medio (sim/aereos.ts) */
const AEREOS = new Set(["neutro", "adelante", "atras", "arriba", "abajo"]);

/* ---------- Todas las poses, por grupos (hoja de revisión y textos del PDF) ---------- */
export const POSES_LAIA: Record<string, PoseL[]> = {
  "Reposo y desplazamiento": [GUARDIA, GUARDIA_B, GIRA_DAGA, TOCA_PELO, andar(0), andar(0.25), andar(0.5), andar(0.75), correr(0), correr(0.25), correr(0.5), correr(0.75), ARRANCA, DERRAPE, PIVOTE, ASIENTA],
  "Aire": [AGACHADO, IMPULSO_S, SUBE, CUMBRE, CAE, CAE_RAPIDA, ATERRIZA, SALTO_PARED, ESQUIVA_AIRE, INDEFENSO_A, INDEFENSO_B],
  "Golpes de suelo": [LIG_ARMA, LIG_DA, LIG_SIGUE, MED_ARMA, MED_DA1, MED_DA2, LA_ARMA, LA_DA, MA_ARMA, MA_DA, FA_ARMA, FA_DESLIZA, LAR_ARMA, LAR_DA, MAR_ARMA, MAR_DA, MAR_SIGUE, AA_ECHA, AA_SACA, AA_ARRIBA, AA_ENVAINA, CA_TAJO, BUR_LANZA, BUR_COGE, LEV_BARRE],
  "Aéreos": [AN_ARMA, AN_TAJO, AAD_ARMA, AAD_DA, AAT_ARMA, AAT_PATADA, AAR_DA, AAB_ARMA, AAB_DA],
  "Especiales": [HON_SACA, HON_GIRA, HON_SUELTA, LEE, LEE_MARCA, CONTRA_APARECE, CONTRA_DA, CIELO_ARMA, CIELO_SUBE, CIELO_GIRA, ESC_ENVUELVE, ESC_AGAZAPA, DEF_DESAPARECE, DEF_PUN_A, DEF_PUN_B],
  "Estocada a fondo": [RECOGE, IMPULSO, A_FONDO, VUELVE, ENVAINA],
  "Agarres": [AGA_ALCANZA, AGA_FALLA, SUJETA, LZ_ADE, LZ_ATR_A, LZ_ATR_B, LZ_ARR, LZ_ABA, ROBA, ROBA_GUARDA, TOCA_CARA, CAMBIA, RODILLAZO, POMO],
  "Defensa y reacciones": [CUBRE, ROTA_A, ROTA_B, RUEDA, GOLPEADO, GOLPEADO_ESPALDA, DESPEDIDO_A, DESPEDIDO_B, DESPEDIDO_ESPALDA, TUMBADO, SENTADO, RODILLA, TRASTABILLA, AGARRADO_A, AGARRADO_B, AGARRADO_C, ATRAPADO_A, PARADO],
  "Bordes y partida": [COLGADO_A, COLGADO_B, TREPA, ENTRA_SOMBRA, ENTRA_DAGA, VIC_GIRA, VIC_GUARDA, DERROTA_SENTADO, DERROTA_MIRA],
};

/* ---------- Estado anterior (los dibujos de paso) y lado del último golpe recibido ---------- */
const previos = new WeakMap<Luchador, { estado: string; anterior: string }>();
export function anotarEstadoL(l: Luchador): void {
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
/* La pose libre del salto según la velocidad vertical */
const poseAire = (vy: number): PoseL => (vy < -2.2 ? SUBE : vy < -0.9 ? ma(SUBE, CUMBRE) : vy <= 0.9 ? CUMBRE : vy <= 2.2 ? ma(CUMBRE, CAE) : CAE);

/* ---------- Qué dibujo toca ---------- */
export function dibujoLaia(l: Luchador, _golpe: Golpe | null, fase: (ciclo: number) => number): DibujoL | null {
  const vy = l.vy / 100;
  if (l.estado === "ataque" && l.golpe) {
    const t = l.golpeT;
    let id = l.golpe as string;
    // Forma ajena: los golpes copiados se dibujan con el suyo propio equivalente (el dibujo con la forma del rival
    // está pendiente)
    const copia = /^esp_k_f\d_(.+)$/.exec(id);
    if (copia) id = copia[1];
    if (id === "fuerte") return { f: fotogramaFuerte(t) };
    // la honda gira mientras la carga
    if ((id === "esp_neutral" || id === "esp_neutral_aire") && t >= 4 && t < 11) {
      const p = GOLPES[id as IdGolpe]![1][1];
      return F(p, correa(p.bD.m, (t * 70 * Math.PI) / 180));
    }
    // la definitiva: desaparece, aparece detrás, puñaladas alternas y remata desenvainando a fondo
    if (id === "definitiva") {
      if (t < 12) return F(DEF_DESAPARECE);
      if (t < 18) return F(ESC_AGAZAPA);
      if (t < 24) return F(CONTRA_APARECE);
      if (t < 54) return F(Math.floor((t - 24) / 3) % 2 ? DEF_PUN_B : DEF_PUN_A);
      if (t < 60) return F(AA_ECHA);
      if (t < 70) return F(A_FONDO);
      if (t < 78) return F(VUELVE);
      return F(ENVAINA);
    }
    // aéreos de Ligero y Fuerte: los dibujos del de Medio, a su tiempo
    const aereo = /^aire_(\w+?)_(l|f)$/.exec(id);
    let claves = GOLPES[id as IdGolpe], tt = tiempoDibujo(l.golpe, t);
    if (aereo && AEREOS.has(aereo[1])) { claves = GOLPES[`aire_${aereo[1]}` as IdGolpe]; tt = Math.floor(t / (aereo[2] === "l" ? 0.75 : 1.35)); }
    else if (copia) tt = t;
    if (!claves) return F(GUARDIA);
    const pose = enSecuencia(claves, tt);
    // el giro aéreo da una vuelta entera mientras corta
    if (id.startsWith("aire_neutro") && tt >= 6 && tt < 13) return F(pose, pose.efectos, ((tt - 6) / 7) * Math.PI * 2);
    return F(pose);
  }
  switch (l.estado) {
    case "quieto": {
      if (l.t < 4 && (anterior(l) === "agachado" || anterior(l) === "aterrizaje")) return F(ma(AGACHADO, GUARDIA, 0.6));
      if (anterior(l) === "correr" && l.t < 12) return F(l.t < 2 ? ma(correr(0.5), DERRAPE) : l.t < 6 ? DERRAPE : ma(DERRAPE, ASIENTA, (l.t - 6) / 6));
      if (l.t < 4 && anterior(l) === "girar") return F(ASIENTA);
      return F(reposo(l.t));
    }
    case "caminar": return F(andar(fase(CICLO_ANDAR)));
    case "correr": return F(l.t < 5 ? ma(ARRANCA, correr(fase(CICLO_CORRER)), l.t / 5) : correr(fase(CICLO_CORRER)));
    case "girar": return F(l.t < 3 ? DERRAPE : l.t < 6 ? PIVOTE : ma(PIVOTE, ARRANCA), undefined, 0, l.t >= 5);
    case "agachado": return F(l.t < 2 && ["quieto", "caminar", "correr"].includes(anterior(l)) ? ma(GUARDIA, AGACHADO) : AGACHADO);
    case "presalto": return F(IMPULSO_S);
    case "aterrizaje": return F(l.t < 3 ? ATERRIZA : AGACHADO);
    case "aire": {
      if (l.pared !== 0 && l.t < 12) return F(SALTO_PARED);
      // el doble salto: una voltereta hacia delante
      if (l.saltosUsados > 0 && l.t < 14) return F(CUMBRE, undefined, (l.t / 14) * Math.PI * 2);
      if (l.caidaRapida) return F(CAE_RAPIDA);
      return F(poseAire(vy));
    }
    case "esquivaAire": return F(ESQUIVA_AIRE);
    case "borde": return F(l.t < 3 ? mover(COLGADO_A, 0, 2) : ciclo([[0, COLGADO_A], [14, COLGADO_B]], 28, l.t));
    case "subirBorde": return F(l.t < 8 ? TREPA : l.t < 13 ? RODILLA : INCORPORA);
    case "agarrando": return F(SUJETA);
    case "guardia": return F(l.aturdido > 0 ? CUBRE_GOLPE : tronco(CUBRE, (l.t >> 2) & 1 ? 1 : 0, 0));
    case "guardiaRota": return F(Math.floor(l.t / 14) % 2 ? ROTA_B : ROTA_A);
    case "esquiva": return F(AGAZAPA);
    case "rodar": return F(RUEDA, undefined, (Math.sign(l.vx) === l.dir || l.vx === 0 ? 1 : -1) * (Math.min(l.t, 18) / 18) * Math.PI * 2);
    case "aturdido": {
      const { atras, leve } = golpeRecibido(l);
      if (l.suelo >= 0 && !l.volteo) return F(atras ? GOLPEADO_ESPALDA : leve ? GOLPEADO_LEVE : GOLPEADO);
      if (atras) return F(DESPEDIDO_ESPALDA);
      return F(Math.floor(l.t / 5) % 2 ? DESPEDIDO_B : DESPEDIDO_A);
    }
    case "tumbado": return F(TUMBADO, undefined, 0, (empujes.get(l) ?? -1) > 0);
    case "levantar": return F(l.t < 4 ? SENTADO : l.t < 12 ? RODILLA : INCORPORA);
    case "tech": return F(l.t < 8 ? RUEDA : INCORPORA, undefined, l.t < 8 ? (l.t / 8) * Math.PI * 2 : 0);
    case "rebote": return F(TRASTABILLA);
    case "agarrado": return F(ciclo([[0, AGARRADO_A], [8, AGARRADO_B], [16, AGARRADO_A], [22, AGARRADO_C], [30, AGARRADO_A]], 34, l.t));
    case "paralizado": return F(PARADO);
    case "reaparicion": return F(GUARDIA);
    case "ko": return F(Math.floor(l.t / 5) % 2 ? DESPEDIDO_B : DESPEDIDO_A);
    case "indefenso": return F(ciclo([[0, INDEFENSO_A], [6, INDEFENSO_B]], 12, l.t));
    default: return F(GUARDIA);
  }
}
/* La trampa de Torvrena: tira del pie */
export function dibujoAtrapadoL(t: number): DibujoL { return F(ciclo([[0, ATRAPADO_A], [10, ATRAPADO_B]], 20, t)); }
/* Entrada, victoria y derrota (con su propio reloj) */
export function dibujoEntradaL(t: number): DibujoL | null {
  if (t < 0) return null;
  if (t < 40) return F(ENTRA_SOMBRA);
  if (t < 46) return F(ma(ENTRA_SOMBRA, ENTRA_DAGA));
  if (t < 84) return F({ ...ENTRA_DAGA, bL: { ...ENTRA_DAGA.bL, ang: -60 + ((t >> 2) % 4) * 90 } });
  if (t < 88) return F(ma(ENTRA_DAGA, GUARDIA));
  return null;
}
export function dibujoVictoriaL(t: number): DibujoL {
  if (t < 50) return F({ ...VIC_GIRA, bL: { ...VIC_GIRA.bL, ang: -60 + ((t >> 2) % 4) * 90 } });
  if (t < 54) return F(ma(VIC_GIRA, VIC_GUARDA));
  return F(tronco(VIC_GUARDA, 0, respiro(t, 60)));
}
export function dibujoDerrotaL(t: number): DibujoL {
  if (t < 100) return F(tronco(DERROTA_SENTADO, 0, respiro(t, 70)));
  if (t < 104) return F(ma(DERROTA_SENTADO, DERROTA_MIRA));
  if (t < 150) return F(DERROTA_MIRA);
  return F(DERROTA_SENTADO);
}
export { GUARDIA as GUARDIA_LAIA };
