/* Brawl: el kit de Laia, el ladrón cambiante (docs/brawl/laia-kit.md). Va en su propio archivo y se registra solo en
   KITS al importarse (lo importa datos/personajes/laia.ts).
   - Ataque furtivo: sus golpes hacen un 50 % más (y aturden un 30 % más) cuando el rival le da la espalda, está ocupado (atacando a otro o
     recuperándose de un golpe fallado), tiene un aliado de Laia pegado, está leído, o cuando sale de su escondite.
   - Ballesta de mano (esp_neutral): 4 virotes (recurso saetas); recupera uno cada 4 s. Antes era una honda.
   - Leer las intenciones (esp_lado): del tick 4 al 22, si le atacan, se aparta y aparece a la espalda de quien le atacó
     con una puñalada furtiva (esp_k_contra). Si nadie le ataca, el rival que tiene delante queda leído 4 s.
   - Esconderse (esp_abajo): casi invisible 4 s (6 s potenciado). Su primer golpe al salir es furtivo. Lo descubre recibir
     un golpe (el potenciado aguanta el primero), agarrar o que se acabe el tiempo.
   - Manos largas (Ligero con el rival agarrado): le roba medio segmento de medidor.
   - Forma ajena (Ligero y Medio con el rival agarrado): toma su forma 8 s; sus golpes normales y aéreos salen como los
     del rival (datos/personajes/laia.ts, FORMAS_LAIA). El aéreo empieza como el suyo y en el primer tick pasa a la copia
     (así no hace falta un gancho más en el motor).
   - Burla: imita la burla del rival más cercano, con su aspecto (si es uno de los que puede imitar; si no, la daga).
   - Esquiva asombrosa: una vez cada 8 s, el primer golpe que recibe le hace la mitad de daño y de retroceso.
   - Evasión: los golpes que no salen de una caja ni de un proyectil (ondas y estallidos de los kits) le hacen la mitad.
   - «Por la espalda» (definitiva): aparece detrás del rival leído (o del más cercano); todas sus puñaladas son furtivas. */
import type { Partida } from "./partida.ts";
import type { IdGolpe, Luchador } from "./tipos.ts";
import { B } from "./tipos.ts";
import { CFG, U } from "./cfg.ts";
import { KITS } from "./kits.ts";
import type { Kit } from "./kits.ts";

export const LAIA_CFG = {
  furtivo: 1.5,            // multiplicador del Ataque furtivo
  saetaRecarga: 240,       // ticks para recuperar un virote
  leer: [4, 22] as [number, number],   // ticks de Leer las intenciones en que contraataca
  leido: 240,              // ticks que dura un rival leído
  escondido: 240, escondidoEx: 360,
  robo: 50,                // medidor que roba Manos largas
  forma: 480,              // ticks de Forma ajena
  esquiva: 480,            // ticks entre dos Esquivas asombrosas
  aliado: 40,              // píxeles: un aliado de Laia así de cerca del rival hace furtivo el golpe
  aturde: 1.3,             // multiplicador del aturdimiento de un golpe furtivo
} as const;

/* Las formas que puede tomar: las da datos/personajes/laia.ts (FORMAS_LAIA, en el mismo orden) al cargarse, para no
   repetir aquí la lista ni importar los personajes desde el kit */
const FORMAS: string[] = [];
export function usarFormasLaia(ids: string[]): void { FORMAS.length = 0; FORMAS.push(...ids); }

/* ¿Es furtivo este golpe de a contra d? */
export function esFurtivo(p: Partida, a: Luchador, d: Luchador): boolean {
  const R = a.recursos;
  if (R.furtivo || R.defi) return true;
  if (R.leido === d.idx + 1 && R.leidoT > 0) return true;
  // de espaldas: el rival mira hacia el lado contrario de donde está Laia
  if (d.dir * (a.x - d.x) < 0) return true;
  // ocupado: atacando a otro o recuperándose de un golpe fallado
  if (d.estado === "ataque" && (d.falloPendiente > 0 || p.rivalMasCercano(d) !== a)) return true;
  // un aliado de Laia pegado al rival (partidas por equipos)
  return p.luchadores.some((o) => o !== a && o.equipo === a.equipo && o.estado !== "ko" && o.estado !== "fuera"
    && Math.abs(o.x - d.x) < LAIA_CFG.aliado * U && Math.abs(o.y - d.y) < 50 * U);
}

/* Lo pone a la espalda de r, mirándolo */
function aLaEspalda(p: Partida, l: Luchador, r: Luchador): void {
  const sep = ((p.pj(l).w + p.pj(r).w) >> 1) + 2 * U;
  l.x = r.x - r.dir * sep; l.y = r.y; l.suelo = r.suelo;
  l.vx = 0; l.vy = 0; l.ix = 0; l.iy = 0;
  l.dir = r.dir;
}

/* ¿Este golpe de Laia ataca? (para salir del escondite con un golpe furtivo) */
const ATACA = (p: Partida, l: Luchador) => { const g = p.golpeDe(l); return !!g && (g.cajas.length > 0 || !!g.proyectil); };

const LAIA: Kit = {
  especial(_p, l, id) {
    const R = l.recursos;
    if (id === "esp_neutral" || id === "esp_neutral_aire") {
      if ((R.saetas ?? 0) <= 0) return null;
      R.saetas--;
      l.recargas.push({ rec: "saetas", t: LAIA_CFG.saetaRecarga });
      return id;
    }
    if (id === "esp_abajo" && (R.escondido ?? 0) > 0) return null;
    return id;
  },

  cadaTick(p, l) {
    const R = l.recursos;
    // el golpe furtivo de este tick aturde más (el combate ya ha pasado: se alarga el aturdimiento que dejó)
    if (R.aturde) {
      const v = p.luchadores[R.aturde - 1];
      if (R.aturdeT === p.tick && v.estado === "aturdido" && v.tickGolpe === p.tick) v.aturdido = Math.round(v.aturdido * LAIA_CFG.aturde);
      R.aturde = 0;
    }
    if (R.zanca) {
      const v = p.luchadores[R.zanca - 1];
      if (R.zancaT === p.tick && v.tickGolpe === p.tick && v.suelo >= 0 && v.estado !== "ko" && v.estado !== "fuera") {
        v.lanzar = null; v.aturdido = 0; v.volteo = false;
        v.estado = "tumbado"; v.t = 0; v.golpe = null; v.invulIni = 0; v.invulFin = 0;
      }
      R.zanca = 0;
    }
    if (R.leidoT > 0 && --R.leidoT === 0) R.leido = 0;
    if (R.formaT > 0 && --R.formaT === 0) { R.forma = 0; p.emitirEvento("estudio", l.x, l.y - 40 * U, l.idx, 1); }
    if (R.escondido > 0) {
      R.escondido--;
      if (l.estado === "agarrando" || l.estado === "agarrado") R.escondido = 0;
    }
    if (R.leyendo && !(l.estado === "ataque" && l.golpe === "esp_lado")) R.leyendo = 0;
    if (R.defi && !(l.estado === "ataque" && l.golpe === "definitiva")) R.defi = 0;
    // el contraataque de Leer las intenciones: aparece a la espalda de quien le atacó
    if (R.contra) {
      R.contra = 0;
      const r = p.rivalMasCercano(l);
      if (r) {
        aLaEspalda(p, l, r);
        p.forzarGolpe(l, "esp_k_contra");
        R.furtivo = 1;
        p.emitirEvento("esquiva", l.x, l.y, l.idx);
      }
    }
  },

  tick(p, l, id, _g, t) {
    const R = l.recursos;
    // con la forma de un rival, sus aéreos: el de Laia pasa a la copia en el primer tick (antes de cualquier caja)
    if (t === 1 && R.forma > 0 && R.formaT > 0 && id.startsWith("aire_")) {
      const copia = `esp_k_f${R.forma}_${id}` as IdGolpe;
      if (p.pj(l).def.golpes[copia]) { p.forzarGolpe(l, copia); return; }
    }
    // la burla: a quién imita (el rival más cercano, si es una de sus formas)
    if (id === "burla" && t === 1) {
      // con la forma de otro, la burla le devuelve la suya (28-dic-2026, el usuario); si no, imita al rival más cercano
      if (R.forma > 0 && R.formaT > 0) { R.forma = 0; R.formaT = 0; R.burlaDe = 0; p.emitirEvento("estudio", l.x, l.y - 40 * U, l.idx, 1); }
      else { const r = p.rivalMasCercano(l); R.burlaDe = r ? FORMAS.indexOf(r.pj) + 1 : 0; }
    }
    // salir del escondite atacando: ese golpe es furtivo
    if (t === 1 && R.escondido > 0 && id !== "esp_abajo" && ATACA(p, l)) { R.escondido = 0; R.furtivo = 1; }
    if (id === "esp_abajo" && t === 10) {
      R.escondido = l.ex ? LAIA_CFG.escondidoEx : LAIA_CFG.escondido;
      R.escEx = l.ex ? 1 : 0;
      p.emitirEvento("esquiva", l.x, l.y, l.idx);
    }
    if (id === "esp_lado") {
      R.leyendo = t >= LAIA_CFG.leer[0] && t <= LAIA_CFG.leer[1] ? 1 : 0;
      if (t === LAIA_CFG.leer[1] + 1) {
        const r = p.rivalDelante(l, 320 * U);
        if (r) { R.leido = r.idx + 1; R.leidoT = LAIA_CFG.leido; p.emitirEvento("estudio", r.x, r.y - 40 * U, l.idx, 0, r.idx); }
      }
    }
    // Manos largas: le roba medidor al agarrado
    if (id === "agarre_ligero" && t === 6 && l.agarrado >= 0) {
      const v = p.luchadores[l.agarrado], robo = Math.min(LAIA_CFG.robo, v.medidor);
      v.medidor -= robo; l.medidor = Math.min(CFG.MEDIDOR_MAX, l.medidor + robo);
      p.emitirEvento("recoger", v.x, v.y - 40 * U, l.idx, robo, v.idx);
    }
    // Forma ajena: le toca la cara y toma su forma
    if (id === "agarre_especial" && t === 13 && l.agarrado >= 0) {
      const v = p.luchadores[l.agarrado], k = FORMAS.indexOf(v.pj);
      if (k >= 0) { R.forma = k + 1; R.formaT = LAIA_CFG.forma; }
      p.emitirEvento("estudio", v.x, v.y - 40 * U, l.idx, 0, v.idx);
    }
    // «Por la espalda»: desaparece y aparece detrás del rival leído (o del más cercano)
    if (id === "definitiva") {
      if (t === 1) R.defi = 1;
      if (t === 18) {
        const leido = R.leido ? p.luchadores[R.leido - 1] : null;
        const r = leido && leido.estado !== "ko" && leido.estado !== "fuera" ? leido : p.rivalMasCercano(l);
        if (r) aLaEspalda(p, l, r);
      }
    }
  },

  modDano(p, a, d, dano) {
    // la zancadilla (Medio corriendo): el rival en el suelo queda tumbado (en cadaTick, tras el combate)
    if (a.estado === "ataque" && a.golpe === "medio_carrera" && d.suelo >= 0) { a.recursos.zanca = d.idx + 1; a.recursos.zancaT = p.tick; }
    if (!esFurtivo(p, a, d)) return dano;
    a.recursos.furtivo = 0;
    a.recursos.aturde = d.idx + 1; a.recursos.aturdeT = p.tick;
    p.emitirEvento("estudio", d.x, d.y - 36 * U, a.idx, 1, d.idx);
    return dano * LAIA_CFG.furtivo;
  },

  esquivaGolpe(_p, d) {
    // Leer las intenciones: le atacaron en la ventana; se aparta y contraataca (en cadaTick, tras el combate)
    if (d.recursos.leyendo && d.estado === "ataque" && d.golpe === "esp_lado") { d.recursos.contra = 1; d.recursos.leyendo = 0; return true; }
    return false;
  },

  modRecibido(p, d, autor) {
    const R = d.recursos;
    let dano = 1, retroceso = 1;
    // Evasión: lo que no sale de una caja ni de un proyectil (ondas, estallidos) le hace la mitad
    if (!autor) dano *= 0.5;
    // Esquiva asombrosa: una vez cada 8 s, la mitad de daño y de retroceso
    if (p.tick >= (R.esquivaT ?? 0)) { R.esquivaT = p.tick + LAIA_CFG.esquiva; dano *= 0.5; retroceso *= 0.5; }
    return { dano, retroceso };
  },

  alRecibir(_p, d) {
    const R = d.recursos;
    // un golpe lo descubre (el escondite potenciado aguanta el primero)
    if (R.escondido > 0) { if (R.escEx) R.escEx = 0; else R.escondido = 0; }
    R.leyendo = 0;
  },

  normal(p, l, boton, v) {
    const R = l.recursos;
    if (!R.forma || R.formaT <= 0 || l.estado === "correr") return undefined;
    // con la forma de un rival, sus golpes normales (si ese rival tiene ese golpe)
    const id: IdGolpe = v > 0 ? (boton === B.LIG ? "ligero_arriba" : boton === B.MED ? "medio_arriba" : "antiaereo")
      : v < 0 ? (boton === B.LIG ? "ligero_abajo" : boton === B.MED ? "medio_abajo" : "fuerte_abajo")
      : boton === B.LIG ? "ligero" : boton === B.MED ? "medio" : "fuerte";
    const copia = `esp_k_f${R.forma}_${id}` as IdGolpe;
    return p.pj(l).def.golpes[copia] ? copia : undefined;
  },
};

KITS.laia = LAIA;
