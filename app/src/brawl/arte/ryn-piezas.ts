/* Brawl: las piezas de dibujo de Ryn Feycrown (docs/brawl/ryn-animacion.md). Son suyas: el pelo largo y ondulado con
   mechas claras, las orejas largas de eladrin con pendientes, los ojos ámbar, los piercings de la ceja y el labio, la
   gargantilla con anilla, el corpiño de mangas abullonadas, la falda larga (tela, como la de Torvrena), las mangas
   largas y sueltas, la daga y el laúd. La técnica (puntos en píxeles del lienzo, mirando a la derecha; contorno al
   final) es la común de Brawl. Aspecto: assets/rosterimagenes (Ryn.png, Rynpick.png) y el fanart de su ropa,
   assets/fanarts/la_ryn_y_su_nueva_ropita.png. */
import { disco, linea, poligono, rect } from "./pixel.ts";
import { miembro } from "../cuerpo/dibujo.ts";
import { curvaSuave, lerp, por, res, sum, uni } from "./torvrena-fuerte.ts";
import type { V } from "./torvrena-fuerte.ts";

/* ---------- Paleta: una por estación ----------
   La estación del Paso feérico es una por partida y se elige con la paleta (docs/brawl/ryn-kit.md). Otoño es la del
   fanart. Valores separados: piel clara, pelo bastante más oscuro, el corpiño cálido contra la falda fría. */
const OTONO = {
  // morena cálida, como en los fanarts a color (24-dic-2026: «ryn es más morenita»)
  piel: "#d39a6e", pielS: "#ad7550", pielL: "#e6b48a", rubor: "#c97866",
  // castaño oscuro con mechas más claras y la mecha crema que le cae por la cara (referencias del 24-dic-2026)
  pelo: "#4d3427", peloS: "#2f1f18", peloL: "#7d604c", mecha: "#eee0c4", mechaS: "#c4b294",
  ojo: "#e69a2e", ojoS: "#4a2a10", blanco: "#fbf5ea", ceja: "#2e1c14", labio: "#8e4a3c",
  corpino: "#f5ae55", corpinoS: "#cf8634", corpinoL: "#ffd08c", banda: "#5c7a2c", bandaS: "#3f5720",
  falda: "#5e8a5a", faldaS: "#40643d", faldaL: "#7fa677",
  manga: "#9fb8a2", mangaS: "#7a937d", mangaL: "#c2d6c4",
  zapato: "#6a4430", zapatoS: "#46291b",
  plata: "#dde1e6", plataS: "#9ba1ab",
  hoja: "#d3d9e2", hojaS: "#8b929e", empuno: "#6c3b28",
  madera: "#b8783b", maderaS: "#7c4e22", maderaL: "#d89a5c", cuerda: "#efe6cc",
  glamour: "#ffd6ec", glamourL: "#fff6fb", oro: "#f4cf6a",
};
type PaletaRyn = typeof OTONO;
export const RYN: PaletaRyn = { ...OTONO };
/* invierno, primavera y verano: el mismo corte, otros colores (el pelo se aclara en invierno y se enrojece en verano) */
const ESTACIONES: Partial<PaletaRyn>[] = [
  {},
  { pelo: "#7d7b86", peloS: "#55525e", peloL: "#d8dbe6", ojo: "#8fd3ff", ojoS: "#4a8fbf", corpino: "#b9d3ec", corpinoS: "#86a8cb", corpinoL: "#e2eefa", banda: "#3e5878", bandaS: "#2a3d55", falda: "#3d5276", faldaS: "#2a3a57", faldaL: "#5a7099", manga: "#e6edf3", mangaS: "#b8c4cf", mangaL: "#ffffff", glamour: "#d8f2ff", oro: "#cfe8ff" },
  { pelo: "#7a4f3e", peloS: "#55352a", peloL: "#d9a2a0", ojo: "#7fcf6a", ojoS: "#4a8a3a", corpino: "#f4a6bd", corpinoS: "#d07a95", corpinoL: "#ffd0dd", banda: "#4f9a5a", bandaS: "#357040", falda: "#8fc27a", faldaS: "#68985a", faldaL: "#b3dd9c", manga: "#cfeccb", mangaS: "#a5c9a1", mangaL: "#ecfbe9", glamour: "#ffe0ef" },
  { pelo: "#8a3f2a", peloS: "#5e2618", peloL: "#e08a4e", ojo: "#ffb02e", ojoS: "#c06a10", corpino: "#f6d24c", corpinoS: "#d4a92c", corpinoL: "#fff09a", banda: "#b8402c", bandaS: "#82291b", falda: "#c4482e", faldaS: "#8e2f1c", faldaL: "#e46a46", manga: "#f7c48a", mangaS: "#d49a5e", mangaL: "#ffe2bd", glamour: "#ffe6b8", oro: "#ffd27a" },
];
export const NOMBRES_ESTACION = ["otoño", "invierno", "primavera", "verano"] as const;
export function usarPaletaR(i: number): void { Object.assign(RYN, OTONO, ESTACIONES[((i % 4) + 4) % 4]); }

/* ---------- Pelo, orejas y cara ----------
   Cabeza de perfil o tres cuartos mirando hacia delante (+x). piv: centro de la cara. inc: inclinación (radianes, +
   mira abajo). pelo: hacia dónde se va la melena (inercia, en el marco de la cabeza). */
export interface CaraRyn {
  ojos?: "abiertos" | "entornados" | "cerrados";
  ceno?: boolean;                                         // el ceño del retrato de elegirla
  boca?: "seria" | "sonrisa" | "orden" | "o";             // orden: la boca abierta al soltar la palabra
  rubor?: boolean;
}
/* La cabeza un poco más grande que el resto (24-dic-2026): Ryn mide 1,49 m y el cuerpo se encoge (ryn-orden.ts,
   ESTATURA) pero la cabeza no, así que queda proporcionalmente mayor, como en una persona bajita, y la cara se lee
   mejor a tamaño real */
const K_CABEZA = 1.04;   // 1,12 al principio: con el pelo voluminoso se veía cabezona (25-dic-2026)
const marco = (piv: V, inc: number) => {
  const d: V = [Math.cos(inc), Math.sin(inc)], u: V = [d[1], -d[0]];
  return { d, u, H: (a: number, b: number): V => sum(sum(piv, por(d, a * K_CABEZA)), por(u, b * K_CABEZA)) };
};
/* La melena de atrás: una masa larga y ondulada desde la coronilla hasta media espalda, por detrás del cuerpo. Las
   ondas del borde se mueven con el tiempo y la inercia la arrastra. */
let tiempoPelo = 0;
export function usarTiempoR(t: number): void { tiempoPelo = t; }
export function peloAtras(g: CanvasRenderingContext2D, piv: V, inc: number, vuelo: V = [0, 0], largo = 1): void {
  const { H } = marco(piv, inc);
  /* Muy larga (por los muslos) y voluminosa. Para que no se vea tiesa (25-dic-2026): ondas en S a lo largo de toda la
     melena, la inercia que crece hacia abajo (la punta se va mucho más que la raíz) y el final abierto en varios
     mechones en punta, no un bloque. Las ondas se mueven con el tiempo. */
  const L = largo;
  const ola = (y: number, fase: number) => Math.sin(y * 0.32 + fase + tiempoPelo / 11) * 1.7;
  const arrastre = (t: number): V => [vuelo[0] * Math.pow(t, 1.4) * 2, vuelo[1] * Math.pow(t, 1.4) * 1.4];
  const ys = [10, 9.4, 6, 1, -5, -10, -15, -20, -25, -29];
  const xs = [-1, -7, -10.4, -12, -12.6, -12.2, -12.8, -12.4, -12.8, -11.6];
  const atras: V[] = ys.map((y, k) => {
    const t = k / (ys.length - 1);
    return sum(H(xs[k] + (k > 2 ? ola(y, 0) : 0), y * (y < 0 ? L : 1)), arrastre(t));
  });
  // el final, abierto en cuatro mechones en punta
  const fin = (x: number, y: number, t: number) => sum(H(x + ola(y, 0.6), y * L), arrastre(t));
  // la melena tiene su ancho real: sigue por detrás de todo el cuerpo hasta el otro lado de la espalda (25-dic-2026:
  // era una franja estrecha que el cuerpo disimulaba, y al moverse asomaba delgada)
  const puntas: V[] = [fin(-12.6, -33, 1.05), fin(-10.4, -30.5, 1), fin(-8.6, -34.5, 1.05), fin(-6.4, -31, 1), fin(-4.2, -34, 1), fin(-2, -30.5, 0.98), fin(0.2, -33.5, 0.98), fin(2, -30, 0.95)];
  const ysD = [-27, -22, -17, -12, -7, -3, 1, 3.5], xsD = [2.6, 2, 2.8, 2.2, 2.6, 2.2, 1.8, 2.5];
  const delante: V[] = ysD.map((y, k) => {
    const t = 1 - k / (ysD.length - 1);
    return sum(H(xsD[k] + (k < 5 ? ola(y, 1.4) * 0.7 : 0), y * (y < 0 ? L : 1)), arrastre(t * 0.9));
  });
  const contorno = curvaSuave([...atras, ...puntas, ...delante], 3);
  const centro = sum(H(-5, -10), arrastre(0.5));
  for (let k = 0; k < contorno.length; k++) poligono(g, [centro, contorno[k], contorno[(k + 1) % contorno.length]], RYN.peloS);
  // la cara de fuera, con su volumen
  const fuera = curvaSuave([...atras, ...puntas.slice(0, 3)], 3);
  for (let k = 0; k + 1 < fuera.length; k++) poligono(g, [lerp(centro, fuera[k], 0.42), fuera[k], fuera[k + 1], lerp(centro, fuera[k + 1], 0.42)], RYN.pelo);
  // las mechas claras siguen las ondas hasta las puntas
  for (const [x, fase, hasta] of [[-10.4, 0.2, 2], [-8, 0.5, 4]] as [number, number, number][]) {
    const m: V[] = [];
    for (let y = 6; y >= -28; y -= 4) { const t = (6 - y) / 34; m.push(sum(H(x + ola(y, fase) * 0.9, y * (y < 0 ? L : 1)), arrastre(t))); }
    m.push(puntas[hasta]);
    const c = curvaSuave(m, 3);
    for (let k = 0; k + 1 < c.length; k++) linea(g, ...c[k], ...c[k + 1], RYN.peloL, 1);
  }
}
/* La cara de Ryn, de tres cuartos mirando a la derecha: once columnas (de x -4 a 6 desde el centro de la cabeza) y
   doce filas (de y -5 a 6). s piel, d piel en sombra, w blanco del ojo, a iris ámbar, p pupila, l pestaña, b ceja, m
   boca, r rubor, n sombra de la nariz, x piercing, h y k el flequillo. */
const CARA_BASE = [
  // las dos filas de arriba ya son flequillo (h pelo, k sombra de mechón): la frente queda tapada hasta las cejas
  // incline como incline la cabeza (con piel aquí se veía «frentona»)
  "hhkhhhhkhh.",
  "hkhhkhhhkhh",
  "dxbbsssbbss",
  "dxsssssssss",
  "dslllsslllss".slice(0, 11),
  "dswapsswaps",
  "dswapsswaps",
  "ddssssssnss",
  "ddrsssssrss",
  ".ddssmmsss.",
  "..ddssxss..",
  "...ddsss...",
];
export function cabezaRyn(g: CanvasRenderingContext2D, piv: V, inc: number, cara: CaraRyn = {}, pelo: V = [0, 0]): { boca: V } {
  const { H } = marco(piv, inc);
  /* De tres cuartos de frente, como Torvrena y Cassius (24-dic-2026: de perfil puro desentonaba): la cara mira a la
     cámara y un poco hacia delante, con los dos ojos enteros; la oreja de este lado sale hacia atrás y la del otro
     asoma por delante, detrás de la cara, como en los retratos con las dos orejas abiertas */
  const px = (p: V, c: string, w = 1, h = 1) => rect(g, Math.round(p[0]), Math.round(p[1]), w, h, c);
  // la cara, dibujada a mano píxel a píxel (24-dic-2026). Girando cada rasgo con la inclinación de la cabeza, a tan
  // pocos píxeles se deformaba: los ojos a distinta altura, un ojo enorme, la boca torcida. Es una plantilla recta de
  // tres cuartos mirando a la derecha; la inclinación solo la sube o la baja un píxel. Cada expresión cambia sus píxeles
  const filas = CARA_BASE.map((f) => f.split(""));
  const pon = (x: number, y: number, c: string) => { const f = filas[y + 5]; if (f && x + 4 >= 0 && x + 4 < f.length) f[x + 4] = c; };
  const ojos = cara.ojos ?? "abiertos";
  if (ojos !== "abiertos") {
    // los párpados bajan: la pestaña pasa a la fila del ojo y queda una fila de iris (entornados) o ninguna (cerrados)
    for (const x of [-2, -1, 0, 3, 4, 5]) { pon(x, -1, "s"); pon(x, 0, "l"); pon(x, 1, ojos === "cerrados" ? "s" : "s"); }
    if (ojos === "entornados") { pon(-2, 1, "w"); pon(-1, 1, "a"); pon(0, 1, "p"); pon(3, 1, "w"); pon(4, 1, "a"); pon(5, 1, "p"); }
  }
  if (cara.ceno) {
    // el ceño: las cejas bajan hacia la nariz
    pon(-2, -3, "b"); pon(-1, -3, "b"); pon(0, -2, "b"); pon(3, -2, "b"); pon(4, -3, "b"); pon(5, -3, "b");
    pon(0, -3, "s"); pon(4, -2, "s");
  }
  const boca = cara.boca ?? "seria";
  if (boca === "sonrisa") { pon(3, 3, "m"); }
  // la boca abierta: oscura con la lengua abajo (con un píxel blanco arriba parecía tener un solo diente)
  else if (boca === "orden") { for (const x of [1, 2, 3]) { pon(x, 3, "o"); pon(x, 4, "o"); } pon(2, 4, "m"); }
  else if (boca === "o") { pon(1, 4, "o"); pon(2, 4, "o"); pon(1, 3, "o"); pon(2, 3, "o"); }
  if (cara.rubor === false) { pon(-2, 3, "s"); pon(4, 3, "s"); }
  const COLOR: Record<string, string> = {
    s: RYN.piel, d: RYN.pielS, w: RYN.blanco, a: RYN.ojo, p: RYN.ojoS, l: RYN.ceja, b: RYN.pelo, m: RYN.labio,
    o: RYN.ceja, r: RYN.rubor, n: RYN.pielS, x: RYN.plata, h: RYN.pelo, k: RYN.peloS,
  };
  const x0 = Math.round(piv[0]) - 4, y0 = Math.round(piv[1]) - 5 + Math.max(-1, Math.min(1, Math.round(inc * 4)));
  filas.forEach((f, y) => f.forEach((ch, x) => { if (ch !== ".") rect(g, x0 + x, y0 + y, 1, 1, COLOR[ch]); }));
  /* El pelo de delante, rehecho con sus referencias (25-dic-2026: «se sigue viendo muy distinto»). En los dibujos el
     pelo es un volumen grande y redondo alrededor de la cabeza, más ancho que la cara por los dos lados, que cae en dos
     mechones gruesos y ondulados a ambos lados de la cara hasta el pecho; la cara queda enmarcada dentro y las orejas
     salen horizontales a través del pelo. Antes era un casquete plano con dos mechones finos como hilos. */
  const vp: V = [pelo[0] * 0.5, pelo[1] * 0.5];
  const vf: V = [Math.max(0, vp[0]), vp[1]];   // el mechón del otro lado nunca se mete en la cara
  // la coronilla: grande y redonda, con el flequillo que baja en picos hasta las cejas (la raya, del lado de allá)
  // (con menos volumen que la primera versión, que la hacía cabezona)
  poligono(g, curvaSuave([H(-8, 0), H(-8.4, 5.5), H(-6, 9.8), H(-0.5, 11.2), H(5, 10), H(7.8, 6.4), H(7.6, 3), H(7, 3.8), H(6, 2.9), H(5, 3.9), H(3.8, 2.9), H(2.6, 3.9), H(1.2, 3), H(0, 3.9), H(-1.4, 3.2), H(-3.4, 3.6), H(-5, 1.6)], 3), RYN.pelo);
  linea(g, ...H(-5.6, 8.4), ...H(-1.4, 10.2), RYN.peloL, 1);
  linea(g, ...H(-7.2, 5), ...H(-5.4, 8.8), RYN.peloL, 1);
  linea(g, ...H(5.8, 7.8), ...H(3.8, 5.6), RYN.peloS, 1);
  // la mecha crema: nace en la raya y baja barriendo la frente hacia este lado
  const mecha = curvaSuave([H(3.6, 10.4), H(1.4, 9.2), H(-1.2, 7.4), H(-3.2, 5)], 3);
  for (let k = 0; k + 1 < mecha.length; k++) linea(g, ...mecha[k], ...mecha[k + 1], RYN.mecha, 2);
  linea(g, ...H(3, 9.6), ...H(-2.6, 4.8), RYN.mechaS, 1);
  // los dos mechones que enmarcan la cara: se estrechan hasta acabar en punta (gruesos y redondos abajo, el de este
  // lado parecía un bulto colgando); el de este lado es corto, hasta la barbilla, y lleva la mecha crema
  const ondaL = (y: number) => Math.sin(y * 0.55 + tiempoPelo / 14) * 0.5;
  const mechonLado = (x0: number, x1: number, largo: number, v: V, mecha: boolean) => {
    const ys = [3.6, 0, -largo * 0.35, -largo * 0.7, -largo];
    const k = (n: number) => n / (ys.length - 1);
    const dentro = ys.map((y, n) => sum(H(x0 + ondaL(y) * (n ? 1 : 0), y), por(v, k(n))));
    // el borde de fuera se acerca al de dentro al bajar: el mechón se afila
    const fuera = ys.map((y, n) => sum(H(x1 + (x0 - x1) * k(n) * 0.75 + ondaL(y + 1.5) * (n ? 1 : 0), y), por(v, k(n)))).reverse();
    const punta = sum(H(x0 + (x1 - x0) * 0.2, -largo - 2.2), v);
    poligono(g, curvaSuave([...dentro, punta, ...fuera], 3), RYN.pelo);
    if (mecha) {
      const m = [H(x0 - 0.5, 3.6), sum(H(x0 - 0.6 + ondaL(0), 0), por(v, 0.25)), sum(H(x0 - 0.5 + ondaL(-largo * 0.35), -largo * 0.35), por(v, 0.5)), sum(H(x0 - 0.3, -largo * 0.7), por(v, 0.75))];
      for (let n = 0; n + 1 < m.length; n++) linea(g, ...m[n], ...m[n + 1], RYN.mecha, 1);
    } else linea(g, ...H((x0 + x1) / 2, 2), ...sum(H(x0 + 0.6, -largo * 0.6), por(v, 0.6)), RYN.peloS, 1);
  };
  mechonLado(-3.2, -5.6, 6, vp, true);
  mechonLado(6.2, 8.6, 10, vf, false);
  // la oreja del otro lado apunta hacia el fondo: se ve corta, en escorzo, una punta ancha que asoma por detrás del pelo
  // (larga y fina parecía una antena)
  // (asoma por fuera del volumen del pelo, como en sus referencias)
  // horizontal, a la altura de los ojos (en diagonal hacia arriba parecía un cuerno)
  poligono(g, [H(6, 3.4), H(12.6, 3.6), H(12.2, 2.6), H(6.4, 1.2)], RYN.piel);
  linea(g, ...H(7, 2.6), ...H(11.8, 3), RYN.pielS, 1);
  // la oreja de este lado: larga y horizontal, atravesando el pelo, con la fila de aritos del borde
  poligono(g, [H(-1.6, 2.4), H(-3, 3.6), H(-12.5, 5.2), H(-11.8, 4.2), H(-3.8, -0.2), H(-2, 0)], RYN.piel);
  linea(g, ...H(-3.2, 1.6), ...H(-10.6, 4.2), RYN.pielS, 1);
  for (const p of [H(-4.6, 0.6), H(-6.6, 1.6), H(-8.6, 2.4)]) px(p, RYN.plata);
  // el mechón de la frente (sus retratos y las referencias): sale del flequillo y baja entre los dos ojos hasta la
  // nariz, curvado; dibujado a mano sobre la plantilla de la cara, sin tapar los ojos
  const MECHON: [number, number, string][] = [
    [0, -6, "p"], [1, -6, "p"], [0, -5, "p"], [1, -5, "l"], [2, -5, "p"], [1, -4, "l"], [2, -4, "p"],
    [1, -3, "p"], [2, -3, "p"], [2, -2, "p"], [1, -2, "s"], [2, -1, "p"], [2, 0, "p"], [2, 1, "s"], [3, 1, "p"], [3, 2, "s"],
  ];
  const fx = Math.round(piv[0]), fy = Math.round(piv[1]) + Math.max(-1, Math.min(1, Math.round(inc * 4)));
  for (const [x, y, c] of MECHON) rect(g, fx + x, fy + y, 1, 1, c === "l" ? RYN.peloL : c === "s" ? RYN.peloS : RYN.pelo);
  return { boca: H(3, -3.4) };
}

/* ---------- Cuerpo ----------
   N: base del cuello; W: el talle alto del vestido (bajo el pecho); C: la cadera. */
export function gargantilla(g: CanvasRenderingContext2D, N: V, inc: number): void {
  const d: V = [Math.cos(inc), Math.sin(inc)];
  const a = sum(N, sum(por(d, -2.4), [0, -2])), b = sum(N, sum(por(d, 2.6), [0, -2.4]));
  linea(g, ...a, ...b, RYN.banda, 2);
  const anilla = sum(lerp(a, b, 0.65), [0, 1.4]);
  rect(g, Math.round(anilla[0]), Math.round(anilla[1]), 1, 1, RYN.plata);
}
export function torsoRyn(g: CanvasRenderingContext2D, N: V, W: V, frente = 0.4): void {
  const d = uni(res(N, W)), n: V = [-d[1], d[0]];   // n: hacia delante del pecho
  const T = (base: V, a: number, b: number): V => sum(sum(base, por(n, a)), por(d, b));
  // cuello
  poligono(g, [T(N, -1.6, 3.2), T(N, 1.8, 3.2), T(N, 2, -1), T(N, -1.6, -1)], RYN.pielS);
  // el corpiño: hombros, el pecho que se adelanta y el talle; la cara de atrás en sombra
  // de tres cuartos de frente se ve más ancho (los dos hombros); de perfil, estrecho y con el pecho adelantado
  // un poco más anchita (24-dic-2026), sin sobrepeso
  const ancho = 4.6 + frente * 1.4, pecho = T(lerp(N, W, 0.45), 4.2 + (1 - frente) * 0.8, 0);
  poligono(g, [T(N, -ancho, 0), T(N, ancho - 0.6, 0), pecho, T(W, 3.6 + frente * 0.6, 0), T(W, -3.8 - frente * 0.6, 0)], RYN.corpino);
  poligono(g, [T(N, -ancho, 0), T(N, -ancho + 2.2, 0), T(W, -1.6, 0), T(W, -3 - frente * 0.6, 0)], RYN.corpinoS);
  linea(g, ...T(N, 1.2, -1.5), ...T(lerp(N, W, 0.55), 2.2, 0), RYN.corpinoL, 1);
  // el escote cuadrado con su ribete claro, más centrado cuanto más de frente
  const e0 = -1.4 - frente * 1.2, e1 = 2.4 + frente * 0.6;
  poligono(g, [T(N, e0, -0.5), T(N, e1, -0.5), T(N, e1 + 0.2, -3.2), T(N, e0 + 0.2, -3.2)], RYN.piel);
  linea(g, ...T(N, e0, -3.4), ...T(N, e1 + 0.3, -3.4), RYN.mangaL, 1);
  // la banda verde del talle
  poligono(g, [T(W, -4.2 - frente * 0.6, 0.8), T(W, 4 + frente * 0.6, 0.8), T(W, 4 + frente * 0.6, -1), T(W, -4.2 - frente * 0.6, -1)], RYN.banda);
  linea(g, ...T(W, -4.2 - frente * 0.6, -1), ...T(W, 4 + frente * 0.6, -1), RYN.bandaS, 1);
}

/* La falda larga: tela desde el talle hasta los tobillos, en forma de A. El bajo es una curva de cinco puntos que se
   queda atrás con la inercia (más cuanto más abajo), ondula siempre un poco, se apoya en la rodilla que sube y deja
   ver los pies. Como la falda de Torvrena y el poncho de Cassius: cuelga, nunca es una bandera. */
export interface OpcionesFalda { vuelo?: V; rodillas?: V[]; largo?: number; abre?: number }
export function faldaRyn(g: CanvasRenderingContext2D, W: V, C: V, suelo: number, o: OpcionesFalda = {}): void {
  const v0 = o.vuelo ?? [0, 0];
  const vuelo: V = [Math.max(-8, Math.min(5, v0[0])), Math.max(-6, Math.min(3, v0[1]))];
  const d = uni(res(W, C)), n: V = [-d[1], d[0]];
  const T = (base: V, a: number, b: number): V => sum(sum(base, por(n, a)), por(d, b));
  const abre = o.abre ?? 0;
  // el bajo, a la altura de los tobillos (o donde diga largo), con su caída entre puntas
  const yBajo = Math.min(suelo - 2, C[1] + (suelo - C[1]) * (o.largo ?? 1) - 1.5);
  const base: V = [C[0], yBajo];
  const onda = (i: number) => Math.sin(tiempoPelo / 7 + i * 1.2) * (0.4 + Math.min(1.2, Math.abs(vuelo[0]) * 0.15));
  // en A: estrecha en el talle y con vuelo abajo (con poco vuelo se leía como un tubo)
  const bajo: V[] = [[base[0] + 8.5 + abre, base[1] - 0.8], [base[0] + 4, base[1] + 0.8], [base[0] - 0.5, base[1] + 0.6], [base[0] - 5.5, base[1] + 0.8], [base[0] - 10 - abre, base[1] - 0.8]].map((p, i) => {
    const w = vuelo[0] < 0 ? [0.3, 0.5, 0.7, 0.9, 1][i] : [1, 0.9, 0.7, 0.5, 0.3][i];
    return sum(p as V, [vuelo[0] * w, vuelo[1] * w + onda(i)]);
  });
  for (const R of o.rodillas ?? []) {
    // la rodilla que sube por delante levanta la tela
    if (R[0] - C[0] > 3 && R[1] < bajo[0][1] - 2) { bajo[0] = lerp(bajo[0], sum(R, [2, 2]), 0.85); bajo[1] = lerp(bajo[1], sum(R, [0, 3]), 0.5); }
  }
  const curva = curvaSuave(bajo, 4);
  const lados: V[] = [T(W, 4, 0), lerp(T(W, 4.2, 0), bajo[0], 0.5), ...curva, lerp(T(W, -4.2, 0), bajo[4], 0.5), T(W, -4, 0)];
  const centro = lerp(W, base, 0.45);
  for (let k = 0; k < lados.length; k++) poligono(g, [centro, lados[k], lados[(k + 1) % lados.length]], RYN.falda);
  // la mitad de atrás en sombra y los pliegues que caen del talle
  poligono(g, [T(W, -3.2, 0), T(W, -0.6, 0), lerp(bajo[2], bajo[3], 0.5), bajo[4], lerp(T(W, -3.4, 0), bajo[4], 0.5)], RYN.faldaS);
  linea(g, ...T(W, 1.4, -1), ...lerp(bajo[1], bajo[2], 0.4), RYN.faldaS, 1);
  linea(g, ...T(W, 2.6, -1.5), ...lerp(bajo[0], bajo[1], 0.4), RYN.faldaL, 1);
  for (let k = 0; k + 1 < curva.length; k++) linea(g, ...curva[k], ...curva[k + 1], RYN.faldaS, 1);
}

/* Brazo: hombro abullonado del corpiño, manga larga y suelta verde salvia que cuelga del antebrazo, y la mano. El
   cercano lleva un contorno propio para separarse del cuerpo. */
export type ManoRyn = "abierta" | "puno" | "agarre" | "senala";
export function brazoRyn(g: CanvasRenderingContext2D, hom: V, codo: V, m: V, cerca: boolean, tipo: ManoRyn = "abierta", caida: V = [0, 1]): void {
  const [c, cs, cl] = cerca ? [RYN.manga, RYN.mangaS, RYN.mangaL] : [RYN.mangaS, "#5f7563", null];
  const dc = uni(res(m, codo)), nb: V = [-dc[1], dc[0]];
  const muneca = sum(m, por(dc, -2));
  if (cerca) { miembro(g, hom, codo, 2.6, 2.2, "#0a0710", "#0a0710", null); miembro(g, codo, muneca, 2.2, 2.2, "#0a0710", "#0a0710", null); }
  // la manga suelta: un paño que cuelga del antebrazo hacia abajo (o hacia donde lo lleve la inercia)
  const cae = uni(caida);
  const borde = [lerp(codo, muneca, 0.15), muneca, sum(muneca, por(cae, 5.5)), sum(lerp(codo, muneca, 0.5), por(cae, 4))];
  poligono(g, borde, cerca ? RYN.mangaS : "#5f7563");
  miembro(g, hom, codo, 2, 1.7, c, cs, cl, 0.1, 1);
  miembro(g, codo, muneca, 1.7, 1.9, c, cs, cl, 0, 1);
  linea(g, ...sum(muneca, por(nb, -1.6)), ...sum(muneca, por(nb, 1.6)), cs, 1);
  // el hombro abullonado
  disco(g, hom[0], hom[1], 2.4, cerca ? RYN.corpino : RYN.corpinoS);
  if (cerca) rect(g, Math.round(hom[0]) - 1, Math.round(hom[1]) - 2, 2, 1, RYN.corpinoL);
  manoRyn(g, m, dc, cerca, tipo);
}
export function manoRyn(g: CanvasRenderingContext2D, m: V, dir: V, cerca: boolean, tipo: ManoRyn): void {
  const k = cerca ? RYN.piel : RYN.pielS, ks = cerca ? RYN.pielS : "#8c5c3e";
  const n: V = [-dir[1], dir[0]];
  if (tipo === "senala") {
    // el índice estirado que señala; los demás dedos recogidos
    disco(g, m[0], m[1], 1.4, k);
    linea(g, ...sum(m, por(dir, 1)), ...sum(m, por(dir, 4.2)), k, 1);
    rect(g, Math.round(m[0] - n[0]), Math.round(m[1] - n[1]), 1, 1, ks);
    return;
  }
  if (tipo === "abierta") {
    disco(g, m[0], m[1], 1.4, k);
    for (const j of [-1, 0, 1]) linea(g, ...sum(sum(m, por(dir, 1)), por(n, j * 0.9)), ...sum(sum(m, por(dir, 3)), por(n, j * 1.3)), k, 1);
    return;
  }
  disco(g, m[0], m[1], 1.5, k);
  rect(g, Math.round(m[0] + n[0]), Math.round(m[1] + n[1]), 1, 1, ks);
}
/* Pierna: bajo la falda solo asoman la pantorrilla y el zapato; con la falda levantada se ve la pierna entera */
export function piernaRyn(g: CanvasRenderingContext2D, cad: V, rod: V, tob: V, punta: V, cerca: boolean): void {
  const k = cerca ? RYN.piel : RYN.pielS, ks = cerca ? RYN.pielS : "#8c5c3e";
  miembro(g, cad, rod, 2.8, 2.1, k, ks, null, 0, -1);
  miembro(g, rod, tob, 2.1, 1.5, k, ks, null, 0, -1);
  const d = uni(res(punta, tob)), n: V = [-d[1], d[0]];
  poligono(g, [sum(tob, por(n, -1.4)), sum(punta, por(n, -0.6)), sum(punta, por(n, 0.9)), sum(tob, por(n, 1.4))], cerca ? RYN.zapato : RYN.zapatoS);
}

/* ---------- La daga y el laúd ---------- */
/* La daga en la mano: hoja corta y fina, cruz pequeña y empuñadura de cuero. ang: hacia dónde apunta la hoja */
export function dagaRyn(g: CanvasRenderingContext2D, m: V, ang: number): V {
  const d: V = [Math.cos(ang), Math.sin(ang)], n: V = [-d[1], d[0]];
  linea(g, ...sum(m, por(d, -2.5)), ...sum(m, por(d, 0.5)), RYN.empuno, 2);
  linea(g, ...sum(sum(m, por(d, 1)), por(n, -1.6)), ...sum(sum(m, por(d, 1)), por(n, 1.6)), RYN.plataS, 1);
  const punta = sum(m, por(d, 7.5));
  poligono(g, [sum(sum(m, por(d, 1.5)), por(n, -1)), sum(sum(m, por(d, 1.5)), por(n, 1)), punta], RYN.hoja);
  linea(g, ...sum(m, por(d, 1.8)), ...sum(m, por(d, 6.5)), RYN.hojaS, 1);
  return punta;
}
/* El laúd: caja en forma de pera, mástil y clavijero doblado hacia atrás. base: centro de la caja; ang: hacia dónde va el
   mástil */
export function laudRyn(g: CanvasRenderingContext2D, base: V, ang: number, cuerdas = true): void {
  const d: V = [Math.cos(ang), Math.sin(ang)], n: V = [-d[1], d[0]];
  const L = (a: number, b: number): V => sum(sum(base, por(d, a)), por(n, b));
  poligono(g, curvaSuave([L(4, -2), L(1, -3.6), L(-3, -3.4), L(-4.6, 0), L(-3, 3.4), L(1, 3.6), L(4, 2)], 3), RYN.madera);
  poligono(g, curvaSuave([L(-3, -3.4), L(-4.6, 0), L(-3, 3.4), L(-1, 2)], 3), RYN.maderaS);
  disco(g, L(0.4, 0)[0], L(0.4, 0)[1], 1, RYN.maderaS);
  linea(g, ...L(4, 0), ...L(12, 0), RYN.maderaS, 2);
  poligono(g, [L(12, -1.2), L(15, -2.2), L(15.4, -0.8), L(12, 1)], RYN.maderaS);
  if (cuerdas) linea(g, ...L(-2.4, 0), ...L(12, 0), RYN.cuerda, 1);
}

/* ---------- La magia del Glamour ---------- */
/* Chispas rosadas y doradas que flotan (la belleza sobrenatural del Manto de majestad y la orden al salir) */
export function chispasGlamour(g: CanvasRenderingContext2D, c: V, r: number, n: number, t: number): void {
  for (let i = 0; i < n; i++) {
    const a = t / 11 + (i * Math.PI * 2) / n, rr = r * (0.7 + 0.3 * Math.sin(t / 7 + i));
    const p: V = [Math.round(c[0] + Math.cos(a) * rr), Math.round(c[1] + Math.sin(a) * rr * 0.8)];
    const col = i % 3 === 0 ? RYN.oro : RYN.glamour;
    rect(g, p[0], p[1], 1, 1, col);
    if (i % 2 === 0) { rect(g, p[0] - 1, p[1], 1, 1, RYN.glamourL); rect(g, p[0] + 1, p[1], 1, 1, RYN.glamourL); rect(g, p[0], p[1] - 1, 1, 1, RYN.glamourL); rect(g, p[0], p[1] + 1, 1, 1, RYN.glamourL); }
  }
}
/* La palabra que sale: anillos de sonido con brillo que se abren desde el dedo (o la boca) hacia el rival */
export function ondaOrden(g: CanvasRenderingContext2D, desde: V, haciaX: number, k: number): void {
  for (let i = 0; i < 3; i++) {
    const kk = Math.max(0, Math.min(1, k - i * 0.18));
    if (kk <= 0) continue;
    const cx = desde[0] + haciaX * (3 + kk * 14), r = 3 + kk * 6;
    for (let a = -60; a <= 60; a += 12) {
      const rad = (a * Math.PI) / 180;
      const p: V = [Math.round(cx + haciaX * Math.cos(rad) * r * 0.4), Math.round(desde[1] + Math.sin(rad) * r)];
      rect(g, p[0], p[1], 1, 1, i === 0 ? RYN.glamourL : i === 1 ? RYN.glamour : RYN.oro);
    }
  }
}
