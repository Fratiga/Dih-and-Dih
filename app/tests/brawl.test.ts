/* Pruebas de la simulación de Brawl (docs/juego-de-pelea.md). Desde app/: node tests/brawl.test.ts */
import { Partida } from "../src/brawl/sim/partida.ts";
import { B } from "../src/brawl/sim/tipos.ts";
import type { ConfigPartida, DefEscenario, Entrada, Luchador } from "../src/brawl/sim/tipos.ts";
import { U } from "../src/brawl/sim/cfg.ts";
import { MANIQUI_LIGERO, MANIQUI_PESADO } from "../src/brawl/datos/maniquies.ts";
import { BRAWL_PRUEBA, DUEL_PRUEBA } from "../src/brawl/datos/escenarios.ts";
import { TORVRENA } from "../src/brawl/datos/personajes/torvrena.ts";

let fallos = 0, ok = 0;
const afirma = (c: boolean, m: string) => { if (c) ok++; else { fallos++; console.log("FALLA:", m); } };

function partida(n = 2, extra: Partial<ConfigPartida> = {}, esc: DefEscenario = DUEL_PRUEBA): Partida {
  return new Partida({
    escenario: esc,
    jugadores: Array.from({ length: n }, (_, i) => ({ pj: i % 2 ? MANIQUI_PESADO : MANIQUI_LIGERO, equipo: i })),
    vidas: 3, tiempo: 0, fuegoAmigo: false, semilla: 7, ...extra,
  });
}
function correr(p: Partida, ticks: number, ent: (t: number) => Entrada[] = () => []): void {
  for (let i = 0; i < ticks; i++) p.paso(ent(i));
}
/* Coloca a un luchador en el suelo del escenario de Duel (y = 250) */
function poner(p: Partida, l: Luchador, x: number, dir: 1 | -1 = 1): void {
  l.x = x * U; l.y = 250 * U; l.suelo = 0; l.dir = dir; l.vx = l.vy = l.ix = l.iy = 0; l.estado = "quieto"; l.t = 0;
  void p;
}

// 1. Determinismo: mismas entradas, mismo resultado
{
  const guion = (semilla: number) => {
    let s = semilla;
    const azar = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    const ents: Entrada[][] = [];
    for (let t = 0; t < 900; t++) ents.push([0, 1, 2, 3].map(() => (azar() < 0.3 ? Math.floor(azar() * 512) : 0)));
    return ents;
  };
  const ents = guion(42);
  const a = partida(4, {}, BRAWL_PRUEBA), b = partida(4, {}, BRAWL_PRUEBA);
  correr(a, 900, (t) => ents[t]); correr(b, 900, (t) => ents[t]);
  afirma(a.instantanea() === b.instantanea(), "dos partidas con las mismas entradas terminan igual");
  afirma(a.luchadores.some((l) => l.porcentaje > 0), "con entradas al azar alguien recibe golpes");
}

// 2. Aparecer y quedarse quieto en el suelo
{
  const p = partida();
  correr(p, 10);
  afirma(p.luchadores.every((l) => l.suelo === 0 && l.estado === "quieto"), "los luchadores empiezan quietos en el suelo");
}

// 3. Salto completo, salto corto y doble salto
{
  const alturaMax = (ent: (t: number) => Entrada) => {
    const p = partida(1);
    const l = p.luchadores[0];
    l.x = 320 * U;
    correr(p, 5);
    let min = l.y;
    for (let t = 0; t < 80; t++) { p.paso([ent(t)]); min = Math.min(min, l.y); }
    return (250 * U - min) / U;
  };
  const completo = alturaMax((t) => (t < 30 ? B.SAL : 0));
  const corto = alturaMax((t) => (t < 1 ? B.SAL : 0));
  const doble = alturaMax((t) => (t < 22 || (t >= 24 && t < 30) ? B.SAL : 0));
  afirma(completo > 80 && completo < 120, `salto completo de unos 96 px (${completo})`);
  afirma(corto < completo * 0.6, `el salto corto es más bajo (${corto} frente a ${completo})`);
  afirma(doble > completo + 40, `el doble salto sube más (${doble})`);
  const triple = alturaMax((t) => (t < 22 || (t >= 24 && t < 30) || (t >= 34 && t < 40) ? B.SAL : 0));
  afirma(Math.abs(triple - doble) < 1, "no hay tercer salto");
}

// 4. Plataforma atravesable: se sube saltando desde abajo y se baja pulsando abajo
{
  const p = partida(1, {}, BRAWL_PRUEBA);
  const l = p.luchadores[0];
  l.x = 176 * U;
  correr(p, 5);
  correr(p, 60, (t) => [t < 25 ? B.SAL : 0]);
  afirma(l.suelo === 1 && l.y === 200 * U, `aterriza en la plataforma (suelo ${l.suelo}, y ${l.y / U})`);
  correr(p, 4);
  correr(p, 30, (t) => [t === 0 ? B.ABA : 0]);
  afirma(l.y > 200 * U, "abajo la hace atravesar hacia el suelo");
}

// 5. Salto en pared
{
  const p = partida(1);
  const l = p.luchadores[0];
  l.x = 119 * U; l.y = 320 * U; l.suelo = -1; l.estado = "aire"; l.vy = 0;
  p.paso([B.SAL]);
  afirma(l.paredUsada && l.vx < 0 && l.vy < 0, "salta en la pared alejándose de ella");
  correr(p, 3);
  p.paso([B.SAL]);
  afirma(l.saltosUsados === 1, "el segundo salto ya es el salto en el aire");
}

// 6. Un golpe: daño, aturdimiento y medidor
{
  const p = partida(2);
  const [a, d] = p.luchadores;
  poner(p, a, 300, 1); poner(p, d, 320, -1);
  correr(p, 12, (t) => [t === 0 ? B.LIG : 0, 0]);
  afirma(d.porcentaje === 3, `el jab suma 3 % (${d.porcentaje})`);
  afirma(a.medidor === 3 && d.medidor === 2, `el medidor sube al golpear y al recibir (${a.medidor}, ${d.medidor})`);
}

// 7. El retroceso crece con el porcentaje
{
  const distancia = (porc: number) => {
    const p = partida(2);
    const [a, d] = p.luchadores;
    poner(p, a, 260, 1); poner(p, d, 290, -1);
    d.porcentaje = porc;
    correr(p, 80, (t) => [t === 0 ? B.FUE : 0, 0]);
    return d.x / U - 290;
  };
  const a0 = distancia(0), a100 = distancia(100);
  afirma(a100 > a0 * 2, `a 100 % sale mucho más lejos que a 0 % (${a100.toFixed(0)} frente a ${a0.toFixed(0)})`);
}

// 8. Influencia direccional: cambia el ángulo de salida
{
  const salida = (ent: Entrada) => {
    const p = partida(2);
    const [a, d] = p.luchadores;
    poner(p, a, 260, 1); poner(p, d, 290, -1);
    d.porcentaje = 80;
    for (let t = 0; t < 40; t++) {
      p.paso([t === 0 ? B.FUE : 0, ent]);
      if (d.ix !== 0 || d.iy !== 0) return Math.atan2(-d.iy, d.ix) * 180 / Math.PI;
    }
    return NaN;
  };
  const sin = salida(0), arriba = salida(B.ARR), abajo = salida(B.ABA);
  afirma(arriba > sin + 5 && abajo < sin - 5, `inclinar cambia el ángulo (${abajo.toFixed(1)}, ${sin.toFixed(1)}, ${arriba.toFixed(1)})`);
  afirma(arriba - sin <= 15.5, "como mucho 15 grados");
}

// 9. Parada: anula el golpe y paraliza al atacante
{
  const p = partida(2);
  const [a, d] = p.luchadores;
  poner(p, a, 300, 1); poner(p, d, 320, -1);
  // el jab golpea en su tick 3; la parada está activa del 1 al 6
  correr(p, 30, (t) => [t === 0 ? B.LIG : 0, t === 1 ? B.BLO : 0]);
  afirma(d.porcentaje === 0, "la parada anula el daño");
  afirma(p.eventos.length >= 0 && a.estado === "paralizado", `el atacante queda paralizado (${a.estado})`);
}

// 10. Un golpe alcanza a varios rivales una sola vez cada uno
{
  const p = partida(3);
  const [a, b, c2] = p.luchadores;
  poner(p, a, 320, 1); poner(p, b, 345, -1); poner(p, c2, 295, 1);
  correr(p, 30, (t) => [t === 0 ? B.FUE | B.ABA : 0, 0, 0]);
  afirma(b.porcentaje === 12 && c2.porcentaje === 12, `el golpe fuerte abajo alcanza a los dos lados (${b.porcentaje}, ${c2.porcentaje})`);
}

// 11. Equipos sin fuego amigo
{
  const p = new Partida({ escenario: DUEL_PRUEBA, jugadores: [{ pj: MANIQUI_LIGERO, equipo: 0 }, { pj: MANIQUI_LIGERO, equipo: 0 }, { pj: MANIQUI_PESADO, equipo: 1 }], vidas: 3, tiempo: 0, fuegoAmigo: false, semilla: 1 });
  const [a, compa] = p.luchadores;
  poner(p, a, 300, 1); poner(p, compa, 320, -1);
  correr(p, 20, (t) => [t === 0 ? B.LIG : 0, 0, 0]);
  afirma(compa.porcentaje === 0, "no se golpea al compañero");
}

// 12. Eliminación con crédito y pérdida de vida
{
  const p = partida(2);
  const [a, d] = p.luchadores;
  poner(p, a, 260, 1); poner(p, d, 290, -1);
  d.porcentaje = 300;
  correr(p, 240, (t) => [t === 0 ? B.FUE : 0, 0]);
  afirma(d.vidas === 2 && a.kos === 1, `a 300 % el golpe fuerte elimina y cuenta para el atacante (vidas ${d.vidas}, kos ${a.kos})`);
  afirma(d.estado !== "ko" && d.estado !== "fuera", "reaparece");
}

// 13. Los dos últimos caen a la vez: muerte súbita
{
  const p = partida(2, { vidas: 1 });
  const [a, d] = p.luchadores;
  a.x = -500 * U; d.x = 1200 * U;
  correr(p, 1);
  afirma(p.muerteSubita && p.fin === null, "caer a la vez lleva a muerte súbita");
  afirma(a.vidas === 1 && d.vidas === 1 && a.porcentaje === 150, "con 1 vida y al 150 %");
  correr(p, 220);
  d.x = 1200 * U;
  correr(p, 2);
  afirma(p.fin !== null && p.fin.ganadores[0] === 0, "el que sobrevive gana");
}

// 14. Partida por tiempo: gana quien tiene más puntos
{
  const p = partida(2, { vidas: 0, tiempo: 120 });
  p.luchadores[0].kos = 1;
  correr(p, 130);
  afirma(p.fin !== null && p.fin.ganadores.length === 1 && p.fin.ganadores[0] === 0, "con más eliminaciones gana al acabar el tiempo");
  const q = partida(2, { vidas: 0, tiempo: 60 });
  correr(q, 61);
  afirma(q.muerteSubita, "empate a puntos: muerte súbita");
}

// 15. Un proyectil parado vuelve hacia quien lo lanzó
{
  const p = partida(2);
  const [a, d] = p.luchadores;
  poner(p, a, 220, 1); poner(p, d, 300, -1);
  let paro = false;
  for (let t = 0; t < 60 && !paro; t++) {
    const pr = p.proyectiles[0];
    const cerca = pr && Math.abs(pr.x - d.x) < 36 * U;
    p.paso([t === 0 ? B.ESP : 0, cerca ? B.BLO : 0]);
    if (p.eventos.some((e) => e.tipo === "parada")) paro = true;
  }
  afirma(paro && p.proyectiles.length === 1 && p.proyectiles[0].dueno === 1 && p.proyectiles[0].vx < 0, "la parada devuelve el proyectil");
}

// 16. Tech: pulsar Defensa justo antes de chocar con el suelo
{
  const p = partida(2);
  const [a, d] = p.luchadores;
  poner(p, a, 300, 1); poner(p, d, 320, -1);
  d.porcentaje = 60;
  let tech = false, tumbado = false;
  for (let t = 0; t < 120; t++) {
    const cerca = d.estado === "aturdido" && d.volteo && d.suelo < 0 && d.y > 230 * U && d.vy + d.iy > 0;
    p.paso([t === 0 ? B.ABA | B.LIG : t === 4 ? 0 : 0, cerca ? B.BLO : 0]);
    if (p.eventos.some((e) => e.tipo === "tech")) tech = true;
    if (d.estado === "tumbado") tumbado = true;
  }
  // con el abajo-ataque (ángulo bajo) puede que no salga girando; se comprueba con un lanzamiento directo
  if (!tech) {
    const q = partida(2);
    const e = q.luchadores[1];
    e.x = 320 * U; e.y = 200 * U; e.suelo = -1; e.estado = "aturdido"; e.volteo = true; e.aturdido = 60; e.iy = 6 * U;
    for (let t = 0; t < 40; t++) {
      q.paso([0, e.y > 238 * U ? B.BLO : 0]);
      if (q.eventos.some((ev) => ev.tipo === "tech")) tech = true;
    }
  }
  afirma(tech, "pulsar Defensa al chocar hace tech");
  void tumbado;
}

// 17. Esquiva aérea: una por vuelo
{
  const p = partida(1);
  const l = p.luchadores[0];
  l.x = 320 * U;
  correr(p, 5);
  correr(p, 12, (t) => [t < 8 ? B.SAL : 0]);
  p.paso([B.BLO | B.DER]);
  afirma(l.estado === "esquivaAire" && l.vx > 0, "esquiva aérea con dirección");
  correr(p, 25);
  p.paso([B.BLO]);
  afirma(l.estado !== "esquivaAire", "no hay segunda esquiva aérea en el mismo vuelo");
}

// 18. Al borde de una plataforma sólida con medio cuerpo fuera: sigue de pie, sin aterrizar cada tick
{
  const p = partida(2);
  const l = p.luchadores[1];
  poner(p, l, 126, -1);
  let aterrizajes = 0;
  for (let t = 0; t < 30; t++) { p.paso([0, 0]); aterrizajes += p.eventos.filter((e) => e.tipo === "aterrizaje").length; }
  afirma(aterrizajes === 0 && l.suelo === 0, `se queda de pie en el borde (aterrizajes ${aterrizajes})`);
}

// 19. Guardia: el golpe no hace daño, gasta aguante y deja al defensor en guardia
{
  const p = partida(2);
  const [a, d] = p.luchadores;
  poner(p, a, 300, 1); poner(p, d, 322, -1);
  let bloqueo = false;
  for (let t = 0; t < 30; t++) { p.paso([t === 10 ? B.MED : 0, B.BLO]); if (p.eventos.some((e) => e.tipo === "bloqueo")) bloqueo = true; }
  afirma(bloqueo && d.porcentaje === 0, `la guardia bloquea sin daño (${d.porcentaje} %)`);
  afirma(d.aguante < 10000, "bloquear gasta aguante");
}

// 20. Guardia rota cuando se acaba el aguante
{
  const p = partida(2);
  const [a, d] = p.luchadores;
  poner(p, a, 300, 1); poner(p, d, 322, -1);
  for (let t = 0; t < 10; t++) p.paso([0, B.BLO]);
  d.aguante = 300;
  for (let t = 0; t < 20; t++) p.paso([t === 0 ? B.FUE : 0, B.BLO]);
  afirma(d.estado === "guardiaRota", `la guardia se rompe (${d.estado})`);
}

// 21. El agarre gana a la guardia y el lanzamiento hace daño
{
  const p = partida(2);
  const [a, d] = p.luchadores;
  poner(p, a, 300, 1); poner(p, d, 322, -1);
  for (let t = 0; t < 12; t++) p.paso([t === 0 ? B.AGA : 0, B.BLO]);
  afirma(a.estado === "agarrando" && d.estado === "agarrado", `agarra a quien bloquea (${a.estado}, ${d.estado})`);
  for (let t = 0; t < 30; t++) p.paso([t === 0 ? B.DER : 0, 0]);
  afirma(d.porcentaje === 8 && d.estado !== "agarrado", `el lanzamiento adelante hace 8 % (${d.porcentaje})`);
}

// 22. Escapar del agarre pulsando Agarre a tiempo
{
  const p = partida(2);
  const [a, d] = p.luchadores;
  poner(p, a, 300, 1); poner(p, d, 322, -1);
  let agarrado = -1;
  for (let t = 0; t < 30; t++) {
    p.paso([t === 0 ? B.AGA : 0, agarrado >= 0 && t === agarrado + 2 ? B.AGA : 0]);
    if (agarrado < 0 && d.estado === "agarrado") agarrado = t;
  }
  afirma(agarrado >= 0 && d.porcentaje === 0 && a.estado !== "agarrando", `se suelta del agarre (${a.estado})`);
}

// 23. Un golpe gana al agarre
{
  const p = partida(2);
  const [a, d] = p.luchadores;
  poner(p, a, 300, 1); poner(p, d, 322, -1);
  for (let t = 0; t < 20; t++) p.paso([t === 0 ? B.AGA : 0, t === 0 ? B.LIG : 0]);
  afirma(a.porcentaje > 0 && a.estado !== "agarrando" && d.estado !== "agarrado", "el ligero interrumpe el agarre");
}

// ---------- Torvrena ----------
const conTorvrena = () => new Partida({ escenario: DUEL_PRUEBA, jugadores: [{ pj: TORVRENA, equipo: 0 }, { pj: MANIQUI_LIGERO, equipo: 1 }], vidas: 3, tiempo: 0, fuegoAmigo: false, semilla: 1 });

// 24. Arpón encadenado: engancha, la cadena no deja alejarse y tirar acerca al rival
{
  const p = conTorvrena();
  const [t, d] = p.luchadores;
  poner(p, t, 200, 1); poner(p, d, 300, -1);
  for (let k = 0; k < 30; k++) p.paso([k === 0 ? B.ESP : 0, 0]);
  afirma(!!p.marca(d, "enganchado", 0) && t.recursos.arpones === 2, `el arpón engancha (arpones ${t.recursos.arpones})`);
  d.ix = 20 * U;
  for (let k = 0; k < 20; k++) p.paso([0, 0]);
  afirma(Math.abs(d.x - t.x) <= 151 * U, `la cadena no lo deja alejarse (${Math.round(Math.abs(d.x - t.x) / U)} px)`);
  for (let k = 0; k < 12; k++) p.paso([0, 0]);
  const antes = Math.abs(d.x - t.x);
  for (let k = 0; k < 30; k++) p.paso([k === 0 ? B.ESP : 0, 0]);
  afirma(Math.abs(d.x - t.x) < antes && !p.marca(d, "enganchado") && t.recursos.arpones === 3, `tirar de la cadena lo acerca y el arpón vuelve (${t.recursos.arpones})`);
}

// 25. Un arpón que falla queda en el escenario y se recoge
{
  const p = conTorvrena();
  const [t, d] = p.luchadores;
  poner(p, t, 200, 1); poner(p, d, 470, -1);
  for (let k = 0; k < 60; k++) p.paso([k === 0 ? B.ESP : 0, 0]);
  const arp = p.construcciones.find((c) => c.tipo === "arpon");
  afirma(!!arp && t.recursos.arpones === 2, "el arpón fallado queda en el suelo");
  for (let k = 0; k < 400 && t.recursos.arpones < 3; k++) p.paso([B.DER, 0]);
  afirma(t.recursos.arpones === 3, `al pasar por encima lo recoge (${t.recursos.arpones})`);
}

// 26. Trampa de mandíbula: se arma, atrapa y hace daño
{
  const p = conTorvrena();
  const [t, d] = p.luchadores;
  poner(p, t, 200, 1); poner(p, d, 330, -1);
  for (let k = 0; k < 50; k++) p.paso([k === 0 ? B.ESP | B.ABA : 0, 0]);
  const tr = p.construcciones.find((c) => c.tipo === "trampa");
  afirma(!!tr && t.recursos.trampas === 1, "coloca una trampa");
  let pillado = false;
  for (let k = 0; k < 120 && !pillado; k++) { p.paso([0, B.IZQ]); if (p.marca(d, "atrapado")) pillado = true; }
  afirma(pillado && d.porcentaje === 5, `la trampa atrapa al que la pisa (${d.porcentaje} %)`);
  const x0 = d.x;
  for (let k = 0; k < 20; k++) p.paso([0, B.IZQ]);
  afirma(d.x === x0, "atrapado no puede moverse");
}

// 27. Estudiar a la presa: el siguiente golpe aturde más
{
  const aturdido = (estudiar: boolean) => {
    const p = conTorvrena();
    const [t, d] = p.luchadores;
    poner(p, t, 300, 1); poner(p, d, 326, -1);
    if (estudiar) for (let k = 0; k < 32; k++) p.paso([k === 0 ? B.ESP | B.DER : 0, 0]);
    for (let k = 0; k < 14; k++) { p.paso([k === 0 ? B.MED : 0, 0]); if (d.estado === "aturdido") return d.aturdido; }   // el Medio va al ritmo lento (datos/ritmo.ts)
    return 0;
  };
  const normal = aturdido(false), estudiado = aturdido(true);
  afirma(estudiado > normal, `el golpe a la presa estudiada aturde más (${estudiado} frente a ${normal})`);
}

// 28. Aguantar el impacto: dos veces por vida no la interrumpen
{
  const p = conTorvrena();
  const [t, d] = p.luchadores;
  poner(p, t, 300, 1); poner(p, d, 326, -1);
  for (let k = 0; k < 6; k++) p.paso([k === 0 ? B.FUE : 0, k === 0 ? B.LIG : 0]);
  afirma(t.estado === "ataque" && t.recursos.aguantar === 1 && t.porcentaje > 0, `aguanta el golpe y sigue atacando (${t.estado}, ${t.porcentaje} %)`);
}

// 29. Presa contra el suelo: el lanzamiento abajo deja al rival tumbado
{
  const p = conTorvrena();
  const [t, d] = p.luchadores;
  poner(p, t, 300, 1); poner(p, d, 326, -1);
  for (let k = 0; k < 12; k++) p.paso([k === 0 ? B.AGA : 0, 0]);
  let tumbado = false;
  for (let k = 0; k < 40; k++) { p.paso([k === 0 ? B.ABA : 0, 0]); if (d.estado === "tumbado") tumbado = true; }
  afirma(tumbado && d.porcentaje >= 9, `queda tumbado (${d.porcentaje} %)`);
}

// 30. Escalada: el arpón hacia arriba se clava en la pared y tira de ella
{
  const p = conTorvrena();
  const t = p.luchadores[0];
  t.x = 112 * U; t.y = 330 * U; t.suelo = -1; t.estado = "aire"; t.dir = 1;
  const y0 = t.y;
  let ancla = false;
  for (let k = 0; k < 30; k++) { p.paso([k === 0 ? B.ESP | B.ARR | B.DER : 0, 0]); if (t.ancla) ancla = true; }
  afirma(ancla && t.y < y0, `se engancha y sube (${Math.round((y0 - t.y) / U)} px)`);
}

// 31. Sin arpones, el arpón no sale
{
  const p = conTorvrena();
  const t = p.luchadores[0];
  poner(p, t, 300, 1);
  t.recursos.arpones = 0;
  p.paso([B.ESP, 0]);
  afirma(t.estado !== "ataque", "sin arpones no hay especial neutral");
}

// 32. Con el rival agarrado: Ligero lo deja cerca, Medio lo aleja, Fuerte remata con porcentaje alto
{
  const agarrarY = (boton: number, pct = 0) => {
    const p = partida(2);
    const [a, d] = p.luchadores;
    poner(p, a, 300, 1); poner(p, d, 322, -1); d.porcentaje = pct;
    for (let t = 0; t < 12; t++) p.paso([t === 0 ? B.AGA : 0, 0]);
    const x0 = d.x;
    for (let t = 0; t < 70; t++) p.paso([t === 0 ? boton : 0, 0]);
    return { p, a, d, lejos: Math.abs(d.x - x0) / U, dano: d.porcentaje - pct };
  };
  const lig = agarrarY(B.LIG), med = agarrarY(B.MED), fue = agarrarY(B.FUE), fueAlto = agarrarY(B.FUE, 120), medAlto = agarrarY(B.MED, 120);
  afirma(lig.dano === 3 && lig.lejos < 30, `Ligero hace poco y lo deja cerca (${lig.dano} %, ${lig.lejos.toFixed(0)} px)`);
  afirma(med.dano === 7 && med.lejos > lig.lejos * 2, `Medio hace más y lo aleja (${med.dano} %, ${med.lejos.toFixed(0)} px)`);
  afirma(fue.dano === 10 && fueAlto.lejos > medAlto.lejos, `Fuerte lanza más lejos que Medio con porcentaje alto (${fueAlto.lejos.toFixed(0)} contra ${medAlto.lejos.toFixed(0)} px)`);
}

// 33. Bloqueo con el rival agarrado: pasa por detrás y lo deja de espaldas y aturdido; Agarre otra vez lo suelta
{
  const p = partida(2);
  const [a, d] = p.luchadores;
  poner(p, a, 300, 1); poner(p, d, 322, -1);
  for (let t = 0; t < 12; t++) p.paso([t === 0 ? B.AGA : 0, 0]);
  p.paso([B.BLO, 0]);
  afirma(a.x > d.x && a.dir === -1 && d.dir === -1 && d.estado === "aturdido", `queda detrás y el rival de espaldas (${a.x / U} ${d.x / U}, ${d.estado})`);
  let libreA = -1;
  for (let t = 1; t < 40 && libreA < 0; t++) { p.paso([0, 0]); if (a.estado === "quieto") libreA = t; }
  afirma(libreA > 0 && libreA < 22, `se recupera antes que el aturdido (${libreA} ticks)`);
  const q = partida(2);
  const [a2, d2] = q.luchadores;
  poner(q, a2, 300, 1); poner(q, d2, 322, -1);
  for (let t = 0; t < 12; t++) q.paso([t === 0 ? B.AGA : 0, 0]);
  q.paso([B.AGA, 0]);
  afirma(a2.agarrado < 0 && d2.estado !== "agarrado" && d2.porcentaje === 0, "Agarre otra vez lo suelta sin daño");
}

// 34. Torvrena: Agarre + Especial le clava un arpón con cadena; Escalada sin nada arriba igual la impulsa
{
  const p = conTorvrena();
  const [t, d] = p.luchadores;
  poner(p, t, 300, 1); poner(p, d, 330, -1);
  for (let k = 0; k < 12; k++) p.paso([k === 0 ? B.AGA : 0, 0]);
  afirma(t.estado === "agarrando", `Torvrena agarra (${t.estado})`);
  for (let k = 0; k < 20; k++) p.paso([k === 0 ? B.ESP : 0, 0]);
  afirma(p.enganchadosDe(t).includes(d) && t.recursos.arpones === 2, `queda enganchado y gasta un arpón (${t.recursos.arpones})`);
  const q = conTorvrena();
  const [t2] = q.luchadores;
  poner(q, t2, 320, 1);
  let alto = 0;
  for (let k = 0; k < 30; k++) { q.paso([k === 0 ? B.ARR | B.ESP : B.ARR, 0]); alto = Math.max(alto, 250 - t2.y / U); }
  afirma(alto > 15, `Escalada sin donde clavarse sube igual (${alto.toFixed(0)} px)`);
}

// 35. Aéreos: la dirección elige el golpe y el botón su fuerza (Ligero sale antes y pega menos, Fuerte al revés)
{
  const aereo = (botones: number) => {
    const p = conTorvrena();
    const [t] = p.luchadores;
    poner(p, t, 320, 1);
    for (let k = 0; k < 8; k++) p.paso([k < 6 ? B.SAL : 0, 0]);
    p.paso([botones, 0]);
    return { id: t.golpe, g: p.golpeDe(t) };
  };
  const casos: [number, string][] = [
    [B.MED, "aire_neutro"], [B.DER | B.MED, "aire_adelante"], [B.IZQ | B.MED, "aire_atras"], [B.ARR | B.MED, "aire_arriba"], [B.ABA | B.MED, "aire_abajo"],
    [B.LIG, "aire_neutro_l"], [B.ARR | B.FUE, "aire_arriba_f"], [B.ABA | B.LIG, "aire_abajo_l"],
  ];
  for (const [bt, id] of casos) { const r = aereo(bt); afirma(r.id === id, `${id} sale con su dirección y botón (${r.id})`); }
  const l = aereo(B.DER | B.LIG).g!, m = aereo(B.DER | B.MED).g!, f = aereo(B.DER | B.FUE).g!;
  afirma(l.cajas[0].ini < m.cajas[0].ini && m.cajas[0].ini < f.cajas[0].ini, `Ligero sale antes y Fuerte después (${l.cajas[0].ini}, ${m.cajas[0].ini}, ${f.cajas[0].ini})`);
  afirma(l.cajas[0].dano < m.cajas[0].dano && m.cajas[0].dano < f.cajas[0].dano, `Fuerte pega más (${l.cajas[0].dano}, ${m.cajas[0].dano}, ${f.cajas[0].dano})`);
  afirma((l.aterrizaje ?? 0) < (f.aterrizaje ?? 0), "Fuerte castiga más al aterrizar a medias");
  afirma(aereo(B.ABA | B.LIG).g!.cajas[0].angulo < 180 && aereo(B.ABA | B.FUE).g!.cajas[0].angulo === 270, "abajo ligero levanta, abajo fuerte clava");
}

// 36. Correr: con dos toques en menos de 0,4 s o manteniendo Correr
{
  const p = conTorvrena();
  const [t] = p.luchadores;
  poner(p, t, 300, 1);
  const toques = [B.DER, B.DER, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, B.DER, B.DER, B.DER];
  for (const e of toques) p.paso([e, 0]);
  afirma(t.estado === "correr", `dos toques separados por 0,3 s: corre (${t.estado})`);
  const q = conTorvrena();
  const [t2] = q.luchadores;
  poner(q, t2, 300, 1);
  for (let k = 0; k < 4; k++) q.paso([B.DER | B.COR, 0]);
  afirma(t2.estado === "correr", `con Correr mantenido corre sin doble toque (${t2.estado})`);
}

// 37. Especiales en el aire de Torvrena: arpón en picado, estudiar casi suspendida y trampa lanzada que cae y se arma
{
  const enElAire = () => {
    const p = conTorvrena();
    const [t, d] = p.luchadores;
    poner(p, t, 300, 1); poner(p, d, 420, -1);
    for (let k = 0; k < 8; k++) p.paso([k < 6 ? B.SAL : 0, 0]);
    return { p, t, d };
  };
  {
    const { p, t } = enElAire();
    p.paso([B.ESP, 0]);
    afirma(t.golpe === "esp_neutral_aire", `en el aire sale el arpón en picado (${t.golpe})`);
    for (let k = 0; k < 12; k++) p.paso([0, 0]);
    afirma(p.proyectiles.length === 1 && p.proyectiles[0].vy > 0, "el arpón va hacia abajo");
  }
  {
    const { p, t } = enElAire();
    const sinEstudiar = enElAire();
    p.paso([B.DER | B.ESP, 0]); sinEstudiar.p.paso([0, 0]);
    for (let k = 0; k < 20; k++) { p.paso([0, 0]); sinEstudiar.p.paso([0, 0]); }
    afirma(t.golpe === "esp_lado_aire" && t.y < sinEstudiar.t.y, `estudiar desde arriba la deja más alta que caer sin más (${(t.y / U).toFixed(0)} contra ${(sinEstudiar.t.y / U).toFixed(0)})`);
  }
  {
    const { p, t } = enElAire();
    p.paso([B.ABA | B.ESP, 0]);
    afirma(t.golpe === "esp_abajo_aire" && t.recursos.trampas === 1, `en el aire lanza la trampa (${t.golpe}, quedan ${t.recursos.trampas})`);
    for (let k = 0; k < 80; k++) p.paso([0, 0]);
    const tr = p.construcciones.find((c) => c.tipo === "trampa");
    afirma(!!tr && !tr.cae && tr.y === 250 * U, `la trampa cae y queda en el suelo (${tr ? tr.y / U : "ninguna"})`);
  }
}

console.log(`${ok} bien, ${fallos} fallos`);
if (fallos) process.exit(1);
