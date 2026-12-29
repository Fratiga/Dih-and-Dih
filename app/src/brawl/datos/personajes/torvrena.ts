/* Brawl: Torvrena, la cazadora de monstruos. Kit aprobado el 30-nov-2026 (docs/juego-de-pelea.md).
   Fuente: su ficha de combate (data/stats.js), su equipo y su carta de Triunfos.
   Prepara el terreno con 3 arpones encadenados y 2 trampas de mandíbula, y castiga con la hachuela.
   Las mecánicas propias viven en sim/kits.ts. Cajas en píxeles, relativas a los pies, mirando a la derecha. */
import { conRitmo } from "../ritmo.ts";
import type { CajaGolpe, DefPersonaje, DefProyectil } from "../../sim/tipos.ts";

const c = (x: number, y: number, w: number, h: number, ini: number, fin: number, dano: number, angulo: number, base: number, escala: number, grupo = 1, pausaExtra = 0): CajaGolpe =>
  ({ x, y, w, h, ini, fin, dano, angulo, base, escala, grupo, pausaExtra });

/* Arpón encadenado: engancha al rival (no puede alejarse más que la cadena) y, si falla, queda en el escenario para recogerlo */
const arpon = (vy = 0, vx = 8): DefProyectil => ({
  w: 14, h: 4, vx, vy, vida: 30, x: 18, y: -44, dano: 4, angulo: 30, base: 3, escala: 0.1, fuerza: 3,
  efecto: "enganchar", recogible: true,
});

/* sin el ritmo lento de los ligeros y medios (datos/ritmo.ts): para comparar tiempos */
export const TORVRENA_BASE: DefPersonaje = {
  id: "torvrena", nombre: "Torvrena",
  ancho: 26, alto: 62, mRetroceso: 0.9,
  caminar: 1.7, correr: 3.6, accSuelo: 0.4, friccion: 0.5,
  accAire: 0.28, velAire: 2.8, friccionAire: 0.07,
  gravedad: 0.48, caidaMax: 7.2, caidaRapida: 10.5,
  salto: 9.2, saltoCorto: 6.1, saltoAire: 8.4, saltosAire: 1,
  paredVx: 3.8, paredVy: 8.4, esquivaAire: 64, rodar: 64,
  aguante: 110,
  disjunto: 12,   // la hoja de la hachuela: lo que el golpe alcanza más allá de su brazo
  kit: "torvrena",
  recursos: { arpones: 3, trampas: 2, aguantar: 2 },
  // 28-dic-2026: donde la hoja (o la bota) dibujada se salía de la caja, la caja se amplió para envolver su recorrido
  // activo con 5 px de margen, sin encoger ninguna (tools/brawl-cajas-torvrena.ts): ligero, medio (solo hacia arriba), medio abajo, aire
  // neutro, aire adelante, aire atrás ligero, aire arriba ligero, aire neutro fuerte y aire atrás fuerte. El efecto de
  // cada golpe (arte/torvrena-efectos.ts) sigue ese recorrido y se recorta a la caja
  golpes: {
    // hachuela de carnicero
    ligero: { total: 15, cajas: [c(8, -44, 36, 17, 4, 6, 4, 45, 4.5, 0.25)] },
    medio: { total: 24, cajas: [c(10, -48, 30, 22, 7, 10, 8, 38, 6.5, 0.55)] },
    fuerte: { total: 44, carga: { t: 9, max: 60 }, cajas: [c(12, -48, 36, 22, 15, 19, 15, 40, 8.5, 1.05, 1, 2)] },
    ligero_abajo: { total: 13, cajas: [c(8, -14, 22, 10, 4, 6, 4, 20, 4, 0.2)] },
    medio_abajo: { total: 22, cajas: [c(6, -12, 38, 13, 7, 9, 7, 15, 6, 0.4)] },
    fuerte_abajo: { total: 42, carga: { t: 9, max: 60 }, cajas: [c(8, -16, 40, 16, 15, 18, 13, 30, 8, 0.95, 1, 2)] },
    // antiaéreo: un batazo a dos manos que sale por delante y sube; lanza hacia arriba lo que pilla delante
    // (cajas a lo largo de la trayectoria: delante, en diagonal al subir y encima; docs/combat-design-reference.md)
    antiaereo: { total: 42, carga: { t: 9, max: 60 }, cajas: [c(6, -46, 34, 32, 12, 14, 13, 82, 8, 0.95), c(8, -76, 28, 32, 14, 15, 13, 84, 8, 0.95), c(-12, -88, 36, 40, 15, 18, 13, 85, 8, 0.95)] },
    // hacia arriba de suelo: estocada corta con el pomo (Ligero) y arco por encima de la cabeza (Medio). Las dos nacen
    // delante del pecho y suben: el primer fotograma activo cubre también el tramo de delante (por donde pasa la estela),
    // para que alcancen a quien está pegado delante; el arco del Medio termina por detrás de la cabeza
    ligero_arriba: { total: 14, cajas: [c(2, -62, 20, 24, 4, 4, 4, 88, 4.5, 0.25), c(-4, -78, 22, 24, 4, 7, 4, 88, 4.5, 0.25)] },
    medio_arriba: { total: 24, cajas: [c(6, -62, 28, 34, 7, 8, 8, 92, 6.5, 0.5), c(-12, -86, 36, 30, 7, 9, 8, 92, 6.5, 0.5), c(-28, -82, 30, 28, 10, 11, 8, 92, 6.5, 0.5)] },
    carrera: { total: 34, sinFriccion: true, impulsos: [{ t: 1, vx: 4 }, { t: 16, vx: 1 }], cajas: [c(8, -46, 30, 32, 7, 13, 9, 42, 7, 0.55)] },
    // aéreos de Medio; los de Ligero y Fuerte salen de estos (sim/aereos.ts)
    aire_neutro: { total: 28, aereo: true, aterrizaje: 8, cajas: [c(-22, -67, 51, 49, 6, 13, 8, 50, 6.5, 0.5)] },
    aire_adelante: { total: 30, aereo: true, aterrizaje: 9, cajas: [c(8, -54, 28, 35, 8, 12, 10, 40, 7, 0.65)] },
    aire_atras: { total: 26, aereo: true, aterrizaje: 8, cajas: [c(-38, -36, 26, 16, 6, 10, 11, 140, 7.5, 0.7)] },
    aire_arriba: { total: 26, aereo: true, aterrizaje: 7, cajas: [c(4, -68, 26, 26, 6, 7, 8, 85, 6.5, 0.55), c(-16, -84, 36, 28, 6, 12, 8, 85, 6.5, 0.55)] },
    aire_abajo: { total: 34, aereo: true, aterrizaje: 12, cajas: [c(-12, -8, 26, 16, 10, 14, 11, 270, 5.5, 0.55)] },
    // Ligero: rápidos y cortos, con el cuerpo más que con la hachuela
    aire_neutro_l: { total: 20, aereo: true, aterrizaje: 5, cajas: [c(6, -66, 18, 18, 3, 7, 5, 60, 5, 0.3)] },        // cabezazo
    aire_adelante_l: { total: 22, aereo: true, aterrizaje: 5, cajas: [c(6, -38, 22, 18, 4, 8, 6, 35, 5.5, 0.35)] },     // patada frontal (hasta la bota, no más allá)
    aire_atras_l: { total: 20, aereo: true, aterrizaje: 5, cajas: [c(-30, -52, 22, 20, 4, 7, 6, 145, 6, 0.4)] },        // revés con el puño
    aire_arriba_l: { total: 20, aereo: true, aterrizaje: 5, cajas: [c(-6, -68, 26, 20, 4, 4, 5, 90, 5.5, 0.35), c(-6, -86, 24, 36, 4, 8, 5, 90, 5.5, 0.35)] },      // estocada hacia arriba (nace delante del pecho)
    aire_abajo_l: { total: 24, aereo: true, aterrizaje: 6, cajas: [c(-6, -26, 22, 22, 5, 9, 6, 75, 5, 0.3)] },          // pomo hacia abajo (levanta): donde está el puño, no por debajo
    // Fuerte: lentos y grandes
    aire_neutro_f: { total: 38, aereo: true, aterrizaje: 12, cajas: [c(-32, -67, 64, 53, 9, 20, 13, 45, 8, 0.8)] },    // doble giro con hachuela y arpón
    aire_adelante_f: { total: 40, aereo: true, aterrizaje: 13, cajas: [c(6, -62, 36, 50, 12, 16, 15, 35, 8.5, 0.95, 1, 2)] }, // hendidura a dos manos
    aire_atras_f: { total: 36, aereo: true, aterrizaje: 12, cajas: [c(-47, -58, 35, 34, 11, 15, 15, 145, 8.5, 0.95, 1, 2)] }, // revés con la hachuela
    aire_arriba_f: { total: 36, aereo: true, aterrizaje: 11, cajas: [c(2, -72, 22, 26, 10, 10, 13, 88, 8, 0.9), c(-10, -106, 26, 48, 10, 15, 13, 88, 8, 0.9)] },  // hachuela arriba a dos manos (sube desde delante de las rodillas)
    aire_abajo_f: { total: 44, aereo: true, aterrizaje: 16, cajas: [c(-10, -14, 30, 28, 14, 18, 15, 270, 6.5, 0.8, 1, 2)] }, // hachazo en picado
    // especiales (las reglas de cada uno están en sim/kits.ts)
    esp_neutral: { total: 32, cajas: [], proyectil: { t: 10, def: arpon() } },              // Arpón encadenado
    esp_alt: { total: 24, cajas: [] },                                                      // tirar de la cadena (t 6)
    esp_lado: { total: 30, cajas: [] },                                                     // Estudiar a la presa (t 12)
    esp_arriba: { total: 30, indefenso: true, impulsos: [{ t: 4, vy: -4 }], cajas: [] },    // Escalada (t 8)
    esp_abajo: { total: 28, cajas: [] },                                                    // Trampa de mandíbula (t 14)
    // especiales en el aire
    esp_neutral_aire: { total: 32, aereo: true, aterrizaje: 10, cajas: [], proyectil: { t: 10, def: arpon(7, 5) } },  // Arpón en picado
    esp_lado_aire: { total: 34, aereo: true, aterrizaje: 8, cajas: [] },                                              // Estudiar desde arriba (t 12)
    esp_abajo_aire: { total: 30, aereo: true, aterrizaje: 10, cajas: [] },                                            // Trampa lanzada (t 10)
    // agarre y lanzamientos; abajo es la Presa contra el suelo
    agarre: { total: 32, agarre: true, cajas: [c(6, -48, 26, 40, 7, 9, 0, 0, 0, 0)] },
    lanzar_adelante: { total: 26, cajas: [], lanzamiento: { t: 9, dano: 9, angulo: 40, base: 8, escala: 0.65 } },
    lanzar_atras: { total: 28, cajas: [], lanzamiento: { t: 11, dano: 10, angulo: 140, base: 8.5, escala: 0.7 } },
    lanzar_arriba: { total: 26, cajas: [], lanzamiento: { t: 9, dano: 8, angulo: 88, base: 8, escala: 0.6 } },
    lanzar_abajo: { total: 30, cajas: [], lanzamiento: { t: 12, dano: 9, angulo: 270, base: 0, escala: 0, tumbar: true } },
    // Agarre + Especial: le clava un arpón con cadena y lo aparta de un empujón; la cadena no lo deja irse lejos
    agarre_especial: { total: 28, cajas: [], lanzamiento: { t: 12, dano: 5, angulo: 15, base: 7, escala: 0.2 } },
    // la burla: se cruje el cuello (1 s, sin cajas, vulnerable)
    burla: { total: 60, cajas: [] },
    levantarse: { total: 30, cajas: [c(-34, -18, 68, 16, 8, 12, 6, 30, 6, 0.3)] },
    // Cacería: los tres arpones en abanico, tira de todos (t 38) y remata con la hachuela
    definitiva: {
      total: 72, invulnerable: [1, 20],
      proyectiles: [{ t: 10, def: arpon(0, 10) }, { t: 10, def: arpon(-2, 10) }, { t: 10, def: arpon(2, 10) }],
      cajas: [c(-10, -64, 70, 64, 46, 50, 18, 40, 10, 1.1, 1, 6)],
    },
  },
};
/* Tipo de daño (24-dic-2026): los golpes con la hoja de la hachuela cortan; los de puño, pomo, bota o cuerpo son
   contundentes (los arpones, perforantes, por ser de enganche: sim/partida.ts). Solo importa contra quien lo resiste
   (Hooey) */
const CORTANTES = [
  "ligero", "medio", "fuerte", "ligero_abajo", "medio_abajo", "fuerte_abajo", "antiaereo", "medio_arriba",
  "aire_neutro", "aire_adelante", "aire_arriba", "aire_abajo", "aire_arriba_l",
  "aire_neutro_f", "aire_adelante_f", "aire_atras_f", "aire_arriba_f", "aire_abajo_f", "definitiva",
] as const;
for (const id of CORTANTES) TORVRENA_BASE.golpes[id]!.tipo = "cortante";
export const TORVRENA: DefPersonaje = conRitmo(TORVRENA_BASE);
