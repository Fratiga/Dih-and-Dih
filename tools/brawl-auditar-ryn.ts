/* Brawl: auditoría de continuidad de Ryn, sin dibujar. Juega cada animación en la simulación real, tick a tick, y
   mide en la pose que elige el juego (arte/ryn-arte.ts: inercia y transiciones incluidas) cuánto salta cada pieza del
   cuerpo de un tick al siguiente (manos, codos, cabeza, cuello, cadera, rodillas, pies, punta de la daga y laúd) y
   cuánto tiempo se queda el cuerpo congelado (el pelo no cuenta: se mueve siempre).
   Las mediciones sirven para encontrar paradas y saltos; no son el objetivo (docs/brawl/control-de-calidad.md).
   Desde la raíz: node tools/brawl-auditar-ryn.ts [filtro] [--detalle] */
import { Partida } from "../app/src/brawl/sim/partida.ts";
import { B } from "../app/src/brawl/sim/tipos.ts";
import type { IdGolpe, Luchador } from "../app/src/brawl/sim/tipos.ts";
import { U } from "../app/src/brawl/sim/cfg.ts";
import { MANIQUI_LIGERO } from "../app/src/brawl/datos/maniquies.ts";
import { RYN } from "../app/src/brawl/datos/personajes/ryn.ts";
import { DUEL_PRUEBA } from "../app/src/brawl/datos/escenarios.ts";
import { elegirDibujoRyn, usarMomentoRyn } from "../app/src/brawl/arte/ryn-arte.ts";
import { anotarEstadoR } from "../app/src/brawl/arte/ryn-repertorio.ts";
import type { PoseR } from "../app/src/brawl/arte/ryn-orden.ts";
import { ESTATURA, marcasR, pintarPoseR } from "../app/src/brawl/arte/ryn-orden.ts";
import { DEPURA_FALDA } from "../app/src/brawl/arte/ryn-piezas.ts";

/* La falda: píxeles de pierna que quedan a la vista por encima del bajo (la pierna que atraviesa la tela) */
const LW = 128, LH = 112;
function piernaFuera(p: PoseR): number {
  const capa = new Uint8Array(LW * LH);
  const g = {
    fillStyle: "", save() {}, restore() {}, translate() {}, scale() {}, beginPath() {}, fill() {}, stroke() {}, moveTo() {}, lineTo() {}, arc() {}, closePath() {},
    fillRect(x: number, y: number, w: number, h: number) {
      const v = DEPURA_FALDA.capa ? 1 : 2;
      for (let yy = Math.max(0, Math.round(y)); yy < Math.min(LH, Math.round(y + h)); yy++)
        for (let xx = Math.max(0, Math.round(x)); xx < Math.min(LW, Math.round(x + w)); xx++) capa[yy * LW + xx] = v;
    },
  } as unknown as CanvasRenderingContext2D;
  DEPURA_FALDA.bajo = [];
  pintarPoseR(g, p, marcasR());
  const b = DEPURA_FALDA.bajo;
  if (!b.length) return 0;
  const x0 = Math.min(...b.map((q) => q[0])), x1 = Math.max(...b.map((q) => q[0]));
  let n = 0;
  for (let y = 0; y < LH; y++) for (let x = Math.ceil(x0); x <= x1; x++) {
    if (capa[y * LW + x] !== 1) continue;
    let q = b[0], d = Infinity;
    for (const c of b) if (Math.abs(c[0] - x) < d) { d = Math.abs(c[0] - x); q = c; }
    if (y < q[1] - 1) n++;
  }
  return n;
}

const FILTRO = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? "";
const DETALLE = process.argv.includes("--detalle");
const { IZQ, DER, ARR, ABA, LIG, MED, FUE, SAL, AGA, BUR } = B as Record<string, number>;
const CORRER = 2048;

type P2 = [number, number];
/* Las piezas del cuerpo, en píxeles del juego (la pose se dibuja encogida por la estatura) */
function piezas(p: PoseR, espejo: boolean): Record<string, P2> {
  const e = (v: P2): P2 => [v[0] * ESTATURA * (espejo ? -1 : 1), v[1] * ESTATURA];
  const r: Record<string, P2> = {
    cabeza: e(p.cab), cuello: e(p.N), cadera: e(p.C),
    manoCerca: e(p.bD.m), codoCerca: e(p.bD.c), manoLejos: e(p.bL.m), codoLejos: e(p.bL.c),
    rodillaLejos: e(p.pL[1]), rodillaCerca: e(p.pD[1]), pieLejos: e(p.pL[2]), pieCerca: e(p.pD[2]),
  };
  if (p.daga) { const m = p.daga.mano === "D" ? p.bD.m : p.bL.m, a = (p.daga.ang * Math.PI) / 180; r.daga = e([m[0] + Math.cos(a) * 8.7, m[1] + Math.sin(a) * 8.7]); }
  if (p.laud) r.laud = e(p.laud.p);
  return r;
}

interface Tick { t: number; dibujo: string; estado: string; pz: Record<string, P2> | null; giro: number; espejo: boolean; falda: number }
interface Informe { nombre: string; ticks: number; maxSalto: number; donde: string; saltos: string[]; congelado: number; dondeCongelado: string; movidos: number; falda: number; dondeFalda: string }

function auditar(nombre: string, guion: (p: Partida, c: Luchador, r: Luchador, t: number) => [number, number] | null, preparar?: (p: Partida, c: Luchador, r: Luchador) => void, momentos?: (t: number) => { cuenta: number; fin: number; ganadores: number[] }): Informe {
  const p = new Partida({ escenario: DUEL_PRUEBA, jugadores: [{ pj: RYN, equipo: 0 }, { pj: MANIQUI_LIGERO, equipo: 1 }], vidas: 9, tiempo: 0, fuegoAmigo: false, semilla: 5 });
  p.paso([0, 0]);
  const [c, r] = p.luchadores;
  c.x = 260 * U; c.dir = 1; r.x = 420 * U; r.dir = -1;
  for (let i = 0; i < 30; i++) p.paso([0, 0]);
  preparar?.(p, c, r);
  const ticks: Tick[] = [];
  for (let t = 0; t < 900; t++) {
    usarMomentoRyn(momentos ? momentos(t) : { cuenta: 0, fin: -1, ganadores: [] });
    anotarEstadoR(c);
    const d = elegirDibujoRyn(c, p.golpeDe(c), p.tick);
    const pose = d?.f.pose;
    ticks.push({ t, dibujo: pose?.nombre ?? "-", estado: c.estado + (c.golpe ? ":" + c.golpe : ""), pz: pose && !pose.oculto ? piezas(pose, !!d?.espejo) : null, giro: d?.giro ?? 0, espejo: !!d?.espejo, falda: pose && !pose.oculto ? piernaFuera(pose) : 0 });
    const ent = guion(p, c, r, t);
    if (!ent) break;
    p.paso(ent);
  }
  // saltos y congelados
  // congelado: ticks seguidos en que ninguna pieza se aparta medio píxel de donde estaba la última vez que se movió
  // (un movimiento lento, de un píxel cada varios ticks, no cuenta como congelado)
  let maxSalto = 0, donde = "", congelado = 0, run = 0, dondeCongelado = "", movidos = 0;
  let ref: Record<string, P2> | null = null;
  const saltos: string[] = [];
  for (let i = 1; i < ticks.length; i++) {
    const a = ticks[i - 1], b = ticks[i];
    if (!a.pz || !b.pz) { run = 0; ref = null; continue; }
    let m = 0, pieza = "";
    for (const k of Object.keys(b.pz)) {
      if (!a.pz[k]) continue;
      const dd = Math.hypot(b.pz[k][0] - a.pz[k][0], b.pz[k][1] - a.pz[k][1]);
      if (dd > m) { m = dd; pieza = k; }
    }
    if (m > maxSalto) { maxSalto = m; donde = `t${b.t} ${pieza}: «${a.dibujo}» → «${b.dibujo}» (${b.estado})`; }
    if (m > 6) saltos.push(`t${b.t} ${pieza} ${m.toFixed(1)} px: «${a.dibujo}» → «${b.dibujo}» (${b.estado})`);
    if (!ref) ref = a.pz;
    let lejos = 0;
    for (const k of Object.keys(b.pz)) if (ref[k]) lejos = Math.max(lejos, Math.hypot(b.pz[k][0] - ref[k][0], b.pz[k][1] - ref[k][1]));
    if (lejos < 0.5) { run++; if (run > congelado) { congelado = run; dondeCongelado = `t${b.t - run + 1}-${b.t} «${b.dibujo}» (${b.estado})`; } }
    else { run = 0; movidos++; ref = b.pz; }
  }
  const conFalda = ticks.filter((k) => k.falda > 0);
  const peor = conFalda.sort((a, b) => b.falda - a.falda)[0];
  return { nombre, ticks: ticks.length, maxSalto, donde, saltos, congelado, dondeCongelado, movidos: ticks.length > 1 ? movidos / (ticks.length - 1) : 0,
    falda: conFalda.length, dondeFalda: peor ? `t${peor.t} ${peor.falda} px «${peor.dibujo}» (${peor.estado})` : "" };
}

/* ---------- Guiones ---------- */
const hasta = (n: number, ent: (t: number) => number = () => 0) => (_p: Partida, _c: Luchador, _r: Luchador, t: number): [number, number] | null => (t < n ? [ent(t), 0] : null);
/* un golpe forzado tras 20 ticks de guardia, y 30 ticks más después de volver a la guardia */
function golpe(id: IdGolpe, aire = false, prep?: (p: Partida, c: Luchador, r: Luchador) => void) {
  let empezo = false, fin = -1;
  return auditar(id + (aire ? " (aire)" : ""), (p, c, _r, t) => {
    if (t === 20) { if (aire) { c.y -= 200 * U; c.vy = -3 * U; c.suelo = -1; c.estado = "aire"; } p.forzarGolpe(c, id); }
    if (c.estado === "ataque" && c.golpe === id) empezo = true;
    else if (empezo && fin < 0) fin = t;
    if (fin >= 0 && t > fin + 30) return null;
    return t < 400 ? [0, 0] : null;
  }, prep);
}

const informes: Informe[] = [];
const caso = (n: string, f: () => Informe) => { if (!FILTRO || n.includes(FILTRO)) informes.push(f()); };

caso("reposo", () => auditar("reposo (360)", hasta(360)));
caso("andar", () => auditar("guardia → andar → parar", hasta(170, (t) => (t >= 20 && t < 130 ? DER : 0))));
caso("correr", () => auditar("guardia → correr → girar → parar", hasta(200, (t) => (t >= 20 && t < 90 ? DER | CORRER : t >= 90 && t < 140 ? IZQ | CORRER : 0))));
caso("girar", () => auditar("andar → girar andando", hasta(120, (t) => (t < 40 ? DER : t < 90 ? IZQ : 0))));
caso("agachar", () => auditar("guardia → agachada → guardia", hasta(90, (t) => (t >= 15 && t < 55 ? ABA : 0))));
caso("salto", () => auditar("salto → aterrizaje", hasta(110, (t) => (t >= 10 && t < 22 ? SAL : 0))));
caso("salto corto", () => auditar("salto corto", hasta(90, (t) => (t === 10 ? SAL : 0))));
caso("doble salto", () => auditar("doble salto", hasta(140, (t) => ((t >= 10 && t < 16) || (t >= 30 && t < 36) ? SAL : 0))));
caso("caida rapida", () => auditar("salto → caída rápida", hasta(110, (t) => (t >= 10 && t < 20 ? SAL : t >= 40 && t < 80 ? ABA : 0))));
for (const id of ["ligero", "medio", "fuerte", "ligero_abajo", "medio_abajo", "fuerte_abajo", "ligero_arriba", "medio_arriba", "antiaereo", "carrera",
  "esp_neutral", "esp_lado", "esp_abajo", "esp_k_ballesta", "esp_k_clic", "burla", "definitiva", "agarre"] as IdGolpe[]) caso(id, () => golpe(id));
for (const id of ["aire_neutro", "aire_adelante", "aire_atras", "aire_arriba", "aire_abajo", "aire_neutro_l", "aire_adelante_f", "aire_abajo_f", "esp_lado_aire", "esp_neutral_aire", "esp_arriba"] as IdGolpe[]) caso(id, () => golpe(id, true));
// las órdenes con cada dirección (la palabra sale en el tick 16 del golpe)
for (const [n, dir] of [["orden fuera", DER], ["orden ven", IZQ], ["orden suelo", ABA], ["orden alto", 0]] as [string, number][]) {
  caso(n, () => { let empezo = false, fin = -1; return auditar(n, (p, c, _r, t) => {
    if (t === 20) p.forzarGolpe(c, "esp_lado");
    if (c.estado === "ataque") empezo = true; else if (empezo && fin < 0) fin = t;
    if (fin >= 0 && t > fin + 30) return null;
    return [t > 20 && t < 40 ? dir : 0, 0];
  }); });
}
// agarres: se agarra al maniquí pegado y se lanza
for (const [n, dir] of [["lanzar adelante", DER], ["lanzar atras", IZQ], ["lanzar arriba", ARR], ["lanzar abajo", ABA], ["persona encantadora", LIG | MED]] as [string, number][]) {
  caso(n, () => auditar(n, hasta(130, (t) => (t === 10 ? AGA : t === 30 ? dir : 0)), (_p, c, r) => { r.x = c.x + 22 * U; }));
}
// reacciones: un golpe flojo, uno fuerte que la despide y uno por la espalda
caso("golpe flojo", () => auditar("golpeada (flojo)", hasta(90), (p, c, r) => { p.golpear(r, c, { dano: 3, angulo: 40, base: 3, escala: 0.1 }); }));
caso("golpe fuerte", () => auditar("despedida → tumbada → se levanta", hasta(260), (p, c, r) => { c.porcentaje = 120; p.golpear(r, c, { dano: 12, angulo: 50, base: 8, escala: 1 }); }));
caso("guardia", () => auditar("guardia y encaja", hasta(80, (t) => (t >= 5 && t < 60 ? B.BLO : 0)), (p, c, r) => { void p; void c; void r; }));
// momentos de la partida
caso("entrada", () => auditar("entrada (cuenta atrás)", hasta(150), undefined, (t) => ({ cuenta: Math.max(0, 150 - t), fin: -1, ganadores: [] })));
caso("victoria", () => auditar("victoria", hasta(150), undefined, (t) => ({ cuenta: 0, fin: t, ganadores: [0] })));
caso("derrota", () => auditar("derrota", hasta(150), undefined, (t) => ({ cuenta: 0, fin: t, ganadores: [1] })));

/* ---------- Informe ---------- */
informes.sort((a, b) => b.maxSalto - a.maxSalto);
const fmt = (n: number) => n.toFixed(1).padStart(5);
console.log("salto máx (px) · ticks congelados seguidos · % de ticks con movimiento · ticks con la pierna atravesando la falda · animación");
for (const i of informes) {
  console.log(`${fmt(i.maxSalto)}  ${String(i.congelado).padStart(3)}  ${String(Math.round(i.movidos * 100)).padStart(3)} %  ${String(i.falda).padStart(3)}  ${i.nombre}` + (i.falda ? `   [falda: ${i.dondeFalda}]` : ""));
  if (DETALLE) {
    console.log(`        salto mayor: ${i.donde}`);
    if (i.congelado >= 6) console.log(`        congelado: ${i.dondeCongelado}`);
    for (const s of i.saltos.slice(0, process.argv.includes("--todos") ? 999 : 8)) console.log(`        · ${s}`);
  }
}
const todos = informes.reduce((a, i) => a + i.ticks, 0), mov = informes.reduce((a, i) => a + i.movidos * (i.ticks - 1), 0);
console.log(`\n${informes.length} animaciones · ${todos} ticks · con movimiento del cuerpo: ${Math.round((mov / todos) * 100)} % · saltos de más de 6 px: ${informes.reduce((a, i) => a + i.saltos.length, 0)} · ticks con la pierna atravesando la falda: ${informes.reduce((a, i) => a + i.falda, 0)}`);
