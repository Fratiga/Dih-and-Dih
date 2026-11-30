/* Brawl: qué se puede hacer con un rival agarrado (docs/juego-de-pelea.md, «Defensa: guardia y agarre»).
   Dirección: lanzarlo hacia ese lado (lanzar_*, de cada personaje).
   Ligero: golpe corto que lo deja cerca y aturdido un momento (para seguir el combo).
   Medio: daño decente y lo aleja.
   Fuerte: lento, poco útil con porcentaje bajo y capaz de rematar con porcentaje alto.
   Especial: lo que haga cada personaje (si no lo define, un empujón hacia arriba).
   Bloqueo: pasa por detrás de él y lo deja de espaldas y aturdido (lo resuelve la partida, no es un golpe).
   Agarre otra vez: lo suelta. */
import type { Golpe, IdGolpeAgarre } from "./tipos.ts";

export const AGARRE_COMUN: Record<IdGolpeAgarre, Golpe> = {
  agarre_ligero: { total: 15, cajas: [], lanzamiento: { t: 5, dano: 3, angulo: 20, base: 3.5, escala: 0 } },
  agarre_medio: { total: 24, cajas: [], lanzamiento: { t: 9, dano: 7, angulo: 25, base: 7.5, escala: 0.35 } },
  agarre_fuerte: { total: 36, cajas: [], lanzamiento: { t: 17, dano: 10, angulo: 42, base: 4, escala: 1.1 } },
  agarre_especial: { total: 26, cajas: [], lanzamiento: { t: 10, dano: 6, angulo: 70, base: 6.5, escala: 0.5 } },
};

/* Ticks que el agarrado queda de espaldas y aturdido cuando el que agarra pasa por detrás, y los que tarda este en recuperarse */
export const CRUCE_ATURDIDO = 22, CRUCE_RECUPERA = 9;
