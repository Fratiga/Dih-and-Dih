/* Brawl: movimiento contra el escenario. Cuerpo = rectángulo de ancho w y alto h con los pies
   en (x, y). Las plataformas sólidas paran por todos los lados; las atravesables solo por arriba
   y solo al caer. Todo en unidades enteras. */
import type { DefEscenario } from "./tipos.ts";
import { U, CFG } from "./cfg.ts";

export interface PlatU { x1: number; y1: number; x2: number; y2: number; solida: boolean; pared: boolean; etiquetas: string[] }

export function plataformasU(e: DefEscenario): PlatU[] {
  return e.plataformas.map((p) => ({
    x1: Math.round(p.x * U), y1: Math.round(p.y * U),
    x2: Math.round((p.x + p.w) * U), y2: Math.round((p.y + p.h) * U),
    solida: p.tipo === "solida", pared: !!p.pared, etiquetas: p.etiquetas ?? [],
  }));
}

export interface Movimiento {
  x: number; y: number;
  aterrizo: boolean; suelo: number;
  pared: 0 | 1 | -1;              // 1: chocó con una pared a su derecha
  techo: boolean;
}

const solapa = (ax1: number, ay1: number, ax2: number, ay2: number, b: PlatU) =>
  ax1 < b.x2 && ax2 > b.x1 && ay1 < b.y2 && ay2 > b.y1;

/* Plataforma que sostiene unos pies en (x, y), o -1. Con el mismo criterio que el aterrizaje de mover():
   en las sólidas basta con que el cuerpo (ancho w) pise el borde; en las atravesables, el centro de los pies. */
export function apoyo(x: number, y: number, w: number, plats: PlatU[], ignorarAtravesables: boolean): number {
  const mitad = w >> 1;
  for (let i = 0; i < plats.length; i++) {
    const p = plats[i];
    if (y !== p.y1) continue;
    if (p.solida ? x + mitad > p.x1 && x - mitad < p.x2 : !ignorarAtravesables && x >= p.x1 && x <= p.x2) return i;
  }
  return -1;
}

export function mover(x: number, y: number, dx: number, dy: number, w: number, h: number, plats: PlatU[], atravesar: boolean): Movimiento {
  const r: Movimiento = { x, y, aterrizo: false, suelo: -1, pared: 0, techo: false };
  const pasos = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / (6 * U)));
  const mitad = w >> 1;
  for (let s = 0; s < pasos; s++) {
    const sx = Math.trunc(dx / pasos) + (s === pasos - 1 ? dx - Math.trunc(dx / pasos) * pasos : 0);
    const sy = Math.trunc(dy / pasos) + (s === pasos - 1 ? dy - Math.trunc(dy / pasos) * pasos : 0);
    if (sx !== 0 && r.pared === 0) {
      r.x += sx;
      for (const p of plats) {
        if (!p.solida) continue;
        if (solapa(r.x - mitad, r.y - h, r.x + mitad, r.y, p)) {
          if (sx > 0) { r.x = p.x1 - mitad; r.pared = 1; } else { r.x = p.x2 + mitad; r.pared = -1; }
        }
      }
    }
    if (sy !== 0 && !r.aterrizo && !r.techo) {
      const prevY = r.y;
      r.y += sy;
      for (let i = 0; i < plats.length; i++) {
        const p = plats[i];
        if (p.solida) {
          if (solapa(r.x - mitad, r.y - h, r.x + mitad, r.y, p)) {
            if (sy > 0) { r.y = p.y1; r.aterrizo = true; r.suelo = i; } else { r.y = p.y2 + h; r.techo = true; }
          }
        } else if (sy > 0 && !atravesar && prevY <= p.y1 && r.y >= p.y1 && r.x >= p.x1 && r.x <= p.x2) {
          r.y = p.y1; r.aterrizo = true; r.suelo = i;
        }
      }
    }
  }
  return r;
}

/* Lado de una pared de salto a menos de PARED_DISTANCIA del cuerpo (1 = a la derecha), o 0. */
export function paredCercana(x: number, y: number, w: number, h: number, plats: PlatU[]): 0 | 1 | -1 {
  const mitad = w >> 1;
  for (const p of plats) {
    if (!p.solida || !p.pared) continue;
    if (y - h >= p.y2 || y <= p.y1) continue;
    if (x + mitad <= p.x1 && p.x1 - (x + mitad) <= CFG.PARED_DISTANCIA) return 1;
    if (x - mitad >= p.x2 && (x - mitad) - p.x2 <= CFG.PARED_DISTANCIA) return -1;
  }
  return 0;
}
