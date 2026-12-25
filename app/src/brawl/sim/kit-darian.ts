/* Brawl: el kit de Darian Veyr, el que no se deja digerir (docs/brawl/darian-kit.md, aprobado el 25-dic-2026). Va en su
   propio archivo y se registra solo en KITS al importarse (lo importa datos/personajes/darian.ts).
   - Los dientes de Desgarro: le crece uno cada 4 s, hasta cuatro. Con dientes, los tajos de Desgarro (los golpes
     cortantes sin proyectil) hacen un 6 % más por diente.
   - Diente arrojadizo (esp_neutral): arranca un diente y lo lanza como un cuchillo; sin dientes no sale.
   - Golpe Cauterizante (esp_lado): un tajo de fuego (calor) con espera de 5,5 s; el golpeado no recupera porcentaje
     durante 5 s (lo que otro le quite, vuelve).
   - Zarpazo de carne (esp_arriba): el muñón se estira hacia arriba y adelante; si alcanza algo sólido, tira de él
     (como la escalada de Torvrena, pero más corto: pesa mucho). Si no, solo un tirón.
   - «Sujétalo, yo lo abro» (esp_abajo): se planta en guardia del 3 al 22. Si un rival le pega de cerca, el muñón lo
     sujeta (no recibe nada) y Desgarro lo abre de un tajo (esp_k_abre). Si nadie le pega, se queda vendido.
   - Injerto del Dominio (pasiva): con 100 % o más, se cura un 1 % cada 50 ticks, salvo durante los 5 s siguientes a
     recibir fuego. Mientras cura, el pelo plateado (cura).
   - Demasiado Terco (pasiva): una vez por vida, el primer golpe que lo mandaría fuera no lo lanza; aguanta en el sitio
     con la Barrera (1,5 s de armadura, el pelo plateado) y, mientras, no puede rodar hacia atrás.
   - Duro (pasiva): los golpes flojos (lanzamiento de menos de 5 px por tick) lo empujan un 25 % menos.
   - En equipos: cuando un compañero golpea a un rival pegado a él, Darian le da un tajo (esp_k_reaccion), tres veces
     por vida.
   - Abrir el núcleo (definitiva): los tentáculos sujetan a los rivales cercanos (fotograma 16) y el tajo de fauces los
     abre (46).
   Los efectos que deja en un rival van en sus recursos con el prefijo d (dCaut: ticks sin curar; dCautP: el porcentaje
   que no puede bajar). */
import type { Partida } from "./partida.ts";
import type { Luchador } from "./tipos.ts";
import { CFG, U } from "./cfg.ts";
import { cos1024, sin1024 } from "./mates.ts";
import { KITS } from "./kits.ts";
import type { Kit } from "./kits.ts";

export const DARIAN_CFG = {
  dientes: 4, crece: 240, porDiente: 0.06,          // dientes como mucho, ticks para que crezca uno, daño extra por diente
  suelta: 15,                                       // fotograma del Diente arrojadizo en que sale el diente
  cauEspera: 330, cauSinCurar: 300,                 // Golpe Cauterizante: espera y ticks sin curar al golpeado
  injerto: { desde: 100, cada: 50, fuego: 300 },     // cura un 1 % cada 50 ticks con 100 % o más; 5 s sin curar tras el fuego
  barrera: 90,                                      // Demasiado Terco: ticks de armadura
  duro: { bajo: 5, mult: 0.75 },                    // Duro: lanzamientos flojos un 25 % menos
  contra: { ini: 3, fin: 22, alcance: 70, sujeta: 16 },   // la guardia de «Sujétalo»: ventana, alcance (px) y pausa del sujetado
  reaccion: { usos: 3, alcance: 50 },
  zarpazo: { t: 8, largo: 110 },
  nucleo: { sujeta: 16, abre: 46, radio: 110, dano: 22 },
} as const;

const vivo = (l: Luchador) => l.estado !== "ko" && l.estado !== "fuera" && l.estado !== "reaparicion";
function rivales(p: Partida, l: Luchador): Luchador[] {
  return p.luchadores.filter((o) => o !== l && (p.cfg.fuegoAmigo || o.equipo !== l.equipo) && vivo(o));
}
const libre = (l: Luchador) => l.estado === "quieto" || l.estado === "caminar" || l.estado === "agachado" || l.estado === "correr";

/* ¿El lanzamiento que acaba de recibir lo sacaría del escenario? Sigue el impulso (que frena solo) y la gravedad sin
   plataformas hasta que el impulso se acaba */
export function seriaKO(p: Partida, d: Luchador): boolean {
  if (!d.lanzar) return false;
  const lim = p.cfg.escenario.limites, def = p.pj(d).def;
  const v = d.lanzar.vel * U;
  let ix = (cos1024(d.lanzar.ang) * v) / 1024, iy = -(sin1024(d.lanzar.ang) * v) / 1024, vy = 0, x = d.x, y = d.y;
  for (let t = 0; t < 240; t++) {
    const m = Math.hypot(ix, iy);
    if (m <= CFG.FRENADO) return false;
    const n = m - CFG.FRENADO;
    ix = (ix * n) / m; iy = (iy * n) / m;
    vy = Math.min(vy + def.gravedad * U, def.caidaMax * U);
    x += ix; y += iy + vy;
    if (x < lim.izq * U || x > lim.der * U || y < lim.arr * U || y > lim.aba * U) return true;
  }
  return false;
}

const DARIAN: Kit = {
  especial(_p, l, id) {
    const R = l.recursos;
    if (id === "esp_neutral") { if ((R.dientes ?? 0) <= 0) return null; }
    if (id === "esp_lado") { if ((R.cauT ?? 0) > 0) return null; R.cauT = DARIAN_CFG.cauEspera; }
    if (id === "esp_abajo" && l.suelo < 0) return null;
    return id;
  },

  cadaTick(p, l) {
    const R = l.recursos;
    // los dientes crecen
    if ((R.dientes ?? 0) < DARIAN_CFG.dientes && ++R.dT >= DARIAN_CFG.crece) { R.dT = 0; R.dientes++; }
    if (R.cauT > 0) R.cauT--;
    if (R.fuegoT > 0) R.fuegoT--;
    // Injerto del Dominio
    R.cura = 0;
    if (l.porcentaje >= DARIAN_CFG.injerto.desde && !R.fuegoT && !(R.dCaut > 0)) {
      R.cura = 1;
      if (++R.injT >= DARIAN_CFG.injerto.cada) { R.injT = 0; l.porcentaje--; }
    } else R.injT = 0;
    // la Barrera de Demasiado Terco: no puede rodar hacia atrás
    if (R.barrera > 0) {
      R.barrera--;
      if (l.estado === "rodar" && l.vx !== 0 && Math.sign(l.vx) !== l.dir) l.vx = 0;
    }
    // el contraataque: el muñón ya lo sujetó; Desgarro lo abre
    if (R.contra) {
      R.contra = 0;
      const a = p.luchadores[R.contraA - 1];
      if (a) l.dir = a.x >= l.x ? 1 : -1;
      p.forzarGolpe(l, "esp_k_abre");
    }
    // los rivales cauterizados no recuperan porcentaje
    for (const d of p.luchadores) {
      const DR = d.recursos;
      if (!(DR.dCaut > 0) || DR.dCautDe !== l.idx + 1) continue;
      DR.dCaut--;
      if (d.porcentaje < (DR.dCautP ?? 0)) d.porcentaje = DR.dCautP;
      else DR.dCautP = d.porcentaje;
    }
    // en equipos, «Sujétalo, yo lo abro»: un compañero golpea a un rival pegado a él
    if (R.reacT > 0) R.reacT--;
    if ((R.reac ?? 0) > 0 && !R.reacT && libre(l)) {
      for (const o of rivales(p, l)) {
        const g = o.ultimoGolpeador;
        if (g < 0 || g === l.idx || p.tick - o.tickGolpe > 1 || p.luchadores[g].equipo !== l.equipo) continue;
        if (Math.abs(o.x - l.x) > DARIAN_CFG.reaccion.alcance * U || Math.abs(o.y - l.y) > DARIAN_CFG.reaccion.alcance * U) continue;
        R.reac--; R.reacT = 30;
        l.dir = o.x >= l.x ? 1 : -1;
        p.forzarGolpe(l, "esp_k_reaccion");
        break;
      }
    }
  },

  tick(p, l, id, _g, t) {
    const R = l.recursos;
    if (id === "esp_neutral" && t === DARIAN_CFG.suelta && R.dientes > 0) {
      R.dientes--;
      p.lanzarDesde(l, { w: 8, h: 5, vx: 8.5, vida: 40, x: 24, y: -50, dano: 6, angulo: 30, base: 4.5, escala: 0.35, fuerza: 2, tipo: "perforante", tag: "diente" });
    }
    if (id === "esp_arriba" && t === DARIAN_CFG.zarpazo.t) {
      // el muñón busca algo sólido arriba y delante; si lo alcanza, tira de él
      const ox = l.x, oy = l.y - Math.round(p.pj(l).h * 0.8);
      for (const ang of [60, 40, 80, 90]) {
        for (let s = 12 * U; s <= DARIAN_CFG.zarpazo.largo * U; s += 4 * U) {
          const x = ox + Math.round((l.dir * cos1024(ang) * s) / 1024), y = oy - Math.round((sin1024(ang) * s) / 1024);
          if (p.puntoAncla(x, y, 8 * U)) { l.ancla = [x, y]; p.emitirEvento("enganche", x, y, l.idx, 1); return; }
        }
      }
      l.vy = Math.min(l.vy, -5.5 * U); l.suelo = -1;
    }
    if (id === "definitiva") {
      const cfg = DARIAN_CFG.nucleo;
      if (t === cfg.sujeta) {
        R.ultA = 0;
        for (const d of rivales(p, l)) {
          if (Math.abs(d.x - l.x) > cfg.radio * U || Math.abs(d.y - l.y) > 70 * U || p.invulnerable(d)) continue;
          R.ultA |= 1 << d.idx;
          d.vx = 0; d.vy = 0; d.ix = 0; d.iy = 0; d.pausa = cfg.abre - cfg.sujeta + 2;
          p.emitirEvento("enganche", d.x, d.y - 20 * U, l.idx, 0, d.idx);
        }
      }
      if (t === cfg.abre) {
        for (const d of p.luchadores) {
          if (!(R.ultA & (1 << d.idx))) continue;
          d.pausa = 0;
          p.golpear(l, d, { dano: cfg.dano, angulo: 50, base: 9, escala: 1.1 });
          p.emitirEvento("choque", d.x, d.y - 30 * U, l.idx, cfg.dano);
        }
        R.ultA = 0;
      }
    }
  },

  // los dientes desgarran (los tajos de Desgarro, no el diente lanzado) y el Golpe Cauterizante no deja curarse
  modDano(p, a, d, dano, pr) {
    if (pr) return dano;
    const g = p.golpeDe(a);
    if (a.golpe === "esp_lado") { d.recursos.dCaut = DARIAN_CFG.cauSinCurar; d.recursos.dCautDe = a.idx + 1; d.recursos.dCautP = 0; }
    if (g?.tipo === "cortante" || g?.tipo === "calor") return dano * (1 + DARIAN_CFG.porDiente * (a.recursos.dientes ?? 0));
    return dano;
  },

  // el fuego corta el Injerto
  resistencia(_p, d, tipo) {
    if (tipo === "calor") d.recursos.fuegoT = DARIAN_CFG.injerto.fuego;
    return 1;
  },

  // la Barrera aguanta; el contraataque se come el golpe del rival que está cerca
  armadura(_p, d) { return (d.recursos.barrera ?? 0) > 0; },
  esquivaGolpe(p, d) {
    if (d.estado !== "ataque" || d.golpe !== "esp_abajo" || d.golpeT < DARIAN_CFG.contra.ini || d.golpeT > DARIAN_CFG.contra.fin) return false;
    const a = p.rivalMasCercano(d);
    if (!a || Math.abs(a.x - d.x) > DARIAN_CFG.contra.alcance * U || Math.abs(a.y - d.y) > 60 * U) return false;
    d.recursos.contra = 1; d.recursos.contraA = a.idx + 1;
    a.pausa = Math.max(a.pausa, DARIAN_CFG.contra.sujeta); a.vx = 0;
    return true;
  },

  alRecibir(p, d) {
    const R = d.recursos, L = d.lanzar;
    if (!L) return;
    // Duro
    if (L.vel < DARIAN_CFG.duro.bajo) { L.vel *= DARIAN_CFG.duro.mult; d.aturdido = Math.max(1, Math.round(L.vel * CFG.ATURDIMIENTO)); }
    // Demasiado Terco
    if (R.terco && seriaKO(p, d)) {
      R.terco = 0; R.barrera = DARIAN_CFG.barrera;
      d.lanzar = { vel: Math.min(L.vel, 2), ang: L.ang };
      d.aturdido = 8; d.volteo = false;
      p.emitirEvento("armadura", d.x, d.y - 34 * U, d.idx);
    }
  },
};

KITS.darian = DARIAN;
