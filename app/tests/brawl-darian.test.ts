/* Pruebas del kit de Darian (docs/brawl/darian-kit.md; sim/kit-darian.ts): los dientes de Desgarro, el Diente
   arrojadizo, el Golpe Cauterizante, el Zarpazo de carne, «Sujétalo, yo lo abro», el Injerto del Dominio, Demasiado
   Terco, Duro, el tajo en equipos, el Ataque múltiple y Abrir el núcleo. Desde app/: node tests/brawl-darian.test.ts */
import { Partida } from "../src/brawl/sim/partida.ts";
import { B } from "../src/brawl/sim/tipos.ts";
import type { Luchador } from "../src/brawl/sim/tipos.ts";
import { U } from "../src/brawl/sim/cfg.ts";
import { MANIQUI_LIGERO, PERSONAJES } from "../src/brawl/datos/maniquies.ts";
import { DARIAN } from "../src/brawl/datos/personajes/darian.ts";
import { HOOEY } from "../src/brawl/datos/personajes/hooey.ts";
import { DARIAN_CFG, seriaKO } from "../src/brawl/sim/kit-darian.ts";
import { DUEL_PRUEBA } from "../src/brawl/datos/escenarios.ts";
import { readFileSync } from "node:fs";

let fallos = 0, ok = 0;
const afirma = (c: boolean, m: string) => { if (c) ok++; else { fallos++; console.log("FALLA:", m); } };
const { ABA, DER, IZQ, ARR, LIG, MED, FUE } = B;

/* el suelo de DUEL_PRUEBA va de x 130 a 510, a la altura 250 */
function partida(xc = 250, xr = 330, rival = MANIQUI_LIGERO) {
  const p = new Partida({ escenario: DUEL_PRUEBA, jugadores: [{ pj: DARIAN, equipo: 0 }, { pj: rival, equipo: 1 }], vidas: 3, tiempo: 0, fuegoAmigo: false, semilla: 5 });
  p.paso([0, 0]);
  const [c, r] = p.luchadores;
  c.x = xc * U; c.dir = 1; r.x = xr * U; r.dir = -1;
  for (let i = 0; i < 3; i++) p.paso([0, 0]);
  return { p, c, r };
}
const pasos = (p: Partida, n: number, e = 0, er = 0) => { for (let i = 0; i < n; i++) p.paso([e, er]); };
function meter(p: Partida, c: Luchador, entradas: number[], despues = 2): string | null {
  let golpe: string | null = null;
  for (const e of [...entradas, ...Array(despues).fill(0)]) { p.paso([e, 0]); if (!golpe && c.estado === "ataque") golpe = c.golpe; }
  return golpe;
}
const DIENTE = [ABA, ABA | DER, DER | LIG], CAUTERIZA = [IZQ, DER, DER | LIG], ZARPAZO = [ABA, ARR | LIG], SUJETA = [ABA, 0, ABA | LIG];

// ---- registro ----
afirma(PERSONAJES.includes(DARIAN), "Darian está en la lista de personajes");
// (elenco.ts usa import.meta.glob, que solo existe en Vite: se lee como texto)
const idx = Number(/conRetrato\("darian", "Darian", (\d+)\)/.exec(readFileSync(new URL("../src/brawl/elenco.ts", import.meta.url), "utf8"))?.[1]);
afirma(PERSONAJES[idx] === DARIAN, "en la selección, Darian apunta a su índice en PERSONAJES");
afirma(DARIAN.mRetroceso < HOOEY.mRetroceso && DARIAN.caminar < HOOEY.caminar && DARIAN.salto < HOOEY.salto, "el más pesado: menos retroceso, anda más despacio y salta menos que Hooey");
afirma((DARIAN.aguante ?? 100) >= (HOOEY.aguante ?? 100), "la guardia más dura del elenco (con Hooey)");

// ---- movimientos propios ----
{ const { p, c } = partida(); c.recursos.dientes = 2; afirma(meter(p, c, DIENTE) === "esp_neutral", "↓↘→ + Ligero: Diente arrojadizo"); }
{ const { p, c } = partida(); afirma(meter(p, c, CAUTERIZA) === "esp_lado", "←→ + Ligero: Golpe Cauterizante"); }
{ const { p, c } = partida(); afirma(meter(p, c, ZARPAZO) === "esp_arriba", "↓↑ + Ligero: Zarpazo de carne"); }
{ const { p, c } = partida(); afirma(meter(p, c, SUJETA) === "esp_abajo", "↓·↓ + Ligero: «Sujétalo, yo lo abro»"); }

// ---- los dientes ----
{
  const { p, c } = partida();
  afirma(c.recursos.dientes === 0, "empieza sin dientes");
  pasos(p, DARIAN_CFG.crece + 2);
  afirma(c.recursos.dientes === 1, "le crece un diente a los 4 s");
  pasos(p, DARIAN_CFG.crece * 5);
  afirma(c.recursos.dientes === DARIAN_CFG.dientes, "como mucho, cuatro");
}
{
  // el mismo tajo, sin dientes y con cuatro
  const dano = (dientes: number) => {
    const { p, c, r } = partida(250, 285);
    c.recursos.dientes = dientes; c.recursos.dT = -9999;
    meter(p, c, [LIG], 30);
    return r.porcentaje;
  };
  const sin = dano(0), con = dano(4);
  afirma(sin > 0 && con > sin, `con dientes, el tajo hace más daño (${sin} → ${con})`);
}

// ---- Diente arrojadizo ----
{
  const { p, c } = partida();
  c.recursos.dientes = 0;
  afirma(meter(p, c, DIENTE) !== "esp_neutral", "sin dientes no sale");
}
{
  const { p, c, r } = partida(220, 360);
  c.recursos.dientes = 2; c.recursos.dT = -9999;
  meter(p, c, DIENTE, 0);
  pasos(p, DARIAN_CFG.suelta);
  afirma(p.proyectiles.some((pr) => pr.tag === "diente"), "arranca un diente y lo lanza");
  afirma(c.recursos.dientes === 1, "gasta un diente");
  pasos(p, 30);
  afirma(r.porcentaje > 0, "el diente le da al rival");
}

// ---- Golpe Cauterizante ----
{
  const { p, c, r } = partida(250, 290);
  meter(p, c, CAUTERIZA, 30);
  afirma(r.porcentaje > 0, "el tajo de fuego acierta");
  afirma((r.recursos.dCaut ?? 0) > 0, "deja al golpeado sin poder curarse");
  const antes = r.porcentaje;
  r.porcentaje -= 10;                      // otro intenta curarlo
  pasos(p, 2);
  afirma(r.porcentaje >= antes, "lo que le quiten, vuelve");
  for (let i = 0; i < 200 && c.estado === "ataque"; i++) p.paso([0, 0]);
  afirma(c.estado !== "ataque" && meter(p, c, CAUTERIZA) !== "esp_lado", "tiene espera: no sale otra vez enseguida");
  pasos(p, DARIAN_CFG.cauEspera);
  afirma(meter(p, c, CAUTERIZA) === "esp_lado", "pasada la espera, vuelve a salir");
}
{
  // contra Hooey (vulnerable al calor) hace más que un tajo normal de la misma fuerza
  const { p, c, r } = partida(250, 292, HOOEY);
  meter(p, c, CAUTERIZA, 30);
  afirma(r.porcentaje > DARIAN.golpes.esp_lado.cajas[0].dano, `contra Hooey, el fuego hace más (${r.porcentaje})`);
}

// ---- Injerto del Dominio ----
{
  const { p, c } = partida();
  c.porcentaje = 120;
  pasos(p, DARIAN_CFG.injerto.cada * 4 + 2);
  afirma(c.porcentaje === 116, `con 100 % o más se cura poco a poco (${c.porcentaje})`);
  afirma(c.recursos.cura === 1, "mientras cura, el pelo plateado");
  c.porcentaje = 60; pasos(p, 200);
  afirma(c.porcentaje === 60 && c.recursos.cura === 0, "por debajo de 100 % no cura");
}
{
  // el fuego del Golpe Cauterizante de otro Darian corta el Injerto
  const p = new Partida({ escenario: DUEL_PRUEBA, jugadores: [{ pj: DARIAN, equipo: 0 }, { pj: DARIAN, equipo: 1 }], vidas: 3, tiempo: 0, fuegoAmigo: false, semilla: 5 });
  p.paso([0, 0]);
  const [a, d] = p.luchadores;
  a.x = 250 * U; a.dir = 1; d.x = 292 * U; d.dir = -1;
  pasos(p, 3);
  d.porcentaje = 130;
  meter(p, a, CAUTERIZA, 30);
  const tras = d.porcentaje;
  pasos(p, 200);
  afirma(d.recursos.fuegoT > 0 && d.porcentaje >= tras, "tras recibir fuego, el Injerto no cura");
}

// ---- Demasiado Terco y la Barrera ----
{
  const { p, c, r } = partida(260, 300);
  c.porcentaje = 180;
  p.golpear(r, c, { dano: 20, angulo: 45, base: 14, escala: 1.4 });
  afirma(c.recursos.terco === 0 && c.recursos.barrera > 0, "el golpe que lo mandaría fuera activa la Barrera");
  pasos(p, 120);
  afirma(c.estado !== "ko" && c.estado !== "fuera" && c.x > 130 * U && c.x < 510 * U, `aguanta en el escenario (${c.estado}, x ${Math.round(c.x / U)})`);
  // la segunda vez ya no
  p.golpear(r, c, { dano: 20, angulo: 45, base: 14, escala: 1.4 });
  let ko = false;
  for (let i = 0; i < 240 && !ko; i++) { p.paso([0, 0]); if (c.estado === "ko") ko = true; }
  afirma(ko, "una vez por vida: el segundo golpe así sí lo saca");
}
{
  const { p, c, r } = partida(260, 300);
  c.porcentaje = 20;
  p.golpear(r, c, { dano: 5, angulo: 45, base: 4, escala: 0.3 });
  afirma(c.recursos.terco === 1, "un golpe flojo no gasta Demasiado Terco");
  afirma(!seriaKO(p, c), "y no lo sacaría");
}
{
  // la Barrera: armadura (un golpe de caja le hace daño pero no lo interrumpe)
  const { p, c } = partida(260, 284);
  c.recursos.barrera = 80;
  meter(p, c, [FUE], 0);
  let interrumpido = false, recibio = false;
  for (let i = 0; i < 24; i++) { p.paso([FUE, i === 0 ? LIG : 0]); if (c.estado === "aturdido") interrumpido = true; if (c.porcentaje > 0) recibio = true; }
  afirma(recibio && !interrumpido, "con la Barrera, un golpe le hace daño pero no lo interrumpe");
}

// ---- Duro ----
{
  const flojo = (pj: typeof DARIAN) => {
    const p = new Partida({ escenario: DUEL_PRUEBA, jugadores: [{ pj, equipo: 0 }, { pj: MANIQUI_LIGERO, equipo: 1 }], vidas: 3, tiempo: 0, fuegoAmigo: false, semilla: 5 });
    p.paso([0, 0]);
    const [c, r] = p.luchadores; c.x = 260 * U; r.x = 300 * U; pasos(p, 3);
    p.golpear(r, c, { dano: 4, angulo: 45, base: 4, escala: 0.2 });
    return c.lanzar?.vel ?? 0;
  };
  const sinDuro = { ...DARIAN, kit: undefined };
  afirma(flojo(DARIAN) < flojo(sinDuro), "Duro: los golpes flojos lo empujan menos");
}

// ---- «Sujétalo, yo lo abro» ----
{
  const { p, c, r } = partida(250, 278);
  meter(p, c, SUJETA, 0);
  pasos(p, 4);
  r.dir = -1;
  let abre = false;
  for (let i = 0; i < 40; i++) { p.paso([0, i === 0 ? LIG : 0]); if (c.golpe === "esp_k_abre") abre = true; }
  afirma(abre, "si le pegan de cerca en la guardia, contraataca");
  afirma(c.porcentaje === 0, "el golpe del rival no le hace nada");
  afirma(r.porcentaje >= DARIAN.golpes.esp_k_abre.cajas[0].dano, `Desgarro lo abre (${r.porcentaje})`);
}
{
  const { p, c } = partida(250, 400);
  meter(p, c, SUJETA, 0);
  pasos(p, 20);
  afirma(c.estado === "ataque" && c.golpe === "esp_abajo", "si nadie le pega, se queda vendido hasta el final");
}
{
  const { p, c } = partida();
  c.y -= 40 * U; c.suelo = -1; c.estado = "aire";
  afirma(meter(p, c, SUJETA) !== "esp_abajo", "en el aire no sale");
}

// ---- Zarpazo de carne ----
{
  // fuera del escenario, debajo del borde izquierdo: el muñón se agarra y tira de él
  const { p, c } = partida();
  c.x = 100 * U; c.y = 300 * U; c.suelo = -1; c.estado = "aire"; c.vy = 0; c.dir = 1;
  meter(p, c, ZARPAZO, 0);
  pasos(p, DARIAN_CFG.zarpazo.t + 1);
  afirma(c.ancla !== null, "bajo el borde, el muñón alcanza la plataforma");
}
{
  // en mitad del aire, lejos de todo: solo el tirón
  const { p, c } = partida();
  c.x = 320 * U; c.y = 60 * U; c.suelo = -1; c.estado = "aire"; c.vy = 0;
  meter(p, c, ZARPAZO, 0);
  pasos(p, DARIAN_CFG.zarpazo.t + 1);
  afirma(c.ancla === null && c.vy < 0, "sin nada a su alcance, solo un tirón hacia arriba");
}

// ---- Ataque múltiple: el Medio da dos tajos ----
{
  const { p, c, r } = partida(250, 285);
  c.recursos.dT = -9999;
  let golpes = 0, antes = 0;
  meter(p, c, [MED], 0);
  for (let i = 0; i < 50; i++) { p.paso([0, 0]); if (r.porcentaje > antes) { golpes++; antes = r.porcentaje; } }
  afirma(golpes === 2, `el Medio golpea dos veces (${golpes})`);
}

// ---- el Fuerte (la animación de referencia) ----
{
  const { p, c, r } = partida(250, 290);
  meter(p, c, [FUE], 60);
  afirma(r.porcentaje >= 18, `el tajo Fuerte acierta con fuerza (${r.porcentaje})`);
}

// ---- en equipos: el tajo a quien golpea un compañero ----
{
  const p = new Partida({ escenario: DUEL_PRUEBA, jugadores: [{ pj: DARIAN, equipo: 0 }, { pj: MANIQUI_LIGERO, equipo: 0 }, { pj: MANIQUI_LIGERO, equipo: 1 }], vidas: 3, tiempo: 0, fuegoAmigo: false, semilla: 5 });
  p.paso([0, 0, 0]);
  const [c, a, r] = p.luchadores;
  c.x = 250 * U; c.dir = 1; r.x = 285 * U; r.dir = -1; a.x = 310 * U; a.dir = -1;
  for (let i = 0; i < 3; i++) p.paso([0, 0, 0]);
  let reacciona = false;
  for (let i = 0; i < 30; i++) { p.paso([0, i === 0 ? LIG : 0, 0]); if (c.golpe === "esp_k_reaccion") reacciona = true; }
  afirma(reacciona, "cuando un compañero golpea a un rival pegado a él, Darian le da un tajo");
  afirma(c.recursos.reac === 2, "gasta uno de sus tres usos");
}

// ---- Abrir el núcleo ----
{
  const { p, c, r } = partida(250, 320);
  c.medidor = 300;
  meter(p, c, [ABA, ABA | DER, DER | MED | FUE], 0);
  afirma(c.golpe === "definitiva", "Medio y Fuerte con el medidor lleno: la definitiva");
  for (let i = 0; i < 200 && c.golpeT <= DARIAN_CFG.nucleo.sujeta; i++) p.paso([0, 0]);   // (la definitiva empieza con la pausa de la partida)
  afirma((c.recursos.ultA & (1 << r.idx)) !== 0, "los tentáculos sujetan al rival cercano");
  for (let i = 0; i < 200 && c.golpeT <= DARIAN_CFG.nucleo.abre + 1; i++) p.paso([0, 0]);
  afirma(r.porcentaje >= DARIAN_CFG.nucleo.dano, `el tajo de fauces lo abre (${r.porcentaje})`);
}

// ---- determinismo ----
{
  const correr = () => {
    const { p, c, r } = partida(240, 300);
    const e = [FUE, 0, 0, 0, 0, 0, 0, 0, 0, 0, MED, 0, 0, 0, 0, 0, LIG, ...DIENTE, ...CAUTERIZA, ...SUJETA];
    for (let i = 0; i < 600; i++) p.paso([e[i % e.length], i % 37 === 0 ? LIG : 0]);
    return [c.x, c.y, c.porcentaje, r.x, r.y, r.porcentaje, c.recursos.dientes].join();
  };
  afirma(correr() === correr(), "dos partidas iguales acaban igual (determinista)");
}

// ---- golpes a la carrera: uno por botón (27-dic-2026) ----
{
  const COR = B.COR;
  for (const [boton, id] of [[LIG, "carrera"], [MED, "medio_carrera"], [FUE, "fuerte_carrera"]] as const) {
    const { p, c } = partida(160, 480);
    pasos(p, 25, DER | COR);
    afirma(c.estado === "correr", `corre antes de ${id}`);
    afirma(meter(p, c, [DER | COR | boton]) === id, `corriendo, ese botón saca ${id}`);
  }
  const { p, c } = partida();
  afirma(meter(p, c, [MED]) === "medio" && (pasos(p, 60), meter(p, c, [FUE]) === "fuerte"), "quieto, Medio y Fuerte siguen siendo los de siempre");
}

console.log(`${ok} bien, ${fallos} mal`);
if (fallos) process.exit(1);
