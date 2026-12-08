/* Brawl: el elenco de la pantalla de selección. Retratos dibujados por el usuario (originales en
   assets/rosterimagenes, a 1024 px; aquí, copias a 384 px en src/brawl/elenco). Cada personaje tiene su retrato normal
   y su versión «pick», la que se ve mientras está elegido hasta que empieza la partida. pj: su índice en PERSONAJES
   (datos/maniquies.ts), o null si todavía no se puede jugar. */
const IMG = import.meta.glob("./elenco/*.png", { eager: true, import: "default" }) as Record<string, string>;
const img = (n: string): string => IMG[`./elenco/${n}.png`] ?? "";

export interface EntradaElenco {
  id: string;
  nombre: string;
  normal: string | null;
  pick: string | null;
  pj: number | null;       // null: aún no jugable
  prueba?: boolean;        // maniquíes de prueba (sin retrato)
}
const conRetrato = (id: string, nombre: string, pj: number | null): EntradaElenco => ({ id, nombre, normal: img(id), pick: img(`${id}-pick`), pj });

export const ELENCO: EntradaElenco[] = [
  conRetrato("torvrena", "Torvrena", 0),
  conRetrato("cassius", "Cassius", null),
  conRetrato("darian", "Darian", null),
  conRetrato("eledar", "Eledar", null),
  conRetrato("hooey", "Hooey", null),
  conRetrato("laia", "Laia", null),
  conRetrato("ryn", "Ryn", null),
  { id: "maniqui-ligero", nombre: "Maniquí ligero", normal: null, pick: null, pj: 1, prueba: true },
  { id: "maniqui-pesado", nombre: "Maniquí pesado", normal: null, pick: null, pj: 2, prueba: true },
];
