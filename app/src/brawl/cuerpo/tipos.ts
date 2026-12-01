/* Brawl: sistema de cuerpo (común a todos los personajes).

   Idea: cada animación es una serie de POSES CLAVE de cuerpo entero, diseñadas a mano para esa acción, y el
   esqueleto solo es una ayuda para colocar las piezas del dibujo. Nada obliga a que los huesos midan lo mismo
   de una pose a otra: cada pose puede estirar, aplastar, engordar, torcer o desplazar cualquier hueso, girar
   cada zona del cuerpo en profundidad por separado (pecho, cadera, cabeza) y deformar la silueta entera.
   Lo que el esqueleto no pueda expresar se resuelve con parámetros propios de la piel de cada personaje
   (`extra`) o con un retoque dibujado a mano encima de la pose.

   Unidades: píxeles del lienzo del personaje, con el origen en el punto entre los pies, mirando a +x.
   Ángulos en grados y ABSOLUTOS (no relativos al padre): 0 adelante, 90 abajo, -90 arriba, 180 atrás. */
import type { V } from "../arte/pixel.ts";
export type { V };

/* ---------- Esqueleto (anatomía de cada personaje) ---------- */

export interface DefHueso {
  id: string;
  padre: string | null;
  largo: number;          // largo de referencia
  ang: number;            // ángulo de referencia (grados, absoluto)
  /* Dónde nace sobre el padre: [a lo largo, de lado] en píxeles de referencia del padre (de lado: + hacia
     delante del hueso padre, que es su dirección girada 90° en el sentido de las agujas del reloj). Por defecto, la punta. */
  en?: V;
}
/* Miembro de dos huesos que se puede colocar por su punta (cinemática inversa) en vez de por ángulos */
export interface DefCadena { id: string; huesos: [string, string]; polo: 1 | -1 }
export interface Esqueleto { raiz: string; huesos: DefHueso[]; cadenas: DefCadena[] }

/* ---------- Pose ---------- */

export interface PoseHueso {
  a?: number;   // ángulo absoluto
  l?: number;   // escala de largo (estirar o aplastar el hueso y todo lo que se dibuja sobre él)
  g?: number;   // escala de grosor (lo que la piel dibuja de lado sobre el hueso)
  k?: number;   // cizalla: lo dibujado se tuerce hacia un lado a medida que avanza por el hueso
  de?: V;       // desplaza el nacimiento del hueso sobre su padre [a lo largo, de lado] (encoger o adelantar un hombro...)
}
/* Una cadena se coloca de una de tres maneras: por la punta (en coordenadas de los pies), por dirección y
   alcance desde su nacimiento (dir en grados, alc 0-1 del largo total; así un brazo barre en arco al
   interpolar) o, si no tiene ninguna de las dos, por los ángulos de sus huesos. codo: hacia dónde dobla. */
export interface PoseCadena { punta?: V; dir?: number; alc?: number; codo?: number; polo?: 1 | -1 }

export interface Pose {
  raiz: V;                               // dónde está el hueso raíz, desde el punto entre los pies
  huesos: Record<string, PoseHueso>;
  cadenas: Record<string, PoseCadena>;
  vista: Record<string, number>;         // giro en profundidad de cada zona (lo interpreta la piel)
  escala: V;                             // estirar o aplastar toda la silueta desde los pies
  extra: Record<string, number>;         // lo propio de cada personaje (arma, ojos, boca, tela...)
  z: Record<string, number>;             // orden de dibujo de las piezas que pueden cambiarlo
}
export interface PoseParcial {
  raiz?: V; huesos?: Record<string, PoseHueso>; cadenas?: Record<string, PoseCadena>;
  vista?: Record<string, number>; escala?: V; extra?: Record<string, number>; z?: Record<string, number>;
}

/* ---------- Animación ---------- */

/* Cómo se llega de una clave a la siguiente. «corte»: la pose se sostiene tal cual hasta la siguiente clave
   (como un dibujo de un juego de lucha). El resto interpola, y con `cada` solo cambia cada N fotogramas. */
export type Paso = "corte" | "lineal" | "suave" | "entrada" | "salida";
export interface Clave {
  t: number;                 // fotograma en que empieza
  pose: PoseParcial;         // lo que cambia respecto a la clave anterior (la primera parte de la pose de reposo)
  paso?: Paso;               // por defecto «corte»
  cada?: number;
  nota?: string;             // etiqueta para el visor («anticipación», «impacto»...); no condiciona nada
  retoque?: string;          // dibujo a mano encima de esta clave (PNG), para lo que el procedural no alcanza
}
export interface Animacion {
  id: string;
  nombre: string;
  total: number;             // fotogramas que dura
  claves: Clave[];
  activo?: [number, number]; // fotogramas en que golpea (solo informativo, viene de los datos del golpe)
  desde?: PoseParcial;       // pose desde la que arranca (por defecto, la de reposo del personaje)
  descripcion?: string;
}

/* ---------- Resultado de resolver una pose ---------- */

export interface HuesoResuelto {
  id: string;
  o: V; f: V;                // nacimiento y punta
  ang: number;               // radianes
  dir: V; nor: V;            // dirección y su perpendicular «hacia delante» del hueso
  largo: number;             // largo de referencia
  l: number; g: number; k: number;
}
export interface Resuelto { pose: Pose; h: Record<string, HuesoResuelto>; avisos: string[] }

/* ---------- Avisos (no imponen nada: señalan para revisar a ojo) ---------- */

export type Limite =
  | { tipo: "pliegue"; nombre: string; a: string; b: string; min: number }            // ángulo interior mínimo (codo, rodilla)
  | { tipo: "lado"; nombre: string; cadena: string; lado: 1 | -1 }                   // hacia qué lado dobla una cadena
  | { tipo: "giro"; nombre: string; a: string; b: string; max: number }              // diferencia de ángulo máxima (cuello)
  | { tipo: "suelo"; nombre: string; hueso: string; punto: "o" | "f"; margen?: number };
export interface Aviso { t: number; tipo: string; texto: string; grave: boolean }

/* ---------- Personaje ---------- */

export interface Lienzo { ancho: number; alto: number; ox: number; oy: number }
/* Contexto de dibujo: memoria propia de la piel (muelles de la tela, estela...), que el visor reinicia y
   vuelve a recorrer desde el primer fotograma para que avanzar y retroceder dé siempre el mismo dibujo */
export interface CtxDibujo { tick: number; paleta: number; mem: Record<string, unknown>; activo: boolean; vel?: V; recursos?: Record<string, number> }
export interface Personaje {
  id: string;
  nombre: string;
  lienzo: Lienzo;
  esqueleto: Esqueleto;
  reposo: Pose;
  /* Nacimientos que dependen de la pose (los hombros se mueven con el giro del pecho, las caderas con el de la cadera...) */
  anclar?: (p: Pose) => Record<string, V>;
  limites: Limite[];
  discretos?: string[];      // extras que cambian de golpe en vez de interpolarse
  dibujar: (g: CanvasRenderingContext2D, r: Resuelto, ctx: CtxDibujo) => void;
  avisosPropios?: (r: Resuelto) => { tipo: string; texto: string; grave: boolean }[];
  animaciones: Record<string, Animacion>;
}
