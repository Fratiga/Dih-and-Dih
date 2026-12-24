/* Brawl: las piezas de dibujo de Laia (docs/brawl/laia-animacion.md). Son suyas: la melena rubia larguísima atada al
   final con el flequillo sobre un ojo, la cara pálida con los ojos negros sin iris, el abrigo negro largo con el cuello
   de piel gris, el chaleco gris a cuadros, la camisa clara con la gargantilla, el pantalón y las botas negras con la
   banda gris, y los dos estoques. La técnica (puntos en píxeles del lienzo, mirando a la derecha; contorno al final) es
   la común de Brawl. Aspecto: docs/brawl/referencias/laia/ y assets/rosterimagenes/Laia*.png. */
import { disco, linea, poligono, rect } from "./pixel.ts";
import { miembro } from "../cuerpo/dibujo.ts";
import { curvaSuave, lerp, por, res, sum, uni } from "./torvrena-fuerte.ts";
import type { V } from "./torvrena-fuerte.ts";

/* ---------- Paleta ----------
   Valores separados: el pelo claro y la piel pálida no pueden tener el mismo tono (el pelo, más amarillo y más oscuro en
   la sombra); el abrigo casi negro, pero más claro que el contorno; el cuello de piel gris medio; el chaleco gris, entre
   los dos; el pantalón y las botas, negros con su brillo frío. */
export const LAI = {
  pelo: "#ead08a", peloS: "#c4a25e", peloL: "#f8e9b8", peloN: "#9c7e44",
  piel: "#f3e0d0", pielS: "#d9bba6", pielL: "#fff3e8",
  ojo: "#0d0b10", ojoL: "#e8eef6",
  abrigo: "#3a3740", abrigoS: "#26242b", abrigoL: "#54505c",
  piel_: "#9a9799", pielCS: "#6f6c70", pielCL: "#c4c1c3",          // el cuello de piel
  chaleco: "#6e6a72", chalecoS: "#54505a", chalecoL: "#8a8690",
  camisa: "#ece6dc", camisaS: "#c8c0b4",
  pantalon: "#2c2a31", pantalonS: "#1d1c21", pantalonL: "#45424c",
  bota: "#211f25", botaL: "#3e3b44", banda: "#b7b5bb", bandaS: "#8a888f",
  hoja: "#dfe5ee", hojaS: "#9aa3b1", guarda: "#c9b06a", guardaS: "#8e7a3e", mango: "#2a2128",
  cinta: "#3a3740", gargantilla: "#1a181d",
};

const gr = (x: number) => (x * Math.PI) / 180;

/* ---------- Estoque ----------
   m: la mano; ang: hacia dónde apunta la hoja (radianes). Hoja fina y larga, guarda de lazo (un arco dorado que protege
   la mano), gavilanes cortos y pomo. Devuelve la punta. */
export function estoque(g: CanvasRenderingContext2D, m: V, ang: number, largo = 24): V {
  const d: V = [Math.cos(ang), Math.sin(ang)], n: V = [-d[1], d[0]];
  const E = (a: number, b: number): V => sum(sum(m, por(d, a)), por(n, b));
  // pomo y empuñadura (por detrás de la mano)
  linea(g, ...E(-4, 0), ...E(-1, 0), LAI.mango, 2);
  disco(g, ...E(-4.6, 0), 1.1, LAI.guardaS);
  // hoja: un píxel de luz sobre uno de sombra, que se afina hasta la punta
  const punta = E(largo, 0);
  linea(g, ...E(2, 0.4), ...punta, LAI.hojaS, 1);
  linea(g, ...E(2, -0.4), ...E(largo - 1, -0.2), LAI.hoja, 1);
  // gavilanes y guarda de lazo
  linea(g, ...E(1.6, -3.2), ...E(1.6, 3.2), LAI.guarda, 1);
  for (let k = 0; k <= 6; k++) {
    const a = (k / 6) * Math.PI;
    const p = E(1.2 - Math.sin(a) * 4.2, -Math.cos(a) * 2.6 + 0.4);
    rect(g, Math.round(p[0]), Math.round(p[1]), 1, 1, k % 3 === 0 ? LAI.guardaS : LAI.guarda);
  }
  return punta;
}

/* ---------- Daga ----------
   Su arma de verdad (24-dic-2026, el usuario: «es más un ladrón que un espadachín»): corta, de hoja ancha, con gavilanes
   pequeños. m: la mano; ang: hacia dónde va la hoja (radianes); reves: empuñada al revés, la hoja sale por el lado del
   meñique (la de los ladrones). Devuelve la punta. */
export function daga(g: CanvasRenderingContext2D, m: V, ang: number, reves = false, largo = 9): V {
  const a = reves ? ang + Math.PI : ang;
  const d: V = [Math.cos(a), Math.sin(a)], n: V = [-d[1], d[0]];
  const E = (x: number, y: number): V => sum(sum(m, por(d, x)), por(n, y));
  linea(g, ...E(-3, 0), ...E(-0.6, 0), LAI.mango, 2);
  rect(g, Math.round(E(-3.6, 0)[0]), Math.round(E(-3.6, 0)[1]), 1, 1, LAI.guardaS);
  const punta = E(largo, 0);
  poligono(g, [E(1.6, -1.4), E(largo - 2, -0.9), punta, E(largo - 2, 0.9), E(1.6, 1.2)], LAI.hojaS);
  linea(g, ...E(1.8, -0.6), ...E(largo - 1.6, -0.3), LAI.hoja, 1);
  linea(g, ...E(1.2, -2.6), ...E(1.2, 2.6), LAI.guarda, 1);
  return punta;
}
/* ---------- Vaina del estoque ----------
   Cuelga de la cadera hacia atrás y abajo. cadera: donde va colgada; llena: con el estoque dentro (asoma la empuñadura con
   su guarda de lazo); si no, vacía. ang: hacia dónde va (radianes; por defecto, atrás y abajo). */
export function vainaLaia(g: CanvasRenderingContext2D, cadera: V, llena: boolean, ang = gr(152)): void {
  const d: V = [Math.cos(ang), Math.sin(ang)], n: V = [-d[1], d[0]];
  const E = (x: number, y: number): V => sum(sum(cadera, por(d, x)), por(n, y));
  poligono(g, [E(0, -1.2), E(20, -0.9), E(22, 0), E(20, 0.9), E(0, 1.2)], LAI.mango);
  linea(g, ...E(1, -0.6), ...E(19, -0.4), "#4a3a44", 1);
  linea(g, ...E(0.4, -1.4), ...E(0.4, 1.4), LAI.guardaS, 1);
  rect(g, Math.round(E(21, 0)[0]), Math.round(E(21, 0)[1]), 1, 1, LAI.guardaS);
  if (llena) {
    // la empuñadura asoma por delante de la cadera, hacia arriba y adelante, con la guarda de lazo
    linea(g, ...E(-0.6, 0), ...E(-4.4, 0), LAI.mango, 2);
    disco(g, ...E(-5, 0), 1.1, LAI.guardaS);
    for (let k = 0; k <= 5; k++) { const t = (k / 5) * Math.PI, p = E(-0.8 - Math.sin(t) * 3.6, -Math.cos(t) * 2.4 + 0.3); rect(g, Math.round(p[0]), Math.round(p[1]), 1, 1, k % 2 ? LAI.guarda : LAI.guardaS); }
  }
}

/* ---------- Manos, brazos y piernas ---------- */
export type ManoLaia = "agarre" | "abierta" | "puno";
export function manoLaia(g: CanvasRenderingContext2D, m: V, dir: V, cerca: boolean, tipo: ManoLaia): void {
  const n: V = [-dir[1], dir[0]];
  const base = cerca ? LAI.piel : LAI.pielS;
  if (tipo === "abierta") {
    poligono(g, [sum(m, por(n, -1.4)), sum(sum(m, por(dir, 3.4)), por(n, -1)), sum(sum(m, por(dir, 3.6)), por(n, 1)), sum(m, por(n, 1.4))], base);
    linea(g, ...sum(m, por(n, 1.6)), ...sum(sum(m, por(dir, 1.6)), por(n, 2.6)), base, 1);   // el pulgar
  } else {
    disco(g, m[0], m[1], 1.8, base);
    if (tipo === "agarre") rect(g, Math.round(m[0]), Math.round(m[1]) - 1, 1, 1, LAI.pielS);
  }
}
/* Brazo con la manga del abrigo, delgado; el cercano con el puño de la manga marcado */
export function brazoLaia(g: CanvasRenderingContext2D, h: V, c: V, m: V, cerca: boolean, tipo: ManoLaia = "agarre"): void {
  const base = cerca ? LAI.abrigo : LAI.abrigoS, sombra = cerca ? LAI.abrigoS : "#1c1a20";
  miembro(g, h, c, 2.7, 2.4, base, sombra, cerca ? LAI.abrigoL : null);
  // el antebrazo acaba un poco antes de la mano: asoma la muñeca
  const fin = lerp(c, m, 0.82);
  miembro(g, c, fin, 2.4, 2.1, base, sombra, cerca ? LAI.abrigoL : null);
  if (cerca) {
    // el puño de la manga, marcado
    const da = uni(res(m, c)), na: V = [-da[1], da[0]];
    linea(g, ...sum(fin, por(na, -2)), ...sum(fin, por(na, 2)), LAI.abrigoL, 1);
  }
  manoLaia(g, m, uni(res(m, c)), cerca, tipo);
}
/* Pierna: pantalón negro estrecho, bota negra hasta media caña con la banda gris en el tobillo */
export function piernaLaia(g: CanvasRenderingContext2D, cad: V, rod: V, tob: V, punta: V, cerca: boolean): void {
  const base = cerca ? LAI.pantalon : LAI.pantalonS, sombra = cerca ? LAI.pantalonS : "#141317";
  miembro(g, cad, rod, 3.3, 2.7, base, sombra, cerca ? LAI.pantalonL : null);
  const caña = lerp(rod, tob, 0.55);
  miembro(g, rod, caña, 2.7, 2.5, base, sombra, null);
  miembro(g, caña, tob, 2.6, 2.4, cerca ? LAI.bota : "#18171b", "#141317", cerca ? LAI.botaL : null);
  // la banda gris en el tobillo
  const d = uni(res(tob, rod)), n: V = [-d[1], d[0]], b = lerp(caña, tob, 0.7);
  linea(g, ...sum(b, por(n, -2.6)), ...sum(b, por(n, 2.6)), cerca ? LAI.banda : LAI.bandaS, 2);
  // el pie: punta algo afilada, tacón corto
  const dp = uni(res(punta, tob)), np: V = [-dp[1], dp[0]];
  poligono(g, [sum(tob, por(np, -2.2)), sum(tob, por(dp, -1.6)), sum(punta, por(np, -1)), sum(punta, por(dp, 1)), sum(punta, por(np, 1.2)), sum(tob, por(np, 2.4))], cerca ? LAI.bota : "#18171b");
  if (cerca) linea(g, ...sum(tob, por(np, -1)), ...sum(punta, por(np, -0.6)), LAI.botaL, 1);
}

/* ---------- Torso: chaleco a cuadros sobre la camisa, gargantilla, cinturón ---------- */
export function torsoLaia(g: CanvasRenderingContext2D, N: V, W: V, C: V): void {
  const d1 = uni(res(W, N)), n1: V = [-d1[1], d1[0]], d2 = uni(res(C, W)), n2: V = [-d2[1], d2[0]];
  // delgado: hombros estrechos, cintura fina
  const T = (p: V, n: V, k: number): V => sum(p, por(n, k));
  const contornoT = [T(N, n1, 4.6), T(W, n1, 3.6), T(C, n2, 4.2), T(C, n2, -4.2), T(W, n1, -3.6), T(N, n1, -4.6)];
  poligono(g, contornoT, LAI.chaleco);
  // sombra en la espalda (el lado de -n, hacia atrás al mirar a la derecha)
  poligono(g, [T(N, n1, -1), T(W, n1, -0.6), T(C, n2, -1), T(C, n2, -4.2), T(W, n1, -3.6), T(N, n1, -4.6)], LAI.chalecoS);
  // cuadros: dos líneas finas en cada sentido
  for (const k of [0.33, 0.66]) linea(g, ...lerp(T(N, n1, 4), T(N, n1, -4), k), ...lerp(T(C, n2, 3.6), T(C, n2, -3.6), k), LAI.chalecoL, 1);
  for (const k of [0.3, 0.62]) { const a = lerp(N, C, k); linea(g, ...sum(a, por(n1, 3.8)), ...sum(a, por(n1, -3.8)), LAI.chalecoS, 1); }
  // la camisa asoma en pico bajo el cuello, con la gargantilla
  const cuello = sum(N, por(d1, 0.6));
  poligono(g, [T(cuello, n1, 2.6), T(lerp(N, W, 0.55), n1, 1.4), T(cuello, n1, -0.6)], LAI.camisa);
  linea(g, ...T(cuello, n1, 2.2), ...T(cuello, n1, -1), LAI.gargantilla, 1);
  // cinturón con su hebilla
  linea(g, ...T(C, n2, 4.2), ...T(C, n2, -4.2), LAI.pantalonS, 2);
  rect(g, Math.round(T(C, n2, 2.6)[0]), Math.round(T(C, n2, 2.6)[1]) - 1, 2, 2, LAI.banda);
}

/* ---------- Abrigo largo ----------
   Cae de los hombros hasta las rodillas, abierto por delante. Va por detrás del cuerpo (la espalda y los faldones); por
   delante solo se ve el borde del lado cercano (abrigoDelante). vuelo: hacia dónde se van los faldones (inercia). */
export function abrigoLaia(g: CanvasRenderingContext2D, N: V, _W: V, C: V, vuelo: V = [0, 0]): void {
  const ax = uni(res(C, N)), bk: V = [-ax[1], ax[0]], L = Math.hypot(C[0] - N[0], C[1] - N[1]);
  const P = (b: number, a: number, v = 0): V => sum(sum(sum(N, por(bk, b)), por(ax, a)), por(vuelo, v));
  // los faldones bajan hasta un poco por encima de la rodilla y se abren hacia atrás con el vuelo
  // (casi hasta la rodilla, como en las referencias: abierto y con vuelo)
  const borde = curvaSuave([P(-5, -0.5), P(5.4, -0.5), P(6.6, L * 0.5, 0.1), P(7, L * 1.0, 0.35), P(9.4, L * 1.55, 0.75), P(5.4, L * 1.85, 1), P(-0.6, L * 1.78, 0.9), P(-5, L * 1.55, 0.65), P(-6, L * 1.0, 0.25), P(-5.4, L * 0.45, 0.05)], 4);
  poligono(g, borde, LAI.abrigo);
  // la cara de dentro del faldón de atrás, en sombra, y un pliegue
  poligono(g, curvaSuave([P(1, L * 0.95, 0.3), P(7, L * 1.0, 0.35), P(9.4, L * 1.55, 0.75), P(5.4, L * 1.85, 1), P(1.6, L * 1.6, 0.75)], 3), LAI.abrigoS);
  linea(g, ...P(3.6, L * 0.5, 0.1), ...P(6.6, L * 1.6, 0.8), LAI.abrigoS, 1);
  linea(g, ...P(-2, L * 0.9, 0.25), ...P(-3.4, L * 1.6, 0.7), LAI.abrigoL, 1);
}
/* El borde delantero del abrigo, sobre el pecho, en el lado de la cámara: la solapa cae del hombro a la cadera */
export function abrigoDelante(g: CanvasRenderingContext2D, N: V, W: V, C: V, vuelo: V = [0, 0]): void {
  const d1 = uni(res(W, N)), n1: V = [-d1[1], d1[0]], d2 = uni(res(C, W)), n2: V = [-d2[1], d2[0]];
  const a = sum(N, por(n1, 3.4)), b = sum(W, por(n1, 3.8)), c = sum(sum(C, por(n2, 4.6)), por(vuelo, 0.3));
  const e = sum(sum(C, por(n2, 6)), sum(por(d2, 6), por(vuelo, 0.6)));
  poligono(g, [sum(a, por(n1, 2)), a, b, c, e, sum(e, por(n2, 1.6)), sum(c, por(n2, 2.4)), sum(b, por(n1, 2.4))], LAI.abrigo);
  linea(g, ...a, ...c, LAI.abrigoL, 1);
}
/* El cuello de piel gris, mullido, por encima de los hombros y la nuca */
export function cuelloPiel(g: CanvasRenderingContext2D, N: V, inc: number): void {
  const d: V = [Math.cos(inc), Math.sin(inc)];
  const atras: V = [-d[0], -d[1]];
  const cen = sum(N, por(atras, 1.2));
  poligono(g, curvaSuave([sum(cen, [-6.4, 1.6]), sum(cen, [-5.6, -2.8]), sum(cen, [-2, -4.4]), sum(cen, [2.4, -3.6]), sum(cen, [5.6, -1]), sum(cen, [5, 2.4]), sum(cen, [0, 3.4]), sum(cen, [-4.4, 3.4])], 3), LAI.piel_);
  // mechones sueltos y sombra de abajo
  for (const [x, y] of [[-6.4, -0.6], [-4.4, -3.8], [3.6, -3.2], [5.8, 0.6]] as V[]) rect(g, Math.round(cen[0] + x), Math.round(cen[1] + y), 1, 1, LAI.pielCL);
  linea(g, ...sum(cen, [-4.6, 2.8]), ...sum(cen, [4.4, 2]), LAI.pielCS, 1);
  linea(g, ...sum(cen, [-3, -1.6]), ...sum(cen, [-1.2, 0.6]), LAI.pielCS, 1);
  linea(g, ...sum(cen, [1.6, -2]), ...sum(cen, [3, 0.4]), LAI.pielCS, 1);
}

/* ---------- Cabeza y pelo ---------- */
export interface CaraLaia {
  ojo?: "abierto" | "entorna" | "cerrado" | "abierto_mucho";
  boca?: "seria" | "dientes" | "o" | "mueca";
  sudor?: boolean;
}
/* Cabeza de tres cuartos mirando hacia delante (+x), como en las referencias. piv: centro de la cara. inc: inclinación
   (radianes, + mira abajo). Se ve un óvalo de cara pálido con el ojo de delante (negro, almendrado, sin iris) y la boca
   pequeña; el flequillo cae de lado y tapa el otro ojo (rehecha el 24-dic-2026: de perfil estricto la cara era una tira
   estrecha con la barbilla en pico, partida por el flequillo). La melena larga va aparte (melenaLaia). */
export function cabezaLaia(g: CanvasRenderingContext2D, piv: V, inc: number, cara: CaraLaia = {}): void {
  const d: V = [Math.cos(inc), Math.sin(inc)], u: V = [d[1], -d[0]];
  const P = (a: number, b: number): V => sum(sum(piv, por(d, a)), por(u, b));
  // el pelo de detrás de la cabeza (la nuca y el lado de atrás, por detrás de la oreja)
  poligono(g, curvaSuave([P(-7.4, 2), P(-6.6, 6.6), P(-1, 8.8), P(2, 6), P(-2.6, -2), P(-6.4, -6.2), P(-7.6, -2)], 3), LAI.peloS);
  // el óvalo de la cara: ancho, con la barbilla suave
  poligono(g, curvaSuave([P(-2.6, 5.2), P(4.6, 5.6), P(6.6, 2.4), P(6.4, -1.4), P(5, -4.4), P(2.8, -6.2), P(0, -5.8), P(-2.4, -3.4), P(-3.4, 1)], 3), LAI.piel);
  // sombra bajo la barbilla y en el lado de atrás
  poligono(g, [P(-3.4, 1), P(-2.4, -3.4), P(0, -5.8), P(-0.6, -3), P(-2, 0.4)], LAI.pielS);
  // la oreja, algo puntiaguda, asoma entre el pelo por detrás
  poligono(g, [P(-4.8, -0.6), P(-3.2, -2.2), P(-2.6, 1), P(-4.2, 2.8)], LAI.piel);
  rect(g, Math.round(P(-3.6, 0.2)[0]), Math.round(P(-3.6, 0.2)[1]), 1, 1, LAI.pielS);
  // el ojo de delante: negro, almendrado y grande, con un punto de luz; entornado, más fino y con el párpado marcado
  const ojo = cara.ojo ?? "abierto";
  if (ojo === "cerrado") linea(g, ...P(1.6, 0.6), ...P(5, 1), LAI.ojo, 1);
  else {
    const alto = ojo === "abierto_mucho" ? 2.6 : ojo === "entorna" ? 1.3 : 2;
    poligono(g, [P(1.2, 0.6), P(2.6, 0.6 + alto * 0.75), P(4.4, 0.6 + alto), P(5.4, 1.4), P(4.4, 0.2 - alto * 0.3), P(2.4, -0.4)], LAI.ojo);
    if (ojo === "entorna") linea(g, ...P(1.4, 1 + alto), ...P(5.2, 1.8 + alto * 0.4), LAI.pielS, 1);
    const b = P(4, 0.2 + alto * 0.7);
    rect(g, Math.round(b[0]), Math.round(b[1]), 1, 1, LAI.ojoL);
  }
  // la boca pequeña: una línea corta y seria; los dientes apretados al hacer fuerza; una o pequeña del susto
  const boca = cara.boca ?? "seria";
  if (boca === "seria") linea(g, ...P(3.2, -3.4), ...P(4.8, -3.2), LAI.pielS, 1);
  else if (boca === "mueca") linea(g, ...P(3, -3.2), ...P(5, -3.6), LAI.pielS, 1);
  else if (boca === "o") rect(g, Math.round(P(4, -3.4)[0]), Math.round(P(4, -3.4)[1]), 1, 1, "#7a3a3c");
  else { linea(g, ...P(3, -3.2), ...P(5.2, -3.2), LAI.camisa, 1); linea(g, ...P(3, -4), ...P(5, -4), LAI.pielS, 1); }
  if (cara.sudor) rect(g, Math.round(P(5.6, 3)[0]), Math.round(P(5.6, 3)[1]), 1, 2, "#a8dcff");
  // el casquete del pelo, liso, con la raya de luz
  poligono(g, curvaSuave([P(-7.6, 1.6), P(-6.8, 6.8), P(-2.4, 9.4), P(3, 9.2), P(6.6, 6.4), P(7.2, 3.8), P(5, 4.8), P(1.6, 5.4), P(-2.6, 4.6), P(-4.4, 1.2)], 3), LAI.pelo);
  linea(g, ...P(-4.8, 7.4), ...P(2.6, 8.4), LAI.peloL, 1);
  // el flequillo: cae de lado sobre el ojo de atrás y la mitad de atrás de la cara, hasta la mejilla, sin cortar el
  // ojo de delante
  poligono(g, curvaSuave([P(-1.6, 7.6), P(2.4, 6.2), P(1.4, 2.4), P(0.6, -1.6), P(-0.6, -3.6), P(-1.8, -1.2), P(-3.2, 3.4)], 3), LAI.pelo);
  linea(g, ...P(1, 5), ...P(0, -2.4), LAI.peloS, 1);
  linea(g, ...P(-1.4, 6), ...P(-2.4, 1), LAI.peloL, 1);
}
/* La melena: muy larga, lisa, hasta más abajo de la cintura, atada al final con una cinta y con la punta abierta.
   raiz: la nuca; caida: hacia dónde va (vector: por defecto, hacia abajo y algo atrás); vuelo: la inercia (se va atrás
   al correr, se pasa de largo al frenar). Va por detrás del cuerpo. */
export function melenaLaia(g: CanvasRenderingContext2D, raiz: V, largo = 30, vuelo: V = [0, 0]): void {
  const pts: V[] = [];
  for (let i = 0; i <= 5; i++) {
    const k = i / 5;
    // cae recta y, con el vuelo, se curva más cuanto más lejos de la raíz
    pts.push([raiz[0] - 4.4 * k + vuelo[0] * k * k * 1.2, raiz[1] + largo * k + vuelo[1] * k * k * 1.2]);
  }
  // ancha arriba, se afina hacia la cinta y la punta se abre un poco (sin hacer bola)
  const anchoEn = (k: number) => (k < 0.75 ? 3.8 - k * 1.8 : k < 0.86 ? 1.4 : 1.8 + (k - 0.86) * 6);
  const izq: V[] = [], der: V[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dd = uni(res(b, a)), n: V = [-dd[1], dd[0]], w = anchoEn(i / 5);
    izq.push(sum(pts[i], por(n, w))); der.push(sum(pts[i], por(n, -w)));
  }
  poligono(g, curvaSuave([...izq, ...der.reverse()], 3), LAI.pelo);
  // sombra en la cara de dentro y mechones de luz
  for (let i = 0; i + 1 < pts.length; i++) linea(g, ...sum(pts[i], [1.2, 0]), ...sum(pts[i + 1], [1, 0]), LAI.peloS, 1);
  linea(g, ...sum(pts[0], [-2.4, 1]), ...sum(pts[2], [-2, 0]), LAI.peloL, 1);
  // la cinta, cerca de la punta
  const c = lerp(pts[3], pts[4], 0.9);
  linea(g, c[0] - 2, c[1], c[0] + 2, c[1], LAI.cinta, 2);
}
export { gr as grados };
