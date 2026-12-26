/* Brawl: los escenarios en 3D (motor.ts). Este módulo se carga aparte, solo al empezar una partida en
   un escenario que lo tenga, para que three.js no pese en el menú. */
import { Fondo3D } from "./motor.ts";
import type { ConstruirEscenario } from "./motor.ts";
import type { DefEscenario } from "../sim/tipos.ts";
import { construirAtalaya } from "./atalaya.ts";
import { construirClaro } from "./claro.ts";
import { construirTaberna } from "./taberna.ts";

const CONSTRUCTORES: Record<string, ConstruirEscenario> = {
  atalaya: construirAtalaya,
  claro: construirClaro,
  taberna: construirTaberna,
};

export function montarFondo(padre: HTMLElement, def: DefEscenario, calidad: number): Fondo3D | null {
  const f = def.fondo3d && CONSTRUCTORES[def.fondo3d];
  return f ? new Fondo3D(padre, def, f, calidad) : null;
}
export type { Fondo3D };
