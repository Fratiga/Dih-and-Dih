/* Brawl: Lanzar carta, la animación de referencia de Eledar (docs/brawl/eledar-animacion.md, §2).
   Cada pose es un cuerpo entero descrito por sus puntos, como en Torvrena y Cassius: cadera C, cintura W, cuello N,
   cabeza, brazos y piernas. Coordenadas en píxeles desde los pies, mirando a la derecha. D: brazo y pierna cercanos a
   la cámara (el brazo que lanza); L: lejanos (la mano del mazo).
   Medidas: cadera a 28 px del suelo, cuello a 48 y cabeza a 56 (cuello largo: con la cabeza más baja, el brazo que lanza le tapaba la boca); muslo 14 y pierna 14; brazo 10 y antebrazo 10.
   Orden de capas: faldón de atrás, brazo lejano, pierna lejana, pierna cercana, torso, faldón de delante, cabeza,
   brazo cercano (y su carta). */
import { lerp, q } from "./torvrena-fuerte.ts";
import type { Concepto, V } from "./torvrena-fuerte.ts";
import { ik, rect } from "./pixel.ts";
import { brazoEledar, cabezaEledar, cartaAnverso, cartaEledar, destellos, estelaCarta, faldonAtras, faldonDelante, piernaEledar, torsoEledar } from "./eledar-piezas.ts";
import type { CaraEledar, ManoEledar, Palo } from "./eledar-piezas.ts";

const gr = (x: number) => (x * Math.PI) / 180;

/* ---------- La pose ---------- */

export interface BrazoE { h: V; c: V; m: V; tipo: ManoEledar; ang?: number }    // ang: hacia dónde apunta la carta o el mazo (grados)
export type PiernaE = [V, V, V, V];                                              // cadera, rodilla, tobillo, punta
export interface PoseE {
  nombre: string; texto: string;
  C: V; W: V; N: V; cab: V; inc: number;                                       // inc en grados (+ mira abajo)
  vista: number;                                                                // 0 de perfil, 1 de tres cuartos de frente (pecho y cabeza)
  cara: CaraEledar;
  bL: BrazoE; bD: BrazoE;
  pL: PiernaE; pD: PiernaE;
  vuelo?: V;                                                                    // hacia dónde se van los faldones
  palo?: Palo;                                                                  // el palo de la carta en juego
  bLDelante?: boolean;                                                          // el brazo del mazo pasa por delante del pecho
  bDDetras?: boolean;                                                           // el brazo que lanza va por detrás del cuerpo (armado)
  carta?: { p: V; ang: number; brillo?: number };                              // una carta suelta (la que vuela)
  oculto?: boolean;                                                             // no se dibuja el cuerpo (el Paso brumoso: solo la niebla)
  efectos?: (g: CanvasRenderingContext2D, m: MarcasE) => void;
  fondo?: (g: CanvasRenderingContext2D, m: MarcasE) => void;
}
export type MarcasE = { mano: V; carta: V; boca: V };

const Pq = (p: V): V => q(p[0], p[1]);
/* Una pierna con la rodilla resuelta (cinemática inversa), doblada hacia delante (1) o hacia atrás (-1) */
export function pz(cad: V, tob: V, punta: V, adelante = 1): PiernaE {
  const a = ik(cad, tob, 14, 14, 1), b = ik(cad, tob, 14, 14, -1);
  const rod = (a[0] - b[0]) * adelante >= 0 ? a : b;
  return [cad, [Math.round(rod[0] * 2) / 2, Math.round(rod[1] * 2) / 2], tob, punta];
}

export function pintarPoseE(g: CanvasRenderingContext2D, p: PoseE, m: MarcasE): void {
  m.mano = Pq(p.bD.m); m.boca = Pq(p.cab);
  if (p.oculto) return;
  const C = Pq(p.C), W = Pq(p.W), N = Pq(p.N);
  const palo = p.palo ?? "bastos";
  const rod: [V, V] = [Pq(p.pL[1]), Pq(p.pD[1])];
  const brazoL = () => brazoEledar(g, Pq(p.bL.h), Pq(p.bL.c), Pq(p.bL.m), false, p.bL.tipo, p.bL.ang ?? -90, palo);
  const brazoD = () => brazoEledar(g, Pq(p.bD.h), Pq(p.bD.c), Pq(p.bD.m), true, p.bD.tipo, p.bD.ang ?? -90, palo);
  faldonAtras(g, W, C, rod, p.vuelo);
  if (p.bDDetras) brazoD();
  if (!p.bLDelante) brazoL();
  piernaEledar(g, Pq(p.pL[0]), Pq(p.pL[1]), Pq(p.pL[2]), Pq(p.pL[3]), false);
  piernaEledar(g, Pq(p.pD[0]), Pq(p.pD[1]), Pq(p.pD[2]), Pq(p.pD[3]), true);
  torsoEledar(g, N, W, C, p.vista);
  faldonDelante(g, W, C, rod, p.vuelo, p.vista);
  m.boca = cabezaEledar(g, Pq(p.cab), gr(p.inc), p.cara, p.vista).boca;
  if (p.bLDelante) brazoL();
  if (!p.bDDetras) brazoD();
  m.mano = Pq(p.bD.m);
  if (p.carta) { m.carta = Pq(p.carta.p); cartaEledar(g, m.carta, gr(p.carta.ang), palo, p.carta.brillo ?? 1); }
}

export function conceptoE(p: PoseE): Concepto {
  const m: MarcasE = { mano: [0, 0], carta: [0, 0], boca: [0, 0] };
  return { nombre: p.nombre, texto: p.texto, cuerpo: (g) => pintarPoseE(g, p, m), fondo: p.fondo && ((g) => p.fondo!(g, m)), efectos: p.efectos && ((g) => p.efectos!(g, m)) };
}

/* Mezcla de dos poses: puntos y ángulos se interpolan; lo que no se mezcla (la cara, las manos, el orden) lo da la más
   cercana */
const mv = (a: V, b: V, k: number): V => lerp(a, b, k);
const mbE = (a: BrazoE, b: BrazoE, k: number): BrazoE => ({ h: mv(a.h, b.h, k), c: mv(a.c, b.c, k), m: mv(a.m, b.m, k), tipo: k < 0.5 ? a.tipo : b.tipo, ang: (a.ang ?? -90) + ((b.ang ?? -90) - (a.ang ?? -90)) * k });
const mpE = (a: PiernaE, b: PiernaE, k: number): PiernaE => [mv(a[0], b[0], k), mv(a[1], b[1], k), mv(a[2], b[2], k), mv(a[3], b[3], k)];
export function mezclaE(a: PoseE, b: PoseE, k: number, nombre = `${a.nombre} → ${b.nombre}`): PoseE {
  const c = k < 0.5 ? a : b;
  return {
    ...c, nombre, efectos: undefined, fondo: undefined,
    C: mv(a.C, b.C, k), W: mv(a.W, b.W, k), N: mv(a.N, b.N, k), cab: mv(a.cab, b.cab, k), inc: a.inc + (b.inc - a.inc) * k, vista: a.vista + (b.vista - a.vista) * k,
    bL: mbE(a.bL, b.bL, k), bD: mbE(a.bD, b.bD, k), pL: mpE(a.pL, b.pL, k), pD: mpE(a.pD, b.pD, k),
    vuelo: mv(a.vuelo ?? [0, 0], b.vuelo ?? [0, 0], k),
  };
}

/* ---------- Las cuatro poses clave de Lanzar carta ---------- */

/* Cada pose tiene su vista (estándar artístico, «regla de giro» para un golpe con el brazo cercano): al sacar y al
   armar, el pecho se gira hacia la cámara; en el latigazo queda casi de perfil; el remate se vuelve otra vez hacia el
   público, como un mago. De tres cuartos, el hombro cercano queda en el lado de atrás del torso y las caderas se abren:
   las piernas nacen separadas (24-dic-2026, el usuario: «está DEMASIADO de perfil» y las piernas juntas parecían palos) */

/* 1. Saca: alta y estrecha. De tres cuartos, de cara al público, con el mazo pegado al pecho en la mano lejana; con la
   cercana saca una carta y la enseña junto al hombro, entre dos dedos, con un giro de muñeca. Sonríe: el truco empieza. */
export const SACA: PoseE = {
  nombre: "1. Saca",
  texto: "De tres cuartos, de cara al público, con el mazo pegado al pecho en la mano lejana, saca una carta con la cercana y la enseña junto al hombro, entre dos dedos, con un giro de muñeca. El truco empieza. Silueta alta y estrecha.",
  C: [0, -27], W: [0, -37.5], N: [1, -47.5], cab: [2, -56], inc: 0, vista: 0.85,
  cara: { boca: "picara", ceja: "alzada" },
  bL: { h: [6, -46], c: [8, -40], m: [3, -39], tipo: "mazo", ang: -80 },
  bD: { h: [-5, -46], c: [3, -40], m: [12, -45], tipo: "carta", ang: -95 },
  // las rodillas algo dobladas y el peso en la pierna de atrás, la de delante un poco abierta
  pL: pz([3, -27], [7, -1], [12, 0]), pD: pz([-3, -27], [-5, -1], [0, 0]),
  bLDelante: true,
  efectos: (g, m) => destellos(g, [m.mano[0], m.mano[1] - 6], "bastos"),
};

/* 2. Arma: compacta y enroscada. El pecho, de frente a la cámara; cruza el brazo de lanzar por delante del cuerpo con
   la muñeca armada y la carta hacia atrás, por fuera del hombro de atrás. El peso cae en la pierna de atrás, la de
   delante solo apoya la punta, y el mazo queda recogido contra el pecho. */
export const ARMA: PoseE = {
  nombre: "2. Arma",
  texto: "Se enrosca con el pecho de frente: cruza el brazo de lanzar por delante del cuerpo con la muñeca armada y la carta hacia atrás, por fuera del hombro de atrás. El peso cae en la pierna de atrás, la de delante solo apoya la punta y el mazo queda recogido contra el pecho. Silueta compacta y enroscada.",
  C: [-2, -27], W: [-3, -37], N: [-4, -47], cab: [-3, -55.5], inc: -4, vista: 1,
  cara: { boca: "picara" },
  bL: { h: [2, -45], c: [4, -39], m: [-1, -40], tipo: "mazo", ang: -70 },
  bD: { h: [-10, -45], c: [-2, -41], m: [-13, -48], tipo: "carta", ang: 200 },
  pL: pz([1, -27], [8, -3], [12, 0]), pD: pz([-5, -27], [-9, -1], [-4, 0]),
  vuelo: [2, 0],
};

/* 3. Lanza: una línea larga del pie de atrás a la mano. El brazo se suelta entero de un latigazo, la muñeca rompe y la
   carta sale volando con la estela de su palo; el cuerpo, casi de perfil, se vuelca detrás del brazo, con la pierna de
   atrás estirada y los faldones al viento. El mazo, atrás, de contrapeso. */
export const LANZA: PoseE = {
  nombre: "3. Lanza",
  texto: "Latigazo: el brazo se suelta entero, la muñeca rompe y la carta sale con la estela de su palo. El cuerpo, casi de perfil, se vuelca detrás del brazo, con la pierna de atrás estirada y los faldones al viento; el mazo se va atrás, de contrapeso. Silueta larga hacia delante.",
  C: [2, -25], W: [5, -35], N: [8, -45], cab: [11, -54], inc: 6, vista: 0.3,
  cara: { boca: "picara", ceja: "fruncida" },
  bL: { h: [9, -44], c: [2, -40], m: [-4, -36], tipo: "mazo", ang: -120 },
  bD: { h: [6, -44], c: [16, -46], m: [26, -47], tipo: "abierta" },
  // la pierna de atrás casi estirada, en diagonal, y las dos rodillas hacia delante (con la de atrás doblada hacia
  // atrás se abrían en arco, como de vaquero)
  pL: pz([5, -25], [15, -1], [21, 0]), pD: pz([-1, -25], [-16, -2], [-12, 0]),
  vuelo: [-6, -3],
  carta: { p: [42, -48], ang: 0, brillo: 1 },
  efectos: (g, m) => estelaCarta(g, [m.carta[0] - 16, m.carta[1]], [m.carta[0] - 5, m.carta[1]], "bastos"),
};

/* 4. Remate: abierta, en uve. Se vuelve de nuevo hacia el público: alza el brazo de lanzar por detrás, con los dedos
   abiertos (el «¡tachán!» del mago), y abre el mazo en abanico por delante. El peso en el pie de delante y el talón de
   atrás levantado. Guiña un ojo. */
export const REMATE: PoseE = {
  nombre: "4. Remate",
  texto: "«¡Tachán!»: se vuelve hacia el público, alza el brazo de lanzar por detrás con los dedos abiertos y abre el mazo en abanico por delante. El peso en el pie de delante, el talón de atrás levantado, y guiña un ojo. Silueta abierta, en uve.",
  C: [3, -27], W: [4, -37], N: [5, -47], cab: [6, -55.5], inc: -6, vista: 0.9,
  cara: { boca: "sonrisa", ojo: "guino" },
  bL: { h: [11, -46], c: [15, -41], m: [19, -38], tipo: "abanico" },
  bD: { h: [-2, -46], c: [-8, -51], m: [-12, -58], tipo: "abierta" },
  // el talón de atrás levantado, con la rodilla doblada hacia delante, como la de la otra pierna
  pL: pz([6, -27], [11, -1], [16, 0]), pD: pz([0, -27], [-5, -3], [-1, 0]),
  vuelo: [-2, 0],
  bLDelante: true,
  efectos: (g, m) => destellos(g, m.mano, "bastos"),
};

/* La guardia: de tres cuartos, el mazo pegado al pecho y la otra mano suelta junto a la cadera, sonriendo. De ella sale
   el golpe y a ella vuelve */
/* 1b. Enseña: la carta en alto junto a la cara, de frente al público, la barbilla alta y la ceja alzada */
export const ENSENA: PoseE = {
  nombre: "1b. Enseña la carta",
  texto: "Alza la carta junto a la cara, de frente al público, y enseña el anverso con su palo, con la barbilla alta, la ceja alzada y media sonrisa. Un destello recorre la esquina de la carta.",
  C: [0, -27], W: [0, -37.5], N: [1, -48], cab: [2, -56.5], inc: -6, vista: 0.95,
  cara: { boca: "picara", ceja: "alzada" },
  bL: { h: [6, -46], c: [8, -40], m: [3, -39], tipo: "mazo", ang: -80 },
  bD: { h: [-5, -46], c: [4, -49], m: [11, -54], tipo: "carta", ang: -90 },
  pL: pz([3, -27], [7, -1], [12, 0]), pD: pz([-3, -27], [-5, -1], [0, 0]),
  bLDelante: true,
};
export const GUARDIA: PoseE = {
  nombre: "Guardia",
  texto: "De tres cuartos, con el mazo pegado al pecho y la otra mano suelta junto a la cadera.",
  C: [0, -27], W: [0, -37.5], N: [1, -47.5], cab: [2, -56], inc: 0, vista: 0.85,
  cara: { boca: "seria" },
  bL: { h: [6, -46], c: [8, -40], m: [3, -39], tipo: "mazo", ang: -80 },
  bD: { h: [-5, -46], c: [-6, -38], m: [-4, -31], tipo: "puno" },
  pL: pz([3, -27], [7, -1], [12, 0]), pD: pz([-3, -27], [-5, -1], [0, 0]),
  bLDelante: true,
};

export const CLAVES_ELEDAR: PoseE[] = [SACA, ARMA, LANZA, REMATE];

/* ---------- La secuencia: intermedios y temporización (60 fotogramas por segundo) ----------
   Saca 0-8 (dos intermedios desde la guardia; la carta gira entre los dedos), Arma 9-13 (dos intermedios; se enrosca un
   píxel más cada fotograma), Lanza 14-17 (suelta: la carta sale a 8 px por fotograma con su estela), Remate 18-27 (un
   intermedio; destellos que giran y respira) y vuelta a la guardia 28-33. En el juego, la carta (el proyectil) sale en
   el fotograma 14. Los intermedios van más cerca del destino: el movimiento arranca rápido y llega seco. */
export const SUELTA = 14, TOTAL_LANZAR = 34;
export interface FotogramaE { pose: PoseE; fase: string; efectos?: (g: CanvasRenderingContext2D, m: MarcasE) => void }
const desplaza = (p: PoseE, dx: number, dy: number): PoseE => {
  const m = (v: V): V => [v[0] + dx, v[1] + dy];
  return { ...p, N: m(p.N), cab: m(p.cab), W: [p.W[0] + dx / 2, p.W[1] + dy / 2], bL: { ...p.bL, h: m(p.bL.h), c: m(p.bL.c), m: m(p.bL.m) }, bD: { ...p.bD, h: m(p.bD.h), c: m(p.bD.c), m: m(p.bD.m) } };
};
/* enJuego: la carta que vuela es el proyectil de la partida (render/pelea.ts); el dibujo no la repite */
export function fotogramaLanzar(t: number, palo: Palo = "bastos", enJuego = false): FotogramaE | null {
  const con = (p: PoseE): PoseE => ({ ...p, palo });
  if (t < 0 || t >= TOTAL_LANZAR) return null;
  if (t <= 0) return { pose: con(GUARDIA), fase: "guardia" };
  if (t <= 1) return { pose: con(mezclaE(GUARDIA, SACA, 0.4, "Saca (paso)")), fase: "saca" };
  if (t <= 2) return { pose: con(mezclaE(GUARDIA, SACA, 0.8, "Saca (paso)")), fase: "saca" };
  // la carta, protagonista (28-dic-2026, evaluación y el usuario): la alza junto a la cara, de frente al público, y enseña
  // el anverso con su palo; un destello recorre la esquina. Luego la gira para esconderla y se arma (sin cambiar cuándo sale)
  if (t <= 3) return { pose: con(mezclaE(SACA, ENSENA, 0.55, "Enseña (paso)")), fase: "saca", efectos: (g, m) => destellos(g, [m.mano[0], m.mano[1] - 6], palo) };
  if (t <= 7) {
    const k = t - 4;
    return { pose: con(desplaza(ENSENA, 0, k >= 2 ? -1 : 0)), fase: "saca", efectos: (g, m) => {
      const c: V = [m.mano[0] + 1, m.mano[1] - 7];
      cartaAnverso(g, c, palo, 1);
      const e: V = [[c[0] - 4, c[1] - 5], [c[0] + 4, c[1] - 5], [c[0] + 4, c[1] + 5], [c[0] - 4, c[1] + 5]][k] as V;
      rect(g, e[0] - 2, e[1], 5, 1, "#ffffff"); rect(g, e[0], e[1] - 2, 1, 5, "#ffffff");
    } };
  }
  if (t <= 8) return { pose: con({ ...mezclaE(ENSENA, SACA, 0.6, "Saca"), bD: { ...SACA.bD, ang: -78 } }), fase: "saca", efectos: (g, m) => destellos(g, [m.mano[0], m.mano[1] - 6], palo) };
  if (t <= 9) return { pose: con(mezclaE(SACA, ARMA, 0.4, "Arma (paso)")), fase: "arma" };
  if (t <= 10) return { pose: con(mezclaE(SACA, ARMA, 0.8, "Arma (paso)")), fase: "arma" };
  if (t <= 13) return { pose: con(desplaza(ARMA, -(t - 11), 0)), fase: "arma" };            // se enrosca como un muelle
  if (t <= 17) {
    // suelta: la carta vuela a 8 px por fotograma desde la mano, con la estela de su palo
    const cx = 34 + (t - SUELTA) * 8;
    if (enJuego) return { pose: con({ ...LANZA, carta: undefined }), fase: "lanza", efectos: () => {} };
    const pose = con({ ...LANZA, carta: cx < 60 ? { p: [cx, -48], ang: 0, brillo: 1 } : undefined });
    // la estela, corta y solo detrás de la carta (de la mano a la carta parecía un palo de billar)
    return { pose, fase: "lanza", efectos: (g, m) => { if (cx < 60) estelaCarta(g, [Math.max(m.mano[0] + 3, m.carta[0] - 16), m.carta[1]], [m.carta[0] - 5, m.carta[1]], palo); } };
  }
  if (t <= 18) return { pose: con(mezclaE(LANZA, REMATE, 0.7, "Remate (paso)")), fase: "remate" };
  if (t <= 27) {
    // el «¡tachán!»: los destellos giran alrededor de la mano y respira (un píxel)
    const giro = (t - 19) % 4;
    const p = desplaza(REMATE, 0, t >= 23 ? -1 : 0);
    return { pose: con(p), fase: "remate", efectos: (g, m) => destellos(g, [m.mano[0] + [0, 1, 0, -1][giro], m.mano[1] + [-1, 0, 1, 0][giro]], palo) };
  }
  if (t <= 30) return { pose: con(mezclaE(REMATE, GUARDIA, 0.45, "Vuelve")), fase: "vuelve" };
  return { pose: con(mezclaE(REMATE, GUARDIA, 0.85, "Vuelve")), fase: "vuelve" };
}
/* La demostración, para revisar: guardia, el golpe entero con cada palo y guardia otra vez */
export function demostracionE(): FotogramaE[] {
  const fs: FotogramaE[] = [];
  for (let t = 0; t < 10; t++) fs.push({ pose: GUARDIA, fase: "guardia" });
  for (const palo of ["bastos", "copas"] as Palo[]) {
    for (let t = 0; t < TOTAL_LANZAR; t++) fs.push(fotogramaLanzar(t, palo)!);
    for (let t = 0; t < 8; t++) fs.push({ pose: { ...GUARDIA, palo }, fase: "guardia" });
  }
  return fs;
}
export function conceptoDeFotogramaE(f: FotogramaE): Concepto {
  const m: MarcasE = { mano: [0, 0], carta: [0, 0], boca: [0, 0] };
  return { nombre: f.pose.nombre, texto: f.fase, cuerpo: (g) => pintarPoseE(g, f.pose, m), efectos: f.efectos && ((g) => f.efectos!(g, m)) };
}
export const CONCEPTOS_ELEDAR: Concepto[] = CLAVES_ELEDAR.map(conceptoE);
