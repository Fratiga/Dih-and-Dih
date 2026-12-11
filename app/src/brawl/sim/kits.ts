/* Brawl: mecánicas propias de cada personaje (docs/juego-de-pelea.md, «Propuestas de kit»).
   Un kit no cambia las reglas comunes: decide si un especial puede salir, qué pasa en ciertos
   ticks de sus golpes, cuánto daño hace contra quién y si aguanta un golpe. Todo determinista. */
import type { Partida } from "./partida.ts";
import type { Golpe, IdGolpe, Luchador, Proyectil } from "./tipos.ts";
import { U } from "./cfg.ts";
import { cos1024, sin1024, siguienteAzar } from "./mates.ts";
import { B } from "./tipos.ts";

export interface Kit {
  /* Antes de empezar un especial: devuelve el golpe que sale de verdad, o null si no puede (sin recursos) */
  especial?(p: Partida, l: Luchador, id: IdGolpe): IdGolpe | null;
  /* En cada tick de un golpe propio, después de avanzarlo */
  tick?(p: Partida, l: Luchador, id: IdGolpe, g: Golpe, t: number): void;
  /* Daño de un golpe propio contra un rival concreto (pr: el proyectil, si lo fue) */
  modDano?(p: Partida, a: Luchador, d: Luchador, dano: number, pr: Proyectil | null): number;
  /* Al recibir un golpe: true si lo aguanta sin ser interrumpido */
  armadura?(p: Partida, d: Luchador): boolean;
  /* Al recibir un golpe: true si algo se lo come entero (un señuelo); no hay daño ni interrupción */
  esquivaGolpe?(p: Partida, d: Luchador): boolean;
  /* Golpe recibido por este luchador: multiplicadores de daño y de retroceso */
  modRecibido?(p: Partida, d: Luchador, autor: Luchador | null): { dano?: number; retroceso?: number };
  /* Después de recibir un golpe (pierde la postura, la marca que puso...) */
  alRecibir?(p: Partida, d: Luchador): void;
  /* Una vez por tick, con el luchador en juego */
  cadaTick?(p: Partida, l: Luchador): void;
  /* Postura propia en el suelo (la de tiro de Cassius): anda despacio, no corre ni se agacha y mira al rival */
  enPostura?(p: Partida, l: Luchador): boolean;
  /* Golpe normal en el suelo: devuelve otro golpe para ese botón (en la postura), o undefined para el de siempre */
  normal?(p: Partida, l: Luchador, boton: number, v: number): IdGolpe | undefined;
  /* Bloqueo sin dirección en el suelo: un golpe en lugar de la guardia (enfundar), o undefined para cubrirse */
  bloqueo?(p: Partida, l: Luchador): IdGolpe | undefined;
  /* ¿Puede salir la definitiva? (por ejemplo, hace falta munición) */
  puedeDefinitiva?(p: Partida, l: Luchador): boolean;
}

/* ---------- Torvrena: arpones, trampas, estudiar a la presa ---------- */

const TORVRENA: Kit = {
  especial(p, l, id) {
    if (id === "esp_neutral" || id === "esp_neutral_aire" || id === "esp_neutral_cadena") {
      // con alguien enganchado, el especial tira de la cadena
      if (p.enganchadosDe(l).length) return "esp_alt";
      if ((l.recursos.arpones ?? 0) <= 0) return null;
      l.recursos.arpones--;
      return id;
    }
    if (id === "esp_abajo_aire") {
      if ((l.recursos.trampas ?? 0) <= 0) return null;
      l.recursos.trampas--;
      return id;
    }
    if (id === "esp_abajo") {
      if (l.suelo < 0 || (l.recursos.trampas ?? 0) <= 0) return null;
      l.recursos.trampas--;
      return id;
    }
    return id;
  },

  tick(p, l, id, g, t) {
    // Estudiar desde arriba: casi se queda suspendida mientras mira
    if (id === "esp_lado_aire" && t < 28) l.vy = Math.min(l.vy, Math.round(0.4 * U));
    if (id === "esp_abajo_aire" && t === 10) p.lanzarTrampa(l, l.x + l.dir * 8 * U, l.y - 8 * U, 20);
    if ((id === "esp_lado" || id === "esp_lado_aire") && t === 12) {
      const presa = p.rivalDelante(l, 320 * U);
      if (presa) {
        p.ponerMarca(presa, "estudiado", l.idx, 600);
        p.emitir("estudio", presa.x, presa.y - 40 * U, l.idx, 0, presa.idx);
      }
    }
    if (id === "esp_abajo" && t === 14) p.colocarTrampa(l, l.x + l.dir * 22 * U, l.ex ? 0 : 30);
    if (id === "esp_alt" && t === 6) p.tirarCadenas(l, l.ex ? 1.4 : 1);
    if (id === "definitiva" && t === 38) p.tirarCadenas(l, 1.6);
    // Agarre + Especial: le clava un arpón con cadena antes de empujarlo (sin arpones, lo estudia)
    if (id === "agarre_especial" && t === (g.lanzamiento?.t ?? 0) && l.agarrado >= 0) {
      const presa = p.luchadores[l.agarrado];
      if ((l.recursos.arpones ?? 0) > 0) {
        l.recursos.arpones--;
        p.ponerMarca(presa, "enganchado", l.idx, 240);
        p.emitir("enganche", presa.x, presa.y - 30 * U, l.idx, 0, presa.idx);
      } else {
        p.ponerMarca(presa, "estudiado", l.idx, 600);
        p.emitir("estudio", presa.x, presa.y - 40 * U, l.idx, 0, presa.idx);
      }
    }
    if (id === "esp_arriba" && t === 8) {
      // Escalada: un arpón con cuerda hacia arriba y adelante; si se clava en algo sólido (o en el borde de arriba), tira de sí misma
      const ox = l.x, oy = l.y - Math.round(p.pj(l).h * 0.8);
      for (const ang of [55, 35, 75, 90]) {
        for (let s = 12 * U; s <= 160 * U; s += 4 * U) {
          const x = ox + Math.round((l.dir * cos1024(ang) * s) / 1024), y = oy - Math.round((sin1024(ang) * s) / 1024);
          if (p.puntoAncla(x, y, 8 * U)) {
            l.ancla = [x, y];
            p.emitir("enganche", x, y, l.idx, 1);
            return;
          }
        }
      }
      // sin nada donde clavarlo: el tirón de la cuerda al lanzarlo solo le da un impulso hacia arriba
      l.vy = -6.5 * U; l.suelo = -1;
    }
  },

  // Rematar a la bestia (+15 % contra rivales de 100 % o más) y la hachuela contra presas atrapadas (+20 %)
  modDano(p, _a, d, dano) {
    let m = 1;
    if (d.porcentaje >= 100) m *= 1.15;
    if (p.marca(d, "atrapado") || p.marca(d, "enganchado") || d.estado === "tumbado" || d.estado === "agarrado") m *= 1.2;
    return dano * m;
  },

  // Aguantar el impacto: dos veces por vida, un golpe recibido mientras ataca no la interrumpe
  armadura(_p, d) {
    if (d.estado !== "ataque" || (d.recursos.aguantar ?? 0) <= 0 || d.golpe?.startsWith("lanzar_")) return false;
    d.recursos.aguantar--;
    return true;
  },
};

export const KITS: Record<string, Kit> = { torvrena: TORVRENA };

/* ---------- Cassius: la ballesta, la postura de tiro, el coraje y la marca ----------
   docs/juego-de-pelea.md, «Cassius Coldgrave». Recursos: virotes (cargador de 5), coraje (0-1000), postura (1: ballesta
   fuera), mira (0-120: asentada a 120), panico (1: sin coraje, no puede desenfundar hasta recuperar un tercio), cefiro (1:
   el siguiente virote pega más), nivel (carga del último disparo), sinVirote (el agarre especial hizo clic), calma
   (tick de la partida desde el que puede recuperar coraje descansando).

   EL CORAJE (rediseño del 11-dic-2026). Es una reserva, no una transformación: empieza lleno y la ballesta lo gasta.
   Recuperarlo exige una decisión o una oportunidad, como el Focus de Happy Chaos, pero con su sentido: reunir valor.
   - Gasta: estar en la postura (1/tick; 3/tick con el rival encima), cargar (+2/tick), cada disparo (70), desenfundar
     (40) y cada golpe que recibe (100: el miedo).
   - Recupera: presumir (la burla, +300, un segundo quieto y vulnerable), acertar un virote (+50), marcar a un rival (+80)
     y descansar con la ballesta enfundada (+2/tick, solo si no le han pegado en 2 s y el rival está a más de 150 px).
   - Estados: alto (600 o más) normal; medio (300-599) la mira se asienta más despacio; bajo (1-299) se asienta muy
     despacio y no puede cargar más allá del nivel 1 (le tiembla el pulso); agotado (0) se le cae la ballesta y no puede
     desenfundar hasta recuperar un tercio. */
const POSTURA_GOLPES = new Set<IdGolpe>(["esp_lado", "esp_k_disparo", "esp_k_alto", "esp_k_recarga", "esp_abajo", "burla"]);
const CORAJE_MAX = 1000, CORAJE_PANICO = 333, CORAJE_ALTO = 600, CORAJE_BAJO = 300;
export const CORAJE = {
  postura: 1, pegado: 2, cargar: 2, disparo: 70, desenfundar: 40, golpe: 100,
  presumir: 300, acierto: 50, marca: 80, descanso: 2, calma: 120, lejos: 150,
} as const;
export const MIRA_MAX = 120;
/* la mira se asienta según el coraje: alto +3, medio +2, bajo +1 por tick */
const pasoMira = (c: number) => (c >= CORAJE_ALTO ? 3 : c >= CORAJE_BAJO ? 2 : 1);
export const RECARGA_INI = 8, RECARGA_CADA = 30;   // un virote cada medio segundo, tras echar mano al carcaj
export const NIVELES_CARGA = [30, 70];            // ticks de carga para el nivel 1 y el 2
const DANO_VIROTE = [6, 9, 14], VEL_VIROTE = [9, 11, 13], RETRO_VIROTE: [number, number][] = [[3.5, 0.25], [5, 0.45], [7.5, 0.8]];
const BOCA_BALLESTA: [number, number] = [30, -48];   // la punta del virote en la postura (píxeles desde los pies)
const BOCA_ALTA: [number, number] = [24, -66];        // apuntando en diagonal hacia arriba
const ANG_ALTO = 40;                                  // grados del disparo en diagonal
const cerca = (a: Luchador, b: Luchador, px: number) => Math.abs(a.x - b.x) < px * U && Math.abs(a.y - b.y) < 60 * U;
const nivelDe = (carga: number) => (carga >= NIVELES_CARGA[1] ? 2 : carga >= NIVELES_CARGA[0] ? 1 : 0);

/* Dispara un virote hacia el rival (marcado, si lo hay; si no, el más cercano). La mira sin asentar lo desvía. */
function disparar(p: Partida, l: Luchador, nivel: number, desde: [number, number], o: { exacto?: boolean; ang?: number; ayuda?: number; vida?: number } = {}): void {
  const R = l.recursos;
  if ((R.virotes ?? 0) <= 0) { p.emitirEvento("clic", l.x + l.dir * desde[0] * U, l.y + desde[1] * U, l.idx); return; }
  R.virotes--;
  const objetivo = p.luchadores.find((o2) => p.marca(o2, "cazado", l.idx)) ?? p.rivalMasCercano(l);
  let ang = o.ang ?? 0;
  if ((o.ang === undefined || o.ayuda) && objetivo) {
    const mx = l.x + l.dir * desde[0] * U, my = l.y + desde[1] * U;
    const tx = objetivo.x, ty = objetivo.y - Math.round(p.pj(objetivo).h * 0.55);
    const hacia = Math.round((Math.atan2(my - ty, (tx - mx) * l.dir) * 180) / Math.PI);
    // sin ángulo dado, apunta al rival (hasta 35°); con ángulo y ayuda, solo corrige un poco hacia él
    ang = o.ang === undefined ? Math.max(-35, Math.min(35, hacia)) : o.ang + Math.max(-o.ayuda!, Math.min(o.ayuda!, hacia - o.ang));
  }
  if (!o.exacto) ang += Math.round((1 - (R.mira ?? 0) / MIRA_MAX) * 10 * (siguienteAzar(p.azar) * 2 - 1));
  let dano = DANO_VIROTE[nivel];
  if (R.cefiro) { dano += 3; R.cefiro = 0; }
  const [base, escala] = RETRO_VIROTE[nivel];
  p.dispararVirote(l, { x: desde[0], y: desde[1], ang, vel: VEL_VIROTE[nivel], dano, base, escala, angulo: 30, perfora: nivel === 2, vida: o.vida });
  if (!o.exacto) R.coraje = Math.max(0, (R.coraje ?? 0) - CORAJE.disparo);   // la definitiva no gasta coraje
}

const CASSIUS: Kit = {
  enPostura: (_p, l) => (l.recursos.postura ?? 0) > 0,

  normal(_p, l, boton) {
    if (!l.recursos.postura) return undefined;
    // Ligero recarga, Medio dispara de frente, Fuerte en diagonal hacia arriba
    return boton === B.LIG ? "esp_k_recarga" : boton === B.MED ? "esp_k_disparo" : "esp_k_alto";
  },
  bloqueo: (_p, l) => (l.recursos.postura ? "esp_k_enfundar" : undefined),
  puedeDefinitiva: (_p, l) => (l.recursos.virotes ?? 0) > 0,

  especial(p, l, id) {
    const R = l.recursos, suelo = l.suelo >= 0;
    if (id === "esp_lado") {
      if (R.postura) return "esp_k_enfundar";
      if (R.panico) { p.emitirEvento("panico", l.x, l.y - 60 * U, l.idx); return null; }
      R.coraje = Math.max(0, (R.coraje ?? 0) - CORAJE.desenfundar);
      return id;
    }
    if (id === "esp_abajo") {
      if (!suelo) return null;
      if (!R.postura) return (R.virotes ?? 0) < 5 ? "esp_k_recarga" : null;
      if (l.medidor < 50) return null;   // a la banda hay que pagarle: medio segmento
      l.medidor -= 50;
      return id;
    }
    if ((id === "esp_k_tropezon" || id === "esp_k_cefiro") && !suelo) return null;
    return id;
  },

  cadaTick(p, l) {
    const R = l.recursos;
    // la postura solo sigue quieto, andando o con sus golpes de tiro
    if (R.postura && !(l.estado === "quieto" || l.estado === "caminar" || (l.estado === "ataque" && POSTURA_GOLPES.has(l.golpe!)))) R.postura = 0;
    const rival = p.rivalMasCercano(l);
    const pegado = !!rival && cerca(l, rival, 70);
    if (R.postura) {
      R.mira = rival && p.marca(rival, "cazado", l.idx) ? MIRA_MAX : Math.min(MIRA_MAX, (R.mira ?? 0) + pasoMira(R.coraje ?? 0));
      const cargando = l.estado === "ataque" && (l.golpe === "esp_k_disparo" || l.golpe === "esp_k_alto") && l.golpeT === 2;
      R.coraje = (R.coraje ?? 0) - (CORAJE.postura + (pegado ? CORAJE.pegado : 0) + (cargando ? CORAJE.cargar : 0));
      // con poco coraje no aguanta la carga llena: le tiembla el pulso y se queda en el nivel 1
      if (cargando && (R.coraje ?? 0) < CORAJE_BAJO && l.carga > NIVELES_CARGA[1] - 1) l.carga = NIVELES_CARGA[1] - 1;
      if (R.coraje <= 0) {
        R.coraje = 0; R.postura = 0; R.panico = 1;
        p.emitirEvento("panico", l.x, l.y - 60 * U, l.idx);
        if (l.estado !== "ataque" || POSTURA_GOLPES.has(l.golpe!)) p.forzarGolpe(l, "esp_k_cae");
      }
    } else {
      R.mira = 0;
      // descansar con la ballesta enfundada, lejos del rival y sin que le peguen: se recompone poco a poco
      const lejos = !rival || Math.abs(rival.x - l.x) > CORAJE.lejos * U || Math.abs(rival.y - l.y) > 90 * U;
      if (lejos && p.tick >= (R.calma ?? 0) && l.estado !== "aturdido") R.coraje = Math.min(CORAJE_MAX, (R.coraje ?? 0) + CORAJE.descanso);
    }
    if (R.panico && R.coraje >= CORAJE_PANICO) R.panico = 0;
  },

  tick(p, l, id, g, t) {
    const R = l.recursos;
    if (id === "esp_lado" && t === 5) { R.postura = 1; R.mira = 0; p.mirarAlRival(l); }
    if (id === "esp_k_enfundar" && t === 6) R.postura = 0;
    if (id === "esp_k_disparo" || id === "esp_k_alto") {
      if (t === 2) {
        // cargando el virote puede andar, despacio, sin dejar de mirar al rival
        const h = ((l.ent & B.DER) ? 1 : 0) - ((l.ent & B.IZQ) ? 1 : 0);
        l.vx = Math.round(h * p.pj(l).caminar * 0.4);
        p.mirarAlRival(l);
      } else l.vx = 0;
      if (t === 3) {
        R.nivel = nivelDe(l.carga); R.clic = (R.virotes ?? 0) <= 0 ? 1 : 0;
        // de frente o en diagonal hacia arriba: el virote sale hacia donde apunta la ballesta (la mira lo desvía si no
        // está asentada)
        if (id === "esp_k_disparo") disparar(p, l, R.nivel, BOCA_BALLESTA, { ang: 0, ayuda: R.sinAyuda ? 0 : 12 });   // sinAyuda: solo el diagnóstico (tests/diag-ayuda-cassius.ts)
        else disparar(p, l, R.nivel, BOCA_ALTA, { ang: ANG_ALTO });
      }
      // solo el disparo cargado del todo termina presumiendo (recuperación larga); el resto vuelve a la postura
      if (t === 14 && (R.nivel ?? 0) < 2) p.acabarGolpe(l);
    }
    // recarga virote a virote: uno cada medio segundo; cualquier acción la corta y se queda con los que ya metió
    if (id === "esp_k_recarga") {
      if (t > RECARGA_INI && (t - RECARGA_INI) % RECARGA_CADA === 0 && (R.virotes ?? 0) < 5) { R.virotes++; p.emitirEvento("recoger", l.x + l.dir * 10 * U, l.y - 40 * U, l.idx); }
      const otra = (l.ent & ~l.prev) & (B.MED | B.FUE | B.BLO | B.SAL | B.AGA | B.BUR);
      if (((R.virotes ?? 0) >= 5 && t > RECARGA_INI) || (otra && t > 4)) p.acabarGolpe(l);
    }
    if (id === "esp_abajo" && t === 2) p.ponerMarca(l, "cubierto", l.idx, 40);
    if (id === "esp_k_tropezon" && t === 6) {
      const v = l.botonEspecial === B.MED ? 5.6 : l.botonEspecial === B.LIG ? 3.4 : 4.5;
      l.vx = Math.round(v * U) * l.dir;
    }
    if (id === "esp_k_cefiro" && t === 14) R.cefiro = 1;
    if (id === "esp_lado_aire" && t === 6) { R.nivel = 0; disparar(p, l, 0, [14, -38], { ang: -40 }); R.coraje = Math.max(0, R.coraje + 20); }
    if (id === "antiaereo" && t === 9) { R.nivel = 0; disparar(p, l, 0, [4, -64], { ang: 80 }); }
    if (id === "definitiva" && [24, 30, 36, 42, 48].includes(t)) disparar(p, l, 1, [24, -48], { exacto: true, vida: 120 });
    if (id === "agarre_especial" && t === (g.lanzamiento?.t ?? 0) - 1) {
      if ((R.virotes ?? 0) > 0) { R.virotes--; R.sinVirote = 0; p.emitirEvento("virote", l.x + l.dir * 14 * U, l.y - 40 * U, l.idx, 11); }
      else { R.sinVirote = 1; p.emitirEvento("clic", l.x + l.dir * 14 * U, l.y - 40 * U, l.idx); }
    }
    if (id === "burla" && t === 58) R.coraje = Math.min(CORAJE_MAX, (R.coraje ?? 0) + CORAJE.presumir);
    if (id === "medio_abajo" && t === 10) {
      // patada de tierra: ciega un momento al que tiene delante
      const presa = p.rivalDelante(l, 40 * U);
      if (presa) p.ponerMarca(presa, "cegado", l.idx, 60);
    }
  },

  modDano(p, a, d, dano, pr) {
    if (a.golpe === "agarre_especial" && !pr && a.recursos.sinVirote) return 2;
    if (!pr?.virote) return dano;
    // acertar le da coraje (una oportunidad, no un regalo)
    a.recursos.coraje = Math.min(CORAJE_MAX, (a.recursos.coraje ?? 0) + CORAJE.acierto);
    let x = dano;
    if (p.marca(d, "cazado", a.idx)) x *= 1.3;            // Marca del cazador
    if (d.porcentaje >= 50) x += 1;                         // Asesino de colosos
    return x;
  },

  // Defensa ante ataques múltiples: dentro de un combo, cada golpe del mismo rival le hace menos; recargando, contragolpe
  modRecibido(p, d, autor) {
    const enCombo = !!autor && d.ultimoGolpeador === autor.idx && p.tick - d.tickGolpe < 60 && (d.estado === "aturdido" || d.pausa > 0);
    const recargando = d.estado === "ataque" && d.golpe === "esp_k_recarga";
    return { dano: enCombo ? 0.8 : 1, retroceso: recargando ? 1.3 : 1 };
  },

  alRecibir(p, d) {
    d.recursos.postura = 0;
    // el miedo: cada golpe le quita coraje, y durante 2 s no se puede recomponer descansando
    d.recursos.coraje = Math.max(0, (d.recursos.coraje ?? 0) - CORAJE.golpe);
    d.recursos.calma = p.tick + CORAJE.calma;
    // le pegan: se le va la concentración y la marca que tenía puesta se pierde
    for (const o of p.luchadores) o.marcas = o.marcas.filter((m) => !(m.tipo === "cazado" && m.de === d.idx));
  },

  // «¡Cúbreme!»: el de la banda que aparezca se come el golpe entero
  esquivaGolpe(p, d) {
    const m = p.marca(d, "cubierto");
    if (!m) return false;
    d.marcas = d.marcas.filter((x) => x !== m);
    return true;
  },
};

KITS.cassius = CASSIUS;
