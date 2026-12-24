/* =============================================================================
   LOS CORRALES EN 2.5D (los monta js/salas3d/motor.js desde corrales.html)
   Seis biomas como maquetas, uno por corral: aviario, bosque, madriguera, ciénaga, cámara de hielo y cubil. Los de exterior tienen
   el cielo de la hora y el clima detrás; los cerrados, sus paredes de tierra, hielo o roca.
   Las criaturas son sprites (assets/criaturas/<id>.png, dibujados por tools/criaturas_sprites.py a partir de cada carta): una por
   cada copia libre que tienes, en manadas por el corral. Las excepcionales (dragones, el kraken, el behemoth...) tienen su sección al
   fondo de cada bioma, con tantos huecos como copias puede tener un jugador; los vacíos muestran la silueta de lo que falta.
   Con una cría en marcha se ve la pareja junto al nido y lo que pasa en cada fase: corazones, huevo, la cría y chispas cuando está
   lista. Si el corral descansa, se ven las «zzz».
   Datos que le pasa js/corrales.js con api.datos(): { habitat, especies: [{ carta, nombre, n (copias libres), lim (máximo por
   jugador), estado: "lista"|"tengo"|"no", titulo }], cria: { carta, fase (0-3), titulo } | null, descanso }.
============================================================================= */
import { PIEZAS } from "./salas.js?v=20271373";

const { planta } = PIEZAS;

/* ---------------------------------------------------------------- texturas propias de los biomas */
function texturas(c) {
  const T = c.T, cache = texturas.cache || (texturas.cache = new Map());
  const hacer = (clave, w, h, pintor, rep) => {
    if (!cache.has(clave)) { const [lz, k] = c.lienzo(w, h); pintor(k, w, h); cache.set(clave, c.textura(lz, rep)); }
    return cache.get(clave);
  };
  const ruido = (k, w, h, base, cols, n, semilla) => {
    let s = semilla; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    k.fillStyle = base; k.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { k.fillStyle = cols[Math.floor(r() * cols.length)]; k.fillRect(Math.floor(r() * w), Math.floor(r() * h), 1 + Math.floor(r() * 2), 1); }
  };
  return {
    cesped: () => hacer("cesped", 96, 96, (k, w, h) => {
      ruido(k, w, h, "#4f7a3a", ["#5a8642", "#466e34", "#62904a", "#3e6430", "#557f3e"], 2600, 11);
      let s = 97; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 70; i++) { k.fillStyle = r() < 0.5 ? "#6e9e4e" : "#3a5c2c"; k.fillRect(Math.floor(r() * w), Math.floor(r() * h), 1, 2 + Math.floor(r() * 2)); }
      for (let i = 0; i < 6; i++) { k.fillStyle = ["#e8e0a0", "#f0a0c0", "#ffffff"][i % 3]; k.fillRect(Math.floor(r() * w), Math.floor(r() * h), 1, 1); }
    }, [7, 4]),
    pena: () => hacer("pena", 64, 64, (k, w, h) => {
      ruido(k, w, h, "#8a8494", ["#96909e", "#7a7484", "#a29caa", "#6e6878"], 1400, 71);
      let s = 13; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      k.fillStyle = "#5a5464"; for (let i = 0; i < 14; i++) { let x = Math.floor(r() * w), y = Math.floor(r() * h); for (let j = 0; j < 5; j++) { k.fillRect(x, y, 1, 1); x += r() < 0.5 ? 1 : 0; y += 1; } }
      k.fillStyle = "#6a8a4a"; for (let i = 0; i < 30; i++) k.fillRect(Math.floor(r() * w), Math.floor(r() * h), 2, 1);
    }),
    barro: () => hacer("barro", 96, 96, (k, w, h) => ruido(k, w, h, "#4a5632", ["#56643a", "#3e4a2a", "#646a3c", "#36402a", "#52603a"], 2400, 23), [7, 4]),
    tierra: () => T.tierra([7, 4]),
    tierraPared: () => hacer("tierraPared", 64, 64, (k, w, h) => {
      ruido(k, w, h, "#5a4030", ["#6a4c38", "#4a3426", "#7a5a40", "#3a2a1e"], 900, 31);
      for (let i = 0; i < 8; i++) { k.fillStyle = "#8a8070"; k.fillRect((i * 29) % 60, (i * 17) % 60, 3, 2); }
    }, [5, 2]),
    hielo: () => hacer("hielo", 64, 64, (k, w, h) => {
      ruido(k, w, h, "#8ab8d8", ["#a5cce6", "#7aa8c8", "#c8e4f4", "#6a98b8"], 600, 41);
      k.fillStyle = "rgba(255,255,255,.5)"; for (let i = 0; i < 10; i++) k.fillRect((i * 13) % 60, (i * 31) % 60, 6, 1);
    }, [5, 2]),
    nieve: () => hacer("nieve", 64, 64, (k, w, h) => ruido(k, w, h, "#dde8f0", ["#c8d8e6", "#eef4fa", "#b8cadc"], 500, 43), [7, 4]),
    roca: () => hacer("roca", 64, 64, (k, w, h) => {
      ruido(k, w, h, "#4e4246", ["#5e5054", "#3c3236", "#6a5a5e", "#2e2428"], 900, 51);
      k.fillStyle = "#1a1416"; for (let i = 0; i < 12; i++) k.fillRect((i * 23) % 60, (i * 37) % 60, 5, 1);
    }, [5, 2]),
    ceniza: () => hacer("ceniza", 64, 64, (k, w, h) => ruido(k, w, h, "#4a4246", ["#5a5054", "#3a3236", "#6a5a50", "#7a4a3a"], 800, 53), [7, 4]),
    paja: () => hacer("paja", 32, 32, (k, w, h) => { ruido(k, w, h, "#c9a14a", ["#b08a38", "#e0c070", "#8a6a2a"], 260, 61); }),
    agua: () => {
      if (!cache.has("agua")) { const [lz, k] = c.lienzo(32, 32); const t = c.textura(lz, [6, 3]), t2 = c.textura(lz, [0.45, 0.45]); cache.set("agua", { lz, k, t, t2 }); }
      return cache.get("agua");
    },
    lava: () => {
      if (!cache.has("lava")) { const [lz, k] = c.lienzo(32, 32); const t = c.textura(lz, [12, 1]), t2 = c.textura(lz, [0.45, 0.45]); cache.set("lava", { lz, k, t, t2 }); }
      return cache.get("lava");
    },
    corazon: () => hacer("corazon", 9, 8, k => { k.fillStyle = "#ff7ac0"; [[1, 0, 3, 1], [5, 0, 3, 1], [0, 1, 9, 3], [1, 4, 7, 1], [2, 5, 5, 1], [3, 6, 3, 1], [4, 7, 1, 1]].forEach(([x, y, w, h]) => k.fillRect(x, y, w, h)); k.fillStyle = "#ffd0e8"; k.fillRect(1, 1, 2, 1); }),
    chispa: () => hacer("chispa", 7, 7, k => { k.fillStyle = "#fff1b0"; k.fillRect(3, 0, 1, 7); k.fillRect(0, 3, 7, 1); k.fillRect(2, 2, 3, 3); }),
    zeta: () => hacer("zeta", 8, 8, k => { k.fillStyle = "#cfe3ff"; k.fillRect(0, 0, 8, 2); k.fillRect(5, 2, 2, 2); k.fillRect(3, 4, 2, 2); k.fillRect(1, 6, 2, 1); k.fillRect(0, 6, 8, 2); })
  };
}

/* ---------------------------------------------------------------- el escenario
   Nada de cajas: en los de exterior el suelo se sale del encuadre por todos lados y al fondo hay un telón pintado (cielo con la hora
   y el clima, y capas de paisaje); en las cuevas, una pared de roca irregular en forma de cuenco que se cierra por los lados. */
const FASES_CIELO = { noche: ["#0b1030", "#1a2250", "#2a3060"], amanecer: ["#6b5b95", "#e88f6a", "#f6c177"], dia: ["#4f9ee6", "#8cc6ee", "#c8e6f8"], atardecer: ["#3b3a78", "#c9703a", "#f2a65a"] };
const LUZ_FASE = { noche: 0.42, amanecer: 0.8, dia: 1, atardecer: 0.72 };
const ondas = (x, s = 0) => Math.sin(x * 0.9 + s) * 0.5 + Math.sin(x * 2.3 + s * 1.7) * 0.3 + Math.sin(x * 5.1 + s * 0.3) * 0.2;
const diente = (x, p) => 1 - Math.abs(((((x % p) + p) % p) / p) * 2 - 1);
// Un color del paisaje con la luz de la hora: de noche tira a azul oscuro
function tinta(hex, f) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const m = (v, o) => Math.round(v * f + o * (1 - f));
  return `rgb(${m(r, 14)},${m(g, 18)},${m(b, 48)})`;
}
// Una textura de la caché con otra repetición (para superficies grandes o con UV en metros)
function repetida(c, tex, rx, ry) {
  const cache = repetida.cache || (repetida.cache = new Map()), k = tex.uuid + rx + "x" + ry;
  if (!cache.has(k)) { const t = tex.clone(); t.wrapS = t.wrapT = c.THREE.RepeatWrapping; t.repeat.set(rx, ry); t.needsUpdate = true; cache.set(k, t); }
  return cache.get(k);
}

/* El suelo de los de exterior, mucho más grande que el encuadre, y el sol */
function suelo(c, tex) {
  c.plano(46, 21, c.L(repetida(c, tex, 23, 10.5)), 0, 0, -0.8, 0, -Math.PI / 2).receiveShadow = true;
  c.foco(0xfff0d0, 38, 16, 0.9, 1.5, 8, 2.5, 0, 0, -0.5, true);
}

/* El telón del fondo: un lienzo de 384 x 60 px a 10 m de la cámara. pintor(k, W, suelo, st, f, t) pinta el paisaje encima del cielo */
function telon(c, pintor) {
  const W = 384, H = 60, BASE = 56;                       // BASE: la fila que toca el suelo
  const [lz, k] = c.lienzo(W, H), tex = c.textura(lz);
  const m = c.plano(36, 5.6, new c.THREE.MeshBasicMaterial({ map: tex }), 0, 2.4, -10);
  m.material.toneMapped = false;
  const pintar = t => {
    const st = window.Cielo ? window.Cielo.estado() : { fase: "dia", clima: "despejado", hora: 12 };
    const f = LUZ_FASE[st.fase] || 1, [a, mid, b] = FASES_CIELO[st.fase] || FASES_CIELO.dia;
    // Cielo en bandas
    for (let y = 0; y < BASE; y++) { const u = y / BASE; k.fillStyle = u < 0.3 ? a : u < 0.62 ? mid : b; k.fillRect(0, y, W, 1); }
    if (st.fase === "noche") { k.fillStyle = "#fff"; for (let i = 0; i < 40; i++) if ((Math.floor(t * 0.7) + i) % 5) k.fillRect((i * 97) % W, (i * 31) % 26, 1, 1); }
    else { k.fillStyle = st.fase === "dia" ? "#fff6d0" : "#ffd08a"; k.fillRect(300, 10, 8, 8); k.fillRect(299, 11, 10, 6); }
    if (st.fase === "noche") { k.fillStyle = "#e8ecf8"; k.fillRect(60, 8, 6, 6); k.fillStyle = a; k.fillRect(62, 7, 5, 5); }
    const nubes = { nublado: 7, lluvia: 8, tormenta: 9, niebla: 5, nieve: 7 }[st.clima] || 3;
    k.fillStyle = st.clima === "tormenta" ? "#4a4f62" : tinta("#eef2fa", f);
    for (let i = 0; i < nubes; i++) { const x = Math.round((i * 61 + t * 1.2) % (W + 60)) - 40, y = 4 + (i * 7) % 20; k.fillRect(x, y, 26, 3); k.fillRect(x + 5, y - 2, 13, 2); k.fillRect(x + 3, y + 3, 18, 1); }
    pintor(k, W, BASE, st, f, t);
    k.fillStyle = "#000"; k.fillRect(0, BASE, W, H - BASE);
    tex.needsUpdate = true;
  };
  pintar(0);
  let desde = 0;
  c.animar((dt, t) => { if (t - desde > 1.5) { desde = t; pintar(t); } });
}
// Mezcla dos colores #rrggbb (t = 0 el primero, 1 el segundo)
function mezcla(a, b, t) {
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
  const c = (sh) => Math.round(((x >> sh) & 255) * (1 - t) + ((y >> sh) & 255) * t);
  return "#" + ((c(16) << 16) | (c(8) << 8) | c(0)).toString(16).padStart(6, "0");
}
const cielo = st => (FASES_CIELO[st.fase] || FASES_CIELO.dia)[2];
// Una capa de silueta: alto(x) en píxeles sobre la base
function capa(k, W, base, color, alto) { k.fillStyle = color; for (let x = 0; x < W; x++) { const h = Math.max(0, Math.round(alto(x))); k.fillRect(x, base - h, 1, h); } }
// Una cordillera: picos [x, alto, pendiente]; la ladera izquierda de cada pico, iluminada; la derecha, en sombra; nieve en las cumbres
function cordillera(k, W, B, picos, luz, sombra, nieve, linea) {
  for (let x = 0; x < W; x++) {
    let h = 0, p = null;
    picos.forEach((q, i) => { const v = q[1] - Math.abs(x - q[0]) * q[2] + ondas(x * 0.35, i) * 0.9; if (v > h) { h = v; p = q; } });
    if (!p) continue;
    const H = Math.round(h), lit = x < p[0];
    k.fillStyle = lit ? luz : sombra; k.fillRect(x, B - H, 1, H);
    if (nieve && H > linea) { const n = Math.round((H - linea) * 0.7 + ondas(x * 0.8, 3)); k.fillStyle = lit ? nieve[0] : nieve[1]; k.fillRect(x, B - H, 1, Math.max(1, n)); }
  }
}
// Una fila de abetos, cada uno con su lado en sombra
function abetos(k, B, lista, luz, sombra) {
  lista.forEach(([x, h, w]) => {
    for (let r = 0; r < h; r++) {
      const anch = Math.max(1, Math.round((r / h) * w * (0.75 + 0.25 * ((r % 4) / 3))));
      k.fillStyle = luz; k.fillRect(Math.round(x - anch / 2), B - h + r, Math.ceil(anch / 2), 1);
      k.fillStyle = sombra; k.fillRect(Math.round(x), B - h + r, Math.ceil(anch / 2), 1);
    }
  });
}
const fila = (n, paso, desde, alto, var_, ancho, sem) => Array.from({ length: n }, (_, i) => [desde + i * paso + ondas(i, sem) * paso * 0.3, alto + ondas(i * 1.7, sem + 2) * var_, ancho]);
const PAISAJES = {
  montana: (k, W, B, st, f) => {
    const neb = cielo(st);
    const T = (hex, bruma) => tinta(mezcla(hex, neb, bruma), f);
    cordillera(k, W, B, [[18, 34, 0.9], [74, 27, 1.0], [128, 39, 0.8], [186, 30, 1.1], [238, 41, 0.85], [296, 31, 0.95], [348, 37, 0.9], [398, 29, 1]],
      T("#a6aec8", 0.45), T("#7c84a2", 0.45), [T("#ffffff", 0.2), T("#c8d0e4", 0.2)], 27);
    cordillera(k, W, B, [[44, 22, 0.7], [110, 18, 0.8], [170, 24, 0.65], [262, 20, 0.75], [330, 23, 0.7]], T("#6e7aa0", 0.15), T("#525c80", 0.15), null, 99);
    capa(k, W, B, T("#5f8a58", 0.12), x => 9 + ondas(x * 0.035, 3) * 3.5);
    abetos(k, B - 5 - 1, fila(26, 15, 3, 5, 2, 4, 3).map(([x, h, w]) => [x, h + Math.max(0, ondas(x * 0.035, 3) * 3.5), w]), T("#3e6a3a", 0.08), T("#2e5430", 0.08));
    capa(k, W, B, T("#4c7a40", 0), x => 3.5 + ondas(x * 0.09, 7) * 1.2);
  },
  bosque: (k, W, B, st, f) => {
    const neb = cielo(st);
    const T = (hex, bruma) => tinta(mezcla(hex, neb, bruma), f);
    capa(k, W, B, T("#4a6a6a", 0.5), x => 14 + ondas(x * 0.02, 2) * 6);
    abetos(k, B - 10, fila(34, 12, -4, 15, 5, 9, 1), T("#3e6058", 0.4), T("#304e48", 0.4));
    abetos(k, B - 4, fila(26, 16, 2, 20, 6, 12, 4), T("#2e5440", 0.2), T("#22443a", 0.2));
    abetos(k, B, fila(19, 22, -6, 26, 6, 16, 7), T("#24482e", 0), T("#1a3824", 0));
  },
  cienaga: (k, W, B, st, f) => {
    const neb = cielo(st);
    const T = (hex, bruma) => tinta(mezcla(hex, neb, bruma), f);
    capa(k, W, B, T("#6a8478", 0.55), x => 13 + ondas(x * 0.02, 4) * 5);
    k.globalAlpha = 0.45; k.fillStyle = T("#dce6e6", 0.3); k.fillRect(0, B - 14, W, 6); k.globalAlpha = 1;
    k.fillStyle = T("#3a4a42", 0.3);
    for (let i = 0; i < 12; i++) {
      const x = (i * 34 + 9) % W, h = 13 + (i * 7) % 11;
      k.fillRect(x, B - h, 2, h); k.fillRect(x - 4, B - h + 3, 4, 1); k.fillRect(x - 5, B - h + 2, 1, 1); k.fillRect(x + 2, B - h + 6, 5, 1); k.fillRect(x + 6, B - h + 5, 1, 1); k.fillRect(x - 3, B - h + 9, 3, 1);
    }
    capa(k, W, B, T("#4a6248", 0.15), x => 6 + ondas(x * 0.05, 2) * 2);
    k.fillStyle = T("#5a7a3a", 0.05);
    for (let x = 0; x < W; x += 2) { const h = 3 + Math.round((ondas(x * 0.6, 1) + 1) * 2.5); k.fillRect(x, B - h, 1, h); }
    k.globalAlpha = 0.3; k.fillStyle = T("#dce6e6", 0.2); k.fillRect(0, B - 6, W, 4); k.globalAlpha = 1;
  }
};

/* La cueva: suelo grande y una pared de roca abollada que se curva hacia delante por los lados (sin esquinas ni techo) */
function cueva(c, o) {
  const { THREE } = c, s = o.semilla || 1, z0 = o.z0 || -5.2, alto = 7.2, bulto = o.bulto || 0.34;
  c.plano(40, 19, c.L(repetida(c, o.suelo, 20, 9.5)), 0, 0, -0.6, 0, -Math.PI / 2).receiveShadow = true;
  const geo = new THREE.PlaneGeometry(1, 1, 64, 18), pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) + 0.5, v = pos.getY(i) + 0.5;
    const x = -15 + 30 * u, y = -0.4 + alto * v, lado = Math.max(0, Math.abs(x) - 6.4);
    const z = z0 + lado * lado * 0.3 + ondas(x * 0.7, s) * bulto * (0.5 + v) + ondas(y * 1.4 + x * 0.25, s + 5) * bulto * 0.7 + v * v * 0.9;
    pos.setXYZ(i, x, y, z); uv.setXY(i, x / 2.6, y / 2.6);
  }
  geo.computeVertexNormals();
  const pared = new THREE.Mesh(geo, c.L(repetida(c, o.pared, 1, 1), { flatShading: true, side: THREE.DoubleSide }));
  pared.receiveShadow = true; c.add(pared);
  // Rocas en primer plano, en las esquinas de abajo
  [[-7.4, 4.9, 1.3], [-6.2, 5.6, 0.8], [7.5, 4.8, 1.4], [6.4, 5.7, 0.7]].forEach(([x, z, r], i) => {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), c.L(repetida(c, o.pared, 1, 1), { flatShading: true }));
    m.position.set(x, r * 0.35, z); m.rotation.set(i, i * 2, 0); m.scale.y = 0.8; c.add(m);
  });
  c.fondo(o.fondo || 0x050304);
}

/* Una meseta de borde irregular (plataformas de las secciones): tapa plana arriba y costados de roca */
function meseta(c, x, z, rx, rz, h, tapa, costado, semilla = 1) {
  const { THREE } = c, forma = new THREE.Shape();
  for (let i = 0; i <= 22; i++) {
    const a = (i % 22) / 22 * Math.PI * 2, r = 1 + ondas(i * 0.8, semilla) * 0.2;
    const px = Math.cos(a) * rx * r, py = Math.sin(a) * rz * r;
    i ? forma.lineTo(px, py) : forma.moveTo(px, py);
  }
  const geo = new THREE.ExtrudeGeometry(forma, { depth: Math.max(0.02, h - 0.05), bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.07, bevelSegments: 1, steps: 1 });
  const m = new THREE.Mesh(geo, [tapa, costado]);
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0, z); m.castShadow = true; m.receiveShadow = true; c.add(m);
  return m;
}
/* Una mancha plana de forma libre en el suelo (tierra, agua, hielo) */
function mancha(c, x, z, rx, rz, mat, semilla = 1, y = 0.012) {
  const { THREE } = c, forma = new THREE.Shape();
  for (let i = 0; i <= 26; i++) {
    const a = (i % 26) / 26 * Math.PI * 2, r = 1 + ondas(i * 0.7, semilla) * 0.16;
    const px = Math.cos(a) * rx * r, py = Math.sin(a) * rz * r;
    i ? forma.lineTo(px, py) : forma.moveTo(px, py);
  }
  const m = new THREE.Mesh(new THREE.ShapeGeometry(forma), mat);
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; c.add(m);
  return m;
}
function mata(c, x, z, r = 0.45, col = 0x3f7a3a) {
  const m = new c.THREE.Mesh(new c.THREE.DodecahedronGeometry(r, 0), new c.THREE.MeshLambertMaterial({ color: col, flatShading: true }));
  m.position.set(x, r * 0.45, z); m.scale.y = 0.7; m.castShadow = true; c.add(m); return m;
}

function arbol(c, x, z, alto = 3.2, copa = 0x2f5a34) {
  const tronco = c.cilindro(0.16, 0.22, alto * 0.45, 6, c.color(0x5a3d28), x, 0, z);
  [[0.45, 1.1], [0.62, 0.85], [0.8, 0.6]].forEach(([h, r]) => {
    const cono = new c.THREE.Mesh(new c.THREE.ConeGeometry(r * alto * 0.38, alto * 0.42, 7), c.color(copa));
    cono.position.set(x, alto * h + alto * 0.21, z); cono.castShadow = true; c.add(cono);
  });
  return tronco;
}
function roca(c, x, z, r = 0.4, col = 0x6e6a78) {
  const m = new c.THREE.Mesh(new c.THREE.DodecahedronGeometry(r, 0), c.color(col));
  m.position.set(x, r * 0.55, z); m.scale.y = 0.65; m.castShadow = true; m.receiveShadow = true; c.add(m); return m;
}
function nido(c, x, z, r = 0.55, col) {
  const tx = texturas(c);
  const m = c.cilindro(r, r * 0.8, 0.18, 12, col ? c.color(col) : c.L(tx.paja()), x, 0, z);
  c.cilindro(r * 0.7, r * 0.7, 0.02, 12, c.color(0x6b4a2a), x, 0.17, z);
  return m;
}

/* ---------------------------------------------------------------- las criaturas: se rehacen cada vez que llegan datos */
// Alto del sprite en la maqueta (unidades de la sala). Las de 64 px son las excepcionales de cada corral.
const ALTO = {
  rata: 0.55, "cubo-gelatinoso": 0.8, "perro-sabio": 0.8, "cuervo-del-augurio": 0.62, "halcon-linire": 0.62, kobold: 0.95, cocatriz: 0.8,
  "sapo-beluto": 0.95, basilisco: 1.0, dragarto: 0.95, protodraco: 1.0, "colmillo-gris": 1.0, lobo: 1.2, "felino-veloz-mistico": 1.1,
  kirin: 1.25, unicornio: 1.25, kelpie: 1.2, pegaso: 1.3, hipogrifo: 1.25, "manta-del-cielo": 1.0,
  guillotina: 1.7, manticora: 1.8, behemoth: 2.5, grifo: 1.75, guiverno: 1.85, zraith: 2.4, fenix: 2.0,
  draco: 2.1, "dragon-de-magma": 1.9, "dragon-dorado": 1.9, "dragon-ancestral": 2.8, "mamut-gelido": 2.2, hidra: 2.0, kraken: 2.4, leviatan: 2.6
};
const VUELAN = new Set(["manta-del-cielo"]);
const POSADAS = new Set(["cuervo-del-augurio", "halcon-linire"]);
const hash = (t, k = 0) => { let h = 2166136261 ^ k; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return ((h >>> 0) % 1000) / 1000; };

/* conf: { area: [x0, x1, z0, z1], evitar: [[x, z, r]], perchas: [[x, y, z, ancho]], pareja: [{ x, z }, { x, z }],
           seccion: [{ carta, x, y, z, ancho, agua }], cama(x, y, z, r) -> malla }
   Cada copia libre es una criatura: en su manada por el corral, o en su hueco de la sección de excepcionales. La sección tiene tantos
   huecos como copias puede tener un jugador de esa criatura; los vacíos muestran la silueta de lo que falta. */
function criaturas(c, habitat, conf) {
  const { THREE } = c, tx = texturas(c);
  const capa = c.grupo(0, 0, 0);
  let vivas = [];
  const sombraMat = new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.32, depthWrite: false });
  // El PNG de cada criatura; si falta, el genérico
  const cargador = new THREE.TextureLoader(), texs = criaturas.texs || (criaturas.texs = new Map());
  const textura = carta => {
    const url = c.base + "assets/criaturas/" + encodeURIComponent(carta) + ".png";
    if (texs.has(url)) return texs.get(url);
    const t = cargador.load(url, undefined, undefined, () => cargador.load(c.base + "assets/criaturas/generica.png", g => { t.image = g.image; t.needsUpdate = true; }));
    t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    texs.set(url, t); return t;
  };
  // La silueta clara de una criatura, para los huecos vacíos de la sección
  const siluetas = new Map();
  const silueta = carta => {
    if (siluetas.has(carta)) return siluetas.get(carta);
    const [lz, k] = c.lienzo(64, 64), t = c.textura(lz);
    const pintar = img => { k.clearRect(0, 0, 64, 64); k.drawImage(img, 0, 64 - img.height * 64 / img.width, 64, img.height * 64 / img.width); k.globalCompositeOperation = "source-in"; k.fillStyle = conf.silueta || "#e8eef8"; k.fillRect(0, 0, 64, 64); k.globalCompositeOperation = "source-over"; t.needsUpdate = true; };
    const base = textura(carta);
    if (base.image && base.image.width) pintar(base.image);
    else cargador.load(c.base + "assets/criaturas/" + encodeURIComponent(carta) + ".png", g => pintar(g.image), undefined, () => cargador.load(c.base + "assets/criaturas/generica.png", g => pintar(g.image)));
    siluetas.set(carta, t); return t;
  };
  const enSeccion = new Map((conf.seccion || []).map(g => [g.carta, g]));
  const sombra = (x, y, z, r) => {
    const s = new THREE.Mesh(new THREE.CircleGeometry(r, 12), sombraMat); s.userData.compartido = true;
    s.rotation.x = -Math.PI / 2; s.scale.y = 0.5; s.position.set(x, y + 0.015, z); capa.add(s);
    vivas.push({ raiz: s, efecto: "fija" });
  };
  // Una criatura (o su silueta, si fantasma)
  const bicho = (carta, p, opc = {}) => {
    const alto = (ALTO[carta] || 1) * (opc.escala || 1);
    const g = c.grupo(p.x, p.y || 0, p.z, null);
    const mat = opc.fantasma
      ? new THREE.MeshBasicMaterial({ map: silueta(carta), transparent: true, opacity: conf.silueta ? 0.4 : 0.32, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })
      : new THREE.MeshBasicMaterial({ map: textura(carta), alphaTest: 0.5, side: THREE.DoubleSide, color: 0xf4e8dc, toneMapped: false });
    const malla = new THREE.Mesh(new THREE.PlaneGeometry(alto, alto), mat);
    malla.position.y = alto / 2; if (opc.volteo) malla.scale.x = -1;
    g.add(malla);
    c.zona(g, null, opc.titulo || carta);
    capa.add(g);
    if (!opc.fantasma && !opc.volando && !(opc.sinSombra)) sombra(p.x, p.y || 0, p.z, alto * 0.3);
    const v = { raiz: g, malla, estado: opc.estado, f: hash(carta + p.x + p.z) * 6.28, x: p.x, y: p.y || 0, z: p.z, alto, vaga: opc.vaga || 0, volando: opc.volando, volteo: !!opc.volteo, fantasma: opc.fantasma };
    vivas.push(v);
    return v;
  };
  const efecto = (tex, w, x, y, z, tipo, f) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * tex.image.height / tex.image.width), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.4, toneMapped: false, depthWrite: false }));
    m.position.set(x, y, z); m.renderOrder = 5; capa.add(m);
    vivas.push({ raiz: m, efecto: tipo, f, x, y, z });
  };
  const mira = o => { o.rotation.y = Math.atan2(-o.position.x, 15.4 - o.position.z); };     // mirando a la cámara

  // Los puntos del suelo donde pueden estar las manadas
  const [ax0, ax1, az0, az1] = conf.area;
  const puntos = [];
  for (let z = az0, fila = 0; z <= az1 + 1e-6; z += 0.5, fila++) for (let x = ax0 + (fila % 2) * 0.3; x <= ax1 + 1e-6; x += 0.62) {
    if ((conf.evitar || []).some(([ex, ez, r]) => Math.hypot(x - ex, (z - ez) * 1.3) < r)) continue;
    puntos.push({ x, z });
  }
  const perchas = [];
  (conf.perchas || []).forEach(([px, py, pz, w]) => { const n = Math.max(1, Math.floor((w - 0.3) / 0.5)); for (let i = 0; i < n; i++) perchas.push({ x: px - (n - 1) * 0.25 + i * 0.5, y: py + 0.05, z: pz }); });

  c.alDatos(d => {
    if (d.habitat !== habitat) return;
    vivas.forEach(v => c.soltar(v.raiz)); vivas = [];
    const especies = d.especies || [];
    const enCria = d.cria ? d.cria.carta : null;
    // 1. La sección de excepcionales: un hueco por cada copia que puede tener un jugador
    especies.filter(e => enSeccion.has(e.carta)).forEach(e => {
      const g = enSeccion.get(e.carta), L = Math.max(1, e.lim || 1);
      const criando = enCria === e.carta ? 2 : 0;
      for (let i = 0; i < L; i++) {
        const x = L === 1 ? g.x : g.x - g.ancho / 2 + g.ancho * (i + 0.5) / L;
        const z = g.z + (L > 1 ? (i % 2 ? 0.32 : -0.12) : 0), y = g.y || 0;
        if (!g.agua && conf.cama) { const cm = conf.cama(x, y, z, (ALTO[e.carta] || 2) * 0.32); capa.add(cm); vivas.push({ raiz: cm, efecto: "fija" }); }
        if (g.agua) { const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.7, 16), new THREE.MeshBasicMaterial({ color: 0x9ad0c8, transparent: true, opacity: 0.45, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.06, z + 0.1); capa.add(ring); vivas.push({ raiz: ring, efecto: "onda", f: i, x, y: 0.06, z }); }
        const pos = { x, y: y + (g.agua ? -0.55 : 0), z }, escala = 1.15;
        if (i < e.n) bicho(e.carta, pos, { estado: e.estado, titulo: e.titulo, escala, volteo: x > 0.3 ? hash(e.carta, i) < 0.75 : hash(e.carta, i) < 0.25, sinSombra: g.agua });
        else if (i < e.n + criando) bicho(e.carta, pos, { fantasma: true, escala, titulo: `${e.nombre}: está en el nido, criando`, volteo: x > 0.3 });
        else bicho(e.carta, pos, { fantasma: true, escala, titulo: `${e.nombre}: hueco libre (${e.n} de ${L})`, volteo: x > 0.3 });
      }
    });
    // 2. Las manadas: cada especie junta, repartidas por el corral (siempre igual para los mismos datos)
    const libres = puntos.slice(), libresPercha = perchas.slice(), puestas = [];
    especies.filter(e => !enSeccion.has(e.carta) && e.n > 0).forEach(e => {
      const extra = { estado: e.estado, titulo: e.titulo };
      if (VUELAN.has(e.carta)) {
        for (let i = 0; i < e.n; i++) {
          const u = (i + 0.5) / e.n;
          bicho(e.carta, { x: ax0 + 0.8 + (ax1 - ax0 - 1.6) * ((u + hash(e.carta, i) * 0.2) % 1), y: 1.15 + hash(e.carta, i + 9) * 0.5, z: (az0 + az1) / 2 + hash(e.carta, i + 3) * (az1 - az0) * 0.4 }, { ...extra, volando: true, vaga: 0.6, volteo: i % 2 === 1 });
        }
        return;
      }
      let n = e.n;
      if (POSADAS.has(e.carta)) while (n > 0 && libresPercha.length) { const p = libresPercha.shift(); bicho(e.carta, p, { ...extra, volteo: hash(e.carta, n) < 0.5, sinSombra: true }); n--; }
      if (!n || !libres.length) return;
      // El centro de la manada: el punto libre más lejos de lo ya puesto
      let centro = libres[Math.floor(hash(e.carta) * libres.length)];
      if (puestas.length) { let mejor = -1; libres.forEach(p => { const dmin = Math.min(...puestas.map(q => Math.hypot(p.x - q.x, (p.z - q.z) * 1.6))); const v = dmin + hash(e.carta + p.x + p.z) * 0.4; if (v > mejor) { mejor = v; centro = p; } }); }
      libres.sort((a, b) => Math.hypot(a.x - centro.x, (a.z - centro.z) * 1.3) - Math.hypot(b.x - centro.x, (b.z - centro.z) * 1.3));
      // Los más cercanos al centro, pero sin pisarse: la separación depende del tamaño de la criatura
      const sep = Math.max(0.55, (ALTO[e.carta] || 1) * 0.72), tomados = [];
      for (let k = 0; k < libres.length && tomados.length < n; k++) {
        const p = libres[k];
        if (tomados.some(q => Math.hypot(p.x - q.x, (p.z - q.z) * 1.5) < sep)) continue;
        tomados.push(p); libres.splice(k, 1); k--;
      }
      tomados.forEach((p, i) => {
        const q = { x: p.x + (hash(e.carta, i) - 0.5) * 0.2, z: p.z + (hash(e.carta, i + 50) - 0.5) * 0.16 };
        puestas.push(q);
        bicho(e.carta, q, { ...extra, vaga: 0.16, volteo: hash(e.carta, i + 7) < 0.5 });
      });
      // Los grandes ocupan más: quita los puntos vecinos
      const r = (ALTO[e.carta] || 1) * 0.5;
      for (let k = libres.length - 1; k >= 0; k--) if (tomados.some(p => Math.hypot(libres[k].x - p.x, (libres[k].z - p.z) * 1.3) < r)) libres.splice(k, 1);
    });
    // 3. La pareja que cría, junto al nido, y lo que pasa en cada fase
    if (d.cria && conf.pareja) {
      const [a, b] = conf.pareja, mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
      const esc = enSeccion.has(d.cria.carta) ? 0.8 : 1;
      bicho(d.cria.carta, a, { titulo: d.cria.titulo, escala: esc }); bicho(d.cria.carta, b, { titulo: d.cria.titulo, volteo: true, escala: esc });
      const arriba = (ALTO[d.cria.carta] || 1) * esc + 0.3;
      if (d.cria.fase === 0) [-0.3, 0, 0.3].forEach((dx, k) => efecto(tx.corazon(), 0.32, mx + dx, arriba, mz, "corazon", k * 0.8));
      else if (d.cria.fase === 1) {
        const huevo = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), c.color(0xf2ead2));
        huevo.scale.y = 1.3; huevo.position.set(mx, 0.3, mz); huevo.castShadow = true; capa.add(huevo);
        vivas.push({ raiz: huevo, efecto: "huevo", f: 0, x: mx, y: 0.3, z: mz });
      } else {
        bicho(d.cria.carta, { x: mx, y: 0, z: mz + 0.25 }, { titulo: "Cría: " + d.cria.titulo, escala: esc * (d.cria.fase === 3 ? 0.6 : 0.48) });
        if (d.cria.fase === 3) [-0.5, -0.17, 0.17, 0.5].forEach((dx, k) => efecto(tx.chispa(), 0.18, mx + dx, arriba, mz, "chispa", k * 0.5));
      }
    }
    // 4. Si el corral descansa, «zzz» sobre la primera manada
    const zz = puestas[0] || (conf.pareja && conf.pareja[0]);
    if (d.descanso && zz) [0, 1, 2].forEach(k => efecto(tx.zeta(), 0.16 + k * 0.05, zz.x + 0.3 + k * 0.18, 1.3 + k * 0.25, zz.z, "zeta", k * 0.7));
  });
  c.animar((dt, t) => {
    for (const v of vivas) {
      if (v.efecto === "fija") continue;
      if (v.efecto === "corazon") { const u = ((t + v.f) % 2.4) / 2.4; v.raiz.position.y = v.y + u * 0.9; v.raiz.material.opacity = 1 - u; v.raiz.material.transparent = true; v.raiz.material.alphaTest = 0.05; mira(v.raiz); continue; }
      if (v.efecto === "chispa") { v.raiz.visible = ((t * 2 + v.f) % 1) < 0.6; mira(v.raiz); continue; }
      if (v.efecto === "zeta") { const u = ((t + v.f) % 3) / 3; v.raiz.position.y = v.y + u * 0.6; v.raiz.position.x = v.x + Math.sin(t + v.f) * 0.08; mira(v.raiz); continue; }
      if (v.efecto === "huevo") { v.raiz.rotation.z = c.reducido ? 0 : Math.sin(t * 3) * 0.12; continue; }
      if (v.efecto === "onda") { const u = ((t * 0.5 + v.f * 0.33) % 1); v.raiz.scale.setScalar(0.7 + u * 0.6); v.raiz.material.opacity = 0.5 * (1 - u); continue; }
      mira(v.raiz);
      if (c.reducido || v.fantasma) continue;
      // Pasean un poco alrededor de su sitio y miran hacia donde van
      if (v.vaga) {
        const w = 0.25 + (v.f % 1) * 0.2, dx = Math.sin(t * w + v.f) * v.vaga, dz = Math.sin(t * w * 0.7 + v.f * 2) * v.vaga * 0.5;
        v.raiz.position.x = v.x + dx; v.raiz.position.z = v.z + dz;
        const va = Math.cos(t * w + v.f);
        if (Math.abs(va) > 0.15) v.malla.scale.x = va > 0 ? 1 : -1;
      }
      const rebote = v.estado === "lista" ? Math.max(0, Math.sin((t + v.f) * 3)) * 0.06 : 0;
      v.raiz.position.y = v.y + rebote + (v.volando ? Math.sin(t * 1.3 + v.f) * 0.15 : 0);
      v.malla.scale.y = 1 + Math.sin((t + v.f) * 2.4) * 0.02;
      if (v.estado === "lista") v.malla.material.color.setScalar(0.95 + Math.sin((t + v.f) * 3) * 0.05);
    }
  });
  return capa;
}

/* Un cartel de madera con el nombre de la sección */
function cartel(c, texto, x, z, alto = 1.1) {
  const madera = c.color(0x5a3d28);
  c.caja3(0.08, alto, 0.08, madera, x - 0.55, 0, z); c.caja3(0.08, alto, 0.08, madera, x + 0.55, 0, z);
  c.plano(1.3, 0.3, new c.THREE.MeshLambertMaterial({ map: c.T.letrero(texto, "#3a2516", "#f0d9a0", 104, 24) }), x, alto - 0.1, z + 0.05);
}

/* ================================================================= AVIARIO: jaula de hierro abierta al cielo, perchas y nido */
function aviario(c) {
  const tx = texturas(c), { THREE } = c;
  suelo(c, tx.cesped()); telon(c, PAISAJES.montana);
  c.luzAmbiente(1.5, 0xa8c8e8, 0x4a5a34);
  // Prado de montaña alrededor: rocas y matas que llegan hasta el telón y enmarcan los lados
  [[-8.6, -6.5, 0.9], [-3.5, -7.8, 0.6], [5.2, -7.2, 1.1], [9.0, -4.8, 0.8], [-9.2, -2.0, 0.7], [9.4, 0.8, 0.6]].forEach(([x, z, r]) => roca(c, x, z, r, 0x7a7484));
  [[-7.6, -4.2], [-8.4, 1.6], [8.2, -2.4], [8.6, 2.8], [1.4, -6.8], [-1.8, -8.6], [-6.8, 4.9], [7.0, 5.0]].forEach(([x, z], i) => mata(c, x, z, 0.4 + (i % 3) * 0.15, i % 2 ? 0x4a7a3a : 0x3f6e36));
  // La jaula: arcos y barrotes (los del fondo, detrás de los riscos)
  const hierro = c.color(0x8d8d99);
  [-2.5, 0, 2.5].forEach(z => { const a = new THREE.Mesh(new THREE.TorusGeometry(6.6, 0.06, 4, 24, Math.PI), hierro); a.position.set(0, 0, z - 1); a.scale.y = 0.75; c.add(a); });
  for (let i = 0; i <= 12; i++) { const x = -6.6 + i * 1.1; const h = Math.sqrt(Math.max(0, 6.6 * 6.6 - x * x)) * 0.75; c.caja3(0.04, h, 0.04, hierro, x, 0, -4.55, null, false); }
  c.caja3(13.4, 0.08, 0.08, hierro, 0, 0.02, -4.55, null, false);
  // Los riscos del fondo: la sección de las aves excepcionales (un pico alto en el centro, cornisas a los lados)
  const piedra = c.L(repetida(c, tx.pena(), 0.45, 0.45), { flatShading: true }), musgo = c.L(repetida(c, tx.cesped(), 0.4, 0.4));
  [[0.1, -3.85, 1.95, 0.8, 1.4], [-4.4, -3.5, 1.9, 0.9, 0.5], [4.4, -3.5, 1.9, 0.9, 0.5], [-2.35, -3.75, 0.62, 0.55, 0.95], [2.55, -3.75, 0.62, 0.55, 0.95]]
    .forEach(([x, z, rx, rz, h], i) => meseta(c, x, z, rx, rz, h, musgo, piedra, i + 1));
  [[-6.4, -3.1, 0.34], [-2.6, -2.9, 0.26], [1.7, -3.0, 0.3], [6.4, -3.0, 0.36], [3.0, -4.6, 0.4]].forEach(([x, z, r]) => roca(c, x, z, r, 0x7a7484));
  cartel(c, "LOS RISCOS", 0.1, -2.95, 0.9);
  // Perchas a los lados para las aves pequeñas
  const madera = c.color(0x6b4a2f);
  const PERCHAS = [[-5.1, 1.3, -0.5, 2.2], [5.1, 1.4, -0.3, 2.2], [-2.8, 0.9, 1.2, 1.8]];
  PERCHAS.forEach(([x, y, z, w]) => {
    const p = c.caja3(w, 0.1, 0.1, madera, x, y, z); p.castShadow = true;
    c.caja3(0.1, y, 0.1, madera, x - w / 2 + 0.1, 0, z); c.caja3(0.1, y, 0.1, madera, x + w / 2 - 0.1, 0, z);
  });
  // Comederos y el nido de paja delante
  [[-5.6, 1.6], [5.6, 1.2]].forEach(([x, z]) => { c.caja3(0.6, 0.3, 0.35, c.L(c.T.madera("#7a5030", 71)), x, 0, z); c.caja3(0.5, 0.06, 0.25, c.color(0xd4b24a), x, 0.3, z, null, false); });
  nido(c, 0.3, 1.9, 0.6);
  // Plumas que caen
  const plumas = [0, 1, 2, 3].map(i => { const m = c.plano(0.08, 0.16, c.basica(0xf2ead2), -3 + i * 2, 3, -1 + i * 0.6); m.userData.compartido = false; return m; });
  c.animar((dt, t) => { plumas.forEach((m, i) => { const u = ((t * 0.15 + i * 0.27) % 1); m.position.y = 3.6 - u * 3.5; m.position.x = -3 + i * 2 + Math.sin(t + i) * 0.3; m.rotation.z = Math.sin(t * 2 + i); }); });
  criaturas(c, "aviario", {
    area: [-6.1, 6.1, -2.4, 3.0], evitar: [[0.3, 1.9, 1.3], [-5.6, 1.6, 0.6], [5.6, 1.2, 0.6], [-6.1, -0.5, 0.4], [-4.1, -0.5, 0.4], [4.1, -0.3, 0.4], [6.1, -0.3, 0.4], [-3.6, 1.2, 0.35], [-2.0, 1.2, 0.35]],
    perchas: PERCHAS, pareja: [{ x: -0.5, z: 1.8 }, { x: 1.1, z: 1.8 }],
    seccion: [{ carta: "zraith", x: -0.75, y: 1.4, z: -3.8 }, { carta: "fenix", x: 0.95, y: 1.4, z: -3.8 },
              { carta: "grifo", x: -4.4, y: 0.5, z: -3.45, ancho: 3.0 }, { carta: "guiverno", x: 4.4, y: 0.5, z: -3.45, ancho: 3.0 }],
    cama: (x, y, z, r) => { const m = c.cilindro(r, r * 0.8, 0.12, 10, c.L(tx.paja()), x, y, z); return m; }
  });
}

/* ================================================================= BOSQUE: un claro con árboles, refugio de ramas y tocón */
function bosque(c) {
  const tx = texturas(c), { THREE } = c;
  suelo(c, tx.cesped()); telon(c, PAISAJES.bosque);
  c.luzAmbiente(1.45, 0xa8c8a8, 0x4a5a34);
  // El bosque alrededor del claro: filas de árboles detrás del cercado y por los lados, hasta el telón
  [[-6.4, -5.0, 3.8], [-4.4, -5.4, 3.2], [-2.0, -5.2, 3.6], [0.7, -5.5, 3.3], [3.1, -5.1, 3.8], [5.4, -5.3, 3.4],
   [-7.8, -7.2, 4.4], [-5.2, -8.0, 4.8], [-2.4, -7.4, 4.2], [0.6, -8.4, 5.0], [3.6, -7.6, 4.4], [6.6, -8.2, 4.9], [8.8, -6.0, 4.2],
   [-8.0, -3.0, 3.6], [-8.6, 0.0, 3.4], [-8.2, 3.0, 3.0], [8.1, -2.6, 3.7], [8.7, 0.6, 3.3], [8.2, 3.4, 2.9], [-6.6, 1.6, 2.6], [6.7, 1.2, 2.7]]
    .forEach(([x, z, h], i) => arbol(c, x, z, h, i % 3 ? 0x2f5a34 : i % 2 ? 0x3a6a3a : 0x285030));
  [[-6.9, 4.8, 0.7], [-5.6, 5.4, 0.5], [7.0, 4.9, 0.75], [5.8, 5.5, 0.45]].forEach(([x, z, r]) => mata(c, x, z, r, 0x2f6a34));
  // El cercado grande del fondo: la sección de las bestias excepcionales, con su valla baja
  const valla = c.color(0x7a5a3a);
  for (let x = -5.8; x <= 5.81; x += 0.9) c.caja3(0.1, 0.62, 0.1, valla, x, 0, -2.55);
  c.caja3(11.7, 0.07, 0.06, valla, 0, 0.5, -2.55, null, false); c.caja3(11.7, 0.07, 0.06, valla, 0, 0.25, -2.55, null, false);
  mancha(c, 0, -3.6, 6.0, 1.05, c.L(repetida(c, tx.tierra(), 0.5, 0.5)), 3);
  cartel(c, "EL CERCADO", -0.2, -2.45, 0.95);
  // Tocón, senda y matas en la parte libre
  c.cilindro(0.42, 0.48, 0.45, 10, c.color(0x6b4a2f), 1.6, 0, 1.4); c.cilindro(0.4, 0.4, 0.02, 10, c.color(0xc9a06a), 1.6, 0.45, 1.4);
  mancha(c, -0.2, 2.4, 0.7, 2.8, c.L(repetida(c, tx.tierra(), 0.5, 0.5)), 6, 0.013);
  [[-1.8, 2.6], [3.8, 2.7], [-4.8, 1.6]].forEach(([x, z]) => mata(c, x, z, 0.45));
  roca(c, 4.6, -1.6, 0.45); roca(c, -5.4, 2.9, 0.35);
  // Hojas que caen
  const hojas = [0, 1, 2, 3, 4].map(i => c.plano(0.12, 0.09, c.basica(i % 2 ? 0xc9a14a : 0xb6553a), -4 + i * 2, 3, -1.5 + i * 0.5));
  c.animar((dt, t) => { hojas.forEach((m, i) => { const u = ((t * 0.12 + i * 0.21) % 1); m.position.y = 3.4 - u * 3.3; m.position.x = -4 + i * 2 + Math.sin(t * 0.8 + i) * 0.5; m.rotation.z = t * 2 + i; }); });
  nido(c, -0.2, 1.0, 0.6);
  criaturas(c, "bosque", {
    area: [-6.0, 6.0, -1.9, 3.0], evitar: [[1.6, 1.4, 0.75], [-1.8, 2.6, 0.6], [3.8, 2.7, 0.6], [-4.8, 1.6, 0.6], [4.6, -1.6, 0.6], [-5.4, 2.9, 0.5], [-0.2, 1.0, 1.2], [-6.6, 1.6, 0.7], [6.7, 1.2, 0.7], [-0.2, -2.3, 0.8]],
    pareja: [{ x: -1.0, z: 1.0 }, { x: 0.6, z: 1.0 }],
    seccion: [{ carta: "behemoth", x: 0.0, z: -3.75 }, { carta: "guillotina", x: -3.7, z: -3.4 }, { carta: "manticora", x: 3.9, z: -3.5, ancho: 3.3 }],
    cama: (x, y, z, r) => c.cilindro(r, r * 0.85, 0.08, 12, c.L(tx.paja()), x, y, z)
  });
}

/* ================================================================= MADRIGUERA: cámaras de tierra, túneles, raíces y setas que brillan */
function madriguera(c) {
  const tx = texturas(c), { THREE } = c;
  cueva(c, { pared: tx.tierraPared(), suelo: tx.tierra(), semilla: 2, bulto: 0.55, fondo: 0x050304 });
  c.puntual(0xffb060, 6, 8, -5.5, 3.6, -3.4); c.puntual(0xffb060, 6, 8, 5.5, 3.4, -3.2);
  c.luzAmbiente(1.75, 0xb08a70, 0x4a3424);
  // Bocas de túnel en las paredes
  [[-4.2, 1.0, -4.55, 0], [2.6, 1.6, -4.5, 0], [5.4, 0.7, -4.45, 0]].forEach(([x, y, z, ry], i) => {
    const boca = new THREE.Mesh(new THREE.CircleGeometry(0.75 - i * 0.12, 14), c.basica(0x0a0604)); boca.position.set(x, y, z + 0.01); boca.scale.y = 0.8; c.add(boca);
    const borde = new THREE.Mesh(new THREE.RingGeometry(0.75 - i * 0.12, 0.92 - i * 0.12, 14), c.color(0x4a3426)); borde.position.set(x, y, z + 0.005); borde.scale.y = 0.8; c.add(borde);
  });
  // Raíces que cuelgan del techo y setas que brillan
  for (let i = 0; i < 12; i++) { const r = c.caja3(0.05, 0.8 + (i % 3) * 0.5, 0.05, c.color(0x6b4a2f), -7.2 + i * 1.3, 0, -4.2 + (i % 4) * 0.55, null, false); r.position.y = 6.2 - r.geometry.parameters.height / 2; }
  const setas = [[-5.6, 1.6], [-2.8, -3.6], [1.4, 2.4], [5.6, -1.0], [3.8, 2.2]].map(([x, z], i) => {
    c.cilindro(0.04, 0.05, 0.22, 6, c.color(0xe9dcc0), x, 0, z);
    const sombrero = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x5fe0d2, emissive: 0x2fa89a, emissiveIntensity: 0.8 }));
    sombrero.position.set(x, 0.22, z); c.add(sombrero);
    return c.puntual(0x5fe0d2, 1.6, 2.2, x, 0.5, z);
  });
  c.animar((dt, t) => setas.forEach((l, i) => { l.intensity = c.reducido ? 1.6 : 1.2 + Math.sin(t * 1.5 + i) * 0.5; }));
  // La cámara del nido, una linterna y tierra amontonada
  nido(c, 0, 0.2, 0.75);
  [[-3.2, -2.0, 0.6], [4.4, -3.4, 0.5], [-6.0, 2.8, 0.45]].forEach(([x, z, r]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 7, 5), c.L(tx.tierraPared())); m.position.set(x, r * 0.3, z); m.scale.y = 0.5; c.add(m); });
  c.caja3(0.22, 0.3, 0.22, c.color(0x2b2b33), -1.6, 0, -2.6); c.caja3(0.15, 0.2, 0.15, c.basica(0xffc46a), -1.6, 0.05, -2.6, null, false);
  c.puntual(0xffb060, 7, 6, -1.6, 0.8, -2.2);
  c.puntual(0xffb060, 9, 7, 1.5, 2.6, 0.8); c.puntual(0xffb060, 7, 7, -3.5, 2.4, 1.0); c.puntual(0xffb060, 7, 7, 4.0, 2.4, -1.0);
  criaturas(c, "madriguera", {
    area: [-6.2, 6.2, -3.6, 3.0], evitar: [[0, 0.2, 1.3], [-3.2, -2.0, 0.7], [4.4, -3.4, 0.6], [-6.0, 2.8, 0.55], [-1.6, -2.6, 0.4], [-5.6, 1.6, 0.3], [-2.8, -3.6, 0.3], [1.4, 2.4, 0.3], [5.6, -1.0, 0.3], [3.8, 2.2, 0.3]],
    pareja: [{ x: -0.75, z: 0.5 }, { x: 0.75, z: 0.5 }]
  });
}

/* ================================================================= CIÉNAGA: la poza honda, una charca, nenúfares, juncos y el muelle */
function pantano(c) {
  const tx = texturas(c), { THREE } = c;
  suelo(c, tx.barro()); telon(c, PAISAJES.cienaga);
  c.luzAmbiente(1.35, 0x8aa8a0, 0x2c3a24);
  // Árboles secos y matas de juncos alrededor, hasta el telón
  [[-8.2, -6.0, 3.2], [-4.0, -7.6, 2.6], [6.0, -6.8, 3.4], [9.0, -2.6, 2.8], [-8.8, -1.0, 2.4]].forEach(([x, z, h]) => {
    c.cilindro(0.12, 0.2, h, 6, c.color(0x6a5a46), x, 0, z);
    [0.7, -0.6, 0.4].forEach((r, i) => { const rama = c.caja3(0.06, h * 0.32, 0.06, c.color(0x6a5a46), x, h * (0.5 + i * 0.13), z); rama.rotation.z = r; });
  });
  // Manchas de musgo y de lodo más oscuro
  const musgo = c.L(repetida(c, tx.cesped(), 0.5, 0.5), { color: 0x9ab07a });
  [[-4.6, -2.6, 1.6, 0.8], [4.8, 3.0, 1.8, 0.7], [-6.8, 1.2, 1.4, 1.0], [7.2, -3.4, 1.6, 0.9], [0.6, 3.3, 1.2, 0.5], [-3.0, -6.0, 2.2, 0.9], [5.0, -6.2, 1.8, 0.8]]
    .forEach(([x, z, rx, rz], i) => mancha(c, x, z, rx, rz, musgo, 10 + i, 0.014));
  [[-7.4, 3.6], [7.6, 3.2], [-6.6, 5.2], [6.9, 5.4], [8.4, -0.6], [-1.6, -6.4], [3.0, -7.0]].forEach(([x, z], i) => { for (let k = 0; k < 6; k++) c.caja3(0.05, 0.9 + ((i + k) % 3) * 0.35, 0.05, c.color(0x5a7a34), x + (k % 3) * 0.18 - 0.18, 0, z + Math.floor(k / 3) * 0.2, null, false); });
  // La poza honda del fondo: la sección de los monstruos de agua (el kraken y el leviatán asoman; la hidra, en la orilla)
  const ag = tx.agua();
  mancha(c, 2.0, -3.7, 4.6, 1.45, new THREE.MeshLambertMaterial({ map: ag.t2, transparent: true, opacity: 0.92 }), 4, 0.03);
  c.animar((dt, t) => {
    const k = ag.k; k.fillStyle = "#24484c"; k.fillRect(0, 0, 32, 32);
    k.fillStyle = "#3f7a72"; for (let i = 0; i < 10; i++) k.fillRect(Math.floor((i * 7 + t * 2) % 32), (i * 3) % 32, 4, 1);
    k.fillStyle = "#5a9a8a"; for (let i = 0; i < 4; i++) k.fillRect(Math.floor((i * 11 + t * 3) % 32), (i * 8 + 2) % 32, 2, 1);
    ag.t.needsUpdate = true; ag.t2.needsUpdate = true;
  });
  [-2.25, 6.25].forEach(x => roca(c, x, -2.4, 0.35, 0x4a5a4a));
  cartel(c, "LA POZA HONDA", 2.0, -2.2, 0.85);
  // Una charca pequeña delante, nenúfares, juncos que se mecen, el muelle viejo y un árbol seco
  mancha(c, -2.4, 0.4, 1.4, 0.75, new THREE.MeshLambertMaterial({ map: ag.t2, transparent: true, opacity: 0.88 }), 7, 0.03);
  [[-3.2, 0.2], [-1.8, 0.6], [1.0, -3.0], [3.2, -3.4], [5.2, -3.0]].forEach(([x, z], i) => { c.cilindro(0.28, 0.28, 0.02, 10, c.color(0x3f7a3a), x, 0.04, z, null, Math.PI * 1.8); if (i % 2) c.cilindro(0.06, 0.06, 0.06, 6, c.color(0xff9ac0), x + 0.1, 0.06, z); });
  const juncos = [];
  for (let i = 0; i < 18; i++) { const x = (i < 9 ? -6.0 : 6.0) + (i % 3) * 0.25 - 0.25, z = -1.6 + Math.floor((i % 9) / 3) * 0.9; const j = c.caja3(0.04, 1.1 + (i % 3) * 0.3, 0.04, c.color(0x6a8a3a), x, 0, z, null, false); juncos.push(j); }
  c.animar((dt, t) => juncos.forEach((j, i) => { j.rotation.z = c.reducido ? 0 : Math.sin(t * 1.2 + i) * 0.08; }));
  [[3.4, 1.6], [4.4, 1.6], [5.4, 1.6]].forEach(([x, z]) => c.caja3(0.9, 0.08, 1.2, c.L(c.T.madera("#5a4a36", 72)), x, 0.3, z));
  [[3.0, 1.1], [5.8, 1.1], [3.0, 2.1], [5.8, 2.1]].forEach(([x, z]) => c.caja3(0.1, 0.42, 0.1, c.color(0x3a2a1e), x, 0, z));
  c.cilindro(0.14, 0.22, 2.6, 6, c.color(0x6a5a46), -5.8, 0, 2.4);
  [0.7, -0.6].forEach((r, i) => { const rama = c.caja3(0.06, 0.9, 0.06, c.color(0x6a5a46), -5.8, 1.6 + i * 0.4, 2.4); rama.rotation.z = r; });
  criaturas(c, "pantano", {
    area: [-5.8, 5.8, -1.9, 3.0], evitar: [[-2.4, 0.4, 1.5], [-5.8, 2.4, 0.5], [4.4, 1.6, 1.8], [0.0, 1.9, 1.1], [2.0, -2.1, 0.8]],
    pareja: [{ x: -0.8, z: 1.9 }, { x: 0.8, z: 1.9 }],
    seccion: [{ carta: "kraken", x: 0.9, z: -3.75, agua: true }, { carta: "leviatan", x: 4.0, z: -3.9, agua: true }, { carta: "hidra", x: -4.3, z: -3.4, ancho: 3.4 }],
    cama: (x, y, z, r) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 9, 5), c.L(tx.barro())); m.position.set(x, 0, z); m.scale.y = 0.18; return m; }
  });
}

/* ================================================================= CÁMARA DE HIELO: estalactitas, cristales, estanque helado y nieve */
function glaciar(c) {
  const tx = texturas(c), { THREE } = c;
  cueva(c, { pared: tx.hielo(), suelo: tx.nieve(), semilla: 4, bulto: 0.55, fondo: 0x060a12 });
  c.luzAmbiente(1.6, 0xb8d8f0, 0x6a8aa0);
  // Estalactitas colgando de la bóveda (fuera del encuadre)
  for (let i = 0; i < 22; i++) { const h = 0.6 + ((i * 7) % 5) * 0.25; const e = new THREE.Mesh(new THREE.ConeGeometry(0.12 + (i % 3) * 0.05, h, 5), new THREE.MeshLambertMaterial({ color: 0xc8e4f4, flatShading: true })); e.rotation.x = Math.PI; e.position.set(-8.4 + i * 0.8, 6.3 - h / 2, -4.0 + (i % 3) * 0.45 + Math.max(0, Math.abs(-8.4 + i * 0.8) - 6) * 0.8); c.add(e); }
  // Cristales que brillan
  const cristales = [[-5.4, -3.4, 1.0], [-4.8, -3.0, 0.7], [5.0, -3.2, 1.2], [5.6, -2.6, 0.8], [-6.0, 1.8, 0.8], [6.0, 2.0, 0.9]].map(([x, z, h], i) => {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), new THREE.MeshLambertMaterial({ color: 0x8fd8ff, emissive: 0x3a8ab8, emissiveIntensity: 0.6, transparent: true, opacity: 0.9 }));
    m.scale.set(0.6, h * 1.6, 0.6); m.position.set(x, h * 0.45, z); m.rotation.y = i; c.add(m); return m;
  });
  c.animar((dt, t) => cristales.forEach((m, i) => { m.material.emissiveIntensity = c.reducido ? 0.6 : 0.45 + Math.sin(t * 2 + i) * 0.25; }));
  c.puntual(0x8fd8ff, 6, 6, -5, 1.5, -2.6); c.puntual(0x8fd8ff, 6, 6, 5.2, 1.5, -2.4);
  // El refugio del fondo: la sección de los gelifantes, sobre un banco de nieve; el estanque helado delante
  const nieve = c.L(repetida(c, tx.nieve(), 0.5, 0.5));
  meseta(c, 0, -3.55, 4.9, 1.0, 0.22, nieve, nieve, 5);
  cartel(c, "EL REFUGIO", -5.3, -2.5, 0.9);
  mancha(c, 2.6, -0.6, 1.7, 0.85, new THREE.MeshLambertMaterial({ color: 0xa8d8f0, emissive: 0x2a4a5a, emissiveIntensity: 0.3 }), 8, 0.02);
  [[-3.4, 1.4, 0.7], [3.8, 1.8, 0.6], [-1.2, 2.8, 0.45]].forEach(([x, z, r]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 5), c.L(tx.nieve())); m.position.set(x, r * 0.25, z); m.scale.y = 0.55; c.add(m); });
  nido(c, -0.6, 1.3, 0.6, 0xd8e8f4);
  // Nieve fina que cae y un haz de luz
  const copos = [];
  for (let i = 0; i < 20; i++) copos.push(c.plano(0.05, 0.05, c.basica(0xffffff), -6 + (i * 0.63) % 12, 3, -3 + (i * 0.37) % 6));
  c.animar((dt, t) => copos.forEach((m, i) => { const u = ((t * 0.1 + i * 0.137) % 1); m.position.y = 3.9 - u * 3.9; m.position.x = -6 + (i * 0.63) % 12 + Math.sin(t + i) * 0.2; }));
  c.foco(0xe0f0ff, 32, 12, 0.6, 0.5, 4.3, -1.2, 0, 0, -0.6, true);
  criaturas(c, "glaciar", {
    area: [-5.6, 5.6, -1.9, 3.0], evitar: [[-3.4, 1.4, 0.9], [3.8, 1.8, 0.8], [-1.2, 2.8, 0.6], [-0.6, 1.3, 1.2], [-6.0, 1.8, 0.5], [6.0, 2.0, 0.5]],
    pareja: [{ x: -1.4, z: 1.3 }, { x: 0.2, z: 1.3 }],
    seccion: [{ carta: "mamut-gelido", x: 0, y: 0.22, z: -3.55, ancho: 8.4 }], silueta: "#1e3248",
    cama: (x, y, z, r) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 9, 5), c.color(0xeef4fa)); m.position.set(x, y, z); m.scale.y = 0.2; return m; }
  });
}

/* ================================================================= CUBIL: roca caliente, río de lava, huesos, oro y nido de cenizas */
function cubil(c) {
  const tx = texturas(c), { THREE } = c;
  cueva(c, { pared: tx.roca(), suelo: tx.ceniza(), semilla: 6, bulto: 0.42, fondo: 0x060303 });
  c.luzAmbiente(1.7, 0xb07a68, 0x5a2a1a);
  // El río de lava que cruza por detrás
  const lv = tx.lava();
  c.plano(28, 0.9, new THREE.MeshBasicMaterial({ map: lv.t, toneMapped: false }), 0, 0.03, -2.4, 0, -Math.PI / 2);
  c.animar((dt, t) => {
    const k = lv.k; k.fillStyle = "#d2461a"; k.fillRect(0, 0, 32, 32);
    k.fillStyle = "#f28a2a"; for (let i = 0; i < 12; i++) k.fillRect(Math.floor((i * 9 + t * 4) % 32), (i * 5) % 32, 5, 2);
    k.fillStyle = "#ffd27a"; for (let i = 0; i < 5; i++) k.fillRect(Math.floor((i * 13 + t * 6) % 32), (i * 7 + 3) % 32, 2, 1);
    k.fillStyle = "#7a1f0a"; for (let i = 0; i < 6; i++) k.fillRect(Math.floor((i * 17 + t * 3) % 32), (i * 11 + 1) % 32, 4, 1);
    lv.t.needsUpdate = true;
  });
  const lavaLuz = [-4, 0, 4].map(x => c.puntual(0xff6a2a, 10, 6, x, 0.6, -2.4));
  // El risco de los dragones, al otro lado de la lava: la sección de los dragones, con el ancestral en lo más alto
  const peña = c.L(tx.roca());
  const peñaR = c.L(repetida(c, tx.roca(), 0.5, 0.5), { flatShading: true }), cenizaR = c.L(repetida(c, tx.ceniza(), 0.5, 0.5));
  meseta(c, 0, -3.85, 7.0, 0.95, 0.4, cenizaR, peñaR, 7);
  meseta(c, 0.2, -3.95, 1.3, 0.72, 0.95, cenizaR, peñaR, 8);
  cartel(c, "EL RISCO", -4.6, -1.75, 0.8);
  c.animar((dt, t) => lavaLuz.forEach((l, i) => { l.intensity = c.reducido ? 10 : 8 + Math.sin(t * 2 + i * 2) * 2.5; }));
  // Rocas, huesos, el oro y el nido de cenizas
  [[-5.8, -1.2, 0.5], [5.8, -1.3, 0.55], [-6.0, 2.4, 0.5], [6.0, 2.6, 0.55]].forEach(([x, z, r]) => roca(c, x, z, r, 0x4a3e42));
  const hueso = c.color(0xe9dcc0);
  [[-2.6, 1.8, 0.4], [3.4, 2.4, -0.6], [-4.2, 0.4, 1.0]].forEach(([x, z, r]) => { const h = c.caja3(0.7, 0.07, 0.07, hueso, x, 0.04, z); h.rotation.y = r; c.cilindro(0.06, 0.06, 0.08, 6, hueso, x - 0.32, 0, z); c.cilindro(0.06, 0.06, 0.08, 6, hueso, x + 0.32, 0, z); });
  const oro = c.color(0xe8b84a);
  for (let i = 0; i < 14; i++) c.cilindro(0.08, 0.08, 0.03, 8, oro, 5.6 + (i % 4) * 0.2, 0.4 + Math.floor(i / 5) * 0.03, -4.3 + (i % 3) * 0.18);
  const monton = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.45, 8), oro); monton.position.set(6.2, 0.62, -4.2); c.add(monton);
  nido(c, 0, 0.6, 0.75, 0x3a3236);
  // Brasas que suben
  const brasas = [];
  for (let i = 0; i < 14; i++) brasas.push(c.plano(0.05, 0.05, c.basica(i % 2 ? 0xffb04a : 0xff6a2a), -6 + (i * 0.9) % 12, 0.2, -2.6 + (i % 3) * 0.2));
  c.animar((dt, t) => brasas.forEach((m, i) => { const u = ((t * 0.18 + i * 0.13) % 1); m.position.y = 0.1 + u * 3; m.position.x = -6 + (i * 0.9) % 12 + Math.sin(t * 1.5 + i) * 0.2; m.visible = u < 0.85; }));
  c.puntual(0xffa060, 9, 7, 0, 2.8, 1.5); c.puntual(0xff8a4a, 7, 7, -4, 2.2, 1.0); c.puntual(0xff8a4a, 7, 7, 4, 2.2, 1.0);
  criaturas(c, "cubil", {
    area: [-6.0, 6.0, -1.6, 3.0], evitar: [[0, 0.6, 1.3], [-5.8, -1.2, 0.7], [5.8, -1.3, 0.7], [-6.0, 2.4, 0.6], [6.0, 2.6, 0.6], [-4.6, -1.75, 1.3]],
    pareja: [{ x: -0.8, z: 0.8 }, { x: 0.8, z: 0.8 }],
    seccion: [{ carta: "dragon-ancestral", x: 0.2, y: 0.95, z: -3.95 }, { carta: "draco", x: -2.3, y: 0.4, z: -3.75 },
              { carta: "dragon-de-magma", x: -5.0, y: 0.4, z: -3.7, ancho: 2.8 }, { carta: "dragon-dorado", x: 3.9, y: 0.4, z: -3.7, ancho: 3.4 }],
    cama: (x, y, z, r) => { const m = c.cilindro(r, r, 0.04, 12, c.color(0x2a2224), x, y, z); return m; }
  });
}

export const SALAS_CORRALES = {
  aviario: { nombre: "Aviario", dibujar: aviario },
  bosque: { nombre: "Corral del bosque", dibujar: bosque },
  madriguera: { nombre: "Madriguera", dibujar: madriguera },
  pantano: { nombre: "Ciénaga", dibujar: pantano },
  glaciar: { nombre: "Cámara de hielo", dibujar: glaciar },
  cubil: { nombre: "Cubil", dibujar: cubil }
};
