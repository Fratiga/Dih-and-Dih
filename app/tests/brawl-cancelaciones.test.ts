/* Pruebas del búfer de acciones y de las ventanas de cancelación (docs/brawl/cancelaciones.md).
   Usan copias del maniquí ligero con ventanas de ensayo: ningún personaje real tiene cadenas todavía.
   Desde app/: node tests/brawl-cancelaciones.test.ts */
import { Partida } from "../src/brawl/sim/partida.ts";
import { B } from "../src/brawl/sim/tipos.ts";
import type { DefPersonaje, Entrada, Golpe, Luchador, VentanaCancelacion } from "../src/brawl/sim/tipos.ts";
import { CFG, U } from "../src/brawl/sim/cfg.ts";
import { MANIQUI_LIGERO } from "../src/brawl/datos/maniquies.ts";
import { DUEL_PRUEBA } from "../src/brawl/datos/escenarios.ts";

let fallos = 0, ok = 0;
const afirma = (c: boolean, m: string) => { if (c) ok++; else { fallos++; console.log("FALLA:", m); } };

/* Un maniquí con ventanas de ensayo en algunos golpes y reglas de cadena propias */
function conVentanas(v: Partial<Record<string, VentanaCancelacion[]>>, extra: Partial<Record<string, Partial<Golpe>>> = {}, cadenas?: DefPersonaje["cadenas"]): DefPersonaje {
  const d = structuredClone(MANIQUI_LIGERO) as DefPersonaje;
  const golpes = d.golpes as Record<string, Golpe>;
  for (const [id, vs] of Object.entries(v)) golpes[id] = { ...golpes[id], cancelar: vs };
  for (const [id, e] of Object.entries(extra)) golpes[id] = { ...golpes[id], ...e };
  if (cadenas) d.cadenas = cadenas;
  return d;
}
function partida(pj1: DefPersonaje = MANIQUI_LIGERO, pj2: DefPersonaje = MANIQUI_LIGERO): Partida {
  return new Partida({ escenario: DUEL_PRUEBA, jugadores: [{ pj: pj1, equipo: 0 }, { pj: pj2, equipo: 1 }], vidas: 3, tiempo: 0, fuegoAmigo: false, semilla: 7 });
}
function poner(l: Luchador, x: number, dir: 1 | -1 = 1): void {
  l.x = x * U; l.y = 250 * U; l.suelo = 0; l.dir = dir; l.vx = l.vy = l.ix = l.iy = 0; l.estado = "quieto"; l.t = 0;
}
/* Prepara una partida con P1 en x1 y P2 en x2 mirándose, quietos */
function preparar(pj1?: DefPersonaje, x1 = 260, x2 = 280, pj2?: DefPersonaje): { p: Partida; a: Luchador; d: Luchador } {
  const p = partida(pj1, pj2);
  p.paso([0, 0]);
  const [a, d] = p.luchadores;
  poner(a, x1, 1); poner(d, x2, -1);
  for (let i = 0; i < 3; i++) p.paso([0, 0]);
  return { p, a, d };
}
/* Avanza tick a tick con las entradas de cada tick y devuelve lo que fue haciendo P1 */
type Foto = { estado: string; golpe: string | null; golpeT: number; pausa: number };
function avanzar(p: Partida, n: number, ent: (i: number, a: Luchador) => Entrada[]): Foto[] {
  const a = p.luchadores[0], fotos: Foto[] = [];
  for (let i = 0; i < n; i++) { p.paso(ent(i, a)); fotos.push({ estado: a.estado, golpe: a.golpe, golpeT: a.golpeT, pausa: a.pausa }); }
  return fotos;
}
const sim = p => p as unknown as { pulsado(l: Luchador, b: number): boolean };

/* ---------- Etapa 1: búfer de acciones ---------- */

// 1.1 El búfer no caduca durante la pausa de impacto
{
  const { p, a } = preparar();
  let pulsadoEnPausa = false, relojAlPulsar = -1, relojAlSalir = -1, sigueGuardado = false, pausaVista = 0;
  for (let i = 0; i < 60; i++) {
    let e: Entrada = i === 0 ? B.MED : 0;
    if (a.pausa > 0 && !pulsadoEnPausa) { e = B.LIG; pulsadoEnPausa = true; }
    p.paso([e, 0]);
    if (pulsadoEnPausa && relojAlPulsar < 0) relojAlPulsar = a.reloj;
    pausaVista = Math.max(pausaVista, a.pausa);
    if (pulsadoEnPausa && a.pausa === 0 && relojAlSalir < 0) { relojAlSalir = a.reloj; sigueGuardado = sim(p).pulsado(a, B.LIG); }
  }
  afirma(pulsadoEnPausa && pausaVista > 0, "el medio acierta y provoca una pausa de impacto");
  afirma(relojAlSalir === relojAlPulsar, `el reloj propio no avanza en la pausa (${relojAlPulsar} → ${relojAlSalir})`);
  afirma(sigueGuardado, "lo pulsado al empezar la pausa sigue guardado cuando termina");
}

// el Medio de estas pruebas no toca a nadie: dura FALLO_RECUPERACION ticks más (golpe fallado)
const F = CFG.FALLO_RECUPERACION;

// 1.2 Gana la última pulsación (antes ganaba siempre Fuerte)
{
  const { p } = preparar(undefined, 260, 460);
  const f = avanzar(p, 40, (i) => [i === 0 ? B.MED : i === 15 + F ? B.FUE : i === 17 + F ? B.LIG : 0, 0]);
  const siguiente = f.find((x, k) => k > 0 && x.golpe && x.golpe !== "medio");
  afirma(siguiente?.golpe === "ligero", `tras el medio sale el último botón pulsado (sale ${siguiente?.golpe})`);
}

// 1.3 Si llegan en el mismo tick gana el orden de siempre (Fuerte sobre Ligero)
{
  const { p } = preparar(undefined, 260, 460);
  const f = avanzar(p, 40, (i) => [i === 0 ? B.MED : i === 16 + F ? B.FUE | B.LIG : 0, 0]);
  const siguiente = f.find((x, k) => k > 0 && x.golpe && x.golpe !== "medio");
  afirma(siguiente?.golpe === "fuerte", `dos botones a la vez: gana Fuerte (sale ${siguiente?.golpe})`);
}

// 1.4 Los comandos de varios botones siguen funcionando
{
  const { p, a } = preparar(undefined, 260, 460);
  a.medidor = 100;
  p.paso([B.FUE | B.ESP, 0]);
  afirma(a.estado === "ataque" && a.ex, "Fuerte + Especial a la vez saca el especial potenciado");
}
{
  const { p, a } = preparar(undefined, 260, 460);
  a.medidor = 100;
  // durante un golpe: Especial y, un tick después, Fuerte; al terminar el golpe sale el potenciado, no el Fuerte
  const f = avanzar(p, 40, (i) => [i === 0 ? B.MED : i === 17 + F ? B.ESP : i === 18 + F ? B.ESP | B.FUE : 0, 0]);
  const tras = f.find((x, k) => k > 0 && x.golpe && x.golpe !== "medio");
  afirma(!!tras && tras.golpe!.startsWith("esp_") && a.ex, `Especial y Fuerte con un tick de diferencia, guardados: potenciado (sale ${tras?.golpe})`);
}
{
  const { p, a } = preparar(undefined, 260, 460);
  a.medidor = 300;
  p.paso([B.FUE | B.ESP | B.MED, 0]);
  afirma(a.golpe === "definitiva", "Fuerte + Especial + Medio a la vez saca la definitiva");
}

// 1.5 Sin tick perdido: lo guardado sale en el mismo tick en que termina el golpe
{
  const { p } = preparar(undefined, 260, 460);
  const f = avanzar(p, 40, (i) => [i === 0 ? B.MED : i === 18 ? B.LIG : 0, 0]);
  const fin = f.findIndex((x, k) => k > 0 && x.golpe === "ligero");
  afirma(fin > 0 && f[fin - 1].golpe === "medio", "entre el medio y el ligero guardado no hay ningún tick en reposo");
}

/* ---------- Etapa 2: ventanas de cancelación ---------- */

const CADENA_LIGERO_MEDIO = conVentanas({ ligero: [{ desde: 7, si: "contacto", hacia: ["medio"] }] });

// 2.1 Al acertar, la cadena sale justo en el primer fotograma de su ventana, y no antes
{
  const { p } = preparar(CADENA_LIGERO_MEDIO);
  const f = avanzar(p, 60, (i) => [i === 0 ? B.LIG : i === 2 ? B.MED : 0, 0]);
  const k = f.findIndex((x) => x.golpe === "medio");
  afirma(k > 0, "el ligero que acierta se encadena con el medio");
  afirma(k > 0 && f[k - 1].golpe === "ligero" && f[k - 1].golpeT === 6, `la cadena sale en el fotograma 7 del ligero (el último visto fue el ${f[k - 1]?.golpeT})`);
  afirma(f.slice(0, k).every((x) => x.golpe !== "medio"), "no sale antes de la ventana");
}

// 2.2 Al fallar no hay cadena: el ligero termina entero
{
  const { p } = preparar(CADENA_LIGERO_MEDIO, 260, 460);
  const f = avanzar(p, 40, (i) => [i === 0 ? B.LIG : i === 8 ? B.MED : 0, 0]);
  const ultimoLigero = Math.max(...f.filter((x) => x.golpe === "ligero").map((x) => x.golpeT));
  afirma(ultimoLigero >= 13, `fallando, el ligero no se cancela (llega al fotograma ${ultimoLigero})`);
}

// 2.3 «acierto» no se abre si el golpe fue bloqueado; «bloqueo» sí
{
  const soloAcierto = conVentanas({ ligero: [{ desde: 7, si: "acierto", hacia: ["medio"] }] });
  const soloBloqueo = conVentanas({ ligero: [{ desde: 7, si: "bloqueo", hacia: ["medio"] }] });
  for (const [pj, espera, texto] of [[soloAcierto, false, "si acierto"], [soloBloqueo, true, "si bloqueo"]] as [DefPersonaje, boolean, string][]) {
    const { p } = preparar(pj);
    // el rival se cubre desde antes (si no, el golpe cae en su bloqueo perfecto y la parada paraliza al atacante)
    const f = avanzar(p, 50, (i) => [i === 12 ? B.LIG : i === 14 ? B.MED : 0, B.BLO]);
    const k = f.findIndex((x) => x.golpe === "medio");
    const cancelo = k > 0 && f[k - 1].golpe === "ligero" && f[k - 1].golpeT < 13;
    afirma(cancelo === espera, `contra un rival cubriéndose, la ventana «${texto}» ${espera ? "se abre" : "no se abre"}`);
  }
}

// 2.4 Las ventanas no cambian nada si no se usan: misma partida con y sin ventanas
{
  const guion = (i: number): Entrada[] => [i === 0 ? B.LIG : i === 30 ? B.FUE : 0, 0];
  const conV = preparar(conVentanas({ ligero: [{ desde: 7, si: "contacto", hacia: ["medio"] }], fuerte: [{ desde: 30, hacia: ["mover"] }] })).p;
  const sinV = preparar().p;
  for (let i = 0; i < 120; i++) { conV.paso(guion(i)); sinV.paso(guion(i)); }
  afirma(conV.luchadores[1].porcentaje === sinV.luchadores[1].porcentaje && conV.luchadores[1].x === sinV.luchadores[1].x && conV.luchadores[1].y === sinV.luchadores[1].y,
    "sin usarlas, las ventanas no cambian ni el daño, ni el retroceso, ni las posiciones");
}

// 2.5 Un golpe no se repite en la misma cadena salvo que el personaje lo permita
{
  const v = { ligero: [{ desde: 7, si: "contacto" as const, hacia: ["ligero" as const] }] };
  for (const [repetir, espera] of [[false, false], [true, true]] as [boolean, boolean][]) {
    const { p } = preparar(conVentanas(v, {}, { repetir }));
    const f = avanzar(p, 40, (i) => [i === 0 ? B.LIG : i === 3 ? B.LIG : 0, 0]);
    const repite = f.some((x, k) => k > 0 && x.golpe === "ligero" && x.golpeT <= 1 && f[k - 1].golpe === "ligero" && f[k - 1].golpeT >= 6 && f[k - 1].golpeT < 13);
    afirma(repite === espera, `ligero → ligero ${espera ? "se permite con repetir" : "no se permite por defecto"}`);
  }
}

// 2.6 Máximo de golpes en una cadena
{
  const v = { ligero: [{ desde: 7, si: "contacto" as const, hacia: ["medio" as const] }], medio: [{ desde: 10, hacia: ["fuerte" as const] }] };
  for (const [max, espera] of [[2, false], [3, true]] as [number, boolean][]) {
    const { p } = preparar(conVentanas(v, {}, { max }));
    const f = avanzar(p, 70, (i) => [i === 0 ? B.LIG : i === 2 ? B.MED : i === 20 ? B.FUE : 0, 0]);
    const fuerte = f.findIndex((x) => x.golpe === "fuerte");
    const desdeMedio = fuerte > 0 && f[fuerte - 1].golpe === "medio" && f[fuerte - 1].golpeT < 21;
    afirma(desdeMedio === espera, `con máximo ${max}, ligero → medio → fuerte ${espera ? "se permite" : "se corta en el medio"}`);
  }
}

// 2.7 Un golpe «solo neutral» no puede empezar cancelando
{
  const { p } = preparar(conVentanas({ ligero: [{ desde: 7, si: "contacto", hacia: ["medio"] }] }, { medio: { soloNeutral: true } }));
  const f = avanzar(p, 40, (i) => [i === 0 ? B.LIG : i === 2 ? B.MED : 0, 0]);
  const k = f.findIndex((x) => x.golpe === "medio");
  afirma(!(k > 0 && f[k - 1].golpe === "ligero" && f[k - 1].golpeT < 13), "el medio solo neutral no sale cancelando el ligero");
}

// 2.8 Salida temprana «mover»: con una dirección pulsada sale antes del final; sin ella, el golpe sigue entero
{
  const pj = conVentanas({ fuerte: [{ desde: 30, hacia: ["mover"] }] });
  const conDir = avanzar(preparar(pj, 260, 460).p, 60, (i) => [i === 0 ? B.FUE : i >= 25 ? B.DER : 0, 0]);
  const sale = conDir.findIndex((x, k) => k > 0 && x.golpe !== "fuerte");
  afirma(sale > 0 && conDir[sale - 1].golpeT === 29, `con dirección sale del fuerte en el fotograma 30 (último visto ${conDir[sale - 1]?.golpeT})`);
  const sinDir = avanzar(preparar(pj, 260, 460).p, 60, (i) => [i === 0 ? B.FUE : 0, 0]);
  const ultimo = Math.max(...sinDir.filter((x) => x.golpe === "fuerte").map((x) => x.golpeT));
  afirma(ultimo >= 39, `sin dirección el fuerte llega hasta el final (fotograma ${ultimo})`);
}

// 2.9 La carga sigue igual con ventanas: manteniendo Fuerte se queda en su fotograma de carga
{
  const pj = conVentanas({ fuerte: [{ desde: 30, hacia: ["mover", "ligero"] }] });
  const f = avanzar(preparar(pj, 260, 460).p, 40, () => [B.FUE, 0]);
  const enCarga = f.filter((x) => x.golpe === "fuerte" && x.golpeT === 8).length;
  afirma(enCarga >= 25, `manteniendo Fuerte se queda cargando en el fotograma 8 (${enCarga} ticks)`);
}

// 2.10 Los aéreos derivados heredan las ventanas en su nueva duración
{
  const p = partida(conVentanas({ aire_neutro: [{ desde: 12, hasta: 20, hacia: ["salto"] }] }));
  const g = p.pj(p.luchadores[0]).def.golpes;
  const base = g.aire_neutro!, lig = g.aire_neutro_l!;
  afirma(!!lig.cancelar && Math.abs(lig.cancelar[0].desde - (12 * lig.total) / base.total) <= 1,
    `el aéreo ligero escala la ventana (${lig.cancelar?.[0].desde} de ${lig.total})`);
}

void CFG;
console.log(`${ok} bien, ${fallos} fallos`);
if (fallos) process.exit(1);
