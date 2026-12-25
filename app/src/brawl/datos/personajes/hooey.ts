/* Brawl: Hooey Magoo, el slime bárbaro vestido de mago. Kit aprobado el 24-dic-2026 (docs/juego-de-pelea.md).
   Fuente: su ficha (Fuerza 21, Constitución 26, «martillazo dos manos», «Pum te pego», Ataque temerario, Furia, Magia
   salvaje; inmune a daño cortante y perforante, vulnerable al agua y al calor), su raza (slimefolk) y su bio.
   Pesado y muy resistente: pega fuerte y lento con el martillo, agarra lejos y lanza fuerte. Sin martillo, el Ligero.
   La furia, la Magia salvaje, tragar y el cuerpo de slime viven en sim/kits.ts.
   Cajas en píxeles, relativas a los pies, mirando a la derecha. Las cifras son de partida y se ajustan probando. */
import { conRitmo } from "../ritmo.ts";
import type { CajaGolpe, DefPersonaje } from "../../sim/tipos.ts";

const c = (x: number, y: number, w: number, h: number, ini: number, fin: number, dano: number, angulo: number, base: number, escala: number, grupo = 1, pausaExtra = 0): CajaGolpe =>
  ({ x, y, w, h, ini, fin, dano, angulo, base, escala, grupo, pausaExtra });

/* sin el ritmo lento de los ligeros y medios (datos/ritmo.ts): para comparar tiempos */
export const HOOEY_BASE: DefPersonaje = {
  id: "hooey", nombre: "Hooey",
  ancho: 30, alto: 52, mRetroceso: 0.8,
  caminar: 1.25, correr: 3.3, accSuelo: 0.32, friccion: 0.45,
  accAire: 0.24, velAire: 2.5, friccionAire: 0.06,
  gravedad: 0.54, caidaMax: 7.8, caidaRapida: 11.5,
  salto: 8.8, saltoCorto: 5.9, saltoAire: 7.8, saltosAire: 1,
  paredVx: 3.4, paredVy: 8, esquivaAire: 56, rodar: 56,
  aguante: 130,          // Constitución 26: la guardia más dura del elenco
  disjunto: 14,          // la cabeza del martillo
  kit: "hooey",
  // furia (0-1000, se llena al recibir daño), enFuria (ticks que le quedan), magia (efecto de Magia salvaje 1-8, 0 sin
  // efecto) y magiaT (ticks de una tirada suelta, la del hechizo potenciado), y los contadores de cada efecto
  recursos: { furia: 0, enFuria: 0, magia: 0, magiaT: 0, fuerte: 0, escudo: 0, telT: 0, espT: 0, rayoT: 0, martillo: 0, traga: 0, ult: 0, onda: 0, trEx: 0 },
  movimientos: [
    { pasos: "4,1,2,3,6", golpe: "esp_lado", ventana: 26 },        // ←↙↓↘→, la media luna: el Hechizo de mentira (el gesto amplio de conjurar); cinco direcciones no caben en 15 ticks con el teclado
    { pasos: "2,3,6", golpe: "esp_neutral" },                      // ↓↘→: Tragar (el más usado, el movimiento más cómodo)
    { pasos: "1|2|3,7|8|9", golpe: "esp_arriba" },                 // ↓↑: estirarse hacia arriba
    { pasos: "1|2|3,4|5|6|7|8|9,1|2|3", golpe: "esp_abajo" },      // ↓·↓: entrar en furia
  ],
  golpes: {
    // ---- «Pum te pego»: el puñetazo sin martillo, rápido ----
    ligero: { total: 18, cajas: [c(8, -32, 18, 12, 5, 7, 4, 45, 4.5, 0.25)] },
    // ---- con el martillo: lentos y brutales ----
    medio: { total: 30, cajas: [c(10, -34, 34, 22, 10, 13, 10, 40, 7, 0.6)] },                              // barrido de martillo a la altura del pecho
    // el martillazo (la animación de referencia): por encima de la cabeza y contra el suelo. Ataque temerario: no lo
    // interrumpen los golpes flojos, pero mientras lo hace recibe más retroceso (sim/kits.ts)
    fuerte: { total: 50, carga: { t: 11, max: 60 }, cajas: [c(4, -64, 30, 30, 16, 17, 17, 50, 9, 1.1, 1, 3), c(14, -20, 36, 22, 18, 21, 17, 50, 9, 1.1, 1, 3)] },
    ligero_abajo: { total: 16, cajas: [c(8, -12, 20, 10, 4, 6, 3, 20, 4, 0.2)] },                            // puñetazo bajo
    medio_abajo: { total: 28, cajas: [c(8, -14, 38, 14, 9, 12, 9, 25, 6.5, 0.5)] },                          // barrido de martillo a ras de suelo
    // barrigazo: se deja caer de barriga y la masa se desparrama a los dos lados
    fuerte_abajo: { total: 46, carga: { t: 11, max: 60 }, cajas: [c(-30, -12, 62, 14, 17, 20, 15, 30, 8.5, 1.0, 1, 2)] },
    ligero_arriba: { total: 16, cajas: [c(-2, -64, 18, 20, 4, 7, 4, 88, 4.5, 0.25)] },                       // puñetazo hacia arriba
    medio_arriba: { total: 28, cajas: [c(6, -60, 26, 26, 9, 10, 9, 92, 6.5, 0.5), c(-16, -80, 34, 26, 10, 12, 9, 92, 6.5, 0.5)] },   // arco del martillo por encima
    // antiaéreo (Fuerte hacia arriba): martillazo de abajo arriba, a lo largo de su trayectoria
    antiaereo: { total: 46, carga: { t: 10, max: 60 }, cajas: [c(10, -46, 28, 30, 14, 15, 15, 82, 8, 1.0), c(-4, -84, 32, 38, 16, 19, 15, 85, 8, 1.0)] },
    // corriendo, Ligero: se lanza de barriga y resbala
    carrera: { total: 34, sinFriccion: true, impulsos: [{ t: 1, vx: 4.5 }, { t: 18, vx: 0.5 }], cajas: [c(6, -28, 30, 26, 6, 14, 9, 35, 6.5, 0.5)] },
    // ---- aéreos: de Medio con el martillo, de Ligero con el cuerpo, de Fuerte con todo ----
    aire_neutro: { total: 30, aereo: true, aterrizaje: 9, cajas: [c(-24, -48, 50, 42, 7, 14, 9, 50, 6.5, 0.5)] },       // vuelta entera con el martillo
    aire_adelante: { total: 32, aereo: true, aterrizaje: 10, cajas: [c(8, -52, 32, 36, 9, 13, 11, 40, 7, 0.65)] },     // martillazo de frente
    aire_atras: { total: 28, aereo: true, aterrizaje: 9, cajas: [c(-32, -34, 24, 22, 7, 10, 11, 145, 7.5, 0.7)] },     // culazo de masa hacia atrás
    aire_arriba: { total: 28, aereo: true, aterrizaje: 8, cajas: [c(-12, -82, 36, 30, 7, 11, 9, 85, 6.5, 0.55)] },     // martillo hacia arriba
    aire_abajo: { total: 36, aereo: true, aterrizaje: 13, cajas: [c(-8, -6, 24, 18, 11, 15, 11, 270, 6, 0.6)] },        // martillo en picado
    aire_neutro_l: { total: 20, aereo: true, aterrizaje: 5, cajas: [c(-16, -42, 32, 36, 4, 8, 5, 55, 5, 0.3)] },        // se infla de golpe
    aire_adelante_l: { total: 20, aereo: true, aterrizaje: 5, cajas: [c(8, -34, 18, 14, 4, 7, 5, 35, 5, 0.3)] },        // puñetazo
    aire_atras_l: { total: 20, aereo: true, aterrizaje: 5, cajas: [c(-26, -34, 18, 16, 4, 7, 5, 145, 5.5, 0.35)] },     // codazo de masa
    aire_arriba_l: { total: 20, aereo: true, aterrizaje: 5, cajas: [c(-8, -70, 22, 18, 4, 7, 5, 90, 5.5, 0.35)] },      // cabezazo con el sombrero
    aire_abajo_l: { total: 22, aereo: true, aterrizaje: 6, cajas: [c(-8, -4, 20, 12, 5, 9, 5, 80, 4.5, 0.3)] },         // pisotón de rana
    aire_neutro_f: { total: 40, aereo: true, aterrizaje: 13, cajas: [c(-30, -58, 62, 56, 10, 20, 13, 45, 8, 0.8)] },    // molinete con el martillo
    aire_adelante_f: { total: 42, aereo: true, aterrizaje: 14, cajas: [c(8, -48, 36, 48, 13, 17, 15, 35, 8.5, 0.95, 1, 2)] },   // martillazo por encima, en el aire
    aire_atras_f: { total: 38, aereo: true, aterrizaje: 13, cajas: [c(-44, -50, 34, 32, 12, 16, 15, 145, 8.5, 0.95, 1, 2)] },   // martillazo hacia atrás
    aire_arriba_f: { total: 38, aereo: true, aterrizaje: 12, cajas: [c(-12, -98, 34, 44, 11, 16, 13, 88, 8, 0.9)] },    // martillo arriba a dos manos
    // cae como una piedra con el martillo por delante
    aire_abajo_f: { total: 46, aereo: true, aterrizaje: 17, impulsos: [{ t: 12, vy: 7 }], cajas: [c(-14, -10, 30, 26, 13, 20, 15, 270, 6.5, 0.8, 1, 2)] },
    // ---- especiales (reglas en sim/kits.ts) ----
    // Tragar: la boca... no tiene boca: la masa se abre y engulle a quien tiene delante (y los proyectiles)
    esp_neutral: { total: 34, cajas: [c(8, -38, 24, 32, 6, 11, 0, 0, 0, 0)], agarre: true },
    esp_k_traga: { total: 60, cajas: [], lanzamiento: { t: 999, dano: 0, angulo: 0, base: 0, escala: 0 } },   // lo tiene dentro y lo mastica (el kit lo escupe a los 46)
    esp_k_escupe: { total: 24, cajas: [], lanzamiento: { t: 3, dano: 6, angulo: 30, base: 7.5, escala: 0.65 } },
    esp_k_escupe_arriba: { total: 24, cajas: [], lanzamiento: { t: 3, dano: 6, angulo: 85, base: 7.5, escala: 0.6 } },
    // hacia atrás: se da la vuelta (sim/kits.ts) y lo escupe hacia su nuevo frente (con 150 se sumaban los dos giros y salía hacia delante)
    esp_k_escupe_atras: { total: 26, cajas: [], lanzamiento: { t: 4, dano: 6, angulo: 30, base: 7.5, escala: 0.65 } },
    // Hechizo de mentira: gestos de conjuro, no pasa nada... y martillazo
    esp_lado: { total: 52, cajas: [c(10, -34, 34, 34, 28, 31, 13, 45, 7.5, 0.9, 1, 2)] },
    // estirarse hacia arriba: la recuperación; lo que toca arriba se queda pegado (primer golpe flojo) y sale despedido
    esp_arriba: { total: 40, indefenso: true, impulsos: [{ t: 6, vy: -10.5 }], cajas: [c(-10, -84, 28, 26, 8, 14, 4, 88, 3, 0.1, 1), c(-12, -92, 32, 28, 18, 20, 7, 85, 7, 0.6, 2)] },
    // entrar en furia: un rugido sin boca (se hincha y tiembla)
    esp_abajo: { total: 40, cajas: [] },
    esp_k_tele: { total: 26, invulnerable: [1, 16], cajas: [] },                                            // Magia salvaje 2: teletransporte
    esp_k_lanza: { total: 54, cajas: [] },                                                                  // Magia salvaje 4: lanza el martillo y vuelve
    // Pulso (Fuerte corriendo): el golpe de las apuestas de fuerza; el brazo se le hincha el triple
    esp_k_pulso: { total: 44, sinFriccion: true, impulsos: [{ t: 1, vx: 3 }, { t: 14, vx: 0.5 }], cajas: [c(10, -42, 30, 28, 14, 17, 16, 38, 8.5, 1.0, 1, 3)] },
    // ---- agarre y lanzamientos: agarra lejos y lanza fuerte; abajo, martillazo contra el suelo ----
    agarre: { total: 34, agarre: true, cajas: [c(6, -44, 32, 40, 7, 9, 0, 0, 0, 0)] },
    lanzar_adelante: { total: 28, cajas: [], lanzamiento: { t: 10, dano: 11, angulo: 38, base: 8.5, escala: 0.7 } },
    lanzar_atras: { total: 30, cajas: [], lanzamiento: { t: 12, dano: 12, angulo: 142, base: 9, escala: 0.75 } },
    lanzar_arriba: { total: 28, cajas: [], lanzamiento: { t: 10, dano: 10, angulo: 88, base: 8.5, escala: 0.65 } },
    lanzar_abajo: { total: 36, cajas: [], lanzamiento: { t: 18, dano: 12, angulo: 270, base: 0, escala: 0, tumbar: true } },
    burla: { total: 60, cajas: [] },                                                                         // se rasca la oreja con el pie o se sacude (sin efecto)
    levantarse: { total: 30, cajas: [c(-34, -14, 68, 14, 8, 12, 6, 30, 6, 0.3)] },
    // Furia total: entra en furia con la barra llena y el doble de duración, salta y cae con el martillo; la onda lanza a
    // todos los que pisan esa plataforma (sim/kits.ts)
    definitiva: { total: 76, invulnerable: [1, 34], impulsos: [{ t: 10, vy: -9 }], cajas: [] },
  },
};
export const HOOEY: DefPersonaje = conRitmo(HOOEY_BASE);
