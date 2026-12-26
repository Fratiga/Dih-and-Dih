/* Brawl: el repertorio de Eledar (docs/brawl/eledar-animacion.md). Cada dibujo es una pose de cuerpo entero (PoseE,
   arte/eledar-lanzar.ts) en su estilo: un mago de salón, ligero y elegante, con el mazo en la mano lejana y las cartas
   entre los dedos de la cercana; cada golpe termina con un gesto de lucimiento, y la sonrisa ancha solo cuando se luce.
   Las vistas siguen la regla de giro del estándar artístico: de tres cuartos en reposo y al armar, casi de perfil al
   golpear. Coordenadas en píxeles desde los pies, mirando a la derecha. D: brazo y pierna cercanos a la cámara; L: lejanos.
   Medidas: cadera a 27 px del suelo, cuello a 47,5 y cabeza a 56; muslo 14 y pierna 14; brazo 10 y antebrazo 10. */
import type { Golpe, IdGolpe, Luchador } from "../sim/tipos.ts";
import { tiempoDibujo } from "../datos/ritmo.ts";
import { arco, polvo, q, rayas } from "./torvrena-fuerte.ts";
import type { Concepto, V } from "./torvrena-fuerte.ts";
import { ARMA, GUARDIA, LANZA, REMATE, SACA, conceptoDeFotogramaE, fotogramaLanzar, mezclaE, pz } from "./eledar-lanzar.ts";
import type { BrazoE, FotogramaE, MarcasE, PiernaE, PoseE } from "./eledar-lanzar.ts";
import { COLOR_PALO, cartaEledar, destellos, estelaCarta } from "./eledar-piezas.ts";
import type { Palo } from "./eledar-piezas.ts";
import { paloDe } from "../sim/kit-eledar.ts";

/* ---------- Herramientas ---------- */

type Ef = (g: CanvasRenderingContext2D, m: MarcasE) => void;
const PALOS: Palo[] = ["bastos", "copas", "oros", "espadas"];
const paloCarta = (c: number): Palo => PALOS[(paloDe(c) || 1) - 1];
/* Una pose nueva a partir de otra (la base), con los cambios que se den */
const P = (nombre: string, texto: string, base: PoseE, c: Partial<PoseE>): PoseE => ({ ...base, efectos: undefined, fondo: undefined, ...c, nombre, texto });
const br = (h: V, c: V, m: V, tipo: BrazoE["tipo"], ang?: number): BrazoE => ({ h, c, m, tipo, ang });
/* Todo el cuerpo se desplaza (poses que suben y bajan enteras) */
function mover(p: PoseE, dx: number, dy: number): PoseE {
  if (!dx && !dy) return p;
  const m = (v: V): V => [v[0] + dx, v[1] + dy];
  const mb = (b: BrazoE): BrazoE => ({ ...b, h: m(b.h), c: m(b.c), m: m(b.m) });
  const mp = (x: PiernaE): PiernaE => [m(x[0]), m(x[1]), m(x[2]), m(x[3])];
  return { ...p, C: m(p.C), W: m(p.W), N: m(p.N), cab: m(p.cab), bL: mb(p.bL), bD: mb(p.bD), pL: mp(p.pL), pD: mp(p.pD), carta: p.carta && { ...p.carta, p: m(p.carta.p) } };
}
/* El tronco de arriba (cuello, cabeza y brazos) se desplaza; la cintura, la mitad; cadera y piernas, nada */
function tronco(p: PoseE, dx: number, dy: number): PoseE {
  if (!dx && !dy) return p;
  const m = (v: V): V => [v[0] + dx, v[1] + dy];
  const mb = (b: BrazoE): BrazoE => ({ ...b, h: m(b.h), c: m(b.c), m: m(b.m) });
  return { ...p, W: [p.W[0] + dx / 2, p.W[1] + dy / 2], N: m(p.N), cab: m(p.cab), bL: mb(p.bL), bD: mb(p.bD) };
}
const respiro = (t: number, periodo: number, amp = 1) => Math.round((0.5 - 0.5 * Math.cos(((t % periodo) / periodo) * Math.PI * 2)) * amp);
/* Poses sostenidas en ciclo, con un dibujo de paso entre cada dos */
function ciclo(claves: [number, PoseE][], periodo: number, t: number): PoseE {
  const x = ((t % periodo) + periodo) % periodo;
  let i = 0;
  for (let k = 0; k < claves.length; k++) if (x >= claves[k][0]) i = k;
  const A = claves[i][1], fin = i + 1 < claves.length ? claves[i + 1][0] : periodo, B = claves[(i + 1) % claves.length][1];
  return x === fin - 1 && A !== B ? mezclaE(A, B, 0.5) : A;
}
/* Claves de un golpe: [fotograma, pose]. Antes de cada clave, uno o dos intermedios hacia ella, más cerca del destino */
type Clave = [number, PoseE];
function enSecuencia(claves: Clave[], t: number): PoseE {
  let i = 0;
  for (let k = 0; k < claves.length; k++) if (t >= claves[k][0]) i = k;
  const [a, A] = claves[i];
  if (i + 1 < claves.length) {
    const [b, B] = claves[i + 1], hueco = b - a;
    if (hueco >= 6 && t >= b - 2 && t < b - 1) return mezclaE(A, B, 0.35);
    if (hueco >= 3 && t >= b - 1) return mezclaE(A, B, 0.7);
  }
  return A;
}

/* ---------- Medidas de las vistas ----------
   De tres cuartos (vista 0,85): el hombro cercano queda atrás (x -4) y el lejano delante (x 6). Casi de perfil (vista
   0,3): los dos hombros juntos sobre el cuello. */
const PERFIL: PoseE = P("Perfil", "", GUARDIA, { vista: 0.3, bD: br([0, -46], [1, -38], [3, -31], "puno"), bL: br([2, -46], [5, -39], [5, -40], "mazo", -80), bLDelante: false });

/* ---------- Reposo ---------- */

const GUARDIA_B = P("Guardia: cambia el peso", "Pasa el peso a la pierna de delante, la cadera se mece y la mano suelta juega con una carta.", GUARDIA, {
  C: [1, -27], W: [1, -37.5], N: [2, -47.5], cab: [3, -56],
  bD: br([-3, -46], [-3, -38], [1, -34], "carta", -60),
  pL: pz([4, -27], [8, -1], [13, 0]), pD: pz([-2, -27], [-4, -1], [1, 0]),
});
const BARAJA = P("Baraja", "Corta el mazo con las dos manos delante del pecho, como un crupier: medio mazo en cada mano.", GUARDIA, {
  bD: br([-4, -46], [-2, -38], [3, -40], "mazo", -60), bL: br([6, -46], [9, -40], [6, -41], "mazo", -100), bLDelante: false,
  efectos: (g, m) => cartaEledar(g, [m.mano[0] + 2, m.mano[1] - 5], -1.2, null, 0),
});
const MIRA_CARTA = P("Mira la carta de arriba", "Levanta una esquina de la carta de arriba y la mira de reojo, con media sonrisa contenida.", GUARDIA, {
  cab: [3, -55.5], inc: 10,
  bD: br([-4, -46], [0, -40], [5, -43], "carta", -30),
});
/* El bucle del reposo (360 fotogramas): cambia el peso, baraja, mira la carta de arriba; respira en escalones de un píxel */
const BUCLE_REPOSO: [number, PoseE][] = [[0, GUARDIA], [80, GUARDIA_B], [150, BARAJA], [200, GUARDIA], [260, MIRA_CARTA], [300, GUARDIA_B], [340, GUARDIA]];
function reposo(t: number): PoseE {
  const x = t % 360;
  let i = 0;
  for (let k = 0; k < BUCLE_REPOSO.length; k++) if (x >= BUCLE_REPOSO[k][0]) i = k;
  const A = BUCLE_REPOSO[i][1], [b, B] = BUCLE_REPOSO[(i + 1) % BUCLE_REPOSO.length];
  const fin = i + 1 < BUCLE_REPOSO.length ? b : 360;
  const p = fin - x <= 1 ? mezclaE(A, B, 0.75) : fin - x <= 3 ? mezclaE(A, B, 0.4) : A;
  // al barajar, las manos cortan el mazo dos veces
  const corta = A === BARAJA && ((x >> 3) & 1) ? tronco(p, 0, 0) : p;
  return { ...tronco(corta, 0, respiro(t, 110)), vuelo: [Math.round(Math.sin((t / 90) * Math.PI * 2)), 0] };
}

/* ---------- Desplazamiento ---------- */

/* Andar: paso tranquilo y elegante, casi de perfil, con el mazo pegado al pecho y la mano suelta meciéndose. f: fase 0-1 */
/* El ciclo sale de la zancada: el pie apoyado retrocede justo lo que avanza el cuerpo y no patina (como Laia). Antes
   era 34 y 26, y al correr las piernas iban casi tres veces más deprisa que el cuerpo (el usuario lo vio, 26-dic-2026). */
const ZANCADA_ANDAR = 22, APOYO_ANDAR = 0.55, ZANCADA_CORRER = 30, APOYO_CORRER = 0.4;
export const CICLO_ANDAR = Math.round(ZANCADA_ANDAR / APOYO_ANDAR), CICLO_CORRER = Math.round(ZANCADA_CORRER / APOYO_CORRER);
function pie(f: number, zancada: number, alza: number, apoyo: number): [V, V] {
  // el pie apoyado se queda en el suelo y retrocede; el que vuela avanza en arco
  const x = f < apoyo ? zancada / 2 - (f / apoyo) * zancada : -zancada / 2 + ((f - apoyo) / (1 - apoyo)) * zancada;
  const y = f < apoyo ? 0 : -Math.sin(((f - apoyo) / (1 - apoyo)) * Math.PI) * alza;
  return [[x, y - 1], [x + 5, y]];
}
function andar(f: number): PoseE {
  const [tL, pL] = pie(f, ZANCADA_ANDAR, 5, APOYO_ANDAR), [tD, pD] = pie((f + 0.5) % 1, ZANCADA_ANDAR, 5, APOYO_ANDAR);
  const baja = Math.abs(Math.cos(f * Math.PI * 2));
  const C: V = [1, -27 + baja * 0.8];
  const mece = Math.sin(f * Math.PI * 2);
  return P("Andar", "Paso tranquilo y elegante, el mazo pegado al pecho y la mano suelta meciéndose.", PERFIL, {
    C, W: [C[0] + 0.5, C[1] - 10.5], N: [C[0] + 1.5, C[1] - 20.5], cab: [C[0] + 3, C[1] - 29], vista: 0.45,
    bD: br([C[0] - 1, C[1] - 19], [C[0] - 1 + mece * 4, C[1] - 11], [C[0] + mece * 7, C[1] - 4], "puno"),
    bL: br([C[0] + 3, C[1] - 19], [C[0] + 6, C[1] - 12], [C[0] + 4, C[1] - 12], "mazo", -80), bLDelante: true,
    pL: pz([C[0] + 2, C[1]], [tL[0] + 2, tL[1]], [pL[0] + 2, pL[1]]), pD: pz([C[0] - 2, C[1]], tD, pD),
    vuelo: [-1.5, 0],
  });
}
/* Correr: inclinado hacia delante, los faldones al viento, el mazo apretado y la mano suelta a contrapeso */
function correr(f: number): PoseE {
  const [tL, pL] = pie(f, ZANCADA_CORRER, 9, APOYO_CORRER), [tD, pD] = pie((f + 0.5) % 1, ZANCADA_CORRER, 9, APOYO_CORRER);
  const vuelo = Math.abs(Math.sin(f * Math.PI * 2)) * 2;
  const C: V = [2, -26 - vuelo];
  const mece = Math.sin(f * Math.PI * 2);
  return P("Correr", "Inclinado hacia delante, con los faldones al viento, el mazo apretado contra el pecho y la mano suelta a contrapeso.", PERFIL, {
    C, W: [C[0] + 2.5, C[1] - 10], N: [C[0] + 6, C[1] - 19.5], cab: [C[0] + 9, C[1] - 27.5], inc: 10, vista: 0.3,
    bD: br([C[0] + 4, C[1] - 18], [C[0] + 4 - mece * 6, C[1] - 11], [C[0] + 6 - mece * 9, C[1] - 6], "puno"),
    bL: br([C[0] + 7, C[1] - 18], [C[0] + 10, C[1] - 11], [C[0] + 8, C[1] - 11], "mazo", -60), bLDelante: true,
    pL: pz([C[0] + 2, C[1]], [tL[0] + 4, tL[1]], [pL[0] + 4, pL[1]]), pD: pz([C[0] - 1, C[1]], [tD[0] + 1, tD[1]], [pD[0] + 1, pD[1]]),
    vuelo: [-6, -2 - vuelo],
  });
}
const ARRANCA = P("Arranca", "Se lanza a correr: el peso muy adelante y la pierna de atrás empujando.", correr(0.25), { C: [1, -25], W: [4, -34], N: [8, -43], cab: [11, -51] });
const DERRAPE = P("Derrape", "Frena clavando el talón, echado atrás, con el brazo suelto abierto para no caerse y los faldones adelantándose.", PERFIL, {
  C: [-2, -25], W: [-3, -35], N: [-4, -45], cab: [-2, -53.5], inc: -6, vista: 0.4,
  bD: br([-5, -44], [-11, -42], [-16, -45], "abierta"),
  pL: pz([0, -25], [9, -1], [14, -1]), pD: pz([-4, -25], [-9, -1], [-4, 0]), vuelo: [6, -1],
});
const PIVOTE = P("Pivote", "Gira sobre la punta del pie, de frente un instante, con el mazo en alto y el abrigo abriéndose.", GUARDIA, {
  vista: 1, cab: [1, -56], bD: br([-5, -46], [-9, -40], [-12, -35], "abierta"),
  bL: br([6, -46], [10, -50], [8, -55], "mazo", -90), bLDelante: true, vuelo: [-4, -2],
});
const ASIENTA = P("Asienta", "Asienta el peso tras frenar y se recoloca el abrigo.", GUARDIA, { C: [0, -26], W: [0, -36.5], N: [1, -46.5], cab: [2, -55] });

/* ---------- Agacharse, saltar y caer ---------- */

export const AGACHADO = P("Agachado", "En cuclillas, ligero sobre las puntas, con el mazo pegado al pecho y una carta lista en la otra mano.", GUARDIA, {
  C: [-1, -15], W: [0, -25], N: [2, -35], cab: [4, -43], inc: 6,
  bD: br([-3, -34], [1, -27], [6, -25], "carta", -20), bL: br([6, -34], [9, -29], [5, -28], "mazo", -80),
  pL: pz([2, -15], [6, 0], [11, 0]), pD: pz([-3, -15], [-7, 0], [-2, 0]),
});
const IMPULSO = P("Impulso", "Se agacha un instante para saltar, los brazos atrás.", AGACHADO, {
  C: [-1, -18], W: [0, -28], N: [2, -38], cab: [4, -46],
  bD: br([-2, -37], [-7, -32], [-11, -28], "abierta"),
});
const SUBE = P("Sube", "Sube estirado, una rodilla arriba, el abrigo colgando y la mano suelta en alto.", GUARDIA, {
  C: [0, -30], W: [0, -40], N: [1, -50], cab: [2, -58.5],
  bD: br([-4, -48], [-5, -57], [-3, -65], "abierta"),
  pL: pz([2, -30], [8, -20], [6, -14]), pD: pz([-2, -30], [-2, -16], [-1, -9]), vuelo: [0, 4],
});
export const CUMBRE = P("Cumbre", "Arriba del todo: las piernas recogidas y los brazos abiertos, el abrigo flotando.", GUARDIA, {
  C: [0, -28], W: [0, -38], N: [1, -48], cab: [2, -56.5],
  bD: br([-4, -46], [-11, -45], [-15, -41], "abierta"), bL: br([6, -46], [12, -45], [15, -42], "mazo", -60), bLDelante: true,
  pL: pz([2, -28], [9, -17], [7, -11]), pD: pz([-2, -28], [-1, -14], [3, -10]), vuelo: [0, 0],
});
const CAE = P("Cae", "Cae con las piernas estiradas buscando el suelo y el abrigo subiendo por el aire.", GUARDIA, {
  C: [0, -28], W: [0, -38], N: [1, -48], cab: [2, -56.5],
  bD: br([-4, -46], [-9, -51], [-12, -56], "abierta"), bL: br([6, -46], [10, -51], [13, -55], "mazo", -60), bLDelante: true,
  pL: pz([2, -28], [5, -14], [7, -2]), pD: pz([-2, -28], [-3, -14], [0, -2]), vuelo: [0, -6],
});
const CAE_RAPIDA = P("Caída rápida", "Se deja caer recto, las piernas juntas y el mazo apretado contra el pecho; el abrigo, todo hacia arriba.", CAE, {
  bD: br([-4, -46], [-2, -39], [2, -41], "puno"), bL: br([6, -46], [8, -40], [4, -40], "mazo", -80),
  pL: pz([1, -28], [2, -14], [3, -1]), pD: pz([-1, -28], [-1, -14], [-1, -1]), vuelo: [0, -9],
});
const ATERRIZA = P("Aterriza", "Aterriza flexionando las rodillas, ligero, y recupera el equilibrio con el brazo.", AGACHADO, {
  C: [-1, -17], W: [0, -27], N: [2, -37], cab: [4, -45], bD: br([-3, -36], [-9, -34], [-13, -30], "abierta"),
});
/* Doble salto: una pirueta en el aire, el abrigo girando y una carta en la punta de los dedos */
const PIRUETA_A = P("Pirueta", "Da una vuelta en el aire con las piernas juntas y el abrigo girando a su alrededor.", CUMBRE, {
  vista: 1, bD: br([-4, -46], [-6, -55], [-3, -62], "carta", -90), pL: pz([1, -28], [3, -15], [2, -6]), pD: pz([-1, -28], [0, -15], [0, -6]), vuelo: [-6, -3],
});
const PIRUETA_B = P("Pirueta B", "Medio giro después: de espaldas un instante, el abrigo abierto como una campana.", PIRUETA_A, { vista: 0.3, vuelo: [6, -3] });
const ESQUIVA_AIRE = P("Esquiva en el aire", "Se aparta en el aire encogido, cubriéndose la cara con el mazo.", CUMBRE, {
  vista: 1, bL: br([6, -46], [5, -52], [3, -55], "mazo", -100), bD: br([-4, -46], [-1, -51], [1, -54], "puno"),
  pL: pz([2, -28], [8, -21], [5, -15]), pD: pz([-2, -28], [3, -20], [0, -15]),
});
const INDEFENSO_A = P("Indefenso", "Cae sin control, girando despacio, los brazos y las piernas sueltos.", CAE, { inc: -10, bD: br([-4, -46], [-10, -50], [-14, -46], "abierta"), vuelo: [2, -5] });
const INDEFENSO_B = P("Indefenso B", "Y al revés: la cabeza hacia delante, las piernas atrás.", INDEFENSO_A, { inc: 10, pL: pz([2, -28], [-2, -16], [-6, -9]), vuelo: [-2, -5] });
const SALTO_PARED = P("Salto en la pared", "Pega los pies en la pared y se impulsa, con el abrigo abierto.", CUMBRE, { pL: pz([2, -28], [-6, -22], [-11, -16]), pD: pz([-2, -28], [-8, -20], [-12, -12]), vuelo: [6, 0] });

/* ---------- Bordes ---------- */

const COLGADO_A = P("Colgado", "Colgado del borde con la mano suelta; con la del mazo, todavía lo sujeta contra el pecho.", GUARDIA, {
  C: [-2, -6], W: [-2, -16], N: [-1, -26], cab: [1, -33], vista: 0.6,
  bD: br([-3, -24], [2, -32], [6, -40], "puno"), bL: br([2, -24], [4, -18], [1, -19], "mazo", -80),
  pL: pz([0, -6], [2, 7], [4, 19]), pD: pz([-3, -6], [-4, 7], [-3, 19]), vuelo: [0, 3],
});
const COLGADO_B = P("Colgado B", "Se balancea un poco: las piernas se van hacia atrás.", COLGADO_A, { pL: pz([0, -6], [-1, 7], [0, 19]), pD: pz([-3, -6], [-6, 7], [-7, 19]) });
const TREPA = P("Trepa", "Sube una rodilla al borde y tira de sí mismo.", AGACHADO, { C: [-3, -14], bD: br([-1, -33], [4, -36], [8, -40], "puno") });
const RODILLA = P("Rodilla", "Con una rodilla en el suelo, se impulsa para ponerse de pie.", AGACHADO, {
  C: [-1, -13], pL: pz([3, -13], [9, -7], [9, 0]), pD: pz([-2, -13], [-7, -1], [-12, 0]),
});
const INCORPORA = P("Se incorpora", "Se pone de pie sacudiéndose el abrigo.", GUARDIA, { C: [0, -24], W: [0, -34], N: [1, -44], cab: [2, -52.5] });

/* ---------- Defensa ---------- */

const CUBRE = P("Se cubre", "Abre el mazo en abanico delante de la cara, como un escudo de cartas, encogido detrás.", GUARDIA, {
  vista: 1, C: [-1, -26], W: [-1, -36], N: [0, -46], cab: [1, -54.5], inc: 6,
  bD: br([-5, -45], [0, -42], [5, -46], "abanico"), bL: br([5, -45], [8, -40], [4, -39], "puno"), bLDelante: false,
});
const CUBRE_GOLPE = P("Encaja", "El golpe le empuja el abanico contra la cara y aprieta los dientes.", CUBRE, { C: [-2, -26], W: [-2, -36], N: [-2, -46], cab: [-1, -54.5], cara: { boca: "seria", ojo: "cerrado" } });
const ROTA_A = P("Guardia rota", "Mareado, con las cartas cayéndosele de las manos y los ojos en blanco.", GUARDIA, {
  inc: -12, cara: { boca: "abierta", ojo: "cerrado" },
  bD: br([-4, -46], [-6, -38], [-5, -30], "abierta"), bL: br([6, -46], [8, -38], [8, -30], "abierta"),
});
const ROTA_B = P("Guardia rota B", "Se tambalea hacia el otro lado.", ROTA_A, { inc: 8, C: [1, -27], N: [3, -47.5], cab: [4, -56] });
const AGAZAPA = P("Esquiva", "Se agacha de golpe con el abrigo cubriéndole.", AGACHADO, { C: [-2, -13], N: [0, -32], cab: [2, -40], inc: 14 });
const RUEDA = P("Rueda", "Hecho un ovillo, rueda con el abrigo envolviéndole.", AGACHADO, { C: [0, -14], W: [1, -21], N: [3, -27], cab: [5, -32], pL: pz([1, -14], [6, -8], [3, -4]), pD: pz([-1, -14], [3, -6], [0, -3]) });

/* ---------- Reacciones ---------- */

const GOLPEADO = P("Golpeado", "El golpe le echa la cabeza atrás; abre la boca y suelta la carta.", GUARDIA, {
  C: [-1, -27], W: [-3, -37], N: [-5, -47], cab: [-5, -55], inc: -20, cara: { boca: "abierta" }, vista: 0.6,
  bD: br([-7, -45], [-12, -48], [-15, -53], "abierta"), bL: br([-1, -45], [5, -48], [9, -52], "abierta"), bLDelante: true,
});
const GOLPEADO_LEVE = P("Golpeado leve", "Un golpe flojo: se le va la cabeza atrás.", mezclaE(GUARDIA, GOLPEADO, 0.5), { cara: { boca: "seria", ojo: "cerrado" } });
const GOLPEADO_ESPALDA = P("Golpeado por la espalda", "Le dan por detrás: se arquea hacia delante.", GUARDIA, {
  C: [1, -27], W: [3, -37], N: [6, -46], cab: [8, -53.5], inc: 18, cara: { boca: "abierta" },
  bD: br([1, -44], [-4, -48], [-8, -52], "abierta"), vuelo: [-4, -2],
});
const DESPEDIDO_A = P("Despedido", "Sale despedido con los brazos y las piernas abiertos y el abrigo hacia atrás.", CAE, {
  inc: -24, cara: { boca: "abierta" }, bD: br([-4, -46], [-12, -48], [-18, -46], "abierta"),
  pL: pz([2, -28], [9, -18], [14, -12]), pD: pz([-2, -28], [-1, -14], [4, -8]), vuelo: [6, -2],
});
const DESPEDIDO_B = P("Despedido B", "Gira en el aire: las piernas arriba.", DESPEDIDO_A, { pL: pz([2, -28], [12, -30], [18, -36]), pD: pz([-2, -28], [8, -32], [12, -38]) });
const DESPEDIDO_ESPALDA = P("Despedido por la espalda", "Le lanzan desde atrás: va de cabeza, con el abrigo al revés.", GOLPEADO_ESPALDA, { pL: pz([2, -27], [-4, -16], [-9, -10]), vuelo: [-6, -4] });
const TUMBADO = mover(P("Tumbado", "Tirado de espaldas, la cabeza atrás y las piernas estiradas, con las cartas esparcidas alrededor.", GUARDIA, {
  C: [8, -5], W: [-2, -6], N: [-11, -7], cab: [-18, -9], inc: -84, vista: 0.3, cara: { boca: "seria", ojo: "cerrado" },
  bD: br([-9, -8], [-2, -4], [5, -2], "abierta"), bL: br([-9, -8], [-15, -4], [-22, -2], "abierta"), bLDelante: false,
  pL: pz([8, -5], [33, -4], [34, -9]), pD: pz([7, -5], [32, -2], [37, -4]), vuelo: [16, -9],
  efectos: (g) => { cartaEledar(g, q(-30, -2), 0.3, null, 0); cartaEledar(g, q(32, -1), -0.4, null, 0); },
}), -6, 0);
const DESPEGA = P("Despega", "Empieza a incorporarse apoyando un codo, la cabeza ya levantada.", TUMBADO, {
  W: [-1, -8], N: [-8, -14], cab: [-12, -20], inc: -45, bL: br([-7, -13], [-10, -6], [-12, -1], "abierta"),
});
const SENTADO = P("Sentado", "Sentado en el suelo, recogiendo una carta.", AGACHADO, { C: [-3, -6], W: [-1, -16], N: [1, -26], cab: [3, -34], pL: pz([0, -6], [8, -10], [12, -1]), pD: pz([-4, -6], [4, -8], [8, -1]) });
const TRASTABILLA = P("Trastabilla", "Rebota y trastabilla hacia atrás agitando un brazo.", DERRAPE, { cara: { boca: "abierta" } });
const AGARRADO_A = P("Agarrado", "Le sujetan: empuja con la mano suelta y aprieta el mazo contra el pecho.", GUARDIA, {
  C: [-1, -27], W: [-1, -37], N: [-1, -47], cab: [0, -55.5], cara: { boca: "seria" },
  bD: br([-4, -45], [2, -42], [8, -44], "abierta"),
});
const AGARRADO_B = P("Agarrado: tira", "Tira hacia atrás para soltarse, echando el peso atrás.", AGARRADO_A, { C: [-3, -27], W: [-4, -37], N: [-5, -47], cab: [-4, -55.5], inc: -10 });
const ATRAPADO_A = P("Atrapado", "El pie atrapado: tira de la pierna con las dos manos.", AGACHADO, { C: [-2, -20], bD: br([-2, -38], [2, -30], [4, -20], "puno"), cara: { boca: "seria" } });
const ATRAPADO_B = P("Atrapado: tirón", "Otro tirón, echado atrás.", ATRAPADO_A, { C: [-4, -21], N: [-2, -40], cab: [0, -48] });
const PARADO = P("Parado", "Paralizado tras la parada del rival: rígido, con la carta en el aire.", GUARDIA, { bD: br([-4, -46], [2, -46], [8, -48], "carta", 0), cara: { boca: "abierta" } });

/* ---------- Golpes de suelo ---------- */

// Ligero: un corte rápido con una carta, de revés
const L_ARMA = P("Corte: arma", "Lleva la carta junto al hombro de atrás, con la muñeca doblada.", PERFIL, {
  C: [-1, -27], W: [-1, -37], N: [0, -47], cab: [2, -55.5], vista: 0.5,
  bD: br([-1, -46], [-6, -42], [-5, -48], "carta", 200),
});
const L_CORTE = P("Corte", "Corta de un tajo de revés con el filo de la carta, el brazo estirado y el cuerpo de perfil.", PERFIL, {
  C: [1, -27], W: [2, -37], N: [4, -47], cab: [6, -55], vista: 0.3,
  bD: br([3, -46], [12, -47], [21, -46], "carta", 10), pL: pz([3, -27], [10, -1], [15, 0]), pD: pz([-1, -27], [-6, -1], [-1, 0]),
  efectos: (g, m) => arco(g, [m.mano[0] - 6, m.mano[1] + 2], 8, 12, -60, 20),
});
const L_RECOGE = P("Corte: recoge", "Recoge la carta con un giro de dedos.", GUARDIA, { bD: br([-4, -46], [2, -44], [7, -47], "carta", -80) });
// Medio: un abanico de cartas en arco hacia delante
const M_ARMA = P("Abanico: arma", "Abre el mazo en abanico pegado al pecho y se gira hacia atrás.", GUARDIA, {
  vista: 1, C: [-2, -27], W: [-3, -37], N: [-4, -47], cab: [-3, -55.5],
  bD: br([-9, -45], [-6, -39], [-2, -41], "abanico"), bL: br([1, -45], [3, -39], [0, -40], "puno"),
  pL: pz([0, -27], [7, -2], [11, 0]), pD: pz([-5, -27], [-9, -1], [-4, 0]),
});
const M_ABANICO = P("Abanico", "Barre el aire con el abanico abierto en un arco amplio, a la altura del pecho.", PERFIL, {
  C: [1, -27], W: [3, -37], N: [5, -47], cab: [7, -55], vista: 0.3,
  bD: br([4, -46], [13, -49], [21, -50], "abanico"), pL: pz([3, -27], [11, -1], [16, 0]), pD: pz([-1, -27], [-7, -1], [-2, 0]),
  efectos: (g, m) => arco(g, [m.mano[0] - 8, m.mano[1] + 2], 10, 16, -90, 40), vuelo: [-3, 0],
});
const M_SIGUE = P("Abanico: cierra", "Cierra el abanico de golpe con un chasquido, de cara al público.", GUARDIA, { bD: br([-4, -46], [3, -46], [9, -50], "mazo", -60), cara: { boca: "seria" } });
// Fuerte: Golpe certero, la carta cargada de luz
const F_SACA = P("Golpe certero: saca", "Saca una carta y la sostiene en alto con dos dedos; empieza a brillar.", GUARDIA, {
  bD: br([-4, -46], [-6, -54], [-4, -63], "carta", -90),
});
const F_CARGA = P("Golpe certero: carga", "La echa atrás junto a la cabeza, el cuerpo enroscado y la carta encendida de luz.", GUARDIA, {
  vista: 1, C: [-3, -26], W: [-4, -36], N: [-5, -46], cab: [-3, -54.5],
  bD: br([-10, -44], [-14, -50], [-10, -56], "carta", 200), bL: br([1, -44], [6, -42], [10, -44], "abierta"), bLDelante: true,
  pL: pz([0, -26], [8, -2], [12, 0]), pD: pz([-6, -26], [-10, -1], [-5, 0]), cara: { boca: "seria" },
  efectos: (g, m) => destellos(g, [m.mano[0] + 3, m.mano[1] - 4], "oros"),
});
const F_ESTOCADA = P("Golpe certero", "Una estocada a fondo con la carta de luz por delante: el cuerpo entero de perfil, la pierna de atrás estirada.", PERFIL, {
  C: [3, -24], W: [7, -34], N: [11, -43], cab: [14, -51], inc: 8, vista: 0.3,
  bD: br([10, -42], [19, -44], [28, -45], "carta", 0), bL: br([12, -42], [6, -38], [1, -36], "mazo", -120),
  pL: pz([6, -24], [17, -1], [22, 0]), pD: pz([1, -24], [-13, -2], [-9, 0]), vuelo: [-7, -3],
  efectos: (g, m) => { rayas(g, [[[m.mano[0] - 18, m.mano[1]], [m.mano[0] - 6, m.mano[1]]], [[m.mano[0] - 16, m.mano[1] + 3], [m.mano[0] - 7, m.mano[1] + 3]]]); destellos(g, [m.mano[0] + 6, m.mano[1]], "oros"); },
});
const F_SIGUE = P("Golpe certero: remate", "Se yergue y hace girar la carta apagada entre los dedos.", REMATE, { cara: { boca: "seria" } });
// Agachado: carta a ras del suelo, barrido y abanico que brota del suelo
const LA_ARMA = P("Carta baja: arma", "Agachado, lleva la carta atrás pegada al suelo.", AGACHADO, { bD: br([-3, -34], [-7, -28], [-10, -22], "carta", 180) });
const LA_CORTE = P("Carta baja", "Corta a ras del suelo con el brazo estirado.", AGACHADO, { bD: br([-1, -34], [8, -24], [17, -14], "carta", 15), efectos: (g, m) => rayas(g, [[[m.mano[0] - 14, m.mano[1]], [m.mano[0] - 4, m.mano[1]]]]) });
const MA_ARMA = P("Barrido: arma", "Se agacha sobre una pierna y estira la otra hacia atrás.", AGACHADO, { pD: pz([-3, -15], [-10, -6], [-16, 0]) });
const MA_BARRE = P("Barrido", "Barre con la pierna estirada a ras del suelo, apoyado en la mano del mazo.", AGACHADO, {
  C: [-2, -14], N: [-4, -32], cab: [-3, -40], inc: -6,
  pL: pz([0, -14], [12, -6], [24, -3]), pD: pz([-4, -14], [-8, -1], [-3, 0]),
  bL: br([-2, -31], [-6, -22], [-9, -12], "mazo", 90), bD: br([-6, -31], [-11, -36], [-15, -41], "abierta"),
  efectos: (g) => polvo(g, q(22, 0), 1, 3),
});
const FA_ARMA = P("Abanico del suelo: arma", "Se agacha con una carta en alto, a punto de clavarla en el suelo.", AGACHADO, { bD: br([-3, -34], [-1, -43], [3, -50], "carta", -90) });
const FA_GOLPE = P("Abanico del suelo", "Clava la carta en el suelo y un abanico de cartas brota a su alrededor.", AGACHADO, {
  C: [0, -12], W: [2, -21], N: [5, -30], cab: [8, -37], inc: 16, bD: br([2, -30], [7, -18], [9, -4], "carta", 90),
  efectos: (g) => { for (const [x, a] of [[-14, -2.2], [-6, -1.9], [12, -1.2], [20, -0.9]] as V[]) cartaEledar(g, q(x, -6), a, "bastos", 0.7); polvo(g, q(8, 0), 1, 3); },
});
// Hacia arriba: un toque de carta y un arco por encima
const LU_DA = P("Carta arriba", "Lanza un tajo de carta hacia arriba, de puntillas.", GUARDIA, {
  C: [0, -29], W: [0, -39], N: [1, -49], cab: [2, -57.5], inc: -14,
  bD: br([-3, -48], [-1, -58], [1, -67], "carta", -90), pL: pz([2, -29], [5, -2], [9, 0]), pD: pz([-2, -29], [-4, -3], [-1, -1]),
  efectos: (g, m) => arco(g, [m.mano[0], m.mano[1] + 6], 7, 11, -150, -30),
});
const MU_ARMA = P("Arco: arma", "Baja el abanico abierto junto a la cadera, preparado.", GUARDIA, { bD: br([-4, -46], [-7, -37], [-5, -30], "abanico") });
const MU_ARCO = P("Arco de cartas", "Pasa el abanico abierto por encima de la cabeza en un arco, de delante atrás.", GUARDIA, {
  C: [0, -28], W: [0, -38], N: [1, -48], cab: [2, -56.5], inc: -16, vista: 0.7,
  bD: br([-3, -47], [-4, -57], [-8, -64], "abanico"), efectos: (g, m) => arco(g, [m.mano[0] + 6, m.mano[1] + 8], 10, 16, -170, -20),
});
const AA_ARMA = P("Espiral: arma", "Se agacha, las cartas del mazo desplegadas en la mano, a punto de soltarlas hacia arriba.", AGACHADO, { bD: br([-3, -34], [-2, -27], [2, -24], "abanico") });
const AA_ESPIRAL = P("Espiral de cartas", "Se estira de puntillas y lanza las cartas hacia arriba en espiral.", SUBE, {
  bD: br([-4, -48], [-2, -58], [2, -67], "abierta"), pL: pz([2, -30], [4, -3], [8, -1]), pD: pz([-2, -30], [-3, -4], [0, -2]),
  efectos: (g, m) => { for (let i = 0; i < 5; i++) cartaEledar(g, [m.mano[0] + Math.cos(i * 1.3) * 6, m.mano[1] - 6 - i * 5], i * 0.9, "espadas", 0.6); },
});
// Al correr: se desliza con el abrigo por delante
const CA_DESLIZA = P("Deslizamiento", "Se desliza por el suelo con una pierna por delante y el abrigo volando, la carta lista.", AGACHADO, {
  C: [-2, -11], W: [-4, -19], N: [-6, -28], cab: [-5, -36], inc: -10,
  pL: pz([0, -11], [10, -6], [20, -3]), pD: pz([-3, -11], [-4, -2], [2, -1]), bD: br([-8, -27], [-2, -22], [6, -24], "carta", 0), vuelo: [-6, -4],
  efectos: (g) => polvo(g, q(-6, 0), -1, 4),
});

/* ---------- Aéreos ---------- */

const AN_ARMA = P("Remolino: arma", "Recoge las piernas y abre el mazo en las dos manos.", CUMBRE, { bD: br([-4, -46], [0, -42], [4, -44], "abanico") });
const AN_A = P("Remolino", "Gira en el aire con las cartas desplegadas alrededor, como una rueda de feria.", CUMBRE, {
  vista: 1, bD: br([-4, -46], [-12, -48], [-18, -44], "abanico"), bL: br([6, -46], [13, -48], [19, -44], "abanico"),
  efectos: (g, m) => arco(g, [m.mano[0] + 16, m.mano[1] - 2], 14, 20, -180, 180),
});
const AN_B = P("Remolino B", "Medio giro después: de espaldas, las cartas siguen la vuelta.", AN_A, { vista: 0.3, vuelo: [4, -2] });
const AD_ARMA = P("Tajo aéreo: arma", "Lleva la carta atrás por encima del hombro, encogido.", CUMBRE, { bD: br([-4, -46], [-9, -52], [-7, -58], "carta", 200) });
const AD_TAJO = P("Tajo aéreo", "Corta hacia delante en diagonal con la carta, estirado entero.", CUMBRE, {
  C: [0, -28], W: [2, -38], N: [4, -48], cab: [6, -56], inc: 10, vista: 0.3,
  bD: br([3, -47], [12, -44], [20, -40], "carta", 20), pL: pz([2, -28], [8, -16], [5, -10]), pD: pz([-2, -28], [-6, -16], [-10, -12]),
  efectos: (g, m) => arco(g, [m.mano[0] - 8, m.mano[1] - 4], 10, 15, -80, 30),
});
const AT_MIRA = P("Coz: mira atrás", "Mira por encima del hombro y recoge las piernas.", CUMBRE, { inc: -8, pL: pz([2, -28], [6, -20], [2, -15]), pD: pz([-2, -28], [3, -20], [-1, -15]) });
const AT_COZ = P("Coz", "Suelta las dos botas hacia atrás, el cuerpo volcado hacia delante y el abrigo abierto.", CUMBRE, {
  C: [0, -28], W: [3, -36], N: [7, -45], cab: [10, -52], inc: 20, vista: 0.3,
  pL: pz([0, -28], [-11, -26], [-20, -25], -1), pD: pz([-1, -28], [-11, -22], [-20, -20], -1),
  bD: br([6, -43], [12, -46], [17, -48], "abierta"), vuelo: [4, -4],
  efectos: (g, m) => rayas(g, [[[m.boca[0] - 46, m.boca[1] + 28], [m.boca[0] - 36, m.boca[1] + 28]]]),
});
const AU_ARMA = P("Abanico arriba: arma", "Baja el abanico delante de las rodillas, para subirlo de golpe.", CUMBRE, { bD: br([-4, -46], [0, -38], [3, -32], "abanico") });
const AU_ABANICO = P("Abanico arriba", "Sube el abanico abierto por encima de la cabeza de un golpe, las piernas colgando.", CUMBRE, {
  bD: br([-3, -47], [-1, -57], [1, -66], "abanico"), pL: pz([2, -28], [4, -14], [6, -6]), pD: pz([-2, -28], [-2, -14], [0, -6]),
  efectos: (g, m) => arco(g, [m.mano[0], m.mano[1] + 8], 9, 14, -160, -20),
});
const AB_ARMA = P("Lluvia: arma", "Sube las rodillas y alza una mano llena de cartas.", CUMBRE, { bD: br([-4, -46], [-4, -55], [-1, -62], "abanico") });
const AB_LLUVIA = P("Lluvia de cartas", "Suelta las cartas hacia abajo de un manotazo: caen en lluvia bajo sus pies.", CUMBRE, {
  bD: br([-3, -46], [1, -38], [3, -30], "abierta"), pL: pz([2, -28], [9, -24], [7, -18]), pD: pz([-2, -28], [5, -22], [3, -16]),
  efectos: (g) => { for (let i = 0; i < 4; i++) cartaEledar(g, q(-4 + i * 4, -8 + (i % 2) * 6), 1.6 + i * 0.2, "copas", 0.5); },
});

/* ---------- Especiales ---------- */

// Carta roja: la lanza por lo bajo, en arco, hacia delante
const ROJA_ARMA = P("Carta roja: arma", "Echa la mano atrás y abajo con la carta, mirando el sitio donde va a caer.", GUARDIA, {
  vista: 0.6, C: [-1, -27], W: [-2, -37], N: [-2, -47], cab: [0, -55.5], inc: 8,
  bD: br([-5, -45], [-9, -37], [-12, -30], "carta", 160), pL: pz([2, -27], [9, -1], [14, 0]), pD: pz([-3, -27], [-7, -1], [-2, 0]),
});
const ROJA_LANZA = P("Carta roja", "La suelta por lo bajo con un movimiento amplio: la carta sale en arco hacia delante.", PERFIL, {
  C: [1, -27], W: [2, -37], N: [4, -47], cab: [6, -55], vista: 0.3, inc: -6,
  bD: br([3, -46], [9, -39], [17, -35], "abierta"), pL: pz([3, -27], [11, -1], [16, 0]), pD: pz([-1, -27], [-7, -1], [-2, 0]),
});
// Fuego fatuo: ordena al zorro que corra
const FUEGO_LLAMA = P("Fuego fatuo: llama", "Chasquea los dedos y el zorro espectral se enciende a sus pies.", GUARDIA, { bD: br([-4, -46], [-6, -38], [-2, -33], "puno") });
const FUEGO_ORDENA = P("Fuego fatuo", "Señala al rival con el brazo estirado: el zorro sale corriendo envuelto en llamas.", PERFIL, {
  vista: 0.4, bD: br([2, -46], [11, -47], [20, -49], "abierta"), cara: { boca: "seria" },
});
// Los trucos (con Medio, sin carta): Rayo de escarcha y Crear fogata
const llamita = (g: CanvasRenderingContext2D, p: V, t = 0): void => {
  const x = Math.round(p[0]), y = Math.round(p[1]), v = t & 1;
  g.fillStyle = "#c8402a"; g.fillRect(x - 2, y - 2, 5, 3);
  g.fillStyle = "#ff9a4a"; g.fillRect(x - 1, y - 4 - v, 3, 4);
  g.fillStyle = "#fff1b8"; g.fillRect(x, y - 3 - v, 1, 2);
};
const ESCARCHA_ARMA = P("Rayo de escarcha: arma", "Recoge la mano junto al pecho con dos dedos estirados; la escarcha se le forma en las yemas.", GUARDIA, {
  vista: 0.7, C: [-1, -27], W: [-1, -37], N: [-1, -47], cab: [1, -55.5], cara: { boca: "seria" },
  bD: br([-4, -46], [-3, -39], [2, -43], "abierta"), pL: pz([2, -27], [8, -1], [13, 0]), pD: pz([-3, -27], [-7, -1], [-2, 0]),
  efectos: (g, m) => destellos(g, [m.mano[0] + 2, m.mano[1] - 2], "copas"),
});
const ESCARCHA = P("Rayo de escarcha", "Estira el brazo de golpe y apunta con dos dedos: el rayo de hielo sale recto, a la altura del pecho.", PERFIL, {
  C: [1, -27], W: [2, -37], N: [4, -47], cab: [6, -55], vista: 0.3, cara: { boca: "seria" },
  bD: br([3, -46], [12, -46], [21, -46], "abierta"), pL: pz([3, -27], [10, -1], [15, 0]), pD: pz([-1, -27], [-7, -1], [-2, 0]),
  vuelo: [-3, 0], efectos: (g, m) => destellos(g, [m.mano[0] + 3, m.mano[1]], "copas"),
});
const FOGATA_ARMA = P("Crear fogata: arma", "Alza la palma hacia arriba y en ella prende una llamita, que mira de reojo.", GUARDIA, {
  inc: 8, cara: { boca: "seria" }, bD: br([-4, -46], [1, -40], [7, -43], "abierta"),
  efectos: (g, m) => llamita(g, [m.mano[0] + 1, m.mano[1] - 2]),
});
const FOGATA = P("Crear fogata", "Vuelca la mano hacia el suelo, delante, inclinado: la llama cae y prende la hoguera.", PERFIL, {
  C: [0, -26], W: [2, -36], N: [5, -45], cab: [8, -52.5], inc: 18, vista: 0.4, cara: { boca: "seria" },
  bD: br([4, -44], [11, -37], [17, -30], "abierta"), pL: pz([2, -26], [10, -1], [15, 0]), pD: pz([-2, -26], [-7, -1], [-2, 0]),
});
// Paso brumoso: niebla plateada, desaparece y reaparece más arriba
const BRUMA_ENCOGE = P("Paso brumoso: se envuelve", "Se envuelve en el abrigo y una niebla plateada le rodea.", AGACHADO, {
  bD: br([-3, -34], [2, -30], [5, -33], "mazo", -80), vuelo: [0, 2],
});
const BRUMA = P("Paso brumoso", "Ha desaparecido: solo queda la niebla.", GUARDIA, { oculto: true });
const BRUMA_SALE = P("Paso brumoso: reaparece", "Reaparece más arriba saliendo de la niebla, con los brazos abiertos.", CUMBRE, {
  bD: br([-4, -46], [-11, -50], [-15, -55], "abierta"), bL: br([6, -46], [12, -50], [15, -55], "mazo", -60), cara: { boca: "seria" },
});
// Mulligan: baraja entre las dos manos, las cartas volando de una a otra
const MULL_A = P("Mulligan", "Baraja en cascada: las cartas vuelan de una mano a la otra delante del pecho.", GUARDIA, {
  vista: 1, bD: br([-5, -46], [-6, -40], [-2, -44], "mazo", -60), bL: br([6, -46], [10, -40], [7, -36], "mazo", -100), bLDelante: false,
  efectos: (g, m) => { for (let i = 0; i < 3; i++) cartaEledar(g, [m.mano[0] + 2 + i * 3, m.mano[1] + 2 + i * 2], -0.8 + i * 0.4, null, 0); },
});
const MULL_B = P("Mulligan B", "Y de vuelta: ahora la mano alta es la otra.", MULL_A, {
  bD: br([-5, -46], [-6, -38], [-3, -34], "mazo", -100), bL: br([6, -46], [10, -43], [8, -46], "mazo", -60),
});
const MULL_FIN = P("Mulligan: la mano nueva", "Abre la mano nueva en abanico y la mira, satisfecho.", GUARDIA, {
  bD: br([-4, -46], [1, -44], [6, -48], "abanico"), inc: 8, efectos: (g, m) => destellos(g, [m.mano[0] + 2, m.mano[1] - 4], "oros"),
});

/* ---------- Agarres ---------- */

const AGA_ALCANZA = P("Agarre: alcanza", "Estira la mano suelta hacia el cuello del rival.", PERFIL, {
  C: [1, -27], W: [2, -37], N: [4, -47], cab: [6, -55], bD: br([3, -46], [12, -46], [21, -46], "abierta"), pL: pz([3, -27], [10, -1], [15, 0]),
});
const SUJETA = P("Sujeta", "Le sujeta por el cuello de la ropa, con el mazo listo en la otra mano.", PERFIL, {
  bD: br([1, -46], [8, -46], [15, -46], "puno"), cara: { boca: "seria" },
});
const AG_GOLPE = P("Agarrado: corte", "Le da un corte rápido con una carta sin soltarle.", SUJETA, { bL: br([3, -46], [10, -50], [16, -48], "carta", 10), bLDelante: true, efectos: (g, m) => rayas(g, [[[m.mano[0] - 2, m.mano[1] - 6], [m.mano[0] + 6, m.mano[1] - 2]]]) });
const LAN_AD = P("Lanzar adelante", "Le empuja de un golpe de palma y le despide con un gesto de la carta.", PERFIL, {
  C: [2, -27], W: [4, -37], N: [7, -47], cab: [9, -55], vista: 0.3, bD: br([6, -46], [15, -46], [23, -47], "abierta"), pL: pz([4, -27], [12, -1], [17, 0]),
});
const LAN_AT_GIRA = P("Lanzar atrás: gira", "Gira sobre sí mismo con el rival agarrado, de frente un instante.", PIVOTE, { bD: br([-5, -46], [-12, -46], [-19, -46], "puno") });
const LAN_AT = P("Lanzar atrás", "Le suelta hacia atrás al terminar el giro, con el abrigo abierto.", PERFIL, { bD: br([0, -46], [-8, -46], [-16, -48], "abierta"), vuelo: [6, -2] });
const LAN_AR_AGACHA = P("Lanzar arriba: se agacha", "Se agacha bajo el rival para levantarlo.", AGACHADO, { bD: br([-3, -34], [4, -36], [10, -40], "puno") });
const LAN_AR = P("Lanzar arriba", "Le lanza hacia arriba con las dos manos, estirado de puntillas.", SUBE, { bD: br([-4, -48], [0, -58], [4, -66], "abierta"), bL: br([6, -48], [8, -58], [9, -66], "abierta"), bLDelante: true });
const LAN_AB_ALZA = P("Lanzar abajo: alza", "Le levanta por el cuello.", SUJETA, { bD: br([1, -46], [8, -52], [14, -58], "puno") });
const LAN_AB = P("Lanzar abajo", "Le estampa contra el suelo, agachado sobre él.", AGACHADO, { bD: br([1, -34], [8, -24], [14, -12], "puno"), efectos: (g) => polvo(g, q(16, 0), 1, 4) });
// Toque vampírico: le lee la mano y le chupa la vida
const VAMP_TOCA = P("Toque vampírico: lee", "Le toma la mano como si fuera a leérsela, inclinado hacia él.", SUJETA, { inc: 14, cab: [7, -54], bL: br([3, -46], [8, -40], [13, -40], "abierta"), bLDelante: true });
const VAMP_DRENA = P("Toque vampírico", "La palma se ensombrece y le chupa la vida: una luz oscura sube por su brazo.", VAMP_TOCA, {
  cara: { boca: "seria", ojo: "cerrado" }, efectos: (g, m) => destellos(g, [m.mano[0] - 6, m.mano[1] + 2], "oros"),
});

/* ---------- Burla, definitiva y partida ---------- */

// Afortunado: la carta rueda por los nudillos y la manda al fondo del mazo
const BURLA_A = P("Afortunado", "Hace rodar la carta por encima de los nudillos, sin mirarla.", GUARDIA, { bD: br([-4, -46], [1, -42], [6, -44], "carta", 0), inc: -6 });
const BURLA_B = P("Afortunado B", "La carta sigue rodando: ahora de canto.", BURLA_A, { bD: br([-4, -46], [1, -42], [6, -44], "carta", -90) });
const BURLA_GUINO = P("Afortunado: guiño", "La mete al fondo del mazo y guiña un ojo: «a ver qué sale».", REMATE, { cara: { boca: "sonrisa", ojo: "guino" } });
// La Estrella
const EST_ALZA = P("La Estrella: saca el arcano", "Saca un arcano mayor del mazo y lo alza por encima de la cabeza; la carta empieza a brillar.", GUARDIA, {
  vista: 1, inc: -12, bD: br([-4, -46], [-5, -56], [-3, -66], "carta", -90), cara: { boca: "seria" },
  efectos: (g, m) => destellos(g, [m.mano[0], m.mano[1] - 8], "espadas"),
});
const EST_LLAMA = P("La Estrella: la llama", "Mira al cielo con la carta en alto; se hace de noche y las estrellas empiezan a caer.", EST_ALZA, {
  cab: [2, -55], inc: -24, bL: br([6, -46], [12, -52], [16, -58], "abierta"), bLDelante: true,
  efectos: (g, m) => { destellos(g, [m.mano[0], m.mano[1] - 8], "espadas"); destellos(g, [m.mano[0] + 18, m.mano[1] - 16], "oros"); },
});
const EST_CAE = P("La Estrella", "Abre los brazos mientras cae la lluvia de estrellas, con la sonrisa de quien ya lo sabía.", GUARDIA, {
  vista: 1, bD: br([-4, -46], [-12, -52], [-18, -58], "abierta"), bL: br([6, -46], [14, -52], [20, -58], "abierta"), bLDelante: true, cara: { boca: "sonrisa" },
});
// Entrada, victoria y derrota
const ENTRA_REPARTE = P("Entrada: reparte", "Entra repartiendo cartas al aire, que vuelven solas al mazo.", GUARDIA, { bD: br([-4, -46], [3, -48], [10, -52], "abierta"), efectos: (g, m) => { for (let i = 0; i < 3; i++) cartaEledar(g, [m.mano[0] + 4 + i * 5, m.mano[1] - 6 - i * 4], i * 0.7, null, 0); } });
const ENTRA_REVERENCIA = P("Entrada: reverencia", "Hace una reverencia de mago, el mazo contra el pecho y la otra mano abierta hacia atrás.", GUARDIA, {
  C: [-1, -26], W: [1, -35], N: [5, -43], cab: [8, -49], inc: 30, bD: br([2, -42], [-5, -40], [-11, -38], "abierta"),
});
const VIC_ABANICO = P("Victoria", "Abre el mazo en un abanico enorme delante de él y sonríe, guiñando un ojo.", REMATE, {
  bD: br([-3, -46], [-8, -54], [-11, -62], "abanico"), bL: br([6, -46], [12, -41], [17, -44], "abierta"), bLDelante: true,
  cara: { boca: "sonrisa", ojo: "guino" }, efectos: (g, m) => destellos(g, m.mano, "oros"),
});
const DERROTA = P("Derrota", "Sentado en el suelo entre las cartas esparcidas, mirando una con cara de no creérselo.", SENTADO, {
  bD: br([-1, -24], [6, -19], [12, -20], "carta", -20), cara: { boca: "seria" }, inc: 18,
  efectos: (g) => { cartaEledar(g, q(-12, -2), 0.3, null, 0); cartaEledar(g, q(14, -1), -0.5, null, 0); cartaEledar(g, q(20, -2), 0.9, null, 0); },
});

/* ---------- Los golpes: claves con los tiempos de los datos sin el ritmo lento (datos/ritmo.ts estira los ligeros y medios) */

const GOLPES: Partial<Record<IdGolpe, Clave[]>> = {
  ligero: [[0, L_ARMA], [5, L_CORTE], [9, L_RECOGE], [13, GUARDIA]],
  medio: [[0, M_ARMA], [8, M_ABANICO], [12, M_SIGUE], [19, GUARDIA]],
  fuerte: [[0, F_SACA], [6, F_CARGA], [13, F_ESTOCADA], [18, F_SIGUE], [32, GUARDIA]],
  ligero_abajo: [[0, LA_ARMA], [5, LA_CORTE], [10, AGACHADO]],
  medio_abajo: [[0, MA_ARMA], [8, MA_BARRE], [14, AGACHADO]],
  fuerte_abajo: [[0, FA_ARMA], [13, FA_GOLPE], [22, AGACHADO], [34, GUARDIA]],
  ligero_arriba: [[0, mezclaE(GUARDIA, LU_DA, 0.3)], [5, LU_DA], [10, GUARDIA]],
  medio_arriba: [[0, MU_ARMA], [8, MU_ARCO], [14, GUARDIA]],
  antiaereo: [[0, AA_ARMA], [12, AA_ESPIRAL], [20, CUMBRE], [30, GUARDIA]],
  carrera: [[0, ARRANCA], [7, CA_DESLIZA], [16, AGACHADO], [26, GUARDIA]],
  aire_neutro: [[0, AN_ARMA], [6, AN_A], [12, AN_B], [20, CUMBRE]],
  aire_adelante: [[0, AD_ARMA], [8, AD_TAJO], [14, CUMBRE]],
  aire_atras: [[0, AT_MIRA], [7, AT_COZ], [12, CUMBRE]],
  aire_arriba: [[0, AU_ARMA], [7, AU_ABANICO], [12, CUMBRE]],
  aire_abajo: [[0, AB_ARMA], [10, AB_LLUVIA], [17, CUMBRE]],
  esp_lado: [[0, ROJA_ARMA], [10, ROJA_LANZA], [18, GUARDIA]],
  esp_k_fuego: [[0, FUEGO_LLAMA], [8, FUEGO_ORDENA], [20, GUARDIA]],
  esp_k_escarcha: [[0, ESCARCHA_ARMA], [8, ESCARCHA], [18, GUARDIA]],
  esp_k_fogata: [[0, FOGATA_ARMA], [11, FOGATA], [22, GUARDIA]],
  esp_abajo: [[0, MULL_A], [36, MULL_FIN], [44, GUARDIA]],
  burla: [[0, BURLA_A], [30, BURLA_GUINO], [48, GUARDIA]],
  definitiva: [[0, EST_ALZA], [20, EST_LLAMA], [38, EST_CAE], [70, MULL_FIN], [76, GUARDIA]],
  agarre: [[0, AGA_ALCANZA], [12, GUARDIA]],
  lanzar_adelante: [[0, SUJETA], [8, LAN_AD], [18, GUARDIA]],
  lanzar_atras: [[0, SUJETA], [5, LAN_AT_GIRA], [10, LAN_AT], [20, GUARDIA]],
  lanzar_arriba: [[0, SUJETA], [5, LAN_AR_AGACHA], [9, LAN_AR], [18, GUARDIA]],
  lanzar_abajo: [[0, SUJETA], [5, LAN_AB_ALZA], [11, LAN_AB], [22, AGACHADO]],
  agarre_ligero: [[0, SUJETA], [4, AG_GOLPE], [10, SUJETA]],
  agarre_medio: [[0, SUJETA], [7, AG_GOLPE], [14, LAN_AD], [20, GUARDIA]],
  agarre_fuerte: [[0, SUJETA], [14, AG_GOLPE], [20, LAN_AD], [30, GUARDIA]],
  agarre_especial: [[0, SUJETA], [5, VAMP_TOCA], [11, VAMP_DRENA], [22, GUARDIA]],
  levantarse: [[0, TUMBADO], [6, RODILLA], [12, MA_BARRE], [20, GUARDIA]],
};

/* ---------- La elección del dibujo ---------- */

export interface DibujoE { f: FotogramaE; giro?: number; espejo?: boolean }
const F = (pose: PoseE, efectos: Ef | undefined = pose.efectos, giro?: number, espejo = false): DibujoE => ({ f: { pose, fase: pose.nombre, efectos }, giro, espejo });
const previos = new WeakMap<Luchador, { estado: string; anterior: string }>();
export function anotarEstadoE(l: Luchador): void {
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
/* Salir despedido: el golpe le abre entero y, ya en el aire, gira hasta quedar con las piernas arriba (antes alternaba
   las dos poses cada 5 fotogramas y parpadeaba) */
const despedido = (t: number): PoseE => (t < 9 ? DESPEDIDO_A : t < 12 ? mezclaE(DESPEDIDO_A, DESPEDIDO_B, (t - 8) / 4) : DESPEDIDO_B);
/* La pose libre del salto según la velocidad vertical */
const poseAire = (vy: number): PoseE => (vy < -2.2 ? SUBE : vy < -0.9 ? mezclaE(SUBE, CUMBRE, 0.5) : vy <= 0.9 ? CUMBRE : vy <= 2.2 ? mezclaE(CUMBRE, CAE, 0.5) : CAE);
/* La niebla plateada del Paso brumoso */
const niebla = (k: number): Ef => (g) => {
  g.save(); g.globalAlpha = Math.max(0, 0.75 - k * 0.5);
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + k * 2, r = 6 + k * 10;
    const p = q(Math.cos(a) * r, -30 + Math.sin(a) * r * 0.8 - k * 8);
    g.fillStyle = i % 2 ? "#d8dcef" : "#aeb4d0"; g.fillRect(Math.round(p[0]) - 2, Math.round(p[1]) - 1, 4, 3);
  }
  g.restore();
};

export function dibujoEledar(l: Luchador, golpe: Golpe | null, fase: (ciclo: number) => number): DibujoE | null {
  const vy = l.vy / 100, R = l.recursos;
  if (l.estado === "ataque" && l.golpe) {
    const t = l.golpeT, id = l.golpe;
    // Lanzar carta: la secuencia aprobada (arte/eledar-lanzar.ts), con el palo de la carta de arriba
    if (id === "esp_neutral") {
      const f = fotogramaLanzar(Math.min(t, 33), paloCarta(R.m0 || 16), true);
      return f ? { f } : null;
    }
    // Paso brumoso: se envuelve, desaparece en la niebla y reaparece más arriba
    if (id === "esp_arriba") {
      if (t < 3) return F(BRUMA_ENCOGE, niebla(0));
      if (t < 11) return F(BRUMA, niebla((t - 3) / 8));
      return F(BRUMA_SALE, t < 15 ? niebla(1) : undefined);
    }
    // el Mulligan baraja en cascada (dos poses que se alternan) hasta rehacer la mano
    if (id === "esp_abajo" && t < 36) return F(ciclo([[0, MULL_A], [9, MULL_B]], 18, t));
    // la burla: la carta rueda por los nudillos hasta que la manda al fondo
    if (id === "burla" && t < 30) return F(ciclo([[0, BURLA_A], [8, BURLA_B]], 15, t));
    // los aéreos de Ligero y Fuerte usan las claves del de Medio a su propio ritmo
    let claves = GOLPES[id], tt = tiempoDibujo(id, t);
    const m = /^aire_(\w+?)_(l|f)$/.exec(id);
    if (!claves && m) {
      const base = `aire_${m[1]}` as IdGolpe;
      claves = GOLPES[base];
      const ini = golpe?.cajas[0]?.ini, iniBase = ({ neutro: 6, adelante: 8, atras: 7, arriba: 7, abajo: 10 } as Record<string, number>)[m[1]];
      if (ini && iniBase) tt = (tt * iniBase) / ini;
    }
    if (!claves) return F(GUARDIA);
    let pose = enSecuencia(claves, tt);
    // la carga (Fuerte): la carta brilla más y el pulso tiembla un píxel
    if (golpe?.carga && t === golpe.carga.t && l.carga > 0) pose = tronco(pose, 0, (l.carga >> 2) & 1);
    return F(pose);
  }
  switch (l.estado) {
    case "quieto": {
      if (l.t < 4 && (anterior(l) === "agachado" || anterior(l) === "aterrizaje")) return F(mezclaE(AGACHADO, GUARDIA, 0.6));
      if (anterior(l) === "correr" && l.t < 14) {
        if (l.t < 3) return F(mezclaE(correr(0.5), DERRAPE, 0.5));
        if (l.t < 8) return F(DERRAPE);
        return F(mezclaE(DERRAPE, ASIENTA, (l.t - 8) / 6));
      }
      if (l.t < 5 && anterior(l) === "girar") return F(ASIENTA);
      return F(reposo(l.t));
    }
    case "caminar": return F(andar(fase(CICLO_ANDAR)));
    case "correr": return F(l.t < 6 ? mezclaE(ARRANCA, correr(fase(CICLO_CORRER)), l.t / 6) : correr(fase(CICLO_CORRER)));
    case "girar": return F(l.t < 3 ? DERRAPE : l.t < 6 ? PIVOTE : mezclaE(PIVOTE, ARRANCA, 0.5), undefined, 0, l.t >= 5);
    case "agachado": return F(l.t < 2 && ["quieto", "caminar", "correr"].includes(anterior(l)) ? mezclaE(GUARDIA, AGACHADO, 0.5) : AGACHADO);
    case "presalto": return F(IMPULSO);
    case "aterrizaje": return F(l.t < 3 ? ATERRIZA : AGACHADO);
    case "aire": {
      if (l.pared !== 0 && l.t < 12) return F(SALTO_PARED);
      // la pirueta del doble salto: una sola vuelta, de frente y luego de espaldas, y vuelve a la pose del aire
      if (l.saltosUsados > 0 && l.t < 18) return F(l.t < 7 ? PIRUETA_A : l.t < 9 ? mezclaE(PIRUETA_A, PIRUETA_B, 0.5) : l.t < 16 ? PIRUETA_B : mezclaE(PIRUETA_B, poseAire(vy), 0.5));
      if (l.caidaRapida) return F(CAE_RAPIDA);
      return F(poseAire(vy));
    }
    case "esquivaAire": return F(ESQUIVA_AIRE);
    case "borde": return F(l.t < 3 ? mover(COLGADO_A, 0, 2) : ciclo([[0, COLGADO_A], [12, COLGADO_B]], 24, l.t));
    case "subirBorde": return F(l.t < 8 ? TREPA : l.t < 13 ? RODILLA : INCORPORA);
    case "agarrando": return F(SUJETA);
    case "guardia": return F(l.aturdido > 0 ? CUBRE_GOLPE : CUBRE);
    case "guardiaRota": return F(Math.floor(l.t / 14) % 2 ? ROTA_B : ROTA_A, (g) => estrellitas(g, l.t));
    case "esquiva": return F(AGAZAPA);
    case "rodar": return F(RUEDA, undefined, (Math.sign(l.vx) === l.dir || l.vx === 0 ? 1 : -1) * (Math.min(l.t, 18) / 18) * Math.PI * 2);
    case "aturdido": {
      const { atras, leve } = golpeRecibido(l);
      if (l.suelo >= 0 && !l.volteo) return F(atras ? GOLPEADO_ESPALDA : leve ? GOLPEADO_LEVE : GOLPEADO);
      if (atras) return F(DESPEDIDO_ESPALDA);
      return F(despedido(l.t));
    }
    case "tumbado": return F(TUMBADO, undefined, 0, (empujes.get(l) ?? -1) > 0);
    case "levantar": return F(l.t < 3 ? DESPEGA : l.t < 7 ? SENTADO : l.t < 13 ? RODILLA : INCORPORA, undefined, 0, l.t < 3 && (empujes.get(l) ?? -1) > 0);
    case "tech": return F(l.t < 8 ? RUEDA : INCORPORA, undefined, l.t < 8 ? (l.t / 8) * Math.PI * 2 : 0);
    case "rebote": return F(TRASTABILLA);
    case "agarrado": return F(ciclo([[0, AGARRADO_A], [10, AGARRADO_B]], 20, l.t));
    case "paralizado": return F(PARADO);
    case "reaparicion": return F(GUARDIA);
    case "ko": return F(despedido(l.t));
    case "indefenso": return F(ciclo([[0, INDEFENSO_A], [14, INDEFENSO_B]], 28, l.t));
    default: return null;
  }
}
export function dibujoAtrapadoE(t: number): DibujoE { return F(ciclo([[0, ATRAPADO_A], [10, ATRAPADO_B]], 20, t)); }
export function dibujoEntradaE(t: number): DibujoE | null {
  if (t < 0) return null;
  // las cartas suben de la mano en abanico y vuelven solas al mazo
  if (t < 40) return F(ENTRA_REPARTE, (g, m) => {
    for (let i = 0; i < 3; i++) {
      const k = ((t + i * 13) % 40) / 40, a = Math.PI * k;
      cartaEledar(g, [m.mano[0] + 4 + Math.sin(a) * (6 + i * 5), m.mano[1] - 4 - Math.sin(a) * (10 + i * 4)], k * 6 + i, null, 0);
    }
  });
  if (t < 44) return F(mezclaE(ENTRA_REPARTE, ENTRA_REVERENCIA, 0.5));
  if (t < 80) return F(tronco(ENTRA_REVERENCIA, 0, respiro(t, 30)));
  if (t < 86) return F(mezclaE(ENTRA_REVERENCIA, GUARDIA, 0.5));
  return null;
}
export function dibujoVictoriaE(t: number): DibujoE {
  if (t < 6) return F(mezclaE(GUARDIA, VIC_ABANICO, t / 6));
  return F(tronco(VIC_ABANICO, 0, respiro(t, 40)), (g, m) => destellos(g, [m.mano[0] + ((t >> 3) % 3) - 1, m.mano[1]], "oros"));
}
export function dibujoDerrotaE(t: number): DibujoE { return F(tronco(DERROTA, 0, respiro(t, 60))); }
export const conceptoDeFotogramaEledar = (f: FotogramaE): Concepto => conceptoDeFotogramaE(f);

function estrellitas(g: CanvasRenderingContext2D, t: number): void {
  for (let i = 0; i < 3; i++) {
    const a = t / 8 + (i * Math.PI * 2) / 3;
    const p = q(Math.round(Math.cos(a) * 9), -66 + Math.round(Math.sin(a) * 3));
    g.fillStyle = "#ffe08a"; g.fillRect(p[0], p[1] - 1, 1, 3); g.fillRect(p[0] - 1, p[1], 3, 1);
  }
}
/* La estela de la carta (para quien la necesite fuera del dibujo) */
export { estelaCarta, COLOR_PALO };

/* Todas las poses clave, por grupos, para la hoja de revisión */
export const POSES_ELEDAR: Record<string, PoseE[]> = {
  "Reposo y desplazamiento": [GUARDIA, GUARDIA_B, BARAJA, MIRA_CARTA, andar(0), andar(0.25), andar(0.5), andar(0.75), correr(0), correr(0.25), correr(0.5), correr(0.75), ARRANCA, DERRAPE, PIVOTE, ASIENTA],
  "Aire": [AGACHADO, IMPULSO, SUBE, CUMBRE, CAE, CAE_RAPIDA, ATERRIZA, PIRUETA_A, PIRUETA_B, ESQUIVA_AIRE, INDEFENSO_A, INDEFENSO_B, SALTO_PARED],
  "Bordes": [COLGADO_A, COLGADO_B, TREPA, RODILLA, INCORPORA],
  "Defensa y reacciones": [CUBRE, CUBRE_GOLPE, ROTA_A, ROTA_B, AGAZAPA, RUEDA, GOLPEADO, GOLPEADO_LEVE, GOLPEADO_ESPALDA, DESPEDIDO_A, DESPEDIDO_B, DESPEDIDO_ESPALDA, TUMBADO, DESPEGA, SENTADO, TRASTABILLA, AGARRADO_A, AGARRADO_B, ATRAPADO_A, ATRAPADO_B, PARADO],
  "Golpes de suelo": [L_ARMA, L_CORTE, L_RECOGE, M_ARMA, M_ABANICO, M_SIGUE, F_SACA, F_CARGA, F_ESTOCADA, F_SIGUE, LA_ARMA, LA_CORTE, MA_ARMA, MA_BARRE, FA_ARMA, FA_GOLPE, LU_DA, MU_ARMA, MU_ARCO, AA_ARMA, AA_ESPIRAL, CA_DESLIZA],
  "Aéreos": [AN_ARMA, AN_A, AN_B, AD_ARMA, AD_TAJO, AT_MIRA, AT_COZ, AU_ARMA, AU_ABANICO, AB_ARMA, AB_LLUVIA],
  "Especiales": [SACA, ARMA, LANZA, REMATE, ROJA_ARMA, ROJA_LANZA, FUEGO_LLAMA, FUEGO_ORDENA, ESCARCHA_ARMA, ESCARCHA, FOGATA_ARMA, FOGATA, BRUMA_ENCOGE, BRUMA_SALE, MULL_A, MULL_B, MULL_FIN],
  "Agarres": [AGA_ALCANZA, SUJETA, AG_GOLPE, LAN_AD, LAN_AT_GIRA, LAN_AT, LAN_AR_AGACHA, LAN_AR, LAN_AB_ALZA, LAN_AB, VAMP_TOCA, VAMP_DRENA],
  "Burla, definitiva y partida": [BURLA_A, BURLA_B, BURLA_GUINO, EST_ALZA, EST_LLAMA, EST_CAE, ENTRA_REPARTE, ENTRA_REVERENCIA, VIC_ABANICO, DERROTA],
};
