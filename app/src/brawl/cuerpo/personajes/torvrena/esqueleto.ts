/* Torvrena en el sistema de cuerpo: anatomía (huesos de referencia), pose de reposo y límites para los avisos.
   Mujer enorme y musculosa: hombros anchos, tronco largo, piernas fuertes. Mira hacia +x. */
import type { Esqueleto, Limite, Pose, V } from "../../tipos.ts";

export const ESQUELETO: Esqueleto = {
  raiz: "pelvis",
  huesos: [
    { id: "pelvis", padre: null, largo: 4, ang: -90 },
    { id: "lumbar", padre: "pelvis", largo: 9, ang: -90, en: [0, 0] },
    { id: "pecho", padre: "lumbar", largo: 13, ang: -90 },
    { id: "cuello", padre: "pecho", largo: 2, ang: -90, en: [13, 1] },
    { id: "cabeza", padre: "cuello", largo: 8, ang: -90 },
    // brazo de la hachuela (el del lado de la cámara) y el otro; los hombros los coloca anclar() según el giro
    { id: "brazoD", padre: "pecho", largo: 10, ang: 60 },
    { id: "antebrazoD", padre: "brazoD", largo: 10, ang: 0 },
    { id: "arma", padre: "antebrazoD", largo: 15, ang: -140 },
    { id: "brazoT", padre: "pecho", largo: 10, ang: 100 },
    { id: "antebrazoT", padre: "brazoT", largo: 10, ang: 80 },
    // piernas: la punta de la pierna es el punto de apoyo del pie en el suelo; el pie gira sobre él
    { id: "musloT", padre: "pelvis", largo: 13, ang: 100 },
    { id: "piernaT", padre: "musloT", largo: 12, ang: 90 },
    { id: "pieT", padre: "piernaT", largo: 8, ang: 0 },
    { id: "musloD", padre: "pelvis", largo: 13, ang: 80 },
    { id: "piernaD", padre: "musloD", largo: 12, ang: 90 },
    { id: "pieD", padre: "piernaD", largo: 8, ang: 0 },
  ],
  cadenas: [
    { id: "manoD", huesos: ["brazoD", "antebrazoD"], polo: 1 },
    { id: "manoT", huesos: ["brazoT", "antebrazoT"], polo: 1 },
    { id: "pieD", huesos: ["musloD", "piernaD"], polo: -1 },
    { id: "pieT", huesos: ["musloT", "piernaT"], polo: -1 },
  ],
};

/* Los hombros y las caderas se colocan según el giro en profundidad de su zona (pecho -1: girada de espaldas
   cargando el golpe; 0: a tres cuartos; 1: de perfil hacia el rival). Al girar, la línea de los hombros se
   acorta en pantalla como en un cuerpo de verdad: hacia el perfil el hombro de atrás se esconde detrás del
   pecho y el de delante casi no se mueve; al girarse de espaldas el hombro de la hachuela se va hacia atrás. */
export function hombros(vp: number): [number, number] {
  return vp >= 0 ? [9 + vp * 1.5, -11 + vp * 7] : [9 + vp * 8, -11 - vp * 6];
}
export function anclar(p: Pose): Record<string, V> {
  const vp = p.vista.pecho ?? 0, vk = p.vista.cadera ?? 0;
  const [nD, nT] = hombros(vp);
  return {
    brazoD: [11, nD],
    brazoT: [11, nT],
    musloD: [-1, 4 + vk * 3.5],
    musloT: [-1, -4 + vk * 3.5],
  };
}

/* En reposo: la hachuela apoyada en el hombro, la otra mano en la cadera, piernas abiertas y la barbilla alta */
export const REPOSO: Pose = {
  raiz: [0, -24],
  escala: [1, 1],
  huesos: {
    pelvis: { a: -93 }, lumbar: { a: -93 }, pecho: { a: -93 }, cuello: { a: -92 }, cabeza: { a: -92 },
    arma: { a: -140 }, pieD: { a: 0 }, pieT: { a: 0 },
  },
  cadenas: {
    manoD: { punta: [16, -36], codo: 56 },
    manoT: { punta: [-8, -27] },
    pieD: { punta: [9, 0] },
    pieT: { punta: [-9, 0] },
  },
  vista: { pecho: 0.1, cadera: 0.04, cabeza: 0.06 },
  // arma: 1 en la mano, -1 al hombro por detrás; ojos: 0 entornados, 1 cerrados, 2 atentos; boca: 0 torcida con
  // el puro, 1 dientes apretados; ceño: cuánto baja la ceja; falda: vuelo hacia atrás; manoT: 0 puño, 1 abierta
  extra: { arma: -1, ojos: 0, boca: 0, ceno: 0, falda: 0, manoT: 0, humo: 0, brasa: 0, cruje: 0, arpon: 0, estela: 0 },
  z: {},
};

export const LIMITES: Limite[] = [
  { tipo: "pliegue", nombre: "codo de la hachuela", a: "brazoD", b: "antebrazoD", min: 35 },
  { tipo: "pliegue", nombre: "codo de atrás", a: "brazoT", b: "antebrazoT", min: 35 },
  { tipo: "pliegue", nombre: "rodilla delantera", a: "musloD", b: "piernaD", min: 30 },
  { tipo: "pliegue", nombre: "rodilla trasera", a: "musloT", b: "piernaT", min: 30 },
  { tipo: "lado", nombre: "rodilla delantera", cadena: "pieD", lado: 1 },
  { tipo: "lado", nombre: "rodilla trasera", cadena: "pieT", lado: 1 },
  { tipo: "giro", nombre: "cuello", a: "pecho", b: "cabeza", max: 45 },
  { tipo: "giro", nombre: "cintura", a: "lumbar", b: "pecho", max: 40 },
  { tipo: "suelo", nombre: "punta del pie delantero", hueso: "pieD", punto: "f" },
  { tipo: "suelo", nombre: "punta del pie trasero", hueso: "pieT", punto: "f" },
  { tipo: "suelo", nombre: "talón delantero", hueso: "piernaD", punto: "f" },
  { tipo: "suelo", nombre: "talón trasero", hueso: "piernaT", punto: "f" },
];
