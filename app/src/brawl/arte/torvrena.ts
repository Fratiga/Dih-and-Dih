/* Brawl: arte de Torvrena en pixel art procedural (referencias en docs/juego-de-pelea.md).
   Mujer enorme y musculosa, malhumorada, orejas de gato, coletas con lazos, ropa de sirvienta,
   un puro en la boca y una hachuela de carnicero. Los arpones que le quedan se ven a la espalda.
   Mira hacia +x; el dibujo de la escena lo refleja. Los pies están en (OX, OY) del lienzo. */
import type { Golpe, IdGolpe, Luchador } from "../sim/tipos.ts";
import { U } from "../sim/cfg.ts";
import { alcance, disco, ik, linea, mezclar, mezclarV, poligono, rect, suave } from "./pixel.ts";
import type { V } from "./pixel.ts";

export const ANCHO = 128, ALTO = 112, OX = 64, OY = 104;

export interface Pose {
  cad: V;          // cadera (desde los pies)
  hom: V;          // hombros, relativos a la cadera
  md: V; mt: V;    // mano delantera (hachuela) y trasera
  pd: V; pt: V;    // pie delantero y trasero
  hacha: number;   // ángulo de la hachuela: 0 adelante, +π/2 abajo, -π/2 arriba
  cab: number;     // la cabeza baja (+) o sube (-)
  falda: number;   // vuelo de la falda hacia atrás
  ojos: number;    // 0 entornados, 1 cerrados, 2 atentos
  arpon: number;   // 1: lleva un arpón en la mano trasera
  hoja: number;    // 1: en la mano, delante; -1: apoyada en el hombro, por detrás del cuerpo
  codo: V;         // codo delantero fijado a mano (la cinemática inversa no da «brazo colgando y mano al hombro»)
  codoK: number;   // 0: codo por cinemática inversa; 1: el codo fijado
  cabX: number;    // la cabeza se inclina adelante (+) o atrás (-)
  humo: number;    // ticks desde que suelta la bocanada (0: nada)
  brasa: number;   // 1: está dando una calada y la brasa se aviva
  cruje: number;   // ticks desde el último crujido del cuello (0: nada)
  cabGiro: number; // la cabeza se inclina sobre el cuello (radianes; + hacia delante y abajo)
  curva: number;   // la columna se dobla: + el pecho se echa hacia delante sobre la cadera, - se arquea hacia atrás
  giro: number;    // giro de hombros en profundidad (-1 a 1): + el hombro de delante avanza (al soltar un golpe)
  estira: number;  // largo de los brazos (1 normal; más en los fotogramas de estirón de los golpes rápidos)
  smear: number;   // 1: fotograma de estirón (la hachuela se alarga por la velocidad)
  manoT: number;   // mano trasera: 0 puño, 1 abierta
  puntaD: number; puntaT: number;   // ángulo de cada pie (+ punta hacia abajo)
}

// En guardia: la hachuela apoyada en el hombro, la otra mano en la cadera, piernas abiertas y la barbilla alta
export const BASE: Pose = { cad: [0, -24], hom: [-1, -22], md: [11, -42], mt: [-8, -27], pd: [9, 0], pt: [-9, 0], hacha: -2.75, cab: -1, falda: 0, ojos: 0, arpon: 0, hoja: -1, cabX: 0, humo: 0, brasa: 0, cruje: 0, codo: [15, -34], codoK: 1, cabGiro: 0, curva: 0, giro: 0.1, estira: 1, smear: 0, manoT: 0, puntaD: 0, puntaT: 0 };
const AIRE: Pose = { ...BASE, cad: [0, -26], pd: [6, -7], pt: [-6, -4], md: [12, -33], hacha: -0.5, falda: 2, hoja: 1, cab: 0, codoK: 0, puntaD: 0.5, puntaT: 0.6 };
const con = (b: Pose, p: Partial<Pose>): Pose => ({ ...b, ...p });
// guardia de combate tras golpear: codo doblado y bajo, antebrazo adelante a la altura del pecho, hachuela alzada
// con la hoja hacia el rival, algo agachada y con el peso delante
const COLGANDO: Partial<Pose> = { md: [17, -37], hacha: -0.95, hoja: 1, codoK: 1, codo: [4, -31], giro: 0.25, curva: 0.12, cad: [1, -23], hom: [1, -22], pd: [10, 0], pt: [-9, 0], mt: [-6, -30], manoT: 0 };
const SUBIR = 12;                                                   // fotogramas para subirse la hachuela al hombro
const EN_GUARDIA = 90;                                              // tras un golpe, fotogramas con la hachuela en la mano antes de subirla
/* Último fotograma en que cada luchadora llevaba la hachuela en la mano (solo para el dibujo) */
const enMano = new WeakMap<Luchador, number>();

function mix(a: Pose, b: Pose, k: number, corto = false): Pose {
  let hb = b.hacha;
  if (corto) { while (hb - a.hacha > Math.PI) hb -= 2 * Math.PI; while (hb - a.hacha < -Math.PI) hb += 2 * Math.PI; }
  b = hb === b.hacha ? b : { ...b, hacha: hb };
  return {
    cad: mezclarV(a.cad, b.cad, k), hom: mezclarV(a.hom, b.hom, k), md: mezclarV(a.md, b.md, k), mt: mezclarV(a.mt, b.mt, k),
    pd: mezclarV(a.pd, b.pd, k), pt: mezclarV(a.pt, b.pt, k), hacha: mezclar(a.hacha, b.hacha, k), cab: mezclar(a.cab, b.cab, k),
    falda: mezclar(a.falda, b.falda, k), cabX: mezclar(a.cabX, b.cabX, k), codo: mezclarV(a.codo, b.codo, k), codoK: mezclar(a.codoK, b.codoK, k), cabGiro: mezclar(a.cabGiro, b.cabGiro, k),
    curva: mezclar(a.curva, b.curva, k), giro: mezclar(a.giro, b.giro, k), estira: mezclar(a.estira, b.estira, k), smear: k < 0.5 ? a.smear : b.smear,
    manoT: mezclar(a.manoT, b.manoT, k), puntaD: mezclar(a.puntaD, b.puntaD, k), puntaT: mezclar(a.puntaT, b.puntaT, k), humo: k < 0.5 ? a.humo : b.humo,
    brasa: k < 0.5 ? a.brasa : b.brasa, cruje: k < 0.5 ? a.cruje : b.cruje, ojos: k < 0.5 ? a.ojos : b.ojos, arpon: k < 0.5 ? a.arpon : b.arpon, hoja: k < 0.55 ? a.hoja : b.hoja,
  };
}

/* Para cada golpe: la pose de preparación y la del impacto (la recuperación vuelve a la base) */
const GOLPES: Partial<Record<IdGolpe, { prep: Partial<Pose>; act: Partial<Pose> }>> = {
  ligero: { prep: { md: [7, -30], hacha: 1.0 }, act: { md: [21, -35], hacha: 0.25, hom: [4, -22] } },
  medio: { prep: { md: [-6, -30], hacha: 3.0, hom: [-2, -22] }, act: { md: [23, -34], hacha: 0.05, hom: [5, -21], pd: [10, 0] } },
  fuerte: { prep: { md: [-3, -60], hacha: -2.4, hom: [-3, -22], cad: [-2, -24] }, act: { md: [21, -26], hacha: 1.0, hom: [6, -19], cad: [3, -21], pd: [13, 0], falda: 3 } },
  ligero_abajo: { prep: { pd: [9, -7], cad: [-1, -23] }, act: { pd: [22, -9], cad: [-3, -23], hom: [-3, -22], falda: -3 } },
  medio_abajo: { prep: { cad: [0, -16], hom: [4, -18], md: [-3, -20], hacha: 3.0, pd: [9, 0], pt: [-9, 0] }, act: { cad: [1, -15], hom: [7, -17], md: [25, -14], hacha: -0.25, pd: [11, 0], pt: [-10, 0] } },
  fuerte_abajo: { prep: { md: [0, -58], hacha: -2.2, hom: [-2, -22] }, act: { md: [22, -19], hacha: 1.2, cad: [3, -18], hom: [7, -17], pd: [13, 0], pt: [-9, 0] } },
  antiaereo: { prep: { cad: [0, -18], hom: [3, -19], md: [9, -13], hacha: 2.6 }, act: { cad: [0, -27], hom: [1, -23], md: [7, -63], hacha: -1.45, pd: [5, -3], pt: [-6, 0] } },
  carrera: { prep: { hom: [5, -21], cad: [2, -23] }, act: { hom: [9, -19], cad: [4, -22], md: [7, -24], hacha: 1.8, mt: [11, -31], pd: [14, 0], pt: [-12, 0], falda: 4 } },
  // aéreos de Medio: barrido girando, voltereta con tajo, patada atrás, voltereta hacia atrás con arco y pisotón
  aire_neutro: { prep: { md: [-10, -36], hacha: 3.0, pd: [5, -10], pt: [-5, -8] }, act: { md: [22, -34], hacha: 0.05, pd: [5, -10], pt: [-5, -8], hom: [2, -22] } },
  aire_adelante: { prep: { md: [-3, -62], hacha: -2.4, hom: [-3, -22], pd: [6, -10], pt: [-4, -8] }, act: { md: [22, -30], hacha: 1.0, hom: [6, -20], pd: [4, -12], pt: [-10, -8] } },
  aire_atras: { prep: { pt: [-4, -16], hom: [3, -22], md: [12, -36], hacha: -0.6 }, act: { pt: [-25, -24], pd: [7, -9], hom: [7, -19], cad: [1, -26], md: [14, -38], hacha: -0.6, falda: -3 } },
  aire_arriba: { prep: { md: [13, -22], hacha: 2.6, cab: 0 }, act: { md: [-2, -64], hacha: -2.0, cab: -2, pd: [8, -14], pt: [-2, -14] } },
  aire_abajo: { prep: { pd: [6, -18], pt: [-4, -16], cad: [0, -29], md: [12, -48], hacha: -1.2 }, act: { pd: [4, 8], pt: [-2, 8], cad: [0, -24], md: [14, -48], hacha: -1.2, falda: -3 } },   // pisotón
  // especiales en el aire: arpón en picado, estudiar desde arriba (agachada en el aire, mano de visera), trampa lanzada hacia abajo
  esp_neutral_aire: { prep: { mt: [-14, -48], arpon: 1, hom: [-3, -22] }, act: { mt: [20, -20], arpon: 0, hom: [5, -20], pd: [6, -12], pt: [-8, -10] } },
  esp_lado_aire: { prep: { md: [12, -36], hacha: 0.2, ojos: 2, pd: [6, -14], pt: [-6, -12], cad: [0, -27] }, act: { md: [23, -44], hacha: -0.4, cabX: 2, ojos: 2, hom: [4, -21], pd: [6, -14], pt: [-6, -12], cad: [0, -27] } },   // señala a la presa
  esp_abajo_aire: { prep: { md: [2, -60], mt: [-2, -58], hacha: -1.57, hom: [-2, -22], pd: [6, -12], pt: [-6, -10] }, act: { md: [10, -14], mt: [8, -16], hacha: 1.57, hom: [6, -18], cad: [0, -27], pd: [6, -12], pt: [-6, -10] } },   // lanza la trampa
  // aéreos de Ligero: rápidos, con el cuerpo
  aire_neutro_l: { prep: { hom: [-3, -22], cabX: -2, cab: -2, cabGiro: -0.45 }, act: { hom: [8, -19], cabX: 3, cab: 1, ojos: 1, cabGiro: 0.3, md: [10, -34], hacha: 1.6, pd: [6, -9], pt: [-8, -6] } },   // cabezazo
  aire_adelante_l: { prep: { pd: [2, -14], cad: [-1, -27], hom: [-3, -22] }, act: { pd: [21, -24], pt: [-5, -4], hom: [-5, -21], cad: [-2, -27], md: [6, -40], hacha: -1.0 } },
  aire_atras_l: { prep: { mt: [-4, -32], hom: [3, -22] }, act: { mt: [-21, -40], hom: [5, -21], cab: -1, pt: [-4, -8] } },
  aire_arriba_l: { prep: { md: [12, -30], hacha: 0.2 }, act: { md: [6, -60], hacha: -1.57, cab: -1, pd: [5, -4], pt: [-4, -2] } },
  aire_abajo_l: { prep: { md: [12, -44], hacha: -1.57, pd: [6, -10], pt: [-6, -8] }, act: { md: [9, -10], hacha: -1.57, hom: [6, -18], cad: [0, -28], pd: [5, -14], pt: [-6, -12], cab: 1 } },   // pomo hacia abajo
  // aéreos de Fuerte: grandes y lentos
  aire_neutro_f: { prep: { md: [-10, -38], mt: [10, -38], arpon: 1, hacha: 3.0, pd: [5, -10], pt: [-5, -8] }, act: { md: [22, -34], mt: [-20, -34], arpon: 1, hacha: 0.05, pd: [5, -10], pt: [-5, -8] } },
  aire_adelante_f: { prep: { md: [-6, -64], mt: [-8, -62], hacha: -2.2, hom: [-5, -22], pt: [-14, -14], pd: [-2, -10] }, act: { md: [24, -24], mt: [22, -24], hacha: 1.2, hom: [8, -18], pt: [-16, -18], pd: [-8, -14] } },
  aire_atras_f: { prep: { md: [16, -36], hacha: -0.3, hom: [4, -22] }, act: { md: [-26, -40], hacha: 3.2, hom: [-6, -21], pt: [-8, -8], pd: [8, -10] } },
  aire_arriba_f: { prep: { md: [6, -30], mt: [4, -30], hacha: 1.15, cad: [0, -22], pd: [6, -10], pt: [-4, -10] }, act: { md: [3, -64], mt: [1, -62], hacha: -1.57, cad: [0, -28], pd: [3, 3], pt: [-3, 3], cab: -2 } },
  aire_abajo_f: { prep: { md: [0, -64], mt: [-2, -62], hacha: -1.57, pd: [6, -12], pt: [-8, -10] }, act: { md: [8, -2], mt: [6, -4], hacha: 1.57, pt: [-16, -18], pd: [-6, -14], hom: [6, -18], cad: [0, -28] } },
  esp_neutral: { prep: { mt: [-14, -46], arpon: 1, hom: [-3, -22], md: [10, -24] }, act: { mt: [22, -44], arpon: 0, hom: [5, -21], pd: [11, 0] } },
  // arpón de caza (solo al cancelar el fuerte, variante de prueba): el brazo libre ya viene atrás y latiguea hacia arriba
  esp_neutral_cadena: { prep: { mt: [-16, -42], arpon: 1, hom: [-2, -21], md: [14, -18] }, act: { mt: [22, -58], arpon: 0, hom: [5, -23], md: [12, -20], pd: [11, 0] } },
  esp_alt: { prep: { md: [21, -38], mt: [18, -37] }, act: { md: [-4, -33], mt: [-9, -31], hom: [-5, -22], cad: [-3, -24], pt: [-10, 0] } },
  esp_lado: { prep: { mt: [9, -50], hom: [4, -21], ojos: 2 }, act: { mt: [10, -53], hom: [6, -20], ojos: 2, cab: 1 } },
  esp_arriba: { prep: { mt: [-6, -30], arpon: 1 }, act: { mt: [13, -66], arpon: 0, cad: [0, -25] } },
  esp_abajo: { prep: { cad: [0, -15], hom: [5, -16], md: [12, -22], hacha: 1.4, mt: [12, -10] }, act: { cad: [0, -14], hom: [6, -15], md: [15, -14], hacha: 1.6, mt: [17, -3] } },
  agarre: { prep: { md: [9, -30], mt: [6, -28] }, act: { md: [23, -34], mt: [21, -30], hom: [6, -21], pd: [10, 0] } },
  lanzar_adelante: { prep: { md: [-6, -40], mt: [-8, -36], hom: [-3, -22] }, act: { md: [24, -38], mt: [22, -36], hom: [7, -21], pd: [12, 0] } },
  lanzar_atras: { prep: { md: [16, -34], mt: [14, -32] }, act: { md: [-20, -52], mt: [-18, -50], hom: [-6, -22], cad: [-2, -24] } },
  lanzar_arriba: { prep: { md: [12, -18], mt: [10, -18], cad: [0, -19] }, act: { md: [8, -66], mt: [4, -64], cad: [0, -26] } },
  lanzar_abajo: { prep: { md: [6, -60], mt: [2, -60] }, act: { md: [19, -6], mt: [15, -6], cad: [2, -16], hom: [8, -16], pd: [12, 0] } },
  agarre_ligero: { prep: { md: [13, -33], mt: [18, -32], hacha: 0.3 }, act: { md: [21, -36], mt: [18, -32], hacha: -0.2, hom: [4, -22] } },
  agarre_medio: { prep: { pd: [6, -6], mt: [18, -34], md: [10, -30] }, act: { pd: [17, -12], mt: [20, -32], md: [12, -30], hom: [3, -22], cad: [-1, -24] } },
  agarre_fuerte: { prep: { md: [-5, -61], hacha: -2.4, hom: [-4, -22], cad: [-2, -24], mt: [18, -32] }, act: { md: [22, -24], hacha: 1.1, hom: [7, -18], cad: [3, -21], pd: [13, 0], falda: 3 } },
  agarre_especial: { prep: { mt: [-12, -44], arpon: 1, md: [18, -34], hom: [-2, -22] }, act: { mt: [23, -36], arpon: 0, md: [10, -30], hom: [6, -21], pd: [12, 0] } },
  levantarse: { prep: { cad: [0, -9], hom: [-8, -12], pd: [12, 0] }, act: { cad: [0, -12], hom: [-3, -16], md: [26, -6], hacha: 0.3, pd: [14, -3] } },
};
/* Giro del cuerpo entero en algunos aéreos (radianes; positivo = hacia delante). vueltas: giros completos durante las cajas activas */
const GIROS: Partial<Record<IdGolpe, { prep: number; act: number; vueltas?: number }>> = {
  aire_neutro: { prep: -0.3, act: 0, vueltas: 1 },
  aire_neutro_f: { prep: -0.4, act: 0, vueltas: 2 },
  aire_adelante: { prep: -0.35, act: 0.6 },
  aire_adelante_f: { prep: -0.4, act: 0.55 },
  aire_adelante_l: { prep: -0.1, act: -0.25 },
  aire_atras: { prep: 0.1, act: 0.35 },
  aire_atras_f: { prep: 0.3, act: -0.5 },
  aire_arriba: { prep: 0.2, act: -1.0 },
  aire_abajo_l: { prep: 0, act: 0.3 },
  aire_abajo_f: { prep: -0.2, act: 0.5 },
  esp_abajo_aire: { prep: -0.15, act: 0.25 },
  esp_neutral_aire: { prep: -0.1, act: 0.35 },
};
function giroGolpe(id: IdGolpe, g: Golpe, t: number): number {
  const k = GIROS[id];
  if (!k) return 0;
  const [ini, fin] = ventana(id, g);
  const extra = (k.vueltas ?? 0) * Math.PI * 2;
  if (t < ini) return k.prep * suave(t / Math.max(1, ini));
  if (t <= fin) {
    const u = (t - ini + 1) / (fin - ini + 1);
    return k.prep + (k.act + extra - k.prep) * (k.vueltas ? u : Math.min(1, u * 2));
  }
  return k.act * (1 - suave((t - fin) / Math.max(1, g.total - fin)));
}
export function giro(l: Luchador, golpe: Golpe | null): number {
  return l.estado === "ataque" && l.golpe && golpe ? giroGolpe(l.golpe, golpe, l.golpeT) : 0;
}

const TICK_KIT: Partial<Record<IdGolpe, number>> = { esp_alt: 6, esp_lado: 12, esp_arriba: 8, esp_abajo: 14, esp_lado_aire: 12, esp_abajo_aire: 10 };

function ventana(id: IdGolpe, g: Golpe): [number, number] {
  if (g.cajas.length) return [Math.min(...g.cajas.map((c) => c.ini)), Math.max(...g.cajas.map((c) => c.fin))];
  const t = g.proyectil?.t ?? g.lanzamiento?.t ?? TICK_KIT[id] ?? Math.round(g.total * 0.4);
  return [t, t + 6];
}

/* Golpes por poses clave, como en los juegos de pelea de pixel art: cada pose se mantiene unos fotogramas
   (fijo), se funde en los dos últimos (corto) o se interpola entera (suave). Los tiempos casan con los datos
   del golpe: arranque, fotogramas activos y recuperación. La última clave vuelve a la hachuela colgando. */
interface ClavePose { t: number; p: Partial<Pose>; paso?: "fijo" | "corto" | "suave" }
const SECUENCIAS: Partial<Record<IdGolpe, ClavePose[]>> = {
  // ligero (activo 4-6, total 15): recoge, estirón, golpe corto con el hombro por delante, inercia y vuelta
  ligero: [
    { t: 0, p: { md: [9, -44], hacha: -2.2, giro: -0.3, hom: [-2, -22], curva: -0.08, hoja: -1 }, paso: "corto" },   // arriba, por detrás de la cabeza
    { t: 3, p: { md: [20, -40], hacha: -0.5, giro: 0.4, estira: 1.15, smear: 1, hom: [3, -22] }, paso: "fijo" },
    { t: 4, p: { md: [22, -33], hacha: 0.55, giro: 0.8, hom: [5, -22], pd: [11, 0], curva: 0.15 }, paso: "fijo" },
    { t: 7, p: { md: [21, -29], hacha: 0.95, giro: 0.85, hom: [5, -21], pd: [11, 0], curva: 0.2 }, paso: "corto" },
    { t: 10, p: { md: [15, -29], hacha: 1.1, giro: 0.3, curva: 0.05 }, paso: "suave" },
  ],
  // medio (activo 7-10, total 24): se lleva el hacha atrás girando los hombros, tajo horizontal y sigue de largo
  medio: [
    { t: 0, p: { giro: -0.3, md: [4, -32], hacha: 2.0, hom: [-1, -22] }, paso: "corto" },
    { t: 3, p: { giro: -0.9, curva: -0.25, md: [-8, -30], hacha: 3.1, hom: [-3, -22], cad: [-1, -24], pt: [-11, 0], cabGiro: -0.1 }, paso: "fijo" },
    { t: 6, p: { giro: 0.2, md: [14, -33], hacha: 1.4, estira: 1.25, smear: 1, hom: [2, -22] }, paso: "fijo" },
    { t: 7, p: { giro: 0.9, curva: 0.2, md: [24, -34], hacha: 0.05, hom: [6, -21], pd: [12, 0], cad: [2, -23], cabGiro: 0.1 }, paso: "fijo" },
    { t: 11, p: { giro: 1, curva: 0.3, md: [21, -37], hacha: -0.5, hom: [6, -21], pd: [12, 0], cad: [2, -23] }, paso: "corto" },
    { t: 15, p: { giro: 0.4, md: [16, -31], hacha: 0.8, curva: 0.1 }, paso: "suave" },
  ],
  // escalada (lanza en el 8, total 30): se agacha, lanza el arpón hacia arriba y adelante y se estira hacia la cuerda
  esp_arriba: [
    { t: 0, p: { cad: [0, -18], curva: 0.3, hom: [3, -19], mt: [-9, -24], arpon: 1, md: [12, -24], hacha: 1.3, pd: [9, 0], pt: [-9, 0], giro: 0.4, manoT: 0 }, paso: "corto" },
    { t: 5, p: { cad: [0, -17], curva: 0.35, hom: [3, -18], mt: [-12, -20], arpon: 1, md: [12, -22], hacha: 1.3, pd: [9, 0], pt: [-9, 0], giro: 0.5 }, paso: "fijo" },
    { t: 7, p: { cad: [0, -27], curva: -0.25, hom: [1, -23], mt: [14, -64], arpon: 0, manoT: 1, md: [10, -50], hacha: -1.2, pd: [4, -2], pt: [-4, 0], giro: -0.6, puntaD: 0.5, puntaT: 0.6, cab: -2 }, paso: "fijo" },
    { t: 14, p: { cad: [0, -27], curva: -0.2, hom: [1, -23], mt: [12, -60], manoT: 1, md: [11, -46], hacha: -1.0, pd: [4, -3], pt: [-4, -1], giro: -0.4, puntaD: 0.6, puntaT: 0.7, cab: -2 }, paso: "suave" },
  ],
  // fuerte (activo 15-19, total 44): levanta el hacha arqueando la espalda, aguanta, estirón y hachazo hasta el suelo
  fuerte: [
    { t: 0, p: { giro: -0.2, md: [8, -40], hacha: -1.6, curva: -0.1 }, paso: "corto" },
    { t: 4, p: { giro: -0.7, curva: -0.45, md: [-4, -62], hacha: -2.5, hom: [-4, -23], cad: [-2, -25], pt: [-12, 0], pd: [9, 0], cab: -2, cabGiro: -0.2 }, paso: "fijo" },
    { t: 11, p: { giro: -0.75, curva: -0.5, md: [-5, -63], hacha: -2.6, hom: [-5, -23], cad: [-2, -25], pt: [-12, 0], pd: [9, 0], cab: -2, cabGiro: -0.25 }, paso: "fijo" },
    { t: 14, p: { giro: 0.4, curva: 0.2, md: [24, -46], hacha: -0.4, estira: 1.3, smear: 1, hom: [4, -21] }, paso: "fijo" },
    { t: 15, p: { giro: 1, curva: 0.25, md: [23, -22], hacha: 1.05, hom: [6, -19], cad: [3, -20], pd: [14, 0], pt: [-10, 0], falda: 3, cabGiro: 0.15 }, paso: "fijo" },
    { t: 20, p: { giro: 1, curva: 0.3, md: [24, -18], hacha: 1.2, hom: [6, -18], cad: [3, -19], pd: [14, 0], pt: [-10, 0], falda: 3, cabGiro: 0.15 }, paso: "fijo" },
    { t: 28, p: { giro: 0.5, curva: 0.15, md: [16, -26], hacha: 1.0, cad: [2, -22], pd: [11, 0] }, paso: "suave" },
  ],
};
function secuencia(b1: Pose, ks: ClavePose[], t: number, total: number, vuelta: Pose): Pose {
  let i = 0;
  while (i + 1 < ks.length && ks[i + 1].t <= t) i++;
  const a = con(b1, ks[i].p);
  const sigT = i + 1 < ks.length ? ks[i + 1].t : total;
  const sig = i + 1 < ks.length ? con(b1, ks[i + 1].p) : vuelta;
  const dur = Math.max(1, sigT - ks[i].t), u = (t - ks[i].t) / dur;
  switch (ks[i].paso ?? "fijo") {
    case "fijo": return a;
    case "corto": { const f = t - (sigT - 2); return f > 0 ? mix(a, sig, f / 3, true) : a; }
    default: return mix(a, sig, suave(Math.min(1, u)), true);
  }
}

/* Los golpes sin secuencia escrita a mano se pasan a poses clave con el mismo patrón que ligero, medio y
   fuerte: media anticipación, anticipación entera con los hombros girados atrás, estirón el fotograma antes
   de pegar, contacto con los hombros girados adelante, inercia y vuelta. Si el golpe es con la mano trasera
   (arpones, trampas), el giro va al revés. */
const autoSec = new Map<string, ClavePose[]>();
function secuenciaAuto(id: IdGolpe, g: Golpe, k: { prep: Partial<Pose>; act: Partial<Pose> }, b1: Pose): ClavePose[] {
  const clave = `${id}|${g.total}`;
  const hecha = autoSec.get(clave);
  if (hecha) return hecha;
  const [ini, fin] = ventana(id, g);
  const trasera = [k.prep, k.act].some((x) => x.mt !== undefined) && ![k.prep, k.act].some((x) => x.md !== undefined);
  const s = trasera ? -1 : 1;
  const prep = con(b1, k.prep), act = con(b1, k.act);
  const P = (o: Pose): Partial<Pose> => o;
  const giroPrep = (k.prep.giro ?? -0.6 * s), giroAct = (k.act.giro ?? 0.8 * s);
  const curvaPrep = k.prep.curva ?? -0.12, curvaAct = k.act.curva ?? 0.18;
  const medio = mix(b1, prep, 0.55);
  const estiron = mix(prep, act, 0.6);
  const mas = mix(prep, act, 1.15);
  const ks: ClavePose[] = [
    { t: 0, p: { ...P(medio), giro: giroPrep * 0.5, curva: curvaPrep * 0.5 }, paso: "corto" },
    { t: Math.max(1, Math.round(ini * 0.45)), p: { ...P(prep), giro: giroPrep, curva: curvaPrep }, paso: "fijo" },
    { t: ini - 1, p: { ...P(estiron), giro: (giroPrep + giroAct) / 2, curva: (curvaPrep + curvaAct) / 2, estira: 1.15, smear: act.hoja > 0 && Math.abs(act.hacha - prep.hacha) > 0.8 ? 1 : 0 }, paso: "fijo" },
    { t: ini, p: { ...P(act), giro: giroAct, curva: curvaAct }, paso: "fijo" },
    { t: fin + 1, p: { ...P(mas), giro: giroAct * 1.1, curva: curvaAct * 1.2 }, paso: "corto" },
    { t: fin + 1 + Math.max(2, Math.round((g.total - fin) * 0.4)), p: { ...P(mix(mas, b1, 0.45)), giro: giroAct * 0.4, curva: curvaAct * 0.4 }, paso: "suave" },
  ];
  // tiempos estrictamente crecientes (en golpes muy rápidos algunas claves caen juntas: gana la última)
  const out: ClavePose[] = [];
  for (const c of ks) {
    if (c.t < 0 || c.t > g.total) continue;
    while (out.length && out[out.length - 1].t >= c.t) out.pop();
    out.push(c);
  }
  autoSec.set(clave, out);
  return out;
}

/* Pose de un golpe en el tick t: preparación, impacto y recuperación */
function poseGolpe(base: Pose, id: IdGolpe, g: Golpe, t: number): Pose {
  if (id === "definitiva") {
    const tirar = GOLPES.esp_alt!, lanza = GOLPES.esp_neutral!, hacha = GOLPES.fuerte!;
    const b1 = con(base, { hoja: 1 });
    if (t < 10) return mix(base, con(b1, lanza.prep), suave(t / 10));
    if (t < 36) return con(b1, lanza.act);
    if (t < 44) return mix(con(b1, tirar.prep), con(b1, tirar.act), suave((t - 36) / 8));
    if (t < 46) return con(b1, hacha.prep);
    if (t <= 50) return con(b1, hacha.act);
    return mix(con(b1, hacha.act), base, suave((t - 50) / (g.total - 50)));
  }
  // si una variante de Ligero o Fuerte no tiene pose propia, usa la del de Medio
  const k = GOLPES[id] ?? GOLPES[id.replace(/_[lf]$/, "") as IdGolpe];
  if (!k) return base;
  // si el golpe mueve la hachuela, la hoja va por delante del mango; si no (arpones, trampas), sigue apoyada en el hombro
  const mueve = [k.prep, k.act].some((x) => x.md !== undefined || x.hacha !== undefined);
  const conHacha = [k.prep, k.act].some((x) => x.hacha !== undefined);
  const b1 = mueve ? con(base, conHacha ? { hoja: 1, codoK: 0 } : { hoja: 1, hacha: 1.15, codoK: 0 }) : base;
  const prep = con(b1, k.prep), act = con(b1, k.act);
  const [ini, fin] = ventana(id, g);
  const sec = SECUENCIAS[id] ?? secuenciaAuto(id, g, k, b1);
  if (sec) {
    const vuelta0 = mueve && base.hoja < 0 ? con(base, COLGANDO) : base;
    if (t < sec[0].t) return base;
    return secuencia(b1, sec, t, g.total, vuelta0);
  }
  if (t < ini) return mix(base, prep, suave(t / Math.max(1, ini)), true);
  if (t <= fin) return mix(prep, act, Math.min(1, (t - ini + 1) / 2));
  const vuelta = mueve && base.hoja < 0 ? con(base, COLGANDO) : base;
  // inercia: unos fotogramas después de golpear, el cuerpo y la hachuela siguen un poco más allá
  const SIGUE = Math.min(5, Math.max(2, Math.round((g.total - fin) / 4)));
  const mas = mix(prep, act, 1.15);
  if (t <= fin + SIGUE) return mix(act, mas, suave((t - fin) / SIGUE));
  return mix(mas, vuelta, suave((t - fin - SIGUE) / Math.max(1, g.total - fin - SIGUE)), true);
}

/* Animaciones de espera: tras un rato quieta, alterna una calada con bocanada de humo y crujirse el
   cuello; entre medias se da dos golpecitos en el hombro con la hachuela. t: ticks que lleva quieta. */
function esperando(b: Pose, t: number): Pose {
  const c = t % 420, cual = Math.floor(t / 420) % 2;
  if (c >= 150 && c < 174) {                                         // golpecitos con la hachuela
    const arriba = (c - 150) % 12 < 6;
    return con(b, { md: [arriba ? 12 : 11, arriba ? -45 : -42], codo: [arriba ? 16 : 15, arriba ? -36 : -34], hacha: arriba ? -2.6 : -2.75 });
  }
  if (c < 300) return b;
  const k = c - 300;
  if (cual === 0) {                                                  // calada y bocanada hacia un lado
    if (k < 22) return con(b, { cab: mezclar(-1, -2, suave(k / 10)), ojos: 1, brasa: 1, hom: [-2, -23], cabGiro: -0.3 * suave(k / 10) });
    if (k < 32) return con(b, { cab: -2, ojos: 1, hom: [-2, -23], cabGiro: -0.3 });
    if (k < 100) {
      const v = suave(Math.min(1, (100 - k) / 20));
      return con(b, { cab: mezclar(-1, -2, v), cabX: v, humo: k - 31, ojos: k < 70 ? 1 : 0, cabGiro: mezclar(0, -0.15, v) });
    }
    return b;
  }
  // crujirse el cuello: mano a la nuca, la cabeza hacia atrás (crac) y hacia delante (crac)
  if (k >= 80) return b;
  const mano = suave(Math.min(1, k / 10, (80 - k) / 10));
  const nuca: V = [2, -45];
  const mt: V = [mezclar(b.mt[0], nuca[0], mano), mezclar(b.mt[1], nuca[1], mano)];
  let cabX = 0, cab = b.cab, cruje = 0;
  let cabGiro = 0;
  if (k >= 10 && k < 34) { const u = suave(Math.min(1, (k - 10) / 8)); cabX = -2 * u; cab = mezclar(b.cab, 1, u); cabGiro = -0.5 * u; }
  else if (k >= 34 && k < 60) { const u = suave(Math.min(1, (k - 34) / 6)); cabX = mezclar(-2, 2, u); cab = 1; cabGiro = mezclar(-0.5, 0.55, u); }
  else if (k >= 60) { const u = suave((k - 60) / 12); cabX = 2 * (1 - u); cab = mezclar(1, b.cab, u); cabGiro = 0.55 * (1 - u); }
  if (k >= 18 && k < 26) cruje = k - 17;
  if (k >= 40 && k < 48) cruje = k - 39;
  return con(b, { mt, cabX, cab, cruje, cabGiro, ojos: k > 6 && k < 70 ? 1 : 0, hom: [cabX > 0 ? 0 : -2, -22] });
}

/* Última pose dibujada de cada luchadora, para fundir las transiciones (solo para el dibujo) */
const ultima = new WeakMap<Luchador, { P: Pose; tick: number; estado: string }>();
export function pose(l: Luchador, g: Golpe | null, tick: number): Pose {
  const P = poseConSubida(l, g, tick);
  const antes = ultima.get(l);
  let out = P;
  if (antes && tick === antes.tick) return antes.P;
  if (antes && tick - antes.tick === 1) {
    // mientras pega, sin fundido (el golpe tiene que verse seco); al cambiar de estado, más suave
    const pegando = l.estado === "ataque" && !!g && !!l.golpe && (() => { const [a, b] = ventana(l.golpe!, g!); return l.golpeT >= a && l.golpeT <= b + 1; })();
    const k = pegando || (l.estado === "ataque" && antes.estado === "ataque") ? 1 : antes.estado !== l.estado ? 0.45 : 0.65;
    if (k < 1) out = mix(antes.P, P, k, true);
  }
  ultima.set(l, { P: out, tick, estado: l.estado });
  return out;
}

function poseConSubida(l: Luchador, g: Golpe | null, tick: number): Pose {
  const P = poseSinSubir(l, g, tick);
  if (P.hoja > 0) { enMano.set(l, tick); return P; }
  // acaba de soltar un golpe: la hachuela pasa de colgar de la mano a apoyarse en el hombro por detrás del cuerpo
  const dt = tick - (enMano.get(l) ?? -1e9);
  const respiraG = Math.round(Math.sin(tick / 20) * 0.7);
  // quieta: la guardia entera, respirando; caminando o en otro estado: solo los brazos y el torso de la guardia
  const guardia = l.estado === "quieto" && l.suelo >= 0
    ? con(P, { ...COLGANDO, md: [17, -37 + respiraG], codo: [4, -31 + respiraG * 0.5] })
    : con(P, { md: COLGANDO.md!, hacha: COLGANDO.hacha!, hoja: 1, codoK: 1, codo: COLGANDO.codo!, mt: P.mt });
  if (dt > 0 && dt < EN_GUARDIA) return guardia;                 // en guardia de combate, con la hachuela en la mano
  if (dt >= EN_GUARDIA && dt < EN_GUARDIA + SUBIR) {
    // se la sube al hombro girándola por detrás (pasando por abajo); en cuanto pasa a la espalda se dibuja detrás
    const k = suave((dt - EN_GUARDIA) / SUBIR);
    // se la carga al hombro pasándola por encima, como quien se echa un hacha a la espalda
    const m = mix(guardia, P, k, true);
    return { ...m, hoja: k > 0.5 ? -1 : 1 };
  }
  return P;
}

function poseSinSubir(l: Luchador, g: Golpe | null, tick: number): Pose {
  const suelo = l.suelo >= 0;
  const respira = Math.round(Math.sin(tick / 26) * 0.6);
  let b = con(BASE, { cad: [0, -24 + (respira > 0 ? 1 : 0)], hom: [-1, -22 + (respira > 0 ? 1 : 0)], curva: Math.sin(tick / 26) * 0.05 });
  if (l.estado === "quieto" && suelo) b = esperando(b, l.t);
  if (!suelo) {
    // en el aire: estirada al subir, encogida en lo alto y abierta al caer, fundido según la velocidad vertical
    const vy = (l.vy + l.iy) / U;
    const sube = con(AIRE, { cad: [0, -28], curva: -0.15, pd: [3, -1], pt: [-4, 1], md: [13, -44], hacha: -0.9, mt: [-10, -46], puntaD: 0.8, puntaT: 0.9, falda: 3 });
    const alto = con(AIRE, { cad: [0, -25], curva: 0.15, pd: [7, -9], pt: [-4, -7], md: [13, -36], mt: [-8, -34] });
    const cae = con(AIRE, { cad: [0, -26], curva: -0.05, pd: [5, -3], pt: [-5, -1], md: [14, -40], hacha: -0.6, mt: [-12, -42], puntaD: 0.5, puntaT: 0.4, falda: -2, manoT: 1 });
    const extremo = mix(sube, cae, Math.max(0, Math.min(1, (vy + 4) / 8)));
    b = mix(extremo, alto, Math.max(0, 1 - Math.abs(vy) / 3) * 0.8);
  }
  if (l.estado !== "quieto" && l.estado !== "caminar" && l.estado !== "ataque") b = con(b, { hoja: 1, hacha: suelo ? 1.15 : b.hacha, codoK: 0 });
  switch (l.estado) {
    case "caminar": case "correr": {
      // Ciclo de paso atado a la distancia recorrida: el pie apoyado retrocede justo lo que avanza
      // el cuerpo (no patina) y el otro vuelve por el aire. Avanzar de espaldas invierte el ciclo solo.
      const corre = l.estado === "correr";
      const ciclo = corre ? 64 : 46, A = ciclo / 4, alza = corre ? 6 : 3;
      const avance = ((l.x / U) * l.dir) / ciclo;
      const pie = (fase: number): V => {
        const s = fase - Math.floor(fase);
        if (s < 0.5) return [A - (s / 0.5) * 2 * A, 0];                         // apoyado
        const k = (s - 0.5) / 0.5;
        return [-A + suave(k) * 2 * A, -Math.sin(k * Math.PI) * alza];          // en el aire
      };
      const fD = pie(avance), fT = pie(avance + 0.5);
      const arriba = Math.abs(Math.sin(avance * Math.PI * 2));                 // más alta al cruzar las piernas
      const vaiv = Math.sin(avance * Math.PI * 2);                              // los brazos van al revés que las piernas
      return con(b, {
        pd: [1 + fD[0], fD[1]], pt: [-1 + fT[0], fT[1]],
        cad: [corre ? 3 : 1, Math.round((corre ? -21 : -22) - arriba * (corre ? 2 : 1.5))],
        hom: [corre ? 7 : 3, corre ? -21 : -22],
        curva: corre ? 0.35 : 0.1, giro: vaiv * (corre ? 0.4 : 0.2), cab: -1 + arriba * 0.6, manoT: 0,
        puntaD: corre && fD[1] < -1 ? 0.5 : 0, puntaT: corre && fT[1] < -1 ? 0.6 : fT[1] < -1 ? 0.25 : 0,
        md: corre ? [12 - vaiv * 7, -26 + Math.abs(vaiv)] : [14, -43 + Math.round(arriba)], hacha: corre ? 1.15 : -2.75, hoja: corre ? 1 : -1, codoK: corre ? 0 : 1,
        codo: [16 + Math.round(vaiv), -35 + Math.round(arriba)],
        mt: corre ? [-4 + vaiv * 11, -31 + Math.abs(vaiv) * 3] : [-6 + vaiv * 5, -28],
        falda: corre ? 4 : 1 + vaiv * 0.8,
      });
    }
    case "agachado": return con(b, { cad: [0, -16], hom: [3, -18], pd: [9, 0], pt: [-9, 0], md: [15, -17], mt: [-6, -18] });
    case "presalto": case "aterrizaje": case "tech": case "levantar": {
      const aplasta = con(b, { cad: [0, -17], curva: 0.35, hom: [4, -19], pd: [9, 0], pt: [-9, 0], md: [12, -22], hacha: 1.3, mt: [-10, -20], falda: -1, cab: 0 });
      if (l.estado !== "aterrizaje") return aplasta;
      // al aterrizar: aplastada unos fotogramas y se levanta
      return mix(aplasta, b, suave(Math.max(0, l.t - 2) / 7));
    }
    case "guardia": return con(b, { cabGiro: 0.2, md: [11, -39], hacha: -1.55, mt: [9, -33], cad: [-1, -23], hom: [1, -22] });
    case "guardiaRota": return con(b, { md: [9, -16], hacha: 1.7, mt: [-6, -16], hom: [-1, -21 + ((tick >> 3) & 1)], ojos: 1, cab: 1 });
    case "rodar": case "esquiva": case "esquivaAire":
      return con(b, { cad: [0, -15], hom: [7, -11], md: [10, -12], mt: [4, -10], pd: [5, -2], pt: [-5, -1], hacha: 2.4 });
    case "aturdido": case "paralizado": case "rebote": {
      if (l.volteo || Math.hypot(l.ix, l.iy) > 7 * U)
        return con(b, { cad: [0, -25], curva: -0.3, hom: [-4, -21], md: [16, -44], hacha: -1.2, mt: [-14, -14], manoT: 1, pd: [10, -6], pt: [-8, -14], ojos: 1, cabGiro: -0.35, falda: 3, puntaD: 0.6, puntaT: 0.8 });
      const k = Math.min(1, l.t / 14);
      const golpe = con(b, { curva: -0.45, giro: -0.4, hom: [-6, -20], md: [10, -46], hacha: -1.8, mt: [-14, -34], manoT: 1, pd: [10, -4], ojos: 1, cab: 1, cabGiro: -0.5, falda: 3 });
      const aguanta = con(b, { curva: 0.2, hom: [-2, -21], md: [8, -18], hacha: 1.8, mt: [-12, -24], ojos: 1, cabGiro: 0.1, falda: 1 });
      return mix(golpe, aguanta, suave(k));
    }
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

/* Un color más claro, mezclado con blanco en la proporción k */
function aclarar(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * k));
  return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
}

/* Muñeca con juego: un muelle que deja la hachuela atrás cuando el antebrazo gira deprisa y la suelta después */
const munecas = new WeakMap<Luchador, { tick: number; ang: number; lag: number; vel: number }>();
function muneca(l: Luchador, tick: number, angAntebrazo: number): number {
  let w = munecas.get(l);
  if (!w || tick - w.tick > 2 || tick < w.tick) { w = { tick, ang: angAntebrazo, lag: 0, vel: 0 }; munecas.set(l, w); return 0; }
  if (tick === w.tick) return w.lag;
  let d = angAntebrazo - w.ang;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  w.vel = (w.vel + (-d * 0.8 - w.lag) * 0.45) * 0.7;
  w.lag = Math.max(-0.7, Math.min(0.7, w.lag + w.vel));
  w.ang = angAntebrazo; w.tick = tick;
  return w.lag;
}

/* Muelle de lo que cuelga (coletas, falda, cola): se queda atrás al moverse y sube al caer. Solo para el dibujo. */
interface Muelle { tick: number; x: number; vx: number; y: number; vy: number }
const muelles = new WeakMap<Luchador, Muelle>();
function muelle(l: Luchador, tick: number): Muelle {
  let m = muelles.get(l);
  if (!m) { m = { tick, x: 0, vx: 0, y: 0, vy: 0 }; muelles.set(l, m); }
  if (tick !== m.tick) {
    const pasos = Math.min(4, Math.max(1, tick - m.tick));
    for (let i = 0; i < pasos; i++) {
      const objX = Math.max(-6, Math.min(6, ((l.vx + l.ix) / U) * l.dir));       // hacia delante, positivo
      const objY = Math.max(-5, Math.min(5, (l.vy + l.iy) / U));
      m.vx = (m.vx + (objX - m.x) * 0.18) * 0.78; m.x += m.vx;
      m.vy = (m.vy + (objY - m.y) * 0.18) * 0.78; m.y += m.vy;
    }
    m.tick = tick;
  }
  return m;
}

/* Cola de gata: sale de la parte baja de la espalda, por debajo de la falda, y se curva hacia arriba y atrás */
function cola(g: CanvasRenderingContext2D, base: V, tick: number, m: Muelle): void {
  let p: V = base;
  const pts: V[] = [p];
  for (let i = 1; i <= 9; i++) {
    // empieza hacia atrás y algo abajo y se va curvando hacia arriba, con la punta doblada
    const a = 2.5 + i * 0.3 + Math.sin(tick / 24 + i * 0.55) * 0.14 - m.x * 0.03 * i - m.y * 0.025 * i;
    p = [p[0] + Math.cos(a) * 2.8, p[1] + Math.sin(a) * 2.8];
    pts.push(p);
  }
  for (let i = 0; i + 1 < pts.length; i++) linea(g, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], PELO, i < 5 ? 3 : 2);
  for (let i = 1; i + 1 < pts.length - 2; i++) linea(g, pts[i][0], pts[i][1] - 1, pts[i + 1][0], pts[i + 1][1] - 1, PELO_L, 1);
}

/* Estela de la hachuela: las últimas posiciones de la hoja durante el golpe, de más clara a más oscura */
const estelas = new WeakMap<Luchador, { tick: number; puntas: [V, V][] }>();
function estela(g: CanvasRenderingContext2D, l: Luchador, tick: number, mano: V, punta: V, activa: boolean): void {
  let e = estelas.get(l);
  if (!e || tick - e.tick !== 1) e = { tick, puntas: [] };
  e.tick = tick;
  if (activa) e.puntas.unshift([mano, punta]); else e.puntas.length = Math.max(0, e.puntas.length - 2);
  e.puntas.length = Math.min(e.puntas.length, 5);
  estelas.set(l, e);
  const ps = e.puntas;
  for (let i = 0; i + 1 < ps.length; i++) {
    const [m0, p0] = ps[i], [m1, p1] = ps[i + 1];
    if (Math.hypot(p0[0] - p1[0], p0[1] - p1[1]) < 3) continue;
    // abanico entre la mano y la punta (tenue) y el filo de la estela (más claro cuanto más reciente)
    const mi0: V = [mezclar(m0[0], p0[0], 0.72), mezclar(m0[1], p0[1], 0.72)], mi1: V = [mezclar(m1[0], p1[0], 0.72), mezclar(m1[1], p1[1], 0.72)];
    g.save(); g.globalAlpha = 0.2 - i * 0.045;
    poligono(g, [mi0, p0, p1, mi1], "#dfe6f0");
    g.restore();
    linea(g, p0[0], p0[1], p1[0], p1[1], ["#ffffff", "#e6ebf2", "#c9ced6", "#9aa2ae"][i] ?? "#9aa2ae", i < 2 ? 2 : 1);
  }
}

/* ---------- Colores ---------- */

export const PIEL = "#b07a55", PIEL_S = "#8a5a3c";
export const PELO = "#3a2620", PELO_L = "#5a3a2c";
export const BLANCO = "#ece6da", BLANCO_S = "#b9b0a2";
export const METAL = "#c9ced6", METAL_S = "#7f8794", MADERA = "#6b4a2e", ORO = "#d8b24a";
export const PURO = "#6b3f22", BRASA = "#ff8a3a", BOTA = "#1a1820", OJO = "#140c08";
export const MEDIA = "#3a3546", MEDIA_S = "#2a2633", MEDIA_L = "#5c5570", BOTA_L = "#56506a";

/* Lienzo aparte para la cabeza, que se dibuja derecha y luego se gira sobre el cuello */
let cabezaCtx: CanvasRenderingContext2D | null = null;
function lienzoCabeza(): CanvasRenderingContext2D {
  if (!cabezaCtx) {
    const c = document.createElement("canvas");
    c.width = ANCHO; c.height = ALTO;
    cabezaCtx = c.getContext("2d")!;
  }
  return cabezaCtx;
}

/* Hachuela: mango desde la mano en el ángulo dado y hoja hacia el lado izquierdo del mango */
export function hachuela(g: CanvasRenderingContext2D, mano: V, ang: number, largo: number): void {
  const dx = Math.cos(ang), dy = Math.sin(ang);
  const fin: V = [mano[0] + dx * largo, mano[1] + dy * largo];
  linea(g, mano[0] - dx * 2, mano[1] - dy * 2, fin[0], fin[1], MADERA, 2);
  const px = -dy, py = dx;
  poligono(g, [[fin[0] - dx * 5, fin[1] - dy * 5], [fin[0] + dx * 1, fin[1] + dy * 1], [fin[0] + dx * 2 + px * 9, fin[1] + dy * 2 + py * 9], [fin[0] - dx * 8 + px * 9, fin[1] - dy * 8 + py * 9]], METAL);
  linea(g, fin[0] + dx * 2 + px * 9, fin[1] + dy * 2 + py * 9, fin[0] - dx * 8 + px * 9, fin[1] - dy * 8 + py * 9, "#eef2f6", 1);
  linea(g, fin[0] - dx * 5, fin[1] - dy * 5, fin[0] + dx, fin[1] + dy, METAL_S, 1);
}

const PIEL_L = "#c99470";
const LUZ: V = [0.45, -0.9];                                      // la luz viene de arriba y de delante

/* Miembro con volumen: forma que se ensancha en el músculo (bulto, hacia el lado lado), con su sombra del lado
   contrario a la luz y un filo de luz; las puntas son redondas para que las articulaciones no se vean cortadas. */
function miembro(g: CanvasRenderingContext2D, a: V, b: V, ra: number, rb: number, c: string, cs: string, cl: string | null, bulto = 0, lado = 1): void {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L, ny = dx / L;
  const r = (t: number, sgn: number) => ra + (rb - ra) * t + (sgn === lado ? bulto * Math.sin(Math.PI * Math.min(1, t * 1.15)) : 0);
  const pt = (t: number, sgn: number): V => [a[0] + dx * t + nx * r(t, sgn) * sgn, a[1] + dy * t + ny * r(t, sgn) * sgn];
  const ts = [0, 0.3, 0.6, 1];
  disco(g, a[0], a[1], Math.max(1, Math.round(ra - 0.4)), c);
  disco(g, b[0], b[1], Math.max(1, Math.round(rb - 0.4)), c);
  poligono(g, [...ts.map((t) => pt(t, 1)), ...[...ts].reverse().map((t) => pt(t, -1))], c);
  // el lado en sombra es el que mira lejos de la luz
  const sombraSgn = nx * LUZ[0] + ny * LUZ[1] > 0 ? -1 : 1;
  const medio = (t: number): V => [a[0] + dx * t + nx * r(t, sombraSgn) * sombraSgn * 0.25, a[1] + dy * t + ny * r(t, sombraSgn) * sombraSgn * 0.25];
  poligono(g, [...ts.map((t) => pt(t, sombraSgn)), ...[...ts].reverse().map(medio)], cs);
  if (cl) {
    const luzPt = (t: number): V => { const rr = Math.max(0, r(t, -sombraSgn) - 1.2); return [a[0] + dx * t - nx * rr * sombraSgn, a[1] + dy * t - ny * rr * sombraSgn]; };
    const p1 = luzPt(0.2), p2 = luzPt(0.75);
    linea(g, p1[0], p1[1], p2[0], p2[1], cl, 1);
  }
}

/* Mano: agarre (cerrada sobre un mango en la dirección ang), puño o abierta (dedos hacia ang) */
function mano(g: CanvasRenderingContext2D, p: V, ang: number, tipo: "agarre" | "puno" | "abierta", c: string, cs: string): void {
  const dx = Math.cos(ang), dy = Math.sin(ang), px = -dy, py = dx;
  if (tipo === "abierta") {
    disco(g, p[0], p[1], 2, c);
    for (const s of [-1, 0, 1]) linea(g, p[0] + dx * 1.5 + px * s, p[1] + dy * 1.5 + py * s, p[0] + dx * 4 + px * s * 1.6, p[1] + dy * 4 + py * s * 1.6, c, 1);
    rect(g, p[0] - 1, p[1] + 1, 2, 1, cs);
    return;
  }
  disco(g, p[0], p[1], 2, c);
  rect(g, p[0] - 2, p[1] - 2, 1, 1, c);
  if (tipo === "agarre") linea(g, p[0] - px * 2 + dx * 0.5, p[1] - py * 2 + dy * 0.5, p[0] + px * 2 + dx * 0.5, p[1] + py * 2 + dy * 0.5, cs, 1);
  else { rect(g, p[0] - 1, p[1] - 2, 3, 1, PIEL_L); rect(g, p[0] - 2, p[1] + 1, 4, 1, cs); }
}

/* Bota girada con el pie (ang + punta hacia abajo); tobillo = punto de apoyo en el suelo */
function bota(g: CanvasRenderingContext2D, pie: V, ang: number): void {
  const c = Math.cos(ang), s = Math.sin(ang);
  const P = (x: number, y: number): V => [pie[0] + x * c - y * s, pie[1] + x * s + y * c];
  poligono(g, [P(-3, -8), P(3, -8), P(3, -3), P(6, -3), P(8, -1), P(8, 0), P(-3, 0)], BOTA);
  linea(g, ...P(-3, -8), ...P(2, -8), BOTA_L, 1);
  linea(g, ...P(4, -3), ...P(6, -2), BOTA_L, 1);
  linea(g, ...P(-3, -1), ...P(7, -1), "#0e0d12", 1);
}

/* Pierna con media: muslo y pantorrilla con un filo de luz delante, y bota con caña y suela */
export function pierna(g: CanvasRenderingContext2D, cad: V, rod: V, pie: V, c: string, luz: string, bota: string): void {
  linea(g, cad[0], cad[1], rod[0], rod[1], c, 6);
  linea(g, rod[0], rod[1], pie[0], pie[1] - 2, c, 5);
  linea(g, cad[0] + 2, cad[1], rod[0] + 2, rod[1], luz, 1);
  linea(g, rod[0] + 2, rod[1], pie[0] + 2, pie[1] - 5, luz, 1);
  rect(g, pie[0] - 3, pie[1] - 7, 6, 5, bota);                       // caña
  rect(g, pie[0] - 3, pie[1] - 3, 9, 3, bota);                       // pie
  rect(g, pie[0] - 3, pie[1] - 7, 6, 1, BOTA_L);
  rect(g, pie[0] + 2, pie[1] - 3, 3, 1, BOTA_L);
}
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
  // columna en dos partes: la cintura se sale de la línea recta según la curva, y el pecho va de la cintura a los hombros
  const cc = Math.cos(-P.curva), sc = Math.sin(-P.curva);
  const W: V = [C[0] + (ux * cc - uy * sc) * 9, C[1] + (ux * sc + uy * cc) * 9];
  let px = W[0] - C[0], py = W[1] - C[1]; { const lp = Math.hypot(px, py) || 1; px /= lp; py /= lp; }
  let qx = S[0] - W[0], qy = S[1] - W[1]; { const lq = Math.hypot(qx, qy) || 1; qx /= lq; qy /= lq; }
  // sobre(): en el pecho (desde los hombros o la cintura) o en la cadera (desde C), según el punto de partida
  const sobreP = (p: V, a: number, n: number): V => [p[0] + px * a - py * n, p[1] + py * a + px * n];
  const sobreQ = (p: V, a: number, n: number): V => [p[0] + qx * a - qy * n, p[1] + qy * a + qx * n];
  const sobre = (p: V, a: number, n: number): V => (p === C ? sobreP(p, a, n) : sobreQ(p, a, n));
  ux = qx; uy = qy;                                                   // la cabeza sigue al pecho
  const m = muelle(l, tick);
  const vaiven = Math.sin(tick / 15) * 1.5 - m.x * 0.9;
  const H: V = sobre(S, 9 + P.cab * -1, 1 + P.cabX);                           // centro de la cabeza

  {
    // estela de la hoja mientras golpea con la hachuela: por detrás del cuerpo, que la tapa donde se cruzan
    const hD0 = sobre(S, -2, 9 + P.giro * 5.5), mD0 = alcance(hD0, [OX + P.md[0], OY + P.md[1]], 19.5 * P.estira);
    const dx = Math.cos(P.hacha), dy = Math.sin(P.hacha);
    const punta: V = [mD0[0] + dx * 15 - dy * 6, mD0[1] + dy * 15 + dx * 6];
    const activa = P.hoja > 0 && l.estado === "ataque" && !!golpe && !!l.golpe && (() => { const [a, b] = ventana(l.golpe!, golpe!); return l.golpeT >= a - 2 && l.golpeT <= b + 1; })();
    estela(g, l, tick, mD0, punta, activa);
  }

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
    const punta: V = [raiz[0] - 5 - P.falda * 0.6 + vaiven, raiz[1] + 20 - Math.max(-4, m.y * 1.6)];
    linea(g, raiz[0], raiz[1], punta[0], punta[1], PELO, 4);
    linea(g, raiz[0] + 1, raiz[1] + 2, punta[0] + 1, punta[1] - 2, PELO_L, 1);
    rect(g, raiz[0] - 2, raiz[1] - 1, 5, 3, pal.lazo);
  }
  // pelo largo de detrás
  rect(g, H[0] - 9, H[1] - 7, 8, 22, PELO);

  // apoyada en el hombro, la hachuela va por detrás del cuerpo y la cabeza: solo asoma la hoja
  if (P.hoja < 0) hachuela(g, [OX + P.md[0], OY + P.md[1]], P.hacha, 22);

  // brazo trasero
  const hT = sobre(S, -2, -11 + P.giro * 4.5);
  const mT = alcance(hT, [OX + P.mt[0], OY + P.mt[1]], 19.5);
  const cT = ik(hT, mT, 10, 10, 1);
  miembro(g, hT, cT, 3.2, 2.5, pal.sombra, "#0d0b12", null, 0.8, -1);
  miembro(g, cT, mT, 2.5, 1.8, PIEL_S, "#6f4630", null, 1, -1);
  mano(g, mT, Math.atan2(mT[1] - cT[1], mT[0] - cT[0]), P.manoT > 0.5 ? "abierta" : "puno", PIEL_S, "#6f4630");
  if (P.arpon) { linea(g, mT[0] - 10, mT[1] + 2, mT[0] + 10, mT[1] - 2, MADERA, 2); rect(g, mT[0] + 9, mT[1] - 4, 4, 3, METAL); }

  // cola de gata, por detrás de todo lo de abajo; nace bajo la falda
  cola(g, sobre(C, 2, -6), tick, m);

  // piernas: las dos por detrás de la falda, así ningún muslo la atraviesa; bajo el volante asoman rodillas y botas
  const caderaT = sobre(C, -1, -4), caderaD = sobre(C, -1, 4);
  const pieT: V = [OX + P.pt[0], OY + P.pt[1]], pieD: V = [OX + P.pd[0], OY + P.pd[1]];
  const aT = alcance(caderaT, pieT, 25), rT = ik(caderaT, aT, 13, 12, -1);
  const aD = alcance(caderaD, pieD, 25), rD = ik(caderaD, aD, 13, 12, -1);
  // muslo, pantorrilla con su gemelo atrás y bota que gira con el pie
  miembro(g, caderaT, rT, 3.4, 2.8, MEDIA_S, "#1d1a24", null, 0.6, -1);
  miembro(g, rT, [aT[0], aT[1] - 5], 2.8, 1.8, MEDIA_S, "#1d1a24", MEDIA, 1, -1);
  bota(g, aT, P.puntaT);
  miembro(g, caderaD, rD, 3.4, 2.8, MEDIA, MEDIA_S, null, 0.6, -1);
  miembro(g, rD, [aD[0], aD[1] - 5], 2.8, 1.8, MEDIA, MEDIA_S, MEDIA_L, 1, -1);
  bota(g, aD, P.puntaD);

  // falda de tela por paneles: cada panel cuelga de la cintura y su bajo sigue al muslo de su lado cuando la
  // pierna se levanta (patadas, rodillazos), se queda atrás con la velocidad, se abre al caer y ondea un poco.
  // Así deja ver las piernas en las patadas y se mueve como una tela, no como una pieza rígida.
  const dx0 = -px, dy0 = -py;                                       // hacia abajo desde la cadera
  const adelante: V = [dy0, -dx0];
  const abajoAng = Math.atan2(dy0, dx0);
  const angD = Math.atan2(rD[1] - caderaD[1], rD[0] - caderaD[0]), angT = Math.atan2(rT[1] - caderaT[1], rT[0] - caderaT[0]);
  const subeD = Math.max(0, Math.min(1.6, abajoAng - angD - 0.25));    // muslo delantero hacia delante o arriba
  const subeT = Math.max(0, Math.min(1.6, angT - abajoAng - 0.25));    // muslo trasero hacia atrás
  const ondaT = tick / 10;
  const panel = (n: number) => {
    const wD = Math.pow(Math.max(0, Math.min(1, (n + 2) / 16.5)), 0.7), wT = Math.pow(Math.max(0, Math.min(1, (2 - n) / 16.5)), 0.7);
    const sube = subeD * wD - subeT * wT;
    let ang = abajoAng - (n / 14.5) * 0.5 - sube * 1.1;
    ang += m.x * 0.035 + P.falda * 0.05 + Math.sin(tick / 6 + n * 0.6) * (0.02 + Math.abs(m.x) * 0.01);
    if (m.y > 0) ang -= Math.sign(n) * m.y * 0.05 * (Math.abs(n) / 14.5);
    const largo = 10.5 + Math.sin(n * 0.7 + ondaT) * 0.6 - (Math.abs(n) > 12 ? 0.8 : 0) - (subeD * wD + subeT * wT) * 2.2;
    return { ang, largo };
  };
  const enF = (n: number, f: number): V => {
    const { ang, largo } = panel(n);
    const top: V = [C[0] + adelante[0] * n * (7.5 / 14.5), C[1] + adelante[1] * n * (7.5 / 14.5)];
    const a = mezclar(abajoAng - (n / 14.5) * 0.5, ang, Math.pow(f, 0.8));   // la tela se curva desde la cintura
    return [top[0] + Math.cos(a) * largo * f, top[1] + Math.sin(a) * largo * f];
  };
  const ns: number[] = [];
  for (let n = 14.5; n >= -14.5; n -= 1.45) ns.push(n);
  // enagua: una banda blanca que asoma bajo el bajo, con ondas
  poligono(g, [...ns.map((n) => enF(n, 0.9)), ...[...ns].reverse().map((n) => enF(n, 1.1))], BLANCO);
  for (let n = -14.5; n <= 14.5; n += 2) { const q = enF(n, 1.1); rect(g, q[0], q[1], 1, 1, BLANCO_S); }
  // la falda
  poligono(g, [enF(14.5, 0), ...ns.map((n) => enF(n, 1)), enF(-14.5, 0)], pal.vestido);
  const atras = ns.filter((n) => n <= -5);
  poligono(g, [enF(-5, 0), ...atras.map((n) => enF(n, 1)), enF(-14.5, 0)], pal.sombra);
  if (subeD > 0.3) {
    // con la pierna delantera arriba se ve el forro por dentro, más oscuro
    const frente = ns.filter((n) => n >= 8);
    poligono(g, [...frente.map((n) => enF(n, 0.55)), ...[...frente].reverse().map((n) => enF(n, 1))], pal.sombra);
  }
  for (const n of [-9, -3.5, 2, 7.5]) {                               // pliegues
    linea(g, ...enF(n, 0.15), ...enF(n, 0.95), pal.sombra, 1);
    if (n > 0) linea(g, ...enF(n + 1, 0.25), ...enF(n + 1, 0.9), pal.luz, 1);
  }
  // delantal: estrecho en la cintura, ancho y redondeado abajo, con puntilla; se levanta con la falda
  poligono(g, [enF(-3, 0), enF(11, 0), enF(11.5, 0.6), enF(10.5, 0.8), enF(8, 0.87), enF(1, 0.87), enF(-2, 0.8), enF(-3.5, 0.6)], BLANCO);
  linea(g, ...enF(8.5, 0.1), ...enF(8.5, 0.8), BLANCO_S, 1);
  linea(g, ...enF(1.5, 0.15), ...enF(1.5, 0.82), BLANCO_S, 1);
  for (let n = -1; n <= 9; n += 2) { const q = enF(n, 0.91); rect(g, q[0], q[1], 1, 1, BLANCO_S); }

  // torso: hombros anchos y redondos, pecho, cintura de corsé
  // el torso gira entre vistas: con giro -1 se pone de espaldas (preparando un golpe), con 0 a tres cuartos y con +1
  // casi de perfil hacia el rival (al soltar el golpe). Todo lo del pecho se desplaza con el giro; la cadera, la mitad.
  const vistaN = (n: number) => n * (1 - Math.abs(P.giro) * 0.12) + P.giro * 3.5;
  const sobreT = (p: V, a: number, n: number) => sobre(p, a, vistaN(n));
  const sobreK = (p: V, a: number, n: number) => sobre(p, a, n + P.giro * 1.5);
  const gd = 0, gt = 0;
  const torso: V[] = [
    sobreT(S, 1, 7 + gd), sobreT(S, -1, 10.5 + gd), sobreT(S, -6, 11.5 + gd), sobreT(S, -11, 10.5 + gd * 0.6), sobreT(W, 0, 7), sobreK(C, 4, 7), sobreK(C, 0, 7.5),
    sobreK(C, 0, -7.5), sobreK(C, 4, -7), sobreT(W, 0, -7), sobreT(S, -8, -10.5 + gt), sobreT(S, -2, -11.5 + gt), sobreT(S, 1, -8 + gt),
  ];
  poligono(g, torso, pal.vestido);
  poligono(g, [sobreT(S, -2, -11.5 + gt), sobreT(S, 1, -8 + gt), sobreT(S, 0, -5 + gt), sobreT(W, 0, -4), sobreK(C, 4, -4), sobreK(C, 0, -4.5), sobreK(C, 0, -7.5), sobreK(C, 4, -7), sobreT(W, 0, -7), sobreT(S, -8, -10.5 + gt)], pal.sombra);
  poligono(g, [sobreT(S, -2, 10 + gd), sobreT(S, -6, 11 + gd), sobreT(S, -10, 10 + gd), sobreT(S, -9, 6 + gd * 0.5), sobreT(S, -3, 6 + gd * 0.5)], pal.luz);   // luz del pecho, del lado cercano
  // pecho a tres cuartos: las dos curvas bajo el busto, la lejana más corta
  linea(g, ...sobreT(S, -10, -6), ...sobreT(S, -12, -1), pal.sombra, 1);
  linea(g, ...sobreT(S, -11, 1), ...sobreT(S, -12, 9), pal.sombra, 1);
  // peto del delantal, centrado en el pecho, con sus dos tirantes
  poligono(g, [sobreK(C, 4, -2), sobreK(C, 4, 5), sobreT(W, 1, 5.5), sobreT(S, -9, 6 + gd * 0.5), sobreT(S, -9, -3 + gt * 0.5)], BLANCO);
  linea(g, ...sobreT(S, -9, -3), ...sobreT(S, 0, -6), BLANCO, 1);
  linea(g, ...sobreT(S, -9, 6), ...sobreT(S, 0, 7), BLANCO, 1);
  linea(g, ...sobreK(C, 5, 2), ...sobreT(S, -9, 1.5), BLANCO_S, 1);
  // corsé: cinta oscura con cordones, y la cinta del delantal atada atrás en lazo
  poligono(g, [sobreK(C, 0, -7.5), sobreK(C, 0, 7.5), sobreK(C, 4, 7), sobreK(C, 4, -7)], pal.sombra);
  for (let k = 0; k < 3; k++) { const b = sobreK(C, 1 + k * 1.2, -1 + (k & 1)); rect(g, b[0], b[1], 2, 1, pal.lazoS); }
  linea(g, ...sobreK(C, 1, -7.5), ...sobreK(C, 1, 7.5), BLANCO, 1);
  const nudo = sobreK(C, 1, -8), ondea = Math.round(Math.sin(tick / 9) + P.falda * 0.4);
  rect(g, nudo[0] - 3, nudo[1] - 2, 3, 3, BLANCO); rect(g, nudo[0] - 1, nudo[1] - 1, 1, 1, BLANCO_S);
  linea(g, nudo[0] - 1, nudo[1] + 1, nudo[0] - 3 - ondea, nudo[1] + 6, BLANCO, 1);
  linea(g, nudo[0], nudo[1] + 1, nudo[0] - 1 - ondea, nudo[1] + 7, BLANCO_S, 1);
  for (let i = 0; i < 2; i++) { const b = sobreT(S, -2 - i * 3, 1.5); rect(g, b[0], b[1], 1, 1, ORO); }      // botones sobre el peto
  // hombro lejano: su manga abullonada asoma por el costado de atrás (de perfil queda tapado por el pecho)
  const hL = sobreT(S, -1, -10 + gt);
  if (P.giro < 0.55) {
  disco(g, hL[0], hL[1], 4, "#0a0710");
  disco(g, hL[0], hL[1], 3, aclarar(pal.vestido, 0.1));
  rect(g, hL[0] - 1, hL[1] - 2, 2, 1, aclarar(pal.luz, 0.2));
  }

  // cuello, cabeza, orejas, cofia y puro
  const cuello = sobre(S, 2, 1 + P.giro * 2);
  rect(g, cuello[0] - 5, cuello[1] - 1, 11, 3, BLANCO);
  // cara de tres cuartos: frente, mejillas y una mandíbula cuadrada, sin hocico
  const hx = Math.round(H[0]), hy = Math.round(H[1]);
  const gh = lienzoCabeza();
  gh.clearRect(0, 0, ANCHO, ALTO);
  rect(gh, hx - 5, hy - 6, 12, 12, PIEL);
  rect(gh, hx - 4, hy + 6, 10, 2, PIEL);                             // mandíbula cuadrada
  rect(gh, hx - 5, hy - 6, 2, 13, PIEL_S);                           // lado en sombra
  rect(gh, hx - 3, hy + 7, 8, 1, PIEL_S);
  rect(gh, hx + 6, hy + 2, 1, 1, PIEL_S);                            // sombra de la nariz, sin sobresalir
  // pelo: masa de arriba, flequillo recto y mechones a los lados
  rect(gh, hx - 7, hy - 11, 15, 6, PELO);
  for (let i = 0; i < 13; i += 2) rect(gh, hx - 5 + i, hy - 5, 2, 1 + ((i >> 1) % 2), PELO);
  rect(gh, hx - 8, hy - 7, 4, 16, PELO);                             // mechón de atrás
  rect(gh, hx + 7, hy - 7, 2, 6, PELO);                              // mechón de delante
  rect(gh, hx - 6, hy - 10, 6, 1, PELO_L);
  // orejas de gato con el interior rosado
  poligono(gh, [[hx - 8, hy - 10], [hx - 2, hy - 10], [hx - 7, hy - 18]], PELO);
  poligono(gh, [[hx - 6, hy - 11], [hx - 4, hy - 11], [hx - 6, hy - 15]], pal.lazoS);
  poligono(gh, [[hx + 2, hy - 10], [hx + 8, hy - 10], [hx + 6, hy - 18]], PELO);
  poligono(gh, [[hx + 4, hy - 11], [hx + 6, hy - 11], [hx + 6, hy - 15]], pal.lazoS);
  // cofia de volantes
  rect(gh, hx - 5, hy - 12, 11, 2, BLANCO);
  for (let i = -5; i < 6; i += 2) rect(gh, hx + i, hy - 13, 1, 1, BLANCO);
  rect(gh, hx - 5, hy - 11, 11, 1, BLANCO_S);
  // dos ojos entornados y cejas de enfado
  const oy = hy - 1;
  for (const [ox, w] of [[hx - 2, 2], [hx + 3, 3]] as [number, number][]) {
    if (P.ojos === 1) rect(gh, ox, oy, w, 1, OJO);
    else {
      rect(gh, ox, oy, w, P.ojos === 2 ? 2 : 1, OJO);
      rect(gh, ox, oy - 1, w, 1, PIEL_S);
    }
  }
  linea(gh, hx - 3, oy - 3, hx, oy - 2, PELO, 1);
  linea(gh, hx + 2, oy - 2, hx + 6, oy - 4, PELO, 1);
  rect(gh, hx + 1, hy + 4, 4, 1, PIEL_S);                            // boca torcida
  // puro en la comisura
  linea(gh, hx + 4, hy + 4, hx + 10, hy + 6, PURO, 2);
  rect(gh, hx + 10, hy + 6, 2, 2, BRASA);
  if (P.brasa && (tick & 4)) { rect(gh, hx + 11, hy + 5, 2, 2, "#ffd27a"); rect(gh, hx + 12, hy + 6, 1, 1, "#fff2c8"); }
  if (!P.humo) {
    const humo = (tick >> 2) % 14;
    rect(gh, hx + 11 + (humo >> 2), hy + 4 - humo, 1, 1, "#9a96a0");
    rect(gh, hx + 12 - ((humo + 7) >> 3), hy + 4 - ((humo + 7) % 14), 2, 1, "#7a7680");
  }
  // la cabeza gira sobre el cuello: sigue la inclinación del torso y suma la suya propia (cabezazo, crujir el cuello...)
  const pivote: V = [hx, hy + 8];
  const inclina = Math.atan2(ux, -uy) * 0.8 + P.cabGiro;
  g.save();
  g.imageSmoothingEnabled = false;
  g.translate(pivote[0], pivote[1]); g.rotate(inclina); g.translate(-pivote[0], -pivote[1]);
  g.drawImage(gh.canvas, 0, 0);
  g.restore();
  if (P.humo) {
    // la bocanada: bolas de humo que salen de la boca hacia delante, suben, crecen y se deshacen
    for (let i = 0; i < 7; i++) {
      const edad = P.humo - i * 4;
      if (edad <= 0 || edad > 60) continue;
      const x = hx + 7 + edad * 0.75 + Math.sin(edad / 6 + i) * 1.5, y = hy + 4 - edad * 0.32 - (i % 3);
      const r = Math.min(6, 1 + Math.floor(edad / 8));
      if (edad > 40 && (edad + i) % 3 === 0) continue;                // se deshace a trozos
      disco(g, x, y, r, edad < 30 ? "#b4b0ba" : "#8e8a96");
      if (r > 1) disco(g, x - 1, y - 1, r - 1, edad < 30 ? "#d2cfd6" : "#a7a3ae");
    }
  }
  if (P.cruje) {
    // crujido del cuello: tres rayitas que saltan de la nuca
    const n = P.cruje, cx = hx - 5, cy = hy + 7, l = n < 4 ? n : 8 - n;
    if (l > 0) {
      linea(g, cx - 1, cy - 1, cx - 1 - l, cy - 1 - l, "#fff2c8", 1);
      linea(g, cx - 2, cy + 1, cx - 2 - l - 1, cy + 1, "#fff2c8", 1);
      linea(g, cx - 1, cy + 3, cx - 1 - l, cy + 3 + l, "#fff2c8", 1);
    }
  }
  // lazo y cascabel
  // lazo pequeño bajo el cuello blanco (dos lazadas y el nudo) y cascabel
  const lz: V = [Math.round(cuello[0]) + 1, Math.round(cuello[1]) + 2];
  rect(g, lz[0] - 3, lz[1] - 1, 2, 3, pal.lazo);
  rect(g, lz[0] + 2, lz[1] - 1, 2, 3, pal.lazo);
  rect(g, lz[0] - 1, lz[1], 3, 1, pal.lazoS);
  rect(g, lz[0], lz[1] + 1, 1, 2, ORO);

  // brazo delantero y hachuela
  const objetivoD: V = [OX + P.md[0], OY + P.md[1]];
  // el hombro se encoge un poco al levantar el brazo por encima de él
  const hD0 = sobre(S, -2, 9 + P.giro * 5.5);
  const encoge = Math.max(0, Math.min(2, (hD0[1] - objetivoD[1] - 6) / 8));
  const hD: V = [hD0[0], hD0[1] - encoge];
  // el brazo nunca llega del todo estirado: el codo siempre conserva algo de flexión (salvo en el estirón)
  const mD = alcance(hD, objetivoD, (P.smear ? 19.5 : 18.2) * P.estira);
  const cIk = ik(hD, mD, 10 * P.estira, 10 * P.estira, 1);
  const cD: V = P.codoK > 0 ? mezclarV(cIk, [OX + P.codo[0], OY + P.codo[1]], P.codoK) : cIk;
  // muñeca: la hachuela se queda atrás cuando el antebrazo acelera y luego se adelanta, como un látigo
  const hachaVista = P.hacha + (P.hoja > 0 ? muneca(l, tick, Math.atan2(mD[1] - cD[1], mD[0] - cD[0])) : 0);
  // la manga delantera lleva borde oscuro y es algo más clara que el vestido: si no, el brazo se funde con el torso
  // y el antebrazo parece salir del pecho
  miembro(g, hD, cD, 4.4, 3.6, "#0a0710", "#0a0710", null, 0.6, 1);
  const manga = aclarar(pal.vestido, 0.2), mangaLuz = aclarar(pal.luz, 0.35);
  miembro(g, hD, cD, 3.4, 2.6, manga, pal.vestido, mangaLuz, 0.6, 1);
  disco(g, hD[0], hD[1], 4, "#0a0710");
  disco(g, hD[0], hD[1], 3, manga);
  rect(g, hD[0] - 1, hD[1] - 3, 3, 1, mangaLuz);
  disco(g, hD[0] - 1, hD[1] + 1, 2, pal.vestido);
  miembro(g, cD, mD, 2.8, 1.9, PIEL, PIEL_S, PIEL_L, 1.1, 1);
  if (P.hoja > 0) {
    if (P.smear) {
      // estirón: la hachuela se alarga y deja una copia tenue algo atrás
      g.save(); g.globalAlpha = 0.45; hachuela(g, mD, hachaVista + 0.35, 18); g.restore();
      hachuela(g, mD, hachaVista, 19);
    } else hachuela(g, mD, hachaVista, 15);
  }
  else {
    // al hombro: el tramo de mango entre la mano y el hombro va por encima del antebrazo; el resto, por detrás
    const dx = Math.cos(P.hacha), dy = Math.sin(P.hacha);
    linea(g, mD[0] - dx * 2, mD[1] - dy * 2, mD[0] + dx * 4, mD[1] + dy * 4, MADERA, 2);
    // solo el trozo entre la mano y el borde del cuello va por delante; el resto pasa por detrás de la nuca
  }
  rect(g, cD[0] - 1, cD[1] + 2, 3, 2, BLANCO);                     // puño blanco de la manga
  mano(g, mD, hachaVista, "agarre", PIEL, PIEL_S);
}

/* Retrato de busto para el marcador (32×32): la cabeza y los hombros, mirando a la derecha */
export function retrato(g: CanvasRenderingContext2D, paleta: number, tick: number): void {
  const falso = { estado: "quieto", x: 0, y: 0, vy: 0, iy: 0, suelo: 0, recursos: {}, golpe: null, golpeT: 0, carga: 0, dir: 1 } as unknown as Luchador;
  g.save();
  g.translate(-OX + 12, -OY + 74);
  dibujar(g, falso, null, tick, paleta);
  g.restore();
}
