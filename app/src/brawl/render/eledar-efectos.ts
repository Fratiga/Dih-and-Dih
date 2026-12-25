/* Brawl: lo que Eledar pinta en el mundo y en el marcador (sim/kit-eledar.ts). Va en su propio módulo para tocar lo mínimo
   render/pelea.ts, que comparten todos los personajes: allí solo hay tres llamadas.
   - las cartas que vuelan (proyectil con marca «carta:<carta>»), girando, con el color de su palo;
   - el zorro de los destinos a sus pies, y el Fuego fatuo (marca «zorro») corriendo envuelto en llamas;
   - la Carta roja: vuela en arco, queda en el suelo latiendo y estalla;
   - La Estrella: una estrella cae sobre cada rival;
   - los trucos: el rayo de hielo (marca «escarcha») y la hoguera de Crear fogata;
   - la mano en el marcador: cinco cartas con el color de su palo (las figuras con filete dorado), el zorro y la suerte. */
import type Phaser from "phaser";
import type { Partida } from "../sim/partida.ts";
import type { Luchador, Proyectil } from "../sim/tipos.ts";
import { U } from "../sim/cfg.ts";
import { ELEDAR_CFG, esFigura, paloDe } from "../sim/kit-eledar.ts";

type G = Phaser.GameObjects.Graphics;
const OSCURO = 0x14121a;
const CARTA = 0x2c30b2, CARTA_L = 0x7280ff, MARCO = 0xeef0ff, ORO = 0xffd27a;
const PALO = [0x9a96b4, 0xff8a3d, 0x8fdcff, 0xffd54a, 0xc49bff];   // 0: en blanco, luego bastos, copas, oros y espadas
const colorDe = (c: number) => PALO[paloDe(c)];

/* Una carta en el mundo: gira sobre su eje vertical (el ancho se estrecha) */
function carta(g: G, x: number, y: number, c: number, giro: number, alto = 8): void {
  const w = Math.max(1, Math.round(Math.abs(Math.cos(giro)) * 6)), h = alto;
  const x0 = Math.round(x - w / 2), y0 = Math.round(y - h / 2);
  g.fillStyle(OSCURO, 1).fillRect(x0 - 1, y0 - 1, w + 2, h + 2);
  g.fillStyle(MARCO, 1).fillRect(x0, y0, w, h);
  if (w > 2) {
    g.fillStyle(Math.cos(giro) > 0 ? CARTA : CARTA_L, 1).fillRect(x0 + 1, y0 + 1, w - 2, h - 2);
    g.fillStyle(colorDe(c), 1).fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2);
  }
  if (esFigura(c)) g.fillStyle(ORO, 1).fillRect(x0, y0 - 1, w, 1);
}

/* El zorro espectral, de unos 14 px, mirando a dir; corriendo, las patas se alternan */
function zorro(g: G, x: number, y: number, dir: number, tick: number, alfa: number, corre: boolean): void {
  const X = (dx: number) => Math.round(x + dx * dir), paso = (tick >> 2) & 1;
  const rect = (dx: number, dy: number, w: number, h: number, col: number, a = alfa) => g.fillStyle(col, a).fillRect(dir > 0 ? X(dx) : X(dx) - w + 1, Math.round(y + dy), w, h);
  const C = 0xffb070, CL = 0xfff0d8, CS = 0xff7a3a;
  g.fillStyle(0xffc890, alfa * 0.25).fillEllipse(x, y - 6, 26, 14);                 // el halo espectral
  rect(-8, -7, 4, 2, CS); rect(-10, -9, 3, 2, C); rect(-11, -10, 2, 2, CL);         // la cola, alzada, con la punta clara
  rect(-12, -12 - ((tick >> 3) & 1), 1, 2, 0xfff1b8, alfa * 0.8);                   // una llamita en la punta
  rect(-5, -7, 9, 4, C); rect(-4, -4, 7, 1, CL);                                     // el cuerpo y la tripa clara
  rect(3, -10, 4, 4, C); rect(6, -8, 2, 2, CL); rect(3, -12, 1, 2, C); rect(5, -12, 1, 2, C);   // cabeza, hocico y orejas
  g.fillStyle(OSCURO, alfa).fillRect(dir > 0 ? X(5) : X(5), Math.round(y - 9), 1, 1);                  // el ojo
  const pa = corre ? paso : 0;
  rect(-4 + pa, -3, 1, 3, CS); rect(-2 - pa, -3, 1, 3, CS); rect(1 + pa, -3, 1, 3, CS); rect(3 - pa, -3, 1, 3, CS);
}

function llamas(g: G, x: number, y: number, tick: number, n = 5): void {
  for (let i = 0; i < n; i++) {
    const t = (tick + i * 7) % 14, dx = ((i * 5) % 11) - 5, sube = t * 0.9;
    g.fillStyle(t < 5 ? 0xfff1b8 : t < 10 ? 0xff9a4a : 0xc8402a, 1 - t / 16).fillRect(Math.round(x + dx), Math.round(y - 4 - sube), 2, 2);
  }
}

function estrella(g: G, x: number, y: number, r: number, col: number, a = 1): void {
  x = Math.round(x); y = Math.round(y);
  g.fillStyle(col, a).fillRect(x - r, y, r * 2 + 1, 1).fillRect(x, y - r, 1, r * 2 + 1);
  g.fillStyle(0xffffff, a).fillRect(x - 1, y - 1, 3, 3);
}

/* Las cartas y el zorro que vuelan: devuelve si el proyectil era suyo (y ya está dibujado) */
export function dibujarProyectilEledar(g: G, pr: Proyectil, tick: number): boolean {
  const x = pr.x / U, y = pr.y / U, dir = Math.sign(pr.vx) || 1;
  if (pr.tag?.startsWith("carta:")) {
    const c = Number(pr.tag.slice(6)), col = colorDe(c);
    for (let k = 1; k <= 3; k++) g.fillStyle(col, 0.5 - k * 0.13).fillRect(Math.round(x - dir * (3 + k * 3)), Math.round(y) - 1, 3, 2);
    carta(g, x, y, c, tick / 2.5);
    return true;
  }
  if (pr.tag === "escarcha") {
    // un rayo de hielo: halo celeste, núcleo blanco y cristales que se quedan atrás
    const x0 = Math.round(x - dir * 16), x1 = Math.round(x + dir * 5), yy = Math.round(y);
    g.lineStyle(4, 0x8fdcff, 0.35).lineBetween(x0, yy, x1, yy);
    g.lineStyle(2, 0xbfeaff, 1).lineBetween(x0 + dir * 4, yy, x1, yy);
    g.fillStyle(0xffffff, 1).fillRect(Math.min(x1, x1 - dir * 6), yy, 6, 1);
    for (let k = 0; k < 4; k++) { const cx = Math.round(x - dir * (6 + k * 6)), cy = yy + ((k + (tick >> 1)) % 3) - 1; g.fillStyle(k % 2 ? 0xffffff : 0x8fdcff, 0.9 - k * 0.15).fillRect(cx, cy - 1, 1, 3).fillRect(cx - 1, cy, 3, 1); }
    return true;
  }
  if (pr.tag === "zorro") {
    for (let k = 1; k <= 3; k++) g.fillStyle(0xff9a4a, 0.3 - k * 0.08).fillRect(Math.round(x - dir * (8 + k * 4)), Math.round(y + 2), 4, 3);
    zorro(g, x, y + 6, dir, tick, 0.9, true);
    llamas(g, x, y + 4, tick, 6);
    return true;
  }
  return false;
}

/* El zorro a sus pies, la Carta roja y La Estrella */
export function dibujarMundoEledar(g: G, p: Partida): void {
  for (const l of p.luchadores) {
    if (l.pj !== "eledar" || l.estado === "ko" || l.estado === "fuera") continue;
    const R = l.recursos;
    if (R.zorro && !(l.estado === "ataque" && l.golpe === "esp_k_fuego" && l.golpeT >= 10)) {
      zorro(g, l.x / U - l.dir * 16, l.y / U, l.dir, p.tick, 0.8 + 0.15 * Math.sin(p.tick / 9), l.estado === "caminar" || l.estado === "correr");
    }
    if (R.roja) carta_roja(g, l, p.tick);
    if (R.fogT > 0) fogata(g, R.fogX / U, R.fogY / U, R.fogT, p.tick);
    if (l.estado === "ataque" && l.golpe === "definitiva") la_estrella(g, p, l);
  }
}
function carta_roja(g: G, l: Luchador, tick: number): void {
  const R = l.recursos, cfg = ELEDAR_CFG.roja, c = R.rojaC;
  const tx = R.rojaX / U, ty = R.rojaY / U, ox = tx - R.rojaDir * (cfg.distancia - 17), oy = ty - 35;   // sale de la mano (arte: «Carta roja»)
  const vuela = R.rojaT - cfg.mecha;
  if (vuela > 0) {
    const k = 1 - vuela / cfg.vuelo, x = ox + (tx - ox) * k, y = oy + (ty - 4 - oy) * k - Math.sin(k * Math.PI) * 26;
    g.fillStyle(0xff4a5a, 0.35).fillCircle(x, y, 5);
    carta(g, x, y, c, tick / 2);
    return;
  }
  // en el suelo: tumbada, latiendo en rojo cada vez más deprisa
  const queda = R.rojaT, late = queda < 8 ? 1 : (tick >> (queda < 14 ? 1 : 2)) & 1;
  g.fillStyle(0xff4a5a, late ? 0.45 : 0.2).fillCircle(tx, ty - 2, late ? 7 : 5);
  if (queda < 6) g.lineStyle(1, 0xff9aa4, 0.8).strokeCircle(tx, ty - 6, cfg.radio * (1 - queda / 6));
  g.fillStyle(OSCURO, 1).fillRect(Math.round(tx) - 5, Math.round(ty) - 3, 10, 4);
  g.fillStyle(MARCO, 1).fillRect(Math.round(tx) - 4, Math.round(ty) - 2, 8, 2);
  g.fillStyle(0xd8343f, 1).fillRect(Math.round(tx) - 3, Math.round(ty) - 2, 6, 1);
  g.fillStyle(colorDe(c), 1).fillRect(Math.round(tx), Math.round(ty) - 2, 1, 1);
}
/* La hoguera de Crear fogata: solo fuego, sin leña (pedido del usuario): tres lenguas que salen del suelo, ondulan y se
   afinan en punta; crecen al prender y menguan al apagarse */
function fogata(g: G, x: number, y: number, queda: number, tick: number): void {
  const k = Math.min(1, (120 - queda) / 6, queda / 14);
  x = Math.round(x); y = Math.round(y);
  const lengua = (cx: number, h: number, w: number, fase: number) => {
    h = Math.round(h * k);
    for (let i = 0; i < h; i++) {
      const f = i / h, ancho = Math.max(1, Math.round(w * Math.pow(1 - f, 0.8)));
      const dx = Math.round(Math.sin(tick / 4 + fase + i * 0.6) * f * 1.6), yy = y - 1 - i, x0 = cx + dx - (ancho >> 1);
      g.fillStyle(f > 0.7 ? 0xc8402a : 0xff8a3d, 1).fillRect(x0, yy, ancho, 1);
      if (ancho >= 3 && f < 0.6) g.fillStyle(f < 0.3 ? 0xfff1b8 : 0xffd27a, 1).fillRect(x0 + 1, yy, ancho - 2, 1);
    }
  };
  const vive = (n: number) => ((tick >> 2) + n) % 3;
  lengua(x - 3, 8 + vive(1), 4, 1.7);
  lengua(x + 3, 9 - vive(2), 4, 3.1);
  lengua(x, 13 + vive(0), 6, 0);
  llamasFogata(g, x, y - 3 - Math.round(13 * k), tick, k);
}
function llamasFogata(g: G, x: number, y: number, tick: number, k: number): void {
  for (let i = 0; i < 3; i++) {
    const t = (tick + i * 7) % 22, dx = ((i * 5) % 7) - 3 + Math.round(Math.sin(t / 3 + i));
    g.fillStyle(t < 9 ? 0xffd27a : 0xc8402a, k * (1 - t / 22)).fillRect(x + dx, Math.round(y - t * 0.7), 1, 1);
  }
}
function la_estrella(g: G, p: Partida, l: Luchador): void {
  const t = l.golpeT;
  if (t < 20) return;
  // el cielo estrellado sobre la escena
  for (let i = 0; i < 16; i++) {
    const x = l.x / U + (((i * 73) % 300) - 150), y = l.y / U - 90 - ((i * 37) % 60);
    if (((p.tick >> 2) + i) % 4) estrella(g, x, y, i % 3 ? 0 : 1, 0xc9d2ff, 0.8);
  }
  // una estrella cae sobre cada rival; al llegar, un destello
  for (const d of p.luchadores) {
    if (d === l || d.estado === "ko" || d.estado === "fuera" || (!p.cfg.fuegoAmigo && d.equipo === l.equipo)) continue;
    const dx = d.x / U, dy = d.y / U - 30;
    if (t < 40) {
      const k = (t - 20) / 20, x = dx + (1 - k) * 40, y = dy - (1 - k) * 160;
      for (let s = 1; s <= 5; s++) g.fillStyle(0xfff1b8, 0.5 - s * 0.08).fillRect(Math.round(x + s * 4), Math.round(y - s * 16), 2, 6);
      estrella(g, x, y, 4, ORO);
    } else if (t < 48) {
      const k = (t - 40) / 8;
      g.fillStyle(0xfff1b8, 0.6 * (1 - k)).fillCircle(dx, dy, 8 + k * 18);
      estrella(g, dx, dy, Math.round(6 * (1 - k)) + 1, 0xffffff, 1 - k);
    }
  }
}

/* La mano en el marcador, en la ficha del jugador (rx: dónde empiezan los recursos del kit) */
export function dibujarHudEledar(m: G, l: Luchador, rx: number): void {
  const R = l.recursos;
  if (R.m0 === undefined) return;
  for (let k = 0; k < ELEDAR_CFG.mano; k++) {
    const c = R[`m${k}`] ?? 0, x = rx + k * 7;
    if (!c) { m.fillStyle(0x3a3644, 1).fillRect(x, 25, 5, 8); continue; }
    m.fillStyle(MARCO, 1).fillRect(x, 25, 5, 8);
    m.fillStyle(CARTA, 1).fillRect(x + 1, 26, 3, 6);
    m.fillStyle(colorDe(c), 1).fillRect(x + 2, 28, 1, 2);
    if (esFigura(c)) m.fillStyle(ORO, 1).fillRect(x, 24, 5, 1);
  }
  if (R.zorro) m.fillStyle(0xff9a4a, 1).fillRect(rx + 37, 27, 4, 3).fillRect(rx + 40, 25, 1, 2);
  for (let k = 0; k < (R.suerte ?? 0); k++) m.fillStyle(0x8fe07a, 1).fillRect(rx + k * 4, 35, 2, 2);
}
