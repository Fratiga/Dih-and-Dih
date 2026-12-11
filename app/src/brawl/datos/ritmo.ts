/* Brawl: el ritmo de los ligeros y medios (pedido del usuario, 10-dic-2026: «se ven demasiado rápido, difícil de
   distinguir qué están haciendo»). Los golpes ligeros y medios de suelo y aire de los personajes de la campaña duran un
   35 % más: anticipación, fotogramas activos, ventanas y recuperación escalados por igual (daño y retroceso, iguales).
   El dibujo lee el mismo factor (arte/torvrena-repertorio.ts y arte/cassius-repertorio.ts): la pose de cada fotograma
   sale de su tiempo dividido por RITMO_LENTO, así que cada dibujo se sostiene más y cae sobre su caja. */
import type { DefPersonaje, Golpe, IdGolpe } from "../sim/tipos.ts";

export const RITMO_LENTO = 1.35;
export const GOLPES_LENTOS = new Set<IdGolpe>([
  "ligero", "medio", "ligero_abajo", "medio_abajo", "ligero_arriba", "medio_arriba",
  "aire_neutro", "aire_adelante", "aire_atras", "aire_arriba", "aire_abajo",
  "aire_neutro_l", "aire_adelante_l", "aire_atras_l", "aire_arriba_l", "aire_abajo_l",
]);
/* El fotograma del dibujo que toca en el tick t de un golpe (los lentos van «a su ritmo») */
export const tiempoDibujo = (id: IdGolpe | null, t: number): number => (id && GOLPES_LENTOS.has(id) ? Math.floor(t / RITMO_LENTO) : t);

function escalar(g: Golpe, k: number): Golpe {
  const r = (x: number) => Math.max(1, Math.round(x * k));
  return {
    ...g,
    total: r(g.total),
    cajas: g.cajas.map((c) => { const ini = r(c.ini); return { ...c, ini, fin: Math.max(ini, r(c.fin)) }; }),
    impulsos: g.impulsos?.map((i) => ({ ...i, t: r(i.t) })),
    cancelar: g.cancelar?.map((v) => ({ ...v, desde: r(v.desde), hasta: v.hasta === undefined ? undefined : r(v.hasta) })),
    proyectil: g.proyectil && { ...g.proyectil, t: r(g.proyectil.t) },
    lanzamiento: g.lanzamiento && { ...g.lanzamiento, t: r(g.lanzamiento.t) },
  };
}
/* Devuelve el personaje con sus ligeros y medios al ritmo lento */
export function conRitmo(def: DefPersonaje): DefPersonaje {
  const golpes = { ...def.golpes };
  for (const id of GOLPES_LENTOS) { const g = golpes[id]; if (g) golpes[id] = escalar(g, RITMO_LENTO); }
  return { ...def, golpes: golpes as DefPersonaje["golpes"] };
}
