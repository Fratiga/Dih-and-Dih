/* Brawl: IA básica para probar el combate sin otro jugador. La IA de verdad (tres niveles,
   por personaje) es la fase 5. Esta lee el estado de la partida y produce una Entrada por tick,
   igual que un mando: no hace nada que un jugador no pueda hacer. */
import type { Partida } from "../sim/partida.ts";
import { B } from "../sim/tipos.ts";
import type { Entrada, Luchador } from "../sim/tipos.ts";
import { U } from "../sim/cfg.ts";

export type NivelIA = 1 | 2 | 3;

const REACCION: Record<NivelIA, number> = { 1: 18, 2: 9, 3: 4 };      // ticks entre decisiones
const ACIERTO: Record<NivelIA, number> = { 1: 0.15, 2: 0.4, 3: 0.75 };  // probabilidad de parar, hacer tech o elegir bien

export class IABasica {
  private nivel: NivelIA;
  private espera = 0;
  private opcionAgarre = 0;
  private sostener: Entrada = 0;     // dirección que mantiene entre decisiones
  private pulsar: Entrada = 0;       // botones de este tick
  private soltarSalto = 0;
  private alterna = 0;

  constructor(nivel: NivelIA) { this.nivel = nivel; }

  decidir(p: Partida, idx: number): Entrada {
    const yo = p.luchadores[idx];
    if (yo.estado === "ko" || yo.estado === "fuera") return 0;
    this.pulsar = 0;
    const azar = Math.random;
    const principal = p.plats.find((s) => s.solida) ?? p.plats[0];
    const fuera = yo.x < principal.x1 - 4 * U || yo.x > principal.x2 + 4 * U || yo.y > principal.y1 + 2 * U;

    // reacciones inmediatas (no esperan a la próxima decisión)
    if (yo.estado === "aturdido") {
      const centro = (principal.x1 + principal.x2) >> 1;
      let e: Entrada = yo.x < centro ? B.DER : B.IZQ;
      e |= B.ARR;
      if (yo.volteo && yo.suelo < 0 && yo.y > principal.y1 - 30 * U && yo.vy + yo.iy > 0 && azar() < ACIERTO[this.nivel] * 0.5) e |= B.BLO;
      return e;
    }
    if (fuera && yo.estado !== "ataque" && yo.estado !== "indefenso") return this.recuperar(yo, principal, azar);
    if (yo.estado === "agarrando") {
      if (yo.t === 6) this.opcionAgarre = [B.DER, B.IZQ, B.ARR, B.ABA, B.LIG, B.MED, B.FUE, B.ESP, B.BLO][Math.floor(azar() * 9)];
      return yo.t === 7 ? this.opcionAgarre : 0;
    }
    if (yo.estado === "agarrado") return yo.t % 2 === 0 && azar() < ACIERTO[this.nivel] ? B.AGA : 0;

    if (--this.espera > 0) return this.salida();
    this.espera = REACCION[this.nivel] + Math.floor(azar() * 4);

    const rival = this.rivalCercano(p, yo);
    if (!rival) { this.sostener = 0; return this.salida(); }
    const dx = rival.x - yo.x, dy = rival.y - yo.y;
    const adx = Math.abs(dx);
    const hacia: Entrada = dx > 0 ? B.DER : B.IZQ;

    // parada si el rival está a punto de golpear cerca
    if (rival.estado === "ataque" && adx < 60 * U && Math.abs(dy) < 40 * U && yo.suelo >= 0 && azar() < ACIERTO[this.nivel] * 0.6) {
      this.sostener = 0; this.pulsar = B.BLO; this.espera = 6;
      return this.salida();
    }
    // Cassius (provisional hasta la CPU de la fase 5): de lejos desenfunda y dispara; recarga con el cargador vacío;
    // si se le echan encima, enfunda
    if (yo.pj === "cassius" && yo.suelo >= 0) {
      const R = yo.recursos;
      if (R.postura) {
        this.sostener = 0;
        // en la postura: Ligero recarga, Medio dispara de frente, Fuerte en diagonal hacia arriba
        if (adx < 60 * U) this.pulsar = B.BLO;
        else if ((R.virotes ?? 0) <= 0) this.pulsar = B.LIG;
        else this.pulsar = dy < -30 * U ? B.FUE : B.MED;
        return this.salida();
      }
      if (adx > 110 * U && !R.panico && azar() < 0.5) { this.sostener = 0; this.pulsar = B.ESP | hacia; return this.salida(); }
    }
    // atacar si está a tiro
    if (adx < 42 * U && Math.abs(dy) < 30 * U) {
      this.sostener = 0;
      const fuerte = rival.porcentaje > 90 && azar() < 0.5 + ACIERTO[this.nivel] * 0.3;
      const r = azar();
      this.pulsar = fuerte ? B.FUE : r < 0.45 ? B.LIG : r < 0.8 ? B.MED : B.AGA;
      if (rival.estado === "guardia" && azar() < ACIERTO[this.nivel]) this.pulsar = B.AGA;
      if (this.pulsar !== B.AGA && azar() < 0.4) this.pulsar |= hacia;
      if (yo.medidor >= 300 && azar() < 0.2) this.pulsar = B.FUE | B.ESP | B.MED;
      else if (yo.medidor >= 100 && azar() < 0.15) this.pulsar = B.FUE | B.ESP | hacia;
      return this.salida();
    }
    // rival encima: saltar y atacar hacia arriba
    if (dy < -40 * U && adx < 60 * U) {
      this.sostener = hacia;
      this.pulsar = yo.suelo >= 0 ? B.SAL : B.MED;
      if (yo.suelo >= 0) this.soltarSalto = 10;
      return this.salida();
    }
    // a distancia media: a veces un proyectil
    if (adx > 120 * U && azar() < 0.15) { this.sostener = 0; this.pulsar = B.ESP; return this.salida(); }
    // acercarse
    this.sostener = hacia;
    if (adx > 90 * U && yo.estado === "caminar" && azar() < 0.4) this.pulsar = hacia;   // doble toque: correr
    if (yo.suelo < 0 && azar() < 0.3) this.pulsar |= B.LIG;
    return this.salida();
  }

  private salida(): Entrada {
    let e = this.sostener | this.pulsar;
    if (this.soltarSalto > 0) { this.soltarSalto--; e |= B.SAL; }
    return e;
  }

  private rivalCercano(p: Partida, yo: Luchador): Luchador | null {
    let mejor: Luchador | null = null, dist = Infinity;
    for (const l of p.luchadores) {
      if (l === yo || l.estado === "ko" || l.estado === "fuera" || l.estado === "reaparicion") continue;
      if (!p.cfg.fuegoAmigo && l.equipo === yo.equipo) continue;
      const d = Math.abs(l.x - yo.x) + Math.abs(l.y - yo.y);
      if (d < dist) { dist = d; mejor = l; }
    }
    return mejor;
  }

  /* Volver al escenario: hacia el centro, salto en el aire, salto en pared y por último el especial hacia arriba */
  private recuperar(yo: Luchador, principal: { x1: number; x2: number; y1: number }, azar: () => number): Entrada {
    const centro = (principal.x1 + principal.x2) >> 1;
    let e: Entrada = yo.x < centro ? B.DER : B.IZQ;
    if (yo.estado === "reaparicion") return yo.t > 40 ? B.ABA : 0;
    const bajo = yo.y > principal.y1 - 10 * U;
    // los botones se sueltan un tick de cada dos para que cuenten como pulsaciones nuevas
    if (bajo && yo.vy > 0 && (this.alterna++ & 1) === 0) {
      if (!yo.paredUsada && azar() < 0.5) e = (e & ~(B.DER | B.IZQ)) | B.SAL;
      else if (yo.saltosUsados < 1) e |= B.SAL;
      // la Zancada de Cassius va hacia atrás: solo sirve de espaldas al escenario
      else if (yo.pj !== "cassius" || (yo.dir === 1) !== (yo.x < centro)) e |= B.ESP | B.ARR;
    }
    return e;
  }
}
