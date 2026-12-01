/* Brawl: los aéreos (docs/juego-de-pelea.md, «Aéreos»).
   Como en Smash y Rivals, la dirección elige el golpe: neutro, adelante, atrás, arriba o abajo.
   Como en Street Fighter y Guilty Gear, el botón elige la fuerza:
     Ligero: sale antes, pega menos, lanza poco y casi no tiene retraso al aterrizar (para combos y tanteo).
     Medio: el golpe tal como lo define el personaje.
     Fuerte: tarda más, pega y lanza más, y aterrizar a medias cuesta caro (para rematar; abajo, clava).
   Un personaje define el de Medio de cada dirección; si no define el de Ligero o Fuerte, sale de este. */
import type { DirAire, Golpe, IdGolpe } from "./tipos.ts";

export const DIRS_AIRE: DirAire[] = ["neutro", "adelante", "atras", "arriba", "abajo"];

const FUERZA = {
  l: { t: 0.75, dano: 0.65, base: 0.8, escala: 0.7, aterrizaje: 0.6, tam: 0.9, pausa: 0 },
  f: { t: 1.35, dano: 1.4, base: 1.15, escala: 1.25, aterrizaje: 1.5, tam: 1.1, pausa: 2 },
};

export function variante(g: Golpe, f: "l" | "f", dir: DirAire): Golpe {
  const k = FUERZA[f];
  return {
    ...g,
    total: Math.round(g.total * k.t),
    aterrizaje: Math.max(3, Math.round((g.aterrizaje ?? 8) * k.aterrizaje)),
    cajas: g.cajas.map((c) => {
      const w = Math.round(c.w * k.tam), h = Math.round(c.h * k.tam);
      return {
        ...c,
        x: Math.round(c.x + (c.w - w) / 2), y: Math.round(c.y + (c.h - h) / 2), w, h,
        ini: Math.max(2, Math.round(c.ini * k.t)), fin: Math.max(3, Math.round(c.fin * k.t)),
        dano: Math.max(1, Math.round(c.dano * k.dano)), base: c.base * k.base, escala: c.escala * k.escala,
        pausaExtra: (c.pausaExtra ?? 0) + k.pausa,
        // el abajo ligero no clava: levanta un poco, para seguir el combo
        angulo: f === "l" && dir === "abajo" && c.angulo > 180 ? 75 : c.angulo,
      };
    }),
    impulsos: g.impulsos?.map((i) => ({ ...i, t: Math.round(i.t * k.t) })),
    // las ventanas de cancelación siguen al golpe en su nueva duración
    cancelar: g.cancelar?.map((v) => ({ ...v, desde: Math.round(v.desde * k.t), hasta: v.hasta === undefined ? undefined : Math.round(v.hasta * k.t) })),
  };
}

/* Completa los aéreos de Ligero y Fuerte que el personaje no defina */
export function completarAereos(golpes: Partial<Record<IdGolpe, Golpe>>): void {
  for (const d of DIRS_AIRE) {
    const base = golpes[`aire_${d}`];
    if (!base) continue;
    golpes[`aire_${d}_l`] ??= variante(base, "l", d);
    golpes[`aire_${d}_f`] ??= variante(base, "f", d);
  }
}
