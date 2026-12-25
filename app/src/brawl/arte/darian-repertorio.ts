/* Brawl: el repertorio de Darian (docs/brawl/darian-animacion.md). Cada dibujo es una pose de cuerpo entero (PoseD,
   arte/darian-tajo.ts) en su estilo: un caballero enorme, cansado y mal alimentado, que se mueve despacio y con peso.
   Desgarro pesa: todo lo arrastra un poco, y él se dobla tras cada tajo. La mano de carne no suelta nunca la espada (le ha
   crecido encima); lo que hace falta coger lo coge el muñón de carne del dominio, que se estira en tentáculos. La espada
   está viva: palpita, abre y cierra el ojo y le crecen los dientes (los del juego).
   Coordenadas en píxeles desde los pies, mirando a la derecha. Cada pose se construye con D(): la cadera, cuánto se
   inclina el tronco, la mano, hacia dónde va Desgarro y los dos pies; el codo y las rodillas se resuelven solos con los
   largos de siempre (brazo 10,5 y antebrazo 10; muslo 15 y pierna 14,5), así las proporciones no cambian entre poses.
   De pie: cadera a 29 px del suelo, cuello a 51,5 y cabeza a 58,5. */
import type { Golpe, IdGolpe, Luchador } from "../sim/tipos.ts";
import { tiempoDibujo } from "../datos/ritmo.ts";
import { arco, polvo, q, rayas } from "./torvrena-fuerte.ts";
import type { Concepto, V } from "./torvrena-fuerte.ts";
import { ik, disco, linea } from "./pixel.ts";
import { CARGA, IMPACTO, PREPARA, SIGUE, conceptoDeFotogramaD, mezclaD, pz } from "./darian-tajo.ts";
import type { FotogramaD, MarcasD, PoseD } from "./darian-tajo.ts";
import type { CaraDarian, OpcionesDesgarro } from "./darian-piezas.ts";
import { DAR } from "./darian-piezas.ts";

/* ---------- Construir una pose ---------- */

type Ef = (g: CanvasRenderingContext2D, m: MarcasD) => void;
const gr = (x: number) => (x * Math.PI) / 180;
interface Spec {
  C: V; lean?: number;                 // cadera; inclinación del tronco en grados (+ hacia delante)
  cabD?: V; inc?: number; cara?: CaraDarian;
  m: V; ang: number; codo?: 1 | -1;    // mano, hacia dónde va Desgarro (grados; 0 delante, 90 abajo) y el codo (1: abajo)
  pD: [V, V]; pL: [V, V];              // tobillo y punta de la pierna cercana (la de atrás) y la lejana
  munon?: PoseD["munon"];
  capa?: V; faldon?: V; pelo?: V;
  espada?: OpcionesDesgarro; brazoDetras?: boolean; plata?: boolean;
  efectos?: Ef; fondo?: Ef;
}
function D(nombre: string, texto: string, o: Spec): PoseD {
  const a = gr(o.lean ?? 6), s = Math.sin(a), c = Math.cos(a), C = o.C;
  const W: V = [C[0] + 11 * s, C[1] - 11 * c], N: V = [C[0] + 22.5 * s, C[1] - 22.5 * c];
  const cab: V = [N[0] + 2 * c + 7 * s + (o.cabD?.[0] ?? 0), N[1] + 2 * s - 7 * c + (o.cabD?.[1] ?? 0)];
  const h: V = [N[0] - 6 * c - 3 * s, N[1] - 6 * s + 3 * c];
  const e1 = ik(h, o.m, 10.5, 10, 1), e2 = ik(h, o.m, 10.5, 10, -1);
  const abajo = e1[1] >= e2[1] ? e1 : e2, arriba = abajo === e1 ? e2 : e1;
  const codo = (o.codo ?? 1) === 1 ? abajo : arriba;
  const r = (v: V): V => [Math.round(v[0] * 2) / 2, Math.round(v[1] * 2) / 2];
  return {
    nombre, texto, C, W: r(W), N: r(N), cab: r(cab), inc: o.inc ?? 0, cara: o.cara ?? { ojos: "entornados" },
    bD: { h: r(h), c: r(codo), m: o.m, tipo: "agarre", ang: o.ang },
    munon: o.munon ?? { largo: 2, hacia: [N[0] + 20, N[1] + 4], ondula: 1 },
    pD: pz([C[0] - 3, C[1]], o.pD[0], o.pD[1]), pL: pz([C[0] + 3, C[1]], o.pL[0], o.pL[1]),
    capa: o.capa ?? [0, 0], faldon: o.faldon ?? [0, 0], pelo: o.pelo ?? [0, 0],
    espada: o.espada ?? { ojo: 0.5 }, brazoDetras: o.brazoDetras, plata: o.plata,
    efectos: o.efectos, fondo: o.fondo,
  };
}
/* Lo que se guardó de una pose para hacer otra parecida */
const specs = new WeakMap<PoseD, Spec>();
function DD(nombre: string, texto: string, o: Spec): PoseD { const p = D(nombre, texto, o); specs.set(p, o); return p; }
const Pd = (nombre: string, texto: string, base: PoseD, c: Partial<Spec>): PoseD => DD(nombre, texto, { ...specs.get(base)!, efectos: undefined, fondo: undefined, ...c });
/* Todo el cuerpo se desplaza (poses que suben y bajan enteras) */
function mover(p: PoseD, dx: number, dy: number): PoseD {
  if (!dx && !dy) return p;
  const m = (v: V): V => [v[0] + dx, v[1] + dy];
  const pierna = (x: [V, V, V, V]): [V, V, V, V] => [m(x[0]), m(x[1]), m(x[2]), m(x[3])];
  return { ...p, C: m(p.C), W: m(p.W), N: m(p.N), cab: m(p.cab), bD: { ...p.bD, h: m(p.bD.h), c: m(p.bD.c), m: m(p.bD.m) }, munon: { ...p.munon, hacia: m(p.munon.hacia) }, pL: pierna(p.pL), pD: pierna(p.pD) };
}
/* El tronco de arriba (cuello, cabeza, brazo y muñón) se desplaza; la cintura, la mitad; cadera y piernas, nada */
function tronco(p: PoseD, dx: number, dy: number, manoFija = false): PoseD {
  if (!dx && !dy) return p;
  const m = (v: V): V => [v[0] + dx, v[1] + dy];
  return { ...p, W: [p.W[0] + dx / 2, p.W[1] + dy / 2], N: m(p.N), cab: m(p.cab), bD: { ...p.bD, h: m(p.bD.h), c: manoFija ? [p.bD.c[0] + dx / 2, p.bD.c[1] + dy / 2] : m(p.bD.c), m: manoFija ? p.bD.m : m(p.bD.m) }, munon: { ...p.munon, hacia: m(p.munon.hacia) } };
}
const respiro = (t: number, periodo: number, amp = 1) => Math.round((0.5 - 0.5 * Math.cos(((t % periodo) / periodo) * Math.PI * 2)) * amp);
/* Poses sostenidas en ciclo, con un dibujo de paso entre cada dos */
function ciclo(claves: [number, PoseD][], periodo: number, t: number): PoseD {
  const x = ((t % periodo) + periodo) % periodo;
  let i = 0;
  for (let k = 0; k < claves.length; k++) if (x >= claves[k][0]) i = k;
  const A = claves[i][1], fin = i + 1 < claves.length ? claves[i + 1][0] : periodo, B = claves[(i + 1) % claves.length][1];
  return x === fin - 1 && A !== B ? mezclaD(A, B, 0.5) : A;
}
/* Claves de un golpe: [fotograma, pose]. Antes de cada clave, uno o dos intermedios hacia ella, más cerca del destino */
type Clave = [number, PoseD];
function enSecuencia(claves: Clave[], t: number): PoseD {
  let i = 0;
  for (let k = 0; k < claves.length; k++) if (t >= claves[k][0]) i = k;
  const [a, A] = claves[i];
  if (i + 1 < claves.length) {
    const [b, B] = claves[i + 1], hueco = b - a;
    if (hueco >= 6 && t >= b - 2 && t < b - 1) return mezclaD(A, B, 0.35);
    if (hueco >= 3 && t >= b - 1) return mezclaD(A, B, 0.7);
  }
  return A;
}
/* La estela de un tajo: un arco alrededor del hombro, de a0 (la cola) a a1 (donde va la hoja), por fuera */
const estela = (c: V, r: number, a0: number, a1: number): Ef => (g) => arco(g, q(c[0], c[1]), r - 7, r + 1, a0, a1);
/* El rastro de un barrido a ras de suelo: unas rayas detrás de la hoja (lado: hacia dónde quedó lo recorrido) */
const barrido = (lado: number): Ef => (g, m) => {
  const y = m.punta[1], x = m.punta[0];
  rayas(g, [[[x + lado * 4, y - 1], [x + lado * 22, y - 1]], [[x + lado * 8, y + 2], [x + lado * 30, y + 2]]]);
};
const juntos = (...fs: (Ef | undefined)[]): Ef => (g, m) => { for (const f of fs) f?.(g, m); };
/* Las chispas del fuego de Desgarro al rojo */
const brasas = (n = 4): Ef => (g, m) => {
  for (let i = 0; i < n; i++) {
    const k = 0.35 + i * 0.15, p: V = [m.filo[0] + (m.punta[0] - m.filo[0]) * k, m.filo[1] + (m.punta[1] - m.filo[1]) * k];
    g.fillStyle = i % 2 ? "#ffd27a" : "#f08a3c"; g.fillRect(Math.round(p[0]) + (i % 3) - 1, Math.round(p[1]) - 2 - i, 1, 2);
  }
};

/* ---------- Reposo ---------- */

/* La guardia: de tres cuartos, un poco encorvado, Desgarro baja por delante con la punta hacia el suelo */
export const GUARDIA = DD("Guardia", "De tres cuartos y algo encorvado, el peso repartido; Desgarro baja por delante con la punta hacia el suelo y el muñón se mueve solo.", {
  C: [0, -29], lean: 6, inc: 4, m: [2, -34], ang: 32,
  pD: [[-6, 0], [-1, 0]], pL: [[8, 0], [13, 0]],
});
const GUARDIA_B = Pd("Guardia: cambia el peso", "Pasa el peso a la pierna de delante; la espada se mece con él.", GUARDIA, { C: [1, -29], lean: 8, m: [3, -33], ang: 36 });
const MIRA_DESGARRO = Pd("Mira a Desgarro", "Levanta la espada delante de la cara y la mira; el ojo de la hoja le devuelve la mirada.", GUARDIA, {
  lean: 3, inc: -4, cara: { ojos: "abiertos" }, m: [4, -40], ang: -58, espada: { ojo: 1, late: 0.6 },
});
const MUNON_TIEMBLA = Pd("El muñón se mueve", "El muñón se retuerce solo y él lo mira de reojo, sin moverse.", GUARDIA, {
  inc: 8, munon: { largo: 7, hacia: [16, -40], ondula: 4 },
});
const BUCLE_REPOSO: [number, PoseD][] = [[0, GUARDIA], [90, GUARDIA_B], [150, MIRA_DESGARRO], [210, GUARDIA], [270, MUNON_TIEMBLA], [320, GUARDIA_B], [345, GUARDIA]];
function reposo(t: number): PoseD {
  const x = t % 360;
  let i = 0;
  for (let k = 0; k < BUCLE_REPOSO.length; k++) if (x >= BUCLE_REPOSO[k][0]) i = k;
  const A = BUCLE_REPOSO[i][1], [b, B] = BUCLE_REPOSO[(i + 1) % BUCLE_REPOSO.length];
  const fin = i + 1 < BUCLE_REPOSO.length ? b : 360;
  const p = fin - x <= 1 ? mezclaD(A, B, 0.75) : fin - x <= 3 ? mezclaD(A, B, 0.4) : A;
  // respira despacio, hundiendo los hombros; el muñón no para
  const r = tronco(p, 0, respiro(t, 140), true);
  return { ...r, munon: { ...r.munon, ondula: (r.munon.ondula ?? 0) + t / 20 }, capa: [Math.round(Math.sin((t / 120) * Math.PI * 2)), 0] };
}

/* ---------- Desplazamiento ---------- */

export const CICLO_ANDAR = 44, CICLO_CORRER = 32;
function pie(f: number, zancada: number, alza: number, apoyo: number): [V, V] {
  // el pie apoyado se queda en el suelo y retrocede; el que vuela avanza en arco
  const x = f < apoyo ? zancada / 2 - (f / apoyo) * zancada : -zancada / 2 + ((f - apoyo) / (1 - apoyo)) * zancada;
  const y = f < apoyo ? 0 : -Math.sin(((f - apoyo) / (1 - apoyo)) * Math.PI) * alza;
  return [[x, y], [x + 5, y]];
}
/* Andar: pesado y lento, encorvado, con Desgarro baja por delante; se hunde en cada apoyo. f: fase 0-1 */
function andar(f: number): PoseD {
  const [tL, pL] = pie(f, 18, 3, 0.6), [tD, pD] = pie((f + 0.5) % 1, 18, 3, 0.6);
  const baja = Math.abs(Math.cos(f * Math.PI * 2));
  const C: V = [1, -29 + baja * 1.2];
  const mece = Math.sin(f * Math.PI * 2);
  return D("Andar", "Paso pesado y lento, encorvado; se hunde en cada apoyo y Desgarro se mece baja por delante.", {
    C, lean: 9, inc: 4, m: [C[0] + 2 + mece, C[1] - 5], ang: 42 + mece * 4,
    pL: [[tL[0] + 3, tL[1]], [pL[0] + 3, pL[1]]], pD: [[tD[0] - 1, tD[1]], [pD[0] - 1, pD[1]]],
    munon: { largo: 3, hacia: [C[0] + 22, C[1] - 18], ondula: f * 6 }, capa: [-1, 0],
  });
}
/* Correr: torpe y pesado, muy echado hacia delante, con Desgarro arrastrándose detrás y la capa al viento */
function correr(f: number): PoseD {
  const [tL, pL] = pie(f, 28, 6, 0.45), [tD, pD] = pie((f + 0.5) % 1, 28, 6, 0.45);
  const vuelo = Math.abs(Math.sin(f * Math.PI * 2)) * 1.5;
  const C: V = [3, -28 - vuelo];
  return D("Correr", "Corre torpe y pesado, echado hacia delante, con Desgarro arrastrándose detrás y la capa al viento.", {
    C, lean: 20, inc: 8, m: [C[0] - 7, C[1] - 4], ang: 165,
    pL: [[tL[0] + 5, tL[1]], [pL[0] + 5, pL[1]]], pD: [[tD[0] + 1, tD[1]], [pD[0] + 1, pD[1]]],
    munon: { largo: 4, hacia: [C[0] + 26, C[1] - 12], ondula: f * 8 }, capa: [-6, -2], pelo: [-3, -1], faldon: [-2, 0],
  });
}
const ARRANCA = DD("Arranca", "Se lanza a correr: el peso muy adelante, la pierna de atrás empujando y la espada atrás.", {
  C: [2, -26], lean: 26, inc: 10, m: [-5, -30], ang: 160, pD: [[-10, 0], [-5, 0]], pL: [[10, -2], [15, -1]], capa: [-4, -1],
});
const DERRAPE = DD("Derrape", "Frena clavando el talón, echado atrás, y la punta de Desgarro raya el suelo por delante.", {
  C: [-2, -27], lean: -8, inc: -4, m: [6, -30], ang: 68, pD: [[-8, 0], [-3, 0]], pL: [[10, 0], [15, 0]], capa: [5, -1], pelo: [3, 0],
  efectos: (g, m) => polvo(g, [m.punta[0], q(0, 0)[1]], 1, 3),
});
const PIVOTE = DD("Pivote", "Gira con Desgarro alzada por detrás de la cabeza, la capa abriéndose.", {
  C: [0, -29], lean: 0, cara: { ojos: "abiertos" }, m: [-4, -60], ang: -110, brazoDetras: true, pD: [[-5, 0], [0, 0]], pL: [[5, 0], [10, 0]], capa: [-4, -2],
});
const ASIENTA = Pd("Asienta", "Asienta el peso tras frenar; la espada vuelve a bajar.", GUARDIA, { C: [0, -28], m: [3, -32], ang: 40 });

/* ---------- Agacharse, saltar y caer ---------- */

export const AGACHADO = DD("Agachado", "Muy agachado, las rodillas abiertas y la espada atravesada por delante, a ras de suelo.", {
  C: [-1, -18], lean: 18, inc: 6, m: [6, -24], ang: 12, pD: [[-8, 0], [-3, 0]], pL: [[8, 0], [13, 0]], munon: { largo: 2, hacia: [22, -30], ondula: 1 },
});
const IMPULSO = Pd("Impulso", "Se hunde para saltar, la espada atrás.", AGACHADO, { C: [-1, -20], lean: 14, m: [-7, -28], ang: 150 });
const SUBE = DD("Sube", "Sube estirado, una rodilla arriba, con Desgarro levantada por delante; la capa cuelga.", {
  C: [0, -31], lean: 2, inc: -4, cara: { ojos: "abiertos" }, m: [5, -47], ang: -55, pD: [[-2, -10], [2, -9]], pL: [[6, -15], [10, -14]], capa: [0, 4], pelo: [0, 2],
});
export const CUMBRE = DD("Cumbre", "Arriba del todo: las piernas recogidas, la espada por delante y la capa flotando.", {
  C: [0, -30], lean: 5, m: [6, -38], ang: -8, pD: [[-1, -13], [3, -12]], pL: [[8, -16], [12, -15]],
});
const CAE = DD("Cae", "Cae a plomo con las piernas buscando el suelo, la espada en alto y la capa subiendo.", {
  C: [0, -30], lean: 4, inc: 6, m: [5, -45], ang: -35, pD: [[-3, -3], [1, -2]], pL: [[5, -4], [9, -3]], capa: [0, -6], pelo: [0, -3], faldon: [0, -2],
});
const CAE_RAPIDA = Pd("Caída rápida", "Se deja caer recto, las piernas juntas y la punta de la espada hacia abajo.", CAE, {
  m: [4, -36], ang: 82, pD: [[-1, -1], [3, 0]], pL: [[3, -1], [7, 0]], capa: [0, -9], pelo: [0, -4],
});
const ATERRIZA = Pd("Aterriza", "Aterriza a plomo: se hunde del todo y la espada casi toca el suelo.", AGACHADO, { C: [-1, -16], lean: 22, inc: 10, m: [8, -20], ang: 22, efectos: (g) => { polvo(g, q(-6, 0), -1, 3); polvo(g, q(8, 0), 1, 3); } });
/* Doble salto: el muñón da un latigazo hacia abajo y lo empuja */
const DOBLE = Pd("Doble salto", "El muñón da un latigazo contra el aire, hacia abajo, y le empuja hacia arriba.", CUMBRE, {
  cara: { ojos: "abiertos" }, munon: { largo: 16, hacia: [6, 6], ondula: 2 }, m: [7, -44], ang: -40,
});
const ESQUIVA_AIRE = Pd("Esquiva en el aire", "Se encoge detrás de Desgarro, de plano, como detrás de un escudo.", CUMBRE, { m: [6, -40], ang: -86, cara: { ojos: "abiertos" } });
const INDEFENSO_A = DD("Indefenso", "Cae sin control, la espada colgando del brazo y el muñón suelto.", {
  C: [0, -30], lean: -14, inc: -6, m: [-8, -36], ang: 120, pD: [[-6, -3], [-2, -1]], pL: [[3, -5], [7, -4]], munon: { largo: 6, hacia: [18, -56], ondula: 3 }, capa: [2, -5],
});
const INDEFENSO_B = Pd("Indefenso B", "Y al revés: echado hacia delante, las piernas atrás.", INDEFENSO_A, { lean: 16, inc: 10, m: [9, -36], ang: 70, pD: [[-9, -6], [-6, -4]], pL: [[-3, -7], [1, -6]], capa: [-2, -5] });
const SALTO_PARED = Pd("Salto en la pared", "Pega las botas en la pared y se impulsa, la capa abierta.", CUMBRE, { pD: [[-13, -14], [-15, -10]], pL: [[-10, -18], [-13, -14]], capa: [6, 0] });

/* ---------- Bordes: cuelga del muñón ---------- */

const COLGADO_A = DD("Colgado", "Cuelga del borde agarrado con el muñón, que se enrosca en la piedra; la espada cuelga del otro brazo.", {
  C: [-2, -6], lean: 0, inc: -8, cara: { ojos: "abiertos" }, m: [-6, -14], ang: 98,
  pD: [[-3, 19], [-1, 20]], pL: [[2, 18], [4, 19]], munon: { largo: 14, hacia: [7, -42], ondula: 0.5 }, capa: [0, 3],
});
const COLGADO_B = Pd("Colgado B", "Se balancea un poco: las piernas se van hacia atrás.", COLGADO_A, { pD: [[-6, 19], [-4, 20]], pL: [[-1, 18], [1, 19]], m: [-7, -14], ang: 104 });
const TREPA = Pd("Trepa", "El muñón tira de él y sube una rodilla al borde.", AGACHADO, { C: [-3, -14], lean: 26, munon: { largo: 8, hacia: [14, -26], ondula: 1 }, m: [-2, -18], ang: 120 });
const RODILLA = DD("Rodilla", "Con una rodilla en el suelo, se apoya en Desgarro clavada para levantarse.", {
  C: [-1, -15], lean: 12, inc: 8, m: [8, -24], ang: 78, pD: [[-11, 0], [-13, 0]], pL: [[8, 0], [12, 0]],
});
const INCORPORA = Pd("Se incorpora", "Se pone de pie despacio, tirando de la espada.", GUARDIA, { C: [0, -26], lean: 10, m: [5, -30], ang: 55 });

/* ---------- Defensa ---------- */

const CUBRE = DD("Se cubre", "Pone a Desgarro delante de plano, como un muro, y se encoge detrás con el muñón recogido.", {
  C: [0, -27], lean: 4, inc: 6, cara: { ojos: "abiertos" }, m: [8, -38], ang: -88, pD: [[-7, 0], [-2, 0]], pL: [[8, 0], [13, 0]], munon: { largo: 1, hacia: [10, -40], ondula: 0 },
});
const CUBRE_GOLPE = Pd("Encaja en la guardia", "El golpe le hace retroceder detrás de la espada.", CUBRE, { C: [-2, -27], lean: -4, m: [6, -38], ang: -82 });
const ROTA_A = DD("Guardia rota", "Aturdido, se apoya en Desgarro con la punta en el suelo, doblado sobre ella.", {
  C: [-1, -28], lean: 22, inc: 20, cara: { ojos: "entornados" }, m: [7, -40], ang: 78, pD: [[-6, 0], [-1, 0]], pL: [[7, 0], [12, 0]], munon: { largo: 3, hacia: [10, -20], ondula: 2 },
});
const ROTA_B = Pd("Guardia rota B", "La cabeza le cae a un lado y vuelve.", ROTA_A, { lean: 16, inc: 14, cabD: [-1, 0] });
const AGAZAPA = Pd("Esquiva en el sitio", "Se agacha detrás de la hoja de plano.", AGACHADO, { m: [7, -30], ang: -84 });
const RUEDA = DD("Rueda", "Hecho un ovillo, rueda pesadamente con la capa envolviéndole.", {
  C: [0, -18], lean: 40, inc: 20, m: [6, -22], ang: 5, pD: [[-1, -6], [3, -5]], pL: [[5, -8], [9, -7]],
});

/* ---------- Reacciones ---------- */

const GOLPEADO = DD("Golpeado", "El golpe le echa la cabeza atrás y la espada se le va hacia atrás; el muñón se agita.", {
  C: [-2, -28], lean: -18, inc: -14, cara: { ojos: "abiertos" }, m: [-9, -36], ang: 140, pD: [[-8, 0], [-3, 0]], pL: [[7, 0], [12, 0]], munon: { largo: 7, hacia: [18, -58], ondula: 3 }, capa: [4, -1],
});
const GOLPEADO_LEVE = Pd("Golpeado (flojo)", "Encaja sin moverse casi: un respingo de los hombros.", GUARDIA, { lean: -2, inc: -4, cara: { ojos: "abiertos" } });
const GOLPEADO_ESPALDA = Pd("Golpeado por la espalda", "Le dan por detrás: se dobla hacia delante y la espada se le adelanta.", GUARDIA, { lean: 22, inc: 16, m: [8, -30], ang: 50, cara: { ojos: "abiertos" }, capa: [-3, 0] });
const DESPEDIDO_A = DD("Despedido", "Sale despedido arqueado, la espada atrás y las piernas por delante.", {
  C: [0, -30], lean: -28, inc: -16, cara: { ojos: "abiertos" }, m: [-10, -38], ang: 150, pD: [[6, -12], [10, -11]], pL: [[12, -16], [16, -15]], munon: { largo: 6, hacia: [10, -64], ondula: 4 }, capa: [6, -2], pelo: [4, -2],
});
const DESPEDIDO_B = Pd("Despedido B", "Da vueltas: las piernas arriba.", DESPEDIDO_A, { lean: -44, pD: [[12, -26], [16, -28]], pL: [[16, -30], [20, -33]] });
const DESPEDIDO_ESPALDA = Pd("Despedido por la espalda", "Sale despedido de cara, doblado, con las piernas atrás.", DESPEDIDO_A, { lean: 30, inc: 16, m: [10, -34], ang: 30, pD: [[-12, -8], [-14, -4]], pL: [[-7, -10], [-9, -6]], capa: [-6, -2] });
/* Tumbado: se dibuja de pie y el sprite entero gira a un lado (giro de un cuarto: los píxeles no se deforman). La pose va
   desplazada para que, girada, quede en el suelo */
const TUMBADO_DE_PIE = DD("Tumbado", "Tirado de espaldas, la espada al lado y el muñón quieto.", {
  C: [-27, -29], lean: 0, inc: 0, cara: { ojos: "entornados" }, m: [-23, -36], ang: 88, pD: [[-30, 0], [-25, 0]], pL: [[-24, 0], [-19, 0]], munon: { largo: 3, hacia: [-7, -38], ondula: 0 },
});
const SENTADO = DD("Sentado", "Sentado en el suelo, se apoya en la espada para levantarse.", {
  C: [-3, -7], lean: 8, inc: 10, m: [8, -20], ang: 80, pD: [[6, -1], [10, 0]], pL: [[10, -1], [14, 0]],
});
const TRASTABILLA = Pd("Trastabilla", "Rebota y trastabilla hacia atrás, la espada abriéndose para no caer.", DERRAPE, { cara: { ojos: "abiertos" }, m: [8, -40], ang: 10, efectos: undefined });
const AGARRADO_A = DD("Agarrado", "Le sujetan: el muñón empuja al que le agarra y la espada tira hacia atrás.", {
  C: [-1, -28], lean: 2, inc: -4, cara: { ojos: "abiertos" }, m: [-7, -34], ang: 140, pD: [[-6, 0], [-1, 0]], pL: [[7, 0], [12, 0]], munon: { largo: 8, hacia: [22, -46], ondula: 2 },
});
const AGARRADO_B = Pd("Agarrado: tira", "Tira hacia atrás para soltarse, echando el peso atrás; el muñón se retuerce.", AGARRADO_A, { C: [-3, -28], lean: -8, munon: { largo: 6, hacia: [18, -40], ondula: 5 } });
const ATRAPADO_A = Pd("Atrapado", "El pie atrapado: clava la espada y tira de la pierna.", AGACHADO, { C: [-2, -21], lean: 10, m: [8, -26], ang: 80, cara: { ojos: "abiertos" } });
const ATRAPADO_B = Pd("Atrapado: tirón", "Otro tirón, echado atrás.", ATRAPADO_A, { C: [-4, -22], lean: -4 });
const PARADO = Pd("Parado", "Paralizado tras la parada del rival: rígido, con la espada a medio camino.", GUARDIA, { lean: 0, cara: { ojos: "abiertos" }, m: [6, -42], ang: -20 });

/* ---------- Golpes de suelo ---------- */

// Ligero: tajo corto con la muñeca, sin mover casi los pies
const L_ARMA = Pd("Ligero: arma", "Recoge la espada junto al hombro, la punta atrás.", GUARDIA, { lean: 2, m: [-2, -46], ang: -150, brazoDetras: true, cara: { ojos: "abiertos" } });
const L_CORTE = Pd("Ligero: tajo", "Un tajo corto por delante a la altura del pecho, girando la muñeca.", GUARDIA, {
  lean: 12, m: [9, -42], ang: 8, cara: { ojos: "abiertos" }, espada: { ojo: 1 }, efectos: estela([-3, -48], 50, -60, 8),
});
const L_RECOGE = Pd("Ligero: recoge", "La hoja sigue un poco hacia abajo y vuelve.", GUARDIA, { lean: 10, m: [6, -36], ang: 40 });
// Medio: Ataque múltiple, dos tajos seguidos: de arriba abajo y de vuelta, en ocho
const M_ARMA = Pd("Medio: arma", "Alza la espada por encima del hombro, de lado, con el peso atrás.", GUARDIA, { lean: -2, m: [0, -54], ang: -120, brazoDetras: true, cara: { ojos: "abiertos" } });
const M_TAJO1 = Pd("Medio: primer tajo", "El primer tajo, de arriba abajo por delante.", GUARDIA, {
  C: [1, -28], lean: 12, m: [9, -38], ang: 40, cara: { ojos: "abiertos" }, espada: { ojo: 1 }, efectos: estela([-4, -48], 52, -80, 40),
});
const M_VUELTA = Pd("Medio: vuelta", "Sin parar, la hoja da la vuelta por abajo y vuelve a subir.", GUARDIA, { C: [1, -28], lean: 10, m: [6, -30], ang: 120 });
const M_TAJO2 = Pd("Medio: segundo tajo", "El segundo, de abajo arriba y hacia delante, con todo el cuerpo.", GUARDIA, {
  C: [2, -28], lean: 14, m: [10, -46], ang: -30, pL: [[10, 0], [15, 0]], cara: { ojos: "abiertos" }, espada: { ojo: 1 }, efectos: estela([-2, -48], 52, 110, -30),
});
const M_SIGUE = Pd("Medio: sigue", "La hoja sigue hacia arriba y él se queda abierto un momento.", GUARDIA, { C: [2, -28], lean: 8, m: [6, -50], ang: -70, pL: [[10, 0], [15, 0]] });
// Fuerte: el tajo de referencia (arte/darian-tajo.ts), con un dibujo de paso por encima de la cabeza
const F_ALTO = DD("Fuerte: por encima", "La hoja pasa por encima de la cabeza, por detrás, camino del tajo.", {
  C: [1, -28], lean: 2, inc: -8, cara: { ojos: "abiertos" }, m: [-2, -62], ang: -95, brazoDetras: true, pD: [[-12, 0], [-7, 0]], pL: [[12, 0], [17, 0]],
  munon: { largo: 6, hacia: [24, -40], ondula: 2 }, espada: { dientes: 3, ojo: 1, late: 0.7 },
});
const F_RECOGE = Pd("Fuerte: recoge", "Saca la hoja del suelo tirando con todo el cuerpo.", GUARDIA, { C: [1, -27], lean: 16, m: [8, -30], ang: 70, pL: [[11, 0], [16, 0]] });
// Abajo
const LA_ARMA = Pd("Ligero abajo: arma", "Agachado, recoge la espada a la cadera.", AGACHADO, { m: [-2, -24], ang: 175 });
const LA_PUNTA = Pd("Ligero abajo: punta", "Mete la punta a ras de suelo, estirando el brazo.", AGACHADO, { lean: 22, m: [10, -20], ang: 6, espada: { ojo: 1 }, efectos: (g, m) => rayas(g, [[[m.punta[0] - 10, m.punta[1] - 2], [m.punta[0] - 2, m.punta[1] - 2]]]) });
const MA_ARMA = Pd("Medio abajo: arma", "Agachado, lleva la espada muy atrás, a ras de suelo.", AGACHADO, { lean: 8, m: [-8, -18], ang: 178 });
const MA_BARRE = Pd("Medio abajo: barre", "Barre el suelo por delante con la hoja de plano.", AGACHADO, { lean: 24, m: [10, -16], ang: 2, espada: { ojo: 1 }, efectos: barrido(-1) });
const MA_SIGUE = Pd("Medio abajo: sigue", "La hoja sigue hacia delante y se para.", AGACHADO, { lean: 20, m: [8, -18], ang: -15 });
const FA_ARMA = Pd("Fuerte abajo: arma", "Se hunde y lleva la espada al lado, lista para dar la vuelta.", AGACHADO, { C: [-1, -17], lean: 6, m: [-6, -20], ang: 170 });
const FA_CARGA = Pd("Fuerte abajo: carga", "Aprieta, con la hoja muy atrás y el muñón agarrado al suelo.", FA_ARMA, { lean: 2, m: [-9, -20], ang: 172, munon: { largo: 10, hacia: [18, 0], ondula: 1 }, espada: { ojo: 1, late: 0.8 } });
const FA_DELANTE = Pd("Fuerte abajo: delante", "El molinete: la hoja barre a ras de suelo por delante.", AGACHADO, { lean: 20, m: [10, -18], ang: 0, espada: { ojo: 1 }, efectos: barrido(-1) });
const FA_DETRAS = Pd("Fuerte abajo: detrás", "Sigue la vuelta por detrás de él, por encima de su pie.", AGACHADO, { lean: -6, m: [-8, -20], ang: 178, brazoDetras: true, espada: { ojo: 1 }, efectos: barrido(1) });
const FA_SIGUE = Pd("Fuerte abajo: sigue", "Termina la vuelta, doblado, con la espada a un lado.", AGACHADO, { lean: 10, m: [-4, -22], ang: 160 });
// Arriba
const LU_ARMA = Pd("Ligero arriba: arma", "Baja la espada a la cadera, la punta arriba.", GUARDIA, { m: [3, -36], ang: -60 });
const LU_PUNTA = Pd("Ligero arriba: punta", "Clava la punta hacia arriba, por encima de la cabeza.", GUARDIA, { lean: 0, inc: -10, cara: { ojos: "abiertos" }, m: [6, -54], ang: -88, espada: { ojo: 1 } });
const MU_ARMA = Pd("Medio arriba: arma", "Lleva la espada por delante, baja.", GUARDIA, { lean: 12, m: [8, -32], ang: 30 });
const MU_DELANTE = Pd("Medio arriba: delante", "El arco empieza por delante, subiendo.", GUARDIA, { lean: 6, m: [9, -44], ang: -40, cara: { ojos: "abiertos" }, espada: { ojo: 1 }, efectos: estela([-3, -48], 50, 30, -40) });
const MU_ARRIBA = Pd("Medio arriba: encima", "La hoja pasa por encima de su cabeza.", GUARDIA, { lean: -2, inc: -10, m: [0, -62], ang: -92, brazoDetras: true, cara: { ojos: "abiertos" }, espada: { ojo: 1 }, efectos: estela([-3, -48], 52, -40, -92) });
const MU_DETRAS = Pd("Medio arriba: detrás", "Y termina por detrás, con el peso atrás.", GUARDIA, { lean: -10, m: [-8, -56], ang: -150, brazoDetras: true, efectos: estela([-3, -48], 50, -92, -150) });
const AA_ARMA = Pd("Antiaéreo: arma", "Se agacha con la hoja abajo por delante.", AGACHADO, { lean: 14, m: [9, -20], ang: 40 });
const AA_CARGA = Pd("Antiaéreo: carga", "Aprieta, con la espada abajo y el ojo abierto mirando arriba.", AA_ARMA, { lean: 18, m: [8, -18], ang: 60, espada: { ojo: 1, late: 0.8 } });
const AA_SUBE = DD("Antiaéreo: sube", "Se estira de golpe y la hoja sube por delante.", {
  C: [1, -30], lean: 4, inc: -6, cara: { ojos: "abiertos" }, m: [10, -48], ang: -55, pD: [[-6, 0], [-1, 0]], pL: [[7, 0], [12, 0]], espada: { ojo: 1 }, efectos: estela([-3, -50], 50, 50, -55),
});
const AA_ALTO = Pd("Antiaéreo: arriba", "La hoja llega a lo alto, recta, y él queda estirado de puntillas.", AA_SUBE, { m: [4, -64], ang: -90, brazoDetras: true, efectos: estela([-3, -50], 52, -55, -92) });
const AA_SIGUE = Pd("Antiaéreo: sigue", "Baja la espada despacio, pesada.", GUARDIA, { lean: 2, m: [6, -46], ang: -40 });
// Corriendo: la embestida con el hombro de la hombrera
const CA_EMBISTE = DD("Embestida", "Embiste con el hombro de la hombrera por delante, agachado, con Desgarro atrás.", {
  C: [4, -26], lean: 24, inc: 14, cara: { ojos: "abiertos" }, m: [-4, -30], ang: 170, pD: [[-10, 0], [-5, 0]], pL: [[12, 0], [17, 0]], capa: [-5, -1],
  efectos: (g) => rayas(g, [[q(-20, -40), q(-10, -40)], [q(-22, -30), q(-12, -30)]]),
});
const CA_FRENA = Pd("Embestida: frena", "Frena del choque, echado atrás.", DERRAPE, { efectos: undefined });

/* ---------- Aéreos ---------- */

const AN_ARMA = Pd("Aéreo neutro: arma", "En el aire, recoge la espada al lado.", CUMBRE, { m: [-6, -36], ang: 170 });
const AN_A = Pd("Aéreo neutro: delante", "Desgarro da la vuelta a su alrededor: primero por delante.", CUMBRE, { m: [9, -36], ang: 0, espada: { ojo: 1 }, efectos: estela([-3, -48], 50, 110, 0) });
const AN_B = Pd("Aéreo neutro: debajo", "Luego por debajo de él.", CUMBRE, { m: [4, -30], ang: 90, espada: { ojo: 1 }, efectos: estela([-3, -48], 50, 30, 90) });
const AN_C = Pd("Aéreo neutro: detrás", "Y por detrás, cerrando la vuelta.", CUMBRE, { m: [-8, -34], ang: 175, brazoDetras: true, espada: { ojo: 1 }, efectos: estela([-3, -48], 50, 110, 175) });
const AD_ARMA = Pd("Aéreo adelante: arma", "Alza la espada por encima de la cabeza.", CUMBRE, { m: [-2, -60], ang: -110, brazoDetras: true, cara: { ojos: "abiertos" } });
const AD_TAJO = Pd("Aéreo adelante: tajo", "Un tajo de arriba abajo por delante, con todo el peso.", CUMBRE, { lean: 14, m: [10, -38], ang: 45, cara: { ojos: "abiertos" }, espada: { ojo: 1 }, efectos: estela([-3, -48], 52, -100, 45) });
const AD_SIGUE = Pd("Aéreo adelante: sigue", "La hoja sigue hacia abajo y le arrastra.", CUMBRE, { lean: 12, m: [7, -32], ang: 80 });
const AT_MIRA = Pd("Aéreo atrás: mira", "Mira hacia atrás por encima del hombro; el muñón se recoge.", CUMBRE, { inc: -6, munon: { largo: 2, hacia: [0, -40], ondula: 1 } });
const AT_LATIGO = Pd("Aéreo atrás: latigazo", "El muñón da un latigazo hacia atrás, largo, por detrás de la espalda.", CUMBRE, {
  lean: 10, cara: { ojos: "abiertos" }, munon: { largo: 36, hacia: [-34, -40], ondula: 2 }, m: [8, -40], ang: -10,
});
const AU_ARMA = Pd("Aéreo arriba: arma", "Baja la espada al costado.", CUMBRE, { m: [5, -32], ang: 60 });
const AU_HOJA = Pd("Aéreo arriba: hoja", "Lanza la hoja hacia arriba en arco, por encima de la cabeza.", CUMBRE, { lean: -4, inc: -10, m: [3, -60], ang: -90, brazoDetras: true, cara: { ojos: "abiertos" }, espada: { ojo: 1 }, efectos: estela([-3, -48], 50, -10, -92) });
const AB_ARMA = Pd("Aéreo abajo: arma", "Alza la espada con la punta hacia abajo, por encima.", CUMBRE, { m: [4, -52], ang: 88, inc: 8 });
const AB_CLAVA = Pd("Aéreo abajo: la clava", "Clava a Desgarro hacia abajo con todo el peso, las piernas abiertas.", CUMBRE, {
  lean: 10, inc: 14, cara: { ojos: "abiertos" }, m: [3, -28], ang: 90, pD: [[-6, -10], [-3, -8]], pL: [[9, -12], [13, -11]], espada: { ojo: 1 },
  efectos: (g, m) => rayas(g, [[[m.punta[0] - 4, m.punta[1] - 14], [m.punta[0] - 4, m.punta[1] - 4]], [[m.punta[0] + 4, m.punta[1] - 14], [m.punta[0] + 4, m.punta[1] - 4]]]),
});

/* ---------- Especiales ---------- */

// Diente arrojadizo: el muñón arranca un diente de la hoja y lo lanza
function pintaDiente(g: CanvasRenderingContext2D, p: V): void {
  disco(g, p[0], p[1], 1.8, DAR.huesoO);
  linea(g, p[0] - 1, p[1] + 1, p[0] + 2, p[1] - 2, DAR.diente, 2);
}
const DI_ARRANCA = Pd("Diente: arranca", "Acerca la hoja al muñón, que agarra un diente del filo.", GUARDIA, {
  lean: 4, inc: 10, cara: { ojos: "abiertos" }, m: [6, -40], ang: -10, munon: { largo: 6, hacia: [18, -44], ondula: 0 }, espada: { ojo: 1, late: 0.8 },
});
const DI_TIRA = Pd("Diente: tira", "Tira del diente: la espada se encoge de dolor y suelta sangre.", DI_ARRANCA, {
  lean: 0, m: [2, -40], ang: -20, munon: { largo: 8, hacia: [20, -54], ondula: 0 }, espada: { ojo: 0.2, late: 1 },
  efectos: (g, m) => { if (m.munon) pintaDiente(g, m.munon); },
});
const DI_LANZA = Pd("Diente: lanza", "Lo lanza como un cuchillo con un latigazo del muñón hacia delante.", GUARDIA, {
  lean: 14, cara: { ojos: "abiertos" }, m: [-2, -40], ang: -150, munon: { largo: 18, hacia: [34, -48], ondula: 0.5 },
  efectos: (g, m) => { if (m.munon) rayas(g, [[[m.munon[0] - 10, m.munon[1] + 1], [m.munon[0] - 2, m.munon[1] + 1]]]); },
});
// Golpe Cauterizante: la hoja al rojo
const ROJO: OpcionesDesgarro = { rojo: 1, ojo: 1, late: 1 };
const CAU_ARMA = Pd("Cauterizante: se enciende", "Alza a Desgarro, que se pone al rojo de la empuñadura a la punta.", GUARDIA, {
  lean: -4, inc: -6, cara: { ojos: "abiertos" }, m: [-2, -56], ang: -115, brazoDetras: true, espada: ROJO, efectos: brasas(4),
});
const CAU_TAJO = Pd("Cauterizante: tajo", "Un tajo de fuego de arriba abajo, con todo el cuerpo.", GUARDIA, {
  C: [2, -27], lean: 18, m: [11, -36], ang: 42, pD: [[-10, 0], [-5, 0]], pL: [[12, 0], [17, 0]], cara: { ojos: "abiertos" }, espada: ROJO,
  efectos: juntos(estela([-2, -46], 54, -110, 42), brasas(5)),
});
const CAU_SIGUE = Pd("Cauterizante: sigue", "La hoja humea en el suelo; él se queda doblado.", CAU_TAJO, { lean: 22, m: [8, -28], ang: 75, espada: { rojo: 1, ojo: 0.5, late: 0.5 }, efectos: brasas(3) });
// Zarpazo de carne: la recuperación
const ZAR_AGACHA = Pd("Zarpazo: se encoge", "Se encoge un instante, el muñón recogido.", CUMBRE, { munon: { largo: 1, hacia: [10, -60], ondula: 0 } });
const ZAR_ESTIRA = Pd("Zarpazo: se estira", "El muñón se estira hacia arriba, largo, buscando un borde.", CUMBRE, {
  lean: -4, inc: -12, cara: { ojos: "abiertos" }, munon: { largo: 34, hacia: [20, -110], ondula: 1.5 }, m: [-4, -36], ang: 140,
});
const ZAR_TIRA = Pd("Zarpazo: tira", "Tira de sí mismo hacia arriba con el muñón tenso.", ZAR_ESTIRA, { lean: 6, munon: { largo: 20, hacia: [14, -96], ondula: 0.3 }, pD: [[-3, -6], [1, -5]], pL: [[4, -8], [8, -7]] });
// «Sujétalo, yo lo abro»: la guardia del contraataque
const SUJ_GUARDIA = DD("Sujétalo: espera", "Se planta con la espada atrás y el muñón abierto delante, esperando a que le ataquen.", {
  C: [-1, -27], lean: 4, inc: 4, cara: { ojos: "abiertos" }, m: [-6, -40], ang: -140, pD: [[-9, 0], [-4, 0]], pL: [[8, 0], [13, 0]],
  munon: { largo: 9, hacia: [26, -44], ondula: 0.8 }, espada: { ojo: 1, late: 0.5 },
});
const SUJ_VENDIDO = Pd("Sujétalo: vendido", "Nadie ha picado: baja los brazos, resoplando.", GUARDIA, { lean: 14, inc: 14, m: [4, -30], ang: 70, munon: { largo: 2, hacia: [12, -24], ondula: 0 } });
const ABRE_SUJETA = Pd("Sujétalo: lo sujeta", "El muñón se enrosca al que le ha atacado y lo sujeta.", SUJ_GUARDIA, { munon: { largo: 16, hacia: [32, -40], ondula: 0.2 }, espada: { ojo: 1, late: 1 } });
const ABRE_TAJO = Pd("Sujétalo: lo abre", "Y Desgarro lo abre de arriba abajo.", GUARDIA, {
  C: [2, -27], lean: 18, m: [11, -38], ang: 40, pD: [[-10, 0], [-5, 0]], pL: [[12, 0], [17, 0]], cara: { ojos: "abiertos" },
  munon: { largo: 14, hacia: [30, -36], ondula: 0.2 }, espada: { ojo: 1, late: 1 }, efectos: estela([-2, -46], 54, -120, 40),
});
const ABRE_SIGUE = Pd("Sujétalo: suelta", "Lo suelta; la hoja sigue hasta el suelo.", ABRE_TAJO, { lean: 20, m: [8, -28], ang: 78, munon: { largo: 3, hacia: [20, -30], ondula: 1 }, efectos: undefined });
// En equipos: el tajo a quien golpea un compañero
const REAC_ARMA = Pd("Sujétalo (equipo): arma", "Gira la cabeza hacia el que tiene pegado y alza la espada.", GUARDIA, { lean: 0, cara: { ojos: "abiertos" }, m: [-2, -54], ang: -120, brazoDetras: true });
const REAC_TAJO = Pd("Sujétalo (equipo): tajo", "Le da un tajo mientras su compañero lo tiene ocupado.", ABRE_TAJO, { munon: { largo: 3, hacia: [20, -44], ondula: 1 } });

/* ---------- Agarres: con el muñón ---------- */

const AGA_ESTIRA = Pd("Agarre: lanza el muñón", "Lanza el muñón hacia delante como un látigo.", GUARDIA, { lean: 12, cara: { ojos: "abiertos" }, m: [-4, -38], ang: 160, munon: { largo: 14, hacia: [34, -42], ondula: 1 } });
const AGA_ALCANZA = Pd("Agarre: alcanza", "El muñón llega lejos, abierto en tentáculos, para enroscarse.", AGA_ESTIRA, { lean: 14, munon: { largo: 30, hacia: [42, -38], ondula: 0.5 } });
const SUJETA = Pd("Sujeta", "Lo tiene enroscado con el muñón, a un brazo de distancia, con la espada lista.", GUARDIA, {
  lean: 4, cara: { ojos: "abiertos" }, m: [-4, -44], ang: -140, munon: { largo: 14, hacia: [28, -38], ondula: 0.4 }, espada: { ojo: 1, late: 0.6 },
});
const AG_GOLPE = Pd("Agarrado: tajo corto", "Le da un tajo corto sin soltarle.", SUJETA, { lean: 10, m: [8, -40], ang: 20, espada: { ojo: 1, late: 1 }, efectos: estela([-3, -48], 50, -120, 20) });
const LAN_AD_ARMA = Pd("Lanzar adelante: arma", "Alza la espada sin soltarle.", SUJETA, { m: [-2, -56], ang: -115, brazoDetras: true });
const LAN_AD = Pd("Lanzar adelante", "Le suelta de un tajo hacia delante.", ABRE_TAJO, { munon: { largo: 4, hacia: [22, -40], ondula: 1 } });
const LAN_AT_GIRA = Pd("Lanzar atrás: gira", "Lo pasa por encima de él con el muñón, girando el cuerpo.", SUJETA, { lean: -10, inc: -10, munon: { largo: 16, hacia: [-4, -70], ondula: 0.4 } });
const LAN_AT = Pd("Lanzar atrás", "Lo suelta hacia atrás y le da con la espada al pasar.", GUARDIA, {
  lean: -12, cara: { ojos: "abiertos" }, m: [-10, -44], ang: -170, brazoDetras: true, munon: { largo: 10, hacia: [-20, -60], ondula: 1 }, efectos: estela([-3, -48], 50, -60, -170),
});
const LAN_AR_ALZA = Pd("Lanzar arriba: alza", "Lo levanta con el muñón por encima de la cabeza.", SUJETA, { lean: 0, inc: -10, munon: { largo: 18, hacia: [14, -80], ondula: 0.3 } });
const LAN_AR = Pd("Lanzar arriba", "Lo lanza hacia arriba y le corta con la hoja hacia arriba.", LU_PUNTA, { munon: { largo: 10, hacia: [10, -80], ondula: 1 }, efectos: estela([-3, -48], 50, 0, -90) });
const LAN_AB_ALZA = Pd("Lanzar abajo: alza", "Lo levanta con el muñón y alza la espada.", SUJETA, { munon: { largo: 16, hacia: [24, -60], ondula: 0.3 }, m: [-2, -56], ang: -115, brazoDetras: true });
const LAN_AB = Pd("Lanzar abajo", "Lo estampa contra el suelo con el muñón y le clava la espada.", AGACHADO, {
  lean: 24, cara: { ojos: "abiertos" }, munon: { largo: 16, hacia: [24, -6], ondula: 0.3 }, m: [10, -26], ang: 80, espada: { ojo: 1, late: 1 },
  efectos: (g) => polvo(g, q(20, 0), 1, 4),
});

/* ---------- Burla, definitiva y partida ---------- */

// Burla: afila a Desgarro arrancándole un diente con el muñón y lo tira al suelo (sin efecto)
const BURLA_A = Pd("Burla: mira el filo", "Levanta la hoja de lado y mira los dientes del filo.", MIRA_DESGARRO, { m: [6, -42], ang: -15, munon: { largo: 6, hacia: [20, -46], ondula: 1 } });
const BURLA_TIRA = Pd("Burla: tira", "El muñón agarra un diente y tira; la espada se retuerce.", BURLA_A, { lean: -2, munon: { largo: 8, hacia: [22, -52], ondula: 0 }, espada: { ojo: 0.2, late: 1 } });
const BURLA_ARRANCA = Pd("Burla: lo arranca", "Lo arranca de un tirón.", BURLA_TIRA, { munon: { largo: 10, hacia: [24, -62], ondula: 0 }, efectos: (g, m) => { if (m.munon) pintaDiente(g, m.munon); } });
const BURLA_SUELTA = Pd("Burla: lo tira", "Lo deja caer al suelo sin mirarlo y vuelve a su guardia.", GUARDIA, { inc: 6, munon: { largo: 6, hacia: [22, -30], ondula: 1 }, efectos: (g) => pintaDiente(g, q(22, -2)) });
// Abrir el núcleo
const NUC_ALZA = Pd("Abrir el núcleo: alza", "Alza a Desgarro por encima de la cabeza; la hoja palpita como un corazón.", GUARDIA, {
  lean: 0, inc: -6, cara: { ojos: "brillo" }, m: [-10, -64], ang: -84, espada: { ojo: 1, late: 1 }, munon: { largo: 6, hacia: [18, -60], ondula: 3 },
});
const NUC_CLAVA = Pd("Abrir el núcleo: clava", "La clava en el suelo y de la tierra salen los tentáculos de carne.", AGACHADO, {
  lean: 18, cara: { ojos: "brillo" }, m: [15, -28], ang: 84, espada: { ojo: 1, late: 1 }, munon: { largo: 10, hacia: [10, 0], ondula: 2 },
  efectos: (g) => { polvo(g, q(4, 0), -1, 4); polvo(g, q(16, 0), 1, 4); },
});
const NUC_FAUCES = Pd("Abrir el núcleo: fauces", "Arranca la espada del suelo y la alza: la hoja se abre como unas fauces.", CAU_ARMA, {
  cara: { ojos: "brillo" }, m: [-10, -64], ang: -76, brazoDetras: false, espada: { ojo: 1, late: 1, dientes: 4 }, efectos: undefined,
});
const NUC_TAJO = Pd("Abrir el núcleo: tajo", "Descarga el tajo enorme sobre los que tiene sujetos.", CAU_TAJO, { espada: { ojo: 1, late: 1, dientes: 4 }, efectos: estela([-2, -46], 56, -120, 42) });
const NUC_SIGUE = Pd("Abrir el núcleo: después", "Doblado sobre la espada, resopla.", ROTA_A, { cara: { ojos: "entornados" } });
// Entrada, victoria y derrota
const ENTRA_ARRASTRA = Pd("Entrada: arrastra", "Entra andando despacio, arrastrando a Desgarro, que raya el suelo.", GUARDIA, { lean: 10, m: [-4, -32], ang: 160, efectos: (g, m) => polvo(g, [m.punta[0], q(0, 0)[1]], -1, 3) });
const ENTRA_PLANTA = Pd("Entrada: se planta", "Se planta y la clava delante de él; el ojo de la hoja se abre.", GUARDIA, { lean: 4, inc: 0, cara: { ojos: "abiertos" }, m: [13, -36], ang: 84, espada: { ojo: 1, late: 0.6 } });
const VICTORIA = Pd("Victoria", "Alza a Desgarro, que abre el ojo y mira a todas partes; él no sonríe.", GUARDIA, {
  lean: 0, inc: -6, cara: { ojos: "abiertos" }, m: [-10, -64], ang: -82, espada: { ojo: 1, late: 0.8 }, munon: { largo: 5, hacia: [20, -56], ondula: 2 },
});
const DERROTA = Pd("Derrota", "De rodillas, apoyado en la espada clavada, con la cabeza gacha.", RODILLA, { lean: 18, inc: 20, cara: { ojos: "entornados" }, espada: { ojo: 0 } });

/* ---------- Los golpes: claves con los tiempos de los datos sin el ritmo lento (datos/ritmo.ts estira los ligeros y medios) */

const GOLPES: Partial<Record<IdGolpe, Clave[]>> = {
  ligero: [[0, L_ARMA], [6, L_CORTE], [10, L_RECOGE], [15, GUARDIA]],
  medio: [[0, M_ARMA], [9, M_TAJO1], [12, M_VUELTA], [14, M_TAJO2], [20, M_SIGUE], [28, GUARDIA]],
  fuerte: [[0, mezclaD(GUARDIA, PREPARA, 0.5)], [3, PREPARA], [12, CARGA], [16, F_ALTO], [18, IMPACTO], [23, SIGUE], [38, F_RECOGE], [50, GUARDIA]],
  ligero_abajo: [[0, LA_ARMA], [6, LA_PUNTA], [11, AGACHADO]],
  medio_abajo: [[0, MA_ARMA], [10, MA_BARRE], [16, MA_SIGUE], [24, AGACHADO]],
  fuerte_abajo: [[0, FA_ARMA], [12, FA_CARGA], [15, FA_DELANTE], [17, FA_DETRAS], [26, FA_SIGUE], [40, AGACHADO]],
  ligero_arriba: [[0, LU_ARMA], [6, LU_PUNTA], [12, GUARDIA]],
  medio_arriba: [[0, MU_ARMA], [10, MU_DELANTE], [11, MU_ARRIBA], [13, MU_DETRAS], [22, GUARDIA]],
  antiaereo: [[0, AA_ARMA], [11, AA_CARGA], [14, AA_SUBE], [16, AA_ALTO], [26, AA_SIGUE], [40, GUARDIA]],
  carrera: [[0, ARRANCA], [6, CA_EMBISTE], [16, CA_FRENA], [28, GUARDIA]],
  aire_neutro: [[0, AN_ARMA], [8, AN_A], [11, AN_B], [14, AN_C], [20, CUMBRE]],
  aire_adelante: [[0, AD_ARMA], [10, AD_TAJO], [15, AD_SIGUE], [24, CUMBRE]],
  aire_atras: [[0, AT_MIRA], [8, AT_LATIGO], [14, CUMBRE]],
  aire_arriba: [[0, AU_ARMA], [8, AU_HOJA], [14, CUMBRE]],
  aire_abajo: [[0, AB_ARMA], [12, AB_CLAVA], [28, CUMBRE]],
  esp_neutral: [[0, DI_ARRANCA], [9, DI_TIRA], [14, DI_LANZA], [26, GUARDIA]],
  esp_lado: [[0, CAU_ARMA], [16, CAU_TAJO], [21, CAU_SIGUE], [40, GUARDIA]],
  esp_arriba: [[0, ZAR_AGACHA], [6, ZAR_ESTIRA], [16, ZAR_TIRA], [32, CAE]],
  esp_abajo: [[0, mezclaD(GUARDIA, SUJ_GUARDIA, 0.5)], [3, SUJ_GUARDIA], [23, SUJ_VENDIDO], [40, GUARDIA]],
  esp_k_abre: [[0, ABRE_SUJETA], [6, ABRE_TAJO], [14, ABRE_SIGUE], [30, GUARDIA]],
  esp_k_reaccion: [[0, REAC_ARMA], [4, REAC_TAJO], [14, GUARDIA]],
  burla: [[0, BURLA_A], [20, BURLA_TIRA], [36, BURLA_ARRANCA], [48, BURLA_SUELTA], [62, GUARDIA]],
  definitiva: [[0, NUC_ALZA], [16, NUC_CLAVA], [40, NUC_FAUCES], [46, NUC_TAJO], [60, NUC_SIGUE], [78, GUARDIA]],
  agarre: [[0, AGA_ESTIRA], [8, AGA_ALCANZA], [16, GUARDIA]],
  lanzar_adelante: [[0, SUJETA], [8, LAN_AD_ARMA], [12, LAN_AD], [22, GUARDIA]],
  lanzar_atras: [[0, SUJETA], [7, LAN_AT_GIRA], [14, LAN_AT], [24, GUARDIA]],
  lanzar_arriba: [[0, SUJETA], [6, LAN_AR_ALZA], [12, LAN_AR], [22, GUARDIA]],
  lanzar_abajo: [[0, SUJETA], [8, LAN_AB_ALZA], [18, LAN_AB], [28, AGACHADO]],
  agarre_ligero: [[0, SUJETA], [4, AG_GOLPE], [10, SUJETA]],
  agarre_medio: [[0, SUJETA], [7, AG_GOLPE], [12, LAN_AD], [20, GUARDIA]],
  agarre_fuerte: [[0, SUJETA], [10, LAN_AD_ARMA], [17, LAN_AD], [30, GUARDIA]],
  agarre_especial: [[0, SUJETA], [6, LAN_AR_ALZA], [10, LAN_AR], [20, GUARDIA]],
  levantarse: [[0, SENTADO], [6, RODILLA], [9, MA_BARRE], [20, GUARDIA]],
};

/* ---------- La elección del dibujo ---------- */

export interface DibujoD { f: FotogramaD; giro?: number; espejo?: boolean }
const F = (pose: PoseD, efectos: Ef | undefined = pose.efectos, giro?: number, espejo = false): DibujoD => ({ f: { pose, efectos }, giro, espejo });
const previos = new WeakMap<Luchador, { estado: string; anterior: string }>();
export function anotarEstadoD(l: Luchador): void {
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
const poseAire = (vy: number): PoseD => (vy < -2.2 ? SUBE : vy < -0.9 ? mezclaD(SUBE, CUMBRE, 0.5) : vy <= 0.9 ? CUMBRE : vy <= 2.2 ? mezclaD(CUMBRE, CAE, 0.5) : CAE);

/* Lo vivo de Desgarro y de él según el juego: los dientes que tiene, el latido de la hoja (uno cada 50 ticks, doble,
   como un corazón), el parpadeo del ojo y el pelo plateado (Injerto del Dominio y Barrera de Demasiado Terco) */
function vivo(p: PoseD, l: Luchador, reloj: number): PoseD {
  const R = l.recursos;
  const fase = reloj % 50, late = fase < 4 ? 1 - fase / 4 : fase < 8 ? 0.5 * (1 - (fase - 4) / 4) : 0;
  const parpadea = reloj % 190 < 6;
  const e = p.espada ?? {};
  const espada: OpcionesDesgarro = {
    ...e,
    dientes: e.dientes === 4 ? 4 : R.dientes ?? 0,
    late: Math.max(e.late ?? 0, late),
    ojo: parpadea && !e.rojo ? 0 : e.ojo ?? 0.5,
  };
  return { ...p, espada, plata: p.plata || (R.cura ?? 0) > 0 || (R.barrera ?? 0) > 0 };
}

export function dibujoDarian(l: Luchador, golpe: Golpe | null, fase: (ciclo: number) => number, reloj: number): DibujoD | null {
  const d = dibujoBase(l, golpe, fase);
  if (!d) return null;
  return { ...d, f: { ...d.f, pose: vivo(d.f.pose, l, reloj) } };
}
function dibujoBase(l: Luchador, golpe: Golpe | null, fase: (ciclo: number) => number): DibujoD | null {
  const vy = l.vy / 100;
  if (l.estado === "ataque" && l.golpe) {
    const t = l.golpeT, id = l.golpe;
    // los aéreos de Ligero y Fuerte usan las claves del de Medio a su propio ritmo
    let claves = GOLPES[id], tt = tiempoDibujo(id, t);
    const mm = /^aire_(\w+?)_(l|f)$/.exec(id);
    if (!claves && mm) {
      const base = `aire_${mm[1]}` as IdGolpe;
      claves = GOLPES[base];
      const ini = golpe?.cajas[0]?.ini, iniBase = ({ neutro: 8, adelante: 10, atras: 8, arriba: 8, abajo: 12 } as Record<string, number>)[mm[1]];
      if (ini && iniBase) tt = (tt * iniBase) / ini;
    }
    if (!claves) return F(GUARDIA);
    let pose = enSecuencia(claves, tt);
    // la carga (Fuerte): se hunde en escalones y la hoja palpita
    if (golpe?.carga && t === golpe.carga.t && l.carga > 0) {
      pose = tronco(pose, 0, (l.carga >> 3) & 1);
      pose = { ...pose, espada: { ...pose.espada, late: ((l.carga >> 2) & 1) ? 1 : 0.4, ojo: 1 } };
    }
    return F(pose);
  }
  switch (l.estado) {
    case "quieto": {
      if (l.t < 4 && (anterior(l) === "agachado" || anterior(l) === "aterrizaje")) return F(mezclaD(AGACHADO, GUARDIA, 0.6));
      if (anterior(l) === "correr" && l.t < 16) {
        if (l.t < 3) return F(mezclaD(correr(0.5), DERRAPE, 0.5));
        if (l.t < 9) return F(DERRAPE);
        return F(mezclaD(DERRAPE, ASIENTA, (l.t - 9) / 7));
      }
      if (l.t < 6 && anterior(l) === "girar") return F(ASIENTA);
      return F(reposo(l.t));
    }
    case "caminar": return F(andar(fase(CICLO_ANDAR)));
    case "correr": return F(l.t < 7 ? mezclaD(ARRANCA, correr(fase(CICLO_CORRER)), l.t / 7) : correr(fase(CICLO_CORRER)));
    case "girar": return F(l.t < 3 ? DERRAPE : l.t < 6 ? PIVOTE : mezclaD(PIVOTE, ARRANCA, 0.5), undefined, 0, l.t >= 5);
    case "agachado": return F(l.t < 3 && ["quieto", "caminar", "correr"].includes(anterior(l)) ? mezclaD(GUARDIA, AGACHADO, 0.5) : AGACHADO);
    case "presalto": return F(IMPULSO);
    case "aterrizaje": return F(l.t < 3 ? ATERRIZA : AGACHADO);
    case "aire": {
      if (l.pared !== 0 && l.t < 12) return F(SALTO_PARED);
      if (l.saltosUsados > 0 && l.t < 14) return F(l.t < 7 ? DOBLE : mezclaD(DOBLE, CUMBRE, 0.5));
      if (l.caidaRapida) return F(CAE_RAPIDA);
      return F(poseAire(vy));
    }
    case "esquivaAire": return F(ESQUIVA_AIRE);
    case "borde": return F(l.t < 3 ? mover(COLGADO_A, 0, 2) : ciclo([[0, COLGADO_A], [14, COLGADO_B]], 28, l.t));
    case "subirBorde": return F(l.t < 8 ? TREPA : l.t < 13 ? RODILLA : INCORPORA);
    case "agarrando": return F(tronco(SUJETA, 0, respiro(l.t, 24), true));
    case "guardia": return F(l.aturdido > 0 ? CUBRE_GOLPE : tronco(CUBRE, 0, (l.t >> 3) & 1, true));
    case "guardiaRota": return F(Math.floor(l.t / 16) % 2 ? ROTA_B : ROTA_A, (g) => estrellitas(g, l.t));
    case "esquiva": return F(AGAZAPA);
    case "rodar": return F(RUEDA, undefined, (Math.sign(l.vx) === l.dir || l.vx === 0 ? 1 : -1) * (Math.min(l.t, 18) / 18) * Math.PI * 2);
    case "aturdido": {
      const { atras, leve } = golpeRecibido(l);
      if (l.suelo >= 0 && !l.volteo) return F(atras ? GOLPEADO_ESPALDA : leve ? GOLPEADO_LEVE : GOLPEADO);
      if (atras) return F(DESPEDIDO_ESPALDA);
      return F(Math.floor(l.t / 6) % 2 ? DESPEDIDO_B : DESPEDIDO_A);
    }
    // de espaldas (un cuarto hacia atrás) o, si le empujaron hacia donde mira, boca abajo (la pose al otro lado, un cuarto hacia delante)
    case "tumbado": return (empujes.get(l) ?? -1) > 0 ? F(mover(TUMBADO_DE_PIE, 54, 0), undefined, Math.PI / 2) : F(TUMBADO_DE_PIE, undefined, -Math.PI / 2);
    case "levantar": return F(l.t < 7 ? SENTADO : l.t < 14 ? RODILLA : INCORPORA);
    case "tech": return F(l.t < 8 ? RUEDA : INCORPORA, undefined, l.t < 8 ? (l.t / 8) * Math.PI * 2 : 0);
    case "rebote": return F(TRASTABILLA);
    case "agarrado": return F(ciclo([[0, AGARRADO_A], [12, AGARRADO_B]], 24, l.t));
    case "paralizado": return F(PARADO);
    case "reaparicion": return F(GUARDIA);
    case "ko": return F(Math.floor(l.t / 6) % 2 ? DESPEDIDO_B : DESPEDIDO_A);
    case "indefenso": return F(ciclo([[0, INDEFENSO_A], [8, INDEFENSO_B]], 16, l.t));
    default: return null;
  }
}
export function dibujoAtrapadoD(t: number): DibujoD { return F(ciclo([[0, ATRAPADO_A], [12, ATRAPADO_B]], 24, t)); }
export function dibujoEntradaD(t: number): DibujoD | null {
  if (t < 0) return null;
  // entra arrastrando la espada, se planta y la clava; el ojo se abre
  if (t < 40) return F(mover(ENTRA_ARRASTRA, Math.round((t - 40) / 3), 0));
  if (t < 46) return F(mezclaD(ENTRA_ARRASTRA, ENTRA_PLANTA, (t - 40) / 6));
  if (t < 84) return F(tronco(ENTRA_PLANTA, 0, respiro(t, 34), true));
  if (t < 92) return F(mezclaD(ENTRA_PLANTA, GUARDIA, 0.5));
  return null;
}
export function dibujoVictoriaD(t: number): DibujoD {
  if (t < 8) return F(mezclaD(GUARDIA, VICTORIA, t / 8));
  // la hoja mira a un lado y a otro (el ojo se cierra y se abre), él respira con ella en alto
  const p = tronco(VICTORIA, 0, respiro(t, 50), true);
  return F({ ...p, espada: { ...p.espada, ojo: (t >> 5) % 3 === 2 ? 0.3 : 1 } });
}
export function dibujoDerrotaD(t: number): DibujoD { return F(tronco(DERROTA, 0, respiro(t, 70), true)); }
export const conceptoDeFotogramaDarian = (f: FotogramaD): Concepto => conceptoDeFotogramaD(f);

function estrellitas(g: CanvasRenderingContext2D, t: number): void {
  for (let i = 0; i < 3; i++) {
    const a = t / 8 + (i * Math.PI * 2) / 3;
    const p = q(Math.round(Math.cos(a) * 9), -72 + Math.round(Math.sin(a) * 3));
    g.fillStyle = "#ffe08a"; g.fillRect(p[0], p[1] - 1, 1, 3); g.fillRect(p[0] - 1, p[1], 3, 1);
  }
}

/* Todas las poses clave, por grupos, para la hoja de revisión */
export const POSES_DARIAN: Record<string, PoseD[]> = {
  "Reposo y desplazamiento": [GUARDIA, GUARDIA_B, MIRA_DESGARRO, MUNON_TIEMBLA, andar(0), andar(0.25), andar(0.5), andar(0.75), correr(0), correr(0.25), correr(0.5), correr(0.75), ARRANCA, DERRAPE, PIVOTE, ASIENTA],
  "Aire": [AGACHADO, IMPULSO, SUBE, CUMBRE, CAE, CAE_RAPIDA, ATERRIZA, DOBLE, ESQUIVA_AIRE, INDEFENSO_A, INDEFENSO_B, SALTO_PARED],
  "Bordes": [COLGADO_A, COLGADO_B, TREPA, RODILLA, INCORPORA],
  "Defensa y reacciones": [CUBRE, CUBRE_GOLPE, ROTA_A, ROTA_B, AGAZAPA, RUEDA, GOLPEADO, GOLPEADO_LEVE, GOLPEADO_ESPALDA, DESPEDIDO_A, DESPEDIDO_B, DESPEDIDO_ESPALDA, TUMBADO_DE_PIE, SENTADO, TRASTABILLA, AGARRADO_A, AGARRADO_B, ATRAPADO_A, ATRAPADO_B, PARADO],
  "Golpes de suelo": [L_ARMA, L_CORTE, L_RECOGE, M_ARMA, M_TAJO1, M_VUELTA, M_TAJO2, M_SIGUE, PREPARA, CARGA, F_ALTO, IMPACTO, SIGUE, F_RECOGE, LA_ARMA, LA_PUNTA, MA_ARMA, MA_BARRE, MA_SIGUE, FA_ARMA, FA_CARGA, FA_DELANTE, FA_DETRAS, FA_SIGUE, LU_ARMA, LU_PUNTA, MU_ARMA, MU_DELANTE, MU_ARRIBA, MU_DETRAS, AA_ARMA, AA_CARGA, AA_SUBE, AA_ALTO, AA_SIGUE, CA_EMBISTE],
  "Aéreos": [AN_ARMA, AN_A, AN_B, AN_C, AD_ARMA, AD_TAJO, AD_SIGUE, AT_MIRA, AT_LATIGO, AU_ARMA, AU_HOJA, AB_ARMA, AB_CLAVA],
  "Especiales": [DI_ARRANCA, DI_TIRA, DI_LANZA, CAU_ARMA, CAU_TAJO, CAU_SIGUE, ZAR_AGACHA, ZAR_ESTIRA, ZAR_TIRA, SUJ_GUARDIA, SUJ_VENDIDO, ABRE_SUJETA, ABRE_TAJO, ABRE_SIGUE, REAC_ARMA, REAC_TAJO],
  "Agarres": [AGA_ESTIRA, AGA_ALCANZA, SUJETA, AG_GOLPE, LAN_AD_ARMA, LAN_AD, LAN_AT_GIRA, LAN_AT, LAN_AR_ALZA, LAN_AR, LAN_AB_ALZA, LAN_AB],
  "Burla, definitiva y partida": [BURLA_A, BURLA_TIRA, BURLA_ARRANCA, BURLA_SUELTA, NUC_ALZA, NUC_CLAVA, NUC_FAUCES, NUC_TAJO, NUC_SIGUE, ENTRA_ARRASTRA, ENTRA_PLANTA, VICTORIA, DERROTA],
};
