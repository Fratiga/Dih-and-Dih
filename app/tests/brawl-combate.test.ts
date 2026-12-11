/* Pruebas de diseño de combate (docs/combat-design-reference.md): cobertura de las cajas de golpe a lo largo de la
   trayectoria, que desaparecen a su hora, y la esquiva (invulnerabilidad, espera, fatiga y castigo).
   Desde app/: node tests/brawl-combate.test.ts */
import { Partida } from "../src/brawl/sim/partida.ts";
import { B } from "../src/brawl/sim/tipos.ts";
import type { DefPersonaje, IdGolpe, Luchador } from "../src/brawl/sim/tipos.ts";
import { CFG, U } from "../src/brawl/sim/cfg.ts";
import { MANIQUI_LIGERO, MANIQUI_PESADO } from "../src/brawl/datos/maniquies.ts";
import { TORVRENA } from "../src/brawl/datos/personajes/torvrena.ts";
import { DUEL_PRUEBA } from "../src/brawl/datos/escenarios.ts";

let fallos = 0, ok = 0;
const afirma = (c: boolean, m: string) => { if (c) ok++; else { fallos++; console.log("FALLA:", m); } };
const SUELO = 250;

function partida(rival: DefPersonaje = MANIQUI_LIGERO) {
  const p = new Partida({ escenario: DUEL_PRUEBA, jugadores: [{ pj: TORVRENA, equipo: 0 }, { pj: rival, equipo: 1 }], vidas: 3, tiempo: 0, fuegoAmigo: false, semilla: 3 });
  p.paso([0, 0]);
  const [t, r] = p.luchadores;
  return { p, t, r };
}
/* Coloca a un luchador (x en píxeles; y: altura de los pies sobre el suelo, 0 = de pie en el suelo) */
function coloca(l: Luchador, x: number, alto: number, dir: 1 | -1 = 1) {
  l.x = x * U; l.y = (SUELO - alto) * U; l.vx = l.vy = l.ix = l.iy = 0; l.dir = dir;
  if (alto === 0) { l.suelo = 0; if (l.estado === "aire") l.estado = "quieto"; } else { l.suelo = -1; l.estado = l.estado === "ataque" ? "ataque" : "aire"; }
}

/* ¿Golpea el ataque id de Torvrena a un rival colocado en (dx, alto) respecto a ella? Los dos se sujetan en su sitio
   cada tick (sin gravedad ni empujes) para medir solo las cajas. */
function golpea(id: IdGolpe, dx: number, altoRival: number, rival: DefPersonaje = MANIQUI_LIGERO, altoTorvrena = 0): boolean {
  const { p, t, r } = partida(rival);
  coloca(t, 300, altoTorvrena); t.estado = altoTorvrena ? "aire" : "quieto";
  coloca(r, 300 + dx, altoRival, -1); r.estado = altoRival ? "aire" : "quieto";
  (p as any).iniciarGolpe(t, id);
  const total = TORVRENA.golpes[id]!.total;
  for (let i = 0; i < total + 2; i++) {
    p.paso([0, 0]);
    if (r.porcentaje > 0) return true;
    if (t.estado !== "ataque") return false;
    t.x = 300 * U; t.y = (SUELO - altoTorvrena) * U; t.vx = t.vy = t.ix = t.iy = 0; if (altoTorvrena) t.suelo = -1;
    r.x = (300 + dx) * U; r.y = (SUELO - altoRival) * U; r.vx = r.vy = r.ix = r.iy = 0; if (altoRival) { r.suelo = -1; if (r.estado === "quieto") r.estado = "aire"; }
  }
  return r.porcentaje > 0;
}

// ---------- 1. Los golpes hacia arriba alcanzan lo que su movimiento recorre ----------
// mitad del cuerpo: Torvrena 13, maniquí ligero 11, pesado 15. Pegado delante: dx = 24 (ligero) o 28 (pesado)
for (const [rival, pegado, nombre] of [[MANIQUI_LIGERO, 24, "ligero (48 de alto)"], [MANIQUI_PESADO, 28, "pesado (58 de alto)"]] as const) {
  afirma(golpea("ligero_arriba", pegado, 0, rival), `Ligero arriba alcanza al maniquí ${nombre} pegado delante`);
  afirma(golpea("medio_arriba", pegado, 0, rival), `Medio arriba alcanza al maniquí ${nombre} pegado delante (el arco nace delante)`);
  afirma(golpea("antiaereo", pegado, 0, rival), `el batazo alcanza al maniquí ${nombre} pegado delante`);
}
afirma(golpea("medio_arriba", 0, 64), "Medio arriba alcanza a quien está justo encima");
afirma(golpea("medio_arriba", -22, 56), "Medio arriba alcanza detrás y arriba (el arco termina detrás de la cabeza)");
afirma(!golpea("medio_arriba", -30, 0), "Medio arriba no alcanza detrás a ras de suelo (la hoja no pasa por ahí)");
afirma(golpea("antiaereo", 26, 44), "el batazo alcanza en diagonal hacia arriba y delante (entre el golpe de delante y el de arriba)");
afirma(golpea("antiaereo", 0, 70), "el batazo alcanza justo encima");
afirma(golpea("aire_arriba", 22, 0, MANIQUI_LIGERO, 60) || golpea("aire_arriba", 22, 60, MANIQUI_LIGERO, 60), "el aéreo hacia arriba alcanza al rival que vuela a su altura justo delante");
afirma(golpea("aire_arriba", 0, 110, MANIQUI_LIGERO, 60), "el aéreo hacia arriba alcanza encima");

// ---------- 2. Sin huecos delante: de pegado a su alcance máximo, todas las distancias golpean ----------
const SUELO_FRONTALES: IdGolpe[] = ["ligero", "medio", "fuerte", "ligero_arriba", "medio_arriba", "antiaereo", "ligero_abajo", "medio_abajo", "fuerte_abajo"];
for (const id of SUELO_FRONTALES) {
  const cajas = TORVRENA.golpes[id]!.cajas;
  const alcance = Math.max(...cajas.map((c) => c.x + c.w));
  const huecos: number[] = [];
  for (let dx = 20; dx <= alcance + 11 - 2; dx += 2) if (!golpea(id, dx, 0)) huecos.push(dx);
  afirma(huecos.length === 0, `${id}: golpea al maniquí ligero a cualquier distancia de 20 a ${alcance + 9} px (huecos: ${huecos.join(", ") || "ninguno"})`);
}
// y no golpea a través del aire: más allá de su alcance, nada
for (const id of SUELO_FRONTALES) {
  const alcance = Math.max(...TORVRENA.golpes[id]!.cajas.map((c) => c.x + c.w));
  afirma(!golpea(id, alcance + 11 + 3, 0), `${id}: no alcanza más allá de su caja (${alcance + 14} px)`);
}
afirma(!golpea("aire_adelante_l", 40, 60, MANIQUI_LIGERO, 60), "la patada aérea no golpea más allá de la bota");
afirma(golpea("aire_abajo_l", 4, 30, MANIQUI_LIGERO, 60), "el pomo aéreo golpea justo debajo del puño");

// ---------- 3. Las cajas existen solo en sus fotogramas activos y desaparecen después ----------
for (const [id, g] of Object.entries(TORVRENA.golpes)) {
  if (!g?.cajas.length) continue;
  const { p, t } = partida();
  coloca(t, 300, g.aereo ? 80 : 0); t.estado = g.aereo ? "aire" : "quieto";
  (p as any).iniciarGolpe(t, id);
  const finMax = Math.max(...g.cajas.map((c) => c.fin));
  let fuera = 0, tarde = 0;
  for (let i = 0; i < g.total + 2 && t.estado === "ataque"; i++) {
    const activas = (p as any).cajasActivas().filter((A: any) => A.a === t);
    for (const A of activas) if (t.golpeT < A.c.ini || t.golpeT > A.c.fin) fuera++;
    if (t.golpeT > finMax && activas.length) tarde++;
    p.paso([0, 0]);
    if (g.aereo) { t.y = (SUELO - 80) * U; t.vy = 0; t.suelo = -1; }
  }
  afirma(fuera === 0 && tarde === 0, `${id}: las cajas solo están activas en su ventana y desaparecen tras el fotograma ${finMax}`);
}

// ---------- 4. La esquiva ----------
const R = CFG.RODAR_TOTAL, E = (CFG as any).ESQUIVA_ESPERA ?? 24;
// 4a. Machacando bloqueo + dirección no se encadenan: entre dos esquivas pasa como mínimo la esquiva más la espera
{
  const { p, t, r } = partida();
  coloca(t, 300, 0); coloca(r, 560, 0);
  const inicios: number[] = [];
  let antes = t.estado;
  for (let i = 0; i < 360; i++) {
    p.paso([i % 2 === 0 ? B.BLO | (i % 8 < 4 ? B.DER : B.IZQ) : 0, 0]);
    if (t.estado === "rodar" && antes !== "rodar") inicios.push(i);
    antes = t.estado;
    if (t.x < 160 * U || t.x > 480 * U) t.x = 300 * U;   // que no se caiga del escenario
  }
  const huecos = inicios.slice(1).map((v, k) => v - inicios[k]);
  afirma(inicios.length >= 2, `machacando, esquiva más de una vez (${inicios.length})`);
  afirma(huecos.every((h) => h >= R + E), `entre esquivas pasa al menos ${R + E} ticks (huecos: ${huecos.join(", ")})`);
  afirma(inicios.length <= Math.ceil(360 / (R + E)) + 1, `en 6 s no caben más de ${Math.ceil(360 / (R + E)) + 1} esquivas (${inicios.length})`);
}
// 4b. Desde la guardia, mantener Bloqueo y tocar la dirección tampoco las encadena
{
  const { p, t, r } = partida();
  coloca(t, 300, 0); coloca(r, 560, 0);
  let n = 0, antes = t.estado;
  for (let i = 0; i < 120; i++) {
    p.paso([B.BLO | (i % 4 === 1 ? B.DER : 0), 0]);
    if (t.estado === "rodar" && antes !== "rodar") n++;
    antes = t.estado;
    if (t.x > 480 * U) t.x = 300 * U;
  }
  afirma(n <= Math.ceil(120 / (R + E)) + 1, `con la guardia mantenida y tocando la dirección: ${n} esquivas en 2 s (máximo ${Math.ceil(120 / (R + E)) + 1})`);
  afirma(n >= 1, "desde la guardia sí se puede rodar");
}
// 4c. Durante la espera, Bloqueo + dirección cubre en vez de esquivar (no se pierde la defensa)
{
  const { p, t, r } = partida();
  coloca(t, 300, 0); coloca(r, 560, 0);
  p.paso([B.BLO | B.DER, 0]);
  afirma(t.estado === "rodar", "primera esquiva");
  for (let i = 0; i < R; i++) p.paso([0, 0]);
  p.paso([B.BLO | B.DER, 0]);
  afirma(t.estado === "guardia", `recién terminada, Bloqueo + dirección se cubre (está en ${t.estado})`);
  for (let i = 0; i < E + 2; i++) p.paso([B.BLO, 0]);
  p.paso([B.BLO | B.DER, 0]); p.paso([B.BLO, 0]);
  afirma(t.estado === "rodar", `pasada la espera vuelve a poder rodar (está en ${t.estado})`);
}
// 4d. La invulnerabilidad dura exactamente su ventana; y encadenadas, la segunda protege menos y recupera más tarde
{
  const { p, t, r } = partida();
  coloca(t, 300, 0); coloca(r, 560, 0);
  p.paso([B.BLO | B.ABA, 0]);
  const inv: number[] = [];
  while (t.estado === "esquiva") { if (p.invulnerable(t)) inv.push(t.t); p.paso([0, 0]); }
  afirma(inv[0] === CFG.ESQUIVA_INI && inv[inv.length - 1] === CFG.ESQUIVA_FIN, `esquiva en el sitio invulnerable de ${CFG.ESQUIVA_INI} a ${CFG.ESQUIVA_FIN} (fue de ${inv[0]} a ${inv[inv.length - 1]})`);
  for (let i = 0; i < E + 2; i++) p.paso([0, 0]);
  p.paso([B.BLO | B.ABA, 0]);
  afirma(t.estado === "esquiva" && t.esquivasSeguidas === 1, "segunda esquiva dentro de la ventana de fatiga");
  afirma(t.invulFin < CFG.ESQUIVA_FIN && t.esquivaExtra > 0, `encadenada: invulnerable menos (hasta ${t.invulFin}) y ${t.esquivaExtra} ticks más de recuperación`);
  let dura = 0;
  while (t.estado === "esquiva") { dura++; p.paso([0, 0]); }
  afirma(dura === CFG.ESQUIVA_TOTAL + t.esquivaExtra, `la esquiva encadenada dura ${CFG.ESQUIVA_TOTAL} + ${t.esquivaExtra} (duró ${dura})`);
}
// 4e. Castigo: una esquiva leída se castiga en su recuperación, y si quien esquivó machaca otra, se le agarra
{
  // el rival esquiva en el sitio; Torvrena suelta el Ligero para que pegue justo cuando acaba la invulnerabilidad
  const { p, t, r } = partida();
  coloca(t, 300, 0); coloca(r, 330, 0, -1);
  p.paso([0, B.BLO | B.ABA]);
  afirma(r.estado === "esquiva", "el rival esquiva en el sitio");
  for (let i = 0; i < CFG.ESQUIVA_FIN - 3; i++) p.paso([0, 0]);
  p.paso([B.LIG, 0]);
  for (let i = 0; i < 12; i++) p.paso([0, 0]);
  afirma(r.porcentaje > 0, "el Ligero castiga la recuperación de la esquiva");
}
{
  // el rival esquiva el primer golpe y después machaca Bloqueo + Abajo: ya no puede esquivar, se cubre y el agarre le gana
  const { p, t, r } = partida();
  coloca(t, 300, 0); coloca(r, 330, 0, -1);
  p.paso([B.LIG, B.BLO | B.ABA]);
  // el Ligero va al ritmo lento (datos/ritmo.ts): se espera a que termine
  for (let i = 0; i < 22; i++) p.paso([0, i % 2 ? B.BLO | B.ABA : B.ABA]);
  afirma(r.porcentaje === 0, "el primer Ligero lo esquiva");
  p.paso([B.AGA, B.BLO | B.ABA]);
  for (let i = 0; i < 12; i++) p.paso([0, i % 2 ? B.BLO | B.ABA : B.ABA]);
  afirma(r.estado === "agarrado", `al machacar la esquiva durante la espera se cubre y le agarran (está en ${r.estado})`);
}
// 4f. Tras recibir un golpe, la defensa sigue funcionando: sale del aturdimiento y puede esquivar
{
  const { p, t, r } = partida();
  coloca(t, 300, 0); coloca(r, 330, 0, -1);
  p.paso([B.LIG, 0]);
  for (let i = 0; i < 8; i++) p.paso([0, 0]);
  afirma(r.porcentaje > 0, "recibe el Ligero");
  let n = 0;
  while (r.estado !== "quieto" && r.estado !== "aire" && n++ < 120) p.paso([0, 0]);
  p.paso([0, B.BLO | B.IZQ]);
  afirma(r.estado === "rodar" || r.estado === "esquivaAire", `tras el aturdimiento esquiva sin esperar (no había esquivado; está en ${r.estado})`);
}
// 4g. En el aire: una esquiva por vuelo, que también pone la espera (no puede aterrizar y rodar al instante)
{
  const { p, t, r } = partida();
  coloca(r, 560, 0); coloca(t, 300, 70); t.estado = "aire";
  p.paso([B.BLO | B.DER, 0]);
  afirma(t.estado === "esquivaAire", "esquiva en el aire");
  let n = 0;
  while (t.suelo < 0 && n++ < 200) p.paso([0, 0]);
  while (t.estado === "aterrizaje" && n++ < 220) p.paso([0, 0]);
  const listo = t.esquivaLista;
  if (p.tick < listo) {
    p.paso([B.BLO | B.DER, 0]);
    afirma(t.estado !== "rodar", "recién aterrizada tras esquivar en el aire, todavía no puede rodar");
  } else ok++;
  while (p.tick < listo + 1) p.paso([0, 0]);
  p.paso([B.BLO | B.DER, 0]);
  afirma(t.estado === "rodar", "pasada la espera, rueda");
}
// 4h. Recibir un golpe en el aire devuelve la esquiva aérea (como antes); pasada la espera se puede volver a usar
{
  const { p, t, r } = partida();
  coloca(t, 300, 0); coloca(r, 330, 50, -1); r.estado = "aire";
  p.paso([0, B.BLO]);
  afirma(r.estado === "esquivaAire" && r.esquivaAireUsada, "el rival gasta su esquiva aérea");
  for (let i = 0; i < CFG.ESQUIVA_AIRE_TOTAL + 1; i++) { p.paso([0, 0]); r.y = (SUELO - 50) * U; r.vy = 0; r.suelo = -1; }
  r.x = 324 * U;
  (p as any).iniciarGolpe(t, "ligero_arriba");
  for (let i = 0; i < 10 && r.porcentaje === 0; i++) { p.paso([0, 0]); r.y = (SUELO - 40) * U; r.vy = 0; r.suelo = -1; }
  afirma(r.porcentaje > 0 && !r.esquivaAireUsada, "al recibir el golpe en el aire recupera la esquiva aérea");
  let n = 0;
  while ((r.estado === "aturdido" || p.tick < r.esquivaLista) && n++ < 300) { p.paso([0, 0]); if (r.suelo >= 0) { r.y = (SUELO - 60) * U; r.suelo = -1; r.estado = r.estado === "aturdido" ? "aturdido" : "aire"; } }
  if (r.estado !== "aire") { r.estado = "aire"; r.y = (SUELO - 60) * U; r.suelo = -1; }
  p.paso([0, B.BLO]);
  afirma(r.estado === "esquivaAire", `fuera del aturdimiento y pasada la espera vuelve a esquivar en el aire (está en ${r.estado})`);
}

// ---------- 5. Golpe fallado: recupera más que el acertado ----------
{
  const dura = (dx: number) => {
    const { p, t, r } = partida();
    coloca(t, 300, 0); t.estado = "quieto"; coloca(r, 300 + dx, 0, -1); r.estado = "quieto";
    p.paso([B.MED, 0]);
    // el reloj del golpe (sin la pausa de impacto, que solo tiene el que acierta)
    let n = 0, i = 0;
    while (t.estado === "ataque" && i++ < 80) { n = t.golpeT; p.paso([0, 0]); }
    return { n, acerto: r.porcentaje > 0 };
  };
  const fallo = dura(200), acierto = dura(30);
  afirma(!fallo.acerto && acierto.acerto, "un Medio falla y el otro acierta");
  afirma(fallo.n - acierto.n >= CFG.FALLO_RECUPERACION - 1, `fallado recupera ${CFG.FALLO_RECUPERACION} ticks más (fallado ${fallo.n}, acertado ${acierto.n})`);
}
// 6. Tras fallar un golpe no se puede esquivar enseguida (ni cancelar el golpe fallado en esquiva)
{
  const { p, t, r } = partida();
  coloca(t, 300, 0); coloca(r, 560, 0);
  p.paso([B.LIG, 0]);
  while (t.estado === "ataque") p.paso([0, 0]);
  p.paso([B.BLO | B.DER, 0]);
  afirma(t.estado !== "rodar", `justo después de fallar el Ligero no rueda (está en ${t.estado})`);
  for (let i = 0; i < CFG.FALLO_SIN_ESQUIVA + 2; i++) p.paso([B.BLO, 0]);
  p.paso([B.BLO | B.DER, 0]); p.paso([B.BLO, 0]);
  afirma(t.estado === "rodar", `pasados ${CFG.FALLO_SIN_ESQUIVA} ticks, sí (está en ${t.estado})`);
}
// 7. El cuerpo se adelanta con el golpe: el brazo es vulnerable hasta donde empieza la hoja, y luego deja de serlo
{
  const { p, t } = partida();
  coloca(t, 300, 0); t.estado = "quieto";
  (p as any).iniciarGolpe(t, "medio");
  const caja = TORVRENA.golpes.medio!.cajas[0];
  const visto: number[] = [];
  let borde = 0;
  for (let i = 0; i < 30 && t.estado === "ataque"; i++) {
    p.paso([0, 0]);
    const ex = p.extendidos(t);
    if (ex.length) { visto.push(t.golpeT); borde = Math.max(borde, ...ex.map((r) => r.x2)); }
  }
  afirma(visto[0] === caja.ini && visto[visto.length - 1] === caja.fin + CFG.CUERPO_EXTENDIDO, `el brazo es vulnerable de ${caja.ini} a ${caja.fin + CFG.CUERPO_EXTENDIDO} (fue de ${visto[0]} a ${visto[visto.length - 1]})`);
  afirma(borde === (300 + caja.x + caja.w - (TORVRENA.disjunto ?? 0)) * U, `llega hasta donde empieza la hoja, no hasta la punta (${borde / U - 300} px)`);
}
// 8. Castigo del fallo por la mano: el Medio de Torvrena no alcanza al maniquí, pero el Ligero del maniquí alcanza su brazo
{
  const prueba = (cuando: number) => {
    const { p, t, r } = partida();
    coloca(t, 300, 0); t.estado = "quieto"; coloca(r, 351, 0, -1); r.estado = "quieto";
    for (let i = 0; i < 30; i++) {
      p.paso([i === 0 ? B.MED : 0, i === cuando ? B.LIG : 0]);
      t.x = 300 * U; r.x = 351 * U;
    }
    return { torvrena: t.porcentaje, maniqui: r.porcentaje };
  };
  const castigo = prueba(12), tarde = prueba(24);   // el Medio va al ritmo lento (datos/ritmo.ts): el brazo sale más tarde
  afirma(castigo.maniqui === 0, "el Medio de Torvrena no llega al maniquí");
  afirma(castigo.torvrena > 0, "el Ligero del maniquí le da en el brazo mientras golpea (castigo del fallo)");
  afirma(tarde.torvrena === 0, "si llega tarde, cuando ya recogió el brazo, no le da (no golpea a distancia)");
}

console.log(`${ok} bien, ${fallos} fallos`);
if (fallos) process.exitCode = 1;
