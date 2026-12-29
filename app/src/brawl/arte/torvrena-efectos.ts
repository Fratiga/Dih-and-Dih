/* Brawl: los efectos de ataque de Torvrena (28-dic-2026, el usuario: «dale efectos a Torvrena igual» que a Cassius:
   todos sus ataques, legibles y propios de ella, con la regla de Darian: la caja de golpe, un poco más grande que el
   efecto).
   - Los golpes con caja: el rastro de lo que golpea (el filo de la hachuela, el pomo, la mano, la bota, la cabeza o el
     cuerpo) en los últimos fotogramas, solo mientras la caja está activa y recortado a las cajas activas metidas 2 px:
     sigue el golpe y nunca es más grande que la zona que hace daño.
   - Los arpones (lanzar, tirar de la cadena, la escalada, el arpón de caza, la Cacería): eslabones que salen de la mano
     y un chasquido de metal. La trampa: el golpe del hierro contra el suelo. Los lanzamientos: el rastro de los brazos.
   Son de Torvrena, la cazadora grande de la hachuela de carnicero, los arpones con cadena y las trampas de mandíbula:
   hierro oscuro con el filo claro, chispas de metal, eslabones y grava del suelo. Nada de sangre (Darian), ni de plata
   (Ryn), ni de polvo de tebeo (Cassius). */
import type { CajaGolpe, Golpe, Luchador } from "../sim/tipos.ts";
import type { V } from "./torvrena-fuerte.ts";
import { q } from "./torvrena-fuerte.ts";
import { disco, linea, poligono, rect } from "./pixel.ts";

type Ef = (g: CanvasRenderingContext2D) => void;
export type PuntoT = "hombroD" | "filo" | "hoja" | "punta" | "pomo" | "manoD" | "manoL" | "botaD" | "botaL" | "cabeza" | "hombro" | "arpon";
export type PuntosT = Partial<Record<PuntoT, V | null>>;
type Tipo = "tajo" | "pomo" | "bota" | "cuerpo";

// la estela, de acero azulado frío (del gris de la hoja no se distinguía: se confundía con la hachuela)
const HIERRO = "#3e4450", HIERRO_M = "#5f86b0", ACERO = "#9fc4e8", FILO = "#ffffff";
const CHISPA = "#ffb347", CHISPA_L = "#ffe39a", GRAVA = "#8a8f99", GRAVA_O = "#5c616b", CADENA = "#9aa2ae", CADENA_O = "#4e5560";

/* Qué golpea en cada golpe (mirado en el dibujo; tools/brawl-cajas-torvrena.ts comprueba que su recorrido cae en la caja) */
/* (los nombres de las poses activas lo dicen: el ligero abajo es una patada y el aéreo abajo un pisotón, aunque los
   datos los cuenten como cortantes; las estocadas pinchan con la punta de la hachuela, no con el filo) */
const GOLPEA: Record<string, [Tipo, PuntoT | null]> = {
  fuerte: ["tajo", "filo"], ligero: ["tajo", "filo"],
  // el Medio, por el centro de la hoja: su caja se queda donde estaba (la prueba de fallo y castigo, tests/brawl-combate)
  medio: ["tajo", "hoja"], ligero_abajo: ["bota", null], medio_abajo: ["tajo", "filo"],
  fuerte_abajo: ["tajo", "filo"], antiaereo: ["tajo", "filo"], medio_arriba: ["tajo", "filo"], definitiva: ["tajo", "filo"],
  aire_neutro: ["tajo", "filo"], aire_adelante: ["tajo", "filo"], aire_arriba: ["tajo", "filo"], aire_abajo: ["bota", null], aire_arriba_l: ["tajo", "punta"],
  aire_neutro_f: ["tajo", "filo"], aire_adelante_f: ["tajo", "filo"], aire_atras_f: ["tajo", "filo"], aire_arriba_f: ["tajo", "filo"], aire_abajo_f: ["tajo", "filo"],
  levantarse: ["tajo", "filo"],
  ligero_arriba: ["pomo", "pomo"], aire_abajo_l: ["pomo", "pomo"], aire_atras_l: ["pomo", "manoL"], agarre: ["pomo", "manoL"],
  aire_atras: ["bota", null], aire_adelante_l: ["bota", null],
  carrera: ["cuerpo", "hombro"], aire_neutro_l: ["cuerpo", "cabeza"],
};
/* El punto que golpea (sin entrada en la tabla: lo más cerca del centro de la caja) */
export function puntoDeGolpeT(id: string, P: PuntosT, k: { x: number; y: number; w: number; h: number }): PuntoT {
  const e = GOLPEA[id];
  if (e && e[1] && P[e[1]]) return e[1];
  const c: V = [k.x + k.w / 2, k.y + k.h / 2];
  let mejor: PuntoT = "filo", dmin = Infinity;
  const cands: PuntoT[] = e?.[0] === "bota" ? ["botaD", "botaL"] : ["filo", "pomo", "manoD", "manoL", "botaD", "botaL", "cabeza", "hombro"];
  for (const n of cands) { const v = P[n]; if (!v) continue; const d = Math.hypot(v[0] - c[0], v[1] - c[1]); if (d < dmin) { dmin = d; mejor = n; } }
  return mejor;
}
const TIPO_DE: Record<PuntoT, Tipo> = { hombroD: "pomo", filo: "tajo", hoja: "tajo", punta: "tajo", pomo: "pomo", manoD: "pomo", manoL: "pomo", botaD: "bota", botaL: "bota", cabeza: "cuerpo", hombro: "cuerpo", arpon: "pomo" };

/* Los arpones: cuándo salen y hacia dónde (en el sentido en que mira) */
const ARPONES: Record<string, { t: number; dirs: V[] }> = {
  esp_neutral: { t: 10, dirs: [[1, 0]] }, esp_neutral_aire: { t: 10, dirs: [[0.81, 0.58]] }, esp_alt: { t: 6, dirs: [[-1, 0]] },
  esp_arriba: { t: 8, dirs: [[0.45, -0.89]] }, agarre_especial: { t: 11, dirs: [[1, 0]] }, esp_neutral_cadena: { t: 4, dirs: [[1, 0]] },
  definitiva: { t: 10, dirs: [[0.97, -0.26], [1, 0], [0.97, 0.26]] },
};

interface Traza { n: number; id: string; hist: { t: number; P: PuntosT }[]; punto: PuntoT | null; tipo: Tipo }
const trazas = new WeakMap<Luchador, Traza>();

/* Los efectos de este fotograma: fondo (detrás del cuerpo, las estelas) y delante (lo que salta) */
export function efectosAtaqueT(l: Luchador, golpe: Golpe | null, P: PuntosT): { fondo?: Ef; delante?: Ef } {
  if (l.estado !== "ataque" || !l.golpe || !golpe) return {};
  const id = l.golpe, t = l.golpeT;
  let tr = trazas.get(l);
  if (!tr || tr.n !== l.golpeN || tr.id !== id) { tr = { n: l.golpeN, id, hist: [], punto: null, tipo: "tajo" }; trazas.set(l, tr); }
  if (!tr.hist.length || tr.hist[tr.hist.length - 1].t !== t) { tr.hist.push({ t, P }); if (tr.hist.length > 14) tr.hist.shift(); }
  return efectosDe(id, golpe, t, tr);
}
/* Para los dibujos sin luchador a mano (el fuerte y el arpón de caza, arte/torvrena-fuerte.ts): la historia la da el
   propio golpe, que siempre dibuja lo mismo en cada fotograma */
export function efectosDeSecuencia(id: string, golpe: Golpe, t: number, hist: { t: number; P: PuntosT }[]): { fondo?: Ef; delante?: Ef } {
  return efectosDe(id, golpe, t, { n: 0, id, hist, punto: null, tipo: "tajo" });
}

function efectosDe(id: string, golpe: Golpe, t: number, tr: Traza): { fondo?: Ef; delante?: Ef } {
  const P = tr.hist[tr.hist.length - 1].P;
  // ---- los que no tienen caja: arpones, la trampa, los lanzamientos ----
  const ar = ARPONES[id];
  if (ar && t >= ar.t - 1 && t <= ar.t + 4) {
    const mano = P.arpon ?? P.manoL ?? P.manoD;
    if (mano) return { delante: cadenas(mano, ar.dirs, (t - ar.t + 1) / 5) };
  }
  if ((id === "esp_abajo" && t >= 13 && t <= 17) || (id === "esp_abajo_aire" && t >= 9 && t <= 13)) return { delante: trampa(id === "esp_abajo" ? t - 13 : t - 9, id === "esp_abajo") };
  if (id.startsWith("lanzar_")) {
    const tl = golpe.lanzamiento?.t ?? 0;
    if (t >= tl - 3 && t <= tl + 2) return rastroLibre(tr, "manoD", (t - tl + 3) / 6);
  }
  // ---- los golpes con caja ----
  const conCaja = golpe.cajas.filter((k) => k.dano > 0 || id === "agarre");
  const activas = conCaja.filter((k) => t >= k.ini && t <= k.fin);
  if (!activas.length) return {};
  if (!tr.punto) { tr.punto = puntoDeGolpeT(id, P, activas[0]); tr.tipo = GOLPEA[id]?.[0] ?? TIPO_DE[tr.punto]; }
  const ini = Math.min(...activas.map((k) => k.ini)), fin = Math.max(...activas.map((k) => k.fin));
  const prog = (t - ini) / Math.max(1, fin - ini + 1);
  // el rastro, desde la llegada del golpe (4 ticks antes de pegar): las poses de golpe se sostienen, y sin la llegada la
  // estela quedaba vacía
  const pts = tr.hist.filter((h) => h.t >= ini - 1).map((h) => h.P[tr.punto!]).filter((v): v is V => !!v);
  const todos = tr.hist.map((h) => h.P[tr.punto!]).filter((v): v is V => !!v);
  const fuerte = Math.max(...activas.map((k) => k.dano)) >= 12;
  // la media luna del tajo gira alrededor del hombro del brazo de la hachuela (si se sabe dónde está)
  const hombros = tr.hist.filter((h) => h.t >= ini - 1).map((h) => h.P.hombroD).filter((v): v is V => !!v);
  // recortado a todas las cajas del golpe (van a lo largo de la trayectoria): la media luna sigue el tajo entero sin
  // salirse nunca de la zona que hace daño
  return dibujos(tr.tipo, pts, prog, conCaja, rumbo(todos), fuerte, hombros.length ? hombros[hombros.length - 1] : null);
}

/* Recorte: las cajas activas metidas 2 px por cada lado */
function recortado(activas: CajaGolpe[] | null, f: (g: CanvasRenderingContext2D) => void): Ef {
  return (g) => {
    g.save();
    if (activas) {
      g.beginPath();
      for (const k of activas) { const a = q(k.x + 2, k.y + 2); g.rect(a[0], a[1], Math.max(1, k.w - 4), Math.max(1, k.h - 4)); }
      g.clip();
    }
    f(g);
    g.restore();
  };
}
/* La estela: una cinta que se afina hacia lo más viejo; el último tramo, con su color y el borde claro. corta: px que
   se quitan al final (para no tapar el arma, que va detrás de la estela) */
function estela(g: CanvasRenderingContext2D, pts0: V[], w0: number, base: string, borde: string, viejo: string, corta = 0): void {
  const Q = (v: V) => q(v[0], v[1]);
  const pts = pts0.filter((v, i) => i === 0 || Math.hypot(v[0] - pts0[i - 1][0], v[1] - pts0[i - 1][1]) > 0.6);
  if (corta > 0 && pts.length >= 2) {
    const A = pts[pts.length - 2], B = pts[pts.length - 1], d = Math.hypot(B[0] - A[0], B[1] - A[1]);
    if (d <= corta) pts.pop(); else pts[pts.length - 1] = [B[0] - ((B[0] - A[0]) / d) * corta, B[1] - ((B[1] - A[1]) / d) * corta];
  }
  for (let i = 0; i + 1 < pts.length; i++) {
    const A = pts[i], B = pts[i + 1], dx = B[0] - A[0], dy = B[1] - A[1], dl = Math.hypot(dx, dy);
    if (dl < 0.6) continue;
    const nx = -dy / dl, ny = dx / dl, k0 = (i + 1) / pts.length, k1 = (i + 2) / pts.length, wa = Math.max(0.6, w0 * k0), wb = Math.max(0.8, w0 * k1);
    const nuevo = i + 2 === pts.length;
    poligono(g, [Q([A[0] + nx * wa, A[1] + ny * wa]), Q([B[0] + nx * wb, B[1] + ny * wb]), Q([B[0] - nx * wb, B[1] - ny * wb]), Q([A[0] - nx * wa, A[1] - ny * wa])], nuevo ? base : viejo);
    const a = Q([A[0] + nx * wa, A[1] + ny * wa]), b = Q([B[0] + nx * wb, B[1] + ny * wb]);
    linea(g, a[0], a[1], b[0], b[1], nuevo ? borde : base, 1);
  }
}
function rumbo(pts: V[]): V {
  for (let i = pts.length - 1; i > 0; i--) { const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1], d = Math.hypot(dx, dy); if (d > 0.6) return [dx / d, dy / d]; }
  return [1, 0];
}
function velocidad(g: CanvasRenderingContext2D, T: V, ux: number, uy: number, c: string, largo = 8): void {
  const nx = -uy, ny = ux;
  for (const o of [-2.5, 0, 2.5]) {
    const a0 = 3 + Math.abs(o) * 0.6, a1 = a0 + largo - Math.abs(o);
    linea(g, T[0] - ux * a0 + nx * o, T[1] - uy * a0 + ny * o, T[0] - ux * a1 + nx * o, T[1] - uy * a1 + ny * o, c, 1);
  }
}
/* Chispas de metal que saltan hacia donde va el golpe */
function chispas(g: CanvasRenderingContext2D, T: V, ux: number, uy: number, p: number, n = 4): void {
  const nx = -uy, ny = ux;
  for (let i = 0; i < n; i++) {
    const k = 2 + p * 6 + (i % 3) * 1.5, o = (i - (n - 1) / 2) * 1.8;
    rect(g, Math.round(T[0] + ux * k + nx * o), Math.round(T[1] + uy * k + ny * o + (i % 2) * p * 2), 1, 1, i % 2 ? CHISPA : CHISPA_L);
  }
}
/* Grava que salta del suelo y una grieta corta, si lo que golpea toca el suelo */
function suelo(g: CanvasRenderingContext2D, x: number, p: number, grieta: boolean): void {
  const s = q(x, 0);
  for (let i = 0; i < 5; i++) { const dx = (i - 2) * 3, sube = 1 + (i % 3) * 2 + p * 3; rect(g, Math.round(s[0] + dx), Math.round(s[1] - sube), i % 2 ? 1 : 2, 1, i % 2 ? GRAVA_O : GRAVA); }
  if (grieta) { linea(g, s[0] - 6, s[1] - 1, s[0], s[1] - 1, HIERRO, 1); linea(g, s[0], s[1] - 1, s[0] + 3, s[1] - 2, HIERRO, 1); linea(g, s[0] + 1, s[1] - 1, s[0] + 6, s[1], HIERRO, 1); }
}

/* La media luna de un tajo: un arco alrededor del hombro desde donde estaba la hoja al empezar hasta donde está, más
   ancho hacia la hoja y con el filo claro por fuera; acaba un poco antes de la hoja para no taparla */
function mediaLuna(g: CanvasRenderingContext2D, pts: V[], hom: V, ancho: number): boolean {
  const A = pts[0], B = pts[pts.length - 1];
  const r = Math.hypot(B[0] - hom[0], B[1] - hom[1]);
  let a0 = Math.atan2(A[1] - hom[1], A[0] - hom[0]);
  const a1 = Math.atan2(B[1] - hom[1], B[0] - hom[0]);
  while (a0 - a1 > Math.PI) a0 -= Math.PI * 2;
  while (a1 - a0 > Math.PI) a0 += Math.PI * 2;
  const total = a1 - a0;
  if (Math.abs(total) < 0.12 || r < 6) return false;
  const fin = a1 - Math.sign(total) * Math.min(Math.abs(total) * 0.25, 7 / r);
  const fuera: V[] = [], dentro: V[] = [], n = 14;
  for (let i = 0; i <= n; i++) {
    const k = i / n, a = a0 + (fin - a0) * k, w = 1 + (ancho - 1) * k;
    fuera.push(q(hom[0] + Math.cos(a) * (r + 1), hom[1] + Math.sin(a) * (r + 1)));
    dentro.push(q(hom[0] + Math.cos(a) * (r + 1 - w), hom[1] + Math.sin(a) * (r + 1 - w)));
  }
  poligono(g, [...fuera, ...[...dentro].reverse()], ACERO);
  poligono(g, [...fuera.slice(0, n / 2), ...[...dentro.slice(0, n / 2)].reverse()], HIERRO_M);
  for (let i = n / 2; i < n; i++) linea(g, fuera[i][0], fuera[i][1], fuera[i + 1][0], fuera[i + 1][1], FILO, 1);
  return true;
}
function dibujos(tipo: Tipo, pts: V[], p: number, activas: CajaGolpe[], dir: V, fuerte: boolean, hom: V | null = null): { fondo?: Ef; delante?: Ef } {
  if (!pts.length) return {};
  const tip = pts[pts.length - 1], [ux, uy] = dir, nx = -uy, ny = ux, T = q(tip[0], tip[1]), alSuelo = tip[1] > -9;
  switch (tipo) {
    case "tajo":
      // la hachuela de carnicero: una media luna de hierro con el filo claro, chispas y, si llega al suelo, grava. La
      // estela va delante (detrás, la hoja la tapaba: la caja está donde está la hoja) y acaba antes de la hoja
      return {
        delante: recortado(activas, (g) => {
          if (!hom || !mediaLuna(g, pts, hom, fuerte ? 11 : 9)) estela(g, pts, fuerte ? 7 : 5.5, ACERO, FILO, HIERRO_M, 6);
          velocidad(g, T, ux, uy, ACERO, fuerte ? 10 : 8);
          chispas(g, T, ux, uy, p, fuerte ? 6 : 4);
          // el golpe del filo: dos rayas cortas de través donde muerde
          linea(g, T[0] + nx * 3, T[1] + ny * 3, T[0] - nx * 3, T[1] - ny * 3, FILO, fuerte ? 2 : 1);
          if (alSuelo) suelo(g, tip[0], p, fuerte);
        }),
      };
    case "pomo":
      // el pomo, el puño o el revés: un golpe de hierro seco, una cruz de rayas y un par de chispas
      return {
        delante: recortado(activas, (g) => {
          velocidad(g, T, ux, uy, HIERRO_M, 7);
          const r = 3 + p * 2;
          for (const a of [Math.PI / 4, -Math.PI / 4, (3 * Math.PI) / 4, (-3 * Math.PI) / 4]) linea(g, T[0] + Math.cos(a) * 1.5, T[1] + Math.sin(a) * 1.5, T[0] + Math.cos(a) * r, T[1] + Math.sin(a) * r, FILO, 1);
          disco(g, T[0], T[1], 1.2, ACERO);
          chispas(g, T, ux, uy, p, 2);
        }),
      };
    case "bota":
      // las botas: grava que salta y rayas de velocidad
      return {
        delante: recortado(activas, (g) => {
          velocidad(g, T, ux, uy, GRAVA, 8);
          for (let i = 0; i < 4; i++) { const k = 1 + i * 2.5 + p * 3; rect(g, Math.round(T[0] - ux * k + nx * ((i % 2) * 2 - 1) * 2), Math.round(T[1] - uy * k + ny * ((i % 2) * 2 - 1) * 2), i % 2 ? 1 : 2, i % 2 ? 1 : 2, i % 2 ? GRAVA_O : GRAVA); }
          if (alSuelo) suelo(g, tip[0], p, false);
        }),
      };
    case "cuerpo":
      // la embestida y el cabezazo: un golpe sordo, dos arcos que se abren delante y grava
      return {
        delante: recortado(activas, (g) => {
          for (const [r, c] of [[4 + p * 3, FILO], [7 + p * 3, ACERO]] as [number, string][]) {
            const a0 = Math.atan2(uy, ux);
            for (let s = -0.9; s <= 0.9; s += 0.15) rect(g, Math.round(T[0] + Math.cos(a0 + s) * r), Math.round(T[1] + Math.sin(a0 + s) * r), 1, 1, c);
          }
          for (let i = 0; i < 3; i++) rect(g, Math.round(T[0] - ux * (3 + i * 2) + nx * (i - 1) * 3), Math.round(T[1] - uy * (3 + i * 2) + ny * (i - 1) * 3), 1, 1, GRAVA);
        }),
      };
  }
}

/* El rastro de algo sin caja (los brazos al lanzar): corto, unos fotogramas */
function rastroLibre(tr: Traza, punto: PuntoT, p: number): { fondo?: Ef; delante?: Ef } {
  const pts = tr.hist.slice(-4).map((h) => h.P[punto]).filter((v): v is V => !!v);
  if (pts.length < 2) return {};
  const tip = pts[pts.length - 1], [ux, uy] = rumbo(pts), T = q(tip[0], tip[1]);
  return {
    fondo: recortado(null, (g) => estela(g, pts, 2.6, ACERO, FILO, HIERRO_M)),
    delante: recortado(null, (g) => { if (p > 0.4) for (let i = 0; i < 3; i++) rect(g, Math.round(T[0] - ux * (3 + i * 3)), Math.round(T[1] - uy * (3 + i * 3) + i), 1, 1, i % 2 ? GRAVA_O : GRAVA); }),
  };
}

/* Los arpones: los eslabones de la cadena salen de la mano hacia donde va el arpón, con un chasquido de chispas en la
   mano. k: de 0 a 1 */
function cadenas(mano: V, dirs: V[], k: number): Ef {
  return (g) => {
    const M = q(mano[0], mano[1]);
    for (const [ux, uy] of dirs) {
      const n = 2 + Math.round(Math.min(1, Math.max(0, k)) * 4);
      for (let i = 1; i <= n; i++) {
        const x = Math.round(M[0] + ux * i * 4), y = Math.round(M[1] + uy * i * 4), c = i % 2 ? CADENA : CADENA_O;
        // un eslabón: un anillo de 3 × 2, tumbado y de pie, alternando
        if (i % 2) { rect(g, x - 1, y - 1, 3, 1, c); rect(g, x - 1, y + 1, 3, 1, c); }
        else { rect(g, x - 1, y - 1, 1, 3, c); rect(g, x + 1, y - 1, 1, 3, c); }
      }
    }
    if (k < 0.5) for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; rect(g, Math.round(M[0] + Math.cos(a) * 3), Math.round(M[1] + Math.sin(a) * 3), 1, 1, i % 2 ? CHISPA : CHISPA_L); }
  };
}
/* La trampa: el hierro golpea el suelo delante de ella (en el aire, la lanza: el chasquido sale de la mano) */
function trampa(k: number, enSuelo: boolean): Ef {
  return (g) => {
    const c = enSuelo ? q(20, 0) : q(14, -30);
    for (let i = 0; i < 5; i++) { const a = -Math.PI * (0.15 + 0.7 * (i / 4)), r = 3 + k * 2; rect(g, Math.round(c[0] + Math.cos(a) * r), Math.round(c[1] - 1 + Math.sin(a) * r), 1, 1, i % 2 ? CHISPA : CHISPA_L); }
    if (k <= 1) { linea(g, c[0] - 4, c[1] - 2, c[0] - 1, c[1] - 5, FILO, 1); linea(g, c[0] + 4, c[1] - 2, c[0] + 1, c[1] - 5, FILO, 1); }
  };
}
