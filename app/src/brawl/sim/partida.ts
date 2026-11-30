/* Brawl: la partida. Es el único sitio donde viven las reglas del combate (docs/juego-de-pelea.md).
   Determinista: mismas entradas, mismo resultado. Sin relojes ni azar del sistema.
   Cada llamada a paso() avanza un tick con la entrada de cada jugador.

   Orden de un tick: entradas, estados y movimiento de cada luchador, proyectiles, choques,
   golpes (todos se detectan y luego se aplican a la vez), eliminaciones, reloj y final. */
import { B, BOTONES } from "./tipos.ts";
import type { CajaGolpe, ConfigPartida, DefPersonaje, Entrada, Evento, Golpe, IdEstado, IdGolpe, Luchador, Proyectil, TipoEvento } from "./tipos.ts";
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
  return {
    def: d, w: aU(d.ancho), h: aU(d.alto),
    caminar: aU(d.caminar), correr: aU(d.correr), accSuelo: aU(d.accSuelo), friccion: aU(d.friccion),
    accAire: aU(d.accAire), velAire: aU(d.velAire), friccionAire: aU(d.friccionAire),
    gravedad: aU(d.gravedad), caidaMax: aU(d.caidaMax), caidaRapida: aU(d.caidaRapida),
    salto: aU(d.salto), saltoCorto: aU(d.saltoCorto), saltoAire: aU(d.saltoAire),
    paredVx: aU(d.paredVx), paredVy: aU(d.paredVy), esquivaAire: aU(d.esquivaAire), rodar: aU(d.rodar),
  };
}

const EN_SUELO: ReadonlySet<IdEstado> = new Set<IdEstado>([
  "quieto", "caminar", "correr", "girar", "agachado", "presalto", "aterrizaje", "rodar", "esquiva",
  "parada", "paralizado", "rebote", "tumbado", "levantar", "tech",
]);
const FUERA_DE_JUEGO: ReadonlySet<IdEstado> = new Set<IdEstado>(["ko", "fuera", "reaparicion"]);
const NUNCA = -1e9;

/* Una caja de golpe activa este tick, ya en el mundo */
interface Activa { a: Luchador; c: CajaGolpe; x1: number; y1: number; x2: number; y2: number; dano: number; mult: number; aereo: boolean }
interface Impacto { a: Luchador | null; p: Proyectil | null; d: Luchador; dano: number; c: { angulo: number; base: number; escala: number; pausaExtra?: number }; dir: 1 | -1; mult: number; clave: number }

export class Partida {
  readonly cfg: ConfigPartida;
  readonly plats: PlatU[];
  readonly pjs: PjU[];
  tick = 0;
  luchadores: Luchador[];
  proyectiles: Proyectil[] = [];
  congelado = 0;
  muerteSubita = false;
  porVidas: boolean;
  fin: { ganadores: number[] } | null = null;
  eventos: Evento[] = [];
  azar: { semilla: number };
  private sigProyectil = 1;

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
        saltosUsados: 0, paredUsada: false, esquivaAireUsada: false, caidaRapida: false, atravesar: 0, pared: 0,
        golpe: null, golpeN: 0, golpeT: 0, carga: 0, acerto: false, ex: false, golpeados: [],
        porcentaje: 0, pausa: 0, aturdido: 0, volteo: false, lanzar: null,
        invul: 0, invulIni: 0, invulFin: 0, ultimoGolpeador: -1, tickGolpe: NUNCA,
        vidas: this.porVidas ? cfg.vidas : 0, medidor: 0, kos: 0, muertes: 0, espera: 0,
        ent: 0, prev: 0, pulso: BOTONES.map(() => NUNCA), ultimaDef: NUNCA,
        ultimoLado: 0, ultimoLadoTick: NUNCA, esquivasSeguidas: 0, ultimaEsquiva: NUNCA,
        saltoMantenido: false, toqueDoble: false,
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
    const muertos = this.eliminaciones();
    this.comprobarFinal(muertos);
  }

  private evento(tipo: TipoEvento, x: number, y: number, idx: number, fuerza?: number, otro?: number): void {
    this.eventos.push({ tipo, x, y, idx, fuerza, otro });
  }

  /* ---------- Entradas ---------- */

  private leerEntrada(l: Luchador, e: Entrada): void {
    l.prev = l.ent;
    l.ent = e;
    BOTONES.forEach((b, k) => { if ((e & b) && !(l.prev & b)) l.pulso[k] = this.tick; });
    if ((e & B.DEF) && !(l.prev & B.DEF)) l.ultimaDef = this.tick;
    l.toqueDoble = false;
    for (const [b, lado] of [[B.IZQ, -1], [B.DER, 1]] as const) {
      if ((e & b) && !(l.prev & b)) {
        l.toqueDoble = l.ultimoLado === lado && this.tick - l.ultimoLadoTick <= CFG.DOBLE_TOQUE;
        l.ultimoLado = lado; l.ultimoLadoTick = this.tick;
      }
    }
  }
  private pulsado(l: Luchador, b: number, ventana: number = CFG.BUFER): boolean {
    const k = BOTONES.indexOf(b as (typeof BOTONES)[number]);
    return this.tick - l.pulso[k] <= ventana;
  }
  private consumir(l: Luchador, ...bs: number[]): void {
    for (const b of bs) l.pulso[BOTONES.indexOf(b as (typeof BOTONES)[number])] = NUNCA;
  }
  private juntos(l: Luchador, ...bs: number[]): boolean {
    const ts = bs.map((b) => l.pulso[BOTONES.indexOf(b as (typeof BOTONES)[number])]);
    return ts.every((t) => this.tick - t <= CFG.BUFER) && Math.max(...ts) - Math.min(...ts) <= CFG.SIMULTANEO;
  }
  private dirH = (l: Luchador) => ((l.ent & B.DER) ? 1 : 0) - ((l.ent & B.IZQ) ? 1 : 0);
  private dirV = (l: Luchador) => ((l.ent & B.ARR) ? 1 : 0) - ((l.ent & B.ABA) ? 1 : 0);
  private recienPulsado = (l: Luchador, b: number) => (l.ent & b) !== 0 && (l.prev & b) === 0;

  /* ---------- Estado ---------- */

  pj(l: Luchador): PjU { return this.pjs[l.idx]; }
  golpeDe(l: Luchador): Golpe | null { return l.golpe ? this.pj(l).def.golpes[l.golpe] : null; }

  private cambiar(l: Luchador, e: IdEstado): void {
    l.estado = e; l.t = 0; l.invulIni = 0; l.invulFin = 0;
    if (e !== "ataque") l.golpe = null;
  }

  invulnerable(l: Luchador): boolean {
    if (FUERA_DE_JUEGO.has(l.estado) || l.invul > 0) return true;
    if (l.invulFin <= 0) return false;
    const t = l.estado === "ataque" ? l.golpeT : l.t;
    return t >= l.invulIni && t <= l.invulFin;
  }

  private enSuelo = (l: Luchador) => l.suelo >= 0;

  private aterrizarReset(l: Luchador): void {
    l.saltosUsados = 0; l.paredUsada = false; l.esquivaAireUsada = false; l.caidaRapida = false;
  }

  private esquivar(l: Luchador, estado: IdEstado, ini: number, fin: number): void {
    l.esquivasSeguidas = this.tick - l.ultimaEsquiva <= CFG.FATIGA_VENTANA ? l.esquivasSeguidas + 1 : 0;
    l.ultimaEsquiva = this.tick;
    this.cambiar(l, estado);
    const recorte = CFG.FATIGA_PASO * l.esquivasSeguidas;
    l.invulIni = ini;
    l.invulFin = Math.max(ini + CFG.FATIGA_MIN - 1, fin - recorte);
    this.evento("esquiva", l.x, l.y, l.idx);
  }

  private iniciarGolpe(l: Luchador, id: IdGolpe, ex = false): void {
    const g = this.pj(l).def.golpes[id];
    this.cambiar(l, "ataque");
    l.golpe = id; l.golpeN++; l.golpeT = 0; l.carga = 0; l.acerto = false; l.ex = ex; l.golpeados = [];
    l.invul = 0;
    if (g.invulnerable) { l.invulIni = g.invulnerable[0]; l.invulFin = g.invulnerable[1]; }
  }

  /* ---------- Acciones ---------- */

  private especialPorDireccion(l: Luchador): IdGolpe {
    const h = this.dirH(l), v = this.dirV(l);
    if (v > 0) return "esp_arriba";
    if (v < 0) return "esp_abajo";
    if (h !== 0) { l.dir = h as 1 | -1; return "esp_lado"; }
    return "esp_neutral";
  }

  /* Definitiva, especial potenciado y especial: comunes al suelo y al aire. Devuelve true si empezó algo. */
  private accionesDeMedidor(l: Luchador): boolean {
    if (l.medidor >= CFG.SEGMENTO * 3 && this.juntos(l, B.FUE, B.ESP, B.DEF)) {
      this.consumir(l, B.FUE, B.ESP, B.DEF);
      l.medidor -= CFG.SEGMENTO * 3;
      this.iniciarGolpe(l, "definitiva");
      this.congelado = CFG.DEFINITIVA_PAUSA;
      this.evento("definitiva", l.x, l.y - this.pj(l).h / 2, l.idx);
      return true;
    }
    if (l.medidor >= CFG.SEGMENTO && this.juntos(l, B.FUE, B.ESP)) {
      this.consumir(l, B.FUE, B.ESP);
      l.medidor -= CFG.SEGMENTO;
      this.iniciarGolpe(l, this.especialPorDireccion(l), true);
      return true;
    }
    if (this.pulsado(l, B.ESP)) {
      this.consumir(l, B.ESP);
      this.iniciarGolpe(l, this.especialPorDireccion(l));
      return true;
    }
    return false;
  }

  private accionSuelo(l: Luchador): boolean {
    const h = this.dirH(l), v = this.dirV(l);
    if (this.accionesDeMedidor(l)) return true;
    if (this.pulsado(l, B.FUE)) {
      this.consumir(l, B.FUE);
      if (v > 0) this.iniciarGolpe(l, "fuerte_arriba");
      else if (v < 0) this.iniciarGolpe(l, "fuerte_abajo");
      else { if (h !== 0) l.dir = h as 1 | -1; this.iniciarGolpe(l, "fuerte_adelante"); }
      return true;
    }
    if (this.pulsado(l, B.ATQ)) {
      this.consumir(l, B.ATQ);
      if (l.estado === "correr") this.iniciarGolpe(l, "carrera");
      else if (v > 0) this.iniciarGolpe(l, "arriba");
      else if (v < 0) this.iniciarGolpe(l, "abajo");
      else if (h !== 0) { l.dir = h as 1 | -1; this.iniciarGolpe(l, "adelante"); }
      else this.iniciarGolpe(l, "jab");
      return true;
    }
    if (this.pulsado(l, B.SAL)) {
      this.consumir(l, B.SAL);
      this.cambiar(l, "presalto");
      l.saltoMantenido = true;
      return true;
    }
    if (this.pulsado(l, B.DEF)) {
      this.consumir(l, B.DEF);
      if (h !== 0) {
        this.esquivar(l, "rodar", CFG.RODAR_INI, CFG.RODAR_FIN);
        l.vx = Math.round((h * this.pj(l).rodar) / CFG.RODAR_TOTAL);
      } else if (v < 0) {
        this.esquivar(l, "esquiva", CFG.ESQUIVA_INI, CFG.ESQUIVA_FIN);
        l.vx = 0;
      } else {
        this.cambiar(l, "parada");
      }
      return true;
    }
    return false;
  }

  private accionAire(l: Luchador): boolean {
    const p = this.pj(l), h = this.dirH(l), v = this.dirV(l);
    if (this.accionesDeMedidor(l)) return true;
    if (this.pulsado(l, B.ATQ) || this.pulsado(l, B.FUE)) {
      this.consumir(l, B.ATQ, B.FUE);
      if (v > 0) this.iniciarGolpe(l, "arriba_aire");
      else if (v < 0) this.iniciarGolpe(l, "abajo_aire");
      else if (h === l.dir) this.iniciarGolpe(l, "adelante_aire");
      else if (h === -l.dir) this.iniciarGolpe(l, "atras_aire");
      else this.iniciarGolpe(l, "n_aire");
      return true;
    }
    if (this.pulsado(l, B.SAL)) {
      const pc = paredCercana(l.x, l.y, p.w, p.h, this.plats);
      if (pc !== 0 && !l.paredUsada && h !== pc) {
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
    if (this.pulsado(l, B.DEF) && !l.esquivaAireUsada) {
      this.consumir(l, B.DEF);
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
    if (l.atravesar > 0) l.atravesar--;
    this.logica(l);
    this.fisica(l);
  }

  private logica(l: Luchador): void {
    const p = this.pj(l), h = this.dirH(l), v = this.dirV(l);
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
        if (h !== 0) {
          l.dir = h as 1 | -1;
          this.cambiar(l, l.toqueDoble ? "correr" : "caminar");
        } else if (v < 0 && !enPasable) this.cambiar(l, "agachado");
        return;
      case "caminar":
        if (this.accionSuelo(l) || bajar()) return;
        if (h === 0) { this.cambiar(l, "quieto"); return; }
        if (v < 0 && !enPasable) { this.cambiar(l, "agachado"); return; }
        l.dir = h as 1 | -1;
        if (l.toqueDoble) { this.cambiar(l, "correr"); return; }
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
        if (l.t >= CFG.RODAR_TOTAL) { l.vx = 0; this.cambiar(l, "quieto"); }
        return;
      case "esquiva":
        l.vx = 0;
        if (l.t >= CFG.ESQUIVA_TOTAL) this.cambiar(l, "quieto");
        return;
      case "parada":
        l.vx = acercar(l.vx, 0, p.friccion);
        if (l.t >= CFG.PARADA_TOTAL) this.cambiar(l, "quieto");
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
          if (this.pulsado(l, B.ATQ)) { this.consumir(l, B.ATQ); this.iniciarGolpe(l, "levantarse"); l.invulIni = 1; l.invulFin = 8; return; }
          if (h !== 0) { this.esquivar(l, "rodar", 1, CFG.RODAR_FIN); l.vx = Math.round((h * p.rodar) / CFG.RODAR_TOTAL); return; }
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
      case "esquivaAire":
        if (l.t === CFG.ESQUIVA_AIRE_MOV) { l.vx = l.vx >> 1; l.vy = l.vy >> 1; }
        if (l.t >= CFG.ESQUIVA_AIRE_TOTAL) this.cambiar(l, "aire");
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

  private ultimoActivo(g: Golpe): number { return g.cajas.reduce((m, c) => Math.max(m, c.fin), 0); }

  private logicaGolpe(l: Luchador): void {
    const p = this.pj(l), g = this.golpeDe(l);
    if (!g) { this.cambiar(l, "quieto"); return; }
    // carga del golpe fuerte
    if (g.carga && l.golpeT === g.carga.t && (l.ent & B.FUE) && l.carga < g.carga.max) l.carga++;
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
    // cancelación con medidor: Defensa + Ataque en la recuperación de un golpe que acertó
    if (l.acerto && t > this.ultimoActivo(g) && l.medidor >= CFG.SEGMENTO && this.juntos(l, B.DEF, B.ATQ)) {
      this.consumir(l, B.DEF, B.ATQ);
      l.medidor -= CFG.SEGMENTO;
      this.evento("cancelacion", l.x, l.y - p.h / 2, l.idx);
      this.cambiar(l, this.enSuelo(l) ? "quieto" : "aire");
      return;
    }
    for (const im of g.impulsos ?? []) {
      if (im.t !== t) continue;
      if (im.vx !== undefined) l.vx = aU(im.vx) * l.dir;
      if (im.vy !== undefined) { l.vy = aU(im.vy); if (im.vy < 0) l.suelo = -1; }
    }
    if (g.proyectil && g.proyectil.t === t) this.lanzarProyectil(l, g);
    if (this.enSuelo(l)) { if (!g.sinFriccion) l.vx = acercar(l.vx, 0, p.friccion); }
    else this.controlAire(l, p.velAire, p.accAire >> 1);
    if (t >= g.total) {
      if (this.enSuelo(l)) this.cambiar(l, "quieto");
      else this.cambiar(l, g.indefenso ? "indefenso" : "aire");
    }
  }

  /* ---------- Física ---------- */

  private fisica(l: Luchador): void {
    const p = this.pj(l);
    if (l.estado === "reaparicion") return;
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

  /* Choque de un personaje que sale girando: tech si pulsó Defensa a tiempo, rebote si va rápido, o queda tumbado */
  private chocar(l: Luchador, sup: "suelo" | "pared" | "techo", vel: number): void {
    if (this.tick - l.ultimaDef <= CFG.TECH_VENTANA) {
      l.ultimaDef = NUNCA;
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

  private lanzarProyectil(l: Luchador, g: Golpe): void {
    const d = g.proyectil!.def;
    const mult = l.ex ? CFG.EX_DANO : 1;
    this.proyectiles.push({
      id: this.sigProyectil++, dueno: l.idx, equipo: l.equipo,
      x: l.x + aU(d.x) * l.dir, y: l.y + aU(d.y), vx: aU(d.vx) * l.dir, vy: aU(d.vy ?? 0), g: aU(d.gravedad ?? 0),
      w: aU(d.w), h: aU(d.h), vida: d.vida,
      dano: Math.round(d.dano * mult), angulo: d.angulo, base: d.base * (l.ex ? CFG.EX_RETROCESO : 1), escala: d.escala, fuerza: d.fuerza + (l.ex ? 2 : 0),
      dir: l.dir,
    });
  }

  private moverProyectiles(): void {
    const lim = this.cfg.escenario.limites;
    this.proyectiles = this.proyectiles.filter((p) => {
      p.vy += p.g; p.x += p.vx; p.y += p.vy; p.vida--;
      if (p.vida <= 0) return false;
      if (p.x < aU(lim.izq) || p.x > aU(lim.der) || p.y > aU(lim.aba) || p.y < aU(lim.arr)) return false;
      for (const s of this.plats) if (s.solida && p.x > s.x1 && p.x < s.x2 && p.y > s.y1 && p.y < s.y2) return false;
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
        out.push({ a, c, x1, y1, x2: x1 + w, y2: y1 + aU(c.h), dano: Math.round(c.dano * mult), mult: a.ex ? CFG.EX_RETROCESO : 1, aereo: !!g.aereo });
      }
    }
    return out;
  }

  cuerpo(l: Luchador): [number, number, number, number] {
    const p = this.pj(l);
    const h = l.estado === "agachado" ? Math.round(p.h * 0.65) : l.estado === "tumbado" ? Math.round(p.h * 0.4) : p.h;
    return [l.x - (p.w >> 1), l.y - h, l.x + (p.w >> 1), l.y];
  }

  private combate(): void {
    let activas = this.cajasActivas();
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

    // 3. Detectar todos los impactos (se aplican después, a la vez)
    const impactos: Impacto[] = [];
    for (const A of activas) {
      for (const d of this.luchadores) {
        if (!this.rival(A.a, d) || this.invulnerable(d)) continue;
        const clave = A.c.grupo * 8 + d.idx;
        if (A.a.golpeados.includes(clave) || impactos.some((im) => im.a === A.a && im.d === d)) continue;
        const [x1, y1, x2, y2] = this.cuerpo(d);
        if (!solapan(A, { x1, y1, x2, y2 })) continue;
        impactos.push({ a: A.a, p: null, d, dano: A.dano, c: A.c, dir: A.a.dir, mult: A.mult, clave });
      }
    }
    for (const p of P) {
      if (destruidos.has(p.id)) continue;
      for (const d of this.luchadores) {
        if (!this.rival({ idx: p.dueno, equipo: p.equipo }, d) || this.invulnerable(d)) continue;
        const [x1, y1, x2, y2] = this.cuerpo(d);
        if (!solapan(cajaP(p), { x1, y1, x2, y2 })) continue;
        impactos.push({ a: null, p, d, dano: p.dano, c: p, dir: p.dir, mult: 1, clave: 0 });
        destruidos.add(p.id);
        break;
      }
    }

    // 4. Aplicar, rival por rival
    for (const d of this.luchadores) {
      const suyos = impactos.filter((im) => im.d === d);
      if (!suyos.length) continue;
      if (d.estado === "parada" && d.t >= CFG.PARADA_INI && d.t <= CFG.PARADA_FIN) {
        this.parar(d, suyos, destruidos);
        continue;
      }
      this.recibir(d, suyos);
    }
    this.proyectiles = this.proyectiles.filter((p) => !destruidos.has(p.id));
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
        im.p.vx = -im.p.vx; im.p.dir = -im.p.dir as 1 | -1; im.p.dueno = d.idx; im.p.equipo = d.equipo; im.p.vida += 30;
        this.evento("parada", im.p.x, im.p.y, d.idx, 1, im.p.id);
      }
    }
  }

  private retroceso(c: { base: number; escala: number }, porcentaje: number, d: Luchador, mult: number): number {
    return (c.base + c.escala * porcentaje * CFG.RETROCESO_PORCENTAJE) * this.pj(d).def.mRetroceso * CFG.RETROCESO_ESCALA_PANTALLA * mult;
  }

  private recibir(d: Luchador, suyos: Impacto[]): void {
    const total = suyos.reduce((s, im) => s + im.dano, 0);
    d.porcentaje = Math.min(999, d.porcentaje + total);
    let fuerte = suyos[0], vel = -1;
    for (const im of suyos) {
      const v = this.retroceso(im.c, d.porcentaje, d, im.mult);
      if (v > vel) { vel = v; fuerte = im; }
    }
    const pausa = Math.min(CFG.PAUSA_MAX, CFG.PAUSA_BASE + Math.floor(total * CFG.PAUSA_DANO)) + (fuerte.c.pausaExtra ?? 0);
    const ang = fuerte.dir === 1 ? fuerte.c.angulo : 180 - fuerte.c.angulo;
    this.cambiar(d, "aturdido");
    d.pausa = pausa;
    d.lanzar = { vel, ang };
    d.aturdido = Math.max(1, Math.round(vel * CFG.ATURDIMIENTO));
    d.volteo = vel >= CFG.VOLTEO;
    d.vx = 0; d.vy = 0; d.ix = 0; d.iy = 0;
    const autor = fuerte.a ? fuerte.a.idx : fuerte.p!.dueno;
    d.ultimoGolpeador = autor; d.tickGolpe = this.tick;
    d.medidor = Math.min(CFG.MEDIDOR_MAX, d.medidor + Math.round(total * CFG.MEDIDOR_RECIBIR));
    for (const im of suyos) {
      const a = im.a ?? this.luchadores[im.p!.dueno];
      a.medidor = Math.min(CFG.MEDIDOR_MAX, a.medidor + Math.round(im.dano * CFG.MEDIDOR_HACER));
      if (im.a) { im.a.acerto = true; im.a.golpeados.push(im.clave); im.a.pausa = Math.max(im.a.pausa, pausa); }
    }
    // al recibir un golpe recupera saltos, salto en pared y esquiva aérea, como en Rivals
    this.aterrizarReset(d);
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
