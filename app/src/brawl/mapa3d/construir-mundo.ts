/* Brawl: lo que hay dentro del mapa del mundo en 3D (mundo.ts pone la cámara y el bucle).
   Todo sale de los datos del sitio, sin inventar geografía:
   - data/mapa-mundo.json: costas, estados, lagos, relieve (iconos de montaña, colina, bosque, duna,
     volcán), ríos, caminos y rutas marítimas.
   - data/mapa.js + data/lugares.js: los 362 lugares con punto y sus etiquetas (aldea, ciudad,
     capital, fortaleza, catedral, ruinas, mercante, desierto, volcánico, bosque...).
   Cómo se hace: las tierras se pintan en lienzos pequeños (máscara, costa suavizada, interior,
   montañas, biomas, estados) y de ahí salen la altura y el color de cada vértice de una malla de
   terreno. Los árboles, las casas, las torres y los barcos son mallas instanciadas: miles de piezas
   en pocas llamadas de dibujo.
   Unidades: un píxel del mapa vectorial (1494×748). El mar está en y = 0. */
import * as THREE from "three";
import MUNDO from "../../../../data/mapa-mundo.json";
import "../../../../data/mapa.js";        // window.MAPA_PUNTOS
import "../../../../data/lugares.js";     // window.LUGARES
import { Particulas } from "../fondo3d/motor.ts";

export const ANCHO_MAPA = 1494, ALTO_MAPA = 748;
const RX = ANCHO_MAPA / 2, RZ = ALTO_MAPA / 2;

interface Arco { p: number[]; tipo?: string }
interface Region { id: string; nombre?: string; color?: string; anillos: number[][] }
interface Relieve { t: string; x: number; y: number; s: number }
const M = MUNDO as unknown as {
  geografia: { arcos: Arco[]; estados: Region[]; neutrales: Region[]; lagos: Region[] };
  lineas: { rios: { p: number[] }[]; caminos: { p: number[] }[]; rutas: { p: number[] }[] };
  relieve: Relieve[];
};
const W = window as unknown as { MAPA_PUNTOS?: { lugarId: string; x: number; y: number }[]; LUGARES?: { id: string; title: string; tags: string[] }[] };
export const LUGARES_MAPA = (W.MAPA_PUNTOS ?? []).map((p) => {   // posiciones del mapa vectorial (construirMundo las arrima a tierra si caen en el agua)
  const l = (W.LUGARES ?? []).find((q) => q.id === p.lugarId);
  return { id: p.lugarId, nombre: l?.title ?? p.lugarId, tags: l?.tags ?? [], x: (p.x / 100) * ANCHO_MAPA, y: (p.y / 100) * ALTO_MAPA };
});

const C = (h: number | string) => new THREE.Color(h);
function azar(semilla: number): () => number {
  let s = semilla >>> 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/* ruido de valor suave, en varias octavas */
function hash(x: number, y: number): number { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function ruido(x: number, y: number): number {
  let v = 0, a = 0.5, f = 1 / 40;
  for (let o = 0; o < 4; o++) {
    const X = x * f, Y = y * f, xi = Math.floor(X), yi = Math.floor(Y), tx = X - xi, ty = Y - yi, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const n = (hash(xi, yi) * (1 - sx) + hash(xi + 1, yi) * sx) * (1 - sy) + (hash(xi, yi + 1) * (1 - sx) + hash(xi + 1, yi + 1) * sx) * sy;
    v += n * a; a *= 0.5; f *= 2.1;
  }
  return v / 0.9375;
}

/* Un lienzo del tamaño del mapa a media resolución (2 unidades por píxel), con la escala ya puesta */
const ESC = 0.5, LW = Math.ceil(ANCHO_MAPA * ESC), LH = Math.ceil(ALTO_MAPA * ESC);
function lienzo(fondo = "#000"): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas"); c.width = LW; c.height = LH;
  const g = c.getContext("2d", { willReadFrequently: true })!; g.fillStyle = fondo; g.fillRect(0, 0, LW, LH); g.scale(ESC, ESC);
  return [c, g];
}
function desenfocar(c: HTMLCanvasElement, px: number): HTMLCanvasElement {
  const d = document.createElement("canvas"); d.width = c.width; d.height = c.height;
  const g = d.getContext("2d", { willReadFrequently: true })!; g.fillStyle = "#000"; g.fillRect(0, 0, d.width, d.height); g.filter = `blur(${px}px)`; g.drawImage(c, 0, 0);
  return d;
}
/* Lee un lienzo y devuelve un muestreador bilineal (canal rojo, o los tres canales con «rgb») */
function muestreador(c: HTMLCanvasElement) {
  const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
  const px = (x: number, y: number, k: number) => d[(Math.min(c.height - 1, Math.max(0, y)) * c.width + Math.min(c.width - 1, Math.max(0, x))) * 4 + k] / 255;
  const leer = (x: number, y: number, k: number) => {
    const X = x * ESC - 0.5, Y = y * ESC - 0.5, xi = Math.floor(X), yi = Math.floor(Y), tx = X - xi, ty = Y - yi;
    return (px(xi, yi, k) * (1 - tx) + px(xi + 1, yi, k) * tx) * (1 - ty) + (px(xi, yi + 1, k) * (1 - tx) + px(xi + 1, yi + 1, k) * tx) * ty;
  };
  return { v: (x: number, y: number) => leer(x, y, 0), rgb: (x: number, y: number) => [leer(x, y, 0), leer(x, y, 1), leer(x, y, 2)] as const };
}

export interface Mundo { alturaEn(x: number, y: number): number }

export function construirMundo(E: THREE.Scene, anims: ((t: number) => void)[]): Mundo {
  const A = M.geografia.arcos;
  const anillo = (an: number[]): [number, number][] => {
    const r: [number, number][] = [];
    for (const k of an) {
      const p = A[k < 0 ? -k - 1 : k].p;
      if (k >= 0) for (let i = 0; i < p.length; i += 2) r.push([p[i], p[i + 1]]);
      else for (let i = p.length - 2; i >= 0; i -= 2) r.push([p[i], p[i + 1]]);
    }
    return r;
  };
  const trazar = (g: CanvasRenderingContext2D, pts: [number, number][]) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  const tierras = [...M.geografia.estados, ...M.geografia.neutrales];
  const etiquetas = (t: string) => LUGARES_MAPA.filter((l) => l.tags.includes(t));

  /* ---------- los lienzos ---------- */
  // tierra (blanco) y lagos (negro)
  const [cMasc, gMasc] = lienzo();
  gMasc.fillStyle = "#fff";
  for (const r of tierras) for (const an of r.anillos) { trazar(gMasc, anillo(an)); gMasc.fill(); }
  gMasc.fillStyle = "#000";
  for (const r of M.geografia.lagos) for (const an of r.anillos) { trazar(gMasc, anillo(an)); gMasc.fill(); }
  const costa = muestreador(desenfocar(cMasc, 1.6));     // la costa suavizada: 0.5 es la orilla
  const interior = muestreador(desenfocar(cMasc, 9));    // cuánto se aleja uno del mar
  const masc = muestreador(cMasc);
  // montañas: manchas donde el mapa pone montañas, colinas y volcanes, y donde los lugares son de montaña
  const [cMont, gMont] = lienzo();
  gMont.globalCompositeOperation = "lighter";
  const mancha = (g: CanvasRenderingContext2D, x: number, y: number, rad: number, color: string, alfa: number) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, color); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.globalAlpha = alfa; g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); g.globalAlpha = 1;
  };
  for (const q of M.relieve) {
    const t = q.t.replace(/-\d+$/, "");
    if (t === "mount" || t === "mountSnow") mancha(gMont, q.x, q.y, q.s * 1.15, "#fff", 0.75);
    else if (t === "vulcan") mancha(gMont, q.x, q.y, q.s * 1.0, "#fff", 0.8);
    else if (t === "hill") mancha(gMont, q.x, q.y, q.s * 1.1, "#fff", 0.28);
  }
  for (const l of etiquetas("montaña")) mancha(gMont, l.x, l.y, 12, "#fff", 0.45);
  const mont = muestreador(desenfocar(cMont, 1.2));
  // biomas: color de base y manchas suaves según el relieve y las etiquetas de los lugares
  const [cBio, gBio] = lienzo("#86995f");
  {
    const g = gBio;
    // tundra en los extremos norte y sur
    const n = g.createLinearGradient(0, 0, 0, 110); n.addColorStop(0, "#d7dfdc"); n.addColorStop(1, "rgba(215,223,220,0)"); g.fillStyle = n; g.fillRect(0, 0, ANCHO_MAPA, 110);
    const s = g.createLinearGradient(0, ALTO_MAPA, 0, ALTO_MAPA - 90); s.addColorStop(0, "#d7dfdc"); s.addColorStop(1, "rgba(215,223,220,0)"); g.fillStyle = s; g.fillRect(0, ALTO_MAPA - 90, ANCHO_MAPA, 90);
    for (const q of M.relieve) {
      const t = q.t.replace(/-\d+$/, "");
      if (t === "dune" || t === "cactus") mancha(g, q.x, q.y, q.s * 2.6, "#d9c38a", 0.9);
      else if (t === "deadTree") mancha(g, q.x, q.y, q.s * 2.0, "#8e8068", 0.8);
      else if (t === "coniferSnow" || t === "mountSnow") mancha(g, q.x, q.y, q.s * 1.8, "#e3e8ea", 0.85);
      else if (t === "deciduous") mancha(g, q.x, q.y, q.s * 1.5, "#668f3f", 0.7);
      else if (t === "conifer") mancha(g, q.x, q.y, q.s * 1.5, "#4f7343", 0.7);
      else if (t === "vulcan") mancha(g, q.x, q.y, q.s * 2.2, "#5f5650", 0.9);
    }
    for (const l of etiquetas("desierto")) mancha(g, l.x, l.y, 34, "#dcc68c", 0.85);
    for (const l of etiquetas("volcánico")) mancha(g, l.x, l.y, 20, "#625852", 0.8);
    for (const l of etiquetas("bosque")) mancha(g, l.x, l.y, 22, "#557d40", 0.7);
  }
  const bio = muestreador(desenfocar(cBio, 3));
  // los estados, cada uno con su color de mapa (para un tinte leve y el estandarte de cada capital)
  const [cPol, gPol] = lienzo("#000");
  for (const r of M.geografia.estados) { gPol.fillStyle = r.color ?? "#888"; for (const an of r.anillos) { trazar(gPol, anillo(an)); gPol.fill(); } }
  const pol = muestreador(cPol);

  // un lugar costero cuyo punto cae en el agua se arrima a la tierra más cercana
  for (const l of LUGARES_MAPA) {
    if (masc.v(l.x, l.y) > 0.7) continue;
    let mejor: [number, number] | null = null;
    for (let rad = 2; rad <= 12 && !mejor; rad += 2) for (let a = 0; a < 16; a++) { const x = l.x + Math.cos(a / 16 * Math.PI * 2) * rad, y = l.y + Math.sin(a / 16 * Math.PI * 2) * rad; if (masc.v(x, y) > 0.85) { mejor = [x, y]; break; } }
    if (mejor) { l.x = mejor[0]; l.y = mejor[1]; }
  }
  // campos de cultivo alrededor de pueblos y ciudades: un mosaico nítido, sin desenfocar
  const [cCampo, gCampo] = lienzo("rgba(0,0,0,0)");   // fondo transparente: los bordes suavizados no se oscurecen
  {
    const rc = azar(77), COLS = ["#c8b25c", "#93a552", "#8c7150", "#a9ad6a", "#b9a456"];
    for (const l of LUGARES_MAPA) {
      const n = l.tags.includes("capital") ? 22 : l.tags.includes("ciudad") || l.tags.includes("mercante") ? 14 : l.tags.includes("aldea") ? 8 : 0;
      for (let k = 0; k < n; k++) {
        const a = rc() * Math.PI * 2, d = (l.tags.includes("capital") ? 9 : 5) + rc() * (n * 0.7), x = l.x + Math.cos(a) * d, y = l.y + Math.sin(a) * d * 0.85;
        gCampo.save(); gCampo.translate(x, y); gCampo.rotate(Math.round(rc() * 3) * 0.35 - 0.35); gCampo.fillStyle = COLS[Math.floor(rc() * COLS.length)];
        gCampo.fillRect(-2 - rc() * 3, -1.5 - rc() * 2.5, 4 + rc() * 6, 3 + rc() * 5); gCampo.restore();
      }
    }
  }
  const campoD = cCampo.getContext("2d")!.getImageData(0, 0, LW, LH).data;
  const campo = (x: number, y: number): readonly number[] | null => {
    const k = (Math.min(LH - 1, Math.max(0, Math.round(y * ESC))) * LW + Math.min(LW - 1, Math.max(0, Math.round(x * ESC)))) * 4;
    return campoD[k + 3] > 200 ? [campoD[k] / 255, campoD[k + 1] / 255, campoD[k + 2] / 255] : null;
  };

  /* ---------- la altura ---------- */
  const alturaEn = (x: number, y: number): number => {
    const c = (costa.v(x, y) - 0.5) * 2;
    if (c <= 0) return c * 5;
    const i = interior.v(x, y), m = mont.v(x, y), n = ruido(x, y), sube = Math.min(1, c * 2.5);   // junto al mar todo baja a la orilla: sin paredes
    return c * 1.8 + sube * (i * 6 + m * 40 * (0.75 + n * 0.5) + (n - 0.5) * (0.6 + i * 3));
  };

  /* ---------- el terreno: malla con la altura y una textura pintada píxel a píxel ----------
     El color va en una textura de un texel por unidad (no por vértice), así los campos, las playas y
     los bordes de los biomas quedan nítidos como el pixel art en vez de difuminarse entre vértices. */
  {
    const TW = ANCHO_MAPA, TH = ALTO_MAPA;
    const cv = document.createElement("canvas"); cv.width = TW; cv.height = TH;
    const gv = cv.getContext("2d")!, img = gv.createImageData(TW, TH), D = img.data;
    const mezcla = (o: number[], c: readonly number[], k: number) => { k = Math.max(0, Math.min(1, k)); o[0] += (c[0] - o[0]) * k; o[1] += (c[1] - o[1]) * k; o[2] += (c[2] - o[2]) * k; };
    const ARENA = [0.85, 0.79, 0.6], ROCA = [0.54, 0.5, 0.455], NIEVE = [0.945, 0.957, 0.96], SECO = [0.69, 0.65, 0.415], VERDE = [0.333, 0.459, 0.243];
    const o = [0, 0, 0];
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
      const cx = x + 0.5, cy = y + 0.5, h = alturaEn(cx, cy);
      if (h < -0.3) continue;   // bajo el agua: lo pinta el mar
      const b = bio.rgb(cx, cy); o[0] = b[0]; o[1] = b[1]; o[2] = b[2];
      const pp = pol.rgb(cx, cy); if (pp[0] + pp[1] + pp[2] > 0.1) mezcla(o, pp, 0.1);
      const m = mont.v(cx, cy), n2 = ruido(cx * 0.45 + 300, cy * 0.45);
      mezcla(o, n2 > 0.55 ? SECO : VERDE, Math.abs(n2 - 0.55) * 0.9);   // prados más secos y más verdes, en manchas grandes
      const cp = campo(cx, cy);
      if (cp && h > 0.9 && m < 0.25) mezcla(o, cp, 0.85);
      if (h < 0.9) mezcla(o, ARENA, (0.9 - h) / 0.9);
      if (m > 0.3) mezcla(o, ROCA, (m - 0.3) * 2.2);
      if (h > 24) mezcla(o, NIEVE, (h - 24) / 6);
      const g = 0.93 + hash(x, y) * 0.1, k = (y * TW + x) * 4;   // grano de píxel
      D[k] = Math.min(255, o[0] * g * 255); D[k + 1] = Math.min(255, o[1] * g * 255); D[k + 2] = Math.min(255, o[2] * g * 255); D[k + 3] = 255;
    }
    gv.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearMipmapLinearFilter;

    const paso = 3, nx = Math.ceil(ANCHO_MAPA / paso) + 1, nz = Math.ceil(ALTO_MAPA / paso) + 1;
    const pos = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = Math.min(ANCHO_MAPA, i * paso), y = Math.min(ALTO_MAPA, j * paso), k = j * nx + i;
      pos[k * 3] = x - RX; pos[k * 3 + 1] = alturaEn(x, y); pos[k * 3 + 2] = y - RZ;
      uv[k * 2] = x / ANCHO_MAPA; uv[k * 2 + 1] = 1 - y / ALTO_MAPA;
    }
    const idx: number[] = [];
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      if (Math.max(pos[a * 3 + 1], pos[b * 3 + 1], pos[c * 3 + 1], pos[d * 3 + 1]) < -0.2) continue;   // todo bajo el agua: lo pinta el mar
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    E.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: tex, flatShading: true })));
  }

  /* ---------- el mar: más claro cerca de la orilla, con espuma y oleaje ---------- */
  {
    const c = document.createElement("canvas"); c.width = LW; c.height = LH;
    const g = c.getContext("2d")!;
    const cerca = desenfocar(cMasc, 7), orilla = desenfocar(cMasc, 2);
    const dc = cerca.getContext("2d")!.getImageData(0, 0, LW, LH).data, dor = orilla.getContext("2d")!.getImageData(0, 0, LW, LH).data;
    const img = g.createImageData(LW, LH), hondo = [38, 74, 112], claro = [74, 136, 160];
    for (let p = 0; p < LW * LH; p++) {
      const k = Math.min(1, dc[p * 4] / 255 * 1.6), o = dor[p * 4] / 255;
      let r = hondo[0] + (claro[0] - hondo[0]) * k, gg = hondo[1] + (claro[1] - hondo[1]) * k, b = hondo[2] + (claro[2] - hondo[2]) * k;
      if (o > 0.32 && o < 0.5) { r = 214; gg = 232; b = 236; }   // la línea de espuma
      if (hash(p % LW, Math.floor(p / LW)) < 0.06) { r *= 0.94; gg *= 0.94; b *= 0.96; }
      img.data[p * 4] = r; img.data[p * 4 + 1] = gg; img.data[p * 4 + 2] = b; img.data[p * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
    const mapa = new THREE.Mesh(new THREE.PlaneGeometry(ANCHO_MAPA, ALTO_MAPA), new THREE.MeshLambertMaterial({ map: tex }));
    mapa.rotation.x = -Math.PI / 2; E.add(mapa);
    const fuera = new THREE.Mesh(new THREE.PlaneGeometry(ANCHO_MAPA * 8, ALTO_MAPA * 10), new THREE.MeshLambertMaterial({ color: C(0x264a70) }));
    fuera.rotation.x = -Math.PI / 2; fuera.position.y = -0.05; E.add(fuera);
    // oleaje: rayitas que se desplazan encima
    const co = document.createElement("canvas"); co.width = co.height = 64; const go = co.getContext("2d")!, ro = azar(9);
    for (let i = 0; i < 18; i++) { go.fillStyle = ro() < 0.5 ? "rgba(255,255,255,0.22)" : "rgba(10,30,60,0.18)"; go.fillRect(Math.floor(ro() * 64), Math.floor(ro() * 64), 2 + Math.floor(ro() * 4), 1); }
    const to = new THREE.CanvasTexture(co); to.wrapS = to.wrapT = THREE.RepeatWrapping; to.repeat.set(70, 35); to.magFilter = THREE.NearestFilter; to.minFilter = THREE.NearestFilter; to.generateMipmaps = false;
    const olas = new THREE.Mesh(new THREE.PlaneGeometry(ANCHO_MAPA * 3, ALTO_MAPA * 3), new THREE.MeshBasicMaterial({ map: to, transparent: true, depthWrite: false }));
    olas.rotation.x = -Math.PI / 2; olas.position.y = 0.08; E.add(olas);
    anims.push((t) => to.offset.set(t * 0.01, Math.sin(t * 0.25) * 0.02));
  }

  /* ---------- líneas sobre el terreno: ríos, caminos y fronteras ---------- */
  const sobre = (lista: number[][], color: number, op: number, alto: number) => {
    const pos: number[] = [];
    for (const p of lista) for (let i = 0; i + 3 < p.length; i += 2) {
      const [x0, y0, x1, y1] = [p[i], p[i + 1], p[i + 2], p[i + 3]];
      const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3));
      for (let k = 0; k < n; k++) {
        const ax = x0 + (x1 - x0) * k / n, ay = y0 + (y1 - y0) * k / n, bx = x0 + (x1 - x0) * (k + 1) / n, by = y0 + (y1 - y0) * (k + 1) / n;
        pos.push(ax - RX, Math.max(0.1, alturaEn(ax, ay)) + alto, ay - RZ, bx - RX, Math.max(0.1, alturaEn(bx, by)) + alto, by - RZ);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    E.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: op < 1, opacity: op })));
  };
  sobre(M.lineas.rios.map((r) => r.p), 0x4f7fb3, 1, 0.3);
  sobre(M.lineas.caminos.map((r) => r.p), 0x8c6a46, 0.85, 0.35);
  sobre(A.filter((a) => a.tipo === "frontera").map((a) => a.p), 0x4a3a2e, 0.35, 0.45);

  /* ---------- piezas instanciadas ---------- */
  const r = azar(31);
  const piezas = (geo: THREE.BufferGeometry, max: number) => {
    const me = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ flatShading: true }), max);
    me.count = 0; E.add(me);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), eje = new THREE.Vector3(0, 1, 0);
    return {
      poner(x: number, y: number, z: number, sx: number, sy: number, sz: number, giro: number, color: THREE.Color) {
        if (me.count >= max) return;
        q.setFromAxisAngle(eje, giro); m4.compose(p.set(x - RX, y, z - RZ), q, s.set(sx, sy, sz));
        me.setMatrixAt(me.count, m4); me.setColorAt(me.count, color); me.count++;
      },
      fin() { me.instanceMatrix.needsUpdate = true; if (me.instanceColor) me.instanceColor.needsUpdate = true; },
    };
  };
  const cono = (r0: number, h: number, n: number) => { const g = new THREE.ConeGeometry(r0, h, n); g.translate(0, h / 2, 0); return g; };
  const pino = piezas(cono(0.8, 2.4, 5), 9000);
  const copa = (() => { const g = new THREE.OctahedronGeometry(0.9, 0); g.scale(1, 0.85, 1); g.translate(0, 1.0, 0); return piezas(g, 9000); })();   // 8 caras: de lejos no se nota y pesa menos
  const seco = piezas(cono(0.22, 1.7, 4), 2000);
  const penasco = piezas(cono(1, 1, 5), 1500);
  const caja = (() => { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0); return piezas(g, 6000); })();
  const tejado = (() => {
    const g = new THREE.BufferGeometry();
    const v = [-0.5, 0, -0.5, 0.5, 0, -0.5, 0, 0.6, -0.5, -0.5, 0, 0.5, 0.5, 0, 0.5, 0, 0.6, 0.5];
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.setIndex([0, 2, 1, 3, 4, 5, 0, 3, 5, 0, 5, 2, 1, 2, 5, 1, 5, 4]); g.computeVertexNormals();
    return piezas(g, 6000);
  })();
  const torre = (() => { const g = new THREE.CylinderGeometry(1, 1, 1, 6); g.translate(0, 0.5, 0); return piezas(g, 800); })();
  const aguja = piezas(cono(1, 1, 6), 800);

  // árboles: alrededor de cada bosque del mapa, más los sueltos por el campo según el bioma
  const hay = (x: number, y: number) => masc.v(x, y) > 0.6 && alturaEn(x, y) > 0.8;
  const verde = (k: number) => C(k).multiplyScalar(0.85 + r() * 0.3);
  for (const q of M.relieve) {
    const t = q.t.replace(/-\d+$/, "");
    const n = t === "deciduous" || t === "conifer" || t === "coniferSnow" ? Math.round(q.s * 2.2) : t === "deadTree" ? Math.round(q.s * 0.8) : t === "palm" ? 5 : t === "cactus" ? 4 : 0;
    for (let k = 0; k < n; k++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * q.s * 1.3, x = q.x + Math.cos(a) * d, y = q.y + Math.sin(a) * d * 0.8;
      if (!hay(x, y)) continue;
      const h = alturaEn(x, y), e = 0.7 + r() * 0.6;
      if (t === "conifer") pino.poner(x, h, y, e, e, e, r() * 6, verde(0x3c5a35));
      else if (t === "coniferSnow") pino.poner(x, h, y, e, e, e, r() * 6, verde(0x5e7a70));
      else if (t === "deciduous" || t === "palm") copa.poner(x, h, y, e, e * 0.9, e, r() * 6, verde(r() < 0.3 ? 0x7a9a3c : 0x4f7a34));
      else seco.poner(x, h, y, e, e, e, 0, t === "cactus" ? verde(0x6a8a48) : verde(0x6e5e4c));
    }
  }
  for (let k = 0; k < 30000; k++) {
    const x = r() * ANCHO_MAPA, y = r() * ALTO_MAPA;
    if (!hay(x, y) || mont.v(x, y) > 0.35 || campo(x, y)) continue;
    if (ruido(x * 2.2 + 50, y * 2.2) < 0.6) continue;   // en arboledas, no salpicados
    const [cr, cg, cb] = bio.rgb(x, y);
    const verdor = cg - (cr + cb) / 2;              // los biomas verdes tienen más árboles; desiertos y tundra, casi ninguno
    if (r() > Math.max(0, verdor * 4)) continue;
    const h = alturaEn(x, y), e = 0.55 + r() * 0.5;
    if (y < 200 || r() < 0.35) pino.poner(x, h, y, e, e, e, r() * 6, verde(0x40603a)); else copa.poner(x, h, y, e, e * 0.9, e, r() * 6, verde(0x58803a));
  }
  // peñascos en las montañas, con nieve si son altas
  for (const q of M.relieve) {
    const t = q.t.replace(/-\d+$/, "");
    if (t !== "mount" && t !== "mountSnow" && t !== "vulcan") continue;
    for (let k = 0; k < 3; k++) {
      const a = r() * Math.PI * 2, d = r() * q.s * 0.5, x = q.x + Math.cos(a) * d, y = q.y + Math.sin(a) * d, h = alturaEn(x, y);
      const e = q.s * (0.22 + r() * 0.18), alto = e * (1.1 + r() * 0.6);
      penasco.poner(x, h - 1, y, e, alto, e, r() * 6, h > 20 || t === "mountSnow" ? C(0xd9dee2) : t === "vulcan" ? C(0x4a403c) : C(0x7c736b));
    }
  }

  // los lugares habitados
  const humos: THREE.Vector3[] = [], banderas: { p: THREE.Vector3; color: THREE.Color }[] = [];
  const TEJAS = [0x9a4a34, 0x8a3f2e, 0xa65a3a, 0x6e5444], PIZARRA = 0x4c5565;
  for (const l of LUGARES_MAPA) {
    const tg = l.tags, h0 = Math.max(0.2, alturaEn(l.x, l.y));
    if (!hay(l.x, l.y) && !tg.includes("mercante")) continue;
    const ra = azar(l.id.length * 997 + Math.round(l.x * 13 + l.y));
    const casa = (x: number, y: number, e: number, colTeja: number) => {
      if (masc.v(x, y) < 0.55) return;
      const h = Math.max(0.2, alturaEn(x, y)), w = e * (0.8 + ra() * 0.5), d = e * (0.7 + ra() * 0.4), alto = e * (0.7 + ra() * 0.5), giro = ra() * Math.PI;
      caja.poner(x, h, y, w, alto, d, giro, C(0xd8ccb2).multiplyScalar(0.85 + ra() * 0.2));
      tejado.poner(x, h + alto, y, w * 1.08, e * 0.9, d * 1.1, giro, C(colTeja).multiplyScalar(0.85 + ra() * 0.25));
    };
    const corro = (n: number, rad: number, e: number) => { const teja = tg.includes("tecnología") ? 0x6f747c : TEJAS[Math.floor(ra() * TEJAS.length)]; for (let k = 0; k < n; k++) { const a = ra() * Math.PI * 2, d = Math.sqrt(ra()) * rad; casa(l.x + Math.cos(a) * d, l.y + Math.sin(a) * d * 0.85, e, ra() < 0.8 ? teja : TEJAS[Math.floor(ra() * 4)]); } };
    const muralla = (rad: number, alto: number) => {
      const n = 10;
      for (let k = 0; k < n; k++) {
        const a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2, x0 = l.x + Math.cos(a0) * rad, y0 = l.y + Math.sin(a0) * rad * 0.85, x1 = l.x + Math.cos(a1) * rad, y1 = l.y + Math.sin(a1) * rad * 0.85;
        const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, len = Math.hypot(x1 - x0, y1 - y0);
        if (masc.v(mx, my) < 0.55) continue;
        caja.poner(mx, Math.max(0.2, alturaEn(mx, my)), my, len, alto, 0.45, -Math.atan2(y1 - y0, x1 - x0), C(0xa79c88));
        torre.poner(x0, Math.max(0.2, alturaEn(x0, y0)), y0, 0.55, alto * 1.5, 0.55, 0, C(0xa79c88));
      }
    };
    if (tg.includes("capital")) {
      corro(26, 7, 1.15); muralla(8, 1.4);
      torre.poner(l.x, h0, l.y, 1.5, 6, 1.5, 0, C(0xb5aa96)); aguja.poner(l.x, h0 + 6, l.y, 1.8, 3, 1.8, 0, C(PIZARRA));
      for (const [ox, oz] of [[-2, -1.5], [2, -1.5]]) { torre.poner(l.x + ox, h0, l.y + oz, 0.9, 4.2, 0.9, 0, C(0xb5aa96)); aguja.poner(l.x + ox, h0 + 4.2, l.y + oz, 1.1, 2, 1.1, 0, C(PIZARRA)); }
      const [pr, pg, pb] = pol.rgb(l.x, l.y);
      banderas.push({ p: new THREE.Vector3(l.x - RX, h0 + 9, l.y - RZ), color: new THREE.Color().setRGB(pr, pg, pb, THREE.SRGBColorSpace).multiplyScalar(0.8) });
      humos.push(new THREE.Vector3(l.x - RX + 3, h0 + 1.5, l.y - RZ + 2));
    } else if (tg.includes("ciudad") || tg.includes("mercante")) {
      corro(13, 4.2, 1.0); if (!tg.includes("mercante") || ra() < 0.5) muralla(5, 1.1);
      torre.poner(l.x, h0, l.y, 0.8, 3.2, 0.8, 0, C(0xb0a490)); aguja.poner(l.x, h0 + 3.2, l.y, 1, 1.6, 1, 0, C(TEJAS[0]));
      if (ra() < 0.6) humos.push(new THREE.Vector3(l.x - RX + 1.5, h0 + 1.2, l.y - RZ));
    } else if (tg.includes("fortaleza")) {
      muralla(3.2, 1.8); torre.poner(l.x, h0, l.y, 1.3, 4.5, 1.3, 0, C(0x9a9080)); aguja.poner(l.x, h0 + 4.5, l.y, 1.5, 1.8, 1.5, 0, C(PIZARRA));
    } else if (tg.includes("catedral")) {
      corro(4, 3, 0.9); caja.poner(l.x, h0, l.y, 1.4, 2.4, 3.6, 0.3, C(0xe0d8c6)); tejado.poner(l.x, h0 + 2.4, l.y, 1.5, 1.4, 3.7, 0.3, C(PIZARRA));
      torre.poner(l.x, h0, l.y + 1.6, 0.6, 4.2, 0.6, 0, C(0xe0d8c6)); aguja.poner(l.x, h0 + 4.2, l.y + 1.6, 0.75, 3.4, 0.75, 0, C(PIZARRA));
    } else if (tg.includes("ruinas")) {
      for (let k = 0; k < 6; k++) { const x = l.x + (ra() - 0.5) * 5, y = l.y + (ra() - 0.5) * 4; caja.poner(x, Math.max(0.2, alturaEn(x, y)), y, 0.5 + ra() * 0.8, 0.4 + ra() * 1.6, 0.5, ra() * 3, C(0x8c867c)); }
    } else if (tg.includes("aldea")) {
      corro(5, 2.4, 0.85);
      if (ra() < 0.3) humos.push(new THREE.Vector3(l.x - RX, h0 + 1, l.y - RZ));
    }
  }
  for (const p of [pino, copa, seco, penasco, caja, tejado, torre, aguja]) p.fin();

  /* Lo que se mueve va instanciado o en partículas: una llamada de dibujo por tipo, no una por pieza
     (en la gráfica integrada, cientos de llamadas pesaban más que los triángulos). */
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Vector3(), p4 = new THREE.Vector3(), Y4 = new THREE.Vector3(0, 1, 0);
  const colocar = (me: THREE.InstancedMesh, i: number, x: number, y: number, z: number, giro: number, esc = 1) => {
    q4.setFromAxisAngle(Y4, giro); m4.compose(p4.set(x, y, z), q4, e4.set(esc, esc, esc)); me.setMatrixAt(i, m4);
  };

  // estandartes de las capitales, con el color de su reino
  {
    const geo = new THREE.PlaneGeometry(2.6, 1.5, 3, 1).translate(1.3, 0, 0);
    const me = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), Math.max(1, banderas.length));
    me.count = banderas.length; me.frustumCulled = false; E.add(me);
    banderas.forEach((b, i) => me.setColorAt(i, b.color));
    if (me.instanceColor) me.instanceColor.needsUpdate = true;
    const fases = banderas.map(() => Math.random() * 6);
    anims.push((t) => { banderas.forEach((b, i) => colocar(me, i, b.p.x, b.p.y, b.p.z, Math.sin(t * 2 + fases[i]) * 0.35)); me.instanceMatrix.needsUpdate = true; });
  }

  // humo de chimeneas y volcanes: un solo sistema de partículas
  {
    const c = document.createElement("canvas"); c.width = c.height = 16; const g = c.getContext("2d")!;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5) / 8; if (d < 1) { g.fillStyle = `rgba(110,104,100,${d < 0.6 ? 0.85 : 0.45})`; g.fillRect(x, y, 1, 1); } }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
    const volcanes = M.relieve.filter((q) => q.t.startsWith("vulcan"));
    const fuentes = [...humos.map((b) => ({ b, G: 1 })), ...volcanes.map((q) => ({ b: new THREE.Vector3(q.x - RX, alturaEn(q.x, q.y) + q.s * 0.6, q.y - RZ), G: 3 }))];
    const bocanadas = fuentes.flatMap((f) => Array.from({ length: 4 }, (_, k) => ({ ...f, f: k / 4 + Math.random() * 0.2 })));
    const humo = new Particulas(bocanadas.length, tex, 1, { niebla: E.fog as THREE.Fog, altoPx: 360, fov: 32 });
    E.add(humo.puntos);
    anims.push((t) => {
      bocanadas.forEach((q, i) => {
        const v = (t * 0.1 + q.f) % 1, G = q.G;
        humo.pos[i * 3] = q.b.x + v * 4 * G; humo.pos[i * 3 + 1] = q.b.y + v * 7 * G; humo.pos[i * 3 + 2] = q.b.z - v * 2 * G;
        humo.tam[i] = (0.8 + v * 2.6) * G; humo.alfa[i] = (1 - v) * Math.min(1, v * 5) * 0.8;
      });
      humo.actualizar();
    });
  }

  // barcos por las rutas marítimas: casco y vela instanciados
  {
    const rutas = M.lineas.rutas.map((q) => {
      const pts: [number, number][] = []; for (let i = 0; i < q.p.length; i += 2) pts.push([q.p[i], q.p[i + 1]]);
      let L = 0; const acum = [0]; for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); acum.push(L); }
      return { pts, acum, L };
    }).filter((q) => q.L > 60).sort((a, b) => b.L - a.L).slice(0, 26);
    const casco = new THREE.BoxGeometry(2.2, 0.6, 0.8).translate(0, 0.3, 0), vela = new THREE.BufferGeometry();
    vela.setAttribute("position", new THREE.Float32BufferAttribute([0, 0.6, -0.7, 0, 0.6, 0.7, 0, 2.6, -0.2], 3)); vela.computeVertexNormals();
    const cascos = new THREE.InstancedMesh(casco, new THREE.MeshLambertMaterial({ color: 0x5c4030, flatShading: true }), rutas.length);
    const velas = new THREE.InstancedMesh(vela, new THREE.MeshLambertMaterial({ color: 0xf0ead8, side: THREE.DoubleSide }), rutas.length);
    cascos.frustumCulled = velas.frustumCulled = false; E.add(cascos, velas);
    const barcos = rutas.map((ru, i) => ({ ru, u: (i * 0.37) % 1, vel: 3 + (i % 4) }));
    anims.push((t) => {
      barcos.forEach((b, n) => {
        const { pts, acum, L } = b.ru, ida = ((t * b.vel) / L + b.u) % 2, d = (ida < 1 ? ida : 2 - ida) * L;
        let i = 1; while (i < acum.length - 1 && acum[i] < d) i++;
        const k = (d - acum[i - 1]) / Math.max(0.001, acum[i] - acum[i - 1]), x = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, y = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k;
        const dx = (pts[i][0] - pts[i - 1][0]) * (ida < 1 ? 1 : -1), dy = (pts[i][1] - pts[i - 1][1]) * (ida < 1 ? 1 : -1), giro = -Math.atan2(dy, dx);
        const alto = 0.05 + Math.sin(t * 2 + b.u * 9) * 0.08;
        colocar(cascos, n, x - RX, alto, y - RZ, giro); colocar(velas, n, x - RX, alto, y - RZ, giro);
      });
      cascos.instanceMatrix.needsUpdate = true; velas.instanceMatrix.needsUpdate = true;
    });
  }

  // bandadas de pájaros sobre la tierra, en partículas
  {
    const c = document.createElement("canvas"); c.width = c.height = 5; const g = c.getContext("2d")!; g.fillStyle = "#2a2622";
    for (const [x, y] of [[0, 1], [1, 2], [2, 3], [3, 2], [4, 1]]) g.fillRect(x, y, 1, 1);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
    const ra = azar(4), bandadas = Array.from({ length: 9 }, () => { const l = LUGARES_MAPA[Math.floor(ra() * LUGARES_MAPA.length)]; return { cx: l.x - RX, cz: l.y - RZ, rad: 14 + ra() * 20, f: ra() * 6 }; });
    const aves = new Particulas(bandadas.length * 5, tex, 1, { niebla: E.fog as THREE.Fog, altoPx: 360, fov: 32 });
    aves.alfa.fill(1); aves.tam.fill(1.6); E.add(aves.puntos);
    anims.push((t) => {
      bandadas.forEach((b, j) => { for (let k = 0; k < 5; k++) {
        const i = j * 5 + k, a = t * 0.25 + b.f - k * 0.05;
        aves.pos[i * 3] = b.cx + Math.cos(a) * b.rad + k * 0.9; aves.pos[i * 3 + 1] = 26 + Math.sin(t * 3 + k) * 0.4; aves.pos[i * 3 + 2] = b.cz + Math.sin(a) * b.rad * 0.7 + (k % 2) * 0.9;
      } });
      aves.actualizar();
    });
  }

  // nubes: todas las bolas de todas las nubes en una malla instanciada
  {
    const rn = azar(12), N = 18, B = 5;
    const me = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 0), new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, flatShading: true }), N * B);
    me.frustumCulled = false; E.add(me);
    const nubes = Array.from({ length: N }, () => ({
      x0: (rn() - 0.5) * ANCHO_MAPA * 1.6, y: 62 + rn() * 26, z: (rn() - 0.5) * ALTO_MAPA * 1.3,
      bolas: Array.from({ length: B }, () => { const w = 14 + rn() * 22; return { w, x: (rn() - 0.5) * 36, y: rn() * 3, z: (rn() - 0.5) * 14 }; }),
    }));
    const esc = new THREE.Vector3(), id = new THREE.Quaternion();
    anims.push((t) => {
      nubes.forEach((n, i) => {
        const x = ((n.x0 + t * (3 + (i % 3)) + ANCHO_MAPA * 0.8) % (ANCHO_MAPA * 1.6) + ANCHO_MAPA * 1.6) % (ANCHO_MAPA * 1.6) - ANCHO_MAPA * 0.8;
        n.bolas.forEach((b, k) => { m4.compose(p4.set(x + b.x, n.y + b.y, n.z + b.z), id, esc.set(b.w, b.w * 0.42, b.w * 0.7)); me.setMatrixAt(i * B + k, m4); });
      });
      me.instanceMatrix.needsUpdate = true;
    });
  }

  return { alturaEn };
}
