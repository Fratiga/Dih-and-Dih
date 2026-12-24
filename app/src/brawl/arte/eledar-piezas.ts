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
   Valores separados: la piel clara y el pelo castaño oscuro bien distintos; el abrigo azul petróleo oscuro con estrellas
   blancas, y su forro gris lavanda (mucho más claro) para que la capucha se lea; los guantes y las botas de cuero marrón,
   más cálidos que el abrigo; la camisa blanca da el contraste en el pecho. */
export const ELE = {
  piel: "#f3c7b3", pielS: "#d29a88", pielL: "#ffe1d2", boca: "#3a1820", dientes: "#fbf7ee",
  pelo: "#4a2b1b", peloS: "#2c1910", peloL: "#70452e",
  ojo: "#8ea4bd", ojoS: "#1f2436",
  camisa: "#f4f1ec", camisaS: "#cbc2da",
  abrigo: "#233a52", abrigoS: "#152438", abrigoL: "#36577a", estrella: "#eef2ff",
  forro: "#bab2d0", forroS: "#8e87a9",
  cuero: "#7a4a2c", cueroS: "#4e2d1a", cueroL: "#a26b43",
  oro: "#f3c24a", oroS: "#b4832a",
  faja: "#3c78c6", fajaL: "#eef4ff",
  pantalon: "#2a3149", pantalonS: "#1a1f31",
  carta: "#2b3fa6", cartaL: "#6d88ff", cartaM: "#f2f4ff",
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
export function cabezaEledar(g: CanvasRenderingContext2D, piv: V, inc: number, cara: CaraEledar = {}): { boca: V } {
  const d: V = [Math.cos(inc), Math.sin(inc)], u: V = [d[1], -d[0]];
  const H = (a: number, b: number): V => sum(sum(piv, por(d, a)), por(u, b));
  // el pelo de atrás, por detrás de la cara (la nuca)
  poligono(g, [H(-5.6, 5.4), H(-6.6, 1), H(-5.6, -3.4), H(-3, -4), H(-2.4, 2)], ELE.pelo);
  // la cara: frente, nariz, labios, barbilla y mandíbula
  poligono(g, [H(-3.6, 5.2), H(2.6, 6.2), H(5.6, 3.6), H(7.2, 0.6), H(5.8, -0.4), H(6, -2.4), H(5, -3.6), H(3.2, -5.6), H(0.2, -5.8), H(-2.6, -3.6), H(-4, 0.4)], ELE.piel);
  poligono(g, [H(-4, 0.4), H(-2.6, -3.6), H(0.2, -5.8), H(-1.2, -2.4), H(-2.2, 1.6)], ELE.pielS);
  linea(g, ...H(6.8, 0.8), ...H(5.8, -0.2), ELE.pielS, 1);
  // el ojo gris azulado, con el párpado y la ceja oscuros
  const ojo = cara.ojo ?? "abierto";
  if (ojo === "abierto") {
    rect(g, Math.round(H(2.8, 1.4)[0]), Math.round(H(2.8, 1.4)[1]), 2, 2, ELE.ojo);
    rect(g, Math.round(H(3.4, 1.4)[0]), Math.round(H(3.4, 1.4)[1]), 1, 1, ELE.ojoS);
    linea(g, ...H(1.8, 2.6), ...H(4.6, 2.4), ELE.ojoS, 1);
  } else if (ojo === "guino") {
    linea(g, ...H(1.8, 1.6), ...H(3.2, 1), ELE.ojoS, 1); linea(g, ...H(3.2, 1), ...H(4.6, 1.6), ELE.ojoS, 1);
  } else linea(g, ...H(1.8, 1.4), ...H(4.6, 1.4), ELE.ojoS, 1);
  linea(g, ...H(1.2, 4), ...H(4.8, 3.6), ELE.pelo, 1);
  // la boca: la sonrisa ancha de oreja a oreja, con los dientes y el colmillo
  const boca = cara.boca ?? "sonrisa";
  // la sonrisa ancha es su seña: grande, con los dientes de arriba y el colmillo (con una rayita no se leía)
  if (boca === "sonrisa") {
    poligono(g, [H(6.4, -1.4), H(3.6, -1.8), H(1.2, -1.2), H(1.8, -3.6), H(4, -4.2), H(5.8, -3.4)], ELE.boca);
    poligono(g, [H(6, -1.7), H(3.6, -2), H(1.8, -1.8), H(2.2, -2.9), H(5.6, -2.8)], ELE.dientes);
    rect(g, Math.round(H(5, -3.4)[0]), Math.round(H(5, -3.4)[1]), 1, 1, ELE.dientes);
  } else if (boca === "abierta") {
    poligono(g, [H(6.4, -1.4), H(3.4, -1.8), H(1.4, -1.6), H(2.2, -4.8), H(5.4, -4.8)], ELE.boca);
    poligono(g, [H(6, -1.7), H(2.4, -2), H(2.6, -2.7), H(5.6, -2.6)], ELE.dientes);
  } else linea(g, ...H(6, -2.2), ...H(2, -2.6), ELE.boca, 1);
  // la oreja de elfo: larga, en punta hacia atrás y arriba
  poligono(g, [H(-1.6, 1.6), H(-9.4, 6.6), H(-6.6, 3), H(-2.4, -1.2)], ELE.piel);
  linea(g, ...H(-2.2, 0.6), ...H(-7.6, 4.8), ELE.pielS, 1);
  // el pelo de arriba: peinado hacia un lado, con volumen, y el mechón que cae sobre la frente
  poligono(g, curvaSuave([H(-5.6, 5.4), H(-4.6, 8.4), H(-0.6, 9.8), H(3.6, 9.2), H(6.6, 7.2), H(6.4, 5.6), H(4.2, 5.8), H(2.4, 5.2), H(-0.4, 5.6), H(-2.4, 4.4), H(-3.4, 2.4)], 3), ELE.pelo);
  poligono(g, [H(3.6, 6.4), H(5.6, 5.8), H(5, 2.2), H(4.2, 3.6), H(3.2, 4.6)], ELE.pelo);
  linea(g, ...H(-3.2, 8.2), ...H(2.6, 9.2), ELE.peloL, 1);
  linea(g, ...H(1, 6.4), ...H(4.4, 7.6), ELE.peloS, 1);
  return { boca: H(4, -2.6) };
}

/* ---------- Torso, abrigo y camisa ----------
   N: cuello; W: cintura; C: cadera. El abrigo abierto por delante deja ver la camisa blanca con sus botones y el
   medallón de oro; el cuello alto del abrigo se levanta por detrás de la nuca y la capucha cae sobre el hombro de
   atrás, con su forro gris lavanda. El cinturón marrón con hebilla y la faja de rayas van en la cintura. */
const frenteDe = (a: V, b: V): V => { const d = uni(res(b, a)); return [d[1], -d[0]]; };
export function torsoEledar(g: CanvasRenderingContext2D, N: V, W: V, C: V): void {
  const f = frenteDe(N, C), at = por(f, -1);
  const P = (base: V, k: number): V => sum(base, por(f, k));
  // el abrigo: hombros anchos, cintura y cadera
  poligono(g, [P(N, -5), P(N, 4.4), P(W, 4.4), P(C, 5), P(C, -5.6), P(W, -5)], ELE.abrigo);
  poligono(g, [P(N, -5), P(N, -2.6), P(W, -2.4), P(C, -3), P(C, -5.6), P(W, -5)], ELE.abrigoS);
  // la camisa blanca que asoma por la abertura del abrigo, en pico, con dos botones
  poligono(g, [P(N, 1), P(N, 4.2), lerp(P(N, 4), P(W, 3.6), 0.6), P(W, 2.4), P(W, 1.4)], ELE.camisa);
  linea(g, ...P(N, 1.2), ...P(W, 1.6), ELE.camisaS, 1);
  for (const k of [0.35, 0.6]) { const b = lerp(P(N, 3.2), P(W, 2.8), k); rect(g, Math.round(b[0]), Math.round(b[1]), 1, 1, ELE.camisaS); }
  // el cuello de la camisa, abierto y levantado, que asoma bajo la barbilla (el brazo cercano tapa el pecho casi siempre)
  const arr = por(uni(res(N, C)), 1);
  poligono(g, [sum(P(N, 0.4), por(arr, 4)), sum(P(N, 3.4), por(arr, 3)), P(N, 4.6), P(N, 2.4), P(N, 0.6)], ELE.camisa);
  linea(g, ...sum(P(N, 3.4), por(arr, 3)), ...P(N, 2.6), ELE.camisaS, 1);
  // las solapas del abrigo, más claras
  linea(g, ...P(N, 4.4), ...P(W, 3.6), ELE.abrigoL, 1);
  // el medallón de oro, colgado de su cadena
  // la cadena corta y oscura (larga y amarilla parecía una llave) y el medallón redondo, que es lo que tiene que verse
  const med = lerp(P(N, 3), P(W, 2.8), 0.45);
  linea(g, ...lerp(P(N, 2.4), med, 0.3), ...med, ELE.oroS, 1);
  disco(g, med[0], med[1], 1.9, ELE.oroS); disco(g, med[0] - 0.3, med[1] - 0.3, 1.2, ELE.oro); rect(g, Math.round(med[0]) - 1, Math.round(med[1]) - 1, 1, 1, "#fff2c0");
  // el cinturón con la hebilla y la faja de rayas que cuelga
  const cin0 = lerp(W, C, 0.55);
  poligono(g, [P(cin0, -5.2), P(cin0, 4.6), sum(P(cin0, 4.6), [0, 2]), sum(P(cin0, -5.2), [0, 2])], ELE.cuero);
  linea(g, ...P(cin0, -5), ...P(cin0, 4.4), ELE.cueroL, 1);
  const heb = P(cin0, 3.2); rect(g, Math.round(heb[0]), Math.round(heb[1]), 2, 2, ELE.oro);
  const fj = P(cin0, 1.4);
  for (let i = 0; i < 3; i++) linea(g, Math.round(fj[0]) - 1 + i, Math.round(fj[1]) + 2, Math.round(fj[0]) - 2 + i, Math.round(fj[1]) + 8, i === 1 ? ELE.fajaL : ELE.faja, 1);
  // estrellas y lunas del abrigo
  estrellas(g, [P(lerp(N, W, 0.35), -3.6), P(lerp(W, C, 0.2), -1), P(lerp(N, W, 0.7), 3.8)]);
  // el cuello alto del abrigo, levantado por detrás de la nuca, y la capucha caída sobre el hombro de atrás
  const nuca = P(N, -3.4), arriba = sum(nuca, por(uni(res(N, C)), 6));
  poligono(g, [P(N, -4.6), sum(arriba, por(at, 1)), sum(arriba, por(f, 3)), P(N, 1.4)], ELE.abrigo);
  linea(g, ...sum(arriba, por(at, 0.6)), ...sum(arriba, por(f, 2.6)), ELE.abrigoL, 1);
  const cap = sum(P(N, -5.2), por(uni(res(C, N)), 3));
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
   El abrigo llega hasta las rodillas y va abierto por delante: el faldón de atrás cae por detrás de las piernas (se va
   con el viento: vuelo) y el de delante tapa el muslo de delante. rodillas: para que la tela caiga sobre ellas. */
export function faldonAtras(g: CanvasRenderingContext2D, W: V, C: V, rodillas: [V, V], vuelo: V = [0, 0]): void {
  const f = frenteDe(W, C), at = por(f, -1), baja = Math.max(rodillas[0][1], rodillas[1][1]) + 4;
  const bajo: V = [C[0] + at[0] * 8 + vuelo[0], baja + vuelo[1]];
  const pts = curvaSuave([sum(C, por(at, 5.4)), sum(lerp(C, bajo, 0.5), por(at, 1.4)), bajo, [bajo[0] + 6 + vuelo[0] * 0.3, baja + 1 + vuelo[1] * 0.5], sum(C, por(f, 1))], 3);
  poligono(g, pts, ELE.abrigoS);
  linea(g, ...sum(bajo, [1, -1]), ...[bajo[0] + 5 + vuelo[0] * 0.3, baja + vuelo[1] * 0.5], ELE.forro, 1);
}
export function faldonDelante(g: CanvasRenderingContext2D, W: V, C: V, rodillas: [V, V], vuelo: V = [0, 0]): void {
  const f = frenteDe(W, C), baja = Math.max(rodillas[0][1], rodillas[1][1]) + 3;
  const rod = rodillas[0][0] * f[0] > rodillas[1][0] * f[0] ? rodillas[0] : rodillas[1];
  const bajo: V = [lerp(C, rod, 0.7)[0] + vuelo[0] * 0.5, baja + vuelo[1] * 0.4];
  poligono(g, curvaSuave([sum(C, por(f, 5)), [bajo[0] + f[0] * 3, bajo[1] - 1], bajo, [bajo[0] - f[0] * 5 + vuelo[0] * 0.4, bajo[1] + 1], sum(C, por(f, -2))], 3), ELE.abrigo);
  linea(g, ...sum(C, por(f, 4.6)), ...[bajo[0] + f[0] * 2.6, bajo[1] - 1], ELE.abrigoL, 1);
  estrellas(g, [lerp(C, bajo, 0.5), [bajo[0] - f[0] * 2, bajo[1] - 3]]);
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
  const base = cerca ? ELE.pantalon : ELE.pantalonS;
  miembro(g, cad, rod, 3.2, 2.7, base, ELE.pantalonS, cerca ? "#3b4462" : null);
  miembro(g, rod, tob, 2.7, 2.3, base, ELE.pantalonS, null);
  // bota de cuero hasta media pierna
  const cana = lerp(rod, tob, 0.5);
  miembro(g, cana, tob, 2.5, 2.4, cerca ? ELE.cuero : ELE.cueroS, ELE.cueroS, null);
  const d = uni(res(punta, tob)), n: V = [-d[1], d[0]];
  poligono(g, [sum(tob, por(n, -2.2)), sum(punta, por(n, -1)), sum(punta, por(n, 1.2)), sum(tob, por(n, 2))], cerca ? ELE.cuero : ELE.cueroS);
  linea(g, ...sum(tob, por(n, 1.8)), ...sum(punta, por(n, 1.1)), ELE.cueroS, 1);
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
