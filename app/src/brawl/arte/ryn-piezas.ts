/* Brawl: las piezas de dibujo de Ryn Feycrown (docs/brawl/ryn-animacion.md). Son suyas: el pelo largo y ondulado con
   mechas claras, las orejas largas de eladrin con pendientes, los ojos ámbar, los piercings de la ceja y el labio, la
   gargantilla con anilla, el corpiño de mangas abullonadas, la falda larga (tela, como la de Torvrena), las mangas
   largas y sueltas, la daga y el laúd. La técnica (puntos en píxeles del lienzo, mirando a la derecha; contorno al
   final) es la común de Brawl. Aspecto: assets/rosterimagenes (Ryn.png, Rynpick.png) y el fanart de su ropa,
   assets/fanarts/la_ryn_y_su_nueva_ropita.png. */
import { disco, linea, poligono, rect } from "./pixel.ts";
import { miembro } from "../cuerpo/dibujo.ts";
import { curvaSuave, lerp, por, res, sum, uni } from "./torvrena-fuerte.ts";
import type { V } from "./torvrena-fuerte.ts";

/* ---------- Paleta: una por estación ----------
   La estación del Paso feérico es una por partida y se elige con la paleta (docs/brawl/ryn-kit.md). Otoño es la del
   fanart. Valores separados: piel clara, pelo bastante más oscuro, el corpiño cálido contra la falda fría. */
const OTONO = {
  // morena cálida, como en los fanarts a color (24-dic-2026: «ryn es más morenita»)
  piel: "#d39a6e", pielS: "#ad7550", pielL: "#e6b48a", rubor: "#c97866",
  // castaño oscuro con mechas más claras y la mecha crema que le cae por la cara (referencias del 24-dic-2026)
  pelo: "#4d3427", peloS: "#2f1f18", peloL: "#7d604c", mecha: "#eee0c4", mechaS: "#c4b294",
  // el tono ceniza de las puntas, los mechones de delante y las alitas (la_ryn_y_su_nueva_ropita.png)
  peloC: "#a08b74", peloCS: "#7c6856",
  ojo: "#e69a2e", ojoS: "#4a2a10", blanco: "#fbf5ea", ceja: "#2e1c14", labio: "#8e4a3c",
  corpino: "#f5ae55", corpinoS: "#cf8634", corpinoL: "#ffd08c", banda: "#5c7a2c", bandaS: "#3f5720",
  falda: "#5e8a5a", faldaS: "#40643d", faldaL: "#7fa677",
  manga: "#9fb8a2", mangaS: "#7a937d", mangaL: "#c2d6c4",
  zapato: "#6a4430", zapatoS: "#46291b",
  plata: "#dde1e6", plataS: "#9ba1ab",
  hoja: "#d3d9e2", hojaS: "#8b929e", empuno: "#6c3b28",
  madera: "#b8783b", maderaS: "#7c4e22", maderaL: "#d89a5c", cuerda: "#efe6cc",
  glamour: "#ffd6ec", glamourL: "#fff6fb", oro: "#f4cf6a",
};
type PaletaRyn = typeof OTONO;
export const RYN: PaletaRyn = { ...OTONO };
/* invierno, primavera y verano: la misma ropa y el mismo pelo, solo matizados (26-dic-2026, el usuario: «solo cambia
   sutilmente su paleta, no completamente su pelo y ropa»). Cada estación tiñe un poco los colores hacia su tono: el
   invierno los enfría y los apaga, la primavera los refresca y el verano los calienta. La piel y los ojos no cambian;
   la magia del Glamour (chispas, cabaña) sí lleva el color de la estación. */
const tinte = (hex: string, hacia: string, k: number): string => {
  const a = parseInt(hex.slice(1), 16), b = parseInt(hacia.slice(1), 16);
  const c = [16, 8, 0].map((d) => Math.round(((a >> d) & 255) * (1 - k) + ((b >> d) & 255) * k));
  return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
};
/* por grupo, cuánto se tiñe: el pelo apenas, la ropa algo más */
const GRUPOS: [keyof PaletaRyn, number][] = [
  ["pelo", 0.1], ["peloS", 0.08], ["peloL", 0.12], ["peloC", 0.1], ["peloCS", 0.1],
  ["corpino", 0.16], ["corpinoS", 0.16], ["corpinoL", 0.14], ["banda", 0.14], ["bandaS", 0.14],
  ["falda", 0.16], ["faldaS", 0.16], ["faldaL", 0.14], ["manga", 0.14], ["mangaS", 0.14], ["mangaL", 0.12],
];
/* corpino: otro tono solo para el corpiño, si la estación lo pide */
const matiz = (hacia: string, magia: Partial<PaletaRyn>, corpino = hacia): Partial<PaletaRyn> =>
  ({ ...Object.fromEntries(GRUPOS.map(([k, f]) => [k, tinte(OTONO[k], k.startsWith("corpino") ? corpino : hacia, f)])), ...magia });
const ESTACIONES: Partial<PaletaRyn>[] = [
  {},
  matiz("#8fa6c8", { glamour: "#d8f2ff", glamourL: "#f4fbff", oro: "#cfe8ff" }),   // invierno: más fríos y apagados
  matiz("#a8d08a", { glamour: "#ffe0ef", oro: "#f8e08a" }, "#f48aa8"),             // primavera: más frescos, el corpiño algo rosado
  matiz("#e8783a", { glamour: "#ffe6b8", oro: "#ffd27a" }),                         // verano: más cálidos
];
export const NOMBRES_ESTACION = ["otoño", "invierno", "primavera", "verano"] as const;
export function usarPaletaR(i: number): void { Object.assign(RYN, OTONO, ESTACIONES[((i % 4) + 4) % 4]); }

/* ---------- Pelo, orejas y cara ----------
   Cabeza de perfil o tres cuartos mirando hacia delante (+x). piv: centro de la cara. inc: inclinación (radianes, +
   mira abajo). pelo: hacia dónde se va la melena (inercia, en el marco de la cabeza). */
export interface CaraRyn {
  // apretados: de dolor, como dos «> <»; sorpresa: sin párpado, con blanco a los lados del iris; atentos: abiertos y con
  // el párpado fino, la mirada de quien se concentra (los abiertos llevan pestaña gruesa y se ven altaneros)
  ojos?: "abiertos" | "entornados" | "cerrados" | "apretados" | "sorpresa" | "atentos";
  ceno?: boolean;                                         // el ceño del retrato de elegirla
  boca?: "seria" | "sonrisa" | "orden" | "o" | "mueca" | "dientes";   // orden: abierta al soltar la palabra; mueca: comisuras
                                                                       // abajo; dientes: apretados, del esfuerzo
  rubor?: boolean;
}
/* La cabeza un poco más grande que el resto (24-dic-2026): Ryn mide 1,49 m y el cuerpo se encoge (ryn-orden.ts,
   ESTATURA) pero la cabeza no, así que queda proporcionalmente mayor, como en una persona bajita, y la cara se lee
   mejor a tamaño real */
const K_CABEZA = 1.04;   // 1,12 al principio: con el pelo voluminoso se veía cabezona (25-dic-2026)
const marco = (piv: V, inc: number) => {
  const d: V = [Math.cos(inc), Math.sin(inc)], u: V = [d[1], -d[0]];
  return { d, u, H: (a: number, b: number): V => sum(sum(piv, por(d, a * K_CABEZA)), por(u, b * K_CABEZA)) };
};
/* La melena de atrás: una masa larga y ondulada desde la coronilla hasta media espalda, por detrás del cuerpo. Las
   ondas del borde se mueven con el tiempo y la inercia la arrastra. */
let tiempoPelo = 0, vientoPelo = 0;
export function usarTiempoR(t: number): void { tiempoPelo = t; }
/* cuánto viento le da a la melena (0 quieta, 1 o más corriendo o recibiendo un golpe): lo calcula ryn-arte.ts con la
   velocidad y el muelle de la inercia */
export function usarVientoR(v: number): void { vientoPelo = v; }
export function peloAtras(g: CanvasRenderingContext2D, piv: V, inc: number, vuelo: V = [0, 0], largo = 1): void {
  const { H } = marco(piv, inc);
  /* La melena son mechones sueltos, no un bloque (25-dic-2026: «extremadamente tieso»; ondular el borde de una sola
     masa no bastaba, seguía moviéndose entera como una tabla). Ocho mechones en dos capas, cada uno con su propia onda
     y su fase, que se estrechan hacia la punta y acaban en un rizo; abajo quedan huecos entre ellos. La inercia crece
     hacia la punta y cada mechón se mece a su ritmo con el tiempo. */
  const L = largo;
  /* La inercia dobla cada mechón como una cuerda desde la raíz, más hacia la punta, sin estirarlo: conserva su largo y
     sus ondas (28-dic-2026, el usuario: «no le estires el pelo, se ve incluso más tieso»; antes se arrastraban las
     puntas hacia atrás y la melena se alargaba como una sábana). Cada mechón se dobla un poco distinto (tira) */
  const giroPelo = Math.max(-0.6, Math.min(0.95, -vuelo[0] * 0.075 + Math.max(0, -vuelo[1]) * 0.04 - Math.max(0, vuelo[1]) * 0.03));
  // el arranque, detrás de la cabeza: une las raíces para que no queden huecos arriba
  // (28-dic-2026, «redúcele un poco el volumen del pelo, sobre todo en la cabeza, pero no le toques las ondas»: la raíz
  // y la coronilla, más ceñidas al cráneo; la melena, un pelín más fina)
  poligono(g, curvaSuave([H(-1, 9), H(-6.2, 8.4), H(-9, 5.4), H(-10.4, 0), H(-10.2, -5), H(-2, -6), H(2, -2), H(2, 3.5)], 3), RYN.peloS);
  /* Ondas como en sus dibujos (28-dic-2026): dos eses y media a lo largo de la melena, casi en fase entre mechones para
     que se lean como ondas de todo el pelo; la melena se abre hacia abajo (abre) y el borde de fuera queda en lóbulos.
     Para que no parezcan algas (la misma onda en todos, como cintas): cada mechón con su amplitud y su largo de onda
     (vari), y quieta casi no se mueve, solo se mece entera. Con viento las ondas viajan de la raíz a la punta, se
     estiran y aplanan, y las puntas aletean. */
  const viento = Math.min(1.2, vientoPelo);
  const mechon = (x: number, largoM: number, ancho: number, fase: number, abre: number, color: string, luz: string | null, vari: number) => {
    const n = 18, izq: V[] = [], der: V[] = [], centro: V[] = [], fases: number[] = [];
    // las ondas no se aplanan con el viento: el mechón solo se dobla, y las ondas corren un poco hacia la punta
    const amp = 2.3 * (0.8 + vari * 0.4), kOnda = 15 * (0.88 + vari * 0.24);
    const corre = 0.012 + viento * 0.08, tira = 0.85 + vari * 0.3;
    const mece = Math.sin(tiempoPelo / 46 + fase * 1.3) * 0.06;
    const ds = (largoM * L) / n;
    // la cuerda: cada tramo baja girado un poco más que el anterior, hacia atrás (−a) con la inercia
    let pa = x, pb = 4;
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      if (k > 0) {
        const phi = (giroPelo * tira + mece) * Math.pow(t, 1.3) + Math.sin(tiempoPelo * 0.4 + fase * 1.7 + t * 6) * viento * 0.07 * t;
        pa += -Math.sin(phi) * ds + (abre * 0.85 * (2 * t - 1 / n)) / n;   // abre: la melena se abre hacia abajo
        pb += -Math.cos(phi) * ds;
      }
      const f = t * kOnda - tiempoPelo * corre - fase * 0.55;
      const onda = Math.sin(f) * amp * Math.min(1, t * 2.2);
      // la onda, de lado respecto a la dirección del mechón
      const phiAqui = (giroPelo * tira + mece) * Math.pow(t, 1.3);
      centro.push(H(pa + Math.cos(phiAqui) * onda, pb - Math.sin(phiAqui) * onda));
      fases.push(f);
    }
    for (let k = 0; k <= n; k++) {
      const a = centro[Math.max(0, k - 1)], b = centro[Math.min(n, k + 1)];
      // anchos y solapados (una melena con volumen); se estrechan solo al final, en una punta redonda
      const t = k / n, d = uni(res(b, a)), nn: V = [-d[1], d[0]], w = (ancho * 0.92 + 1.4) * (t < 0.7 ? 1 : 1 - ((t - 0.7) / 0.3) * 0.7) / 2;
      izq.push(sum(centro[k], por(nn, w))); der.push(sum(centro[k], por(nn, -w)));
    }
    poligono(g, curvaSuave([...izq, ...der.reverse()], 2), color);
    // el brillo solo en la cresta de cada onda, a trazos (de punta a punta parecía la raya de una cinta)
    // y una sombra en el hueco de la onda: así se leen como rizos con volumen y no como cintas planas
    if (luz) for (let k = 3; k < n; k++) {
      const c0 = Math.cos(fases[k]), c1 = Math.cos(fases[k + 1]);
      if (c0 > 0.25 && c1 > 0.25) linea(g, ...centro[k], ...centro[k + 1], k > n * 0.55 ? RYN.peloC : luz, 1);
      else if (c0 < -0.55 && c1 < -0.55) linea(g, ...centro[k], ...centro[k + 1], RYN.peloS, 1);
    }
  };
  // capa de atrás (oscura): la más ancha, llega por detrás de todo el cuerpo hasta casi las rodillas; el primero cae
  // por detrás del hombro de delante y asoma por ese lado, como en sus dibujos, donde el pelo enmarca todo el cuerpo
  mechon(5.6, 26, 3.4, 4.4, 1.4, RYN.peloS, null, 0.3);
  mechon(1.4, 34, 3.8, 3.4, 0, RYN.peloS, null, 0.8);
  mechon(-2.4, 37, 4, 2.6, -1, RYN.peloS, null, 0.1);
  mechon(-6, 35, 4, 1.8, -2, RYN.peloS, null, 0.6);
  mechon(-9.4, 38, 4.2, 1, -3, RYN.peloS, null, 0.95);
  mechon(-12, 34, 3.8, 0, -4, RYN.peloS, null, 0.4);
  // capa de delante (tono medio, con luz y puntas ceniza)
  mechon(-11, 32, 3.4, 0.5, -3.4, RYN.pelo, RYN.peloL, 0.7);
  mechon(-8.2, 35, 3.6, 1.4, -2, RYN.pelo, RYN.peloL, 0.2);
  mechon(-5, 29, 3.2, 2.2, -1, RYN.pelo, RYN.peloL, 0.5);
}
/* La cara de Ryn, de tres cuartos mirando a la derecha: once columnas (de x -4 a 6 desde el centro de la cabeza) y
   doce filas (de y -5 a 6). s piel, d piel en sombra, w blanco del ojo, a iris ámbar, p pupila, l pestaña, b ceja, m
   boca, r rubor, n sombra de la nariz, x piercing, h y k el flequillo. */
const CARA_BASE = [
  // las dos filas de arriba ya son flequillo (h pelo, k sombra de mechón): la frente queda tapada hasta las cejas
  // incline como incline la cabeza (con piel aquí se veía «frentona»)
  "hhkhhhhkhh.",
  "hkhhkhhhkhh",
  "dxbbsssbbss",
  "dxsssssssss",
  "dslllsslllss".slice(0, 11),
  "dswapsswaps",
  "dswapsswaps",
  "ddssssssnss",
  "ddrsssssrss",
  ".ddssmmsss.",
  "..ddssxss..",
  "...ddsss...",
];
export function cabezaRyn(g: CanvasRenderingContext2D, piv: V, inc: number, cara: CaraRyn = {}, pelo: V = [0, 0]): { boca: V } {
  const { H } = marco(piv, inc);
  /* De tres cuartos de frente, como Torvrena y Cassius (24-dic-2026: de perfil puro desentonaba): la cara mira a la
     cámara y un poco hacia delante, con los dos ojos enteros; la oreja de este lado sale hacia atrás y la del otro
     asoma por delante, detrás de la cara, como en los retratos con las dos orejas abiertas */
  const px = (p: V, c: string, w = 1, h = 1) => rect(g, Math.round(p[0]), Math.round(p[1]), w, h, c);
  // la cara, dibujada a mano píxel a píxel (24-dic-2026). Girando cada rasgo con la inclinación de la cabeza, a tan
  // pocos píxeles se deformaba: los ojos a distinta altura, un ojo enorme, la boca torcida. Es una plantilla recta de
  // tres cuartos mirando a la derecha; la inclinación solo la sube o la baja un píxel. Cada expresión cambia sus píxeles
  const filas = CARA_BASE.map((f) => f.split(""));
  const pon = (x: number, y: number, c: string) => { const f = filas[y + 5]; if (f && x + 4 >= 0 && x + 4 < f.length) f[x + 4] = c; };
  const ojos = cara.ojos ?? "abiertos";
  /* las caras según la situación (28-dic-2026, el usuario: «aunque tiene su encanto esa cara tan altanera, le daría una
     cara más acorde a la situación en algunos momentos»): dolor, sorpresa, esfuerzo, concentración y fastidio */
  if (ojos === "apretados") {
    for (const x of [-2, -1, 0, 3, 4, 5]) { pon(x, -1, "s"); pon(x, 0, "s"); pon(x, 1, "s"); }
    pon(-2, -1, "l"); pon(-1, 0, "l"); pon(0, 0, "l"); pon(-2, 1, "l");    // «>»
    pon(5, -1, "l"); pon(4, 0, "l"); pon(3, 0, "l"); pon(5, 1, "l");       // «<»
    // las cejas suben por dentro (de pena o de dolor)
    pon(-2, -3, "s"); pon(-2, -2, "b"); pon(5, -3, "s"); pon(5, -2, "b");
  } else if (ojos === "sorpresa") {
    // sin párpado: el ojo entero, con blanco a los dos lados del iris; la ceja queda lejos
    for (const x of [-2, -1, 0, 3, 4, 5]) pon(x, -1, "s");
    pon(-2, -1, "l"); pon(5, -1, "l");
    pon(-2, 0, "w"); pon(-1, 0, "a"); pon(0, 0, "w"); pon(-2, 1, "w"); pon(-1, 1, "p"); pon(0, 1, "w");
    pon(3, 0, "w"); pon(4, 0, "a"); pon(5, 0, "w"); pon(3, 1, "w"); pon(4, 1, "p"); pon(5, 1, "w");
  } else if (ojos === "atentos") {
    // el párpado fino: solo la pestaña de fuera
    pon(0, -1, "s"); pon(3, -1, "s"); pon(-1, -1, "s"); pon(4, -1, "s");
  } else if (ojos !== "abiertos") {
    // los párpados bajan: la pestaña pasa a la fila del ojo y queda una fila de iris (entornados) o ninguna (cerrados)
    for (const x of [-2, -1, 0, 3, 4, 5]) { pon(x, -1, "s"); pon(x, 0, "l"); pon(x, 1, ojos === "cerrados" ? "s" : "s"); }
    if (ojos === "entornados") { pon(-2, 1, "w"); pon(-1, 1, "a"); pon(0, 1, "p"); pon(3, 1, "w"); pon(4, 1, "a"); pon(5, 1, "p"); }
  }
  if (cara.ceno) {
    // el ceño: las cejas bajan hacia la nariz
    pon(-2, -3, "b"); pon(-1, -3, "b"); pon(0, -2, "b"); pon(3, -2, "b"); pon(4, -3, "b"); pon(5, -3, "b");
    pon(0, -3, "s"); pon(4, -2, "s");
  }
  const boca = cara.boca ?? "seria";
  if (boca === "sonrisa") { pon(3, 3, "m"); }
  // la boca abierta: oscura con la lengua abajo (con un píxel blanco arriba parecía tener un solo diente)
  else if (boca === "orden") { for (const x of [1, 2, 3]) { pon(x, 3, "o"); pon(x, 4, "o"); } pon(2, 4, "m"); }
  else if (boca === "o") { pon(1, 4, "o"); pon(2, 4, "o"); pon(1, 3, "o"); pon(2, 3, "o"); }
  else if (boca === "mueca") { pon(1, 4, "m"); pon(2, 4, "m"); pon(0, 5, "m"); pon(3, 5, "m"); }
  else if (boca === "dientes") { pon(0, 4, "m"); pon(1, 4, "w"); pon(2, 4, "w"); pon(3, 4, "m"); }
  if (cara.rubor === false) { pon(-2, 3, "s"); pon(4, 3, "s"); }
  const COLOR: Record<string, string> = {
    s: RYN.piel, d: RYN.pielS, w: RYN.blanco, a: RYN.ojo, p: RYN.ojoS, l: RYN.ceja, b: RYN.pelo, m: RYN.labio,
    o: RYN.ceja, r: RYN.rubor, n: RYN.pielS, x: RYN.plata, h: RYN.pelo, k: RYN.peloS,
  };
  const x0 = Math.round(piv[0]) - 4, y0 = Math.round(piv[1]) - 5 + Math.max(-1, Math.min(1, Math.round(inc * 4)));
  filas.forEach((f, y) => f.forEach((ch, x) => { if (ch !== ".") rect(g, x0 + x, y0 + y, 1, 1, COLOR[ch]); }));
  /* El pelo de delante, rehecho con sus referencias (25-dic-2026: «se sigue viendo muy distinto»). En los dibujos el
     pelo es un volumen grande y redondo alrededor de la cabeza, más ancho que la cara por los dos lados, que cae en dos
     mechones gruesos y ondulados a ambos lados de la cara hasta el pecho; la cara queda enmarcada dentro y las orejas
     salen horizontales a través del pelo. Antes era un casquete plano con dos mechones finos como hilos. */
  const vp: V = [pelo[0] * 0.5, pelo[1] * 0.5];
  const vf: V = [Math.max(0, vp[0]), vp[1]];   // el mechón del otro lado nunca se mete en la cara
  // la coronilla: grande y redonda, con el flequillo que baja en picos hasta las cejas (la raya, del lado de allá)
  // (con menos volumen que la primera versión, que la hacía cabezona)
  poligono(g, curvaSuave([H(-7, 0), H(-7.3, 5.2), H(-5.4, 9), H(-0.5, 10.1), H(4.5, 9.1), H(6.9, 6.1), H(7, 3), H(7, 3.8), H(6, 2.9), H(5, 3.9), H(3.8, 2.9), H(2.6, 3.9), H(1.2, 3), H(0, 3.9), H(-1.4, 3.2), H(-3.4, 3.6), H(-5, 1.6)], 3), RYN.pelo);
  linea(g, ...H(-5.2, 7.9), ...H(-1.4, 9.4), RYN.peloL, 1);
  linea(g, ...H(-6.6, 4.9), ...H(-5, 8.3), RYN.peloL, 1);
  linea(g, ...H(5.4, 7.4), ...H(3.6, 5.4), RYN.peloS, 1);
  // la mecha crema: nace en la raya y baja barriendo la frente hacia este lado
  const mecha = curvaSuave([H(3.4, 9.7), H(1.4, 8.7), H(-1.2, 7), H(-3.2, 4.8)], 3);
  for (let k = 0; k + 1 < mecha.length; k++) linea(g, ...mecha[k], ...mecha[k + 1], RYN.mecha, 2);
  linea(g, ...H(2.8, 9), ...H(-2.6, 4.6), RYN.mechaS, 1);
  /* Los dos mechones que enmarcan la cara (28-dic-2026, con sus dibujos): caen ondulados por delante de los hombros
     hasta el pecho, en eses como el resto de la melena, y se afilan en una punta; el de este lado lleva la mecha crema
     arriba y se aclara a ceniza hacia la punta, como el de la izquierda del dibujo de su ropa */
  const mechonLado = (x0: number, x1: number, largo: number, v: V, ceniza: boolean, fase: number) => {
    const n = 10, dentro: V[] = [], fuera: V[] = [], centro: V[] = [];
    for (let k = 0; k <= n; k++) {
      const t = k / n, y = 3.6 - t * largo, ancho = (x1 - x0) * (1 - t * 0.7);
      const o = Math.sin(t * 7.5 + fase + tiempoPelo / 14) * 1.3 * Math.min(1, t * 2.5);
      const base = sum(H(x0 + o, y), por(v, t));
      dentro.push(base); fuera.push(sum(base, por(res(H(1, 0), H(0, 0)), ancho))); centro.push(sum(base, por(res(H(1, 0), H(0, 0)), ancho / 2)));
    }
    const punta = sum(H(x0 + (x1 - x0) * 0.15 + Math.sin(7.5 + fase + tiempoPelo / 14) * 1.3, 3.6 - largo - 2), v);
    poligono(g, curvaSuave([...dentro, punta, ...fuera.reverse()], 3), RYN.pelo);
    const c = curvaSuave(centro.slice(1), 2);
    for (let k = 0; k + 1 < c.length; k++) {
      const t = k / (c.length - 1);
      if (ceniza) linea(g, ...c[k], ...c[k + 1], t < 0.3 ? RYN.mecha : t < 0.55 ? RYN.peloC : RYN.peloCS, t < 0.6 ? 2 : 1);
      else if (t > 0.15) linea(g, ...c[k], ...c[k + 1], t > 0.6 ? RYN.peloL : RYN.peloS, 1);
    }
  };
  mechonLado(-5.8, -3.2, 13, vp, true, 0.4);
  mechonLado(6.2, 8.8, 15, vf, false, 1.6);
  /* Las «alitas» (28-dic-2026, el usuario, con sus dibujos de referencia): un mechón a cada lado, justo encima de la
     oreja, que se levanta hacia arriba y un poco hacia fuera en forma de media luna, ancho en la raíz y acabado en
     punta. Del color del pelo, con su filo oscuro y una luz por dentro de la curva. Lo que no eran: dos hilos finos
     (parecían astas), un ala grande, un rizo que colgaba («flácidas») ni una nubecita de rizos en la raíz. */
  const ala = (base: V, tip: V, curva: V, ancho: number) => {
    const m = Math.sin(tiempoPelo / 18) * 0.25;
    const n = 8, c: V[] = [];
    for (let k = 0; k <= n; k++) {
      const t = k / n, u = 1 - t;
      // bezier cuadrática: base, control (curva), punta; la punta se mece un poco
      c.push(H(u * u * base[0] + 2 * u * t * curva[0] + t * t * (tip[0] + m), u * u * base[1] + 2 * u * t * curva[1] + t * t * tip[1]));
    }
    const cinta = (extra: number): V[] => {
      const izq: V[] = [], der: V[] = [];
      c.forEach((q, i) => {
        const a = c[Math.max(0, i - 1)], b = c[Math.min(n, i + 1)], d = uni(res(b, a)), nn: V = [-d[1], d[0]];
        const w = ancho * (1 - i / n) + extra;
        izq.push(sum(q, por(nn, w))); der.push(sum(q, por(nn, -w)));
      });
      return [...izq, ...der.reverse()];
    };
    poligono(g, cinta(0.8), RYN.peloS);
    poligono(g, cinta(0), RYN.pelo);
    for (let k = 1; k + 2 < c.length; k++) linea(g, ...c[k], ...c[k + 1], RYN.peloL, 1);
  };
  // (28-dic-2026: «un pelín más pequeñas y delgadas»)
  // la oreja del otro lado apunta hacia el fondo: se ve corta, en escorzo, una punta ancha que asoma por detrás del pelo
  // (larga y fina parecía una antena)
  // (asoma por fuera del volumen del pelo, como en sus referencias)
  // horizontal, a la altura de los ojos (en diagonal hacia arriba parecía un cuerno)
  // (29-dic-2026, el usuario: «achícale un poco las orejas, parecen cachos más que orejas»: más cortas y finas; y después
  // «están muy arriba, parecen cuernos»: bajan a la altura de los ojos y casi horizontales)
  // y «se siente que salen de su frente»: nacen por fuera del borde de la cara, a la altura de los ojos y la nariz
  poligono(g, [H(6.2, 0), H(10.6, 0.2), H(10.2, -0.6), H(6.4, -1.8)], RYN.piel);
  linea(g, ...H(7, -0.6), ...H(9.8, -0.2), RYN.pielS, 1);
  // la oreja de este lado: larga y horizontal, atravesando el pelo, con la fila de aritos del borde
  poligono(g, [H(-4, -0.4), H(-4.8, 0.6), H(-11, 1.2), H(-10.5, 0.4), H(-5.2, -2.4), H(-4, -2.4)], RYN.piel);
  linea(g, ...H(-5, -0.8), ...H(-9.8, 0.5), RYN.pielS, 1);
  for (const p of [H(-5.8, -1.4), H(-7.3, -0.8), H(-8.8, -0.3)]) px(p, RYN.plata);
  // las alitas, apoyadas en la oreja (29-dic-2026, el usuario: «se supone que se apoyan en su oreja para tener esa
  // forma»): nacen justo encima de la raíz de la oreja, se dibujan después de ella y se curvan hacia arriba desde ahí
  ala([-5.6, 0.6], [-9.6, 4.8], [-9.6, 1.4], 1.1);   // la de este lado, sobre la oreja larga
  ala([7, 0.4], [9.8, 4.2], [10, 0.8], 0.95);        // la del otro lado, sobre la otra oreja
  // el mechón de la frente (sus retratos y las referencias): sale del flequillo y baja entre los dos ojos hasta la
  // nariz, curvado; dibujado a mano sobre la plantilla de la cara, sin tapar los ojos
  const MECHON: [number, number, string][] = [
    [0, -6, "p"], [1, -6, "p"], [0, -5, "p"], [1, -5, "l"], [2, -5, "p"], [1, -4, "l"], [2, -4, "p"],
    [1, -3, "p"], [2, -3, "p"], [2, -2, "p"], [1, -2, "s"], [2, -1, "p"], [2, 0, "p"], [2, 1, "s"], [3, 1, "p"], [3, 2, "s"],
  ];
  const fx = Math.round(piv[0]), fy = Math.round(piv[1]) + Math.max(-1, Math.min(1, Math.round(inc * 4)));
  for (const [x, y, c] of MECHON) rect(g, fx + x, fy + y, 1, 1, c === "l" ? RYN.peloL : c === "s" ? RYN.peloS : RYN.pelo);
  return { boca: H(3, -3.4) };
}

/* ---------- Cuerpo ----------
   N: base del cuello; W: el talle alto del vestido (bajo el pecho); C: la cadera. */
export function gargantilla(g: CanvasRenderingContext2D, N: V, inc: number): void {
  const d: V = [Math.cos(inc), Math.sin(inc)];
  const a = sum(N, sum(por(d, -2.4), [0, -2])), b = sum(N, sum(por(d, 2.6), [0, -2.4]));
  linea(g, ...a, ...b, RYN.banda, 2);
  const anilla = sum(lerp(a, b, 0.65), [0, 1.4]);
  rect(g, Math.round(anilla[0]), Math.round(anilla[1]), 1, 1, RYN.plata);
}
export function torsoRyn(g: CanvasRenderingContext2D, N: V, W: V, frente = 0.4): void {
  const d = uni(res(N, W)), n: V = [-d[1], d[0]];   // n: hacia delante del pecho
  const T = (base: V, a: number, b: number): V => sum(sum(base, por(n, a)), por(d, b));
  // cuello
  poligono(g, [T(N, -1.6, 3.2), T(N, 1.8, 3.2), T(N, 2, -1), T(N, -1.6, -1)], RYN.pielS);
  // el corpiño: hombros, el pecho que se adelanta y el talle; la cara de atrás en sombra
  // de tres cuartos de frente se ve más ancho (los dos hombros); de perfil, estrecho y con el pecho adelantado
  // un poco más anchita (24-dic-2026), sin sobrepeso
  const ancho = 4.6 + frente * 1.4, pecho = T(lerp(N, W, 0.45), 4.2 + (1 - frente) * 0.8, 0);
  poligono(g, [T(N, -ancho, 0), T(N, ancho - 0.6, 0), pecho, T(W, 3.6 + frente * 0.6, 0), T(W, -3.8 - frente * 0.6, 0)], RYN.corpino);
  poligono(g, [T(N, -ancho, 0), T(N, -ancho + 2.2, 0), T(W, -1.6, 0), T(W, -3 - frente * 0.6, 0)], RYN.corpinoS);
  linea(g, ...T(N, 1.2, -1.5), ...T(lerp(N, W, 0.55), 2.2, 0), RYN.corpinoL, 1);
  // el escote cuadrado con su ribete claro, más centrado cuanto más de frente
  const e0 = -1.4 - frente * 1.2, e1 = 2.4 + frente * 0.6;
  poligono(g, [T(N, e0, -0.5), T(N, e1, -0.5), T(N, e1 + 0.2, -3.2), T(N, e0 + 0.2, -3.2)], RYN.piel);
  linea(g, ...T(N, e0, -3.4), ...T(N, e1 + 0.3, -3.4), RYN.mangaL, 1);
  // la banda verde del talle
  poligono(g, [T(W, -4.2 - frente * 0.6, 0.8), T(W, 4 + frente * 0.6, 0.8), T(W, 4 + frente * 0.6, -1), T(W, -4.2 - frente * 0.6, -1)], RYN.banda);
  linea(g, ...T(W, -4.2 - frente * 0.6, -1), ...T(W, 4 + frente * 0.6, -1), RYN.bandaS, 1);
}

/* La falda larga: tela desde el talle hasta los tobillos, en forma de A. El bajo es una curva de cinco puntos que se
   queda atrás con la inercia (más cuanto más abajo), ondula siempre un poco, se apoya en la rodilla que sube y deja
   ver los pies. Como la falda de Torvrena y el poncho de Cassius: cuelga, nunca es una bandera. */
/* piernas: [cadera, rodilla, tobillo] de cada pierna, en píxeles del lienzo, para que la tela cubra muslos y espinillas */
export interface OpcionesFalda { vuelo?: V; rodillas?: V[]; largo?: number; abre?: number; piernas?: [V, V, V][] }
export function faldaRyn(g: CanvasRenderingContext2D, W: V, C: V, suelo: number, o: OpcionesFalda = {}): void {
  const v0 = o.vuelo ?? [0, 0];
  const vuelo: V = [Math.max(-8, Math.min(5, v0[0])), Math.max(-6, Math.min(3, v0[1]))];
  const d = uni(res(W, C)), n: V = [-d[1], d[0]];
  const T = (base: V, a: number, b: number): V => sum(sum(base, por(n, a)), por(d, b));
  const abre = o.abre ?? 0;
  // el bajo, a la altura de los tobillos (o donde diga largo), con su caída entre puntas
  const yBajo = Math.min(suelo - 2, C[1] + (suelo - C[1]) * (o.largo ?? 1) - 1.5);
  const base: V = [C[0], yBajo];
  const onda = (i: number) => Math.sin(tiempoPelo / 7 + i * 1.2) * (0.4 + Math.min(1.2, Math.abs(vuelo[0]) * 0.15));
  // en A: estrecha en el talle y con vuelo abajo (con poco vuelo se leía como un tubo)
  const bajo: V[] = [[base[0] + 8.5 + abre, base[1] - 0.8], [base[0] + 4, base[1] + 0.8], [base[0] - 0.5, base[1] + 0.6], [base[0] - 5.5, base[1] + 0.8], [base[0] - 10 - abre, base[1] - 0.8]].map((p, i) => {
    const w = vuelo[0] < 0 ? [0.3, 0.5, 0.7, 0.9, 1][i] : [1, 0.9, 0.7, 0.5, 0.3][i];
    return sum(p as V, [vuelo[0] * w, vuelo[1] * w + onda(i)]);
  });
  for (const R of o.rodillas ?? []) {
    // la rodilla que sube por delante levanta la tela
    if (R[0] - C[0] > 3 && R[1] < bajo[0][1] - 2) { bajo[0] = lerp(bajo[0], sum(R, [2, 2]), 0.85); bajo[1] = lerp(bajo[1], sum(R, [0, 3]), 0.5); }
  }
  const curva = curvaSuave(bajo, 4);
  DEPURA_FALDA.bajo = curva;
  // los costados: del talle a media altura y al bajo. Donde un muslo o una espinilla asoma por el costado unos pocos
  // píxeles, la tela se apoya en él y lo cubre (27-dic-2026, el usuario: «se le sale un poco la pierna atravesando la
  // falda»). Si asoma mucho es a propósito (una patada): la pierna sale por debajo, con la falda levantada
  const delante = [T(W, 4, 0), lerp(T(W, 4.2, 0), bajo[0], 0.5), curva[0]], detras = [T(W, -4, 0), lerp(T(W, -4.2, 0), bajo[4], 0.5), curva[curva.length - 1]];
  const bordeX = (c: V[], y: number): number => {
    if (y <= c[0][1]) return c[0][0];
    for (let i = 0; i + 1 < c.length; i++) if (y <= c[i + 1][1]) return c[i][0] + ((y - c[i][1]) / Math.max(0.01, c[i + 1][1] - c[i][1])) * (c[i + 1][0] - c[i][0]);
    return c[c.length - 1][0];
  };
  const costado = (c: V[], lado: 1 | -1): V[] => {
    const tramos = new Map<number, number>();
    for (const [cad, rod, tob] of o.piernas ?? []) {
      for (const [p0, p1, w0, w1] of [[cad, rod, 2.8, 2.1], [rod, tob, 2.1, 1.5]] as [V, V, number, number][]) {
        const pasos = Math.max(2, Math.ceil(Math.hypot(p1[0] - p0[0], p1[1] - p0[1])));
        for (let i = 0; i <= pasos; i++) {
          const k = i / pasos, x = p0[0] + (p1[0] - p0[0]) * k, y = p0[1] + (p1[1] - p0[1]) * k, w = w0 + (w1 - w0) * k + 0.9;
          if (y < c[0][1] + 1 || y > c[2][1] - 0.5) continue;
          const borde = bordeX(c, y), sale = lado > 0 ? x + w - borde : borde - (x - w);
          if (sale <= 0 || sale > 6) continue;
          const yy = Math.round(y / 2) * 2, xx = x + w * lado, ya = tramos.get(yy);
          if (ya === undefined || (lado > 0 ? xx > ya : xx < ya)) tramos.set(yy, xx);
        }
      }
    }
    const pts: V[] = [c[1], ...[...tramos].map(([y, x]) => [x, y] as V)].sort((a, b) => a[1] - b[1]);
    return pts.map((q) => [lado > 0 ? Math.max(q[0], bordeX(c, q[1])) : Math.min(q[0], bordeX(c, q[1])), q[1]] as V);
  };
  const lados: V[] = [delante[0], ...costado(delante, 1), ...curva, ...costado(detras, -1).reverse(), detras[0]];
  const centro = lerp(W, base, 0.45);
  // un solo polígono (con triángulos en abanico quedaban rendijas de un píxel por las que se veía la pierna), y el
  // abanico encima por si el contorno se cruzara con mucho vuelo
  poligono(g, lados, RYN.falda);
  for (let k = 0; k < lados.length; k++) poligono(g, [centro, lados[k], lados[(k + 1) % lados.length]], RYN.falda);
  // la tela envuelve las piernas: el muslo siempre (en una patada, con el muslo casi horizontal, solo la mitad: la pierna
  // sale por debajo) y la espinilla hasta el bajo si va más o menos vertical
  const yBajoEn = (x: number): number => {
    let q = curva[0], dd = Infinity;
    for (const c of curva) if (Math.abs(c[0] - x) < dd) { dd = Math.abs(c[0] - x); q = c; }
    return q[1];
  };
  const tubo = (a: V, b: V, r: number) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 0.5) return;
    const nn: V = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
    poligono(g, [sum(a, por(nn, r)), sum(b, por(nn, r)), sum(b, por(nn, -r)), sum(a, por(nn, -r))], RYN.falda);
    disco(g, b[0], b[1], Math.max(1, Math.round(r - 0.4)), RYN.falda);
  };
  for (const [cad, rod, tob] of o.piernas ?? []) {
    const lm = Math.hypot(rod[0] - cad[0], rod[1] - cad[1]) || 1, vertical = Math.abs(rod[1] - cad[1]) / lm;
    // patada: muslo casi horizontal, el pie en el aire y la pierna estirada (arrodillada, el pie sigue en el suelo; con
    // las piernas recogidas en el aire, la pierna no se estira)
    const patada = vertical < 0.45 && tob[1] < suelo - 6 && Math.hypot(tob[0] - cad[0], tob[1] - cad[1]) > 15;
    tubo(cad, lerp(cad, rod, patada ? 0.5 : 1), 3.7);
    if (patada) continue;
    const lp = Math.hypot(tob[0] - rod[0], tob[1] - rod[1]) || 1, vp = Math.abs(tob[1] - rod[1]) / lp;
    if (vp < 0.6) continue;
    const hy = yBajoEn(tob[0]) - 0.5;
    if (rod[1] >= hy) continue;
    const k = tob[1] > hy ? (hy - rod[1]) / (tob[1] - rod[1]) : 0.8;
    tubo(rod, lerp(rod, tob, Math.min(0.8, k)), 3.1);
  }
  // la mitad de atrás en sombra y los pliegues que caen del talle
  poligono(g, [T(W, -3.2, 0), T(W, -0.6, 0), lerp(bajo[2], bajo[3], 0.5), bajo[4], lerp(T(W, -3.4, 0), bajo[4], 0.5)], RYN.faldaS);
  linea(g, ...T(W, 1.4, -1), ...lerp(bajo[1], bajo[2], 0.4), RYN.faldaS, 1);
  linea(g, ...T(W, 2.6, -1.5), ...lerp(bajo[0], bajo[1], 0.4), RYN.faldaL, 1);
  for (let k = 0; k + 1 < curva.length; k++) linea(g, ...curva[k], ...curva[k + 1], RYN.faldaS, 1);
}

/* Brazo: hombro abullonado del corpiño, manga larga y suelta verde salvia que cuelga del antebrazo, y la mano. El
   cercano lleva un contorno propio para separarse del cuerpo. */
export type ManoRyn = "abierta" | "puno" | "agarre" | "senala" | "palma";   // palma: abierta con los dedos hacia arriba («¡alto!»)
export function brazoRyn(g: CanvasRenderingContext2D, hom: V, codo: V, m: V, cerca: boolean, tipo: ManoRyn = "abierta", caida: V = [0, 1]): void {
  const [c, cs, cl] = cerca ? [RYN.manga, RYN.mangaS, RYN.mangaL] : [RYN.mangaS, "#5f7563", null];
  const dc = uni(res(m, codo)), nb: V = [-dc[1], dc[0]];
  const muneca = sum(m, por(dc, -2));
  if (cerca) { miembro(g, hom, codo, 2.6, 2.2, "#0a0710", "#0a0710", null); miembro(g, codo, muneca, 2.2, 2.2, "#0a0710", "#0a0710", null); }
  // la manga suelta: un paño que cuelga del antebrazo hacia abajo (o hacia donde lo lleve la inercia)
  const cae = uni(caida);
  const borde = [lerp(codo, muneca, 0.15), muneca, sum(muneca, por(cae, 5.5)), sum(lerp(codo, muneca, 0.5), por(cae, 4))];
  poligono(g, borde, cerca ? RYN.mangaS : "#5f7563");
  miembro(g, hom, codo, 2, 1.7, c, cs, cl, 0.1, 1);
  miembro(g, codo, muneca, 1.7, 1.9, c, cs, cl, 0, 1);
  linea(g, ...sum(muneca, por(nb, -1.6)), ...sum(muneca, por(nb, 1.6)), cs, 1);
  // el hombro abullonado
  disco(g, hom[0], hom[1], 2.4, cerca ? RYN.corpino : RYN.corpinoS);
  if (cerca) rect(g, Math.round(hom[0]) - 1, Math.round(hom[1]) - 2, 2, 1, RYN.corpinoL);
  manoRyn(g, m, dc, cerca, tipo);
}
export function manoRyn(g: CanvasRenderingContext2D, m: V, dir: V, cerca: boolean, tipo: ManoRyn): void {
  const k = cerca ? RYN.piel : RYN.pielS, ks = cerca ? RYN.pielS : "#8c5c3e";
  const n: V = [-dir[1], dir[0]];
  if (tipo === "senala") {
    // el índice estirado que señala; los demás dedos recogidos
    disco(g, m[0], m[1], 1.4, k);
    linea(g, ...sum(m, por(dir, 1)), ...sum(m, por(dir, 4.2)), k, 1);
    rect(g, Math.round(m[0] - n[0]), Math.round(m[1] - n[1]), 1, 1, ks);
    return;
  }
  if (tipo === "palma") {
    // la palma de cara al rival: los dedos hacia arriba, sea cual sea el antebrazo
    const arriba: V = n[1] < 0 ? n : [-n[0], -n[1]];
    disco(g, m[0], m[1], 1.4, k);
    for (const j of [-1, 0, 1]) linea(g, ...sum(sum(m, por(arriba, 1)), por(dir, j * 0.9)), ...sum(sum(m, por(arriba, 3.2)), por(dir, j * 1.2)), k, 1);
    rect(g, Math.round(m[0] - dir[0]), Math.round(m[1] - dir[1]), 1, 1, ks);
    return;
  }
  if (tipo === "abierta") {
    disco(g, m[0], m[1], 1.4, k);
    for (const j of [-1, 0, 1]) linea(g, ...sum(sum(m, por(dir, 1)), por(n, j * 0.9)), ...sum(sum(m, por(dir, 3)), por(n, j * 1.3)), k, 1);
    return;
  }
  disco(g, m[0], m[1], 1.5, k);
  rect(g, Math.round(m[0] + n[0]), Math.round(m[1] + n[1]), 1, 1, ks);
}
/* Pierna: bajo la falda solo asoman la pantorrilla y el zapato; con la falda levantada se ve la pierna entera */
/* Para la comprobación de la falda (tools/brawl-falda-ryn.ts): qué se está pintando y por dónde va el bajo */
export const DEPURA_FALDA = { capa: "", bajo: [] as V[] };
export function piernaRyn(g: CanvasRenderingContext2D, cad: V, rod: V, tob: V, punta: V, cerca: boolean): void {
  DEPURA_FALDA.capa = "pierna";
  const k = cerca ? RYN.piel : RYN.pielS, ks = cerca ? RYN.pielS : "#8c5c3e";
  miembro(g, cad, rod, 2.8, 2.1, k, ks, null, 0, -1);
  miembro(g, rod, tob, 2.1, 1.5, k, ks, null, 0, -1);
  const d = uni(res(punta, tob)), n: V = [-d[1], d[0]];
  poligono(g, [sum(tob, por(n, -1.4)), sum(punta, por(n, -0.6)), sum(punta, por(n, 0.9)), sum(tob, por(n, 1.4))], cerca ? RYN.zapato : RYN.zapatoS);
  DEPURA_FALDA.capa = "";
}

/* ---------- La daga y el laúd ---------- */
/* La daga en la mano: hoja corta y fina, cruz pequeña y empuñadura de cuero. ang: hacia dónde apunta la hoja */
export function dagaRyn(g: CanvasRenderingContext2D, m: V, ang: number): V {
  const d: V = [Math.cos(ang), Math.sin(ang)], n: V = [-d[1], d[0]];
  linea(g, ...sum(m, por(d, -2.5)), ...sum(m, por(d, 0.5)), RYN.empuno, 2);
  linea(g, ...sum(sum(m, por(d, 1)), por(n, -1.6)), ...sum(sum(m, por(d, 1)), por(n, 1.6)), RYN.plataS, 1);
  const punta = sum(m, por(d, 7.5));
  poligono(g, [sum(sum(m, por(d, 1.5)), por(n, -1)), sum(sum(m, por(d, 1.5)), por(n, 1)), punta], RYN.hoja);
  linea(g, ...sum(m, por(d, 1.8)), ...sum(m, por(d, 6.5)), RYN.hojaS, 1);
  return punta;
}
/* El laúd: caja en forma de pera, mástil y clavijero doblado hacia atrás. base: centro de la caja; ang: hacia dónde va el
   mástil */
export function laudRyn(g: CanvasRenderingContext2D, base: V, ang: number, cuerdas = true, escala = 1, contorno = false): void {
  const d: V = [Math.cos(ang), Math.sin(ang)], n: V = [-d[1], d[0]];
  const L = (a: number, b: number): V => sum(sum(base, por(d, a * escala)), por(n, b * escala));
  // delante del cuerpo, su propio contorno oscuro: la madera se confundía con el corpiño naranja
  if (contorno) {
    const k = (escala + 0.9 / 3.6) / escala, Lc = (a: number, b: number): V => sum(sum(base, por(d, a * escala * k)), por(n, b * escala * k));
    poligono(g, curvaSuave([Lc(4, -2.2), Lc(1, -3.8), Lc(-3, -3.6), Lc(-4.8, 0), Lc(-3, 3.6), Lc(1, 3.8), Lc(4, 2.2)], 3), "#24150c");
    linea(g, ...L(4, 0), ...L(12.5, 0), "#24150c", 4);
    poligono(g, [L(11.5, -2.2), L(16, -3.2), L(16.4, 0.2), L(11.5, 2)], "#24150c");
  }
  poligono(g, curvaSuave([L(4, -2), L(1, -3.6), L(-3, -3.4), L(-4.6, 0), L(-3, 3.4), L(1, 3.6), L(4, 2)], 3), RYN.madera);
  poligono(g, curvaSuave([L(-3, -3.4), L(-4.6, 0), L(-3, 3.4), L(-1, 2)], 3), RYN.maderaS);
  disco(g, L(0.4, 0)[0], L(0.4, 0)[1], 1, RYN.maderaS);
  linea(g, ...L(4, 0), ...L(12, 0), RYN.maderaS, Math.round(2 * escala));
  poligono(g, [L(12, -1.2), L(15, -2.2), L(15.4, -0.8), L(12, 1)], RYN.maderaS);
  if (cuerdas) linea(g, ...L(-2.4, 0), ...L(12, 0), RYN.cuerda, 1);
  if (contorno) linea(g, ...L(3.6, -1.6), ...L(-0.5, -3), RYN.maderaL, 1);   // brillo de la caja
}

/* ---------- La magia del Glamour ---------- */
/* Chispas rosadas y doradas que flotan (la belleza sobrenatural del Manto de majestad y la orden al salir) */
export function chispasGlamour(g: CanvasRenderingContext2D, c: V, r: number, n: number, t: number): void {
  for (let i = 0; i < n; i++) {
    const a = t / 11 + (i * Math.PI * 2) / n, rr = r * (0.7 + 0.3 * Math.sin(t / 7 + i));
    const p: V = [Math.round(c[0] + Math.cos(a) * rr), Math.round(c[1] + Math.sin(a) * rr * 0.8)];
    const col = i % 3 === 0 ? RYN.oro : RYN.glamour;
    rect(g, p[0], p[1], 1, 1, col);
    if (i % 2 === 0) { rect(g, p[0] - 1, p[1], 1, 1, RYN.glamourL); rect(g, p[0] + 1, p[1], 1, 1, RYN.glamourL); rect(g, p[0], p[1] - 1, 1, 1, RYN.glamourL); rect(g, p[0], p[1] + 1, 1, 1, RYN.glamourL); }
  }
}
/* La palabra que sale: anillos de sonido con brillo que se abren desde el dedo (o la boca) hacia el rival */
export function ondaOrden(g: CanvasRenderingContext2D, desde: V, haciaX: number, k: number): void {
  for (let i = 0; i < 3; i++) {
    const kk = Math.max(0, Math.min(1, k - i * 0.18));
    if (kk <= 0) continue;
    const cx = desde[0] + haciaX * (3 + kk * 14), r = 3 + kk * 6;
    for (let a = -60; a <= 60; a += 12) {
      const rad = (a * Math.PI) / 180;
      const p: V = [Math.round(cx + haciaX * Math.cos(rad) * r * 0.4), Math.round(desde[1] + Math.sin(rad) * r)];
      rect(g, p[0], p[1], 1, 1, i === 0 ? RYN.glamourL : i === 1 ? RYN.glamour : RYN.oro);
    }
  }
}

/* ---------- Ballesta de mano, acorde y estaciones (el repertorio en el juego, 25-dic-2026) ---------- */
/* La ballesta de mano: culata corta de madera, arco de metal cruzado y el virote cargado. m: la mano; ang: hacia dónde
   apunta (radianes) */
export function ballestaRyn(g: CanvasRenderingContext2D, m: V, ang: number, cargada = true): void {
  const d: V = [Math.cos(ang), Math.sin(ang)], n: V = [-d[1], d[0]];
  const B = (a: number, b: number): V => sum(sum(m, por(d, a)), por(n, b));
  linea(g, ...B(-2, 1.5), ...B(6, 0), RYN.maderaS, 2);          // la culata
  linea(g, ...B(-1, 0.5), ...B(5.5, -0.5), RYN.madera, 1);
  linea(g, ...B(5, -3.6), ...B(5, 3.6), RYN.plataS, 1);          // el arco
  rect(g, Math.round(B(5, -3.6)[0]), Math.round(B(5, -3.6)[1]), 1, 1, RYN.plata);
  if (cargada) linea(g, ...B(1, -0.8), ...B(8.5, -0.8), RYN.cuerda, 1);
}
/* El acorde del laúd: arcos de sonido que se abren desde el laúd hacia ang (radianes), con alguna nota suelta.
   k: 0 al salir, 1 abierto del todo; abre: medio ángulo del abanico (radianes) */
export function ondaAcorde(g: CanvasRenderingContext2D, desde: V, ang: number, k: number, abre = 0.7, largo = 24): void {
  for (let i = 0; i < 3; i++) {
    const kk = Math.max(0, Math.min(1, k - i * 0.16));
    if (kk <= 0 || kk >= 1) continue;
    const r = 4 + kk * largo;
    for (let a = -abre; a <= abre + 0.01; a += 0.12) {
      const p: V = [Math.round(desde[0] + Math.cos(ang + a) * r), Math.round(desde[1] + Math.sin(ang + a) * r)];
      rect(g, p[0], p[1], 1, 1, i === 0 ? RYN.glamourL : i === 1 ? RYN.corpinoL : RYN.corpino);
    }
  }
  if (k > 0.15 && k < 1.1) {
    for (const [s, dk] of [[-0.5, 0.1], [0.45, 0.25]] as V[]) {
      const r = 6 + Math.min(1, k + dk) * largo * 0.8;
      nota(g, [desde[0] + Math.cos(ang + s * abre) * r, desde[1] + Math.sin(ang + s * abre) * r - 2], s > 0 ? RYN.corpino : RYN.glamourL);
    }
  }
}
/* Una corchea de tres por cinco píxeles */
export function nota(g: CanvasRenderingContext2D, p: V, col: string): void {
  const x = Math.round(p[0]), y = Math.round(p[1]);
  // con su sombra café debajo y a la derecha (28-dic-2026, el usuario: «efectos naranjas con café en sus notas»)
  rect(g, x + 1, y + 4, 2, 2, RYN.maderaS); rect(g, x + 2, y + 1, 1, 4, RYN.maderaS); rect(g, x + 3, y + 1, 1, 1, RYN.maderaS);
  rect(g, x, y + 3, 2, 2, col); rect(g, x + 1, y, 1, 4, col); rect(g, x + 2, y, 1, 1, col);
}
/* Las partículas de su estación (el Paso feérico): hojas secas en otoño, copos en invierno, pétalos en primavera y
   chispas en verano. c: el centro; k: 0-1 (se abren y caen); n: cuántas */
export const COL_ESTACION = [["#d9822b", "#a8501c", "#f0b44a"], ["#ffffff", "#bfe3ff", "#8fc4ef"], ["#ffb3cf", "#ff86ad", "#fff0f6"], ["#ffd23a", "#ff7a2a", "#fff1b8"]];
export function particulasEstacion(g: CanvasRenderingContext2D, c: V, k: number, estacion: number, n = 8, r = 14): void {
  const cols = COL_ESTACION[((estacion % 4) + 4) % 4];
  for (let i = 0; i < n; i++) {
    const a = (i * Math.PI * 2) / n + i * 0.7, rr = r * (0.35 + 0.65 * k) * (0.6 + ((i * 37) % 10) / 25);
    const caida = estacion === 3 ? -k * 6 : k * 7;   // las chispas suben; lo demás cae
    const x = Math.round(c[0] + Math.cos(a) * rr + Math.sin(k * 6 + i) * 1.5), y = Math.round(c[1] + Math.sin(a) * rr * 0.7 + caida);
    const col = cols[i % 3];
    if (estacion === 1) { rect(g, x, y, 1, 1, col); if (i % 2 === 0) { rect(g, x - 1, y, 3, 1, col); rect(g, x, y - 1, 1, 3, col); } }
    else if (estacion === 3) { rect(g, x, y, 1, 2, col); }
    else { rect(g, x, y, 2, 1, col); rect(g, x + (i % 2), y + 1, 1, 1, cols[(i + 1) % 3]); }
  }
}
/* Un corazoncito rosa (el encantamiento) de cinco por cuatro píxeles */
export function corazon(g: CanvasRenderingContext2D, p: V, col = RYN.glamour): void {
  const x = Math.round(p[0]), y = Math.round(p[1]);
  rect(g, x, y, 2, 1, col); rect(g, x + 3, y, 2, 1, col); rect(g, x - 1, y + 1, 7, 1, col); rect(g, x, y + 2, 5, 1, col); rect(g, x + 1, y + 3, 3, 1, col); rect(g, x + 2, y + 4, 1, 1, col);
}
