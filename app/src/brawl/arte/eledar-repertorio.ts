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
/* La cara de cada pose (28-dic-2026, el usuario: «tiene la cara muy de póker en todas las animaciones»). La guardia
   sigue seria (su decisión del 25-dic); al prepararse y en los trucos, media sonrisa pícara y la ceja alzada; al golpear
   con esfuerzo, el ceño fruncido o la boca abierta; al lucirse, la sonrisa ancha o un guiño; al recibir, sorpresa y dolor. */
type Cara = PoseE["cara"];
const PIC: Cara = { boca: "picara" }, CHULO: Cara = { boca: "picara", ceja: "alzada" }, TENSO: Cara = { boca: "picara", ceja: "fruncida" };
const LUCE: Cara = { boca: "sonrisa" }, GUINO: Cara = { boca: "sonrisa", ojo: "guino" }, ESFUERZO: Cara = { boca: "abierta", ceja: "fruncida" };
const AY: Cara = { boca: "o", ceja: "fruncida", ojo: "cerrado" }, SORPRESA: Cara = { boca: "o", ceja: "alzada" };
const CARAS: Record<string, Cara> = {
  "Guardia: cambia el peso": PIC, "Baraja: corta": CHULO, "Baraja: deja caer": PIC, "Baraja: el puente": LUCE, "Baraja: cuadra el mazo": PIC,
  "Mira la carta de arriba": CHULO, "Mira la carta: la lee": CHULO, "Mira la carta: satisfecho": { boca: "picara", ojo: "guino" },
  "Andar": PIC, "Correr": PIC, "Arranca": TENSO, "Derrape": SORPRESA, "Pivote": PIC, "Asienta": PIC,
  "Agachado": PIC, "Impulso": TENSO, "Sube": PIC, "Cumbre": CHULO, "Cae": SORPRESA, "Caída rápida": TENSO, "Aterriza": PIC,
  "Pirueta": LUCE, "Pirueta B": LUCE, "Esquiva en el aire": SORPRESA, "Indefenso": { boca: "abierta", ojo: "cerrado" }, "Indefenso B": { boca: "abierta", ojo: "cerrado" },
  "Salto en la pared": CHULO, "Colgado": TENSO, "Colgado B": TENSO, "Trepa": ESFUERZO, "Rodilla": TENSO, "Se incorpora": PIC,
  "Se cubre": TENSO, "Encaja": AY, "Esquiva": PIC, "Rueda": TENSO,
  "Golpeado leve": AY, "Sentado": SORPRESA, "Agarrado": TENSO, "Agarrado: tira": ESFUERZO, "Atrapado": TENSO, "Atrapado: tirón": ESFUERZO,
  "Corte: arma": CHULO, "Corte": TENSO, "Corte: recoge": LUCE, "Abanico: arma": PIC, "Abanico": TENSO, "Abanico: cierra": GUINO,
  "Golpe certero: saca": CHULO, "Golpe certero: carga": TENSO, "Golpe certero": ESFUERZO, "Golpe certero: sigue": PIC, "Golpe certero: remate": LUCE,
  "Carta baja: arma": PIC, "Carta baja": TENSO, "Barrido: arma": PIC, "Barrido": ESFUERZO, "Abanico del suelo: arma": CHULO, "Abanico del suelo": LUCE,
  "Carta arriba": PIC, "Arco: arma": PIC, "Arco de cartas": LUCE, "Espiral: arma": TENSO, "Espiral de cartas": LUCE, "Espiral: baja": { boca: "picara", ojo: "guino" },
  "Deslizamiento": CHULO, "Remolino: arma": PIC, "Remolino": LUCE, "Remolino B": LUCE, "Tajo aéreo: arma": CHULO, "Tajo aéreo": TENSO,
  "Coz: mira atrás": CHULO, "Coz": ESFUERZO, "Abanico arriba: arma": PIC, "Abanico arriba": LUCE, "Lluvia: arma": CHULO, "Lluvia de cartas": LUCE,
  "Carta roja: arma": CHULO, "Carta roja": PIC, "Carta roja: la mira caer": CHULO, "Fuego fatuo: llama": CHULO, "Fuego fatuo": GUINO,
  "Rayo de escarcha: arma": TENSO, "Rayo de escarcha": TENSO, "Crear fogata: arma": CHULO, "Crear fogata": PIC,
  "Paso brumoso: se envuelve": { boca: "picara", ojo: "guino" }, "Paso brumoso: reaparece": LUCE,
  "Mulligan": PIC, "Mulligan B": PIC, "Mulligan: la mano nueva": LUCE,
  "Agarre: prepara": PIC, "Agarre: alcanza": PIC, "Agarre: falla": SORPRESA, "Sujeta": CHULO, "Agarrado: corte": TENSO,
  "Lanzar adelante": { boca: "picara", ojo: "guino" }, "Lanzar atrás: gira": LUCE, "Lanzar atrás": PIC, "Lanzar arriba: se agacha": TENSO,
  "Lanzar arriba": LUCE, "Lanzar abajo: alza": CHULO, "Lanzar abajo": ESFUERZO, "Toque vampírico: lee": CHULO, "Toque vampírico": { boca: "picara", ojo: "cerrado" },
  "Afortunado": PIC, "Afortunado B": PIC, "Afortunado: la mira": CHULO, "Afortunado: al fondo": PIC,
  "La Estrella: saca el arcano": CHULO, "La Estrella: la llama": { boca: "picara", ojo: "cerrado" },
  "Entrada: reparte": PIC, "Entrada: reverencia": { boca: "picara", ojo: "cerrado" }, "Derrota": SORPRESA,
};
/* Una pose nueva a partir de otra (la base), con los cambios que se den; la cara sale de CARAS si está ahí */
const P = (nombre: string, texto: string, base: PoseE, c: Partial<PoseE>): PoseE => ({ ...base, efectos: undefined, fondo: undefined, ...c, nombre, texto, cara: CARAS[nombre] ?? c.cara ?? base.cara });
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
/* Claves de un golpe: [fotograma, pose]. «impacto» es el índice de la clave del golpe (la que pega o suelta).
   - Hasta el impacto, cada pose se sostiene tensándose un poco hacia la siguiente (no se congela) y salta a ella con uno
     o dos intermedios cerca del destino: el golpe sigue siendo seco.
   - Desde el impacto, la pose del golpe aguanta unos fotogramas y luego el cuerpo sigue con inercia y se va frenando
     hasta la clave siguiente (sin sostener y volver a la guardia de golpe; evaluación del 28-dic-2026).
   «ultima» sustituye a la última clave (en el aire, la pose libre del salto según cómo cae). */
type Clave = [number, PoseE];
const conEfectos = (p: PoseE, de: PoseE): PoseE => ({ ...p, efectos: de.efectos, nombre: de.nombre });
function enSecuencia(claves: Clave[], t: number, impacto = claves.length - 2, ultima?: PoseE): PoseE {
  const cl: Clave[] = ultima ? [...claves.slice(0, -1), [claves[claves.length - 1][0], ultima]] : claves;
  let i = 0;
  for (let k = 0; k < cl.length; k++) if (t >= cl[k][0]) i = k;
  const [a, A] = cl[i];
  if (i + 1 < cl.length) {
    const [b, B] = cl[i + 1], hueco = b - a;
    if (i + 1 <= impacto) {
      if (hueco >= 6 && t >= b - 2 && t < b - 1) return mezclaE(A, B, 0.35);
      if (hueco >= 3 && t >= b - 1) return mezclaE(A, B, 0.7);
      if (hueco >= 8) return conEfectos(mezclaE(A, B, (0.12 * (t - a)) / (hueco - 2)), A);
      return A;
    }
    const aguanta = i === impacto ? Math.min(3, hueco >> 2) : 0;
    const u = Math.max(0, (t - a - aguanta) / (hueco - aguanta));
    if (u <= 0) return A;
    const k = 1 - (1 - u) * (1 - u);
    return k < 0.35 ? conEfectos(mezclaE(A, B, k), A) : mezclaE(A, B, k);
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
/* Barajar de verdad (evaluación del 28-dic-2026: «que manipule las cartas, no que cambie de pose»): junta las manos, corta
   el mazo, deja caer las cartas de los pulgares alternando las dos mitades, hace el puente en cascada y lo cuadra con dos
   golpecitos. El torso se inclina hacia la baraja y la cabeza la mira. 50 fotogramas. */
const manoD = (p: PoseE): V => q(p.bD.m[0], p.bD.m[1]), manoL = (p: PoseE): V => q(p.bL.m[0], p.bL.m[1]);
/* Una carta vista de canto, como se ven al barajar: una raya fina con el borde blanco (inclinada si «sube») */
function canto(g: CanvasRenderingContext2D, x: number, y: number, sube = 0): void {
  x = Math.round(x); y = Math.round(y);
  g.fillStyle = "#1c1238"; g.fillRect(x - 2, y - 1, 5, 3);
  g.fillStyle = "#eef0ff"; g.fillRect(x - 1, y, 3, 1);
  g.fillStyle = "#2c30b2"; g.fillRect(x - 1 + sube, y - 1 + (sube ? 0 : 2), 3, 0);
}
const BARAJA_JUNTA = P("Baraja: junta las manos", "Junta las dos manos delante del pecho con el mazo y lo mira.", GUARDIA, {
  N: [3, -47.5], cab: [4, -55.5], inc: 12,
  bD: br([-4, -46], [-2, -39], [3, -41], "mazo", -90), bL: br([6, -46], [8, -40], [5, -41], "mazo", -90), bLDelante: false,
});
const BARAJA_CORTA = P("Baraja: corta", "Separa el mazo en dos mitades, una en cada mano, con los codos abiertos.", BARAJA_JUNTA, {
  inc: 14, bD: br([-4, -46], [-4, -38], [0, -40], "mazo", -60), bL: br([6, -46], [11, -40], [9, -41], "mazo", -120),
});
const BARAJA_RIFLE = P("Baraja: deja caer", "Junta las dos mitades por las puntas y deja caer las cartas de los pulgares, alternando, una encima de otra.", BARAJA_JUNTA, {
  inc: 16, N: [3, -47], cab: [4, -55], bD: br([-4, -46], [-3, -39], [2, -41], "mazo", -60), bL: br([6, -46], [9, -40], [6, -41], "mazo", -120),
});
const BARAJA_PUENTE = P("Baraja: el puente", "Arquea el mazo entre las dos manos y lo deja caer en cascada.", BARAJA_JUNTA, {
  inc: 12, bD: br([-4, -46], [-4, -39], [0, -40], "mazo", -60), bL: br([6, -46], [11, -39], [9, -40], "mazo", -120),
});
const BARAJA_ASIENTA = P("Baraja: cuadra el mazo", "Cuadra el mazo de canto con dos golpecitos y lo recoge contra el pecho.", BARAJA_JUNTA, {
  inc: 8, bD: br([-4, -46], [-2, -38], [3, -38], "mazo", -90), bL: br([6, -46], [8, -39], [5, -38], "mazo", -90),
});
function barajar(u: number): { pose: PoseE; efectos?: Ef } {
  if (u < 6) return { pose: mezclaE(GUARDIA_B, BARAJA_JUNTA, (u + 1) / 6) };
  if (u < 12) return { pose: mezclaE(BARAJA_JUNTA, BARAJA_CORTA, (u - 5) / 6) };
  if (u < 28) {
    // las cartas caen de los pulgares, alternando las mitades, y se apilan entre las manos
    const k = u - 12, pose = mezclaE(BARAJA_CORTA, BARAJA_RIFLE, Math.min(1, k / 4));
    return { pose: { ...pose, nombre: BARAJA_RIFLE.nombre }, efectos: (g) => {
      // entre los pulgares se va formando la pila: una carta nueva cada dos fotogramas, de un lado y del otro
      const a = manoD(pose), b = manoL(pose), cx = (a[0] + b[0]) / 2, cy = Math.max(a[1], b[1]) + 1;
      const n = Math.min(7, (k >> 1) + 1);
      for (let i = 0; i < n; i++) canto(g, cx + (i % 2 ? 1 : -1) * (i === n - 1 && k & 1 ? 2 : 0), cy - i);
    } };
  }
  if (u < 38) {
    // el puente: las cartas pasan en cascada de una mano a la otra
    const k = u - 28, pose = mezclaE(BARAJA_RIFLE, BARAJA_PUENTE, Math.min(1, k / 3));
    return { pose: { ...pose, nombre: BARAJA_PUENTE.nombre }, efectos: (g) => {
      // el puente: un arco bajo de cartas de canto entre las manos, que se va cerrando de un lado al otro
      const a = manoD(pose), b = manoL(pose);
      for (let i = 0; i < 6; i++) {
        const v = i / 5, cierra = Math.min(1, k / 9);
        if (v > 1 - cierra * 0.85 + 0.15) continue;
        canto(g, a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v - Math.sin(v * Math.PI) * 3, 1);
      }
    } };
  }
  if (u < 44) { const tap = u === 40 || u === 42 ? 1 : 0; return { pose: tronco(mezclaE(BARAJA_PUENTE, BARAJA_ASIENTA, Math.min(1, (u - 37) / 3)), 0, tap) }; }
  return { pose: mezclaE(BARAJA_ASIENTA, GUARDIA, (u - 43) / 7) };
}
/* Mirar la carta de arriba (40 fotogramas): levanta la esquina, la lee con una pausa y un leve asentir, la deja con un
   golpecito y levanta la barbilla, satisfecho, con un guiño. */
const MIRA_LEE = P("Mira la carta: la lee", "Inclina la cabeza sobre la carta levantada y la lee con calma.", MIRA_CARTA, { inc: 14, cab: [4, -55], bD: br([-4, -46], [0, -41], [5, -45], "carta", -10) });
const MIRA_SATISFECHO = P("Mira la carta: satisfecho", "La deja en el mazo con un golpecito y levanta la barbilla, satisfecho, con un guiño.", GUARDIA, { inc: -6, cara: { boca: "seria", ojo: "guino" } });
function mirar(u: number): PoseE {
  if (u < 6) return mezclaE(GUARDIA, MIRA_CARTA, (u + 1) / 6);
  if (u < 10) return mezclaE(MIRA_CARTA, MIRA_LEE, (u - 5) / 4);
  if (u < 24) return tronco(MIRA_LEE, 0, u >= 16 && u < 19 ? 1 : 0);   // la lee; asiente una vez
  if (u < 28) return mezclaE(MIRA_LEE, MIRA_SATISFECHO, (u - 23) / 4);
  if (u < 34) return MIRA_SATISFECHO;
  return mezclaE(MIRA_SATISFECHO, GUARDIA_B, (u - 33) / 7);
}
/* Juega con una carta en la mano suelta: la sube a la cintura y la hace girar con la muñeca (de plano, de canto, de
   plano); la cabeza la sigue un poco. Sale a ratos irregulares dentro de la guardia (evaluación: «que tenga las manos
   ocupadas porque es su manera natural de estar», sin periodicidad mecánica) */
const JUEGA_CARTA = P("Guardia: juega con una carta", "Sube una carta a la cintura y la hace girar entre los dedos con la muñeca, sin dejar de mirar al frente.", GUARDIA, {
  inc: 6, bD: br([-4, -46], [-5, -39], [0, -36], "carta", -60), cara: { boca: "picara" },
});
function juegaCarta(u: number, largo: number): PoseE {
  if (u < 5) return mezclaE(GUARDIA, JUEGA_CARTA, (u + 1) / 5);
  if (u >= largo - 5) return mezclaE(JUEGA_CARTA, GUARDIA, (u - largo + 6) / 5);
  const ang = [-60, -20, 20, -20, -60, -100][Math.floor((u - 5) / 3) % 6];   // la muñeca la hace girar
  return { ...JUEGA_CARTA, inc: 6 + (ang > -40 ? 2 : 0), bD: { ...JUEGA_CARTA.bD, ang } };
}
/* El bucle del reposo (360 fotogramas): cambia el peso, baraja, mira la carta de arriba; respira en escalones de un píxel */
const BUCLE_REPOSO: [number, PoseE][] = [[0, GUARDIA], [80, GUARDIA_B], [150, BARAJA], [200, GUARDIA], [260, MIRA_CARTA], [300, GUARDIA_B], [340, GUARDIA]];
function reposo(t: number): PoseE {
  const x = t % 360;
  let i = 0;
  for (let k = 0; k < BUCLE_REPOSO.length; k++) if (x >= BUCLE_REPOSO[k][0]) i = k;
  const A = BUCLE_REPOSO[i][1], [b, B] = BUCLE_REPOSO[(i + 1) % BUCLE_REPOSO.length];
  const fin = i + 1 < BUCLE_REPOSO.length ? b : 360;
  let p: PoseE, ef: Ef | undefined;
  if (A === BARAJA) { const r = barajar(x - 150); p = r.pose; ef = r.efectos; }
  else if (A === MIRA_CARTA) p = mirar(x - 260);
  else if (x >= 22 && x < 58) p = juegaCarta(x - 22, 36);          // dos ratos de juego con la carta, de largos distintos
  else if (x >= 214 && x < 238) p = juegaCarta(x - 214, 24);
  else p = fin - x <= 1 ? mezclaE(A, B, 0.75) : fin - x <= 3 ? mezclaE(A, B, 0.4) : A;
  // el abrigo responde al peso: al pasar la cadera a un lado, los faldones se quedan un poco atrás
  const vuelo: V = [Math.round(-(p.C[0] - GUARDIA.C[0]) * 2 + Math.sin((t / 90) * Math.PI * 2)), 0];
  return { ...tronco(p, 0, respiro(t, 110)), vuelo, efectos: ef ?? p.efectos };
}

/* ---------- Desplazamiento ---------- */

/* Andar: paso tranquilo y elegante, casi de perfil, con el mazo pegado al pecho y la mano suelta meciéndose. f: fase 0-1 */
/* El ciclo sale de la zancada: el pie apoyado retrocede justo lo que avanza el cuerpo y no patina (como Laia). Antes
   era 34 y 26, y al correr las piernas iban casi tres veces más deprisa que el cuerpo (el usuario lo vio, 26-dic-2026). */
/* Andar (29-dic-2026, el usuario: «camina muy rápido para lo poco que se mueve»): con la cadera alta la pierna solo daba
   zancadas de 22 px y, a su velocidad, casi 5 pasos por segundo. Ahora anda con las rodillas algo dobladas y la cadera más
   baja, deslizándose: zancada de 26 px, unos 3,7 pasos por segundo, como Laia. */
const ZANCADA_ANDAR = 26, APOYO_ANDAR = 0.5, ZANCADA_CORRER = 30, APOYO_CORRER = 0.4;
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
  const C: V = [1, -25.5 + baja * 0.8];
  const mece = Math.sin(f * Math.PI * 2);
  return P("Andar", "Paso tranquilo y elegante, el mazo pegado al pecho y la mano suelta meciéndose.", PERFIL, {
    // los hombros giran a contrapeso de la cadera y la cabeza va un poco por delante; el mazo bota con el paso
    C, W: [C[0] + 0.5, C[1] - 10.5], N: [C[0] + 1.5 + mece * 0.6, C[1] - 20.5], cab: [C[0] + 3 + mece * 0.4, C[1] - 29], inc: 4, vista: 0.45 + mece * 0.1,
    bD: br([C[0] - 1 + mece * 0.6, C[1] - 19], [C[0] - 1 + mece * 4, C[1] - 11], [C[0] + mece * 7, C[1] - 4], "puno"),
    bL: br([C[0] + 3 + mece * 0.6, C[1] - 19], [C[0] + 6, C[1] - 12 + baja * 0.6], [C[0] + 4, C[1] - 12 + baja], "mazo", -80), bLDelante: true,
    pL: pz([C[0] + 2, C[1]], [tL[0] + 2, tL[1]], [pL[0] + 2, pL[1]]), pD: pz([C[0] - 2, C[1]], tD, pD),
    vuelo: [-1.5 - mece * 1.5, -baja * 0.8],   // los faldones se mecen con el paso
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
    // el mazo también bracea con la zancada, en contra de la mano suelta
    bL: br([C[0] + 7, C[1] - 18], [C[0] + 10 + mece * 3, C[1] - 11], [C[0] + 8 + mece * 4, C[1] - 11 - Math.abs(mece) * 1.5], "mazo", -60), bLDelante: true,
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
/* Aterrizar después de un aéreo conserva la dirección del golpe (evaluación del 28-dic-2026: «que el aterrizaje no
   ignore cómo llegó al suelo»): adelante sigue proyectándose, atrás corrige el equilibrio, arriba se recupera en vertical
   y abajo cae pesado, con la mano en el suelo */
const ATERRIZA_ADELANTE = P("Aterriza adelante", "Llega todavía volcado hacia delante: la pierna de delante recibe el peso y el abrigo sigue de largo.", AGACHADO, {
  C: [2, -17], W: [4, -26], N: [7, -35], cab: [10, -43], inc: 16,
  bD: br([5, -34], [11, -31], [16, -30], "abierta"), pL: pz([4, -17], [12, -1], [17, 0]), pD: pz([0, -17], [-7, 0], [-3, 0]), vuelo: [-7, -3],
});
const ATERRIZA_ATRAS = P("Aterriza atrás", "Llega echado atrás y corrige el equilibrio: da un paso atrás y adelanta el brazo.", AGACHADO, {
  C: [-2, -18], W: [-3, -27], N: [-4, -37], cab: [-3, -45], inc: -10,
  bD: br([-6, -36], [1, -38], [8, -36], "abierta"), pL: pz([0, -18], [6, -1], [10, 0]), pD: pz([-3, -18], [-11, -1], [-7, 0]), vuelo: [5, -2],
});
const ATERRIZA_ARRIBA = P("Aterriza desde arriba", "Llega casi recto, con las rodillas apenas dobladas, y baja los brazos que traía en alto.", AGACHADO, {
  C: [0, -22], W: [0, -32], N: [1, -41], cab: [2, -49], inc: 2,
  bD: br([-4, -40], [-7, -46], [-6, -52], "abierta"), pL: pz([2, -22], [6, -1], [10, 0]), pD: pz([-2, -22], [-5, -1], [-1, 0]), vuelo: [0, -4],
});
const ATERRIZA_ABAJO = P("Aterriza pesado", "Cae a plomo tras la lluvia de cartas: se hunde hasta apoyar la mano en el suelo.", AGACHADO, {
  C: [0, -12], W: [2, -21], N: [4, -30], cab: [6, -37], inc: 20,
  bD: br([2, -29], [6, -16], [9, -2], "abierta"), pL: pz([3, -12], [10, -1], [15, 0]), pD: pz([-2, -12], [-9, -1], [-5, 0]), vuelo: [0, 2],
  efectos: (g) => polvo(g, q(8, 0), 1, 4),
});
const ATERRIZAJES: Record<string, PoseE> = { adelante: ATERRIZA_ADELANTE, atras: ATERRIZA_ATRAS, arriba: ATERRIZA_ARRIBA, abajo: ATERRIZA_ABAJO };
/* Indefenso: ha perdido el control, no posa. Los brazos se le van arriba con la caída, la cabeza colgando, las piernas
   desparejas y los ojos cerrados; gira despacio de un lado al otro */
const INDEFENSO_A = P("Indefenso", "Cae sin control: los brazos se le van arriba, la cabeza le cuelga y las piernas van desparejas.", CAE, {
  inc: 18, cara: { boca: "o", ojo: "cerrado" },
  bD: br([-4, -46], [-9, -52], [-10, -58], "abierta"), bL: br([6, -46], [11, -51], [9, -56], "abierta"), bLDelante: true,
  pL: pz([2, -28], [7, -17], [4, -9]), pD: pz([-2, -28], [-3, -14], [1, -3]), vuelo: [2, -6],
});
const INDEFENSO_B = P("Indefenso B", "Gira despacio: ahora la cabeza hacia atrás y la otra pierna recogida.", INDEFENSO_A, {
  inc: -8, pL: pz([2, -28], [4, -14], [6, -3]), pD: pz([-2, -28], [3, -18], [0, -11]), vuelo: [-2, -6],
});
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

const CUBRE = P("Se cubre", "Abre el mazo en abanico delante de la cara, como un escudo de cartas, encogido detrás: las rodillas dobladas, los pies abiertos y los hombros cerrados.", GUARDIA, {
  pL: pz([2, -24], [9, -1], [14, 0]), pD: pz([-3, -24], [-9, -1], [-4, 0]),
  vista: 1, C: [-1, -24], W: [-1, -34], N: [0, -44], cab: [1, -52.5], inc: 10,
  bD: br([-4, -43], [0, -40], [5, -44], "abanico"), bL: br([4, -43], [7, -38], [4, -37], "puno"), bLDelante: false,
});
const CUBRE_GOLPE = P("Encaja", "El golpe le empuja el abanico contra la cara: el tronco cede hacia atrás, el pie de atrás aguanta y aprieta los dientes.", CUBRE, {
  C: [-3, -23], W: [-3, -33], N: [-4, -43], cab: [-3, -51.5], inc: 4,
  bD: br([-8, -42], [-4, -40], [1, -44], "abanico"), pD: pz([-5, -23], [-12, -1], [-8, 0]),
});
const ROTA_SALTA = P("Guardia rota: salta", "El escudo de cartas revienta: los brazos salen despedidos hacia los lados, el tronco se va atrás y las cartas vuelan.", GUARDIA, {
  C: [-2, -27], W: [-3, -37], N: [-5, -46], cab: [-6, -54], inc: -18, cara: { boca: "o", ceja: "alzada" },
  bD: br([-7, -44], [-13, -48], [-17, -52], "abierta"), bL: br([-1, -44], [5, -49], [9, -54], "abierta"), bLDelante: true,
  pD: pz([-3, -27], [-9, -1], [-5, 0]), vuelo: [5, -3],
});
const cartasQueVuelan = (t: number): Ef => (g, m) => {
  for (let i = 0; i < 4; i++) {
    const a = -2.6 + i * 0.9, d = 4 + t * 2.2, c = [m.boca[0] + Math.cos(a) * d, m.boca[1] + 14 + Math.sin(a) * d * 0.8 + t * t * 0.08] as V;
    cartaEledar(g, c, t * 0.5 + i, null, 0);
  }
};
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
const TUMBADO_REBOTA = P("Tumbado: rebota", "Acaba de caer: los brazos y las piernas todavía rebotan un poco antes de quedarse quietos.", TUMBADO, {
  bD: br([-15, -8], [-9, -9], [-3, -7], "abierta"), pL: pz([2, -5], [16, -6], [23, -10]), cara: { boca: "o", ojo: "cerrado" },
});
const TUMBADO_ALCANZA = P("Tumbado: busca la carta", "Alza un poco la cabeza y estira la mano hacia una de las cartas esparcidas.", TUMBADO, {
  cab: [-22, -13], inc: -55, N: [-16, -9], cara: { boca: "seria", ceja: "fruncida" }, bD: br([-15, -9], [-5, -8], [4, -4], "abierta"),
});
/* Tumbado (35 fotogramas o más): rebota al caer, se asienta, respira y, si sigue en el suelo, alza la cabeza y busca una carta */
function tumbado(t: number): PoseE {
  if (t < 3) return TUMBADO_REBOTA;
  if (t < 8) return mezclaE(TUMBADO_REBOTA, TUMBADO, (t - 2) / 6);
  if (t < 20) return tronco(TUMBADO, 0, -respiro(t, 24));
  if (t < 28) return mezclaE(TUMBADO, TUMBADO_ALCANZA, (t - 19) / 8);
  return tronco(TUMBADO_ALCANZA, 0, -respiro(t, 24));
}
const DESPEGA = P("Despega", "Empieza a incorporarse apoyando un codo, la cabeza ya levantada.", TUMBADO, {
  W: [-1, -8], N: [-8, -14], cab: [-12, -20], inc: -45, bL: br([-7, -13], [-10, -6], [-12, -1], "abierta"),
});
const SENTADO = P("Sentado", "Sentado en el suelo, recogiendo una carta.", AGACHADO, { C: [-3, -6], W: [-1, -16], N: [1, -26], cab: [3, -34], pL: pz([0, -6], [8, -10], [12, -1]), pD: pz([-4, -6], [4, -8], [8, -1]) });
const TRASTABILLA = P("Trastabilla", "Rebota y trastabilla hacia atrás agitando un brazo.", DERRAPE, { cara: { boca: "abierta" } });
const REBOTE_GOLPE = P("Rebote: el golpe", "El choque le dobla hacia atrás desde la cintura: la cabeza se va atrás y los dos brazos salen hacia delante.", GUARDIA, {
  C: [-2, -26], W: [-4, -36], N: [-7, -45], cab: [-8, -53], inc: -22, cara: { boca: "abierta", ojo: "cerrado" },
  bD: br([-9, -43], [-3, -45], [3, -48], "abierta"), bL: br([-4, -43], [2, -46], [7, -49], "abierta"), bLDelante: true,
  pL: pz([0, -26], [6, -1], [10, 0]), pD: pz([-4, -26], [-8, -2], [-4, 0]), vuelo: [6, -2],
});
const AGARRADO_A = P("Agarrado", "Le sujetan y tiran de él: el tronco se le va hacia delante, el pie de delante resbala y empuja con la mano suelta.", GUARDIA, {
  C: [1, -27], W: [2, -37], N: [4, -46], cab: [5, -54], inc: 12, vista: 0.6,
  bD: br([1, -44], [7, -42], [12, -45], "abierta"),
  pL: pz([3, -27], [10, -1], [14, 0]), pD: pz([-1, -27], [-6, -3], [-3, -1]),
});
const AGARRADO_RETUERCE = P("Agarrado: se retuerce", "Gira el tronco para zafarse por debajo, con el hombro metido y la mano suelta apoyada en el brazo que le sujeta.", GUARDIA, {
  C: [0, -26], W: [1, -35], N: [2, -44], cab: [3, -52], inc: 18, vista: 1,
  bD: br([-1, -42], [5, -40], [10, -40], "abierta"), pL: pz([2, -26], [9, -1], [13, 0]), pD: pz([-2, -26], [-8, -2], [-4, 0]), vuelo: [-3, -1],
});
const AGARRADO_B = P("Agarrado: tira", "Tira hacia atrás para soltarse: afirma el pie de atrás, echa el peso atrás y empuja el brazo que le sujeta.", AGARRADO_A, {
  C: [-2, -27], W: [-3, -37], N: [-4, -46], cab: [-4, -54.5], inc: -8,
  bD: br([-3, -44], [4, -41], [11, -42], "abierta"), pL: pz([1, -27], [7, -1], [11, 0]), pD: pz([-3, -27], [-10, -1], [-6, 0]),
});
const ATRAPADO_A = P("Atrapado", "El pie atrapado: tira de la pierna con las dos manos.", AGACHADO, { C: [-2, -20], bD: br([-2, -38], [2, -30], [4, -20], "puno"), cara: { boca: "seria" } });
const ATRAPADO_B = P("Atrapado: tirón", "Otro tirón, echado atrás.", ATRAPADO_A, { C: [-4, -21], N: [-2, -40], cab: [0, -48] });
const PARADO = P("Parado", "La parada del rival le ha echado atrás: el brazo de la carta rebotado hacia arriba, el tronco echado atrás y los ojos muy abiertos, temblando sin poder moverse.", GUARDIA, {
  C: [-1, -27], W: [-2, -37], N: [-4, -46], cab: [-5, -54], inc: -14, cara: { boca: "o", ceja: "alzada" },
  bD: br([-6, -45], [-9, -53], [-7, -60], "carta", -120), pD: pz([-3, -27], [-8, -1], [-4, 0]), vuelo: [4, -2],
});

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
const F_SIGUE_A = P("Golpe certero: sigue", "Termina la estocada: el peso sigue en la pierna de delante y el brazo baja doblándose, todavía volcado hacia delante.", PERFIL, {
  C: [2, -25], W: [5, -35], N: [8, -44], cab: [11, -52], inc: 6, vista: 0.4,
  bD: br([7, -43], [14, -39], [17, -33], "carta", 40), bL: br([9, -43], [5, -39], [1, -37], "mazo", -120),
  pL: pz([5, -25], [15, -1], [20, 0]), pD: pz([0, -25], [-10, -2], [-6, 0]), vuelo: [-4, -2],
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
const AA_BAJA = P("Espiral: baja", "Baja los talones y los brazos mientras las cartas caen a su alrededor.", GUARDIA, {
  C: [0, -27], W: [0, -37], N: [1, -47], cab: [2, -55.5], inc: -8,
  bD: br([-3, -47], [4, -47], [11, -49], "abierta"), pL: pz([2, -27], [5, -1], [9, 0]), pD: pz([-2, -27], [-4, -1], [0, 0]),
  efectos: (g, m) => { for (let i = 0; i < 3; i++) cartaEledar(g, [m.mano[0] + 6 + i * 5, m.mano[1] - 10 - i * 4], 0.6 + i, "espadas", 0.3); },
});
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
const ROJA_MIRA = P("Carta roja: la mira caer", "Se queda mirando dónde cae la carta, con la mano todavía abierta delante y el peso adelante.", PERFIL, {
  C: [1, -26], W: [2, -36], N: [4, -46], cab: [6, -54], vista: 0.4, inc: 12, cara: { boca: "seria" },
  bD: br([3, -45], [10, -41], [16, -38], "abierta"), pL: pz([3, -26], [11, -1], [16, 0]), pD: pz([-1, -26], [-7, -1], [-2, 0]),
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
const BRUMA_EQUILIBRIO = P("Paso brumoso: recupera el equilibrio", "Recién salido de la niebla, se tambalea en el aire: un brazo arriba, otro abajo, y las piernas buscan dónde caer.", CUMBRE, {
  inc: -6, bD: br([-4, -46], [-10, -42], [-13, -36], "abierta"), bL: br([6, -46], [11, -51], [14, -56], "mazo", -60), bLDelante: true,
  pL: pz([2, -28], [6, -15], [9, -8]), pD: pz([-2, -28], [-4, -15], [-2, -6]), vuelo: [3, -4],
});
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

const AGA_PREPARA = P("Agarre: prepara", "Echa el peso atrás un instante, con la mano abierta junto a la cadera.", GUARDIA, {
  C: [-1, -27], N: [-1, -47], cab: [0, -55.5], bD: br([-4, -46], [-7, -39], [-4, -33], "abierta"),
});
const AGA_FALLA = P("Agarre: falla", "Se pasa de largo: la mano se cierra en el aire, el cuerpo volcado hacia delante sobre la pierna de delante.", PERFIL, {
  C: [3, -25], W: [5, -35], N: [8, -44], cab: [10, -52], inc: 12, vista: 0.35, cara: { boca: "abierta" },
  bD: br([6, -43], [14, -42], [22, -41], "puno"), pL: pz([5, -25], [14, -1], [19, 0]), pD: pz([0, -25], [-9, -3], [-6, 0]), vuelo: [-5, -2],
});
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
const BURLA_MIRA = P("Afortunado: la mira", "Para la carta entre dos dedos y la mira un momento, pensándoselo.", BURLA_A, { inc: 8, bD: br([-4, -46], [0, -44], [4, -50], "carta", -80) });
const BURLA_FONDO = P("Afortunado: al fondo", "La mete por debajo del mazo con un giro de muñeca.", GUARDIA, { inc: 10, bD: br([-4, -46], [0, -40], [4, -38], "carta", -100) });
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
const ENTRA_REPARTE = P("Entrada: reparte", "Abre el brazo en un barrido hacia el público y reparte cartas al aire, que vuelven solas al mazo.", GUARDIA, { vista: 1, bD: br([-4, -46], [3, -48], [10, -52], "abierta"), efectos: (g, m) => { for (let i = 0; i < 3; i++) cartaEledar(g, [m.mano[0] + 4 + i * 5, m.mano[1] - 6 - i * 4], i * 0.7, null, 0); } });
const ENTRA_RECOGE = P("Entrada: recoge el brazo", "Empieza el barrido con la mano junto al pecho, las cartas entre los dedos.", GUARDIA, { vista: 1, bD: br([-4, -46], [0, -42], [4, -45], "carta", -60) });
const ENTRA_FLORITURA = P("Entrada: floritura", "Inclinado, hace girar la mano en el aire en una floritura de corte antes de erguirse.", GUARDIA, {
  C: [-1, -26], W: [1, -35], N: [5, -43], cab: [8, -49], inc: 30, bD: br([2, -42], [-2, -46], [-7, -48], "abierta"),
});
const ENTRA_REVERENCIA = P("Entrada: reverencia", "Hace una reverencia de mago, el mazo contra el pecho y la otra mano abierta hacia atrás.", GUARDIA, {
  C: [-1, -26], W: [1, -35], N: [5, -43], cab: [8, -49], inc: 30, bD: br([2, -42], [-5, -40], [-11, -38], "abierta"),
});
const VIC_CAMBIA = P("Victoria: cambia el peso", "Pasa el peso a la otra pierna y hace girar el abanico.", REMATE, {
  bD: br([-3, -46], [-8, -53], [-10, -61], "abanico"), pL: pz([4, -27], [8, -1], [13, 0]), pD: pz([-2, -27], [-4, -1], [1, 0]),
});
const VIC_REVERENCIA = P("Victoria: reverencia", "Cierra el abanico contra el pecho y hace una pequeña reverencia al público.", GUARDIA, {
  C: [-1, -26], W: [1, -35], N: [5, -43], cab: [8, -49], inc: 30, bD: br([2, -42], [-2, -38], [2, -36], "mazo", -60),
});
const VIC_ABANICO = P("Victoria", "Abre el mazo en un abanico enorme delante de él y sonríe, guiñando un ojo.", REMATE, {
  bD: br([-3, -46], [-8, -54], [-11, -62], "abanico"), bL: br([6, -46], [12, -41], [17, -44], "abierta"), bLDelante: true,
  cara: { boca: "sonrisa", ojo: "guino" }, efectos: (g, m) => destellos(g, m.mano, "oros"),
});
const DERROTA = P("Derrota", "Sentado en el suelo entre las cartas esparcidas, derrumbado: los hombros caídos, la cabeza baja y una carta floja en la mano, que mira sin creérselo.", SENTADO, {
  N: [3, -24], cab: [5, -31], inc: 26, W: [0, -15],
  bD: br([0, -22], [5, -16], [10, -15], "carta", 10), bL: br([3, -22], [6, -16], [3, -13], "abierta"),
  efectos: (g) => { cartaEledar(g, q(-12, -2), 0.3, null, 0); cartaEledar(g, q(14, -1), -0.5, null, 0); cartaEledar(g, q(20, -2), 0.9, null, 0); },
});

/* ---------- Los golpes: claves con los tiempos de los datos sin el ritmo lento (datos/ritmo.ts estira los ligeros y medios) */

const GOLPES: Partial<Record<IdGolpe, Clave[]>> = {
  ligero: [[0, L_ARMA], [5, L_CORTE], [9, L_RECOGE], [13, GUARDIA]],
  medio: [[0, M_ARMA], [8, M_ABANICO], [12, M_SIGUE], [19, GUARDIA]],
  fuerte: [[0, F_SACA], [6, F_CARGA], [13, F_ESTOCADA], [19, F_SIGUE_A], [26, F_SIGUE], [36, GUARDIA]],
  ligero_abajo: [[0, LA_ARMA], [5, LA_CORTE], [10, AGACHADO]],
  medio_abajo: [[0, MA_ARMA], [8, MA_BARRE], [14, AGACHADO]],
  fuerte_abajo: [[0, FA_ARMA], [13, FA_GOLPE], [22, AGACHADO], [34, GUARDIA]],
  ligero_arriba: [[0, mezclaE(GUARDIA, LU_DA, 0.3)], [5, LU_DA], [10, GUARDIA]],
  medio_arriba: [[0, MU_ARMA], [8, MU_ARCO], [14, GUARDIA]],
  antiaereo: [[0, AA_ARMA], [12, AA_ESPIRAL], [20, AA_BAJA], [32, GUARDIA]],
  carrera: [[0, ARRANCA], [7, CA_DESLIZA], [16, AGACHADO], [26, GUARDIA]],
  aire_neutro: [[0, AN_ARMA], [6, AN_A], [12, AN_B], [20, CUMBRE]],
  aire_adelante: [[0, AD_ARMA], [8, AD_TAJO], [14, CUMBRE]],
  aire_atras: [[0, AT_MIRA], [7, AT_COZ], [12, CUMBRE]],
  aire_arriba: [[0, AU_ARMA], [7, AU_ABANICO], [12, CUMBRE]],
  aire_abajo: [[0, AB_ARMA], [10, AB_LLUVIA], [17, CUMBRE]],
  esp_lado: [[0, ROJA_ARMA], [10, ROJA_LANZA], [16, ROJA_MIRA], [28, GUARDIA]],
  esp_k_fuego: [[0, FUEGO_LLAMA], [8, FUEGO_ORDENA], [20, GUARDIA]],
  esp_k_escarcha: [[0, ESCARCHA_ARMA], [8, ESCARCHA], [18, GUARDIA]],
  esp_k_fogata: [[0, FOGATA_ARMA], [11, FOGATA], [22, GUARDIA]],
  esp_abajo: [[0, MULL_A], [36, MULL_FIN], [44, GUARDIA]],
  burla: [[0, BURLA_A], [16, BURLA_MIRA], [23, BURLA_FONDO], [30, BURLA_GUINO], [48, GUARDIA]],
  definitiva: [[0, EST_ALZA], [20, EST_LLAMA], [38, EST_CAE], [70, MULL_FIN], [76, GUARDIA]],
  agarre: [[0, AGA_PREPARA], [6, AGA_ALCANZA], [11, AGA_FALLA], [30, GUARDIA]],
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

/* La clave del golpe en cada animación (la que pega o suelta): hasta ella, poses que se sostienen y saltan; desde ella,
   seguimiento con inercia. Las que no están aquí usan la penúltima clave. */
const IMPACTO: Partial<Record<IdGolpe, number>> = {
  ligero: 1, medio: 1, fuerte: 2, ligero_abajo: 1, medio_abajo: 1, fuerte_abajo: 1, ligero_arriba: 1, medio_arriba: 1,
  antiaereo: 1, carrera: 1, aire_neutro: 1, aire_adelante: 1, aire_atras: 1, aire_arriba: 1, aire_abajo: 1,
  esp_lado: 1, esp_k_fuego: 1, esp_k_escarcha: 1, esp_k_fogata: 1, esp_abajo: 1, burla: 3, definitiva: 2, agarre: 1,
  agarre_ligero: 1, agarre_medio: 1, agarre_fuerte: 1, agarre_especial: 2, levantarse: 2,
  lanzar_adelante: 1, lanzar_atras: 2, lanzar_arriba: 2, lanzar_abajo: 2,
};
/* Las versiones de un aéreo según la fuerza: el ligero se queda corto (un 80 % del recorrido) y el fuerte se compromete
   más allá de la clave (un 125 %), con todo el cuerpo */
function aereoDeFuerza(claves: Clave[], fuerza: "l" | "f"): Clave[] {
  const k = fuerza === "l" ? 0.8 : 1.25, arma = claves[0][1];
  return claves.map(([t, p], i) => (i === 0 || i === claves.length - 1 ? [t, p] : [t, { ...mezclaE(arma, p, k, `${p.nombre} (${fuerza === "l" ? "ligero" : "fuerte"})`), efectos: p.efectos }]));
}
/* Las cartas del Mulligan, volando en cascada de la mano alta a la baja */
const cascada = (t: number, p: PoseE): Ef => (g) => {
  const a = manoD(p), b = manoL(p), [de, a2] = a[1] < b[1] ? [a, b] : [b, a];
  for (let i = 0; i < 3; i++) {
    const v = ((t + i * 3) % 9) / 9, x = de[0] + (a2[0] - de[0]) * v, y = de[1] + (a2[1] - de[1]) * v - Math.sin(v * Math.PI) * 5;
    cartaEledar(g, [x, y], -1 + v * 2, null, 0);
  }
};

/* ---------- La elección del dibujo ---------- */

export interface DibujoE { f: FotogramaE; giro?: number; espejo?: boolean }
const F = (pose: PoseE, efectos: Ef | undefined = pose.efectos, giro?: number, espejo = false): DibujoE => ({ f: { pose, fase: pose.nombre, efectos }, giro, espejo });
const previos = new WeakMap<Luchador, { estado: string; anterior: string; aereo: string }>();
export function anotarEstadoE(l: Luchador): void {
  const a = previos.get(l);
  if (!a) { previos.set(l, { estado: l.estado, anterior: "", aereo: "" }); return; }
  if (a.estado !== l.estado) {
    a.anterior = a.estado; a.estado = l.estado;
    if (l.estado !== "aterrizaje" && l.estado !== "ataque") a.aereo = "";
  }
  // el último aéreo, para aterrizar en su dirección
  const m = l.estado === "ataque" && l.golpe ? /^aire_([a-z]+)/.exec(l.golpe) : null;
  if (m) a.aereo = m[1];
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

/* La niebla del Paso brumoso juntándose donde va a reaparecer (k de 0 a 1: de suelta a apretada) */
const nieblaJunta = (k: number): Ef => (g) => {
  g.save(); g.globalAlpha = 0.4 + k * 0.35;
  for (let i = 0; i < 8; i++) {
    const a = i * 0.8 - k * 2, rr = 16 * (1 - k) + 4;
    const p = q(Math.cos(a) * rr, -32 + Math.sin(a) * rr * 0.8);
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
    // Paso brumoso: se envuelve, se deshace en la niebla, la niebla se junta donde va a salir, reaparece con los brazos
    // abiertos y recupera el equilibrio hasta la pose del aire
    if (id === "esp_arriba") {
      if (t < 3) return F(mezclaE(GUARDIA, BRUMA_ENCOGE, (t + 1) / 3), niebla(0));
      if (t < 8) return F(BRUMA, niebla((t - 3) / 5));
      if (t < 11) return F(BRUMA, nieblaJunta((t - 8) / 3));
      // sale de la niebla: la niebla todavía le envuelve y se le va deshaciendo encima mientras recupera el equilibrio
      if (t < 15) return F(BRUMA_SALE, nieblaJunta(1));
      if (t < 21) return F(mezclaE(BRUMA_SALE, BRUMA_EQUILIBRIO, (t - 14) / 6), niebla((t - 14) / 7));
      return F(mezclaE(BRUMA_EQUILIBRIO, poseAire(vy), Math.min(1, (t - 20) / 6)));
    }
    // el Mulligan baraja en cascada: las cartas vuelan de la mano alta a la baja, y las manos se turnan
    if (id === "esp_abajo" && t < 36) { const p = ciclo([[0, MULL_A], [9, MULL_B]], 18, t); return F(p, cascada(t, p)); }
    // la burla: la carta rueda por los nudillos (manipulación), la mira (espera), al fondo (aparición) y guiño (satisfacción)
    if (id === "burla" && t < 16) return F(ciclo([[0, BURLA_A], [8, BURLA_B]], 16, t));
    // Rayo de escarcha: la escarcha se junta en las yemas antes de soltar
    if (id === "esp_k_escarcha" && t < 8) {
      const p = enSecuencia(GOLPES.esp_k_escarcha!, t, 1);
      return F(p, (g, m) => { for (let i = 0; i < 6; i++) { const a = i * 1.05 + t * 0.3, rr = 11 * (1 - t / 8) + 1; g.fillStyle = i % 2 ? "#ffffff" : "#8fdcff"; g.fillRect(Math.round(m.mano[0] + 2 + Math.cos(a) * rr), Math.round(m.mano[1] - 1 + Math.sin(a) * rr), 1, 1); } if (t > 4) destellos(g, [m.mano[0] + 2, m.mano[1] - 1], "copas"); });
    }
    // Fuego fatuo: el chasquido suelta una chispa que baja de los dedos hasta el zorro y lo enciende
    if (id === "esp_k_fuego" && t < 10) {
      const p = enSecuencia(GOLPES.esp_k_fuego!, t, 1);
      return F(p, (g, m) => {
        if (t >= 2 && t < 5) destellos(g, [m.mano[0], m.mano[1] - 2], "bastos");
        if (t >= 4) { const v = Math.min(1, (t - 4) / 5), z = q(-16, -6); llamita(g, [m.mano[0] + (z[0] - m.mano[0]) * v, m.mano[1] + (z[1] - m.mano[1]) * v], t); }
      });
    }
    // Crear fogata: la llamita crece en la palma y luego cae de la mano al sitio de la hoguera
    if (id === "esp_k_fogata" && t < 13) {
      const p = enSecuencia(GOLPES.esp_k_fogata!, t, 1);
      if (t < 9) return F(p, (g, m) => llamita(g, [m.mano[0] + 1, m.mano[1] - 2], t >> 1));
      return F(p, (g, m) => { const v = (t - 8) / 4, x = m.mano[0] + (q(44, 0)[0] - m.mano[0]) * v, y = m.mano[1] + (q(44, -1)[1] - m.mano[1]) * v * v; llamita(g, [x, y], t); });
    }
    // los aéreos de Ligero y Fuerte usan las claves del de Medio a su propio ritmo
    let claves = GOLPES[id], tt = tiempoDibujo(id, t), base: IdGolpe = id;
    const m = /^aire_(\w+?)_(l|f)$/.exec(id);
    if (!claves && m) {
      base = `aire_${m[1]}` as IdGolpe;
      claves = GOLPES[base] && aereoDeFuerza(GOLPES[base]!, m[2] as "l" | "f");
      const ini = golpe?.cajas[0]?.ini, iniBase = ({ neutro: 6, adelante: 8, atras: 7, arriba: 7, abajo: 10 } as Record<string, number>)[m[1]];
      if (ini && iniBase) tt = (tt * iniBase) / ini;
    }
    if (!claves) return F(GUARDIA);
    // los aéreos no se quedan en la cumbre: acaban en la pose del salto según cómo cae
    const enAire = base.startsWith("aire_") ? poseAire(vy) : undefined;
    let pose = enSecuencia(claves, tt, IMPACTO[base] ?? claves.length - 2, enAire);
    // al conectar (la pausa del impacto), el cuerpo se adelanta un píxel hacia el golpe
    if (l.pausa > 0) pose = tronco(pose, 1, 0);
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
    case "girar": return F(l.t < 2 ? DERRAPE : l.t < 3 ? mezclaE(DERRAPE, PIVOTE, 0.5) : l.t < 6 ? PIVOTE : mezclaE(PIVOTE, ARRANCA, Math.min(1, (l.t - 5) / 3)), undefined, 0, l.t >= 5);
    case "agachado": return F(l.t < 2 && ["quieto", "caminar", "correr"].includes(anterior(l)) ? mezclaE(GUARDIA, AGACHADO, 0.5) : AGACHADO);
    case "presalto": return F(IMPULSO);
    case "aterrizaje": {
      const llega = ATERRIZAJES[previos.get(l)?.aereo ?? ""] ?? ATERRIZA;
      return F(l.t < 3 ? llega : mezclaE(llega, AGACHADO, Math.min(0.65, 1 - Math.pow(0.85, l.t - 2))), l.t < 4 ? llega.efectos : undefined);
    }
    case "aire": {
      if (l.pared !== 0 && l.t < 12) return F(SALTO_PARED);
      // la pirueta del doble salto: una sola vuelta, de frente y luego de espaldas, y vuelve a la pose del aire
      if (l.saltosUsados > 0 && l.t < 18) return F(l.t < 7 ? PIRUETA_A : l.t < 9 ? mezclaE(PIRUETA_A, PIRUETA_B, 0.5) : l.t < 16 ? PIRUETA_B : mezclaE(PIRUETA_B, poseAire(vy), 0.5));
      if (l.caidaRapida) return F(CAE_RAPIDA);
      return F(poseAire(vy));
    }
    case "esquivaAire": return F(l.t < 3 ? mezclaE(poseAire(vy), ESQUIVA_AIRE, (l.t + 1) / 3) : l.t < 8 ? ESQUIVA_AIRE : mezclaE(ESQUIVA_AIRE, poseAire(vy), Math.min(1, (l.t - 7) / 4)));
    case "borde": return F(l.t < 3 ? mover(COLGADO_A, 0, 2) : ciclo([[0, COLGADO_A], [12, COLGADO_B]], 24, l.t));
    case "subirBorde": return F(l.t < 8 ? TREPA : l.t < 13 ? RODILLA : INCORPORA);
    case "agarrando": return F(SUJETA);
    case "guardia": return F(l.aturdido > 0 ? CUBRE_GOLPE : tronco(CUBRE, 0, respiro(l.t, 26)));   // aguanta y respira con tensión
    case "guardiaRota":
      if (l.t < 4) return F(ROTA_SALTA, cartasQueVuelan(l.t));
      if (l.t < 12) return F(mezclaE(ROTA_SALTA, ROTA_A, (l.t - 3) / 9), cartasQueVuelan(l.t));
      return F(Math.floor((l.t - 12) / 14) % 2 ? ROTA_B : ROTA_A, (g) => estrellitas(g, l.t));
    case "esquiva": return F(AGAZAPA);
    case "rodar": return F(RUEDA, undefined, (Math.sign(l.vx) === l.dir || l.vx === 0 ? 1 : -1) * (Math.min(l.t, 18) / 18) * Math.PI * 2);
    case "aturdido": {
      const { atras, leve } = golpeRecibido(l);
      if (l.suelo >= 0 && !l.volteo) return F(atras ? GOLPEADO_ESPALDA : leve ? GOLPEADO_LEVE : GOLPEADO);
      if (atras) return F(DESPEDIDO_ESPALDA);
      return F(despedido(l.t));
    }
    case "tumbado": return F(tumbado(l.t), TUMBADO.efectos, 0, (empujes.get(l) ?? -1) > 0);
    // levantarse sin saltos: cada fase se funde con la siguiente (el peso pasa del codo a la cadera, a la rodilla y a los pies)
    case "levantar": {
      const t = l.t, p = t < 3 ? mezclaE(TUMBADO, DESPEGA, (t + 1) / 3) : t < 7 ? mezclaE(DESPEGA, SENTADO, (t - 2) / 4) : t < 13 ? mezclaE(SENTADO, RODILLA, (t - 6) / 6) : mezclaE(RODILLA, INCORPORA, Math.min(1, (t - 12) / 6));
      return F(p, undefined, 0, t < 3 && (empujes.get(l) ?? -1) > 0);
    }
    case "tech": return F(l.t < 8 ? RUEDA : INCORPORA, undefined, l.t < 8 ? (l.t / 8) * Math.PI * 2 : 0);
    case "rebote": return F(l.t < 4 ? REBOTE_GOLPE : mezclaE(REBOTE_GOLPE, TRASTABILLA, Math.min(1, (l.t - 3) / 8)));
    case "agarrado": return F(ciclo([[0, AGARRADO_A], [9, AGARRADO_B], [17, AGARRADO_RETUERCE]], 27, l.t));
    case "paralizado": return F(tronco(PARADO, (l.t >> 2) & 1 ? 1 : 0, 0));   // tiembla, sin poder moverse
    case "reaparicion": return F(GUARDIA);
    case "ko": return F(despedido(l.t));
    case "indefenso": return F(ciclo([[0, INDEFENSO_A], [14, INDEFENSO_B]], 28, l.t));
    default: return null;
  }
}
export function dibujoAtrapadoE(t: number): DibujoE { return F(ciclo([[0, ATRAPADO_A], [10, ATRAPADO_B]], 20, t)); }
/* La entrada (150 fotogramas de cuenta atrás): reparte cartas al público en un barrido del brazo, dos veces; hace la
   reverencia, que baja, florea la mano y sube; y mira la carta de arriba antes de quedarse en guardia */
export function dibujoEntradaE(t: number): DibujoE | null {
  if (t < 0) return null;
  if (t < 36) {
    const k = (t % 18) / 18, p = mezclaE(ENTRA_RECOGE, ENTRA_REPARTE, k < 0.5 ? k * 2 : 1);
    return F({ ...p, nombre: ENTRA_REPARTE.nombre }, k < 0.4 ? undefined : (g, m) => {
      for (let i = 0; i < 3; i++) { const v = Math.min(1, (k - 0.4) * 2.4 - i * 0.15); if (v > 0) cartaEledar(g, [m.mano[0] + 3 + v * (8 + i * 6), m.mano[1] - 3 - v * (8 + i * 3) + v * v * 6], v * 5 + i, null, 0); }
    });
  }
  if (t < 44) return F(mezclaE(ENTRA_REPARTE, ENTRA_REVERENCIA, (t - 35) / 8));
  if (t < 54) return F(ENTRA_REVERENCIA);
  if (t < 66) return F(mezclaE(ENTRA_REVERENCIA, ENTRA_FLORITURA, Math.sin(((t - 53) / 12) * Math.PI)));
  if (t < 76) return F(mezclaE(ENTRA_REVERENCIA, GUARDIA, (t - 65) / 10));
  if (t < 116) return F(mirar(t - 76));
  return null;
}
/* La victoria: abre el abanico y sonríe; cambia el peso girando el abanico; cierra y hace una pequeña reverencia */
export function dibujoVictoriaE(t: number): DibujoE {
  if (t < 6) return F(mezclaE(GUARDIA, VIC_ABANICO, (t + 1) / 6));
  const brilla: Ef = (g, m) => destellos(g, [m.mano[0] + ((t >> 3) % 3) - 1, m.mano[1]], "oros");
  if (t < 34) return F(tronco(VIC_ABANICO, 0, respiro(t, 40)), brilla);
  if (t < 44) return F(mezclaE(VIC_ABANICO, VIC_CAMBIA, (t - 33) / 10), brilla);
  if (t < 62) return F(VIC_CAMBIA, (g, m) => { brilla(g, m); cascada(t, VIC_CAMBIA)(g, m); });   // las cartas saltan de una mano a la otra
  if (t < 72) return F(mezclaE(VIC_CAMBIA, VIC_REVERENCIA, (t - 61) / 10));
  return F(tronco(VIC_REVERENCIA, 0, respiro(t, 40)));
}
/* La derrota: derrumbado, suspira (los hombros suben y caen despacio) */
export function dibujoDerrotaE(t: number): DibujoE { return F(tronco(DERROTA, 0, Math.round(Math.sin((t / 70) * Math.PI * 2) * 1.2))); }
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
  "Reposo y desplazamiento": [GUARDIA, GUARDIA_B, JUEGA_CARTA, BARAJA_JUNTA, BARAJA_CORTA, BARAJA_RIFLE, BARAJA_PUENTE, BARAJA_ASIENTA, MIRA_CARTA, MIRA_LEE, MIRA_SATISFECHO, andar(0), andar(0.25), andar(0.5), andar(0.75), correr(0), correr(0.25), correr(0.5), correr(0.75), ARRANCA, DERRAPE, PIVOTE, ASIENTA],
  "Aire": [AGACHADO, IMPULSO, SUBE, CUMBRE, CAE, CAE_RAPIDA, ATERRIZA, ATERRIZA_ADELANTE, ATERRIZA_ATRAS, ATERRIZA_ARRIBA, ATERRIZA_ABAJO, PIRUETA_A, PIRUETA_B, ESQUIVA_AIRE, INDEFENSO_A, INDEFENSO_B, SALTO_PARED],
  "Bordes": [COLGADO_A, COLGADO_B, TREPA, RODILLA, INCORPORA],
  "Defensa y reacciones": [CUBRE, CUBRE_GOLPE, ROTA_SALTA, ROTA_A, ROTA_B, AGAZAPA, RUEDA, GOLPEADO, GOLPEADO_LEVE, GOLPEADO_ESPALDA, DESPEDIDO_A, DESPEDIDO_B, DESPEDIDO_ESPALDA, TUMBADO, TUMBADO_REBOTA, TUMBADO_ALCANZA, DESPEGA, SENTADO, REBOTE_GOLPE, TRASTABILLA, AGARRADO_A, AGARRADO_B, AGARRADO_RETUERCE, ATRAPADO_A, ATRAPADO_B, PARADO],
  "Golpes de suelo": [L_ARMA, L_CORTE, L_RECOGE, M_ARMA, M_ABANICO, M_SIGUE, F_SACA, F_CARGA, F_ESTOCADA, F_SIGUE_A, F_SIGUE, AA_BAJA, LA_ARMA, LA_CORTE, MA_ARMA, MA_BARRE, FA_ARMA, FA_GOLPE, LU_DA, MU_ARMA, MU_ARCO, AA_ARMA, AA_ESPIRAL, CA_DESLIZA],
  "Aéreos": [AN_ARMA, AN_A, AN_B, AD_ARMA, AD_TAJO, AT_MIRA, AT_COZ, AU_ARMA, AU_ABANICO, AB_ARMA, AB_LLUVIA],
  "Especiales": [SACA, ARMA, LANZA, REMATE, ROJA_ARMA, ROJA_LANZA, ROJA_MIRA, FUEGO_LLAMA, FUEGO_ORDENA, ESCARCHA_ARMA, ESCARCHA, FOGATA_ARMA, FOGATA, BRUMA_ENCOGE, BRUMA_SALE, BRUMA_EQUILIBRIO, MULL_A, MULL_B, MULL_FIN],
  "Agarres": [AGA_PREPARA, AGA_ALCANZA, AGA_FALLA, SUJETA, AG_GOLPE, LAN_AD, LAN_AT_GIRA, LAN_AT, LAN_AR_AGACHA, LAN_AR, LAN_AB_ALZA, LAN_AB, VAMP_TOCA, VAMP_DRENA],
  "Burla, definitiva y partida": [BURLA_A, BURLA_B, BURLA_MIRA, BURLA_FONDO, BURLA_GUINO, EST_ALZA, EST_LLAMA, EST_CAE, ENTRA_RECOGE, ENTRA_REPARTE, ENTRA_REVERENCIA, ENTRA_FLORITURA, VIC_ABANICO, VIC_CAMBIA, VIC_REVERENCIA, DERROTA],
};
