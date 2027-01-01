/* eslint-disable @typescript-eslint/no-explicit-any */
/* =============================================================================
   LA FRACTURA en Phaser: pinturas. Todo el arte del mapa se dibuja aquí sobre canvas y luego se sube
   como textura. Hay tres familias:
   - El suelo del mundo entero, horneado una vez: silueta del continente con costa irregular, playa,
     aguas someras, biomas que se funden unos con otros, lagos, detalle de cada terreno y caminos.
   - Lo que tiene volumen (árboles, picos, rocas, ciudades, fortalezas...), que va en piezas sueltas
     para que se ordene por profundidad con las tropas y no se emborrone al acercar la vista.
   - Niebla, brillos y marcas.
============================================================================= */

export type Ctx = CanvasRenderingContext2D;
export const hash = (x: number, y: number, k = 0): number => { let h = (x * 374761393 + y * 668265263 + k * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const hex = (h: string): number[] => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
export const mezcla = (a: string, b: string, t: number): string => { const x = hex(a), y = hex(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
export const oscuro = (c: string, t: number): string => mezcla(c, "#000000", t);
export const claro = (c: string, t: number): string => mezcla(c, "#ffffff", t);
export const colorNum = (c: string): number => parseInt(c.slice(1), 16);
export function lienzo(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  return [c, c.getContext("2d") as Ctx];
}

/* Color de base de cada terreno (el suelo, sin lo que crece encima) */
export const SUELO: Record<string, string> = {
  llanura: "#6f8a44", bosque: "#4f7340", montana: "#7c7466", desierto: "#c8a567", agua: "#2f6f8f", magica: "#66708a", huesos: "#9a9382", foso: "#2c4652", vacio: "#000000"
};
const MAR: Record<string, [string, string, string]> = {
  mar: ["#0d2a3d", "#12425a", "#3f8fa0"], abismo: ["#0a0714", "#1a1230", "#6a4aa8"], ceniza: ["#12100f", "#221d1b", "#6f6a62"]
};
export const estiloMar = (tipo: string): string => (tipo === "horizonte" ? "abismo" : tipo === "muertos" ? "ceniza" : "mar");

/* Ruido suave de 0 a 1, repetible */
function ruido(x: number, y: number, k: number): number {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(x0, y0, k), b = hash(x0 + 1, y0, k), c = hash(x0, y0 + 1, k), d = hash(x0 + 1, y0 + 1, k);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

/* =============================================================================
   EL SUELO DEL MUNDO
============================================================================= */
export interface Suelo { lienzo: HTMLCanvasElement; P: number; caminos: Array<Array<{ x: number; y: number }>>; espuma: HTMLCanvasElement; ancho2: number; alto2: number }

export function hornearSuelo(est: any, P: number): Suelo {
  const w = est.ancho, h = est.alto, W = w * P, H = h * P;
  const semilla = est.semilla % 9973;
  const t = (x: number, y: number): string => (x < 0 || y < 0 || x >= w || y >= h ? "vacio" : est.casillas[y][x].t);
  // 1. Colores de base, uno por casilla, estirados con suavizado: los biomas se funden. Todos los lienzos pequeños
  //    llevan una casilla de margen, así la tierra del borde del mapa también tiene orilla. Las máscaras de tierra y
  //    de lagos van a 1 píxel por casilla: al estirarlas, la costa sale redondeada en vez de seguir la cuadrícula.
  const R = 4;
  const [cm, gm] = lienzo((w + 2) * R, (h + 2) * R);
  const [mt, gt] = lienzo(w + 2, h + 2);
  const [ml, gl] = lienzo(w + 2, h + 2);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const tt = t(x, y);
    if (tt === "vacio") continue;
    // El agua navegable no es tierra: va en su propia máscara y se pinta como mar claro
    if (tt === "agua") { gl.fillStyle = "#fff"; gl.fillRect(x + 1, y + 1, 1, 1); continue; }
    const base = SUELO[tt] || SUELO.llanura;
    gm.fillStyle = mezcla(base, hash(x, y, semilla) > 0.5 ? "#ffffff" : "#000000", hash(x, y, semilla + 3) * 0.1);
    gm.fillRect((x + 1) * R, (y + 1) * R, R, R);
    gt.fillStyle = "#fff"; gt.fillRect(x + 1, y + 1, 1, 1);
  }
  // Las casillas de tierra pegadas al vacío llevan su color un poco hacia fuera para que la orilla no salga negra
  const [cm2, gm2] = lienzo((w + 2) * R, (h + 2) * R);
  gm2.drawImage(cm, 0, 0);
  for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
    if (t(x, y) !== "vacio" && t(x, y) !== "agua") continue;
    let col: string | null = null;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const v = t(x + dx, y + dy); if (v !== "vacio" && v !== "agua") { col = SUELO[v]; break; } }
    if (col) { gm2.fillStyle = col; gm2.fillRect((x + 1) * R, (y + 1) * R, R, R); }
  }
  const [gc, g] = lienzo(W, H);
  const estirar = (origen: HTMLCanvasElement, desenfoque = 0): Uint8ClampedArray => {
    const [, x] = lienzo(W, H);
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high";
    if (desenfoque) x.filter = `blur(${desenfoque}px)`;
    x.drawImage(origen, -P, -P, W + 2 * P, H + 2 * P);
    return x.getImageData(0, 0, W, H).data;
  };
  // El agua navegable se desenfoca antes de recortarla: así su borde sale redondeado y no en octógonos
  const col = estirar(cm2), tierra = estirar(mt), lago = estirar(ml, P * 0.45);
  const img = g.createImageData(W, H), d = img.data;
  // Espuma que se mueve: dos franjas paralelas a la costa, a media resolución, una al lado de la otra en el mismo lienzo.
  // La escena las enciende y apaga por turnos y parece que las olas llegan a la orilla.
  const W2 = Math.ceil(W / 2), H2 = Math.ceil(H / 2);
  const [ce, ge] = lienzo(W2 * 2, H2);
  const ie = ge.createImageData(W2 * 2, H2), de = ie.data;
  const arena = hex("#d2bd8a");
  const estilo = MAR[estiloMar(est.tipo)], somero = hex(estilo[2]), medio = hex(estilo[1]);
  const nav = [(somero[0] + medio[0]) / 2, (somero[1] + medio[1]) / 2, (somero[2] + medio[2]) / 2];
  const k1 = semilla + 11, k2 = semilla + 29, k3 = semilla + 53;
  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      const i = (py * W + px) * 4;
      const fx = px / P, fy = py / P;
      const n = ruido(fx * 1.7, fy * 1.7, k1) * 0.6 + ruido(fx * 5.3, fy * 5.3, k2) * 0.4;   // forma de la orilla
      const grano = ruido(fx * 9, fy * 9, k3) * 0.5 + ruido(fx * 23, fy * 23, k2) * 0.5;      // textura del suelo
      const a = tierra[i + 3] / 255, umbral = 0.5 + (n - 0.5) * 0.42;
      if (a > umbral) {
        let r = col[i], gg = col[i + 1], b = col[i + 2];
        const luz = 0.86 + grano * 0.28;
        r *= luz; gg *= luz; b *= luz;
        const playa = 1 - Math.min(1, (a - umbral) / 0.1);
        if (playa > 0) { r += (arena[0] - r) * playa * 0.85; gg += (arena[1] - gg) * playa * 0.85; b += (arena[2] - b) * playa * 0.85; }
        d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255;
      } else {
        if (!(px & 1) && !(py & 1)) {
          const b1 = Math.max(0, 1 - Math.abs(a - (umbral - 0.07)) / 0.035), b2 = Math.max(0, 1 - Math.abs(a - (umbral - 0.17)) / 0.04);
          if (b1 > 0 || b2 > 0) {
            const e = ((py >> 1) * W2 * 2 + (px >> 1)) * 4, fuerza = 0.55 + grano * 0.45;
            if (b1 > 0) { de[e] = 240; de[e + 1] = 246; de[e + 2] = 250; de[e + 3] = b1 * fuerza * 230; }
            if (b2 > 0) { const e2 = e + W2 * 4; de[e2] = 240; de[e2 + 1] = 246; de[e2 + 2] = 250; de[e2 + 3] = b2 * fuerza * 200; }
          }
        }
        // Agua. La navegable se ve más clara que el mar abierto, con una línea tenue donde se acaba.
        // Pegadas a la tierra, aguas someras y una raya de espuma.
        const l = lago[i + 3] / 255, ul = 0.42 + (n - 0.5) * 0.24;
        const dentro = l <= ul ? 0 : Math.min(1, (l - ul) / 0.1);
        const f = a > umbral - 0.3 ? (a - (umbral - 0.3)) / 0.3 : 0;
        const espuma = a > umbral - 0.03 ? 1 : 0;
        const raya = dentro > 0 && dentro < 1 ? 0.16 : 0;
        const alfa = Math.max(dentro * (0.46 + grano * 0.12), f * f * 0.75) + espuma * 0.5 + raya;
        if (alfa <= 0.004) { d[i + 3] = 0; continue; }
        const cf = Math.min(1, f * 1.2);
        let r = nav[0] + (somero[0] - nav[0]) * cf, gg = nav[1] + (somero[1] - nav[1]) * cf, b = nav[2] + (somero[2] - nav[2]) * cf;
        if (raya) { r += (somero[0] - r) * 0.6; gg += (somero[1] - gg) * 0.6; b += (somero[2] - b) * 0.6; }
        if (espuma) { r += (235 - r) * 0.9; gg += (240 - gg) * 0.9; b += (235 - b) * 0.9; }
        d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = Math.min(255, alfa * 255);
      }
    }
  }
  g.putImageData(img, 0, 0);
  ge.putImageData(ie, 0, 0);

  // 2. Sombra del borde de la tierra hacia dentro (da volumen a la orilla) y luz general
  g.save(); g.globalCompositeOperation = "source-atop";
  const luzG = g.createLinearGradient(0, 0, W, H);
  luzG.addColorStop(0, "rgba(255,240,200,.10)"); luzG.addColorStop(1, "rgba(10,5,30,.18)");
  g.fillStyle = luzG; g.fillRect(0, 0, W, H);

  // 3. Detalle de cada terreno, pintado solo sobre la tierra
  const u = P / 40;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const tt = t(x, y), X = x * P, Y = y * P;
    const r = (k: number): number => hash(x, y, semilla + k);
    if (tt === "llanura" || tt === "bosque") {
      g.strokeStyle = tt === "bosque" ? "rgba(30,52,26,.5)" : "rgba(52,74,30,.5)"; g.lineWidth = 1.2 * u; g.lineCap = "round";
      for (let i = 0; i < (tt === "bosque" ? 4 : 6); i++) { const bx = X + r(i * 3) * P, by = Y + r(i * 3 + 1) * P; g.beginPath(); g.moveTo(bx - 2 * u, by); g.lineTo(bx - 1 * u, by - 3.4 * u); g.moveTo(bx, by); g.lineTo(bx + 0.4 * u, by - 4.2 * u); g.moveTo(bx + 2 * u, by); g.lineTo(bx + 1.6 * u, by - 3 * u); g.stroke(); }
      if (tt === "llanura" && r(40) > 0.6) { g.fillStyle = ["rgba(240,220,120,.75)", "rgba(230,230,240,.7)", "rgba(210,120,130,.7)"][Math.floor(r(41) * 3)]; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(X + r(50 + i) * P, Y + r(60 + i) * P, 1.1 * u, 0, 7); g.fill(); } }
    } else if (tt === "desierto") {
      g.strokeStyle = "rgba(120,88,40,.38)"; g.lineWidth = 1.3 * u; g.lineCap = "round";
      for (let i = 0; i < 3; i++) { const by = Y + (0.2 + i * 0.3 + r(i) * 0.1) * P; g.beginPath(); g.moveTo(X + 2 * u, by); g.bezierCurveTo(X + P * 0.3, by - 4 * u, X + P * 0.6, by + 4 * u, X + P - 2 * u, by - 1 * u); g.stroke(); }
      g.strokeStyle = "rgba(255,240,200,.25)"; g.lineWidth = 0.9 * u;
      for (let i = 0; i < 3; i++) { const by = Y + (0.2 + i * 0.3 + r(i) * 0.1) * P + 1.6 * u; g.beginPath(); g.moveTo(X + 2 * u, by); g.bezierCurveTo(X + P * 0.3, by - 4 * u, X + P * 0.6, by + 4 * u, X + P - 2 * u, by - 1 * u); g.stroke(); }
    } else if (tt === "montana") {
      g.strokeStyle = "rgba(40,34,30,.4)"; g.lineWidth = 1.1 * u;
      for (let i = 0; i < 4; i++) { const bx = X + r(i * 5) * P, by = Y + r(i * 5 + 1) * P; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + (r(i * 5 + 2) - 0.5) * 9 * u, by + 5 * u); g.lineTo(bx + (r(i * 5 + 3) - 0.5) * 9 * u, by + 9 * u); g.stroke(); }
      g.fillStyle = "rgba(60,54,48,.55)"; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(X + r(70 + i) * P, Y + r(80 + i) * P, 2.2 * u, 1.4 * u, 0, 0, 7); g.fill(); }
    } else if (tt === "magica") {
      const cx = X + P / 2, cy = Y + P / 2;
      const gr = g.createRadialGradient(cx, cy, 2, cx, cy, P * 0.7);
      gr.addColorStop(0, "rgba(200,150,255,.42)"); gr.addColorStop(1, "rgba(200,150,255,0)");
      g.fillStyle = gr; g.fillRect(X - P * 0.2, Y - P * 0.2, P * 1.4, P * 1.4);
      g.strokeStyle = "rgba(225,195,255,.4)"; g.lineWidth = 1 * u; g.setLineDash([3 * u, 4 * u]);
      g.beginPath(); g.arc(cx, cy, 13 * u, 0, 7); g.stroke(); g.setLineDash([]);
    } else if (tt === "huesos") {
      g.strokeStyle = "rgba(232,224,203,.8)"; g.lineWidth = 1.5 * u; g.lineCap = "round";
      for (let i = 0; i < 3; i++) { const bx = X + (0.15 + r(i * 7) * 0.7) * P, by = Y + (0.2 + r(i * 7 + 1) * 0.65) * P, an = r(i * 7 + 2) * 3; g.beginPath(); g.moveTo(bx - Math.cos(an) * 4 * u, by - Math.sin(an) * 4 * u); g.lineTo(bx + Math.cos(an) * 4 * u, by + Math.sin(an) * 4 * u); g.stroke(); }
      g.strokeStyle = "rgba(60,54,46,.35)"; g.lineWidth = 0.9 * u;
      for (let i = 0; i < 3; i++) { const bx = X + r(90 + i) * P, by = Y + r(95 + i) * P; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + 6 * u, by + 2 * u); g.stroke(); }
    }
  }

  // 4. Caminos: de cada ciudad a las dos más cercanas, por donde menos cuesta andar
  const sitios: Array<{ x: number; y: number }> = Object.values(est.ciudades).map((c: any) => ({ x: c.x, y: c.y }));
  const caminos: Array<Array<{ x: number; y: number }>> = [];
  const hechos = new Set<string>();
  const costeDe = (x: number, y: number): number => { const v = t(x, y); return v === "vacio" || v === "agua" ? 0 : v === "llanura" ? 1 : v === "desierto" ? 1.6 : v === "bosque" ? 2.2 : v === "montana" ? 4 : 1.4; };
  const ruta = (a: { x: number; y: number }, b: { x: number; y: number }): Array<{ x: number; y: number }> | null => {
    const dist = new Float32Array(w * h).fill(1e9), prev = new Int32Array(w * h).fill(-1), cola: number[] = [];
    dist[a.y * w + a.x] = 0; cola.push(a.y * w + a.x);
    while (cola.length) {
      let mi = 0; for (let i = 1; i < cola.length; i++) if (dist[cola[i]] < dist[cola[mi]]) mi = i;
      const cur = cola.splice(mi, 1)[0], cx = cur % w, cy = Math.floor(cur / w);
      if (cx === b.x && cy === b.y) break;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = cx + dx, ny = cy + dy, c = costeDe(nx, ny);
        if (!c) continue;
        const nd = dist[cur] + c * (dx && dy ? 1.4 : 1) + (hechos.has(`${nx},${ny}`) ? -0.35 : 0);
        if (nd < dist[ny * w + nx]) { dist[ny * w + nx] = nd; prev[ny * w + nx] = cur; cola.push(ny * w + nx); }
      }
    }
    if (prev[b.y * w + b.x] < 0) return null;
    const out: Array<{ x: number; y: number }> = [];
    for (let k = b.y * w + b.x; k >= 0; k = prev[k]) { out.unshift({ x: k % w, y: Math.floor(k / w) }); if (k === a.y * w + a.x) break; }
    return out;
  };
  const pares = new Set<string>();
  sitios.forEach((a, i) => {
    sitios.map((b, j) => ({ j, d: Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) })).filter(o => o.j !== i).sort((p, q) => p.d - q.d).slice(0, 2).forEach(o => {
      const k = i < o.j ? `${i}-${o.j}` : `${o.j}-${i}`;
      if (pares.has(k) || o.d > Math.max(w, h) * 0.55) return;
      pares.add(k);
      const r = ruta(a, sitios[o.j]);
      if (r && r.length > 1) { caminos.push(r); r.forEach(p => hechos.add(`${p.x},${p.y}`)); }
    });
  });
  const trazar = (r: Array<{ x: number; y: number }>): void => {
    const pt = r.map((p, i) => ({ x: (p.x + 0.5 + (i > 0 && i < r.length - 1 ? (hash(p.x, p.y, semilla + 7) - 0.5) * 0.36 : 0)) * P, y: (p.y + 0.58 + (i > 0 && i < r.length - 1 ? (hash(p.x, p.y, semilla + 8) - 0.5) * 0.3 : 0)) * P }));
    g.beginPath(); g.moveTo(pt[0].x, pt[0].y);
    for (let i = 1; i < pt.length - 1; i++) { const mx = (pt[i].x + pt[i + 1].x) / 2, my = (pt[i].y + pt[i + 1].y) / 2; g.quadraticCurveTo(pt[i].x, pt[i].y, mx, my); }
    g.lineTo(pt[pt.length - 1].x, pt[pt.length - 1].y);
    g.stroke();
  };
  g.lineCap = "round"; g.lineJoin = "round";
  g.strokeStyle = "rgba(48,36,22,.42)"; g.lineWidth = 5.6 * u; caminos.forEach(trazar);
  g.strokeStyle = "rgba(196,170,120,.82)"; g.lineWidth = 3.2 * u; caminos.forEach(trazar);
  g.strokeStyle = "rgba(120,96,60,.5)"; g.lineWidth = 0.8 * u; g.setLineDash([2.5 * u, 4.5 * u]); caminos.forEach(trazar); g.setLineDash([]);
  g.restore();
  return { lienzo: gc, P, caminos, espuma: ce, ancho2: W2, alto2: H2 };
}

/* El mar (o el abismo): una loseta que se repite sin costura y se desplaza despacio. Una sola capa: cada capa a pantalla
   completa es una pasada más para la gráfica. */
export function pintarMar(g: Ctx, S: number, estilo: string): void {
  const [fondo, medio, luz] = MAR[estilo] || MAR.mar;
  g.fillStyle = fondo; g.fillRect(0, 0, S, S);
  const copias = [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S], [S, S], [-S, -S], [S, -S], [-S, S]];
  for (let i = 0; i < 26; i++) {
    const x = hash(i, 1, 3) * S, y = hash(i, 2, 3) * S, r = S * (0.12 + hash(i, 3, 3) * 0.2);
    for (const [ox, oy] of copias) {
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      gr.addColorStop(0, medio + "66"); gr.addColorStop(1, medio + "00");
      g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
    }
  }
  if (estilo === "abismo") { for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(220,200,255,${0.25 + hash(i, 9, 2) * 0.6})`; const r = 0.5 + hash(i, 8, 2) * 1.3; g.beginPath(); g.arc(hash(i, 5, 2) * S, hash(i, 6, 2) * S, r, 0, 7); g.fill(); } }
  g.strokeStyle = luz + (estilo === "abismo" ? "26" : "34"); g.lineWidth = S / 170; g.lineCap = "round";
  for (let i = 0; i < 34; i++) {
    const x = hash(i, 11, 5) * S, y = hash(i, 12, 5) * S, l = S * (0.03 + hash(i, 13, 5) * 0.05);
    for (const [ox, oy] of copias.slice(0, 5)) { g.beginPath(); g.moveTo(x + ox - l, y + oy); g.quadraticCurveTo(x + ox - l / 2, y + oy - l * 0.35, x + ox, y + oy); g.quadraticCurveTo(x + ox + l / 2, y + oy + l * 0.35, x + ox + l, y + oy); g.stroke(); }
  }
}

/* Provincias en un solo lienzo (R píxeles por casilla): tinte del dueño, franja que se apaga hacia dentro y frontera
   entre dueños distintos. Las fronteras son curvas: cada píxel mira las nueve casillas de alrededor con un peso que baja
   con la distancia (y un poco de ruido), y la frontera pasa por donde dos provincias pesan lo mismo. Las casillas que
   no tocan ninguna frontera se rellenan de una vez. Se pinta solo cuando cambia un dueño o lo que se ve. */
export function pintarTerritorios(c: HTMLCanvasElement, est: any, vis: number[], colores: string[], R: number): void {
  const g = c.getContext("2d") as Ctx, w = est.ancho, h = est.alto, W = c.width, H = c.height, ww = w + 2;
  // Clase de cada casilla (con una casilla de margen): provincia (>= 0), mar o vacío (-1), sin explorar (-2)
  const clase = new Int32Array(ww * (h + 2)).fill(-1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const cc = est.casillas[y][x];
    if (cc.t !== "agua" && cc.t !== "vacio" && cc.region >= 0) clase[(y + 1) * ww + x + 1] = vis[y * w + x] === 0 ? -2 : cc.region;
  }
  const dueno: Array<number | null> = est.regiones.map((r: any) => r.dueno);
  const rgb = colores.map(hex);
  const img = g.createImageData(W, H), d = img.data;
  const pon = (i: number, r: number, gg: number, b: number, a: number): void => { d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = Math.max(0, Math.min(255, a * 255)); };
  // Desplazamiento con ruido, calculado cada 4 píxeles: las fronteras serpentean un poco
  const k = (est.semilla % 9973) + 71, PW = Math.ceil(W / 4) + 1, PH = Math.ceil(H / 4) + 1;
  const ox = new Float32Array(PW * PH), oy = new Float32Array(PW * PH);
  for (let qy = 0; qy < PH; qy++) for (let qx = 0; qx < PW; qx++) {
    const fx = (qx * 4) / R, fy = (qy * 4) / R;
    ox[qy * PW + qx] = (ruido(fx * 1.4, fy * 1.4, k) - 0.5) * 0.34;
    oy[qy * PW + qx] = (ruido(fx * 1.4 + 17, fy * 1.4 + 5, k) - 0.5) * 0.34;
  }
  const ids = new Int32Array(9), ws = new Float32Array(9);
  for (let ty = 0; ty < h; ty++) for (let tx = 0; tx < w; tx++) {
    const c0 = clase[(ty + 1) * ww + tx + 1];
    // ¿Toca alguna frontera? Si las nueve casillas de alrededor son iguales, la casilla entera es de un color
    let igual = true;
    for (let dy = -1; dy <= 1 && igual; dy++) for (let dx = -1; dx <= 1; dx++) if (clase[(ty + 1 + dy) * ww + tx + 1 + dx] !== c0) { igual = false; break; }
    const x0 = tx * R, y0 = ty * R;
    if (igual) {
      if (c0 < 0) continue;
      const d0 = dueno[c0];
      if (d0 === null) continue;
      const [r, gg, b] = rgb[d0];
      for (let py = y0; py < y0 + R && py < H; py++) for (let px = x0; px < x0 + R && px < W; px++) pon((py * W + px) * 4, r, gg, b, 0.15);
      continue;
    }
    for (let py = y0; py < y0 + R && py < H; py++) for (let px = x0; px < x0 + R && px < W; px++) {
      const q = (py >> 2) * PW + (px >> 2);
      const fx = (px + 0.5) / R + ox[q], fy = (py + 0.5) / R + oy[q];
      const cx = Math.floor(fx), cy = Math.floor(fy);
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = cx + dx, Y = cy + dy;
        const kk = X < -1 || Y < -1 || X > w || Y > h ? -1 : clase[(Y + 1) * ww + X + 1];
        const ex = fx - (X + 0.5), ey = fy - (Y + 0.5), q2 = 1 - (ex * ex + ey * ey) / 2.25;
        if (q2 <= 0) continue;
        const wt = q2 * q2 * q2;
        let j = 0;
        while (j < n && ids[j] !== kk) j++;
        if (j === n) { ids[n] = kk; ws[n] = 0; n++; }
        ws[j] += wt;
      }
      let a1 = -1, w1 = -1, a2 = -9, w2 = -1;
      for (let j = 0; j < n; j++) {
        if (ws[j] > w1) { a2 = a1; w2 = w1; a1 = ids[j]; w1 = ws[j]; }
        else if (ws[j] > w2) { a2 = ids[j]; w2 = ws[j]; }
      }
      if (a1 < 0) continue;
      const m = w2 > 0 ? (w1 - w2) / (w1 + w2) : 1, i = (py * W + px) * 4, d1 = dueno[a1];
      if (d1 !== null) {
        let [r, gg, b] = rgb[d1];
        let al = 0.15;
        const d2 = a2 >= 0 ? dueno[a2] : null;
        if (w2 > 0 && a2 !== -2 && (a2 === -1 || d2 !== d1)) {
          if (a2 === -1) {
            // La costa: franja de color hacia dentro y una raya fina un poco metida en tierra
            al += 0.4 * Math.pow(Math.max(0, 1 - m / 0.5), 2);
            const lin = Math.max(0, 1 - Math.abs(m - 0.17) / 0.035);
            al += (0.85 - al) * lin;
          }
          else {
            al += 0.5 * Math.pow(Math.max(0, 1 - m / 0.4), 2);
            const lin = Math.max(0, Math.min(1, (0.095 - m) / 0.025));          // la raya del color del dueño
            al += (0.95 - al) * lin;
            const osc = Math.max(0, Math.min(1, (0.04 - m) / 0.02));            // y una raya oscura justo en medio
            r += (8 - r) * osc; gg += (6 - gg) * osc; b += (12 - b) * osc; al += (0.75 - al) * osc;
          }
        }
        pon(i, r, gg, b, al);
      } else if (a2 >= 0 && a2 !== a1 && dueno[a2] === null && m < 0.05) {
        // Entre dos provincias sin dueño, una raya tenue y discontinua
        if ((Math.floor((px + py) / (R * 0.22)) & 1) === 1) pon(i, 241, 230, 201, 0.26 * (1 - m / 0.05));
      }
    }
  }
  g.clearRect(0, 0, W, H);
  g.putImageData(img, 0, 0);
}

/* =============================================================================
   LO QUE TIENE VOLUMEN
============================================================================= */
const poli = (g: Ctx, col: string | CanvasGradient, pts: number[][]): void => { g.fillStyle = col; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); g.fill(); };
const sombra = (g: Ctx, rx: number, ry: number): void => { g.fillStyle = "rgba(0,0,0,.3)"; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.fill(); };

/* Árbol: v 0..3 (dos frondosos, un abeto, un árbol seco). cx,cy: dónde queda el pie dentro del lienzo */
export function pintarArbol(g: Ctx, S: number, v: number): void {
  g.save(); g.translate(S / 2, S * 0.9); g.scale(S / 30, S / 30);
  sombra(g, 7.5, 2.4);
  if (v === 2) {
    poli(g, "#4a3220", [[-1, 0], [1, 0], [0.8, -7], [-0.8, -7]]);
    [[9, -4, "#2c4a2a"], [7.4, -9.5, "#345632"], [5.6, -15, "#3d6338"]].forEach(([w, y, c]) => { poli(g, c as string, [[-(w as number), y as number], [w as number, y as number], [0, (y as number) - 9]]); poli(g, "rgba(255,255,220,.13)", [[-(w as number), y as number], [0, y as number], [0, (y as number) - 9]]); });
  } else if (v === 3) {
    g.strokeStyle = "#3a3028"; g.lineWidth = 1.6; g.lineCap = "round";
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0.4, -11); g.lineTo(-4, -17); g.moveTo(0.4, -11); g.lineTo(4.6, -16); g.moveTo(0.2, -7); g.lineTo(-3.4, -10); g.moveTo(2.4, -13.4); g.lineTo(5, -12); g.stroke();
  } else {
    poli(g, "#4a3220", [[-1.2, 0], [1.2, 0], [0.9, -8], [-0.9, -8]]);
    const c0 = v === 0 ? "#2f5230" : "#3a5a2a", c1 = v === 0 ? "#3f6a3c" : "#4e7234", c2 = v === 0 ? "#5a8a4e" : "#6f9444";
    [[0, -11, 8.2, c0], [-3.4, -13.6, 5.6, c1], [3.2, -14.4, 5.4, c1], [-0.4, -17.4, 5.6, c1], [-2.2, -16.6, 3.4, c2], [1.2, -19.4, 2.8, c2]].forEach(([x, y, r, c]) => { g.fillStyle = c as string; g.beginPath(); g.arc(x as number, y as number, r as number, 0, 7); g.fill(); });
  }
  g.restore();
}

/* Pico de montaña: v 0..2. Más ancho que su casilla para que varios juntos formen una sierra */
export function pintarPico(g: Ctx, S: number, v: number): void {
  g.save(); g.translate(S / 2, S * 0.92); g.scale(S / 56, S / 56);
  g.fillStyle = "rgba(0,0,0,.26)"; g.beginPath(); g.ellipse(2, 0, 24, 5, 0, 0, 7); g.fill();
  const alto = [-31, -26, -34][v], cima = [-2, 4, 1][v];
  const roca = g.createLinearGradient(-22, alto, 22, 0); roca.addColorStop(0, "#a39a8c"); roca.addColorStop(0.5, "#756c60"); roca.addColorStop(1, "#3a332e");
  poli(g, roca, [[-24, 0], [cima, alto], [24, 0]]);
  poli(g, "rgba(20,14,24,.42)", [[cima, alto], [24, 0], [cima + 5, 0], [cima + 2, alto * 0.45]]);
  poli(g, "#8c8376", [[-30, 0], [-15, alto * 0.5], [-3, 0]]); poli(g, "rgba(20,14,24,.35)", [[-15, alto * 0.5], [-3, 0], [-11, 0]]);
  if (v !== 1) poli(g, "#6f665b", [[8, 0], [19, alto * 0.42], [30, 0]]);
  poli(g, "#f2f0ea", [[cima, alto], [cima - 5.4, alto * 0.72], [cima - 2, alto * 0.78], [cima + 0.4, alto * 0.66], [cima + 3, alto * 0.76], [cima + 5, alto * 0.73]]);
  poli(g, "rgba(120,140,170,.45)", [[cima, alto], [cima + 0.4, alto * 0.66], [cima + 3, alto * 0.76], [cima + 5, alto * 0.73]]);
  g.strokeStyle = "rgba(30,24,22,.35)"; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-10, alto * 0.3); g.lineTo(-6, alto * 0.12); g.moveTo(-14, -3); g.lineTo(-9, -8); g.stroke();
  g.restore();
}

export function pintarRoca(g: Ctx, S: number): void {
  g.save(); g.translate(S / 2, S * 0.86); g.scale(S / 20, S / 20);
  sombra(g, 7, 2);
  poli(g, "#7c7468", [[-6, 0], [-4, -6], [1, -8], [6, -3], [7, 0]]); poli(g, "#a39a8c", [[-4, -6], [1, -8], [0, -3], [-5, -1]]); poli(g, "rgba(20,14,24,.35)", [[1, -8], [6, -3], [7, 0], [2, 0]]);
  g.restore();
}
export function pintarCalavera(g: Ctx, S: number): void {
  g.save(); g.translate(S / 2, S * 0.8); g.scale(S / 20, S / 20);
  sombra(g, 6.4, 1.8);
  g.strokeStyle = "#e8e0cb"; g.lineWidth = 1.6; g.lineCap = "round";
  for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(-5 + i * 2.6, 0, 5 - i * 0.4, Math.PI * 1.02, Math.PI * 1.7); g.stroke(); }
  g.fillStyle = "#e8e0cb"; g.beginPath(); g.arc(5, -3.4, 3.4, 0, 7); g.fill(); g.fillRect(3.4, -1.6, 3.2, 2.4);
  g.fillStyle = "#1a1612"; g.beginPath(); g.arc(4, -3.8, 0.9, 0, 7); g.arc(6.2, -3.8, 0.9, 0, 7); g.fill();
  g.restore();
}
export function pintarCristal(g: Ctx, S: number): void {
  g.save(); g.translate(S / 2, S * 0.84); g.scale(S / 24, S / 24);
  sombra(g, 6, 1.8);
  poli(g, "#7a4ab8", [[-5, 0], [-6.4, -7], [-3.4, -12], [-1, -6], [-1, 0]]);
  poli(g, "#b98cff", [[-2, 0], [-3.4, -10], [0.4, -19], [4, -10], [2.6, 0]]);
  poli(g, "#e9d6ff", [[0.4, -19], [-3.4, -10], [-0.4, -9]]);
  poli(g, "#8f5bc4", [[2, 0], [3.4, -7], [6.4, -10], [7, -3], [5.4, 0]]);
  g.restore();
}
export function pintarJuncos(g: Ctx, S: number): void {
  g.save(); g.translate(S / 2, S * 0.9); g.scale(S / 16, S / 16);
  g.strokeStyle = "#3a5a34"; g.lineWidth = 1; g.lineCap = "round";
  [-3, -1, 1.4, 3.4].forEach((x, i) => { g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 1, -5, x + (i % 2 ? 2 : -1), -9 - i); g.stroke(); });
  g.fillStyle = "#5a3d24"; g.fillRect(0.6, -11, 1.4, 3.2); g.fillRect(-2.4, -9.4, 1.3, 2.8);
  g.restore();
}

/* =============================================================================
   ESTRUCTURAS. Se dibujan en un lienzo cuadrado de S; el pie queda en (S/2, S*0.8).
============================================================================= */
export interface DatosCiudad { col: string; nivel: number; capital: boolean; neutral: boolean; estilo?: string }
function casa(g: Ctx, x: number, y: number, w: number, h: number, tejado: string, muro: string): void {
  poli(g, muro, [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y - h], [x - w / 2, y - h]]);
  poli(g, "rgba(0,0,0,.28)", [[x, y], [x + w / 2, y], [x + w / 2, y - h], [x, y - h]]);
  poli(g, tejado, [[x - w / 2 - 1, y - h], [x + w / 2 + 1, y - h], [x, y - h - w * 0.62]]);
  poli(g, "rgba(0,0,0,.25)", [[x, y - h - w * 0.62], [x + w / 2 + 1, y - h], [x, y - h]]);
  g.fillStyle = "#f6d67a"; g.fillRect(x - 0.8, y - h * 0.62, 1.6, 2);
}
/* La arquitectura de cada ejército. Todas comparten el pie en (0,0) y la escala de pintarCiudad */
export const ESTILO_CIUDAD: Record<string, string> = {
  "caballeros-del-reino": "castillo", "academia-arcana-de-dolbred": "torres", "trono-de-ceniza": "osario", "compania-dorada": "mercader",
  "hijos-del-acero": "empalizada", "santos-de-asmodeo": "templo", nikaalia: "noche", seosan: "pagoda", okran: "clan",
  pelgiria: "puerto", mravec: "colmena", nernib: "taller", balutia: "legion"
};
const ventana = (g: Ctx, x: number, y: number, w = 1.6, h = 2, col = "#f6d67a"): void => { g.fillStyle = col; g.fillRect(x - w / 2, y - h, w, h); };
const lado = (g: Ctx, pts: number[][]): void => poli(g, "rgba(0,0,0,.28)", pts);
const caja = (g: Ctx, x: number, y: number, w: number, h: number, col: string): void => {
  poli(g, col, [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y - h], [x - w / 2, y - h]]); lado(g, [[x, y], [x + w / 2, y], [x + w / 2, y - h], [x, y - h]]);
};
function torreRedonda(g: Ctx, x: number, y: number, w: number, h: number, muro: string, tejado: string, punta: number): void {
  poli(g, muro, [[x - w / 2, y], [x + w / 2, y], [x + w / 2 - 0.4, y - h], [x - w / 2 + 0.4, y - h]]); lado(g, [[x, y], [x + w / 2, y], [x + w / 2 - 0.4, y - h], [x, y - h]]);
  poli(g, tejado, [[x - w / 2 - 1, y - h], [x + w / 2 + 1, y - h], [x, y - h - punta]]); lado(g, [[x, y - h - punta], [x + w / 2 + 1, y - h], [x, y - h]]);
}
function cupula(g: Ctx, x: number, y: number, r: number, col: string): void {
  g.fillStyle = col; g.beginPath(); g.arc(x, y, r, Math.PI, 0); g.closePath(); g.fill();
  g.fillStyle = "rgba(0,0,0,.25)"; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, 0); g.lineTo(x, y); g.closePath(); g.fill();
}
function humo(g: Ctx, x: number, y: number): void { g.fillStyle = "rgba(200,200,200,.35)"; [[0, 0, 1.6], [1.4, -2.6, 2.2], [0.4, -5.6, 2.8]].forEach(([dx, dy, r]) => { g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); }); }
const cuantas = <T>(l: T[], d: DatosCiudad, mas = 2): T[] => l.slice(0, Math.min(l.length, mas + d.nivel));
const porFondo = (a: number[], b: number[]): number => a[1] - b[1];

function ciudadTorres(g: Ctx, d: DatosCiudad, t: string, t2: string): void {
  // Academia: agujas finas de piedra clara con tejados de su color y luces moradas
  const muro = "#cfc6d8";
  if (d.nivel >= 2 || d.capital) { poli(g, "#8d86a0", [[-17, 0], [17, 0], [17, -4], [-17, -4]]); lado(g, [[4, 0], [17, 0], [17, -4], [4, -4]]); }
  cuantas([[-10, -2, 4.6, 12, 7], [10, -2, 4.6, 13, 7], [-4, -4, 4, 16, 8], [5, -5, 4, 18, 8], [-14, -3, 3.6, 9, 6], [14, -3, 3.6, 10, 6]], d).sort(porFondo)
    .forEach((a, i) => { torreRedonda(g, a[0], a[1], a[2], a[3], muro, i % 2 ? t2 : t, a[4]); ventana(g, a[0], a[1] - a[3] * 0.55, 1.4, 2, "#c79bff"); });
  if (d.capital || d.nivel >= 3) {
    torreRedonda(g, 0, -6, 5.6, 26, muro, t, 10); ventana(g, 0, -24, 1.6, 2.6, "#e6ccff"); ventana(g, 0, -16, 1.6, 2.4, "#c79bff");
    g.fillStyle = "rgba(185,140,255,.55)"; g.beginPath(); g.arc(0, -43, 2.2, 0, 7); g.fill();
  }
}
function ciudadOsario(g: Ctx, d: DatosCiudad, t: string): void {
  // Osses: criptas de piedra gris, una cerca de huesos, un obelisco y una calavera en la capital
  const hueso = "#d9d2bd", gris = "#6f6a62";
  if (d.nivel >= 2 || d.capital) for (let x = -17; x <= 17; x += 3.4) poli(g, hueso, [[x - 0.7, 0], [x + 0.7, 0], [x + 0.4, -5.4], [x - 0.4, -5.4]]);
  cuantas([[-9, -5, 7, 5], [9, -5, 7, 5.4], [0, -8, 6.4, 6], [-14, -9, 5.4, 4], [14, -9, 5.4, 4.4], [-5, -12, 5, 4]], d).sort(porFondo).forEach(c => {
    caja(g, c[0], c[1], c[2], c[3], gris);
    poli(g, oscuro(t, 0.35), [[c[0] - c[2] / 2 - 0.8, c[1] - c[3]], [c[0] + c[2] / 2 + 0.8, c[1] - c[3]], [c[0], c[1] - c[3] - 2.4]]);
    poli(g, "#1a1714", [[c[0] - 1, c[1]], [c[0] + 1, c[1]], [c[0] + 1, c[1] - 2.4], [c[0] - 1, c[1] - 2.4]]); ventana(g, c[0], c[1] - c[3] + 2.6, 1, 1.2, "#9af27a");
  });
  if (d.capital || d.nivel >= 3) {
    poli(g, gris, [[-3, -7], [3, -7], [1.4, -28], [-1.4, -28]]); lado(g, [[0, -7], [3, -7], [1.4, -28], [0, -28]]);
    poli(g, gris, [[-1.4, -28], [1.4, -28], [0, -31]]);
    ventana(g, 0, -18, 1, 3, "#9af27a");
    if (d.capital) { g.fillStyle = hueso; g.beginPath(); g.arc(0, -33.4, 3.2, 0, 7); g.fill(); g.fillRect(-1.8, -31, 3.6, 2); g.fillStyle = "#1a1714"; g.fillRect(-1.8, -34.4, 1.2, 1.3); g.fillRect(0.6, -34.4, 1.2, 1.3); }
  }
}
function ciudadMercader(g: Ctx, d: DatosCiudad, t: string, t2: string): void {
  // Compañía Dorada: casas blancas con cúpulas, toldos de rayas y un palacio con cúpula dorada
  const muro = "#e8dcc0", oro = "#e3bb4e";
  if (d.nivel >= 2 || d.capital) { poli(g, "#c9b48a", [[-18, 0], [18, 0], [18, -4.6], [-18, -4.6]]); lado(g, [[4, 0], [18, 0], [18, -4.6], [4, -4.6]]); }
  cuantas([[-10, -4, 7, 5], [9, -4, 7.4, 5.4], [-15, -8, 6, 4.4], [15, -8, 6, 4.6], [-4, -9, 6, 5], [6, -11, 6, 4.6]], d).sort(porFondo).forEach((c, i) => {
    caja(g, c[0], c[1], c[2], c[3], muro);
    if (i % 2) cupula(g, c[0], c[1] - c[3], c[2] * 0.4, t);
    else {
      poli(g, i % 4 ? t2 : t, [[c[0] - c[2] / 2 - 1.2, c[1] - c[3] + 1], [c[0] + c[2] / 2 + 1.2, c[1] - c[3] + 1], [c[0] + c[2] / 2, c[1] - c[3] - 1.4], [c[0] - c[2] / 2, c[1] - c[3] - 1.4]]);
      g.fillStyle = "rgba(255,255,255,.5)"; for (let k = -2; k <= 2; k += 2) g.fillRect(c[0] + k * c[2] / 6 - 0.5, c[1] - c[3] - 1.4, 1, 2.4);
    }
    ventana(g, c[0] - 1, c[1] - 1, 1.4, 2.4, "#3a2a18");
  });
  if (d.capital || d.nivel >= 3) {
    caja(g, 0, -6, 12, 9, muro);
    cupula(g, 0, -15, 5.6, oro); poli(g, oro, [[-0.5, -20.6], [0.5, -20.6], [0.3, -24], [-0.3, -24]]);
    [-8.4, 8.4].forEach(x => torreRedonda(g, x, -6, 2.2, 15, muro, oro, 3));
    ventana(g, -2.4, -9, 1.4, 3, "#3a2a18"); ventana(g, 2.4, -9, 1.4, 3, "#3a2a18");
  }
}
function ciudadEmpalizada(g: Ctx, d: DatosCiudad, t: string, t2: string): void {
  // Hijos del Acero: campamento de cazadores con empalizada, cabañas de madera y una torre de vigía con ballesta
  const madera = "#8a6a44", madera2 = "#6a4e30";
  for (let x = -18; x <= 18; x += 2.2) poli(g, x < 4 ? madera : madera2, [[x - 1, 0], [x + 1, 0], [x + 1, -6], [x, -7.4], [x - 1, -6]]);
  cuantas([[-9, -7, 7, 5], [9, -7, 7.4, 5.4], [-2, -9, 6, 5], [-14, -11, 5.6, 4], [14, -11, 5.6, 4], [5, -13, 6, 4.6]], d, 1).sort(porFondo)
    .forEach((c, i) => casa(g, c[0], c[1], c[2], c[3], i % 2 ? t2 : t, madera));
  const h = d.capital ? 26 : d.nivel >= 3 ? 20 : 15;
  g.strokeStyle = madera2; g.lineWidth = 1; g.beginPath();
  g.moveTo(-3, -2); g.lineTo(-2, -h); g.moveTo(3, -2); g.lineTo(2, -h); g.moveTo(-3, -2); g.lineTo(2, -h * 0.6); g.moveTo(3, -2); g.lineTo(-2, -h * 0.6); g.stroke();
  poli(g, madera, [[-4, -h], [4, -h], [4, -h - 3], [-4, -h - 3]]); poli(g, t, [[-5, -h - 3], [5, -h - 3], [0, -h - 8]]);
  g.strokeStyle = "#3a3a3a"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(3, -h - 1.6); g.lineTo(8, -h - 2.4); g.moveTo(6.4, -h - 4); g.lineTo(6.4, -h); g.stroke();
  if (d.capital) {
    // un trofeo de caza sobre la puerta
    g.fillStyle = "#d9d2bd"; g.beginPath(); g.arc(-9, -16, 2, 0, 7); g.fill();
    g.strokeStyle = "#d9d2bd"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-10.4, -17); g.lineTo(-12.4, -20); g.moveTo(-7.6, -17); g.lineTo(-5.6, -20); g.stroke();
  }
}
function ciudadTemplo(g: Ctx, d: DatosCiudad, t: string, t2: string): void {
  // Santos de Asmodeo: piedra rojiza, arcos apuntados y una catedral con aguja
  const muro = "#c9b3a2", piedra = "#8a6f62";
  if (d.nivel >= 2 || d.capital) {
    poli(g, piedra, [[-18, 0], [18, 0], [18, -6], [-18, -6]]); lado(g, [[4, 0], [18, 0], [18, -6], [4, -6]]);
    for (let i = -18; i < 18; i += 4) poli(g, piedra, [[i, -6], [i + 2.4, -6], [i + 2.4, -8], [i, -8]]);
  }
  cuantas([[-11, -6, 6.4, 6], [11, -6, 6.4, 6.4], [-15, -10, 5.4, 5], [15, -11, 5.4, 5.4], [-6, -11, 6, 5], [7, -12, 6, 5]], d).sort(porFondo)
    .forEach((c, i) => casa(g, c[0], c[1] + 1, c[2], c[3], i % 2 ? t2 : t, muro));
  const k = d.capital ? 1 : d.nivel >= 3 ? 0.8 : 0.55;
  caja(g, 0, -6, 12, 12 * k, muro);
  poli(g, t2, [[-7, -6 - 12 * k], [7, -6 - 12 * k], [0, -6 - 18 * k]]);
  poli(g, muro, [[-2.6, -6 - 12 * k], [2.6, -6 - 12 * k], [2.2, -6 - 24 * k], [-2.2, -6 - 24 * k]]);
  poli(g, t, [[-3, -6 - 24 * k], [3, -6 - 24 * k], [0, -6 - 36 * k]]);
  g.fillStyle = "#e3bb4e"; g.fillRect(-0.4, -6 - 40 * k, 0.8, 4); g.fillRect(-1.6, -6 - 38.6 * k, 3.2, 0.8);
  g.fillStyle = "#f6d67a"; g.beginPath(); g.arc(0, -6 - 8 * k, 1.8, 0, 7); g.fill();
  [-3.6, 3.6].forEach(x => { g.fillStyle = "#3a1f18"; g.beginPath(); g.moveTo(x - 1, -7); g.lineTo(x - 1, -10); g.lineTo(x, -11.4); g.lineTo(x + 1, -10); g.lineTo(x + 1, -7); g.fill(); });
}
function ciudadNoche(g: Ctx, d: DatosCiudad, t: string, t2: string): void {
  // Nikaalia: mansiones oscuras de tejado empinado, verja de hierro, faroles morados y una luna en la capital
  const muro = "#4a4458", muro2 = "#3a3446";
  if (d.nivel >= 2 || d.capital) {
    g.strokeStyle = "#2a2630"; g.lineWidth = 0.8;
    for (let x = -18; x <= 18; x += 2) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, -5); g.stroke(); }
    g.beginPath(); g.moveTo(-18, -3.6); g.lineTo(18, -3.6); g.stroke();
  }
  cuantas([[-9, -5, 7, 8], [9, -5, 7, 8.4], [-1, -8, 6, 9], [-14, -9, 5.4, 6], [14, -9, 5.4, 6.4], [5, -12, 5.4, 7]], d).sort(porFondo).forEach((c, i) => {
    caja(g, c[0], c[1], c[2], c[3], i % 2 ? muro2 : muro);
    poli(g, oscuro(i % 2 ? t2 : t, 0.3), [[c[0] - c[2] / 2 - 0.8, c[1] - c[3]], [c[0] + c[2] / 2 + 0.8, c[1] - c[3]], [c[0], c[1] - c[3] - c[2]]]);
    ventana(g, c[0] - 1.4, c[1] - c[3] * 0.4, 1.2, 1.8, "#c79bff"); ventana(g, c[0] + 1.4, c[1] - c[3] * 0.7, 1.2, 1.8, "#c79bff");
  });
  if (d.capital || d.nivel >= 3) {
    torreRedonda(g, 0, -8, 4.4, 20, muro, oscuro(t, 0.3), 9); ventana(g, 0, -20, 1.4, 2.4, "#c79bff");
    if (d.capital) { g.fillStyle = "#e9e2ff"; g.beginPath(); g.arc(9, -32, 4, 0, 7); g.fill(); g.fillStyle = "#0b0910"; g.beginPath(); g.arc(10.8, -33, 3.6, 0, 7); g.fill(); }
  }
  g.fillStyle = "rgba(199,155,255,.45)"; [-12, 12].forEach(x => { g.beginPath(); g.arc(x, -2, 1.4, 0, 7); g.fill(); });
}
function ciudadPagoda(g: Ctx, d: DatosCiudad, t: string, t2: string): void {
  // Seosan: casas bajas de madera con tejados curvos y una pagoda de varios pisos
  const muro = "#e6dcc4", madera = "#7a3a28";
  const curvo = (x: number, y: number, w: number, col: string): void => {
    g.fillStyle = col; g.beginPath(); g.moveTo(x - w / 2 - 2, y + 0.6); g.quadraticCurveTo(x - w / 2, y - 0.4, x - w * 0.3, y - 2.4);
    g.lineTo(x + w * 0.3, y - 2.4); g.quadraticCurveTo(x + w / 2, y - 0.4, x + w / 2 + 2, y + 0.6); g.closePath(); g.fill();
  };
  if (d.nivel >= 2 || d.capital) { poli(g, "#b8ae9c", [[-18, 0], [18, 0], [18, -3], [-18, -3]]); curvo(-11, -3, 12, t2); curvo(11, -3, 12, t2); }
  cuantas([[-10, -5, 7, 4], [10, -5, 7, 4], [-15, -9, 5.6, 3.4], [15, -9, 5.6, 3.4], [-6, -10, 6, 3.6], [7, -11, 6, 3.6]], d).sort(porFondo).forEach((c, i) => {
    poli(g, muro, [[c[0] - c[2] / 2, c[1]], [c[0] + c[2] / 2, c[1]], [c[0] + c[2] / 2, c[1] - c[3]], [c[0] - c[2] / 2, c[1] - c[3]]]);
    g.fillStyle = madera; g.fillRect(c[0] - c[2] / 2, c[1] - c[3], 0.6, c[3]); g.fillRect(c[0] + c[2] / 2 - 0.6, c[1] - c[3], 0.6, c[3]); g.fillRect(c[0] - 0.3, c[1] - c[3], 0.6, c[3]);
    curvo(c[0], c[1] - c[3], c[2], i % 2 ? t2 : t);
  });
  const pisos = d.capital ? 5 : d.nivel >= 3 ? 4 : 3;
  for (let k = 0; k < pisos; k++) {
    const w = 8 - k * 1.2, y = -4 - k * 5.4;
    caja(g, 0, y, w, 4, muro);
    g.fillStyle = madera; g.fillRect(-0.4, y - 4, 0.8, 4);
    curvo(0, y - 4, w + 2, k % 2 ? t2 : t);
  }
  g.fillStyle = "#e3bb4e"; g.fillRect(-0.3, -4 - pisos * 5.4 - 4, 0.6, 4);
}
function ciudadClan(g: Ctx, d: DatosCiudad, t: string, t2: string): void {
  // Okran: chozas redondas de paja, empalizada de troncos y un tótem con cuernos en la capital
  const paja = "#b89a5a", paja2 = "#9a7e46", barro = "#8a6a4a";
  if (d.nivel >= 2 || d.capital) for (let x = -18; x <= 18; x += 2.4) poli(g, "#6a4e30", [[x - 1.1, 0], [x + 1.1, 0], [x + 1.1, -5], [x, -6.6], [x - 1.1, -5]]);
  cuantas([[-9, -4, 7], [9, -4, 7.4], [0, -8, 7], [-14, -9, 6], [14, -9, 6], [-5, -12, 5.6], [6, -13, 5.6]], d).sort(porFondo).forEach((c, i) => {
    poli(g, barro, [[c[0] - c[2] / 2, c[1]], [c[0] + c[2] / 2, c[1]], [c[0] + c[2] / 2, c[1] - 2.6], [c[0] - c[2] / 2, c[1] - 2.6]]);
    poli(g, i % 2 ? paja2 : paja, [[c[0] - c[2] / 2 - 1, c[1] - 2.4], [c[0] + c[2] / 2 + 1, c[1] - 2.4], [c[0], c[1] - 2.4 - c[2] * 0.8]]);
    lado(g, [[c[0], c[1] - 2.4 - c[2] * 0.8], [c[0] + c[2] / 2 + 1, c[1] - 2.4], [c[0], c[1] - 2.4]]);
    g.fillStyle = "#2a1c10"; g.fillRect(c[0] - 0.8, c[1] - 2.2, 1.6, 2.2);
    g.fillStyle = i % 2 ? t2 : t; g.fillRect(c[0] - 0.4, c[1] - 2.4 - c[2] * 0.8 - 2, 0.8, 2);
  });
  if (d.capital || d.nivel >= 3) {
    poli(g, "#6a4e30", [[-1.6, -6], [1.6, -6], [1.4, -26], [-1.4, -26]]);
    [-10, -16, -22].forEach((y, k) => { poli(g, k % 2 ? t2 : t, [[-2.6, y], [2.6, y], [2.2, y - 4], [-2.2, y - 4]]); g.fillStyle = "#f0e6d0"; g.fillRect(-1.4, y - 3, 0.8, 0.8); g.fillRect(0.6, y - 3, 0.8, 0.8); });
    if (d.capital) { g.strokeStyle = "#e8e0cc"; g.lineWidth = 1; g.beginPath(); g.moveTo(-1.6, -26); g.quadraticCurveTo(-5, -28, -5, -32); g.moveTo(1.6, -26); g.quadraticCurveTo(5, -28, 5, -32); g.stroke(); }
  }
}
function ciudadPuerto(g: Ctx, d: DatosCiudad, t: string, t2: string): void {
  // Pelgiria: casas de tablas sobre un muelle de pilotes, un mástil con vela y bandera negra, cañones
  const tabla = "#9a7a52", tabla2 = "#7a5c3a";
  poli(g, "#6a4e30", [[-18, 0], [18, 0], [18, -1.6], [-18, -1.6]]);
  for (let x = -17; x <= 17; x += 3) { g.fillStyle = "#4a3420"; g.fillRect(x - 0.4, -1.6, 0.8, 2.4); }
  cuantas([[-10, -3, 7, 5], [9, -3, 7.4, 5.4], [-1, -6, 6, 5.6], [-15, -7, 5.6, 4], [14, -7, 5.6, 4.4], [5, -10, 5.6, 4.6]], d).sort(porFondo).forEach((c, i) => {
    caja(g, c[0], c[1], c[2], c[3], i % 2 ? tabla2 : tabla);
    g.strokeStyle = "rgba(0,0,0,.3)"; g.lineWidth = 0.4;
    for (let k = 1; k < 3; k++) { g.beginPath(); g.moveTo(c[0] - c[2] / 2, c[1] - k * c[3] / 3); g.lineTo(c[0] + c[2] / 2, c[1] - k * c[3] / 3); g.stroke(); }
    poli(g, i % 2 ? t2 : t, [[c[0] - c[2] / 2 - 1, c[1] - c[3]], [c[0] + c[2] / 2 + 1, c[1] - c[3]], [c[0] + c[2] / 2 - 1, c[1] - c[3] - 3], [c[0] - c[2] / 2 + 1, c[1] - c[3] - 3]]);
    ventana(g, c[0], c[1] - c[3] * 0.4);
  });
  const h = d.capital ? 32 : d.nivel >= 3 ? 26 : 20;
  g.fillStyle = "#5a3e24"; g.fillRect(-0.7, -h, 1.4, h - 2); g.fillRect(-5, -h * 0.7, 10, 0.9);
  poli(g, "#e8dcc0", [[-4.6, -h * 0.7 + 0.9], [4.6, -h * 0.7 + 0.9], [3.6, -h * 0.4], [-3.6, -h * 0.4]]);
  poli(g, "#16121a", [[0.7, -h], [8, -h + 1], [7, -h + 3.4], [0.7, -h + 4.2]]);
  g.fillStyle = "#e8e0cc"; g.beginPath(); g.arc(3.8, -h + 2, 1, 0, 7); g.fill();
  if (d.nivel >= 2 || d.capital) [-14, 14].forEach(x => { g.fillStyle = "#2a2a2e"; g.fillRect(x - 2, -2.8, 4, 1.4); g.beginPath(); g.arc(x - 2, -2.1, 0.9, 0, 7); g.fill(); });
}
function ciudadColmena(g: Ctx, d: DatosCiudad, t: string, t2: string): void {
  // Mravec: montículos de arena endurecida llenos de agujeros y una gran colmena con antenas en la capital
  const arena = "#c8a567", arena2 = "#a8864a";
  const monte = (x: number, y: number, w: number, h: number, col: string): void => {
    g.fillStyle = col; g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x - w / 2, y - h * 0.8, x - w * 0.12, y - h); g.lineTo(x + w * 0.12, y - h); g.quadraticCurveTo(x + w / 2, y - h * 0.8, x + w / 2, y); g.closePath(); g.fill();
    g.fillStyle = "rgba(0,0,0,.25)"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w / 2, y); g.quadraticCurveTo(x + w / 2, y - h * 0.8, x + w * 0.12, y - h); g.lineTo(x, y - h); g.closePath(); g.fill();
    g.fillStyle = "#2a1c10"; [[0, 0.18], [-0.22, 0.5], [0.18, 0.66]].forEach(([dx, dy]) => { g.beginPath(); g.ellipse(x + dx * w, y - dy * h, 0.8, 1, 0, 0, 7); g.fill(); });
  };
  cuantas([[-10, -1, 7, 8], [10, -1, 7, 9], [-15, -6, 5.4, 7], [15, -6, 5.4, 7.4], [-5, -8, 5.4, 9], [6, -9, 5.4, 10]], d).sort(porFondo).forEach((m, i) => monte(m[0], m[1], m[2], m[3], i % 2 ? arena2 : arena));
  const hh = d.capital ? 30 : d.nivel >= 3 ? 24 : 16;
  monte(0, -2, 10, hh, arena);
  g.fillStyle = t; g.beginPath(); g.ellipse(0, -2 - hh * 0.42, 1.6, 2.2, 0, 0, 7); g.fill();
  if (d.capital) { g.strokeStyle = t2; g.lineWidth = 0.7; g.beginPath(); g.moveTo(-1, -2 - hh); g.quadraticCurveTo(-3, -hh - 6, -5, -hh - 6); g.moveTo(1, -2 - hh); g.quadraticCurveTo(3, -hh - 6, 5, -hh - 6); g.stroke(); }
}
function ciudadTaller(g: Ctx, d: DatosCiudad, t: string, t2: string): void {
  // Nernib: talleres de ladrillo con chimeneas que humean, ruedas dentadas y una torre del reloj
  const ladrillo = "#a0624a", metal = "#8a8e94";
  const rueda = (x: number, y: number, r: number): void => {
    g.fillStyle = metal; g.beginPath();
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, rr = k % 2 ? r : r * 1.25; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath(); g.fill(); g.fillStyle = "#3a3c40"; g.beginPath(); g.arc(x, y, r * 0.4, 0, 7); g.fill();
  };
  if (d.nivel >= 2 || d.capital) { poli(g, "#6a6e74", [[-18, 0], [18, 0], [18, -4], [-18, -4]]); lado(g, [[4, 0], [18, 0], [18, -4], [4, -4]]); }
  cuantas([[-10, -4, 7.4, 6], [10, -4, 7.4, 6], [-15, -8, 5.6, 5], [15, -8, 5.6, 5], [-4, -9, 6, 5.4], [6, -11, 6, 5]], d).sort(porFondo).forEach((c, i) => {
    caja(g, c[0], c[1], c[2], c[3], ladrillo);
    poli(g, i % 2 ? t2 : t, [[c[0] - c[2] / 2 - 0.6, c[1] - c[3]], [c[0] + c[2] / 2 + 0.6, c[1] - c[3]], [c[0] + c[2] / 2 + 0.6, c[1] - c[3] - 1.6], [c[0] - c[2] / 2 - 0.6, c[1] - c[3] - 1.6]]);
    g.fillStyle = "#4a4c50"; g.fillRect(c[0] + c[2] * 0.2, c[1] - c[3] - 5, 1.4, 4); humo(g, c[0] + c[2] * 0.2 + 0.7, c[1] - c[3] - 6.4);
    ventana(g, c[0] - 1.6, c[1] - 1.4, 1.6, 2, "#ffd48a");
  });
  if (d.capital || d.nivel >= 3) {
    poli(g, ladrillo, [[-3.4, -6], [3.4, -6], [3, -26], [-3, -26]]); lado(g, [[0, -6], [3.4, -6], [3, -26], [0, -26]]);
    poli(g, metal, [[-4, -26], [4, -26], [0, -31]]);
    g.fillStyle = "#f0e6d0"; g.beginPath(); g.arc(0, -21, 2.2, 0, 7); g.fill();
    g.strokeStyle = "#2a2a2e"; g.lineWidth = 0.5; g.beginPath(); g.moveTo(0, -21); g.lineTo(0, -22.6); g.moveTo(0, -21); g.lineTo(1.2, -21); g.stroke();
    rueda(-9, -14, 2.4); if (d.capital) rueda(9, -15, 2.8);
  }
}
function ciudadLegion(g: Ctx, d: DatosCiudad, t: string): void {
  // Balutia: muralla de piedra volcánica, tejas rojas planas y un templo de columnas con frontón
  const basalto = "#4a4440", muro = "#b8a890", teja = "#a04a32";
  if (d.nivel >= 2 || d.capital) {
    poli(g, basalto, [[-18, 0], [18, 0], [18, -6], [-18, -6]]); lado(g, [[4, 0], [18, 0], [18, -6], [4, -6]]);
    for (let i = -18; i < 18; i += 3) poli(g, basalto, [[i, -6], [i + 1.8, -6], [i + 1.8, -7.6], [i, -7.6]]);
    poli(g, "#1c1611", [[-2.4, 0], [2.4, 0], [2.4, -3.6], [0, -5], [-2.4, -3.6]]);
  }
  cuantas([[-10, -6, 7.4, 5], [10, -6, 7.4, 5], [-15, -10, 6, 4], [15, -10, 6, 4], [-4, -11, 6, 4.6], [6, -12, 6, 4.4]], d).sort(porFondo).forEach((c, i) => {
    caja(g, c[0], c[1], c[2], c[3], muro);
    poli(g, i % 2 ? oscuro(teja, 0.2) : teja, [[c[0] - c[2] / 2 - 1, c[1] - c[3]], [c[0] + c[2] / 2 + 1, c[1] - c[3]], [c[0], c[1] - c[3] - c[2] * 0.3]]);
    ventana(g, c[0] - 1.2, c[1] - c[3] * 0.4, 1.2, 1.8, "#3a2418");
  });
  if (d.capital || d.nivel >= 3) {
    poli(g, muro, [[-8, -7], [8, -7], [8, -8.4], [-8, -8.4]]);
    for (let x = -7; x <= 7; x += 2.8) poli(g, "#e0d4bc", [[x - 0.7, -8.4], [x + 0.7, -8.4], [x + 0.7, -17], [x - 0.7, -17]]);
    poli(g, muro, [[-8.6, -17], [8.6, -17], [8.6, -18.4], [-8.6, -18.4]]);
    poli(g, t, [[-8.6, -18.4], [8.6, -18.4], [0, -23]]);
    if (d.capital) { g.strokeStyle = "#e3bb4e"; g.lineWidth = 0.8; g.beginPath(); g.arc(0, -26, 2, 0, 7); g.stroke(); }
  }
}

export function pintarCiudad(g: Ctx, S: number, d: DatosCiudad): void {
  g.save(); g.translate(S / 2, S * 0.8); g.scale(S / 41, S / 41);
  const tejado = d.neutral ? "#7c7068" : d.col, tejado2 = d.neutral ? "#6a5f58" : oscuro(d.col, 0.28), muro = "#d8cdb6", piedra = "#8c8478";
  g.fillStyle = "rgba(0,0,0,.34)"; g.beginPath(); g.ellipse(0, 1, 19, 6, 0, 0, 7); g.fill();
  const otro: Record<string, (g: Ctx, d: DatosCiudad, t: string, t2: string) => void> = {
    torres: ciudadTorres, osario: ciudadOsario, mercader: ciudadMercader, empalizada: ciudadEmpalizada, templo: ciudadTemplo, noche: ciudadNoche,
    pagoda: ciudadPagoda, clan: ciudadClan, puerto: ciudadPuerto, colmena: ciudadColmena, taller: ciudadTaller, legion: ciudadLegion
  };
  if (d.estilo && otro[d.estilo]) { otro[d.estilo](g, d, tejado, tejado2); g.restore(); return; }
  // muralla
  const n = d.nivel;
  if (n >= 2 || d.capital) {
    poli(g, piedra, [[-18, 0], [18, 0], [18, -5], [-18, -5]]); poli(g, "rgba(0,0,0,.3)", [[4, 0], [18, 0], [18, -5], [4, -5]]);
    for (let i = -18; i < 18; i += 4) poli(g, piedra, [[i, -5], [i + 2.4, -5], [i + 2.4, -7], [i, -7]]);
    poli(g, "#2a2018", [[-2.4, 0], [2.4, 0], [2.4, -3.4], [0, -4.8], [-2.4, -3.4]]);
    [-18, 18].forEach(x => { poli(g, piedra, [[x - 2.6, 0], [x + 2.6, 0], [x + 2.6, -9], [x - 2.6, -9]]); poli(g, tejado2, [[x - 3.4, -9], [x + 3.4, -9], [x, -14]]); });
  }
  // casas: más cuanto mayor es la ciudad
  const sitios = [[-9, -6, 7, 6], [8, -6, 7.4, 6.4], [-1, -8, 7, 7], [-13, -10, 6, 5], [13, -11, 6, 5.4], [5, -13, 6.4, 6]];
  sitios.slice(0, Math.min(sitios.length, 2 + n)).sort((a, b) => a[1] - b[1]).forEach((s, i) => casa(g, s[0], s[1] + 1, s[2], s[3], i % 2 ? tejado2 : tejado, muro));
  if (d.capital) {
    // la torre del homenaje
    poli(g, "#b8ae9c", [[-4.4, -8], [4.4, -8], [4, -25], [-4, -25]]); poli(g, "rgba(0,0,0,.3)", [[0, -8], [4.4, -8], [4, -25], [0, -25]]);
    for (let i = -4.4; i < 4; i += 2.9) poli(g, "#b8ae9c", [[i, -25], [i + 1.8, -25], [i + 1.8, -27], [i, -27]]);
    poli(g, tejado, [[-5, -27], [5, -27], [0, -35]]); poli(g, "rgba(0,0,0,.25)", [[0, -35], [5, -27], [0, -27]]);
    g.fillStyle = "#f6d67a"; g.fillRect(-0.9, -20, 1.8, 3.4); g.fillRect(-0.9, -14, 1.8, 3);
  } else if (n >= 3) {
    poli(g, "#b8ae9c", [[-2.6, -12], [2.6, -12], [2.2, -23], [-2.2, -23]]); poli(g, tejado, [[-3.4, -23], [3.4, -23], [0, -29]]);
  }
  g.restore();
}
export function pintarFortaleza(g: Ctx, S: number): void {
  g.save(); g.translate(S / 2, S * 0.8); g.scale(S / 44, S / 44);
  g.fillStyle = "rgba(0,0,0,.34)"; g.beginPath(); g.ellipse(0, 1, 17, 5.4, 0, 0, 7); g.fill();
  const p = "#7d766c", po = "#5a544c";
  poli(g, p, [[-13, 0], [13, 0], [12, -13], [-12, -13]]); poli(g, "rgba(0,0,0,.3)", [[2, 0], [13, 0], [12, -13], [2, -13]]);
  for (let i = -12; i < 12; i += 4.2) poli(g, p, [[i, -13], [i + 2.6, -13], [i + 2.6, -15.6], [i, -15.6]]);
  [-13, 13].forEach(x => { poli(g, po, [[x - 4, 0], [x + 4, 0], [x + 3.4, -20], [x - 3.4, -20]]); for (let i = -3.4; i < 3; i += 2.6) poli(g, po, [[x + i, -20], [x + i + 1.6, -20], [x + i + 1.6, -22.4], [x + i, -22.4]]); g.fillStyle = "#17120e"; g.fillRect(x - 0.6, -14, 1.2, 4); });
  poli(g, "#1c1611", [[-3, 0], [3, 0], [3, -6], [0, -8], [-3, -6]]);
  g.strokeStyle = "#3a322a"; g.lineWidth = 0.6; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-2 + i * 2, 0); g.lineTo(-2 + i * 2, -7); g.stroke(); }
  g.restore();
}
export function pintarRuinas(g: Ctx, S: number, saqueada: boolean): void {
  g.save(); g.translate(S / 2, S * 0.8); g.scale(S / 40, S / 40);
  g.fillStyle = "rgba(0,0,0,.3)"; g.beginPath(); g.ellipse(0, 1, 15, 4.6, 0, 0, 7); g.fill();
  const p = "#9a9284", po = "#6d665c";
  poli(g, p, [[-12, 0], [-8, 0], [-8, -17], [-10, -19], [-12, -16]]); poli(g, po, [[-10, 0], [-8, 0], [-8, -17], [-10, -19]]);
  poli(g, p, [[6, 0], [10, 0], [10, -11], [8, -9], [6, -12]]); poli(g, po, [[8, 0], [10, 0], [10, -11], [8, -9]]);
  poli(g, p, [[-12, -16], [-3, -20], [-2, -17.4], [-8, -15]]);
  poli(g, po, [[-3, 0], [3, 0], [2, -4], [-2, -3.4]]); poli(g, p, [[11, 0], [15, 0], [14, -3], [12, -2.6]]);
  g.strokeStyle = "rgba(70,100,60,.7)"; g.lineWidth = 1; g.beginPath(); g.moveTo(-9, -10); g.quadraticCurveTo(-6, -6, -8.4, -2); g.stroke();
  if (!saqueada) { poli(g, "#6a4a2c", [[-2.6, 0], [3, 0], [3, -3.6], [-2.6, -3.6]]); poli(g, "#e3bb4e", [[-2.6, -3.6], [3, -3.6], [2.4, -5.6], [-2, -5.6]]); g.fillStyle = "#fff4c8"; g.fillRect(-0.4, -3.4, 0.8, 1.6); }
  g.restore();
}
export function pintarNucleo(g: Ctx, S: number, capa: number): void {
  g.save(); g.translate(S / 2, S / 2); g.scale(S / 44, S / 44);
  if (capa === 0) {
    g.strokeStyle = "#f0d278"; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, 17, 0, 7); g.stroke();
    g.lineWidth = 0.8; g.setLineDash([2, 3]); g.beginPath(); g.arc(0, 0, 20, 0, 7); g.stroke(); g.setLineDash([]);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; poli(g, "#f0d278", [[Math.cos(a) * 17, Math.sin(a) * 17], [Math.cos(a + 0.1) * 13.4, Math.sin(a + 0.1) * 13.4], [Math.cos(a - 0.1) * 13.4, Math.sin(a - 0.1) * 13.4]]); }
  } else {
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 12); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.35, "#ffe9a6"); gr.addColorStop(1, "rgba(240,210,120,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fill();
    poli(g, "#fff6d6", [[0, -8], [2.6, 0], [0, 8], [-2.6, 0]]); poli(g, "#fff6d6", [[-8, 0], [0, -2.6], [8, 0], [0, 2.6]]);
  }
  g.restore();
}
export function pintarCostura(g: Ctx, S: number): void {
  g.save(); g.translate(S / 2, S / 2); g.scale(S / 44, S / 44);
  for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(143,227,230,${0.9 - i * 0.25})`; g.lineWidth = 2 - i * 0.5; g.beginPath(); g.ellipse(0, 0, 8 + i * 4, 13 + i * 3, 0, 0.5 + i, 5.4 + i); g.stroke(); }
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, 10); gr.addColorStop(0, "rgba(255,255,255,.9)"); gr.addColorStop(1, "rgba(143,227,230,0)");
  g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, 6, 11, 0, 0, 7); g.fill();
  g.restore();
}
export function pintarMuro(g: Ctx, S: number): void {
  g.save(); g.translate(S / 2, S * 0.8); g.scale(S / 40, S / 40);
  const gr = g.createLinearGradient(0, -26, 0, 0); gr.addColorStop(0, "rgba(185,140,255,.15)"); gr.addColorStop(1, "rgba(185,140,255,.75)");
  poli(g, gr, [[-13, 0], [13, 0], [11, -26], [-11, -26]]);
  g.strokeStyle = "#e9d6ff"; g.lineWidth = 1.2; g.strokeRect(-11.4, -25, 22.8, 24.4);
  g.beginPath(); g.moveTo(-5, -20); g.lineTo(0, -6); g.lineTo(5, -20); g.moveTo(-6, -12); g.lineTo(6, -12); g.stroke();
  g.restore();
}
/* Conquista: piezas de piedra del tablero de asalto. tipo: muralla, puerta o torre; dano: 0 (entera) a 2 (a punto de caer);
   col: el color del dueño (la bandera de la torre) */
export function pintarPiedra(g: Ctx, S: number, tipo: string, dano: number, col: string): void {
  g.save(); g.translate(S / 2, S * 0.86); g.scale(S / (tipo === "torre" ? 54 : 42), S / (tipo === "torre" ? 54 : 42));
  const piedra = "#8c867a", sombra = "#5f5a51", luz = "#b3ad9f", junta = "rgba(30,26,22,.55)";
  const grietas = (pts: number[][]): void => { g.strokeStyle = "rgba(20,16,12,.85)"; g.lineWidth = 1.1; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.stroke(); };
  g.fillStyle = "rgba(0,0,0,.28)"; g.beginPath(); g.ellipse(0, 1, 19, 4, 0, 0, 7); g.fill();
  if (tipo === "torre") {
    // torre redonda, más alta, almenada, con la bandera del dueño
    poli(g, sombra, [[-12, 0], [12, 0], [12, -34], [-12, -34]]);
    poli(g, piedra, [[-12, 0], [6, 0], [6, -34], [-12, -34]]);
    for (let i = -12; i < 12; i += 6) poli(g, i % 12 === 0 ? luz : piedra, [[i, -34], [i + 4, -34], [i + 4, -39], [i, -39]]);
    g.strokeStyle = junta; g.lineWidth = 0.8;
    for (let y = -6; y > -34; y -= 6) { g.beginPath(); g.moveTo(-12, y); g.lineTo(12, y); g.stroke(); }
    g.fillStyle = "#1c1814"; g.fillRect(-2, -26, 4, 7);
    g.strokeStyle = "#3a2a1a"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(8, -39); g.lineTo(8, -50); g.stroke();
    poli(g, col, [[8, -50], [18, -47], [8, -44]]);
    if (dano >= 1) grietas([[-8, -30], [-4, -22], [-7, -15], [-2, -8]]);
    if (dano >= 2) { grietas([[5, -33], [2, -24], [6, -16]]); poli(g, "rgba(20,16,12,.7)", [[6, -34], [12, -34], [12, -28]]); }
  } else if (tipo === "puerta") {
    // dos pilares de piedra y la puerta de madera con herrajes
    poli(g, sombra, [[-19, 0], [-11, 0], [-11, -28], [-19, -28]]); poli(g, piedra, [[-19, 0], [-13, 0], [-13, -28], [-19, -28]]);
    poli(g, sombra, [[11, 0], [19, 0], [19, -28], [11, -28]]); poli(g, piedra, [[11, 0], [17, 0], [17, -28], [11, -28]]);
    poli(g, "#6b4a2a", [[-11, 0], [11, 0], [11, -20], [0, -25], [-11, -20]]);
    g.strokeStyle = "#3e2a16"; g.lineWidth = 0.9; for (let x = -7; x <= 7; x += 4.6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, -22); g.stroke(); }
    g.strokeStyle = "#2a2a2e"; g.lineWidth = 1.8; [-15, -7].forEach(y => { g.beginPath(); g.moveTo(-11, y); g.lineTo(11, y); g.stroke(); });
    if (dano >= 1) grietas([[-6, -18], [-2, -10], [-5, -3]]);
    if (dano >= 2) { poli(g, "rgba(20,16,12,.75)", [[2, -20], [9, -16], [6, -6], [1, -10]]); grietas([[7, -19], [4, -12]]); }
  } else {
    // tramo de muralla almenado
    poli(g, sombra, [[-20, 0], [20, 0], [20, -22], [-20, -22]]);
    poli(g, piedra, [[-20, 0], [20, 0], [20, -17], [-20, -17]]);
    for (let i = -20; i < 20; i += 8) poli(g, luz, [[i, -22], [i + 5, -22], [i + 5, -27], [i, -27]]);
    g.strokeStyle = junta; g.lineWidth = 0.8;
    for (let y = -5; y > -20; y -= 5) { g.beginPath(); g.moveTo(-20, y); g.lineTo(20, y); g.stroke(); }
    for (let y = -5, k = 0; y > -20; y -= 5, k++) for (let x = -20 + (k % 2) * 5; x < 20; x += 10) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 5); g.stroke(); }
    if (dano >= 1) grietas([[-10, -20], [-6, -12], [-9, -4]]);
    if (dano >= 2) { poli(g, "rgba(20,16,12,.75)", [[4, -27], [14, -27], [12, -16], [6, -18]]); grietas([[12, -16], [9, -8], [13, -2]]); }
  }
  g.restore();
}
/* Trampa de cepo escondida entre la hojarasca (solo la ve su bando) */
export function pintarTrampa(g: Ctx, S: number): void {
  g.save(); g.translate(S / 2, S * 0.62); g.scale(S / 40, S / 40);
  g.fillStyle = "rgba(0,0,0,.25)"; g.beginPath(); g.ellipse(0, 1, 11, 3, 0, 0, 7); g.fill();
  g.strokeStyle = "#6a6a70"; g.lineWidth = 1.6;
  g.beginPath(); g.ellipse(0, 0, 9, 3.2, 0, 0, 7); g.stroke();
  g.strokeStyle = "#9a9aa2"; g.lineWidth = 1.2; g.beginPath();
  for (let i = -3; i <= 3; i++) { const x = i * 2.6; g.moveTo(x - 0.9, -2.6); g.lineTo(x, -5.4); g.lineTo(x + 0.9, -2.6); }
  g.stroke();
  g.fillStyle = "#4a3a24"; g.fillRect(-1.2, -1, 2.4, 2);
  g.restore();
}
/* Boca de túnel (Mravec): un agujero con la tierra amontonada alrededor */
export function pintarTunel(g: Ctx, S: number, col: string): void {
  g.save(); g.translate(S / 2, S * 0.62); g.scale(S / 40, S / 40);
  poli(g, "#6b5236", [[-14, 2], [-9, -4], [0, -6], [9, -4], [14, 2], [8, 5], [-8, 5]]);
  g.fillStyle = "#120c08"; g.beginPath(); g.ellipse(0, 0, 8.6, 3.8, 0, 0, 7); g.fill();
  g.fillStyle = "#3a2a1a"; g.beginPath(); g.ellipse(0, -1.4, 8.6, 1.6, 0, Math.PI, 0); g.fill();
  g.strokeStyle = col; g.lineWidth = 1.6; g.beginPath(); g.ellipse(0, 0, 10.4, 4.8, 0, 0.2, Math.PI - 0.2); g.stroke();
  g.restore();
}
/* Campamento nómada (Okran): una tienda de pieles con el color del bando, una hoguera y un estandarte */
export function pintarCampamento(g: Ctx, S: number, col: string): void {
  g.save(); g.translate(S / 2, S * 0.82); g.scale(S / 40, S / 40);
  g.fillStyle = "rgba(0,0,0,.28)"; g.beginPath(); g.ellipse(0, 1, 15, 3.4, 0, 0, 7); g.fill();
  // la tienda
  poli(g, "#6b4a2e", [[-13, 0], [-2, -22], [9, 0]]);
  poli(g, "#8a6240", [[-2, -22], [9, 0], [13, 0], [2, -20]]);
  poli(g, "#2a1a0e", [[-4.4, 0], [-2, -9], [0.4, 0]]);
  g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.moveTo(-9.6, -6); g.lineTo(5.4, -6); g.stroke();
  g.strokeStyle = "#3a2614"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-2, -22); g.lineTo(-4, -26); g.moveTo(-2, -22); g.lineTo(0, -26.4); g.stroke();
  // hoguera
  poli(g, "#3a2614", [[11, 1], [19, -1], [19, 1], [11, 3]]);
  poli(g, "#ffb04a", [[13, -0.4], [15, -7], [17, -0.4]]);
  poli(g, "#ffe07a", [[14.2, -0.6], [15, -4], [15.8, -0.6]]);
  // estandarte
  g.strokeStyle = "#2a2018"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-15, 0); g.lineTo(-15, -24); g.stroke();
  poli(g, col, [[-15, -24], [-7, -22], [-15, -18]]);
  g.restore();
}
/* Marca de terreno consagrado: un sol pequeño en el suelo */
export function pintarGlifo(g: Ctx, S: number): void {
  g.save(); g.translate(S / 2, S / 2); g.scale(S / 40, S / 40);
  g.strokeStyle = "rgba(255,226,140,.7)"; g.lineWidth = 1.1; g.lineCap = "round";
  g.beginPath(); g.arc(0, 0, 4, 0, 7); g.stroke();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(Math.cos(a) * 6, Math.sin(a) * 6); g.lineTo(Math.cos(a) * (i % 2 ? 8 : 10), Math.sin(a) * (i % 2 ? 8 : 10)); g.stroke(); }
  g.restore();
}
export function pintarBandera(g: Ctx, S: number, col: string, forma: string): void {
  g.save(); g.scale(S / 40, S / 40);
  g.strokeStyle = "#2a2018"; g.lineWidth = 1.6; g.lineCap = "round"; g.beginPath(); g.moveTo(6, 38); g.lineTo(6, 4); g.stroke();
  g.fillStyle = "#e3bb4e"; g.beginPath(); g.arc(6, 3.4, 1.6, 0, 7); g.fill();
  poli(g, col, [[6, 5], [30, 7], [25, 13], [30, 19], [6, 21]]); poli(g, "rgba(0,0,0,.22)", [[6, 14], [26, 14.6], [30, 19], [6, 21]]);
  g.fillStyle = "rgba(255,255,255,.92)"; g.font = "bold 11px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(forma, 15, 13.4);
  g.restore();
}
export function pintarGema(g: Ctx, S: number): void {
  g.save(); g.translate(S / 2, S / 2); g.scale(S / 20, S / 20);
  poli(g, "#f6d46c", [[0, -8], [6, -1], [0, 8], [-6, -1]]); poli(g, "#fff4c8", [[0, -8], [-6, -1], [0, -1]]); poli(g, "#b8922e", [[0, 8], [6, -1], [0, -1]]);
  g.restore();
}
export function pintarTumba(g: Ctx, S: number): void {
  g.save(); g.translate(S / 2, S * 0.8); g.scale(S / 20, S / 20);
  sombra(g, 5, 1.6);
  poli(g, "#8c8478", [[-3, 0], [3, 0], [3, -6], [0, -8.4], [-3, -6]]); poli(g, "rgba(0,0,0,.3)", [[0, 0], [3, 0], [3, -6], [0, -8.4]]);
  g.strokeStyle = "#3a342c"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(0, -6.4); g.lineTo(0, -2.4); g.moveTo(-1.6, -5); g.lineTo(1.6, -5); g.stroke();
  g.restore();
}

/* =============================================================================
   NIEBLA, BRILLOS Y MARCAS
============================================================================= */
/* Niebla de guerra en un lienzo pequeño (R píxeles por casilla). Se pinta a 1 píxel por casilla, se estira
   desenfocada (los bordes se difuminan a lo largo de una casilla) y se le pone textura de nubes con ruido. */
export function pintarNiebla(c: HTMLCanvasElement, est: any, vis: number[], R: number): void {
  const g = c.getContext("2d") as Ctx, w = est.ancho, h = est.alto, W = c.width, H = c.height;
  const [m, gm] = lienzo(w + 2, h + 2);
  const im = gm.createImageData(w + 2, h + 2), dm = im.data;
  const alfa = (x: number, y: number): number => {
    x = Math.max(0, Math.min(w - 1, x)); y = Math.max(0, Math.min(h - 1, y));
    const v = vis[y * w + x], tt = est.casillas[y][x].t;
    // El mar abierto no lleva niebla; el agua navegable, poca; la tierra nunca vista, casi negra
    if (v === 2 || tt === "vacio") return 0;
    if (tt === "agua") return v === 1 ? 0.3 : 0.55;
    return v === 1 ? 0.5 : 0.9;
  };
  for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) { const i = ((y + 1) * (w + 2) + x + 1) * 4; dm[i] = dm[i + 1] = dm[i + 2] = 255; dm[i + 3] = Math.round(alfa(x, y) * 255); }
  gm.putImageData(im, 0, 0);
  g.clearRect(0, 0, W, H);
  g.save(); g.imageSmoothingEnabled = true; g.filter = `blur(${R * 0.5}px)`;
  g.drawImage(m, -R, -R, (w + 2) * R, (h + 2) * R);
  g.restore();
  const id = g.getImageData(0, 0, W, H), d = id.data, k = (est.semilla % 9973) + 401;
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const i = (py * W + px) * 4;
    if (!d[i + 3]) continue;
    const fx = px / R, fy = py / R, n = ruido(fx * 0.8, fy * 0.8, k) * 0.6 + ruido(fx * 2.1, fy * 2.1, k + 7) * 0.4;
    d[i] = 7 + n * 26; d[i + 1] = 6 + n * 22; d[i + 2] = 14 + n * 36;
    d[i + 3] = Math.min(255, d[i + 3] * (0.84 + n * 0.28));
  }
  g.putImageData(id, 0, 0);
}
export function pintarBrillo(g: Ctx, S: number): void {
  const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,.45)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
}
export function pintarAnillo(g: Ctx, S: number): void {
  g.strokeStyle = "#fff"; g.lineWidth = S * 0.05; g.beginPath(); g.arc(S / 2, S / 2, S * 0.44, 0, 7); g.stroke();
  g.lineWidth = S * 0.015; g.globalAlpha = 0.5; g.beginPath(); g.arc(S / 2, S / 2, S * 0.36, 0, 7); g.stroke();
}
/* Aro que gira bajo la unidad elegida */
export function pintarAroSel(g: Ctx, S: number): void {
  g.translate(S / 2, S / 2);
  g.strokeStyle = "#fff"; g.lineWidth = S * 0.06; g.lineCap = "round";
  for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(0, 0, S * 0.42, i * Math.PI / 2 + 0.25, i * Math.PI / 2 + 1.2); g.stroke(); }
}
/* Tajo de un arma de filo */
export function pintarTajo(g: Ctx, S: number): void {
  const gr = g.createLinearGradient(0, 0, S, S); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.beginPath(); g.moveTo(S * 0.08, S * 0.7); g.quadraticCurveTo(S * 0.5, S * 0.02, S * 0.92, S * 0.3); g.quadraticCurveTo(S * 0.5, S * 0.22, S * 0.08, S * 0.7); g.fill();
}
/* Dos espadas cruzadas: objetivo que se puede atacar */
export function pintarEspadas(g: Ctx, S: number): void {
  g.translate(S / 2, S / 2); g.scale(S / 24, S / 24);
  g.lineCap = "round";
  [[-1, 1], [1, 1]].forEach(([sx]) => {
    g.save(); g.scale(sx, 1); g.rotate(-0.78);
    g.strokeStyle = "#1a0c0a"; g.lineWidth = 3.4; g.beginPath(); g.moveTo(0, 8); g.lineTo(0, -9); g.stroke();
    g.strokeStyle = "#ffe9e4"; g.lineWidth = 1.8; g.beginPath(); g.moveTo(0, 4); g.lineTo(0, -9); g.stroke();
    g.strokeStyle = "#e3bb4e"; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-3, 4); g.lineTo(3, 4); g.moveTo(0, 4); g.lineTo(0, 8); g.stroke();
    g.restore();
  });
}
export function pintarHumo(g: Ctx, S: number): void {
  const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  gr.addColorStop(0, "rgba(255,255,255,.8)"); gr.addColorStop(0.6, "rgba(255,255,255,.35)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.beginPath(); g.arc(S / 2, S / 2, S / 2, 0, 7); g.fill();
}

/* =============================================================================
   FICHAS DE LEJOS: con la vista alejada cada tropa es una ficha redonda con el color de su bando y el icono
   de lo que hace. Más fácil de leer que una figura diminuta.
============================================================================= */
const ICONO_CLASE: Record<string, string> = {
  guerrero: "espada", mercenario: "espada", esqueleto: "espada", condenado: "espada", automata: "espada", berserker: "hacha", caballero: "lanza",
  cazador: "arco", ballestero: "arco", arcanista: "baston", archimago: "baston", eco: "baston", paladin: "escudo", picaro: "daga", capo: "daga",
  maestro: "daga", sanador: "cruz", barrilero: "bomba", quimera: "garra", salvaje: "garra"
};
export const iconoDe = (d: any): string => (d.heroe ? "estrella" : d.lider ? "corona" : d.barco ? "barco" : ICONO_CLASE[d.clase] || "espada");
export function pintarIcono(g: Ctx, S: number, icono: string, col: string): void {
  const u = S / 40, cx = S / 2, cy = S / 2;
  g.save(); g.translate(cx, cy); g.scale(u, u);
  g.fillStyle = col; g.strokeStyle = col; g.lineCap = "round"; g.lineJoin = "round";
  const linea = (w: number, pts: number[]): void => { g.lineWidth = w; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); };
  const poli2 = (pts: number[]): void => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); };
  if (icono === "espada") { poli2([-1.6, -11, 1.6, -11, 1.6, 4, -1.6, 4]); poli2([-1.6, -11, 0, -14, 1.6, -11]); linea(2.4, [-6, 4.5, 6, 4.5]); linea(2.6, [0, 5, 0, 10]); }
  else if (icono === "hacha") { linea(2.4, [-5, 11, 5, -9]); poli2([1, -10, 9, -12, 11, -3, 4, -2]); }
  else if (icono === "lanza") { linea(2.2, [-8, 11, 6, -9]); poli2([6, -9, 4, -4, 10, -8, 9, -13]); }
  else if (icono === "arco") { g.lineWidth = 2.4; g.beginPath(); g.arc(-4, 0, 11, -1.15, 1.15); g.stroke(); linea(1.2, [0.6, -10, 0.6, 10]); linea(2, [-6, 0, 10, 0]); poli2([10, 0, 6, -3, 6, 3]); }
  else if (icono === "baston") { linea(2.4, [-5, 12, 3, -4]); g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 2.4 : 6, a = -Math.PI / 2 + (i * Math.PI) / 5; g.lineTo(5 + Math.cos(a) * r, -7 + Math.sin(a) * r); } g.closePath(); g.fill(); }
  else if (icono === "escudo") { g.beginPath(); g.moveTo(-9, -10); g.lineTo(9, -10); g.lineTo(9, -1); g.quadraticCurveTo(8, 8, 0, 12); g.quadraticCurveTo(-8, 8, -9, -1); g.closePath(); g.fill(); }
  else if (icono === "daga") { poli2([-1.4, -10, 1.4, -10, 1.6, 3, -1.6, 3]); poli2([-1.4, -10, 0, -13, 1.4, -10]); linea(2.2, [-4.5, 3.5, 4.5, 3.5]); linea(2.4, [0, 4, 0, 8]); g.save(); g.rotate(0.9); g.restore(); }
  else if (icono === "cruz") { poli2([-2.6, -10, 2.6, -10, 2.6, -2.6, 10, -2.6, 10, 2.6, 2.6, 2.6, 2.6, 10, -2.6, 10, -2.6, 2.6, -10, 2.6, -10, -2.6, -2.6, -2.6]); }
  else if (icono === "bomba") { g.beginPath(); g.arc(-1, 2, 8, 0, 7); g.fill(); linea(2, [4, -5, 8, -10]); g.beginPath(); g.arc(9, -11, 2.2, 0, 7); g.fill(); }
  else if (icono === "garra") { for (let i = -1; i <= 1; i++) { g.lineWidth = 2.4; g.beginPath(); g.moveTo(i * 6 - 3, -10); g.quadraticCurveTo(i * 6 + 4, -2, i * 6 - 1, 10); g.stroke(); } }
  else if (icono === "corona") { poli2([-10, 7, -10, -6, -5, 0, 0, -10, 5, 0, 10, -6, 10, 7]); }
  else if (icono === "estrella") { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 5 : 12, a = -Math.PI / 2 + (i * Math.PI) / 5; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); }
  else if (icono === "barco") { g.beginPath(); g.moveTo(-11, 3); g.lineTo(11, 3); g.lineTo(7, 9); g.lineTo(-7, 9); g.closePath(); g.fill(); linea(1.6, [0, 3, 0, -12]); poli2([1, -11, 9, 0, 1, 0]); poli2([-1, -9, -8, 0, -1, 0]); }
  g.restore();
}
export function pintarFicha(g: Ctx, S: number, col: string, fondo: string, icono: string, especial: boolean): void {
  const r = S * 0.44, c = S / 2;
  g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(c, c + S * 0.05, r, r, 0, 0, 7); g.fill();
  const gr = g.createRadialGradient(c - r * 0.3, c - r * 0.4, r * 0.1, c, c, r);
  gr.addColorStop(0, claro(fondo, 0.18)); gr.addColorStop(1, oscuro(fondo, 0.25));
  g.fillStyle = gr; g.beginPath(); g.arc(c, c, r, 0, 7); g.fill();
  g.lineWidth = S * 0.075; g.strokeStyle = col; g.beginPath(); g.arc(c, c, r - S * 0.035, 0, 7); g.stroke();
  if (especial) { g.lineWidth = S * 0.025; g.strokeStyle = "#f0cf6a"; g.beginPath(); g.arc(c, c, r - S * 0.1, 0, 7); g.stroke(); }
  g.save(); g.translate(c, c); g.scale(0.62, 0.62); g.translate(-c, -c);
  pintarIcono(g, S, icono, "#f6eeda");
  g.restore();
}
/* Chispa (un trazo corto que brilla) y gota */
export function pintarChispa(g: Ctx, S: number): void {
  const gr = g.createLinearGradient(0, 0, S, 0);
  gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.7, "rgba(255,255,255,.9)"); gr.addColorStop(1, "rgba(255,255,255,1)");
  g.fillStyle = gr; g.beginPath(); g.ellipse(S / 2, S / 2, S / 2, S * 0.12, 0, 0, 7); g.fill();
}
export function pintarGota(g: Ctx, S: number): void {
  g.fillStyle = "#fff"; g.beginPath(); g.moveTo(S / 2, S * 0.1); g.quadraticCurveTo(S * 0.85, S * 0.6, S / 2, S * 0.9); g.quadraticCurveTo(S * 0.15, S * 0.6, S / 2, S * 0.1); g.fill();
}
