/* Brawl: el repertorio de Cassius (docs/brawl/cassius-animacion.md). Cada dibujo es una pose de cuerpo entero (PoseC,
   arte/cassius-disparo.ts) en su estilo: con la ballesta, pose de pistolero de cartel; sin ella, torpe, con los ojos
   cerrados y apartando la cara; las reacciones, con aspaviento (lo que en Torvrena es peso, en él es susto).
   Coordenadas en píxeles desde los pies, mirando a la derecha. D: brazo y pierna cercanos a la cámara; L: lejanos.
   Medidas: cadera a 27 px del suelo, cuello a 46, cabeza a 52; muslo 13,5 y pierna 13; brazo 9 y antebrazo 9. */
import type { Golpe, IdGolpe, Luchador } from "../sim/tipos.ts";
import { tiempoDibujo } from "../datos/ritmo.ts";
import { ik } from "./pixel.ts";
import { arco, lerp, polvo, q, rayas } from "./torvrena-fuerte.ts";
import type { V } from "./torvrena-fuerte.ts";
import { CARGA, DESENFUNDA, DISPARO, ECHA_MANO, POSTURA, PRESUME, bocanadaSobre, fotogramaCarga, fotogramaDesenfundar, fotogramaDisparo, mezclaC } from "./cassius-disparo.ts";
import type { BrazoC, Fotograma, Marcas, PoseC } from "./cassius-disparo.ts";
import { brilloCarga, humoCigarro } from "./cassius-piezas.ts";
import { efectosAtaqueC } from "./cassius-efectos.ts";
import type { CaraCassius } from "./cassius-piezas.ts";

/* ---------- Herramientas ---------- */

type Pierna = [V, V, V, V];
/* Una pierna con la rodilla resuelta (cinemática inversa), doblada hacia delante (adelante 1) o hacia atrás (-1) */
function pz(cad: V, tob: V, punta: V, adelante = 1): Pierna {
  const a = ik(cad, tob, 13.5, 13, 1), b = ik(cad, tob, 13.5, 13, -1);
  const rod = (a[0] - b[0]) * adelante >= 0 ? a : b;
  return [cad, [Math.round(rod[0] * 2) / 2, Math.round(rod[1] * 2) / 2], tob, punta];
}
const con = (p: PoseC, cambios: Partial<PoseC>): PoseC => ({ ...p, ...cambios });
const cara = (p: PoseC, c: CaraCassius): PoseC => ({ ...p, cara: c });
/* El tronco de arriba (cuello, cabeza y brazos) se desplaza; la cintura, la mitad; la cadera y las piernas, nada */
function tronco(p: PoseC, dx: number, dy: number): PoseC {
  if (!dx && !dy) return p;
  const m = (v: V): V => [v[0] + dx, v[1] + dy];
  const mb = (b: BrazoC): BrazoC => ({ ...b, h: m(b.h), c: m(b.c), m: m(b.m) });
  return { ...p, W: [p.W[0] + Math.round(dx / 2), p.W[1] + Math.round(dy / 2)], N: m(p.N), cab: m(p.cab), bL: mb(p.bL), bD: mb(p.bD) };
}
/* Todo el cuerpo se desplaza (para poses que suben y bajan enteras) */
function mover(p: PoseC, dx: number, dy: number): PoseC {
  if (!dx && !dy) return p;
  const m = (v: V): V => [v[0] + dx, v[1] + dy];
  const mb = (b: BrazoC): BrazoC => ({ ...b, h: m(b.h), c: m(b.c), m: m(b.m) });
  const mp = (x: Pierna): Pierna => [m(x[0]), m(x[1]), m(x[2]), m(x[3])];
  return { ...p, C: m(p.C), W: m(p.W), N: m(p.N), cab: m(p.cab), bL: mb(p.bL), bD: mb(p.bD), pL: mp(p.pL), pD: mp(p.pD) };
}
/* Respiración en escalones de un píxel */
const respiro = (t: number, periodo: number, amp = 1) => Math.round((0.5 - 0.5 * Math.cos(((t % periodo) / periodo) * Math.PI * 2)) * amp);
/* Poses sostenidas en ciclo, con un dibujo de paso entre cada dos */
function ciclo(claves: [number, PoseC][], periodo: number, t: number): PoseC {
  const x = ((t % periodo) + periodo) % periodo;
  let i = 0;
  for (let k = 0; k < claves.length; k++) if (x >= claves[k][0]) i = k;
  const A = claves[i][1], fin = i + 1 < claves.length ? claves[i + 1][0] : periodo, B = claves[(i + 1) % claves.length][1];
  return x === fin - 1 && A !== B ? mezclaC(A, B, 0.5) : A;
}
/* Claves de un golpe: [fotograma desde el que vale, pose]. Antes de cada clave, uno o dos intermedios hacia ella (más
   cerca del destino: arranca rápido y llega seco) */
type Clave = [number, PoseC];
function enSecuencia(claves: Clave[], t: number): PoseC {
  let i = 0;
  for (let k = 0; k < claves.length; k++) if (t >= claves[k][0]) i = k;
  const [a, A] = claves[i];
  if (i + 1 < claves.length) {
    const [b, B] = claves[i + 1];
    const hueco = b - a;
    if (hueco >= 6 && t === b - 2) return mezclaC(A, B, 0.35);
    if (hueco >= 3 && t === b - 1) return mezclaC(A, B, 0.7);
  }
  return A;
}
const humo = (g: CanvasRenderingContext2D, m: Marcas) => humoCigarro(g, m.cig);

/* ---------- Reposo ---------- */

const SONRISA: CaraCassius = { boca: "sonrisa", cigarro: 12 };
const MIEDO: CaraCassius = { boca: "dientes", sudor: 2, cigarro: 40 };

/* Chulo: el peso en la pierna de atrás, la de delante suelta, la mano cercana en la cadera por fuera del poncho (el
   codo hacia atrás) y la otra colgando bajo el poncho; la barbilla alta y la sonrisa enorme */
/* Chulo: el peso en la pierna de atrás y la de delante suelta, la mano cercana en la cadera (el codo huesudo hacia
   atrás), la otra colgando bajo el poncho y la ballesta enfundada colgando hacia el suelo; la barbilla alta y la
   sonrisa enorme. Es una pose: no impone nada */
export const GUARDIA: PoseC = {
  nombre: "Guardia", texto: "Chulo: el peso atrás, la mano en la cadera, la ballesta enfundada colgando, la barbilla alta y el cigarro humeando.",
  C: [-1, -27], W: [-1, -35], N: [-1, -46], cab: [1, -52], inc: -8, cara: SONRISA,
  bL: { h: [1, -44], c: [3, -36], m: [4, -29], tipo: "abierta" },
  bD: { h: [-2, -44], c: [-9, -39], m: [-5, -31], tipo: "puno" },
  pL: pz([1, -27], [8, -3], [12, -1]), pD: pz([-2, -27], [-4, -2], [1, -1]),
  poncho: { frente: 0.45, lado: [-2, 1] },
  efectos: humo,
};
/* El peso pasa a la otra pierna: la cadera se le va adelante y la pierna de atrás queda floja, de puntillas */
const GUARDIA_B: PoseC = {
  ...GUARDIA, nombre: "Guardia: cambia el peso", texto: "Cambia el peso a la otra pierna, la cadera adelante y la de atrás floja.",
  C: [0, -27], W: [0, -35], N: [0, -46], cab: [2, -52], inc: -5,
  pL: pz([1, -27], [6, -2], [11, -1]), pD: pz([-2, -27], [-6, -4], [-3, -1]),
  poncho: { frente: 0.45, vuelo: [1, 0], lado: [-1, 1] },
};
/* La calada: echa la cabeza atrás y la brasa se aviva */
const CALADA: PoseC = { ...GUARDIA_B, nombre: "Calada", texto: "Da una calada, la cabeza atrás y la brasa avivada.", cab: [1, -52], inc: -16, cara: { boca: "sonrisa", cigarro: 4, brasa: true } };
/* Con miedo (rival encima o sin coraje): encogido, las rodillas juntas, las manos agarrando el poncho a la altura del
   pecho, un ojo asomando bajo el ala, sudando y con la sonrisa a la fuerza. El cigarro le cuelga. */
/* Con miedo (rival encima o sin coraje): se encoge, junta las rodillas y se agarra el ala del sombrero con las dos manos,
   tirando de él hacia abajo, como si eso lo protegiera; la cabeza metida entre los hombros. El cigarro le cuelga. */
export const GUARDIA_MIEDO: PoseC = {
  nombre: "Guardia con miedo", texto: "Encogido: las rodillas juntas, las dos manos tirando del ala del sombrero hacia abajo, la cabeza metida y sudando.",
  C: [-2, -23], W: [-1, -31], N: [1, -41], cab: [3, -45], inc: 26, ala: 0.25, cara: MIEDO,
  bL: { h: [2, -39], c: [7, -41], m: [9, -50], tipo: "puno" },
  bD: { h: [-1, -39], c: [4, -38], m: [7, -49], tipo: "puno" },
  pL: pz([0, -23], [4, -2], [9, -1]), pD: pz([-3, -23], [-1, -2], [3, -1]),
  poncho: { frente: 0.6, lado: [0, 2] },
  bLDelante: true, cabezaAntes: true, sinPoncho: true,
  efectos: humo,
};
/* Nervioso (coraje medio): los hombros subidos, el peso atrás, la mano de la cadera agarrando el poncho y una gota */
const GUARDIA_NERVIOSA: PoseC = {
  ...GUARDIA, nombre: "Guardia nerviosa", texto: "Con el coraje a medias: los hombros subidos, el peso atrás, la mano agarrando el poncho y una gota de sudor.",
  C: [-2, -26], W: [-2, -34], N: [-1, -44], cab: [1, -49], inc: 6, cara: { boca: "dientes", sudor: 1, cigarro: 26 },
  bD: { h: [-2, -42], c: [-6, -36], m: [-1, -33], tipo: "puno" },
  pL: pz([0, -26], [6, -2], [11, -1]), pD: pz([-3, -26], [-4, -2], [1, -1]),
};
/* Encogido (coraje bajo): las rodillas hacia dentro, la cabeza metida y una mano tirando del ala */
const GUARDIA_ENCOGIDA: PoseC = {
  ...GUARDIA_MIEDO, nombre: "Guardia encogida", texto: "Con poco coraje: las rodillas hacia dentro, la cabeza metida y una mano tirando del ala; tiembla.",
  C: [-2, -24], W: [-1, -32], N: [0, -42], cab: [2, -46], inc: 18, ala: 0.18, cara: { boca: "dientes", sudor: 2, cigarro: 36 },
  bL: { h: [1, -40], c: [4, -34], m: [3, -28], tipo: "abierta" },
  bLDelante: false,
};

/* El gesto de vez en cuando: se toca el ala del sombrero, satisfecho */
const TOCA_ALA: PoseC = con(GUARDIA, {
  nombre: "Toca el ala", texto: "De vez en cuando se toca el ala del sombrero.",
  cab: [2, -52], inc: -2, bD: { h: [-1, -44], c: [6, -48], m: [10, -56], tipo: "puno" }, sinPoncho: true, cabezaAntes: true,
});
/* Sacude la ceniza del cigarro con un golpecito */
const CENIZA: PoseC = con(GUARDIA, {
  nombre: "Ceniza", texto: "Le da un golpecito al cigarro para tirar la ceniza.",
  cara: { boca: "sonrisa", cigarro: 4 }, bD: { h: [-1, -44], c: [5, -42], m: [9, -48], tipo: "abierta" }, sinPoncho: true, cabezaAntes: true,
});

/* ---------- Desplazamiento ---------- */

/* Ciclos atados a la distancia: lo que avanza el cuerpo en un ciclo es lo que el pie apoyado recorre hacia atrás
   (zancada dibujada = zancada × 1,17 por alargar(), entre la parte del ciclo con el pie en el suelo), así no patina.
   Andar: zancadas largas y desgarbadas para que cada paso dure (el ciclo corto se veía apurado, 10-dic-2026) */
const ZANCADA_ANDAR = 30, ZANCADA_CORRER = 32, APOYO_CORRER = 0.38;
/* correr: zancadas largas con más tiempo en el aire (antes iba a unos 6 pasos por segundo) */
export const CICLO_ANDAR = Math.round((ZANCADA_ANDAR * 1.17) / 0.55), CICLO_CORRER = Math.round((ZANCADA_CORRER * 1.17) / APOYO_CORRER);
/* Pie en un ciclo de pasos (fase 0-1): apoyado (de delante a atrás) durante «apoyo» del ciclo y luego en el aire,
   levantado «alza», de atrás a delante. Devuelve [x, y] del tobillo. */
function pie(fase: number, zancada: number, alza: number, apoyo = 0.55): V {
  const f = ((fase % 1) + 1) % 1;
  if (f < apoyo) return [zancada / 2 - (f / apoyo) * zancada, -2];
  const k = (f - apoyo) / (1 - apoyo);
  return [-zancada / 2 + k * zancada, -2 - Math.sin(k * Math.PI) * alza];
}
/* Andar: chulesco, la cadera se mece, la mano en la cadera y el poncho que se balancea; la cabeza sube y baja */
export function andar(fase: number): PoseC {
  const f = ((fase % 1) + 1) % 1;
  // con las piernas abiertas la cadera baja (si no, el pie no llegaría al suelo) y al cruzarlas sube
  const bote = 3 - Math.round(Math.abs(Math.sin(f * Math.PI * 2)) * 3);
  const tD = pie(f, ZANCADA_ANDAR, 5), tL = pie(f + 0.5, ZANCADA_ANDAR, 5);
  const C: V = [0, -27 + bote], W: V = [0, -35 + bote], N: V = [1, -46 + bote];
  const mece = Math.round(Math.sin(f * Math.PI * 2) * 1);
  return {
    nombre: "Andar", texto: "",
    C, W, N, cab: [3, -52 + bote], inc: -5, cara: SONRISA,
    bL: { h: [2, -44 + bote], c: [3 - mece, -36 + bote], m: [4 - mece * 2, -29 + bote], tipo: "abierta" },
    bD: { h: [-1, -44 + bote], c: [-8, -38 + bote], m: [-4, -31 + bote], tipo: "puno" },
    pL: pz(C, tL, [tL[0] + 5, tL[1] + 1]), pD: pz(C, tD, [tD[0] + 5, tD[1] + 1]),
    poncho: { frente: 0.4, vuelo: [-1 - mece, 0], lado: [-2, 1] },
    efectos: humo,
  };
}
/* Correr (rehecha el 11-dic-2026; referencia de intención: la carrera exagerada y angular de Doorman, de Deadlock,
   llevada a un cobarde flacucho que huye). Huye, no corre:
   - muy volcado hacia delante (unos 40°), la cabeza adelantada y metida entre los hombros;
   - zancadas enormes y desgarbadas; la rodilla de la pierna que avanza sube muy alta, más la lejana que la cercana
     (asimetría), y el pie de atrás se queda estirado, de puntillas, en diagonal;
   - la mano lejana aprieta el sombrero contra la cabeza (por la copa);
   - el brazo cercano, casi tieso, da bandazos de atrás abajo a delante arriba, como quien quiere agarrarse a algo; va a
     su propio ritmo (un bandazo por cada dos pasos), así que la pose nunca se repite igual;
   - el poncho flamea detrás y el cigarro tiembla entre los dientes apretados.
   Los pies van atados a la distancia (no patinan): el apoyado recorre la zancada mientras el cuerpo avanza. */
export function correr(fase: number): PoseC {
  const f = ((fase % 1) + 1) % 1;
  // vuelo: el cuerpo sube en el aire entre dos apoyos y baja al apoyar (dos veces por ciclo)
  const vuelo = Math.round((0.5 - 0.5 * Math.cos(f * Math.PI * 4)) * 3);
  const y = -24 - vuelo;
  const tD = pie(f, ZANCADA_CORRER, 8, APOYO_CORRER), tL = pie(f + 0.5, ZANCADA_CORRER, 13, APOYO_CORRER);
  const C: V = [3, y], W: V = [9, y - 6], N: V = [16, y - 13];
  // el bandazo del brazo cercano: de atrás abajo (150°) a delante arriba (-35°), casi estirado
  const a = ((57 + 92 * Math.cos(f * Math.PI * 2)) * Math.PI) / 180, d: V = [Math.cos(a), Math.sin(a)];
  const h: V = [14, y - 12];
  const pl = (t: V): V => [t[0] + 4, t[1]];
  return {
    nombre: "Correr", texto: "Huye: volcado hacia delante, zancadas enormes con la rodilla alta, una mano apretando el sombrero y el otro brazo dando bandazos.",
    C, W, N, cab: [20, y - 16], inc: 34, ala: 0.2, cara: { boca: "dientes", sudor: 1, cigarro: -6 },
    bL: { h: [15, y - 13], c: [16, y - 22], m: [20, y - 27], tipo: "abierta" },
    bD: { h, c: [h[0] + d[0] * 9 - d[1] * 1.5, h[1] + d[1] * 9 + d[0] * 1.5], m: [h[0] + d[0] * 18, h[1] + d[1] * 18], tipo: "abierta" },
    pL: pz(C, pl(tL), [pl(tL)[0] + 5, tL[1] + 1]), pD: pz(C, pl(tD), [pl(tD)[0] + 5, tD[1] + 1]),
    poncho: { frente: 0.15, vuelo: [-8, -2 - vuelo], lado: [-1, -1] },
    efectos: humo,
  };
}
/* Arranque: el primer empujón, muy inclinado, la mano ya yendo al sombrero */
export const ARRANCA: PoseC = {
  nombre: "Arranca", texto: "El primer empujón para huir: se vuelca hacia delante de golpe, la pierna de atrás estirada y la mano ya yendo al sombrero.",
  C: [1, -24], W: [6, -30], N: [12, -38], cab: [16, -42], inc: 30, ala: 0.15, cara: { boca: "dientes", cigarro: -6 },
  bL: { h: [12, -37], c: [14, -45], m: [18, -51], tipo: "abierta" },
  bD: { h: [11, -36], c: [4, -33], m: [-3, -31], tipo: "abierta" },
  pL: pz([2, -24], [11, -4], [15, -2]), pD: pz([0, -24], [-13, -5], [-9, -1]),
  poncho: { frente: 0.2, vuelo: [-6, -2], lado: [-1, 0] },
  efectos: humo,
};
/* Frenazo: echado atrás, el talón clavado y la mano apretando el sombrero */
export const DERRAPE: PoseC = {
  nombre: "Derrape", texto: "Frena echado atrás con el talón clavado, la mano apretando el sombrero y el poncho pasándose de largo.",
  C: [-3, -24], W: [-5, -32], N: [-6, -43], cab: [-4, -49], inc: -12, cara: { boca: "o", cigarro: 20 },
  bL: { h: [-5, -41], c: [-12, -38], m: [-17, -42], tipo: "abierta" },
  bD: { h: [-7, -41], c: [-1, -47], m: [-2, -55], tipo: "abierta" },
  pL: pz([-1, -24], [11, -2], [15, -6]), pD: pz([-5, -24], [-8, -2], [-3, -1]),
  poncho: { frente: 0.2, vuelo: [5, -1], lado: [2, -1] },
  cabezaAntes: true,
  efectos: (g) => polvo(g, q(13, 0), 1, 3),
};
/* Giro al correr: pivota de frente, el poncho abriéndose */
const PIVOTE: PoseC = {
  nombre: "Pivote", texto: "Pivota sobre el pie de delante; el poncho se abre con el giro.",
  C: [0, -25], W: [0, -33], N: [0, -44], cab: [0, -50], inc: 0, cara: { boca: "dientes", cigarro: 12 },
  bL: { h: [4, -42], c: [10, -38], m: [14, -42], tipo: "abierta" },
  bD: { h: [-4, -42], c: [-9, -47], m: [-8, -54], tipo: "abierta" },
  pL: pz([2, -25], [7, -2], [12, -1]), pD: pz([-2, -25], [-6, -2], [-2, -1]),
  poncho: { frente: 1, vuelo: [-4, -3], lado: [-3, -2] },
};
/* Asienta el peso tras frenar o girar */
const ASIENTA: PoseC = con(GUARDIA, { nombre: "Asienta", texto: "Asienta el peso tras frenar.", C: [-1, -26], W: [-1, -34], N: [0, -45], cab: [2, -51], bL: { h: [2, -43], c: [4, -35], m: [5, -28], tipo: "abierta" }, bD: { h: [-1, -43], c: [-8, -37], m: [-4, -30], tipo: "puno" } });

/* ---------- Agacharse, saltar y caer ---------- */

export const AGACHADO: PoseC = {
  nombre: "Agachado", texto: "En cuclillas, encogido, sujetando el ala del sombrero.",
  C: [-2, -15], W: [0, -23], N: [3, -33], cab: [6, -38], inc: 18, cara: { boca: "dientes", cigarro: 20 },
  bL: { h: [4, -31], c: [9, -25], m: [12, -20], tipo: "puno" },
  bD: { h: [1, -31], c: [8, -36], m: [11, -42], tipo: "abierta" },
  pL: pz([0, -15], [6, -2], [11, -1]), pD: pz([-3, -15], [-6, -2], [-1, -1]),
  poncho: { frente: 0.6, lado: [-1, 2] },
  cabezaAntes: true,
  efectos: humo,
};
const IMPULSO: PoseC = con(AGACHADO, { nombre: "Impulso", texto: "Se recoge para saltar.", C: [-1, -19], W: [0, -27], N: [2, -38], cab: [4, -44], inc: 10, pL: pz([1, -19], [5, -2], [10, -1]), pD: pz([-2, -19], [-4, -2], [1, -1]) });
export const SUBE: PoseC = {
  nombre: "Sube", texto: "Estirado hacia arriba, una mano sujetando el sombrero y las piernas colgando.",
  C: [0, -30], W: [0, -38], N: [1, -49], cab: [2, -55], inc: -10, cara: { boca: "sonrisa", cigarro: 20 },
  bL: { h: [2, -47], c: [8, -44], m: [13, -47], tipo: "abierta" },
  bD: { h: [-1, -47], c: [4, -54], m: [3, -61], tipo: "abierta" },
  pL: pz([1, -30], [3, -8], [7, -6]), pD: pz([-2, -30], [-5, -7], [-2, -4]),
  poncho: { frente: 0.4, vuelo: [-1, 2], lado: [0, 1] },
  cabezaAntes: true,
  efectos: humo,
};
export const CUMBRE: PoseC = {
  nombre: "Cumbre", texto: "Arriba del todo: recogido, las rodillas subidas y los brazos abiertos para equilibrarse.",
  C: [0, -28], W: [0, -36], N: [1, -47], cab: [3, -53], inc: 0, cara: { boca: "sonrisa", cigarro: 12 },
  bL: { h: [2, -45], c: [9, -44], m: [14, -40], tipo: "abierta" },
  bD: { h: [-1, -45], c: [-8, -44], m: [-13, -40], tipo: "abierta" },
  pL: pz([1, -28], [8, -14], [12, -13]), pD: pz([-2, -28], [-1, -12], [3, -10]),
  poncho: { frente: 0.5, vuelo: [0, 1], lado: [0, 1] },
  efectos: humo,
};
export const CAE: PoseC = {
  nombre: "Cae", texto: "Cae con las piernas estiradas buscando el suelo, los brazos arriba y el poncho subiéndose.",
  C: [0, -28], W: [0, -36], N: [1, -47], cab: [3, -53], inc: 4, cara: { boca: "o", cigarro: 24 },
  bL: { h: [2, -45], c: [8, -51], m: [12, -57], tipo: "abierta" },
  bD: { h: [-1, -45], c: [-7, -52], m: [-9, -59], tipo: "abierta" },
  pL: pz([1, -28], [5, -3], [10, -3]), pD: pz([-2, -28], [-4, -2], [0, -1]),
  poncho: { frente: 0.5, vuelo: [0, -5], lado: [0, -4] },
};
/* Caída rápida: tieso como un lápiz, las piernas juntas apuntando al suelo y las dos manos apretando el sombrero; el
   poncho, subido por el aire */
const CAE_RAPIDA: PoseC = {
  ...CAE, nombre: "Caída rápida", texto: "Se deja caer tieso como un lápiz, las piernas juntas abajo y las dos manos apretando el sombrero.",
  C: [0, -30], W: [0, -38], N: [1, -49], cab: [2, -54], inc: 10, cara: { boca: "dientes", cigarro: -20 },
  bL: { h: [2, -47], c: [7, -52], m: [6, -58], tipo: "puno" }, bD: { h: [-1, -47], c: [5, -53], m: [4, -59], tipo: "puno" },
  pL: pz([1, -30], [2, -15], [3, -3]), pD: pz([-1, -30], [-1, -15], [-1, -3]),
  poncho: { frente: 0.5, vuelo: [0, -5], lado: [0, -4] },
  cabezaAntes: true, sinPoncho: true,
};
/* Doble salto: patalea en el aire como quien sube una escalera invisible */
const PATALEA_A: PoseC = con(CUMBRE, { nombre: "Patalea", texto: "El doble salto: patalea en el aire.", pL: pz([1, -28], [9, -16], [13, -14]), pD: pz([-2, -28], [-3, -6], [1, -4]), bL: { h: [2, -45], c: [9, -50], m: [14, -55], tipo: "abierta" }, bD: { h: [-1, -45], c: [-6, -38], m: [-10, -33], tipo: "abierta" }, cara: { boca: "dientes", cigarro: 12 } });
const PATALEA_B: PoseC = con(CUMBRE, { nombre: "Patalea B", texto: "", pL: pz([1, -28], [3, -6], [7, -4]), pD: pz([-2, -28], [6, -16], [10, -14]), bL: { h: [2, -45], c: [8, -38], m: [12, -33], tipo: "abierta" }, bD: { h: [-1, -45], c: [-7, -51], m: [-10, -56], tipo: "abierta" }, cara: { boca: "dientes", cigarro: 12 } });
export const ATERRIZA: PoseC = con(AGACHADO, { nombre: "Aterriza", texto: "Aterriza encogido, sujetando el sombrero.", C: [-1, -18], W: [0, -26], N: [2, -37], cab: [5, -42], inc: 14 });
const ESQUIVA_AIRE: PoseC = {
  nombre: "Esquiva en el aire", texto: "Se hace una bola tapándose la cabeza con los brazos.",
  C: [0, -30], W: [1, -37], N: [3, -45], cab: [6, -49], inc: 30, cara: { boca: "mueca", cigarro: 30 },
  bL: { h: [4, -43], c: [10, -47], m: [8, -53], tipo: "puno" },
  bD: { h: [1, -43], c: [8, -48], m: [6, -55], tipo: "puno" },
  pL: pz([1, -30], [9, -22], [12, -20]), pD: pz([-1, -30], [5, -19], [8, -17]),
  poncho: { frente: 0.5, vuelo: [0, 2], lado: [0, 2] },
  bLDelante: true, cabezaAntes: true,
};
/* Indefenso tras la Zancada: cae agitando brazos y piernas, sin control */
const INDEFENSO_A: PoseC = {
  nombre: "Indefenso", texto: "Cae sin control agitando los brazos.",
  C: [0, -30], W: [0, -38], N: [1, -49], cab: [2, -55], inc: -20, ala: -0.3, alza: 2, cara: { boca: "abierta", cigarro: -20 },
  bL: { h: [2, -47], c: [9, -52], m: [15, -55], tipo: "abierta" },
  bD: { h: [-1, -47], c: [-8, -52], m: [-13, -58], tipo: "abierta" },
  pL: pz([1, -30], [7, -10], [11, -8]), pD: pz([-2, -30], [-6, -8], [-2, -6]),
  poncho: { frente: 0.6, vuelo: [0, -4], lado: [0, -4] },
};
const INDEFENSO_B: PoseC = con(INDEFENSO_A, { nombre: "Indefenso B", texto: "", bL: { h: [2, -47], c: [8, -42], m: [14, -39], tipo: "abierta" }, bD: { h: [-1, -47], c: [-8, -42], m: [-14, -38], tipo: "abierta" }, pL: pz([1, -30], [3, -8], [7, -6]), pD: pz([-2, -30], [2, -12], [6, -10]) });
const SALTO_PARED: PoseC = {
  nombre: "Salto en la pared", texto: "Se impulsa de la pared con los dos pies, de espaldas a ella, sujetando el sombrero.",
  C: [2, -30], W: [3, -38], N: [5, -48], cab: [8, -53], inc: -4, cara: { boca: "dientes", cigarro: 12 },
  bL: { h: [6, -46], c: [12, -45], m: [17, -48], tipo: "abierta" },
  bD: { h: [3, -46], c: [9, -52], m: [9, -59], tipo: "abierta" },
  pL: pz([3, -30], [-6, -24], [-7, -20], -1), pD: pz([1, -30], [-8, -20], [-9, -16], -1),
  poncho: { frente: 0.4, vuelo: [-3, 2], lado: [-1, 2] },
  cabezaAntes: true,
};

/* ---------- Defensa ---------- */

/* La guardia de un cobarde: se encoge tapándose la cara con los dos brazos cruzados, de lado, una rodilla subida */
const CUBRE: PoseC = {
  nombre: "Se cubre", texto: "La guardia de un cobarde: encogido, los brazos cruzados delante de la cara y una rodilla subida.",
  C: [-2, -25], W: [-2, -33], N: [0, -43], cab: [2, -48], inc: 22, ala: 0.15, cara: { boca: "mueca", cigarro: 40 },
  bL: { h: [2, -41], c: [9, -41], m: [7, -51], tipo: "puno" },
  bD: { h: [-1, -41], c: [7, -45], m: [9, -53], tipo: "puno" },
  pL: pz([0, -25], [6, -14], [9, -12]), pD: pz([-3, -25], [-4, -2], [1, -1]),
  poncho: { frente: 0.6, lado: [-1, 0] },
  bLDelante: true, sinPoncho: true, cabezaAntes: true,
};
const CUBRE_GOLPE: PoseC = mover(con(CUBRE, { nombre: "Encaja", texto: "Encaja el golpe en los brazos y se le va el cuerpo atrás.", cab: [0, -47], inc: 28, cara: { boca: "o", cigarro: 40, sudor: 1 } }), -1, 0);
/* Guardia rota: mareado, el sombrero torcido, se tambalea */
const ROTA_A: PoseC = {
  nombre: "Guardia rota", texto: "Mareado, el sombrero torcido y los brazos colgando: se tambalea.",
  C: [-2, -25], W: [-3, -33], N: [-3, -44], cab: [-2, -50], inc: 25, ala: 0.4, cara: { boca: "o", cigarro: 60, sudor: 1 },
  bL: { h: [-1, -42], c: [2, -34], m: [3, -26], tipo: "abierta" },
  bD: { h: [-5, -42], c: [-6, -34], m: [-5, -26], tipo: "abierta" },
  pL: pz([0, -25], [5, -2], [10, -1]), pD: pz([-4, -25], [-7, -2], [-2, -1]),
  poncho: { frente: 0.6, lado: [0, 2] },
};
const ROTA_B: PoseC = con(tronco(ROTA_A, 3, 0), { nombre: "Guardia rota B", texto: "", inc: -15, ala: -0.2 });
/* Esquiva en el sitio: se tira al suelo tapándose la cabeza */
const AGAZAPA: PoseC = {
  nombre: "Esquiva", texto: "Se agacha de golpe tapándose la cabeza con las manos.",
  C: [-3, -12], W: [0, -18], N: [4, -26], cab: [7, -29], inc: 45, ala: 0.3, cara: { boca: "mueca", cigarro: 40 },
  bL: { h: [5, -24], c: [11, -27], m: [9, -33], tipo: "abierta" },
  bD: { h: [2, -24], c: [8, -29], m: [6, -35], tipo: "abierta" },
  pL: pz([-1, -12], [6, -2], [11, -1]), pD: pz([-4, -12], [-7, -2], [-2, -1]),
  poncho: { frente: 0.7, lado: [0, 2] },
  cabezaAntes: true,
};
/* Rodar: hecho una bola, con el sombrero apretado contra el pecho */
const RUEDA: PoseC = {
  nombre: "Rueda", texto: "Rueda hecho una bola, abrazado a su sombrero.",
  C: [0, -14], W: [2, -19], N: [5, -24], cab: [7, -27], inc: 60, cara: { boca: "mueca", cigarro: 40 },
  bL: { h: [5, -22], c: [10, -18], m: [7, -14], tipo: "puno" },
  bD: { h: [3, -22], c: [8, -17], m: [5, -13], tipo: "puno" },
  pL: pz([1, -14], [9, -10], [11, -6]), pD: pz([-1, -14], [7, -8], [9, -4]),
  poncho: { frente: 0.6, lado: [1, 3] },
};

/* ---------- Golpes recibidos ---------- */

const GOLPEADO: PoseC = {
  nombre: "Golpeado", texto: "Se dobla con un grito, el sombrero saltando y los brazos abiertos.",
  C: [-3, -26], W: [-6, -33], N: [-9, -43], cab: [-9, -49], inc: -25, ala: -0.35, alza: 3, cara: { boca: "abierta", cigarro: -30 },
  bL: { h: [-7, -41], c: [-2, -45], m: [4, -47], tipo: "abierta" },
  bD: { h: [-11, -41], c: [-17, -44], m: [-22, -41], tipo: "abierta" },
  pL: pz([-1, -26], [6, -3], [11, -4]), pD: pz([-5, -26], [-9, -2], [-4, -1]),
  poncho: { frente: 0.3, vuelo: [6, -1], lado: [3, -1] },
};
const GOLPEADO_LEVE: PoseC = con(mezclaC(GUARDIA, GOLPEADO, 0.5), { nombre: "Golpeado leve", texto: "Un golpe flojo: se le va la cabeza atrás y pone cara de susto.", cara: { boca: "o", cigarro: 20 } });
const GOLPEADO_ESPALDA: PoseC = {
  nombre: "Golpeado por la espalda", texto: "Le pegan por detrás: se arquea hacia delante con los brazos atrás.",
  C: [2, -26], W: [5, -33], N: [9, -42], cab: [12, -47], inc: 25, ala: 0.3, cara: { boca: "abierta", cigarro: 40 },
  bL: { h: [8, -40], c: [2, -38], m: [-4, -37], tipo: "abierta" },
  bD: { h: [6, -40], c: [0, -42], m: [-6, -44], tipo: "abierta" },
  pL: pz([3, -26], [8, -2], [13, -1]), pD: pz([0, -26], [-4, -4], [0, -2]),
  poncho: { frente: 0.4, vuelo: [-6, -1], lado: [-3, -1] },
};
/* Despedido por el aire: aspaviento, brazos y piernas por todas partes, el sombrero separándose */
const DESPEDIDO_A: PoseC = {
  nombre: "Despedido", texto: "Sale volando en aspa, gritando; el sombrero se le separa de la cabeza.",
  C: [0, -28], W: [-2, -36], N: [-4, -46], cab: [-5, -52], inc: -30, ala: -0.5, alza: 5, cara: { boca: "abierta", cigarro: -40 },
  bL: { h: [-2, -44], c: [5, -49], m: [11, -53], tipo: "abierta" },
  bD: { h: [-6, -44], c: [-13, -49], m: [-19, -51], tipo: "abierta" },
  pL: pz([2, -28], [10, -16], [14, -18]), pD: pz([-2, -28], [-1, -6], [3, -4]),
  poncho: { frente: 0.6, vuelo: [6, -4], lado: [3, -3] },
};
const DESPEDIDO_B: PoseC = con(DESPEDIDO_A, { nombre: "Despedido B", texto: "", bL: { h: [-2, -44], c: [4, -38], m: [9, -33], tipo: "abierta" }, bD: { h: [-6, -44], c: [-12, -39], m: [-17, -35], tipo: "abierta" }, pL: pz([2, -28], [4, -6], [8, -4]), pD: pz([-2, -28], [6, -16], [10, -18]) });
const DESPEDIDO_ESPALDA: PoseC = con(GOLPEADO_ESPALDA, { nombre: "Despedido por la espalda", texto: "", pL: pz([3, -26], [-1, -8], [2, -6]), pD: pz([0, -26], [-6, -10], [-3, -8]) });
/* Tumbado boca arriba (cabeza atrás), el sombrero tapándole la cara */
const TUMBADO: PoseC = {
  nombre: "Tumbado", texto: "Boca arriba, el sombrero tapándole la cara y los brazos abiertos.",
  C: [4, -4], W: [-4, -5], N: [-14, -6], cab: [-20, -7], inc: -95, ala: 0, cara: { boca: "o", cigarro: -60 },
  bL: { h: [-12, -7], c: [-12, -15], m: [-8, -21], tipo: "abierta" },
  bD: { h: [-12, -5], c: [-17, -1], m: [-24, -1], tipo: "abierta" },
  pL: pz([5, -4], [16, -10], [21, -13]), pD: pz([3, -4], [16, -2], [20, -6]),
  poncho: { frente: 0.5, lado: [0, 0] },
};
const DESPEGA: PoseC = con(TUMBADO, { nombre: "Despega", texto: "Levanta la cabeza del suelo.", N: [-12, -10], cab: [-17, -13], inc: -60 });
const SENTADO: PoseC = {
  nombre: "Sentado", texto: "Sentado en el suelo, aturdido, sujetándose el sombrero.",
  C: [-2, -6], W: [-3, -14], N: [-3, -25], cab: [-1, -31], inc: 10, ala: 0.2, cara: { boca: "o", cigarro: 40 },
  bL: { h: [-1, -23], c: [-6, -16], m: [-9, -8], tipo: "abierta" },
  bD: { h: [-4, -23], c: [1, -29], m: [0, -36], tipo: "abierta" },
  pL: pz([0, -6], [10, -10], [16, -3]), pD: pz([-2, -6], [12, -5], [17, -2]),
  poncho: { frente: 0.6, lado: [1, 2] },
  cabezaAntes: true,
};
const RODILLA: PoseC = {
  nombre: "Rodilla", texto: "Con una rodilla en el suelo, se impulsa con la mano para levantarse.",
  C: [-2, -15], W: [-1, -23], N: [1, -34], cab: [3, -40], inc: 14, cara: { boca: "dientes", cigarro: 24 },
  bL: { h: [2, -32], c: [6, -24], m: [8, -16], tipo: "abierta" },
  bD: { h: [-1, -32], c: [3, -24], m: [5, -17], tipo: "abierta" },
  pL: pz([0, -15], [8, -2], [13, -1]), pD: pz([-3, -15], [-6, -2], [-11, -1]),
  poncho: { frente: 0.6, lado: [0, 2] },
};
const INCORPORA: PoseC = con(mezclaC(RODILLA, GUARDIA, 0.6), { nombre: "Se incorpora", texto: "Se pone de pie sacudiéndose el poncho." });
/* Agarrado: forcejea a lo cómico; patalea, tira y suplica */
const AGARRADO_A: PoseC = {
  nombre: "Agarrado", texto: "Agarrado del cuello del poncho: empuja el brazo que lo sujeta.",
  C: [-2, -27], W: [-1, -35], N: [1, -46], cab: [2, -51], inc: -10, ala: -0.2, cara: { boca: "dientes", sudor: 2, cigarro: 30 },
  bL: { h: [2, -44], c: [9, -44], m: [14, -45], tipo: "abierta" },
  bD: { h: [-1, -44], c: [6, -42], m: [12, -43], tipo: "abierta" },
  pL: pz([0, -27], [5, -3], [10, -2]), pD: pz([-3, -27], [-6, -4], [-1, -2]),
  poncho: { frente: 0.5, vuelo: [2, -1], lado: [1, -1] },
};
const AGARRADO_B: PoseC = con(AGARRADO_A, { nombre: "Agarrado: tira", texto: "Tira hacia atrás para soltarse, de puntillas.", C: [-4, -27], W: [-4, -35], N: [-3, -46], cab: [-3, -51], inc: -20, bL: { h: [-2, -44], c: [6, -44], m: [12, -45], tipo: "abierta" }, bD: { h: [-5, -44], c: [3, -43], m: [10, -44], tipo: "abierta" }, pD: pz([-5, -27], [-10, -4], [-6, -6]) });
const AGARRADO_C: PoseC = con(AGARRADO_A, { nombre: "Agarrado: patalea", texto: "Patalea con la pierna que se ve.", pL: pz([0, -27], [11, -14], [15, -12]), cara: { boca: "abierta", sudor: 2, cigarro: -10 } });
/* Atrapado en una trampa: tira del pie atrapado con las dos manos */
const ATRAPADO_A: PoseC = {
  nombre: "Atrapado", texto: "El pie atrapado: tira de la pierna con las dos manos, desesperado.",
  C: [-3, -24], W: [0, -31], N: [4, -40], cab: [7, -44], inc: 35, cara: { boca: "dientes", sudor: 2, cigarro: 40 },
  bL: { h: [5, -38], c: [8, -30], m: [5, -22], tipo: "puno" },
  bD: { h: [2, -38], c: [5, -30], m: [3, -22], tipo: "puno" },
  pL: pz([-1, -24], [4, -2], [9, -1]), pD: pz([-4, -24], [-6, -2], [-1, -1]),
  poncho: { frente: 0.6, lado: [0, 2] },
};
const ATRAPADO_B: PoseC = con(tronco(ATRAPADO_A, -2, -2), { nombre: "Atrapado: tirón", texto: "", inc: 10, cara: { boca: "mueca", sudor: 2, cigarro: 40 } });
/* Parado (le pararon el golpe): congelado a medio gesto, con cara de «oh, no» */
const PARADO: PoseC = cara(mover(tronco(GUARDIA, -2, 1), 0, 0), { boca: "o", sudor: 1, cigarro: 40 });
const TRASTABILLA: PoseC = con(GOLPEADO_LEVE, { nombre: "Trastabilla", texto: "Rebota y se tambalea hacia atrás.", pD: pz([-5, -26], [-10, -3], [-6, -5]) });

/* ---------- Bordes ---------- */

const COLGADO_A: PoseC = {
  nombre: "Colgado", texto: "Colgado del borde con las dos manos por encima de la cabeza, mirando arriba con miedo y las piernas colgando.",
  C: [1, -24], W: [2, -33], N: [3, -44], cab: [5, -49], inc: -22, ala: -0.1, cara: { boca: "dientes", sudor: 2, cigarro: 60 },
  bL: { h: [5, -43], c: [9, -51], m: [11, -59], tipo: "puno" },
  bD: { h: [2, -42], c: [6, -51], m: [8, -59], tipo: "puno" },
  pL: pz([2, -24], [5, -3], [8, -1]), pD: pz([0, -24], [-2, -2], [1, 0]),
  poncho: { frente: 0.4, vuelo: [0, 1], lado: [0, 1] },
  cabezaAntes: true, sinPoncho: true,
};
const COLGADO_B: PoseC = con(COLGADO_A, { nombre: "Colgado B", texto: "Patalea buscando apoyo en la pared.", pL: pz([2, -24], [9, -9], [12, -7]), pD: pz([0, -24], [-3, -4], [0, -2]) });
const TREPA: PoseC = {
  nombre: "Trepa", texto: "Sube a duras penas: la rodilla en el borde y las manos empujando, resoplando.",
  C: [2, -20], W: [4, -28], N: [7, -38], cab: [10, -42], inc: 28, cara: { boca: "mueca", cigarro: 40 },
  bL: { h: [8, -36], c: [12, -40], m: [13, -45], tipo: "abierta" },
  bD: { h: [6, -36], c: [10, -38], m: [11, -44], tipo: "abierta" },
  pL: pz([3, -20], [11, -24], [13, -19]), pD: pz([1, -20], [-2, -4], [1, -2]),
  poncho: { frente: 0.5, lado: [0, 1] },
  sinPoncho: true,
};

/* ---------- Partida: entrada, victoria y derrota ---------- */

/* Entrada: llega silbando con el sombrero calado y se toca el ala, saludando */
const ENTRA_SILBA: PoseC = con(GUARDIA, { nombre: "Entrada: silba", texto: "Llega silbando, el sombrero calado.", cab: [2, -52], inc: 10, ala: 0.15, cara: { boca: "sopla", cigarro: 40 } });
const ENTRA_SALUDA: PoseC = con(TOCA_ALA, { nombre: "Entrada: saluda", texto: "Se toca el ala del sombrero, saludando.", inc: -8 });
/* Victoria: presume, le cuenta a nadie lo bien que lo hizo y le sopla a la ballesta */
const VIC_PRESUME: PoseC = con(PRESUME, { nombre: "Victoria: presume", texto: "Le echa humo a la ballesta, muy satisfecho." });
const VIC_CUENTA: PoseC = {
  nombre: "Victoria: lo cuenta", texto: "Abre los brazos contándole a nadie lo bien que lo hizo, con la ballesta en alto.",
  C: [-1, -27], W: [-1, -35], N: [0, -46], cab: [2, -52], inc: -14, cara: { boca: "abierta", cigarro: 12 },
  bL: { h: [2, -44], c: [9, -46], m: [15, -50], tipo: "abierta" },
  bD: { h: [-1, -44], c: [-6, -51], m: [-4, -59], tipo: "agarre", ang: -100 },
  pL: pz([1, -27], [7, -2], [12, -1]), pD: pz([-2, -27], [-4, -2], [1, -1]),
  poncho: { frente: 0.6, lado: [-2, -2] },
  ballesta: { ang: -100, tensa: 1, virote: false, abajo: [1, 0] },
};
/* Derrota: se hace el muerto... y mira de reojo si ha funcionado */
const DERROTA_MUERTO: PoseC = con(TUMBADO, { nombre: "Derrota: se hace el muerto", texto: "Tirado boca arriba, la lengua fuera, haciéndose el muerto.", cara: { boca: "o", cigarro: -80 } });
const DERROTA_MIRA: PoseC = con(DESPEGA, { nombre: "Derrota: mira de reojo", texto: "Levanta un poco el ala para ver si ha colado.", cara: { boca: "dientes", cigarro: -60 }, ala: -0.3 });

/* ---------- Golpes ----------
   Fotogramas activos según los datos (datos/personajes/cassius.ts): la pose de impacto se ve mientras su caja está
   activa. Los golpes sin ballesta son torpes: anticipación exagerada y lenta, impacto con la cara apartada y los ojos
   cerrados (mueca), recuperación tambaleante. */

/* Ligero: la bofetada de alguien que no ha pegado nunca (activo 6-7, total 17), en cinco tiempos:
   1. prepara: el brazo bien atrás y arriba con la mano abierta del todo, y la cara ya apartada;
   2. impulso: gira el tronco y se le va todo el peso adelante, de más;
   3. contacto: la palma llega a la cara del rival a la altura de la cabeza, los dedos hacia arriba, ¡plaf!;
   4. reacción: la mano rebota y la sacude, le ha dolido a él;
   5. recupera: descompensado, se recompone tirándose del poncho */
const BOF_ARMA: PoseC = {
  nombre: "Bofetada: prepara", texto: "Echa el brazo muy atrás y arriba con la mano abierta del todo; la cara ya apartada y el otro brazo delante, por si acaso.",
  C: [-2, -27], W: [-3, -35], N: [-4, -46], cab: [-3, -52], inc: -22, cara: { boca: "mueca", cigarro: 20 },
  bL: { h: [-2, -44], c: [4, -43], m: [8, -47], tipo: "abierta" },
  bD: { h: [-5, -44], c: [-12, -50], m: [-15, -59], tipo: "abierta", palma: true },
  pL: pz([0, -27], [8, -4], [12, -3]), pD: pz([-3, -27], [-6, -2], [-1, -1]),
  poncho: { frente: 0.5, lado: [-2, -1] },
  sinPoncho: true,
};
const BOF_IMPULSO: PoseC = {
  nombre: "Bofetada: impulso", texto: "Gira el tronco y se le va todo el peso adelante, con un paso de más; el brazo pasa por encima de la cabeza.",
  C: [2, -26], W: [4, -34], N: [5, -45], cab: [2, -51], inc: -30, cara: { boca: "mueca", cigarro: 20 },
  bL: { h: [6, -43], c: [1, -38], m: [-4, -36], tipo: "abierta" },
  bD: { h: [3, -43], c: [3, -54], m: [10, -58], tipo: "abierta", palma: true },
  pL: pz([3, -26], [13, -3], [18, -2]), pD: pz([1, -26], [-6, -5], [-3, -2]),
  poncho: { frente: 0.4, vuelo: [-2, 0], lado: [-1, -2] },
  sinPoncho: true,
};
const BOF_DA: PoseC = {
  nombre: "Bofetada", texto: "¡Plaf! La palma abierta llega a la cara del rival, los dedos hacia arriba; él aparta la cara y cierra el cuerpo hasta en el golpe.",
  C: [3, -26], W: [5, -34], N: [6, -45], cab: [1, -51], inc: -36, ala: -0.1, cara: { boca: "mueca", cigarro: 20 },
  bL: { h: [6, -43], c: [1, -39], m: [-3, -38], tipo: "abierta" },
  bD: { h: [4, -43], c: [12, -44], m: [18, -50], tipo: "abierta", palma: true },
  pL: pz([4, -26], [14, -2], [19, -1]), pD: pz([2, -26], [-5, -6], [-2, -3]),
  poncho: { frente: 0.4, vuelo: [-3, 0], lado: [-1, -2] },
  sinPoncho: true,
  efectos: (g) => { plaf(g, q(22, -51)); rayas(g, [[q(6, -56), q(14, -52)], [q(8, -60), q(16, -56)]]); },
};
const BOF_REBOTA: PoseC = {
  nombre: "Bofetada: le duele", texto: "La mano rebota y la sacude en el aire: le ha dolido más a él. El cuerpo se le queda delante, descompensado.",
  C: [2, -26], W: [3, -34], N: [3, -45], cab: [2, -51], inc: 6, cara: { boca: "o", cigarro: 30 },
  bL: { h: [4, -43], c: [0, -37], m: [-3, -33], tipo: "abierta" },
  bD: { h: [1, -43], c: [8, -40], m: [11, -46], tipo: "abierta" },
  pL: pz([3, -26], [13, -2], [18, -1]), pD: pz([1, -26], [-6, -4], [-3, -1]),
  poncho: { frente: 0.4, vuelo: [1, 0], lado: [-1, 0] },
  sinPoncho: true,
  efectos: (g) => rayas(g, [[q(14, -50), q(16, -44)], [q(9, -51), q(9, -45)]]),
};
const BOF_RECUPERA: PoseC = con(mezclaC(BOF_REBOTA, GUARDIA, 0.55), { nombre: "Bofetada: se recompone", texto: "Se recompone tirándose del poncho, como si no hubiera pasado nada.", cara: { boca: "dientes", cigarro: 20 } });

/* Medio: patadita a la espinilla que casi le tumba (activo 8-10, total 24) */
const PAT_ARMA: PoseC = {
  nombre: "Patadita: arma", texto: "Recoge la pierna como para una gran patada, con los brazos abiertos para equilibrarse.",
  C: [-2, -28], W: [-3, -36], N: [-3, -47], cab: [-1, -53], inc: -8, cara: { boca: "dientes", cigarro: 12 },
  bL: { h: [-1, -45], c: [5, -45], m: [10, -48], tipo: "abierta" },
  bD: { h: [-5, -45], c: [-11, -43], m: [-16, -46], tipo: "abierta" },
  pL: pz([-1, -28], [6, -18], [4, -11], -1), pD: pz([-3, -28], [-5, -2], [0, -1]),
  poncho: { frente: 0.4, lado: [-1, -2] },
  sinPoncho: true,
};
const PAT_DA: PoseC = {
  nombre: "Patadita", texto: "La patada a la espinilla, corta y con la punta; se echa atrás para no acercarse, los brazos como aspas y el pie de apoyo dando un saltito.",
  C: [-4, -28], W: [-7, -35], N: [-10, -45], cab: [-10, -51], inc: -26, cara: { boca: "mueca", cigarro: 20 },
  bL: { h: [-8, -43], c: [-3, -50], m: [1, -57], tipo: "abierta" },
  bD: { h: [-12, -43], c: [-18, -45], m: [-23, -50], tipo: "abierta" },
  pL: pz([-2, -28], [12, -13], [18, -13]), pD: pz([-5, -28], [-7, -4], [-2, -3]),
  poncho: { frente: 0.3, vuelo: [3, 0], lado: [1, -2] },
  sinPoncho: true,
};
const PAT_TAMBALEA: PoseC = con(mezclaC(PAT_DA, GUARDIA, 0.45), { nombre: "Patadita: se tambalea", texto: "Recupera el equilibrio a saltitos.", cara: { boca: "o", cigarro: 20 } });

/* Fuerte: culatazo con la ballesta (activo 15-18, total 42): la saca, la alza a dos manos por la proa, golpea con la
   culata pasándose de largo y tropieza */
const CUL_SACA: PoseC = {
  nombre: "Culatazo: la saca", texto: "Saca la ballesta y la coge por la proa con las dos manos, como un garrote.",
  C: [-2, -27], W: [-2, -35], N: [-2, -46], cab: [0, -52], inc: -4, cara: { boca: "dientes", cigarro: 12 },
  bL: { h: [0, -44], c: [-5, -48], m: [-9, -54], tipo: "agarre", ang: -130 },
  bD: { h: [-3, -44], c: [-9, -49], m: [-11, -55], tipo: "agarre", ang: -130 },
  pL: pz([0, -27], [6, -2], [11, -1]), pD: pz([-3, -27], [-6, -2], [-1, -1]),
  poncho: { frente: 0.5, lado: [-2, -2] },
  ballesta: { ang: -130, tensa: 1, virote: false, abajo: [1, 0] },
  sinPoncho: true, bLDelante: true,
};
const CUL_ALZA: PoseC = {
  nombre: "Culatazo: alza", texto: "La alza por encima de la cabeza, echado atrás, de puntillas: una anticipación enorme para tan poco.",
  C: [-3, -28], W: [-5, -36], N: [-7, -47], cab: [-5, -53], inc: -14, cara: { boca: "dientes", cigarro: 0 },
  bL: { h: [-5, -45], c: [-8, -54], m: [-8, -62], tipo: "agarre", ang: -150 },
  bD: { h: [-8, -45], c: [-12, -53], m: [-11, -62], tipo: "agarre", ang: -150 },
  pL: pz([-1, -28], [6, -3], [11, -3]), pD: pz([-4, -28], [-8, -3], [-4, -3]),
  poncho: { frente: 0.5, lado: [-2, -3] },
  ballesta: { ang: -150, tensa: 1, virote: false, abajo: [1, 0] },
  sinPoncho: true, bLDelante: true,
};
const CUL_DA: PoseC = {
  nombre: "Culatazo", texto: "Baja la ballesta con todo el cuerpo y la culata golpea por delante; los ojos cerrados y la cara apartada.",
  C: [2, -25], W: [5, -32], N: [9, -42], cab: [9, -48], inc: 15, cara: { boca: "mueca", cigarro: 30 },
  bL: { h: [10, -40], c: [16, -38], m: [20, -42], tipo: "agarre", ang: 30 },
  bD: { h: [7, -40], c: [13, -36], m: [17, -39], tipo: "agarre", ang: 30 },
  pL: pz([3, -25], [13, -3], [18, -2]), pD: pz([0, -25], [-10, -4], [-6, -1]),
  poncho: { frente: 0.3, vuelo: [-4, -2], lado: [-1, -2] },
  ballesta: { ang: 30, tensa: 1, virote: false, abajo: [0, 1] },
  sinPoncho: true, bLDelante: true,
  efectos: (g) => rayas(g, [[q(14, -60), q(24, -48)], [q(20, -62), q(28, -50)]]),
};
const CUL_PASA: PoseC = {
  nombre: "Culatazo: se pasa", texto: "Se pasa de largo con la inercia, doblado hacia delante, con la ballesta casi en el suelo.",
  C: [4, -23], W: [8, -29], N: [13, -37], cab: [15, -42], inc: 35, cara: { boca: "o", cigarro: 40 },
  bL: { h: [13, -35], c: [17, -28], m: [20, -20], tipo: "agarre", ang: 75 },
  bD: { h: [11, -35], c: [15, -27], m: [18, -20], tipo: "agarre", ang: 75 },
  pL: pz([5, -23], [15, -2], [20, -1]), pD: pz([2, -23], [-8, -6], [-5, -2]),
  poncho: { frente: 0.3, vuelo: [-2, -1], lado: [0, -1] },
  ballesta: { ang: 75, tensa: 1, virote: false, abajo: [-1, 0] },
  sinPoncho: true, bLDelante: true,
};
const CUL_GUARDA: PoseC = con(mezclaC(CUL_PASA, GUARDIA, 0.6), { nombre: "Culatazo: la guarda", texto: "Se endereza y se la guarda, mirando a ver si alguien lo vio.", ballesta: undefined, bLDelante: false, cara: { boca: "dientes", cigarro: 20 } });

/* Abajo ligero: pisotón (activo 5-7, total 16) */
const PIS_ALZA: PoseC = con(GUARDIA, { nombre: "Pisotón: alza", texto: "Levanta la rodilla muy alto con los brazos arriba, como un niño a punto de pisar un charco.", pL: pz([1, -27], [9, -22], [11, -15]), inc: 10, cara: { boca: "dientes", cigarro: 20 }, bD: { h: [-2, -44], c: [-8, -50], m: [-11, -56], tipo: "abierta" }, bL: { h: [1, -44], c: [6, -50], m: [9, -55], tipo: "abierta" }, sinPoncho: true });
const PIS_DA: PoseC = con(GUARDIA, { nombre: "Pisotón", texto: "Pisa con la bota con todas sus fuerzas (que son pocas), la cara apartada y los brazos abajo de golpe.", C: [0, -25], W: [0, -33], N: [1, -44], cab: [3, -49], pL: pz([1, -25], [11, -10], [16, -1]), inc: 30, cara: { boca: "mueca", cigarro: 40 }, bD: { h: [-1, -42], c: [-6, -36], m: [-9, -30], tipo: "puno" }, bL: { h: [2, -42], c: [5, -35], m: [6, -28], tipo: "puno" }, sinPoncho: true, efectos: (g) => polvo(g, q(16, 0), 1, 3) });

/* Abajo medio: patada de tierra, levanta tierra a la cara del rival (activo 9-12, total 28) */
const TIE_ARMA: PoseC = {
  nombre: "Patada de tierra: arma", texto: "Echa el pie atrás arrastrando la punta por el suelo, mirando de reojo.",
  C: [0, -25], W: [2, -33], N: [4, -43], cab: [7, -48], inc: 10, cara: { boca: "dientes", cigarro: 12 },
  bL: { h: [5, -41], c: [10, -38], m: [13, -40], tipo: "abierta" },
  bD: { h: [2, -41], c: [-4, -38], m: [-9, -40], tipo: "abierta" },
  pL: pz([1, -25], [6, -2], [11, -1]), pD: pz([-2, -25], [-12, -3], [-15, -1]),
  poncho: { frente: 0.4, lado: [-1, 0] },
  sinPoncho: true,
};
const TIE_DA: PoseC = {
  nombre: "Patada de tierra", texto: "Barre el suelo con la punta hacia delante y la tierra sale volando a la cara del rival.",
  C: [-1, -26], W: [-3, -34], N: [-4, -45], cab: [-2, -51], inc: -12, cara: { boca: "sonrisa", cigarro: 12 },
  bL: { h: [-2, -43], c: [3, -40], m: [6, -44], tipo: "abierta" },
  bD: { h: [-5, -43], c: [-11, -41], m: [-15, -44], tipo: "abierta" },
  pL: pz([0, -26], [13, -8], [18, -6]), pD: pz([-2, -26], [-5, -2], [0, -1]),
  poncho: { frente: 0.3, vuelo: [2, 0], lado: [1, -2] },
  sinPoncho: true,
  efectos: (g) => { polvo(g, q(20, -6), 1, 4); polvo(g, q(26, -16), 1, 3); polvo(g, q(30, -28), 1, 3); },
};

/* Abajo fuerte: barrido que lo deja sentado (activo 13-16, total 38) */
const BAR_ARMA: PoseC = con(AGACHADO, { nombre: "Barrido: arma", texto: "Se agacha apoyando una mano en el suelo.", bD: { h: [1, -31], c: [-3, -23], m: [-4, -14], tipo: "abierta" } });
const BAR_DA: PoseC = {
  nombre: "Barrido", texto: "Barre con la pierna estirada en un arco bajo; el cuerpo, inclinado atrás con las manos en el suelo.",
  C: [-3, -11], W: [-5, -19], N: [-6, -30], cab: [-4, -36], inc: -10, cara: { boca: "mueca", cigarro: 20 },
  bL: { h: [-4, -28], c: [-6, -19], m: [-8, -10], tipo: "abierta" },
  bD: { h: [-7, -28], c: [-11, -19], m: [-13, -9], tipo: "abierta" },
  pL: pz([-1, -11], [12, -6], [25, -3]), pD: pz([-4, -11], [-9, -2], [-4, -1]),
  poncho: { frente: 0.5, lado: [0, 2] },
  efectos: (g) => { arco(g, q(-3, -6), 18, 28, -10, 30); polvo(g, q(24, 0), 1, 3); },
};
const BAR_SENTADO: PoseC = con(SENTADO, { nombre: "Barrido: sentado", texto: "Acaba sentado en el suelo, sorprendido de sí mismo.", cara: { boca: "o", cigarro: 30 } });

/* Arriba ligero: manotazo al aire (activo 5-7, total 16), como quien espanta una avispa: el brazo agitándose por encima
   de la cabeza mientras el cuerpo se echa atrás y la cara se aparta hacia el suelo */
const MANO_ARMA: PoseC = con(GUARDIA, { nombre: "Manotazo: se encoge", texto: "Se encoge mirando arriba de reojo.", C: [-1, -26], W: [-2, -34], N: [-2, -44], cab: [0, -50], bD: { h: [-3, -42], c: [2, -38], m: [5, -45], tipo: "abierta" }, sinPoncho: true, inc: 10, cara: { boca: "dientes", cigarro: 30 } });
const MANO_DA: PoseC = {
  nombre: "Manotazo", texto: "Manotea por encima de la cabeza con la cara vuelta hacia el suelo, echado atrás como si le fuera a picar algo.",
  C: [-2, -27], W: [-4, -35], N: [-5, -45], cab: [-3, -50], inc: 35, ala: 0.2, cara: { boca: "mueca", cigarro: 40 },
  bL: { h: [-3, -43], c: [-8, -38], m: [-12, -40], tipo: "abierta" },
  bD: { h: [-6, -43], c: [-1, -53], m: [6, -61], tipo: "abierta" },
  pL: pz([0, -27], [7, -2], [12, -1]), pD: pz([-3, -27], [-8, -3], [-5, -1]),
  poncho: { frente: 0.4, lado: [-1, -3] },
  sinPoncho: true,
  efectos: (g) => arco(g, q(-2, -52), 10, 15, -140, -50),
};
const MANO_DA_B: PoseC = con(MANO_DA, { nombre: "Manotazo: otra vez", texto: "Y otra vez, hacia el otro lado.", bD: { h: [-6, -43], c: [-8, -54], m: [-6, -63], tipo: "abierta" }, efectos: (g) => arco(g, q(-4, -52), 10, 15, -120, -60) });

/* Arriba medio: el sombrerazo (activo 9-12, total 26): se arranca el sombrero y lo usa desesperado como un matamoscas
   por encima de la cabeza; luego se lo vuelve a poner de un golpe. Sin el sombrero se le ve la cabeza entera (el cráneo
   con la melena aplastada) y el flequillo le tapa los ojos */
const SOM_QUITA: PoseC = con(GUARDIA, {
  nombre: "Sombrerazo: se lo arranca", texto: "Se arranca el sombrero de la cabeza de un tirón; queda la melena aplastada y el flequillo sobre los ojos.",
  cab: [1, -52], inc: -6, cara: { boca: "dientes", cigarro: 12, sinSombrero: true },
  bD: { h: [-2, -44], c: [4, -52], m: [5, -62], tipo: "puno" }, sombreroMano: -10, sinPoncho: true,
});
const SOM_ATRAS: PoseC = {
  nombre: "Sombrerazo: lo echa atrás", texto: "Echa el sombrero atrás por encima del hombro, agachado y mirando arriba con miedo.",
  C: [-2, -25], W: [-3, -33], N: [-3, -44], cab: [-1, -50], inc: -18, cara: { boca: "dientes", cigarro: 20, sinSombrero: true },
  bL: { h: [-1, -42], c: [4, -42], m: [8, -46], tipo: "abierta" },
  bD: { h: [-4, -42], c: [-10, -48], m: [-15, -55], tipo: "puno" }, sombreroMano: -140,
  pL: pz([0, -25], [7, -3], [12, -2]), pD: pz([-3, -25], [-6, -2], [-1, -1]),
  poncho: { frente: 0.5, lado: [-2, -2] },
  sinPoncho: true,
};
const SOM_DA: PoseC = {
  nombre: "Sombrerazo", texto: "Lo barre por encima de la cabeza como un matamoscas, de puntillas y con la cara apartada: el sombrero golpea arriba.",
  C: [0, -28], W: [0, -36], N: [0, -47], cab: [-1, -53], inc: -28, cara: { boca: "mueca", cigarro: 12, sinSombrero: true },
  bL: { h: [1, -45], c: [-3, -40], m: [-7, -37], tipo: "abierta" },
  bD: { h: [-1, -45], c: [2, -56], m: [7, -64], tipo: "puno" }, sombreroMano: 35,
  pL: pz([1, -28], [7, -4], [11, -4]), pD: pz([-2, -28], [-4, -4], [0, -4]),
  poncho: { frente: 0.4, lado: [0, -3] },
  sinPoncho: true,
  efectos: (g) => arco(g, q(-1, -50), 12, 19, -150, -40),
};
const SOM_SIGUE: PoseC = {
  nombre: "Sombrerazo: se pasa", texto: "Se pasa de largo hacia delante con el sombrero y casi se cae; la melena por delante.",
  C: [2, -26], W: [4, -34], N: [7, -44], cab: [8, -49], inc: 20, cara: { boca: "o", cigarro: 30, sinSombrero: true }, pelo: [2, 1],
  bL: { h: [6, -42], c: [1, -38], m: [-4, -38], tipo: "abierta" },
  bD: { h: [4, -42], c: [11, -44], m: [16, -40], tipo: "puno" }, sombreroMano: 80,
  pL: pz([3, -26], [12, -2], [17, -1]), pD: pz([1, -26], [-6, -5], [-3, -2]),
  poncho: { frente: 0.4, vuelo: [-2, 0], lado: [-1, -1] },
  sinPoncho: true,
};
const SOM_PONE: PoseC = con(GUARDIA, {
  nombre: "Sombrerazo: se lo pone", texto: "Se encasqueta el sombrero de un golpe con la palma, y vuelve la sombra a los ojos.",
  cab: [1, -52], inc: 4, cara: { boca: "sonrisa", cigarro: 12 },
  bD: { h: [-2, -44], c: [5, -51], m: [3, -60], tipo: "abierta" }, sinPoncho: true, cabezaAntes: true,
});

/* Batazo (Fuerte hacia arriba): saca la ballesta y dispara hacia arriba sin postura (t 9), si tiene virotes */
const ARR_SACA: PoseC = con(ECHA_MANO, { nombre: "Disparo arriba: echa mano", texto: "Echa mano a la funda." });
const ARR_APUNTA: PoseC = {
  nombre: "Disparo arriba", texto: "Dispara hacia arriba con el brazo estirado, echado atrás y mirando al cielo.",
  C: [-2, -27], W: [-3, -35], N: [-4, -46], cab: [-3, -52], inc: -50, cara: { boca: "dientes", cigarro: -20 },
  bL: { h: [-2, -44], c: [-7, -38], m: [-4, -32], tipo: "puno" },
  bD: { h: [-4, -44], c: [-1, -53], m: [2, -62], tipo: "agarre", ang: -80 },
  pL: pz([0, -27], [6, -2], [11, -1]), pD: pz([-3, -27], [-6, -2], [-1, -1]),
  poncho: { frente: 0.4, lado: [0, -4] },
  ballesta: { ang: -80, tensa: 1 },
};
const ARR_DISPARA: PoseC = con(ARR_APUNTA, { nombre: "Disparo arriba: retroceso", texto: "El retroceso le echa el brazo atrás.", bD: { h: [-4, -44], c: [-5, -53], m: [-5, -62], tipo: "agarre", ang: -100 }, ballesta: { ang: -100, tensa: 0 }, cara: { boca: "o", cigarro: -20 } });

/* Carrera: empujón con los dos brazos y los ojos cerrados, que se queda corto (activo 7-12, total 32) */
const EMP_ARMA: PoseC = con(ARRANCA, { nombre: "Empujón: arma", texto: "Corre con los brazos recogidos.", bD: { h: [6, -41], c: [3, -35], m: [8, -33], tipo: "abierta" }, bL: { h: [8, -40], c: [5, -34], m: [10, -32], tipo: "abierta" } });
const EMP_DA: PoseC = {
  nombre: "Empujón", texto: "Empuja con los dos brazos estirados y la cara apartada, los ojos cerrados; el cuerpo se le queda atrás.",
  C: [1, -26], W: [3, -34], N: [5, -44], cab: [3, -50], inc: -20, cara: { boca: "mueca", cigarro: 20 },
  bL: { h: [6, -42], c: [14, -42], m: [21, -42], tipo: "abierta" },
  bD: { h: [4, -42], c: [12, -40], m: [19, -39], tipo: "abierta" },
  pL: pz([2, -26], [11, -3], [16, -2]), pD: pz([0, -26], [-9, -5], [-5, -2]),
  poncho: { frente: 0.3, vuelo: [-4, -1], lado: [-1, -2] },
  sinPoncho: true,
};
const EMP_FRENA: PoseC = con(DERRAPE, { nombre: "Empujón: frena", texto: "Frena a trompicones." });

const GOLPES_SUELO: Partial<Record<IdGolpe, Clave[]>> = {
  ligero: [[0, BOF_ARMA], [3, BOF_IMPULSO], [6, BOF_DA], [8, BOF_REBOTA], [11, BOF_RECUPERA], [15, GUARDIA]],
  medio: [[0, PAT_ARMA], [8, PAT_DA], [12, PAT_TAMBALEA], [20, GUARDIA]],
  fuerte: [[0, CUL_SACA], [6, CUL_ALZA], [15, CUL_DA], [19, CUL_PASA], [32, CUL_GUARDA], [39, GUARDIA]],
  ligero_abajo: [[0, PIS_ALZA], [5, PIS_DA], [11, AGACHADO]],
  medio_abajo: [[0, TIE_ARMA], [9, TIE_DA], [16, mezclaC(TIE_DA, AGACHADO, 0.5)], [22, AGACHADO]],
  fuerte_abajo: [[0, BAR_ARMA], [13, BAR_DA], [18, BAR_SENTADO], [32, RODILLA]],
  ligero_arriba: [[0, MANO_ARMA], [5, MANO_DA], [7, MANO_DA_B], [9, mezclaC(MANO_DA_B, GUARDIA, 0.5)], [13, GUARDIA]],
  medio_arriba: [[0, SOM_QUITA], [4, SOM_ATRAS], [9, SOM_DA], [13, SOM_SIGUE], [18, SOM_PONE], [23, GUARDIA]],
  antiaereo: [[0, ARR_SACA], [5, ARR_APUNTA], [9, ARR_DISPARA], [16, mezclaC(ARR_DISPARA, GUARDIA, 0.4)], [26, GUARDIA]],
  carrera: [[0, EMP_ARMA], [7, EMP_DA], [14, EMP_FRENA], [26, ASIENTA]],
};

/* ---------- Aéreos (Ligero, Medio y Fuerte en cinco direcciones) ----------
   Rehechos el 11-dic-2026: cada uno en cinco tiempos (anticipación, ejecución, contacto, seguimiento y recuperación) y
   con su propia silueta; el contacto lleva un trazo que marca la dirección del golpe, para que se lea como un ataque y
   no como una pose de salto. Cassius en el aire es torpe (se retuerce, se estira de más, pierde el equilibrio), pero se
   entiende qué hace. Fotogramas según los datos sin el ritmo lento (el dibujo divide el tiempo: datos/ritmo.ts). */

const AIRE_BASE: PoseC = CUMBRE;
const A = (nombre: string, texto: string, c: Partial<PoseC>): PoseC => ({ ...AIRE_BASE, nombre, texto, efectos: undefined, ...c });
const trazo = (de: V, a: V, ancho = 3) => (g: CanvasRenderingContext2D) => {
  const n: V = [-(a[1] - de[1]), a[0] - de[0]], l = Math.hypot(n[0], n[1]) || 1;
  const o = (k: number): V => [(n[0] / l) * k, (n[1] / l) * k];
  rayas(g, [[q(de[0] + o(-ancho)[0], de[1] + o(-ancho)[1]), q(a[0] + o(-ancho)[0], a[1] + o(-ancho)[1])], [q(de[0], de[1]), q(a[0], a[1])], [q(de[0] + o(ancho)[0], de[1] + o(ancho)[1]), q(a[0] + o(ancho)[0], a[1] + o(ancho)[1])]]);
};

/* Neutro Medio: pataleo de bicicleta (activo 6-15). Se hace una bola y suelta patadas en todas direcciones con los ojos
   apretados, como un niño en una rabieta */
const AN_RECOGE = A("Pataleo: se recoge", "Se hace una bola: las rodillas al pecho y las manos al sombrero.", { pL: pz([1, -28], [8, -24], [5, -18]), pD: pz([-1, -28], [5, -22], [2, -16]), bL: { h: [2, -45], c: [7, -50], m: [6, -56], tipo: "puno" }, bD: { h: [-1, -45], c: [5, -50], m: [4, -57], tipo: "puno" }, cara: { boca: "mueca", cigarro: 30 }, cabezaAntes: true, sinPoncho: true });
const AN_PATA_A = A("Pataleo", "Patadas en todas direcciones con los ojos apretados: una pierna adelante y abajo, la otra atrás.", { C: [0, -29], pL: pz([1, -29], [12, -21], [18, -16]), pD: pz([-1, -29], [-10, -22], [-16, -18]), bL: { h: [2, -46], c: [8, -51], m: [12, -56], tipo: "puno" }, bD: { h: [-1, -46], c: [-6, -51], m: [-10, -56], tipo: "puno" }, cara: { boca: "mueca", cigarro: 20 }, efectos: (g) => { trazo([12, -16], [24, -12], 2)(g); trazo([-10, -18], [-22, -14], 2)(g); } });
const AN_PATA_B = A("Pataleo B", "Y al revés: la de delante sube y la de atrás baja.", { C: [0, -29], pL: pz([1, -29], [11, -27], [17, -30]), pD: pz([-1, -29], [-8, -18], [-12, -10]), bL: { h: [2, -46], c: [7, -41], m: [11, -37], tipo: "puno" }, bD: { h: [-1, -46], c: [-6, -41], m: [-10, -37], tipo: "puno" }, cara: { boca: "mueca", cigarro: 20 }, efectos: (g) => { trazo([12, -30], [24, -34], 2)(g); trazo([-8, -10], [-18, -4], 2)(g); } });
const AN_SUELTA = A("Pataleo: se desmadeja", "Acaba despatarrado, los brazos y las piernas sueltos y el cuerpo echado atrás.", { C: [0, -28], W: [-2, -36], N: [-4, -46], cab: [-3, -52], inc: -16, pL: pz([1, -28], [10, -20], [14, -14]), pD: pz([-1, -28], [-6, -16], [-6, -9]), bL: { h: [-2, -44], c: [5, -45], m: [11, -42], tipo: "abierta" }, bD: { h: [-5, -44], c: [-12, -46], m: [-17, -43], tipo: "abierta" }, cara: { boca: "o", cigarro: 30 } });

/* Neutro Ligero: patadita (activo 4-8): sube una rodilla y la suelta adelante */
const AL_RODILLA = A("Patadita aérea: rodilla", "Sube la rodilla de delante, encogido.", { pL: pz([1, -28], [10, -28], [7, -21]), bD: { h: [-1, -45], c: [-6, -48], m: [-10, -52], tipo: "abierta" }, cara: { boca: "dientes", cigarro: 20 } });
const AL_PATADA = A("Patadita aérea", "La suelta adelante con la punta, estirándose de más y echando los brazos atrás para no caerse.", { C: [-1, -28], W: [-3, -36], N: [-5, -46], cab: [-4, -52], inc: -14, pL: pz([0, -28], [12, -27], [19, -27]), pD: pz([-2, -28], [-3, -14], [0, -10]), bL: { h: [-3, -44], c: [-9, -42], m: [-14, -45], tipo: "abierta" }, bD: { h: [-6, -44], c: [-12, -46], m: [-17, -50], tipo: "abierta" }, cara: { boca: "mueca", cigarro: 20 }, efectos: trazo([16, -27], [26, -27], 2) });

/* Neutro Fuerte: el molinete con la ballesta (activo 9-16): la coge por la proa y le da una vuelta entera a su alrededor */
const MOL_ATRAS = A("Molinete: la echa atrás", "Coge la ballesta por la proa y la echa a la espalda, retorciéndose.", { C: [0, -28], W: [1, -36], N: [3, -46], cab: [5, -52], inc: 6, bD: { h: [1, -45], c: [-6, -48], m: [-13, -49], tipo: "agarre", ang: -170 }, ballesta: { ang: -170, tensa: 1, virote: false, abajo: [0, -1] }, sinPoncho: true, cara: { boca: "dientes", cigarro: 12 } });
const MOL_ARRIBA = A("Molinete: por encima", "La pasa por encima de la cabeza, con todo el cuerpo detrás.", { bD: { h: [-1, -45], c: [2, -54], m: [6, -62], tipo: "agarre", ang: -80 }, ballesta: { ang: -80, tensa: 1, virote: false, abajo: [1, 0] }, sinPoncho: true, cara: { boca: "mueca", cigarro: 12 }, efectos: (g) => arco(g, q(1, -44), 16, 24, -170, -60) });
const MOL_DELANTE = A("Molinete", "La baja por delante en el golpe: la ballesta barre el frente, a la altura del pecho.", { C: [1, -28], W: [3, -36], N: [6, -46], cab: [8, -51], inc: 14, bD: { h: [4, -45], c: [12, -45], m: [20, -42], tipo: "agarre", ang: 10 }, ballesta: { ang: 10, tensa: 1, virote: false }, sinPoncho: true, cara: { boca: "mueca", cigarro: 20 }, efectos: (g) => arco(g, q(2, -44), 16, 24, -70, 30) });
const MOL_ABAJO = A("Molinete: por debajo", "Sigue la vuelta por debajo, casi se le escapa de las manos.", { bD: { h: [0, -45], c: [4, -37], m: [6, -28], tipo: "agarre", ang: 100 }, ballesta: { ang: 100, tensa: 1, virote: false, abajo: [-1, 0] }, sinPoncho: true, cara: { boca: "o", cigarro: 30 }, efectos: (g) => arco(g, q(1, -42), 14, 22, 30, 130) });

/* Adelante Medio: doble patada de columpio (activo 8-11) */
const PAT_AIRE_ARMA: PoseC = A("Patada aérea: arma", "Se echa atrás con las dos rodillas al pecho, como quien se columpia.", { C: [0, -29], W: [-2, -37], N: [-4, -47], cab: [-3, -53], inc: -10, pL: pz([1, -29], [9, -32], [8, -24]), pD: pz([-1, -29], [6, -30], [5, -22]), bL: { h: [-2, -45], c: [-8, -42], m: [-12, -46], tipo: "abierta" }, bD: { h: [-5, -45], c: [-11, -44], m: [-15, -48], tipo: "abierta" }, cara: { boca: "dientes", cigarro: 20 } });
const PAT_AIRE_DA: PoseC = A("Patada aérea", "Suelta las dos piernas a la vez hacia delante, echado atrás como un niño en un columpio: las botas por delante.", { C: [-1, -28], W: [-4, -35], N: [-7, -45], cab: [-6, -51], inc: -20, pL: pz([0, -28], [12, -25], [20, -24]), pD: pz([-2, -28], [10, -22], [18, -20]), bL: { h: [-5, -43], c: [-10, -48], m: [-14, -52], tipo: "abierta" }, bD: { h: [-8, -43], c: [-14, -46], m: [-19, -48], tipo: "abierta" }, cara: { boca: "mueca", cigarro: 20 }, efectos: trazo([18, -22], [28, -22], 3) });
const PAT_AIRE_SIGUE: PoseC = A("Patada aérea: se va atrás", "La inercia lo tumba hacia atrás, las piernas arriba y los brazos agitándose.", { C: [-1, -30], W: [-5, -36], N: [-9, -44], cab: [-10, -49], inc: -30, pL: pz([0, -30], [10, -34], [15, -40]), pD: pz([-2, -30], [8, -31], [13, -36]), bL: { h: [-7, -42], c: [-12, -36], m: [-16, -32], tipo: "abierta" }, bD: { h: [-10, -42], c: [-16, -44], m: [-21, -40], tipo: "abierta" }, cara: { boca: "o", cigarro: 30 } });

/* Adelante Ligero: puntapié (activo 4-7) */
const PUNTAPIE = A("Puntapié", "Un puntapié corto con la pierna de delante estirada, a la altura de la cintura.", { pL: pz([1, -28], [12, -26], [19, -25]), pD: pz([-1, -28], [-5, -14], [-3, -9]), bL: { h: [2, -45], c: [-3, -48], m: [-8, -52], tipo: "abierta" }, cara: { boca: "mueca", cigarro: 20 }, efectos: trazo([17, -25], [25, -25], 2) });

/* Adelante Fuerte: culatazo aéreo (activo 12-15) */
const CUL_AIRE_ALZA: PoseC = A("Culatazo aéreo: alza", "Alza la ballesta a dos manos por encima de la cabeza, arqueado hacia atrás.", { C: [0, -29], W: [-1, -37], N: [-2, -47], cab: [0, -53], inc: -12, bL: { h: [1, -45], c: [-2, -54], m: [-3, -62], tipo: "agarre", ang: -150 }, bD: { h: [-2, -45], c: [-5, -54], m: [-6, -62], tipo: "agarre", ang: -150 }, ballesta: { ang: -150, tensa: 1, virote: false, abajo: [1, 0] }, pL: pz([1, -29], [6, -18], [3, -10]), pD: pz([-1, -29], [-5, -17], [-8, -10]), sinPoncho: true, bLDelante: true, cara: { boca: "dientes", cigarro: 0 } });
const CUL_AIRE_DA: PoseC = A("Culatazo aéreo", "La baja por delante con todo el cuerpo encogido detrás: la culata golpea en diagonal hacia abajo.", { C: [0, -28], W: [3, -35], N: [7, -44], cab: [8, -49], inc: 25, bL: { h: [8, -42], c: [14, -38], m: [18, -33], tipo: "agarre", ang: 50 }, bD: { h: [5, -42], c: [11, -37], m: [15, -32], tipo: "agarre", ang: 50 }, ballesta: { ang: 50, tensa: 1, virote: false }, pL: pz([1, -28], [8, -22], [5, -15]), pD: pz([-1, -28], [-5, -16], [-3, -9]), sinPoncho: true, bLDelante: true, cara: { boca: "mueca", cigarro: 30 }, efectos: (g) => arco(g, q(6, -40), 14, 22, -70, 40) });
const CUL_AIRE_SIGUE: PoseC = A("Culatazo aéreo: se pasa", "Se pasa de largo y da media vuelta en el aire con la ballesta abajo.", { C: [1, -29], W: [5, -35], N: [10, -42], cab: [12, -46], inc: 40, bL: { h: [10, -40], c: [13, -32], m: [14, -24], tipo: "agarre", ang: 85 }, bD: { h: [8, -40], c: [11, -32], m: [12, -24], tipo: "agarre", ang: 85 }, ballesta: { ang: 85, tensa: 1, virote: false, abajo: [-1, 0] }, pL: pz([1, -29], [-4, -24], [-9, -28], -1), pD: pz([-1, -29], [-6, -20], [-12, -22], -1), sinPoncho: true, bLDelante: true, cara: { boca: "o", cigarro: 40 } });

/* Atrás Medio: coz (activo 7-10): mira atrás con miedo y suelta las dos botas hacia atrás */
const COZ_MIRA = A("Coz: recoge", "Recoge las piernas bajo el cuerpo y se echa hacia delante, sudando.", { C: [0, -29], W: [2, -36], N: [4, -46], cab: [3, -52], inc: 6, cara: { boca: "dientes", cigarro: 20, sudor: 1 }, pL: pz([1, -29], [6, -22], [2, -17]), pD: pz([-1, -29], [3, -20], [-1, -15]), bL: { h: [5, -44], c: [10, -46], m: [14, -50], tipo: "abierta" }, bD: { h: [2, -44], c: [8, -42], m: [12, -45], tipo: "abierta" } });
const COZ: PoseC = A("Coz", "Suelta las dos botas hacia atrás como una mula, con el cuerpo volcado hacia delante y los brazos abiertos.", { C: [0, -28], W: [4, -34], N: [9, -42], cab: [11, -47], inc: 30, cara: { boca: "mueca", cigarro: 20 }, pL: pz([0, -28], [-11, -26], [-19, -25], -1), pD: pz([-1, -28], [-11, -22], [-19, -20], -1), bL: { h: [9, -40], c: [15, -43], m: [20, -46], tipo: "abierta" }, bD: { h: [7, -40], c: [12, -36], m: [17, -36], tipo: "abierta" }, efectos: trazo([-18, -23], [-28, -23], 3) });
const COZ_SIGUE: PoseC = A("Coz: rebota", "Las piernas rebotan hacia delante y queda dando vueltas, desmañado.", { C: [0, -28], W: [3, -35], N: [6, -45], cab: [8, -50], inc: 18, cara: { boca: "o", cigarro: 30 }, pL: pz([0, -28], [-4, -16], [0, -10]), pD: pz([-1, -28], [-7, -18], [-6, -11]) });

/* Atrás Ligero: talonazo (activo 4-7) */
const TALONAZO = A("Talonazo", "Un talonazo corto hacia atrás con una pierna, sin mirar.", { cara: { boca: "mueca", cigarro: 20 }, pD: pz([-1, -28], [-10, -25], [-17, -24], -1), pL: pz([1, -28], [5, -16], [8, -11]), efectos: trazo([-16, -24], [-24, -24], 2) });

/* Atrás Fuerte: culatazo atrás (activo 10-13): se la cruza por el pecho y golpea atrás sin mirar */
const CUL_ATRAS_ARMA = A("Culatazo atrás: la cruza", "Se cruza la ballesta por delante del pecho, apretando los dientes.", { bD: { h: [-1, -45], c: [6, -42], m: [10, -46], tipo: "agarre", ang: 170 }, ballesta: { ang: 170, tensa: 1, virote: false }, sinPoncho: true, cara: { boca: "dientes", cigarro: 20 } });
const CUL_ATRAS: PoseC = A("Culatazo atrás", "La lanza hacia atrás por encima del hombro, sin mirar y con la cara apartada: la culata golpea detrás.", { C: [0, -28], W: [2, -36], N: [4, -46], cab: [6, -51], inc: 16, bD: { h: [1, -45], c: [-7, -46], m: [-16, -44], tipo: "agarre", ang: 180 }, ballesta: { ang: 180, tensa: 1, virote: false }, sinPoncho: true, cara: { boca: "mueca", cigarro: 20 }, efectos: (g) => arco(g, q(-2, -42), 14, 22, 150, 220) });

/* Arriba Medio: sombrerazo aéreo (activo 7-10) */
const AIRE_SOM_QUITA = A("Sombrerazo aéreo: se lo quita", "Se arranca el sombrero y lo baja para coger impulso; la cabeza, entera, con el flequillo tapando los ojos.", { bD: { h: [-1, -45], c: [4, -40], m: [10, -38], tipo: "puno" }, sombreroMano: 70, cara: { boca: "dientes", cigarro: 12, sinSombrero: true } });
const AIRE_SOMBRERO: PoseC = A("Sombrerazo aéreo", "Lo barre por encima de la cabeza de delante atrás, con la cara apartada.", { bD: { h: [-1, -45], c: [-1, -56], m: [-4, -65], tipo: "puno" }, sombreroMano: -150, sinPoncho: true, inc: -22, cara: { boca: "mueca", cigarro: 12, sinSombrero: true }, efectos: (g) => arco(g, q(-1, -52), 12, 18, -130, -40) });
const AIRE_SOM_PONE = A("Sombrerazo aéreo: se lo pone", "Se lo encasqueta de un manotazo mientras cae.", { bD: { h: [-1, -45], c: [5, -51], m: [4, -59], tipo: "abierta" }, cabezaAntes: true, sinPoncho: true, cara: { boca: "sonrisa", cigarro: 12 } });

/* Arriba Ligero: manotazo (activo 4-7) */
const AIRE_MANO: PoseC = A("Manotazo aéreo", "Manotea hacia arriba como quien espanta una avispa, con la cara vuelta hacia abajo y las piernas sueltas colgando.", { bD: { h: [-1, -45], c: [2, -55], m: [6, -64], tipo: "abierta" }, pL: pz([1, -28], [5, -13], [9, -7]), pD: pz([-2, -28], [-3, -12], [0, -6]), sinPoncho: true, inc: 30, cara: { boca: "mueca", cigarro: 30 }, efectos: (g) => arco(g, q(1, -52), 10, 15, -140, -50) });

/* Arriba Fuerte: culata arriba (activo 10-14) */
const AIRE_CULATA_ARMA = A("Culata arriba: la baja", "Baja la ballesta a dos manos delante de las rodillas, encogido, para coger impulso.", { bL: { h: [2, -45], c: [6, -38], m: [6, -30], tipo: "agarre", ang: -90 }, bD: { h: [-1, -45], c: [3, -38], m: [3, -30], tipo: "agarre", ang: -90 }, ballesta: { ang: -90, tensa: 1, virote: false, abajo: [1, 0] }, pL: pz([1, -28], [8, -24], [5, -17]), pD: pz([-1, -28], [5, -22], [2, -15]), sinPoncho: true, bLDelante: true, cara: { boca: "dientes", cigarro: 20 } });
const AIRE_CULATA_ARRIBA: PoseC = A("Culata arriba", "La empuja hacia arriba con los brazos estirados del todo, como quien levanta una tapa; las piernas cuelgan estiradas.", { C: [0, -30], W: [0, -38], N: [1, -48], cab: [2, -53], bL: { h: [2, -46], c: [3, -56], m: [3, -65], tipo: "agarre", ang: -90 }, bD: { h: [-1, -46], c: [0, -56], m: [0, -65], tipo: "agarre", ang: -90 }, ballesta: { ang: -90, tensa: 1, virote: false, abajo: [1, 0] }, pL: pz([1, -30], [3, -14], [5, -8]), pD: pz([-1, -30], [-2, -14], [0, -8]), sinPoncho: true, bLDelante: true, cabezaAntes: true, cara: { boca: "mueca", cigarro: 0 }, efectos: trazo([1, -76], [1, -86], 3) });

/* Abajo Medio: las dos botas (activo 10-15) */
const DOS_BOTAS_ARMA = A("Dos botas: se encoge", "Sube las rodillas al pecho y se agarra el sombrero con las dos manos.", { pL: pz([1, -30], [8, -26], [6, -19]), pD: pz([-1, -30], [5, -24], [3, -17]), bL: { h: [2, -46], c: [7, -51], m: [6, -57], tipo: "puno" }, bD: { h: [-1, -46], c: [5, -51], m: [4, -58], tipo: "puno" }, cabezaAntes: true, sinPoncho: true, cara: { boca: "dientes", cigarro: 20 } });
const DOS_BOTAS: PoseC = A("Dos botas", "Baja las dos botas juntas, tieso como un palo y apretando el sombrero: un pisotón con todo su poco peso.", { C: [0, -31], W: [0, -39], N: [1, -50], cab: [2, -55], pL: pz([1, -31], [2, -15], [3, -2]), pD: pz([-1, -31], [-1, -15], [0, -2]), bL: { h: [2, -48], c: [7, -54], m: [6, -61], tipo: "puno" }, bD: { h: [-1, -48], c: [5, -55], m: [4, -62], tipo: "puno" }, cabezaAntes: true, sinPoncho: true, cara: { boca: "mueca", cigarro: 30 }, poncho: { frente: 0.4, vuelo: [0, -4] }, efectos: trazo([1, 0], [1, 9], 2) });
const DOS_BOTAS_SIGUE = A("Dos botas: se abre", "Las piernas se le abren al rebotar.", { pL: pz([1, -30], [8, -16], [12, -9]), pD: pz([-1, -30], [-6, -16], [-9, -9]), cara: { boca: "o", cigarro: 30 } });

/* Abajo Ligero: pisotón aéreo (activo 5-9) */
const AIRE_PISA_ARMA = A("Pisotón aéreo: rodilla", "Sube una rodilla muy alta.", { pL: pz([1, -28], [8, -30], [6, -23]), cara: { boca: "dientes", cigarro: 20 } });
const AIRE_PISA: PoseC = A("Pisotón aéreo", "Pisa hacia abajo con una bota, estirando la pierna de más.", { pL: pz([1, -28], [3, -12], [5, 0]), pD: pz([-1, -28], [-6, -20], [-10, -16], -1), cara: { boca: "mueca", cigarro: 30 }, efectos: trazo([5, 1], [5, 9], 2) });

/* Abajo Fuerte: culatazo en picado (activo 13-17) */
const PICADO: PoseC = A("Culatazo en picado", "Cae en picado con la ballesta por debajo, a dos manos, la culata por delante; las piernas recogidas atrás.", { C: [0, -32], W: [1, -39], N: [3, -49], cab: [5, -54], inc: 40, bL: { h: [4, -47], c: [5, -37], m: [3, -27], tipo: "agarre", ang: 95 }, bD: { h: [1, -47], c: [2, -37], m: [0, -27], tipo: "agarre", ang: 95 }, ballesta: { ang: 95, tensa: 1, virote: false, abajo: [-1, 0] }, pL: pz([1, -32], [-4, -26], [-9, -30], -1), pD: pz([-1, -32], [-6, -22], [-12, -24], -1), sinPoncho: true, bLDelante: true, cara: { boca: "mueca", cigarro: 40 }, poncho: { frente: 0.4, vuelo: [0, -5] }, efectos: trazo([2, -12], [2, 0], 3) });
const PICADO_SIGUE = A("Culatazo en picado: se recompone", "Recoge la ballesta contra el pecho, aturdido por el golpe.", { bD: { h: [-1, -45], c: [5, -40], m: [8, -44], tipo: "agarre", ang: -60 }, ballesta: { ang: -60, tensa: 1, virote: false, abajo: [1, 0] }, sinPoncho: true, cara: { boca: "o", cigarro: 30 } });

const ma = (a: PoseC, b: PoseC, k = 0.5) => mezclaC(a, b, k);
const sinTrazo = (p: PoseC): PoseC => ({ ...p, nombre: `${p.nombre}: sigue`, efectos: undefined });
/* La pose libre del salto según la velocidad vertical (la misma que dibuja el estado «aire») */
export const poseAireLibre = (vy: number): PoseC => (vy < -2.2 ? SUBE : vy < -0.9 ? mezclaC(SUBE, CUMBRE, 0.5) : vy <= 0.9 ? CUMBRE : vy <= 2.2 ? mezclaC(CUMBRE, CAE, 0.5) : CAE);
/* Desde qué tiempo (en los datos sin ritmo) se recupera cada aéreo ligero, y en cuánto, hacia la pose libre del salto */
const RECUPERA_AIRE: Partial<Record<IdGolpe, number>> = { aire_neutro_l: 11, aire_adelante_l: 10, aire_atras_l: 10, aire_arriba_l: 10, aire_abajo_l: 12 };
const RECUPERA_EN = 7;
const GOLPES_AIRE: Partial<Record<IdGolpe, Clave[]>> = {
  aire_neutro: [[0, AN_RECOGE], [6, AN_PATA_A], [9, AN_PATA_B], [12, AN_PATA_A], [16, AN_SUELTA], [22, AIRE_BASE]],
  // los ligeros (23-dic-2026): el golpe se sostiene un poco más (sin el trazo) y la recuperación ya no vuelve a la
  // bola de la cumbre; va hacia la pose del salto que toca según la velocidad (RECUPERA_AIRE, en dibujoCassius)
  aire_neutro_l: [[0, AL_RODILLA], [4, AL_PATADA], [9, sinTrazo(AL_PATADA)]],
  aire_neutro_f: [[0, MOL_ATRAS], [6, MOL_ARRIBA], [9, MOL_DELANTE], [14, MOL_ABAJO], [18, ma(MOL_ABAJO, AIRE_BASE)], [26, AIRE_BASE]],
  aire_adelante: [[0, PAT_AIRE_ARMA], [8, PAT_AIRE_DA], [12, PAT_AIRE_SIGUE], [18, ma(PAT_AIRE_SIGUE, AIRE_BASE)], [23, AIRE_BASE]],
  aire_adelante_l: [[0, AL_RODILLA], [4, PUNTAPIE], [8, sinTrazo(PUNTAPIE)]],
  aire_adelante_f: [[0, CUL_AIRE_ALZA], [12, CUL_AIRE_DA], [16, CUL_AIRE_SIGUE], [24, ma(CUL_AIRE_SIGUE, AIRE_BASE)], [31, AIRE_BASE]],
  aire_atras: [[0, COZ_MIRA], [7, COZ], [11, COZ_SIGUE], [17, AIRE_BASE]],
  aire_atras_l: [[0, COZ_MIRA], [4, TALONAZO], [8, sinTrazo(TALONAZO)]],
  aire_atras_f: [[0, CUL_ATRAS_ARMA], [10, CUL_ATRAS], [14, ma(CUL_ATRAS, AIRE_BASE)], [22, AIRE_BASE]],
  aire_arriba: [[0, AIRE_SOM_QUITA], [7, AIRE_SOMBRERO], [11, AIRE_SOM_PONE], [17, AIRE_BASE]],
  aire_arriba_l: [[0, ma(AIRE_BASE, AIRE_MANO, 0.3)], [4, AIRE_MANO], [8, sinTrazo(AIRE_MANO)]],
  aire_arriba_f: [[0, AIRE_CULATA_ARMA], [10, AIRE_CULATA_ARRIBA], [15, ma(AIRE_CULATA_ARRIBA, AIRE_BASE)], [23, AIRE_BASE]],
  aire_abajo: [[0, DOS_BOTAS_ARMA], [10, DOS_BOTAS], [16, DOS_BOTAS_SIGUE], [22, AIRE_BASE]],
  aire_abajo_l: [[0, AIRE_PISA_ARMA], [5, AIRE_PISA], [10, sinTrazo(AIRE_PISA)]],
  aire_abajo_f: [[0, CUL_AIRE_ALZA], [13, PICADO], [18, PICADO], [24, PICADO_SIGUE], [32, AIRE_BASE]],
};

/* ---------- Especiales ---------- */

/* Marca del cazador: echa el brazo atrás y lanza la marca en arco (sale en t 12) */
const MARCA_ATRAS: PoseC = {
  nombre: "Marca: atrás", texto: "Echa el brazo atrás con la marca brillando en la mano, como quien va a lanzar una piedra.",
  C: [-2, -27], W: [-3, -35], N: [-4, -46], cab: [-1, -52], inc: -4, cara: { boca: "sonrisa", cigarro: 12 },
  bL: { h: [-2, -44], c: [4, -44], m: [9, -46], tipo: "abierta" },
  bD: { h: [-5, -44], c: [-12, -41], m: [-18, -45], tipo: "puno" },
  pL: pz([0, -27], [8, -2], [13, -1]), pD: pz([-3, -27], [-7, -2], [-2, -1]),
  poncho: { frente: 0.4, lado: [-2, -2] },
  efectos: (g) => brilloCarga(g, q(-18, -47), 1),
};
const MARCA_LANZA: PoseC = {
  nombre: "Marca: lanza", texto: "La lanza con el brazo a la altura del hombro, el cuerpo entero detrás del brazo y la pierna de atrás levantada.",
  C: [2, -26], W: [5, -34], N: [8, -44], cab: [10, -50], inc: 10, cara: { boca: "sonrisa", cigarro: 12 },
  bL: { h: [9, -42], c: [4, -38], m: [-1, -36], tipo: "abierta" },
  bD: { h: [6, -42], c: [13, -42], m: [20, -44], tipo: "abierta" },
  pL: pz([3, -26], [11, -2], [16, -1]), pD: pz([1, -26], [-9, -12], [-13, -10]),
  poncho: { frente: 0.3, vuelo: [-3, -1], lado: [-1, -3] },
};
const MARCA_AIRE_ATRAS: PoseC = mover(con(MARCA_ATRAS, { pL: pz([0, -27], [5, -12], [9, -10]), pD: pz([-3, -27], [-4, -9], [0, -7]) }), 0, -2);
const MARCA_AIRE_LANZA: PoseC = mover(con(MARCA_LANZA, { pL: pz([3, -26], [8, -12], [12, -10]), pD: pz([1, -26], [-5, -10], [-2, -8]) }), 0, -2);

/* Disparo al vuelo: saca la ballesta en el aire y dispara hacia abajo en diagonal (t 6) */
const VUELO_APUNTA: PoseC = con(CUMBRE, { nombre: "Disparo al vuelo", texto: "Apunta hacia abajo en diagonal con el brazo estirado, las piernas recogidas.", bD: { h: [-1, -45], c: [6, -40], m: [13, -36], tipo: "agarre", ang: 40 }, ballesta: { ang: 40, tensa: 1 }, inc: 18, cara: { boca: "dientes", cigarro: 12 } });
const VUELO_DISPARA: PoseC = con(VUELO_APUNTA, { nombre: "Disparo al vuelo: retroceso", texto: "El retroceso le sube la ballesta y le hace girar un poco.", bD: { h: [-1, -45], c: [5, -44], m: [12, -45], tipo: "agarre", ang: 10 }, ballesta: { ang: 10, tensa: 0 }, cara: { boca: "o", cigarro: 12 } });

/* Zancada: un salto enorme hacia atrás, encogido como quien huye de un perro */
const ZAN_ARMA: PoseC = con(AGACHADO, { nombre: "Zancada: arma", texto: "Se encoge mirando por encima del hombro, ya de puntillas para huir." });
const ZAN_SALTA: PoseC = {
  nombre: "Zancada", texto: "Salta hacia atrás y arriba con todo, las piernas estiradas hacia el rival y los brazos atrás: huir es lo suyo.",
  C: [0, -30], W: [-3, -37], N: [-7, -46], cab: [-7, -52], inc: -24, ala: -0.3, alza: 2, cara: { boca: "o", sudor: 1, cigarro: -10 },
  bL: { h: [-5, -44], c: [-12, -45], m: [-18, -49], tipo: "abierta" },
  bD: { h: [-8, -44], c: [-14, -40], m: [-20, -42], tipo: "abierta" },
  pL: pz([1, -30], [12, -22], [17, -20]), pD: pz([-1, -30], [10, -18], [15, -15]),
  poncho: { frente: 0.4, vuelo: [6, 2], lado: [3, 2] },
};

/* Golpe del céfiro: se lanza rapidísimo y atraviesa al rival; queda un rastro */
const CEF_ARMA: PoseC = con(ARRANCA, { nombre: "Céfiro: arma", texto: "Se agacha mucho, como un velocista.", C: [-1, -21], W: [2, -28], N: [6, -37], cab: [9, -41], inc: 25 });
const CEF_CRUZA: PoseC = {
  nombre: "Céfiro", texto: "Cruza en un borrón, casi horizontal, el sombrero sujeto y el poncho como una flecha detrás.",
  C: [-2, -24], W: [4, -28], N: [11, -33], cab: [16, -36], inc: 30, cara: { boca: "dientes", cigarro: 0 },
  bL: { h: [10, -32], c: [3, -30], m: [-4, -29], tipo: "abierta" },
  bD: { h: [9, -32], c: [15, -38], m: [16, -44], tipo: "abierta" },
  pL: pz([-1, -24], [10, -6], [15, -6]), pD: pz([-3, -24], [-15, -10], [-19, -8]),
  poncho: { frente: 0.1, vuelo: [-10, 2], lado: [-4, 1] },
  efectos: (g) => rayas(g, [[q(-34, -40), q(-12, -40)], [q(-30, -30), q(-10, -30)], [q(-36, -20), q(-14, -20)]]),
};
const CEF_FRENA: PoseC = con(DERRAPE, { nombre: "Céfiro: frena", texto: "Frena de espaldas al rival, derrapando; queda vendido un momento." });

/* Tropezón: echa a correr, se le engancha la bota y cae de bruces encima del rival (activo 12-17); acaba tirado */
const TRO_CORRE: PoseC = con(ARRANCA, { nombre: "Tropezón: corre", texto: "Echa a correr hacia el rival con cara de valiente.", cara: { boca: "sonrisa", cigarro: 0 } });
const TRO_TROPIEZA: PoseC = {
  nombre: "Tropezón: se engancha", texto: "Se le engancha la bota: el pie de atrás se queda, los brazos se abren y la boca también.",
  C: [3, -26], W: [7, -33], N: [12, -41], cab: [15, -46], inc: 20, ala: -0.2, alza: 2, cara: { boca: "o", cigarro: 0 },
  bL: { h: [13, -39], c: [18, -44], m: [22, -49], tipo: "abierta" },
  bD: { h: [10, -39], c: [5, -44], m: [1, -50], tipo: "abierta" },
  pL: pz([4, -26], [14, -6], [18, -4]), pD: pz([2, -26], [-10, -6], [-13, -3]),
  poncho: { frente: 0.2, vuelo: [-4, -3], lado: [-1, -3] },
};
const TRO_CAE: PoseC = {
  nombre: "Tropezón: cae", texto: "Cae de bruces cuan largo es, los brazos por delante y las botas en el aire: todo Cassius cayéndole encima al rival.",
  C: [-2, -18], W: [6, -20], N: [15, -22], cab: [21, -22], inc: 70, ala: -0.4, alza: 3, cara: { boca: "abierta", cigarro: 0 },
  bL: { h: [15, -21], c: [21, -27], m: [27, -30], tipo: "abierta" },
  bD: { h: [13, -20], c: [20, -24], m: [27, -25], tipo: "abierta" },
  pL: pz([-2, -18], [-13, -26], [-19, -30], -1), pD: pz([-3, -18], [-15, -22], [-21, -24], -1),
  poncho: { frente: 0.4, vuelo: [-6, -4], lado: [-2, -4] },
};
const TRO_TIRADO: PoseC = {
  nombre: "Tropezón: tirado", texto: "Boca abajo en el suelo, el sombrero aplastado y las botas al aire.",
  C: [-4, -5], W: [4, -5], N: [13, -5], cab: [19, -6], inc: 85, ala: -0.2, cara: { boca: "mueca", cigarro: 0 },
  bL: { h: [13, -6], c: [20, -4], m: [27, -3], tipo: "abierta" },
  bD: { h: [11, -5], c: [17, -2], m: [24, -1], tipo: "abierta" },
  pL: pz([-4, -5], [-15, -7], [-20, -14], -1), pD: pz([-5, -5], [-17, -4], [-23, -10], -1),
  poncho: { frente: 0.4, lado: [0, 0] },
  efectos: (g) => polvo(g, q(18, 0), 1, 4),
};
/* El resbalón (Medio corriendo, 27-dic-2026; activo 7-14, total 40): a la carrera se tira en plancha con la bota por
   delante, barre a ras de suelo casi tumbado y con los brazos al aire (no sabe frenar) y acaba sentado */
const RES_SE_TIRA: PoseC = {
  nombre: "Resbalón: se tira", texto: "A la carrera, se echa atrás y levanta la bota de delante: va a tirarse en plancha.",
  C: [0, -22], W: [-2, -30], N: [-4, -40], cab: [-2, -46], inc: -15, ala: 0.2, alza: 1, cara: { boca: "dientes", cigarro: 20 },
  bL: { h: [-3, -38], c: [-8, -33], m: [-12, -30], tipo: "abierta" },
  bD: { h: [-5, -38], c: [-11, -34], m: [-15, -32], tipo: "abierta" },
  pL: pz([1, -22], [11, -13], [16, -14]), pD: pz([-1, -22], [-3, -4], [2, -2], -1),
  poncho: { frente: 0.3, vuelo: [3, -2], lado: [1, -2] },
};
const RES_DESLIZA: PoseC = {
  nombre: "Resbalón", texto: "Se desliza casi tumbado con la bota de delante estirada a ras de suelo; la otra pierna, doblada, y los brazos al aire, porque no sabe frenar.",
  C: [-2, -8], W: [-7, -14], N: [-13, -22], cab: [-12, -28], inc: -30, ala: 0.3, alza: 2, cara: { boca: "o", cigarro: 0 },
  // los brazos al aire, uno por delante de la cara y otro por detrás de la cabeza (detrás del sombrero no se veían)
  bL: { h: [-10, -21], c: [-3, -27], m: [3, -34], tipo: "abierta" },
  bD: { h: [-13, -21], c: [-21, -24], m: [-27, -30], tipo: "abierta" },
  pL: pz([-1, -8], [22, -4], [26, -8]), pD: pz([-3, -8], [5, -3], [10, -2]),
  poncho: { frente: 0.5, vuelo: [-6, -4], lado: [-2, -4] },
  efectos: (g) => { rayas(g, [[q(2, -3), q(-12, -3)], [q(4, -8), q(-8, -8)]]); polvo(g, q(27, 0), 1, 4); polvo(g, q(-6, 0), -1, 3); },
};
const RES_FRENA: PoseC = con(RES_DESLIZA, {
  nombre: "Resbalón: frena", texto: "El roce lo va parando: se incorpora un poco, todavía con la bota por delante.",
  C: [-2, -8], W: [-5, -15], N: [-9, -25], cab: [-7, -31], inc: -10, cara: { boca: "o", cigarro: 0 },
  bL: { h: [-8, -23], c: [-4, -28], m: [0, -33], tipo: "abierta" },
  bD: { h: [-10, -23], c: [-15, -17], m: [-17, -10], tipo: "abierta" },
  pL: pz([-1, -8], [20, -4], [24, -7]),
  efectos: (g) => polvo(g, q(24, 0), 1, 2),
});
// sentado con las piernas estiradas y las manos detrás (la sentada de rodillas arriba, de lado, parecía de pie)
const RES_SENTADO: PoseC = {
  nombre: "Resbalón: sentado", texto: "Acaba sentado en el suelo con las piernas estiradas y las manos apoyadas detrás, sorprendido de haber llegado tan lejos.",
  C: [-2, -6], W: [-4, -13], N: [-6, -24], cab: [-4, -30], inc: 5, ala: 0.2, cara: { boca: "o", cigarro: 30 },
  bL: { h: [-5, -22], c: [-9, -14], m: [-11, -6], tipo: "abierta" },
  bD: { h: [-7, -22], c: [-12, -14], m: [-15, -6], tipo: "abierta" },
  pL: pz([0, -6], [20, -3], [24, -7]), pD: pz([-2, -6], [17, -2], [21, -5]),
  poncho: { frente: 0.6, lado: [1, 2] },
};
const TRO_SE_LEVANTA: PoseC = con(RODILLA, { nombre: "Tropezón: se levanta", texto: "Se levanta sacudiéndose, como si nada.", cara: { boca: "dientes", cigarro: 20 } });

/* «¡Cúbreme!»: señala al frente y retrocede mientras uno de su banda se pone delante (el señuelo lo dibuja el kit de arte) */
const CUBREME: PoseC = {
  nombre: "¡Cúbreme!", texto: "Retrocede señalando al frente con la ballesta, gritando: alguien de su banda se pone delante.",
  C: [-3, -27], W: [-5, -35], N: [-6, -46], cab: [-5, -52], inc: -10, cara: { boca: "abierta", sudor: 1, cigarro: 0 },
  bL: { h: [-4, -44], c: [-9, -38], m: [-6, -32], tipo: "puno" },
  bD: { h: [-7, -44], c: [1, -46], m: [9, -48], tipo: "agarre", ang: 0 },
  pL: pz([-1, -27], [4, -2], [9, -1]), pD: pz([-4, -27], [-11, -3], [-8, -1]),
  poncho: { frente: 0.2, vuelo: [3, 0], lado: [1, -3] },
  ballesta: { ang: 0, tensa: 1 },
};

/* Recargar: baja la ballesta, tensa la cuerda tirando con la otra mano y mete los virotes (40 ticks) */
const REC_BAJA: PoseC = {
  nombre: "Recarga: baja", texto: "Baja la ballesta a la altura de la cadera, apuntando al suelo.",
  C: [-1, -27], W: [-2, -35], N: [-1, -46], cab: [1, -52], inc: 20, cara: { boca: "dientes", cigarro: 20 },
  bL: { h: [0, -44], c: [6, -38], m: [9, -34], tipo: "abierta" },
  bD: { h: [-2, -44], c: [3, -37], m: [8, -33], tipo: "agarre", ang: 40 },
  pL: pz([1, -27], [8, -2], [13, -1]), pD: pz([-3, -27], [-7, -2], [-2, -1]),
  poncho: { frente: 0.3, lado: [0, -2] },
  ballesta: { ang: 40, tensa: 0 },
  bLDelante: true,
};
const REC_TENSA: PoseC = con(REC_BAJA, { nombre: "Recarga: tensa", texto: "Tira de la cuerda hacia atrás con la otra mano, apretando los dientes.", bL: { h: [0, -44], c: [-2, -38], m: [2, -34], tipo: "puno" }, cara: { boca: "mueca", cigarro: 20 } });
const REC_METE: PoseC = con(REC_BAJA, { nombre: "Recarga: mete los virotes", texto: "Mete los virotes uno a uno en el cargador.", ballesta: { ang: 40, tensa: 1, virote: true }, bL: { h: [0, -44], c: [6, -39], m: [8, -36], tipo: "agarre", ang: -60 }, cara: { boca: "sonrisa", cigarro: 20 } });
const REC_LISTA: PoseC = con(mezclaC(REC_METE, POSTURA, 0.5), { nombre: "Recarga: lista", texto: "Vuelve a apuntar." });
/* Apuntar con calma: la otra mano sujeta la muñeca, plantado */
const APUNTA_CALMA: PoseC = con(CARGA, { nombre: "Apunta con calma", texto: "Plantado, la otra mano sujetando la muñeca, el pulso quieto: la mira se asienta enseguida.", bL: { h: [-2, -44], c: [6, -42], m: [14, -44], tipo: "agarre", ang: 0 }, bLDelante: false, cara: { boca: "dientes", cigarro: 8 } });
/* La postura con valor: las piernas más abiertas y firmes, la otra mano sujetando la muñeca y la cabeza recta */
/* La postura según el coraje. Con mucho, plantado y preciso (la postura de siempre). Con poco, echado atrás, los
   hombros subidos y sudando: no quiere estar ahí, pero aún apunta */
const POSTURA_NERVIOSA: PoseC = con(POSTURA, { nombre: "Postura con poco coraje", texto: "Con poco coraje: echado atrás, los hombros subidos, sudando y apuntando a la fuerza.", C: [-2, -26], W: [-4, -34], N: [-5, -44], cab: [-3, -50], inc: 4, cara: { boca: "dientes", sudor: 2, cigarro: 30 }, bD: { h: [-4, -42], c: [5, -43], m: [14, -43], tipo: "agarre", ang: 0 }, bL: { h: [-6, -42], c: [-11, -37], m: [-8, -31], tipo: "puno" }, pL: pz([0, -26], [7, -2], [12, -1]), pD: pz([-4, -26], [-9, -2], [-4, -1]) });
/* Enfundar: la vuelta de desenfundar */
const ENFUNDA: PoseC = con(DESENFUNDA, { nombre: "Enfunda", texto: "Se la guarda en la funda de un giro." });
/* Clic: aprieta y no sale nada; mira la ballesta con cara de tonto */
const CLIC: PoseC = con(POSTURA, { nombre: "Clic", texto: "Sin virotes: aprieta, la ballesta hace clic y la mira de cerca con cara de tonto.", bD: { h: [-1, -44], c: [6, -42], m: [12, -46], tipo: "agarre", ang: -30 }, ballesta: { ang: -30, tensa: 0 }, cab: [1, -52], inc: 20, cara: { boca: "o", cigarro: 30 } });
/* Se le cae: sin coraje le tiembla el pulso y se le escurre; la caza al vuelo dos veces y la recoge del suelo */
const CAE_RESBALA: PoseC = con(POSTURA, { nombre: "Se le cae: resbala", texto: "Le tiembla el pulso y la ballesta se le escurre de la mano.", bD: { h: [-1, -44], c: [7, -40], m: [12, -36], tipo: "abierta" }, ballesta: undefined, cara: MIEDO, inc: 20 });
const CAE_MALABAR: PoseC = {
  nombre: "Se le cae: malabares", texto: "Intenta cazarla al vuelo con las dos manos, que se la pasan de una a otra.",
  C: [-1, -26], W: [0, -34], N: [2, -45], cab: [4, -50], inc: 25, cara: MIEDO,
  bL: { h: [3, -43], c: [9, -38], m: [13, -40], tipo: "abierta" },
  bD: { h: [0, -43], c: [5, -36], m: [9, -34], tipo: "abierta" },
  pL: pz([1, -26], [9, -2], [14, -1]), pD: pz([-2, -26], [-5, -2], [0, -1]),
  poncho: { frente: 0.5, lado: [0, 0] },
  bLDelante: true,
};
const CAE_RECOGE: PoseC = con(AGACHADO, { nombre: "Se le cae: la recoge", texto: "La recoge del suelo, agachado y mirando a todos lados.", bD: { h: [1, -31], c: [7, -24], m: [12, -16], tipo: "agarre", ang: 0 }, ballesta: { ang: 0, tensa: 1, virote: true }, cara: MIEDO });

/* Burla, presumir: hace girar la ballesta en el dedo y le echa humo (devuelve coraje) */
const BUR_GIRA: PoseC = con(GUARDIA, { nombre: "Presume: la hace girar", texto: "Hace girar la ballesta colgada del dedo, a la altura del pecho.", bD: { h: [-1, -44], c: [5, -38], m: [10, -42], tipo: "abierta" }, sinPoncho: true, cara: { boca: "sonrisa", cigarro: 12 } });

/* Definitiva, «Sin Perdón»: deja de temblar, se le ve el ojo y vacía el cargador */
const SP_ALZA: PoseC = con(POSTURA, { nombre: "Sin Perdón: se alza el ala", texto: "Se sube el ala con el cañón de la ballesta: por primera vez se le ve el ojo, sin miedo.", bD: { h: [-1, -44], c: [6, -50], m: [9, -57], tipo: "agarre", ang: -100 }, ballesta: { ang: -100, tensa: 1 }, ala: -0.35, cara: { boca: "dientes", ojo: true, cigarro: 8 } });
const SP_APUNTA: PoseC = con(POSTURA, { nombre: "Sin Perdón: apunta", texto: "Apunta con frialdad, el ojo a la vista.", cara: { boca: "dientes", ojo: true, cigarro: 8 }, ala: -0.2 });
const SP_DISPARA: PoseC = con(SP_APUNTA, { nombre: "Sin Perdón: dispara", texto: "Dispara y recarga en un solo gesto, sin retroceso que le pueda: esta vez no tiembla.", bD: { h: [-1, -44], c: [8, -45], m: [16, -46], tipo: "agarre", ang: -6 }, ballesta: { ang: -6, tensa: 0 } });

/* ---------- Agarres ---------- */

const AGA_ALCANZA: PoseC = {
  nombre: "Agarre: alcanza", texto: "Alarga los dos brazos hacia el cuello del rival todo lo que puede, con el cuerpo echado atrás y la cara apartada: no quiere acercarse.",
  C: [-3, -27], W: [-4, -35], N: [-5, -46], cab: [-6, -51], inc: -24, cara: { boca: "mueca", cigarro: 12 },
  bL: { h: [3, -44], c: [11, -44], m: [19, -45], tipo: "abierta" },
  bD: { h: [0, -44], c: [9, -43], m: [17, -43], tipo: "abierta" },
  pL: pz([1, -27], [7, -2], [12, -1]), pD: pz([-3, -27], [-7, -3], [-3, -4]),
  poncho: { frente: 0.4, lado: [0, -2] },
  sinPoncho: true,
};
const AGA_FALLA: PoseC = con(AGA_ALCANZA, { nombre: "Agarre: falla", texto: "Cierra las manos en el aire y se queda mirándolas.", bL: { h: [3, -44], c: [10, -42], m: [17, -41], tipo: "puno" }, bD: { h: [0, -44], c: [8, -41], m: [15, -40], tipo: "puno" }, cara: { boca: "o", cigarro: 30 }, inc: 15 });
const SUJETA: PoseC = {
  nombre: "Sujeta", texto: "Lo sujeta del cuello con el brazo estirado del todo, lo más lejos posible de él, con miedo de lo que ha hecho.",
  C: [-3, -27], W: [-3, -35], N: [-3, -46], cab: [-4, -52], inc: -14, cara: { boca: "dientes", sudor: 1, cigarro: 20 },
  bL: { h: [-1, -44], c: [-6, -38], m: [-3, -32], tipo: "puno" },
  bD: { h: [-4, -44], c: [5, -44], m: [14, -44], tipo: "puno" },
  pL: pz([-1, -27], [5, -2], [10, -1]), pD: pz([-5, -27], [-10, -2], [-5, -1]),
  poncho: { frente: 0.3, lado: [0, -3] },
};
/* Lanzamientos: empuja poco, y al lanzar hacia atrás, empuja y sale corriendo */
const LAN_EMPUJA: PoseC = con(EMP_DA, { nombre: "Lanzar: empuja", texto: "Lo aparta de un empujón con los ojos cerrados." });
const LAN_ATRAS_TIRA: PoseC = con(mover(SUJETA, -3, 0), { nombre: "Lanzar atrás: tira", texto: "Tira de él hacia atrás girándose.", inc: -30, bD: { h: [-7, -44], c: [-14, -43], m: [-20, -42], tipo: "puno" } });
const LAN_ATRAS_HUYE: PoseC = con(ARRANCA, { nombre: "Lanzar atrás: huye", texto: "Lo suelta detrás de él y echa a correr.", cara: { boca: "abierta", sudor: 1, cigarro: 0 } });
const LAN_ARRIBA: PoseC = con(AIRE_CULATA_ARRIBA, { cabezaAntes: true, nombre: "Lanzar arriba", texto: "Lo empuja hacia arriba con las dos manos, de puntillas, temblando.", C: [-1, -28], W: [-1, -36], N: [0, -47], cab: [0, -53], pL: pz([1, -28], [5, -3], [8, -5]), pD: pz([-2, -28], [-4, -3], [-1, -5]), ballesta: undefined, bL: { h: [2, -45], c: [4, -54], m: [5, -62], tipo: "abierta" }, bD: { h: [-1, -45], c: [1, -54], m: [2, -62], tipo: "abierta" } });
const LAN_ABAJO: PoseC = con(PIS_DA, { nombre: "Lanzar abajo", texto: "Lo tira al suelo y le pisa, con los ojos cerrados." });
/* Golpes al agarrado: una bofetada, un cabezazo con el sombrero y un pisotón */
const AGA_BOF: PoseC = con(BOF_DA, { nombre: "Golpe al agarrado", texto: "Una bofetada sin soltarlo." });
/* Agarre especial: le pone la ballesta en la cara y dispara a quemarropa */
/* la mano lejana lo sujeta del cuello y la cercana le pone la ballesta delante de la cara */
const QUEMA_SACA: PoseC = con(SUJETA, {
  nombre: "A quemarropa: la saca", texto: "Sin soltarlo, saca la ballesta y se la pone delante de la cara, con la sonrisa enorme.",
  bL: { h: [-1, -44], c: [6, -43], m: [14, -42], tipo: "puno" },
  bD: { h: [-4, -44], c: [4, -47], m: [12, -50], tipo: "agarre", ang: -5 },
  ballesta: { ang: -5, tensa: 1 }, cara: { boca: "sonrisa", cigarro: 12 },
});
const QUEMA_DISPARA: PoseC = con(QUEMA_SACA, {
  nombre: "A quemarropa", texto: "Dispara a quemarropa: el retroceso lo echa atrás a él también y se le levanta el sombrero.",
  C: [-5, -27], W: [-6, -35], N: [-7, -46], cab: [-8, -52], inc: -20, ala: -0.3, alza: 2, cara: { boca: "abierta", cigarro: -20 },
  bL: { h: [-5, -44], c: [-1, -40], m: [3, -38], tipo: "abierta" },
  bD: { h: [-8, -44], c: [0, -50], m: [7, -56], tipo: "agarre", ang: -35 }, ballesta: { ang: -35, tensa: 0 },
  efectos: (g) => rayas(g, [[q(18, -52), q(30, -52)], [q(20, -48), q(28, -48)]]),
});

const GOLPES_KIT: Partial<Record<IdGolpe, Clave[]>> = {
  esp_neutral: [[0, GUARDIA], [4, MARCA_ATRAS], [12, MARCA_LANZA], [20, mezclaC(MARCA_LANZA, GUARDIA, 0.5)], [26, GUARDIA]],
  esp_neutral_aire: [[0, CUMBRE], [4, MARCA_AIRE_ATRAS], [12, MARCA_AIRE_LANZA], [22, CUMBRE]],
  esp_lado_aire: [[0, CUMBRE], [3, VUELO_APUNTA], [6, VUELO_DISPARA], [12, mezclaC(VUELO_DISPARA, CUMBRE, 0.5)], [18, CUMBRE]],
  esp_arriba: [[0, ZAN_ARMA], [4, ZAN_SALTA], [20, INDEFENSO_A]],
  esp_abajo: [[0, POSTURA], [2, CUBREME], [22, mezclaC(CUBREME, POSTURA, 0.5)], [27, POSTURA]],
  esp_k_recarga: [[0, REC_BAJA], [8, REC_TENSA], [20, REC_METE], [34, REC_LISTA], [38, POSTURA]],
  esp_k_resbalon: [[0, mezclaC(ARRANCA, RES_SE_TIRA, 0.5)], [3, RES_SE_TIRA], [7, RES_DESLIZA], [15, RES_FRENA], [21, RES_SENTADO], [30, RODILLA], [36, ASIENTA]],
  esp_k_tropezon: [[0, TRO_CORRE], [8, TRO_TROPIEZA], [12, TRO_CAE], [18, TRO_TIRADO], [40, TRO_SE_LEVANTA], [48, ASIENTA]],
  esp_k_cefiro: [[0, CEF_ARMA], [3, CEF_CRUZA], [14, CEF_FRENA], [24, ASIENTA]],
  esp_k_enfundar: [[0, POSTURA], [3, ENFUNDA], [6, ECHA_MANO]],
  esp_k_cae: [[0, CAE_RESBALA], [6, CAE_MALABAR], [12, mezclaC(CAE_MALABAR, CAE_RESBALA, 0.5)], [18, CAE_MALABAR], [26, CAE_RECOGE], [38, GUARDIA_MIEDO]],
  burla: [[0, GUARDIA], [4, BUR_GIRA], [40, PRESUME], [64, GUARDIA]],
  definitiva: [[0, POSTURA], [6, SP_ALZA], [20, SP_APUNTA], [24, SP_DISPARA], [27, SP_APUNTA], [30, SP_DISPARA], [33, SP_APUNTA], [36, SP_DISPARA], [39, SP_APUNTA], [42, SP_DISPARA], [45, SP_APUNTA], [48, SP_DISPARA], [52, PRESUME], [74, GUARDIA_MIEDO]],
  agarre: [[0, GUARDIA], [4, AGA_ALCANZA], [12, AGA_FALLA], [24, GUARDIA]],
  lanzar_adelante: [[0, SUJETA], [8, LAN_EMPUJA], [16, mezclaC(LAN_EMPUJA, GUARDIA, 0.5)], [22, GUARDIA]],
  lanzar_atras: [[0, SUJETA], [4, LAN_ATRAS_TIRA], [9, LAN_ATRAS_HUYE], [22, ASIENTA]],
  lanzar_arriba: [[0, SUJETA], [8, LAN_ARRIBA], [16, mezclaC(LAN_ARRIBA, GUARDIA, 0.5)], [22, GUARDIA]],
  lanzar_abajo: [[0, SUJETA], [6, PIS_ALZA], [12, LAN_ABAJO], [22, GUARDIA]],
  agarre_ligero: [[0, SUJETA], [4, AGA_BOF], [10, SUJETA]],
  agarre_medio: [[0, SUJETA], [4, AGA_BOF], [10, SUJETA]],
  agarre_fuerte: [[0, SUJETA], [6, AGA_BOF], [14, SUJETA]],
  agarre_especial: [[0, SUJETA], [5, QUEMA_SACA], [14, QUEMA_DISPARA], [22, mezclaC(QUEMA_DISPARA, GUARDIA, 0.5)], [28, GUARDIA]],
  levantarse: [[0, RODILLA], [8, BAR_DA], [14, INCORPORA], [24, GUARDIA]],
};
const GOLPES: Partial<Record<IdGolpe, Clave[]>> = { ...GOLPES_SUELO, ...GOLPES_AIRE, ...GOLPES_KIT };

/* Giro del cuerpo entero en algunos golpes (volteretas): ninguno de Cassius gira, salvo rodar y el doble salto */

/* ---------- Qué se dibuja en cada momento ---------- */

export interface DibujoC { f: Fotograma; giro?: number; espejo?: boolean }
const F = (pose: PoseC, efectos = pose.efectos, giro?: number, espejo = false): DibujoC => ({ f: { pose, fase: pose.nombre, efectos }, giro, espejo });

/* Estado anterior de cada luchador (los dibujos de paso) y lado del último golpe recibido */
const previos = new WeakMap<Luchador, { estado: string; anterior: string }>();
export function anotarEstadoC(l: Luchador): void {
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

/* El nivel de coraje que se le ve (sim/kits.ts, rediseño del 11-dic-2026): 0 alto, 1 medio, 2 bajo, 3 agotado (pánico).
   Con el rival encima se le ve un nivel peor. El coraje no lo convierte en un héroe: con mucho, puede plantarse; con
   poco, se le nota que no quiere estar ahí */
let nivelMiedo = (_l: Luchador) => 0;
export function usarMiedo(f: (l: Luchador) => number): void { nivelMiedo = f; }

/* El bucle del reposo chulo (420 fotogramas): nunca se queda mucho en la misma postura. Cambia el peso de pierna, da una
   calada y suelta el humo, tira la ceniza y se toca el ala; el poncho se mece y respira en escalones de un píxel */
const BUCLE_REPOSO: [number, PoseC][] = [[0, GUARDIA], [70, GUARDIA_B], [140, CALADA], [175, GUARDIA_B], [215, CENIZA], [235, GUARDIA], [305, TOCA_ALA], [335, GUARDIA_B], [385, GUARDIA]];
function reposoChulo(t: number): { p: PoseC; humo: number } {
  const x = t % 420;
  let i = 0;
  for (let k = 0; k < BUCLE_REPOSO.length; k++) if (x >= BUCLE_REPOSO[k][0]) i = k;
  const A = BUCLE_REPOSO[i][1], [b, B] = BUCLE_REPOSO[(i + 1) % BUCLE_REPOSO.length];
  const fin = i + 1 < BUCLE_REPOSO.length ? b : 420;
  // tres dibujos de paso hacia la siguiente postura (más cerca del destino)
  let p = fin - x <= 1 ? mezclaC(A, B, 0.75) : fin - x <= 3 ? mezclaC(A, B, 0.4) : A;
  const mece = Math.round(Math.sin((t / 90) * Math.PI * 2));
  p = { ...tronco(p, 0, respiro(t, 110)), poncho: { ...p.poncho, vuelo: [mece, 0] } };
  // tras la calada, la bocanada (de 175 a 215)
  return { p, humo: x >= 175 && x < 215 ? (x - 175) / 40 : -1 };
}

/* El reposo según el coraje:
   - alto: el chulo de siempre, con su bucle vivo;
   - medio: nervioso; el mismo bucle a medio camino de encogerse, mira atrás de reojo y suda;
   - bajo: encogido y temblando, las rodillas hacia dentro y una mano en el ala;
   - agotado: no quiere estar ahí; se agarra el sombrero con las dos manos y tiembla entero */
function reposo(l: Luchador, t: number): DibujoC {
  const n = nivelMiedo(l);
  if (n >= 3) return F(tronco(GUARDIA_MIEDO, (t >> 1) & 1 ? 1 : 0, respiro(t, 24)));
  if (n === 2) return F(tronco(GUARDIA_ENCOGIDA, (t >> 2) & 1 ? 1 : 0, respiro(t, 40)));
  const { p, humo: h } = reposoChulo(t);
  const ef = h >= 0 ? (g: CanvasRenderingContext2D, m: Marcas) => bocanadaSobre(g, m.boca, [m.boca[0] + 10, m.boca[1] - 10], h) : humo;
  if (n === 1) {
    // nervioso: a medio camino de encogerse; cada poco mira atrás de reojo (la cabeza gira) y le cae una gota
    const ojeada = t % 150 >= 120 && t % 150 < 140;
    const q = mezclaC(p, GUARDIA_NERVIOSA, 0.55);
    return F(ojeada ? { ...q, inc: q.inc + 18, cab: [q.cab[0] - 2, q.cab[1]] } : q, ef);
  }
  return F(p, ef);
}

/* Con los efectos de ataque (arte/cassius-efectos.ts): las estelas detrás del cuerpo y lo que salta, delante */
export function dibujoCassius(l: Luchador, golpe: Golpe | null, fase: (ciclo: number) => number): DibujoC | null {
  let d = dibujoCassiusBase(l, golpe, fase);
  if (!d) return d;
  const e = efectosAtaqueC(l, golpe, d.f.pose);
  // en los golpes con caja, los arcos y rayas que traían las poses (blancos, genéricos, a veces más grandes que la caja)
  // se sustituyen por los suyos: de esos dibujos solo queda el humo del cigarro
  const conCaja = l.estado === "ataque" && !!golpe && golpe.cajas.some((k) => k.dano > 0 || l.golpe === "agarre");
  if (conCaja && d.f.efectos) d = { ...d, f: { ...d.f, efectos: humo } };
  if (!e.fondo && !e.delante) return d;
  const antes = d.f.pose.fondo, ef = d.f.efectos ?? humo;
  const pose = e.fondo ? { ...d.f.pose, fondo: (g: CanvasRenderingContext2D, m: Marcas) => { antes?.(g, m); e.fondo!(g, m); } } : d.f.pose;
  const efectos = e.delante ? (g: CanvasRenderingContext2D, m: Marcas) => { ef(g, m); e.delante!(g, m); } : d.f.efectos;
  return { ...d, f: { ...d.f, pose, efectos } };
}
function dibujoCassiusBase(l: Luchador, golpe: Golpe | null, fase: (ciclo: number) => number): DibujoC | null {
  const U = 100, vy = l.vy / U, R = l.recursos;
  if (l.estado === "ataque" && l.golpe) {
    const t = l.golpeT;
    // la postura de tiro y el disparo (arte/cassius-disparo.ts)
    if (l.golpe === "esp_lado") { const f = fotogramaDesenfundarC(t); return { f }; }
    if (l.golpe === "esp_k_disparo" || l.golpe === "esp_k_alto") {
      const alto = l.golpe === "esp_k_alto";
      if (t <= 2) {
        const fc = fotogramaCargaC(l.carga);
        return { f: alto ? { ...fc, pose: apuntaAlto(fc.pose, -40) } : fc };
      }
      const f = fotogramaDisparoC(t - 3, (R.nivel ?? 0) >= 2, !!R.clic);
      // el disparo alto: la ballesta salta más arriba con el retroceso
      if (f && alto && t - 3 <= 8) return { f: { ...f, pose: apuntaAlto(f.pose, t - 3 <= 1 ? -40 : -65) } };
      if (f) return { f };
      return F(POSTURA);
    }
    // la recarga, virote a virote (sim/kits.ts): baja la ballesta y, por cada virote (cada 30 ticks), tensa la cuerda y
    // lo mete; vuelve a apuntar cuando termina o la corta
    if (l.golpe === "esp_k_recarga") {
      if (t < 8) return F(t < 4 ? mezclaC(POSTURA, REC_BAJA, 0.6) : REC_BAJA);
      return F(ciclo([[0, REC_BAJA], [6, REC_TENSA], [16, REC_METE], [26, REC_BAJA]], 30, t - 8), humo);
    }
    const claves = GOLPES[l.golpe];
    if (!claves) return null;
    // los ligeros y medios van a su ritmo (datos/ritmo.ts): cada dibujo se sostiene más
    let pose = enSecuencia(claves, tiempoDibujo(l.golpe, t));
    const rec = RECUPERA_AIRE[l.golpe];
    if (rec !== undefined) {
      const k = Math.min(1, Math.max(0, (tiempoDibujo(l.golpe, t) - rec) / RECUPERA_EN));
      if (k > 0) pose = mezclaC(pose, poseAireLibre(vy), k * k * (3 - 2 * k));
    }
    // la burla: la ballesta da vueltas colgada del dedo; luego la bocanada
    if (l.golpe === "burla") {
      if (t >= 4 && t < 40) {
        const ang = (t * 45) % 360;
        return F({ ...BUR_GIRA, ballesta: { ang, tensa: 1, virote: false, abajo: [Math.cos(((ang + 90) * Math.PI) / 180), Math.sin(((ang + 90) * Math.PI) / 180)] } }, humo);
      }
      if (t >= 40 && t < 64) return F(pose, (g, m) => bocanadaSobre(g, m.boca, m.virote, Math.min(1, (t - 40) / 12)));
    }
    if (golpe?.carga && t === golpe.carga.t && l.carga > 0) pose = tronco(pose, (l.carga >> 1) & 1, 0);
    if (l.golpe === "esp_k_cae" && t >= 6 && t < 26) return F(pose, (g) => ballestaVolando(g, t));
    return F(pose);
  }
  switch (l.estado) {
    case "quieto": {
      if (R.postura) {
        // con mucho coraje, plantado y quieto; con menos, el pulso le tiembla (un píxel, más a menudo cuanto menos) y
        // con poco se echa atrás y suda
        const n = nivelMiedo(l), base = tronco(n >= 2 ? POSTURA_NERVIOSA : POSTURA, 0, respiro(l.t, 120));
        const tiembla = n >= 2 ? (l.t >> 1) & 1 : n === 1 ? ((l.t >> 3) & 1) : 0;
        return F(tiembla ? { ...base, bD: { ...base.bD, m: [base.bD.m[0], base.bD.m[1] - 1] } } : base);
      }
      if (l.t < 4 && (anterior(l) === "agachado" || anterior(l) === "aterrizaje")) return F(mezclaC(AGACHADO, GUARDIA, 0.6));
      // frenar de la carrera (11-dic-2026): de volcado hacia delante a erguido no se puede saltar de golpe. Un dibujo
      // de paso, el derrape clavando el talón con los brazos abiertos y, después, asentar el peso
      if (anterior(l) === "correr" && l.t < 16) {
        if (l.t < 3) return F(mezclaC(correr(0.5), DERRAPE, 0.5));
        if (l.t < 8) return F(DERRAPE);
        return F(mezclaC(DERRAPE, ASIENTA, (l.t - 8) / 8));
      }
      if (l.t < 5 && anterior(l) === "girar") return F(ASIENTA);
      return reposo(l, l.t);
    }
    case "caminar": {
      const p = andar(fase(CICLO_ANDAR));
      // en la postura anda con el cuerpo de la postura y las piernas del paso
      if (R.postura) return F({ ...POSTURA, pL: p.pL, pD: p.pD, C: p.C, poncho: { ...POSTURA.poncho, vuelo: p.poncho.vuelo } });
      return F(p);
    }
    case "correr": return F(l.t < 6 ? mezclaC(ARRANCA, correr(fase(CICLO_CORRER)), l.t / 6) : correr(fase(CICLO_CORRER)));
    case "girar": return F(l.t < 3 ? DERRAPE : l.t < 6 ? PIVOTE : mezclaC(PIVOTE, ARRANCA, 0.5), undefined, 0, l.t >= 5);
    case "agachado": return F(l.t < 2 && ["quieto", "caminar", "correr"].includes(anterior(l)) ? mezclaC(GUARDIA, AGACHADO, 0.5) : AGACHADO);
    case "presalto": return F(IMPULSO);
    case "aterrizaje": return F(l.t < 3 ? ATERRIZA : AGACHADO);
    case "aire": {
      if (l.pared !== 0 && l.t < 12) return F(SALTO_PARED);
      if (l.saltosUsados > 0 && l.t < 16) return F(ciclo([[0, PATALEA_A], [4, PATALEA_B]], 8, l.t));
      if (l.caidaRapida) return F(CAE_RAPIDA);
      return F(poseAireLibre(vy));
    }
    case "esquivaAire": return F(ESQUIVA_AIRE);
    case "borde": return F(l.t < 3 ? mover(COLGADO_A, 0, 2) : ciclo([[0, COLGADO_A], [12, COLGADO_B]], 24, l.t));
    case "subirBorde": return F(l.t < 8 ? TREPA : l.t < 13 ? RODILLA : INCORPORA);
    case "agarrando": return F(SUJETA);
    case "guardia": return F(l.aturdido > 0 ? CUBRE_GOLPE : tronco(CUBRE, (l.t >> 2) & 1 ? 1 : 0, 0));
    case "guardiaRota": return F(Math.floor(l.t / 14) % 2 ? ROTA_B : ROTA_A, (g) => estrellitas(g, l.t));
    case "esquiva": return F(AGAZAPA);
    case "rodar": return F(RUEDA, undefined, (Math.sign(l.vx) === l.dir || l.vx === 0 ? 1 : -1) * (Math.min(l.t, 18) / 18) * Math.PI * 2);
    case "aturdido": {
      const { atras, leve } = golpeRecibido(l);
      if (l.suelo >= 0 && !l.volteo) return F(atras ? GOLPEADO_ESPALDA : leve ? GOLPEADO_LEVE : GOLPEADO);
      if (atras) return F(DESPEDIDO_ESPALDA);
      return F(Math.floor(l.t / 5) % 2 ? DESPEDIDO_B : DESPEDIDO_A);
    }
    case "tumbado": return F(TUMBADO, undefined, 0, (empujes.get(l) ?? -1) > 0);
    case "levantar": return F(l.t < 3 ? DESPEGA : l.t < 7 ? SENTADO : l.t < 13 ? RODILLA : INCORPORA, undefined, 0, l.t < 3 && (empujes.get(l) ?? -1) > 0);
    case "tech": return F(l.t < 8 ? RUEDA : INCORPORA, undefined, l.t < 8 ? (l.t / 8) * Math.PI * 2 : 0);
    case "rebote": return F(TRASTABILLA);
    case "agarrado": {
      const p = ciclo([[0, AGARRADO_A], [8, AGARRADO_B], [16, AGARRADO_A], [22, AGARRADO_C], [30, AGARRADO_A]], 34, l.t);
      return F(p === AGARRADO_B ? tronco(p, (l.t >> 1) & 1, 0) : p);
    }
    case "paralizado": return F(PARADO);
    case "reaparicion": return F(GUARDIA);
    case "ko": return F(Math.floor(l.t / 5) % 2 ? DESPEDIDO_B : DESPEDIDO_A);
    case "indefenso": return F(ciclo([[0, INDEFENSO_A], [6, INDEFENSO_B]], 12, l.t));
    default: return null;
  }
}
/* La trampa de Torvrena sobre Cassius: tira del pie */
export function dibujoAtrapadoC(t: number): DibujoC { return F(ciclo([[0, ATRAPADO_A], [10, ATRAPADO_B]], 20, t)); }
/* Entrada, victoria y derrota (con su propio reloj) */
export function dibujoEntradaC(t: number): DibujoC | null {
  if (t < 0) return null;
  if (t < 50) return F(tronco(ENTRA_SILBA, 0, respiro(t, 24)), (g, m) => notas(g, m.boca, t));
  if (t < 56) return F(mezclaC(ENTRA_SILBA, ENTRA_SALUDA, 0.5));
  if (t < 84) return F(ENTRA_SALUDA);
  if (t < 88) return F(mezclaC(ENTRA_SALUDA, GUARDIA, 0.5));
  return null;
}
export function dibujoVictoriaC(t: number): DibujoC {
  if (t < 40) return F(t < 4 ? mezclaC(GUARDIA, VIC_CUENTA, 0.5) : tronco(VIC_CUENTA, 0, respiro(t, 20)));
  if (t < 44) return F(mezclaC(VIC_CUENTA, VIC_PRESUME, 0.5));
  return F(VIC_PRESUME, (g, m) => bocanadaSobre(g, m.boca, m.virote, Math.min(1, (t - 44) / 14)));
}
export function dibujoDerrotaC(t: number): DibujoC {
  if (t < 90) return F(DERROTA_MUERTO);
  if (t < 94) return F(mezclaC(DERROTA_MUERTO, DERROTA_MIRA, 0.5));
  if (t < 140) return F(DERROTA_MIRA);
  return F(DERROTA_MUERTO);
}

/* La postura apuntando en diagonal hacia arriba (Fuerte): el brazo de la ballesta alzado a ang grados (negativo, hacia
   arriba), estirado; la cabeza mira hacia arriba con él */
function apuntaAlto(p: PoseC, ang: number): PoseC {
  const a = (ang * Math.PI) / 180, d: V = [Math.cos(a), Math.sin(a)], h = p.bD.h;
  return {
    ...p, inc: p.inc - 14,
    bD: { ...p.bD, c: [h[0] + d[0] * 9, h[1] + d[1] * 9], m: [h[0] + d[0] * 18, h[1] + d[1] * 18], tipo: "agarre", ang },
    ballesta: p.ballesta ? { ...p.ballesta, ang } : p.ballesta,
  };
}

/* ---------- Efectos sueltos ---------- */

/* ¡Plaf! La bofetada: un estallido blanco de cinco puntas con su anillo, el golpe más reconocible de todos */
function plaf(g: CanvasRenderingContext2D, p: V): void {
  g.fillStyle = "#fff6e0";
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 - 0.3, b: V = [p[0] + Math.cos(a) * 6, p[1] + Math.sin(a) * 6];
    for (let i = 0; i <= 6; i++) g.fillRect(Math.round(p[0] + (b[0] - p[0]) * (i / 6)), Math.round(p[1] + (b[1] - p[1]) * (i / 6)), 1, 1);
  }
  g.fillRect(Math.round(p[0]) - 1, Math.round(p[1]) - 1, 3, 3);
  g.fillStyle = "#ffd27a";
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; g.fillRect(Math.round(p[0] + Math.cos(a) * 9), Math.round(p[1] + Math.sin(a) * 9), 1, 1); }
}

function estrellitas(g: CanvasRenderingContext2D, t: number): void {
  for (let i = 0; i < 3; i++) {
    const a = t / 8 + (i * Math.PI * 2) / 3;
    const p = q(Math.round(Math.cos(a) * 9), -60 + Math.round(Math.sin(a) * 3));
    g.fillStyle = "#ffe08a"; g.fillRect(p[0], p[1] - 1, 1, 3); g.fillRect(p[0] - 1, p[1], 3, 1);
  }
}
function notas(g: CanvasRenderingContext2D, boca: V, t: number): void {
  for (let i = 0; i < 2; i++) {
    const k = ((t + i * 20) % 40) / 40;
    const x = boca[0] + 4 + k * 8, y = boca[1] - 4 - k * 12;
    g.save(); g.globalAlpha = 1 - k; g.fillStyle = "#ece6da";
    g.fillRect(Math.round(x), Math.round(y), 2, 2); g.fillRect(Math.round(x) + 1, Math.round(y) - 4, 1, 4); g.fillRect(Math.round(x) + 2, Math.round(y) - 4, 2, 1);
    g.restore();
  }
}
/* La ballesta escurriéndose: da vueltas en el aire delante de él */
function ballestaVolando(g: CanvasRenderingContext2D, t: number): void {
  const k = (t - 6) / 20, p = lerp(q(12, -40), q(14, -8), k), y = p[1] - Math.sin(k * Math.PI * 3) * 8;
  const a = t * 0.7, d: V = [Math.cos(a), Math.sin(a)];
  g.fillStyle = "#9a6438";
  for (let i = -5; i <= 5; i++) g.fillRect(Math.round(p[0] + d[0] * i), Math.round(y + d[1] * i), 2, 2);
  g.fillStyle = "#c2c7d0";
  for (let i = -4; i <= 4; i++) g.fillRect(Math.round(p[0] + d[0] * 5 - d[1] * i), Math.round(y + d[1] * 5 + d[0] * i), 1, 1);
}

/* ---------- La postura y el disparo, con los fotogramas de arte/cassius-disparo.ts ---------- */
function fotogramaDesenfundarC(t: number): Fotograma { return fotogramaDesenfundar(t); }
function fotogramaCargaC(carga: number): Fotograma { return fotogramaCarga(carga); }
/* sin virotes: el clic, y vuelve a la postura */
function fotogramaDisparoC(t: number, lleno: boolean, clic: boolean): Fotograma | null {
  if (clic) return t < 10 ? { pose: t < 2 ? mezclaC(CARGA, CLIC, 0.6) : CLIC, fase: "clic" } : t < 12 ? { pose: mezclaC(CLIC, POSTURA, 0.5), fase: "clic" } : null;
  return fotogramaDisparo(t, lleno);
}

/* Todas las poses clave, para la hoja de revisión */
export const POSES_CASSIUS: Record<string, PoseC[]> = {
  "Reposo y desplazamiento": [GUARDIA, GUARDIA_B, CALADA, GUARDIA_NERVIOSA, GUARDIA_ENCOGIDA, GUARDIA_MIEDO, TOCA_ALA, CENIZA, andar(0), andar(0.25), andar(0.5), andar(0.75), correr(0), correr(0.25), correr(0.5), correr(0.75), ARRANCA, DERRAPE, PIVOTE, ASIENTA],
  "Aire": [AGACHADO, IMPULSO, SUBE, CUMBRE, CAE, CAE_RAPIDA, PATALEA_A, PATALEA_B, ATERRIZA, ESQUIVA_AIRE, INDEFENSO_A, INDEFENSO_B, SALTO_PARED],
  "Defensa y reacciones": [CUBRE, CUBRE_GOLPE, ROTA_A, ROTA_B, AGAZAPA, RUEDA, GOLPEADO, GOLPEADO_LEVE, GOLPEADO_ESPALDA, DESPEDIDO_A, DESPEDIDO_B, DESPEDIDO_ESPALDA, TUMBADO, DESPEGA, SENTADO, RODILLA, INCORPORA, AGARRADO_A, AGARRADO_B, AGARRADO_C, ATRAPADO_A, ATRAPADO_B, PARADO, TRASTABILLA],
  "Bordes y partida": [COLGADO_A, COLGADO_B, TREPA, ENTRA_SILBA, ENTRA_SALUDA, VIC_CUENTA, VIC_PRESUME, DERROTA_MUERTO, DERROTA_MIRA],
  "Golpes de suelo": [BOF_ARMA, BOF_IMPULSO, BOF_DA, BOF_REBOTA, BOF_RECUPERA, PAT_ARMA, PAT_DA, PAT_TAMBALEA, CUL_SACA, CUL_ALZA, CUL_DA, CUL_PASA, CUL_GUARDA, PIS_ALZA, PIS_DA, TIE_ARMA, TIE_DA, BAR_ARMA, BAR_DA, BAR_SENTADO, MANO_ARMA, MANO_DA, MANO_DA_B, SOM_QUITA, SOM_ATRAS, SOM_DA, SOM_SIGUE, SOM_PONE, ARR_APUNTA, ARR_DISPARA, EMP_ARMA, EMP_DA],
  "Aéreos": [AN_RECOGE, AN_PATA_A, AN_PATA_B, AN_SUELTA, AL_RODILLA, AL_PATADA, MOL_ATRAS, MOL_ARRIBA, MOL_DELANTE, MOL_ABAJO, PAT_AIRE_ARMA, PAT_AIRE_DA, PAT_AIRE_SIGUE, PUNTAPIE, CUL_AIRE_ALZA, CUL_AIRE_DA, CUL_AIRE_SIGUE, COZ_MIRA, COZ, COZ_SIGUE, TALONAZO, CUL_ATRAS_ARMA, CUL_ATRAS, AIRE_SOM_QUITA, AIRE_SOMBRERO, AIRE_SOM_PONE, AIRE_MANO, AIRE_CULATA_ARMA, AIRE_CULATA_ARRIBA, DOS_BOTAS_ARMA, DOS_BOTAS, DOS_BOTAS_SIGUE, AIRE_PISA_ARMA, AIRE_PISA, PICADO, PICADO_SIGUE],
  "Especiales": [MARCA_ATRAS, MARCA_LANZA, VUELO_APUNTA, VUELO_DISPARA, ZAN_ARMA, ZAN_SALTA, CEF_ARMA, CEF_CRUZA, RES_SE_TIRA, RES_DESLIZA, RES_FRENA, RES_SENTADO, TRO_CORRE, TRO_TROPIEZA, TRO_CAE, TRO_TIRADO, CUBREME, BUR_GIRA, SP_ALZA, SP_APUNTA, SP_DISPARA],
  "Postura": [POSTURA, POSTURA_NERVIOSA, CARGA, DISPARO, PRESUME, REC_BAJA, REC_TENSA, REC_METE, APUNTA_CALMA, CLIC, CAE_RESBALA, CAE_MALABAR, CAE_RECOGE],
  "Agarres": [AGA_ALCANZA, AGA_FALLA, SUJETA, LAN_ATRAS_TIRA, LAN_ATRAS_HUYE, LAN_ARRIBA, QUEMA_SACA, QUEMA_DISPARA],
};
