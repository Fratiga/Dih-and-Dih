/* Brawl: arte de cada personaje. Los que no tienen arte todavía se dibujan como figuras de prueba.
   Si existe arte/datos/<personaje>.json (lo guarda el editor aparte, tools/brawl-editor.cmd), manda sobre
   el arte por código: así lo que se dibuja y anima en el editor es lo que sale en el juego. */
import type { Golpe, Luchador } from "../sim/tipos.ts";
import * as torvrena from "./torvrena.ts";
import {
  CICLO_ANDAR, CICLO_CORRER, cazaCuerpo, cazaDetras, cazaEncima, dibujoAndar, dibujoCorrer, dibujoFrenar, dibujoReposo,
  dibujoCaza, dibujoFuerte, fuerteCuerpo, usarCarga, usarTiempo, fuerteDetras, fuerteEncima, manoCaza, marcas, usarArpones, usarPaleta, usarViento,
} from "./torvrena-fuerte.ts";
import type { Concepto } from "./torvrena-fuerte.ts";
import {
  anotarEstado, dibujoArranque, dibujoAsienta, dibujoAtrapada, dibujoDerrota, dibujoEntrada, dibujoGiro, dibujoRepertorio, dibujoSeGira,
  dibujoSeLevanta, dibujoTrasGiro, dibujoVictoria, estadoAnterior,
} from "./torvrena-repertorio.ts";
import type { Dibujo } from "./torvrena-repertorio.ts";
import { arteDeEsqueleto } from "./esqueleto.ts";
import { anotarEstadoC, dibujoAtrapadoC, dibujoCassius, dibujoDerrotaC, dibujoEntradaC, dibujoVictoriaC, usarMiedo } from "./cassius-repertorio.ts";
import type { DibujoC } from "./cassius-repertorio.ts";
import { conceptoDeFotograma } from "./cassius-disparo.ts";
import { cabezaCassius, ponchoCassius, secuaz, usarPaletaC, usarTiempoC, usarVientoC } from "./cassius-piezas.ts";
import type { Secuaz } from "./cassius-piezas.ts";
import { contornear, crearLienzos } from "./pixel.ts";
import { anotarEstadoH, conceptoDeFotogramaH, dibujoAtrapadoH, dibujoDerrotaH, dibujoEntradaH, dibujoHooey, dibujoVictoriaH, suavizarH } from "./hooey-repertorio.ts";
import type { DibujoH } from "./hooey-repertorio.ts";
import { caraHooey, masa, sombreroHooey } from "./hooey-piezas.ts";
import { laiaArte, nombreDibujoLaia, usarMomentoLaia } from "./laia-arte.ts";
import { eledarArte, nombreDibujoEledar, usarMomentoEledar } from "./eledar-arte.ts";
import { nombreDibujoRyn, rynArte, usarMomentoRyn } from "./ryn-arte.ts";
import { darianArte, nombreDibujoDarian, usarMomentoDarian } from "./darian-arte.ts";
import { CONTORNO } from "./torvrena-fuerte.ts";
import type { ArteDatos } from "./esqueleto.ts";

export interface ArtePersonaje {
  ANCHO: number; ALTO: number; OX: number; OY: number;
  dibujar(g: CanvasRenderingContext2D, l: Luchador, golpe: Golpe | null, tick: number, paleta: number): void;
  retrato(g: CanvasRenderingContext2D, paleta: number, tick: number): void;
  giro?(l: Luchador, golpe: Golpe | null): number;   // giro del cuerpo entero (volteretas), en radianes hacia delante
  // dibujos sin contorno por detrás (estelas) y por delante (polvo, grietas) del personaje ya contorneado
  detras?(g: CanvasRenderingContext2D, l: Luchador, golpe: Golpe | null, tick: number, paleta: number): void;
  encima?(g: CanvasRenderingContext2D, l: Luchador, golpe: Golpe | null, tick: number, paleta: number): void;
  mano?(l: Luchador): [number, number] | null;   // mano libre en este fotograma (de ella sale la cadena), relativa a los pies mirando a la derecha
}

/* Torvrena: el ataque fuerte ya está dibujado pose a pose (arte/torvrena-fuerte.ts); el resto del repertorio sigue
   con el arte anterior mientras se rehace */
const enFuerte = (l: Luchador) => l.estado === "ataque" && l.golpe === "fuerte";
/* el arpón de caza (salida de prueba del fuerte) también está dibujado en el estilo nuevo */
const enCaza = (l: Luchador) => l.estado === "ataque" && l.golpe === "esp_neutral_cadena";
/* Movimiento secundario (coletas, cola, falda): viento contrario a la velocidad del cuerpo, más un muelle que sigue lo
   que se movió el cuello entre los dos últimos fotogramas dibujados (marcas.cuello) y se apaga solo */
const muelles = new WeakMap<Luchador, { cuello: [number, number] | null; antes: [number, number] | null; lag: [number, number] }>();
/* tras dibujar a cada luchador se guarda dónde quedó su cuello (marcas es común a todos los dibujos) */
function anotarCuello(l: Luchador): void {
  const m = muelles.get(l) ?? { cuello: null, antes: null, lag: [0, 0] as [number, number] };
  m.antes = m.cuello;
  m.cuello = marcas.cuello ? [marcas.cuello[0], marcas.cuello[1]] : null;
  muelles.set(l, m);
}
function vientoDe(l: Luchador): [number, number] {
  const m = muelles.get(l) ?? { cuello: null, antes: null, lag: [0, 0] as [number, number] };
  if (m.cuello && m.antes) m.lag = [m.lag[0] * 0.6 + (m.cuello[0] - m.antes[0]) * 0.12, m.lag[1] * 0.6 + (m.cuello[1] - m.antes[1]) * 0.12];
  else m.lag = [m.lag[0] * 0.6, m.lag[1] * 0.6];
  muelles.set(l, m);
  const vx = ((l.vx + l.ix) / 100) * l.dir, vy = (l.vy + l.iy) / 100;
  const w: [number, number] = [-vx * 0.14 - m.lag[0], -vy * 0.1 - m.lag[1]];
  const n = Math.hypot(w[0], w[1]);
  return n > 1.2 ? [(w[0] / n) * 1.2, (w[1] / n) * 1.2] : w;
}

/* reposo y desplazamiento en el suelo, en el estilo nuevo (etapas 2 y 3 de docs/brawl/torvrena-animacion.md) */
const U = 100;
/* si llega al reposo desde la guardia del fuerte o del arpón de caza, la bocanada de humo de esa guardia sigue
   subiendo y se deshace, en vez de desaparecer de golpe */
const vieneDeGuardia = new WeakMap<Luchador, boolean>();
/* dónde empezó a andar o a correr: el ciclo de pasos va atado a la distancia recorrida desde ahí */
const arranque = new WeakMap<Luchador, { estado: string; x: number }>();
function recorrido(l: Luchador): number {
  let a = arranque.get(l);
  if (!a || a.estado !== l.estado) { a = { estado: l.estado, x: l.x }; arranque.set(l, a); }
  return ((l.x - a.x) / U) * l.dir;
}
const fase = (l: Luchador, ciclo: number, inicio: number): number => inicio + recorrido(l) / ciclo;
/* Inicio del ciclo de carrera: el pie cercano acaba de empujar atrás y el lejano viene por delante, como en el arranque
   y como al salir del giro (el pie que pivotó queda detrás) */
const INICIO_CARRERA = 0.29;
/* Momento de la partida, que pone el escenario antes de dibujar: la cuenta atrás (fotogramas que quedan) y el final
   (fotogramas desde el final, y quién ganó). Entrada, victoria y derrota se dibujan sobre lo que esté haciendo. */
let momento = { cuenta: 0, fin: -1, ganadores: [] as number[] };
export function usarMomento(m: { cuenta: number; fin: number; ganadores: number[] }): void { momento = m; usarMomentoLaia(m); usarMomentoEledar(m); usarMomentoDarian(m); usarMomentoRyn(m); }
function dibujoMomento(l: Luchador): Concepto | null {
  if (momento.cuenta > 0) {
    const t = 150 - momento.cuenta;   // la cuenta atrás dura 150 fotogramas
    return dibujoEntrada(t) ?? dibujoReposo(t - 88, false);
  }
  if (momento.fin >= 0 && l.estado !== "ko" && l.estado !== "fuera") {
    return momento.ganadores.includes(l.idx) ? dibujoVictoria(momento.fin) : dibujoDerrota(momento.fin);
  }
  return null;
}

/* un dibujo en espejo alrededor de los pies (la tumbada que cae hacia el otro lado) */
const ANCHO_LIENZO = 128;
function enEspejo(c: Concepto): Concepto {
  const espejar = (f?: (g: CanvasRenderingContext2D) => void) => f && ((g: CanvasRenderingContext2D) => { g.save(); g.translate(ANCHO_LIENZO, 0); g.scale(-1, 1); f(g); g.restore(); });
  return { ...c, cuerpo: espejar(c.cuerpo)!, fondo: espejar(c.fondo), efectos: espejar(c.efectos) };
}

/* giro sin carrera: cuándo cambió de lado por última vez (en ticks de la partida) */
let tickActual = 0;
const lados = new WeakMap<Luchador, { dir: number; desde: number }>();
function anotarLado(l: Luchador): void {
  const a = lados.get(l);
  if (!a) { lados.set(l, { dir: l.dir, desde: -99 }); return; }
  // al terminar el giro de la carrera ya se dio la vuelta (dibujoGiro): no se gira otra vez
  const trasGiro = estadoAnterior(l) === "girar" || (l.estado !== "girar" && ultimoEstado.get(l) === "girar");
  if (a.dir !== l.dir) { a.dir = l.dir; a.desde = (l.estado === "quieto" || l.estado === "caminar") && l.suelo >= 0 && !trasGiro ? tickActual : -99; }
}
const ultimoEstado = new WeakMap<Luchador, string>();
/* ticks desde que se dio la vuelta sin carrera (o -1 si no se está girando) */
const girando = (l: Luchador): number => { const a = lados.get(l); return a && tickActual - a.desde < 6 && (l.estado === "quieto" || l.estado === "caminar") ? tickActual - a.desde : -1; };
const conEspejo = (d: Dibujo): Concepto => (d.espejo ? enEspejo(d.c) : d.c);
/* frenazo: el l.t en que dejó de deslizar (para asentar el peso antes del reposo) */
const frenos = new WeakMap<Luchador, number>();

/* el dibujo nuevo que toca, o null si este estado sigue con el arte antiguo */
function dibujoNuevo(l: Luchador, golpe: Golpe | null = null): Concepto | null {
  if (l.estado !== "caminar" && l.estado !== "correr") arranque.delete(l);
  const mo = dibujoMomento(l);
  if (mo) return mo;
  if (l.suelo < 0 || !["quieto", "caminar", "correr", "girar"].includes(l.estado)) {
    const d = dibujoRepertorio(l, golpe);
    return d ? (d.espejo ? enEspejo(d.c) : d.c) : null;
  }
  if (l.estado !== "quieto") frenos.delete(l);
  const tg = girando(l);
  if (tg >= 0) return conEspejo(dibujoSeGira(tg));
  // atrapada en una trampa: no puede moverse mientras dura la marca (50 ticks); forcejea con el pie
  const trampa = l.marcas.find((m) => m.tipo === "atrapado");
  if (trampa && (l.estado === "quieto" || l.estado === "caminar")) return dibujoAtrapada(Math.max(0, 50 - trampa.t));
  switch (l.estado) {
    case "quieto": {
      // al soltar la carrera sigue deslizando un poco: frenazo hasta que casi para; luego asienta el peso
      const v = Math.abs(l.vx) / U;
      if (v > 1.9) { frenos.set(l, l.t + 1); return dibujoFrenar(Math.min(1, (v - 1.9) / 1.7)); }
      const f = frenos.get(l);
      if (f !== undefined && l.t - f < 5) return dibujoAsienta(l.t - f);
      const antes = estadoAnterior(l);
      if (l.t < 4 && (antes === "agachado" || antes === "aterrizaje")) return dibujoSeLevanta(l.t);
      if (l.t < 4 && antes === "girar") return dibujoTrasGiro(l.t);
      return dibujoReposo(l.t, vieneDeGuardia.get(l) ?? false);
    }
    case "caminar": return dibujoAndar(fase(l, CICLO_ANDAR, 0.25));
    // los primeros fotogramas, el arranque: de tres cuartos a perfil, con las piernas ya en el ciclo de carrera
    case "correr": return l.t < 6 ? dibujoArranque(recorrido(l), fase(l, CICLO_CORRER, INICIO_CARRERA)) : dibujoCorrer(fase(l, CICLO_CORRER, INICIO_CARRERA));
    case "girar": return conEspejo(dibujoGiro(l.t));
    default: return null;
  }
}
function capa(g: CanvasRenderingContext2D, c: Concepto, f: "fondo" | "efectos", paleta: number): void {
  const d = c[f];
  if (!d) return;
  usarPaleta(paleta);
  g.save(); g.translate(c.dx ?? 0, 0); d(g); g.restore();
}
const torvrenaArte: ArtePersonaje = {
  ...torvrena,
  dibujar(g, l, golpe, tick, paleta) {
    usarArpones(l.recursos.arpones ?? 0);
    tickActual = tick;
    usarTiempo(tick);
    anotarLado(l);
    anotarEstado(l);
    ultimoEstado.set(l, l.estado);
    usarViento(vientoDe(l));
    // cargando (mantiene el botón con el golpe detenido en su fotograma de carga): tiembla de esfuerzo, un píxel a cada
    // lado cada dos fotogramas, más fuerte cuanto más carga
    const cargando = l.estado === "ataque" && !!golpe?.carga && l.golpeT === golpe.carga.t && l.carga > 0;
    const temblor = cargando ? ((tick >> 1) & 1 ? 1 : -1) * (l.carga > golpe!.carga!.max / 2 ? 1.5 : 1) : 0;
    usarCarga(cargando ? l.carga : 0);
    g.save(); g.translate(Math.round(temblor), 0);
    if (enFuerte(l)) vieneDeGuardia.set(l, l.golpeT >= 40);
    else if (enCaza(l)) vieneDeGuardia.set(l, l.golpeT >= 20);
    else if (l.estado !== "quieto") vieneDeGuardia.set(l, false);
    const enMomento = momento.cuenta > 0 || momento.fin >= 0;
    if (enFuerte(l) && !enMomento) fuerteCuerpo(g, l.golpeT, paleta);
    else if (enCaza(l) && !enMomento) cazaCuerpo(g, l.golpeT, paleta);
    else {
      const c = dibujoNuevo(l, golpe);
      if (c) { usarPaleta(paleta); g.save(); g.translate(c.dx ?? 0, 0); c.cuerpo(g); g.restore(); }
      else torvrena.dibujar(g, l, golpe, tick, paleta);
    }
    g.restore();
    anotarCuello(l);
  },
  detras(g, l, _golpe, _tick, paleta) {
    const enMomento = momento.cuenta > 0 || momento.fin >= 0;
    if (enFuerte(l) && !enMomento) fuerteDetras(g, l.golpeT, paleta);
    else if (enCaza(l) && !enMomento) cazaDetras(g, l.golpeT, paleta);
    else { const c = dibujoNuevo(l, _golpe); if (c) capa(g, c, "fondo", paleta); }
  },
  encima(g, l, _golpe, _tick, paleta) {
    const enMomento = momento.cuenta > 0 || momento.fin >= 0;
    if (enFuerte(l) && !enMomento) fuerteEncima(g, l.golpeT, paleta);
    else if (enCaza(l) && !enMomento) cazaEncima(g, l.golpeT, paleta);
    else { const c = dibujoNuevo(l, _golpe); if (c) capa(g, c, "efectos", paleta); }
  },
  // giro del cuerpo entero (volteretas): el del dibujo nuevo si lo hay; si no, el del arte antiguo
  giro(l, golpe) {
    if (enFuerte(l) || enCaza(l)) return 0;
    const d = dibujoRepertorio(l, golpe);
    return d ? d.giro ?? 0 : torvrena.giro(l, golpe);
  },
  // la mano libre, de la que sale la cadena del arpón o la cuerda de la escalada
  mano(l) {
    if (enCaza(l)) return manoCaza(l.golpeT);
    if (l.ancla || l.golpe === "esp_arriba" || l.marcas.length) { const c = dibujoNuevo(l); if (c?.mano) return c.mano; }
    return l.estado === "quieto" && l.suelo >= 0 ? [8, -29] : null;
  },
};

/* ---------- Cassius (arte/cassius-repertorio.ts, arte/cassius-disparo.ts, arte/cassius-piezas.ts) ---------- */
/* El dibujo de cada luchador se calcula una vez por fotograma (dibujar) y lo reutilizan las capas de detrás y de
   encima, que necesitan las marcas del cuerpo (punta del cigarro, de la ballesta, boca) */
const dibujosC = new WeakMap<Luchador, { c: Concepto; giro: number; espejo: boolean; tick: number; m: string }>();
function dibujoDeCassius(l: Luchador, golpe: Golpe | null, tick: number): { c: Concepto; giro: number; espejo: boolean } | null {
  const ya = dibujosC.get(l);
  // la clave lleva el momento: en la entrada, la victoria y la derrota la simulación está parada y el tick no avanza
  const m = `${momento.cuenta}/${momento.fin}`;
  if (ya && ya.tick === tick && ya.m === m) return ya;
  let d: DibujoC | null = null;
  const enMomento = momento.cuenta > 0 || (momento.fin >= 0 && l.estado !== "ko" && l.estado !== "fuera");
  if (momento.cuenta > 0) d = dibujoEntradaC(150 - momento.cuenta);
  else if (enMomento) d = momento.ganadores.includes(l.idx) ? dibujoVictoriaC(momento.fin) : dibujoDerrotaC(momento.fin);
  if (!d) {
    if (l.estado !== "caminar" && l.estado !== "correr") arranque.delete(l);
    const trampa = l.marcas.find((m) => m.tipo === "atrapado");
    if (trampa && (l.estado === "quieto" || l.estado === "caminar")) d = dibujoAtrapadoC(Math.max(0, 50 - trampa.t));
    else d = dibujoCassius(l, golpe, (ciclo) => fase(l, ciclo, 0.25));
  }
  if (!d) return null;
  const c = conceptoDeFotograma(d.f);
  const r = { c: d.espejo ? enEspejo(c) : c, giro: d.giro ?? 0, espejo: !!d.espejo, tick, m };
  dibujosC.set(l, r);
  return r;
}
/* ¿Tiene miedo? Con el rival encima o con poco coraje se le nota (el reposo de dos caras) */
const rivales: { lista: Luchador[] } = { lista: [] };
/* El nivel de coraje que se le ve: 0 alto (600 o más), 1 medio, 2 bajo (menos de 300), 3 agotado (pánico). Con el rival
   encima, uno peor (sim/kits.ts, el coraje) */
usarMiedo((l) => {
  const c = l.recursos.coraje ?? 1000;
  let n = l.recursos.panico ? 3 : c < 300 ? 2 : c < 600 ? 1 : 0;
  if (n < 3 && rivales.lista.some((o) => o !== l && o.estado !== "ko" && o.estado !== "fuera" && Math.abs(o.x - l.x) < 50 * U && Math.abs(o.y - l.y) < 40 * U)) n++;
  return n;
});
export function usarRivales(ls: Luchador[]): void { rivales.lista = ls; }
const SECUACES: Secuaz[] = ["billy", "voss", "victor"];
let lienzoSecuaz: ReturnType<typeof crearLienzos> | null = null;
const cassiusArte: ArtePersonaje = {
  ANCHO: 128, ALTO: 112, OX: 64, OY: 104,
  dibujar(g, l, golpe, tick, paleta) {
    anotarEstadoC(l);
    usarPaletaC(paleta);
    usarTiempoC(tick);
    const vh = vientoDe(l);
    usarVientoC([vh[0] * 0.8, vh[1] * 0.5]);
    const d = dibujoDeCassius(l, golpe, tick);
    if (!d) return;
    g.save(); g.translate(d.c.dx ?? 0, 0); d.c.cuerpo(g); g.restore();
    anotarCuello(l);   // el muelle del poncho: lo que se movió el cuello entre este dibujo y el anterior
  },
  detras(g, l, golpe, tick, paleta) {
    const d = dibujoDeCassius(l, golpe, tick);
    if (d) { usarPaletaC(paleta); capa(g, d.c, "fondo", paleta); }
  },
  encima(g, l, golpe, tick, paleta) {
    const d = dibujoDeCassius(l, golpe, tick);
    if (d) { usarPaletaC(paleta); capa(g, d.c, "efectos", paleta); }
    // «¡Cúbreme!»: uno de su banda se planta delante
    if (l.estado === "ataque" && l.golpe === "esp_abajo") {
      const t = l.golpeT, k = t < 2 ? 0 : t < 5 ? (t - 1) / 4 : t < 24 ? 1 : Math.max(0, 1 - (t - 24) / 5);
      // con su contorno, como cualquier luchador, y un poco por delante de él (Cassius retrocede)
      const lz = lienzoSecuaz ??= crearLienzos(128, 112);
      lz.ga.clearRect(0, 0, 128, 112);
      secuaz(lz.ga, SECUACES[l.golpeN % 3], [64 + 24, 104], 1, !l.marcas.some((m) => m.tipo === "cubierto") && t > 4);
      g.save(); g.globalAlpha = k; contornear(lz, g, CONTORNO); g.restore();
    }
  },
  retrato(g, paleta) {
    usarPaletaC(paleta);
    const lz = crearLienzos(32, 32);
    ponchoCassius(lz.ga, [15, 27], [15, 44], { frente: 0.8 });
    cabezaCassius(lz.ga, [14, 21], -0.08, { boca: "sonrisa", cigarro: 12 });
    contornear(lz, g, CONTORNO);
  },
  giro(l, golpe) { return dibujoDeCassius(l, golpe, tickActual)?.giro ?? 0; },
  mano() { return null; },
};

/* ---------- Hooey (arte/hooey-repertorio.ts, arte/hooey-martillazo.ts, arte/hooey-piezas.ts) ---------- */
const dibujosH = new WeakMap<Luchador, { c: Concepto; giro: number; espejo: boolean; tick: number; m: string }>();
function dibujoDeHooey(l: Luchador, golpe: Golpe | null, tick: number): { c: Concepto; giro: number; espejo: boolean } | null {
  const ya = dibujosH.get(l);
  // la clave lleva el momento: en la entrada, la victoria y la derrota la simulación está parada y el tick no avanza
  const m = `${momento.cuenta}/${momento.fin}`;
  if (ya && ya.tick === tick && ya.m === m) return ya;
  let d: DibujoH | null = null;
  const enMomento = momento.cuenta > 0 || (momento.fin >= 0 && l.estado !== "ko" && l.estado !== "fuera");
  if (momento.cuenta > 0) d = dibujoEntradaH(150 - momento.cuenta);
  else if (enMomento) d = momento.ganadores.includes(l.idx) ? dibujoVictoriaH(momento.fin) : dibujoDerrotaH(momento.fin);
  if (!d) {
    if (l.estado !== "caminar" && l.estado !== "correr") arranque.delete(l);
    const trampa = l.marcas.find((m) => m.tipo === "atrapado");
    if (trampa && (l.estado === "quieto" || l.estado === "caminar")) d = dibujoAtrapadoH(Math.max(0, 50 - trampa.t));
    else d = suavizarH(l, dibujoHooey(l, golpe, (ciclo) => fase(l, ciclo, 0.25)));
  }
  if (!d) return null;
  const c = conceptoDeFotogramaH(d.f);
  const r = { c: d.espejo ? enEspejo(c) : c, giro: d.giro ?? 0, espejo: !!d.espejo, tick, m };
  dibujosH.set(l, r);
  return r;
}
/* Lo que se ve de la furia y de la Magia salvaje (sim/kits.ts), encima del cuerpo: el vapor de la furia, el anillo del
   escudo necrótico, las espinas, las luces que lo protegen y las enredaderas a sus pies */
function magiaHooey(g: CanvasRenderingContext2D, l: Luchador, tick: number): void {
  const R = l.recursos, furia = (R.enFuria ?? 0) > 0, m = furia || (R.magiaT ?? 0) > 0 ? R.magia ?? 0 : 0;
  const cx = 64, pie = 104;
  if (furia) {
    for (let i = 0; i < 3; i++) {
      const k = ((tick + i * 9) % 27) / 27, x = cx + 2 + Math.sin(tick / 7 + i * 2) * 4, y = pie - 52 - k * 16;
      g.globalAlpha = 0.6 * (1 - k); g.fillStyle = "#ff8a6a"; g.fillRect(Math.round(x), Math.round(y), 2, 2); g.globalAlpha = 1;
    }
  }
  if ((R.escudo ?? 0) > 0) {
    g.strokeStyle = "#8a5acb"; g.globalAlpha = 0.55; g.lineWidth = 1;
    g.beginPath(); g.ellipse(cx, pie - 24, 22, 28, 0, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
  }
  if (m === 5) for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, x = cx + Math.cos(a) * 17, y = pie - 22 + Math.sin(a) * 20;
    g.fillStyle = "#d8f0a0"; g.fillRect(Math.round(x), Math.round(y), 1, 2); g.fillRect(Math.round(x + Math.cos(a) * 2), Math.round(y + Math.sin(a) * 2), 1, 1);
  }
  if (m === 6) for (let i = 0; i < 4; i++) {
    const a = tick / 14 + (i * Math.PI) / 2, x = cx + Math.cos(a) * 20, y = pie - 28 + Math.sin(a) * 8;
    g.fillStyle = "#fff6c8"; g.fillRect(Math.round(x) - 1, Math.round(y), 3, 1); g.fillRect(Math.round(x), Math.round(y) - 1, 1, 3);
  }
  if (m === 7) for (let i = 0; i < 6; i++) {
    const x = cx - 26 + i * 10 + ((i * 7) % 3), h = 3 + ((tick >> 3) + i) % 3;
    g.fillStyle = "#3f9a42"; g.fillRect(x, pie - h, 1, h); g.fillStyle = "#f29ad8"; g.fillRect(x - 1, pie - h - 1, 2, 2);
  }
}
const hooeyArte: ArtePersonaje = {
  ANCHO: 128, ALTO: 112, OX: 64, OY: 104,
  dibujar(g, l, golpe, tick) {
    tickActual = tick;
    anotarEstadoH(l);
    const d = dibujoDeHooey(l, golpe, tick);
    if (!d) return;
    g.save(); g.translate(d.c.dx ?? 0, 0); d.c.cuerpo(g); g.restore();
  },
  detras(g, l, golpe, tick, paleta) {
    const d = dibujoDeHooey(l, golpe, tick);
    if (d) capa(g, d.c, "fondo", paleta);
  },
  encima(g, l, golpe, tick, paleta) {
    const d = dibujoDeHooey(l, golpe, tick);
    if (d) capa(g, d.c, "efectos", paleta);
    magiaHooey(g, l, tick);
  },
  retrato(g) {
    const lz = crearLienzos(32, 32);
    masa(lz.ga, [{ c: [15, 30], rx: 13, ry: 10, ang: 0 }, { c: [14, 23], rx: 10.5, ry: 8, ang: 0 }, { c: [21, 22], rx: 5.6, ry: 4.2, ang: 0 }]);
    caraHooey(lz.ga, [14, 23], 0, {});
    sombreroHooey(lz.ga, [13, 15.5], -0.14, [0, 0]);
    contornear(lz, g, CONTORNO);
  },
  giro(l, golpe) { return dibujoDeHooey(l, golpe, tickActual)?.giro ?? 0; },
  mano() { return null; },
};

export const ARTE: Record<string, ArtePersonaje> = { torvrena: torvrenaArte, cassius: cassiusArte, hooey: hooeyArte, laia: laiaArte, eledar: eledarArte, darian: darianArte, ryn: rynArte };

/* Para revisar (grabador y hoja de evaluación): el nombre del dibujo de Torvrena que se ve en este fotograma */
export function nombreDibujo(l: Luchador, golpe: Golpe | null): string {
  if (l.pj === "cassius") return dibujosC.get(l)?.c.nombre ?? "";
  if (l.pj === "hooey") return dibujosH.get(l)?.c.nombre ?? "";
  if (l.pj === "laia") return nombreDibujoLaia(l);
  if (l.pj === "eledar") return nombreDibujoEledar(l);
  if (l.pj === "ryn") return nombreDibujoRyn(l);
  if (l.pj === "darian") return nombreDibujoDarian(l);
  if (l.pj !== "torvrena") return "";
  if (enFuerte(l)) return dibujoFuerte(l.golpeT).nombre.replace(/^\d\. /, "");
  if (enCaza(l)) return dibujoCaza(l.golpeT).nombre;
  return dibujoNuevo(l, golpe)?.nombre ?? "(arte antiguo)";
}

const DATOS = import.meta.glob("./datos/*.json", { eager: true, import: "default" }) as Record<string, ArteDatos>;
for (const d of Object.values(DATOS)) if (d && d.version === 1 && d.id) ARTE[d.id] = arteDeEsqueleto(d);
