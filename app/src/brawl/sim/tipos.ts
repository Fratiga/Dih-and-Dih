/* Brawl: tipos de la simulación. Ver docs/juego-de-pelea.md.
   Unidades: 1 píxel de arte = 100 unidades. Tiempos en ticks (60 por segundo).
   El eje y crece hacia abajo, como en la pantalla. Los datos de personajes y escenarios
   se escriben en píxeles y píxeles por tick; la simulación los convierte a unidades. */

/* Entrada de un jugador en un tick: un número con un bit por botón. */
export type Entrada = number;
export const B = {
  IZQ: 1, DER: 2, ARR: 4, ABA: 8,
  LIG: 16, MED: 32, FUE: 64, ESP: 128, AGA: 256, BLO: 512, SAL: 1024,
  COR: 2048,                       // correr: mantenido con una dirección, corre sin el doble toque
  BUR: 4096,                       // burla
} as const;
/* ESP ya no es un botón del jugador (9-dic-2026): lo pone el detector de movimientos (sim/movimientos.ts) al hacer un
   movimiento de palanca y pulsar un golpe; la CPU lo sigue usando directamente */
export const BOTONES = [B.LIG, B.MED, B.FUE, B.ESP, B.AGA, B.BLO, B.SAL, B.BUR] as const;
export const GOLPEAR = B.LIG | B.MED | B.FUE;

/* Caja relativa a los pies del personaje mirando a la derecha: x hacia delante, y hacia abajo (negativo = arriba). En píxeles. */
export interface Caja { x: number; y: number; w: number; h: number }

export interface CajaGolpe extends Caja {
  ini: number; fin: number;        // ticks del golpe en que está activa (el primero es 1)
  grupo: number;                   // cada grupo alcanza una sola vez a cada rival
  dano: number;                    // porcentaje
  angulo: number;                  // grados: 0 hacia delante, 90 hacia arriba
  base: number;                    // retroceso base (píxeles por tick)
  escala: number;                  // retroceso que crece con el porcentaje
  pausaExtra?: number;             // pausa de impacto añadida (remates)
}

/* Tipo de daño (24-dic-2026, para Hooey: el slime resiste filos y puntas). Sin tipo, un golpe es contundente; un virote
   es perforante */
export type TipoDano = "contundente" | "cortante" | "perforante" | "agua" | "calor";

export interface DefProyectil {
  w: number; h: number;            // píxeles
  vx: number; vy?: number;         // píxeles por tick (vx hacia delante)
  gravedad?: number;
  vida: number;                    // ticks
  x: number; y: number;            // salida, relativa a los pies
  dano: number; angulo: number; base: number; escala: number;
  fuerza: number;                  // para choques entre proyectiles
  efecto?: "enganchar" | "marcar"; // al acertar deja al rival enganchado con una cadena / marcado (Marca del cazador)
  recogible?: boolean;             // si no acierta, queda en el escenario y su dueño lo puede recoger
  virote?: boolean;                // es un virote de ballesta (los kits lo distinguen de los golpes)
  perfora?: boolean;               // atraviesa al primer rival y sigue
  tipo?: TipoDano;
  tag?: string;                    // qué es, para los kits y el dibujo (el espíritu, el martillo, el rayo de Hooey)
}

export interface Golpe {
  total: number;                   // duración en ticks
  cajas: CajaGolpe[];
  aereo?: boolean;
  aterrizaje?: number;             // ticks de aterrizaje si toca el suelo a medias
  impulsos?: { t: number; vx?: number; vy?: number }[]; // fija la velocidad propia en ese tick (vx hacia delante)
  carga?: { t: number; max: number; boton?: number };   // se puede mantener en el tick t hasta max ticks manteniendo el botón (Fuerte si no se dice)
  proyectil?: { t: number; def: DefProyectil };
  proyectiles?: { t: number; def: DefProyectil }[];       // varios proyectiles (por ejemplo, en abanico)
  invulnerable?: [number, number];
  indefenso?: boolean;             // al terminar en el aire queda indefenso
  sinFriccion?: boolean;           // en el suelo conserva la velocidad (golpes con desplazamiento)
  agarre?: boolean;                // sus cajas agarran en lugar de golpear (gana a la guardia)
  lanzamiento?: { t: number; dano: number; angulo: number; base: number; escala: number; tumbar?: boolean }; // golpe al agarrado en el tick t; tumbar: lo deja en el suelo
  cancelar?: VentanaCancelacion[]; // desde qué fotogramas se puede salir de este golpe y hacia qué (docs/brawl/cancelaciones.md)
  soloNeutral?: boolean;           // no puede empezar cancelando otro golpe, solo desde una postura neutral
  tipo?: TipoDano;                 // el tipo de daño de sus cajas (contundente si no se dice)
}

/* Cancelaciones (docs/brawl/cancelaciones.md). Una ventana abre unas salidas entre dos fotogramas del golpe (golpeT),
   siempre o según lo que pasó con el golpe. Sirve para las cadenas (de un golpe a otro) y para las salidas tempranas
   (poder moverse, saltar o cubrirse antes de que termine la animación). Fuera de las ventanas, el golpe bloquea hasta
   su último fotograma, como siempre. */
export type CondicionVentana = "siempre" | "contacto" | "acierto" | "bloqueo";   // contacto = acertó o fue bloqueado
export type Salida =
  | "ligero" | "medio" | "fuerte" | "especial" | "agarre" | "definitiva"      // golpes por categoría
  | "salto" | "guardia" | "esquiva" | "mover"                                    // acciones que no son golpes
  | IdGolpe;                                                                     // o un golpe concreto
export interface VentanaCancelacion {
  desde: number; hasta?: number;   // fotogramas del golpe; hasta, por defecto, el último
  si?: CondicionVentana;           // por defecto, siempre
  hacia: Salida[];
  como?: Partial<Record<IdGolpe, IdGolpe>>; // si sale este golpe desde la ventana, sale en esta otra versión (p. ej. un arpón distinto)
}
/* Restricciones de las cadenas de cada personaje */
export interface ReglasCadena {
  max?: number;                    // golpes como máximo en una cadena (contando el primero)
  repetir?: boolean;               // si un golpe puede volver a salir en la misma cadena (por defecto no)
}

export type IdGolpe =
  | "ligero" | "medio" | "fuerte"
  | "ligero_abajo" | "medio_abajo" | "fuerte_abajo"
  | "ligero_arriba" | "medio_arriba"      // golpes hacia arriba de suelo (opcionales: si no están, sale el normal)
  | "antiaereo" | "carrera"
  | "medio_carrera" | "fuerte_carrera"   // corriendo con Medio o Fuerte (opcionales: si no están, sale el normal)
  | IdAire | IdAireVariante
  | IdEspecialAire
  | "esp_neutral" | "esp_lado" | "esp_arriba" | "esp_abajo"
  | "agarre" | "lanzar_adelante" | "lanzar_atras" | "lanzar_arriba" | "lanzar_abajo"
  | "levantarse" | "definitiva"
  | "burla"                        // la burla (botón propio): sin cajas, solo provoca
  | "esp_alt"                      // variante de un especial que decide el kit (p. ej. tirar de la cadena)
  | "esp_neutral_cadena"           // versión del especial neutral que solo sale cancelando otro golpe (ventana con «como»)
  | `esp_k_${string}`              // golpes propios de un kit (los de la postura de Cassius, sus especiales de más)
  | IdGolpeAgarre;
/* Aéreos: la dirección elige el golpe (neutro, adelante, atrás, arriba, abajo) y el botón su fuerza.
   Cada personaje define el de Medio; los de Ligero (_l) y Fuerte (_f) salen de él (sim/aereos.ts) salvo que los defina. */
export type DirAire = "neutro" | "adelante" | "atras" | "arriba" | "abajo";
export type IdAire = `aire_${DirAire}`;
export type IdAireVariante = `aire_${DirAire}_${"l" | "f"}`;
/* Especiales en el aire: si el personaje los define, salen en lugar del de suelo (el de arriba es la recuperación y es el mismo) */
export type IdEspecialAire = "esp_neutral_aire" | "esp_lado_aire" | "esp_abajo_aire";
/* Lo que se hace con un rival agarrado además de lanzarlo: si un personaje no los define, usa los comunes (sim/agarres.ts) */
export type IdGolpeAgarre = "agarre_ligero" | "agarre_medio" | "agarre_fuerte" | "agarre_especial";

export interface DefPersonaje {
  id: string;
  nombre: string;
  ancho: number; alto: number;     // caja de cuerpo (píxeles)
  /* cuánto llega el arma más allá de la mano (píxeles): el cuerpo se adelanta con el golpe hasta ahí y no más
     (docs/combat-design-reference.md, «cuerpo que se adelanta»). 0 = golpea con el cuerpo, todo es vulnerable */
  disjunto?: number;
  mRetroceso: number;              // multiplicador de retroceso: 0,85 los pesados, 1,15 los ligeros
  caminar: number; correr: number; accSuelo: number; friccion: number;
  accAire: number; velAire: number; friccionAire: number;
  gravedad: number; caidaMax: number; caidaRapida: number;
  salto: number; saltoCorto: number; saltoAire: number; saltosAire: number;
  paredVx: number; paredVy: number;
  esquivaAire: number;             // distancia de la esquiva aérea (píxeles)
  aguante?: number;                // aguante de la guardia (100 por defecto)
  recursos?: Record<string, number>;   // contadores propios del kit (arpones, trampas...), se reponen al reaparecer
  kit?: string;                    // mecánicas propias: ver sim/kits.ts
  rodar: number;                   // distancia al rodar (píxeles)
  golpes: Partial<Record<IdGolpe, Golpe>> & Record<Exclude<IdGolpe, "esp_alt" | "esp_neutral_cadena" | "ligero_arriba" | "medio_arriba" | "medio_carrera" | "fuerte_carrera" | "burla" | `esp_k_${string}` | IdGolpeAgarre | IdAireVariante | IdEspecialAire>, Golpe>;
  /* Movimientos de palanca propios (docs/juego-de-pelea.md, «Movimientos por personaje»): cada uno saca su golpe. Si un
     personaje no los define, usa los comunes (sim/movimientos.ts). pasos: direcciones en notación numérica separadas por
     comas, con alternativas con «|» («2,3|6,9»; ↓·↓ es «1|2|3,4|5|6|7|8|9,1|2|3»). ventana: ticks en que tiene que caber (por defecto la común). En el aire, si existe, sale «<golpe>_aire». */
  movimientos?: { pasos: string; golpe: IdGolpe; ventana?: number }[];
  cadenas?: ReglasCadena;          // restricciones propias de sus cadenas (docs/brawl/cancelaciones.md)
}

/* Marcas que un kit deja sobre un rival */
export interface Marca { tipo: "enganchado" | "estudiado" | "atrapado" | "cazado" | "cegado" | "cubierto" | "tragado" | "protegido" | "enredado"; de: number; t: number }

/* Objetos que un kit deja en el escenario (trampas, arpones clavados) */
export interface Construccion {
  id: number; tipo: "trampa" | "arpon"; dueno: number; equipo: number;
  x: number; y: number; w: number; h: number;     // unidades; (x, y) es el centro de abajo
  vy: number; cae: boolean;
  armada: number;                  // ticks hasta que funciona
  vida: number;                    // ticks hasta desaparecer (y volver a su dueño)
}

export interface Plataforma {
  x: number; y: number; w: number; h: number;   // píxeles; y es el borde de arriba
  tipo: "solida" | "atravesable";
  pared?: boolean;                 // sus lados admiten salto en pared
  etiquetas?: string[];
}

export interface DefEscenario {
  id: string;
  nombre: string;
  modalidad: "brawl" | "duel";
  ancho: number; alto: number;     // tamaño de la vista (píxeles)
  plataformas: Plataforma[];
  limites: { izq: number; der: number; arr: number; aba: number };
  apariciones: { x: number; y: number }[];       // 4 puntos de salida (pies)
  reaparicion: { x: number; y: number };         // plataforma de reaparición (pies)
  colores?: { cielo: string; fondo: string; suelo: string; borde: string };
  fondo3d?: string;                              // escenario dibujado en 3D (fondo3d/indice.ts); sin él, el fondo plano de prueba
}

export type IdEstado =
  | "quieto" | "caminar" | "correr" | "girar" | "agachado" | "presalto" | "aire" | "aterrizaje"
  | "rodar" | "esquiva" | "esquivaAire" | "guardia" | "guardiaRota" | "agarrando" | "agarrado" | "paralizado" | "ataque" | "rebote"
  | "aturdido" | "tumbado" | "levantar" | "tech" | "indefenso" | "ko" | "reaparicion" | "fuera"
  | "borde" | "subirBorde";          // colgada del borde de una plataforma y subiendo desde él

export interface Luchador {
  idx: number;
  equipo: number;
  pj: string;                      // id del personaje
  x: number; y: number;            // pies, en unidades
  vx: number; vy: number;          // velocidad propia
  ix: number; iy: number;          // impulso de un golpe recibido (frena solo)
  dir: 1 | -1;
  estado: IdEstado;
  t: number;                       // ticks en el estado
  suelo: number;                   // plataforma bajo los pies o -1
  saltosUsados: number;
  paredUsada: boolean;
  esquivaAireUsada: boolean;
  recuperacionUsada: boolean;      // el especial hacia arriba ya se usó en este vuelo (se recupera al tocar suelo, borde o al recibir)
  borde: { p: number; lado: 1 | -1 } | null;   // plataforma de cuyo borde cuelga (lado -1: el izquierdo)
  bordeEspera: number;             // ticks hasta poder volver a agarrarse a un borde tras soltarlo
  caidaRapida: boolean;
  atravesar: number;               // ticks en que ignora las plataformas atravesables
  pared: 0 | 1 | -1;               // pared tocada este tick (lado)
  // golpe en curso
  golpe: IdGolpe | null;
  golpeN: number;                  // número de golpe (para los grupos)
  golpeT: number;                  // tick del golpe (se congela al cargar)
  carga: number;
  acerto: boolean;
  bloqueado: boolean;              // el golpe en curso dio en una guardia
  agarrado: number;                // índice del rival agarrado (o de quien te agarra), -1 si nadie
  aguante: number;                 // guardia, en centésimas (10000 = 100)
  ex: boolean;
  golpeados: number[];             // grupo * 8 + índice del rival ya alcanzado
  // daño
  porcentaje: number;
  pausa: number;                   // pausa de impacto
  aturdido: number;
  volteo: boolean;
  lanzar: { vel: number; ang: number } | null;   // se aplica al acabar la pausa
  invul: number;
  invulIni: number; invulFin: number;            // ventana de invulnerabilidad del estado actual
  ultimoGolpeador: number;
  tickGolpe: number;
  // partida
  vidas: number;
  medidor: number;
  kos: number;
  muertes: number;
  espera: number;                  // ticks hasta reaparecer
  // entradas
  ent: Entrada;                    // entrada de este tick
  prev: Entrada;
  pulso: number[];                 // reloj propio en la última pulsación de cada botón (índice en BOTONES)
  reloj: number;                   // ticks propios: no avanza en la pausa de impacto ni en la congelación (cuenta el búfer)
  cadena: IdGolpe[];               // golpes de la cadena en curso (el primero y los que salieron cancelando)
  ultimaBlo: number;
  ultimoLado: number; ultimoLadoTick: number;    // para el doble toque de correr
  esquivasSeguidas: number; ultimaEsquiva: number;
  esquivaLista: number;            // tick de la partida desde el que puede volver a esquivar (docs/combat-design-reference.md)
  direcciones: number[];           // últimas direcciones en notación numérica (sim/movimientos.ts)
  miradas: (1 | -1)[];             // hacia dónde miraba en cada una
  movimiento: string | null; movimientoReloj: number;   // último movimiento de palanca hecho con un golpe, y cuándo
  falloPendiente: number;          // ticks de recuperación que le quedan por haber fallado el golpe
  esquivaExtra: number;            // recuperación añadida a la esquiva en curso por encadenarla (fatiga)
  saltoMantenido: boolean;
  recursos: Record<string, number>;
  recargas: { rec: string; t: number }[];
  marcas: Marca[];
  ancla: [number, number] | null;  // punto al que tira de sí misma (escalada con arpón)
  toqueDoble: boolean;             // este tick se pulsó dos veces el mismo lado (correr)
  botonEspecial: number;           // con qué golpe se hizo el último movimiento de palanca (B.LIG, B.MED o B.FUE)
}

export interface Proyectil {
  id: number;
  dueno: number;
  equipo: number;
  x: number; y: number; vx: number; vy: number; g: number;
  w: number; h: number;            // unidades
  vida: number;
  dano: number; angulo: number; base: number; escala: number; fuerza: number;
  dir: 1 | -1;
  efecto?: "enganchar" | "marcar";
  recogible?: boolean;
  virote?: boolean;
  perfora?: boolean;
  alcanzados?: number[];           // rivales ya atravesados (los que perforan no los vuelven a tocar)
  tipo?: TipoDano;
  tag?: string;
  origen: number;                  // quien lo lanzó primero (a quien vuelve el arpón)
}

export type TipoEvento = "magia" | "furia" | "traga" | "virote" | "clic" | "señuelo" | "marcado" | "panico" | "enganche" | "tirar" | "trampa" | "armadura" | "estudio" | "recoger" | "golpe" | "parada" | "bloqueo" | "agarre" | "guardiaRota" | "choque" | "ko" | "tech" | "salto" | "aterrizaje" | "esquiva" | "definitiva" | "cancelacion" | "reaparicion" | "muerteSubita" | "fin";
export interface Evento { tipo: TipoEvento; x: number; y: number; idx: number; fuerza?: number; otro?: number }

export interface ConfigJugador { pj: DefPersonaje; equipo: number }
export interface ConfigPartida {
  escenario: DefEscenario;
  jugadores: ConfigJugador[];
  vidas: number;                   // 0 = partida por tiempo
  tiempo: number;                  // ticks, 0 = sin límite
  fuegoAmigo: boolean;
  semilla: number;
}
