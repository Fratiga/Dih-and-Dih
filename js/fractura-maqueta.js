/* =============================================================================
   LA FRACTURA: maqueta 3D del mapa (prueba, página sin enlazar: fractura-maqueta.html)
   Toma un mapa del generador de siempre (js/fractura-mapa.js) y lo levanta en 3D con cámara libre al estilo de un
   mapa de campaña: la cámara se inclina sola según el zoom (de cerca se ve el relieve, de lejos casi desde arriba),
   acerca hacia el cursor, gira y se inclina con el botón derecho, y los nombres de las provincias salen al alejarse.
   El relieve sale del terreno de cada casilla: montañas altas, valles y llanos, agua por debajo. Encima van los
   bosques, los cristales de las zonas mágicas, los huesos, las ciudades, las fortalezas, las ruinas, el Núcleo y
   las costuras, los caminos entre asentamientos y los campos de cultivo alrededor de las ciudades.
   Rendimiento (gráfica integrada): tope de píxeles, sin MSAA, sombras calculadas una vez, 20 fps en reposo y se para
   con la pestaña oculta.
============================================================================= */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js";

/* Dentro del juego (fractura-guerra.html abre esta página encima del tablero con ?modo=juego) se usan su motor, sus
   datos y su partida; sola, la página carga los suyos */
const MODO_URL = new URLSearchParams(location.search).get("modo");
const EN_JUEGO = MODO_URL === "juego" && window.parent !== window && !!(window.parent.FracturaMotor && window.parent.__fracturaEst);
/* Como tablero de la guerra (js/fractura-tablero3d.js la pone en lugar del tablero 2D): el juego la maneja con la misma
   interfaz que tenía el de Phaser (poner, estado, reproducir, irA...) y recibe los toques por sus ganchos */
const EN_TABLERO = MODO_URL === "tablero" && window.parent !== window && !!window.parent.FracturaMotor;
const PADRE = EN_JUEGO || EN_TABLERO ? window.parent : window;
const D = PADRE.FRACTURA_DATOS, M = PADRE.FracturaMapa;
const T = 3;          // lo que mide una casilla en el mundo (las figuras, casas y árboles tienen tamaño fijo: más casilla = más aire)
const ALTO = 2.4;     // la escala del relieve: crece menos que la casilla para que las montañas no se vuelvan muros
const K = T / 2;      // la escala respecto al tablero de antes (distancias de cámara, nombres...)
const DENS = K * K;   // cuánta más superficie tiene cada casilla: más árboles, cristales y piedras
const R = 6;          // vértices del relieve por casilla
const MG = 6;         // casillas de mar alrededor del mapa
const COLORES_BANDO = ["#c0392b", "#2e86c1", "#d4ac0d", "#8e44ad", "#27ae60", "#e67e22", "#16a085", "#d35d9a"];

/* ---------------------------------------------------------------- ruido */
function hacerRuido(sem) {
  const h = (x, y) => { let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(sem, 1442695041)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const s = t => t * t * (3 - 2 * t);
  return (x, y) => {
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = s(x - x0), fy = s(y - y0);
    const a = h(x0, y0), b = h(x0 + 1, y0), c = h(x0, y0 + 1), d = h(x0 + 1, y0 + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}
const fbm = (n, x, y, o = 4) => { let s = 0, a = 0.5, f = 1, t = 0; for (let i = 0; i < o; i++) { s += a * n(x * f + i * 17.3, y * f); t += a; a *= 0.5; f *= 2.03; } return s / t; };
const suave = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mezclar = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const hexRgb = hx => [parseInt(hx.slice(1, 3), 16) / 255, parseInt(hx.slice(3, 5), 16) / 255, parseInt(hx.slice(5, 7), 16) / 255];
function azar(sem) { let a = sem >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* Desenfoque de caja separable, dos pasadas (casi gaussiano) */
function desenfocar(a, W, H, r) {
  if (r < 1) return a;
  let src = a;
  for (let pas = 0; pas < 2; pas++) {
    const tmp = new Float32Array(W * H), out = new Float32Array(W * H), n = 2 * r + 1;
    for (let j = 0; j < H; j++) { let s = 0; for (let k = -r; k <= r; k++) s += src[j * W + Math.min(W - 1, Math.max(0, k))]; for (let i = 0; i < W; i++) { tmp[j * W + i] = s / n; s += src[j * W + Math.min(W - 1, i + r + 1)] - src[j * W + Math.max(0, i - r)]; } }
    for (let i = 0; i < W; i++) { let s = 0; for (let k = -r; k <= r; k++) s += tmp[Math.min(H - 1, Math.max(0, k)) * W + i]; for (let j = 0; j < H; j++) { out[j * W + i] = s / n; s += tmp[Math.min(H - 1, j + r + 1) * W + i] - tmp[Math.max(0, j - r) * W + i]; } }
    src = out;
  }
  return src;
}

/* ---------------------------------------------------------------- motor */
const caja = document.getElementById("lienzo"), capaNombres = document.getElementById("nombres");
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "low-power" });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;               // el mapa no se mueve: las sombras se calculan al montarlo
caja.appendChild(renderer.domElement);
const escena = new THREE.Scene();
const camara = new THREE.PerspectiveCamera(40, 1, 0.3, 900);
const cielo = new THREE.HemisphereLight(0xcfe0ff, 0x4a3b2a, 1.1);
const sol = new THREE.DirectionalLight(0xfff0d8, 2.4);
sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.04;
escena.add(cielo, sol, sol.target);

function ajustarTamano() {
  const w = innerWidth, h = innerHeight;
  // tope de píxeles: como mucho 1,6 millones dibujados
  const pr = Math.min(window.devicePixelRatio || 1, 1, Math.sqrt(1.6e6 / (w * h)));
  renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
  camara.aspect = w / h; camara.updateProjectionMatrix(); sucio = true;
}

/* ---------------------------------------------------------------- figuras de las tropas (prueba)
   Las tiras animadas del tablero, exportadas con tools/fractura-retratos/exportar_figuras3d.py a assets/fractura/figuras3d.
   Cada tropa es una lámina de pie con los pies en el suelo: mira a la cámara al girar y se inclina un poco hacia atrás
   para que se lea también desde arriba. Debajo lleva su sombra y un aro del color del bando. */
const PX = 0.035;                       // un píxel de figura en unidades del mundo
const FACS_BANDO = ["caballeros-del-reino", "okran", "seosan", "trono-de-ceniza", "academia-arcana-de-dolbred", "compania-dorada", "balutia", "nikaalia"];
const indiceFiguras = await fetch("assets/fractura/figuras3d/indice.json?v=4").then(r => r.json()).catch(() => null);
const cargador = new THREE.TextureLoader(), texturas = new Map();
function texturaDe(fac, clave) {
  const k = fac + "/" + clave;
  let e = texturas.get(k);
  if (!e) {
    e = { listo: false, esperan: [], avisar: [] };
    e.base = cargador.load(`assets/fractura/figuras3d/${k}.png?v=2`, () => { e.listo = true; e.esperan.forEach(t => { t.needsUpdate = true; }); e.esperan = []; e.avisar.splice(0).forEach(f => f()); sucio = true; });
    texturas.set(k, e);
  }
  // cada figura lleva su textura (para elegir su fotograma) pero todas comparten la imagen; se sube cuando ha llegado
  const t = new THREE.Texture(); t.source = e.base.source;
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  if (e.listo) t.needsUpdate = true; else e.esperan.push(t);
  return t;
}
/* ---------------------------------------------------------------- lo que distingue a cada soldado en su figura
   El rango (capa que asoma por la espalda, con ribete de plata u oro en élite y leyenda), el capitán (su estandarte con el
   color del bando), las reliquias que lleva (arma y escudo a la espalda, cimera, coraza, manto, joya, pendón) y la herida
   (venda cruzada y sangre) se pintan sobre la tira, fotograma a fotograma, siguiendo la silueta de cada uno.
   La figura mira a la derecha: la espalda es la izquierda. Las tiras con los mismos adornos se comparten. */
const RELIQUIA_FIG = {
  espada_osses: ["arma", "#c9ccd2", "#d9cfb4"], lanza_tres_puertas: ["arma", "#d8dce2", "#7a5a36"], martillo_alba: ["arma", "#e0b24c", "#6b4a2c"],
  arco_vigia: ["arco", "#8a6238", "#e8e0cc"], daga_sin_nombre: ["arma", "#9a94b0", "#20141a"], baston_dolbred: ["arma", "#7ad2ff", "#5a3e5e"],
  escudo_ultimo_guardia: ["escudo", "#4a5a7a", "#c4c9d2"], coraza_quebrada: ["coraza", "#9aa0aa", "#1a1a20"], manto_cazador_gris: ["manto", "#5f6a5c", "#3e463c"],
  yelmo_gylas: ["yelmo", "#a8323a", "#c9b27a"], anillo_nernib: ["joya", "#7ae0a0", "#e3bb4e"], cristal_mana: ["joya", "#5ab8ff", "#dff6ff"],
  brujula_cartografos: ["joya", "#c79a3e", "#efe6cc"], talisman_alba: ["joya", "#f0cf6a", "#fff6d0"], colmillo_dragon: ["joya", "#f1ead6", "#b8ae94"],
  estandarte_brurland: ["pendon", "#7a1f2b", "#e3bb4e"], pendon_cenizas: ["pendon", "#3a3640", "#b8b0a8"], bandera_sexto_sol: ["pendon", "#2a4a8a", "#f0cf6a"], estandarte_dorado: ["pendon", "#d6a63a", "#7a4a12"]
};
const METAL_RANGO = [null, null, "#b07a44", "#c4c9d2", "#e3bb4e"];
const mezclaHex = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const adornadas = new Map();
/* ad: { rango, cap, bando (color), arma, armadura, accesorio, estandarte (ids de RELIQUIA_FIG), herido } */
const firmaAdorno = ad => (!ad ? "" : [ad.bando, ad.rango >= 2 ? ad.rango : 0, ad.cap ? 1 : 0, ad.arma || "", ad.armadura || "", ad.accesorio || "", ad.estandarte || "", ad.herido ? 1 : 0].join("|"));
function pintarAdornos(lienzo, img, info, ad) {
  const x = lienzo.getContext("2d"), LW = lienzo.width, LH = lienzo.height;
  x.imageSmoothingEnabled = false; x.drawImage(img, 0, 0);
  // las dos claves magenta de las tiras (claro y oscuro) son el color del bando
  const im = x.getImageData(0, 0, LW, LH), datos = im.data, hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const cl = hx(ad.bando), os = hx(mezclaHex(ad.bando, "#000000", 0.42));
  let clave = false;
  for (let i = 0; i < datos.length; i += 4) {
    // también los tonos de en medio (los bordes suavizados): se reparten entre el oscuro y el claro según su brillo
    // y las sombras de la clave oscura (más negras) y los brillos de la clara (con algo de verde)
    const R = datos[i], G = datos[i + 1], B = datos[i + 2];
    if (datos[i + 3] < 30 || Math.abs(R - B) > 20 || R < G + 60 || R < 30) continue;
    const q = Math.max(0, Math.min(1, (R - 160) / 95)), osc = Math.min(1, R / 160), brillo = Math.min(0.6, G / 255);
    for (let k = 0; k < 3; k++) { const v = R >= 160 ? os[k] + (cl[k] - os[k]) * q : os[k] * osc; datos[i + k] = Math.round(v + (255 - v) * brillo); }
    clave = true;
  }
  if (clave) x.putImageData(im, 0, 0);
  const op = (X, Y) => X >= 0 && Y >= 0 && X < LW && Y < LH && datos[(Y * LW + X) * 4 + 3] > 100;
  const px = (X, Y, col) => { x.fillStyle = col; x.fillRect(X, Y, 1, 1); };
  const R = id => (id && RELIQUIA_FIG[id]) || null, arm = R(ad.armadura), pend = R(ad.estandarte), arma = R(ad.arma), joya = R(ad.accesorio);
  const manto = arm && arm[0] === "manto";
  const n = info.fotos.length, w = info.w;
  for (let f = 0; f < n; f++) {
    const x0 = f * w, ax = x0 + Math.round(info.px), py = Math.round(info.py);
    let top = -1; for (let Y = 0; Y < LH && top < 0; Y++) for (let X = x0; X < x0 + w; X++) if (op(X, Y)) { top = Y; break; }
    if (top < 0) continue;
    const alto = py - top, hom = top + Math.round(alto * 0.3), cin = top + Math.round(alto * 0.62);
    // el tramo de figura de esa fila que pasa por el eje del cuerpo (o el más cercano)
    const tramo = Y => { let X = ax; for (let d = 0; d <= 4 && !op(X, Y); d++) X = op(ax - d, Y) ? ax - d : op(ax + d, Y) ? ax + d : X; if (!op(X, Y)) return null; let a = X, b = X; while (a > x0 && op(a - 1, Y) && ax - a < 9) a--; while (b < x0 + w - 1 && op(b + 1, Y) && b - ax < 9) b++; return [a, b]; };
    const espalda = Y => { const t = tramo(Y); return t ? t[0] : ax - 3; };
    // --- detrás de la figura (solo se ve por donde no hay figura)
    x.globalCompositeOperation = "destination-over";
    if (ad.rango >= 2 || ad.cap || manto) {                           // la capa: asoma por la espalda, más ancha abajo
      const tela = manto ? arm[1] : mezclaHex(ad.cap ? ad.bando : "#5a4a5e", "#141018", ad.cap ? 0.35 : 0.2), ribete = METAL_RANGO[ad.rango] || null;
      for (let Y = hom; Y <= cin + 3; Y++) {
        const e = espalda(Y), sale = 1 + Math.round((Y - hom) / (cin + 3 - hom) * 2.4);
        for (let k = 1; k <= sale; k++) px(e - k, Y, ribete && ad.rango >= 3 && (k === sale || Y === cin + 3) ? ribete : k === sale ? mezclaHex(tela, "#000000", 0.35) : tela);
        for (let X = e; X <= ax + 2; X++) px(X, Y, tela);              // y por dentro, entre las piernas o bajo los brazos
      }
    }
    if (ad.cap || pend) {                                              // el estandarte: asta a la espalda y la tela arriba
      const colT = pend ? pend[1] : ad.bando, colD = pend ? pend[2] : "#f0e6c8", X = espalda(hom + 2) - 2, y0 = Math.max(0, top - 9);
      for (let Y = y0; Y <= py - 2; Y++) px(X, Y, "#5a3e26");
      px(X, y0 - 1, "#e3bb4e");
      for (let j = 0; j < 6; j++) for (let i = 1; i <= 7 - (j > 3 ? (j - 3) * 2 : 0); i++) px(X - i, y0 + j, j === 0 || i === 1 ? mezclaHex(colT, "#000000", 0.35) : j === 2 && i > 2 && i < 6 ? colD : colT);
    }
    if (arma) {                                                        // cruzada a la espalda: asoma por encima del hombro
      const a = [espalda(cin) - 1, cin], b = [ax + 4, top - 3], N = 24;
      for (let i = 0; i <= N; i++) { const t = i / N, X = Math.round(a[0] + (b[0] - a[0]) * t), Y = Math.round(a[1] + (b[1] - a[1]) * t); px(X, Y, arma[0] === "arco" ? arma[1] : t > 0.7 ? arma[1] : arma[2]); }
    }
    if (arm && arm[0] === "escudo") {                                  // el escudo a la espalda
      const cx = espalda(hom + 4) - 1, cy = hom + 4;
      for (let Y = cy - 4; Y <= cy + 4; Y++) for (let X = cx - 4; X <= cx + 4; X++) { const d = Math.hypot(X - cx, Y - cy); if (d <= 4.2) px(X, Y, d > 3.2 ? arm[2] : arm[1]); }
    }
    // --- encima de la figura
    x.globalCompositeOperation = "source-atop";
    if (arm && arm[0] === "coraza") {                                  // el peto, solo sobre el cuerpo
      const t = tramo(hom + 2) || [ax - 3, ax + 3];
      for (let Y = hom + 1; Y <= hom + 5; Y++) for (let X = Math.max(t[0], ax - 4); X <= Math.min(t[1], ax + 4); X++) px(X, Y, Y === hom + 1 || X === ax + 4 ? arm[2] : Y === hom + 2 && X < ax ? "#d8dce2" : arm[1]);
    }
    if (ad.herido) {                                                   // la venda cruzada en el pecho, con la sangre calada
      // con su borde oscuro, para que se lea también sobre ropa clara
      for (let k = 0; k <= 7; k++) { px(ax - 4 + k, hom + k, "#4a3a2a"); px(ax - 4 + k, hom + 1 + k, k % 3 === 2 ? "#c9c0aa" : "#efe8d6"); px(ax - 4 + k, hom + 2 + k, "#4a3a2a"); }
      px(ax, hom + 4, "#9a1414"); px(ax + 1, hom + 4, "#b01c1c"); px(ax, hom + 5, "#7a1010"); px(ax + 1, hom + 6, "#7a1010");
      px(ax - 2, cin, "#7a1010"); px(ax - 2, cin + 1, "#5a0c0c"); px(ax + 2, cin - 2, "#7a1010");
    }
    x.globalCompositeOperation = "source-over";
    if (joya) { px(ax, hom, joya[1]); px(ax + 1, hom, joya[2]); }       // la joya al cuello
    if (arm && arm[0] === "yelmo") {                                   // la cimera con su pluma
      const t = tramo(top + 1) || [ax - 1, ax + 1], cx = Math.round((t[0] + t[1]) / 2);
      [[0, -1], [-1, -2], [0, -2], [-1, -3], [-2, -3], [-2, -4]].forEach(([dx, dy]) => px(cx + dx, top + dy, arm[1])); px(cx, top, arm[2]);
    }
  }
}
/* La racha: tras cuatro bajas seguidas, un fuego semitransparente del color de su facción arde detrás de la figura.
   Se apaga a los tres turnos sin atacar (lo cuenta el motor: rachaN, rachaT). Cuatro fotogramas de lenguas en pixel art,
   en blanco y gris: el color lo pone el material */
const lienzosFuego = new Map();
/* El fuego al tamaño de píxel de las figuras: w × h píxeles por fotograma, cuatro fotogramas */
function fuegoLienzo(w, h) {
  const k = w + "x" + h; if (lienzosFuego.has(k)) return lienzosFuego.get(k);
  const F = 4, L = document.createElement("canvas"); L.width = w * F; L.height = h; lienzosFuego.set(k, L);
  const x = L.getContext("2d");
  let a = 97 + w * 7 + h; const rn = () => { a = (a * 1103515245 + 12345) >>> 0; return a / 4294967296; };
  // lenguas cada 5 o 6 píxeles; las de en medio, más altas
  const paso = Math.max(5, Math.round(w / 6)), lenguas = [];
  for (let c = paso * 0.6; c < w - 2; c += paso * (0.8 + rn() * 0.4)) { const d = Math.abs(c - w / 2) / (w / 2); lenguas.push([c, (1 - d * d * 0.75) * (0.75 + rn() * 0.25), paso * (0.62 + rn() * 0.2), rn() * 6]); }
  for (let f = 0; f < F; f++) {
    const fase = f * Math.PI / 2;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const Y = (h - 1 - j) / h; let mejor = 0;
      lenguas.forEach(([cx, alto, ancho, ph]) => {
        const hh = alto * (0.82 + 0.18 * Math.sin(fase + ph));
        if (Y > hh) return;
        const q = Y / hh, eje = cx + Math.sin(q * 3 + fase + ph) * 1.3 * q, r = ancho * (1.15 - q * 1.05);
        const d = Math.abs(i + 0.5 - eje) / Math.max(0.35, r);
        if (d <= 1) mejor = Math.max(mejor, (1 - d) * (1 - q * 0.55));
      });
      // al pie, una base continua que une las lenguas
      if (Y < 0.22) mejor = Math.max(mejor, (0.22 - Y) / 0.22 * 0.75 * (1 - Math.pow(Math.abs(i - w / 2) / (w / 2), 2)));
      if (mejor <= 0.04) continue;
      x.fillStyle = mejor > 0.48 ? "rgba(255,255,255,.95)" : mejor > 0.2 ? "rgba(235,235,235,.75)" : "rgba(205,205,205,.45)";
      x.fillRect(f * w + i, j, 1, 1);
    }
    for (let n = 0; n < Math.round(w / 8); n++) { x.fillStyle = "rgba(255,255,255,.85)"; x.fillRect(f * w + 2 + Math.floor(rn() * (w - 4)), Math.floor(rn() * h * 0.3), 1, 1); }   // chispas
  }
  return L;
}
function fuegoDeRacha(t, est, u) {
  const racha = u.dueno >= 0 && (FMo.enRacha ? FMo.enRacha(u) : (u.rachaN || 0) >= 4);
  if (racha && !t.fuego) {
    const fac = est.jugadores[u.dueno] && est.jugadores[u.dueno].faccion, col = (D.FACCIONES[fac] || {}).color || colorDe(u.dueno);
    // tan ancho como el cuerpo y algo más alto que la figura, con píxeles del mismo tamaño que los suyos
    const anchoPx = Math.round(Math.min(t.info.w, (t.info.bw || t.info.w * 0.5) * 1.15 + 8)), altoPx = Math.round((t.info.py - (t.info.top || 0)) * 1.35);
    const tex = new THREE.CanvasTexture(fuegoLienzo(anchoPx, altoPx)); tex.repeat.set(1 / 4, 1);
    tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
    const hF = altoPx * PX, wF = anchoPx * PX;
    const geo = new THREE.PlaneGeometry(wF, hF); geo.translate(0, hF / 2 - 0.05, -0.03);   // detrás de la figura, desde los pies
    t.fuego = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, color: col, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
    t.malla.add(t.fuego); sucio = true;
  } else if (!racha && t.fuego) {
    t.malla.remove(t.fuego); t.fuego.geometry.dispose(); t.fuego.material.map.dispose(); t.fuego.material.dispose(); t.fuego = null; sucio = true;
  }
}
/* La textura de una figura con sus adornos (comparte la imagen con todas las que llevan lo mismo) */
function texturaAdornada(fac, clave, info, ad) {
  const firma = firmaAdorno(ad), k = `${fac}/${clave}|${firma}`;
  let e = adornadas.get(k);
  if (!e) {
    const lienzo = document.createElement("canvas"); lienzo.width = info.w * info.fotos.length; lienzo.height = info.h;
    e = { base: new THREE.CanvasTexture(lienzo), figs: [] };
    adornadas.set(k, e);
    const b = texturaDe(fac, clave), ent = texturas.get(fac + "/" + clave); b.dispose();
    const pinta = () => { const img = ent.base.image; if (img && img.width) { lienzo.width = img.width; lienzo.height = img.height; pintarAdornos(lienzo, img, info, ad); e.base.needsUpdate = true; e.figs.forEach(t => { t.needsUpdate = true; }); e.figs = []; e.pintada = true; sucio = true; } };
    if (ent.listo) pinta(); else ent.avisar.push(pinta);
  }
  // cada figura sube su textura cuando la tira ya está pintada (si aún no, al terminar de pintarla)
  const t = new THREE.Texture(); t.source = e.base.source;
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  if (e.pintada) t.needsUpdate = true; else e.figs.push(t);
  return t;
}
let vegetacionActual = [], ocultasVeg = [];
const PUERTAS = new Map();            // casilla con sitio -> ángulo hacia donde abre su puerta (0 = +z)
const CERO_M = new THREE.Matrix4().makeScale(0, 0, 0);
/* Aparta los árboles que pisaría una tropa (en la partida las tropas se mueven: los de antes vuelven a su sitio) */
function despejarTropas() {
  if (!partida || !vegetacionActual.length) return;
  const tocadas = new Set();
  ocultasVeg.forEach(o => { o.im.setMatrixAt(o.n, o.m); tocadas.add(o.im); });
  ocultasVeg = [];
  const puntos = [...partida.vis.values()].filter(t => !t.vuela && !t.barco && !t.muerta).map(t => [t.aro.position.x, t.aro.position.z, 0.95 + (t.grande > 1 ? 0.5 : 0) + (t.n > 1 ? 0.25 : 0)]);
  const enRecinto = new Set(); modelosCiudad.forEach(m => { if (m.recinto) m.recinto.forEach(q => enRecinto.add(q.x + "," + q.y)); });
  if (partida.est && partida.est.asalto) { Object.keys(partida.est.asalto.recintoK || {}).forEach(k => enRecinto.add(k)); (partida.est.muros || []).forEach(m => enRecinto.add(m.x + "," + m.y)); ((partida.est.asalto.decor || {}).camino || []).forEach(p => enRecinto.add(p.x + "," + p.y)); (partida.est.asalto.llegada || []).forEach(p => { if ((p.x + p.y) % 3 === 0) enRecinto.add(p.x + "," + p.y); }); }
  vegetacionActual.forEach(({ im, lista }) => lista.forEach((o, n) => {
    if (enRecinto.size && enRecinto.has(Math.floor(casU(o.p.x)) + "," + Math.floor(casV(o.p.z)))) { const m = new THREE.Matrix4(); im.getMatrixAt(n, m); ocultasVeg.push({ im, n, m }); im.setMatrixAt(n, CERO_M); tocadas.add(im); return; }
    for (const [x, z, r] of puntos) if (Math.abs(o.p.x - x) < r && Math.abs(o.p.z - z) < r && Math.hypot(o.p.x - x, o.p.z - z) < r) {
      const m = new THREE.Matrix4(); im.getMatrixAt(n, m); ocultasVeg.push({ im, n, m }); im.setMatrixAt(n, CERO_M); tocadas.add(im); break;
    }
  }));
  tocadas.forEach(im => { im.instanceMatrix.needsUpdate = true; });
  if (tocadas.size) renderer.shadowMap.needsUpdate = true;
}
let tropas = [], rehacerNucleo = null, verTropas = true, FIG = null, FAB = null, nucleoNivel = 1, pintarNiebla = null, nieblaTile = null, pintarTerritorio = null, recolorFronteras = null;
/* Las escuadras: de una a cuatro figuras según la vida. Huecos de la formación (en anchos de figura) para cada número */
const FORMACION = { 1: [[0, 0]], 2: [[-0.5, 0.15], [0.5, -0.15]], 3: [[0, -0.42], [-0.55, 0.32], [0.55, 0.32]], 4: [[-0.5, -0.4], [0.5, -0.4], [-0.5, 0.45], [0.5, 0.45]] };
const caidas = [];
/* Las tropas grandes van solas y mucho más grandes: pesan, respiran despacio, levantan polvo y hacen temblar el suelo */
const GRANDES = { coloso: 1.8, golem: 1.7, graug: 1.8, tortuga: 1.6, nodriza: 1.6, escorpion: 1.4, carro: 1.45, automata: 1.25, quimera: 1.3, kirin: 1.25, wyvern: 1.3, caragor: 1.3, oso: 1.2 };
const PIEDRA_ALTO = new Map();
const PUENTE_ALTO = new Map();
const ESCALAS = new Set();       // "x,y|dx,dy": escalas apoyadas en la muralla durante el asalto (evento «escala»)   // casilla -> altura del tablero de un puente (río, puente levadizo bajado) por donde se pasa   // casilla -> altura de la pieza de piedra (muralla, puerta, torre) sobre la que se sube una tropa
let temblor = 0;            // sacudida de la cámara (pasos y golpes de los grandes)          // figuras que sobran al perder vida: se desploman y desaparecen
const banderas = new Map();

/* ---------------------------------------------------------------- el mundo */
let mundo = null, mapa = null, alturas = null, GW = 0, GH = 0, anchoM = 0, altoM = 0, opcionesMapa = null;
let agua = null, nucleo = null, rejilla = null, fronteras = null, marca = null, nombres = [], animados = [];
const ALT = { llanura: 0.3, bosque: 0.4, montana: 0.62, desierto: 0.32, magica: 0.36, huesos: 0.3, agua: -0.42, foso: 0.3, vacio: -1.5 };
const SUELO = {
  llanura: [0.42, 0.52, 0.25], bosque: [0.23, 0.33, 0.16], montana: [0.46, 0.43, 0.38], desierto: [0.8, 0.67, 0.42],
  magica: [0.4, 0.36, 0.56], huesos: [0.62, 0.59, 0.52], agua: [0.2, 0.29, 0.26], foso: [0.33, 0.36, 0.22], vacio: [0.06, 0.12, 0.16]
};
/* Cada lugar con su cielo, sus nubes, su luz, el brillo de las grietas y sus motas en el aire */
const ATMOS = {
  reinos: { arriba: "#35577f", horizonte: "#e8c89c", nubes: "#f6ead6", niebla: "#d9c6a8", brillo: "#ffd27a", agua: 0x23607e, sol: 0xffe2b8, solI: 2.3, cieloL: 0xd8e4ff, sueloL: 0x5a4632, motas: "#fff1c0", motasSuben: true },
  muertos: { arriba: "#161c1b", horizonte: "#66705f", nubes: "#59625b", niebla: "#4e574f", brillo: "#9cff7a", agua: 0x34403a, sol: 0xc8d8c0, solI: 1.5, cieloL: 0xa8b8a8, sueloL: 0x2a2a26, motas: "#b9bbb2", motasSuben: false },
  jardin: { arriba: "#24697a", horizonte: "#f4c3c9", nubes: "#fde6ee", niebla: "#e9c7cf", brillo: "#ff8ad8", agua: 0x2a7f8a, sol: 0xfff0e0, solI: 2.2, cieloL: 0xd8fff0, sueloL: 0x3e5a2a, motas: "#fff6a8", motasSuben: true },
  archivo: { arriba: "#30261f", horizonte: "#d6b088", nubes: "#d8c1a0", niebla: "#bba083", brillo: "#7ff3ff", agua: 0x2c5a66, sol: 0xffd8a0, solI: 2.0, cieloL: 0xe8d8c0, sueloL: 0x4a3a2a, motas: "#fff4dc", motasSuben: true },
  horizonte: { arriba: "#0b0516", horizonte: "#4a2a6a", nubes: "#3c2752", niebla: "#2c1c40", brillo: "#c48aff", agua: 0x2a2a5a, sol: 0xd8c8ff, solI: 1.8, cieloL: 0xb9a8ff, sueloL: 0x2a1a3a, motas: "#e8d8ff", motasSuben: true }
};
const ROCA = [0.43, 0.4, 0.36], NIEVE = [0.93, 0.95, 0.97], ARENA = [0.8, 0.72, 0.52], CAMINO = [0.5, 0.41, 0.29];

/* De casillas a mundo y al revés. La casilla (x, y) ocupa [x, x+1) × [y, y+1) */
const mundoX = u => (u - anchoM / 2) * T, mundoZ = v => (v - altoM / 2) * T;
const casU = X => X / T + anchoM / 2, casV = Z => Z / T + altoM / 2;
const casilla = (x, y) => (x < 0 || y < 0 || x >= anchoM || y >= altoM ? null : mapa.casillas[y][x]);
/* La altura del relieve en un punto del mundo (bilineal sobre la rejilla) */
function altura(X, Z) {
  if (!alturas) return 0;
  const fi = (casU(X) + MG) * R, fj = (casV(Z) + MG) * R;
  const i = Math.max(0, Math.min(GW - 2, Math.floor(fi))), j = Math.max(0, Math.min(GH - 2, Math.floor(fj)));
  const tx = Math.max(0, Math.min(1, fi - i)), ty = Math.max(0, Math.min(1, fj - j));
  const a = alturas[j * GW + i], b = alturas[j * GW + i + 1], c = alturas[(j + 1) * GW + i], d = alturas[(j + 1) * GW + i + 1];
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}
const enSuelo = (u, v, alto = 0) => new THREE.Vector3(mundoX(u), Math.max(altura(mundoX(u), mundoZ(v)), 0) + alto, mundoZ(v));

function liberar(o) {
  o.traverse(n => {
    if (n.geometry) n.geometry.dispose();
    if (n.material) (Array.isArray(n.material) ? n.material : [n.material]).forEach(m => { if (m.map) m.map.dispose(); if (m.normalMap) m.normalMap.dispose(); m.dispose(); });
  });
}

/* El mapa de una partida en curso, con la forma que da el generador */
function mapaDeEst(e) {
  const ciudadAqui = (x, y) => Object.values(e.ciudades).some(c => c.x === x && c.y === y);
  const caps = e.capitales.filter(c => e.modo !== "asalto" || ciudadAqui(c.x, c.y)).map(c => ({ x: c.x, y: c.y })), esCap = (x, y) => caps.some(c => c.x === x && c.y === y);
  const ruinas = []; e.casillas.forEach((f, y) => f.forEach((c, x) => { if (c.est === "ruinas") ruinas.push({ x, y }); }));
  // las regiones de un asalto (o de cualquier estado hecho a mano) pueden venir sin sitio ni tipo: se completan sin tocar el estado
  const regiones = e.regiones.map((rg, i) => {
    if (rg.sitio && rg.tipo) return rg;
    let sx = 0, sy = 0, n = 0; e.casillas.forEach((f, y) => f.forEach((c, x) => { if (c.region === i) { sx += x; sy += y; n++; } }));
    const ci = Object.values(e.ciudades).find(c => c.region === i);
    return Object.assign({}, rg, { sitio: rg.sitio || (ci ? { x: ci.x, y: ci.y } : { x: Math.round(sx / Math.max(1, n)), y: Math.round(sy / Math.max(1, n)) }), tipo: rg.tipo || "estable" });
  });
  const nucleo = e.nucleo && e.nucleo.x >= 0 && e.nucleo.y >= 0 && e.nucleo.x < e.ancho && e.nucleo.y < e.alto ? e.nucleo : null;
  return { ancho: e.ancho, alto: e.alto, casillas: e.casillas, regiones, costuras: e.costuras || [], capitales: caps, nucleo, asalto: e.modo === "asalto",
    decor: e.modo === "asalto" && e.asalto ? Object.assign({ camino: [], caminoDentro: [], puentesRio: [], vado: [], tiendas: [] }, e.asalto.decor || {}, { puente: e.asalto.puente || null, campamento: e.asalto.campamento || [], zonas: e.asalto.zonas || [], recintoK: e.asalto.recintoK || {} }) : null,
    sitios: Object.values(e.ciudades).filter(c => !esCap(c.x, c.y)).map(c => ({ x: c.x, y: c.y })), fortalezas: (e.fortalezas || []).map(f => ({ x: f.x, y: f.y })), ruinas };
}
/* Junta las piezas de un grupo en una malla por material (menos llamadas de dibujo: el PC del usuario es una gráfica
   integrada). El grupo debe estar sin transformar y sin padre. */
const fundir = raiz => {
  raiz.updateMatrixWorld(true);
  const grupos = new Map();
  raiz.traverse(o => {
    if (!o.isMesh) return;
    const k = o.material.uuid; if (!grupos.has(k)) grupos.set(k, { m: o.material, gs: [] });
    const gg = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    gg.applyMatrix4(o.matrixWorld); grupos.get(k).gs.push(gg); o.geometry.dispose();
  });
  const out = new THREE.Group();
  grupos.forEach(({ m, gs }) => {
    let n = 0; gs.forEach(x => n += x.attributes.position.count);
    const pos = new Float32Array(n * 3); let o = 0;
    gs.forEach(x => { pos.set(x.attributes.position.array, o); o += x.attributes.position.count * 3; x.dispose(); });
    const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); bg.computeVertexNormals();
    const me = new THREE.Mesh(bg, m); me.castShadow = me.receiveShadow = true; out.add(me);
  });
  return out;
};
function construir(op, partidaEst) {
  if (mundo) { escena.remove(mundo); liberar(mundo); }
  nombres.forEach(n => n.el.remove()); nombres = []; animados = []; banderas.clear();
  modelosCiudad.clear(); ESCALAS.clear();
  placas.forEach(p => p.el.remove()); placas.clear(); insignias.forEach(i => i.el.remove()); insignias.clear(); elementos = null; FIRMAS.duenos = ""; FIRMAS.elementos = ""; tropas.forEach(u => u.tex.dispose()); tropas = []; rehacerNucleo = null;
  opcionesMapa = op;
  mapa = partidaEst ? mapaDeEst(partidaEst) : M.generarMapa(op.semilla, op.tipo, { bandos: op.bandos, forma: op.forma, tamano: op.tamano });
  anchoM = mapa.ancho; altoM = mapa.alto;
  // en un asalto el tablero es pequeño y rectangular: alrededor, dos casillas de tierra fuera de juego (lo que hay en el borde,
  // sin agua ni foso) para que la isla no termine justo donde acaban la muralla y el campo
  const DEC = mapa.decor, aguaVista = new Set(), fosoVisto = new Set();
  if (DEC) { if (!DEC.rioLinea) DEC.puentesRio.concat(DEC.vado).forEach(p => aguaVista.add(p.x + "," + p.y)); if (DEC.puente) fosoVisto.add(DEC.puente.x + "," + DEC.puente.y); }
  const casillaT = !mapa.asalto ? casilla : (x, y) => {
    const c = casilla(x, y);
    if (c && aguaVista.has(x + "," + y)) return { t: "agua", region: c.region, est: null };
    if (c && fosoVisto.has(x + "," + y)) return { t: "foso", region: c.region, est: null };
    if (c) return c;
    if (x < -2 || y < -2 || x >= anchoM + 2 || y >= altoM + 2) return null;
    const b = casilla(Math.max(0, Math.min(anchoM - 1, x)), Math.max(0, Math.min(altoM - 1, y)));
    return { t: b.t === "agua" || b.t === "foso" || b.t === "vacio" ? "llanura" : b.t, region: b.region, est: null };
  };
  const at = ATMOS[op.tipo] || ATMOS.reinos, brilloRGB = hexRgb(at.brillo);
  mundo = new THREE.Group(); escena.add(mundo);
  const rnd = azar(op.semilla * 31 + 7);
  const n1 = hacerRuido(op.semilla + 1), n2 = hacerRuido(op.semilla + 2), n3 = hacerRuido(op.semilla + 3), n4 = hacerRuido(op.semilla + 4);

  // Qué región es de qué bando al empezar: la de cada capital
  const duenoRegion = mapa.regiones.map(rg => (rg.capitalDe === null || rg.capitalDe === undefined ? null : rg.capitalDe));
  const asentamientos = [];
  mapa.capitales.forEach((p, k) => asentamientos.push({ x: p.x, y: p.y, tipo: "capital", bando: k }));
  mapa.sitios.forEach(p => asentamientos.push({ x: p.x, y: p.y, tipo: "ciudad" }));
  mapa.fortalezas.forEach(p => asentamientos.push({ x: p.x, y: p.y, tipo: "fortaleza" }));
  if (mapa.nucleo) asentamientos.push({ x: mapa.nucleo.x, y: mapa.nucleo.y, tipo: "nucleo" });

  // ---- 1. Rejillas finas: altura base, color y máscaras por terreno, desenfocadas para que todo se funda
  GW = (anchoM + 2 * MG) * R + 1; GH = (altoM + 2 * MG) * R + 1;
  const N = GW * GH;
  const base = new Float32Array(N), mMont = new Float32Array(N), mBosq = new Float32Array(N), mDes = new Float32Array(N), mPlano = new Float32Array(N);
  const cr = new Float32Array(N), cg = new Float32Array(N), cb = new Float32Array(N);
  const nv = new Float32Array(N), regV = new Int16Array(N).fill(-1);
  const altVacio = ALT.vacio;
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const k = j * GW + i, u = i / R - MG, v = j / R - MG;
    const c = casillaT(Math.floor(u), Math.floor(v)), t = c ? c.t : "vacio";
    base[k] = t === "vacio" ? altVacio : ALT[t];
    mMont[k] = t === "montana" ? 1 : 0; mBosq[k] = t === "bosque" ? 1 : 0; mDes[k] = t === "desierto" ? 1 : 0;
    mPlano[k] = c && c.est ? 1 : 0;
    nv[k] = t === "vacio" ? 0 : 1; regV[k] = c ? c.region : -1;
    let col = SUELO[t] || SUELO.llanura;
    if (DEC && DEC.recintoK && DEC.recintoK[Math.floor(u) + "," + Math.floor(v)]) col = mezclar(col, [0.56, 0.49, 0.36], 0.75);
    const dr = c && c.region >= 0 && t !== "agua" && t !== "vacio" ? duenoRegion[c.region] : null;
    if (dr !== null && !partidaEst) col = mezclar(col, hexRgb(COLORES_BANDO[dr % 8]), 0.13);
    cr[k] = col[0]; cg[k] = col[1]; cb[k] = col[2];
  }
  const bD = desenfocar(base, GW, GH, Math.round(R * 0.45)), mmD = desenfocar(mMont, GW, GH, 1), mbD = desenfocar(mBosq, GW, GH, 2), mdD = desenfocar(mDes, GW, GH, 2), mpD = desenfocar(mPlano, GW, GH, 1);
  const crD = desenfocar(cr, GW, GH, 2), cgD = desenfocar(cg, GW, GH, 2), cbD = desenfocar(cb, GW, GH, 2);

  // ---- 1b. El fragmento flota: lo que no es vacío (más un poco de orilla irregular) es la isla; fuera, el abismo
  // La silueta sigue a la tierra, no al rectángulo del mapa: dentro queda lo que está a menos de unas dos casillas de tierra
  // (el mar de alrededor, con la orilla irregular) y todo el agua del mapa que esté cerca
  const dT = new Float32Array(N).fill(1e9);
  for (let k = 0; k < N; k++) { const i = k % GW, j = (k / GW) | 0, c = casillaT(Math.floor(i / R - MG), Math.floor(j / R - MG)); if (c && c.t !== "vacio" && c.t !== "agua") dT[k] = 0; }
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const k = j * GW + i; if (i > 0) dT[k] = Math.min(dT[k], dT[k - 1] + 1); if (j > 0) dT[k] = Math.min(dT[k], dT[k - GW] + 1); if (i > 0 && j > 0) dT[k] = Math.min(dT[k], dT[k - GW - 1] + 1.414); if (i < GW - 1 && j > 0) dT[k] = Math.min(dT[k], dT[k - GW + 1] + 1.414); }
  for (let j = GH - 1; j >= 0; j--) for (let i = GW - 1; i >= 0; i--) { const k = j * GW + i; if (i < GW - 1) dT[k] = Math.min(dT[k], dT[k + 1] + 1); if (j < GH - 1) dT[k] = Math.min(dT[k], dT[k + GW] + 1); if (i < GW - 1 && j < GH - 1) dT[k] = Math.min(dT[k], dT[k + GW + 1] + 1.414); if (i > 0 && j < GH - 1) dT[k] = Math.min(dT[k], dT[k + GW - 1] + 1.414); }
  const conMar = op.tipo !== "horizonte", dentro = new Uint8Array(N), nvD = new Float32Array(N);
  for (let j = 2; j < GH - 2; j++) for (let i = 2; i < GW - 2; i++) {
    const k = j * GW + i, d = dT[k] / R, ru = n4(i / R * 0.7 + 40, j / R * 0.7) - 0.5;
    const lim = conMar ? 2.15 + ru * 1.5 : 0.35 + ru * 0.5;
    dentro[k] = d < lim || (conMar && nv[k] && d < 3.3) ? 1 : 0;
    nvD[k] = Math.max(0, lim - d);                   // crece hacia dentro: su pendiente apunta al interior
  }
  // Cada provincia es una placa: las estables quedan a nivel; las oníricas y, más aún, las imposibles se levantan y se inclinan
  const placa = mapa.regiones.map(rg => {
    const f = rg.tipo === "imposible" ? 1 : rg.tipo === "onirico" ? 0.45 : 0, a = rnd() * Math.PI * 2;
    return { alto: f * (0.12 + rnd() * 0.12), cx: rg.sitio.x + 0.5, cy: rg.sitio.y + 0.5, ix: Math.cos(a) * f * 0.04, iy: Math.sin(a) * f * 0.04 };
  });
  const tierraT = c => c && c.t !== "vacio" && c.t !== "agua";
  /* Distancia (en casillas) a la grieta más cercana entre dos provincias de tierra */
  const ondaU = (u, v) => (n1(u * 1.6 + 7, v * 1.6) - 0.5) * 0.55, ondaV = (u, v) => (n1(u * 1.6, v * 1.6 + 13) - 0.5) * 0.55;
  const grieta = (u0, v0) => {
    const u = u0 + ondaU(u0, v0), v = v0 + ondaV(u0, v0);
    const x = Math.floor(u), y = Math.floor(v), c = casilla(x, y);
    if (!tierraT(c)) return 9;
    const fu = u - x, fv = v - y, otra = (dx, dy) => { const o = casilla(x + dx, y + dy); return tierraT(o) && o.region !== c.region; };
    let d = 9;
    if (otra(-1, 0)) d = Math.min(d, fu); if (otra(1, 0)) d = Math.min(d, 1 - fu); if (otra(0, -1)) d = Math.min(d, fv); if (otra(0, 1)) d = Math.min(d, 1 - fv);
    if (otra(-1, -1)) d = Math.min(d, Math.hypot(fu, fv)); if (otra(1, -1)) d = Math.min(d, Math.hypot(1 - fu, fv));
    if (otra(-1, 1)) d = Math.min(d, Math.hypot(fu, 1 - fv)); if (otra(1, 1)) d = Math.min(d, Math.hypot(1 - fu, 1 - fv));
    return d;
  };
  const dGrieta = new Float32Array(N);

  // ---- 2. Altura: montañas de cresta, lomas en el bosque, dunas en el desierto; llano bajo los asentamientos
  alturas = new Float32Array(N);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const k = j * GW + i, u = i / R - MG, v = j / R - MG;
    let h = bD[k];
    const m = mmD[k];
    if (m > 0.01) { let cr2 = 1 - Math.abs(2 * fbm(n1, u * 1.35, v * 1.35, 5) - 1); cr2 *= cr2; h += Math.pow(m, 1.6) * (0.22 + 1.05 * cr2); }
    h += mbD[k] * 0.14 * fbm(n2, u * 2.2, v * 2.2, 3);
    h += mdD[k] * 0.11 * (0.5 + 0.5 * Math.sin(u * 4.3 + v * 1.4 + fbm(n3, u * 0.8, v * 0.8, 3) * 7));
    if (bD[k] > 0) h += 0.07 * (fbm(n4, u * 1.4, v * 1.4, 3) - 0.5);
    const p = Math.min(1, mpD[k] * 1.7);
    if (p > 0) h = h * (1 - p) + (Math.max(bD[k], 0.12) + 0.05) * p;
    const cw = casilla(Math.floor(u + ondaU(u, v)), Math.floor(v + ondaV(u, v))), rg = cw && cw.t !== "vacio" ? cw.region : regV[k];
    if (rg >= 0 && h > -0.1) { const pl = placa[rg], w = suave(-0.1, 0.15, h); h += (pl.alto + pl.ix * (u - pl.cx) + pl.iy * (v - pl.cy)) * w; }
    const dg = grieta(u, v); dGrieta[k] = dg;
    if (dg < 0.25) h -= 0.34 * (1 - suave(0, 0.22, dg));
    alturas[k] = h;
  }
  // El río de un asalto: se excava siguiendo su línea, de casi una casilla de ancho, para que corra entero
  if (DEC && DEC.rioLinea && DEC.rioLinea.length > 1) {
    const RL = DEC.rioLinea;
    for (let k = 0; k < N; k++) {
      const i = k % GW, j = (k / GW) | 0, u = i / R - MG, v = j / R - MG;
      let d = 9;
      for (let q = 0; q < RL.length - 1; q++) { const a = RL[q], b = RL[q + 1]; if (v < Math.min(a.y, b.y) - 1.5 || v > Math.max(a.y, b.y) + 1.5) continue; const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((u - a.x) * dx + (v - a.y) * dy) / (dx * dx + dy * dy))); d = Math.min(d, Math.hypot(u - a.x - dx * t, v - a.y - dy * t)); }
      const f = 1 - suave(0.32, 0.62, d + (n2(u * 2, v * 2) - 0.5) * 0.15);
      if (f > 0) alturas[k] = alturas[k] * (1 - f) - 0.24 * f;
    }
  }
  // El foso: una zanja recta con el fondo bajo el agua; las paredes caen en un décimo de casilla
  const esFoso = (x, y) => { const c = casillaT(x, y); return !!c && c.t === "foso" && casilla(x, y); };
  for (let k = 0; k < N; k++) {
    const i = k % GW, j = (k / GW) | 0, u = i / R - MG, v = j / R - MG, x = Math.floor(u), y = Math.floor(v);
    if (!esFoso(x, y)) continue;
    const fu = u - x, fv = v - y;
    let d = 1;
    if (!esFoso(x - 1, y)) d = Math.min(d, fu); if (!esFoso(x + 1, y)) d = Math.min(d, 1 - fu);
    if (!esFoso(x, y - 1)) d = Math.min(d, fv); if (!esFoso(x, y + 1)) d = Math.min(d, 1 - fv);
    const f = suave(0.04, 0.2, d);
    alturas[k] = alturas[k] * (1 - f) - 0.26 * f;
  }
  // El borde del fragmento: un labio de roca que contiene el agua, salvo donde cae en cascada
  const enBorde = k => dentro[k] && (!dentro[k - 1] || !dentro[k + 1] || !dentro[k - GW] || !dentro[k + GW]);
  const cascadas = [];
  for (let k = 0; k < N; k++) {
    if (!enBorde(k)) continue;
    const i = k % GW, j = (k / GW) | 0, u = i / R - MG, v = j / R - MG;
    let mojado = false;
    for (let dj = -2; dj <= 2 && !mojado; dj++) for (let di = -2; di <= 2; di++) { const q = (j + dj) * GW + i + di; if (dentro[q] && alturas[q] < -0.05) { mojado = true; break; } }
    if (mojado && cascadas.length < 6 && rnd() < 0.05 && cascadas.every(o => Math.hypot(o.u - u, o.v - v) > 5)) cascadas.push({ k, u, v });
    alturas[k] = Math.max(alturas[k], 0.12);
  }
  cascadas.forEach(o => { const i = o.k % GW, j = (o.k / GW) | 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const q = (j + dj) * GW + i + di; if (enBorde(q)) alturas[q] = -0.03; } });
  for (let k = 0; k < N; k++) if (!dentro[k]) alturas[k] = -0.5; else if (!conMar) alturas[k] = Math.max(alturas[k], 0.1);

  // ---- 3. La malla del relieve
  const geo = new THREE.PlaneGeometry((GW - 1) / R * T, (GH - 1) / R * T, GW - 1, GH - 1);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const k = j * GW + i;
    pos.setXYZ(k, mundoX(i / R - MG), alturas[k] * ALTO, mundoZ(j / R - MG));
  }
  for (let k = 0; k < N; k++) alturas[k] *= ALTO;       // desde aquí, alturas en unidades del mundo
  // Los vértices del borde se corren hasta la línea de la orilla: sin dientes de sierra
  const empuje = new Map();
  for (let k = 0; k < N; k++) {
    if (!enBorde(k)) continue;
    let gx = nvD[k + 1] - nvD[k - 1], gz = nvD[k + GW] - nvD[k - GW]; const gl = Math.hypot(gx, gz) || 1; gx /= gl; gz /= gl;
    const f = Math.min(nvD[k], 0.9 / R) * T;
    empuje.set(k, [-gx * f, -gz * f]);
    pos.setX(k, pos.getX(k) - gx * f); pos.setZ(k, pos.getZ(k) - gz * f);
  }
  const indice0 = geo.index.array, indice = [];
  for (let q = 0; q < indice0.length; q += 3) if (dentro[indice0[q]] && dentro[indice0[q + 1]] && dentro[indice0[q + 2]]) indice.push(indice0[q], indice0[q + 1], indice0[q + 2]);
  geo.setIndex(indice);
  geo.computeVertexNormals();

  // ---- 3b. La puerta de cada sitio (ciudad, fortaleza, ruinas, Núcleo, costura): hacia la casilla vecina más despejada
  //      (llana, sin agua ni montaña, no más alta). Ahí se abre la muralla y ahí forma la guarnición.
  PUERTAS.clear();
  for (let y = 0; y < altoM; y++) for (let x = 0; x < anchoM; x++) {
    const c = casilla(x, y); if (!c || !c.est) continue;
    const h0 = altura(mundoX(x + 0.5), mundoZ(y + 0.5));
    let mejor = null;
    [[0, 1], [1, 0], [-1, 0], [0, -1]].forEach(([dx, dy], i) => {
      const o = casilla(x + dx, y + dy);
      let p = !o || o.t === "agua" || o.t === "vacio" ? 9 : o.t === "montana" ? 5 : o.t === "bosque" ? 1.2 : o.est ? 2 : 0;
      p += Math.max(0, altura(mundoX(x + dx + 0.5), mundoZ(y + dy + 0.5)) - h0) * 0.8 + i * 0.05;
      if (!mejor || p < mejor.p) mejor = { p, dx, dy };
    });
    PUERTAS.set(x + "," + y, Math.atan2(mejor.dx, mejor.dy));
  }

  // ---- 4. Caminos entre asentamientos (lo más barato a pie) y campos alrededor de las ciudades
  const camino = new Float32Array(N);
  const coste = c => (c ? D.TERRENOS[c.t].mov : 0);
  function ruta(a, b) {
    const dist = new Map(), prev = new Map(), clave = (x, y) => y * 64 + x, abiertos = [[0, a.x, a.y]];
    dist.set(clave(a.x, a.y), 0);
    while (abiertos.length) {
      abiertos.sort((p, q) => p[0] - q[0]);
      const [d, x, y] = abiertos.shift();
      if (x === b.x && y === b.y) break;
      if (d > dist.get(clave(x, y))) continue;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const c = casilla(x + dx, y + dy), mv = coste(c);
        if (!mv) continue;
        const nd = d + mv * (dx && dy ? 1.42 : 1) + 0.3, kk = clave(x + dx, y + dy);
        if (nd < (dist.has(kk) ? dist.get(kk) : 1e9)) { dist.set(kk, nd); prev.set(kk, [x, y]); abiertos.push([nd, x + dx, y + dy]); }
      }
    }
    if (!prev.has(clave(b.x, b.y))) return null;
    const out = [[b.x + 0.5, b.y + 0.5]]; let p = [b.x, b.y];
    while (p[0] !== a.x || p[1] !== a.y) { p = prev.get(clave(p[0], p[1])); out.unshift([p[0] + 0.5, p[1] + 0.5]); }
    return out;
  }
  const pintarRuta = r0 => {
    let r = r0; if (!r || r.length < 2) return;
    for (let pas = 0; pas < 2; pas++) { const s2 = [r[0]]; for (let q = 0; q < r.length - 1; q++) { const [x0, y0] = r[q], [x1, y1] = r[q + 1]; s2.push([x0 * 0.75 + x1 * 0.25, y0 * 0.75 + y1 * 0.25], [x0 * 0.25 + x1 * 0.75, y0 * 0.25 + y1 * 0.75]); } s2.push(r[r.length - 1]); r = s2; }
    for (let q = 0; q < r.length - 1; q++) {
      const [x0, y0] = r[q], [x1, y1] = r[q + 1], dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1;
      const i0 = Math.floor((Math.min(x0, x1) - 0.3 + MG) * R), i1 = Math.ceil((Math.max(x0, x1) + 0.3 + MG) * R), j0 = Math.floor((Math.min(y0, y1) - 0.3 + MG) * R), j1 = Math.ceil((Math.max(y0, y1) + 0.3 + MG) * R);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        if (i < 0 || j < 0 || i >= GW || j >= GH) continue;
        const u = i / R - MG, v = j / R - MG, t = Math.max(0, Math.min(1, ((u - x0) * dx + (v - y0) * dy) / L2)), d = Math.hypot(u - x0 - dx * t, v - y0 - dy * t);
        camino[j * GW + i] = Math.max(camino[j * GW + i], 1 - suave(0.09, 0.2, d));
      }
    }
  };
  if (DEC) { pintarRuta(DEC.camino.map(p => [p.x + 0.5, p.y + 0.5])); pintarRuta(DEC.caminoDentro.map(p => [p.x + 0.5, p.y + 0.5])); }
  const hechas = new Set();
  if (!mapa.asalto) asentamientos.forEach((a, ia) => {
    asentamientos.map((b, ib) => ({ ib, d: Math.hypot(a.x - b.x, a.y - b.y) })).filter(o => o.ib !== ia).sort((p, q) => p.d - q.d).slice(0, 2).forEach(o => {
      const kk = Math.min(ia, o.ib) + ":" + Math.max(ia, o.ib);
      if (hechas.has(kk)) return; hechas.add(kk);
      let r = ruta(a, asentamientos[o.ib]);
      if (!r || r.length < 2) return;
      for (let pas = 0; pas < 2; pas++) {                 // suavizado de Chaikin: curvas en vez de escalones
        const s = [r[0]];
        for (let q = 0; q < r.length - 1; q++) { const [x0, y0] = r[q], [x1, y1] = r[q + 1]; s.push([x0 * 0.75 + x1 * 0.25, y0 * 0.75 + y1 * 0.25], [x0 * 0.25 + x1 * 0.75, y0 * 0.25 + y1 * 0.75]); }
        s.push(r[r.length - 1]); r = s;
      }
      for (let q = 0; q < r.length - 1; q++) {
        const [x0, y0] = r[q], [x1, y1] = r[q + 1];
        const i0 = Math.floor((Math.min(x0, x1) - 0.3 + MG) * R), i1 = Math.ceil((Math.max(x0, x1) + 0.3 + MG) * R);
        const j0 = Math.floor((Math.min(y0, y1) - 0.3 + MG) * R), j1 = Math.ceil((Math.max(y0, y1) + 0.3 + MG) * R);
        const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1;
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          if (i < 0 || j < 0 || i >= GW || j >= GH) continue;
          const u = i / R - MG, v = j / R - MG, t = Math.max(0, Math.min(1, ((u - x0) * dx + (v - y0) * dy) / L2));
          const d = Math.hypot(u - x0 - dx * t, v - y0 - dy * t);
          camino[j * GW + i] = Math.max(camino[j * GW + i], 1 - suave(0.07, 0.17, d));
        }
      }
    });
  });
  const campo = new Map();                                    // casilla de cultivo -> ángulo de los surcos
  if (!mapa.asalto) asentamientos.forEach(a => {
    if (a.tipo === "nucleo" || a.tipo === "fortaleza") return;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const c = casilla(a.x + dx, a.y + dy);
      if ((dx || dy) && c && c.t === "llanura" && !c.est && rnd() < 0.8) campo.set((a.y + dy) * 64 + a.x + dx, rnd() * Math.PI);
    }
  });

  // ---- 5. Color por vértice: el del terreno con roca en las pendientes, nieve arriba, arena en la orilla
  const nor = geo.attributes.normal, colores = new Float32Array(N * 3), tmp = new THREE.Color();
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const k = j * GW + i, u = i / R - MG, v = j / R - MG, h = alturas[k] / ALTO;
    let col = [crD[k], cgD[k], cbD[k]];
    const ang = campo.get(Math.floor(v) * 64 + Math.floor(u));
    if (ang !== undefined) {
      const fu = u - Math.floor(u), fv = v - Math.floor(v), borde = Math.min(fu, fv, 1 - fu, 1 - fv);
      const surco = Math.sin((u * Math.cos(ang) + v * Math.sin(ang)) * Math.PI * 7) > 0;
      const parcela = n2(u * 2.3, v * 2.3) > 0.5;
      const cc = parcela ? (surco ? [0.62, 0.55, 0.3] : [0.7, 0.62, 0.34]) : (surco ? [0.45, 0.55, 0.26] : [0.5, 0.6, 0.29]);
      col = mezclar(col, cc, suave(0.04, 0.14, borde) * 0.85);
    }
    const pend = 1 - nor.getY(k);
    if (h > 0) col = mezclar(col, ROCA, suave(0.22, 0.5, pend) * Math.min(1, mmD[k] * 2 + 0.25));
    col = mezclar(col, NIEVE, suave(1.6, 1.85, h) * (1 - suave(0.45, 0.7, pend)));
    if (bD[k] > -0.2 && h > -0.06 && h < 0.13) col = mezclar(col, ARENA, 1 - suave(0.04, 0.13, h));
    if (camino[k] > 0 && h > 0.05) col = mezclar(col, CAMINO, camino[k] * 0.9);
    if (dGrieta[k] < 0.25) col = mezclar(mezclar(col, [0.16, 0.13, 0.12], 0.6), brilloRGB, (1 - suave(0, 0.2, dGrieta[k])) * 0.55);
    if (enBorde(k)) col = mezclar(col, [0.38, 0.33, 0.28], 0.7);
    if (h < 0) { const f = 0.45 + 0.55 * Math.exp(h * 2.2); col = [col[0] * f, col[1] * f, col[2] * f]; }
    const vr = 0.94 + 0.12 * n3(u * 3.1, v * 3.1);
    tmp.setRGB(col[0] * vr, col[1] * vr, col[2] * vr, THREE.SRGBColorSpace);
    colores[k * 3] = tmp.r; colores[k * 3 + 1] = tmp.g; colores[k * 3 + 2] = tmp.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colores, 3));
  const suelo = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  suelo.receiveShadow = true; suelo.castShadow = true;
  mundo.add(suelo);

  // ---- 6. El agua del fragmento (solo dentro del borde), con un relieve de olas que se desplaza
  const ruidoPer = (P, sem) => {               // ruido periódico: la loseta se repite sin costura
    const val = Array.from({ length: P * P }, (_, q) => ((Math.imul(q + sem, 2654435761) >>> 0) % 1000) / 1000);
    return (x, y, p) => { const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), m = (a, b) => val[(((b % p) + p) % p) * P + (((a % p) + p) % p)];
      const a = m(x0, y0), b = m(x0 + 1, y0), c = m(x0, y0 + 1), d = m(x0 + 1, y0 + 1); return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; };
  };
  if (conMar) {
    const cv = document.createElement("canvas"); cv.width = cv.height = 128;
    const g = cv.getContext("2d"), img = g.createImageData(128, 128), nper = ruidoPer(8, 11);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      const e = 0.12, f = (a, b) => nper(a / 128 * 4, b / 128 * 4, 4) * 0.6 + nper(a / 128 * 8, b / 128 * 8, 8) * 0.4;
      const dx = f(x + 1, y) - f(x - 1, y), dy = f(x, y + 1) - f(x, y - 1);
      const p = (y * 128 + x) * 4; img.data[p] = 128 - dx / e * 60; img.data[p + 1] = 128 - dy / e * 60; img.data[p + 2] = 255; img.data[p + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const olas = new THREE.CanvasTexture(cv); olas.wrapS = olas.wrapT = THREE.RepeatWrapping; olas.repeat.set(6, 6);
    const ga = new THREE.PlaneGeometry((GW - 1) / R * T, (GH - 1) / R * T, GW - 1, GH - 1); ga.rotateX(-Math.PI / 2);
    const pa = ga.attributes.position, uv = ga.attributes.uv;
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const k = j * GW + i; pa.setXYZ(k, pos.getX(k), 0, pos.getZ(k)); uv.setXY(k, i / R / 4, j / R / 4); }
    ga.setIndex(indice);
    agua = new THREE.Mesh(ga, new THREE.MeshPhongMaterial({ color: at.agua, transparent: true, opacity: 0.8, shininess: 90, specular: 0x6a8a9a, normalMap: olas, normalScale: new THREE.Vector2(0.35, 0.35), depthWrite: false }));
    agua.renderOrder = 2; mundo.add(agua);
    animados.push(dt => { olas.offset.x += dt * 0.02; olas.offset.y += dt * 0.012; });
  }

  // ---- 6b. El risco: la roca que cuelga bajo el fragmento, en vetas, estrechándose hacia abajo hasta perderse en las nubes
  {
    const cuenta = new Map();
    for (let q = 0; q < indice.length; q += 3) for (let e = 0; e < 3; e++) {
      const a = indice[q + e], b = indice[q + (e + 1) % 3], kk = a < b ? a * N + b : b * N + a;
      cuenta.set(kk, (cuenta.get(kk) || 0) + 1);
    }
    const FILAS = 9, columnas = new Map(), pos2 = [], col2 = [], idx2 = [];
    const VETAS = [[0.6, 0.48, 0.36], [0.47, 0.38, 0.29], [0.68, 0.58, 0.45], [0.4, 0.33, 0.27]];
    const columna = k => {
      if (columnas.has(k)) return columnas.get(k);
      const i = k % GW, j = (k / GW) | 0, u = i / R - MG, v = j / R - MG;
      let gx = nvD[k + 1] - nvD[k - 1], gz = nvD[k + GW] - nvD[k - GW]; const gl = Math.hypot(gx, gz) || 1; gx /= gl; gz /= gl;
      const X = pos.getX(k), Z = pos.getZ(k), Y = alturas[k], hondo = 10 + fbm(n1, u * 0.3, v * 0.3, 3) * 16, base = pos2.length / 3;
      for (let r = 0; r <= FILAS; r++) {
        const t = r / FILAS, entra = Math.pow(t, 1.5) * (1.5 + hondo * 0.55) - Math.sin(t * Math.PI) * 0.35 + (n3(u * 1.7 + r * 0.9, v * 1.7) - 0.5) * 2.2 * Math.min(1, t * 3);
        const y = Y - (r === 0 ? 0 : 0.15 + t * hondo);
        pos2.push(X + gx * entra, y, Z + gz * entra);
        const veta = VETAS[Math.abs(Math.floor(y * 0.55 + n2(u * 0.8, v * 0.8) * 2.2)) % 4], osc = 1 - t * 0.4;
        const c0 = r === 0 ? [0.3, 0.24, 0.17] : veta;
        tmp.setRGB(c0[0] * osc, c0[1] * osc, c0[2] * osc, THREE.SRGBColorSpace); col2.push(tmp.r, tmp.g, tmp.b);
      }
      columnas.set(k, base); return base;
    };
    cuenta.forEach((n, kk) => {
      if (n !== 1) return;
      const a = Math.floor(kk / N), b = kk % N, ca = columna(a), cb2 = columna(b);
      for (let r = 0; r < FILAS; r++) idx2.push(ca + r, cb2 + r, ca + r + 1, cb2 + r, cb2 + r + 1, ca + r + 1);
    });
    const gr = new THREE.BufferGeometry();
    gr.setAttribute("position", new THREE.Float32BufferAttribute(pos2, 3)); gr.setAttribute("color", new THREE.Float32BufferAttribute(col2, 3)); gr.setIndex(idx2);
    gr.computeVertexNormals();
    const risco = new THREE.Mesh(gr, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true }));
    risco.castShadow = true; risco.receiveShadow = true; mundo.add(risco);
  }

  // ---- 6c. Cascadas por el borde: cortinas de agua que caen y se deshacen
  {
    const cv = document.createElement("canvas"); cv.width = 32; cv.height = 128; const g = cv.getContext("2d");
    for (let x = 0; x < 32; x++) for (let y = 0; y < 128; y++) { const n = (Math.imul(x * 7 + 3, 2654435761) >>> 0) % 100 / 100; g.fillStyle = `rgba(255,255,255,${(0.25 + 0.75 * n * (0.5 + 0.5 * Math.sin(y / 128 * Math.PI * 6 + x))) * (1 - y / 140)})`; g.fillRect(x, y, 1, 1); }
    const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    const matC = new THREE.MeshBasicMaterial({ map: tex, color: 0xdff2ff, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
    cascadas.forEach(o => {
      const k = o.k; let gx = nvD[k + 1] - nvD[k - 1], gz = nvD[k + GW] - nvD[k - GW]; const gl = Math.hypot(gx, gz) || 1; gx /= gl; gz /= gl;
      const alto = 16, c = new THREE.Mesh(new THREE.PlaneGeometry(1.1, alto, 1, 8), matC);
      const pg = c.geometry.attributes.position;
      for (let q = 0; q < pg.count; q++) { const t = (alto / 2 - pg.getY(q)) / alto; pg.setZ(q, -Math.sqrt(t) * 1.4); pg.setX(q, pg.getX(q) * (1 + t * 0.8)); }
      c.position.set(mundoX(o.u) - gx * 0.15, -alto / 2, mundoZ(o.v) - gz * 0.15);
      c.rotation.y = Math.atan2(-gx, -gz); c.renderOrder = 3; mundo.add(c);
    });
    if (cascadas.length) animados.push(dt => { tex.offset.y += dt * 0.9; });
  }

  // ---- 6d. El mar de nubes bajo el fragmento, en dos capas que se mueven a distinto paso
  {
    const cv = document.createElement("canvas"); cv.width = cv.height = 256; const g = cv.getContext("2d"), img = g.createImageData(256, 256), np = ruidoPer(16, 5);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
      const n = np(x / 256 * 4, y / 256 * 4, 4) * 0.55 + np(x / 256 * 8, y / 256 * 8, 8) * 0.3 + np(x / 256 * 16, y / 256 * 16, 16) * 0.15;
      const p = (y * 256 + x) * 4; img.data[p] = img.data[p + 1] = img.data[p + 2] = 255; img.data[p + 3] = Math.max(0, Math.min(255, (n - 0.38) * 700));
    }
    g.putImageData(img, 0, 0);
    [[-11, 0.95, 5, 0.006], [-17, 0.8, 3, -0.004]].forEach(([y, op, rep, vel]) => {
      const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(rep, rep);
      const capa = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshBasicMaterial({ map: tex, color: at.nubes, transparent: true, opacity: op, depthWrite: false }));
      capa.rotation.x = -Math.PI / 2; capa.position.y = y; capa.renderOrder = 1; mundo.add(capa);
      animados.push(dt => { tex.offset.x += dt * vel; tex.offset.y += dt * vel * 0.6; });
    });
  }

  // ---- 7. Vegetación y detalles del suelo (instancias: un solo dibujo por tipo)
  const vegetacion = []; vegetacionActual = vegetacion; ocultasVeg = [];
  const plantar = (geometria, material, lista, sombra = true) => {
    if (!lista.length) return;
    const im = new THREE.InstancedMesh(geometria, material, lista.length), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    lista.forEach((o, n) => {
      e.set(o.rx || 0, o.ry || 0, o.rz || 0); q.setFromEuler(e);
      mt.compose(o.p, q, new THREE.Vector3(o.s, o.sy || o.s, o.s)); im.setMatrixAt(n, mt);
      if (o.c) im.setColorAt(n, tmp.setRGB(o.c[0], o.c[1], o.c[2], THREE.SRGBColorSpace));
    });
    im.castShadow = sombra; im.receiveShadow = true; mundo.add(im); vegetacion.push({ im, lista });
  };
  /* Quita la vegetación de alrededor de un punto (donde se planta una tropa) */
  const despejar = (X, Z, r) => {
    const cero = new THREE.Matrix4().makeScale(0, 0, 0);
    vegetacion.forEach(({ im, lista }) => { let cambia = false; lista.forEach((o, n) => { if (Math.hypot(o.p.x - X, o.p.z - Z) < r) { im.setMatrixAt(n, cero); cambia = true; } }); if (cambia) im.instanceMatrix.needsUpdate = true; });
    renderer.shadowMap.needsUpdate = true;
  };
  const pinos = [], troncos = [], copas = [], cristales = [], costillas = [], piedras = [], craneos = [];
  const libre = (u, v) => { const c = casilla(Math.floor(u), Math.floor(v)); return c && !c.est && camino[Math.round((v + MG) * R) * GW + Math.round((u + MG) * R)] < 0.3; };
  for (let y = 0; y < altoM; y++) for (let x = 0; x < anchoM; x++) {
    const c = casilla(x, y);
    if (!c || c.est) continue;
    const punto = () => { const u = x + 0.12 + rnd() * 0.76, v = y + 0.12 + rnd() * 0.76; return { u, v, p: enSuelo(u, v) }; };
    if (c.t === "bosque" || (c.t === "llanura" && rnd() < 0.12) || (c.t === "montana" && rnd() < 0.5)) {
      const cuantos = Math.round((c.t === "bosque" ? 7 + Math.floor(rnd() * 4) : c.t === "montana" ? 2 : 1 + Math.floor(rnd() * 2)) * DENS);
      for (let n = 0; n < cuantos; n++) {
        const o = punto(); if (!libre(o.u, o.v) || o.p.y > 3.4 * ALTO * 0.5 || o.p.y < 0.1) continue;
        const s = 0.75 + rnd() * 0.5, verde = 0.75 + rnd() * 0.35;
        if (rnd() < (c.t === "montana" ? 1 : 0.55)) pinos.push({ p: o.p.clone().add(new THREE.Vector3(0, 0.38 * s, 0)), s, ry: rnd() * 6, c: [0.17 * verde, 0.32 * verde, 0.2 * verde] });
        else { copas.push({ p: o.p.clone().add(new THREE.Vector3(0, 0.42 * s, 0)), s, sy: s * 0.85, ry: rnd() * 6, c: [0.3 * verde, 0.45 * verde, 0.18 * verde] }); troncos.push({ p: o.p.clone().add(new THREE.Vector3(0, 0.12 * s, 0)), s }); }
      }
    }
    if (c.t === "magica") for (let n = 0; n < Math.round(4 * DENS); n++) { const o = punto(); if (!libre(o.u, o.v)) continue; const s = 0.6 + rnd() * 0.7; cristales.push({ p: o.p.clone().add(new THREE.Vector3(0, 0.15 * s, 0)), s, sy: s * 2.2, rx: (rnd() - 0.5) * 0.5, rz: (rnd() - 0.5) * 0.5, ry: rnd() * 6 }); }
    if (c.t === "huesos") for (let n = 0; n < Math.round(2 * DENS); n++) {
      const o = punto(); if (!libre(o.u, o.v)) continue; const ry = rnd() * 6, s = 0.7 + rnd() * 0.4;
      for (let q = 0; q < 4; q++) costillas.push({ p: o.p.clone().add(new THREE.Vector3(Math.cos(ry) * (q - 1.5) * 0.12 * s, 0, -Math.sin(ry) * (q - 1.5) * 0.12 * s)), s: s * (1 - Math.abs(q - 1.5) * 0.12), ry });
      craneos.push({ p: o.p.clone().add(new THREE.Vector3(Math.cos(ry) * 0.32 * s, 0.07, -Math.sin(ry) * 0.32 * s)), s: s * 0.9 });
    }
    for (let n = 0; n < 2; n++) if ((c.t === "desierto" && rnd() < 0.7) || (c.t === "montana" && rnd() < 0.6) || (c.t === "llanura" && rnd() < 0.15)) {
      const o = punto(); if (libre(o.u, o.v) && o.p.y > 0.05) piedras.push({ p: o.p, s: 0.12 + rnd() * 0.18, sy: 0.08 + rnd() * 0.12, ry: rnd() * 6, c: c.t === "desierto" ? [0.72, 0.58, 0.4] : [0.5, 0.48, 0.44] });
    }
  }
  plantar(new THREE.ConeGeometry(0.2, 0.8, 6), new THREE.MeshLambertMaterial({ color: 0xffffff }), pinos);
  plantar(new THREE.IcosahedronGeometry(0.24, 0), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), copas);
  plantar(new THREE.CylinderGeometry(0.035, 0.05, 0.26, 5), new THREE.MeshLambertMaterial({ color: 0x4a3524 }), troncos, false);
  plantar(new THREE.OctahedronGeometry(0.11, 0), new THREE.MeshStandardMaterial({ color: 0xb48cff, emissive: 0x7a4fd6, emissiveIntensity: 0.9, roughness: 0.3, flatShading: true }), cristales);
  plantar(new THREE.TorusGeometry(0.12, 0.018, 4, 8, Math.PI), new THREE.MeshLambertMaterial({ color: 0xe9e2cf }), costillas, false);
  plantar(new THREE.SphereGeometry(0.06, 6, 4), new THREE.MeshLambertMaterial({ color: 0xe9e2cf }), craneos, false);
  plantar(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), piedras);

  // ---- 8. Asentamientos y lugares del mapa
  const mat = hx => new THREE.MeshLambertMaterial({ color: hx, flatShading: true });
  const PIEDRA = mat(0xb9ae98), PIEDRA_OSC = mat(0x6f675c), MADERA = mat(0x6b4a30), TEJA = mat(0x9a4a32), PIZARRA = mat(0x4b5260), PAJA = mat(0xb89a58);
  const pieza = (geo, m, x, y, z, o = {}) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); if (o.ry) me.rotation.y = o.ry; if (o.rx) me.rotation.x = o.rx; if (o.rz) me.rotation.z = o.rz; me.castShadow = true; me.receiveShadow = true; return me; };
  const casa = (g, x, z, s, techo, ry) => {
    g.add(pieza(new THREE.BoxGeometry(0.26 * s, 0.2 * s, 0.2 * s), PIEDRA, x, 0.1 * s, z, { ry }));
    g.add(pieza(new THREE.ConeGeometry(0.21 * s, 0.17 * s, 4), techo, x, 0.285 * s, z, { ry: ry + Math.PI / 4 }));
  };
  const bandera = (g, x, z, alto, colHex, clave) => {
    g.add(pieza(new THREE.CylinderGeometry(0.018, 0.018, alto, 5), MADERA, x, alto / 2, z));
    const tela = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.26, 6, 1), new THREE.MeshLambertMaterial({ color: colHex, side: THREE.DoubleSide }));
    tela.position.set(x + 0.21, alto - 0.15, z); tela.castShadow = true; g.add(tela);
    if (clave) banderas.set(clave, { mat: tela.material, neutro: colHex });
    const p = tela.geometry.attributes.position, x0 = Float32Array.from({ length: p.count }, (_, q) => p.getX(q)), fase = rnd() * 6;
    animados.push((dt, t) => { for (let q = 0; q < p.count; q++) { const d = x0[q] + 0.21; p.setZ(q, Math.sin(t * 2.2 + fase + d * 9) * 0.04 * d * 2.4); } p.needsUpdate = true; });
  };
  /* ---- Las ciudades de la partida: cada ejército construye a su manera (los mismos estilos que el tablero 2D) y crecen
     con el nivel: más casas, muralla desde el nivel 2, torres, y el edificio principal en las capitales y desde el nivel 3 */
  const KIT_CIUDAD = {
    "":         { muro: 0xb9ae98, techo: [0x9a4a32, 0xb89a58], casa: "casa", centro: "torre", muralla: "piedra", torre: "conica" },
    castillo:   { muro: 0xc4baa6, techo: [0x3d5a8a, 0x9a4a32], casa: "casa", centro: "torreon", muralla: "piedra", torre: "conica" },
    torres:     { muro: 0x4e4664, techo: [0x6a3fb0, 0x45367e], casa: "torreFina", centro: "torreFina", muralla: "ninguna", torre: "fina", extra: "cristales" },
    osario:     { muro: 0xd8d2c0, techo: [0x3a3a40, 0x26262c], casa: "cripta", centro: "aguja", muralla: "huesos", torre: "aguja", extra: "luces" },
    mercader:   { muro: 0xd8c8a0, techo: [0xc8a040, 0x9a4a32], casa: "almacen", centro: "domo", muralla: "piedra", torre: "conica", extra: "estandartes" },
    empalizada: { muro: 0x7a5a3a, techo: [0x5a4a3a, 0x6b5a40], casa: "cabana", centro: "atalaya", muralla: "empalizada", torre: "atalaya" },
    templo:     { muro: 0xf0ece0, techo: [0xd8b04a, 0xb8902a], casa: "casa", centro: "templo", muralla: "piedra", torre: "campanario" },
    noche:      { muro: 0x3a3440, techo: [0x2a2430, 0x4a2a3a], casa: "casaNoche", centro: "torreon", muralla: "piedra", torre: "conica", extra: "farolas" },
    pagoda:     { muro: 0xe8dcc0, techo: [0x9a2a22, 0x6e2420], casa: "casaPagoda", centro: "pagoda", muralla: "piedra", torre: "pagoda" },
    clan:       { muro: 0x8a6a4a, techo: [0xb8985a, 0x9a7a4a], casa: "choza", centro: "chozaGrande", muralla: "colmillos", torre: "totem" },
    puerto:     { muro: 0x9a7a5a, techo: [0x3a6a7a, 0x9a4a32], casa: "palafito", centro: "faro", muralla: "ninguna", torre: "faro", extra: "muelle" },
    colmena:    { muro: 0xc88a3a, techo: [0xe0a040, 0xb07a2a], casa: "celda", centro: "colmena", muralla: "ninguna", torre: "celdaAlta" },
    taller:     { muro: 0x6a6460, techo: [0x4a5a6a, 0x8a7a6a], casa: "taller", centro: "fabrica", muralla: "piedra", torre: "chimenea", extra: "humo" },
    legion:     { muro: 0xd8c8a8, techo: [0xa84a2a, 0x8a3a22], casa: "casa", centro: "pretorio", muralla: "castro", torre: "cuadrada" }
  };
  const ESTILO_CIUDAD = { "caballeros-del-reino": "castillo", "academia-arcana-de-dolbred": "torres", "trono-de-ceniza": "osario", "compania-dorada": "mercader", "hijos-del-acero": "empalizada", "santos-de-asmodeo": "templo", nikaalia: "noche", seosan: "pagoda", okran: "clan", pelgiria: "puerto", mravec: "colmena", nernib: "taller", balutia: "legion" };
  const brilla = (hx, i = 1.2) => new THREE.MeshStandardMaterial({ color: hx, emissive: hx, emissiveIntensity: i, flatShading: true });
  // edificios pequeños: (grupo, x, z, escala, material del muro, material del techo, giro)
  const EDIF = {
    casa: (g, x, z, s, M, Tj, r) => { g.add(pieza(new THREE.BoxGeometry(0.26 * s, 0.2 * s, 0.2 * s), M, x, 0.1 * s, z, { ry: r })); g.add(pieza(new THREE.ConeGeometry(0.21 * s, 0.17 * s, 4), Tj, x, 0.285 * s, z, { ry: r + Math.PI / 4 })); },
    casaNoche: (g, x, z, s, M, Tj, r) => { EDIF.casa(g, x, z, s * 1.1, M, Tj, r); g.add(pieza(new THREE.BoxGeometry(0.05 * s, 0.06 * s, 0.01), brilla(0xffd27a, 1.6), x + Math.cos(r) * 0.0, 0.12 * s, z + 0.105 * s)); g.add(pieza(new THREE.CylinderGeometry(0.025 * s, 0.025 * s, 0.22 * s, 5), M, x + 0.07 * s, 0.36 * s, z)); },
    casaPagoda: (g, x, z, s, M, Tj, r) => { g.add(pieza(new THREE.BoxGeometry(0.22 * s, 0.18 * s, 0.22 * s), M, x, 0.09 * s, z, { ry: r })); g.add(pieza(new THREE.ConeGeometry(0.26 * s, 0.1 * s, 4), Tj, x, 0.23 * s, z, { ry: r + Math.PI / 4 })); },
    torreFina: (g, x, z, s, M, Tj, r) => { g.add(pieza(new THREE.CylinderGeometry(0.07 * s, 0.09 * s, 0.55 * s, 6), M, x, 0.275 * s, z)); g.add(pieza(new THREE.ConeGeometry(0.1 * s, 0.3 * s, 6), Tj, x, 0.7 * s, z)); },
    cripta: (g, x, z, s, M, Tj, r) => { g.add(pieza(new THREE.BoxGeometry(0.24 * s, 0.16 * s, 0.18 * s), M, x, 0.08 * s, z, { ry: r })); g.add(pieza(new THREE.ConeGeometry(0.05 * s, 0.22 * s, 4), Tj, x, 0.27 * s, z)); },
    almacen: (g, x, z, s, M, Tj, r) => { g.add(pieza(new THREE.BoxGeometry(0.36 * s, 0.18 * s, 0.2 * s), M, x, 0.09 * s, z, { ry: r })); const t = pieza(new THREE.CylinderGeometry(0.13 * s, 0.13 * s, 0.38 * s, 3), Tj, x, 0.2 * s, z, { rz: Math.PI / 2 }); t.rotation.y = r; g.add(t); },
    cabana: (g, x, z, s, M, Tj, r) => { g.add(pieza(new THREE.BoxGeometry(0.24 * s, 0.16 * s, 0.2 * s), M, x, 0.08 * s, z, { ry: r })); const t = pieza(new THREE.CylinderGeometry(0.15 * s, 0.15 * s, 0.26 * s, 3), Tj, x, 0.19 * s, z, { rz: Math.PI / 2 }); t.rotation.y = r; g.add(t); },
    choza: (g, x, z, s, M, Tj, r) => { g.add(pieza(new THREE.CylinderGeometry(0.13 * s, 0.14 * s, 0.14 * s, 8), M, x, 0.07 * s, z)); g.add(pieza(new THREE.ConeGeometry(0.18 * s, 0.22 * s, 8), Tj, x, 0.25 * s, z)); },
    palafito: (g, x, z, s, M, Tj, r) => { for (let k = 0; k < 4; k++) g.add(pieza(new THREE.CylinderGeometry(0.012 * s, 0.012 * s, 0.14 * s, 4), M, x + (k & 1 ? 0.09 : -0.09) * s, 0.07 * s, z + (k & 2 ? 0.07 : -0.07) * s)); EDIF.cabana({ add: m => { m.position.y += 0.12 * s; g.add(m); } }, x, z, s * 0.9, M, Tj, r); },
    celda: (g, x, z, s, M, Tj, r) => { g.add(pieza(new THREE.CylinderGeometry(0.12 * s, 0.13 * s, 0.14 * s, 6), M, x, 0.07 * s, z)); g.add(pieza(new THREE.SphereGeometry(0.12 * s, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), Tj, x, 0.14 * s, z)); },
    taller: (g, x, z, s, M, Tj, r) => { g.add(pieza(new THREE.BoxGeometry(0.28 * s, 0.18 * s, 0.22 * s), M, x, 0.09 * s, z, { ry: r })); g.add(pieza(new THREE.BoxGeometry(0.3 * s, 0.03 * s, 0.24 * s), Tj, x, 0.195 * s, z, { ry: r })); g.add(pieza(new THREE.CylinderGeometry(0.03 * s, 0.035 * s, 0.25 * s, 6), Tj, x + 0.08 * s, 0.3 * s, z)); }
  };
  // el edificio principal
  const CENTRO = {
    torre: (g, k, M, Tj) => { g.add(pieza(new THREE.CylinderGeometry(0.09, 0.1, 0.55, 6), M, 0, 0.275, 0)); g.add(pieza(new THREE.ConeGeometry(0.13, 0.22, 6), Tj, 0, 0.66, 0)); },
    torreon: (g, k, M, Tj) => { g.add(pieza(new THREE.BoxGeometry(0.36, 0.75, 0.36), M, 0, 0.375, 0)); for (let q = 0; q < 4; q++) g.add(pieza(new THREE.BoxGeometry(0.08, 0.08, 0.08), M, (q & 1 ? 0.14 : -0.14), 0.79, (q & 2 ? 0.14 : -0.14))); g.add(pieza(new THREE.ConeGeometry(0.2, 0.32, 4), Tj, 0, 0.98, 0, { ry: Math.PI / 4 })); },
    torreFina: (g, k, M, Tj) => { for (let q = 0; q < 3; q++) { const a = q / 3 * Math.PI * 2; EDIF.torreFina(g, Math.cos(a) * 0.12, Math.sin(a) * 0.12, 1.6 - q * 0.2, M, Tj, 0); } },
    aguja: (g, k, M, Tj) => { g.add(pieza(new THREE.CylinderGeometry(0.05, 0.16, 0.9, 6), Tj, 0, 0.45, 0)); g.add(pieza(new THREE.SphereGeometry(0.06, 8, 6), brilla(0x9af27a, 1.6), 0, 0.95, 0)); },
    domo: (g, k, M, Tj) => { g.add(pieza(new THREE.CylinderGeometry(0.26, 0.28, 0.3, 12), M, 0, 0.15, 0)); g.add(pieza(new THREE.SphereGeometry(0.26, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), Tj, 0, 0.3, 0)); },
    atalaya: (g, k, M, Tj) => { for (let q = 0; q < 4; q++) g.add(pieza(new THREE.CylinderGeometry(0.02, 0.025, 0.7, 4), M, (q & 1 ? 0.1 : -0.1), 0.35, (q & 2 ? 0.1 : -0.1))); g.add(pieza(new THREE.BoxGeometry(0.3, 0.05, 0.3), M, 0, 0.72, 0)); g.add(pieza(new THREE.ConeGeometry(0.22, 0.2, 4), Tj, 0, 0.85, 0, { ry: Math.PI / 4 })); },
    templo: (g, k, M, Tj) => { g.add(pieza(new THREE.BoxGeometry(0.5, 0.3, 0.34), M, 0, 0.15, 0)); g.add(pieza(new THREE.SphereGeometry(0.17, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), Tj, 0, 0.3, 0)); g.add(pieza(new THREE.BoxGeometry(0.12, 0.6, 0.12), M, 0.26, 0.3, 0)); g.add(pieza(new THREE.ConeGeometry(0.1, 0.18, 4), Tj, 0.26, 0.69, 0, { ry: Math.PI / 4 })); },
    pagoda: (g, k, M, Tj) => { for (let q = 0; q < 3; q++) { const s = 1 - q * 0.22; g.add(pieza(new THREE.BoxGeometry(0.3 * s, 0.18, 0.3 * s), M, 0, 0.09 + q * 0.26, 0)); g.add(pieza(new THREE.ConeGeometry(0.3 * s, 0.1, 4), Tj, 0, 0.22 + q * 0.26, 0, { ry: Math.PI / 4 })); } },
    chozaGrande: (g, k, M, Tj) => { EDIF.choza(g, 0, 0, 2.2, M, Tj, 0); g.add(pieza(new THREE.ConeGeometry(0.03, 0.5, 4), brilla(0xe8dcc0, 0.2), 0.2, 0.5, 0.1, { rz: 0.3 })); },
    faro: (g, k, M, Tj) => { g.add(pieza(new THREE.CylinderGeometry(0.07, 0.11, 0.8, 8), M, 0, 0.4, 0)); g.add(pieza(new THREE.SphereGeometry(0.08, 8, 6), brilla(0xffe9a8, 2), 0, 0.86, 0)); g.add(pieza(new THREE.ConeGeometry(0.1, 0.12, 8), Tj, 0, 0.98, 0)); },
    colmena: (g, k, M, Tj) => { g.add(pieza(new THREE.SphereGeometry(0.3, 12, 10), Tj, 0, 0.18, 0)); for (let q = 0; q < 3; q++) g.add(pieza(new THREE.TorusGeometry(0.28 - q * 0.06, 0.02, 4, 16), M, 0, 0.12 + q * 0.12, 0, { rx: Math.PI / 2 })); },
    fabrica: (g, k, M, Tj) => { g.add(pieza(new THREE.BoxGeometry(0.5, 0.28, 0.34), M, 0, 0.14, 0)); for (let q = 0; q < 2; q++) g.add(pieza(new THREE.CylinderGeometry(0.04, 0.05, 0.5, 6), Tj, -0.12 + q * 0.24, 0.5, -0.08)); },
    pretorio: (g, k, M, Tj) => { g.add(pieza(new THREE.BoxGeometry(0.46, 0.05, 0.32), M, 0, 0.025, 0)); for (let q = 0; q < 5; q++) g.add(pieza(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 6), M, -0.18 + q * 0.09, 0.19, 0.13)); g.add(pieza(new THREE.BoxGeometry(0.42, 0.28, 0.2), M, 0, 0.19, -0.04)); const t = pieza(new THREE.CylinderGeometry(0.18, 0.18, 0.46, 3), Tj, 0, 0.38, 0, { rz: Math.PI / 2 }); g.add(t); }
  };
  // la muralla y sus torres
  const MURALLA = (g, tipo, r, torres, M, Tj, torre) => {
    if (tipo === "ninguna") return;
    if (tipo === "castro") {
      [[0, -r], [-r, 0], [r, 0]].forEach(([x, z], q) => g.add(pieza(new THREE.BoxGeometry(q < 1 ? r * 2 : 0.08, 0.22, q < 1 ? 0.08 : r * 2), M, x, 0.11, z)));
      // el lado de delante, partido por la puerta
      [-1, 1].forEach(sg => g.add(pieza(new THREE.BoxGeometry(r - 0.22, 0.22, 0.08), M, sg * (r + 0.22) / 2, 0.11, r)));
      [[-r, -r], [r, -r], [-r, r], [r, r]].forEach(([x, z]) => { g.add(pieza(new THREE.BoxGeometry(0.16, 0.36, 0.16), M, x, 0.18, z)); g.add(pieza(new THREE.ConeGeometry(0.13, 0.14, 4), Tj, x, 0.43, z, { ry: Math.PI / 4 })); });
      return;
    }
    // en las murallas redondas, el hueco de la puerta da al frente (θ = 0 en el cilindro es +z)
    if (tipo === "piedra") { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.04, 0.24, 18, 1, true, 0.42, Math.PI * 2 - 0.84), new THREE.MeshLambertMaterial({ color: M.color, side: THREE.DoubleSide, flatShading: true })); m.position.y = 0.12; m.castShadow = true; g.add(m); }
    else {
      const n = Math.round(r * 30), mat2 = tipo === "empalizada" ? M : new THREE.MeshLambertMaterial({ color: 0xece4d0, flatShading: true });
      for (let q = 0; q < n; q++) { const a = q / n * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2))) < 0.42) continue; g.add(pieza(new THREE.ConeGeometry(0.035, tipo === "empalizada" ? 0.32 : 0.26, 4), mat2, Math.cos(a) * r, 0.14, Math.sin(a) * r, { rz: tipo === "colmillos" ? Math.cos(a) * 0.3 : 0, rx: tipo === "colmillos" ? Math.sin(a) * 0.3 : 0 })); }
    }
    // dos torres a los lados de la puerta y el resto repartidas, sin tapar la puerta
    const angTorres = [Math.PI / 2 - 0.5, Math.PI / 2 + 0.5];
    for (let q = 0; q < Math.max(0, torres - 2); q++) angTorres.push(Math.PI / 2 + 0.9 + q / Math.max(1, torres - 2) * (Math.PI * 2 - 1.8));
    for (let q = 0; q < (torres ? angTorres.length : 0); q++) {
      const a = angTorres[q], x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (torre === "atalaya" || torre === "totem") { g.add(pieza(new THREE.CylinderGeometry(0.04, 0.05, 0.5, 5), M, x, 0.25, z)); g.add(pieza(new THREE.ConeGeometry(0.1, 0.12, 4), Tj, x, 0.54, z)); }
      else if (torre === "fina" || torre === "aguja") { g.add(pieza(new THREE.CylinderGeometry(0.04, 0.07, 0.5, 6), Tj, x, 0.25, z)); }
      else if (torre === "cuadrada") { g.add(pieza(new THREE.BoxGeometry(0.14, 0.4, 0.14), M, x, 0.2, z)); }
      else { g.add(pieza(new THREE.CylinderGeometry(0.08, 0.09, 0.42, 6), M, x, 0.21, z)); g.add(pieza(new THREE.ConeGeometry(0.11, torre === "pagoda" ? 0.08 : 0.17, torre === "pagoda" ? 4 : 6), Tj, x, 0.5, z)); }
    }
  };
  const EXTRA = {
    cristales: (g, r, rn) => { for (let q = 0; q < 5; q++) { const a = rn() * 6.28, d = r * (0.4 + rn() * 0.6); g.add(pieza(new THREE.OctahedronGeometry(0.06, 0), brilla(0xb48cff, 1), Math.cos(a) * d, 0.12, Math.sin(a) * d, { ry: rn() })); } },
    luces: (g, r, rn) => { for (let q = 0; q < 4; q++) { const a = rn() * 6.28, d = r * (0.5 + rn() * 0.5); g.add(pieza(new THREE.SphereGeometry(0.035, 6, 4), brilla(0x9af27a, 1.8), Math.cos(a) * d, 0.3, Math.sin(a) * d)); } },
    estandartes: (g, r) => { for (let q = 0; q < 3; q++) { const a = q * 2.1; g.add(pieza(new THREE.CylinderGeometry(0.012, 0.012, 0.6, 4), MADERA, Math.cos(a) * r * 0.6, 0.3, Math.sin(a) * r * 0.6)); g.add(pieza(new THREE.PlaneGeometry(0.12, 0.2), new THREE.MeshLambertMaterial({ color: 0xd8b04a, side: THREE.DoubleSide }), Math.cos(a) * r * 0.6 + 0.06, 0.5, Math.sin(a) * r * 0.6)); } },
    farolas: (g, r, rn) => { for (let q = 0; q < 5; q++) { const a = rn() * 6.28, d = r * (0.3 + rn() * 0.6); g.add(pieza(new THREE.CylinderGeometry(0.01, 0.01, 0.24, 4), PIEDRA_OSC, Math.cos(a) * d, 0.12, Math.sin(a) * d)); g.add(pieza(new THREE.SphereGeometry(0.03, 6, 4), brilla(0xffd27a, 2), Math.cos(a) * d, 0.26, Math.sin(a) * d)); } },
    muelle: (g, r) => { for (let q = 0; q < 4; q++) g.add(pieza(new THREE.BoxGeometry(0.5, 0.03, 0.08), MADERA, r + 0.2, 0.06, -0.15 + q * 0.1)); },
    humo: (g, r) => { for (let q = 0; q < 3; q++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.07 + q * 0.03, 8, 6), new THREE.MeshLambertMaterial({ color: 0x9a9690, transparent: true, opacity: 0.5 - q * 0.12, depthWrite: false })); m.position.set(0.1 + q * 0.04, 0.7 + q * 0.14, -0.08); g.add(m); } }
  };
  // una torre de muralla según el estilo del ejército
  const torreMuro = (g, x, y, z, s, torre, M, Tj) => {
    if (torre === "atalaya" || torre === "totem") { g.add(pieza(new THREE.CylinderGeometry(0.04 * s, 0.05 * s, 0.55 * s, 5), M, x, y + 0.27 * s, z)); g.add(pieza(new THREE.ConeGeometry(0.11 * s, 0.13 * s, 4), Tj, x, y + 0.6 * s, z, { ry: s })); }
    else if (torre === "fina" || torre === "aguja") { g.add(pieza(new THREE.CylinderGeometry(0.04 * s, 0.08 * s, 0.62 * s, 6), Tj, x, y + 0.31 * s, z)); }
    else if (torre === "cuadrada") { g.add(pieza(new THREE.BoxGeometry(0.17 * s, 0.46 * s, 0.17 * s), M, x, y + 0.23 * s, z, { ry: s * 3 })); for (let q = 0; q < 4; q++) g.add(pieza(new THREE.BoxGeometry(0.05 * s, 0.06 * s, 0.05 * s), M, x + (q & 1 ? 0.06 : -0.06) * s, y + 0.49 * s, z + (q & 2 ? 0.06 : -0.06) * s)); }
    else {
      g.add(pieza(new THREE.CylinderGeometry(0.095 * s, 0.11 * s, 0.5 * s, 7), M, x, y + 0.25 * s, z));
      if (torre === "pagoda") g.add(pieza(new THREE.ConeGeometry(0.17 * s, 0.09 * s, 4), Tj, x, y + 0.55 * s, z, { ry: Math.PI / 4 }));
      else if (torre === "campanario" || torre === "chimenea" || torre === "faro" || torre === "celdaAlta") g.add(pieza(new THREE.ConeGeometry(0.1 * s, 0.26 * s, 6), Tj, x, y + 0.63 * s, z));
      else { g.add(pieza(new THREE.CylinderGeometry(0.12 * s, 0.11 * s, 0.05 * s, 7), M, x, y + 0.52 * s, z)); g.add(pieza(new THREE.ConeGeometry(0.13 * s, 0.2 * s, 7), Tj, x, y + 0.645 * s, z)); }
    }
  };
  /* Ciudad grande: se extiende por su recinto de 3×3. La muralla sigue un contorno curvo e irregular alrededor del recinto
     (se adapta a las casillas que faltan), con tramos de alturas distintas, torres desiguales, más en las curvas, y dos o
     tres puertas con torreón hacia los lados más abiertos. Calles de las puertas al centro y casas repartidas sin orden,
     más apretadas cerca del centro, que no pisan las calles ni los sitios donde forman las tropas. */
  const ciudadGrande = (ci, kit, col, recinto, nivel, rn) => {
    const c = new THREE.Group();
    const L = T / 1.3, M = mat(kit.muro), Tj = [mat(kit.techo[0]), mat(kit.techo[1])], cap = !!ci.capital;
    const dentro = new Set(recinto.map(q => (q.x - ci.x) + "," + (q.y - ci.y)));
    // cada pieza va a la altura de su suelo: altura local, en las unidades del grupo (escala 1.3)
    const X0 = mundoX(ci.x + 0.5), Z0 = mundoZ(ci.y + 0.5), Y0 = Math.max(0, altura(X0, Z0));
    const yL = (lx, lz) => (Math.max(0, altura(X0 + lx * 1.3, Z0 + lz * 1.3)) - Y0) / 1.3;
    const enSueloL = (lx, lz) => { const sub = new THREE.Group(); sub.position.y = yL(lx, lz); c.add(sub); return sub; };
    const dAng = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    // 1. el contorno: radio por ángulo (θ = 0 es +z), entre el borde del recinto y un círculo, con ondas propias
    const NA = 72, fuera = (x, z) => !dentro.has(Math.round(x / L) + "," + Math.round(z / L));
    const f1 = rn() * 6.28, f2 = rn() * 6.28, f3 = rn() * 6.28, R = new Float32Array(NA);
    for (let i = 0; i < NA; i++) {
      const th = i / NA * Math.PI * 2; let b = 0.3;
      while (b < 3 * L && !fuera(Math.sin(th) * b, Math.cos(th) * b)) b += 0.04;
      R[i] = Math.min(0.96 * b, 0.5 * b + 0.5 * 1.74 * L) + L * (0.07 * Math.sin(3 * th + f1) + 0.05 * Math.sin(5 * th + f2) + 0.035 * Math.sin(9 * th + f3));
    }
    for (let p = 0; p < 4; p++) { const o = R.slice(); for (let i = 0; i < NA; i++) R[i] = (o[(i + NA - 1) % NA] + 2 * o[i] + o[(i + 1) % NA]) / 4; }
    // los sitios de las tropas (centro de cada casilla y la plaza de la guarnición) quedan siempre dentro, con holgura
    const angG = PUERTAS.get(ci.x + "," + ci.y) || 0;
    const sitios = recinto.map(q => [(q.x - ci.x) * L, (q.y - ci.y) * L]).concat([[Math.sin(angG) * 0.33 * L, Math.cos(angG) * 0.33 * L]]);
    sitios.forEach(([x, z]) => { const d = Math.hypot(x, z); if (d < 0.1) return; const a = Math.atan2(x, z); for (let i = 0; i < NA; i++) if (dAng(i / NA * Math.PI * 2, a) * d < 0.55) R[i] = Math.max(R[i], d + 0.45); });
    const radio = th => { const f = ((th / (Math.PI * 2)) % 1 + 1) % 1 * NA, i = Math.floor(f) % NA, t = f - Math.floor(f); return R[i] * (1 - t) + R[(i + 1) % NA] * t; };
    // 2. las puertas: hacia los lados más abiertos (tierra llana fuera del recinto)
    const cand = [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([dx, dy], i) => {
      if (!dentro.has(dx + "," + dy)) return null;
      const o = casilla(ci.x + dx * 2, ci.y + dy * 2);
      const p = (!o || o.t === "agua" || o.t === "vacio" ? 9 : o.t === "montana" ? 4 : o.t === "bosque" ? 1 : 0) + (i > 3 ? 0.6 : 0) + rn() * 0.4;
      return { p, a: Math.atan2(dx, dy) };
    }).filter(Boolean).sort((a, b) => a.p - b.p);
    const puertas = [];
    for (const q of cand) { if (puertas.length >= (cap ? 3 : 2)) break; if (puertas.length && q.p > 3) break; if (puertas.every(a => dAng(a, q.a) > 1.3)) puertas.push(q.a); }
    if (!puertas.length) puertas.push(angG);
    const enPuerta = th => puertas.some(a => dAng(a, th) * radio(a) < 0.3);
    // 3. las calles: de cada puerta al centro, con un quiebro
    const calles = puertas.map(a => { const r = radio(a), m = a + (rn() - 0.5) * 0.35; return [[0, 0], [Math.sin(m) * r * 0.5, Math.cos(m) * r * 0.5], [Math.sin(a) * (r + 0.25), Math.cos(a) * (r + 0.25)]]; });
    const TIERRA = mat(0x8c7b5c);
    const distSeg = (px, pz, [ax, az], [bx, bz]) => { const vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / (vx * vx + vz * vz))); return Math.hypot(px - ax - vx * t, pz - az - vz * t); };
    const aCalle = (x, z) => Math.min(...calles.map(cl => Math.min(distSeg(x, z, cl[0], cl[1]), distSeg(x, z, cl[1], cl[2]))));
    calles.forEach(cl => { for (let k = 0; k < 2; k++) { const [ax, az] = cl[k], [bx, bz] = cl[k + 1], n = Math.max(2, Math.round(Math.hypot(bx - ax, bz - az) / 0.3)); for (let q = 0; q < n; q++) { const t0 = q / n, t1 = (q + 1) / n, x = ax + (bx - ax) * (t0 + t1) / 2, z = az + (bz - az) * (t0 + t1) / 2; c.add(pieza(new THREE.BoxGeometry(0.2, 0.02, Math.hypot(bx - ax, bz - az) / n + 0.04), TIERRA, x, yL(x, z) + 0.005, z, { ry: Math.atan2(bx - ax, bz - az) })); } } });
    // 4. el edificio principal y la plaza
    CENTRO[kit.centro](c, nivel, M, Tj[0]);
    // 5. las casas
    const casas = [], meta = 34 + nivel * 7 + (cap ? 14 : 0);
    for (let k = 0; k < 2600 && casas.length < meta; k++) {
      const th = rn() * Math.PI * 2, rmax = radio(th) - 0.2, rr = Math.sqrt(rn()) * rmax;
      if (rr < 0.5 || rn() > 1 - 0.5 * rr / rmax) continue;
      const x = Math.sin(th) * rr, z = Math.cos(th) * rr, s = 0.8 + rn() * 0.35 + (rr < 1.2 ? 0.2 : 0);
      if (aCalle(x, z) < 0.17 || sitios.some(([sx, sz]) => Math.hypot(x - sx, z - sz) < 0.4) || casas.some(h => Math.hypot(x - h[0], z - h[1]) < 0.11 + 0.1 * (s + h[2]))) continue;
      casas.push([x, z, s, th]);
    }
    casas.forEach(([x, z, s, th], k) => EDIF[kit.casa](enSueloL(x, z), x, z, s, M, Tj[k % 2], -th + (k % 3 ? 0 : Math.PI / 2) + (rn() - 0.5) * 0.35));
    // 6. la muralla
    if (kit.muralla !== "ninguna") {
      const P = Array.from({ length: NA }, (_, i) => { const th = i / NA * Math.PI * 2, r = radio(th); return { th, x: Math.sin(th) * r, z: Math.cos(th) * r }; });
      const piedra = kit.muralla === "piedra" || kit.muralla === "castro";
      const m2 = kit.muralla === "empalizada" ? M : mat(kit.muralla === "colmillos" ? 0xe4dcc4 : 0xece4d0);
      let hasta = 0.6 + rn() * 0.5, giroPrev = 0;
      for (let i = 0; i < NA; i++) {
        const a = P[i], b = P[(i + 1) % NA], thM = (a.th + (i + 1 === NA ? Math.PI * 2 : b.th)) / 2;
        if (enPuerta(thM)) { hasta = 0.5 + rn() * 0.4; continue; }
        const largo = Math.hypot(b.x - a.x, b.z - a.z), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, ang = Math.atan2(b.x - a.x, b.z - a.z), y = yL(x, z);
        if (piedra) {
          const h = 0.25 + 0.06 * Math.sin(thM * 4 + f2) + 0.03 * Math.sin(thM * 11 + f1);
          c.add(pieza(new THREE.BoxGeometry(0.1, h, largo + 0.03), M, x, y + h / 2 - 0.03, z, { ry: ang }));
          for (let q = 0; q < 2; q++) { const t = 0.25 + q * 0.5; c.add(pieza(new THREE.BoxGeometry(0.11, 0.05, 0.05), M, a.x + (b.x - a.x) * t, y + h + 0.0, a.z + (b.z - a.z) * t, { ry: ang })); }
        } else {
          const n = Math.max(2, Math.round(largo / 0.065));
          for (let q = 0; q < n; q++) {
            const t = (q + rn() * 0.6) / n, sx = a.x + (b.x - a.x) * t, sz = a.z + (b.z - a.z) * t, hh = (kit.muralla === "empalizada" ? 0.32 : 0.27) * (0.75 + rn() * 0.5);
            const fuera_ = kit.muralla === "colmillos" ? 0.35 : (rn() - 0.5) * 0.15;
            c.add(pieza(new THREE.ConeGeometry(0.032 + rn() * 0.012, hh, 4), m2, sx, yL(sx, sz) + hh / 2 - 0.02, sz, { rx: Math.cos(thM) * fuera_, rz: -Math.sin(thM) * fuera_, ry: rn() }));
          }
        }
        // torres: a trechos desiguales y en las curvas
        hasta -= largo;
        const d1 = Math.atan2(b.x - a.x, b.z - a.z), giro = dAng(d1, giroPrev); giroPrev = d1;
        if (hasta <= 0 || (giro > 0.22 && hasta < 0.5)) { torreMuro(c, b.x, yL(b.x, b.z), b.z, 0.85 + rn() * 0.4, kit.torre, M, Tj[0]); hasta = 0.9 + rn() * 1.1; }
      }
      // los torreones de las puertas
      puertas.forEach(a => {
        const r = radio(a), hw = 0.3 / r;
        [-1, 1].forEach(sg => { const th = a + sg * hw * 1.05, rr = radio(th), x = Math.sin(th) * rr, z = Math.cos(th) * rr; torreMuro(c, x, yL(x, z), z, 1.35, kit.torre, M, Tj[0]); });
        if (piedra) { const x = Math.sin(a) * r, z = Math.cos(a) * r; c.add(pieza(new THREE.BoxGeometry(0.62, 0.09, 0.14), M, x, yL(x, z) + 0.42, z, { ry: a })); }
      });
    }
    if (kit.extra && EXTRA[kit.extra]) EXTRA[kit.extra](c, L * 1.1, rn);
    const g = fundir(c); g.scale.setScalar(1.3);
    bandera(g, 0.12, 0.12, cap ? 1.7 : 1.3, col, ci.x + "," + ci.y);
    return g;
  };
  const ciudad3d = (ci, faccion, col, recinto) => {
    const estilo = faccion ? ESTILO_CIUDAD[faccion] || "" : "", kit = KIT_CIUDAD[estilo];
    const nivel = Math.max(1, Math.min(5, ci.nivel || 1)), cap = !!ci.capital;
    const rn = azar(ci.x * 131 + ci.y * 7 + 3);
    if (recinto && recinto.length > 1) return ciudadGrande(ci, kit, col, recinto, nivel, rn);
    // mira siempre al frente (la puerta, hacia +z) y cabe en su casilla: la muralla no pisa las casillas de al lado
    const g = new THREE.Group(); g.scale.setScalar(1.3);
    const M = mat(kit.muro), Tj = [mat(kit.techo[0]), mat(kit.techo[1])];
    const r = Math.min(0.86, 0.48 + nivel * 0.09 + (cap ? 0.16 : 0)), casas = 3 + nivel * 2 + (cap ? 4 : 0);
    const PUERTA = Math.PI / 2;           // en el círculo de la ciudad, el ángulo que da al frente (+z)
    for (let q = 0; q < casas; q++) {
      let a = q / casas * Math.PI * 2 + rn() * 0.4;
      const d = (cap || nivel >= 3 ? 0.32 : 0.12) + rn() * (r - (cap || nivel >= 3 ? 0.42 : 0.22));
      // la plaza de delante de la puerta queda libre: ahí forma la guarnición
      const dif = Math.atan2(Math.sin(a - PUERTA), Math.cos(a - PUERTA));
      if (Math.abs(dif) < 0.6 && d > 0.2) a = PUERTA + Math.sign(dif || 1) * (0.6 + Math.abs(dif));
      EDIF[kit.casa](g, Math.cos(a) * d, Math.sin(a) * d, 0.85 + rn() * 0.3, M, Tj[q % 2], a);
    }
    if (cap || nivel >= 3) CENTRO[kit.centro](g, nivel, M, Tj[0]);
    if (cap || nivel >= 2) MURALLA(g, kit.muralla, r + 0.08, Math.min(8, (cap ? 6 : 0) + (nivel >= 3 ? nivel : nivel >= 2 ? 2 : 0)), M, Tj[0], kit.torre);
    if (kit.extra && EXTRA[kit.extra]) EXTRA[kit.extra](g, r, rn);
    bandera(g, 0.12, 0.12, cap ? 1.5 : 1.0, col, ci.x + "," + ci.y);
    return g;
  };
  // el torreón de un asalto: la torre del homenaje, sin muralla propia (la muralla son las piezas de piedra del motor)
  const torreon3d = (ci, faccion, col) => {
    const estilo = faccion ? ESTILO_CIUDAD[faccion] || "" : "", kit = KIT_CIUDAD[estilo], c = new THREE.Group(), rn = azar(ci.x * 17 + ci.y * 3);
    const M = mat(kit.muro), Tj = [mat(kit.techo[0]), mat(kit.techo[1])], Mo = mat(new THREE.Color(kit.muro).multiplyScalar(0.8).getHex());
    c.add(pieza(new THREE.BoxGeometry(0.95, 0.1, 0.95), Mo, 0, 0.05, 0));
    c.add(pieza(new THREE.BoxGeometry(0.7, 1.35, 0.7), M, 0, 0.72, -0.08));
    for (let q = 0; q < 4; q++) { const sx = q & 1 ? 1 : -1, sz = q & 2 ? 1 : -1; c.add(pieza(new THREE.CylinderGeometry(0.13, 0.15, 1.65, 8), M, sx * 0.36, 0.82, sz * 0.36 - 0.08)); c.add(pieza(new THREE.ConeGeometry(0.17, 0.32, 8), Tj[0], sx * 0.36, 1.8, sz * 0.36 - 0.08)); }
    for (let q = 0; q < 12; q++) { const lado = q % 4, t = (Math.floor(q / 4) + 1) / 4 - 0.5, x = lado < 2 ? t * 0.7 : (lado === 2 ? -0.35 : 0.35), z = lado < 2 ? (lado ? 0.27 : -0.43) : t * 0.7 - 0.08; c.add(pieza(new THREE.BoxGeometry(0.08, 0.1, 0.08), M, x, 1.45, z)); }
    c.add(pieza(new THREE.ConeGeometry(0.42, 0.45, 4), Tj[1], 0, 1.62, -0.08, { ry: Math.PI / 4 }));
    c.add(pieza(new THREE.BoxGeometry(0.2, 0.3, 0.04), mat(0x4a3220), 0, 0.2, 0.28));
    for (let q = 0; q < 3; q++) EDIF[kit.casa](c, -0.55 + q * 0.55, -0.62 - rn() * 0.08, 0.85, M, Tj[q % 2], rn() * 0.4);
    const g = fundir(c); g.scale.setScalar(1.3);
    bandera(g, 0.36, -0.44, 2.35, col, ci.x + "," + ci.y);
    return g;
  };
  FAB = { ciudad: ciudad3d, torreon: torreon3d };
  const etiquetar = (texto, pos, clase) => { const el = document.createElement("div"); el.className = "nombre " + clase; el.textContent = texto; capaNombres.appendChild(el); nombres.push({ el, pos, clase }); };
  asentamientos.forEach(a => {
    if (partidaEst && (a.tipo === "capital" || a.tipo === "ciudad")) { etiquetar(mapa.regiones[mapa.casillas[a.y][a.x].region].nombre, enSuelo(a.x + 0.5, a.y + 0.5).add(new THREE.Vector3(0, a.tipo === "capital" ? 1.9 : 1.2, 0)), a.tipo); return; }
    const g = new THREE.Group(); g.position.copy(enSuelo(a.x + 0.5, a.y + 0.5)); g.rotation.y = rnd() * Math.PI * 2;
    if (a.tipo === "capital") {
      const col = COLORES_BANDO[a.bando % 8];
      const muro = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.82, 0.26, 12, 1, true), new THREE.MeshLambertMaterial({ color: 0xb9ae98, side: THREE.DoubleSide, flatShading: true }));
      muro.position.y = 0.13; muro.castShadow = muro.receiveShadow = true; g.add(muro);
      for (let q = 0; q < 6; q++) { const an = q / 6 * Math.PI * 2; g.add(pieza(new THREE.CylinderGeometry(0.09, 0.1, 0.44, 6), PIEDRA, Math.cos(an) * 0.8, 0.22, Math.sin(an) * 0.8)); g.add(pieza(new THREE.ConeGeometry(0.12, 0.18, 6), mat(col), Math.cos(an) * 0.8, 0.53, Math.sin(an) * 0.8)); }
      g.add(pieza(new THREE.BoxGeometry(0.34, 0.72, 0.34), PIEDRA, 0, 0.36, 0));
      g.add(pieza(new THREE.ConeGeometry(0.27, 0.36, 4), mat(col), 0, 0.9, 0, { ry: Math.PI / 4 }));
      for (let q = 0; q < 7; q++) { const an = q / 7 * Math.PI * 2 + 0.3, r = 0.45 + (q % 2) * 0.12; casa(g, Math.cos(an) * r, Math.sin(an) * r, 0.9, TEJA, an); }
      // el arrabal: casas fuera de la muralla
      for (let q = 0; q < 6; q++) { const an = q / 6 * Math.PI * 2 + rnd() * 0.5, r = 1.05 + rnd() * 0.25; casa(g, Math.cos(an) * r, Math.sin(an) * r, 0.8, rnd() < 0.5 ? PAJA : TEJA, an); }
      bandera(g, 0.1, 0.1, 1.45, col, a.x + "," + a.y);
      etiquetar(mapa.regiones[mapa.casillas[a.y][a.x].region].nombre, g.position.clone().add(new THREE.Vector3(0, 1.9, 0)), "capital");
    } else if (a.tipo === "ciudad") {
      for (let q = 0; q < 9; q++) { const an = q / 9 * Math.PI * 2 + rnd(), r = 0.22 + rnd() * 0.55; casa(g, Math.cos(an) * r, Math.sin(an) * r, 0.85 + rnd() * 0.25, rnd() < 0.5 ? TEJA : PAJA, an); }
      g.add(pieza(new THREE.CylinderGeometry(0.08, 0.09, 0.5, 6), PIEDRA, 0, 0.25, 0));
      g.add(pieza(new THREE.ConeGeometry(0.11, 0.2, 6), PIZARRA, 0, 0.6, 0));
      bandera(g, 0.32, -0.3, 0.9, "#d8d0bc", a.x + "," + a.y);
      etiquetar(mapa.regiones[mapa.casillas[a.y][a.x].region].nombre, g.position.clone().add(new THREE.Vector3(0, 1.2, 0)), "ciudad");
    } else if (a.tipo === "fortaleza") {
      g.add(pieza(new THREE.BoxGeometry(0.62, 0.42, 0.62), PIEDRA_OSC, 0, 0.21, 0));
      for (let q = 0; q < 4; q++) { const sx = q & 1 ? 1 : -1, sz = q & 2 ? 1 : -1; g.add(pieza(new THREE.BoxGeometry(0.2, 0.62, 0.2), PIEDRA_OSC, sx * 0.33, 0.31, sz * 0.33)); for (let w = 0; w < 2; w++) g.add(pieza(new THREE.BoxGeometry(0.07, 0.08, 0.07), PIEDRA_OSC, sx * 0.33 + (w ? 0.06 : -0.06), 0.66, sz * 0.33)); }
      g.add(pieza(new THREE.BoxGeometry(0.28, 0.4, 0.28), PIEDRA, 0, 0.62, 0));
      bandera(g, 0, 0, 1.25, "#8a8478", a.x + "," + a.y);
      etiquetar(mapa.regiones[mapa.casillas[a.y][a.x].region].nombre, g.position.clone().add(new THREE.Vector3(0, 1.5, 0)), "ciudad");
    } else if (a.tipo === "nucleo") {
      g.add(pieza(new THREE.CylinderGeometry(0.62, 0.7, 0.12, 10), PIEDRA, 0, 0.06, 0));
      for (let q = 0; q < 6; q++) { const an = q / 6 * Math.PI * 2; g.add(pieza(new THREE.BoxGeometry(0.08, 0.42 + (q % 2) * 0.16, 0.08), PIEDRA, Math.cos(an) * 0.55, 0.25, Math.sin(an) * 0.55)); }
      const cristal = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), new THREE.MeshStandardMaterial({ color: 0xfff0b0, emissive: 0xffd27a, emissiveIntensity: 1.6, flatShading: true }));
      cristal.scale.set(1, 1.7, 1); cristal.position.y = 1.05; g.add(cristal);
      const aro = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.02, 4, 24), new THREE.MeshBasicMaterial({ color: 0xffe9a8 }));
      aro.rotation.x = Math.PI / 2; aro.position.y = 1.05; g.add(aro);
      const luz = new THREE.PointLight(0xffd890, 3, 6, 1.6); luz.position.y = 1.1; g.add(luz);
      nucleo = cristal;
      animados.push((dt, t) => { cristal.rotation.y += dt * 0.6; cristal.position.y = 1.05 + Math.sin(t * 1.3) * 0.06; aro.rotation.z -= dt * 0.3; aro.position.y = cristal.position.y; });
      etiquetar("El Núcleo", g.position.clone().add(new THREE.Vector3(0, 2, 0)), "nucleo");
    }
    mundo.add(g);
  });
  mapa.ruinas.forEach(p => {
    const g = new THREE.Group(); g.position.copy(enSuelo(p.x + 0.5, p.y + 0.5)); g.rotation.y = rnd() * 6;
    const MUSGO = mat(0x9c9a84);
    g.add(pieza(new THREE.BoxGeometry(0.7, 0.05, 0.5), MUSGO, 0, 0.025, 0));
    for (let q = 0; q < 6; q++) { const alto = 0.12 + rnd() * 0.38; g.add(pieza(new THREE.CylinderGeometry(0.045, 0.05, alto, 6), MUSGO, -0.28 + (q % 3) * 0.28, alto / 2 + 0.05, q < 3 ? -0.17 : 0.17)); }
    g.add(pieza(new THREE.CylinderGeometry(0.045, 0.045, 0.4, 6), MUSGO, 0.1, 0.08, 0.36, { rz: Math.PI / 2, ry: 0.4 }));
    mundo.add(g);
  });
  mapa.costuras.forEach(cs => [cs.a, cs.b].forEach(p => {
    const g = new THREE.Group(); g.position.copy(enSuelo(p.x + 0.5, p.y + 0.5));
    const aro = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 6, 20), new THREE.MeshStandardMaterial({ color: 0xc69cff, emissive: 0x8a4fe0, emissiveIntensity: 1.2 }));
    aro.position.y = 0.5; g.add(aro);
    const velo = new THREE.Mesh(new THREE.CircleGeometry(0.4, 20), new THREE.MeshBasicMaterial({ color: 0x9a6cff, transparent: true, opacity: 0.35, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    velo.position.y = 0.5; g.add(velo);
    animados.push(dt => { g.rotation.y += dt * 0.5; });
    mundo.add(g);
  }));

  // ---- 8b. Rocas sueltas que flotan alrededor del fragmento y sobre las provincias imposibles
  {
    const rocas = [], ext = Math.max(anchoM, altoM) * T / 2;
    for (let q = 0; q < 34; q++) {
      const a = rnd() * Math.PI * 2, r = ext * (1.05 + rnd() * 0.45);
      rocas.push({ x: Math.cos(a) * r * (anchoM / Math.max(anchoM, altoM)), y: -9 + rnd() * 6.5, z: Math.sin(a) * r * (altoM / Math.max(anchoM, altoM)), s: 0.3 + rnd() * 1.1, f: rnd() * 6 });
    }
    mapa.regiones.forEach(rg => {
      if (rg.tipo !== "imposible") return;
      for (let q = 0; q < (rnd() < 0.5 ? 1 : 2); q++) { const u = rg.sitio.x + 0.5 + (rnd() - 0.5) * 3, v = rg.sitio.y + 0.5 + (rnd() - 0.5) * 3; rocas.push({ x: mundoX(u), y: Math.max(0, altura(mundoX(u), mundoZ(v))) + 2.6 + rnd() * 1.6, z: mundoZ(v), s: 0.22 + rnd() * 0.25, f: rnd() * 6 }); }
    });
    const gRoca = new THREE.ConeGeometry(1, 2.2, 6); gRoca.rotateX(Math.PI); gRoca.translate(0, -1.1, 0);
    const gCesped = new THREE.CylinderGeometry(0.78, 0.95, 0.22, 6); gCesped.translate(0, 0.08, 0);
    const iR = new THREE.InstancedMesh(gRoca, new THREE.MeshLambertMaterial({ color: 0x6a5646, flatShading: true }), rocas.length);
    const iC = new THREE.InstancedMesh(gCesped, new THREE.MeshLambertMaterial({ color: op.tipo === "muertos" ? 0x5a5648 : op.tipo === "horizonte" ? 0x544870 : 0x4a6a34, flatShading: true }), rocas.length);
    iR.castShadow = iC.castShadow = true; mundo.add(iR, iC);
    const mt = new THREE.Matrix4(), qq = new THREE.Quaternion(), eu = new THREE.Euler(), vp = new THREE.Vector3(), vs = new THREE.Vector3();
    const mover = t => rocas.forEach((o, n) => { eu.set(0, o.f + t * 0.05, 0); qq.setFromEuler(eu); vp.set(o.x, o.y + Math.sin(t * 0.6 + o.f) * 0.18, o.z); vs.set(o.s, o.s, o.s); mt.compose(vp, qq, vs); iR.setMatrixAt(n, mt); iC.setMatrixAt(n, mt); });
    mover(0); animados.push((dt, t) => { mover(t); iR.instanceMatrix.needsUpdate = iC.instanceMatrix.needsUpdate = true; });
  }

  // ---- 8c. El haz del Núcleo (solo mientras un bando lo está tomando, de su color); los arcos de luz que unen cada par de costuras
  if (mapa.nucleo) {
    const pn = enSuelo(mapa.nucleo.x + 0.5, mapa.nucleo.y + 0.5), ALTO = 60;
    const haz = (r0, r1, alfa) => {
      const g = new THREE.CylinderGeometry(r1, r0, ALTO, 16, 6, true), pc = g.attributes.position, cc = [];
      for (let q = 0; q < pc.count; q++) { const t = (pc.getY(q) + ALTO / 2) / ALTO; cc.push(1, 1, 1, alfa * Math.pow(1 - t, 1.6)); }
      g.setAttribute("color", new THREE.Float32BufferAttribute(cc, 4));
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      m.position.set(pn.x, pn.y + 1 + ALTO / 2, pn.z); m.renderOrder = 4; mundo.add(m); return m;
    };
    const fuera = haz(0.55, 1.4, 0.16), dentroH = haz(0.1, 0.24, 0.45);
    let encendido = 0;
    animados.push((dt, t) => {
      const quiere = nucleoDe !== null ? 0.3 + 0.7 * nucleoNivel : 0;
      encendido += (quiere - encendido) * Math.min(1, dt * 1.6);
      const ver = encendido > 0.01;
      fuera.visible = dentroH.visible = ver;
      if (!ver) return;
      if (nucleoDe !== null) { const c = new THREE.Color(COLORES_BANDO[nucleoDe % 8]).lerp(new THREE.Color(0xffffff), 0.35); fuera.material.color.copy(c); dentroH.material.color.copy(c).lerp(new THREE.Color(0xffffff), 0.5); }
      fuera.rotation.y += dt * 0.2;
      fuera.material.opacity = encendido * (0.85 + Math.sin(t * 2.3) * 0.15); dentroH.material.opacity = encendido;
      dentroH.scale.x = dentroH.scale.z = 1 + Math.sin(t * 3.1) * 0.12;
      fuera.scale.y = dentroH.scale.y = 0.15 + encendido * 0.85; fuera.position.y = dentroH.position.y = pn.y + 1 + ALTO / 2 * fuera.scale.y;
    });
    mapa.costuras.forEach(cs => {
      const a = enSuelo(cs.a.x + 0.5, cs.a.y + 0.5, 0.5), b = enSuelo(cs.b.x + 0.5, cs.b.y + 0.5, 0.5);
      const medio = a.clone().add(b).multiplyScalar(0.5); medio.y += a.distanceTo(b) * 0.45;
      const curva = new THREE.QuadraticBezierCurve3(a, medio, b);
      const arco = new THREE.Mesh(new THREE.TubeGeometry(curva, 60, 0.035, 5, false), new THREE.MeshBasicMaterial({ color: 0xc69cff, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }));
      arco.renderOrder = 4; mundo.add(arco);
      const chispa = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xf2e6ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      chispa.renderOrder = 4; mundo.add(chispa);
      const fase = rnd();
      animados.push((dt, t) => { chispa.position.copy(curva.getPoint((t * 0.12 + fase) % 1)); arco.material.opacity = 0.35 + Math.sin(t * 1.4 + fase * 6) * 0.12; });
    });
  }

  // ---- 8d. Motas en el aire: sobre las provincias oníricas e imposibles, y las del lugar (ceniza que cae, polen, polvo)
  {
    const pts = [];
    for (let y = 0; y < altoM; y++) for (let x = 0; x < anchoM; x++) {
      const c = casilla(x, y);
      if (!tierraT(c)) continue;
      const rg = mapa.regiones[c.region], n = rg.tipo === "imposible" ? 3 : rg.tipo === "onirico" ? 2 : rnd() < 0.35 ? 1 : 0;
      for (let q = 0; q < n; q++) { const u = x + rnd(), v = y + rnd(); pts.push({ x: mundoX(u), z: mundoZ(v), y0: Math.max(0, altura(mundoX(u), mundoZ(v))), f: rnd() * 6, al: 1.5 + rnd() * 2.5 }); }
    }
    const g = new THREE.BufferGeometry(), arr = new Float32Array(pts.length * 3); g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    const cv = document.createElement("canvas"); cv.width = cv.height = 32; const cg2 = cv.getContext("2d"), gr = cg2.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,.6)"); gr.addColorStop(1, "rgba(255,255,255,0)"); cg2.fillStyle = gr; cg2.fillRect(0, 0, 32, 32);
    const motas = new THREE.Points(g, new THREE.PointsMaterial({ color: at.motas, size: 0.22, map: new THREE.CanvasTexture(cv), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    motas.renderOrder = 4; mundo.add(motas);
    const mover = t => { pts.forEach((o, n) => { const c = ((t * 0.08 + o.f / 6) % 1), sube = at.motasSuben ? c : 1 - c; arr[n * 3] = o.x + Math.sin(t * 0.7 + o.f) * 0.25; arr[n * 3 + 1] = o.y0 + 0.2 + sube * o.al; arr[n * 3 + 2] = o.z + Math.cos(t * 0.5 + o.f) * 0.25; }); g.attributes.position.needsUpdate = true; };
    mover(0); animados.push((dt, t) => mover(t));
  }

  // ---- 9. Fronteras de provincia, rejilla de casillas y la marca bajo el cursor (líneas pegadas al relieve)
  const tierra = c => c && c.t !== "agua" && c.t !== "vacio";
  const sobre = (u, v) => Math.max(altura(mundoX(u), mundoZ(v)), 0) + 0.035;
  const tramo = (lista, cols, u0, v0, u1, v1, col) => {
    const pasos = R;
    for (let q = 0; q < pasos; q++) {
      const a = q / pasos, b = (q + 1) / pasos;
      const ua = u0 + (u1 - u0) * a, va = v0 + (v1 - v0) * a, ub = u0 + (u1 - u0) * b, vb = v0 + (v1 - v0) * b;
      lista.push(mundoX(ua), sobre(ua, va), mundoZ(va), mundoX(ub), sobre(ub, vb), mundoZ(vb));
      if (cols) cols.push(...col, ...col);
    }
  };
  /* Una cinta de luz plana, en el fondo de la grieta */
  const cinta = (lista, cols, u0, v0, u1, v1, col) => {
    const nx = -(v1 - v0) * 0.045, nz = (u1 - u0) * 0.045;
    const des = (u, v) => [u - ondaU(u, v), v - ondaV(u, v)];
    for (let q = 0; q < R; q++) {
      const a = q / R, b = (q + 1) / R, [ua, va] = des(u0 + (u1 - u0) * a, v0 + (v1 - v0) * a), [ub, vb] = des(u0 + (u1 - u0) * b, v0 + (v1 - v0) * b);
      const ya = altura(mundoX(ua), mundoZ(va)) + 0.04, yb = altura(mundoX(ub), mundoZ(vb)) + 0.04;
      const P = [[ua - nx, ya, va - nz], [ua + nx, ya, va + nz], [ub + nx, yb, vb + nz], [ub - nx, yb, vb - nz]].map(([x, y, z]) => [mundoX(x), y, mundoZ(z)]);
      [0, 1, 2, 0, 2, 3].forEach(w => { lista.push(...P[w]); cols.push(...col); });
    }
  };
  const lf = [], cf = [], lr = [], paresFrontera = [];
  for (let y = 0; y < altoM; y++) for (let x = 0; x < anchoM; x++) {
    const c = casilla(x, y);
    if (!c || c.t === "vacio") continue;
    [[1, 0], [0, 1]].forEach(([dx, dy]) => {
      const o = casilla(x + dx, y + dy);
      const u0 = x + dx, v0 = y + dy, u1 = x + 1, v1 = y + 1;
      if (o && o.t !== "vacio") tramo(lr, null, u0, v0, u1, v1);
      if (tierra(c) && tierra(o) && c.region !== o.region) {
        const d1 = duenoRegion[c.region], d2 = duenoRegion[o.region], d = d1 !== null ? d1 : d2;
        const n0 = cf.length;
        cinta(lf, cf, u0, v0, u1, v1, d !== null && !partidaEst ? hexRgb(COLORES_BANDO[d % 8]) : brilloRGB);
        paresFrontera.push([c.region, o.region, n0, cf.length]);
      }
    });
  }
  const lineas = (pos, cols, colorFijo, opac) => {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    if (cols) g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: colorFijo || 0xffffff, vertexColors: !!cols, transparent: true, opacity: opac, depthWrite: false }));
  };
  {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(lf, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(cf, 3));
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    fronteras = new THREE.Mesh(g, m); fronteras.renderOrder = 3; fronteras.visible = verFronteras; mundo.add(fronteras);
    // en la partida, las fronteras toman el color de quien tiene cada provincia
    const colAt = g.attributes.color;
    recolorFronteras = dueno => {
      paresFrontera.forEach(([r1, r2, a, b]) => {
        const d1 = dueno(r1), d2 = dueno(r2), d = d1 !== null && d1 !== undefined ? d1 : d2;
        const c = d !== null && d !== undefined && d >= 0 ? hexRgb(COLORES_BANDO[d % 8]) : brilloRGB;
        for (let q = a; q < b; q += 3) { colAt.array[q] = c[0]; colAt.array[q + 1] = c[1]; colAt.array[q + 2] = c[2]; }
      });
      colAt.needsUpdate = true; sucio = true;
    };
    animados.push((dt, t) => { m.opacity = 0.72 + Math.sin(t * 1.6) * 0.2; });
  }
  rejilla = lineas(lr, null, 0x101010, 0.35); rejilla.renderOrder = 3; rejilla.visible = verRejilla; mundo.add(rejilla);
  marca = new THREE.LineLoop(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0.95, depthTest: false }));
  marca.renderOrder = 5; marca.visible = false; mundo.add(marca);

  // ---- 11. Tropas de prueba: un bando tomando el Núcleo, una columna en marcha, escaramuzas, cumbres y placas levantadas
  if (indiceFiguras) {
    const grupo = new THREE.Group(); grupo.visible = verTropas; mundo.add(grupo);
    const geoSombra = new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2), geoAro = new THREE.RingGeometry(0.84, 1, 28).rotateX(-Math.PI / 2);
    const matSombra = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const matSombraGrande = matSombra.clone(); matSombraGrande.opacity = 0.5;
    const tinte = new THREE.Color(op.tipo === "muertos" ? 0xb8c0b8 : op.tipo === "horizonte" ? 0xc8bce0 : 0xffffff);
    const ocupadas = new Set();
    const facDe = k => FACS_BANDO[k % FACS_BANDO.length];
    const elegir = (fac, prefs) => prefs.find(c => indiceFiguras[fac] && indiceFiguras[fac][c]) || "guerrero";
    const matMadera = new THREE.MeshLambertMaterial({ color: 0x6b4a30, flatShading: true });
    /* Una figura de pie (fac/clave de las tiras exportadas) con su sombra y el aro del color de su bando */
    const ponerFigura = (fac, clave, colorAro, u, v, o = {}) => {
      const info = indiceFiguras[fac] && indiceFiguras[fac][clave];
      if (!info) return null;
      const tex = texturaDe(fac, clave), n = info.fotos.length;
      tex.repeat.set(1 / n, 1);
      const W = info.w * PX, H = info.h * PX;
      const geo = new THREE.PlaneGeometry(W, H); geo.translate(-(info.px - info.w / 2) * PX, -(info.h / 2 - info.py) * PX, 0);
      const mat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, color: tinte.clone() });
      const malla = new THREE.Mesh(geo, mat); malla.rotation.order = "YXZ";
      const grande = o.gigante ? 2.3 : GRANDES[clave] || 1;
      const bw = (info.bw || info.w * 0.5) * PX, ancho = Math.max(0.3, Math.min(1.1, bw * 0.45)) * grande;
      const sombra = new THREE.Mesh(geoSombra, grande > 1 ? matSombraGrande : matSombra); sombra.scale.setScalar(ancho);
      const aro = new THREE.Mesh(geoAro, new THREE.MeshBasicMaterial({ color: colorAro, transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
      aro.scale.setScalar(ancho * 1.05);
      grupo.add(malla, sombra, aro);
      const vuela = info.fotos.includes("v1") || !!o.vuela;
      const nada = fac === "pelgiria" && (clave === "tortuga" || clave === "paladin");
      if (vuela) aro.visible = false;
      // cada tropa es una sola figura: el soldado que la forma, con su nombre (antes eran escuadras de una a cuatro según la vida)
      const t = { nada, grande, extra: [], max: 1, n: 1, hp: o.hp || 1, hpMax: o.hpMax || 1, ancho, malla, sombra, aro, tex, info, fac, clave, bando: o.bando, uid: o.uid || null, anim: o.anim || (vuela ? "vuelo" : "reposo"), fase: rnd() * 10, mira: o.mira || null, camino: o.camino || null, s: o.s || 0, sentido: 1, vuela, alto: vuela ? 2.2 : 0, circulo: o.circulo || null, casilla: null, tinte };
      t.u = u; t.v = v; fijarEscuadra(t, o.n !== undefined ? o.n : t.max);
      colocar(t, u, v); tropas.push(t); if (o.nucleo) t.nucleo = true;
      if (!t.camino && !t.circulo && !o.sinDespejar) despejar(t.malla.position.x, t.malla.position.z, 0.75 + ancho * 0.6);
      ocupadas.add(Math.floor(u) + "," + Math.floor(v));
      return t;
    };
    /* Un barco: casco, proa, mástil y vela del color del bando */
    const ponerBarco = (colorAro, u, v, o = {}) => {
      const g = new THREE.Group();
      const casco = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.42), matMadera); casco.position.y = 0.06;
      const proa = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.4, 4), matMadera); proa.rotation.set(Math.PI / 4, 0, -Math.PI / 2); proa.scale.set(1, 1, 0.7); proa.position.set(0.66, 0.06, 0);
      const mastil = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 1, 5), matMadera); mastil.position.y = 0.6;
      const vela = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.55, 3, 1), new THREE.MeshLambertMaterial({ color: colorAro, side: THREE.DoubleSide })); vela.position.y = 0.66; vela.rotation.y = Math.PI / 2;
      g.add(casco, proa, mastil, vela); g.traverse(m => { if (m.isMesh) m.castShadow = true; });
      const sombra = new THREE.Mesh(geoSombra, matSombra); sombra.visible = false;
      const aro = new THREE.Mesh(geoAro, new THREE.MeshBasicMaterial({ color: colorAro, transparent: true, opacity: 0.8, depthWrite: false })); aro.scale.setScalar(0.7);
      grupo.add(g, sombra, aro);
      const t = { barco: true, ancho: 0.66, malla: g, sombra, aro, tex: null, info: { nombre: o.nombre || "Barco", fotos: [] }, bando: o.bando, uid: o.uid || null, anim: "reposo", fase: rnd() * 10, mira: null, sentido: 1, alto: 0, casilla: null, vela };
      colocar(t, u, v); tropas.push(t); return t;
    };
    function colocar(t, u, v) {
      const c = casilla(Math.floor(u), Math.floor(v)), enAgua = !!(c && c.t === "agua");
      const puerta = partidaEst && c && c.est && t.tam !== 2 && !t.barco && !t.vuela ? (c.est === "ciudad" ? 0.33 : 0.3) : 0;
      const ang = puerta ? PUERTAS.get(Math.floor(u) + "," + Math.floor(v)) || 0 : 0;
      const X = mundoX(u + Math.sin(ang) * puerta), Z = mundoZ(v + Math.cos(ang) * puerta);
      const nadando = enAgua && t.nada;
      const kc = Math.floor(u) + "," + Math.floor(v), sube = t.barco || t.vuela ? 0 : PIEDRA_ALTO.get(kc) || PUENTE_ALTO.get(kc) || 0;
      const y = t.barco ? 0 : nadando ? -0.3 * (t.grande || 1) : Math.max(0, altura(X, Z)) + (enAgua && !t.vuela ? 0.12 : 0) + sube;
      t.nadando = nadando; t.yNado = y;
      if (t.extra && t.n > 1 && !enAgua) {
        const hueco = Math.max(0.7, Math.min(1.35, t.ancho * 2.2)), f = FORMACION[t.n];
        [t.malla].concat(t.extra.map(e => e.malla)).forEach((m, q) => {
          const x = X + f[q][0] * hueco * (sube ? 0.6 : 1), z = Z + f[q][1] * hueco * (sube ? 0.6 : 1), yy = sube ? y : Math.max(0, altura(x, z));
          m.position.set(x, yy + t.alto, z);
          (q ? t.extra[q - 1].sombra : t.sombra).position.set(x, yy + 0.03, z);
          if (q) t.extra[q - 1].malla.visible = t.extra[q - 1].sombra.visible = verTropas;
        });
      } else {
        t.malla.position.set(X, y + t.alto, Z); t.sombra.position.set(X, y + 0.03, Z);
        if (t.extra) t.extra.forEach(e => { e.malla.visible = e.sombra.visible = false; });
      }
      t.aro.position.set(X, (t.barco ? 0 : y) + 0.04, Z);
      if (nadando) t.sombra.visible = false; else if (!t.barco) t.sombra.visible = verTropas;
      if (!t.barco && !t.vuela && !t.nada) {
        // las tropas embarcadas van en una barca
        if (enAgua && !t.balsa) { t.balsa = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.36), matMadera); grupo.add(t.balsa); }
        if (t.balsa) { t.balsa.visible = enAgua && verTropas; t.balsa.position.set(X, 0.05, Z); t.balsa.rotation.y = -cam.giro + Math.PI / 2; }
      }
      t.u = u; t.v = v; t.casilla = Math.floor(u) + "," + Math.floor(v);
    }
    /* Pone la escuadra en n figuras: las nuevas comparten imagen y animación con la primera; las que sobran se desploman */
    function fijarEscuadra(t, n) {
      if (!t.extra) return;
      n = Math.max(1, Math.min(t.max, n));
      while (t.extra.length < n - 1) {
        const m = new THREE.Mesh(t.malla.geometry, t.malla.material); m.rotation.order = "YXZ";
        const so = new THREE.Mesh(geoSombra, matSombra); so.scale.setScalar(t.ancho);
        grupo.add(m, so); t.extra.push({ malla: m, sombra: so, fase: rnd() * 0.3 });
      }
      while (t.extra.length > n - 1) { const e = t.extra.pop(); grupo.remove(e.sombra); caidas.push({ malla: e.malla, k: 0, grupo }); }
      t.n = n;
      if (t.u !== undefined) colocar(t, t.u, t.v);
    }
    const quitarFigura = t => {
      if (t.extra) t.extra.forEach(e => grupo.remove(e.malla, e.sombra));
      grupo.remove(t.malla, t.sombra, t.aro); if (t.balsa) grupo.remove(t.balsa);
      if (t.tex) { t.tex.dispose(); t.malla.geometry.dispose(); t.malla.material.dispose(); }
      t.aro.material.dispose(); ocupadas.delete(t.casilla);
      if (t.aura) { grupo.remove(t.aura); t.aura.material.dispose(); t.aura = null; }
      if (t.fuego) { t.fuego.geometry.dispose(); t.fuego.material.map.dispose(); t.fuego.material.dispose(); t.fuego = null; }
      tropas = tropas.filter(x => x !== t);
    };
    FIG = { poner: ponerFigura, barco: ponerBarco, quitar: quitarFigura, escuadra: fijarEscuadra };
    t_colocar = colocar;
    const ponerTropa = (bando, prefs, u, v, o = {}) => { const fac = facDe(bando); return ponerFigura(fac, elegir(fac, prefs), COLORES_BANDO[bando % 8], u, v, Object.assign({ bando }, o)); };
    if (partidaEst) { partidaFiguras(partidaEst); }
    else {
    const libreT = (x, y) => { const c = casilla(x, y); return c && tierraT(c) && !c.est && !ocupadas.has(x + "," + y); };
    const vecina = (p, hacia) => {
      let mejor = null;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if ((!dx && !dy) || !libreT(p.x + dx, p.y + dy)) continue; const d = hacia ? Math.hypot(p.x + dx - hacia.x, p.y + dy - hacia.y) : rnd(); if (!mejor || d < mejor.d) mejor = { x: p.x + dx, y: p.y + dy, d }; }
      return mejor;
    };
    const pn = mapa.nucleo, nucleoW = enSuelo(pn.x + 0.5, pn.y + 0.5);
    // Junto a cada capital, su guarnición mirando hacia el centro
    mapa.capitales.forEach((cp, k) => {
      const a = vecina(cp, pn); if (a) ponerTropa(k, ["lider"], a.x + 0.5, a.y + 0.5, { mira: nucleoW });
      const b = vecina(cp, null); if (b) ponerTropa(k, ["paladin", "guerrero"], b.x + 0.5, b.y + 0.5, { mira: nucleoW });
      const c2 = vecina(cp, null); if (c2) ponerTropa(k, ["piquero", "guerrero"], c2.x + 0.5, c2.y + 0.5, { mira: nucleoW });
    });
    // Si su ejército tiene una tropa grande, va junto a la capital
    mapa.capitales.forEach((cp, k) => {
      const fac = facDe(k), cl = Object.keys(GRANDES).find(c => indiceFiguras[fac] && indiceFiguras[fac][c]);
      const a = cl && vecina(cp, pn); if (a) ponerFigura(fac, cl, COLORES_BANDO[k % 8], a.x + 0.5, a.y + 0.5, { bando: k, mira: nucleoW });
    });
    // Un tirador en la cumbre más alta
    let cumbre = null;
    for (let y = 0; y < altoM; y++) for (let x = 0; x < anchoM; x++) { if (!libreT(x, y) || casilla(x, y).t !== "montana") continue; const h = altura(mundoX(x + 0.5), mundoZ(y + 0.5)); if (!cumbre || h > cumbre.h) cumbre = { x, y, h }; }
    if (cumbre) ponerTropa(1 % mapa.capitales.length, ["cazador"], cumbre.x + 0.5, cumbre.y + 0.5, { mira: nucleoW });
    // Una tropa en una placa imposible (levantada) y otra al borde de una grieta
    const imposibles = [];
    for (let y = 0; y < altoM; y++) for (let x = 0; x < anchoM; x++) { const c = casilla(x, y); if (libreT(x, y) && mapa.regiones[c.region].tipo === "imposible") imposibles.push({ x, y }); }
    if (imposibles.length) { const p = imposibles[Math.floor(rnd() * imposibles.length)]; ponerTropa(2 % mapa.capitales.length, ["arcanista", "guerrero"], p.x + 0.5, p.y + 0.5, { mira: nucleoW }); }
    for (let y = 0, hecho = false; y < altoM && !hecho; y++) for (let x = 0; x < anchoM; x++) {
      const c = casilla(x, y); if (!libreT(x, y)) continue;
      const o = casilla(x + 1, y);
      if (tierraT(o) && o.region !== c.region && Math.hypot(x - pn.x, y - pn.y) < 6) { ponerTropa(0, ["piquero"], x + 0.78, y + 0.5, { mira: enSuelo(x + 1.5, y + 0.5) }); hecho = true; break; }
    }
    // Escaramuza junto a una fortaleza: dos bandos frente a frente, atacando
    if (mapa.fortalezas.length && mapa.capitales.length > 2) {
      const f = mapa.fortalezas[0], a = vecina(f, null), b = a && vecina(a, null);
      if (a && b) {
        const ta = ponerTropa(1, ["guerrero"], a.x + 0.5, a.y + 0.5, { anim: "ataque" }), tb = ponerTropa(2, ["guerrero"], b.x + 0.5, b.y + 0.5, { anim: "ataque" });
        if (ta && tb) { ta.mira = tb.malla.position.clone(); tb.mira = ta.malla.position.clone(); tb.fase += 0.5; }
      }
    }
    // Una columna en marcha de la capital del bando 2 al Núcleo, por el relieve (va y vuelve)
    {
      const k = mapa.capitales.length > 1 ? 1 : 0, cp = mapa.capitales[k], r = ruta(cp, pn);
      if (r && r.length > 3) {
        const pts = r.slice(1, -1).map(([u, v]) => new THREE.Vector2(u, v));
        const largo = pts.reduce((a, p, i) => a + (i ? p.distanceTo(pts[i - 1]) : 0), 0);
        ["jinete", "guerrero", "piquero"].forEach((c, q) => { const t = ponerTropa(k, [c, "guerrero"], pts[0].x, pts[0].y, { anim: "marcha", camino: { pts, largo }, s: Math.max(0, largo * 0.4 - q * 0.9) }); if (t) t.velocidad = 0.55; });
      }
    }
    // Un volador dando vueltas sobre la provincia del Núcleo
    for (let k = 0; k < mapa.capitales.length; k++) {
      const fac = facDe(k), cl = Object.keys(indiceFiguras[fac] || {}).find(c => indiceFiguras[fac][c].fotos.includes("v1"));
      if (cl) { ponerTropa(k, [cl], pn.x + 2.5, pn.y + 0.5, { circulo: { cu: pn.x + 0.5, cv: pn.y + 0.5, r: 2.6 } }); break; }
    }
    // El grupo que toma el Núcleo: se rehace al cambiar de dueño
    rehacerNucleo = () => {
      tropas.filter(t => t.nucleo).forEach(quitarFigura);
      if (nucleoDe === null) return;
      ponerTropa(nucleoDe, ["lider"], pn.x + 0.5, pn.y + 0.82, { nucleo: true, anim: "ataque", mira: nucleoW.clone().add(new THREE.Vector3(3, 0, 0)) });
      [[-1, 0], [1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: pn.x + dx, y: pn.y + dy })).filter(p => libreT(p.x, p.y)).slice(0, 3)
        .forEach((p, q) => ponerTropa(nucleoDe, [["guerrero", "paladin"], ["piquero", "guerrero"], ["cazador", "guerrero"]][q], p.x + 0.5, p.y + 0.5, { nucleo: true, mira: enSuelo(p.x + 0.5 + (p.x - pn.x) * 3, p.y + 0.5 + (p.y - pn.y) * 3) }));
      sucio = true;
    };
    }
  }

  // ---- 13. El territorio: un velo del color de cada bando sobre sus provincias (cambia cuando cambian de dueño)
  pintarTerritorio = null;
  if (partidaEst) {
    const pt = new Float32Array(N * 3), ct = new Float32Array(N * 4);
    for (let k = 0; k < N; k++) { pt[k * 3] = pos.getX(k); pt[k * 3 + 1] = Math.max(pos.getY(k), 0) + 0.04; pt[k * 3 + 2] = pos.getZ(k); }
    const gt = new THREE.BufferGeometry(); gt.setAttribute("position", new THREE.BufferAttribute(pt, 3)); const atT = new THREE.BufferAttribute(ct, 4); gt.setAttribute("color", atT); gt.setIndex(indice);
    const terr = new THREE.Mesh(gt, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
    terr.renderOrder = 4; mundo.add(terr);
    pintarTerritorio = dueno => {
      for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
        const k = j * GW + i, c = casilla(Math.floor(i / R - MG), Math.floor(j / R - MG));
        const d = c && c.region >= 0 && c.t !== "agua" && c.t !== "vacio" ? dueno(c.region) : null;
        if (d === null || d === undefined || d < 0) { ct[k * 4 + 3] = 0; continue; }
        const col = new THREE.Color(COLORES_BANDO[d % 8]);
        ct[k * 4] = col.r; ct[k * 4 + 1] = col.g; ct[k * 4 + 2] = col.b; ct[k * 4 + 3] = 0.17;
      }
      atT.needsUpdate = true; sucio = true;
    };
  }

  // ---- 12. La niebla de guerra: lo que tu bando no ha visto, casi negro; lo que vio pero no ve ahora, en penumbra
  pintarNiebla = null; nieblaTile = null;
  if (partidaEst && partida && partida.H !== null && partida.H !== undefined) {
    const pn = new Float32Array(N * 3), cn = new Float32Array(N * 4);
    for (let k = 0; k < N; k++) { pn[k * 3] = pos.getX(k); pn[k * 3 + 1] = Math.max(pos.getY(k), 0) + 0.06; pn[k * 3 + 2] = pos.getZ(k); cn[k * 4] = 0.03; cn[k * 4 + 1] = 0.035; cn[k * 4 + 2] = 0.05; }
    const gn = new THREE.BufferGeometry(); gn.setAttribute("position", new THREE.BufferAttribute(pn, 3)); const at4 = new THREE.BufferAttribute(cn, 4); gn.setAttribute("color", at4); gn.setIndex(indice);
    const niebla = new THREE.Mesh(gn, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
    niebla.renderOrder = 5; mundo.add(niebla);
    const ALFA = [0.9, 0.5, 0];
    pintarNiebla = vis => {
      nieblaTile = new Float32Array(anchoM * altoM);
      for (let i = 0; i < anchoM * altoM; i++) nieblaTile[i] = ALFA[Math.min(2, vis[i] || 0)];
      const at = (x, y) => (x < 0 || y < 0 || x >= anchoM || y >= altoM ? 0.6 : nieblaTile[y * anchoM + x]);
      for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
        const u = i / R - MG - 0.5, v = j / R - MG - 0.5, x = Math.floor(u), y = Math.floor(v), fx = u - x, fy = v - y;
        const a = at(x, y) * (1 - fx) * (1 - fy) + at(x + 1, y) * fx * (1 - fy) + at(x, y + 1) * (1 - fx) * fy + at(x + 1, y + 1) * fx * fy;
        cn[(j * GW + i) * 4 + 3] = a;
      }
      at4.needsUpdate = true; sucio = true;
    };
  }

  // ---- 10. Luz, niebla y cielo según el lugar
  const ext = Math.max(anchoM, altoM) * T / 2 + 6;
  sol.position.set(-ext * 0.9, ext * 1.3, ext * 0.6); sol.target.position.set(0, 0, 0);
  Object.assign(sol.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: ext * 4 }); sol.shadow.camera.updateProjectionMatrix();
  {
    const cv = document.createElement("canvas"); cv.width = 2; cv.height = 256; const g = cv.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, at.arriba); gr.addColorStop(0.62, at.horizonte); gr.addColorStop(1, at.niebla); g.fillStyle = gr; g.fillRect(0, 0, 2, 256);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    if (escena.background && escena.background.isTexture) escena.background.dispose();
    escena.background = tex; escena.fog = new THREE.Fog(new THREE.Color(at.niebla), 40, 200);
  }
  cielo.color.set(at.cieloL); cielo.groundColor.set(at.sueloL); sol.color.set(at.sol); sol.intensity = at.solI;
  animados.push((dt, t) => moverTropas(dt, t));
  renderer.shadowMap.needsUpdate = true;
  verTodo(true);
  sucio = true;
}

/* ---------------------------------------------------------------- cámara de mapa de campaña */
const cam = { x: 0, z: 0, dist: 40, giro: 0, incl: 0 };     // lo que se ve
const meta = { x: 0, z: 0, dist: 40, giro: 0, incl: 0 };    // hacia donde va
const DMIN = 6, dmax = () => Math.max(anchoM, altoM) * T * 1.8;
/* La inclinación depende del zoom: de cerca, casi rasante; de lejos, casi desde arriba. El jugador la corrige un poco. */
const inclinacion = (dist, extra) => Math.max(0.3, Math.min(1.45, 0.55 + suave(DMIN, dmax() * 0.8, dist) * 0.75 + extra));
function verTodo(ya) {
  Object.assign(meta, { x: 0, z: T * 0.8, dist: Math.max(anchoM, altoM * camara.aspect * 0.75) * T * 1.5, giro: 0, incl: 0 });
  if (ya) Object.assign(cam, meta);
}
function limitar() {
  const lx = anchoM * T / 2 + 2, lz = altoM * T / 2 + 2;
  meta.x = Math.max(-lx, Math.min(lx, meta.x)); meta.z = Math.max(-lz, Math.min(lz, meta.z));
  meta.dist = Math.max(DMIN, Math.min(dmax(), meta.dist)); meta.incl = Math.max(-0.35, Math.min(0.3, meta.incl));
}
function colocarCamara() {
  const a = inclinacion(cam.dist, cam.incl), ty = Math.max(0, altura(cam.x, cam.z)) * 0.6;
  const px = cam.x + Math.sin(cam.giro) * Math.cos(a) * cam.dist, pz = cam.z + Math.cos(cam.giro) * Math.cos(a) * cam.dist;
  let py = ty + Math.sin(a) * cam.dist;
  py = Math.max(py, Math.max(0, altura(px, pz)) + 1.2);
  camara.position.set(px, py, pz); camara.lookAt(cam.x, ty, cam.z);
  if (escena.fog) { escena.fog.near = cam.dist * 0.9; escena.fog.far = cam.dist * 3.2 + 30; }
}
function moverCamara(dt) {
  const f = 1 - Math.exp(-dt * 9);
  let mov = false;
  for (const k of ["x", "z", "dist", "giro", "incl"]) { const d = meta[k] - cam[k]; if (Math.abs(d) > (k === "dist" ? 0.01 : 0.0005)) { cam[k] += d * f; mov = true; } else cam[k] = meta[k]; }
  if (mov) colocarCamara();
  return mov;
}

/* Rayo desde el cursor: el punto del relieve que hay debajo (avanzando por el rayo y afinando al final) */
const rayo = new THREE.Raycaster(), ndc = new THREE.Vector2();
function puntoBajo(cx, cy) {
  ndc.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1);
  rayo.setFromCamera(ndc, camara);
  const o = rayo.ray.origin, d = rayo.ray.direction, paso = 0.25;
  let t = 0, prev = 0;
  for (; t < 500; t += paso) {
    const x = o.x + d.x * t, z = o.z + d.z * t, y = o.y + d.y * t;
    if (y <= Math.max(altura(x, z), 0)) break;
    prev = t;
  }
  if (t >= 500) return null;
  let a = prev, b = t;
  for (let q = 0; q < 10; q++) { const m = (a + b) / 2, x = o.x + d.x * m, z = o.z + d.z * m; if (o.y + d.y * m <= Math.max(altura(x, z), 0)) b = m; else a = m; }
  return new THREE.Vector3(o.x + d.x * b, o.y + d.y * b, o.z + d.z * b);
}
/* El punto de una pieza de piedra bajo el cursor (asalto), un poco hacia dentro de la pieza */
function puntoPiedra(cx, cy) {
  if (!PIEDRA_ALTO.size || !elementos) return null;
  ndc.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1); rayo.setFromCamera(ndc, camara);
  const hit = rayo.intersectObjects(elementos.children, true)[0];
  if (!hit) return null;
  const q = hit.point.clone().addScaledVector(rayo.ray.direction, 0.15), k = Math.floor(casU(q.x)) + "," + Math.floor(casV(q.z));
  return PIEDRA_ALTO.has(k) ? q : null;
}
/* El punto del plano horizontal a la altura del centro de la vista (para arrastrar sin saltos) */
function puntoPlano(cx, cy, y) {
  ndc.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1);
  rayo.setFromCamera(ndc, camara);
  const p = new THREE.Vector3();
  return rayo.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), p) ? p : null;
}

/* ---------------------------------------------------------------- ratón, teclado y dedos */
const el = renderer.domElement;
let arrastre = null, giroRaton = null, ultimoRaton = null;
const dedos = new Map();
el.addEventListener("contextmenu", e => e.preventDefault());
let cajaSel = null;
const cajaEl = document.createElement("div"); cajaEl.className = "caja-sel"; document.body.appendChild(cajaEl);
el.addEventListener("pointerdown", e => {
  el.setPointerCapture(e.pointerId);
  if (EN_TABLERO && e.button === 0 && e.shiftKey && TAB.ganchos.alCaja) { cajaSel = { x0: e.clientX, y0: e.clientY, x1: e.clientX, y1: e.clientY }; return; }
  if (e.pointerType === "touch") { dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (dedos.size === 2) arrastre = null; }
  if (e.button === 0 && dedos.size < 2) {
    const y = Math.max(0, altura(cam.x, cam.z)) * 0.6, p = puntoPlano(e.clientX, e.clientY, y);
    if (p) arrastre = { y, p, movido: false, sx: e.clientX, sy: e.clientY };
  } else if (e.button === 2 || e.button === 1) giroRaton = { x: e.clientX, y: e.clientY };
});
el.addEventListener("pointermove", e => {
  ultimoRaton = { x: e.clientX, y: e.clientY };
  if (cajaSel) { cajaSel.x1 = e.clientX; cajaSel.y1 = e.clientY; Object.assign(cajaEl.style, { display: "block", left: Math.min(cajaSel.x0, cajaSel.x1) + "px", top: Math.min(cajaSel.y0, cajaSel.y1) + "px", width: Math.abs(cajaSel.x1 - cajaSel.x0) + "px", height: Math.abs(cajaSel.y1 - cajaSel.y0) + "px" }); return; }
  if (e.pointerType === "touch" && dedos.has(e.pointerId)) {
    const antes = [...dedos.values()].map(p => ({ ...p }));
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (dedos.size === 2) {
      const ahora = [...dedos.values()];
      const d0 = Math.hypot(antes[0].x - antes[1].x, antes[0].y - antes[1].y), d1 = Math.hypot(ahora[0].x - ahora[1].x, ahora[0].y - ahora[1].y);
      const a0 = Math.atan2(antes[1].y - antes[0].y, antes[1].x - antes[0].x), a1 = Math.atan2(ahora[1].y - ahora[0].y, ahora[1].x - ahora[0].x);
      if (d1 > 0 && d0 > 0) meta.dist *= d0 / d1;
      meta.giro -= a1 - a0; limitar(); return;
    }
  }
  if (arrastre) {
    if (Math.hypot(e.clientX - arrastre.sx, e.clientY - arrastre.sy) > 3) arrastre.movido = true;
    const p = puntoPlano(e.clientX, e.clientY, arrastre.y);
    if (p) { meta.x += arrastre.p.x - p.x; meta.z += arrastre.p.z - p.z; limitar(); cam.x = meta.x; cam.z = meta.z; colocarCamara(); sucio = true; }
  } else if (giroRaton) {
    meta.giro -= (e.clientX - giroRaton.x) * 0.006; meta.incl += (e.clientY - giroRaton.y) * 0.004;
    giroRaton = { x: e.clientX, y: e.clientY }; limitar();
  }
  pedirMarca = true;
});
const casillaBajo = (cx, cy) => { const p = puntoPiedra(cx, cy) || puntoBajo(cx, cy); if (!p) return null; const x = Math.floor(casU(p.x)), y = Math.floor(casV(p.z)), c = casilla(x, y); return c && c.t !== "vacio" ? { x, y } : null; };
const soltar = e => {
  if (EN_TABLERO && e.type === "pointerup") {
    if (cajaSel) {
      cajaEl.style.display = "none";
      const a = casillaBajo(Math.min(cajaSel.x0, cajaSel.x1), Math.min(cajaSel.y0, cajaSel.y1)), b = casillaBajo(Math.max(cajaSel.x0, cajaSel.x1), Math.max(cajaSel.y0, cajaSel.y1));
      const c = casillaBajo(Math.min(cajaSel.x0, cajaSel.x1), Math.max(cajaSel.y0, cajaSel.y1)), d = casillaBajo(Math.max(cajaSel.x0, cajaSel.x1), Math.min(cajaSel.y0, cajaSel.y1));
      const pts = [a, b, c, d].filter(Boolean);
      if (pts.length) TAB.ganchos.alCaja(Math.min(...pts.map(q => q.x)), Math.min(...pts.map(q => q.y)), Math.max(...pts.map(q => q.x)), Math.max(...pts.map(q => q.y)));
      cajaSel = null; return;
    }
    if (arrastre && !arrastre.movido && dedos.size <= 1) { const q = casillaBajo(e.clientX, e.clientY); if (q && TAB.ganchos.alTocar) TAB.ganchos.alTocar(q.x, q.y, e.pointerType === "touch"); }
  }
  dedos.delete(e.pointerId); arrastre = null; giroRaton = null;
};
el.addEventListener("pointerup", soltar); el.addEventListener("pointercancel", soltar);
el.addEventListener("pointerleave", () => { ultimoRaton = null; pedirMarca = true; });
el.addEventListener("wheel", e => {
  e.preventDefault();
  const p = puntoBajo(e.clientX, e.clientY), antes = meta.dist;
  meta.dist *= Math.pow(1.0015, e.deltaY * (e.deltaMode === 1 ? 30 : 1)); limitar();
  // se acerca hacia el cursor, no hacia el centro
  if (p && meta.dist < antes) { const f = 1 - meta.dist / antes; meta.x += (p.x - meta.x) * f; meta.z += (p.z - meta.z) * f; limitar(); }
}, { passive: false });
el.addEventListener("dblclick", e => { if (EN_TABLERO) return; const p = puntoBajo(e.clientX, e.clientY); if (p) { meta.x = p.x; meta.z = p.z; meta.dist = Math.min(meta.dist, 13 * K); limitar(); } });
const teclas = new Set();
/* En el tablero las teclas se pasan al juego tal cual (sus atajos: n, tab, 0-5, + - para el zoom...) */
function reenviar(e) {
  try {
    const ev = new PADRE.KeyboardEvent(e.type, { key: e.key, code: e.code, shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, altKey: e.altKey, metaKey: e.metaKey, repeat: e.repeat, bubbles: true, cancelable: true });
    if (!PADRE.document.body.dispatchEvent(ev)) e.preventDefault();
  } catch (err) { /* nada */ }
}
addEventListener("keydown", e => {
  if (EN_TABLERO) { reenviar(e); if (e.key === "Tab") e.preventDefault(); if (e.key.startsWith("Arrow")) teclas.add(e.key.toLowerCase()); return; }
  if (e.target.tagName === "SELECT") return;
  const k = e.key.toLowerCase();
  if (k === "t") alternar("tropas"); else if (k === "g") alternar("rejilla"); else if (k === "b") alternar("fronteras"); else if (k === "n") alternar("nombres");
  else if (e.key === "Home") verTodo(false);
  else teclas.add(k);
});
addEventListener("keyup", e => { if (EN_TABLERO) reenviar(e); teclas.delete(e.key.toLowerCase()); });
addEventListener("blur", () => teclas.clear());
function teclado(dt) {
  if (!teclas.size) return;
  const v = meta.dist * 0.9 * dt;
  let fx = 0, fz = 0;
  if (teclas.has("w") || teclas.has("arrowup")) fz -= 1;
  if (teclas.has("s") || teclas.has("arrowdown")) fz += 1;
  if (teclas.has("a") || teclas.has("arrowleft")) fx -= 1;
  if (teclas.has("d") || teclas.has("arrowright")) fx += 1;
  meta.x += (fx * Math.cos(cam.giro) + fz * Math.sin(cam.giro)) * v;
  meta.z += (-fx * Math.sin(cam.giro) + fz * Math.cos(cam.giro)) * v;
  if (teclas.has("q")) meta.giro += dt * 1.4;
  if (teclas.has("e")) meta.giro -= dt * 1.4;
  if (teclas.has("r") || teclas.has("+")) meta.dist *= 1 - dt * 1.2;
  if (teclas.has("f") || teclas.has("-")) meta.dist *= 1 + dt * 1.2;
  limitar();
}

/* La casilla bajo el cursor: un recuadro pegado al relieve y su ficha */
let pedirMarca = false;
const info = document.getElementById("info");
const NOMBRE_EST = { ciudad: "Ciudad", fortaleza: "Fortaleza", ruinas: "Ruinas", nucleo: "El Núcleo del Sueño", costura: "Costura" };
function actualizarMarca() {
  pedirMarca = false;
  const p = ultimoRaton && !arrastre ? puntoBajo(ultimoRaton.x, ultimoRaton.y) : null;
  const x = p ? Math.floor(casU(p.x)) : -1, y = p ? Math.floor(casV(p.z)) : -1, c = casilla(x, y);
  if (EN_TABLERO && TAB.ganchos.alPasar) { const k = c && c.t !== "vacio" ? x + "," + y : ""; if (k !== TAB.hover) { TAB.hover = k; TAB.ganchos.alPasar(k ? x : -1, k ? y : -1); } }
  if (!c || c.t === "vacio") { marca.visible = false; info.style.display = "none"; sucio = true; return; }
  const pts = [];
  const sobre = (u, v) => Math.max(altura(mundoX(u), mundoZ(v)), 0) + 0.05;
  const borde = [[x, y, x + 1, y], [x + 1, y, x + 1, y + 1], [x + 1, y + 1, x, y + 1], [x, y + 1, x, y]];
  borde.forEach(([u0, v0, u1, v1]) => { for (let q = 0; q < R; q++) { const t = q / R, u = u0 + (u1 - u0) * t, v = v0 + (v1 - v0) * t; pts.push(mundoX(u), sobre(u, v), mundoZ(v)); } });
  marca.geometry.dispose(); marca.geometry = new THREE.BufferGeometry(); marca.geometry.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)); marca.visible = true;
  const te = D.TERRENOS[c.t], rg = c.region >= 0 ? mapa.regiones[c.region] : null;
  const capital = mapa.capitales.findIndex(q => q.x === x && q.y === y);
  const est = capital >= 0 ? `Capital del bando ${capital + 1}` : c.est ? NOMBRE_EST[c.est] : c.vado ? "Vado" : "";
  const aqui = tropas.filter(u => u.casilla === x + "," + y).map(u => { const w = partida && u.uid && partida.est.unidades[u.uid]; return `${u.info.nombre}${u.bando >= 0 ? ` (bando ${u.bando + 1})` : ""}${w ? ` · ${w.hp} de vida` : ""}`; });
  info.innerHTML = `${aqui.length ? `<b>${aqui.join(", ")}</b><br>` : ""}<b>${te.nombre}</b>${est ? ` · ${est}` : ""}<small>${te.mov ? `Movimiento ${te.mov} · defensa +${te.def}` : te.navegable ? "Agua navegable" : "No se pisa"}</small>${rg ? `<small>${rg.nombre} · fragmento ${{ estable: "estable", onirico: "onírico", imposible: "imposible" }[rg.tipo]}, estabilidad ${rg.estab} %</small>` : ""}`;
  info.style.display = "block"; sucio = true;
}

/* Nombres de provincia: solo de cerca, para leer el sitio que se mira; de lejos el campo de batalla queda limpio. No se pisan: primero el Núcleo,
   luego las capitales y después el resto; el que choca con uno ya puesto no se ve */
const v3 = new THREE.Vector3(), PRIO = { nucleo: 0, capital: 1, ciudad: 2 };
function colocarNombres() {
  const ver = verNombres ? 1 - suave(13 * K, 20 * K, cam.dist) : 0, puestos = [];
  nombres.slice().sort((a, b) => PRIO[a.clase] - PRIO[b.clase]).forEach(n => {
    let a = n.clase === "ciudad" ? (verNombres ? 1 - suave(9 * K, 14 * K, cam.dist) : 0) : ver;
    if (nieblaTile) { const x = Math.floor(casU(n.pos.x)), y = Math.floor(casV(n.pos.z)); if (x >= 0 && y >= 0 && x < anchoM && y < altoM && nieblaTile[y * anchoM + x] > 0.8) a = 0; }
    v3.copy(n.pos).project(camara);
    if (a < 0.02 || v3.z > 1) { n.el.style.opacity = 0; return; }
    const x = (v3.x * 0.5 + 0.5) * innerWidth, y = (-v3.y * 0.5 + 0.5) * innerHeight;
    if (!n.w) { n.w = n.el.offsetWidth + 10; n.h = n.el.offsetHeight + 4; }
    const r = { x0: x - n.w / 2, x1: x + n.w / 2, y0: y - n.h / 2, y1: y + n.h / 2 };
    if (puestos.some(o => r.x0 < o.x1 && r.x1 > o.x0 && r.y0 < o.y1 && r.y1 > o.y0)) { n.el.style.opacity = 0; return; }
    puestos.push(r);
    n.el.style.opacity = a; n.el.style.left = `${x}px`; n.el.style.top = `${y}px`;
  });
}

/* ---------------------------------------------------------------- las tropas en cada fotograma: miran a la cámara, se animan y marchan */
let t_colocar = null;
const vA = new THREE.Vector3(), vB = new THREE.Vector3();
const ROJO = new THREE.Color(1, 0.25, 0.2);
const PASOS = { golpe: ["a0", "a1", "a2", "a2", "a2", "idle"], reposo: ["idle"], marcha: ["w1", "idle", "w2", "idle"], ataque: ["idle", "a0", "a1", "a2", "a2", "idle", "idle", "idle"], vuelo: ["v1", "idle", "v2", "idle"] };
/* Héroes y líderes traen secuencias largas con sus tiempos (info.sec, del índice): reposo, paso, ataque y sus habilidades
   (info.hab dice cuál es la 1 y cuál la 2). Las de bucle siguen el reloj; las de una vez (u.una: el golpe, una habilidad)
   empiezan cuando toca y, en el golpe, la parte de antes del impacto se encoge para que pegue cuando pega el tablero. */
const SEC_DE_ANIM = { reposo: "reposo", marcha: "paso", ataque: "ataque" };
const durSec = s => s.reduce((a, p) => a + p[1], 0);
function fotoDeSec(s, ms, bucle) { if (bucle) ms %= durSec(s) || 1; for (const p of s) { if (ms < p[1]) return p[0]; ms -= p[1]; } return s[s.length - 1][0]; }
// cuándo empieza el fotograma del impacto (a2, o el que más se parezca); si no lo hay, a poco más de la mitad
function impactoDe(s) { let m = 0; for (const p of s) { if (/^d?a2/.test(p[0])) return m; m += p[1]; } return durSec(s) * 0.55; }
function unaVez(u, s, imp, objetivo) {
  const esc = imp > 0 && objetivo ? Math.min(1, objetivo / imp) : 1;
  u.una = { s, t0: tReloj, vel: partida ? partida.velocidad : 1, imp: imp || 0, esc };
}
function fotoDeUna(u, t) {
  const a = u.una, ms = (t - a.t0) * 1000 * a.vel, pre = a.imp * a.esc;
  const o = ms < pre ? ms / a.esc : a.imp + (ms - pre);
  if (o >= durSec(a.s)) { u.una = null; return null; }
  return fotoDeSec(a.s, o, false);
}
function pisotón(u) {
  if (typeof onda !== "function" || !mundo) return;
  onda(u.sombra.position.clone(), 0xb8ab90, 0.7 * u.grande, 380);
  vA.copy(u.malla.position).project(camara);
  if (Math.abs(vA.x) < 1 && Math.abs(vA.y) < 1 && cam.dist < 40 * K) temblor = Math.max(temblor, 0.25 * u.grande);
}
function moverTropas(dt, t) {
  for (let q = caidas.length - 1; q >= 0; q--) {
    const c = caidas[q]; c.k += dt * 2.4;
    if (c.k >= 1) { c.grupo.remove(c.malla); caidas.splice(q, 1); continue; }
    c.malla.rotation.z = c.k * 1.3 * Math.sign(c.malla.scale.x || 1); c.malla.scale.y *= 1 - dt * 2; c.malla.position.y -= dt * 0.6;
  }
  if (!tropas.length) return;
  const incl = inclinacion(cam.dist, cam.incl) * 0.55;
  tropas.forEach(u => {
    if (u.barco) {
      u.malla.position.y = Math.sin(t * 1.3 + u.fase) * 0.04;
      if (u.mira) u.malla.rotation.y = Math.atan2(-(u.mira.z - u.malla.position.z), u.mira.x - u.malla.position.x);
      u.aro.visible = verTropas; return;
    }
    // en marcha: avanza por su camino y da la vuelta al llegar a un extremo
    if (u.camino) {
      const { pts, largo } = u.camino; u.s += dt * (u.velocidad || 0.5) * u.sentido;
      if (u.s > largo) { u.s = largo; u.sentido = -1; } else if (u.s < 0) { u.s = 0; u.sentido = 1; }
      let r = u.s, i = 1; while (i < pts.length - 1 && r > pts[i].distanceTo(pts[i - 1])) { r -= pts[i].distanceTo(pts[i - 1]); i++; }
      const a = pts[i - 1], b = pts[i], f = Math.min(1, r / (a.distanceTo(b) || 1));
      t_colocar(u, a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f);
      u.mira = vA.set(mundoX(u.sentido > 0 ? b.x : a.x), 0, mundoZ(u.sentido > 0 ? b.y : a.y)).clone();
    }
    if (u.circulo) {
      const an = t * 0.35 + u.fase, c = u.circulo;
      t_colocar(u, c.cu + Math.cos(an) * c.r, c.cv + Math.sin(an) * c.r);
      u.malla.position.y += Math.sin(t * 1.7) * 0.15;
      u.mira = vA.set(mundoX(c.cu + Math.cos(an + 0.3) * c.r), 0, mundoZ(c.cv + Math.sin(an + 0.3) * c.r)).clone();
    }
    // de cara a la cámara, algo echada hacia atrás
    u.malla.rotation.set(-incl, cam.giro, 0);
    // hacia dónde mira: si su objetivo queda a la izquierda en pantalla, se da la vuelta
    let voltea = false;
    if (u.mira) { vA.copy(u.malla.position).project(camara); vB.copy(u.mira).project(camara); voltea = vB.x < vA.x; }
    // de lejos crecen un poco, para que se sigan leyendo
    const crece = Math.max(1, Math.min(2.2, cam.dist / (21 * K))) * (u.encoge === undefined ? 1 : u.encoge) * (u.n > 1 ? 0.82 : 1) * (u.grande || 1) * (u.porte || 1);
    const respira = u.grande > 1 && u.anim !== "marcha" ? 1 + Math.sin(t * 1.4 + u.fase) * 0.022 : 1;
    u.malla.scale.set(voltea ? -crece : crece, crece * respira, crece); u.crece = crece;
    if (u.extra) u.extra.forEach(e => { e.malla.rotation.copy(u.malla.rotation); e.malla.scale.copy(u.malla.scale); e.sombra.scale.setScalar(u.ancho * Math.sqrt(crece)); });
    const cg = Math.sqrt(crece / (u.grande || 1));
    u.aro.scale.setScalar(u.ancho * 1.05 * cg * (u.n > 2 ? 1.75 : u.n > 1 ? 1.5 : 1)); u.sombra.scale.setScalar(u.ancho * cg);
    if (u.aura) { u.aura.position.copy(u.aro.position); u.aura.position.y += 0.005; u.aura.scale.setScalar(u.ancho * 1.38 * cg); u.aura.visible = u.aro.visible; u.aura.material.opacity = 0.62 + Math.sin(t * 1.4 + u.fase) * 0.2; }
    // las que nadan se mecen y dejan ondas en el agua
    if (u.nadando) {
      u.malla.position.y = u.yNado + Math.sin(t * 1.6 + u.fase) * 0.05;
      const o = Math.floor((t + u.fase) / 1.3); if (o !== u.ondaNado) { u.ondaNado = o; if (typeof onda === "function") onda(new THREE.Vector3(u.malla.position.x, 0.02, u.malla.position.z), 0xdff2ff, 0.55 * (u.grande || 1), 1100); }
    }
    // los grandes pisan fuerte: en cada paso, polvo bajo los pies y un temblor si están a la vista
    if (u.grande > 1.2 && u.anim === "marcha" && !u.nadando) { const pisa = Math.floor((t + u.fase) * 4); if (pisa !== u.pisada) { u.pisada = pisa; if (pisa % 2 === 0) pisotón(u); } }
    const pasos = PASOS[u.anim] || PASOS.reposo, fps = u.anim === "golpe" ? 10 : u.anim === "ataque" ? 7 : u.anim === "vuelo" ? 4 : u.anim === "marcha" ? 8 : 6;
    const tt = u.inicio !== undefined ? t - u.inicio : t + u.fase, paso = Math.floor(tt * fps);
    let cual = u.anim === "golpe" ? pasos[Math.min(pasos.length - 1, paso)] : pasos[paso % pasos.length];
    const S = u.info.sec;
    if (u.una) cual = fotoDeUna(u, t) || cual;
    if (!u.una && S && u.anim !== "golpe") {
      // Genichiro en pleno Desafío: el aura del duelo en lugar del reposo
      const nom = u.anim === "reposo" && u.duelo && S.duelo_aura ? "duelo_aura" : SEC_DE_ANIM[u.anim], s = nom && S[nom];
      if (s) cual = fotoDeSec(s, (u.inicio !== undefined ? t - u.inicio : t + u.fase) * 1000 * (u.anim === "marcha" && partida ? Math.min(4, partida.velocidad) : 1), true);
    }
    // el golpe recibido: un destello rojo que se apaga
    if (u.destello > 0) { u.destello = Math.max(0, u.destello - dt * 3.5); u.malla.material.color.copy(u.tinte).multiplyScalar(u.gastada ? 0.62 : 1).lerp(ROJO, u.destello); }
    let i = u.info.fotos.indexOf(cual); if (i < 0) i = 0;
    u.tex.offset.x = i / u.info.fotos.length;
    if (u.fuego) { u.fuego.material.map.offset.x = (Math.floor(t * 9 + u.fase * 3) % 4) / 4; u.fuego.material.opacity = 0.74 + Math.sin(t * 5.3 + u.fase) * 0.08; }
  });
}

/* ---------------------------------------------------------------- la partida real
   El motor y la máquina juegan una guerra de verdad. Cada acción se aplica entera, se guarda lo que pasó (los eventos del
   motor y cómo quedó todo) y la maqueta lo reproduce: marchas por la ruta, golpes, flechas, ondas, muertes, reclutas y
   ciudades que cambian de bandera. Al final de cada acción las figuras se ajustan a cómo quedó el estado. */
const FMo = PADRE.FracturaMotor, IAo = PADRE.FracturaIA;
let partida = null;
const VARIANTES = { okran: { guerrero: { f: "guerrero_f", alt: ["guerrero_goliath"] }, cazador: { f: "cazador_f" }, chaman: { f: "chaman_f" }, berserker: { f: "berserker_f" }, paladin: { alt: ["paladin_goliath"] } } };
const colorDe = d => (d >= 0 ? COLORES_BANDO[d % 8] : "#9a9a9a");
const centroDe = (u, x = u.x, y = u.y) => (u.tam === 2 ? [x + 1, y + 1] : [x + 0.5, y + 0.5]);
function claveFigura(est, u) {
  if (u.clase === "heroe" && u.heroe && indiceFiguras.heroes && indiceFiguras.heroes[u.heroe]) return ["heroes", u.heroe];
  if (u.dueno < 0 || u.clase === "salvaje") { const c = u.criatura || u.bestia; return ["criaturas", c && indiceFiguras.criaturas[c] ? c : "errante"]; }
  const fac = est.jugadores[u.dueno].faccion, idx = indiceFiguras[fac] || {}, v = (VARIANTES[fac] || {})[u.clase], sol = u.s || {};
  let k = u.clase;
  if (v) { if (sol.sexo === "f" && v.f) k = v.f; else if (v.alt) { let h = 0; for (const ch of String(sol.id || u.uid)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const ops = [u.clase].concat(v.alt); k = ops[h % ops.length]; } }
  if (!idx[k]) k = idx[u.clase] ? u.clase : idx.guerrero ? "guerrero" : Object.keys(idx)[0];
  return [fac, k];
}
function crearVisual(est, u, x, y) {
  const [cu, cv] = centroDe(u, x === undefined ? u.x : x, y === undefined ? u.y : y);
  let t;
  if (FMo.esBarco(u)) t = FIG.barco(colorDe(u.dueno), cu, cv, { uid: u.uid, bando: u.dueno, nombre: (D.CLASES[u.clase] || {}).nombre });
  else {
    const [fac, k] = claveFigura(est, u), hpMax = Math.max(1, FMo.ef(est, u).hpMax);
    const unica = u.clase === "heroe" || u.clase === "lider" || !!u.lider || u.tam === 2 || u.dueno < 0;
    t = FIG.poner(fac, k, colorDe(u.dueno), cu, cv, { uid: u.uid, bando: u.dueno, sinDespejar: true, unica, hp: u.hp, hpMax, gigante: u.tam === 2 });
    if (t) FIG.escuadra(t, cuentaEscuadra(t));
  }
  if (t) { t.dueno = u.dueno; t.tam = u.tam; partida.vis.set(u.uid, t); adornar(t, est, u); }
  return t;
}
const cuentaEscuadra = t => (t.max <= 1 ? 1 : Math.max(1, Math.ceil(t.max * Math.max(0, t.hp) / t.hpMax - 1e-6)));
function vidaEscuadra(t, hp) { if (!t || t.barco || !t.extra) return; t.hp = Math.max(0, Math.min(t.hpMax, hp)); FIG.escuadra(t, cuentaEscuadra(t)); }
/* Lo que lleva este soldado y cómo está, para su figura: el porte según el rango, un aro de su metal a los pies y la tira
   con sus adornos. Solo cambia la textura si cambia algo */
function adornoDe(est, u) {
  const S = PADRE.FracturaSoldados, s = u.s, hpMax = Math.max(1, FMo.ef(est, u).hpMax);
  const ad = { rango: 0, cap: false, bando: colorDe(u.dueno), herido: u.hp <= hpMax * 0.45 };
  if (s) {
    ad.rango = S && S.rangoIndice ? Math.min(4, S.rangoIndice((s.victorias || 0) + (u.vicG || 0))) : 0;
    ad.cap = !!s.capitan;
    ["arma", "armadura", "accesorio", "estandarte"].forEach(k => { const id = s.equipo && s.equipo[k], inst = id && est.reliquias && est.reliquias[id]; if (inst && RELIQUIA_FIG[inst.def]) ad[k] = inst.def; });
  }
  return ad;
}
/* Fuera de una reproducción: una habilidad que no dejó efectos se ve igual (su recarga subió) y Genichiro sabe si
   sigue en su Desafío (bucle del aura; al acabar, su cierre) */
function secuenciasDe(t, est, u) {
  const S = t.info.sec; if (!S) return;
  const cd = u.cd || 0, cd2 = u.cd2 || 0;
  if (t.cdV !== undefined && t.info.hab && !t.una) {
    const n = cd > t.cdV ? 1 : cd2 > t.cd2V ? 2 : 0, s = n && S[t.info.hab[n - 1]];
    if (s) unaVez(t, s, 0, 0);
  }
  t.cdV = cd; t.cd2V = cd2;
  if (S.duelo_aura) {
    const ahora = (est.desafios || []).some(d => (d.a === u.uid || d.b === u.uid) && d.hasta >= est.turno && est.unidades[d.a] && est.unidades[d.b]);
    if (t.duelo && !ahora && S.duelo_fin && !t.una) unaVez(t, S.duelo_fin, 0, 0);
    t.duelo = ahora;
  }
}
function adornar(t, est, u) {
  if (!t || t.barco || !t.info || !t.info.fotos || !t.info.fotos.length) return;
  fuegoDeRacha(t, est, u);
  secuenciasDe(t, est, u);
  const heroe = u.clase === "heroe" || !!u.heroe;
  const ad = heroe ? { rango: 0, bando: colorDe(u.dueno) } : adornoDe(est, u), firma = firmaAdorno(ad);   // un héroe solo cambia las claves de color
  t.porte = 1 + [0, 0.04, 0.08, 0.13, 0.18][ad.rango] + (ad.cap ? 0.06 : 0);
  const metal = ad.cap ? "#e3bb4e" : METAL_RANGO[ad.rango];
  if (metal && !t.aura) { t.aura = new THREE.Mesh(t.aro.geometry, new THREE.MeshBasicMaterial({ color: metal, transparent: true, opacity: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); t.aro.parent.add(t.aura); }
  if (t.aura) { if (metal) t.aura.material.color.set(metal); t.aura.visible = !!metal; if (!metal) { t.aura.parent.remove(t.aura); t.aura.material.dispose(); t.aura = null; } }
  if (firma === (t.firmaAdorno || "")) return;
  const nueva = texturaAdornada(t.fac, t.clave, t.info, ad);
  nueva.repeat.copy(t.tex.repeat); nueva.offset.copy(t.tex.offset);
  t.tex.dispose(); t.tex = nueva; t.malla.material.map = nueva; t.malla.material.needsUpdate = true; t.firmaAdorno = firma; sucio = true;
}
function partidaFiguras(est) { partida.vis = new Map(); const sn = instantanea(est); Object.values(est.unidades).forEach(u => { if (sn.u[u.uid].ve) crearVisual(est, u); }); }
function instantanea(e) {
  const H = partida && partida.H !== undefined ? partida.H : null, mira = H !== null && H >= 0;
  const u = {}; Object.values(e.unidades).forEach(w => { u[w.uid] = { x: w.x, y: w.y, dueno: w.dueno, hp: w.hp, cd: w.cd || 0, cd2: w.cd2 || 0, ref: w, ve: !mira || w.dueno === H || FMo.veUnidad(e, H, w) }; });
  let vista = null, niebla = null;
  if (mira) { vista = new Uint8Array(e.ancho * e.alto); for (let y = 0; y < e.alto; y++) for (let x = 0; x < e.ancho; x++) vista[y * e.ancho + x] = FMo.veCasilla(e, H, x, y) ? 1 : 0; niebla = Array.from(e.vision[H]); }
  const c = {}; Object.values(e.ciudades).forEach(ci => { c[ci.x + "," + ci.y] = ci.dueno; });
  (e.fortalezas || []).forEach((f, i) => { c[f.x + "," + f.y] = (e.fortalezasDueno || [])[i]; });
  const q = FMo.unidadEn(e, e.nucleo.x, e.nucleo.y), d = q && q.dueno >= 0 ? q.dueno : null;
  return { u, c, vista, niebla, nucleo: d, hold: d === null ? 0 : (e.nucleoHold[d] || 0) / (e.hold || 6) };
}

const sonar = n => { if (EN_TABLERO && TAB.ganchos.alSonar && partida && partida.velocidad < 20) { try { TAB.ganchos.alSonar(n); } catch (e) { /* el sonido nunca rompe nada */ } } };
/* Tiempos: todo se divide por la velocidad elegida */
const vale = tok => partida && partida.token === tok;
const esperar = ms => new Promise(r => setTimeout(r, ms / (partida ? partida.velocidad : 1)));
function animar(ms, paso) {
  return new Promise(res => {
    const dur = ms / (partida ? partida.velocidad : 1), t0 = performance.now();
    const f = now => { const p = Math.min(1, (now - t0) / dur); paso(p); sucio = true; if (p < 1 && partida) requestAnimationFrame(f); else res(); };
    requestAnimationFrame(f);
  });
}
const vP = new THREE.Vector3();
/* La cámara va hacia la acción si queda fuera de la vista */
function enfocar(X, Z, espera = true) {
  if (!partida || !partida.seguir) return Promise.resolve();
  vP.set(X, Math.max(0, altura(X, Z)), Z).project(camara);
  if (Math.abs(vP.x) < 0.62 && Math.abs(vP.y) < 0.62 && vP.z < 1) return Promise.resolve();
  meta.x = X; meta.z = Z; limitar();
  return espera ? esperar(450) : Promise.resolve();
}
const sitioDe = (x, y) => { const X = mundoX(x + 0.5), Z = mundoZ(y + 0.5); return new THREE.Vector3(X, Math.max(0, altura(X, Z)), Z); };

/* Números que suben y se desvanecen (daño, curas) */
const flotantes = [];
function numero(pos, texto, color) {
  const el = document.createElement("div"); el.className = "dano"; el.textContent = texto; el.style.color = color; capaNombres.appendChild(el);
  flotantes.push({ el, pos: pos.clone().add(new THREE.Vector3(0, 1.1, 0)), t0: performance.now() });
}
function colocarFlotantes() {
  const ahora = performance.now();
  for (let q = flotantes.length - 1; q >= 0; q--) {
    const f = flotantes[q], p = (ahora - f.t0) / 1100;
    if (p >= 1) { f.el.remove(); flotantes.splice(q, 1); continue; }
    vP.copy(f.pos); vP.y += p * 0.9; vP.project(camara);
    f.el.style.left = `${(vP.x * 0.5 + 0.5) * innerWidth}px`; f.el.style.top = `${(-vP.y * 0.5 + 0.5) * innerHeight}px`; f.el.style.opacity = vP.z > 1 ? 0 : 1 - p * p;
  }
  if (flotantes.length) sucio = true;
}
/* Una onda que se abre sobre el suelo: el daño en área, las capturas, las curas, el polvo de una muerte */
function onda(pos, color, radio = 1.6, ms = 480) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.72, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.position.copy(pos).add(new THREE.Vector3(0, 0.08, 0)); m.renderOrder = 6; mundo.add(m);
  return animar(ms, p => { m.scale.setScalar(0.25 + radio * p); m.material.opacity = 0.9 * (1 - p); }).then(() => { mundo.remove(m); m.geometry.dispose(); m.material.dispose(); });
}
/* Un proyectil: flecha en arco, orbe de magia o disparo de pólvora */
function proyectil(a, b, arma, color) {
  const d = a.distanceTo(b);
  let m;
  if (arma === "magia") m = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  else if (arma === "polvora") m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({ color: 0x302820 }));
  else { m = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.5), new THREE.MeshBasicMaterial({ color: 0xe8dcc0 })); }
  m.renderOrder = 6; mundo.add(m);
  const alto = arma === "flecha" ? d * 0.22 : arma === "magia" ? d * 0.08 : 0, sig = new THREE.Vector3();
  if (arma === "polvora") onda(a, 0xffc070, 0.5, 220);
  const enP = (p, v) => v.copy(a).lerp(b, p).add(new THREE.Vector3(0, Math.sin(Math.PI * p) * alto, 0));
  return animar(160 + d * 38 / (arma === "polvora" ? 2.5 : 1), p => { enP(p, m.position); enP(Math.min(1, p + 0.05), sig); if (arma === "flecha") m.lookAt(sig); })
    .then(() => { mundo.remove(m); m.geometry.dispose(); m.material.dispose(); });
}
/* Polvo y cascotes: un golpe a la piedra, una pieza que cae */
function polvo(pos, escala = 1, ms = 900) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshLambertMaterial({ color: 0xb8ab94, transparent: true, opacity: 0.7, depthWrite: false }));
  m.position.copy(pos); m.renderOrder = 5; mundo.add(m);
  return animar(ms, p => { m.scale.setScalar(escala * (0.4 + 2.2 * Math.sqrt(p))); m.position.y = pos.y + p * 0.8 * escala; m.material.opacity = 0.7 * (1 - p); })
    .then(() => { mundo.remove(m); m.geometry.dispose(); m.material.dispose(); });
}
function cascotes(pos, n, fuerza = 1) {
  const mat = new THREE.MeshLambertMaterial({ color: 0x9c9280, flatShading: true }), trozos = [];
  for (let k = 0; k < n; k++) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.06 + Math.random() * 0.1, 0), mat); m.position.copy(pos); mundo.add(m);
    const a = Math.random() * 6.28, v = (1.2 + Math.random() * 2.2) * fuerza;
    trozos.push({ m, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: (2.5 + Math.random() * 3) * fuerza, suelo: Math.max(0, altura(pos.x, pos.z)) });
  }
  let prev = 0;
  return animar(1100, p => {
    const dt = (p - prev) * 1.1; prev = p;
    trozos.forEach(t => { t.vy -= 14 * dt; t.m.position.x += t.vx * dt; t.m.position.z += t.vz * dt; t.m.position.y = Math.max(t.suelo + 0.05, t.m.position.y + t.vy * dt); t.m.rotation.x += dt * 6; t.m.rotation.z += dt * 4; });
  }).then(() => { trozos.forEach(t => { mundo.remove(t.m); t.m.geometry.dispose(); }); mat.dispose(); });
}
function impacto(t, dmg, pos) {
  if (t) { t.destello = 1; if (dmg) vidaEscuadra(t, t.hp - dmg); }
  if (dmg) numero(pos, "−" + dmg, "#ff7a66");
}
async function morir(t) {
  if (!t || t.muerta) return; t.muerta = true; sonar("muerte");
  onda(t.malla.position.clone(), 0x9a8f80, 0.9, 420);
  await animar(480, p => { t.encoge = 1 - p; });
  FIG.quitar(t); if (t.uid) partida.vis.delete(t.uid);
}
/* Sale de la niebla o entra en ella: sin polvo ni luz, solo crece o mengua */
async function asomar(t) { await animar(260, p => { t.encoge = p; }); t.encoge = undefined; }
async function desvanecer(t) { if (!t || t.muerta) return; t.muerta = true; await animar(260, p => { t.encoge = 1 - p; }); FIG.quitar(t); if (t.uid) partida.vis.delete(t.uid); }
async function aparecer(t) {
  sonar("nuevo");
  const pos = t.malla.position.clone();
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 3, 12, 1, true), new THREE.MeshBasicMaterial({ color: colorDe(t.dueno), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  col.position.copy(pos).add(new THREE.Vector3(0, 1.5, 0)); mundo.add(col);
  await animar(520, p => { t.encoge = p; col.material.opacity = 0.5 * (1 - p); });
  t.encoge = undefined; mundo.remove(col); col.geometry.dispose(); col.material.dispose();
}
async function marchar(t, ruta, tok) {
  if (!ruta || ruta.length < 2) return;
  const off = t.tam === 2 ? 1 : 0.5, pts = ruta.map(p => [p.x + off, p.y + off]);
  await enfocar(mundoX(pts[0][0]), mundoZ(pts[0][1]));
  if (!t.barco) { t.anim = "marcha"; t.inicio = undefined; }
  for (let i = 1; i < pts.length && vale(tok); i++) {
    const [u0, v0] = pts[i - 1], [u1, v1] = pts[i], c = casilla(Math.floor(u1), Math.floor(v1)), mv = c && D.TERRENOS[c.t].mov ? D.TERRENOS[c.t].mov : 1.4;
    t.mira = new THREE.Vector3(mundoX(u1), t.malla.position.y, mundoZ(v1));
    if (i % 2) sonar("paso");
    await animar((200 + 130 * mv) * (t.grande > 1 ? 1.4 : 1), p => t_colocar(t, u0 + (u1 - u0) * p, v0 + (v1 - v0) * p));
    enfocar(t.malla.position.x, t.malla.position.z, false);
  }
  if (!t.barco) t.anim = t.vuela ? "vuelo" : "reposo";
}
async function golpe(e, tok) {
  const A = e.de ? partida.vis.get(e.de) : null, B = e.a ? partida.vis.get(e.a) : null;
  const contraPiedra = !!e.estructura && !B;
  const destino = B ? B.malla.position.clone() : sitioDe(e.x, e.y);
  if (contraPiedra) destino.y += (PIEDRA_ALTO.get(e.x + "," + e.y) || 1) * 0.55;
  await enfocar(destino.x, destino.z);
  // una torre que dispara (al empezar el turno de su dueño): la flecha sale de lo alto de la torre
  if (!A && e.desde) {
    const o = sitioDe(e.desde.x, e.desde.y); o.y += (PIEDRA_ALTO.get(e.desde.x + "," + e.desde.y) || 1.8) + 0.3;
    sonar("flecha"); await proyectil(o, destino.clone().add(new THREE.Vector3(0, 0.45, 0)), e.arma || "flecha", 0xe8dcc0);
    impacto(B, e.dmg, destino); await esperar(160); return;
  }
  const alPegar = () => { if (!contraPiedra) return; polvo(destino, 0.8, 700); cascotes(destino, 7, 0.7); temblor = Math.max(temblor, 0.25); sonar("golpe"); };
  if (e.arma === "salpica" || !A) { onda(destino, A ? colorDe(A.dueno) : 0xff9a3a, 1.8); sonar("salpica"); await esperar(140); impacto(B, e.dmg, destino); await esperar(160); return; }
  A.mira = destino.clone();
  if (!A.barco) { A.anim = "golpe"; A.inicio = tReloj; }
  const cuerpo = (e.dist || 1) <= 1.5, SA = !A.barco && A.info && A.info.sec;
  if (SA) {
    // su ataque largo: la preparación se encoge como mucho al 60 % y el tablero espera lo que sobra, para que pegue
    // cuando pega el tablero; la recuperación termina luego a su ritmo
    const s = (A.duelo && SA.ataque_duelo) || SA.ataque;
    if (s) { const obj = cuerpo ? (A.grande > 1 ? 380 : 240) : 160, imp = impactoDe(s), ant = Math.max(obj, imp * 0.6); unaVez(A, s, imp, ant); if (ant > obj) await esperar(ant - obj); }
  }
  if (cuerpo) {
    const u0 = A.u, v0 = A.v, du = casU(destino.x) - u0, dv = casV(destino.z) - v0;
    await animar(A.grande > 1 ? 380 : 240, p => t_colocar(A, u0 + du * 0.36 * p, v0 + dv * 0.36 * p));
    impacto(B, e.dmg, destino); sonar(e.dmg > 0 ? "golpe" : "parada"); alPegar();
    if (A.grande > 1) { onda(destino, 0xd8c8a8, 1.6 * A.grande, 520); onda(destino, 0xffffff, 0.8 * A.grande, 300); temblor = Math.max(temblor, 0.6 * A.grande); }
    await animar(280, p => t_colocar(A, u0 + du * 0.36 * (1 - p), v0 + dv * 0.36 * (1 - p)));
  } else {
    await esperar(160); sonar(e.arma);
    await proyectil(A.malla.position.clone().add(new THREE.Vector3(0, 0.55, 0)), destino.clone().add(new THREE.Vector3(0, contraPiedra ? 0 : 0.45, 0)), e.arma, colorDe(A.dueno));
    impacto(B, e.dmg, destino); alPegar(); await esperar(160);
  }
  if (!A.barco && vale(tok)) { A.anim = A.vuela ? "vuelo" : "reposo"; A.inicio = undefined; }
}
/* Con niebla, solo se reproduce lo que tu bando llega a ver (como en el tablero) */
function seVe(ac, e) {
  if (!ac.snap.vista) return true;
  const w = mapa.ancho, ve = (x, y) => x !== undefined && x >= 0 && y >= 0 && x < w && y < mapa.alto && ac.snap.vista[Math.round(y) * w + Math.round(x)] === 1;
  if (e.k === "mov") { const un = ac.snap.u[e.uid]; return !!un && un.ve !== false && (ve(e.de.x, e.de.y) || ve(e.a.x, e.a.y)); }
  if (e.k === "muerte") return partida.vis.has(e.uid);
  return ve(e.x, e.y);
}
/* Las habilidades de héroes y líderes: el motor manda "activa"; si no llega (partidas viejas), se sabe porque su recarga sube
   (cd la 1, cd2 la 2). Se reproducen justo antes del primer efecto que es suyo (un golpe que sale de él, un aura o una
   mejora a su lado); si no hay ninguno, al final */
function habilidadesUsadas(ac) {
  const r = [];
  partida.vis.forEach((t, uid) => {
    const w = ac.snap.u[uid]; if (!w || !t.info || !t.info.hab || w.ve === false) return;
    if (t.cdV === undefined) { t.cdV = w.cd; t.cd2V = w.cd2; return; }
    if (w.cd > t.cdV) r.push({ t, uid, n: 1 });
    if (w.cd2 > t.cd2V) r.push({ t, uid, n: 2 });
    t.cdV = w.cd; t.cd2V = w.cd2;
  });
  return r;
}
const EFECTO_HAB = new Set(["aura", "mejora", "cura", "muro", "fuego", "consagra", "explosion", "nuevo", "sacudida"]);
const esDeHab = (h, e) => e.de === h.uid || (e.uid === h.uid && e.k !== "mov" && e.k !== "muerte") ||
  (EFECTO_HAB.has(e.k) && e.x !== undefined && Math.hypot(e.x + 0.5 - h.t.u, e.y + 0.5 - h.t.v) <= 1.6);
async function habilidad(t, n, tok) {
  const nom = t.info.hab[n - 1], s = nom && t.info.sec[nom];
  if (!s || !vale(tok)) return;
  await enfocar(t.malla.position.x, t.malla.position.z);
  unaVez(t, s, 0, 0); sonar("captura"); sucio = true;
  if (nom === "duelo") t.duelo = true;
  onda(t.sombra.position.clone(), colorDe(t.dueno), 1.2 * (t.grande || 1), Math.min(900, durSec(s)));
  await esperar(Math.min(1500, durSec(s) * 0.8));
}
async function reproducir(ac, tok) {
  // el motor avisa con "activa" (desde el 31-dic): esas se ven donde llega el aviso; la recarga queda de respaldo
  const avisadas = new Set(ac.ev.filter(e => e.k === "activa").map(e => e.uid + "|" + (e.n || 1)));
  const habs = habilidadesUsadas(ac).filter(h => !avisadas.has(h.uid + "|" + h.n));
  for (const e of ac.ev) {
    for (let q = 0; q < habs.length; q++) if (esDeHab(habs[q], e)) { const h = habs.splice(q--, 1)[0]; await habilidad(h.t, h.n, tok); }
    if (!seVe(ac, e)) continue;
    while (vale(tok) && partida.pausa) await new Promise(r => setTimeout(r, 120));
    if (!vale(tok)) return;
    try {
      if (e.k === "mov") {
        let t = partida.vis.get(e.uid); const w = ac.snap.u[e.uid];
        if (!t && w) t = crearVisual(partida.est, w.ref, e.de.x, e.de.y);
        if (t) await marchar(t, e.ruta || [e.de, e.a], tok);
      } else if (e.k === "golpe") await golpe(e, tok);
      else if (e.k === "activa") { const t = partida.vis.get(e.uid); if (t && t.info && t.info.hab) await habilidad(t, e.n || 1, tok); }
      else if (e.k === "muerte") { const t = partida.vis.get(e.uid); if (t) { await enfocar(t.malla.position.x, t.malla.position.z); await morir(t); } }
      else if (e.k === "nuevo") { const w = ac.snap.u[e.uid]; if (w && !partida.vis.has(e.uid)) { const t = crearVisual(partida.est, w.ref, w.x, w.y); if (t) { await enfocar(t.malla.position.x, t.malla.position.z); await aparecer(t); } } }
      else if (e.k === "cura") { sonar("cura"); const t = partida.vis.get(e.uid), p = t ? t.malla.position.clone() : sitioDe(e.x, e.y); if (t && e.n) vidaEscuadra(t, t.hp + e.n); onda(p, 0x8af07a, 0.9); numero(p, "+" + (e.n || ""), "#9af28a"); await esperar(260); }
      else if (e.k === "explosion" && PIEDRA_ALTO.has(e.x + "," + e.y)) {
        // cae una pieza de piedra: se hunde entre polvo y cascotes (al terminar, queda la brecha con escombros)
        sonar("explosion"); const p = sitioDe(e.x, e.y), h = PIEDRA_ALTO.get(e.x + "," + e.y); await enfocar(p.x, p.z);
        temblor = Math.max(temblor, 0.9); onda(p, 0xd8c8a8, 2.6, 700);
        polvo(p.clone().add(new THREE.Vector3(0, h * 0.4, 0)), 1.8, 1300); cascotes(p.clone().add(new THREE.Vector3(0, h * 0.7, 0)), 22, 1.1);
        await esperar(260); polvo(p.clone().add(new THREE.Vector3(0.6, 0.2, -0.4)), 1.3, 1100); await esperar(500);
      }
      else if (e.k === "explosion") { sonar("explosion"); const p = sitioDe(e.x, e.y); await enfocar(p.x, p.z); onda(p, 0xff8a3a, 3.2, 600); onda(p, 0xffe0a0, 1.6, 380); await esperar(420); }
      else if (e.k === "catapulta") {
        // una piedra en arco desde el campamento
        const o = sitioDe(e.desde ? e.desde.x : 1, e.desde ? e.desde.y : mapa.alto / 2); o.y += 1.6;
        const p = sitioDe(e.x, e.y); p.y += (PIEDRA_ALTO.get(e.x + "," + e.y) || 1) * 0.6;
        await enfocar((o.x + p.x) / 2, (o.z + p.z) / 2); sonar("polvora");
        const bola = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), new THREE.MeshLambertMaterial({ color: 0x8a8274, flatShading: true })); mundo.add(bola);
        const alto = o.distanceTo(p) * 0.35;
        await animar(900, q => { bola.position.copy(o).lerp(p, q); bola.position.y += Math.sin(Math.PI * q) * alto; bola.rotation.x += 0.2; });
        mundo.remove(bola); bola.geometry.dispose(); bola.material.dispose();
        sonar("golpe"); temblor = Math.max(temblor, 0.7); polvo(p, 1.2, 900); cascotes(p, 14, 1); if (e.dmg) numero(p, "−" + e.dmg, "#ff7a66"); await esperar(300);
      }
      else if (e.k === "mina") {
        // la mina de los zapadores hunde un tramo: el suelo tiembla y la piedra se viene abajo desde abajo
        const p = sitioDe(e.x, e.y), h = PIEDRA_ALTO.get(e.x + "," + e.y) || 1; await enfocar(p.x, p.z);
        temblor = Math.max(temblor, 1.2); sonar("explosion"); onda(p, 0x6a5a48, 2.4, 800);
        polvo(p.clone().add(new THREE.Vector3(0, 0.1, 0)), 2, 1400); cascotes(p.clone().add(new THREE.Vector3(0, h * 0.3, 0)), 26, 1.2); await esperar(700);
      }
      else if (e.k === "aceite") {
        // el caldero de encima de la puerta vuelca aceite hirviendo
        const AP = partida.est.asalto && partida.est.asalto.puerta, src = e.desde || AP || e, t = e.a ? partida.vis.get(e.a) : null, o = sitioDe(src.x, src.y); o.y += 1.4;
        const p = t ? t.malla.position.clone() : sitioDe(e.x, e.y); await enfocar(p.x, p.z); sonar("salpica");
        const gotas = []; for (let q = 0; q < 10; q++) { const g = new THREE.Mesh(new THREE.SphereGeometry(0.08 + Math.random() * 0.06, 6, 4), new THREE.MeshBasicMaterial({ color: q % 3 ? 0x2a1a0a : 0xffa040 })); mundo.add(g); gotas.push({ g, dx: (Math.random() - 0.5) * 0.8, dz: (Math.random() - 0.5) * 0.8, d: Math.random() * 0.3 }); }
        await animar(520, q => gotas.forEach(o2 => { const k2 = Math.min(1, Math.max(0, (q - o2.d) / (1 - o2.d))); o2.g.position.copy(o).lerp(p, k2).add(new THREE.Vector3(o2.dx * k2, 0, o2.dz * k2)); }));
        gotas.forEach(o2 => { mundo.remove(o2.g); o2.g.geometry.dispose(); o2.g.material.dispose(); });
        onda(p, 0xff7a20, 1.2, 500); impacto(t, e.dmg, p); await esperar(220);
      }
      else if (e.k === "zona") {
        // un edificio del asalto cambia de manos: destello de su color y la bandera nueva
        const z = ((partida.est.asalto && partida.est.asalto.zonas) || []).find(q => q.id === e.id);
        const p = z && z.w ? new THREE.Vector3(mundoX(z.x + z.w / 2), 0, mundoZ(z.y + z.h / 2)) : sitioDe(e.x, e.y); p.y = Math.max(0, altura(p.x, p.z));
        await enfocar(p.x, p.z); sonar("captura"); onda(p, colorDe(e.dueno), 2.2, 650); onda(p, 0xffffff, 1.0, 380);
        FIRMAS.elementos = ""; capasDelJuego(); await esperar(300);
      }
      else if (e.k === "escala") {
        const t = e.uid ? partida.vis.get(e.uid) : null, de = t ? [Math.sign(Math.floor(t.u) - e.x), Math.sign(Math.floor(t.v) - e.y)] : [-1, 0];
        if (!(partida.est.asalto && partida.est.asalto.escalas)) ESCALAS.add(e.x + "," + e.y + "|" + (e.dx !== undefined ? e.dx : de[0] || 0) + "," + (e.dy !== undefined ? e.dy : de[1] || 0));
        FIRMAS.elementos = "";
        sonar("paso"); const p = sitioDe(e.x, e.y); await enfocar(p.x, p.z); onda(p, 0xd8c8a8, 1.0, 400); capasDelJuego(); await esperar(250);
      }
      else if (e.k === "puente") { sonar("golpe"); const p = sitioDe(e.x, e.y); await enfocar(p.x, p.z); onda(p, 0xd8c8a8, 1.6, 600); await esperar(400); }
      else if (e.k === "refuerzos") { sonar("captura"); const L2 = (partida.est.asalto && partida.est.asalto.llegada) || []; if (L2.length) { const p = sitioDe(L2[0].x, L2[0].y); onda(p, colorDe(partida.est.asalto.atacante), 2.4, 700); } await esperar(300); }
      else if (e.k === "captura") { sonar("captura"); const p = sitioDe(e.x, e.y); await enfocar(p.x, p.z); onda(p, colorDe(e.dueno === undefined ? -1 : e.dueno), 2.2, 650); await esperar(300); }
      else if (e.x !== undefined && e.y !== undefined) { onda(sitioDe(e.x, e.y), 0xfff0c0, 0.8, 360); }
    } catch (err) { console.warn("evento", e.k, err); }
  }
  for (const h of habs) await habilidad(h.t, h.n, tok);
  if (vale(tok)) await reconciliar(ac.snap);
}
/* Ajusta las figuras a cómo quedó el estado tras una acción: muertos, nuevos, sitios, dueños, banderas y el Núcleo */
async function reconciliar(snap) {
  const pend = [];
  [...partida.vis].forEach(([uid, t]) => { if (!snap.u[uid]) pend.push(morir(t)); else if (snap.u[uid].ve === false) pend.push(desvanecer(t)); });
  Object.keys(snap.u).forEach(uid => {
    const w = snap.u[uid];
    if (w.ve === false) return;
    let t = partida.vis.get(uid);
    if (!t) { t = crearVisual(partida.est, w.ref, w.x, w.y); if (t) pend.push(asomar(t)); return; }
    const [cu, cv] = centroDe(w.ref, w.x, w.y);
    const d = Math.hypot(t.u - cu, t.v - cv);
    if (d > 3) { t_colocar(t, cu, cv); onda(t.malla.position.clone(), 0xc69cff, 1, 400); }
    else if (d > 0.05) { const u0 = t.u, v0 = t.v; pend.push(animar(220, p => t_colocar(t, u0 + (cu - u0) * p, v0 + (cv - v0) * p))); }
    if (!t.barco && t.extra) { const hm = Math.max(1, FMo.ef(partida.est, w.ref).hpMax); if (hm !== t.hpMax) t.hpMax = hm; if (t.hp !== w.hp) vidaEscuadra(t, w.hp); }
    adornar(t, partida.est, w.ref);
    if (t.dueno !== w.dueno) { t.dueno = w.dueno; t.bando = w.dueno; t.aro.material.color.set(colorDe(w.dueno)); if (t.vela) t.vela.material.color.set(colorDe(w.dueno)); }
  });
  Object.keys(snap.c).forEach(k => { const b = banderas.get(k); if (b) b.mat.color.set(snap.c[k] === null || snap.c[k] === undefined ? b.neutro : colorDe(snap.c[k])); });
  nucleoDe = snap.nucleo; nucleoNivel = snap.hold;
  if (snap.niebla && pintarNiebla) pintarNiebla(snap.niebla);
  if (partida.tablero) capasDelJuego();
  await Promise.all(pend);
  despejarTropas();
  pintarPartida();
}
async function bucleCampana(tok) {
  const est = partida.est;
  pintarPartida();
  await esperar(700);
  while (vale(tok) && est.ganador === null) {
    while (vale(tok) && partida.pausa) await new Promise(r => setTimeout(r, 150));
    if (!vale(tok)) return;
    const j = est.activo; partida.juega = j; pintarPartida();
    const acciones = [], original = FMo.aplicar;
    FMo.aplicar = (e, a) => { const r = original(e, a); if (r && r.ok) acciones.push({ ev: (r.ev || []).slice(), snap: instantanea(e) }); return r; };
    try { IAo.turnoCompleto(est, j); } catch (err) { console.error(err); partida.pausa = true; } finally { FMo.aplicar = original; }
    for (const ac of acciones) { if (!vale(tok)) return; await reproducir(ac, tok); }
    await esperar(350);
  }
  if (vale(tok)) pintarPartida();
}
const panelPartida = document.getElementById("partida");
function pintarPartida() {
  if (!partida) { panelPartida.style.display = "none"; return; }
  const est = partida.est; panelPartida.style.display = "block";
  const nom = j => est.jugadores[j] ? `<i style="background:${colorDe(j)}"></i>${est.jugadores[j].nombre}` : "";
  const cab = est.ganador !== null ? `<b>Fin de la guerra</b> · ${est.razon || ""}` : `<b>Turno ${est.turno}</b> de ${est.maxTurnos} · juega ${nom(est.activo)}`;
  const bandos = est.jugadores.map((jg, j) => `<span class="${jg.eliminado ? "fuera" : ""}">${nom(j)} ${est.nucleoHold[j] ? `· Núcleo ${est.nucleoHold[j]}/${est.hold}` : ""}</span>`).join("");
  const log = est.log.slice(-5).map(l => `<li>${l.texto}</li>`).join("");
  document.getElementById("estadoPartida").innerHTML = `${cab}<div class="bandos">${bandos}</div><ol>${log}</ol>`;
}
/* Dentro del juego: la partida es la de la página de la guerra. Cada acción que aplica el motor llega aquí (la engancha
   js/fractura-vista3d.js) y se reproduce en orden; si se juntan muchas (vista tapada un rato), se salta al final */
function montarVista(est) {
  const H = PADRE.__fracturaHumano ? PADRE.__fracturaHumano() : 0;
  if (PADRE.FracturaFiguras && PADRE.FracturaFiguras.coloresBando) PADRE.FracturaFiguras.coloresBando(est).forEach((b, i) => { if (i < COLORES_BANDO.length) COLORES_BANDO[i] = "#" + new THREE.Color(b.col).getHexString(); });
  partida = { est, vis: new Map(), token: (partida ? partida.token : 0) + 1, pausa: false, velocidad: velocidadElegida, seguir: partida ? partida.seguir : true, juego: true, H, cola: [] };
  construir({ tipo: est.tipo || "reinos", forma: est.forma, semilla: est.semilla || 7 }, est);
  reconciliar(instantanea(est));
  bucleVista(partida.token);
}
async function bucleVista(tok) {
  pintarPartida();
  while (vale(tok)) {
    if (partida.otraPartida) { const e = partida.otraPartida; partida.otraPartida = null; montarVista(e); return; }
    while (vale(tok) && partida.pausa) await new Promise(r => setTimeout(r, 150));
    if (partida.cola.length > 40) { const ult = partida.cola[partida.cola.length - 1]; partida.cola.length = 0; await reconciliar(ult.snap); continue; }
    const ac = partida.cola.shift();
    if (!ac) { await new Promise(r => setTimeout(r, 120)); continue; }
    await reproducir(ac, tok);
  }
}
function escuchar(e, a, r) {
  if (!partida || !partida.juego) return;
  if (e !== partida.est) { partida.otraPartida = e; return; }
  partida.cola.push({ ev: (r.ev || []).slice(), snap: instantanea(e) });
}
/* ================================================================ LO QUE EL JUEGO PINTA ENCIMA DEL MAPA
   Placas de las ciudades (se tocan para elegirlas), insignias de cada tropa (vida, rango, líder o héroe, orden, si
   aún puede actuar), elementos (consagrado, túneles, trampas, campamentos, muros, fuego, sellos, reliquias, ruinas por
   saquear) y el territorio de cada bando. Se rehacen cuando cambia su firma, no en cada fotograma. */
const modelosCiudad = new Map();     // casilla -> { g, firma }: el modelo de cada ciudad, según su dueño, estilo y nivel
const placas = new Map(), insignias = new Map(), FIRMAS = { duenos: "", elementos: "", terreno: "" };
let elementos = null;
const ICONO_ORDEN = { explorar: ["◎", "#8fd8ff"], defender: ["■", "#e9e2cf"], conquistar: ["⚑", "#f0cf6a"], matanza: ["✕", "#ff7a6a"], reforzar: ["➜", "#9af27a"], curarse: ["✚", "#9af27a"] };
const escHTML = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function capasDelJuego() {
  if (!partida || !partida.est || !mundo) return;
  const est = partida.est, H = partida.H, vis = est.vision && H !== null && H !== undefined ? est.vision[H] : null;
  const visto = (x, y) => !vis || vis[y * est.ancho + x] > 0, ahora = (x, y) => !vis || vis[y * est.ancho + x] === 2;
  // el terreno cambió (magia, sucesos): se vuelve a levantar el mapa sin mover la cámara
  const ft = est.casillas.map(f => f.map(c => c.t[0]).join("")).join("");
  if (FIRMAS.terreno && ft !== FIRMAS.terreno && EN_TABLERO) {
    FIRMAS.terreno = ft;
    const c0 = Object.assign({}, cam), m0 = Object.assign({}, meta);
    construir({ tipo: est.tipo || "reinos", forma: est.forma, semilla: est.semilla || 7 }, est);
    FIRMAS.terreno = ft; Object.assign(cam, c0); Object.assign(meta, m0); colocarCamara(); sincronizarYa(); pintarResaltes(); return;
  }
  FIRMAS.terreno = ft;
  // territorio y fronteras
  const dueno = r => (est.regiones[r] ? est.regiones[r].dueno : null);
  const fd = est.regiones.map(r => r.dueno).join(",");
  if (fd !== FIRMAS.duenos) { FIRMAS.duenos = fd; if (pintarTerritorio) pintarTerritorio(dueno); if (recolorFronteras) recolorFronteras(dueno); }
  // placas de las ciudades
  const usadas = new Set();
  Object.values(est.ciudades).forEach(ci => {
    const k = ci.x + "," + ci.y; if (!visto(ci.x, ci.y)) return; usadas.add(k);
    let p = placas.get(k);
    if (!p) {
      const el = document.createElement("div"); el.className = "placa"; capaNombres.appendChild(el);
      el.addEventListener("pointerdown", e => e.stopPropagation());
      el.addEventListener("click", () => { if (TAB.ganchos.alTocarCiudad) TAB.ganchos.alTocarCiudad(ci.x, ci.y); });
      p = { el, pos: sitioDe(ci.x, ci.y).add(new THREE.Vector3(0, 0.15, T * 0.5)), firma: "" }; placas.set(k, p);
    }
    const col = ci.dueno === null || ci.dueno === undefined ? "#8a8a8a" : colorDe(ci.dueno), vivo = ahora(ci.x, ci.y);
    const f = [ci.nombre, ci.nivel, ci.capital, ci.asedio, col, vivo].join("|");
    if (f !== p.firma) {
      p.firma = f;
      p.el.style.setProperty("--dueno", col); p.el.classList.toggle("vieja", !vivo);
      p.el.innerHTML = `<b>${ci.asedio ? "⚔ " : ""}${ci.capital ? "★ " : ""}${escHTML(ci.nombre)}</b><i>${"<s></s>".repeat(Math.min(5, ci.nivel || 0))}</i>`;
    }
  });
  // los modelos de las ciudades: se levantan de nuevo si cambian de dueño, de nivel o de capitalidad
  if (FAB) Object.values(est.ciudades).forEach(ci => {
    const k = ci.x + "," + ci.y; if (!visto(ci.x, ci.y)) return;
    const fac = ci.dueno === null || ci.dueno === undefined ? "" : est.jugadores[ci.dueno].faccion;
    const recinto = FMo.recintoDe ? FMo.recintoDe(est, ci) : [{ x: ci.x, y: ci.y }];
    const col = ci.dueno === null || ci.dueno === undefined ? "#d8d0bc" : colorDe(ci.dueno), firma = [fac, ci.nivel, !!ci.capital, col, recinto.length].join("|");
    const m = modelosCiudad.get(k);
    if (m && m.firma === firma) return;
    if (m) { mundo.remove(m.g); m.g.traverse(n => { if (n.geometry) n.geometry.dispose(); }); }
    const g = est.modo === "asalto" && FAB.torreon ? FAB.torreon(ci, fac, col) : FAB.ciudad(ci, fac, col, recinto); g.position.copy(sitioDe(ci.x, ci.y)); g.rotation.y = recinto.length > 1 ? 0 : PUERTAS.get(k) || 0; mundo.add(g);
    modelosCiudad.set(k, { g, firma, recinto: recinto.length > 1 ? recinto : null }); renderer.shadowMap.needsUpdate = true; despejarTropas();
  });
  // la cuenta del Núcleo
  const lleva = (est.nucleoHold || []).map((n, k) => ({ n, k })).filter(o => o.n > 0)[0];
  if (lleva) {
    usadas.add("nucleo");
    let p = placas.get("nucleo");
    if (!p) { const el = document.createElement("div"); el.className = "placa cuenta"; capaNombres.appendChild(el); p = { el, pos: sitioDe(est.nucleo.x, est.nucleo.y).add(new THREE.Vector3(0, 2.4, 0)), firma: "" }; placas.set("nucleo", p); }
    const f = lleva.n + "/" + lleva.k;
    if (p.firma !== f) { p.firma = f; p.el.style.setProperty("--dueno", colorDe(lleva.k)); p.el.innerHTML = `<b>${lleva.n} / ${est.hold}</b>`; }
  }
  placas.forEach((p, k) => { if (!usadas.has(k)) { p.el.remove(); placas.delete(k); } });
  // elementos del mapa
  const consag = Object.keys(est.consagradas || {}), tun = (est.tuneles || []).map(t => [t.a.x, t.a.y, t.b.x, t.b.y, t.dueno]);
  const tram = (est.trampas || []).filter(q => FMo.mismoEquipo(est, q.dueno, H)).map(q => [q.x, q.y]), camp = (est.campamentos || []).map(q => [q.x, q.y, q.dueno]);
  const muros = (est.muros || []).filter(q => !q.est).map(q => [q.x, q.y]), fuego = (est.fuego || []).filter(f => f.hasta >= est.turno).map(f => [f.x, f.y]);
  const sellos = Object.values(est.ciudades).filter(ci => ci.sello >= est.turno).map(ci => [ci.x, ci.y]);
  const objetos = [], ruinas = [];
  est.casillas.forEach((fl, y) => fl.forEach((c, x) => { if (c.objetos && c.objetos.length && visto(x, y)) objetos.push([x, y]); if (c.est === "ruinas" && !c.saqueada && visto(x, y)) ruinas.push([x, y]); }));
  const estadoPiedra = q => !q.hpMax || q.hp / q.hpMax >= 0.67 ? 0 : q.hp / q.hpMax >= 0.34 ? 1 : 2;
  const piedras = (est.muros || []).filter(q => q.est).map(q => [q.x, q.y, q.est, estadoPiedra(q), q.dueno, q.nivel || 1]);
  const rotas = ((est.asalto && est.asalto.rotas) || []).filter(r => !piedras.some(q => q[0] === r.x && q[1] === r.y)).map(r => [r.x, r.y, r.est || "muralla", r.abierta ? 1 : 0]);
  const AS = est.modo === "asalto" && est.asalto ? [!!est.asalto.puenteBajado, !!est.asalto.poternaVista, est.asalto.asedio || {}, est.asalto.defensas || {}, (est.asalto.zonas || []).length, est.asalto.escalas || [...ESCALAS], est.asalto.zonaDe || (est.asalto.zonas || []).map(z => z.dueno)] : null;
  const fe = JSON.stringify([consag, tun, tram, camp, muros, fuego, sellos, objetos, ruinas, piedras, rotas, AS]);
  if (fe === FIRMAS.elementos) return;
  FIRMAS.elementos = fe;
  if (elementos) { mundo.remove(elementos); elementos.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); }); }
  elementos = new THREE.Group(); mundo.add(elementos);
  const aditivo = (color, op) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const plano = (geo, mat, x, y, alto, o = {}) => { const m = new THREE.Mesh(geo, mat); m.position.copy(sitioDe(x, y)).add(new THREE.Vector3(o.dx || 0, alto, o.dz || 0)); Object.assign(m.userData, o.ud || {}); elementos.add(m); return m; };
  consag.forEach(k => { const [x, y] = k.split(",").map(Number); if (!visto(x, y)) return; plano(new THREE.RingGeometry(T * 0.32, T * 0.42, 6).rotateX(-Math.PI / 2), aditivo(0xffe9a6, 0.8), x, y, 0.1, { ud: { gira: 0.4 } }); plano(new THREE.CircleGeometry(T * 0.3, 24).rotateX(-Math.PI / 2), aditivo(0xffe9a6, 0.25), x, y, 0.09); });
  tun.forEach(([ax, ay, bx, by, d]) => [[ax, ay], [bx, by]].forEach(([x, y]) => { if (!visto(x, y)) return; plano(new THREE.CircleGeometry(T * 0.22, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x080608 }), x, y, 0.09, { dx: T * 0.2 }); plano(new THREE.RingGeometry(T * 0.22, T * 0.27, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: colorDe(d) }), x, y, 0.1, { dx: T * 0.2 }); }));
  tram.forEach(([x, y]) => { for (let q = 0; q < 6; q++) { const a = q / 6 * Math.PI * 2; const m = plano(new THREE.ConeGeometry(0.06, 0.24, 4), new THREE.MeshLambertMaterial({ color: 0x8a8478 }), x, y, 0.12, { dx: Math.cos(a) * 0.28, dz: Math.sin(a) * 0.28 + T * 0.15 }); m.rotation.z = Math.cos(a) * 0.4; } });
  camp.forEach(([x, y, d]) => { if (!visto(x, y)) return; [[-0.35, 0], [0.32, -0.12], [0, 0.32]].forEach(([dx, dz]) => { const m = plano(new THREE.ConeGeometry(0.32, 0.5, 4), new THREE.MeshLambertMaterial({ color: new THREE.Color(colorDe(d)).lerp(new THREE.Color(0xd8c8a0), 0.45), flatShading: true }), x, y, 0.25, { dx: dx * T * 0.6, dz: dz * T * 0.6 }); m.rotation.y = 0.7; m.castShadow = true; }); });
  // el muro: un murete de piedra por los cuatro lados, con un velo violeta que late encima
  const piedraMuro = new THREE.MeshLambertMaterial({ color: 0x8a8174, flatShading: true });
  muros.forEach(([x, y]) => {
    if (!visto(x, y)) return;
    [[0, -0.42, 0.9, 0.14], [0, 0.42, 0.9, 0.14], [-0.42, 0, 0.14, 0.9], [0.42, 0, 0.14, 0.9]].forEach(([dx, dz, w, l]) => { const m = plano(new THREE.BoxGeometry(T * w, 0.5, T * l), piedraMuro, x, y, 0.25, { dx: dx * T, dz: dz * T }); m.castShadow = true; });
    for (let q = 0; q < 8; q++) { const a = q / 8 * Math.PI * 2, r = 0.42 * T / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); plano(new THREE.BoxGeometry(0.22, 0.18, 0.22), piedraMuro, x, y, 0.58, { dx: Math.cos(a) * r, dz: Math.sin(a) * r }); }
    plano(new THREE.BoxGeometry(T * 0.92, 1.1, T * 0.92), aditivo(0xb98cff, 0.16), x, y, 0.55, { ud: { late: 0.16 } });
  });
  // el fuego: llamas rojas por fuera y naranjas y amarillas por dentro, y el suelo encendido
  fuego.forEach(([x, y]) => {
    if (!visto(x, y)) return;
    [[0, 0, 1], [0.45, 0.25, 0.7], [-0.4, 0.3, 0.75], [0.1, -0.45, 0.6]].forEach(([dx, dz, s]) => {
      plano(new THREE.ConeGeometry(0.32 * s, 1.0 * s, 7), new THREE.MeshBasicMaterial({ color: 0xd8401a, transparent: true, opacity: 0.85, depthWrite: false }), x, y, 0.5 * s, { dx, dz, ud: { llama: s } });
      plano(new THREE.ConeGeometry(0.18 * s, 0.65 * s, 7), new THREE.MeshBasicMaterial({ color: 0xffb03a, transparent: true, opacity: 0.95, depthWrite: false }), x, y, 0.34 * s, { dx, dz, ud: { llama: s * 1.3 } });
    });
    plano(new THREE.CircleGeometry(T * 0.46, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2a0c04, transparent: true, opacity: 0.55, depthWrite: false }), x, y, 0.07);
    plano(new THREE.CircleGeometry(T * 0.4, 24).rotateX(-Math.PI / 2), aditivo(0xff5a1a, 0.3), x, y, 0.08, { ud: { late: 0.3 } });
  });
  sellos.forEach(([x, y]) => { if (!visto(x, y)) return; plano(new THREE.SphereGeometry(T * 0.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), aditivo(0xb98cff, 0.18), x, y, 0, { ud: { late: 0.18 } }); });
  objetos.forEach(([x, y]) => { plano(new THREE.OctahedronGeometry(0.16, 0), new THREE.MeshStandardMaterial({ color: 0xf6d46c, emissive: 0xc89a30, emissiveIntensity: 1.2, flatShading: true }), x, y, 0.9, { dx: T * 0.28, dz: -T * 0.2, ud: { flota: 0.9, gira: 1.5 } }); });
  ruinas.forEach(([x, y]) => plano(new THREE.CircleGeometry(T * 0.42, 24).rotateX(-Math.PI / 2), aditivo(0xf0d278, 0.3), x, y, 0.08, { ud: { late: 0.3 } }));
  const antes = JSON.stringify([...PIEDRA_ALTO]);
  piedrasDelAsalto(piedras, rotas, est.modo === "asalto" ? est : null);
  // si cambió a qué altura se sube cada casilla, las tropas que estén encima se recolocan
  if (t_colocar && JSON.stringify([...PIEDRA_ALTO]) !== antes) partida.vis.forEach(t => { if (t.u !== undefined && !t.muerta) t_colocar(t, t.u, t.v); });
  renderer.shadowMap.needsUpdate = true;
  sucio = true;
}
/* Las piezas de piedra de un asalto (est.muros con est: muralla, puerta, torre). Cada tramo se une a sus vecinos; tres
   estados de daño según hp/hpMax (entera, con grietas, a punto de caer) y escombros donde cayó una. Todo se funde en
   pocas mallas; las banderas de las torres van aparte. PIEDRA_ALTO guarda a qué altura se sube una tropa en cada casilla. */
const ALTO_PIEDRA = { muralla: 1.05, puerta: 1.05, torre: 1.8 };
function piedrasDelAsalto(piedras, rotas, estA) {
  PIEDRA_ALTO.clear(); PUENTE_ALTO.clear();
  if (!piedras.length && !rotas.length && !estA) return;
  const ASA = estA ? estA.asalto : null, recK = (ASA && ASA.recintoK) || {};
  const crudo = new THREE.Group(), hay = new Map(piedras.map(q => [q[0] + "," + q[1], q]));
  const mats = [new THREE.MeshLambertMaterial({ color: 0xb9ae98, flatShading: true }), new THREE.MeshLambertMaterial({ color: 0x9c9280, flatShading: true }), new THREE.MeshLambertMaterial({ color: 0x8e8574, flatShading: true })];
  const OSC = new THREE.MeshLambertMaterial({ color: 0x2c2824, flatShading: true }), MAD = new THREE.MeshLambertMaterial({ color: 0x6b4a30, flatShading: true }), HIE = new THREE.MeshLambertMaterial({ color: 0x3a3a40, flatShading: true });
  const add = (g, geo, m, x, y, z, o = {}) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); if (o.ry) me.rotation.y = o.ry; if (o.rx) me.rotation.x = o.rx; if (o.rz) me.rotation.z = o.rz; g.add(me); return me; };
  const W = T * 0.5, BAJO = 0.6;                     // grosor del adarve y cuánto se hunde la base en el suelo
  const cascotes = (g, rn, n, r) => { for (let k = 0; k < n; k++) { const a = rn() * 6.28, d = r * (0.3 + rn() * 0.7), s = 0.1 + rn() * 0.18; add(g, new THREE.DodecahedronGeometry(s, 0), mats[1 + (k & 1)], Math.cos(a) * d, s * 0.4, Math.sin(a) * d, { ry: rn() * 3, rx: rn() }); } };
  const banderas = [];
  piedras.forEach(([x, y, tipo, dano, dueno, nivel]) => {
    const g = new THREE.Group(); g.position.copy(sitioDe(x, y)); crudo.add(g);
    const rn = azar(x * 97 + y * 13 + dano * 5), M = mats[dano], f = dano === 0 ? 1 : dano === 1 ? 0.93 : 0.72;
    const h = ALTO_PIEDRA.muralla * f * (0.92 + 0.06 * nivel), vec = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => hay.has((x + dx) + "," + (y + dy)));
    const almena = (ax, az, hh) => { if (dano && rn() < (dano === 1 ? 0.3 : 0.65)) return; add(g, new THREE.BoxGeometry(0.2, 0.24, 0.2), M, ax, hh + 0.12, az); };
    // el adarve: un bloque en el centro y un brazo hacia cada vecino
    const tramo = hh => {
      add(g, new THREE.BoxGeometry(W, hh + BAJO, W), M, 0, (hh - BAJO) / 2, 0);
      vec.forEach(([dx, dy]) => {
        const L = T / 2 - W / 2 + 0.02, cx = dx * (W / 2 + L / 2), cz = dy * (W / 2 + L / 2);
        add(g, new THREE.BoxGeometry(dx ? L : W, hh + BAJO, dx ? W : L), M, cx, (hh - BAJO) / 2, cz);
        for (let q = 0; q < 2; q++) { const t = (q + 0.5) / 2, ax = dx * (W / 2 + L * t), az = dy * (W / 2 + L * t); [-1, 1].forEach(sg => almena(ax + (dy ? sg * (W / 2 - 0.1) : 0), az + (dx ? sg * (W / 2 - 0.1) : 0), hh)); }
      });
      // almenas en los lados del bloque central que no siguen a ningún vecino
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { if (vec.some(v => v[0] === dx && v[1] === dy)) return; [-1, 1].forEach(sg => almena(dx * (W / 2 - 0.1) + (dy ? sg * 0.35 : 0), dy * (W / 2 - 0.1) + (dx ? sg * 0.35 : 0), hh)); });
      // grietas: rayas oscuras en las caras
      if (dano) for (let q = 0; q < (dano === 1 ? 3 : 6); q++) { const lado = rn() < 0.5 ? 1 : -1, ex = rn() < 0.5, px = ex ? lado * (W / 2 + 0.005) : (rn() - 0.5) * W, pz = ex ? (rn() - 0.5) * W : lado * (W / 2 + 0.005); add(g, new THREE.BoxGeometry(ex ? 0.02 : 0.05, 0.38, ex ? 0.05 : 0.02), OSC, px, hh * (0.3 + rn() * 0.5), pz, ex ? { rx: (rn() - 0.5) * 1.2 } : { rz: (rn() - 0.5) * 1.2 }); }
      if (dano) cascotes(g, rn, dano === 1 ? 4 : 10, T * 0.45);
      if (dano === 2) for (let q = 0; q < 3; q++) add(g, new THREE.BoxGeometry(0.3 + rn() * 0.3, 0.3, 0.3 + rn() * 0.2), mats[2], (rn() - 0.5) * W, hh + 0.05 - rn() * 0.25, (rn() - 0.5) * W, { ry: rn(), rz: (rn() - 0.5) * 0.5 });
    };
    if (tipo === "torre") {
      tramo(h);
      const ht = ALTO_PIEDRA.torre * f * (0.9 + 0.05 * nivel), r = T * 0.34;
      add(g, new THREE.CylinderGeometry(r, r * 1.12, ht + BAJO, 12), M, 0, (ht - BAJO) / 2, 0);
      add(g, new THREE.CylinderGeometry(r * 1.1, r, 0.14, 12), M, 0, ht + 0.02, 0);
      for (let q = 0; q < 10; q++) { if (dano && rn() < (dano === 1 ? 0.3 : 0.6)) continue; const a = q / 10 * Math.PI * 2; add(g, new THREE.BoxGeometry(0.2, 0.26, 0.2), M, Math.cos(a) * r * 0.98, ht + 0.22, Math.sin(a) * r * 0.98, { ry: -a }); }
      for (let q = 0; q < 3; q++) { const a = q * 2.1 + 0.4; add(g, new THREE.BoxGeometry(0.06, 0.24, 0.03), OSC, Math.cos(a) * (r * 1.02), ht * 0.6, Math.sin(a) * (r * 1.02), { ry: -a + Math.PI / 2 }); }
      if (dano) for (let q = 0; q < (dano === 1 ? 3 : 6); q++) { const a = rn() * 6.28; add(g, new THREE.BoxGeometry(0.03, 0.45, 0.05), OSC, Math.cos(a) * r * 1.06, ht * (0.25 + rn() * 0.5), Math.sin(a) * r * 1.06, { ry: -a, rz: (rn() - 0.5) * 1 }); }
      banderas.push({ x, y, alto: ht, dueno });
      PIEDRA_ALTO.set(x + "," + y, ht + 0.1);
    } else if (tipo === "puerta") {
      // la puerta mira hacia donde no sigue la muralla
      const largoZ = vec.some(v => v[1]) || !vec.some(v => v[0]), ang = largoZ ? 0 : Math.PI / 2, P = new THREE.Group(); P.rotation.y = ang; g.add(P);
      const hp = h * 1.12, L2 = T / 2;
      [-1, 1].forEach(sg => { add(P, new THREE.BoxGeometry(W * 1.15, hp + BAJO, 0.75), M, 0, (hp - BAJO) / 2, sg * (L2 - 0.37)); [-1, 1].forEach(s2 => almena(s2 * (W * 0.45), sg * (L2 - 0.37), hp)); });
      add(P, new THREE.BoxGeometry(W * 1.15, 0.3, T - 1.4), M, 0, hp - 0.15, 0);
      const caida = dano === 0 ? 0 : dano === 1 ? 0.12 : 0.5, hoja = (sg, inc) => { const hj = new THREE.Group(); hj.position.set(0, 0, sg * (T / 2 - 0.75)); hj.rotation.y = inc; P.add(hj); const ancho = (T - 1.5) / 2; add(hj, new THREE.BoxGeometry(0.12, hp - 0.3, ancho), dano === 2 ? OSC : MAD, 0, (hp - 0.3) / 2, -sg * ancho / 2); for (let q = 0; q < 2; q++) add(hj, new THREE.BoxGeometry(0.14, 0.05, ancho), HIE, 0.0, 0.2 + q * (hp - 0.6), -sg * ancho / 2); };
      hoja(1, caida * 0.7); if (dano < 2 || rn() < 0.5) hoja(-1, -caida);
      if (dano) cascotes(P, rn, dano === 1 ? 3 : 8, T * 0.4);
      PIEDRA_ALTO.set(x + "," + y, hp);
    } else if (tipo === "poterna" && ASA && !ASA.poternaVista && partida && partida.H !== ASA.defensor) { tramo(h); PIEDRA_ALTO.set(x + "," + y, h);
    } else if (tipo === "poterna") {
      // la poterna: un tramo de muralla con una puerta pequeña hacia fuera
      tramo(h);
      const fuera = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([dx, dy]) => !recK[(x + dx) + "," + (y + dy)] && !hay.has((x + dx) + "," + (y + dy))) || [0, 1];
      const P = new THREE.Group(); P.rotation.y = Math.atan2(fuera[0], fuera[1]); g.add(P);
      add(P, new THREE.BoxGeometry(0.62, 0.66, 0.06), MAD, 0, 0.33, W / 2 + 0.02);
      add(P, new THREE.BoxGeometry(0.8, 0.1, 0.12), M, 0, 0.72, W / 2 + 0.03);
      for (let q = 0; q < 2; q++) add(P, new THREE.BoxGeometry(0.64, 0.04, 0.08), HIE, 0, 0.16 + q * 0.34, W / 2 + 0.05);
      PIEDRA_ALTO.set(x + "," + y, h);
    } else { tramo(h); PIEDRA_ALTO.set(x + "," + y, h); }
    // la puerta principal con sus mejoras: rastrillo de hierro y caldero de aceite encima
    if (ASA && tipo === "puerta" && ASA.puerta && ASA.puerta.x === x && ASA.puerta.y === y) {
      const largoZ = vec.some(v => v[1]) || !vec.some(v => v[0]), P = new THREE.Group(); P.rotation.y = largoZ ? 0 : Math.PI / 2; g.add(P);
      const D2 = ASA.defensas || {};
      if (D2.rastrillo) { for (let q = 0; q < 6; q++) add(P, new THREE.BoxGeometry(0.06, h * 0.95, 0.06), HIE, -W * 0.62, h * 0.48, -T / 2 + 0.8 + q * (T - 1.6) / 5); for (let q = 0; q < 4; q++) add(P, new THREE.BoxGeometry(0.06, 0.06, T - 1.5), HIE, -W * 0.62, 0.2 + q * h * 0.27, 0); }
      if (D2.aceite) { add(P, new THREE.CylinderGeometry(0.28, 0.2, 0.32, 10), HIE, -W * 0.35, h * 1.12 + 0.16, 0); add(P, new THREE.CylinderGeometry(0.24, 0.24, 0.03, 10), new THREE.MeshStandardMaterial({ color: 0x2a1a08, emissive: 0xc8601a, emissiveIntensity: 0.8 }), -W * 0.35, h * 1.12 + 0.31, 0); add(P, new THREE.BoxGeometry(0.4, 0.22, T - 1.6), M, -W * 0.62, h * 1.12 - 0.05, 0); }
    }
  });
  if (ASA) decorDelAsalto(estA, crudo, banderas, add, mats, MAD, OSC);
  // escombros: lo que queda de una pieza que cayó (se puede pasar por encima)
  rotas.forEach(([x, y, tipoR, abierta]) => {
    const g = new THREE.Group(); g.position.copy(sitioDe(x, y)); crudo.add(g);
    const rn = azar(x * 31 + y * 7 + 1);
    if (abierta) {
      // la puerta que abrieron desde dentro: los pilares siguen en pie y las hojas, de par en par
      const vec = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => hay.has((x + dx) + "," + (y + dy)));
      const largoZ = vec.some(v => v[1]) || !vec.some(v => v[0]), P = new THREE.Group(); P.rotation.y = largoZ ? 0 : Math.PI / 2; g.add(P);
      const hp = ALTO_PIEDRA.puerta * 1.12, M = mats[0];
      [-1, 1].forEach(sg => {
        add(P, new THREE.BoxGeometry(W * 1.15, hp + BAJO, 0.75), M, 0, (hp - BAJO) / 2, sg * (T / 2 - 0.37));
        const hj = new THREE.Group(); hj.position.set(-W * 0.3, 0, sg * (T / 2 - 0.75)); hj.rotation.y = sg * 1.25; P.add(hj);
        add(hj, new THREE.BoxGeometry(0.12, hp - 0.3, (T - 1.5) / 2), MAD, 0, (hp - 0.3) / 2, -sg * (T - 1.5) / 4);
      });
      add(P, new THREE.BoxGeometry(W * 1.15, 0.3, T - 1.4), M, 0, hp - 0.15, 0);
      return;
    }
    cascotes(g, rn, 16, T * 0.42);
    for (let q = 0; q < 3; q++) add(g, new THREE.BoxGeometry(0.4 + rn() * 0.4, 0.22 + rn() * 0.2, 0.3 + rn() * 0.3), mats[2], (rn() - 0.5) * T * 0.5, 0.08, (rn() - 0.5) * T * 0.5, { ry: rn() * 3, rz: (rn() - 0.5) * 0.4 });
  });
  const fundido = fundir(crudo); fundido.traverse(n => { if (n.isMesh) { n.castShadow = n.receiveShadow = true; } });
  elementos.add(fundido);
  banderas.forEach(b => {
    const p = b.pos || sitioDe(b.x, b.y), mastil = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, b.mastil || 1.1, 5), MAD);
    const ox = b.pos ? 0 : T * 0.22, oz = b.pos ? 0 : -T * 0.22, ml = b.mastil || 1.1;
    mastil.position.set(p.x + ox, p.y + b.alto + ml / 2, p.z + oz); elementos.add(mastil);
    const tela = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.36, 6, 1), new THREE.MeshLambertMaterial({ color: b.color || (b.dueno >= 0 ? colorDe(b.dueno) : "#d8d0bc"), side: THREE.DoubleSide }));
    tela.geometry.translate(0.3, 0, 0); tela.position.set(mastil.position.x, p.y + b.alto + ml - 0.18, mastil.position.z); tela.userData.ondea = true; elementos.add(tela);
  });
}
/* Lo que rodea la piedra en un asalto: el campamento de los sitiadores (tiendas, hoguera, estandartes, carros y, si los
   tienen, la catapulta y la boca de la mina), los puentes del río y el vado, el puente levadizo (alzado o bajado) y los
   edificios de los patios. Va en el mismo grupo fundido que la piedra. */
function prisma(w, d, h) {
  const a = [-w / 2, 0, -d / 2], b = [w / 2, 0, -d / 2], c = [w / 2, 0, d / 2], e = [-w / 2, 0, d / 2], r0 = [-w / 2, h, 0], r1 = [w / 2, h, 0];
  const tri = [a, r0, r1, a, r1, b, e, c, r1, e, r1, r0, a, e, r0, b, r1, c].flat();
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(tri, 3)); g.computeVertexNormals(); return g;
}
function decorDelAsalto(est, crudo, banderas, add, mats, MAD, OSC) {
  const A = est.asalto, DEC = A.decor || {}, rn = azar(est.ancho * 7 + est.alto * 13);
  const colA = new THREE.Color(colorDe(A.atacante)), colB = new THREE.Color(colorDe(A.defensor));
  const m = hx => new THREE.MeshLambertMaterial({ color: hx, flatShading: true });
  const PAJA = m(0xc8a85a), TELA = m(new THREE.Color(0xe8dcc0).lerp(colA, 0.25).getHex()), TELA_A = m(colA.getHex()), TEJA = m(0x8a4a32), TEJA2 = m(new THREE.Color(0x5a4a42).lerp(colB, 0.2).getHex()), PIE = mats[0], MAD2 = m(0x8a6440), HIERRO = m(0x34343a);
  const FUEGO = new THREE.MeshStandardMaterial({ color: 0xffa040, emissive: 0xff7a20, emissiveIntensity: 1.6, flatShading: true });
  const grupo = (x, y) => { const g = new THREE.Group(); g.position.copy(sitioDe(x, y)); crudo.add(g); return g; };
  const grupoEn = (u, v) => { const g = new THREE.Group(); const X = mundoX(u), Z = mundoZ(v); g.position.set(X, Math.max(0, altura(X, Z)), Z); crudo.add(g); return g; };
  const casita = (g, x, z, w, d, h, muro, tejado, ry = 0) => { const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = ry; g.add(s); add(s, new THREE.BoxGeometry(w, h + 0.4, d), muro, 0, (h - 0.4) / 2, 0); const t = new THREE.Mesh(prisma(w + 0.14, d + 0.14, h * 0.6), tejado); t.position.y = h; s.add(t); add(s, new THREE.BoxGeometry(0.22, 0.38, 0.03), OSC, 0, 0.19, d / 2 + 0.01); return s; };
  // ---- el campamento
  const tiendas = (DEC.tiendas && DEC.tiendas.length ? DEC.tiendas : (A.campamento || []).slice(1));
  const llegada = A.llegada || [], cx = llegada.length ? llegada.reduce((a, p) => a + p.x, 0) / llegada.length : 1, cy = llegada.length ? llegada.reduce((a, p) => a + p.y, 0) / llegada.length : est.alto / 2;
  const sitiosT = tiendas.concat(llegada.filter((p, i) => i % 5 === 3).slice(0, 4));
  sitiosT.forEach((p, i) => {
    const g = grupoEn(p.x + 0.5 + (rn() - 0.5) * 0.4, p.y + 0.5 + (rn() - 0.5) * 0.4), ry = rn() * 6.28;
    if (i % 2) { const t = new THREE.Mesh(prisma(1.5, 1.3, 1.1), i % 4 === 1 ? TELA_A : TELA); t.rotation.y = ry; g.add(t); }
    else { add(g, new THREE.ConeGeometry(0.95, 1.6, 6), TELA, 0, 0.8, 0, { ry }); add(g, new THREE.ConeGeometry(0.97, 0.3, 6), TELA_A, 0, 0.55, 0, { ry }); }
    if (i % 3 === 0) banderas.push({ pos: g.position.clone().add(new THREE.Vector3(0.9, 0, 0.5)), alto: 0, mastil: 2.2, color: "#" + colA.getHexString() });
  });
  { // la hoguera y los carros de víveres
    const g = grupoEn(cx + 0.9, cy + 0.6);
    for (let q = 0; q < 4; q++) add(g, new THREE.CylinderGeometry(0.06, 0.06, 0.7, 5), MAD, 0, 0.08, 0, { rz: Math.PI / 2, ry: q * 0.8 });
    add(g, new THREE.ConeGeometry(0.22, 0.55, 6), FUEGO, 0, 0.32, 0);
    for (let q = 0; q < 2; q++) { const c = grupoEn(cx - 0.6 + q * 0.2, cy - 1.6 + q * 3.4), ry = rn() * 3; add(c, new THREE.BoxGeometry(1.2, 0.35, 0.7), MAD2, 0, 0.45, 0, { ry }); for (let w = 0; w < 4; w++) add(c, new THREE.CylinderGeometry(0.22, 0.22, 0.06, 10), MAD, Math.cos(ry) * (w & 1 ? 0.45 : -0.45) + Math.sin(ry) * (w & 2 ? 0.38 : -0.38), 0.22, -Math.sin(ry) * (w & 1 ? 0.45 : -0.45) + Math.cos(ry) * (w & 2 ? 0.38 : -0.38), { rx: Math.PI / 2, rz: -ry + Math.PI / 2 }); const lona = new THREE.Mesh(prisma(1.2, 0.72, 0.4), TELA); lona.position.y = 0.62; lona.rotation.y = ry; c.add(lona); }
  }
  // la catapulta (mejora de asedio)
  if (A.asedio && A.asedio.catapulta && A.campamento && A.campamento[0]) {
    const p = A.campamento[0], g = grupoEn(p.x + 0.5, p.y + 0.5), ry = Math.atan2(1, 0);
    const C = new THREE.Group(); C.rotation.y = ry; g.add(C);
    [-0.45, 0.45].forEach(z => { add(C, new THREE.BoxGeometry(1.8, 0.14, 0.14), MAD, 0, 0.32, z); add(C, new THREE.BoxGeometry(0.14, 1.0, 0.14), MAD, 0.1, 0.8, z, { rz: 0.25 }); for (let w = 0; w < 2; w++) add(C, new THREE.CylinderGeometry(0.3, 0.3, 0.08, 10), MAD2, w ? 0.7 : -0.7, 0.3, z + (z > 0 ? 0.06 : -0.06), { rx: Math.PI / 2 }); });
    add(C, new THREE.BoxGeometry(0.14, 0.14, 1.0), MAD, 0.18, 1.2, 0);
    add(C, new THREE.BoxGeometry(2.0, 0.1, 0.12), MAD2, -0.2, 1.25, 0, { rz: -0.55 });
    add(C, new THREE.BoxGeometry(0.42, 0.4, 0.42), HIERRO, 0.62, 1.55, 0);
    add(C, new THREE.SphereGeometry(0.18, 8, 6), PIE, -1.0, 0.72, 0);
    for (let q = 0; q < 3; q++) add(g, new THREE.DodecahedronGeometry(0.2, 0), PIE, -0.8 + q * 0.25, 0.15, 0.9);
  }
  // la boca de la mina de los zapadores (mejora de asedio)
  if (A.asedio && A.asedio.zapadores) {
    const p = A.campamento && A.campamento[2] ? A.campamento[2] : { x: Math.round(cx) + 1, y: Math.round(cy) + 2 }, g = grupoEn(p.x + 0.5, p.y + 0.5);
    add(g, new THREE.CylinderGeometry(0.55, 0.7, 0.1, 12), OSC, 0, 0.03, 0);
    [[-0.5, 0], [0.5, 0]].forEach(([x]) => add(g, new THREE.BoxGeometry(0.12, 0.8, 0.12), MAD, x, 0.4, 0));
    add(g, new THREE.BoxGeometry(1.2, 0.12, 0.14), MAD, 0, 0.82, 0);
    for (let q = 0; q < 5; q++) add(g, new THREE.DodecahedronGeometry(0.16 + rn() * 0.12, 0), mats[1], (rn() - 0.5) * 1.6, 0.1, 0.6 + rn() * 0.4);
  }
  // el ariete: un cobertizo con ruedas y el tronco con cabeza de hierro
  if (A.asedio && A.asedio.ariete) {
    const p = (A.campamento && A.campamento[3]) || { x: Math.round(cx) + 2, y: Math.round(cy) - 2 }, g = grupoEn(p.x + 0.9, p.y + 0.5), R2 = new THREE.Group(); R2.rotation.y = Math.PI / 2; g.add(R2);
    const techo = new THREE.Mesh(prisma(1.1, 2.0, 0.6), MAD2); techo.rotation.y = Math.PI / 2; techo.position.y = 0.95; R2.add(techo);
    for (let q = 0; q < 4; q++) { add(R2, new THREE.BoxGeometry(0.1, 0.8, 0.1), MAD, q & 1 ? 0.45 : -0.45, 0.55, q & 2 ? 0.85 : -0.85); add(R2, new THREE.CylinderGeometry(0.22, 0.22, 0.08, 10), MAD, q & 1 ? 0.55 : -0.55, 0.22, q & 2 ? 0.7 : -0.7, { rz: Math.PI / 2 }); }
    add(R2, new THREE.CylinderGeometry(0.13, 0.13, 2.4, 8), MAD2, 0, 0.6, 0.2, { rx: Math.PI / 2 }); add(R2, new THREE.CylinderGeometry(0.17, 0.13, 0.3, 8), HIERRO, 0, 0.6, 1.45, { rx: Math.PI / 2 });
  }
  // las mantas: parapetos de madera con que se cubren al acercarse
  if (A.asedio && A.asedio.mantas) {
    for (let q = 0; q < 4; q++) { const p = llegada[(q * 7 + 2) % Math.max(1, llegada.length)] || { x: 2, y: q + 2 }, g = grupoEn(p.x + 0.9, p.y + 0.2 + q * 0.1), ry = Math.PI / 2 + (rn() - 0.5) * 0.4;
      add(g, new THREE.BoxGeometry(1.3, 0.9, 0.08), MAD2, 0, 0.5, 0, { ry, rx: -0.15 }); add(g, new THREE.BoxGeometry(0.08, 0.8, 0.5), MAD, 0, 0.35, 0.2, { ry }); }
  }
  // los arqueros de la muralla: cadalsos de madera y haces de flechas en las torres y en los tramos de delante
  if (A.defensas && A.defensas.arqueros) {
    (est.muros || []).filter(q => q.est === "torre" || (q.est === "muralla" && A.puerta && Math.abs(q.x - A.puerta.x) + Math.abs(q.y - A.puerta.y) <= 3)).forEach(q => {
      const g = grupo(q.x, q.y), h = PIEDRA_ALTO.get(q.x + "," + q.y) || 1.05, haz = (x, z) => { for (let b = 0; b < 5; b++) add(g, new THREE.BoxGeometry(0.02, 0.5, 0.02), MAD2, x + (b % 3 - 1) * 0.04, h + 0.25, z + (b > 2 ? 0.04 : -0.02), { rz: (b - 2) * 0.06 }); };
      haz(-0.4, 0.3); haz(0.35, -0.35);
      if (q.est === "muralla") {
        // el cadalso cuelga por fuera de la muralla: deja libre el adarve para la tropa
        const rk = A.recintoK || {}, fuera = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([dx, dy]) => !rk[(q.x + dx) + "," + (q.y + dy)] && !(est.muros || []).some(o => o.x === q.x + dx && o.y === q.y + dy));
        if (fuera) { const C2 = new THREE.Group(); C2.rotation.y = Math.atan2(fuera[0], fuera[1]); C2.position.y = h; g.add(C2); add(C2, new THREE.BoxGeometry(1.3, 0.5, 0.42), m(0x7a5034), 0, 0.05, T * 0.25 + 0.2); add(C2, new THREE.BoxGeometry(1.4, 0.06, 0.6), MAD2, 0, 0.32, T * 0.25 + 0.18, { rx: -0.25 }); for (let b = 0; b < 3; b++) add(C2, new THREE.BoxGeometry(0.06, 0.06, 0.5), MAD, -0.5 + b * 0.5, -0.18, T * 0.25 + 0.1); }
      }
    });
  }
  // la atalaya: una torre de madera junto al torreón
  if (A.defensas && A.defensas.atalaya && A.torreon) {
    const g = grupoEn(A.torreon.x + 0.85, A.torreon.y + 0.15);
    for (let q = 0; q < 4; q++) add(g, new THREE.CylinderGeometry(0.05, 0.07, 3.2, 5), MAD, q & 1 ? 0.3 : -0.3, 1.6, q & 2 ? 0.3 : -0.3);
    add(g, new THREE.BoxGeometry(0.9, 0.08, 0.9), MAD2, 0, 3.15, 0); [-0.42, 0.42].forEach(o => { add(g, new THREE.BoxGeometry(0.9, 0.3, 0.05), MAD, 0, 3.32, o); add(g, new THREE.BoxGeometry(0.05, 0.3, 0.9), MAD, o, 3.32, 0); });
    add(g, new THREE.ConeGeometry(0.7, 0.5, 4), TEJA2, 0, 3.85, 0, { ry: Math.PI / 4 });
  }
  // ---- las escalas apoyadas en la muralla (desde la casilla de fuera por la que se subió)
  const listaE = A.escalas ? A.escalas.map(e => [e.x, e.y, e.dx || 0, e.dy || 0]) : [...ESCALAS].map(k => k.split(/[|,]/).map(Number));
  listaE.forEach(([x, y, dx, dy]) => {
    const g = grupo(x, y), d = dx || dy ? [dx, dy] : [-1, 0], hM = PIEDRA_ALTO.get(x + "," + y) || 1.05, E = new THREE.Group(); E.rotation.y = Math.atan2(d[0], d[1]); g.add(E);
    const largo = hM + 0.8, inc = 0.42;
    [-0.22, 0.22].forEach(sx => add(E, new THREE.BoxGeometry(0.06, largo, 0.06), MAD2, sx, largo / 2 * Math.cos(inc) - 0.05, T * 0.25 + largo / 2 * Math.sin(inc), { rx: -inc }));
    for (let q = 1; q < 6; q++) { const t = q / 6; add(E, new THREE.BoxGeometry(0.46, 0.04, 0.04), MAD, 0, t * largo * Math.cos(inc), T * 0.25 + largo * Math.sin(inc) * (1 - t) + 0.05, { rx: -inc }); }
  });
  // ---- los puentes del río y el vado
  const dirDe = (p, lista) => { const n = lista.find(q => Math.abs(q.x - p.x) + Math.abs(q.y - p.y) === 1); return n ? [n.x - p.x, n.y - p.y] : [1, 0]; };
  const tablero = (x, y, dir, alto, largo) => {
    const g = grupo(x, y); g.position.y = 0; const P = new THREE.Group(); P.rotation.y = Math.atan2(dir[0], dir[1]); g.add(P);
    for (let q = 0; q < 9; q++) add(P, new THREE.BoxGeometry(1.5, 0.08, largo / 9 - 0.03), q % 2 ? MAD : MAD2, 0, alto, -largo / 2 + (q + 0.5) * largo / 9);
    [-0.72, 0.72].forEach(sx => { add(P, new THREE.BoxGeometry(0.07, 0.07, largo), MAD, sx, alto + 0.42, 0); for (let q = 0; q < 4; q++) add(P, new THREE.BoxGeometry(0.09, 0.9, 0.09), MAD, sx, alto - 0.05, -largo / 2 + 0.2 + q * (largo - 0.4) / 3); });
    PUENTE_ALTO.set(x + "," + y, alto + 0.05);
  };
  const ruta = (DEC.camino || []).concat(DEC.caminoDentro || []);
  (DEC.puentesRio || []).forEach(p => tablero(p.x, p.y, dirDe(p, ruta), 0.36, T + 0.9));
  (DEC.vado || []).forEach(p => { const g = grupo(p.x, p.y); g.position.y = 0; for (let q = 0; q < 7; q++) add(g, new THREE.DodecahedronGeometry(0.22 + rn() * 0.12, 0), mats[1], (rn() - 0.5) * T * 0.8, 0.02, (rn() - 0.5) * T * 0.8, { rx: rn(), ry: rn() * 3 }); });
  // ---- el puente levadizo (mejora): alzado contra la puerta o bajado sobre el foso
  if (A.puente && A.puerta) {
    const dir = [A.puerta.x - A.puente.x, A.puerta.y - A.puente.y];
    if (A.puenteBajado) tablero(A.puente.x, A.puente.y, dir, 0.3, T + 0.4);
    else {
      const g = grupo(A.puerta.x, A.puerta.y), P = new THREE.Group(); P.rotation.y = Math.atan2(dir[0], dir[1]); g.add(P);
      add(P, new THREE.BoxGeometry(1.5, T * 0.62, 0.14), MAD2, 0, T * 0.31, -T * 0.25 - 0.32);
      for (let q = 0; q < 3; q++) add(P, new THREE.BoxGeometry(1.52, 0.06, 0.16), HIERRO, 0, 0.3 + q * 0.6, -T * 0.25 - 0.32);
      [-0.6, 0.6].forEach(sx => add(P, new THREE.CylinderGeometry(0.02, 0.02, 1.2, 4), HIERRO, sx, T * 0.62, -T * 0.25 - 0.1, { rx: 0.9 }));
    }
  }
  // ---- objetos por los patios, en las esquinas de las casillas (el centro queda para la tropa)
  const ocupada = new Set(); (A.zonas || []).filter(z => z.edificio).forEach(z => (z.casillas || []).forEach(p => ocupada.add(p.x + "," + p.y)));
  ruta.forEach(p => ocupada.add(p.x + "," + p.y)); if (A.torreon) ocupada.add(A.torreon.x + "," + A.torreon.y);
  const BRASA = new THREE.MeshStandardMaterial({ color: 0xffb060, emissive: 0xff6a10, emissiveIntensity: 1.4, flatShading: true });
  Object.keys(A.recintoK || {}).forEach((kk, i) => {
    if (ocupada.has(kk) || rn() > 0.55) return;
    const [x, y] = kk.split(",").map(Number), g = grupo(x, y), ex = (rn() < 0.5 ? -1 : 1) * T * 0.33, ez = (rn() < 0.5 ? -1 : 1) * T * 0.33, q = Math.floor(rn() * 7);
    if (q === 0) for (let b = 0; b < 3; b++) add(g, new THREE.CylinderGeometry(0.17, 0.17, 0.44, 8), MAD2, ex + (b % 2) * 0.3, 0.22, ez + (b > 1 ? 0.3 : 0));
    else if (q === 1) for (let b = 0; b < 3; b++) add(g, new THREE.BoxGeometry(0.36, 0.36, 0.36), MAD, ex + (b % 2) * 0.38, 0.18 + (b > 1 ? 0.36 : 0), ez, { ry: rn() * 0.4 });
    else if (q === 2) { add(g, new THREE.CylinderGeometry(0.38, 0.45, 0.5, 8), PAJA, ex, 0.25, ez); add(g, new THREE.ConeGeometry(0.38, 0.3, 8), PAJA, ex, 0.65, ez); }
    else if (q === 3) { add(g, new THREE.CylinderGeometry(0.04, 0.04, 2.0, 5), MAD, ex, 1.0, ez); banderas.push({ pos: g.position.clone().add(new THREE.Vector3(ex, 0, ez)), alto: 0, mastil: 2.0, color: "#" + colB.getHexString() }); }
    else if (q === 4) { add(g, new THREE.CylinderGeometry(0.2, 0.14, 0.5, 8), HIERRO, ex, 0.25, ez); add(g, new THREE.ConeGeometry(0.16, 0.3, 6), BRASA, ex, 0.62, ez); }
    else if (q === 5) { add(g, new THREE.BoxGeometry(1.0, 0.08, 0.08), MAD, ex, 0.7, ez); [-0.45, 0.45].forEach(o => add(g, new THREE.BoxGeometry(0.08, 0.8, 0.08), MAD, ex + o, 0.4, ez)); for (let b = 0; b < 4; b++) add(g, new THREE.BoxGeometry(0.03, 0.9, 0.03), HIERRO, ex - 0.3 + b * 0.2, 0.55, ez + 0.06, { rz: 0.15 }); }
    else { const ry = rn() * 3; add(g, new THREE.BoxGeometry(1.0, 0.25, 0.6), MAD2, ex, 0.4, ez, { ry }); [-1, 1].forEach(o => add(g, new THREE.CylinderGeometry(0.2, 0.2, 0.06, 10), MAD, ex + Math.sin(ry) * 0.36 * o, 0.2, ez + Math.cos(ry) * 0.36 * o, { rx: Math.PI / 2, rz: -ry })); }
  });
  // ---- los edificios de los patios
  (A.zonas || []).filter(z => z.edificio).forEach(z => {
    // quien ocupa el edificio (si el motor lo dice): una bandera de su color junto a la puerta
    const dz = A.zonaDe && A.zonaDe[z.id] !== undefined ? A.zonaDe[z.id] : z.dueno;
    if (dz !== undefined && dz !== null && dz >= 0) { const X = mundoX(z.x + 0.15), Zz = mundoZ(z.y + 0.15); banderas.push({ pos: new THREE.Vector3(X, Math.max(0, altura(X, Zz)), Zz), alto: 0, mastil: 2.4, color: colorDe(dz) }); }
    const g = grupoEn(z.x + z.w / 2, z.y + z.h / 2), largo = z.w >= z.h, Lx = z.w * T, Lz = z.h * T, ry = largo ? 0 : Math.PI / 2, LL = Math.max(Lx, Lz), CC = Math.min(Lx, Lz);
    const B = new THREE.Group(); B.rotation.y = ry; g.add(B);
    if (z.tipo === "cuartel") {
      casita(B, 0, -0.25, LL * 0.78, CC * 0.42, 1.05, PIE, TEJA2);
      for (let q = 0; q < 3; q++) add(B, new THREE.BoxGeometry(0.06, 0.9, 0.06), MAD, -LL * 0.25 + q * 0.35, 0.45, CC * 0.22);
      add(B, new THREE.BoxGeometry(0.9, 0.06, 0.06), MAD, -LL * 0.25 + 0.35, 0.75, CC * 0.22);
      add(B, new THREE.CylinderGeometry(0.05, 0.05, 1.0, 5), MAD, LL * 0.25, 0.5, CC * 0.25); add(B, new THREE.BoxGeometry(0.7, 0.08, 0.08), MAD, LL * 0.25, 0.78, CC * 0.25); add(B, new THREE.SphereGeometry(0.14, 6, 5), PAJA, LL * 0.25, 1.05, CC * 0.25);
    } else if (z.tipo === "herreria") {
      casita(B, -0.2, -0.2, 1.5, 1.2, 0.85, PIE, TEJA);
      add(B, new THREE.BoxGeometry(0.34, 1.9, 0.34), PIE, 0.45, 0.95, -0.55);
      add(B, new THREE.BoxGeometry(0.5, 0.35, 0.5), PIE, 0.75, 0.18, 0.55); add(B, new THREE.BoxGeometry(0.36, 0.05, 0.36), FUEGO, 0.75, 0.37, 0.55);
      add(B, new THREE.BoxGeometry(0.34, 0.2, 0.16), HIERRO, -0.4, 0.45, 0.75); add(B, new THREE.CylinderGeometry(0.1, 0.12, 0.35, 6), MAD, -0.4, 0.17, 0.75);
    } else if (z.tipo === "establos") {
      for (let q = 0; q < 4; q++) add(B, new THREE.BoxGeometry(0.1, 1.0, 0.1), MAD, -LL * 0.36 + (q % 2) * LL * 0.72, 0.5, q < 2 ? -CC * 0.2 : CC * 0.2);
      const t = new THREE.Mesh(prisma(LL * 0.8, CC * 0.55, 0.5), PAJA); t.position.y = 1.0; B.add(t);
      for (let q = 0; q < 4; q++) add(B, new THREE.BoxGeometry(0.5, 0.32, 0.36), PAJA, -LL * 0.25 + q * LL * 0.16, 0.16, -CC * 0.05 + (q % 2) * 0.2, { ry: rn() });
      add(B, new THREE.BoxGeometry(1.1, 0.22, 0.3), MAD2, LL * 0.2, 0.12, CC * 0.3);
    } else if (z.tipo === "pozo") {
      add(B, new THREE.CylinderGeometry(0.48, 0.52, 0.5, 12), PIE, 0, 0.25, 0); add(B, new THREE.CylinderGeometry(0.38, 0.38, 0.02, 12), m(0x1e3a4a), 0, 0.42, 0);
      [-0.45, 0.45].forEach(x => add(B, new THREE.BoxGeometry(0.08, 1.1, 0.08), MAD, x, 0.6, 0));
      const t = new THREE.Mesh(prisma(1.1, 0.8, 0.35), TEJA); t.position.y = 1.15; B.add(t); add(B, new THREE.CylinderGeometry(0.1, 0.08, 0.16, 6), MAD2, 0, 0.75, 0);
    } else if (z.tipo === "almacen") {
      casita(B, -0.3, -0.3, 1.3, 1.1, 0.8, MAD2, TEJA);
      for (let q = 0; q < 4; q++) add(B, new THREE.BoxGeometry(0.34, 0.34, 0.34), MAD, 0.5 + (q % 2) * 0.36, 0.17 + (q > 1 ? 0.34 : 0), 0.45, { ry: rn() * 0.3 });
      for (let q = 0; q < 3; q++) add(B, new THREE.CylinderGeometry(0.16, 0.16, 0.42, 8), MAD2, -0.6 + q * 0.34, 0.21, 0.7);
    } else if (z.tipo === "capilla") {
      casita(B, -0.25, 0, 1.6, 1.0, 1.0, PIE, TEJA2);
      add(B, new THREE.BoxGeometry(0.55, 2.2, 0.55), PIE, 0.75, 1.1, 0); add(B, new THREE.ConeGeometry(0.42, 0.8, 4), TEJA2, 0.75, 2.6, 0, { ry: Math.PI / 4 });
      add(B, new THREE.BoxGeometry(0.2, 0.26, 0.04), OSC, 0.75, 1.8, 0.29);
    } else if (z.tipo === "mercado") {
      const cols = [0xa83a2a, 0x2a5a8a, 0xc8a040, 0x4a7a3a];
      for (let q = 0; q < 4; q++) { const sx = (q % 2 ? 0.5 : -0.5) * LL * 0.5, sz = (q > 1 ? 0.5 : -0.5) * CC * 0.5; for (let w = 0; w < 4; w++) add(B, new THREE.BoxGeometry(0.06, 0.9, 0.06), MAD, sx + (w & 1 ? 0.45 : -0.45), 0.45, sz + (w & 2 ? 0.35 : -0.35)); add(B, new THREE.BoxGeometry(1.05, 0.04, 0.85), m(cols[q]), sx, 0.95, sz, { rx: 0.18 }); add(B, new THREE.BoxGeometry(0.9, 0.4, 0.5), MAD2, sx, 0.2, sz); }
    } else {   // casas
      const n = Math.max(1, Math.round(LL / T));
      for (let q = 0; q < n; q++) casita(B, -LL / 2 + (q + 0.5) * LL / n, (rn() - 0.5) * 0.3, Math.min(1.5, LL / n * 0.7), 1.1, 0.8 + rn() * 0.2, q % 2 ? MAD2 : PIE, q % 2 ? TEJA : TEJA2, (rn() - 0.5) * 0.2);
    }
  });
}
function animarElementos(t) {
  if (!elementos) return;
  elementos.children.forEach((m, i) => {
    const u = m.userData;
    if (u.gira) m.rotation.y = t * u.gira;
    if (u.late) m.material.opacity = u.late * (0.6 + 0.4 * Math.sin(t * 3 + i));
    if (u.llama) { const f = 1 + Math.sin(t * 11 + i * 2.3) * 0.18; m.scale.set(1 / f, f, 1 / f); }
    if (u.flota) { if (u.y0 === undefined) u.y0 = m.position.y; m.position.y = u.y0 + Math.sin(t * 2 + i) * 0.12; }
    if (u.ondea) { const p = m.geometry.attributes.position; if (!u.x0) u.x0 = Float32Array.from({ length: p.count }, (_, q) => p.getX(q)); for (let q = 0; q < p.count; q++) p.setZ(q, Math.sin(t * 2.4 + i + u.x0[q] * 8) * 0.06 * u.x0[q] * 2); p.needsUpdate = true; }
  });
}
/* Las placas y las insignias siguen a la cámara (como los nombres) */
const vI = new THREE.Vector3();
function colocarPlacas() {
  const a = 1 - suave(34 * K, 52 * K, cam.dist);
  placas.forEach(p => {
    vI.copy(p.pos).project(camara);
    if (a < 0.03 || vI.z > 1) { p.el.style.opacity = 0; p.el.style.pointerEvents = "none"; return; }
    p.el.style.opacity = a; p.el.style.pointerEvents = p.el.classList.contains("cuenta") ? "none" : "auto";
    p.el.style.left = `${(vI.x * 0.5 + 0.5) * innerWidth}px`; p.el.style.top = `${(-vI.y * 0.5 + 0.5) * innerHeight}px`;
  });
}
function colocarInsignias() {
  if (!partida || !partida.est || !partida.tablero) return;
  const est = partida.est, H = partida.H, a = 1 - suave(38 * K, 56 * K, cam.dist), usadas = new Set();
  partida.vis.forEach((t, uid) => {
    const u = est.unidades[uid]; if (!u || t.muerta) return;
    usadas.add(uid);
    let ins = insignias.get(uid);
    if (!ins) { const el = document.createElement("div"); el.className = "insignia"; capaNombres.appendChild(el); ins = { el, firma: "" }; insignias.set(uid, ins); }
    const hpMax = Math.max(1, FMo.ef(est, u).hpMax), f = Math.max(0, Math.min(1, u.hp / hpMax));
    const S = PADRE.FracturaSoldados, rango = u.s && S && S.rangoIndice ? Math.min(4, S.rangoIndice((u.s.victorias || 0) + (u.vicG || 0))) : 0;
    const mio = u.dueno === H, turnoMio = est.activo === H && est.ganador === null && !TAB.ocupado;
    const puede = mio && turnoMio && (u.pm > 0 || !u.atacado || u.sedGolpe);
    const gastada = mio && turnoMio && u.pm <= 0 && u.atacado && !u.sedGolpe;
    const lider = !!u.lider || u.clase === "lider", orden = mio && u.orden ? ICONO_ORDEN[u.orden.tipo] || ["•", "#fff"] : null;
    const firma = [Math.round(f * 100), rango, u.heroe, lider, orden && u.orden.tipo, puede, u.sedGolpe].join("|");
    if (firma !== ins.firma) {
      ins.firma = firma;
      ins.el.innerHTML = `${u.heroe ? '<em class="heroe">★</em>' : lider ? '<em class="lider">♛</em>' : ""}${orden ? `<em class="orden" style="color:${orden[1]}">${orden[0]}</em>` : ""}<span class="vida"><i style="width:${Math.round(f * 100)}%;background:${f > 0.5 ? "#74c75e" : f > 0.25 ? "#e6bd4a" : "#dc5a4c"}"></i></span>${rango ? `<span class="galones">${"<s></s>".repeat(rango)}</span>` : ""}${puede ? `<em class="${u.sedGolpe ? "sed" : "listo"}"></em>` : ""}`;
    }
    if (gastada !== !!t.gastada && t.malla.material && t.tinte) { t.gastada = gastada; t.malla.material.color.copy(t.tinte).multiplyScalar(gastada ? 0.62 : 1); }
    // encima de la cabeza: de los pies a lo más alto del dibujo (medido en el índice), a la escala que tenga
    const alto = (t.info && t.info.py ? (t.info.py - (t.info.top || 0)) * PX + 0.12 : 1) * (t.crece || 1) + (t.alto || 0);
    vI.copy(t.malla.position); vI.y += alto; vI.project(camara);
    if (a < 0.03 || vI.z > 1 || !t.malla.visible) { ins.el.style.opacity = 0; return; }
    ins.el.style.opacity = a; ins.el.style.left = `${(vI.x * 0.5 + 0.5) * innerWidth}px`; ins.el.style.top = `${(-vI.y * 0.5 + 0.5) * innerHeight}px`;
  });
  insignias.forEach((i, uid) => { if (!usadas.has(uid)) { i.el.remove(); insignias.delete(uid); } });
}

/* ================================================================ EL TABLERO DE LA GUERRA
   La misma interfaz que el tablero de Phaser, para que el juego la use sin cambios. */
const TAB = { ganchos: {}, reserva: { arriba: 0, abajo: 0, izq: 0, der: 0 }, ui: null, fin: [], dormido: false, rapidez: 1, seguir: true, cola: [], ocupado: false, saltar: false, hover: "", ultimaVista: 0 };
function ponerTablero(est) {
  const H = est.humano >= 0 ? est.humano : 0;
  if (PADRE.FracturaFiguras && PADRE.FracturaFiguras.coloresBando) PADRE.FracturaFiguras.coloresBando(est).forEach((b, i) => { if (i < COLORES_BANDO.length) COLORES_BANDO[i] = "#" + new THREE.Color(b.col).getHexString(); });
  TAB.cola.length = 0; TAB.ocupado = false;
  partida = { est, vis: new Map(), token: (partida ? partida.token : 0) + 1, pausa: false, velocidad: TAB.rapidez, seguir: TAB.seguir, juego: true, tablero: true, H, cola: [] };
  construir({ tipo: est.tipo || "reinos", forma: est.forma, semilla: est.semilla || 7 }, est);
  sincronizarYa(); pintarResaltes(); centrarEnMio(true); aplicarReserva();
}
/* Pone todas las figuras, banderas, niebla y Núcleo como está la partida, sin animar */
function sincronizarYa() {
  if (!partida || !FIG) return;
  const snap = instantanea(partida.est);
  [...partida.vis].forEach(([uid, t]) => { if (!snap.u[uid] || snap.u[uid].ve === false) { FIG.quitar(t); partida.vis.delete(uid); } });
  Object.keys(snap.u).forEach(uid => {
    const w = snap.u[uid]; if (w.ve === false) return;
    const t = partida.vis.get(uid);
    if (!t) { crearVisual(partida.est, w.ref, w.x, w.y); return; }
    const [cu, cv] = centroDe(w.ref, w.x, w.y);
    if (Math.hypot(t.u - cu, t.v - cv) > 0.01) t_colocar(t, cu, cv);
    if (!t.barco && t.extra) { t.hpMax = Math.max(1, FMo.ef(partida.est, w.ref).hpMax); if (t.hp !== w.hp) vidaEscuadra(t, w.hp); }
    adornar(t, partida.est, w.ref);
    if (t.dueno !== w.dueno) { t.dueno = w.dueno; t.bando = w.dueno; t.aro.material.color.set(colorDe(w.dueno)); if (t.vela) t.vela.material.color.set(colorDe(w.dueno)); }
  });
  Object.keys(snap.c).forEach(k => { const b = banderas.get(k); if (b) b.mat.color.set(snap.c[k] === null || snap.c[k] === undefined ? b.neutro : colorDe(snap.c[k])); });
  nucleoDe = snap.nucleo; nucleoNivel = snap.hold;
  if (snap.niebla && pintarNiebla) pintarNiebla(snap.niebla);
  capasDelJuego(); despejarTropas();
  sucio = true;
}
/* Cuánto tardaría en reproducirse una acción a velocidad ×1 (en ms), contando solo lo que se ve */
const duracionDe = ac => ac.ev.reduce((s, e) => s + (!seVe(ac, e) ? 0 : e.k === "mov" ? 450 + 330 * Math.max(1, (e.ruta || []).length - 1) : e.k === "golpe" ? 950 : e.k === "muerte" || e.k === "nuevo" ? 650 : 380), 0) + 250;
async function correrCola() {
  if (TAB.ocupado || !partida) return;
  TAB.ocupado = true;
  const tok = partida.token;
  while (TAB.cola.length && vale(tok)) {
    const ac = TAB.cola.shift();
    // el juego pone un tope a lo que dura cada reproducción (los turnos de la máquina): si se pasa, se acelera
    let vel = TAB.rapidez * (ac.op.rapidez || 1);
    if (ac.op.tope) { const d = duracionDe(ac) / vel; if (d > ac.op.tope) vel *= d / ac.op.tope; }
    partida.velocidad = TAB.saltar || TAB.cola.length > 25 ? 40 : vel * (TAB.cola.length > 6 ? 2 : 1);
    partida.seguir = !!ac.op.seguir && TAB.seguir;
    // red de seguridad: si aun así se pasa del tope, lo que quede va a toda prisa
    const reloj = ac.op.tope ? setTimeout(() => { if (partida) partida.velocidad = 40; }, ac.op.tope * 1.25) : null;
    await reproducir(ac, tok);
    if (reloj) clearTimeout(reloj);
    if (ac.op.alTerminar) { try { ac.op.alTerminar(); } catch (e) { console.warn(e); } }
  }
  TAB.saltar = false; TAB.ocupado = false;
  if (vale(tok)) { partida.velocidad = TAB.rapidez; sincronizarYa(); pintarResaltes(); }
  TAB.fin.splice(0).forEach(f => { try { f(); } catch (e) { console.warn(e); } });
}
function centrarEnMio(ya) {
  if (!partida) return;
  const est = partida.est, H = partida.H, cap = est.capitales[H] || Object.values(est.unidades).find(u => u.dueno === H);
  if (!cap) { verTodo(!!ya); return; }
  meta.x = mundoX(cap.x + 0.5); meta.z = mundoZ(cap.y + 0.5); meta.dist = Math.min(dmax(), 26 * K); meta.giro = 0; meta.incl = 0; limitar();
  if (ya) { Object.assign(cam, meta); colocarCamara(); }
}
/* Los paneles del juego tapan bordes de la pantalla: el centro de la vista se corre al hueco libre */
function aplicarReserva() {
  const r = TAB.reserva, W = innerWidth, H = innerHeight;
  if (!EN_TABLERO) return;
  camara.setViewOffset(W, H, -((r.izq || 0) - (r.der || 0)) / 2, -((r.arriba || 0) - (r.abajo || 0)) / 2, W, H); sucio = true;
}
/* Resaltes del juego (las casillas a las que llega la tropa, objetivos, amenaza, ruta, ataques, selección) pegados al relieve */
let resaltes = null;
const RES_COL = { mover: 0x5fd2ff, hab: 0x9678ff, amenaza: 0xc83228, ruta: 0xffe3a0, atacar: 0xff6a5a, previa: 0xffffff, casilla: 0xf2cf6a, enlace: 0x8fe3e6, marca: 0x9af2c0, sel: 0xfff0b0 };
function pintarResaltes() {
  if (resaltes) { mundo && mundo.remove(resaltes); resaltes.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); }); resaltes = null; }
  const ui = TAB.ui; if (!ui || !partida || !mundo) return;
  resaltes = new THREE.Group(); resaltes.renderOrder = 6; mundo.add(resaltes);
  const sobre = (u, v, h = 0.07, cx, cy) => { const pa = cx === undefined ? 0 : PIEDRA_ALTO.get(cx + "," + cy) || PUENTE_ALTO.get(cx + "," + cy) || 0; return pa ? altura(mundoX(cx + 0.5), mundoZ(cy + 0.5)) + pa + h : Math.max(altura(mundoX(u), mundoZ(v)), 0) + h; };
  // los Map y Set vienen de la página del juego (otra ventana): no sirve instanceof
  const claves = c => (!c ? [] : typeof c.get === "function" ? [...c.keys()] : [...c]).map(k => String(k).split(",").map(Number));
  const material = (color, op) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6 });
  // casillas rellenas: cada una en 3×3 trocitos para que siga el relieve
  const zona = (lista, color, op) => {
    if (!lista.length) return;
    const pos = [], S = 3;
    lista.forEach(([x, y]) => {
      // sobre una pieza de piedra: solo lo que ocupa el adarve (centro y brazos hacia las piezas vecinas)
      if (PIEDRA_ALTO.has(x + "," + y)) {
        const rect = (u0, v0, u1, v1) => { const P = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => [mundoX(x + u), sobre(x + u, y + v, 0.06, x, y), mundoZ(y + v)]); [0, 1, 2, 0, 2, 3].forEach(q => pos.push(...P[q])); };
        const h = PIEDRA_ALTO.get(x + "," + y) > 1.5 ? 0.33 : 0.24;
        rect(0.5 - h, 0.5 - h, 0.5 + h, 0.5 + h);
        if (PIEDRA_ALTO.has((x + 1) + "," + y)) rect(0.5 + h, 0.26, 1, 0.74); if (PIEDRA_ALTO.has((x - 1) + "," + y)) rect(0, 0.26, 0.5 - h, 0.74);
        if (PIEDRA_ALTO.has(x + "," + (y + 1))) rect(0.26, 0.5 + h, 0.74, 1); if (PIEDRA_ALTO.has(x + "," + (y - 1))) rect(0.26, 0, 0.74, 0.5 - h);
        return;
      }
      for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const u0 = x + 0.04 + i * 0.92 / S, v0 = y + 0.04 + j * 0.92 / S, u1 = u0 + 0.92 / S, v1 = v0 + 0.92 / S;
      const P = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => [mundoX(u), sobre(u, v, 0.07, x, y), mundoZ(v)]);
      [0, 1, 2, 0, 2, 3].forEach(q => pos.push(...P[q]));
    } });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    const m = new THREE.Mesh(g, material(color, op)); m.renderOrder = 6; m.userData.pulso = op; resaltes.add(m);
  };
  // contorno de una casilla: cintas finas por los cuatro lados
  const cintas = (lista, color, op, ancho = 0.07) => {
    if (!lista.length) return;
    const pos = [];
    lista.forEach(([x, y]) => [[x, y, x + 1, y], [x + 1, y, x + 1, y + 1], [x + 1, y + 1, x, y + 1], [x, y + 1, x, y]].forEach(([u0, v0, u1, v1]) => {
      const nx = -(v1 - v0) * ancho, nz = (u1 - u0) * ancho;
      for (let q = 0; q < R; q++) {
        const a = q / R, b = (q + 1) / R, ua = u0 + (u1 - u0) * a, va = v0 + (v1 - v0) * a, ub = u0 + (u1 - u0) * b, vb = v0 + (v1 - v0) * b;
        const P = [[ua, va], [ua + nx, va + nz], [ub + nx, vb + nz], [ub, vb]].map(([u, v]) => [mundoX(u), sobre(u, v, 0.1, x, y), mundoZ(v)]);
        [0, 1, 2, 0, 2, 3].forEach(k => pos.push(...P[k]));
      }
    }));
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    const m = new THREE.Mesh(g, material(color, op)); m.renderOrder = 7; resaltes.add(m);
  };
  const aro = (x, y, color, r = 0.42, op = 0.95) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(r * T * 0.82, r * T, 40).rotateX(-Math.PI / 2), material(color, op));
    m.position.set(mundoX(x + 0.5), sobre(x + 0.5, y + 0.5, 0.12, x, y), mundoZ(y + 0.5)); m.renderOrder = 7; m.userData.gira = true; resaltes.add(m);
  };
  if (ui.amenaza && ui.amenaza.size) zona(claves(ui.amenaza), RES_COL.amenaza, 0.12);
  if (!TAB.ocupado && ui.mover && ui.mover.size) zona(claves(ui.mover), RES_COL.mover, 0.27);
  if (ui.objetivosHab && ui.objetivosHab.size) zona(claves(ui.objetivosHab), RES_COL.hab, 0.26);
  if (ui.ruta && ui.ruta.length > 1) {
    const pts = ui.ruta.map(p => new THREE.Vector3(mundoX(p.x + 0.5), sobre(p.x + 0.5, p.y + 0.5, 0.2, p.x, p.y), mundoZ(p.y + 0.5)));
    const curva = new THREE.CatmullRomCurve3(pts, false, "centripetal");
    const m = new THREE.Mesh(new THREE.TubeGeometry(curva, pts.length * 8, 0.08, 6, false), material(RES_COL.ruta, 0.9)); m.renderOrder = 7; resaltes.add(m);
    const fin = pts[pts.length - 1]; const pu = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), material(RES_COL.ruta, 0.95)); pu.position.copy(fin); resaltes.add(pu);
  }
  if (!TAB.ocupado && ui.atacar) claves(ui.atacar).forEach(([x, y]) => aro(x, y, ui.previaAtq && ui.previaAtq.x === x && ui.previaAtq.y === y ? RES_COL.previa : RES_COL.atacar, 0.44));
  const u = ui.sel && partida.est.unidades[ui.sel];
  if (u) { const t = partida.vis.get(u.uid); const [cu, cv] = centroDe(u); aro(cu - 0.5, cv - 0.5, RES_COL.sel, u.tam === 2 ? 0.95 : 0.5, 0.9); }
  if (!TAB.ocupado) Object.values(partida.est.unidades).forEach(w => { if (w.sedGolpe && partida.est.activo === w.dueno && partida.vis.has(w.uid)) { const [cu, cv] = centroDe(w); aro(cu - 0.5, cv - 0.5, 0xe0503c, 0.48, 0.9); } });
  if (ui.casilla) cintas([[ui.casilla.x, ui.casilla.y]], RES_COL.casilla, 0.95);
  if (ui.casilla && ui.enlace) {
    cintas([[ui.enlace.x, ui.enlace.y]], RES_COL.enlace, 0.95);
    const a = new THREE.Vector3(mundoX(ui.casilla.x + 0.5), sobre(ui.casilla.x + 0.5, ui.casilla.y + 0.5, 0.4), mundoZ(ui.casilla.y + 0.5)), b = new THREE.Vector3(mundoX(ui.enlace.x + 0.5), sobre(ui.enlace.x + 0.5, ui.enlace.y + 0.5, 0.4), mundoZ(ui.enlace.y + 0.5));
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, a.distanceTo(b) * 0.3, 0)), b), 40, 0.05, 5, false), material(RES_COL.enlace, 0.85)); resaltes.add(m);
  }
  if (ui.marca) { zona([[ui.marca.x, ui.marca.y]], RES_COL.marca, 0.22); cintas([[ui.marca.x, ui.marca.y]], RES_COL.marca, 0.95); }
  if (ui.ciudad && partida.est.ciudades[ui.ciudad]) { const c = partida.est.ciudades[ui.ciudad]; cintas([[c.x, c.y]], RES_COL.casilla, 0.95, 0.09); }
  sucio = true;
}
function animarResaltes(t) {
  if (!resaltes) return;
  resaltes.children.forEach(m => { if (m.userData.pulso) m.material.opacity = m.userData.pulso * (0.75 + Math.sin(t * 3) * 0.25); if (m.userData.gira) m.rotation.y = t * 0.6; });
}
if (EN_TABLERO) window.TableroMaqueta = {
  conectar(g) { TAB.ganchos = g || {}; },
  poner(est) { ponerTablero(est); },
  estado(e) { TAB.ui = e; if (!TAB.ocupado) sincronizarYa(); pintarResaltes(); },
  redibujar() { if (!TAB.ocupado) sincronizarYa(); pintarResaltes(); },
  instantanea() { const m = new Map(); if (partida) Object.values(partida.est.unidades).forEach(u => m.set(u.uid, { uid: u.uid, x: u.x, y: u.y, hp: u.hp, dueno: u.dueno })); return m; },
  reproducir(evs, antes, op) {
    op = op || {};
    if (!partida || !evs || !evs.length) { if (!TAB.ocupado) sincronizarYa(); if (op.alTerminar) op.alTerminar(); return; }
    TAB.cola.push({ ev: evs.slice(), snap: instantanea(partida.est), op }); pintarResaltes(); correrCola();
  },
  saltar() { TAB.saltar = true; if (partida) partida.velocidad = 40; },
  ocupado() { return TAB.ocupado || TAB.cola.length > 0; },
  alTerminar(f) { if (TAB.ocupado || TAB.cola.length) TAB.fin.push(f); else f(); },
  onda(x, y, c) { if (mundo) onda(sitioDe(x, y), new THREE.Color(c).getHex(), 1.4); },
  efecto(x, y, texto, c) { if (mundo) numero(sitioDe(x, y), texto, c); },
  reservar(r) { Object.assign(TAB.reserva, r); aplicarReserva(); },
  pantallaDe(x, y) {
    const r = window.frameElement ? window.frameElement.getBoundingClientRect() : { left: 0, top: 0 };
    const X = mundoX(x + 0.5), Z = mundoZ(y + 0.15), yy = Math.max(0, altura(X, Z)) + 0.3;
    const a = new THREE.Vector3(X, yy, Z).project(camara), b = new THREE.Vector3(X + T, yy, Z).project(camara);
    const sx = (a.x * 0.5 + 0.5) * innerWidth, sy = (-a.y * 0.5 + 0.5) * innerHeight;
    return { x: r.left + sx, y: r.top + sy, ts: Math.abs((b.x - a.x) * 0.5 * innerWidth) };
  },
  ajustar() { ajustarTamano(); aplicarReserva(); },
  zoom(f) { meta.dist /= f || 1; limitar(); },
  centrar() { centrarEnMio(false); },
  verTodo() { verTodo(false); },
  irA(x, y, suave) { meta.x = mundoX(x + 0.5); meta.z = mundoZ(y + 0.5); limitar(); if (suave === false) { cam.x = meta.x; cam.z = meta.z; colocarCamara(); sucio = true; } },
  vista() {
    if (!mapa) return { x0: 0, y0: 0, x1: 1, y1: 1 };
    const r = TAB.reserva, esq = [[r.izq || 0, r.arriba || 0], [innerWidth - (r.der || 0), r.arriba || 0], [r.izq || 0, innerHeight - (r.abajo || 0)], [innerWidth - (r.der || 0), innerHeight - (r.abajo || 0)]]
      .map(([x, y]) => puntoPlano(x, y, 0)).filter(Boolean).map(p => [casU(p.x), casV(p.z)]);
    if (!esq.length) return { x0: 0, y0: 0, x1: mapa.ancho, y1: mapa.alto };
    return { x0: Math.max(0, Math.min(...esq.map(q => q[0]))), y0: Math.max(0, Math.min(...esq.map(q => q[1]))), x1: Math.min(mapa.ancho, Math.max(...esq.map(q => q[0]))), y1: Math.min(mapa.alto, Math.max(...esq.map(q => q[1]))) };
  },
  ajustes(a) { a = a || {}; if (a.rapidez) TAB.rapidez = a.rapidez; if (a.seguir !== undefined) TAB.seguir = a.seguir; if (partida && !TAB.ocupado) partida.velocidad = TAB.rapidez; },
  dormir(si) { TAB.dormido = !!si; if (!si) { ajustarTamano(); aplicarReserva(); } }
};

function nuevaPartida() {
  const N = +selBandos.value, tipo = selTipo.value, forma = tipo === "horizonte" ? "continente" : selForma.value, tamano = selTam.value;
  const r = azar(semilla * 13 + 5), facs = Object.keys(D.FACCIONES).filter(f => indiceFiguras && indiceFiguras[f]);
  for (let i = facs.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [facs[i], facs[j]] = [facs[j], facs[i]]; }
  const jugadores = facs.slice(0, N).map(f => ({ nombre: D.FACCIONES[f].corto || D.FACCIONES[f].nombre, faccion: f, humano: false, nivelIA: "normal" }));
  const est = FMo.crearGuerra({ semilla, tipo, forma, dificultad: "normal", anio: 1, jugadores, tamano, mapaPara: N });
  partida = { est, vis: new Map(), token: (partida ? partida.token : 0) + 1, pausa: false, velocidad: velocidadElegida, seguir: partida ? partida.seguir : true };
  construir({ tipo, forma, bandos: N, tamano, semilla }, est);
  nucleoDe = null; nucleoNivel = 0;
  bucleCampana(partida.token);
}

/* ---------------------------------------------------------------- interfaz */
let verRejilla = false, verFronteras = true, verNombres = true;
/* Quién está tomando el Núcleo (null: nadie). En la prueba se cambia con el botón; en el juego vendría del estado de la partida */
let nucleoDe = null;
const btnNucleo = document.getElementById("btnNucleo");
function pintarBotonNucleo() { btnNucleo.textContent = nucleoDe === null ? "Núcleo: libre" : `Núcleo: bando ${nucleoDe + 1}`; btnNucleo.classList.toggle("on", nucleoDe !== null); btnNucleo.style.borderColor = nucleoDe === null ? "" : COLORES_BANDO[nucleoDe % 8]; }
btnNucleo.addEventListener("click", () => { const n = mapa ? mapa.capitales.length : 2; nucleoDe = nucleoDe === null ? 0 : nucleoDe + 1 < n ? nucleoDe + 1 : null; pintarBotonNucleo(); if (rehacerNucleo) rehacerNucleo(); sucio = true; });
function alternar(que) {
  if (que === "rejilla") { verRejilla = !verRejilla; if (rejilla) rejilla.visible = verRejilla; document.getElementById("btnRejilla").classList.toggle("on", verRejilla); }
  if (que === "fronteras") { verFronteras = !verFronteras; if (fronteras) fronteras.visible = verFronteras; document.getElementById("btnFronteras").classList.toggle("on", verFronteras); }
  if (que === "tropas") { verTropas = !verTropas; tropas.forEach(u => { u.malla.visible = u.sombra.visible = verTropas; u.aro.visible = verTropas && !u.vuela; }); document.getElementById("btnTropas").classList.toggle("on", verTropas); }
  if (que === "nombres") { verNombres = !verNombres; document.getElementById("btnNombres").classList.toggle("on", verNombres); }
  sucio = true;
}
const q = new URLSearchParams(location.search);
const sel = (id, opciones, valor) => { const s = document.getElementById(id); s.innerHTML = opciones.map(([v, t]) => `<option value="${v}">${t}</option>`).join(""); s.value = valor; return s; };
const selTipo = sel("selTipo", Object.keys(D.TIPOS_FRACTURA).map(k => [k, D.TIPOS_FRACTURA[k].nombre]), q.get("tipo") || "reinos");
const selForma = sel("selForma", Object.keys(D.FORMAS_MAPA).map(k => [k, D.FORMAS_MAPA[k].nombre]), q.get("forma") || "sierras");
const selBandos = sel("selBandos", [2, 3, 4, 5, 6, 7, 8].map(n => [n, n]), q.get("bandos") || "3");
const selTam = sel("selTam", Object.keys(M.TAMANO_MAPA).map(k => [k, M.TAMANO_MAPA[k].nombre]), q.get("tam") || "normal");
let semilla = +(q.get("s") || 7);
function rehacer() {
  nucleoDe = null; nucleoNivel = 1; pintarBotonNucleo();
  const modo = document.getElementById("selModo").value;
  btnNucleo.style.display = modo === "partida" ? "none" : "";
  if (modo === "partida" && indiceFiguras && FMo && IAo) {
    history.replaceState(null, "", `?modo=partida&tipo=${selTipo.value}&forma=${selForma.value}&bandos=${selBandos.value}&tam=${selTam.value}&s=${semilla}`);
    nuevaPartida(); return;
  }
  if (partida) partida.token++; partida = null; pintarPartida();
  const op = { tipo: selTipo.value, forma: selTipo.value === "horizonte" ? "continente" : selForma.value, bandos: +selBandos.value, tamano: selTam.value, semilla };
  history.replaceState(null, "", `?modo=escena&tipo=${op.tipo}&forma=${op.forma}&bandos=${op.bandos}&tam=${op.tamano}&s=${semilla}`);
  construir(op);
  nucleoDe = 0; nucleoNivel = 1; pintarBotonNucleo(); if (rehacerNucleo) rehacerNucleo();     // la escena empieza con el bando 1 tomando el Núcleo
}
document.getElementById("selModo").value = q.get("modo") === "escena" ? "escena" : "partida";
[selTipo, selForma, selBandos, selTam, document.getElementById("selModo")].forEach(s => s.addEventListener("change", rehacer));
const btnPausa = document.getElementById("btnPausa"), btnSeguir = document.getElementById("btnSeguir");
btnPausa.addEventListener("click", () => { if (!partida) return; partida.pausa = !partida.pausa; btnPausa.textContent = partida.pausa ? "Seguir" : "Pausa"; btnPausa.classList.toggle("on", partida.pausa); });
/* La velocidad la elige el jugador: ×1, ×2 o ×4 (se recuerda) */
let velocidadElegida = [1, 2, 4].includes(+localStorage.getItem("fracturaMaquetaVelocidad")) ? +localStorage.getItem("fracturaMaquetaVelocidad") : 1;
function pintarVelocidad() { document.querySelectorAll("[data-vel]").forEach(b => { const on = +b.dataset.vel === velocidadElegida; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }); }
document.querySelectorAll("[data-vel]").forEach(b => b.addEventListener("click", () => { velocidadElegida = +b.dataset.vel; localStorage.setItem("fracturaMaquetaVelocidad", velocidadElegida); if (partida) partida.velocidad = velocidadElegida; pintarVelocidad(); }));
pintarVelocidad();
btnSeguir.addEventListener("click", () => { if (!partida) return; partida.seguir = !partida.seguir; btnSeguir.classList.toggle("on", partida.seguir); btnSeguir.textContent = partida.seguir ? "Cámara: sigue la acción" : "Cámara: libre"; });
document.getElementById("btnOtro").addEventListener("click", () => { semilla = 1 + Math.floor(Math.random() * 99999); rehacer(); });
document.getElementById("btnRejilla").addEventListener("click", () => alternar("rejilla"));
document.getElementById("btnFronteras").addEventListener("click", () => alternar("fronteras"));
document.getElementById("btnNombres").addEventListener("click", () => alternar("nombres"));
document.getElementById("btnTropas").addEventListener("click", () => alternar("tropas"));

/* ---------------------------------------------------------------- bucle: 60 fps moviéndose, 20 en reposo */
let sucio = true, tAnterior = performance.now(), tUltimo = 0, tReloj = 0, cuadros = 0, tFps = 0;
const fpsEl = document.getElementById("fps");
function bucle(t) {
  requestAnimationFrame(bucle);
  if (document.hidden || TAB.dormido) { tAnterior = t; return; }
  if (!mundo) { tAnterior = t; return; }        // el tablero espera a que el juego le dé la partida
  const dt = Math.min(0.1, (t - tAnterior) / 1000); tAnterior = t;
  teclado(dt);
  const mov = moverCamara(dt) || teclas.size > 0 || !!arrastre;
  if (mov) pedirMarca = true;
  const objetivo = mov || sucio ? 60 : 20;
  if (t - tUltimo < 1000 / objetivo - 2) return;
  const paso = (t - tUltimo) / 1000; tUltimo = t; tReloj += paso;
  animados.forEach(f => f(Math.min(0.1, paso), tReloj));
  animarResaltes(tReloj);
  if (EN_TABLERO && mov && TAB.ganchos.alMoverVista && t - TAB.ultimaVista > 150) { TAB.ultimaVista = t; try { TAB.ganchos.alMoverVista(); } catch (e) { /* nada */ } }
  if (pedirMarca && !mov) actualizarMarca();
  if (mov) marca.visible = false;
  if (temblor > 0) {
    colocarCamara(); temblor = Math.max(0, temblor - paso * 2.2);
    if (temblor > 0) { const a = temblor * 0.12; camara.position.x += (Math.random() - 0.5) * a; camara.position.y += (Math.random() - 0.5) * a; camara.position.z += (Math.random() - 0.5) * a; }
    sucio = true;
  }
  colocarNombres(); colocarFlotantes(); colocarPlacas(); colocarInsignias(); animarElementos(tReloj);
  renderer.render(escena, camara);
  sucio = false;
  cuadros++; if (t - tFps > 1000) { fpsEl.textContent = `${cuadros} fps`; cuadros = 0; tFps = t; }
}
addEventListener("resize", () => { ajustarTamano(); aplicarReserva(); });
ajustarTamano();
if (EN_TABLERO) {
  document.body.classList.add("tablero");
} else if (EN_JUEGO) {
  document.body.classList.add("en-juego");
  document.querySelector("#ajustes h1").textContent = "Vista 3D de la guerra";
  document.getElementById("btnVolver").addEventListener("click", () => PADRE.__cerrarVista3D && PADRE.__cerrarVista3D());
  addEventListener("keydown", e => { if (e.key === "Escape" && PADRE.__cerrarVista3D) PADRE.__cerrarVista3D(); });
  const est = PADRE.__fracturaEst();
  PADRE.__vista3dEscucha = escuchar;
  addEventListener("pagehide", () => { if (PADRE.__vista3dEscucha === escuchar) PADRE.__vista3dEscucha = null; });
  if (est) montarVista(est); else rehacer();
} else rehacer();
colocarCamara();
requestAnimationFrame(bucle);
/* Para medir: dibuja n fotogramas esperando a la gráfica y devuelve los milisegundos por fotograma */
function medir(n = 30) {
  const gl = renderer.getContext(), px = new Uint8Array(4), t0 = performance.now();
  for (let q = 0; q < n; q++) { cam.giro += 0.01; colocarCamara(); renderer.render(escena, camara); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
  return { ms: +((performance.now() - t0) / n).toFixed(1), tamano: [renderer.domElement.width, renderer.domElement.height], llamadas: renderer.info.render.calls, triangulos: renderer.info.render.triangles };
}
window.__maqueta = { get mundo() { return mundo; }, get fab() { return FAB; }, get colocar() { return t_colocar; }, cam, meta, medir, get mapa() { return mapa; }, get tropas() { return tropas; }, get partida() { return partida; } };
