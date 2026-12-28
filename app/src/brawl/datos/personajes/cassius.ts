/* Brawl: Cassius Coldgrave, el pistolero que no quiere pelear. Kit aprobado el 9-dic-2026 (docs/juego-de-pelea.md).
   Fuente: su ficha (Destreza 24, Fuerza 10, ballesta 1d10+1d8, Marca del cazador, Golpe del céfiro, Zancada, Asesino de
   colosos, Defensa ante ataques múltiples), la crónica y su carta de Triunfos («Cobarde»).
   Con la ballesta es temible; sin ella, un desastre: golpes cortos, flojos y torpes. Ligero y frágil, con la guardia
   floja. La postura de tiro, el cargador, el coraje y la marca viven en sim/kits.ts.
   Cajas en píxeles, relativas a los pies, mirando a la derecha. Las cifras son de partida y se ajustan probando. */
import { B } from "../../sim/tipos.ts";
import { conRitmo } from "../ritmo.ts";
import type { CajaGolpe, DefPersonaje } from "../../sim/tipos.ts";

const c = (x: number, y: number, w: number, h: number, ini: number, fin: number, dano: number, angulo: number, base: number, escala: number, grupo = 1, pausaExtra = 0): CajaGolpe =>
  ({ x, y, w, h, ini, fin, dano, angulo, base, escala, grupo, pausaExtra });

/* sin el ritmo lento de los ligeros y medios (datos/ritmo.ts): para comparar tiempos */
export const CASSIUS_BASE: DefPersonaje = {
  id: "cassius", nombre: "Cassius",
  ancho: 20, alto: 64, mRetroceso: 1.15,
  caminar: 1.4, correr: 4.0, accSuelo: 0.45, friccion: 0.5,   // andar: 1,9 → 1,4 el 11-dic-2026 (el usuario veía las piernas demasiado rápidas; más zancada ya no cabe)
  accAire: 0.3, velAire: 3.0, friccionAire: 0.06,
  gravedad: 0.46, caidaMax: 7.0, caidaRapida: 10,
  salto: 9.4, saltoCorto: 6.2, saltoAire: 8.6, saltosAire: 1,
  paredVx: 3.8, paredVy: 8.4, esquivaAire: 70, rodar: 70,
  aguante: 70,          // guardia de cobarde: se le rompe enseguida
  disjunto: 4,          // la culata de la ballesta, en los golpes con ella
  kit: "cassius",
  // virotes en el cargador, coraje (0-1000), postura de tiro, mira asentada (0-40), pánico, céfiro cargado, último nivel de carga
  recursos: { virotes: 5, coraje: 1000, postura: 0, mira: 0, panico: 0, cefiro: 0, nivel: 0, clic: 0, sinVirote: 0, calma: 0 },
  movimientos: [
    { pasos: "4,1,2,3,6", golpe: "esp_k_cefiro" },                 // media luna hacia delante: cruzar al rival
    { pasos: "2,1,4,7", golpe: "esp_arriba" },                     // ↓↙←↖: Zancada, huir hacia atrás y arriba
    { pasos: "2,1,4", golpe: "esp_lado" },                         // ↓↙←: echar mano a la funda (en el aire, disparo al vuelo)
    { pasos: "1|2|3|5|6|7|8|9,4,6", golpe: "esp_neutral", ventana: 12 },   // ←→ con el atrás tocado, no mantenido: la marca
    { pasos: "1|2|3,4|5|6|7|8|9,1|2|3", golpe: "esp_abajo" },      // ↓·↓: recargar (en la postura, «¡Cúbreme!»)
    { pasos: "2,3,6", golpe: "definitiva" },                       // ↓↘→ solo para «Sin Perdón» (con Medio y Fuerte): el tropezón es Fuerte corriendo
  ],
  golpes: {
    // las cajas se ajustaron el 27-dic-2026 a lo que se dibuja (las proporciones largas): cada una envuelve el recorrido
    // de lo que golpea, desde un tick antes de pegar, con 5 px de margen (tools/brawl-cajas-cassius.ts); el efecto de
    // cada golpe (arte/cassius-efectos.ts) sigue ese recorrido y se recorta a la caja, así que siempre es algo menor
    // ---- sin la ballesta: los de alguien que no sabe pelear ----
    ligero: { total: 17, cajas: [c(13, -66, 14, 14, 6, 7, 2, 50, 3.5, 0.15)] },                       // bofetada apartando la cara
    medio: { total: 24, cajas: [c(10, -20, 16, 11, 8, 10, 4, 30, 4.5, 0.3)] },                        // patadita a la espinilla
    fuerte: { total: 42, cajas: [c(15, -60, 19, 48, 15, 18, 8, 40, 7, 0.75)] },                       // culatazo que se pasa de largo
    ligero_abajo: { total: 16, cajas: [c(11, -13, 12, 16, 5, 7, 2, 20, 3, 0.15)] },                     // pisotón
    medio_abajo: { total: 28, cajas: [c(12, -13, 14, 13, 9, 12, 3, 20, 3.5, 0.2)] },                   // patada de tierra (ciega)
    fuerte_abajo: { total: 38, cajas: [c(17, -9, 16, 12, 13, 16, 7, 25, 6.5, 0.6)] },                  // barrido que lo deja sentado
    ligero_arriba: { total: 16, cajas: [c(2, -77, 12, 17, 5, 7, 2, 85, 4, 0.2)] },                   // manotazo al aire
    medio_arriba: { total: 26, cajas: [c(-5, -80, 19, 14, 9, 12, 4, 88, 5, 0.35)] },                  // sombrerazo
    antiaereo: { total: 34, cajas: [] },                                                             // disparo hacia arriba (t 9)
    carrera: { total: 32, sinFriccion: true, impulsos: [{ t: 1, vx: 4.2 }, { t: 14, vx: 1 }], cajas: [c(2, -54, 28, 38, 7, 12, 5, 35, 5.5, 0.4)] },   // empujón con los ojos cerrados
    // aéreos: pataleo, patadas torpes, pisotón con las dos botas y un culatazo en picado
    aire_neutro: { total: 28, aereo: true, aterrizaje: 8, cajas: [c(10, -37, 15, 26, 6, 15, 4, 50, 4.5, 0.35)] },
    aire_adelante: { total: 28, aereo: true, aterrizaje: 9, cajas: [c(13, -41, 15, 22, 8, 11, 6, 40, 5.5, 0.5)] },
    aire_atras: { total: 26, aereo: true, aterrizaje: 8, cajas: [c(-26, -31, 26, 22, 7, 10, 6, 140, 6, 0.5)] },
    aire_arriba: { total: 26, aereo: true, aterrizaje: 7, cajas: [c(-10, -80, 22, 32, 7, 10, 5, 88, 5, 0.4)] },
    aire_abajo: { total: 32, aereo: true, aterrizaje: 12, cajas: [c(-2, -13, 14, 16, 10, 15, 7, 270, 5, 0.5)] },
    aire_neutro_l: { total: 20, aereo: true, aterrizaje: 5, cajas: [c(3, -35, 24, 17, 4, 8, 3, 55, 4, 0.25)] },
    aire_adelante_l: { total: 20, aereo: true, aterrizaje: 5, cajas: [c(3, -33, 23, 15, 4, 7, 4, 35, 4.5, 0.3)] },
    aire_atras_l: { total: 20, aereo: true, aterrizaje: 5, cajas: [c(-24, -31, 29, 21, 4, 7, 4, 145, 4.5, 0.3)] },
    aire_arriba_l: { total: 20, aereo: true, aterrizaje: 5, cajas: [c(-14, -79, 27, 32, 4, 7, 3, 90, 4.5, 0.3)] },
    aire_abajo_l: { total: 22, aereo: true, aterrizaje: 6, cajas: [c(-1, -12, 12, 17, 5, 9, 4, 80, 4, 0.25)] },
    aire_neutro_f: { total: 36, aereo: true, aterrizaje: 12, cajas: [c(0, -63, 42, 51, 9, 16, 7, 45, 6, 0.6)] },
    aire_adelante_f: { total: 38, aereo: true, aterrizaje: 13, cajas: [c(13, -53, 19, 44, 12, 15, 9, 35, 7, 0.75)] },   // culatazo de frente
    aire_atras_f: { total: 34, aereo: true, aterrizaje: 12, cajas: [c(-37, -55, 20, 12, 10, 13, 9, 145, 7, 0.75)] },
    aire_arriba_f: { total: 34, aereo: true, aterrizaje: 11, cajas: [c(-5, -93, 12, 25, 10, 14, 8, 88, 6.5, 0.7)] },
    aire_abajo_f: { total: 40, aereo: true, aterrizaje: 16, cajas: [c(-6, -41, 22, 32, 13, 17, 10, 270, 6, 0.7)] },   // culatazo en picado
    // ---- especiales (reglas en sim/kits.ts) ----
    esp_lado: { total: 14, cajas: [] },                                                              // desenfundar (t 5: postura)
    esp_lado_aire: { total: 24, aereo: true, aterrizaje: 8, cajas: [] },                             // disparo al vuelo (t 6)
    // Marca del cazador: una bola en arco que marca al rival
    esp_neutral: { total: 30, cajas: [], proyectil: { t: 12, def: { w: 8, h: 8, vx: 6, vy: -1.5, gravedad: 0.25, vida: 70, x: 16, y: -46, dano: 2, angulo: 40, base: 2, escala: 0.05, fuerza: 1, efecto: "marcar" } } },
    esp_neutral_aire: { total: 30, aereo: true, aterrizaje: 8, cajas: [], proyectil: { t: 12, def: { w: 8, h: 8, vx: 6, vy: 0, gravedad: 0.25, vida: 70, x: 16, y: -42, dano: 2, angulo: 40, base: 2, escala: 0.05, fuerza: 1, efecto: "marcar" } } },
    esp_arriba: { total: 28, indefenso: true, impulsos: [{ t: 4, vx: -3.6, vy: -9.4 }], cajas: [] },  // Zancada: hacia atrás y arriba
    esp_abajo: { total: 30, impulsos: [{ t: 3, vx: -3 }], cajas: [] },                               // «¡Cúbreme!» (en la postura)
    esp_k_recarga: { total: 162, cajas: [] },                                                        // recargar: un virote cada 30 ticks desde el 8; termina con el cargador lleno o al pulsar otra cosa
    // corriendo (27-dic-2026, el usuario): Medio es el resbalón y Fuerte el tropezón, que antes era ↓↘→ (sim/kits.ts, CASSIUS.normal)
    esp_k_resbalon: { total: 40, sinFriccion: true, impulsos: [{ t: 1, vx: 4.6 }, { t: 6, vx: 5.4 }, { t: 15, vx: 1.4 }, { t: 21, vx: 0 }], cajas: [c(21, -16, 14, 14, 7, 14, 7, 70, 6, 0.45)] },   // en plancha con la bota por delante, a ras de suelo
    esp_k_tropezon: { total: 54, sinFriccion: true, impulsos: [{ t: 20, vx: 0 }], cajas: [c(0, -36, 34, 34, 12, 17, 8, 30, 6.5, 0.5)] },
    esp_k_cefiro: { total: 30, sinFriccion: true, invulnerable: [3, 13], impulsos: [{ t: 3, vx: 9 }, { t: 13, vx: 0.5 }], cajas: [] },
    // la postura de tiro
    // en la postura (usuario, 10-dic-2026): Ligero recarga, Medio dispara de frente y Fuerte en diagonal hacia arriba;
    // los dos disparos se cargan manteniendo el botón (hasta 70 ticks) y salen al soltarlo
    esp_k_disparo: { total: 46, sinFriccion: true, carga: { t: 2, max: 70, boton: B.MED }, cajas: [] }, // de frente
    esp_k_alto: { total: 46, sinFriccion: true, carga: { t: 2, max: 70, boton: B.FUE }, cajas: [] },    // en diagonal hacia arriba
    esp_k_enfundar: { total: 8, cajas: [] },
    esp_k_cae: { total: 44, cajas: [] },                                                             // sin coraje: se le escurre la ballesta
    // agarre y lanzamientos: agarra mal y lanza poco
    agarre: { total: 32, agarre: true, cajas: [c(6, -48, 22, 40, 7, 9, 0, 0, 0, 0)] },
    lanzar_adelante: { total: 26, cajas: [], lanzamiento: { t: 10, dano: 5, angulo: 35, base: 6, escala: 0.45 } },
    lanzar_atras: { total: 30, cajas: [], lanzamiento: { t: 8, dano: 4, angulo: 145, base: 6.5, escala: 0.45 } },   // empujón y salir corriendo
    lanzar_arriba: { total: 26, cajas: [], lanzamiento: { t: 10, dano: 5, angulo: 88, base: 6, escala: 0.4 } },
    lanzar_abajo: { total: 30, cajas: [], lanzamiento: { t: 12, dano: 5, angulo: 270, base: 0, escala: 0, tumbar: true } },
    // a quemarropa: el único lanzamiento que hace daño de verdad (gasta un virote)
    agarre_especial: { total: 32, cajas: [], lanzamiento: { t: 14, dano: 11, angulo: 30, base: 7.5, escala: 0.7 } },
    burla: { total: 70, cajas: [] },                                                                 // presume: le devuelve coraje (t 58)
    levantarse: { total: 30, cajas: [c(-30, -16, 60, 14, 8, 12, 4, 30, 5, 0.25)] },
    // «Sin Perdón»: vacía el cargador sobre el rival marcado (o el más cercano), esté donde esté
    definitiva: { total: 80, invulnerable: [1, 22], cajas: [] },
  },
};
export const CASSIUS: DefPersonaje = conRitmo(CASSIUS_BASE);
