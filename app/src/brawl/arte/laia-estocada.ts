/* Brawl: la estocada a fondo de Laia (el Fuerte), su animación de referencia (docs/brawl/laia-animacion.md, §2).
   Cada pose es un cuerpo entero descrito por sus puntos, como en Torvrena y Cassius. Coordenadas en píxeles desde los
   pies, mirando a la derecha. D: brazo y pierna cercanos a la cámara; L: lejanos. Su arma es la daga, empuñada al revés
   como un ladrón; el estoque va envainado en la cadera y solo lo saca para la estocada a fondo (24-dic-2026, el usuario:
   «es más un ladrón que un espadachín»). Medidas: cadera a 26 px del suelo, cuello a 46, cabeza a 52; muslo 13,5 y pierna 13; brazo y antebrazo 9.
   Orden de capas: arma y brazo lejanos, abrigo (espalda y faldones), piernas, torso, vaina, borde delantero del abrigo,
   cuello de piel, melena, cabeza, arma y brazo cercanos. */
import { polvo, q, rayas } from "./torvrena-fuerte.ts";
import type { Concepto, V } from "./torvrena-fuerte.ts";
import { lerp } from "./torvrena-fuerte.ts";
import { ik } from "./pixel.ts";
import { abrigoDelante, abrigoLaia, ballestaLaia, brazoLaia, cabezaLaia, cuelloPiel, daga, estoque, melenaLaia, piernaLaia, torsoLaia, vainaLaia } from "./laia-piezas.ts";
import type { CaraLaia, ManoLaia } from "./laia-piezas.ts";

const gr = (x: number) => (x * Math.PI) / 180;

/* ---------- La pose ---------- */

export type ArmaL = "estoque" | "daga" | "daga_reves" | "ballesta" | "ballesta_vacia";
export interface BrazoL { h: V; c: V; m: V; tipo: ManoLaia; ang?: number; arma?: ArmaL; envaina?: number; sobreCara?: boolean }
/* sobreCara: la mano cercana va por delante de la cara aunque esté alzada (se tapa la cara, se limpia la mejilla) */
/* envaina: el estoque entrando en la vaina; la parte de la hoja que queda fuera (1 entera, 0 dentro). La mano y la hoja se
   colocan solas en la boca de la vaina, en su mismo ángulo: así el estoque no desaparece de golpe al envainar. */
export const envainando = (p: PoseL, k: number, nombre = `${p.nombre}: la mete en la vaina`): PoseL =>
  ({ ...p, nombre, efectos: undefined, fondo: undefined, vaina: "vacia", bD: { ...p.bD, envaina: k } });   // ang: hacia dónde apunta su arma (grados; la daga al revés apunta al lado contrario)
export interface PoseL {
  nombre: string; texto: string;
  C: V; W: V; N: V; cab: V; inc: number;                  // inc en grados (+ mira abajo)
  cara: CaraLaia;
  bL: BrazoL; bD: BrazoL;
  pL: [V, V, V, V]; pD: [V, V, V, V];                     // cadera, rodilla, tobillo, punta
  abrigo?: V;                                             // vuelo de los faldones
  melena?: V;                                             // vuelo de la melena
  vaina?: "llena" | "vacia";                              // la vaina del estoque en la cadera (llena: el estoque dentro)
  verdadera?: boolean;
  cabezaAtras?: boolean;
  ondula?: number;                                        // la fase de la onda que baja por la melena (la pone la inercia)                                  // la cabeza mira hacia atrás (el giro, mirar por encima del hombro)                                    // su forma de cambiante: otra cabeza, sin melena, piel marfil
  efectos?: (g: CanvasRenderingContext2D, m: MarcasL) => void;
  fondo?: (g: CanvasRenderingContext2D, m: MarcasL) => void;
}
export type MarcasL = { punta: V; puntaL: V };

const Pq = (p: V): V => q(p[0], p[1]);

/* Vista de 3/4 (25-dic-2026, el usuario: «demasiado agresivamente de perfil»). Las poses tenían los dos hombros casi en
   el mismo punto y las dos caderas también, así que brazos y piernas salían del centro y se leía de perfil puro. Aquí se
   separan según el ancho del torso: el hombro cercano hacia la espalda y el lejano hacia el pecho, y lo mismo, menos, las
   caderas. Se hace al pintar, para todas las poses a la vez; codo y mano siguen al hombro en parte. */
const HOMBRO_3_4 = 5, CADERA_3_4 = 2;
function enTresCuartos(p: PoseL): PoseL {
  const dx = p.W[0] - p.N[0], dy = p.W[1] - p.N[1], l = Math.hypot(dx, dy) || 1;
  const f: V = [dy / l, -dx / l];   // hacia el pecho
  const mueve = (b: BrazoL, k0: number): BrazoL => {
    // con la mano por encima del hombro, el hombro se separa menos (el brazo cercano alzado cruzaba la cara)
    const k = b.m[1] < b.h[1] - 8 ? k0 * 0.3 : k0;
    const s = (v: V, a: number): V => [v[0] + f[0] * k * a, v[1] + f[1] * k * a];
    return { ...b, h: s(b.h, 1), c: s(b.c, 0.6), m: s(b.m, 0.25) };
  };
  const pierna = (q4: [V, V, V, V], k: number): [V, V, V, V] => {
    const s = (v: V, a: number): V => [v[0] + f[0] * k * a, v[1] + f[1] * k * a];
    return [s(q4[0], 1), s(q4[1], 0.5), q4[2], q4[3]];
  };
  return { ...p, bL: mueve(p.bL, HOMBRO_3_4), bD: mueve(p.bD, -HOMBRO_3_4), pD: pierna(p.pD, CADERA_3_4), pL: pierna(p.pL, -CADERA_3_4) };
}

/* La forma verdadera de cambiante (dirección «frío y calculador», 26-dic-2026): su cara es su compostura. Cuando la pierde
   (un golpe fuerte, la derrota) o cuando se pone la cara (la entrada), se ve un instante, como la dibujó el creador de
   Laia: otra cabeza (pelo blanco muy corto, ojos negros grandes, laia-cabezas-mapas.ts), sin melena, y la piel de las
   manos marfil (se cambian los colores exactos de piel de lo ya pintado). */
const VERDADERA: Record<string, string> = {
  "#ead08a": "#f2f1ee", "#c4a25e": "#cdd2dc", "#f8e9b8": "#ffffff", "#9c7e44": "#a9afbd",
  "#f3e0d0": "#f7f2e8", "#d9bba6": "#ddd5c8", "#fff3e8": "#fffdf7",
};
function aVerdadera(g: CanvasRenderingContext2D): void {
  const w = g.canvas.width, h = g.canvas.height, img = g.getImageData(0, 0, w, h), d = img.data;
  const mapa = new Map<number, [number, number, number]>();
  for (const [a, b] of Object.entries(VERDADERA)) mapa.set(parseInt(a.slice(1), 16), [parseInt(b.slice(1, 3), 16), parseInt(b.slice(3, 5), 16), parseInt(b.slice(5, 7), 16)]);
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 200) continue;
    const c = mapa.get((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
    if (c) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; }
  }
  g.putImageData(img, 0, 0);
}
export function pintarPoseL(g: CanvasRenderingContext2D, p0: PoseL, m: MarcasL): void {
  pintarPoseBase(g, p0, m);
  if (p0.verdadera) aVerdadera(g);
}
function pintarPoseBase(g: CanvasRenderingContext2D, p0: PoseL, m: MarcasL): void {
  const p = enTresCuartos(p0);
  const C = Pq(p.C), W = Pq(p.W), N = Pq(p.N), cab = Pq(p.cab), inc = gr(p.inc);
  const arma = (b: BrazoL): V | null => {
    if (b.ang === undefined || !b.arma) return null;
    if (b.arma === "ballesta" || b.arma === "ballesta_vacia") return ballestaLaia(g, Pq(b.m), gr(b.ang), b.arma === "ballesta");
    return b.arma === "estoque" ? estoque(g, Pq(b.m), gr(b.ang)) : daga(g, Pq(b.m), gr(b.ang), b.arma === "daga_reves");
  };
  // el arma y el brazo lejanos, por detrás del cuerpo
  m.puntaL = arma(p.bL) ?? m.puntaL;
  brazoLaia(g, Pq(p.bL.h), Pq(p.bL.c), Pq(p.bL.m), false, p.bL.tipo);
  abrigoLaia(g, N, W, C, p.abrigo ?? [0, 0]);
  // la melena, suelta, cae sobre la espalda del abrigo y por detrás del torso: por encima del torso tapaba el pecho (se
  // leía de perfil) y por detrás del abrigo no se veía (parecía pelo corto)
  // No llega al suelo: en las poses bajas se metía por él, y la punta se aplastaba contra el suelo como una barra. Lo
  // que no cabe hacia abajo se desparrama hacia atrás (tumbado, el pelo extendido por el suelo detrás de la cabeza).
  const vm = p.melena ?? [0, 0];
  // el suelo es el del escenario, salvo colgado del borde: ahí los pies quedan por debajo y la melena cuelga libre
  const suelo = Math.max(0, p.pL[2][1], p.pL[3][1], p.pD[2][1], p.pD[3][1]);
  const espacio = q(0, suelo)[1] - cab[1] - 14 - Math.max(0, vm[1]) * 1.2;
  const largoM = Math.max(4, Math.min(32, espacio));
  const vueloM: [number, number] = espacio < 16 ? [vm[0] - (16 - largoM) * 0.9, Math.min(0, vm[1])] : vm;
  if (!p.verdadera) melenaLaia(g, cab, inc, largoM, vueloM, p.ondula ?? 0);   // en su forma verdadera tiene el pelo corto
  piernaLaia(g, Pq(p.pL[0]), Pq(p.pL[1]), Pq(p.pL[2]), Pq(p.pL[3]), false);
  piernaLaia(g, Pq(p.pD[0]), Pq(p.pD[1]), Pq(p.pD[2]), Pq(p.pD[3]), true);
  torsoLaia(g, N, W, C);
  // la vaina cuelga de la cadera hacia atrás y abajo, según la inclinación del cuerpo (fija, salía como un palo en las
  // poses tumbadas, agachadas o en el aire)
  const bD = p.bD;
  let env: { mano: V; codo: V; va: number; fuera: number } | null = null;
  if (p.vaina) {
    const eje = Math.atan2(C[1] - W[1], C[0] - W[0]), boca = Pq([p.C[0] + 2, p.C[1] - 1]), va = eje + gr(58);
    vainaLaia(g, boca, p.vaina === "llena", va);
    // envainando: la mano en la boca de la vaina, con la hoja que queda fuera alineada con ella
    if (bD.envaina !== undefined && bD.arma === "estoque") {
      const fuera = 24 * bD.envaina, d: V = [Math.cos(va), Math.sin(va)];
      const mano: V = [boca[0] - d[0] * fuera, boca[1] - d[1] * fuera], h = Pq(bD.h);
      const a = ik(h, mano, 9, 9, 1), b = ik(h, mano, 9, 9, -1);
      env = { mano, codo: a[1] > b[1] ? a : b, va, fuera };
    }
  }
  abrigoDelante(g, N, W, C, p.abrigo ?? [0, 0]);
  // la mano cercana alzada por delante de la cabeza: el brazo va por detrás de la cabeza, que si no le tapaba la cara (con
  // la mano por detrás de la nuca, al apartarse el pelo, sigue por encima)
  const alzado = !env && !bD.sobreCara && bD.m[1] < p.cab[1] + 4 && bD.m[0] > p.cab[0];
  if (alzado) {
    m.punta = arma(bD) ?? m.punta;
    brazoLaia(g, Pq(bD.h), Pq(bD.c), Pq(bD.m), true, bD.tipo);
  }
  cuelloPiel(g, N, inc);
  cabezaLaia(g, cab, inc, { ...p.cara, ...(p.verdadera ? { verdadera: true } : {}), ...(p.cabezaAtras ? { atras: true } : {}) });
  if (alzado) return;
  if (env) {
    // casi dentro, solo asoman la empuñadura y la guarda contra la boca de la vaina
    estoque(g, env.mano, env.va, Math.max(2.5, env.fuera));
    brazoLaia(g, Pq(bD.h), env.codo, env.mano, true, "agarre");
    return;
  }
  m.punta = arma(bD) ?? m.punta;
  brazoLaia(g, Pq(bD.h), Pq(bD.c), Pq(bD.m), true, bD.tipo);
}

export function conceptoL(p: PoseL): Concepto {
  const m: MarcasL = { punta: [0, 0], puntaL: [0, 0] };
  return { nombre: p.nombre, texto: p.texto, cuerpo: (g) => pintarPoseL(g, p, m), fondo: p.fondo && ((g) => p.fondo!(g, m)), efectos: p.efectos && ((g) => p.efectos!(g, m)) };
}

/* Mezcla de dos poses: puntos y ángulos se interpolan; lo que no se mezcla (la cara, la mano) lo da la más cercana */
const mv = (a: V, b: V, k: number): V => lerp(a, b, k);
const mn = (a: number, b: number, k: number) => a + (b - a) * k;
/* El ángulo por el lado corto (el arma no da la vuelta entera para ir de -170 a 170) */
const ma360 = (a: number, b: number, k: number) => a + ((((b - a) % 360) + 540) % 360 - 180) * k;
/* El brazo pasa de una pose a otra en arco alrededor del hombro, como un golpe de verdad, en vez de atajar en línea recta
   (27-dic-2026, el usuario: «que no haya tanto salto entre fotogramas, que se lean bien los ataques»): el codo y la mano
   giran alrededor del hombro y su distancia a él se mezcla aparte */
function enArco(ha: V, pa: V, hb: V, pb: V, h: V, k: number): V {
  const ra = [pa[0] - ha[0], pa[1] - ha[1]], rb = [pb[0] - hb[0], pb[1] - hb[1]];
  const aa = (Math.atan2(ra[1], ra[0]) * 180) / Math.PI, ab = (Math.atan2(rb[1], rb[0]) * 180) / Math.PI;
  const an = (ma360(aa, ab, k) * Math.PI) / 180, r = mn(Math.hypot(ra[0], ra[1]), Math.hypot(rb[0], rb[1]), k);
  return [h[0] + Math.cos(an) * r, h[1] + Math.sin(an) * r];
}
const mb = (a: BrazoL, b: BrazoL, k: number): BrazoL => {
  const h = mv(a.h, b.h, k);
  return {
    h, c: enArco(a.h, a.c, b.h, b.c, h, k), m: enArco(a.h, a.m, b.h, b.m, h, k),
    tipo: k < 0.5 ? a.tipo : b.tipo, arma: (k < 0.5 ? a : b).arma, sobreCara: (k < 0.5 ? a : b).sobreCara,
    ang: a.ang !== undefined && b.ang !== undefined ? ma360(a.ang, b.ang, k) : (k < 0.5 ? a : b).ang,
  };
};
const mp = (a: [V, V, V, V], b: [V, V, V, V], k: number): [V, V, V, V] => [mv(a[0], b[0], k), mv(a[1], b[1], k), mv(a[2], b[2], k), mv(a[3], b[3], k)];
export function mezclaL(a: PoseL, b: PoseL, k: number, nombre = `${a.nombre} → ${b.nombre}`): PoseL {
  const c = k < 0.5 ? a : b;
  return {
    ...c, nombre, efectos: undefined, fondo: undefined,
    C: mv(a.C, b.C, k), W: mv(a.W, b.W, k), N: mv(a.N, b.N, k), cab: mv(a.cab, b.cab, k), inc: mn(a.inc, b.inc, k),
    bL: mb(a.bL, b.bL, k), bD: mb(a.bD, b.bD, k), pL: mp(a.pL, b.pL, k), pD: mp(a.pD, b.pD, k),
    abrigo: mv(a.abrigo ?? [0, 0], b.abrigo ?? [0, 0], k), melena: mv(a.melena ?? [0, 0], b.melena ?? [0, 0], k),
  };
}

/* Una pierna con la rodilla resuelta (cinemática inversa), doblada hacia delante (adelante 1) o hacia atrás (-1) */
export function pz(cad: V, tob: V, punta: V, _adelante = 1): [V, V, V, V] {
  const a = ik(cad, tob, 13.5, 13, 1), b = ik(cad, tob, 13.5, 13, -1);
  // La rodilla se dobla siempre hacia delante, como la de una persona: el muslo va hacia delante y la espinilla hacia
  // atrás. Mirando a la derecha, la rodilla queda en el lado de delante de la línea cadera-tobillo (producto cruzado
  // negativo, con la y hacia abajo). La regla de antes («hacia donde apuntan los dedos», 25-dic-2026) la doblaba hacia
  // atrás cuando el pie se estira de puntillas hacia atrás: la pierna de atrás al correr, la rodilla apoyada en el suelo
  // (26-dic-2026, el usuario: «mira cómo se doblan las rodillas»).
  const lx = tob[0] - cad[0], ly = tob[1] - cad[1];
  const lado = (v: V) => lx * (v[1] - cad[1]) - ly * (v[0] - cad[0]);
  const rod = lado(a) < lado(b) ? a : b;
  void punta;
  return [cad, [Math.round(rod[0] * 2) / 2, Math.round(rod[1] * 2) / 2], tob, punta];
}

/* ---------- Las cuatro poses clave ---------- */

/* 1. Recoge: compacta. Agazapado y de perfil, el peso en la pierna de atrás: echa mano a la empuñadura del estoque, en
   la cadera, y tiene la daga delante, empuñada al revés, de guardia. Lo mira de reojo bajo el flequillo. */
export const RECOGE: PoseL = {
  nombre: "1. Recoge",
  texto: "Agazapado, el peso en la pierna de atrás: echa mano a la empuñadura del estoque en la cadera y guarda con la daga delante, empuñada al revés. Silueta compacta, el muelle cargado.",
  C: [-4, -23], W: [-3, -32], N: [-1, -43], cab: [1, -49], inc: 8,
  cara: { ojo: "entorna" },
  bD: { h: [0, -41], c: [-2, -33], m: [1, -25], tipo: "agarre" },
  // la daga al revés, con la hoja hacia abajo por delante del pecho (a lo largo del antebrazo la tapaba el cuerpo)
  bL: { h: [-2, -42], c: [5, -38], m: [11, -41], tipo: "agarre", ang: -90, arma: "daga_reves" },
  pD: pz([-3, -23], [9, -1], [15, 0]), pL: pz([-5, -23], [-13, -1], [-8, 0], -1),
  vaina: "llena", abrigo: [0, 1], melena: [1, 0],
};

/* 2. Impulso: diagonal hacia delante. La pierna de atrás lo dispara y, al salir, desenvaina: el estoque sale de la
   cadera hacia delante; la daga se va atrás con el brazo libre. */
export const IMPULSO: PoseL = {
  nombre: "2. Impulso",
  texto: "La pierna de atrás lo dispara y desenvaina al salir: el estoque sale de la cadera hacia delante y la daga se va atrás con el brazo libre. Silueta en diagonal.",
  C: [2, -25], W: [5, -33], N: [9, -43], cab: [12, -49], inc: 12,
  cara: { ojo: "abierto" },
  bD: { h: [10, -41], c: [15, -35], m: [21, -35], tipo: "agarre", ang: -6, arma: "estoque" },
  bL: { h: [6, -42], c: [0, -45], m: [-7, -47], tipo: "agarre", ang: -90, arma: "daga_reves" },
  pD: pz([3, -25], [14, -12], [19, -11]), pL: pz([1, -25], [-14, -2], [-10, 0], -1),
  vaina: "vacia", abrigo: [-6, -3], melena: [-12, -9],
  efectos: (g) => polvo(g, q(-12, 0), -1, 3),
};

/* 3. A fondo: larga y baja. La pierna de delante doblada sobre el pie, la de atrás estirada del todo; el tronco se vuelca
   detrás de la punta y el brazo del estoque queda en línea con ella. El brazo libre, con la daga, estirado atrás y
   arriba de contrapeso. Los faldones y la melena se van atrás. */
export const A_FONDO: PoseL = {
  nombre: "3. A fondo",
  texto: "A fondo: la pierna de delante doblada sobre el pie y la de atrás estirada; el tronco y el brazo en línea con la punta del estoque, el brazo de la daga estirado atrás de contrapeso. Silueta larga y baja, del pie de atrás a la punta.",
  C: [1, -19], W: [5, -27], N: [10, -37], cab: [13, -43], inc: 10,
  cara: { ojo: "abierto", boca: "dientes" },
  bD: { h: [12, -36], c: [21, -37], m: [30, -38], tipo: "agarre", ang: -2, arma: "estoque" },
  bL: { h: [8, -37], c: [0, -41], m: [-7, -46], tipo: "agarre", ang: -90, arma: "daga_reves" },
  pD: pz([3, -19], [20, -1], [26, 0]), pL: pz([-1, -19], [-22, -1], [-18, 0], -1),
  vaina: "vacia", abrigo: [-9, -5], melena: [-19, -15],
  efectos: (g, m) => {
    // la estela de la estocada, por encima y por debajo de la hoja (sin taparla ni tapar la mano), y un destello
    const p = m.punta;
    rayas(g, [[[p[0] - 18, p[1] - 3], [p[0] - 4, p[1] - 3]], [[p[0] - 16, p[1] + 3], [p[0] - 5, p[1] + 3]]]);
    g.fillStyle = "#fff6e0"; g.fillRect(Math.round(p[0]), Math.round(p[1]) - 2, 1, 5); g.fillRect(Math.round(p[0]) - 2, Math.round(p[1]), 5, 1);
  },
  fondo: (g) => polvo(g, q(-20, 0), -1, 4),
};

/* 4. Vuelve: erguida. Recoge la pierna de delante y sacude el estoque hacia abajo antes de envainarlo; la daga ya vuelve
   a estar delante, de guardia. Los faldones y la melena se le vienen hacia delante por la inercia. */
export const VUELVE: PoseL = {
  nombre: "4. Vuelve",
  texto: "Recoge la pierna de delante y sacude el estoque hacia abajo antes de envainarlo; la daga vuelve a estar delante, de guardia. Los faldones y la melena se le vienen hacia delante. Silueta erguida.",
  C: [-1, -26], W: [0, -35], N: [1, -46], cab: [3, -52], inc: 2,
  cara: { ojo: "entorna" },
  bD: { h: [2, -44], c: [7, -38], m: [10, -34], tipo: "agarre", ang: 32, arma: "estoque" },
  bL: { h: [-1, -44], c: [5, -40], m: [11, -43], tipo: "agarre", ang: -90, arma: "daga_reves" },
  pD: pz([0, -26], [8, -1], [13, 0]), pL: pz([-2, -26], [-9, -1], [-4, 0], -1),
  vaina: "vacia", abrigo: [3, 1], melena: [4, 1],
  // la sacudida: dos rayitas cortas junto a la punta, en el sentido del golpe
  efectos: (g, m) => rayas(g, [[[m.punta[0] - 1, m.punta[1] - 7], [m.punta[0] + 2, m.punta[1] - 3]], [[m.punta[0] + 3, m.punta[1] - 8], [m.punta[0] + 5, m.punta[1] - 5]]]),
};

export const CLAVES_LAIA: PoseL[] = [RECOGE, IMPULSO, A_FONDO, VUELVE];
export const CONCEPTOS_LAIA: Concepto[] = CLAVES_LAIA.map(conceptoL);
