/* Brawl: Ryn Feycrown, la que da las órdenes. Kit aprobado el 24-dic-2026 (docs/brawl/ryn-kit.md).
   Fuente: su ficha (bardo de nivel 7 del Colegio del Glamour, eladrin; Carisma 20, Destreza 15, Fuerza 10; 49 PV, CA 13;
   ballesta y daga, laúd, 2 virotes), la raza y la subclase de la biblioteca, la crónica y su carta de Triunfos.
   Bajita (1,49 m), ligera y frágil: pelea de cerca con la daga, empuja con el laúd y, sobre todo, manda. La Inspiración
   bárdica, las órdenes, el Paso feérico con su estación, la cabaña, el encantamiento, la ballesta y el Manto de majestad
   viven en sim/kit-ryn.ts.
   Cajas en píxeles, relativas a los pies, mirando a la derecha. Las cifras son de partida y se ajustan probando. */
import "../../sim/kit-ryn.ts";
import { conRitmo } from "../ritmo.ts";
import type { CajaGolpe, DefPersonaje, DefProyectil } from "../../sim/tipos.ts";

const c = (x: number, y: number, w: number, h: number, ini: number, fin: number, dano: number, angulo: number, base: number, escala: number, grupo = 1, pausaExtra = 0): CajaGolpe =>
  ({ x, y, w, h, ini, fin, dano, angulo, base, escala, grupo, pausaExtra });

/* Burla cruel: un insulto encantado que vuela corto (con su bocadillo). Daña poco; el efecto lo pone el kit */
const insulto = (vy = 0): DefProyectil => ({
  w: 14, h: 10, vx: 4.2, vy, vida: 34, x: 12, y: -40, dano: 3, angulo: 30, base: 2.5, escala: 0.05, fuerza: 1, tag: "burla",
});
/* El virote de la ballesta: recto, rápido y empuja poco (2 por vida) */
const virote: DefProyectil = { w: 10, h: 4, vx: 9, vida: 60, x: 14, y: -34, dano: 6, angulo: 20, base: 3, escala: 0.25, fuerza: 2, virote: true };

/* sin el ritmo lento de los ligeros y medios (datos/ritmo.ts): para comparar tiempos */
export const RYN_BASE: DefPersonaje = {
  id: "ryn", nombre: "Ryn",
  ancho: 22, alto: 50, mRetroceso: 1.15,                          // la más bajita del elenco; ligera (Fuerza 10, 49 PV)
  // rápida (Destreza 15, eladrin); 1,6 y 4,1 → 1,3 y 3,5 el 29-dic-2026 (el usuario: «aún es muy rápida la animación, no
  // pasa nada si se mueve más lento para que cuadre con la animación»)
  caminar: 1.3, correr: 3.5, accSuelo: 0.48, friccion: 0.55,
  accAire: 0.3, velAire: 3.0, friccionAire: 0.07,
  gravedad: 0.45, caidaMax: 6.9, caidaRapida: 10.2,
  salto: 9.4, saltoCorto: 6.2, saltoAire: 8.6, saltosAire: 1,
  paredVx: 3.8, paredVy: 8.6, esquivaAire: 70, rodar: 66,
  aguante: 85,           // CA 13: guardia floja
  disjunto: 7,           // la hoja de la daga
  kit: "ryn",
  /* insp: Inspiración bárdica (5, su Carisma); virotes: 2 por vida; estacion: 0 otoño, 1 invierno, 2 primavera, 3 verano
     (la elige su paleta: ver rynEnEstacion); el resto son contadores del kit (sim/kit-ryn.ts) */
  recursos: {
    insp: 5, virotes: 2, estacion: 0,
    orden: 0, potenciada: 0, encantado: 0, encantadoT: 0, burlado: 0, burladoT: 0,
    cabana: 0, cabX: 0, cabY: 0, cabanaLista: 0, manto: 0, escudo: 0, tocando: 0,
  },
  movimientos: [
    // la media luna, ←↙↓↘→: la ballesta. Va primero: si termina a la vez que ↓↘→ o ←→, gana ella (contiene a las dos).
    // Ventana larga como la de Hooey: cinco direcciones no caben en 15 ticks con el teclado
    { pasos: "4,1,2,3,6", golpe: "esp_k_ballesta", ventana: 26 },
    { pasos: "2,3,6", golpe: "esp_neutral" },                      // ↓↘→: Burla cruel, que sale hacia delante
    { pasos: "4,6", golpe: "esp_lado" },                           // ←→: Orden imperiosa, el gesto imperioso
    { pasos: "1|2|3,7|8|9", golpe: "esp_arriba" },                 // ↓↑: Paso feérico (y después la dirección del salto)
    { pasos: "1|2|3,4|5|6|7|8|9,1|2|3", golpe: "esp_abajo" },      // ↓·↓: La pequeña cabaña
  ],
  golpes: {
    // ---- con la daga: puñaladas rápidas y cortas (perforantes: contra Hooey, un 25 % menos) ----
    ligero: { total: 15, tipo: "perforante", cajas: [c(6, -32, 15, 9, 4, 6, 3, 40, 4, 0.22)] },
    medio: { total: 24, tipo: "perforante", cajas: [c(6, -34, 18, 11, 7, 9, 6, 38, 5.5, 0.45)] },
    // ---- Acorde: rasga el laúd y suelta una onda de sonido corta delante. Empuja más de lo que daña ----
    fuerte: { total: 42, carga: { t: 10, max: 60 }, cajas: [c(8, -42, 40, 36, 14, 18, 8, 25, 9.5, 1.05, 1, 2)] },
    ligero_abajo: { total: 14, tipo: "perforante", cajas: [c(6, -10, 16, 8, 4, 6, 3, 20, 4, 0.2)] },             // puñalada al tobillo
    medio_abajo: { total: 24, cajas: [c(6, -10, 24, 10, 7, 9, 6, 25, 5.5, 0.45)] },                              // zancadilla con la falda
    fuerte_abajo: { total: 40, carga: { t: 10, max: 60 }, cajas: [c(-28, -16, 56, 16, 14, 18, 8, 30, 8.5, 0.95, 1, 2)] },   // acorde grave contra el suelo: la onda sale a los dos lados
    ligero_arriba: { total: 15, tipo: "perforante", cajas: [c(-2, -58, 14, 18, 4, 7, 3, 88, 4.5, 0.22)] },
    medio_arriba: { total: 24, tipo: "perforante", cajas: [c(4, -54, 18, 22, 7, 8, 6, 92, 5.5, 0.45), c(-10, -70, 24, 20, 8, 10, 6, 92, 5.5, 0.45)] },
    antiaereo: { total: 40, carga: { t: 10, max: 60 }, cajas: [c(-6, -86, 36, 46, 13, 17, 8, 88, 9, 1.0, 1, 2)] },      // acorde hacia arriba
    carrera: { total: 28, tipo: "perforante", sinFriccion: true, impulsos: [{ t: 1, vx: 4.4 }, { t: 12, vx: 0.5 }], cajas: [c(6, -32, 20, 18, 6, 11, 6, 35, 5.5, 0.4)] },
    // corriendo con Medio: el batazo, el laúd agarrado del mástil como un bate, de lado a la altura del pecho (29-dic-2026)
    medio_carrera: { total: 30, sinFriccion: true, impulsos: [{ t: 1, vx: 4 }, { t: 10, vx: 0.8 }, { t: 16, vx: 0 }], cajas: [c(10, -44, 26, 22, 8, 12, 7, 40, 5.5, 0.45)] },
    // corriendo con Fuerte: el mazazo, el laúd por encima de la cabeza y contra el suelo, con un acorde a ras del suelo
    fuerte_carrera: { total: 40, sinFriccion: true, impulsos: [{ t: 1, vx: 4 }, { t: 12, vx: 1 }, { t: 18, vx: 0 }], cajas: [c(8, -34, 30, 34, 12, 16, 9, 45, 7, 0.6)] },
    // ---- aéreos de Medio (los de Ligero y Fuerte salen de estos: sim/aereos.ts) ----
    aire_neutro: { total: 26, aereo: true, aterrizaje: 7, cajas: [c(-18, -42, 38, 32, 6, 12, 6, 50, 5.5, 0.45)] },                  // vuelta con la falda
    aire_adelante: { total: 26, aereo: true, aterrizaje: 8, tipo: "perforante", cajas: [c(8, -38, 22, 16, 7, 10, 8, 40, 6, 0.55)] },
    aire_atras: { total: 24, aereo: true, aterrizaje: 7, cajas: [c(-28, -34, 20, 16, 6, 9, 8, 140, 6.5, 0.55)] },                   // taconazo hacia atrás
    aire_arriba: { total: 24, aereo: true, aterrizaje: 7, tipo: "perforante", cajas: [c(-8, -68, 26, 22, 6, 10, 6, 85, 5.5, 0.45)] },
    aire_abajo: { total: 30, aereo: true, aterrizaje: 10, cajas: [c(-12, -6, 30, 14, 9, 14, 8, 280, 5, 0.45)] },                    // acorde hacia abajo
    // ---- especiales (reglas en sim/kit-ryn.ts) ----
    esp_neutral: { total: 32, cajas: [], proyectil: { t: 12, def: insulto() } },                                      // Burla cruel
    esp_neutral_aire: { total: 32, aereo: true, aterrizaje: 8, cajas: [], proyectil: { t: 12, def: insulto(0.6) } },
    esp_lado: { total: 44, cajas: [] },                       // Orden imperiosa: la palabra sale en el 16 (la dirección mantenida elige)
    esp_lado_aire: { total: 44, aereo: true, aterrizaje: 10, cajas: [] },
    esp_k_orden_manto: { total: 30, cajas: [] },              // la orden durante el Manto de majestad: sale en el 9
    esp_arriba: { total: 36, invulnerable: [6, 14], indefenso: true, cajas: [] },   // Paso feérico: desaparece en el 8 y aparece donde mantengas
    esp_abajo: { total: 24, cajas: [] },                      // La pequeña cabaña: la cúpula sale en el 12
    esp_k_ballesta: { total: 34, cajas: [], proyectil: { t: 12, def: virote } },
    esp_k_clic: { total: 22, cajas: [] },                     // la ballesta sin virotes: clic
    // ---- agarre: Persona encantadora (Especial) y la daga al tirarlo al suelo ----
    agarre: { total: 30, agarre: true, cajas: [c(6, -40, 20, 36, 6, 8, 0, 0, 0, 0)] },
    agarre_especial: { total: 34, cajas: [], lanzamiento: { t: 16, dano: 2, angulo: 25, base: 4, escala: 0.1 } },   // Persona encantadora (encanta en el 14)
    lanzar_adelante: { total: 24, cajas: [], lanzamiento: { t: 9, dano: 6, angulo: 38, base: 6, escala: 0.45 } },
    lanzar_atras: { total: 26, cajas: [], lanzamiento: { t: 10, dano: 7, angulo: 145, base: 6.5, escala: 0.5 } },
    lanzar_arriba: { total: 24, cajas: [], lanzamiento: { t: 9, dano: 6, angulo: 88, base: 6, escala: 0.45 } },
    // lo tira al suelo y le clava la daga (la crónica, Tobi); sin sangre
    lanzar_abajo: { total: 34, tipo: "perforante", cajas: [], lanzamiento: { t: 18, dano: 8, angulo: 270, base: 0, escala: 0, tumbar: true } },
    burla: { total: 66, cajas: [] },                          // toca el laúd: un segundo entero sin que la interrumpan da una Inspiración
    levantarse: { total: 28, cajas: [c(-30, -14, 60, 14, 8, 12, 5, 30, 5.5, 0.25)] },
    // Manto de majestad: se envuelve en luz feérica (8 s; reglas en sim/kit-ryn.ts)
    definitiva: { total: 60, invulnerable: [1, 30], cajas: [] },
  },
};
export const RYN: DefPersonaje = conRitmo(RYN_BASE);

export const ESTACIONES_RYN = ["otoño", "invierno", "primavera", "verano"] as const;
/* Ryn con la estación de su paleta (una por partida, decisión del 24-dic-2026): la selección la llamará con el índice
   de la paleta elegida. Mismo objeto para la misma estación (el detector de movimientos guarda por objeto) */
const porEstacion: DefPersonaje[] = [];
export function rynEnEstacion(i: number): DefPersonaje {
  const k = ((i % 4) + 4) % 4;
  return porEstacion[k] ??= { ...RYN, recursos: { ...RYN.recursos, estacion: k } };
}
