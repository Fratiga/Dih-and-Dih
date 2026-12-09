/* Brawl: las piezas de dibujo de Cassius Coldgrave (docs/brawl/cassius-animacion.md). Son suyas: sombrero de ala
   ancha con pluma, pelo largo, barba, cigarro, poncho con ribete de triángulos, camisa crema, pantalón ancho, paño
   verde en la cadera, guantes, botas de vaquero y la ballesta de mano. La técnica (puntos en píxeles desde los pies,
   mirando a la derecha; contorno al final) es la común de Brawl. Referencias de aspecto en docs/juego-de-pelea.md. */
import { disco, linea, poligono, rect } from "./pixel.ts";
import { miembro } from "../cuerpo/dibujo.ts";
import { caja, lerp, por, res, sum, uni } from "./torvrena-fuerte.ts";
import type { TipoMano, V } from "./torvrena-fuerte.ts";

/* ---------- Paleta ---------- */
/* Valores separados: piel media, pelo y barba más oscuros que la piel, guantes y botas de cuero más rojizo. Sombrero,
   poncho y pantalón del mismo rojo anaranjado, como en las referencias. */
export const CAS = {
  sombrero: "#d4572a", sombreroS: "#9e3b1a", sombreroL: "#f08049", cinta: "#6e1d2a", pluma: "#f4cc4e", plumaS: "#b8892a",
  piel: "#b07a50", pielS: "#82543a", pielL: "#cd9466", nariz: "#c48a5c",
  pelo: "#5a351f", peloS: "#3a2114", peloL: "#7c4c2c",
  camisa: "#efe7c6", camisaS: "#c8bd94", camisaL: "#fffbe8",
  poncho: "#d6562a", ponchoS: "#9c391a", ponchoL: "#f07a46", ribete: "#f4b834",
  pantalon: "#c64e2a", pantalonS: "#8f361b", pantalonL: "#e06a3c",
  pano: "#3f9a42", panoS: "#2a6c2f",
  cuero: "#8b5432", cueroS: "#5e3520", cueroL: "#b0744a", cinturon: "#5e3b22",
  madera: "#9a6438", maderaS: "#62401f", metal: "#c2c7d0", metalS: "#7c818c", cuerda: "#ece4cc",
  dientes: "#f8f2e0", dientesS: "#c9c0a8", sombra: "#160d12", oro: "#f2c94c", ojo: "#f6f0de", sudor: "#9fd8ff",
  cigarro: "#f2ede0", brasa: "#ff8a3d",
};
export const CONTORNO_C = "#0a0710";

/* ---------- Cabeza y sombrero ---------- */

export interface CaraCassius {
  boca?: "sonrisa" | "dientes" | "abierta" | "sopla";
  ojo?: boolean;        // con miedo: le asoma un ojo bajo el ala
  sudor?: number;       // gotas de sudor (0 a 2)
  cigarro?: number;     // ángulo del cigarro respecto a la cara (grados, + hacia abajo); NaN: sin cigarro
  brasa?: boolean;
}
/* Cabeza de perfil o tres cuartos, mirando hacia delante (+x). piv: centro de la cara. inc: inclinación (radianes,
   + mira abajo). ala: inclinación propia del sombrero sobre la cabeza (+ la punta del ala baja). alza: el sombrero
   se separa de la cabeza (píxeles). pelo: hacia dónde se va el pelo (inercia). Devuelve la punta del cigarro. */
export function cabezaCassius(g: CanvasRenderingContext2D, piv: V, inc: number, cara: CaraCassius = {}, ala = 0, alza = 0, pelo: V = [0, 0]): V {
  const d: V = [Math.cos(inc), Math.sin(inc)];
  const n: V = [-d[1], d[0]];
  const P = (a: number, b: number): V => sum(sum(piv, por(d, a)), por(n, b));
  // pelo largo por detrás: de la nuca hasta los hombros, en mechones
  // pelo largo por detrás: cae de la nuca hasta los hombros y se abre en tres mechones
  const cae = (a: number, b: number, k: number): V => sum(P(a, b), por(pelo, k));
  poligono(g, [P(-1, -4), P(-5, -3.5), P(-6.5, 1), cae(-8, 6, 1), cae(-6.5, 5, 0.8), cae(-6, 7.5, 1), cae(-4.5, 6, 0.7), cae(-3, 7, 0.8), P(-2.5, 4), P(-2, 0)], CAS.pelo);
  linea(g, ...P(-4.5, -1), ...cae(-6.2, 6, 0.9), CAS.peloS, 1);
  linea(g, ...P(-5, -2.5), ...cae(-7, 3, 0.5), CAS.peloL, 1);
  // cara: alargada, con la mandíbula ancha y la nariz grande
  poligono(g, [P(-3, -3.5), P(3, -3.5), P(4, -1), P(4.5, 2), P(4, 5), P(1, 6), P(-2, 5), P(-3, 2)], CAS.piel);
  poligono(g, [P(-3, -3.5), P(-1.5, -3.5), P(-1.5, 4), P(-2.5, 4.5), P(-3, 2)], CAS.pielS);
  // nariz: sobresale del perfil
  poligono(g, [P(4, -1.5), P(6.5, 0.8), P(4.5, 1.2)], CAS.nariz);
  // patilla y barba fina por la mandíbula, perilla en la barbilla
  linea(g, ...P(-1.5, -1), ...P(-1.5, 4), CAS.pelo, 1);
  poligono(g, [P(-1.5, 4), P(1, 5.5), P(3.5, 5), P(4.5, 6.5), P(2, 8), P(-0.5, 6.5)], CAS.pelo);
  // oreja con el aro dorado
  const oreja = P(-0.5, 0.5);
  rect(g, Math.round(oreja[0]), Math.round(oreja[1]), 1, 2, CAS.pielS);
  const aro = P(-0.5, 2.6);
  rect(g, Math.round(aro[0]), Math.round(aro[1]), 1, 1, CAS.oro);
  // boca: la sonrisa enorme, la seña de Cassius
  const boca = cara.boca ?? "sonrisa";
  if (boca === "sonrisa" || boca === "dientes") {
    poligono(g, [P(0.5, 2), P(5, 1.6), P(5.2, 4.6), P(1.5, 4.6)], CAS.sombra);
    poligono(g, [P(1, 2.3), P(4.8, 2), P(4.8, 4.2), P(1.8, 4.2)], CAS.dientes);
    linea(g, ...P(1.4, 3.2), ...P(4.8, 3.1), boca === "dientes" ? CAS.sombra : CAS.dientesS, 1);
  } else if (boca === "abierta") {
    // boca abierta del susto: hueco oscuro con la fila de dientes de arriba
    poligono(g, [P(1, 2), P(5.2, 1.6), P(5, 5.4), P(2, 5.4)], CAS.sombra);
    poligono(g, [P(1.4, 2.2), P(5, 1.9), P(5, 3), P(1.6, 3.2)], CAS.dientes);
  } else {
    // sopla: labios en pico, hacia delante
    poligono(g, [P(4, 2.4), P(5.6, 2.6), P(5.6, 3.8), P(4, 3.8)], CAS.pielS);
    rect(g, Math.round(P(5.4, 3)[0]), Math.round(P(5.4, 3)[1]), 1, 1, CAS.sombra);
  }
  // bigote encima de la boca, con las puntas caídas
  poligono(g, [P(0.5, 1), P(4.8, 1.2), P(6, 2.8), P(4.6, 2.2), P(1, 2.4)], CAS.pelo);
  // cigarro desde la comisura (con la boca abierta o soplando, cuelga de la otra)
  let puntaCig: V = P(8, 3);
  if (!Number.isNaN(cara.cigarro ?? 0)) {
    const a = inc + ((cara.cigarro ?? 12) * Math.PI) / 180, dc: V = [Math.cos(a), Math.sin(a)];
    const c0 = boca === "sopla" || boca === "abierta" ? P(1.5, 4.6) : P(4.6, 3.6);
    puntaCig = sum(c0, por(dc, 4));
    linea(g, ...c0, ...puntaCig, CAS.cigarro, 1);
    rect(g, Math.round(puntaCig[0]), Math.round(puntaCig[1]), 1, 1, cara.brasa ? "#ffd27a" : CAS.brasa);
  }
  // ojos: la franja de sombra del ala; con miedo asoma uno
  poligono(g, [P(-1.2, -3.6), P(5, -3.8), P(5.4, -1.4), P(-1.2, -1.2)], CAS.sombra);
  if (cara.ojo) {
    const o = P(3, -2.4);
    rect(g, Math.round(o[0]) - 1, Math.round(o[1]), 3, 1, CAS.ojo);
    rect(g, Math.round(o[0]) + 1, Math.round(o[1]), 1, 1, CAS.sombra);
  }
  for (let i = 0; i < (cara.sudor ?? 0); i++) {
    const s = P(1.5 + i * 2.5, -0.8 + i * 1.5);
    rect(g, Math.round(s[0]), Math.round(s[1]), 1, 2, CAS.sudor);
  }
  sombreroCassius(g, sum(sum(piv, por(d, 0.6)), por(n, -4.4 - alza)), inc + ala);
  return puntaCig;
}

/* Sombrero de ala ancha: copa baja con hendidura y cinta granate, pluma amarilla tumbada hacia atrás, ala larga y
   plana algo caída por delante (la que tapa los ojos). base: centro de la boca de la copa. */
export function sombreroCassius(g: CanvasRenderingContext2D, base: V, ang: number): void {
  const da: V = [Math.cos(ang), Math.sin(ang)], na: V = [-da[1], da[0]];
  const H = (a: number, b: number): V => sum(sum(base, por(da, a)), por(na, b));
  // pluma, por detrás de la copa: nace en la cinta y se tumba hacia atrás y arriba, con su raquis
  poligono(g, [H(-3, -1), H(-7, -6), H(-11, -9), H(-12, -8), H(-9, -4), H(-4, 0)], CAS.pluma);
  linea(g, ...H(-3, -0.5), ...H(-11, -8.4), CAS.plumaS, 1);
  // copa
  poligono(g, [H(-5, 0), H(-4.4, -4.6), H(-2, -5.6), H(0, -4.8), H(2, -5.6), H(4.4, -4.6), H(5, 0)], CAS.sombrero);
  poligono(g, [H(-5, 0), H(-4.4, -4.6), H(-3, -5.2), H(-3, 0)], CAS.sombreroS);
  linea(g, ...H(1, -4.8), ...H(3.6, -4.2), CAS.sombreroL, 1);
  poligono(g, [H(-5, 0.2), H(5, 0.2), H(5, -1.6), H(-5, -1.6)], CAS.cinta);
  // ala: más larga delante, fina, con la cara de debajo en sombra
  poligono(g, [H(-12, 1), H(-10, -0.4), H(10, -0.4), H(13.5, 0.4), H(14, 1.8), H(10, 1.6), H(-10, 1.8)], CAS.sombrero);
  linea(g, ...H(-11, 1.6), ...H(13, 1.6), CAS.sombreroS, 1);
  linea(g, ...H(-8, -0.4), ...H(10, -0.4), CAS.sombreroL, 1);
}

/* ---------- Torso, poncho y cintura ---------- */

/* Camisa crema del cuello a la cintura, cinturón con hebilla y funda, y el paño verde. N cuello, W cintura, C cadera.
   frente: 0 de perfil, 1 de tres cuartos de frente (ensancha el pecho). */
export function torsoCassius(g: CanvasRenderingContext2D, N: V, W: V, C: V, frente = 0.5, funda = true): void {
  const d = uni(res(N, W)), n: V = [d[1], -d[0]];   // n: hacia delante del pecho
  const ancho = 3.6 + frente * 1.4;
  const T = (base: V, a: number, b: number): V => sum(sum(base, por(n, a)), por(d, b));
  // cuello
  poligono(g, [T(N, -1, 3), T(N, 1.5, 3), T(N, 1.5, -0.5), T(N, -1, -0.5)], CAS.pielS);
  // camisa: pecho algo más ancho que la cintura
  poligono(g, [T(N, -ancho + 0.5, 0), T(N, ancho, 0), T(W, ancho - 0.8, 0), T(W, -ancho + 1, 0)], CAS.camisa);
  poligono(g, [T(N, -ancho + 0.5, 0), T(N, -ancho + 2, 0), T(W, -ancho + 2.2, 0), T(W, -ancho + 1, 0)], CAS.camisaS);
  linea(g, ...T(N, ancho - 1, -1), ...T(W, ancho - 1.6, 1), CAS.camisaL, 1);
  // cuello abierto en pico
  poligono(g, [T(N, 0.5, 0.2), T(N, 2.6, 0.2), T(N, 1.6, -2.6)], CAS.pielS);
  // pantalón hasta el cinturón
  poligono(g, [T(W, -ancho + 1, 0), T(W, ancho - 0.8, 0), T(C, ancho - 0.2, 0), T(C, -ancho + 0.4, 0)], CAS.pantalon);
  poligono(g, [T(W, -ancho + 1, -1), T(W, -ancho + 2.2, -1), T(C, -ancho + 1.6, 0), T(C, -ancho + 0.4, 0)], CAS.pantalonS);
  // paño verde: cuelga del cinturón por delante de la cadera hasta la entrepierna, un poco más estrecho abajo
  poligono(g, [T(W, -1, -0.5), T(W, ancho - 0.4, -0.5), T(C, ancho - 0.6, -3), T(C, 0.4, -3.5)], CAS.pano);
  linea(g, ...T(W, -1, -0.8), ...T(C, 0.4, -3.2), CAS.panoS, 1);
  // cinturón con hebilla dorada
  poligono(g, [T(W, -ancho + 0.8, 0.8), T(W, ancho - 0.4, 0.8), T(W, ancho - 0.4, -1), T(W, -ancho + 0.8, -1)], CAS.cinturon);
  const hebilla = T(W, ancho - 1.6, 0);
  rect(g, Math.round(hebilla[0]) - 1, Math.round(hebilla[1]) - 1, 2, 2, CAS.oro);
  if (funda) {
    // funda de la ballesta: una bolsa pequeña colgando del cinturón, en la cadera de atrás
    poligono(g, [T(W, -ancho - 1, -0.5), T(W, -ancho + 1.5, -0.5), T(C, -ancho + 1.5, -1), T(C, -ancho - 0.5, -2)], CAS.cueroS);
  }
}

/* Poncho sobre los hombros, como una capa corta: tapa los hombros, deja ver la camisa por delante, cae por la
   espalda hasta la cintura y lleva el ribete de triángulos amarillos. vuelo: cuánto se va el borde de atrás (inercia);
   abierto: 0 cae, 1 se levanta hacia atrás. Va encima del torso y debajo del brazo de la ballesta. */
export function ponchoCassius(g: CanvasRenderingContext2D, N: V, W: V, vuelo: V = [0, 0], abierto = 0): void {
  const d = uni(res(N, W)), n: V = [d[1], -d[0]];
  const T = (base: V, a: number, b: number): V => sum(sum(base, por(n, a)), por(d, b));
  const largo = Math.hypot(N[0] - W[0], N[1] - W[1]);
  const pecho = T(N, 4.5, -5.5);                                         // borde de delante, sobre el pecho
  const atras = sum(T(N, -9 - abierto * 5, -largo + 1 + abierto * 7), vuelo);   // punta de atrás, a la altura de la cintura
  const medio = sum(lerp(pecho, atras, 0.5), por(d, -2 + abierto * 2));     // el borde cuelga un poco entre las dos
  const pts: V[] = [T(N, 1.5, 1.5), T(N, 4, -0.5), pecho, medio, atras, T(N, -6 - abierto * 3, -2), T(N, -3, 1.5)];
  poligono(g, pts, CAS.poncho);
  // sombra de la parte de atrás y pliegues que bajan de los hombros
  poligono(g, [T(N, -3, 1.5), T(N, -6 - abierto * 3, -2), atras, lerp(medio, atras, 0.45)], CAS.ponchoS);
  linea(g, ...T(N, 1, 0), ...lerp(pecho, medio, 0.6), CAS.ponchoS, 1);
  linea(g, ...T(N, 2.5, 0.8), ...T(N, 4.2, -2.5), CAS.ponchoL, 1);
  // ribete: una banda amarilla con triángulos que apuntan hacia arriba
  const borde: V[] = [pecho, medio, atras];
  for (let k = 0; k < 2; k++) {
    const a = borde[k], b = borde[k + 1], arriba = uni(sum(res(T(N, 0, 0), lerp(a, b, 0.5)), [0, 0]));
    linea(g, ...sum(a, por(arriba, 0.6)), ...sum(b, por(arriba, 0.6)), CAS.ribete, 1);
    const nTri = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4));
    for (let i = 0; i < nTri; i++) {
      const p0 = lerp(a, b, (i + 0.2) / nTri), p1 = lerp(a, b, (i + 0.8) / nTri), pc = sum(lerp(p0, p1, 0.5), por(arriba, 3));
      poligono(g, [sum(p0, por(arriba, 1)), sum(p1, por(arriba, 1)), pc], CAS.ribete);
    }
  }
}

/* ---------- Manos con guante ---------- */

function manoGuante(g: CanvasRenderingContext2D, m: V, dir: V, tipo: TipoMano, cerca: boolean, angMango = 0, haciaCodo: V = [0, 1]): void {
  const k = cerca ? CAS.cuero : CAS.cueroS, ks = cerca ? CAS.cueroS : "#3e2617", kl = cerca ? CAS.cueroL : null;
  if (tipo === "agarre") {
    // puño cerrado sobre la empuñadura: un bloque de 4×3 con los nudillos
    const da: V = [Math.cos(angMango), Math.sin(angMango)];
    let na: V = [-da[1], da[0]];
    if (na[0] * haciaCodo[0] + na[1] * haciaCodo[1] < 0) na = [-na[0], -na[1]];
    poligono(g, caja(m, da, na, -2.2, 2.2, -1.8, 2.4), k);
    linea(g, ...sum(m, sum(por(da, -1.6), por(na, -1.4))), ...sum(m, sum(por(da, 1.6), por(na, -1.4))), ks, 1);
    if (kl) linea(g, ...sum(m, sum(por(da, -1.4), por(na, 1.8))), ...sum(m, sum(por(da, 1), por(na, 1.8))), kl, 1);
    return;
  }
  const n: V = [-dir[1], dir[0]];
  if (tipo === "abierta") {
    poligono(g, caja(m, dir, n, -1.2, 1.4, -1.6, 1.6), k);
    for (const j of [-1, 0, 1]) { const b = sum(sum(m, por(dir, 1.2)), por(n, j * 1.2)), t = sum(b, sum(por(dir, 2.4 - Math.abs(j) * 0.4), por(n, j * 0.5))); linea(g, ...b, ...t, k, 1); }
    const pul = sum(m, por(n, -1.8)); linea(g, ...pul, ...sum(pul, sum(por(dir, 1.2), por(n, -1.2))), k, 1);
    linea(g, ...sum(m, sum(por(dir, -1), por(n, 1.2))), ...sum(m, sum(por(dir, 1), por(n, 1.2))), ks, 1);
    return;
  }
  poligono(g, caja(m, dir, n, -1.6, 1.8, -1.8, 1.8), k);
  linea(g, ...sum(m, sum(por(dir, 1.6), por(n, -1.6))), ...sum(m, sum(por(dir, 1.6), por(n, 1.6))), ks, 1);
  if (kl) rect(g, Math.round(m[0]) - 1, Math.round(m[1]) - 1, 2, 1, kl);
}

/* ---------- Brazos ---------- */

/* Brazo largo y flaco: manga crema hasta media altura del antebrazo, guante de cuero con la boca ancha y la mano.
   El cercano lleva un contorno propio para separarse del cuerpo. */
export function brazoCassius(g: CanvasRenderingContext2D, hom: V, codo: V, m: V, cerca: boolean, tipo: TipoMano, angMano = 0): void {
  const [c, cs, cl] = cerca ? [CAS.camisa, CAS.camisaS, CAS.camisaL] : [CAS.camisaS, "#9d9372", null];
  const [k, ks, kl] = cerca ? [CAS.cuero, CAS.cueroS, CAS.cueroL] : [CAS.cueroS, "#3e2617", null];
  const dc = uni(res(m, codo));
  let muneca: V;
  if (tipo === "agarre") {
    const dm: V = [Math.cos(angMano), Math.sin(angMano)];
    let nm: V = [-dm[1], dm[0]];
    if (nm[0] * (codo[0] - m[0]) + nm[1] * (codo[1] - m[1]) < 0) nm = [-nm[0], -nm[1]];
    muneca = sum(m, por(nm, 2.8));
  } else muneca = sum(m, por(dc, -1.8));
  const medio = lerp(codo, muneca, 0.6);
  if (cerca) {
    miembro(g, hom, codo, 3.2, 2.8, CONTORNO_C, CONTORNO_C, null, 0.3, 1);
    miembro(g, codo, muneca, 2.8, 2.6, CONTORNO_C, CONTORNO_C, null, 0, 1);
  }
  miembro(g, hom, codo, 2.2, 1.8, c, cs, cl, 0.3, 1);
  miembro(g, codo, medio, 1.8, 2, c, cs, cl, 0, 1);
  // caña del guante, que se abre hacia el codo
  miembro(g, medio, muneca, 2.2, 1.5, k, ks, kl, 0, 1);
  const nb: V = [-dc[1], dc[0]];
  linea(g, ...sum(medio, por(nb, -2.2)), ...sum(medio, por(nb, 2.2)), ks, 1);
  manoGuante(g, tipo === "agarre" ? m : sum(muneca, por(dc, 1.6)), dc, tipo, cerca, angMano, res(codo, m));
}

/* ---------- Piernas ---------- */

/* Pantalón ancho que se abre hacia abajo y tapa la caña de la bota; bota de vaquero con tacón y punta fina. */
export function piernaCassius(g: CanvasRenderingContext2D, cad: V, rod: V, tob: V, punta: V, cerca: boolean): void {
  const [c, cs, cl] = cerca ? [CAS.pantalon, CAS.pantalonS, CAS.pantalonL] : [CAS.pantalonS, "#6a2714", null];
  botaCassius(g, tob, punta, cerca);
  const bajo = sum(tob, por(uni(res(tob, rod)), -1));
  if (cerca) { miembro(g, cad, rod, 3.6, 3.2, CONTORNO_C, CONTORNO_C, null, 0.3, -1); miembro(g, rod, bajo, 3.2, 3.8, CONTORNO_C, CONTORNO_C, null, 0, -1); }
  miembro(g, cad, rod, 2.8, 2.4, c, cs, cl, 0.3, -1);
  miembro(g, rod, bajo, 2.4, 3, c, cs, cl, 0, -1);
  const dl = uni(res(tob, rod)), nl: V = [-dl[1], dl[0]];
  linea(g, ...sum(bajo, por(nl, -2.6)), ...sum(bajo, por(nl, 2.6)), cs, 1);
}
export function botaCassius(g: CanvasRenderingContext2D, tob: V, punta: V, cerca: boolean): void {
  const d = uni(res(punta, tob)), n: V = [-d[1], d[0]];
  const c = cerca ? CAS.cuero : CAS.cueroS, cs = cerca ? CAS.cueroS : "#3e2617";
  const talon = sum(tob, por(d, -2));
  poligono(g, [sum(talon, por(n, -1.5)), sum(tob, por(n, -2.2)), sum(punta, por(n, -0.6)), sum(punta, por(n, 0.8)), sum(talon, por(n, 1.6))], c);
  // tacón
  poligono(g, [sum(talon, por(n, 0.6)), sum(talon, por(n, 2)), sum(sum(talon, por(d, 1.6)), por(n, 2)), sum(sum(talon, por(d, 1.6)), por(n, 0.6))], cs);
  if (cerca) linea(g, ...sum(tob, por(n, -1.4)), ...sum(punta, por(n, -0.3)), CAS.cueroL, 1);
}

/* ---------- La ballesta de mano ---------- */

/* m: la mano que la empuña (la empuñadura sale hacia abajo de la caja). ang: hacia dónde apunta (radianes).
   tensa: 1 la cuerda está tensada con el virote puesto; 0 disparada (la cuerda adelante, sin virote).
   brillo: carga del disparo (0 nada, 1 media, 2 llena): la punta del virote se ilumina. */
export function ballesta(g: CanvasRenderingContext2D, m: V, ang: number, tensa = 1, brillo = 0, abajo: V = [0, 1], virote = tensa > 0.5): V {
  const d: V = [Math.cos(ang), Math.sin(ang)];
  let n: V = [-d[1], d[0]];
  if (n[0] * abajo[0] + n[1] * abajo[1] < 0) n = [-n[0], -n[1]];   // n: hacia la empuñadura (abajo del arma)
  const A = (a: number, b: number): V => sum(sum(m, por(d, a)), por(n, b));
  // la empuñadura la tapa el puño; la caja corre por encima de él hasta la proa, con la culata asomando por detrás
  poligono(g, [A(-4.5, -3.4), A(10, -3.4), A(10, -1.2), A(-3.5, -0.6), A(-5, 0.4)], CAS.madera);
  linea(g, ...A(-4, -1.2), ...A(10, -1.2), CAS.maderaS, 1);
  // palas del arco en la proa, curvadas hacia atrás
  const proa = A(9, -2);
  const pa = A(7 - (1 - tensa) * 0, -8.5), pb = A(7, 4.5);
  linea(g, ...proa, ...A(8.6, -6), CAS.metal, 2); linea(g, ...A(8.6, -6), ...pa, CAS.metal, 1);
  linea(g, ...proa, ...A(8.6, 2), CAS.metal, 2); linea(g, ...A(8.6, 2), ...pb, CAS.metal, 1);
  linea(g, ...A(9.4, -3), ...A(9.4, -1), CAS.metalS, 1);
  // cuerda: tensada hasta la nuez (atrás) o suelta en la proa
  const nuez = tensa > 0.5 ? A(1, -2) : A(7.4, -2);
  linea(g, ...pa, ...nuez, CAS.cuerda, 1);
  linea(g, ...pb, ...nuez, CAS.cuerda, 1);
  let puntaVirote: V = A(13, -2.6);
  if (virote) {
    // el virote sobre la caja, con la punta asomando por delante
    linea(g, ...A(0, -3.2), ...A(12, -3.2), "#c9a46a", 1);
    puntaVirote = A(13, -3.2);
    rect(g, Math.round(puntaVirote[0]), Math.round(puntaVirote[1]), 1, 1, brillo > 0 ? "#fff4c8" : CAS.metal);
    linea(g, ...A(0, -4), ...A(1, -3.2), CAS.ribete, 1);
  }
  return puntaVirote;
}

/* El brillo de la carga en la punta del virote (va en la capa de efectos, sin contorno): crece con la carga */
export function brilloCarga(g: CanvasRenderingContext2D, p: V, nivel: number, t = 0): void {
  if (nivel <= 0) return;
  const r = nivel >= 2 ? 3 + (t & 1) : 2;
  disco(g, p[0], p[1], r, nivel >= 2 ? "rgba(255,214,120,0.55)" : "rgba(255,214,120,0.35)");
  disco(g, p[0], p[1], Math.max(1, r - 2), "#fff4c8");
  if (nivel >= 2) for (const [dx, dy] of [[5, 0], [-4, -3], [-3, 4], [1, -5]] as V[]) rect(g, Math.round(p[0] + dx), Math.round(p[1] + dy), 1, 1, "#ffe08a");
}

/* Humo del cigarro: tres volutas que suben (o se arrastran con el viento) */
export function humoCigarro(g: CanvasRenderingContext2D, p: V, viento: V = [2, 0], k = 0): void {
  const pts: [V, number][] = [[[1, -1], 1], [[2, -3], 1], [[2, -6], 2]];
  for (const [o, r] of pts) {
    const q: V = [p[0] + o[0] + viento[0] * (-o[1] / 3) + k, p[1] + o[1] + viento[1] * (-o[1] / 3)];
    disco(g, q[0], q[1], r, "rgba(207,200,192,0.65)");
  }
}
