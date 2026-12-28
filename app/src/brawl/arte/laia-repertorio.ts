/* Brawl: el repertorio de Laia (docs/brawl/laia-animacion.md). Cada dibujo es una pose de cuerpo entero (PoseL,
   arte/laia-estocada.ts) con la dirección «frío y calculador» (docs/brawl/laia-direccion.md, 26-dic-2026): erguido y
   estrecho, la cabeza quieta, la daga escondida al revés junto al muslo, la mano libre a la espalda, golpes secos que
   salen de la quietud, y la forma verdadera de cambiante cuando pierde la compostura. El estoque va envainado en la cadera, que solo saca para la estocada a fondo, el antiaéreo, la Estocada al cielo y
   el remate de la definitiva. La mano cercana queda libre: la ballesta de mano, los agarres, robar.
   Coordenadas en píxeles desde los pies, mirando a la derecha. D: brazo y pierna cercanos; L: lejanos (la daga).
   Medidas: cadera a 25 px del suelo, cuello a 45, cabeza a 51; muslo 13,5 y pierna 13; brazo y antebrazo 9. */
import type { Golpe, IdGolpe, Luchador } from "../sim/tipos.ts";
import { GOLPES_LENTOS, RITMO_LENTO } from "../datos/ritmo.ts";
import { ik } from "./pixel.ts";
import { arco, polvo, q, rayas } from "./torvrena-fuerte.ts";
import type { Concepto, V } from "./torvrena-fuerte.ts";
import { A_FONDO, IMPULSO, RECOGE, VUELVE, envainando, mezclaL, pintarPoseL, pz } from "./laia-estocada.ts";
import type { BrazoL, MarcasL, PoseL } from "./laia-estocada.ts";
import type { ManoLaia } from "./laia-piezas.ts";

export interface FotogramaL { pose: PoseL; fase: string; efectos?: (g: CanvasRenderingContext2D, m: MarcasL) => void }
export interface DibujoL { f: FotogramaL; giro?: number; espejo?: boolean; rueda?: { ang: number; c: V } }
/* rueda: gira su propio dibujo ang radianes alrededor de c (en coordenadas de la pose), en vez del giro del sprite entero
   del juego, que gira alrededor de media altura (30 px) y dejaba la cabeza clavada en el centro (28-dic-2026) */
const F = (pose: PoseL, efectos = pose.efectos, giro?: number, espejo = false): DibujoL => ({ f: { pose, fase: pose.nombre, efectos }, giro, espejo });

export function conceptoDeFotogramaL(f: FotogramaL): Concepto {
  const m: MarcasL = { punta: [0, 0], puntaL: [0, 0] };
  return {
    nombre: f.pose.nombre, texto: f.fase, cuerpo: (g) => pintarPoseL(g, f.pose, m),
    fondo: f.pose.fondo && ((g) => f.pose.fondo!(g, m)), efectos: f.efectos && ((g) => f.efectos!(g, m)),
  };
}

/* ---------- Herramientas ---------- */
type Pierna = [V, V, V, V];
/* Un brazo con el codo resuelto (cinemática inversa), hacia abajo salvo que se pida arriba */
function codo(h: V, m: V, arriba = false): V {
  const a = ik(h, m, 9, 9, 1), b = ik(h, m, 9, 9, -1);
  const c = (a[1] > b[1]) !== arriba ? a : b;
  return [Math.round(c[0] * 2) / 2, Math.round(c[1] * 2) / 2];
}
const Bz = (h: V, m: V, tipo: ManoLaia = "abierta", extra: Partial<BrazoL> = {}, arriba = false): BrazoL => ({ h, c: codo(h, m, arriba), m, tipo, ...extra });
/* La daga, en la mano lejana: al revés (de ladrón) o derecha (para las puñaladas) */
const Dg = (h: V, m: V, ang: number, reves = true, arriba = false): BrazoL => Bz(h, m, "agarre", { ang, arma: reves ? "daga_reves" : "daga" }, arriba);
const Es = (h: V, m: V, ang: number, arriba = false): BrazoL => Bz(h, m, "agarre", { ang, arma: "estoque" }, arriba);
/* Dirección «frío y calculador» (docs/brawl/laia-direccion.md): la daga escondida, al revés, con la hoja tendida a lo
   largo del antebrazo hacia el codo, para que no se vea hasta que corta; y la mano libre a la espalda */
function Escondida(h: V, m: V, arriba = false): BrazoL {
  const c = codo(h, m, arriba);
  return { h, c, m, tipo: "agarre", arma: "daga_reves", ang: (Math.atan2(c[1] - m[1], c[0] - m[0]) * 180) / Math.PI - 180 };
}
const ALaEspalda = (h: V): BrazoL => ({ h, c: [h[0] - 7, h[1] + 6], m: [h[0] - 8, h[1] + 13], tipo: "puno" });
/* Su forma verdadera de cambiante, cuando pierde la compostura */
const sinCara = (p: PoseL): PoseL => ({ ...p, verdadera: true });
const con = (p: PoseL, c: Partial<PoseL>): PoseL => ({ ...p, efectos: undefined, fondo: undefined, ...c });
/* Una pose a partir de la guardia: nombre, texto y lo que cambia */
const P = (nombre: string, texto: string, c: Partial<PoseL>): PoseL => ({ ...GUARDIA, efectos: undefined, fondo: undefined, nombre, texto, ...c });
/* El tronco de arriba (cuello, cabeza y brazos) se desplaza; la cintura, la mitad; la cadera y las piernas, nada */
function tronco(p: PoseL, dx: number, dy: number): PoseL {
  if (!dx && !dy) return p;
  const m = (v: V): V => [v[0] + dx, v[1] + dy];
  return { ...p, W: [p.W[0] + Math.round(dx / 2), p.W[1] + Math.round(dy / 2)], N: m(p.N), cab: m(p.cab), bL: { ...p.bL, h: m(p.bL.h), c: m(p.bL.c), m: m(p.bL.m) }, bD: { ...p.bD, h: m(p.bD.h), c: m(p.bD.c), m: m(p.bD.m) } };
}
/* Todo el cuerpo se desplaza */
function mover(p: PoseL, dx: number, dy: number): PoseL {
  if (!dx && !dy) return p;
  const m = (v: V): V => [v[0] + dx, v[1] + dy];
  const mp = (x: Pierna): Pierna => [m(x[0]), m(x[1]), m(x[2]), m(x[3])];
  return { ...p, C: m(p.C), W: m(p.W), N: m(p.N), cab: m(p.cab), bL: { ...p.bL, h: m(p.bL.h), c: m(p.bL.c), m: m(p.bL.m) }, bD: { ...p.bD, h: m(p.bD.h), c: m(p.bD.c), m: m(p.bD.m) }, pL: mp(p.pL), pD: mp(p.pD) };
}
const respiro = (t: number, periodo: number, amp = 1) => Math.round((0.5 - 0.5 * Math.cos(((t % periodo) / periodo) * Math.PI * 2)) * amp);
/* Poses sostenidas en ciclo, con un dibujo de paso entre cada dos */
function ciclo(claves: [number, PoseL][], periodo: number, t: number): PoseL {
  const x = ((t % periodo) + periodo) % periodo;
  let i = 0;
  for (let k = 0; k < claves.length; k++) if (x >= claves[k][0]) i = k;
  const A = claves[i][1], fin = i + 1 < claves.length ? claves[i + 1][0] : periodo, B = claves[(i + 1) % claves.length][1];
  return x === fin - 1 && A !== B ? mezclaL(A, B, 0.5) : A;
}
type Clave = [number, PoseL];
/* Entre dos claves el cuerpo no se queda quieto para luego saltar: el camino se reparte por todo el hueco, con una curva
   que empieza y acaba despacio en los huecos largos (28-dic-2026, comparado con Darian: sus golpes y aéreos pasaban la
   mitad de los fotogramas congelados y luego saltaban). Lo suyo se conserva: después de un golpe (una pose con efectos:
   la estela, las rayas) la pose para en seco y aguanta el primer tercio del hueco, con su estela, y luego recupera sin
   saltos */
const suaveK = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const PARA_EN_SECO = 0.35;
function enSecuencia(claves: Clave[], t: number): PoseL {
  let i = 0;
  for (let k = 0; k < claves.length; k++) if (t >= claves[k][0]) i = k;
  const [a, A] = claves[i];
  if (i + 1 < claves.length) {
    if (claves[i + 1][1] === A) return A;
    const [b, B] = claves[i + 1], u = (t - a) / (b - a);
    if (A.efectos) {
      if (u < PARA_EN_SECO) return A;
      const v = (u - PARA_EN_SECO) / (1 - PARA_EN_SECO), p = mezclaL(A, B, suaveK(v));
      return v < 0.25 ? { ...p, efectos: A.efectos } : p;
    }
    const w = Math.max(0, Math.min(1, (b - a - 4) / 8)), k = u + (suaveK(u) - u) * w;
    if (k <= 0.01) return A;
    return mezclaL(A, B, k);
  }
  return A;
}
/* Estela en arco (centro c en coordenadas de pose) y rayas rectas, para que los golpes se lean */
/* (las de la daga, finas: 2 px; gruesas parecían hojas de guadaña) */
const estela = (cx: number, cy: number, r0: number, _r1: number, a0: number, a1: number) => (g: CanvasRenderingContext2D) => arco(g, q(cx, cy), r0, r0 + 2, a0, a1);
const rayasDe = (x0: number, y0: number, x1: number, y1: number) => (g: CanvasRenderingContext2D) => {
  const n = [-(y1 - y0), x1 - x0], l = Math.hypot(n[0], n[1]) || 1, o = (k: number): V => [(n[0] / l) * k, (n[1] / l) * k];
  rayas(g, [[q(x0 + o(-3)[0], y0 + o(-3)[1]), q(x1 + o(-3)[0], y1 + o(-3)[1])], [q(x0 + o(3)[0], y0 + o(3)[1]), q(x1 + o(3)[0], y1 + o(3)[1])]]);
};

/* ---------- Guardia y reposo ---------- */

/* La guardia: erguido y estrecho, el peso en la pierna de atrás; la mano libre a la espalda y la daga escondida junto al
   muslo, la hoja a lo largo del antebrazo. Mira al rival por debajo del flequillo, sin mover la cabeza. */
export const GUARDIA: PoseL = {
  nombre: "Guardia",
  texto: "Erguido y estrecho, la mano libre a la espalda y la daga escondida junto al muslo. Solo mira.",
  C: [-1, -25], W: [-1, -34], N: [0, -45], cab: [1, -51], inc: 4,
  cara: { ojo: "entorna" },
  bD: ALaEspalda([1, -43]), bL: Escondida([-1, -43], [4, -27]),
  pD: pz([0, -25], [5, -1], [10, 0]), pL: pz([-2, -25], [-5, -1], [-1, 0], -1),
  vaina: "llena", abrigo: [0, 0], melena: [0, 0],
};
const GUARDIA_B = P("Guardia: cambia el peso", "Pasa el peso a la otra pierna, despacio, sin dejar de mirar.", {
  C: [-2, -25], W: [-2, -34], N: [-1, -45], cab: [0, -51],
  bD: ALaEspalda([0, -43]), bL: Escondida([-2, -43], [3, -27]),
  pD: pz([-1, -25], [5, -1], [10, 0]), pL: pz([-3, -25], [-5, -1], [-1, 0], -1),
});
const FILO = P("Comprueba el filo", "Sube la daga a la altura de los ojos y pasa el pulgar por el filo, mirando al rival por encima de la hoja.", {
  bL: Bz([-1, -43], [7, -46], "agarre", { arma: "daga", ang: -78 }), cara: { ojo: "abierto" },
});
/* Un gesto que entra y sale suave (en cuartos): 0 fuera, 1 del todo */
function gesto(x: number, ini: number, fin: number, entra: number, sale: number): number {
  if (x < ini || x >= fin) return 0;
  const k = x < ini + entra ? (x - ini + 1) / entra : x >= fin - sale ? (fin - x) / sale : 1;
  return Math.round(Math.min(1, k) * 4) / 4;
}
/* El reposo (28-dic-2026, comparado con Darian: pasaba el 86 % del tiempo congelado). Sigue frío y quieto, pero vivo:
   respira hondo y despacio (los hombros y el pecho, la cabeza apenas), parpadea cada tanto, el pelo y el bajo del abrigo
   se mecen solos, y los dos gestos (comprobar el filo, cambiar el peso) entran y salen suaves en vez de saltar */
function reposo(t: number): PoseL {
  const x = t % 360;
  let p = GUARDIA;
  const peso = gesto(x, 236, 340, 16, 20);
  if (peso) p = mezclaL(p, GUARDIA_B, peso);
  const filo = gesto(x, 120, 206, 10, 12);
  if (filo) {
    p = mezclaL(p, FILO, filo);
    // el pulgar recorre el filo: la hoja se inclina apenas
    if (filo === 1) p = { ...p, bL: { ...p.bL, ang: -78 + (((x - 130) >> 3) % 2) * 4 } };
  }
  // el pelo y el abrigo se mecen solos, despacio y a destiempo
  const mel = p.melena ?? [0, 0], abr = p.abrigo ?? [0, 0];
  p = { ...p, melena: [mel[0] + Math.round(Math.sin(t / 29) * 1.6), mel[1] + Math.round(Math.sin(t / 41 + 2) * 0.8)], abrigo: [abr[0] + Math.round(Math.sin(t / 43 + 1) * 1.6), abr[1]] };
  // su tic de ladrón: sin mirarla, hace girar unos grados la daga escondida entre los dedos, muy despacio (no en el filo,
  // que ya la tiene en alto)
  if (!filo) p = { ...p, bL: { ...p.bL, ang: (p.bL.ang ?? 0) + Math.round(Math.sin(t / 15) * 9), m: [p.bL.m[0], p.bL.m[1] + Math.round(Math.sin(t / 31))] } };
  // parpadea cada tanto (no en el gesto del filo, que mira con los ojos abiertos)
  if (!filo && t % 173 < 4) p = { ...p, cara: { ...p.cara, ojo: "cerrado" } };
  // respira: los hombros y el pecho suben dos píxeles; la cabeza, uno
  const r = respiro(t, 150, 2);
  p = tronco(p, 0, -r);
  if (r === 2) p = { ...p, cab: [p.cab[0], p.cab[1] + 1] };
  return p;
}

/* ---------- Desplazamiento ----------
   Ciclos atados a la distancia (arte/laia-arte.ts): lo que avanza el cuerpo en un ciclo es lo que el pie apoyado recorre
   hacia atrás, así no patina. Anda erguido y medido, sin bote, con la mano a la espalda; corre bajo y deslizándose, la
   cabeza firme, la daga atrás pegada al brazo y la melena y el abrigo estirados detrás. */
/* Andar (27-dic-2026, el usuario: «la animación de caminar es demasiado rápida para la velocidad»): anda a 1,8 px por
   tick, el más rápido del elenco, y con 24 px de zancada daba unos 5 pasos por segundo. Ahora la zancada es todo lo larga
   que da la pierna (30 px, con la cadera 2 px más baja al andar) y el apoyo dura la mitad del ciclo: 60 px por ciclo,
   unos 3,6 pasos por segundo */
const ZANCADA_ANDAR = 30, ZANCADA_CORRER = 30, APOYO_ANDAR = 0.5, APOYO_CORRER = 0.4;
export const CICLO_ANDAR = Math.round(ZANCADA_ANDAR / APOYO_ANDAR), CICLO_CORRER = Math.round(ZANCADA_CORRER / APOYO_CORRER);
function pie(fase: number, zancada: number, alza: number, apoyo: number): V {
  const f = ((fase % 1) + 1) % 1;
  if (f < apoyo) return [zancada / 2 - (f / apoyo) * zancada, -1];
  const k = (f - apoyo) / (1 - apoyo);
  return [-zancada / 2 + k * zancada, -1 - Math.sin(k * Math.PI) * alza];
}
/* Andar (28-dic-2026, comparado con Darian: el cuerpo no se movía nada por encima de las piernas). Sigue medido y con la
   cabeza firme, pero con peso: se hunde dos píxeles en cada apoyo (la cabeza, uno), el tronco se adelanta al empujar, el
   brazo de la daga va y viene al revés que la pierna de delante, la mano de la espalda sube y baja con el paso, y el
   abrigo y la melena le siguen con retraso */
export function andar(fase: number): PoseL {
  const f = ((fase % 1) + 1) % 1, s = Math.sin(f * Math.PI * 2);
  const tD = pie(f, ZANCADA_ANDAR, 3, APOYO_ANDAR), tL = pie(f + 0.5, ZANCADA_ANDAR, 3, APOYO_ANDAR);
  const hunde = Math.round((0.5 + 0.5 * Math.cos(f * Math.PI * 4)) * 2);        // 2 en los apoyos, 0 al pasar el pie
  const empuja = Math.round(Math.sin(f * Math.PI * 4 + 0.6));                   // el tronco se adelanta al empujar
  // (28-dic-2026, el usuario: «parece que solo mueve las piernas y tiene la espalda tiesa»): los brazos se balancean al
  // revés que su pierna, los hombros van al revés que la cadera (la cadera sigue a la pierna que apoya) y el tronco va algo
  // echado hacia delante
  const cadera = Math.round(Math.sin(f * Math.PI * 2) * 1.2), hombros = -cadera;
  const C: V = [cadera, -22 + hunde];
  const y = hunde, yc = Math.round(hunde / 2);
  const bD0: V = [2 + empuja + hombros, -40 + y], bL0: V = [empuja + hombros, -40 + y];
  // el brazo cercano va al revés que la pierna cercana (pD, que está delante cuando s > 0) y el lejano, al revés que la suya
  const brazoD: V = [bD0[0] - Math.round(s * 6), -27 + y + Math.round(Math.abs(s) * 2)];
  const brazoL: V = [bL0[0] + 3 + Math.round(s * 5), -26 + y + Math.round(Math.abs(s) * 2)];
  return P("Andar", "Paso largo y medido, con el tronco algo echado adelante: los brazos se balancean al revés que las piernas (la daga, escondida contra el brazo), los hombros contrarrestan a la cadera y se hunde un poco en cada apoyo.", {
    C, W: [1 + empuja, -31 + y], N: [2 + empuja + hombros, -42 + y], cab: [3 + empuja + hombros, -48 + yc], inc: 4,
    bD: Bz(bD0, brazoD, "abierta"), bL: Escondida(bL0, brazoL),
    pD: pz(C, tD, [tD[0] + 5, tD[1] + 1]), pL: pz(C, tL, [tL[0] + 5, tL[1] + 1]),
    abrigo: [-1 - Math.round(Math.sin(f * Math.PI * 2 - 0.9) * 1.5), 0], melena: [-1 + Math.round(Math.sin(f * Math.PI * 4 - 1.3)), 0],
  });
}
/* Correr: bajo y deslizándose, con la cabeza firme, pero con su bote (dos píxeles), el puño que va y viene, la daga que
   se mece atrás y la melena y el abrigo ondeando */
export function correr(fase: number): PoseL {
  const f = ((fase % 1) + 1) % 1, vuelo = Math.round((0.5 - 0.5 * Math.cos(f * Math.PI * 4)) * 2), y = -22 - vuelo;
  const tD = pie(f, ZANCADA_CORRER, 8, APOYO_CORRER), tL = pie(f + 0.5, ZANCADA_CORRER, 9, APOYO_CORRER);
  const C: V = [2, y], c = Math.cos(f * Math.PI * 2), o = Math.sin(f * Math.PI * 4);
  const pl = (t: V): V => [t[0] + 3, t[1]];
  return P("Correr", "Bajo y deslizándose, la cabeza firme y al frente: el puño va y viene, la daga se mece atrás pegada al brazo, la melena y el abrigo ondean.", {
    C, W: [6, y - 8], N: [10, y - 18], cab: [13, y - 24 + Math.round(vuelo / 2)], inc: -4, cara: { ojo: "entorna" },
    bD: Bz([10, y - 17], [16 + Math.round(c * 3), y - 12 - Math.round(Math.abs(c) * 2)], "puno"), bL: Escondida([9, y - 17], [-2 - Math.round(c * 2), y - 7]),
    pD: pz(C, pl(tD), [pl(tD)[0] + 5, tD[1] + 1]), pL: pz(C, pl(tL), [pl(tL)[0] + 5, tL[1] + 1]),
    abrigo: [-8 - Math.round(o * 2), -3 - vuelo + Math.round(Math.cos(f * Math.PI * 4 + 1))], melena: [-14 - Math.round(o * 1.5), -4 + Math.round(Math.cos(f * Math.PI * 4))],
  });
}
const ARRANCA = P("Arranca", "El primer empujón: baja el cuerpo de golpe, la pierna de atrás estirada; la cabeza no se mueve.", {
  C: [1, -22], W: [5, -30], N: [9, -40], cab: [12, -46], inc: 0,
  bD: Bz([9, -39], [14, -34], "puno"), bL: Escondida([7, -39], [0, -29]),
  pD: pz([2, -22], [10, -2], [15, -1]), pL: pz([0, -22], [-13, -2], [-9, 0], -1), abrigo: [-6, -2], melena: [-10, -3],
});
const DERRAPE = P("Derrape", "Frena en seco: echado atrás, el talón de delante clavado y resbalando, la mano libre abierta para equilibrarse.", {
  C: [-3, -22], W: [-5, -31], N: [-6, -42], cab: [-4, -48], inc: -6, cara: { ojo: "abierto" },
  bD: Bz([-4, -40], [5, -42]), bL: Dg([-7, -40], [-12, -35], -90),
  pD: pz([-2, -22], [11, -1], [16, -2]), pL: pz([-4, -22], [-9, -1], [-4, 0], -1), abrigo: [6, -1], melena: [8, 0],
  efectos: (g) => polvo(g, q(14, 0), 1, 3),
});
const PIVOTE = P("Pivote", "Gira sobre la punta del pie: la cabeza ya mira al otro lado y el cuerpo la sigue; la melena y el abrigo acaban la vuelta detrás.", {
  C: [0, -25], W: [0, -34], N: [0, -45], cab: [0, -51], inc: 0, cara: { ojo: "abierto" },
  bD: Bz([2, -43], [6, -33]), bL: Dg([-2, -43], [-6, -34], -90),
  pD: pz([1, -25], [4, -1], [8, 0]), pL: pz([-1, -25], [-4, -1], [0, 0], -1), abrigo: [-4, 0], melena: [-6, 1],
});
/* El giro: primero vuelve la cabeza (frena mirando ya hacia atrás), después pivota de frente y el cuerpo llega al otro
   lado con la melena y el abrigo todavía dando la vuelta por delante */
const GIRO_MIRA = P("Giro: vuelve la cabeza", "Frena y vuelve la cabeza hacia atrás antes que el cuerpo.", {
  C: [-2, -24], W: [-3, -33], N: [-3, -44], cab: [-2, -50], inc: 0, cabezaAtras: true, cara: { ojo: "abierto" },
  bD: ALaEspalda([-2, -42]), bL: Escondida([-4, -42], [1, -27]),
  pD: pz([-1, -24], [8, -1], [13, -1]), pL: pz([-3, -24], [-7, -1], [-3, 0], -1), abrigo: [3, 0], melena: [4, 0],
});
const GIRO_LLEGA = P("Giro: llega", "El cuerpo llega al otro lado; la melena y el abrigo todavía terminan la vuelta por delante.", {
  bD: ALaEspalda([1, -43]), abrigo: [4, 0], melena: [6, -1],
});
const ASIENTA = P("Asienta", "Asienta el peso tras frenar y vuelve a la guardia.", { C: [-2, -24], W: [-1, -33], N: [0, -44], cab: [2, -50] });

/* ---------- Agacharse, saltar y caer ---------- */
const AGACHADO = P("Agachado", "Agachado muy bajo, la mano libre en la rodilla y la daga escondida contra el brazo.", {
  C: [-2, -14], W: [0, -22], N: [2, -32], cab: [4, -38], inc: 10,
  bD: Bz([3, -30], [8, -18]), bL: Escondida([1, -30], [6, -18]),
  pD: pz([-1, -14], [8, -1], [13, 0]), pL: pz([-3, -14], [-9, -1], [-4, 0], -1), abrigo: [0, -2], melena: [0, 2],
});
const IMPULSO_S = P("Impulso", "Se agacha para coger impulso.", {
  C: [-2, -18], W: [-1, -26], N: [1, -37], cab: [3, -43], inc: 10,
  bD: Bz([2, -35], [-2, -24]), bL: Dg([0, -35], [6, -28], -90),
  pD: pz([-1, -18], [8, -1], [13, 0]), pL: pz([-3, -18], [-9, -1], [-4, 0], -1), melena: [0, 2],
});
const SUBE = P("Sube", "Sube estirado, los pies juntos abajo; la melena y el abrigo cuelgan por debajo.", {
  C: [0, -29], W: [1, -38], N: [2, -49], cab: [4, -55], inc: -4, cara: { ojo: "abierto" },
  bD: Bz([3, -47], [-5, -59], "abierta", { c: [-6, -51] }), bL: Dg([1, -47], [9, -44], -90),
  pD: pz([1, -29], [3, -15], [5, -4]), pL: pz([-1, -29], [-1, -15], [1, -3], -1), abrigo: [0, 5], melena: [0, 6],
});
const CUMBRE = P("Cumbre", "Arriba del todo: recogido, las rodillas al pecho y la daga escondida contra el brazo.", {
  C: [-1, -27], W: [0, -36], N: [1, -47], cab: [3, -53],
  bD: Bz([2, -45], [8, -40]), bL: Escondida([0, -45], [6, -37]),
  pD: pz([0, -27], [8, -14], [12, -12]), pL: pz([-2, -27], [-4, -14], [0, -10], -1), abrigo: [-1, -2], melena: [-1, -2],
});
const CAE = P("Cae", "Cae con las piernas estiradas buscando el suelo; la melena y los faldones se le suben.", {
  C: [0, -27], W: [0, -36], N: [1, -47], cab: [3, -53], cara: { ojo: "abierto" },
  bD: Bz([2, -45], [9, -49], "abierta", {}, true), bL: Dg([0, -45], [-6, -48], -90),
  pD: pz([1, -27], [5, -13], [8, -2]), pL: pz([-1, -27], [-4, -13], [-2, -1], -1), abrigo: [0, -6], melena: [0, -9],
});
const CAE_RAPIDA = P("Caída rápida", "Se deja caer en picado, recto, con los brazos pegados al cuerpo; el pelo hacia arriba.", {
  C: [0, -28], W: [0, -37], N: [1, -48], cab: [2, -54], inc: 8,
  bD: Bz([2, -46], [3, -32]), bL: Dg([0, -46], [2, -34], -90),
  pD: pz([1, -28], [2, -14], [3, -1]), pL: pz([-1, -28], [-1, -14], [0, -1], -1), abrigo: [0, -9], melena: [0, -13],
});
const ATERRIZA = P("Aterriza", "Aterriza flexionando las rodillas, ligero, casi sin ruido.", {
  C: [-2, -17], W: [0, -25], N: [2, -36], cab: [4, -42], inc: 12,
  bD: Bz([3, -34], [9, -24]), bL: Dg([1, -34], [-5, -28], -90),
  pD: pz([-1, -17], [8, -1], [13, 0]), pL: pz([-3, -17], [-9, -1], [-4, 0], -1), abrigo: [0, -1], melena: [0, 3],
  efectos: (g) => polvo(g, q(0, 0), 0, 3),
});
const SALTO_PARED = P("Salto en la pared", "Se impulsa en la pared con el pie de atrás y sale despedido hacia delante, la melena atrás.", {
  C: [0, -28], W: [3, -36], N: [6, -46], cab: [9, -51], inc: 12, cara: { ojo: "abierto" },
  bD: Bz([7, -44], [14, -48], "abierta", {}, true), bL: Dg([5, -44], [-2, -40], -90),
  pD: pz([1, -28], [9, -18], [13, -16]), pL: pz([-1, -28], [-12, -22], [-15, -26], -1), abrigo: [-6, -2], melena: [-10, -3],
});
const ESQUIVA_AIRE = P("Esquiva en el aire", "Se envuelve en el abrigo, hecho un ovillo, y se aparta.", {
  C: [-1, -27], W: [0, -35], N: [1, -44], cab: [3, -49], inc: 20,
  bD: Bz([2, -42], [6, -36]), bL: Dg([0, -42], [5, -38], -90),
  pD: pz([0, -27], [7, -17], [3, -12]), pL: pz([-2, -27], [4, -16], [0, -11], -1), abrigo: [4, -4], melena: [3, -3],
});
const INDEFENSO_A = P("Indefenso", "Cae sin control, los brazos y las piernas sueltos, dando vueltas.", {
  C: [0, -27], W: [-1, -36], N: [-2, -47], cab: [-1, -53], inc: -14, cara: { ojo: "abierto_mucho", boca: "o" },
  bD: Bz([0, -45], [8, -52], "abierta", {}, true), bL: Dg([-3, -45], [-10, -50], -90, true, true),
  pD: pz([1, -27], [9, -15], [12, -8]), pL: pz([-1, -27], [-6, -14], [-5, -7], -1), abrigo: [3, -6], melena: [3, -9],
});
const INDEFENSO_B = con(INDEFENSO_A, { nombre: "Indefenso B", bD: Bz([0, -45], [-6, -52], "abierta", {}, true), bL: Dg([-3, -45], [6, -52], -90, true, true), pD: pz([1, -27], [6, -14], [3, -6]), pL: pz([-1, -27], [-9, -16], [-12, -9], -1) });

/* ---------- Golpes de suelo ---------- */
/* Ligero: el tajo sale de donde está escondida la daga, sin preparación, y para en seco; la otra mano no se mueve */
const LIG_ARMA = P("Tajo: suelta la muñeca", "Casi no se mueve: suelta la muñeca junto al muslo.", { bL: Escondida([-1, -43], [2, -29]) });
const LIG_DA = P("Tajo", "La daga sale de junto al muslo en un tajo hacia arriba y para en seco; la otra mano no sale de la espalda.", {
  C: [0, -25], W: [0, -34], N: [1, -45], cab: [2, -51], cara: { ojo: "abierto" },
  bL: Bz([0, -43], [15, -42], "agarre", { arma: "daga_reves", ang: -165 }), bD: ALaEspalda([2, -43]),
  pD: pz([1, -25], [9, -1], [14, 0]), pL: pz([-1, -25], [-4, -1], [0, 0], -1), melena: [-3, 0],
  efectos: estela(1, -40, 14, 0, -8, 72),
});
const LIG_SIGUE = P("Tajo: vuelve a esconderla", "Para en seco y la daga vuelve a esconderse; solo la melena sigue un poco.", { bL: Escondida([0, -43], [5, -29]), melena: [2, 0] });
/* Medio: dos puñaladas seguidas, con la daga ya derecha */
const MED_ARMA = P("Dos puñaladas: la vuelta", "Le da la vuelta a la daga junto al muslo, sin levantarla.", { bL: Bz([-1, -43], [3, -30], "agarre", { arma: "daga", ang: 20 }) });
const MED_DA1 = P("Dos puñaladas: la primera", "Primera puñalada, recta al pecho, con el cuerpo detrás.", {
  C: [0, -25], W: [2, -34], N: [5, -44], cab: [7, -50], inc: 6, cara: { ojo: "abierto" },
  bL: Dg([3, -42], [18, -42], 0, false), bD: ALaEspalda([5, -42]), melena: [-3, 0],
  pD: pz([1, -25], [12, -1], [17, 0]), pL: pz([-1, -25], [-10, -1], [-5, 0], -1), efectos: rayasDe(10, -42, 22, -42),
});
const MED_RECOGE = con(MED_DA1, { nombre: "Dos puñaladas: recoge", bL: Dg([3, -42], [8, -40], 0, false), efectos: undefined });
const MED_DA2 = P("Dos puñaladas: la segunda", "La segunda, más baja y más lejos, adelantando el pie.", {
  C: [2, -23], W: [5, -32], N: [8, -42], cab: [10, -48], inc: 10, cara: { ojo: "abierto" },
  bL: Dg([6, -40], [21, -36], 10, false), bD: ALaEspalda([8, -40]), melena: [-4, 0],
  pD: pz([3, -23], [15, -1], [20, 0]), pL: pz([1, -23], [-10, -1], [-5, 0], -1), abrigo: [-3, 0], efectos: rayasDe(12, -37, 26, -35),
});
/* Ligero abajo: tajo al tobillo, agachado */
const LA_ARMA = con(AGACHADO, { nombre: "Tajo al tobillo: suelta la muñeca", texto: "Agachado, suelta la muñeca: la daga sigue escondida.", bL: Escondida([1, -30], [4, -18]) });
const LA_DA = con(AGACHADO, { nombre: "Tajo al tobillo", texto: "Barre la daga a ras de suelo, a los tobillos del rival.", bL: Dg([1, -30], [16, -10], 20), efectos: estela(6, -14, 8, 12, -10, 70) });
/* Medio abajo: barrido con la daga, estirado */
const MA_ARMA = con(AGACHADO, { nombre: "Barrido: arma", texto: "Muy bajo, baja el hombro; la daga, escondida detrás de la rodilla.", inc: 14, bL: Escondida([0, -30], [-3, -19]) });
const MA_DA = P("Barrido", "Se estira a ras de suelo y barre con la daga por delante, la pierna de atrás estirada.", {
  C: [0, -13], W: [4, -21], N: [8, -30], cab: [11, -35], inc: 18, cara: { ojo: "abierto" },
  bL: Dg([6, -28], [22, -10], 10, false), bD: Bz([8, -28], [5, -16]),
  pD: pz([1, -13], [10, -1], [15, 0]), pL: pz([-1, -13], [-14, -1], [-10, 0], -1), abrigo: [-4, -2], efectos: estela(8, -14, 10, 16, -20, 60),
});
/* Fuerte abajo: se desliza por el suelo con la daga por delante */
const FA_ARMA = con(AGACHADO, { nombre: "Desliza: arma", texto: "Se agacha y se tira al suelo hacia delante.", C: [0, -14], inc: 18 });
const FA_DESLIZA = P("Desliza", "Se desliza de lado por el suelo, la pierna de delante estirada y la daga por delante.", {
  C: [-2, -8], W: [-4, -15], N: [-6, -24], cab: [-4, -30], inc: -10, cara: { ojo: "abierto" },
  bL: Dg([-5, -22], [10, -10], 0, false), bD: Bz([-4, -22], [-10, -6]),
  pD: pz([-1, -8], [11, -3], [18, -2]), pL: pz([-3, -8], [6, -2], [2, -1], -1), abrigo: [-6, -1], melena: [-8, 2],
  efectos: (g) => { polvo(g, q(-4, 0), -1, 4); rayasDe(-12, -6, -26, -6)(g); },
});
const FA_LEVANTA = con(AGACHADO, { nombre: "Desliza: se levanta", texto: "Se levanta de un brinco al final del resbalón." });
const FA_PARA = P("Desliza: para", "El resbalón se acaba: recoge la pierna y se incorpora sobre una rodilla.", {
  C: [-1, -12], W: [-1, -20], N: [0, -30], cab: [2, -36], inc: 8,
  bD: Bz([0, -28], [-6, -14], "abierta"), bL: Escondida([-2, -28], [4, -18]),
  pD: pz([0, -12], [9, -1], [14, 0]), pL: pz([-2, -12], [-9, -1], [-13, 0], -1), abrigo: [3, 0], melena: [3, 1],
});
/* Ligero arriba: cuchillada hacia arriba */
const LAR_ARMA = P("Cuchillada arriba: arma", "Dobla las rodillas, la daga todavía escondida.", { bL: Escondida([-1, -42], [3, -27]), C: [-2, -23] });
const LAR_DA = P("Cuchillada arriba", "Saca la daga hacia arriba por delante de la cara, estirándose sobre las puntas.", {
  C: [-1, -27], W: [0, -36], N: [1, -47], cab: [3, -53], inc: -10, cara: { ojo: "abierto" },
  bL: Dg([0, -45], [6, -61], -80, false, true), bD: ALaEspalda([2, -45]), melena: [0, 3],
  pD: pz([0, -27], [8, -1], [13, -1]), pL: pz([-2, -27], [-7, -2], [-3, -1], -1), efectos: estela(3, -52, 8, 12, -120, -30),
});
/* Medio arriba: arco con la daga por encima de la cabeza */
const MAR_ARMA = P("Arco arriba: arma", "Lleva la daga delante y abajo, girando la muñeca.", { bL: Dg([-1, -43], [12, -34], 20, false), inc: 8 });
const MAR_DA = P("Arco arriba", "Pasa la daga en arco por encima de la cabeza, de delante atrás; la cara apartada.", {
  C: [-2, -26], W: [-2, -35], N: [-2, -46], cab: [0, -52], inc: -14, cara: { ojo: "abierto" },
  bL: Dg([-3, -44], [-3, -62], -100, false, true), bD: ALaEspalda([0, -44]),
  efectos: estela(-1, -50, 11, 16, -170, -10),
});
const MAR_SIGUE = con(MAR_DA, { nombre: "Arco arriba: sigue", texto: "Acaba detrás, por encima del hombro.", bL: Dg([-3, -44], [-12, -54], -150, false, true), efectos: undefined });
/* Antiaéreo (Fuerte arriba): desenvaina hacia arriba */
const AA_ECHA = P("Desenvaina arriba: echa mano", "Agachado, echa mano a la empuñadura del estoque.", {
  C: [-2, -19], W: [-1, -28], N: [1, -38], cab: [3, -44], inc: 6, bD: Bz([2, -36], [1, -20], "agarre"),
  pD: pz([-1, -19], [8, -1], [13, 0]), pL: pz([-3, -19], [-9, -1], [-4, 0], -1),
});
const AA_SACA = P("Desenvaina arriba", "Desenvaina de abajo arriba en un tajo, estirándose: el estoque sube por delante.", {
  C: [0, -27], W: [1, -36], N: [2, -47], cab: [4, -53], inc: -8, cara: { ojo: "abierto" },
  bD: Es([3, -45], [14, -55], -62, true), bL: Dg([1, -45], [-5, -40], -90), vaina: "vacia",
  pD: pz([1, -27], [8, -1], [13, -1]), pL: pz([-1, -27], [-7, -1], [-3, 0], -1), efectos: estela(4, -48, 14, 22, -80, 10),
});
const AA_ARRIBA = con(AA_SACA, { nombre: "Desenvaina arriba: en lo alto", texto: "El estoque, recto hacia arriba, con todo el cuerpo estirado detrás.", bD: Es([3, -45], [12, -61], -82, true), efectos: rayasDe(13, -70, 14, -84) });
const AA_ENVAINA = P("Desenvaina arriba: envaina", "Baja el estoque y lo envaina.", { bD: Es([1, -43], [2, -28], 150), vaina: "vacia" });
/* Carrera (Ligero corriendo): resbalón con cuchillada */
const CA_SALE = con(correr(0.25), { nombre: "Resbalón: sale", texto: "Corriendo, baja el cuerpo para resbalar." });
const CA_TAJO = P("Resbalón", "Resbala hacia delante muy bajo y corta con la daga a la altura de la cintura.", {
  C: [1, -16], W: [5, -24], N: [9, -34], cab: [12, -40], inc: 16, cara: { ojo: "abierto" },
  bL: Dg([7, -32], [22, -28], 20), bD: ALaEspalda([9, -32]),
  pD: pz([2, -16], [13, -1], [18, -1]), pL: pz([0, -16], [-12, -1], [-8, 0], -1), abrigo: [-6, -2], melena: [-9, -2],
  efectos: (g) => { estela(10, -28, 10, 15, -40, 40)(g); polvo(g, q(-6, 0), -1, 3); },
});
/* Medio corriendo, la zancadilla: se tira bajo con la mano libre en el suelo y barre el tobillo con la pierna estirada */
const ZAN_BAJA = P("Zancadilla: se tira", "Corriendo, se deja caer hacia delante y apoya la mano libre en el suelo.", {
  C: [1, -14], W: [4, -21], N: [8, -30], cab: [11, -35], inc: 14,
  bD: Bz([8, -29], [12, -15], "abierta"), bL: Escondida([6, -29], [3, -20]),
  pD: pz([2, -14], [10, -2], [14, -1]), pL: pz([0, -14], [-9, -2], [-6, 0], -1), abrigo: [-5, -2], melena: [-8, -2],
});
const ZAN_BARRE = P("Zancadilla", "Pegado al suelo sobre la mano, barre el tobillo del rival con la pierna estirada a ras de suelo.", {
  C: [-2, -8], W: [1, -15], N: [4, -23], cab: [6, -28], inc: 10, cara: { ojo: "abierto" },
  bD: Bz([4, -22], [10, -2], "abierta"), bL: Escondida([2, -22], [-2, -13]),
  pD: pz([-1, -8], [10, -4], [22, -2]), pL: pz([-3, -8], [-11, -2], [-15, 0], -1), abrigo: [-4, 1], melena: [-6, 2],
  efectos: (g) => { rayasDe(12, -3, 26, -3)(g); polvo(g, q(22, 0), 1, 3); },
});
const ZAN_RODILLA = P("Zancadilla: se levanta", "Desde el suelo se apoya en una rodilla y se levanta, la mano libre todavía abajo.", {
  C: [-1, -15], W: [0, -24], N: [2, -34], cab: [4, -40], inc: 10,
  bD: Bz([2, -32], [7, -19], "abierta"), bL: Escondida([0, -32], [5, -21]),
  pD: pz([0, -15], [8, -1], [13, 0]), pL: pz([-2, -15], [-9, -1], [-13, 0], -1), abrigo: [-2, 1], melena: [-2, 1],
});
/* Fuerte corriendo, la estocada en picado: desenvaina hacia atrás, salta corto con el estoque en alto y al caer lo clava en
   diagonal hacia abajo, delante, con una rodilla casi en el suelo. Baja; la estocada a fondo va horizontal y de pie */
const EP_SACA = P("Estocada en picado: desenvaina", "Corriendo, se agacha para saltar y desenvaina el estoque hacia atrás, bajo.", {
  C: [1, -21], W: [5, -29], N: [9, -39], cab: [12, -45], inc: 4,
  bD: Es([9, -38], [-3, -31], 165), bL: Escondida([7, -38], [4, -28]), vaina: "vacia",
  pD: pz([2, -21], [11, -2], [16, -1]), pL: pz([0, -21], [-11, -3], [-8, 0], -1), abrigo: [-6, -2], melena: [-10, -3],
});
const EP_SALTA = P("Estocada en picado: salta", "Un salto corto hacia delante con el estoque en alto, la punta adelante; las rodillas arriba.", {
  C: [2, -33], W: [4, -42], N: [6, -52], cab: [8, -58], inc: 0, cara: { ojo: "abierto" },
  bD: Es([6, -50], [5, -63], 15, true), bL: Escondida([4, -50], [6, -41]), vaina: "vacia",
  pD: pz([3, -33], [11, -25], [9, -17]), pL: pz([1, -33], [-4, -22], [-1, -16], -1), abrigo: [-2, 5], melena: [-4, 6],
});
const EP_CLAVA = P("Estocada en picado", "Cae sobre la rodilla y clava el estoque en diagonal hacia abajo, delante, con el cuerpo encima de la hoja.", {
  C: [3, -15], W: [7, -23], N: [11, -32], cab: [14, -37], inc: 20, cara: { ojo: "abierto" },
  bD: Es([11, -31], [19, -19], 42), bL: Escondida([9, -31], [6, -20]), vaina: "vacia",
  pD: pz([4, -15], [14, -1], [19, 0]), pL: pz([2, -15], [-8, -2], [-12, 0], -1), abrigo: [2, -3], melena: [4, -4],
  efectos: (g) => { rayasDe(8, -34, 18, -22)(g); polvo(g, q(30, 0), 1, 4); },
});
const EP_ARRANCA = P("Estocada en picado: lo arranca", "Saca el estoque del suelo y se levanta, sin dejar de mirar.", {
  C: [1, -21], W: [3, -30], N: [6, -40], cab: [8, -46], inc: 8,
  bD: Es([6, -38], [15, -34], 15), bL: Escondida([4, -38], [4, -28]), vaina: "vacia",
  pD: pz([2, -21], [11, -2], [16, -1]), pL: pz([0, -21], [-8, -2], [-4, 0], -1), melena: [1, 0],
});
/* Burla: limpia la hoja entre dos dedos sin mirar al rival, como si ya hubiera acabado */
const BUR_LANZA = P("Burla: limpia la hoja", "Sin mirar al rival, pasa la hoja de la daga entre dos dedos para limpiarla.", {
  bL: Bz([-1, -43], [6, -38], "agarre", { arma: "daga", ang: 0 }), bD: Bz([1, -43], [9, -38], "agarre"), cara: { ojo: "cerrado" },
});
const BUR_COGE = P("Burla: acaba de limpiarla", "Los dedos llegan a la punta; abre los ojos y vuelve a mirarlo.", {
  bL: Bz([-1, -43], [6, -38], "agarre", { arma: "daga", ang: 0 }), bD: Bz([1, -43], [14, -38], "agarre"), cara: { ojo: "entorna" },
});
/* Levantarse con un barrido */
const LEV_BARRE = P("Se levanta barriendo", "Se levanta girando con la daga a ras de suelo.", {
  C: [0, -12], W: [2, -20], N: [4, -30], cab: [6, -35], inc: 14, bL: Dg([3, -28], [18, -10], 10), bD: Bz([5, -28], [-8, -10]),
  pD: pz([1, -12], [10, -1], [15, 0]), pL: pz([-1, -12], [-12, -1], [-8, 0], -1), efectos: estela(0, -12, 12, 18, -10, 190),
});

/* ---------- Aéreos (Medio; los de Ligero y Fuerte, más abajo) ---------- */
/* Cada aéreo despliega el cuerpo a su manera (26-dic-2026: «conserva demasiado su postura terrestre»): ya no son la
   cumbre recogida con otro brazo. Se prepara recogiéndose de una forma propia, golpea con el cuerpo entero detrás y para
   en seco; la melena y el abrigo van al revés del golpe y lo alcanzan al parar (recupera). */
const recupera = (p: PoseL, nombre: string): PoseL => ({
  ...CUMBRE, nombre, texto: "Para en seco y se recoge; la melena y el abrigo le alcanzan.", efectos: undefined,
  melena: [Math.round(-(p.melena?.[0] ?? 0) * 0.4), Math.round(-(p.melena?.[1] ?? 0) * 0.4)],
  abrigo: [Math.round(-(p.abrigo?.[0] ?? 0) * 0.4), Math.round(-(p.abrigo?.[1] ?? 0) * 0.4)],
});
/* Neutro: se hace un ovillo y gira estirado, la daga por fuera */
const AN_ARMA = con(CUMBRE, { nombre: "Giro aéreo: se recoge", texto: "Se hace un ovillo, la cabeza metida y la daga contra el pecho.", N: [2, -46], cab: [4, -51], pD: pz([0, -27], [7, -17], [4, -11]), pL: pz([-2, -27], [3, -15], [-1, -10], -1), abrigo: [1, 2] });
const AN_TAJO = con(CUMBRE, { nombre: "Giro aéreo", texto: "Gira en el aire estirado del todo, la daga por fuera, cortando alrededor.", W: [1, -36], N: [2, -47], bL: Dg([0, -45], [15, -42], 0, false), bD: Bz([2, -45], [-8, -47], "abierta"), pD: pz([0, -27], [9, -17], [16, -14]), pL: pz([-2, -27], [-8, -15], [-14, -11], -1), melena: [-6, -4], abrigo: [-4, -3], efectos: estela(2, -38, 12, 18, -150, 60) });
/* Adelante: se encoge hacia atrás y se dispara de frente, estirado como una flecha detrás de la daga */
const AAD_ARMA = con(CUMBRE, { nombre: "Puñalada aérea: se encoge", texto: "Echa el cuerpo atrás, las rodillas arriba y la daga escondida junto a la cadera.", W: [-1, -36], N: [-2, -46], cab: [0, -52], bL: Escondida([-2, -44], [2, -35]), pD: pz([-1, -27], [7, -21], [5, -14]), pL: pz([-3, -27], [4, -18], [1, -12], -1), melena: [1, 1] });
const AAD_DA = con(CUMBRE, { nombre: "Puñalada aérea", texto: "Se dispara de frente estirado detrás de la daga: el tronco echado, la pierna de atrás estirada.", C: [0, -28], W: [3, -37], N: [7, -46], cab: [10, -51], inc: 8, bL: Dg([6, -44], [21, -42], 0, false), bD: ALaEspalda([8, -44]), pD: pz([1, -28], [8, -21], [5, -14]), pL: pz([-1, -28], [-12, -25], [-19, -22], -1), melena: [-8, -2], abrigo: [-5, -2], efectos: rayasDe(12, -42, 26, -42) });
const AAD_SIGUE = recupera(AAD_DA, "Puñalada aérea: recoge");
/* Atrás: mira por encima del hombro y suelta la bota atrás, el cuerpo volcado adelante */
const AAT_ARMA = con(CUMBRE, { nombre: "Patada atrás: mira atrás", texto: "Recoge la pierna contra el pecho y mira por encima del hombro.", cabezaAtras: true, pL: pz([-2, -27], [4, -19], [-2, -15], -1), melena: [2, 0] });
const AAT_PATADA = con(CUMBRE, { nombre: "Patada atrás", texto: "Suelta la bota hacia atrás, estirada, con el tronco volcado hacia delante y los brazos para equilibrarse.", C: [0, -28], W: [4, -35], N: [9, -42], cab: [12, -46], inc: 18, cabezaAtras: true, bD: Bz([9, -41], [17, -44], "abierta"), bL: Escondida([7, -41], [12, -33]), pL: pz([-1, -28], [-12, -27], [-21, -26], -1), pD: pz([1, -28], [6, -17], [9, -12]), melena: [6, -2], abrigo: [4, -2], efectos: rayasDe(-18, -26, -28, -26) });
/* Arriba: se encoge mirando arriba y se estira entero, la daga por encima de la cabeza y las piernas colgando */
const AAR_ARMA = con(CUMBRE, { nombre: "Tajo aéreo arriba: se encoge", texto: "Encogido, mira arriba con la daga escondida abajo.", N: [2, -45], cab: [3, -51], inc: -10, bL: Escondida([1, -43], [4, -33]), pD: pz([0, -27], [7, -19], [6, -12]), pL: pz([-2, -27], [2, -16], [-1, -11], -1) });
const AAR_DA = con(SUBE, { nombre: "Tajo aéreo arriba", texto: "Se estira entero hacia arriba y corta por encima de la cabeza; las piernas cuelgan juntas.", bL: Dg([1, -47], [2, -66], -90, false, true), bD: ALaEspalda([3, -47]), melena: [0, 8], abrigo: [0, 6], efectos: estela(2, -54, 10, 15, -150, -30) });
/* Abajo: se alza con la daga en el puño y la clava con todo el peso, las piernas abiertas */
const AAB_ARMA = con(CUMBRE, { nombre: "Puñalada abajo: alza", texto: "Alza la daga con el puño, el cuerpo arqueado atrás.", W: [-1, -37], N: [-2, -48], cab: [0, -54], bL: Dg([-1, -46], [3, -58], 90, true, true), melena: [0, 2] });
const AAB_DA = con(CUMBRE, { nombre: "Puñalada abajo", texto: "Se dobla sobre la daga y la clava hacia abajo con todo el peso; las piernas abiertas.", W: [2, -35], N: [5, -44], cab: [8, -49], inc: 20, bL: Dg([3, -42], [6, -22], 90, false), bD: Bz([4, -42], [-6, -40], "abierta"), pD: pz([0, -27], [9, -17], [14, -9]), pL: pz([-2, -27], [-9, -17], [-13, -9], -1), melena: [0, -8], abrigo: [0, -5], efectos: rayasDe(6, -12, 6, -2) });
/* Aéreos de Ligero: secos, sin preparación; el cuerpo acompaña con un gesto pequeño propio de cada uno */
const NL = con(CUMBRE, { nombre: "Tajo rápido", texto: "Un tajo corto por delante, el hombro adelantado y una pierna que se suelta.", N: [3, -47], cab: [5, -53], bL: Dg([2, -45], [14, -44], 0, false), bD: ALaEspalda([4, -45]), pD: pz([0, -27], [4, -15], [6, -6]), melena: [-4, 0], efectos: estela(3, -42, 10, 0, -60, 40) });
const ADL = con(CUMBRE, { nombre: "Pinchazo", texto: "Un pinchazo corto de frente; el tronco se adelanta y la pierna de atrás se estira.", N: [4, -46], cab: [6, -52], bL: Dg([3, -44], [15, -43], 0, false), bD: ALaEspalda([5, -44]), pL: pz([-2, -27], [-10, -22], [-15, -19], -1), melena: [-5, 0], efectos: rayasDe(13, -43, 21, -43) });
const ATL = con(CUMBRE, { nombre: "Talonazo", texto: "Mira atrás y suelta un taconazo seco, sin girar el cuerpo.", cabezaAtras: true, N: [3, -46], cab: [5, -52], pL: pz([-1, -28], [-9, -24], [-16, -22], -1), melena: [4, -1], efectos: rayasDe(-14, -22, -20, -22) });
const ARL = con(CUMBRE, { nombre: "Corte arriba rápido", texto: "Un corte corto por encima de la cabeza; las piernas se descuelgan.", bL: Dg([1, -46], [6, -60], -70, false, true), bD: ALaEspalda([3, -46]), pD: pz([0, -27], [3, -14], [5, -4]), pL: pz([-2, -27], [-3, -14], [-1, -4], -1), melena: [0, 5], efectos: estela(2, -52, 9, 0, -120, -50) });
const ABL = con(CUMBRE, { nombre: "Pinchazo abajo", texto: "Abre las rodillas y pincha hacia abajo entre ellas, corto, el tronco encima.", N: [3, -45], cab: [5, -50], bL: Dg([2, -43], [4, -28], 90, false), pD: pz([0, -27], [8, -18], [9, -11]), pL: pz([-2, -27], [-6, -17], [-8, -10], -1), melena: [0, -5], efectos: rayasDe(4, -20, 4, -14) });
/* Aéreos de Fuerte: saca el estoque (el arma de sus golpes Fuertes) y lo envaina al acabar */
/* Neutro de Fuerte: la media luna. No gira (el giro es de la daga, el Medio): desenvaina hacia atrás, sube el estoque por
   encima de la cabeza arqueándose y lo baja en un arco grande por delante, doblándose detrás de él */
const NF_SACA = con(CUMBRE, { nombre: "Media luna: desenvaina", texto: "Recogido, desenvaina el estoque hacia atrás, por debajo.", bD: Es([2, -45], [-4, -38], 160), vaina: "vacia", melena: [1, 1] });
const NF_ALZA = con(CUMBRE, { nombre: "Media luna: lo alza", texto: "Se arquea hacia atrás y sube el estoque por encima de la cabeza, la punta atrás; las piernas se sueltan.", W: [-1, -37], N: [-2, -48], cab: [0, -54], inc: -10, cara: { ojo: "abierto" }, bD: Es([-1, -46], [-3, -63], -150, true), pD: pz([0, -27], [5, -14], [9, -6]), pL: pz([-2, -27], [-4, -14], [-2, -5], -1), melena: [2, 4], abrigo: [1, 3], vaina: "vacia" });
const NF_GIRA = con(CUMBRE, { nombre: "Media luna", texto: "Baja el estoque en un arco grande por delante, de arriba abajo, y se dobla detrás de él; las rodillas suben.", W: [2, -36], N: [5, -45], cab: [8, -50], inc: 16, bD: Es([4, -43], [17, -36], 35), pD: pz([0, -27], [9, -21], [7, -14]), pL: pz([-2, -27], [4, -18], [0, -13], -1), melena: [-4, -6], abrigo: [-3, -4], vaina: "vacia", efectos: estela(3, -44, 22, 0, -110, 50) });
const NF_SIGUE = con(NF_GIRA, { nombre: "Media luna: para", texto: "El estoque para abajo, por delante; la melena le cae por encima.", bD: Es([4, -43], [12, -30], 70), melena: [2, 3], abrigo: [1, 2], efectos: undefined });
const NF_ENVAINA = con(CUMBRE, { nombre: "Aéreo Fuerte: envaina", texto: "Recogido, envaina el estoque en la cadera.", bD: Es([2, -45], [3, -30], 150), vaina: "vacia" });
const NF_MEDIO = envainando(NF_ENVAINA, 0.5, "Aéreo Fuerte: el estoque entra en la vaina"), NF_CASI = envainando(NF_ENVAINA, 0.12, "Aéreo Fuerte: casi envainado");
const ADF_ARMA = con(CUMBRE, { nombre: "Estocada aérea: arma", texto: "Desenvaina y echa el estoque atrás, el cuerpo recogido.", bD: Es([2, -45], [-4, -40], 0), vaina: "vacia" });
const ADF_DA = con(AAD_DA, { nombre: "Estocada aérea", texto: "Se estira de frente detrás de la punta del estoque, mucho más lejos que con la daga.", bD: Es([8, -44], [22, -43], 0), bL: Escondida([6, -44], [9, -34]), vaina: "vacia", efectos: rayasDe(-4, -46, -14, -46) });
const ADF_SIGUE = con(recupera(ADF_DA, "Estocada aérea: recoge"), { bD: Es([2, -45], [12, -40], 10), vaina: "vacia" });
const ATF_ARMA = con(CUMBRE, { nombre: "Tajo atrás con el estoque: arma", texto: "Desenvaina mirando por encima del hombro.", cabezaAtras: true, bD: Es([2, -45], [8, -40], 20), vaina: "vacia" });
const ATF_GIRA = con(CUMBRE, { nombre: "Tajo atrás con el estoque", texto: "Mira atrás, se gira a medias y corta hacia atrás con el estoque estirado.", inc: -10, cabezaAtras: true, melena: [5, -2], bD: Es([1, -45], [-14, -44], 180), vaina: "vacia", efectos: estela(0, -42, 20, 0, 140, 220) });
const ARF_ARMA = con(CUMBRE, { nombre: "Estocada arriba: arma", texto: "Desenvaina con la punta hacia abajo, recogido.", bD: Es([2, -45], [6, -36], 60), vaina: "vacia" });
const ARF_DA = con(SUBE, { nombre: "Estocada arriba", texto: "Una estocada vertical por encima de la cabeza, todo el cuerpo estirado detrás.", bD: Es([3, -47], [5, -64], -88, true), vaina: "vacia", efectos: rayasDe(1, -26, 1, -14) });
const ABF_ARMA = con(CUMBRE, { nombre: "Estocada abajo: arma", texto: "Alza el estoque por encima de la cabeza, la punta hacia arriba y adelante.", bD: { ...Es([2, -45], [-3, -60], -35), c: [-6, -51] }, vaina: "vacia" });
const ABF_DA = con(AAB_DA, { nombre: "Estocada abajo", texto: "Clava el estoque hacia abajo con todo el peso; llega más abajo que la daga.", bD: Es([2, -45], [3, -26], 90), bL: Dg([0, -45], [8, -42], -90), vaina: "vacia", efectos: rayasDe(3, -74, 3, -64) });

/* ---------- Especiales ---------- */
/* La ballesta de mano (27-dic-2026, en lugar de la honda): la mano libre sale de la espalda, la saca de dentro del abrigo,
   apunta con el brazo estirado sin mover la cabeza y dispara con un culatazo seco hacia arriba; luego la guarda */
const Bal = (h: V, m: V, ang: number, cargada = true, arriba = false): BrazoL => Bz(h, m, "agarre", { ang, arma: cargada ? "ballesta" : "ballesta_vacia" }, arriba);
const BAL_SACA = P("Ballesta de mano: la saca", "La mano libre sale de la espalda y saca la ballesta de dentro del abrigo.", { bD: Bal([1, -43], [4, -36], 95), cara: { ojo: "abierto" } });
const BAL_APUNTA = P("Ballesta de mano: apunta", "Estira el brazo a la altura del hombro y apunta, quieto, la cabeza firme.", { C: [0, -25], N: [1, -45], cab: [2, -51], bD: Bal([2, -43], [14, -43], 0) });
const BAL_DISPARA = P("Ballesta de mano: dispara", "Dispara: el culatazo le sube la mano un poco; la cuerda queda suelta.", {
  C: [0, -25], N: [1, -45], cab: [2, -51], bD: Bal([2, -43], [13, -45], -16, false), melena: [-1, 0], efectos: rayasDe(18, -47, 26, -48),
});
const BAL_GUARDA = P("Ballesta de mano: la guarda", "Baja la ballesta y la mete otra vez en el abrigo.", { bD: Bal([1, -43], [4, -36], 95, false) });
/* Leer las intenciones: el cebo. Abre la guardia a propósito, los brazos caídos y la daga colgando de dos dedos: parece
   un descuido y es una trampa */
const LEE = P("El cebo", "Abre la guardia a propósito: los brazos caídos y la daga colgando de dos dedos. Parece un descuido; es una trampa.", {
  bD: Bz([1, -43], [4, -26], "abierta"), bL: Bz([-1, -43], [6, -27], "agarre", { arma: "daga", ang: 96 }),
  pD: pz([0, -25], [4, -1], [9, 0]), pL: pz([-2, -25], [-3, -1], [2, 0], -1), cara: { ojo: "abierto" },
});
const LEE_MARCA = P("El cebo: ha picado", "Ha picado: la daga sube de golpe y le señala con la punta.", { bL: Dg([-1, -43], [14, -45], 0, false), cara: { ojo: "entorna" } });
/* El contraataque: aparece agachado a su espalda y le da la puñalada */
const CONTRA_APARECE = con(AGACHADO, { nombre: "Contraataque: aparece", texto: "Aparece agachado a la espalda del rival, salido de la nada." });
const CONTRA_DA = P("Contraataque", "La puñalada por la espalda, subiendo desde abajo con todo el cuerpo.", {
  C: [1, -22], W: [4, -31], N: [7, -41], cab: [9, -47], inc: 10, cara: { ojo: "abierto" },
  bL: Dg([5, -39], [20, -40], -10, false), bD: ALaEspalda([7, -39]),
  pD: pz([2, -22], [13, -1], [18, 0]), pL: pz([0, -22], [-11, -1], [-7, 0], -1), abrigo: [-4, 0], efectos: rayasDe(12, -40, 26, -41),
});
/* Estocada al cielo: desenvaina en diagonal hacia arriba y sale volando detrás de la punta */
const CIELO_ARMA = con(AA_ECHA, { nombre: "Estocada al cielo: echa mano", texto: "Se agacha con la mano en la empuñadura." });
const CIELO_SUBE = P("Estocada al cielo", "Sale volando en diagonal detrás de la punta del estoque, todo el cuerpo en línea con él.", {
  C: [0, -26], W: [3, -35], N: [6, -45], cab: [9, -50], inc: -12, cara: { ojo: "abierto" },
  bD: Es([7, -43], [16, -55], -55, true), bL: Dg([5, -43], [-3, -38], -90), vaina: "vacia",
  pD: pz([1, -26], [4, -13], [2, -3]), pL: pz([-1, -26], [-5, -13], [-6, -2], -1), abrigo: [-3, 5], melena: [-5, 7],
  efectos: rayasDe(22, -64, 30, -74),
});
const CIELO_GIRA = con(CUMBRE, { nombre: "Estocada al cielo: arriba", texto: "Arriba, recogido, con el estoque todavía fuera.", bD: Es([2, -45], [10, -46], 20), vaina: "vacia" });
/* Esconderse: se envuelve en el abrigo y se agazapa (luego se ve casi transparente) */
const ESC_ENVUELVE = P("Se esconde: se envuelve", "Se envuelve en el abrigo, subiéndose el cuello de piel, y empieza a desaparecer.", {
  C: [-2, -21], W: [-1, -30], N: [0, -40], cab: [2, -46], inc: 14,
  bD: Bz([1, -38], [6, -40], "agarre"), bL: Dg([-1, -38], [5, -35], -90),
  pD: pz([-1, -21], [8, -1], [13, 0]), pL: pz([-3, -21], [-9, -1], [-4, 0], -1), abrigo: [3, 1], melena: [1, 1],
});
const ESC_AGAZAPA = con(AGACHADO, { nombre: "Se esconde: agazapado", texto: "Agazapado y quieto, fundido con el fondo." });
/* La definitiva: desaparece, aparece detrás y le acribilla */
const DEF_DESAPARECE = con(ESC_ENVUELVE, { nombre: "Por la espalda: desaparece", texto: "Se envuelve en el abrigo y desaparece." });
const DEF_PUN_A = con(CONTRA_DA, { nombre: "Por la espalda: puñalada", texto: "Una puñalada tras otra, muy rápidas, a la espalda." });
const DEF_PUN_B = con(MED_DA2, { nombre: "Por la espalda: otra puñalada", texto: "Y otra, más baja." });

/* ---------- Agarres ---------- */
const AGA_ALCANZA = P("Agarre: alcanza", "La mano libre sale de la espalda directa al cuello del rival, por el camino más corto; la daga sigue escondida.", {
  C: [1, -24], W: [3, -33], N: [6, -43], cab: [8, -49], inc: 10,
  bD: Bz([7, -41], [20, -42], "abierta"), bL: Escondida([4, -41], [5, -30]),
  pD: pz([2, -24], [12, -1], [17, 0]), pL: pz([0, -24], [-10, -1], [-5, 0], -1),
});
const AGA_FALLA = con(AGA_ALCANZA, { nombre: "Agarre: falla", texto: "Cierra la mano en el aire; la mira un instante, sin perder la calma.", cara: { ojo: "abierto" }, bD: Bz([7, -41], [17, -38], "puno") });
const SUJETA = P("Sujeta", "Lo sujeta por el cuello de la ropa y le apoya la hoja en el cuello, quieto, mirándolo.", {
  C: [0, -25], W: [1, -34], N: [3, -44], cab: [5, -50], inc: 6,
  bD: Bz([4, -42], [14, -41], "agarre"), bL: { ...Bz([2, -42], [11, -46], "agarre"), arma: "daga_reves", ang: -180 },
});
const LZ_ADE = P("Lanzar adelante", "Lo suelta y lo aparta de una patada de empuje en el vientre, sin moverse del sitio.", {
  C: [-2, -26], W: [-3, -35], N: [-3, -46], cab: [-1, -52], inc: -4, bD: ALaEspalda([-2, -44]), bL: Escondida([-4, -44], [0, -29]),
  pD: pz([-1, -26], [12, -28], [17, -31]), pL: pz([-3, -26], [-6, -1], [-2, 0], -1), melena: [-3, 0], efectos: rayasDe(16, -32, 24, -32),
});
const LZ_ATR_A = P("Lanzar atrás: gira", "Mira atrás, a donde lo va a tirar, y gira tirando de él.", { inc: -6, cabezaAtras: true, bD: Bz([1, -43], [10, -44], "agarre"), C: [-1, -25], melena: [3, 0] });
const LZ_ATR_B = P("Lanzar atrás", "Lo suelta detrás de sí con el giro, el tronco retorcido y el brazo estirado.", { C: [-3, -25], W: [-4, -34], N: [-5, -45], cab: [-4, -51], inc: -8, cabezaAtras: true, bD: Bz([-3, -43], [-16, -42], "abierta"), melena: [6, -1], abrigo: [4, 0], efectos: rayasDe(-14, -40, -26, -40) });
const LZ_ARR = P("Lanzar arriba", "Le pega un rodillazo hacia arriba.", { pD: pz([-1, -25], [8, -34], [7, -26]), C: [-2, -27], N: [0, -47], cab: [2, -53], bD: Bz([1, -45], [8, -50], "agarre", {}, true), efectos: rayasDe(8, -38, 8, -50) });
const LZ_ABA = P("Lanzar abajo", "Le pone la zancadilla y lo tumba de un empujón.", { C: [0, -22], N: [5, -40], cab: [8, -45], inc: 20, bD: Bz([6, -38], [14, -26], "abierta"), pD: pz([1, -22], [12, -3], [17, -1]), efectos: (g) => polvo(g, q(16, 0), 1, 4) });
const ROBA = P("Manos largas", "Mientras le apoya la daga en el cuello, la otra mano le vacía el bolsillo; no aparta los ojos de los suyos.", { bD: Bz([3, -42], [12, -30], "abierta"), bL: SUJETA.bL, cara: { ojo: "entorna" } });
const ROBA_GUARDA = P("Manos largas: se lo guarda", "Se guarda lo robado dentro del abrigo, sin mirarlo.", { bD: Bz([1, -43], [3, -37], "puno"), bL: SUJETA.bL });
/* Forma ajena: le pone la mano en la cara y la suya se le borra primero; luego su cuerpo recuerda el del otro (la
   transición se pinta en arte/laia-arte.ts, mezclando por filas su forma verdadera con la del rival) */
const TOCA_CARA = sinCara(P("Forma ajena: le toca la cara", "Le pone la mano abierta en la cara; al tocarlo, la suya se le borra: asoma su forma verdadera.", { bD: Bz([4, -42], [15, -49], "abierta", {}, true), cara: { ojo: "abierto" } }));
const CAMBIA = sinCara(P("Forma ajena: cambia", "Se lleva la mano a la cara, ya sin la de Laia: su cuerpo empieza a recordar el del otro.", { bD: Bz([1, -43], [5, -50], "abierta", { sobreCara: true }), cara: { ojo: "abierto" } }));
const RODILLAZO = P("Rodillazo", "Un rodillazo corto al que tiene sujeto.", { pD: pz([-1, -25], [9, -30], [8, -22]), bD: Bz([2, -43], [13, -40], "agarre") });
const POMO = P("Golpe con el pomo", "Le golpea con el pomo de la daga.", { bL: Dg([0, -43], [13, -45], -90), bD: Bz([2, -43], [12, -40], "agarre"), inc: 10, efectos: rayasDe(14, -46, 20, -46) });

/* ---------- Defensa y reacciones ---------- */
const CUBRE = P("Se cubre", "Se cubre con el antebrazo de la daga cruzado delante, encogido.", {
  C: [-3, -23], W: [-2, -32], N: [-1, -42], cab: [1, -48], inc: 10,
  bL: Dg([-1, -41], [6, -45], -90), bD: Bz([1, -41], [5, -46], "puno", {}, true),
  pD: pz([-2, -23], [8, -1], [13, 0]), pL: pz([-4, -23], [-10, -1], [-5, 0], -1),
});
const CUBRE_GOLPE = tronco(CUBRE, -2, 1);
const ROTA_A = P("Guardia rota", "Mareado, tambaleándose, con la daga colgando.", { C: [-2, -25], N: [-4, -45], cab: [-3, -51], inc: -10, cara: { ojo: "cerrado", boca: "o" }, bL: Dg([-4, -43], [0, -30], 120), bD: Bz([-2, -43], [-6, -30]) });
const ROTA_B = con(ROTA_A, { nombre: "Guardia rota B", N: [1, -45], cab: [3, -51], inc: 14 });
const AGAZAPA = con(AGACHADO, { nombre: "Esquiva", texto: "Se agacha de golpe y se aparta." });
const RUEDA = P("Rueda", "Rueda por el suelo hecho un ovillo apretado, la cabeza metida y envuelto en el abrigo.", {
  C: [-2, -12], W: [0, -18], N: [3, -24], cab: [6, -26], inc: 40, bD: Bz([4, -23], [8, -14]), bL: Escondida([2, -23], [6, -13]),
  pD: pz([-1, -12], [7, -10], [4, -3]), pL: pz([-3, -12], [5, -7], [1, -2], -1), abrigo: [2, -2], melena: [-3, -3],
});
/* El centro del ovillo, alrededor del que gira la rueda (y la voltereta del doble salto, el suyo) */
const CENTRO_RUEDA: V = [1, -15], CENTRO_VOLTERETA: V = [1, -32];
/* Una curva de giro que arranca despacio, va rápida en medio y frena al final */
const giroSuave = (u: number) => { const k = Math.max(0, Math.min(1, u)); return (k * k * (3 - 2 * k)) * Math.PI * 2; };
/* Voltereta del doble salto: se recoge (rodillas al pecho), da la vuelta y se estira para caer */
const OVILLO_AIRE = con(CUMBRE, { nombre: "Voltereta", texto: "Recogido del todo, las rodillas al pecho y la cabeza metida, da la vuelta en el aire.",
  C: [-1, -28], W: [0, -35], N: [2, -43], cab: [4, -47], inc: 30, pD: pz([0, -28], [8, -36], [5, -28]), pL: pz([-2, -28], [5, -33], [2, -26], -1), bD: Bz([2, -41], [7, -33]), melena: [-2, -2] });
function voltereta(t: number): DibujoL {
  const u = t / 14;
  const pose = u < 0.2 ? mezclaL(CUMBRE, OVILLO_AIRE, u / 0.2) : u < 0.72 ? OVILLO_AIRE : mezclaL(OVILLO_AIRE, CAE, (u - 0.72) / 0.28);
  return { ...F(pose), rueda: { ang: giroSuave(u), c: CENTRO_VOLTERETA } };
}
const rueda = (t: number): PoseL => ({ ...RUEDA, melena: [Math.round(Math.cos(t * 0.35) * 4), Math.round(Math.sin(t * 0.35) * 4)], abrigo: [Math.round(Math.cos(t * 0.35 + 1) * 3), Math.round(Math.sin(t * 0.35 + 1) * 2)] });
const GOLPEADO = P("Golpeado", "El golpe lo echa atrás: la cabeza se le va, el pelo por delante de la cara.", {
  C: [-2, -25], W: [-4, -34], N: [-7, -44], cab: [-7, -50], inc: -18, cara: { ojo: "cerrado", boca: "dientes" },
  bL: Dg([-6, -42], [0, -36], -90), bD: Bz([-5, -42], [4, -45], "abierta"),
  pD: pz([-1, -25], [8, -1], [13, 0]), pL: pz([-3, -25], [-11, -1], [-6, 0], -1), abrigo: [4, 0], melena: [6, -2],
});
const GOLPEADO_LEVE = mezclaL(GUARDIA, GOLPEADO, 0.5, "Golpeado leve");
/* Tras un golpe fuerte se recompone enseguida: se limpia la mejilla con el dorso de la mano, ya con su cara */
const RECOMPONE = P("Se recompone", "Se limpia la mejilla con el dorso de la mano, ya con su cara, y vuelve a quedarse quieto.", {
  bD: Bz([1, -43], [6, -47], "puno", { sobreCara: true }), cara: { ojo: "entorna" },
});
const GOLPEADO_ESPALDA = P("Golpeado por la espalda", "Le pegan por detrás: se arquea hacia delante.", {
  C: [0, -25], W: [3, -34], N: [6, -43], cab: [9, -48], inc: 20, cara: { ojo: "cerrado", boca: "dientes" },
  bL: Dg([5, -41], [12, -34], -90), bD: Bz([6, -41], [-2, -38], "abierta"), abrigo: [-3, -2], melena: [-5, -2],
});
/* Despedido: pierde el control de la silueta (26-dic-2026): el tronco se retuerce, la melena por delante de la cara, las
   piernas sueltas y los brazos buscando el equilibrio */
const DESPEDIDO_A = P("Despedido", "Sale despedido: el tronco arqueado atrás, una pierna arriba y la otra suelta, los brazos buscando el equilibrio y la melena por delante de la cara.", {
  C: [0, -27], W: [-3, -36], N: [-6, -45], cab: [-8, -50], inc: -20, cara: { ojo: "cerrado", boca: "dientes" },
  bL: Dg([-5, -43], [-14, -47], -90, true, true), bD: Bz([-4, -43], [4, -56], "abierta", {}, true),
  pD: pz([1, -27], [11, -23], [18, -21]), pL: pz([-1, -27], [-2, -14], [-7, -6], -1), abrigo: [8, -6], melena: [10, -6],
});
const DESPEDIDO_B = P("Despedido B", "Se retuerce al revés: el tronco doblado, las piernas cambiadas y los brazos cruzando.", {
  C: [0, -27], W: [1, -36], N: [-3, -46], cab: [-4, -52], inc: -6, cara: { ojo: "cerrado", boca: "o" },
  bL: Dg([-1, -44], [9, -50], -90, true, true), bD: Bz([-2, -44], [-10, -54], "abierta", {}, true),
  pD: pz([1, -27], [6, -15], [12, -10]), pL: pz([-1, -27], [-10, -21], [-17, -24], -1), abrigo: [6, -8], melena: [6, -9],
});
const DESPEDIDO_ESPALDA = P("Despedido por la espalda", "Sale despedido hacia delante, doblado.", {
  C: [0, -27], W: [3, -35], N: [7, -43], cab: [10, -47], inc: 30, cara: { ojo: "cerrado", boca: "o" },
  bL: Dg([6, -41], [14, -36], -90), bD: Bz([7, -41], [-2, -46], "abierta", {}, true), pD: pz([1, -27], [-6, -18], [-12, -20], -1), abrigo: [-6, -5], melena: [-9, -6],
});
const TUMBADO = P("Tumbado", "Tumbado boca arriba, con la melena desparramada por el suelo.", {
  C: [4, -4], W: [-3, -5], N: [-11, -6], cab: [-17, -6], inc: -90, cara: { ojo: "cerrado" },
  bL: Dg([-10, -6], [-6, -12], -90), bD: Bz([-10, -6], [-16, -14], "abierta", {}, true),
  pD: pz([5, -4], [15, -10], [22, -2]), pL: pz([3, -4], [14, -4], [23, -1], -1), abrigo: [-6, 3], melena: [8, -2], vaina: "llena",
});
const SENTADO = P("Sentado", "Se sienta de un brinco, apoyado en la mano libre.", {
  C: [-2, -8], W: [-3, -17], N: [-3, -27], cab: [-1, -33], inc: 4, bD: Bz([-3, -25], [-10, -10], "abierta"), bL: Dg([-4, -25], [4, -20], -90),
  pD: pz([-1, -8], [8, -12], [13, -1]), pL: pz([-3, -8], [6, -5], [10, -1], -1), abrigo: [-2, 2],
});
const RODILLA = P("Rodilla", "Con una rodilla en el suelo, se impulsa para levantarse.", {
  C: [-2, -16], W: [-1, -25], N: [1, -35], cab: [3, -41], inc: 8, bD: Bz([2, -33], [8, -20]), bL: Dg([0, -33], [8, -30], -90),
  pD: pz([-1, -16], [8, -1], [13, 0]), pL: pz([-3, -16], [-6, -2], [-14, -1], -1),
});
const INCORPORA = con(IMPULSO_S, { nombre: "Se incorpora", texto: "Se incorpora a la guardia." });
const TRASTABILLA = P("Trastabilla", "Trastabilla hacia atrás, braceando.", { C: [-3, -25], N: [-5, -45], cab: [-4, -51], inc: -10, bD: Bz([-3, -43], [5, -48], "abierta", {}, true), bL: Dg([-6, -43], [-12, -38], -90), pD: pz([-2, -25], [6, -1], [11, 0]), pL: pz([-4, -25], [-13, -2], [-9, 0], -1), cara: { ojo: "abierto", boca: "o" } });
const AGARRADO_A = P("Agarrado", "Lo tienen agarrado: empuja el brazo que lo sujeta con la mano libre.", { C: [-2, -25], N: [-3, -45], cab: [-1, -51], inc: -4, bD: Bz([-1, -43], [8, -42], "abierta"), bL: Dg([-4, -43], [-6, -32], 120), cara: { ojo: "entorna", boca: "dientes" } });
const AGARRADO_B = con(AGARRADO_A, { nombre: "Agarrado: tira", texto: "Tira hacia atrás para soltarse.", C: [-4, -25], N: [-6, -45], cab: [-4, -51], bD: Bz([-5, -43], [4, -41], "agarre") });
const AGARRADO_C = con(AGARRADO_A, { nombre: "Agarrado: patalea", texto: "Le da patadas en la espinilla.", pD: pz([-1, -25], [7, -12], [12, -10]) });
const ATRAPADO_A = P("Atrapado", "El pie atrapado: tira de la pierna con las dos manos.", { C: [-2, -22], N: [2, -38], cab: [5, -43], inc: 26, bD: Bz([2, -36], [8, -12], "agarre"), bL: Dg([1, -36], [6, -14], -90), cara: { ojo: "abierto", boca: "dientes" } });
const ATRAPADO_B = tronco(ATRAPADO_A, -2, -1);
const PARADO = P("Parado", "La parada del rival lo deja paralizado, con la daga desviada.", { bL: Dg([-1, -43], [-6, -50], -90, true, true), cara: { ojo: "abierto_mucho", boca: "o" }, inc: -10 });

/* ---------- Bordes ---------- */
const COLGADO_A = P("Colgado", "Colgado del borde con la mano libre, la daga en la otra; la melena y el abrigo cuelgan.", {
  C: [-2, 14], W: [-1, 5], N: [0, -6], cab: [-1, -12], inc: -10, cara: { ojo: "abierto" },
  bD: Bz([1, -4], [4, -21], "agarre", {}, true), bL: Dg([-1, -4], [-6, 6], 90),
  pD: pz([-1, 14], [1, 27], [2, 38]), pL: pz([-3, 14], [-4, 27], [-3, 38], -1), abrigo: [0, 4], melena: [0, 6], vaina: "llena",
});
const COLGADO_B = con(COLGADO_A, { nombre: "Colgado B", pD: pz([-1, 14], [3, 27], [6, 37]), abrigo: [2, 4] });
const TREPA = P("Trepa", "Sube al borde de un brinco.", { C: [-2, -8], N: [2, -26], cab: [4, -32], inc: 20, bD: Bz([3, -24], [8, -6], "agarre"), pD: pz([-1, -8], [6, -2], [10, -1]), pL: pz([-3, -8], [-6, 4], [-4, 14], -1) });

/* ---------- Partida ---------- */
/* Entrada: ya estaba ahí, quieto, con su forma verdadera; se pasa la mano por la cara y debajo queda la de Laia */
const ENTRA_SIN_CARA = sinCara({ ...GUARDIA, nombre: "Entrada: ya estaba ahí", texto: "Ya estaba ahí, quieto, con su forma verdadera, mirando al rival.", cara: { ojo: "abierto" } });
const ENTRA_MANO = P("Entrada: se pasa la mano", "Se pasa la mano por la cara...", { bD: Bz([1, -43], [5, -50], "abierta", { sobreCara: true }), cara: { ojo: "cerrado" } });
const ENTRA_CARA = P("Entrada: se pone la cara", "...y al bajarla tiene la cara de Laia. Lleva la mano a la espalda.", { bD: Bz([1, -43], [5, -37], "abierta"), cara: { ojo: "abierto" } });
/* Victoria: no celebra. Sopesa la bolsa que le ha robado al rival, sin mirarlo, y se la guarda */
const bolsa = (x: number, y: number) => (g: CanvasRenderingContext2D) => {
  const p = q(x, y);
  g.fillStyle = "#4a3222"; g.fillRect(p[0] - 2, p[1] - 1, 5, 4); g.fillRect(p[0] - 1, p[1] + 3, 3, 1);
  g.fillStyle = "#6b4a2e"; g.fillRect(p[0] - 1, p[1], 3, 2);
  g.fillStyle = "#c9b06a"; g.fillRect(p[0] - 1, p[1] - 2, 3, 1);
};
const VIC_BOLSA = P("Victoria: sopesa la bolsa", "No celebra. Sopesa la bolsa que le ha robado al rival, sin mirarlo.", { bD: Bz([1, -43], [7, -39], "agarre"), cara: { ojo: "entorna" }, efectos: bolsa(8, -38) });
const VIC_BOLSA_B = { ...VIC_BOLSA, nombre: "Victoria: sopesa la bolsa B", bD: Bz([1, -43], [7, -41], "agarre"), efectos: bolsa(8, -40) };
const VIC_GUARDA = P("Victoria: se la guarda", "Se guarda la bolsa en el abrigo y vuelve a quedarse quieto, mirando.", { bD: Bz([1, -43], [3, -36], "puno") });
/* Derrota: lo único que pierde es la compostura, y con ella la cara: de rodillas, se queda con su forma verdadera */
const DERROTA_RODILLA = P("Derrota: de rodillas", "Cae de rodillas, todavía con la cara de Laia.", {
  C: [-2, -16], W: [-1, -25], N: [1, -35], cab: [3, -41], inc: 16, cara: { ojo: "cerrado" },
  bD: Bz([2, -33], [9, -29], "abierta"), bL: Escondida([0, -33], [6, -18]),
  pD: pz([-1, -16], [8, -1], [13, 0]), pL: pz([-3, -16], [-10, -1], [-14, 0], -1), abrigo: [-1, 2], melena: [0, 2],
});
const DERROTA_SIN_CARA = sinCara({ ...DERROTA_RODILLA, nombre: "Derrota: pierde la cara", texto: "Ya no puede sostener la cara de Laia: se queda con su forma verdadera y se mira la mano.", cara: { ojo: "abierto" } });
/* ---------- La estocada a fondo (el Fuerte) y envainar ---------- */
export const ENVAINA: PoseL = {
  nombre: "Envaina",
  texto: "Mete el estoque en la vaina de la cadera, con la hoja hacia atrás y abajo, sin dejar de mirar al rival; la daga, escondida.",
  C: [-1, -25], W: [0, -34], N: [1, -45], cab: [3, -51], inc: 4,
  cara: { ojo: "entorna" },
  bD: { h: [2, -43], c: [3, -35], m: [2, -28], tipo: "agarre", ang: 150, arma: "estoque" },
  bL: Escondida([-1, -43], [4, -27]),
  pD: pz([0, -25], [9, -1], [14, 0]), pL: pz([-2, -25], [-9, -1], [-4, 0], -1),
  vaina: "vacia", abrigo: [1, 1], melena: [1, 0],
};
/* Tiempos del golpe (datos/personajes/laia.ts): impulso en el 8, activo del 13 al 15, total 44 */
export const FUERTE_CLAVES: Clave[] = [
  [0, mezclaL(GUARDIA, RECOGE, 0.5, "Guardia → Recoge")], [2, RECOGE], [7, IMPULSO], [12, A_FONDO], [20, mezclaL(A_FONDO, VUELVE, 0.45, "A fondo → Vuelve")],
  [25, VUELVE], [33, ENVAINA], [36, envainando(ENVAINA, 0.5)], [39, envainando(ENVAINA, 0.12)], [41, mezclaL(envainando(ENVAINA, 0.12), GUARDIA, 0.6, "Envaina → Guardia")],
];
export function fotogramaFuerte(t: number): FotogramaL {
  const pose = enSecuencia(FUERTE_CLAVES, t);
  return { pose, fase: "estocada a fondo", efectos: pose.efectos };
}

/* ---------- Los golpes: claves en los tiempos de sus datos (los ligeros y medios, sin el ritmo lento) ---------- */
const ma = (a: PoseL, b: PoseL, k = 0.5) => mezclaL(a, b, k);
const GOLPES: Partial<Record<IdGolpe, Clave[]>> = {
  ligero: [[0, LIG_ARMA], [4, LIG_DA], [8, LIG_SIGUE], [12, GUARDIA]],
  medio: [[0, MED_ARMA], [6, MED_DA1], [8, MED_RECOGE], [10, MED_DA2], [16, ma(MED_DA2, GUARDIA)], [21, GUARDIA]],
  ligero_abajo: [[0, LA_ARMA], [4, LA_DA], [9, ma(LA_DA, AGACHADO)], [12, AGACHADO]],
  medio_abajo: [[0, MA_ARMA], [8, MA_DA], [14, ma(MA_DA, AGACHADO)], [20, AGACHADO]],
  fuerte_abajo: [[0, FA_ARMA], [6, FA_DESLIZA], [16, FA_PARA], [22, FA_LEVANTA], [29, GUARDIA]],
  ligero_arriba: [[0, LAR_ARMA], [4, LAR_DA], [9, ma(LAR_DA, GUARDIA)], [13, GUARDIA]],
  medio_arriba: [[0, MAR_ARMA], [8, MAR_DA], [12, MAR_SIGUE], [19, ma(MAR_SIGUE, GUARDIA)], [23, GUARDIA]],
  antiaereo: [[0, AA_ECHA], [11, AA_SACA], [14, AA_ARRIBA], [24, AA_ENVAINA], [28, envainando(AA_ENVAINA, 0.5)], [31, envainando(AA_ENVAINA, 0.12)], [34, GUARDIA]],
  carrera: [[0, CA_SALE], [5, CA_TAJO], [16, ma(CA_TAJO, GUARDIA)], [24, GUARDIA]],
  // (28-dic-2026) los dibujos llegan hasta el final del golpe: antes se quedaba parado en la guardia los últimos fotogramas
  medio_carrera: [[0, ZAN_BAJA], [5, ZAN_BARRE], [13, ZAN_RODILLA], [22, ma(ZAN_RODILLA, GUARDIA, 0.6)], [28, GUARDIA]],
  fuerte_carrera: [[0, EP_SACA], [6, EP_SALTA], [13, EP_CLAVA], [22, EP_ARRANCA], [28, ENVAINA], [32, envainando(ENVAINA, 0.5)], [35, envainando(ENVAINA, 0.12)], [39, GUARDIA]],
  burla: [[0, GUARDIA], [6, BUR_LANZA], [34, BUR_COGE], [52, GUARDIA]],
  levantarse: [[0, SENTADO], [6, LEV_BARRE], [16, RODILLA], [22, INCORPORA]],
  // aéreos de Medio
  aire_neutro: [[0, AN_ARMA], [6, AN_TAJO], [13, recupera(AN_TAJO, "Giro aéreo: recoge")], [20, CUMBRE]],
  aire_adelante: [[0, AAD_ARMA], [7, AAD_DA], [12, AAD_SIGUE], [18, CUMBRE]],
  aire_atras: [[0, AAT_ARMA], [6, AAT_PATADA], [11, recupera(AAT_PATADA, "Patada atrás: recoge")], [17, CUMBRE]],
  aire_arriba: [[0, AAR_ARMA], [6, AAR_DA], [11, recupera(AAR_DA, "Tajo aéreo arriba: recoge")], [17, CUMBRE]],
  aire_abajo: [[0, AAB_ARMA], [9, AAB_DA], [16, recupera(AAB_DA, "Puñalada abajo: recoge")], [24, CUMBRE]],
  // Ligero (en ticks de su golpe, 0,75 veces el de Medio) y Fuerte (1,35 veces; con el estoque)
  aire_neutro_l: [[0, ma(CUMBRE, NL, 0.3)], [3, NL], [9, recupera(NL, "Tajo rápido: recoge")], [15, CUMBRE]],
  aire_adelante_l: [[0, ma(CUMBRE, ADL, 0.3)], [3, ADL], [8, recupera(ADL, "Pinchazo: recoge")], [15, CUMBRE]],
  aire_atras_l: [[0, ma(CUMBRE, ATL, 0.3)], [3, ATL], [8, recupera(ATL, "Talonazo: recoge")], [14, CUMBRE]],
  aire_arriba_l: [[0, ma(CUMBRE, ARL, 0.3)], [3, ARL], [8, recupera(ARL, "Corte arriba rápido: recoge")], [14, CUMBRE]],
  aire_abajo_l: [[0, ma(CUMBRE, ABL, 0.3)], [5, ABL], [11, recupera(ABL, "Pinchazo abajo: recoge")], [18, CUMBRE]],
  aire_neutro_f: [[0, NF_SACA], [5, NF_ALZA], [9, NF_GIRA], [14, NF_SIGUE], [20, NF_ENVAINA], [24, NF_MEDIO], [27, NF_CASI], [31, CUMBRE]],
  aire_adelante_f: [[0, ADF_ARMA], [8, ADF_DA], [15, ADF_SIGUE], [21, NF_ENVAINA], [24, NF_MEDIO], [27, NF_CASI], [30, CUMBRE]],
  aire_atras_f: [[0, ATF_ARMA], [7, ATF_GIRA], [13, ma(ATF_GIRA, NF_ENVAINA)], [19, NF_ENVAINA], [22, NF_MEDIO], [25, NF_CASI], [28, CUMBRE]],
  aire_arriba_f: [[0, ARF_ARMA], [7, ARF_DA], [15, ma(ARF_DA, NF_ENVAINA)], [19, NF_ENVAINA], [22, NF_MEDIO], [25, NF_CASI], [28, CUMBRE]],
  aire_abajo_f: [[0, ABF_ARMA], [11, ABF_DA], [20, ma(ABF_DA, NF_ENVAINA)], [28, NF_ENVAINA], [31, NF_MEDIO], [34, NF_CASI], [38, CUMBRE]],
  // especiales
  esp_neutral: [[0, BAL_SACA], [5, BAL_APUNTA], [12, BAL_DISPARA], [19, BAL_GUARDA], [25, GUARDIA]],
  esp_neutral_aire: [[0, con(BAL_SACA, { pD: CUMBRE.pD, pL: CUMBRE.pL })], [5, con(BAL_APUNTA, { pD: CUMBRE.pD, pL: CUMBRE.pL })], [12, con(BAL_DISPARA, { pD: CUMBRE.pD, pL: CUMBRE.pL })], [19, con(BAL_GUARDA, { pD: CUMBRE.pD, pL: CUMBRE.pL })], [25, CUMBRE]],
  esp_lado: [[0, ma(GUARDIA, LEE, 0.6)], [3, LEE], [23, LEE_MARCA], [32, GUARDIA]],
  esp_k_contra: [[0, CONTRA_APARECE], [4, CONTRA_DA], [10, ma(CONTRA_DA, GUARDIA)], [18, GUARDIA]],
  esp_arriba: [[0, CIELO_ARMA], [5, CIELO_SUBE], [16, CIELO_GIRA], [24, envainando(CIELO_GIRA, 0.5)], [28, envainando(CIELO_GIRA, 0.12)], [32, CUMBRE]],
  esp_abajo: [[0, ma(GUARDIA, ESC_ENVUELVE)], [4, ESC_ENVUELVE], [12, ESC_AGAZAPA], [18, ma(ESC_AGAZAPA, GUARDIA)]],
  // agarres
  agarre: [[0, ma(GUARDIA, AGA_ALCANZA)], [5, AGA_ALCANZA], [12, AGA_FALLA], [24, GUARDIA]],
  lanzar_adelante: [[0, SUJETA], [7, LZ_ADE], [16, GUARDIA]],
  lanzar_atras: [[0, SUJETA], [5, LZ_ATR_A], [10, LZ_ATR_B], [20, GUARDIA]],
  lanzar_arriba: [[0, SUJETA], [7, LZ_ARR], [16, GUARDIA]],
  lanzar_abajo: [[0, SUJETA], [8, LZ_ABA], [20, GUARDIA]],
  agarre_ligero: [[0, SUJETA], [4, ROBA], [10, ROBA_GUARDA], [15, GUARDIA]],
  agarre_medio: [[0, SUJETA], [6, RODILLAZO], [14, GUARDIA]],
  agarre_fuerte: [[0, SUJETA], [12, POMO], [24, GUARDIA]],
  agarre_especial: [[0, SUJETA], [6, TOCA_CARA], [13, CAMBIA], [26, GUARDIA]],
};
/* Las versiones de Ligero (_l) y Fuerte (_f) de los aéreos duran 0,75 y 1,35 veces la de Medio (sim/aereos.ts) */
const AEREOS = new Set(["neutro", "adelante", "atras", "arriba", "abajo"]);

/* ---------- Todas las poses, por grupos (hoja de revisión y textos del PDF) ---------- */
export const POSES_LAIA: Record<string, PoseL[]> = {
  "Reposo y desplazamiento": [GUARDIA, GUARDIA_B, FILO, andar(0), andar(0.25), andar(0.5), andar(0.75), correr(0), correr(0.25), correr(0.5), correr(0.75), ARRANCA, DERRAPE, GIRO_MIRA, PIVOTE, GIRO_LLEGA, ASIENTA],
  "Aire": [AGACHADO, IMPULSO_S, SUBE, CUMBRE, CAE, CAE_RAPIDA, ATERRIZA, SALTO_PARED, ESQUIVA_AIRE, INDEFENSO_A, INDEFENSO_B],
  "Golpes de suelo": [LIG_ARMA, LIG_DA, LIG_SIGUE, MED_ARMA, MED_DA1, MED_DA2, LA_ARMA, LA_DA, MA_ARMA, MA_DA, FA_ARMA, FA_DESLIZA, LAR_ARMA, LAR_DA, MAR_ARMA, MAR_DA, MAR_SIGUE, AA_ECHA, AA_SACA, AA_ARRIBA, AA_ENVAINA, CA_TAJO, ZAN_BAJA, ZAN_BARRE, EP_SACA, EP_SALTA, EP_CLAVA, EP_ARRANCA, BUR_LANZA, BUR_COGE, LEV_BARRE],
  "Aéreos": [AN_ARMA, AN_TAJO, AAD_ARMA, AAD_DA, AAD_SIGUE, AAT_ARMA, AAT_PATADA, AAR_ARMA, AAR_DA, AAB_ARMA, AAB_DA],
  "Aéreos de Ligero": [NL, ADL, ATL, ARL, ABL],
  "Aéreos de Fuerte (con el estoque)": [NF_SACA, NF_ALZA, NF_GIRA, NF_SIGUE, NF_ENVAINA, NF_MEDIO, NF_CASI, ADF_ARMA, ADF_DA, ATF_ARMA, ATF_GIRA, ARF_ARMA, ARF_DA, ABF_ARMA, ABF_DA],
  "Especiales": [BAL_SACA, BAL_APUNTA, BAL_DISPARA, BAL_GUARDA, LEE, LEE_MARCA, CONTRA_APARECE, CONTRA_DA, CIELO_ARMA, CIELO_SUBE, CIELO_GIRA, ESC_ENVUELVE, ESC_AGAZAPA, DEF_DESAPARECE, DEF_PUN_A, DEF_PUN_B],
  "Estocada a fondo": [RECOGE, IMPULSO, A_FONDO, VUELVE, ENVAINA, envainando(ENVAINA, 0.5), envainando(ENVAINA, 0.12)],
  "Agarres": [AGA_ALCANZA, AGA_FALLA, SUJETA, LZ_ADE, LZ_ATR_A, LZ_ATR_B, LZ_ARR, LZ_ABA, ROBA, ROBA_GUARDA, TOCA_CARA, CAMBIA, RODILLAZO, POMO],
  "Defensa y reacciones": [CUBRE, ROTA_A, ROTA_B, RUEDA, GOLPEADO, GOLPEADO_ESPALDA, DESPEDIDO_A, DESPEDIDO_B, DESPEDIDO_ESPALDA, TUMBADO, SENTADO, RODILLA, RECOMPONE, TRASTABILLA, AGARRADO_A, AGARRADO_B, AGARRADO_C, ATRAPADO_A, PARADO],
  "Bordes y partida": [COLGADO_A, COLGADO_B, TREPA, ENTRA_SIN_CARA, ENTRA_MANO, sinCara(ENTRA_MANO), ENTRA_CARA, VIC_BOLSA, VIC_GUARDA, DERROTA_RODILLA, DERROTA_SIN_CARA],
};

/* ---------- Estado anterior (los dibujos de paso) y lado del último golpe recibido ---------- */
const previos = new WeakMap<Luchador, { estado: string; anterior: string }>();
export function anotarEstadoL(l: Luchador): void {
  const a = previos.get(l);
  if (!a) previos.set(l, { estado: l.estado, anterior: "" });
  else if (a.estado !== l.estado) { a.anterior = a.estado; a.estado = l.estado; }
}
const anterior = (l: Luchador) => previos.get(l)?.anterior ?? "";
const empujes = new WeakMap<Luchador, number>();
function golpeRecibido(l: Luchador): { atras: boolean; leve: boolean } {
  const vx = l.ix || l.vx, lado = Math.sign(vx) || -l.dir;
  if (l.t <= 1) empujes.set(l, lado * l.dir);
  return { atras: (empujes.get(l) ?? -1) > 0, leve: l.aturdido < 16 };
}
/* La pose libre del salto según la velocidad vertical */
/* (28-dic-2026) continua con la velocidad: de subir a la cumbre y de la cumbre a caer, en vez de tres escalones */
const poseAire = (vy: number): PoseL => {
  const k = Math.round(Math.max(0, Math.min(1, Math.abs(vy) / 3)) * 8) / 8;
  return k === 0 ? CUMBRE : mezclaL(CUMBRE, vy < 0 ? SUBE : CAE, k, vy < 0 ? "Sube" : "Cae");
};

/* ---------- Qué dibujo toca ---------- */
export function dibujoLaia(l: Luchador, _golpe: Golpe | null, fase: (ciclo: number) => number): DibujoL | null {
  const vy = l.vy / 100;
  if (l.estado === "ataque" && l.golpe) {
    const t = l.golpeT;
    let id = l.golpe as string;
    // Forma ajena: en el juego los golpes copiados se dibujan con el arte del rival (arte/laia-arte.ts); aquí, por si
    // acaso, con el suyo propio equivalente
    const copia = /^esp_k_f\d_(.+)$/.exec(id);
    if (copia) id = copia[1];
    if (id === "fuerte") return { f: fotogramaFuerte(t) };
    // la definitiva: desaparece, aparece detrás, puñaladas alternas y remata desenvainando a fondo
    if (id === "definitiva") {
      if (t < 12) return F(DEF_DESAPARECE);
      if (t < 18) return F(ESC_AGAZAPA);
      if (t < 24) return F(CONTRA_APARECE);
      if (t < 54) return F(Math.floor((t - 24) / 3) % 2 ? DEF_PUN_B : DEF_PUN_A);
      if (t < 60) return F(AA_ECHA);
      if (t < 70) return F(A_FONDO);
      if (t < 76) return F(VUELVE);
      if (t < 79) return F(ENVAINA);
      if (t < 82) return F(envainando(ENVAINA, 0.5));
      return F(envainando(ENVAINA, 0.12));
    }
    // aéreos de Ligero y Fuerte: los suyos propios; si faltara alguno, el de Medio a su tiempo
    const aereo = /^aire_(\w+?)_(l|f)$/.exec(id);
    // el tiempo del dibujo con decimales: los golpes a su ritmo lento (datos/ritmo.ts) redondeado hacia abajo repetían un
    // fotograma de cada tres (28-dic-2026); así cada fotograma avanza un poco
    let claves = GOLPES[id as IdGolpe], tt = l.golpe && GOLPES_LENTOS.has(l.golpe) ? t / RITMO_LENTO : t;
    if (!claves && aereo && AEREOS.has(aereo[1])) { claves = GOLPES[`aire_${aereo[1]}` as IdGolpe]; tt = t / (aereo[2] === "l" ? 0.75 : 1.35); }
    else if (copia) tt = t;
    if (!claves) return F(GUARDIA);
    let pose = enSecuencia(claves, tt);
    // el arranque parte de la pose en que estaba (de pie o en el aire), sin saltar de golpe a la preparación
    if (tt < 3 && !copia) pose = mezclaL(l.suelo >= 0 ? GUARDIA : poseAire(vy), pose, (tt + 1) / 3.5, pose.nombre);
    // el giro aéreo da una vuelta entera mientras corta
    if (id === "aire_neutro" && tt >= 6 && tt < 13) return F(pose, pose.efectos, ((tt - 6) / 7) * Math.PI * 2);
    // acabadas sus claves, un aéreo no se queda clavado en la última: pasa poco a poco a la pose de vuelo que toca por cómo
    // sube o cae (si no, quedaban 15-20 fotogramas idénticos hasta aterrizar)
    const ultima = claves[claves.length - 1][0];
    if (l.suelo < 0 && tt > ultima) return F(mezclaL(pose, poseAire(vy), Math.min(1, Math.round(((tt - ultima) / 8) * 8) / 8), pose.nombre));
    return F(pose);
  }
  switch (l.estado) {
    case "quieto": {
      if (l.t < 4 && (anterior(l) === "agachado" || anterior(l) === "aterrizaje")) return F(ma(AGACHADO, GUARDIA, 0.6));
      if (anterior(l) === "aturdido" && l.t < 10) return F(l.t < 2 ? ma(GOLPEADO, RECOMPONE) : l.t < 8 ? RECOMPONE : ma(RECOMPONE, GUARDIA));
      if (anterior(l) === "correr" && l.t < 12) return F(l.t < 2 ? ma(correr(0.5), DERRAPE) : l.t < 6 ? DERRAPE : ma(DERRAPE, ASIENTA, (l.t - 6) / 6));
      if (l.t < 4 && anterior(l) === "girar") return F(ASIENTA);
      // deja de andar: el peso se le va un poco más allá y vuelve
      if (anterior(l) === "caminar" && l.t < 10) return F(tronco(GUARDIA, Math.round(Math.sin((l.t / 10) * Math.PI) * 1.5), Math.round(Math.sin((l.t / 10) * Math.PI))));
      // tras un golpe se asienta en un instante (frío: casi nada), en vez de quedarse clavado de golpe
      if (anterior(l) === "ataque" && l.t < 8) return F(tronco(GUARDIA, Math.round(Math.sin((l.t / 8) * Math.PI)), 0));
      return F(reposo(l.t));
    }
    case "caminar": {
      // hacia atrás (sin dejar de encarar) el ciclo va al revés, si no los pies avanzan mientras el cuerpo retrocede
      const f = fase(CICLO_ANDAR), p = andar(l.vx * l.dir < 0 ? 1 - f : f);
      // el primer paso sale de la guardia
      if (l.t < 8 && anterior(l) !== "correr") return F(mezclaL(GUARDIA, p, Math.round(((l.t + 1) / 8) * 4) / 4));
      return F(p);
    }
    case "correr": return F(l.t < 5 ? ma(ARRANCA, correr(fase(CICLO_CORRER)), l.t / 5) : correr(fase(CICLO_CORRER)));
    case "girar": return F(l.t < 3 ? GIRO_MIRA : l.t < 5 ? PIVOTE : l.t < 7 ? GIRO_LLEGA : ma(GIRO_LLEGA, GUARDIA), undefined, 0, l.t >= 5);
    case "agachado": return F(l.t < 2 && ["quieto", "caminar", "correr"].includes(anterior(l)) ? ma(GUARDIA, AGACHADO) : AGACHADO);
    case "presalto": return F(IMPULSO_S);
    case "aterrizaje": return F(l.t < 3 ? ATERRIZA : AGACHADO);
    case "aire": {
      if (l.pared !== 0 && l.t < 12) return F(SALTO_PARED);
      // el doble salto: una voltereta hacia delante
      if (l.saltosUsados > 0 && l.t < 14) return voltereta(l.t);
      if (l.caidaRapida) return F(CAE_RAPIDA);
      // en el aire el abrigo ondea con el viento (la melena ya ondea con su onda)
      const pa = poseAire(vy), ab = pa.abrigo ?? [0, 0];
      return F({ ...pa, abrigo: [ab[0] + Math.round(Math.sin(l.t * 0.45) * 1.2), ab[1] + Math.round(Math.cos(l.t * 0.45) * 1.2)] });
    }
    case "esquivaAire": return F(ESQUIVA_AIRE);
    case "borde": return F(l.t < 3 ? mover(COLGADO_A, 0, 2) : ciclo([[0, COLGADO_A], [14, COLGADO_B]], 28, l.t));
    case "subirBorde": return F(l.t < 8 ? TREPA : l.t < 13 ? RODILLA : INCORPORA);
    case "agarrando": return F(SUJETA);
    case "guardia": return F(l.aturdido > 0 ? CUBRE_GOLPE : tronco(CUBRE, (l.t >> 2) & 1 ? 1 : 0, 0));
    case "guardiaRota": return F(Math.floor(l.t / 14) % 2 ? ROTA_B : ROTA_A);
    // se agacha de golpe y vuelve, con la melena que sigue al cuerpo (no una pose quieta)
    case "esquiva": return F(l.t < 3 ? mezclaL(GUARDIA, AGAZAPA, (l.t + 1) / 3) : { ...AGAZAPA, melena: [Math.round(Math.sin(l.t * 0.6) * 2), 2 - Math.min(2, l.t >> 2)] });
    // rueda: el sprite gira entero; dentro, la melena y el abrigo dan vueltas con retraso (no una pose fija que gira)
    case "rodar": {
      // se agacha, se enrolla y rueda (su propio giro, alrededor del ovillo apoyado en el suelo, con la cabeza en el borde)
      // y se despliega; hacia atrás, al revés
      const sentido = Math.sign(l.vx) === l.dir || l.vx === 0 ? 1 : -1, t = l.t;
      if (t < 3) return F(mezclaL(AGACHADO, rueda(t), (t + 1) / 3));
      if (t < 16) return { ...F(rueda(t)), rueda: { ang: sentido * giroSuave((t - 3) / 13), c: CENTRO_RUEDA } };
      return F(mezclaL(rueda(t), AGACHADO, Math.min(1, (t - 15) / 4)));
    }
    case "aturdido": {
      const { atras, leve } = golpeRecibido(l);
      // un golpe fuerte le hace perder la cara un instante: asoma su forma verdadera
      const cara = (p: PoseL) => (!leve && l.t < 4 ? sinCara(p) : p);
      if (l.suelo >= 0 && !l.volteo) return F(cara(atras ? GOLPEADO_ESPALDA : leve ? GOLPEADO_LEVE : GOLPEADO));
      if (atras) return F(cara(DESPEDIDO_ESPALDA));
      return F(cara(Math.floor(l.t / 5) % 2 ? DESPEDIDO_B : DESPEDIDO_A));
    }
    case "tumbado": return F(TUMBADO, undefined, 0, (empujes.get(l) ?? -1) > 0);
    case "levantar": return F(l.t < 4 ? SENTADO : l.t < 12 ? RODILLA : INCORPORA);
    case "tech": return l.t < 8 ? { ...F(rueda(l.t * 2)), rueda: { ang: giroSuave(l.t / 8), c: CENTRO_RUEDA } } : F(mezclaL(RUEDA, INCORPORA, Math.min(1, (l.t - 7) / 4)));
    case "rebote": return F(TRASTABILLA);
    case "agarrado": return F(ciclo([[0, AGARRADO_A], [8, AGARRADO_B], [16, AGARRADO_A], [22, AGARRADO_C], [30, AGARRADO_A]], 34, l.t));
    case "paralizado": return F(PARADO);
    case "reaparicion": return F(GUARDIA);
    case "ko": return F(sinCara(Math.floor(l.t / 5) % 2 ? DESPEDIDO_B : DESPEDIDO_A));
    case "indefenso": return F(ciclo([[0, INDEFENSO_A], [6, INDEFENSO_B]], 12, l.t));
    default: return F(GUARDIA);
  }
}
/* La inercia (28-dic-2026, como en Darian): la melena y el abrigo siguen al cuerpo con retraso en el mundo, así que al
   arrancar se quedan atrás y al frenar se le van por delante y vuelven; y al cambiar de estado (empezar o acabar un golpe,
   agacharse, aterrizar) el primer fotograma sale de la pose de antes. En los giros y volteretas no (va girado) */
interface InerciaL { reloj: number; melena: number; abrigo: number; clave: string; prev: PoseL | null; libre: boolean; onda: number }
const inercias = new WeakMap<Luchador, InerciaL>();
const SIN_PASO = new Set(["tumbado", "rodar", "tech", "girar", "ko", "reaparicion", "aturdido", "guardia", "guardiaRota", "esquiva", "esquivaAire"]);
export function conInercia(l: Luchador, d: DibujoL, reloj: number): DibujoL {
  const p = d.f.pose, libre = !d.giro && !d.espejo && !d.rueda;
  let s = inercias.get(l);
  const melM = (p.melena?.[0] ?? 0) * l.dir - l.vx / 140, abrM = (p.abrigo?.[0] ?? 0) * l.dir - l.vx / 170;
  if (!s) { s = { reloj, melena: melM, abrigo: abrM, clave: "", prev: null, libre, onda: 0 }; inercias.set(l, s); }
  let out = p;
  if (s.reloj !== reloj) {
    if (libre && s.libre) { s.melena += (melM - s.melena) * 0.3; s.abrigo += (abrM - s.abrigo) * 0.24; }
    else { s.melena = melM; s.abrigo = abrM; }
    // la onda de la melena corre más deprisa cuanto más deprisa va: despacio en reposo, viva corriendo y en el aire
    const v = Math.hypot(l.vx, l.vy) / 100;
    s.onda += 0.06 + Math.min(0.3, v * 0.07);
    s.reloj = reloj;
  }
  out = { ...out, ondula: s.onda };
  if (libre) {
    const lim = (v: number, n: number) => Math.max(-n, Math.min(n, v));
    out = { ...out, melena: [lim(Math.round(s.melena * l.dir), 16), p.melena?.[1] ?? 0], abrigo: [lim(Math.round(s.abrigo * l.dir), 10), p.abrigo?.[1] ?? 0] };
  }
  // el paso desde la pose de antes al cambiar de estado
  const clave = `${l.estado}|${l.golpe ?? ""}|${l.golpeN}`;
  const base = out;
  if (clave !== s.clave && s.prev && libre && !SIN_PASO.has(l.estado)) out = { ...mezclaL(s.prev, out, 0.5, out.nombre), efectos: out.efectos, fondo: out.fondo };
  s.clave = clave; s.prev = libre ? base : null; s.libre = libre;
  return out === p ? d : { ...d, f: { ...d.f, pose: out } };
}
/* La trampa de Torvrena: tira del pie */
export function dibujoAtrapadoL(t: number): DibujoL { return F(ciclo([[0, ATRAPADO_A], [10, ATRAPADO_B]], 20, t)); }
/* Entrada, victoria y derrota (con su propio reloj) */
export function dibujoEntradaL(t: number): DibujoL | null {
  if (t < 0) return null;
  if (t < 44) return F(tronco(ENTRA_SIN_CARA, 0, respiro(t, 120)));
  if (t < 48) return F(sinCara(ma(ENTRA_SIN_CARA, ENTRA_MANO)));
  if (t < 56) return F(sinCara(ENTRA_MANO));
  if (t < 62) return F(ENTRA_MANO);
  if (t < 66) return F(ma(ENTRA_MANO, ENTRA_CARA));
  if (t < 84) return F(ENTRA_CARA);
  if (t < 90) return F(ma(ENTRA_CARA, GUARDIA));
  return null;
}
export function dibujoVictoriaL(t: number): DibujoL {
  if (t < 48) return F(((t >> 3) & 1) ? VIC_BOLSA_B : VIC_BOLSA);
  if (t < 52) return F(ma(VIC_BOLSA, VIC_GUARDA));
  if (t < 70) return F(VIC_GUARDA);
  if (t < 74) return F(ma(VIC_GUARDA, GUARDIA));
  return F(tronco(GUARDIA, 0, respiro(t, 120)));
}
export function dibujoDerrotaL(t: number): DibujoL {
  if (t < 4) return F(ma(GUARDIA, DERROTA_RODILLA));
  if (t < 24) return F(DERROTA_RODILLA);
  return F(tronco(DERROTA_SIN_CARA, 0, respiro(t, 90)));
}
export { GUARDIA as GUARDIA_LAIA };
/* La cara que se le rompe al cambiar de forma (al empezar y al acabar la burla con la forma del rival) */
export const dibujoCambioL = (): DibujoL => F(CAMBIA);
