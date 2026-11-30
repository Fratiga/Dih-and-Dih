/* Brawl: arte por esqueleto. Un personaje son huesos (jerarquía), piezas de píxeles pegadas a los huesos
   (con su capa) y animaciones (fotogramas clave con el giro y el desplazamiento de cada hueso).
   Lo usan el juego (arte/indice.ts, cuando existe arte/datos/<personaje>.json) y el editor aparte
   (src/brawl-editor, se abre con tools/brawl-editor.cmd). Los datos son JSON para poder editarlos. */
import type { Golpe, Luchador } from "../sim/tipos.ts";
import { U } from "../sim/cfg.ts";

/* Un hueso: su origen está en (x, y) en el sistema del padre (para la raíz, respecto a los pies) y apunta
   con el ángulo rot respecto al padre (radianes; 0 = +x, positivo = sentido horario en pantalla). */
export interface Hueso { id: string; nombre: string; padre: string | null; x: number; y: number; rot: number; largo: number }

/* Una pieza: imagen de píxeles pegada a un hueso. (px, py) es el píxel que coincide con el origen del hueso.
   rot0 es el ángulo del hueso en la pose de montaje: la imagen se guarda derecha, como se ve en esa pose,
   y se gira lo que el hueso se aparte de rot0. pix: una cadena por fila, un carácter por píxel (índice en
   la paleta; «.» = transparente). z: capa (más alta, más delante). */
export interface Pieza { id: string; nombre: string; hueso: string; z: number; ancho: number; alto: number; px: number; py: number; rot0: number; pix: string[] }

/* Clave de animación: en el fotograma t, cada hueso se gira r (sumado a su rot) y se desplaza (x, y) en el
   sistema del padre. ocultas: piezas que no se ven desde esta clave. giro: giro del cuerpo entero. */
export interface ClaveHueso { r?: number; x?: number; y?: number }
export interface Clave { t: number; huesos: Record<string, ClaveHueso>; ocultas?: string[]; giro?: number }
export interface Animacion { total: number; bucle: boolean; claves: Clave[] }

export interface ArteDatos {
  version: 1;
  id: string; nombre: string;
  ancho: number; alto: number; ox: number; oy: number;   // lienzo y pies
  paletas: string[][];                                    // la 0 es la normal; las demás, colores de jugador
  huesos: Hueso[];                                        // los padres van antes que los hijos
  piezas: Pieza[];
  animaciones: Record<string, Animacion>;
}

export const ALFABETO = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
export const indiceDe = (c: string): number => (c === "." ? -1 : ALFABETO.indexOf(c));

/* ---------- Poses ---------- */

export type PoseEsq = Record<string, ClaveHueso>;
export interface Muestra { pose: PoseEsq; ocultas: Set<string>; giro: number }
export interface Mundo { x: number; y: number; a: number }

const normal = (a: number): number => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

/* La pose de una animación en el fotograma t (interpola entre las dos claves que lo rodean) */
export function muestrear(an: Animacion | undefined, t: number): Muestra {
  if (!an || !an.claves.length) return { pose: {}, ocultas: new Set(), giro: 0 };
  const cs = an.claves;
  if (an.bucle && an.total > 0) t = ((t % an.total) + an.total) % an.total;
  let i = 0;
  while (i + 1 < cs.length && cs[i + 1].t <= t) i++;
  const a = cs[i], b = cs[i + 1];
  const ocultas = new Set(a.ocultas ?? []);
  if (!b || t <= a.t) return { pose: a.huesos, ocultas, giro: a.giro ?? 0 };
  const k = (t - a.t) / Math.max(1e-6, b.t - a.t);
  const pose: PoseEsq = {};
  for (const id of new Set([...Object.keys(a.huesos), ...Object.keys(b.huesos)])) {
    const ha = a.huesos[id] ?? {}, hb = b.huesos[id] ?? {};
    const ra = ha.r ?? 0, rb = hb.r ?? 0;
    pose[id] = { r: ra + normal(rb - ra) * k, x: (ha.x ?? 0) + ((hb.x ?? 0) - (ha.x ?? 0)) * k, y: (ha.y ?? 0) + ((hb.y ?? 0) - (ha.y ?? 0)) * k };
  }
  return { pose, ocultas, giro: (a.giro ?? 0) + ((b.giro ?? 0) - (a.giro ?? 0)) * k };
}

/* Posición y ángulo de cada hueso en el lienzo */
export function mundo(d: ArteDatos, pose: PoseEsq): Record<string, Mundo> {
  const out: Record<string, Mundo> = {};
  for (const h of d.huesos) {
    const p = pose[h.id] ?? {};
    const lx = h.x + (p.x ?? 0), ly = h.y + (p.y ?? 0);
    const pa = h.padre ? out[h.padre] : null;
    if (!pa) { out[h.id] = { x: d.ox + lx, y: d.oy + ly, a: h.rot + (p.r ?? 0) }; continue; }
    const c = Math.cos(pa.a), s = Math.sin(pa.a);
    out[h.id] = { x: pa.x + c * lx - s * ly, y: pa.y + s * lx + c * ly, a: pa.a + h.rot + (p.r ?? 0) };
  }
  return out;
}

/* ---------- Dibujo ---------- */

const cache = new Map<string, HTMLCanvasElement>();
/* Imagen de una pieza con una paleta (se rehace si cambian sus píxeles: la clave incluye una firma) */
export function lienzoPieza(p: Pieza, paleta: string[]): HTMLCanvasElement {
  const firma = `${p.id}|${p.ancho}x${p.alto}|${paleta.join("")}|${p.pix.join("")}`;
  let c = cache.get(firma);
  if (c) return c;
  c = document.createElement("canvas");
  c.width = Math.max(1, p.ancho); c.height = Math.max(1, p.alto);
  const g = c.getContext("2d")!;
  for (let y = 0; y < p.alto; y++) {
    const fila = p.pix[y] ?? "";
    for (let x = 0; x < p.ancho; x++) {
      const i = indiceDe(fila[x] ?? ".");
      if (i < 0 || !paleta[i]) continue;
      g.fillStyle = paleta[i];
      g.fillRect(x, y, 1, 1);
    }
  }
  if (cache.size > 600) cache.clear();
  cache.set(firma, c);
  return c;
}

export interface OpcionesDibujo { paleta?: number; ocultar?: Set<string>; solo?: string | null; tenue?: boolean }

/* Dibuja el personaje en la pose dada, pieza a pieza por capas */
export function dibujarPose(g: CanvasRenderingContext2D, d: ArteDatos, pose: PoseEsq, ocultas: Set<string>, op: OpcionesDibujo = {}): void {
  const w = mundo(d, pose);
  const paleta = d.paletas[(op.paleta ?? 0) % d.paletas.length] ?? d.paletas[0];
  const piezas = [...d.piezas].sort((a, b) => a.z - b.z);
  g.save();
  g.imageSmoothingEnabled = false;
  for (const p of piezas) {
    if (ocultas.has(p.id) || op.ocultar?.has(p.id)) continue;
    const h = w[p.hueso];
    if (!h) continue;
    g.save();
    if (op.solo && op.solo !== p.id) g.globalAlpha = 0.25;
    g.translate(Math.round(h.x), Math.round(h.y));
    const giro = h.a - p.rot0;
    if (Math.abs(giro) > 1e-3) g.rotate(giro);
    g.drawImage(lienzoPieza(p, paleta), -p.px, -p.py);
    g.restore();
  }
  g.restore();
}

/* ---------- Del estado del luchador a la animación ---------- */

const ALIAS: Record<string, string> = {
  aterrizaje: "presalto", tech: "presalto", levantar: "presalto",
  esquiva: "rodar", esquivaAire: "rodar", paralizado: "aturdido", rebote: "aturdido", girar: "quieto",
};

/* Qué animación y qué fotograma corresponden al luchador ahora */
export function animacionDe(d: ArteDatos, l: Luchador, tick: number): [string, number] {
  const A = d.animaciones;
  if (l.estado === "ataque" && l.golpe) {
    const id = A[l.golpe] ? l.golpe : l.golpe.replace(/_[lf]$/, "");
    return [A[id] ? id : "quieto", l.golpeT];
  }
  if (l.estado === "caminar" || l.estado === "correr") {
    const an = A[l.estado];
    const ciclo = an?.total || 46;
    return [an ? l.estado : "quieto", ((((l.x / U) * l.dir) % ciclo) + ciclo) % ciclo];
  }
  if (l.suelo < 0 && (l.estado === "aire" || l.estado === "quieto")) return [l.vy + l.iy > 0 ? "aire_cae" : "aire_sube", tick];
  if (l.estado === "quieto") {
    // esperas: tras un rato quieta, alterna sus animaciones de espera (como el arte por código)
    const c = l.t % 420, cual = Math.floor(l.t / 420) % 2;
    if (c >= 150 && c < 174 && A.espera_golpecitos) return ["espera_golpecitos", c - 150];
    if (c >= 300 && cual === 0 && A.espera_calada && c - 300 < A.espera_calada.total) return ["espera_calada", c - 300];
    if (c >= 300 && cual === 1 && A.espera_cuello && c - 300 < A.espera_cuello.total) return ["espera_cuello", c - 300];
    return ["quieto", tick];
  }
  const id = A[l.estado] ? l.estado : ALIAS[l.estado] ?? "quieto";
  return [A[id] ? id : "quieto", l.estado === "agarrado" || l.estado === "guardiaRota" ? tick : l.t];
}

/* El arte de un personaje hecho con el editor, con la misma forma que el arte por código */
export function arteDeEsqueleto(d: ArteDatos) {
  return {
    ANCHO: d.ancho, ALTO: d.alto, OX: d.ox, OY: d.oy,
    dibujar(g: CanvasRenderingContext2D, l: Luchador, _golpe: Golpe | null, tick: number, paleta: number): void {
      const [id, t] = animacionDe(d, l, tick);
      const m = muestrear(d.animaciones[id], t);
      dibujarPose(g, d, m.pose, m.ocultas, { paleta });
    },
    retrato(g: CanvasRenderingContext2D, paleta: number, tick: number): void {
      const m = muestrear(d.animaciones.quieto, tick);
      g.save();
      g.translate(-d.ox + 12, -d.oy + 74);
      dibujarPose(g, d, m.pose, m.ocultas, { paleta });
      g.restore();
    },
    giro(l: Luchador, _golpe: Golpe | null): number {
      if (l.estado !== "ataque") return 0;
      const [id, t] = animacionDe(d, l, 0);
      return muestrear(d.animaciones[id], t).giro;
    },
  };
}
