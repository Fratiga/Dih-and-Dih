/* Brawl: la partida. Es el único sitio donde viven las reglas del combate (docs/juego-de-pelea.md).
   Determinista: mismas entradas, mismo resultado. Sin relojes ni azar del sistema.
   Cada llamada a paso() avanza un tick con la entrada de cada jugador.

   Orden de un tick: entradas, estados y movimiento de cada luchador, proyectiles, choques,
   golpes (todos se detectan y luego se aplican a la vez), eliminaciones, reloj y final. */
import { B, BOTONES } from "./tipos.ts";
import { LARGO_HISTORIA, detectar, numpad, secuenciasPropias } from "./movimientos.ts";
import type { CajaGolpe, CondicionVentana, ConfigPartida, Construccion, DefPersonaje, DefProyectil, Entrada, Evento, Golpe, IdEstado, IdGolpe, Luchador, Marca, Proyectil, Salida, TipoEvento } from "./tipos.ts";
import { KITS } from "./kits.ts";
import { AGARRE_COMUN, CRUCE_ATURDIDO, CRUCE_RECUPERA } from "./agarres.ts";
import { completarAereos } from "./aereos.ts";
import type { Kit } from "./kits.ts";
import { CFG, U } from "./cfg.ts";
import { acercar, cos1024, direccion, sin1024 } from "./mates.ts";
import { apoyo, mover, paredCercana, plataformasU } from "./fisica.ts";
import type { PlatU } from "./fisica.ts";

/* Atributos del personaje ya en unidades */
interface PjU {
  def: DefPersonaje;
  w: number; h: number;
  caminar: number; correr: number; accSuelo: number; friccion: number;
  accAire: number; velAire: number; friccionAire: number;
  gravedad: number; caidaMax: number; caidaRapida: number;
  salto: number; saltoCorto: number; saltoAire: number;
  paredVx: number; paredVy: number;
  esquivaAire: number; rodar: number;
}
const aU = (v: number) => Math.round(v * U);
function pjEnUnidades(d: DefPersonaje): PjU {
  const golpes = { ...AGARRE_COMUN, ...d.golpes };
  completarAereos(golpes);
  return {
    def: { ...d, golpes }, w: aU(d.ancho), h: aU(d.alto),
    caminar: aU(d.caminar), correr: aU(d.correr), accSuelo: aU(d.accSuelo), friccion: aU(d.friccion),
    accAire: aU(d.accAire), velAire: aU(d.velAire), friccionAire: aU(d.friccionAire),
    gravedad: aU(d.gravedad), caidaMax: aU(d.caidaMax), caidaRapida: aU(d.caidaRapida),
    salto: aU(d.salto), saltoCorto: aU(d.saltoCorto), saltoAire: aU(d.saltoAire),
    paredVx: aU(d.paredVx), paredVy: aU(d.paredVy), esquivaAire: aU(d.esquivaAire), rodar: aU(d.rodar),
  };
}

const EN_SUELO: ReadonlySet<IdEstado> = new Set<IdEstado>([
  "quieto", "caminar", "correr", "girar", "agachado", "presalto", "aterrizaje", "rodar", "esquiva",
  "guardia", "guardiaRota", "agarrando", "agarrado", "paralizado", "rebote", "tumbado", "levantar", "tech",
]);
const FUERA_DE_JUEGO: ReadonlySet<IdEstado> = new Set<IdEstado>(["ko", "fuera", "reaparicion"]);
const NUNCA = -1e9;
/* Botones que piden una acción, en el orden que gana si dos llegan en el mismo tick */
const ORDEN_ACCIONES = [B.ESP, B.AGA, B.FUE, B.MED, B.LIG, B.SAL, B.BLO, B.BUR];
/* Ticks que dura cada esquiva (sin la recuperación extra por encadenarlas) */
const duracionEsquiva = (e: IdEstado): number => (e === "rodar" ? CFG.RODAR_TOTAL : e === "esquivaAire" ? CFG.ESQUIVA_AIRE_TOTAL : CFG.ESQUIVA_TOTAL);
/* Lo que deja hacer una ventana de cancelación: una salida (y el golpe concreto, si lo es) */
type Permite = (s: Salida, id?: IdGolpe) => boolean;
const TODO: Permite = () => true;
/* Categoría de un golpe para las ventanas de cancelación */
export function categoriaGolpe(id: IdGolpe): Salida {
  if (id === "definitiva") return "definitiva";
  if (id.startsWith("esp_")) return "especial";
  if (id.startsWith("agarre") || id.startsWith("lanzar")) return "agarre";
  if (id.startsWith("aire_")) return id.endsWith("_l") ? "ligero" : id.endsWith("_f") ? "fuerte" : "medio";
  if (id.startsWith("ligero")) return "ligero";
  if (id.startsWith("medio") || id === "carrera") return "medio";
  return "fuerte";
}

/* Una caja de golpe activa este tick, ya en el mundo */
interface Activa { a: Luchador; c: CajaGolpe; x1: number; y1: number; x2: number; y2: number; dano: number; mult: number; aereo: boolean; agarre: boolean }
interface Impacto { a: Luchador | null; p: Proyectil | null; d: Luchador; dano: number; c: { angulo: number; base: number; escala: number; pausaExtra?: number }; dir: 1 | -1; mult: number; clave: number; autor?: number }

export class Partida {
  readonly cfg: ConfigPartida;
  readonly plats: PlatU[];
  readonly pjs: PjU[];
  tick = 0;
  luchadores: Luchador[];
  proyectiles: Proyectil[] = [];
  construcciones: Construccion[] = [];
  congelado = 0;
  private versiones: Partial<Record<IdGolpe, IdGolpe>> = {};  // versiones que piden las ventanas abiertas («como»)
  private cancelando = false;                // dentro de una ventana de cancelación: el golpe que empiece sigue la cadena
  muerteSubita = false;
  porVidas: boolean;
  fin: { ganadores: number[] } | null = null;
  eventos: Evento[] = [];
  azar: { semilla: number };
  private sigProyectil = 1;
  private sigConstruccion = 1;

  constructor(cfg: ConfigPartida) {
    this.cfg = cfg;
    this.plats = plataformasU(cfg.escenario);
    this.pjs = cfg.jugadores.map((j) => pjEnUnidades(j.pj));
    this.porVidas = cfg.vidas > 0;
    this.azar = { semilla: cfg.semilla | 0 };
    this.luchadores = cfg.jugadores.map((j, i) => {
      const ap = cfg.escenario.apariciones[i % cfg.escenario.apariciones.length];
      const l: Luchador = {
        idx: i, equipo: j.equipo, pj: j.pj.id,
        x: aU(ap.x), y: aU(ap.y), vx: 0, vy: 0, ix: 0, iy: 0,
        dir: ap.x < cfg.escenario.ancho / 2 ? 1 : -1,
        estado: "quieto", t: 0, suelo: -1,
        saltosUsados: 0, paredUsada: false, esquivaAireUsada: false, recuperacionUsada: false, borde: null, bordeEspera: 0, caidaRapida: false, atravesar: 0, pared: 0,
        golpe: null, golpeN: 0, golpeT: 0, carga: 0, acerto: false, bloqueado: false, agarrado: -1, aguante: (j.pj.aguante ?? 100) * 100, ex: false, golpeados: [],
        porcentaje: 0, pausa: 0, aturdido: 0, volteo: false, lanzar: null,
        invul: 0, invulIni: 0, invulFin: 0, ultimoGolpeador: -1, tickGolpe: NUNCA,
        vidas: this.porVidas ? cfg.vidas : 0, medidor: 0, kos: 0, muertes: 0, espera: 0,
        ent: 0, prev: 0, pulso: BOTONES.map(() => NUNCA), reloj: 0, cadena: [], ultimaBlo: NUNCA,
        ultimoLado: 0, ultimoLadoTick: NUNCA, esquivasSeguidas: 0, ultimaEsquiva: NUNCA, esquivaLista: 0, esquivaExtra: 0,
        direcciones: [], miradas: [], movimiento: null, movimientoReloj: NUNCA, falloPendiente: 0, botonEspecial: 0,
        saltoMantenido: false, toqueDoble: false,
        recursos: { ...(j.pj.recursos ?? {}) }, recargas: [], marcas: [], ancla: null,
      };
      l.suelo = apoyo(l.x, l.y, this.pjs[i].w, this.plats, false);
      if (l.suelo < 0) l.estado = "aire";
      return l;
    });
  }

  /* ---------- Avance ---------- */

  paso(entradas: Entrada[]): void {
    this.eventos = [];
    if (this.fin) return;
    this.tick++;
    for (const l of this.luchadores) this.leerEntrada(l, entradas[l.idx] ?? 0);
    if (this.congelado > 0) { this.congelado--; return; }
    for (const l of this.luchadores) this.actualizar(l);
    this.moverProyectiles();
    this.combate();
    this.mundoDeKits();
    const muertos = this.eliminaciones();
    this.comprobarFinal(muertos);
  }

  private evento(tipo: TipoEvento, x: number, y: number, idx: number, fuerza?: number, otro?: number): void {
    this.eventos.push({ tipo, x, y, idx, fuerza, otro });
  }
  emitir(tipo: TipoEvento, x: number, y: number, idx: number, fuerza?: number, otro?: number): void { this.evento(tipo, x, y, idx, fuerza, otro); }

  kit(l: Luchador): Kit | null { const k = this.pj(l).def.kit; return k ? KITS[k] ?? null : null; }

  /* ---------- Herramientas para los kits: marcas, recursos y construcciones ---------- */

  marca(l: Luchador, tipo: Marca["tipo"], de?: number): Marca | null {
    return l.marcas.find((m) => m.tipo === tipo && (de === undefined || m.de === de)) ?? null;
  }
  ponerMarca(l: Luchador, tipo: Marca["tipo"], de: number, t: number): void {
    const m = this.marca(l, tipo, de);
    if (m) m.t = Math.max(m.t, t); else l.marcas.push({ tipo, de, t });
  }
  private quitarMarca(l: Luchador, m: Marca): void {
    l.marcas = l.marcas.filter((x) => x !== m);
    if (m.tipo === "enganchado") this.devolver(m.de, "arpones");
  }
  enganchadosDe(l: Luchador): Luchador[] {
    return this.luchadores.filter((d) => this.marca(d, "enganchado", l.idx));
  }
  /* Devuelve una unidad de un recurso a su dueño, sin pasar del máximo de su personaje */
  devolver(idx: number, rec: string): void {
    const l = this.luchadores[idx];
    if (!l) return;
    const max = this.pj(l).def.recursos?.[rec] ?? 0;
    l.recursos[rec] = Math.min(max, (l.recursos[rec] ?? 0) + 1);
  }
  rivalDelante(l: Luchador, alcance: number): Luchador | null {
    let mejor: Luchador | null = null, dist = Infinity;
    for (const d of this.luchadores) {
      if (!this.rival(l, d) || FUERA_DE_JUEGO.has(d.estado)) continue;
      const dx = (d.x - l.x) * l.dir;
      if (dx < 0 || dx > alcance || Math.abs(d.y - l.y) > alcance / 2) continue;
      if (dx < dist) { dist = dx; mejor = d; }
    }
    return mejor;
  }
  /* margen: cuenta también un poco por encima del borde de arriba (para engancharse a una cornisa) */
  puntoSolido(x: number, y: number, margen = 0): boolean {
    return this.plats.some((p) => p.solida && x >= p.x1 && x <= p.x2 && y >= p.y1 - margen && y <= p.y2);
  }
  /* Dónde se clava un arpón con cuerda: cualquier sólido o el canto de una plataforma atravesable */
  puntoAncla(x: number, y: number, margen = 0): boolean {
    return this.plats.some((p) => x >= p.x1 && x <= p.x2 && y >= p.y1 - margen && (p.solida ? y <= p.y2 : y <= p.y1 + 3 * U));
  }
  /* Tira de los enganchados hacia l y suelta las cadenas (los arpones vuelven) */
  tirarCadenas(l: Luchador, fuerza: number): void {
    for (const d of this.enganchadosDe(l)) {
      const m = this.marca(d, "enganchado", l.idx)!;
      this.quitarMarca(d, m);
      if (this.invulnerable(d)) continue;
      this.desligar(d);
      this.cambiar(d, "aturdido");
      d.aturdido = 22; d.volteo = false; d.lanzar = null;
      d.vx = 0; d.vy = 0;
      d.ix = Math.sign(l.x - d.x) * Math.round(7 * U * fuerza);
      d.iy = d.suelo < 0 ? Math.round(5 * U * fuerza) : -2 * U;
      if (d.iy < 0) d.suelo = -1;
      this.evento("tirar", d.x, d.y - (this.pj(d).h >> 1), l.idx, 0, d.idx);
    }
  }
  colocarTrampa(l: Luchador, x: number, armada: number): void {
    const y = l.y;
    this.construcciones.push({ id: this.sigConstruccion++, tipo: "trampa", dueno: l.idx, equipo: l.equipo, x, y, w: 20 * U, h: 6 * U, vy: 0, cae: false, armada, vida: 1800 });
  }
  /* Trampa lanzada desde el aire: cae y se arma donde aterriza */
  lanzarTrampa(l: Luchador, x: number, y: number, armada: number): void {
    this.construcciones.push({ id: this.sigConstruccion++, tipo: "trampa", dueno: l.idx, equipo: l.equipo, x, y, w: 20 * U, h: 6 * U, vy: 5 * U, cae: true, armada, vida: 1800 });
  }
  private dejarArpon(p: Proyectil): void {
    this.construcciones.push({ id: this.sigConstruccion++, tipo: "arpon", dueno: p.origen, equipo: p.equipo, x: p.x, y: p.y, w: 14 * U, h: 10 * U, vy: 0, cae: !this.puntoSolido(p.x + Math.sign(p.vx) * 4 * U, p.y), armada: 0, vida: 480 });
  }

  /* Marcas, recargas, construcciones y cadenas: una vez por tick, después de los golpes */
  private mundoDeKits(): void {
    for (const l of this.luchadores) {
      if (!FUERA_DE_JUEGO.has(l.estado)) this.kit(l)?.cadaTick?.(this, l);
      for (const r of l.recargas) if (--r.t <= 0) this.devolver(l.idx, r.rec);
      l.recargas = l.recargas.filter((r) => r.t > 0);
      for (const m of [...l.marcas]) if (--m.t <= 0) this.quitarMarca(l, m);
    }
    // cadenas: el enganchado no puede alejarse más del largo de la cadena
    for (const d of this.luchadores) {
      for (const m of [...d.marcas]) {
        if (m.tipo !== "enganchado") continue;
        const o = this.luchadores[m.de];
        if (!o || FUERA_DE_JUEGO.has(o.estado) || FUERA_DE_JUEGO.has(d.estado) || (o.estado === "aturdido" && o.volteo)) { this.quitarMarca(d, m); continue; }
        const dx = d.x - o.x, dy = (d.y - this.pj(d).h / 2) - (o.y - this.pj(o).h / 2);
        const dist = Math.sqrt(dx * dx + dy * dy), largo = 150 * U;
        if (dist > largo) {
          const k = largo / dist;
          d.x = Math.round(o.x + dx * k);
          if (d.suelo < 0) d.y = Math.round(o.y - this.pj(o).h / 2 + dy * k + this.pj(d).h / 2);
          if (Math.sign(d.vx + d.ix) === Math.sign(dx)) { d.vx = 0; d.ix = 0; }
          if (d.suelo < 0 && Math.sign(d.vy + d.iy) === Math.sign(dy)) { d.vy = 0; d.iy = 0; }
        }
      }
    }
    // construcciones
    const lim = this.cfg.escenario.limites;
    this.construcciones = this.construcciones.filter((c) => {
      if (--c.vida <= 0) { this.devolver(c.dueno, c.tipo === "trampa" ? "trampas" : "arpones"); return false; }
      // arpones sueltos y trampas lanzadas caen hasta posarse en una plataforma
      if (c.cae) {
        const prev = c.y;
        c.vy = Math.min(c.vy + 40, 700); c.y += c.vy;
        for (const p of this.plats) if (prev <= p.y1 && c.y >= p.y1 && c.x >= p.x1 && c.x <= p.x2) { c.y = p.y1; c.cae = false; c.vy = 0; }
        if (c.y > lim.aba * U) { this.devolver(c.dueno, c.tipo === "trampa" ? "trampas" : "arpones"); return false; }
        if (c.cae && c.tipo === "trampa") return true;               // en el aire todavía no muerde
      }
      if (c.tipo === "arpon") {
        const o = this.luchadores[c.dueno];
        if (o && !FUERA_DE_JUEGO.has(o.estado)) {
          const [x1, y1, x2, y2] = this.cuerpo(o);
          if (c.x + (c.w >> 1) > x1 && c.x - (c.w >> 1) < x2 && c.y > y1 && c.y - c.h < y2) {
            this.devolver(c.dueno, "arpones");
            this.evento("recoger", c.x, c.y, c.dueno);
            return false;
          }
        }
        return true;
      }
      // trampa: se arma, la pisan o la rompen
      if (c.armada > 0) { c.armada--; return true; }
      for (const d of this.luchadores) {
        if (FUERA_DE_JUEGO.has(d.estado) || d.suelo < 0 || this.invulnerable(d)) continue;
        if (!this.cfg.fuegoAmigo && d.equipo === c.equipo) continue;
        if (d.idx === c.dueno) continue;
        if (Math.abs(d.x - c.x) > (c.w + this.pj(d).w) >> 1 || Math.abs(d.y - c.y) > 2 * U) continue;
        this.recibir(d, [{ a: null, p: null, d, dano: 5, c: { angulo: 90, base: 0, escala: 0 }, dir: 1, mult: 1, clave: 0, autor: c.dueno }]);
        this.ponerMarca(d, "atrapado", c.dueno, 50);
        this.luchadores[c.dueno].recargas.push({ rec: "trampas", t: 300 });
        this.evento("trampa", d.x, c.y, c.dueno, 0, d.idx);   // el chasquido, en sus pies (la trampa la atrapa por el tobillo)
        return false;
      }
      return true;
    });
  }

  /* ---------- Entradas ---------- */

  private leerEntrada(l: Luchador, e: Entrada): void {
    // el reloj propio solo avanza cuando el luchador puede actuar: en la pausa de impacto y en la congelación de una
    // definitiva lo que se pulsa queda guardado sin caducar
    if (l.pausa <= 0 && this.congelado <= 0) l.reloj++;
    l.prev = l.ent;
    l.ent = e;
    BOTONES.forEach((b, k) => { if ((e & b) && !(l.prev & b)) l.pulso[k] = l.reloj; });
    if ((e & B.BLO) && !(l.prev & B.BLO)) l.ultimaBlo = this.tick;
    this.leerMovimiento(l, e);
    l.toqueDoble = false;
    for (const [b, lado] of [[B.IZQ, -1], [B.DER, 1]] as const) {
      if ((e & b) && !(l.prev & b)) {
        l.toqueDoble = l.ultimoLado === lado && this.tick - l.ultimoLadoTick <= CFG.DOBLE_TOQUE;
        l.ultimoLado = lado; l.ultimoLadoTick = this.tick;
      }
    }
  }
  /* Movimientos de palanca (sim/movimientos.ts): guarda la dirección de este tick (relativa a hacia dónde mira) y, si se
     acaba de pulsar un golpe tras un movimiento, lo convierte en un especial: pone la pulsación de Especial (la misma que
     usaba el botón) y apunta qué movimiento fue. Con Fuerte sale potenciado si hay medidor (Fuerte + Especial); con Medio
     y Fuerte a la vez, la definitiva si hay medidor para ella. Lo demás se consume para que no salga además el golpe. */
  private leerMovimiento(l: Luchador, e: Entrada): void {
    if (l.pausa > 0 || this.congelado > 0) return;   // la historia avanza con el reloj propio
    l.direcciones.push(numpad(e, 1)); l.miradas.push(l.dir);   // en absoluto: el detector las lee según la mirada del inicio
    if (l.direcciones.length > LARGO_HISTORIA + 1) { l.direcciones.shift(); l.miradas.shift(); }
    const nuevo = (b: number) => (e & b) !== 0 && (l.prev & b) === 0;
    const lig = nuevo(B.LIG), med = nuevo(B.MED), fue = nuevo(B.FUE);
    if (!(lig || med || fue) || (e & B.ESP)) return;
    const m = detectar(l.direcciones, secuenciasPropias(this.pj(l).def), l.miradas);
    if (!m) return;
    // un movimiento que el personaje solo tiene para la definitiva (golpe «definitiva»): con un golpe suelto no hace nada
    // y el botón sale como su golpe de siempre (Cassius, 27-dic-2026: el ↓↘→ del tropezón quedó libre)
    if (m.mov === "definitiva" && !(fue && med)) return;
    l.pulso[BOTONES.indexOf(B.ESP)] = l.reloj;
    l.movimiento = m.mov; l.movimientoReloj = l.reloj;
    l.botonEspecial = med ? B.MED : fue ? B.FUE : B.LIG;
    // mira hacia donde miraba al empezar el movimiento (↓↙← no da media vuelta al pasar por ←)
    l.dir = m.dir;
    if (fue && med && l.medidor >= CFG.SEGMENTO * 3) return;
    if (fue && l.medidor >= CFG.SEGMENTO) { this.consumir(l, B.LIG, B.MED); return; }
    this.consumir(l, B.LIG, B.MED, B.FUE);
  }
  private pulsado(l: Luchador, b: number, ventana: number = CFG.BUFER): boolean {
    return l.reloj - this.pulsoDe(l, b) <= ventana;
  }
  private pulsoDe = (l: Luchador, b: number) => l.pulso[BOTONES.indexOf(b as (typeof BOTONES)[number])];
  /* Botones guardados en el búfer que piden una acción, del último pulsado al primero. Si dos llegaron a la vez gana el
     orden de siempre: Especial, Agarre, Fuerte, Medio, Ligero, Salto, Bloqueo. Los comandos de varios botones a la vez
     (definitiva, especial potenciado) se miran antes, aparte. */
  private guardados(l: Luchador): number[] {
    return ORDEN_ACCIONES.filter((b) => this.pulsado(l, b))
      .sort((a, b) => this.pulsoDe(l, b) - this.pulsoDe(l, a) || ORDEN_ACCIONES.indexOf(a) - ORDEN_ACCIONES.indexOf(b));
  }
  private consumir(l: Luchador, ...bs: number[]): void {
    for (const b of bs) l.pulso[BOTONES.indexOf(b as (typeof BOTONES)[number])] = NUNCA;
  }
  private juntos(l: Luchador, ...bs: number[]): boolean {
    const ts = bs.map((b) => l.pulso[BOTONES.indexOf(b as (typeof BOTONES)[number])]);
    return ts.every((t) => l.reloj - t <= CFG.BUFER) && Math.max(...ts) - Math.min(...ts) <= CFG.SIMULTANEO;
  }
  private dirH = (l: Luchador) => ((l.ent & B.DER) ? 1 : 0) - ((l.ent & B.IZQ) ? 1 : 0);
  private dirV = (l: Luchador) => ((l.ent & B.ARR) ? 1 : 0) - ((l.ent & B.ABA) ? 1 : 0);
  private recienPulsado = (l: Luchador, b: number) => (l.ent & b) !== 0 && (l.prev & b) === 0;

  /* ---------- Estado ---------- */

  pj(l: Luchador): PjU { return this.pjs[l.idx]; }
  golpeDe(l: Luchador): Golpe | null { return l.golpe ? this.pj(l).def.golpes[l.golpe] ?? null : null; }

  private cambiar(l: Luchador, e: IdEstado): void {
    l.estado = e; l.t = 0; l.invulIni = 0; l.invulFin = 0;
    if (e !== "ataque") l.golpe = null;
    if (e !== "borde" && e !== "subirBorde") l.borde = null;
  }

  invulnerable(l: Luchador): boolean {
    if (FUERA_DE_JUEGO.has(l.estado) || l.invul > 0) return true;
    if (l.invulFin <= 0) return false;
    const t = l.estado === "ataque" ? l.golpeT : l.t;
    return t >= l.invulIni && t <= l.invulFin;
  }

  private enSuelo = (l: Luchador) => l.suelo >= 0;

  private aterrizarReset(l: Luchador): void {
    l.saltosUsados = 0; l.paredUsada = false; l.esquivaAireUsada = false; l.caidaRapida = false; l.recuperacionUsada = false;
  }

  /* Esquiva (rodar, en el sitio o en el aire). Invulnerable de ini a fin; después, vulnerable hasta el final, y no puede
     volver a esquivar hasta ESQUIVA_ESPERA ticks después de terminar. Encadenarlas (dentro de FATIGA_VENTANA) recorta la
     invulnerabilidad y alarga la recuperación. libre: la de levantarse del suelo, que no cuenta ni espera (siempre tiene
     que poder levantarse). */
  private esquivar(l: Luchador, estado: IdEstado, ini: number, fin: number, libre = false): void {
    if (!libre) {
      l.esquivasSeguidas = this.tick - l.ultimaEsquiva <= CFG.FATIGA_VENTANA ? l.esquivasSeguidas + 1 : 0;
      l.ultimaEsquiva = this.tick;
    }
    this.cambiar(l, estado);
    const seguidas = libre ? 0 : l.esquivasSeguidas;
    l.invulIni = ini;
    l.invulFin = Math.max(ini + CFG.FATIGA_MIN - 1, fin - CFG.FATIGA_PASO * seguidas);
    l.esquivaExtra = Math.min(CFG.FATIGA_RECUPERACION_MAX, CFG.FATIGA_RECUPERACION * seguidas);
    if (!libre) l.esquivaLista = this.tick + duracionEsquiva(estado) + l.esquivaExtra + CFG.ESQUIVA_ESPERA;
    this.evento("esquiva", l.x, l.y, l.idx);
  }
  /* ¿Puede esquivar ya? Pasada la espera de la anterior, y no en mitad de un golpe que está fallando (no se cancela un
     golpe fallado en esquiva) */
  puedeEsquivar(l: Luchador): boolean {
    if (l.estado === "ataque") { const g = this.golpeDe(l); if (g && this.golpeFallado(l, g)) return false; }
    return this.tick >= l.esquivaLista;
  }
  /* Un golpe con cajas que no ha tocado a nadie ni ha sido bloqueado (los agarres tienen su propia recuperación) */
  private golpeFallado(l: Luchador, g: Golpe): boolean { return g.cajas.length > 0 && !g.agarre && !l.acerto && !l.bloqueado; }

  private iniciarGolpe(l: Luchador, id: IdGolpe, ex = false): void {
    const g = this.pj(l).def.golpes[id]!;
    this.cambiar(l, "ataque");
    l.golpe = id; l.golpeN++; l.golpeT = 0; l.carga = 0; l.acerto = false; l.bloqueado = false; l.ex = ex; l.golpeados = [];
    l.cadena = this.cancelando ? [...l.cadena, id] : [id];
    if (id.startsWith("esp_") || id === "definitiva") l.movimiento = null;
    if (id === "esp_arriba") l.recuperacionUsada = true;
    l.invul = 0;
    if (g.invulnerable) { l.invulIni = g.invulnerable[0]; l.invulFin = g.invulnerable[1]; }
  }

  /* ---------- Acciones ---------- */

  private especialPorDireccion(l: Luchador): IdGolpe {
    const h = this.dirH(l), v = this.dirV(l);
    let id: IdGolpe = "esp_neutral";
    // con un movimiento de palanca reciente manda el movimiento; si no (la CPU, que pulsa Especial), la dirección
    if (l.movimiento && l.reloj - l.movimientoReloj <= CFG.BUFER && this.pj(l).def.movimientos) id = l.movimiento as IdGolpe;
    else if (l.movimiento && l.reloj - l.movimientoReloj <= CFG.BUFER) {
      id = l.movimiento === "arriba" ? "esp_arriba" : l.movimiento === "abajo" ? "esp_abajo" : l.movimiento === "lado" ? "esp_lado" : "esp_neutral";
    }
    else if (v > 0) id = "esp_arriba";
    else if (v < 0) id = "esp_abajo";
    else if (h !== 0) { l.dir = h as 1 | -1; id = "esp_lado"; }
    // en el aire, la versión aérea del especial si el personaje la tiene
    const aire = `${id}_aire` as IdGolpe;
    if (!this.enSuelo(l) && this.pj(l).def.golpes[aire]) id = aire;
    return id;
  }

  /* Comandos de varios botones a la vez (definitiva y especial potenciado): van antes que cualquier botón suelto.
     Devuelve true si empezó algo. permite: lo que deja hacer una ventana de cancelación (si no, todo). */
  private combosDeMedidor(l: Luchador, permite: Permite = TODO): boolean {
    if (l.medidor >= CFG.SEGMENTO * 3 && this.juntos(l, B.FUE, B.ESP, B.MED) && permite("definitiva", "definitiva") && !(this.kit(l)?.puedeDefinitiva?.(this, l) ?? true)) {
      // la pidió pero el kit no la deja (Cassius sin virotes): no sale nada, ni se gasta el medidor en otra cosa
      this.consumir(l, B.FUE, B.ESP, B.MED, B.LIG);
      this.evento("clic", l.x, l.y - this.pj(l).h / 2, l.idx);
      return true;
    }
    if (l.medidor >= CFG.SEGMENTO * 3 && this.juntos(l, B.FUE, B.ESP, B.MED) && permite("definitiva", "definitiva")) {
      this.consumir(l, B.FUE, B.ESP, B.MED);
      l.medidor -= CFG.SEGMENTO * 3;
      this.iniciarGolpe(l, "definitiva");
      this.congelado = CFG.DEFINITIVA_PAUSA;
      this.evento("definitiva", l.x, l.y - this.pj(l).h / 2, l.idx);
      return true;
    }
    if (l.medidor >= CFG.SEGMENTO && this.juntos(l, B.FUE, B.ESP)) {
      // se pregunta a la ventana antes que al kit: el kit puede gastar recursos (un arpón) al elegir el especial
      const pedido = this.version(this.especialPorDireccion(l));
      if (pedido === "esp_arriba" && l.recuperacionUsada) return false;
      if (!permite("especial", pedido)) return false;
      const id = this.especialDelKit(l, pedido);
      if (id && id !== pedido && !permite("especial", id)) return false;
      this.consumir(l, B.FUE, B.ESP);
      if (!id) return false;
      l.medidor -= CFG.SEGMENTO;
      this.iniciarGolpe(l, id, true);
      return true;
    }
    return false;
  }
  /* Especial suelto (Especial sin otro botón) */
  private especialSuelto(l: Luchador, permite: Permite): boolean {
    // se pregunta a la ventana antes que al kit: el kit puede gastar recursos (un arpón) al elegir el especial
    const pedido = this.version(this.especialPorDireccion(l));
    // el especial hacia arriba (la recuperación) solo una vez por vuelo: si no, se encadena sin fin para no caer
    if (pedido === "esp_arriba" && l.recuperacionUsada) { this.consumir(l, B.ESP); return false; }
    if (!permite("especial", pedido)) return false;
    const id = this.especialDelKit(l, pedido);
    if (id && id !== pedido && !permite("especial", id)) return false;
    this.consumir(l, B.ESP);
    if (id) this.iniciarGolpe(l, id);
    return true;
  }

  /* Versión del golpe que pide la ventana de cancelación abierta (si no pide ninguna, el mismo) */
  private version(id: IdGolpe): IdGolpe {
    return this.cancelando ? this.versiones[id] ?? id : id;
  }

  private especialDelKit(l: Luchador, id: IdGolpe): IdGolpe | null {
    const k = this.kit(l);
    const real = k?.especial ? k.especial(this, l, id) : id;
    return real && this.pj(l).def.golpes[real] ? real : null;
  }

  private empezarAgarre(l: Luchador): void {
    const h = this.dirH(l);
    if (h !== 0) l.dir = h as 1 | -1;
    this.consumir(l, B.AGA);
    this.iniciarGolpe(l, "agarre");
  }

  /* Acción en el suelo con lo guardado en el búfer: primero los comandos de varios botones y después el último botón
     pulsado. permite: lo que deja hacer una ventana de cancelación; lo que no permite se queda guardado para luego. */
  private accionSuelo(l: Luchador, permite: Permite = TODO): boolean {
    const h = this.dirH(l), v = this.dirV(l);
    if (this.combosDeMedidor(l, permite)) return true;
    for (const b of this.guardados(l)) {
      if (b === B.ESP) { if (this.especialSuelto(l, permite)) return true; continue; }
      if (b === B.AGA) { if (!permite("agarre", "agarre")) continue; this.empezarAgarre(l); return true; }
      if (b === B.FUE || b === B.MED || b === B.LIG) {
        // corriendo, Ligero es la embestida; Medio y Fuerte tienen su golpe a la carrera si el personaje lo trae (si no, el de siempre)
        const golpes = this.pj(l).def.golpes;
        const especial = l.estado === "correr" && b === B.LIG ? "carrera"
          : l.estado === "correr" && b === B.MED && golpes.medio_carrera ? "medio_carrera" : l.estado === "correr" && b === B.FUE && golpes.fuerte_carrera ? "fuerte_carrera"
          : b === B.FUE && v > 0 ? "antiaereo"
          : v > 0 && b === B.LIG && golpes.ligero_arriba ? "ligero_arriba" : v > 0 && b === B.MED && golpes.medio_arriba ? "medio_arriba" : null;
        const abajo = v < 0;
        const propio = this.kit(l)?.normal?.(this, l, b, v);
        const id: IdGolpe = propio ?? especial ?? (b === B.LIG ? (abajo ? "ligero_abajo" : "ligero") : b === B.MED ? (abajo ? "medio_abajo" : "medio") : (abajo ? "fuerte_abajo" : "fuerte"));
        if (!permite(categoriaGolpe(id), id)) continue;
        this.consumir(l, b);
        if (!especial && !propio && h !== 0) l.dir = h as 1 | -1;
        this.iniciarGolpe(l, id);
        return true;
      }
      if (b === B.BUR) {
        // la burla: solo libre y en el suelo (no sale de una ventana de cancelación)
        this.consumir(l, B.BUR);
        if (permite !== TODO || !this.pj(l).def.golpes.burla) continue;
        this.iniciarGolpe(l, "burla");
        return true;
      }
      if (b === B.SAL) {
        if (!permite("salto")) continue;
        this.consumir(l, B.SAL);
        this.cambiar(l, "presalto");
        l.saltoMantenido = true;
        return true;
      }
      if (b === B.BLO) {
        // con dirección es una esquiva; si todavía no puede esquivar, se cubre (la pulsación no se pierde ni se guarda
        // para encadenar otra esquiva en cuanto acabe la espera)
        const esquiva = (h !== 0 || v < 0) && this.puedeEsquivar(l);
        const enLugar = !esquiva && permite === TODO ? this.kit(l)?.bloqueo?.(this, l) : undefined;
        if (enLugar) { this.consumir(l, B.BLO); this.iniciarGolpe(l, enLugar); return true; }
        if (!permite(esquiva ? "esquiva" : "guardia")) continue;
        this.consumir(l, B.BLO);
        if (esquiva && h !== 0) this.rodar(l, h);
        else if (esquiva) { this.esquivar(l, "esquiva", CFG.ESQUIVA_INI, CFG.ESQUIVA_FIN); l.vx = 0; }
        else this.cambiar(l, "guardia");
        return true;
      }
    }
    return false;
  }

  private rodar(l: Luchador, h: number): void {
    this.esquivar(l, "rodar", CFG.RODAR_INI, CFG.RODAR_FIN);
    l.vx = Math.round((h * this.pj(l).rodar) / CFG.RODAR_TOTAL);
  }

  private accionAire(l: Luchador, permite: Permite = TODO): boolean {
    const p = this.pj(l), h = this.dirH(l), v = this.dirV(l);
    if (this.combosDeMedidor(l, permite)) return true;
    for (const b of this.guardados(l)) {
      if (b === B.ESP) { if (this.especialSuelto(l, permite)) return true; continue; }
      if (b === B.FUE || b === B.MED || b === B.LIG) {
        // la dirección elige el aéreo y el botón su fuerza (sim/aereos.ts)
        const dir = v > 0 ? "arriba" : v < 0 ? "abajo" : h === l.dir ? "adelante" : h === -l.dir ? "atras" : "neutro";
        const id: IdGolpe = b === B.LIG ? `aire_${dir}_l` : b === B.FUE ? `aire_${dir}_f` : `aire_${dir}`;
        if (!permite(categoriaGolpe(id), id)) continue;
        this.consumir(l, b);
        this.iniciarGolpe(l, id);
        return true;
      }
      if (b === B.SAL) { if (permite("salto") && this.saltoAire(l, p, h)) return true; continue; }
      if (b === B.BLO) { if (permite("esquiva") && this.esquivaAire(l, p, h, v)) return true; continue; }
    }
    return false;
  }

  private saltoAire(l: Luchador, p: PjU, h: number): boolean {
    {
      const pc = paredCercana(l.x, l.y, p.w, p.h, this.plats);
      if (pc !== 0 && !l.paredUsada) {
        this.consumir(l, B.SAL);
        l.paredUsada = true; l.caidaRapida = false;
        l.dir = -pc as 1 | -1;
        l.vx = -pc * p.paredVx; l.vy = -p.paredVy; l.ix = 0; l.iy = 0;
        this.cambiar(l, "aire");
        this.evento("salto", l.x, l.y, l.idx, 2);
        return true;
      }
      if (l.saltosUsados < p.def.saltosAire) {
        this.consumir(l, B.SAL);
        l.saltosUsados++; l.caidaRapida = false;
        l.vy = -p.saltoAire; l.iy = Math.min(0, l.iy);
        l.vx = h * p.velAire;
        if (h !== 0) l.dir = h as 1 | -1;
        this.cambiar(l, "aire");
        this.evento("salto", l.x, l.y, l.idx, 1);
        return true;
      }
    }
    return false;
  }

  private esquivaAire(l: Luchador, p: PjU, h: number, v: number): boolean {
    if (!l.esquivaAireUsada && this.puedeEsquivar(l)) {
      this.consumir(l, B.BLO);
      l.esquivaAireUsada = true;
      this.esquivar(l, "esquivaAire", CFG.ESQUIVA_AIRE_INI, CFG.ESQUIVA_AIRE_FIN);
      const [dx, dy] = direccion(h, v);
      const vel = p.esquivaAire / CFG.ESQUIVA_AIRE_MOV;
      l.vx = Math.round((dx * vel) / 1024); l.vy = -Math.round((dy * vel) / 1024); l.ix = 0; l.iy = 0;
      l.caidaRapida = false;
      return true;
    }
    return false;
  }

  /* ---------- Un luchador en un tick ---------- */

  private actualizar(l: Luchador): void {
    if (l.estado === "fuera") return;
    if (l.estado === "ko") {
      if (--l.espera <= 0) this.reaparecer(l);
      return;
    }
    if (l.pausa > 0) {
      l.pausa--;
      if (l.pausa === 0 && l.lanzar) this.lanzar(l);
      return;
    }
    l.t++;
    if (l.invul > 0) l.invul--;
    const maxAguante = (this.pj(l).def.aguante ?? 100) * 100;
    if (l.estado !== "guardia" && l.estado !== "guardiaRota" && l.aguante < maxAguante) l.aguante = Math.min(maxAguante, l.aguante + CFG.AGUANTE_RECUPERA);
    if (l.atravesar > 0) l.atravesar--;
    if (l.bordeEspera > 0) l.bordeEspera--;
    this.logica(l);
    this.fisica(l);
  }

  private logica(l: Luchador): void {
    const p = this.pj(l), v = this.dirV(l);
    const atrapado = !!this.marca(l, "atrapado");
    const h = atrapado && (l.estado === "quieto" || l.estado === "caminar" || l.estado === "correr") ? 0 : this.dirH(l);
    if (atrapado && this.enSuelo(l)) { this.consumir(l, B.SAL); l.vx = 0; if (l.estado === "caminar" || l.estado === "correr") this.cambiar(l, "quieto"); }
    const enPasable = l.suelo >= 0 && !this.plats[l.suelo].solida;
    const bajar = () => {
      if (enPasable && this.recienPulsado(l, B.ABA)) {
        l.atravesar = 12; l.suelo = -1; this.cambiar(l, "aire"); return true;
      }
      return false;
    };
    switch (l.estado) {
      case "quieto":
        if (this.accionSuelo(l) || bajar()) return;
        l.vx = acercar(l.vx, 0, p.friccion);
        if (this.kit(l)?.enPostura?.(this, l)) { this.mirarAlRival(l); if (h !== 0) this.cambiar(l, "caminar"); return; }
        if (h !== 0) {
          l.dir = h as 1 | -1;
          this.cambiar(l, l.toqueDoble || (l.ent & B.COR) ? "correr" : "caminar");
        } else if (v < 0 && !enPasable) this.cambiar(l, "agachado");
        return;
      case "caminar":
        if (this.accionSuelo(l) || bajar()) return;
        if (h === 0) { this.cambiar(l, "quieto"); return; }
        if (this.kit(l)?.enPostura?.(this, l)) { this.mirarAlRival(l); l.vx = acercar(l.vx, Math.round(h * p.caminar * CFG.POSTURA_ANDAR), p.accSuelo); return; }
        if (v < 0 && !enPasable) { this.cambiar(l, "agachado"); return; }
        l.dir = h as 1 | -1;
        if (l.toqueDoble || (l.ent & B.COR)) { this.cambiar(l, "correr"); return; }
        l.vx = acercar(l.vx, h * p.caminar, p.accSuelo);
        return;
      case "correr":
        if (this.accionSuelo(l) || bajar()) return;
        if (h === 0) { this.cambiar(l, "quieto"); return; }
        if (h === -l.dir) { this.cambiar(l, "girar"); return; }
        l.vx = acercar(l.vx, l.dir * p.correr, p.accSuelo * 2);
        return;
      case "girar":
        l.vx = acercar(l.vx, 0, p.friccion * 2);
        if (l.t >= CFG.GIRO) { l.dir = -l.dir as 1 | -1; this.cambiar(l, h === l.dir ? "correr" : "quieto"); }
        return;
      case "agachado":
        if (this.accionSuelo(l)) return;
        l.vx = acercar(l.vx, 0, p.friccion);
        if (v >= 0) this.cambiar(l, "quieto");
        return;
      case "presalto":
        l.vx = acercar(l.vx, 0, p.friccion);
        if (!(l.ent & B.SAL) && l.t <= CFG.SALTO_CORTO_SOLTAR) l.saltoMantenido = false;
        if (l.t >= CFG.PRESALTO) {
          l.vy = -(l.saltoMantenido && (l.ent & B.SAL) ? p.salto : p.saltoCorto);
          if (h !== 0) l.vx = acercar(l.vx, h * p.velAire, p.velAire);
          l.suelo = -1;
          this.cambiar(l, "aire");
          this.evento("salto", l.x, l.y, l.idx, 0);
        }
        return;
      case "aterrizaje":
        l.vx = acercar(l.vx, 0, p.friccion);
        if (l.t >= (l.aturdido || CFG.ATERRIZAJE)) { l.aturdido = 0; this.cambiar(l, "quieto"); }
        return;
      case "rodar":
        // el desplazamiento acaba a su hora; la recuperación extra por encadenar esquivas la pasa quieta
        if (l.t >= CFG.RODAR_TOTAL) l.vx = 0;
        if (l.t >= CFG.RODAR_TOTAL + l.esquivaExtra) { l.vx = 0; this.cambiar(l, "quieto"); }
        return;
      case "esquiva":
        l.vx = 0;
        if (l.t >= CFG.ESQUIVA_TOTAL + l.esquivaExtra) this.cambiar(l, "quieto");
        return;
      case "guardia":
        l.vx = acercar(l.vx, 0, p.friccion);
        if (l.aturdido > 0) { l.aturdido--; return; }          // aturdimiento de bloqueo
        l.aguante -= CFG.AGUANTE_GASTO;
        if (l.aguante <= 0) { this.romperGuardia(l); return; }
        if (this.pulsado(l, B.AGA)) { this.empezarAgarre(l); return; }
        if (this.pulsado(l, B.SAL)) { this.consumir(l, B.SAL); this.cambiar(l, "presalto"); l.saltoMantenido = true; return; }
        // desde la guardia: rodar o esquivar en el sitio, solo si ya pasó la espera de la esquiva anterior
        if (this.puedeEsquivar(l) && h !== 0 && (this.recienPulsado(l, B.IZQ) || this.recienPulsado(l, B.DER))) { this.rodar(l, h); return; }
        if (this.puedeEsquivar(l) && v < 0 && this.recienPulsado(l, B.ABA)) { this.esquivar(l, "esquiva", CFG.ESQUIVA_INI, CFG.ESQUIVA_FIN); l.vx = 0; return; }
        if (!(l.ent & B.BLO) && l.t >= CFG.GUARDIA_MIN) this.cambiar(l, "quieto");
        return;
      case "guardiaRota":
        l.vx = acercar(l.vx, 0, p.friccion);
        if (l.t >= CFG.GUARDIA_ROTA) { l.aguante = ((p.def.aguante ?? 100) * 100) >> 1; this.cambiar(l, "quieto"); }
        return;
      case "agarrando":
        this.logicaAgarre(l);
        return;
      case "agarrado":
        l.vx = 0; l.vy = 0;
        if (l.t <= CFG.AGARRE_ESCAPE && this.pulsado(l, B.AGA, CFG.AGARRE_ESCAPE)) {
          this.consumir(l, B.AGA);
          const o = this.luchadores[l.agarrado];
          if (o) this.soltar(o, l, true);
        }
        return;
      case "paralizado":
        l.vx = acercar(l.vx, 0, p.friccion);
        if (l.t >= CFG.PARADA_PARALISIS) this.cambiar(l, this.enSuelo(l) ? "quieto" : "aire");
        return;
      case "rebote":
        l.vx = acercar(l.vx, 0, p.friccion);
        if (l.t >= CFG.REBOTE) this.cambiar(l, this.enSuelo(l) ? "quieto" : "aire");
        return;
      case "tumbado":
        l.vx = acercar(l.vx, 0, p.friccion * 2);
        if (l.t >= CFG.TUMBADO) {
          if (this.pulsado(l, B.LIG) || this.pulsado(l, B.MED) || this.pulsado(l, B.FUE)) { this.consumir(l, B.LIG, B.MED, B.FUE); this.iniciarGolpe(l, "levantarse"); l.invulIni = 1; l.invulFin = 8; return; }
          if (h !== 0) { this.esquivar(l, "rodar", 1, CFG.RODAR_FIN, true); l.vx = Math.round((h * p.rodar) / CFG.RODAR_TOTAL); return; }
          if (l.ent !== 0 || l.t >= CFG.TUMBADO_MAX) { this.cambiar(l, "levantar"); l.invulIni = 1; l.invulFin = CFG.LEVANTAR - 5; }
        }
        return;
      case "levantar":
        if (l.t >= CFG.LEVANTAR) this.cambiar(l, "quieto");
        return;
      case "tech":
        l.vx = 0;
        if (l.t >= CFG.TECH_INVUL) this.cambiar(l, "quieto");
        return;
      case "aire":
        if (this.accionAire(l)) return;
        this.controlAire(l, p.velAire, p.accAire);
        this.caidaRapida(l, v);
        return;
      case "indefenso":
        this.controlAire(l, p.velAire >> 1, p.accAire >> 1);
        if (paredCercana(l.x, l.y, p.w, p.h, this.plats) !== 0) this.cambiar(l, "aire");
        return;
      case "borde": {
        // colgada: Arriba, Salto o un golpe la suben; Abajo o alejarse la sueltan; si aguanta demasiado, se cae
        l.vx = 0; l.vy = 0;
        if (l.t < 6) return;
        const soltar = () => { l.bordeEspera = CFG.BORDE_ESPERA; this.cambiar(l, "aire"); };
        if (l.t >= CFG.BORDE_MAX || v < 0 || h === -l.dir) { soltar(); return; }
        if (this.pulsado(l, B.SAL)) {
          this.consumir(l, B.SAL);
          l.bordeEspera = CFG.BORDE_ESPERA; this.cambiar(l, "aire"); l.vy = -p.salto;
          this.evento("salto", l.x, l.y, l.idx, 0);
          return;
        }
        if (v > 0 || h === l.dir || this.pulsado(l, B.LIG) || this.pulsado(l, B.MED) || this.pulsado(l, B.FUE)) {
          this.consumir(l, B.LIG, B.MED, B.FUE);
          const b = l.borde;
          this.cambiar(l, "subirBorde"); l.borde = b;
          l.invulIni = 1; l.invulFin = CFG.BORDE_SUBIR;
        }
        return;
      }
      case "subirBorde": {
        // sube en línea del sitio donde cuelga a encima de la plataforma, ya dentro
        const b = l.borde;
        if (!b) { this.cambiar(l, "aire"); return; }
        const pl = this.plats[b.p], mitad = p.w >> 1;
        const x0 = b.lado < 0 ? pl.x1 - mitad : pl.x2 + mitad, x1 = b.lado < 0 ? pl.x1 + mitad + 2 * U : pl.x2 - mitad - 2 * U;
        const y0 = pl.y1 + Math.round(p.h * 0.85), k = Math.min(1, l.t / CFG.BORDE_SUBIR);
        l.x = Math.round(x0 + (x1 - x0) * k); l.y = Math.round(y0 + (pl.y1 - y0) * Math.min(1, k * 1.6));
        if (l.t >= CFG.BORDE_SUBIR) { l.x = x1; l.y = pl.y1; l.suelo = b.p; this.cambiar(l, "quieto"); }
        return;
      }
      case "esquivaAire":
        if (l.t === CFG.ESQUIVA_AIRE_MOV) { l.vx = l.vx >> 1; l.vy = l.vy >> 1; }
        if (l.t >= CFG.ESQUIVA_AIRE_TOTAL + l.esquivaExtra) this.cambiar(l, "aire");
        return;
      case "aturdido":
        if (l.aturdido > 0) l.aturdido--;
        if (l.aturdido === 0) { l.volteo = false; this.cambiar(l, this.enSuelo(l) ? "quieto" : "aire"); }
        return;
      case "reaparicion":
        if ((l.t > 20 && l.ent !== 0) || l.t >= CFG.REAPARICION_MAX) {
          l.invul = CFG.REAPARICION_INVUL;
          l.suelo = -1;
          this.cambiar(l, "aire");
        }
        return;
      case "ataque":
        this.logicaGolpe(l);
        return;
      default:
        return;
    }
  }

  /* En una postura de tiro mira siempre al rival más cercano */
  mirarAlRival(l: Luchador): void {
    const o = this.rivalMasCercano(l);
    if (o && o.x !== l.x) l.dir = o.x > l.x ? 1 : -1;
  }

  private controlAire(l: Luchador, vel: number, acc: number): void {
    const h = this.dirH(l);
    if (h !== 0) l.vx = acercar(l.vx, h * vel, acc);
    else l.vx = acercar(l.vx, 0, this.pj(l).friccionAire);
  }
  private caidaRapida(l: Luchador, v: number): void {
    if (!l.caidaRapida && v < 0 && this.recienPulsado(l, B.ABA) && l.vy >= -U) {
      l.caidaRapida = true;
      l.vy = this.pj(l).caidaRapida;
    }
  }

  /* Con un rival agarrado (sim/agarres.ts): una dirección lo lanza hacia allí; Ligero, Medio, Fuerte y
     Especial hacen su golpe de agarre; Bloqueo pasa por detrás; Agarre otra vez lo suelta. Sin elegir, se suelta solo. */
  private logicaAgarre(l: Luchador): void {
    const v = this.luchadores[l.agarrado];
    if (!v || v.estado !== "agarrado") { l.agarrado = -1; this.cambiar(l, "quieto"); return; }
    this.sujetar(l, v);
    let id: IdGolpe | null = null;
    // agarre especial: Ligero y Medio a la vez (no hay botón de Especial; la CPU sigue pulsando Especial)
    if (this.juntos(l, B.LIG, B.MED)) id = "agarre_especial";
    // las direcciones cuentan al pulsarlas con el rival ya agarrado (una mantenida desde antes no lanza)
    else if (this.recienPulsado(l, B.ARR)) id = "lanzar_arriba";
    else if (this.recienPulsado(l, B.ABA)) id = "lanzar_abajo";
    else if (this.recienPulsado(l, B.DER)) id = l.dir === 1 ? "lanzar_adelante" : "lanzar_atras";
    else if (this.recienPulsado(l, B.IZQ)) id = l.dir === -1 ? "lanzar_adelante" : "lanzar_atras";
    else if (this.pulsado(l, B.FUE)) id = "agarre_fuerte";
    else if (this.pulsado(l, B.MED)) id = "agarre_medio";
    else if (this.pulsado(l, B.LIG)) id = "agarre_ligero";
    else if (this.pulsado(l, B.ESP)) id = "agarre_especial";
    if (id) {
      this.consumir(l, B.LIG, B.MED, B.FUE, B.ESP);
      const presa = l.agarrado;
      this.iniciarGolpe(l, id);
      l.agarrado = presa;
      return;
    }
    if (this.pulsado(l, B.BLO)) { this.consumir(l, B.BLO); this.cruzar(l, v); return; }
    if (l.t >= 3 && this.pulsado(l, B.AGA)) { this.consumir(l, B.AGA); this.soltar(l, v, false); return; }
    if (l.t >= CFG.AGARRE_MAX) this.soltar(l, v, false);
  }

  /* Bloqueo con un rival agarrado: pasa por detrás de él y lo deja de espaldas y aturdido un momento */
  private cruzar(l: Luchador, v: Luchador): void {
    l.agarrado = -1; v.agarrado = -1;
    const lado = l.dir;
    l.x = v.x + lado * ((this.pj(l).w + this.pj(v).w) >> 1);
    l.suelo = apoyo(l.x, l.y, this.pj(l).w, this.plats, false);
    l.dir = -lado as 1 | -1;
    l.vx = 0; l.vy = 0;
    this.cambiar(v, "aturdido");
    v.aturdido = CRUCE_ATURDIDO; v.lanzar = null; v.pausa = 0; v.vx = 0; v.vy = 0; v.ix = 0; v.iy = 0;
    if (l.suelo >= 0) { this.cambiar(l, "rebote"); l.t = CFG.REBOTE - CRUCE_RECUPERA; }
    else this.cambiar(l, "aire");
    this.evento("esquiva", l.x, l.y, l.idx);
  }

  private sujetar(l: Luchador, v: Luchador): void {
    v.x = l.x + l.dir * ((this.pj(l).w + this.pj(v).w) >> 1);
    v.y = l.y; v.suelo = l.suelo; v.dir = -l.dir as 1 | -1;
    v.vx = 0; v.vy = 0; v.ix = 0; v.iy = 0;
  }

  /* Termina un agarre sin lanzamiento: los dos se separan. escape = el agarrado se soltó a tiempo */
  private soltar(l: Luchador, v: Luchador, escape: boolean): void {
    l.agarrado = -1; v.agarrado = -1;
    this.cambiar(l, "rebote"); l.vx = -l.dir * 2 * U;
    this.cambiar(v, "rebote"); v.vx = l.dir * 3 * U;
    if (escape) this.evento("choque", (l.x + v.x) >> 1, l.y - (this.pj(l).h >> 1), v.idx, 0, l.idx);
  }

  /* Si quien agarra o quien está agarrado recibe un golpe o cae, el agarre se deshace */
  private desligar(l: Luchador): void {
    if (l.agarrado < 0) return;
    const o = this.luchadores[l.agarrado];
    l.agarrado = -1;
    if (o && o.agarrado === l.idx) {
      o.agarrado = -1;
      if (o.estado === "agarrando" || o.estado === "agarrado" || (o.estado === "ataque" && o.golpe?.startsWith("lanzar_"))) this.cambiar(o, this.enSuelo(o) ? "quieto" : "aire");
    }
  }

  private romperGuardia(l: Luchador): void {
    l.aguante = 0; l.aturdido = 0;
    this.cambiar(l, "guardiaRota");
    this.evento("guardiaRota", l.x, l.y - (this.pj(l).h >> 1), l.idx);
  }

  private logicaGolpe(l: Luchador): void {
    const p = this.pj(l), g = this.golpeDe(l);
    if (!g) { this.cambiar(l, "quieto"); return; }
    // carga del golpe fuerte
    if (g.carga && l.golpeT === g.carga.t && (l.ent & (g.carga.boton ?? B.FUE)) && l.carga < g.carga.max) l.carga++;
    else l.golpeT++;
    const t = l.golpeT;
    // pasar a potenciado si llega el otro botón en los primeros ticks
    if (!l.ex && t <= CFG.SIMULTANEO && l.medidor >= CFG.SEGMENTO) {
      const esEsp = l.golpe!.startsWith("esp_"), esFue = l.golpe!.startsWith("fuerte_");
      if ((esEsp && this.pulsado(l, B.FUE, CFG.SIMULTANEO)) || (esFue && this.pulsado(l, B.ESP, CFG.SIMULTANEO))) {
        this.consumir(l, B.FUE, B.ESP);
        l.medidor -= CFG.SEGMENTO;
        const id = esEsp ? l.golpe! : this.especialPorDireccion(l);
        this.iniciarGolpe(l, id, true);
        return;
      }
    }
    // cancelación con medidor: Ligero + Medio durante un golpe que acertó o fue bloqueado
    if ((l.acerto || l.bloqueado) && l.medidor >= CFG.SEGMENTO && this.juntos(l, B.LIG, B.MED)) {
      this.consumir(l, B.LIG, B.MED);
      l.medidor -= CFG.SEGMENTO;
      this.evento("cancelacion", l.x, l.y - p.h / 2, l.idx);
      this.cambiar(l, this.enSuelo(l) ? "quieto" : "aire");
      return;
    }
    // ventanas de cancelación del golpe: cadenas y salidas tempranas (docs/brawl/cancelaciones.md)
    if (g.cancelar && this.cancelar(l, g, t)) return;
    for (const im of g.impulsos ?? []) {
      if (im.t !== t) continue;
      if (im.vx !== undefined) l.vx = aU(im.vx) * l.dir;
      if (im.vy !== undefined) { l.vy = aU(im.vy); if (im.vy < 0) l.suelo = -1; }
    }
    if (g.proyectil && g.proyectil.t === t) this.lanzarProyectil(l, g.proyectil.def);
    for (const pr of g.proyectiles ?? []) if (pr.t === t) this.lanzarProyectil(l, pr.def);
    this.kit(l)?.tick?.(this, l, l.golpe!, g, t);
    if (g.lanzamiento && l.agarrado >= 0) {
      const v = this.luchadores[l.agarrado];
      if (v.estado === "agarrado") {
        if (t < g.lanzamiento.t) this.sujetar(l, v);
        else {
          l.agarrado = -1; v.agarrado = -1;
          const lz = g.lanzamiento;
          this.recibir(v, [{ a: l, p: null, d: v, dano: lz.dano, c: lz, dir: l.dir, mult: 1, clave: 1000 + l.golpeN }]);
          if (lz.tumbar) { v.lanzar = null; v.volteo = false; v.aturdido = 0; this.cambiar(v, "tumbado"); }
        }
      } else l.agarrado = -1;
    }
    if (this.enSuelo(l)) { if (!g.sinFriccion) l.vx = acercar(l.vx, 0, p.friccion); }
    else this.controlAire(l, p.velAire, p.accAire >> 1);
    if (t >= g.total) {
      // golpe fallado (no tocó a nadie ni lo bloquearon): recupera unos ticks más y tarda en poder esquivar
      const fallo = this.golpeFallado(l, g);
      if (fallo && t < g.total + CFG.FALLO_RECUPERACION) return;
      if (fallo) l.esquivaLista = Math.max(l.esquivaLista, this.tick + CFG.FALLO_SIN_ESQUIVA);
      // al terminar, lo guardado en el búfer sale en este mismo tick (sin un tick perdido en reposo)
      if (this.enSuelo(l)) { this.cambiar(l, "quieto"); this.accionSuelo(l); }
      else if (g.indefenso) this.cambiar(l, "indefenso");
      else { this.cambiar(l, "aire"); this.accionAire(l); }
    }
  }

  /* Ventanas abiertas en el fotograma t: si lo guardado en el búfer es una salida permitida, empieza ya. «mover» deja
     volver a la postura neutral si se mantiene una dirección. Devuelve true si salió del golpe. */
  private cancelar(l: Luchador, g: Golpe, t: number): boolean {
    const cumple = (si: CondicionVentana) => si === "siempre" || (si === "contacto" ? l.acerto || l.bloqueado : si === "acierto" ? l.acerto : l.bloqueado);
    const abiertas = g.cancelar!.filter((v) => t >= v.desde && t <= (v.hasta ?? g.total) && cumple(v.si ?? "siempre"));
    if (!abiertas.length) return false;
    const salidas = new Set<Salida>(abiertas.flatMap((v) => v.hacia));
    const reglas = this.pj(l).def.cadenas ?? {};
    const permite: Permite = (s, id) => {
      if (!salidas.has(s) && !(id && salidas.has(id))) return false;
      if (!id) return true;
      if (this.pj(l).def.golpes[id]?.soloNeutral) return false;
      if (!reglas.repetir && l.cadena.includes(id)) return false;
      if (reglas.max !== undefined && l.cadena.length >= reglas.max) return false;
      return true;
    };
    this.versiones = Object.assign({}, ...abiertas.map((v) => v.como ?? {}));
    this.cancelando = true;
    const hecho = this.enSuelo(l) ? this.accionSuelo(l, permite) : this.accionAire(l, permite);
    this.cancelando = false;
    if (hecho) return true;
    if (salidas.has("mover") && (this.dirH(l) !== 0 || (this.enSuelo(l) && this.dirV(l) < 0))) {
      this.cambiar(l, this.enSuelo(l) ? "quieto" : "aire");
      return true;
    }
    return false;
  }

  /* ---------- Física ---------- */

  private fisica(l: Luchador): void {
    const p = this.pj(l);
    if (l.estado === "reaparicion" || l.estado === "borde" || l.estado === "subirBorde") return;
    if (l.ancla) {
      const [ax, ay] = l.ancla;
      const dx = ax - l.x, dy = ay - (l.y - (p.h >> 1)), dist = Math.sqrt(dx * dx + dy * dy);
      const vel = 9 * U;
      if (dist <= 12 * U || l.t > 60 || l.estado === "aturdido") {
        l.ancla = null;
        if (l.estado === "ataque" || l.estado === "indefenso") this.cambiar(l, "aire");
        l.vx = Math.round(dx / Math.max(1, dist) * 2 * U); l.vy = -7 * U;
      } else {
        const r = mover(l.x, l.y, Math.round((dx * vel) / dist), Math.round((dy * vel) / dist), p.w, p.h, this.plats, true);
        l.x = r.x; l.y = r.y; l.suelo = r.aterrizo ? r.suelo : -1;
        l.vx = 0; l.vy = 0; l.ix = 0; l.iy = 0;
        if (r.aterrizo || r.pared !== 0 || r.techo) { l.ancla = null; if (!r.aterrizo) { this.cambiar(l, "aire"); l.vy = -7 * U; } else this.aterrizar(l); }
        return;
      }
    }
    l.pared = 0;
    // frenado del impulso recibido
    if (l.ix !== 0 || l.iy !== 0) {
      const m = Math.sqrt(l.ix * l.ix + l.iy * l.iy);
      const n = Math.max(0, m - CFG.FRENADO);
      l.ix = Math.round((l.ix * n) / m); l.iy = Math.round((l.iy * n) / m);
    }
    if (this.enSuelo(l)) {
      const r = mover(l.x, l.y, l.vx + l.ix, 0, p.w, p.h, this.plats, true);
      l.x = r.x;
      if (r.pared !== 0) { l.vx = 0; l.ix = 0; l.pared = r.pared; }
      if (l.iy < 0) { l.suelo = -1; }
      else {
        l.iy = 0;
        l.suelo = apoyo(l.x, l.y, p.w, this.plats, l.atravesar > 0);
      }
      if (l.suelo < 0 && EN_SUELO.has(l.estado)) this.cambiar(l, "aire");
      return;
    }
    // en el aire: gravedad (salvo el desplazamiento de la esquiva aérea)
    if (!(l.estado === "esquivaAire" && l.t < CFG.ESQUIVA_AIRE_MOV)) {
      l.vy += p.gravedad;
      const tope = l.caidaRapida ? p.caidaRapida : p.caidaMax;
      if (l.vy > tope) l.vy = tope;
    }
    const dy = l.vy + l.iy, dx = l.vx + l.ix;
    const r = mover(l.x, l.y, dx, dy, p.w, p.h, this.plats, l.atravesar > 0 || (l.ent & B.ABA) !== 0 && l.estado === "aire" && l.caidaRapida);
    l.x = r.x; l.y = r.y;
    const volando = l.estado === "aturdido" && l.volteo;
    if (r.pared !== 0) {
      l.pared = r.pared;
      if (volando) this.chocar(l, "pared", Math.abs(dx));
      else { l.vx = 0; l.ix = 0; }
    }
    if (r.techo) {
      if (volando) this.chocar(l, "techo", Math.abs(dy));
      else { l.vy = 0; l.iy = 0; }
    }
    if (r.aterrizo) {
      l.suelo = r.suelo;
      if (volando) { this.chocar(l, "suelo", dy); return; }
      this.aterrizar(l);
      return;
    }
    this.agarrarBorde(l);
  }

  /* Agarrarse a un borde: cayendo (o indefensa) con las manos a la altura de la esquina de una plataforma maciza con
     pared, pegada a ella por fuera. Cuelga mirándola, recupera saltos y especial arriba, y es invulnerable un momento. */
  private agarrarBorde(l: Luchador): void {
    if ((l.estado !== "aire" && l.estado !== "indefenso") || l.vy < 0 || l.bordeEspera > 0) return;
    const p = this.pj(l), mitad = p.w >> 1, manos = l.y - Math.round(p.h * 0.85);
    for (let i = 0; i < this.plats.length; i++) {
      const pl = this.plats[i];
      if (!pl.solida || !pl.pared) continue;
      if (manos < pl.y1 - 4 * U || manos > pl.y1 + 14 * U) continue;
      for (const lado of [-1, 1] as const) {
        const borde = lado < 0 ? pl.x1 : pl.x2;
        const lejos = lado < 0 ? borde - (l.x + mitad) : (l.x - mitad) - borde;
        if (lejos < -2 * U || lejos > 10 * U) continue;
        if (this.luchadores.some((o) => o !== l && o.borde && o.borde.p === i && o.borde.lado === lado)) continue;   // ya hay alguien
        this.cambiar(l, "borde");
        l.borde = { p: i, lado };
        l.dir = lado < 0 ? 1 : -1;
        l.x = lado < 0 ? borde - mitad : borde + mitad;
        l.y = pl.y1 + Math.round(p.h * 0.85);
        l.vx = 0; l.vy = 0; l.ix = 0; l.iy = 0; l.suelo = -1;
        this.aterrizarReset(l);
        l.invulIni = 1; l.invulFin = CFG.BORDE_INVUL;
        return;
      }
    }
  }

  private aterrizar(l: Luchador): void {
    const g = this.golpeDe(l);
    l.vy = 0; l.iy = 0;
    this.aterrizarReset(l);
    this.evento("aterrizaje", l.x, l.y, l.idx);
    switch (l.estado) {
      case "aire": this.cambiar(l, "aterrizaje"); l.aturdido = CFG.ATERRIZAJE; return;
      case "indefenso": this.cambiar(l, "aterrizaje"); l.aturdido = 10; return;
      case "esquivaAire": this.cambiar(l, "aterrizaje"); l.aturdido = 6; return;
      case "ataque":
        if (g && g.aereo) { const lag = g.aterrizaje ?? CFG.ATERRIZAJE; this.cambiar(l, "aterrizaje"); l.aturdido = lag; }
        return;
      default: return;
    }
  }

  /* Choque de un personaje que sale girando: tech si pulsó Bloqueo a tiempo, rebote si va rápido, o queda tumbado */
  private chocar(l: Luchador, sup: "suelo" | "pared" | "techo", vel: number): void {
    if (this.tick - l.ultimaBlo <= CFG.TECH_VENTANA) {
      l.ultimaBlo = NUNCA;
      l.vx = 0; l.vy = 0; l.ix = 0; l.iy = 0; l.aturdido = 0; l.volteo = false;
      this.evento("tech", l.x, l.y, l.idx);
      if (sup === "suelo") {
        const h = this.dirH(l);
        if (h !== 0) { this.cambiar(l, "rodar"); l.invulIni = 1; l.invulFin = CFG.RODAR_FIN; l.vx = Math.round((h * this.pj(l).rodar) / CFG.RODAR_TOTAL); }
        else { this.cambiar(l, "tech"); l.invulIni = 1; l.invulFin = CFG.TECH_INVUL; }
        this.aterrizarReset(l);
      } else {
        l.invul = 10;
        this.cambiar(l, "aire");
      }
      return;
    }
    if (vel >= CFG.REBOTE_SUELO) {
      if (sup === "pared") { l.ix = -Math.round(l.ix * 0.7); l.vx = 0; }
      else { l.iy = -Math.round((l.iy + l.vy) * 0.7); l.vy = 0; l.suelo = -1; }
      this.evento("aterrizaje", l.x, l.y, l.idx, 1);
      return;
    }
    if (sup === "suelo") {
      l.vx = 0; l.vy = 0; l.ix = 0; l.iy = 0; l.aturdido = 0; l.volteo = false;
      this.aterrizarReset(l);
      this.cambiar(l, "tumbado");
    } else if (sup === "pared") { l.ix = 0; l.vx = 0; }
    else { l.iy = 0; l.vy = 0; }
  }

  /* ---------- Proyectiles ---------- */

  private lanzarProyectil(l: Luchador, d: DefProyectil): void {
    const mult = l.ex ? CFG.EX_DANO : 1;
    this.proyectiles.push({
      id: this.sigProyectil++, dueno: l.idx, equipo: l.equipo,
      x: l.x + aU(d.x) * l.dir, y: l.y + aU(d.y), vx: aU(d.vx) * l.dir, vy: aU(d.vy ?? 0), g: aU(d.gravedad ?? 0),
      w: aU(d.w), h: aU(d.h), vida: d.vida,
      dano: Math.round(d.dano * mult), angulo: d.angulo, base: d.base * (l.ex ? CFG.EX_RETROCESO : 1), escala: d.escala, fuerza: d.fuerza + (l.ex ? 2 : 0),
      dir: l.dir, efecto: d.efecto, recogible: d.recogible, virote: d.virote, perfora: d.perfora, origen: l.idx,
      tipo: d.tipo ?? (d.virote || d.efecto === "enganchar" ? "perforante" : undefined), tag: d.tag,
    });
  }
  /* Para los kits: lanzar un proyectil propio (coordenadas de la definición relativas a los pies, mirando adelante) */
  lanzarDesde(l: Luchador, d: DefProyectil): void { this.lanzarProyectil(l, d); }
  /* Para los kits: un golpe que no sale de una caja (una onda, un estallido, las espinas): se aplica ya al rival d */
  golpear(a: Luchador, d: Luchador, o: { dano: number; angulo: number; base: number; escala: number }): void {
    if (FUERA_DE_JUEGO.has(d.estado) || this.invulnerable(d)) return;
    const dir: 1 | -1 = d.x >= a.x ? 1 : -1;
    this.recibir(d, [{ a: null, p: null, d, dano: o.dano, c: o, dir, mult: 1, clave: 0, autor: a.idx }]);
  }
  /* Un virote apuntado (kits de tirador): sale de (x, y) relativos a los pies hacia el ángulo ang (grados: 0 delante,
     + arriba), a vel píxeles por tick */
  dispararVirote(l: Luchador, o: { x: number; y: number; ang: number; vel: number; dano: number; base: number; escala: number; angulo: number; perfora?: boolean; vida?: number }): void {
    const vx = (cos1024(o.ang) * o.vel) / 1024, vy = -(sin1024(o.ang) * o.vel) / 1024;
    this.lanzarProyectil(l, { w: 10, h: 4, vx, vy, vida: o.vida ?? 60, x: o.x, y: o.y, dano: o.dano, angulo: o.angulo, base: o.base, escala: o.escala, fuerza: 2, virote: true, perfora: o.perfora });
    this.evento("virote", l.x + aU(o.x) * l.dir, l.y + aU(o.y), l.idx, o.dano);
  }
  /* El rival vivo más cercano (o null) */
  rivalMasCercano(l: Luchador): Luchador | null {
    let mejor: Luchador | null = null, d = Infinity;
    for (const o of this.luchadores) {
      if (!this.rival(l, o) || FUERA_DE_JUEGO.has(o.estado)) continue;
      const dd = Math.abs(o.x - l.x) + Math.abs(o.y - l.y);
      if (dd < d) { d = dd; mejor = o; }
    }
    return mejor;
  }
  /* Para los kits: empezar un golpe propio ya, o terminar el que está en curso */
  forzarGolpe(l: Luchador, id: IdGolpe): void { this.iniciarGolpe(l, id); }
  acabarGolpe(l: Luchador): void { this.cambiar(l, this.enSuelo(l) ? "quieto" : "aire"); }
  emitirEvento(tipo: TipoEvento, x: number, y: number, idx: number, fuerza?: number, otro?: number): void { this.evento(tipo, x, y, idx, fuerza, otro); }

  private moverProyectiles(): void {
    const lim = this.cfg.escenario.limites;
    this.proyectiles = this.proyectiles.filter((p) => {
      p.vy += p.g; p.x += p.vx; p.y += p.vy; p.vida--;
      if (p.x < aU(lim.izq) || p.x > aU(lim.der) || p.y > aU(lim.aba) || p.y < aU(lim.arr)) {
        if (p.recogible) this.devolver(p.origen, "arpones");
        return false;
      }
      const choca = this.plats.some((s) => s.solida && p.x > s.x1 && p.x < s.x2 && p.y > s.y1 && p.y < s.y2);
      if (p.vida <= 0 || choca) {
        if (p.recogible) this.dejarArpon(p);
        return false;
      }
      return true;
    });
  }

  /* ---------- Golpes ---------- */

  private rival(a: { equipo: number; idx: number }, d: Luchador): boolean {
    return a.idx !== d.idx && (this.cfg.fuegoAmigo || a.equipo !== d.equipo);
  }

  private cajasActivas(): Activa[] {
    const out: Activa[] = [];
    for (const a of this.luchadores) {
      if (a.estado !== "ataque" || a.pausa > 0) continue;
      const g = this.golpeDe(a);
      if (!g) continue;
      const max = g.carga?.max ?? 1;
      const mult = (a.ex ? CFG.EX_DANO : 1) * (1 + (CFG.CARGA_DANO * a.carga) / max);
      for (const c of g.cajas) {
        if (a.golpeT < c.ini || a.golpeT > c.fin) continue;
        const w = aU(c.w), y1 = a.y + aU(c.y);
        const x1 = a.dir === 1 ? a.x + aU(c.x) : a.x - aU(c.x) - w;
        out.push({ a, c, x1, y1, x2: x1 + w, y2: y1 + aU(c.h), dano: Math.round(c.dano * mult), mult: a.ex ? CFG.EX_RETROCESO : 1, aereo: !!g.aereo, agarre: !!g.agarre });
      }
    }
    return out;
  }

  /* El cuerpo que se adelanta con el golpe: mientras las cajas están activas y CUERPO_EXTENDIDO ticks después, el brazo
     que golpea también recibe. Es la caja de golpe sin la parte del arma (disjunto del personaje), recortada por el lado
     que más sale del cuerpo. Así un golpe fallado se puede castigar por la mano, y el que pega con un arma larga solo
     arriesga el brazo. */
  extendidos(l: Luchador): { x1: number; y1: number; x2: number; y2: number }[] {
    if (l.estado !== "ataque") return [];
    const g = this.golpeDe(l);
    if (!g || g.agarre) return [];
    const dis = aU(this.pj(l).def.disjunto ?? 0), [bx1, by1, bx2, by2] = this.cuerpo(l);
    const out: { x1: number; y1: number; x2: number; y2: number }[] = [];
    for (const c of g.cajas) {
      if (l.golpeT < c.ini || l.golpeT > c.fin + CFG.CUERPO_EXTENDIDO) continue;
      const w = aU(c.w), x1 = l.dir === 1 ? l.x + aU(c.x) : l.x - aU(c.x) - w;
      const r = { x1, y1: l.y + aU(c.y), x2: x1 + w, y2: l.y + aU(c.y) + aU(c.h) };
      // por dónde sale más del cuerpo: ahí está el arma
      const sale = { izq: bx1 - r.x1, der: r.x2 - bx2, arr: by1 - r.y1, aba: r.y2 - by2 };
      const lado = (Object.keys(sale) as (keyof typeof sale)[]).reduce((a, b) => (sale[b] > sale[a] ? b : a));
      if (sale[lado] <= 0) continue;   // dentro del cuerpo: no añade nada
      if (lado === "izq") r.x1 += dis; else if (lado === "der") r.x2 -= dis; else if (lado === "arr") r.y1 += dis; else r.y2 -= dis;
      if (r.x2 - r.x1 > 0 && r.y2 - r.y1 > 0) out.push(r);
    }
    return out;
  }

  cuerpo(l: Luchador): [number, number, number, number] {
    const p = this.pj(l);
    const h = l.estado === "agachado" ? Math.round(p.h * 0.65) : l.estado === "tumbado" ? Math.round(p.h * 0.4) : p.h;
    return [l.x - (p.w >> 1), l.y - h, l.x + (p.w >> 1), l.y];
  }

  private combate(): void {
    const todas = this.cajasActivas();
    const agarres = todas.filter((A) => A.agarre);
    let activas = todas.filter((A) => !A.agarre);
    const solapan = (a: { x1: number; y1: number; x2: number; y2: number }, b: { x1: number; y1: number; x2: number; y2: number }) =>
      a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;

    // 1. Choques entre golpes en el suelo
    const rebotan = new Set<number>();
    for (let i = 0; i < activas.length; i++) {
      for (let j = i + 1; j < activas.length; j++) {
        const A = activas[i], Bc = activas[j];
        if (A.a === Bc.a || A.aereo || Bc.aereo || !this.enSuelo(A.a) || !this.enSuelo(Bc.a) || !this.rival(A.a, Bc.a)) continue;
        if (!solapan(A, Bc)) continue;
        const dif = A.dano - Bc.dano;
        if (Math.abs(dif) <= CFG.CHOQUE_DIFERENCIA) { rebotan.add(A.a.idx); rebotan.add(Bc.a.idx); }
        else rebotan.add(dif < 0 ? A.a.idx : Bc.a.idx);
        this.evento("choque", (Math.max(A.x1, Bc.x1) + Math.min(A.x2, Bc.x2)) >> 1, (Math.max(A.y1, Bc.y1) + Math.min(A.y2, Bc.y2)) >> 1, A.a.idx, 0, Bc.a.idx);
      }
    }
    for (const idx of rebotan) {
      const l = this.luchadores[idx];
      this.cambiar(l, "rebote");
      l.vx = -l.dir * 2 * U;
    }
    activas = activas.filter((A) => !rebotan.has(A.a.idx));

    // 2. Proyectiles contra proyectiles y contra golpes
    const destruidos = new Set<number>();
    const P = this.proyectiles;
    const cajaP = (p: Proyectil) => ({ x1: p.x - (p.w >> 1), y1: p.y - (p.h >> 1), x2: p.x + (p.w >> 1), y2: p.y + (p.h >> 1) });
    for (let i = 0; i < P.length; i++) {
      for (let j = i + 1; j < P.length; j++) {
        const a = P[i], b = P[j];
        if (a.dueno === b.dueno || (!this.cfg.fuegoAmigo && a.equipo === b.equipo) || !solapan(cajaP(a), cajaP(b))) continue;
        if (Math.abs(a.fuerza - b.fuerza) <= 3) { destruidos.add(a.id); destruidos.add(b.id); }
        else destruidos.add(a.fuerza < b.fuerza ? a.id : b.id);
        this.evento("choque", (a.x + b.x) >> 1, (a.y + b.y) >> 1, a.dueno, 0, b.dueno);
      }
    }
    for (const A of activas) {
      for (const p of P) {
        if (destruidos.has(p.id) || p.dueno === A.a.idx || (!this.cfg.fuegoAmigo && p.equipo === A.a.equipo)) continue;
        if (solapan(A, cajaP(p)) && A.dano >= p.dano) { destruidos.add(p.id); this.evento("choque", p.x, p.y, A.a.idx, 0, p.dueno); }
      }
    }

    // trampas: cualquier golpe de un rival las rompe
    this.construcciones = this.construcciones.filter((c) => {
      if (c.tipo !== "trampa") return true;
      const caja = { x1: c.x - (c.w >> 1), y1: c.y - c.h, x2: c.x + (c.w >> 1), y2: c.y };
      const rota = activas.some((A) => A.a.idx !== c.dueno && (this.cfg.fuegoAmigo || A.a.equipo !== c.equipo) && solapan(A, caja));
      if (rota) { this.luchadores[c.dueno].recargas.push({ rec: "trampas", t: 300 }); this.evento("choque", c.x, c.y - c.h, c.dueno); }
      return !rota;
    });

    // 3. Detectar todos los impactos (se aplican después, a la vez)
    const impactos: Impacto[] = [];
    for (const A of activas) {
      for (const d of this.luchadores) {
        if (!this.rival(A.a, d) || this.invulnerable(d)) continue;
        const clave = A.c.grupo * 8 + d.idx;
        if (A.a.golpeados.includes(clave) || impactos.some((im) => im.a === A.a && im.d === d)) continue;
        const [x1, y1, x2, y2] = this.cuerpo(d);
        if (!solapan(A, { x1, y1, x2, y2 }) && !this.extendidos(d).some((r) => solapan(A, r))) continue;
        impactos.push({ a: A.a, p: null, d, dano: A.dano, c: A.c, dir: A.a.dir, mult: A.mult, clave });
      }
    }
    for (const p of P) {
      if (destruidos.has(p.id)) continue;
      for (const d of this.luchadores) {
        if (!this.rival({ idx: p.dueno, equipo: p.equipo }, d) || this.invulnerable(d)) continue;
        const [x1, y1, x2, y2] = this.cuerpo(d);
        if (!solapan(cajaP(p), { x1, y1, x2, y2 }) && !this.extendidos(d).some((r) => solapan(cajaP(p), r))) continue;
        if (p.perfora) {
          if (p.alcanzados?.includes(d.idx)) continue;
          impactos.push({ a: null, p, d, dano: p.dano, c: p, dir: p.dir, mult: 1, clave: 0 });
          (p.alcanzados ??= []).push(d.idx);
          continue;
        }
        impactos.push({ a: null, p, d, dano: p.dano, c: p, dir: p.dir, mult: 1, clave: 0 });
        destruidos.add(p.id);
        break;
      }
    }

    // 4. Agarres: ganan a la guardia y pierden contra los golpes (quien recibe un golpe este tick no agarra ni es agarrado)
    const golpeados = new Set(impactos.map((im) => im.d.idx));
    const agarrados = new Set<number>();
    for (const A of agarres) {
      if (golpeados.has(A.a.idx) || A.a.estado !== "ataque" || agarrados.has(A.a.idx)) continue;
      for (const d of this.luchadores) {
        if (!this.rival(A.a, d) || this.invulnerable(d) || golpeados.has(d.idx) || agarrados.has(d.idx)) continue;
        if (!this.enSuelo(d) || d.estado === "agarrado" || d.estado === "agarrando" || d.estado === "tumbado") continue;
        const [x1, y1, x2, y2] = this.cuerpo(d);
        const extra = this.marca(d, "enganchado", A.a.idx) ? 24 * U : 0;
        const cajaA = { x1: A.x1 - (A.a.dir < 0 ? extra : 0), y1: A.y1, x2: A.x2 + (A.a.dir > 0 ? extra : 0), y2: A.y2 };
        if (!solapan(cajaA, { x1, y1, x2, y2 })) continue;
        // dos agarres a la vez se anulan
        if (d.estado === "ataque" && d.golpe === "agarre" && agarres.some((B2) => B2.a === d && solapan(B2, this.cuerpoCaja(A.a)))) {
          this.cambiar(A.a, "rebote"); this.cambiar(d, "rebote");
          A.a.vx = -A.a.dir * 2 * U; d.vx = -d.dir * 2 * U;
          agarrados.add(A.a.idx); agarrados.add(d.idx);
          this.evento("choque", (A.a.x + d.x) >> 1, d.y - (this.pj(d).h >> 1), A.a.idx, 0, d.idx);
          break;
        }
        this.cambiar(A.a, "agarrando"); A.a.agarrado = d.idx; A.a.vx = 0;
        this.desligar(d);
        this.cambiar(d, "agarrado"); d.agarrado = A.a.idx; d.lanzar = null; d.pausa = 0; d.aturdido = 0;
        this.sujetar(A.a, d);
        agarrados.add(A.a.idx); agarrados.add(d.idx);
        this.evento("agarre", d.x, d.y - (this.pj(d).h >> 1), A.a.idx, 0, d.idx);
        break;
      }
    }

    // 5. Aplicar los golpes, rival por rival
    for (const d of this.luchadores) {
      const suyos = impactos.filter((im) => im.d === d);
      if (!suyos.length) continue;
      if (d.estado === "guardia") {
        if (d.t >= CFG.PARADA_INI && d.t <= CFG.PARADA_FIN && d.aturdido === 0) this.parar(d, suyos, destruidos);
        else this.bloquear(d, suyos);
        continue;
      }
      if (this.kit(d)?.esquivaGolpe?.(this, d)) {
        for (const im of suyos) if (im.a) { im.a.acerto = true; im.a.golpeados.push(im.clave); im.a.pausa = Math.max(im.a.pausa, CFG.PAUSA_BASE + 4); }
        this.evento("señuelo", d.x + d.dir * 14 * U, d.y - (this.pj(d).h >> 1), d.idx);
        continue;
      }
      if (this.kit(d)?.armadura?.(this, d, suyos.reduce((s, im) => s + im.dano, 0))) { this.aguantar(d, suyos); continue; }
      this.recibir(d, suyos);
      for (const im of suyos) if (im.p && im.p.efecto === "marcar") {
        this.ponerMarca(d, "cazado", im.p.origen, 300);
        this.evento("marcado", d.x, d.y - (this.pj(d).h >> 1), im.p.origen, 0, d.idx);
        // marcar a la presa le da coraje a quien la marca (Cassius: sim/kits.ts, CORAJE.marca)
        const cazador = this.luchadores[im.p.origen];
        if (cazador.recursos.coraje !== undefined) cazador.recursos.coraje = Math.min(1000, cazador.recursos.coraje + 80);
      }
      for (const im of suyos) if (im.p && im.p.efecto === "enganchar") {
        this.ponerMarca(d, "enganchado", im.p.origen, 240);
        this.enganchoEsteTick.add(im.p.id);
        this.evento("enganche", d.x, d.y - (this.pj(d).h >> 1), im.p.origen, 0, d.idx);
      }
    }
    for (const p of this.proyectiles) if (destruidos.has(p.id) && p.recogible && !this.enganchoEsteTick.has(p.id)) this.dejarArpon(p);
    this.enganchoEsteTick.clear();
    this.proyectiles = this.proyectiles.filter((p) => !destruidos.has(p.id));
  }
  private enganchoEsteTick = new Set<number>();

  private cuerpoCaja(l: Luchador): { x1: number; y1: number; x2: number; y2: number } {
    const [x1, y1, x2, y2] = this.cuerpo(l);
    return { x1, y1, x2, y2 };
  }

  /* Golpes contra una guardia: sin daño ni lanzamiento; empujan, gastan aguante y dejan al defensor en guardia un rato */
  private bloquear(d: Luchador, suyos: Impacto[]): void {
    const total = suyos.reduce((s, im) => s + im.dano, 0);
    d.aturdido = Math.max(d.aturdido, Math.round(CFG.GUARDIA_ATURDIDO_BASE + total * CFG.GUARDIA_ATURDIDO_DANO));
    d.aguante -= total * CFG.AGUANTE_POR_DANO;
    const pausa = Math.min(CFG.PAUSA_MAX, CFG.PAUSA_BASE + Math.floor(total * 0.25));
    d.pausa = Math.max(d.pausa, pausa);
    for (const im of suyos) {
      const origen = im.a ? im.a.x : im.p!.x;
      d.vx = (d.x >= origen ? 1 : -1) * CFG.GUARDIA_EMPUJE * U;
      if (im.a) {
        im.a.bloqueado = true; im.a.golpeados.push(im.clave); im.a.pausa = Math.max(im.a.pausa, pausa);
        im.a.medidor = Math.min(CFG.MEDIDOR_MAX, im.a.medidor + Math.round(im.dano * 0.5));
      }
    }
    this.evento("bloqueo", d.x, d.y - (this.pj(d).h >> 1), d.idx, total);
    if (d.aguante <= 0) this.romperGuardia(d);
  }

  private parar(d: Luchador, suyos: Impacto[], destruidos: Set<number>): void {
    d.invul = CFG.PARADA_INVUL;
    d.medidor = Math.min(CFG.MEDIDOR_MAX, d.medidor + CFG.MEDIDOR_PARADA);
    for (const im of suyos) {
      if (im.a) {
        this.cambiar(im.a, "paralizado");
        im.a.vx = 0;
        this.evento("parada", d.x, d.y - (this.pj(d).h >> 1), d.idx, 0, im.a.idx);
      } else if (im.p) {
        destruidos.delete(im.p.id);
        im.p.vx = -im.p.vx; im.p.dir = -im.p.dir as 1 | -1; im.p.dueno = d.idx; im.p.equipo = d.equipo; im.p.vida += 30; im.p.efecto = undefined;
        this.evento("parada", im.p.x, im.p.y, d.idx, 1, im.p.id);
      }
    }
  }

  private retroceso(c: { base: number; escala: number }, porcentaje: number, d: Luchador, mult: number): number {
    return (c.base + c.escala * porcentaje * CFG.RETROCESO_PORCENTAJE) * this.pj(d).def.mRetroceso * CFG.RETROCESO_ESCALA_PANTALLA * mult;
  }

  /* Armadura de un kit: el golpe hace el 60 % del daño y no interrumpe */
  private aguantar(d: Luchador, suyos: Impacto[]): void {
    const total = Math.round(suyos.reduce((s, im) => s + im.dano, 0) * 0.6);
    d.porcentaje = Math.min(999, d.porcentaje + total);
    const pausa = Math.min(CFG.PAUSA_MAX, CFG.PAUSA_BASE + Math.floor(total * 0.3));
    d.pausa = Math.max(d.pausa, pausa);
    for (const im of suyos) if (im.a) { im.a.acerto = true; im.a.golpeados.push(im.clave); im.a.pausa = Math.max(im.a.pausa, pausa); }
    this.evento("armadura", d.x, d.y - (this.pj(d).h >> 1), d.idx, total);
  }

  private recibir(d: Luchador, suyos: Impacto[]): void {
    for (const im of suyos) {
      const a = im.a ?? (im.p ? this.luchadores[im.p.origen] : null);
      const k = a ? this.kit(a) : null;
      if (a && k?.modDano) im.dano = Math.round(k.modDano(this, a, d, im.dano, im.p));
    }
    const autorRec = suyos[0].a ?? (suyos[0].p ? this.luchadores[suyos[0].p.origen] : null);
    const rec = this.kit(d)?.modRecibido?.(this, d, autorRec) ?? {};
    if (rec.dano !== undefined) for (const im of suyos) im.dano = Math.round(im.dano * rec.dano);
    // el tipo de daño (filos, puntas...) contra quien lo resiste, y las luces que protegen (Magia salvaje de Hooey)
    const res = this.kit(d)?.resistencia;
    const protegido = !!this.marca(d, "protegido");
    for (const im of suyos) {
      const tipo = im.p ? im.p.tipo ?? "contundente" : im.a ? this.golpeDe(im.a)?.tipo ?? "contundente" : "contundente";
      let m = res ? res(this, d, tipo) : 1;
      if (protegido) m *= 0.75;
      if (m !== 1) im.dano = Math.round(im.dano * m);
    }
    let total = suyos.reduce((s, im) => s + im.dano, 0);
    const autorPrevio = suyos[0].a?.idx ?? suyos[0].p?.dueno ?? suyos[0].autor ?? -1;
    const estudio = autorPrevio >= 0 ? this.marca(d, "estudiado", autorPrevio) : null;
    if (estudio) { total += 2; }
    d.porcentaje = Math.min(999, d.porcentaje + total);
    let fuerte = suyos[0], vel = -1;
    for (const im of suyos) {
      const v = this.retroceso(im.c, d.porcentaje, d, im.mult) * (rec.retroceso ?? 1);
      if (v > vel) { vel = v; fuerte = im; }
    }
    const pausa = Math.min(CFG.PAUSA_MAX, CFG.PAUSA_BASE + Math.floor(total * CFG.PAUSA_DANO)) + (fuerte.c.pausaExtra ?? 0);
    const ang = fuerte.dir === 1 ? fuerte.c.angulo : 180 - fuerte.c.angulo;
    this.desligar(d);
    this.cambiar(d, "aturdido");
    d.pausa = pausa;
    d.lanzar = { vel, ang };
    d.aturdido = Math.max(1, Math.round(vel * CFG.ATURDIMIENTO * (estudio ? 1.5 : 1)));
    if (estudio) {
      d.marcas = d.marcas.filter((m) => m !== estudio);
      this.evento("estudio", d.x, d.y - (this.pj(d).h >> 1), autorPrevio, 1, d.idx);
    }
    d.ancla = null;
    d.volteo = vel >= CFG.VOLTEO;
    d.vx = 0; d.vy = 0; d.ix = 0; d.iy = 0;
    const autor = fuerte.a ? fuerte.a.idx : fuerte.p ? fuerte.p.dueno : fuerte.autor ?? -1;
    d.ultimoGolpeador = autor; d.tickGolpe = this.tick;
    d.medidor = Math.min(CFG.MEDIDOR_MAX, d.medidor + Math.round(total * CFG.MEDIDOR_RECIBIR));
    for (const im of suyos) {
      const a = im.a ?? (im.p ? this.luchadores[im.p.dueno] : null);
      if (!a) continue;
      a.medidor = Math.min(CFG.MEDIDOR_MAX, a.medidor + Math.round(im.dano * CFG.MEDIDOR_HACER));
      if (im.a) { im.a.acerto = true; im.a.golpeados.push(im.clave); im.a.pausa = Math.max(im.a.pausa, pausa); }
    }
    // al recibir un golpe recupera saltos, salto en pared y esquiva aérea, como en Rivals
    this.aterrizarReset(d);
    this.kit(d)?.alRecibir?.(this, d);
    this.evento("golpe", d.x, d.y - (this.pj(d).h >> 1), d.idx, vel, autor);
  }

  /* Al acabar la pausa de impacto: influencia direccional y lanzamiento */
  private lanzar(l: Luchador): void {
    const { vel } = l.lanzar!;
    let ang = l.lanzar!.ang;
    l.lanzar = null;
    const [sx, sy] = direccion(this.dirH(l), this.dirV(l));
    if (sx !== 0 || sy !== 0) {
      const cruz = (cos1024(ang) * sy - sin1024(ang) * sx) / (1024 * 1024);
      ang += Math.round(CFG.DI_MAX * cruz);
    }
    if (this.enSuelo(l) && sin1024(ang) < 0) ang = vel >= CFG.VOLTEO ? -ang : cos1024(ang) >= 0 ? 0 : 180;
    const v = Math.round(vel * U);
    l.ix = Math.round((cos1024(ang) * v) / 1024);
    l.iy = -Math.round((sin1024(ang) * v) / 1024);
    if (l.iy < 0) l.suelo = -1;
  }

  /* ---------- Eliminaciones, reaparición y final ---------- */

  private eliminaciones(): Luchador[] {
    const lim = this.cfg.escenario.limites;
    const muertos: Luchador[] = [];
    for (const l of this.luchadores) {
      if (FUERA_DE_JUEGO.has(l.estado)) continue;
      if (l.x >= aU(lim.izq) && l.x <= aU(lim.der) && l.y <= aU(lim.aba) && l.y >= aU(lim.arr)) continue;
      const credito = l.ultimoGolpeador >= 0 && this.tick - l.tickGolpe <= CFG.CREDITO;
      if (credito) this.luchadores[l.ultimoGolpeador].kos++;
      l.muertes++;
      if (this.porVidas || this.muerteSubita) l.vidas = Math.max(0, l.vidas - 1);
      this.evento("ko", Math.max(aU(lim.izq), Math.min(aU(lim.der), l.x)), Math.max(aU(lim.arr), Math.min(aU(lim.aba), l.y)), l.idx, credito ? 1 : 0, credito ? l.ultimoGolpeador : -1);
      this.desligar(l);
      l.marcas = []; l.ancla = null;
      this.cambiar(l, "ko");
      l.espera = CFG.ESPERA_KO;
      l.pausa = 0; l.lanzar = null; l.aturdido = 0; l.volteo = false; l.ultimoGolpeador = -1;
      muertos.push(l);
    }
    return muertos;
  }

  private reaparecer(l: Luchador): void {
    if ((this.porVidas || this.muerteSubita) && l.vidas <= 0) { this.cambiar(l, "fuera"); return; }
    const r = this.cfg.escenario.reaparicion;
    const desp = [-36, 36, -12, 12][l.idx % 4];
    l.x = aU(r.x + desp); l.y = aU(r.y);
    l.vx = 0; l.vy = 0; l.ix = 0; l.iy = 0; l.suelo = -1;
    if (!this.muerteSubita) l.porcentaje = 0;
    l.caidaRapida = false; this.aterrizarReset(l);
    l.recursos = { ...(this.pj(l).def.recursos ?? {}) }; l.recargas = []; l.marcas = []; l.ancla = null;
    for (const o of this.luchadores) o.marcas = o.marcas.filter((m) => m.de !== l.idx);
    this.construcciones = this.construcciones.filter((c) => c.dueno !== l.idx);
    this.cambiar(l, "reaparicion");
    this.evento("reaparicion", l.x, l.y, l.idx);
  }

  private equipoVivo(e: number): boolean {
    return this.luchadores.some((l) => l.equipo === e && l.estado !== "fuera" && (!(this.porVidas || this.muerteSubita) || l.vidas > 0));
  }

  private comprobarFinal(muertos: Luchador[]): void {
    const equipos = [...new Set(this.luchadores.map((l) => l.equipo))];
    if (equipos.length < 2) return;   // entrenamiento en solitario: no se termina
    if (this.porVidas || this.muerteSubita) {
      const vivos = equipos.filter((e) => this.equipoVivo(e));
      if (vivos.length === 1) { this.terminar(vivos); return; }
      if (vivos.length === 0) {
        // los últimos cayeron a la vez: muerte súbita entre ellos
        const eqMuertos = [...new Set(muertos.map((l) => l.equipo))];
        if (eqMuertos.length <= 1) { this.terminar(eqMuertos); return; }
        this.empezarMuerteSubita(muertos.map((l) => l.idx));
      }
      return;
    }
    if (this.cfg.tiempo > 0 && this.tick >= this.cfg.tiempo) {
      const puntos = (e: number) => this.luchadores.filter((l) => l.equipo === e).reduce((s, l) => s + l.kos - l.muertes, 0);
      const mejor = Math.max(...equipos.map(puntos));
      const empatados = equipos.filter((e) => puntos(e) === mejor);
      if (empatados.length === 1) this.terminar(empatados);
      else this.empezarMuerteSubita(this.luchadores.filter((l) => empatados.includes(l.equipo)).map((l) => l.idx));
    }
  }

  private empezarMuerteSubita(idxs: number[]): void {
    this.muerteSubita = true;
    for (const l of this.luchadores) {
      if (idxs.includes(l.idx)) {
        l.vidas = 1;
        l.porcentaje = CFG.MUERTE_SUBITA_PORCENTAJE;
        this.cambiar(l, "ko");
        l.espera = 30;
      } else {
        l.vidas = 0;
        this.cambiar(l, "fuera");
      }
    }
    this.proyectiles = [];
    this.evento("muerteSubita", 0, 0, -1);
  }

  private terminar(equipos: number[]): void {
    this.fin = { ganadores: this.luchadores.filter((l) => equipos.includes(l.equipo)).map((l) => l.idx) };
    this.evento("fin", 0, 0, -1);
  }

  /* Copia del estado, para pruebas y repeticiones */
  instantanea(): string {
    return JSON.stringify({ t: this.tick, l: this.luchadores, p: this.proyectiles, c: this.congelado, f: this.fin, m: this.muerteSubita, a: this.azar });
  }
}
