/* Brawl: las piezas de dibujo de Eledar (docs/brawl/eledar-animacion.md). Son suyas: la cabeza (pelo castaño con el
   mechón sobre la frente, orejas de elfo largas, ojos gris azulados, sonrisa con colmillo), la camisa blanca abierta con
   el medallón de oro, el abrigo largo azul petróleo con estrellas y lunas, de cuello alto y con la capucha forrada de
   gris lavanda, el cinturón y la faja de rayas, los guantes de cuero, las botas y las cartas del tarot. La técnica
   (puntos en píxeles del lienzo, mirando a la derecha; contorno al final) es la común de Brawl. Aspecto: la ilustración
   del usuario (assets/rosterimagenes/Eledar-referencia.webp) y el retrato de su ficha. */
import { disco, linea, poligono, rect } from "./pixel.ts";
import { miembro } from "../cuerpo/dibujo.ts";
import { curvaSuave, lerp, por, res, sum, uni } from "./torvrena-fuerte.ts";
import type { V } from "./torvrena-fuerte.ts";

/* ---------- Paleta ----------
   Muestreada de la ilustración del usuario (24-dic-2026, «toma el tono de piel directamente del dibujo y usa tonos más
   morados»): la escena está bañada en luz morada, así que las sombras de la piel van a malva y magenta, el pelo
   castaño oscuro se vuelve violeta, el abrigo es índigo con luces lavanda y la camisa blanca se sombrea en rosa
   lavanda. Los valores siguen separados: piel clara, pelo y abrigo muy oscuros, forro de la capucha claro. */
export const ELE = {
  piel: "#f8b8c7", pielS: "#d184b0", pielSS: "#a9549c", pielL: "#ffd8e2", boca: "#4a1638", dientes: "#fff6fa",
  pelo: "#3b1a55", peloS: "#230f3c", peloL: "#68397c",
  ojo: "#58609c", ojoS: "#1c1238",   // iris gris azulado oscuro, con su brillo blanco: claro y pequeño no se leía
  camisa: "#f4ebf4", camisaS: "#c88bcc",
  abrigo: "#2e2a6e", abrigoS: "#1c1650", abrigoL: "#5b51b4", estrella: "#ebe8ff",
  forro: "#aeb2ff", forroS: "#6c5fb4",
  cuero: "#62354c", cueroS: "#3b1d31", cueroL: "#8a5370",
  oro: "#ffe6a0", oroS: "#d6a24a",
  faja: "#3d48cb", fajaL: "#d7eeff",
  pantalon: "#4a3a5e", pantalonS: "#2f2440",   // ciruela grisáceo: con el índigo del abrigo, las piernas se fundían con él
  carta: "#2c30b2", cartaL: "#7280ff", cartaM: "#eef0ff",
};
/* El color de cada palo: el símbolo de la carta y su estela (docs/brawl/eledar-animacion.md) */
export type Palo = "bastos" | "copas" | "oros" | "espadas";
export const COLOR_PALO: Record<Palo, string> = { bastos: "#ff8a3d", copas: "#8fdcff", oros: "#ffd54a", espadas: "#c49bff" };

/* ---------- Cabeza ----------
   Dibujada a mano, píxel a píxel, en un lienzo pequeño (como la de Torvrena) y girada entera con la inclinación: una
   versión de tres cuartos y otra de perfil, cada una con su diseño. Construida con polígonos que se estiraban según la
   vista, salía deforme (24-dic-2026, el usuario: «se ve re deforme»): ancha y plana, con los ojos pegados sobre un perfil.
   piv: centro de la cara. inc: inclinación (radianes, + mira abajo). vista: 0 de perfil, 1 de tres cuartos. */
export interface CaraEledar {
  // seria: la del reposo (25-dic-2026, el usuario); la sonrisa ancha, para lucirse. Pícara: la boca cerrada con una
  // comisura arriba, de quien tiene un as en la manga. «o»: sorpresa o esfuerzo (28-dic-2026: «cara de póker en todas»)
  boca?: "sonrisa" | "abierta" | "seria" | "picara" | "o";
  ojo?: "abierto" | "guino" | "cerrado";
  ceja?: "normal" | "alzada" | "fruncida";   // alzada: la de delante bien arriba, chulesca; fruncida: concentrado o dolido
}
/* El pelo, fila a fila: [y, tramos [x desde, x hasta, color]], con o el pelo, s su sombra y l su luz. Coordenadas desde
   el centro de la cara, mirando a la derecha. Copiado de la silueta de las referencias del usuario reducidas al tamaño
   del sprite y reflejadas (en la ilustración mira a la izquierda; 25-dic-2026, tras «no se parece» dos veces): la raya va
   en el lado de la cara, con la frente despejada en ese lado; el pelo se peina hacia atrás, hacia la oreja, y por ese
   lado baja hasta la mejilla y sobresale por detrás; un mechón baja por el centro de la frente hasta el ojo cercano. */
type FilaPelo = [number, [number, number, "o" | "s" | "l"][]];
const PELO_TRES: FilaPelo[] = [
  [-13, [[-3, 2, "o"]]],
  [-12, [[-6, 4, "o"], [-2, 1, "l"]]],
  [-11, [[-7, 6, "o"], [-5, -4, "l"]]],
  [-10, [[-8, 7, "o"], [3, 3, "s"]]],                                           // la raya, en el lado de la cara
  [-9, [[-9, 7, "o"], [-3, 0, "l"]]],                                           // la luz sigue el peinado hacia atrás
  [-8, [[-9, 6, "o"], [-6, -5, "l"]]],
  [-7, [[-9, 2, "o"], [6, 6, "o"]]],                                            // la frente asoma en el lado de la cara
  [-6, [[-9, 1, "o"]]],
  [-5, [[-9, 0, "o"], [-1, 0, "s"]]],
  [-4, [[-9, -2, "o"]]],                                                        // el mechón baja hacia el ojo cercano
  [-3, [[-9, -5, "o"], [-2, -1, "o"]]],
  [-2, [[-9, -5, "o"], [-1, -1, "o"]]],
  [-1, [[-8, -5, "o"]]],                                                        // por el lado de la oreja, hasta la mejilla
  [0, [[-8, -5, "o"]]],
  [1, [[-7, -5, "o"]]],
  [-9, [[-10, -10, "o"]]], [-6, [[-10, -10, "o"]]], [-3, [[-10, -10, "o"]]],    // puntas que sobresalen por detrás
];
const PELO_PERFIL: FilaPelo[] = [
  [-13, [[-4, 2, "o"]]],
  [-12, [[-7, 4, "o"], [-3, 0, "l"]]],
  [-11, [[-8, 6, "o"], [-6, -5, "l"]]],
  [-10, [[-9, 7, "o"]]],
  [-9, [[-9, 7, "o"], [-4, -1, "l"]]],
  [-8, [[-9, 6, "o"], [-7, -6, "l"]]],
  [-7, [[-9, 4, "o"]]],                                                         // la frente, despejada delante
  [-6, [[-9, 3, "o"]]],
  [-5, [[-9, 3, "o"], [2, 3, "s"]]],
  [-4, [[-9, -3, "o"], [2, 3, "o"]]],                                           // el mechón, sobre la ceja
  [-3, [[-9, -3, "o"], [2, 2, "o"]]],
  [-2, [[-9, -4, "o"]]],
  [-1, [[-9, -4, "o"]]],
  [0, [[-8, -4, "o"]]],
  [1, [[-7, -4, "o"]]],
  [-9, [[-10, -10, "o"]]], [-5, [[-10, -10, "o"]]], [-1, [[-10, -10, "o"]]],
];
let lienzoCabE: CanvasRenderingContext2D | null = null;
export function cabezaEledar(g: CanvasRenderingContext2D, piv: V, inc: number, cara: CaraEledar = {}, vista = 0): { boca: V } {
  if (!lienzoCabE) { const c = document.createElement("canvas"); c.width = 48; c.height = 48; lienzoCabE = c.getContext("2d")!; }
  const h = lienzoCabE, X = 24, Y = 24;
  h.clearRect(0, 0, 48, 48);
  const R = (x: number, y: number, w: number, hh: number, c: string) => rect(h, X + x, Y + y, w, hh, c);
  const tres = vista >= 0.5;
  const pelo = (filas: FilaPelo[]) => {
    const color = { o: ELE.pelo, s: ELE.peloS, l: ELE.peloL };
    for (const [y, tramos] of filas) for (const [x0, x1, c] of tramos) R(x0, y, x1 - x0 + 1, 1, color[c]);
  };
  const ojoAbierto = (x: number, i: number) => {
    const guino = cara.ojo === "guino" && i === 0, cerrado = cara.ojo === "cerrado";
    if (guino || cerrado) { R(x - 1, -1, 1, 1, ELE.ojoS); R(x, -2, 2, 1, ELE.ojoS); R(x + 2, -1, 1, 1, ELE.ojoS); return; }
    R(x, -1, 2, 2, ELE.ojo); R(x, -1, 1, 1, "#ffffff");        // iris oscuro con su brillo
    R(x - (i === 0 ? 1 : 0), -2, 3, 1, ELE.ojoS);               // pestañas
  };
  // la boca: la sonrisa ancha con los dientes de arriba y el colmillo
  const boca = (x: number) => {
    if (cara.boca === "abierta") { R(x, 4, 5, 3, ELE.boca); R(x, 4, 5, 1, ELE.dientes); return; }
    if (cara.boca === "seria") { R(x + 1, 5, 3, 1, ELE.pielSS); return; }
    if (cara.boca === "picara") { R(x, 5, 4, 1, ELE.pielSS); R(x + 4, 4, 1, 1, ELE.pielSS); R(x + 5, 3, 1, 1, ELE.pielS); return; }
    if (cara.boca === "o") { R(x + 1, 4, 2, 2, ELE.boca); return; }
    R(x - 1, 3, 1, 1, ELE.boca); R(x + 5, 3, 1, 1, ELE.boca);    // las comisuras, hacia arriba
    R(x, 4, 5, 2, ELE.boca); R(x, 4, 5, 1, ELE.dientes); R(x + 3, 5, 1, 1, ELE.dientes);
  };
  if (tres) {
    // la cara: alargada, con la mandíbula estrecha y la barbilla en punta
    R(-5, -6, 11, 11, ELE.piel); R(-4, 5, 9, 1, ELE.piel); R(-3, 6, 7, 1, ELE.piel); R(-1, 7, 4, 1, ELE.piel);
    R(6, 0, 1, 2, ELE.piel);                                     // la nariz asoma por delante
    R(-5, -3, 1, 8, ELE.pielS); R(-4, 5, 1, 1, ELE.pielS); R(-3, 6, 2, 1, ELE.pielS); R(-1, 7, 1, 1, ELE.pielS);
    R(4, 2, 2, 1, ELE.pielS);                                    // la sombra bajo la nariz
    R(-3, 2, 1, 1, ELE.pielL);
    ojoAbierto(-2, 0); ojoAbierto(3, 1);
    // cejas: la de delante levantada; alzada, más arriba y arqueada; fruncida, bajas y hacia el centro
    if (cara.ceja === "alzada") { R(-3, -4, 3, 1, ELE.pelo); R(3, -5, 2, 1, ELE.pelo); R(5, -6, 1, 1, ELE.pelo); }
    else if (cara.ceja === "fruncida") { R(-3, -4, 2, 1, ELE.pelo); R(-1, -3, 1, 1, ELE.pelo); R(3, -3, 1, 1, ELE.pelo); R(4, -4, 2, 1, ELE.pelo); }
    else { R(-3, -4, 3, 1, ELE.pelo); R(3, -4, 3, 1, ELE.pelo); R(5, -5, 1, 1, ELE.pelo); }
    boca(0);
    // el pelo, de las referencias del usuario (24-dic-2026): ondulado y con volumen, el mechón grande que sale de la raya,
    // cruza la frente y se curva en gancho por delante, un mechón sobre la sien y la nuca corta con puntas
    pelo(PELO_TRES);
    // la oreja de elfo, larga y en punta hacia atrás y arriba, por encima del pelo
    poligono(h, [[X - 5, Y - 2], [X - 5, Y + 2], [X - 8, Y + 1], [X - 14, Y - 7], [X - 9, Y - 3]], ELE.piel);
    linea(h, X - 6, Y, X - 11, Y - 5, ELE.pielS, 1);
  } else {
    // de perfil: la cara es la parte de delante, con la nariz y la barbilla; el pelo cubre la nuca
    R(-2, -6, 9, 11, ELE.piel); R(-1, 5, 7, 1, ELE.piel); R(1, 6, 5, 1, ELE.piel); R(3, 7, 2, 1, ELE.piel);
    R(7, -1, 1, 3, ELE.piel);                                    // la nariz
    R(-2, -3, 1, 8, ELE.pielS); R(1, 6, 1, 1, ELE.pielS);
    R(6, 2, 1, 1, ELE.pielS);
    ojoAbierto(3, 0);
    if (cara.ceja === "alzada") { R(2, -5, 2, 1, ELE.pelo); R(4, -6, 1, 1, ELE.pelo); }
    else if (cara.ceja === "fruncida") { R(2, -4, 2, 1, ELE.pelo); R(4, -3, 1, 1, ELE.pelo); }
    else R(2, -4, 3, 1, ELE.pelo);
    boca(3);
    pelo(PELO_PERFIL);
    poligono(h, [[X - 3, Y - 2], [X - 3, Y + 2], [X - 6, Y + 1], [X - 12, Y - 7], [X - 7, Y - 3]], ELE.piel);
    linea(h, X - 4, Y, X - 9, Y - 5, ELE.pielS, 1);
  }
  piv = [Math.round(piv[0]), Math.round(piv[1])];
  g.save();
  g.imageSmoothingEnabled = false;
  g.translate(piv[0], piv[1]); g.rotate(inc); g.translate(-X, -Y);
  g.drawImage(h.canvas, 0, 0);
  g.restore();
  const bx = tres ? 2 : 5, by = 4.5;
  return { boca: [piv[0] + Math.cos(inc) * bx - Math.sin(inc) * by, piv[1] + Math.sin(inc) * bx + Math.cos(inc) * by] };
}

/* ---------- Torso, abrigo y camisa ----------
   N: cuello; W: cintura; C: cadera. El abrigo abierto por delante deja ver la camisa blanca con sus botones y el
   medallón de oro; el cuello alto del abrigo se levanta por detrás de la nuca y la capucha cae sobre el hombro de
   atrás, con su forro gris lavanda. El cinturón marrón con hebilla y la faja de rayas van en la cintura. */
const frenteDe = (a: V, b: V): V => { const d = uni(res(b, a)); return [d[1], -d[0]]; };
/* vista: 0 de perfil, 1 de tres cuartos de frente. En tres cuartos el torso se ensancha, la abertura del abrigo (la
   camisa, el medallón, la hebilla) se va al centro y se ven las dos solapas; el hombro cercano queda en el lado de
   atrás (estándar artístico, «regla de giro») */
export function torsoEledar(g: CanvasRenderingContext2D, N: V, W: V, C: V, vista = 0): void {
  const k = Math.max(0, Math.min(1, vista));
  const f = frenteDe(N, C), at = por(f, -1);
  const P = (base: V, x: number): V => sum(base, por(f, x));
  const ab = 5 + 1.8 * k, de = 4.4 + 1.4 * k;   // medio ancho hacia atrás y hacia delante
  const cx = 2.8 - 2.2 * k;                      // la línea del centro del pecho (la abertura)
  // el abrigo: hombros, cintura y cadera
  poligono(g, [P(N, -ab), P(N, de), P(W, de - 0.4), P(C, de + 0.6), P(C, -ab - 0.6), P(W, -ab + 0.2)], ELE.abrigo);
  poligono(g, [P(N, -ab), P(N, -ab + 2.4 + k), P(W, -ab + 2.6 + k), P(C, -ab + 2), P(C, -ab - 0.6), P(W, -ab + 0.2)], ELE.abrigoS);
  // la camisa blanca en la abertura, en pico, con sus botones
  const cw = 1.6 + 1.2 * k;
  poligono(g, [P(N, cx - cw), P(N, cx + cw), P(W, cx + 0.9), P(W, cx - 0.9)], ELE.camisa);
  linea(g, ...P(N, cx - cw + 0.3), ...P(W, cx - 0.6), ELE.camisaS, 1);
  for (const t of [0.35, 0.6]) { const b = lerp(P(N, cx + 0.4), P(W, cx + 0.2), t); rect(g, Math.round(b[0]), Math.round(b[1]), 1, 1, ELE.camisaS); }
  // las dos solapas, más claras
  linea(g, ...P(N, cx + cw + 0.2), ...P(W, cx + 1.1), ELE.abrigoL, 1);
  if (k > 0.3) linea(g, ...P(N, cx - cw - 0.2), ...P(W, cx - 1.1), ELE.abrigoL, 1);
  // el cuello de la camisa, abierto y levantado, que asoma bajo la barbilla
  const arr = por(uni(res(N, C)), 1);
  poligono(g, [sum(P(N, cx - cw - 0.6), por(arr, 4)), sum(P(N, cx + cw + 0.2), por(arr, 3)), P(N, cx + cw + 1.2), P(N, cx), P(N, cx - cw - 0.6)], ELE.camisa);
  linea(g, ...sum(P(N, cx + cw + 0.2), por(arr, 3)), ...P(N, cx + 0.6), ELE.camisaS, 1);
  // la cadena corta y oscura y el medallón redondo en el centro del pecho
  const med = lerp(P(N, cx), P(W, cx), 0.45);
  linea(g, ...lerp(P(N, cx - 0.6), med, 0.3), ...med, ELE.oroS, 1);
  disco(g, med[0], med[1], 1.9, ELE.oroS); disco(g, med[0] - 0.3, med[1] - 0.3, 1.2, ELE.oro); rect(g, Math.round(med[0]) - 1, Math.round(med[1]) - 1, 1, 1, "#fffbe8");
  // el cinturón con la hebilla en el centro y la faja de rayas que cuelga a un lado
  const cin0 = lerp(W, C, 0.55);
  poligono(g, [P(cin0, -ab - 0.2), P(cin0, de + 0.2), sum(P(cin0, de + 0.2), [0, 2]), sum(P(cin0, -ab - 0.2), [0, 2])], ELE.cuero);
  linea(g, ...P(cin0, -ab), ...P(cin0, de), ELE.cueroL, 1);
  const heb = P(cin0, cx - 1); rect(g, Math.round(heb[0]), Math.round(heb[1]), 2, 2, ELE.oro);
  const fj = P(cin0, cx - 3);
  for (let i = 0; i < 3; i++) linea(g, Math.round(fj[0]) - 1 + i, Math.round(fj[1]) + 2, Math.round(fj[0]) - 2 + i, Math.round(fj[1]) + 8, i === 1 ? ELE.fajaL : ELE.faja, 1);
  // estrellas y lunas del abrigo
  estrellas(g, [P(lerp(N, W, 0.35), -ab + 1.6), P(lerp(W, C, 0.2), -ab + 3), P(lerp(N, W, 0.7), de - 1.2)]);
  // el cuello alto del abrigo, levantado por detrás de la nuca, y la capucha caída sobre el hombro de atrás
  const nuca = P(N, -3.4 - k), arriba = sum(nuca, por(uni(res(N, C)), 6));
  poligono(g, [P(N, -4.6 - k), sum(arriba, por(at, 1)), sum(arriba, por(f, 3)), P(N, cx - cw)], ELE.abrigo);
  linea(g, ...sum(arriba, por(at, 0.6)), ...sum(arriba, por(f, 2.6)), ELE.abrigoL, 1);
  const cap = sum(P(N, -ab - 0.2), por(uni(res(C, N)), 3));
  poligono(g, [sum(cap, [0, -4]), sum(cap, por(at, 3.4)), sum(sum(cap, por(at, 2.4)), [0, 5]), sum(cap, [0, 5])], ELE.forro);
  linea(g, ...sum(cap, [0, -3]), ...sum(sum(cap, por(at, 2)), [0, 4]), ELE.forroS, 1);
}
/* Estrellas de cuatro puntas y lunas crecientes blancas, de un píxel o dos */
export function estrellas(g: CanvasRenderingContext2D, pts: V[]): void {
  pts.forEach((p, i) => {
    const x = Math.round(p[0]), y = Math.round(p[1]);
    if (i % 2 === 0) { rect(g, x, y, 1, 1, ELE.estrella); rect(g, x - 1, y, 1, 1, ELE.abrigoL); rect(g, x + 1, y, 1, 1, ELE.abrigoL); rect(g, x, y - 1, 1, 1, ELE.abrigoL); }
    else { rect(g, x, y, 1, 2, ELE.estrella); rect(g, x + 1, y - 1, 1, 1, ELE.estrella); }
  });
}

/* ---------- Los faldones del abrigo ----------
   El abrigo llega a medio muslo y va abierto por delante: el faldón de atrás cae por detrás de las piernas (se va
   con el viento: vuelo) y el de delante tapa el muslo de delante. rodillas: para que la tela caiga sobre ellas. */
export function faldonAtras(g: CanvasRenderingContext2D, W: V, C: V, rodillas: [V, V], vuelo: V = [0, 0]): void {
  // el abrigo llega a medio muslo: más largo, tapaba las piernas y parecía una túnica
  const f = frenteDe(W, C), at = por(f, -1), baja = lerp(C, [0, Math.max(rodillas[0][1], rodillas[1][1])], 0.7)[1];
  const bajo: V = [C[0] + at[0] * 8 + vuelo[0], baja + vuelo[1]];
  const pts = curvaSuave([sum(C, por(at, 5.4)), sum(lerp(C, bajo, 0.5), por(at, 1.4)), bajo, [bajo[0] + 6 + vuelo[0] * 0.3, baja + 1 + vuelo[1] * 0.5], sum(C, por(f, 1))], 3);
  poligono(g, pts, ELE.abrigoS);
  linea(g, ...sum(bajo, [1, -1]), ...[bajo[0] + 5 + vuelo[0] * 0.3, baja + vuelo[1] * 0.5], ELE.forro, 1);
}
export function faldonDelante(g: CanvasRenderingContext2D, W: V, C: V, rodillas: [V, V], vuelo: V = [0, 0], vista = 0): void {
  // de perfil, un faldón tapa el muslo cercano; en tres cuartos el abrigo se abre por el centro y cae un faldón a cada
  // lado, con las dos piernas a la vista en medio
  const k = Math.max(0, Math.min(1, vista));
  const f = frenteDe(W, C), baja = lerp(C, [0, Math.max(rodillas[0][1], rodillas[1][1])], 0.62)[1];
  const panel = (x0: number, x1: number, sesgo: number) => {
    const a = sum(C, por(f, x0)), b = sum(C, por(f, x1));
    const ba: V = [a[0] + vuelo[0] * 0.6 - sesgo, baja + vuelo[1] * 0.4], bb: V = [b[0] + vuelo[0] * 0.4 + sesgo * 0.5, baja - 1 + vuelo[1] * 0.3];
    poligono(g, curvaSuave([a, lerp(a, ba, 0.5), ba, bb, lerp(b, bb, 0.5), b], 3), ELE.abrigo);
    linea(g, ...b, ...bb, ELE.abrigoL, 1);
    linea(g, ...ba, ...bb, ELE.forro, 1);
    estrellas(g, [lerp(lerp(a, b, 0.5), lerp(ba, bb, 0.5), 0.5)]);
  };
  panel(-5.6 - 1.8 * k, 1 - 4 * k, 1.5);
  if (k > 0.3) panel(5 + 1.4 * k - 3, 5.4 + 1.4 * k, -1);
}

/* ---------- Brazos, manos, piernas ----------
   Mangas del abrigo, puño blanco de la camisa asomando y guantes de cuero marrón. Las manos: puño, abierta (los dedos
   separados, el remate del truco), carta (una carta entre el índice y el corazón), mazo (el mazo en la palma, pegado
   al pecho) y abanico (las cartas abiertas en abanico). */
export type ManoEledar = "puno" | "abierta" | "carta" | "mazo" | "abanico";
export function brazoEledar(g: CanvasRenderingContext2D, h: V, c: V, m: V, cerca: boolean, tipo: ManoEledar = "puno", angCarta = -90, palo: Palo = "bastos"): void {
  const base = cerca ? ELE.abrigo : ELE.abrigoS, sombra = cerca ? ELE.abrigoS : "#0f1a2a";
  miembro(g, h, c, 2.7, 2.4, base, sombra, cerca ? ELE.abrigoL : null);
  miembro(g, c, m, 2.4, 2.1, base, sombra, cerca ? ELE.abrigoL : null);
  const dir = uni(res(m, c));
  const pu = sum(m, por(dir, -1.6));
  disco(g, pu[0], pu[1], 1.6, cerca ? ELE.camisa : ELE.camisaS);
  manoEledar(g, m, dir, cerca, tipo, angCarta, palo);
}
export function manoEledar(g: CanvasRenderingContext2D, m: V, dir: V, cerca: boolean, tipo: ManoEledar, angCarta = -90, palo: Palo = "bastos"): void {
  const cu = cerca ? ELE.cuero : ELE.cueroS, n: V = [-dir[1], dir[0]];
  if (tipo === "mazo") {
    // el mazo en la palma: un taco de cartas azules con el canto blanco
    const a = (angCarta * Math.PI) / 180;
    cartaEledar(g, sum(m, por(dir, 1.2)), a, null, 0, true);
  }
  if (tipo === "abanico") {
    for (const k of [-40, -15, 10, 35]) cartaEledar(g, sum(m, por(dir, 3)), Math.atan2(dir[1], dir[0]) + (k * Math.PI) / 180, null, 0);
  }
  disco(g, m[0], m[1], 1.8, cu);
  if (tipo === "abierta") {
    for (const k of [-1.6, 0, 1.6]) { const p = sum(sum(m, por(dir, 2.6)), por(n, k)); linea(g, Math.round(m[0]), Math.round(m[1]), Math.round(p[0]), Math.round(p[1]), cu, 1); }
    const pul = sum(m, por(n, -2.4)); linea(g, Math.round(m[0]), Math.round(m[1]), Math.round(pul[0]), Math.round(pul[1]), cu, 1);
  }
  if (tipo === "carta") {
    const p = sum(m, por(dir, 1.6));
    linea(g, Math.round(m[0]), Math.round(m[1]), Math.round(p[0]), Math.round(p[1]), cu, 1);
    cartaEledar(g, sum(p, [Math.cos((angCarta * Math.PI) / 180) * 3, Math.sin((angCarta * Math.PI) / 180) * 3]), (angCarta * Math.PI) / 180, palo, 0.6);
    disco(g, p[0], p[1], 1, cu);
  }
  if (cerca && tipo !== "abierta") rect(g, Math.round(m[0]) - 1, Math.round(m[1]) - 1, 1, 1, ELE.cueroL);
}
export function piernaEledar(g: CanvasRenderingContext2D, cad: V, rod: V, tob: V, punta: V, cerca: boolean): void {
  // más gruesas que en el primer borrador (parecían palos): muslo de 4 y pierna de 3,4; la bota, desde un poco por
  // encima del tobillo, no desde media pierna
  const base = cerca ? ELE.pantalon : ELE.pantalonS;
  miembro(g, cad, rod, 4, 3.4, base, ELE.pantalonS, cerca ? "#64507c" : null, 0.6);
  miembro(g, rod, tob, 3.4, 2.8, base, ELE.pantalonS, null, 0.4);
  const cana = lerp(rod, tob, 0.68);
  miembro(g, cana, tob, 3, 2.8, cerca ? ELE.cuero : ELE.cueroS, ELE.cueroS, cerca ? ELE.cueroL : null);
  const d = uni(res(punta, tob)), n: V = [-d[1], d[0]];
  poligono(g, [sum(tob, por(n, -2.6)), sum(punta, por(n, -1.2)), sum(punta, por(n, 1.2)), sum(tob, por(n, 2.4))], cerca ? ELE.cuero : ELE.cueroS);
  linea(g, ...sum(tob, por(n, 2.2)), ...sum(punta, por(n, 1.1)), ELE.cueroS, 1);
}

/* ---------- La carta ----------
   c: centro; ang: hacia dónde apunta su lado largo (radianes). El dorso azul con el marco blanco; con palo, el símbolo de
   su color en el centro; brillo (0-1): la luz azul de alrededor, como en la ilustración. canto: el mazo, más grueso. */
export function cartaEledar(g: CanvasRenderingContext2D, c: V, ang: number, palo: Palo | null, brillo = 0, canto = false): void {
  const d: V = [Math.cos(ang), Math.sin(ang)], n: V = [-d[1], d[0]];
  const K = (a: number, b: number): V => sum(sum(c, por(d, a)), por(n, b));
  if (brillo > 0) {
    g.save(); g.globalAlpha = 0.35 * brillo;
    poligono(g, [K(-5.4, -4), K(5.4, -4), K(5.4, 4), K(-5.4, 4)], ELE.cartaL);
    g.restore();
  }
  if (canto) poligono(g, [K(-4, -3.6), K(4, -3.6), K(4, 3.6), K(-4, 3.6)], ELE.cartaM);
  poligono(g, [K(-4, -2.8), K(4, -2.8), K(4, 2.8), K(-4, 2.8)], ELE.carta);
  poligono(g, [K(-3.2, -2), K(3.2, -2), K(3.2, 2), K(-3.2, 2)], ELE.cartaM);
  poligono(g, [K(-2.4, -1.2), K(2.4, -1.2), K(2.4, 1.2), K(-2.4, 1.2)], ELE.carta);
  if (palo) { const s = K(0, 0); rect(g, Math.round(s[0]), Math.round(s[1]), 1, 1, COLOR_PALO[palo]); }
}
/* El anverso de una carta, enseñada al público: blanca, con el filete azul y el palo grande en el centro */
export function cartaAnverso(g: CanvasRenderingContext2D, c: V, palo: Palo, brillo = 1): void {
  const x = Math.round(c[0]), y = Math.round(c[1]);
  if (brillo > 0) { g.save(); g.globalAlpha = 0.3 * brillo; rect(g, x - 5, y - 6, 11, 13, COLOR_PALO[palo]); g.restore(); }
  rect(g, x - 4, y - 5, 9, 11, ELE.abrigoS);
  rect(g, x - 3, y - 4, 7, 9, ELE.cartaM);
  rect(g, x - 2, y - 3, 5, 7, "#ffffff");
  rect(g, x - 1, y - 1, 3, 3, COLOR_PALO[palo]); rect(g, x, y - 2, 1, 5, COLOR_PALO[palo]);
  rect(g, x - 2, y - 3, 1, 1, COLOR_PALO[palo]); rect(g, x + 2, y + 3, 1, 1, COLOR_PALO[palo]);
}
/* La estela de una carta lanzada: tres rayas del color de su palo que se apagan hacia atrás */
export function estelaCarta(g: CanvasRenderingContext2D, desde: V, hasta: V, palo: Palo): void {
  const d = uni(res(hasta, desde)), n: V = [-d[1], d[0]];
  g.save();
  for (const [k, a] of [[-1.6, 0.5], [0, 0.9], [1.6, 0.5]] as [number, number][]) {
    g.globalAlpha = a;
    linea(g, ...sum(desde, por(n, k)), ...sum(hasta, por(n, k * 0.4)), COLOR_PALO[palo], 1);
  }
  g.restore();
}
/* Chispas del truco: cuatro destellos alrededor de la mano */
export function destellos(g: CanvasRenderingContext2D, p: V, palo: Palo): void {
  for (const [dx, dy] of [[-4, -4], [4, -5], [5, 2], [-5, 3]] as V[]) {
    const x = Math.round(p[0] + dx), y = Math.round(p[1] + dy);
    rect(g, x, y, 1, 1, ELE.cartaM); rect(g, x - 1, y, 1, 1, COLOR_PALO[palo]); rect(g, x + 1, y, 1, 1, COLOR_PALO[palo]);
  }
}
