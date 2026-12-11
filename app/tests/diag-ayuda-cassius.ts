/* Diagnóstico de la ayuda de puntería del disparo de frente de Cassius (±12°, sim/kits.ts). Dispara contra el maniquí
   ligero a varias distancias y alturas (agachado, de pie y suspendido en el aire a distintas alturas) con la mira
   asentada, con y sin ayuda, y dice si acierta. No es una prueba: imprime una tabla para docs/juego-de-pelea.md.
   Desde app/: node tests/diag-ayuda-cassius.ts */
import { Partida } from "../src/brawl/sim/partida.ts";
import { B } from "../src/brawl/sim/tipos.ts";
import { U } from "../src/brawl/sim/cfg.ts";
import { MANIQUI_LIGERO } from "../src/brawl/datos/maniquies.ts";
import { CASSIUS } from "../src/brawl/datos/personajes/cassius.ts";
import { DUEL_PRUEBA } from "../src/brawl/datos/escenarios.ts";

const sinAyuda = process.argv.includes("--sin-ayuda");
function prueba(dist: number, alto: number, agachado: boolean): string {
  const def = sinAyuda ? CASSIUS : CASSIUS;
  const p = new Partida({ escenario: DUEL_PRUEBA, jugadores: [{ pj: def, equipo: 0 }, { pj: MANIQUI_LIGERO, equipo: 1 }], vidas: 3, tiempo: 0, fuegoAmigo: false, semilla: 7 });
  p.paso([0, 0]);
  const [c, r] = p.luchadores;
  const x0 = 150, suelo = 250;
  c.x = x0 * U; c.dir = 1; r.x = (x0 + dist) * U; r.dir = -1;
  c.recursos.postura = 1; c.recursos.mira = 120;
  if (sinAyuda) (c.recursos as Record<string, number>).sinAyuda = 1;
  const sujetar = () => {
    r.x = (x0 + dist) * U;
    if (alto > 0) { r.y = (suelo - alto) * U; r.vy = 0; r.suelo = -1; r.estado = "aire"; }
  };
  for (let i = 0; i < 80 && r.porcentaje === 0; i++) {
    sujetar();
    p.paso([i === 0 ? B.MED : 0, agachado ? B.ABA : 0]);
    c.recursos.mira = 120;
  }
  return r.porcentaje > 0 ? "acierta" : "falla";
}
const filas: [string, number, boolean][] = [["agachado", 0, true], ["de pie", 0, false], ["saltando a 20 px", 20, false], ["a 40 px", 40, false], ["a 60 px", 60, false], ["a 90 px", 90, false]];
console.log(sinAyuda ? "SIN AYUDA" : "CON AYUDA ±12°");
console.log("rival            | 60 px   | 120 px  | 200 px  | 300 px");
for (const [n, alto, ag] of filas) console.log(n.padEnd(16), "|", [60, 120, 200, 300].map((d) => prueba(d, alto, ag).padEnd(7)).join(" | "));
