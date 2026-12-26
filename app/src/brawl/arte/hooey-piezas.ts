/* Brawl: las piezas de dibujo de Hooey Magoo (docs/brawl/hooey-animacion.md). Son suyas: el cuerpo de slime (una masa
   que se aplasta y se estira), los ojos de espiral (no tiene boca), el sombrero de mago con la cinta y los
   cristales, la capa negra con el broche, los brazos y las piernas de masa y el martillo de guerra. La técnica (puntos
   en píxeles del lienzo, mirando a la derecha; contorno al final) es la común de Brawl. Aspecto: assets/rosterimagenes
   (Hooey.png, Hooeypick.png) y assets/protagonistas/magoo.png. */
import { disco, linea, poligono, rect } from "./pixel.ts";
import { miembro } from "../cuerpo/dibujo.ts";
import { curvaSuave, lerp, por, res, sum, uni } from "./torvrena-fuerte.ts";
import type { V } from "./torvrena-fuerte.ts";

/* ---------- Paleta ----------
   Valores separados: el slime en cuatro tonos (el oscuro de la sombra, el base, la luz y el brillo húmedo), el morado del
   sombrero bastante más oscuro que el verde, la capa casi negra pero con su forro morado para que no se funda con el
   contorno, y el martillo de hierro frío con el mango de madera. */
export const HOO = {
  slime: "#5cbc48", slimeS: "#3a8634", slimeN: "#285f27", slimeL: "#8ddc66", slimeB: "#d4f7b0",
  ojo: "#16301a", boca: "#173019", lengua: "#d6607a", dientes: "#f4f0dc", dientesS: "#c6c0a6",
  sombrero: "#47306a", sombreroS: "#2e1f48", sombreroL: "#664a92", cinta: "#8a58c4", cintaS: "#5f3a8e",
  cristal: "#c4ecff", cristalS: "#6fa6cf",
  capa: "#37313f", capaS: "#221d29", capaL: "#524a63", forro: "#6e3d88",
  broche: "#e2c25a", brocheS: "#a3842e",
  madera: "#8c5a30", maderaS: "#5b3a1c", maderaL: "#b47c48", cuero: "#6e3a22", cueroL: "#94553a",
  hierro: "#8f99aa", hierroS: "#596173", hierroL: "#cdd5e1",
  polvo: "#cbbfa6", grieta: "#2a2230",
};

const gr = (x: number) => (x * Math.PI) / 180;

/* ---------- La masa ----------
   El cuerpo son elipses del mismo verde que se funden: tronco, base y cabeza (con el morro). Se pintan en cuatro pasadas
   para que tenga volumen de gelatina: la sombra entera, el verde base algo menor y desplazado hacia la luz (arriba y
   delante), la luz y el brillo húmedo, y unas burbujas dentro. onda: la superficie ondula (rebote, golpe recibido). */
export interface Elipse { c: V; rx: number; ry: number; ang: number; onda?: number; fase?: number; sinLuz?: boolean }   // sinLuz: sin luz ni brillo propios (la base: si no, se veía como una pieza aparte)
export function puntosElipse(e: Elipse, n = 28, encoger = 0, desp: V = [0, 0]): V[] {
  const ca = Math.cos(e.ang), sa = Math.sin(e.ang), pts: V[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const o = 1 + (e.onda ?? 0) * Math.sin(t * 5 + (e.fase ?? 0)) / Math.max(4, e.rx);
    const x = Math.cos(t) * Math.max(0.5, e.rx - encoger) * o, y = Math.sin(t) * Math.max(0.5, e.ry - encoger) * o;
    pts.push([e.c[0] + x * ca - y * sa + desp[0], e.c[1] + x * sa + y * ca + desp[1]]);
  }
  return pts;
}
export function masa(g: CanvasRenderingContext2D, partes: Elipse[], burbujas: V[] = []): void {
  for (const e of partes) poligono(g, puntosElipse(e), HOO.slimeS);
  for (const e of partes) poligono(g, puntosElipse(e, 28, 1.6, [0.7, -1]), HOO.slime);
  // la luz: arriba y delante de cada parte grande
  for (const e of partes) {
    if (e.rx < 5 || e.sinLuz) continue;
    poligono(g, puntosElipse({ c: sum(e.c, [e.rx * 0.18, -e.ry * 0.38]), rx: e.rx * 0.5, ry: e.ry * 0.32, ang: e.ang }, 20), HOO.slimeL);
  }
  for (const b of burbujas) { disco(g, b[0], b[1], 1, HOO.slimeL); rect(g, Math.round(b[0]), Math.round(b[1]) - 1, 1, 1, HOO.slimeB); }
  // el brillo húmedo: dos píxeles claros en lo más alto de cada parte grande
  for (const e of partes) {
    if (e.rx < 7 || e.sinLuz) continue;
    const b = sum(e.c, [e.rx * 0.3, -e.ry * 0.62]);
    rect(g, Math.round(b[0]), Math.round(b[1]), 2, 1, HOO.slimeB);
    rect(g, Math.round(b[0]) - 2, Math.round(b[1]) + 1, 1, 1, HOO.slimeB);
  }
}

/* ---------- La cara ----------
   piv: centro de la cabeza. inc: inclinación (radianes, + mira abajo). Ojos de espiral siempre; no tiene boca. */
export interface CaraHooey {
  ceno?: boolean;          // cejas de esfuerzo (el retrato de elegirlo)
}
// espirales abiertas (como una @), sin anillo cerrado ni disco claro: con anillo parecían gafas
const ESPIRAL = [".###.", "#....", "#.##.", "#..#.", ".##.."];
const ESPIRAL_LEJOS = [".##.", "#...", "#.#.", ".#.."];
function espiral(g: CanvasRenderingContext2D, c: V, mapa: string[]): void {
  const h = mapa.length, w = mapa[0].length, x0 = Math.round(c[0] - w / 2), y0 = Math.round(c[1] - h / 2);
  mapa.forEach((fila, y) => [...fila].forEach((ch, x) => { if (ch === "#") rect(g, x0 + x, y0 + y, 1, 1, HOO.ojo); }));
}
export function caraHooey(g: CanvasRenderingContext2D, piv: V, inc: number, cara: CaraHooey = {}): { boca: V } {
  const d: V = [Math.cos(inc), Math.sin(inc)], u: V = [d[1], -d[0]];
  const H = (a: number, b: number): V => sum(sum(piv, por(d, a)), por(u, b));
  espiral(g, H(8.8, 3.6), ESPIRAL_LEJOS);
  espiral(g, H(2.6, 2.8), ESPIRAL);
  if (cara.ceno) {
    // dos cejas separadas, inclinadas hacia el centro, como en el retrato de elegirlo (juntas se leían como una
    // sola barra de lado a lado)
    linea(g, ...H(0.4, 6.2), ...H(3.8, 5), HOO.ojo, 2);
    linea(g, ...H(7.8, 5.2), ...H(10, 5.8), HOO.ojo, 1);
  }
  // sin boca (24-dic-2026, el usuario: «no tiene boca Hooey»): la cara son los ojos de espiral y, al hacer fuerza, el
  // ceño; lo demás lo dice el cuerpo
  return { boca: H(9, -4) };
}

/* ---------- Sombrero de mago ----------
   base: centro del ala, encima de la cabeza. ang: inclinación (radianes). punta: cuánto se dobla la punta del cono
   (vector en el marco del sombrero: x hacia delante, y hacia arriba) por la inercia. */
export function sombreroHooey(g: CanvasRenderingContext2D, base: V, ang: number, punta: V = [0, 0]): void {
  const da: V = [Math.cos(ang), Math.sin(ang)], ua: V = [da[1], -da[0]];
  const B = (a: number, b: number): V => sum(sum(base, por(da, a)), por(ua, b));
  // el ala, entera, por detrás del cono
  poligono(g, puntosElipse({ c: base, rx: 13.5, ry: 2.6, ang }, 24), HOO.sombreroS);
  poligono(g, puntosElipse({ c: B(0.4, 0.7), rx: 12.6, ry: 1.7, ang }, 24), HOO.sombrero);
  // el cono, doblado hacia atrás (y más con la inercia)
  const tip = B(-9 + punta[0], 17 + punta[1]);
  const cono = curvaSuave([B(-6.8, 0.8), B(-5.6, 7.5), lerp(B(-7, 12), tip, 0.4), tip, lerp(B(0, 11), tip, 0.35), B(1.6, 8.2), B(6.8, 0.8)], 4);
  poligono(g, cono, HOO.sombrero);
  // la cara de atrás del cono, en sombra
  poligono(g, curvaSuave([B(-6.8, 0.8), B(-5.6, 7.5), lerp(B(-7, 12), tip, 0.4), tip, lerp(B(-3, 9), tip, 0.4), B(-2.4, 4), B(-2.6, 0.8)], 4), HOO.sombreroS);
  linea(g, ...B(3.6, 2), ...lerp(B(1.6, 8.2), tip, 0.2), HOO.sombreroL, 1);
  // la cinta y los cristales, que asoman por arriba de la cinta
  poligono(g, [B(-7, 0.6), B(7, 0.6), B(6.6, 3.6), B(-6.6, 3.6)], HOO.cinta);
  linea(g, ...B(-6.8, 1), ...B(6.8, 1), HOO.cintaS, 1);
  for (const [x, h] of [[-4.6, 4.2], [2, 5.2], [4.4, 4.6]] as [number, number][]) {
    poligono(g, [B(x - 1, 1.2), B(x + 1, 1.2), B(x + 1, h), B(x, h + 0.8), B(x - 1, h)], HOO.cristal);
    linea(g, ...B(x + 0.9, 1.4), ...B(x + 0.9, h), HOO.cristalS, 1);
  }
  // el borde delantero del ala, por delante del cono
  poligono(g, [B(-13, -0.4), B(-6, -2), B(6, -2), B(13.4, -0.4), B(12, 0.6), B(-12, 0.6)], HOO.sombrero);
  linea(g, ...B(-12, -0.6), ...B(12.6, -0.6), HOO.sombreroL, 1);
}

/* ---------- Capa ----------
   Cuelga de los hombros por la espalda. N: hombros; C: la base del cuerpo; ancho: medio ancho del cuerpo. vuelo: hacia
   dónde se va el bajo (inercia). Va por detrás del cuerpo; delante solo se ven el cuello y el broche (capaCuello). */
export function capaHooey(g: CanvasRenderingContext2D, N: V, C: V, ancho: number, vuelo: V = [0, 0]): void {
  const ax = uni(res(C, N)), bk: V = [-ax[1], ax[0]], L = Math.hypot(C[0] - N[0], C[1] - N[1]);
  const P = (b: number, a: number, v = 0): V => sum(sum(sum(N, por(bk, b)), por(ax, a)), por(vuelo, v));
  // la capa sale por encima de los hombros y sobresale bastante por detrás del cuerpo: con el cuerpo aplastado (ancho)
  // y la capa justa, la masa la tapaba entera (24-dic-2026)
  const borde = curvaSuave([P(-3, -1.5), P(5, -4), P(ancho * 0.75 + 4, L * 0.04, 0.1), P(ancho + 5, L * 0.4, 0.35), P(ancho + 7, L * 0.8, 0.75), P(ancho + 8.5, L * 1.08, 1), P(ancho * 0.55, L * 1.02, 0.8), P(0, L * 0.7, 0.3)], 4);
  poligono(g, borde, HOO.capa);
  // el lado de delante: la capa también cae por el hombro de delante y asoma por el borde del pecho, bajo la cabeza
  poligono(g, curvaSuave([P(-ancho * 0.5, L * 0.12), P(-(ancho * 0.8 + 2), L * 0.3, 0.1), P(-(ancho * 0.85 + 2.5), L * 0.62, 0.3), P(-ancho * 0.6, L * 0.6, 0.3)], 3), HOO.capaS);
  // la cara de dentro, en sombra, junto al cuerpo
  poligono(g, curvaSuave([P(2, -1), P(ancho * 0.6, L * 0.2, 0.15), P(ancho * 0.8, L * 0.95, 0.8), P(ancho * 0.55, L * 1.02, 0.8), P(0, L * 0.7, 0.3)], 4), HOO.capaS);
  // el forro morado asoma por el bajo, donde la capa se dobla
  linea(g, ...P(ancho + 8, L * 1.06, 1), ...P(ancho * 0.6, L * 1.0, 0.8), HOO.forro, 2);
  // pliegues que bajan del hombro
  linea(g, ...P(ancho * 0.8 + 3, L * 0.12, 0.12), ...P(ancho + 4, L * 0.95, 0.9), HOO.capaS, 1);
  linea(g, ...P(ancho * 0.75 + 4.5, L * 0.08, 0.1), ...P(ancho + 6.4, L * 0.72, 0.68), HOO.capaL, 1);
}
/* El cuello de la capa y el broche redondo, sobre el pecho, bajo la cabeza (con las dos puntas del lazo) */
export function capaCuello(g: CanvasRenderingContext2D, garganta: V, nuca: V, hombro?: V): void {
  linea(g, ...garganta, ...nuca, HOO.capa, 2);
  // la otra tira, del broche al hombro de delante (24-dic-2026, el usuario: la tela debe ir a los dos hombros)
  if (hombro) { linea(g, ...garganta, ...hombro, HOO.capa, 2); linea(g, ...sum(garganta, [0, -1]), ...sum(hombro, [0, -1]), HOO.capaL, 1); }
  poligono(g, [sum(garganta, [-1, 0]), sum(garganta, [-4, 5]), sum(garganta, [-1.4, 4.4])], HOO.capa);
  poligono(g, [sum(garganta, [1, 0]), sum(garganta, [3.6, 4.6]), sum(garganta, [0.8, 4.2])], HOO.capa);
  disco(g, garganta[0], garganta[1], 2.2, HOO.brocheS);
  disco(g, garganta[0] - 0.4, garganta[1] - 0.4, 1.4, HOO.broche);
  rect(g, Math.round(garganta[0]) - 1, Math.round(garganta[1]) - 1, 1, 1, "#fff3c4");
}

/* ---------- Brazos y piernas de masa ----------
   Sin codo marcado ni dedos finos: tubos de gelatina que adelgazan un poco hacia la mano, y una manopla de tres
   dedos gordos. El cercano lleva un borde más oscuro para separarse del cuerpo, que es del mismo verde. */
export type ManoHooey = "puno" | "agarre" | "abierta";
/* El brazo es un seudópodo de la misma masa (26-dic-2026, el usuario: «más cortito, sin codo; ya que es un slime, se
   estira cuando lo necesita»; un tubo pegado encima «parecía un sticker», y con borde propio sobre el pecho «parecía
   un ojo, una boca rara o una teta»). No se pinta aparte: son elipses que se suman a la masa, así que el borde oscuro
   solo sale en la silueta de fuera y sobre el cuerpo no se ve nada. Nace en la superficie (raíz: pintarPoseH la busca
   donde la línea del hombro a la mano sale del cuerpo), ancho, y adelgaza hasta la mano en una sola curva, sin codo;
   el punto c solo la dobla un poco. Cuanto más se estira, más fino. La mano es la punta: abierta, tres dedos de masa
   en la silueta; cerrada, la punta un poco más gorda. gordo: se hincha (el Pulso). */
export function seudopodo(raiz: V, c: V, m: V, tipo: ManoHooey = "puno", gordo = 1): Elipse[] {
  const L = Math.hypot(m[0] - raiz[0], m[1] - raiz[1]);
  if (L < 1) return [];
  const fino = Math.max(0.62, Math.min(1.12, Math.sqrt(10 / Math.max(4, L)))), k = gordo;
  const ctrl = lerp(lerp(raiz, m, 0.5), c, 0.3);
  const P = (t: number): V => sum(sum(por(raiz, (1 - t) * (1 - t)), por(ctrl, 2 * t * (1 - t))), por(m, t * t));
  const n = Math.max(2, Math.ceil(L / 1.6)), out: Elipse[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, w = (4.4 * (1 - t) + 2.6 * t) * k * fino + (i === n && tipo === "puno" ? 0.6 : 0);
    out.push({ c: P(t), rx: w, ry: w, ang: 0, sinLuz: true });
  }
  if (tipo === "abierta" && L > 4) {
    const d = uni(res(m, P(0.85))), nn: V = [-d[1], d[0]];
    for (const a of [-2.1, 0, 2.1]) out.push({ c: sum(sum(m, por(d, 2.6)), por(nn, a)), rx: 1.5, ry: 1.5, ang: 0, sinLuz: true });
  }
  return out;
}
/* La mano agarrando el mango: una tira de masa que lo rodea (solo si la mano queda fuera del cuerpo) */
export function agarraMango(g: CanvasRenderingContext2D, m: V, ang: number): void {
  const d: V = [Math.cos(ang), Math.sin(ang)], n: V = [-d[1], d[0]];
  const P = (a: number, b: number): V => sum(sum(m, por(d, a)), por(n, b));
  poligono(g, [P(-2.6, -2.8), P(2.6, -2.8), P(2.6, 2.8), P(-2.6, 2.8)], HOO.slimeS);
  poligono(g, [P(-1.7, -2), P(1.7, -2), P(1.7, 1.6), P(-1.7, 1.6)], HOO.slime);
}
export function manoHooey(g: CanvasRenderingContext2D, m: V, dir: V, cerca: boolean, tipo: ManoHooey, k = 1): void {
  const base = cerca ? HOO.slime : HOO.slimeS, sombra = cerca ? HOO.slimeS : HOO.slimeN, n: V = [-dir[1], dir[0]];
  if (tipo === "abierta") {
    for (const k of [-2.2, 0, 2.2]) { const p = sum(sum(m, por(dir, 3)), por(n, k)); disco(g, p[0], p[1], 1.3, sombra); }
    disco(g, m[0], m[1], 2.8, base);
  } else {
    disco(g, m[0], m[1], 3.1 * k, sombra);
    disco(g, m[0] - 0.4, m[1] - 0.5, 2.3 * k, base);
    if (tipo === "agarre") { const n2 = sum(m, por(n, 1.6)); linea(g, ...sum(n2, por(dir, -1.6)), ...sum(n2, por(dir, 1.6)), sombra, 1); }
    if (cerca) rect(g, Math.round(m[0]) - 1, Math.round(m[1]) - 2, 1, 1, HOO.slimeL);
  }
}
/* Pierna de rana: muslo gordo, pierna corta y un pie ancho y plano con tres dedos redondos */
export function piernaHooey(g: CanvasRenderingContext2D, cad: V, rod: V, pie: V, punta: V, cerca: boolean): void {
  const base = cerca ? HOO.slime : HOO.slimeS, sombra = cerca ? HOO.slimeS : HOO.slimeN;
  if (cerca) miembro(g, cad, rod, 5.8, 4.6, HOO.slimeN, HOO.slimeN, null);
  miembro(g, cad, rod, 5, 3.8, base, sombra, cerca ? HOO.slimeL : null, 0.8);
  miembro(g, rod, pie, 3.8, 3, base, sombra, null);
  const d = uni(res(punta, pie)), n: V = [-d[1], d[0]];
  const largo = Math.hypot(punta[0] - pie[0], punta[1] - pie[1]);
  poligono(g, [sum(pie, por(n, -2.6)), sum(punta, por(n, -1.4)), sum(punta, por(n, 1.2)), sum(pie, por(n, 1.6))], sombra);
  poligono(g, [sum(pie, por(n, -2)), sum(lerp(pie, punta, 0.85), por(n, -1)), sum(lerp(pie, punta, 0.85), por(n, 0.6)), sum(pie, por(n, 1))], base);
  for (const k of [-1.4, 0.2]) { const p = sum(sum(punta, por(n, k)), por(d, 0.4)); disco(g, p[0], p[1], 1.1, base); }
  if (largo > 2) { const t = sum(punta, por(d, 0.8)); rect(g, Math.round(t[0]), Math.round(t[1]) - 1, 1, 1, sombra); }
}

/* ---------- Martillo de guerra a dos manos ----------
   m: la mano de abajo en el mango; ang: hacia dónde va el mango desde las manos hasta la cabeza (radianes); cara: de
   qué lado de la cabeza está la cara plana que golpea (1 o -1, el otro es el pico). Devuelve el centro de la cabeza y
   la cara que golpea, para los efectos. */
/* pomo: cuánto asoma el mango por detrás de la mano (con una mano la agarra por el final y casi no asoma: si no, el
   pomo le tapa la cara en la guardia) */
export function martilloHooey(g: CanvasRenderingContext2D, m: V, ang: number, cara = 1, pomo = 6): { centro: V; golpe: V } {
  const d: V = [Math.cos(ang), Math.sin(ang)], n: V = [-d[1], d[0]];
  const M = (a: number, b: number): V => sum(sum(m, por(d, a)), por(n, b));
  // mango, con el pomo abajo y el cuero donde agarra
  poligono(g, [M(-pomo, -1.3), M(23, -1.3), M(23, 1.3), M(-pomo, 1.3)], HOO.maderaS);
  poligono(g, [M(-pomo, -1.3), M(23, -1.3), M(23, 0.3), M(-pomo, 0.3)], HOO.madera);
  linea(g, ...M(8, -0.9), ...M(21, -0.9), HOO.maderaL, 1);
  poligono(g, [M(-Math.min(2.5, pomo), -1.6), M(7.5, -1.6), M(7.5, 1.6), M(-Math.min(2.5, pomo), 1.6)], HOO.cuero);
  for (const a of [-1, 2, 5]) linea(g, ...M(a, -1.5), ...M(a + 1.2, 1.5), HOO.cueroL, 1);
  const pm = M(-pomo - 1, 0); disco(g, pm[0], pm[1], 2, HOO.hierroS); rect(g, Math.round(pm[0]) - 1, Math.round(pm[1]) - 1, 1, 1, HOO.hierroL);
  // la cabeza: un bloque de hierro atravesado; la cara plana más ancha y el pico afilado al otro lado
  const c0 = 25.5, ca = cara;
  poligono(g, [M(c0 - 4.6, -6.4 * ca), M(c0 + 4.6, -6.4 * ca), M(c0 + 4.6, 6.4 * ca), M(c0 - 4.6, 6.4 * ca)], HOO.hierro);
  poligono(g, [M(c0 - 5.6, 5.4 * ca), M(c0 + 5.6, 5.4 * ca), M(c0 + 5.6, 8 * ca), M(c0 - 5.6, 8 * ca)], HOO.hierroS);
  poligono(g, [M(c0 - 5.6, 5.4 * ca), M(c0 + 5.6, 5.4 * ca), M(c0 + 5.6, 6.4 * ca), M(c0 - 5.6, 6.4 * ca)], HOO.hierroL);
  poligono(g, [M(c0 - 3, -6.2 * ca), M(c0 + 3, -6.2 * ca), M(c0 + 0.6, -13 * ca)], HOO.hierroS);
  linea(g, ...M(c0 - 4.2, -5.6 * ca), ...M(c0 - 4.2, 5 * ca), HOO.hierroL, 1);
  linea(g, ...M(c0 + 4.2, -5.6 * ca), ...M(c0 + 4.2, 5 * ca), HOO.hierroS, 1);
  // el remache donde el mango entra en la cabeza
  const r = M(c0, 0); rect(g, Math.round(r[0]), Math.round(r[1]), 1, 1, HOO.hierroL);
  return { centro: M(c0, 0), golpe: M(c0, 8 * ca) };
}

/* ---------- Efectos del martillazo ---------- */
/* Grietas en el suelo desde el punto de impacto, a los dos lados */
export function grietas(g: CanvasRenderingContext2D, p: V, suelo: number): void {
  const y = Math.round(suelo);
  for (const [dx, dy] of [[-9, 1], [-5, 2], [6, 1], [11, 2], [3, 3]] as V[]) linea(g, Math.round(p[0]), y, Math.round(p[0] + dx), y + dy, HOO.grieta, 1);
  linea(g, Math.round(p[0]) - 4, y + 1, Math.round(p[0]) - 7, y + 3, HOO.grieta, 1);
}
/* Esquirlas y polvo que saltan del golpe */
export function esquirlas(g: CanvasRenderingContext2D, p: V): void {
  for (const [dx, dy, r] of [[-10, -4, 1.6], [-7, -9, 1.2], [9, -6, 1.6], [13, -2, 1.2], [4, -11, 1], [-14, -1, 1.3]] as [number, number, number][]) disco(g, p[0] + dx, p[1] + dy, r, HOO.polvo);
}
/* Marcas de vibración a los lados del cuerpo (le tiembla todo) */
export function vibra(g: CanvasRenderingContext2D, c: V, rx: number): void {
  for (const s of [-1, 1]) for (const k of [0, 1]) {
    const x = Math.round(c[0] + s * (rx + 3 + k * 2)), y = Math.round(c[1] - 2 + k * 3);
    linea(g, x, y - 2, x + s, y, HOO.dientes, 1); linea(g, x + s, y, x, y + 2, HOO.dientes, 1);
  }
}
export { gr as grados };
