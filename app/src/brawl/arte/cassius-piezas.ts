/* Brawl: las piezas de dibujo de Cassius Coldgrave (docs/brawl/cassius-animacion.md). Son suyas: sombrero de ala
   ancha con pluma, pelo largo, barba, cigarro, poncho con ribete de triángulos, camisa crema, pantalón ancho, paño
   verde en la cadera, guantes, botas de vaquero y la ballesta de mano. La técnica (puntos en píxeles desde los pies,
   mirando a la derecha; contorno al final) es la común de Brawl. Referencias de aspecto en docs/juego-de-pelea.md. */
import { disco, linea, poligono, rect } from "./pixel.ts";
import { miembro } from "../cuerpo/dibujo.ts";
import { caja, curvaSuave, lerp, por, res, sum, uni } from "./torvrena-fuerte.ts";
import type { TipoMano, V } from "./torvrena-fuerte.ts";

/* ---------- Paleta ---------- */
/* Valores separados: piel media, pelo y barba más oscuros que la piel, guantes y botas de cuero más rojizo. Sombrero,
   poncho y pantalón del mismo rojo anaranjado, como en las referencias. */
export const CAS = {
  sombrero: "#d4572a", sombreroS: "#9e3b1a", sombreroL: "#f08049", cinta: "#6e1d2a", pluma: "#f4cc4e", plumaS: "#b8892a",
  piel: "#bb8a62", pielS: "#8d6242", pielL: "#d6a77c", nariz: "#cc9970",
  pelo: "#5c3a1d", peloS: "#3b2412", peloL: "#80552c",
  camisa: "#efe7c6", camisaS: "#c8bd94", camisaL: "#fffbe8",
  poncho: "#d6562a", ponchoS: "#9c391a", ponchoL: "#f07a46", ribete: "#f4b834",
  pantalon: "#c64e2a", pantalonS: "#8f361b", pantalonL: "#e06a3c",
  pano: "#3f9a42", panoS: "#2a6c2f",
  cuero: "#8b5432", cueroS: "#5e3520", cueroL: "#b0744a", cinturon: "#5e3b22",
  madera: "#9a6438", maderaS: "#62401f", metal: "#c2c7d0", metalS: "#7c818c", cuerda: "#ece4cc",
  dientes: "#f8f2e0", dientesS: "#c9c0a8", sombra: "#160d12", oro: "#f2c94c", ojo: "#f6f0de", sudor: "#9fd8ff",
  cigarro: "#f2ede0", brasa: "#ff8a3d",
};
export const CONTORNO_C = "#0a0710";

/* ---------- Cabeza y sombrero ---------- */

export interface CaraCassius {
  boca?: "sonrisa" | "dientes" | "abierta" | "sopla" | "mueca" | "o";   // mueca: aprieta los dientes con la cara torcida (golpea con los ojos cerrados); o: susto
  ojo?: boolean;        // con miedo: le asoma un ojo bajo el ala
  sudor?: number;       // gotas de sudor (0 a 2)
  cigarro?: number;     // ángulo del cigarro respecto a la cara (grados, + hacia abajo); NaN: sin cigarro
  brasa?: boolean;
  sinSombrero?: boolean; // se lo ha quitado (lo lleva en la mano)
}
/* Cabeza de perfil o tres cuartos, mirando hacia delante (+x). piv: centro de la cara. inc: inclinación (radianes,
   + mira abajo). ala: inclinación propia del sombrero sobre la cabeza (+ la punta del ala baja). alza: el sombrero
   se separa de la cabeza (píxeles). pelo: hacia dónde se va el pelo (inercia). Devuelve la punta del cigarro. */
export function cabezaCassius(g: CanvasRenderingContext2D, piv: V, inc: number, cara: CaraCassius = {}, ala = 0, alza = 0, pelo: V = [0, 0]): V {
  const d: V = [Math.cos(inc), Math.sin(inc)];
  const n: V = [-d[1], d[0]];
  const P = (a: number, b: number): V => sum(sum(piv, por(d, a)), por(n, b));
  // melena ondulada y con volumen: sale ancha de debajo del ala y cae hasta los hombros en ondas
  const cae = (a: number, b: number, k: number): V => sum(P(a, b), por(pelo, k));
  poligono(g, [P(0, -4), P(-6, -4), P(-8, 0), cae(-9, 4, 0.8), cae(-8, 7, 1), cae(-9.5, 9, 1), cae(-6.5, 8.5, 1), cae(-5, 10, 0.9), cae(-3.5, 8, 0.7), P(-2, 5), P(-1.5, 0)], CAS.pelo);
  // ondas: sombras en S y un brillo arriba
  linea(g, ...P(-5, -2), ...cae(-6.5, 2, 0.5), CAS.peloS, 1); linea(g, ...cae(-6.5, 2, 0.5), ...cae(-5.5, 5, 0.8), CAS.peloS, 1); linea(g, ...cae(-5.5, 5, 0.8), ...cae(-6.5, 8, 1), CAS.peloS, 1);
  linea(g, ...P(-6, -3), ...P(-7.5, 0), CAS.peloL, 1);
  // mechón de delante de la oreja
  poligono(g, [P(-0.5, -4), P(1, -4), P(0, 2), P(-1, 3)], CAS.pelo);
  // cara: alargada, con la mandíbula ancha y la nariz grande
  poligono(g, [P(-3, -3.5), P(3, -3.5), P(4, -1), P(4.5, 2), P(4, 5), P(1, 6), P(-2, 5), P(-3, 2)], CAS.piel);
  poligono(g, [P(-3, -3.5), P(-1.5, -3.5), P(-1.5, 4), P(-2.5, 4.5), P(-3, 2)], CAS.pielS);
  // nariz: sobresale del perfil
  poligono(g, [P(4, -1.5), P(6.5, 0.8), P(4.5, 1.2)], CAS.nariz);
  // patilla y barba fina por la mandíbula, perilla en la barbilla
  linea(g, ...P(-1.5, -1), ...P(-1.5, 4), CAS.pelo, 1);
  poligono(g, [P(-1.5, 4), P(1, 5.5), P(3.5, 5), P(4.5, 6.5), P(2, 8), P(-0.5, 6.5)], CAS.pelo);
  // aro dorado grande colgando bajo la oreja (la oreja la tapa el mechón)
  const aro = P(-0.8, 3.6);
  rect(g, Math.round(aro[0]) - 1, Math.round(aro[1]), 1, 2, CAS.oro);
  rect(g, Math.round(aro[0]), Math.round(aro[1]) + 2, 1, 1, CAS.oro);
  rect(g, Math.round(aro[0]) + 1, Math.round(aro[1]), 1, 2, CAS.oro);
  // boca: la sonrisa enorme, la seña de Cassius
  const boca = cara.boca ?? "sonrisa";
  if (boca === "sonrisa" || boca === "dientes") {
    poligono(g, [P(0.5, 2), P(5, 1.6), P(5.2, 4.6), P(1.5, 4.6)], CAS.sombra);
    poligono(g, [P(1, 2.3), P(4.8, 2), P(4.8, 4.2), P(1.8, 4.2)], CAS.dientes);
    linea(g, ...P(1.4, 3.2), ...P(4.8, 3.1), boca === "dientes" ? CAS.sombra : CAS.dientesS, 1);
  } else if (boca === "abierta") {
    // boca abierta del susto: un hueco ancho y bajo, más ancho que alto, con solo una fila fina de dientes arriba y el
    // labio de abajo marcado. Antes era alto y con mucho blanco, y con la cabeza inclinada se leía como un ojo
    poligono(g, [P(0.4, 2.4), P(5.6, 2), P(5.4, 5), P(3.4, 5.8), P(1, 5.2)], CAS.sombra);
    linea(g, ...P(1, 2.6), ...P(5.2, 2.3), CAS.dientes, 1);
    linea(g, ...P(1.2, 5.6), ...P(4.8, 5.4), CAS.pielS, 1);
  } else if (boca === "mueca") {
    // mueca: los dientes apretados en una boca torcida hacia abajo y una arruga de esfuerzo en la mejilla
    poligono(g, [P(0.5, 2.6), P(5, 1.8), P(5.2, 4), P(1, 4.6)], CAS.sombra);
    poligono(g, [P(1, 2.9), P(4.8, 2.2), P(4.8, 3.6), P(1.4, 4.1)], CAS.dientes);
    linea(g, ...P(1.2, 3.5), ...P(4.8, 2.9), CAS.sombra, 1);
    linea(g, ...P(-0.5, 0.5), ...P(0.5, 1.8), CAS.pielS, 1);
  } else if (boca === "o") {
    poligono(g, [P(2.5, 2.4), P(4.6, 2.2), P(4.8, 4.8), P(2.6, 5)], CAS.sombra);
  } else {
    // sopla: labios en pico, hacia delante
    poligono(g, [P(4, 2.4), P(5.6, 2.6), P(5.6, 3.8), P(4, 3.8)], CAS.pielS);
    rect(g, Math.round(P(5.4, 3)[0]), Math.round(P(5.4, 3)[1]), 1, 1, CAS.sombra);
  }
  // bigote de manillar encima de la boca, con la punta retorcida hacia arriba
  poligono(g, [P(0.5, 1.2), P(4.6, 1.2), P(6, 1.6), P(6.6, 0.4), P(7, 1), P(6.2, 2.6), P(4.4, 2.4), P(1, 2.4)], CAS.pelo);
  // cigarro desde la comisura (con la boca abierta o soplando, cuelga de la otra)
  let puntaCig: V = P(8, 3);
  if (!Number.isNaN(cara.cigarro ?? 0)) {
    // con la boca abierta se le queda pegado al labio de abajo y cuelga, sin cruzar el hueco de la boca
    const a = inc + ((boca === "abierta" ? 75 : cara.cigarro ?? 12) * Math.PI) / 180, dc: V = [Math.cos(a), Math.sin(a)];
    const c0 = boca === "abierta" ? P(1.6, 6) : boca === "sopla" ? P(1.5, 4.6) : P(4.6, 3.6);
    puntaCig = sum(c0, por(dc, 4));
    linea(g, ...c0, ...puntaCig, CAS.cigarro, 1);
    rect(g, Math.round(puntaCig[0]), Math.round(puntaCig[1]), 1, 1, cara.brasa ? "#ffd27a" : CAS.brasa);
  }
  // la mirada siempre en sombra: el ala tapa los ojos de la sien a la nariz, en una sola mancha (sin sombrero, el
  // flequillo). Solo en «Sin Perdón» asoma un ojo (cara.ojo)
  // el sombrero separado de la cabeza (le sale despedido, el retroceso): la cabeza tiene que verse entera igual
  const destapada = !!cara.sinSombrero || alza >= 1;
  if (!destapada) poligono(g, [P(-2.4, -4.6), P(5.6, -4.6), P(6.2, -0.2), P(4.2, 0.4), P(1, 0), P(-2.4, 0)], CAS.sombra);
  if (cara.ojo) {
    const o = P(3, -2.4);
    rect(g, Math.round(o[0]) - 1, Math.round(o[1]), 3, 1, CAS.ojo);
    rect(g, Math.round(o[0]) + 1, Math.round(o[1]), 1, 1, CAS.sombra);
  }
  for (let i = 0; i < (cara.sudor ?? 0); i++) {
    // las gotas por la mejilla y la sien de atrás, lejos de donde estarían los ojos
    const s = P(-2 + i * 1.2, 2.5 + i * 2);
    rect(g, Math.round(s[0]), Math.round(s[1]), 1, 2, CAS.sudor);
  }
  if (destapada) {
    // sin sombrero, la cabeza entera: el cráneo redondo con la melena aplastada por el sombrero y el flequillo largo
    // cayendo sobre los ojos (la mirada sigue sin verse)
    poligono(g, [P(-5, -2), P(-5.5, -5.5), P(-3.5, -8.5), P(0, -9.5), P(3.5, -8.5), P(5.2, -6), P(5.4, -3)], CAS.pelo);
    linea(g, ...P(-3, -8), ...P(2.5, -8.6), CAS.peloL, 1);
    // flequillo: mechones que bajan hasta la nariz tapando los ojos
    poligono(g, [P(-1, -6), P(5.6, -6), P(6, -1), P(4.6, -2.2), P(3.4, -0.4), P(2.2, -2), P(0.8, -0.6), P(-0.4, -2.6)], CAS.pelo);
    linea(g, ...P(2.2, -5.5), ...P(2.2, -2), CAS.peloS, 1); linea(g, ...P(4.4, -5.5), ...P(4.6, -2.2), CAS.peloS, 1);
  }
  if (!cara.sinSombrero) sombreroCassius(g, sum(sum(piv, por(d, 0.6)), por(n, -4.4 - alza * (alza >= 1 ? 1.6 : 1))), inc + ala);
  return puntaCig;
}

/* Sombrero de ala ancha: copa baja con hendidura y cinta granate, pluma amarilla tumbada hacia atrás, ala larga y
   plana algo caída por delante (la que tapa los ojos). base: centro de la boca de la copa. */
export function sombreroCassius(g: CanvasRenderingContext2D, base: V, ang: number): void {
  const da: V = [Math.cos(ang), Math.sin(ang)], na: V = [-da[1], da[0]];
  const H = (a: number, b: number): V => sum(sum(base, por(da, a)), por(na, b));
  // pluma, por detrás de la copa: nace en la cinta y se tumba hacia atrás y arriba, con su raquis
  poligono(g, [H(-3, -1), H(-7, -6), H(-11, -9), H(-12, -8), H(-9, -4), H(-4, 0)], CAS.pluma);
  linea(g, ...H(-3, -0.5), ...H(-11, -8.4), CAS.plumaS, 1);
  // copa
  poligono(g, [H(-5, 0), H(-4.4, -4.6), H(-2, -5.6), H(0, -4.8), H(2, -5.6), H(4.4, -4.6), H(5, 0)], CAS.sombrero);
  poligono(g, [H(-5, 0), H(-4.4, -4.6), H(-3, -5.2), H(-3, 0)], CAS.sombreroS);
  linea(g, ...H(1, -4.8), ...H(3.6, -4.2), CAS.sombreroL, 1);
  poligono(g, [H(-5, 0.2), H(5, 0.2), H(5, -1.6), H(-5, -1.6)], CAS.cinta);
  // ala: más larga delante, fina, con la cara de debajo en sombra
  poligono(g, [H(-12, 1), H(-10, -0.4), H(10, -0.4), H(13.5, 0.4), H(14, 1.8), H(10, 1.6), H(-10, 1.8)], CAS.sombrero);
  linea(g, ...H(-11, 1.6), ...H(13, 1.6), CAS.sombreroS, 1);
  linea(g, ...H(-8, -0.4), ...H(10, -0.4), CAS.sombreroL, 1);
}

/* ---------- Torso, poncho y entrepierna ---------- */

/* Lo que queda debajo del poncho: el cuello y la camisa crema (asoma en las mangas y bajo los brazos). */
export function torsoCassius(g: CanvasRenderingContext2D, N: V, W: V, C: V): void {
  const d = uni(res(N, W)), n: V = [-d[1], d[0]];   // n: hacia delante del pecho
  const T = (base: V, a: number, b: number): V => sum(sum(base, por(n, a)), por(d, b));
  poligono(g, [T(N, -1.5, 3), T(N, 1.5, 3), T(N, 2, -1), T(N, -1.5, -1)], CAS.pielS);
  poligono(g, [T(N, -3, 0), T(N, 3, 0), T(C, 2.6, 2), T(C, -2.6, 2)], CAS.camisa);
}

/* El verde que asoma entre las chaparreras: una uve en la entrepierna, por encima de los muslos y por debajo del
   poncho (las chaparreras son perneras sueltas y no se juntan arriba) */
export function entrepierna(g: CanvasRenderingContext2D, C: V, rodA: V, rodB: V): void {
  const abajo = sum(lerp(lerp(rodA, rodB, 0.5), C, 0.5), [0, -1]);
  poligono(g, [sum(C, [-4, -1]), sum(C, [4, -1]), abajo], CAS.pano);
  linea(g, ...sum(C, [-4, -1]), ...abajo, CAS.panoS, 1);
}

export interface OpcionesPoncho {
  frente?: number;   // 0 de perfil, 1 de tres cuartos de frente
  vuelo?: V;         // inercia propia de la pose: hacia dónde se va el bajo
  lado?: V;          // la esquina del costado (la del brazo cercano) sube o baja: un brazo alzado la levanta
  largo?: number;    // 1 hasta la cadera
  rodillas?: V[];    // rodillas: si una sube por delante, la tela se apoya en ella
}
/* El poncho es tela (revisión del usuario, 10-dic-2026: «que se sienta como una tela», como la falda de Torvrena).
   Cuelga de los hombros y el bajo es una curva de cinco puntos que:
   - se queda atrás con la inercia y sigue el movimiento del cuerpo con retraso (el viento de la pose más el del juego,
     usarVientoC, que lleva el muelle del cuello), más cuanto más lejos de los hombros;
   - ondula siempre un poco, como tela que respira, y más cuando se mueve;
   - se apoya en la rodilla que sube por delante;
   - entre las puntas cae en curva por su peso.
   Los bordes, los pliegues y la banda de triángulos siguen al bajo. */
export function ponchoCassius(g: CanvasRenderingContext2D, N: V, C: V, o: OpcionesPoncho = {}): void {
  const tope = (v: V, max: number): V => { const l = Math.hypot(v[0], v[1]); return l > max ? [(v[0] / l) * max, (v[1] / l) * max] : v; };
  const frente = o.frente ?? 0.4, largo = o.largo ?? 1;
  // la inercia de la pose y la del juego juntas, con tope: cuelga de los hombros, nunca es una bandera
  const vel = Math.hypot(vientoHumo[0], vientoHumo[1]);
  // hacia atrás ondea libre (al correr, al caer); hacia delante se queda corta: tela empujada, no una bandera
  const v0 = sum(o.vuelo ?? [0, 0], [vientoHumo[0] * 3.6, vientoHumo[1] * 2.6]);
  const vuelo: V = [Math.max(-7, Math.min(2.5, v0[0])), Math.max(-5, Math.min(3, v0[1]))], lado = tope(o.lado ?? [0, 0], 2.5);
  // d: hacia arriba del tronco; n: hacia delante del pecho (+x mirando a la derecha). Hasta el 10-dic-2026 n apuntaba
  // hacia atrás y el poncho salía del revés (el escote en la nuca y la punta larga delante)
  const d = uni(res(N, C)), n: V = [-d[1], d[0]];
  const T = (base: V, a: number, b: number): V => sum(sum(base, por(n, a)), por(d, b));
  const baja = (largo - 1) * 8;
  const hombroD = T(N, 3.5 + frente, -1.5), hombroA = T(N, -4 - frente, -1.5);
  // el bajo: punta de delante, caída, esquina del costado, caída y punta de atrás; cada punto se lleva más inercia cuanto
  // más lejos de los hombros, y ondula con el tiempo (una onda que corre de delante atrás)
  const amp = 0.35 + Math.min(1.3, vel * 1.4);
  const onda = (i: number) => Math.sin(tiempoHumo / 6.5 + i * 1.15) * amp;
  const bajo: V[] = [
    T(C, 4 + frente * 2.5, -3 - baja),
    T(C, 1.5 + frente, -1 - baja),
    sum(T(C, -1.5, 1.5 - baja), lado),
    T(C, -5 - frente / 2, -1.8 - baja),
    T(C, -8 - frente, 0 - baja),
  ].map((p, i) => {
    // con el viento de cara (la tela se va atrás) la de delante se pega al pecho y vuela la de atrás; empujada hacia
    // delante se mueve más entera
    const w = vuelo[0] < 0 ? [0.12, 0.3, 0.55, 0.85, 1][i] : [0.6, 0.72, 0.85, 0.93, 1][i];
    return sum(sum(p, [vuelo[0] * w, vuelo[1] * (0.5 + w * 0.5)]), por(d, onda(i) * (i === 2 ? 0.5 : 1)));
  });
  // la rodilla que sube por delante levanta la tela: la punta de delante se apoya encima
  for (const R of o.rodillas ?? []) {
    const adelante = (R[0] - C[0]) * n[0] + (R[1] - C[1]) * n[1], arriba = (R[0] - bajo[0][0]) * d[0] + (R[1] - bajo[0][1]) * d[1];
    if (adelante > 2 && arriba > -1) {
      bajo[0] = lerp(bajo[0], sum(sum(R, por(n, 1.5)), por(d, 1.5)), 0.85);
      bajo[1] = lerp(bajo[1], sum(R, por(d, 0.5)), 0.5);
    }
  }
  const curva = curvaSuave(bajo, 4);
  // los bordes de los lados: de los hombros al bajo, combados por la inercia
  const medioD = sum(lerp(hombroD, bajo[0], 0.5), por(vuelo, vuelo[0] < 0 ? 0.05 : 0.3)), medioA = sum(lerp(hombroA, bajo[4], 0.5), por(vuelo, 0.5));
  const contorno: V[] = [T(N, -2, 1.5), T(N, 2.5, 1.5), hombroD, medioD, ...curva, medioA, hombroA];
  // relleno en abanico desde el centro de la tela: aunque al inclinarse o con el viento el contorno se cruce consigo
  // mismo, no quedan huecos (con un solo polígono, el cruce dejaba ver la camisa)
  const centroTela = lerp(lerp(N, C, 0.55), lerp(medioD, medioA, 0.5), 0.3);
  for (let k = 0; k < contorno.length; k++) poligono(g, [centroTela, contorno[k], contorno[(k + 1) % contorno.length]], CAS.poncho);
  // la mitad de atrás en sombra, y los pliegues que tiran de los hombros hacia el bajo (se mueven con él)
  poligono(g, [T(N, -2, 1.5), hombroA, medioA, bajo[4], bajo[3], lerp(T(N, -2, 1.5), bajo[2], 0.55)], CAS.ponchoS);
  linea(g, ...T(N, 1, -1), ...lerp(bajo[1], bajo[2], 0.3), CAS.ponchoS, 1);
  linea(g, ...T(N, -1.5, 0), ...lerp(bajo[2], bajo[3], 0.5), CAS.ponchoS, 1);
  linea(g, ...sum(hombroD, por(n, -1)), ...sum(medioD, por(n, -1)), CAS.ponchoL, 1);
  // escote en pico: asoma el pecho
  poligono(g, [T(N, 0, 1.5), T(N, 3, 1.5), T(N, 1.8, -4.5)], CAS.piel);
  linea(g, ...T(N, 1.2, 0), ...T(N, 1.6, -3), CAS.pielS, 1);
  // la banda de triángulos, pegada a la curva del bajo, dos píxeles por dentro
  const centro = lerp(N, C, 0.5);
  const banda = curva.map((p) => sum(p, por(uni(res(centro, p)), 2.2)));
  for (let k = 0; k + 1 < banda.length; k++) linea(g, ...banda[k], ...banda[k + 1], CAS.ribete, 1);
  let acum = 0;
  for (let k = 0; k + 1 < banda.length; k++) {
    const a = banda[k], b = banda[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    acum += L;
    if (acum >= 3) {
      acum = 0;
      const pico = sum(b, por(uni(res(centro, b)), 1.6));
      linea(g, ...a, ...pico, CAS.ribete, 1);
      linea(g, ...pico, ...(banda[k + 2] ?? b), CAS.ribete, 1);
    }
  }
}

/* El poncho cae por encima del arranque del brazo cercano: un pico de tela sobre el hombro */
export function ponchoSobreHombro(g: CanvasRenderingContext2D, hom: V, codo: V): void {
  const dd = uni(res(codo, hom)), nn: V = [-dd[1], dd[0]];
  poligono(g, [sum(hom, por(nn, -3.4)), sum(hom, por(nn, 3.4)), sum(sum(hom, por(dd, 4.5)), por(nn, 2.6)), sum(sum(hom, por(dd, 4.5)), por(nn, -2.6))], CAS.poncho);
  linea(g, ...sum(sum(hom, por(dd, 4)), por(nn, -2.4)), ...sum(sum(hom, por(dd, 4)), por(nn, 2.4)), CAS.ribete, 1);
}

/* ---------- Manos con guante ---------- */

function manoGuante(g: CanvasRenderingContext2D, m: V, dir: V, tipo: TipoMano, cerca: boolean, angMango = 0, haciaCodo: V = [0, 1], palma = false): void {
  const k = cerca ? CAS.cuero : CAS.cueroS, ks = cerca ? CAS.cueroS : "#3e2617", kl = cerca ? CAS.cueroL : null;
  if (tipo === "agarre") {
    // puño cerrado sobre la empuñadura: un bloque de 4×3 con los nudillos
    const da: V = [Math.cos(angMango), Math.sin(angMango)];
    let na: V = [-da[1], da[0]];
    if (na[0] * haciaCodo[0] + na[1] * haciaCodo[1] < 0) na = [-na[0], -na[1]];
    poligono(g, caja(m, da, na, -2.2, 2.2, -1.8, 2.4), k);
    linea(g, ...sum(m, sum(por(da, -1.6), por(na, -1.4))), ...sum(m, sum(por(da, 1.6), por(na, -1.4))), ks, 1);
    if (kl) linea(g, ...sum(m, sum(por(da, -1.4), por(na, 1.8))), ...sum(m, sum(por(da, 1), por(na, 1.8))), kl, 1);
    return;
  }
  const n: V = [-dir[1], dir[0]];
  if (palma) {
    // la palma de la bofetada: grande, abierta del todo, con los cuatro dedos separados y el pulgar
    poligono(g, caja(m, dir, n, -1.4, 2, -2.6, 2.6), k);
    for (const j of [-1.5, -0.5, 0.5, 1.5]) { const b = sum(sum(m, por(dir, 1.8)), por(n, j * 1.5)), t = sum(b, sum(por(dir, 3.4 - Math.abs(j) * 0.5), por(n, j * 0.6))); linea(g, ...b, ...t, k, 1); }
    const pul = sum(m, por(n, -2.6)); linea(g, ...pul, ...sum(pul, sum(por(dir, 1.6), por(n, -1.6))), k, 1);
    linea(g, ...sum(m, sum(por(dir, -1), por(n, 1.6))), ...sum(m, sum(por(dir, 1.4), por(n, 1.6))), ks, 1);
    if (kl) linea(g, ...sum(m, sum(por(dir, -0.8), por(n, -1.4))), ...sum(m, sum(por(dir, 1.4), por(n, -1.4))), kl, 1);
    return;
  }
  if (tipo === "abierta") {
    poligono(g, caja(m, dir, n, -1.2, 1.4, -1.6, 1.6), k);
    for (const j of [-1, 0, 1]) { const b = sum(sum(m, por(dir, 1.2)), por(n, j * 1.2)), t = sum(b, sum(por(dir, 2.4 - Math.abs(j) * 0.4), por(n, j * 0.5))); linea(g, ...b, ...t, k, 1); }
    const pul = sum(m, por(n, -1.8)); linea(g, ...pul, ...sum(pul, sum(por(dir, 1.2), por(n, -1.2))), k, 1);
    linea(g, ...sum(m, sum(por(dir, -1), por(n, 1.2))), ...sum(m, sum(por(dir, 1), por(n, 1.2))), ks, 1);
    return;
  }
  poligono(g, caja(m, dir, n, -1.6, 1.8, -1.8, 1.8), k);
  linea(g, ...sum(m, sum(por(dir, 1.6), por(n, -1.6))), ...sum(m, sum(por(dir, 1.6), por(n, 1.6))), ks, 1);
  if (kl) rect(g, Math.round(m[0]) - 1, Math.round(m[1]) - 1, 2, 1, kl);
}

/* ---------- Brazos ---------- */

/* Brazo largo y flaco: manga crema hasta media altura del antebrazo, guante de cuero con la boca ancha y la mano.
   El cercano lleva un contorno propio para separarse del cuerpo. */
export function brazoCassius(g: CanvasRenderingContext2D, hom: V, codo: V, m: V, cerca: boolean, tipo: TipoMano, angMano = 0, palma = false): void {
  const [c, cs, cl] = cerca ? [CAS.camisa, CAS.camisaS, CAS.camisaL] : [CAS.camisaS, "#9d9372", null];
  const [k, ks, kl] = cerca ? [CAS.cuero, CAS.cueroS, CAS.cueroL] : [CAS.cueroS, "#3e2617", null];
  const dc = uni(res(m, codo));
  let muneca: V;
  if (tipo === "agarre") {
    const dm: V = [Math.cos(angMano), Math.sin(angMano)];
    let nm: V = [-dm[1], dm[0]];
    if (nm[0] * (codo[0] - m[0]) + nm[1] * (codo[1] - m[1]) < 0) nm = [-nm[0], -nm[1]];
    muneca = sum(m, por(nm, 2.8));
  } else muneca = sum(m, por(dc, -1.8));
  const medio = lerp(codo, muneca, 0.6);
  if (cerca) {
    miembro(g, hom, codo, 2.8, 2.4, CONTORNO_C, CONTORNO_C, null, 0.1, 1);
    miembro(g, codo, muneca, 2.4, 2.2, CONTORNO_C, CONTORNO_C, null, 0, 1);
  }
  miembro(g, hom, codo, 1.8, 1.4, c, cs, cl, 0.1, 1);
  miembro(g, codo, medio, 1.4, 1.6, c, cs, cl, 0, 1);
  // caña del guante, que se abre hacia el codo
  miembro(g, medio, muneca, 1.8, 1.2, k, ks, kl, 0, 1);
  const nb: V = [-dc[1], dc[0]];
  linea(g, ...sum(medio, por(nb, -1.8)), ...sum(medio, por(nb, 1.8)), ks, 1);
  manoGuante(g, tipo === "agarre" ? m : sum(muneca, por(dc, palma ? 2 : 1.6)), dc, tipo, cerca, angMano, res(codo, m), palma);
}

/* ---------- Piernas ---------- */

/* Chaparreras: anchas desde el muslo, abiertas abajo como campana sobre la bota, con la costura de fuera marcada. */
export function piernaCassius(g: CanvasRenderingContext2D, cad: V, rod: V, tob: V, punta: V, cerca: boolean): void {
  const [c, cs, cl] = cerca ? [CAS.pantalon, CAS.pantalonS, CAS.pantalonL] : [CAS.pantalonS, "#6a2714", null];
  botaCassius(g, tob, punta, cerca);
  const bajo = sum(tob, por(uni(res(tob, rod)), -1));
  if (cerca) { miembro(g, cad, rod, 3.4, 2.8, CONTORNO_C, CONTORNO_C, null, 0, -1); miembro(g, rod, bajo, 2.8, 4.2, CONTORNO_C, CONTORNO_C, null, 0, -1); }
  miembro(g, cad, rod, 2.6, 2, c, cs, cl, 0, -1);
  miembro(g, rod, bajo, 2, 3.4, c, cs, cl, 0, -1);
  // costura de fuera, de la cadera a la campana
  const dl = uni(res(tob, rod)), nl: V = [-dl[1], dl[0]];
  if (cerca) linea(g, ...sum(cad, por(uni(res(rod, cad)), 2)), ...sum(rod, por(nl, -0.5)), cs, 1);
  linea(g, ...sum(bajo, por(nl, -3)), ...sum(bajo, por(nl, 3)), cs, 1);
}
export function botaCassius(g: CanvasRenderingContext2D, tob: V, punta: V, cerca: boolean): void {
  const d = uni(res(punta, tob)), n: V = [-d[1], d[0]];
  const c = cerca ? CAS.cuero : CAS.cueroS, cs = cerca ? CAS.cueroS : "#3e2617";
  const talon = sum(tob, por(d, -2));
  poligono(g, [sum(talon, por(n, -1.5)), sum(tob, por(n, -2.2)), sum(punta, por(n, -0.6)), sum(punta, por(n, 0.8)), sum(talon, por(n, 1.6))], c);
  // tacón
  poligono(g, [sum(talon, por(n, 0.6)), sum(talon, por(n, 2)), sum(sum(talon, por(d, 1.6)), por(n, 2)), sum(sum(talon, por(d, 1.6)), por(n, 0.6))], cs);
  if (cerca) linea(g, ...sum(tob, por(n, -1.4)), ...sum(punta, por(n, -0.3)), CAS.cueroL, 1);
}

/* ---------- La ballesta de mano ---------- */

/* m: la mano que la empuña (la empuñadura sale hacia abajo de la caja). ang: hacia dónde apunta (radianes).
   tensa: 1 la cuerda está tensada con el virote puesto; 0 disparada (la cuerda adelante, sin virote).
   brillo: carga del disparo (0 nada, 1 media, 2 llena): la punta del virote se ilumina. */
export function ballesta(g: CanvasRenderingContext2D, m: V, ang: number, tensa = 1, brillo = 0, abajo: V = [0, 1], virote = tensa > 0.5): V {
  const d: V = [Math.cos(ang), Math.sin(ang)];
  let n: V = [-d[1], d[0]];
  if (n[0] * abajo[0] + n[1] * abajo[1] < 0) n = [-n[0], -n[1]];   // n: hacia la empuñadura (abajo del arma)
  const A = (a: number, b: number): V => sum(sum(m, por(d, a)), por(n, b));
  // la empuñadura la tapa el puño; la caja corre por encima de él hasta la proa, con la culata asomando por detrás
  poligono(g, [A(-4.5, -3.4), A(10, -3.4), A(10, -1.2), A(-3.5, -0.6), A(-5, 0.4)], CAS.madera);
  linea(g, ...A(-4, -1.2), ...A(10, -1.2), CAS.maderaS, 1);
  // palas del arco en la proa, curvadas hacia atrás
  const proa = A(9, -2);
  const pa = A(7 - (1 - tensa) * 0, -8.5), pb = A(7, 4.5);
  linea(g, ...proa, ...A(8.6, -6), CAS.metal, 2); linea(g, ...A(8.6, -6), ...pa, CAS.metal, 1);
  linea(g, ...proa, ...A(8.6, 2), CAS.metal, 2); linea(g, ...A(8.6, 2), ...pb, CAS.metal, 1);
  linea(g, ...A(9.4, -3), ...A(9.4, -1), CAS.metalS, 1);
  // cuerda: tensada hasta la nuez (atrás) o suelta en la proa
  const nuez = tensa > 0.5 ? A(1, -2) : A(7.4, -2);
  linea(g, ...pa, ...nuez, CAS.cuerda, 1);
  linea(g, ...pb, ...nuez, CAS.cuerda, 1);
  let puntaVirote: V = A(13, -2.6);
  if (virote) {
    // el virote sobre la caja, con la punta asomando por delante
    linea(g, ...A(0, -3.2), ...A(12, -3.2), "#c9a46a", 1);
    puntaVirote = A(13, -3.2);
    rect(g, Math.round(puntaVirote[0]), Math.round(puntaVirote[1]), 1, 1, brillo > 0 ? "#fff4c8" : CAS.metal);
    linea(g, ...A(0, -4), ...A(1, -3.2), CAS.ribete, 1);
  }
  return puntaVirote;
}

/* La ballesta enfundada: una funda de cuero colgando de la cadera hacia el suelo, con la culata de madera asomando por
   arriba y la punta de las palas plegadas (la ballesta entera, con la cuerda, solo se ve en la mano). eje: hacia el
   suelo a lo largo del muslo (radianes) */
export function fundaCassius(g: CanvasRenderingContext2D, f: V, eje: number): void {
  const d: V = [Math.cos(eje), Math.sin(eje)], n: V = [-d[1], d[0]];
  const A = (a: number, b: number): V => sum(sum(f, por(d, a)), por(n, b));
  // culata y empuñadura asomando
  poligono(g, [A(-4.5, -1.2), A(0, -1.4), A(0, 1.4), A(-3.5, 1.6)], CAS.madera);
  linea(g, ...A(-4, 0.6), ...A(0, 0.6), CAS.maderaS, 1);
  // la funda: más ancha arriba (donde van las palas plegadas) y en punta abajo
  poligono(g, [A(0, -2.2), A(0, 2.2), A(9, 1.4), A(10.5, 0), A(9, -1.4)], CAS.cueroS);
  linea(g, ...A(0.5, -1.6), ...A(8.5, -1), CAS.cuero, 1);
  linea(g, ...A(0, -2.6), ...A(0, 2.6), CAS.metalS, 1);
}

/* El brillo de la carga en la punta del virote (va en la capa de efectos, sin contorno): crece con la carga */
export function brilloCarga(g: CanvasRenderingContext2D, p: V, nivel: number, t = 0): void {
  if (nivel <= 0) return;
  const r = nivel >= 2 ? 3 + (t & 1) : 2;
  disco(g, p[0], p[1], r, nivel >= 2 ? "rgba(255,214,120,0.55)" : "rgba(255,214,120,0.35)");
  disco(g, p[0], p[1], Math.max(1, r - 2), "#fff4c8");
  if (nivel >= 2) for (const [dx, dy] of [[5, 0], [-4, -3], [-3, 4], [1, -5]] as V[]) rect(g, Math.round(p[0] + dx), Math.round(p[1] + dy), 1, 1, "#ffe08a");
}

/* Humo del cigarro, vivo: volutas que nacen en la brasa, suben meciéndose, crecen y se deshacen, una detrás de otra,
   con el reloj del juego (usarTiempoC). Cuando se mueve, el humo se queda atrás (usarVientoC: el viento contrario a su
   velocidad, en píxeles por fotograma). Antes eran tres bolitas fijas: el usuario lo vio tieso (10-dic-2026) */
let tiempoHumo = 0;
let vientoHumo: V = [0, 0];
export function usarTiempoC(t: number): void { tiempoHumo = t; }
export function usarVientoC(v: V): void { vientoHumo = v; }
const VIDA_VOLUTA = 54, VOLUTAS = 4;
export function humoCigarro(g: CanvasRenderingContext2D, p: V, viento: V = [0, 0], _k = 0): void {
  for (let i = 0; i < VOLUTAS; i++) {
    const edad = (tiempoHumo + (i * VIDA_VOLUTA) / VOLUTAS) % VIDA_VOLUTA, k = edad / VIDA_VOLUTA;
    // sube despacio y se frena; se mece a un lado y al otro, y se la lleva el viento
    const sube = 13 * (1 - (1 - k) * (1 - k));
    const mece = Math.sin(edad / 7 + i * 1.7) * (0.6 + k * 1.6);
    const x = p[0] + 0.5 + mece + (viento[0] + vientoHumo[0] * 6) * k * 3;
    const y = p[1] - 1 - sube + (viento[1] + vientoHumo[1] * 6) * k * 2;
    const r = k < 0.2 ? 0 : k < 0.55 ? 1 : 2;
    g.save();
    g.globalAlpha = k < 0.12 ? k / 0.12 * 0.7 : 0.7 * (1 - k) + 0.05;
    disco(g, x, y, r, k < 0.5 ? "#d8d2ca" : "#b8b2ac");
    g.restore();
  }
}

/* ---------- Paletas (cuatro jugadores con Cassius) ---------- */
const BASE = { ...CAS };
const PALETAS_C: Partial<typeof CAS>[] = [
  {},
  // azul: sombrero, poncho y chaparreras azul pizarra
  { sombrero: "#3f6fb0", sombreroS: "#2a4a7c", sombreroL: "#6a95cf", poncho: "#4072b3", ponchoS: "#29487a", ponchoL: "#6c98d2", pantalon: "#3a66a3", pantalonS: "#263f6b", pantalonL: "#5f88c4", cinta: "#1e2a44" },
  // verde oliva
  { sombrero: "#6f8a3a", sombreroS: "#4a5e25", sombreroL: "#94b05a", poncho: "#71903c", ponchoS: "#4b6126", ponchoL: "#97b55e", pantalon: "#68833a", pantalonS: "#465925", pantalonL: "#8aa654", pano: "#b0463a", panoS: "#7a2e26" },
  // morado
  { sombrero: "#7a4aa6", sombreroS: "#523072", sombreroL: "#9d70c6", poncho: "#7c4ca9", ponchoS: "#523174", ponchoL: "#a074c9", pantalon: "#70449a", pantalonS: "#4a2c68", pantalonL: "#9168b8" },
];
export function usarPaletaC(i: number): void { Object.assign(CAS, BASE, PALETAS_C[i % PALETAS_C.length]); }

/* ---------- La banda: el señuelo de «¡Cúbreme!» ----------
   Billy (hombre bestia cabra, punk con bate de clavos), Voss (humana encapuchada con antifaz) o Victor (hombre bestia
   murciélago, traje azul). Cosmético: los tres hacen lo mismo. Se plantan delante con los brazos abiertos.
   pie: los pies; k: aparece (0 a 1) y se va; golpe: encaja el golpe (se echa atrás). */
export type Secuaz = "billy" | "voss" | "victor";
export function secuaz(g: CanvasRenderingContext2D, quien: Secuaz, pie: V, k: number, golpe = false): void {
  if (k <= 0) return;
  const P = (x: number, y: number): V => [pie[0] + x + (golpe ? -2 : 0), pie[1] + y];
  const C2 = "#0a0710";
  const col = quien === "billy"
    ? { cuerpo: "#2b2a33", cuerpoS: "#1b1a21", camisa: "#e8b23a", pierna: "#1e1d24", piernaS: "#121117", bota: "#6b4a2e", piel: "#7a6a5c", pielS: "#5a4c40" }
    : quien === "voss"
      ? { cuerpo: "#5a6e88", cuerpoS: "#3e4e64", camisa: "#2f5a3a", pierna: "#7a4e2e", piernaS: "#553420", bota: "#7a4e2e", piel: "#e8b48a", pielS: "#c48e66" }
      : { cuerpo: "#2c4a8a", cuerpoS: "#1e3466", camisa: "#f2f0ea", pierna: "#1e2238", piernaS: "#12152a", bota: "#151515", piel: "#4f7a5e", pielS: "#3a5c46" };
  g.save();
  g.globalAlpha = Math.min(1, k);
  // piernas abiertas, plantado
  miembro(g, P(-2, -24), P(-6, 0), 3, 2.6, col.pierna, col.piernaS, null, 0, 1);
  miembro(g, P(3, -24), P(8, 0), 3, 2.6, col.pierna, col.piernaS, null, 0, 1);
  poligono(g, [P(-9, -2), P(-3, -2), P(-3, 1), P(-10, 1)], col.bota);
  poligono(g, [P(6, -2), P(12, -2), P(13, 1), P(6, 1)], col.bota);
  // tronco
  poligono(g, [P(-6, -44), P(7, -44), P(6, -22), P(-5, -22)], col.cuerpo);
  poligono(g, [P(-6, -44), P(-2, -44), P(-2, -22), P(-5, -22)], col.cuerpoS);
  poligono(g, [P(-1, -44), P(3, -44), P(2, -30), P(0, -30)], col.camisa);
  // brazos abiertos en cruz, cubriendo a su jefe
  miembro(g, P(-5, -42), P(-14, -46), 2.6, 2.2, col.cuerpo, col.cuerpoS, null, 0, 1);
  miembro(g, P(6, -42), P(15, -46), 2.6, 2.2, col.cuerpo, col.cuerpoS, null, 0, 1);
  disco(g, P(-15, -46)[0], P(-15, -46)[1], 2, col.piel);
  disco(g, P(16, -46)[0], P(16, -46)[1], 2, col.piel);
  // cabeza de cada uno
  const H = P(1, -50);
  if (quien === "billy") {
    disco(g, H[0], H[1], 5, col.piel);
    poligono(g, [P(3, -50), P(9, -48), P(8, -45), P(3, -46)], col.pielS);   // hocico de cabra
    linea(g, ...P(-2, -54), ...P(-8, -60), "#4a3a2c", 2); linea(g, ...P(-8, -60), ...P(-12, -56), "#4a3a2c", 2);   // cuernos curvados
    linea(g, ...P(1, -55), ...P(-4, -62), "#4a3a2c", 2); linea(g, ...P(-4, -62), ...P(-9, -59), "#4a3a2c", 2);
    rect(g, H[0] + 2, H[1] - 2, 2, 1, "#ffd23a");
    linea(g, ...P(-2, -44), ...P(4, -44), "#b8b8c0", 1);   // cadena con candado
    // bate de clavos en la mano de delante
    linea(g, ...P(16, -46), ...P(22, -60), "#8a5a34", 3);
    for (const [x, y] of [[20, -56], [21, -59], [22, -62]] as V[]) rect(g, P(x, y)[0], P(x, y)[1], 2, 1, "#c9ced6");
  } else if (quien === "voss") {
    poligono(g, [P(-6, -46), P(-5, -56), P(1, -59), P(7, -55), P(7, -46)], "#2f5a3a");   // capucha
    disco(g, H[0] + 1, H[1], 4, col.piel);
    poligono(g, [P(-2, -54), P(5, -54), P(5, -50), P(-2, -50)], "#ece9e2");   // flequillo blanco
    poligono(g, [P(-1, -51), P(6, -51), P(6, -49), P(-1, -49)], C2);          // antifaz
    rect(g, H[0] + 3, H[1] - 1, 1, 1, "#7fd6a0");
    poligono(g, [P(-6, -46), P(-11, -20), P(-6, -22)], "#2f5a3a");            // capa
  } else {
    disco(g, H[0], H[1], 5, col.piel);
    poligono(g, [P(-3, -54), P(-7, -66), P(1, -56)], "#d98b9a");               // orejas enormes
    poligono(g, [P(2, -55), P(5, -67), P(6, -54)], "#d98b9a");
    poligono(g, [P(4, -50), P(8, -50), P(8, -46), P(4, -46)], "#e7a0a8");       // hocico de cerdo
    rect(g, H[0] + 1, H[1] - 2, 2, 1, "#ffffff");
    linea(g, ...P(1, -44), ...P(1, -32), "#c0303a", 2);                        // corbata roja
  }
  g.restore();
}
