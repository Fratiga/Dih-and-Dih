/* Brawl: el kit de Ryn Feycrown, la que da las órdenes (docs/brawl/ryn-kit.md). Va en su propio archivo y se registra
   solo en KITS al importarse (lo importa datos/personajes/ryn.ts).
   - Inspiración bárdica (insp, 5): la gastan las órdenes potenciadas (hechas con Fuerte). Se recupera tocando el laúd
     un segundo entero sin que la interrumpan (la burla) y acertando una orden normal.
   - Orden imperiosa (esp_lado, ←→): una palabra con alcance medio delante de ella. La dirección que mantengas cuando
     la suelta (tick 16) elige la orden: hacia ella «¡Ven!» (lo acerca), hacia delante «¡Fuera!» (lo empuja lejos), abajo
     «¡Al suelo!» (lo tumba) y sin dirección «¡Alto!» (lo deja quieto). La guardia la resiste. La potenciada (Fuerte)
     gasta una Inspiración y dura o empuja más; nunca gasta medidor.
   - Burla cruel (esp_neutral, ↓↘→): el insulto que vuela. Quien lo recibe hace menos daño y empuja menos con su
     siguiente golpe contra ella (5 s).
   - Paso feérico (esp_arriba, ↓↑): desaparece y aparece donde mantengas, con un instante de invulnerabilidad. Al llegar,
     el efecto de su estación (la de su paleta): otoño encanta al rival cercano, invierno lo asusta y lo aparta,
     primavera trae consigo a un aliado cercano y verano estalla en fuego.
   - La pequeña cabaña (esp_abajo, ↓·↓): una cúpula de 2 s que para los golpes y los proyectiles y no deja entrar a
     nadie. Desde dentro no puede atacar (se rompe si ataca o si sale). Una vez cada 10 s.
   - Persona encantadora (agarre especial): el agarrado queda encantado 4 s; su siguiente golpe contra ella no sale.
   - Ballesta (←↙↓↘→): 2 virotes por vida; sin virotes, clic.
   - Ascendencia feérica: los encantamientos de los demás le durarían la mitad. Todavía no hay ninguno en el elenco.
   - Manto de majestad (definitiva): 8 s en que cada orden sale más rápida, potenciada y gratis, y quien está encantado
     por ella la obedece aunque se cubra. Al activarla, el Manto de inspiración da a ella y a sus aliados un escudo que
     absorbe 10 de daño y un 15 % más de velocidad al andar y correr. */
import type { Partida } from "./partida.ts";
import type { IdGolpe, Luchador } from "./tipos.ts";
import { B } from "./tipos.ts";
import { CFG, U } from "./cfg.ts";
import { KITS } from "./kits.ts";
import type { Kit } from "./kits.ts";

export const RYN_CFG = {
  inspMax: 5,
  ordenT: 16, ordenMantoT: 9,          // tick en que sale la palabra
  ordenAlcance: 120,                   // píxeles por delante
  ordenDano: 2,
  alto: 40, altoPot: 70,               // ticks quieto
  ven: 5, venPot: 5.6,               // fuerza del tirón hacia ella
  fuera: 9, fueraPot: 11.5,
  encantado: 240,                      // Persona encantadora
  encantadoOtono: 120,                 // el Paso feérico en otoño
  burlado: 300, burlaMult: 0.6,        // Burla cruel: su siguiente golpe contra ella, al 60 %
  cabana: 120, cabanaRadio: 30, cabanaRecarga: 600,
  paso: 84, pasoT: 8,                  // distancia y tick del Paso feérico
  efectoRadio: 44,                     // alcance del efecto de la estación al llegar
  tocar: 60,                           // ticks de laúd para una Inspiración
  manto: 480, escudo: 10, velocidad: 0.15,
} as const;

/* Las órdenes, por su código en recursos.orden */
export const ORDENES = ["", "¡Ven!", "¡Fuera!", "¡Al suelo!", "¡Alto!"] as const;
const VEN = 1, FUERA = 2, SUELO = 3, ALTO = 4;

const ORDEN = new Set<IdGolpe>(["esp_lado", "esp_lado_aire", "esp_k_orden_manto"]);
const vivo = (l: Luchador) => l.estado !== "ko" && l.estado !== "fuera" && l.estado !== "reaparicion";

/* ¿Este golpe del rival es un ataque? (para el encantamiento: «su siguiente golpe contra ella no sale») */
const ATACA = (p: Partida, l: Luchador) => { const g = p.golpeDe(l); return !!g && (g.cajas.length > 0 || !!g.proyectil || !!g.proyectiles || !!g.agarre); };

/* Dirección mantenida, relativa a hacia dónde mira: f 1 delante, -1 atrás; v 1 arriba, -1 abajo */
function mantenida(l: Luchador): { f: number; v: number; h: number } {
  const h = ((l.ent & B.DER) ? 1 : 0) - ((l.ent & B.IZQ) ? 1 : 0), v = ((l.ent & B.ARR) ? 1 : 0) - ((l.ent & B.ABA) ? 1 : 0);
  return { f: h * l.dir, v, h };
}

function ponerEstado(v: Luchador, e: Luchador["estado"]): void {
  v.estado = e; v.t = 0; v.golpe = null; v.invulIni = 0; v.invulFin = 0;
}

/* La palabra: elige la orden por la dirección mantenida y se la aplica al rival que tenga delante */
function darOrden(p: Partida, l: Luchador): void {
  const R = l.recursos, { f, v } = mantenida(l);
  const orden = v < 0 ? SUELO : f < 0 ? VEN : f > 0 ? FUERA : ALTO;
  R.orden = orden;
  const pot = R.potenciada === 1;
  const r = p.rivalDelante(l, RYN_CFG.ordenAlcance * U);
  if (!r || p.invulnerable(r)) return;
  const obedece = R.manto > 0 && R.encantado === r.idx + 1 && R.encantadoT > 0;
  if ((r.estado === "guardia" || r.estado === "guardiaRota") && !obedece) {
    p.emitirEvento("bloqueo", r.x, r.y - 30 * U, l.idx, 0, r.idx);
    return;
  }
  const d = RYN_CFG.ordenDano;
  if (orden === FUERA) p.golpear(l, r, { dano: d, angulo: 25, base: pot ? RYN_CFG.fueraPot : RYN_CFG.fuera, escala: 0.3 });
  else if (orden === VEN) p.golpear(l, r, { dano: d, angulo: 180, base: pot ? RYN_CFG.venPot : RYN_CFG.ven, escala: 0 });
  else if (orden === ALTO) {
    p.golpear(l, r, { dano: d, angulo: 0, base: 0, escala: 0 });
    r.aturdido = pot ? RYN_CFG.altoPot : RYN_CFG.alto;
  } else {
    // ¡Al suelo!: en el suelo lo tumba; en el aire lo baja de golpe
    if (r.suelo >= 0) {
      p.golpear(l, r, { dano: d, angulo: 0, base: 0, escala: 0 });
      r.lanzar = null; r.aturdido = 0; r.volteo = false;
      ponerEstado(r, "tumbado");
      if (pot) r.t = -30;   // la potenciada lo deja medio segundo más en el suelo
    } else p.golpear(l, r, { dano: d, angulo: 270, base: pot ? 8 : 6, escala: 0.1 });
  }
  if (!pot) R.insp = Math.min(RYN_CFG.inspMax, R.insp + 1);
}

/* El Paso feérico: aparece donde mantengas (arriba si no mantienes nada), sin meterse en lo sólido */
function pasoFeerico(p: Partida, l: Luchador): void {
  const { h, v } = mantenida(l);
  let dx = h, dy = v;
  if (dx === 0 && dy === 0) dy = 1;
  if (dy < 0 && l.suelo >= 0) dy = 0;
  if (dx === 0 && dy === 0) return;
  const k = dx !== 0 && dy !== 0 ? 0.71 : 1, dist = RYN_CFG.paso * U * k, alto = p.pj(l).h;
  const ox = l.x, oy = l.y;
  let x = ox + Math.round(dx * dist), y = oy - Math.round(dy * dist);
  // si cae dentro de algo sólido, retrocede hacia el origen
  for (let i = 0; i < 24 && (p.puntoSolido(x, y - 2 * U) || p.puntoSolido(x, y - (alto >> 1))); i++) {
    x = Math.round(x + (ox - x) / 6); y = Math.round(y + (oy - y) / 6);
  }
  l.x = x; l.y = y;
  l.vx = 0; l.vy = 0; l.ix = 0; l.iy = 0;
  if (dy !== 0) l.suelo = -1;
  if (dx !== 0) l.dir = dx as 1 | -1;
  p.emitirEvento("esquiva", ox, oy, l.idx);
  p.emitirEvento("esquiva", x, y, l.idx, 1);
  efectoEstacion(p, l, ox, oy);
}

function efectoEstacion(p: Partida, l: Luchador, ox: number, oy: number): void {
  const R = l.recursos, rad = RYN_CFG.efectoRadio * U;
  const cerca = (o: Luchador, x: number, y: number) => vivo(o) && Math.abs(o.x - x) < rad && Math.abs(o.y - y) < rad;
  const rivales = p.luchadores.filter((o) => o.equipo !== l.equipo && cerca(o, l.x, l.y));
  switch (R.estacion) {
    case 0: {   // otoño: encanta al rival más cercano
      const r = rivales.sort((a, b) => Math.abs(a.x - l.x) - Math.abs(b.x - l.x))[0];
      if (r) { R.encantado = r.idx + 1; R.encantadoT = RYN_CFG.encantadoOtono; p.emitirEvento("estudio", r.x, r.y - 40 * U, l.idx, 2, r.idx); }
      break;
    }
    case 1:     // invierno: los asusta y los aparta
      for (const r of rivales) p.golpear(l, r, { dano: 1, angulo: 30, base: 7, escala: 0.1 });
      break;
    case 2: {   // primavera: trae consigo al aliado más cercano del sitio de donde salió
      const a = p.luchadores.find((o) => o !== l && o.equipo === l.equipo && cerca(o, ox, oy));
      if (a) { a.x = l.x - l.dir * 20 * U; a.y = l.y; a.vx = 0; a.vy = 0; a.ix = 0; a.iy = 0; a.suelo = -1; p.emitirEvento("esquiva", a.x, a.y, l.idx, 1); }
      break;
    }
    case 3:     // verano: estalla un poco de fuego
      for (const r of rivales) p.golpear(l, r, { dano: 5, angulo: 60, base: 5, escala: 0.25 });
      break;
  }
}

/* Manto de inspiración: el escudo de cada uno se guarda en recursos de Ryn (esc0..esc3) y se descuenta del daño que
   reciben (pp0..pp3: su porcentaje del tick anterior) */
function escudos(p: Partida, l: Luchador): void {
  const R = l.recursos;
  for (const o of p.luchadores) {
    const ke = `esc${o.idx}`, kp = `pp${o.idx}`;
    if ((R[ke] ?? 0) > 0 && vivo(o)) {
      const sube = o.porcentaje - (R[kp] ?? o.porcentaje);
      if (sube > 0) { const quita = Math.min(sube, R[ke]); o.porcentaje -= quita; R[ke] -= quita; }
      // un 15 % más de velocidad al andar y correr (empuja la posición, no la velocidad, para no tocar la física)
      if (R.manto > 0 && o.suelo >= 0 && (o.estado === "caminar" || o.estado === "correr")) o.x += Math.round(o.vx * RYN_CFG.velocidad);
    }
    if (!vivo(o)) R[ke] = 0;
    R[kp] = o.porcentaje;
  }
}

const RYN: Kit = {
  especial(p, l, id) {
    const R = l.recursos;
    if (id === "esp_k_ballesta") {
      if ((R.virotes ?? 0) <= 0) return "esp_k_clic";
      R.virotes--;
      return id;
    }
    if (ORDEN.has(id)) {
      if (R.manto > 0) { R.potenciada = 1; return "esp_k_orden_manto"; }
      // con Fuerte, la potenciada: gasta una Inspiración (sin Inspiración, sale la normal)
      if (l.botonEspecial === B.FUE && R.insp > 0) { R.insp--; R.potenciada = 1; }
      else R.potenciada = 0;
      return id;
    }
    if (id === "esp_abajo" && p.tick < (R.cabanaLista ?? 0)) return null;
    return id;
  },

  tick(p, l, id, _g, t) {
    const R = l.recursos;
    if (ORDEN.has(id)) {
      // las órdenes nunca gastan medidor (la potenciada gasta Inspiración): si salió como EX, se le devuelve
      if (t === 1 && l.ex) { l.ex = false; l.medidor = Math.min(CFG.MEDIDOR_MAX, l.medidor + CFG.SEGMENTO); }
      if (t === 1) R.orden = 0;
      if (t === (id === "esp_k_orden_manto" ? RYN_CFG.ordenMantoT : RYN_CFG.ordenT)) darOrden(p, l);
    }
    if (id === "esp_arriba" && t === RYN_CFG.pasoT) pasoFeerico(p, l);
    if (id === "esp_abajo" && t === 12) {
      R.cabana = RYN_CFG.cabana; R.cabX = l.x; R.cabY = l.y;
      R.cabanaLista = p.tick + RYN_CFG.cabanaRecarga;
    }
    if (id === "burla") {
      R.tocando = 1;
      if (t === RYN_CFG.tocar) { R.insp = Math.min(RYN_CFG.inspMax, R.insp + 1); p.emitirEvento("recoger", l.x, l.y - 50 * U, l.idx, 1); }
    }
    // Persona encantadora: le habla al oído y lo encanta
    if (id === "agarre_especial" && t === 14 && l.agarrado >= 0) {
      const v = p.luchadores[l.agarrado];
      R.encantado = v.idx + 1; R.encantadoT = RYN_CFG.encantado;
      p.emitirEvento("estudio", v.x, v.y - 40 * U, l.idx, 2, v.idx);
    }
    if (id === "definitiva" && t === 1) {
      R.manto = RYN_CFG.manto;
      for (const o of p.luchadores) if (o.equipo === l.equipo && vivo(o)) { R[`esc${o.idx}`] = RYN_CFG.escudo; R[`pp${o.idx}`] = o.porcentaje; }
    }
  },

  cadaTick(p, l) {
    const R = l.recursos;
    if (R.tocando && !(l.estado === "ataque" && l.golpe === "burla")) R.tocando = 0;
    if (R.manto > 0) R.manto--;
    escudos(p, l);
    if (R.burladoT > 0 && --R.burladoT === 0) R.burlado = 0;
    // el encantado: su siguiente golpe contra ella no sale
    if (R.encantadoT > 0) {
      const v = p.luchadores[R.encantado - 1];
      if (--R.encantadoT === 0 || !v || !vivo(v)) { R.encantado = 0; R.encantadoT = 0; }
      else if (v.estado === "ataque" && v.golpeT <= 3 && v.golpe !== "levantarse" && ATACA(p, v) && p.rivalMasCercano(v) === l) {
        p.acabarGolpe(v);
        R.encantado = 0; R.encantadoT = 0;
        p.emitirEvento("estudio", v.x, v.y - 40 * U, l.idx, 3, v.idx);
      }
    }
    // la cabaña: se rompe si sale o si ataca; para los proyectiles y echa a quien entre
    if (R.cabana > 0) {
      const rad = RYN_CFG.cabanaRadio * U;
      const ataca = l.estado === "ataque" && l.golpe !== "esp_abajo" && l.golpe !== "burla";
      if (--R.cabana === 0 || Math.abs(l.x - R.cabX) > rad || Math.abs(l.y - R.cabY) > rad || ataca || !vivo(l)) R.cabana = 0;
      else {
        p.proyectiles = p.proyectiles.filter((pr) => pr.equipo === l.equipo || Math.abs(pr.x - R.cabX) > rad + (pr.w >> 1) || pr.y < R.cabY - 2 * rad || pr.y > R.cabY + (pr.h >> 1));
        for (const o of p.luchadores) {
          if (o === l || o.equipo === l.equipo || !vivo(o)) continue;
          const sep = rad + (p.pj(o).w >> 1);
          if (Math.abs(o.x - R.cabX) < sep && Math.abs(o.y - R.cabY) < 2 * rad) {
            o.x = R.cabX + (o.x >= R.cabX ? sep : -sep);
            if (Math.sign(o.vx + o.ix) === Math.sign(R.cabX - o.x)) { o.vx = 0; o.ix = 0; }
          }
        }
      }
    }
  },

  // la cúpula se come los golpes enteros
  esquivaGolpe(_p, d) { return d.recursos.cabana > 0; },

  modDano(_p, a, d, dano, pr) {
    if (pr?.tag === "burla") { a.recursos.burlado = d.idx + 1; a.recursos.burladoT = RYN_CFG.burlado; }
    return dano;
  },

  // Burla cruel: el siguiente golpe del burlado contra ella hace menos daño y empuja menos
  modRecibido(_p, d, autor) {
    const R = d.recursos;
    if (autor && R.burladoT > 0 && R.burlado === autor.idx + 1) {
      R.burlado = 0; R.burladoT = 0;
      return { dano: RYN_CFG.burlaMult, retroceso: RYN_CFG.burlaMult };
    }
    return {};
  },
};

KITS.ryn = RYN;
