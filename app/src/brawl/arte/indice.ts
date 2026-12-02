/* Brawl: arte de cada personaje. Los que no tienen arte todavía se dibujan como figuras de prueba.
   Si existe arte/datos/<personaje>.json (lo guarda el editor aparte, tools/brawl-editor.cmd), manda sobre
   el arte por código: así lo que se dibuja y anima en el editor es lo que sale en el juego. */
import type { Golpe, Luchador } from "../sim/tipos.ts";
import * as torvrena from "./torvrena.ts";
import {
  CICLO_ANDAR, CICLO_CORRER, cazaCuerpo, cazaDetras, cazaEncima, dibujoAndar, dibujoCorrer, dibujoFrenar, dibujoGirar, dibujoReposo,
  dibujoCaza, dibujoFuerte, fuerteCuerpo, fuerteDetras, fuerteEncima, manoCaza, usarArpones, usarPaleta,
} from "./torvrena-fuerte.ts";
import type { Concepto } from "./torvrena-fuerte.ts";
import { ARRANCA, ATRAPADA, concepto, dibujoRepertorio } from "./torvrena-repertorio.ts";
import { arteDeEsqueleto } from "./esqueleto.ts";
import type { ArteDatos } from "./esqueleto.ts";

export interface ArtePersonaje {
  ANCHO: number; ALTO: number; OX: number; OY: number;
  dibujar(g: CanvasRenderingContext2D, l: Luchador, golpe: Golpe | null, tick: number, paleta: number): void;
  retrato(g: CanvasRenderingContext2D, paleta: number, tick: number): void;
  giro?(l: Luchador, golpe: Golpe | null): number;   // giro del cuerpo entero (volteretas), en radianes hacia delante
  // dibujos sin contorno por detrás (estelas) y por delante (polvo, grietas) del personaje ya contorneado
  detras?(g: CanvasRenderingContext2D, l: Luchador, golpe: Golpe | null, tick: number, paleta: number): void;
  encima?(g: CanvasRenderingContext2D, l: Luchador, golpe: Golpe | null, tick: number, paleta: number): void;
  mano?(l: Luchador): [number, number] | null;   // mano libre en este fotograma (de ella sale la cadena), relativa a los pies mirando a la derecha
}

/* Torvrena: el ataque fuerte ya está dibujado pose a pose (arte/torvrena-fuerte.ts); el resto del repertorio sigue
   con el arte anterior mientras se rehace */
const enFuerte = (l: Luchador) => l.estado === "ataque" && l.golpe === "fuerte";
/* el arpón de caza (salida de prueba del fuerte) también está dibujado en el estilo nuevo */
const enCaza = (l: Luchador) => l.estado === "ataque" && l.golpe === "esp_neutral_cadena";
/* reposo y desplazamiento en el suelo, en el estilo nuevo (etapas 2 y 3 de docs/brawl/torvrena-animacion.md) */
const U = 100;
/* si llega al reposo desde la guardia del fuerte o del arpón de caza, la bocanada de humo de esa guardia sigue
   subiendo y se deshace, en vez de desaparecer de golpe */
const vieneDeGuardia = new WeakMap<Luchador, boolean>();
/* dónde empezó a andar o a correr: el ciclo de pasos va atado a la distancia recorrida desde ahí */
const arranque = new WeakMap<Luchador, { estado: string; x: number }>();
function fase(l: Luchador, ciclo: number, inicio: number): number {
  let a = arranque.get(l);
  if (!a || a.estado !== l.estado) { a = { estado: l.estado, x: l.x }; arranque.set(l, a); }
  return inicio + (((l.x - a.x) / U) * l.dir) / ciclo;
}
/* el dibujo nuevo que toca, o null si este estado sigue con el arte antiguo */
function dibujoNuevo(l: Luchador, golpe: Golpe | null = null): Concepto | null {
  if (l.estado !== "caminar" && l.estado !== "correr") arranque.delete(l);
  if (l.suelo < 0 || !["quieto", "caminar", "correr", "girar"].includes(l.estado)) return dibujoRepertorio(l, golpe)?.c ?? null;
  // atrapada en una trampa: no puede moverse mientras dura la marca
  if (l.marcas.some((m) => m.tipo === "atrapado") && (l.estado === "quieto" || l.estado === "caminar")) return concepto(ATRAPADA);
  switch (l.estado) {
    case "quieto": {
      // al soltar la carrera sigue deslizando un poco: frenazo hasta que casi para
      const v = Math.abs(l.vx) / U;
      if (v > 1.9) return dibujoFrenar(Math.min(1, (v - 1.9) / 1.7));
      return dibujoReposo(l.t, vieneDeGuardia.get(l) ?? false);
    }
    case "caminar": return dibujoAndar(fase(l, CICLO_ANDAR, 0.25));
    // los primeros fotogramas, el arranque: de tres cuartos a perfil
    case "correr": return l.t < 6 ? concepto(ARRANCA) : dibujoCorrer(fase(l, CICLO_CORRER, 0.1));
    case "girar": return dibujoGirar(l.t);
    default: return null;
  }
}
function capa(g: CanvasRenderingContext2D, c: Concepto, f: "fondo" | "efectos", paleta: number): void {
  const d = c[f];
  if (!d) return;
  usarPaleta(paleta);
  g.save(); g.translate(c.dx ?? 0, 0); d(g); g.restore();
}
const torvrenaArte: ArtePersonaje = {
  ...torvrena,
  dibujar(g, l, golpe, tick, paleta) {
    usarArpones(l.recursos.arpones ?? 0);
    if (enFuerte(l)) vieneDeGuardia.set(l, l.golpeT >= 40);
    else if (enCaza(l)) vieneDeGuardia.set(l, l.golpeT >= 20);
    else if (l.estado !== "quieto") vieneDeGuardia.set(l, false);
    if (enFuerte(l)) { fuerteCuerpo(g, l.golpeT, paleta); return; }
    if (enCaza(l)) { cazaCuerpo(g, l.golpeT, paleta); return; }
    const c = dibujoNuevo(l, golpe);
    if (c) { usarPaleta(paleta); g.save(); g.translate(c.dx ?? 0, 0); c.cuerpo(g); g.restore(); }
    else torvrena.dibujar(g, l, golpe, tick, paleta);
  },
  detras(g, l, _golpe, _tick, paleta) {
    if (enFuerte(l)) fuerteDetras(g, l.golpeT, paleta);
    else if (enCaza(l)) cazaDetras(g, l.golpeT, paleta);
    else { const c = dibujoNuevo(l, _golpe); if (c) capa(g, c, "fondo", paleta); }
  },
  encima(g, l, _golpe, _tick, paleta) {
    if (enFuerte(l)) fuerteEncima(g, l.golpeT, paleta);
    else if (enCaza(l)) cazaEncima(g, l.golpeT, paleta);
    else { const c = dibujoNuevo(l, _golpe); if (c) capa(g, c, "efectos", paleta); }
  },
  // giro del cuerpo entero (volteretas): el del dibujo nuevo si lo hay; si no, el del arte antiguo
  giro(l, golpe) {
    if (enFuerte(l) || enCaza(l)) return 0;
    const d = dibujoRepertorio(l, golpe);
    return d ? d.giro ?? 0 : torvrena.giro(l, golpe);
  },
  mano(l) { return enCaza(l) ? manoCaza(l.golpeT) : l.estado === "quieto" && l.suelo >= 0 ? [8, -29] : null; },
};

export const ARTE: Record<string, ArtePersonaje> = { torvrena: torvrenaArte };

/* Para revisar (grabador y hoja de evaluación): el nombre del dibujo de Torvrena que se ve en este fotograma */
export function nombreDibujo(l: Luchador, golpe: Golpe | null): string {
  if (l.pj !== "torvrena") return "";
  if (enFuerte(l)) return dibujoFuerte(l.golpeT).nombre.replace(/^\d\. /, "");
  if (enCaza(l)) return dibujoCaza(l.golpeT).nombre;
  return dibujoNuevo(l, golpe)?.nombre ?? "(arte antiguo)";
}

const DATOS = import.meta.glob("./datos/*.json", { eager: true, import: "default" }) as Record<string, ArteDatos>;
for (const d of Object.values(DATOS)) if (d && d.version === 1 && d.id) ARTE[d.id] = arteDeEsqueleto(d);
