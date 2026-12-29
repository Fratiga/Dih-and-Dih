/* Brawl: el repertorio de Ryn (docs/brawl/ryn-animacion.md). Cada dibujo es una pose de cuerpo entero (PoseR,
   arte/ryn-orden.ts) en su estilo: bajita, erguida y con la barbilla alta, de gestos amplios de bardo; la daga en la mano
   lejana y el laúd a la espalda, que se descuelga para los acordes. Rápida y precisa con la daga, lenta y teatral solo
   al dar una orden. Las vistas siguen la regla de giro: de tres cuartos en reposo y al armar, casi de perfil al golpear.
   Coordenadas en píxeles desde los pies, mirando a la derecha, con las medidas de ryn-orden.ts (se dibujan encogidas
   por su estatura): cadera a 24, talle a 31, cuello a 40,5 y cabeza a 47; muslo 12,5 y pierna 12; brazo 8 y antebrazo 8.
   D: brazo y pierna cercanos a la cámara; L: lejanos (la mano de la daga).
   La cara es una plantilla recta (ryn-piezas.ts): la cabeza se inclina poco (±16°). Para tumbarse se gira el dibujo
   entero (giro), que además deja la falda y el pelo bien puestos. */
import type { Golpe, IdGolpe, Luchador } from "../sim/tipos.ts";
import { tiempoDibujo } from "../datos/ritmo.ts";
import { arco, polvo, q, rayas } from "./torvrena-fuerte.ts";
import type { Concepto, V } from "./torvrena-fuerte.ts";
import { APLOMO, GESTO, ORDEN, REMATE, conceptoR, marcasR, mezclaR, pintarPoseR, pz } from "./ryn-orden.ts";
import type { BrazoR, MarcasR, Pierna, PoseR } from "./ryn-orden.ts";
import { RYN, chispasGlamour, corazon, nota, ondaAcorde, ondaOrden, particulasEstacion } from "./ryn-piezas.ts";
import { rect } from "./pixel.ts";
import { efectosAtaqueR } from "./ryn-efectos-ataque.ts";
import { RYN_CFG } from "../sim/kit-ryn.ts";

/* ---------- Herramientas ---------- */

type Ef = (g: CanvasRenderingContext2D, m: MarcasR) => void;
/* Una pose nueva a partir de otra (la base), con los cambios que se den */
const P = (nombre: string, texto: string, base: PoseR, c: Partial<PoseR>): PoseR => ({ ...base, efectos: undefined, fondo: undefined, ...c, nombre, texto });
const br = (h: V, c: V, m: V, tipo: BrazoR["tipo"], caida?: V): BrazoR => ({ h, c, m, tipo, caida });
const L = (ang: number) => ({ mano: "L" as const, ang });
/* Todo el cuerpo se desplaza (poses que suben y bajan enteras) */
function mover(p: PoseR, dx: number, dy: number): PoseR {
  if (!dx && !dy) return p;
  const m = (v: V): V => [v[0] + dx, v[1] + dy];
  const mb = (b: BrazoR): BrazoR => ({ ...b, h: m(b.h), c: m(b.c), m: m(b.m) });
  const mp = (x: Pierna): Pierna => [m(x[0]), m(x[1]), m(x[2]), m(x[3])];
  return { ...p, C: m(p.C), W: m(p.W), N: m(p.N), cab: m(p.cab), bL: mb(p.bL), bD: mb(p.bD), pL: mp(p.pL), pD: mp(p.pD), laud: p.laud && { ...p.laud, p: m(p.laud.p) } };
}
/* El tronco de arriba (cuello, cabeza y brazos) se desplaza; el talle, la mitad; cadera y piernas, nada */
function tronco(p: PoseR, dx: number, dy: number): PoseR {
  if (!dx && !dy) return p;
  const m = (v: V): V => [v[0] + dx, v[1] + dy];
  const mb = (b: BrazoR): BrazoR => ({ ...b, h: m(b.h), c: m(b.c), m: m(b.m) });
  return { ...p, W: [p.W[0] + dx / 2, p.W[1] + dy / 2], N: m(p.N), cab: m(p.cab), bL: mb(p.bL), bD: mb(p.bD), laud: p.laud && { ...p.laud, p: m(p.laud.p) } };
}
const respiro = (t: number, periodo: number, amp = 1) => Math.round((0.5 - 0.5 * Math.cos(((t % periodo) / periodo) * Math.PI * 2)) * amp);
/* Curvas de paso: suave arranca y llega despacio; salida arranca rápido y llega despacio (los intermedios cerca del
   destino: el movimiento sale seco) */
const suave = (u: number) => u * u * (3 - 2 * u);
const salida = (u: number) => 1 - (1 - u) * (1 - u);
/* De una pose a otra en un hueco de n fotogramas (u de 0 a 1): la pose aguanta un instante cediendo un poco hacia la
   siguiente (nunca se congela) y viaja repartida por todo el resto del hueco. Mientras aguanta conserva su nombre y
   sus efectos (estelas, arcos); en camino ya no (27-dic-2026: antes cada clave se quedaba quieta y saltaba a la
   siguiente en dos fotogramas) */
function entre(A: PoseR, B: PoseR, u: number, n: number): PoseR {
  if (u <= 0) return A;
  if (n <= 5) return mezclaR(A, B, salida(u));
  const h = n >= 12 ? 0.3 : n >= 8 ? 0.22 : 0.15;
  if (u < h) return { ...mezclaR(A, B, 0.08 * (u / h), A.nombre), efectos: A.efectos, fondo: A.fondo };
  return mezclaR(A, B, 0.08 + 0.92 * suave((u - h) / (1 - h)));
}
/* Poses sostenidas en ciclo, que se funden una en otra */
function ciclo(claves: [number, PoseR][], periodo: number, t: number): PoseR {
  const x = ((t % periodo) + periodo) % periodo;
  let i = 0;
  for (let k = 0; k < claves.length; k++) if (x >= claves[k][0]) i = k;
  const A = claves[i][1], ini = claves[i][0], fin = i + 1 < claves.length ? claves[i + 1][0] : periodo, B = claves[(i + 1) % claves.length][1];
  return A === B ? A : entre(A, B, (x - ini) / (fin - ini), fin - ini);
}
/* Claves de un golpe: [fotograma, pose]. Entre cada dos, la pose aguanta y viaja (entre) */
type Clave = [number, PoseR];
function enSecuencia(claves: Clave[], t: number): PoseR {
  let i = 0;
  for (let k = 0; k < claves.length; k++) if (t >= claves[k][0]) i = k;
  const [a, A] = claves[i];
  if (i + 1 >= claves.length) return A;
  const [b, B] = claves[i + 1];
  return entre(A, B, (t - a) / (b - a), b - a);
}
/* Las piernas en el aire, recogidas bajo la falda (que se acorta para no colgar por debajo de los pies) */
function aire(p: PoseR, recoge = 1): PoseR {
  const C = p.C;
  return {
    ...p,
    pL: pz([C[0] + 2, C[1]], [C[0] + 6, C[1] + 11 + (1 - recoge) * 6], [C[0] + 9, C[1] + 13 + (1 - recoge) * 7]),
    pD: pz([C[0] - 2, C[1]], [C[0] - 3, C[1] + 14 + (1 - recoge) * 4], [C[0] + 0.5, C[1] + 17 + (1 - recoge) * 4]),
    falda: { ...p.falda, largo: 0.78, vuelo: [(p.falda?.vuelo?.[0] ?? 0), -2] },
  };
}

/* ---------- La guardia y el reposo ---------- */

/* La guardia: de tres cuartos, erguida y con la barbilla alta; la daga baja por delante en la mano lejana y la cercana
   suelta junto a la cadera. Las piernas algo abiertas, el peso en la de atrás */
export const GUARDIA: PoseR = {
  nombre: "Guardia",
  texto: "De tres cuartos, erguida y con la barbilla alta; la daga baja por delante y la otra mano suelta junto a la cadera.",
  C: [0, -24], W: [0.5, -31], N: [0.5, -40.5], cab: [1.5, -47], inc: -6, frente: 1,
  cara: { ojos: "entornados", boca: "seria" }, pelo: [-4, -1],
  bD: br([-3.5, -39], [-5.5, -32], [-4, -25], "abierta", [0, 1]),
  bL: br([3.5, -39], [7, -33.5], [10.5, -31], "agarre"),
  pL: pz([2.5, -24], [5.5, -1], [9.5, 0]), pD: pz([-2, -24], [-4, -1], [0.5, 0]),
  daga: L(-25),
};
const GUARDIA_B = P("Guardia: cambia el peso", "Pasa el peso a la pierna de delante y la cadera se mece; la falda se va con ella.", GUARDIA, {
  C: [1, -24], W: [1.5, -31], N: [1.5, -40.5], cab: [2.5, -47], inc: -8,
  bD: br([-3, -39], [-6, -33], [-3.5, -27], "abierta"),
  pL: pz([3.5, -24], [6, -1], [10, 0]), pD: pz([-1, -24], [-3.5, -1.5], [0.5, -0.5]), falda: { vuelo: [1.5, 0] },
});
/* Se coloca un mechón (27-dic-2026, revisión: «la mano se acerca, los dedos lo apartan, la cabeza acompaña, el mechón se
   mueve y la mano vuelve con naturalidad»): cuatro tiempos */
const MECHON_ALCANZA = P("Mechón: la mano sube", "La mano sube hacia la sien, sin prisa; la cabeza se ladea un poco hacia ella.", GUARDIA, {
  inc: -2, cab: [1, -47], bD: br([-3.5, -39], [-7.5, -40], [-5, -45], "abierta", [-0.5, 1]),
});
const PELO_OREJA = P("Se coloca un mechón", "Los dedos toman el mechón junto a la cara y lo apartan; la cabeza acompaña el gesto, mirando de reojo.", GUARDIA, {
  inc: 2, cab: [0.5, -46.5], cara: { ojos: "entornados", boca: "seria" }, bD: br([-3.5, -39], [-8.5, -42], [-4.5, -48.5], "abierta", [-1, 1]), pelo: [-6, -2],
});
const MECHON_LLEVA = P("Mechón: tras la oreja", "Lleva el mechón por detrás de la oreja larga, deslizando los dedos hacia atrás; la barbilla vuelve a subir.", GUARDIA, {
  inc: -9, bD: br([-3.5, -39], [-9.5, -41], [-8, -47], "abierta", [-1, 1]), pelo: [-8, -3],
});
const MECHON_BAJA = P("Mechón: la mano baja", "La mano baja resbalando por la melena hasta la cadera.", GUARDIA, {
  inc: -8, bD: br([-3.5, -39], [-7.5, -35], [-6, -30], "abierta", [-0.5, 1]), pelo: [-6, -2],
});
/* Mira el filo: la alza, la gira para ver el filo (un destello) siguiéndola con la cabeza, y la baja con un giro de muñeca */
const destello = (g: CanvasRenderingContext2D, m: MarcasR) => { const x = Math.round(m.punta[0]), y = Math.round(m.punta[1]); rect(g, x, y - 2, 1, 5, "#ffffff"); rect(g, x - 2, y, 5, 1, "#ffffff"); };
const MIRA_DAGA = P("Mira el filo", "Alza la daga delante de la cara y mira el filo con aire aburrido.", GUARDIA, {
  inc: 6, cara: { ojos: "entornados", boca: "seria" },
  // la mano por delante de la cara, no encima: mira la hoja de lado sin taparse (27-dic-2026)
  bL: br([3.5, -39], [7.5, -34], [9, -39.5], "agarre"), bLDelante: true, daga: L(-72),
});
const MIRA_GIRA = P("Mira el filo: lo gira", "Gira la hoja para que le dé la luz; un destello recorre el filo y la cabeza sigue el arma.", MIRA_DAGA, {
  inc: 8, cab: [2, -47], bL: br([3.5, -39], [8, -34.5], [9.5, -40.5], "agarre"), daga: L(-98), efectos: destello,
});
const MIRA_GIRA_B = P("Mira el filo: el otro lado", "La gira hacia el otro lado y la mira de reojo, sin interés.", MIRA_DAGA, {
  inc: 4, bL: br([3.5, -39], [7.5, -34], [8.5, -39], "agarre"), daga: L(-52),
});
const MIRA_BAJA = P("Mira el filo: la baja", "La baja con un giro de muñeca, la punta por delante.", GUARDIA, {
  inc: -4, bL: br([3.5, -39], [7.5, -34], [10, -32], "agarre"), daga: L(20),
});
/* El bucle del reposo (360 fotogramas): cambia el peso, se coloca un mechón, mira el filo. Entre las claves el cuerpo
   no se para: viaja despacio de una a otra, respira, el peso se mece, la cabeza se ladea y la mano suelta se mueve */
const BUCLE_REPOSO: Clave[] = [
  [0, GUARDIA], [70, GUARDIA_B], [116, MECHON_ALCANZA], [132, PELO_OREJA], [148, MECHON_LLEVA], [164, MECHON_BAJA], [182, GUARDIA],
  [228, MIRA_DAGA], [246, MIRA_GIRA], [264, MIRA_GIRA_B], [280, MIRA_BAJA], [296, GUARDIA_B], [334, GUARDIA], [360, GUARDIA],
];
function reposo(t: number): PoseR {
  const x = t % 360, p = enSecuencia(BUCLE_REPOSO, x);
  const mece = Math.sin((t / 170) * Math.PI * 2), deriva = Math.sin((t / 64) * Math.PI * 2);
  const vivo = { ...p, inc: p.inc + Math.sin((t / 120) * Math.PI * 2) * 2, bD: { ...p.bD, m: [p.bD.m[0] + deriva * 0.5, p.bD.m[1] + deriva * 0.3] as V } };
  return tronco(vivo, mece * 0.6, respiro(t, 96));
}

/* ---------- Desplazamiento ---------- */

/* El largo de cada ciclo (lo que avanza mientras da dos pasos) sale de la zancada: el pie apoyado retrocede la zancada
   (encogida con la estatura) en la parte del ciclo que está en el suelo, así no patina (28-dic-2026, el usuario: «van
   DEMASIADO rápidas las animaciones para la velocidad que se mueve»; correr daba un ciclo cada 22 px, menos de la
   mitad de lo que tocaba). Al correr, poco apoyo y mucho vuelo: zancadas ligeras, de puntillas */
const ZANCADA_ANDAR = 22, APOYO_ANDAR = 0.5, ZANCADA_CORRER = 24, APOYO_CORRER = 0.29;   // correr: 0,32 → 0,29 (29-dic-2026)
export const CICLO_ANDAR = Math.round((ZANCADA_ANDAR * 0.86) / APOYO_ANDAR), CICLO_CORRER = Math.round((ZANCADA_CORRER * 0.86) / APOYO_CORRER);
function pie(f: number, zancada: number, alza: number, apoyo: number): [V, V] {
  // el pie apoyado se queda en el suelo y retrocede; el que vuela avanza en arco
  const x = f < apoyo ? zancada / 2 - (f / apoyo) * zancada : -zancada / 2 + ((f - apoyo) / (1 - apoyo)) * zancada;
  const y = f < apoyo ? 0 : -Math.sin(((f - apoyo) / (1 - apoyo)) * Math.PI) * alza;
  return [[x, y - 1], [x + 4, y]];
}
/* Andar: paso corto y ligero, casi de puntillas, la barbilla alta y la daga baja. El peso pasa de una pierna a otra:
   la cadera gira con cada paso y los hombros a contrapeso, la cabeza acompaña con retraso, la falda reacciona después
   de cada paso y el pelo con otro ritmo (27-dic-2026, revisión: «el torso y la cabeza mantienen una actitud uniforme») */
function andar(f: number): PoseR {
  const [tL, pL] = pie(f, ZANCADA_ANDAR, 4, APOYO_ANDAR), [tD, pD] = pie((f + 0.5) % 1, ZANCADA_ANDAR, 4, APOYO_ANDAR);
  const fa = f * Math.PI * 2;
  const baja = Math.abs(Math.cos(fa));
  const C: V = [0.5, -24 + baja * 0.9];
  const mece = Math.sin(fa), paso2 = Math.sin(fa * 2 - 0.9), cabeza = Math.cos(fa * 2 - 0.5);
  return P("Andar", "Paso corto y ligero, casi de puntillas, con la barbilla alta; la cadera gira con cada paso, los hombros a contrapeso, y la mano suelta, la falda y la melena se mecen cada una a su ritmo.", GUARDIA, {
    C, W: [C[0] + 0.5 + mece * 0.3, C[1] - 7], N: [C[0] + 1 - mece * 0.5, C[1] - 16.5], cab: [C[0] + 2 - mece * 0.4, C[1] - 23 + cabeza * 0.4], inc: -8 + Math.sin(fa * 2) * 1.5, frente: 0.75 + mece * 0.08,
    bD: br([C[0] - 3 - mece * 0.5, C[1] - 15], [C[0] - 3 + mece * 3, C[1] - 8], [C[0] - 2 + mece * 5, C[1] - 1.5], "abierta", [-mece * 0.5, 1]),
    bL: br([C[0] + 3.5 - mece * 0.5, C[1] - 15], [C[0] + 6.5 - mece * 1.2, C[1] - 9.5], [C[0] + 9.5 - mece * 1.5, C[1] - 7.5], "agarre"), daga: L(-15 + mece * 8),
    pL: pz([C[0] + 2, C[1]], [tL[0] + 2, tL[1]], [pL[0] + 2, pL[1]]), pD: pz([C[0] - 2, C[1]], tD, pD),
    falda: { vuelo: [-1.5 + paso2 * 1.3, -Math.max(0, paso2) * 0.6] }, pelo: [-5 + Math.sin(fa * 2 - 1.8) * 0.9, -1 + Math.cos(fa * 2 - 1.8) * 0.6],
  });
}
/* Correr: inclinada hacia delante, la melena y la falda al viento y los brazos a contrapeso; el tronco sube y baja con
   cada zancada y la cabeza la sigue con retraso */
function correr(f: number): PoseR {
  const [tL, pL] = pie(f, ZANCADA_CORRER, 7, APOYO_CORRER), [tD, pD] = pie((f + 0.5) % 1, ZANCADA_CORRER, 7, APOYO_CORRER);
  const fa = f * Math.PI * 2;
  const vuelo = Math.abs(Math.sin(fa)) * 1.5;
  const C: V = [1.5, -23 - vuelo];
  const mece = Math.sin(fa), empuje = Math.sin(fa * 2 - 0.6);
  return P("Correr", "Inclinada hacia delante, con la melena y la falda al viento y los brazos a contrapeso; el tronco se adelanta con cada zancada y la cabeza la sigue.", GUARDIA, { cara: { ojos: "atentos", boca: "seria" },   // corriendo, concentrada: la altanera se queda para andar
   
    C, W: [C[0] + 2, C[1] - 7], N: [C[0] + 4.5 + empuje * 0.7, C[1] - 16], cab: [C[0] + 6.5 + Math.sin(fa * 2 - 1.1) * 0.7, C[1] - 22.5], inc: 4 + empuje * 2, frente: 0.45 + mece * 0.05,
    bD: br([C[0] + 2, C[1] - 15], [C[0] + 2 - mece * 5, C[1] - 9], [C[0] + 4 - mece * 8, C[1] - 4], "abierta", [-1, 0.6]),
    bL: br([C[0] + 5, C[1] - 15], [C[0] + 5 + mece * 5, C[1] - 9], [C[0] + 8 + mece * 6, C[1] - 6], "agarre"), daga: L(0),
    pL: pz([C[0] + 2, C[1]], [tL[0] + 3, tL[1]], [pL[0] + 3, pL[1]]), pD: pz([C[0] - 1, C[1]], [tD[0] + 1, tD[1]], [pD[0] + 1, pD[1]]),
    falda: { vuelo: [-6 + Math.sin(fa * 2 - 1.4), -1 - vuelo] }, pelo: [-11 + Math.sin(fa * 2 - 2) * 1.2, -3 + Math.cos(fa * 2 - 2)],
  });
}
const ARRANCA = P("Arranca", "Se lanza a correr: el peso muy adelante y la pierna de atrás empujando.", correr(0.25), { cara: { ojos: "atentos", boca: "seria" }, C: [1, -22], W: [3.5, -29], N: [7, -37.5], cab: [9.5, -44] });
const DERRAPE = P("Derrape", "Frena clavando el talón, echada atrás, con el brazo suelto abierto; la falda y la melena se adelantan.", GUARDIA, { cara: { ojos: "atentos", ceno: true, boca: "seria" },
  C: [-1.5, -23], W: [-2.5, -30], N: [-3, -39], cab: [-1.5, -45.5], inc: -12, frente: 0.5,
  bD: br([-4.5, -38], [-10, -37], [-14, -40], "abierta", [1, 1]), bL: br([0, -38], [5, -35], [8, -38], "agarre"), daga: L(-40),
  pL: pz([0, -23], [8, -1], [12, -1]), pD: pz([-3, -23], [-7, -1], [-3, 0]), falda: { vuelo: [5, -1] }, pelo: [2, -1],
});
const PIVOTE = P("Pivote", "Gira sobre la punta del pie, de frente un instante, con la falda abriéndose en campana.", GUARDIA, {
  frente: 1.25, cab: [0.5, -47], bD: br([-4.5, -39], [-9, -35], [-12, -31], "abierta"),
  bL: br([4.5, -39], [9, -35], [12, -32], "agarre"), daga: L(-10), falda: { vuelo: [-3, -2], abre: 3 }, pelo: [-7, -3],
});
/* Tras reflejarse en el giro, la melena y la falda siguen yendo hacia donde iba: quedan por delante y se recolocan */
const PIVOTE_B = P("Pivote: termina el giro", "Termina el giro; la melena y la falda, que aún van hacia el otro lado, la alcanzan.", PIVOTE, {
  frente: 1.1, pelo: [6, -3], falda: { vuelo: [4, -2], abre: 3 },
});
const ASIENTA = P("Asienta", "Asienta el peso tras frenar y se alisa la falda con la mano.", GUARDIA, {
  C: [0, -23.5], W: [0.5, -30.5], N: [0.5, -40], cab: [1.5, -46.5], bD: br([-3.5, -38.5], [-4, -31], [-1, -26], "abierta"),
});

/* ---------- Agacharse, saltar y caer ---------- */

export const AGACHADO = P("Agachada", "En cuclillas, ligera sobre las puntas, con la falda recogida y la daga por delante.", GUARDIA, {
  C: [-0.5, -14], W: [0.5, -21], N: [2, -30], cab: [3.5, -36.5], inc: 4,
  bD: br([-1.5, -28.5], [-4.5, -22], [-1.5, -18], "abierta"), bL: br([4, -28.5], [8, -23], [11, -21], "agarre"), daga: L(-20),
  pL: pz([2, -14], [6, 0], [10, 0]), pD: pz([-2.5, -14], [-6, 0], [-2, 0]), falda: { abre: 3 },
});
const IMPULSO = P("Impulso", "Se agacha un instante para saltar, los brazos atrás y el pecho sobre las rodillas.", AGACHADO, { cara: { ojos: "atentos", boca: "seria" },
  C: [-0.5, -15.5], W: [0.5, -22.5], N: [2.5, -31.5], cab: [4, -38], inc: 8,
  bD: br([-1.5, -31.5], [-6, -27], [-10, -24], "abierta"), bL: br([4, -31.5], [1, -26], [-3, -24], "agarre"), daga: L(170),
});
/* Despega: el cuerpo entero estirado, de puntillas, los brazos que suben; la falda y la melena se quedan abajo un
   instante (27-dic-2026, revisión: «una compresión clara antes del salto y un despegue ligero y decidido») */
const DESPEGA = P("Despega", "Se estira entera al despegar, de puntillas y con los brazos subiendo; la falda y la melena se quedan abajo un instante.", GUARDIA, { cara: { ojos: "atentos", boca: "seria" },
  C: [0, -25.5], W: [0.5, -32.5], N: [1, -42], cab: [2, -48.5], inc: -12,
  bD: br([-3.5, -40.5], [-6, -48], [-5, -56], "abierta", [0, 1]), bL: br([3.5, -40.5], [7, -48], [8.5, -56], "agarre"), daga: L(-80),
  pL: pz([2, -25.5], [3, -2.5], [5.5, 0]), pD: pz([-2, -25.5], [-2.5, -2], [0.5, 0.5]), falda: { largo: 0.92, vuelo: [0, 3] }, pelo: [0, 4],
});
const SUBE = aire(P("Sube", "Sube estirada, con la mano suelta en alto y la melena cayendo detrás.", GUARDIA, {
  C: [0, -27], W: [0.5, -34], N: [1, -43.5], cab: [2, -50], inc: -10,
  bD: br([-3.5, -42], [-5, -50], [-3, -57.5], "abierta", [-0.5, 1]), falda: { vuelo: [0, 3] }, pelo: [-2, 4],
}), 0.4);
export const CUMBRE = aire(P("Cumbre", "Arriba del todo: las piernas recogidas y los brazos abiertos; la falda y la melena flotan.", GUARDIA, {
  C: [0, -27], W: [0.5, -34], N: [1, -43.5], cab: [2, -50], inc: -8,
  bD: br([-3.5, -42], [-10, -42], [-14, -38], "abierta"), bL: br([3.5, -42], [10, -41], [14, -38], "agarre"), daga: L(-10),
  pelo: [-3, -1],
}));
const CAE = aire(P("Cae", "Cae con las piernas buscando el suelo; la falda y la melena suben con el aire.", GUARDIA, {
  C: [0, -27], W: [0.5, -34], N: [1, -43.5], cab: [2, -50], inc: -6,
  bD: br([-3.5, -42], [-8, -47], [-11, -51], "abierta", [0, -1]), bL: br([3.5, -42], [8, -46], [11, -50], "agarre"), daga: L(-60),
  pelo: [-2, -6],
}), 0.2);
const CAE_RAPIDA = P("Caída rápida", "Se deja caer recta con las piernas juntas, apretando la falda con la mano; la melena, toda hacia arriba.", CAE, { cara: { ojos: "atentos", ceno: true, boca: "seria" },
  bD: br([-3.5, -42], [-3, -35], [0, -30], "agarre"), bL: br([3.5, -42], [5, -35], [6, -29], "agarre"), daga: L(90),
  pL: pz([1, -27], [2, -14], [3, -3]), pD: pz([-1, -27], [-1, -14], [-0.5, -3]), pelo: [-1, -9], falda: { largo: 0.85, vuelo: [0, -5] },
});
const ATERRIZA = P("Aterriza", "Aterriza doblando las rodillas, ligera, y se equilibra con el brazo.", AGACHADO, { cara: { ojos: "atentos", boca: "seria" },
  C: [-0.5, -16], W: [0.5, -23], N: [2, -32], cab: [3.5, -38.5], bD: br([-1.5, -30.5], [-7, -29], [-11, -26], "abierta"), pelo: [-2, 3],
});
/* Doble salto: una pirueta con la falda abierta en campana */
const PIRUETA_A = P("Pirueta", "Da una vuelta en el aire con las piernas juntas y la falda abierta en campana, una mano en alto.", CUMBRE, {
  frente: 1.25, bD: br([-3.5, -42], [-5, -50], [-3, -57.5], "abierta"),
  pL: pz([1, -27], [2.5, -15], [2, -6]), pD: pz([-1, -27], [-0.5, -15], [0, -6]), falda: { largo: 0.78, vuelo: [-5, -3], abre: 4 }, pelo: [-7, -3],
});
const PIRUETA_B = P("Pirueta B", "Medio giro después: casi de espaldas, la falda abierta hacia el otro lado.", PIRUETA_A, { frente: 0.1, falda: { largo: 0.78, vuelo: [4, -3], abre: 4 }, pelo: [5, -3] });
const ESQUIVA_AIRE = P("Esquiva en el aire", "Se aparta en el aire encogida, con el brazo delante de la cara.", CUMBRE, {
  frente: 1.1, inc: 8, bD: br([-3.5, -42], [1, -44], [4, -48], "abierta"), bLDelante: false,
  pL: pz([2, -27], [8, -20], [5, -14]), pD: pz([-2, -27], [3, -19], [0, -14]),
});
const INDEFENSO_A = P("Indefensa", "Cae sin control, girando despacio, los brazos y las piernas sueltos.", CAE, {
  inc: -10, bD: br([-3.5, -42], [-9, -45], [-13, -42], "abierta"), cara: { ojos: "sorpresa", boca: "o" }, falda: { largo: 0.78, vuelo: [3, -4] },
});
const INDEFENSO_B = P("Indefensa B", "Y al revés: la melena hacia delante, las piernas atrás.", INDEFENSO_A, { cara: { ojos: "apretados", boca: "o" }, inc: 8, pL: pz([2, -27], [-2, -16], [-6, -9]), pelo: [3, -5], falda: { largo: 0.78, vuelo: [-4, -4] } });
const SALTO_PARED = P("Salto en la pared", "Apoya los pies en la pared y se impulsa, la falda y la melena abiertas.", CUMBRE, { cara: { ojos: "atentos", ceno: true, boca: "seria" },
  pL: pz([2, -27], [-5, -21], [-10, -15]), pD: pz([-2, -27], [-7, -19], [-11, -11]), falda: { largo: 0.78, vuelo: [5, 0] }, pelo: [4, -2],
});

/* ---------- Bordes ---------- */

const COLGADO_A = P("Colgada", "Colgada del borde con la mano suelta, la otra con la daga, y las piernas colgando bajo la falda.", GUARDIA, { cara: { ojos: "atentos", ceno: true, boca: "dientes" },
  C: [-1.5, -5], W: [-1.5, -12], N: [-1, -21.5], cab: [0.5, -28], inc: -8, frente: 0.7,
  bD: br([-2.5, -20], [1, -27], [4, -34], "agarre"), bL: br([1.5, -20], [3.5, -14], [3, -9], "agarre"), daga: L(90),
  pL: pz([0, -5], [1.5, 7], [3, 19]), pD: pz([-3, -5], [-3.5, 7], [-2.5, 19]), falda: { largo: 0.9 }, pelo: [0, 2],
});
const COLGADO_B = P("Colgada B", "Se balancea un poco: las piernas se van hacia atrás.", COLGADO_A, { pL: pz([0, -5], [-1, 7], [0, 19]), pD: pz([-3, -5], [-5.5, 7], [-6, 19]), falda: { largo: 0.9, vuelo: [-2, 0] } });
const TREPA = P("Trepa", "Sube una rodilla al borde y tira de sí misma.", AGACHADO, { cara: { ojos: "atentos", ceno: true, boca: "dientes" }, C: [-2.5, -13], bD: br([-0.5, -27.5], [3, -31], [6, -34], "agarre") });
const RODILLA = P("Rodilla", "Con una rodilla en el suelo, se impulsa para ponerse de pie.", AGACHADO, {
  // pz(cadera, tobillo, punta): el pie de delante plantado y la rodilla a la altura de la cadera; la de atrás en el suelo
  C: [-0.5, -12], W: [0.5, -19], N: [2, -28], cab: [3.5, -34.5], pL: pz([2.5, -12], [11.5, -1], [15.5, 0]), pD: pz([-2, -12], [-6, -1], [-11, 0]),
});
const INCORPORA = P("Se incorpora", "Se pone de pie sacudiéndose la falda.", GUARDIA, {
  C: [0, -22], W: [0.5, -29], N: [1, -38.5], cab: [2, -45], inc: 2, bD: br([-2.5, -37], [-3, -30], [0, -25], "abierta"),
});

/* ---------- Defensa ---------- */

/* Se cubre con el laúd: lo sostiene de canto delante del cuerpo, como un escudo, encogida detrás */
const CUBRE = P("Se cubre", "Se cubre con el laúd, de canto delante del cuerpo como un escudo, encogida detrás y con el ceño fruncido.", GUARDIA, {
  C: [-1, -23], W: [-0.5, -30], N: [0, -39.5], cab: [1, -46], inc: 8, frente: 0.9, cara: { ojos: "entornados", ceno: true, boca: "seria" },
  bD: br([-3.5, -38], [1, -32], [5, -34], "agarre"), bL: br([3.5, -38], [7, -34], [7, -40], "agarre"), bLDelante: false,
  laud: { p: [6.5, -32], ang: -82 }, daga: undefined,
  pL: pz([2, -23], [6, -1], [10, 0]), pD: pz([-3, -23], [-6, -1], [-2, 0]),
});
const CUBRE_GOLPE = P("Encaja", "El golpe le empuja el laúd contra el pecho y cierra los ojos.", CUBRE, {
  C: [-2, -23], W: [-1.5, -30], N: [-1.5, -39.5], cab: [-0.5, -46], cara: { ojos: "apretados", boca: "dientes" },
  laud: { p: [5, -32], ang: -86 }, bD: br([-5, -38], [-0.5, -32], [3.5, -34], "agarre"), bL: br([2, -38], [5.5, -34], [5.5, -40], "agarre"),
});
const ROTA_A = P("Guardia rota", "Mareada, con el laúd colgando de una mano y la cabeza dándole vueltas.", GUARDIA, {
  inc: -12, cara: { ojos: "apretados", boca: "o" },
  bD: br([-3.5, -39], [-6, -32], [-5, -24], "agarre"), bL: br([3.5, -39], [6, -32], [7, -25], "abierta"), daga: undefined,
  laud: { p: [-4, -18], ang: -100, cuerdas: false }, pelo: [-2, 1],
});
const ROTA_B = P("Guardia rota B", "Se tambalea hacia el otro lado.", ROTA_A, { cara: { ojos: "sorpresa", boca: "mueca" }, inc: 6, C: [1, -24], N: [2.5, -40.5], cab: [3.5, -47], pelo: [-6, 0] });
const AGAZAPA = P("Esquiva", "Se agacha de golpe sujetándose la falda.", AGACHADO, { C: [-1.5, -12], W: [-0.5, -19], N: [0.5, -28], cab: [2, -34.5], inc: 12, cara: { ojos: "sorpresa", boca: "seria" } });
const RUEDA = P("Rueda", "Hecha un ovillo, rueda envuelta en la falda.", AGACHADO, {
  C: [0, -13], W: [1, -19], N: [2.5, -25.5], cab: [4, -31], inc: 12,
  pL: pz([1, -13], [6, -7], [3, -3]), pD: pz([-1, -13], [3, -5], [0, -2]), bD: br([0.5, -24.5], [4, -20], [5, -15], "agarre"),
});

/* ---------- Reacciones ---------- */

const GOLPEADO = P("Golpeada", "El golpe le echa la cabeza atrás; abre la boca y la melena sale hacia delante.", GUARDIA, {
  C: [-1, -24], W: [-2.5, -31], N: [-4, -40], cab: [-4, -46.5], inc: -16, cara: { ojos: "apretados", boca: "o" }, frente: 0.6,
  bD: br([-6, -38.5], [-10, -41], [-13, -45], "abierta"), bL: br([-1, -38.5], [4, -41], [8, -44], "agarre"), daga: L(-100),
  falda: { vuelo: [3, 0] }, pelo: [4, -2],
});
const IMPACTO = P("Impacto", "El instante del golpe: se encoge, los hombros arriba y los ojos cerrados.", GUARDIA, {
  C: [-0.5, -23], W: [-1, -30], N: [-1.5, -39], cab: [-1, -45], inc: 8, cara: { ojos: "apretados", boca: "mueca" },
  bD: br([-4, -37.5], [-2, -32], [1, -35], "puno"), bL: br([2.5, -37.5], [5, -32], [6, -36], "agarre"), daga: L(-60),
  pL: pz([2, -23], [5, -1], [9, 0]), pD: pz([-2.5, -23], [-4.5, -1], [-0.5, 0]), falda: { vuelo: [2, 0] }, pelo: [2, -1],
});
const RECOMPONE = P("Se recompone", "Recupera el equilibrio sacudiendo la cabeza; la barbilla vuelve a subir.", GUARDIA, {
  C: [-0.5, -24], W: [-0.5, -31], N: [-0.5, -40.5], cab: [0.5, -47], inc: -12, cara: { ojos: "entornados", ceno: true, boca: "seria" }, pelo: [-2, 0],
});
const GOLPEADO_LEVE = P("Golpeada leve", "Un golpe flojo: se le va la cabeza atrás.", mezclaR(GUARDIA, GOLPEADO, 0.5), { cara: { ojos: "apretados", boca: "seria" } });
const GOLPEADO_ESPALDA = P("Golpeada por la espalda", "Le dan por detrás: se arquea hacia delante.", GUARDIA, {
  C: [1, -24], W: [2.5, -31], N: [5, -39.5], cab: [6.5, -45.5], inc: 14, cara: { ojos: "apretados", boca: "o" },
  bD: br([1, -38], [-3, -41], [-7, -44], "abierta"), falda: { vuelo: [-4, -1] }, pelo: [-6, -3],
});
const DESPEDIDO_A = aire(P("Despedida", "Sale despedida con los brazos y las piernas abiertos y la melena hacia atrás.", GUARDIA, {
  C: [0, -27], W: [-0.5, -34], N: [-1.5, -43.5], cab: [-1, -50], inc: -14, cara: { ojos: "cerrados", ceno: true, boca: "o" },
  bD: br([-4.5, -42], [-11, -44], [-16, -42], "abierta"), bL: br([2.5, -42], [8, -45], [12, -48], "abierta"), daga: undefined,
  pelo: [5, -3],
}), 0);
const DESPEDIDO_B = P("Despedida B", "Gira en el aire: las piernas arriba.", DESPEDIDO_A, { cara: { ojos: "apretados", boca: "o" }, pL: pz([2, -27], [11, -28], [16, -33]), pD: pz([-2, -27], [7, -30], [11, -35]), falda: { largo: 0.7, vuelo: [4, -5] } });
const DESPEDIDO_ESPALDA = P("Despedida por la espalda", "Le lanzan desde atrás: va de cabeza, con la melena por delante.", GOLPEADO_ESPALDA, { cara: { ojos: "apretados", boca: "o" },
  pL: pz([2, -24], [-4, -14], [-9, -8]), falda: { largo: 0.78, vuelo: [-6, -4] }, pelo: [6, -4],
});
/* Tumbada: se dibuja de pie y el juego gira el dibujo entero un cuarto de vuelta hacia atrás (giro), alrededor del
   centro del cuerpo; por eso va desplazada hacia atrás, para quedar en el suelo. Así la falda cubre las piernas y la
   melena se extiende por el suelo más allá de la cabeza (para ella, «arriba») */
export const GIRO_TUMBADA = -Math.PI / 2;
const TUMBADO = mover(P("Tumbada", "Tirada de espaldas, los brazos abiertos por encima de la cabeza y la melena extendida por el suelo; la falda le cubre las piernas.", GUARDIA, {
  inc: -4, frente: 0.7, cara: { ojos: "cerrados", boca: "seria" },
  bD: br([-3.5, -39], [-6, -46], [-5, -54], "abierta", [0, -1]), bL: br([3.5, -39], [6, -46], [5, -54], "abierta"), daga: undefined,
  pL: pz([2, -24], [3.5, -1], [7.5, 0]), pD: pz([-2, -24], [-1, -1], [3, 0]),
  pelo: [0, -9], falda: { vuelo: [0, 0] },
}), -24, 0);
const SENTADO = P("Sentada", "Sentada en el suelo, con las piernas dobladas a un lado y una mano apoyada.", AGACHADO, {
  C: [-2.5, -6], W: [-1.5, -13], N: [0, -22.5], cab: [1.5, -29], inc: 4,
  bD: br([-3.5, -21], [-7, -14], [-9, -7], "abierta"), bL: br([2, -21], [5, -15], [8, -12], "agarre"),
  pL: pz([0, -6], [12, -1], [16, 0]), pD: pz([-4, -6], [8, -1], [12, 0]), falda: { abre: 4 },   // las rodillas arriba, los pies en el suelo
});
const TRASTABILLA = P("Trastabilla", "Rebota y trastabilla hacia atrás agitando un brazo.", DERRAPE, { cara: { ojos: "sorpresa", boca: "o" } });
const AGARRADO_A = P("Agarrada", "La sujetan: empuja con la mano suelta, con el ceño fruncido.", GUARDIA, {
  C: [-1, -24], W: [-0.5, -31], N: [-0.5, -40.5], cab: [0.5, -47], cara: { ojos: "abiertos", ceno: true, boca: "dientes" },
  bD: br([-3.5, -38.5], [2, -36], [7, -38], "palma"),
});
const AGARRADO_B = P("Agarrada: tira", "Tira hacia atrás para soltarse, echando el peso atrás.", AGARRADO_A, { cara: { ojos: "apretados", boca: "dientes" }, C: [-2.5, -24], W: [-3, -31], N: [-4, -40.5], cab: [-3, -47], inc: -10 });
const ATRAPADO_A = P("Atrapada", "El pie atrapado: tira de la pierna con las dos manos.", AGACHADO, { C: [-1.5, -17], bD: br([-0.5, -31.5], [2, -25], [4, -17], "agarre"), cara: { ojos: "abiertos", ceno: true, boca: "dientes" } });
const ATRAPADO_B = P("Atrapada: tirón", "Otro tirón, echada atrás.", ATRAPADO_A, { cara: { ojos: "apretados", boca: "dientes" }, C: [-3, -18], N: [-1.5, -33], cab: [0, -39.5] });
const PARADO = P("Parada", "Paralizada tras la parada del rival: rígida, con la daga a medio camino.", GUARDIA, { bL: br([3.5, -39], [9, -38], [14, -39], "agarre"), daga: L(-5), cara: { ojos: "sorpresa", boca: "o" } });

/* ---------- Golpes de suelo: la daga ---------- */

// Ligero: una puñalada corta y rápida
const L_ARMA = P("Puñalada: arma", "Recoge la daga junto a la cadera, la punta hacia delante.", GUARDIA, {
  frente: 0.75, cara: { ojos: "entornados", ceno: true, boca: "seria" }, bL: br([3, -39], [1.5, -33], [-1.5, -30.5], "agarre"), daga: L(0),
});
const L_PUNAL = P("Puñalada", "Una puñalada seca y recta, casi de perfil, el brazo estirado; la otra mano atrás.", GUARDIA, {
  C: [1, -24], W: [2, -31], N: [3.5, -40], cab: [5, -46.5], inc: -4, frente: 0.45, cara: { ojos: "abiertos", ceno: true, boca: "seria" },
  bL: br([5, -38.5], [11.5, -36.5], [18, -35.5], "agarre"), bD: br([0, -38.5], [-4.5, -33], [-6.5, -27.5], "abierta"), daga: L(-3),
  pL: pz([3, -24], [9, -1], [13, 0]), pD: pz([-1, -24], [-6, -1], [-2, 0]), falda: { vuelo: [-2, 0] }, pelo: [-6, -2],
  efectos: (g, m) => rayas(g, [[[m.punta[0] - 14, m.punta[1] + 1], [m.punta[0] - 6, m.punta[1] + 1]]]),
});
const L_RECOGE = P("Puñalada: recoge", "Recoge la daga con un giro de muñeca.", GUARDIA, { bL: br([3.5, -39], [8, -35], [11, -34], "agarre"), daga: L(-50) });
// Medio: un tajo de revés, amplio
const M_ARMA = P("Tajo: arma", "Cruza la daga por delante del pecho, alta junto al hombro de atrás, y se enrosca.", GUARDIA, {
  C: [-1, -24], W: [-1, -31], N: [-1.5, -40.5], cab: [-0.5, -47], frente: 1.15, cara: { ojos: "entornados", ceno: true, boca: "seria" },
  bL: br([2.5, -39], [-1, -40], [-4.5, -43], "agarre"), bLDelante: true, daga: L(200),
  pL: pz([2, -24], [7, -2], [11, 0]), pD: pz([-3, -24], [-6, -1], [-2, 0]), pelo: [-3, 0],
});
const M_TAJO = P("Tajo", "Barre el aire de revés con la daga, el brazo estirado y el cuerpo de perfil; la falda se abre.", GUARDIA, {
  C: [1, -24], W: [2.5, -31], N: [4, -40], cab: [5.5, -46.5], inc: -6, frente: 0.4, cara: { ojos: "abiertos", ceno: true, boca: "seria" },
  bL: br([5.5, -38.5], [12.5, -38], [19.5, -37.5], "agarre"), bD: br([0.5, -38.5], [-4.5, -36], [-8.5, -33], "abierta"), daga: L(10),
  pL: pz([3, -24], [10, -1], [14.5, 0]), pD: pz([-1, -24], [-7, -1], [-3, 0]), falda: { vuelo: [-3, 0], abre: 2 }, pelo: [-7, -2],
  efectos: (g, m) => arco(g, [m.punta[0] - 10, m.punta[1] + 3], 9, 13, -70, 25),
});
const M_SIGUE = P("Tajo: sigue", "El brazo sigue hasta abajo y se endereza, la barbilla alta.", GUARDIA, {
  bL: br([3.5, -39], [8, -34], [9, -28], "agarre"), daga: L(60), cara: { ojos: "entornados", boca: "seria" },
});

/* ---------- Golpes de suelo: el laúd (Acorde) ---------- */

/* El laúd en las manos: la caja a la altura de la cadera y el mástil hacia delante y arriba; la mano lejana en el
   mástil y la cercana rasguea */
const LAUD_DELANTE = { p: [0.5, -26.5] as V, ang: -28 };
const F_DESCUELGA = P("Acorde: descuelga", "Echa la mano por encima del hombro y descuelga el laúd de la espalda.", GUARDIA, {
  frente: 1.05, inc: -8, cara: { ojos: "entornados", boca: "seria" },
  bD: br([-3.5, -39], [-8, -44], [-4.5, -50], "agarre", [-1, 1]), bL: br([3.5, -39], [6, -33], [6, -27], "agarre"), daga: L(95),
});
const F_CARGA = P("Acorde: carga", "Con el laúd delante y la mano alzada sobre las cuerdas, se echa atrás tomando aire.", GUARDIA, {
  C: [-0.5, -24], W: [-1, -31], N: [-1.5, -40.5], cab: [-0.5, -47], inc: -12, frente: 0.8, cara: { ojos: "entornados", ceno: true, boca: "seria" },
  laud: LAUD_DELANTE, daga: undefined,
  bL: br([2, -39], [6.5, -35], [10, -34], "agarre"), bD: br([-4.5, -39], [-6, -42], [-2, -40], "abierta", [-1, 0.5]),
  pL: pz([2, -24], [7, -1.5], [11, 0]), pD: pz([-3, -24], [-6, -1], [-2, 0]), pelo: [-3, 0],
});
const F_CARGA_B = P("Acorde: carga B", "Los dedos tantean las cuerdas sin soltar la nota; el laúd vibra y ella aprieta.", GUARDIA, {
  C: [-0.5, -24], W: [-1, -31], N: [-1.5, -40], cab: [-0.5, -46.5], inc: -9, frente: 0.8, cara: { ojos: "entornados", ceno: true, boca: "seria" },
  laud: { p: [0.5, -26.5], ang: -24 }, daga: undefined,
  bL: br([2, -38.5], [6.5, -34.5], [10, -33.5], "agarre"), bD: br([-4.5, -38.5], [-5, -40], [-1, -37], "abierta", [-1, 0.5]),
  pL: pz([2, -24], [7, -1.5], [11, 0]), pD: pz([-3, -24], [-6, -1], [-2, 0]), pelo: [-3, 0],
});
const F_ACORDE = P("Acorde", "Rasguea de un golpe y se inclina hacia delante: la onda de sonido sale ancha, con notas sueltas.", GUARDIA, {
  C: [1, -23.5], W: [2.5, -30.5], N: [4.5, -39.5], cab: [6, -46], inc: -2, frente: 0.5, cara: { ojos: "abiertos", ceno: true, boca: "orden" },
  laud: { p: [3.5, -28.5], ang: -15 }, daga: undefined,
  bL: br([6, -38.5], [11, -35], [14.5, -33], "agarre"), bD: br([1, -38.5], [1.5, -32], [4, -26], "abierta", [-1, 0.5]),
  pL: pz([3, -23.5], [10, -1], [14.5, 0]), pD: pz([-1, -23.5], [-7.5, -1], [-3.5, 0]), falda: { vuelo: [-4, -1] }, pelo: [-9, -3],
});
const F_SIGUE = P("Acorde: sostiene", "Sostiene la última nota con la mano en alto, satisfecha.", GUARDIA, {
  laud: LAUD_DELANTE, daga: undefined, cara: { ojos: "entornados", boca: "sonrisa" }, inc: -12,
  bL: br([3.5, -39], [7.5, -35], [11, -34], "agarre"), bD: br([-3.5, -39], [-8, -42], [-10, -48], "abierta"),
});
const LAUD_GUARDA = P("Cuelga el laúd", "Se vuelve a colgar el laúd a la espalda.", F_DESCUELGA, {});
// Agachado: puñalada al tobillo, zancadilla con la falda y acorde grave contra el suelo
const LA_ARMA = P("Al tobillo: arma", "Agachada, recoge la daga atrás, a ras del suelo.", AGACHADO, { bL: br([4, -28.5], [1, -22], [-2, -18], "agarre"), daga: L(10) });
const LA_PUNAL = P("Al tobillo", "Clava la daga a ras del suelo con el brazo estirado.", AGACHADO, {
  C: [0.5, -14], W: [2, -21], N: [4, -29.5], cab: [5.5, -36], bL: br([5.5, -28], [11, -21], [17, -15], "agarre"), daga: L(15),
  efectos: (g, m) => rayas(g, [[[m.punta[0] - 13, m.punta[1] - 2], [m.punta[0] - 5, m.punta[1] - 1]]]),
});
const MA_ARMA = P("Zancadilla: arma", "Se agacha sobre una pierna y recoge la otra bajo la falda.", AGACHADO, { pL: pz([2, -14], [7, -6], [5, -1]), falda: { abre: 2 } });
const MA_BARRE = P("Zancadilla", "Barre con la pierna estirada a ras del suelo, apoyada en la mano; la falda se levanta.", AGACHADO, { cara: { ojos: "atentos", ceno: true, boca: "seria" },
  C: [-1.5, -12], W: [-2.5, -19], N: [-3.5, -28], cab: [-2.5, -34.5], inc: -6,
  pL: pz([0.5, -12], [11, -6], [23, -2.5]), pD: pz([-3.5, -12], [-7, -1], [-3, 0]),
  bD: br([-5, -27], [-8, -19], [-9.5, -11], "abierta"), bL: br([-1, -27], [3, -31], [6, -35], "agarre"), daga: L(-60),
  falda: { vuelo: [5, -3], abre: 4 }, efectos: () => {}, fondo: (g) => polvo(g, q(20, 0), 1, 3),
});
const FA_ARMA = P("Acorde grave: arma", "Se arrodilla con el laúd en alto, de pie sobre su caja, y la mano alzada.", AGACHADO, {
  laud: { p: [6, -20], ang: -78 }, daga: undefined, inc: -4,
  bL: br([4, -28.5], [8, -26], [9, -30], "agarre"), bD: br([-1.5, -28.5], [-3, -34], [1, -37], "abierta"),
  pL: pz([2.5, -12], [11.5, -1], [15.5, 0]), pD: pz([-2, -12], [-6, -1], [-11, 0]), C: [-0.5, -12], W: [0.5, -19], N: [2, -28], cab: [3.5, -34.5],
});
const FA_GOLPE = P("Acorde grave", "Planta el laúd contra el suelo y rasguea hacia abajo: la onda corre por el suelo a los dos lados.", FA_ARMA, {
  laud: { p: [6, -10], ang: -82 }, cara: { ojos: "abiertos", ceno: true, boca: "orden" }, inc: 8,
  bL: br([4, -28], [8, -22], [9, -18], "agarre"), bD: br([-1.5, -28], [2, -22], [5, -15], "abierta"),
  efectos: (g) => polvo(g, q(8, 0), 1, 3),
});
// Hacia arriba: puñalada al aire, tajo en arco y acorde hacia arriba
const LU_PUNAL = P("Puñalada arriba", "Se pone de puntillas y clava la daga hacia arriba.", GUARDIA, {
  C: [0, -25.5], W: [0.5, -32.5], N: [1, -42], cab: [2, -48.5], inc: -14,
  bL: br([3.5, -40.5], [6, -48.5], [7.5, -56.5], "agarre"), daga: L(-85),
  pL: pz([2.5, -25.5], [5, -2], [9, 0]), pD: pz([-2, -25.5], [-3.5, -3], [0, -1]),
  efectos: (g, m) => rayas(g, [[[m.punta[0] + 1, m.punta[1] + 12], [m.punta[0] + 1, m.punta[1] + 5]]]),
});
const MU_ARMA = P("Tajo arriba: arma", "Baja la daga junto a la rodilla, preparada.", GUARDIA, { bL: br([3.5, -39], [6, -32], [6, -25], "agarre"), daga: L(40), inc: 4 });
const MU_ARCO = P("Tajo arriba", "Pasa la daga por encima de la cabeza en un arco, de delante atrás, mirando arriba.", GUARDIA, {
  C: [0, -25], W: [0.5, -32], N: [1, -41.5], cab: [2, -48], inc: -16, frente: 0.8,
  bL: br([3.5, -40], [4, -48.5], [0.5, -55.5], "agarre"), daga: L(-130), pL: pz([2.5, -25], [5, -2], [9, 0]), pD: pz([-2, -25], [-4, -2.5], [0, -1]),
  efectos: (g, m) => arco(g, [m.manoL[0] + 4, m.manoL[1] + 8], 10, 15, -170, -20),
});
const AA_ARMA = P("Acorde arriba: arma", "Se agacha con el laúd de pie delante del pecho, la mano en las cuerdas.", AGACHADO, {
  laud: { p: [4, -20], ang: -80 }, daga: undefined, bL: br([4, -28.5], [8, -27], [7, -31], "agarre"), bD: br([-1.5, -28.5], [1, -24], [4, -21], "abierta"),
});
const AA_ACORDE = P("Acorde arriba", "Se estira de puntillas con el laúd en alto y rasguea: la onda sube.", GUARDIA, {
  C: [0, -25.5], W: [0.5, -32.5], N: [1, -42], cab: [2, -48.5], inc: -16, cara: { ojos: "abiertos", ceno: true, boca: "orden" },
  laud: { p: [3.5, -45], ang: -88 }, daga: undefined,
  bL: br([3.5, -40.5], [7, -46], [6.5, -52], "agarre"), bD: br([-3.5, -40.5], [-1, -45], [2.5, -45], "abierta"),
  pL: pz([2.5, -25.5], [5, -2], [9, 0]), pD: pz([-2, -25.5], [-3.5, -3], [0, -1]), pelo: [-2, 3],
});
// A la carrera: estocada a fondo con la daga
const CA_ESTOCADA = P("Estocada a la carrera", "Se lanza a fondo con la daga por delante, el cuerpo bajo y la pierna de atrás estirada; la melena al viento.", GUARDIA, {
  C: [2, -20], W: [5, -26.5], N: [8.5, -34.5], cab: [11, -40.5], inc: 4, frente: 0.4, cara: { ojos: "abiertos", ceno: true, boca: "seria" },
  bL: br([9.5, -33], [16, -31.5], [22.5, -31], "agarre"), bD: br([6.5, -33], [2, -30], [-2, -27], "abierta"), daga: L(0),
  pL: pz([4, -20], [13, -1], [17, 0]), pD: pz([0, -20], [-12, -2], [-8, 0], -1), falda: { vuelo: [-7, -2], abre: 2 }, pelo: [-12, -3],
  efectos: (g, m) => rayas(g, [[[m.punta[0] - 20, m.punta[1]], [m.punta[0] - 8, m.punta[1]]], [[m.punta[0] - 18, m.punta[1] + 3], [m.punta[0] - 9, m.punta[1] + 3]]]),
});

/* ---------- Aéreos ---------- */

// A la carrera con Medio: el batazo (29-dic-2026, el usuario: «¿no tendría más sentido que tomara el laúd desde el
// mango para pegar como si fuese un bate?»). Agarra el laúd por el mástil con las dos manos, lo echa atrás por encima
// del hombro y lo pasa de lado a la altura del pecho, con la caja por delante; el laúd sigue de largo hasta la espalda.
// El laúd se dibuja desde la caja con el mástil hacia ang: las manos van en la punta del mástil
const BT_ARMA = P("Batazo: arma", "Sin dejar de correr, agarra el laúd por el mástil con las dos manos y lo echa atrás por encima del hombro, como un bate.", GUARDIA, {
  C: [0.5, -22.5], W: [0, -29.5], N: [-0.5, -38.5], cab: [1, -45], inc: -6, frente: 0.85, cara: { ojos: "atentos", ceno: true, boca: "seria" },
  laud: { p: [-14, -52], ang: 47 }, daga: undefined,
  bL: br([2, -38], [1, -33], [-1, -38], "agarre"), bD: br([-3, -38], [-4, -33], [-2, -37], "agarre"),
  pL: pz([2.5, -22.5], [10, -1], [14, 0]), pD: pz([-1.5, -22.5], [-9, -2], [-5, 0], -1), falda: { vuelo: [-5, -2], abre: 2 }, pelo: [-10, -3],
});
const BT_GOLPE = P("Batazo", "Pasa el laúd de lado a la altura del pecho con todo el cuerpo detrás, la caja por delante.", GUARDIA, {
  C: [2, -21.5], W: [4, -28], N: [7, -36.5], cab: [9, -42.5], inc: 2, frente: 0.45, cara: { ojos: "abiertos", ceno: true, boca: "dientes" },
  laud: { p: [28, -33], ang: 180 }, daga: undefined,
  bL: br([8, -35.5], [11, -31], [9, -33], "agarre"), bD: br([5, -35.5], [8, -31], [8, -33], "agarre"),
  pL: pz([4, -21.5], [13, -1], [17, 0]), pD: pz([0, -21.5], [-11, -2], [-7, 0], -1), falda: { vuelo: [-7, -2], abre: 3 }, pelo: [-12, -3],
});
const BT_SIGUE = P("Batazo: sigue", "El laúd sigue de largo por encima del otro hombro y ella frena, satisfecha.", GUARDIA, {
  C: [1.5, -22], W: [2.5, -29], N: [4, -38], cab: [5.5, -44.5], inc: -8, frente: 0.7, cara: { ojos: "entornados", boca: "sonrisa" },
  laud: { p: [-6, -50], ang: 42 }, daga: undefined,
  bL: br([5.5, -37.5], [8, -33], [6, -38], "agarre"), bD: br([2.5, -37.5], [4, -33], [5, -38], "agarre"),
  pL: pz([3.5, -22], [11, -1], [15, 0]), pD: pz([-0.5, -22], [-8, -1], [-4, 0]), falda: { vuelo: [3, -1], abre: 2 }, pelo: [-4, 1],
});
// A la carrera con Fuerte: el mazazo. Levanta el laúd por el mástil por encima de la cabeza y lo estampa contra el suelo
// delante, sin dejar de correr; al dar, suena un acorde que corre a ras del suelo
const LZ_ARMA = P("Mazazo: arma", "Sin dejar de correr, levanta el laúd por encima de la cabeza, agarrado del mástil con las dos manos.", GUARDIA, {
  C: [0.5, -23], W: [0, -30], N: [-0.5, -39], cab: [0.5, -45.5], inc: -14, frente: 0.85, cara: { ojos: "abiertos", ceno: true, boca: "dientes" },
  laud: { p: [-12, -57], ang: 25 }, daga: undefined,
  bL: br([2, -38.5], [4, -45], [1, -51], "agarre"), bD: br([-3, -38.5], [-2, -45], [0, -50], "agarre"),
  pL: pz([2.5, -23], [10, -1], [14, 0]), pD: pz([-1.5, -23], [-9, -2], [-5, 0], -1), falda: { vuelo: [-5, -2], abre: 2 }, pelo: [-10, -2],
});
const LZ_GOLPE = P("Mazazo", "Estampa el laúd contra el suelo delante, doblada sobre él: suena el acorde y la onda corre por el suelo.", GUARDIA, {
  C: [2, -19], W: [5, -25], N: [9, -32.5], cab: [11.5, -38], inc: 14, frente: 0.45, cara: { ojos: "abiertos", ceno: true, boca: "orden" },
  laud: { p: [26, -6], ang: -128 }, daga: undefined,
  bL: br([10, -31], [14, -27], [12, -24], "agarre"), bD: br([7, -31], [10, -26], [11, -23], "agarre"),
  pL: pz([4, -19], [13, -1], [17, 0]), pD: pz([0, -19], [-11, -2], [-7, 0], -1), falda: { vuelo: [-6, -2], abre: 3 }, pelo: [-8, 1],
});
const LZ_SIGUE = P("Mazazo: sigue", "Deja el laúd apoyado en el suelo un instante y se yergue sobre él, sonriendo.", GUARDIA, {
  C: [1.5, -21], W: [3.5, -27.5], N: [6, -36], cab: [8, -42], inc: 6, frente: 0.55, cara: { ojos: "entornados", boca: "sonrisa" },
  laud: { p: [25, -4], ang: -128 }, daga: undefined,
  bL: br([7, -35], [11, -29], [11, -22], "agarre"), bD: br([4, -35], [8, -29], [10, -22], "agarre"),
  pL: pz([3.5, -21], [11, -1], [15, 0]), pD: pz([-0.5, -21], [-8, -1], [-4, 0]), falda: { vuelo: [2, -1], abre: 2 }, pelo: [-4, 1],
});
const AN_ARMA = P("Vuelta: arma", "Recoge las piernas y los brazos antes de girar.", CUMBRE, { bD: br([-3.5, -42], [-1, -38], [2, -40], "abierta"), bL: br([3.5, -42], [5, -37], [3, -36], "agarre"), daga: L(180) });
const AN_A = P("Vuelta con la falda", "Gira en el aire con la falda abierta del todo, como una peonza, y la daga por fuera.", CUMBRE, {
  frente: 1.25, bD: br([-3.5, -42], [-10, -43], [-15, -41], "abierta"), bL: br([3.5, -42], [10, -42], [16, -41], "agarre"), daga: L(0),
  falda: { largo: 0.72, vuelo: [-6, -4], abre: 5 }, pelo: [-8, -3],
  efectos: (g, m) => arco(g, [m.pecho[0], m.pecho[1] + 8], 15, 19, -200, 20),
});
const AN_B = P("Vuelta B", "Medio giro después: casi de espaldas, la falda abierta hacia el otro lado.", AN_A, { frente: 0.1, falda: { largo: 0.72, vuelo: [5, -4], abre: 5 }, pelo: [6, -3], efectos: undefined });
const AD_ARMA = P("Puñalada aérea: arma", "Lleva la daga atrás por encima del hombro, encogida.", CUMBRE, { bL: br([3.5, -42], [1, -47], [-2, -51], "agarre"), bLDelante: true, daga: L(210) });
const AD_PUNAL = P("Puñalada aérea", "Se lanza entera hacia delante en diagonal, como una flecha: la daga por delante y las piernas estiradas detrás.", CUMBRE, {
  C: [0, -27], W: [2.5, -33.5], N: [6, -41.5], cab: [8.5, -47.5], inc: 8, frente: 0.35,
  bL: br([6.5, -40], [12.5, -37.5], [18.5, -34.5], "agarre"), daga: L(22), bD: br([2, -40], [-4, -42], [-9, -45], "abierta"),
  pL: pz([1.5, -27], [-7, -20.5], [-12, -16]), pD: pz([-1, -27], [-10, -18.5], [-15, -14]), falda: { largo: 0.72, vuelo: [-7, -3] }, pelo: [-10, -3],
  efectos: (g, m) => rayas(g, [[[m.punta[0] - 14, m.punta[1] - 6], [m.punta[0] - 5, m.punta[1] - 2]], [[m.punta[0] - 12, m.punta[1] - 2], [m.punta[0] - 5, m.punta[1] + 1]]]),
});
const AT_MIRA = P("Taconazo: mira atrás", "Mira por encima del hombro y recoge las piernas.", CUMBRE, { inc: -6, pL: pz([2, -27], [6, -19], [2, -14]), pD: pz([-2, -27], [3, -19], [-1, -14]) });
const AT_TACON = P("Taconazo", "Suelta un taconazo hacia atrás, volcada hacia delante; la falda se abre detrás.", CUMBRE, {
  C: [0, -27], W: [2.5, -33.5], N: [5.5, -42], cab: [7.5, -48.5], inc: 12, frente: 0.4,
  pL: pz([1, -27], [4, -18], [1, -12]), pD: pz([-1, -27], [-11, -25], [-21, -23], -1),
  bD: br([4.5, -40.5], [10, -43], [14, -45], "abierta"), falda: { largo: 0.72, vuelo: [-8, -5], abre: 3 }, pelo: [-4, -4],
  efectos: (g, m) => rayas(g, [[[m.boca[0] - 38, m.boca[1] + 24], [m.boca[0] - 30, m.boca[1] + 24]]]),
});
const AU_ARMA = P("Puñalada al cielo: arma", "Baja la daga delante de las rodillas, para subirla de golpe.", CUMBRE, { bL: br([3.5, -42], [6, -35], [5, -29], "agarre"), daga: L(80) });
const AU_PUNAL = P("Puñalada al cielo", "Se estira entera en vertical, de la punta de los pies a la de la daga, que sube por encima de la cabeza de un golpe.", CUMBRE, {
  C: [0, -28], W: [0.5, -35], N: [1, -44.5], cab: [1.5, -51], inc: -16, frente: 0.8,
  bL: br([3.5, -43], [4.5, -51.5], [5, -60], "agarre"), daga: L(-90), bD: br([-3.5, -43], [-4.5, -36], [-3.5, -29], "abierta"),
  pL: pz([1, -28], [1.5, -4], [3.5, -2]), pD: pz([-1, -28], [-1, -4], [1, -1.5]), falda: { largo: 0.85, vuelo: [0, 2] }, pelo: [0, 4],
  efectos: (g, m) => arco(g, [m.manoL[0], m.manoL[1] + 7], 8, 12, -160, -20),
});
const AB_ARMA = P("Acorde hacia abajo: arma", "Sube las rodillas con el laúd bajo el pecho, el mástil hacia abajo.", CUMBRE, {
  laud: { p: [3, -26], ang: 70 }, daga: undefined, bL: br([3.5, -42], [6, -36], [5, -30], "agarre"), bD: br([-3.5, -42], [-3, -36], [-1, -32], "abierta"),
  pL: pz([2, -27], [9, -23], [7, -17]), pD: pz([-2, -27], [5, -21], [3, -15]),
});
const AB_ACORDE = P("Acorde hacia abajo", "Abre las piernas y rasguea hacia el suelo entre ellas: la onda baja bajo sus pies.", AB_ARMA, {
  laud: { p: [3, -22], ang: 80 }, cara: { ojos: "abiertos", ceno: true, boca: "orden" }, inc: 12,
  pL: pz([2, -27], [10, -19], [14, -11]), pD: pz([-2, -27], [-8, -18], [-12, -10]), falda: { largo: 0.7, vuelo: [0, -3], abre: 5 },
  bD: br([-3.5, -42], [0, -35], [3, -28], "abierta"),
});

/* ---------- La Orden imperiosa (la animación de referencia, en el juego) ----------
   Las cuatro poses aprobadas (ryn-orden.ts). En la palabra, el gesto depende de la orden (la dirección mantenida):
   «¡Fuera!» es la pose aprobada, el dedo que señala; «¡Ven!», la palma hacia arriba que llama, echada atrás;
   «¡Al suelo!», el dedo hacia el suelo delante del rival; «¡Alto!», la palma de cara, el brazo recto. */
const ORDEN_VEN = P("3. Orden: ¡Ven!", "Echada atrás, con el codo doblado y la palma alzada, lo llama con los dedos: «¡ven!».", ORDEN, {
  C: [-0.5, -23.5], W: [0, -30.5], N: [0.5, -39.5], cab: [1.5, -46], inc: -14, frente: 0.6,
  bD: br([1, -37.5], [8.5, -36.5], [12, -41.5], "palma", [-1, 0.8]),
  pL: pz([2, -23.5], [10, -1], [14, -1.5]), pD: pz([-2.5, -23.5], [-6, -1], [-2, 0]), falda: { vuelo: [2, 0], abre: 1 }, pelo: [-2, 0],
});
const ORDEN_SUELO = P("3. Orden: ¡Al suelo!", "Señala el suelo delante del rival con el brazo estirado hacia abajo, inclinada sobre él.", ORDEN, {
  C: [1, -22.5], W: [3.5, -29.5], N: [6.5, -38.5], cab: [9, -45], inc: 6,
  bD: br([5, -37], [11, -32], [16, -27], "senala", [-1, 0.6]),
});
const ORDEN_ALTO = P("3. Orden: ¡Alto!", "Erguida y plantada, la palma de cara al rival y el brazo recto a la altura del hombro: «¡alto!».", ORDEN, {
  C: [0.5, -24], W: [1.5, -31], N: [2.5, -40.5], cab: [4, -47], inc: -12, frente: 0.55,
  bD: br([2.5, -38.5], [10, -39.5], [17.5, -40.5], "palma", [-1, 0.8]),
  pL: pz([2.5, -24], [9, -1], [13, 0]), pD: pz([-1.5, -24], [-7, -1], [-3, 0]), falda: { vuelo: [-2, 0], abre: 2 }, pelo: [-5, -1],
});
const VARIANTE_ORDEN = [ORDEN, ORDEN_VEN, ORDEN, ORDEN_SUELO, ORDEN_ALTO];
/* Cada orden acaba con su remate (27-dic-2026, revisión: «evitar que todas terminen con la misma pose mecánica»): tras
   «¡Fuera!», la mano en la cadera (el remate aprobado); tras «¡Ven!», todavía lo llama con el dedo, sonriendo; tras
   «¡Al suelo!», se echa la melena atrás; tras «¡Alto!», baja la palma despacio, seria */
const REMATE_VEN = P("4. Remate: ¡ven!", "Todavía lo llama con un dedo, a la altura del hombro, con media sonrisa.", REMATE, {
  bD: br([-4, -39], [0.5, -36.5], [2.5, -41.5], "senala", [-1, 1]), inc: -14, cara: { ojos: "entornados", boca: "sonrisa" },
});
const REMATE_SUELO = P("4. Remate: ¡al suelo!", "Se echa la melena atrás con la mano, mirándolo desde arriba.", REMATE, {
  bD: br([-3.5, -39], [-9, -43], [-6, -49], "abierta", [-1, 1]), pelo: [-7, -3], inc: -16, cara: { ojos: "entornados", boca: "sonrisa" },
});
const REMATE_ALTO = P("4. Remate: ¡alto!", "Baja la palma despacio sin dejar de mirarlo, seria y erguida.", REMATE, {
  C: [0.5, -24], W: [1, -31], N: [1.5, -40.5], cab: [2.5, -47],
  bD: br([2, -38.5], [7.5, -34.5], [10, -31], "palma", [-1, 0.8]), inc: -12, cara: { ojos: "entornados", ceno: true, boca: "seria" },
});
const VARIANTE_REMATE = [REMATE, REMATE_VEN, REMATE, REMATE_SUELO, REMATE_ALTO];
const desdeMano = (m: MarcasR): V => (m.dedo[0] || m.dedo[1] ? m.dedo : [m.mano[0] + 3, m.mano[1]]);
/* La orden fotograma a fotograma (60 por segundo). Normal (44 fotogramas, la palabra en el 16): guardia 0-2, aplomo
   3-7 (se echa la melena atrás), gesto 8-14 (toma aire: sube un píxel), la palabra 15-24 (anillos que se abren desde
   el dedo y chispas del Glamour), remate 25-38 (respira y quedan chispas) y vuelta a la guardia 39-43. Con el Manto
   (30 fotogramas, la palabra en el 9) se salta el aplomo. Potenciada: más anillos y más chispas. */
export function fotogramaOrden(t: number, orden: number, pot: boolean, manto = false): { pose: PoseR; efectos?: Ef } {
  const W0 = manto ? RYN_CFG.ordenMantoT : RYN_CFG.ordenT;
  const ORD = VARIANTE_ORDEN[orden] ?? ORDEN, REM = VARIANTE_REMATE[orden] ?? REMATE;
  const chispas = (g: CanvasRenderingContext2D, m: MarcasR, n: number, r: number) => chispasGlamour(g, m.pecho, r, n, t);
  const dedo = pot ? (g: CanvasRenderingContext2D, m: MarcasR) => chispas(g, { ...m, pecho: m.dedo }, 5, 3) : undefined;
  const GESTO_AIRE = tronco(GESTO, 0, -1);   // toma aire: sube un píxel
  // hasta el gesto: con el aplomo (normal) o directa (con el Manto)
  if (!manto) {
    if (t < 3) return { pose: entre(GUARDIA, APLOMO, t / 3, 3) };
    if (t <= 6) {
      // se echa la melena atrás: la inercia crece fotograma a fotograma
      const k = (t - 3) / 3;
      return { pose: { ...APLOMO, pelo: [-2 - k * 4, -k * 3] } };
    }
    if (t < 12) return { pose: entre(APLOMO, GESTO, (t - 7) / 5, 5) };
  } else if (t < W0 - 3) return { pose: entre(GUARDIA, GESTO, t / (W0 - 3), W0 - 3) };
  if (t < W0 - 3) return { pose: GESTO_AIRE, efectos: t >= W0 - 5 ? dedo : undefined };
  // el gesto se construye en los tres fotogramas antes de la palabra (antes saltaba en uno; la palabra sale igual)
  if (t < W0) return { pose: mezclaR(GESTO_AIRE, ORD, [0.25, 0.55, 0.85][t - (W0 - 3)]), efectos: dedo };
  if (t < W0 + 9) {
    const k = (t - W0) / 8;
    return {
      pose: ORD,
      efectos: (g, m) => {
        const d = desdeMano(m);
        ondaOrden(g, d, 1, k);
        if (pot) ondaOrden(g, [d[0] + 2, d[1]], 1, Math.max(0, k - 0.25));
        chispas(g, m, pot ? 11 : 7, pot ? 13 : 10);
        if (pot) chispasGlamour(g, m.cab, 9, 5, t + 20);
      },
    };
  }
  const rem = W0 + 9, paso = manto ? 3 : 4, finRemate = manto ? rem + 8 : rem + 13;
  if (t < rem + paso) return { pose: entre(ORD, REM, (t - rem) / paso, paso) };
  if (t < finRemate) {
    const queda = finRemate - t;
    return { pose: tronco(REM, 0, respiro(t, 24)), efectos: (g, m) => chispasGlamour(g, m.pecho, 9, Math.min(pot ? 7 : 4, Math.ceil(queda / 2)), t) };
  }
  const total = manto ? 30 : 44;
  return { pose: entre(REM, GUARDIA, Math.min(1, (t - finRemate + 1) / (total - finRemate)), total - finRemate) };
}

/* ---------- Especiales ---------- */

// Burla cruel: se lleva la mano a la boca y le suelta el insulto
const BC_ARMA = P("Burla cruel: toma aire", "Echada atrás, se lleva la mano junto a la boca con una media sonrisa: va a decirle algo.", GUARDIA, {
  C: [-0.5, -24], W: [-1, -31], N: [-1.5, -40.5], cab: [-0.5, -47], inc: -10, cara: { ojos: "entornados", boca: "sonrisa" },
  bD: br([-4.5, -39], [0, -37.5], [4, -42.5], "palma", [-1, 1]), pelo: [-3, 0],
});
const BC_SUELTA = P("Burla cruel", "Se inclina hacia él con la mano abierta junto a la boca y se lo suelta: el insulto sale volando.", GUARDIA, {
  C: [1, -24], W: [2.5, -31], N: [4, -40], cab: [6, -46.5], inc: -2, frente: 0.6, cara: { ojos: "abiertos", ceno: true, boca: "orden" },
  bD: br([3, -38.5], [8, -40], [10.5, -45], "palma", [-1, 1]), bL: br([4.5, -38.5], [3, -32], [0, -27.5], "agarre"), daga: L(110),
  pL: pz([3, -24], [8.5, -1], [12.5, 0]), pD: pz([-1, -24], [-6, -1], [-2, 0]), pelo: [-6, -2],
});
const BC_REMATE = P("Burla cruel: se ríe", "Se ríe tapándose la boca con el dorso de la mano, echada atrás, con los hombros arriba y los ojos cerrados.", REMATE, {
  C: [-0.5, -24], W: [-1, -31], N: [-1.5, -41], cab: [-0.5, -47.5], inc: -14, cara: { ojos: "cerrados", boca: "sonrisa" },
  bD: br([-4.5, -39.5], [-1, -38.5], [3, -42.5], "puno"), pelo: [-3, 0],
});
const BC_RIE = P("Burla cruel: se ríe B", "La risa le sacude los hombros.", BC_REMATE, { N: [-1.5, -40], cab: [-0.5, -46.5], bD: br([-4.5, -38.5], [-1, -37.5], [3, -41.5], "puno"), inc: -10 });
// Paso feérico: gira sobre sí misma, se deshace en hojas (o copos, pétalos o chispas) y reaparece
const PASO_GIRA = P("Paso feérico: gira", "Gira sobre la punta del pie con los brazos recogidos y la falda en campana; la estación empieza a envolverla.", GUARDIA, {
  frente: 1.25, inc: -10, cara: { ojos: "cerrados", boca: "sonrisa" },
  bD: br([-4, -39], [-2, -45], [1, -50], "abierta"), bL: br([4, -39], [6, -34], [3, -31], "agarre"), bLDelante: true, daga: L(100),
  pL: pz([1, -25], [2, -2], [5, -1]), pD: pz([-1, -25], [-1.5, -2], [2, -1]), C: [0, -25], W: [0.5, -32], N: [0.5, -41.5], cab: [1.5, -48],
  falda: { vuelo: [-4, -3], abre: 4 }, pelo: [-8, -4],
});
const PASO_OCULTA = P("Paso feérico", "Ha desaparecido: solo quedan las hojas de su estación.", GUARDIA, { oculto: true });
const PASO_SALE = aire(P("Paso feérico: aparece", "Reaparece con los brazos abiertos y la falda flotando, entre las hojas de su estación.", GUARDIA, {
  C: [0, -27], W: [0.5, -34], N: [1, -43.5], cab: [2, -50], inc: -12, cara: { ojos: "entornados", boca: "sonrisa" },
  bD: br([-3.5, -42], [-10, -46], [-14, -51], "abierta"), bL: br([3.5, -42], [10, -46], [14, -50], "agarre"), daga: L(-40),
  pelo: [-3, -5],
}));
// La pequeña cabaña: se arrodilla y dibuja el círculo con la mano en el suelo
const CAB_ALZA = P("La pequeña cabaña: conjura", "Alza la mano con los dedos abiertos y murmura el conjuro, los ojos cerrados.", GUARDIA, {
  inc: -12, cara: { ojos: "cerrados", boca: "o" }, bD: br([-3.5, -39], [-7, -45], [-5, -52], "abierta"), pelo: [-4, -2],
});
const CAB_TOCA = P("La pequeña cabaña", "Se arrodilla y apoya la palma en el suelo: la cúpula brota a su alrededor.", RODILLA, {
  cara: { ojos: "entornados", boca: "seria" }, inc: 8,
  bD: br([-0.5, -26.5], [3, -18], [6, -11], "abierta"), bL: br([3.5, -26.5], [6, -20], [9, -17], "agarre"), daga: L(-30),
  efectos: (g, m) => chispasGlamour(g, [m.mano[0] + 2, m.mano[1] + 2], 6, 5, 0),
});
// La ballesta: la saca de la cadera, apunta casi de perfil y dispara
const BAL_SACA = P("Ballesta: la saca", "Saca la ballesta de mano de la cadera sin dejar de mirarlo.", GUARDIA, {
  frente: 0.8, cara: { ojos: "entornados", ceno: true, boca: "seria" }, bD: br([-3.5, -39], [-5, -32], [-1, -28], "agarre"), ballesta: 30,
});
const BAL_APUNTA = P("Ballesta: apunta", "Apunta con el brazo estirado y un ojo entornado, casi de perfil; la daga atrás.", GUARDIA, {
  C: [0.5, -24], W: [1.5, -31], N: [2.5, -40.5], cab: [4, -47], inc: -2, frente: 0.4, cara: { ojos: "entornados", ceno: true, boca: "seria" },
  bD: br([3, -39], [10, -38.5], [17, -38.5], "agarre"), ballesta: 0, bL: br([4, -39], [1, -33], [-2, -29], "agarre"), daga: L(120),
  pL: pz([2.5, -24], [8, -1], [12, 0]), pD: pz([-1.5, -24], [-6, -1], [-2, 0]),
});
const BAL_DISPARA = P("Ballesta: dispara", "El disparo le sube la mano; el virote sale recto.", BAL_APUNTA, {
  bD: br([2.5, -39], [9.5, -40.5], [16, -42.5], "agarre"), ballesta: -14, cab: [3.5, -47], C: [0, -24], W: [1, -31], N: [2, -40.5],
  efectos: (g, m) => rayas(g, [[[m.mano[0] + 9, m.mano[1] - 1], [m.mano[0] + 15, m.mano[1] - 1]]]),
});
const BAL_CLIC = P("Ballesta: clic", "Clic: no quedan virotes. Mira la ballesta con fastidio.", BAL_APUNTA, {
  inc: 10, cara: { ojos: "sorpresa", ceno: false, boca: "o" }, bD: br([3, -39], [8, -36], [10, -40], "agarre"), ballesta: -40,
});
// Persona encantadora: se acerca y le habla al oído
const ENC_SE_ACERCA = P("Persona encantadora: se acerca", "Se acerca de puntillas sin soltarle, con una sonrisa.", GUARDIA, {
  C: [1, -24.5], W: [2.5, -31.5], N: [4, -41], cab: [6, -47.5], inc: -10, frente: 0.6, cara: { ojos: "entornados", boca: "sonrisa", rubor: true },
  bD: br([3, -39], [8, -40], [12, -42], "agarre"), pL: pz([3, -24.5], [7, -1.5], [11, -0.5]), pD: pz([-1, -24.5], [-4, -2], [0, -1]),
});
const ENC_SUSURRA = P("Persona encantadora", "Le levanta la barbilla con un dedo y le susurra algo; los corazones le salen de la cabeza.", ENC_SE_ACERCA, {
  cab: [6.5, -48], cara: { ojos: "cerrados", boca: "sonrisa", rubor: true }, bD: br([3, -39], [9, -41], [13.5, -45], "senala"),
  efectos: (g, m) => { corazon(g, [m.dedo[0] + 2, m.dedo[1] - 10]); corazon(g, [m.dedo[0] + 8, m.dedo[1] - 6], RYN.glamourL); },
});
const ENC_EMPUJA = P("Persona encantadora: le suelta", "Le aparta con un toque de la palma, como quien despide a un admirador.", GUARDIA, {
  cara: { ojos: "entornados", boca: "sonrisa" }, bD: br([1, -39], [8, -39], [14, -40], "palma"), frente: 0.7,
});
// El laúd (la burla): toca de verdad, un segundo entero
const TOCA_A = P("Toca el laúd", "Toca el laúd con los ojos cerrados, meciéndose; las notas suben.", GUARDIA, {
  inc: -10, cara: { ojos: "cerrados", boca: "sonrisa" }, laud: LAUD_DELANTE, daga: undefined,
  bL: br([3.5, -39], [7.5, -35], [11, -34], "agarre"), bD: br([-3.5, -39], [-3, -32], [1, -29], "abierta"),
});
const TOCA_B = P("Toca el laúd B", "Rasguea hacia abajo y la cadera se mece al otro lado.", TOCA_A, {
  C: [0.5, -24], W: [1, -31], N: [1.5, -40.5], cab: [2.5, -47], bD: br([-3, -39], [-1.5, -32], [2, -26.5], "abierta"), falda: { vuelo: [1.5, 0] },
});
// El Manto de majestad: alza los brazos, se envuelve en luz y queda resplandeciente
const DEF_ALZA = P("Manto de majestad: alza", "Alza los dos brazos despacio, la barbilla alta y los ojos cerrados; la luz feérica empieza a envolverla.", GUARDIA, {
  inc: -16, cara: { ojos: "cerrados", boca: "seria" }, frente: 1.15,
  bD: br([-4, -39], [-7, -46], [-6, -54], "abierta"), bL: br([4, -39], [7, -46], [6, -54], "abierta"), bLDelante: true, daga: undefined,
  pelo: [-2, -4], falda: { vuelo: [0, -1], abre: 1 },
});
const DEF_LUZ_B = P("Manto de majestad: flota", "Los brazos flotan un poco más arriba, el peso pasa a la otra pierna y la barbilla sube: la luz la sostiene.", GUARDIA, {
  C: [0.5, -25.5], W: [1, -32.5], N: [1, -42], cab: [2, -48.5], inc: -16, cara: { ojos: "cerrados", boca: "sonrisa" }, frente: 1.2,
  bD: br([-3.5, -40.5], [-10.5, -46.5], [-16, -51.5], "abierta"), bL: br([4.5, -40.5], [11.5, -46.5], [17, -51.5], "abierta"), bLDelante: true, daga: undefined,
  pL: pz([2.5, -25.5], [4, -2.5], [7.5, -1.5]), pD: pz([-1.5, -25.5], [-2.5, -2], [1.5, -0.5]), pelo: [-2, -9], falda: { vuelo: [1, -4], abre: 4 },
});
const DEF_LUZ = P("Manto de majestad", "Abre los brazos de golpe y la luz estalla a su alrededor: resplandece, el pelo flotando.", GUARDIA, {
  C: [0, -25], W: [0.5, -32], N: [0.5, -41.5], cab: [1.5, -48], inc: -14, cara: { ojos: "abiertos", boca: "sonrisa" }, frente: 1.2,
  bD: br([-4, -40], [-11, -45], [-17, -49], "abierta"), bL: br([4, -40], [11, -45], [17, -49], "abierta"), bLDelante: true, daga: undefined,
  pL: pz([2, -25], [3.5, -2], [7, -1]), pD: pz([-2, -25], [-3, -2], [1, -1]), pelo: [-3, -8], falda: { vuelo: [0, -4], abre: 4 },
});

/* ---------- Agarres ---------- */

const AGA_ALCANZA = P("Agarre: alcanza", "Estira la mano suelta hacia el cuello del rival.", GUARDIA, {
  C: [1, -24], W: [2, -31], N: [3.5, -40], cab: [5, -46.5], frente: 0.5,
  bD: br([3, -38.5], [10, -38], [17, -38.5], "abierta"), pL: pz([3, -24], [9, -1], [13, 0]), pD: pz([-1, -24], [-5.5, -1], [-1.5, 0]),
});
const SUJETA = P("Sujeta", "Le sujeta por la ropa, de puntillas (es más bajita que casi todos), con la daga lista en la otra mano.", GUARDIA, {
  frente: 0.6, cara: { ojos: "entornados", boca: "sonrisa" }, inc: -10,
  bD: br([2, -39], [8, -40], [13.5, -42], "puno"), bL: br([4, -39], [3, -33], [0, -29], "agarre"), daga: L(0),
  pL: pz([2.5, -24.5], [6, -1.5], [10, -0.5]), pD: pz([-2, -24.5], [-4, -2], [0, -1]), C: [0, -24.5], W: [0.5, -31.5], N: [1, -41],
});
const AG_GOLPE = P("Agarrada: pomo", "Le da un golpe seco con el pomo de la daga sin soltarle.", SUJETA, { cara: { ojos: "apretados", boca: "o" },
  bL: br([4, -39], [9, -41], [13, -44], "agarre"), bLDelante: true, daga: L(-110),
  efectos: (g, m) => rayas(g, [[[m.manoL[0] - 1, m.manoL[1] - 5], [m.manoL[0] + 4, m.manoL[1] - 1]]]),
});
const LAN_AD = P("Lanzar adelante", "Le empuja con las dos palmas y un gesto de desprecio.", GUARDIA, {
  C: [2, -24], W: [3.5, -31], N: [6, -40], cab: [8, -46.5], frente: 0.45, cara: { ojos: "entornados", ceno: true, boca: "seria" },
  bD: br([5, -38.5], [12, -38.5], [19, -39], "palma"), bL: br([7, -38.5], [13, -37], [18.5, -36.5], "palma"), daga: undefined,
  pL: pz([4, -24], [11, -1], [15, 0]), pD: pz([0, -24], [-8, -1], [-4, 0]), falda: { vuelo: [-3, 0] }, pelo: [-7, -2],
});
const LAN_AT_GIRA = P("Lanzar atrás: gira", "Gira sobre sí misma con el rival agarrado, de frente un instante.", PIVOTE, { bD: br([-4.5, -39], [-11, -39], [-17, -40], "puno") });
const LAN_AT = P("Lanzar atrás", "Le suelta hacia atrás al terminar el giro, con la falda abierta.", GUARDIA, { cara: { ojos: "abiertos", ceno: true, boca: "dientes" },
  frente: 0.4, bD: br([0, -39], [-7, -39], [-14, -41], "abierta"), falda: { vuelo: [5, -2], abre: 3 }, pelo: [4, -2],
});
const LAN_AR_AGACHA = P("Lanzar arriba: se agacha", "Se agacha bajo el rival, las dos manos arriba.", AGACHADO, { bD: br([-1.5, -28.5], [3, -32], [7, -36], "palma"), bL: br([4, -28.5], [7, -33], [9, -37], "palma"), daga: undefined });
const LAN_AR = P("Lanzar arriba", "Le lanza hacia arriba con las dos manos, estirada de puntillas.", GUARDIA, { cara: { ojos: "abiertos", ceno: true, boca: "dientes" },
  C: [0, -25.5], W: [0.5, -32.5], N: [1, -42], cab: [2, -48.5], inc: -16,
  bD: br([-3.5, -40.5], [0, -48], [3, -55], "palma"), bL: br([3.5, -40.5], [6, -48], [7, -55], "palma"), bLDelante: true, daga: undefined,
  pL: pz([2.5, -25.5], [5, -2], [9, 0]), pD: pz([-2, -25.5], [-3.5, -3], [0, -1]),
});
const LAN_AB_ALZA = P("Lanzar abajo: tira", "Tira de él hacia abajo con todo su peso.", SUJETA, { cara: { ojos: "abiertos", ceno: true, boca: "dientes" }, bD: br([2, -39], [7, -34], [11, -30], "puno"), C: [-1, -22], W: [-0.5, -29], N: [0.5, -38], cab: [1.5, -44.5], inc: 6 });
const LAN_AB = P("Lanzar abajo", "Le tira al suelo y se arrodilla sobre él con la daga en alto.", RODILLA, {
  bL: br([3.5, -26.5], [5, -34], [3, -41], "agarre"), daga: L(90), bLDelante: true, cara: { ojos: "entornados", ceno: true, boca: "seria" },
  bD: br([-0.5, -26.5], [5, -20], [10, -15], "palma"),
});
const LAN_AB_CLAVA = P("Lanzar abajo: clava", "Le clava la daga de un golpe seco.", LAN_AB, {
  bL: br([4, -26], [9, -20], [12, -12], "agarre"), daga: L(90), inc: 10, efectos: (g) => polvo(g, q(14, 0), 1, 3),
});

/* ---------- Partida: entrada, victoria y derrota ---------- */

const ENTRA_TOCA = P("Entrada: toca", "Entra tocando unos acordes, con los ojos cerrados y una sonrisa.", TOCA_A, {});
const ENTRA_REVERENCIA = P("Entrada: reverencia", "Hace una reverencia de corte: se recoge la falda con una mano y se inclina, la otra mano en el pecho.", GUARDIA, {
  C: [-0.5, -22], W: [0.5, -29], N: [3, -37.5], cab: [5, -43.5], inc: 14, cara: { ojos: "cerrados", boca: "sonrisa" },
  bD: br([-1.5, -36], [-6, -30], [-9, -24], "agarre"), bL: br([4.5, -36], [5, -31], [2, -31], "abierta"), bLDelante: true, daga: undefined,
  pL: pz([2, -22], [6, -1], [10, 0]), pD: pz([-2.5, -22], [-9, -2], [-6, -0.5]), falda: { vuelo: [-4, -2], abre: 3 },
});
const REV_BAJA = P("Entrada: empieza la reverencia", "Baja la cabeza y la mano busca la falda.", GUARDIA, {
  C: [-0.5, -23.5], W: [0.5, -30.5], N: [2, -39.5], cab: [3.5, -46], inc: 8, cara: { ojos: "entornados", boca: "sonrisa" },
  bD: br([-2.5, -38], [-5.5, -31], [-7, -26], "agarre"), bL: br([4, -38], [5, -32], [2.5, -33], "abierta"), bLDelante: true, daga: undefined,
});
const REV_SOSTIENE = P("Entrada: sostiene la reverencia", "Aguanta la reverencia un instante y abre la falda con la mano.", ENTRA_REVERENCIA, {
  inc: 16, bD: br([-1.5, -36], [-7, -30], [-11, -25], "agarre"), falda: { vuelo: [-6, -2], abre: 4.5 },
});
const REV_SUBE = P("Entrada: se incorpora", "Se incorpora despacio, suelta la falda y levanta la barbilla, con media sonrisa.", GUARDIA, {
  inc: -10, cara: { ojos: "entornados", boca: "sonrisa" }, bD: br([-3.5, -39], [-6, -32], [-5, -26], "abierta"), daga: undefined,
});
const VICTORIA = P("Victoria", "La mano en la cadera y el índice al cielo, con la barbilla alta y una sonrisa satisfecha; resplandece.", REMATE, {
  bL: br([4, -39], [6, -47], [7, -55], "senala"), bLDelante: true, daga: undefined, inc: -16, cara: { ojos: "entornados", boca: "sonrisa" },
});
const VIC_FLORITURA = P("Victoria: floritura", "Baja el brazo en un arco amplio hasta abrirlo hacia el público, la palma arriba.", REMATE, {
  bL: br([4, -39], [10.5, -38], [16, -40], "palma"), bLDelante: true, daga: undefined, inc: -12, cara: { ojos: "abiertos", boca: "sonrisa" },
});
const VIC_REVERENCIA = P("Victoria: reverencia", "Una reverencia corta y satisfecha, como al final de una actuación.", ENTRA_REVERENCIA, {
  C: [-0.5, -23], W: [0.5, -30], N: [2.5, -38.5], cab: [4.5, -45], inc: 12, cara: { ojos: "cerrados", boca: "sonrisa" },
});
const VIC_FINAL = P("Victoria: pose final", "La mano en la cadera y la barbilla alta; se echa la melena atrás con la otra mano.", REMATE, {
  bL: br([4, -39], [6, -33], [5.5, -26], "agarre"), daga: undefined, bD: br([-3.5, -39], [-9, -43], [-6, -49], "abierta", [-1, 1]), pelo: [-7, -3], inc: -16, cara: { ojos: "entornados", boca: "sonrisa" },
});
const VIC_FINAL_B = P("Victoria: pose final B", "Baja la mano a la cadera y saborea el aplauso.", REMATE, {
  bL: br([4, -39], [6, -33], [5.5, -26], "agarre"), daga: undefined, inc: -14, cara: { ojos: "cerrados", boca: "sonrisa" },
});
const DERROTA = P("Derrota", "Sentada en el suelo con los brazos cruzados y el ceño fruncido, mirando a otro lado.", SENTADO, {
  bD: br([-3.5, -21], [1, -18], [4, -20], "agarre"), bL: br([2, -21], [5, -17], [0, -18], "agarre"), bLDelante: true, daga: undefined,
  inc: -10, cara: { ojos: "entornados", ceno: true, boca: "mueca" },
});
const DERROTA_CAE = P("Derrota: se deja caer", "Se deja caer sentada, de golpe, con un resoplido.", mezclaR(GUARDIA, SENTADO, 0.55), { cara: { ojos: "cerrados", ceno: true, boca: "o" }, daga: undefined });
const DERROTA_RESOPLA = P("Derrota: resopla", "Resopla con los hombros arriba y aparta aún más la cara.", DERROTA, {
  N: [0, -21.5], cab: [1, -28], inc: -14, cara: { ojos: "cerrados", ceno: true, boca: "mueca" }, pelo: [-3, -1],
});
const DERROTA_PATALEA = P("Derrota: da un taconazo", "Da un taconazo contra el suelo, contrariada.", DERROTA, {
  pL: pz([0, -6], [9, -11], [14, -4]), inc: -6, cara: { ojos: "entornados", ceno: true, boca: "o" },
});

/* ---------- Los golpes: claves con los tiempos de los datos sin el ritmo lento (datos/ritmo.ts estira los ligeros y medios) */

const GOLPES: Partial<Record<IdGolpe, Clave[]>> = {
  ligero: [[0, L_ARMA], [4, L_PUNAL], [8, L_RECOGE], [12, GUARDIA]],
  medio: [[0, M_ARMA], [7, M_TAJO], [11, M_SIGUE], [19, GUARDIA]],
  fuerte: [[0, F_DESCUELGA], [5, F_CARGA], [13, F_ACORDE], [19, F_SIGUE], [33, LAUD_GUARDA], [38, GUARDIA]],
  ligero_abajo: [[0, LA_ARMA], [4, LA_PUNAL], [9, AGACHADO]],
  medio_abajo: [[0, MA_ARMA], [7, MA_BARRE], [14, AGACHADO]],
  fuerte_abajo: [[0, FA_ARMA], [13, FA_GOLPE], [24, FA_ARMA], [34, AGACHADO]],
  ligero_arriba: [[0, mezclaR(GUARDIA, LU_PUNAL, 0.3)], [4, LU_PUNAL], [10, GUARDIA]],
  medio_arriba: [[0, MU_ARMA], [7, MU_ARCO], [13, GUARDIA]],
  antiaereo: [[0, AA_ARMA], [12, AA_ACORDE], [24, F_SIGUE], [36, GUARDIA]],
  carrera: [[0, ARRANCA], [6, CA_ESTOCADA], [16, mezclaR(CA_ESTOCADA, GUARDIA, 0.5)], [24, GUARDIA]],
  medio_carrera: [[0, ARRANCA], [4, BT_ARMA], [7, BT_ARMA], [8, BT_GOLPE], [12, BT_SIGUE], [20, BT_SIGUE], [28, GUARDIA]],
  fuerte_carrera: [[0, ARRANCA], [5, LZ_ARMA], [11, LZ_ARMA], [12, LZ_GOLPE], [18, LZ_SIGUE], [28, LZ_SIGUE], [38, GUARDIA]],
  aire_neutro: [[0, AN_ARMA], [6, AN_A], [8, AN_B], [10, AN_A], [12, AN_B], [18, CUMBRE]],
  aire_adelante: [[0, AD_ARMA], [7, AD_PUNAL], [14, CUMBRE]],
  aire_atras: [[0, AT_MIRA], [6, AT_TACON], [12, CUMBRE]],
  aire_arriba: [[0, AU_ARMA], [6, AU_PUNAL], [12, CUMBRE]],
  aire_abajo: [[0, AB_ARMA], [9, AB_ACORDE], [18, CUMBRE]],
  esp_neutral: [[0, BC_ARMA], [11, BC_SUELTA], [18, BC_REMATE], [21, BC_RIE], [24, BC_REMATE], [27, BC_RIE], [32, GUARDIA]],
  esp_abajo: [[0, CAB_ALZA], [8, CAB_TOCA], [20, GUARDIA]],
  esp_k_ballesta: [[0, BAL_SACA], [6, BAL_APUNTA], [12, BAL_DISPARA], [20, BAL_APUNTA], [28, GUARDIA]],
  esp_k_clic: [[0, BAL_SACA], [6, BAL_APUNTA], [10, BAL_CLIC], [19, GUARDIA]],
  agarre_especial: [[0, SUJETA], [5, ENC_SE_ACERCA], [11, ENC_SUSURRA], [16, ENC_EMPUJA], [26, GUARDIA]],
  definitiva: [[0, DEF_ALZA], [16, DEF_LUZ], [25, DEF_LUZ_B], [34, DEF_LUZ], [44, REMATE], [56, GUARDIA]],
  agarre: [[0, AGA_ALCANZA], [12, GUARDIA]],
  lanzar_adelante: [[0, SUJETA], [7, LAN_AD], [16, GUARDIA]],
  lanzar_atras: [[0, SUJETA], [5, LAN_AT_GIRA], [10, LAN_AT], [20, GUARDIA]],
  lanzar_arriba: [[0, SUJETA], [5, LAN_AR_AGACHA], [9, LAN_AR], [18, GUARDIA]],
  lanzar_abajo: [[0, SUJETA], [6, LAN_AB_ALZA], [12, LAN_AB], [18, LAN_AB_CLAVA], [28, AGACHADO]],
  agarre_ligero: [[0, SUJETA], [4, AG_GOLPE], [10, SUJETA]],
  agarre_medio: [[0, SUJETA], [7, AG_GOLPE], [14, SUJETA]],
  agarre_fuerte: [[0, SUJETA], [12, AG_GOLPE], [20, SUJETA]],
  levantarse: [[0, SENTADO], [5, RODILLA], [8, MA_BARRE], [16, RODILLA], [22, GUARDIA]],
};

/* ---------- La elección del dibujo ---------- */

export interface FotogramaR { pose: PoseR; fase: string; efectos?: Ef }
export interface DibujoR { f: FotogramaR; giro?: number; espejo?: boolean }
const F = (pose: PoseR, efectos: Ef | undefined = pose.efectos, giro?: number, espejo = false): DibujoR => ({ f: { pose, fase: pose.nombre, efectos }, giro, espejo });
const previos = new WeakMap<Luchador, { estado: string; anterior: string }>();
export function anotarEstadoR(l: Luchador): void {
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
/* La pose libre del salto, continua con la velocidad vertical: sube, cumbre y cae se funden sin escalones */
const poseAire = (vy: number): PoseR => (vy <= -3.2 ? SUBE : vy < 0 ? mezclaR(SUBE, CUMBRE, (vy + 3.2) / 3.2, "Sube → Cumbre") : vy < 3.2 ? mezclaR(CUMBRE, CAE, vy / 3.2, "Cumbre → Cae") : CAE);
/* Las notas que suben mientras toca */
const notas = (t: number): Ef => (g, m) => {
  for (let i = 0; i < 3; i++) {
    const k = ((t + i * 14) % 42) / 42;
    nota(g, [m.pecho[0] + 6 + i * 4 + Math.sin(k * 6 + i) * 2, m.pecho[1] - 4 - k * 22], i === 1 ? RYN.corpino : i === 2 ? RYN.oro : RYN.glamourL);
  }
};
/* La onda del acorde: desde el laúd (centro de la caja, ya encogido) */
const ESTATURA_LAUD = 0.86;
const desdeLaud = (p: PoseR): V => (p.laud ? q(p.laud.p[0] * ESTATURA_LAUD, p.laud.p[1] * ESTATURA_LAUD) : q(6, -26));

export function dibujoRyn(l: Luchador, golpe: Golpe | null, fase: (ciclo: number) => number, tick = 0): DibujoR | null {
  const vy = l.vy / 100, R = l.recursos;
  const est = R.estacion ?? 0;
  if (l.estado === "ataque" && l.golpe) {
    const t = l.golpeT, id = l.golpe;
    // la Orden imperiosa: la secuencia aprobada, con el gesto de la orden que sale
    if (id === "esp_lado" || id === "esp_lado_aire" || id === "esp_k_orden_manto") {
      const f = fotogramaOrden(t, R.orden ?? 0, R.potenciada === 1, id === "esp_k_orden_manto");
      const pose = id === "esp_lado_aire" ? aire(f.pose) : f.pose;
      return F(pose, f.efectos ?? pose.efectos);
    }
    // el Paso feérico: gira, se deshace en su estación, desaparece y reaparece donde mantuvo
    if (id === "esp_arriba") {
      const T = RYN_CFG.pasoT;
      if (t < 5) return F(PASO_GIRA, (g, m) => particulasEstacion(g, m.pecho, t / 5, est, 6, 10));
      if (t < T) return F(PASO_OCULTA, (g, m) => particulasEstacion(g, m.pecho, 0.5 + (t - 5) * 0.15, est, 10, 15));
      if (t < T + 4) return F(PASO_OCULTA, (g, m) => particulasEstacion(g, m.pecho, (t - T) / 4, est, 10, 12));
      if (t < T + 14) return F(PASO_SALE, (g, m) => particulasEstacion(g, m.pecho, 0.4 + (t - T - 4) / 12, est, 8, 15));
      return F(poseAire(vy));
    }
    // la burla: toca el laúd (dos poses que se alternan) con las notas subiendo
    if (id === "burla") {
      const p = t >= 62 ? mezclaR(TOCA_A, GUARDIA, (t - 61) / 5) : ciclo([[0, TOCA_A], [8, TOCA_B]], 16, t);
      return F(p, t === RYN_CFG.tocar || (t > RYN_CFG.tocar && t < RYN_CFG.tocar + 6) ? (g, m) => { notas(t)(g, m); chispasGlamour(g, m.pecho, 12, 6, t); } : notas(t));
    }
    // Burla cruel en el aire: la misma, con las piernas recogidas
    let claves = GOLPES[id === "esp_neutral_aire" ? "esp_neutral" : id], tt = tiempoDibujo(id, t);
    // los aéreos de Ligero y Fuerte usan las claves del de Medio a su propio ritmo
    const m = /^aire_(\w+?)_(l|f)$/.exec(id);
    if (!claves && m) {
      const base = `aire_${m[1]}` as IdGolpe;
      claves = GOLPES[base];
      const ini = golpe?.cajas[0]?.ini, iniBase = ({ neutro: 6, adelante: 7, atras: 6, arriba: 6, abajo: 9 } as Record<string, number>)[m[1]];
      if (ini && iniBase) tt = (tt * iniBase) / ini;
    }
    if (!claves) return F(GUARDIA);
    // al acabar un aéreo no vuelve a una cumbre fija: sigue el salto por donde va
    if (l.suelo < 0) claves = claves.map(([k, pp]) => [k, pp === CUMBRE ? poseAire(vy) : pp] as Clave);
    let pose = enSecuencia(claves, tt);
    if (id === "esp_neutral_aire") pose = aire(pose);
    // la carga del Fuerte: tiembla un píxel y las cuerdas brillan
    let efectos = pose.efectos;
    if (golpe?.carga && t === golpe.carga.t && l.carga > 0) {
      // la carga: no se queda congelada sosteniendo el laúd; los dedos tantean las cuerdas y el instrumento vibra
      // (en los acordes; en los demás golpes cargados, tiembla un píxel)
      pose = id === "fuerte" ? ciclo([[0, F_CARGA], [6, F_CARGA_B]], 12, l.carga) : tronco(pose, 0, (l.carga >> 2) & 1);
      const pp = pose;
      efectos = (g) => chispasGlamour(g, desdeLaud(pp), 5, 3 + ((l.carga >> 3) % 3), l.carga);
    }
    // los acordes: la onda de sonido
    const onda = ({ fuerte: [13, 0, 0.75, 34], fuerte_abajo: [13, 0, 0.3, 30], antiaereo: [12, -Math.PI / 2, 0.6, 30], aire_abajo: [9, Math.PI / 2, 0.6, 18] } as Record<string, number[]>)[id.replace(/_(l|f)$/, "")];
    if (onda && tt >= onda[0] && tt < onda[0] + 12) {
      const k = (tt - onda[0]) / 10, prev = efectos, pp = pose;
      efectos = (g, mm) => {
        prev?.(g, mm);
        const d = desdeLaud(pp);
        ondaAcorde(g, d, onda[1], k, onda[2], onda[3]);
        if (id === "fuerte_abajo") ondaAcorde(g, d, Math.PI, k, onda[2], onda[3]);
      };
    }
    /* los efectos de ataque (arte/ryn-efectos-ataque.ts, 28-dic-2026): en los golpes con caja, los arcos y rayas
       genéricos de la pose (y la onda suelta del acorde) se sustituyen por los suyos, que siguen lo que golpea y no
       salen de la caja; la carga del acorde conserva sus chispas */
    const ex = efectosAtaqueR(l, golpe, pose);
    const cargando = !!golpe?.carga && t === golpe.carga.t && l.carga > 0;
    if (ex.reemplaza && !cargando) efectos = undefined;
    if (ex.fondo) { const antes = pose.fondo, f = ex.fondo; pose = { ...pose, fondo: (g, mm) => { antes?.(g, mm); f(g, mm); } }; }
    if (ex.delante) { const antes = efectos, f = ex.delante; efectos = (g, mm) => { antes?.(g, mm); f(g, mm); }; }
    return F(pose, efectos);
  }
  switch (l.estado) {
    case "quieto": {
      if (l.t < 4 && (anterior(l) === "agachado" || anterior(l) === "aterrizaje")) return F(mezclaR(AGACHADO, GUARDIA, 0.6));
      if (anterior(l) === "correr" && l.t < 14) {
        if (l.t < 3) return F(mezclaR(correr(0.5), DERRAPE, 0.5));
        if (l.t < 8) return F(DERRAPE);
        return F(mezclaR(DERRAPE, ASIENTA, (l.t - 8) / 6));
      }
      if (l.t < 5 && anterior(l) === "girar") return F(ASIENTA);
      return F(reposo(l.t));
    }
    case "caminar": return F(andar(fase(CICLO_ANDAR)));
    case "correr": return F(l.t < 6 ? mezclaR(ARRANCA, correr(fase(CICLO_CORRER)), l.t / 6) : correr(fase(CICLO_CORRER)));
    // el giro: frena, gira de frente sobre la punta del pie y arranca hacia el otro lado; al reflejarse, la melena y la
    // falda siguen yendo hacia donde iban (PIVOTE_B) y la alcanzan
    case "girar": return F(l.t < 3 ? entre(DERRAPE, PIVOTE, l.t / 3, 3) : l.t < 5 ? PIVOTE : entre(PIVOTE_B, ARRANCA, Math.min(1, (l.t - 5) / 5), 5), undefined, 0, l.t >= 5);
    case "agachado": return F(tronco(AGACHADO, Math.sin((l.t / 90) * Math.PI * 2) * 0.5, respiro(l.t, 80)));   // respira, el peso se mece
    case "presalto": return F(entre(mezclaR(GUARDIA, IMPULSO, 0.5), IMPULSO, Math.min(1, l.t / 2), 2));
    case "aterrizaje": return F(l.t < 3 ? ATERRIZA : AGACHADO);
    case "aire": {
      if (l.pared !== 0 && l.t < 12) return F(SALTO_PARED);
      if (l.saltosUsados > 0 && l.t < 16) return F(ciclo([[0, PIRUETA_A], [4, PIRUETA_B]], 8, l.t));
      if (l.caidaRapida) return F(CAE_RAPIDA);
      // recién despegada: estirada, y de ahí a la pose del salto
      if (anterior(l) === "presalto" && l.t < 6) return F(mezclaR(DESPEGA, poseAire(vy), suave(l.t / 6)));
      return F(poseAire(vy));
    }
    case "esquivaAire": return F(ESQUIVA_AIRE);
    case "borde": return F(l.t < 3 ? mover(COLGADO_A, 0, 2) : ciclo([[0, COLGADO_A], [12, COLGADO_B]], 24, l.t));
    case "subirBorde": return F(l.t < 8 ? TREPA : l.t < 13 ? RODILLA : INCORPORA);
    case "agarrando": return F(SUJETA);
    case "guardia": return F(l.aturdido > 0 ? CUBRE_GOLPE : tronco(CUBRE, (l.t >> 2) & 1 ? 1 : 0, 0));
    case "guardiaRota": return F(ciclo([[0, ROTA_A], [14, ROTA_B]], 28, l.t), (g) => estrellitas(g, l.t));
    case "esquiva": return F(AGAZAPA);
    case "rodar": return F(RUEDA, undefined, (Math.sign(l.vx) === l.dir || l.vx === 0 ? 1 : -1) * (Math.min(l.t, 18) / 18) * Math.PI * 2);
    case "aturdido": {
      const { atras, leve } = golpeRecibido(l);
      // en el suelo, por tiempos: el impacto, el rebote hacia atrás y se recompone (todo el cuerpo, no solo la cabeza)
      if (l.suelo >= 0 && !l.volteo) {
        const golpe = atras ? GOLPEADO_ESPALDA : leve ? GOLPEADO_LEVE : GOLPEADO, total = Math.max(6, l.t + l.aturdido);
        if (l.t < 3) return F(entre(IMPACTO, golpe, l.t / 3, 3));
        return F(entre(golpe, RECOMPONE, Math.min(1, (l.t - 3) / Math.max(4, total - 3)), total - 3));
      }
      if (atras) return F(DESPEDIDO_ESPALDA);
      return F(ciclo([[0, DESPEDIDO_A], [7, DESPEDIDO_B]], 14, l.t));
    }
    case "tumbado": return F(tronco(TUMBADO, respiro(l.t, 70) * 0.8, 0), undefined, GIRO_TUMBADA);   // respira (el pecho sube)
    case "levantar": return F(l.t < 3 ? TUMBADO : l.t < 7 ? SENTADO : l.t < 13 ? RODILLA : INCORPORA, undefined, l.t < 3 ? GIRO_TUMBADA : 0);
    case "tech": return F(l.t < 8 ? RUEDA : INCORPORA, undefined, l.t < 8 ? (l.t / 8) * Math.PI * 2 : 0);
    case "rebote": return F(TRASTABILLA);
    case "agarrado": return F(ciclo([[0, AGARRADO_A], [10, AGARRADO_B]], 20, l.t));
    case "paralizado": return F(PARADO);
    case "reaparicion": return F(reposo(l.t));
    case "ko": return F(ciclo([[0, DESPEDIDO_A], [6, DESPEDIDO_B]], 12, tick));   // sale volando: el reloj de la partida, el suyo se para
    case "indefenso": return F(ciclo([[0, INDEFENSO_A], [6, INDEFENSO_B]], 12, l.t));
    default: return null;
  }
}
export function dibujoAtrapadoR(t: number): DibujoR { return F(ciclo([[0, ATRAPADO_A], [10, ATRAPADO_B]], 20, t)); }
export function dibujoEntradaR(t: number): DibujoR | null {
  if (t < 0) return null;
  // entra tocando unos acordes, con las notas subiendo; después la reverencia de corte: baja, recoge la falda, aguanta,
  // la abre, se incorpora y vuelve a la guardia (27-dic-2026, revisión: «que no sea inclinarse y quedarse ahí»)
  if (t < 40) return F(ciclo([[0, ENTRA_TOCA], [8, TOCA_B]], 16, t), notas(t));
  if (t < 90) return F(enSecuencia([[40, TOCA_A], [47, REV_BAJA], [55, ENTRA_REVERENCIA], [66, REV_SOSTIENE], [76, REV_SUBE], [90, GUARDIA]], t));
  return F(tronco(GUARDIA, 0, respiro(t, 96)));
}
export function dibujoVictoriaR(t: number): DibujoR {
  // señala al cielo, baja el brazo hacia el público, una reverencia corta y la pose final, que respira y se echa la
  // melena atrás de vez en cuando (27-dic-2026, revisión: «como alguien que sabe que acaba de ofrecer un buen espectáculo»)
  const p = t < 70 ? enSecuencia([[0, GUARDIA], [8, VICTORIA], [32, VIC_FLORITURA], [46, VIC_REVERENCIA], [60, VIC_FINAL_B], [70, VIC_FINAL]], t)
    : ciclo([[0, VIC_FINAL], [40, VIC_FINAL_B]], 80, t - 70);
  return F(tronco(p, 0, respiro(t, 40)), (g, m) => chispasGlamour(g, m.pecho, 13, 8, t));
}
export function dibujoDerrotaR(t: number): DibujoR {
  // se deja caer sentada y no se queda quieta: resopla, aparta la cara y da un taconazo, contrariada
  const p = t < 18 ? enSecuencia([[0, GUARDIA], [6, DERROTA_CAE], [18, DERROTA]], t)
    : ciclo([[0, DERROTA], [30, DERROTA_RESOPLA], [48, DERROTA], [70, DERROTA_PATALEA], [80, DERROTA]], 100, t - 18);
  return F(tronco(p, 0, respiro(t, 60)));
}
export function conceptoDeFotogramaR(f: FotogramaR): Concepto {
  const m = marcasR();
  return { nombre: f.pose.nombre, texto: f.fase, cuerpo: (g) => pintarPoseR(g, f.pose, m), fondo: f.pose.fondo && ((g) => f.pose.fondo!(g, m)), efectos: f.efectos && ((g) => f.efectos!(g, m)) };
}

function estrellitas(g: CanvasRenderingContext2D, t: number): void {
  for (let i = 0; i < 3; i++) {
    const a = t / 8 + (i * Math.PI * 2) / 3;
    const p = q(Math.round(Math.cos(a) * 8), -56 + Math.round(Math.sin(a) * 3));
    rect(g, p[0], p[1] - 1, 1, 3, "#ffe08a"); rect(g, p[0] - 1, p[1], 3, 1, "#ffe08a");
  }
}

/* Todas las poses clave, por grupos, para la hoja de revisión */
export const POSES_RYN: Record<string, PoseR[]> = {
  "Reposo y desplazamiento": [GUARDIA, GUARDIA_B, MECHON_ALCANZA, PELO_OREJA, MECHON_LLEVA, MECHON_BAJA, MIRA_DAGA, MIRA_GIRA, MIRA_GIRA_B, MIRA_BAJA, andar(0), andar(0.25), andar(0.5), andar(0.75), correr(0), correr(0.25), correr(0.5), correr(0.75), ARRANCA, DERRAPE, PIVOTE, PIVOTE_B, ASIENTA],
  "Aire": [AGACHADO, IMPULSO, DESPEGA, SUBE, CUMBRE, CAE, CAE_RAPIDA, ATERRIZA, PIRUETA_A, PIRUETA_B, ESQUIVA_AIRE, INDEFENSO_A, INDEFENSO_B, SALTO_PARED],
  "Bordes": [COLGADO_A, COLGADO_B, TREPA, RODILLA, INCORPORA],
  "Defensa y reacciones": [CUBRE, CUBRE_GOLPE, ROTA_A, ROTA_B, AGAZAPA, RUEDA, IMPACTO, GOLPEADO, RECOMPONE, GOLPEADO_LEVE, GOLPEADO_ESPALDA, DESPEDIDO_A, DESPEDIDO_B, DESPEDIDO_ESPALDA, TUMBADO, SENTADO, TRASTABILLA, AGARRADO_A, AGARRADO_B, ATRAPADO_A, ATRAPADO_B, PARADO],
  "La daga": [L_ARMA, L_PUNAL, L_RECOGE, M_ARMA, M_TAJO, M_SIGUE, LA_ARMA, LA_PUNAL, MA_ARMA, MA_BARRE, LU_PUNAL, MU_ARMA, MU_ARCO, CA_ESTOCADA],
  "El laúd": [F_DESCUELGA, F_CARGA, F_CARGA_B, F_ACORDE, F_SIGUE, BT_ARMA, BT_GOLPE, BT_SIGUE, LZ_ARMA, LZ_GOLPE, LZ_SIGUE, FA_ARMA, FA_GOLPE, AA_ARMA, AA_ACORDE, TOCA_A, TOCA_B],
  "Aéreos": [AN_ARMA, AN_A, AN_B, AD_ARMA, AD_PUNAL, AT_MIRA, AT_TACON, AU_ARMA, AU_PUNAL, AB_ARMA, AB_ACORDE],
  "La orden": [APLOMO, GESTO, ORDEN, ORDEN_VEN, ORDEN_SUELO, ORDEN_ALTO, REMATE, REMATE_VEN, REMATE_SUELO, REMATE_ALTO],
  "Especiales": [BC_ARMA, BC_SUELTA, BC_REMATE, BC_RIE, PASO_GIRA, PASO_SALE, CAB_ALZA, CAB_TOCA, BAL_SACA, BAL_APUNTA, BAL_DISPARA, BAL_CLIC],
  "Agarres": [AGA_ALCANZA, SUJETA, AG_GOLPE, LAN_AD, LAN_AT_GIRA, LAN_AT, LAN_AR_AGACHA, LAN_AR, LAN_AB_ALZA, LAN_AB, LAN_AB_CLAVA, ENC_SE_ACERCA, ENC_SUSURRA, ENC_EMPUJA],
  "Definitiva y partida": [DEF_ALZA, DEF_LUZ, DEF_LUZ_B, REV_BAJA, ENTRA_REVERENCIA, REV_SOSTIENE, REV_SUBE, VICTORIA, VIC_FLORITURA, VIC_REVERENCIA, VIC_FINAL, DERROTA_CAE, DERROTA, DERROTA_RESOPLA, DERROTA_PATALEA],
};
export { conceptoR };
