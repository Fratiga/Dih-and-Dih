/* Brawl: variantes de prueba de las salidas del ataque fuerte de Torvrena (docs/brawl/torvrena-fuerte-salidas.md).
   No tocan sus datos definitivos (torvrena.ts): se aplican a una copia al empezar la partida, según el selector del
   menú. Cuando el usuario las haya jugado y decidido, la elegida pasará a sus datos y este archivo se borrará. */
import type { DefPersonaje, Golpe, VentanaCancelacion } from "../../sim/tipos.ts";
import { TORVRENA } from "./torvrena.ts";

export type VarianteAcierto = "A1" | "A2" | "A2b";
export type VarianteBloqueo = "B1" | "B2";

/* Recuperación abandonable: los fotogramas 40–43 (asentarse y soltar el humo) se ven si no haces nada */
const LIBRE_DESDE_40: VentanaCancelacion = { desde: 40, hacia: ["ligero", "medio", "fuerte", "especial", "agarre", "definitiva", "salto", "guardia", "esquiva", "mover"] };
/* A2: si acierta, el brazo libre lanza un arpón tras el rival mientras la hachuela baja (arrastre y seguimiento) */
const ARPON_SI_ACIERTA: VentanaCancelacion = { desde: 20, hasta: 24, si: "acierto", hacia: ["esp_neutral"] };
/* A2b: el mismo momento, pero sale el arpón de caza (abajo), no el de siempre. El especial normal no cambia. */
/* Solo en el fotograma 20: así la salida parte siempre del mismo dibujo (el empuje) y tiene su puente dibujado.
   Lo pulsado durante la pausa del impacto sigue guardado en el búfer y sale ahí. */
const CAZA_SI_ACIERTA: VentanaCancelacion = { desde: 20, hasta: 20, si: "acierto", hacia: ["esp_neutral_cadena"], como: { esp_neutral: "esp_neutral_cadena" } };
/* Arpón de caza: el brazo libre ya está atrás de contrapeso tras el impacto, así que lo lanza enseguida (t 4 en vez
   de 10), más rápido (16 px por tick en vez de 8) y un poco hacia arriba (17°), tras el rival que sale despedido.
   Sale de la mano estirada del dibujo del lanzamiento (arte/torvrena-fuerte.ts, «Caza: lanzamiento»).
   Mismo daño, mismo enganche y la misma recuperación después de lanzarlo (22 ticks) que el arpón de siempre.
   Medido contra los maniquíes (docs/brawl/torvrena-fuerte-salidas.md): engancha de 0 a 80 % si el rival no corrige
   su trayectoria; si la corrige hacia abajo, pasa por encima. */
function arponDeCaza(d: DefPersonaje): Golpe {
  const normal = d.golpes.esp_neutral;
  return { ...normal, total: 26, proyectil: { t: 4, def: { ...normal.proyectil!.def, x: 36, y: -50, vx: 16, vy: -5, vida: 20 } } };
}
/* B2: si se lo bloquean, puede soltar el tirón del arma y cubrirse desde la rastra (sin salida ofensiva) */
const CUBRIRSE_SI_BLOQUEADO: VentanaCancelacion = { desde: 32, si: "bloqueo", hacia: ["guardia"] };

export const VARIANTES_FUERTE: { id: string; nombre: string; acierto: VarianteAcierto; bloqueo: VarianteBloqueo }[] = [
  { id: "A1B1", nombre: "Remate · castigo completo", acierto: "A1", bloqueo: "B1" },
  { id: "A1B2", nombre: "Remate · cubrirse", acierto: "A1", bloqueo: "B2" },
  { id: "A2B1", nombre: "Arpón · castigo completo", acierto: "A2", bloqueo: "B1" },
  { id: "A2B2", nombre: "Arpón · cubrirse", acierto: "A2", bloqueo: "B2" },
  { id: "A2bB1", nombre: "Arpón de caza · castigo completo", acierto: "A2b", bloqueo: "B1" },
  { id: "A2bB2", nombre: "Arpón de caza · cubrirse", acierto: "A2b", bloqueo: "B2" },
];

/* Copia de Torvrena con las salidas del fuerte de una variante. Al fallar nunca hay salida antes del fotograma 40. */
export function torvrenaConVariante(acierto: VarianteAcierto, bloqueo: VarianteBloqueo): DefPersonaje {
  const d = structuredClone(TORVRENA) as DefPersonaje;
  const ventanas: VentanaCancelacion[] = [LIBRE_DESDE_40];
  if (acierto === "A2") ventanas.push(ARPON_SI_ACIERTA);
  if (acierto === "A2b") {
    ventanas.push(CAZA_SI_ACIERTA);
    (d.golpes as Record<string, Golpe>).esp_neutral_cadena = arponDeCaza(d);
  }
  if (bloqueo === "B2") ventanas.push(CUBRIRSE_SI_BLOQUEADO);
  (d.golpes as Record<string, Golpe>).fuerte = { ...d.golpes.fuerte, cancelar: ventanas };
  return d;
}
