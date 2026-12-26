/* =============================================================================
   MAQUETA 3D DE UN PLANO (se carga solo al pulsar «3D» en plano.html)
   Levanta en three.js lo que ya generó js/plano-generador.js: el terreno con sus
   acantilados y el risco del recinto real, los campos, el suelo de la ciudad, cada
   edificio con sus pisos y su tejado, los monumentos, el palacio y sus jardines, las
   murallas, los muelles, los barcos y los árboles.
   Para ubicarse: nombres de barrio y salidas flotando, rosa de los vientos que gira
   con la cámara, minimapa pulsable y selector de hora (amanecer, mediodía, atardecer
   y noche).
   Una unidad del plano = un metro. Todo va en pocas mallas con colores por vértice
   para que la gráfica integrada aguante: sin MSAA, tope de píxeles, y solo se dibuja
   cuando algo cambia.
   montar(contenedor, modelo, { lugares, alPulsarLugar, glifoRosa }) → API
============================================================================= */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js";
import { crearTexturas, ESCALA } from "./plano-texturas.js?v=19";
import { construirRecinto } from "./plano-3d-recinto.js?v=33";
import { construirBosque } from "./plano-3d-bosque.js?v=4";
import { construirOcupacion } from "./plano-3d-ocupacion.js?v=5";
import { construirFosa } from "./plano-3d-fosa.js?v=4";
import { construirAnillos } from "./plano-3d-anillos.js?v=6";
import { construirFauna } from "./plano-3d-fauna.js?v=2";

const PISO = 3.3;           // metros por piso
const ALTO_TIERRA = 9;      // la tierra está sobre el mar: el borde son los acantilados
const NIVEL_MAR = -ALTO_TIERRA + 1.5;

const color = hex => new THREE.Color(hex);
function variar(c, k) { const o = c.clone(); o.offsetHSL(0, 0, k); return o; }

/* Acumulador de triángulos con color por vértice. Cada material (textura) es un grupo de la
   misma malla: usar("teja") cambia el grupo. Las UV salen de la posición en el mundo: en
   suelos y azoteas, x-z (girado con this.ang); en paredes y tejados, a lo largo del lado y
   hacia arriba, así las hiladas y los pisos quedan horizontales en toda la ciudad. */
class Malla {
  constructor() { this.g = new Map(); this.ang = 0; this.usar("liso"); }
  usar(k) { if (!this.g.has(k)) this.g.set(k, { p: [], c: [], uv: [] }); this.b = this.g.get(k); this.k = k; return this; }
  tri(a, b, cc, col, uvs) {
    const B = this.b; B.p.push(...a, ...b, ...cc);
    if (Array.isArray(col)) for (const k of col) B.c.push(k.r, k.g, k.b); else for (let i = 0; i < 3; i++) B.c.push(col.r, col.g, col.b);
    if (uvs) { for (const q of uvs) B.uv.push(q[0], q[1]); return; }
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = cc[0] - a[0], vy = cc[1] - a[1], vz = cc[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    let tx, tz, bx, by, bz;
    if (Math.abs(ny) > 0.92) { tx = Math.cos(this.ang); tz = Math.sin(this.ang); bx = -tz; by = 0; bz = tx; }
    else { const h = Math.hypot(nx, nz) || 1; tx = -nz / h; tz = nx / h; bx = ny * tz; by = nz * tx - nx * tz; bz = -ny * tx; if (by < 0) { bx = -bx; by = -by; bz = -bz; } }
    const e = 1 / (ESCALA[this.k] || 4);
    for (const q of [a, b, cc]) B.uv.push((q[0] * tx + q[2] * tz) * e, (q[0] * bx + q[1] * by + q[2] * bz) * e);
  }
  quad(a, b, cc, d, col) { this.tri(a, b, cc, col); this.tri(a, cc, d, col); }
  /* Fachada con vanos enteros: cada pared empieza su textura en la esquina y en el suelo, con un número
     entero de vanos a lo ancho y de pisos a lo alto, así ninguna ventana queda cortada por una esquina,
     el suelo o el alero. Las paredes demasiado cortas para un vano quedan lisas. La base se oscurece un
     poco (sombra de contacto). */
  fachada(pts, y0, y1, col, o = {}) {
    const vano = o.vano || 3.3, piso = o.piso || 3.3, filas = o.filas || 4, u0 = o.u0 || 0, ao = o.ao == null ? 0.09 : o.ao;
    const nf = Math.max(1, Math.round((y1 - y0) / piso)), v1 = nf / filas;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nb = Math.round(L / vano);
      const ua = nb >= 1 ? u0 + (i % 4) * 0.25 : 0, ub = nb >= 1 ? ua + nb / 4 : 0.012;
      const c = variar(col, (i % 2) ? -0.035 : 0.02), cb = variar(c, -ao);
      const A0 = [a[0], y0, a[1]], B0 = [b[0], y0, b[1]], B1 = [b[0], y1, b[1]], A1 = [a[0], y1, a[1]];
      this.tri(A0, B0, B1, [cb, cb, c], [[ua, 0], [ub, 0], [ub, v1]]);
      this.tri(A0, B1, A1, [cb, c, c], [[ua, 0], [ub, v1], [ua, v1]]);
    }
  }
  /* Torre: cilindro (o prisma de pocos lados) con la textura dando la vuelta entera y pisos enteros */
  torre(cx, cz, r, y0, y1, col, lados = 12, o = {}) {
    const piso = o.piso || 3.6, filas = o.filas || 8, g0 = o.giro || 0, nb = Math.max(1, Math.round(2 * Math.PI * r / (o.vano || 4.5)));
    const nf = Math.max(1, Math.round((y1 - y0) / piso)), v1 = nf / filas, ao = 0.09;
    for (let i = 0; i < lados; i++) {
      const a0 = g0 + i / lados * Math.PI * 2, a1 = g0 + (i + 1) / lados * Math.PI * 2, ua = (o.u0 || 0) + i / lados * nb / 4, ub = (o.u0 || 0) + (i + 1) / lados * nb / 4;
      const A = [cx + Math.cos(a0) * r, cz + Math.sin(a0) * r], B = [cx + Math.cos(a1) * r, cz + Math.sin(a1) * r];
      const c = variar(col, (i % 2) ? -0.03 : 0.015), cb = variar(c, -ao);
      this.tri([A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [cb, cb, c], [[ua, 0], [ub, 0], [ub, v1]]);
      this.tri([A[0], y0, A[1]], [B[0], y1, B[1]], [A[0], y1, A[1]], [cb, c, c], [[ua, 0], [ub, v1], [ua, v1]]);
    }
  }
  poligono(pts, y, col) { for (let i = 1; i < pts.length - 1; i++) this.tri([pts[0][0], y, pts[0][1]], [pts[i + 1][0], y, pts[i + 1][1]], [pts[i][0], y, pts[i][1]], col); }
  muros(pts, y0, y1, col) {
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      this.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], variar(col, ((i % 2) ? -0.035 : 0.02)));
    }
  }
  caja(cx, cz, ancho, largo, y0, y1, ang, col) {
    const c = Math.cos(ang), s = Math.sin(ang), P = (u, v) => [cx + u * c - v * s, cz + u * s + v * c];
    const pts = [P(-ancho / 2, -largo / 2), P(ancho / 2, -largo / 2), P(ancho / 2, largo / 2), P(-ancho / 2, largo / 2)];
    this.muros(pts, y0, y1, col); this.poligono(pts, y1, variar(col, 0.05));
  }
  cilindro(cx, cz, r, y0, y1, col, lados = 10, tapa = true) {
    const pts = []; for (let i = 0; i < lados; i++) { const a = i / lados * Math.PI * 2; pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); }
    this.muros(pts, y0, y1, col); if (tapa) this.poligono(pts, y1, variar(col, 0.05));
  }
  cono(cx, cz, r, y0, y1, col, lados = 10, giro = 0) {
    for (let i = 0; i < lados; i++) { const a = giro + i / lados * Math.PI * 2, b = giro + (i + 1) / lados * Math.PI * 2; this.tri([cx + Math.cos(a) * r, y0, cz + Math.sin(a) * r], [cx + Math.cos(b) * r, y0, cz + Math.sin(b) * r], [cx, y1, cz], variar(col, i % 2 ? -0.04 : 0.02)); }
  }
  geometria() {
    const g = new THREE.BufferGeometry(), P = [], C = [], UV = [];
    this.claves = [];
    for (const [k, B] of this.g) {
      if (!B.p.length) continue;
      g.addGroup(P.length / 3, B.p.length / 3, this.claves.length); this.claves.push(k);
      for (const v of B.p) P.push(v); for (const v of B.c) C.push(v); for (const v of B.uv) UV.push(v);
    }
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2));
    g.computeVertexNormals();
    return g;
  }
}

function antihorario(pts) { let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; } return s > 0 ? pts : pts.slice().reverse(); }
const centroideDe = p => p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length], [0, 0]);

/* Tejados sobre una planta de cuatro lados */
function tejado(m, p, y, tipo, col, altoTejado, mat = "teja") {
  const lados = [0, 1, 2, 3].map(i => Math.hypot(p[(i + 1) % 4][0] - p[i][0], p[(i + 1) % 4][1] - p[i][1]));
  const [i0, i1, i2, i3] = lados[0] > lados[1] ? [1, 2, 3, 0] : [0, 1, 2, 3];
  const corto = Math.min(lados[0], lados[1]), hr = altoTejado || Math.min(5, corto * 0.42);
  const m1 = [(p[i0][0] + p[i1][0]) / 2, (p[i0][1] + p[i1][1]) / 2], m2 = [(p[i2][0] + p[i3][0]) / 2, (p[i2][1] + p[i3][1]) / 2];
  const V = (q, h) => [q[0], h, q[1]];
  const luz = variar(col, 0.04), sombra = variar(col, -0.08);
  m.usar(mat);
  if (tipo === "cuatro-aguas") {
    const t = 0.3, a = [m1[0] + (m2[0] - m1[0]) * t, m1[1] + (m2[1] - m1[1]) * t], b = [m2[0] + (m1[0] - m2[0]) * t, m2[1] + (m1[1] - m2[1]) * t];
    m.quad(V(p[i1], y), V(p[i2], y), V(b, y + hr), V(a, y + hr), luz);
    m.quad(V(p[i3], y), V(p[i0], y), V(a, y + hr), V(b, y + hr), sombra);
    m.tri(V(p[i0], y), V(p[i1], y), V(a, y + hr), variar(col, -0.02));
    m.tri(V(p[i2], y), V(p[i3], y), V(b, y + hr), variar(col, -0.05));
  } else {
    m.quad(V(p[i1], y), V(p[i2], y), V(m2, y + hr), V(m1, y + hr), luz);
    m.quad(V(p[i3], y), V(p[i0], y), V(m1, y + hr), V(m2, y + hr), sombra);
    const pared = color("#e2d6bc");
    m.usar("revoco");
    m.tri(V(p[i0], y), V(p[i1], y), V(m1, y + hr), pared);
    m.tri(V(p[i2], y), V(p[i3], y), V(m2, y + hr), variar(pared, -0.04));
  }
}
/* Tejado para plantas irregulares: sube de cada lado hacia el centro */
function tejadoCentro(m, p, h, tc) {
  const c = centroideDe(p);
  let r = Infinity; for (const q of p) r = Math.min(r, Math.hypot(q[0] - c[0], q[1] - c[1]));
  const hr = Math.min(4.5, r * 0.7);
  m.usar("teja");
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; m.tri([a[0], h, a[1]], [b[0], h, b[1]], [c[0], h + hr, c[1]], variar(tc, ((a[0] + b[0]) / 2 - c[0]) + ((a[1] + b[1]) / 2 - c[1]) > 0 ? -0.06 : 0.04)); }
}

const PAREDES = {
  vieja: "#f2e9d6", residencial: "#f4ecdc", nobles: "#f8f2e4", institucional: "#ece8de", artesanos: "#ddd5c8", puerto: "#e8dcc6",
  militar: "#e2ddd3", mercado: "#f6ead2", tradicional: "#e9e0c8", rojo: "#f6e4da", arrabal: "#e6dac0", abandonado: "#d6cab2", pescadores: "#ebe1c8"
};

/* Horas del día: luz, cielo y ambiente */
const HORAS = {
  amanecer: { nombre: "Amanecer", cielo: 0xe9c9b0, niebla: 0xe9c9b0, sol: 0xffc69a, solI: 1.7, solDir: [900, 380, -200], hemi: [0xf4d8c0, 0x5a4a3a, 0.9], exp: 1.15, noche: false },
  mediodia: { nombre: "Mediodía", cielo: 0xc9d6e3, niebla: 0xc9d6e3, sol: 0xfff1d6, solI: 2.1, solDir: [-700, 900, -500], hemi: [0xf3ead6, 0x6a5a44, 1.15], exp: 1.25, noche: false },
  atardecer: { nombre: "Atardecer", cielo: 0xe7a98a, niebla: 0xd99a80, sol: 0xff9a5a, solI: 1.8, solDir: [-950, 300, 200], hemi: [0xe8b496, 0x4a3448, 0.85], exp: 1.15, noche: false },
  noche: { nombre: "Noche", cielo: 0x1b2438, niebla: 0x1b2438, sol: 0x9fb2e0, solI: 0.45, solDir: [-300, 800, 600], hemi: [0x4a5a8a, 0x1a1410, 0.45], exp: 1.3, noche: true }
};

export function montar(caja, modelo, opciones = {}) {
  const P = modelo.plan, W = P.ancho, H = P.alto;
  const X = x => x - W / 2, Z = y => y - H / 2;
  const pl = pts => antihorario(pts.map(q => [X(q[0]), Z(q[1])]));
  const U = window.PlanoGenerador && window.PlanoGenerador.util;
  const real = modelo.recinto;
  const esBosque = modelo.tipo === "bosque";
  const altura = modelo.alturaEn ? modelo.alturaEn : (x, y) => (real && U ? U.alturaRecinto(real, [x, y]) : 0);     // en coordenadas del plano (la fosa de Sepulkrad trae su propia altura)

  /* ---------------- motor ---------------- */
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "low-power" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.domElement.className = "pl3d-lienzo";
  caja.appendChild(renderer.domElement);
  const escena = new THREE.Scene();
  escena.fog = new THREE.Fog(0xc9d6e3, 1400, 3800);
  const camara = new THREE.PerspectiveCamera(38, 2, 4, 6000);
  const hemi = new THREE.HemisphereLight(0xf3ead6, 0x6a5a44, 1.15); escena.add(hemi);
  const sol = new THREE.DirectionalLight(0xfff1d6, 2.1);
  sol.target.position.set(0, 0, 0); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
  const ext = Math.max(W, H) * 0.6; Object.assign(sol.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 10, far: 3600 });
  sol.shadow.bias = -0.0008; sol.shadow.normalBias = 0.6;
  escena.add(sol, sol.target);

  const TX = crearTexturas(THREE, Math.min(4, renderer.capabilities.getMaxAnisotropy()));
  const MAT = { liso: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }) };
  for (const k of Object.keys(ESCALA)) MAT[k] = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: TX[k] });
  MAT.pared.emissiveMap = TX.paredLuces; MAT.pared.emissive = new THREE.Color(0x000000);
  MAT.palacio.emissiveMap = TX.palacioLuces; MAT.palacio.emissive = new THREE.Color(0x000000);
  MAT.torre.emissiveMap = TX.torreLuces; MAT.torre.emissive = new THREE.Color(0x000000);
  const matColor = MAT.liso;
  const agregar = (malla, sombras = true) => { const g = malla.geometria(); const me = new THREE.Mesh(g, malla.claves.map(k => MAT[k] || MAT.liso)); me.castShadow = sombras; me.receiveShadow = true; escena.add(me); return me; };

  /* ---------------- terreno: tierra con acantilados y mar ---------------- */
  const forma = new THREE.Shape(modelo.costa.tierra.map(q => new THREE.Vector2(X(q[0]), Z(q[1]))));
  for (const h of modelo.costa.huecos || []) forma.holes.push(new THREE.Path(h.map(q => new THREE.Vector2(X(q[0]), Z(q[1])))));   // la boca de la fosa
  const tierraG = new THREE.ExtrudeGeometry(forma, { depth: ALTO_TIERRA, bevelEnabled: false, steps: 1 });
  tierraG.rotateX(Math.PI / 2);
  const granoTierra = TX.grano.clone(); granoTierra.repeat.set(1 / ESCALA.grano, 1 / ESCALA.grano); granoTierra.needsUpdate = true;
  const rocaTierra = TX.roca.clone(); rocaTierra.repeat.set(1 / ESCALA.roca, 1 / ESCALA.roca); rocaTierra.needsUpdate = true;
  const tierra = new THREE.Mesh(tierraG, [new THREE.MeshLambertMaterial({ color: P.suelo && P.suelo.calle ? new THREE.Color(P.suelo.calle) : esBosque ? 0xb6b27a : 0xe9dcbc, map: granoTierra }), new THREE.MeshLambertMaterial({ color: P.suelo ? 0x77716a : esBosque ? 0x6e5e46 : 0x9c8a6c, map: rocaTierra })]);
  tierra.receiveShadow = true; escena.add(tierra);
  const matMar = new THREE.MeshLambertMaterial({ color: 0x5d7fb0 });
  const mar = new THREE.Mesh(new THREE.PlaneGeometry(W * 3, H * 3), matMar);
  mar.rotation.x = -Math.PI / 2; mar.position.y = NIVEL_MAR; mar.receiveShadow = true; escena.add(mar);
  /* la tierra sigue más allá del plano hasta perderse en la niebla: ningún plano queda como una tabla flotando.
     Sin mar (ciudades de interior, el bosque), alrededor de todo el plano; con costa, solo del lado de tierra,
     con la costa prolongada en línea recta y su acantilado sobre el mar. */
  const sinMar = !!P.interior || modelo.costa.linea.length < 2;
  let enTierraFuera = () => true;   // si un punto de fuera del plano es tierra (para árboles y caminos)
  {
    const M = Math.max(W, H) * 3, T = modelo.costa.tierra, v2 = q => new THREE.Vector2(X(q[0]), Z(q[1]));
    const formas = [], cortes = [];
    if (sinMar) {
      mar.visible = false;
      const f = new THREE.Shape([[-M, -M], [W + M, -M], [W + M, H + M], [-M, H + M]].map(v2)); f.holes.push(new THREE.Path(T.map(v2))); formas.push(f);
    } else {
      const L = modelo.costa.linea, ymin = Math.min(...T.map(q => q[1])), arriba = T.filter(q => q[1] <= ymin + 1), xmin = Math.min(...arriba.map(q => q[0])), xmax = Math.max(...arriba.map(q => q[0]));   // los bordes del plano, no las puntas de la costa
      const izq = L.reduce((a, q) => (q[0] < a[0] ? q : a)), der = L.reduce((a, q) => (q[0] > a[0] ? q : a)), yL = izq[1], yR = der[1];
      formas.push(new THREE.Shape([[-M, -M], [W + M, -M], [W + M, ymin], [-M, ymin]].map(v2)), new THREE.Shape([[-M, ymin], [xmin, ymin], [xmin, yL], [-M, yL]].map(v2)), new THREE.Shape([[xmax, ymin], [W + M, ymin], [W + M, yR], [xmax, yR]].map(v2)));
      cortes.push([[-M, yL], [xmin, yL]], [[xmax, yR], [W + M, yR]]);
      enTierraFuera = (x, y) => y < ymin || (x < xmin && y < yL - 15) || (x > xmax && y < yR - 15);
    }
    const g = new THREE.ShapeGeometry(formas); g.rotateX(Math.PI / 2);
    const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[2 * i] = p.getX(i) / ESCALA.grano; uv[2 * i + 1] = p.getZ(i) / ESCALA.grano; } g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    const matFuera = tierra.material[0].clone(); matFuera.side = THREE.DoubleSide; const alrededor = new THREE.Mesh(g, matFuera); alrededor.receiveShadow = true; escena.add(alrededor);
    if (cortes.length) {   // acantilado de la costa prolongada
      const pos = []; for (const [a, b] of cortes) { const A = v2(a), B = v2(b); pos.push(A.x, 0, A.y, B.x, 0, B.y, B.x, NIVEL_MAR - 1, B.y, A.x, 0, A.y, B.x, NIVEL_MAR - 1, B.y, A.x, NIVEL_MAR - 1, A.y); }
      const gc = new THREE.BufferGeometry(); gc.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); gc.computeVertexNormals();
      const matRoca = tierra.material[1].clone(); matRoca.side = THREE.DoubleSide; matRoca.map = null; escena.add(new THREE.Mesh(gc, matRoca));
    }
  }
  /* orilla: textura pintada sobre el mar a lo largo de la costa. Agua clara que se desvanece, una línea de
     espuma pegada a la orilla y dos líneas de olas cortadas más afuera. Se pinta con trazos de canvas
     (que resuelven bien las curvas cerradas) y se ve en píxeles, como el resto de las texturas. */
  if (modelo.costa.linea.length > 1) {
    const L = modelo.costa.linea;
    const ys = L.map(q => q[1]), y0 = Math.max(-40, Math.min(...ys) - 60), y1 = Math.min(H + 40, Math.max(...ys) + 80), x0 = -40, x1 = W + 40;
    const mpp = 1.2, cw = Math.min(2048, Math.ceil((x1 - x0) / mpp)), ch = Math.ceil((y1 - y0) / ((x1 - x0) / cw));
    const k = cw / (x1 - x0);
    const lienzoOla = (fn) => { const c = document.createElement("canvas"); c.width = cw; c.height = ch; const g = c.getContext("2d"); g.lineJoin = g.lineCap = "round"; fn(g); return c; };
    const trazoCosta = g => { g.beginPath(); L.forEach((q, i) => { const x = (q[0] - x0) * k, y = (q[1] - y0) * k; i ? g.lineTo(x, y) : g.moveTo(x, y); }); };
    // anillo de agua a distancia d (en metros) y grosor w: trazo ancho menos trazo estrecho, con guiones opcionales
    const anillo = (d, w, estilo, guiones) => lienzoOla(g => {
      trazoCosta(g); g.strokeStyle = estilo; g.lineWidth = 2 * (d + w) * k; g.setLineDash(guiones ? guiones.map(v => v * k) : []); g.stroke();
      g.globalCompositeOperation = "destination-out"; g.setLineDash([]); trazoCosta(g); g.lineWidth = 2 * d * k; g.strokeStyle = "#000"; g.stroke();
    });
    const final = lienzoOla(g => {
      // solo del lado del mar
      g.beginPath(); L.forEach((q, i) => { const x = (q[0] - x0) * k, y = (q[1] - y0) * k; i ? g.lineTo(x, y) : g.moveTo(x, y); });
      g.lineTo(cw + 10, ch + 10); g.lineTo(-10, ch + 10); g.closePath(); g.clip();
      g.filter = "blur(6px)"; trazoCosta(g); g.strokeStyle = "rgba(150, 205, 220, 0.42)"; g.lineWidth = 2 * 30 * k; g.stroke(); g.filter = "none";
      trazoCosta(g); g.strokeStyle = "rgba(175, 222, 232, 0.35)"; g.lineWidth = 2 * 9 * k; g.stroke();
      g.drawImage(anillo(0, 2.6, "rgba(250, 252, 255, 0.92)"), 0, 0);
      g.drawImage(anillo(5.5, 1.3, "rgba(240, 248, 252, 0.6)", [9, 6]), 0, 0);
      g.drawImage(anillo(11, 1.2, "rgba(235, 245, 250, 0.38)", [5, 11]), 0, 0);
    });
    const tx = new THREE.CanvasTexture(final); tx.colorSpace = THREE.SRGBColorSpace; tx.magFilter = THREE.NearestFilter; tx.minFilter = THREE.LinearMipmapLinearFilter;
    const orilla = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), new THREE.MeshLambertMaterial({ map: tx, transparent: true, depthWrite: false }));
    orilla.rotation.x = -Math.PI / 2; orilla.position.set(X((x0 + x1) / 2), NIVEL_MAR + 0.2, Z((y0 + y1) / 2)); orilla.renderOrder = 1; orilla.receiveShadow = true; escena.add(orilla);
  }

  /* ---------------- risco del recinto real: relieve de verdad, roca arriba y acantilado al mar ---------------- */
  if (real && U) {
    const paso = 4;
    const bb = real.ladera.reduce((b, q) => [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[0]), Math.max(b[3], q[1])], [1e9, 1e9, -1e9, -1e9]);
    const enMar = q => q[1] > U.costaY(modelo.costa.linea, q[0]);
    const roca = color("#b3a690"), rocaOsc = color("#9c8f7c"), matorral = color("#cdbf96"), cesped = color("#b4c184");
    const x0 = bb[0] - paso, y0 = bb[1] - paso, nx = Math.ceil((bb[2] - bb[0]) / paso) + 3, ny = Math.ceil((bb[3] - bb[1]) / paso) + 3;
    const indice = new Int32Array(nx * ny).fill(-1), pos = [], col = [], uv = [], tris = [];
    const alt = new Float32Array(nx * ny);
    // los vértices que caen en el mar toman la altura de la costa justo encima: el borde del risco no se descuelga en rampas hasta el agua
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * paso, y = y0 + j * paso; alt[j * nx + i] = enMar([x, y]) ? altura(x, U.costaY(modelo.costa.linea, x) - 3) : altura(x, y); }
    const mezcla = (a, b, t) => new THREE.Color(a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t);
    const vertice = (i, j) => {
      const k = j * nx + i; if (indice[k] >= 0) return indice[k];
      const x = x0 + i * paso, y = y0 + j * paso, h = alt[k];
      const hx = alt[j * nx + Math.min(nx - 1, i + 1)] - alt[j * nx + Math.max(0, i - 1)], hy = alt[Math.min(ny - 1, j + 1) * nx + i] - alt[Math.max(0, j - 1) * nx + i];
      const pend = Math.hypot(hx, hy) / (2 * paso), ruido = Math.sin(x * 0.31 + y * 0.07) * Math.cos(y * 0.23) * 0.035;
      let c = U.dentro([x, y], real.poligono) ? cesped.clone() : pend < 0.3 ? matorral.clone() : pend < 0.9 ? mezcla(matorral, roca, (pend - 0.3) / 0.6) : mezcla(roca, rocaOsc, Math.min(1, (pend - 0.9) / 0.6));
      c.offsetHSL(0, 0, ruido);
      indice[k] = pos.length / 3; pos.push(X(x), h + 0.12, Z(y)); col.push(c.r, c.g, c.b); uv.push(x / ESCALA.roca, y / ESCALA.roca);
      return indice[k];
    };
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const c = [x0 + (i + 0.5) * paso, y0 + (j + 0.5) * paso];
      if (!U.dentro(c, real.ladera) || enMar(c)) continue;
      const a0 = vertice(i, j), a1 = vertice(i + 1, j), a2 = vertice(i + 1, j + 1), a3 = vertice(i, j + 1);
      tris.push(a0, a2, a1, a0, a3, a2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(tris); g.computeVertexNormals();
    const ladera = new THREE.Mesh(g, MAT.roca); ladera.castShadow = true; ladera.receiveShadow = false; escena.add(ladera);   // sin su propia sombra: si no, la cara a contraluz queda negra
    const m = new Malla().usar("roca");
    // acantilado sobre el mar en el tramo de costa del risco
    const L = modelo.costa.linea;
    for (let i = 0; i < L.length - 1; i++) {
      const a = L[i], b = L[i + 1];
      const ha = altura(a[0], a[1] - 3), hb = altura(b[0], b[1] - 3);
      if (ha < 1 && hb < 1) continue;
      m.quad([X(a[0]), NIVEL_MAR, Z(a[1])], [X(b[0]), NIVEL_MAR, Z(b[1])], [X(b[0]), hb, Z(b[1] - 3)], [X(a[0]), ha, Z(a[1] - 3)], variar(rocaOsc, (i % 3) * 0.03));
    }
    agregar(m);
  }

  /* ---------------- suelos ---------------- */
  {
    const m = new Malla(), tonos = ["#e3d9b0", "#d8d1a0", "#e8dfbd", "#cfc896", "#e0d0a8"].map(color);
    m.usar("surcos");
    for (const p of modelo.parcelas) {
      let la = 0, ang = 0; for (let i = 0; i < p.poly.length; i++) { const a = p.poly[i], b = p.poly[(i + 1) % p.poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > la) { la = l; ang = Math.atan2(b[1] - a[1], b[0] - a[0]); } }
      m.ang = ang; m.poligono(pl(p.poly), 0.15, tonos[Math.floor(p.tono * tonos.length)]);
    }
    m.ang = 0; m.usar("grano");
    // calles empedradas dentro de la ciudad: el suelo de cada celda urbana, por debajo de las manzanas
    if (P.suelo && P.suelo.empedrado) { const emp = color(P.suelo.empedrado); m.usar("empedrado"); for (const c of modelo.celdas) if (c.zona === "ciudad" && (c.tierra || c.poly)) m.poligono(pl(c.tierra || c.poly), 0.1, emp); m.usar("grano"); }
    const urb = color((P.suelo && P.suelo.manzana) || "#ddd0ae");
    for (const c of modelo.celdas) if ((c.zona === "ciudad" || c.zona === "arrabal" || c.zona === "fuera") && c.manzana) m.poligono(pl(c.manzana), 0.2, urb);
    const piedra = color("#e6dbc0");
    m.usar("empedrado");
    if (modelo.plaza && modelo.plaza.pavimento && modelo.plaza.pavimento.length >= 3) m.poligono(pl(modelo.plaza.pavimento), 0.25, piedra);
    for (const c of modelo.celdas) if (c.hueco) m.poligono(pl(c.hueco), 0.25, piedra);
    for (const mo of modelo.monumentos) if (mo.suelo && mo.suelo.length >= 3) m.poligono(pl(mo.suelo), 0.25, piedra);
    agregar(m, false);
  }
  // cinta que sigue el relieve (caminos, rampa)
  function cinta(m, pts, w, col, dy = 0.3) {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, n = Math.max(1, Math.ceil(l / 8));
      for (let k = 0; k < n; k++) {
        const p = [a[0] + dx * k / n, a[1] + dz * k / n], q = [a[0] + dx * (k + 1) / n, a[1] + dz * (k + 1) / n], nx = -dz / l * w, nz = dx / l * w;
        const hp = altura(p[0], p[1]) + dy, hq = altura(q[0], q[1]) + dy;
        m.quad([X(p[0] - nx), hp, Z(p[1] - nz)], [X(p[0] + nx), hp, Z(p[1] + nz)], [X(q[0] + nx), hq, Z(q[1] + nz)], [X(q[0] - nx), hq, Z(q[1] - nz)], col);
      }
      m.cilindro(X(b[0]), Z(b[1]), w, altura(b[0], b[1]) + dy - 0.01, altura(b[0], b[1]) + dy, col, 8);
    }
  }
  {
    const m = new Malla().usar("grano"), col = color((P.suelo && P.suelo.camino) || "#f0e6cc");   // color propio de los caminos si el plano lo pide
    for (const c of modelo.caminos) if (c.puntos && c.puntos.length >= 2) {
      let pts = c.puntos;
      // en las ciudades de interior, los caminos que salen del plano siguen hasta perderse en la niebla
      const u = pts[pts.length - 1], v = pts[pts.length - 2];
      if ((u[0] < 20 || u[1] < 20 || u[0] > W - 20 || u[1] > H - 20) && enTierraFuera(u[0] + (u[0] - v[0]) * 3, u[1] + (u[1] - v[1]) * 3)) { const dx = u[0] - v[0], dy = u[1] - v[1], l = Math.hypot(dx, dy) || 1; pts = pts.concat([[u[0] + dx / l * 1400, u[1] + dy / l * 1400]]); }
      cinta(m, pts, (c.ancho || 5) / 2, col);
    }
    m.usar("empedrado");
    if (real && real.rampa.length > 1) cinta(m, real.rampa, 4.6, color("#e9dcbc"), 0.6);
    agregar(m, false);
  }

  /* ---------------- edificios ---------------- */
  {
    const m = new Malla();
    modelo.edificios.forEach((e, n) => {
      const p = pl(e.poly);
      const pared = color(e.pared || (e.piedra ? "#ddd6c8" : (PAREDES[e.tipo] || "#e6dac0")));
      if (e.techo === "ninguno") {   // casa de muertos: cuatro paredes sin tejado ni puerta
        const hn = 0.2 + Math.max(1, e.altura || 1) * PISO;
        m.usar("sillar").muros(p, 0.2, hn, pared); m.usar("grano").poligono(p, 0.3, color("#4e4a46"));
        return;
      }
      if (e.clase === "ruina") { m.usar("sillar").muros(p, 0.2, 1.6, color("#b8a98c")); return; }
      if (e.quemado) {   // quemada en el asedio: muros ennegrecidos, sin tejado, ceniza dentro y alguna viga
        const hq = 0.2 + Math.max(1, e.altura || 1) * PISO * 0.85;
        m.usar("sillar").muros(p, 0.2, hq, color(["#6e655c", "#5e564e", "#776d62"][n % 3]));
        m.usar("grano").poligono(p, 0.35, color("#5a514a"));
        if (p.length >= 4) { const a = p[0], b = p[2], c2 = centroideDe(p); m.caja(c2[0], c2[1], Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.8, 0.35, hq - 0.6, hq - 0.25, Math.atan2(b[1] - a[1], b[0] - a[0]), color("#2a2018")); }
        return;
      }
      const h = 0.2 + Math.max(1, e.altura || 1) * PISO;
      if (e.piedra) m.usar("sillar").muros(p, 0.2, h, pared); else m.usar("pared").fachada(p, 0.2, h, pared, { vano: 3.3, piso: PISO, filas: 4, u0: (n % 4) * 0.25 });
      const tc = color(e.color); tc.offsetHSL(0.0, 0.12, -0.16);
      if (p.length !== 4 && e.techo !== "azotea" && e.techo !== "plano") tejadoCentro(m, p, h, tc);
      else if (e.techo === "azotea" || e.techo === "plano" || p.length !== 4) {
        m.usar("empedrado").poligono(p, h, variar(tc, 0.06));
        if (e.techo === "azotea") { const c = centroideDe(p); m.usar("revoco").muros(p.map(q => [q[0] + (c[0] - q[0]) * 0.12, q[1] + (c[1] - q[1]) * 0.12]), h, h + 0.9, variar(pared, -0.05)); }
      } else tejado(m, p, h, e.techo, tc);
      if (e.patio && e.patio.length >= 3) m.usar("empedrado").poligono(pl(e.patio), h + 0.05, color("#e9dfc6"));
    });
    agregar(m);
  }
  if (modelo.chimeneas.length) { const m = new Malla().usar("sillar"), col = color("#7d7066"); for (const [x, y] of modelo.chimeneas) m.caja(X(x), Z(y), 1.6, 1.6, 4, 9.5, 0, col); agregar(m); }

  /* ---------------- monumentos ---------------- */
  {
    const m = new Malla();
    const COL = { templo: "#ebe3d2", torre: "#bdb4a6", cuartel: "#cfc5b2", mercado: "#d6a878", puesto: "#c9643f", noble: "#efe0c0", almacen: "#c9b28e", muro: "#9e968a", aljibe: "#d6cdb8", rejilla: "#7f97b8", edificio: "#e6dac0", monumento: "#e6ddca" };
    for (const mo of modelo.monumentos) {
      for (const f of mo.formas || []) {
        const p = pl(f.poly), col = color(COL[f.clase] || COL.monumento);
        const h = f.clase === "rejilla" ? 0.9 : f.clase === "puesto" ? 2.6 : 0.2 + (f.altura || 2) * PISO * (f.clase === "templo" ? 1.25 : 1);
        if (f.clase === "edificio" || f.clase === "noble") m.usar("pared").fachada(p, 0.2, h, col, { vano: 3.3, piso: PISO, filas: 4 });
        else m.usar(f.clase === "puesto" ? "madera" : f.clase === "rejilla" ? "liso" : "sillar").muros(p, 0.2, h, col);
        const c = centroideDe(p);
        const tapa = f.clase === "rejilla" ? "liso" : "empedrado";
        if (f.techo === "aguja") m.usar("pizarra").cono(c[0], c[1], Math.hypot(p[0][0] - c[0], p[0][1] - c[1]) * 1.05, h, h + Math.hypot(p[0][0] - c[0], p[0][1] - c[1]) * 2.6, color("#6f6a72"));
        else if (f.techo === "cupula") { m.usar(tapa).poligono(p, h, col); m.usar("pizarra").cono(c[0], c[1], Math.hypot(p[0][0] - c[0], p[0][1] - c[1]) * 0.8, h, h + 6, color("#8e8a7e"), 12); }
        else if (f.techo === "faro") { m.usar(tapa).poligono(p, h, col); m.usar("liso").cilindro(c[0], c[1], 3.4, h, h + 4, color("#f2d27a"), 8); m.usar("pizarra").cono(c[0], c[1], 4.2, h + 4, h + 8, color("#6f6a72"), 8); }
        else if ((f.techo === "dos-aguas" || f.techo === "cuatro-aguas" || f.techo === "toldo") && p.length === 4) tejado(m, p, h, f.techo === "toldo" ? "dos-aguas" : f.techo, color(f.clase === "puesto" ? "#c9643f" : f.clase === "templo" ? "#8e8a7e" : "#a8876a"), f.clase === "puesto" ? 1 : undefined, f.clase === "puesto" ? "revoco" : f.clase === "templo" ? "pizarra" : "teja");
        else m.usar(tapa).poligono(p, h, variar(col, 0.04));
        if (f.patio) m.usar("empedrado").poligono(pl(f.patio), h + 0.05, color("#e9dfc6"));
      }
      m.usar("sillar");
      for (const [a, b, r] of (mo.extras && mo.extras.estatuas) || []) { m.caja(X(a), Z(b), r * 2.6, r * 2.6, 0.2, 2.2, 0, color("#d6cdb9")); m.cilindro(X(a), Z(b), r * 0.55, 2.2, 2.2 + r * 1.6, color("#9a927f"), 8); }
      m.usar("madera");
      for (const [a, b] of (mo.extras && mo.extras.postes) || []) { m.cilindro(X(a), Z(b), 0.25, 0.2, 7, color("#4a4040"), 5); m.caja(X(a) + 1.4, Z(b), 2.6, 0.2, 4.6, 6.8, 0, color("#8a2f2a")); }
    }
    agregar(m);
  }

  /* ---------------- plaza mayor (puestos y fuente) y aljibes de las plazuelas ---------------- */
  {
    const m = new Malla(), cols = (P.ocupacion ? ["#7a5a48", "#5f686a", "#857650", "#6a5040"] : ["#c9643f", "#d2a24a", "#4f7a8c", "#a5704a"]).map(color), madera = color("#8a6a46");   // bajo la ocupación, toldos gastados
    for (const [x, y, r, a, k] of modelo.puestos || []) { m.usar("madera").caja(X(x), Z(y), r * 2, r * 1.4, 0.2, 2.2, a, madera); m.usar("revoco").caja(X(x), Z(y), r * 2.3, r * 1.7, 2.2, 2.7, a, cols[k % 4]); }
    if (modelo.plaza && modelo.plaza.fuente) { const [x, y] = modelo.plaza.fuente; m.usar("sillar").cilindro(X(x), Z(y), 7, 0.2, 1.3, color("#d6cdb9"), 16); m.usar("liso").cilindro(X(x), Z(y), 5.2, 1.0, 1.35, color("#7fa3cf"), 16); m.usar("sillar").cilindro(X(x), Z(y), 1.4, 1.3, 4.2, color("#cfc6b2"), 8); }
    for (const c of modelo.celdas) if (c.hueco) { const p = c.hueco.reduce((s, q) => [s[0] + q[0] / c.hueco.length, s[1] + q[1] / c.hueco.length], [0, 0]); m.usar("sillar").caja(X(p[0]), Z(p[1]), 7, 7, 0.2, 1.1, 0, color("#cfc4ab")); m.usar("liso").caja(X(p[0]), Z(p[1]), 4, 4, 1.1, 1.2, 0, color("#7f97b8")); }
    agregar(m);
  }

  /* ---------------- recinto real: palacio, jardines, muralla y su gente (js/plano-3d-recinto.js) ---------------- */
  const recinto = real && U ? construirRecinto({ THREE, Malla, tejado, color, variar, X, Z, pl, altura, real, U, PISO, agregar, centroideDe, escena }) : null;
  /* ---------------- bosque: dosel, claros, arroyo, sitios y bruma (js/plano-3d-bosque.js) ---------------- */
  const bosque = esBosque ? construirBosque({ THREE, Malla, tejado, color, variar, X, Z, pl, agregar, escena, MAT, modelo }) : null;
  if (bosque) { escena.fog.near = bosque.niebla.cerca; escena.fog.far = bosque.niebla.lejos; }
  /* ---------------- ciudad ocupada: río, decoración y estandartes (js/plano-3d-ocupacion.js) ---------------- */
  const ocupada = modelo.extras ? construirOcupacion({ THREE, Malla, color, variar, X, Z, agregar, escena, modelo }) : null;
  /* ---------------- ciudad de fosa: catacumbas en terrazas, columna, Trono y torres de hueso (js/plano-3d-fosa.js) ---------------- */
  const fosa3d = modelo.tipo === "fosa" ? construirFosa({ THREE, Malla, tejado, color, variar, X, Z, agregar, escena, modelo }) : null;
  /* ---------------- ciudad de anillos: murallas negras, palacio, forjas con humo, obras y campamentos (js/plano-3d-anillos.js) ---------------- */
  const anillos3d = modelo.tipo === "anillos" ? construirAnillos({ THREE, Malla, tejado, color, variar, X, Z, agregar, escena, modelo }) : null;
  /* ---------------- fauna propia de cada lugar: animales que pacen y aves que vuelan (js/plano-3d-fauna.js) ---------------- */
  const fauna = P.fauna ? construirFauna({ THREE, X, Z, escena, modelo, altura }) : null;

  /* ---------------- castillo antiguo (solo planos sin recinto real) ---------------- */
  if (!real && modelo.fortaleza && modelo.fortaleza.recinto && modelo.fortaleza.recinto.length >= 3) {
    const F = modelo.fortaleza, m = new Malla(), piedra = color("#c9c1b4"), oscura = color("#a39b8f"), tejado2 = color("#6f6a72");
    const rec = pl(F.recinto);
    m.usar("sillar");
    for (let i = 0; i < rec.length; i++) { const a = rec[i], b = rec[(i + 1) % rec.length], dx = b[0] - a[0], dz = b[1] - a[1]; m.caja((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(dx, dz), 4, 0.2, 13, Math.atan2(dz, dx), piedra); }
    for (const [x, y] of F.torres) { m.usar("sillar").cilindro(X(x), Z(y), 6, 0.2, 18, oscura, 10); m.usar("pizarra").cono(X(x), Z(y), 7, 18, 26, tejado2, 10); }
    const p0 = pl(F.torreon); m.usar("sillar").muros(p0, 0.2, 30, piedra); tejado(m, p0, 30, "cuatro-aguas", tejado2, 9, "pizarra");
    for (const a of F.alas) { const p = pl(a); m.usar("sillar").muros(p, 0.2, 18, variar(piedra, -0.03)); tejado(m, p, 18, "dos-aguas", tejado2, undefined, "pizarra"); }
    agregar(m);
  }

  /* ---------------- murallas de la ciudad ---------------- */
  {
    const m = new Malla().usar("sillar"), muro = color("#b8afa4"), torre = color("#9f968c"), vieja = color("#a59c8e");
    // tramo de muralla que sigue el terreno (sube por la ladera si hace falta)
    const seg = (a, b, ancho, alto, col) => {
      const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, n = Math.max(1, Math.ceil(L / 10)), nx = -dz / L * ancho / 2, nz = dx / L * ancho / 2;
      for (let k = 0; k < n; k++) {
        const p = [a[0] + dx * k / n, a[1] + dz * k / n], q = [a[0] + dx * (k + 1) / n, a[1] + dz * (k + 1) / n];
        const hp = altura(p[0], p[1]), hq = altura(q[0], q[1]);
        const P4 = [[p[0] - nx, p[1] - nz], [q[0] - nx, q[1] - nz], [q[0] + nx, q[1] + nz], [p[0] + nx, p[1] + nz]].map(v => [X(v[0]), Z(v[1])]);
        const hs = [hp, hq, hq, hp];
        for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; m.quad([P4[i][0], hs[i] - 2, P4[i][1]], [P4[j][0], hs[j] - 2, P4[j][1]], [P4[j][0], hs[j] + alto, P4[j][1]], [P4[i][0], hs[i] + alto, P4[i][1]], variar(col, i % 2 ? -0.03 : 0.02)); }
        m.quad([P4[0][0], hs[0] + alto, P4[0][1]], [P4[1][0], hs[1] + alto, P4[1][1]], [P4[2][0], hs[2] + alto, P4[2][1]], [P4[3][0], hs[3] + alto, P4[3][1]], variar(col, 0.05));
      }
    };
    for (const t of modelo.muralla) for (let i = 0; i < t.length - 1; i++) seg(t[i], t[i + 1], 5, 10, muro);
    for (const [x, y] of modelo.torres) { const b = altura(x, y); m.cilindro(X(x), Z(y), 4.8, b + 0.2, b + 14, torre, 9); }
    for (const [x, y, a] of modelo.puertas) { m.caja(X(x) + Math.cos(a) * 7, Z(y) + Math.sin(a) * 7, 6.5, 10, 0.2, 16, a, torre); m.caja(X(x) - Math.cos(a) * 7, Z(y) - Math.sin(a) * 7, 6.5, 10, 0.2, 16, a, torre); }
    for (const [x, y, a] of modelo.tapiadas) m.caja(X(x), Z(y), 22, 12, 0.2, 15, a, color("#8f8794"));
    for (const t of modelo.murallaVieja) for (let i = 0; i < t.length - 1; i++) seg(t[i], t[i + 1], 3, 6, vieja);
    for (const [x, y] of modelo.torresViejas) m.cilindro(X(x), Z(y), 3.2, 0.2, 8, vieja, 8);
    agregar(m);
  }

  /* ---------------- puerto ---------------- */
  {
    const m = new Malla(), madera = color("#9a7a52"), casco = color("#7d5c3c"), vela = color("#f3ecd9");
    m.usar("madera");
    for (const q of modelo.muelles) { const p = pl(q); m.muros(p, NIVEL_MAR, -0.6, variar(madera, -0.1)); m.poligono(p, -0.6, madera); }
    for (const [x, y, a, k] of modelo.barcos) {
      const cx = X(x), cz = Z(y), L = 22 * k, A = 7 * k;
      m.usar("madera").caja(cx, cz, L, A, NIVEL_MAR - 0.5, NIVEL_MAR + 2.4 * k, a, casco);
      m.usar("liso").cilindro(cx, cz, 0.35 * k, NIVEL_MAR + 2.4 * k, NIVEL_MAR + 16 * k, color("#5a4430"), 5);
      m.usar("revoco").caja(cx - Math.cos(a) * 2 * k, cz - Math.sin(a) * 2 * k, 0.5, 9 * k, NIVEL_MAR + 6 * k, NIVEL_MAR + 14 * k, a, vela);
    }
    for (const i of modelo.islas) {
      const p = pl(i.poly); m.usar("roca").muros(p, NIVEL_MAR - 1, 2, color("#a8987a")); m.usar("grano").poligono(p, 2, color("#d9cba8"));
      if (i.torre) { m.usar("sillar").cilindro(X(i.centro[0]), Z(i.centro[1]), 9, 2, 36, color("#9e968b"), 12); m.usar("pizarra").cono(X(i.centro[0]), Z(i.centro[1]), 10, 36, 46, color("#5b5563"), 12); }
    }
    agregar(m);
  }

  /* ---------------- árboles (instancias, sobre el relieve): copa de tres masas con tronco, cipreses aparte ---------------- */
  // fuera del plano también hay árboles, con la misma mezcla que cerca del borde (el bosque pone los suyos)
  const copasTodas = modelo.copas.slice();
  if (!esBosque && modelo.copas.length) {
    let s = 7741; const az = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const fueraDeCiudad = modelo.copas.filter(c => c[0] < W * 0.15 || c[0] > W * 0.85 || c[1] < H * 0.15 || c[1] > H * 0.85), base = fueraDeCiudad.length ? fueraDeCiudad : modelo.copas;
    const n = Math.min(2600, Math.round(base.length * 3));
    for (let i = 0; i < n; i++) {
      const x = -900 + az() * (W + 1800), y = -900 + az() * (H + 1800);
      if ((x > -4 && x < W + 4 && y > -4 && y < H + 4) || !enTierraFuera(x, y)) continue;
      const m = base[Math.floor(az() * base.length)]; copasTodas.push([x, y, m[2], m[3]]);
    }
  }
  if (copasTodas.length && !esBosque) {
    const juntar = partes => {
      const P = [], C = [];
      for (const [geo, col] of partes) { const g = geo.toNonIndexed(), p = g.attributes.position.array; for (let i = 0; i < p.length; i++) P.push(p[i]); for (let i = 0; i < p.length / 3; i++) C.push(col.r, col.g, col.b); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
    };
    const blanco = new THREE.Color(1, 1, 1), tronco = new THREE.Color(0.62, 0.5, 0.42);
    const masa = (r, x, y, z) => { const g = new THREE.IcosahedronGeometry(r, 0); g.translate(x, y, z); return g; };
    const tr = new THREE.CylinderGeometry(0.09, 0.13, 0.7, 4, 1, true); tr.translate(0, 0.35, 0);
    const geoFrondoso = juntar([[tr, tronco], [masa(0.74, 0, 1.12, 0), blanco], [masa(0.55, 0.4, 1.0, 0.2), variar(blanco, -0.07)]]);
    const tr2 = tr.clone(); const geoCipres = juntar([[tr2, tronco], [(() => { const g = new THREE.IcosahedronGeometry(0.5, 0); g.scale(1, 2.6, 1); g.translate(0, 1.6, 0); return g; })(), blanco]]);
    const matArbol = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    const tonos = (P.tonosArboles || [0x8fa266, 0x7b915e, 0x9fb276, 0x4f6b3a]).map(c => new THREE.Color(c));   // Sepulkrad: árboles muertos, grises
    const frondosos = copasTodas.filter(c => c[3] !== 3), cipreses = copasTodas.filter(c => c[3] === 3);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), EJE = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    for (const [lista, geo, esc] of [[frondosos, geoFrondoso, [1.25, 1.35]], [cipreses, geoCipres, [0.75, 1.25]]]) {
      if (!lista.length) continue;
      const arboles = new THREE.InstancedMesh(geo, matArbol, lista.length);
      lista.forEach(([x, y, r, t], i) => {
        const k = 0.85 + ((i * 37) % 11) / 30;
        Q.setFromAxisAngle(EJE, (i * 2.399) % (Math.PI * 2)); V.set(X(x), altura(x, y) + 0.2, Z(y)); S.set(r * esc[0] * k, r * esc[1] * k, r * esc[0] * k);
        M.compose(V, Q, S); arboles.setMatrixAt(i, M); col.copy(tonos[t % 4]).offsetHSL(0, 0, (i % 7) * 0.008 - 0.02); arboles.setColorAt(i, col);
      });
      arboles.castShadow = true; arboles.receiveShadow = true; escena.add(arboles);
    }
  }

  /* ---------------- sombra de contacto horneada: el suelo se oscurece un poco al pie de casas, murallas y árboles ----------------
     Se pinta una vez en una textura (siluetas en negro, difuminadas) y va en un plano casi pegado al suelo:
     no cuesta nada por fotograma, a diferencia de una oclusión ambiental calculada en pantalla. */
  {
    const k = Math.min(2048, Math.ceil(W / 1.15)) / W, cw = Math.ceil(W * k), ch = Math.ceil(H * k);
    const base = document.createElement("canvas"); base.width = cw; base.height = ch; const g = base.getContext("2d");
    const trazo = (pts, cerrar) => { g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0] * k, q[1] * k) : g.moveTo(q[0] * k, q[1] * k)); if (cerrar) g.closePath(); };
    g.fillStyle = "#000"; g.strokeStyle = "#000"; g.lineJoin = g.lineCap = "round";
    for (const e of modelo.edificios) { trazo(e.poly, true); g.fill(); }
    for (const mo of modelo.monumentos) for (const f of mo.formas || []) if (f.clase !== "rejilla" && f.clase !== "puesto") { trazo(f.poly, true); g.fill(); }
    g.lineWidth = 6 * k; for (const t of modelo.muralla) { trazo(t); g.stroke(); }
    g.lineWidth = 3.5 * k; for (const t of modelo.murallaVieja) { trazo(t); g.stroke(); }
    g.globalAlpha = 0.55; for (const [x, y, r] of modelo.copas) { g.beginPath(); g.arc(x * k, y * k, r * 0.8 * k, 0, Math.PI * 2); g.fill(); }
    const final = document.createElement("canvas"); final.width = cw; final.height = ch; const g2 = final.getContext("2d");
    g2.beginPath(); modelo.costa.tierra.forEach((q, i) => i ? g2.lineTo(q[0] * k, q[1] * k) : g2.moveTo(q[0] * k, q[1] * k)); g2.closePath(); g2.clip();
    g2.filter = "blur(3px)"; g2.globalAlpha = 0.42; g2.drawImage(base, 0, 0);
    const tx = new THREE.CanvasTexture(final); tx.colorSpace = THREE.SRGBColorSpace;
    const ao = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    ao.rotation.x = -Math.PI / 2; ao.position.set(0, 0.36, 0); escena.add(ao);
  }

  /* ---------------- noche: ventanas encendidas y faroles ---------------- */
  const faroles = [];
  {
    const sitios = [];
    if (modelo.plaza && modelo.plaza.fuente) sitios.push([modelo.plaza.fuente[0], modelo.plaza.fuente[1], 14]);
    if (real) { sitios.push([real.palacioCentro[0], real.palacioCentro[1], real.altura + 30]); for (const pu of real.puertas) sitios.push([pu.p[0], pu.p[1], real.altura + 20]); }
    for (const mo of modelo.monumentos) if (mo.tipo === "faro" && mo.centro) sitios.push([mo.centro[0], mo.centro[1], 32]);
    for (const [x, y, h] of sitios.slice(0, 6)) { const l = new THREE.PointLight(0xffb45a, 0, 260, 1.6); l.position.set(X(x), h, Z(y)); escena.add(l); faroles.push(l); }
  }
  let horaActual = "mediodia";
  function ponerHora(clave) {
    const h = HORAS[clave] || HORAS.mediodia; horaActual = clave;
    escena.background = color(h.cielo); escena.fog.color = color(h.niebla);
    sol.color.set(h.sol); sol.intensity = h.solI; sol.position.set(...h.solDir);
    hemi.color.set(h.hemi[0]); hemi.groundColor.set(h.hemi[1]); hemi.intensity = h.hemi[2];
    renderer.toneMappingExposure = h.exp;
    matMar.color.set(h.noche ? 0x24345a : clave === "atardecer" ? 0x6a7aa8 : 0x5d7fb0);
    if (typeof recinto !== "undefined" && recinto && recinto.luces) recinto.luces(h.noche);
    if (typeof ocupada !== "undefined" && ocupada) ocupada.luces(h.noche);
    if (typeof fosa3d !== "undefined" && fosa3d) fosa3d.luces(h.noche);
    if (typeof anillos3d !== "undefined" && anillos3d) anillos3d.luces(h.noche);
    if (P.ambiente && P.ambiente.niebla) { escena.fog.color.lerp(new THREE.Color(P.ambiente.niebla), h.noche ? 0.2 : 0.5); escena.background = escena.fog.color.clone(); }   // aire con tinte propio (Ostwyn: verdoso)
    if (typeof bosque !== "undefined" && bosque) { bosque.luces(h.noche); escena.fog.color.lerp(new THREE.Color(bosque.niebla.color), h.noche ? 0.15 : 0.55); escena.background = escena.fog.color.clone(); }
    for (const k of ["pared", "palacio", "torre"]) MAT[k].emissive.set(h.noche ? 0xffae52 : clave === "atardecer" ? 0x2a1a08 : 0x000000);
    for (const l of faroles) l.intensity = h.noche ? 2.2 : 0;
    renderer.shadowMap.needsUpdate = true; pedir();
    botonesHora.forEach(b => b.setAttribute("aria-pressed", b.dataset.hora === clave));
  }


  /* ---------------- vida en las calles: gente a pie y carretas ----------------
     Paseos al azar por la red de calles (la gente) y por los caminos (las carretas, que
     entran y salen por los extremos). Solo se ve y se anima de cerca: lejos serían
     puntos de menos de un píxel. Se mueve a 20 fotogramas por segundo como mucho y se
     duerme si la pestaña o la maqueta no están a la vista. */
  const VIDA_RADIO = 520;
  const vida = (() => {
    const redes = { calle: new Map(), camino: new Map() };
    const clave = q => Math.round(q[0] * 2) + "," + Math.round(q[1] * 2);
    const enMar = q => q[1] > U.costaY(modelo.costa.linea, q[0]) - 2;
    const prohibido = q => (real && U && U.dentro(q, real.poligono)) || enMar(q) || q[0] < 0 || q[1] < 0 || q[0] > W || q[1] > H;
    function unir(red, a, b) {
      if (!U || prohibido(a) || prohibido(b)) return;
      const ka = clave(a), kb = clave(b); if (ka === kb) return;
      for (const [k, q] of [[ka, a], [kb, b]]) if (!red.has(k)) red.set(k, { p: q, v: [] });
      if (!red.get(ka).v.includes(kb)) { red.get(ka).v.push(kb); red.get(kb).v.push(ka); }
    }
    for (const [a, b] of modelo.calles || []) unir(redes.calle, a, b);
    for (const c of modelo.caminos || []) if (c.puntos && c.puntos.length >= 2) for (let i = 1; i < c.puntos.length; i++) { unir(redes.camino, c.puntos[i - 1], c.puntos[i]); unir(redes.calle, c.puntos[i - 1], c.puntos[i]); }
    if (real && real.rampa && real.rampa.length > 1) for (let i = 1; i < real.rampa.length; i++) unir(redes.calle, real.rampa[i - 1], real.rampa[i]);
    const nodosCalle = [...redes.calle.keys()], nodosCamino = [...redes.camino.keys()];
    if (!nodosCalle.length) return null;
    const extremos = nodosCamino.filter(k => redes.camino.get(k).v.length === 1);
    let semilla = 9187; const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; };
    // más gente cerca de la plaza y del mercado, menos en las afueras
    const centro = P.plaza || P.centro;
    const peso = k => { const q = redes.calle.get(k).p, d = Math.hypot(q[0] - centro[0], q[1] - centro[1]); return 1 / (1 + (d / 320) ** 2); };
    const pesos = nodosCalle.map(peso), total = pesos.reduce((a, b) => a + b, 0);
    const elegir = () => { let r = azar() * total; for (let i = 0; i < nodosCalle.length; i++) { r -= pesos[i]; if (r <= 0) return nodosCalle[i]; } return nodosCalle[0]; };

    function nuevo(red, desde, vel, lado) {
      const n = red.get(desde), hacia = n.v[Math.floor(azar() * n.v.length)], b = red.get(hacia).p;
      return { red, de: desde, a: hacia, t: azar(), largo: Math.max(0.5, Math.hypot(b[0] - n.p[0], b[1] - n.p[1])), vel, lado };
    }
    function avanzar(o, dt, esCarreta) {
      o.t += o.vel * dt / o.largo;
      while (o.t >= 1) {
        o.t -= 1;
        const n = o.red.get(o.a);
        let sig;
        if (n.v.length === 1) {
          if (esCarreta && extremos.length > 1) { const k = extremos[Math.floor(azar() * extremos.length)]; o.de = k; o.a = o.red.get(k).v[0]; o.t = 0; const p = o.red.get(o.de).p, q = o.red.get(o.a).p; o.largo = Math.max(0.5, Math.hypot(q[0] - p[0], q[1] - p[1])); continue; }
          sig = o.de;                                              // calle sin salida: media vuelta
        } else { const otras = n.v.filter(k => k !== o.de); sig = otras.length ? otras[Math.floor(azar() * otras.length)] : o.de; }
        o.de = o.a; o.a = sig;
        const p = o.red.get(o.de).p, q = o.red.get(o.a).p; o.largo = Math.max(0.5, Math.hypot(q[0] - p[0], q[1] - p[1]));
      }
    }
    const nGente = Math.min(1600, Math.round(nodosCalle.length * 1.5)), nCarretas = nodosCamino.length ? Math.min(46, Math.round(nodosCamino.length * 0.12)) : 0;
    const gente = [], carretas = [];
    for (let i = 0; i < nGente; i++) gente.push(nuevo(redes.calle, elegir(), (0.9 + azar() * 0.7) * 1.6, (azar() < 0.5 ? -1 : 1) * (0.8 + azar() * 1.6)));
    for (let i = 0; i < nCarretas; i++) carretas.push(nuevo(redes.camino, nodosCamino[Math.floor(azar() * nodosCamino.length)], (1.1 + azar() * 0.5) * 1.6, azar() < 0.5 ? -1.6 : 1.6));

    // figuras: cuerpo con ropa de color y cabeza; carreta con su buey
    const cuerpoG = new THREE.BoxGeometry(0.62, 1.2, 0.42); cuerpoG.translate(0, 0.7, 0);
    const cabezaG = new THREE.BoxGeometry(0.4, 0.42, 0.4); cabezaG.translate(0, 1.55, 0);
    const cuerpos = new THREE.InstancedMesh(cuerpoG, new THREE.MeshLambertMaterial(), nGente);
    const cabezas = new THREE.InstancedMesh(cabezaG, new THREE.MeshLambertMaterial(), nGente);
    const ropa = ["#7b4a3a", "#4f5f78", "#6f6a3e", "#8c7a5c", "#5b3f52", "#3f5a4a", "#a5704a", "#d8cdb4", "#2f2c36"].map(color);
    const piel = ((P.poblacion && P.poblacion.pieles) || ["#e8c4a0", "#d4a582", "#b98563", "#8c5f44"]).map(color);
    // quién anda por las calles: por defecto, vecinos; con plan.poblacion, también alzados y trolls
    const PO = P.poblacion, ropaVivos = PO ? ["#5a4e44", "#4a4a52", "#6a5e4a", "#3e3a36", "#5b4a3a"].map(color) : ropa;
    const ropaAlzado = ["#6b7262", "#5c6356", "#7a7a68", "#4f5649"].map(color), pielAlzado = ["#a8b39a", "#9aa58c", "#b4b8a4"].map(color), troll = ["#4f6a44", "#5a7448", "#46603e"].map(color);
    for (let i = 0; i < nGente; i++) {
      const o = gente[i], r = azar();
      o.clase = !PO ? "vivo" : r < PO.vivos ? "vivo" : r < PO.vivos + PO.alzados ? "alzado" : "troll";
      if (o.clase === "alzado") { o.vel *= 0.55; cuerpos.setColorAt(i, ropaAlzado[Math.floor(azar() * 4)]); cabezas.setColorAt(i, pielAlzado[Math.floor(azar() * 3)]); }
      else if (o.clase === "troll") { o.vel *= 0.75; o.escala = 1.75; const t = troll[Math.floor(azar() * 3)]; cuerpos.setColorAt(i, t); cabezas.setColorAt(i, variar(t, 0.06)); }
      else { cuerpos.setColorAt(i, ropaVivos[Math.floor(azar() * ropaVivos.length)]); cabezas.setColorAt(i, piel[Math.floor(azar() * piel.length)]); }
    }
    const mc = new Malla(), maderaC = color("#8a6a46"), ruedaC = color("#4a3a2a"), lona = color("#e6dcc2"), buey = color("#7a5a40");
    mc.usar("madera").caja(0, 0, 3.4, 1.9, 0.9, 1.7, 0, maderaC);
    mc.usar("revoco").caja(-0.2, 0, 2.6, 1.7, 1.7, 2.7, 0, lona);
    mc.usar("liso");
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) mc.caja(sx * 1.05, sz * 1.02, 0.9, 0.2, 0.05, 0.95, 0, ruedaC);
    mc.caja(2.25, 0, 1.2, 0.18, 0.95, 1.05, 0, maderaC);                     // lanza
    mc.caja(3.6, 0, 1.9, 0.9, 0.7, 1.75, 0, buey); mc.caja(4.75, 0, 0.6, 0.6, 1.25, 1.85, 0, buey);
    const gc = mc.geometria();
    const carros = new THREE.InstancedMesh(gc, mc.claves.map(k => MAT[k]), Math.max(1, nCarretas));
    carros.count = nCarretas;
    for (const o of [cuerpos, cabezas, carros]) o.frustumCulled = false;
    const grupo = new THREE.Group(); grupo.add(cuerpos, cabezas, carros); grupo.visible = false; escena.add(grupo);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), E = new THREE.Vector3(1, 1, 1), ES = new THREE.Vector3(), EJE = new THREE.Vector3(0, 1, 0);
    let reloj = 0;
    function colocarUno(o, malla, i, extra) {
      const p = o.red.get(o.de).p, q = o.red.get(o.a).p, dx = q[0] - p[0], dy = q[1] - p[1], l = o.largo;
      const x = p[0] + dx * o.t - dy / l * o.lado, y = p[1] + dy * o.t + dx / l * o.lado;
      Q.setFromAxisAngle(EJE, -Math.atan2(dy, dx));
      V.set(X(x), altura(x, y) + 0.2 + (extra || 0), Z(y));
      const k = o.escala || 1; M.compose(V, Q, k === 1 ? E : ES.set(k, k, k)); malla.setMatrixAt(i, M);
    }
    function actualizar(dt) {
      reloj += dt;
      gente.forEach((o, i) => { avanzar(o, dt, false); const salto = Math.abs(Math.sin((reloj * 7 + i) * o.vel)) * 0.08; colocarUno(o, cuerpos, i, salto); colocarUno(o, cabezas, i, salto); });
      carretas.forEach((o, i) => { avanzar(o, dt, true); colocarUno(o, carros, i, 0); });
      cuerpos.instanceMatrix.needsUpdate = cabezas.instanceMatrix.needsUpdate = carros.instanceMatrix.needsUpdate = true;
    }
    actualizar(0);
    return { grupo, actualizar, cuantos: () => ({ gente: nGente, carretas: nCarretas, primeraCarreta: carretas[0] ? carretas[0].red.get(carretas[0].de).p : null }) };
  })();

  /* ---------------- cámara: girar, inclinar, acercar y desplazar ---------------- */
  const centroPlan = P.centro || [W / 2, H / 2];
  const objetivo = new THREE.Vector3(X(centroPlan[0]), 0, Z(centroPlan[1]) + 40);
  const INICIO = { radio: Math.max(W, H) * 0.62, rumbo: -0.35, inclinacion: 0.92, x: objetivo.x, z: objetivo.z };
  const orb = { radio: INICIO.radio, rumbo: INICIO.rumbo, inclinacion: INICIO.inclinacion };
  const LIM = { min: 50, max: Math.max(W, H) * 1.25 };
  function colocar() {
    orb.inclinacion = Math.min(1.45, Math.max(0.2, orb.inclinacion));
    orb.radio = Math.min(LIM.max, Math.max(LIM.min, orb.radio));
    objetivo.x = Math.min(W / 2, Math.max(-W / 2, objetivo.x)); objetivo.z = Math.min(H / 2, Math.max(-H / 2, objetivo.z));
    objetivo.y = altura(objetivo.x + W / 2, objetivo.z + H / 2);
    const r = orb.radio, a = orb.inclinacion;
    camara.position.set(objetivo.x + r * Math.cos(a) * Math.sin(orb.rumbo), objetivo.y + r * Math.sin(a), objetivo.z + r * Math.cos(a) * Math.cos(orb.rumbo));
    camara.lookAt(objetivo);
    // plano cercano según la distancia: de lejos, más precisión de profundidad (sin parpadeos entre capas del suelo)
    const cerca = Math.min(160, Math.max(2, orb.radio * 0.045)); if (Math.abs(camara.near - cerca) > 0.5) { camara.near = cerca; camara.updateProjectionMatrix(); }
    if (typeof recinto !== "undefined" && recinto) { const cerca = orb.radio < 1100; for (const o of recinto.detalle) o.visible = cerca; }   // detalle fino solo de cerca
    if (typeof bosque !== "undefined" && bosque) { const cerca = orb.radio < 900; for (const o of bosque.detalle) o.visible = cerca; }
    pedir(); if (typeof despertar === "function") despertar();
  }
  let anim = 0;
  function irA(obj, ms = 600) {
    const a = { radio: orb.radio, rumbo: orb.rumbo, inclinacion: orb.inclinacion, x: objetivo.x, z: objetivo.z }, t0 = performance.now(); cancelAnimationFrame(anim);
    const b = { ...a, ...obj };
    const paso = t => { const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3); orb.radio = a.radio + (b.radio - a.radio) * e; orb.rumbo = a.rumbo + (b.rumbo - a.rumbo) * e; orb.inclinacion = a.inclinacion + (b.inclinacion - a.inclinacion) * e; objetivo.x = a.x + (b.x - a.x) * e; objetivo.z = a.z + (b.z - a.z) * e; colocar(); if (k < 1) anim = requestAnimationFrame(paso); };
    anim = requestAnimationFrame(paso);
  }
  const punteros = new Map(); let gesto = null;
  const lienzo = renderer.domElement;
  lienzo.addEventListener("contextmenu", e => e.preventDefault());
  lienzo.addEventListener("pointerdown", e => {
    punteros.set(e.pointerId, [e.clientX, e.clientY]); cancelAnimationFrame(anim);
    gesto = { x: e.clientX, y: e.clientY, mover: e.button === 2 || e.shiftKey, movido: false };
    if (punteros.size === 2) { const [a, b] = [...punteros.values()]; gesto.pellizco = Math.hypot(a[0] - b[0], a[1] - b[1]); gesto.radio = orb.radio; }
  });
  lienzo.addEventListener("pointermove", e => {
    if (!punteros.has(e.pointerId)) return;
    const antes = punteros.get(e.pointerId); punteros.set(e.pointerId, [e.clientX, e.clientY]);
    if (!gesto) return;
    if (!gesto.movido && Math.abs(e.clientX - gesto.x) + Math.abs(e.clientY - gesto.y) > 4) { gesto.movido = true; try { lienzo.setPointerCapture(e.pointerId); } catch (_) {} }
    if (!gesto.movido) return;
    if (punteros.size === 2 && gesto.pellizco) { const [a, b] = [...punteros.values()]; orb.radio = gesto.radio * gesto.pellizco / Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])); colocar(); return; }
    const dx = e.clientX - antes[0], dy = e.clientY - antes[1];
    if (gesto.mover) {
      const k = orb.radio / lienzo.clientHeight * 1.3, s = Math.sin(orb.rumbo), c = Math.cos(orb.rumbo);
      objetivo.x += -c * dx * k - s * dy * k; objetivo.z += s * dx * k - c * dy * k;
    } else { orb.rumbo -= dx * 0.006; orb.inclinacion += dy * 0.004; }
    colocar();
  });
  const fin = e => { punteros.delete(e.pointerId); if (!punteros.size) setTimeout(() => { gesto = null; }, 0); };
  lienzo.addEventListener("pointerup", fin); lienzo.addEventListener("pointercancel", fin);
  lienzo.addEventListener("wheel", e => { e.preventDefault(); cancelAnimationFrame(anim); orb.radio *= Math.exp(e.deltaY * 0.0012); colocar(); }, { passive: false });

  /* ---------------- tarjetas para ubicarse ---------------- */
  const capa = document.createElement("div"); capa.className = "pl3d-lugares"; caja.appendChild(capa);
  const etiquetas = [];
  // nombres de barrio
  for (const b of modelo.etiquetasBarrio || []) {
    const d = document.createElement("div"); d.className = "pl3d-barrio" + (b.zona === "fuera" ? " pl3d-fuera" : ""); d.textContent = b.nombre; capa.appendChild(d);
    etiquetas.push({ el: d, v: new THREE.Vector3(X(b.x), altura(b.x, b.y) + 26, Z(b.y)), tipo: "barrio" });
  }
  if (real) { const g = (real.puertas.find(p => p.principal) || { p: real.jardinCentro }).p; const d = document.createElement("div"); d.className = "pl3d-barrio pl3d-real"; d.textContent = "Recinto Real"; capa.appendChild(d); etiquetas.push({ el: d, v: new THREE.Vector3(X(g[0]), real.altura + 44, Z(g[1])), tipo: "barrio" }); }
  // salidas de los caminos
  for (const s of modelo.salidas || []) {
    if (!s.punto) continue;
    const d = document.createElement("button"); d.type = "button"; d.className = "pl3d-salida"; d.innerHTML = `<b>${s.destino}</b><small>${s.nombre || ""}</small>`;
    d.addEventListener("click", ev => { ev.stopPropagation(); if (opciones.alPulsarSalida) opciones.alPulsarSalida(s); });
    capa.appendChild(d); etiquetas.push({ el: d, v: new THREE.Vector3(X(s.punto[0]), 18, Z(s.punto[1])), tipo: "salida" });
  }
  // lugares (los mismos que en el plano, con su Side)
  for (const l of opciones.lugares || []) {
    const b = document.createElement("button"); b.type = "button"; b.className = "pl3d-lugar" + (l.conocido ? " pl3d-conocido" : ""); b.innerHTML = l.icono || ""; b.title = l.nombre; b.setAttribute("aria-label", l.nombre);
    b.addEventListener("click", ev => { ev.stopPropagation(); if (opciones.alPulsarLugar) opciones.alPulsarLugar(l.id); });
    capa.appendChild(b);
    etiquetas.push({ el: b, v: new THREE.Vector3(X(l.x), altura(l.x, l.y) + (l.altura || 22), Z(l.y)), tipo: "lugar" });
  }
  const tmp = new THREE.Vector3();
  function colocarEtiquetas() {
    const w = lienzo.clientWidth, h = lienzo.clientHeight;
    for (const e of etiquetas) {
      tmp.copy(e.v).project(camara);
      const visible = tmp.z < 1 && Math.abs(tmp.x) < 1.08 && Math.abs(tmp.y) < 1.08;
      e.el.style.display = visible ? "" : "none";
      if (!visible) continue;
      const d = camara.position.distanceTo(e.v);
      let transform = `translate(${((tmp.x + 1) / 2 * w).toFixed(1)}px, ${((1 - tmp.y) / 2 * h).toFixed(1)}px)`;
      if (e.tipo === "barrio") { const k = Math.max(0.55, Math.min(1.25, 700 / d)); transform += ` translate(-50%, -50%) scale(${k.toFixed(2)})`; e.el.style.opacity = Math.max(0, Math.min(1, (2600 - d) / 900)).toFixed(2); }
      else if (e.tipo === "salida") transform += " translate(-50%, -50%)";
      e.el.style.transform = transform;
    }
  }
  const etiqueta = document.createElement("div"); etiqueta.className = "pl3d-etq"; etiqueta.hidden = true; caja.appendChild(etiqueta);
  capa.addEventListener("pointerover", e => { const b = e.target.closest(".pl3d-lugar"); if (!b) return; etiqueta.textContent = b.title; etiqueta.hidden = false; const r = b.getBoundingClientRect(), c = caja.getBoundingClientRect(); etiqueta.style.left = (r.left + r.width / 2 - c.left) + "px"; etiqueta.style.top = (r.top - c.top - 6) + "px"; });
  capa.addEventListener("pointerout", () => { etiqueta.hidden = true; });

  // rosa de los vientos que gira con la cámara
  const rosa = document.createElement("div"); rosa.className = "pl3d-rosa"; rosa.title = "Mirar al norte";
  rosa.innerHTML = opciones.rosa || `<svg viewBox="-50 -50 100 100"><circle r="30" fill="rgba(246,240,225,.88)" stroke="#5a4f40"/><path d="M0-42 6-6 0 0Z" fill="#2f2c36"/><path d="M0-42-6-6 0 0Z" fill="#6b5c48"/><path d="M0 42 6 6 0 0Z" fill="#6b5c48"/><path d="M0 42-6 6 0 0Z" fill="#2f2c36"/><text y="-44" text-anchor="middle" font-family="Almendra SC, Georgia, serif" font-size="12" fill="#2f2c36" stroke="#f6f0e1" stroke-width="2.6" paint-order="stroke">N</text></svg>`;
  rosa.addEventListener("click", () => irA({ rumbo: 0 }));
  caja.appendChild(rosa);

  // minimapa: el contorno de la ciudad y dónde está mirando la cámara
  const mini = document.createElement("canvas"); mini.className = "pl3d-mini"; mini.width = 220; mini.height = Math.round(220 * H / W); mini.title = "Pulsa para ir a ese punto";
  caja.appendChild(mini);
  const fondoMini = document.createElement("canvas"); fondoMini.width = mini.width; fondoMini.height = mini.height;
  {
    const g = fondoMini.getContext("2d"), k = mini.width / W;
    g.fillStyle = "#6684b2"; g.fillRect(0, 0, mini.width, mini.height);
    const trazo = (pts, cerrar) => { g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0] * k, q[1] * k) : g.moveTo(q[0] * k, q[1] * k)); if (cerrar) g.closePath(); };
    trazo(modelo.costa.tierra, true); g.fillStyle = esBosque ? "#cfcb94" : "#e9dcbc"; g.fill();
    if (esBosque) {   // el bosque en el minimapa: masa verde, claros, arroyo y senderos
      g.beginPath(); g.moveTo(0, 0); g.lineTo(W * k, 0); for (let x = W; x >= 0; x -= 20) g.lineTo(x * k, modelo.lindeY(x) * k); g.closePath(); g.fillStyle = "#5f7446"; g.fill();
      g.fillStyle = "#a6b07a"; for (const s of modelo.sitios) { trazo(s.claro, true); g.fill(); }
      if (modelo.arroyo) { g.strokeStyle = "#6f8fa8"; g.lineWidth = 2; trazo(modelo.arroyo.puntos); g.stroke(); }
      g.strokeStyle = "#e6d8b0"; g.lineWidth = 1.2; for (const c of modelo.senderos) { trazo(c.puntos); g.stroke(); }
    }
    if (modelo.tipo === "fosa") {   // Sepulkrad en el minimapa: la ciudad redonda y la fosa con su lodo
      const F = modelo.fosa, [fx, fy] = modelo.centro, disco = (r, c) => { g.beginPath(); g.arc(fx * k, fy * k, r * k, 0, Math.PI * 2); g.fillStyle = c; g.fill(); };
      g.fillStyle = "#c9c1ac"; g.fillRect(0, 0, mini.width, mini.height);
      disco(modelo.rCerco, "#b1a994"); F.terrazas.forEach((t, i) => disco(t.ext, ["#8d877c", "#7c766c", "#6c675f", "#5d5952"][i % 4])); disco(F.fondoR, "#4e7a2c"); disco(F.isla, "#3e3a3b"); disco(F.columna, "#e6dcc6");
    }
    if (modelo.tipo === "anillos") {   // Nigrastel en el minimapa: los anillos de murallas
      g.fillStyle = "#cdc3a4"; g.fillRect(0, 0, mini.width, mini.height);
      trazo(modelo.anillos[modelo.anillos.length - 1].curva, true); g.fillStyle = "#a69c88"; g.fill();
      g.strokeStyle = "#2a2426"; g.lineWidth = 1.4; for (const a of modelo.anillos) { trazo(a.curva, true); g.stroke(); }
      g.fillStyle = "#2a2426"; g.beginPath(); g.arc(modelo.centro[0] * k, modelo.centro[1] * k, 3, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = "#cdb995"; for (const c of modelo.celdas) if (c.zona === "ciudad" && c.manzana) { trazo(c.manzana, true); g.fill(); }
    if (real) { trazo(real.ladera, true); g.fillStyle = "#c9bc98"; g.fill(); trazo(real.poligono, true); g.fillStyle = "#a9b679"; g.fill(); g.strokeStyle = "#4a4552"; g.lineWidth = 1.5; g.stroke(); }
    g.strokeStyle = "#4a4552"; g.lineWidth = 1.2; for (const t of modelo.muralla) { trazo(t); g.stroke(); }
  }
  function pintarMini() {
    const g = mini.getContext("2d"), k = mini.width / W;
    g.drawImage(fondoMini, 0, 0);
    const cx = (objetivo.x + W / 2) * k, cz = (objetivo.z + H / 2) * k;
    const alcance = orb.radio * Math.cos(orb.inclinacion) * k * 0.9 + 14, ab = 0.55;
    const dirx = -Math.sin(orb.rumbo), dirz = -Math.cos(orb.rumbo);   // hacia dónde mira la cámara en el suelo
    const camx = cx - dirx * alcance * 0.6, camz = cz - dirz * alcance * 0.6;
    g.fillStyle = "rgba(47,44,54,.22)"; g.strokeStyle = "#2f2c36"; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(camx, camz);
    g.lineTo(camx + (dirx * Math.cos(ab) - dirz * Math.sin(ab)) * alcance * 1.5, camz + (dirz * Math.cos(ab) + dirx * Math.sin(ab)) * alcance * 1.5);
    g.lineTo(camx + (dirx * Math.cos(-ab) - dirz * Math.sin(-ab)) * alcance * 1.5, camz + (dirz * Math.cos(-ab) + dirx * Math.sin(-ab)) * alcance * 1.5);
    g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#8f5b2c"; g.beginPath(); g.arc(cx, cz, 3.2, 0, Math.PI * 2); g.fill();
  }
  mini.addEventListener("click", e => { const r = mini.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width * W - W / 2, z = (e.clientY - r.top) / r.height * H - H / 2; irA({ x, z }); });

  // selector de hora
  const horas = document.createElement("div"); horas.className = "pl3d-horas"; horas.setAttribute("role", "group"); horas.setAttribute("aria-label", "Hora del día");
  const botonesHora = Object.entries(HORAS).map(([k, h]) => { const b = document.createElement("button"); b.type = "button"; b.dataset.hora = k; b.textContent = h.nombre; b.addEventListener("click", () => ponerHora(k)); horas.appendChild(b); return b; });
  if (vida) {
    const b = document.createElement("button"); b.type = "button"; b.className = "pl3d-vida"; b.textContent = "Gente"; b.title = "Gente y carretas por las calles (se ven de cerca)"; b.setAttribute("aria-pressed", "true");
    b.addEventListener("click", () => { conVida = !conVida; b.setAttribute("aria-pressed", String(conVida)); despertar(); pedir(); });
    horas.appendChild(b);
  }
  caja.appendChild(horas);

  /* ---------------- dibujo bajo demanda ---------------- */
  let pedido = false, vivo = true, aLaVista = true, conVida = true, bucle = 0, ultimo = 0;
  // la gente solo de cerca; los animales (sobre todo las aves) también un poco más lejos
  const FAUNA_RADIO = 1800;
  function despierto() { return conVida && vivo && aLaVista && !document.hidden; }
  function quiereVida() { return !!vida && despierto() && orb.radio < VIDA_RADIO; }
  function quiereFauna() { return !!fauna && despierto() && orb.radio < FAUNA_RADIO; }
  function latido(t) {
    bucle = 0;
    const extras = [recinto, fosa3d].filter(Boolean), gente = quiereVida(), animales = quiereFauna();
    if (!gente && vida && vida.grupo.visible) { vida.grupo.visible = false; for (const x of extras) x.grupo.visible = false; pedir(); }
    if (!gente && !animales) return;
    if (gente && !vida.grupo.visible) { vida.grupo.visible = true; for (const x of extras) x.grupo.visible = true; ultimo = t; }
    if (!ultimo) ultimo = t;
    if (t - ultimo >= 50) { const dt = Math.min(0.2, (t - ultimo) / 1000); if (gente) { vida.actualizar(dt); for (const x of extras) x.actualizar(dt); } if (animales) fauna.actualizar(dt); ultimo = t; dibujar(); }
    bucle = requestAnimationFrame(latido);
  }
  function despertar() { if (!bucle && vivo) bucle = requestAnimationFrame(latido); }
  const io = new IntersectionObserver(es => { aLaVista = es.some(e => e.isIntersecting); despertar(); }); io.observe(caja);
  const alCambiarVisibilidad = () => despertar(); document.addEventListener("visibilitychange", alCambiarVisibilidad);
  function tamano() {
    const w = caja.clientWidth, h = caja.clientHeight; if (!w || !h) return;
    const pr = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1.3e6 / Math.max(1, w * h)));
    renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
    lienzo.style.width = "100%"; lienzo.style.height = "100%";
    camara.aspect = w / h; camara.updateProjectionMatrix(); pedir();
  }
  function dibujar() { renderer.render(escena, camara); colocarEtiquetas(); rosa.style.transform = `rotate(${(orb.rumbo * 180 / Math.PI).toFixed(1)}deg)`; pintarMini(); }
  function pedir() { if (pedido || !vivo) return; pedido = true; requestAnimationFrame(() => { pedido = false; if (vivo) dibujar(); }); }
  const ro = new ResizeObserver(tamano); ro.observe(caja);
  ponerHora("mediodia");
  tamano(); colocar();
  dibujar();   // primer dibujo aunque la pestaña esté oculta

  return {
    destruir() { vivo = false; cancelAnimationFrame(anim); cancelAnimationFrame(bucle); io.disconnect(); document.removeEventListener("visibilitychange", alCambiarVisibilidad); ro.disconnect(); renderer.dispose(); escena.traverse(o => { if (o.geometry) o.geometry.dispose(); }); [lienzo, capa, etiqueta, rosa, mini, horas].forEach(n => n.remove()); },
    acercar(f) { irA({ radio: orb.radio / f }, 280); },
    inicio() { irA({ radio: INICIO.radio, rumbo: INICIO.rumbo, inclinacion: INICIO.inclinacion, x: INICIO.x, z: INICIO.z }); },
    hora: ponerHora,
    medir() { const gl = renderer.getContext(); const t0 = performance.now(); renderer.render(escena, camara); gl.finish(); return performance.now() - t0; },
    triangulos() { let n = 0; escena.traverse(o => { if (o.isMesh && o.geometry) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); }); return Math.round(n); },
    vista(r, rumbo, incl) { if (r) orb.radio = r; if (rumbo != null) orb.rumbo = rumbo; if (incl != null) orb.inclinacion = incl; colocar(); dibujar(); },
    centrar(x, y) { objetivo.set(X(x), 0, Z(y)); colocar(); dibujar(); },
    escena: () => escena,
    recinto: () => (recinto ? { ...recinto.cuantos(), visible: recinto.grupo.visible } : null),
    vida: () => (vida ? { ...vida.cuantos(), visible: vida.grupo.visible } : null)
  };
}
