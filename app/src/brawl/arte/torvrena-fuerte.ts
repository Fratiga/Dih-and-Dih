/* Brawl: el ataque fuerte de Torvrena dibujado a mano, pose a pose (animación de referencia de Brawl; ver
   docs/brawl/estandar-artistico.md). Cada dibujo es una ilustración propia con su vista del cuerpo, su silueta y
   su orden de capas; SECUENCIA dice qué dibujo se ve en cada fotograma del golpe. Lo usa el juego
   (arte/indice.ts) y la página local de revisión (src/brawl-visor/concepto.ts).

   Rotación del golpe (con el brazo de la hachuela, el derecho, que es el cercano a la cámara mirando a la derecha):
   al cargar, el hombro derecho se va atrás y el pecho queda DE FRENTE a la cámara; al golpear, el pecho queda de
   perfil hacia el rival; al seguir, el giro continúa y la vemos DE ESPALDAS. */
import { contornear, crearLienzos, disco, linea, poligono, rect } from "./pixel.ts";
import {
  ALTO, ANCHO, BLANCO, BLANCO_S, BOTA, BOTA_L, BRASA, MADERA, MEDIA, MEDIA_L, MEDIA_S, METAL, OJO, ORO, OX, OY, PALETAS,
  PELO, PELO_L, PIEL, PIEL_S, PURO, hachuela,
} from "./torvrena.ts";
import { aclarar, miembro } from "../cuerpo/dibujo.ts";
import { TORVRENA } from "../datos/personajes/torvrena.ts";
import { efectosDeSecuencia } from "./torvrena-efectos.ts";
import type { PuntosT } from "./torvrena-efectos.ts";

export type V = [number, number];
const PIEL_L = "#c99470";
export const CONTORNO = "#0a0710";
let pal = PALETAS[0];
export function usarPaleta(i: number): void { pal = PALETAS[i % PALETAS.length]; }
export const Q = (p: V): V => [OX + p[0], OY + p[1]];
export const sum = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];
export const res = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1]];
export const por = (a: V, k: number): V => [a[0] * k, a[1] * k];
export const uni = (a: V): V => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; };
export const lerp = (a: V, b: V, k: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
export const dir = (gr: number): V => [Math.cos((gr * Math.PI) / 180), Math.sin((gr * Math.PI) / 180)];

/* ---------- Piezas ---------- */

/* Filo de luz: una línea clara por dentro de las aristas de una forma que miran a la luz (arriba y a la derecha).
   Separa el vestido oscuro de lo que tiene detrás y le da volumen. */
const LUZ: V = uni([0.45, -0.9]);
export function filoLuz(g: CanvasRenderingContext2D, pts: V[], color: string, umbral = 0.35): void {
  const c: V = [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const d = uni(res(b, a));
    let n: V = [d[1], -d[0]];
    const m = lerp(a, b, 0.5);
    if (n[0] * (m[0] - c[0]) + n[1] * (m[1] - c[1]) < 0) n = [-n[0], -n[1]];
    if (n[0] * LUZ[0] + n[1] * LUZ[1] < umbral) continue;
    const ad = sum(a, por(n, -0.7)), bd = sum(b, por(n, -0.7));
    linea(g, ...ad, ...bd, color, 1);
  }
}

/* Bota: caña en el tobillo y pie hacia la punta */
export function bota(g: CanvasRenderingContext2D, tob: V, punta: V, cerca: boolean): void {
  const d = uni(res(punta, tob)), n: V = [-d[1], d[0]];
  const c = cerca ? BOTA : "#121017";
  disco(g, tob[0], tob[1], 3, c);
  poligono(g, [sum(tob, por(n, -3)), sum(tob, por(n, 3)), sum(punta, por(n, 2)), sum(punta, por(n, -2))], c);
  disco(g, punta[0], punta[1], 2, c);
  if (cerca) linea(g, tob[0] - 1, tob[1] - 2, tob[0] + 1, tob[1] - 3, BOTA_L, 1);
}

export function pierna(g: CanvasRenderingContext2D, cad: V, rod: V, tob: V, punta: V, cerca: boolean): void {
  const [c, cs, cl] = cerca ? [MEDIA, MEDIA_S, MEDIA_L] : [MEDIA_S, "#1d1a24", null];
  if (cerca) { miembro(g, cad, rod, 4.8, 4, CONTORNO, CONTORNO, null, 0.7, -1); miembro(g, rod, tob, 4, 3, CONTORNO, CONTORNO, null, 1, -1); }
  miembro(g, cad, rod, 3.8, 3, c, cs, null, 0.7, -1);
  miembro(g, rod, tob, 3, 2, c, cs, cl, 1, -1);
  bota(g, tob, punta, cerca);
}

export type TipoMano = "agarre" | "abierta" | "puno";

/* Caja orientada: centro, eje largo d, eje corto n, medidas a lo largo de d [desde, hasta] y de n [desde, hasta] */
export function caja(c: V, d: V, n: V, a0: number, a1: number, b0: number, b1: number): V[] {
  return [sum(sum(c, por(d, a0)), por(n, b0)), sum(sum(c, por(d, a1)), por(n, b0)), sum(sum(c, por(d, a1)), por(n, b1)), sum(sum(c, por(d, a0)), por(n, b1))];
}

/* Puño que agarra un mango. La muñeca entra por un costado (hacia el codo), los dedos rodean el mango por el
   otro costado con los nudillos en fila a lo largo de él y el pulgar lo cierra por encima. El mango asoma por los
   dos extremos del puño: así se ve que lo atraviesa y que la mano aprieta. */
export function manoAgarre(g: CanvasRenderingContext2D, m: V, angMango: number, haciaCodo: V, piel: string, pielS: string, pielL: string | null): void {
  const d: V = [Math.cos(angMango), Math.sin(angMango)];
  let n: V = [-d[1], d[0]];
  if (n[0] * haciaCodo[0] + n[1] * haciaCodo[1] < 0) n = [-n[0], -n[1]];
  // contorno propio: el puño se separa de la muñeca y del pelo
  poligono(g, caja(m, d, n, -3.8, 3.8, -3.4, 3.8), CONTORNO);
  // dorso (del lado de la muñeca) y dedos cerrados (del otro lado del mango), en sombra, con sus separaciones
  poligono(g, caja(m, d, n, -3, 3, -2.6, 3), piel);
  poligono(g, caja(m, d, n, -3, 3, -2.6, -0.8), pielS);
  for (const k of [-1.5, 0, 1.5]) { const a = sum(sum(m, por(d, k)), por(n, -2.6)), b = sum(sum(m, por(d, k)), por(n, -0.9)); linea(g, a[0], a[1], b[0], b[1], "#5c3a26", 1); }
  // nudillos con luz y pulgar apretado por encima del mango, hacia la hoja
  if (pielL) { const a = sum(sum(m, por(d, -2.2)), por(n, 2)), b = sum(sum(m, por(d, 1.8)), por(n, 2)); linea(g, a[0], a[1], b[0], b[1], pielL, 1); }
  const pulgar = sum(sum(m, por(d, 2.6)), por(n, 0.6));
  disco(g, pulgar[0], pulgar[1], 1, piel);
}

/* Mano abierta: palma y cuatro dedos separados en la dirección dir, con el pulgar hacia un lado */
export function manoAbierta(g: CanvasRenderingContext2D, m: V, dir: V, piel: string, pielS: string): void {
  const n: V = [-dir[1], dir[0]];
  poligono(g, caja(m, dir, n, -1.5, 1.8, -2, 2), piel);
  for (const k of [-1.5, -0.5, 0.5, 1.5]) {
    const base = sum(sum(m, por(dir, 1.6)), por(n, k * 1.1)), punta = sum(base, sum(por(dir, 3.2 - Math.abs(k) * 0.6), por(n, k * 0.7)));
    linea(g, base[0], base[1], punta[0], punta[1], piel, 1);
  }
  const pul = sum(m, por(n, -2.4)), pulP = sum(pul, sum(por(dir, 1.6), por(n, -1.6)));
  linea(g, pul[0], pul[1], pulP[0], pulP[1], piel, 1);
  const s0 = sum(sum(m, por(dir, -1)), por(n, 1.6)), s1 = sum(sum(m, por(dir, 1.2)), por(n, 1.6));
  linea(g, s0[0], s0[1], s1[0], s1[1], pielS, 1);
}

/* Puño cerrado: bloque con la fila de nudillos delante y el pulgar cruzado */
export function manoPuno(g: CanvasRenderingContext2D, m: V, dir: V, piel: string, pielS: string, pielL: string | null): void {
  const n: V = [-dir[1], dir[0]];
  poligono(g, caja(m, dir, n, -1.8, 2.2, -2.3, 2.3), piel);
  const a = sum(sum(m, por(dir, 2.2)), por(n, -2)), b = sum(sum(m, por(dir, 2.2)), por(n, 2));
  linea(g, a[0], a[1], b[0], b[1], pielS, 1);
  const c = sum(sum(m, por(dir, 0.6)), por(n, -2)), e = sum(sum(m, por(dir, 0.6)), por(n, 1));
  linea(g, c[0], c[1], e[0], e[1], pielS, 1);
  if (pielL) rect(g, m[0] - 1, m[1] - 2, 2, 1, pielL);
}

/* Marcas del último dibujo (centro de la hoja, cadera, cuello), para analizar el espaciado del movimiento */
export const marcas: { hoja?: V; cadera?: V; cuello?: V } = {};

/* Hachuela en la mano: el pomo asoma por detrás del puño */
export function hachuelaEnMano(g: CanvasRenderingContext2D, m: V, ang: number, largo: number): void {
  const d: V = [Math.cos(ang), Math.sin(ang)];
  marcas.hoja = [m[0] + d[0] * largo - d[1] * 4.5, m[1] + d[1] * largo + d[0] * 4.5];
  const pomo = sum(m, por(d, -5.6));
  linea(g, pomo[0], pomo[1], m[0], m[1], "#8a6340", 2);
  rect(g, Math.round(pomo[0]) - 1, Math.round(pomo[1]) - 1, 3, 3, CONTORNO);
  rect(g, Math.round(pomo[0]), Math.round(pomo[1]), 2, 2, METAL);
  hachuela(g, m, ang, largo);
}

/* Brazo: manga abullonada en el hombro, brazo de tela, puño blanco en el codo, antebrazo musculoso y mano.
   m es el centro de la mano; el antebrazo termina en la muñeca, que se coloca según el tipo de mano. */
export function brazo(g: CanvasRenderingContext2D, hom: V, codo: V, m: V, cerca: boolean, tipo: TipoMano, angMano?: number): void {
  const manga = cerca ? aclarar(pal.vestido, 0.2) : pal.sombra, mangaS = cerca ? pal.vestido : "#0d0b12", mangaL = cerca ? aclarar(pal.luz, 0.35) : null;
  const piel = cerca ? PIEL : PIEL_S, pielS = cerca ? PIEL_S : "#6f4630", pielL = cerca ? PIEL_L : null;
  if (cerca) miembro(g, hom, codo, 4.4, 3.6, CONTORNO, CONTORNO, null, 0.6, 1);
  miembro(g, hom, codo, 3.4, 2.7, manga, mangaS, mangaL, 0.6, 1);
  disco(g, hom[0], hom[1], 4, cerca ? CONTORNO : "#08060c");
  disco(g, hom[0], hom[1], 3, manga);
  if (mangaL) rect(g, hom[0] - 1, hom[1] - 3, 3, 1, mangaL);
  const dc = uni(res(m, codo));
  let muneca: V;
  if (tipo === "agarre") {
    // la muñeca entra por el costado del puño que mira al codo
    const d: V = [Math.cos(angMano ?? 0), Math.sin(angMano ?? 0)];
    let n: V = [-d[1], d[0]];
    if (n[0] * (codo[0] - m[0]) + n[1] * (codo[1] - m[1]) < 0) n = [-n[0], -n[1]];
    muneca = sum(m, por(n, 3.9));
  } else muneca = sum(m, por(dc, -2.2));
  if (cerca) miembro(g, codo, muneca, 3.9, 2.9, CONTORNO, CONTORNO, null, 1.3, 1);
  miembro(g, codo, muneca, 3.1, 2.1, piel, pielS, pielL, 1.3, 1);
  const puno = sum(codo, por(dc, 1.5));
  disco(g, puno[0], puno[1], 2, cerca ? BLANCO : BLANCO_S);
  if (tipo === "agarre") manoAgarre(g, m, angMano ?? 0, res(codo, m), piel, pielS, pielL);
  else if (tipo === "abierta") manoAbierta(g, sum(muneca, por(dc, 1.6)), dc, piel, pielS);
  else manoPuno(g, sum(muneca, por(dc, 1.8)), dc, piel, pielS, pielL);
}

/* Torso por vistas. N cuello, W cintura, C centro de la cadera. Lado + = derecha de la pantalla (con el tronco derecho). */
export type Vista = "tres" | "frente" | "perfil" | "espalda" | "tresEspalda";
/* Arpones que le quedan (0 a 3), atados en horizontal a la cintura, por detrás: las puntas asoman hacia atrás a la
   altura de la cadera, lejos de la cara y de la hachuela en todas las vistas (por encima de los hombros se confundían
   con el puro y con la hoja). Los pone el juego antes de dibujar (usarArpones). De espaldas se ven sobre la falda. */
let arponesEspalda = 0;
export function usarArpones(n: number): void { arponesEspalda = Math.max(0, Math.min(3, n)); }
function pintarArponesEspalda(g: CanvasRenderingContext2D, _vista: Vista, N: V, W: V): void {
  const a1 = uni(res(W, N)), l1: V = [a1[1], -a1[0]];
  for (let i = 0; i < arponesEspalda; i++) {
    const base = sum(sum(W, por(l1, 4)), por(a1, 3 + i * 2));
    const punta = sum(sum(W, por(l1, -(13 + i))), por(a1, 1 + i * 2));
    const d = uni(res(punta, base)), n: V = [-d[1], d[0]];
    linea(g, ...base, ...punta, MADERA, 1);
    poligono(g, [sum(punta, por(n, -1.6)), sum(punta, por(d, 3.5)), sum(punta, por(n, 1.6))], METAL);
  }
}
export function torso(g: CanvasRenderingContext2D, vista: Vista, N: V, W: V, C: V): void {
  const espalda = vista === "espalda" || vista === "tresEspalda";
  if (!espalda) pintarArponesEspalda(g, vista, N, W);
  torsoCuerpo(g, vista, N, W, C);
  if (espalda) pintarArponesEspalda(g, vista, N, W);
}
function torsoCuerpo(g: CanvasRenderingContext2D, vista: Vista, N: V, W: V, C: V): void {
  const a1 = uni(res(W, N)), l1: V = [a1[1], -a1[0]];
  const a2 = uni(res(C, W)), l2: V = [a2[1], -a2[0]];
  const L1 = Math.hypot(W[0] - N[0], W[1] - N[1]), L2 = Math.hypot(C[0] - W[0], C[1] - W[1]);
  // en tres cuartos el lado de la derecha (el que se aleja) se estrecha y los rasgos se corren hacia allí
  const vv = (v: number) => (vista === "tres" || vista === "tresEspalda" ? (v > 0 ? v * 0.74 : v) : v);
  const fv = (v: number) => (vista === "tres" ? v * 0.85 + 2.2 : v);
  const ch = (u: number, v: number): V => sum(sum(N, por(a1, L1 * u)), por(l1, v));
  const hp = (u: number, v: number): V => sum(sum(W, por(a2, L2 * u)), por(l2, v));
  const chV = (u: number, v: number) => ch(u, vv(v)), chF = (u: number, v: number) => ch(u, fv(v));
  const hpV = (u: number, v: number) => hp(u, vv(v)), hpF = (u: number, v: number) => hp(u, fv(v));

  if (vista === "perfil") {
    // de perfil mirando a la derecha: espalda recta detrás, pecho y busto delante
    const sil = [ch(0, -5), ch(0, 4), ch(0.15, 6.5), ch(0.36, 9), ch(0.56, 8), ch(1, 5.5), hp(1, 7), hp(1, -7), ch(1, -6), ch(0.5, -6.8), ch(0.1, -6.5)];
    poligono(g, sil, pal.vestido);
    poligono(g, [ch(0.05, -6.5), ch(0.05, -3), ch(1, -3), hp(1, -3.5), hp(1, -7), ch(1, -6), ch(0.5, -6.8)], pal.sombra);
    filoLuz(g, sil, aclarar(pal.luz, 0.25));
    // peto del delantal por delante, siguiendo el busto
    poligono(g, [ch(0.36, 4), ch(0.34, 8.4), ch(0.56, 7.7), ch(1, 5.2), hp(0.55, 6.6), hp(0.55, 3), ch(1, 2.5)], BLANCO);
    linea(g, ...ch(0.36, 4.5), ...ch(0.02, 2), BLANCO, 1);
    // cuello blanco y lazo delante
    poligono(g, [ch(-0.02, -2), ch(-0.02, 5), ch(0.13, 6.5), ch(0.13, -1)], BLANCO);
    const lz = ch(0.17, 6.5);
    rect(g, lz[0] - 1, lz[1] - 1, 3, 3, pal.lazo); rect(g, lz[0], lz[1] + 1, 1, 2, ORO);
    poligono(g, [ch(0.94, -6), ch(0.94, 5.5), hp(0.42, 7), hp(0.42, -7)], pal.sombra);
    for (let k = 0; k < 3; k++) { const b = ch(0.97, 1 + k * 1.3); rect(g, b[0], b[1], 1, 1, pal.lazoS); }
    return;
  }
  // de frente, de tres cuartos y de espaldas: hombros anchos y redondos, cintura de corsé, cadera
  const sil = [chV(0.06, -10.5), chV(0, -5.5), chV(0, 5.5), chV(0.06, 10.5), chV(0.25, 11.5), chV(0.55, 10), chV(1, 7), hpV(1, 8.5), hpV(1, -8.5), chV(1, -7), chV(0.55, -10), chV(0.25, -11.5)];
  poligono(g, sil, pal.vestido);
  filoLuz(g, sil, aclarar(pal.luz, 0.25));
  if (vista === "espalda" || vista === "tresEspalda") {
    // espalda: costura central, tirantes del delantal en aspa, cordones del corsé y el gran lazo del delantal
    poligono(g, [chV(0.06, -10.5), chV(0.25, -11.5), chV(0.55, -10), chV(1, -7), hpV(1, -8.5), hpV(1, -4), chV(0.6, -5), chV(0.1, -6)], pal.sombra);
    // en tres cuartos de espaldas la costura y el lazo se corren hacia el lado que se aleja (la derecha)
    const cx = vista === "tresEspalda" ? 2 : 0;
    linea(g, ...ch(0.1, cx), ...ch(0.85, cx), pal.sombra, 1);
    poligono(g, [ch(-0.02, -5 + cx), ch(-0.02, 4 + cx), ch(0.08, 3.5 + cx), ch(0.08, -4.5 + cx)], BLANCO);
    linea(g, ...ch(0.06, -8), ...hp(0.25, 4 + cx), BLANCO, 1);
    linea(g, ...ch(0.06, 7), ...hp(0.25, -4 + cx), BLANCO, 1);
    poligono(g, [ch(0.92, -7), ch(0.92, 7), hp(0.42, 8), hp(0.42, -8)], pal.sombra);
    for (let k = 0; k < 4; k++) { const a = ch(0.6 + k * 0.1, -1.5 + cx), b = ch(0.65 + k * 0.1, 1.5 + cx); linea(g, a[0], a[1], b[0], b[1], pal.lazoS, 1); }
    const nudo = hp(0.3, cx);
    poligono(g, [nudo, sum(nudo, por(l2, -7)), sum(sum(nudo, por(l2, -8)), por(a2, 3)), sum(nudo, por(a2, 1))], BLANCO);
    poligono(g, [nudo, sum(nudo, por(l2, 7)), sum(sum(nudo, por(l2, 8)), por(a2, 3)), sum(nudo, por(a2, 1))], BLANCO);
    rect(g, nudo[0] - 1, nudo[1] - 1, 3, 3, BLANCO_S);
    linea(g, ...nudo, ...sum(sum(nudo, por(a2, 10)), por(l2, -4)), BLANCO, 2);
    linea(g, ...nudo, ...sum(sum(nudo, por(a2, 9)), por(l2, 3)), BLANCO_S, 2);
    return;
  }
  // de frente o tres cuartos: el lado izquierdo en sombra, luz en el derecho
  poligono(g, [chV(0.06, -10.5), chV(0.25, -11.5), chV(0.55, -10), chV(1, -7), hpV(1, -8.5), hpV(1, -5), chV(0.6, -6.5), chV(0.1, -7)], pal.sombra);
  poligono(g, [chV(0.12, 8), chV(0.25, 10.5), chV(0.5, 9.5), chV(0.45, 6.5)], pal.luz);
  linea(g, ...chF(0.42, -8), ...chF(0.45, -3), pal.sombra, 1);
  linea(g, ...chF(0.45, 3), ...chF(0.42, 8), pal.sombra, 1);
  // peto, tirantes, cuello, lazo y botones
  poligono(g, [chF(0.4, -4.5), chF(0.4, 4.5), hpF(0.55, 5), hpF(0.55, -5)], BLANCO);
  linea(g, ...chF(0.4, -4.5), ...chF(0.04, -7.5), BLANCO, 1);
  linea(g, ...chF(0.4, 4.5), ...chF(0.04, 7.5), BLANCO, 1);
  linea(g, ...chF(0.42, -4), ...hpF(0.5, -4.5), BLANCO_S, 1);
  poligono(g, [chF(-0.02, -5), chF(-0.02, 5), chF(0.13, 4), chF(0.13, -4)], BLANCO);
  const lz = chF(0.17, 0);
  rect(g, lz[0] - 3, lz[1] - 1, 2, 3, pal.lazo); rect(g, lz[0] + 2, lz[1] - 1, 2, 3, pal.lazo);
  rect(g, lz[0] - 1, lz[1], 3, 1, pal.lazoS); rect(g, lz[0], lz[1] + 1, 1, 2, ORO);
  for (const u of [0.5, 0.65]) { const b = chF(u, 0); rect(g, b[0], b[1], 1, 1, ORO); }
  poligono(g, [chV(0.94, -7.2), chV(0.94, 7.2), hpV(0.42, 8), hpV(0.42, -8)], pal.sombra);
  linea(g, ...chF(0.97, -7), ...chF(0.97, 7), BLANCO, 1);
}

/* Curva suave (Catmull-Rom) que pasa por los puntos dados */
export function curvaSuave(ps: V[], porTramo = 5): V[] {
  const out: V[] = [];
  for (let i = 0; i + 1 < ps.length; i++) {
    const p0 = ps[Math.max(0, i - 1)], p1 = ps[i], p2 = ps[i + 1], p3 = ps[Math.min(ps.length - 1, i + 2)];
    for (let k = 0; k < porTramo; k++) {
      const t = k / porTramo, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(ps[ps.length - 1]);
  return out;
}

/* Falda de tela. Cuelga de la cadera y se apoya en los muslos: el bajo cruza cada muslo justo donde la tela lo
   alcanza (el muslo queda dentro y la pierna sale por debajo, nunca a través), entre los dos muslos la tela cae
   en curva por su peso y por fuera cuelga suelta. Los pliegues tiran desde la cintura hacia cada muslo.
   vuelo desplaza la tela suelta (inercia: se queda atrás o se pasa de largo); lo apoyado en los muslos se mueve menos. */
export interface Muslo { cad: V; rod: V }
export interface OpcionesFalda { largo?: number; vuelo?: V; caida?: V; colgar?: number }
export function falda(g: CanvasRenderingContext2D, vista: Vista, W: V, C: V, muslos: [Muslo, Muslo], o: OpcionesFalda = {}): void {
  marcas.cadera = C;
  const a = o.caida ? uni(o.caida) : uni(res(C, W)), l: V = [a[1], -a[0]];
  const L = o.largo ?? 12.5, vuelo = sum(o.vuelo ?? [0, 0], [Math.max(-3, Math.min(3, viento[0] * 3)), Math.max(-3, Math.min(2, viento[1] * 3))]), colgar = o.colgar ?? 3;
  const grav = uni(sum(por([0, 1], 0.65), por(a, 0.35)));
  const lado = (p: V) => (p[0] - C[0]) * l[0] + (p[1] - C[1]) * l[1];
  // dónde cruza la tela cada muslo y sus dos bordes
  const cruces = muslos.map((m) => {
    let t = 0.85;
    for (let k = 0.15; k <= 0.85; k += 0.02) { const p = lerp(m.cad, m.rod, k); if (Math.hypot(p[0] - C[0], p[1] - C[1]) >= L) { t = k; break; } }
    const p = lerp(m.cad, m.rod, t), d = uni(res(m.rod, m.cad));
    const n: V = [-d[1], d[0]];
    const e1 = sum(p, por(n, 4.4)), e2 = sum(p, por(n, -4.4));
    return lado(e1) < lado(e2) ? [e1, e2] : [e2, e1];
  }).sort((x, y) => lado(x[0]) - lado(y[0]));
  const [izq, der] = cruces;
  // tramo de tela sobre cada muslo, de la cadera al cruce: ningún muslo asoma por encima de la falda
  const sobreMuslo = muslos.map((m) => {
    let t = 0.85;
    for (let k = 0.15; k <= 0.85; k += 0.02) { const p = lerp(m.cad, m.rod, k); if (Math.hypot(p[0] - C[0], p[1] - C[1]) >= L) { t = k; break; } }
    const p = lerp(m.cad, m.rod, t), d = uni(res(m.rod, m.cad)), n: V = [-d[1], d[0]];
    return [sum(m.cad, por(n, 5.2)), sum(p, por(n, 4.6)), sum(p, por(n, -4.6)), sum(m.cad, por(n, -5.2))] as V[];
  });
  const mueve = (p: V, k: number): V => sum(p, por(vuelo, k));
  // bajo: suelto por fuera, apoyado en los muslos, combado entre ellos
  const fueraI = mueve(sum(sum(izq[0], por(grav, colgar)), por(l, -1.5)), 1);
  const fueraD = mueve(sum(sum(der[1], por(grav, colgar)), por(l, 1.5)), 1);
  const separa = Math.hypot(der[0][0] - izq[1][0], der[0][1] - izq[1][1]);
  const medio = mueve(sum(lerp(izq[1], der[0], 0.5), por(grav, Math.min(6, 1 + separa * 0.3))), 0.6);
  const bajo = curvaSuave([fueraI, mueve(izq[0], 0.3), mueve(izq[1], 0.3), medio, mueve(der[0], 0.3), mueve(der[1], 0.3), fueraD], 4);
  const arribaI = sum(C, por(l, -8.5)), arribaD = sum(C, por(l, 8.5));
  // enagua blanca asomando bajo el bajo, con su puntilla
  const enagua = bajo.map((p, i) => sum(p, por(grav, 2 + (i % 2))));
  poligono(g, [...bajo, ...[...enagua].reverse()], BLANCO);
  for (let i = 0; i < enagua.length; i += 2) rect(g, enagua[i][0], enagua[i][1], 1, 1, BLANCO_S);
  // la falda
  const contorno: V[] = [arribaI, arribaD, ...[...bajo].reverse()];
  poligono(g, contorno, pal.vestido);
  for (const t of sobreMuslo) poligono(g, t, pal.vestido);
  // sombra del lado que se aleja de la luz (la izquierda)
  poligono(g, [arribaI, lerp(arribaI, arribaD, 0.25), lerp(izq[1], medio, 0.3), izq[0], fueraI], pal.sombra);
  // pliegues de tensión: de la cintura a cada muslo; pliegue que cuelga entre los dos; pliegues de los vuelos
  const plieg: [V, V][] = [[lerp(arribaI, arribaD, 0.3), izq[1]], [lerp(arribaI, arribaD, 0.7), der[0]], [lerp(arribaI, arribaD, 0.5), medio], [lerp(arribaI, arribaD, 0.12), fueraI], [lerp(arribaI, arribaD, 0.88), fueraD]];
  for (const [desde, hasta] of plieg) { const p0 = lerp(desde, hasta, 0.2), p1 = lerp(desde, hasta, 0.92); linea(g, p0[0], p0[1], p1[0], p1[1], pal.sombra, 1); }
  filoLuz(g, contorno, pal.luz, 0.45);
  for (const t of sobreMuslo) filoLuz(g, t, pal.luz, 0.5);
  // donde el bajo cruza cada muslo asoma la puntilla de la enagua
  for (const t of sobreMuslo) { const a = sum(t[1], por(grav, 1)), b = sum(t[2], por(grav, 1)); linea(g, a[0], a[1], b[0], b[1], BLANCO, 2); linea(g, a[0], a[1] + 1, b[0], b[1] + 1, BLANCO_S, 1); }
  if (vista === "espalda" || vista === "tresEspalda") return;
  // delantal: más corto que la falda, en la parte de delante según la vista, y sigue la misma forma del bajo
  const [f0, f1] = vista === "frente" ? [-5.5, 5.5] : vista === "tres" ? [-2, 8] : [3, 9];
  const dentro = bajo.filter((p) => { const v = lado(p); return v >= f0 - 1 && v <= f1 + 1; }).map((p) => sum(lerp(C, p, 0.86), por(grav, 0.5)));
  if (dentro.length >= 2) {
    const ap: V[] = [sum(C, por(l, f0)), sum(C, por(l, f1)), ...[...dentro].reverse()];
    poligono(g, ap, BLANCO);
    for (let k = 0; k < dentro.length; k += 2) rect(g, dentro[k][0], dentro[k][1] + 1, 1, 1, BLANCO_S);
    const mid = dentro[Math.floor(dentro.length / 2)], c0 = sum(C, por(l, (f0 + f1) / 2));
    const p0 = lerp(c0, mid, 0.15), p1 = lerp(c0, mid, 0.9);
    linea(g, p0[0], p0[1], p1[0], p1[1], BLANCO_S, 1);
  }
}

/* Cabeza por vistas, dibujada derecha en su lienzo y girada sobre el cuello */
export type VistaCabeza = "tres" | "perfil" | "espalda";
export interface Cara { ojos?: "entornados" | "atentos" | "furia"; boca?: "puro" | "dientes"; brasa?: boolean }
let lienzoCab: CanvasRenderingContext2D | null = null;
/* piv: punto del cuello sobre el que gira la cabeza; el centro de la cabeza queda 8 px por encima, girado con ella */
export function cabeza(g: CanvasRenderingContext2D, piv: V, inclina: number, vista: VistaCabeza, cara: Cara = {}, N?: V): void {
  if (!lienzoCab) { const c = document.createElement("canvas"); c.width = 48; c.height = 48; lienzoCab = c.getContext("2d")!; }
  const h = lienzoCab, X = 24, Y = 24;
  h.clearRect(0, 0, 48, 48);
  const ojo = (x: number, w: number) => {
    if (cara.ojos === "atentos") { rect(h, x, Y - 2, w, 2, OJO); rect(h, x + w - 1, Y - 2, 1, 1, "#ffffff"); }
    else if (cara.ojos === "furia") { rect(h, x, Y - 1, w, 1, OJO); rect(h, x, Y - 2, w, 1, PIEL_S); }
    else { rect(h, x, Y - 1, w, 1, OJO); rect(h, x, Y - 2, w, 1, PIEL_S); }
  };
  const orejas = (izq: number, der: number) => {
    poligono(h, [[X + izq - 3, Y - 10], [X + izq + 3, Y - 10], [X + izq - 2, Y - 18]], PELO);
    poligono(h, [[X + izq - 1, Y - 11], [X + izq + 1, Y - 11], [X + izq - 1, Y - 15]], pal.lazoS);
    poligono(h, [[X + der - 3, Y - 10], [X + der + 3, Y - 10], [X + der + 1, Y - 18]], PELO);
    poligono(h, [[X + der - 1, Y - 11], [X + der + 1, Y - 11], [X + der + 1, Y - 15]], pal.lazoS);
  };
  const cofia = (x0: number, w: number) => {
    rect(h, x0, Y - 12, w, 2, BLANCO);
    for (let i = 0; i < w; i += 2) rect(h, x0 + i, Y - 13, 1, 1, BLANCO);
    rect(h, x0, Y - 11, w, 1, BLANCO_S);
  };
  const puro = (x: number, y: number) => {
    linea(h, x, y, x + 6, y + 2, PURO, 2);
    rect(h, x + 6, y + 2, 2, 2, BRASA);
    if (cara.brasa) { rect(h, x + 7, y + 1, 2, 2, "#ffd27a"); rect(h, x + 8, y + 2, 1, 1, "#fff2c8"); }
  };
  if (vista === "tres") {
    rect(h, X - 5, Y - 6, 12, 12, PIEL); rect(h, X - 4, Y + 6, 10, 2, PIEL);
    rect(h, X - 5, Y - 6, 2, 13, PIEL_S); rect(h, X - 3, Y + 7, 8, 1, PIEL_S);
    rect(h, X - 7, Y - 11, 15, 6, PELO);
    for (let i = 0; i < 13; i += 2) rect(h, X - 5 + i, Y - 5, 2, 1 + ((i >> 1) % 2), PELO);
    rect(h, X - 8, Y - 7, 4, 16, PELO); rect(h, X + 7, Y - 7, 2, 6, PELO); rect(h, X - 6, Y - 10, 6, 1, PELO_L);
    orejas(-5, 5); cofia(X - 5, 11);
    ojo(X - 2, 2); ojo(X + 3, 3);
    linea(h, X - 3, Y - 4, X, Y - 3, PELO, 1); linea(h, X + 2, Y - 3, X + 6, Y - 5, PELO, 1);
    if (cara.boca === "dientes") { rect(h, X + 1, Y + 3, 4, 2, "#2a1712"); rect(h, X + 1, Y + 3, 4, 1, BLANCO); }
    else rect(h, X + 1, Y + 4, 4, 1, PIEL_S);
    puro(X + 4, Y + 4);
  } else if (vista === "perfil") {
    // de perfil mirando a la derecha: la cara es la parte de delante; el pelo cubre la nuca
    rect(h, X - 2, Y - 6, 9, 12, PIEL); rect(h, X - 1, Y + 6, 7, 2, PIEL);
    rect(h, X + 7, Y - 1, 1, 2, PIEL);                                // nariz, sin hocico
    rect(h, X - 1, Y + 7, 6, 1, PIEL_S);
    rect(h, X - 8, Y - 11, 15, 6, PELO);
    rect(h, X - 9, Y - 7, 9, 17, PELO);                               // nuca y melena
    rect(h, X - 7, Y - 4, 1, 10, PELO_L);
    rect(h, X + 1, Y - 6, 6, 2, PELO);                                // flequillo
    rect(h, X - 6, Y - 10, 7, 1, PELO_L);
    orejas(-4, 2); cofia(X - 6, 12);
    ojo(X + 3, 3);
    linea(h, X + 2, Y - 3, X + 6, Y - 5, PELO, 1);
    if (cara.boca === "dientes") { rect(h, X + 3, Y + 3, 4, 2, "#2a1712"); rect(h, X + 3, Y + 3, 4, 1, BLANCO); }
    else rect(h, X + 3, Y + 4, 3, 1, PIEL_S);
    puro(X + 5, Y + 4);
  } else {
    // de espaldas: casi todo pelo; asoma el filo de la mejilla y el puro por la derecha
    // nuca redonda con la melena cayendo; asoma el filo de la mejilla a la derecha
    rect(h, X + 4, Y - 1, 3, 8, PIEL_S);
    disco(h, X, Y - 4, 7, PELO);
    rect(h, X - 7, Y - 4, 13, 9, PELO);
    rect(h, X - 6, Y + 5, 11, 1, PELO);
    linea(h, X - 4, Y - 8, X - 5, Y + 6, PELO_L, 1); linea(h, X + 1, Y - 9, X + 2, Y + 7, PELO_L, 1);
    orejas(-4, 4); cofia(X - 6, 12);
    rect(h, X - 1, Y - 10, 2, 2, pal.lazoS);                          // nudo de la cofia por detrás
    puro(X + 6, Y + 4);
  }
  piv = [Math.round(piv[0]), Math.round(piv[1])];
  marcas.cuello = piv;
  // cuello: une el pecho (N) con la cabeza; sin él la cabeza flota
  if (N) miembro(g, N, piv, 3.4, 3, PIEL_S, "#6f4630", null, 0, 1);
  g.save();
  g.imageSmoothingEnabled = false;
  g.translate(piv[0], piv[1]); g.rotate(inclina); g.translate(-X, -(Y + 8));
  g.drawImage(h.canvas, 0, 0);
  g.restore();
}

/* Coleta: mechón grueso que nace en raiz, sale en la dirección ang (grados) y se curva */
/* Movimiento secundario: un «viento» (en el sistema del dibujo, mirando a la derecha) que el juego pone antes de dibujar
   (usarViento) con la velocidad del cuerpo y lo que se movió la cabeza el fotograma anterior. Las coletas, la cola y
   el vuelo de la falda se van hacia él: se quedan atrás al arrancar, suben al caer y siguen un poco al frenar. */
let viento: V = [0, 0];
export function usarViento(v: V): void { viento = v; }
const conViento = (ang: number, k: number): number => {
  const d = dir(ang), w = sum(d, por(viento, k));
  return (Math.atan2(w[1], w[0]) * 180) / Math.PI;
};
export function coleta(g: CanvasRenderingContext2D, raiz: V, ang: number, curva: number, largo = 18): void {
  let p = raiz, a = conViento(ang, 1);
  const pts: V[] = [p];
  for (let i = 0; i < 6; i++) { p = sum(p, por(dir(a), largo / 6)); a += curva; pts.push(p); }
  for (let i = 0; i + 1 < pts.length; i++) linea(g, ...pts[i], ...pts[i + 1], PELO, i < 3 ? 4 : i < 5 ? 3 : 2);
  for (let i = 1; i + 1 < pts.length - 1; i++) linea(g, pts[i][0] + 1, pts[i][1] - 1, pts[i + 1][0] + 1, pts[i + 1][1] - 1, PELO_L, 1);
  rect(g, raiz[0] - 2, raiz[1] - 1, 5, 3, pal.lazo);
}

/* Cola de gata en S: sale en la dirección ang, la primera mitad se dobla con curva1 (cae con su peso) y la
   segunda con curva2 (la punta se enrosca); gruesa en la base y fina en la punta */
export function colaGata(g: CanvasRenderingContext2D, base: V, ang: number, curva1: number, curva2: number): void {
  let p = base, a = conViento(ang, 0.6);
  const pts: V[] = [p];
  for (let i = 0; i < 10; i++) { p = sum(p, por(dir(a), 2.6)); a += i < 5 ? curva1 : curva2; pts.push(p); }
  for (let i = 0; i + 1 < pts.length; i++) linea(g, ...pts[i], ...pts[i + 1], PELO, i < 3 ? 4 : i < 7 ? 3 : 2);
  for (let i = 1; i + 1 < pts.length - 2; i++) linea(g, pts[i][0], pts[i][1] - 1, pts[i + 1][0], pts[i + 1][1] - 1, PELO_L, 1);
}

/* Arpones atados a la espalda */
export function arpones(g: CanvasRenderingContext2D, desde: V, hacia: V, sep: V): void {
  for (let i = 0; i < 3; i++) {
    const a = sum(desde, por(sep, i)), b = sum(hacia, por(sep, i));
    linea(g, ...a, ...b, MADERA, 2);
    rect(g, b[0] - 1, b[1] - 2, 3, 3, METAL);
  }
}

/* ---------- Efectos (sin contorno, encima del personaje) ---------- */

export function arco(g: CanvasRenderingContext2D, c: V, r0: number, r1: number, a0: number, a1: number): void {
  const n = 16, fuera: V[] = [], dentro: V[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = a0 + (a1 - a0) * t;
    fuera.push(sum(c, por(dir(a), r1)));
    dentro.push(sum(c, por(dir(a), r1 - (r1 - r0) * (0.15 + 0.85 * t))));
  }
  g.save(); g.globalAlpha = 0.22; poligono(g, [...fuera, ...[...dentro].reverse()], "#e6ecf4"); g.restore();
  g.save(); g.globalAlpha = 0.4; poligono(g, [...fuera.slice(n / 2), ...[...dentro.slice(n / 2)].reverse()], "#ffffff"); g.restore();
  for (let i = 0; i < n; i++) linea(g, ...fuera[i], ...fuera[i + 1], i > n / 2 ? "#ffffff" : "#c9d2de", i > n * 0.6 ? 2 : 1);
}
export function polvo(g: CanvasRenderingContext2D, p: V, haciaX: number, n = 5): void {
  for (let i = 0; i < n; i++) {
    const x = p[0] + haciaX * (2 + i * 3), y = p[1] - 1 - (i % 2) * 2 - i * 0.6;
    disco(g, x, y, 1 + (i % 3 === 0 ? 1 : 0) + (i > 2 ? 1 : 0), i % 2 ? "#8e8a96" : "#b4b0ba");
  }
}
/* Tiempo de la partida para lo que se mueve solo aunque el dibujo esté quieto (el humo mientras carga) */
let tiempo = 0;
export function usarTiempo(t: number): void { tiempo = t; }
/* t: reloj propio (la entrada, la victoria y la derrota pasan con el reloj de la partida parado) */
export function humo(g: CanvasRenderingContext2D, p: V, t = tiempo): void {
  // volutas que suben, crecen y se deshacen en bucle
  for (let i = 0; i < 3; i++) {
    const k = ((t * 0.7 + i * 12) % 36) / 36, r = 1 + Math.round(k * 2);
    const x = p[0] + k * 5 + i, y = p[1] - k * 16;
    g.save(); g.globalAlpha = 1 - k * k;
    disco(g, x, y, r, "#a8a4b0"); disco(g, x - 1, y - 1, Math.max(1, r - 1), "#cfccd6");
    g.restore();
  }
}
/* Bocanada: nube redonda de humo que sale de la boca y sube */
export function bocanada(g: CanvasRenderingContext2D, p: V): void {
  for (const [dx, dy, r] of [[0, 0, 2], [3, -3, 3], [7, -4, 3], [10, -8, 2]] as [number, number, number][]) {
    disco(g, p[0] + dx, p[1] + dy + 1, r, "#8e8a96");
    disco(g, p[0] + dx, p[1] + dy, r, "#c8c4ce");
    disco(g, p[0] + dx - 1, p[1] + dy - 1, Math.max(1, r - 1), "#e2dfe6");
  }
}
export function rayas(g: CanvasRenderingContext2D, ps: [V, V][]): void {
  for (const [a, b] of ps) linea(g, ...a, ...b, "#cfd6e2", 1);
}

/* Copias tenues de la hachuela en posiciones anteriores: el borrón de un golpe rápido */
export function fantasmas(g: CanvasRenderingContext2D, copias: [V, number, number][]): void {
  for (const [m, ang, alfa] of copias) { g.save(); g.globalAlpha = alfa; hachuela(g, m, (ang * Math.PI) / 180, 15); g.restore(); }
}

/* ---------- Las cuatro poses ---------- */

export interface Concepto { nombre: string; texto: string; cuerpo: (g: CanvasRenderingContext2D) => void; fondo?: (g: CanvasRenderingContext2D) => void; efectos?: (g: CanvasRenderingContext2D) => void; dx?: number; mano?: V }
export const q = (x: number, y: number): V => Q([x, y]);

export const CONCEPTOS: Concepto[] = [
  {
    nombre: "1. Preparación",
    texto: "Recoge el peso en la pierna de atrás y levanta la rodilla de delante; alza la hachuela por encima del hombro y apunta al rival con la otra mano. Silueta alta y estrecha.",
    cuerpo: (g) => {
      const C = q(-3, -25), W = q(-4, -34), N = q(-6, -46);
      // brazo izquierdo (lejano): apunta al rival, por detrás del pecho
      brazo(g, q(4, -44), q(13, -46), q(22, -49), false, "abierta");
      coleta(g, q(-11, -60), 112, 6, 17); coleta(g, q(-8, -57), 100, 5, 17);
      colaGata(g, q(-8, -21), 140, 7, 15);
      // pierna izquierda (lejana) levantada, rodilla al frente; pierna derecha de apoyo
      pierna(g, q(0, -25), q(11, -31), q(10, -20), q(14, -15), false);
      pierna(g, q(-7, -24), q(-7, -12), q(-6, -3), q(2, -2), true);
      falda(g, "tres", W, C, [{ cad: q(0, -25), rod: q(11, -31) }, { cad: q(-7, -24), rod: q(-7, -12) }], { vuelo: [-1, 0] });
      torso(g, "tres", N, W, C);
      // brazo derecho (cercano) alzando la hachuela por encima de la cabeza, con el puño a la vista
      cabeza(g, q(-6, -49), -0.08, "tres", { ojos: "atentos" }, N);
      hachuelaEnMano(g, q(-15, -68), (-115 * Math.PI) / 180, 15);
      brazo(g, q(-15, -44), q(-23, -55), q(-15, -68), true, "agarre", (-115 * Math.PI) / 180);
    },
  },
  {
    nombre: "2. Carga",
    texto: "Pecho de frente a la cámara, girado del todo: el hombro de la hachuela atrás y arriba, el otro brazo estirado hacia el rival. Muy abierta y agachada, el peso sobre la pierna de atrás, la cabeza girada de perfil mirando al rival. Silueta ancha y baja en aspa.",
    cuerpo: (g) => {
      const C = q(-4, -18), W = q(-6, -27), N = q(-10, -39);
      colaGata(g, q(-9, -16), 145, 7, 15);
      coleta(g, q(-15, -50), 118, 6, 15); coleta(g, q(-12, -48), 108, 5, 15);
      pierna(g, q(1, -18), q(10, -11), q(17, -3), q(24, -2), false);
      pierna(g, q(-9, -17), q(-18, -10), q(-15, -3), q(-8, -1), true);
      falda(g, "frente", W, C, [{ cad: q(1, -18), rod: q(10, -11) }, { cad: q(-9, -17), rod: q(-18, -10) }], { vuelo: [-2, 0] });
      torso(g, "frente", N, W, C);
      // brazo izquierdo estirado hacia el rival (por delante del pecho, que está de frente)
      brazo(g, q(1, -40), q(10, -43), q(19, -46), true, "abierta");
      // brazo derecho cargado atrás: el codo abajo y atrás, el puño a la vista junto a la cabeza, sobre el hombro, y
      // la hachuela alzada hacia atrás, lejos del codo
      cabeza(g, q(-8, -43), 0.12, "perfil", { ojos: "furia", boca: "dientes", brasa: true }, N);
      hachuelaEnMano(g, q(-24, -57), (-130 * Math.PI) / 180, 15);
      brazo(g, q(-21, -34), q(-32, -44), q(-24, -57), true, "agarre", (-130 * Math.PI) / 180);
    },
    efectos: (g) => { humo(g, q(5, -57)); polvo(g, q(24, 0), 1, 3); },
  },
  {
    nombre: "3. Impacto",
    texto: "Explota hacia delante: zancada larga, la cadera y el pecho de perfil hacia el rival, el tronco estirado y volcado sobre el golpe, la pierna de atrás estirada de puntillas y el otro brazo lanzado atrás de contrapeso. Silueta larga en diagonal.",
    cuerpo: (g) => {
      const C = q(3, -20), W = q(9, -29), N = q(18, -40);
      // brazo izquierdo (lejano) lanzado atrás de contrapeso
      brazo(g, q(13, -41), q(4, -37), q(-5, -33), false, "puno");
      coleta(g, q(18, -52), 176, -2, 19); coleta(g, q(19, -50), 168, -2, 18);
      colaGata(g, q(-2, -22), 180, -3, 7);
      // pierna izquierda delante, rodilla sobre el pie; derecha estirada atrás de puntillas
      pierna(g, q(7, -20), q(18, -12), q(23, -3), q(29, -1), false);
      pierna(g, q(1, -19), q(-9, -12), q(-19, -5), q(-14, -1), true);
      falda(g, "perfil", W, C, [{ cad: q(7, -20), rod: q(18, -12) }, { cad: q(1, -19), rod: q(-9, -12) }], { vuelo: [-7, -3] });
      torso(g, "perfil", N, W, C);
      cabeza(g, q(22, -42), 0.32, "perfil", { ojos: "furia", boca: "dientes" }, N);
      // antebrazo estirado hacia delante, mango casi vertical y el filo de cara al rival: hachazo horizontal
      hachuelaEnMano(g, q(35, -33), (-65 * Math.PI) / 180, 15);
      brazo(g, q(16, -38), q(25, -36), q(35, -33), true, "agarre", (-65 * Math.PI) / 180);
    },
    fondo: (g) => arco(g, q(16, -38), 22, 32, -165, -20),
    efectos: (g) => {
      polvo(g, q(29, 0), 1, 5); polvo(g, q(-14, 0), -1, 3);
      rayas(g, [[q(-32, -34), q(-20, -34)], [q(-36, -27), q(-24, -27)], [q(-30, -18), q(-22, -18)]]);
    },
  },
  {
    nombre: "4. Seguimiento",
    dx: 6,
    texto: "La inercia se la lleva: el giro sigue y queda de tres cuartos de espaldas, doblada sobre la pierna de delante, con la hachuela clavada en el suelo; el brazo que la sujeta cae recto, el otro sale hacia arriba para no caerse, la pierna de atrás llega arrastrándose, la cola sube de contrapeso y las coletas caen hacia delante.",
    cuerpo: (g) => {
      const C = q(4, -20), W = q(11, -27), N = q(20, -36);
      const piv = q(25, -36), inc = 0.95;
      const H: V = [piv[0] + 8 * Math.sin(inc), piv[1] - 8 * Math.cos(inc)];
      const enCab = (x: number, y: number): V => [H[0] + x * Math.cos(inc) - y * Math.sin(inc), H[1] + x * Math.sin(inc) + y * Math.cos(inc)];
      // el brazo izquierdo arriba y atrás, por detrás del cuerpo
      brazo(g, q(12, -43), q(5, -51), q(-1, -58), false, "puno");
      // la pierna de delante (lejana) aguanta el peso; la de atrás llega arrastrándose de puntillas
      pierna(g, q(7, -20), q(15, -12), q(17, -3), q(22, -1), false);
      pierna(g, q(1, -19), q(-6, -11), q(-13, -4), q(-9, 0), true);
      // la falda cae por su peso aunque el cuerpo se doble, y se va un poco hacia delante con la inercia
      falda(g, "espalda", W, C, [{ cad: q(7, -20), rod: q(15, -12) }, { cad: q(1, -19), rod: q(-6, -11) }], { vuelo: [4, 0], caida: [-0.35, 1] });
      torso(g, "tresEspalda", N, W, C);
      // de espaldas, la cola nace en el centro, bajo el lazo del delantal, cruza a la altura de la cadera y se enrosca hacia arriba
      colaGata(g, q(6, -19), 165, 3, 16);
      // coletas: cuelgan de la nuca hacia el suelo
      coleta(g, enCab(-7, 1), 100, -4, 15); coleta(g, enCab(-5, 4), 88, -4, 14);
      // la cabeza se gira hacia la hachuela: de perfil, mirando abajo, con los dientes apretados
      cabeza(g, piv, inc, "perfil", { ojos: "furia", boca: "dientes" }, N);
      // el brazo derecho cuelga del peso de la hachuela: brazo y antebrazo enteros, la muñeca entra al puño por
      // arriba y el mango sale hacia delante; la hoja se apoya de filo en el suelo, delante del pie
      hachuelaEnMano(g, q(31, -8), (-8 * Math.PI) / 180, 15);
      brazo(g, q(26, -29), q(29, -18), q(31, -8), true, "agarre", (-8 * Math.PI) / 180);
    },
    efectos: (g) => {
      // grietas bajo el filo y polvo a los lados; polvo del pie arrastrado
      for (const [x0, x1, y1] of [[41, 38, 2], [44, 45, 3], [47, 51, 2]] as [number, number, number][]) linea(g, ...q(x0, 0), ...q(x1, y1), "#141220", 1);
      polvo(g, q(38, 0), -1, 3); polvo(g, q(50, 0), 1, 3); polvo(g, q(-10, 0), -1, 4);
      rayas(g, [[q(-24, -10), q(-16, -10)], [q(-26, -5), q(-18, -5)]]);
    },
  },
];

/* ---------- Dibujos intermedios del fuerte ---------- */

/* Carga sostenida: ticks que lleva aguantando el botón (0 si no carga). La carga máxima no se congela: se hunde por
   tramos cuanto más aguanta, los hombros suben al contener el aire, el puño aprieta el mango (la hoja cede un poco y
   vuelve), el brazo libre tiembla estirado y la cola da latigazos. Todo en escalones de un píxel. */
let cargaT = 0;
export function usarCarga(n: number): void { cargaT = n; }
function esfuerzo(): { s: number; b: number; ap: number; m: number; cola: number } {
  if (cargaT <= 0) return { s: 0, b: 0, ap: 0, m: 0, cola: 0 };
  const s = cargaT >= 36 ? 2 : cargaT >= 12 ? 1 : 0;
  const b = Math.round(0.5 - 0.5 * Math.cos(((cargaT % 26) / 26) * Math.PI * 2));
  const ap = cargaT % 18 >= 12 && cargaT % 18 < 16 ? 1 : 0;
  const m = Math.floor(cargaT / 7) % 2;
  const cola = [0, 4, 8, 4][Math.floor(cargaT / 9) % 4];
  return { s, b, ap, m, cola };
}

export const INTERMEDIOS: Concepto[] = [
  {
    nombre: "Pisada",
    texto: "La rodilla baja y el pie de delante aterriza de talón, adelantado; el cuerpo cae hacia la carga y el pecho empieza a girarse hacia la cámara mientras la hachuela se va atrás. La falda se queda arriba un instante.",
    cuerpo: (g) => {
      const C = q(-3, -21), W = q(-5, -30), N = q(-8, -42);
      colaGata(g, q(-9, -19), 150, 7, 15);
      coleta(g, q(-15, -54), 125, 8, 16); coleta(g, q(-12, -52), 115, 7, 15);
      pierna(g, q(1, -21), q(10, -15), q(16, -4), q(22, -6), false);
      pierna(g, q(-8, -20), q(-15, -12), q(-13, -3), q(-6, -1), true);
      falda(g, "frente", W, C, [{ cad: q(1, -21), rod: q(10, -15) }, { cad: q(-8, -20), rod: q(-15, -12) }], { vuelo: [1, -2] });
      torso(g, "frente", N, W, C);
      brazo(g, q(0, -41), q(9, -44), q(18, -47), true, "abierta");
      cabeza(g, q(-9, -45), 0.05, "perfil", { ojos: "atentos" }, N);
      hachuelaEnMano(g, q(-21, -63), (-120 * Math.PI) / 180, 15);
      brazo(g, q(-19, -38), q(-29, -47), q(-21, -63), true, "agarre", (-120 * Math.PI) / 180);
    },
    efectos: (g) => polvo(g, q(18, 0), 1, 2),
  },
  {
    nombre: "Carga máxima",
    texto: "Sigue enroscándose mientras carga: más agachada y arqueada hacia atrás, la hachuela todavía más lejos, el brazo libre estirado al máximo hacia el rival y la brasa del puro encendida por el esfuerzo. Es la pose que aguanta mientras se mantiene el botón.",
    cuerpo: (g) => {
      // sin carga sostenida (e = 0) es exactamente la pose de siempre
      const e = esfuerzo(), y = e.s, u = e.s - e.b;
      const C = q(-5, -16 + y), W = q(-8, -25 + y), N = q(-13, -37 + u);
      colaGata(g, q(-10, -14 + y), 142 + e.cola, 7, 15 - e.cola / 4);
      coleta(g, q(-18, -48 + u), 122 + e.b * 3, 6, 15); coleta(g, q(-15, -46 + u), 112 + e.b * 3, 5, 15);
      pierna(g, q(0, -16 + y), q(9, -10 + y), q(17, -3), q(24, -2), false);
      pierna(g, q(-10, -15 + y), q(-19, -9 + y), q(-15, -3), q(-8, -1), true);
      falda(g, "frente", W, C, [{ cad: q(0, -16 + y), rod: q(9, -10 + y) }, { cad: q(-10, -15 + y), rod: q(-19, -9 + y) }], { vuelo: [-2 + e.m, 0] });
      torso(g, "frente", N, W, C);
      brazo(g, q(-2, -38 + u), q(8, -42 + u), q(18, -45 + u - e.m), true, "abierta");
      cabeza(g, q(-11, -41 + u), 0.15, "perfil", { ojos: "furia", boca: "dientes", brasa: true }, N);
      const ang = ((-125 + e.ap * 4) * Math.PI) / 180;
      hachuelaEnMano(g, q(-28 + e.ap, -55 + u + e.ap), ang, 15);
      brazo(g, q(-24, -32 + u), q(-35, -41 + u), q(-28 + e.ap, -55 + u + e.ap), true, "agarre", ang);
    },
    efectos: (g) => { humo(g, q(2, -55)); polvo(g, q(24, 0), 1, 2); },
  },
  {
    nombre: "Tirón",
    texto: "Arranca la cadera: el pie de delante se clava más adelante, la pierna de atrás empuja estirada, la cadera y la cabeza se lanzan hacia el rival mientras el pecho sigue de tres cuartos y la hachuela se queda atrás, rezagada, como la punta de un látigo. El brazo libre se recoge.",
    cuerpo: (g) => {
      const C = q(-1, -20), W = q(1, -29), N = q(3, -41);
      brazo(g, q(9, -40), q(15, -33), q(12, -27), false, "puno");
      colaGata(g, q(-6, -19), 165, 4, 12);
      coleta(g, q(-3, -52), 140, 4, 16); coleta(g, q(-1, -50), 130, 4, 15);
      pierna(g, q(3, -20), q(13, -14), q(21, -3), q(27, -2), false);
      pierna(g, q(-5, -19), q(-11, -10), q(-16, -4), q(-11, -1), true);
      falda(g, "tres", W, C, [{ cad: q(3, -20), rod: q(13, -14) }, { cad: q(-5, -19), rod: q(-11, -10) }], { vuelo: [-3, -1] });
      torso(g, "tres", N, W, C);
      cabeza(g, q(4, -44), 0.3, "perfil", { ojos: "furia", boca: "dientes" }, N);
      hachuelaEnMano(g, q(-21, -60), (-120 * Math.PI) / 180, 15);
      brazo(g, q(-12, -39), q(-23, -46), q(-21, -60), true, "agarre", (-120 * Math.PI) / 180);
    },
    efectos: (g) => polvo(g, q(-11, 0), -1, 3),
  },
  {
    nombre: "Descarga",
    texto: "Se desenrosca: la pierna de atrás empuja, el pie de delante avanza en el aire, el pecho pasa de frente a tres cuartos y la hachuela cruza por encima de la cabeza a la zaga del brazo, con su borrón. El brazo libre recoge hacia el cuerpo.",
    cuerpo: (g) => {
      const C = q(0, -21), W = q(4, -30), N = q(10, -41);
      brazo(g, q(14, -40), q(12, -32), q(5, -28), false, "puno");
      colaGata(g, q(-4, -21), 175, -2, 6);
      coleta(g, q(6, -53), 172, -3, 18); coleta(g, q(8, -51), 165, -3, 17);
      pierna(g, q(4, -21), q(14, -15), q(20, -6), q(26, -6), false);
      pierna(g, q(-3, -20), q(-9, -11), q(-15, -4), q(-10, -1), true);
      falda(g, "tres", W, C, [{ cad: q(4, -21), rod: q(14, -15) }, { cad: q(-3, -20), rod: q(-9, -11) }], { vuelo: [-4, -1] });
      torso(g, "tres", N, W, C);
      cabeza(g, q(13, -41), 0.45, "perfil", { ojos: "furia", boca: "dientes" }, N);
      hachuelaEnMano(g, q(9, -67), (-150 * Math.PI) / 180, 16);
      brazo(g, q(1, -39), q(2, -55), q(9, -67), true, "agarre", (-150 * Math.PI) / 180);
    },
    fondo: (g) => { arco(g, q(1, -39), 20, 30, -160, -95); fantasmas(g, [[q(-4, -64), -130, 0.18], [q(2, -67), -140, 0.3]]); },
    efectos: (g) => polvo(g, q(-10, 0), -1, 3),
  },
  {
    nombre: "Empuje",
    texto: "El golpe no se congela: el cuerpo sigue empujando a través del rival, la hoja avanza un poco más por su arco, el talón de atrás empieza a bajar y las coletas a caer.",
    cuerpo: (g) => {
      const C = q(4, -19), W = q(10, -28), N = q(19, -38);
      brazo(g, q(14, -40), q(5, -35), q(-4, -30), false, "puno");
      coleta(g, q(19, -50), 172, 2, 19); coleta(g, q(20, -48), 164, 2, 18);
      colaGata(g, q(-1, -21), 182, -1, 8);
      pierna(g, q(8, -19), q(18, -11), q(23, -3), q(29, -1), false);
      pierna(g, q(2, -18), q(-8, -11), q(-18, -4), q(-13, -1), true);
      falda(g, "perfil", W, C, [{ cad: q(8, -19), rod: q(18, -11) }, { cad: q(2, -18), rod: q(-8, -11) }], { vuelo: [-6, -2] });
      torso(g, "perfil", N, W, C);
      cabeza(g, q(23, -40), 0.4, "perfil", { ojos: "furia", boca: "dientes" }, N);
      hachuelaEnMano(g, q(36, -30), (-48 * Math.PI) / 180, 15);
      brazo(g, q(17, -36), q(26, -33), q(36, -30), true, "agarre", (-48 * Math.PI) / 180);
    },
    fondo: (g) => arco(g, q(17, -36), 22, 32, -150, -5),
    efectos: (g) => { polvo(g, q(30, 0), 1, 4); polvo(g, q(-13, 0), -1, 2); },
  },
  {
    nombre: "Arrastre",
    texto: "Pasado el golpe, la hachuela sigue hacia abajo por delante con su borrón; el cuerpo se vuelca y sigue girando, el pie de atrás empieza a arrastrarse y el brazo libre sube hacia atrás. Las coletas empiezan a caer.",
    cuerpo: (g) => {
      const C = q(6, -20), W = q(13, -28), N = q(22, -37);
      brazo(g, q(17, -39), q(9, -34), q(0, -30), false, "puno");
      coleta(g, q(21, -48), 172, 4, 18); coleta(g, q(23, -46), 165, 4, 17);
      colaGata(g, q(2, -22), 190, 3, 10);
      pierna(g, q(10, -20), q(19, -12), q(23, -3), q(29, -1), false);
      pierna(g, q(4, -19), q(-5, -11), q(-14, -5), q(-9, -1), true);
      falda(g, "perfil", W, C, [{ cad: q(10, -20), rod: q(19, -12) }, { cad: q(4, -19), rod: q(-5, -11) }], { vuelo: [-3, -1] });
      torso(g, "perfil", N, W, C);
      cabeza(g, q(27, -39), 0.6, "perfil", { ojos: "furia", boca: "dientes" }, N);
      hachuelaEnMano(g, q(36, -22), (35 * Math.PI) / 180, 15);
      brazo(g, q(20, -35), q(28, -31), q(36, -22), true, "agarre", (35 * Math.PI) / 180);
    },
    fondo: (g) => { arco(g, q(20, -35), 18, 27, -40, 45); fantasmas(g, [[q(36, -30), -10, 0.18], [q(37, -27), 12, 0.3]]); },
    efectos: (g) => polvo(g, q(-9, 0), -1, 3),
  },
  {
    nombre: "Asentado",
    dx: 6,
    texto: "La hoja ya se ha clavado, pero el peso del cuerpo sigue bajando un poco: las rodillas ceden, la cabeza cae, el brazo libre baja y las coletas y la falda terminan de asentarse.",
    cuerpo: (g) => {
      const C = q(4, -18), W = q(11, -25), N = q(20, -34);
      const piv = q(25, -34), inc = 1.0;
      const H: V = [piv[0] + 8 * Math.sin(inc), piv[1] - 8 * Math.cos(inc)];
      const enCab = (x: number, y: number): V => [H[0] + x * Math.cos(inc) - y * Math.sin(inc), H[1] + x * Math.sin(inc) + y * Math.cos(inc)];
      brazo(g, q(12, -41), q(6, -47), q(1, -52), false, "puno");
      pierna(g, q(7, -18), q(15, -10), q(17, -3), q(22, -1), false);
      pierna(g, q(1, -17), q(-6, -10), q(-13, -4), q(-9, 0), true);
      falda(g, "espalda", W, C, [{ cad: q(7, -18), rod: q(15, -10) }, { cad: q(1, -17), rod: q(-6, -10) }], { vuelo: [2, 0], caida: [-0.3, 1] });
      torso(g, "tresEspalda", N, W, C);
      colaGata(g, q(6, -17), 160, 4, 14);
      coleta(g, enCab(-7, 1), 95, -3, 15); coleta(g, enCab(-5, 4), 85, -3, 14);
      cabeza(g, piv, inc, "perfil", { ojos: "furia", boca: "dientes" }, N);
      hachuelaEnMano(g, q(31, -8), (-8 * Math.PI) / 180, 15);
      brazo(g, q(26, -27), q(29, -17), q(31, -8), true, "agarre", (-8 * Math.PI) / 180);
    },
    efectos: (g) => {
      for (const [x0, x1, y1] of [[41, 38, 2], [44, 45, 3], [47, 51, 2]] as [number, number, number][]) { const a = q(x0, 0), b = q(x1, y1); linea(g, a[0], a[1], b[0], b[1], "#141220", 1); }
      polvo(g, q(37, 0), -1, 2); polvo(g, q(51, 0), 1, 2);
    },
  },
  {
    nombre: "Tirón del arma",
    texto: "Echa el peso atrás y saca la hoja del suelo con esfuerzo: el pie de atrás se planta debajo del cuerpo para hacer palanca, el tronco se endereza a medias girando de vuelta al perfil, el brazo tira estirado y la hoja se levanta apenas del suelo. Dientes apretados.",
    cuerpo: (g) => {
      const C = q(9, -21), W = q(13, -30), N = q(16, -40);
      brazo(g, q(13, -40), q(6, -36), q(-1, -33), false, "puno");
      coleta(g, q(14, -51), 100, -3, 16); coleta(g, q(16, -49), 92, -3, 15);
      colaGata(g, q(5, -22), 175, 5, 14);
      pierna(g, q(13, -21), q(20, -12), q(23, -3), q(28, -1), false);
      pierna(g, q(7, -20), q(2, -11), q(-2, -3), q(4, -1), true);
      falda(g, "perfil", W, C, [{ cad: q(13, -21), rod: q(20, -12) }, { cad: q(7, -20), rod: q(2, -11) }], { vuelo: [3, -1] });
      torso(g, "perfil", N, W, C);
      cabeza(g, q(19, -43), 0.25, "perfil", { ojos: "furia", boca: "dientes" }, N);
      hachuelaEnMano(g, q(34, -20), (40 * Math.PI) / 180, 15);
      brazo(g, q(17, -38), q(26, -30), q(34, -20), true, "agarre", (40 * Math.PI) / 180);
    },
    efectos: (g) => {
      for (const [x0, x1, y1] of [[47, 44, 2], [50, 51, 3], [53, 57, 2]] as [number, number, number][]) { const a = q(x0, 0), b = q(x1, y1); linea(g, a[0], a[1], b[0], b[1], "#141220", 1); }
      polvo(g, q(46, 0), 1, 2);
    },
  },
  {
    nombre: "Rastra",
    texto: "Todavía no puede con ella: da un paso atrás hacia su sitio arrastrando la hachuela por el suelo, erguida de perfil, con el pie de delante en el aire y el brazo libre atrás para compensar el peso.",
    cuerpo: (g) => {
      const C = q(5, -23), W = q(6, -32), N = q(6, -44);
      brazo(g, q(3, -42), q(-3, -35), q(-8, -31), false, "puno");
      coleta(g, q(2, -54), 110, -3, 16); coleta(g, q(4, -52), 102, -3, 15);
      colaGata(g, q(-1, -22), 170, 5, 13);
      pierna(g, q(8, -23), q(14, -15), q(13, -7), q(18, -7), false);
      pierna(g, q(2, -22), q(0, -12), q(-2, -3), q(4, -1), true);
      falda(g, "perfil", W, C, [{ cad: q(8, -23), rod: q(14, -15) }, { cad: q(2, -22), rod: q(0, -12) }], { vuelo: [2, 0] });
      torso(g, "perfil", N, W, C);
      cabeza(g, q(9, -46), 0.05, "perfil", { ojos: "entornados" }, N);
      hachuelaEnMano(g, q(21, -22), (45 * Math.PI) / 180, 15);
      brazo(g, q(8, -41), q(15, -32), q(21, -22), true, "agarre", (45 * Math.PI) / 180);
    },
    efectos: (g) => {
      for (const [x0, x1, y1] of [[47, 44, 2], [50, 51, 3], [53, 57, 2]] as [number, number, number][]) { const a = q(x0, 0), b = q(x1, y1); linea(g, a[0], a[1], b[0], b[1], "#141220", 1); }
      // surco que deja la hoja al arrastrarse
      { const a = q(30, 0), b = q(44, 0); linea(g, a[0], a[1], b[0], b[1], "#141220", 1); }
    },
  },
  {
    nombre: "Barrido",
    texto: "Impulso para subírsela al hombro: la hachuela pasa en péndulo por abajo y hacia atrás, por el costado de atrás del cuerpo, mientras el cuerpo gira a tres cuartos y el pie de delante aterriza. El brazo libre sale hacia delante para equilibrar el balanceo. Dientes apretados.",
    cuerpo: (g) => {
      const C = q(2, -22), W = q(1, -31), N = q(-1, -43);
      brazo(g, q(8, -41), q(14, -35), q(19, -31), false, "abierta");
      coleta(g, q(-8, -54), 82, -3, 16); coleta(g, q(-5, -52), 74, -3, 15);
      colaGata(g, q(-5, -21), 150, 7, 14);
      pierna(g, q(5, -22), q(10, -12), q(10, -3), q(16, -1), false);
      pierna(g, q(-3, -21), q(-5, -11), q(-6, -3), q(1, -1), true);
      falda(g, "tres", W, C, [{ cad: q(5, -22), rod: q(10, -12) }, { cad: q(-3, -21), rod: q(-5, -11) }], { vuelo: [-2, 0] });
      torso(g, "tres", N, W, C);
      cabeza(g, q(-2, -45), -0.05, "tres", { ojos: "furia", boca: "dientes" }, N);
      hachuelaEnMano(g, q(-18, -22), (165 * Math.PI) / 180, 15);
      brazo(g, q(-9, -41), q(-14, -31), q(-18, -22), true, "agarre", (165 * Math.PI) / 180);
    },
    // el recorrido del péndulo, de delante abajo hacia atrás, por detrás de la figura
    fondo: (g) => { arco(g, q(-9, -41), 26, 36, 72, 150); fantasmas(g, [[q(-10, -19), 120, 0.24]]); },
    efectos: (g) => {
      for (const [x0, x1, y1] of [[47, 44, 2], [50, 51, 3], [53, 57, 2]] as [number, number, number][]) { const a = q(x0, 0), b = q(x1, y1); linea(g, a[0], a[1], b[0], b[1], "#141220", 1); }
      { const a = q(30, 0), b = q(44, 0); linea(g, a[0], a[1], b[0], b[1], "#141220", 1); }
    },
  },
  {
    nombre: "Arranque",
    texto: "Al final del péndulo la hachuela sube por el costado camino del hombro; los dos pies ya apoyados, el peso atrás para no perder el equilibrio. La falda todavía se balancea hacia delante y aviva la brasa del puro con una calada.",
    cuerpo: (g) => {
      const C = q(2, -23), W = q(2, -32), N = q(0, -44);
      // el brazo libre vuelve hacia la cadera, por el lado de delante
      brazo(g, q(9, -42), q(15, -35), q(11, -29), false, "puno");
      coleta(g, q(-7, -56), 100, -3, 16); coleta(g, q(-4, -54), 92, -3, 15);
      colaGata(g, q(-5, -21), 160, 6, 14);
      // paso atrás: el pie de delante en el aire, el de atrás aguanta
      pierna(g, q(5, -23), q(9, -12), q(9, -3), q(15, -1), false);
      pierna(g, q(-3, -22), q(-5, -12), q(-6, -3), q(1, -1), true);
      falda(g, "tres", W, C, [{ cad: q(5, -23), rod: q(9, -12) }, { cad: q(-3, -22), rod: q(-5, -12) }], { vuelo: [3, 0] });
      torso(g, "tres", N, W, C);
      cabeza(g, q(-1, -46), -0.05, "tres", { ojos: "entornados", brasa: true }, N);
      // la hachuela sube por el costado izquierdo: el codo abajo, el puño a la altura del hombro, la hoja arriba
      hachuelaEnMano(g, q(-15, -44), (-100 * Math.PI) / 180, 15);
      brazo(g, q(-11, -42), q(-16, -33), q(-15, -44), true, "agarre", (-100 * Math.PI) / 180);
    },
    // la subida desde atrás abajo hasta el hombro
    fondo: (g) => { arco(g, q(-11, -42), 20, 30, 160, 255); fantasmas(g, [[q(-20, -30), 175, 0.18]]); },
    efectos: (g) => {
      // las grietas que dejó la hoja siguen en el suelo
      for (const [x0, x1, y1] of [[47, 44, 2], [50, 51, 3], [53, 57, 2]] as [number, number, number][]) { const a = q(x0, 0), b = q(x1, y1); linea(g, a[0], a[1], b[0], b[1], "#141220", 1); }
      polvo(g, q(48, 0), 1, 2);
    },
  },
  {
    nombre: "Acomodo",
    texto: "La hachuela cae sobre el hombro y el cuerpo cede bajo el peso: las rodillas se doblan, el hombro baja, la barbilla también y las coletas rebotan hacia delante. Le da una calada al puro antes de soltar el humo.",
    cuerpo: (g) => {
      const C = q(-1, -22), W = q(-1, -31), N = q(-2, -43);
      hachuelaEnMano(g, q(-13, -41), (-128 * Math.PI) / 180, 15);
      brazo(g, q(8, -41), q(13, -34), q(11, -27), false, "puno");
      coleta(g, q(-8, -56), 80, -3, 16); coleta(g, q(-5, -54), 72, -3, 15);
      colaGata(g, q(-6, -20), 150, 6, 15);
      pierna(g, q(3, -22), q(7, -11), q(8, -3), q(14, -1), false);
      pierna(g, q(-5, -22), q(-8, -11), q(-8, -3), q(-2, -1), true);
      falda(g, "tres", W, C, [{ cad: q(3, -22), rod: q(7, -11) }, { cad: q(-5, -22), rod: q(-8, -11) }], { vuelo: [1, 1] });
      torso(g, "tres", N, W, C);
      brazo(g, q(-11, -40), q(-16, -30), q(-13, -41), true, "agarre", (-128 * Math.PI) / 180);
      cabeza(g, q(-3, -45), 0.12, "tres", { ojos: "entornados", brasa: true }, N);
    },
  },
  {
    nombre: "Guardia",
    texto: "Vuelve a su postura: plantada y pesada, la hachuela apoyada en el hombro con la hoja a la espalda, la otra mano en la cadera, la barbilla alta, y suelta el humo del puro.",
    cuerpo: (g) => {
      const C = q(-1, -24), W = q(-1, -33), N = q(-2, -45);
      // la hachuela al hombro va por detrás del cuerpo y de la cabeza
      hachuelaEnMano(g, q(-13, -43), (-120 * Math.PI) / 180, 15);
      brazo(g, q(8, -43), q(14, -35), q(8, -29), false, "puno");
      coleta(g, q(-8, -58), 105, -3, 16); coleta(g, q(-5, -56), 96, -3, 15);
      colaGata(g, q(-6, -22), 150, 6, 15);
      pierna(g, q(3, -24), q(6, -12), q(8, -3), q(14, -1), false);
      pierna(g, q(-5, -24), q(-7, -12), q(-8, -3), q(-2, -1), true);
      falda(g, "tres", W, C, [{ cad: q(3, -24), rod: q(6, -12) }, { cad: q(-5, -24), rod: q(-7, -12) }], { vuelo: [1, 0] });
      torso(g, "tres", N, W, C);
      // el brazo baja vertical por el costado y sube el antebrazo: el puño a la altura del hombro, el mango encima
      brazo(g, q(-11, -42), q(-15, -32), q(-13, -43), true, "agarre", (-120 * Math.PI) / 180);
      cabeza(g, q(-3, -48), -0.1, "tres", { ojos: "entornados" }, N);
    },
    efectos: (g) => bocanada(g, q(8, -50)),
  },
];

/* ---------- Salida de prueba: el arpón de caza (variante A2b, datos/personajes/torvrena-pruebas.ts) ----------
   Sale del Empuje (el último dibujo del fuerte antes de la ventana). El brazo libre, el izquierdo (lejano), que en
   el impacto estaba atrás de contrapeso, sube a por un arpón, se arma y lo lanza hacia arriba y adelante; el derecho
   sigue bajando la hachuela por delante sin clavarla. Después recupera con los dibujos del fuerte (barrido,
   arranque, acomodo y guardia). mano: dónde queda la mano libre, de la que sale la cadena. */

/* Arpón en la mano: asta de madera que asoma por detrás del puño y punta de metal delante */
export function arponEnMano(g: CanvasRenderingContext2D, m: V, ang: number): void {
  const d = dir(ang), n: V = [-d[1], d[0]];
  const cola = sum(m, por(d, -7)), punta = sum(m, por(d, 13));
  linea(g, ...cola, ...punta, MADERA, 2);
  poligono(g, [sum(punta, por(n, -2.5)), sum(punta, por(d, 5)), sum(punta, por(n, 2.5))], METAL);
}

export const CAZA: Concepto[] = [
  {
    nombre: "Caza: toma",
    mano: [3, -56],
    texto: "Sigue el arrastre del fuerte: la hachuela continúa bajando por delante, pero el brazo libre, en vez de quedarse atrás, sube por la espalda y empuña un arpón con la punta hacia arriba. La cabeza ya busca al rival que sale volando.",
    cuerpo: (g) => {
      const C = q(6, -20), W = q(13, -28), N = q(22, -37);
      // brazo izquierdo (lejano): el codo atrás y abajo, el puño por encima del hombro con el arpón
      arponEnMano(g, q(3, -56), -55);
      brazo(g, q(16, -40), q(6, -46), q(3, -56), false, "puno");
      coleta(g, q(21, -48), 168, 4, 18); coleta(g, q(23, -46), 160, 4, 17);
      colaGata(g, q(2, -22), 188, 3, 10);
      pierna(g, q(10, -20), q(19, -12), q(23, -3), q(29, -1), false);
      pierna(g, q(4, -19), q(-5, -11), q(-14, -5), q(-9, -1), true);
      falda(g, "perfil", W, C, [{ cad: q(10, -20), rod: q(19, -12) }, { cad: q(4, -19), rod: q(-5, -11) }], { vuelo: [-3, -1] });
      torso(g, "perfil", N, W, C);
      cabeza(g, q(26, -39), 0.25, "perfil", { ojos: "furia", boca: "dientes" }, N);
      hachuelaEnMano(g, q(35, -21), (40 * Math.PI) / 180, 15);
      brazo(g, q(20, -35), q(28, -30), q(35, -21), true, "agarre", (40 * Math.PI) / 180);
    },
    fondo: (g) => { arco(g, q(20, -35), 18, 27, -40, 50); fantasmas(g, [[q(36, -30), -10, 0.18], [q(36, -26), 15, 0.28]]); },
    efectos: (g) => polvo(g, q(-9, 0), -1, 3),
  },
  {
    nombre: "Caza: alcance",
    mano: [-2, -49],
    texto: "Puente desde el empuje: el cuerpo sigue volcado sobre el golpe y la hachuela empieza a bajar, pero el brazo libre, que estaba atrás de contrapeso, ya sube por detrás de la espalda camino de los arpones.",
    cuerpo: (g) => {
      const C = q(5, -20), W = q(12, -28), N = q(21, -37);
      // brazo izquierdo (lejano), detrás del cuerpo: el codo atrás y el puño subiendo hacia la espalda
      brazo(g, q(15, -40), q(4, -42), q(-2, -49), false, "puno");
      coleta(g, q(20, -50), 172, 1, 19); coleta(g, q(22, -48), 164, 1, 18);
      colaGata(g, q(0, -22), 185, 1, 9);
      pierna(g, q(9, -20), q(18, -12), q(23, -3), q(29, -1), false);
      pierna(g, q(3, -19), q(-6, -11), q(-15, -5), q(-11, -1), true);
      falda(g, "perfil", W, C, [{ cad: q(9, -20), rod: q(18, -12) }, { cad: q(3, -19), rod: q(-6, -11) }], { vuelo: [-5, -2] });
      torso(g, "perfil", N, W, C);
      cabeza(g, q(25, -40), 0.35, "perfil", { ojos: "furia", boca: "dientes" }, N);
      hachuelaEnMano(g, q(36, -26), (-5 * Math.PI) / 180, 15);
      brazo(g, q(19, -36), q(27, -33), q(36, -26), true, "agarre", (-5 * Math.PI) / 180);
    },
    fondo: (g) => { arco(g, q(19, -36), 20, 29, -60, 20); fantasmas(g, [[q(36, -30), -48, 0.22]]); },
    efectos: (g) => polvo(g, q(-11, 0), -1, 3),
  },
  {
    nombre: "Caza: giro",
    mano: [8, -48],
    texto: "Puente de la toma al latigazo: el arpón sale de la espalda por encima del hombro con la punta arriba, por detrás de la cabeza, mientras el codo baja y adelanta. El pecho todavía de perfil, a punto de girarse hacia la cámara. La hachuela sigue bajando.",
    cuerpo: (g) => {
      const C = q(7, -21), W = q(13, -29), N = q(19, -39);
      // brazo izquierdo todavía detrás del cuerpo: el codo bajo y el puño junto al hombro, a la izquierda de la cabeza
      arponEnMano(g, q(8, -48), -65);
      brazo(g, q(16, -41), q(7, -35), q(8, -48), false, "puno");
      coleta(g, q(19, -51), 165, 3, 18); coleta(g, q(21, -49), 158, 3, 17);
      colaGata(g, q(2, -22), 184, 2, 10);
      pierna(g, q(11, -21), q(20, -13), q(24, -3), q(30, -1), false);
      pierna(g, q(5, -20), q(-4, -12), q(-13, -5), q(-9, -1), true);
      falda(g, "perfil", W, C, [{ cad: q(11, -21), rod: q(20, -13) }, { cad: q(5, -20), rod: q(-4, -12) }], { vuelo: [-3, -1] });
      torso(g, "perfil", N, W, C);
      cabeza(g, q(22, -42), 0.18, "perfil", { ojos: "furia", boca: "dientes" }, N);
      hachuelaEnMano(g, q(31, -18), (52 * Math.PI) / 180, 15);
      brazo(g, q(19, -37), q(25, -29), q(31, -18), true, "agarre", (52 * Math.PI) / 180);
    },
    efectos: (g) => polvo(g, q(-9, 0), -1, 2),
  },
  {
    nombre: "Caza: latigazo",
    mano: [14, -35],
    texto: "Lanzar con el brazo izquierdo gira el pecho hacia la cámara: el hombro izquierdo viene adelante y el brazo pasa por delante del cuerpo. Baja el arpón desde el hombro y lo arma delante del pecho, bajo la barbilla, el codo por delante y la punta hacia la presa. El brazo derecho baja la hachuela pegado al costado, separado del otro.",
    cuerpo: (g) => {
      const C = q(7, -21), W = q(12, -30), N = q(17, -41);
      coleta(g, q(13, -52), 160, 3, 18); coleta(g, q(15, -50), 150, 3, 17);
      colaGata(g, q(2, -22), 182, 2, 10);
      pierna(g, q(11, -21), q(20, -13), q(24, -3), q(30, -1), false);
      pierna(g, q(4, -20), q(-3, -12), q(-11, -5), q(-7, -1), true);
      falda(g, "tres", W, C, [{ cad: q(11, -21), rod: q(20, -13) }, { cad: q(4, -20), rod: q(-3, -12) }], { vuelo: [-3, -1] });
      torso(g, "tres", N, W, C);
      cabeza(g, q(20, -44), 0.1, "perfil", { ojos: "furia", boca: "dientes" }, N);
      // brazo derecho (hachuela), del hombro de atrás hacia la cadera, con la hoja baja por delante
      hachuelaEnMano(g, q(25, -16), (64 * Math.PI) / 180, 15);
      brazo(g, q(9, -39), q(15, -28), q(25, -16), true, "agarre", (64 * Math.PI) / 180);
      // brazo izquierdo, por delante del pecho: el codo delante y abajo, el puño armado a la altura del pecho
      brazo(g, q(21, -39), q(27, -29), q(14, -35), true, "puno");
      // el asta va por encima del puño: si no, el antebrazo la tapa porque apuntan en la misma línea
      arponEnMano(g, q(14, -36), -14);
    },
    efectos: (g) => polvo(g, q(-7, 0), -1, 2),
  },
  {
    nombre: "Caza: lanzamiento",
    mano: [37, -49],
    texto: "Suelta: el brazo izquierdo se estira entero hacia delante y arriba por delante del cuerpo, con la mano abierta siguiendo al arpón; el pecho a tres cuartos hacia la cámara, la barbilla alta mirando a la presa. El brazo derecho, abajo y separado, lleva la hachuela casi rozando el suelo.",
    cuerpo: (g) => {
      const C = q(8, -20), W = q(13, -29), N = q(18, -40);
      coleta(g, q(15, -52), 168, 2, 19); coleta(g, q(17, -50), 160, 2, 18);
      colaGata(g, q(3, -22), 182, 1, 9);
      pierna(g, q(12, -20), q(21, -12), q(25, -3), q(31, -1), false);
      pierna(g, q(5, -19), q(-2, -11), q(-10, -4), q(-6, -1), true);
      falda(g, "tres", W, C, [{ cad: q(12, -20), rod: q(21, -12) }, { cad: q(5, -19), rod: q(-2, -11) }], { vuelo: [-4, -1] });
      torso(g, "tres", N, W, C);
      cabeza(g, q(20, -43), -0.2, "perfil", { ojos: "furia", boca: "dientes" }, N);
      hachuelaEnMano(g, q(26, -14), (75 * Math.PI) / 180, 15);
      brazo(g, q(10, -38), q(16, -26), q(26, -14), true, "agarre", (75 * Math.PI) / 180);
      // brazo izquierdo estirado, por delante del cuello y bajo la barbilla
      brazo(g, q(22, -38), q(30, -43), q(37, -49), true, "abierta");
    },
    efectos: (g) => polvo(g, q(-6, 0), -1, 2),
  },
  {
    nombre: "Caza: recogida",
    mano: [34, -43],
    texto: "Puente del lanzamiento a la tensión: el brazo estirado empieza a bajar y la mano se cierra sobre la cadena; el cuerpo se levanta del lanzamiento y el pie de atrás se adelanta arrastrándose. La hachuela, abajo, empieza a volver.",
    cuerpo: (g) => {
      const C = q(7, -21), W = q(10, -30), N = q(13, -41);
      coleta(g, q(11, -52), 145, 0, 18); coleta(g, q(13, -50), 136, 0, 17);
      colaGata(g, q(1, -22), 176, 3, 11);
      pierna(g, q(11, -21), q(18, -12), q(21, -3), q(27, -1), false);
      pierna(g, q(3, -20), q(-1, -11), q(-6, -4), q(-1, -1), true);
      falda(g, "tres", W, C, [{ cad: q(11, -21), rod: q(18, -12) }, { cad: q(3, -20), rod: q(-1, -11) }], { vuelo: [-1, 0] });
      torso(g, "tres", N, W, C);
      cabeza(g, q(15, -44), -0.08, "perfil", { ojos: "furia" }, N);
      hachuelaEnMano(g, q(23, -15), (64 * Math.PI) / 180, 15);
      brazo(g, q(5, -39), q(11, -27), q(23, -15), true, "agarre", (64 * Math.PI) / 180);
      // brazo izquierdo bajando por delante, el puño ya cerrado sobre la cadena
      brazo(g, q(17, -39), q(26, -38), q(34, -43), true, "puno");
    },
    efectos: (g) => polvo(g, q(-4, 0), -1, 2),
  },
  {
    nombre: "Caza: tensión",
    mano: [31, -37],
    texto: "Recoge: se yergue con el pecho todavía hacia la cámara y el puño izquierdo cerrado delante, a la altura del pecho, sujetando la cadena como una correa. La hachuela cuelga baja por delante de la cadera, lista para el barrido que la sube al hombro.",
    cuerpo: (g) => {
      const C = q(5, -22), W = q(6, -31), N = q(7, -43);
      coleta(g, q(4, -54), 125, -2, 17); coleta(g, q(6, -52), 115, -2, 16);
      colaGata(g, q(0, -21), 168, 5, 13);
      pierna(g, q(9, -22), q(15, -12), q(17, -3), q(22, -1), false);
      pierna(g, q(1, -21), q(-1, -11), q(-2, -3), q(4, -1), true);
      falda(g, "tres", W, C, [{ cad: q(9, -22), rod: q(15, -12) }, { cad: q(1, -21), rod: q(-1, -11) }], { vuelo: [2, 0] });
      torso(g, "tres", N, W, C);
      cabeza(g, q(9, -46), 0.02, "perfil", { ojos: "atentos" }, N);
      hachuelaEnMano(g, q(19, -19), (52 * Math.PI) / 180, 15);
      brazo(g, q(0, -40), q(7, -29), q(19, -19), true, "agarre", (52 * Math.PI) / 180);
      // brazo izquierdo: el codo abajo, el puño delante del pecho con la cadena
      brazo(g, q(13, -40), q(22, -33), q(31, -37), true, "puno");
    },
  },
];
/* Fotogramas del arpón de caza (total 26; el arpón sale en el 4). La mano libre de los dibujos del fuerte que se reutilizan. */
const MANO_FUERTE: Record<string, V> = { Barrido: [19, -31], Arranque: [11, -29], Acomodo: [11, -27], Guardia: [8, -29] };
export const SECUENCIA_CAZA: { dibujo: string; desde: number; hasta: number; clave: boolean }[] = [
  { dibujo: "Caza: alcance", desde: 0, hasta: 0, clave: false },
  { dibujo: "Caza: toma", desde: 1, hasta: 1, clave: false },
  { dibujo: "Caza: giro", desde: 2, hasta: 2, clave: false },
  { dibujo: "Caza: latigazo", desde: 3, hasta: 3, clave: false },
  { dibujo: "Caza: lanzamiento", desde: 4, hasta: 6, clave: true },
  { dibujo: "Caza: recogida", desde: 7, hasta: 8, clave: false },
  { dibujo: "Caza: tensión", desde: 9, hasta: 11, clave: false },
  { dibujo: "Barrido", desde: 12, hasta: 13, clave: false },
  { dibujo: "Arranque", desde: 14, hasta: 15, clave: false },
  { dibujo: "Acomodo", desde: 16, hasta: 19, clave: false },
  { dibujo: "Guardia", desde: 20, hasta: 25, clave: false },
];

/* Temporización del fuerte (60 fotogramas por segundo; golpea del 15 al 19; se puede cargar en el 9) */
export const TODOS = [...CONCEPTOS, ...INTERMEDIOS, ...CAZA];
export const porNombre = (n: string) => TODOS.find((c) => c.nombre.replace(/^\d\. /, "") === n)!;
export const SECUENCIA: { dibujo: string; desde: number; hasta: number; clave: boolean }[] = [
  { dibujo: "Preparación", desde: 0, hasta: 3, clave: true },
  { dibujo: "Pisada", desde: 4, hasta: 6, clave: false },
  { dibujo: "Carga", desde: 7, hasta: 8, clave: true },
  { dibujo: "Carga máxima", desde: 9, hasta: 12, clave: false },
  { dibujo: "Tirón", desde: 13, hasta: 13, clave: false },
  { dibujo: "Descarga", desde: 14, hasta: 14, clave: false },
  { dibujo: "Impacto", desde: 15, hasta: 16, clave: true },
  { dibujo: "Empuje", desde: 17, hasta: 19, clave: false },
  { dibujo: "Arrastre", desde: 20, hasta: 20, clave: false },
  { dibujo: "Seguimiento", desde: 21, hasta: 24, clave: true },
  { dibujo: "Asentado", desde: 25, hasta: 28, clave: false },
  { dibujo: "Tirón del arma", desde: 29, hasta: 31, clave: false },
  { dibujo: "Rastra", desde: 32, hasta: 34, clave: false },
  { dibujo: "Barrido", desde: 35, hasta: 35, clave: false },
  { dibujo: "Arranque", desde: 36, hasta: 36, clave: false },
  { dibujo: "Acomodo", desde: 37, hasta: 39, clave: false },
  { dibujo: "Guardia", desde: 40, hasta: 43, clave: false },
];

/* ---------- Dibujar ---------- */

/* Un dibujo completo en su propio lienzo, con contorno, estela detrás y efectos encima (para revisar) */
export function dibujarConcepto(c: Concepto): HTMLCanvasElement {
  const lz = crearLienzos(ANCHO, ALTO);
  const dx = c.dx ?? 0;
  lz.ga.save(); lz.ga.translate(dx, 0); c.cuerpo(lz.ga); lz.ga.restore();
  const out = document.createElement("canvas"); out.width = ANCHO; out.height = ALTO;
  const g = out.getContext("2d")!;
  g.save(); g.translate(dx, 0); c.fondo?.(g); g.restore();
  contornear(lz, g, CONTORNO);
  g.save(); g.translate(dx, 0); c.efectos?.(g); g.restore();
  return out;
}

/* En el juego: qué dibujo toca en el fotograma f del golpe (el juego lo sostiene en la carga y en la pausa de impacto) */
type Secuencia = typeof SECUENCIA;
const dibujoDe = (sec: Secuencia, f: number): Concepto => {
  const sq = sec.find((x) => f >= x.desde && f <= x.hasta) ?? (f < 0 ? sec[0] : sec[sec.length - 1]);
  return porNombre(sq.dibujo);
};
export function dibujoFuerte(f: number): Concepto { return dibujoDe(SECUENCIA, f); }
export function dibujoCaza(f: number): Concepto { return dibujoDe(SECUENCIA_CAZA, f); }
/* Dónde está la mano libre en el fotograma f del arpón de caza (de ella sale la cadena), relativa a los pies */
export function manoCaza(f: number): V {
  const c = dibujoCaza(f), m = c.mano ?? MANO_FUERTE[c.nombre] ?? [14, -43];
  return [m[0] + (c.dx ?? 0), m[1]];
}
/* El cuerpo (al lienzo que luego se contornea), la estela por detrás y los efectos por encima, sin contorno */
function pintarCuerpo(g: CanvasRenderingContext2D, c: Concepto, paleta: number): void {
  usarPaleta(paleta);
  marcas.hoja = undefined;
  g.save(); g.translate(c.dx ?? 0, 0); c.cuerpo(g); g.restore();
  // dónde quedó el filo en este dibujo, en coordenadas de la pose (para los efectos de golpe, arte/torvrena-efectos.ts)
  if (marcas.hoja && !hojas.has(c.nombre)) hojas.set(c.nombre, [marcas.hoja[0] - OX + (c.dx ?? 0), marcas.hoja[1] - OY]);
}
const hojas = new Map<string, V>();
/* Los efectos del fuerte y del arpón de caza (28-dic-2026): la historia de lo que golpea sale de la propia secuencia,
   que dibuja siempre lo mismo en cada fotograma. En el fuerte, del Tirón al Seguimiento, la estela genérica del dibujo
   se sustituye por la suya (recortada a la caja) */
function puntosSecuencia(id: "fuerte" | "esp_neutral_cadena", f: number): PuntosT {
  const c = id === "fuerte" ? dibujoFuerte(f) : dibujoCaza(f);
  // en coordenadas del luchador (las de las cajas): con el desplazamiento del dibujo
  const m = c.mano ?? MANO_FUERTE[c.nombre] ?? [14, -43];
  return { filo: hojas.get(c.nombre) ?? null, manoL: [m[0] + (c.dx ?? 0), m[1]] };
}
function efectosSecuencia(id: "fuerte" | "esp_neutral_cadena", f: number) {
  const golpe = TORVRENA.golpes[id];
  if (!golpe) return {};
  const hist = [];
  for (let t = Math.max(0, f - 8); t <= f; t++) hist.push({ t, P: puntosSecuencia(id, t) });
  return efectosDeSecuencia(id, golpe, f, hist);
}
function capaConEfectos(g: CanvasRenderingContext2D, c: Concepto, capa: "fondo" | "efectos", paleta: number, id: "fuerte" | "esp_neutral_cadena", f: number): void {
  const e = efectosSecuencia(id, f);
  const sustituye = capa === "fondo" && id === "fuerte" && f >= 13 && f <= 24;
  if (!sustituye) pintarCapa(g, c, capa, paleta);
  const extra = capa === "fondo" ? e.fondo : e.delante;
  if (extra) { usarPaleta(paleta); extra(g); }
}
function pintarCapa(g: CanvasRenderingContext2D, c: Concepto, capa: "fondo" | "efectos", paleta: number): void {
  usarPaleta(paleta);
  const f = c[capa];
  if (!f) return;
  g.save(); g.translate(c.dx ?? 0, 0); f(g); g.restore();
}
export const fuerteCuerpo = (g: CanvasRenderingContext2D, f: number, paleta: number) => pintarCuerpo(g, dibujoFuerte(f), paleta);
export const fuerteDetras = (g: CanvasRenderingContext2D, f: number, paleta: number) => capaConEfectos(g, dibujoFuerte(f), "fondo", paleta, "fuerte", f);
export const fuerteEncima = (g: CanvasRenderingContext2D, f: number, paleta: number) => capaConEfectos(g, dibujoFuerte(f), "efectos", paleta, "fuerte", f);
export const cazaCuerpo = (g: CanvasRenderingContext2D, f: number, paleta: number) => pintarCuerpo(g, dibujoCaza(f), paleta);
export const cazaDetras = (g: CanvasRenderingContext2D, f: number, paleta: number) => capaConEfectos(g, dibujoCaza(f), "fondo", paleta, "esp_neutral_cadena", f);
export const cazaEncima = (g: CanvasRenderingContext2D, f: number, paleta: number) => capaConEfectos(g, dibujoCaza(f), "efectos", paleta, "esp_neutral_cadena", f);

/* ---------- Reposo (2-dic-2026, docs/brawl/torvrena-animacion.md, etapa 2) ----------
   La guardia del fuerte, viva: respira con el pecho y los hombros (la hachuela sube y baja con el hombro que la
   lleva), la cadera y los pies quietos, plantada; la cola se mece despacio, las coletas caen con la respiración y de
   vez en cuando le da una calada al puro y suelta el humo. Los arpones de la espalda se dibujarán a la vez en todos los
   dibujos nuevos (etapa de especiales), para que no aparezcan y desaparezcan entre un dibujo y otro.
   Respiración por escalones de un píxel, como dibujos sostenidos: así nada tiembla. t: ticks en reposo. */
const RESPIRA = 100;
function aliento(t: number): number {
  const p = t % RESPIRA;
  return p < 35 ? 0 : p < 47 ? 1 : p < 78 ? 2 : p < 90 ? 1 : 0;
}
const CALADA = 360;   // cada cuánto fuma: calada (brasa encendida) y luego la bocanada
export function dibujoReposo(t: number, humoAlEntrar: boolean): Concepto {
  const b = aliento(t), bw = b >> 1;
  const up = (x: number, y: number, d: number): V => q(x, y - d);
  const cola = [0, 1, 2, 1][Math.floor(t / 45) % 4];
  const pc = t % CALADA;
  const calada = pc >= 210 && pc < 250;
  const bocanada = pc >= 250 && pc < 300 ? (pc - 250) / 50 : humoAlEntrar && t < 40 ? 0.12 + (t / 40) * 0.88 : -1;
  return {
    nombre: "Reposo",
    texto: "La guardia respirando: pesada y plantada, la hachuela al hombro y la mano en la cadera.",
    cuerpo: (g) => {
      const C = q(-1, -24), W = up(-1, -33, bw), N = up(-2, -45, b);
      hachuelaEnMano(g, up(-13, -43, b), (-120 * Math.PI) / 180, 15);
      brazo(g, up(8, -43, b), up(14, -35, bw), up(8, -29, bw), false, "puno");
      coleta(g, up(-8, -58, b), 105 + b, -3, 16); coleta(g, up(-5, -56, b), 96 + b, -3, 15);
      colaGata(g, q(-6, -22), 148 + cola * 3, 6, 15 - cola);
      pierna(g, q(3, -24), q(6, -12), q(8, -3), q(14, -1), false);
      pierna(g, q(-5, -24), q(-7, -12), q(-8, -3), q(-2, -1), true);
      falda(g, "tres", W, C, [{ cad: q(3, -24), rod: q(6, -12) }, { cad: q(-5, -24), rod: q(-7, -12) }], { vuelo: [1, 0] });
      torso(g, "tres", N, W, C);
      brazo(g, up(-11, -42, b), up(-15, -32, bw), up(-13, -43, b), true, "agarre", (-120 * Math.PI) / 180);
      cabeza(g, up(-3, -48, b), calada ? -0.16 : -0.1, "tres", { ojos: "entornados", brasa: calada }, N);
    },
    efectos: bocanada >= 0 ? (g) => humoQueSube(g, up(8, -50, b), bocanada) : undefined,
  };
}
/* La bocanada sube, se abre y se deshace (k de 0 a 1) */
export function humoQueSube(g: CanvasRenderingContext2D, p: V, k: number): void {
  g.save();
  g.globalAlpha = Math.max(0, 1 - k * k);
  bocanada(g, [p[0] + k * 5, p[1] - k * 12]);
  g.restore();
}

/* ---------- Desplazamiento (etapa 3 de docs/brawl/torvrena-animacion.md) ----------
   Andar, correr, frenar y girar. La hachuela va siempre al hombro, como en el reposo y la guardia: es pesada y la
   lleva apoyada, rebotando con cada paso y con retraso (va detrás del hombro que la sube). Los pies apoyados no
   patinan: el ciclo va atado a la distancia recorrida y el pie apoyado retrocede justo lo que avanza el cuerpo. */

/* Pierna con la rodilla resuelta: dos huesos (muslo y pierna) del largo de los de la guardia, rodilla hacia delante */
export function piernaIK(g: CanvasRenderingContext2D, cad: V, tob: V, punta: V, cerca: boolean, adelante = 1): V {
  const L1 = 12.4, L2 = 9.2;
  const d0 = res(tob, cad), d = Math.min(Math.hypot(d0[0], d0[1]), L1 + L2 - 0.2), u = uni(d0);
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  let n: V = [-u[1], u[0]];
  if (n[0] * adelante < 0) n = [-n[0], -n[1]];
  const rod = sum(sum(cad, por(u, a)), por(n, h));
  pierna(g, cad, rod, sum(cad, por(u, d)), punta, cerca);
  return rod;
}
/* Pie en un ciclo de paso: apoyado una parte del ciclo (retrocede a la velocidad del cuerpo) y en el aire el resto */
export function pieCiclo(fase: number, apoyo: number, ciclo: number, alza: number): V {
  const s = fase - Math.floor(fase), A = (apoyo * ciclo) / 2;
  if (s < apoyo) return [A - (s / apoyo) * 2 * A, 0];
  const k = (s - apoyo) / (1 - apoyo), e = k * k * (3 - 2 * k);
  return [-A + e * 2 * A, -Math.sin(k * Math.PI) * alza];
}
/* Andar: el ciclo de 52 px se veía apurado para lo que avanza (usuario, 10-dic-2026); con 64 px la zancada es más larga
   y cada paso dura más (el pie apoyado sigue sin patinar: la zancada sale del ciclo) */
export const CICLO_ANDAR = 64, CICLO_CORRER = 72;
/* La falda solo sabe apoyarse en dos muslos separados y en el orden de la guardia: al dar el paso se le pasan unos
   muslos normalizados (las piernas de verdad se dibujan donde están; bajo la falda no se ven) */
export function muslosFalda(a: Muslo, b: Muslo): [Muslo, Muslo] {
  // muslo de largo fijo y como mucho 40° fuera de la vertical: así el bajo nunca sube por encima de la rodilla
  const norm = (m: Muslo): Muslo => {
    let d = uni(res(m.rod, m.cad));
    if (d[1] < 0.77) d = uni([Math.sign(d[0]) * 0.64, 0.77]);
    return { cad: m.cad, rod: sum(m.cad, por(d, 14)) };
  };
  // a: el muslo lejano, b: el cercano. Como en la guardia, el lejano queda siempre a la derecha del cercano y a 7 px:
  // si las piernas se cruzan, la falda no se entera (debajo de ella no se ven)
  let [x, y] = [norm(a), norm(b)];
  if (x.rod[0] - y.rod[0] < 7) {
    const m = (x.rod[0] + y.rod[0]) / 2;
    x = { cad: x.cad, rod: [m + 3.5, x.rod[1]] }; y = { cad: y.cad, rod: [m - 3.5, y.rod[1]] };
  }
  return [x, y];
}
/* Pie de carrera: apoyado una parte del ciclo; al despegar, el talón sube hacia atrás y luego la rodilla lo lleva
   alto hacia delante para la siguiente pisada */
export function pieCarrera(fase: number, apoyo: number, ciclo: number): V {
  const s = fase - Math.floor(fase), A = (apoyo * ciclo) / 2;
  if (s < apoyo) return [A - (s / apoyo) * 2 * A, 0];
  const k = (s - apoyo) / (1 - apoyo), e = k * k * (3 - 2 * k);
  const talon = Math.sin(Math.min(1, k / 0.55) * Math.PI);          // patada atrás al principio del vuelo
  return [-A + e * 2 * A - talon * 6, -Math.sin(k * Math.PI) * 8 - talon * 5];
}
export const escalon = (v: number) => Math.round(v);

export function dibujoAndar(fase: number): Concepto {
  const pc = pieCiclo(fase, 0.5, CICLO_ANDAR, 4), pl = pieCiclo(fase + 0.5, 0.5, CICLO_ANDAR, 4);
  const cruce = Math.abs(Math.sin(fase * Math.PI * 2));            // 1 cuando las piernas se cruzan (más alta)
  // pesada: al apoyar el pie se hunde un píxel por debajo de la guardia y sube al cruzar las piernas
  const bob = cruce > 0.7 ? 2 : cruce > 0.32 ? 1 : cruce > 0.12 ? 0 : -1;
  const tarde = Math.sin((fase * 2 - 0.15) * Math.PI * 2);         // el rebote de la hachuela, con retraso
  const brazoL = (-pl[0] / ((0.5 * CICLO_ANDAR) / 2)) * 1.15;      // el brazo libre va al revés que su pierna
  return {
    nombre: "Andar",
    texto: "Anda pesada y segura, la hachuela al hombro rebotando con cada paso y la mano libre balanceándose.",
    cuerpo: (g) => {
      // la cadera se va hacia el pie que apoya y los hombros al revés: el peso pasa de una pierna a la otra
      const vaiven = escalon(Math.sin(fase * Math.PI * 2) * 1.2);
      const C = q(vaiven, -23 - bob), W = q(1, -32 - bob), N = q(1 - vaiven, -44 - bob);
      const hom = q(10 - vaiven, -43 - bob), m = q(10 + escalon(brazoL * 8), -29 - bob + escalon(Math.abs(brazoL) * 3));
      brazo(g, hom, q(13 + escalon(brazoL * 4), -35 - bob), m, false, "puno");
      coleta(g, q(-6, -57 - bob), 102 + escalon(tarde * 4), -3, 16); coleta(g, q(-3, -55 - bob), 94 + escalon(tarde * 4), -3, 15);
      colaGata(g, q(-5, -21 - bob), 150 + escalon(Math.sin(fase * Math.PI * 2) * 8), 6, 15);
      const cadL = q(4, -23 - bob), cadC = q(-4, -23 - bob);
      const tobL = q(3 + pl[0], -3 + pl[1]), tobC = q(-3 + pc[0], -3 + pc[1]);
      const rodL = piernaIK(g, cadL, tobL, sum(tobL, [6, pl[1] < -1 ? 1 : 2]), false);
      const rodC = piernaIK(g, cadC, tobC, sum(tobC, [6, pc[1] < -1 ? 1 : 2]), true);
      falda(g, "tres", W, C, muslosFalda({ cad: cadL, rod: rodL }, { cad: cadC, rod: rodC }), { vuelo: [-2, 0] });
      torso(g, "tres", N, W, C);
      // la hachuela pesa: rebota con el paso, con retraso respecto al hombro
      const ang = ((-120 + escalon(tarde * 5)) * Math.PI) / 180;
      hachuelaEnMano(g, q(-11, -42 - bob), ang, 15);
      brazo(g, q(-9, -41 - bob), q(-14, -31 - bob), q(-11, -42 - bob), true, "agarre", ang);
      cabeza(g, q(-2, -47 - bob), -0.05, "tres", { ojos: "entornados" }, N);
    },
  };
}

export function dibujoCorrer(fase: number): Concepto {
  const ap = 0.3;   // apoyo corto: la zancada que la pierna alcanza sin que el pie se despegue del suelo
  const pc = pieCarrera(fase, ap, CICLO_CORRER), pl = pieCarrera(fase + 0.5, ap, CICLO_CORRER);
  // más baja a media pisada, más alta en el vuelo entre pisadas
  const s2 = (fase * 2) % 1;
  // pesada: al recibir el peso en la pisada se hunde dos píxeles, empuja y vuela uno por encima
  const bob = s2 < ap ? (s2 < ap * 0.2 || s2 >= ap * 0.8 ? -1 : -2) : s2 < ap + (1 - ap) * 0.6 ? 1 : 0;
  const lean = bob === -2 ? 1 : 0;   // en lo más hondo de la pisada el pecho se vuelca un poco más
  const A = (ap * CICLO_CORRER) / 2;
  const brazoL = -pl[0] / A, tarde = Math.sin((fase * 2 - 0.2) * Math.PI * 2);
  return {
    nombre: "Correr",
    texto: "Corre volcada hacia delante, de perfil, con zancadas largas y pesadas; la hachuela al hombro se inclina hacia atrás y rebota, y el brazo libre bombea fuerte para compensar.",
    cuerpo: (g) => {
      const y = -22 - bob;
      // volcada hacia delante: el pecho por delante de la cadera, empujando
      const C = q(2, y), W = q(8, y - 8), N = q(16 + lean, y - 18);
      // brazo izquierdo (lejano) bombeando, por detrás del cuerpo
      const homL = q(13 + lean, y - 17);
      brazo(g, homL, q(12 + escalon(brazoL * 7), y - 9), q(18 + escalon(brazoL * 13), y - 13 + escalon(Math.abs(brazoL) * 3)), false, "puno");
      coleta(g, q(9, y - 30), 172 + escalon(tarde * 4), -2, 18); coleta(g, q(11, y - 28), 165 + escalon(tarde * 4), -2, 17);
      colaGata(g, q(-3, y + 1), 182 + escalon(tarde * 5), -2, 8);
      const cad = q(4, y);
      const tobL = q(5 + pl[0], -3 + pl[1]), tobC = q(3 + pc[0], -3 + pc[1]);
      // pie en el aire: la punta cuelga; apoyado: plano
      piernaIK(g, cad, tobL, sum(tobL, pl[1] < -1 ? [4, 4] : [6, 2]), false);
      piernaIK(g, sum(cad, [-2, 0]), tobC, sum(tobC, pc[1] < -1 ? [4, 4] : [6, 2]), true);
      // de perfil la falda se apoya en un muslo delante y otro detrás que se mecen con la zancada (como en el
      // impacto del fuerte); las piernas de verdad marcan el paso por debajo
      const meceF = escalon(Math.sin(fase * Math.PI * 4) * 2);
      falda(g, "perfil", W, C, [{ cad, rod: sum(cad, [8 + meceF, 11]) }, { cad: sum(cad, [-2, 0]), rod: sum(cad, [-9 - meceF, 10]) }], { vuelo: [-5, -1] });
      torso(g, "perfil", N, W, C);
      cabeza(g, q(20 + lean, y - 21), 0.32, "perfil", { ojos: "atentos" }, N);
      // la hachuela al hombro, inclinada hacia atrás por la carrera y rebotando con retraso
      const ang = ((-140 + escalon(tarde * 7)) * Math.PI) / 180;
      hachuelaEnMano(g, q(9 + lean, y - 18), ang, 15);
      brazo(g, q(12 + lean, y - 16), q(5, y - 8), q(9 + lean, y - 18), true, "agarre", ang);
    },
    efectos: (g) => {
      if (pc[1] === 0 && Math.abs(pc[0]) > A - 3) polvo(g, q(3 + pc[0], 0), -1, 2);
      if (pl[1] === 0 && Math.abs(pl[0]) > A - 3) polvo(g, q(5 + pl[0], 0), -1, 2);
    },
  };
}

/* Frenazo: al soltar la carrera desliza unos fotogramas. Se echa atrás clavando el pie de delante y la hachuela, con la
   inercia, se le levanta del hombro y la aguanta en alto antes de devolverla a su sitio. k: 1 recién soltado, 0 parada. */
export function dibujoFrenar(k: number): Concepto {
  const n = k > 0.66 ? 2 : k > 0.33 ? 1 : 0;
  return {
    nombre: "Frenar",
    texto: "Clava el pie de delante y se echa atrás para parar todo el peso; la hachuela se le adelanta sobre el hombro por la inercia y levanta polvo con los pies.",
    cuerpo: (g) => {
      const C = q(-1 - n, -21 - (2 - n)), W = q(-3 - n, -30 - (2 - n)), N = q(-4 - n * 2, -42 - (2 - n));
      brazo(g, sum(N, [10, 2]), sum(N, [16, 8]), sum(N, [20, 6 - n]), false, "abierta");
      coleta(g, sum(N, [-5, -13]), 60 + n * 10, -3, 16); coleta(g, sum(N, [-2, -11]), 52 + n * 10, -3, 15);
      colaGata(g, sum(C, [-5, 2]), 130 - n * 8, 7, 14);
      const cadD = sum(C, [4, 0]), cadT = sum(C, [-4, 0]);
      const tobD = q(12 + n * 3, -3), tobT = q(-8, -3);
      const rodD = piernaIK(g, cadD, tobD, sum(tobD, [6, 2]), false);
      const rodT = piernaIK(g, cadT, tobT, sum(tobT, [6, 2]), true);
      falda(g, "tres", W, C, [{ cad: cadD, rod: rodD }, { cad: cadT, rod: rodT }], { vuelo: [3 + n, -1] });
      torso(g, "tres", N, W, C);
      // la inercia le levanta la hachuela del hombro y el brazo la aguanta en alto, por encima de la cabeza (si solo se
      // inclinara sobre el hombro, la hoja quedaría escondida detrás de la cabeza); al parar, vuelve al hombro
      const [mx, my, codoX, codoY, gr] = [[-8, 2, -12, 13, -124], [-10, -3, -15, 7, -116], [-7, -14, -13, -4, -78]][n];
      const ang = (gr * Math.PI) / 180;
      hachuelaEnMano(g, sum(N, [mx, my]), ang, 15);
      brazo(g, sum(N, [-7, 3]), sum(N, [codoX, codoY]), sum(N, [mx, my]), true, "agarre", ang);
      cabeza(g, sum(N, [-1, -3]), -0.18 - n * 0.05, "tres", { ojos: "atentos", boca: n ? "dientes" : undefined }, N);
    },
    efectos: n > 0 ? (g) => { polvo(g, q(18 + n * 3, 0), 1, 3); polvo(g, q(-4, 0), 1, 2); } : undefined,
  };
}

/* Girar al correr hacia el otro lado (8 ticks; la dirección cambia al final): derrape echada atrás y, a media vuelta,
   de frente con la hachuela pasando por encima de la cabeza */
export function dibujoGirar(t: number): Concepto {
  const vuelta = t >= 4;
  return {
    nombre: vuelta ? "Girar: vuelta" : "Girar: derrape",
    texto: vuelta ? "A media vuelta, de frente a la cámara: el pie de atrás pivota y la hachuela pasa por encima de la cabeza." : "Derrapa echada atrás sobre el pie de delante para cortar la carrera; la hachuela se adelanta por la inercia.",
    cuerpo: vuelta ? (g) => {
      const C = q(0, -22), W = q(0, -31), N = q(0, -43);
      brazo(g, q(9, -42), q(15, -36), q(17, -30), false, "abierta");
      coleta(g, q(-5, -56), 70, -3, 16); coleta(g, q(5, -56), 110, 3, 16);
      colaGata(g, q(-3, -20), 160, 5, 14);
      const tobD = q(8, -3), tobT = q(-8, -3);
      const rodD = piernaIK(g, q(4, -22), tobD, q(13, -1), false), rodT = piernaIK(g, q(-4, -22), tobT, q(-13, -1), true, -1);
      falda(g, "frente", W, C, [{ cad: q(4, -22), rod: rodD }, { cad: q(-4, -22), rod: rodT }], { vuelo: [-2, 0] });
      torso(g, "frente", N, W, C);
      cabeza(g, q(0, -46), 0, "tres", { ojos: "atentos" }, N);
      const ang = (-95 * Math.PI) / 180;
      hachuelaEnMano(g, q(-3, -60), ang, 15);
      brazo(g, q(-9, -41), q(-11, -52), q(-3, -60), true, "agarre", ang);
    } : (g) => dibujoFrenar(1).cuerpo(g),
    efectos: (g) => { polvo(g, q(vuelta ? 8 : 21, 0), vuelta ? -1 : 1, 3); },
  };
}
