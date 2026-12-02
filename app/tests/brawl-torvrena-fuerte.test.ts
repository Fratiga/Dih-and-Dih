/* Pruebas de las variantes de salida del fuerte de Torvrena (docs/brawl/torvrena-fuerte-salidas.md) y medición de
   cómo se juegan. Desde app/: node tests/brawl-torvrena-fuerte.test.ts */
import { Partida } from "../src/brawl/sim/partida.ts";
import { B } from "../src/brawl/sim/tipos.ts";
import type { DefPersonaje, Entrada, Luchador } from "../src/brawl/sim/tipos.ts";
import { U } from "../src/brawl/sim/cfg.ts";
import { MANIQUI_LIGERO, MANIQUI_PESADO } from "../src/brawl/datos/maniquies.ts";
import { TORVRENA } from "../src/brawl/datos/personajes/torvrena.ts";
import { torvrenaConVariante } from "../src/brawl/datos/personajes/torvrena-pruebas.ts";
import type { VarianteAcierto, VarianteBloqueo } from "../src/brawl/datos/personajes/torvrena-pruebas.ts";
import { DUEL_PRUEBA } from "../src/brawl/datos/escenarios.ts";

let fallos = 0, ok = 0;
const afirma = (c: boolean, m: string) => { if (c) ok++; else { fallos++; console.log("FALLA:", m); } };
const poner = (l: Luchador, x: number, dir: 1 | -1) => { l.x = x * U; l.y = 250 * U; l.suelo = 0; l.dir = dir; l.vx = l.vy = l.ix = l.iy = 0; l.estado = "quieto"; l.t = 0; };

type Resultado = "acierta" | "bloqueado" | "falla";
/* Partida Torvrena (variante) contra un maniquí; el rival se cubre desde antes si toca. ent(i, t, r) da las entradas
   a partir del tick en que Torvrena pulsa Fuerte (i = 0). Devuelve lo que fue haciendo Torvrena. */
function jugar(def: DefPersonaje, rival: DefPersonaje, res: Resultado, ticks: number, ent: (i: number, t: Luchador, r: Luchador) => Entrada[], porcentaje = 0) {
  const p = new Partida({ escenario: DUEL_PRUEBA, jugadores: [{ pj: def, equipo: 0 }, { pj: rival, equipo: 1 }], vidas: 3, tiempo: 0, fuegoAmigo: false, semilla: 7 });
  p.paso([0, 0]);
  const [t, r] = p.luchadores;
  poner(t, 280, 1); poner(r, res === "falla" ? 480 : 310, -1); r.porcentaje = porcentaje;
  for (let i = 0; i < 12; i++) p.paso([0, res === "bloqueado" ? B.BLO : 0]);
  const fotos: { golpe: string | null; golpeT: number; estado: string }[] = [];
  for (let i = 0; i < ticks; i++) { p.paso(ent(i, t, r)); fotos.push({ golpe: t.golpe, golpeT: t.golpeT, estado: t.estado }); }
  return { p, t, r, fotos };
}
/* Último fotograma del fuerte que se vio antes de pasar a otra cosa */
const salida = (f: { golpe: string | null; golpeT: number; estado: string }[]) => {
  const k = f.findIndex((x, i) => i > 0 && f[i - 1].golpe === "fuerte" && x.golpe !== "fuerte");
  return k > 0 ? { desde: f[k - 1].golpeT, hacia: f[k].golpe ?? f[k].estado } : null;
};
const variantes: [VarianteAcierto, VarianteBloqueo][] = [["A1", "B1"], ["A1", "B2"], ["A2", "B1"], ["A2", "B2"], ["A2b", "B1"], ["A2b", "B2"]];

// 0. Los datos de siempre de Torvrena no cambian
afirma(!TORVRENA.golpes.fuerte.cancelar, "el fuerte de Torvrena sigue sin salidas en sus datos definitivos");
afirma(!TORVRENA.golpes.esp_neutral_cadena, "Torvrena no tiene arpón de caza en sus datos definitivos");
afirma(JSON.stringify(torvrenaConVariante("A2b", "B1").golpes.esp_neutral) === JSON.stringify(TORVRENA.golpes.esp_neutral), "con el arpón de caza, el especial normal no cambia");

for (const [a, b] of variantes) {
  const def = torvrenaConVariante(a, b);
  const nombre = `${a}·${b}`;

  // Arpón (Especial) pulsado en el fotograma 18 del fuerte
  const conArpon = (res: Resultado) => jugar(def, MANIQUI_LIGERO, res, 70, (i, t) => [t.golpe === "fuerte" && t.golpeT === 18 && i < 60 ? B.ESP : i === 0 ? B.FUE : 0, res === "bloqueado" ? B.BLO : 0]);
  {
    const { t, fotos } = conArpon("acierta");
    const s = salida(fotos);
    if (a === "A2" || a === "A2b") {
      const id = a === "A2" ? "esp_neutral" : "esp_neutral_cadena";
      afirma(s?.hacia === id && s.desde === 19, `${nombre}: al acertar, el Especial saca ${id} en el fotograma 20 (salió en ${s?.desde} hacia ${s?.hacia})`);
      afirma(t.recursos.arpones === 2, `${nombre}: el arpón gasta uno de los tres (${t.recursos.arpones} quedan)`);
    } else {
      afirma(!s || s.desde >= 39, `${nombre}: al acertar no hay arpón antes del fotograma 40`);
      afirma(t.recursos.arpones === 3, `${nombre}: si la ventana no lo permite, no se gasta ningún arpón (${t.recursos.arpones})`);
    }
  }
  for (const res of ["bloqueado", "falla"] as Resultado[]) {
    const { fotos } = conArpon(res);
    const s = salida(fotos);
    afirma(!s || s.desde >= 39, `${nombre}: ${res === "falla" ? "fallando" : "bloqueado"}, el Especial no cancela el fuerte`);
  }

  // Cubrirse (Bloqueo) pulsado en el fotograma 30
  const cubrirse = (res: Resultado) => jugar(def, MANIQUI_LIGERO, res, 70, (i, t) => [t.golpe === "fuerte" && t.golpeT === 30 ? B.BLO : i === 0 ? B.FUE : 0, res === "bloqueado" ? B.BLO : 0]);
  {
    const s = salida(cubrirse("bloqueado").fotos);
    if (b === "B2") afirma(s?.hacia === "guardia" && s.desde === 31, `${nombre}: bloqueado, se cubre en el fotograma 32 (salió en ${s?.desde} hacia ${s?.hacia})`);
    else afirma(!s || s.desde >= 39, `${nombre}: bloqueado, no puede cubrirse antes del 40`);
  }
  for (const res of ["acierta", "falla"] as Resultado[]) {
    const s = salida(cubrirse(res).fotos);
    afirma(!s || s.desde >= 39, `${nombre}: ${res === "falla" ? "fallando" : "acertando"} no hay salida a cubrirse antes del 40`);
  }

  // Recuperación abandonable desde el fotograma 40 en los tres resultados (Ligero pulsado en el 36)
  for (const res of ["acierta", "bloqueado", "falla"] as Resultado[]) {
    const { fotos } = jugar(def, MANIQUI_LIGERO, res, 80, (i, t) => [t.golpe === "fuerte" && t.golpeT === 36 ? B.LIG : i === 0 ? B.FUE : 0, res === "bloqueado" ? B.BLO : 0]);
    const s = salida(fotos);
    afirma(s?.hacia === "ligero" && s.desde === 39, `${nombre}, ${res}: el Ligero guardado sale en el fotograma 40 (salió en ${s?.desde} hacia ${s?.hacia})`);
  }

  // Con el arpón de caza, el Especial pulsado en reposo sigue siendo el arpón de siempre
  if (a === "A2b") {
    const { t } = jugar(def, MANIQUI_LIGERO, "falla", 20, (i) => [i === 0 ? B.ESP : 0, 0]);
    afirma(t.golpe === "esp_neutral", `${nombre}: en reposo el Especial es el arpón de siempre (${t.golpe})`);
  }

  // Sin pulsar nada, el fuerte se ve entero hasta el último fotograma
  const { fotos } = jugar(def, MANIQUI_LIGERO, "falla", 60, (i) => [i === 0 ? B.FUE : 0, 0]);
  afirma(Math.max(...fotos.filter((x) => x.golpe === "fuerte").map((x) => x.golpeT)) >= 43, `${nombre}: sin pulsar nada el fuerte se ve hasta el final`);
}

/* ---------- Mediciones (no fallan: son para decidir jugando) ---------- */

// Bloqueado: ventaja de Torvrena con B1 y con B2 (el rival pulsa Ligero sin parar tras bloquear)
console.log("\nBloqueado: ¿cuánto la castigan?");
for (const b of ["B1", "B2"] as VarianteBloqueo[]) {
  for (const [nombre, rival] of [["ligero", MANIQUI_LIGERO], ["pesado", MANIQUI_PESADO]] as const) {
    let contacto = -1, libreT = -1, ataca = -1, golpeado = false;
    jugar(torvrenaConVariante("A1", b), rival, "bloqueado", 90, (i, t, r) => {
      if (contacto < 0 && t.bloqueado) contacto = i;
      if (contacto >= 0 && libreT < 0 && (t.estado === "guardia" || t.estado !== "ataque")) libreT = i;
      if (contacto >= 0 && ataca < 0 && r.estado === "ataque") ataca = i;
      if (contacto >= 0 && t.porcentaje > 0) golpeado = true;
      return [i === 0 ? B.FUE : t.golpe === "fuerte" && t.golpeT >= 31 ? B.BLO : 0, contacto < 0 ? B.BLO : i % 2 ? B.LIG : 0];
    });
    console.log(`  ${b} contra el maniquí ${nombre}: Torvrena puede cubrirse o actuar ${libreT - ataca} ticks después de que el rival empieza su ligero; ${golpeado ? "LA ALCANZA" : "no la alcanza"}`);
  }
}

// A2: ¿engancha el arpón tras el fuerte? Sin defenderse y con el rival esquivando en el aire en cuanto puede
console.log("\nA2: ¿el arpón alcanza al rival que sale despedido?");
for (const [nombre, rival] of [["ligero", MANIQUI_LIGERO], ["pesado", MANIQUI_PESADO]] as const) {
  for (const porc of [0, 40, 80, 120]) {
    for (const esquiva of [false, true]) {
      let engancha = false, esquivo = false;
      const { p } = jugar(torvrenaConVariante("A2", "B1"), rival, "acierta", 70, (i, t, r) => {
        const enAire = r.suelo < 0;
        if (r.estado === "esquivaAire") esquivo = true;
        return [i === 0 ? B.FUE : t.golpe === "fuerte" && t.golpeT >= 18 && t.golpeT <= 22 ? B.ESP : 0, esquiva && enAire && (i % 3 === 0) ? B.BLO : 0];
      }, porc);
      engancha = p.luchadores[1].marcas.some((m) => m.tipo === "enganchado");
      console.log(`  maniquí ${nombre} a ${porc} %, ${esquiva ? "esquivando en el aire" : "sin defenderse"}: ${engancha ? "ENGANCHADO" : "escapa"}${esquiva && !esquivo ? " (no llegó a poder esquivar)" : ""}`);
    }
  }
}

// A2 contra A2b: ¿engancha según el porcentaje y según cómo corrige el rival su trayectoria (influencia direccional)?
console.log("\nA2 / A2b: ¿engancha? (X sí, . no) · columnas: ligero 0/40/80/120 % | pesado 0/40/80/120 %");
const DI: [string, number][] = [["sin corregir", 0], ["hacia ella y abajo", B.IZQ | B.ABA], ["lejos y arriba", B.DER | B.ARR], ["abajo", B.ABA], ["arriba", B.ARR]];
for (const a of ["A2", "A2b"] as VarianteAcierto[]) {
  for (const [nd, di] of DI) {
    const fila = [MANIQUI_LIGERO, MANIQUI_PESADO].map((rival) => [0, 40, 80, 120].map((porc) => {
      let golpeado = false;
      const { r } = jugar(torvrenaConVariante(a, "B1"), rival, "acierta", 70, (i, t, r) => {
        if (t.acerto) golpeado = true;
        return [i === 0 ? B.FUE : t.golpe === "fuerte" && t.golpeT >= 19 ? B.ESP : 0, golpeado && r.lanzar ? di : 0];
      }, porc);
      return r.marcas.some((m) => m.tipo === "enganchado") ? "X" : ".";
    }).join("")).join(" | ");
    console.log(`  ${a.padEnd(3)} ${nd.padEnd(20)} ${fila}`);
  }
}

console.log(`\n${ok} bien, ${fallos} fallos`);
if (fallos) process.exit(1);
