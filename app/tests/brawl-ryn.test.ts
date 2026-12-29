/* Pruebas del kit de Ryn (docs/brawl/ryn-kit.md): movimientos propios, Orden imperiosa (las cuatro órdenes, la guardia,
   la potenciada y el alcance), Inspiración bárdica, Burla cruel, Paso feérico con las cuatro estaciones, La pequeña
   cabaña, Persona encantadora, la ballesta, el laúd, la daga al suelo y el Manto de majestad.
   Desde app/: node tests/brawl-ryn.test.ts */
import { Partida } from "../src/brawl/sim/partida.ts";
import { B } from "../src/brawl/sim/tipos.ts";
import type { DefPersonaje, Luchador } from "../src/brawl/sim/tipos.ts";
import { U, CFG } from "../src/brawl/sim/cfg.ts";
import { MANIQUI_LIGERO } from "../src/brawl/datos/maniquies.ts";
import { RYN, rynEnEstacion } from "../src/brawl/datos/personajes/ryn.ts";
import { RYN_CFG } from "../src/brawl/sim/kit-ryn.ts";
import { DUEL_PRUEBA, BRAWL_PRUEBA } from "../src/brawl/datos/escenarios.ts";

let fallos = 0, ok = 0;
const afirma = (c: boolean, m: string) => { if (c) ok++; else { fallos++; console.log("FALLA:", m); } };
const { ABA, DER, IZQ, ARR, LIG, MED, FUE, AGA, BLO, BUR } = B;

/* el suelo de DUEL_PRUEBA va de x 130 a 510 */
function partida(xc = 300, xr = 330, yo: DefPersonaje = RYN, rival: DefPersonaje = MANIQUI_LIGERO) {
  const p = new Partida({ escenario: DUEL_PRUEBA, jugadores: [{ pj: yo, equipo: 0 }, { pj: rival, equipo: 1 }], vidas: 3, tiempo: 0, fuegoAmigo: false, semilla: 3 });
  p.paso([0, 0]);
  const [c, r] = p.luchadores;
  c.x = xc * U; c.dir = 1; r.x = xr * U; r.dir = -1;
  p.paso([0, 0]); p.paso([0, 0]);
  return { p, c, r };
}
function meter(p: Partida, c: Luchador, entradas: number[], despues = 4, rival = 0): string | null {
  let golpe: string | null = null;
  for (const e of [...entradas, ...Array(despues).fill(0)]) { p.paso([e, rival]); if (!golpe && c.estado === "ataque") golpe = c.golpe; }
  return golpe;
}
/* el rival hace sus entradas (Ryn quieta) */
function rivalHace(p: Partida, entradas: number[], despues = 4): void { for (const e of [...entradas, ...Array(despues).fill(0)]) p.paso([0, e]); }
const esperar = (p: Partida, n: number, e = 0, er = 0) => { for (let i = 0; i < n; i++) p.paso([e, er]); };
const BURLA = [ABA, ABA | DER, DER | LIG];
const ORDEN = (boton = LIG) => [IZQ, IZQ, DER | boton];
const PASO = [ABA, ARR | LIG];
const CABANA = [ABA, 0, ABA | LIG];
const BALLESTA = [IZQ, ABA | IZQ, ABA, ABA | DER, DER | LIG];
/* la Orden imperiosa manteniendo una dirección hasta que sale la palabra (tick 16; con el ritmo, el mismo) */
function orden(p: Partida, c: Luchador, mantener: number, boton = LIG, rival = 0): void {
  meter(p, c, ORDEN(boton), 0, rival);
  for (let i = 0; i < 20; i++) p.paso([mantener, rival]);
}

// 1. Movimientos propios
{
  const a = partida(200, 480); afirma(meter(a.p, a.c, BURLA, 0) === "esp_neutral", "↓↘→ + golpe: Burla cruel");
  const b = partida(200, 480); afirma(meter(b.p, b.c, ORDEN(), 0) === "esp_lado", "←→ + golpe: Orden imperiosa");
  const c = partida(200, 480); afirma(meter(c.p, c.c, PASO, 0) === "esp_arriba", "↓↑ + golpe: Paso feérico");
  const d = partida(200, 480); afirma(meter(d.p, d.c, CABANA, 0) === "esp_abajo", "↓·↓ + golpe: La pequeña cabaña");
  const e = partida(200, 480); afirma(meter(e.p, e.c, BALLESTA, 0) === "esp_k_ballesta", "←↙↓↘→ + golpe: la ballesta");
  const f = partida(200, 480); meter(f.p, f.c, ORDEN(), 0);
  afirma(f.c.dir === 1, "la orden sale hacia donde miraba al empezar el gesto (aunque ← la girara)");
}
// 2. ¡Fuera!: manteniendo hacia delante lo empuja lejos; una orden normal acertada da una Inspiración
{
  const { p, c, r } = partida(250, 320);
  c.recursos.insp = 3;
  const x0 = r.x;
  orden(p, c, DER);
  esperar(p, 30);
  afirma(c.recursos.orden === 2, "con → la orden es «¡Fuera!»");
  afirma(r.x - x0 > 40 * U, `lo empuja lejos (${((r.x - x0) / U).toFixed(0)} px)`);
  afirma(r.porcentaje === RYN_CFG.ordenDano, `hace ${RYN_CFG.ordenDano} de daño (${r.porcentaje})`);
  afirma(c.recursos.insp === 4, `acertar una orden normal da una Inspiración (${c.recursos.insp})`);
}
// 3. ¡Ven!: manteniendo hacia ella lo acerca
{
  const { p, c, r } = partida(250, 350);
  const d0 = r.x - c.x;
  orden(p, c, IZQ);
  esperar(p, 30);
  afirma(c.recursos.orden === 1, `con ← la orden es «¡Ven!» (${c.recursos.orden})`);
  const d1 = r.x - c.x;
  afirma(d1 < d0 - 40 * U && d1 > 0, `lo acerca sin pasarse (de ${(d0 / U).toFixed(0)} a ${(d1 / U).toFixed(0)} px)`);
}
// 4. ¡Al suelo!: manteniendo abajo lo tumba
{
  const { p, c, r } = partida(250, 320);
  meter(p, c, ORDEN(), 0);
  let tumbado = false;
  for (let i = 0; i < 30; i++) { p.paso([ABA, 0]); if (r.estado === "tumbado") tumbado = true; }
  afirma(c.recursos.orden === 3 && tumbado, `con ↓ la orden es «¡Al suelo!» y lo tumba (${c.recursos.orden})`);
}
// 5. ¡Alto!: sin dirección lo deja quieto, sin moverlo
{
  const { p, c, r } = partida(250, 320);
  const x0 = r.x;
  meter(p, c, ORDEN(), 0);
  let quieto = 0;
  for (let i = 0; i < 70; i++) { p.paso([0, 0]); if (r.estado === "aturdido") quieto++; }
  afirma(c.recursos.orden === 4, "sin dirección la orden es «¡Alto!»");
  afirma(quieto >= RYN_CFG.alto - 2 && quieto < RYN_CFG.altoPot, `lo deja quieto unos ${RYN_CFG.alto} ticks (${quieto})`);
  afirma(Math.abs(r.x - x0) < 2 * U, "sin moverlo del sitio");
}
// 6. La guardia la resiste
{
  const { p, c, r } = partida(250, 320);
  c.recursos.insp = 3;
  orden(p, c, DER, LIG, BLO);
  afirma(r.porcentaje === 0 && c.recursos.insp === 3, "cubriéndose, la orden no le hace nada ni da Inspiración");
}
// 7. La potenciada (Fuerte): gasta una Inspiración, dura más y no gasta medidor
{
  const { p, c, r } = partida(250, 320);
  c.recursos.insp = 2; c.medidor = 100;
  meter(p, c, ORDEN(FUE), 0);
  let quieto = 0;
  for (let i = 0; i < 100; i++) { p.paso([0, 0]); if (r.estado === "aturdido") quieto++; }
  afirma(c.recursos.insp === 1, `gasta una Inspiración (${c.recursos.insp})`);
  afirma(quieto >= RYN_CFG.altoPot - 2, `¡Alto! potenciado dura más (${quieto})`);
  afirma(c.medidor >= 100, `no gasta medidor (${c.medidor})`);
  const b = partida(250, 320);
  b.c.recursos.insp = 0;
  meter(b.p, b.c, ORDEN(FUE), 0);
  afirma(b.c.recursos.potenciada === 0, "sin Inspiración, con Fuerte sale la normal");
}
// 8. Fuera de alcance no pasa nada
{
  const { p, c, r } = partida(150, 150 + RYN_CFG.ordenAlcance + 40);
  orden(p, c, DER);
  afirma(r.porcentaje === 0 && c.recursos.insp === 5, "lejos, la orden no alcanza");
}
// 9. Burla cruel: el insulto vuela, y el siguiente golpe del burlado contra ella hace menos
{
  const { p, c, r } = partida(250, 300);
  meter(p, c, BURLA, 16);
  afirma(p.proyectiles.some((x) => x.tag === "burla") || r.porcentaje > 0, "lanza el insulto");
  esperar(p, 30);
  afirma(r.porcentaje === 3 && c.recursos.burlado === r.idx + 1, `le hace 3 y queda burlado (${r.porcentaje})`);
  // el maniquí le da un Medio: con burla, al 60 %
  const a = partida(300, 322);
  rivalHace(a.p, [MED], 0);
  let golpeNormal = 0; for (let i = 0; i < 40 && a.c.porcentaje === 0; i++) a.p.paso([0, 0]); golpeNormal = a.c.porcentaje;
  const b = partida(300, 322);
  b.c.recursos.burlado = b.r.idx + 1; b.c.recursos.burladoT = 300;
  rivalHace(b.p, [MED], 0);
  for (let i = 0; i < 40 && b.c.porcentaje === 0; i++) b.p.paso([0, 0]);
  afirma(golpeNormal > 0 && b.c.porcentaje < golpeNormal, `burlado pega menos (${b.c.porcentaje} contra ${golpeNormal})`);
  afirma(b.c.recursos.burlado === 0, "la burla se gasta con ese golpe");
}
// 10. Paso feérico: aparece donde mantienes, con invulnerabilidad
{
  const { p, c } = partida(200, 480);
  const x0 = c.x;
  meter(p, c, PASO, 0);
  let invul = false;
  for (let i = 0; i < 12; i++) { p.paso([DER, 0]); if (p.invulnerable(c)) invul = true; }
  afirma(c.x - x0 > (RYN_CFG.paso - 6) * U, `hacia delante salta ${((c.x - x0) / U).toFixed(0)} px`);
  afirma(invul, "tiene un instante de invulnerabilidad");
  const b = partida(300, 480);
  const y0 = b.c.y;
  meter(b.p, b.c, PASO, 0);
  for (let i = 0; i < 10; i++) b.p.paso([0, 0]);
  afirma(y0 - b.c.y > (RYN_CFG.paso - 10) * U, `sin dirección aparece arriba (${((y0 - b.c.y) / U).toFixed(0)} px)`);
}
// 11. Las estaciones al llegar
{
  // otoño: encanta al rival que tiene cerca al llegar
  const o = partida(200, 300, rynEnEstacion(0));
  meter(o.p, o.c, PASO, 0); for (let i = 0; i < 12; i++) o.p.paso([DER, 0]);
  afirma(o.c.recursos.encantado === o.r.idx + 1, "otoño: encanta al rival cercano");
  // invierno: lo aparta
  const i1 = partida(200, 300, rynEnEstacion(1));
  const xr = i1.r.x;
  meter(i1.p, i1.c, PASO, 0); for (let i = 0; i < 30; i++) i1.p.paso([i < 12 ? DER : 0, 0]);
  afirma(i1.r.x - xr > 20 * U, `invierno: lo asusta y lo aparta (${((i1.r.x - xr) / U).toFixed(0)} px)`);
  // verano: fuego
  const v = partida(200, 300, rynEnEstacion(3));
  meter(v.p, v.c, PASO, 0); for (let i = 0; i < 20; i++) v.p.paso([i < 12 ? DER : 0, 0]);
  afirma(v.r.porcentaje === 5, `verano: estalla en fuego (${v.r.porcentaje})`);
  // primavera: trae consigo al aliado (por equipos)
  const p = new Partida({ escenario: BRAWL_PRUEBA, jugadores: [{ pj: rynEnEstacion(2), equipo: 0 }, { pj: MANIQUI_LIGERO, equipo: 0 }, { pj: MANIQUI_LIGERO, equipo: 1 }], vidas: 3, tiempo: 0, fuegoAmigo: false, semilla: 3 });
  esperar(p, 30);
  const [c, al] = p.luchadores;
  al.x = c.x - 20 * U; al.y = c.y; c.dir = 1;
  esperar(p, 4);
  meter(p, c, PASO, 0); for (let i = 0; i < 12; i++) p.paso([DER, 0, 0]);
  afirma(Math.abs(al.x - c.x) < 30 * U, `primavera: el aliado aparece con ella (${((al.x - c.x) / U).toFixed(0)} px)`);
  // y otoño sin nadie cerca no encanta a nadie
  const n = partida(200, 480, rynEnEstacion(0));
  meter(n.p, n.c, PASO, 0); for (let i = 0; i < 12; i++) n.p.paso([DER, 0]);
  afirma(n.c.recursos.encantado === 0, "sin nadie cerca, nada");
}
// 12. La pequeña cabaña: para golpes y proyectiles, echa a quien entra, se rompe al atacar y tiene recarga
{
  const { p, c, r } = partida(300, 340);
  meter(p, c, CABANA, 14);
  afirma(c.recursos.cabana > 0, "levanta la cúpula");
  r.x = c.x + 10 * U;
  p.paso([0, 0]);
  afirma(Math.abs(r.x - c.x) >= RYN_CFG.cabanaRadio * U, "echa al rival que se mete dentro");
  rivalHace(p, [IZQ | MED], 0);
  esperar(p, 30);
  afirma(c.porcentaje === 0, "los golpes no la alcanzan");
  p.proyectiles.push({ ...p.proyectiles[0] ?? {}, id: 999, dueno: 1, equipo: 1, x: c.x + 20 * U, y: c.y - 30 * U, vx: -500, vy: 0, g: 0, w: 600, h: 600, vida: 60, dano: 6, angulo: 30, base: 4, escala: 0.3, fuerza: 1, dir: -1, origen: 1 });
  esperar(p, 6);
  afirma(!p.proyectiles.some((x) => x.id === 999) && c.porcentaje === 0, "para los proyectiles");
  meter(p, c, [LIG], 2);
  afirma(c.recursos.cabana === 0, "se rompe si ataca desde dentro");
  esperar(p, 30);
  afirma(meter(p, c, CABANA, 0) !== "esp_abajo", "no se puede volver a levantar enseguida");
  esperar(p, RYN_CFG.cabanaRecarga);
  afirma(meter(p, c, CABANA, 0) === "esp_abajo", "a los 10 s, sí");
}
// 13. Persona encantadora: el agarrado queda encantado y su siguiente golpe contra ella no sale
{
  const { p, c, r } = partida(300, 322);
  for (let t = 0; t < 14; t++) p.paso([t === 0 ? AGA : 0, 0]);
  afirma(c.estado === "agarrando", "lo agarra");
  meter(p, c, [LIG | MED], 50);
  afirma(c.recursos.encantado === r.idx + 1 && c.recursos.encantadoT > 0, "queda encantado");
  r.x = c.x + 22 * U; r.dir = -1;
  esperar(p, 10);
  const antes = c.porcentaje;
  let salio = false;
  for (let i = 0; i < 30; i++) { p.paso([0, i === 0 ? MED : 0]); if (r.estado === "ataque" && r.golpeT > 4) salio = true; }
  afirma(!salio && c.porcentaje === antes, "su primer golpe contra ella no sale");
  afirma(c.recursos.encantado === 0, "el encantamiento se gasta");
  for (let i = 0; i < 40; i++) p.paso([0, i === 0 ? MED : 0]);
  afirma(c.porcentaje > antes, "el siguiente ya sí");
}
// 14. La ballesta: dos virotes por vida; sin virotes, clic
{
  const { p, c } = partida(200, 480);
  meter(p, c, BALLESTA, 16);
  afirma(p.proyectiles.some((x) => x.virote) && c.recursos.virotes === 1, "dispara un virote y le queda uno");
  esperar(p, 40);
  meter(p, c, BALLESTA, 30);
  esperar(p, 30);
  afirma(c.recursos.virotes === 0, "dispara el segundo");
  afirma(meter(p, c, BALLESTA, 0) === "esp_k_clic", "sin virotes, clic");
}
// 15. Tocar el laúd: un segundo entero da una Inspiración; si la interrumpen, nada
{
  const { p, c } = partida(200, 480);
  c.recursos.insp = 2;
  meter(p, c, [BUR], 70);
  afirma(c.recursos.insp === 3, `tocando sin interrupción gana una Inspiración (${c.recursos.insp})`);
  const b = partida(300, 322);
  b.c.recursos.insp = 2;
  meter(b.p, b.c, [BUR], 10);
  rivalHace(b.p, [MED], 60);
  afirma(b.c.recursos.insp === 2 && b.c.porcentaje > 0, "si le pegan mientras toca, no gana nada");
  afirma(c.recursos.insp <= RYN_CFG.inspMax, "nunca pasa de 5");
}
// 16. Lanzamiento abajo: lo tira al suelo y le clava la daga
{
  const { p, c, r } = partida(300, 322);
  for (let t = 0; t < 14; t++) p.paso([t === 0 ? AGA : 0, 0]);
  let tumbado = false;
  for (let i = 0; i < 40; i++) { p.paso([i === 0 ? ABA : 0, 0]); if (r.estado === "tumbado") tumbado = true; }
  afirma(tumbado && r.porcentaje === 8, `lo tumba y le hace 8 (${r.porcentaje})`);
}
// 17. Manto de majestad: órdenes rápidas, potenciadas y gratis; escudo; el encantado obedece aunque se cubra
{
  const { p, c, r } = partida(250, 320);
  c.medidor = 300;
  afirma(meter(p, c, [ABA, ABA | DER, DER | MED | FUE], 0) === "definitiva", "sale el Manto de majestad");
  esperar(p, 90);
  afirma(c.recursos.manto > 0, "el manto dura");
  const insp = c.recursos.insp;
  const g = meter(p, c, ORDEN(), 0);
  let t = 0; while (r.estado !== "aturdido" && t < 30) { p.paso([0, 0]); t++; }
  afirma(g === "esp_k_orden_manto", `la orden sale en su versión del manto (${g})`);
  afirma(t <= RYN_CFG.ordenMantoT + 2, `y más rápida (${t} ticks)`);
  afirma(c.recursos.insp === insp && c.recursos.potenciada === 1, "potenciada y sin gastar Inspiración");
  esperar(p, 90);
  // escudo: el primer daño hasta 10 lo absorbe
  const antes = c.porcentaje;
  r.x = c.x + 22 * U; r.dir = -1;
  rivalHace(p, [MED], 40);
  afirma(c.porcentaje === antes, `el escudo absorbe el golpe (${c.porcentaje - antes})`);
  esperar(p, RYN_CFG.manto);
  afirma(c.recursos.manto === 0, "a los 8 s se acaba");
  // encantado y cubriéndose: con el manto obedece igual (en una partida limpia: el golpe anterior la echó al borde)
  const e = partida(250, 320);
  e.c.recursos.manto = 300; e.c.recursos.encantado = e.r.idx + 1; e.c.recursos.encantadoT = 600;
  orden(e.p, e.c, DER, LIG, BLO);
  afirma(e.r.porcentaje > 0, "el encantado obedece aunque se cubra");
}


// A la carrera con Medio y Fuerte (29-dic-2026): el batazo y el mazazo alcanzan
{
  const corre = (golpe: number) => {
    const t = partida(160, 280);
    esperar(t.p, 22, DER | B.COR);
    const g = meter(t.p, t.c, [DER | B.COR | golpe], 0);
    return { ...t, g };
  };
  afirma(corre(LIG).g === "carrera", "Ligero corriendo: la estocada");
  const z = corre(MED);
  afirma(z.g === "medio_carrera", `Medio corriendo: el batazo (${z.g})`);
  const z0 = z.r.porcentaje;
  for (let i = 0; i < 30; i++) z.p.paso([0, 0]);
  afirma(z.r.porcentaje > z0, `el batazo le alcanza (${z.r.porcentaje} %)`);
  const e = corre(FUE);
  afirma(e.g === "fuerte_carrera", `Fuerte corriendo: el mazazo (${e.g})`);
  const d0 = e.r.porcentaje;
  for (let i = 0; i < 30; i++) e.p.paso([0, 0]);
  afirma(e.r.porcentaje > d0, `el mazazo le alcanza (${e.r.porcentaje} %)`);
}

console.log(`${ok} bien, ${fallos} mal`);
if (fallos) process.exit(1);
void CFG;
