/* Torvrena, ataque ligero (15 fotogramas, golpea del 4 al 6; caja delante a la altura de la cara del rival).
   Hachazo ascendente de carnicera: se encoge y se gira de espaldas con la hachuela baja por detrás de la
   cadera, da un paso mientras el brazo baja pegado al costado (fotograma de estirón) y sube el hachazo por
   delante levantándose con todo el cuerpo, con el brazo de atrás tirado hacia atrás de contrapeso. La
   hachuela acaba arriba, que es justo donde la quiere la guardia. Los dibujos se sostienen; solo la vuelta a
   la guardia se interpola, a dos fotogramas. */
import type { Animacion } from "../../tipos.ts";

export const LIGERO: Animacion = {
  id: "ligero",
  nombre: "Ligero",
  total: 15,
  activo: [4, 6],
  descripcion: "Hachazo ascendente: se encoge girándose de espaldas, paso al frente y se levanta con todo el cuerpo detrás del golpe.",
  claves: [
    {
      // encogida y girada de espaldas: la hachuela baja por detrás de la cadera, el peso en la pierna de atrás,
      // la punta del pie de delante levantada y la cabeza mirando al rival por encima del hombro
      t: 0, nota: "anticipación",
      pose: {
        raiz: [-2, -20], escala: [1.04, 0.96],
        huesos: { pelvis: { a: -95 }, lumbar: { a: -94 }, pecho: { a: -90 }, cuello: { a: -88 }, cabeza: { a: -82 }, arma: { a: 150 }, pieD: { a: -8 }, pieT: { a: 0 } },
        cadenas: { manoD: { dir: 140, alc: 0.8, codo: 160 }, manoT: { dir: 40, alc: 0.6 }, pieD: { punta: [11, 0] }, pieT: { punta: [-10, 0] } },
        vista: { pecho: -0.55, cadera: -0.2, cabeza: 0.3 },
        extra: { arma: 1, ojos: 2, ceno: 1, boca: 1 },
      },
    },
    {
      // estirón: paso al frente, la cadera gira primero y el brazo baja estirado pegado al costado con la
      // hachuela a la zaga, por detrás de las piernas
      t: 2, nota: "impulso",
      pose: {
        raiz: [1, -21], escala: [1, 1],
        huesos: {
          pelvis: { a: -90 }, lumbar: { a: -88 }, pecho: { a: -86 }, cuello: { a: -86 }, cabeza: { a: -82 },
          brazoD: { l: 1.12 }, antebrazoD: { l: 1.12 }, arma: { a: 140, l: 1.15 }, pieD: { a: 0 }, pieT: { a: 12 },
        },
        cadenas: { manoD: { dir: 98, alc: 0.92, codo: 60 }, manoT: { dir: 110, alc: 0.8 }, pieD: { punta: [14, 0] }, pieT: { punta: [-9, -2] } },
        vista: { pecho: 0.05, cadera: 0.45, cabeza: 0.45 },
        extra: { estela: 1 },
        z: { arma: -1 },
      },
    },
    {
      // el hachazo sube por delante: se levanta con todo el cuerpo, de puntillas la pierna de atrás, el brazo de
      // atrás tirado hacia atrás de contrapeso; el brazo y la hachuela se estiran en este fotograma
      t: 4, nota: "impacto",
      pose: {
        raiz: [3, -23], escala: [0.97, 1.04],
        huesos: {
          pelvis: { a: -88 }, lumbar: { a: -85 }, pecho: { a: -76 }, cuello: { a: -76 }, cabeza: { a: -76 },
          brazoD: { l: 1.06 }, antebrazoD: { l: 1.06 }, arma: { a: -15, l: 1.25 }, pieT: { a: 24 },
        },
        cadenas: { manoD: { dir: -2, alc: 0.8, codo: 40 }, manoT: { dir: 160, alc: 0.9 }, pieD: { punta: [15, 0] }, pieT: { punta: [-10, -3] } },
        vista: { pecho: 0.6, cadera: 0.55, cabeza: 0.55 },
        extra: { manoT: 1, estela: 1 },
        z: { arma: 0 },
      },
    },
    {
      t: 5, nota: "impacto sostenido",
      pose: {
        raiz: [3, -23], escala: [1, 1.02],
        huesos: { pecho: { a: -82 }, brazoD: { l: 1 }, antebrazoD: { l: 1 }, arma: { a: -35, l: 1 } },
        cadenas: { manoD: { dir: -16, alc: 0.82, codo: 30 } },
      },
    },
    {
      // la hachuela sigue hacia arriba y el cuerpo se estira tras ella
      t: 7, nota: "seguimiento", paso: "suave", cada: 2,
      pose: {
        raiz: [3, -24], escala: [1, 1],
        huesos: { lumbar: { a: -88 }, pecho: { a: -88 }, cabeza: { a: -84 }, arma: { a: -95 } },
        cadenas: { manoD: { dir: -55, alc: 0.8, codo: 20 } },
        extra: { estela: 0 },
      },
    },
    {
      // baja los talones, retira el pie y deja la hachuela delante, en guardia
      t: 10, nota: "recuperación", paso: "suave", cada: 2,
      pose: {
        raiz: [2, -23],
        huesos: { pelvis: { a: -90 }, lumbar: { a: -92 }, pecho: { a: -84 }, cuello: { a: -86 }, cabeza: { a: -86 }, arma: { a: -60 }, pieT: { a: 0 } },
        cadenas: { manoD: { dir: 15, alc: 0.6, codo: 70 }, manoT: { punta: [-6, -30] }, pieD: { punta: [12, 0] }, pieT: { punta: [-9, 0] } },
        vista: { pecho: 0.35, cadera: 0.2, cabeza: 0.2 },
        extra: { manoT: 0, ojos: 0, boca: 0, ceno: 0 },
      },
    },
    {
      t: 14, nota: "guardia",
      pose: {
        raiz: [1, -23],
        huesos: { pelvis: { a: -92 }, lumbar: { a: -94 }, pecho: { a: -82 }, cuello: { a: -84 }, cabeza: { a: -86 } },
        cadenas: { manoD: { dir: 5, alc: 0.7, codo: 80 }, pieD: { punta: [10, 0] } },
        vista: { pecho: 0.25, cadera: 0.1, cabeza: 0.15 },
      },
    },
  ],
};
