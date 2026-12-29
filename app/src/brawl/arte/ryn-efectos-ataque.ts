/* Brawl: los efectos de ataque de Ryn (28-dic-2026, el usuario: «revisa los efectos de los otros personajes y haz
   efectos para Ryn»). Con la regla de todos (Darian, Cassius): cada ataque lleva un efecto obvio que sigue lo que
   golpea, solo mientras la caja está activa y recortado a las cajas activas metidas 2 px por cada lado, así que nunca es
   más grande que la zona que hace daño. Los arcos y rayas blancos genéricos que traían las poses se quitan en los golpes
   con caja.
   El vocabulario es el suyo, el de una barda del Colegio del Glamour, menuda y teatral, que pelea de cerca con una daga
   fina y manda con la voz: nada de sangre, polvo ni fuerza bruta.
   - daga: un hilo de plata con el borde rosado del Glamour y un destello de cuatro puntas en la punta;
   - falda (la zancadilla, la vuelta en el aire, el barrido al levantarse): una cinta del verde de la falda y hojas de su
     estación que se sueltan;
   - tacón (el taconazo hacia atrás): la estela del zapato y un «¡tac!» de estrellita dorada;
   - acorde (los golpes del laúd): la onda de sonido con sus notas, recortada a la caja;
   - mano (el agarre): chispitas del Glamour.
   Sin caja: el chasquido de la cuerda y unas hojas de su estación al disparar la ballesta, el «clic» sin virotes, el
   rastro de las manos al lanzar y el destello de la daga al clavarla. Al acertar, sus propios impactos van en
   render/efectos-px.ts (brilloRyn, acordeRyn, hojasRyn). La orden, la burla, el Paso feérico, la cabaña y el Manto ya
   tenían los suyos. */
import type { CajaGolpe, Golpe, Luchador } from "../sim/tipos.ts";
import type { V } from "./torvrena-fuerte.ts";
import { q } from "./torvrena-fuerte.ts";
import { disco, linea, poligono, rect } from "./pixel.ts";
import { ESTATURA } from "./ryn-orden.ts";
import type { MarcasR, PoseR } from "./ryn-orden.ts";
import { COL_ESTACION, RYN, nota, ondaAcorde } from "./ryn-piezas.ts";

type Ef = (g: CanvasRenderingContext2D, m: MarcasR) => void;
type Tipo = "daga" | "falda" | "vuelta" | "barrido" | "tacon" | "acorde" | "mano" | "bate";
type Punto = "punta" | "manoD" | "manoL" | "pieD" | "pieL" | "laud" | "cadera";

/* Qué golpea en cada golpe (los aéreos de Ligero y Fuerte, como el de Medio) */
const GOLPEA: Record<string, [Tipo, Punto | null]> = {
  ligero: ["daga", "punta"], medio: ["daga", "punta"], ligero_abajo: ["daga", "punta"], ligero_arriba: ["daga", "punta"],
  medio_arriba: ["daga", "punta"], carrera: ["daga", "punta"], aire_adelante: ["daga", "punta"], aire_arriba: ["daga", "punta"],
  medio_abajo: ["falda", null], aire_neutro: ["vuelta", "cadera"], levantarse: ["barrido", "cadera"],
  aire_atras: ["tacon", null],
  fuerte: ["acorde", "laud"], fuerte_abajo: ["acorde", "laud"], antiaereo: ["acorde", "laud"], aire_abajo: ["acorde", "laud"],
  medio_carrera: ["bate", "laud"], fuerte_carrera: ["acorde", "laud"],
  agarre: ["mano", "manoD"],
};
/* Hacia dónde sale la onda de cada acorde: ángulo, medio abanico y largo (como la del repertorio) */
const ONDA: Record<string, [number, number, number]> = { fuerte_carrera: [0, 0.35, 24], fuerte: [0, 0.75, 34], fuerte_abajo: [0, 0.3, 30], antiaereo: [-Math.PI / 2, 0.6, 30], aire_abajo: [Math.PI / 2, 0.6, 18] };
/* La ballesta: en qué tick suelta la cuerda */
const DISPARO = 12;

/* Los puntos que pueden golpear, donde se dibujan (encogidos desde los pies, ryn-orden.ts) */
const E = (v: V): V => q(v[0] * ESTATURA, v[1] * ESTATURA);
export function puntosR(p: PoseR): Record<Punto, V | null> {
  const mano = (b: "D" | "L") => E((b === "D" ? p.bD : p.bL).m);
  let punta: V | null = null;
  if (p.daga) { const a = (p.daga.ang * Math.PI) / 180, m = mano(p.daga.mano); punta = [m[0] + Math.cos(a) * 7.5, m[1] + Math.sin(a) * 7.5]; }
  return {
    punta, manoD: mano("D"), manoL: mano("L"), pieD: E(p.pD[3]), pieL: E(p.pL[3]),
    laud: p.laud ? E(p.laud.p) : q(6, -26), cadera: E(p.C),
  };
}
/* el pie que más cerca queda del centro de la caja (el taconazo: el que va atrás; la zancadilla: el que barre) */
function pieDeCaja(P: Record<Punto, V | null>, k: CajaGolpe): Punto {
  const c = q(k.x + k.w / 2, k.y + k.h / 2), d = (v: V | null) => (v ? Math.hypot(v[0] - c[0], v[1] - c[1]) : Infinity);
  return d(P.pieD) <= d(P.pieL) ? "pieD" : "pieL";
}

interface Traza { n: number; id: string; hist: { t: number; P: Record<Punto, V | null> }[]; punto: Punto | null }
const trazas = new WeakMap<Luchador, Traza>();
const base = (id: string) => id.replace(/_(l|f)$/, "");

/* Los efectos de este fotograma. reemplaza: en los golpes con caja, los arcos y rayas genéricos de la pose se quitan */
export function efectosAtaqueR(l: Luchador, golpe: Golpe | null, pose: PoseR): { fondo?: Ef; delante?: Ef; reemplaza: boolean } {
  if (l.estado !== "ataque" || !l.golpe || !golpe) return { reemplaza: false };
  const id = l.golpe, t = l.golpeT, est = l.recursos.estacion ?? 0;
  let tr = trazas.get(l);
  if (!tr || tr.n !== l.golpeN || tr.id !== id) { tr = { n: l.golpeN, id, hist: [], punto: null }; trazas.set(l, tr); }
  if (!tr.hist.length || tr.hist[tr.hist.length - 1].t !== t) { tr.hist.push({ t, P: puntosR(pose) }); if (tr.hist.length > 6) tr.hist.shift(); }

  // ---- los que no tienen caja ----
  if (id === "esp_k_ballesta" && t >= DISPARO && t <= DISPARO + 4) return { delante: chasquido(t - DISPARO, pose, est), reemplaza: false };
  if (id === "esp_k_clic" && t >= 8 && t <= 11) return { delante: clic(t - 8, pose), reemplaza: false };
  if (id.startsWith("lanzar_") || id === "agarre_especial") {
    const tl = golpe.lanzamiento?.t ?? 0;
    if (id === "lanzar_abajo" && t >= tl && t <= tl + 3) return { delante: clava(t - tl, tr), reemplaza: false };
    if (id !== "agarre_especial" && t >= tl - 3 && t <= tl + 2) return rastroLibre(tr, (t - tl + 3) / 6);
    return { reemplaza: false };
  }

  // ---- los golpes con caja ----
  const conCaja = golpe.cajas.filter((k) => k.dano > 0 || id === "agarre");
  if (!conCaja.length) return { reemplaza: false };
  const activas = conCaja.filter((k) => t >= k.ini && t <= k.fin);
  if (!activas.length) return { reemplaza: true };
  const [tipo, pt] = GOLPEA[base(id)] ?? ["daga", "punta"];
  const P = tr.hist[tr.hist.length - 1].P;
  if (!tr.punto) tr.punto = pt ?? pieDeCaja(P, activas[0]);
  const ini = Math.min(...activas.map((k) => k.ini)), fin = Math.max(...activas.map((k) => k.fin));
  const prog = (t - ini) / Math.max(1, fin - ini + 1);
  const pts = tr.hist.filter((h) => h.t >= ini - 1).map((h) => h.P[tr!.punto!]).filter((v): v is V => !!v);
  const todos = tr.hist.map((h) => h.P[tr!.punto!]).filter((v): v is V => !!v);
  return { ...dibujos(tipo, pts, prog, activas, rumbo(todos), est, base(id)), reemplaza: true };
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
/* La estela: una cinta que se afina hacia lo más viejo; el último tramo con su color y el borde claro */
function estela(g: CanvasRenderingContext2D, pts: V[], w0: number, color: string, borde: string, viejo: string): void {
  for (let i = 0; i + 1 < pts.length; i++) {
    const A = pts[i], B = pts[i + 1], dx = B[0] - A[0], dy = B[1] - A[1], dl = Math.hypot(dx, dy);
    if (dl < 0.6) continue;
    const nx = -dy / dl, ny = dx / dl, wa = Math.max(0.5, w0 * ((i + 1) / pts.length)), wb = Math.max(0.7, w0 * ((i + 2) / pts.length));
    const nuevo = i + 2 === pts.length;
    poligono(g, [[A[0] + nx * wa, A[1] + ny * wa], [B[0] + nx * wb, B[1] + ny * wb], [B[0] - nx * wb, B[1] - ny * wb], [A[0] - nx * wa, A[1] - ny * wa]], nuevo ? color : viejo);
    linea(g, A[0] + nx * wa, A[1] + ny * wa, B[0] + nx * wb, B[1] + ny * wb, nuevo ? borde : color, 1);
  }
}
function rumbo(pts: V[]): V {
  for (let i = pts.length - 1; i > 0; i--) { const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1], d = Math.hypot(dx, dy); if (d > 0.6) return [dx / d, dy / d]; }
  return [1, 0];
}
/* Rayas de velocidad finas detrás de lo que golpea */
function velocidad(g: CanvasRenderingContext2D, T: V, ux: number, uy: number, c: string, largo = 6): void {
  const nx = -uy, ny = ux;
  for (const o of [-2, 0, 2]) {
    const a0 = 3 + Math.abs(o) * 0.6, a1 = a0 + largo - Math.abs(o);
    linea(g, T[0] - ux * a0 + nx * o, T[1] - uy * a0 + ny * o, T[0] - ux * a1 + nx * o, T[1] - uy * a1 + ny * o, c, 1);
  }
}
/* Un destello de cuatro puntas (el brillo de la hoja): la punta de delante, más larga */
function destello(g: CanvasRenderingContext2D, T: V, ux: number, uy: number, r: number, c1: string, c2: string): void {
  const nx = -uy, ny = ux;
  linea(g, T[0] - ux * (r - 1), T[1] - uy * (r - 1), T[0] + ux * (r + 1), T[1] + uy * (r + 1), c1, 1);
  linea(g, T[0] - nx * (r - 2), T[1] - ny * (r - 2), T[0] + nx * (r - 2), T[1] + ny * (r - 2), c2, 1);
  rect(g, Math.round(T[0]), Math.round(T[1]), 1, 1, "#ffffff");
}
/* Una hoja (pétalo, copo o chispa) de su estación: dos píxeles y su sombra */
function hoja(g: CanvasRenderingContext2D, x: number, y: number, est: number, i: number): void {
  const cols = COL_ESTACION[((est % 4) + 4) % 4], X = Math.round(x), Y = Math.round(y);
  if (est === 1) { rect(g, X, Y, 1, 1, cols[i % 3]); if (i % 2 === 0) { rect(g, X - 1, Y, 3, 1, cols[0]); rect(g, X, Y - 1, 1, 3, cols[0]); } }
  else if (est === 3) rect(g, X, Y, 1, 2, cols[i % 3]);
  else { rect(g, X, Y, 2, 1, cols[i % 3]); rect(g, X + (i % 2), Y + 1, 1, 1, cols[(i + 1) % 3]); }
}

function dibujos(tipo: Tipo, pts: V[], p: number, activas: CajaGolpe[], dir: V, est: number, id: string): { fondo?: Ef; delante?: Ef } {
  if (!pts.length) return {};
  const T = pts[pts.length - 1], [ux, uy] = dir, nx = -uy, ny = ux;
  switch (tipo) {
    case "daga":
      // la puñalada: una estocada recta de plata con el borde rosado a lo largo de la hoja, que acaba un poco más allá
      // de la punta, y un destello que crece y se apaga. Las cajas de la daga son pequeñas: el hilo que seguía solo la
      // punta casi no se veía (28-dic-2026)
      return {
        fondo: recortado(activas, (g) => {
          estela(g, pts, 1.6, RYN.hoja, RYN.glamourL, RYN.glamour);
          const l0 = 11 - p * 3;
          linea(g, T[0] - ux * l0, T[1] - uy * l0, T[0] + ux * 2, T[1] + uy * 2, RYN.glamour, 2);
          linea(g, T[0] - ux * (l0 - 2), T[1] - uy * (l0 - 2), T[0] + ux * 3, T[1] + uy * 3, "#ffffff", 1);
        }),
        delante: recortado(activas, (g) => {
          velocidad(g, T, ux, uy, RYN.glamourL, 7);
          destello(g, [T[0] + ux * 2, T[1] + uy * 2], ux, uy, p < 0.5 ? 4 + Math.round(p * 4) : 5 - Math.round((p - 0.5) * 4), RYN.glamourL, RYN.oro);
          if (p > 0.3) { rect(g, Math.round(T[0] - nx * 3 + ux * 3), Math.round(T[1] - ny * 3 + uy * 3), 1, 1, RYN.corpino); rect(g, Math.round(T[0] - nx * 3 + ux * 3) + 1, Math.round(T[1] - ny * 3 + uy * 3) + 1, 1, 1, RYN.maderaS); rect(g, Math.round(T[0] + nx * 3 + ux), Math.round(T[1] + ny * 3 + uy), 1, 1, RYN.glamour); }
        }),
      };
    case "falda":
      // la zancadilla: la estela verde de la falda tras el pie y hojas de su estación que se sueltan
      return {
        fondo: recortado(activas, (g) => estela(g, pts, 3, RYN.faldaL, RYN.glamourL, RYN.mangaL)),
        delante: recortado(activas, (g) => {
          velocidad(g, T, ux, uy, RYN.faldaL, 7);
          for (let i = 0; i < 4; i++) hoja(g, T[0] - ux * (3 + i * 3) + nx * ((i % 2) * 2 - 1) * (2 + p * 2), T[1] - uy * (3 + i * 3) - p * 2 - (i % 2), est, i);
        }),
      };
    case "vuelta": {
      // la vuelta en el aire: la falda gira como una peonza; una cinta clara que da la vuelta a la altura del bajo
      // (la mitad de atrás detrás del cuerpo y la de delante encima: detrás entera la tapaba la falda) y hojas que
      // salen despedidas por la tangente
      const C = T, giro = p * Math.PI * 2.4;
      const cinta = (delante: boolean) => (g: CanvasRenderingContext2D) => {
        for (let a = 0; a < 4.6; a += 0.1) {
          const ang = giro - a, sn = Math.sin(ang);
          if ((sn > 0) !== delante) continue;
          const r = 15 - a * 0.8, x = C[0] + Math.cos(ang) * r, y = C[1] + 5 + sn * r * 0.35;
          rect(g, Math.round(x), Math.round(y), 2, a < 2 ? 2 : 1, a < 0.35 ? "#ffffff" : a < 1.4 ? RYN.glamourL : a < 3 ? RYN.mangaL : RYN.faldaL);
        }
      };
      return {
        fondo: recortado(activas, cinta(false)),
        delante: recortado(activas, (g) => {
          cinta(true)(g);
          for (let i = 0; i < 4; i++) { const ang = giro + i * 1.6, r = 14 + i * 1.5 + p * 3; hoja(g, C[0] + Math.cos(ang) * r, C[1] + 8 + Math.sin(ang) * r * 0.4, est, i); }
        }),
      };
    }
    case "barrido": {
      // el barrido al levantarse: la falda barre a ras de suelo a los dos lados, con hojas que se levantan
      const s = q(0, 0)[1];
      return {
        fondo: recortado(activas, (g) => {
          for (const lado of [1, -1]) for (let k = 0; k < 6; k++) {
            const x = T[0] + lado * (6 + k * 3.4 + p * 6), y = s - 2 - Math.sin((k / 5) * Math.PI) * 3;
            rect(g, Math.round(x), Math.round(y), 2, 1, k < 2 ? RYN.faldaL : k < 4 ? RYN.falda : RYN.faldaS);
          }
        }),
        delante: recortado(activas, (g) => { for (let i = 0; i < 6; i++) { const lado = i % 2 ? 1 : -1; hoja(g, T[0] + lado * (10 + (i >> 1) * 5 + p * 6), s - 4 - p * 4 - (i >> 1), est, i); } }),
      };
    }
    case "tacon":
      // el taconazo: la estela del zapato y un «¡tac!» de estrellita dorada donde da el tacón
      return {
        // la estela en el tono cálido del corpiño (la del color del zapato no se veía sobre el fondo oscuro)
        fondo: recortado(activas, (g) => estela(g, pts, 2.6, RYN.corpinoL, "#ffffff", RYN.corpino)),
        delante: recortado(activas, (g) => {
          velocidad(g, T, ux, uy, RYN.corpinoL, 7);
          const r = 2 + Math.round(p * 3);
          for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.4, rr = i % 2 ? r * 0.6 : r; linea(g, T[0] + Math.cos(a) * 1, T[1] + Math.sin(a) * 1, T[0] + Math.cos(a) * rr, T[1] + Math.sin(a) * rr, i % 2 ? RYN.oro : RYN.glamourL, 1); }
          if (p > 0.3) hoja(g, T[0] - ux * 5 + nx * 3, T[1] - uy * 5 + ny * 3 + p * 2, est, 1);
        }),
      };
    case "acorde": {
      // el acorde: la onda de sonido desde el laúd, con sus notas, y unas chispas en las cuerdas (dentro de la caja)
      const [ang, abre, largo] = ONDA[id] ?? [0, 0.7, 24];
      return {
        delante: recortado(activas, (g) => {
          ondaAcorde(g, T, ang, 0.15 + p * 0.85, abre, largo);
          if (id === "fuerte_abajo") ondaAcorde(g, T, Math.PI, 0.15 + p * 0.85, abre, largo);
          disco(g, T[0], T[1], 1, RYN.glamourL);
          if (p > 0.4) nota(g, [T[0] + Math.cos(ang) * (8 + p * 6) - 1, T[1] + Math.sin(ang) * (8 + p * 6) - 6], RYN.corpino);
        }),
      };
    }
    case "bate":
      // el batazo: la estela de madera de la caja del laúd, rayas de velocidad y una nota que salta al dar
      return {
        fondo: recortado(activas, (g) => estela(g, pts, 3.4, RYN.madera, RYN.maderaL, RYN.maderaS)),
        delante: recortado(activas, (g) => {
          velocidad(g, T, ux, uy, RYN.maderaL, 8);
          if (p > 0.3) nota(g, [T[0] + ux * 4 - 1, T[1] - 7 - p * 3], RYN.corpino);
          for (let i = 0; i < 3; i++) rect(g, Math.round(T[0] + ux * (3 + i * 2) - uy * (i - 1) * 2), Math.round(T[1] + uy * (3 + i * 2) + ux * (i - 1) * 2), 1, 1, i === 1 ? "#ffffff" : RYN.glamourL);
        }),
      };
    case "mano":
      // el agarre: chispitas del Glamour en la mano que agarra
      return {
        delante: recortado(activas, (g) => {
          for (let i = 0; i < 4; i++) { const a = i * 1.57 + p * 2, r = 3 + p * 2; rect(g, Math.round(T[0] + Math.cos(a) * r), Math.round(T[1] + Math.sin(a) * r), 1, 1, i % 2 ? RYN.oro : RYN.glamourL); }
        }),
      };
  }
}

/* El rastro de las manos al lanzar (sin caja): corto, con chispitas del Glamour */
function rastroLibre(tr: Traza, p: number): { fondo?: Ef; delante?: Ef; reemplaza: boolean } {
  const pts = tr.hist.slice(-4).map((h) => h.P.manoD).filter((v): v is V => !!v);
  if (pts.length < 2) return { reemplaza: false };
  const T = pts[pts.length - 1], [ux, uy] = rumbo(pts);
  return {
    fondo: recortado(null, (g) => estela(g, pts, 2, RYN.glamourL, "#ffffff", RYN.glamour)),
    delante: recortado(null, (g) => { if (p > 0.4) for (let i = 0; i < 3; i++) rect(g, Math.round(T[0] - ux * (3 + i * 3)), Math.round(T[1] - uy * (3 + i * 3) - i), 1, 1, i % 2 ? RYN.oro : RYN.glamourL); }),
    reemplaza: false,
  };
}
/* La daga clavada en el suelo: un destello en la punta que se apaga */
function clava(k: number, tr: Traza): Ef {
  const T = tr.hist[tr.hist.length - 1].P.punta;
  return (g) => { if (T) destello(g, T, 0, 1, 4 - k, RYN.glamourL, RYN.oro); };
}
/* La punta de la ballesta: la mano y el ángulo de la pose */
function bocaBallesta(p: PoseR): { m: V; ux: number; uy: number } {
  const m = E(p.bD.m), a = ((p.ballesta ?? 0) * Math.PI) / 180;
  return { m: [m[0] + Math.cos(a) * 8.5, m[1] + Math.sin(a) * 8.5], ux: Math.cos(a), uy: Math.sin(a) };
}
/* El disparo: el chasquido de la cuerda (dos rayitas que se abren detrás) y hojas de su estación que salen con el virote */
function chasquido(k: number, p: PoseR, est: number): Ef {
  return (g) => {
    const { m, ux, uy } = bocaBallesta(p), nx = -uy, ny = ux;
    if (k <= 1) {
      linea(g, m[0], m[1], m[0] + ux * (5 + k), m[1] + uy * (5 + k), "#ffffff", 1);
      for (const s of [-1, 1]) linea(g, m[0] - ux * 2 + nx * s * 2, m[1] - uy * 2 + ny * s * 2, m[0] - ux * 4 + nx * s * (3 + k), m[1] - uy * 4 + ny * s * (3 + k), RYN.cuerda, 1);
    }
    for (let i = 0; i < 3; i++) hoja(g, m[0] + ux * (2 + k * 3 + i * 2) + nx * (i - 1) * (1 + k), m[1] + uy * (2 + k * 3 + i * 2) + ny * (i - 1) * (1 + k) + k * 0.5, est, i);
  };
}
/* La ballesta sin virotes: un «clic» de dos rayitas cortas en la cuerda */
function clic(k: number, p: PoseR): Ef {
  return (g) => {
    const { m, ux, uy } = bocaBallesta(p), nx = -uy, ny = ux, c = [m[0] - ux * 3, m[1] - uy * 3];
    if (k <= 2) for (const s of [-1, 1]) linea(g, c[0] + nx * s * 2, c[1] + ny * s * 2 - 1, c[0] + nx * s * (3 + k), c[1] + ny * s * (3 + k) - 2, RYN.cuerda, 1);
  };
}
