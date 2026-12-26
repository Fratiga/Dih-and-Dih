/* Brawl: escenarios de prueba (fases 1 y 2). Vista de 640×360 píxeles; los límites marcan dónde se
   pierde una vida. Duel: una plataforma principal simétrica. Brawl: suelo ancho y más plataformas
   en varias alturas. Los escenarios de la campaña llegan en la fase 4. */
import type { DefEscenario } from "../sim/tipos.ts";

export const DUEL_PRUEBA: DefEscenario = {
  id: "duel-prueba", nombre: "Duel de prueba", modalidad: "duel",
  ancho: 640, alto: 360,
  plataformas: [
    { x: 130, y: 250, w: 380, h: 150, tipo: "solida", pared: true, etiquetas: ["piedra"] },
    { x: 200, y: 172, w: 76, h: 6, tipo: "atravesable", etiquetas: ["madera"] },
    { x: 364, y: 172, w: 76, h: 6, tipo: "atravesable", etiquetas: ["madera"] },
  ],
  limites: { izq: -130, der: 770, arr: -210, aba: 480 },
  apariciones: [{ x: 230, y: 250 }, { x: 410, y: 250 }, { x: 180, y: 250 }, { x: 460, y: 250 }],
  reaparicion: { x: 320, y: 110 },
  colores: { cielo: "#1d2433", fondo: "#2a3246", suelo: "#5a5f6e", borde: "#8a90a0" },
};

export const BRAWL_PRUEBA: DefEscenario = {
  id: "brawl-prueba", nombre: "Brawl de prueba", modalidad: "brawl",
  ancho: 640, alto: 360,
  plataformas: [
    { x: 70, y: 270, w: 500, h: 130, tipo: "solida", pared: true, etiquetas: ["madera"] },
    { x: 120, y: 200, w: 112, h: 6, tipo: "atravesable", etiquetas: ["madera"] },
    { x: 408, y: 200, w: 112, h: 6, tipo: "atravesable", etiquetas: ["madera"] },
    { x: 262, y: 138, w: 116, h: 6, tipo: "atravesable", etiquetas: ["madera"] },
  ],
  limites: { izq: -170, der: 810, arr: -230, aba: 500 },
  apariciones: [{ x: 150, y: 270 }, { x: 490, y: 270 }, { x: 270, y: 270 }, { x: 370, y: 270 }],
  reaparicion: { x: 320, y: 80 },
  colores: { cielo: "#221d2a", fondo: "#33293b", suelo: "#6b5240", borde: "#a07c5c" },
};

/* La atalaya de la balista (Kigan, la noche del asedio del dragón): primer escenario en 3D
   (fondo3d/atalaya.ts). De momento con la misma disposición que el Brawl de prueba. */
export const ATALAYA: DefEscenario = {
  id: "atalaya", nombre: "La atalaya de la balista", modalidad: "brawl",
  ancho: 640, alto: 360,
  plataformas: [
    { x: 70, y: 270, w: 500, h: 130, tipo: "solida", pared: true, etiquetas: ["piedra"] },
    { x: 262, y: 138, w: 116, h: 6, tipo: "atravesable", etiquetas: ["madera"] },
    { x: 120, y: 200, w: 112, h: 6, tipo: "atravesable", etiquetas: ["madera"] },
    { x: 408, y: 200, w: 112, h: 6, tipo: "atravesable", etiquetas: ["madera"] },
  ],
  limites: { izq: -170, der: 810, arr: -230, aba: 500 },
  apariciones: [{ x: 150, y: 270 }, { x: 490, y: 270 }, { x: 270, y: 270 }, { x: 370, y: 270 }],
  reaparicion: { x: 320, y: 80 },
  colores: { cielo: "#2b1d20", fondo: "#3a2a2c", suelo: "#7a7268", borde: "#a89c8a" },
  fondo3d: "atalaya",
};

/* Claro de la Espesura (Duel): un afloramiento de roca con musgo y dos ramas de los árboles viejos
   (fondo3d/claro.ts). Misma disposición que el Duel de prueba. */
export const CLARO: DefEscenario = {
  id: "claro-espesura", nombre: "Claro de la Espesura", modalidad: "duel",
  ancho: 640, alto: 360,
  plataformas: [
    { x: 130, y: 250, w: 380, h: 150, tipo: "solida", pared: true, etiquetas: ["piedra"] },
    { x: 200, y: 172, w: 76, h: 6, tipo: "atravesable", etiquetas: ["madera"] },
    { x: 364, y: 172, w: 76, h: 6, tipo: "atravesable", etiquetas: ["madera"] },
  ],
  limites: { izq: -130, der: 770, arr: -210, aba: 480 },
  apariciones: [{ x: 230, y: 250 }, { x: 410, y: 250 }, { x: 180, y: 250 }, { x: 460, y: 250 }],
  reaparicion: { x: 320, y: 110 },
  colores: { cielo: "#8f9a92", fondo: "#6e7a6a", suelo: "#6f8a4a", borde: "#8aa05a" },
  fondo3d: "claro",
};

/* La Taberna del Gigante (Brawl): el salón en corte, con las galerías y la lámpara de rueda
   (fondo3d/taberna.ts). Misma disposición que el Brawl de prueba. */
export const TABERNA: DefEscenario = {
  id: "taberna-gigante", nombre: "La Taberna del Gigante", modalidad: "brawl",
  ancho: 640, alto: 360,
  plataformas: [
    { x: 70, y: 270, w: 500, h: 130, tipo: "solida", pared: true, etiquetas: ["madera"] },
    { x: 262, y: 138, w: 116, h: 6, tipo: "atravesable", etiquetas: ["madera"] },
    { x: 120, y: 200, w: 112, h: 6, tipo: "atravesable", etiquetas: ["madera"] },
    { x: 408, y: 200, w: 112, h: 6, tipo: "atravesable", etiquetas: ["madera"] },
  ],
  limites: { izq: -170, der: 810, arr: -230, aba: 500 },
  apariciones: [{ x: 150, y: 270 }, { x: 490, y: 270 }, { x: 270, y: 270 }, { x: 370, y: 270 }],
  reaparicion: { x: 320, y: 80 },
  colores: { cielo: "#121624", fondo: "#3a2a22", suelo: "#a87448", borde: "#c89060" },
  fondo3d: "taberna",
};

export const ESCENARIOS_PRUEBA: DefEscenario[] = [DUEL_PRUEBA, BRAWL_PRUEBA, ATALAYA, CLARO, TABERNA];
