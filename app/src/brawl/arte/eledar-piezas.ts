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
   piv: centro de la cara. inc: inclinación (radianes, + mira abajo). La cara de perfil o tres cuartos mirando hacia
   delante (+x): la oreja larga de elfo hacia atrás y arriba, el mechón cayendo sobre la frente y la sonrisa ancha. */
export interface CaraEledar {
  boca?: "sonrisa" | "abierta" | "seria";
  ojo?: "abierto" | "guino" | "cerrado";
}
export function cabezaEledar(g: CanvasRenderingContext2D, piv: V, inc: number, cara: CaraEledar = {}, vista = 0): { boca: V } {
  // vista: 0 de perfil, 1 de tres cuartos de frente (los dos ojos, la cara más ancha hacia atrás y la sonrisa centrada)
  const d: V = [Math.cos(inc), Math.sin(inc)], u: V = [d[1], -d[0]], k = Math.max(0, Math.min(1, vista));
  const H = (a: number, b: number): V => sum(sum(piv, por(d, a)), por(u, b));
  const atras = -4 - 1.4 * k;   // hasta dónde llega la cara por detrás (en tres cuartos se ve más mejilla)
  // el pelo de atrás, por detrás de la cara (la nuca)
  poligono(g, [H(-5.8, 5.4), H(-6.8, 1), H(-5.8, -3.4), H(-3, -4), H(-2.4, 2)], ELE.pelo);
  // la cara: frente, nariz, labios, barbilla y mandíbula. Rasgos pocos y rotundos, como los de Torvrena y Cassius
  // (24-dic-2026, el usuario: «la cara se ve rara»): ojos grandes y oscuros con su brillo, cejas, una sombrita bajo la
  // nariz, la sonrisa con una sola fila de dientes, y la sombra solo como una línea en la mandíbula (antes era una mancha
  // malva que parecía barba, con un píxel suelto que parecía un grano)
  poligono(g, [H(-3.6, 5.2), H(2.6, 6.2), H(5.6, 3.6), H(7 - 0.6 * k, 0.6), H(5.8 - 0.4 * k, -0.4), H(6 - 0.4 * k, -2.4), H(5, -3.8), H(3, -5.8), H(0, -6), H(atras + 1.4, -3.6), H(atras, 0.4)], ELE.piel);
  linea(g, ...H(atras + 0.6, -1.4), ...H(0, -5.4), ELE.pielS, 1);
  // la nariz: la sombra de debajo y del lado de atrás
  const na = 6.2 - 0.9 * k;
  linea(g, ...H(na - 1.2, -0.6), ...H(na - 0.2, -0.6), ELE.pielS, 1);
  // los ojos: pestañas oscuras encima, iris oscuro gris azulado con un brillo blanco; en tres cuartos, el lejano más
  // pequeño junto a la nariz
  const ojo = cara.ojo ?? "abierto";
  const ojos: [number, number][] = k > 0.4 ? [[0.2, 2], [4.4, 1]] : [[2.6, 2]];   // con el puente de la nariz entre los dos
  ojos.forEach(([a, w], i) => {
    const o = H(a, 1), x = Math.round(o[0]), y = Math.round(o[1]);
    const abierto = ojo === "abierto" || (ojo === "guino" && i === 1);
    if (abierto) {
      rect(g, x, y, w, 2, ELE.ojo);
      rect(g, x, y, 1, 1, "#ffffff");
      rect(g, x - (i === 0 ? 1 : 0), y - 1, w + (i === 0 ? 1 : 0), 1, ELE.ojoS);
    } else if (ojo === "guino") {
      rect(g, x - 1, y, 1, 1, ELE.ojoS); rect(g, x, y - 1, w, 1, ELE.ojoS); rect(g, x + w, y, 1, 1, ELE.ojoS);
    } else rect(g, x - 1, y, w + 2, 1, ELE.ojoS);
    // la ceja, gruesa y algo levantada (chulería), con una fila de piel entre ella y el ojo
    // (cada una solo sobre su ojo, con hueco entre las dos: juntas, con el mechón, eran una barra de lado a lado)
    rect(g, x, y - 3, w, 1, ELE.pelo);
    if (i === 0) rect(g, x - 1, y - 2, 1, 1, ELE.pelo);
  });
  // la boca: la sonrisa ancha con una sola fila de dientes y el colmillo. De perfil llega hasta casi la mejilla; de
  // tres cuartos se estrecha y se centra bajo la nariz (con el ancho de perfil, en el remate se veía enorme)
  const m0 = 1 + 1.6 * k, m1 = 6.2 - 1.1 * k, mm = (m0 + m1) / 2;
  const boca = cara.boca ?? "sonrisa";
  if (boca === "sonrisa") {
    poligono(g, [H(m1, -1.4), H(mm, -1.9), H(m0, -1.4), H(m0 + 0.6, -2.3), H(m0 + 1.2, -2.8), H(m1 - 1, -2.7), H(m1 - 0.4, -2.1)], ELE.boca);
    linea(g, ...H(m1 - 0.6, -2), ...H(m0 + 0.8, -2.1), ELE.dientes, 1);
    const cm = H(m1 - 1.4, -2.6); rect(g, Math.round(cm[0]), Math.round(cm[1]), 1, 1, ELE.dientes);
  } else if (boca === "abierta") {
    poligono(g, [H(m1, -1.4), H(mm, -1.9), H(m0 + 0.4, -1.6), H(m0 + 1, -4), H(m1 - 0.8, -4)], ELE.boca);
    linea(g, ...H(m1 - 0.6, -2), ...H(m0 + 1.2, -2.1), ELE.dientes, 1);
  } else linea(g, ...H(m1 - 0.4, -2.2), ...H(m0 + 1, -2.5), ELE.boca, 1);
  // el pelo de arriba, como en la ilustración: volumen arriba peinado hacia atrás, un remolino que sobresale sobre la
  // frente, puntas sueltas en la nuca, la patilla delante de la oreja y el mechón que cae en dos puntas. Las luces y
  // las sombras siguen la dirección del peinado (antes era un casco liso con una sola raya de luz)
  poligono(g, curvaSuave([H(-5.8, 5.2), H(-6.9, 6.4), H(-5.6, 8.4), H(-3, 10), H(0.6, 10.8), H(3.8, 10.4), H(6.2, 9), H(7.6, 7.2), H(6.4, 6.4), H(5, 6.2), H(2.6, 6.1), H(0, 6.2), H(-2.2, 5.2), H(-3.2, 3.4)], 3), ELE.pelo);
  // las puntas de la nuca
  poligono(g, [H(-5.2, 5.6), H(-7.2, 4.4), H(-5.8, 3.6)], ELE.pelo);
  poligono(g, [H(-5.4, 3.8), H(-6.6, 2), H(-5, 1.8)], ELE.peloS);
  // la patilla, corta y en el borde de la cara (larga y metida en la mejilla parecía una raya en la cara)
  poligono(g, [H(atras + 0.4, 4.6), H(atras + 1.6, 4.4), H(atras + 1.4, 2.6), H(atras + 0.4, 2.8)], ELE.pelo);
  // sombra bajo el remolino, sobre la frente
  linea(g, ...H(0.2, 6.6), ...H(5.4, 6.8), ELE.peloS, 1);
  // el mechón que cae sobre la frente, en dos puntas, sin llegar a los ojos
  poligono(g, [H(3.8 - k, 7), H(6 - k, 6.6), H(5.6 - k, 4.6), H(4.9 - k, 5.6), H(4.2 - k, 4.3), H(3.4 - k, 5.8)], ELE.pelo);
  linea(g, ...H(5.2 - k, 6.6), ...H(5.4 - k, 5), ELE.peloS, 1);
  // las luces: mechones peinados hacia atrás
  linea(g, ...H(-3.8, 8.8), ...H(0.4, 10.2), ELE.peloL, 1);
  linea(g, ...H(1.4, 10), ...H(5.2, 9.2), ELE.peloL, 1);
  linea(g, ...H(-1.6, 7.6), ...H(2.4, 8.6), ELE.peloL, 1);
  // la oreja de elfo, por encima del pelo (como en la ilustración; debajo, el pelo nuevo la tapaba): larga, en punta
  // hacia atrás y arriba, con su sombra malva
  const oa = -1.6 - 1.4 * k;
  poligono(g, [H(oa, 1.6), H(oa - 7.8, 6.6), H(oa - 5, 3), H(oa - 0.8, -1.2)], ELE.piel);
  linea(g, ...H(oa - 0.6, 0.6), ...H(oa - 6, 4.8), ELE.pielS, 1);
  return { boca: H(mm, -2.6) };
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
