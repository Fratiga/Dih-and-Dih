/* Brawl: herramientas de pixel art procedural, como las de Estocatta (js/estocatta-sprites.js).
   Todo se dibuja con píxeles enteros; el contorno oscuro se añade al final con contornear(). */

export const mezclar = (a: number, b: number, k: number): number => a + (b - a) * k;
export const suave = (k: number): number => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
export type V = [number, number];
export const mezclarV = (a: V, b: V, k: number): V => [mezclar(a[0], b[0], k), mezclar(a[1], b[1], k)];

export function rect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string): void {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/* Línea de grosor gr con píxeles enteros (Bresenham) */
export function linea(g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, c: string, gr = 1): void {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  const o = Math.floor((gr - 1) / 2);
  g.fillStyle = c;
  for (let i = 0; i < 800; i++) {
    g.fillRect(x0 - o, y0 - o, gr, gr);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

/* Polígono relleno por filas (sin suavizado) */
export function poligono(g: CanvasRenderingContext2D, pts: V[], c: string): void {
  let minY = Infinity, maxY = -Infinity;
  for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
  g.fillStyle = c;
  for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if ((a[1] <= y + 0.5 && b[1] > y + 0.5) || (b[1] <= y + 0.5 && a[1] > y + 0.5)) {
        xs.push(a[0] + ((y + 0.5 - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
    }
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const x0 = Math.round(xs[i]), x1 = Math.round(xs[i + 1]);
      if (x1 > x0) g.fillRect(x0, y, x1 - x0, 1);
    }
  }
}

export function disco(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, c: string): void {
  g.fillStyle = c;
  for (let y = -r; y <= r; y++) {
    const w = Math.round(Math.sqrt(r * r - y * y));
    g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1);
  }
}

/* Cinemática inversa de dos huesos: codo o rodilla entre la raíz y el objetivo */
export function ik(r: V, t: V, l1: number, l2: number, signo: number): V {
  const dx = t[0] - r[0], dy = t[1] - r[1];
  let d = Math.hypot(dx, dy);
  d = Math.max(0.01, Math.min(l1 + l2 - 0.01, d));
  const a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const th = Math.atan2(dy, dx) + signo * a;
  return [r[0] + Math.cos(th) * l1, r[1] + Math.sin(th) * l1];
}

/* Un objetivo de mano más lejos que el brazo se acerca hasta donde llega */
export function alcance(r: V, t: V, largo: number): V {
  const dx = t[0] - r[0], dy = t[1] - r[1], d = Math.hypot(dx, dy);
  if (d <= largo) return t;
  return [r[0] + (dx / d) * largo, r[1] + (dy / d) * largo];
}

/* Lienzos de trabajo para el contorno */
export interface Lienzos { a: HTMLCanvasElement; ga: CanvasRenderingContext2D; s: HTMLCanvasElement; gs: CanvasRenderingContext2D }
export function crearLienzos(w: number, h: number): Lienzos {
  const a = document.createElement("canvas"); a.width = w; a.height = h;
  const s = document.createElement("canvas"); s.width = w; s.height = h;
  return { a, ga: a.getContext("2d")!, s, gs: s.getContext("2d")! };
}

/* Copia el dibujo de l.a en destino con un contorno de 1 píxel de color c alrededor */
export function contornear(l: Lienzos, destino: CanvasRenderingContext2D, c: string): void {
  const { a, s, gs } = l;
  gs.clearRect(0, 0, s.width, s.height);
  gs.globalCompositeOperation = "source-over";
  gs.drawImage(a, 0, 0);
  gs.globalCompositeOperation = "source-in";
  gs.fillStyle = c;
  gs.fillRect(0, 0, s.width, s.height);
  gs.globalCompositeOperation = "source-over";
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) destino.drawImage(s, dx, dy);
  destino.drawImage(a, 0, 0);
}
