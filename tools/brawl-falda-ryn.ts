/* Brawl: comprobación de la falda de Ryn. Pinta cada pose (las del repertorio y fotogramas de andar y correr) en una
   cuadrícula de píxeles falsa y cuenta los píxeles de pierna que quedan a la vista por encima del bajo de la falda, es
   decir, la pierna que atraviesa la tela. Bajo el bajo (pantorrilla y zapato) es normal que se vea.
   Desde la raíz: node tools/brawl-falda-ryn.ts [--todas] */
import { POSES_RYN } from "../app/src/brawl/arte/ryn-repertorio.ts";
import { pintarPoseR, marcasR } from "../app/src/brawl/arte/ryn-orden.ts";
import type { PoseR } from "../app/src/brawl/arte/ryn-orden.ts";
import { DEPURA_FALDA } from "../app/src/brawl/arte/ryn-piezas.ts";

const W = 128, H = 112;
function pintar(p: PoseR): { fuera: [number, number][] } {
  const capa = new Array<string>(W * H).fill("");
  let estilo = "";
  const g = {
    set fillStyle(v: string) { estilo = v; }, get fillStyle() { return estilo; },
    fillRect(x: number, y: number, w: number, h: number) {
      for (let yy = Math.max(0, Math.round(y)); yy < Math.min(H, Math.round(y + h)); yy++)
        for (let xx = Math.max(0, Math.round(x)); xx < Math.min(W, Math.round(x + w)); xx++) capa[yy * W + xx] = DEPURA_FALDA.capa || "otro";
    },
    save() {}, restore() {}, translate() {}, scale() {}, beginPath() {}, fill() {}, stroke() {}, moveTo() {}, lineTo() {}, arc() {}, closePath() {},
    globalAlpha: 1, globalCompositeOperation: "source-over", lineWidth: 1, strokeStyle: "",
  } as unknown as CanvasRenderingContext2D;
  DEPURA_FALDA.bajo = [];
  pintarPoseR(g, p, marcasR());
  const bajo = DEPURA_FALDA.bajo;
  const yBajo = (x: number): number => {
    if (!bajo.length) return Infinity;
    let mejor = bajo[0], d = Infinity;
    for (const q of bajo) if (Math.abs(q[0] - x) < d) { d = Math.abs(q[0] - x); mejor = q; }
    return x < Math.min(...bajo.map((q) => q[0])) - 1 || x > Math.max(...bajo.map((q) => q[0])) + 1 ? -Infinity : mejor[1];
  };
  const fuera: [number, number][] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (capa[y * W + x] === "pierna" && y < yBajo(x) - 1) fuera.push([x, y]);
  return { fuera };
}
const poses: PoseR[] = Object.values(POSES_RYN).flat();
let malas = 0;
for (const p of poses) {
  const { fuera } = pintar(p);
  if (fuera.length) { malas++; console.log(`${String(fuera.length).padStart(3)}  ${p.nombre}` + (process.argv.includes("--donde") ? "  " + fuera.map(([x, y]) => `${x - 64},${y - 104}`).join(" ") : "")); }
}
console.log(`\n${malas} de ${poses.length} poses con pierna a la vista por encima del bajo`);
