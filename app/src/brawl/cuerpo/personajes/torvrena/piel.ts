/* Torvrena en el sistema de cuerpo: la piel (todo lo que se dibuja sobre el esqueleto).
   Mismo aspecto que su arte anterior (arte/torvrena.ts), pero cada pieza va pegada a su hueso: se estira, se
   aplasta, engorda o se tuerce con él, y el pecho, la cadera y la cabeza giran en profundidad por separado. */
import { disco, linea, poligono, rect } from "../../../arte/pixel.ts";
import {
  BLANCO, BLANCO_S, BOTA, BOTA_L, BRASA, MADERA, MEDIA, MEDIA_L, MEDIA_S, METAL, METAL_S, OJO, ORO, PALETAS,
  OY, PELO, PELO_L, PIEL, PIEL_S, PURO, hachuela,
} from "../../../arte/torvrena.ts";
import { punto } from "../../resolver.ts";
import { aclarar, miembro } from "../../dibujo.ts";
import type { CtxDibujo, HuesoResuelto, Resuelto, V } from "../../tipos.ts";

const PIEL_L = "#c99470";
const CONTORNO = "#0a0710";

/* Mano: agarre (cerrada sobre un mango en la dirección ang), puño o abierta (dedos hacia ang) */
function mano(g: CanvasRenderingContext2D, p: V, ang: number, tipo: "agarre" | "puno" | "abierta", c: string, cs: string): void {
  const dx = Math.cos(ang), dy = Math.sin(ang), px = -dy, py = dx;
  if (tipo === "abierta") {
    disco(g, p[0], p[1], 2, c);
    for (const s of [-1, 0, 1]) linea(g, p[0] + dx * 1.5 + px * s, p[1] + dy * 1.5 + py * s, p[0] + dx * 4 + px * s * 1.6, p[1] + dy * 4 + py * s * 1.6, c, 1);
    rect(g, p[0] - 1, p[1] + 1, 2, 1, cs);
    return;
  }
  disco(g, p[0], p[1], 2, c);
  rect(g, p[0] - 2, p[1] - 2, 1, 1, c);
  if (tipo === "agarre") linea(g, p[0] - px * 2 + dx * 0.5, p[1] - py * 2 + dy * 0.5, p[0] + px * 2 + dx * 0.5, p[1] + py * 2 + dy * 0.5, cs, 1);
  else { rect(g, p[0] - 1, p[1] - 2, 3, 1, PIEL_L); rect(g, p[0] - 2, p[1] + 1, 4, 1, cs); }
}

/* Bota girada con el pie (ang + punta hacia abajo) sobre el punto de apoyo */
function bota(g: CanvasRenderingContext2D, pie: V, ang: number): void {
  const c = Math.cos(ang), s = Math.sin(ang);
  const P = (x: number, y: number): V => [pie[0] + x * c - y * s, pie[1] + x * s + y * c];
  poligono(g, [P(-3, -8), P(3, -8), P(3, -3), P(6, -3), P(8, -1), P(8, 0), P(-3, 0)], BOTA);
  linea(g, ...P(-3, -8), ...P(2, -8), BOTA_L, 1);
  linea(g, ...P(4, -3), ...P(6, -2), BOTA_L, 1);
  linea(g, ...P(-3, -1), ...P(7, -1), "#0e0d12", 1);
}

/* ---------- Movimiento secundario (tela, pelo, cola): muelles que siguen al cuerpo ---------- */

interface Muelle { tick: number; x: number; vx: number; y: number; vy: number; raiz: V | null }
function muelle(ctx: CtxDibujo, raiz: V): Muelle {
  let m = ctx.mem.muelle as Muelle | undefined;
  if (!m) { m = { tick: ctx.tick, x: 0, vx: 0, y: 0, vy: 0, raiz: null }; ctx.mem.muelle = m; }
  if (ctx.tick !== m.tick) {
    const pasos = Math.min(4, Math.max(1, ctx.tick - m.tick));
    // velocidad: la del luchador en el juego más lo que se mueve el cuerpo dentro de su propio dibujo
    const dv: V = m.raiz ? [(raiz[0] - m.raiz[0]) / pasos, (raiz[1] - m.raiz[1]) / pasos] : [0, 0];
    for (let i = 0; i < pasos; i++) {
      const objX = Math.max(-6, Math.min(6, (ctx.vel?.[0] ?? 0) + dv[0] * 1.5));
      const objY = Math.max(-5, Math.min(5, (ctx.vel?.[1] ?? 0) + dv[1] * 1.5));
      m.vx = (m.vx + (objX - m.x) * 0.18) * 0.78; m.x += m.vx;
      m.vy = (m.vy + (objY - m.y) * 0.18) * 0.78; m.y += m.vy;
    }
    m.tick = ctx.tick;
  }
  m.raiz = raiz;
  return m;
}

function cola(g: CanvasRenderingContext2D, base: V, tick: number, m: Muelle): void {
  let p: V = base;
  const pts: V[] = [p];
  for (let i = 1; i <= 9; i++) {
    const a = 2.5 + i * 0.3 + Math.sin(tick / 24 + i * 0.55) * 0.14 - m.x * 0.03 * i - m.y * 0.025 * i;
    p = [p[0] + Math.cos(a) * 2.8, p[1] + Math.sin(a) * 2.8];
    pts.push(p);
  }
  for (let i = 0; i + 1 < pts.length; i++) linea(g, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], PELO, i < 5 ? 3 : 2);
  for (let i = 1; i + 1 < pts.length - 2; i++) linea(g, pts[i][0], pts[i][1] - 1, pts[i + 1][0], pts[i + 1][1] - 1, PELO_L, 1);
}

/* Estela del filo mientras golpea: arco curvo alrededor del hombro entre las posiciones de la hoja de los
   últimos fotogramas (con dibujos sostenidos la hoja salta mucho de uno a otro, y una línea recta cruzaría el
   cuerpo). Lo más reciente, más claro y más ancho. */
function estela(g: CanvasRenderingContext2D, ctx: CtxDibujo, hombro: V, mano: V, punta: V, activa: boolean): void {
  let e = ctx.mem.estela as { tick: number; puntas: [V, V][] } | undefined;
  if (!e || ctx.tick - e.tick !== 1) e = { tick: ctx.tick, puntas: [] };
  e.tick = ctx.tick;
  // se guardan relativas al hombro, en polares
  const polar = (p: V): V => [Math.atan2(p[1] - hombro[1], p[0] - hombro[0]), Math.hypot(p[0] - hombro[0], p[1] - hombro[1])];
  if (activa) e.puntas.unshift([polar(mano), polar(punta)]); else e.puntas.length = Math.max(0, e.puntas.length - 2);
  e.puntas.length = Math.min(e.puntas.length, 3);
  ctx.mem.estela = e;
  const ps = e.puntas;
  const enArco = (a: V, b: V, k: number): V => {
    let d = b[0] - a[0];
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    const ang = a[0] + d * k, r = a[1] + (b[1] - a[1]) * k;
    return [hombro[0] + Math.cos(ang) * r, hombro[1] + Math.sin(ang) * r];
  };
  for (let i = 0; i + 1 < ps.length; i++) {
    const [m0, p0] = ps[i], [m1, p1] = ps[i + 1];
    const n = 8;
    const fuera: V[] = [], dentro: V[] = [];
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      fuera.push(enArco(p0, p1, t));
      // el borde de dentro se estrecha hacia el final de la estela
      const mi: V = [m0[0], m0[1] + (p0[1] - m0[1]) * (0.55 + 0.35 * t)], mi1: V = [m1[0], m1[1] + (p1[1] - m1[1]) * (0.55 + 0.35 * t)];
      dentro.push(enArco(mi, mi1, t));
    }
    if (Math.hypot(fuera[0][0] - fuera[n][0], fuera[0][1] - fuera[n][1]) < 3) continue;
    g.save(); g.globalAlpha = i === 0 ? 0.34 : 0.18;
    poligono(g, [...fuera, ...[...dentro].reverse()], "#dfe6f0");
    g.restore();
    for (let k = 0; k < n; k++) linea(g, fuera[k][0], fuera[k][1], fuera[k + 1][0], fuera[k + 1][1], i === 0 ? (k < n / 2 ? "#ffffff" : "#e6ebf2") : "#9aa2ae", i === 0 && k < n / 2 ? 2 : 1);
  }
}

/* Lienzo aparte para la cabeza: se dibuja derecha y luego se gira, se estira o se aplasta sobre el cuello */
const CAB_W = 64, CAB_H = 56, CAB_X = 32, CAB_Y = 26;       // centro de la cabeza en su lienzo
let lienzoCab: CanvasRenderingContext2D | null = null;
function lienzoCabeza(): CanvasRenderingContext2D {
  if (!lienzoCab) { const c = document.createElement("canvas"); c.width = CAB_W; c.height = CAB_H; lienzoCab = c.getContext("2d")!; }
  return lienzoCab;
}

export function dibujar(g: CanvasRenderingContext2D, R: Resuelto, ctx: CtxDibujo): void {
  const { h, pose: P } = R;
  const ex = P.extra;
  const pal = PALETAS[ctx.paleta % PALETAS.length];
  const vp = P.vista.pecho ?? 0, vk = P.vista.cadera ?? 0, vh = P.vista.cabeza ?? 0;
  const pel = h.pelvis, pec = h.pecho, cab = h.cabeza;
  const C = pel.o;
  // puntos sobre el pecho (medidos desde los hombros, hacia abajo con a negativo, o desde la cintura) y sobre la
  // cadera; el pecho corre sus rasgos con su giro y la cadera con el suyo
  // el pecho se estrecha al girar (de frente se ve todo su ancho; de perfil, su fondo) y sus rasgos se corren
  const vistaN = (n: number) => n * (1 - Math.abs(vp) * 0.25) + vp * 2.5;
  const enS = (a: number, n: number) => punto(pec, pec.largo + a, vistaN(n));
  const enW = (a: number, n: number) => punto(pec, a, vistaN(n));
  const sobreS = (a: number, n: number) => punto(pec, pec.largo + a, n);
  const enP = (a: number, n: number) => punto(pel, a, n);
  const enK = (a: number, n: number) => punto(pel, a, n + vk * 3.5);
  const m = muelle(ctx, C);
  const vaiven = Math.sin(ctx.tick / 15) * 1.5 - m.x * 0.9;

  // cabeza: el pivote es el cuello; el lienzo de la cabeza se gira y se escala sobre él
  const piv: V = [Math.round(cab.o[0]), Math.round(cab.o[1])];
  const rotCab = cab.ang + Math.PI / 2;
  const cr = Math.cos(rotCab), sr = Math.sin(rotCab);
  // de coordenadas de la cabeza derecha (centro en 0,0) al dibujo
  const enCab = (x: number, y: number): V => {
    const lx = x * cab.g, ly = (y + 8) * cab.l;      // el pivote está 8 px por debajo del centro
    return [piv[0] + lx * cr - ly * sr, piv[1] + lx * sr + ly * cr];
  };
  const H = enCab(0, 0);
  const hx = Math.round(H[0]), hy = Math.round(H[1]);

  // arma
  const manoD = h.antebrazoD.f, arma = h.arma;
  const enMano = (ex.arma ?? -1) > 0;
  if (enMano) {
    const dx = arma.dir[0], dy = arma.dir[1];
    const largo = 15 * arma.l;
    estela(g, ctx, h.brazoD.o, manoD, [manoD[0] + dx * largo - dy * 6, manoD[1] + dy * largo + dx * 6], ctx.activo || (ex.estela ?? 0) > 0.5);
  } else estela(g, ctx, h.brazoD.o, manoD, manoD, false);

  // arpones que le quedan, a la espalda
  const arpones = ctx.recursos?.arpones ?? 3;
  for (let i = 0; i < arpones; i++) {
    const r0 = sobreS(-6 + i * 2, -8 - i), r1 = sobreS(14 + i * 2, -14 - i * 2);
    linea(g, r0[0], r0[1], r1[0], r1[1], MADERA, 2);
    rect(g, r1[0] - 1, r1[1] - 2, 3, 3, METAL);
  }
  // coletas y melena de detrás (siguen a la cabeza)
  for (const [dx, dy] of [[-8, 0], [-5, 2]]) {
    const raiz = enCab(dx, -5 + dy);
    const punta: V = [raiz[0] - 5 - (ex.falda ?? 0) * 0.6 + vaiven, raiz[1] + 20 - Math.max(-4, m.y * 1.6)];
    linea(g, raiz[0], raiz[1], punta[0], punta[1], PELO, 4);
    linea(g, raiz[0] + 1, raiz[1] + 2, punta[0] + 1, punta[1] - 2, PELO_L, 1);
    rect(g, raiz[0] - 2, raiz[1] - 1, 5, 3, pal.lazo);
  }
  poligono(g, [enCab(-9, -7), enCab(-1, -7), enCab(-1, 15), enCab(-9, 15)], PELO);

  // al hombro, la hachuela va por detrás del cuerpo y de la cabeza: solo asoma la hoja; en la mano también puede
  // ir por detrás (z.arma -1) cuando se queda a la zaga en un barrido
  const armaDetras = enMano && (P.z.arma ?? 0) < 0;
  if (!enMano) hachuela(g, manoD, arma.ang, 22);
  if (armaDetras) hachuela(g, manoD, arma.ang, 15 * arma.l);

  const brazoTDelante = (P.z.brazoT ?? 0) > 0;
  // brazo de la hachuela: manga con borde oscuro y algo más clara que el vestido para que no se funda con el torso
  const dibujarBrazoD = () => {
    const hD = h.brazoD.o, cD = h.brazoD.f, mD = h.antebrazoD.f, gb = h.brazoD.g, ga = h.antebrazoD.g;
    miembro(g, hD, cD, 4.4 * gb, 3.6 * gb, CONTORNO, CONTORNO, null, 0.6, 1);
    const manga = aclarar(pal.vestido, 0.2), mangaLuz = aclarar(pal.luz, 0.35);
    miembro(g, hD, cD, 3.4 * gb, 2.6 * gb, manga, pal.vestido, mangaLuz, 0.6, 1);
    disco(g, hD[0], hD[1], 4, CONTORNO);
    disco(g, hD[0], hD[1], 3, manga);
    rect(g, hD[0] - 1, hD[1] - 3, 3, 1, mangaLuz);
    disco(g, hD[0] - 1, hD[1] + 1, 2, pal.vestido);
    miembro(g, cD, mD, 2.8 * ga, 1.9 * ga, PIEL, PIEL_S, PIEL_L, 1.1, 1);
    if (enMano) {
      if (arma.l > 1.12 && !armaDetras) {
        // estirón: la hachuela se alarga y deja una copia tenue algo atrás
        g.save(); g.globalAlpha = 0.45; hachuela(g, mD, arma.ang + 0.35, 15 * arma.l - 1); g.restore();
      }
      if (!armaDetras) hachuela(g, mD, arma.ang, 15 * arma.l);
      else { const dx = arma.dir[0], dy = arma.dir[1]; linea(g, mD[0] - dx * 2, mD[1] - dy * 2, mD[0] + dx * 4, mD[1] + dy * 4, MADERA, 2); }
    } else {
      // al hombro: el tramo de mango junto a la mano va por encima del antebrazo; el resto, por detrás
      const dx = arma.dir[0], dy = arma.dir[1];
      linea(g, mD[0] - dx * 2, mD[1] - dy * 2, mD[0] + dx * 4, mD[1] + dy * 4, MADERA, 2);
    }
    rect(g, cD[0] - 1, cD[1] + 2, 3, 2, BLANCO);
    mano(g, mD, arma.ang, "agarre", PIEL, PIEL_S);
  };
  if ((P.z.brazoD ?? 0) <= -2) dibujarBrazoD();
  const brazoT = () => {
    const hT = h.brazoT.o, cT = h.brazoT.f, mT = h.antebrazoT.f;
    miembro(g, hT, cT, 3.2 * h.brazoT.g, 2.5 * h.brazoT.g, pal.sombra, "#0d0b12", null, 0.8, -1);
    miembro(g, cT, mT, 2.5 * h.antebrazoT.g, 1.8 * h.antebrazoT.g, PIEL_S, "#6f4630", null, 1, -1);
    mano(g, mT, h.antebrazoT.ang, (ex.manoT ?? 0) > 0.5 ? "abierta" : "puno", PIEL_S, "#6f4630");
    if ((ex.arpon ?? 0) > 0.5) { linea(g, mT[0] - 10, mT[1] + 2, mT[0] + 10, mT[1] - 2, MADERA, 2); rect(g, mT[0] + 9, mT[1] - 4, 4, 3, METAL); }
  };
  if (!brazoTDelante) brazoT();

  // cola de gata, por detrás de todo lo de abajo; nace bajo la falda
  cola(g, enP(2, -6), ctx.tick, m);

  // piernas (las dos por detrás de la falda)
  const pierna = (muslo: HuesoResuelto, pie: HuesoResuelto, pieH: HuesoResuelto, c: string, cs: string, cl: string | null) => {
    const a = pie.f, s = Math.sin(pieH.ang), co = Math.cos(pieH.ang);
    const tobillo: V = [a[0] + 5 * s, a[1] - 5 * co];
    miembro(g, muslo.o, muslo.f, 3.4 * muslo.g, 2.8 * muslo.g, c, cs, null, 0.6, -1);
    miembro(g, muslo.f, tobillo, 2.8 * pie.g, 1.8 * pie.g, c, cs, cl, 1, -1);
    bota(g, a, pieH.ang);
  };
  pierna(h.musloT, h.piernaT, h.pieT, MEDIA_S, "#1d1a24", MEDIA);
  pierna(h.musloD, h.piernaD, h.pieD, MEDIA, MEDIA_S, MEDIA_L);

  // falda de tela por paneles: cada panel cuelga de la cintura y su bajo sigue al muslo de su lado cuando la
  // pierna se levanta, se queda atrás con la velocidad, se abre al caer y ondea un poco
  const abajo: V = [-pel.dir[0], -pel.dir[1]];
  const adelante: V = [pel.nor[0] * pel.g, pel.nor[1] * pel.g];
  const abajoAng = Math.atan2(abajo[1], abajo[0]);
  const subeD = Math.max(0, Math.min(1.6, abajoAng - h.musloD.ang - 0.25));
  const subeT = Math.max(0, Math.min(1.6, h.musloT.ang - abajoAng - 0.25));
  const ondaT = ctx.tick / 10;
  const panel = (n: number) => {
    const wD = Math.pow(Math.max(0, Math.min(1, (n + 2) / 16.5)), 0.7), wT = Math.pow(Math.max(0, Math.min(1, (2 - n) / 16.5)), 0.7);
    const sube = subeD * wD - subeT * wT;
    let ang = abajoAng - (n / 14.5) * 0.5 - sube * 1.1;
    ang += m.x * 0.035 + (ex.falda ?? 0) * 0.05 + Math.sin(ctx.tick / 6 + n * 0.6) * (0.02 + Math.abs(m.x) * 0.01);
    if (m.y > 0) ang -= Math.sign(n) * m.y * 0.05 * (Math.abs(n) / 14.5);
    const largo = (10.5 + Math.sin(n * 0.7 + ondaT) * 0.6 - (Math.abs(n) > 12 ? 0.8 : 0) - (subeD * wD + subeT * wT) * 2.2) * pel.l;
    return { ang, largo };
  };
  const enF = (n: number, f: number): V => {
    const { ang, largo } = panel(n);
    const top: V = [C[0] + adelante[0] * n * (7.5 / 14.5), C[1] + adelante[1] * n * (7.5 / 14.5)];
    const a = abajoAng - (n / 14.5) * 0.5 + (ang - (abajoAng - (n / 14.5) * 0.5)) * Math.pow(f, 0.8);
    return [top[0] + Math.cos(a) * largo * f, top[1] + Math.sin(a) * largo * f];
  };
  const ns: number[] = [];
  for (let n = 14.5; n >= -14.5; n -= 1.45) ns.push(n);
  poligono(g, [...ns.map((n) => enF(n, 0.9)), ...[...ns].reverse().map((n) => enF(n, 1.1))], BLANCO);
  for (let n = -14.5; n <= 14.5; n += 2) { const q = enF(n, 1.1); rect(g, q[0], q[1], 1, 1, BLANCO_S); }
  poligono(g, [enF(14.5, 0), ...ns.map((n) => enF(n, 1)), enF(-14.5, 0)], pal.vestido);
  const atras = ns.filter((n) => n <= -5);
  poligono(g, [enF(-5, 0), ...atras.map((n) => enF(n, 1)), enF(-14.5, 0)], pal.sombra);
  if (subeD > 0.3) {
    const frente = ns.filter((n) => n >= 8);
    poligono(g, [...frente.map((n) => enF(n, 0.55)), ...[...frente].reverse().map((n) => enF(n, 1))], pal.sombra);
  }
  for (const n of [-9, -3.5, 2, 7.5]) {
    linea(g, ...enF(n, 0.15), ...enF(n, 0.95), pal.sombra, 1);
    if (n > 0) linea(g, ...enF(n + 1, 0.25), ...enF(n + 1, 0.9), pal.luz, 1);
  }
  poligono(g, [enF(-3, 0), enF(11, 0), enF(11.5, 0.6), enF(10.5, 0.8), enF(8, 0.87), enF(1, 0.87), enF(-2, 0.8), enF(-3.5, 0.6)], BLANCO);
  linea(g, ...enF(8.5, 0.1), ...enF(8.5, 0.8), BLANCO_S, 1);
  linea(g, ...enF(1.5, 0.15), ...enF(1.5, 0.82), BLANCO_S, 1);
  for (let n = -1; n <= 9; n += 2) { const q = enF(n, 0.91); rect(g, q[0], q[1], 1, 1, BLANCO_S); }

  // torso: hombros anchos y redondos, pecho y cintura de corsé; el pecho gira con su vista y la cadera con la suya
  poligono(g, [
    enS(1, 7), enS(-1, 10.5), enS(-6, 11.5), enS(-11, 10.5), enW(0, 7), enK(4, 7), enK(0, 7.5),
    enK(0, -7.5), enK(4, -7), enW(0, -7), enS(-8, -10.5), enS(-2, -11.5), enS(1, -8),
  ], pal.vestido);
  poligono(g, [enS(-2, -11.5), enS(1, -8), enS(0, -5), enW(0, -4), enK(4, -4), enK(0, -4.5), enK(0, -7.5), enK(4, -7), enW(0, -7), enS(-8, -10.5)], pal.sombra);
  poligono(g, [enS(-2, 10), enS(-6, 11), enS(-10, 10), enS(-9, 6), enS(-3, 6)], pal.luz);
  linea(g, ...enS(-10, -6), ...enS(-12, -1), pal.sombra, 1);
  linea(g, ...enS(-11, 1), ...enS(-12, 9), pal.sombra, 1);
  // peto del delantal con sus tirantes
  poligono(g, [enK(4, -2), enK(4, 5), enW(1, 5.5), enS(-9, 6), enS(-9, -3)], BLANCO);
  linea(g, ...enS(-9, -3), ...enS(0, -6), BLANCO, 1);
  linea(g, ...enS(-9, 6), ...enS(0, 7), BLANCO, 1);
  linea(g, ...enK(5, 2), ...enS(-9, 1.5), BLANCO_S, 1);
  // corsé y lazo del delantal atrás
  poligono(g, [enK(0, -7.5), enK(0, 7.5), enK(4, 7), enK(4, -7)], pal.sombra);
  for (let k = 0; k < 3; k++) { const b = enK(1 + k * 1.2, -1 + (k & 1)); rect(g, b[0], b[1], 2, 1, pal.lazoS); }
  linea(g, ...enK(1, -7.5), ...enK(1, 7.5), BLANCO, 1);
  const nudo = enK(1, -8), ondea = Math.round(Math.sin(ctx.tick / 9) + (ex.falda ?? 0) * 0.4 - m.x * 0.3);
  rect(g, nudo[0] - 3, nudo[1] - 2, 3, 3, BLANCO); rect(g, nudo[0] - 1, nudo[1] - 1, 1, 1, BLANCO_S);
  linea(g, nudo[0] - 1, nudo[1] + 1, nudo[0] - 3 - ondea, nudo[1] + 6, BLANCO, 1);
  linea(g, nudo[0], nudo[1] + 1, nudo[0] - 1 - ondea, nudo[1] + 7, BLANCO_S, 1);
  for (let i = 0; i < 2; i++) { const b = enS(-2 - i * 3, 1.5); rect(g, b[0], b[1], 1, 1, ORO); }
  // hombro lejano: su manga abullonada asoma por el costado de atrás (de perfil la tapa el pecho)
  if (vp < 0.55) {
    const hL = enS(-1, -10);
    disco(g, hL[0], hL[1], 4, CONTORNO);
    disco(g, hL[0], hL[1], 3, aclarar(pal.vestido, 0.1));
    rect(g, hL[0] - 1, hL[1] - 2, 2, 1, aclarar(pal.luz, 0.2));
  }
  if (brazoTDelante) brazoT();
  if ((P.z.brazoD ?? 0) === -1) dibujarBrazoD();

  // cuello blanco
  const cuello = sobreS(2, 1 + vp * 2);
  rect(g, cuello[0] - 5, cuello[1] - 1, 11, 3, BLANCO);

  // cabeza de tres cuartos: los rasgos se corren con su propio giro, que puede ir contra el del pecho (mirar al rival)
  const vc = Math.round(vh * 2.5);
  const perfil = vh > 0.35, espaldas = vh < -0.3;
  const gh = lienzoCabeza();
  gh.clearRect(0, 0, CAB_W, CAB_H);
  const X = CAB_X, Y = CAB_Y;
  rect(gh, X - 5, Y - 6, 12, 12, PIEL);
  rect(gh, X - 4, Y + 6, 10, 2, PIEL);
  rect(gh, X - 5, Y - 6, 2, 13, PIEL_S);
  rect(gh, X - 3, Y + 7, 8, 1, PIEL_S);
  rect(gh, X + 6 + Math.max(0, vc), Y + 2, 1, 1, PIEL_S);
  rect(gh, X - 7, Y - 11, 15, 6, PELO);
  for (let i = 0; i < 13; i += 2) rect(gh, X - 5 + i, Y - 5, 2, 1 + ((i >> 1) % 2), PELO);
  rect(gh, X - 8, Y - 7, 4 + (espaldas ? 3 : 0), 16, PELO);
  rect(gh, X + 7, Y - 7, 2, 6, PELO);
  rect(gh, X - 6, Y - 10, 6, 1, PELO_L);
  poligono(gh, [[X - 8, Y - 10], [X - 2, Y - 10], [X - 7, Y - 18]], PELO);
  poligono(gh, [[X - 6, Y - 11], [X - 4, Y - 11], [X - 6, Y - 15]], pal.lazoS);
  poligono(gh, [[X + 2, Y - 10], [X + 8, Y - 10], [X + 6, Y - 18]], PELO);
  poligono(gh, [[X + 4, Y - 11], [X + 6, Y - 11], [X + 6, Y - 15]], pal.lazoS);
  rect(gh, X - 5, Y - 12, 11, 2, BLANCO);
  for (let i = -5; i < 6; i += 2) rect(gh, X + i, Y - 13, 1, 1, BLANCO);
  rect(gh, X - 5, Y - 11, 11, 1, BLANCO_S);
  const ojos = Math.round(ex.ojos ?? 0), ceno = Math.round(ex.ceno ?? 0);
  const oy = Y - 1;
  for (const [ox, w] of (perfil ? [[X + 3 + vc, 3]] : espaldas ? [[X + 3 + vc, 2]] : [[X - 2 + vc, 2], [X + 3 + vc, 3]]) as [number, number][]) {
    if (ojos === 1) rect(gh, ox, oy, w, 1, OJO);
    else { rect(gh, ox, oy, w, ojos === 2 ? 2 : 1, OJO); rect(gh, ox, oy - 1, w, 1, PIEL_S); }
  }
  if (!perfil && !espaldas) linea(gh, X - 3 + vc, oy - 3 + ceno, X + vc, oy - 2 + ceno, PELO, 1);
  linea(gh, X + 2 + vc, oy - 2 + ceno, X + 6 + vc, oy - 4 + ceno, PELO, 1);
  if ((ex.boca ?? 0) > 0.5) {
    // dientes apretados: el puro se sujeta en la comisura y la boca se tensa
    rect(gh, X + 1 + vc, Y + 3, 4 - (espaldas ? 2 : 0), 2, "#2a1712");
    rect(gh, X + 1 + vc, Y + 3, 4 - (espaldas ? 2 : 0), 1, BLANCO);
  } else rect(gh, X + 1 + vc, Y + 4, 4 - (espaldas ? 2 : 0), 1, PIEL_S);
  linea(gh, X + 4 + vc, Y + 4, X + 10 + vc, Y + 6, PURO, 2);
  rect(gh, X + 10 + vc, Y + 6, 2, 2, BRASA);
  if ((ex.brasa ?? 0) > 0.5 && (ctx.tick & 4)) { rect(gh, X + 11, Y + 5, 2, 2, "#ffd27a"); rect(gh, X + 12, Y + 6, 1, 1, "#fff2c8"); }
  if (!(ex.humo ?? 0)) {
    const humo = (ctx.tick >> 2) % 14;
    rect(gh, X + 11 + (humo >> 2), Y + 4 - humo, 1, 1, "#9a96a0");
    rect(gh, X + 12 - ((humo + 7) >> 3), Y + 4 - ((humo + 7) % 14), 2, 1, "#7a7680");
  }
  g.save();
  g.imageSmoothingEnabled = false;
  g.translate(piv[0], piv[1]); g.rotate(rotCab); g.scale(cab.g, cab.l); g.translate(-CAB_X, -(CAB_Y + 8));
  g.drawImage(gh.canvas, 0, 0);
  g.restore();
  if ((ex.cruje ?? 0) > 0) {
    const n = ex.cruje, cx = hx - 5, cy = hy + 7, l = n < 4 ? n : 8 - n;
    if (l > 0) {
      linea(g, cx - 1, cy - 1, cx - 1 - l, cy - 1 - l, "#fff2c8", 1);
      linea(g, cx - 2, cy + 1, cx - 2 - l - 1, cy + 1, "#fff2c8", 1);
      linea(g, cx - 1, cy + 3, cx - 1 - l, cy + 3 + l, "#fff2c8", 1);
    }
  }
  // lazo pequeño bajo el cuello y cascabel
  const lz: V = [Math.round(cuello[0]) + 1, Math.round(cuello[1]) + 2];
  rect(g, lz[0] - 3, lz[1] - 1, 2, 3, pal.lazo);
  rect(g, lz[0] + 2, lz[1] - 1, 2, 3, pal.lazo);
  rect(g, lz[0] - 1, lz[1], 3, 1, pal.lazoS);
  rect(g, lz[0], lz[1] + 1, 1, 2, ORO);

  if ((P.z.brazoD ?? 0) >= 0) dibujarBrazoD();
  void METAL_S;
}

/* Avisos propios de Torvrena: la hoja de la hachuela no atraviesa el suelo ni la cara, y el antebrazo no cruza la cara */
export function avisosPropios(R: Resuelto): { tipo: string; texto: string; grave: boolean }[] {
  const out: { tipo: string; texto: string; grave: boolean }[] = [];
  const { h, pose: P } = R;
  const cab = h.cabeza.f;
  const seg = (p: V, a: V, b: V) => {
    const vx = b[0] - a[0], vy = b[1] - a[1], l2 = vx * vx + vy * vy || 1;
    const k = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / l2));
    return Math.hypot(p[0] - (a[0] + vx * k), p[1] - (a[1] + vy * k));
  };
  const dAnte = seg(cab, h.antebrazoD.o, h.antebrazoD.f);
  if (dAnte < 5 && (P.z.brazoD ?? 0) >= 0) out.push({ tipo: "cara", texto: `el antebrazo pasa a ${dAnte.toFixed(1)} px de la cara`, grave: dAnte < 3 });
  if ((P.extra.arma ?? -1) > 0) {
    const m = h.antebrazoD.f, dx = h.arma.dir[0], dy = h.arma.dir[1], L = 15 * h.arma.l;
    const fin: V = [m[0] + dx * L, m[1] + dy * L];
    const hoja: V = [fin[0] - dy * 4.5 - dx * 2, fin[1] + dx * 4.5 - dy * 2];
    if (Math.hypot(hoja[0] - cab[0], hoja[1] - cab[1]) < 7) out.push({ tipo: "cara", texto: "la hoja pasa pegada a la cara", grave: true });
    const filo1: V = [fin[0] - dy * 9 + dx * 2, fin[1] + dx * 9 + dy * 2], filo2: V = [fin[0] - dy * 9 - dx * 8, fin[1] + dx * 9 - dy * 8];
    const bajo = Math.max(fin[1], filo1[1], filo2[1]) - OY;
    if (bajo > 2) out.push({ tipo: "suelo", texto: `la hoja atraviesa el suelo ${bajo.toFixed(0)} px`, grave: bajo > 4 });
  }
  return out;
}
