/* Brawl: dónde está cada escenario en el mapa del mundo y lo que se lee de él al elegirlo
   (docs/brawl/direccion-visual.md §5). «indice» apunta a ESCENARIOS_PRUEBA; los que no lo tienen
   salen en el mapa como «Pronto». Los de prueba no son lugares del mundo: van aparte, sin punto. */
export interface FichaEscenario {
  id: string;
  nombre: string;
  indice?: number;            // en ESCENARIOS_PRUEBA (sin él: aún no existe)
  lugarId?: string;           // en data/lugares.js y data/mapa.js
  dx?: number; dy?: number;   // desvío del banderín en el mapa (dos escenarios en el mismo lugar)
  modalidad: "brawl" | "duel";
  texto: string;              // una línea, sin explicar lo que se descubre jugando
  prueba?: boolean;
}

export const FICHAS_ESCENARIO: FichaEscenario[] = [
  { id: "atalaya", nombre: "La atalaya de la balista", indice: 2, lugarId: "kigan", modalidad: "brawl", texto: "Kigan, la noche del asedio. En lo alto del castillo queda una vieja balista." },
  { id: "taberna-gigante", nombre: "La Taberna del Gigante", indice: 4, lugarId: "kigan", dx: -9, dy: -5, modalidad: "brawl", texto: "Kigan, la noche antes del dragón. Risas en una mesa y dados en otra." },
  { id: "claro-espesura", nombre: "Claro de la Espesura", indice: 3, lugarId: "la-espesura", modalidad: "duel", texto: "Los árboles viejos, en lo más hondo de la niebla." },
  { id: "duel-prueba", nombre: "Duel de prueba", indice: 0, modalidad: "duel", texto: "Escenario de prueba.", prueba: true },
  { id: "brawl-prueba", nombre: "Brawl de prueba", indice: 1, modalidad: "brawl", texto: "Escenario de prueba.", prueba: true },
];

export const NOMBRE_MODALIDAD = { brawl: "Brawl · de 2 a 4", duel: "Duel · uno contra uno" };
