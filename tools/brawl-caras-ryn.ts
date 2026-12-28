/* Brawl: hoja de las caras de Ryn. Pinta la cabeza con cada expresión en una cuadrícula falsa y la escribe en JSON para
   ampliarla (python tools/brawl-caras-ryn.py <json> <png>). Desde la raíz: node tools/brawl-caras-ryn.ts > caras.json */
import { cabezaRyn, usarPaletaR } from "../app/src/brawl/arte/ryn-piezas.ts";
import type { CaraRyn } from "../app/src/brawl/arte/ryn-piezas.ts";

const W = 34, H = 34;
const CARAS: [string, CaraRyn][] = [
  ["guardia (altanera)", { ojos: "entornados", boca: "seria" }],
  ["abiertos", { ojos: "abiertos", boca: "seria" }],
  ["ceño", { ojos: "abiertos", ceno: true, boca: "seria" }],
  ["grito", { ojos: "abiertos", ceno: true, boca: "orden" }],
  ["sonrisa", { ojos: "entornados", boca: "sonrisa" }],
  ["cerrados o", { ojos: "cerrados", boca: "o" }],
  ["dolor", { ojos: "apretados", boca: "mueca" }],
  ["sorpresa", { ojos: "sorpresa", boca: "o" }],
  ["esfuerzo", { ojos: "abiertos", ceno: true, boca: "dientes" }],
  ["concentrada", { ojos: "atentos", boca: "seria" }],
  ["fastidio", { ojos: "entornados", ceno: true, boca: "mueca" }],
];
usarPaletaR(0);
const salida = CARAS.map(([nombre, cara]) => {
  const px: Record<string, string> = {};
  let estilo = "";
  const g = {
    set fillStyle(v: string) { estilo = v; }, get fillStyle() { return estilo; },
    fillRect(x: number, y: number, w: number, h: number) {
      for (let yy = Math.round(y); yy < Math.round(y + h); yy++) for (let xx = Math.round(x); xx < Math.round(x + w); xx++) if (xx >= 0 && yy >= 0 && xx < W && yy < H) px[`${xx},${yy}`] = estilo;
    },
    save() {}, restore() {}, translate() {}, scale() {}, beginPath() {}, fill() {}, stroke() {}, moveTo() {}, lineTo() {}, arc() {}, closePath() {},
  } as unknown as CanvasRenderingContext2D;
  cabezaRyn(g, [17, 18], 0, cara, [0, 0]);
  return { nombre, px };
});
console.log(JSON.stringify({ W, H, caras: salida }));
