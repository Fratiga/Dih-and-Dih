/* Brawl: arte de cada personaje. Los que no tienen arte todavía se dibujan como figuras de prueba.
   Si existe arte/datos/<personaje>.json (lo guarda el editor aparte, tools/brawl-editor.cmd), manda sobre
   el arte por código: así lo que se dibuja y anima en el editor es lo que sale en el juego. */
import type { Golpe, Luchador } from "../sim/tipos.ts";
import * as torvrena from "./torvrena.ts";
import { fuerteCuerpo, fuerteDetras, fuerteEncima } from "./torvrena-fuerte.ts";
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
}

/* Torvrena: el ataque fuerte ya está dibujado pose a pose (arte/torvrena-fuerte.ts); el resto del repertorio sigue
   con el arte anterior mientras se rehace */
const enFuerte = (l: Luchador) => l.estado === "ataque" && l.golpe === "fuerte";
const torvrenaArte: ArtePersonaje = {
  ...torvrena,
  dibujar(g, l, golpe, tick, paleta) {
    if (enFuerte(l)) fuerteCuerpo(g, l.golpeT, paleta);
    else torvrena.dibujar(g, l, golpe, tick, paleta);
  },
  detras(g, l, _golpe, _tick, paleta) { if (enFuerte(l)) fuerteDetras(g, l.golpeT, paleta); },
  encima(g, l, _golpe, _tick, paleta) { if (enFuerte(l)) fuerteEncima(g, l.golpeT, paleta); },
};

export const ARTE: Record<string, ArtePersonaje> = { torvrena: torvrenaArte };

const DATOS = import.meta.glob("./datos/*.json", { eager: true, import: "default" }) as Record<string, ArteDatos>;
for (const d of Object.values(DATOS)) if (d && d.version === 1 && d.id) ARTE[d.id] = arteDeEsqueleto(d);
