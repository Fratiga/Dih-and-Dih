/* Brawl: las piezas de dibujo de Darian Veyr (docs/brawl/darian-kit.md y docs/brawl/darian-animacion.md). Son suyas:
   el yelmo redondo con la banda y las espirales, la máscara de metal en punta con los agujeros, los ojos cansados en la
   sombra entre los dos, el pelo pálido y desgreñado hasta los hombros, el almófar alrededor del cuello, la cota de malla
   que le queda grande, la sobrevesta oscura con la cornamenta blanca, el manto azul oscuro, el brazo que le queda (de
   carne viva, con la carne metida en la empuñadura), el muñón de carne del dominio donde estaba el otro, y Desgarro, el
   mandoble de costilla viva con dientes, venas y un ojo. Su aspecto sale de su retrato de la selección
   (assets/rosterimagenes/Darian.png) y de las referencias del usuario. La técnica (puntos en píxeles del lienzo, mirando a
   la derecha; contorno al final) es la común de Brawl. De tres cuartos de frente, como el resto del elenco; la cabeza, una
   plantilla dibujada a mano píxel a píxel, como la de Ryn.

   Cuerpo (25-dic-2026, el usuario: «se ve muy ancho de cuerpo, como si fuese muy musculoso»): es grande por estatura y
   por la armadura, no por músculo. Está mal alimentado: hombros huesudos, cintura estrecha, piernas y brazo delgados, y
   la malla le cuelga. */
import { disco, linea, poligono, rect } from "./pixel.ts";
import { miembro } from "../cuerpo/dibujo.ts";
import { curvaSuave, lerp, por, res, sum, uni } from "./torvrena-fuerte.ts";
import type { V } from "./torvrena-fuerte.ts";

/* ---------- Paleta ----------
   Valores separados: el acero claro del yelmo y la máscara (más oscura), la malla plateada (con sus anillos), la
   sobrevesta casi negra con un verde frío, la cornamenta blanca, el manto azul oscuro, el cuero marrón, el pelo pálido
   amarillento (no blanco, para no confundirse con el emblema ni con el hueso) y la carne roja, con venas casi negras.
   Desgarro, hueso marfil con venas rojas y un contorno propio para leerse delante del cuerpo. */
export const DAR = {
  acero: "#7d8794", aceroS: "#4b525d", aceroL: "#b4bdc8", grabado: "#363c45",
  banda: "#8e98a4", bandaS: "#5a626e",
  mascara: "#6e7783", mascaraS: "#4a515c", mascaraL: "#98a1ac", agujero: "#141619",
  hueco: "#1d1719", ojo: "#e6eef2", iris: "#5aa8d8",
  pelo: "#ddd5bc", peloS: "#a69c82", peloL: "#f4eedc",
  malla: "#8a909a", mallaS: "#585e68", mallaL: "#b6bcc4",
  sobre: "#26302b", sobreS: "#171d1a", sobreL: "#3b4a42", emblema: "#ddd6c2", emblemaS: "#a8a08a",
  capa: "#2b3646", capaS: "#1a212c", capaL: "#405068",
  cuero: "#5e4128", cueroS: "#3d2918", cueroL: "#8a6240", hebilla: "#a8a090",
  carne: "#a42c36", carneS: "#6a1620", carneL: "#d4545c", vena: "#3e0810", tendon: "#ecc0b0", borde: "#2e070c",
  bota: "#3a2e26", botaS: "#241c17", botaL: "#5a4a3e",
  hueso: "#dccca8", huesoS: "#a8946c", huesoL: "#f6ecd6", huesoO: "#2a1a12", poro: "#8c7650", diente: "#f6f1e4",
  venaD: "#9a1c28", venaDS: "#5e0e16", ojoD: "#e8c040", pupila: "#141014", parpado: "#4a1018",
};

const gr = (x: number) => (x * Math.PI) / 180;
const px = (g: CanvasRenderingContext2D, p: V, c: string, w = 1, h = 1) => rect(g, Math.round(p[0]), Math.round(p[1]), w, h, c);

/* ---------- La cabeza ----------
   Plantilla de tres cuartos mirando a la derecha, dibujada a mano a partir de su retrato: diecisiete columnas (x -8 a 8
   desde el centro) y diecisiete filas (y -9 a 7). El yelmo redondo con el refuerzo del centro y una espiral grabada a cada
   lado; la banda ancha de la frente; debajo, en la sombra, los dos ojos claros y cansados; la máscara en punta, partida
   por la arista del centro, con los agujeros a los dos lados y un arañazo; el pelo pálido sale por los dos lados y baja
   desgreñado; debajo de la máscara, la tela oscura. Letras: a acero, s acero en sombra, l acero en luz, g grabado, r
   refuerzo, b banda, B banda en sombra, k hueco oscuro, e blanco del ojo, i iris, m máscara, M máscara en sombra, x
   arañazo, n arista de la máscara, o agujero, h pelo, j pelo en sombra. */
const CABEZA_BASE = [
  "......ssall......",
  "....ssaaarlll....",
  "...saggaarlggl...",
  "..ssgagaarlagl...",
  "..ssggaaarlggl...",
  ".sssaaaaaraaall..",
  "Bbbbbbbbbrbbbbbb.",
  "BBBBBBBBBsBBBBBB.",
  "hhkeikkkkkeikkhh.",
  "hjkmmmmmmnmmmmkh.",
  "hjjmommxmnmmomhh.",
  "hjjMmmomxnmmmMhh.",
  ".hjjMommmnmomhh..",
  "..hjjMmmmnmmMh...",
  "..hjjkMmmnmMk....",
  "...hjkkkMnMkk....",
  "........kMk......",
];
export interface CaraDarian { ojos?: "abiertos" | "entornados" | "brillo"; }
/* piv: centro de la cabeza (la primera fila de la máscara, bajo los ojos); inc: inclinación (radianes); solo sube o baja la plantilla
   un píxel (girar los rasgos a tan pocos píxeles deforma la cara: lo que le pasó a Ryn) */
export function cabezaDarian(g: CanvasRenderingContext2D, piv: V, inc: number, cara: CaraDarian = {}): { ojo: V } {
  const filas = CABEZA_BASE.map((f) => f.split(""));
  const pon = (x: number, y: number, c: string) => { const f = filas[y + 9]; if (f && x + 8 >= 0 && x + 8 < f.length) f[x + 8] = c; };
  // entornados: el párpado baja y solo queda el iris
  if (cara.ojos === "entornados") { pon(-5, -1, "k"); pon(2, -1, "k"); }
  const COLOR: Record<string, string> = {
    a: DAR.acero, s: DAR.aceroS, l: DAR.aceroL, g: DAR.grabado, r: DAR.aceroL, b: DAR.banda, B: DAR.bandaS,
    k: DAR.hueco, e: cara.ojos === "brillo" ? "#ffffff" : DAR.ojo, i: cara.ojos === "brillo" ? "#bfe8ff" : DAR.iris,
    m: DAR.mascara, M: DAR.mascaraS, x: DAR.mascaraL, n: DAR.mascaraS, o: DAR.agujero, h: DAR.pelo, j: DAR.peloS,
  };
  const x0 = Math.round(piv[0]) - 8, y0 = Math.round(piv[1]) - 9 + Math.max(-1, Math.min(1, Math.round(inc * 4)));
  filas.forEach((f, y) => f.forEach((ch, x) => { if (ch !== ".") rect(g, x0 + x, y0 + y, 1, 1, COLOR[ch]); }));
  return { ojo: [x0 + 11, y0 + 8] };
}
/* El pelo de detrás: sale de debajo de la banda por la nuca y cae desgreñado hasta los hombros, en mechones que acaban en
   punta (va por detrás de la cabeza y por encima del almófar). cab: centro de la cabeza; vuelo: la inercia */
export function peloDarian(g: CanvasRenderingContext2D, cab: V, largo = 12, vuelo: V = [0, 0]): void {
  const b = [Math.round(cab[0]), Math.round(cab[1])] as V;
  // mechones del lado de atrás: [x de arriba, ancho, largo relativo, color]
  for (const [x, w, l, c] of [[-8.5, 3, 1, DAR.peloS], [-6, 3, 0.8, DAR.pelo], [-10, 2, 0.65, DAR.peloS]] as [number, number, number, string][]) {
    const a = sum(b, [x, -2]), p = sum(sum(b, [x - 1.5, -2 + largo * l]), por(vuelo, l));
    poligono(g, [sum(a, [0, 0]), sum(a, [w, 0]), sum(p, [w * 0.6, -2]), p, sum(p, [-0.4, -3])], c);
  }
  linea(g, ...sum(b, [-6, 0]), ...sum(sum(b, [-7, largo * 0.7]), por(vuelo, 0.7)), DAR.peloL, 1);
  // un mechón del otro lado asoma por debajo de la máscara
  poligono(g, [sum(b, [5, 1]), sum(b, [8, 1]), sum(sum(b, [8, 8]), por(vuelo, 0.6)), sum(sum(b, [6.5, 10]), por(vuelo, 0.7)), sum(b, [5, 6])], DAR.peloS);
}
/* El almófar: la capucha de malla que rodea el cuello como un tubo grueso, desde debajo de la máscara hasta los hombros,
   con los anillos en hileras verticales (como en su retrato) */
export function almofar(g: CanvasRenderingContext2D, N: V, cab: V): void {
  const top = cab[1] + 5, cx = cab[0] - 0.5;
  poligono(g, curvaSuave([[cx - 6.5, top], [cx + 6, top], [cx + 6.5, N[1] - 1], [N[0] + 9, N[1] + 3], [N[0] + 4, N[1] + 5], [N[0] - 5, N[1] + 5], [N[0] - 9.5, N[1] + 3], [cx - 7, N[1] - 1]], 3), DAR.malla);
  // las hileras de anillos y la sombra del lado de atrás
  for (let x = -6; x <= 5; x += 2) for (let y = top + 1; y < N[1] + 4; y += 1) if ((y + x) % 2 === 0) px(g, [cx + x, y], DAR.mallaS);
  poligono(g, [[cx - 6.5, top], [cx - 4.5, top], [cx - 5, N[1] + 4], [N[0] - 9, N[1] + 3], [cx - 7, N[1] - 1]], DAR.mallaS);
  linea(g, cx + 3, top + 1, cx + 3.5, N[1] + 1, DAR.mallaL, 1);
  linea(g, cx - 6, top, cx + 5.5, top, DAR.mallaL, 1);
}

/* ---------- Torso: de tres cuartos de frente, enjuto ----------
   La cota de malla le queda grande: los hombros huesudos y la cintura estrecha por dentro, con pliegues que cuelgan; la
   sobrevesta por delante con la cornamenta blanca, el tahalí cruzado y el cinturón. f: hacia delante, perpendicular al
   tronco. */
const ASTAS = [
  // la cornamenta blanca sobre el cráneo de ciervo: once por nueve, centrada en el pecho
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
  // la malla: hombros caídos, se estrecha en la cintura y se abomba un poco donde cuelga
  poligono(g, [T(N, f1, 7.4), T(lerp(N, W, 0.5), f1, 6.4), T(W, f1, 5.6), T(C, f2, 6.2), T(C, f2, -6.2), T(W, f1, -5.8), T(lerp(N, W, 0.5), f1, -6.8), T(N, f1, -8)], DAR.malla);
  // el costado de atrás, en sombra
  poligono(g, [T(N, f1, -5), T(W, f1, -3.6), T(C, f2, -4), T(C, f2, -6.2), T(W, f1, -5.8), T(N, f1, -8)], DAR.mallaS);
  // los anillos: puntos alternos
  for (let k = 0.1; k < 1; k += 0.14) for (let o = -7; o <= 6; o += 2) { const p = sum(lerp(N, C, k), por(f1, o + (Math.round(k * 7) % 2))); px(g, p, DAR.mallaS); }
  // la sobrevesta: un panel oscuro, suelto, más ancho por delante
  poligono(g, [T(N, f1, 5.4), T(W, f1, 4.6), T(C, f2, 5.2), T(C, f2, -3.8), T(W, f1, -3.4), T(N, f1, -4)], DAR.sobre);
  poligono(g, [T(N, f1, -1.6), T(W, f1, -1.4), T(C, f2, -1.6), T(C, f2, -3.8), T(W, f1, -3.4), T(N, f1, -4)], DAR.sobreS);
  linea(g, ...T(N, f1, 5), ...T(C, f2, 4.8), DAR.sobreL, 1);
  // un pliegue que cuelga: la tela le sobra
  linea(g, ...T(lerp(N, W, 0.9), f1, 3.6), ...T(lerp(W, C, 0.7), f2, 1.2), DAR.sobreS, 1);
  // la cornamenta, en el pecho (la plantilla, recta: no se gira con el tronco, solo se coloca)
  const pecho = sum(lerp(N, W, 0.8), por(f1, 0.6));
  ASTAS.forEach((f, y) => [...f].forEach((ch, x) => { if (ch !== ".") px(g, [pecho[0] - 5 + x, pecho[1] - 4 + y], ch === "E" ? DAR.sobreS : DAR.emblema); }));
  // el tahalí: del hombro de atrás a la cadera de delante
  linea(g, ...T(N, f1, -6), ...T(C, f2, 5), DAR.cuero, 2);
  linea(g, ...T(N, f1, -6.4), ...T(C, f2, 4.6), DAR.cueroL, 1);
  // el cinturón, ceñido por encima de la malla que sobra, con la hebilla y la bolsa
  linea(g, ...T(C, f2, 6.2), ...T(C, f2, -6.2), DAR.cuero, 2);
  linea(g, ...sum(T(C, f2, 6.2), [0, -1]), ...sum(T(C, f2, -6.2), [0, -1]), DAR.cueroL, 1);
  px(g, T(C, f2, 1.4), DAR.hebilla, 2, 2);
  poligono(g, [T(sum(C, [0, 1]), f2, -2.4), T(sum(C, [0, 1]), f2, -5), T(sum(C, [0, 5]), f2, -5), T(sum(C, [0, 5]), f2, -2.4)], DAR.cueroS);
}
/* El manto: azul oscuro, sobre los hombros (como en sus referencias), por debajo del almófar. Le cae suelto por los dos
   lados; detrás sigue en la capa */
export function mantoDarian(g: CanvasRenderingContext2D, N: V, W: V): void {
  const d1 = uni(res(W, N)), f1: V = [d1[1], -d1[0]];
  const T = (a: number, f: number): V => sum(sum(N, por(d1, a)), por(f1, f));
  poligono(g, curvaSuave([T(-1, -9), T(-1.4, 8), T(3, 9.4), T(5.2, 7), T(4, 3), T(5, 0), T(4.2, -3), T(5.6, -7), T(3.4, -10)], 3), DAR.capa);
  poligono(g, curvaSuave([T(-1, -9), T(-1, -3), T(4.2, -3), T(5.6, -7), T(3.4, -10)], 3), DAR.capaS);
  linea(g, ...T(0, 2), ...T(0, 7.6), DAR.capaL, 1);
}
/* El faldón: la malla que sobra cuelga por debajo del cinturón hasta medio muslo, y por delante cae la sobrevesta hasta
   las rodillas, con el bajo desflecado. vuelo: la inercia */
export function faldonDarian(g: CanvasRenderingContext2D, W: V, C: V, largo = 22, vuelo: V = [0, 0]): void {
  const d2 = uni(res(C, W)), f2: V = [d2[1], -d2[0]];
  const T = (k: number, f: number, v = 0): V => sum(sum(sum(C, por(d2, largo * k)), por(f2, f)), por(vuelo, v * k));
  // la falda de malla, más ancha que la sobrevesta, con el borde dentado
  const dientes: V[] = [];
  for (let i = 0; i <= 7; i++) dientes.push(T(i % 2 ? 0.62 : 0.68, 7.4 - i * 2.1, 0.8));
  poligono(g, [T(0, 6.4), ...dientes, T(0, -6.4)], DAR.malla);
  for (let k = 0.1; k < 0.6; k += 0.16) for (let f = -6; f <= 6; f += 2) px(g, T(k, f + (Math.round(k * 6) % 2)), DAR.mallaS);
  const flecos: V[] = [];
  for (let i = 0; i <= 6; i++) flecos.push(T(i % 2 ? 0.9 : 1, 5.2 - i * 1.5, 1));
  poligono(g, [T(0, 5.2), ...flecos, T(0, -3.8)], DAR.sobre);
  poligono(g, [T(0, -1.6), T(0.95, -1.8, 1), T(1, -3.8, 1), T(0, -3.8)], DAR.sobreS);
  linea(g, ...T(0.05, 4.8), ...T(0.9, 4.6, 1), DAR.sobreL, 1);
  linea(g, ...T(0.15, 1.6), ...T(0.85, 1.2, 1), DAR.sobreS, 1);
}

/* La capa: el manto sigue por la espalda hasta las corvas, oscuro y raído. Va por detrás del cuerpo */
export function capaDarian(g: CanvasRenderingContext2D, N: V, C: V, vuelo: V = [0, 0]): void {
  const ax = uni(res(C, N)), bk: V = [-ax[1], ax[0]], L = Math.hypot(C[0] - N[0], C[1] - N[1]);
  // más estrecha que antes: el cuerpo es enjuto (la capa le cuelga de unos hombros huesudos)
  const P = (b: number, a: number, v = 0): V => sum(sum(sum(N, por(bk, b * 0.78)), por(ax, a)), por(vuelo, v));
  const borde = curvaSuave([P(-11, -1), P(12, -1.5), P(13.5, L * 0.6, 0.15), P(14.5, L * 1.3, 0.6), P(15.5, L * 1.75, 1), P(8, L * 1.85, 1), P(0, L * 1.8, 0.85), P(-8, L * 1.7, 0.7), P(-12, L * 1.1, 0.3)], 4);
  poligono(g, borde, DAR.capa);
  poligono(g, curvaSuave([P(4, L * 0.4, 0.1), P(13.5, L * 0.6, 0.15), P(14.5, L * 1.3, 0.6), P(15.5, L * 1.75, 1), P(8, L * 1.85, 1), P(6, L * 1.2, 0.5)], 3), DAR.capaS);
  linea(g, ...P(9, L * 0.3, 0.1), ...P(12, L * 1.6, 0.85), DAR.capaL, 1);
  // el bajo raído
  for (let i = 0; i < 5; i++) { const p = lerp(P(15.5, L * 1.75, 1), P(-8, L * 1.7, 0.7), i / 5); px(g, sum(p, [0, 1]), DAR.capa, 1, 2); }
}


/* ---------- El brazo de carne y el muñón ----------
   El brazo que le queda (el cercano) es carne viva, delgado y fibroso como el resto de él: músculo rojo al descubierto
   con las fibras marcadas, el hueso del codo asomando, tendones claros, una vena gruesa que lo recorre y late, y un filo
   oscuro alrededor para que no se confunda con la sobrevesta ni con el muñón. late: el latido (0-1). */
export type ManoDarian = "agarre" | "abierta" | "puno";
export function brazoCarne(g: CanvasRenderingContext2D, h: V, c: V, m: V, tipo: ManoDarian = "agarre", late = 0): void {
  const hin = late * 0.4;
  miembro(g, h, c, 4 + hin, 3.4 + hin, DAR.borde, DAR.borde, null);
  miembro(g, c, m, 3.5 + hin, 2.9 + hin, DAR.borde, DAR.borde, null);
  miembro(g, h, c, 3 + hin, 2.4 + hin, DAR.carne, DAR.carneS, DAR.carneL);
  miembro(g, c, m, 2.5 + hin, 1.9 + hin, DAR.carne, DAR.carneS, DAR.carneL);
  const seg = (a: V, b: V) => { const d = uni(res(b, a)); return { d, n: [-d[1], d[0]] as V }; };
  const s1 = seg(h, c), s2 = seg(c, m);
  // las fibras: una línea oscura por el medio de cada tramo y una clara en el borde de la luz
  linea(g, ...sum(lerp(h, c, 0.15), por(s1.n, 0.4)), ...sum(lerp(h, c, 0.85), por(s1.n, 0.2)), DAR.carneS, 1);
  linea(g, ...sum(lerp(c, m, 0.15), por(s2.n, 0.3)), ...sum(lerp(c, m, 0.8), por(s2.n, 0.2)), DAR.carneS, 1);
  linea(g, ...sum(lerp(h, c, 0.2), por(s1.n, -1.6)), ...sum(lerp(h, c, 0.8), por(s1.n, -1.4)), DAR.carneL, 1);
  // la vena gruesa: baja por el lado de dentro hasta la mano, se hincha con el latido
  const v = [sum(lerp(h, c, 0.1), por(s1.n, 1.6)), sum(lerp(h, c, 0.6), por(s1.n, 1.2)), sum(c, por(s2.n, 1.6)), sum(lerp(c, m, 0.5), por(s2.n, 1)), sum(m, por(s2.n, 0.6))];
  for (let i = 0; i + 1 < v.length; i++) linea(g, ...v[i], ...v[i + 1], DAR.vena, late > 0.5 ? 2 : 1);
  // el hueso del codo, que asoma, y el tendón de la muñeca
  px(g, sum(c, por(s1.n, -1.4)), DAR.hueso, 2, 1);
  px(g, sum(c, por(s1.n, -1.2)), DAR.huesoL);
  linea(g, ...sum(lerp(c, m, 0.6), por(s2.n, -1)), ...sum(lerp(c, m, 0.92), por(s2.n, -0.8)), DAR.tendon, 1);
  // el hombro sale de debajo del manto
  disco(g, h[0], h[1], 3.4, DAR.capa);
  px(g, sum(h, [-1, -2]), DAR.capaL, 2, 1);
  manoCarne(g, m, s2.d, tipo);
}
export function manoCarne(g: CanvasRenderingContext2D, m: V, dir: V, tipo: ManoDarian): void {
  const n: V = [-dir[1], dir[0]];
  if (tipo === "abierta") {
    for (const k of [-2, 0, 2]) linea(g, ...sum(m, por(n, k * 0.8)), ...sum(sum(m, por(dir, 4)), por(n, k)), DAR.carne, 1);
    disco(g, m[0], m[1], 2, DAR.carne);
  } else {
    // la mano huesuda cerrada: los nudillos claros
    disco(g, m[0], m[1], 2.6, DAR.borde);
    disco(g, m[0], m[1], 1.9, DAR.carne);
    px(g, sum(m, por(n, -1.2)), DAR.carneL);
    px(g, sum(sum(m, por(n, -0.2)), por(dir, 0.8)), DAR.carneL);
  }
}
/* La carne que le ha crecido sobre la empuñadura de Desgarro: la mano y la espada están unidas. Un bulto de carne cubre
   el puño y unos filamentos trepan por la base de la hoja, retorciéndose. m: la mano; ang: hacia dónde va la hoja
   (radianes); late: el latido */
export function venasEmpunadura(g: CanvasRenderingContext2D, m: V, ang: number, late = 0): void {
  const d: V = [Math.cos(ang), Math.sin(ang)], n: V = [d[1], -d[0]];
  const E = (a: number, b: number): V => sum(sum(m, por(d, a)), por(n, b));
  // el bulto sobre el puño y la guarda
  poligono(g, curvaSuave([E(-3, -2.6), E(1, -3.2), E(4.2, -2.4), E(5, 0), E(4.2, 2.4), E(1, 3), E(-3, 2.4)], 3), DAR.carneS);
  poligono(g, curvaSuave([E(-2, -1.8), E(1.4, -2.4), E(3.8, -1.4), E(4, 1), E(1.4, 2), E(-2, 1.6)], 3), DAR.carne);
  px(g, E(1, -1.6), DAR.carneL); px(g, E(3, -1), DAR.carneL);
  // los filamentos que trepan por la hoja (el de en medio sigue a la vena)
  const ond = late * 0.8;
  for (const [b0, b1, l] of [[-2.6, -3.4, 4], [0.4, 0.8 + ond, 6], [2.4, 3, 3]] as [number, number, number][]) {
    linea(g, ...E(4.4, b0), ...E(4.4 + l * 0.5, (b0 + b1) / 2 + 0.6), DAR.carneS, 1);
    linea(g, ...E(4.4 + l * 0.5, (b0 + b1) / 2 + 0.6), ...E(4.4 + l, b1), DAR.carneS, 1);
    px(g, E(4.4 + l, b1), DAR.carne);
  }
}

/* El muñón del brazo que perdió contra Harrow: carne del dominio, más oscura que la suya, que se come el hombro de
   delante y sale en tentáculos cortos; con largo, el principal se estira hacia p (la recuperación, los agarres) */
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
   Delgadas: la malla le cubre los muslos y las botas de cuero gastado le quedan holgadas */
export function piernaDarian(g: CanvasRenderingContext2D, cad: V, rod: V, tob: V, punta: V, cerca: boolean): void {
  const base = cerca ? DAR.malla : DAR.mallaS, sombra = cerca ? DAR.mallaS : "#3c4048";
  miembro(g, cad, rod, 3.6, 3, base, sombra, cerca ? DAR.mallaL : null);
  // la bota sube hasta la rodilla y se abre arriba
  miembro(g, rod, tob, 3.4, 2.6, cerca ? DAR.bota : DAR.botaS, DAR.botaS, cerca ? DAR.botaL : null);
  const dr = uni(res(tob, rod)), nr: V = [-dr[1], dr[0]], boca = sum(rod, por(dr, 1.2));
  linea(g, ...sum(boca, por(nr, -3.6)), ...sum(boca, por(nr, 3.6)), cerca ? DAR.botaL : DAR.bota, 1);
  if (cerca) for (let k = 0.2; k < 0.9; k += 0.3) px(g, lerp(cad, rod, k), DAR.mallaS);
  const dp = uni(res(punta, tob)), np: V = [-dp[1], dp[0]];
  poligono(g, [sum(tob, por(np, -2.6)), sum(tob, por(dp, -1.8)), sum(punta, por(np, -1.2)), sum(punta, por(dp, 1)), sum(punta, por(np, 1.6)), sum(tob, por(np, 2.6))], cerca ? DAR.bota : DAR.botaS);
  if (cerca) linea(g, ...sum(tob, por(np, -1.2)), ...sum(punta, por(np, -0.6)), DAR.botaL, 1);
}

/* ---------- Desgarro ----------
   El mandoble tallado de una costilla gigante, vivo (la imagen de la espada era solo una referencia: se toman libertades).
   m: la mano; ang: hacia dónde va la hoja (radianes). La hoja es una costilla: ancha, curvada hacia el lomo y afilándose
   hasta la punta, con un contorno oscuro propio para leerse delante del cuerpo; el surco del tuétano por el medio, con
   los poros; una vena roja que sube por el surco y se ramifica hacia el filo; el ojo cerca de la empuñadura (abierto,
   entornado o cerrado); y los dientes que le crecen en el filo (dientes, 0 a 4; donde aún no ha salido uno, la encía
   roja). late: el latido (0-1): la hoja se hincha y la vena engorda. Devuelve la punta y el centro del filo. */
export interface OpcionesDesgarro { dientes?: number; ojo?: number; late?: number; largo?: number; rojo?: number }
export function desgarro(g: CanvasRenderingContext2D, m: V, ang: number, o: OpcionesDesgarro = {}): { punta: V; filo: V } {
  // n apunta al lomo: el filo (n negativo) va por delante en el tajo, que gira en el sentido de las agujas del reloj
  const d: V = [Math.cos(ang), Math.sin(ang)], n: V = [d[1], -d[0]];
  const E = (a: number, b: number): V => sum(sum(m, por(d, a)), por(n, b));
  const largo = o.largo ?? 40, late = o.late ?? 0, hin = late * 0.9, rojo = (o.rojo ?? 0) > 0.5;
  const base = rojo ? "#e8823c" : DAR.hueso, sombra = rojo ? "#b8501c" : DAR.huesoS, luz = rojo ? "#ffd27a" : DAR.huesoL;
  // el pomo: un nudo de hueso; la empuñadura queda bajo la carne
  linea(g, ...E(-7, 0), ...E(3, 0), DAR.huesoO, 4);
  linea(g, ...E(-7, 0), ...E(3, 0), DAR.huesoS, 2);
  disco(g, ...E(-8, 0), 2.4, DAR.huesoO);
  disco(g, ...E(-8, 0), 1.6, DAR.hueso);
  // la hoja
  const a0 = 3.5, A = (k: number) => a0 + (largo - a0) * k;
  const curva = (k: number) => Math.sin(k * Math.PI) * 2.4;
  const wl = (k: number) => (4 + hin) * Math.pow(1 - k, 0.7);
  const wf = (k: number) => (5.2 + hin) * (1 - k * 0.96);
  const perfil = (extra: number): V[] => {
    const lomo: V[] = [], filo: V[] = [];
    for (let i = 0; i <= 14; i++) { const k = i / 14; lomo.push(E(A(k), curva(k) + wl(k) + extra)); filo.push(E(A(k), curva(k) - wf(k) - extra)); }
    return [...lomo, E(largo + 2 + extra, -0.4), ...filo.reverse()];
  };
  poligono(g, perfil(1), DAR.huesoO);
  poligono(g, perfil(0), base);
  // el lomo, en sombra, y la luz del filo
  const lomoS: V[] = [];
  for (let i = 0; i <= 12; i++) { const k = i / 14; lomoS.push(E(A(k), curva(k) + wl(k))); }
  for (let i = 12; i >= 0; i--) { const k = i / 14; lomoS.push(E(A(k), curva(k) + wl(k) * 0.45)); }
  poligono(g, lomoS, sombra);
  for (let i = 0; i + 1 < 13; i++) { const k = i / 14, k2 = (i + 1) / 14; linea(g, ...E(A(k), curva(k) - wf(k) + 1), ...E(A(k2), curva(k2) - wf(k2) + 1), luz, 1); }
  // el surco del tuétano, con los poros
  for (let i = 0; i + 1 < 11; i++) { const k = 0.04 + i * 0.07, k2 = k + 0.07; linea(g, ...E(A(k), curva(k) + 0.6), ...E(A(k2), curva(k2) + 0.6), sombra, 1); }
  if (!rojo) for (const k of [0.3, 0.45, 0.58, 0.7]) px(g, E(A(k), curva(k) + 2), DAR.poro);
  // la vena roja: sube por el surco desde la carne de la empuñadura y echa ramas hacia el filo
  const ven = (pts: V[], w: number) => { for (let i = 0; i + 1 < pts.length; i++) linea(g, ...pts[i], ...pts[i + 1], DAR.venaD, w); };
  // de un píxel (de dos, la hoja se veía roja entera): el latido se ve en los nudos, que se hinchan
  const nudos: V[] = [E(9, 1.4), E(A(0.24), curva(0.24) + 1.8), E(A(0.36), curva(0.36) - 0.2), E(A(0.55), curva(0.55) + 0.2), E(A(0.72), curva(0.72))];
  ven(nudos, 1);
  if (late > 0.5) for (const p of nudos.slice(1, 4)) px(g, sum(p, [-0.5, -0.5]), DAR.venaD, 2, 2);
  ven([E(A(0.36), curva(0.36) - 0.2), E(A(0.44), curva(0.44) - 2.4)], 1);
  ven([E(A(0.55), curva(0.55) + 0.2), E(A(0.62), curva(0.62) - 1.8)], 1);
  // el ojo, cerca de la empuñadura: un párpado de carne, el blanco, el iris amarillo y la pupila rasgada
  const ojo = o.ojo ?? 1, cO = E(A(0.2), curva(0.2) - 0.8);
  const OE = (a: number, b: number): V => sum(sum(cO, por(d, a)), por(n, b));
  poligono(g, [OE(-3.6, 0), OE(-1, 2.4), OE(1.6, 2.4), OE(3.8, 0), OE(1.6, -2.4), OE(-1, -2.4)], DAR.parpado);
  if (ojo > 0.15) {
    const h = 1.6 * ojo;
    poligono(g, [OE(-2.6, 0), OE(-0.6, h), OE(1.2, h), OE(2.8, 0), OE(1.2, -h), OE(-0.6, -h)], DAR.diente);
    disco(g, ...OE(0.5, 0), Math.max(0.8, 1.3 * ojo), DAR.ojoD);
    px(g, OE(0.5, 0), DAR.pupila);
    if (ojo > 0.6) px(g, OE(0.5, -1), DAR.pupila);
  } else linea(g, ...OE(-2.6, 0), ...OE(2.8, 0), DAR.venaDS, 1);
  // los dientes del filo: hasta cuatro; donde aún no ha salido uno, la encía
  const nd = Math.max(0, Math.min(4, Math.round(o.dientes ?? 0)));
  for (let i = 0; i < 4; i++) {
    const k = 0.34 + i * 0.12, a = A(k), b = curva(k) - wf(k);
    if (i < nd) {
      poligono(g, [E(a - 1.8, b + 0.6), E(a + 1.6, b + 0.6), E(a + 0.8, b - 3.6)], DAR.huesoO);
      poligono(g, [E(a - 1, b + 0.4), E(a + 1, b + 0.4), E(a + 0.6, b - 2.6)], DAR.diente);
    } else { px(g, E(a, b), DAR.venaD); px(g, E(a + 0.8, b), DAR.venaDS); }
  }
  return { punta: E(largo + 2, -0.4), filo: E(A(0.6), curva(0.6) - wf(0.6)) };
}
export { gr as grados };
