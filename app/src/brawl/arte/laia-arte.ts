/* Brawl: el arte de Laia en el juego (arte/laia-repertorio.ts, arte/laia-estocada.ts, arte/laia-piezas.ts). Va en su
   propio módulo para tocar lo mínimo arte/indice.ts, que comparten todos los personajes. El dibujo de cada luchador se
   calcula una vez por fotograma y lo reutilizan las capas de detrás y de encima. */
import type { Golpe, Luchador } from "../sim/tipos.ts";
import type { Concepto } from "./torvrena-fuerte.ts";
import { CONTORNO, q } from "./torvrena-fuerte.ts";
import { contornear, crearLienzos } from "./pixel.ts";
import { anotarEstadoL, conInercia, conceptoDeFotogramaL, dibujoAtrapadoL, dibujoCambioL, dibujoDerrotaL, dibujoEntradaL, dibujoLaia, dibujoVictoriaL } from "./laia-repertorio.ts";
import { ARTE } from "./indice.ts";
import { marcoComun } from "./marco-comun.ts";
import type { Marco } from "./marco-comun.ts";
import type { ArtePersonaje } from "./indice.ts";
import { FORMAS_LAIA } from "../datos/personajes/laia.ts";
import type { DibujoL } from "./laia-repertorio.ts";
import { cabezaLaia, cuelloPiel, melenaLaia } from "./laia-piezas.ts";

const ANCHO = 128;
function enEspejo(c: Concepto): Concepto {
  const espejar = (f?: (g: CanvasRenderingContext2D) => void) => f && ((g: CanvasRenderingContext2D) => { g.save(); g.translate(ANCHO, 0); g.scale(-1, 1); f(g); g.restore(); });
  return { ...c, cuerpo: espejar(c.cuerpo)!, fondo: espejar(c.fondo), efectos: espejar(c.efectos) };
}

/* El momento de la partida (entrada en la cuenta atrás; victoria y derrota al terminar): lo reenvía arte/indice.ts */
let momento = { cuenta: 0, fin: -1, ganadores: [] as number[] };
export function usarMomentoLaia(m: { cuenta: number; fin: number; ganadores: number[] }): void { momento = m; }

/* Lo recorrido en el estado de andar o correr (los pies atados a la distancia: no patinan) */
const recorridos = new WeakMap<Luchador, { estado: string; x: number; d: number; tick: number }>();
function recorrido(l: Luchador, tick: number): number {
  const r = recorridos.get(l);
  if (!r || r.estado !== l.estado) { recorridos.set(l, { estado: l.estado, x: l.x, d: 0, tick }); return 0; }
  if (r.tick !== tick) { r.d += Math.abs(l.x - r.x) / 100; r.x = l.x; r.tick = tick; }
  return r.d;
}

/* La caché es por fotograma de simulación y por momento: en la entrada, la victoria y la derrota la simulación está
   parada (el tick no avanza) y sin la clave del momento se repetía la guardia guardada (26-dic-2026). */
const dibujos = new WeakMap<Luchador, { c: Concepto; giro: number; tick: number; m: string }>();
function dibujoDe(l: Luchador, golpe: Golpe | null, tick: number): { c: Concepto; giro: number } | null {
  const ya = dibujos.get(l);
  const m = `${momento.cuenta}/${momento.fin}`;
  if (ya && ya.tick === tick && ya.m === m) return ya;
  let d: DibujoL | null = null;
  const enMomento = momento.cuenta > 0 || (momento.fin >= 0 && l.estado !== "ko" && l.estado !== "fuera");
  if (momento.cuenta > 0) d = dibujoEntradaL(150 - momento.cuenta);
  else if (enMomento) d = momento.ganadores.includes(l.idx) ? dibujoVictoriaL(momento.fin) : dibujoDerrotaL(momento.fin);
  if (!d) {
    const trampa = l.marcas.find((m) => m.tipo === "atrapado");
    const dist = recorrido(l, tick);
    if (trampa && (l.estado === "quieto" || l.estado === "caminar")) d = dibujoAtrapadoL(Math.max(0, 50 - trampa.t));
    else d = dibujoLaia(l, golpe, (ciclo) => 0.25 + dist / ciclo);
  }
  if (!d) return null;
  d = conInercia(l, d, tick);
  let c = conceptoDeFotogramaL(d.f);
  // su propio giro (la rueda, la voltereta): alrededor del centro del ovillo, no de media altura como el giro del sprite
  if (d.rueda) {
    const { ang } = d.rueda, [cx, cy] = q(d.rueda.c[0], d.rueda.c[1]);
    const gira = (f?: (g: CanvasRenderingContext2D) => void) => f && ((g: CanvasRenderingContext2D) => { g.save(); g.translate(cx, cy); g.rotate(ang); g.translate(-cx, -cy); f(g); g.restore(); });
    c = { ...c, cuerpo: gira(c.cuerpo)!, fondo: gira(c.fondo), efectos: gira(c.efectos) };
  }
  const r = { c: d.espejo ? enEspejo(c) : c, giro: d.giro ?? 0, tick, m };
  dibujos.set(l, r);
  return r;
}
let tickActual = 0;

/* ---------- Forma ajena y burla: Laia con el aspecto de otro ----------
   Con Forma ajena (sim/kit-laia.ts) se dibuja con el arte del rival copiado, todo el tiempo salvo en sus propios trucos
   (los especiales y la definitiva, que lo delatan). La burla imita la del rival más cercano con su aspecto: la cara se
   le rompe al empezar y al acabar. El rival se dibuja con un luchador de mentira, siempre el mismo objeto por cada
   Laia (los artes guardan cosas por luchador), con los recursos iniciales de ese personaje. */
const BURLA_CAMBIO = 8;          // ticks de la cara que se rompe, al principio y al final de la burla
const disfraces = new WeakMap<Luchador, Luchador>();
function disfraz(l: Luchador, k: number, golpe: string | null, golpeT: number): Luchador {
  const f = FORMAS_LAIA[k - 1];
  let x = disfraces.get(l);
  if (!x) { x = {} as Luchador; disfraces.set(l, x); }
  Object.assign(x, l);
  x.pj = f.id;
  x.recursos = { ...f.def.recursos };
  x.golpe = golpe as Luchador["golpe"];
  x.golpeT = golpeT;
  return x;
}
/* La transformación (26-dic-2026: «que no parezca alguien que se pone un disfraz, sino alguien cuyo cuerpo recuerda cómo
   ser otra persona»): primero se le borra la cara (su forma verdadera), luego el cuerpo pasa del suyo al del rival por
   filas, de la cabeza a los pies, mientras las proporciones se mezclan y la carne tiembla; al final se asienta. k va de 0
   (Laia) a 1 (el rival). Al tomar la forma (Forma ajena), al soltarla y al empezar y acabar la burla imitada. */
type Morph = { morph: number; arte: ArtePersonaje; x: Luchador };
type Ajeno = { arte: ArtePersonaje; x: Luchador; golpe: Golpe | null } | Morph | null;
const esMorph = (a: Ajeno | undefined): a is Morph => !!a && "morph" in a;
const MORPH_SOLTAR = 12;          // ticks de la vuelta a su aspecto al acabarse la Forma ajena
function morph(l: Luchador, k: number, forma: number): Morph | null {
  const f = FORMAS_LAIA[forma - 1];
  if (!f || !ARTE[f.id]) return null;
  const x = disfraz(l, forma, null, 0);
  x.estado = "quieto"; x.t = 0;
  return { morph: Math.max(0, Math.min(1, k)), arte: ARTE[f.id], x };
}
const finesForma = new WeakMap<Luchador, { forma: number; fin: number }>();
/* ¿Con qué aspecto se dibuja ahora? null: el suyo. Si es otro, el arte, el luchador de mentira y su golpe */
function ajeno(l: Luchador, tick: number): Ajeno {
  const R = l.recursos;
  const enAtaque = l.estado === "ataque" && !!l.golpe;
  // la burla, con el aspecto del rival que imita: se transforma al empezar y vuelve al acabar
  if (enAtaque && l.golpe === "burla" && R.burlaDe > 0) {
    const t = l.golpeT, total = 60;
    if (t < BURLA_CAMBIO) return morph(l, t / BURLA_CAMBIO, R.burlaDe);
    if (t >= total - BURLA_CAMBIO) return morph(l, (total - t) / BURLA_CAMBIO, R.burlaDe);
    const f = FORMAS_LAIA[R.burlaDe - 1], suya = f.def.golpes.burla;
    if (!suya || !ARTE[f.id]) return null;
    const tt = Math.floor(((t - BURLA_CAMBIO) * suya.total) / (total - 2 * BURLA_CAMBIO));
    return { arte: ARTE[f.id], x: disfraz(l, R.burlaDe, "burla", tt), golpe: suya };
  }
  // Forma ajena: le ha tocado la cara (tick 13 del agarre) y su cuerpo se va volviendo el del rival
  if (enAtaque && l.golpe === "agarre_especial" && R.forma > 0 && l.golpeT >= 13) return morph(l, (l.golpeT - 13) / 12, R.forma);
  // al acabarse la Forma ajena vuelve a su aspecto
  const ff = finesForma.get(l);
  if (!(R.forma > 0 && R.formaT > 0) && ff && ff.fin >= 0 && tick - ff.fin < MORPH_SOLTAR) return morph(l, 1 - (tick - ff.fin) / MORPH_SOLTAR, ff.forma);
  if (!(R.forma > 0 && R.formaT > 0)) return null;
  const f = FORMAS_LAIA[R.forma - 1];
  if (!ARTE[f.id]) return null;
  if (enAtaque) {
    const id = l.golpe as string;
    const copia = /^esp_k_f\d_(.+)$/.exec(id);
    // sus trucos (especiales, contraataque, definitiva) se ven con su propio aspecto
    if (!copia && (id.startsWith("esp_") || id === "definitiva" || id === "burla" || id === "agarre_especial")) return null;
    const suyo = copia ? copia[1] : id;
    return { arte: ARTE[f.id], x: disfraz(l, R.forma, suyo, l.golpeT), golpe: (f.def.golpes as Record<string, Golpe>)[suyo] ?? null };
  }
  return { arte: ARTE[f.id], x: disfraz(l, R.forma, l.golpe, l.golpeT), golpe: null };
}
const ajenos = new WeakMap<Luchador, { tick: number; a: Ajeno }>();
function ajenoDe(l: Luchador, tick: number): Ajeno {
  const ya = ajenos.get(l);
  if (ya && ya.tick === tick) return ya.a;
  // cuándo se le acabó la Forma ajena (para la vuelta a su aspecto)
  let ff = finesForma.get(l);
  if (!ff) { ff = { forma: 0, fin: -1 }; finesForma.set(l, ff); }
  if (l.recursos.forma > 0 && l.recursos.formaT > 0) { ff.forma = l.recursos.forma; ff.fin = -1; }
  else if (ff.forma > 0 && ff.fin < 0) ff.fin = tick;
  else if (ff.fin >= 0 && tick - ff.fin >= MORPH_SOLTAR) { ff.forma = 0; ff.fin = -1; }
  const a = ajeno(l, tick);
  ajenos.set(l, { tick, a });
  return a;
}
const cambioC = () => conceptoDeFotogramaL(dibujoCambioL().f);

/* Los ojos de cambiante, que lo delatan con la forma de otro. Torvrena y Hooey ya tienen los ojos casi negros, así que lo
   que cambia es la forma. Las rendijas entornadas de Torvrena se vuelven ojos negros enteros, más altos y sin brillo. Las
   espirales de Hooey se rellenan y quedan dos círculos negros macizos. A Cassius nunca se le ven los ojos (los tapa el
   sombrero, docs/brawl/cassius-animacion.md), así que con su forma no se le ven. Se hace sobre los píxeles ya pintados,
   buscando el color de los ojos de cada uno, para no tocar el arte de los demás. */
const OJOS_AJENOS: Record<string, { color: [number, number, number]; modo: "rendija" | "espiral" }> = {
  torvrena: { color: [0x14, 0x0c, 0x08], modo: "rendija" },   // OJO de arte/torvrena.ts
  hooey: { color: [0x16, 0x30, 0x1a], modo: "espiral" },      // HOO.ojo de arte/hooey-piezas.ts
};
/* Eledar, Darian y Ryn tienen ojos de verdad (blanco, iris, pupila): se vuelven negros enteros, solo en la cabeza (las
   filas de arriba de la figura) para no teñir otros sitios del mismo color */
const OJOS_COLORES: Record<string, string[]> = {
  eledar: ["#58609c", "#1c1238"],            // ELE.ojo y ojoS de arte/eledar-piezas.ts
  darian: ["#e6eef2", "#5aa8d8"],            // DAR.ojo e iris de arte/darian-piezas.ts
  ryn: ["#fbf5ea", "#e69a2e", "#4a2a10"],    // RYN.blanco, ojo y ojoS de arte/ryn-piezas.ts
};
function ojosDeColores(g: CanvasRenderingContext2D, colores: string[]): void {
  const W = g.canvas.width, H = g.canvas.height, img = g.getImageData(0, 0, W, H), d = img.data;
  const rgb = colores.map((c) => parseInt(c.slice(1), 16));
  let arriba = H;
  for (let i = 0; i < W * H && arriba === H; i++) if (d[i * 4 + 3] > 0) arriba = (i / W) | 0;
  const tope = Math.min(H, arriba + 26), ojo = new Uint8Array(W * H);
  for (let y = arriba; y < tope; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (d[i * 4 + 3] > 0 && rgb.includes((d[i * 4] << 16) | (d[i * 4 + 1] << 8) | d[i * 4 + 2])) ojo[i] = 1;
  }
  for (let y = arriba; y < tope; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x;
    // el brillo blanco pegado al iris también se apaga
    const brillo = d[i * 4] > 240 && d[i * 4 + 1] > 240 && d[i * 4 + 2] > 240 && (ojo[i - 1] || ojo[i + 1]);
    if (ojo[i] || brillo) { d[i * 4] = 0; d[i * 4 + 1] = 0; d[i * 4 + 2] = 0; d[i * 4 + 3] = 255; }
  }
  g.putImageData(img, 0, 0);
}
function ojosDeCambiante(g: CanvasRenderingContext2D, pj: string): void {
  if (OJOS_COLORES[pj]) { ojosDeColores(g, OJOS_COLORES[pj]); return; }
  const o = OJOS_AJENOS[pj];
  if (!o) return;
  const W = g.canvas.width, H = g.canvas.height, img = g.getImageData(0, 0, W, H), d = img.data;
  const ojo = new Uint8Array(W * H);
  let hay = false;
  for (let i = 0; i < W * H; i++) {
    if (d[i * 4 + 3] > 0 && d[i * 4] === o.color[0] && d[i * 4 + 1] === o.color[1] && d[i * 4 + 2] === o.color[2]) { ojo[i] = 1; hay = true; }
  }
  if (!hay) return;
  const negro = new Uint8Array(W * H);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x;
    if (ojo[i]) { negro[i] = 1; if (o.modo === "rendija" && d[(i - W) * 4 + 3] > 0) negro[i - W] = 1; continue; }
    if (d[i * 4 + 3] === 0) continue;
    if (o.modo === "rendija") {
      // el brillo blanco junto al ojo (cuando mira atento) también se apaga
      const blanco = d[i * 4] > 240 && d[i * 4 + 1] > 240 && d[i * 4 + 2] > 240;
      if (blanco && (ojo[i - 1] || ojo[i + 1])) negro[i] = 1;
    }
  }
  // las espirales: cada una se rellena como un círculo de su mismo tamaño (su caja sin las esquinas); las rayas largas
  // (el ceño al hacer fuerza) solo se oscurecen
  if (o.modo === "espiral") {
    const visto = new Uint8Array(W * H);
    for (let i0 = 0; i0 < W * H; i0++) {
      if (!ojo[i0] || visto[i0]) continue;
      const pila = [i0], grupo: number[] = [];
      visto[i0] = 1;
      while (pila.length) {
        const i = pila.pop()!; grupo.push(i);
        for (const dy of [-1, 0, 1]) for (const dx of [-1, 0, 1]) {
          const j = i + dy * W + dx;
          if (j >= 0 && j < W * H && ojo[j] && !visto[j]) { visto[j] = 1; pila.push(j); }
        }
      }
      const xs = grupo.map((i) => i % W), ys = grupo.map((i) => (i / W) | 0);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      if (x1 - x0 > 5 || y1 - y0 > 5 || x1 - x0 < 1 || y1 - y0 < 1) continue;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const esquina = (x === x0 || x === x1) && (y === y0 || y === y1);
        const j = y * W + x;
        if ((!esquina || x1 - x0 < 2 || y1 - y0 < 2) && d[j * 4 + 3] > 0) negro[j] = 1;
      }
    }
  }
  for (let i = 0; i < W * H; i++) if (negro[i]) { d[i * 4] = 0; d[i * 4 + 1] = 0; d[i * 4 + 2] = 0; d[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0);
}

/* La transformación pintada: su forma verdadera (la mano en la cara) y el rival en lienzos aparte; cada fila sale de uno
   u otro según por dónde va la mezcla (de la cabeza a los pies), estirada a una caja que pasa de la proporción del uno a
   la del otro, con un temblor de carne que es más fuerte a medio camino */
function caja(d: Uint8ClampedArray, W: number, H: number): [number, number, number, number] {
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? [W / 2, H - 1, W / 2, H - 1] : [x0, y0, x1, y1];
}
function pintarMorph(g: CanvasRenderingContext2D, m: Morph, tick: number, paleta: number): void {
  const M = elMarco(), W = M.ANCHO, H = M.ALTO;
  // los dos en el marco común, con los pies en el mismo sitio: él (su forma verdadera) y el rival, pintado en un lienzo de
  // su tamaño y colocado por los pies
  const A = lienzo("morphA", W, H), B = lienzo("morphB", W, H);
  A.save(); A.translate(M.OX - PROPIO.OX, M.OY - PROPIO.OY); cambioC().cuerpo(A); A.restore();
  const r = lienzo("morphR", m.arte.ANCHO, m.arte.ALTO);
  m.arte.dibujar(r, m.x, null, tick, paleta);
  B.drawImage(r.canvas, M.OX - m.arte.OX, M.OY - m.arte.OY);
  const a = A.getImageData(0, 0, W, H).data, b = B.getImageData(0, 0, W, H).data;
  const ca = caja(a, W, H), cb = caja(b, W, H);
  const k = m.morph, cl = (v: number) => Math.max(0, Math.min(1, v));
  const e = cl((k - 0.15) / 0.7), prop = e * e * (3 - 2 * e);          // las proporciones
  const barrido = cl((k - 0.1) / 0.8);                                   // por dónde va el cambio, de arriba abajo
  const cx = ca.map((v, i) => Math.round(v + (cb[i] - v) * prop)) as [number, number, number, number];
  const out = g.createImageData(W, H), o = out.data;
  const fuerza = Math.sin(Math.PI * e) * 2;
  for (let y = cx[1]; y <= cx[3]; y++) {
    const fy = (y - cx[1]) / Math.max(1, cx[3] - cx[1]);
    const deB = fy < barrido, src = deB ? b : a, cs = deB ? cb : ca;
    const sy = Math.round(cs[1] + fy * (cs[3] - cs[1]));
    const tiembla = Math.round(Math.sin(y * 0.8 + tick * 0.7) * fuerza);
    for (let x = cx[0]; x <= cx[2]; x++) {
      const fx = (x - cx[0]) / Math.max(1, cx[2] - cx[0]);
      const sx = Math.round(cs[0] + fx * (cs[2] - cs[0])) - tiembla;
      if (sx < 0 || sx >= W || sy < 0 || sy >= H) continue;
      const i = (sy * W + sx) * 4, j = (y * W + x) * 4;
      if (src[i + 3] === 0) continue;
      o[j] = src[i]; o[j + 1] = src[i + 1]; o[j + 2] = src[i + 2]; o[j + 3] = src[i + 3];
    }
  }
  g.putImageData(out, 0, 0);
}

/* El marco común (28-dic-2026, el usuario: «cuando Laia clona a Darian se descuadra un montón, se mete bajo el piso»):
   cada personaje dibuja en un lienzo de su tamaño, con los pies en su propio punto (Darian, con 28 px de margen alrededor
   para los rastros de la espada). El lienzo de Laia abarca el de todos los personajes del juego (ARTE), calculado la
   primera vez que se pide, así que uno nuevo entra solo; lo suyo se pinta desplazado a ese marco y cada forma ajena en
   un lienzo de su tamaño, colocado por los pies. */
const PROPIO: Marco = { ANCHO: 128, ALTO: 112, OX: 64, OY: 104 };
let marco: Marco | null = null;
const elMarco = (): Marco => (marco ??= marcoComun([PROPIO, ...Object.entries(ARTE).filter(([id]) => id !== "laia").map(([, a]) => a)]));
const lienzos = new Map<string, CanvasRenderingContext2D>();
function lienzo(clave: string, w: number, h: number): CanvasRenderingContext2D {
  let c = lienzos.get(clave);
  if (!c) { const cv = document.createElement("canvas"); c = cv.getContext("2d", { willReadFrequently: true })!; lienzos.set(clave, c); }
  if (c.canvas.width !== w || c.canvas.height !== h) { c.canvas.width = w; c.canvas.height = h; }
  c.clearRect(0, 0, w, h);
  c.imageSmoothingEnabled = false;
  return c;
}
/* lo suyo, desplazado al marco común */
function propio(g: CanvasRenderingContext2D, pintar: (g: CanvasRenderingContext2D) => void): void {
  const M = elMarco();
  g.save(); g.translate(M.OX - PROPIO.OX, M.OY - PROPIO.OY); pintar(g); g.restore();
}
/* lo de otro personaje: en un lienzo de su tamaño y colocado por los pies */
function ajenoEn(g: CanvasRenderingContext2D, arte: ArtePersonaje, pintar: (c: CanvasRenderingContext2D) => void): void {
  const M = elMarco(), c = lienzo("ajeno", arte.ANCHO, arte.ALTO);
  pintar(c);
  g.drawImage(c.canvas, M.OX - arte.OX, M.OY - arte.OY);
}

export const laiaArte = {
  get ANCHO(): number { return elMarco().ANCHO; },
  get ALTO(): number { return elMarco().ALTO; },
  get OX(): number { return elMarco().OX; },
  get OY(): number { return elMarco().OY; },
  dibujar(g: CanvasRenderingContext2D, l: Luchador, golpe: Golpe | null, tick: number, paleta = 0): void {
    tickActual = tick;
    anotarEstadoL(l);
    const a = ajenoDe(l, tick);
    if (esMorph(a)) { pintarMorph(g, a, tick, paleta); return; }
    if (a) {
      ajenoEn(g, a.arte, (c) => {
        a.arte.dibujar(c, a.x, a.golpe, tick, paleta);
        // con Forma ajena le delatan los ojos (en la burla no: es una imitación a la vista de todos)
        if (!(l.estado === "ataque" && l.golpe === "burla")) ojosDeCambiante(c, a.x.pj);
      });
      return;
    }
    const d = dibujoDe(l, golpe, tick);
    if (d) propio(g, d.c.cuerpo);
  },
  detras(g: CanvasRenderingContext2D, l: Luchador, golpe: Golpe | null, tick: number, paleta = 0): void {
    const a = ajenoDe(l, tick);
    if (esMorph(a)) return;
    if (a) { if (a.arte.detras) ajenoEn(g, a.arte, (c) => a.arte.detras!(c, a.x, a.golpe, tick, paleta)); return; }
    const f = dibujoDe(l, golpe, tick)?.c.fondo;
    if (f) propio(g, f);
  },
  encima(g: CanvasRenderingContext2D, l: Luchador, golpe: Golpe | null, tick: number, paleta = 0): void {
    const a = ajenoDe(l, tick);
    if (esMorph(a)) return;
    if (a) { if (a.arte.encima) ajenoEn(g, a.arte, (c) => a.arte.encima!(c, a.x, a.golpe, tick, paleta)); return; }
    const e = dibujoDe(l, golpe, tick)?.c.efectos;
    if (e) propio(g, e);
  },
  retrato(g: CanvasRenderingContext2D): void {
    const lz = crearLienzos(32, 32);
    melenaLaia(lz.ga, [16, 18], 0, 14);
    cuelloPiel(lz.ga, [16, 30], 0);
    cabezaLaia(lz.ga, [16, 19], 0.05, { ojo: "entorna" });
    contornear(lz, g, CONTORNO);
  },
  giro(l: Luchador, golpe: Golpe | null): number {
    const a = ajenoDe(l, tickActual);
    if (esMorph(a)) return 0;
    if (a) return a.arte.giro?.(a.x, a.golpe) ?? 0;
    return dibujoDe(l, golpe, tickActual)?.giro ?? 0;
  },
  mano(l: Luchador): [number, number] | null { const a = ajenoDe(l, tickActual); return a && !esMorph(a) ? a.arte.mano?.(a.x) ?? null : null; },
};

/* Para revisar (grabador y hoja de evaluación): el nombre del dibujo de Laia que se ve en este fotograma */
export const nombreDibujoLaia = (l: Luchador): string => {
  const a = ajenos.get(l)?.a;
  if (a && esMorph(a)) return `Forma ajena: cambia (${Math.round(a.morph * 100)} %)`;
  if (a) return `con la forma de ${a.x.pj}`;
  return dibujos.get(l)?.c.nombre ?? "";
};
