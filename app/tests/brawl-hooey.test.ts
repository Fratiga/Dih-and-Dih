/* Pruebas del kit de Hooey (docs/juego-de-pelea.md, «Hooey Magoo»): movimientos propios, furia y su coste, los ocho
   efectos de Magia salvaje, Tragar y escupir, Hechizo de mentira, estirarse, Pulso, Ataque temerario, el cuerpo de slime,
   la Furia total y la CPU. Desde app/: node tests/brawl-hooey.test.ts */
import { Partida } from "../src/brawl/sim/partida.ts";
import { B } from "../src/brawl/sim/tipos.ts";
import type { Luchador } from "../src/brawl/sim/tipos.ts";
import { U } from "../src/brawl/sim/cfg.ts";
import { MANIQUI_LIGERO } from "../src/brawl/datos/maniquies.ts";
import { HOOEY } from "../src/brawl/datos/personajes/hooey.ts";
import { CASSIUS } from "../src/brawl/datos/personajes/cassius.ts";
import { TORVRENA } from "../src/brawl/datos/personajes/torvrena.ts";
import { DUEL_PRUEBA } from "../src/brawl/datos/escenarios.ts";
import { KITS, FURIA } from "../src/brawl/sim/kits.ts";
import { IABasica } from "../src/brawl/ia/basica.ts";

let fallos = 0, ok = 0;
const afirma = (c: boolean, m: string) => { if (c) ok++; else { fallos++; console.log("FALLA:", m); } };
const { ABA, DER, IZQ, ARR, LIG, MED, FUE, COR } = B;

/* el suelo de DUEL_PRUEBA va de x 130 a 510 */
function partida(xh = 300, xr = 340, semilla = 3, rivalDef = MANIQUI_LIGERO) {
  const p = new Partida({ escenario: DUEL_PRUEBA, jugadores: [{ pj: HOOEY, equipo: 0 }, { pj: rivalDef, equipo: 1 }], vidas: 3, tiempo: 0, fuegoAmigo: false, semilla });
  p.paso([0, 0]);
  const [h, r] = p.luchadores;
  h.x = xh * U; h.dir = 1; r.x = xr * U; r.dir = -1;
  p.paso([0, 0]); p.paso([0, 0]);
  return { p, h, r };
}
function meter(p: Partida, l: Luchador, entradas: number[], despues = 4, rival = 0): string | null {
  let golpe: string | null = null;
  for (const e of [...entradas, ...Array(despues).fill(0)]) { p.paso([e, rival]); if (!golpe && l.estado === "ataque") golpe = l.golpe; }
  return golpe;
}
const esperar = (p: Partida, n: number, e = 0, er = 0) => { for (let i = 0; i < n; i++) p.paso([e, er]); };
const TRAGAR = [ABA, ABA | DER, DER | LIG];
const HECHIZO = [IZQ, ABA | IZQ, ABA, ABA | DER, DER | LIG];
const ESTIRAR = [ABA, ARR | LIG];
const FURIA_MOV = [ABA, 0, ABA | LIG];

// 1. Los movimientos propios
{
  const { p, h } = partida(300, 480);
  afirma(meter(p, h, HECHIZO, 0) === "esp_lado", "←↙↓↘→ + Ligero es el Hechizo de mentira");
  esperar(p, 80);
  afirma(meter(p, h, TRAGAR, 0) === "esp_neutral", "↓↘→ + Ligero es Tragar");
  esperar(p, 60);
  afirma(meter(p, h, ESTIRAR, 0) === "esp_arriba", "↓↑ + Ligero es estirarse hacia arriba");
}
// 1b. La media luna hecha despacio, como con el teclado (4 ticks por dirección: 20 ticks) y dándose la vuelta al
// mantener ← al principio: sigue saliendo el hechizo, hacia donde miraba al empezar
{
  const { p, h } = partida(300, 480);
  const lenta: number[] = [];
  for (const d of [IZQ, ABA | IZQ, ABA, ABA | DER, DER]) for (let i = 0; i < 4; i++) lenta.push(d);
  lenta[lenta.length - 1] |= LIG;
  let g: string | null = null, dir = 0;
  for (const e of [...lenta, 0, 0, 0]) { p.paso([e, 0]); if (!g && h.estado === "ataque") { g = h.golpe; dir = h.dir; } }
  afirma(g === "esp_lado" && dir === 1, `la media luna lenta saca el hechizo hacia delante (${g}, ${dir})`);
}
// 2. La furia se llena con el daño (30 por punto) y cuesta un segmento si no está llena
{
  const { p, h } = partida(300, 480);
  h.porcentaje = 10; esperar(p, 1);
  afirma(h.recursos.furia === 10 * FURIA.porPunto, `10 % recibidos llenan ${10 * FURIA.porPunto} de furia (${h.recursos.furia})`);
  h.medidor = 0;
  afirma(meter(p, h, FURIA_MOV, 6) === null, "sin la barra llena ni medidor, ↓·↓ no hace nada");
  h.medidor = 100;
  afirma(meter(p, h, FURIA_MOV, 0) === "esp_abajo", "con un segmento de medidor, ↓·↓ entra en furia");
  afirma(h.medidor === 0, "y gasta el segmento");
  esperar(p, 22);
  afirma(h.recursos.enFuria > 400 && h.recursos.magia >= 1 && h.recursos.magia <= 8, `en furia, con un efecto de Magia salvaje (${h.recursos.magia})`);
  afirma(h.recursos.furia === 0, "entrar en furia vacía la barra");
}
{
  const { p, h } = partida(300, 480);
  h.recursos.furia = FURIA.max; h.medidor = 0;
  afirma(meter(p, h, FURIA_MOV, 0) === "esp_abajo", "con la barra llena, la furia es gratis");
}
// 3. La tirada sale del azar de la partida: misma semilla, mismo efecto
{
  const tirada = (s: number) => { const { p, h } = partida(300, 480, s); h.recursos.furia = FURIA.max; meter(p, h, FURIA_MOV, 24); return h.recursos.magia; };
  afirma(tirada(7) === tirada(7), "misma semilla, mismo efecto");
  const vistos = new Set<number>();
  for (let s = 1; s < 60; s++) vistos.add(tirada(s));
  afirma(vistos.size === 8, `salen los ocho efectos con distintas semillas (${[...vistos].sort().join(",")})`);
}
// 4. En furia pega un 20 % más y recibe un 20 % menos de retroceso
{
  const k = KITS.hooey;
  const { h, r } = partida();
  afirma(k.modDano!({} as Partida, h, r, 10, null) === 10, "sin furia, el daño normal");
  h.recursos.enFuria = 100;
  afirma(Math.abs(k.modDano!({} as Partida, h, r, 10, null) - 12) < 1e-9, "en furia, +20 %");
  afirma(Math.abs((k.modRecibido!({} as Partida, h, null).retroceso ?? 1) - 0.8) < 1e-9, "en furia, retroceso ×0,8");
}
// 5. El cuerpo de slime: filos y puntas, un 25 % menos; un virote de Cassius le hace menos que al maniquí
{
  const k = KITS.hooey;
  afirma(k.resistencia!({} as Partida, {} as Luchador, "cortante") === 0.75 && k.resistencia!({} as Partida, {} as Luchador, "perforante") === 0.75, "cortante y perforante ×0,75");
  afirma(k.resistencia!({} as Partida, {} as Luchador, "contundente") === 1, "contundente, normal");
  const golpeDeVirote = (def: typeof HOOEY) => {
    const p = new Partida({ escenario: DUEL_PRUEBA, jugadores: [{ pj: CASSIUS, equipo: 0 }, { pj: def, equipo: 1 }], vidas: 3, tiempo: 0, fuegoAmigo: false, semilla: 3 });
    p.paso([0, 0]);
    const [c, d] = p.luchadores; c.x = 200 * U; c.dir = 1; d.x = 330 * U; d.dir = -1;
    c.recursos.postura = 1; c.recursos.mira = 120;
    for (let i = 0; i < 60 && d.porcentaje === 0; i++) { p.paso([i === 0 ? MED : 0, 0]); c.recursos.mira = 120; }
    return d.porcentaje;
  };
  const aManiqui = golpeDeVirote(MANIQUI_LIGERO), aHooey = golpeDeVirote(HOOEY);
  afirma(aHooey > 0 && aHooey < aManiqui, `el virote hace menos a Hooey (${aHooey}) que al maniquí (${aManiqui})`);
}
// 6. Tragar: engulle al de delante, lo mastica y lo escupe
{
  const { p, h, r } = partida(300, 336);
  afirma(meter(p, h, TRAGAR, 0) === "esp_neutral", "Tragar sale");
  let tragado = false, dentro = 0;
  for (let i = 0; i < 40; i++) { p.paso([0, 0]); if (r.marcas.some((m) => m.tipo === "tragado")) { tragado = true; if (Math.abs(r.x - h.x) <= 4 * U) dentro++; } }
  afirma(tragado && h.golpe === "esp_k_traga", "se lo traga");
  afirma(dentro > 10, "el tragado está dentro de él");
  esperar(p, 40);
  afirma(!r.marcas.some((m) => m.tipo === "tragado") && r.estado !== "agarrado", "lo escupe");
  afirma(r.porcentaje >= 6 + 3 * 2, `masticado y escupido (${r.porcentaje} %)`);
  afirma(r.x > h.x + 20 * U || r.ix > 0, "lo escupe hacia delante");
}
// 6b. Escupir hacia atrás: sale despedido hacia atrás (hacia donde Hooey tenía la espalda al tragárselo)
{
  const { p, h, r } = partida(300, 336);
  meter(p, h, TRAGAR, 0);
  for (let i = 0; i < 75; i++) p.paso([IZQ, 0]);
  esperar(p, 30);
  afirma(r.x < h.x - 10 * U, `escupido hacia atrás: el rival queda detrás (${Math.round((r.x - h.x) / U)} px)`);
}
// 7. Tragar se come los proyectiles que le llegan de frente
{
  const { p, h } = partida(300, 480);
  p.lanzarDesde(p.luchadores[1], { w: 8, h: 6, vx: 6, vida: 60, x: 0, y: -30, dano: 5, angulo: 30, base: 3, escala: 0.1, fuerza: 2 });
  p.proyectiles[0].x = h.x + 60 * U;
  meter(p, h, TRAGAR, 16);
  afirma(p.proyectiles.length === 0 && h.porcentaje === 0, "el proyectil desaparece y no le hace daño");
}
// 8. Ataque temerario: el martillazo aguanta los golpes flojos y no los fuertes
{
  const k = KITS.hooey;
  const { h } = partida();
  h.estado = "ataque"; h.golpe = "fuerte"; h.golpeT = 12;
  afirma(k.armadura!({} as Partida, h, 5) === true, "aguanta un golpe de 5");
  afirma(k.armadura!({} as Partida, h, 9) === false, "no aguanta uno de 9");
  afirma(Math.abs((k.modRecibido!({} as Partida, h, null).retroceso ?? 1) - 1.3) < 1e-9, "mientras lo hace, más retroceso");
}
// 9. Pulso: Fuerte corriendo
{
  const { p, h } = partida(200, 480);
  esperar(p, 18, DER | COR);
  afirma(h.estado === "correr", "corre");
  afirma(meter(p, h, [DER | COR | FUE], 0) === "esp_k_pulso", "Fuerte corriendo es el Pulso");
}
// 10. Magia salvaje 4: el martillo arrojadizo sale con Medio y vuelve a su mano
{
  const { p, h } = partida(250, 480);
  h.recursos.enFuria = 400; h.recursos.magia = 4;
  afirma(meter(p, h, [MED], 0) === "esp_k_lanza", "en furia con el martillo arrojadizo, Medio lo lanza");
  esperar(p, 14);
  afirma(p.proyectiles.some((x) => x.tag === "martillo") && h.recursos.martillo === 1, "el martillo vuela");
  let vuelve = -1;
  for (let i = 0; i < 80 && vuelve < 0; i++) { p.paso([0, 0]); if (h.recursos.martillo === 0) vuelve = i; }
  afirma(vuelve >= 0 && h.estado !== "ataque", `vuelve a su mano (${vuelve} ticks después)`);
}
// 11. Magia salvaje 2: ↓·↓ lo lleva detrás del rival
{
  const { p, h, r } = partida(250, 400);
  h.recursos.enFuria = 400; h.recursos.magia = 2; h.recursos.telT = 0;
  afirma(meter(p, h, FURIA_MOV, 0) === "esp_k_tele", "en furia con teletransporte, ↓·↓ se teletransporta");
  esperar(p, 12);
  afirma(h.x > r.x && h.dir === -1, "aparece al otro lado del rival, mirándolo");
  esperar(p, 20);
  afirma(meter(p, h, FURIA_MOV, 4) !== "esp_k_tele", "y hay que esperar para repetirlo");
}
// 12. Magia salvaje 3 y 8: el espíritu y el rayo salen solos
{
  const { p, h } = partida(250, 450);
  h.recursos.enFuria = 400; h.recursos.magia = 3; h.recursos.espT = 2;
  esperar(p, 4);
  afirma(p.proyectiles.some((x) => x.tag === "espiritu"), "sale un espíritu");
  const q = partida(250, 450);
  q.h.recursos.enFuria = 400; q.h.recursos.magia = 8; q.h.recursos.rayoT = 2;
  esperar(q.p, 4);
  afirma(q.p.proyectiles.some((x) => x.tag === "rayo"), "sale el rayo de luz");
}
// 13. Magia salvaje 1: el estallido necrótico absorbe daño
{
  const { p, h } = partida(250, 450);
  h.recursos.escudo = 15; h.recursos.ult = 0;
  h.porcentaje = 10; esperar(p, 1);
  afirma(h.porcentaje === 0 && h.recursos.escudo === 5, `el escudo se come 10 de daño (${h.porcentaje} %, quedan ${h.recursos.escudo})`);
}
// 14. Magia salvaje 5, 6 y 7: espinas, luces y enredaderas
{
  const { p, h, r } = partida(300, 330);
  h.recursos.enFuria = 400; h.recursos.magia = 5;
  h.ultimoGolpeador = r.idx;
  KITS.hooey.alRecibir!(p, h);
  afirma(r.porcentaje > 0, "las espinas pegan a quien le pega de cerca");
  const q = partida(300, 340);
  q.h.recursos.enFuria = 400; q.h.recursos.magia = 6;
  esperar(q.p, 2);
  afirma(q.h.marcas.some((m) => m.tipo === "protegido"), "las luces lo protegen");
  const w = partida(300, 340);
  w.h.recursos.enFuria = 400; w.h.recursos.magia = 7;
  w.r.vx = 3 * U; esperar(w.p, 1);
  afirma(w.r.marcas.some((m) => m.tipo === "enredado"), "las enredaderas atrapan al rival cerca");
}
// 15. La Furia total: salta, cae, la onda golpea a quien pisa la plataforma y entra en furia doble
{
  const { p, h, r } = partida(250, 450);
  h.medidor = 300;
  afirma(meter(p, h, [ABA, ABA | DER, DER | MED | FUE], 0) === "definitiva", "la definitiva sale");
  esperar(p, 90);
  afirma(r.porcentaje >= 14, `la onda alcanza al rival en la misma plataforma (${r.porcentaje} %)`);
  afirma(h.recursos.enFuria > 800 && h.recursos.fuerte === 1, "y entra en furia doble y reforzada");
}
// 16. Estirarse: sube y pega a quien tiene encima
{
  const { p, h } = partida(300, 480);
  const y0 = h.y;
  meter(p, h, ESTIRAR, 14);
  afirma(h.y < y0 - 30 * U, "estirarse lo sube");
}
// 17. Determinismo y CPU contra CPU (contra Torvrena y contra Cassius)
{
  // con entradas fijas (la CPU usa Math.random): furia con su tirada, Tragar, martillazo y lo que salga de la magia
  const corre = () => {
    const { p, h } = partida(260, 300, 9);
    h.recursos.furia = FURIA.max;
    meter(p, h, FURIA_MOV, 30); meter(p, h, TRAGAR, 70); meter(p, h, [FUE], 60); meter(p, h, [MED], 60);
    esperar(p, 240);
    return p.instantanea();
  };
  afirma(corre() === corre(), "dos partidas iguales dan el mismo estado");
  for (const otro of [TORVRENA, CASSIUS]) {
    const p = new Partida({ escenario: DUEL_PRUEBA, jugadores: [{ pj: HOOEY, equipo: 0 }, { pj: otro, equipo: 1 }], vidas: 3, tiempo: 0, fuegoAmigo: false, semilla: 5 });
    const ia = [new IABasica(3), new IABasica(3)];
    let error = "", magias = 0;
    try {
      for (let i = 0; i < 6000 && !p.fin; i++) { p.paso([ia[0].decidir(p, 0), ia[1].decidir(p, 1)]); magias += p.eventos.filter((e) => e.tipo === "magia" && e.idx === 0).length; }
    } catch (e) { error = String(e); }
    afirma(!error, `CPU contra CPU (contra ${otro.nombre}) sin errores ${error}`);
  }
}

console.log(`${ok} bien, ${fallos} mal`);
if (fallos) process.exit(1);
