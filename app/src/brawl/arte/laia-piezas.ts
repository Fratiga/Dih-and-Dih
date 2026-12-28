/* Brawl: las piezas de dibujo de Laia (docs/brawl/laia-animacion.md). Son suyas: la melena rubia larguísima atada al
   final con el flequillo sobre un ojo, la cara pálida con los ojos negros sin iris, el abrigo negro largo con el cuello
   de piel gris, el chaleco gris a cuadros, la camisa clara con la gargantilla, el pantalón y las botas negras con la
   banda gris, y los dos estoques. La técnica (puntos en píxeles del lienzo, mirando a la derecha; contorno al final) es
   la común de Brawl. Aspecto: docs/brawl/referencias/laia/ y assets/rosterimagenes/Laia*.png. */
import { disco, linea, poligono, rect } from "./pixel.ts";
import { miembro } from "../cuerpo/dibujo.ts";
import { curvaSuave, lerp, por, res, sum, uni } from "./torvrena-fuerte.ts";
import type { V } from "./torvrena-fuerte.ts";
import { cabezaPixelLaia } from "./laia-cabezas.ts";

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
  pantalon: "#32303a", pantalonS: "#211f27", pantalonL: "#56525f",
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
/* ---------- Ballesta de mano (27-dic-2026, en lugar de la honda) ----------
   Pequeña, de una mano: culata de madera a lo largo de ang, el arco de metal delante, la cuerda y, si está cargada, el
   virote encima. m: la mano (empuña la culata por detrás). Devuelve la punta del virote o del arco. */
export function ballestaLaia(g: CanvasRenderingContext2D, m: V, ang: number, cargada = true): V {
  const d: V = [Math.cos(ang), Math.sin(ang)], n: V = [-d[1], d[0]];
  const E = (x: number, y: number): V => sum(sum(m, por(d, x)), por(n, y));
  linea(g, ...E(-2, 0.6), ...E(7, 0.6), "#4a3222", 2);                // la culata, en sombra por debajo
  linea(g, ...E(-2, -0.2), ...E(7, -0.2), "#7a5436", 1);              // y con luz por encima
  linea(g, ...E(5, -4.5), ...E(7.5, 0), "#5c5864", 1);                // el arco de metal
  linea(g, ...E(7.5, 0), ...E(5, 4.5), "#5c5864", 1);
  const tensa = cargada ? 2 : 4.6;                                    // la cuerda: tensa atrás o suelta junto al arco
  linea(g, ...E(5, -4.5), ...E(tensa, 0), "#d8d0c0", 1);
  linea(g, ...E(tensa, 0), ...E(5, 4.5), "#d8d0c0", 1);
  if (!cargada) return E(7.5, 0);
  linea(g, ...E(2, -1.2), ...E(9, -1.2), "#c9a46a", 1);               // el virote
  rect(g, Math.round(E(9.6, -1.2)[0]), Math.round(E(9.6, -1.2)[1]), 1, 1, LAI.hoja);
  return E(9.6, -1.2);
}
/* ---------- Vaina del estoque ----------
   Cuelga de la cadera hacia atrás y abajo. cadera: donde va colgada; llena: con el estoque dentro (asoma la empuñadura con
   su guarda de lazo); si no, vacía. ang: hacia dónde va (radianes; por defecto, atrás y abajo). */
export function vainaLaia(g: CanvasRenderingContext2D, cadera: V, llena: boolean, ang = gr(152)): void {
  const d: V = [Math.cos(ang), Math.sin(ang)], n: V = [-d[1], d[0]];
  const E = (x: number, y: number): V => sum(sum(cadera, por(d, x)), por(n, y));
  poligono(g, [E(0, -1), E(16, -0.8), E(18, 0), E(16, 0.8), E(0, 1)], LAI.mango);
  linea(g, ...E(1, -0.4), ...E(15, -0.3), "#4a3a44", 1);
  linea(g, ...E(0.4, -1.2), ...E(0.4, 1.2), LAI.guardaS, 1);
  rect(g, Math.round(E(17, 0)[0]), Math.round(E(17, 0)[1]), 1, 1, LAI.guardaS);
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

/* ---------- Torso: de tres cuartos, con el abrigo abierto ----------
   El pecho mira a la cámara en tres cuartos, como el resto del elenco (24-dic-2026, el usuario: «el resto no está tan de
   perfil»). El abrigo cubre los hombros y los costados; por la abertura, en medio, se ven el chaleco gris a cuadros, la
   camisa en pico con la gargantilla y el cinturón. f: hacia delante (la cara), perpendicular al tronco. */
export function torsoLaia(g: CanvasRenderingContext2D, N: V, W: V, C: V): void {
  const d1 = uni(res(W, N)), f1: V = [d1[1], -d1[0]], d2 = uni(res(C, W)), f2: V = [d2[1], -d2[0]];
  const T = (p: V, f: V, k: number): V => sum(p, por(f, k));
  // el tronco entero, con el abrigo: hombros anchos, cintura fina
  // (25-dic-2026, «demasiado de perfil»: casi de pecho, como en las referencias; el chaleco queda en el centro)
  poligono(g, [T(N, f1, 7.2), T(W, f1, 5.4), T(C, f2, 5.8), T(C, f2, -5.6), T(W, f1, -5.6), T(N, f1, -7.6)], LAI.abrigo);
  // el costado de atrás, en sombra (estrecho: se ve sobre todo el pecho)
  poligono(g, [T(N, f1, -5.4), T(W, f1, -4.2), T(C, f2, -4.4), T(C, f2, -5.6), T(W, f1, -5.6), T(N, f1, -7.6)], LAI.abrigoS);
  // la abertura: el chaleco entre las dos solapas, en el centro del pecho
  const vest = [T(N, f1, 3.8), T(W, f1, 3.4), T(C, f2, 3.6), T(C, f2, -3), T(W, f1, -2.8), T(N, f1, -3)];
  poligono(g, vest, LAI.chaleco);
  poligono(g, [T(N, f1, -1.6), T(W, f1, -1.6), T(C, f2, -1.8), T(C, f2, -3), T(W, f1, -2.8), T(N, f1, -3)], LAI.chalecoS);
  // los cuadros del chaleco
  for (const k of [0.3, 0.55, 0.8]) linea(g, ...lerp(T(N, f1, 3), T(N, f1, -2.6), k), ...lerp(T(C, f2, 3), T(C, f2, -2.6), k), LAI.chalecoL, 1);
  for (const k of [0.38, 0.7]) { const a = lerp(N, C, k); linea(g, ...sum(a, por(f1, 3)), ...sum(a, por(f1, -2.6)), LAI.chalecoS, 1); }
  // la camisa en pico bajo el cuello y la gargantilla
  const cuello = sum(N, por(d1, 0.4));
  poligono(g, [T(cuello, f1, 2.6), T(lerp(N, W, 0.55), f1, 0.2), T(cuello, f1, -2.2)], LAI.camisa);
  linea(g, ...T(cuello, f1, 2), ...T(cuello, f1, -1.8), LAI.gargantilla, 1);
  // los bordes de las solapas, con su filo de luz
  linea(g, ...T(N, f1, 3.6), ...T(C, f2, 3.6), LAI.abrigoL, 1);
  linea(g, ...T(N, f1, -2.8), ...T(C, f2, -3), LAI.abrigoL, 1);
  // el cinturón, por la abertura, con la hebilla
  linea(g, ...T(C, f2, 3.4), ...T(C, f2, -2.8), LAI.pantalonS, 2);
  rect(g, Math.round(T(C, f2, 0.4)[0]), Math.round(T(C, f2, 0.4)[1]) - 1, 2, 2, LAI.banda);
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
/* El faldón de delante: desde la cadera, por el lado de delante, cae por delante del muslo hasta casi la rodilla (el
   abrigo abierto). Antes de esta pieza el borde salía, por error, en la espalda. */
export function abrigoDelante(g: CanvasRenderingContext2D, N: V, W: V, C: V, vuelo: V = [0, 0]): void {
  const d2 = uni(res(C, W)), f2: V = [d2[1], -d2[0]], L = Math.hypot(C[0] - N[0], C[1] - N[1]);
  const a = sum(C, por(f2, 4.8)), b = sum(C, por(f2, 2.6));
  const pie = (k: number, v: number): V => sum(sum(a, por(d2, L * k)), por(vuelo, v));
  poligono(g, curvaSuave([sum(a, por(f2, 0.4)), pie(0.45, 0.25), sum(pie(0.75, 0.5), por(f2, 0.8)), sum(pie(0.72, 0.5), por(f2, -3.4)), sum(b, por(d2, L * 0.3))], 3), LAI.abrigo);
  linea(g, ...sum(a, por(f2, 0.2)), ...sum(pie(0.7, 0.5), por(f2, 0.6)), LAI.abrigoL, 1);
}
/* El cuello de piel gris, mullido, de hombro a hombro y por detrás de la nuca; baja un poco por las solapas */
export function cuelloPiel(g: CanvasRenderingContext2D, N: V, inc: number): void {
  const d: V = [Math.cos(inc), Math.sin(inc)];
  const cen = sum(N, por(d, -0.6));
  const P = (x: number, y: number): V => sum(cen, [x * 1.15, y]);
  poligono(g, curvaSuave([P(-7.4, 1.6), P(-6.8, -2.6), P(-3, -4.6), P(1.6, -4), P(5.6, -2), P(6.6, 1), P(5, 4.4), P(3.2, 2.2), P(0, 2.6), P(-3, 3.2), P(-6, 4)], 3), LAI.piel_);
  // mechones sueltos en el borde y sombra por dentro
  for (const [x, y] of [[-7.6, 0], [-5.6, -3.6], [-1, -4.6], [3.6, -3.2], [6.6, -0.4], [5.6, 3.8]] as V[]) rect(g, Math.round(cen[0] + x * 1.15), Math.round(cen[1] + y), 1, 1, LAI.pielCL);
  linea(g, ...P(-5.4, 2.8), ...P(-0.6, 1.8), LAI.pielCS, 1);
  linea(g, ...P(1.2, 1.6), ...P(4.2, 3), LAI.pielCS, 1);
  linea(g, ...P(-3.4, -2.2), ...P(-2, 0.4), LAI.pielCS, 1);
  linea(g, ...P(2.6, -2.4), ...P(3.8, -0.2), LAI.pielCS, 1);
}

/* ---------- Cabeza y pelo ---------- */
export interface CaraLaia {
  ojo?: "abierto" | "entorna" | "cerrado" | "abierto_mucho";
  boca?: "seria" | "dientes" | "o" | "mueca";
  sudor?: boolean;
  verdadera?: boolean;   // su forma de cambiante: otra cabeza (pelo blanco corto, ojos negros grandes)
  atras?: boolean;       // la cabeza vuelta hacia atrás (se pinta reflejada)
}
/* Cabeza de tres cuartos mirando hacia delante (+x), como en las referencias. piv: centro de la cara. inc: inclinación
   (radianes, + mira abajo). Se ve un óvalo de cara pálido con el ojo de delante (negro, almendrado, sin iris) y la boca
   pequeña; el flequillo cae de lado y tapa el otro ojo (rehecha el 24-dic-2026: de perfil estricto la cara era una tira
   estrecha con la barbilla en pico, partida por el flequillo). La melena larga va aparte (melenaLaia). */
/* La cabeza: desde el 25-dic-2026 es un mapa de píxeles dibujado a mano (arte/laia-cabezas.ts). Las cabezas hechas con
   polígonos se descartaron: la cara no tenía una perspectiva coherente y el flequillo parecía puesto encima. */
export function cabezaLaia(g: CanvasRenderingContext2D, piv: V, inc: number, cara: CaraLaia = {}): void {
  cabezaPixelLaia(g, piv, inc, cara);
}
/* La melena: larga, lisa y suelta, como una cortina que nace de toda la parte de atrás de la cabeza y cae por la espalda
   hasta más abajo de la cintura; solo la punta va atada con una cinta (24-dic-2026, el usuario: «parece cola de caballo,
   no es la idea»: antes salía de un punto de la nuca como un tubo estrecho). cab: centro de la cabeza; inc: su
   inclinación (radianes); vuelo: la inercia (se va atrás al correr, se pasa de largo al frenar). Va por detrás del
   cuerpo; la cabeza se dibuja encima. */
export function melenaLaia(g: CanvasRenderingContext2D, cab: V, inc: number, largo = 30, vuelo: V = [0, 0], ondula = 0): void {
  const d: V = [Math.cos(inc), Math.sin(inc)], u: V = [d[1], -d[0]];
  const H = (a: number, b: number): V => sum(sum(cab, por(d, a)), por(u, b));
  // (25-dic-2026, «algo raro en su pelo»: era un bloque liso de borde recto, que se ve tieso. Ahora son mechones sueltos,
  // cada uno con su onda y su ancho, que se juntan en la cinta y se abren en la punta)
  // el eje: arranca en medio de la parte de atrás de la cabeza y cae, algo hacia atrás, con la inercia
  const ini = H(-4.6, 1);
  // ondula (28-dic-2026, para que tenga vida como la capa de Darian): una onda que baja por la melena con el tiempo, nada en
  // la raíz y más en la punta
  const onda = (k: number) => Math.sin(ondula - k * 3.2) * 1.7 * k * k;
  const eje = (k: number): V => [ini[0] - 3.4 * k + vuelo[0] * k * k * 1.2 + onda(k), ini[1] + largo * k + vuelo[1] * k * k * 1.2 + onda(k) * 0.3];
  const nor = (k: number): V => { const a = eje(Math.max(0, k - 0.04)), b = eje(Math.min(1, k + 0.04)), dd = uni(res(b, a)); return [-dd[1], dd[0]]; };
  // ancha como la cabeza arriba, se estrecha hasta la cinta y se abre en la punta
  const anchoEn = (k: number) => (k < 0.82 ? 5.6 - k * 3 : k < 0.88 ? 2 : 2 + (k - 0.88) * 14);
  const N = 10, K = (i: number) => i / N;
  // el fondo, en sombra: es lo que se ve entre mechón y mechón; el borde ondula un poco
  const izq: V[] = [], der: V[] = [];
  for (let i = 0; i <= N; i++) {
    const k = K(i), n = nor(k), w = anchoEn(k), o = Math.sin(k * 9) * 0.5 * (1 - k);
    izq.push(sum(eje(k), por(n, w + o))); der.push(sum(eje(k), por(n, -w + o)));
  }
  poligono(g, curvaSuave([H(-1, 7.6), ...izq, ...der.reverse(), H(-6.8, 3)], 3), LAI.peloS);
  // tres mechones encima, cada uno con su onda, su ancho y su punta
  const MECHONES = [
    { o: 0.5, w: 0.5, fase: 0.6, fin: 1, color: LAI.pelo },
    { o: -0.48, w: 0.46, fase: 2.4, fin: 0.94, color: LAI.pelo },
    { o: 0, w: 0.4, fase: 4.4, fin: 0.98, color: LAI.peloL },
  ];
  for (const m of MECHONES) {
    const a: V[] = [], b: V[] = [];
    for (let i = 0; i <= N; i++) {
      const k = K(i) * m.fin, n = nor(k), w = anchoEn(k);
      // junto a la cinta los mechones se juntan en el centro; en la punta se vuelven a separar
      const junta = k > 0.78 && k < 0.92 ? 0.15 : 1;
      const c = sum(eje(k), por(n, m.o * w * 0.55 * junta + Math.sin(k * 7 + m.fase + ondula * 0.8) * 0.6));
      const ancho = Math.max(0.5, w * m.w * (k > 0.9 ? 0.7 : 1) * (m.color === LAI.peloL ? 0.55 : 1));
      a.push(sum(c, por(n, ancho))); b.push(sum(c, por(n, -ancho)));
    }
    poligono(g, curvaSuave([...a, ...b.reverse()], 2), m.color);
  }
  // la cinta, donde se juntan
  const c = eje(0.85), nc = nor(0.85);
  linea(g, ...sum(c, por(nc, -2.2)), ...sum(c, por(nc, 2.2)), LAI.cinta, 2);
}
export { gr as grados };
