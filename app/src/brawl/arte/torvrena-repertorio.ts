/* Brawl: el repertorio de Torvrena en el estilo nuevo (docs/brawl/torvrena-animacion.md), más allá del fuerte, el
   arpón de caza, el reposo y el desplazamiento (arte/torvrena-fuerte.ts). Cada dibujo es una pose de cuerpo entero
   descrita con sus puntos (cadera C, cintura W, cuello N, brazos, piernas, cabeza, hachuela...) y dibujada con las
   mismas piezas que el fuerte, que es la animación de referencia. Coordenadas en píxeles desde los pies, mirando a la
   derecha. Brazo izquierdo (L): el libre, lejano a la cámara. Brazo derecho (D): el de la hachuela, cercano. */
import type { Golpe, IdGolpe, Luchador } from "../sim/tipos.ts";
import { tiempoDibujo } from "../datos/ritmo.ts";
import {
  CICLO_CORRER, arco, arponEnMano, bocanada, brazo, cabeza, colaGata, coleta, falda, fantasmas, hachuelaEnMano, humo, humoQueSube,
  muslosFalda, pieCarrera, pierna, piernaIK, polvo, q, rayas, sum, torso, usarPaleta,
} from "./torvrena-fuerte.ts";
import type { Cara, Concepto, Muslo, TipoMano, V, Vista, VistaCabeza } from "./torvrena-fuerte.ts";
import { efectosAtaqueT } from "./torvrena-efectos.ts";
import type { PuntosT } from "./torvrena-efectos.ts";

/* ---------- La pose ---------- */

export interface Brazo { h: V; c: V; m: V; tipo?: TipoMano; ang?: number; cerca?: boolean }
export interface Pierna { cad: V; rod?: V; tob: V; punta?: V }
export interface Pose {
  nombre: string;
  texto: string;
  C: V; W: V; N: V; vista: Vista;
  cab: V; inc?: number; vcab?: VistaCabeza; cara?: Cara;
  bL: Brazo; bD: Brazo;
  /* hachuela: ángulo en grados; por defecto en la mano derecha. detras: se dibuja antes que el cuerpo (al hombro) */
  hacha?: { ang: number; m?: V; largo?: number; detras?: boolean } | false;
  pL: Pierna; pD: Pierna;
  falda?: { vuelo?: V; caida?: V; largo?: number; norm?: boolean };   // norm: muslos normalizados (piernas cruzadas)
  cola?: [number, number, number, number, number];
  coletas?: [number, number, number, number, number][];   // [x, y (sin uso: nacen de la cabeza), ángulo, curva, largo]
  arpon?: { ang: number; mano?: "L" | "D"; m?: V };
  /* orden: el brazo izquierdo por delante del cuerpo (pecho hacia la cámara) o detrás (por defecto); el derecho
     detrás del torso (por defecto delante); la cabeza encima de los brazos */
  orden?: { bL?: "detras" | "delante"; bD?: "detras" | "delante"; cabezaEncima?: boolean };
  /* estela de la hoja: un arco por donde pasó el filo desde la pose clave anterior (lo pone la secuencia del golpe) */
  /* true: por el camino más corto; "horario": por encima y hacia delante (hachazos de arriba abajo); "antihorario": al revés */
  estela?: boolean | "horario" | "antihorario";
  fondo?: (g: CanvasRenderingContext2D) => void;
  efectos?: (g: CanvasRenderingContext2D) => void;
  dx?: number;
}
const Pq = (p: V): V => q(p[0], p[1]);
const rad = (gr: number) => (gr * Math.PI) / 180;

function dibujarPierna(g: CanvasRenderingContext2D, p: Pierna, cerca: boolean): Muslo {
  const cad = Pq(p.cad), tob = Pq(p.tob), punta = p.punta ? Pq(p.punta) : sum(tob, [6, 2]);
  if (p.rod) { pierna(g, cad, Pq(p.rod), tob, punta, cerca); return { cad, rod: Pq(p.rod) }; }
  return { cad, rod: piernaIK(g, cad, tob, punta, cerca) };
}
function dibujarBrazo(g: CanvasRenderingContext2D, b: Brazo, cerca: boolean): void {
  brazo(g, Pq(b.h), Pq(b.c), Pq(b.m), b.cerca ?? cerca, b.tipo ?? "puno", b.ang !== undefined ? rad(b.ang) : undefined);
}
function dibujarHacha(g: CanvasRenderingContext2D, p: Pose): void {
  if (p.hacha === false) return;
  const h = p.hacha ?? { ang: p.bD.ang ?? -120 };
  hachuelaEnMano(g, Pq(h.m ?? p.bD.m), rad(h.ang), h.largo ?? 15);
}
function dibujarArpon(g: CanvasRenderingContext2D, p: Pose, mano: "L" | "D"): void {
  if (!p.arpon || (p.arpon.mano ?? "L") !== mano) return;
  arponEnMano(g, Pq(p.arpon.m ?? (mano === "L" ? p.bL.m : p.bD.m)), p.arpon.ang);
}

export function pintarPose(g: CanvasRenderingContext2D, p: Pose): void {
  const o = p.orden ?? {};
  const hachaDetras = p.hacha && p.hacha.detras;
  if (hachaDetras) dibujarHacha(g, p);
  if (o.bL !== "delante") { dibujarBrazo(g, p.bL, false); dibujarArpon(g, p, "L"); }
  if (o.bD === "detras") { if (!hachaDetras) dibujarHacha(g, p); dibujarBrazo(g, p.bD, true); dibujarArpon(g, p, "D"); }
  // las coletas nacen siempre de la cabeza (detrás de la oreja, giradas con ella): de cada pose se toma su caída
  // (ángulo, curva y largo), no la posición, para que nunca se queden flotando donde estaba la cabeza en otra pose
  {
    const inc = p.inc ?? 0, cs = Math.cos(inc), sn = Math.sin(inc);
    const raices: V[] = p.vista === "perfil" ? [[-6, -9], [-4, -7]] : [[-5, -10], [-2, -8]];
    (p.coletas ?? [[0, 0, 105, -3, 16], [0, 0, 96, -3, 15]]).forEach(([, , a, c, l], i) => {
      const [ox, oy] = raices[Math.min(i, 1)];
      coleta(g, q(p.cab[0] + ox * cs - oy * sn, p.cab[1] + ox * sn + oy * cs), a, c, l);
    });
  }
  { const [x, y, a, c1, c2] = p.cola ?? [-6, -22, 150, 6, 15]; colaGata(g, q(x, y), a, c1, c2); }
  const mL = dibujarPierna(g, p.pL, false), mD = dibujarPierna(g, p.pD, true);
  const f = p.falda ?? {};
  // la falda se apoya en los muslos de verdad (la rodilla nunca la atraviesa); los normalizados solo si se piden,
  // para piernas que se cruzan al dar un paso
  falda(g, p.vista, Pq(p.W), Pq(p.C), f.norm === true ? muslosFalda(mL, mD) : [mL, mD], { vuelo: f.vuelo, caida: f.caida, largo: f.largo });
  torso(g, p.vista, Pq(p.N), Pq(p.W), Pq(p.C));
  const cab = () => cabeza(g, Pq(p.cab), p.inc ?? 0, p.vcab ?? (p.vista === "perfil" ? "perfil" : p.vista === "espalda" || p.vista === "tresEspalda" ? "perfil" : "tres"), p.cara ?? { ojos: "entornados" }, Pq(p.N));
  if (!o.cabezaEncima) cab();
  if (o.bL === "delante") { dibujarBrazo(g, p.bL, true); dibujarArpon(g, p, "L"); }
  if (o.bD !== "detras") { if (!hachaDetras) dibujarHacha(g, p); dibujarBrazo(g, p.bD, true); dibujarArpon(g, p, "D"); }
  if (o.cabezaEncima) cab();
}
export function concepto(p: Pose): Concepto {
  return { nombre: p.nombre, texto: p.texto, cuerpo: (g) => pintarPose(g, p), fondo: p.fondo, efectos: p.efectos, dx: p.dx, mano: p.bL.m };
}

/* Poses a partir de otra: cambia solo lo que se da */
const con = (b: Pose, c: Partial<Pose>): Pose => ({ ...b, ...c });
/* Mover una pose entera (para subirla o bajarla en el aire sin redibujarla) */
function mover(p: Pose, dx: number, dy: number): Pose {
  const m = (v: V): V => [v[0] + dx, v[1] + dy];
  const mb = (b: Brazo): Brazo => ({ ...b, h: m(b.h), c: m(b.c), m: m(b.m) });
  const mp = (x: Pierna): Pierna => ({ cad: m(x.cad), rod: x.rod && m(x.rod), tob: m(x.tob), punta: x.punta && m(x.punta) });
  return {
    ...p, C: m(p.C), W: m(p.W), N: m(p.N), cab: m(p.cab), bL: mb(p.bL), bD: mb(p.bD), pL: mp(p.pL), pD: mp(p.pD),
    hacha: p.hacha ? { ...p.hacha, m: p.hacha.m && m(p.hacha.m) } : p.hacha,
    cola: p.cola && [p.cola[0] + dx, p.cola[1] + dy, p.cola[2], p.cola[3], p.cola[4]],
    coletas: p.coletas?.map(([x, y, a, c, l]) => [x + dx, y + dy, a, c, l] as [number, number, number, number, number]),
  };
}

/* ---------- Vida en las poses sostenidas ----------
   Variantes de una pose para la respiración, el esfuerzo y el movimiento secundario. Se guardan (una por pose y
   desplazamiento): así no se crean objetos nuevos en cada fotograma y la mezcla, que también guarda por pose, no crece. */
const variantes = new Map<Pose, Map<string, Pose>>();
function variante(p: Pose, clave: string, hacer: () => Pose): Pose {
  let m = variantes.get(p);
  if (!m) { m = new Map(); variantes.set(p, m); }
  let v = m.get(clave);
  if (!v) { v = hacer(); m.set(clave, v); }
  return v;
}
/* El tronco de arriba (cuello, cabeza, brazos y hachuela) se desplaza dx, dy y la cintura la mitad; la cadera y las
   piernas no se mueven. manosFijas: las manos se quedan donde están (agarradas a algo) y solo se mueven hombros y codos. */
function tronco(p: Pose, dx: number, dy: number, manosFijas = false): Pose {
  if (!dx && !dy) return p;
  return variante(p, `t${dx},${dy},${manosFijas}`, () => {
    const m = (v: V): V => [v[0] + dx, v[1] + dy];
    const mb = (b: Brazo): Brazo => ({ ...b, h: m(b.h), c: manosFijas ? [b.c[0] + Math.round(dx / 2), b.c[1] + Math.round(dy / 2)] : m(b.c), m: manosFijas ? b.m : m(b.m) });
    return {
      ...p, W: [p.W[0] + Math.round(dx / 2), p.W[1] + Math.round(dy / 2)], N: m(p.N), cab: m(p.cab), bL: mb(p.bL), bD: mb(p.bD),
      hacha: p.hacha && !manosFijas ? { ...p.hacha, m: p.hacha.m && m(p.hacha.m) } : p.hacha,
      arpon: p.arpon && p.arpon.m && !manosFijas ? { ...p.arpon, m: m(p.arpon.m) } : p.arpon,
    };
  });
}
/* Todo el cuerpo baja dy salvo las manos, que siguen agarradas (colgada del borde: el tirón al agarrarse) */
function cuelga(p: Pose, dy: number): Pose {
  if (!dy) return p;
  return variante(p, `c${dy}`, () => {
    const m = (v: V): V => [v[0], v[1] + dy];
    const mb = (b: Brazo): Brazo => ({ ...b, h: m(b.h), c: [b.c[0], b.c[1] + Math.round(dy / 2)] });
    const mp = (x: Pierna): Pierna => ({ cad: m(x.cad), rod: x.rod && m(x.rod), tob: m(x.tob), punta: x.punta && m(x.punta) });
    return { ...p, C: m(p.C), W: m(p.W), N: m(p.N), cab: m(p.cab), bL: mb(p.bL), bD: mb(p.bD), pL: mp(p.pL), pD: mp(p.pD), cola: p.cola && [p.cola[0], p.cola[1] + dy, p.cola[2], p.cola[3], p.cola[4]] };
  });
}
/* Cola y coletas giradas unos grados (el movimiento secundario de una pose sostenida) */
function secundario(p: Pose, dCola: number, dColetas = 0): Pose {
  if (!dCola && !dColetas) return p;
  return variante(p, `s${dCola},${dColetas}`, () => {
    const c = p.cola ?? [-6, -22, 150, 6, 15];
    const cs = p.coletas ?? [[0, 0, 105, -3, 16], [0, 0, 96, -3, 15]];
    return { ...p, cola: [c[0], c[1], c[2] + dCola, c[3], c[4]], coletas: cs.map(([x, y, a, k, l]) => [x, y, a + dColetas, k, l] as [number, number, number, number, number]) };
  });
}
/* Respiración en escalones de un píxel (como el reposo): de 0 a amp y vuelta a lo largo de un ciclo */
function respiro(t: number, periodo: number, amp = 1): number {
  return Math.round((0.5 - 0.5 * Math.cos(((t % periodo) / periodo) * Math.PI * 2)) * amp);
}
/* Un ciclo de poses sostenidas con un dibujo intermedio entre cada dos: [desde, pose]; el último tramo vuelve al primero */
function ciclo(claves: [number, Pose][], periodo: number, t: number): Pose {
  const x = ((t % periodo) + periodo) % periodo;
  let i = 0;
  for (let k = 0; k < claves.length; k++) if (x >= claves[k][0]) i = k;
  const A = claves[i][1], fin = i + 1 < claves.length ? claves[i + 1][0] : periodo, B = claves[(i + 1) % claves.length][1];
  return x === fin - 1 && A !== B ? mezcla(A, B, 0.5) : A;
}

/* ---------- La guardia (la pose base: el reposo de arte/torvrena-fuerte.ts) ---------- */

const GUARDIA: Pose = {
  nombre: "Guardia", texto: "La pose base: plantada, la hachuela al hombro y la mano en la cadera.",
  C: [-1, -24], W: [-1, -33], N: [-2, -45], vista: "tres", cab: [-3, -48], inc: -0.1,
  bL: { h: [8, -43], c: [14, -35], m: [8, -29] },
  bD: { h: [-11, -42], c: [-15, -32], m: [-13, -43], tipo: "agarre", ang: -120 },
  hacha: { ang: -120, detras: true },
  pL: { cad: [3, -24], rod: [6, -12], tob: [8, -3], punta: [14, -1] },
  pD: { cad: [-5, -24], rod: [-7, -12], tob: [-8, -3], punta: [-2, -1] },
  falda: { vuelo: [1, 0], norm: false },
};

/* ---------- Agacharse, saltar, en el aire y aterrizar ---------- */

const AGACHADA: Pose = {
  nombre: "Agachada", texto: "En cuclillas, pesada y encorvada hacia delante, con las rodillas bien abiertas, la hachuela al hombro y la mano libre apoyada en la rodilla.",
  C: [-1, -13], W: [2, -22], N: [5, -32], vista: "tres", cab: [6, -35], inc: 0.1, cara: { ojos: "atentos" },
  bL: { h: [14, -31], c: [18, -23], m: [14, -15] },
  bD: { h: [-4, -30], c: [-8, -20], m: [-6, -31], tipo: "agarre", ang: -125 },
  hacha: { ang: -125, detras: true },
  pL: { cad: [3, -13], rod: [14, -10], tob: [10, -3], punta: [16, -1] },
  pD: { cad: [-5, -13], rod: [-11, -6], tob: [-9, -3], punta: [-3, -1] },
  coletas: [[-4, -49, 100, -3, 15], [-1, -47, 92, -3, 14]], cola: [-6, -11, 165, 6, 12],
  falda: { vuelo: [0, 1] },
};
const IMPULSO: Pose = {
  ...AGACHADA, nombre: "Impulso", texto: "Se encoge para saltar: el peso cae en las piernas, el tronco se inclina, la mano libre baja para impulsar y las coletas se quedan arriba un instante.",
  C: [-1, -17], W: [1, -26], N: [3, -37], cab: [3, -40], inc: 0.08,
  bL: { h: [12, -35], c: [14, -27], m: [18, -22], tipo: "abierta" },
  bD: { h: [-6, -34], c: [-10, -24], m: [-8, -35], tipo: "agarre", ang: -125 },
  coletas: [[-3, -50, 82, -3, 15], [0, -48, 75, -3, 14]],
  pL: { cad: [3, -17], rod: [11, -11], tob: [8, -3], punta: [14, -1] },
  pD: { cad: [-5, -17], rod: [-7, -9], tob: [-8, -3], punta: [-2, -1] },
};
const SUBE: Pose = {
  nombre: "Sube", texto: "Sale despedida hacia arriba, estirada: las piernas cuelgan con las puntas abajo, la falda se queda atrás tirando hacia abajo, el brazo libre sube y las coletas cuelgan.",
  C: [0, -29], W: [0, -38], N: [0, -50], vista: "tres", cab: [-1, -53], inc: -0.12, cara: { ojos: "atentos" },
  bL: { h: [10, -48], c: [16, -54], m: [17, -62] },
  bD: { h: [-9, -47], c: [-13, -37], m: [-11, -48], tipo: "agarre", ang: -118 },
  hacha: { ang: -118, detras: true },
  pL: { cad: [3, -29], rod: [5, -18], tob: [1, -9], punta: [3, -4] },
  pD: { cad: [-4, -29], rod: [-6, -19], tob: [-12, -12], punta: [-14, -8] },
  coletas: [[-6, -63, 98, 2, 16], [-3, -61, 90, 2, 15]], cola: [-5, -27, 112, 5, 12],
  falda: { vuelo: [0, 2] },
};
const CUMBRE: Pose = {
  nombre: "Cumbre", texto: "En lo alto, recogida: rodillas arriba, la falda flota un instante, el brazo libre abierto para equilibrarse y las coletas sueltas en el aire.",
  C: [-1, -30], W: [-1, -39], N: [-1, -51], vista: "tres", cab: [-2, -54], inc: -0.05, cara: { ojos: "atentos" },
  bL: { h: [9, -49], c: [16, -46], m: [22, -47], tipo: "abierta" },
  bD: { h: [-10, -48], c: [-14, -38], m: [-12, -49], tipo: "agarre", ang: -122 },
  hacha: { ang: -122, detras: true },
  pL: { cad: [3, -30], rod: [11, -25], tob: [7, -17], punta: [12, -14] },
  pD: { cad: [-5, -30], rod: [2, -24], tob: [-4, -16], punta: [1, -13] },
  coletas: [[-7, -64, 130, -5, 15], [-4, -62, 120, -5, 14]], cola: [-6, -28, 170, 4, 12],
  // con las rodillas arriba la falda se apoya en los muslos de verdad: los normalizados la dejan colgando y las piernas
  // asoman por debajo como rayas blancas
  falda: { vuelo: [0, -2], norm: false },
};
const CAE: Pose = {
  nombre: "Cae", texto: "Cae abierta buscando el suelo: una pierna delante y otra detrás ya estiradas para recibirlo, el tronco un poco atrás, el brazo libre abierto a un lado y la falda y las coletas suben con el aire.",
  C: [-1, -27], W: [-2, -36], N: [-3, -48], vista: "tres", cab: [-4, -51], inc: -0.05, cara: { ojos: "atentos" },
  bL: { h: [7, -46], c: [15, -47], m: [22, -51], tipo: "abierta" },
  bD: { h: [-12, -45], c: [-16, -35], m: [-14, -46], tipo: "agarre", ang: -124 },
  hacha: { ang: -124, detras: true },
  pL: { cad: [3, -27], rod: [10, -17], tob: [12, -7], punta: [17, -5] },
  pD: { cad: [-5, -27], rod: [-9, -17], tob: [-13, -8], punta: [-9, -5] },
  coletas: [[-7, -61, 215, 4, 15], [-4, -59, 225, 4, 14]], cola: [-6, -25, 200, -4, -8],
  falda: { vuelo: [0, -4] },
};
const ATERRIZA: Pose = {
  ...AGACHADA, nombre: "Aterriza", texto: "Llega al suelo con todo el peso: se aplasta más que al agacharse, la falda y las coletas caen de golpe y levanta polvo.",
  C: [-1, -12], W: [1, -21], N: [4, -31], cab: [5, -34], inc: 0.15, cara: { ojos: "entornados" },
  bL: { h: [13, -29], c: [18, -24], m: [22, -20], tipo: "abierta" },
  bD: { h: [-5, -28], c: [-9, -18], m: [-7, -29], tipo: "agarre", ang: -128 },
  hacha: { ang: -128, detras: true },
  pL: { cad: [3, -12], rod: [14, -10], tob: [10, -3], punta: [16, -1] },
  pD: { cad: [-5, -12], rod: [-11, -6], tob: [-9, -3], punta: [-3, -1] },
  coletas: [[-2, -47, 120, -3, 15], [1, -45, 112, -3, 14]],
  falda: { vuelo: [0, 2] },
  efectos: (g) => { polvo(g, q(14, 0), 1, 3); polvo(g, q(-10, 0), -1, 3); },
};
/* Voltereta del doble salto: recogida en bola, gira todo el dibujo */
const BOLA: Pose = {
  nombre: "Voltereta", texto: "Doble salto: se recoge en bola, con las rodillas al pecho y la hachuela pegada al hombro, y da una vuelta hacia delante.",
  C: [-1, -30], W: [1, -38], N: [3, -48], vista: "tres", cab: [5, -50], inc: 0.4, cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [12, -46], c: [17, -40], m: [14, -33] },
  bD: { h: [-6, -45], c: [-10, -36], m: [-8, -46], tipo: "agarre", ang: -130 },
  hacha: { ang: -130, detras: true },
  pL: { cad: [3, -30], rod: [13, -33], tob: [10, -23], punta: [15, -21] },
  pD: { cad: [-5, -30], rod: [5, -31], tob: [1, -22], punta: [6, -20] },
  coletas: [[-2, -60, 150, -6, 14], [1, -58, 140, -6, 13]], cola: [-6, -28, 200, 5, 10],
  falda: { norm: false },
};
const ESQUIVA_AIRE: Pose = {
  nombre: "Esquiva en el aire", texto: "Se encoge de lado para dejar pasar el golpe: el hombro libre por delante, los brazos recogidos y las piernas juntas.",
  C: [-2, -29], W: [-1, -38], N: [1, -49], vista: "tres", cab: [0, -52], inc: -0.25, cara: { ojos: "entornados", boca: "dientes" },
  bL: { h: [10, -47], c: [9, -40], m: [3, -42] },
  bD: { h: [-8, -46], c: [-12, -36], m: [-10, -47], tipo: "agarre", ang: -130 },
  hacha: { ang: -130, detras: true },
  pL: { cad: [2, -29], rod: [7, -20], tob: [2, -12], punta: [6, -9] },
  pD: { cad: [-5, -29], rod: [-1, -19], tob: [-6, -11], punta: [-2, -8] },
  coletas: [[-6, -63, 120, -4, 15], [-3, -61, 112, -4, 14]], cola: [-6, -27, 160, 6, 12],
  orden: { bL: "delante" },
};
const INDEFENSA: Pose = {
  ...CAE, C: [-1, -27], W: [-1, -36], N: [-1, -48], cab: [-2, -51], nombre: "Indefensa", texto: "Sin saltos ni recursos, cae vencida: los brazos arriba, la cabeza hacia atrás, las piernas sueltas y la hachuela colgando de la mano.",
  inc: -0.35, cara: { ojos: "entornados", boca: "dientes" },
  bL: { h: [9, -46], c: [13, -55], m: [12, -64], tipo: "abierta" },
  bD: { h: [-10, -45], c: [-15, -54], m: [-13, -63], tipo: "agarre", ang: -70 },
  hacha: { ang: -70 },
  pL: { cad: [3, -27], rod: [9, -18], tob: [7, -9], punta: [11, -5] },
  pD: { cad: [-5, -27], rod: [-8, -18], tob: [-12, -10], punta: [-9, -5] },
  orden: { bD: "detras" },
};

/* ---------- Golpes de suelo ----------
   Fotogramas (golpeT) de cada dibujo alineados con las cajas del golpe (datos/personajes/torvrena.ts): la pose de
   impacto se ve mientras la caja está activa. En perfil el brazo izquierdo (lejano) hace de contrapeso detrás. */
type Clave = [number, Pose];
/* Dibujos intermedios entre dos poses clave: los puntos se interpolan y los ángulos van por el camino corto; lo que no
   se puede mezclar (vista, cara, orden de capas, mano) se toma de la pose más cercana. Los efectos (arcos, polvo) son
   de las claves, no de los intermedios. */
const lv = (a: V, b: V, k: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const la = (a: number, b: number, k: number) => { let d = ((b - a) % 360 + 540) % 360 - 180; return a + d * k; };
function mezclaBrazo(a: Brazo, b: Brazo, k: number): Brazo {
  const c = k < 0.5 ? a : b;
  return { ...c, h: lv(a.h, b.h, k), c: lv(a.c, b.c, k), m: lv(a.m, b.m, k), ang: a.ang !== undefined && b.ang !== undefined ? la(a.ang, b.ang, k) : c.ang };
}
function mezclaPierna(a: Pierna, b: Pierna, k: number): Pierna {
  return {
    cad: lv(a.cad, b.cad, k), tob: lv(a.tob, b.tob, k),
    rod: a.rod && b.rod ? lv(a.rod, b.rod, k) : undefined,
    punta: a.punta && b.punta ? lv(a.punta, b.punta, k) : (k < 0.5 ? a.punta : b.punta),
  };
}
const cacheMezcla = new Map<Pose, Map<Pose, Map<number, Pose>>>();
export function mezcla(a: Pose, b: Pose, k: number): Pose {
  const c1 = cacheMezcla.get(a) ?? new Map(); cacheMezcla.set(a, c1);
  const c2 = c1.get(b) ?? new Map(); c1.set(b, c2);
  const ya = c2.get(k); if (ya) return ya;
  const n = k < 0.5 ? a : b;
  const ha = a.hacha, hb = b.hacha;
  const hacha = ha && hb ? { ...(k < 0.5 ? ha : hb), ang: la(ha.ang, hb.ang, k), m: ha.m && hb.m ? lv(ha.m, hb.m, k) : undefined } : n.hacha;
  const cola = a.cola && b.cola ? [lv([a.cola[0], a.cola[1]], [b.cola[0], b.cola[1]], k)[0], lv([a.cola[0], a.cola[1]], [b.cola[0], b.cola[1]], k)[1], la(a.cola[2], b.cola[2], k), a.cola[3] + (b.cola[3] - a.cola[3]) * k, a.cola[4] + (b.cola[4] - a.cola[4]) * k] as [number, number, number, number, number] : n.cola;
  const coletas = a.coletas && b.coletas && a.coletas.length === b.coletas.length
    ? a.coletas.map((x, i) => [0, 0, la(x[2], b.coletas![i][2], k), x[3] + (b.coletas![i][3] - x[3]) * k, x[4] + (b.coletas![i][4] - x[4]) * k] as [number, number, number, number, number]) : n.coletas;
  const p: Pose = {
    ...n, nombre: `${a.nombre} → ${b.nombre}`, texto: "Dibujo intermedio entre las dos poses clave.",
    C: lv(a.C, b.C, k), W: lv(a.W, b.W, k), N: lv(a.N, b.N, k), cab: lv(a.cab, b.cab, k), inc: la(((a.inc ?? 0) * 180) / Math.PI, ((b.inc ?? 0) * 180) / Math.PI, k) * Math.PI / 180,
    bL: mezclaBrazo(a.bL, b.bL, k), bD: mezclaBrazo(a.bD, b.bD, k), pL: mezclaPierna(a.pL, b.pL, k), pD: mezclaPierna(a.pD, b.pD, k),
    hacha, cola, coletas, fondo: undefined, efectos: undefined,
  };
  c2.set(k, p);
  return p;
}
/* La pose del fotograma t: la clave vigente y, justo antes de cada clave nueva, uno o dos intermedios hacia ella (más
   cerca del destino: el movimiento arranca rápido y llega seco, como en el fuerte) */
function enSecuencia(claves: Clave[], t: number): Pose {
  let i = 0;
  for (let k = 0; k < claves.length; k++) if (t >= claves[k][0]) i = k;
  const [a, A] = claves[i];
  if (i + 1 < claves.length) {
    const [b, B] = claves[i + 1];
    const hueco = b - a;
    if (hueco >= 6 && t === b - 2) return mezcla(A, B, 0.35);
    if (hueco >= 3 && t === b - 1) return mezcla(A, B, 0.7);
  }
  return i > 0 && A.estela ? conEstela(claves[i - 1][1], A) : A;
}
/* Dónde queda el filo de la hachuela (no el mango): el extremo de la hoja, del lado del corte */
function filo(p: Pose): V | null {
  if (p.hacha === false) return null;
  const h = p.hacha ?? { ang: p.bD.ang ?? -120 };
  const m = h.m ?? p.bD.m, a = (h.ang * Math.PI) / 180, l = h.largo ?? 15;
  const d: V = [Math.cos(a), Math.sin(a)], n: V = [-d[1], d[0]];
  return [m[0] + d[0] * (l - 3) + n[0] * 9, m[1] + d[1] * (l - 3) + n[1] * 9];
}
/* La pose clave con la estela de la hoja: un arco alrededor del hombro por donde pasó el filo desde la clave anterior */
const cacheEstela = new Map<Pose, Map<Pose, Pose>>();
function conEstela(antes: Pose, p: Pose): Pose {
  const c = cacheEstela.get(p) ?? new Map<Pose, Pose>(); cacheEstela.set(p, c);
  const ya = c.get(antes); if (ya) return ya;
  const f0 = filo(antes), f1 = filo(p);
  let r = p;
  if (f0 && f1) {
    const hom = p.bD.h, rad1 = Math.hypot(f1[0] - hom[0], f1[1] - hom[1]);
    const a1 = (Math.atan2(f1[1] - hom[1], f1[0] - hom[0]) * 180) / Math.PI;
    let a0 = (Math.atan2(f0[1] - hom[1], f0[0] - hom[0]) * 180) / Math.PI;
    while (a0 - a1 > 180) a0 -= 360;
    while (a1 - a0 > 180) a0 += 360;
    // el sentido del golpe manda sobre el camino corto: un hachazo de arriba abajo pasa por encima, no por la espalda
    if (p.estela === "horario") while (a0 > a1) a0 -= 360;
    if (p.estela === "antihorario") while (a0 < a1) a0 += 360;
    if (Math.abs(a1 - a0) > 12) r = con(p, { fondo: (g) => arco(g, q(hom[0], hom[1]), rad1 - 7, rad1 + 2, a0, a1) });
  }
  c.set(antes, r);
  return r;
}
const COLETAS_ATRAS: [number, number, number, number, number][] = [[6, -52, 170, -2, 17], [8, -50, 162, -2, 16]];

/* Ligero: tajo corto y seco desde el hombro, sin mover los pies apenas */
const LIGERO_AMAGO: Pose = con(GUARDIA, {
  nombre: "Ligero: amago", texto: "Despega la hachuela del hombro de un tirón: el codo baja y adelanta, la hoja se queda arriba.",
  C: [0, -24], W: [1, -33], N: [2, -45], cab: [1, -48], cara: { ojos: "atentos" },
  bD: { h: [-9, -42], c: [-14, -35], m: [-12, -47], tipo: "agarre", ang: -150 },
  hacha: { ang: -150, detras: true },
  bL: { h: [10, -43], c: [15, -36], m: [11, -30] },
});
const LIGERO_TAJO: Pose = {
  nombre: "Ligero: tajo", texto: "Tajo corto de muñeca: el hombro entra delante, el pecho se pone de perfil y la hoja cae hacia delante a la altura del pecho; el otro brazo atrás.",
  C: [2, -23], W: [5, -32], N: [9, -43], vista: "perfil", cab: [12, -46], inc: 0.15, cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [6, -42], c: [-2, -37], m: [-8, -33] },
  bD: { h: [8, -40], c: [16, -38], m: [24, -36], tipo: "agarre", ang: -25 },
  hacha: { ang: -25 },
  pL: { cad: [5, -23], rod: [12, -13], tob: [15, -3], punta: [21, -1] },
  pD: { cad: [-1, -22], rod: [-4, -12], tob: [-9, -3], punta: [-3, -1] },
  coletas: COLETAS_ATRAS, cola: [-3, -21, 175, 3, 10],
  estela: true,
};
const LIGERO_VUELTA: Pose = con(LIGERO_AMAGO, { nombre: "Ligero: vuelta", texto: "La hachuela vuelve al hombro con el mismo camino corto.", bD: { h: [-10, -42], c: [-14, -33], m: [-12, -45], tipo: "agarre", ang: -130 }, hacha: { ang: -130, detras: true } });
const LIGERO: Clave[] = [[0, LIGERO_AMAGO], [3, LIGERO_TAJO], [8, LIGERO_VUELTA], [12, GUARDIA]];

/* Medio: barrido horizontal desde atrás, con la cadera */
const MEDIO_CARGA: Pose = {
  nombre: "Medio: carga", texto: "Se lleva la hachuela atrás y abajo, junto a la cadera, girando el tronco; la mano libre apunta al rival.",
  C: [-2, -23], W: [-3, -32], N: [-4, -44], vista: "tres", cab: [-4, -47], inc: 0, vcab: "perfil", cara: { ojos: "atentos" },
  bL: { h: [6, -42], c: [13, -41], m: [20, -43], tipo: "abierta" },
  bD: { h: [-11, -41], c: [-15, -32], m: [-17, -25], tipo: "agarre", ang: 170 },
  hacha: { ang: 170 },
  pL: { cad: [2, -23], rod: [9, -13], tob: [12, -3], punta: [18, -1] },
  pD: { cad: [-6, -23], rod: [-9, -12], tob: [-11, -3], punta: [-5, -1] },
  coletas: [[-9, -57, 110, -3, 16], [-6, -55, 100, -3, 15]], cola: [-7, -22, 150, 6, 14],
};
const MEDIO_BARRIDO: Pose = {
  nombre: "Medio: barrido", texto: "Puente: la cadera arranca hacia el rival y la hachuela pasa pegada al costado, rezagada, con su borrón.",
  C: [1, -22], W: [4, -31], N: [8, -42], vista: "perfil", cab: [11, -45], inc: 0.15, cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [6, -41], c: [10, -34], m: [16, -32] },
  bD: { h: [6, -39], c: [3, -30], m: [7, -24], tipo: "agarre", ang: -150 },
  hacha: { ang: -150 },
  pL: { cad: [6, -22], rod: [14, -13], tob: [18, -3], punta: [24, -1] },
  pD: { cad: [0, -21], rod: [-5, -12], tob: [-11, -4], punta: [-6, -1] },
  coletas: COLETAS_ATRAS, cola: [-4, -21, 178, 2, 9],
  fondo: (g) => fantasmas(g, [[q(-14, -26), 170, 0.25]]),
};
const MEDIO_TAJO: Pose = {
  nombre: "Medio: tajo", texto: "Barre a la altura del pecho con el brazo estirado y la hoja de cara al rival; zancada larga, el otro brazo atrás de contrapeso.",
  C: [4, -21], W: [10, -29], N: [16, -39], vista: "perfil", cab: [19, -42], inc: 0.3, cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [12, -40], c: [4, -36], m: [-5, -33] },
  bD: { h: [14, -37], c: [22, -35], m: [31, -34], tipo: "agarre", ang: -75 },
  hacha: { ang: -75 },
  pL: { cad: [7, -21], rod: [17, -13], tob: [22, -3], punta: [28, -1] },
  pD: { cad: [1, -20], rod: [-8, -12], tob: [-17, -5], punta: [-12, -1] },
  coletas: [[15, -52, 176, -2, 18], [17, -50, 168, -2, 17]], cola: [-1, -21, 182, -1, 8],
  falda: { vuelo: [-5, -2] },
  estela: true,
  efectos: (g) => polvo(g, q(28, 0), 1, 3),
};
const MEDIO_INERCIA: Pose = con(MEDIO_TAJO, { estela: false,
  nombre: "Medio: inercia", texto: "La hoja sigue de largo por delante y baja; el cuerpo aguanta la zancada.",
  bD: { h: [14, -37], c: [22, -31], m: [29, -24], tipo: "agarre", ang: 35 }, hacha: { ang: 35 }, inc: 0.4,
  fondo: (g) => fantasmas(g, [[q(31, -34), -75, 0.22]]),
  efectos: undefined,
});
const MEDIO_VUELTA: Pose = con(GUARDIA, {
  nombre: "Medio: vuelta", texto: "Recoge la zancada y se sube la hachuela al hombro.",
  C: [0, -23], W: [1, -32], N: [1, -44], cab: [0, -47],
  bD: { h: [-9, -42], c: [-14, -33], m: [-11, -45], tipo: "agarre", ang: -128 }, hacha: { ang: -128, detras: true },
});
const MEDIO: Clave[] = [[0, MEDIO_CARGA], [5, MEDIO_BARRIDO], [7, MEDIO_TAJO], [11, MEDIO_INERCIA], [16, MEDIO_VUELTA], [21, GUARDIA]];

/* Se incorpora de cuclillas a la guardia (los golpes agachados terminan de pie) */
const INCORPORA: Pose = con(GUARDIA, {
  nombre: "Se incorpora", texto: "Sube de cuclillas a la guardia empujando con las piernas.",
  C: [-1, -20], W: [0, -29], N: [0, -41], cab: [-1, -44],
  bL: { h: [9, -39], c: [14, -31], m: [10, -25] },
  bD: { h: [-9, -38], c: [-13, -28], m: [-11, -39], tipo: "agarre", ang: -122 }, hacha: { ang: -122, detras: true },
  pL: { cad: [3, -20], rod: [9, -12], tob: [8, -3], punta: [14, -1] },
  pD: { cad: [-5, -20], rod: [-8, -10], tob: [-8, -3], punta: [-2, -1] },
  coletas: [[-6, -54, 102, -3, 16], [-3, -52, 94, -3, 15]], cola: [-6, -19, 155, 6, 14],
});

/* Ligero abajo: patada baja desde cuclillas */
const LA_RECOGE: Pose = con(AGACHADA, {
  nombre: "Ligero abajo: recoge", texto: "En cuclillas, recoge la rodilla de delante para patear.",
  pD: { cad: [-4, -13], rod: [5, -13], tob: [5, -6], punta: [10, -4] },
});
const LA_PATADA: Pose = con(AGACHADA, {
  nombre: "Ligero abajo: patada", texto: "Patada baja y seca con el talón a los tobillos del rival, echada atrás para alargarla; la mano libre se apoya en el suelo.",
  C: [-3, -15], W: [-3, -24], N: [-3, -36], cab: [-3, -39], inc: -0.1, cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [6, -34], c: [8, -24], m: [6, -15], tipo: "abierta" },
  bD: { h: [-12, -33], c: [-16, -23], m: [-14, -34], tipo: "agarre", ang: -125 },
  pD: { cad: [-2, -15], rod: [8, -12], tob: [20, -9], punta: [25, -10] },
  pL: { cad: [2, -15], rod: [6, -6], tob: [0, -3], punta: [6, -1] },
  efectos: (g) => rayas(g, [[q(4, -11), q(12, -10)]]),
});
const LIGERO_ABAJO: Clave[] = [[0, LA_RECOGE], [3, LA_PATADA], [8, LA_RECOGE], [11, INCORPORA]];

/* Medio abajo: hachazo barriendo a ras de suelo */
const MA_CARGA: Pose = con(AGACHADA, {
  nombre: "Medio abajo: carga", texto: "Agachada, lleva la hachuela atrás a ras de suelo; la mano libre adelante, en la rodilla.",
  bD: { h: [-4, -30], c: [-11, -24], m: [-18, -19], tipo: "agarre", ang: 175 }, hacha: { ang: 175 },
  cara: { ojos: "atentos" },
});
const MA_BARRE: Pose = {
  nombre: "Medio abajo: barrido", texto: "Se lanza agachada hacia delante y barre los tobillos con la hachuela a ras de suelo, el filo abajo; el otro brazo atrás.",
  C: [3, -14], W: [8, -22], N: [14, -32], vista: "perfil", cab: [17, -35], inc: 0.35, cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [10, -32], c: [3, -27], m: [-4, -24] },
  bD: { h: [12, -30], c: [20, -22], m: [28, -15], tipo: "agarre", ang: 10 }, hacha: { ang: 10 },
  pL: { cad: [6, -14], rod: [15, -9], tob: [16, -3], punta: [22, -1] },
  pD: { cad: [0, -13], rod: [-7, -5], tob: [-15, -3], punta: [-10, -1] },
  coletas: [[13, -45, 176, -2, 16], [15, -43, 168, -2, 15]], cola: [-1, -13, 180, 0, 8],
  estela: true,
  efectos: (g) => polvo(g, q(34, 0), 1, 3),
};
const MA_RECOGE: Pose = con(MA_BARRE, { estela: false, nombre: "Medio abajo: recoge", texto: "Recoge la hachuela pegada al suelo.", bD: { h: [12, -30], c: [16, -21], m: [20, -15], tipo: "agarre", ang: 60 }, hacha: { ang: 60 }, fondo: undefined, efectos: undefined });
const MEDIO_ABAJO: Clave[] = [[0, MA_CARGA], [6, MA_BARRE], [12, MA_RECOGE], [17, AGACHADA], [20, INCORPORA]];

/* Fuerte abajo: hachazo al suelo a dos manos, cargable */
const FA_ALZA: Pose = {
  nombre: "Fuerte abajo: alza", texto: "Agachada, alza la hachuela por encima de la cabeza con las dos manos; la espalda arqueada. Es la pose que aguanta al cargar.",
  C: [-2, -17], W: [-3, -26], N: [-4, -38], vista: "frente", cab: [-3, -41], inc: 0.1, vcab: "perfil", cara: { ojos: "furia", boca: "dientes", brasa: true },
  bL: { h: [5, -37], c: [9, -50], m: [-2, -62] },
  bD: { h: [-11, -36], c: [-15, -50], m: [-4, -63], tipo: "agarre", ang: -150 }, hacha: { ang: -150 },
  pL: { cad: [2, -17], rod: [11, -11], tob: [11, -3], punta: [17, -1] },
  pD: { cad: [-6, -17], rod: [-12, -9], tob: [-12, -3], punta: [-6, -1] },
  coletas: [[-11, -51, 115, -3, 15], [-7, -49, 105, -3, 14]], cola: [-7, -15, 150, 7, 14],
  orden: { bL: "delante" },
  efectos: (g) => humo(g, q(5, -49)),
};
const FA_GOLPE: Pose = {
  nombre: "Fuerte abajo: golpe", texto: "Descarga a dos manos contra el suelo, por delante: el tronco se dobla sobre el golpe, la hoja revienta el suelo y salta polvo.",
  C: [2, -16], W: [8, -24], N: [15, -33], vista: "perfil", cab: [19, -35], inc: 0.6, cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [12, -33], c: [18, -24], m: [24, -18] },
  bD: { h: [14, -31], c: [20, -22], m: [26, -16], tipo: "agarre", ang: 75 }, hacha: { ang: 75 },
  pL: { cad: [5, -16], rod: [14, -11], tob: [16, -3], punta: [22, -1] },
  pD: { cad: [-1, -15], rod: [-8, -7], tob: [-15, -3], punta: [-10, -1] },
  coletas: [[17, -44, 120, -3, 16], [19, -42, 110, -3, 15]], cola: [-1, -15, 165, 4, 12],
  estela: "horario",
  efectos: (g) => { polvo(g, q(28, 0), -1, 3); polvo(g, q(38, 0), 1, 4); },
};
const FA_SACA: Pose = con(FA_GOLPE, { estela: false,
  nombre: "Fuerte abajo: saca", texto: "Saca la hoja del suelo tirando con las dos manos, el peso atrás.",
  C: [0, -17], W: [5, -26], N: [10, -36], cab: [13, -39], inc: 0.3,
  bL: { h: [8, -35], c: [14, -27], m: [20, -21] }, bD: { h: [9, -33], c: [15, -25], m: [21, -19], tipo: "agarre", ang: 55 }, hacha: { ang: 55 },
  fondo: undefined, efectos: (g) => polvo(g, q(34, 0), 1, 2),
});
/* Recupera la hachuela al hombro sin levantarse (antes pasaba por la carga del medio abajo y parecía otro golpe) */
const FA_RECOGE: Pose = con(AGACHADA, {
  nombre: "Fuerte abajo: recoge", texto: "Todavía agachada, trae la hachuela del suelo al hombro con el codo por delante; la mano libre vuelve a la rodilla.",
  bD: { h: [-4, -30], c: [4, -25], m: [2, -36], tipo: "agarre", ang: -100 }, hacha: { ang: -100 }, cara: { ojos: "atentos" },
});
const FUERTE_ABAJO: Clave[] = [[0, AGACHADA], [3, FA_ALZA], [14, FA_GOLPE], [24, FA_SACA], [34, FA_RECOGE], [37, AGACHADA], [40, INCORPORA]];

/* Antiaéreo: tajo hacia arriba a dos manos desde abajo, cargable */
const AA_CARGA: Pose = con(AGACHADA, {
  nombre: "Antiaéreo: carga", texto: "Agachada, baja la hachuela entre las piernas agarrándola con las dos manos, mirando arriba. Aguanta aquí al cargar.",
  inc: -0.3, cara: { ojos: "furia", boca: "dientes", brasa: true },
  bL: { h: [13, -31], c: [12, -24], m: [6, -17] },
  bD: { h: [-4, -30], c: [-1, -23], m: [4, -17], tipo: "agarre", ang: 120 }, hacha: { ang: 120 },
  orden: { bL: "delante" },
});
const AA_TAJO: Pose = {
  nombre: "Antiaéreo: tajo", texto: "Se estira de golpe hacia arriba con las dos manos sobre la cabeza y la hoja barre el aire por encima; se pone de puntillas y la falda sube.",
  C: [0, -28], W: [0, -37], N: [0, -49], vista: "frente", cab: [-1, -52], inc: -0.2, vcab: "tres", cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [8, -48], c: [13, -61], m: [4, -75] },
  bD: { h: [-8, -48], c: [-13, -61], m: [-1, -76], tipo: "agarre", ang: -80 }, hacha: { ang: -80 },
  pL: { cad: [4, -28], rod: [5, -16], tob: [5, -5], punta: [9, -2] },
  pD: { cad: [-4, -28], rod: [-5, -16], tob: [-6, -5], punta: [-3, -2] },
  coletas: [[-6, -63, 100, 3, 16], [5, -63, 80, -3, 16]], cola: [-5, -26, 140, 6, 14],
  falda: { vuelo: [0, 2] },
  orden: { bL: "delante" },
  fondo: (g) => arco(g, q(0, -48), 18, 28, 120, 280),
};
const AA_BAJA: Pose = con(AA_TAJO, {
  nombre: "Antiaéreo: baja", texto: "Baja de puntillas con la hachuela todavía arriba, a la espalda.",
  C: [0, -24], W: [0, -33], N: [0, -45], cab: [-1, -48], inc: 0,
  bL: { h: [8, -44], c: [11, -54], m: [5, -61] }, bD: { h: [-8, -44], c: [-12, -54], m: [-6, -61], tipo: "agarre", ang: -140 }, hacha: { ang: -140 },
  pL: GUARDIA.pL, pD: GUARDIA.pD, fondo: undefined,
});
const ANTIAEREO: Clave[] = [[0, AGACHADA], [3, AA_CARGA], [12, AA_TAJO], [22, AA_BAJA], [34, LIGERO_VUELTA], [38, GUARDIA]];

/* Golpe en carrera: embestida con el hombro y la hachuela por delante */
const CARRERA_ENVISTE: Pose = {
  nombre: "Carrera: embestida", texto: "Sin frenar, mete el hombro y la hachuela de plano por delante y embiste con todo el peso, volcada y con los pies arrastrando.",
  C: [3, -20], W: [9, -28], N: [16, -38], vista: "perfil", cab: [19, -41], inc: 0.4, cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [12, -39], c: [18, -32], m: [22, -36] },
  bD: { h: [14, -36], c: [19, -29], m: [24, -26], tipo: "agarre", ang: -50 }, hacha: { ang: -50 },
  pL: { cad: [6, -20], rod: [15, -12], tob: [20, -3], punta: [26, -1] },
  pD: { cad: [0, -19], rod: [-8, -11], tob: [-16, -4], punta: [-11, -1] },
  coletas: [[15, -51, 178, -2, 18], [17, -49, 170, -2, 17]], cola: [-1, -20, 185, -2, 6],
  falda: { vuelo: [-6, -2] },
  efectos: (g) => { polvo(g, q(-14, 0), -1, 4); rayas(g, [[q(-30, -36), q(-18, -36)], [q(-32, -26), q(-20, -26)]]); },
};
const CARRERA_ARRANQUE: Pose = con(CARRERA_ENVISTE, { nombre: "Carrera: arranque", texto: "Baja el hombro para embestir.", inc: 0.2, bD: { h: [14, -36], c: [10, -29], m: [16, -30], tipo: "agarre", ang: -60 }, hacha: { ang: -60 }, efectos: undefined });
const CARRERA_FRENA: Pose = con(CARRERA_ENVISTE, {
  nombre: "Carrera: frena", texto: "Se clava echándose atrás para parar el empujón.",
  C: [1, -21], W: [3, -30], N: [5, -42], cab: [7, -45], inc: 0.05,
  bL: { h: [3, -41], c: [9, -36], m: [13, -40], tipo: "abierta" }, bD: { h: [4, -39], c: [0, -31], m: [1, -44], tipo: "agarre", ang: -130 }, hacha: { ang: -130, detras: true },
  efectos: (g) => polvo(g, q(26, 0), 1, 3),
});
const CARRERA: Clave[] = [[0, CARRERA_ARRANQUE], [5, CARRERA_ENVISTE], [16, CARRERA_FRENA], [26, MEDIO_VUELTA], [31, GUARDIA]];

const GOLPES_SUELO: Partial<Record<IdGolpe, Clave[]>> = {
  ligero: LIGERO, medio: MEDIO, ligero_abajo: LIGERO_ABAJO, medio_abajo: MEDIO_ABAJO,
  fuerte_abajo: FUERTE_ABAJO, antiaereo: ANTIAEREO, carrera: CARRERA,
};

/* ---------- Ataques aéreos ----------
   El cuerpo en el aire parte de la cumbre del salto. Los giros (volteretas, barridos girando) giran el dibujo entero
   alrededor de su centro: GIRO_AEREO da el ángulo en cada fotograma (radianes; positivo = hacia delante). */
const AIRE: Pose = con(CUMBRE, {
  nombre: "Aire: guardia", texto: "En el aire, recogida, con la hachuela al hombro.",
  bL: { h: [9, -49], c: [15, -44], m: [17, -38] },
});
const AIRE_RECOGE: Pose = con(AIRE, { nombre: "Aire: recoge", texto: "Recoge la hachuela al hombro y las piernas bajo el cuerpo." });

/* Neutro (medio): barrido girando con la hachuela extendida, una vuelta entera */
const AN_CARGA: Pose = con(AIRE, {
  nombre: "Aire neutro: carga", texto: "Se encoge y se lleva la hachuela atrás, extendida a la altura de la cintura, para girar.",
  bD: { h: [-9, -47], c: [-16, -42], m: [-24, -38], tipo: "agarre", ang: 175 }, hacha: { ang: 175 }, cara: { ojos: "furia", boca: "dientes" },
});
const AN_GIRO: Pose = con(AIRE, {
  nombre: "Aire neutro: giro", texto: "Gira en el aire con el brazo y la hachuela estirados como un aspa; el otro brazo pegado al pecho y las piernas recogidas.",
  bD: { h: [-7, -47], c: [4, -44], m: [15, -42], tipo: "agarre", ang: -90 }, hacha: { ang: -90 },
  bL: { h: [9, -49], c: [12, -42], m: [6, -40] }, cara: { ojos: "furia", boca: "dientes" },
  fondo: (g) => arco(g, q(-1, -42), 18, 30, -200, 0),
});
/* Neutro ligero: cabezazo */
const ANL_ATRAS: Pose = con(AIRE, {
  nombre: "Aire neutro ligero: atrás", texto: "Arquea todo el cuerpo hacia atrás para cargar el cabezazo: la cabeza y los hombros atrás, las rodillas adelante.",
  N: [-4, -50], W: [-3, -39], cab: [-6, -53], inc: -0.45, cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [5, -49], c: [11, -46], m: [14, -50], tipo: "abierta" },
  pL: { cad: [3, -30], rod: [12, -27], tob: [9, -19], punta: [14, -17] },
  pD: { cad: [-5, -30], rod: [4, -26], tob: [1, -18], punta: [6, -16] },
});
const ANL_CABEZAZO: Pose = con(AIRE, {
  nombre: "Aire neutro ligero: cabezazo", texto: "Cabezazo seco hacia delante con la frente: todo el cuerpo se dobla detrás de la cabeza, los hombros y los brazos se van atrás y las piernas salen hacia atrás de contrapeso.",
  C: [-2, -30], W: [1, -39], N: [6, -48], cab: [11, -49], inc: 0.6, cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [12, -47], c: [8, -41], m: [2, -42] },
  bD: { h: [-3, -46], c: [-8, -38], m: [-6, -48], tipo: "agarre", ang: -135 }, hacha: { ang: -135, detras: true },
  pL: { cad: [2, -30], rod: [-2, -21], tob: [-9, -24], punta: [-12, -20] },
  pD: { cad: [-5, -30], rod: [-11, -22], tob: [-17, -26], punta: [-20, -22] },
  efectos: (g) => rayas(g, [[q(-14, -60), q(-6, -60)], [q(-15, -54), q(-7, -54)]]),   // detrás de la cabeza, no sobre la cara
});
/* Neutro fuerte: doble giro con la hachuela y un arpón, dos vueltas */
const ANF_CARGA: Pose = con(AN_CARGA, {
  nombre: "Aire neutro fuerte: carga", texto: "Hachuela atrás en una mano y un arpón en la otra, delante, los dos brazos abiertos para girar dos veces.",
  bL: { h: [9, -49], c: [16, -47], m: [23, -46] }, arpon: { ang: 0, mano: "L" },
});
const ANF_GIRO: Pose = con(AN_GIRO, {
  nombre: "Aire neutro fuerte: doble giro", texto: "Dos vueltas con los dos brazos estirados como aspas: la hachuela por un lado y el arpón por el otro.",
  bL: { h: [9, -49], c: [-2, -47], m: [-13, -46] }, arpon: { ang: 180, mano: "L" },
  fondo: (g) => { arco(g, q(-1, -42), 18, 30, -200, 0); arco(g, q(-1, -46), 16, 26, -20, 160); },
});

/* Adelante (medio): voltereta con tajo de arriba abajo */
const AD_ARRIBA: Pose = con(AIRE, {
  nombre: "Aire adelante: arriba", texto: "Echa la hachuela por encima de la cabeza, hacia atrás, arqueando la espalda.",
  bD: { h: [-8, -48], c: [-11, -59], m: [-4, -66], tipo: "agarre", ang: -150 }, hacha: { ang: -150 }, inc: -0.25, cara: { ojos: "furia", boca: "dientes" },
});
const AD_TAJO: Pose = con(AIRE, {
  nombre: "Aire adelante: tajo", texto: "Tajo de arriba abajo por delante, volcándose sobre él: la hoja cae de filo hacia el rival.",
  N: [3, -50], W: [1, -39], cab: [6, -52], inc: 0.35, cara: { ojos: "furia", boca: "dientes" },
  bD: { h: [0, -48], c: [10, -43], m: [20, -38], tipo: "agarre", ang: 30 }, hacha: { ang: 30 },
  bL: { h: [9, -49], c: [3, -44], m: [-4, -42] },
  estela: "horario",
});
/* Adelante ligero: patada frontal */
const ADL_PATADA: Pose = con(AIRE, {
  nombre: "Aire adelante ligero: patada", texto: "Patada frontal con la planta de la bota: la pierna cercana sale estirada por debajo de la falda, que se levanta con el muslo; el cuerpo se echa atrás de contrapeso y la otra pierna se recoge.",
  N: [-6, -48], W: [-4, -38], C: [-1, -29], cab: [-8, -51], inc: -0.3, cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [4, -47], c: [11, -50], m: [16, -54], tipo: "abierta" },
  bD: { h: [-14, -46], c: [-18, -36], m: [-16, -47], tipo: "agarre", ang: -125 },
  pD: { cad: [-2, -29], rod: [8, -27], tob: [19, -25], punta: [21, -31] },
  pL: { cad: [3, -29], rod: [7, -21], tob: [0, -15], punta: [4, -12] },
  falda: { vuelo: [2, -3] },
  efectos: (g) => rayas(g, [[q(10, -19), q(18, -19)], [q(12, -33), q(19, -33)]]),
});
/* Adelante fuerte: hendidura a dos manos */
const ADF_ARRIBA: Pose = con(AD_ARRIBA, {
  nombre: "Aire adelante fuerte: arriba", texto: "Las dos manos en el mango por encima de la cabeza, la hachuela atrás; las piernas se van atrás de contrapeso.",
  bL: { h: [9, -49], c: [5, -59], m: [-2, -66] }, orden: { bL: "delante" },
  pL: { cad: [3, -30], rod: [-2, -22], tob: [-9, -27], punta: [-12, -23] },
  pD: { cad: [-5, -30], rod: [-11, -21], tob: [-17, -26], punta: [-20, -22] },
});
const ADF_TAJO: Pose = con(AD_TAJO, {
  nombre: "Aire adelante fuerte: hendidura", texto: "Hendidura a dos manos de arriba abajo, con todo el cuerpo volcado detrás del golpe y las piernas atrás.",
  bL: { h: [9, -49], c: [13, -42], m: [18, -37] }, orden: { bL: "delante" },
  bD: { h: [0, -48], c: [11, -42], m: [21, -36], tipo: "agarre", ang: 45 }, hacha: { ang: 45 },
  pL: { cad: [3, -30], rod: [-3, -24], tob: [-11, -28], punta: [-14, -24] },
  pD: { cad: [-5, -30], rod: [-12, -23], tob: [-19, -28], punta: [-22, -24] },
  estela: "horario",
});

/* Atrás (medio): coz hacia atrás con la pierna */
const AT_RECOGE: Pose = con(AIRE, { nombre: "Aire atrás: recoge", texto: "Mira por encima del hombro y recoge la pierna para la coz.", cab: [-3, -54], inc: 0.1, vcab: "perfil", pD: { cad: [-5, -30], rod: [-3, -22], tob: [-10, -19], punta: [-9, -15] } });
const AT_COZ: Pose = con(AIRE, {
  nombre: "Aire atrás: coz", texto: "Coz hacia atrás con el talón, la pierna estirada y el tronco doblado hacia delante para alargarla.",
  N: [5, -46], W: [2, -37], C: [-1, -29], cab: [6, -49], inc: 0.2, cara: { ojos: "furia", boca: "dientes" },
  pD: { cad: [-4, -29], rod: [-14, -27], tob: [-25, -26], punta: [-27, -30] },
  pL: { cad: [2, -29], rod: [8, -21], tob: [4, -13], punta: [9, -10] },
  bD: { h: [-4, -45], c: [-8, -36], m: [-6, -47], tipo: "agarre", ang: -125 },
  falda: { vuelo: [2, 0] },
  efectos: (g) => rayas(g, [[q(-12, -22), q(-4, -22)]]),
});
/* Atrás ligero: revés con el puño libre. La hachuela se va por delante del cuerpo para que el puño quede solo detrás
   (al hombro, la hoja tapaba el golpe) */
const ATL_CARGA: Pose = con(AIRE, {
  nombre: "Aire atrás ligero: carga", texto: "Cruza el puño libre por delante del pecho, a la altura de la barbilla, y enrosca el tronco hacia delante para soltar el revés.",
  N: [1, -50], cab: [1, -53], inc: 0.1, cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [9, -49], c: [14, -44], m: [6, -47] }, orden: { bL: "delante" },
});
const ATL_REVES: Pose = con(AIRE, {
  nombre: "Aire atrás ligero: revés", texto: "Revés hacia atrás con el puño libre: el tronco gira de espaldas, el brazo sale estirado a la altura del pecho y mira el golpe por encima del hombro; la hachuela se va por delante y las piernas adelante, de contrapeso.",
  vista: "tresEspalda", N: [1, -50], W: [0, -39], cab: [0, -53], inc: -0.15, vcab: "perfil", cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [-5, -48], c: [-15, -47], m: [-25, -46] }, orden: { bL: "delante" },
  bD: { h: [5, -47], c: [11, -41], m: [15, -46], tipo: "agarre", ang: -55 }, hacha: { ang: -55 },
  pL: { cad: [3, -30], rod: [12, -24], tob: [11, -15], punta: [16, -13] },
  pD: { cad: [-4, -30], rod: [5, -22], tob: [4, -13], punta: [9, -11] },
  efectos: (g) => rayas(g, [[q(-26, -52), q(-18, -52)], [q(-27, -41), q(-19, -41)]]),
});
/* Atrás fuerte: revés con la hachuela */
const ATF_CARGA: Pose = con(AIRE, { nombre: "Aire atrás fuerte: carga", texto: "Cruza la hachuela por delante del cuerpo para soltar el revés hacia atrás.", bD: { h: [-7, -47], c: [3, -42], m: [12, -45], tipo: "agarre", ang: -40 }, hacha: { ang: -40 }, cara: { ojos: "furia", boca: "dientes" } });
const ATF_REVES: Pose = con(AIRE, {
  nombre: "Aire atrás fuerte: revés", texto: "Revés brutal hacia atrás con la hachuela: el brazo estirado del todo y la hoja por delante del puño, el cuerpo girado tras ella y las piernas adelante de contrapeso; mira el golpe por encima del hombro.",
  vista: "tresEspalda", N: [1, -50], W: [0, -39], cab: [1, -53], inc: -0.1, vcab: "perfil", cara: { ojos: "furia", boca: "dientes" },
  bD: { h: [-8, -47], c: [-19, -46], m: [-29, -45], tipo: "agarre", ang: 175 }, hacha: { ang: 175 },
  bL: { h: [9, -49], c: [15, -45], m: [20, -47], tipo: "abierta" },
  pL: { cad: [3, -30], rod: [12, -24], tob: [11, -15], punta: [16, -13] },
  pD: { cad: [-4, -30], rod: [5, -22], tob: [4, -13], punta: [9, -11] },
  estela: "antihorario",
});

/* Arriba (medio): voltereta hacia atrás con un arco de la hachuela por encima */
const AR_CARGA: Pose = con(AIRE, { nombre: "Aire arriba: carga", texto: "Baja la hachuela por delante para soltarla hacia arriba.", bD: { h: [-7, -47], c: [2, -40], m: [10, -34], tipo: "agarre", ang: 60 }, hacha: { ang: 60 } });
const AR_ARCO: Pose = con(AIRE, {
  nombre: "Aire arriba: arco", texto: "Voltereta hacia atrás llevando la hachuela por encima de la cabeza en un arco amplio; la mira subir.",
  inc: -0.35, cara: { ojos: "furia", boca: "dientes" },
  bD: { h: [-7, -48], c: [-6, -60], m: [2, -68], tipo: "agarre", ang: -70 }, hacha: { ang: -70 },
  bL: { h: [9, -49], c: [15, -55], m: [17, -62], tipo: "abierta" },
  estela: true,
});
/* Arriba ligero: estocada hacia arriba con el mango */
const ARL_ESTOCADA: Pose = con(AIRE, {
  nombre: "Aire arriba ligero: estocada", texto: "Golpe corto hacia arriba con el pomo de la hachuela, el brazo estirado por encima de la cabeza.",
  inc: -0.3, bD: { h: [-7, -48], c: [-3, -59], m: [1, -69], tipo: "agarre", ang: 90 }, hacha: { ang: 90 },
  cara: { ojos: "furia", boca: "dientes" },
});
/* Arriba fuerte: hachuela arriba a dos manos */
const ARF_CARGA: Pose = con(AIRE, {
  nombre: "Aire arriba fuerte: carga", texto: "Las dos manos en el mango, abajo, delante de las rodillas.",
  bD: { h: [-7, -47], c: [0, -40], m: [5, -33], tipo: "agarre", ang: 100 }, hacha: { ang: 100 },
  bL: { h: [9, -49], c: [10, -41], m: [7, -33] }, orden: { bL: "delante" },
});
const ARF_TAJO: Pose = con(AIRE, {
  nombre: "Aire arriba fuerte: tajo", texto: "Se estira entera hacia arriba con la hachuela a dos manos sobre la cabeza; las piernas juntas y estiradas hacia abajo.",
  C: [0, -27], W: [0, -37], N: [0, -49], cab: [-1, -52], inc: -0.3, cara: { ojos: "furia", boca: "dientes" },
  bD: { h: [-7, -47], c: [-10, -59], m: [-2, -70], tipo: "agarre", ang: -90 }, hacha: { ang: -90 },
  bL: { h: [8, -47], c: [11, -59], m: [2, -70] }, orden: { bL: "delante" },
  pL: { cad: [3, -27], rod: [4, -16], tob: [3, -6], punta: [6, -1] },
  pD: { cad: [-4, -27], rod: [-4, -16], tob: [-4, -6], punta: [-2, -1] },
  falda: { vuelo: [0, 2] },
  estela: true,
});

/* Abajo (medio): pisotón con los dos pies */
const AB_RECOGE: Pose = con(AIRE, { nombre: "Aire abajo: recoge", texto: "Sube las rodillas al pecho para pisotear.", pL: { cad: [3, -30], rod: [9, -32], tob: [7, -23], punta: [11, -20] }, pD: { cad: [-5, -30], rod: [1, -32], tob: [-2, -22], punta: [2, -19] } });
const AB_PISOTON: Pose = con(AIRE, {
  nombre: "Aire abajo: pisotón", texto: "Pisotón con las dos botas estiradas hacia abajo, los brazos arriba para empujar con todo el peso; la falda sube.",
  C: [-1, -27], W: [-1, -36], N: [-1, -48], cab: [-2, -51], inc: 0.25, cara: { ojos: "furia", boca: "dientes" },
  pL: { cad: [3, -27], rod: [3, -16], tob: [3, -6], punta: [5, 1] },
  pD: { cad: [-4, -27], rod: [-4, -16], tob: [-4, -6], punta: [-3, 1] },
  bL: { h: [9, -46], c: [15, -53], m: [17, -60], tipo: "abierta" },
  falda: { vuelo: [0, -4] },
  efectos: (g) => rayas(g, [[q(-8, -12), q(-8, -4)], [q(9, -12), q(9, -4)]]),
});
/* Abajo ligero: rodillazo y pomo abajo */
const ABL_GOLPE: Pose = con(AIRE, {
  nombre: "Aire abajo ligero: pomo", texto: "Golpe corto hacia abajo con el pomo: el brazo baja estirado por delante, con la hachuela de punta hacia arriba y el pomo por debajo del puño; las piernas se doblan hacia atrás para dejar el golpe por debajo de todo.",
  N: [4, -46], W: [1, -37], cab: [6, -49], inc: 0.5, cara: { ojos: "furia", boca: "dientes" },
  bD: { h: [-1, -43], c: [4, -33], m: [7, -23], tipo: "agarre", ang: -95 }, hacha: { ang: -95 },
  bL: { h: [11, -45], c: [17, -44], m: [21, -48], tipo: "abierta" },
  pL: { cad: [3, -30], rod: [5, -22], tob: [-3, -24], punta: [-6, -21] },
  pD: { cad: [-5, -30], rod: [-5, -22], tob: [-13, -25], punta: [-16, -22] },
  efectos: (g) => rayas(g, [[q(3, -34), q(3, -27)], [q(11, -34), q(11, -27)]]),
});
/* Abajo fuerte: hachazo en picado */
const ABF_ARRIBA: Pose = con(ADF_ARRIBA, { nombre: "Aire abajo fuerte: arriba", texto: "Las dos manos arriba con la hachuela, encogida, antes de caer en picado." });
const ABF_PICADO: Pose = con(AIRE, {
  nombre: "Aire abajo fuerte: picado", texto: "Se lanza en picado con la hachuela a dos manos por delante y hacia abajo, la hoja primero; las piernas atrás.",
  N: [3, -46], W: [1, -37], C: [-1, -29], cab: [5, -48], inc: 0.6, cara: { ojos: "furia", boca: "dientes" },
  bD: { h: [0, -44], c: [4, -33], m: [6, -22], tipo: "agarre", ang: 85 }, hacha: { ang: 85 },
  bL: { h: [7, -45], c: [9, -34], m: [8, -23] }, orden: { bL: "delante" },
  pL: { cad: [3, -29], rod: [-3, -23], tob: [-10, -28], punta: [-13, -24] },
  pD: { cad: [-4, -29], rod: [-11, -22], tob: [-18, -27], punta: [-21, -23] },
  falda: { vuelo: [0, -3] },
  efectos: (g) => rayas(g, [[q(-2, -70), q(-2, -60)], [q(4, -72), q(4, -62)]]),
});

const GOLPES_AIRE: Partial<Record<IdGolpe, Clave[]>> = {
  aire_neutro: [[0, AN_CARGA], [6, AN_GIRO], [14, AIRE_RECOGE]],
  aire_neutro_l: [[0, ANL_ATRAS], [3, ANL_CABEZAZO], [9, AIRE_RECOGE]],
  aire_neutro_f: [[0, ANF_CARGA], [9, ANF_GIRO], [21, AIRE_RECOGE]],
  aire_adelante: [[0, AD_ARRIBA], [8, AD_TAJO], [16, AIRE_RECOGE]],
  aire_adelante_l: [[0, con(AIRE, { nombre: "Aire adelante ligero: recoge", texto: "Recoge la rodilla para patear.", pD: { cad: [-5, -30], rod: [4, -33], tob: [6, -24], punta: [11, -22] } })], [4, ADL_PATADA], [10, AIRE_RECOGE]],
  aire_adelante_f: [[0, ADF_ARRIBA], [12, ADF_TAJO], [20, AIRE_RECOGE]],
  aire_atras: [[0, AT_RECOGE], [6, AT_COZ], [12, AIRE_RECOGE]],
  aire_atras_l: [[0, ATL_CARGA], [4, ATL_REVES], [9, AIRE_RECOGE]],
  aire_atras_f: [[0, ATF_CARGA], [11, ATF_REVES], [18, AIRE_RECOGE]],
  aire_arriba: [[0, AR_CARGA], [6, AR_ARCO], [14, AIRE_RECOGE]],
  aire_arriba_l: [[0, AR_CARGA], [4, ARL_ESTOCADA], [10, AIRE_RECOGE]],
  aire_arriba_f: [[0, ARF_CARGA], [10, ARF_TAJO], [18, AIRE_RECOGE]],
  aire_abajo: [[0, AB_RECOGE], [10, AB_PISOTON], [17, AIRE_RECOGE]],
  aire_abajo_l: [[0, AB_RECOGE], [5, ABL_GOLPE], [11, AIRE_RECOGE]],
  aire_abajo_f: [[0, ABF_ARRIBA], [14, ABF_PICADO], [22, AIRE_RECOGE]],
};
/* Giro del cuerpo entero por fotograma en los aéreos que giran */
function vuelta(t: number, ini: number, fin: number, vueltas: number, antes = 0): number {
  if (t < ini) return antes * (t / Math.max(1, ini));
  if (t > fin) return 0;
  return ((t - ini) / (fin - ini + 1)) * vueltas * Math.PI * 2;
}
const GIRO_AEREO: Partial<Record<IdGolpe, (t: number) => number>> = {
  aire_neutro: (t) => vuelta(t, 6, 13, 1, -0.3),
  aire_neutro_f: (t) => vuelta(t, 9, 20, 2, -0.4),
  aire_adelante: (t) => (t < 8 ? -0.3 : t <= 15 ? 0.5 : 0),
  aire_adelante_f: (t) => (t < 12 ? -0.35 : t <= 19 ? 0.5 : 0),
  aire_arriba: (t) => (t < 6 ? 0.2 : t <= 13 ? -((t - 6) / 8) * Math.PI * 2 : 0),
  aire_abajo_f: (t) => (t < 14 ? -0.2 : t <= 21 ? 0.35 : 0),
  aire_atras: (t) => (t >= 6 && t <= 11 ? 0.3 : 0),
};

/* ---------- Especiales, agarres y Cacería ----------
   Los arpones se lanzan con el brazo izquierdo: como en el arpón de caza, al lanzar el pecho gira hacia la cámara y
   ese brazo pasa por delante del cuerpo (si no, la cabeza lo tapa). */

/* Arpón encadenado (sale en el fotograma 10, desde la altura del hombro) */
const ARPON_SACA: Pose = con(GUARDIA, {
  nombre: "Arpón: saca", texto: "Echa la mano libre a la espalda y saca un arpón por encima del hombro.",
  bL: { h: [8, -43], c: [3, -47], m: [1, -56] }, arpon: { ang: -60, mano: "L" }, cara: { ojos: "atentos" },
});
const ARPON_ARMA: Pose = con(GUARDIA, {
  nombre: "Arpón: arma", texto: "Arma el arpón delante del pecho, bajo la barbilla, con el codo por delante; adelanta el pie y gira el pecho hacia la cámara.",
  C: [0, -24], W: [1, -33], N: [1, -45], cab: [1, -48], vcab: "perfil", cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [9, -42], c: [15, -33], m: [5, -37] }, arpon: { ang: -10, mano: "L", m: [5, -38] },
  pL: { cad: [3, -24], rod: [10, -13], tob: [13, -3], punta: [19, -1] },
  orden: { bL: "delante" },
});
const ARPON_LANZA: Pose = {
  nombre: "Arpón: lanza", texto: "Lanza: el brazo libre se estira entero hacia el rival con la mano abierta tras el arpón, todo el peso sobre el pie de delante; la hachuela sigue al hombro.",
  C: [2, -23], W: [5, -32], N: [8, -44], vista: "tres", cab: [9, -47], inc: 0.05, vcab: "perfil", cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [12, -42], c: [19, -43], m: [26, -44], tipo: "abierta" },
  bD: { h: [-3, -41], c: [-8, -32], m: [-5, -44], tipo: "agarre", ang: -125 }, hacha: { ang: -125, detras: true },
  pL: { cad: [5, -23], rod: [13, -13], tob: [17, -3], punta: [23, -1] },
  pD: { cad: [-2, -22], rod: [-6, -12], tob: [-10, -4], punta: [-5, -1] },
  coletas: [[0, 0, 150, -2, 17], [0, 0, 140, -2, 16]], cola: [-3, -22, 170, 3, 11],
  orden: { bL: "delante" },
  efectos: (g) => rayas(g, [[q(2, -48), q(10, -46)]]),
};
const ARPON_RECOGE: Pose = con(ARPON_LANZA, {
  nombre: "Arpón: recoge", texto: "Cierra el puño delante del pecho sujetando la cadena y vuelve a plantarse.",
  C: [1, -24], W: [3, -33], N: [5, -45], cab: [5, -48], inc: 0, cara: { ojos: "atentos" },
  bL: { h: [11, -43], c: [17, -36], m: [21, -40] },
  pL: { cad: [4, -24], rod: [10, -13], tob: [12, -3], punta: [18, -1] },
  efectos: undefined,
});
/* Tirar de la cadena (el tirón en el fotograma 6) */
const TIRA_AGARRA: Pose = con(ARPON_RECOGE, {
  nombre: "Tirar: agarra", texto: "Agarra la cadena con las dos manos por delante, la hachuela colgando del puño.",
  bL: { h: [11, -43], c: [17, -38], m: [22, -40] }, bD: { h: [-2, -42], c: [6, -38], m: [16, -39], tipo: "agarre", ang: 100 }, hacha: { ang: 100 },
});
const TIRA_TIRON: Pose = {
  nombre: "Tirar: tirón", texto: "Tirón con todo el cuerpo: se echa atrás sobre el pie de atrás, los dos puños a la cadera y los dientes apretados.",
  C: [-3, -22], W: [-6, -31], N: [-9, -42], vista: "tres", cab: [-9, -45], inc: -0.2, vcab: "perfil", cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [-1, -40], c: [5, -33], m: [2, -29] }, bD: { h: [-14, -38], c: [-10, -30], m: [-1, -30], tipo: "agarre", ang: 100 }, hacha: { ang: 100 },
  pL: { cad: [1, -22], rod: [9, -12], tob: [14, -3], punta: [20, -1] },
  pD: { cad: [-7, -21], rod: [-11, -11], tob: [-12, -3], punta: [-6, -1] },
  coletas: [[0, 0, 60, -3, 16], [0, 0, 52, -3, 15]], cola: [-8, -20, 135, 6, 13],
  orden: { bL: "delante" },
  efectos: (g) => polvo(g, q(-14, 0), -1, 3),
};
/* Estudiar a la presa (marca en el fotograma 12) */
const ESTUDIA: Pose = con(GUARDIA, {
  nombre: "Estudiar a la presa", texto: "Se inclina hacia delante con la mano de visera sobre los ojos, mirando fijo al rival con el puro entre los dientes.",
  C: [0, -24], W: [2, -33], N: [5, -44], cab: [6, -47], inc: 0.15, vcab: "perfil", cara: { ojos: "atentos", brasa: true },
  bL: { h: [12, -42], c: [19, -50], m: [15, -57], tipo: "abierta" },   // visera en la frente, por encima de los ojos
  orden: { bL: "delante", cabezaEncima: false },
  efectos: (g) => humo(g, q(16, -55)),
});
const ESTUDIA_INCLINA: Pose = con(ESTUDIA, { nombre: "Estudiar: se inclina", texto: "Adelanta la cabeza y sube la mano a la frente.", N: [3, -44], cab: [3, -47], bL: { h: [10, -42], c: [16, -42], m: [15, -48], tipo: "abierta" }, efectos: undefined });
/* Escalada: lanza un arpón con cuerda hacia arriba y tira de sí misma */
const ESCALA_ARMA: Pose = con(IMPULSO, { nombre: "Escalada: arma", texto: "Agachada, arma un arpón con cuerda mirando hacia arriba.", inc: -0.35, bL: { h: [12, -35], c: [8, -30], m: [12, -40] }, arpon: { ang: -80, mano: "L" }, orden: { bL: "delante" } });
const ESCALA_LANZA: Pose = con(SUBE, {
  nombre: "Escalada: lanza", texto: "Salta lanzando el arpón hacia arriba con el brazo estirado; la cuerda la sostiene.",
  bL: { h: [10, -48], c: [12, -59], m: [13, -70], tipo: "abierta" }, inc: -0.35,
});
const ESCALA_SUBE: Pose = con(SUBE, {
  nombre: "Escalada: sube", texto: "Colgada de la cuerda, tira de sí misma hacia arriba con la mano libre cerrada sobre la cuerda.",
  bL: { h: [10, -48], c: [14, -57], m: [12, -66] }, inc: -0.3, cara: { ojos: "furia", boca: "dientes" },
});
/* Trampa de mandíbula (se coloca en el fotograma 14, delante) */
const TRAMPA_SACA: Pose = con(AGACHADA, {
  nombre: "Trampa: saca", texto: "Se agacha y saca de la cintura la trampa de mandíbula.",
  bL: { h: [14, -31], c: [9, -25], m: [4, -21] }, orden: { bL: "delante" }, cara: { ojos: "atentos" },
});
const TRAMPA_PONE: Pose = {
  nombre: "Trampa: la planta", texto: "Agachada sobre una rodilla, planta la trampa abierta en el suelo delante de ella con la mano estirada.",
  C: [1, -14], W: [5, -23], N: [10, -34], vista: "perfil", cab: [13, -36], inc: 0.45, cara: { ojos: "atentos" },
  bL: { h: [10, -33], c: [16, -21], m: [21, -7], tipo: "abierta" },
  bD: { h: [8, -31], c: [3, -24], m: [5, -34], tipo: "agarre", ang: -130 }, hacha: { ang: -130 },
  pL: { cad: [4, -14], rod: [13, -11], tob: [13, -3], punta: [19, -1] },
  pD: { cad: [-2, -13], rod: [-6, -3], tob: [-14, -3], punta: [-17, -1] },
  coletas: [[0, 0, 150, -2, 15], [0, 0, 140, -2, 14]], cola: [-3, -12, 175, 3, 10],
  orden: { bL: "delante" },
};
/* En el aire: arpón en picado, estudiar desde arriba y trampa lanzada */
const AIRE_ARPON_ARMA: Pose = con(AIRE, { nombre: "Arpón en picado: arma", texto: "En el aire, arma el arpón delante del pecho, apuntando abajo.", bL: { h: [9, -49], c: [15, -40], m: [5, -43] }, arpon: { ang: 25, mano: "L", m: [5, -44] }, orden: { bL: "delante" }, cara: { ojos: "furia", boca: "dientes" } });
const AIRE_ARPON_LANZA: Pose = con(AIRE, {
  nombre: "Arpón en picado: lanza", texto: "Lanza el arpón hacia abajo y adelante con el brazo estirado; el cuerpo se vuelca tras él.",
  N: [2, -50], cab: [4, -52], inc: 0.35, cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [10, -48], c: [17, -42], m: [22, -35], tipo: "abierta" }, orden: { bL: "delante" },
});
const AIRE_ESTUDIA: Pose = con(AIRE, {
  nombre: "Estudiar desde arriba", texto: "Casi quieta en el aire, recogida, con la mano de visera mirando hacia abajo al rival.",
  inc: 0.3, cara: { ojos: "atentos", brasa: true }, bL: { h: [9, -49], c: [15, -54], m: [10, -58], tipo: "abierta" }, orden: { bL: "delante" },
});
const AIRE_TRAMPA_ALZA: Pose = con(AIRE, { nombre: "Trampa lanzada: alza", texto: "Alza la trampa con la mano libre por encima de la cabeza.", bL: { h: [9, -49], c: [12, -59], m: [9, -68] }, orden: { bL: "delante" }, cara: { ojos: "furia", boca: "dientes" } });
const AIRE_TRAMPA_LANZA: Pose = con(AIRE, { nombre: "Trampa lanzada: suelta", texto: "La lanza hacia abajo con fuerza, el brazo estirado hacia el suelo.", inc: 0.35, bL: { h: [9, -49], c: [12, -40], m: [12, -30], tipo: "abierta" }, orden: { bL: "delante" } });

/* Agarre y lanzamientos (el rival agarrado delante, a la altura del pecho) */
const AGARRE_ALCANZA: Pose = con(GUARDIA, {
  nombre: "Agarre: alcanza", texto: "Se lanza a por el rival con la mano libre abierta por delante, el cuerpo volcado y la hachuela echada atrás de contrapeso.",
  C: [2, -23], W: [5, -32], N: [9, -43], cab: [10, -46], vcab: "perfil", cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [13, -41], c: [20, -40], m: [27, -41], tipo: "abierta" },
  // el brazo de la hachuela va con el hombro (antes se quedaba en el sitio de la guardia, tieso y separado del cuerpo)
  bD: { h: [0, -40], c: [-6, -33], m: [-10, -41], tipo: "agarre", ang: -140 }, hacha: { ang: -140, detras: true },
  pL: { cad: [5, -23], rod: [13, -13], tob: [17, -3], punta: [23, -1] },
  orden: { bL: "delante" },
});
/* La mano se cierra sobre el aire: se pasa de largo y luego se rehace */
const AGARRE_FALLA: Pose = con(AGARRE_ALCANZA, {
  nombre: "Agarre: falla", texto: "La mano se cierra sobre el aire: se pasa de largo volcada sobre el pie de delante, con el talón de atrás levantado, la hachuela rezagada atrás y los dientes apretados.",
  C: [4, -22], W: [8, -31], N: [13, -41], cab: [15, -44], inc: 0.3,
  bD: { h: [4, -38], c: [-3, -32], m: [-8, -38], tipo: "agarre", ang: -148 }, hacha: { ang: -148, detras: true },
  bL: { h: [16, -40], c: [23, -38], m: [29, -37], tipo: "puno" },
  pL: { cad: [7, -22], tob: [20, -3], punta: [26, -1] }, pD: { cad: [-1, -21], tob: [-9, -4], punta: [-5, -1] },
});
const AGARRE_REHACE: Pose = con(GUARDIA, {
  nombre: "Agarre: se rehace", texto: "Recupera el equilibrio echando el peso atrás y sacude la mano vacía camino de la cadera; la hachuela vuelve al hombro.",
  C: [1, -23], W: [2, -32], N: [3, -44], cab: [3, -47], cara: { ojos: "entornados", boca: "dientes" },
  bD: { h: [-6, -41], c: [-10, -32], m: [-8, -43], tipo: "agarre", ang: -125 }, hacha: { ang: -125, detras: true },
  bL: { h: [11, -42], c: [17, -37], m: [15, -31], tipo: "abierta" },
  pL: { cad: [4, -23], tob: [13, -3], punta: [19, -1] },
});
const SUJETA: Pose = con(AGARRE_ALCANZA, {
  nombre: "Sujeta", texto: "Lo tiene agarrado del cuello de la ropa con el puño libre, a un palmo, la hachuela al hombro amenazando.",
  bL: { h: [12, -41], c: [17, -36], m: [22, -40] }, cara: { ojos: "entornados", brasa: true },
  bD: { h: [0, -40], c: [-4, -31], m: [-2, -44], tipo: "agarre", ang: -118 }, hacha: { ang: -118, detras: true },
});
const LANZA_ADELANTE_CARGA: Pose = con(SUJETA, {
  nombre: "Lanzar adelante: carga", texto: "Tira del rival hacia su pecho y se echa atrás sobre el pie de atrás, enroscando el hombro para empujarlo con todo el cuerpo.",
  C: [-2, -23], W: [-1, -32], N: [0, -44], cab: [0, -47], inc: -0.05, cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [9, -42], c: [12, -35], m: [17, -40] },
  bD: { h: [-9, -41], c: [-13, -32], m: [-11, -43], tipo: "agarre", ang: -125 }, hacha: { ang: -125, detras: true },
  pL: { cad: [2, -23], tob: [11, -3], punta: [17, -1] }, pD: { cad: [-6, -23], tob: [-11, -3], punta: [-5, -1] },
});
const LANZA_ADELANTE: Pose = {
  nombre: "Lanzar adelante", texto: "Lo despide de un empujón con todo el cuerpo: el pie de delante pisa fuerte hacia el rival, la pierna de atrás se estira, el brazo libre sale recto con la palma abierta y la hachuela se va atrás de contrapeso.",
  C: [5, -22], W: [9, -31], N: [14, -41], vista: "perfil", cab: [17, -44], inc: 0.3, cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [15, -40], c: [23, -40], m: [31, -41], tipo: "abierta" },
  bD: { h: [11, -38], c: [4, -33], m: [-3, -38], tipo: "agarre", ang: -160 }, hacha: { ang: -160 },
  pL: { cad: [7, -22], tob: [21, -3], punta: [27, -1] },
  pD: { cad: [3, -21], tob: [-11, -3], punta: [-6, -1] },
  coletas: [[0, 0, 172, -2, 18], [0, 0, 165, -2, 17]], cola: [0, -21, 185, -2, 6],
  falda: { vuelo: [-4, -1] },
  orden: { bL: "delante" },
  efectos: (g) => { polvo(g, q(24, 0), 1, 3); rayas(g, [[q(-4, -47), q(4, -47)], [q(-6, -36), q(2, -36)]]); },
};
const LANZA_ADELANTE_VUELVE: Pose = con(LANZA_ADELANTE, {
  nombre: "Lanzar adelante: vuelve", texto: "Recoge el brazo y el peso vuelve atrás; la hachuela va camino del hombro.",
  C: [3, -23], W: [6, -32], N: [10, -43], cab: [12, -46], inc: 0.15, cara: { ojos: "entornados" },
  bL: { h: [13, -42], c: [20, -38], m: [25, -35], tipo: "abierta" },
  bD: { h: [7, -40], c: [0, -33], m: [-3, -43], tipo: "agarre", ang: -135 }, hacha: { ang: -135 },
  pL: { cad: [6, -23], tob: [18, -3], punta: [24, -1] },
  falda: { vuelo: [-2, 0] }, efectos: undefined,
});
const LANZA_ATRAS_GIRA: Pose = con(SUJETA, { nombre: "Lanzar atrás: gira", texto: "Gira sobre sí misma arrastrando al rival por delante.", vista: "frente", bL: { h: [8, -42], c: [12, -36], m: [6, -38] }, cara: { ojos: "furia", boca: "dientes" } });
const LANZA_ATRAS: Pose = con(GUARDIA, {
  nombre: "Lanzar atrás", texto: "Lo suelta por detrás de ella con el brazo libre estirado hacia atrás, de espaldas a la cámara.",
  vista: "tresEspalda", vcab: "perfil", cab: [-3, -48], cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [-6, -43], c: [-14, -45], m: [-22, -47], tipo: "abierta" }, orden: { bL: "delante" },
});
const LANZA_ARRIBA: Pose = con(GUARDIA, {
  nombre: "Lanzar arriba", texto: "Lo lanza por encima de la cabeza estirándose entera de puntillas: el brazo libre recto hacia arriba, la espalda arqueada y la hachuela que sube con el otro brazo para dar impulso.",
  C: [0, -26], W: [0, -35], N: [-1, -47], cab: [-2, -50], inc: -0.35, cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [8, -45], c: [11, -57], m: [11, -68], tipo: "abierta" }, orden: { bL: "delante" },
  bD: { h: [-10, -44], c: [-15, -53], m: [-12, -61], tipo: "agarre", ang: -105 }, hacha: { ang: -105 },
  pL: { cad: [3, -26], rod: [5, -14], tob: [6, -4], punta: [10, 0] }, pD: { cad: [-5, -26], rod: [-6, -14], tob: [-7, -4], punta: [-4, 0] },
  falda: { vuelo: [0, 2] },
  efectos: (g) => rayas(g, [[q(16, -66), q(16, -58)], [q(6, -70), q(6, -62)]]),
});
const LANZA_ARRIBA_MIRA: Pose = con(GUARDIA, {
  nombre: "Lanzar arriba: lo mira", texto: "Baja los talones y sigue con la vista al rival que sube, el brazo libre todavía en alto.",
  C: [0, -24], W: [0, -33], N: [-1, -45], cab: [-2, -48], inc: -0.3, cara: { ojos: "atentos", boca: "dientes" },
  bL: { h: [8, -43], c: [13, -52], m: [14, -60], tipo: "abierta" }, orden: { bL: "delante" },
  bD: { h: [-11, -42], c: [-16, -42], m: [-13, -50], tipo: "agarre", ang: -112 }, hacha: { ang: -112 },
});
const LANZA_ARRIBA_CARGA: Pose = con(SUJETA, {
  nombre: "Lanzar arriba: carga", texto: "Se agacha bajo el rival con las rodillas dobladas y mete el brazo por debajo para levantarlo.",
  C: [2, -18], W: [5, -27], N: [9, -38], cab: [10, -41], inc: 0.2,
  bL: { h: [13, -37], c: [17, -31], m: [21, -37] },
  bD: { h: [0, -35], c: [-5, -27], m: [-3, -38], tipo: "agarre", ang: -120 }, hacha: { ang: -120, detras: true },
  pL: { cad: [5, -18], tob: [12, -3], punta: [18, -1] }, pD: { cad: [-1, -18], tob: [-9, -3], punta: [-3, -1] },
});
const LANZA_ABAJO_ALZA: Pose = con(LANZA_ARRIBA, { nombre: "Lanzar abajo: alza", texto: "Lo alza agarrado por encima de la cabeza para estamparlo.", bL: { h: [9, -45], c: [14, -55], m: [15, -63] }, bD: GUARDIA.bD, hacha: GUARDIA.hacha, efectos: undefined });
const LANZA_ABAJO: Pose = con(AGACHADA, {
  nombre: "Lanzar abajo: estampa", texto: "Lo estampa contra el suelo delante de ella con todo el peso, agachándose con él.",
  C: [1, -15], W: [5, -24], N: [10, -35], vista: "perfil", cab: [13, -37], inc: 0.5, cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [10, -34], c: [17, -24], m: [22, -12], tipo: "abierta" }, orden: { bL: "delante" },
  efectos: (g) => polvo(g, q(24, 0), 1, 4),
});
/* Golpes al agarrado: pomo, rodillazo y hachazo */
/* el mango hacia atrás: golpea con el pomo desde arriba, por encima del hombro del agarrado (a la altura del pecho
   lo tapaba él) */
const AG_POMO: Pose = con(SUJETA, { nombre: "Agarrado: pomo", texto: "Le da con el pomo de la hachuela desde arriba sin soltarlo, volcada sobre él: el brazo pasa por detrás de la cabeza y el pomo cae sobre la cabeza del agarrado.", N: [10, -43], cab: [11, -46], inc: 0.25, bD: { h: [-1, -42], c: [4, -56], m: [15, -59], tipo: "agarre", ang: -95 }, hacha: { ang: -95 }, orden: { bL: "delante", bD: "detras" }, cara: { ojos: "furia", boca: "dientes" }, efectos: (g) => rayas(g, [[q(19, -66), q(19, -58)], [q(23, -64), q(23, -57)]]) });
/* la rodilla la sube la pierna cercana: la lejana quedaba detrás de la falda y del agarrado */
const AG_RODILLA: Pose = con(SUJETA, { nombre: "Agarrado: rodillazo", texto: "Rodillazo al estómago: tira de él hacia abajo, se dobla sobre él y sube la rodilla cercana bien alta.", N: [10, -42], cab: [11, -45], inc: 0.3, bL: { h: [12, -40], c: [16, -34], m: [20, -36] }, pL: { cad: [4, -24], tob: [9, -3], punta: [15, -1] }, pD: { cad: [-3, -24], rod: [8, -33], tob: [7, -22], punta: [12, -21] }, falda: { vuelo: [1, -2] }, cara: { ojos: "furia", boca: "dientes" }, efectos: (g) => rayas(g, [[q(0, -38), q(6, -38)], [q(-1, -31), q(5, -31)]]) });
const AG_HACHA_ALZA: Pose = con(SUJETA, { nombre: "Agarrado: alza", texto: "Sin soltarlo, alza la hachuela por encima de la cabeza.", bD: { h: [-2, -42], c: [-6, -55], m: [0, -63], tipo: "agarre", ang: -150 }, hacha: { ang: -150 }, cara: { ojos: "furia", boca: "dientes", brasa: true } });
const AG_HACHAZO: Pose = con(SUJETA, {
  nombre: "Agarrado: hachazo", texto: "Hachazo de arriba abajo sobre el agarrado, volcada sobre él.",
  N: [12, -42], cab: [13, -45], inc: 0.3,
  bD: { h: [5, -40], c: [14, -38], m: [22, -33], tipo: "agarre", ang: 40 }, hacha: { ang: 40 }, cara: { ojos: "furia", boca: "dientes" },
  estela: "horario",
});
/* el arpón se clava desde arriba, en el hombro del agarrado: a la altura del pecho lo tapaba su cuerpo */
/* el brazo pasa por detrás de la cabeza: por delante tapaba la cara */
const AG_CLAVA_ALZA: Pose = con(SUJETA, { nombre: "Agarrado: alza el arpón", texto: "Sin soltar al agarrado, saca un arpón y lo alza por encima de la cabeza, de punta hacia él.", bL: { h: [11, -42], c: [12, -54], m: [11, -65] }, arpon: { ang: 70, mano: "L" }, orden: { bL: "detras" }, cara: { ojos: "furia", boca: "dientes" } });
const AG_CLAVA: Pose = con(SUJETA, { nombre: "Agarrado: clava el arpón", texto: "Le clava el arpón con cadena de arriba abajo en el hombro, a quemarropa, volcada sobre el golpe.", N: [11, -43], cab: [12, -46], inc: 0.25, bL: { h: [13, -42], c: [17, -53], m: [21, -60] }, arpon: { ang: 70, mano: "L" }, orden: { bL: "detras" }, cara: { ojos: "furia", boca: "dientes" }, efectos: (g) => rayas(g, [[q(17, -70), q(20, -63)], [q(23, -70), q(25, -64)]]) });

/* Ataque al levantarse: barrido a ras de suelo girando sobre una rodilla */
const LEVANTA_BARRE: Pose = con(MA_BARRE, { nombre: "Levantarse: barrido", texto: "Se levanta barriendo con la hachuela a ras de suelo alrededor de ella para quitarse al rival de encima." });

/* Cacería (definitiva): abanico de tres arpones, tirón de todos y remate */
const CAZA_ABANICO: Pose = con(ARPON_ARMA, { nombre: "Cacería: abanico", texto: "Saca los tres arpones a la vez, en abanico entre los dedos, y los arma junto a la oreja.", arpon: { ang: -10, mano: "L", m: [5, -38] }, efectos: (g) => { arponEnMano(g, q(5, -40), -25); arponEnMano(g, q(5, -36), 5); } });
const CAZA_LANZA: Pose = con(ARPON_LANZA, { nombre: "Cacería: lanza", texto: "Lanza los tres arpones en abanico con el brazo estirado." });
const CAZA_SUJETA: Pose = con(TIRA_AGARRA, { nombre: "Cacería: sujeta", texto: "Sujeta las tres cadenas con las dos manos, tensándolas." });
const CAZA_TIRA: Pose = con(TIRA_TIRON, { nombre: "Cacería: tira", texto: "Tira de las tres cadenas a la vez con todo el cuerpo." });
const CAZA_ALZA: Pose = con(AG_HACHA_ALZA, { nombre: "Cacería: alza", texto: "Suelta las cadenas y alza la hachuela a dos manos para el remate.", bL: { h: [12, -41], c: [8, -54], m: [1, -63] }, orden: { bL: "delante" } });
const CAZA_REMATE: Pose = con(MEDIO_TAJO, { nombre: "Cacería: remate", texto: "Remate brutal con la hachuela de arriba abajo sobre las presas que llegan arrastradas.", bD: { h: [14, -37], c: [22, -33], m: [30, -26], tipo: "agarre", ang: 45 }, hacha: { ang: 45 }, estela: "horario" });

const GOLPES_ESPECIALES: Partial<Record<IdGolpe, Clave[]>> = {
  esp_neutral: [[0, ARPON_SACA], [5, ARPON_ARMA], [10, ARPON_LANZA], [18, ARPON_RECOGE], [27, GUARDIA]],
  esp_alt: [[0, TIRA_AGARRA], [5, TIRA_TIRON], [15, ARPON_RECOGE], [21, GUARDIA]],
  esp_lado: [[0, ESTUDIA_INCLINA], [6, ESTUDIA], [24, ESTUDIA_INCLINA], [27, GUARDIA]],
  esp_arriba: [[0, ESCALA_ARMA], [4, ESCALA_LANZA], [8, ESCALA_SUBE]],
  esp_abajo: [[0, TRAMPA_SACA], [8, TRAMPA_PONE], [20, AGACHADA], [25, INCORPORA]],
  esp_neutral_aire: [[0, AIRE_ARPON_ARMA], [10, AIRE_ARPON_LANZA], [22, AIRE_RECOGE]],
  esp_lado_aire: [[0, AIRE_ESTUDIA], [28, AIRE_RECOGE]],
  esp_abajo_aire: [[0, AIRE_TRAMPA_ALZA], [10, AIRE_TRAMPA_LANZA], [20, AIRE_RECOGE]],
  agarre: [[0, GUARDIA], [3, AGARRE_ALCANZA], [12, AGARRE_FALLA], [18, AGARRE_REHACE], [24, GUARDIA]],
  lanzar_adelante: [[0, SUJETA], [3, LANZA_ADELANTE_CARGA], [6, LANZA_ADELANTE], [12, LANZA_ADELANTE_VUELVE], [18, GUARDIA]],
  lanzar_atras: [[0, SUJETA], [5, LANZA_ATRAS_GIRA], [11, LANZA_ATRAS], [22, GUARDIA]],
  lanzar_arriba: [[0, LANZA_ARRIBA_CARGA], [7, LANZA_ARRIBA], [12, LANZA_ARRIBA_MIRA], [18, GUARDIA]],
  lanzar_abajo: [[0, SUJETA], [5, LANZA_ABAJO_ALZA], [12, LANZA_ABAJO], [24, INCORPORA]],
  agarre_ligero: [[0, SUJETA], [3, AG_POMO], [9, SUJETA]],
  agarre_medio: [[0, SUJETA], [7, AG_RODILLA], [15, SUJETA]],
  agarre_fuerte: [[0, SUJETA], [6, AG_HACHA_ALZA], [16, AG_HACHAZO], [28, MEDIO_VUELTA]],
  agarre_especial: [[0, SUJETA], [3, AG_CLAVA_ALZA], [6, AG_CLAVA], [12, LANZA_ADELANTE], [17, LANZA_ADELANTE_VUELVE], [22, GUARDIA]],
  levantarse: [[0, MA_CARGA], [7, LEVANTA_BARRE], [16, MA_RECOGE], [22, INCORPORA]],
  definitiva: [[0, CAZA_ABANICO], [10, CAZA_LANZA], [20, CAZA_SUJETA], [36, CAZA_TIRA], [42, CAZA_ALZA], [46, CAZA_REMATE], [56, MEDIO_INERCIA], [62, MEDIO_VUELTA], [68, GUARDIA]],
};

/* ---------- Reacciones y estados ---------- */

/* Guardia (bloqueo): la hachuela cruzada por delante, la mano libre empujando el mango */
const BLOQUEA: Pose = {
  nombre: "Bloquea", texto: "Se cubre con la hachuela cruzada por delante del cuerpo, el mango agarrado con las dos manos y el hombro metido; pies plantados y la cabeza baja tras el arma.",
  C: [-2, -23], W: [-1, -32], N: [0, -44], vista: "tres", cab: [-1, -47], inc: 0.15, vcab: "perfil", cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [9, -42], c: [14, -34], m: [12, -40] },
  bD: { h: [-8, -41], c: [-3, -32], m: [6, -31], tipo: "agarre", ang: -70 }, hacha: { ang: -70 },
  pL: { cad: [2, -23], rod: [9, -13], tob: [11, -3], punta: [17, -1] },
  pD: { cad: [-6, -23], rod: [-10, -12], tob: [-11, -3], punta: [-5, -1] },
  coletas: [[0, 0, 110, -3, 16], [0, 0, 100, -3, 15]], cola: [-7, -21, 155, 6, 14],
  orden: { bL: "delante" },
};
const BLOQUEA_GOLPE: Pose = con(BLOQUEA, { nombre: "Bloquea: encaja", texto: "Encaja el golpe: el arma tiembla, retrocede medio paso y aprieta los dientes.", C: [-4, -23], W: [-3, -32], N: [-3, -44], cab: [-4, -47], inc: 0.05, efectos: (g) => polvo(g, q(-12, 0), -1, 2) });
/* Guardia rota: aturdida, a punto de caerse */
const ROTA: Pose = {
  nombre: "Guardia rota", texto: "Con la guardia rota se tambalea: la hachuela le cuelga de la mano hasta el suelo, la cabeza le da vueltas y las rodillas flojean.",
  C: [0, -22], W: [-1, -31], N: [-3, -42], vista: "tres", cab: [-4, -45], inc: -0.3, cara: { ojos: "entornados", boca: "dientes" },
  bL: { h: [6, -41], c: [10, -33], m: [11, -25], tipo: "abierta" },
  bD: { h: [-10, -40], c: [-12, -29], m: [-12, -19], tipo: "agarre", ang: 95 }, hacha: { ang: 95 },
  pL: { cad: [3, -22], rod: [6, -11], tob: [5, -3], punta: [11, -1] },
  pD: { cad: [-5, -22], rod: [-4, -11], tob: [-8, -3], punta: [-2, -1] },
  coletas: [[0, 0, 95, -2, 16], [0, 0, 85, -2, 15]], cola: [-6, -20, 120, 4, 8],
  efectos: (g) => { for (const [x, y] of [[-8, -62], [2, -64], [10, -61]] as V[]) { g.fillStyle = "#ffd27a"; g.fillRect(q(x, y)[0], q(x, y)[1], 2, 2); } },
};
const ROTA_B: Pose = con(ROTA, { nombre: "Guardia rota: vaivén", texto: "Se balancea al otro lado.", C: [1, -22], W: [1, -31], N: [2, -42], cab: [2, -45], inc: 0.25, efectos: (g) => { for (const [x, y] of [[-5, -64], [5, -62], [12, -64]] as V[]) { g.fillStyle = "#ffd27a"; g.fillRect(q(x, y)[0], q(x, y)[1], 2, 2); } } });
/* Esquiva en el suelo: se aparta de lado sin moverse del sitio */
const ESQUIVA: Pose = con(GUARDIA, {
  nombre: "Esquiva", texto: "Se aparta del golpe echando el tronco atrás y de lado, con la hachuela pegada al hombro y la mano libre delante de la cara.",
  C: [-3, -22], W: [-6, -31], N: [-9, -42], cab: [-10, -45], inc: -0.25, cara: { ojos: "entornados", boca: "dientes" },
  bL: { h: [1, -41], c: [5, -36], m: [3, -45], tipo: "abierta" },
  bD: { h: [-17, -39], c: [-21, -29], m: [-19, -41], tipo: "agarre", ang: -125 }, hacha: { ang: -125, detras: true },
  pL: { cad: [1, -22], rod: [7, -12], tob: [10, -3], punta: [16, -1] },
  pD: { cad: [-7, -22], rod: [-11, -12], tob: [-11, -3], punta: [-5, -1] },
  orden: { bL: "delante" },
});
/* Rodar: bola con giro, hacia donde se mueve */
const RUEDA: Pose = con(BOLA, { nombre: "Rodar", texto: "Rueda por el suelo hecha una bola, la hachuela pegada al cuerpo.", C: [-1, -16], W: [1, -24], N: [3, -34], cab: [5, -36], pL: { cad: [3, -16], rod: [13, -19], tob: [10, -9], punta: [15, -7] }, pD: { cad: [-5, -16], rod: [5, -17], tob: [1, -8], punta: [6, -6] }, bL: { h: [12, -32], c: [17, -26], m: [14, -19] }, bD: { h: [-6, -31], c: [-10, -22], m: [-8, -32], tipo: "agarre", ang: -130 } });
/* Recibir un golpe de pie y salir despedida */
const GOLPEADA: Pose = {
  nombre: "Golpeada", texto: "Recibe el golpe: el tronco se dobla hacia atrás, la cabeza sale disparada, los brazos se abren y la hachuela se le va del hombro.",
  C: [-2, -23], W: [-5, -32], N: [-9, -42], vista: "tres", cab: [-10, -45], inc: -0.45, cara: { ojos: "entornados", boca: "dientes" },
  bL: { h: [0, -41], c: [8, -44], m: [14, -50], tipo: "abierta" },
  bD: { h: [-17, -39], c: [-23, -34], m: [-28, -38], tipo: "agarre", ang: -160 }, hacha: { ang: -160 },
  pL: { cad: [2, -23], rod: [8, -13], tob: [10, -3], punta: [16, -1] },
  pD: { cad: [-6, -23], rod: [-9, -12], tob: [-9, -3], punta: [-3, -1] },
  coletas: [[0, 0, 30, -3, 16], [0, 0, 20, -3, 15]], cola: [-6, -21, 130, 4, 10],
  falda: { vuelo: [3, -1] },
};
const DESPEDIDA: Pose = {
  nombre: "Despedida", texto: "Sale volando: el cuerpo arqueado hacia atrás, brazos y piernas abiertos y la falda revuelta.",
  C: [0, -30], W: [-4, -38], N: [-8, -48], vista: "tres", cab: [-9, -51], inc: -0.5, cara: { ojos: "entornados", boca: "dientes" },
  bL: { h: [1, -47], c: [9, -52], m: [16, -56], tipo: "abierta" },
  bD: { h: [-16, -45], c: [-22, -51], m: [-27, -57], tipo: "agarre", ang: -150 }, hacha: { ang: -150 },
  pL: { cad: [4, -30], rod: [13, -24], tob: [20, -18], punta: [25, -19] },
  pD: { cad: [-3, -30], rod: [4, -21], tob: [8, -12], punta: [12, -12] },
  coletas: [[0, 0, 20, -4, 16], [0, 0, 10, -4, 15]], cola: [-3, -28, 200, -5, -8],
  falda: { vuelo: [3, -3] },
};
const DESPEDIDA_B: Pose = con(DESPEDIDA, { nombre: "Despedida: revuelta", texto: "Las piernas y los brazos cambian de lado al dar vueltas.", bL: { h: [1, -47], c: [8, -40], m: [14, -36], tipo: "abierta" }, pL: { cad: [4, -30], rod: [11, -21], tob: [16, -13], punta: [21, -12] }, pD: { cad: [-3, -30], rod: [6, -26], tob: [13, -21], punta: [17, -23] } });
/* Tumbada boca arriba, a ras de suelo, con la cabeza atrás (a la izquierda) */
const TUMBADA: Pose = {
  nombre: "Tumbada", texto: "Tirada boca arriba en el suelo, a lo largo: la cabeza atrás, la hachuela todavía en el puño a su lado, la falda revuelta y una pierna doblada.",
  C: [2, -6], W: [-7, -7], N: [-18, -8], vista: "perfil", cab: [-21, -9], inc: -1.45, cara: { ojos: "entornados" },
  bL: { h: [-15, -10], c: [-9, -14], m: [-3, -11] },
  bD: { h: [-17, -6], c: [-10, -3], m: [-2, -3], tipo: "agarre", ang: 5 }, hacha: { ang: 5 },
  pL: { cad: [3, -7], rod: [11, -14], tob: [17, -5], punta: [21, -8] },
  pD: { cad: [1, -5], rod: [12, -5], tob: [21, -4], punta: [23, -9] },
  coletas: [[0, 0, 180, 3, 15], [0, 0, 170, 3, 14]], cola: [4, -4, 10, 4, 10],
  falda: { caida: [1, 0.15], vuelo: [2, 0] },
};
/* Se despega del suelo: puente entre la tumbada y la sentada (el tronco a medio levantar) */
const DESPEGA: Pose = {
  nombre: "Se despega del suelo", texto: "Levanta el tronco del suelo apoyándose en el codo libre, la cabeza todavía atrás.",
  C: [1, -6], W: [-7, -10], N: [-15, -17], vista: "perfil", cab: [-17, -19], inc: -0.75, cara: { ojos: "entornados", boca: "dientes" },
  bL: { h: [-13, -18], c: [-16, -10], m: [-12, -4], tipo: "abierta" },
  bD: { h: [-14, -15], c: [-9, -8], m: [-1, -5], tipo: "agarre", ang: 0 }, hacha: { ang: 0 },
  pL: { cad: [2, -7], rod: [11, -13], tob: [17, -4], punta: [21, -7] },
  pD: { cad: [0, -5], rod: [11, -6], tob: [20, -4], punta: [22, -8] },
  coletas: [[0, 0, 160, 3, 15], [0, 0, 150, 3, 14]], cola: [3, -4, 10, 4, 10],
  falda: { caida: [1, 0.3], vuelo: [2, 0] },
};
/* Levantarse: se sienta y se pone de rodillas antes de incorporarse */
const SENTADA: Pose = {
  nombre: "Se sienta", texto: "Se incorpora sentada apoyando la mano libre en el suelo, la hachuela en el otro puño.",
  C: [-2, -7], W: [-6, -15], N: [-8, -27], vista: "tres", cab: [-8, -30], inc: 0.05, cara: { ojos: "furia" },
  bL: { h: [-1, -26], c: [-6, -18], m: [-11, -9], tipo: "abierta" },
  bD: { h: [-14, -25], c: [-14, -15], m: [-6, -10], tipo: "agarre", ang: -10 }, hacha: { ang: -10 },
  pL: { cad: [1, -7], rod: [11, -12], tob: [17, -3], punta: [22, -1] },
  pD: { cad: [-4, -6], rod: [6, -6], tob: [15, -3], punta: [20, -2] },
  coletas: [[0, 0, 120, -3, 15], [0, 0, 110, -3, 14]], cola: [-6, -4, 170, 3, 10],
};
const RODILLA: Pose = {
  nombre: "De rodillas", texto: "Apoya una rodilla y planta el otro pie para levantarse, la hachuela de apoyo en el suelo.",
  C: [-1, -13], W: [1, -22], N: [3, -34], vista: "tres", cab: [3, -37], inc: 0.1, cara: { ojos: "furia" },
  bL: { h: [11, -32], c: [15, -24], m: [12, -17] },
  bD: { h: [-5, -31], c: [-6, -21], m: [-4, -13], tipo: "agarre", ang: 85 }, hacha: { ang: 85 },
  pL: { cad: [3, -13], rod: [12, -12], tob: [11, -3], punta: [17, -1] },
  pD: { cad: [-5, -13], rod: [-6, -2], tob: [-14, -3], punta: [-17, -1] },
  coletas: [[0, 0, 105, -3, 15], [0, 0, 96, -3, 14]], cola: [-6, -11, 165, 5, 12],
};
/* Agarrada: forcejea con el que la sujeta */
const AGARRADA: Pose = con(GOLPEADA, {
  nombre: "Agarrada", texto: "La tienen agarrada del cuello: forcejea empujando con la mano libre y aprieta los dientes.",
  C: [-1, -24], W: [0, -33], N: [2, -45], cab: [2, -48], inc: 0.1, vcab: "perfil", cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [10, -43], c: [15, -38], m: [19, -42], tipo: "abierta" },
  bD: { h: [-8, -42], c: [-12, -33], m: [-9, -44], tipo: "agarre", ang: -125 }, hacha: { ang: -125, detras: true },
  pL: GUARDIA.pL, pD: GUARDIA.pD, coletas: undefined, falda: undefined,
  orden: { bL: "delante" },
});
/* Atrapada en una trampa (la marca dura 50 ticks; no puede moverse): tira del pie atrapado */
export const ATRAPADA: Pose = con(GUARDIA, {
  nombre: "Atrapada", texto: "Con el pie atrapado en las mandíbulas de la trampa, se dobla tirando de la pierna y gruñe de dolor.",
  C: [-1, -21], W: [2, -30], N: [5, -41], cab: [6, -44], inc: 0.35, vcab: "perfil", cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [12, -40], c: [16, -31], m: [13, -24], tipo: "abierta" },
  pL: { cad: [3, -21], rod: [10, -11], tob: [9, -3], punta: [15, -1] },
  pD: { cad: [-5, -21], rod: [-8, -11], tob: [-8, -3], punta: [-2, -1] },
  orden: { bL: "delante" },
});
/* Forcejeo de la agarrada: empuja el brazo que la sujeta, tira hacia atrás para soltarse y patalea; la hachuela no
   ataca (agarrada no puede golpear), solo se mueve con el cuerpo */
const AGARRADA_TIRA: Pose = con(AGARRADA, {
  nombre: "Agarrada: tira", texto: "Se echa atrás para soltarse: clava el talón, aparta la cabeza y tira con la mano libre de la muñeca que la sujeta.",
  C: [-3, -24], W: [-3, -33], N: [-3, -45], cab: [-4, -47], inc: -0.25,
  bL: { h: [6, -43], c: [10, -37], m: [14, -44], tipo: "puno" },
  bD: { h: [-12, -42], c: [-16, -33], m: [-14, -44], tipo: "agarre", ang: -128 }, hacha: { ang: -128, detras: true },
  pL: { cad: [1, -24], tob: [10, -3], punta: [16, -1] }, pD: { cad: [-7, -24], tob: [-12, -3], punta: [-6, -1] },
  efectos: (g) => polvo(g, q(-14, 0), -1, 2),
});
const AGARRADA_PATALEA: Pose = con(AGARRADA, {
  nombre: "Agarrada: patalea", texto: "Sube la rodilla y empuja con la bota contra el que la sujeta, con la mano libre apretándole el brazo.",
  C: [-2, -25], W: [-1, -34], N: [0, -46], cab: [0, -49], inc: 0,
  bL: { h: [9, -44], c: [14, -40], m: [17, -45], tipo: "abierta" },
  // patea con la pierna cercana (la lejana quedaba escondida tras la falda)
  pL: { cad: [2, -25], tob: [8, -3], punta: [14, -1] }, pD: { cad: [-4, -25], rod: [6, -30], tob: [14, -23], punta: [17, -27] },
  falda: { vuelo: [1, -2] },
});
/* Atrapada: tira del pie, se para a mirarlo jadeando y vuelve a tirar con un tirón fuerte */
const ATRAPADA_MIRA: Pose = con(ATRAPADA, {
  nombre: "Atrapada: mira el pie", texto: "Se endereza un poco jadeando y mira el pie atrapado, con la mano libre en el muslo.",
  C: [-1, -22], W: [1, -31], N: [3, -42], cab: [4, -45], inc: 0.5, cara: { ojos: "atentos", boca: "dientes" },
  bL: { h: [11, -41], c: [15, -33], m: [11, -27], tipo: "abierta" },
});
const ATRAPADA_TIRON: Pose = con(ATRAPADA, {
  nombre: "Atrapada: tirón", texto: "Tirón con todo el cuerpo hacia atrás para sacar el pie: se echa atrás sobre la pierna libre con los dientes apretados.",
  C: [-3, -21], W: [-3, -30], N: [-4, -41], cab: [-4, -44], inc: -0.2,
  bL: { h: [5, -40], c: [10, -33], m: [9, -26], tipo: "abierta" },
  pD: { cad: [-7, -21], tob: [-12, -3], punta: [-6, -1] },
  efectos: (g) => polvo(g, q(-14, 0), -1, 2),
});
/* Indefensa: los brazos se agitan y las piernas pedalean mientras cae */
const INDEFENSA_B: Pose = con(INDEFENSA, {
  nombre: "Indefensa: se agita", texto: "Manotea en el aire: el brazo libre se abre hacia delante, la hachuela se le va atrás y una rodilla sube.",
  bL: { h: [9, -46], c: [16, -49], m: [22, -52], tipo: "abierta" },
  bD: { h: [-10, -45], c: [-17, -50], m: [-20, -58], tipo: "agarre", ang: -100 }, hacha: { ang: -100 },
  pL: { cad: [3, -27], rod: [11, -23], tob: [8, -14], punta: [12, -11] },
});

/* Parada en seco: le han parado el golpe y se queda vendida unos fotogramas */
const PARADA: Pose = con(GOLPEADA, {
  nombre: "Parada en seco", texto: "Le han parado el golpe: la hachuela le rebota hacia atrás por encima del hombro y se queda abierta, con el cuerpo vendido y cara de sorpresa.",
  inc: -0.2, cara: { ojos: "atentos", boca: "dientes" },
  bD: { h: [-14, -40], c: [-16, -52], m: [-10, -60], tipo: "agarre", ang: -150 }, hacha: { ang: -150 },
  efectos: (g) => { const a = q(-6, -64); g.fillStyle = "#ffd27a"; g.fillRect(a[0], a[1], 2, 2); g.fillRect(a[0] + 5, a[1] - 3, 2, 2); },
});
/* Rebote: trastabilla hacia atrás al chocar */
const TRASTABILLA: Pose = con(GOLPEADA, { nombre: "Trastabilla", texto: "Rebota y trastabilla hacia atrás, abriendo los brazos para no caerse.", inc: -0.2, N: [-6, -43], cab: [-7, -46], bD: { h: [-14, -40], c: [-19, -34], m: [-17, -44], tipo: "agarre", ang: -130 }, hacha: { ang: -130 }, coletas: undefined });

/* el ataque al levantarse empieza sentada en el suelo, desde la tumbada */
GOLPES_ESPECIALES.levantarse = [[0, DESPEGA], [2, SENTADA], [4, MA_CARGA], [7, LEVANTA_BARRE], [16, MA_RECOGE], [22, INCORPORA]];

/* Arranque de la carrera: puente de la guardia o el andar (tres cuartos) a la carrera (perfil) */
export const ARRANCA: Pose = {
  nombre: "Arranca a correr", texto: "Se lanza a correr: el pecho gira de tres cuartos a perfil, se vuelca hacia delante empujando con la pierna de atrás y el brazo libre se echa adelante; la hachuela se inclina sobre el hombro.",
  C: [1, -22], W: [4, -31], N: [8, -42], vista: "tres", cab: [9, -45], inc: 0.2, vcab: "perfil", cara: { ojos: "atentos" },
  bL: { h: [12, -41], c: [17, -35], m: [22, -38] },
  bD: { h: [-4, -40], c: [-9, -31], m: [-6, -42], tipo: "agarre", ang: -132 }, hacha: { ang: -132, detras: true },
  pL: { cad: [4, -22], rod: [12, -15], tob: [14, -6], punta: [19, -4] },
  pD: { cad: [-2, -21], rod: [-6, -11], tob: [-12, -3], punta: [-7, -1] },
  coletas: [[0, 0, 140, -2, 17], [0, 0, 132, -2, 16]], cola: [-4, -21, 170, 3, 10],
  falda: { vuelo: [-3, 0] },
  efectos: (g) => polvo(g, q(-12, 0), -1, 3),
};

/* La carrera como pose (lo que dibuja dibujoCorrer, aproximado): adonde llega el arranque */
const CORRE: Pose = {
  ...ARRANCA, nombre: "Correr", texto: "La carrera.", vista: "perfil",
  C: [2, -22], W: [8, -30], N: [16, -40], cab: [20, -43], inc: 0.32, vcab: "perfil",
  bL: { h: [13, -39], c: [12, -31], m: [18, -35] },
  bD: { h: [12, -38], c: [5, -30], m: [9, -40], tipo: "agarre", ang: -140 }, hacha: { ang: -140 },
  coletas: [[0, 0, 172, -2, 18], [0, 0, 165, -2, 17]], cola: [-3, -21, 182, -2, 8], falda: { vuelo: [-5, -1] }, efectos: undefined,
};
/* Arranque (los primeros fotogramas de la carrera): el cuerpo pasa de tres cuartos a perfil a la vez que avanza, y las
   piernas ya son las del ciclo de carrera, atadas a lo recorrido (u, en píxeles): el pie que empuja no patina */
export function dibujoArranque(u: number, fase: number): Concepto {
  const k = Math.round(Math.min(1, Math.max(0, u / 16)) * 4) / 4;
  const b = k <= 0 ? ARRANCA : k >= 1 ? CORRE : mezcla(ARRANCA, CORRE, k);
  const pc = pieCarrera(fase, 0.3, CICLO_CORRER), pl = pieCarrera(fase + 0.5, 0.3, CICLO_CORRER);
  const tobL: V = [5 + pl[0], -3 + pl[1]], tobC: V = [3 + pc[0], -3 + pc[1]];
  const punta = (t: V, y: number): V => (y < -1 ? [t[0] + 4, t[1] + 4] : [t[0] + 6, t[1] + 2]);
  return concepto(con(b, {
    nombre: "Arranca a correr",
    pL: { cad: [b.C[0] + 2, b.C[1]], tob: tobL, punta: punta(tobL, pl[1]) },
    pD: { cad: [b.C[0], b.C[1]], tob: tobC, punta: punta(tobC, pc[1]) },
    falda: { ...(b.falda ?? {}), norm: true },
    efectos: k <= 0.25 ? (g) => polvo(g, q(-10, 0), -1, 3) : undefined,
  }));
}

/* Girar al correr hacia el otro lado (8 ticks; la dirección cambia al final). Los primeros 4 desliza frenando, los
   otros 4 está parada: derrapa clavando el talón, carga el peso en ese pie, pivota sobre él de frente a la cámara y sale
   ya mirando al otro lado (dibujado en espejo) empujando con el mismo pie, que no se mueve del sitio. */
const DERRAPE: Pose = {
  nombre: "Girar: derrape", texto: "Clava el talón de delante y se echa atrás con todo el peso para cortar la carrera: la rodilla de atrás muy doblada, la hachuela se le adelanta sobre el hombro por la inercia y el brazo libre se abre por delante para equilibrarse.",
  C: [-3, -19], W: [-5, -28], N: [-7, -40], vista: "tres", cab: [-7, -43], inc: -0.2, vcab: "perfil", cara: { ojos: "atentos", boca: "dientes" },
  bL: { h: [3, -39], c: [9, -35], m: [14, -39], tipo: "abierta" },
  bD: { h: [-13, -38], c: [-14, -48], m: [-6, -55], tipo: "agarre", ang: -70 }, hacha: { ang: -70 },
  pL: { cad: [0, -19], tob: [14, -4], punta: [18, -8] },
  pD: { cad: [-6, -18], tob: [-10, -3], punta: [-4, -1] },
  coletas: [[0, 0, 40, 3, 16], [0, 0, 30, 3, 15]], cola: [-8, -18, 165, 4, 10],   // la cola se queda alta: baja, atravesaba el suelo
  falda: { vuelo: [4, -1] },
  orden: { bL: "delante" },
  efectos: (g) => { polvo(g, q(17, 0), 1, 4); polvo(g, q(-12, 0), -1, 2); },
};
const PIVOTE: Pose = {
  nombre: "Girar: pivota", texto: "Ya parada, pasa el peso al pie de delante y gira sobre él: el pecho se vuelve hacia la cámara, la hachuela despega del hombro hacia arriba y el otro pie se suelta.",
  C: [4, -21], W: [4, -30], N: [3, -42], vista: "frente", cab: [2, -45], inc: 0, vcab: "tres", cara: { ojos: "atentos" },
  bL: { h: [11, -41], c: [15, -34], m: [12, -28], tipo: "abierta" },
  bD: { h: [-5, -40], c: [-9, -50], m: [-4, -58], tipo: "agarre", ang: -85 }, hacha: { ang: -85 },
  orden: { bD: "detras" },
  pL: { cad: [8, -21], tob: [11, -3], punta: [16, -1] },
  pD: { cad: [0, -21], tob: [-6, -3], punta: [-9, -1] },
  coletas: [[0, 0, 80, 2, 16], [0, 0, 70, 2, 15]], cola: [-1, -19, 152, 5, 12],
  falda: { vuelo: [2, 0] },
};
const GIRO_FRENTE: Pose = {
  nombre: "Girar: de frente", texto: "A media vuelta, de frente a la cámara sobre el pie que pivota; la hachuela pasa por encima de la cabeza de un hombro al otro.",
  C: [3, -22], W: [3, -31], N: [3, -43], vista: "frente", cab: [3, -46], inc: 0, vcab: "tres", cara: { ojos: "atentos" },
  bL: { h: [12, -42], c: [17, -36], m: [18, -30], tipo: "abierta" },
  bD: { h: [-6, -41], c: [-7, -52], m: [1, -60], tipo: "agarre", ang: -95 }, hacha: { ang: -95 },
  orden: { bD: "detras" },
  pL: { cad: [7, -22], tob: [10, -3], punta: [14, -1] },
  pD: { cad: [-1, -22], tob: [-5, -3], punta: [-10, -1] },
  coletas: [[0, 0, 70, -3, 16], [0, 0, 110, 3, 16]], cola: [0, -20, 160, 5, 14],
  falda: { vuelo: [0, 0] },
};
const GIRO_CRUZA: Pose = con(GIRO_FRENTE, {
  nombre: "Girar: cruza", texto: "El cuerpo ya se inclina hacia el otro lado y la hachuela termina de cruzar por encima de la cabeza.",
  N: [1, -43], cab: [0, -46], W: [2, -31],
  bD: { h: [-8, -41], c: [-11, -50], m: [-7, -58], tipo: "agarre", ang: -110 }, hacha: { ang: -110 },
  bL: { h: [10, -42], c: [14, -35], m: [12, -29], tipo: "abierta" },
  coletas: [[0, 0, 60, -3, 16], [0, 0, 100, 3, 16]],
});
/* Ya del otro lado (se dibuja en espejo, mirando a la derecha en su propio sistema): el pie que pivotó queda detrás y
   empuja, en el mismo sitio en que estaba */
const GIRO_SALE: Pose = {
  nombre: "Girar: sale", texto: "Ya del otro lado, se vuelca hacia la nueva dirección empujando con el pie que pivotó, que queda atrás; la hachuela cae al hombro inclinada hacia atrás y el brazo libre tira hacia delante.",
  C: [-1, -21], W: [2, -30], N: [6, -41], vista: "tres", cab: [7, -44], inc: 0.15, vcab: "perfil", cara: { ojos: "atentos" },
  bL: { h: [11, -40], c: [15, -34], m: [20, -37] },
  bD: { h: [-6, -39], c: [-10, -30], m: [-7, -41], tipo: "agarre", ang: -130 }, hacha: { ang: -130, detras: true },
  pL: { cad: [3, -21], tob: [6, -3], punta: [11, -1] },
  pD: { cad: [-4, -20], tob: [-10, -3], punta: [-5, -1] },
  coletas: [[0, 0, 150, -2, 17], [0, 0, 142, -2, 16]], cola: [-4, -19, 170, 3, 10],
  falda: { vuelo: [-3, 0] },
  efectos: (g) => polvo(g, q(-12, 0), -1, 2),
};
export function dibujoGiro(t: number): Dibujo {
  // de la carrera (volcada hacia delante) al derrape (echada atrás) hay un dibujo de paso: si no, la cabeza salta
  if (t === 0) return D(mezcla(CORRE, DERRAPE, 0.5));
  if (t <= 2) return D(DERRAPE);
  if (t === 3) return D(mezcla(DERRAPE, PIVOTE, 0.5));
  if (t === 4) return D(PIVOTE);
  if (t === 5) return D(GIRO_FRENTE);
  if (t === 6) return D(GIRO_CRUZA);
  return D(GIRO_SALE, 0, true);
}
/* Del giro a quedarse quieta (si suelta la dirección al terminar de girar): se endereza */
export function dibujoTrasGiro(t: number): Concepto { return concepto(t < 2 ? GIRO_SALE : mezcla(GIRO_SALE, GUARDIA, 0.5)); }
/* Frenazo: cuando casi ha parado, el peso vuelve a caer en los dos pies y la hachuela baja del alto al hombro */
const ASIENTA: Pose = con(GUARDIA, {
  nombre: "Frenar: asienta", texto: "Parada del todo, el peso vuelve a caer sobre los dos pies: se hunde un poco, la hachuela baja del alto al hombro y la mano libre vuelve a la cadera.",
  C: [-1, -22], W: [-1, -31], N: [-2, -43], cab: [-3, -46], inc: 0.05, cara: { ojos: "entornados" },
  bL: { h: [8, -41], c: [14, -34], m: [10, -29] },
  bD: { h: [-11, -40], c: [-16, -42], m: [-12, -50], tipo: "agarre", ang: -100 }, hacha: { ang: -100 },
  pL: { cad: [3, -22], tob: [10, -3], punta: [16, -1] },
  pD: { cad: [-5, -22], tob: [-8, -3], punta: [-2, -1] },
});
export function dibujoAsienta(t: number): Concepto { return concepto(t < 3 ? ASIENTA : mezcla(ASIENTA, GUARDIA, 0.5)); }
/* Al levantarse de cuclillas (agachada o aterrizaje) a la guardia: sube empujando con las piernas */
export function dibujoSeLevanta(t: number): Concepto { return concepto(t < 2 ? INCORPORA : mezcla(INCORPORA, GUARDIA, 0.5)); }
/* Atrapada en la trampa: t, ticks desde que la atrapó */
export function dibujoAtrapada(t: number): Concepto {
  const p = ciclo([[0, ATRAPADA], [10, ATRAPADA_MIRA], [21, ATRAPADA], [26, ATRAPADA_TIRON], [32, ATRAPADA]], 40, t);
  // las mandíbulas cerradas en el tobillo del pie atrapado (el de delante), por encima del cuerpo: las que pone el
  // escenario quedan tapadas por las piernas
  const tob = p.pL.tob;
  return { ...concepto(p), efectos: (g) => mandibulas(g, tob[0]) };
}
function mandibulas(g: CanvasRenderingContext2D, x: number): void {
  const [cx, cy] = q(x, 0);
  g.fillStyle = "#0a0710"; g.fillRect(cx - 8, cy - 6, 16, 6);
  g.fillStyle = "#8f96a3"; g.fillRect(cx - 7, cy - 5, 14, 2); g.fillRect(cx - 7, cy - 2, 14, 2);
  g.fillStyle = "#dfe4ea"; for (let k = -6; k <= 4; k += 3) { g.fillRect(cx + k, cy - 3, 2, 1); g.fillRect(cx + k + 1, cy - 4, 1, 1); }
}

/* Giro sin carrera: al cambiar de lado quieta o andando, un instante de frente a la cámara, con la hachuela pasando
   por detrás de la cabeza de un hombro al otro */
export const SE_GIRA: Pose = con(GUARDIA, {
  nombre: "Se gira", texto: "Se da la vuelta: de frente a la cámara un instante, la hachuela pasa por detrás de la cabeza y la mano libre cambia de cadera.",
  vista: "frente", cab: [-1, -48], inc: 0, vcab: "tres", cara: { ojos: "entornados" },
  bL: { h: [9, -43], c: [14, -35], m: [9, -29] },
  bD: { h: [-9, -42], c: [-12, -53], m: [-3, -59], tipo: "agarre", ang: -100 }, hacha: { ang: -100, detras: true },
  pL: { cad: [4, -24], rod: [6, -12], tob: [7, -3], punta: [12, -1] },
  pD: { cad: [-4, -24], rod: [-6, -12], tob: [-7, -3], punta: [-12, -1] },
  coletas: [[0, 0, 100, -3, 16], [0, 0, 80, 3, 16]],
});
/* t: ticks desde que cambió de lado (ya mira al lado nuevo). Los dos primeros todavía mira al de antes (en espejo),
   luego de frente y al final llega a la guardia */
export function dibujoSeGira(t: number): Dibujo {
  if (t < 2) return D(mezcla(GUARDIA, SE_GIRA, 0.5), 0, true);
  if (t < 4) return D(SE_GIRA);
  return D(mezcla(SE_GIRA, GUARDIA, 0.5));
}

/* Variedad al recibir: golpe flojo (se encoge) y golpe por la espalda (se vuelca hacia delante); en el aire, despedida
   de espaldas (doblada hacia delante) */
const GOLPEADA_LEVE: Pose = con(GUARDIA, {
  nombre: "Golpeada leve", texto: "Un golpe flojo: encoge el hombro, gira la cara y aprieta los dientes sin perder la guardia.",
  C: [-2, -24], W: [-3, -33], N: [-5, -44], cab: [-6, -47], inc: -0.2, cara: { ojos: "entornados", boca: "dientes" },
  bL: { h: [4, -42], c: [9, -38], m: [6, -44], tipo: "abierta" },
  bD: { h: [-13, -41], c: [-17, -31], m: [-15, -43], tipo: "agarre", ang: -128 }, hacha: { ang: -128, detras: true },
  orden: { bL: "delante" },
});
const GOLPEADA_ESPALDA: Pose = {
  nombre: "Golpeada por la espalda", texto: "El golpe le llega por detrás: se vuelca hacia delante con la espalda arqueada, la cabeza cae y los brazos se le van atrás.",
  C: [1, -23], W: [5, -31], N: [11, -40], vista: "perfil", cab: [14, -42], inc: 0.6, cara: { ojos: "entornados", boca: "dientes" },
  bL: { h: [8, -40], c: [1, -45], m: [-6, -48], tipo: "abierta" },
  bD: { h: [9, -38], c: [2, -42], m: [-5, -44], tipo: "agarre", ang: -150 }, hacha: { ang: -150 },
  pL: { cad: [4, -23], rod: [11, -13], tob: [14, -3], punta: [20, -1] },
  pD: { cad: [-2, -22], rod: [-4, -12], tob: [-8, -3], punta: [-2, -1] },
  coletas: [[0, 0, 60, 3, 16], [0, 0, 50, 3, 15]], cola: [-2, -21, 230, -4, 6],
  falda: { vuelo: [-3, -2] },
};
const DESPEDIDA_ESPALDA: Pose = con(GOLPEADA_ESPALDA, {
  nombre: "Despedida de espaldas", texto: "Sale volando doblada hacia delante, como si la hubieran empujado por la espalda, con las piernas atrás.",
  C: [0, -30], W: [5, -37], N: [11, -45], cab: [14, -47],
  pL: { cad: [3, -30], rod: [-4, -24], tob: [-11, -28], punta: [-14, -24] },
  pD: { cad: [-3, -30], rod: [-10, -21], tob: [-17, -25], punta: [-20, -21] },
});
/* De dónde vino el último golpe: si la empujó hacia donde mira, vino por la espalda. Y hacia dónde salió volando, para
   que la tumbada caiga del lado bueno. */
/* Se decide una vez por golpe (tickGolpe) y se mantiene hasta que se recupera: si no, al frenarse el empuje cambiaría
   de variante a mitad del aturdimiento */
const golpes = new WeakMap<Luchador, { tick: number; atras: boolean; leve: boolean }>();
const empujes = new WeakMap<Luchador, number>();
function golpeRecibido(l: Luchador): { atras: boolean; leve: boolean } {
  const g = golpes.get(l);
  if (g && g.tick === l.tickGolpe) return g;
  const hx = l.lanzar ? Math.cos((l.lanzar.ang * Math.PI) / 180) : (l.ix + l.vx) / 100;
  const lado = Math.abs(hx) > 0.05 ? Math.sign(hx) * l.dir : -1;
  empujes.set(l, lado);
  const nuevo = { tick: l.tickGolpe, atras: lado > 0, leve: (l.lanzar ? l.lanzar.vel : Math.hypot(l.ix, l.iy) / 100) < 3.5 };
  golpes.set(l, nuevo);
  return nuevo;
}

/* ---------- Entrada, victoria y derrota ---------- */
export const ENTRADA: Pose = {
  nombre: "Entrada: apoyada", texto: "Espera la pelea apoyada en la hachuela clavada en el suelo delante de ella, las dos manos sobre el pomo, fumando con desgana.",
  C: [-2, -24], W: [-2, -33], N: [-2, -45], vista: "tres", cab: [-2, -48], inc: 0.05, cara: { ojos: "entornados", brasa: true },
  bL: { h: [7, -43], c: [10, -36], m: [9, -29] },
  bD: { h: [-10, -42], c: [-3, -36], m: [8, -31], tipo: "agarre", ang: 85 }, hacha: { ang: 85, largo: 25 },
  pL: { cad: [2, -24], rod: [6, -12], tob: [9, -3], punta: [15, -1] },
  pD: { cad: [-6, -24], rod: [-8, -12], tob: [-9, -3], punta: [-3, -1] },
  coletas: [[0, 0, 100, -3, 16], [0, 0, 92, -3, 15]],
  orden: { bL: "delante" },
  efectos: (g) => bocanada(g, q(9, -52)),
};
export const VICTORIA: Pose = {
  nombre: "Victoria", texto: "Gana: alza la hachuela por encima de la cabeza con el brazo estirado, la otra mano en la cadera, y suelta el humo con una sonrisa torcida.",
  C: [-1, -24], W: [-1, -33], N: [-2, -45], vista: "tres", cab: [-2, -48], inc: -0.15, cara: { ojos: "entornados", boca: "dientes", brasa: true },
  bL: { h: [8, -43], c: [14, -35], m: [8, -29] },
  bD: { h: [-11, -42], c: [-14, -55], m: [-11, -67], tipo: "agarre", ang: -75 }, hacha: { ang: -75 },
  pL: { cad: [3, -24], rod: [7, -12], tob: [10, -3], punta: [16, -1] },
  pD: { cad: [-5, -24], rod: [-8, -12], tob: [-10, -3], punta: [-4, -1] },
  coletas: [[0, 0, 105, -3, 16], [0, 0, 96, -3, 15]],
  efectos: (g) => bocanada(g, q(9, -54)),
};
export const VICTORIA_B: Pose = con(VICTORIA, { nombre: "Victoria: sacude", texto: "Sacude la hachuela en alto, hacia delante.", N: [-1, -45], cab: [-1, -48], bD: { h: [-10, -42], c: [-9, -56], m: [-2, -66], tipo: "agarre", ang: -45 }, hacha: { ang: -45 }, efectos: undefined });
export const VICTORIA_C: Pose = con(VICTORIA, { nombre: "Victoria: sacude atrás", texto: "La hachuela vuelve hacia atrás en el sacudón, con el hombro.", N: [-3, -45], cab: [-3, -48], bD: { h: [-12, -42], c: [-17, -54], m: [-16, -65], tipo: "agarre", ang: -100 }, hacha: { ang: -100 }, efectos: undefined });
export const INCORPORA_PUBLICA = INCORPORA;   // el paso de pie a hincada al perder
export const DERROTA: Pose = {
  nombre: "Derrota", texto: "Pierde: hincada de rodilla, apoyada en la hachuela clavada, la cabeza gacha y el puro caído en la boca.",
  C: [-1, -13], W: [1, -22], N: [3, -33], vista: "tres", cab: [4, -35], inc: 0.55, cara: { ojos: "entornados" },
  bL: { h: [11, -31], c: [14, -23], m: [11, -16] },
  bD: { h: [-5, -30], c: [4, -25], m: [12, -27], tipo: "agarre", ang: 85 }, hacha: { ang: 85, largo: 23 },
  pL: { cad: [3, -13], rod: [12, -12], tob: [11, -3], punta: [17, -1] },
  pD: { cad: [-5, -13], rod: [-6, -2], tob: [-14, -3], punta: [-17, -1] },
  coletas: [[0, 0, 85, -2, 15], [0, 0, 78, -2, 14]], cola: [-6, -11, 175, 2, 4],
};
const DERROTA_B: Pose = con(DERROTA, { nombre: "Derrota: hundida", texto: "La cabeza se le cae un poco más y los hombros se rinden.", N: [3, -32], cab: [4, -33], inc: 0.75 });

/* ---------- Bordes, salto en pared, golpes hacia arriba y batazo ---------- */

/* Colgada del borde (la esquina de la plataforma queda delante, a la altura de las manos): se sujeta con la mano libre y
   con la hachuela clavada por encima del borde; las piernas cuelgan contra la pared */
const COLGADA: Pose = {
  nombre: "Colgada del borde", texto: "Cuelga del borde con la hachuela clavada por encima de la esquina y la otra mano agarrada a ella; las piernas cuelgan pegadas a la pared y mira hacia arriba.",
  C: [1, -23], W: [2, -33], N: [4, -44], vista: "perfil", cab: [5, -47], inc: -0.3, cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [6, -44], c: [9, -50], m: [12, -55] },
  bD: { h: [3, -42], c: [6, -50], m: [10, -57], tipo: "agarre", ang: -5 }, hacha: { ang: -5 },
  pL: { cad: [4, -23], rod: [7, -12], tob: [6, -3], punta: [10, -1] },
  pD: { cad: [-1, -22], rod: [1, -11], tob: [-1, -2], punta: [3, 0] },
  coletas: [[0, 0, 110, 2, 16], [0, 0, 100, 2, 15]], cola: [-1, -21, 120, 2, 4],
  orden: { bL: "detras" },
};
const COLGADA_B: Pose = con(COLGADA, {
  nombre: "Colgada: se balancea", texto: "Las piernas se mecen despacio hacia delante contra la pared y la mano libre se reajusta un poco más arriba en el borde.",
  bL: { h: [6, -44], c: [10, -51], m: [13, -56] },
  pL: { cad: [4, -23], rod: [8, -12], tob: [9, -4], punta: [13, -2] },
  pD: { cad: [-1, -22], rod: [3, -12], tob: [2, -3], punta: [6, -1] },
  cola: [-1, -21, 112, 3, 5],
});
const TREPA: Pose = {
  nombre: "Trepa", texto: "Se aúpa sobre el borde: la rodilla de delante sube a la plataforma, los brazos empujan hacia abajo y la hachuela sigue clavada como asidero.",
  C: [2, -20], W: [5, -29], N: [9, -39], vista: "perfil", cab: [11, -42], inc: 0.2, cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [9, -38], c: [12, -31], m: [14, -24], tipo: "abierta" },
  bD: { h: [7, -36], c: [11, -30], m: [15, -27], tipo: "agarre", ang: -5 }, hacha: { ang: -5 },
  pL: { cad: [5, -20], rod: [13, -24], tob: [12, -15], punta: [17, -14] },
  pD: { cad: [-1, -19], rod: [-2, -9], tob: [-4, 0], punta: [0, 2] },
  coletas: [[0, 0, 150, -2, 16], [0, 0, 140, -2, 15]], cola: [-2, -18, 170, 3, 8],
};
const SALTO_PARED: Pose = con(IMPULSO, {
  nombre: "Salto en pared", texto: "Se impulsa con los dos pies contra la pared que deja atrás, recogida y echada hacia delante, con la mano libre por delante.",
  C: [-1, -28], W: [2, -37], N: [6, -47], cab: [7, -50], inc: 0.15, cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [12, -46], c: [17, -43], m: [22, -46], tipo: "abierta" },
  bD: { h: [-3, -45], c: [-8, -36], m: [-6, -47], tipo: "agarre", ang: -128 }, hacha: { ang: -128, detras: true },
  pL: { cad: [2, -28], rod: [-6, -30], tob: [-13, -24], punta: [-15, -19] },
  pD: { cad: [-4, -28], rod: [-11, -24], tob: [-16, -17], punta: [-18, -12] },
  falda: { vuelo: [-3, 1] },
  efectos: (g) => polvo(g, q(-18, -16), -1, 3),
});

/* Ligero hacia arriba: estocada corta con la hachuela por encima de la cabeza */
const LAR_AMAGO: Pose = con(GUARDIA, { nombre: "Ligero arriba: amago", texto: "Baja la hachuela a la altura del pecho para soltarla hacia arriba.", bD: { h: [-9, -42], c: [-6, -33], m: [2, -38], tipo: "agarre", ang: -80 }, hacha: { ang: -80 }, cara: { ojos: "atentos" } });
const LAR_ESTOCADA: Pose = con(GUARDIA, {
  nombre: "Ligero arriba: estocada", texto: "Estocada seca hacia arriba con el brazo estirado y la hachuela de punta por encima de la cabeza, mirándola subir.",
  C: [0, -25], W: [0, -34], N: [1, -46], cab: [0, -49], inc: -0.3, cara: { ojos: "furia", boca: "dientes" },
  bD: { h: [-8, -44], c: [-5, -57], m: [0, -68], tipo: "agarre", ang: -92 }, hacha: { ang: -92 }, estela: true,
});
/* Medio hacia arriba: arco por encima de la cabeza, de delante atrás */
const MAR_CARGA: Pose = con(GUARDIA, {
  nombre: "Medio arriba: carga", texto: "Baja la hachuela por delante, a la altura de la cadera, y flexiona las rodillas.",
  C: [0, -22], W: [1, -31], N: [2, -43], cab: [2, -46], inc: 0.1, cara: { ojos: "atentos" },
  bD: { h: [-7, -41], c: [3, -33], m: [13, -30], tipo: "agarre", ang: 40 }, hacha: { ang: 40 },
});
const MAR_ARCO: Pose = con(GUARDIA, {
  nombre: "Medio arriba: arco", texto: "Barre el aire por encima de la cabeza en un arco amplio de delante atrás, estirándose de puntillas.",
  C: [0, -26], W: [0, -35], N: [0, -47], cab: [-1, -50], inc: -0.35, cara: { ojos: "furia", boca: "dientes" },
  bD: { h: [-8, -45], c: [-4, -58], m: [3, -68], tipo: "agarre", ang: -80 }, hacha: { ang: -80 }, estela: true,
  pL: { cad: [3, -26], rod: [5, -14], tob: [6, -4], punta: [10, 0] }, pD: { cad: [-5, -26], rod: [-6, -14], tob: [-7, -4], punta: [-4, 0] },
});
const MAR_DETRAS: Pose = con(MAR_ARCO, { nombre: "Medio arriba: detrás", texto: "La hoja termina el arco por detrás de la cabeza.", bD: { h: [-8, -45], c: [-14, -55], m: [-16, -62], tipo: "agarre", ang: -160 }, hacha: { ang: -160 }, estela: true, inc: -0.15 });

/* Antiaéreo: batazo a dos manos que sale por delante y termina por encima de la cabeza (lanza hacia arriba) */
const BAT_CARGA: Pose = con(AGACHADA, {
  nombre: "Batazo: carga", texto: "Agachada, se lleva la hachuela atrás a la altura de la cadera, con las dos manos en el mango como un bate. Aguanta aquí al cargar.",
  C: [-2, -17], W: [-4, -26], N: [-6, -38], cab: [-5, -41], inc: 0, vcab: "perfil", cara: { ojos: "furia", boca: "dientes", brasa: true },
  bL: { h: [3, -36], c: [-3, -29], m: [-11, -27] },
  bD: { h: [-12, -35], c: [-16, -28], m: [-13, -27], tipo: "agarre", ang: 160 }, hacha: { ang: 160 },
  orden: { bL: "delante" },
  efectos: (g) => humo(g, q(1, -47)),
});
const BAT_FRENTE: Pose = {
  nombre: "Batazo: delante", texto: "Suelta el batazo: la cadera gira, los dos brazos pasan estirados por delante a la altura del pecho y la hoja barre de abajo arriba.",
  C: [2, -22], W: [6, -31], N: [10, -42], vista: "perfil", cab: [13, -45], inc: 0.15, cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [12, -41], c: [18, -38], m: [24, -38] },
  bD: { h: [10, -39], c: [17, -37], m: [24, -36], tipo: "agarre", ang: -55 }, hacha: { ang: -55 }, estela: true,
  pL: { cad: [5, -22], rod: [13, -13], tob: [16, -3], punta: [22, -1] },
  pD: { cad: [-1, -21], rod: [-6, -12], tob: [-11, -4], punta: [-6, -1] },
  coletas: [[0, 0, 170, -2, 17], [0, 0, 162, -2, 16]], cola: [-3, -21, 175, 3, 10],
  orden: { bL: "delante" },
  efectos: (g) => polvo(g, q(22, 0), 1, 3),
};
const BAT_ARRIBA: Pose = {
  nombre: "Batazo: arriba", texto: "El batazo sigue hacia arriba: se estira de puntillas con las dos manos por encima de la cabeza y la hoja apuntando al cielo; lo que pilló sale volando hacia arriba.",
  C: [1, -28], W: [2, -37], N: [3, -49], vista: "tres", cab: [2, -52], inc: -0.3, vcab: "perfil", cara: { ojos: "furia", boca: "dientes" },
  bL: { h: [10, -48], c: [13, -60], m: [9, -71] },
  bD: { h: [-6, -47], c: [-3, -60], m: [6, -72], tipo: "agarre", ang: -88 }, hacha: { ang: -88 }, estela: true,
  pL: { cad: [4, -28], rod: [6, -16], tob: [6, -5], punta: [10, -1] },
  pD: { cad: [-3, -28], rod: [-4, -16], tob: [-5, -5], punta: [-2, -1] },
  coletas: [[0, 0, 100, 3, 16], [0, 0, 90, 3, 16]], cola: [-4, -26, 140, 6, 14],
  falda: { vuelo: [0, 2] },
  orden: { bL: "delante" },
};
const BAT_SIGUE: Pose = con(BAT_ARRIBA, {
  nombre: "Batazo: sigue", texto: "La inercia se lleva la hachuela por encima del hombro de atrás, como un bate que termina el giro: las dos manos junto al hombro, el brazo libre cruzado bajo la barbilla, y baja los talones mirando arriba lo que lanzó.",
  C: [0, -24], W: [0, -33], N: [-1, -45], cab: [-1, -48], inc: -0.3, estela: false,
  bL: { h: [8, -44], c: [2, -38], m: [-8, -44] }, bD: { h: [-8, -44], c: [-13, -37], m: [-11, -46], tipo: "agarre", ang: -150 }, hacha: { ang: -150 },
  pL: { cad: [3, -24], tob: [9, -3], punta: [15, -1] }, pD: { cad: [-5, -24], tob: [-9, -4], punta: [-4, -1] },
  falda: { vuelo: [1, 0] },
});
const BAT_ASIENTA: Pose = con(GUARDIA, {
  nombre: "Batazo: asienta", texto: "Deja caer la hachuela sobre el hombro y la mano libre vuelve a la cadera; el peso se asienta en los dos pies.",
  C: [-1, -23], W: [-1, -32], N: [-2, -44], cab: [-3, -47], cara: { ojos: "atentos" },
  bL: { h: [8, -42], c: [12, -36], m: [8, -31] },
});

/* ---------- Entrada, victoria y derrota, con paso suave entre sus poses ---------- */
const ENT_TIRA: Pose = con(ENTRADA, {
  nombre: "Entrada: arranca la hachuela", texto: "Tira del mango y arranca la hachuela del suelo con las dos manos.",
  C: [-1, -24], W: [-1, -33], N: [-1, -45], cab: [-1, -48], inc: -0.05, cara: { ojos: "atentos" },
  bL: { h: [7, -43], c: [9, -38], m: [5, -42] },
  bD: { h: [-10, -42], c: [-6, -38], m: [4, -44], tipo: "agarre", ang: 78 }, hacha: { ang: 78, largo: 22 },
  efectos: undefined,
});
const ENT_SUBE: Pose = con(GUARDIA, {
  nombre: "Entrada: la alza", texto: "Alza la hachuela delante de ella con un giro de muñeca antes de echársela al hombro.",
  inc: -0.1, cara: { ojos: "atentos" },
  bD: { h: [-10, -42], c: [-9, -53], m: [-2, -60], tipo: "agarre", ang: -70 }, hacha: { ang: -70 },
});
const VIC_ALZA: Pose = con(VICTORIA, { nombre: "Victoria: alza", texto: "Empieza a alzar la hachuela.", bD: { h: [-11, -42], c: [-15, -50], m: [-14, -58], tipo: "agarre", ang: -110 }, hacha: { ang: -110 }, efectos: undefined });
/* Entre poses clave, un paso suave: el punto intermedio en escalones de 1/6 (sin temblar entre píxeles) */
function fluida(claves: [number, Pose][], t: number): Pose {
  let i = 0;
  for (let k = 0; k < claves.length; k++) if (t >= claves[k][0]) i = k;
  if (i + 1 >= claves.length) return claves[i][1];
  const [a, A] = claves[i], [b, Bp] = claves[i + 1];
  if (A === Bp) return A;   // una pose sostenida no se mezcla consigo misma
  const x = (t - a) / (b - a), k = Math.round(x * x * (3 - 2 * x) * 6) / 6;
  return k <= 0 ? A : k >= 1 ? Bp : mezcla(A, Bp, k);
}
/* Los momentos pasan con el reloj de la partida parado: el humo y la respiración van con su propio t */
const conHumo = (p: Pose, punto: V, t: number): Concepto => ({ ...concepto(p), efectos: (g) => humo(g, q(punto[0], punto[1]), t) });
export function dibujoEntrada(t: number): Concepto | null {
  if (t >= 88) return null;   // después, el reposo
  if (t < 56) {
    // apoyada esperando: respira con los hombros (las manos siguen en el pomo), la cola se mece y el puro humea
    const p = secundario(tronco(ENTRADA, 0, -respiro(t, 48), true), [0, 3, 6, 3][Math.floor(t / 12) % 4]);
    return conHumo(p, [9, -52 - respiro(t, 48)], t);
  }
  // la última bocanada sube y se deshace mientras arranca la hachuela (antes salía un solo fotograma)
  const c = concepto(fluida([[56, ENTRADA], [66, ENT_TIRA], [76, ENT_SUBE], [88, GUARDIA]], t));
  return { ...c, efectos: t < 76 ? (g) => humoQueSube(g, q(9, -52), (t - 56) / 20) : undefined };
}
/* Victoria (dura 100 fotogramas): alza la hachuela, el peso remata y vuelve, respira con ella en alto, la sacude dos
   veces y suelta una bocanada */
export function dibujoVictoria(t: number): Concepto {
  if (t < 16) return concepto(fluida([[0, GUARDIA], [8, VIC_ALZA], [16, VICTORIA]], t));
  let p: Pose;
  if (t < 22) p = tronco(VICTORIA, 0, t < 19 ? 1 : 0);
  else if (t >= 40 && t < 60) p = fluida([[40, VICTORIA], [44, VICTORIA_B], [48, VICTORIA_C], [52, VICTORIA_B], [56, VICTORIA_C], [60, VICTORIA]], t);
  else p = tronco(VICTORIA, 0, -respiro(t - 22, 36));
  p = secundario(p, [0, 4, 8, 4][Math.floor(t / 10) % 4], t >= 40 && t < 60 ? 6 : 0);
  if (t >= 66 && t < 72) p = con(p, { cara: { ojos: "entornados", boca: "dientes", brasa: true }, inc: -0.2 });
  const c = concepto(p);
  return { ...c, efectos: (g) => { if (t >= 72) humoQueSube(g, q(9, -54), Math.min(1, (t - 72) / 28)); else humo(g, q(9, -54), t); } };
}
/* Derrota: se hinca y se queda jadeando, cada vez más hundida (sin humo: con la cabeza gacha le cruzaba la cara) */
export function dibujoDerrota(t: number): Concepto {
  if (t < 26) return concepto(fluida([[0, GUARDIA], [8, INCORPORA], [16, RODILLA], [26, DERROTA]], t));
  const base = t < 56 ? DERROTA : t < 64 ? mezcla(DERROTA, DERROTA_B, 0.5) : DERROTA_B;
  const p = secundario(tronco(base, 0, respiro(t - 26, 30, 2) - 1, true), t < 70 ? [0, -3][Math.floor(t / 15) % 2] : 0);
  return concepto(p);
}

/* El arpón con cuerda de la escalada: sale de la mano hacia arriba y adelante y vuelve si no encuentra dónde clavarse */
function cuerdaEscalada(p: Pose, t: number): (g: CanvasRenderingContext2D) => void {
  const largo = t <= 10 ? Math.min(72, (t - 3) * 14) : Math.max(0, 72 - (t - 10) * 12);
  return (g) => {
    if (largo <= 0) return;
    const m = Pq(p.bL.m), d: V = [Math.cos(-1.05), Math.sin(-1.05)];
    const punta: V = [m[0] + d[0] * largo, m[1] + d[1] * largo];
    for (let s = 0; s < largo; s += 2) { const x = m[0] + d[0] * s, y = m[1] + d[1] * s; g.fillStyle = (s >> 1) % 2 ? "#8a6440" : "#6b4a2e"; g.fillRect(Math.round(x), Math.round(y), 1, 1); }
    arponEnMano(g, punta, -60);
  };
}

/* Burla (botón propio, 60 ticks): se cruje el cuello, como en sus esperas del arte antiguo (pedido del usuario el
   9-dic-2026). Sin manos, como un boxeador: con la mano en la nuca el codo asomaba por delante de la cara (el brazo de
   Torvrena no llega a pasar por encima de la cabeza). Afloja los hombros, echa la cabeza atrás subiendo el hombro (crac),
   la vence hacia delante y de lado (crac), encoge los hombros con media sonrisa y vuelve a la guardia. Sin cajas: provoca
   y se queda vendida un segundo. */
const CUE_MANO: Pose = con(GUARDIA, {
  nombre: "Burla: afloja los hombros", texto: "Baja la barbilla y deja caer los hombros, preparando el cuello; la mano libre sigue en la cadera.",
  N: [-2, -44], W: [-1, -32], cab: [-2, -47], inc: 0.15, cara: { ojos: "entornados" },
  bL: { h: [8, -42], c: [14, -34], m: [8, -29] },
  bD: { h: [-11, -41], c: [-15, -31], m: [-13, -42], tipo: "agarre", ang: -120 }, hacha: { ang: -120, detras: true },
});
const CUE_ATRAS: Pose = con(GUARDIA, {
  nombre: "Burla: cuello atrás", texto: "Echa la cabeza atrás y hacia el hombro de la hachuela, que sube a su encuentro: el cuello cruje.",
  N: [-3, -46], cab: [-6, -49], inc: -0.55, cara: { ojos: "entornados", boca: "dientes" },
  bD: { h: [-12, -45], c: [-16, -35], m: [-14, -46], tipo: "agarre", ang: -118 }, hacha: { ang: -118, detras: true },
  coletas: [[0, 0, 125, -3, 16], [0, 0, 115, -3, 15]],
});
const CUE_DELANTE: Pose = con(GUARDIA, {
  nombre: "Burla: cuello adelante", texto: "Vence la cabeza hacia delante y hacia el otro hombro, que sube: cruje otra vez.",
  N: [-1, -45], cab: [1, -47], inc: 0.6, cara: { ojos: "entornados", boca: "dientes" },
  bL: { h: [9, -45], c: [14, -36], m: [8, -30] },
  coletas: [[0, 0, 85, -3, 16], [0, 0, 78, -3, 15]],
});
const CUE_HOMBROS: Pose = con(GUARDIA, {
  nombre: "Burla: encoge los hombros", texto: "Encoge los dos hombros, los suelta y mira al rival con media sonrisa.",
  N: [-2, -47], W: [-1, -34], cab: [-3, -50], inc: -0.05, cara: { ojos: "atentos", boca: "dientes" },
  bL: { h: [8, -45], c: [14, -37], m: [8, -30] },
  bD: { h: [-11, -44], c: [-15, -34], m: [-13, -45], tipo: "agarre", ang: -120 }, hacha: { ang: -120, detras: true },
});
const BURLA: Clave[] = [[0, GUARDIA], [5, CUE_MANO], [12, CUE_ATRAS], [24, CUE_MANO], [30, CUE_DELANTE], [42, CUE_HOMBROS], [52, GUARDIA]];
/* Crujido: tres rayitas que saltan de la nuca y se apagan (n: ticks desde el crujido) */
function crujido(g: CanvasRenderingContext2D, cab: V, n: number): void {
  const l = n < 4 ? n : 8 - n;
  if (l <= 0) return;
  const [cx, cy] = q(cab[0] - 7, cab[1] + 3);
  g.fillStyle = "#fff2c8";
  for (let k = 0; k <= l; k++) { g.fillRect(cx - 1 - k, cy - 1 - k, 1, 1); g.fillRect(cx - 2 - k, cy + 1, 1, 1); g.fillRect(cx - 1 - k, cy + 3 + k, 1, 1); }
}

const GOLPES_NUEVOS: Partial<Record<IdGolpe, Clave[]>> = {
  burla: BURLA,
  ligero_arriba: [[0, LAR_AMAGO], [3, LAR_ESTOCADA], [8, LIGERO_VUELTA], [11, GUARDIA]],
  medio_arriba: [[0, MAR_CARGA], [7, MAR_ARCO], [11, MAR_DETRAS], [16, MEDIO_VUELTA], [21, GUARDIA]],
  antiaereo: [[0, AGACHADA], [3, BAT_CARGA], [12, BAT_FRENTE], [15, BAT_ARRIBA], [20, BAT_SIGUE], [30, BAT_ASIENTA], [38, GUARDIA]],
};
/* el salto en pared: unos fotogramas tras impulsarse en una pared */
const paredes = new WeakMap<Luchador, { usada: boolean; reloj: number }>();
function saltoDePared(l: Luchador): boolean {
  const a = paredes.get(l) ?? { usada: false, reloj: -99 };
  if (l.paredUsada && !a.usada) a.reloj = l.reloj;
  a.usada = l.paredUsada;
  paredes.set(l, a);
  return l.estado === "aire" && l.paredUsada && l.reloj - a.reloj < 10;
}

/* ---------- Qué dibujo toca ---------- */

export interface Dibujo { c: Concepto; giro?: number; espejo?: boolean; pose?: Pose }
const D = (p: Pose, giro?: number, espejo = false): Dibujo => ({ c: concepto(p), giro, espejo, pose: p });

/* Los puntos que pueden golpear en una pose (arte/torvrena-efectos.ts): el filo de la hachuela (el mismo de la estela),
   el pomo, las manos, las botas, la cabeza, el hombro de delante y la punta del arpón en la mano. En coordenadas del
   luchador, como las cajas: con el desplazamiento del dibujo (dx) */
export function puntosT(p: Pose): PuntosT {
  const P = puntosPose(p), dx = p.dx ?? 0;
  const r: PuntosT = {};
  for (const [k, v] of Object.entries(P)) r[k as keyof PuntosT] = v ? [v[0] + dx, v[1]] : null;
  return r;
}
function puntosPose(p: Pose): PuntosT {
  const h = p.hacha === false ? null : p.hacha ?? { ang: p.bD.ang ?? -120 };
  let pomo: V | null = null, punta: V | null = null, hoja: V | null = null;
  if (h) {
    const m = h.m ?? p.bD.m, a = (h.ang * Math.PI) / 180, lg = h.largo ?? 15, c = Math.cos(a), s = Math.sin(a);
    pomo = [m[0] - c * 5.6, m[1] - s * 5.6]; punta = [m[0] + c * (lg + 1), m[1] + s * (lg + 1)];
    hoja = [m[0] + c * lg * 0.6 - s * 4.5, m[1] + s * lg * 0.6 + c * 4.5];   // el centro de la hoja
  }
  let arpon: V | null = null;
  if (p.arpon) { const m = p.arpon.m ?? ((p.arpon.mano ?? "L") === "L" ? p.bL.m : p.bD.m), a = (p.arpon.ang * Math.PI) / 180; arpon = [m[0] + Math.cos(a) * 12, m[1] + Math.sin(a) * 12]; }
  return {
    filo: filo(p), hoja, punta, pomo, manoD: p.bD.m, manoL: p.bL.m, botaD: p.pD.punta ?? p.pD.tob, botaL: p.pL.punta ?? p.pL.tob,
    cabeza: [p.cab[0] + 5, p.cab[1] - 2], hombro: [p.N[0] + 7, p.N[1] + 5], arpon, hombroD: p.bD.h,
  };
}
/* Con los efectos de ataque (arte/torvrena-efectos.ts): en los golpes con caja, las estelas genéricas de las poses se
   sustituyen por las suyas (detrás del cuerpo) y lo que salta va delante */
export function dibujoRepertorio(l: Luchador, golpe: Golpe | null): Dibujo | null {
  const d = dibujoRepertorioBase(l, golpe);
  if (!d || !d.pose || l.estado !== "ataque" || !golpe) return d;
  const e = efectosAtaqueT(l, golpe, puntosT(d.pose));
  const conCaja = golpe.cajas.some((k) => k.dano > 0 || l.golpe === "agarre");
  if (!e.fondo && !e.delante && !conCaja) return d;
  // los efectos van en coordenadas del luchador (las de las cajas): se deshace el desplazamiento del dibujo
  const dx = d.c.dx ?? 0, sinDx = (f?: (g: CanvasRenderingContext2D) => void) => f && ((g: CanvasRenderingContext2D) => { g.save(); g.translate(-dx, 0); f(g); g.restore(); });
  const eF = sinDx(e.fondo), eD = sinDx(e.delante);
  const fondo = conCaja ? eF : eF ? (g: CanvasRenderingContext2D) => { d.c.fondo?.(g); eF(g); } : d.c.fondo;
  const efectos = conCaja ? eD : eD ? (g: CanvasRenderingContext2D) => { d.c.efectos?.(g); eD(g); } : d.c.efectos;
  return { ...d, c: { ...d.c, fondo, efectos } };
}
function dibujoRepertorioBase(l: Luchador, _golpe: Golpe | null): Dibujo | null {
  const U = 100, vy = l.vy / U;
  if (l.estado === "ataque" && l.golpe) {
    const claves = GOLPES[l.golpe];
    if (!claves) return null;
    // los ligeros y medios van a su ritmo (datos/ritmo.ts): cada dibujo se sostiene más
    let pose = enSecuencia(claves, tiempoDibujo(l.golpe, l.golpeT));
    // cargando (fuerte abajo, batazo): la pose de carga aguanta con esfuerzo, como la carga máxima del fuerte
    if (_golpe?.carga && l.golpeT === _golpe.carga.t && l.carga > 0) pose = esfuerzoPose(pose, l.carga);
    // estudiar desde arriba: casi quieta en el aire, respira
    if (l.golpe === "esp_lado_aire" && l.golpeT < 26) pose = tronco(pose, 0, -respiro(l.golpeT, 24));
    // burla: el crujido del cuello, al echar la cabeza atrás y al vencerla adelante
    if (l.golpe === "burla") {
      const t = l.golpeT, n = t >= 12 && t < 20 ? t - 11 : t >= 30 && t < 38 ? t - 29 : 0;
      if (n) { const cab = pose.cab; return D(con(pose, { efectos: (g) => crujido(g, cab, n) })); }
    }
    // escalada: el arpón con cuerda sale de la mano (si se clava, la cuerda la dibuja el escenario hasta el ancla)
    if (l.golpe === "esp_arriba" && l.golpeT >= 4 && !l.ancla) return D(con(pose, { efectos: cuerdaEscalada(pose, l.golpeT) }));
    return D(pose, GIRO_AEREO[l.golpe]?.(tiempoDibujo(l.golpe, l.golpeT)));
  }
  switch (l.estado) {
    // al agacharse desde de pie, un dibujo de camino
    case "agachado": return D(l.t < 2 && ["quieto", "caminar", "correr"].includes(estadoAnterior(l)) ? mezcla(GUARDIA, AGACHADA, 0.5) : AGACHADA);
    case "presalto": return D(IMPULSO);
    case "aterrizaje": return D(l.t < 3 ? ATERRIZA : AGACHADA);
    case "aire": {
      // doble salto: una voltereta hacia delante en los primeros 16 ticks
      if (saltoDePared(l)) return D(SALTO_PARED);
      if (l.saltosUsados > 0 && l.t < 16) return D(BOLA, (l.t / 16) * Math.PI * 2);
      // sube, cumbre y cae con un dibujo de paso entre cada dos, según la velocidad vertical
      return D(vy < -2.2 ? SUBE : vy < -0.9 ? mezcla(SUBE, CUMBRE, 0.5) : vy <= 0.9 ? CUMBRE : vy <= 2.2 ? mezcla(CUMBRE, CAE, 0.5) : CAE);
    }
    case "esquivaAire": return D(ESQUIVA_AIRE);
    // colgada: el tirón al agarrarse (el cuerpo cae y las manos aguantan) y luego se balancea despacio
    case "borde": return D(l.t < 2 ? cuelga(COLGADA, 2) : l.t < 4 ? cuelga(COLGADA, 1) : ciclo([[0, COLGADA], [24, COLGADA_B]], 48, l.t - 4));
    case "subirBorde": return D(l.t < 7 ? TREPA : l.t < 12 ? RODILLA : INCORPORA);
    case "agarrando": return D(SUJETA);
    case "guardia": return D(l.aturdido > 0 ? BLOQUEA_GOLPE : BLOQUEA);
    case "guardiaRota": return D(Math.floor(l.t / 20) % 2 ? ROTA_B : ROTA);
    case "esquiva": return D(ESQUIVA);
    // rueda hacia donde se mueve: hacia delante gira hacia delante y hacia atrás al revés
    case "rodar": return D(RUEDA, (Math.sign(l.vx) === l.dir || l.vx === 0 ? 1 : -1) * (Math.min(l.t, 18) / 18) * Math.PI * 2);
    case "aturdido": {
      const { atras, leve } = golpeRecibido(l);
      if (l.suelo >= 0 && !l.volteo) return D(atras ? GOLPEADA_ESPALDA : leve ? GOLPEADA_LEVE : GOLPEADA);
      // por el aire: el motor hace girar el dibujo al salir volteada; aquí, la postura según de dónde vino el golpe
      if (atras) return D(DESPEDIDA_ESPALDA);
      return D(Math.floor(l.t / 6) % 2 ? DESPEDIDA_B : DESPEDIDA);
    }
    // tumbada: si salió volando hacia delante cae con la cabeza delante (el dibujo en espejo)
    case "tumbado": return D(TUMBADA, 0, (empujes.get(l) ?? -1) > 0);
    case "levantar": return D(l.t < 3 ? DESPEGA : l.t < 7 ? SENTADA : l.t < 13 ? RODILLA : INCORPORA, 0, l.t < 3 && (empujes.get(l) ?? -1) > 0);
    case "tech": return D(l.t < 8 ? RUEDA : INCORPORA, l.t < 8 ? (l.t / 8) * Math.PI * 2 : 0);
    case "rebote": return D(TRASTABILLA);
    // forcejea: empuja, tira para soltarse (temblando de esfuerzo) y patalea, con un dibujo de paso entre cada dos
    case "agarrado": {
      const p = ciclo([[0, AGARRADA], [9, AGARRADA_TIRA], [18, AGARRADA], [24, AGARRADA_PATALEA], [31, AGARRADA]], 36, l.t);
      return D(p === AGARRADA_TIRA ? tronco(p, (l.t >> 1) & 1, 0) : p);
    }
    case "paralizado": return D(PARADA);
    case "reaparicion": return D(GUARDIA);
    // KO: sale volando dando vueltas, como despedida (antes, el arte antiguo)
    case "ko": return D(Math.floor(l.t / 6) % 2 ? DESPEDIDA_B : DESPEDIDA);
    case "indefenso": return D(ciclo([[0, INDEFENSA], [7, INDEFENSA_B]], 14, l.t));
    default: return null;
  }
}
/* Esfuerzo de una pose de carga: se hunde por tramos cuanto más aguanta, contiene el aire (los hombros suben) y la cola
   da latigazos; con las manos y la hachuela movidas con los hombros */
function esfuerzoPose(p: Pose, carga: number): Pose {
  const s = carga >= 36 ? 2 : carga >= 12 ? 1 : 0;
  return secundario(tronco(p, 0, s - respiro(carga, 26)), [0, 4, 8, 4][Math.floor(carga / 9) % 4]);
}
/* El estado anterior de cada luchador (para los dibujos de paso: levantarse de cuclillas, agacharse, enderezarse) */
const previos = new WeakMap<Luchador, { estado: string; anterior: string }>();
export function anotarEstado(l: Luchador): void {
  const a = previos.get(l);
  if (!a) previos.set(l, { estado: l.estado, anterior: "" });
  else if (a.estado !== l.estado) { a.anterior = a.estado; a.estado = l.estado; }
}
export const estadoAnterior = (l: Luchador): string => previos.get(l)?.anterior ?? "";

/* Todos los dibujos del repertorio, para la hoja de revisión */
export const POSES_REPERTORIO: Record<string, Pose[]> = {
  "Aire y suelo": [AGACHADA, IMPULSO, SUBE, CUMBRE, CAE, BOLA, ESQUIVA_AIRE, INDEFENSA, ATERRIZA],
  "Reacciones": [BLOQUEA, BLOQUEA_GOLPE, ROTA, ROTA_B, ESQUIVA, RUEDA, GOLPEADA, GOLPEADA_LEVE, GOLPEADA_ESPALDA, DESPEDIDA, DESPEDIDA_B, DESPEDIDA_ESPALDA, TUMBADA, DESPEGA, SENTADA, RODILLA, AGARRADA, AGARRADA_TIRA, AGARRADA_PATALEA, ATRAPADA, ATRAPADA_MIRA, ATRAPADA_TIRON, INDEFENSA_B, PARADA, TRASTABILLA, INCORPORA],
  "Bordes, pared y giro": [COLGADA, COLGADA_B, TREPA, SALTO_PARED, SE_GIRA, ARRANCA, DERRAPE, PIVOTE, GIRO_FRENTE, GIRO_CRUZA, GIRO_SALE, ASIENTA],
  "Partida": [ENTRADA, ENT_TIRA, ENT_SUBE, VIC_ALZA, VICTORIA, VICTORIA_B, VICTORIA_C, DERROTA, DERROTA_B],
  "Burla": [CUE_MANO, CUE_ATRAS, CUE_DELANTE, CUE_HOMBROS],
};
/* Golpes ya dibujados en el estilo nuevo, con sus claves (fotograma de inicio y pose) */
const GOLPES: Partial<Record<IdGolpe, Clave[]>> = { ...GOLPES_SUELO, ...GOLPES_AIRE, ...GOLPES_ESPECIALES, ...GOLPES_NUEVOS };
export const CLAVES_GOLPES = GOLPES;
export { GUARDIA, con, mover, arco, fantasmas, rayas, humo, bocanada, usarPaleta };
export type { IdGolpe };
