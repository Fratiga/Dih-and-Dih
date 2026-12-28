/* Brawl: Laia, el ladrón cambiante. Kit aprobado el 24-dic-2026 (docs/brawl/laia-kit.md).
   Fuente: su ficha (Laia Kieff, cambiante, pícaro Inquisitivo de nivel 7; Destreza 18, Sabiduría 18; daga, «daga cool»,
   estoque, ballesta de mano, honda; Sigilo y Perspicacia), su bio, la crónica y su carta de Triunfos.
   Ligero y rápido, más ladrón que espadachín: cuchilladas cortas con la daga empuñada al revés y el estoque envainado,
   que solo saca para la estocada a fondo (el Fuerte). El Ataque furtivo, la ballesta de mano, Leer las intenciones, Esconderse,
   Forma ajena, Manos largas y las pasivas viven en sim/kit-laia.ts.
   Cajas en píxeles, relativas a los pies, mirando a la derecha. Las cifras son de partida y se ajustan probando. */
import { usarFormasLaia } from "../../sim/kit-laia.ts";
import { conRitmo } from "../ritmo.ts";
import { TORVRENA } from "./torvrena.ts";
import { CASSIUS } from "./cassius.ts";
import { HOOEY } from "./hooey.ts";
import { ELEDAR } from "./eledar.ts";
import { DARIAN } from "./darian.ts";
import { RYN } from "./ryn.ts";
import type { CajaGolpe, DefPersonaje, DefProyectil, Golpe, IdGolpe } from "../../sim/tipos.ts";
import { DIRS_AIRE, variante } from "../../sim/aereos.ts";

const c = (x: number, y: number, w: number, h: number, ini: number, fin: number, dano: number, angulo: number, base: number, escala: number, grupo = 1, pausaExtra = 0): CajaGolpe =>
  ({ x, y, w, h, ini, fin, dano, angulo, base, escala, grupo, pausaExtra });

/* El virote de la ballesta de mano (27-dic-2026: el usuario prefiere la ballesta de mano de su ficha a la honda): recto y
   rápido, pega poco y corta lo que esté haciendo el rival. Sale de la mano estirada, a la altura del hombro */
const virote = (vy = 0): DefProyectil => ({
  w: 10, h: 4, vx: 9, vy, vida: 60, x: 15, y: -43, dano: 4, angulo: 30, base: 3.5, escala: 0.15, fuerza: 1, virote: true, tipo: "perforante", tag: "virote",
});

/* sin el ritmo lento de los ligeros y medios (datos/ritmo.ts): para comparar tiempos */
export const LAIA_BASE: DefPersonaje = {
  id: "laia", nombre: "Laia",
  ancho: 22, alto: 60, mRetroceso: 1.1,
  caminar: 1.8, correr: 4.4, accSuelo: 0.5, friccion: 0.55,      // el más rápido del elenco (Destreza 18)
  accAire: 0.32, velAire: 3.1, friccionAire: 0.07,
  gravedad: 0.46, caidaMax: 7.0, caidaRapida: 10.5,
  salto: 9.6, saltoCorto: 6.3, saltoAire: 8.8, saltosAire: 1,
  paredVx: 4.0, paredVy: 8.8, esquivaAire: 72, rodar: 72,
  aguante: 80,           // CA 12: la guardia floja
  disjunto: 8,           // la hoja de la daga
  kit: "laia",
  // saetas (los virotes de la ballesta de mano, 4), escondido (ticks), leido (índice del rival leído + 1) y leidoT, esquivaT (tick desde el que vuelve
  // la Esquiva asombrosa), forma (1 Torvrena, 2 Cassius, 3 Hooey; 0 él mismo) y formaT, y los avisos del kit
  recursos: { saetas: 4, zanca: 0, zancaT: 0, escondido: 0, escEx: 0, leido: 0, leidoT: 0, leyendo: 0, esquivaT: 0, forma: 0, formaT: 0, contra: 0, furtivo: 0, defi: 0, aturde: 0, aturdeT: 0, burlaDe: 0 },
  movimientos: [
    { pasos: "2,3,6,9", golpe: "esp_arriba" },                     // ↓↘→↗: Estocada al cielo (la recuperación)
    { pasos: "2,3,6", golpe: "esp_neutral" },                      // ↓↘→: la ballesta de mano
    { pasos: "2,1,4", golpe: "esp_lado" },                         // ↓↙←: Leer las intenciones
    { pasos: "1|2|3,4|5|6|7|8|9,1|2|3", golpe: "esp_abajo" },      // ↓·↓: Esconderse
  ],
  golpes: {
    // ---- con la daga, empuñada al revés: cuchilladas cortas y rápidas ----
    ligero: { total: 16, tipo: "cortante", cajas: [c(6, -40, 16, 10, 4, 6, 4, 40, 4, 0.25)] },
    medio: { total: 26, tipo: "perforante", cajas: [c(6, -42, 18, 12, 6, 7, 3, 40, 3, 0.1, 1), c(6, -36, 20, 12, 10, 12, 5, 38, 5.5, 0.45, 2)] },   // dos puñaladas
    // ---- la estocada a fondo: desenvaina al lanzarse y se tira a fondo con el estoque (la animación de referencia) ----
    fuerte: { total: 44, tipo: "perforante", sinFriccion: true, impulsos: [{ t: 8, vx: 7 }, { t: 16, vx: 0.6 }], cajas: [c(12, -42, 38, 10, 13, 15, 13, 30, 8, 1.0, 1, 2)] },
    ligero_abajo: { total: 15, tipo: "cortante", cajas: [c(6, -10, 18, 8, 4, 6, 3, 20, 4, 0.2)] },              // tajo al tobillo
    medio_abajo: { total: 26, tipo: "cortante", cajas: [c(4, -12, 26, 10, 8, 10, 7, 25, 6, 0.45)] },             // barrido con la daga
    fuerte_abajo: { total: 30, tipo: "cortante", sinFriccion: true, impulsos: [{ t: 6, vx: 5 }, { t: 16, vx: 0 }], cajas: [c(8, -12, 28, 12, 8, 15, 10, 30, 7, 0.8)] },   // se desliza por el suelo con la daga por delante
    ligero_arriba: { total: 16, tipo: "cortante", cajas: [c(-2, -66, 16, 20, 4, 7, 4, 88, 4.5, 0.25)] },
    medio_arriba: { total: 26, tipo: "cortante", cajas: [c(4, -60, 22, 24, 8, 9, 7, 92, 6, 0.45), c(-12, -76, 28, 22, 9, 11, 7, 92, 6, 0.45)] },
    // antiaéreo: desenvaina hacia arriba
    antiaereo: { total: 40, tipo: "perforante", cajas: [c(6, -50, 20, 30, 12, 13, 12, 85, 8, 0.95), c(-4, -84, 22, 40, 13, 16, 12, 88, 8, 0.95)] },
    carrera: { total: 30, tipo: "cortante", sinFriccion: true, impulsos: [{ t: 1, vx: 4.6 }, { t: 14, vx: 0.5 }], cajas: [c(6, -36, 22, 24, 6, 12, 7, 35, 6, 0.45)] },
    // corriendo (27-dic-2026, el usuario eligió «zancadilla + estocada»): Medio, la zancadilla, que barre el tobillo a ras de
    // suelo y deja al rival tumbado (sim/kit-laia.ts), poco daño y castigable si falla; Fuerte, la estocada en picado: un
    // salto corto desenvainando y al caer clava el estoque en diagonal hacia abajo, delante (no la estocada a fondo, que va
    // horizontal y de pie)
    medio_carrera: { total: 30, sinFriccion: true, impulsos: [{ t: 1, vx: 3.8 }, { t: 12, vx: 0.8 }, { t: 18, vx: 0 }], cajas: [c(6, -12, 24, 12, 6, 11, 4, 80, 2, 0.1)] },
    fuerte_carrera: { total: 41, sinFriccion: true, tipo: "perforante", impulsos: [{ t: 1, vx: 4.4 }, { t: 13, vx: 1 }, { t: 20, vx: 0 }], cajas: [c(14, -30, 30, 30, 13, 17, 10, 35, 6.5, 0.55)] },
    // ---- aéreos de Medio (los de Ligero y Fuerte salen de estos: sim/aereos.ts) ----
    aire_neutro: { total: 26, aereo: true, aterrizaje: 7, tipo: "cortante", cajas: [c(-18, -48, 40, 34, 6, 12, 7, 50, 6, 0.45)] },       // vuelta con la daga
    aire_adelante: { total: 26, aereo: true, aterrizaje: 8, tipo: "perforante", cajas: [c(8, -44, 24, 20, 7, 10, 9, 40, 6.5, 0.6)] },   // puñalada de frente
    aire_atras: { total: 24, aereo: true, aterrizaje: 7, cajas: [c(-28, -38, 20, 18, 6, 9, 9, 140, 7, 0.6)] },                          // patada atrás
    aire_arriba: { total: 24, aereo: true, aterrizaje: 7, tipo: "cortante", cajas: [c(-10, -76, 30, 24, 6, 10, 7, 85, 6, 0.5)] },
    aire_abajo: { total: 32, aereo: true, aterrizaje: 11, tipo: "perforante", cajas: [c(-6, -8, 18, 16, 9, 14, 9, 270, 5.5, 0.5)] },   // puñalada hacia abajo
    // ---- especiales (reglas en sim/kit-laia.ts) ----
    esp_neutral: { total: 30, cajas: [], proyectil: { t: 12, def: virote() } },                              // la ballesta de mano
    esp_neutral_aire: { total: 30, aereo: true, aterrizaje: 8, cajas: [], proyectil: { t: 12, def: virote(0.6) } },
    esp_lado: { total: 40, cajas: [] },                                                                      // Leer las intenciones: contraataque del 4 al 22
    esp_k_contra: { total: 26, tipo: "perforante", cajas: [c(6, -40, 22, 14, 4, 7, 9, 40, 7, 0.7, 1, 2)] },  // la puñalada por la espalda del contraataque
    esp_arriba: { total: 34, indefenso: true, tipo: "perforante", impulsos: [{ t: 5, vx: 3.4, vy: -10 }], cajas: [c(4, -60, 22, 26, 6, 12, 6, 75, 6.5, 0.5)] },   // Estocada al cielo
    esp_abajo: { total: 22, cajas: [] },                                                                     // Esconderse (t 10)
    // ---- agarre: Manos largas (Ligero), Forma ajena (Ligero y Medio) y lanzamientos flojos ----
    agarre: { total: 30, agarre: true, cajas: [c(6, -46, 22, 40, 6, 8, 0, 0, 0, 0)] },
    agarre_ligero: { total: 18, cajas: [], lanzamiento: { t: 7, dano: 2, angulo: 20, base: 3, escala: 0 } },          // le roba medidor (t 6)
    agarre_especial: { total: 34, cajas: [], lanzamiento: { t: 14, dano: 3, angulo: 30, base: 5, escala: 0.2 } },     // le toca la cara y toma su forma (t 13)
    lanzar_adelante: { total: 24, cajas: [], lanzamiento: { t: 9, dano: 6, angulo: 38, base: 6, escala: 0.45 } },
    lanzar_atras: { total: 26, cajas: [], lanzamiento: { t: 10, dano: 7, angulo: 145, base: 6.5, escala: 0.5 } },
    lanzar_arriba: { total: 24, cajas: [], lanzamiento: { t: 9, dano: 6, angulo: 88, base: 6, escala: 0.45 } },
    lanzar_abajo: { total: 28, cajas: [], lanzamiento: { t: 11, dano: 6, angulo: 270, base: 0, escala: 0, tumbar: true } },
    burla: { total: 60, cajas: [] },                                                                         // imita el reposo del rival (sin efecto)
    levantarse: { total: 28, cajas: [c(-30, -14, 60, 14, 8, 12, 5, 30, 5.5, 0.25)] },
    // «Por la espalda»: desaparece (t 12), aparece detrás del rival (t 18), cinco puñaladas furtivas y remata desenvainando
    definitiva: {
      total: 84, invulnerable: [1, 64], tipo: "perforante",
      cajas: [
        c(6, -44, 24, 24, 26, 27, 3, 40, 1.5, 0.02, 1), c(6, -40, 24, 24, 32, 33, 3, 40, 1.5, 0.02, 2), c(6, -46, 24, 24, 38, 39, 3, 40, 1.5, 0.02, 3),
        c(6, -42, 24, 24, 44, 45, 3, 40, 1.5, 0.02, 4), c(6, -38, 24, 24, 50, 51, 3, 40, 1.5, 0.02, 5),
        c(8, -44, 40, 12, 60, 62, 10, 35, 9, 1.0, 6, 4),
      ],
    },
  },
};

/* Los aéreos de Fuerte sacan el estoque (arte/laia-repertorio.ts): los de Medio a su tiempo y fuerza (sim/aereos.ts), con
   la caja estirada hacia donde apunta la hoja, que llega más lejos que la daga */
const ESTOQUE_AIRE: Record<string, { caja: [number, number, number, number]; tipo: Golpe["tipo"] }> = {
  neutro: { caja: [14, -16, -6, 6], tipo: "cortante" },      // la media luna: por encima y por delante, no alrededor (27-dic-2026)
  adelante: { caja: [0, -2, 14, 0], tipo: "perforante" },     // la estocada, más larga
  atras: { caja: [-12, -4, 12, 4], tipo: "cortante" },        // tajo atrás en lugar de patada
  arriba: { caja: [0, -12, 0, 12], tipo: "perforante" },
  abajo: { caja: [0, 0, 0, 10], tipo: "perforante" },
};
for (const d of DIRS_AIRE) {
  const base = LAIA_BASE.golpes[`aire_${d}`], e = ESTOQUE_AIRE[d];
  const v = variante(base, "f", d);
  LAIA_BASE.golpes[`aire_${d}_f`] = { ...v, tipo: e.tipo, cajas: v.cajas.map((k) => ({ ...k, x: k.x + e.caja[0], y: k.y + e.caja[1], w: k.w + e.caja[2], h: k.h + e.caja[3] })) };
}

/* Forma ajena (sim/kit-laia.ts): con la forma de un rival, sus golpes normales salen en lugar de los suyos. Se guardan
   aquí, ya con su ritmo, con el nombre esp_k_f<forma>_<golpe>. Las formas son todos los personajes del elenco salvo él
   (27-dic-2026: no copiaba a Eledar, Darian ni Ryn, que llegaron después). Los que se añadan hay que sumarlos aquí; la
   prueba de tests/brawl-laia.test.ts falla si falta alguno de PERSONAJES. */
export const FORMAS_LAIA: { id: string; def: DefPersonaje }[] = [TORVRENA, CASSIUS, HOOEY, ELEDAR, DARIAN, RYN].map((def) => ({ id: def.id, def }));
usarFormasLaia(FORMAS_LAIA.map((f) => f.id));
export const NORMALES_COPIABLES: IdGolpe[] = ["ligero", "medio", "fuerte", "ligero_abajo", "medio_abajo", "fuerte_abajo", "ligero_arriba", "medio_arriba", "antiaereo"];
/* los aéreos también: el de Medio de cada dirección y sus variantes de Ligero y Fuerte (las del rival o, si no las
   define, las que saldrían de su Medio, sim/aereos.ts) */
export const AEREOS_COPIABLES: IdGolpe[] = DIRS_AIRE.flatMap((d) => [`aire_${d}`, `aire_${d}_l`, `aire_${d}_f`] as IdGolpe[]);
const conFormas = (def: DefPersonaje): DefPersonaje => {
  const golpes = { ...def.golpes } as Record<string, Golpe>;
  FORMAS_LAIA.forEach((f, k) => {
    for (const id of NORMALES_COPIABLES) { const g = f.def.golpes[id]; if (g) golpes[`esp_k_f${k + 1}_${id}`] = g; }
    for (const d of DIRS_AIRE) {
      const base = f.def.golpes[`aire_${d}`];
      if (!base) continue;
      golpes[`esp_k_f${k + 1}_aire_${d}`] = base;
      golpes[`esp_k_f${k + 1}_aire_${d}_l`] = f.def.golpes[`aire_${d}_l`] ?? variante(base, "l", d);
      golpes[`esp_k_f${k + 1}_aire_${d}_f`] = f.def.golpes[`aire_${d}_f`] ?? variante(base, "f", d);
    }
  });
  return { ...def, golpes: golpes as DefPersonaje["golpes"] };
};
export const LAIA: DefPersonaje = conFormas(conRitmo(LAIA_BASE));
