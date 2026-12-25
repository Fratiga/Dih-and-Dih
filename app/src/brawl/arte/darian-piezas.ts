/* Brawl: las piezas de dibujo de Darian Veyr (docs/brawl/darian-kit.md y docs/brawl/darian-animacion.md). Son suyas:
   el yelmo con nasal y grabados, la máscara de metal agujereada con los ojos claros, el pelo largo y pálido que sale del
   yelmo, el almófar y la cota de malla, la sobrevesta oscura con la cornamenta blanca, los cinturones de cuero, la capa,
   el brazo que le queda (de carne viva, con las venas metidas en la empuñadura), el muñón de carne del dominio donde
   estaba el otro, y Desgarro, el mandoble de costilla viva con dientes, venas y un ojo. La técnica (puntos en píxeles del
   lienzo, mirando a la derecha; contorno al final) es la común de Brawl. De tres cuartos de frente, como el resto del
   elenco; la cabeza, una plantilla dibujada a mano píxel a píxel, como la de Ryn. */
import { disco, linea, poligono, rect } from "./pixel.ts";
import { miembro } from "../cuerpo/dibujo.ts";
import { curvaSuave, lerp, por, res, sum, uni } from "./torvrena-fuerte.ts";
import type { V } from "./torvrena-fuerte.ts";

/* ---------- Paleta ----------
   Valores separados: el acero del yelmo y la máscara, la malla gris (más clara y con puntos), la sobrevesta casi negra
   con un verde frío (más clara que el contorno), la cornamenta blanca, el cuero marrón, el pelo pálido amarillento (no
   blanco, para que no se confunda con el emblema) y la carne roja del brazo y del muñón, con sus venas oscuras. Desgarro,
   hueso marfil con venas rojas. */
export const DAR = {
  acero: "#5a616c", aceroS: "#353a43", aceroL: "#9aa3b0", grabado: "#7c8592",
  mascara: "#666d78", agujero: "#101216",
  ojo: "#c8ecff", ojoS: "#5a7a8c",
  pelo: "#d6ccb0", peloS: "#a39778", peloL: "#f0e9d4",
  malla: "#6c717a", mallaS: "#40444c", mallaL: "#9ba0a8",
  sobre: "#26302b", sobreS: "#171d1a", sobreL: "#3b4a42", emblema: "#ddd6c2", emblemaS: "#a8a08a",
  capa: "#252a36", capaS: "#171a22", capaL: "#3a4152",
  cuero: "#5e4128", cueroS: "#3d2918", cueroL: "#8a6240", hebilla: "#a8a090",
  carne: "#b8343c", carneS: "#7c1c24", carneL: "#e0646c", vena: "#4e0c16", tendon: "#f2b0a8",
  bota: "#2c2622", botaL: "#4a4038",
  hueso: "#dccca8", huesoS: "#a8946c", huesoL: "#f6ecd6", diente: "#f4efe2",
  venaD: "#9a1c28", venaDS: "#5e0e16", iris: "#d8b040", pupila: "#141014",
};

const gr = (x: number) => (x * Math.PI) / 180;
const px = (g: CanvasRenderingContext2D, p: V, c: string, w = 1, h = 1) => rect(g, Math.round(p[0]), Math.round(p[1]), w, h, c);

/* ---------- La cabeza: yelmo y máscara ----------
   Plantilla de tres cuartos mirando a la derecha, dibujada a mano: quince columnas (x -7 a 7 desde el centro) y quince
   filas (y -9 a 5). El yelmo cónico redondeado con la banda de la frente y el nasal; los grabados en espiral del casco;
   la máscara de metal tapa la cara de los ojos a la barbilla, con los agujeros; por la ranura de los ojos asoman los dos
   ojos claros (el de delante entero, el de atrás algo en escorzo). Letras: a acero, s acero en sombra, l acero en luz,
   g grabado, k agujero, m máscara, o ojo, p sombra del ojo, h pelo, j pelo en sombra. */
const CABEZA_BASE = [
  "....ssaaal.....",
  "...ssaaaall....",
  "..ssagaaagal...",
  ".ssaagaaagaal..",
  ".ssaaaaaaaaal..",
  "hsssssslllllll.",
  "hhsspoosmpoopm.",
  "hjsmmmmsmmmmmm.",
  "hjsmkmmmmkmmm..",
  "hjsmmmmkmmmmk..",
  "hjssmkmmmkmm...",
  ".hjsmmmmmmm....",
  ".hj.ssmmmm.....",
  "..h............",
  "...............",
];
export interface CaraDarian { ojos?: "abiertos" | "entornados" | "brillo"; }
/* piv: centro de la cabeza; inc: inclinación (radianes); solo sube o baja la plantilla un píxel (girar los rasgos a tan
   pocos píxeles deforma la cara: lo que le pasó a Ryn) */
export function cabezaDarian(g: CanvasRenderingContext2D, piv: V, inc: number, cara: CaraDarian = {}): { ojo: V } {
  const filas = CABEZA_BASE.map((f) => f.split(""));
  const pon = (x: number, y: number, c: string) => { const f = filas[y + 9]; if (f && x + 7 >= 0 && x + 7 < f.length) f[x + 7] = c; };
  if (cara.ojos === "entornados") { pon(-2, -3, "p"); pon(4, -3, "p"); }
  const COLOR: Record<string, string> = {
    a: DAR.acero, s: DAR.aceroS, l: DAR.aceroL, g: DAR.grabado, k: DAR.agujero, m: DAR.mascara,
    o: cara.ojos === "brillo" ? "#ffffff" : DAR.ojo, p: DAR.ojoS, h: DAR.pelo, j: DAR.peloS,
  };
  const x0 = Math.round(piv[0]) - 7, y0 = Math.round(piv[1]) - 9 + Math.max(-1, Math.min(1, Math.round(inc * 4)));
  filas.forEach((f, y) => f.forEach((ch, x) => { if (ch !== ".") rect(g, x0 + x, y0 + y, 1, 1, COLOR[ch]); }));
  // el nasal: una tira de acero en luz que baja de la banda por el centro de la máscara
  rect(g, x0 + 8, y0 + 5, 1, 4, DAR.aceroL);
  return { ojo: [x0 + 10, y0 + 6] };
}
/* El pelo largo y pálido que sale del yelmo por detrás y cae sobre los hombros, en mechones lacios (va por detrás del
   cuerpo y de la cabeza). cab: centro de la cabeza; vuelo: la inercia */
export function peloDarian(g: CanvasRenderingContext2D, cab: V, largo = 16, vuelo: V = [0, 0]): void {
  const base = sum(cab, [-5, -1]);
  for (const [dx, w, l] of [[-1, 3, 1], [-3.5, 3, 0.9], [1.5, 2.5, 0.8]] as [number, number, number][]) {
    const a = sum(base, [dx, 0]), b = sum(sum(base, [dx - 2.5, largo * l]), por(vuelo, l));
    poligono(g, [sum(a, [-w / 2, 0]), sum(a, [w / 2, 0]), sum(b, [w / 2 - 0.6, 0]), sum(b, [0, 2]), sum(b, [-w / 2 + 0.4, 0])], dx === -1 ? DAR.pelo : DAR.peloS);
  }
  linea(g, ...sum(base, [-0.4, 1]), ...sum(sum(base, [-2.6, largo * 0.8]), por(vuelo, 0.8)), DAR.peloL, 1);
}
/* El almófar: la capucha de malla bajo el yelmo, que cubre el cuello y cae sobre los hombros */
export function almofar(g: CanvasRenderingContext2D, N: V, cab: V): void {
  const c = lerp(N, cab, 0.35);
  poligono(g, curvaSuave([sum(c, [-8, -3]), sum(c, [7, -4]), sum(N, [10, 2]), sum(N, [4, 4.5]), sum(N, [-5, 4.5]), sum(N, [-10, 2])], 3), DAR.malla);
  // los anillos: filas de puntos oscuros, alternas
  for (let y = -3; y <= 4; y += 2) for (let x = -8; x <= 8; x += 2) {
    const p = sum(lerp(c, N, (y + 3) / 7), [x + (y & 2 ? 1 : 0), 0]);
    if (Math.abs(x) < 9 - Math.max(0, y)) px(g, p, DAR.mallaS);
  }
  linea(g, ...sum(N, [-9, 3]), ...sum(N, [9, 2]), DAR.mallaL, 1);
}

/* ---------- Torso: de tres cuartos de frente ----------
   La malla en los costados, la sobrevesta por delante con la cornamenta blanca en el pecho (el emblema de sus
   referencias), el tahalí cruzado y el cinturón ancho con la bolsa. f: hacia delante, perpendicular al tronco. Hombros
   muy anchos: es enorme. */
const ASTAS = [
  // la cornamenta blanca sobre el cráneo de ciervo: once por once, centrada en el pecho
  "e....e....e",
  "e...e.e...e",
  ".e.e...e.e.",
  "..ee...ee..",
  "...e.e.e...",
  "....eee....",
  "....eEe....",
  "....eee....",
  ".....e.....",
];
export function torsoDarian(g: CanvasRenderingContext2D, N: V, W: V, C: V): void {
  const d1 = uni(res(W, N)), f1: V = [d1[1], -d1[0]], d2 = uni(res(C, W)), f2: V = [d2[1], -d2[0]];
  const T = (p: V, f: V, k: number): V => sum(p, por(f, k));
  // el tronco con la malla: hombros anchos, apenas se estrecha en la cintura
  poligono(g, [T(N, f1, 10), T(W, f1, 8), T(C, f2, 8.4), T(C, f2, -8), T(W, f1, -8), T(N, f1, -10.4)], DAR.malla);
  // el costado de atrás, en sombra
  poligono(g, [T(N, f1, -6), T(W, f1, -5), T(C, f2, -5.2), T(C, f2, -8), T(W, f1, -8), T(N, f1, -10.4)], DAR.mallaS);
  // la sobrevesta: un panel oscuro desde los hombros hasta la cadera, más ancho por delante
  poligono(g, [T(N, f1, 7), T(W, f1, 6.4), T(C, f2, 6.8), T(C, f2, -4.6), T(W, f1, -4.4), T(N, f1, -5)], DAR.sobre);
  poligono(g, [T(N, f1, -2), T(W, f1, -2), T(C, f2, -2.2), T(C, f2, -4.6), T(W, f1, -4.4), T(N, f1, -5)], DAR.sobreS);
  linea(g, ...T(N, f1, 6.6), ...T(C, f2, 6.4), DAR.sobreL, 1);
  // la cornamenta, en el pecho (la plantilla, recta: no se gira con el tronco, solo se coloca)
  const pecho = sum(lerp(N, W, 0.7), por(f1, 1));
  ASTAS.forEach((f, y) => [...f].forEach((ch, x) => { if (ch !== ".") px(g, [pecho[0] - 5 + x, pecho[1] - 4 + y], ch === "E" ? DAR.sobreS : DAR.emblema); }));
  // el tahalí: del hombro de atrás a la cadera de delante, cruzando el pecho
  linea(g, ...T(N, f1, -7), ...T(C, f2, 6), DAR.cuero, 2);
  linea(g, ...T(N, f1, -7.4), ...T(C, f2, 5.6), DAR.cueroL, 1);
  // el cinturón ancho, con la hebilla y la bolsa
  linea(g, ...T(C, f2, 8), ...T(C, f2, -7.6), DAR.cuero, 3);
  linea(g, ...sum(T(C, f2, 8), [0, -1]), ...sum(T(C, f2, -7.6), [0, -1]), DAR.cueroL, 1);
  px(g, T(C, f2, 1.6), DAR.hebilla, 2, 2);
  poligono(g, [T(sum(C, [0, 1]), f2, -3), T(sum(C, [0, 1]), f2, -6), T(sum(C, [0, 6]), f2, -6), T(sum(C, [0, 6]), f2, -3)], DAR.cueroS);
}
/* El faldón de la sobrevesta: cae de la cadera hasta las rodillas, por delante de los muslos, con el bajo desflecado
   (como en sus referencias). vuelo: la inercia */
export function faldonDarian(g: CanvasRenderingContext2D, W: V, C: V, largo = 22, vuelo: V = [0, 0]): void {
  const d2 = uni(res(C, W)), f2: V = [d2[1], -d2[0]];
  const T = (k: number, f: number, v = 0): V => sum(sum(sum(C, por(d2, largo * k)), por(f2, f)), por(vuelo, v * k));
  const flecos: V[] = [];
  for (let i = 0; i <= 8; i++) { const f = 6.8 - i * 1.4; flecos.push(T(i % 2 ? 0.92 : 1, f, 1)); }
  poligono(g, [T(0, 7), ...flecos, T(0, -4.8)], DAR.sobre);
  poligono(g, [T(0, -2), T(0.95, -2.2, 1), T(1, -4.4, 1), T(0, -4.8)], DAR.sobreS);
  linea(g, ...T(0.05, 6.6), ...T(0.9, 6.2, 1), DAR.sobreL, 1);
  for (const f of [3, -0.5]) linea(g, ...T(0.15, f), ...T(0.85, f - 0.4, 1), DAR.sobreS, 1);
}
/* La capa: cuelga de los hombros por la espalda hasta las corvas, oscura, abierta por delante. Va por detrás del cuerpo */
export function capaDarian(g: CanvasRenderingContext2D, N: V, C: V, vuelo: V = [0, 0]): void {
  const ax = uni(res(C, N)), bk: V = [-ax[1], ax[0]], L = Math.hypot(C[0] - N[0], C[1] - N[1]);
  const P = (b: number, a: number, v = 0): V => sum(sum(sum(N, por(bk, b)), por(ax, a)), por(vuelo, v));
  const borde = curvaSuave([P(-11, -1), P(12, -1.5), P(13.5, L * 0.6, 0.15), P(14.5, L * 1.3, 0.6), P(15.5, L * 1.75, 1), P(8, L * 1.85, 1), P(0, L * 1.8, 0.85), P(-8, L * 1.7, 0.7), P(-12, L * 1.1, 0.3)], 4);
  poligono(g, borde, DAR.capa);
  poligono(g, curvaSuave([P(4, L * 0.4, 0.1), P(13.5, L * 0.6, 0.15), P(14.5, L * 1.3, 0.6), P(15.5, L * 1.75, 1), P(8, L * 1.85, 1), P(6, L * 1.2, 0.5)], 3), DAR.capaS);
  linea(g, ...P(9, L * 0.3, 0.1), ...P(12, L * 1.6, 0.85), DAR.capaL, 1);
  // el bajo raído
  for (let i = 0; i < 5; i++) { const p = lerp(P(15.5, L * 1.75, 1), P(-8, L * 1.7, 0.7), i / 5); px(g, sum(p, [0, 1]), DAR.capa, 1, 2); }
}

/* ---------- El brazo de carne y el muñón ----------
   El brazo que le queda (el cercano) es de carne viva: músculo rojo al descubierto, con su luz y su sombra, venas oscuras
   que lo recorren y se meten en la empuñadura de Desgarro, y tendones claros en la muñeca. late: el latido (0-1), las
   venas se hinchan. */
export type ManoDarian = "agarre" | "abierta" | "puno";
export function brazoCarne(g: CanvasRenderingContext2D, h: V, c: V, m: V, tipo: ManoDarian = "agarre", late = 0): void {
  // un filo oscuro alrededor del brazo: cruzando el pecho, sin él se confundía con el muñón y parecía una bufanda roja
  miembro(g, h, c, 5.6, 5, "#3a0a10", "#3a0a10", null);
  miembro(g, c, m, 5, 4.3, "#3a0a10", "#3a0a10", null);
  miembro(g, h, c, 4.6, 4, DAR.carne, DAR.carneS, DAR.carneL, 1.2);
  miembro(g, c, m, 4, 3.3, DAR.carne, DAR.carneS, DAR.carneL, 0.8);
  // las fibras del músculo, en la luz
  for (const [a, b] of [[0.2, 0.7], [0.35, 0.85]] as V[]) linea(g, ...lerp(h, c, a), ...lerp(h, c, b), DAR.carneL, 1);
  // las venas: dos que bajan por el brazo hasta la mano (se hinchan con el latido)
  const v = (k: number, o: number): V => { const p = k < 0.5 ? lerp(h, c, k * 2) : lerp(c, m, (k - 0.5) * 2); const d = uni(res(m, h)); return sum(p, por([-d[1], d[0]], o)); };
  for (const o of [-1.6, 1.2]) for (let i = 0; i < 6; i++) linea(g, ...v(i / 6, o + Math.sin(i * 1.7) * 0.6), ...v((i + 1) / 6, o + Math.sin((i + 1) * 1.7) * 0.6), DAR.vena, late > 0.5 ? 2 : 1);
  // los tendones de la muñeca y el codo, claros, al descubierto
  const mu = lerp(c, m, 0.82), dd = uni(res(m, c)), nn: V = [-dd[1], dd[0]];
  linea(g, ...sum(mu, por(nn, -1.6)), ...sum(m, por(nn, -1)), DAR.tendon, 1);
  linea(g, ...sum(lerp(h, c, 0.8), por(nn, 1.2)), ...sum(lerp(c, m, 0.25), por(nn, 1.4)), DAR.tendon, 1);
  // bultos de carne que palpitan: la carne no es lisa
  for (const [k, o] of [[0.55, -2.2], [1.35, 2], [1.6, -1.8]] as V[]) {
    const p = k < 1 ? lerp(h, c, k) : lerp(c, m, k - 1);
    disco(g, ...sum(p, por(nn, o)), 1 + late * 0.5, DAR.carneS);
    px(g, sum(p, por(nn, o - 0.4)), DAR.carneL);
  }
  // la hombrera de malla
  disco(g, h[0], h[1], 5.2, DAR.malla);
  for (const [x, y] of [[-2, -2], [1, -3], [3, 0], [-3, 1], [0, 1]] as V[]) px(g, sum(h, [x, y]), DAR.mallaS);
  manoCarne(g, m, dd, tipo);
}
/* Las venas del brazo que se meten en la empuñadura de Desgarro y suben hasta la guarda: la espada y él están unidos.
   m: la mano; ang: hacia dónde va la hoja (radianes) */
export function venasEmpunadura(g: CanvasRenderingContext2D, m: V, ang: number, late = 0): void {
  const d: V = [Math.cos(ang), Math.sin(ang)], n: V = [d[1], -d[0]];
  const E = (a: number, b: number): V => sum(sum(m, por(d, a)), por(n, b));
  linea(g, ...E(0, -1.4), ...E(2.6, -1), DAR.vena, late > 0.5 ? 2 : 1);
  linea(g, ...E(1, 1.2), ...E(3, 0.6), DAR.vena, 1);
  linea(g, ...E(-2, 1.8), ...E(-5, 1), DAR.vena, 1);
}
export function manoCarne(g: CanvasRenderingContext2D, m: V, dir: V, tipo: ManoDarian): void {
  const n: V = [-dir[1], dir[0]];
  if (tipo === "abierta") {
    for (const k of [-2, 0, 2]) linea(g, ...sum(m, por(n, k * 0.8)), ...sum(sum(m, por(dir, 4)), por(n, k)), DAR.carne, 2);
    disco(g, m[0], m[1], 2.4, DAR.carne);
  } else {
    disco(g, m[0], m[1], 2.8, DAR.carneS);
    disco(g, m[0] - 0.4, m[1] - 0.4, 2.1, DAR.carne);
    linea(g, ...sum(m, por(n, -1.6)), ...sum(m, por(n, 1.6)), DAR.vena, 1);
  }
}
/* El muñón del brazo que perdió contra Harrow: carne del dominio que sale del hombro de malla; con largo > 0 se estira
   como un tentáculo hacia la punta p (la recuperación, los agarres). ondula: fase de la ondulación */
export function munon(g: CanvasRenderingContext2D, hombro: V, p: V, largo: number, ondula = 0): void {
  // la carne del dominio se extiende por el hombro y el pecho, asimilándolo (la malla rota alrededor)
  poligono(g, curvaSuave([sum(hombro, [-5, -3]), sum(hombro, [2, -4.5]), sum(hombro, [5, -1]), sum(hombro, [4, 5]), sum(hombro, [-2, 6]), sum(hombro, [-6, 2])], 3), DAR.carneS);
  // más oscura que el brazo bueno: es carne del dominio, no la suya
  poligono(g, curvaSuave([sum(hombro, [-3.6, -2]), sum(hombro, [1.6, -3.4]), sum(hombro, [3.8, -0.4]), sum(hombro, [2.6, 3.8]), sum(hombro, [-1.6, 4.4]), sum(hombro, [-4.4, 1.4])], 3), "#8e2430");
  for (const [a, b] of [[[-3, -1], [1, 3]], [[0, -3], [3, 2]]] as [V, V][]) linea(g, ...sum(hombro, a), ...sum(hombro, b), DAR.vena, 1);
  px(g, sum(hombro, [1, -2]), DAR.carneL);
  // los tentáculos: dos o tres cortos que se retuercen; con largo, el principal se estira hacia p y acaba en punta
  const d = uni(res(p, hombro)), n: V = [-d[1], d[0]];
  const tentaculo = (dir: V, l: number, r0: number, fase: number) => {
    const nn: V = [-dir[1], dir[0]], pts: V[] = [];
    for (let i = 0; i <= 6; i++) { const k = i / 6; pts.push(sum(sum(hombro, por(dir, 2 + l * k)), por(nn, Math.sin(k * 5 + ondula + fase) * 1.6 * k))); }
    for (let i = 0; i + 1 < pts.length; i++) { const ra = r0 * (1 - i / 7), rb = r0 * (1 - (i + 1) / 7); miembro(g, pts[i], pts[i + 1], Math.max(0.6, ra), Math.max(0.5, rb), "#8e2430", DAR.carneS, DAR.carne); }
    px(g, pts[6], DAR.carneS);
  };
  const rot = (v: V, a: number): V => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
  tentaculo(rot(d, 0.7), 4, 1.4, 1.3);
  tentaculo(rot(d, -0.6), 3.4, 1.2, 2.6);
  tentaculo(d, Math.max(5, largo), largo > 6 ? 2.6 : 2, 0);
  void n;
}

/* ---------- Piernas ----------
   Malla en los muslos (el faldón de la sobrevesta los tapa por delante) y botas de cuero hasta la rodilla */
export function piernaDarian(g: CanvasRenderingContext2D, cad: V, rod: V, tob: V, punta: V, cerca: boolean): void {
  const base = cerca ? DAR.malla : DAR.mallaS, sombra = cerca ? DAR.mallaS : "#2c2f35";
  miembro(g, cad, rod, 5, 4.2, base, sombra, cerca ? DAR.mallaL : null);
  miembro(g, rod, tob, 4.2, 3.6, cerca ? DAR.bota : "#1e1a17", "#16130f", cerca ? DAR.botaL : null);
  if (cerca) for (let k = 0.2; k < 0.9; k += 0.25) px(g, lerp(cad, rod, k), DAR.mallaS);
  const dp = uni(res(punta, tob)), np: V = [-dp[1], dp[0]];
  poligono(g, [sum(tob, por(np, -3)), sum(tob, por(dp, -2)), sum(punta, por(np, -1.4)), sum(punta, por(dp, 1.2)), sum(punta, por(np, 1.8)), sum(tob, por(np, 3))], cerca ? DAR.bota : "#1e1a17");
  if (cerca) linea(g, ...sum(tob, por(np, -1.4)), ...sum(punta, por(np, -0.6)), DAR.botaL, 1);
}

/* ---------- Desgarro ----------
   El mandoble tallado de una costilla gigante, vivo. m: la mano; ang: hacia dónde va la hoja (radianes). La empuñadura,
   envuelta en tendones; la guarda, dos espolones de hueso; la hoja ancha y algo curva, de hueso marfil, con las venas
   rojas que vienen de la mano y suben por ella, el ojo cerca de la guarda (que se abre y se cierra) y los dientes que le
   crecen en el filo (dientes, 0 a 4). late: el latido (0-1): la hoja se hincha un píxel y las venas engordan. largo:
   desde la guarda a la punta. Devuelve la punta y el centro del filo, para los efectos. */
export interface OpcionesDesgarro { dientes?: number; ojo?: number; late?: number; largo?: number; rojo?: number }
export function desgarro(g: CanvasRenderingContext2D, m: V, ang: number, o: OpcionesDesgarro = {}): { punta: V; filo: V } {
  // n apunta al lomo: el filo (n negativo) va por delante en el tajo, que gira en el sentido de las agujas del reloj
  const d: V = [Math.cos(ang), Math.sin(ang)], n: V = [d[1], -d[0]];
  const E = (a: number, b: number): V => sum(sum(m, por(d, a)), por(n, b));
  const largo = o.largo ?? 38, late = o.late ?? 0, hin = late * 0.8;
  // la empuñadura (por detrás de la mano) y el pomo de hueso
  linea(g, ...E(-7, 0), ...E(2, 0), DAR.huesoS, 3);
  for (let a = -6; a < 2; a += 2) linea(g, ...E(a, -1.4), ...E(a + 1, 1.4), DAR.tendon, 1);
  disco(g, ...E(-8, 0), 1.8, DAR.hueso);
  // la guarda: dos espolones de hueso curvados hacia la hoja
  poligono(g, [E(2.4, -1.4), E(3.4, -6), E(5, -7.2), E(4.4, -4), E(4, -1.4)], DAR.huesoS);
  poligono(g, [E(2.4, 1.4), E(3.4, 5), E(4.6, 6), E(4.2, 3.6), E(4, 1.4)], DAR.huesoS);
  // la hoja: ancha en la base y curva hacia el lomo, con el filo (lado n negativo) dentado
  // ancha como una costilla (más fina parecía una lanza roja): el lomo curvo y el filo que se estrecha hacia la punta
  const lomo = (k: number) => 5 + hin + Math.sin(k * Math.PI) * 1.2;          // el lado n positivo, el lomo
  const filo = (k: number) => -(5.2 + hin) * (1 - k * 0.8);                  // el lado n negativo, el filo
  const lado1: V[] = [], lado2: V[] = [];
  for (let i = 0; i <= 10; i++) { const k = i / 10, a = 4.4 + (largo - 4.4) * k; lado1.push(E(a, lomo(k) * (1 - k * 0.9))); lado2.push(E(a, filo(k))); }
  const rojo = o.rojo ?? 0;
  poligono(g, [...lado1, E(largo + 2, -0.4), ...lado2.reverse()], rojo > 0.5 ? "#e8823c" : DAR.hueso);
  // la sombra del lomo y la luz del filo
  poligono(g, [...lado1.slice(0, 9), E(largo * 0.8, 1), E(4.4, 1.2)], rojo > 0.5 ? "#b8501c" : DAR.huesoS);
  linea(g, ...E(5, filo(0.02) + 0.8), ...E(largo - 4, filo(0.85) + 0.5), rojo > 0.5 ? "#ffd27a" : DAR.huesoL, 1);
  // las venas rojas que suben desde la empuñadura por la hoja, ramificándose
  const vena = (pts: V[]) => { for (let i = 0; i + 1 < pts.length; i++) linea(g, ...pts[i], ...pts[i + 1], DAR.venaD, late > 0.5 ? 2 : 1); };
  // pocas venas, para que domine el hueso: una que sube desde la empuñadura y se ramifica junto al ojo
  vena([E(1, 0.6), E(6, 1.6), E(12, 2), E(19, 2.6), E(26, 2)]);
  vena([E(12, 2), E(15, 3.6)]);
  linea(g, ...E(5, 3.2), ...E(largo * 0.7, 3.4), DAR.huesoL, 1);
  // el ojo, cerca de la guarda: abierto (o 1) o entornado; mira hacia el rival
  const ojo = o.ojo ?? 1, cOjo = E(9, -0.6);
  if (ojo > 0.15) {
    poligono(g, [sum(cOjo, por(d, -2.6)), sum(cOjo, por(n, 1.4 * ojo)), sum(cOjo, por(d, 2.6)), sum(cOjo, por(n, -1.4 * ojo))], DAR.diente);
    disco(g, cOjo[0] + d[0] * 0.6, cOjo[1] + d[1] * 0.6, 1.1 * Math.max(0.6, ojo), DAR.iris);
    px(g, sum(cOjo, por(d, 0.6)), DAR.pupila);
  } else linea(g, ...sum(cOjo, por(d, -2.4)), ...sum(cOjo, por(d, 2.4)), DAR.venaDS, 1);
  // los dientes que le crecen en el filo, de la guarda hacia la punta (hasta cuatro)
  const nd = Math.max(0, Math.min(4, Math.round(o.dientes ?? 0)));
  for (let i = 0; i < nd; i++) {
    const k = 0.18 + i * 0.17, a = 4.4 + (largo - 4.4) * k, b = filo(k);
    poligono(g, [E(a - 1.2, b), E(a + 1.2, b), E(a + 0.2, b - 2.6)], DAR.diente);
    px(g, E(a + 0.6, b - 0.4), DAR.huesoS);
  }
  return { punta: E(largo + 2, -0.4), filo: E(largo * 0.6, filo(0.6)) };
}
export { gr as grados };
