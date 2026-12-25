/* Pruebas del kit de Eledar (docs/juego-de-pelea.md, «Eledar»; sim/kit-eledar.ts): la tirada, los palos, Lanzar carta,
   Carta roja, el zorro y el Fuego fatuo, el Paso brumoso, el Mulligan, Afortunado, el Toque vampírico y La Estrella.
   Desde app/: node tests/brawl-eledar.test.ts */
import { Partida } from "../src/brawl/sim/partida.ts";
import { B } from "../src/brawl/sim/tipos.ts";
import type { Luchador } from "../src/brawl/sim/tipos.ts";
import { U } from "../src/brawl/sim/cfg.ts";
import { MANIQUI_LIGERO, PERSONAJES } from "../src/brawl/datos/maniquies.ts";
import { ELEDAR } from "../src/brawl/datos/personajes/eledar.ts";
import { ELEDAR_CFG, esFigura, paloDe } from "../src/brawl/sim/kit-eledar.ts";
import { DUEL_PRUEBA } from "../src/brawl/datos/escenarios.ts";
import { IABasica } from "../src/brawl/ia/basica.ts";

let fallos = 0, ok = 0;
const afirma = (c: boolean, m: string) => { if (c) ok++; else { fallos++; console.log("FALLA:", m); } };
const { ABA, DER, IZQ, ARR, LIG, MED, FUE, BUR } = B;
const mano = (l: Luchador) => [0, 1, 2, 3, 4].map((i) => l.recursos[`m${i}`]);

/* el suelo de DUEL_PRUEBA va de x 130 a 510 */
function partida(xc = 250, xr = 330, semilla = 3) {
  const p = new Partida({ escenario: DUEL_PRUEBA, jugadores: [{ pj: ELEDAR, equipo: 0 }, { pj: MANIQUI_LIGERO, equipo: 1 }], vidas: 3, tiempo: 0, fuegoAmigo: false, semilla });
  p.paso([0, 0]);
  const [c, r] = p.luchadores;
  c.x = xc * U; c.dir = 1; r.x = xr * U; r.dir = -1;
  for (let i = 0; i < 3; i++) p.paso([0, 0]);
  return { p, c, r };
}
const pasos = (p: Partida, n: number, e = 0) => { for (let i = 0; i < n; i++) p.paso([e, 0]); };
function meter(p: Partida, c: Luchador, entradas: number[], despues = 2): string | null {
  let golpe: string | null = null;
  for (const e of [...entradas, ...Array(despues).fill(0)]) { p.paso([e, 0]); if (!golpe && c.estado === "ataque") golpe = c.golpe; }
  return golpe;
}
/* fija la mano (la carta de arriba primero) */
const ponerMano = (c: Luchador, cs: number[]) => cs.forEach((v, i) => { c.recursos[`m${i}`] = v; });
const carta = (palo: number, rango: number) => palo * 16 + rango;

// ---- registro y mano inicial ----
afirma(PERSONAJES.includes(ELEDAR), "Eledar está en la lista de personajes");
{
  const { c } = partida();
  const m = mano(c);
  afirma(m.every((v) => v > 0), "empieza con cinco cartas en la mano");
  afirma(m.every((v) => paloDe(v) >= 1 && paloDe(v) <= 4 && (v & 15) >= 1 && (v & 15) <= 14), "cada carta tiene palo (1-4) y rango (1-14)");
  const otra = partida(250, 330, 3).c;
  afirma(mano(otra).join() === m.join(), "con la misma semilla sale la misma mano (determinista)");
}

// ---- movimientos propios ----
{
  const { p, c } = partida();
  afirma(meter(p, c, [ABA, ABA | DER, DER | LIG]) === "esp_neutral", "↓↘→ + Ligero: Lanzar carta");
}
{
  const { p, c } = partida();
  afirma(meter(p, c, [IZQ, ABA | IZQ, ABA, ABA | DER, DER | LIG]) === "esp_lado", "media luna hacia delante + Ligero: Carta roja");
}
{
  const { p, c } = partida();
  afirma(meter(p, c, [ABA, ARR | LIG]) === "esp_arriba", "↓↑ + Ligero: Paso brumoso");
}
{
  const { p, c } = partida();
  afirma(meter(p, c, [ABA, 0, ABA | LIG]) === "esp_abajo", "↓·↓ + Ligero: Mulligan");
}

// ---- Lanzar carta: gasta la de arriba, la carta vuela, el palo actúa y la carta vuelve ----
{
  const { p, c, r } = partida();
  ponerMano(c, [carta(1, 3), carta(2, 5), carta(3, 7), carta(4, 9), carta(1, 12)]);
  meter(p, c, [ABA, ABA | DER, DER | LIG], 0);
  pasos(p, ELEDAR_CFG.suelta);
  afirma(p.proyectiles.some((pr) => pr.tag === `carta:${carta(1, 3)}`), "la carta de arriba sale volando en el fotograma 14");
  afirma(mano(c)[0] === carta(2, 5) && mano(c)[4] === 0, "las demás suben y queda un hueco al fondo");
  afirma(c.recursos.zorro === 1, "una carta de bastos trae al zorro");
  pasos(p, 30);
  afirma(r.porcentaje > 0, "la carta le da al rival");
  afirma((r.recursos.eArde ?? 0) > 0, "Bastos: el rival arde");
  const antes = r.porcentaje;
  pasos(p, 100);
  afirma(r.porcentaje > antes, "quemando, el rival va perdiendo porcentaje");
  pasos(p, ELEDAR_CFG.vuelve);
  afirma(mano(c).every((v) => v > 0), "la carta gastada vuelve a la mano a los 4 s");
}
{
  const { p, c, r } = partida();
  ponerMano(c, [carta(2, 13), carta(2, 5), carta(3, 7), carta(4, 9), carta(1, 12)]);
  meter(p, c, [ABA, ABA | DER, DER | LIG], 0);
  pasos(p, 40);
  afirma((r.recursos.eClavado ?? 0) > 0 || (r.recursos.eFrio ?? 0) > 0, "Copas con figura: el rival queda frenado y clavado");
  afirma(r.porcentaje >= 7, "la figura pega un 40 % más");
}
{
  const { p, c, r } = partida();
  ponerMano(c, [carta(3, 4), carta(2, 5), carta(3, 7), carta(4, 9), carta(1, 12)]);
  c.porcentaje = 30;
  meter(p, c, [ABA, ABA | DER, DER | LIG], 0);
  pasos(p, 40);
  afirma(r.porcentaje > 0 && c.porcentaje < 30, "Oros: a Eledar le baja el porcentaje al acertar");
}
{
  const { p, c } = partida();
  ponerMano(c, [0, 0, 0, 0, 0]);
  meter(p, c, [ABA, ABA | DER, DER | LIG], 0);
  pasos(p, ELEDAR_CFG.suelta);
  afirma(p.proyectiles.some((pr) => pr.tag === "carta:0"), "con la mano vacía sale una carta en blanco");
}

// ---- Carta roja: cae a media distancia y estalla ----
{
  const { p, c, r } = partida(250, 320);
  ponerMano(c, [carta(4, 6), carta(2, 5), carta(3, 7), carta(4, 9), carta(2, 12)]);
  meter(p, c, [IZQ, ABA | IZQ, ABA, ABA | DER, DER | LIG], 0);
  pasos(p, 13);
  afirma(c.recursos.roja === 1, "la Carta roja queda en el suelo");
  afirma(r.porcentaje === 0, "todavía no ha estallado");
  pasos(p, ELEDAR_CFG.roja.vuelo + ELEDAR_CFG.roja.mecha + 2);
  afirma(c.recursos.roja === 0 && r.porcentaje > 0, "estalla y alcanza al rival que está cerca");
}
{
  const { p, c, r } = partida(150, 480);
  ponerMano(c, [carta(4, 6), carta(2, 5), carta(3, 7), carta(4, 9), carta(2, 12)]);
  meter(p, c, [IZQ, ABA | IZQ, ABA, ABA | DER, DER | LIG], 0);
  pasos(p, 60);
  afirma(r.porcentaje === 0, "lejos de la explosión, el rival no recibe nada");
}

// ---- el zorro: se come la mitad del golpe y el Fuego fatuo ----
{
  const { p, c, r } = partida(250, 268);
  c.recursos.zorro = 1;
  r.dir = -1;
  let golpe = false;
  for (let i = 0; i < 40 && !golpe; i++) { p.paso([0, i === 0 ? FUE : 0]); golpe = c.porcentaje > 0; }
  afirma(golpe && c.recursos.zorro === 0, "el zorro se va al recibir el golpe");
  const conZorro = c.porcentaje;
  const sin = partida(250, 268); sin.r.dir = -1;
  let g2 = false;
  for (let i = 0; i < 40 && !g2; i++) { sin.p.paso([0, i === 0 ? FUE : 0]); g2 = sin.c.porcentaje > 0; }
  afirma(conZorro < sin.c.porcentaje, "con el zorro, el golpe hace menos daño");
}
{
  const { p, c, r } = partida(250, 330);
  c.recursos.zorro = 1;
  ponerMano(c, [carta(1, 2), carta(1, 5), carta(3, 7), carta(4, 9), carta(2, 12)]);
  afirma(meter(p, c, [IZQ, ABA | IZQ, ABA, ABA | DER, DER | LIG], 0) === "esp_k_fuego", "con el zorro, la media luna saca el Fuego fatuo");
  pasos(p, 12);
  afirma(p.proyectiles.some((pr) => pr.tag === "zorro") && c.recursos.zorro === 0, "el zorro sale corriendo");
  afirma(mano(c)[0] === carta(1, 2), "el Fuego fatuo no gasta carta");
  pasos(p, 40);
  afirma(r.porcentaje >= 8, "el zorro estalla en llamas: más daño con más cartas de bastos");
}

// ---- Paso brumoso: sube; con espadas, trueno donde estaba ----
{
  const { p, c, r } = partida(250, 270);
  ponerMano(c, [carta(4, 6), carta(2, 5), carta(3, 7), carta(4, 9), carta(2, 12)]);
  const y0 = c.y;
  meter(p, c, [ABA, ARR | LIG], 10);
  afirma(c.y < y0, "el Paso brumoso le sube");
  afirma(r.porcentaje > 0, "con una carta de espadas arriba, el trueno alcanza al que estaba al lado");
}

// ---- Mulligan y Afortunado ----
{
  const { p, c } = partida();
  const antes = mano(c).join();
  meter(p, c, [ABA, 0, ABA | LIG], 0);
  pasos(p, 40);
  afirma(mano(c).join() !== antes && mano(c).every((v) => v > 0), "el Mulligan rehace la mano entera");
}
{
  const { p, c } = partida();
  ponerMano(c, [carta(1, 2), carta(2, 3), carta(3, 4), carta(4, 5), carta(1, 6)]);
  meter(p, c, [BUR], 0);
  pasos(p, 40);
  afirma(mano(c)[0] === carta(2, 3) && mano(c)[4] === carta(1, 2), "Afortunado: la de arriba se va al fondo");
  afirma(c.recursos.suerte === 2, "gasta un punto de suerte");
}

// ---- Toque vampírico y La Estrella ----
{
  const { p, c, r } = partida(250, 272);
  c.porcentaje = 20;
  for (let i = 0; i < 12 && c.estado !== "agarrando"; i++) p.paso([i === 0 ? B.AGA : 0, 0]);
  afirma(c.estado === "agarrando", "agarra al rival");
  p.paso([LIG | MED, 0]);
  pasos(p, 20);
  afirma(r.porcentaje > 0 && c.porcentaje < 20, "Toque vampírico: le hace daño y a Eledar le baja el porcentaje");
}
{
  const { p, c, r } = partida(250, 420);
  c.medidor = 300;
  p.paso([FUE | MED | B.ESP, 0]);
  pasos(p, 130);   // la definitiva empieza con la pantalla congelada
  afirma(r.porcentaje >= 14, "La Estrella alcanza al rival esté donde esté");
  afirma(mano(c).every((v) => esFigura(v)), "y rehace la mano con cinco figuras");
}

// ---- los trucos, con Medio: no gastan carta ----
{
  const { p, c, r } = partida(250, 330);
  const antes = mano(c).join();
  afirma(meter(p, c, [ABA, ABA | DER, DER | MED], 0) === "esp_k_escarcha", "↓↘→ + Medio: Rayo de escarcha");
  pasos(p, 10);
  afirma(p.proyectiles.some((pr) => pr.tag === "escarcha"), "sale el rayo de hielo");
  afirma(mano(c).join() === antes, "el truco no gasta carta");
  pasos(p, 20);
  afirma(r.porcentaje > 0 && (r.recursos.eFrio ?? 0) > 0, "el rayo le da y le frena");
}
{
  const { p, c, r } = partida(250, 300);
  const antes = mano(c).join();
  afirma(meter(p, c, [IZQ, ABA | IZQ, ABA, ABA | DER, DER | MED], 0) === "esp_k_fogata", "media luna + Medio: Crear fogata");
  c.recursos.zorro = 0;
  pasos(p, 14);
  afirma(c.recursos.fogT > 0 && mano(c).join() === antes, "prende la hoguera delante, sin gastar carta");
  r.x = c.recursos.fogX; r.vx = 0;
  const pct = r.porcentaje;
  pasos(p, 40);
  afirma(r.porcentaje > pct && (r.recursos.eArde ?? 0) > 0, "quema a quien está dentro");
  pasos(p, ELEDAR_CFG.fogata.dura);
  afirma(c.recursos.fogT === 0, "y se apaga a los dos segundos");
}
{
  const { p, c } = partida(250, 330);
  c.recursos.zorro = 1;
  afirma(meter(p, c, [IZQ, ABA | IZQ, ABA, ABA | DER, DER | MED], 0) === "esp_k_fogata", "con el zorro, Medio sigue sacando la fogata (el Fuego fatuo es con Ligero)");
}

// ---- la CPU juega con él sin romper nada ----
{
  const p = new Partida({ escenario: DUEL_PRUEBA, jugadores: [{ pj: ELEDAR, equipo: 0 }, { pj: ELEDAR, equipo: 1 }], vidas: 3, tiempo: 0, fuegoAmigo: false, semilla: 9 });
  const ias = [new IABasica(3), new IABasica(3)];
  for (let t = 0; t < 1800 && !p.fin; t++) p.paso(ias.map((ia, i) => ia.decidir(p, i)));
  afirma(p.luchadores.every((l) => [0, 1, 2, 3, 4].every((i) => Number.isFinite(l.recursos[`m${i}`]))), "Eledar contra Eledar con la CPU, 30 s, sin estados rotos");
}

console.log(`${ok} bien, ${fallos} mal`);
if (fallos) process.exit(1);
