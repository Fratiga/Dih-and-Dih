/* Pruebas del kit de Laia (docs/brawl/laia-kit.md): movimientos propios, Ataque furtivo, ballesta de mano, Leer las intenciones,
   Esconderse, Manos largas, Forma ajena, Esquiva asombrosa, Evasión, estocada a fondo, Estocada al cielo y «Por la
   espalda». Desde app/: node tests/brawl-laia.test.ts */
import { Partida } from "../src/brawl/sim/partida.ts";
import { B } from "../src/brawl/sim/tipos.ts";
import type { DefPersonaje, Luchador } from "../src/brawl/sim/tipos.ts";
import { U } from "../src/brawl/sim/cfg.ts";
import { MANIQUI_LIGERO, PERSONAJES, PERSONAJES_PRUEBA } from "../src/brawl/datos/maniquies.ts";
import { FORMAS_LAIA, LAIA } from "../src/brawl/datos/personajes/laia.ts";
import { marcoComun } from "../src/brawl/arte/marco-comun.ts";
import { TORVRENA } from "../src/brawl/datos/personajes/torvrena.ts";
import { DUEL_PRUEBA } from "../src/brawl/datos/escenarios.ts";
import { IABasica } from "../src/brawl/ia/basica.ts";

let fallos = 0, ok = 0;
const afirma = (c: boolean, m: string) => { if (c) ok++; else { fallos++; console.log("FALLA:", m); } };
const { ABA, DER, IZQ, ARR, LIG, MED, FUE, AGA } = B;

/* el suelo de DUEL_PRUEBA va de x 130 a 510 */
function partida(xc = 300, xr = 330, rival: DefPersonaje = MANIQUI_LIGERO, semilla = 3) {
  const p = new Partida({ escenario: DUEL_PRUEBA, jugadores: [{ pj: LAIA, equipo: 0 }, { pj: rival, equipo: 1 }], vidas: 3, tiempo: 0, fuegoAmigo: false, semilla });
  p.paso([0, 0]);
  const [c, r] = p.luchadores;
  c.x = xc * U; c.dir = 1; r.x = xr * U; r.dir = -1;
  c.recursos.esquivaT = 1e9;   // sin la Esquiva asombrosa, salvo donde se prueba
  p.paso([0, 0]); p.paso([0, 0]);
  return { p, c, r };
}
function meter(p: Partida, c: Luchador, entradas: number[], despues = 4, rival = 0): string | null {
  let golpe: string | null = null;
  for (const e of [...entradas, ...Array(despues).fill(0)]) { p.paso([e, rival]); if (!golpe && c.estado === "ataque") golpe = c.golpe; }
  return golpe;
}
const esperar = (p: Partida, n: number, e = 0, er = 0) => { for (let i = 0; i < n; i++) p.paso([e, er]); };
/* espera hasta que el rival recibe daño (o n ticks); devuelve cuánto */
function danoAl(p: Partida, r: Luchador, n = 40): number { const a = r.porcentaje; for (let i = 0; i < n && r.porcentaje === a; i++) p.paso([0, 0]); return r.porcentaje - a; }

// 1. Movimientos propios
{
  const a = partida(200, 480); afirma(meter(a.p, a.c, [ABA, ABA | DER, DER | LIG], 0) === "esp_neutral", "↓↘→ + golpe: la ballesta de mano");
  const b = partida(200, 480); afirma(meter(b.p, b.c, [ABA, ABA | IZQ, IZQ | LIG], 0) === "esp_lado", "↓↙← + golpe: Leer las intenciones");
  const c = partida(200, 480); afirma(meter(c.p, c.c, [ABA, ABA | DER, DER, DER | ARR | LIG], 0) === "esp_arriba", "↓↘→↗ + golpe: Estocada al cielo");
  const d = partida(200, 480); afirma(meter(d.p, d.c, [ABA, 0, ABA | LIG], 0) === "esp_abajo", "↓·↓ + golpe: Esconderse");
}
// 2. La ballesta de mano: gasta un virote, lo dispara recto y lo recupera a los 4 s
{
  const { p, c } = partida(200, 480);
  meter(p, c, [ABA, ABA | DER, DER | LIG], 16);
  const pr = p.proyectiles.find((x) => x.tag === "virote");
  afirma(!!pr && c.recursos.saetas === 3, "dispara un virote y le quedan 3");
  afirma(!!pr && pr.vy === 0 && !pr.g, "el virote sale recto");
  esperar(p, 240);
  afirma(c.recursos.saetas === 4, "a los 4 s recupera el virote");
  c.recursos.saetas = 0;
  afirma(meter(p, c, [ABA, ABA | DER, DER | LIG], 0) !== "esp_neutral", "sin virotes no dispara");
}
// 3. Ataque furtivo: de frente, un Ligero hace 4; por la espalda, 6
{
  const a = partida(300, 324);
  meter(a.p, a.c, [LIG], 0);
  afirma(danoAl(a.p, a.r) === 4, "de frente el Ligero hace 4");
  const b = partida(300, 324);
  b.r.dir = 1;   // le da la espalda
  meter(b.p, b.c, [LIG], 0);
  afirma(danoAl(b.p, b.r) === 6, "por la espalda hace un 50 % más (6)");
}
// 3b. Ataque furtivo: también aturde un 30 % más
{
  const a = partida(300, 324);
  meter(a.p, a.c, [LIG], 0); danoAl(a.p, a.r); a.p.paso([0, 0]);
  const normal = a.r.aturdido;
  const b = partida(300, 324);
  b.r.dir = 1;
  meter(b.p, b.c, [LIG], 0); danoAl(b.p, b.r); b.p.paso([0, 0]);
  afirma(normal > 0 && b.r.aturdido > normal, `el furtivo aturde más (${b.r.aturdido} frente a ${normal})`);
}
// 4. Leer las intenciones: si le atacan en la ventana, aparece a su espalda y le da una puñalada furtiva
{
  const { p, c, r } = partida(300, 324);
  meter(p, c, [ABA, ABA | IZQ, IZQ | LIG], 0);
  let contra = false;
  for (let t = 0; t < 40; t++) { p.paso([0, t === 2 ? LIG : 0]); if (c.golpe === "esp_k_contra") contra = true; }
  afirma(contra, "le atacan leyendo: sale el contraataque");
  afirma(c.x > r.x, "aparece al otro lado del rival (a su espalda)");
  afirma(r.porcentaje > 0 && c.porcentaje === 0, "el rival recibe la puñalada y Laia no recibe nada");
}
// 5. Leer las intenciones sin ataque: el rival queda leído y el siguiente golpe es furtivo
{
  const { p, c, r } = partida(300, 324);
  meter(p, c, [ABA, ABA | IZQ, IZQ | LIG], 40);
  afirma(c.recursos.leido === r.idx + 1, "el rival de delante queda leído");
  meter(p, c, [LIG], 0);
  afirma(danoAl(p, r) === 6, "leído, el Ligero de frente es furtivo (6)");
}
// 6. Esconderse: queda escondido, su primer golpe al salir es furtivo, y lo descubre
{
  const { p, c, r } = partida(300, 324);
  meter(p, c, [ABA, 0, ABA | LIG], 24);
  afirma(c.recursos.escondido > 0, "se esconde");
  meter(p, c, [LIG], 0);
  afirma(danoAl(p, r) === 6, "el golpe al salir del escondite es furtivo (6)");
  afirma(c.recursos.escondido === 0, "atacar lo descubre");
  const q = partida(300, 324);
  meter(q.p, q.c, [ABA, 0, ABA | LIG], 24);
  esperar(q.p, 260);
  afirma(q.c.recursos.escondido === 0, "a los 4 s se acaba");
}
// 7. Manos largas: Ligero con el rival agarrado le roba medio segmento de medidor
{
  const { p, c, r } = partida(300, 322);
  r.medidor = 100; c.medidor = 0;
  for (let t = 0; t < 14; t++) p.paso([t === 0 ? AGA : 0, 0]);
  afirma(c.estado === "agarrando", "agarra al rival");
  meter(p, c, [LIG], 20);
  // (después del robo, el golpecito que sigue le devuelve al rival 1 de medidor por recibir daño)
  afirma(r.medidor <= 51 && c.medidor >= 50, `le roba 50 de medidor (rival ${r.medidor}, Laia ${c.medidor})`);
}
// 8. Forma ajena: agarra a Torvrena, toma su forma y su Ligero sale como el de ella
{
  const { p, c } = partida(300, 324, TORVRENA);
  for (let t = 0; t < 14; t++) p.paso([t === 0 ? AGA : 0, 0]);
  meter(p, c, [LIG | MED], 40);
  afirma(c.recursos.forma === 1 && c.recursos.formaT > 0, "toma la forma de Torvrena");
  esperar(p, 30);
  afirma(meter(p, c, [LIG], 0) === "esp_k_f1_ligero", "con su forma, el Ligero es el de Torvrena");
  esperar(p, 50);
  p.paso([B.SAL, 0]); esperar(p, 8);
  let aereo: string | null = null;
  for (let t = 0; t < 6; t++) { p.paso([t === 0 ? MED : 0, 0]); if (c.estado === "ataque" && c.golpe) aereo = c.golpe; }
  afirma(aereo === "esp_k_f1_aire_neutro", `con su forma, el aéreo es el de Torvrena (${aereo})`);
  esperar(p, 60);
  p.paso([B.SAL, 0]); esperar(p, 8);
  aereo = null;
  for (let t = 0; t < 6; t++) { p.paso([t === 0 ? (FUE | ARR) : ARR, 0]); if (c.estado === "ataque" && c.golpe) aereo = c.golpe; }
  afirma(aereo === "esp_k_f1_aire_arriba_f", `y el de Fuerte hacia arriba también (${aereo})`);
  esperar(p, 500);
  afirma(c.recursos.forma === 0, "a los 8 s vuelve a ser él");
}
// 8b. La burla imita al rival más cercano (si es una de sus formas)
{
  const a = partida(300, 400, TORVRENA);
  meter(a.p, a.c, [B.BUR], 2);
  afirma(a.c.golpe === "burla" && a.c.recursos.burlaDe === 1, "contra Torvrena, imita su burla");
  const b = partida(300, 400);
  meter(b.p, b.c, [B.BUR], 2);
  afirma(b.c.golpe === "burla" && b.c.recursos.burlaDe === 0, "contra el maniquí, su burla de siempre");
}
// 8b2. Con la forma de otro, la burla le devuelve la suya (28-dic-2026)
{
  const { p, c } = partida(300, 324, TORVRENA);
  for (let t = 0; t < 14; t++) p.paso([t === 0 ? AGA : 0, 0]);
  meter(p, c, [LIG | MED], 40);
  const tenia = c.recursos.forma === 1;
  esperar(p, 30);
  meter(p, c, [B.BUR], 4);
  afirma(tenia && c.recursos.forma === 0 && c.recursos.formaT === 0, `la burla le quita la forma ajena (antes ${tenia}, ahora ${c.recursos.forma})`);
}
// 8c. Puede copiar a todo el elenco (27-dic-2026: no copiaba a Eledar, Darian ni Ryn): cada personaje que no sea él ni un
// maniquí está en sus formas, el agarre especial le da su forma y la burla lo imita
{
  const ids = FORMAS_LAIA.map((f) => f.id);
  const faltan = PERSONAJES.filter((d) => d.id !== "laia" && !PERSONAJES_PRUEBA.includes(d) && !ids.includes(d.id)).map((d) => d.id);
  afirma(faltan.length === 0, `todo el elenco está en sus formas${faltan.length ? " (faltan: " + faltan.join(", ") + ")" : ""}`);
  for (const [k, f] of FORMAS_LAIA.entries()) {
    const { p, c } = partida(300, 324, f.def);
    for (let t = 0; t < 14; t++) p.paso([t === 0 ? AGA : 0, 0]);
    meter(p, c, [LIG | MED], 40);
    const toma = c.recursos.forma === k + 1;
    const b = partida(300, 400, f.def);
    meter(b.p, b.c, [B.BUR], 2);
    afirma(toma && b.c.recursos.burlaDe === k + 1, `toma la forma de ${f.id} y su burla lo imita (forma ${c.recursos.forma}, burla ${b.c.recursos.burlaDe})`);
  }
}
// 8d. Corriendo (27-dic-2026): Ligero el resbalón, Medio la zancadilla que deja al rival tumbado y Fuerte la estocada en picado
{
  const corre = (golpe: number) => {
    const t = partida(160, 320);
    esperar(t.p, 22, DER | B.COR);
    const g = meter(t.p, t.c, [DER | B.COR | golpe], 0);
    return { ...t, g };
  };
  afirma(corre(LIG).g === "carrera", "Ligero corriendo: el resbalón");
  const z = corre(MED);
  afirma(z.g === "medio_carrera", `Medio corriendo: la zancadilla (${z.g})`);
  let tumbado = false;
  for (let i = 0; i < 40 && !tumbado; i++) { z.p.paso([0, 0]); if (z.r.estado === "tumbado") tumbado = true; }
  afirma(tumbado, `la zancadilla deja al rival tumbado (${z.r.estado})`);
  const e = corre(FUE);
  afirma(e.g === "fuerte_carrera", `Fuerte corriendo: la estocada en picado (${e.g})`);
  afirma(danoAl(e.p, e.r, 40) > 0, "la estocada en picado le alcanza");
}
// 8e. El marco común (28-dic-2026: con la forma de Darian se descuadraba y se metía bajo el suelo, porque su lienzo es
// mayor y tiene los pies en otro punto). El lienzo de Laia abarca el de todos y cada forma se coloca por los pies
{
  const laia = { ANCHO: 128, ALTO: 112, OX: 64, OY: 104 }, darian = { ANCHO: 184, ALTO: 168, OX: 92, OY: 132 }, raro = { ANCHO: 90, ALTO: 200, OX: 20, OY: 180 };
  const M = marcoComun([laia, darian, raro]);
  const cabe = (m: typeof laia) => M.OX - m.OX >= 0 && M.OY - m.OY >= 0 && M.OX - m.OX + m.ANCHO <= M.ANCHO && M.OY - m.OY + m.ALTO <= M.ALTO;
  afirma(cabe(laia) && cabe(darian) && cabe(raro), `el marco común contiene todos los lienzos (${M.ANCHO}×${M.ALTO}, pies en ${M.OX},${M.OY})`);
  afirma(marcoComun([laia]).ANCHO === 128 && marcoComun([laia]).OY === 104, "con un solo lienzo, el marco es ese lienzo");
}
// 9. Esquiva asombrosa: el primer golpe le hace la mitad; el siguiente, entero
{
  const { p, c, r } = partida(300, 322);
  c.recursos.esquivaT = 0;
  p.golpear(r, c, { dano: 10, angulo: 40, base: 2, escala: 0 });
  // (golpear no lleva autor de caja: también cuenta la Evasión, mitad otra vez)
  afirma(c.porcentaje === 3 || c.porcentaje === 2, `golpe de área con Esquiva asombrosa: la mitad de la mitad (${c.porcentaje})`);
  esperar(p, 60);
  const antes = c.porcentaje;
  p.golpear(r, c, { dano: 10, angulo: 40, base: 2, escala: 0 });
  afirma(c.porcentaje - antes === 5, `después, solo la Evasión: la mitad (${c.porcentaje - antes})`);
}
// 10. La estocada a fondo cruza medio escenario y alcanza lejos
{
  const { p, c, r } = partida(250, 330);
  const x0 = c.x;
  afirma(meter(p, c, [FUE], 0) === "fuerte", "Fuerte: la estocada a fondo");
  const d = danoAl(p, r, 30);
  afirma(d >= 13, `alcanza a un rival a 80 px (${d})`);
  afirma(c.x - x0 > 30 * U, `se lanza hacia delante (${Math.round((c.x - x0) / U)} px)`);
}
// 11. Estocada al cielo: sube
{
  const { p, c } = partida(250, 480);
  const y0 = c.y;
  meter(p, c, [ABA, ABA | DER, DER, DER | ARR | LIG], 10);
  afirma(c.y < y0 - 30 * U, "Estocada al cielo: sube");
}
// 12. «Por la espalda»: aparece detrás del rival y todas sus puñaladas son furtivas
{
  const { p, c, r } = partida(180, 420);
  c.medidor = 300;
  afirma(meter(p, c, [ABA, ABA | DER, DER | MED | FUE], 0) === "definitiva", "sale «Por la espalda»");
  // (la definitiva congela la partida 20 ticks al empezar; aparece detrás en su tick 18)
  esperar(p, 42);
  afirma(c.x > r.x, "aparece a la espalda del rival");
  esperar(p, 70);
  afirma(r.porcentaje >= 30, `la ráfaga furtiva hace daño (${r.porcentaje})`);
}
// 13. CPU contra CPU: Laia aguanta una partida corta sin romper nada
{
  const p = new Partida({ escenario: DUEL_PRUEBA, jugadores: [{ pj: LAIA, equipo: 0 }, { pj: TORVRENA, equipo: 1 }], vidas: 2, tiempo: 60 * 30, fuegoAmigo: false, semilla: 5 });
  const ias = [new IABasica(3), new IABasica(3)];
  for (let t = 0; t < 60 * 30 && !p.fin; t++) p.paso(ias.map((ia, i) => ia.decidir(p, i)));
  afirma(p.luchadores.every((l) => Number.isFinite(l.x) && Number.isFinite(l.porcentaje)), "partida de CPU sin valores rotos");
}

console.log(`${ok} bien, ${fallos} mal`);
if (fallos) process.exit(1);
