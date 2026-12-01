/* Brawl, sistema de cuerpo: piezas de dibujo comunes a todas las pieles (miembros con volumen, colores). */
import { disco, linea, poligono } from "../arte/pixel.ts";
import type { V } from "./tipos.ts";

export function aclarar(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * k));
  return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
}

export const LUZ: V = [0.45, -0.9];   // la luz viene de arriba y de delante

/* Miembro con volumen: forma que se ensancha en el músculo (bulto, hacia el lado `lado`), con su sombra del
   lado contrario a la luz y un filo de luz; las puntas son redondas para que las articulaciones no se vean cortadas. */
export function miembro(g: CanvasRenderingContext2D, a: V, b: V, ra: number, rb: number, c: string, cs: string, cl: string | null, bulto = 0, lado = 1): void {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L, ny = dx / L;
  const r = (t: number, sgn: number) => ra + (rb - ra) * t + (sgn === lado ? bulto * Math.sin(Math.PI * Math.min(1, t * 1.15)) : 0);
  const pt = (t: number, sgn: number): V => [a[0] + dx * t + nx * r(t, sgn) * sgn, a[1] + dy * t + ny * r(t, sgn) * sgn];
  const ts = [0, 0.3, 0.6, 1];
  disco(g, a[0], a[1], Math.max(1, Math.round(ra - 0.4)), c);
  disco(g, b[0], b[1], Math.max(1, Math.round(rb - 0.4)), c);
  poligono(g, [...ts.map((t) => pt(t, 1)), ...[...ts].reverse().map((t) => pt(t, -1))], c);
  const sombraSgn = nx * LUZ[0] + ny * LUZ[1] > 0 ? -1 : 1;
  const medio = (t: number): V => [a[0] + dx * t + nx * r(t, sombraSgn) * sombraSgn * 0.25, a[1] + dy * t + ny * r(t, sombraSgn) * sombraSgn * 0.25];
  poligono(g, [...ts.map((t) => pt(t, sombraSgn)), ...[...ts].reverse().map(medio)], cs);
  if (cl) {
    const luzPt = (t: number): V => { const rr = Math.max(0, r(t, -sombraSgn) - 1.2); return [a[0] + dx * t - nx * rr * sombraSgn, a[1] + dy * t - ny * rr * sombraSgn]; };
    const p1 = luzPt(0.2), p2 = luzPt(0.75);
    linea(g, p1[0], p1[1], p2[0], p2[1], cl, 1);
  }
}
