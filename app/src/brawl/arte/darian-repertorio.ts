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
import { GOLPES_LENTOS, RITMO_LENTO } from "../datos/ritmo.ts";
import { arco, polvo, q, rayas } from "./torvrena-fuerte.ts";
import type { Concepto, V } from "./torvrena-fuerte.ts";
import { ik, disco, linea, poligono } from "./pixel.ts";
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
/* Claves de un golpe: [fotograma, pose]. Entre dos claves el cuerpo no se queda quieto para luego saltar: el camino se
   reparte por todo el hueco con una curva suave (empieza y acaba despacio), así cada fotograma avanza un poco y la espada,
   enorme, no da tirones. Con Desgarro, un salto de pose se ve el doble que en los demás: es la regla que más importa en él.
   El dibujo de paso conserva un rato los efectos de la pose de la que sale (el seguimiento de una estela) y los que tienen
   que seguir viéndose (persistentes: el diente que lleva el muñón) */
type Clave = [number, PoseD];
const suaveK = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
function enSecuencia(claves: Clave[], t: number): PoseD {
  let i = 0;
  for (let k = 0; k < claves.length; k++) if (t >= claves[k][0]) i = k;
  const [a, A] = claves[i];
  if (i + 1 < claves.length) {
    if (claves[i + 1][1] === A) return A;   // la misma pose sostenida: con sus efectos todo el rato
    const [b, B] = claves[i + 1], u = (t - a) / (b - a), w = Math.max(0, Math.min(1, (b - a - 4) / 8)), k = u + (suaveK(u) - u) * w;
    if (k <= 0.01) return A;
    const persiste = (B.efectos as { persiste?: boolean } | undefined)?.persiste;
    const ef = u < 0.4 ? A.efectos : persiste && k >= 0.5 ? B.efectos : undefined;
    return { ...mezclaD(A, B, k), efectos: ef, fondo: u < 0.4 ? A.fondo : undefined };
  }
  return A;
}
/* La estela de un tajo: un arco alrededor del hombro, de a0 (la cola) a a1 (donde va la hoja), por fuera */
/* Un efecto que marca el golpe (estela, barrido): en la partida se sustituye por el efecto de Darian dibujado dentro de
   las cajas activas (efectoGolpe), que cae justo donde y cuando pega */
const deGolpe = (f: Ef): Ef => Object.assign(f, { golpe: true });
const esDeGolpe = (f: Ef | undefined) => !!(f as { golpe?: boolean } | undefined)?.golpe;
const estela = (c: V, r: number, a0: number, a1: number): Ef => deGolpe((g) => arco(g, q(c[0], c[1]), r - 7, r + 1, a0, a1));
/* El rastro de un barrido a ras de suelo: unas rayas detrás de la hoja (lado: hacia dónde quedó lo recorrido) */
const barrido = (lado: number): Ef => deGolpe((g, m) => {
  const y = m.punta[1], x = m.punta[0];
  rayas(g, [[[x + lado * 4, y - 1], [x + lado * 22, y - 1]], [[x + lado * 8, y + 2], [x + lado * 30, y + 2]]]);
});
/* Un efecto que tiene que seguir viéndose en los dibujos de paso (un objeto que se lleva, no una estela) */
const persistente = (f: Ef): Ef => Object.assign(f, { persiste: true });
const juntos = (...fs: (Ef | undefined)[]): Ef => (g, m) => { for (const f of fs) f?.(g, m); };
/* Golpe Cauterizante: hasta dónde llega el calor por la hoja (0 a 1, desde la empuñadura) en cada fotograma */
function calorCauterizante(t: number): number {
  if (t < 3) return 0;
  if (t < 12) return (t - 3) / 9;
  if (t < 21) return 1;
  if (t < 44) return 1 - (t - 21) / 23;
  return 0;
}
/* Las brasas salen del tramo caliente, más cerca del frente del calor, y suben */
const brasasCalor = (c: number, t: number): Ef => (g, m) => {
  const mano = m.mano ?? m.filo, n = Math.round(1 + c * 4);
  for (let i = 0; i < n; i++) {
    const k = c * (0.45 + 0.55 * (((i * 37 + t * 3) % 10) / 10)), sube = (t * 2 + i * 5) % 9;
    const p: V = [mano[0] + (m.punta[0] - mano[0]) * k, mano[1] + (m.punta[1] - mano[1]) * k];
    g.fillStyle = (i + t) % 3 ? "#f08a3c" : "#ffd27a"; g.fillRect(Math.round(p[0]) + ((i * 3) % 3) - 1, Math.round(p[1]) - 2 - sube, 1, 1);
  }
};
/* Las ondas de calor: el aire tiembla encima del tramo caliente, unas columnas finas que ondulan y suben */
const ondasCalor = (c: number, t: number): Ef => (g, m) => {
  const mano = m.mano ?? m.filo;
  g.fillStyle = "rgba(255, 214, 160, 0.32)";
  for (let i = 0; i < 3; i++) {
    const k = c * (0.3 + i * 0.25), b: V = [mano[0] + (m.punta[0] - mano[0]) * k, mano[1] + (m.punta[1] - mano[1]) * k];
    for (let j = 0; j < 6; j++) g.fillRect(Math.round(b[0] + Math.sin((j + t * 0.6 + i * 2) / 1.4) * 1.2), Math.round(b[1] - 4 - j * 2 - ((t + i) % 2)), 1, 1);
  }
};
/* El humo que sube de la hoja: bocanadas grises que se van apartando */
const humoQueSube = (t: number): Ef => (g, m) => {
  const b = [(m.filo[0] + m.punta[0]) / 2, (m.filo[1] + m.punta[1]) / 2];
  for (let i = 0; i < 4; i++) {
    const sube = (t + i * 4) % 14, x = b[0] + (i % 2 ? 3 : -2) + Math.round(sube / 5);
    g.fillStyle = sube < 5 ? "#bdb8c2" : sube < 10 ? "#a8a3ae" : "#8f8a96";
    g.fillRect(Math.round(x), Math.round(b[1] - 3 - sube), sube < 8 ? 2 : 1, 1);
  }
};

/* ---------- Los efectos de golpe de Darian (27-dic-2026) ----------
   Se dibujan dentro de cada caja activa, metidos unos píxeles por cada lado (siempre algo más pequeños que la caja), solo
   mientras pega: así marcan dónde y cuándo hace daño. Son de Desgarro: carne, hueso, dientes y sangre */
type CajaG = { x: number; y: number; w: number; h: number; ini: number; fin: number };
type TipoEfecto = "tajo" | "estocada" | "barrido" | "carne" | "contundente" | "fuego" | "rueda";
const TIPO_EFECTO: Record<string, TipoEfecto> = {
  ligero_abajo: "estocada", ligero_arriba: "estocada", aire_adelante_l: "estocada", aire_arriba_l: "estocada", aire_abajo: "estocada", aire_abajo_f: "estocada",
  medio_abajo: "barrido", fuerte_abajo: "barrido", levantarse: "barrido",
  aire_atras_f: "estocada",
  aire_atras: "carne", aire_atras_l: "carne", agarre: "carne", esp_arriba: "carne",
  carrera: "contundente", aire_neutro_l: "contundente", aire_abajo_l: "contundente",
  esp_lado: "fuego",
};
const SANGRE = "#9a1c28", SANGRE_O = "#5a0f18", HUESO = "#efe2c2", HUESO_S = "#c9b88e", CARNE = "#8e2430", FUEGO = "#f08a3c", FUEGO_L = "#ffd27a";
/* El rastro del golpe: lo que la hoja (o el muñón, o el punto que golpea) ha recorrido en los últimos fotogramas,
   recortado a las cajas activas metidas unos píxeles hacia dentro (nunca más grande que la zona de golpe). Los tajos, el
   fuego y la carne van por detrás del cuerpo, para no taparle la cara; la estocada, el barrido y lo contundente, delante */
interface Traza { reloj: number; n: number; t: number; a: V; b: V; m: V; ang: number; lg: number }   // a: punto de dentro (o el que golpea), b: la punta; la hoja: mano, ángulo y largo
const trazas = new WeakMap<Luchador, Traza[]>();
function anotarTraza(l: Luchador, tipo: TipoEfecto, p: PoseD, reloj: number): Traza[] {
  let h = trazas.get(l);
  if (!h || (h.length && h[h.length - 1].n !== l.golpeN)) { h = []; trazas.set(l, h); }
  if (h.length && h[h.length - 1].reloj === reloj) return h;
  let a: V, b: V; const m: V = p.bD.m, ang = p.bD.ang, lgH = (p.espada?.largo ?? 40) + 4;
  if (tipo === "carne") {
    const hom: V = [p.N[0] + 5, p.N[1] + 2], d = [p.munon.hacia[0] - hom[0], p.munon.hacia[1] - hom[1]], ld = Math.hypot(d[0], d[1]) || 1;
    const lg = 2 + Math.max(5, p.munon.largo);
    a = [hom[0] + (d[0] / ld) * lg * 0.5, hom[1] + (d[1] / ld) * lg * 0.5]; b = [hom[0] + (d[0] / ld) * lg, hom[1] + (d[1] / ld) * lg];
  } else if (tipo === "contundente") {
    // el punto que golpea: las botas (pisotón), el hombro (embestida) o la mano (pomazo)
    const pt: V = l.golpe === "aire_abajo_l" ? [(p.pD[3][0] + p.pL[3][0]) / 2, (p.pD[3][1] + p.pL[3][1]) / 2] : l.golpe === "carrera" ? [p.N[0] + 12, p.N[1] + 8] : p.bD.m;
    a = pt; b = pt;
  } else {
    const r = (p.bD.ang * Math.PI) / 180, lg = (p.espada?.largo ?? 40) + 4;
    a = [p.bD.m[0] + Math.cos(r) * lg * 0.45, p.bD.m[1] + Math.sin(r) * lg * 0.45]; b = [p.bD.m[0] + Math.cos(r) * lg, p.bD.m[1] + Math.sin(r) * lg];
  }
  h.push({ reloj, n: l.golpeN, t: l.golpeT, a, b, m, ang, lg: lgH });
  if (h.length > 4) h.shift();
  return h;
}
/* Golpes sin cajas (lanzamientos, golpes con el rival agarrado, el Diente arrojadizo y la definitiva): su momento de
   impacto hace de ventana para el rastro, que sigue igual a la hoja, al muñón o al punto que golpea */
const VENTANA_SIN_CAJA = (t: number): CajaG => ({ x: 0, y: 0, w: 0, h: 0, ini: Math.max(1, t - 3), fin: t + 1 });
function sinCaja(id: string, golpe: Golpe): CajaG[] {
  if (golpe.cajas.length) return [];
  if (golpe.lanzamiento) return [VENTANA_SIN_CAJA(golpe.lanzamiento.t)];
  if (id === "esp_neutral") return [VENTANA_SIN_CAJA(15)];                                   // el diente sale en el 15
  if (id === "definitiva") return [{ x: 0, y: 0, w: 0, h: 0, ini: 14, fin: 20 }, { x: 0, y: 0, w: 0, h: 0, ini: 44, fin: 50 }];   // tentáculos y tajo
  return [];
}
const TIPO_SIN_CAJA: Record<string, TipoEfecto> = { esp_neutral: "carne", lanzar_abajo: "estocada" };
function tipoDe(id: string, golpe: Golpe, t: number): TipoEfecto {
  if (id === "definitiva") return t < 30 ? "contundente" : "tajo";
  if (id === "aire_neutro") return "rueda";
  return TIPO_EFECTO[id] ?? TIPO_SIN_CAJA[id] ?? (golpe.tipo === "calor" ? "fuego" : "tajo");
}
/* para las herramientas: apagar el rastro y comparar */
export const DEPURA_RASTRO = { apagado: false };
function efectoGolpe(id: string, golpe: Golpe, activas: CajaG[], t: number, h: Traza[], tipo: TipoEfecto): { detras?: Ef; delante?: Ef } {
  void golpe;
  // solo el rastro de los fotogramas en que pega (el tramo que llega a un tick activo): las cajas se hicieron con él
  const k0 = activas[0], p = (t - k0.ini) / Math.max(1, k0.fin - k0.ini + 1), ini = Math.min(...activas.map((k) => k.ini));
  const copia = h.filter((x, i) => x.t >= ini || (i + 1 < h.length && h[i + 1].t >= ini));
  const mi = ARCO_MINIMO.has(id);
  return { detras: (g) => dibujaRastro(g, tipo, activas, copia, p, "detras", mi), delante: (g) => dibujaRastro(g, tipo, activas, copia, p, "delante", mi) };
}
const ARCO_MINIMO = new Set(["aire_neutro_f", "lanzar_atras"]);
function dibujaRastro(g: CanvasRenderingContext2D, tipo: TipoEfecto, activas: CajaG[], h: Traza[], p: number, capa: "detras" | "delante", minimo = false): void {
  if (!h.length) return;
  // el tajo y el fuego van enteros detrás del cuerpo (no le tapan la cara); el barrido, delante; el resto se reparte
  if ((tipo === "tajo" || tipo === "fuego") && capa === "delante") return;
  if (tipo === "barrido" && capa === "detras") return;
  void activas;
  g.save();
  const Q2 = (v: V) => q(Math.round(v[0]), Math.round(v[1]));
  const ult = h[h.length - 1];
  if (tipo === "tajo" || tipo === "fuego" || tipo === "barrido") {
    // en los golpes en que la hoja apenas gira mientras pega (ARCO_MINIMO) el rastro sería una astilla: se alarga hacia atrás hasta 30°
    const dif = (a: number, b: number) => ((((b - a) % 360) + 540) % 360) - 180;
    let giroT = 0; for (let i = 0; i + 1 < h.length; i++) giroT += dif(h[i].ang, h[i + 1].ang);
    if (minimo && Math.abs(giroT) < 30) { const sg = giroT < 0 ? -1 : 1; h = [{ ...h[0], ang: h[0].ang - sg * (30 - Math.abs(giroT)) }, ...h]; }
    const fu = tipo === "fuego", base = fu ? FUEGO : SANGRE, viejo = fu ? "#b8501c" : SANGRE_O, borde = fu ? FUEGO_L : HUESO;
    // lo que barrió la hoja entre cada dos fotogramas: el más reciente, entero; los de antes, más oscuros
    // entre dos fotogramas la hoja gira alrededor de la mano: el barrido es una media luna (mitad de fuera de la hoja)
    const giro = (x: number, y: number, k: number) => x + ((((y - x) % 360) + 540) % 360 - 180) * k;
    for (let i = 0; i + 1 < h.length; i++) {
      const A = h[i], B = h[i + 1], nuevo = i + 2 === h.length, fuera: V[] = [], dentro: V[] = [];
      for (let s2 = 0; s2 <= 1.001; s2 += 1 / 6) {
        const mm: V = [A.m[0] + (B.m[0] - A.m[0]) * s2, A.m[1] + (B.m[1] - A.m[1]) * s2], r = (giro(A.ang, B.ang, s2) * Math.PI) / 180, lg = A.lg + (B.lg - A.lg) * s2;
        // la cola (el tramo más viejo) acaba en punta: el borde de dentro se junta con el de fuera
        const kd = i === 0 ? 1 - 0.45 * s2 * s2 * (3 - 2 * s2) : 0.55;
        fuera.push(Q2([mm[0] + Math.cos(r) * lg, mm[1] + Math.sin(r) * lg])); dentro.push(Q2([mm[0] + Math.cos(r) * lg * kd, mm[1] + Math.sin(r) * lg * kd]));
      }
      poligono(g, [...fuera, ...dentro.reverse()], nuevo ? base : viejo);
      for (let j = 0; j + 1 < fuera.length; j++) linea(g, fuera[j][0], fuera[j][1], fuera[j + 1][0], fuera[j + 1][1], borde, nuevo ? 2 : 1);
      // los dientes de Desgarro marcan el canto (en el fuego, brasas que suben)
      if (nuevo) for (let j = 1; j < fuera.length; j += 2) { g.fillStyle = fu ? FUEGO_L : HUESO; g.fillRect(fuera[j][0], fuera[j][1] - 2 - (fu ? Math.round(p * 3) : 0), 1, 2); }
    }
    if (!fu && h.length > 1) {
      // sangre que sale despedida de la punta, en la dirección del golpe
      const A = h[h.length - 2].b, B = ult.b, dx = B[0] - A[0], dy = B[1] - A[1];
      const dl = Math.hypot(dx, dy) || 1;
      for (let i = 0; i < 5; i++) { const f = 1 + (i % 3), v = Q2([B[0] + (dx / dl) * f - (dy / dl) * ((i % 3) - 1) * 3, B[1] + (dy / dl) * f + (dx / dl) * ((i % 3) - 1) * 3]); g.fillStyle = i % 2 ? SANGRE : SANGRE_O; g.fillRect(v[0], v[1], 2, 1 + (i % 2)); }
    }
    if (tipo === "barrido") polvo(g, [Q2(ult.b)[0], q(0, 0)[1]], 1, 2);
  } else if (tipo === "estocada") {
    // la lanzada: detrás, una punta de lanza de sangre alrededor de la mitad de fuera de la hoja que se alarga más allá
    // de la punta; delante, el estallido de púas de hueso y la sangre que salpica
    const A = ult.a, B = ult.b, dx = B[0] - A[0], dy = B[1] - A[1], dl = Math.hypot(dx, dy) || 1;
    const ux = dx / dl, uy = dy / dl, nx = -uy, ny = ux, largo = 6 + p * 6;
    if (capa === "detras") {
      const P = (f: number, o: number): V => Q2([A[0] + dx * f + nx * o, A[1] + dy * f + ny * o]);
      const punta = Q2([B[0] + ux * largo, B[1] + uy * largo]);
      poligono(g, [P(0, 0), P(0.55, 4), P(0.9, 5), punta, P(0.9, -5), P(0.55, -4)], SANGRE);
      poligono(g, [P(0.35, 0), P(0.7, 2.5), punta, P(0.7, -2.5)], SANGRE_O);
      linea(g, P(0.2, 2)[0], P(0.2, 2)[1], punta[0], punta[1], HUESO, 1); linea(g, P(0.2, -2)[0], P(0.2, -2)[1], punta[0], punta[1], HUESO_S, 1);
    } else {
      const c = Q2([B[0] + ux * (largo - 2), B[1] + uy * (largo - 2)]), r = 4 + p * 3;
      for (let i = 0; i < 7; i++) { const a = Math.atan2(uy, ux) + (i - 3) * 0.5; linea(g, c[0] + Math.cos(a) * r * 0.4, c[1] + Math.sin(a) * r * 0.4, c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, i % 2 ? HUESO_S : HUESO, i === 3 ? 2 : 1); }
      for (let i = 0; i < 5; i++) { const v = Q2([B[0] + ux * (2 + i * 2) + nx * ((i % 3) - 1) * 3, B[1] + uy * (2 + i * 2) + ny * ((i % 3) - 1) * 3]); g.fillStyle = i % 2 ? SANGRE : SANGRE_O; g.fillRect(v[0], v[1] + Math.round(p * i), 2, 2); }
    }
  } else if (tipo === "carne") {
    // el muñón: detrás, la carne que ha barrido el tentáculo entre fotograma y fotograma (de la mitad a la punta), roja y
    // con el borde pálido; delante, la punta revienta en salpicaduras y gotea
    if (capa === "detras") {
      for (let i = 0; i + 1 < h.length; i++) {
        const A = h[i], B = h[i + 1], nuevo = i + 2 === h.length;
        poligono(g, [Q2(A.a), Q2(A.b), Q2(B.b), Q2(B.a)], nuevo ? CARNE : SANGRE_O);
        const pa = Q2(A.b), pb = Q2(B.b); linea(g, pa[0], pa[1], pb[0], pb[1], "#d0606a", nuevo ? 2 : 1);
      }
      // el latigazo: el propio tentáculo se marca grueso, de la mitad a la punta
      for (let s2 = 0; s2 <= 1.001; s2 += 0.1) { const v = Q2([ult.a[0] + (ult.b[0] - ult.a[0]) * s2, ult.a[1] + (ult.b[1] - ult.a[1]) * s2]); g.fillStyle = SANGRE_O; g.fillRect(v[0] - 3, v[1] - 3, 6, 6); }
    } else {
      const v = Q2(ult.b), r = 4 + p * 5;
      for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.4, x = Math.round(v[0] + Math.cos(a) * r), y = Math.round(v[1] + Math.sin(a) * r); g.fillStyle = i % 3 === 0 ? "#d0606a" : i % 2 ? CARNE : SANGRE; g.fillRect(x - 1, y - 1, 3, 3); }
      disco(g, v[0], v[1], 2.5, SANGRE);
      g.fillStyle = SANGRE; g.fillRect(v[0], v[1] + 4, 1, 3); g.fillRect(v[0] + 3, v[1] + 5, 1, 4); g.fillRect(v[0] - 3, v[1] + 4, 1, 2);
    }
  } else if (tipo === "rueda") {
    // el aéreo neutro: el cuerpo entero gira (el sprite rota alrededor del centro del cuerpo), así que en el dibujo la
    // hoja apenas se mueve. El rastro es la rueda que va dejando: una media luna por detrás de la hoja, alrededor del centro
    if (capa === "detras") {
      const P: V = [0, -34], T = ult.b, R = Math.hypot(T[0] - P[0], T[1] - P[1]) - 6, th = Math.atan2(T[1] - P[1], T[0] - P[0]);
      const barre = (1.2 + p * 1.4), fuera: V[] = [], dentro: V[] = [];
      for (let s2 = 0; s2 <= 1.001; s2 += 1 / 10) {
        const a = th - barre * (1 - s2), kd = 1 - 0.45 * Math.min(1, s2 * 2.5);
        fuera.push(Q2([P[0] + Math.cos(a) * R, P[1] + Math.sin(a) * R])); dentro.push(Q2([P[0] + Math.cos(a) * R * kd, P[1] + Math.sin(a) * R * kd]));
      }
      poligono(g, [...fuera, ...dentro.reverse()], SANGRE);
      for (let j = 0; j + 1 < fuera.length; j++) linea(g, fuera[j][0], fuera[j][1], fuera[j + 1][0], fuera[j + 1][1], HUESO, j > fuera.length / 2 ? 2 : 1);
      for (let j = 2; j < fuera.length; j += 2) { g.fillStyle = HUESO; g.fillRect(fuera[j][0], fuera[j][1] - 2, 1, 2); }
    }
  } else {
    // contundente (hombro, botas): delante, una estrella de hueso maciza donde golpea, con dos ondas de choque;
    // detrás, rayas de velocidad por donde venía
    const c = Q2(ult.b), r = 7 + p * 4;
    const A = h[0].b, dx = ult.b[0] - A[0], dy = ult.b[1] - A[1], dl = Math.hypot(dx, dy);
    const ux = dl > 2 ? dx / dl : 1, uy = dl > 2 ? dy / dl : 0;
    if (capa === "detras") {
      for (const o of [-6, -1, 4]) { const p1 = Q2([ult.b[0] - ux * (8 + Math.abs(o)) - uy * o, ult.b[1] - uy * (8 + Math.abs(o)) + ux * o]), p2 = Q2([ult.b[0] - ux * (22 + Math.abs(o)) - uy * o, ult.b[1] - uy * (22 + Math.abs(o)) + ux * o]); linea(g, p1[0], p1[1], p2[0], p2[1], o === -1 ? HUESO : HUESO_S, 1); }
    } else {
      const pts: [number, number][] = [];
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + 0.2, rr = i % 2 ? r * 0.45 : r * (i % 4 === 0 ? 1 : 0.8); pts.push([c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr]); }
      poligono(g, pts, HUESO);
      disco(g, c[0], c[1], r * 0.35, HUESO_S); disco(g, c[0], c[1], 2, SANGRE);
      const ang = Math.atan2(uy, ux);
      for (const [rr, w] of [[r + 3, 1], [r + 6, 1]] as const) for (let s2 = -0.7; s2 <= 0.7; s2 += 0.1) { const a = ang + s2; g.fillStyle = w ? HUESO_S : HUESO; g.fillRect(Math.round(c[0] + Math.cos(a) * rr), Math.round(c[1] + Math.sin(a) * rr), 1, 1); }
    }
  }
  g.restore();
}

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
/* Su sombra: está algo chalado; de vez en cuando se vuelve de golpe hacia su propia sombra, con la espada lista, y se
   queda mirándola como a alguien (su ficha: «lanza un cuchillo contra la sombra de quien le hable») */
const SOMBRA = DD("Su sombra", "Se vuelve de golpe hacia su propia sombra con la espada lista y se queda mirándola, como si fuera alguien; el muñón se queda tieso.", {
  C: [-2, -28], lean: -4, inc: 16, cara: { ojos: "abiertos" }, m: [-6, -38], ang: 158, pD: [[-9, 0], [-4, 0]], pL: [[8, 0], [13, 0]],
  munon: { largo: 5, hacia: [6, -22], ondula: 0 }, espada: { ojo: 1, late: 0.8 }, capa: [2, 0],
});
/* El reposo va en tres capas desfasadas: el cuerpo (cambia el peso despacio y respira hondo), lo orgánico (el muñón da
   espasmos por su cuenta mientras el cuerpo sigue quieto; el latido y el pulso los pone vida()) y la actuación (mira a
   Desgarro y el ojo le devuelve la mirada; una vez de cada tres vueltas, sin avisar, se vuelve hacia su sombra) */
function gesto(x: number, ini: number, fin: number, entra: number, sale: number): number {
  if (x < ini || x >= fin) return 0;
  const k = x < ini + entra ? (x - ini + 1) / entra : x >= fin - sale ? (fin - x) / sale : 1;
  return Math.round(Math.min(1, k) * 4) / 4;
}
function reposo(t: number): PoseD {
  const x = t % 360, vuelta = Math.floor(t / 360);
  // el cuerpo: el peso va y viene en una curva lenta, a escalones de un sexto
  const peso = Math.round((0.5 - 0.5 * Math.cos((t / 300) * Math.PI * 2)) * 6) / 6;
  let p = mezclaD(GUARDIA, GUARDIA_B, peso);
  // la actuación
  const mira = gesto(x, 150, 206, 8, 12);
  if (mira) p = mezclaD(p, MIRA_DESGARRO, mira);
  if (vuelta % 3 === 1) { const s = gesto(x, 262, 334, 2, 30); if (s) p = mezclaD(p, SOMBRA, s); }
  else { const m = gesto(x, 268, 318, 6, 10); if (m) p = mezclaD(p, MUNON_TIEMBLA, m); }
  // lo orgánico: un espasmo del muñón cada 113 fotogramas, aunque el cuerpo no se mueva
  const e = t % 113;
  if (e < 18) p = { ...p, munon: { ...p.munon, largo: p.munon.largo + Math.round(Math.sin((e / 18) * Math.PI) * 5), ondula: (p.munon.ondula ?? 0) + e / 3 } };
  // respira hondo, hundiendo los hombros (dos píxeles)
  return tronco(p, 0, respiro(t, 160, 2), true);
}

/* ---------- Desplazamiento ---------- */

/* Lo que avanza el cuerpo en un ciclo es lo que el pie apoyado recorre hacia atrás: la zancada entre la parte del ciclo
   que está apoyado (andar 18 px en 0,6; correr 28 px en 0,45). Así los pies no patinan ni corren más que el cuerpo */
export const CICLO_ANDAR = Math.round(18 / 0.6), CICLO_CORRER = Math.round(28 / 0.45);
function pie(f: number, zancada: number, alza: number, apoyo: number): [V, V] {
  // el pie apoyado se queda en el suelo y retrocede; el que vuela avanza en arco
  const x = f < apoyo ? zancada / 2 - (f / apoyo) * zancada : -zancada / 2 + ((f - apoyo) / (1 - apoyo)) * zancada;
  const y = f < apoyo ? 0 : -Math.sin(((f - apoyo) / (1 - apoyo)) * Math.PI) * alza;
  return [[x, y], [x + 5, y]];
}
/* Andar: pesado y lento, encorvado, con Desgarro baja por delante; se hunde en cada apoyo. f: fase 0-1 */
function andar(f: number, arrastra = false): PoseD {
  const [tL, pL] = pie(f, 18, 3, 0.6), [tD, pD] = pie((f + 0.5) % 1, 18, 3, 0.6);
  const baja = Math.abs(Math.cos(f * Math.PI * 2));
  const C: V = [1, -29 + baja * 1.2];
  const mece = Math.sin(f * Math.PI * 2);
  return D("Andar", "Paso pesado y lento, encorvado; se hunde en cada apoyo y Desgarro se mece baja por delante.", {
    // el torso va un poco por detrás de las piernas en cada paso; el muñón compensa el vaivén de la espada
    C, lean: (arrastra ? 11 : 9) + Math.cos(f * Math.PI * 4) * 1.5, inc: 4,
    // arrastrando (la entrada), Desgarro va detrás rascando el suelo
    m: arrastra ? [C[0] - 5, C[1] - 3] : [C[0] + 2 + mece, C[1] - 5], ang: arrastra ? 160 + mece * 3 : 42 + mece * 4,
    pL: [[tL[0] + 3, tL[1]], [pL[0] + 3, pL[1]]], pD: [[tD[0] - 1, tD[1]], [pD[0] - 1, pD[1]]],
    munon: { largo: 3, hacia: [C[0] + 22 - mece * 4, C[1] - 18 + mece * 2], ondula: f * 6 }, capa: [-1, 0],
    // en los apoyos fuertes la punta de Desgarro rasca el suelo
    efectos: arrastra || (f * 2) % 1 < 0.1 ? (g, m) => polvo(g, [m.punta[0], q(0, 0)[1]], -1, 2) : undefined,
  });
}
/* Correr: torpe y pesado, muy echado hacia delante, con Desgarro arrastrándose detrás y la capa al viento */
function correr(f: number): PoseD {
  const [tL, pL] = pie(f, 28, 6, 0.45), [tD, pD] = pie((f + 0.5) % 1, 28, 6, 0.45);
  // cojea: un paso empuja fuerte y lo levanta, el otro apenas, y se hunde; el tronco cabecea a destiempo
  const s1 = Math.sin(f * Math.PI * 2), vuelo = s1 > 0 ? s1 * 2.4 : -s1 * 0.6;
  const C: V = [3, -28 - vuelo + (s1 < 0 ? 0.8 : 0)];
  const cabecea = Math.sin(f * Math.PI * 4 - 0.8);
  return D("Correr", "Corre como puede: muy echado hacia delante, cojeando, con el muñón tirando del aire hacia delante y Desgarro a rastras detrás.", {
    // Desgarro va a rastras detrás, rebotando contra el suelo; el brazo, estirado, tira de ella
    C, lean: 24 + cabecea * 2.5, inc: 12, m: [C[0] - 9, C[1] - 2], ang: 165 + Math.sin(f * Math.PI * 4) * 7,
    efectos: (f * 2) % 1 < 0.15 ? (g, m) => polvo(g, [m.punta[0], q(0, 0)[1]], -1, 2) : undefined,
    pL: [[tL[0] + 5, tL[1]], [pL[0] + 5, pL[1]]], pD: [[tD[0] + 1, tD[1]], [pD[0] + 1, pD[1]]],
    munon: { largo: 6 + s1 * 3, hacia: [C[0] + 30, C[1] - 14 + s1 * 4], ondula: f * 10 }, capa: [-6, -2], pelo: [-3, -1], faldon: [-2, 0],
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
/* Arranca a andar: le cuesta. Se inclina, empuja con la pierna de atrás (el talón levantado) y la espada se queda atrás */
const ARRANQUE_PASO = DD("Arranca a andar", "Le cuesta arrancar: se inclina, empuja con la pierna de atrás y la espada se queda atrás un instante.", {
  C: [0, -28], lean: 16, inc: 6, m: [0, -32], ang: 72, pD: [[-9, -2], [-4, 0]], pL: [[7, -3], [11, -2]], munon: { largo: 4, hacia: [24, -36], ondula: 2 }, capa: [-2, 0],
});
/* Retrocede: un paso pesado hacia atrás sin dejar de encarar, con Desgarro por delante */
const RETROCEDE = (f: number): PoseD => {
  const p = andar(1 - f);
  return { ...p, nombre: "Retrocede", texto: "Retrocede a pasos pesados sin dejar de encarar, la espada por delante.", bD: { ...p.bD, ang: p.bD.ang - 14 } };
};
/* El giro: la espada no se levanta, pesa demasiado; gira a ras de suelo, rayándolo, y él pivota encima */
const PIVOTE_BAJO = DD("Pivote", "Pivota de frente con Desgarro a ras de suelo, rayándolo: no la levanta, la arrastra alrededor.", {
  C: [0, -28], lean: 8, inc: 6, cara: { ojos: "abiertos" }, m: [-2, -32], ang: 112, pD: [[-5, 0], [0, 0]], pL: [[5, 0], [10, 0]],
  munon: { largo: 6, hacia: [20, -44], ondula: 2 }, capa: [-4, -2], efectos: (g, m) => polvo(g, [m.punta[0], q(0, 0)[1]], -1, 3),
});
/* Tras el giro, la espada sigue girando y le saca del equilibrio: echa una pierna atrás y abre el muñón de contrapeso */
const TAMBALEO = DD("Tambaleo", "La espada sigue girando y le saca del equilibrio: echa una pierna atrás para no caer y abre el muñón de contrapeso.", {
  C: [-2, -28], lean: -10, inc: -6, cara: { ojos: "abiertos" }, m: [9, -36], ang: 20, pD: [[-12, 0], [-7, 0]], pL: [[8, -1], [13, 0]],
  munon: { largo: 9, hacia: [-10, -48], ondula: 2 }, capa: [4, -2], pelo: [2, -1],
});
/* Al frenar corriendo, Desgarro se le adelanta con su propio peso y él se echa atrás, clavado, para que no le arrastre */
const FRENA_CONTRA = DD("Frena: la espada tira", "Desgarro se le adelanta con su propio peso; él se echa atrás con los pies clavados para que no le arrastre.", {
  C: [1, -27], lean: -12, inc: -8, cara: { ojos: "abiertos" }, m: [11, -32], ang: 12, pD: [[-11, 0], [-6, 0]], pL: [[10, 0], [15, 0]],
  munon: { largo: 8, hacia: [-12, -50], ondula: 2 }, capa: [5, -2], pelo: [3, -1], efectos: (g, m) => polvo(g, [m.punta[0] + 2, q(0, 0)[1]], 1, 2),
});

/* ---------- Agacharse, saltar y caer ---------- */

export const AGACHADO = DD("Agachado", "Muy agachado, las rodillas abiertas y la espada atravesada por delante, a ras de suelo.", {
  C: [-1, -18], lean: 18, inc: 6, m: [6, -24], ang: 12, pD: [[-8, 0], [-3, 0]], pL: [[8, 0], [13, 0]], munon: { largo: 2, hacia: [22, -30], ondula: 1 },
});
const IMPULSO = Pd("Impulso", "Se hunde del todo para saltar, la espada atrás y abajo: le cuesta despegar.", AGACHADO, { C: [-1, -16], lean: 20, inc: 10, m: [-8, -24], ang: 155 });
const SUBE = DD("Sube", "Sube estirado, una rodilla arriba; Desgarro se queda atrás, colgando por debajo, y la capa cuelga.", {
  C: [0, -31], lean: 2, inc: -4, cara: { ojos: "abiertos" }, m: [3, -40], ang: 112, pD: [[-2, -10], [2, -9]], pL: [[6, -15], [10, -14]], capa: [0, 4], pelo: [0, 2],
});
export const CUMBRE = DD("Cumbre", "Arriba del todo: las piernas recogidas, la espada por delante y la capa flotando.", {
  C: [0, -30], lean: 5, m: [6, -38], ang: -8, pD: [[-1, -13], [3, -12]], pL: [[8, -16], [12, -15]],
});
const CAE = DD("Cae", "Cae a plomo con las piernas buscando el suelo, la espada en alto y la capa subiendo.", {
  C: [0, -30], lean: 4, inc: 6, m: [5, -45], ang: -35, pD: [[-3, -3], [1, -2]], pL: [[5, -4], [9, -3]], capa: [0, -6], pelo: [0, -3], faldon: [0, -2],
});
const CAE_RAPIDA = Pd("Caída rápida", "Se desploma con todo el peso: las piernas juntas, la punta de la espada hacia abajo, la capa y el pelo hacia arriba.", CAE, {
  m: [4, -36], ang: 82, pD: [[-1, -1], [3, 0]], pL: [[3, -1], [7, 0]], capa: [0, -11], pelo: [0, -5],
  efectos: (g) => rayas(g, [[q(-7, -80), q(-7, -68)], [q(3, -84), q(3, -70)], [q(10, -76), q(10, -66)]]),
});
const SE_DEJA_CAER = Pd("Se deja caer", "Se encoge y se deja caer: decide desplomarse.", CAE, { lean: 10, inc: 12, m: [6, -40], ang: 60, pD: [[-2, -8], [2, -7]], pL: [[6, -10], [10, -9]] });
const ATERRIZA_PESO = Pd("Aterriza: el peso", "La espada cae de punta contra el suelo y el peso le dobla del todo.", AGACHADO, {
  C: [-1, -15], lean: 26, inc: 14, m: [9, -18], ang: 24, efectos: (g, m) => polvo(g, [m.punta[0], q(0, 0)[1]], 1, 3),
});
const ENTRA_ALZA = Pd("Entrada: la levanta", "Levanta la espada con esfuerzo, echado atrás para no irse con ella.", GUARDIA, { lean: -6, inc: -2, cara: { ojos: "abiertos" }, m: [7, -46], ang: -50, pD: [[-8, 0], [-3, 0]], espada: { ojo: 1, late: 0.8 } });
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
const TREPA = Pd("Trepa", "El muñón tira de él y sube una rodilla al borde.", AGACHADO, { C: [-3, -14], lean: 26, munon: { largo: 8, hacia: [14, -26], ondula: 1 }, m: [-2, -18], ang: 160 });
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
const GOLPEADO_LEVE = Pd("Golpeado (flojo)", "Encaja sin moverse de sitio: un respingo de los hombros, la hoja da un bote hacia arriba y el muñón se encoge.", GUARDIA, {
  C: [-1, -28], lean: -8, inc: -10, cara: { ojos: "abiertos" }, m: [0, -36], ang: 16, munon: { largo: 8, hacia: [22, -52], ondula: 3 }, capa: [2, -1],
});
const GOLPEADO_ESPALDA = Pd("Golpeado por la espalda", "Le dan por detrás: se dobla hacia delante y la espada se le adelanta.", GUARDIA, { lean: 22, inc: 16, m: [8, -30], ang: 50, cara: { ojos: "abiertos" }, capa: [-3, 0] });
/* Tras el impacto, el peso de Desgarro le arrastra el brazo hacia atrás y abajo y le hace dar un paso atrás; el muñón se agita */
const GOLPEADO_PESA = DD("Golpeado: la espada pesa", "El peso de la espada le arrastra el brazo hacia atrás y le hace dar un paso atrás; el muñón se agita.", {
  C: [-4, -27], lean: -6, inc: 6, cara: { ojos: "abiertos" }, m: [-6, -30], ang: 122, pD: [[-11, 0], [-6, 0]], pL: [[6, 0], [11, 0]],
  munon: { largo: 9, hacia: [20, -50], ondula: 4 }, capa: [3, -1],
});
/* Se recompone encorvado, arrastrando la espada hacia delante para apoyarla */
const GOLPEADO_RECOBRA = DD("Golpeado: se recompone", "Se recompone encorvado, arrastrando la espada hacia delante para apoyarla.", {
  C: [-2, -27], lean: 14, inc: 12, m: [4, -32], ang: 76, pD: [[-9, 0], [-4, 0]], pL: [[8, 0], [13, 0]], munon: { largo: 4, hacia: [16, -30], ondula: 2 },
});
/* Golpe flojo: tras el respingo, la hoja da un cabeceo hacia abajo por su peso */
const LEVE_CABECEA = Pd("Golpeado (flojo): la hoja cabecea", "La hoja cabecea hacia abajo por su peso y él se hunde un poco.", GUARDIA, { C: [0, -28], lean: 4, m: [3, -32], ang: 50, munon: { largo: 4, hacia: [20, -44], ondula: 3 } });
/* Por la espalda: la espada sigue hacia delante y le hace dar un traspiés */
const ESPALDA_TRASPIE = DD("Golpeado por la espalda: traspié", "La espada sigue hacia delante con el golpe y le hace dar un traspiés; el muñón se va hacia atrás.", {
  C: [3, -27], lean: 26, inc: 18, cara: { ojos: "abiertos" }, m: [12, -28], ang: 60, pD: [[-6, 0], [-1, 0]], pL: [[13, 0], [18, 0]],
  munon: { largo: 8, hacia: [-6, -54], ondula: 4 }, capa: [-4, -1],
});
const DESPEDIDO_A = DD("Despedido", "Sale despedido arqueado, la espada atrás y las piernas por delante.", {
  C: [0, -30], lean: -28, inc: -16, cara: { ojos: "abiertos" }, m: [-10, -38], ang: 150, pD: [[6, -12], [10, -11]], pL: [[12, -16], [16, -15]], munon: { largo: 6, hacia: [10, -64], ondula: 4 }, capa: [6, -2], pelo: [4, -2],
});
const DESPEDIDO_B = Pd("Despedido B", "Da vueltas: las piernas arriba.", DESPEDIDO_A, { lean: -44, pD: [[12, -26], [16, -28]], pL: [[16, -30], [20, -33]] });
const DESPEDIDO_ESPALDA = Pd("Despedido por la espalda", "Sale despedido de cara, doblado, con las piernas atrás.", DESPEDIDO_A, { lean: 30, inc: 16, m: [10, -34], ang: 30, pD: [[-12, -8], [-14, -4]], pL: [[-7, -10], [-9, -6]], capa: [-6, -2] });
/* Tumbado: se dibuja de pie y el sprite entero gira a un lado (giro de un cuarto: los píxeles no se deforman). El juego
   gira el sprite alrededor de un punto a media altura del luchador tumbado (render/pelea.ts: 0,7 de su ancho, unos 9 px
   sobre el suelo), así que la pose va casi centrada: con el eje del cuerpo en x 2 (girado un cuarto, cuanto más a la derecha, más arriba), la capa y la armadura quedan apoyadas en el suelo */
const TUMBADO_DE_PIE = DD("Tumbado", "Tirado de espaldas, la espada al lado y el muñón quieto.", {
  C: [2, -29], lean: 0, inc: 0, cara: { ojos: "entornados" }, m: [6, -36], ang: 88, pD: [[-1, 0], [4, 0]], pL: [[5, 0], [10, 0]], munon: { largo: 3, hacia: [22, -38], ondula: 0 },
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
const L_ALZA = Pd("Ligero: por encima", "La muñeca sube la hoja por encima de la cabeza, por delante, camino del tajo.", GUARDIA, { lean: 7, inc: -4, cara: { ojos: "abiertos" }, m: [10, -52], ang: -62 });
const L_CORTE = Pd("Ligero: tajo", "Un tajo corto por delante a la altura del pecho, girando la muñeca.", GUARDIA, {
  lean: 12, m: [9, -42], ang: 8, cara: { ojos: "abiertos" }, espada: { ojo: 1 }, efectos: estela([-3, -48], 50, -60, 8),
});
const L_RECOGE = Pd("Ligero: recoge", "La hoja sigue un poco hacia abajo y vuelve.", GUARDIA, { lean: 10, m: [6, -36], ang: 40 });
// Medio: Ataque múltiple, dos tajos seguidos: de arriba abajo y de vuelta, en ocho
const M_ARMA = Pd("Medio: arma", "Alza la espada por encima del hombro, de lado, con el peso atrás.", GUARDIA, { lean: -2, m: [0, -54], ang: -120, brazoDetras: true, cara: { ojos: "abiertos" } });
const M_TAJO1 = Pd("Medio: primer tajo", "El primer tajo, de arriba abajo por delante.", GUARDIA, {
  C: [1, -28], lean: 8, m: [9, -38], ang: 40, cara: { ojos: "abiertos" }, espada: { ojo: 1 }, efectos: estela([-4, -48], 52, -80, 40),
});
const M_VUELTA = Pd("Medio: vuelta", "Sin parar, la hoja da la vuelta por abajo y vuelve a subir.", GUARDIA, { C: [1, -28], lean: 10, m: [6, -30], ang: 105 });
const M_SUBE = Pd("Medio: sube", "La hoja sube por delante desde abajo y el cuerpo entra detrás de ella.", GUARDIA, {
  C: [3, -28], lean: 16, cara: { ojos: "abiertos" }, m: [11, -36], ang: 38, pD: [[-11, 0], [-6, 0]], pL: [[11, 0], [16, 0]], espada: { ojo: 1 },
});
const M_TAJO2 = Pd("Medio: segundo tajo", "El segundo, de abajo arriba y hacia delante, con todo el cuerpo.", GUARDIA, {
  C: [4, -27], lean: 20, inc: 8, m: [12, -46], ang: -22, pD: [[-12, 0], [-7, 0]], pL: [[12, 0], [17, 0]], cara: { ojos: "abiertos" }, espada: { ojo: 1, late: 0.8 }, capa: [-4, -2], efectos: estela([-2, -48], 52, 110, -30),
});
const M_SIGUE = Pd("Medio: sigue", "La hoja sigue hacia arriba, por delante de él, y se queda abierto un momento.", GUARDIA, { C: [2, -28], lean: 10, m: [11, -47], ang: -58, pL: [[10, 0], [15, 0]] });
// Fuerte: el tajo de referencia (arte/darian-tajo.ts), con un dibujo de paso por encima de la cabeza
const F_ATRAS = Pd("Fuerte: echa la hoja atrás", "Echa la hoja atrás y abajo, arrastrándola, para alzarla por detrás.", GUARDIA, { C: [0, -28], lean: 0, inc: 0, m: [-6, -36], ang: 175, brazoDetras: true, pD: [[-8, 0], [-3, 0]] });
const F_ALTO = DD("Fuerte: por encima", "La hoja pasa por encima de la cabeza, por detrás, camino del tajo.", {
  C: [1, -28], lean: 2, inc: -8, cara: { ojos: "abiertos" }, m: [-2, -62], ang: -95, brazoDetras: true, pD: [[-12, 0], [-7, 0]], pL: [[12, 0], [17, 0]],
  munon: { largo: 6, hacia: [24, -40], ondula: 2 }, espada: { dientes: 3, ojo: 1, late: 0.7 },
});
/* El impacto del tajo de referencia, con su arco marcado como efecto de golpe */
const IMPACTO_D: PoseD = { ...IMPACTO, efectos: IMPACTO.efectos && deGolpe(IMPACTO.efectos) };
/* Fuerte: la hoja empieza a caer por delante, arriba (la primera caja, la alta) */
const F_CAE: PoseD = { ...mezclaD(F_ALTO, IMPACTO, 0.4), nombre: "Fuerte: cae", texto: "La hoja empieza a caer por delante desde lo alto; el cuerpo se vuelca detrás.", efectos: deGolpe((g) => arco(g, q(10, -40), 32, 42, -100, -40)) };
const F_RECOGE = Pd("Fuerte: recoge", "Saca la hoja del suelo tirando con todo el cuerpo.", GUARDIA, { C: [1, -27], lean: 16, m: [8, -30], ang: 70, pL: [[11, 0], [16, 0]] });
// Abajo
const LA_ARMA = Pd("Ligero abajo: arma", "Agachado, recoge la espada a la cadera con la punta por delante, para meterla.", AGACHADO, { lean: 10, m: [-4, -23], ang: 10 });
const LA_PUNTA = Pd("Ligero abajo: punta", "Mete la punta a ras de suelo, estirando el brazo.", AGACHADO, { lean: 22, m: [10, -20], ang: 6, espada: { ojo: 1 }, efectos: (g, m) => rayas(g, [[[m.punta[0] - 10, m.punta[1] - 2], [m.punta[0] - 2, m.punta[1] - 2]]]) });
/* El rastro de un barrido a ras de suelo que marca, más o menos, dónde pega: unos píxeles más pequeño que su caja (de x0 a
   x1, en píxeles hacia delante desde los pies; la caja es de 16 de alto desde el suelo) */
const zonaSuelo = (x0: number, x1: number): Ef => deGolpe((g) => {
  rayas(g, [[q(x0, -11), q(x1, -11)], [q(x0 + 5, -6), q(x1 - 5, -6)]]);
  g.fillStyle = "rgba(236, 230, 218, 0.35)";
  for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x += 3) { const p = q(x, -3); g.fillRect(p[0], p[1], 2, 1); }
});
const MA_ARMA = Pd("Medio abajo: alza", "Agachado, alza la hoja por detrás de la espalda para barrer primero a su espalda.", AGACHADO, { lean: 2, inc: 4, m: [-6, -26], ang: -150, brazoDetras: true });
const MA_ATRAS = Pd("Medio abajo: barre detrás", "Baja la hoja barriendo el suelo a su espalda, de plano.", AGACHADO, {
  lean: -2, m: [-10, -18], ang: 178, brazoDetras: true, espada: { ojo: 1 }, efectos: zonaSuelo(-48, -10),
});
/* Agachado, la hoja no puede apuntar abajo sin hundirse en el suelo: cuando pasa de atrás a delante (o al revés) a ras
   de suelo, se dibuja de frente y acortada, como si viniera hacia la cámara */
const MA_PASA = Pd("Medio abajo: pasa por delante", "La hoja pasa por delante de él a ras de suelo, de cara: se ve corta.", AGACHADO, { lean: 18, m: [4, -18], ang: 95, espada: { ojo: 1, largo: 14 } });
const MA_BARRE = Pd("Medio abajo: barre", "Sigue la vuelta y barre el suelo por delante con la hoja de plano.", AGACHADO, { lean: 24, m: [10, -16], ang: 2, espada: { ojo: 1 }, efectos: zonaSuelo(10, 48) });
const MA_SIGUE = Pd("Medio abajo: sigue", "La hoja sigue hacia delante y se para.", AGACHADO, { lean: 20, m: [8, -18], ang: -15 });
const FA_ARMA = Pd("Fuerte abajo: arma", "Se hunde y lleva la espada al lado, lista para dar la vuelta.", AGACHADO, { C: [-1, -17], lean: 6, m: [-6, -20], ang: 170 });
const FA_CARGA = Pd("Fuerte abajo: carga", "Aprieta, con la hoja muy atrás y el muñón agarrado al suelo.", FA_ARMA, { lean: 2, m: [-9, -20], ang: 172, munon: { largo: 10, hacia: [18, 0], ondula: 1 }, espada: { ojo: 1, late: 0.8 } });
const FA_PASA = Pd("Fuerte abajo: la hoja pasa", "La hoja da la vuelta a ras de suelo, de cara: se ve corta.", AGACHADO, { lean: 16, m: [3, -18], ang: 95, espada: { ojo: 1, largo: 14 } });
const FA_DELANTE = Pd("Fuerte abajo: delante", "El molinete: la hoja barre a ras de suelo por delante.", AGACHADO, { lean: 20, m: [10, -18], ang: 0, espada: { ojo: 1 }, efectos: barrido(-1) });
const FA_DETRAS = Pd("Fuerte abajo: detrás", "Sigue la vuelta por detrás de él, por encima de su pie.", AGACHADO, { lean: -6, m: [-8, -20], ang: 178, brazoDetras: true, espada: { ojo: 1 }, efectos: barrido(1) });
const FA_SIGUE = Pd("Fuerte abajo: sigue", "Termina la vuelta, doblado, con la espada a un lado.", AGACHADO, { lean: 10, m: [-4, -22], ang: 160 });
// Arriba
const LU_ARMA = Pd("Ligero arriba: arma", "Baja la espada a la cadera, la punta arriba y por delante.", GUARDIA, { m: [6, -34], ang: -50 });
const LU_PUNTA = Pd("Ligero arriba: punta", "Clava la punta hacia arriba por delante de la cara, el brazo estirado.", GUARDIA, { lean: 0, inc: -10, cara: { ojos: "abiertos" }, m: [11, -56], ang: -84, espada: { ojo: 1 } });
const MU_ARMA = Pd("Medio arriba: arma", "Lleva la espada por delante, baja.", GUARDIA, { lean: 12, m: [8, -32], ang: 30 });
const MU_DELANTE = Pd("Medio arriba: delante", "El arco empieza por delante, subiendo.", GUARDIA, { lean: 6, m: [9, -44], ang: -40, cara: { ojos: "abiertos" }, espada: { ojo: 1 }, efectos: estela([-3, -48], 50, 30, -40) });
const MU_ARRIBA = Pd("Medio arriba: encima", "La hoja pasa por encima de su cabeza.", GUARDIA, { lean: -2, inc: -10, m: [0, -62], ang: -92, brazoDetras: true, cara: { ojos: "abiertos" }, espada: { ojo: 1 }, efectos: estela([-3, -48], 52, -40, -92) });
const MU_DETRAS = Pd("Medio arriba: detrás", "Y termina por detrás, con el peso atrás.", GUARDIA, { lean: -10, m: [-8, -56], ang: -150, brazoDetras: true, efectos: estela([-3, -48], 50, -92, -150) });
const AA_ARMA = Pd("Antiaéreo: arma", "Se agacha con la hoja por delante, a ras de suelo.", AGACHADO, { lean: 14, m: [9, -20], ang: 22 });
const AA_CARGA = Pd("Antiaéreo: carga", "Aprieta, con la espada a ras de suelo y el ojo abierto mirando arriba.", AA_ARMA, { lean: 18, m: [8, -20], ang: 26, espada: { ojo: 1, late: 0.8 } });
const AA_SUBE = DD("Antiaéreo: sube", "Se estira de golpe y la hoja sube por delante.", {
  C: [1, -30], lean: 4, inc: -6, cara: { ojos: "abiertos" }, m: [10, -48], ang: -55, pD: [[-6, 0], [-1, 0]], pL: [[7, 0], [12, 0]], espada: { ojo: 1 }, efectos: estela([-3, -50], 50, 50, -55),
});
const AA_ALTO = Pd("Antiaéreo: arriba", "La hoja llega a lo alto, recta, y él queda estirado de puntillas; el brazo sube por la nuca, por delante de la cabeza.", AA_SUBE, { m: [-1, -71], ang: -88, efectos: estela([-3, -50], 52, -55, -92) });
const AA_SIGUE = Pd("Antiaéreo: sigue", "Baja la espada despacio, pesada.", GUARDIA, { lean: 2, m: [6, -46], ang: -40 });
// Corriendo: la embestida con el hombro de la hombrera
const CA_EMBISTE = DD("Embestida", "Embiste con el hombro de la hombrera por delante, agachado, con Desgarro atrás.", {
  C: [4, -26], lean: 24, inc: 14, cara: { ojos: "abiertos" }, m: [-4, -30], ang: 170, pD: [[-10, 0], [-5, 0]], pL: [[12, 0], [17, 0]], capa: [-5, -1],
  efectos: (g) => rayas(g, [[q(-20, -40), q(-10, -40)], [q(-22, -30), q(-12, -30)]]),
});
const CA_FRENA = Pd("Embestida: frena", "Frena del choque, echado atrás.", DERRAPE, { efectos: undefined });

/* ---------- Aéreos ---------- */

const AN_ARMA = Pd("Aéreo neutro: arma", "En el aire, recoge la espada al lado.", CUMBRE, { m: [-6, -36], ang: 170 });
/* Aéreo neutro: se hace una bola y da una vuelta entera en el aire con Desgarro estirada, como una rueda (el giro es del
   sprite entero, ver dibujoBase) */
const AN_BOLA = Pd("Aéreo neutro: la rueda", "Se hace una bola, las rodillas al pecho, y da una vuelta entera con Desgarro estirada como una rueda.", CUMBRE, {
  lean: 30, inc: 16, cara: { ojos: "abiertos" }, m: [10, -34], ang: 0, pD: [[1, -17], [4, -16]], pL: [[5, -19], [8, -18]], capa: [-3, -4], espada: { ojo: 1 },
  efectos: deGolpe((g) => arco(g, q(0, -32), 38, 46, -40, 250)),
});
const AD_ARMA = Pd("Aéreo adelante: arma", "Alza la espada por encima de la cabeza.", CUMBRE, { m: [-2, -60], ang: -110, brazoDetras: true, cara: { ojos: "abiertos" } });
const AD_TAJO = Pd("Aéreo adelante: tajo", "Un tajo en picado: se vuelca casi tumbado sobre la espada, con las piernas atrás.", CUMBRE, { lean: 28, inc: 16, m: [12, -34], ang: 50, pD: [[-13, -10], [-10, -7]], pL: [[-7, -12], [-4, -9]], capa: [-4, -4], cara: { ojos: "abiertos" }, espada: { ojo: 1 }, efectos: estela([-3, -48], 52, -100, 45) });
/* La hoja pasa por encima de la cabeza, por delante: sin esta clave la mezcla tomaba el camino corto, por debajo del cuerpo */
const AD_ENCIMA = Pd("Aéreo adelante: por encima", "La hoja pasa por encima de la cabeza, por delante, y el cuerpo empieza a volcarse.", CUMBRE, { lean: 10, inc: 0, cara: { ojos: "abiertos" }, m: [8, -56], ang: -40, pD: [[-8, -10], [-5, -8]], pL: [[0, -12], [3, -10]] });
const AD_SIGUE = Pd("Aéreo adelante: sigue", "La hoja sigue hacia abajo y le arrastra, todavía volcado.", CUMBRE, { lean: 24, inc: 14, m: [9, -28], ang: 80, pD: [[-12, -10], [-9, -7]], pL: [[-6, -12], [-3, -9]] });
const AT_MIRA = Pd("Aéreo atrás: mira", "Mira hacia atrás por encima del hombro; el muñón se recoge.", CUMBRE, { lean: -2, inc: -6, munon: { largo: 2, hacia: [0, -40], ondula: 1 } });
const AT_LATIGO = Pd("Aéreo atrás: latigazo", "El muñón da un latigazo hacia atrás, largo, por detrás de la espalda.", CUMBRE, {
  // el cuerpo contrarresta el latigazo: se echa hacia delante, las piernas patean hacia delante y la espada va de contrapeso
  // una V: el tronco volcado hacia delante y las piernas levantadas por delante, contra el latigazo del muñón hacia atrás
  lean: 32, inc: 18, cara: { ojos: "abiertos" }, munon: { largo: 36, hacia: [-34, -40], ondula: 2 }, m: [13, -30], ang: 15,
  pD: [[12, -18], [15, -21]], pL: [[16, -20], [19, -23]], capa: [-4, -5],
});
const AU_ARMA = Pd("Aéreo arriba: arma", "Baja la espada al costado.", CUMBRE, { m: [5, -32], ang: 60 });
const AU_HOJA = Pd("Aéreo arriba: hoja", "Se estira entero hacia arriba, las piernas colgando, y lanza la hoja en arco por encima de la cabeza.", CUMBRE, { lean: -10, inc: -14, pD: [[-2, -1], [1, 0]], pL: [[3, -2], [6, -1]], m: [3, -60], ang: -90, brazoDetras: true, cara: { ojos: "abiertos" }, espada: { ojo: 1 }, efectos: estela([-3, -48], 50, -10, -92) });
const AB_ARMA = Pd("Aéreo abajo: arma", "Alza la espada con la punta hacia abajo, por encima.", CUMBRE, { m: [4, -52], ang: 88, inc: 8 });
const AB_CLAVA = Pd("Aéreo abajo: la clava", "Clava a Desgarro hacia abajo con todo el peso, las piernas abiertas.", CUMBRE, {
  lean: 8, inc: 14, cara: { ojos: "abiertos" }, m: [3, -28], ang: 90, pD: [[-14, -6], [-12, -3]], pL: [[17, -8], [20, -5]], espada: { ojo: 1 },
  efectos: (g, m) => rayas(g, [[[m.punta[0] - 4, m.punta[1] - 14], [m.punta[0] - 4, m.punta[1] - 4]], [[m.punta[0] + 4, m.punta[1] - 14], [m.punta[0] + 4, m.punta[1] - 4]]]),
});

/* ---------- Especiales ---------- */

// Diente arrojadizo: el muñón arranca un diente de la hoja y lo lanza
function pintaDiente(g: CanvasRenderingContext2D, p: V): void {
  disco(g, p[0], p[1], 1.8, DAR.huesoO);
  linea(g, p[0] - 1, p[1] + 1, p[0] + 2, p[1] - 2, DAR.diente, 2);
}
const DI_ARRANCA = Pd("Diente: arranca", "Acerca la hoja al muñón, que agarra un diente del filo.", GUARDIA, {
  lean: 9, inc: 12, cara: { ojos: "abiertos" }, m: [7, -40], ang: -10, munon: { largo: 7, hacia: [20, -48], ondula: 0 }, espada: { ojo: 1, late: 0.8 },
});
const DI_TIRA = Pd("Diente: tira", "Tira del diente echado atrás, con los pies clavados, haciendo fuerza: la espada se encoge de dolor y suelta sangre.", DI_ARRANCA, {
  C: [-2, -28], lean: -8, inc: -6, m: [4, -38], ang: -24, pD: [[-9, 0], [-4, 0]], pL: [[8, 0], [13, 0]], munon: { largo: 9, hacia: [22, -58], ondula: 0 }, espada: { ojo: 0.2, late: 1 },
  efectos: persistente((g, m) => { if (m.munon) pintaDiente(g, m.munon); }),
});
const DI_LANZA = Pd("Diente: lanza", "Lo lanza como un cuchillo con un latigazo del muñón hacia delante.", GUARDIA, {
  C: [2, -28], lean: 16, cara: { ojos: "abiertos" }, m: [-2, -40], ang: -150, pL: [[12, 0], [17, 0]], munon: { largo: 18, hacia: [34, -48], ondula: 0.5 },
  efectos: (g, m) => { if (m.munon) rayas(g, [[[m.munon[0] - 10, m.munon[1] + 1], [m.munon[0] - 2, m.munon[1] + 1]]]); },
});
// Golpe Cauterizante: la hoja al rojo
const ROJO: OpcionesDesgarro = { rojo: 1, ojo: 1, late: 1 };
const CAU_ARMA = Pd("Cauterizante: se enciende", "Alza a Desgarro, que se pone al rojo de la empuñadura a la punta.", GUARDIA, {
  lean: -4, inc: -6, cara: { ojos: "abiertos" }, m: [-2, -56], ang: -115, brazoDetras: true, espada: ROJO,
});
const CAU_TAJO = Pd("Cauterizante: tajo", "Un tajo de fuego de arriba abajo, con todo el cuerpo.", GUARDIA, {
  C: [2, -27], lean: 18, m: [11, -36], ang: 42, pD: [[-10, 0], [-5, 0]], pL: [[12, 0], [17, 0]], cara: { ojos: "abiertos" }, espada: ROJO,
  efectos: estela([-2, -46], 54, -110, 42),
});
const CAU_SIGUE = Pd("Cauterizante: sigue", "La hoja humea en el suelo; él se queda doblado.", CAU_TAJO, { lean: 22, m: [8, -28], ang: 75, espada: { rojo: 1, ojo: 0.5, late: 0.5 } });
// Zarpazo de carne: la recuperación
const ZAR_AGACHA = Pd("Zarpazo: se encoge", "Se encoge un instante, el muñón recogido.", CUMBRE, { munon: { largo: 1, hacia: [10, -60], ondula: 0 } });
const ZAR_ESTIRA = Pd("Zarpazo: se estira", "El muñón se estira hacia arriba, largo, buscando un borde.", CUMBRE, {
  lean: -6, inc: -12, cara: { ojos: "abiertos" }, munon: { largo: 34, hacia: [20, -110], ondula: 1.5 }, m: [-4, -36], ang: 140,
  pD: [[-3, -2], [0, -1]], pL: [[3, -3], [6, -2]],   // cuelga del muñón: las piernas caen
});
const ZAR_SUBE = Pd("Zarpazo: pasa por encima", "El tirón le sube por encima de donde se ha agarrado: encogido, echado hacia delante, con las piernas detrás.", CUMBRE, {
  lean: 18, inc: 12, munon: { largo: 10, hacia: [16, -70], ondula: 1 }, pD: [[-8, -8], [-5, -5]], pL: [[-2, -10], [1, -7]], m: [-6, -34], ang: 150,
});
const ZAR_TIRA = Pd("Zarpazo: tira", "Tira de sí mismo hacia arriba con el muñón tenso.", ZAR_ESTIRA, { lean: 6, munon: { largo: 20, hacia: [14, -96], ondula: 0.3 }, pD: [[-3, -6], [1, -5]], pL: [[4, -8], [8, -7]] });
// «Sujétalo, yo lo abro»: la guardia del contraataque
const SUJ_GUARDIA = DD("Sujétalo: espera", "Se planta con la espada atrás y el muñón abierto delante, esperando a que le ataquen.", {
  C: [-1, -27], lean: 4, inc: 4, cara: { ojos: "abiertos" }, m: [-6, -40], ang: -140, pD: [[-9, 0], [-4, 0]], pL: [[8, 0], [13, 0]],
  munon: { largo: 9, hacia: [26, -44], ondula: 0.8 }, espada: { ojo: 1, late: 0.5 },
});
const SUJ_VENDIDO = Pd("Sujétalo: vendido", "Nadie ha picado: baja los brazos, resoplando.", GUARDIA, { lean: 14, inc: 14, m: [4, -30], ang: 70, munon: { largo: 2, hacia: [12, -24], ondula: 0 } });
const ABRE_SUJETA = Pd("Sujétalo: lo sujeta", "El muñón se enrosca al que le ha atacado y lo sujeta; el tirón le arrastra hacia delante y clava la pierna de atrás.", SUJ_GUARDIA, {
  C: [1, -27], lean: 12, inc: 8, pD: [[-11, 0], [-6, 0]], munon: { largo: 16, hacia: [32, -40], ondula: 0.2 }, espada: { ojo: 1, late: 1 },
});
const ABRE_TAJO = Pd("Sujétalo: lo abre", "Y Desgarro lo abre de arriba abajo.", GUARDIA, {
  C: [2, -27], lean: 18, m: [11, -38], ang: 40, pD: [[-10, 0], [-5, 0]], pL: [[12, 0], [17, 0]], cara: { ojos: "abiertos" },
  munon: { largo: 14, hacia: [30, -36], ondula: 0.2 }, espada: { ojo: 1, late: 1 }, efectos: estela([-2, -46], 54, -120, 40),
});
const ABRE_SIGUE = Pd("Sujétalo: suelta", "Lo suelta; la hoja sigue hasta el suelo.", ABRE_TAJO, { lean: 20, m: [8, -28], ang: 78, munon: { largo: 3, hacia: [20, -30], ondula: 1 }, efectos: undefined });
// En equipos: el tajo a quien golpea un compañero
const REAC_ARMA = Pd("Sujétalo (equipo): arma", "Gira la cabeza hacia el que tiene pegado y alza la espada.", GUARDIA, { lean: 0, cara: { ojos: "abiertos" }, m: [-2, -54], ang: -120, brazoDetras: true });
const REAC_TAJO = Pd("Sujétalo (equipo): tajo", "Le da un tajo mientras su compañero lo tiene ocupado.", ABRE_TAJO, { munon: { largo: 3, hacia: [20, -44], ondula: 1 } });

/* ---------- Agarres: con el muñón ---------- */

const AGA_ESTIRA = Pd("Agarre: lanza el muñón", "Lanza el muñón hacia delante como un látigo y echa el cuerpo atrás para no irse con él.", GUARDIA, { lean: 0, cara: { ojos: "abiertos" }, m: [-4, -38], ang: 160, munon: { largo: 14, hacia: [34, -42], ondula: 1 } });
const AGA_ALCANZA = Pd("Agarre: alcanza", "El muñón llega lejos, abierto en tentáculos; él se echa atrás, con los pies clavados, para compensar.", AGA_ESTIRA, { C: [-2, -29], lean: -8, pD: [[-10, 0], [-5, 0]], munon: { largo: 30, hacia: [42, -38], ondula: 0.5 } });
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
const LAN_AB_CAE = Pd("Lanzar abajo: cae", "Lo baja de golpe con el muñón y la hoja cae por delante, desde arriba.", SUJETA, { lean: 14, inc: 8, munon: { largo: 16, hacia: [26, -30], ondula: 0.3 }, m: [9, -50], ang: -20, espada: { ojo: 1, late: 1 } });
const LAN_AB = Pd("Lanzar abajo", "Lo estampa contra el suelo con el muñón y le clava la espada.", AGACHADO, {
  lean: 24, cara: { ojos: "abiertos" }, munon: { largo: 16, hacia: [24, -6], ondula: 0.3 }, m: [10, -26], ang: 80, espada: { ojo: 1, late: 1 },
  efectos: (g) => polvo(g, q(20, 0), 1, 4),
});

/* ---------- Burla, definitiva y partida ---------- */

// Burla: afila a Desgarro arrancándole un diente con el muñón y lo tira al suelo (sin efecto)
const BURLA_A = Pd("Burla: mira el filo", "Levanta la hoja de lado y mira los dientes del filo.", MIRA_DESGARRO, { m: [6, -42], ang: -15, munon: { largo: 6, hacia: [20, -46], ondula: 1 } });
const BURLA_TIRA = Pd("Burla: tira", "El muñón agarra un diente y tira; la espada se retuerce.", BURLA_A, { lean: -2, munon: { largo: 8, hacia: [22, -52], ondula: 0 }, espada: { ojo: 0.2, late: 1 } });
const BURLA_ARRANCA = Pd("Burla: lo arranca", "Lo arranca de un tirón.", BURLA_TIRA, { munon: { largo: 10, hacia: [24, -62], ondula: 0 }, efectos: persistente((g, m) => { if (m.munon) pintaDiente(g, m.munon); }) });
const BURLA_SUELTA = Pd("Burla: lo tira", "Lo deja caer al suelo sin mirarlo y vuelve a su guardia.", GUARDIA, { inc: 6, munon: { largo: 6, hacia: [22, -30], ondula: 1 }, efectos: persistente((g) => pintaDiente(g, q(22, -2))) });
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
  // (la mano algo más baja y la hoja inclinada: entera dentro del dibujo, sin salirse por arriba)
  lean: 0, inc: -6, cara: { ojos: "abiertos" }, m: [-10, -58], ang: -72, espada: { ojo: 1, late: 0.8 }, munon: { largo: 5, hacia: [20, -56], ondula: 2 },
});
const DERROTA = Pd("Derrota", "De rodillas, apoyado en la espada clavada, con la cabeza gacha.", RODILLA, { lean: 18, inc: 20, cara: { ojos: "entornados" }, espada: { ojo: 0 } });

/* ---------- Poses de paso (26-dic-2026) ----------
   Darian tenía tantas poses por golpe como los demás, pero sus golpes duran más y Desgarro es enorme: cada cambio de
   dibujo era el salto más grande del elenco. Estas poses parten los huecos largos; cada una es de cuerpo entero. */

// Suelo
const M_BAJA = Pd("Medio: deja caer", "Tras el segundo tajo deja caer la espada por delante, cansado.", GUARDIA, { C: [1, -28], lean: 8, inc: 6, m: [7, -38], ang: 18, pL: [[10, 0], [15, 0]] });
const F_ARRASTRA = DD("Fuerte: la hoja tira", "La hoja sigue mordiendo el suelo y tira de él: más doblado todavía, con el muñón agitándose detrás.", {
  C: [3, -26], lean: 22, inc: 18, m: [12, -28], ang: 76, pD: [[-10, 0], [-5, 0]], pL: [[14, 0], [20, 0]],
  munon: { largo: 4, hacia: [4, -58], ondula: 4 }, capa: [2, -1], pelo: [2, 0], espada: { ojo: 0.7, late: 0.8 },
  fondo: (g, m) => polvo(g, [m.punta[0], q(0, 0)[1]], 1, 2),
});
const F_ENDEREZA = Pd("Fuerte: se endereza", "Se endereza despacio con la espada todavía baja y vuelve a cargar el peso atrás.", GUARDIA, { C: [1, -28], lean: 10, inc: 6, m: [5, -31], ang: 52, pL: [[10, 0], [15, 0]] });
const LA_RECOGE = Pd("Ligero abajo: recoge", "Saca la punta y la recoge, todavía agachado.", AGACHADO, { lean: 20, m: [7, -22], ang: 22 });
const MA_RECOGE = Pd("Medio abajo: recoge", "Recoge la hoja hacia él, de plano.", AGACHADO, { lean: 16, m: [5, -21], ang: 30 });
const FA_ENDEREZA = Pd("Fuerte abajo: recoge", "Recoge la hoja por delante, a ras de suelo, todavía hundido y resoplando.", AGACHADO, { lean: 14, inc: 10, m: [6, -24], ang: 26 });
const AA_BAJA = Pd("Antiaéreo: baja", "La hoja cae por delante con su propio peso.", GUARDIA, { lean: 6, inc: 2, m: [8, -38], ang: 2 });
const CA_CHOCA = Pd("Embestida: choca", "El hombro choca: se encoge contra la hombrera y la malla se le sube.", CA_EMBISTE, {
  C: [5, -25], lean: 28, inc: 18, capa: [-3, -3], efectos: (g) => rayas(g, [[q(-16, -38), q(-8, -38)], [q(-18, -28), q(-10, -28)]]),
});

// Aéreos
const AN_SIGUE = Pd("Aéreo neutro: remata", "La hoja termina la vuelta subiendo por detrás, por encima del hombro.", CUMBRE, { m: [-5, -50], ang: -125, brazoDetras: true, cara: { ojos: "abiertos" } });
const AD_ALZA = Pd("Aéreo adelante: se arquea", "Se arquea hacia atrás con la espada muy atrás, las piernas estiradas: todo el peso para el tajo.", CUMBRE, {
  lean: -8, inc: -8, cara: { ojos: "abiertos" }, m: [-6, -58], ang: -145, brazoDetras: true, pD: [[-4, -10], [0, -9]], pL: [[6, -12], [10, -11]], capa: [2, -2], pelo: [1, -1],
});
const AD_RECOGE = Pd("Aéreo adelante: recoge", "Recoge la espada a medias, el cuerpo todavía doblado.", CUMBRE, { lean: 8, m: [7, -38], ang: 30 });
const AT_CARGA = Pd("Aéreo atrás: enrosca", "El muñón se enrosca hacia delante para coger impulso; él gira los hombros.", CUMBRE, {
  lean: -8, inc: -4, cara: { ojos: "abiertos" }, munon: { largo: 6, hacia: [16, -34], ondula: 1 }, m: [4, -38], ang: -20,
});
const AT_RECOGE = Pd("Aéreo atrás: recoge", "El muñón vuelve retorciéndose, todavía largo, y le tira hacia atrás.", CUMBRE, { lean: -4, munon: { largo: 16, hacia: [-16, -30], ondula: 4 }, m: [7, -38], ang: -8 });
const AU_DELANTE = Pd("Aéreo arriba: delante", "La hoja sube por delante en arco.", CUMBRE, {
  lean: -6, inc: -10, cara: { ojos: "abiertos" }, m: [9, -46], ang: -40, pD: [[-2, -3], [1, -2]], pL: [[3, -4], [6, -3]], espada: { ojo: 1 }, efectos: estela([-3, -48], 50, 40, -40),
});
const AU_DETRAS = Pd("Aéreo arriba: detrás", "Y acaba por detrás de la cabeza, con el pecho abierto y las piernas colgando.", CUMBRE, { lean: -10, inc: -10, pD: [[-3, -2], [0, -1]], pL: [[2, -3], [5, -2]], m: [-6, -56], ang: -140, brazoDetras: true, efectos: estela([-3, -48], 50, -92, -140) });
const AB_ALZA = Pd("Aéreo abajo: sube", "Recoge las piernas y sube la espada todavía más, con la punta abajo; la hoja palpita.", CUMBRE, {
  inc: 10, cara: { ojos: "abiertos" }, m: [10, -54], ang: 88, pD: [[-2, -15], [2, -14]], pL: [[7, -18], [11, -17]], espada: { ojo: 1, late: 0.8 },
});
const AB_EMPUJA = Pd("Aéreo abajo: empuja", "Empuja la espada con todo el cuerpo, las piernas más abiertas.", AB_CLAVA, {
  lean: 12, inc: 16, pD: [[-15, -5], [-13, -2]], pL: [[18, -7], [21, -4]], espada: { ojo: 1, late: 1 },
  efectos: (g, m) => rayas(g, [[[m.punta[0] - 4, m.punta[1] - 12], [m.punta[0] - 4, m.punta[1] - 4]], [[m.punta[0] + 4, m.punta[1] - 12], [m.punta[0] + 4, m.punta[1] - 4]]]),
});
const AB_SACA = Pd("Aéreo abajo: saca", "Levanta la espada, que le cuesta.", CUMBRE, { lean: 6, inc: 6, m: [5, -38], ang: 70 });

// Especiales
const DI_SIGUE = Pd("Diente: recoge", "El muñón vuelve retorciéndose; él sigue el diente con la mirada y la espada cae por delante.", GUARDIA, { lean: 8, inc: 2, cara: { ojos: "abiertos" }, m: [3, -36], ang: 70, munon: { largo: 8, hacia: [24, -44], ondula: 3 } });
const CAU_PREPARA = Pd("Cauterizante: empieza a arder", "Levanta la espada por delante y la hoja empieza a humear.", GUARDIA, {
  lean: 2, inc: -2, cara: { ojos: "abiertos" }, m: [8, -42], ang: -28, espada: { ojo: 1, late: 0.6 },
});
const CAU_CARGA = Pd("Cauterizante: aprieta", "Se hunde con la hoja al rojo muy atrás, apretando los dientes.", CAU_ARMA, {
  C: [-1, -28], lean: -8, inc: -8, m: [-5, -58], ang: -125, pD: [[-9, 0], [-4, 0]], pL: [[9, 0], [14, 0]], espada: ROJO,
  munon: { largo: 9, hacia: [-2, -58], ondula: 0.4 },
});
const CAU_HUMEA = Pd("Cauterizante: humea", "Saca la hoja del suelo, que se va apagando y echa humo.", CAU_SIGUE, {
  lean: 16, inc: 12, m: [7, -30], ang: 62, espada: { rojo: 1, ojo: 0.4, late: 0.3 },
});
const CAU_ENDEREZA = Pd("Cauterizante: se endereza", "Se endereza con la hoja ya apagada.", GUARDIA, { lean: 10, inc: 6, m: [5, -32], ang: 52, espada: { ojo: 0.5, late: 0.2 } });
const SUJ_ACECHA = Pd("Sujétalo: acecha", "Pasa el peso adelante sin moverse del sitio; el muñón tantea el aire.", SUJ_GUARDIA, {
  C: [0, -27], lean: 8, m: [-7, -42], ang: -145, munon: { largo: 11, hacia: [28, -40], ondula: 1.6 },
});
const SUJ_RESOPLA = Pd("Sujétalo: resopla", "Se endereza a medias, fastidiado.", SUJ_VENDIDO, { lean: 10, inc: 8, m: [5, -31], ang: 60 });
const ABRE_ALZA = Pd("Sujétalo: alza", "Sin soltarle, alza a Desgarro por encima del hombro.", ABRE_SUJETA, { m: [-2, -58], ang: -115, brazoDetras: true, lean: 0 });
const ABRE_ENDEREZA = Pd("Sujétalo: se endereza", "Se endereza con la espada baja, el muñón recogido.", GUARDIA, { lean: 12, inc: 6, m: [6, -31], ang: 58, munon: { largo: 2, hacia: [16, -32], ondula: 2 } });

// Agarre, burla y definitiva
const AGA_RECOGE = Pd("Agarre: recoge", "No ha cogido nada: el muñón vuelve retorciéndose.", AGA_ESTIRA, { lean: 8, munon: { largo: 12, hacia: [26, -40], ondula: 3 } });
const BURLA_GIRA = Pd("Burla: gira la hoja", "Gira la hoja para ver el filo por el otro lado.", BURLA_A, { inc: -2, m: [6, -43], ang: -35 });
const BURLA_TIRA_B = Pd("Burla: tira fuerte", "Tira más fuerte, echado atrás; la espada cierra el ojo de dolor.", BURLA_TIRA, { lean: -6, inc: -4, munon: { largo: 9, hacia: [24, -56], ondula: 0 }, espada: { ojo: 0, late: 1 } });
const BURLA_MIRA = Pd("Burla: mira el diente", "Mira el diente que tiene el muñón, sin ninguna emoción.", BURLA_ARRANCA, {
  inc: 4, munon: { largo: 6, hacia: [16, -56], ondula: 0 }, espada: { ojo: 1, late: 0.6 }, efectos: persistente((g, m) => { if (m.munon) pintaDiente(g, m.munon); }),
});
const NUC_EMPUJA = Pd("Abrir el núcleo: hunde", "Hunde la espada hasta la empuñadura, casi de rodillas; la tierra se abre.", NUC_CLAVA, {
  C: [-1, -16], lean: 24, inc: 16, efectos: (g) => { polvo(g, q(2, 0), -1, 4); polvo(g, q(18, 0), 1, 4); },
});
const NUC_ARRANCA = Pd("Abrir el núcleo: arranca", "Tira de la espada hacia arriba echado atrás, con los pies clavados: le cuesta sacarla.", NUC_CLAVA, { C: [-3, -24], lean: -10, inc: 2, m: [12, -36], ang: 80, pD: [[-11, 0], [-6, 0]], efectos: (g) => polvo(g, q(14, 0), 1, 3) });
const NUC_RESOPLA = Pd("Abrir el núcleo: resopla", "Levanta la cabeza, todavía apoyado en la espada.", ROTA_A, { lean: 16, inc: 10, cara: { ojos: "entornados" } });

/* ---------- Aéreos de Ligero y de Fuerte (27-dic-2026) ----------
   Cada uno es su propio golpe, no el de Medio a otra velocidad. Los de Ligero son cortos y apenas comprometen el
   cuerpo; los de Fuerte, enormes, con una preparación que se ve venir */
// Ligero
const NL_ARMA = Pd("Aéreo neutro ligero: recoge", "Recoge el brazo junto al pecho, la hoja inclinada hacia delante y el pomo listo.", CUMBRE, { lean: 2, inc: 4, m: [5, -38], ang: -48 });
const NL_POMO = Pd("Aéreo neutro ligero: pomazo", "Un golpe corto de frente con el pomo y la empuñadura, sin mover la hoja.", CUMBRE, {
  lean: 12, cara: { ojos: "abiertos" }, m: [17, -42], ang: -58, pD: [[-4, -11], [0, -10]], pL: [[6, -14], [10, -13]], espada: { ojo: 1 },
  efectos: (g) => rayas(g, [[q(20, -47), q(26, -47)], [q(20, -40), q(26, -40)]]),
});
const NL_RECOGE = Pd("Aéreo neutro ligero: vuelve", "Baja la espada a su sitio.", CUMBRE, { lean: 6, m: [6, -40], ang: -60 });
const AL_ARMA = Pd("Aéreo adelante ligero: recoge", "Recoge el brazo a la cadera con la punta por delante.", CUMBRE, { lean: 2, inc: 4, m: [-3, -36], ang: 2 });
const AL_PUNTA = Pd("Aéreo adelante ligero: estocada", "Una estocada corta y recta, el brazo estirado y las piernas atrás.", CUMBRE, {
  lean: 12, cara: { ojos: "abiertos" }, m: [15, -38], ang: 0, pD: [[-8, -10], [-5, -8]], pL: [[2, -12], [5, -10]], espada: { ojo: 1 },
  efectos: (g, m) => rayas(g, [[[m.punta[0] - 20, m.punta[1] - 2], [m.punta[0] - 6, m.punta[1] - 2]]]),
});
const AL_RECOGE = Pd("Aéreo adelante ligero: vuelve", "Recoge la punta.", CUMBRE, { lean: 6, m: [6, -38], ang: 8 });
const TL_MIRA = Pd("Aéreo atrás ligero: mira", "Mira de reojo hacia atrás; el muñón se encoge.", CUMBRE, { lean: -4, inc: -8, cara: { ojos: "abiertos" }, munon: { largo: 3, hacia: [8, -42], ondula: 1 } });
const TL_GOLPE = Pd("Aéreo atrás ligero: muñón", "Un golpe corto del muñón hacia atrás; se echa hacia delante y la espada va de contrapeso.", CUMBRE, { lean: 16, inc: 8, m: [12, -36], ang: 5, munon: { largo: 20, hacia: [-32, -48], ondula: 1 }, pD: [[2, -12], [6, -11]], pL: [[8, -14], [12, -13]] });
const TL_RECOGE = Pd("Aéreo atrás ligero: vuelve", "El muñón vuelve retorciéndose.", CUMBRE, { lean: 2, munon: { largo: 6, hacia: [-8, -44], ondula: 3 } });
const UL_ARMA = Pd("Aéreo arriba ligero: recoge", "La hoja sube por delante del pecho.", CUMBRE, { m: [9, -40], ang: -52 });
const UL_PUNTA = Pd("Aéreo arriba ligero: pinchazo", "Un pinchazo recto hacia arriba, rápido, por delante de la cara.", CUMBRE, {
  lean: -2, inc: -12, cara: { ojos: "abiertos" }, m: [15, -52], ang: -80, espada: { ojo: 1 },
  efectos: (g, m) => rayas(g, [[[m.punta[0] - 5, m.punta[1] + 18], [m.punta[0] - 5, m.punta[1] + 6]]]),
});
const UL_RECOGE = Pd("Aéreo arriba ligero: vuelve", "Baja la punta.", CUMBRE, { m: [8, -46], ang: -55 });
const BL_ARMA = Pd("Aéreo abajo ligero: recoge", "Sube las rodillas y aparta la espada por detrás, en alto.", CUMBRE, { m: [-4, -46], ang: -120, brazoDetras: true, pD: [[-2, -17], [2, -16]], pL: [[6, -19], [10, -18]] });
const BL_PISA = Pd("Aéreo abajo ligero: pisotón", "Un pisotón hacia abajo con las dos botas, la espada apartada en alto.", CUMBRE, {
  lean: 0, inc: 12, cara: { ojos: "abiertos" }, m: [-6, -48], ang: -130, brazoDetras: true, pD: [[-3, -1], [1, 0]], pL: [[3, -2], [7, -1]],
  efectos: (g) => rayas(g, [[q(-5, 4), q(-5, 10)], [q(5, 3), q(5, 9)]]),
});
const BL_RECOGE = Pd("Aéreo abajo ligero: vuelve", "Recoge las piernas a medias y baja la espada por delante.", CUMBRE, { m: [10, -42], ang: -40, pD: [[-2, -8], [2, -7]], pL: [[5, -10], [9, -9]] });
// Fuerte
const NF_ARMA = Pd("Aéreo neutro fuerte: se retuerce", "Se retuerce con Desgarro muy atrás, a la altura del pecho, para el gran barrido.", CUMBRE, {
  lean: -6, inc: -4, cara: { ojos: "abiertos" }, m: [-12, -40], ang: 178, brazoDetras: true, pD: [[-6, -12], [-2, -11]], pL: [[4, -14], [8, -13]], capa: [3, -2], espada: { ojo: 1, late: 0.8 },
});
const NF_BARRE = Pd("Aéreo neutro fuerte: barrido", "Un barrido enorme de lado a lado, con el cuerpo abierto en estrella.", CUMBRE, {
  lean: 6, cara: { ojos: "abiertos" }, m: [16, -38], ang: 0, pD: [[-13, -10], [-10, -8]], pL: [[14, -11], [17, -9]], espada: { ojo: 1 },
  efectos: (g, m) => rayas(g, [[[m.punta[0] - 44, m.punta[1] - 3], [m.punta[0] - 8, m.punta[1] - 3]], [[m.punta[0] - 40, m.punta[1] + 2], [m.punta[0] - 12, m.punta[1] + 2]]]),
});
const NF_SIGUE = Pd("Aéreo neutro fuerte: sigue", "La hoja sigue de largo y le arrastra el cuerpo.", CUMBRE, { lean: 14, m: [12, -34], ang: 30, pD: [[-12, -8], [-9, -6]], pL: [[10, -12], [13, -10]] });
const NF_RECOGE = Pd("Aéreo neutro fuerte: recoge", "Recoge la espada, pesada.", CUMBRE, { lean: 8, m: [7, -36], ang: 20 });
const AF_ARMA = Pd("Aéreo adelante fuerte: el verdugo", "Se arquea del todo hacia atrás, la espada colgando por detrás de la espalda.", CUMBRE, {
  lean: -16, inc: -12, cara: { ojos: "abiertos" }, m: [-8, -56], ang: -160, brazoDetras: true, pD: [[-4, -8], [0, -7]], pL: [[6, -10], [10, -9]], capa: [3, -2], espada: { ojo: 1, late: 1 },
});
/* por encima de la cabeza: sin ella, la hoja iría del verdugo al tajo por debajo y por detrás (el camino corto) */
const AF_ALTO = Pd("Aéreo adelante fuerte: por encima", "La hoja pasa por encima de la cabeza con el brazo estirado arriba por la nuca: va por delante de la cabeza pero no le tapa la cara. El cuerpo ya se dobla hacia delante.", CUMBRE, {
  lean: 8, inc: 0, cara: { ojos: "abiertos" }, m: [-2, -73], ang: -45, pD: [[-8, -10], [-5, -7]], pL: [[3, -13], [6, -10]], capa: [2, -1], espada: { ojo: 1, late: 1 },
});
/* bajando: el brazo cruza por delante de la cara */
/* la hoja ya por delante y la mano sobre la coronilla; el brazo va siempre por delante de la cabeza y al bajar tapa la cara un momento */
const AF_CORONA = Pd("Aéreo adelante fuerte: sobre la coronilla", "La hoja apunta ya hacia delante y la mano queda sobre la coronilla, con el brazo por delante de la cabeza.", CUMBRE, {
  lean: 14, inc: 4, cara: { ojos: "abiertos" }, m: [5, -71], ang: -8, pD: [[-9, -11], [-6, -8]], pL: [[0, -14], [3, -11]], espada: { ojo: 1, late: 1 },
});
const AF_BAJA = Pd("Aéreo adelante fuerte: baja", "La hoja cae por delante; el brazo baja cruzando por delante de la cara y el cuerpo se dobla.", CUMBRE, {
  lean: 22, inc: 10, cara: { ojos: "abiertos" }, m: [14, -50], ang: 40, pD: [[-11, -12], [-9, -8]], pL: [[-4, -15], [-1, -11]], espada: { ojo: 1, late: 1 },
});
const AF_TAJO = Pd("Aéreo adelante fuerte: tajo", "Descarga la espada hasta abajo del todo, doblado por la mitad, con las piernas atrás.", CUMBRE, {
  lean: 36, inc: 20, cara: { ojos: "abiertos" }, m: [12, -28], ang: 84, pD: [[-14, -14], [-12, -10]], pL: [[-9, -17], [-6, -13]], espada: { ojo: 1 },
  efectos: estela([-3, -48], 54, -110, 84),
});
const AF_SIGUE = Pd("Aéreo adelante fuerte: sigue", "La hoja le arrastra, todavía doblado.", CUMBRE, { lean: 30, inc: 16, m: [10, -24], ang: 92, pD: [[-14, -12], [-12, -8]], pL: [[-9, -15], [-6, -11]] });
const AF_RECOGE = Pd("Aéreo adelante fuerte: recoge", "Recoge la espada despacio.", CUMBRE, { lean: 12, m: [7, -34], ang: 60 });
const ATF_ARMA = Pd("Aéreo atrás fuerte: gira", "Lleva la espada hacia delante y arriba, girando los hombros para darse la vuelta.", CUMBRE, { lean: 4, inc: -4, cara: { ojos: "abiertos" }, m: [13, -44], ang: -40 });
const ATF_TAJO = Pd("Aéreo atrás fuerte: tajo por detrás", "Se gira en el aire y da un tajo por detrás con Desgarro, el brazo cruzado por la espalda.", CUMBRE, {
  lean: 18, inc: 6, cara: { ojos: "abiertos" }, m: [-10, -36], ang: 176, brazoDetras: true, pD: [[6, -12], [10, -11]], pL: [[12, -14], [16, -13]], espada: { ojo: 1 },
  efectos: (g, m) => rayas(g, [[[m.punta[0] + 8, m.punta[1] - 3], [m.punta[0] + 32, m.punta[1] - 3]], [[m.punta[0] + 10, m.punta[1] + 2], [m.punta[0] + 28, m.punta[1] + 2]]]),
});
const ATF_SIGUE = Pd("Aéreo atrás fuerte: sigue", "La hoja sigue subiendo por detrás.", CUMBRE, { lean: 12, m: [-8, -44], ang: -150, brazoDetras: true });
const ATF_RECOGE = Pd("Aéreo atrás fuerte: recoge", "Vuelve a ponerse de frente, la espada por encima.", CUMBRE, { lean: 4, m: [5, -48], ang: -90 });
const ARF_ARMA = Pd("Aéreo arriba fuerte: ovillo", "Se hace un ovillo con la espada colgando por detrás, abajo.", CUMBRE, {
  lean: 26, inc: 14, m: [-6, -30], ang: 150, brazoDetras: true, pD: [[1, -17], [4, -16]], pL: [[5, -19], [8, -18]], espada: { ojo: 1, late: 0.8 },
});
const ARF_DA = Pd("Aéreo arriba fuerte: se desenrosca", "Se desenrosca hacia arriba con la espada en vertical por encima, las rodillas todavía recogidas.", CUMBRE, {
  lean: -8, inc: -20, cara: { ojos: "abiertos" }, m: [4, -64], ang: -90, brazoDetras: true, pD: [[-2, -16], [2, -15]], pL: [[5, -18], [9, -17]], espada: { ojo: 1 },
  efectos: estela([-3, -48], 52, -160, -92),
});
const ARF_SIGUE = Pd("Aéreo arriba fuerte: sigue", "La hoja sigue por delante y se queda arriba, en diagonal; las piernas bajan.", CUMBRE, { inc: -12, m: [15, -50], ang: -45, pD: [[-2, -6], [1, -5]], pL: [[4, -8], [7, -7]] });
const ARF_RECOGE = Pd("Aéreo arriba fuerte: recoge", "Baja la espada.", CUMBRE, { m: [7, -42], ang: -20 });
const ABF_ARMA = Pd("Aéreo abajo fuerte: alza", "Alza la espada todo lo que puede con la punta hacia abajo, las piernas estiradas.", CUMBRE, {
  inc: 12, cara: { ojos: "abiertos" }, m: [15, -54], ang: 88, pD: [[-3, -3], [0, -2]], pL: [[3, -4], [6, -3]], espada: { ojo: 1, late: 1 },
});
const meteorito: Ef = (g) => rayas(g, [[q(-8, -84), q(-8, -70)], [q(2, -88), q(2, -74)], [q(10, -82), q(10, -70)]]);
const ABF_DA = Pd("Aéreo abajo fuerte: meteorito", "Cae como un meteorito: las rodillas al pecho y Desgarro clavada hacia abajo por delante.", CUMBRE, {
  lean: 16, inc: 16, cara: { ojos: "abiertos" }, m: [10, -30], ang: 90, pD: [[1, -17], [4, -15]], pL: [[6, -19], [9, -17]], espada: { ojo: 1, late: 1 }, efectos: meteorito,
});
const ABF_DA2 = Pd("Aéreo abajo fuerte: aprieta", "Aprieta todavía más, encogido sobre la espada.", ABF_DA, { lean: 19, inc: 19, efectos: meteorito });
const ABF_SACA = Pd("Aéreo abajo fuerte: saca", "Levanta la espada, que le pesa.", CUMBRE, { lean: 6, m: [7, -38], ang: 60 });
/* Dónde cae la primera caja de cada aéreo de Ligero y Fuerte en estas claves (las de verdad salen de sim/aereos.ts) */
const INI_VARIANTES: Record<string, number> = {
  aire_neutro_l: 6, aire_adelante_l: 8, aire_atras_l: 6, aire_arriba_l: 6, aire_abajo_l: 9,
  aire_neutro_f: 11, aire_adelante_f: 14, aire_atras_f: 11, aire_arriba_f: 11, aire_abajo_f: 16,
};
/* Fuerte abajo: la segunda pasada de la hoja va por detrás del cuerpo (en la primera, por delante): una vuelta seguida,
   no un ir y venir */
const FA_PASA_DETRAS = Pd("Fuerte abajo: pasa por detrás", "La hoja sigue la vuelta por detrás de él, a ras de suelo; el cuerpo gira con ella.", AGACHADO, {
  lean: 6, inc: 4, m: [-2, -20], ang: 85, brazoDetras: true, espada: { ojo: 1, largo: 14 }, capa: [3, -2],
});

/* Una pose con el ojo de Desgarro mirando hacia un lado (grados, como el ángulo de la hoja) */
const conMira = (p: PoseD, mira: number, ojo?: number): PoseD => ({ ...p, espada: { ...p.espada, mira, ...(ojo != null ? { ojo } : {}) } });

/* ---------- Los golpes: claves con los tiempos de los datos sin el ritmo lento (datos/ritmo.ts estira los ligeros y medios) */

/* ---------- Golpes a la carrera con Medio y Fuerte ---------- */

/* chispas que saltan de los dientes cuando la hoja raya el suelo (hacia atrás y arriba) */
const chispasD = (g: CanvasRenderingContext2D, p: V, k: number): void => {
  for (let i = 0; i < 6; i++) {
    const a = -2.2 - (((i * 37 + k * 13) % 10) / 10) * 0.9, d = 3 + ((i * 5 + k * 3) % 7);
    g.fillStyle = i % 3 === 0 ? "#ffd27a" : i % 3 === 1 ? "#efe2c2" : "#f08a3c";
    g.fillRect(Math.round(p[0] + Math.cos(a) * d), Math.round(p[1] + Math.sin(a) * d), 1, 1);
  }
};
/* Medio a la carrera, «Arrastre»: corre arrastrando a Desgarro por detrás, los dientes rayando el suelo, y la saca de
   abajo hacia arriba por delante en un tajo que lanza hacia arriba */
const MC_ARRASTRA = DD("Medio a la carrera: arrastra", "Corre encorvado arrastrando a Desgarro por detrás; los dientes rayan el suelo y saltan chispas.", {
  C: [3, -26], lean: 26, inc: 12, cara: { ojos: "abiertos" }, m: [-7, -26], ang: 145, pD: [[-10, 0], [-5, 0]], pL: [[11, -1], [16, 0]], capa: [-5, -1],
  espada: { ojo: 1, late: 0.6 }, efectos: (g, m) => chispasD(g, m.punta, 0),
});
const MC_ARRASTRA_B = Pd("Medio a la carrera: arrastra (otro paso)", "Otra zancada; la hoja sigue rayando el suelo detrás.", MC_ARRASTRA, {
  C: [4, -25], pD: [[8, -2], [13, -1]], pL: [[-8, 0], [-3, 0]], m: [-6, -25], ang: 147, efectos: (g, m) => chispasD(g, m.punta, 1),
});
const MC_SACA = DD("Medio a la carrera: saca", "Clava la pierna de delante, alza la mano y la hoja sale de detrás rozando el suelo bajo él.", {
  C: [4, -25], lean: 16, inc: 8, cara: { ojos: "abiertos" }, m: [4, -40], ang: 75, pD: [[-12, 0], [-7, 0]], pL: [[12, 0], [17, 0]], capa: [-4, -1],
  espada: { ojo: 1, late: 0.8 }, efectos: (g, m) => chispasD(g, m.punta, 2),
});
const MC_BARRE = Pd("Medio a la carrera: barre", "La hoja pasa por delante a ras de suelo, ya subiendo.", MC_SACA, { lean: 8, inc: 2, m: [12, -30], ang: 12, efectos: undefined });
const MC_SUBE = DD("Medio a la carrera: sube", "Se abre hacia atrás y la hoja sube por delante, de abajo arriba.", {
  C: [2, -29], lean: -4, inc: -8, cara: { ojos: "abiertos" }, m: [12, -50], ang: -55, pD: [[-10, 0], [-5, 0]], pL: [[11, 0], [16, 0]], capa: [3, -2], espada: { ojo: 1 },
});
const MC_ALTO = Pd("Medio a la carrera: arriba", "La hoja queda arriba, por delante, con el brazo estirado hacia delante.", MC_SUBE, { lean: -6, inc: -10, m: [16, -60], ang: -72 });
/* Fuerte a la carrera, «Tajo del verdugo»: sin dejar de correr alza a Desgarro por la espalda y por encima de la cabeza
   y la descarga delante hasta que muerde el suelo. Si falla, se queda doblado sacándola */
const FC_ALZA = DD("Fuerte a la carrera: alza", "Sin dejar de correr, echa a Desgarro atrás y arriba por la espalda.", {
  C: [3, -27], lean: 18, inc: 6, cara: { ojos: "abiertos" }, m: [-10, -46], ang: -170, pD: [[-10, 0], [-5, 0]], pL: [[11, -1], [16, 0]], capa: [-5, -1],
  espada: { ojo: 1, late: 0.8 },
});
const FC_ALTO = DD("Fuerte a la carrera: por encima", "Último paso con la hoja por encima de la cabeza; el brazo sube por la nuca, por delante de la cabeza.", {
  C: [3, -29], lean: 4, inc: -6, cara: { ojos: "abiertos" }, m: [-3, -70], ang: -80, pD: [[-12, 0], [-7, 0]], pL: [[12, 0], [17, 0]], capa: [-3, -2],
  espada: { dientes: 3, ojo: 1, late: 1 },
});
const FC_CORONA = Pd("Fuerte a la carrera: sobre la coronilla", "La hoja apunta ya hacia delante, la mano sobre la coronilla; el cuerpo empieza a volcarse.", FC_ALTO, { lean: 12, inc: 4, m: [6, -70], ang: -20 });

const GOLPES: Partial<Record<IdGolpe, Clave[]>> = {
  ligero: [[0, L_ARMA], [3.5, L_ALZA], [6, L_CORTE], [10, L_RECOGE], [15, GUARDIA]],
  medio: [[0, M_ARMA], [9, M_TAJO1], [11, M_VUELTA], [13, M_SUBE], [15, M_TAJO2], [20, M_SIGUE], [25, M_BAJA], [31, GUARDIA]],
  fuerte: [[0, F_ATRAS], [3, PREPARA], [12, CARGA], [16, F_ALTO], [18, F_CAE], [20.5, IMPACTO_D], [24.5, SIGUE], [30, F_ARRASTRA], [37, F_RECOGE], [44, F_ENDEREZA], [52, GUARDIA]],
  ligero_abajo: [[0, LA_ARMA], [6, LA_PUNTA], [10, LA_RECOGE], [15, AGACHADO]],
  medio_abajo: [[0, MA_ARMA], [5.5, MA_ATRAS], [6.8, MA_ATRAS], [8.5, MA_PASA], [10.2, MA_BARRE], [16, MA_SIGUE], [21, MA_RECOGE], [27, AGACHADO]],
  fuerte_abajo: [[0, FA_ARMA], [12, FA_CARGA], [14.5, FA_PASA], [17, FA_DELANTE], [19, FA_PASA_DETRAS], [21, FA_DETRAS], [23, FA_DETRAS], [28, FA_SIGUE], [32, FA_PASA], [36, FA_ENDEREZA], [42, AGACHADO]],
  ligero_arriba: [[0, LU_ARMA], [6, LU_PUNTA], [12, GUARDIA]],
  medio_arriba: [[0, MU_ARMA], [10, MU_DELANTE], [11, MU_ARRIBA], [13, MU_DETRAS], [22, GUARDIA]],
  antiaereo: [[0, AA_ARMA], [11, AA_CARGA], [14, AA_SUBE], [16, AA_ALTO], [26, AA_SIGUE], [34, AA_BAJA], [42, GUARDIA]],
  carrera: [[0, ARRANCA], [6, CA_EMBISTE], [11, CA_CHOCA], [16, CA_FRENA], [23, ASIENTA], [30, GUARDIA]],
  medio_carrera: [[0, ARRANCA], [4, MC_ARRASTRA], [8, MC_ARRASTRA_B], [10.3, MC_SACA], [12.3, MC_BARRE], [14.8, MC_SUBE], [17, MC_ALTO], [24, AA_SIGUE], [31, AA_BAJA], [40, GUARDIA]],
  fuerte_carrera: [[0, ARRANCA], [4, FC_ALZA], [9, FC_ALZA], [12.5, FC_ALTO], [15, FC_CORONA], [17.5, IMPACTO_D], [21.5, SIGUE], [28, F_ARRASTRA], [36, F_RECOGE], [45, F_ENDEREZA], [56, GUARDIA]],
  aire_neutro: [[0, AN_ARMA], [6, AN_BOLA], [16, AN_BOLA], [20, AN_SIGUE], [26, CUMBRE]],
  aire_adelante: [[0, AD_ARMA], [3, AD_ALZA], [7, AD_ENCIMA], [11, AD_TAJO], [15, AD_SIGUE], [20, AD_RECOGE], [27, CUMBRE]],
  aire_atras: [[0, AT_MIRA], [4, AT_CARGA], [8, AT_LATIGO], [13, AT_RECOGE], [20, CUMBRE]],
  aire_arriba: [[0, AU_ARMA], [5, AU_DELANTE], [8, AU_HOJA], [12, AU_DETRAS], [20, CUMBRE]],
  aire_neutro_l: [[0, CUMBRE], [4, NL_ARMA], [6, NL_POMO], [11, NL_RECOGE], [18, CUMBRE]],
  aire_adelante_l: [[0, CUMBRE], [5, AL_ARMA], [8, AL_PUNTA], [12, AL_RECOGE], [20, CUMBRE]],
  aire_atras_l: [[0, CUMBRE], [4, TL_MIRA], [6, TL_GOLPE], [10, TL_RECOGE], [17, CUMBRE]],
  aire_arriba_l: [[0, CUMBRE], [4, UL_ARMA], [6, UL_PUNTA], [10, UL_RECOGE], [17, CUMBRE]],
  aire_abajo_l: [[0, CUMBRE], [6, BL_ARMA], [9, BL_PISA], [14, BL_RECOGE], [22, CUMBRE]],
  aire_neutro_f: [[0, CUMBRE], [6, NF_ARMA], [11, NF_BARRE], [16, NF_SIGUE], [26, NF_RECOGE], [36, CUMBRE]],
  aire_adelante_f: [[0, CUMBRE], [8, AF_ARMA], [8.8, AF_ARMA], [11.8, AF_ALTO], [13, AF_CORONA], [14.2, AF_BAJA], [16, AF_TAJO], [21, AF_SIGUE], [30, AF_RECOGE], [40, CUMBRE]],   // el tajo cae dentro de la caja (14 en estas claves)
  aire_atras_f: [[0, CUMBRE], [6, ATF_ARMA], [11, ATF_TAJO], [16, ATF_SIGUE], [26, ATF_RECOGE], [35, CUMBRE]],
  aire_arriba_f: [[0, CUMBRE], [6, ARF_ARMA], [11, ARF_DA], [16, ARF_SIGUE], [26, ARF_RECOGE], [35, CUMBRE]],
  aire_abajo_f: [[0, CUMBRE], [9, ABF_ARMA], [16, ABF_DA], [22, ABF_DA2], [32, ABF_SACA], [44, CUMBRE]],
  aire_abajo: [[0, AB_ARMA], [6, AB_ALZA], [12, AB_CLAVA], [18, AB_EMPUJA], [25, AB_SACA], [31, CUMBRE]],
  esp_neutral: [[0, DI_ARRANCA], [9, DI_TIRA], [14, DI_LANZA], [20, DI_SIGUE], [29, GUARDIA]],
  esp_lado: [[0, mezclaD(GUARDIA, CAU_PREPARA, 0.5)], [3, CAU_PREPARA], [6.5, CAU_ARMA], [10, CAU_CARGA], [17, CAU_TAJO], [21, CAU_SIGUE], [30, CAU_HUMEA], [39, CAU_ENDEREZA], [47, GUARDIA]],
  esp_arriba: [[0, ZAR_AGACHA], [6, ZAR_ESTIRA], [16, ZAR_TIRA], [24, ZAR_SUBE], [32, CAE]],
  esp_abajo: [[0, mezclaD(GUARDIA, SUJ_GUARDIA, 0.25)], [5, SUJ_GUARDIA], [13, SUJ_ACECHA], [23, SUJ_VENDIDO], [31, SUJ_RESOPLA], [40, GUARDIA]],
  esp_k_abre: [[0, ABRE_SUJETA], [3, ABRE_ALZA], [6, ABRE_TAJO], [14, ABRE_SIGUE], [23, ABRE_ENDEREZA], [32, GUARDIA]],
  esp_k_reaccion: [[0, REAC_ARMA], [4, REAC_TAJO], [14, GUARDIA]],
  // el ojo de Desgarro le mira a él, luego al muñón que tira del diente, al diente arrancado y al diente que cae al suelo
  burla: [[0, conMira(BURLA_A, -125)], [10, conMira(BURLA_GIRA, -135)], [20, conMira(BURLA_TIRA, -40, 1)], [28, conMira(BURLA_TIRA_B, -40)], [36, conMira(BURLA_ARRANCA, -60, 1)], [42, conMira(BURLA_MIRA, -65)], [48, conMira(BURLA_SUELTA, 65, 1)], [62, GUARDIA]],
  definitiva: [[0, NUC_ALZA], [16, NUC_CLAVA], [26, NUC_EMPUJA], [35, NUC_ARRANCA], [40, NUC_FAUCES], [46, NUC_TAJO], [60, NUC_SIGUE], [69, NUC_RESOPLA], [78, GUARDIA]],
  agarre: [[0, AGA_ESTIRA], [8, AGA_ALCANZA], [16, AGA_RECOGE], [26, GUARDIA]],
  lanzar_adelante: [[0, SUJETA], [8, LAN_AD_ARMA], [12, LAN_AD], [22, GUARDIA]],
  lanzar_atras: [[0, SUJETA], [7, LAN_AT_GIRA], [14, LAN_AT], [24, GUARDIA]],
  lanzar_arriba: [[0, SUJETA], [6, LAN_AR_ALZA], [12, LAN_AR], [22, GUARDIA]],
  lanzar_abajo: [[0, SUJETA], [8, LAN_AB_ALZA], [14, LAN_AB_CAE], [18, LAN_AB], [28, AGACHADO]],
  agarre_ligero: [[0, SUJETA], [4, AG_GOLPE], [10, SUJETA]],
  agarre_medio: [[0, SUJETA], [7, AG_GOLPE], [12, LAN_AD], [20, GUARDIA]],
  agarre_fuerte: [[0, SUJETA], [10, LAN_AD_ARMA], [17, LAN_AD], [30, GUARDIA]],
  agarre_especial: [[0, SUJETA], [6, LAN_AR_ALZA], [10, LAN_AR], [20, GUARDIA]],
  levantarse: [[0, SENTADO], [6, RODILLA], [9, MA_BARRE], [20, GUARDIA]],
};




/* Para las herramientas de revisión */
export const GOLPES_DARIAN = GOLPES;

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
  // durante la pausa del impacto todavía no se mueve, pero el juego ya sabe hacia dónde le lanza (lanzar.ang, grados)
  const vx = l.ix || l.vx || (l.lanzar ? Math.cos((l.lanzar.ang * Math.PI) / 180) : 0), lado = Math.sign(vx) || -l.dir;
  if (l.t <= 1) empujes.set(l, lado * l.dir);
  // (Darian pesa y es Duro: hasta los golpes fuertes le aturden pocos fotogramas; por debajo de 6, es un golpe flojo)
  return { atras: (empujes.get(l) ?? -1) > 0, leve: l.aturdido < 6 };
}
const caidas = new WeakMap<Luchador, number>();
const reacciones = new WeakMap<Luchador, "leve" | "fuerte" | "espalda">();
const poseAire = (vy: number): PoseD => (vy < -2.2 ? SUBE : vy < -0.9 ? mezclaD(SUBE, CUMBRE, 0.5) : vy <= 0.9 ? CUMBRE : vy <= 2.2 ? mezclaD(CUMBRE, CAE, 0.5) : CAE);

/* Lo vivo de Desgarro y de él según el juego: los dientes que tiene, el latido de la hoja (uno cada 50 ticks, doble,
   como un corazón), el parpadeo del ojo y el pelo plateado (Injerto del Dominio y Barrera de Demasiado Terco) */
function vivo(p: PoseD, l: Luchador, reloj: number): PoseD {
  const R = l.recursos;
  // (el viento solo en los golpes: las poses de andar, correr y caer ya llevan el suyo)
  const enGolpe = l.estado === "ataque";
  const sube = enGolpe ? Math.max(-3, Math.min(3, -l.vy / 100)) : 0, avanza = enGolpe ? Math.max(-3, Math.min(3, (l.vx * l.dir) / 100)) : 0;
  return vida(p, reloj, R.dientes ?? 0, (R.cura ?? 0) > 0 || (R.barrera ?? 0) > 0, sube, avanza);
}
/* La vida sin partida (entrada, victoria y derrota): la misma, con los dientes que tenga la pose */
const vidaSola = (d: DibujoD, reloj: number): DibujoD => ({ ...d, f: { ...d.f, pose: vida(d.f.pose, reloj, d.f.pose.espada?.dientes ?? 0, false, 0, 0) } });
function vida(p: PoseD, reloj: number, dientes: number, plata: boolean, sube: number, avanza: number): PoseD {
  const fase = reloj % 50, late = fase < 4 ? 1 - fase / 4 : fase < 8 ? 0.5 * (1 - (fase - 4) / 4) : 0;
  const parpadea = reloj % 190 < 6;
  const e = p.espada ?? {};
  const espada: OpcionesDesgarro = {
    ...e,
    dientes: e.dientes === 4 ? 4 : dientes,
    late: Math.max(e.late ?? 0, late),
    ojo: parpadea && !e.rojo ? 0 : e.ojo ?? 0.5,
  };
  // nunca está quieto del todo: el muñón se retuerce sin parar, un bulto de carne sube por el brazo y llega a la mano
  // justo antes de cada latido de la hoja, y la capa y el pelo se mecen y van con retraso según se mueve
  const pulso = fase >= 22 && fase < 48 ? (fase - 22) / 25 : undefined;
  const mece = (a: number, f: number) => Math.round(Math.sin(reloj / f + a) * 0.8 * 2) / 2;
  const capa = p.capa ?? [0, 0], pelo = p.pelo ?? [0, 0];
  return {
    ...p, espada, pulso, plata: p.plata || plata,
    munon: { ...p.munon, ondula: (p.munon.ondula ?? 0) + reloj / 14 },
    capa: [capa[0] - avanza + mece(0, 9), capa[1] + sube * 0.7],
    pelo: [pelo[0] - avanza * 0.6 + mece(1.7, 11), pelo[1] + sube * 0.4],
  };
}

/* La última pose dibujada de cada Darian (para medir la animación en las herramientas de revisión) */
export const ultimaPoseD = new WeakMap<Luchador, PoseD>();
export function dibujoDarian(l: Luchador, golpe: Golpe | null, fase: (ciclo: number) => number, reloj: number): DibujoD | null {
  const d = dibujoBase(l, golpe, fase);
  if (!d) return null;
  // los efectos de golpe de las poses se sustituyen por el de las cajas activas (efectoGolpe)
  const enGolpe = l.estado === "ataque" && !!golpe;
  const { pose, efectos: ef0 } = calor(l, d.f.pose, enGolpe && esDeGolpe(d.f.efectos) ? undefined : d.f.efectos, reloj);
  let final = inercia(l, vivo(pose, l, reloj), reloj, d, golpe);
  const activas = enGolpe ? [...golpe!.cajas, ...sinCaja(l.golpe!, golpe!)].filter((k) => l.golpeT >= k.ini && l.golpeT <= k.fin) : [];
  const tipoG: TipoEfecto = enGolpe ? tipoDe(l.golpe!, golpe!, l.golpeT) : "tajo";
  const traza = enGolpe ? anotarTraza(l, tipoG, final, reloj) : [];
  const eg = activas.length && !DEPURA_RASTRO.apagado ? efectoGolpe(l.golpe!, golpe!, activas, l.golpeT, traza, tipoG) : {};
  const efectos = eg.delante ? juntos(ef0, eg.delante) : ef0;
  if (eg.detras) final = { ...final, fondo: juntos(final.fondo, eg.detras) };
  ultimaPoseD.set(l, final);
  return { ...d, f: { pose: final, efectos } };
}

/* El calor de Desgarro es un estado del luchador, no de la animación: el Golpe Cauterizante lo sube, y en cuanto deja de
   alimentarlo (acabe el golpe, le interrumpan o cambie de estado) se enfría poco a poco desde la punta, en unos 40
   fotogramas, soltando brasas, ondas de calor y, al apagarse, humo un rato más */
interface Calor { reloj: number; c: number; humo: number }
const calores = new WeakMap<Luchador, Calor>();
function calor(l: Luchador, p: PoseD, ef: Ef | undefined, reloj: number): { pose: PoseD; efectos: Ef | undefined } {
  let s = calores.get(l);
  if (!s) { s = { reloj, c: 0, humo: 0 }; calores.set(l, s); }
  const enCau = l.estado === "ataque" && l.golpe === "esp_lado";
  if (s.reloj !== reloj) {
    const antes = s.c;
    s.c = enCau ? Math.max(p.espada?.rojo ?? 0, s.c - 1 / 40) : Math.max(0, s.c - 1 / 40);
    if (antes > 0 && s.c === 0) s.humo = 36;
    else if (s.humo > 0) s.humo--;
    s.reloj = reloj;
  }
  if (s.c <= 0 && !s.humo) return { pose: p, efectos: ef };
  const extra: Ef[] = [];
  if (s.c > 0.25) extra.push(ondasCalor(s.c, reloj));
  if (!enCau) { if (s.c > 0) extra.push(brasasCalor(s.c * 0.6, reloj)); if (s.c < 0.6) extra.push(humoQueSube(reloj)); }
  return { pose: { ...p, espada: { ...p.espada, rojo: Math.max(p.espada?.rojo ?? 0, s.c) } }, efectos: juntos(ef, ...extra) };
}

/* La inercia: Darian no controla del todo lo que lleva encima. Desgarro es un muelle colgado de la mano: al acelerar se
   queda atrás, al frenar se le adelanta y al aterrizar da un latigazo hacia abajo; en los golpes, solo un poco (las cajas
   siguen a la hoja). La capa y el pelo van con retraso en el mundo: al girar se quedan un momento del lado de antes. Y al
   cambiar de estado (empezar o acabar un golpe, agacharse, aterrizar) el primer fotograma sale de la pose de antes. */
interface Inercia { reloj: number; vx: number; vy: number; off: number; v: number; capa: number; pelo: number; clave: string; prev: PoseD | null; libre: boolean }
const inercias = new WeakMap<Luchador, Inercia>();
const SIN_PASO = new Set(["tumbado", "rodar", "tech", "girar", "ko", "reaparicion", "aturdido", "guardia", "guardiaRota", "esquiva", "esquivaAire"]);
function inercia(l: Luchador, p: PoseD, reloj: number, d: DibujoD, golpe: Golpe | null): PoseD {
  let s = inercias.get(l);
  if (!s) { s = { reloj, vx: l.vx, vy: l.vy, off: 0, v: 0, capa: (p.capa?.[0] ?? 0) * l.dir, pelo: (p.pelo?.[0] ?? 0) * l.dir, clave: "", prev: null, libre: true }; inercias.set(l, s); }
  const libre = !d.giro && !d.espejo;
  if (s.reloj !== reloj) {
    const ax = ((l.vx - s.vx) * l.dir) / 100, aterriza = s.vy > 200 && l.vy <= 0;
    s.v += Math.max(-3, Math.min(3, ax * 7));
    if (aterriza) { const a = ((p.bD.ang % 360) + 360) % 360; s.v += (a > 90 && a < 270 ? -1 : 1) * 7; }
    // en el aire la espada pesa: subiendo se queda colgando hacia abajo; cayendo, flota hacia arriba (un péndulo cuyo
    // peso aparente cambia con la velocidad vertical)
    const a0 = ((p.bD.ang % 360) + 360) % 360, haciaAbajo = ((90 - a0 + 540) % 360) - 180, sube = Math.max(-1, Math.min(1, -l.vy / 700));
    const meta = haciaAbajo * 0.3 * sube;
    s.off += s.v; s.v += -0.16 * (s.off - meta) - 0.24 * s.v;
    s.off = Math.max(-30, Math.min(30, s.off));
    s.vx = l.vx; s.vy = l.vy; s.reloj = reloj;
  }
  // en los golpes la inercia no toca la hoja mientras sus cajas están activas (la hoja tiene que estar donde pega): actúa
  // en la preparación y la recuperación, y se apaga en los 4 fotogramas que rodean al golpe
  let escala = 1;
  if (l.estado === "ataque") {
    const cajas = golpe?.cajas ?? [];
    if (cajas.length) {
      const ini = Math.min(...cajas.map((c) => c.ini)), fin = Math.max(...cajas.map((c) => c.fin)), t = l.golpeT;
      escala = Math.min(1, (t < ini - 1 ? ini - 1 - t : t > fin + 1 ? t - fin - 1 : 0) / 8) * 0.4;
    } else escala = 0.6;
  }
  let out: PoseD = { ...p, bD: { ...p.bD, ang: p.bD.ang + s.off * escala } };
  // el cuerpo responde a la espada: si se le adelanta, se echa atrás; si se queda atrás, tira de ella inclinándose
  if (escala === 1) { const dx = Math.round(Math.max(-2, Math.min(2, s.off / 12))); if (dx) out = tronco(out, dx, 0); }
  // la capa y el pelo, con retraso en el mundo (en los giros y volteretas el dibujo va girado: ahí no)
  const capaM = (p.capa?.[0] ?? 0) * l.dir - l.vx / 110, peloM = (p.pelo?.[0] ?? 0) * l.dir - l.vx / 160;
  if (libre && s.libre) {
    s.capa += (capaM - s.capa) * 0.22; s.pelo += (peloM - s.pelo) * 0.35;
    out = { ...out, capa: [Math.max(-9, Math.min(9, Math.round(s.capa * l.dir * 2) / 2)), p.capa?.[1] ?? 0], pelo: [Math.max(-7, Math.min(7, Math.round(s.pelo * l.dir * 2) / 2)), p.pelo?.[1] ?? 0] };
  } else { s.capa = capaM; s.pelo = peloM; }
  s.libre = libre;
  // el paso desde la pose de antes al cambiar de estado
  const clave = `${l.estado}|${l.golpe ?? ""}|${l.golpeN}`;
  const base = out;
  if (clave !== s.clave && s.prev && libre && !SIN_PASO.has(l.estado)) out = { ...mezclaD(s.prev, out, 0.5), efectos: out.efectos, fondo: out.fondo };
  s.clave = clave; s.prev = libre ? base : null;
  return out;
}
function dibujoBase(l: Luchador, golpe: Golpe | null, fase: (ciclo: number) => number): DibujoD | null {
  const vy = l.vy / 100;
  if (l.estado === "ataque" && l.golpe) {
    const t = l.golpeT, id = l.golpe;
    // los aéreos de Ligero y Fuerte usan las claves del de Medio a su propio ritmo
    // el tiempo del dibujo, exacto (los golpes lentos a su ritmo): redondeado, uno de cada tres fotogramas se repetía y
    // la animación daba un tirón a intervalos regulares
    const lento = GOLPES_LENTOS.has(id);
    let claves = GOLPES[id], tt = lento ? t / RITMO_LENTO : t;
    const mm = /^aire_(\w+?)_(l|f)$/.exec(id);
    // los aéreos de Ligero y Fuerte tienen sus propias claves: su primera caja cae donde la pusimos (INI_VARIANTES)
    if (claves && mm) {
      const ini = golpe?.cajas[0]?.ini, iniDis = INI_VARIANTES[id];
      if (ini && iniDis) tt = (tt * iniDis) / (lento ? ini / RITMO_LENTO : ini);
    }
    if (!claves && mm) {
      const base = `aire_${mm[1]}` as IdGolpe;
      claves = GOLPES[base];
      const ini = golpe?.cajas[0]?.ini, iniBase = ({ neutro: 8, adelante: 10, atras: 8, arriba: 8, abajo: 12 } as Record<string, number>)[mm[1]];
      if (ini && iniBase) tt = (tt * iniBase) / ini;
    }
    if (!claves) return F(GUARDIA);
    let pose = enSecuencia(claves, tt);
    // aéreo neutro: la vuelta entera del cuerpo (el giro del sprite), suave, mientras dura la rueda
    if (id === "aire_neutro" && tt >= 6 && tt < 16) return F(pose, pose.efectos, suaveK((tt - 6) / 10) * Math.PI * 2);
    // Golpe Cauterizante: el calor avanza por la hoja tick a tick (humo, rojo desde la empuñadura, brasas donde llega el
    // rojo) y al final se apaga desde la punta, todavía humeando. El ojo late deprisa mientras se calienta
    if (id === "esp_lado") {
      const c = calorCauterizante(tt);
      pose = { ...pose, espada: { ...pose.espada, rojo: c, late: tt < 12 ? ((tt >> 1) & 1 ? 1 : 0.5) : pose.espada?.late } };
      return F(pose, juntos(esDeGolpe(pose.efectos) ? undefined : pose.efectos, c > 0 ? brasasCalor(c, tt) : undefined, tt < 5 || (tt > 18 && tt < 54) ? humoQueSube(tt) : undefined));
    }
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
      // frena corriendo: derrapa, la espada se le adelanta y él se echa atrás para sujetarla; luego se asienta despacio
      if (anterior(l) === "correr" && l.t < 30) {
        if (l.t < 3) return F(mezclaD(correr(0.5), DERRAPE, 0.5));
        if (l.t < 8) return F(DERRAPE);
        if (l.t < 12) return F(mezclaD(DERRAPE, FRENA_CONTRA, [0.4, 0.75, 1, 1][l.t - 8]));
        if (l.t < 18) return F(tronco(FRENA_CONTRA, 0, (l.t >> 1) & 1, true));
        return F(mezclaD(FRENA_CONTRA, ASIENTA, Math.round(((l.t - 17) / 12) * 6) / 6));
      }
      // tras girar, la espada le saca del equilibrio y tarda en recuperarlo
      if (anterior(l) === "girar" && l.t < 22) {
        if (l.t < 7) return F(mezclaD(PIVOTE_BAJO, TAMBALEO, Math.min(1, (l.t + 1) / 4)));
        return F(mezclaD(TAMBALEO, ASIENTA, Math.round(((l.t - 6) / 15) * 6) / 6));
      }
      // tras un golpe que no le tumba, se sigue recomponiendo ya en pie
      if (anterior(l) === "aturdido" && l.t < 16) {
        if (reacciones.get(l) === "leve") return F(mezclaD(LEVE_CABECEA, GUARDIA, Math.min(1, Math.round(((l.t + 1) / 10) * 5) / 5)));
        // el golpe fuerte: de la espada que pesa a recomponerse encorvado y, por fin, a la guardia
        const de = reacciones.get(l) === "espalda" ? ESPALDA_TRASPIE : GOLPEADO_PESA;
        return F(l.t < 6 ? mezclaD(de, GOLPEADO_RECOBRA, Math.round(((l.t + 1) / 6) * 3) / 3) : mezclaD(GOLPEADO_RECOBRA, GUARDIA, Math.round(((l.t - 5) / 10) * 5) / 5));
      }
      // deja de andar: el peso se le va un poco más allá y vuelve
      if (anterior(l) === "caminar" && l.t < 10) return F(tronco(GUARDIA, Math.round(Math.sin((l.t / 10) * Math.PI) * 1.5), Math.round(Math.sin((l.t / 10) * Math.PI))));
      // tras un golpe no vuelve a la guardia de una vez: el peso se le va hacia delante y tarda en asentarse
      if (anterior(l) === "ataque" && l.t < 16) {
        const k = Math.sin((l.t / 16) * Math.PI);
        return F(tronco(mezclaD(GUARDIA, GUARDIA_B, Math.round(k * 4) / 4), Math.round(k * 2), Math.round(k * 1.5)));
      }
      return F(reposo(l.t));
    }
    case "caminar": {
      // hacia atrás (sin dejar de encarar) el ciclo va al revés; hacia delante, el primer paso cuesta
      if (l.vx * l.dir < 0) return F(RETROCEDE(fase(CICLO_ANDAR)));
      const p = andar(fase(CICLO_ANDAR));
      if (l.t < 12 && anterior(l) !== "correr") return F(l.t < 4 ? mezclaD(GUARDIA, ARRANQUE_PASO, (l.t + 1) / 4) : mezclaD(ARRANQUE_PASO, p, (l.t - 3) / 9));
      return F(p);
    }
    case "correr": {
      const p = correr(fase(CICLO_CORRER));
      if (anterior(l) === "girar" && l.t < 10) return F(mezclaD(TAMBALEO, p, (l.t + 1) / 10));
      return F(l.t < 7 ? mezclaD(ARRANCA, p, l.t / 7) : p);
    }
    case "girar": return F(l.t < 3 ? DERRAPE : l.t < 6 ? PIVOTE_BAJO : mezclaD(PIVOTE_BAJO, ARRANCA, 0.5), undefined, 0, l.t >= 5);
    case "agachado": return F(l.t < 3 && ["quieto", "caminar", "correr"].includes(anterior(l)) ? mezclaD(GUARDIA, AGACHADO, 0.5) : AGACHADO);
    case "presalto": return F(IMPULSO);
    case "aterrizaje": return F(l.t < 2 ? ATERRIZA : l.t < 5 ? ATERRIZA_PESO : mezclaD(ATERRIZA_PESO, AGACHADO, 0.5));
    case "aire": {
      if (l.pared !== 0 && l.t < 12) return F(SALTO_PARED);
      if (l.saltosUsados > 0 && l.t < 14) return F(l.t < 7 ? DOBLE : mezclaD(DOBLE, CUMBRE, 0.5));
      if (l.caidaRapida) {
        if (!caidas.has(l)) caidas.set(l, l.reloj);
        return F(l.reloj - caidas.get(l)! < 2 ? SE_DEJA_CAER : CAE_RAPIDA);
      }
      caidas.delete(l);
      // cayendo, la espada se le va: no la controla del todo
      const pa = poseAire(vy);
      return F(vy > 1 ? { ...pa, bD: { ...pa.bD, ang: pa.bD.ang + Math.sin(l.t / 3.5) * 7 } } : pa);
    }
    case "esquivaAire": return F(ESQUIVA_AIRE);
    case "borde": return F(l.t < 3 ? mover(COLGADO_A, 0, 2) : ciclo([[0, COLGADO_A], [14, COLGADO_B]], 28, l.t));
    case "subirBorde": return F(l.t < 8 ? TREPA : l.t < 13 ? RODILLA : INCORPORA);
    case "agarrando": return F(tronco(SUJETA, Math.round(Math.sin(l.t / 7) * 1.2), respiro(l.t, 24), true));   // el agarrado tira y él se balancea
    case "guardia": return F(l.aturdido > 0 ? CUBRE_GOLPE : tronco(CUBRE, 0, (l.t >> 3) & 1, true));
    case "guardiaRota": return F(Math.floor(l.t / 16) % 2 ? ROTA_B : ROTA_A, (g) => estrellitas(g, l.t));
    case "esquiva": return F(AGAZAPA);
    case "rodar": return F(RUEDA, undefined, (Math.sign(l.vx) === l.dir || l.vx === 0 ? 1 : -1) * (Math.min(l.t, 18) / 18) * Math.PI * 2);
    case "aturdido": {
      const { atras, leve } = golpeRecibido(l);
      // en el suelo, el golpe va por tiempos: el impacto, el peso de la espada que le arrastra y la recomposición
      if (!l.volteo) {
        const t = l.t;
        reacciones.set(l, atras ? "espalda" : leve ? "leve" : "fuerte");
        // el impacto dura toda la pausa (t 0); después, en pocos fotogramas, el peso de la espada tira de él
        const tras = (A: PoseD, B: PoseD) => (t < 1 ? A : t < 4 ? mezclaD(A, B, [0.4, 0.7, 0.9][t - 1]) : B);
        if (atras) return F(tras(GOLPEADO_ESPALDA, ESPALDA_TRASPIE));
        if (leve) return F(tras(GOLPEADO_LEVE, LEVE_CABECEA));
        return F(tras(GOLPEADO, GOLPEADO_PESA));
      }
      // despedido: el muñón se agita sin control y la espada va a remolque (la inercia); las vueltas, con un dibujo de paso
      const vol = atras ? DESPEDIDO_ESPALDA : ciclo([[0, DESPEDIDO_A], [10, DESPEDIDO_B]], 20, l.t);
      return F({ ...vol, munon: { ...vol.munon, largo: vol.munon.largo + Math.round(Math.sin(l.t / 3) * 4), ondula: (vol.munon.ondula ?? 0) + l.t / 2 } });
    }
    // de espaldas (un cuarto hacia atrás) o, si le empujaron hacia donde mira, boca abajo (la pose al otro lado, un cuarto hacia delante)
    case "tumbado": return (empujes.get(l) ?? -1) > 0 ? F(mover(TUMBADO_DE_PIE, -4, 0), undefined, Math.PI / 2) : F(TUMBADO_DE_PIE, undefined, -Math.PI / 2);
    case "levantar": return F(l.t < 7 ? SENTADO : l.t < 14 ? RODILLA : INCORPORA);
    case "tech": return F(l.t < 8 ? RUEDA : INCORPORA, undefined, l.t < 8 ? (l.t / 8) * Math.PI * 2 : 0);
    case "rebote": return F(TRASTABILLA);
    case "agarrado": return F(ciclo([[0, AGARRADO_A], [12, AGARRADO_B]], 24, l.t));
    case "paralizado": return F(PARADO);
    case "reaparicion": return F(GUARDIA);
    case "ko": return F(ciclo([[0, DESPEDIDO_A], [10, DESPEDIDO_B]], 20, l.t));
    case "indefenso": return F(ciclo([[0, INDEFENSO_A], [8, INDEFENSO_B]], 16, l.t));
    default: return null;
  }
}
export function dibujoAtrapadoD(t: number): DibujoD { return vidaSola(F(ciclo([[0, ATRAPADO_A], [12, ATRAPADO_B]], 24, t)), t); }
export function dibujoEntradaD(t: number): DibujoD | null {
  const d = entradaD(t);
  return d && vidaSola(d, t + 400);
}
function entradaD(t: number): DibujoD | null {
  if (t < 0) return null;
  // entra arrastrando la espada, que llega antes que él; la levanta con esfuerzo, tambaleándose, y la clava delante
  // entra andando despacio (un píxel cada tres fotogramas), con el paso atado a lo que avanza para que no patine
  if (t < 40) return F(mover({ ...andar(((t / 3) / CICLO_ANDAR) % 1, true), nombre: ENTRA_ARRASTRA.nombre, texto: ENTRA_ARRASTRA.texto }, Math.round((t - 40) / 3), 0));
  if (t < 44) return F(mezclaD(ENTRA_ARRASTRA, ENTRA_ALZA, (t - 39) / 5));
  if (t < 54) return F(tronco(ENTRA_ALZA, Math.round(Math.sin((t - 44) / 2) * 1.2), 0, true));
  if (t < 58) return F(mezclaD(ENTRA_ALZA, ENTRA_PLANTA, (t - 53) / 5));
  if (t < 84) return F(tronco(ENTRA_PLANTA, 0, respiro(t, 34), true));
  if (t < 92) return F(mezclaD(ENTRA_PLANTA, GUARDIA, 0.5));
  return null;
}
export function dibujoVictoriaD(t: number): DibujoD { return vidaSola(victoriaD(t), t); }
function victoriaD(t: number): DibujoD {
  if (t < 8) return F(mezclaD(GUARDIA, VICTORIA, t / 8));
  // él no celebra: se queda quieto respirando. La que mira es Desgarro: la hoja gira despacio a un lado y a otro desde
  // la mano, abriendo y cerrando el ojo, como si inspeccionara el escenario
  const p = tronco(VICTORIA, 0, respiro(t, 50), true);
  const gira = Math.sin(t / 30);
  return F({ ...p, bD: { ...p.bD, ang: p.bD.ang + Math.round(gira * 14) }, espada: { ...p.espada, ojo: (t >> 5) % 3 === 2 ? 0.3 : 1, mira: gira > 0 ? 10 : 170 } });
}
/* Derrota: el cuerpo se rinde, lo demás no. El muñón sigue retorciéndose por el suelo y, cada poco, Desgarro intenta
   levantarse sola: la hoja da un tirón, abre el ojo y vuelve a caer */
export function dibujoDerrotaD(t: number): DibujoD {
  const p = tronco(DERROTA, 0, respiro(t, 70), true), ph = t % 90, tiron = ph < 12 ? Math.sin((ph / 12) * Math.PI) : 0;
  return vidaSola(F({
    ...p, munon: { largo: 18, hacia: [24, -2], ondula: t / 6 },
    bD: { ...p.bD, ang: p.bD.ang - Math.round(tiron * 10) }, espada: { ...p.espada, ojo: tiron > 0 ? 1 : 0.3, late: tiron },
  }), t);
}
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
  "Reposo y desplazamiento": [GUARDIA, GUARDIA_B, MIRA_DESGARRO, MUNON_TIEMBLA, SOMBRA, andar(0), andar(0.25), andar(0.5), andar(0.75), correr(0), correr(0.25), correr(0.5), correr(0.75), ARRANCA, DERRAPE, PIVOTE, PIVOTE_BAJO, ASIENTA, ARRANQUE_PASO, RETROCEDE(0.25), TAMBALEO, FRENA_CONTRA],
  "Aire": [AGACHADO, IMPULSO, SUBE, CUMBRE, CAE, SE_DEJA_CAER, CAE_RAPIDA, ATERRIZA, ATERRIZA_PESO, DOBLE, ESQUIVA_AIRE, INDEFENSO_A, INDEFENSO_B, SALTO_PARED],
  "Bordes": [COLGADO_A, COLGADO_B, TREPA, RODILLA, INCORPORA],
  "Defensa y reacciones": [CUBRE, CUBRE_GOLPE, ROTA_A, ROTA_B, AGAZAPA, RUEDA, GOLPEADO, GOLPEADO_PESA, GOLPEADO_RECOBRA, GOLPEADO_LEVE, LEVE_CABECEA, GOLPEADO_ESPALDA, ESPALDA_TRASPIE, DESPEDIDO_A, DESPEDIDO_B, DESPEDIDO_ESPALDA, TUMBADO_DE_PIE, SENTADO, TRASTABILLA, AGARRADO_A, AGARRADO_B, ATRAPADO_A, ATRAPADO_B, PARADO],
  "Golpes de suelo": [L_ARMA, L_ALZA, L_CORTE, L_RECOGE, M_ARMA, M_TAJO1, M_VUELTA, M_SUBE, M_TAJO2, M_SIGUE, M_BAJA, F_ATRAS, PREPARA, CARGA, F_ALTO, F_CAE, IMPACTO, SIGUE, F_ARRASTRA, F_RECOGE, F_ENDEREZA, LA_ARMA, LA_PUNTA, LA_RECOGE, MA_ARMA, MA_ATRAS, MA_PASA, MA_BARRE, MA_SIGUE, MA_RECOGE, FA_ARMA, FA_CARGA, FA_PASA, FA_DELANTE, FA_DETRAS, FA_SIGUE, FA_ENDEREZA, LU_ARMA, LU_PUNTA, MU_ARMA, MU_DELANTE, MU_ARRIBA, MU_DETRAS, AA_ARMA, AA_CARGA, AA_SUBE, AA_ALTO, AA_SIGUE, AA_BAJA, CA_EMBISTE, CA_CHOCA],
  "Aéreos": [AN_ARMA, AN_BOLA, AN_SIGUE, AD_ARMA, AD_ALZA, AD_ENCIMA, AD_TAJO, AD_SIGUE, AD_RECOGE, AT_MIRA, AT_CARGA, AT_LATIGO, AT_RECOGE, AU_ARMA, AU_DELANTE, AU_HOJA, AU_DETRAS, AB_ARMA, AB_ALZA, AB_CLAVA, AB_EMPUJA, AB_SACA],
  "Aéreos de Ligero": [NL_ARMA, NL_POMO, AL_ARMA, AL_PUNTA, TL_MIRA, TL_GOLPE, UL_ARMA, UL_PUNTA, BL_ARMA, BL_PISA, BL_RECOGE],
  "Aéreos de Fuerte": [NF_ARMA, NF_BARRE, NF_SIGUE, AF_ARMA, AF_TAJO, AF_SIGUE, ATF_ARMA, ATF_TAJO, ATF_SIGUE, ARF_ARMA, ARF_DA, ARF_SIGUE, ABF_ARMA, ABF_DA, ABF_SACA, FA_PASA_DETRAS],
  "Especiales": [DI_ARRANCA, DI_TIRA, DI_LANZA, DI_SIGUE, CAU_PREPARA, CAU_ARMA, CAU_CARGA, CAU_TAJO, CAU_SIGUE, CAU_HUMEA, CAU_ENDEREZA, ZAR_AGACHA, ZAR_ESTIRA, ZAR_TIRA, ZAR_SUBE, SUJ_GUARDIA, SUJ_ACECHA, SUJ_VENDIDO, SUJ_RESOPLA, ABRE_SUJETA, ABRE_ALZA, ABRE_TAJO, ABRE_SIGUE, ABRE_ENDEREZA, REAC_ARMA, REAC_TAJO],
  "Agarres": [AGA_ESTIRA, AGA_ALCANZA, AGA_RECOGE, SUJETA, AG_GOLPE, LAN_AD_ARMA, LAN_AD, LAN_AT_GIRA, LAN_AT, LAN_AR_ALZA, LAN_AR, LAN_AB_ALZA, LAN_AB_CAE, LAN_AB],
  "Burla, definitiva y partida": [BURLA_A, BURLA_GIRA, BURLA_TIRA, BURLA_TIRA_B, BURLA_ARRANCA, BURLA_MIRA, BURLA_SUELTA, NUC_ALZA, NUC_CLAVA, NUC_EMPUJA, NUC_ARRANCA, NUC_FAUCES, NUC_TAJO, NUC_SIGUE, NUC_RESOPLA, ENTRA_ARRASTRA, ENTRA_ALZA, ENTRA_PLANTA, VICTORIA, DERROTA],
};
