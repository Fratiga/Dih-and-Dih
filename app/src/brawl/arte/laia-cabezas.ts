/* Brawl: la cabeza de Laia a partir de los mapas de píxeles (arte/laia-cabezas-mapas.ts, generados con
   tools/brawl-cabezas-laia.py). El mapa se pinta en un lienzo propio con la expresión que toque y se gira con la cabeza,
   sin suavizado. Las inclinaciones pequeñas de la pose NO giran la cabeza (girar pixel art unos grados la deforma y se ve
   torcida): solo se gira a partir de GIRO_MIN, en caídas, derribos y saltos mortales. */
import type { V } from "./torvrena-fuerte.ts";
import type { CaraLaia } from "./laia-piezas.ts";
import { MAPAS_CABEZA_LAIA } from "./laia-cabezas-mapas.ts";
import type { VarianteCabezaL } from "./laia-cabezas-mapas.ts";

const COLOR: Record<string, string> = {
  h: "#ead08a", l: "#f8e9b8", s: "#c4a25e", d: "#9c7e44",
  p: "#f3e0d0", L: "#fff3e8", q: "#d9bba6", n: "#c49c8a",
  k: "#0d0b10", w: "#e8eef6", e: "#4a3230",
};
/* El punto del mapa que cae en el centro de la cabeza de la pose (cab) */
/* La forma verdadera de cambiante: pelo blanco, piel marfil, lila bajo los ojos */
const COLOR_VERDADERA: Record<string, string> = {
  ...COLOR, h: "#f2f1ee", l: "#ffffff", s: "#cdd2dc", d: "#a9afbd",
  p: "#f7f2e8", L: "#fffdf7", q: "#ddd5c8", n: "#b8a8ae", v: "#d8d0e4",
};
const ANCLAS: Record<VarianteCabezaL, V> = { recta: [8, 9], ref4: [8.5, 8.5], verdadera: [8, 9] };

let variante: VarianteCabezaL = "recta";
export function usarCabezaLaia(v: VarianteCabezaL): void { variante = v; }
export function cabezaActualLaia(): VarianteCabezaL { return variante; }

/* La expresión sobre el mapa: los ojos (negros, de cambiante) se cierran, se entornan o se abren del todo; la boca */
function conExpresion(mapa: string[], cara: CaraLaia): string[][] {
  const m = mapa.map((f) => [...f]);
  const ojo = cara.ojo ?? "abierto";
  // los ojos: columnas con k o w; la fila de arriba y la de abajo de cada columna
  const cols = new Map<number, number[]>();
  m.forEach((f, y) => f.forEach((c, x) => { if (c === "k" || c === "w") (cols.get(x) ?? cols.set(x, []).get(x)!).push(y); }));
  for (const [x, ys] of cols) {
    const arriba = Math.min(...ys), abajo = Math.max(...ys);
    if (ojo === "cerrado") { for (const y of ys) m[y][x] = "p"; m[abajo][x] = "k"; }
    else if (ojo === "entorna" && abajo > arriba) { m[arriba][x] = "q"; m[abajo][x] = "k"; }
    else if (ojo === "abierto_mucho" && abajo + 1 < m.length && m[abajo + 1][x] === "p") m[abajo + 1][x] = "k";
  }
  // la boca: la n más baja del mapa
  let by = -1, bx = -1;
  m.forEach((f, y) => f.forEach((c, x) => { if (c === "n" && y >= by) { by = y; bx = x; } }));
  const boca = cara.boca ?? "seria";
  if (by >= 0) {
    if (boca === "o") m[by][bx] = "k";
    else if (boca === "dientes") { m[by][bx] = "w"; if (m[by][bx - 1] === "p") m[by][bx - 1] = "n"; }
    else if (boca === "mueca" && m[by][bx - 1] === "p") m[by][bx - 1] = "n";
  }
  return m;
}

const GIRO_MIN = (35 * Math.PI) / 180;
let lienzo: CanvasRenderingContext2D | null = null;
export function cabezaPixelLaia(g: CanvasRenderingContext2D, cab: V, inc: number, cara: CaraLaia = {}): void {
  // en su forma verdadera los ojos negros se ven siempre abiertos (son lo que la define)
  const v = cara.verdadera ? "verdadera" : variante;
  const mapa = conExpresion(MAPAS_CABEZA_LAIA[v], cara.verdadera ? { ...cara, ojo: "abierto" } : cara);
  const colores = cara.verdadera ? COLOR_VERDADERA : COLOR;
  const H = mapa.length, W = mapa[0].length;
  if (!lienzo) { const c = document.createElement("canvas"); c.width = 24; c.height = 24; lienzo = c.getContext("2d")!; }
  const h = lienzo;
  h.clearRect(0, 0, 24, 24);
  mapa.forEach((f, y) => f.forEach((ch, x) => { const col = colores[ch]; if (col) { h.fillStyle = col; h.fillRect(x, y, 1, 1); } }));
  if (cara.sudor) { h.fillStyle = "#a8dcff"; h.fillRect(W - 4, 7, 1, 2); }
  g.save();
  g.imageSmoothingEnabled = false;
  g.translate(Math.round(cab[0]), Math.round(cab[1]));
  if (Math.abs(inc) >= GIRO_MIN) g.rotate(inc);
  if (cara.atras) g.scale(-1, 1);   // vuelta hacia atrás: el mapa reflejado sobre el centro de la cabeza
  const a = ANCLAS[v];
  g.drawImage(h.canvas, 0, 0, W, H, -a[0], -a[1], W, H);
  g.restore();
}
