/* Brawl: mecánicas propias de cada personaje (docs/juego-de-pelea.md, «Propuestas de kit»).
   Un kit no cambia las reglas comunes: decide si un especial puede salir, qué pasa en ciertos
   ticks de sus golpes, cuánto daño hace contra quién y si aguanta un golpe. Todo determinista. */
import type { Partida } from "./partida.ts";
import type { Golpe, IdGolpe, Luchador } from "./tipos.ts";
import { U } from "./cfg.ts";
import { cos1024, sin1024 } from "./mates.ts";

export interface Kit {
  /* Antes de empezar un especial: devuelve el golpe que sale de verdad, o null si no puede (sin recursos) */
  especial?(p: Partida, l: Luchador, id: IdGolpe): IdGolpe | null;
  /* En cada tick de un golpe propio, después de avanzarlo */
  tick?(p: Partida, l: Luchador, id: IdGolpe, g: Golpe, t: number): void;
  /* Daño de un golpe propio contra un rival concreto */
  modDano?(p: Partida, a: Luchador, d: Luchador, dano: number): number;
  /* Al recibir un golpe: true si lo aguanta sin ser interrumpido */
  armadura?(p: Partida, d: Luchador): boolean;
}

/* ---------- Torvrena: arpones, trampas, estudiar a la presa ---------- */

const TORVRENA: Kit = {
  especial(p, l, id) {
    if (id === "esp_neutral" || id === "esp_neutral_aire" || id === "esp_neutral_cadena") {
      // con alguien enganchado, el especial tira de la cadena
      if (p.enganchadosDe(l).length) return "esp_alt";
      if ((l.recursos.arpones ?? 0) <= 0) return null;
      l.recursos.arpones--;
      return id;
    }
    if (id === "esp_abajo_aire") {
      if ((l.recursos.trampas ?? 0) <= 0) return null;
      l.recursos.trampas--;
      return id;
    }
    if (id === "esp_abajo") {
      if (l.suelo < 0 || (l.recursos.trampas ?? 0) <= 0) return null;
      l.recursos.trampas--;
      return id;
    }
    return id;
  },

  tick(p, l, id, g, t) {
    // Estudiar desde arriba: casi se queda suspendida mientras mira
    if (id === "esp_lado_aire" && t < 28) l.vy = Math.min(l.vy, Math.round(0.4 * U));
    if (id === "esp_abajo_aire" && t === 10) p.lanzarTrampa(l, l.x + l.dir * 8 * U, l.y - 8 * U, 20);
    if ((id === "esp_lado" || id === "esp_lado_aire") && t === 12) {
      const presa = p.rivalDelante(l, 320 * U);
      if (presa) {
        p.ponerMarca(presa, "estudiado", l.idx, 600);
        p.emitir("estudio", presa.x, presa.y - 40 * U, l.idx, 0, presa.idx);
      }
    }
    if (id === "esp_abajo" && t === 14) p.colocarTrampa(l, l.x + l.dir * 22 * U, l.ex ? 0 : 30);
    if (id === "esp_alt" && t === 6) p.tirarCadenas(l, l.ex ? 1.4 : 1);
    if (id === "definitiva" && t === 38) p.tirarCadenas(l, 1.6);
    // Agarre + Especial: le clava un arpón con cadena antes de empujarlo (sin arpones, lo estudia)
    if (id === "agarre_especial" && t === (g.lanzamiento?.t ?? 0) && l.agarrado >= 0) {
      const presa = p.luchadores[l.agarrado];
      if ((l.recursos.arpones ?? 0) > 0) {
        l.recursos.arpones--;
        p.ponerMarca(presa, "enganchado", l.idx, 240);
        p.emitir("enganche", presa.x, presa.y - 30 * U, l.idx, 0, presa.idx);
      } else {
        p.ponerMarca(presa, "estudiado", l.idx, 600);
        p.emitir("estudio", presa.x, presa.y - 40 * U, l.idx, 0, presa.idx);
      }
    }
    if (id === "esp_arriba" && t === 8) {
      // Escalada: un arpón con cuerda hacia arriba y adelante; si se clava en algo sólido (o en el borde de arriba), tira de sí misma
      const ox = l.x, oy = l.y - Math.round(p.pj(l).h * 0.8);
      for (const ang of [55, 35, 75, 90]) {
        for (let s = 12 * U; s <= 160 * U; s += 4 * U) {
          const x = ox + Math.round((l.dir * cos1024(ang) * s) / 1024), y = oy - Math.round((sin1024(ang) * s) / 1024);
          if (p.puntoAncla(x, y, 8 * U)) {
            l.ancla = [x, y];
            p.emitir("enganche", x, y, l.idx, 1);
            return;
          }
        }
      }
      // sin nada donde clavarlo: el tirón de la cuerda al lanzarlo solo le da un impulso hacia arriba
      l.vy = -6.5 * U; l.suelo = -1;
    }
  },

  // Rematar a la bestia (+15 % contra rivales de 100 % o más) y la hachuela contra presas atrapadas (+20 %)
  modDano(p, _a, d, dano) {
    let m = 1;
    if (d.porcentaje >= 100) m *= 1.15;
    if (p.marca(d, "atrapado") || p.marca(d, "enganchado") || d.estado === "tumbado" || d.estado === "agarrado") m *= 1.2;
    return dano * m;
  },

  // Aguantar el impacto: dos veces por vida, un golpe recibido mientras ataca no la interrumpe
  armadura(_p, d) {
    if (d.estado !== "ataque" || (d.recursos.aguantar ?? 0) <= 0 || d.golpe?.startsWith("lanzar_")) return false;
    d.recursos.aguantar--;
    return true;
  },
};

export const KITS: Record<string, Kit> = { torvrena: TORVRENA };
