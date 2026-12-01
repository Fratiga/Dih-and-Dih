/* Brawl: variantes de prueba de las salidas del ataque fuerte de Torvrena (docs/brawl/torvrena-fuerte-salidas.md).
   No tocan sus datos definitivos (torvrena.ts): se aplican a una copia al empezar la partida, según el selector del
   menú. Cuando el usuario las haya jugado y decidido, la elegida pasará a sus datos y este archivo se borrará. */
import type { DefPersonaje, Golpe, VentanaCancelacion } from "../../sim/tipos.ts";
import { TORVRENA } from "./torvrena.ts";

export type VarianteAcierto = "A1" | "A2";
export type VarianteBloqueo = "B1" | "B2";

/* Recuperación abandonable: los fotogramas 40–43 (asentarse y soltar el humo) se ven si no haces nada */
const LIBRE_DESDE_40: VentanaCancelacion = { desde: 40, hacia: ["ligero", "medio", "fuerte", "especial", "agarre", "definitiva", "salto", "guardia", "esquiva", "mover"] };
/* A2: si acierta, el brazo libre lanza un arpón tras el rival mientras la hachuela baja (arrastre y seguimiento) */
const ARPON_SI_ACIERTA: VentanaCancelacion = { desde: 20, hasta: 24, si: "acierto", hacia: ["esp_neutral"] };
/* B2: si se lo bloquean, puede soltar el tirón del arma y cubrirse desde la rastra (sin salida ofensiva) */
const CUBRIRSE_SI_BLOQUEADO: VentanaCancelacion = { desde: 32, si: "bloqueo", hacia: ["guardia"] };

export const VARIANTES_FUERTE: { id: string; nombre: string; acierto: VarianteAcierto; bloqueo: VarianteBloqueo }[] = [
  { id: "A1B1", nombre: "Remate · castigo completo", acierto: "A1", bloqueo: "B1" },
  { id: "A1B2", nombre: "Remate · cubrirse", acierto: "A1", bloqueo: "B2" },
  { id: "A2B1", nombre: "Arpón · castigo completo", acierto: "A2", bloqueo: "B1" },
  { id: "A2B2", nombre: "Arpón · cubrirse", acierto: "A2", bloqueo: "B2" },
];

/* Copia de Torvrena con las salidas del fuerte de una variante. Al fallar nunca hay salida antes del fotograma 40. */
export function torvrenaConVariante(acierto: VarianteAcierto, bloqueo: VarianteBloqueo): DefPersonaje {
  const d = structuredClone(TORVRENA) as DefPersonaje;
  const ventanas: VentanaCancelacion[] = [LIBRE_DESDE_40];
  if (acierto === "A2") ventanas.push(ARPON_SI_ACIERTA);
  if (bloqueo === "B2") ventanas.push(CUBRIRSE_SI_BLOQUEADO);
  (d.golpes as Record<string, Golpe>).fuerte = { ...d.golpes.fuerte, cancelar: ventanas };
  return d;
}
