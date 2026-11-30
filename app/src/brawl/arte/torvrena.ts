/* Brawl: arte de Torvrena en pixel art procedural (referencias en docs/juego-de-pelea.md).
   Mujer enorme y musculosa, malhumorada, orejas de gato, coletas con lazos, ropa de sirvienta,
   un puro en la boca y una hachuela de carnicero. Los arpones que le quedan se ven a la espalda.
   Mira hacia +x; el dibujo de la escena lo refleja. Los pies están en (OX, OY) del lienzo. */
import type { Golpe, IdGolpe, Luchador } from "../sim/tipos.ts";
import { U } from "../sim/cfg.ts";
import { alcance, disco, ik, linea, mezclar, mezclarV, poligono, rect, suave } from "./pixel.ts";
import type { V } from "./pixel.ts";

export const ANCHO = 128, ALTO = 112, OX = 64, OY = 104;

interface Pose {
  cad: V;          // cadera (desde los pies)
  hom: V;          // hombros, relativos a la cadera
  md: V; mt: V;    // mano delantera (hachuela) y trasera
  pd: V; pt: V;    // pie delantero y trasero
  hacha: number;   // ángulo de la hachuela: 0 adelante, +π/2 abajo, -π/2 arriba
  cab: number;     // la cabeza baja (+) o sube (-)
  falda: number;   // vuelo de la falda hacia atrás
  ojos: number;    // 0 entornados, 1 cerrados, 2 atentos
  arpon: number;   // 1: lleva un arpón en la mano trasera
}

const BASE: Pose = { cad: [0, -24], hom: [2, -22], md: [13, -27], mt: [-9, -28], pd: [6, 0], pt: [-7, 0], hacha: 1.15, cab: 0, falda: 0, ojos: 0, arpon: 0 };
const AIRE: Pose = { ...BASE, cad: [0, -26], pd: [6, -7], pt: [-6, -4], md: [12, -33], hacha: -0.5, falda: 2 };
const con = (b: Pose, p: Partial<Pose>): Pose => ({ ...b, ...p });

function mix(a: Pose, b: Pose, k: number): Pose {
  return {
    cad: mezclarV(a.cad, b.cad, k), hom: mezclarV(a.hom, b.hom, k), md: mezclarV(a.md, b.md, k), mt: mezclarV(a.mt, b.mt, k),
    pd: mezclarV(a.pd, b.pd, k), pt: mezclarV(a.pt, b.pt, k), hacha: mezclar(a.hacha, b.hacha, k), cab: mezclar(a.cab, b.cab, k),
    falda: mezclar(a.falda, b.falda, k), ojos: k < 0.5 ? a.ojos : b.ojos, arpon: k < 0.5 ? a.arpon : b.arpon,
  };
}

/* Para cada golpe: la pose de preparación y la del impacto (la recuperación vuelve a la base) */
const GOLPES: Partial<Record<IdGolpe, { prep: Partial<Pose>; act: Partial<Pose> }>> = {
  ligero: { prep: { md: [7, -33], hacha: -0.5 }, act: { md: [21, -35], hacha: 0.25, hom: [4, -22] } },
  medio: { prep: { md: [-7, -37], hacha: -2.6, hom: [-1, -22] }, act: { md: [23, -34], hacha: 0.05, hom: [5, -21], pd: [10, 0] } },
  fuerte: { prep: { md: [-3, -60], hacha: -2.4, hom: [-3, -22], cad: [-2, -24] }, act: { md: [21, -26], hacha: 1.0, hom: [6, -19], cad: [3, -21], pd: [13, 0], falda: 3 } },
  ligero_abajo: { prep: { pd: [9, -7], cad: [-1, -23] }, act: { pd: [22, -9], cad: [-3, -23], hom: [-3, -22], falda: -3 } },
  medio_abajo: { prep: { cad: [0, -16], hom: [4, -18], md: [-3, -18], hacha: -2.8, pd: [9, 0], pt: [-9, 0] }, act: { cad: [1, -15], hom: [7, -17], md: [25, -9], hacha: 0.25, pd: [11, 0], pt: [-10, 0] } },
  fuerte_abajo: { prep: { md: [0, -58], hacha: -2.2, hom: [-2, -22] }, act: { md: [22, -12], hacha: 1.45, cad: [3, -18], hom: [7, -17], pd: [13, 0], pt: [-9, 0] } },
  antiaereo: { prep: { cad: [0, -18], hom: [3, -19], md: [9, -13], hacha: 2.6 }, act: { cad: [0, -27], hom: [1, -23], md: [7, -63], hacha: -1.45, pd: [5, -3], pt: [-6, 0] } },
  carrera: { prep: { hom: [5, -21], cad: [2, -23] }, act: { hom: [9, -19], cad: [4, -22], md: [7, -24], hacha: 1.8, mt: [11, -31], pd: [14, 0], pt: [-12, 0], falda: 4 } },
  ligero_aire: { prep: { md: [-6, -44], hacha: -2.2 }, act: { md: [15, -46], hacha: -1.0, pd: [9, -11], pt: [-7, -6] } },
  medio_aire: { prep: { md: [-7, -41], hacha: -2.6 }, act: { md: [23, -40], hacha: 0.2, hom: [5, -21] } },
  fuerte_aire: { prep: { md: [-3, -63], hacha: -2.4, hom: [-3, -22] }, act: { md: [22, -32], hacha: 0.85, hom: [6, -20] } },
  abajo_aire: { prep: { pd: [6, -12], pt: [-4, -10], cad: [0, -27] }, act: { pd: [3, 5], pt: [-3, 5], cad: [0, -25], md: [11, -42], hacha: -1.2, mt: [-10, -42] } },
  esp_neutral: { prep: { mt: [-14, -46], arpon: 1, hom: [-3, -22], md: [10, -24] }, act: { mt: [22, -44], arpon: 0, hom: [5, -21], pd: [11, 0] } },
  esp_alt: { prep: { md: [21, -38], mt: [18, -37] }, act: { md: [-4, -33], mt: [-9, -31], hom: [-5, -22], cad: [-3, -24], pt: [-10, 0] } },
  esp_lado: { prep: { mt: [9, -50], hom: [4, -21], ojos: 2 }, act: { mt: [10, -53], hom: [6, -20], ojos: 2, cab: 1 } },
  esp_arriba: { prep: { mt: [-6, -30], arpon: 1 }, act: { mt: [13, -66], arpon: 0, cad: [0, -25] } },
  esp_abajo: { prep: { cad: [0, -15], hom: [5, -16], mt: [12, -10] }, act: { cad: [0, -14], hom: [6, -15], mt: [17, -3], md: [11, -16], hacha: 1.9 } },
  agarre: { prep: { md: [9, -30], mt: [6, -28] }, act: { md: [23, -34], mt: [21, -30], hom: [6, -21], pd: [10, 0] } },
  lanzar_adelante: { prep: { md: [-6, -40], mt: [-8, -36], hom: [-3, -22] }, act: { md: [24, -38], mt: [22, -36], hom: [7, -21], pd: [12, 0] } },
  lanzar_atras: { prep: { md: [16, -34], mt: [14, -32] }, act: { md: [-20, -52], mt: [-18, -50], hom: [-6, -22], cad: [-2, -24] } },
  lanzar_arriba: { prep: { md: [12, -18], mt: [10, -18], cad: [0, -19] }, act: { md: [8, -66], mt: [4, -64], cad: [0, -26] } },
  lanzar_abajo: { prep: { md: [6, -60], mt: [2, -60] }, act: { md: [19, -6], mt: [15, -6], cad: [2, -16], hom: [8, -16], pd: [12, 0] } },
  levantarse: { prep: { cad: [0, -9], hom: [-8, -12], pd: [12, 0] }, act: { cad: [0, -12], hom: [-3, -16], md: [26, -6], hacha: 0.3, pd: [14, -3] } },
};
const TICK_KIT: Partial<Record<IdGolpe, number>> = { esp_alt: 6, esp_lado: 12, esp_arriba: 8, esp_abajo: 14 };

function ventana(id: IdGolpe, g: Golpe): [number, number] {
  if (g.cajas.length) return [Math.min(...g.cajas.map((c) => c.ini)), Math.max(...g.cajas.map((c) => c.fin))];
  const t = g.proyectil?.t ?? g.lanzamiento?.t ?? TICK_KIT[id] ?? Math.round(g.total * 0.4);
  return [t, t + 6];
}

/* Pose de un golpe en el tick t: preparación, impacto y recuperación */
function poseGolpe(base: Pose, id: IdGolpe, g: Golpe, t: number): Pose {
  if (id === "definitiva") {
    const tirar = GOLPES.esp_alt!, lanza = GOLPES.esp_neutral!, hacha = GOLPES.fuerte!;
    if (t < 10) return mix(base, con(base, lanza.prep), suave(t / 10));
    if (t < 36) return con(base, lanza.act);
    if (t < 44) return mix(con(base, tirar.prep), con(base, tirar.act), suave((t - 36) / 8));
    if (t < 46) return con(base, hacha.prep);
    if (t <= 50) return con(base, hacha.act);
    return mix(con(base, hacha.act), base, suave((t - 50) / (g.total - 50)));
  }
  const k = GOLPES[id];
  if (!k) return base;
  const prep = con(base, k.prep), act = con(base, k.act);
  const [ini, fin] = ventana(id, g);
  if (t < ini) return mix(base, prep, suave(t / Math.max(1, ini)));
  if (t <= fin) return mix(prep, act, Math.min(1, (t - ini + 1) / 2));
  return mix(act, base, suave((t - fin) / Math.max(1, g.total - fin)));
}

function pose(l: Luchador, g: Golpe | null, tick: number): Pose {
  const suelo = l.suelo >= 0;
  const respira = Math.round(Math.sin(tick / 26) * 0.6);
  let b = con(BASE, { cad: [0, -24 + (respira > 0 ? 1 : 0)] });
  if (!suelo) b = l.vy + l.iy > 0 ? con(AIRE, { pd: [6, -2], pt: [-6, -2], mt: [-12, -40], falda: -2, md: [13, -36] }) : AIRE;
  switch (l.estado) {
    case "caminar": case "correr": {
      const corre = l.estado === "correr";
      const f = ((l.x / U) / (corre ? 30 : 22)) * Math.PI * 2;
      const amp = corre ? 10 : 6, alza = corre ? 4 : 2;
      return con(b, {
        pd: [2 + Math.sin(f) * amp, -Math.max(0, Math.cos(f)) * alza], pt: [-2 - Math.sin(f) * amp, -Math.max(0, -Math.cos(f)) * alza],
        cad: [corre ? 3 : 0, (corre ? -23 : -24) + (Math.abs(Math.sin(f)) > 0.7 ? -1 : 0)], hom: [corre ? 6 : 2, corre ? -21 : -22],
        md: [12 - Math.sin(f) * (corre ? 5 : 3), corre ? -25 : -27], mt: [-8 + Math.sin(f) * (corre ? 6 : 3), corre ? -31 : -28],
        falda: corre ? 4 : 1 + Math.sin(f),
      });
    }
    case "agachado": return con(b, { cad: [0, -16], hom: [3, -18], pd: [9, 0], pt: [-9, 0], md: [15, -17], mt: [-6, -18] });
    case "presalto": case "aterrizaje": case "tech": case "levantar":
      return con(b, { cad: [0, -19], hom: [3, -20], pd: [8, 0], pt: [-8, 0], md: [14, -22], falda: -1 });
    case "guardia": return con(b, { md: [11, -39], hacha: -1.55, mt: [9, -33], cad: [-1, -23], hom: [1, -22] });
    case "guardiaRota": return con(b, { md: [9, -16], hacha: 1.7, mt: [-6, -16], hom: [-1, -21 + ((tick >> 3) & 1)], ojos: 1, cab: 1 });
    case "rodar": case "esquiva": case "esquivaAire":
      return con(b, { cad: [0, -15], hom: [7, -11], md: [10, -12], mt: [4, -10], pd: [5, -2], pt: [-5, -1], hacha: 2.4 });
    case "aturdido": case "paralizado": case "rebote":
      return con(b, { hom: [-6, -20], md: [8, -15], hacha: 1.8, mt: [-15, -31], ojos: 1, cab: -1, falda: 3 });
    case "tumbado":
      return con(b, { cad: [0, -6], hom: [-21, 2], md: [-6, -4], mt: [-16, -2], pd: [21, 0], pt: [17, 0], hacha: 0.3, ojos: 1 });
    case "agarrado":
      return con(b, { md: [3, -26 + (tick & 1)], mt: [-3, -26], hom: [-2, -22], ojos: 1 });
    case "agarrando":
      return con(b, { md: [19, -36], mt: [17, -31], hom: [5, -21], pd: [9, 0] });
    case "indefenso":
      return con(AIRE, { md: [10, -52], mt: [-8, -54], hacha: -1.2, pd: [5, -3], pt: [-6, -1] });
    case "ataque": {
      if (!g || !l.golpe) return b;
      const p = poseGolpe(b, l.golpe, g, l.golpeT);
      if (l.carga > 0) p.md = [p.md[0] + ((tick & 2) ? 1 : 0), p.md[1]];
      return p;
    }
    default: return b;
  }
}

/* ---------- Colores ---------- */

const PIEL = "#b07a55", PIEL_S = "#8a5a3c", PIEL_L = "#c99470";
const PELO = "#3a2620", PELO_L = "#5a3a2c";
const BLANCO = "#ece6da", BLANCO_S = "#b9b0a2";
const METAL = "#c9ced6", METAL_S = "#7f8794", MADERA = "#6b4a2e", ORO = "#d8b24a";
const PURO = "#6b3f22", BRASA = "#ff8a3a", BOTA = "#1a1820", MEDIA = "#2a2732", OJO = "#140c08";
export const PALETAS = [
  { vestido: "#1d1b24", sombra: "#121018", luz: "#38343f", lazo: "#e88aa8", lazoS: "#b95f7d" },
  { vestido: "#1c2a44", sombra: "#121b2e", luz: "#2f4466", lazo: "#9ad0ff", lazoS: "#5f93c0" },
  { vestido: "#3d1a24", sombra: "#280f17", luz: "#5a2a36", lazo: "#ffd27a", lazoS: "#c49a48" },
  { vestido: "#1f3324", sombra: "#132218", luz: "#33503a", lazo: "#c8f0a0", lazoS: "#8fb86a" },
];

/* ---------- Dibujo ---------- */

export function dibujar(g: CanvasRenderingContext2D, l: Luchador, golpe: Golpe | null, tick: number, paleta: number): void {
  const P = pose(l, golpe, tick);
  const pal = PALETAS[paleta % PALETAS.length];
  const C: V = [OX + P.cad[0], OY + P.cad[1]];
  const S: V = [C[0] + P.hom[0], C[1] + P.hom[1]];
  let ux = S[0] - C[0], uy = S[1] - C[1];
  const largo = Math.hypot(ux, uy) || 1; ux /= largo; uy /= largo;   // eje cadera → hombros
  const nx = -uy, ny = ux;                                            // perpendicular hacia delante
  const sobre = (p: V, a: number, n: number): V => [p[0] + ux * a + nx * n, p[1] + uy * a + ny * n];
  const vaiven = Math.sin(tick / 15) * 1.5;
  const H: V = sobre(S, 9 + P.cab * -1, 1);                           // centro de la cabeza

  // arpones que le quedan, a la espalda
  const arpones = l.recursos.arpones ?? 0;
  for (let i = 0; i < arpones; i++) {
    const r0 = sobre(S, -6 + i * 2, -8 - i), r1 = sobre(S, 14 + i * 2, -14 - i * 2);
    linea(g, r0[0], r0[1], r1[0], r1[1], MADERA, 2);
    rect(g, r1[0] - 1, r1[1] - 2, 3, 3, METAL);
  }
  // coletas (detrás)
  for (const [dx, dy] of [[-8, 0], [-5, 2]]) {
    const raiz: V = [H[0] + dx, H[1] - 5 + dy];
    const punta: V = [raiz[0] - 5 - P.falda * 0.6 + vaiven, raiz[1] + 20];
    linea(g, raiz[0], raiz[1], punta[0], punta[1], PELO, 4);
    linea(g, raiz[0] + 1, raiz[1] + 2, punta[0] + 1, punta[1] - 2, PELO_L, 1);
    rect(g, raiz[0] - 2, raiz[1] - 1, 5, 3, pal.lazo);
  }
  // pelo largo de detrás
  rect(g, H[0] - 9, H[1] - 7, 8, 22, PELO);

  // brazo trasero
  const hT = sobre(S, -2, -7);
  const mT = alcance(hT, [OX + P.mt[0], OY + P.mt[1]], 19.5);
  const cT = ik(hT, mT, 10, 10, 1);
  linea(g, hT[0], hT[1], cT[0], cT[1], pal.sombra, 6);
  linea(g, cT[0], cT[1], mT[0], mT[1], PIEL_S, 5);
  disco(g, mT[0], mT[1], 2, PIEL_S);
  if (P.arpon) { linea(g, mT[0] - 10, mT[1] + 2, mT[0] + 10, mT[1] - 2, MADERA, 2); rect(g, mT[0] + 9, mT[1] - 4, 4, 3, METAL); }

  // piernas
  const caderaT = sobre(C, -1, -4), caderaD = sobre(C, -1, 4);
  const pieT: V = [OX + P.pt[0], OY + P.pt[1]], pieD: V = [OX + P.pd[0], OY + P.pd[1]];
  const rT = ik(caderaT, alcance(caderaT, pieT, 25), 13, 12, -1);
  const aT = alcance(caderaT, pieT, 25);
  linea(g, caderaT[0], caderaT[1], rT[0], rT[1], MEDIA, 6);
  linea(g, rT[0], rT[1], aT[0], aT[1] - 2, MEDIA, 5);
  rect(g, aT[0] - 3, aT[1] - 3, 8, 3, BOTA);

  // falda con volantes y delantal
  const pieMedio: V = [(pieT[0] + pieD[0]) / 2, (pieT[1] + pieD[1]) / 2];
  let fx = pieMedio[0] - C[0], fy = pieMedio[1] - C[1];
  const fl = Math.hypot(fx, fy) || 1; fx /= fl; fy /= fl;
  const fnx = -fy, fny = fx;
  const enF = (a: number, n: number): V => [C[0] + fx * a + fnx * n - P.falda * (a / 13), C[1] + fy * a + fny * n];
  poligono(g, [enF(0, -8), enF(0, 8), enF(13, 15), enF(13, -15)], pal.vestido);
  poligono(g, [enF(0, -8), enF(0, -3), enF(13, -6), enF(13, -15)], pal.sombra);
  for (let i = -15; i <= 15; i += 2) { const p = enF(13, i); rect(g, p[0], p[1] - 1, 2, 2, BLANCO); }
  poligono(g, [enF(0, -1), enF(0, 9), enF(11, 13), enF(11, 1)], BLANCO);
  for (let i = 1; i <= 13; i += 2) { const p = enF(11, i); rect(g, p[0], p[1], 1, 1, BLANCO_S); }

  // pierna delantera
  const aD = alcance(caderaD, pieD, 25);
  const rD = ik(caderaD, aD, 13, 12, -1);
  linea(g, caderaD[0], caderaD[1], rD[0], rD[1], MEDIA, 6);
  linea(g, rD[0], rD[1], aD[0], aD[1] - 2, MEDIA, 5);
  rect(g, aD[0] - 3, aD[1] - 3, 9, 3, BOTA);
  rect(g, aD[0] + 3, aD[1] - 3, 2, 1, "#3a3646");

  // torso: hombros anchos, corsé con botones
  poligono(g, [sobre(S, 0, 11), sobre(S, 0, -11), sobre(C, 0, -7.5), sobre(C, 0, 7.5)], pal.vestido);
  poligono(g, [sobre(S, 0, -11), sobre(S, 0, -6), sobre(C, 0, -4), sobre(C, 0, -7.5)], pal.sombra);
  poligono(g, [sobre(S, -9, 7), sobre(S, -9, -2), sobre(C, 0, -3), sobre(C, 0, 6)], pal.luz);
  for (let i = 0; i < 3; i++) { const b = sobre(S, -11 - i * 4, 3); rect(g, b[0], b[1], 2, 2, BLANCO_S); }
  disco(g, ...sobre(S, 0, -7), 4, pal.luz);       // manga abullonada de atrás

  // cuello, cabeza, orejas, cofia y puro
  const cuello = sobre(S, 2, 1);
  rect(g, cuello[0] - 5, cuello[1] - 1, 11, 3, BLANCO);
  // cara de tres cuartos: frente, mejillas y una mandíbula cuadrada, sin hocico
  const hx = Math.round(H[0]), hy = Math.round(H[1]);
  rect(g, hx - 5, hy - 6, 12, 12, PIEL);
  rect(g, hx - 4, hy + 6, 10, 2, PIEL);                             // mandíbula cuadrada
  rect(g, hx - 5, hy - 6, 2, 13, PIEL_S);                           // lado en sombra
  rect(g, hx - 3, hy + 7, 8, 1, PIEL_S);
  rect(g, hx + 4, hy + 1, 2, 2, PIEL_L);                            // pómulo
  rect(g, hx + 7, hy, 1, 3, PIEL);                                  // nariz
  rect(g, hx + 7, hy + 2, 1, 1, PIEL_S);
  // pelo: masa de arriba, flequillo recto y mechones a los lados
  rect(g, hx - 7, hy - 11, 15, 6, PELO);
  for (let i = 0; i < 13; i += 2) rect(g, hx - 5 + i, hy - 5, 2, 1 + ((i >> 1) % 2), PELO);
  rect(g, hx - 8, hy - 7, 4, 16, PELO);                             // mechón de atrás
  rect(g, hx + 7, hy - 7, 2, 6, PELO);                              // mechón de delante
  rect(g, hx - 6, hy - 10, 6, 1, PELO_L);
  // orejas de gato con el interior rosado
  poligono(g, [[hx - 8, hy - 10], [hx - 2, hy - 10], [hx - 7, hy - 18]], PELO);
  poligono(g, [[hx - 6, hy - 11], [hx - 4, hy - 11], [hx - 6, hy - 15]], pal.lazoS);
  poligono(g, [[hx + 2, hy - 10], [hx + 8, hy - 10], [hx + 6, hy - 18]], PELO);
  poligono(g, [[hx + 4, hy - 11], [hx + 6, hy - 11], [hx + 6, hy - 15]], pal.lazoS);
  // cofia de volantes
  rect(g, hx - 5, hy - 12, 11, 2, BLANCO);
  for (let i = -5; i < 6; i += 2) rect(g, hx + i, hy - 13, 1, 1, BLANCO);
  rect(g, hx - 5, hy - 11, 11, 1, BLANCO_S);
  // dos ojos entornados y cejas de enfado
  const oy = hy - 1;
  for (const [ox, w] of [[hx - 2, 2], [hx + 3, 3]] as [number, number][]) {
    if (P.ojos === 1) rect(g, ox, oy, w, 1, OJO);
    else {
      rect(g, ox, oy, w, P.ojos === 2 ? 2 : 1, OJO);
      rect(g, ox, oy - 1, w, 1, PIEL_S);
    }
  }
  linea(g, hx - 3, oy - 3, hx, oy - 2, PELO, 1);
  linea(g, hx + 2, oy - 2, hx + 6, oy - 4, PELO, 1);
  rect(g, hx + 1, hy + 4, 4, 1, PIEL_S);                            // boca torcida
  // puro en la comisura
  linea(g, hx + 4, hy + 4, hx + 10, hy + 6, PURO, 2);
  rect(g, hx + 10, hy + 6, 2, 2, BRASA);
  const humo = (tick >> 2) % 14;
  rect(g, hx + 11 + (humo >> 2), hy + 4 - humo, 1, 1, "#9a96a0");
  rect(g, hx + 12 - ((humo + 7) >> 3), hy + 4 - ((humo + 7) % 14), 2, 1, "#7a7680");
  // lazo y cascabel
  // lazo pequeño bajo el cuello blanco (dos lazadas y el nudo) y cascabel
  const lz: V = [Math.round(cuello[0]) + 1, Math.round(cuello[1]) + 2];
  rect(g, lz[0] - 3, lz[1] - 1, 2, 3, pal.lazo);
  rect(g, lz[0] + 2, lz[1] - 1, 2, 3, pal.lazo);
  rect(g, lz[0] - 1, lz[1], 3, 1, pal.lazoS);
  rect(g, lz[0], lz[1] + 1, 1, 2, ORO);

  // brazo delantero y hachuela
  const hD = sobre(S, -2, 7);
  const mD = alcance(hD, [OX + P.md[0], OY + P.md[1]], 19.5);
  const cD = ik(hD, mD, 10, 10, 1);
  disco(g, hD[0], hD[1], 4, pal.luz);
  linea(g, hD[0], hD[1], cD[0], cD[1], pal.vestido, 6);
  linea(g, cD[0], cD[1], mD[0], mD[1], PIEL, 5);
  linea(g, cD[0], cD[1] + 1, mD[0], mD[1] + 1, PIEL_S, 1);
  const dx = Math.cos(P.hacha), dy = Math.sin(P.hacha);
  const fin: V = [mD[0] + dx * 15, mD[1] + dy * 15];
  linea(g, mD[0] - dx * 2, mD[1] - dy * 2, fin[0], fin[1], MADERA, 2);
  const px = -dy, py = dx;                                         // la hoja sale hacia este lado
  poligono(g, [[fin[0] - dx * 5, fin[1] - dy * 5], [fin[0] + dx * 1, fin[1] + dy * 1], [fin[0] + dx * 2 + px * 9, fin[1] + dy * 2 + py * 9], [fin[0] - dx * 8 + px * 9, fin[1] - dy * 8 + py * 9]], METAL);
  linea(g, fin[0] + dx * 2 + px * 9, fin[1] + dy * 2 + py * 9, fin[0] - dx * 8 + px * 9, fin[1] - dy * 8 + py * 9, "#eef2f6", 1);
  linea(g, fin[0] - dx * 5, fin[1] - dy * 5, fin[0] + dx, fin[1] + dy, METAL_S, 1);
  rect(g, cD[0] - 1, cD[1] + 3, 3, 2, BLANCO);                     // puño blanco
  disco(g, mD[0], mD[1], 2, PIEL);
}

/* Retrato de busto para el marcador (32×32): la cabeza y los hombros, mirando a la derecha */
export function retrato(g: CanvasRenderingContext2D, paleta: number, tick: number): void {
  const falso = { estado: "quieto", x: 0, y: 0, vy: 0, iy: 0, suelo: 0, recursos: {}, golpe: null, golpeT: 0, carga: 0, dir: 1 } as unknown as Luchador;
  g.save();
  g.translate(-OX + 12, -OY + 74);
  dibujar(g, falso, null, tick, paleta);
  g.restore();
}
