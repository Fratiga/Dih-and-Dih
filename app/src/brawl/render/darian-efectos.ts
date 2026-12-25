/* Brawl: lo que Darian pinta en el mundo y en el marcador (sim/kit-darian.ts). Va en su propio módulo para tocar lo mínimo
   render/pelea.ts, que comparten todos los personajes: allí solo hay tres llamadas.
   - el Diente arrojadizo (proyectil con marca «diente»), girando, con un hilo de sangre detrás;
   - Abrir el núcleo: los tentáculos de carne que salen del suelo y se enroscan a los rivales sujetos;
   - la Barrera de Demasiado Terco: un halo plateado que tiembla;
   - en el marcador: los dientes de Desgarro (hasta cuatro), la espera del Golpe Cauterizante y si le queda Demasiado Terco. */
import type Phaser from "phaser";
import type { Partida } from "../sim/partida.ts";
import type { Luchador, Proyectil } from "../sim/tipos.ts";
import { U } from "../sim/cfg.ts";
import { DARIAN_CFG } from "../sim/kit-darian.ts";

type G = Phaser.GameObjects.Graphics;
const OSCURO = 0x14121a, HUESO = 0xf6f1e4, HUESO_S = 0xa8946c, SANGRE = 0x9a1c28, CARNE = 0xa42c36, CARNE_S = 0x6a1620, CARNE_L = 0xd4545c;

/* El diente que vuela: un triángulo de hueso que gira, con unas gotas detrás */
export function dibujarProyectilDarian(g: G, pr: Proyectil, tick: number): boolean {
  if (pr.tag !== "diente") return false;
  const x = Math.round(pr.x / U), y = Math.round(pr.y / U), dir = Math.sign(pr.vx) || 1;
  for (let k = 1; k <= 3; k++) g.fillStyle(SANGRE, 0.6 - k * 0.15).fillRect(x - dir * (3 + k * 3), y + (k & 1), 2, 1);
  const f = (tick >> 1) & 3;
  g.fillStyle(OSCURO, 1).fillRect(x - 3, y - 3, 7, 6);
  if (f === 0 || f === 2) { g.fillStyle(HUESO, 1).fillRect(x - 2, y - 1, 5, 2); g.fillStyle(HUESO_S, 1).fillRect(x + (f ? -2 : 2), y - 2, 1, 4); }
  else { g.fillStyle(HUESO, 1).fillRect(x - 1, y - 2, 2, 4); g.fillStyle(HUESO_S, 1).fillRect(x - 1, y + (f === 1 ? 1 : -2), 2, 1); }
  return true;
}

/* Un tentáculo de carne que sale del suelo en (x, y0) y sube hasta (x2, y2), ondulando */
function tentaculo(g: G, x: number, y0: number, x2: number, y2: number, fase: number, grosor: number): void {
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const k = i / n, w = Math.max(1, Math.round(grosor * (1 - k * 0.7)));
    const px = x + (x2 - x) * k + Math.sin(k * 6 + fase) * 3 * k, py = y0 + (y2 - y0) * k;
    g.fillStyle(OSCURO, 1).fillRect(Math.round(px - w / 2) - 1, Math.round(py) - 1, w + 2, 4);
    g.fillStyle(i % 3 === 1 ? CARNE_L : i % 2 ? CARNE_S : CARNE, 1).fillRect(Math.round(px - w / 2), Math.round(py), w, 3);
  }
}

/* Abrir el núcleo y la Barrera */
export function dibujarMundoDarian(g: G, p: Partida): void {
  for (const l of p.luchadores) {
    if (l.pj !== "darian" || l.estado === "ko" || l.estado === "fuera") continue;
    const R = l.recursos;
    if (l.estado === "ataque" && l.golpe === "definitiva") {
      const t = l.golpeT, nu = DARIAN_CFG.nucleo;
      if (t >= nu.sujeta && t <= nu.abre + 4) {
        for (const d of p.luchadores) {
          if (!(R.ultA & (1 << d.idx)) && t <= nu.abre) continue;
          if (t > nu.abre && d.estado === "ko") continue;
          const dx = d.x / U, dy = d.y / U, sube = Math.min(1, (t - nu.sujeta) / 6);
          if (t > nu.abre) continue;
          for (let k = 0; k < 3; k++) tentaculo(g, dx - 10 + k * 10, dy, dx - 4 + k * 4, dy - (14 + k * 6) * sube, p.tick / 6 + k * 2, 4);
        }
        // la tierra abierta a sus pies
        const sx = l.x / U + l.dir * 14, sy = l.y / U;
        g.fillStyle(CARNE_S, 0.8).fillRect(Math.round(sx) - 8, Math.round(sy) - 1, 16, 2);
      }
    }
    if ((R.barrera ?? 0) > 0) {
      const a = 0.25 + 0.15 * Math.sin(p.tick / 3), x = l.x / U, y = l.y / U - 34;
      g.lineStyle(1, 0xdfe2e8, a + 0.3).strokeEllipse(x + ((p.tick >> 1) & 1), y, 34, 74);
      g.fillStyle(0xdfe2e8, a * 0.4).fillEllipse(x, y, 30, 70);
    }
  }
}

/* En el marcador (rx: dónde empiezan los recursos del kit): los dientes, el Cauterizante y Demasiado Terco */
export function dibujarHudDarian(m: G, l: Luchador, rx: number): void {
  if (l.pj !== "darian") return;
  const R = l.recursos;
  for (let k = 0; k < DARIAN_CFG.dientes; k++) {
    const x = rx + k * 6, tiene = k < (R.dientes ?? 0);
    m.fillStyle(tiene ? HUESO : 0x3a3644, 1).fillRect(x, 26, 4, 3).fillRect(x + 1, 29, 2, 2);
    if (tiene) m.fillStyle(SANGRE, 1).fillRect(x, 25, 4, 1);
  }
  // el Golpe Cauterizante: la barra se llena hasta estar listo
  const listo = 1 - (R.cauT ?? 0) / DARIAN_CFG.cauEspera;
  m.fillStyle(0x3a3644, 1).fillRect(rx, 33, 22, 2);
  m.fillStyle(listo >= 1 ? 0xffa24a : 0x8a4a2a, 1).fillRect(rx, 33, Math.round(22 * listo), 2);
  if (R.terco) m.fillStyle(0xdfe2e8, 1).fillRect(rx + 26, 26, 3, 7);
}
