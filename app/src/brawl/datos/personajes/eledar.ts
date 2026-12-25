/* Brawl: Eledar, el que juega con las cartas que le tocan. Kit aprobado el 24-dic-2026 (docs/juego-de-pelea.md).
   Fuente: su ficha (Cartomante de nivel 7 con Afinidad de Bastos; Carisma 22, Destreza 16, Constitución 16, Fuerza 12;
   1,82 m, esbelto), la clase y la subclase de la biblioteca, la crónica y su carta de Triunfos.
   Pelea con cartas entre los dedos (sus filos cortan) y conjura con la tirada: las reglas de las cartas viven en
   sim/kit-eledar.ts. Medio-ligero. Cajas en píxeles, relativas a los pies, mirando a la derecha; las cifras son de
   partida y se ajustan probando. */
import "../../sim/kit-eledar.ts";
import { conRitmo } from "../ritmo.ts";
import type { CajaGolpe, DefPersonaje } from "../../sim/tipos.ts";

const c = (x: number, y: number, w: number, h: number, ini: number, fin: number, dano: number, angulo: number, base: number, escala: number, grupo = 1, pausaExtra = 0): CajaGolpe =>
  ({ x, y, w, h, ini, fin, dano, angulo, base, escala, grupo, pausaExtra });

/* sin el ritmo lento de los ligeros y medios (datos/ritmo.ts): para comparar tiempos */
export const ELEDAR_BASE: DefPersonaje = {
  id: "eledar", nombre: "Eledar",
  ancho: 20, alto: 64, mRetroceso: 1.05,
  caminar: 1.6, correr: 4.0, accSuelo: 0.45, friccion: 0.5,
  accAire: 0.3, velAire: 3.0, friccionAire: 0.06,
  gravedad: 0.46, caidaMax: 7.0, caidaRapida: 10,
  salto: 9.6, saltoCorto: 6.3, saltoAire: 8.8, saltosAire: 1,
  paredVx: 3.8, paredVy: 8.6, esquivaAire: 70, rodar: 68,
  aguante: 85,          // armadura ligera (CA 14)
  disjunto: 3,          // el filo de la carta
  kit: "eledar",
  // la mano (m0..m4, m0 la de arriba), las cartas que vuelven (r0..r4), el zorro, la suerte (Afortunado), la Carta roja
  // en el suelo (roja, rojaT, rojaX, rojaY, rojaC, rojaDir), la fogata (fogT, fogX, fogY) y si ya robó la primera mano (lista)
  recursos: {
    m0: 0, m1: 0, m2: 0, m3: 0, m4: 0, r0: 0, r1: 0, r2: 0, r3: 0, r4: 0,
    zorro: 0, suerte: 3, roja: 0, rojaT: 0, rojaX: 0, rojaY: 0, rojaC: 0, rojaDir: 1, lista: 0, fogT: 0, fogX: 0, fogY: 0,
  },
  movimientos: [
    { pasos: "4,1,2,3,6", golpe: "esp_lado" },                     // media luna hacia delante: Carta roja (o Fuego fatuo)
    { pasos: "2,3,6", golpe: "esp_neutral" },                      // ↓↘→: Lanzar carta
    { pasos: "2,8", golpe: "esp_arriba" },                         // ↓↑: Paso brumoso
    { pasos: "1|2|3,4|5|6|7|8|9,1|2|3", golpe: "esp_abajo" },      // ↓·↓: Mulligan
  ],
  golpes: {
    // ---- con las cartas entre los dedos: sus filos cortan ----
    ligero: { total: 16, tipo: "cortante", cajas: [c(8, -48, 18, 10, 5, 7, 3, 45, 4, 0.2)] },                       // corte rápido con una carta
    medio: { total: 26, tipo: "cortante", cajas: [c(6, -54, 26, 26, 8, 11, 6, 40, 5.5, 0.45)] },                    // abanico de cartas en arco
    fuerte: { total: 40, carga: { t: 9, max: 60 }, cajas: [c(10, -48, 30, 14, 13, 16, 12, 38, 7.5, 0.95, 1, 2)] },  // Golpe certero: la carta cargada de luz
    ligero_abajo: { total: 16, tipo: "cortante", cajas: [c(8, -12, 20, 10, 5, 7, 3, 20, 3.5, 0.2)] },               // carta a ras del suelo
    medio_abajo: { total: 26, cajas: [c(4, -10, 26, 10, 8, 11, 6, 25, 5, 0.4)] },                                   // barrido con la pierna
    fuerte_abajo: { total: 40, carga: { t: 9, max: 60 }, tipo: "cortante", cajas: [c(-8, -16, 46, 16, 13, 17, 11, 80, 7, 0.85, 1, 2)] },   // abanico que brota del suelo
    ligero_arriba: { total: 16, tipo: "cortante", cajas: [c(-2, -76, 18, 22, 5, 7, 3, 88, 4, 0.25)] },              // carta hacia arriba
    medio_arriba: { total: 26, tipo: "cortante", cajas: [c(-12, -84, 32, 26, 8, 11, 6, 90, 5.5, 0.45)] },           // arco de cartas por encima
    antiaereo: { total: 40, carga: { t: 9, max: 60 }, tipo: "cortante", cajas: [c(-2, -92, 24, 44, 12, 16, 11, 88, 7, 0.9)] },   // espiral de cartas hacia arriba
    carrera: { total: 32, sinFriccion: true, impulsos: [{ t: 1, vx: 4.2 }, { t: 14, vx: 1 }], cajas: [c(6, -32, 24, 26, 7, 12, 6, 35, 5.5, 0.4)] },   // se desliza con el abrigo
    // aéreos de Medio; los de Ligero y Fuerte salen de estos (sim/aereos.ts)
    aire_neutro: { total: 28, aereo: true, aterrizaje: 8, tipo: "cortante", cajas: [c(-16, -54, 40, 36, 6, 13, 6, 50, 5, 0.4)] },    // cartas en remolino
    aire_adelante: { total: 28, aereo: true, aterrizaje: 9, tipo: "cortante", cajas: [c(6, -48, 24, 20, 8, 11, 8, 40, 6, 0.55)] },   // tajo de carta
    aire_atras: { total: 26, aereo: true, aterrizaje: 8, cajas: [c(-26, -36, 20, 16, 7, 10, 8, 140, 6.5, 0.6)] },                     // coz de bota
    aire_arriba: { total: 26, aereo: true, aterrizaje: 7, tipo: "cortante", cajas: [c(-10, -84, 28, 24, 7, 10, 7, 88, 5.5, 0.45)] },  // abanico hacia arriba
    aire_abajo: { total: 32, aereo: true, aterrizaje: 12, tipo: "cortante", cajas: [c(-8, -6, 20, 16, 10, 15, 8, 270, 5, 0.5)] },     // lluvia de cartas
    // ---- especiales (reglas en sim/kit-eledar.ts) ----
    esp_neutral: { total: 34, cajas: [] },                                                          // Lanzar carta (la carta sale en el 14)
    esp_lado: { total: 30, cajas: [] },                                                             // Carta roja (sale en el 12)
    esp_k_fuego: { total: 28, cajas: [] },                                                          // Fuego fatuo (el zorro sale en el 10)
    esp_k_escarcha: { total: 28, cajas: [] },                                                       // Rayo de escarcha (con Medio; sale en el 9)
    esp_k_fogata: { total: 30, cajas: [] },                                                         // Crear fogata (con Medio; prende en el 12)
    esp_arriba: { total: 26, indefenso: true, invulnerable: [3, 12], impulsos: [{ t: 6, vx: 3, vy: -9.8 }], cajas: [] },   // Paso brumoso
    esp_abajo: { total: 48, cajas: [] },                                                            // Mulligan (rehace la mano en el 36)
    // agarre y lanzamientos
    agarre: { total: 32, agarre: true, cajas: [c(6, -48, 24, 40, 7, 9, 0, 0, 0, 0)] },
    lanzar_adelante: { total: 26, cajas: [], lanzamiento: { t: 10, dano: 7, angulo: 38, base: 7, escala: 0.55 } },
    lanzar_atras: { total: 28, cajas: [], lanzamiento: { t: 11, dano: 8, angulo: 140, base: 7.5, escala: 0.6 } },
    lanzar_arriba: { total: 26, cajas: [], lanzamiento: { t: 10, dano: 7, angulo: 88, base: 7, escala: 0.55 } },
    lanzar_abajo: { total: 30, cajas: [], lanzamiento: { t: 12, dano: 7, angulo: 270, base: 0, escala: 0, tumbar: true } },
    agarre_especial: { total: 30, cajas: [], lanzamiento: { t: 12, dano: 8, angulo: 35, base: 6, escala: 0.4 } },   // Toque vampírico
    burla: { total: 54, cajas: [] },                                                                // Afortunado (t 34)
    levantarse: { total: 30, cajas: [c(-30, -16, 60, 14, 8, 12, 4, 30, 5, 0.25)] },
    definitiva: { total: 80, invulnerable: [1, 34], cajas: [] },                                    // La Estrella (t 40 y 70)
  },
};
export const ELEDAR: DefPersonaje = conRitmo(ELEDAR_BASE);
