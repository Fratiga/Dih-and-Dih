/* Brawl: arte de cada personaje. Los que no tienen arte todavía se dibujan como figuras de prueba. */
import type { Golpe, Luchador } from "../sim/tipos.ts";
import * as torvrena from "./torvrena.ts";

export interface ArtePersonaje {
  ANCHO: number; ALTO: number; OX: number; OY: number;
  dibujar(g: CanvasRenderingContext2D, l: Luchador, golpe: Golpe | null, tick: number, paleta: number): void;
  retrato(g: CanvasRenderingContext2D, paleta: number, tick: number): void;
  giro?(l: Luchador, golpe: Golpe | null): number;   // giro del cuerpo entero (volteretas), en radianes hacia delante
}

export const ARTE: Record<string, ArtePersonaje> = { torvrena };
