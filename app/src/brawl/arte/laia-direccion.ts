/* Brawl: propuesta de dirección de actuación de Laia, «frío y calculador» (26-dic-2026, decisión del usuario). Poses clave
   para aprobar antes de rehacer el repertorio (docs/brawl/laia-direccion.md). No se usan todavía en el juego.
   Reglas: la cabeza es el punto fijo (no cabecea); la daga va escondida al revés, la hoja a lo largo del antebrazo, junto
   al muslo; la mano libre a la espalda; erguido y estrecho, los pies juntos; los golpes salen de la quietud, por el camino
   más corto, y paran en seco; la melena y el abrigo enseñan la velocidad. Su cara es su compostura: cuando la pierde se
   le escapa la forma de cambiante, como la dibujó su creador: pelo blanco muy corto, ojos negros grandes, piel marfil.
   Coordenadas en píxeles desde los pies, mirando a la derecha. D: brazo y pierna cercanos; L: lejanos (la daga). */
import { ik } from "./pixel.ts";
import { arco, q } from "./torvrena-fuerte.ts";
import type { V } from "./torvrena-fuerte.ts";
import { A_FONDO, pz } from "./laia-estocada.ts";
import type { BrazoL, PoseL } from "./laia-estocada.ts";
import type { ManoLaia } from "./laia-piezas.ts";

function codo(h: V, m: V, arriba = false): V {
  const a = ik(h, m, 9, 9, 1), b = ik(h, m, 9, 9, -1);
  const c = (a[1] > b[1]) !== arriba ? a : b;
  return [Math.round(c[0] * 2) / 2, Math.round(c[1] * 2) / 2];
}
const Bz = (h: V, m: V, tipo: ManoLaia = "abierta", extra: Partial<BrazoL> = {}, arriba = false): BrazoL => ({ h, c: codo(h, m, arriba), m, tipo, ...extra });
const grados = (v: V) => (Math.atan2(v[1], v[0]) * 180) / Math.PI;
/* La daga al revés con la hoja tendida a lo largo del antebrazo, hacia el codo: así no se ve hasta que corta */
function Escondida(h: V, m: V, arriba = false): BrazoL {
  const c = codo(h, m, arriba);
  return { h, c, m, tipo: "agarre", arma: "daga_reves", ang: grados([c[0] - m[0], c[1] - m[1]]) - 180 };
}
/* La mano libre a la espalda: el codo sale hacia atrás y la mano descansa en los riñones */
const ALaEspalda = (h: V): BrazoL => ({ h, c: [h[0] - 7, h[1] + 6], m: [h[0] - 8, h[1] + 13], tipo: "puno" });

/* Quieto: erguido, estrecho, el peso en la pierna de atrás; la mano libre a la espalda y la daga escondida junto al
   muslo. Mira al rival por debajo del flequillo, sin mover la cabeza. Lo contrario de la guardia ancha de Torvrena. */
export const D_QUIETO: PoseL = {
  nombre: "Quieto", texto: "Erguido y estrecho, la mano libre a la espalda y la daga escondida junto al muslo. Solo mira.",
  C: [-1, -26], W: [-1, -35], N: [0, -46], cab: [1, -52], inc: 4, cara: { ojo: "entorna" },
  bD: ALaEspalda([1, -44]), bL: Escondida([-1, -44], [4, -28]),
  pD: pz([0, -26], [5, -1], [10, 0]), pL: pz([-2, -26], [-5, -1], [-1, 0], -1),
  vaina: "llena", abrigo: [0, 0], melena: [0, 0],
};
/* Reposo, la única variación: comprueba el filo con el pulgar a la altura de los ojos, mirando al rival por encima */
export const D_FILO: PoseL = {
  ...D_QUIETO, nombre: "Comprueba el filo", texto: "Sube la daga a la altura de los ojos y pasa el pulgar por el filo, mirando al rival por encima de la hoja.",
  bL: Bz([-1, -44], [7, -47], "agarre", { arma: "daga", ang: -78 }), cara: { ojo: "abierto" },
};
/* Andar: el paso medido, la cabeza a la misma altura, la mano todavía a la espalda */
export const D_ANDA: PoseL = {
  ...D_QUIETO, nombre: "Anda", texto: "Paso medido y estrecho, sin bote: la cabeza no sube ni baja. La mano sigue a la espalda.",
  C: [0, -25], W: [0, -34], N: [1, -45], cab: [2, -51],
  pD: pz([1, -25], [10, -1], [14, -3]), pL: pz([-1, -25], [-10, -3], [-6, 0], -1),
  bL: Escondida([0, -43], [4, -27]), abrigo: [-1, 0],
};
/* Correr: se desliza bajo, el tronco echado pero la cabeza firme mirando al frente; la daga atrás, pegada al antebrazo */
export const D_CORRE: PoseL = {
  nombre: "Corre", texto: "Bajo y deslizándose, la cabeza firme y al frente. La daga va atrás, pegada al brazo; la melena y el abrigo, estirados.",
  C: [0, -21], W: [3, -29], N: [7, -38], cab: [10, -44], inc: -6, cara: { ojo: "entorna" },
  bD: Bz([6, -37], [12, -32], "puno"), bL: Escondida([6, -37], [-5, -27]),
  pD: pz([1, -21], [13, -4], [17, -3]), pL: pz([-1, -21], [-13, -13], [-17, -12], -1),
  vaina: "llena", abrigo: [-7, -2], melena: [-12, -3],
};
/* Ligero: el tajo sale de donde estaba escondida la daga, sin preparación, y para en seco; la otra mano no se mueve */
export const D_TAJO: PoseL = {
  ...D_QUIETO, nombre: "Tajo", texto: "Sin preparación: la daga sale de junto al muslo en un tajo hacia arriba y para en seco. La otra mano no sale de la espalda.",
  C: [1, -26], W: [1, -35], N: [2, -46], cab: [3, -52],
  bL: Bz([0, -44], [15, -43], "agarre", { arma: "daga_reves", ang: -165 }),
  pD: pz([2, -26], [9, -1], [14, 0]), pL: pz([0, -26], [-4, -1], [0, 0], -1), melena: [-2, 0],
  efectos: (g) => arco(g, q(1, -40), 14, 16, -8, 72),
};
/* Fuerte: la estocada a fondo se queda como está: el único golpe en el que compromete el cuerpo entero */
export const D_FONDO: PoseL = { ...A_FONDO, nombre: "Estocada a fondo (se queda)" };
/* Especial: el cebo. Abre la guardia a propósito, los brazos caídos y la daga colgando de dos dedos: parece un error */
export const D_CEBO: PoseL = {
  ...D_QUIETO, nombre: "El cebo", texto: "Abre la guardia a propósito: los brazos caídos y la daga colgando de dos dedos. Parece un descuido; es una trampa.",
  bD: Bz([1, -44], [4, -27], "abierta"), bL: Bz([-1, -44], [6, -28], "agarre", { arma: "daga", ang: 96 }),
  pD: pz([0, -26], [4, -1], [9, 0]), pL: pz([-2, -26], [-3, -1], [2, 0], -1), cara: { ojo: "abierto" },
};
/* Reacción: el golpe le echa la cabeza atrás pero los pies no se mueven; un instante se le escapa la forma verdadera */
export const D_GOLPE: PoseL = {
  ...D_QUIETO, nombre: "Recibe", texto: "La cabeza y los hombros se van atrás, los pies no. Un instante pierde la cara: asoma su forma verdadera, con el pelo blanco corto y los ojos negros grandes.",
  C: [-3, -25], W: [-5, -34], N: [-7, -44], cab: [-8, -50], inc: -14, cara: { ojo: "cerrado", boca: "dientes" },
  bD: Bz([-5, -42], [3, -40], "abierta"), bL: Escondida([-6, -42], [0, -30]), melena: [6, -3], abrigo: [3, 0], verdadera: true,
};
/* Y se recompone enseguida: se limpia la mejilla con el dorso de la mano, otra vez con su cara */
export const D_RECOMPONE: PoseL = {
  ...D_QUIETO, nombre: "Se recompone", texto: "Se limpia la mejilla con el dorso de la mano, ya con su cara, y vuelve a quedarse quieto.",
  bD: Bz([1, -44], [6, -48], "puno", { sobreCara: true }), cara: { ojo: "entorna" },
};
/* Entrada: ya estaba ahí, con la forma verdadera; se pasa la mano por la cara y debajo queda la de Laia */
export const D_ENTRA_A: PoseL = {
  ...D_QUIETO, nombre: "Entrada: sin cara", texto: "Ya estaba ahí, quieto, con su forma verdadera. Se pasa la mano por la cara...",
  bD: Bz([1, -44], [5, -51], "abierta", { sobreCara: true }), cara: { ojo: "cerrado" }, verdadera: true,
};
export const D_ENTRA_B: PoseL = {
  ...D_QUIETO, nombre: "Entrada: se pone la cara", texto: "...y al bajarla tiene la cara de Laia. Mira al rival y lleva la mano a la espalda.",
  bD: Bz([1, -44], [5, -38], "abierta"), cara: { ojo: "abierto" },
};
/* Victoria: no celebra. Sopesa la bolsa que le ha quitado al rival y se la guarda sin mirarlo */
const bolsa = (x: number, y: number) => (g: CanvasRenderingContext2D) => {
  const p = q(x, y);
  g.fillStyle = "#4a3222"; g.fillRect(p[0] - 2, p[1] - 1, 5, 4); g.fillRect(p[0] - 1, p[1] + 3, 3, 1);
  g.fillStyle = "#6b4a2e"; g.fillRect(p[0] - 1, p[1], 3, 2);
  g.fillStyle = "#c9b06a"; g.fillRect(p[0] - 1, p[1] - 2, 3, 1);
};
export const D_VICTORIA: PoseL = {
  ...D_QUIETO, nombre: "Victoria: la bolsa", texto: "No celebra. Sopesa la bolsa que le ha robado al rival, sin mirarlo, y se la guarda.",
  bD: Bz([1, -44], [7, -39], "agarre"), cara: { ojo: "entorna" }, efectos: bolsa(8, -38),
};
/* Derrota: lo único que pierde es la compostura, y con ella la cara: de rodillas, tapándose la cara con la mano */
export const D_DERROTA: PoseL = {
  nombre: "Derrota: pierde la cara", texto: "De rodillas, ya sin fuerzas para sostener la cara de Laia: se queda con su forma verdadera y se mira la mano.",
  C: [-2, -16], W: [-1, -25], N: [1, -35], cab: [3, -41], inc: 16, cara: { ojo: "cerrado" },
  bD: Bz([2, -33], [9, -29], "abierta"), bL: Escondida([0, -33], [6, -18]),
  pD: pz([-1, -16], [8, -1], [13, 0]), pL: pz([-3, -16], [-10, -1], [-14, 0], -1),
  vaina: "llena", abrigo: [-1, 2], melena: [0, 2], verdadera: true,
};

export const POSES_DIRECCION_LAIA: Record<string, PoseL[]> = {
  "Propuesta «frío y calculador»: reposo y desplazamiento": [D_QUIETO, D_FILO, D_ANDA, D_CORRE],
  "Propuesta: golpes y especial": [D_TAJO, D_FONDO, D_CEBO],
  "Propuesta: reacción y momentos": [D_GOLPE, D_RECOMPONE, D_ENTRA_A, D_ENTRA_B, D_VICTORIA, D_DERROTA],
};
