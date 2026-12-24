/* Lo que devuelve el servidor (docs/hueste.sql). */
export type Afinidad = "juramento" | "caceria" | "carne" | "sombra" | "eternidad" | "arcano";

export interface UnidadDef {
  nombre: string; afinidad: string; atq: number; vida: number; fila: "V" | "R"; vel: number;
  rasgos: Record<string, number | string>; zona: string | null; rango: string; texto: string;
}
export interface Resultado { u: string; n: number }
export interface DadoDef {
  id: string; nombre: string; afinidad: Afinidad; caras: number; material: string; identidad: string;
  resultados: Resultado[][]; receta: { afinidades: string[]; puntos: number }; requiere: string | null;
}
export interface Reliquia { id: string; nombre: string; texto: string }
export interface Zona { id: string; nombre: string; lugar: string; texto: string; jefe: string; requiere: string | null }
export interface CartaLibre { ejemplar: string; carta: string; numero: number; rareza: string; afinidad: string[]; puntos: number }

export type Condicion = "tormenta" | "emboscada" | "santuario";
export type Suceso = "buhonero" | "tallador" | "santuario" | "restos";
export interface Nodo { tipo: "combate" | "elite" | "hoguera" | "jefe" | "misterio"; enemigos: { u: string }[]; opcion?: number; condicion?: Condicion; suceso?: Suceso; resultado?: string; reliquia?: string }
export interface Formacion { campo: { i: number; f: "V" | "R"; c: number }[]; reserva: number[] }
export interface Soldado { u: string; atq: number; vida: number; dado: number; cara: number }
export interface Tirada { caras: number[]; relanzar: number; suerte: number[]; ejercito: Soldado[]; relanzados?: number[] }
export interface Opcion { tipo: "estandarte" | "filo" | "escudo" | "copia" | "reliquia" | "comprar" | "vender" | "ofrenda" | "rebuscar"; id?: string }
export type Evento = (string | number | null)[];
export interface UnidadCombate { k: number; lado: number; u: string; nombre: string; atq: number; vida: number; vmax: number; fila: "V" | "R"; col: number; estado: string; barrera: boolean; vuela: boolean }
export interface Combate {
  gana: boolean; rondas: number; motivo: string; tipo: string; nodo: number; taberna?: boolean;
  unidades: UnidadCombate[]; eventos: Evento[];
  todas: { k: number; lado: number; u: string; nombre: string; estado: string; hecho: number; recibido: number; bajas: number; vida: number; vmax: number }[];
  resumen: { hecho: number; recibido: number; bajas_propias: number; bajas_enemigas: number; supervivientes: number; tesoro: boolean };
}
export interface Premio {
  grado_abierto?: number; primera?: boolean; dado_desbloqueado?: string | null; zona_abierta?: string | null;
  carta?: { resultado: string; carta?: string; numero?: number; nombre?: string; motivo?: string };
}
export interface Expedicion {
  id: string; zona: string; grado: number; estado: "ruta" | "despliegue" | "botin" | "hoguera" | "evento" | "victoria" | "derrota" | "abandonada";
  paso: number; nodo: number; banderas: number; max_banderas: number; dados: string[];
  tallas: Record<string, Record<string, { copia?: number; atq?: number; vida?: number }>>; reliquias: string[];
  ruta: Nodo[][]; actual: Nodo | null; tirada: Tirada | null; opciones: Opcion[] | null; ultimo: Combate | null;
  historial: { nodo: number; tipo: string; gana: boolean; rondas: number; bajas: number; derrotados: number }[];
  premio: Premio | null;
}
export interface Estado {
  catalogo: { unidades: Record<string, UnidadDef>; dados: DadoDef[]; reliquias: Reliquia[]; zonas: Zona[] };
  coleccion: { dado: string; fabricado: string; victorias: number }[];
  progreso: { zonas: Record<string, { grado?: number; vencido?: number; victorias?: number }>; bestiario: Record<string, number>; expediciones: number; victorias: number; mejor_paso: number };
  cartas: CartaLibre[];
  expedicion: Expedicion | null;
  recompensas: boolean;
  publico: boolean;
}
