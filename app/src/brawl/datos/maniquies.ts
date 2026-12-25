/* Brawl: maniquíes de prueba para las fases 1 y 2. No son personajes de la campaña: sirven para
   probar el sistema de combate antes de diseñar los kits de verdad (que salen de las fichas).
   Hay uno ligero y uno pesado para probar los extremos de peso y velocidad.
   Cajas en píxeles, relativas a los pies y mirando a la derecha (y negativa = arriba). */
import type { CajaGolpe, DefPersonaje, Golpe } from "../sim/tipos.ts";
import { CASSIUS } from "./personajes/cassius.ts";

const c = (x: number, y: number, w: number, h: number, ini: number, fin: number, dano: number, angulo: number, base: number, escala: number, grupo = 1, pausaExtra = 0): CajaGolpe =>
  ({ x, y, w, h, ini, fin, dano, angulo, base, escala, grupo, pausaExtra });

/* El mismo golpe con las cajas y el daño a otra escala: el pesado es más grande y pega más fuerte */
function escalar(g: Golpe, k: number, kd: number, kt: number): Golpe {
  return {
    ...g,
    total: Math.round(g.total * kt),
    aterrizaje: g.aterrizaje ? Math.round(g.aterrizaje * kt) : undefined,
    cajas: g.cajas.map((b) => ({ ...b, x: Math.round(b.x * k), y: Math.round(b.y * k), w: Math.round(b.w * k), h: Math.round(b.h * k), ini: Math.round(b.ini * kt), fin: Math.round(b.fin * kt), dano: Math.round(b.dano * kd), base: b.base * 1.05 })),
    impulsos: g.impulsos?.map((i) => ({ ...i, t: Math.round(i.t * kt) })),
    cancelar: g.cancelar?.map((v) => ({ ...v, desde: Math.round(v.desde * kt), hasta: v.hasta === undefined ? undefined : Math.round(v.hasta * kt) })),
    carga: g.carga ? { t: Math.round(g.carga.t * kt), max: g.carga.max } : undefined,
    lanzamiento: g.lanzamiento ? { ...g.lanzamiento, t: Math.round(g.lanzamiento.t * kt), dano: Math.round(g.lanzamiento.dano * kd) } : undefined,
    proyectil: g.proyectil ? { t: Math.round(g.proyectil.t * kt), def: { ...g.proyectil.def, w: g.proyectil.def.w * k, h: g.proyectil.def.h * k, dano: Math.round(g.proyectil.def.dano * kd), x: g.proyectil.def.x * k, y: g.proyectil.def.y * k } } : undefined,
  };
}

const GOLPES_LIGERO: DefPersonaje["golpes"] = {
  ligero: { total: 14, cajas: [c(6, -34, 18, 12, 3, 5, 3, 40, 4, 0.2)] },
  medio: { total: 22, cajas: [c(8, -30, 24, 12, 6, 9, 7, 35, 6, 0.5)] },
  fuerte: { total: 40, carga: { t: 8, max: 60 }, cajas: [c(10, -34, 30, 16, 13, 16, 14, 40, 8, 1.0, 1, 2)] },
  ligero_abajo: { total: 12, cajas: [c(6, -12, 18, 10, 3, 5, 3, 20, 4, 0.2)] },
  medio_abajo: { total: 18, cajas: [c(4, -10, 26, 10, 5, 7, 5, 20, 5, 0.35)] },
  fuerte_abajo: { total: 40, carga: { t: 8, max: 60 }, cajas: [c(6, -12, 30, 12, 12, 15, 12, 30, 7.5, 0.9), c(-36, -12, 30, 12, 12, 15, 12, 150, 7.5, 0.9)] },
  antiaereo: { total: 40, carga: { t: 8, max: 60 }, cajas: [c(-16, -74, 32, 30, 12, 17, 13, 88, 8, 0.95)] },
  carrera: { total: 30, sinFriccion: true, impulsos: [{ t: 1, vx: 4.5 }, { t: 14, vx: 1 }], cajas: [c(6, -30, 26, 18, 6, 12, 8, 45, 7, 0.5)] },
  aire_neutro: { total: 24, aereo: true, aterrizaje: 6, cajas: [c(-16, -46, 32, 40, 4, 12, 7, 45, 5.5, 0.4)] },
  aire_adelante: { total: 28, aereo: true, aterrizaje: 8, cajas: [c(8, -36, 22, 18, 7, 10, 9, 40, 7, 0.6)] },
  aire_atras: { total: 26, aereo: true, aterrizaje: 8, cajas: [c(-30, -30, 22, 14, 6, 10, 10, 140, 7.5, 0.7)] },
  aire_arriba: { total: 26, aereo: true, aterrizaje: 7, cajas: [c(-14, -62, 28, 20, 6, 11, 8, 85, 6.5, 0.55)] },
  aire_abajo: { total: 32, aereo: true, aterrizaje: 12, cajas: [c(-10, -6, 20, 14, 9, 13, 10, 270, 5, 0.5)] },
  esp_neutral: {
    total: 30, cajas: [],
    proyectil: { t: 10, def: { w: 10, h: 6, vx: 6, vida: 60, x: 16, y: -30, dano: 5, angulo: 35, base: 4, escala: 0.25, fuerza: 3 } },
  },
  esp_lado: { total: 34, sinFriccion: true, impulsos: [{ t: 6, vx: 7, vy: 0 }, { t: 16, vx: 1 }], cajas: [c(6, -34, 24, 22, 7, 14, 9, 30, 6.5, 0.55)] },
  esp_arriba: { total: 34, indefenso: true, impulsos: [{ t: 5, vy: -11, vx: 1.5 }], cajas: [c(-14, -58, 28, 40, 5, 14, 8, 80, 7, 0.5)] },
  esp_abajo: { total: 36, aereo: true, aterrizaje: 10, impulsos: [{ t: 8, vy: 11, vx: 3 }], cajas: [c(-6, -12, 24, 16, 8, 26, 9, 300, 6, 0.45)] },
  agarre: { total: 30, agarre: true, cajas: [c(6, -40, 22, 34, 7, 9, 0, 0, 0, 0)] },
  lanzar_adelante: { total: 24, cajas: [], lanzamiento: { t: 8, dano: 8, angulo: 40, base: 8, escala: 0.6 } },
  lanzar_atras: { total: 26, cajas: [], lanzamiento: { t: 10, dano: 9, angulo: 140, base: 8, escala: 0.65 } },
  lanzar_arriba: { total: 24, cajas: [], lanzamiento: { t: 8, dano: 7, angulo: 90, base: 8, escala: 0.6 } },
  lanzar_abajo: { total: 24, cajas: [], lanzamiento: { t: 8, dano: 6, angulo: 270, base: 5, escala: 0.4 } },
  levantarse: { total: 30, cajas: [c(-34, -16, 68, 14, 8, 12, 6, 30, 6, 0.3)] },
  definitiva: {
    total: 70, invulnerable: [1, 24],
    cajas: [c(-50, -80, 100, 90, 22, 24, 10, 80, 6, 0.4, 1), c(-70, -90, 140, 100, 36, 40, 18, 45, 10, 1.1, 2, 6)],
  },
};

export const MANIQUI_LIGERO: DefPersonaje = {
  id: "maniqui-ligero", nombre: "Maniquí ligero",
  ancho: 22, alto: 48, mRetroceso: 1.1,
  caminar: 2.0, correr: 4.2, accSuelo: 0.5, friccion: 0.45,
  accAire: 0.35, velAire: 3.2, friccionAire: 0.08,
  gravedad: 0.42, caidaMax: 6.5, caidaRapida: 10,
  salto: 9.0, saltoCorto: 6.0, saltoAire: 8.2, saltosAire: 1,
  paredVx: 4, paredVy: 8.5, esquivaAire: 70, rodar: 70,
  golpes: GOLPES_LIGERO,
};

const pesados = Object.fromEntries(Object.entries(GOLPES_LIGERO).map(([id, g]) => [id, escalar(g as Golpe, 1.25, 1.4, 1.25)])) as DefPersonaje["golpes"];
pesados.esp_neutral = { total: 44, cajas: [c(12, -42, 36, 20, 18, 22, 16, 40, 9, 1.0, 1, 3)] };
pesados.esp_abajo = {
  total: 44, aereo: true, aterrizaje: 14, impulsos: [{ t: 6, vy: 12 }],
  cajas: [c(-12, -10, 24, 14, 6, 30, 10, 270, 6, 0.5, 1), c(-40, -10, 80, 10, 30, 34, 6, 60, 6, 0.4, 2)],
};

export const MANIQUI_PESADO: DefPersonaje = {
  id: "maniqui-pesado", nombre: "Maniquí pesado",
  ancho: 30, alto: 58, mRetroceso: 0.88,
  caminar: 1.6, correr: 3.3, accSuelo: 0.35, friccion: 0.5,
  accAire: 0.25, velAire: 2.6, friccionAire: 0.06,
  gravedad: 0.5, caidaMax: 7.5, caidaRapida: 11,
  salto: 9.4, saltoCorto: 6.2, saltoAire: 8.6, saltosAire: 1,
  paredVx: 3.5, paredVy: 8.5, esquivaAire: 60, rodar: 60,
  golpes: pesados,
};

export const PERSONAJES_PRUEBA: DefPersonaje[] = [MANIQUI_LIGERO, MANIQUI_PESADO];

/* Personajes de la campaña ya hechos */
import { TORVRENA } from "./personajes/torvrena.ts";
import { HOOEY } from "./personajes/hooey.ts";
import { LAIA } from "./personajes/laia.ts";
import { ELEDAR } from "./personajes/eledar.ts";
import { DARIAN } from "./personajes/darian.ts";
import { RYN } from "./personajes/ryn.ts";
export const PERSONAJES: DefPersonaje[] = [TORVRENA, MANIQUI_LIGERO, MANIQUI_PESADO, CASSIUS, HOOEY, LAIA, ELEDAR, DARIAN, RYN];
