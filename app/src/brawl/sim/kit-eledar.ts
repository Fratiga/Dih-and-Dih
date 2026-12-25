/* Brawl: el kit de Eledar, el que juega con las cartas que le tocan (docs/juego-de-pelea.md, «Eledar»; kit aprobado el
   24-dic-2026). Va en su propio archivo y se registra solo en KITS al importarse (lo importa datos/personajes/eledar.ts).
   - La tirada: cinco cartas de los Arcanos Menores en la mano (recursos m0..m4; m0 es la de arriba), sacadas con el azar
     de la partida. Cada carta es palo * 16 + rango: palo 1 Bastos, 2 Copas, 3 Oros, 4 Espadas; rango 1-10 y las figuras
     11 Sota, 12 Caballo, 13 Reina, 14 Rey. Los especiales gastan la de arriba; la carta gastada vuelve a la mano a los
     4 s (por el fondo). Con la mano vacía, el especial sale con una carta en blanco.
   - El palo decide el efecto: Bastos quema (1 % cada medio segundo, tres veces) y trae al zorro; Copas frena (la figura
     lo deja clavado); Oros le baja a Eledar la mitad del daño que hace; Espadas empuja más (la figura atraviesa).
     Las figuras pegan un 40 % más.
   - Lanzar carta (esp_neutral): la carta sale en el fotograma 14 de la animación.
   - Carta roja (esp_lado): cae a media distancia y estalla un momento después en un círculo. Con el zorro a su lado,
     en su lugar, Fuego fatuo: el zorro corre y estalla en llamas (más daño cuantas más cartas de bastos tenga).
   - Paso brumoso (esp_arriba): la recuperación; con una carta de espadas arriba, un trueno donde estaba.
   - Mulligan (esp_abajo): rehace la mano entera. Afortunado (la burla): tres veces por vida manda la de arriba al fondo.
   - Zorro de los destinos: el siguiente golpe que recibe hace la mitad de daño y el zorro se va.
   - Toque vampírico (agarre especial): le baja a Eledar el porcentaje.
   - Los trucos (decisión del usuario, 25-dic-2026): con Medio en vez de Ligero, los especiales no gastan carta y sacan
     sus trucos. ↓↘→ + Medio, Rayo de escarcha: un rayo de hielo recto que frena. ←↙↓↘→ + Medio, Crear fogata: una
     hoguera en el suelo, delante, que quema a quien la pisa durante dos segundos.
   - La Estrella (definitiva): una estrella cae sobre cada rival y rehace la mano con cinco figuras.
   Los efectos que deja en un rival van en sus recursos con el prefijo e (eArde, eFrio, eClavado, eDe). */
import type { Partida } from "./partida.ts";
import type { Luchador, TipoDano } from "./tipos.ts";
import { U } from "./cfg.ts";
import { siguienteAzar } from "./mates.ts";
import { B } from "./tipos.ts";
import { KITS } from "./kits.ts";
import type { Kit } from "./kits.ts";

export const ELEDAR_CFG = {
  mano: 5, vuelve: 240,                    // cartas en la mano; ticks hasta que una carta gastada vuelve
  suelta: 14,                              // fotograma de Lanzar carta en que sale la carta
  figura: 1.4,                             // daño extra de las figuras
  arde: 90, ardeCada: 30,                  // Bastos: ticks quemando y cada cuánto quita 1 %
  frio: 60, clavado: 30,                   // Copas: ticks frenado (y clavado con figura)
  roja: { vuelo: 16, mecha: 20, distancia: 70, radio: 30, dano: 9 },
  trueno: { radio: 34, dano: 6 },
  suerte: 3,
  escarcha: { suelta: 9 },
  fogata: { suelta: 12, distancia: 44, dura: 120, cada: 30, radio: 13, dano: 3 },
} as const;

export type Palo = 1 | 2 | 3 | 4;
export const paloDe = (c: number): Palo | 0 => (c >> 4) as Palo | 0;
export const rangoDe = (c: number) => c & 15;
export const esFigura = (c: number) => rangoDe(c) >= 11;
const TIPO: Record<number, TipoDano | undefined> = { 1: "calor", 2: "agua" };

function sacar(p: Partida, figura = false): number {
  const palo = 1 + Math.floor(siguienteAzar(p.azar) * 4);
  const rango = figura ? 11 + Math.floor(siguienteAzar(p.azar) * 4) : 1 + Math.floor(siguienteAzar(p.azar) * 14);
  return palo * 16 + rango;
}
const mano = (l: Luchador): number[] => [0, 1, 2, 3, 4].map((i) => l.recursos[`m${i}`] ?? 0);
function ponerMano(l: Luchador, cs: number[]): void { for (let i = 0; i < ELEDAR_CFG.mano; i++) l.recursos[`m${i}`] = cs[i] ?? 0; }
export function rehacerMano(p: Partida, l: Luchador, figuras = false): void {
  ponerMano(l, [0, 1, 2, 3, 4].map(() => sacar(p, figuras)));
  for (let i = 0; i < ELEDAR_CFG.mano; i++) l.recursos[`r${i}`] = 0;
}
/* Gasta la carta de arriba: las demás suben y la gastada volverá por el fondo. Devuelve la carta (0: en blanco) */
export function usarCarta(l: Luchador): number {
  const cs = mano(l), c = cs[0];
  if (!c) return 0;
  ponerMano(l, [...cs.slice(1), 0]);
  for (let i = 0; i < ELEDAR_CFG.mano; i++) if (!l.recursos[`r${i}`]) { l.recursos[`r${i}`] = ELEDAR_CFG.vuelve; break; }
  if (paloDe(c) === 1) l.recursos.zorro = 1;   // Zorro de los destinos
  return c;
}
const cartasDeBastos = (l: Luchador) => mano(l).filter((c) => paloDe(c) === 1).length;

/* El efecto del palo sobre el rival d (a: Eledar; dano: lo que le hizo) */
function efectoPalo(a: Luchador, d: Luchador, c: number, dano: number): void {
  const palo = paloDe(c), fig = esFigura(c);
  if (palo === 1) { d.recursos.eArde = ELEDAR_CFG.arde; d.recursos.eDe = a.idx + 1; }
  if (palo === 2) { d.recursos.eFrio = ELEDAR_CFG.frio; d.recursos.eDe = a.idx + 1; if (fig) d.recursos.eClavado = ELEDAR_CFG.clavado; }
  if (palo === 3) a.porcentaje = Math.max(0, a.porcentaje - Math.round(dano / 2));
}

/* La carta lanzada (Lanzar carta): recta y rápida desde la mano; el palo cambia su tipo, su empuje y si atraviesa */
function lanzarCarta(p: Partida, l: Luchador, c: number): void {
  const palo = paloDe(c), fig = esFigura(c), k = fig ? ELEDAR_CFG.figura : 1;
  const dano = c ? Math.round(5 * k) : 1;
  p.lanzarDesde(l, {
    w: 8, h: 6, vx: 8, vida: 45, x: 26, y: -47, dano, angulo: 35,
    base: c ? (palo === 4 ? 6.5 : 4) : 1, escala: palo === 4 ? 0.5 : 0.3, fuerza: 2,
    perfora: palo === 4 && fig, tipo: TIPO[palo], tag: `carta:${c}`,
  });
}

function rivales(p: Partida, l: Luchador): Luchador[] {
  return p.luchadores.filter((o) => o !== l && (p.cfg.fuegoAmigo || o.equipo !== l.equipo) && o.estado !== "ko" && o.estado !== "fuera");
}

const ELEDAR: Kit = {
  especial(_p, l, id) {
    const R = l.recursos;
    // con Medio, los trucos: no gastan carta
    if (l.botonEspecial === B.MED && id === "esp_neutral") return "esp_k_escarcha";
    if (l.botonEspecial === B.MED && id === "esp_lado") return l.suelo < 0 ? null : "esp_k_fogata";
    if (id === "esp_lado") {
      if (R.zorro) return "esp_k_fuego";
      if (l.suelo < 0 || R.roja) return null;
    }
    return id;
  },

  cadaTick(p, l) {
    const R = l.recursos;
    if (!R.lista) { rehacerMano(p, l); R.lista = 1; }
    // las cartas gastadas vuelven a la mano, por el fondo
    for (let i = 0; i < ELEDAR_CFG.mano; i++) {
      if (R[`r${i}`] > 0 && --R[`r${i}`] === 0) {
        const cs = mano(l), hueco = cs.indexOf(0);
        if (hueco >= 0) { cs[hueco] = sacar(p); ponerMano(l, cs); }
      }
    }
    // la Carta roja: vuela, espera y estalla
    if (R.roja && --R.rojaT <= 0) {
      R.roja = 0;
      const c = R.rojaC, fig = esFigura(c), cfg = ELEDAR_CFG.roja;
      const dano = Math.round(cfg.dano * (fig ? ELEDAR_CFG.figura : 1));
      for (const d of rivales(p, l)) {
        if (Math.abs(d.x - R.rojaX) > cfg.radio * U || Math.abs(d.y - R.rojaY) > 44 * U) continue;
        p.golpear(l, d, { dano, angulo: 75, base: paloDe(c) === 4 ? 7.5 : 5.5, escala: 0.5 });
        efectoPalo(l, d, c, dano);
      }
      p.emitirEvento("choque", R.rojaX, R.rojaY - 10 * U, l.idx, dano);
    }
    // la fogata: quema a quien esté dentro, cada medio segundo
    if (R.fogT > 0) {
      R.fogT--;
      const cfg = ELEDAR_CFG.fogata;
      if (R.fogT % cfg.cada === cfg.cada - 1) for (const d of rivales(p, l)) {
        if (Math.abs(d.x - R.fogX) > cfg.radio * U || Math.abs(d.y - R.fogY) > 20 * U) continue;
        p.golpear(l, d, { dano: cfg.dano, angulo: 80, base: 3.5, escala: 0.15 });
        d.recursos.eArde = ELEDAR_CFG.arde; d.recursos.eDe = l.idx + 1;
      }
    }
    // los efectos de sus cartas sobre los rivales: quemar y frenar
    for (const d of p.luchadores) {
      const DR = d.recursos;
      if (DR.eDe !== l.idx + 1) continue;
      if (DR.eArde > 0) {
        DR.eArde--;
        if (DR.eArde % ELEDAR_CFG.ardeCada === 0 && d.estado !== "ko" && d.estado !== "fuera") d.porcentaje = Math.min(999, d.porcentaje + 1);
      }
      if (DR.eClavado > 0) { DR.eClavado--; if (d.suelo >= 0) d.vx = 0; }
      else if (DR.eFrio > 0) { DR.eFrio--; if (d.suelo >= 0) d.vx = Math.round(d.vx * 0.55); }
    }
  },

  tick(p, l, id, g, t) {
    const R = l.recursos;
    if (id === "esp_neutral" && t === ELEDAR_CFG.suelta) lanzarCarta(p, l, usarCarta(l));
    if (id === "esp_lado" && t === 12) {
      const cfg = ELEDAR_CFG.roja;
      R.roja = 1; R.rojaC = usarCarta(l); R.rojaT = cfg.vuelo + cfg.mecha;
      R.rojaX = l.x + l.dir * cfg.distancia * U; R.rojaY = l.y; R.rojaDir = l.dir;
    }
    if (id === "esp_k_escarcha" && t === ELEDAR_CFG.escarcha.suelta) {
      p.lanzarDesde(l, { w: 12, h: 5, vx: 11, vida: 22, x: 22, y: -46, dano: 4, angulo: 30, base: 3, escala: 0.25, fuerza: 2, tipo: "agua", tag: "escarcha" });
    }
    if (id === "esp_k_fogata" && t === ELEDAR_CFG.fogata.suelta) {
      R.fogT = ELEDAR_CFG.fogata.dura; R.fogX = l.x + l.dir * ELEDAR_CFG.fogata.distancia * U; R.fogY = l.y;
      p.emitirEvento("recoger", R.fogX, R.fogY - 6 * U, l.idx);
    }
    if (id === "esp_k_fuego" && t === 10) {
      R.zorro = 0;
      p.lanzarDesde(l, { w: 14, h: 10, vx: 5.5, vida: 60, x: 12, y: -8, dano: 4 + 2 * cartasDeBastos(l), angulo: 55, base: 5.5, escala: 0.5, fuerza: 3, tipo: "calor", tag: "zorro" });
    }
    if (id === "esp_arriba" && t === 6) {
      const c = mano(l)[0];
      if (paloDe(c) === 4) {
        usarCarta(l);
        const dano = Math.round(ELEDAR_CFG.trueno.dano * (esFigura(c) ? ELEDAR_CFG.figura : 1));
        for (const d of rivales(p, l)) {
          if (Math.abs(d.x - l.x) > ELEDAR_CFG.trueno.radio * U || Math.abs(d.y - l.y) > 50 * U) continue;
          p.golpear(l, d, { dano, angulo: 60, base: 5.5, escala: 0.5 });
        }
        p.emitirEvento("choque", l.x, l.y - 30 * U, l.idx, dano);
      }
    }
    if (id === "esp_abajo" && t === 36) { rehacerMano(p, l); p.emitirEvento("recoger", l.x, l.y - 40 * U, l.idx); }
    if (id === "burla" && t === 34 && (R.suerte ?? 0) > 0) {
      R.suerte--;
      const cs = mano(l);
      if (cs[0]) { ponerMano(l, [...cs.slice(1).filter((c) => c), cs[0], ...cs.slice(1).filter((c) => !c)]); }
      p.emitirEvento("recoger", l.x, l.y - 40 * U, l.idx);
    }
    if (id === "agarre_especial" && t === (g.lanzamiento?.t ?? 0)) l.porcentaje = Math.max(0, l.porcentaje - 4);
    if (id === "definitiva") {
      if (t === 40) for (const d of rivales(p, l)) { p.golpear(l, d, { dano: 14, angulo: 80, base: 7.5, escala: 0.95 }); p.emitirEvento("choque", d.x, d.y - 30 * U, l.idx, 14); }
      if (t === 70) rehacerMano(p, l, true);
    }
  },

  // el palo de la carta lanzada actúa al acertar
  modDano(_p, a, d, dano, pr) {
    if (pr?.tag?.startsWith("carta:")) efectoPalo(a, d, Number(pr.tag.slice(6)), dano);
    if (pr?.tag === "escarcha") { d.recursos.eFrio = ELEDAR_CFG.frio; d.recursos.eDe = a.idx + 1; }
    return dano;
  },

  // Zorro de los destinos: se come la mitad del siguiente golpe
  modRecibido(_p, d) { return { dano: d.recursos.zorro ? 0.5 : 1 }; },
  alRecibir(p, d) {
    if (d.recursos.zorro) { d.recursos.zorro = 0; p.emitirEvento("armadura", d.x, d.y - 30 * U, d.idx); }
  },
};

KITS.eledar = ELEDAR;
