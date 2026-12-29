/* Brawl: efectos en pixel art. Cada efecto es una tira de fotogramas pintada por código con las mismas
   herramientas que los personajes (arte/pixel.ts) y guardada como textura de Phaser con un fotograma por
   dibujo. La escena los pone en el mundo y avanza un fotograma cada «ritmo» ticks.
   Paleta: blancos y amarillos para impactos, azules para la guardia, metal para arpones y trampas,
   oro para la marca de presa estudiada. */
import Phaser from "phaser";
import { disco, linea, poligono, rect } from "../arte/pixel.ts";

type Pintor = (g: CanvasRenderingContext2D, f: number, n: number, w: number, h: number) => void;
interface DefEfecto { w: number; h: number; n: number; ritmo: number; pintar: Pintor }

const BLANCO = "#ffffff", CREMA = "#fff1b8", AMARILLO = "#ffd27a", NARANJA = "#ff9a4a", ROJO = "#e85a3a";
const AZUL = "#8fd3ff", AZUL_O = "#4f8fc0", METAL = "#c9ced6", METAL_O = "#7f8794", ORO = "#f2c94c", ORO_O = "#b8892a";
const POLVO = "#c9c2b4", POLVO_O = "#9a9384";

/* Estrella de puntas: n puntas, radio largo r1 y corto r2, girada ang */
function estrella(g: CanvasRenderingContext2D, cx: number, cy: number, puntas: number, r1: number, r2: number, ang: number, c: string): void {
  const pts: [number, number][] = [];
  for (let i = 0; i < puntas * 2; i++) {
    const r = i % 2 ? r2 : r1, a = ang + (i * Math.PI) / puntas;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  poligono(g, pts, c);
}
/* Anillo de píxeles (sin relleno), con huecos si hueco > 0 */
function anillo(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, c: string, hueco = 0, grosor = 1): void {
  const n = Math.max(8, Math.round(r * 6));
  for (let i = 0; i < n; i++) {
    if (hueco && (i % hueco) === 0) continue;
    const a = (i / n) * Math.PI * 2;
    rect(g, Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), grosor, grosor, c);
  }
}
/* Rayas que salen del centro */
function rayas(g: CanvasRenderingContext2D, cx: number, cy: number, n: number, r0: number, r1: number, ang: number, c: string, grosor = 1): void {
  for (let i = 0; i < n; i++) {
    const a = ang + (i / n) * Math.PI * 2;
    linea(g, cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, c, grosor);
  }
}

export const EFECTOS: Record<string, DefEfecto> = {
  // golpe normal: estrella blanca que se abre, anillo roto y chispas que se apagan
  impacto: { w: 40, h: 40, n: 6, ritmo: 2, pintar: (g, f, _n, w, h) => {
    const cx = w / 2, cy = h / 2;
    if (f === 0) { estrella(g, cx, cy, 4, 12, 3, Math.PI / 4, BLANCO); disco(g, cx, cy, 3, BLANCO); }
    if (f === 1) { estrella(g, cx, cy, 4, 16, 4, 0, CREMA); estrella(g, cx, cy, 4, 11, 3, Math.PI / 4, BLANCO); }
    if (f === 2) { anillo(g, cx, cy, 10, BLANCO, 0, 2); rayas(g, cx, cy, 8, 12, 17, 0.2, CREMA); }
    if (f === 3) { anillo(g, cx, cy, 13, CREMA, 3); rayas(g, cx, cy, 8, 15, 19, 0.2, AMARILLO); }
    if (f === 4) { anillo(g, cx, cy, 15, AMARILLO, 2); }
    if (f === 5) { rayas(g, cx, cy, 6, 16, 18, 0.5, NARANJA); }
  } },
  // golpe fuerte: estallido irregular, onda expansiva y esquirlas
  impactoFuerte: { w: 72, h: 72, n: 8, ritmo: 2, pintar: (g, f, _n, w, h) => {
    const cx = w / 2, cy = h / 2;
    if (f === 0) { disco(g, cx, cy, 10, BLANCO); estrella(g, cx, cy, 8, 22, 8, 0.1, BLANCO); }
    if (f === 1) { estrella(g, cx, cy, 8, 28, 10, 0.3, CREMA); estrella(g, cx, cy, 8, 20, 7, 0.1, BLANCO); disco(g, cx, cy, 6, BLANCO); }
    if (f === 2) { estrella(g, cx, cy, 6, 30, 14, 0.5, AMARILLO); disco(g, cx, cy, 11, CREMA); anillo(g, cx, cy, 24, BLANCO, 0, 2); }
    if (f === 3) { anillo(g, cx, cy, 27, CREMA, 0, 2); rayas(g, cx, cy, 10, 18, 31, 0.15, AMARILLO, 2); disco(g, cx, cy, 6, AMARILLO); }
    if (f === 4) { anillo(g, cx, cy, 30, AMARILLO, 4, 2); rayas(g, cx, cy, 10, 24, 33, 0.15, NARANJA); }
    if (f === 5) { anillo(g, cx, cy, 32, NARANJA, 3); rayas(g, cx, cy, 7, 28, 34, 0.6, ROJO); }
    if (f === 6) { anillo(g, cx, cy, 33, ROJO, 2); }
    if (f === 7) { for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; rect(g, cx + Math.cos(a) * 33, cy + Math.sin(a) * 33, 2, 2, ROJO); } }
  } },
  // tajo de la hachuela al acertar: una raya brillante en diagonal que se abre y se apaga
  corte: { w: 56, h: 56, n: 5, ritmo: 2, pintar: (g, f, _n, w, h) => {
    const cx = w / 2, cy = h / 2, a = -0.6, dx = Math.cos(a), dy = Math.sin(a);
    const largo = [14, 24, 26, 24, 18][f], grosor = [2, 4, 3, 2, 1][f];
    const col = [BLANCO, BLANCO, CREMA, AMARILLO, NARANJA][f];
    poligono(g, [[cx - dx * largo, cy - dy * largo], [cx - dy * grosor, cy + dx * grosor], [cx + dx * largo, cy + dy * largo], [cx + dy * grosor, cy - dx * grosor]], col);
    if (f >= 1 && f <= 3) linea(g, cx - dx * (largo - 4), cy - dy * (largo - 4), cx + dx * (largo - 4), cy + dy * (largo - 4), BLANCO, 1);
    if (f >= 2) for (let i = 0; i < 4; i++) rect(g, cx + Math.cos(i * 1.6 + f) * (6 + f * 3), cy + Math.sin(i * 1.6 + f) * (6 + f * 3), 1, 1, AMARILLO);
  } },
  // golpe contra la guardia: esquirlas azules hexagonales
  bloqueo: { w: 36, h: 36, n: 5, ritmo: 2, pintar: (g, f, _n, w, h) => {
    const cx = w / 2, cy = h / 2;
    if (f === 0) { estrella(g, cx, cy, 6, 9, 6, 0, AZUL); disco(g, cx, cy, 3, BLANCO); }
    if (f === 1) { anillo(g, cx, cy, 9, AZUL, 0, 2); estrella(g, cx, cy, 6, 6, 4, 0.5, BLANCO); }
    if (f >= 2) for (let i = 0; i < 6; i++) { const a = i * (Math.PI / 3) + 0.25, r = 8 + f * 3; poligono(g, [[cx + Math.cos(a) * r, cy + Math.sin(a) * r], [cx + Math.cos(a + 0.25) * (r + 3), cy + Math.sin(a + 0.25) * (r + 3)], [cx + Math.cos(a - 0.2) * (r + 4), cy + Math.sin(a - 0.2) * (r + 4)]], f < 4 ? AZUL : AZUL_O); }
  } },
  // bloqueo perfecto: rombo blanco que se abre en un destello
  parada: { w: 56, h: 56, n: 6, ritmo: 2, pintar: (g, f, _n, w, h) => {
    const cx = w / 2, cy = h / 2, r = [6, 12, 18, 22, 25, 27][f];
    const c = [BLANCO, BLANCO, BLANCO, CREMA, AZUL, AZUL_O][f];
    poligono(g, [[cx, cy - r], [cx + r, cy], [cx, cy + r], [cx - r, cy]], c);
    g.clearRect(cx - r / 2, cy - r / 2, r, r);
    if (f < 3) rayas(g, cx, cy, 4, r + 2, r + 8, 0, BLANCO);
  } },
  // bocanada de polvo: bolitas que crecen, se separan y se deshacen
  polvo: { w: 32, h: 20, n: 6, ritmo: 3, pintar: (g, f, _n, w, h) => {
    const base = h - 3;
    for (let i = 0; i < 5; i++) {
      const x = w / 2 + (i - 2) * (3 + f * 1.6), y = base - f * 1.3 - (i % 2) * 2, r = Math.max(1, Math.round(2 + f * 0.6 - Math.abs(i - 2) * 0.5));
      if (f >= 4 && (i + f) % 2) continue;
      disco(g, x, y, r, f < 3 ? POLVO : POLVO_O);
      if (f < 3 && r > 1) disco(g, x - 1, y - 1, r - 1, "#ddd6c8");
    }
  } },
  // trampa que se cierra: dientes que se juntan, chispas y rayas de golpe metálico
  trampa: { w: 40, h: 32, n: 6, ritmo: 2, pintar: (g, f, _n, w, h) => {
    const cx = w / 2, y = h - 6, abre = [8, 3, 0, 0, 0, 0][f];
    for (let k = -10; k <= 6; k += 4) {
      poligono(g, [[cx + k, y - abre], [cx + k + 2, y - abre - 5], [cx + k + 4, y - abre]], METAL);
      poligono(g, [[cx + k + 2, y + abre - 1], [cx + k + 4, y + abre - 6], [cx + k + 6, y + abre - 1]], METAL_O);
    }
    if (f >= 1 && f <= 3) { rayas(g, cx, y - 3, 7, 10 + f * 2, 14 + f * 3, -0.4, f === 1 ? BLANCO : CREMA, 1); estrella(g, cx, y - 3, 4, 5 - f, 2, 0.3, BLANCO); }
    if (f >= 3) for (let i = 0; i < 5; i++) rect(g, cx - 12 + i * 6, y - 8 - (f - 3) * 3 - (i % 2) * 2, 1, 1, AMARILLO);
  } },
  // arpón que se clava: chispa metálica y un par de eslabones que saltan
  enganche: { w: 28, h: 28, n: 5, ritmo: 2, pintar: (g, f, _n, w, h) => {
    const cx = w / 2, cy = h / 2;
    if (f === 0) { estrella(g, cx, cy, 4, 8, 2, 0, BLANCO); }
    if (f === 1) { estrella(g, cx, cy, 4, 11, 2, 0.4, METAL); disco(g, cx, cy, 2, BLANCO); }
    if (f >= 2) { rayas(g, cx, cy, 5, 4 + f * 2, 7 + f * 2, 0.6, f < 4 ? METAL : METAL_O); rect(g, cx - 1 + f, cy - 6 - f, 2, 3, METAL_O); }
  } },
  // presa estudiada: una mira dorada que se cierra sobre el objetivo y parpadea
  estudio: { w: 40, h: 40, n: 8, ritmo: 2, pintar: (g, f, _n, w, h) => {
    const cx = w / 2, cy = h / 2, r = [18, 14, 11, 9, 9, 9, 9, 9][f];
    if (f >= 6 && f % 2) return;
    anillo(g, cx, cy, r, f < 3 ? ORO : ORO_O, 0, 1);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) linea(g, cx + dx * (r - 3), cy + dy * (r - 3), cx + dx * (r + 4), cy + dy * (r + 4), ORO, 1);
    if (f >= 3) { rect(g, cx - 1, cy - 1, 2, 2, ORO); }
  } },
  // aguantar el impacto: chevrones naranjas que se abren alrededor del cuerpo
  armadura: { w: 48, h: 64, n: 5, ritmo: 2, pintar: (g, f, _n, w, h) => {
    const cx = w / 2, cy = h / 2, r = 12 + f * 4, c = [BLANCO, CREMA, NARANJA, NARANJA, ROJO][f];
    for (const s of [-1, 1]) {
      linea(g, cx + s * r, cy - 14, cx + s * (r + 5), cy, c, 2);
      linea(g, cx + s * (r + 5), cy, cx + s * r, cy + 14, c, 2);
    }
  } },
  // recoger un arpón: destello pequeño
  brillo: { w: 16, h: 16, n: 4, ritmo: 2, pintar: (g, f, _n, w, h) => {
    const cx = w / 2, cy = h / 2;
    estrella(g, cx, cy, 4, [3, 7, 5, 3][f], 1, f * 0.3, f < 2 ? BLANCO : CREMA);
  } },
  // Cassius acierta un golpe cuerpo a cuerpo (27-dic-2026): el «¡paf!» de tebeo de quien no sabe pelear, una estrella
  // de puntas desiguales y una nube de polvo del camino que se abre
  pafCassius: { w: 36, h: 36, n: 6, ritmo: 2, pintar: (g, f, _n, w, h) => {
    const cx = w / 2, cy = h / 2;
    if (f === 0) { estrella(g, cx, cy, 5, 9, 3, 0.3, CREMA); disco(g, cx, cy, 2, BLANCO); }
    if (f === 1) { estrella(g, cx, cy, 5, 12, 4, 0.1, CREMA); estrella(g, cx, cy, 5, 7, 3, 0.5, BLANCO); }
    if (f === 2) { estrella(g, cx, cy, 5, 10, 4, 0.4, AMARILLO); for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.2; disco(g, cx + Math.cos(a) * 11, cy + Math.sin(a) * 11, 2, POLVO); } }
    if (f === 3) { for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.4; disco(g, cx + Math.cos(a) * 13, cy + Math.sin(a) * 13, 2.4, i % 2 ? POLVO : POLVO_O); } rect(g, cx, cy, 1, 1, CREMA); }
    if (f === 4) { for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.5; disco(g, cx + Math.cos(a) * 15, cy + Math.sin(a) * 15, 1.6, POLVO_O); } }
    if (f === 5) { for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.6; rect(g, cx + Math.cos(a) * 16, cy + Math.sin(a) * 16, 1, 1, POLVO_O); } }
  } },
  // le acierta un virote de Cassius: astillas del asta que saltan y una pluma que cae dando vueltas
  astillasCassius: { w: 36, h: 36, n: 6, ritmo: 2, pintar: (g, f, _n, w, h) => {
    const cx = w / 2, cy = h / 2;
    if (f <= 1) { estrella(g, cx, cy, 4, 6 + f * 2, 2, f * 0.4, f ? CREMA : BLANCO); }
    if (f >= 1) for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3, r = 3 + f * 3; rect(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r + (f > 3 ? f - 3 : 0), i % 2 ? 1 : 2, 1, i % 2 ? "#e0b070" : "#9a6a3a"); }
    if (f >= 2) { const x = cx + 4 + (f % 2), y = cy - 2 + f * 2; linea(g, x - 2, y - 1, x + 1, y + 1, BLANCO, 1); rect(g, x - 2, y, 1, 1, "#c9b890"); }
  } },
  // Ryn acierta con la daga (28-dic-2026): un destello fino y alargado como el brillo de una hoja, blanco y luego
  // rosado del Glamour, con chispitas que se apartan. Pequeño: es una puñalada, no un golpe pesado
  brilloRyn: { w: 30, h: 30, n: 5, ritmo: 2, pintar: (g, f, _n, w, h) => {
    const cx = w / 2, cy = h / 2, R = ["#ffffff", "#fff6fb", "#ffd6ec", "#ffd6ec", "#f4cf6a"][f], l = [7, 10, 9, 6, 3][f];
    if (f < 4) { linea(g, cx - l, cy, cx + l, cy, R, 1); linea(g, cx, cy - (l >> 1), cx, cy + (l >> 1), f < 2 ? "#ffd6ec" : "#f4cf6a", 1); }
    if (f < 2) disco(g, cx, cy, 1.2 + f * 0.4, "#ffffff");
    if (f >= 1) for (let i = 0; i < 4; i++) { const a = 0.6 + i * 1.57, r = 3 + f * 2.5; rect(g, Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 1, 1, ["#ffd6ec", "#f5ae55", "#ffd6ec", "#b8783b"][i]); }
  } },
  // Ryn acierta con un acorde del laúd: anillos de sonido rosados y dorados que se abren y dos corcheas que saltan
  acordeRyn: { w: 40, h: 40, n: 6, ritmo: 2, pintar: (g, f, _n, w, h) => {
    const cx = w / 2, cy = h / 2;
    // las corcheas con su sombra café (28-dic-2026: «naranjas con café»)
    const corchea = (x: number, y: number, c: string) => { x = Math.round(x); y = Math.round(y); rect(g, x + 1, y + 4, 2, 2, "#7c4e22"); rect(g, x + 2, y + 1, 1, 4, "#7c4e22"); rect(g, x, y + 3, 2, 2, c); rect(g, x + 1, y, 1, 4, c); rect(g, x + 2, y, 1, 1, c); };
    if (f === 0) { disco(g, cx, cy, 3, "#ffffff"); anillo(g, cx, cy, 5, "#ffd6ec"); }
    if (f >= 1 && f <= 4) { anillo(g, cx, cy, 4 + f * 3, f < 2 ? "#ffd6ec" : f < 4 ? "#f5ae55" : "#b8783b", 2); if (f <= 3) anillo(g, cx, cy, 1 + f * 2, "#fff6fb", 3); }
    if (f >= 1) { corchea(cx - 8 - f, cy - 6 - f * 2, "#f5ae55"); corchea(cx + 6 + f, cy - 3 - f * 2, "#fff6fb"); }
  } },
  // Ryn acierta con la falda o el tacón: una estrellita dorada y pétalos rosados que se abren y caen
  hojasRyn: { w: 34, h: 34, n: 6, ritmo: 2, pintar: (g, f, _n, w, h) => {
    const cx = w / 2, cy = h / 2;
    if (f <= 1) { estrella(g, cx, cy, 5, 6 + f * 2, 2.5, 0.3, f ? "#f4cf6a" : "#ffffff"); disco(g, cx, cy, 1.2, "#ffffff"); }
    if (f >= 1) for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + 0.2, r = 3 + f * 2.6, x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r + (f > 2 ? f - 2 : 0));
      // pétalos rosados y hojitas naranjas con su borde café
      if (i % 3 === 2) { rect(g, x, y, 2, 1, "#f5ae55"); rect(g, x + 1, y + 1, 1, 1, "#7c4e22"); }
      else { rect(g, x, y, 2, 1, i % 2 ? "#ffb3cf" : "#ff86ad"); rect(g, x + (i % 2), y + 1, 1, 1, "#fff0f6"); }
    }
  } },
  // «Sin Perdón» acierta: estallido dorado con el punto de mira encima
  oroCassius: { w: 48, h: 48, n: 7, ritmo: 2, pintar: (g, f, _n, w, h) => {
    const cx = w / 2, cy = h / 2, mira = (r: number, c: string) => { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) linea(g, cx + dx * (r - 4), cy + dy * (r - 4), cx + dx * (r + 3), cy + dy * (r + 3), c, 1); };
    if (f === 0) { estrella(g, cx, cy, 8, 13, 5, 0.2, ORO); disco(g, cx, cy, 3, BLANCO); }
    if (f === 1) { estrella(g, cx, cy, 8, 16, 6, 0.4, CREMA); estrella(g, cx, cy, 8, 10, 4, 0.2, ORO); mira(14, BLANCO); }
    if (f === 2) { anillo(g, cx, cy, 14, ORO, 0, 2); mira(17, ORO); disco(g, cx, cy, 2, CREMA); }
    if (f === 3) { anillo(g, cx, cy, 17, ORO, 3); mira(19, ORO_O); }
    if (f === 4) { anillo(g, cx, cy, 19, ORO_O, 2); }
    if (f >= 5) for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.2; rect(g, cx + Math.cos(a) * (19 + f), cy + Math.sin(a) * (19 + f), 1, 1, f === 5 ? ORO : ORO_O); }
  } },
  // Torvrena acierta con la hoja de la hachuela de carnicero (28-dic-2026): un tajo de hierro en diagonal, con el filo
  // claro, que se abre y suelta chispas de metal
  tajoTorvrena: { w: 52, h: 52, n: 6, ritmo: 2, pintar: (g, f, _n, w, h) => tajoHierro(g, f, w, h, 1) },
  tajoTorvrenaFuerte: { w: 72, h: 72, n: 7, ritmo: 2, pintar: (g, f, _n, w, h) => tajoHierro(g, f, w, h, 1.4) },
  // con el pomo, la bota, el cuerpo o al lanzar: un golpe sordo, una estrella gris de puntas romas y grava
  golpeTorvrena: { w: 40, h: 40, n: 6, ritmo: 2, pintar: (g, f, _n, w, h) => {
    const cx = w / 2, cy = h / 2, GR = "#8a8f99", GRO = "#5c616b";
    if (f === 0) { estrella(g, cx, cy, 6, 9, 5, 0.2, "#d8dde4"); disco(g, cx, cy, 3, BLANCO); }
    if (f === 1) { estrella(g, cx, cy, 6, 12, 6, 0.4, "#aeb6c2"); estrella(g, cx, cy, 6, 7, 4, 0.1, BLANCO); }
    if (f === 2) { anillo(g, cx, cy, 11, "#aeb6c2", 0, 2); }
    if (f >= 2) for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.5, r = 8 + f * 3; rect(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r + (f - 2), i % 2 ? 1 : 2, i % 2 ? 1 : 2, i % 2 ? GRO : GR); }
    if (f === 3) anillo(g, cx, cy, 14, GR, 3);
  } },
  // le acierta un arpón: un chasquido de chispas y los eslabones de la cadena que se tensan
  garfioTorvrena: { w: 40, h: 40, n: 6, ritmo: 2, pintar: (g, f, _n, w, h) => {
    const cx = w / 2, cy = h / 2;
    if (f <= 1) { estrella(g, cx, cy, 4, 7 + f * 3, 2, f * 0.4, f ? CREMA : BLANCO); }
    for (let i = 1; i <= Math.min(5, 2 + f); i++) { const x = cx - i * 4, c = i % 2 ? METAL : METAL_O; if (i % 2) { rect(g, x - 1, cy - 1, 3, 1, c); rect(g, x - 1, cy + 1, 3, 1, c); } else { rect(g, x - 1, cy - 1, 1, 3, c); rect(g, x + 1, cy - 1, 1, 3, c); } }
    if (f >= 1 && f <= 4) for (let i = 0; i < 5; i++) { const a = i * 1.26 + f * 0.3, r = 4 + f * 3; rect(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1, 1, i % 2 ? "#ffb347" : "#ffe39a"); }
  } },
};
/* El tajo de hierro de Torvrena: una barra en diagonal (hierro oscuro, el filo claro) que se alarga y se apaga, y chispas */
function tajoHierro(g: CanvasRenderingContext2D, f: number, w: number, h: number, k: number): void {
  const cx = w / 2, cy = h / 2, a = -0.55, dx = Math.cos(a), dy = Math.sin(a);
  const largo = [12, 20, 23, 22, 18, 12, 8][f] * k, grosor = [3, 5, 4, 3, 2, 1, 1][f] * k;
  const cuerpo = ["#f2f5f8", "#aeb6c2", "#8a929e", "#6b7380", "#4e5560", "#3e4450", "#3e4450"][f];
  poligono(g, [[cx - dx * largo, cy - dy * largo], [cx - dy * grosor, cy + dx * grosor], [cx + dx * largo, cy + dy * largo], [cx + dy * grosor, cy - dx * grosor]], cuerpo);
  if (f >= 1 && f <= 4) linea(g, cx - dx * (largo - 3) - dy * grosor * 0.6, cy - dy * (largo - 3) + dx * grosor * 0.6, cx + dx * (largo - 3) - dy * grosor * 0.6, cy + dy * (largo - 3) + dx * grosor * 0.6, "#f2f5f8", 1);
  if (f >= 1) for (let i = 0; i < 6; i++) { const b = i * 1.05 + f * 0.4, r = (5 + f * 3) * k; rect(g, cx + Math.cos(b) * r, cy + Math.sin(b) * r + (f > 3 ? f - 3 : 0), 1, 1, i % 2 ? "#ffb347" : "#ffe39a"); }
}

/* Crea las texturas de todos los efectos (una vez por juego) */
export function crearTexturasEfectos(escena: Phaser.Scene): void {
  for (const [id, d] of Object.entries(EFECTOS)) {
    const clave = `brawl-fx-${id}`;
    if (escena.textures.exists(clave)) continue;
    const tex = escena.textures.createCanvas(clave, d.w * d.n, d.h)!;
    const g = tex.getContext();
    for (let f = 0; f < d.n; f++) {
      g.save();
      g.beginPath(); g.rect(f * d.w, 0, d.w, d.h); g.clip();
      g.translate(f * d.w, 0);
      d.pintar(g, f, d.n, d.w, d.h);
      g.restore();
      tex.add(f, 0, f * d.w, 0, d.w, d.h);
    }
    tex.refresh();
  }
}
