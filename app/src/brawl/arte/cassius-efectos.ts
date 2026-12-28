/* Brawl: los efectos de ataque de Cassius (27-dic-2026, el usuario: «todos sus ataques deben tener efectos», legibles y
   propios de Cassius, con la regla de Darian: la caja de golpe, un poco más grande que el efecto).
   - Los golpes con caja: el rastro de lo que golpea (la mano, la bota, la culata, el sombrero o el cuerpo) en los
     últimos fotogramas, solo mientras la caja está activa y recortado a las cajas activas metidas 2 px por cada lado:
     sigue el golpe y nunca es más grande que la zona que hace daño.
   - Los disparos: el chasquido de la cuerda y un fogonazo de serrín en la punta de la ballesta al soltar.
   - Los lanzamientos y la marca: el rastro de los brazos al soltar y polvo.
   - El céfiro (no hace daño, pero cruza al rival): rayas de viento detrás.
   - «Sin Perdón»: el destello del ojo, fogonazos dorados en cada disparo (los virotes dorados y los impactos con punto de
     mira van en render/pelea.ts y render/efectos-px.ts).
   Son de Cassius, de quien no sabe pelear: polvo del camino, astillas de la ballesta, el fieltro del sombrero y
   estrellitas de tebeo. Nada de sangre ni de brillos de espadachín (eso es de Darian y de Torvrena). */
import type { CajaGolpe, Golpe, Luchador } from "../sim/tipos.ts";
import type { V } from "./torvrena-fuerte.ts";
import { polvo, q } from "./torvrena-fuerte.ts";
import { disco, linea, poligono, rect } from "./pixel.ts";
import { alargar } from "./cassius-disparo.ts";
import type { Marcas, PoseC } from "./cassius-disparo.ts";
import { CAS } from "./cassius-piezas.ts";

type Ef = (g: CanvasRenderingContext2D, m: Marcas) => void;
type Tipo = "mano" | "bota" | "culata" | "sombrero" | "tierra" | "cuerpo";
type Punto = "manoD" | "manoL" | "botaD" | "botaL" | "culata" | "punta" | "cabeza" | "pecho";

const CREMA = "#f3e6c4", BLANCO = "#ffffff", PAJA = "#c9b890", POLVO = "#d8ccb0", POLVO_O = "#a8987a", TIERRA = "#8a6a3a", TIERRA_O = "#5e4426";
const MADERA = "#8a5a32", MADERA_L = "#e0b070", MADERA_O = "#5a3a20", ORO = "#f2c94c", ORO_L = "#fff1b8";

/* Qué golpea en cada golpe y con qué efecto (mirado en el dibujo, tools/brawl-cajas-cassius.ts: las cajas se ajustaron a
   este recorrido) */
const GOLPEA: Record<string, [Tipo, Punto]> = {
  ligero: ["mano", "manoD"], ligero_arriba: ["mano", "manoD"], aire_arriba: ["mano", "manoD"], aire_arriba_l: ["mano", "manoD"],
  medio: ["bota", "botaL"], ligero_abajo: ["bota", "botaL"], fuerte_abajo: ["bota", "botaL"], levantarse: ["bota", "botaL"],
  aire_neutro: ["bota", "botaL"], aire_adelante: ["bota", "botaL"], aire_atras: ["bota", "botaL"], aire_abajo: ["bota", "botaL"],
  aire_neutro_l: ["bota", "botaL"], aire_adelante_l: ["bota", "botaL"], aire_atras_l: ["bota", "botaD"], aire_abajo_l: ["bota", "botaL"],
  esp_k_resbalon: ["bota", "botaL"],
  medio_abajo: ["tierra", "botaL"],
  medio_arriba: ["sombrero", "manoD"],
  fuerte: ["culata", "punta"], aire_neutro_f: ["culata", "punta"], aire_adelante_f: ["culata", "punta"], aire_atras_f: ["culata", "punta"],
  aire_arriba_f: ["culata", "punta"], aire_abajo_f: ["culata", "punta"],
  carrera: ["cuerpo", "manoL"], esp_k_tropezon: ["cuerpo", "cabeza"], agarre: ["mano", "manoD"],
};
/* El punto que golpea (para un golpe sin entrada en la tabla: lo más cerca del centro de su caja) */
export function puntoDeGolpeC(id: string, P: Record<Punto, V | null>, k: { x: number; y: number; w: number; h: number }): Punto {
  const e = GOLPEA[id];
  if (e) return e[1];
  const c: V = [k.x + k.w / 2, k.y + k.h / 2];
  let mejor: Punto = "manoD", dmin = Infinity;
  for (const n of ["manoD", "manoL", "botaD", "botaL", "punta"] as Punto[]) { const v = P[n]; if (!v) continue; const d = Math.hypot(v[0] - c[0], v[1] - c[1]); if (d < dmin) { dmin = d; mejor = n; } }
  return mejor;
}
const TIPO_DE: Record<Punto, Tipo> = { manoD: "mano", manoL: "mano", botaD: "bota", botaL: "bota", culata: "culata", punta: "culata", cabeza: "cuerpo", pecho: "cuerpo" };

/* Los puntos que pueden golpear, en el dibujo (las proporciones largas: donde se ven, no donde dice la pose) */
export function puntosC(p0: PoseC): Record<Punto, V | null> {
  const p = alargar(p0), b = p.ballesta, a = b ? (b.ang * Math.PI) / 180 : 0;
  return {
    manoD: p.bD.m, manoL: p.bL.m, botaD: p.pD[3], botaL: p.pL[3],
    culata: b ? [p.bD.m[0] - Math.cos(a) * 7, p.bD.m[1] - Math.sin(a) * 7] : null,
    punta: b ? [p.bD.m[0] + Math.cos(a) * 13, p.bD.m[1] + Math.sin(a) * 13] : null,
    cabeza: [p.cab[0] + 5, p.cab[1]], pecho: [p.N[0] + 7, p.N[1] + 7],
  };
}

interface Traza { n: number; id: string; hist: { t: number; P: Record<Punto, V | null> }[]; punto: Punto | null; tipo: Tipo }
const trazas = new WeakMap<Luchador, Traza>();

/* Los efectos de este fotograma: fondo (detrás del cuerpo, las estelas) y delante (lo que salta) */
export function efectosAtaqueC(l: Luchador, golpe: Golpe | null, pose: PoseC): { fondo?: Ef; delante?: Ef } {
  if (l.estado !== "ataque" || !l.golpe || !golpe) return {};
  const id = l.golpe, t = l.golpeT;
  let tr = trazas.get(l);
  if (!tr || tr.n !== l.golpeN || tr.id !== id) { tr = { n: l.golpeN, id, hist: [], punto: null, tipo: "mano" }; trazas.set(l, tr); }
  if (!tr.hist.length || tr.hist[tr.hist.length - 1].t !== t) { tr.hist.push({ t, P: puntosC(pose) }); if (tr.hist.length > 6) tr.hist.shift(); }
  const P = tr.hist[tr.hist.length - 1].P;

  // ---- los que no tienen caja ----
  if (id === "definitiva") return { delante: sinPerdon(t, pose) };
  const disparo = DISPAROS[id];
  if (disparo !== undefined && t >= disparo && t <= disparo + 3) return { delante: fogonazo(t - disparo, false) };
  if (id.startsWith("lanzar_") || id === "agarre_especial") {
    const tl = golpe.lanzamiento?.t ?? 0;
    if (id === "agarre_especial" && t >= tl - 1 && t <= tl + 2) return { delante: fogonazo(t - tl + 1, false) };
    if (t >= tl - 3 && t <= tl + 2) return rastroLibre(tr, "manoD", "mano", (t - tl + 3) / 6);
    return {};
  }
  if ((id === "esp_neutral" || id === "esp_neutral_aire") && t >= 10 && t <= 14) return rastroLibre(tr, "manoD", "mano", (t - 10) / 5);
  if (id === "esp_k_cefiro" && t >= 3 && t <= 13) return { fondo: viento(t - 3) };

  // ---- los golpes con caja ----
  const conCaja = golpe.cajas.filter((k) => k.dano > 0 || id === "agarre");
  if (!conCaja.length) return {};
  const activas = conCaja.filter((k) => t >= k.ini && t <= k.fin);
  if (!activas.length) return {};
  if (!tr.punto) { tr.punto = puntoDeGolpeC(id, P, activas[0]); tr.tipo = GOLPEA[id]?.[0] ?? TIPO_DE[tr.punto]; }
  const ini = Math.min(...activas.map((k) => k.ini)), fin = Math.max(...activas.map((k) => k.fin));
  const prog = (t - ini) / Math.max(1, fin - ini + 1);
  // el rastro: los fotogramas desde uno antes de que empiece a pegar
  const pts = tr.hist.filter((h) => h.t >= ini - 1).map((h) => h.P[tr!.punto!]).filter((v): v is V => !!v);
  const todos = tr.hist.map((h) => h.P[tr!.punto!]).filter((v): v is V => !!v);
  return dibujos(tr.tipo, pts, prog, activas, rumbo(todos));
}

/* Disparos: en qué tick suelta la cuerda */
const DISPAROS: Record<string, number> = { esp_k_disparo: 3, esp_k_alto: 3, esp_lado_aire: 6, antiaereo: 9 };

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

/* La estela: una cinta que se afina hacia lo más viejo; el último tramo, con su color y el borde claro */
function estela(g: CanvasRenderingContext2D, pts: V[], w0: number, base: string, borde: string, viejo: string): void {
  const Q = (v: V) => q(v[0], v[1]);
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
/* Hacia dónde iba lo que golpea en el último fotograma (si no se movió, hacia delante) */
function rumbo(pts: V[]): V {
  for (let i = pts.length - 1; i > 0; i--) { const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1], d = Math.hypot(dx, dy); if (d > 0.6) return [dx / d, dy / d]; }
  return [1, 0];
}

/* Rayas de velocidad detrás de lo que golpea, hacia donde venía: el golpe se lee aunque la pose se sostenga varios ticks */
function velocidad(g: CanvasRenderingContext2D, T: V, ux: number, uy: number, c: string, largo = 7): void {
  const nx = -uy, ny = ux;
  for (const o of [-2.5, 0, 2.5]) {
    const a0 = 3 + Math.abs(o) * 0.6, a1 = a0 + largo - Math.abs(o);
    linea(g, T[0] - ux * a0 + nx * o, T[1] - uy * a0 + ny * o, T[0] - ux * a1 + nx * o, T[1] - uy * a1 + ny * o, c, 1);
  }
}
function dibujos(tipo: Tipo, pts: V[], p: number, activas: CajaGolpe[], dir: V): { fondo?: Ef; delante?: Ef } {
  if (!pts.length) return {};
  const tip = pts[pts.length - 1], [ux, uy] = dir, nx = -uy, ny = ux, T = q(tip[0], tip[1]);
  switch (tipo) {
    case "mano":
      // bofetadas y manotazos: una estela fina de crema y un «¡plas!» de rayitas hacia donde va la mano
      return {
        fondo: recortado(activas, (g) => estela(g, pts, 2, CREMA, BLANCO, PAJA)),
        delante: recortado(activas, (g) => {
          velocidad(g, T, ux, uy, CREMA);
          const r0 = 2, r1 = 6 + Math.round(p * 2);
          for (const a of [-1.1, -0.55, 0, 0.55, 1.1]) { const ca = Math.cos(a), sa = Math.sin(a), dx = ux * ca - uy * sa, dy = ux * sa + uy * ca; linea(g, T[0] + dx * r0, T[1] + dy * r0, T[0] + dx * r1, T[1] + dy * r1, BLANCO, 1); }
          disco(g, T[0], T[1], 1.2, BLANCO);
        }),
      };
    case "bota":
      // patadas, pisotones y barridos: una estela de polvo del camino y nubecillas en la bota
      return {
        fondo: recortado(activas, (g) => estela(g, pts, 3.2, POLVO, CREMA, POLVO_O)),
        delante: recortado(activas, (g) => {
          velocidad(g, T, ux, uy, POLVO, 8);
          for (let i = 0; i < 4; i++) { const k = 1 + i * 2.5 + p * 3; disco(g, T[0] - ux * k + nx * ((i % 2) * 2 - 1) * 2, T[1] - uy * k + ny * ((i % 2) * 2 - 1) * 2, 2 - i * 0.3, i % 2 ? POLVO_O : POLVO); }
          if (tip[1] > -7) polvo(g, q(tip[0], 0), ux >= 0 ? 1 : -1, 3);
        }),
      };
    case "culata":
      // culatazos: la madera de la ballesta deja una estela gruesa y suelta astillas hacia donde golpea
      return {
        fondo: recortado(activas, (g) => estela(g, pts, 4.2, MADERA, MADERA_L, MADERA_O)),
        delante: recortado(activas, (g) => {
          velocidad(g, T, ux, uy, MADERA_L, 9);
          for (let i = 0; i < 5; i++) { const k = 2 + p * 6 + (i % 3) * 2, o = (i - 2) * 1.6; rect(g, Math.round(T[0] + ux * k + nx * o), Math.round(T[1] + uy * k + ny * o), i % 2 ? 1 : 2, 1, i % 2 ? MADERA_L : CREMA); }
          for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) linea(g, T[0] + Math.cos(a) * 1.5, T[1] + Math.sin(a) * 1.5, T[0] + Math.cos(a) * (3 + p * 2), T[1] + Math.sin(a) * (3 + p * 2), CREMA, 1);
        }),
      };
    case "sombrero":
      // el sombrerazo: la estela del fieltro (del color del sombrero de cada jugador) y polvo que suelta
      return {
        fondo: recortado(activas, (g) => estela(g, pts, 3.6, CAS.sombrero, CAS.sombreroL, CAS.sombreroS)),
        delante: recortado(activas, (g) => { velocidad(g, T, ux, uy, CAS.sombreroL, 8); for (let i = 0; i < 3; i++) disco(g, T[0] - ux * (3 + i * 2) + nx * (i - 1) * 2, T[1] - uy * (3 + i * 2) + ny * (i - 1) * 2, 1.6, i % 2 ? POLVO_O : POLVO); }),
      };
    case "tierra":
      // la patada de tierra: terrones y polvo lanzados hacia delante desde la bota
      return {
        delante: recortado(activas, (g) => {
          for (let i = 0; i < 8; i++) {
            const k = 3 + (i % 4) * 3 + p * 8, sube = (i % 3) * 2 + p * 3 - (i > 3 ? 1 : 0);
            const x = Math.round(T[0] + k), y = Math.round(T[1] - sube);
            rect(g, x, y, i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1, i % 2 ? TIERRA : TIERRA_O);
          }
          disco(g, T[0] + 3, T[1] - 1, 1.6, POLVO_O);
        }),
      };
    case "cuerpo":
      // el empujón y el tropezón: una estrellita de tebeo donde choca y polvo alrededor
      return {
        delante: recortado(activas, (g) => {
          const r = 3 + p * 3;
          for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.4, rr = i % 2 ? r * 0.6 : r; linea(g, T[0] + Math.cos(a) * rr * 0.3, T[1] + Math.sin(a) * rr * 0.3, T[0] + Math.cos(a) * rr, T[1] + Math.sin(a) * rr, i % 2 ? PAJA : CREMA, 1); }
          for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 1, rr = r + 2; disco(g, T[0] + Math.cos(a) * rr, T[1] + Math.sin(a) * rr, 1.3, POLVO); }
        }),
      };
  }
}

/* El rastro de algo sin caja (los brazos al lanzar, la mano que tira la marca): corto, unos fotogramas */
function rastroLibre(tr: Traza, punto: Punto, tipo: Tipo, p: number): { fondo?: Ef; delante?: Ef } {
  const pts = tr.hist.slice(-4).map((h) => h.P[punto]).filter((v): v is V => !!v);
  if (pts.length < 2) return {};
  const tip = pts[pts.length - 1], [ux, uy] = rumbo(pts), T = q(tip[0], tip[1]);
  void tipo;
  return {
    fondo: recortado(null, (g) => estela(g, pts, 2.4, CREMA, BLANCO, PAJA)),
    delante: recortado(null, (g) => { if (p > 0.4) for (let i = 0; i < 3; i++) disco(g, T[0] - ux * (3 + i * 3), T[1] - uy * (3 + i * 3) + i, 1.3 - i * 0.3, i ? POLVO_O : POLVO); }),
  };
}

/* El disparo: el chasquido de la cuerda (dos rayitas que se abren detrás de la punta) y un fogonazo de serrín y polvo en
   la punta de la ballesta. k: fotogramas desde que suelta (0 a 3). oro: el de «Sin Perdón» */
function fogonazo(k: number, oro: boolean): Ef {
  return (g, m) => {
    const p = m.virote, c1 = oro ? ORO_L : BLANCO, c2 = oro ? ORO : CREMA, r = (oro ? 4 : 3) + k;
    if (k <= 1) {
      // la estrella del fogonazo: cuatro puntas, la de delante más larga
      linea(g, p[0], p[1], p[0] + r + 2, p[1], c1, 1);
      linea(g, p[0], p[1] - r + 1, p[0], p[1] + r - 1, c2, 1);
      linea(g, p[0] - 2, p[1], p[0] - 1, p[1], c2, 1);
      disco(g, p[0], p[1], oro ? 1.6 : 1.2, c1);
    }
    // el serrín y el polvo que suelta la cuerda, que se va apartando
    for (let i = 0; i < 4; i++) { const x = p[0] - 3 - i * 2 - k, y = p[1] + ((i % 2) * 2 - 1) * (1 + k); rect(g, Math.round(x), Math.round(y), 1, 1, i % 2 ? (oro ? ORO : PAJA) : POLVO); }
    if (k >= 1) disco(g, p[0] - 2 - k * 2, p[1] - k, 1 + k * 0.4, POLVO_O);
  };
}

/* El céfiro: cruza como una ráfaga, con rayas de viento detrás y polvo en los pies */
function viento(k: number): Ef {
  return (g) => {
    const L = 10 + Math.min(k, 5) * 2;
    for (const [y, x0] of [[-44, -8], [-32, -12], [-20, -6]] as V[]) { const a = q(x0, y), b = q(x0 - L, y); linea(g, a[0], a[1], b[0], b[1], (k + y) % 2 ? CREMA : PAJA, 1); }
    polvo(g, q(-8, 0), -1, 2);
  };
}

/* «Sin Perdón»: el destello del ojo al alzar el ala y un fogonazo dorado en cada disparo */
function sinPerdon(t: number, pose: PoseC): Ef {
  return (g, m) => {
    if (t >= 10 && t <= 20 && (t < 13 || t > 15)) {
      const p = alargar(pose), d: V = [Math.cos((p.inc * Math.PI) / 180), Math.sin((p.inc * Math.PI) / 180)];
      const ojo = q(p.cab[0] + d[0] * 3.5 + d[1] * 2, p.cab[1] + d[1] * 3.5 - d[0] * 2), r = t < 13 ? 3 : 4;
      linea(g, ojo[0] - r, ojo[1], ojo[0] + r, ojo[1], ORO_L, 1);
      linea(g, ojo[0], ojo[1] - r, ojo[0], ojo[1] + r, ORO, 1);
      rect(g, ojo[0], ojo[1], 1, 1, BLANCO);
    }
    for (const s of [24, 30, 36, 42, 48]) if (t >= s && t <= s + 3) fogonazo(t - s, true)(g, m);
  };
}
