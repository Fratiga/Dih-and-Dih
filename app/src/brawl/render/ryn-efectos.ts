/* Brawl: lo que Ryn pinta en el mundo y en el marcador (sim/kit-ryn.ts). Va en su propio módulo para tocar lo mínimo
   render/pelea.ts, que comparten todos los personajes: allí solo hay unas pocas llamadas.
   - el insulto de la Burla cruel (proyectil «burla»): un bocadillo con garabatos que vuela;
   - la pequeña cabaña: una cúpula de luz del color de su estación;
   - el encantado (Persona encantadora y el otoño): corazoncitos que le giran sobre la cabeza;
   - el burlado (Burla cruel): una nubecilla de garabatos sobre la cabeza;
   - el escudo del Manto de inspiración: una burbuja fina alrededor de cada aliado que lo tenga;
   - la orden: el símbolo de la que ha salido (flecha hacia ella, flecha fuera, flecha abajo o la palma) sobre el rival;
   - en el marcador, la Inspiración bárdica (cinco rombos), los virotes y la estación. */
import type Phaser from "phaser";
import type { Partida } from "../sim/partida.ts";
import type { Luchador, Proyectil } from "../sim/tipos.ts";
import { U } from "../sim/cfg.ts";
import { RYN_CFG } from "../sim/kit-ryn.ts";

type G = Phaser.GameObjects.Graphics;
const OSCURO = 0x14121a;
/* el color de la magia de cada estación: otoño, invierno, primavera y verano */
const LUZ = [0xffd6ec, 0xd8f2ff, 0xffe0ef, 0xffe6b8];
const LUZ_F = [0xf4cf6a, 0x8fd3ff, 0x7fcf6a, 0xff9a4a];
const ROSA = 0xff9ac4;

function corazon(g: G, x: number, y: number, col: number, a = 1): void {
  x = Math.round(x); y = Math.round(y);
  g.fillStyle(col, a).fillRect(x, y, 2, 1).fillRect(x + 3, y, 2, 1).fillRect(x - 1, y + 1, 7, 1).fillRect(x, y + 2, 5, 1).fillRect(x + 1, y + 3, 3, 1).fillRect(x + 2, y + 4, 1, 1);
}

/* El insulto: un bocadillo blanco con garabatos rosas y oscuros («#@!»), que se mece al volar */
export function dibujarProyectilRyn(g: G, pr: Proyectil, tick: number): boolean {
  if (pr.tag !== "burla") return false;
  const x = Math.round(pr.x / U), y = Math.round(pr.y / U + Math.sin(tick / 3) * 1), dir = Math.sign(pr.vx) || 1;
  g.fillStyle(OSCURO, 1).fillRect(x - 8, y - 6, 16, 11);
  g.fillStyle(0xfff6fb, 1).fillRect(x - 7, y - 5, 14, 9);
  // la cola, hacia quien lo dijo
  g.fillStyle(OSCURO, 1).fillTriangle(x - dir * 4, y + 4, x - dir * 9, y + 8, x - dir * 1, y + 4);
  g.fillStyle(0xfff6fb, 1).fillTriangle(x - dir * 4, y + 3, x - dir * 7, y + 6, x - dir * 2, y + 3);
  // los garabatos: almohadilla, arroba y exclamación, que cambian un poco
  const v = (tick >> 2) & 1;
  g.fillStyle(0xd23a6a, 1).fillRect(x - 5, y - 3 + v, 1, 5).fillRect(x - 3, y - 3 + v, 1, 5).fillRect(x - 6, y - 2 + v, 4, 1).fillRect(x - 6, y + v, 4, 1);
  g.fillStyle(OSCURO, 1).fillRect(x - 1, y - 2, 3, 3).fillRect(x, y - 1, 1, 1);
  g.fillStyle(0xfff6fb, 1).fillRect(x, y - 1, 1, 1);
  g.fillStyle(0xd23a6a, 1).fillRect(x + 4, y - 3 - v, 1, 4).fillRect(x + 4, y + 2 - v, 1, 1);
  return true;
}

/* La cúpula, los encantados, los burlados, los escudos y la orden */
export function dibujarMundoRyn(g: G, p: Partida): void {
  for (const l of p.luchadores) {
    if (l.pj !== "ryn") continue;
    const R = l.recursos, est = ((R.estacion ?? 0) % 4 + 4) % 4;
    if ((R.cabana ?? 0) > 0) cabana(g, R.cabX / U, R.cabY / U, R.cabana, est, p.tick);
    if (l.estado === "ko" || l.estado === "fuera") continue;
    // el encantado: corazones que le giran sobre la cabeza (parpadean al acabarse)
    if ((R.encantadoT ?? 0) > 0) {
      const v = p.luchadores[R.encantado - 1];
      if (v && (R.encantadoT > 40 || (p.tick >> 2) & 1)) {
        const cx = v.x / U, cy = v.y / U - p.pj(v).h / U - 8;
        for (let i = 0; i < 3; i++) { const a = p.tick / 12 + (i * Math.PI * 2) / 3; corazon(g, cx + Math.cos(a) * 8 - 3, cy + Math.sin(a) * 2.5, i === 1 ? 0xffffff : ROSA); }
      }
    }
    // el burlado: una nubecilla oscura con un garabato
    if ((R.burladoT ?? 0) > 0) {
      const v = p.luchadores[R.burlado - 1];
      if (v && v.estado !== "ko" && v.estado !== "fuera") {
        const cx = Math.round(v.x / U), cy = Math.round(v.y / U - p.pj(v).h / U - 9 + Math.sin(p.tick / 10));
        g.fillStyle(0x4a4458, 0.9).fillEllipse(cx, cy, 14, 6).fillEllipse(cx - 4, cy - 2, 8, 6).fillEllipse(cx + 3, cy - 3, 9, 7);
        g.lineStyle(1, 0xd23a6a, 1).lineBetween(cx - 3, cy, cx - 1, cy - 2).lineBetween(cx - 1, cy - 2, cx + 1, cy).lineBetween(cx + 1, cy, cx + 3, cy - 2);
      }
    }
    // el escudo del Manto de inspiración: una burbuja fina que brilla más cuanto más le queda
    for (const o of p.luchadores) {
      const queda = R[`esc${o.idx}`] ?? 0;
      if (queda <= 0 || o.estado === "ko" || o.estado === "fuera") continue;
      const h = p.pj(o).h / U, cx = o.x / U, cy = o.y / U - h / 2;
      const a = 0.25 + 0.45 * (queda / RYN_CFG.escudo);
      g.lineStyle(1, LUZ[est], a).strokeEllipse(cx, cy, p.pj(o).w / U + 14, h + 12);
      const b = p.tick / 15 + o.idx;
      g.fillStyle(0xffffff, a).fillRect(Math.round(cx + Math.cos(b) * (p.pj(o).w / U / 2 + 6)), Math.round(cy + Math.sin(b) * (h / 2 + 5)), 1, 1);
    }
    // la orden: su símbolo sobre el rival que tenía delante, mientras dura la palabra
    if (l.estado === "ataque" && (l.golpe === "esp_lado" || l.golpe === "esp_lado_aire" || l.golpe === "esp_k_orden_manto") && R.orden > 0) {
      const w = l.golpe === "esp_k_orden_manto" ? RYN_CFG.ordenMantoT : RYN_CFG.ordenT, t = l.golpeT - w;
      if (t >= 0 && t < 24) simboloOrden(g, l.x / U + l.dir * 34, l.y / U - 62 - Math.min(t, 6), R.orden, l.dir, est, R.potenciada === 1, t);
    }
  }
}

/* La cúpula de la pequeña cabaña: brota en 6 fotogramas, brilla con un reflejo que la recorre y parpadea al acabarse.
   Del tamaño de la zona que protege (sim/kit-ryn.ts: el radio a cada lado y el doble hacia arriba), así que cubre a
   Ryn entera (28-dic-2026, el usuario: «la cúpula es muy pequeña, tendría que mínimo cubrir a Ryn»; era media
   circunferencia del radio, más baja que ella) */
function cabana(g: G, x: number, y: number, queda: number, est: number, tick: number): void {
  const total = RYN_CFG.cabana, r0 = RYN_CFG.cabanaRadio;
  const k = Math.min(1, (total - queda + 1) / 6);
  if (queda < 24 && (tick >> 1) & 1) return;
  const rx = Math.round(r0 * (0.4 + 0.6 * k)), ry = Math.round(r0 * 1.9 * (0.4 + 0.6 * k)), col = LUZ[est];
  x = Math.round(x); y = Math.round(y);
  // media elipse: el arco de la cúpula, de un lado del suelo al otro
  const arco = (dx: number, dy: number, a0 = Math.PI, a1 = Math.PI * 2) => {
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i <= 32; i++) { const a = a0 + ((a1 - a0) * i) / 32; pts.push({ x: x + Math.cos(a) * (rx - dx), y: y + Math.sin(a) * (ry - dy) }); }
    return pts as Phaser.Math.Vector2[];
  };
  g.fillStyle(col, 0.16).fillPoints(arco(0, 0), true);
  g.lineStyle(2, col, 0.55).strokePoints(arco(0, 0), false);
  // el brillo de cristal arriba a la izquierda
  g.lineStyle(1, 0xffffff, 0.6).strokePoints(arco(3, 4, Math.PI * 1.15, Math.PI * 1.4), false);
  // el reflejo que la recorre y una franja en el suelo
  const a = Math.PI + ((tick % 60) / 60) * Math.PI;
  g.fillStyle(0xffffff, 0.8).fillRect(Math.round(x + Math.cos(a) * rx), Math.round(y + Math.sin(a) * ry), 2, 2);
  g.fillStyle(LUZ_F[est], 0.5).fillRect(x - rx, y - 1, rx * 2, 1);
}

/* El símbolo de cada orden, en luz de su estación: ¡Ven! (flecha hacia ella), ¡Fuera! (flecha hacia fuera), ¡Al suelo!
   (flecha abajo) y ¡Alto! (la palma) */
function simboloOrden(g: G, x: number, y: number, orden: number, dir: number, est: number, pot: boolean, t: number): void {
  const a = t < 18 ? 1 : 1 - (t - 18) / 6, col = LUZ[est], borde = LUZ_F[est];
  x = Math.round(x); y = Math.round(y);
  g.fillStyle(OSCURO, 0.6 * a).fillCircle(x, y, pot ? 9 : 8);
  g.lineStyle(1, borde, a).strokeCircle(x, y, pot ? 9 : 8);
  if (pot) g.lineStyle(1, 0xffffff, a * 0.8).strokeCircle(x, y, 11);
  g.fillStyle(col, a);
  if (orden === 1 || orden === 2) {
    const s = orden === 1 ? -dir : dir;   // ¡Ven!: hacia ella; ¡Fuera!: hacia fuera
    g.fillRect(x - 4, y - 1, 8, 2).fillTriangle(x + s * 6, y, x + s * 2, y - 4, x + s * 2, y + 4);
  } else if (orden === 3) {
    g.fillRect(x - 1, y - 5, 2, 7).fillTriangle(x, y + 6, x - 4, y + 2, x + 4, y + 2);
  } else {
    g.fillRect(x - 3, y - 1, 6, 6).fillRect(x - 3, y - 5, 1, 4).fillRect(x - 1, y - 6, 1, 5).fillRect(x + 1, y - 6, 1, 5).fillRect(x + 3, y - 4, 1, 4);
  }
}

/* En el marcador: la Inspiración bárdica (rombos dorados), los virotes y un punto del color de su estación */
export function dibujarHudRyn(m: G, l: Luchador, x0: number): void {
  if (l.pj !== "ryn") return;
  const R = l.recursos, est = ((R.estacion ?? 0) % 4 + 4) % 4;
  let x = x0;
  for (let k = 0; k < RYN_CFG.inspMax; k++) {
    const hay = k < (R.insp ?? 0);
    m.fillStyle(hay ? 0xf4cf6a : 0x3a3644, 1).fillRect(x + 1, 25, 1, 1).fillRect(x, 26, 3, 1).fillRect(x + 1, 27, 1, 1);
    if (hay) m.fillStyle(0xfff1b8, 1).fillRect(x + 1, 26, 1, 1);
    x += 5;
  }
  x += 2;
  for (let k = 0; k < 2; k++) {
    const hay = k < (R.virotes ?? 0);
    m.fillStyle(hay ? 0xc9a46a : 0x3a3644, 1).fillRect(x, 24, 1, 6);
    m.fillStyle(hay ? 0xd8dde4 : 0x3a3644, 1).fillRect(x, 24, 1, 2);
    x += 3;
  }
  m.fillStyle(LUZ_F[est], 1).fillRect(x + 2, 25, 3, 3);
  // el Manto de majestad: lo que le queda, en una barra fina
  if ((R.manto ?? 0) > 0) {
    m.fillStyle(0x2a2733, 1).fillRect(x0, 31, 50, 2);
    m.fillStyle(LUZ[est], 1).fillRect(x0, 31, Math.round(50 * (R.manto / RYN_CFG.manto)), 2);
  }
}
