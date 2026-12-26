/* Arte de La Hueste de los Dados.
   - Las figuras salen del atlas que dibuja tools/hueste/generar.py con la herramienta de las figuras de La Fractura.
   - Los dados se dibujan aquí, en píxel, con tres tonos por material y el contorno casi negro de todo el proyecto.
   - Los fondos también son píxel dibujado en código, a 480 × 270, con planos de color y sin degradados. */
import type { DadoDef } from "./tipos.ts";

export const RAIZ = import.meta.env.DEV ? "/" : "../../";
export const ANCHO = 480;
export const ALTO = 270;

export const C = {
  contorno: "#140f14",
  noche: "#2a2838",
  noche2: "#1f1d2b",
  noche3: "#16141f",
  pergamino: "#dccba0",
  pergamino2: "#bba97c",
  pergamino3: "#8c7b55",
  tinta: "#2b2028",
  laton: "#c8a25c",
  laton2: "#96763e",
  brasa: "#e07a3a",
  brasa2: "#b04a2a",
  sangre: "#8e2f2f",
  hueso: "#e6dcc0",
  verde: "#8fb86a",
  cian: "#8fe8ff",
};

/* Material de cada dado: claro, medio, oscuro y el color de la marca de las caras */
export const MATERIAL: Record<string, [string, string, string, string]> = {
  juramento: ["#c4cad2", "#8a929e", "#565c68", "#8e2f2f"],
  caceria: ["#b88a58", "#866038", "#563c24", "#e6dcc0"],
  carne: ["#c47c72", "#984e4e", "#683236", "#f0d2b4"],
  sombra: ["#625a74", "#423c52", "#2a2636", "#96e66e"],
  eternidad: ["#ddd4bc", "#aaa08a", "#746c5c", "#3a3440"],
  arcano: ["#9ac4dc", "#6a94b8", "#445e84", "#f0f8ff"],
  dunas: ["#d2ae74", "#a48250", "#705634", "#5a2a24"],
  marea: ["#c8d8d8", "#94aeb4", "#62808a", "#8e4e6e"],
  osario: ["#9a927c", "#6e6858", "#48443a", "#96e66e"],
};

export const AFINIDAD_COLOR: Record<string, string> = {
  juramento: "#c8a25c", caceria: "#8fb86a", carne: "#c46a5c", sombra: "#9a86c8", eternidad: "#d8ccb0", arcano: "#7ec0e6",
};
export const AFINIDAD_NOMBRE: Record<string, string> = {
  juramento: "Juramento", caceria: "Cacería", carne: "Carne", sombra: "Sombra", eternidad: "Eternidad", arcano: "Arcano",
};

/* Dígitos de 3 × 5 para las caras */
const DIGITOS: Record<string, string[]> = {
  "0": ["111", "101", "101", "101", "111"], "1": ["010", "110", "010", "010", "111"], "2": ["111", "001", "111", "100", "111"],
  "3": ["111", "001", "011", "001", "111"], "4": ["101", "101", "111", "001", "001"], "5": ["111", "100", "111", "001", "111"],
  "6": ["111", "100", "111", "101", "111"], "7": ["111", "001", "010", "010", "010"], "8": ["111", "101", "111", "101", "111"],
  "9": ["111", "101", "111", "001", "111"],
};

function poligono(g: CanvasRenderingContext2D, pts: [number, number][], color: string): void {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts.slice(1)) g.lineTo(p[0], p[1]);
  g.closePath();
  g.fill();
}

/* Pasa un lienzo dibujado con antialias a píxel limpio: sin semitransparencias, y con el contorno de un píxel por fuera */
function limpiar(cv: HTMLCanvasElement): void {
  const g = cv.getContext("2d")!;
  const im = g.getImageData(0, 0, cv.width, cv.height);
  const d = im.data;
  for (let i = 0; i < d.length; i += 4) d[i + 3] = d[i + 3] > 110 ? 255 : 0;
  const w = cv.width, h = cv.height;
  const lleno = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] === 255;
  const borde: number[] = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (!lleno(x, y) && (lleno(x + 1, y) || lleno(x - 1, y) || lleno(x, y + 1) || lleno(x, y - 1))) borde.push(y * w + x);
  for (const p of borde) { d[p * 4] = 20; d[p * 4 + 1] = 15; d[p * 4 + 2] = 20; d[p * 4 + 3] = 255; }
  g.putImageData(im, 0, 0);
}

function numero(g: CanvasRenderingContext2D, n: number, cx: number, cy: number, color: string): void {
  const s = String(n);
  const w = s.length * 4 - 1;
  let x = Math.round(cx - w / 2);
  const y = Math.round(cy - 2);
  g.fillStyle = color;
  for (const ch of s) {
    DIGITOS[ch]?.forEach((fila, j) => [...fila].forEach((b, i) => { if (b === "1") g.fillRect(x + i, y + j, 1, 1); }));
    x += 4;
  }
}

/**
 * Un dado en píxel. caras: 4, 6, 8, 10 o 12. valor: el número que se ve (1..caras). giro: 0..3 (cuartos de vuelta, para rodar sin perder nitidez).
 * Devuelve un lienzo de 26 × 26 (el dado ocupa unos 22).
 */
export function dibujarDado(material: string, caras: number, valor: number, giro = 0, apagado = false): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  cv.width = 26; cv.height = 26;
  const g = cv.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  const [claro, medio, oscuro, marca] = apagado ? ["#4a4658", "#3a3648", "#2a2636", "#6a6478"] : MATERIAL[material] ?? MATERIAL.juramento;
  g.translate(13, 13);
  g.rotate((giro * Math.PI) / 2);
  g.translate(-13, -13);
  let cx = 13, cy = 13;
  if (caras === 6) {
    poligono(g, [[13, 2], [23, 7], [13, 12], [3, 7]], claro);
    poligono(g, [[3, 7], [13, 12], [13, 24], [3, 19]], medio);
    poligono(g, [[13, 12], [23, 7], [23, 19], [13, 24]], oscuro);
    cx = 18; cy = 15;
  } else if (caras === 8) {
    poligono(g, [[13, 2], [3, 13], [13, 13]], claro);
    poligono(g, [[13, 2], [23, 13], [13, 13]], medio);
    poligono(g, [[3, 13], [13, 24], [13, 13]], medio);
    poligono(g, [[23, 13], [13, 24], [13, 13]], oscuro);
    cx = 12; cy = 10;
  } else if (caras === 10 || caras === 12) {
    poligono(g, [[13, 2], [3, 11], [6, 18], [13, 15]], claro);
    poligono(g, [[13, 2], [23, 11], [20, 18], [13, 15]], medio);
    poligono(g, [[6, 18], [13, 24], [20, 18], [13, 15]], oscuro);
    cx = 13; cy = 11;
  } else {
    poligono(g, [[13, 3], [2, 22], [13, 18]], claro);
    poligono(g, [[13, 3], [24, 22], [13, 18]], oscuro);
    poligono(g, [[2, 22], [24, 22], [13, 18]], medio);
    cx = 11; cy = 15;
  }
  limpiar(cv);
  g.setTransform(1, 0, 0, 1, 0, 0);
  // las aristas, un tono por debajo del más oscuro
  if (caras === 6) {
    g.fillStyle = oscuro;
    for (let i = 0; i < 10; i++) g.fillRect(13, 12 + i, 1, 1);
  }
  // el número, siempre derecho
  const giros = [[0, 0], [0, 0], [0, 0], [0, 0]];
  void giros;
  numero(g, valor, cx, cy, marca);
  return cv;
}

/* --- Las figuras (atlas) --- */
export interface Atlas { img: HTMLImageElement; cajas: Record<string, [number, number, number, number]> }
export const atlas: { v: Atlas | null } = { v: null };

export async function cargarAtlas(): Promise<Atlas> {
  const [img, cajas] = await Promise.all([
    new Promise<HTMLImageElement>((res, no) => { const i = new Image(); i.onload = () => res(i); i.onerror = no; i.src = RAIZ + "assets/hueste/figuras.png?v=2"; }),
    fetch(RAIZ + "assets/hueste/figuras.json?v=2").then((r) => r.json()),
  ]);
  atlas.v = { img, cajas };
  return atlas.v;
}

/* --- El campamento (atlas con la composición: tools/hueste/campamento.py) --- */
export const campamento: { v: import("./escenas/Campamento.ts").DatosCampamento | null; img: HTMLImageElement | null } = { v: null, img: null };

export async function cargarCampamento(): Promise<void> {
  const [img, datos] = await Promise.all([
    new Promise<HTMLImageElement>((res, no) => { const i = new Image(); i.onload = () => res(i); i.onerror = no; i.src = RAIZ + "assets/hueste/campamento.png?v=2"; }),
    fetch(RAIZ + "assets/hueste/campamento.json?v=2").then((x) => x.json()),
  ]);
  campamento.img = img; campamento.v = datos;
}

/** Una figura en un lienzo a la escala pedida (para los paneles). volteada: mira a la izquierda. */
export function figura(u: string, escala = 2, volteada = false, apagada = false): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  const a = atlas.v;
  const caja = a?.cajas[u];
  if (!a || !caja) { cv.width = cv.height = 8; return cv; }
  const [x, y, w, h] = caja;
  cv.width = w * escala; cv.height = h * escala;
  const g = cv.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  if (volteada) { g.translate(cv.width, 0); g.scale(-1, 1); }
  g.drawImage(a.img, x, y, w, h, 0, 0, w * escala, h * escala);
  if (apagada) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = "source-atop";
    g.fillStyle = "#1f1d2b";
    g.fillRect(0, 0, cv.width, cv.height);
  }
  cv.className = "hu-fig";
  return cv;
}

export function dadoCanvas(d: DadoDef, valor: number, escala = 3, apagado = false, giro = 0): HTMLCanvasElement {
  const base = dibujarDado(d.id, d.caras, valor, giro, apagado);
  const cv = document.createElement("canvas");
  cv.width = 26 * escala; cv.height = 26 * escala;
  const g = cv.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  g.drawImage(base, 0, 0, cv.width, cv.height);
  cv.className = "hu-dado-cv";
  return cv;
}

/* --- Fondos en píxel (480 × 270) --- */
type Pintor = (g: CanvasRenderingContext2D) => void;

function azar(semilla: number): () => number {
  let s = semilla >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function franja(g: CanvasRenderingContext2D, y0: number, y1: number, color: string): void {
  g.fillStyle = color; g.fillRect(0, y0, ANCHO, y1 - y0);
}

function sierra(g: CanvasRenderingContext2D, base: number, alto: number, paso: number, color: string, semilla: number): void {
  const r = azar(semilla);
  g.fillStyle = color;
  g.beginPath(); g.moveTo(0, ALTO);
  let y = base - r() * alto;
  for (let x = 0; x <= ANCHO + paso; x += paso) {
    y = Math.max(base - alto, Math.min(base, y + (r() - 0.5) * alto * 0.9));
    g.lineTo(x, Math.round(y));
  }
  g.lineTo(ANCHO, ALTO); g.closePath(); g.fill();
}

function onda(g: CanvasRenderingContext2D, base: number, amp: number, largo: number, fase: number, color: string): void {
  g.fillStyle = color;
  g.beginPath(); g.moveTo(0, ALTO);
  for (let x = 0; x <= ANCHO; x += 2) g.lineTo(x, Math.round(base + Math.sin(x / largo + fase) * amp));
  g.lineTo(ANCHO, ALTO); g.closePath(); g.fill();
}

function estrellas(g: CanvasRenderingContext2D, n: number, hasta: number, semilla: number, color = "#d8d0e8"): void {
  const r = azar(semilla);
  for (let i = 0; i < n; i++) {
    g.fillStyle = r() < 0.2 ? "#fff6dc" : color;
    g.fillRect(Math.floor(r() * ANCHO), Math.floor(r() * hasta), 1, 1);
  }
}

export const FONDOS: Record<string, Pintor> = {
  campamento: (g) => {
    franja(g, 0, 60, "#1b1828"); franja(g, 60, 110, "#211e30"); franja(g, 110, 150, "#282438");
    estrellas(g, 90, 120, 7);
    for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) {   // luna creciente: un disco menos otro desplazado
      const dentro = x * x + y * y <= 49, tapa = (x - 4) * (x - 4) + (y + 1) * (y + 1) <= 42;
      if (dentro && !tapa) { g.fillStyle = x < -3 ? "#f2ead2" : "#d8ccb0"; g.fillRect(398 + x, 30 + y, 1, 1); }
    }
    sierra(g, 150, 44, 12, "#24202f", 3);
    sierra(g, 168, 30, 9, "#1d1a27", 11);
    franja(g, 168, 270, "#24202c");
    franja(g, 200, 270, "#2a2531");
    const r = azar(5);
    for (let i = 0; i < 160; i++) { g.fillStyle = r() < 0.5 ? "#302a38" : "#201c28"; g.fillRect(Math.floor(r() * ANCHO), 170 + Math.floor(r() * 100), 2, 1); }
  },
  mravec: (g) => {
    franja(g, 0, 50, "#c8a46a"); franja(g, 50, 90, "#d4b27a"); franja(g, 90, 170, "#ddbe88");
    for (let y = -13; y <= 13; y++) for (let x = -13; x <= 13; x++) if (x * x + y * y <= 169) { g.fillStyle = x * x + y * y <= 100 ? "#f6ead0" : "#ecd8a6"; g.fillRect(392 + x, 42 + y, 1, 1); }
    onda(g, 140, 8, 40, 0.2, "#b8925a");
    onda(g, 158, 10, 55, 1.4, "#a88250");
    onda(g, 176, 7, 33, 2.4, "#c09a62");
    franja(g, 190, 270, "#b48e58");
    const r = azar(9);
    for (let i = 0; i < 220; i++) { g.fillStyle = r() < 0.5 ? "#c4a06a" : "#9c7a4a"; g.fillRect(Math.floor(r() * ANCHO), 186 + Math.floor(r() * 84), 1, 1); }
    // costillar de una bestia medio enterrada en la duna del fondo
    for (let i = 0; i < 5; i++) {
      const x = 40 + i * 6, alto = 9 - Math.abs(i - 2) * 2;
      g.fillStyle = "#cfc2a2"; g.fillRect(x, 156 - alto, 2, alto); g.fillRect(x + 2, 156 - alto, 1, 1);
      g.fillStyle = "#9c8e70"; g.fillRect(x + 1, 156 - alto + 1, 1, alto - 1);
    }
  },
  genevia: (g) => {
    franja(g, 0, 60, "#8ea4a8"); franja(g, 60, 100, "#a2b6b6"); franja(g, 100, 140, "#b4c4c0");
    onda(g, 132, 2, 20, 0, "#4e7e86");
    onda(g, 142, 3, 26, 1, "#3e6c76");
    onda(g, 158, 3, 30, 2, "#355e68");
    for (let x = 0; x < ANCHO; x += 14) { g.fillStyle = "#c8dcdc"; g.fillRect(x + (x % 28 ? 4 : 0), 136 + (x % 3), 5, 1); }
    franja(g, 176, 270, "#a89470");
    onda(g, 176, 3, 22, 0.6, "#8e7c5c");
    const r = azar(13);
    for (let i = 0; i < 180; i++) { g.fillStyle = r() < 0.5 ? "#b8a47e" : "#86745a"; g.fillRect(Math.floor(r() * ANCHO), 182 + Math.floor(r() * 88), 1, 1); }
    // rocas
    g.fillStyle = "#4a4a50"; g.fillRect(20, 150, 30, 22); g.fillRect(28, 144, 16, 8); g.fillStyle = "#5e5e66"; g.fillRect(22, 150, 12, 6);
    g.fillStyle = "#4a4a50"; g.fillRect(430, 156, 36, 18); g.fillStyle = "#5e5e66"; g.fillRect(432, 156, 14, 5);
  },
  osses: (g) => {
    franja(g, 0, 270, "#1a1a1c");
    franja(g, 0, 40, "#141416");
    // pilares de hueso
    for (const [x, w] of [[30, 18], [110, 12], [360, 16], [440, 20]] as const) {
      g.fillStyle = "#3e3a32"; g.fillRect(x, 0, w, 190);
      g.fillStyle = "#4e493e"; g.fillRect(x, 0, 3, 190);
      for (let y = 10; y < 190; y += 18) { g.fillStyle = "#5c5648"; g.fillRect(x + 2, y, w - 4, 3); }
    }
    sierra(g, 182, 22, 10, "#222024", 21);
    franja(g, 186, 270, "#26262a");
    const r = azar(17);
    for (let i = 0; i < 26; i++) {
      const x = Math.floor(r() * ANCHO), y = 190 + Math.floor(r() * 78);
      g.fillStyle = "#8a8270"; g.fillRect(x, y, 4, 3); g.fillStyle = "#26262a"; g.fillRect(x + 1, y + 1, 1, 1); g.fillRect(x + 2, y + 1, 1, 1);
    }
    for (let i = 0; i < 40; i++) { g.fillStyle = "#3a5a2a"; g.fillRect(Math.floor(r() * ANCHO), Math.floor(r() * 180), 1, 1); }
  },
};

export function fondo(id: string): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  cv.width = ANCHO; cv.height = ALTO;
  const g = cv.getContext("2d")!;
  (FONDOS[id] ?? FONDOS.campamento)(g);
  return cv;
}
