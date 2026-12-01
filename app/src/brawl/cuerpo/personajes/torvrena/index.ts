/* Torvrena en el sistema de cuerpo (primer personaje de prueba). Aún no la usa el juego: sus animaciones se
   revisan y se aprueban en el visor (visor-brawl.html) antes de sustituir a las de arte/torvrena.ts. */
import { ALTO, ANCHO, OX, OY } from "../../../arte/torvrena.ts";
import type { Personaje } from "../../tipos.ts";
import { ESQUELETO, LIMITES, REPOSO, anclar } from "./esqueleto.ts";
import { avisosPropios, dibujar } from "./piel.ts";
import { LIGERO } from "./ligero.ts";

export const TORVRENA_CUERPO: Personaje = {
  id: "torvrena",
  nombre: "Torvrena",
  lienzo: { ancho: ANCHO, alto: ALTO, ox: OX, oy: OY },
  esqueleto: ESQUELETO,
  reposo: REPOSO,
  anclar,
  limites: LIMITES,
  discretos: ["arma", "ojos", "boca", "ceno", "manoT", "arpon", "estela"],
  dibujar,
  avisosPropios,
  animaciones: { ligero: LIGERO },
};
