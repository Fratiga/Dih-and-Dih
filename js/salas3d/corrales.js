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
    cesped: () => hacer("cesped", 64, 64, (k, w, h) => {
      ruido(k, w, h, "#4f7a3a", ["#5f8a44", "#436a32", "#6a9a4a", "#3a5c2c"], 700, 11);
      for (let i = 0; i < 30; i++) { k.fillStyle = "#7aaa52"; k.fillRect((i * 37) % 62, (i * 23) % 60, 1, 3); }
    }, [7, 4]),
    barro: () => hacer("barro", 64, 64, (k, w, h) => ruido(k, w, h, "#3f4a2c", ["#4a5634", "#343e24", "#5a5a34", "#2c3420"], 700, 23), [7, 4]),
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
      if (!cache.has("agua")) { const [lz, k] = c.lienzo(32, 32); const t = c.textura(lz, [6, 3]); cache.set("agua", { lz, k, t }); }
      return cache.get("agua");
    },
    lava: () => {
      if (!cache.has("lava")) { const [lz, k] = c.lienzo(32, 32); const t = c.textura(lz, [6, 2]); cache.set("lava", { lz, k, t }); }
      return cache.get("lava");
    },
    corazon: () => hacer("corazon", 9, 8, k => { k.fillStyle = "#ff7ac0"; [[1, 0, 3, 1], [5, 0, 3, 1], [0, 1, 9, 3], [1, 4, 7, 1], [2, 5, 5, 1], [3, 6, 3, 1], [4, 7, 1, 1]].forEach(([x, y, w, h]) => k.fillRect(x, y, w, h)); k.fillStyle = "#ffd0e8"; k.fillRect(1, 1, 2, 1); }),
    chispa: () => hacer("chispa", 7, 7, k => { k.fillStyle = "#fff1b0"; k.fillRect(3, 0, 1, 7); k.fillRect(0, 3, 7, 1); k.fillRect(2, 2, 3, 3); }),
    zeta: () => hacer("zeta", 8, 8, k => { k.fillStyle = "#cfe3ff"; k.fillRect(0, 0, 8, 2); k.fillRect(5, 2, 2, 2); k.fillRect(3, 4, 2, 2); k.fillRect(1, 6, 2, 1); k.fillRect(0, 6, 8, 2); })
  };
}

/* ---------------------------------------------------------------- el escenario: exterior (cielo y suelo) o cerrado (cascarón) */
const FASES_CIELO = { noche: ["#0b1030", "#1a2250", "#2a3060"], amanecer: ["#6b5b95", "#e88f6a", "#f6c177"], dia: ["#4f9ee6", "#8cc6ee", "#c8e6f8"], atardecer: ["#3b3a78", "#c9703a", "#f2a65a"] };
function exterior(c, suelo, colinas = "#3f6b44") {
  const { THREE } = c;
  // El suelo con su canto, como las salas
  const canto = c.L(c.T.piedra("#4a4250", 13, [7, 1]));
  const losa = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.45, 8.5), [canto, canto, c.L(suelo), canto, canto, canto]);
  losa.position.set(0, -0.225, (c.ZD + c.ZF) / 2); losa.receiveShadow = true; c.add(losa);
  // El cielo detrás, con la hora y el clima (se repinta cada pocos segundos)
  const [lz, k] = c.lienzo(48, 32), tex = c.textura(lz);
  const fondo = c.plano(26, 11, new THREE.MeshBasicMaterial({ map: tex }), 0, 4.2, c.ZF - 2.2);
  fondo.material.toneMapped = false;
  const pintar = t => {
    const st = window.Cielo ? window.Cielo.estado() : { fase: "dia", clima: "despejado", hora: 12 };
    const [a, m, b] = FASES_CIELO[st.fase];
    k.fillStyle = a; k.fillRect(0, 0, 48, 12); k.fillStyle = m; k.fillRect(0, 12, 48, 10); k.fillStyle = b; k.fillRect(0, 22, 48, 10);
    if (st.fase === "noche") { k.fillStyle = "#fff"; [[5, 3], [14, 6], [27, 2], [38, 5], [44, 9], [20, 9]].forEach(([x, y], i) => { if ((Math.floor(t) + i) % 4) k.fillRect(x, y, 1, 1); }); }
    const nubes = { nublado: 4, lluvia: 4, tormenta: 5, niebla: 3, nieve: 4 }[st.clima] || 1;
    for (let i = 0; i < nubes; i++) { const x = Math.round((i * 15 + t * 0.4) % 60) - 10; k.fillStyle = st.clima === "tormenta" ? "#4a4f62" : st.fase === "noche" ? "#3b4468" : "#eef2fa"; k.fillRect(x, 4 + i * 4, 10, 2); k.fillRect(x + 2, 3 + i * 4, 5, 1); }
    tex.needsUpdate = true;
  };
  pintar(0);
  let desde = 0;
  c.animar((dt, t) => { if (t - desde > 1.5) { desde = t; pintar(t); } });
  // Colinas lejanas
  [[-6, 9, 2.6], [1, 11, 2.0], [8, 9, 2.4]].forEach(([x, w, h], i) => {
    const col = new THREE.Color(colinas).multiplyScalar(i % 2 ? 1.25 : 1.05);
    const m = new THREE.Mesh(new THREE.CircleGeometry(w / 2, 10, 0, Math.PI), new THREE.MeshBasicMaterial({ color: col, toneMapped: false }));
    m.scale.y = h / (w / 2); m.position.set(x, 0, c.ZF - 1.6); c.add(m);
  });
  c.foco(0xfff0d0, 38, 16, 0.9, 1.5, 8, 2.5, 0, 0, -0.5, true);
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
  exterior(c, tx.cesped());
  c.luzAmbiente(1.5, 0xa8c8e8, 0x4a5a34);
  // La jaula: arcos y barrotes (los del fondo, detrás de los riscos)
  const hierro = c.color(0x8d8d99);
  [-2.5, 0, 2.5].forEach(z => { const a = new THREE.Mesh(new THREE.TorusGeometry(6.6, 0.06, 4, 24, Math.PI), hierro); a.position.set(0, 0, z - 1); a.scale.y = 0.75; c.add(a); });
  for (let i = 0; i <= 12; i++) { const x = -6.6 + i * 1.1; const h = Math.sqrt(Math.max(0, 6.6 * 6.6 - x * x)) * 0.75; c.caja3(0.04, h, 0.04, hierro, x, 0, -4.55, null, false); }
  c.caja3(13.4, 0.08, 0.08, hierro, 0, 0.02, -4.55, null, false);
  // Los riscos del fondo: la sección de las aves excepcionales (un pico alto en el centro, cornisas a los lados)
  const piedra = c.L(c.T.piedra("#8a8494", 17, [3, 1])), musgo = c.color(0x5f8a44);
  [[0.1, 1.4, 3.6, 1.3, -3.85], [-4.4, 0.5, 3.4, 1.5, -3.5], [4.4, 0.5, 3.4, 1.5, -3.5]].forEach(([x, h, w, d, z]) => {
    c.caja3(w, h, d, piedra, x, 0, z); c.caja3(w - 0.1, 0.05, d - 0.1, musgo, x, h, z, null, false);
    roca(c, x - w / 2 + 0.1, z + d / 2 - 0.1, 0.32, 0x7a7484); roca(c, x + w / 2 - 0.15, z + d / 2, 0.26, 0x7a7484);
  });
  c.caja3(1.0, 0.95, 1.0, piedra, -2.3, 0, -3.7); c.caja3(1.0, 0.95, 1.0, piedra, 2.5, 0, -3.7);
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
  exterior(c, tx.cesped(), "#2f5a34");
  c.luzAmbiente(1.45, 0xa8c8a8, 0x4a5a34);
  // Árboles al fondo y a los lados, fuera del cercado
  [[-6.4, -4.5, 3.6], [-4.6, -4.7, 3.0], [-2.2, -4.8, 3.4], [0.6, -4.7, 3.1], [3.0, -4.8, 3.6], [5.2, -4.6, 3.2], [-6.5, -1.4, 2.8], [6.5, -1.2, 2.9], [-6.6, 2.4, 2.4], [6.4, 2.6, 2.5]]
    .forEach(([x, z, h], i) => arbol(c, x, z, h, i % 3 ? 0x2f5a34 : 0x3a6a3a));
  // El cercado grande del fondo: la sección de las bestias excepcionales, con su valla baja
  const valla = c.color(0x7a5a3a);
  for (let x = -5.8; x <= 5.81; x += 0.9) c.caja3(0.1, 0.62, 0.1, valla, x, 0, -2.55);
  c.caja3(11.7, 0.07, 0.06, valla, 0, 0.5, -2.55, null, false); c.caja3(11.7, 0.07, 0.06, valla, 0, 0.25, -2.55, null, false);
  c.plano(11.6, 1.9, c.L(c.T.tierra([4, 1])), 0, 0.012, -3.55, 0, -Math.PI / 2);
  cartel(c, "EL CERCADO", -0.2, -2.45, 0.95);
  // Tocón, senda y matas en la parte libre
  c.cilindro(0.42, 0.48, 0.45, 10, c.color(0x6b4a2f), 1.6, 0, 1.4); c.cilindro(0.4, 0.4, 0.02, 10, c.color(0xc9a06a), 1.6, 0.45, 1.4);
  c.plano(1.2, 5, c.L(c.T.tierra([1, 3])), -0.2, 0.013, 0.6, 0.15, -Math.PI / 2);
  [[-1.8, 2.6], [3.8, 2.7], [-4.8, 1.6]].forEach(([x, z]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 7, 5), c.color(0x3f7a3a)); m.position.set(x, 0.3, z); m.scale.y = 0.65; m.castShadow = true; c.add(m); });
  roca(c, 4.6, -1.6, 0.45); roca(c, -5.4, 2.9, 0.35);
  // Hojas que caen
  const hojas = [0, 1, 2, 3, 4].map(i => c.plano(0.12, 0.09, c.basica(i % 2 ? 0xc9a14a : 0xb6553a), -4 + i * 2, 3, -1.5 + i * 0.5));
  c.animar((dt, t) => { hojas.forEach((m, i) => { const u = ((t * 0.12 + i * 0.21) % 1); m.position.y = 3.4 - u * 3.3; m.position.x = -4 + i * 2 + Math.sin(t * 0.8 + i) * 0.5; m.rotation.z = t * 2 + i; }); });
  nido(c, -0.2, 1.0, 0.6);
  criaturas(c, "bosque", {
    area: [-6.0, 6.0, -1.9, 3.0], evitar: [[1.6, 1.4, 0.75], [-1.8, 2.6, 0.6], [3.8, 2.7, 0.6], [-4.8, 1.6, 0.6], [4.6, -1.6, 0.6], [-5.4, 2.9, 0.5], [-0.2, 1.0, 1.2], [-6.5, -1.4, 0.7], [6.5, -1.2, 0.7], [-6.6, 2.4, 0.6], [6.4, 2.6, 0.6], [-0.2, -2.3, 0.8]],
    pareja: [{ x: -1.0, z: 1.0 }, { x: 0.6, z: 1.0 }],
    seccion: [{ carta: "behemoth", x: 0.0, z: -3.75 }, { carta: "guillotina", x: -3.7, z: -3.4 }, { carta: "manticora", x: 3.9, z: -3.5, ancho: 3.3 }],
    cama: (x, y, z, r) => c.cilindro(r, r * 0.85, 0.08, 12, c.L(tx.paja()), x, y, z)
  });
}

/* ================================================================= MADRIGUERA: cámaras de tierra, túneles, raíces y setas que brillan */
function madriguera(c) {
  const tx = texturas(c), { THREE } = c;
  c.cascaron({ pared: tx.tierraPared(), repPared: [6, 2], suelo: tx.tierra(), zocalo: null, postes: [], viga: c.color(0x3a2a1e), tapa: 0x120c0a });
  c.luzAmbiente(1.75, 0xb08a70, 0x4a3424);
  c.fondo(0x050304);
  // Bocas de túnel en las paredes
  [[-4.2, 1.0, c.ZF + 0.02, 0], [2.6, 1.6, c.ZF + 0.02, 0], [5.4, 0.7, c.ZF + 0.02, 0]].forEach(([x, y, z, ry], i) => {
    const boca = new THREE.Mesh(new THREE.CircleGeometry(0.75 - i * 0.12, 14), c.basica(0x0a0604)); boca.position.set(x, y, z + 0.01); boca.scale.y = 0.8; c.add(boca);
    const borde = new THREE.Mesh(new THREE.RingGeometry(0.75 - i * 0.12, 0.92 - i * 0.12, 14), c.color(0x4a3426)); borde.position.set(x, y, z + 0.005); borde.scale.y = 0.8; c.add(borde);
  });
  // Raíces que cuelgan del techo y setas que brillan
  for (let i = 0; i < 9; i++) { const r = c.caja3(0.05, 0.6 + (i % 3) * 0.4, 0.05, c.color(0x6b4a2f), -5.5 + i * 1.4, 0, c.ZF + 0.4 + (i % 4) * 0.5, null, false); r.position.y = 4.1 - r.geometry.parameters.height / 2; }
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
  exterior(c, tx.barro(), "#2c4a34");
  c.luzAmbiente(1.35, 0x8aa8a0, 0x2c3a24);
  // La poza honda del fondo: la sección de los monstruos de agua (el kraken y el leviatán asoman; la hidra, en la orilla)
  const ag = tx.agua();
  c.plano(8.6, 2.6, new THREE.MeshLambertMaterial({ map: ag.t, transparent: true, opacity: 0.9 }), 2.0, 0.03, -3.6, 0, -Math.PI / 2);
  c.animar((dt, t) => {
    const k = ag.k; k.fillStyle = "#24484c"; k.fillRect(0, 0, 32, 32);
    k.fillStyle = "#3f7a72"; for (let i = 0; i < 10; i++) k.fillRect(Math.floor((i * 7 + t * 2) % 32), (i * 3) % 32, 4, 1);
    k.fillStyle = "#5a9a8a"; for (let i = 0; i < 4; i++) k.fillRect(Math.floor((i * 11 + t * 3) % 32), (i * 8 + 2) % 32, 2, 1);
    ag.t.needsUpdate = true;
  });
  [-2.25, 6.25].forEach(x => roca(c, x, -2.4, 0.35, 0x4a5a4a));
  cartel(c, "LA POZA HONDA", 2.0, -2.2, 0.85);
  // Una charca pequeña delante, nenúfares, juncos que se mecen, el muelle viejo y un árbol seco
  c.plano(2.6, 1.4, new THREE.MeshLambertMaterial({ map: ag.t, transparent: true, opacity: 0.85 }), -2.4, 0.03, 0.4, 0, -Math.PI / 2);
  [[-3.2, 0.2], [-1.8, 0.6], [1.0, -3.0], [3.2, -3.4], [5.2, -3.0]].forEach(([x, z], i) => { c.cilindro(0.28, 0.28, 0.02, 10, c.color(0x3f7a3a), x, 0.04, z, null, Math.PI * 1.8); if (i % 2) c.cilindro(0.06, 0.06, 0.06, 6, c.color(0xff9ac0), x + 0.1, 0.06, z); });
  const juncos = [];
  for (let i = 0; i < 18; i++) { const x = (i < 9 ? -6.0 : 6.0) + (i % 3) * 0.25 - 0.25, z = -1.6 + Math.floor((i % 9) / 3) * 0.9; const j = c.caja3(0.04, 1.1 + (i % 3) * 0.3, 0.04, c.color(0x6a8a3a), x, 0, z, null, false); juncos.push(j); }
  c.animar((dt, t) => juncos.forEach((j, i) => { j.rotation.z = c.reducido ? 0 : Math.sin(t * 1.2 + i) * 0.08; }));
  [[3.4, 1.6], [4.4, 1.6], [5.4, 1.6]].forEach(([x, z]) => c.caja3(0.9, 0.08, 1.2, c.L(c.T.madera("#5a4a36", 72)), x, 0.3, z));
  [[3.0, 1.1], [5.8, 1.1], [3.0, 2.1], [5.8, 2.1]].forEach(([x, z]) => c.caja3(0.1, 0.42, 0.1, c.color(0x3a2a1e), x, 0, z));
  c.cilindro(0.14, 0.22, 2.6, 6, c.color(0x4a3a2a), -5.8, 0, 2.4);
  [0.7, -0.6].forEach((r, i) => { const rama = c.caja3(0.06, 0.9, 0.06, c.color(0x4a3a2a), -5.8, 1.6 + i * 0.4, 2.4); rama.rotation.z = r; });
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
  c.cascaron({ pared: tx.hielo(), repPared: [6, 2], suelo: tx.nieve(), zocalo: null, postes: [], viga: c.color(0x6a8aa8), tapa: 0x1a2430 });
  c.luzAmbiente(1.6, 0xb8d8f0, 0x6a8aa0);
  c.fondo(0x060a12);
  // Estalactitas colgando del borde de arriba
  for (let i = 0; i < 16; i++) { const h = 0.5 + ((i * 7) % 5) * 0.18; const e = new THREE.Mesh(new THREE.ConeGeometry(0.12 + (i % 3) * 0.04, h, 5), c.color(0xc8e4f4)); e.rotation.x = Math.PI; e.position.set(-6.6 + i * 0.88, 4.2 - h / 2, c.ZF + 0.3 + (i % 3) * 0.3); c.add(e); }
  // Cristales que brillan
  const cristales = [[-5.4, -3.4, 1.0], [-4.8, -3.0, 0.7], [5.0, -3.2, 1.2], [5.6, -2.6, 0.8], [-6.0, 1.8, 0.8], [6.0, 2.0, 0.9]].map(([x, z, h], i) => {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), new THREE.MeshLambertMaterial({ color: 0x8fd8ff, emissive: 0x3a8ab8, emissiveIntensity: 0.6, transparent: true, opacity: 0.9 }));
    m.scale.set(0.6, h * 1.6, 0.6); m.position.set(x, h * 0.45, z); m.rotation.y = i; c.add(m); return m;
  });
  c.animar((dt, t) => cristales.forEach((m, i) => { m.material.emissiveIntensity = c.reducido ? 0.6 : 0.45 + Math.sin(t * 2 + i) * 0.25; }));
  c.puntual(0x8fd8ff, 6, 6, -5, 1.5, -2.6); c.puntual(0x8fd8ff, 6, 6, 5.2, 1.5, -2.4);
  // El refugio del fondo: la sección de los gelifantes, sobre un banco de nieve; el estanque helado delante
  c.caja3(9.4, 0.22, 1.9, c.L(tx.nieve()), 0, 0, -3.55);
  cartel(c, "EL REFUGIO", -5.3, -2.5, 0.9);
  c.plano(3.2, 1.6, new THREE.MeshLambertMaterial({ color: 0xa8d8f0, emissive: 0x2a4a5a, emissiveIntensity: 0.3 }), 2.6, 0.02, -0.6, 0, -Math.PI / 2);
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
  c.cascaron({ pared: tx.roca(), repPared: [6, 2], suelo: tx.ceniza(), zocalo: null, postes: [], viga: c.color(0x2a2022), tapa: 0x0e0a0a });
  c.luzAmbiente(1.7, 0xb07a68, 0x5a2a1a);
  c.fondo(0x060303);
  // El río de lava que cruza por detrás
  const lv = tx.lava();
  c.plano(14, 0.9, new THREE.MeshBasicMaterial({ map: lv.t, toneMapped: false }), 0, 0.03, -2.4, 0, -Math.PI / 2);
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
  c.caja3(13.6, 0.4, 1.7, peña, 0, 0, -3.75); c.caja3(2.4, 0.55, 1.4, peña, 0.2, 0.4, -3.85);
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
