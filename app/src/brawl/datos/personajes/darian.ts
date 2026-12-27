/* Brawl: Darian Veyr, el que no se deja digerir. Kit aprobado el 25-dic-2026 (docs/brawl/darian-kit.md).
   Fuente: su ficha (Fuerza 20, Constitución 19, 126 PV, CA 18; Desgarro, Ataque múltiple, Golpe Cauterizante,
   «Sujétalo, yo lo abro», Demasiado Terco e Injerto del Dominio), data/personajes.js y su carta de Triunfos.
   El más pesado del elenco: lento al andar, al correr y al saltar, con la guardia más dura y el mandoble de más alcance.
   Un solo brazo: Desgarro en la mano de carne; agarra con el muñón de carne del dominio. Las reglas de los dientes, el
   Golpe Cauterizante, el Zarpazo de carne, el contraataque y las pasivas viven en sim/kit-darian.ts.
   Cajas en píxeles, relativas a los pies, mirando a la derecha; siguen la trayectoria de la hoja (docs/combat-design-
   reference.md, §4). Las cifras son de partida y se ajustan probando. */
import "../../sim/kit-darian.ts";
import { conRitmo } from "../ritmo.ts";
import { variante } from "../../sim/aereos.ts";
import type { CajaGolpe, DefPersonaje, DirAire, Golpe } from "../../sim/tipos.ts";

const c = (x: number, y: number, w: number, h: number, ini: number, fin: number, dano: number, angulo: number, base: number, escala: number, grupo = 1, pausaExtra = 0): CajaGolpe =>
  ({ x, y, w, h, ini, fin, dano, angulo, base, escala, grupo, pausaExtra });

/* sin el ritmo lento de los ligeros y medios (datos/ritmo.ts): para comparar tiempos */
export const DARIAN_BASE: DefPersonaje = {
  id: "darian", nombre: "Darian",
  ancho: 26, alto: 68, mRetroceso: 0.74,
  caminar: 1.05, correr: 2.9, accSuelo: 0.3, friccion: 0.45,
  accAire: 0.22, velAire: 2.3, friccionAire: 0.06,
  gravedad: 0.56, caidaMax: 8.2, caidaRapida: 12,
  salto: 8.0, saltoCorto: 5.4, saltoAire: 7.2, saltosAire: 1,
  paredVx: 3.2, paredVy: 7.6, esquivaAire: 52, rodar: 52,
  aguante: 140,          // CA 18 y Constitución 19: la guardia más dura
  disjunto: 30,          // la hoja de Desgarro
  kit: "darian",
  // dientes de Desgarro (0-4) y el reloj de crecer (dT); la espera del Golpe Cauterizante (cauT); Demasiado Terco (terco,
  // una vez por vida) y la Barrera (ticks); los tajos de «Sujétalo» en equipos (reac); el Injerto (fuegoT: ticks sin poder
  // curar tras recibir fuego; injT, el reloj; cura, 1 mientras cura); el contraataque (contra, contraA); la definitiva (ultA)
  recursos: { dientes: 0, dT: 0, cauT: 0, terco: 1, barrera: 0, reac: 3, reacT: 0, fuegoT: 0, injT: 0, cura: 0, contra: 0, contraA: 0, ultA: 0 },
  movimientos: [
    { pasos: "2,3,6", golpe: "esp_neutral" },                      // ↓↘→: Diente arrojadizo, hacia delante
    { pasos: "4,6", golpe: "esp_lado", ventana: 14 },              // ←→: Golpe Cauterizante, el tajo hacia delante
    { pasos: "1|2|3,7|8|9", golpe: "esp_arriba" },                 // ↓↑: Zarpazo de carne
    { pasos: "1|2|3,4|5|6|7|8|9,1|2|3", golpe: "esp_abajo" },      // ↓·↓: «Sujétalo, yo lo abro»
  ],
  golpes: {
    // ---- con Desgarro: lentos, largos y cortantes ----
    ligero: { total: 20, tipo: "cortante", cajas: [c(25, -61, 32, 45, 6, 8, 4, 45, 4.5, 0.25)] },                        // tajo corto con la muñeca
    // Ataque múltiple: dos tajos seguidos en un solo golpe, de arriba abajo y de vuelta
    // El primero casi no empuja (lo levanta un poco, para que el segundo lo alcance); el segundo es el que lanza
  medio: { total: 34, tipo: "cortante", cajas: [c(-7, -31, 57, 47, 9, 11, 5, 85, 3.5, 0.1, 1), c(28, -73, 32, 60, 14, 16, 6, 40, 6, 0.5, 2)] },
    // el tajo (la animación de referencia, arte/darian-tajo.ts): por encima del hombro, de arriba abajo por delante y
    // hasta morder el suelo. Tres cajas por la trayectoria de la hoja
    fuerte: {
      total: 56, carga: { t: 12, max: 60 }, tipo: "cortante",
      cajas: [c(7, -102, 37, 38, 18, 18, 18, 45, 9.5, 1.15, 1, 3), c(21, -86, 45, 65, 19, 20, 18, 45, 9.5, 1.15, 1, 3), c(33, -59, 34, 60, 20, 22, 18, 45, 9.5, 1.15, 1, 3)],
    },
    ligero_abajo: { total: 20, tipo: "cortante", cajas: [c(27, -23, 30, 18, 6, 8, 4, 20, 4, 0.2)] },                     // la punta a ras del suelo
    medio_abajo: { total: 32, tipo: "cortante", cajas: [c(-58, -23, 59, 31, 6, 8, 7, 155, 6.5, 0.5), c(20, -27, 38, 34, 10, 13, 8, 25, 6.5, 0.5)] },   // barrido bajo: primero por detrás y luego por delante (mismo grupo: un solo golpe por rival)
    // molinete bajo: Desgarro da la vuelta entera a ras de suelo, por delante y por detrás
    fuerte_abajo: { total: 50, carga: { t: 12, max: 60 }, tipo: "cortante", cajas: [c(-6, -22, 64, 29, 17, 19, 15, 30, 8.5, 1.0), c(-56, -24, 44, 31, 21, 23, 15, 150, 8.5, 1.0)] },
    ligero_arriba: { total: 20, tipo: "cortante", cajas: [c(9, -104, 40, 51, 6, 9, 4, 88, 4.5, 0.25)] },                 // la punta hacia arriba
    // arco por encima: de delante a detrás de la cabeza
    medio_arriba: { total: 32, tipo: "cortante", cajas: [c(14, -93, 34, 38, 10, 10, 9, 92, 6.5, 0.5), c(-52, -110, 84, 47, 11, 13, 9, 92, 6.5, 0.5), c(-54, -91, 33, 33, 13, 14, 9, 92, 6.5, 0.5)] },
    // antiaéreo: la hoja sube de abajo delante hasta lo alto
    antiaereo: { total: 50, carga: { t: 11, max: 60 }, tipo: "cortante", cajas: [c(8, -106, 45, 60, 14, 15, 15, 85, 8, 1.0), c(-5, -119, 27, 41, 16, 19, 15, 85, 8, 1.0)] },
    // corriendo: embiste con el hombro de la hombrera
    carrera: { total: 38, sinFriccion: true, impulsos: [{ t: 1, vx: 4 }, { t: 16, vx: 0.5 }], cajas: [c(2, -53, 39, 29, 6, 14, 9, 35, 6.5, 0.5)] },
    // corriendo con Medio, «Arrastre»: arrastra a Desgarro por detrás rayando el suelo y la saca de abajo arriba por delante; lanza hacia arriba
    medio_carrera: { total: 40, sinFriccion: true, tipo: "cortante", impulsos: [{ t: 1, vx: 3.5 }, { t: 15, vx: 0.6 }], cajas: [c(17, -92, 43, 95, 12, 15, 10, 75, 7, 0.6)] },
    // corriendo con Fuerte, «Tajo del verdugo»: la alza por encima de la cabeza sin dejar de correr y la descarga hasta el suelo; si falla, queda vendido
    fuerte_carrera: { total: 56, sinFriccion: true, tipo: "cortante", impulsos: [{ t: 1, vx: 4 }, { t: 17, vx: 0.3 }], cajas: [c(24, -90, 41, 90, 16, 19, 17, 50, 9.5, 1.1, 1, 3)] },
    // aéreos de Medio; los de Ligero y Fuerte salen de estos (sim/aereos.ts)
    aire_neutro: { total: 32, aereo: true, aterrizaje: 10, tipo: "cortante", cajas: [c(-52, -86, 104, 104, 8, 15, 9, 50, 6.5, 0.5)] },     // Desgarro da la vuelta alrededor
    aire_adelante: { total: 34, aereo: true, aterrizaje: 11, tipo: "cortante", cajas: [c(12, -38, 44, 55, 10, 14, 11, 40, 7, 0.65)] },  // tajo por encima, hacia delante
    aire_atras: { total: 30, aereo: true, aterrizaje: 10, cajas: [c(-25, -50, 31, 18, 8, 11, 10, 145, 7.5, 0.7)] },                     // latigazo del muñón hacia atrás
    aire_arriba: { total: 30, aereo: true, aterrizaje: 9, tipo: "cortante", cajas: [c(-43, -108, 59, 40, 8, 12, 9, 85, 6.5, 0.55)] },  // la hoja hacia arriba
    aire_abajo: { total: 38, aereo: true, aterrizaje: 14, tipo: "cortante", cajas: [c(-6, -12, 18, 32, 12, 16, 11, 270, 6, 0.6)] },      // la clava hacia abajo
    // ---- especiales (reglas en sim/kit-darian.ts) ----
    esp_neutral: { total: 36, cajas: [] },                                                                // Diente arrojadizo (sale en el 15)
    // Golpe Cauterizante: Desgarro al rojo, un tajo de fuego
    esp_lado: { total: 52, tipo: "calor", cajas: [c(24, -46, 31, 44, 16, 17, 16, 40, 8.5, 1.0, 1, 3), c(18, -33, 36, 43, 17, 19, 16, 40, 8.5, 1.0, 1, 3)] },
    // Zarpazo de carne: un saltito y el muñón se estira hacia arriba (se agarra a un borde en el 8); corto, pesa mucho
    esp_arriba: { total: 40, indefenso: true, impulsos: [{ t: 4, vy: -5 }], cajas: [c(-6, -104, 30, 45, 8, 14, 6, 80, 6, 0.5)] },
    esp_abajo: { total: 46, cajas: [] },                                                                  // «Sujétalo, yo lo abro»: la guardia (3-22)
    esp_k_abre: { total: 42, invulnerable: [1, 14], tipo: "cortante", cajas: [c(17, -58, 38, 67, 6, 10, 15, 40, 8.5, 1.0, 1, 3)] },   // el contraataque: lo sujeta y lo abre
    esp_k_reaccion: { total: 26, tipo: "cortante", cajas: [c(24, -46, 32, 41, 4, 6, 7, 40, 6.5, 0.55)] },   // en equipos: el tajo a quien golpea un compañero
    // ---- agarre (el muñón se enrosca) y lanzamientos (con el tajo de Desgarro) ----
    agarre: { total: 36, agarre: true, cajas: [c(6, -53, 40, 47, 8, 10, 0, 0, 0, 0)] },
    lanzar_adelante: { total: 30, cajas: [], lanzamiento: { t: 12, dano: 10, angulo: 40, base: 8.5, escala: 0.7 } },
    lanzar_atras: { total: 32, cajas: [], lanzamiento: { t: 14, dano: 11, angulo: 140, base: 9, escala: 0.75 } },
    lanzar_arriba: { total: 30, cajas: [], lanzamiento: { t: 12, dano: 9, angulo: 88, base: 8.5, escala: 0.65 } },
    lanzar_abajo: { total: 36, cajas: [], lanzamiento: { t: 18, dano: 11, angulo: 270, base: 0, escala: 0, tumbar: true } },
    burla: { total: 70, cajas: [] },                                                                      // afila a Desgarro: le arranca un diente (sin efecto)
    levantarse: { total: 32, tipo: "cortante", cajas: [c(26, -21, 32, 27, 9, 13, 6, 30, 6, 0.3)] },
    // Abrir el núcleo: los tentáculos salen del suelo y sujetan a los rivales cercanos (16); el tajo de fauces (46)
    definitiva: { total: 86, invulnerable: [1, 50], cajas: [] },
  },
};
const LENTO = conRitmo(DARIAN_BASE);
/* Los aéreos de Ligero y Fuerte tienen dibujo propio (no el de Medio a otra velocidad), así que también cajas propias:
   las que cubren el recorrido de su hoja. Tiempos, daño y lanzamiento, los de siempre: los saca sim/aereos.ts del aéreo
   de Medio ya al ritmo lento, igual que cuando el juego los completa solo */
function aereoPropio(dir: DirAire, f: "l" | "f", caja: [number, number, number, number]): Golpe {
  const v = variante(LENTO.golpes[`aire_${dir}`]!, f, dir);
  return { ...v, cajas: v.cajas.map((c2, i) => (i === 0 ? { ...c2, x: caja[0], y: caja[1], w: caja[2], h: caja[3] } : c2)) };
}
export const DARIAN: DefPersonaje = { ...LENTO, golpes: { ...LENTO.golpes,
  aire_neutro_l: aereoPropio("neutro", "l", [-7, -55, 37, 29]),
  aire_adelante_l: aereoPropio("adelante", "l", [30, -46, 33, 18]),
  aire_atras_l: aereoPropio("atras", "l", [-15, -58, 22, 18]),
  aire_arriba_l: aereoPropio("arriba", "l", [15, -100, 20, 35]),
  aire_abajo_l: aereoPropio("abajo", "l", [-9, -20, 28, 32]),
  aire_neutro_f: aereoPropio("neutro", "f", [20, -55, 44, 63]),
  aire_adelante_f: aereoPropio("adelante", "f", [7, -70, 49, 92]),
  aire_atras_f: aereoPropio("atras", "f", [-58, -62, 32, 34]),
  aire_arriba_f: aereoPropio("arriba", "f", [-14, -112, 64, 49]),
  aire_abajo_f: aereoPropio("abajo", "f", [2, -12, 18, 30]),
} };
