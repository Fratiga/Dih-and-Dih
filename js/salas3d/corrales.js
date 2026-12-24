/* =============================================================================
   LOS CORRALES EN 2.5D (los monta js/salas3d/motor.js desde corrales.html)
   Seis biomas como maquetas, uno por corral: aviario, bosque, madriguera, ciénaga, cámara de hielo y cubil. Los de exterior tienen
   el cielo de la hora y el clima detrás; los cerrados, sus paredes de tierra, hielo o roca.
   Las criaturas son sprites (assets/criaturas/<id>.png) en sitios fijos de cada bioma: encendidas las que tienes, con un pulso las
   que están listas para criar y en sombra las que aún no. Con una cría en marcha se ve la pareja junto al nido y lo que pasa en cada
   fase: corazones, huevo, la cría y chispas cuando está lista. Si el corral descansa, se ven las «zzz».
   Datos que le pasa js/corrales.js con api.datos(): { habitat, especies: [{ carta, estado: "lista"|"tengo"|"no", titulo }],
   cria: { carta, fase (0-3), titulo } | null, descanso }.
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
function criaturas(c, habitat, SITIOS, PAREJA, alturaBase = 1.1) {
  const { THREE } = c, tx = texturas(c);
  const capa = c.grupo(0, 0, 0);
  let vivas = [];          // { raiz, malla, sombra, tipo, fase, x, y, z, s }
  const sombraMat = new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.32, depthWrite: false });
  // El PNG de cada criatura; si falta, el genérico (assets/criaturas/README.md)
  const cargador = new THREE.TextureLoader(), texs = criaturas.texs || (criaturas.texs = new Map());
  const textura = (carta, mat) => {
    const url = c.base + "assets/criaturas/" + encodeURIComponent(carta) + ".png";
    if (texs.has(url)) return texs.get(url);
    const t = cargador.load(url, undefined, undefined, () => { const g = textura("generica"); texs.set(url, g); mat.map = g; mat.needsUpdate = true; });
    t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    texs.set(url, t); return t;
  };
  const bicho = (carta, p, i, estado, titulo, volteo, escala = 1) => {
    const alto = alturaBase * (p.s || 1) * escala;
    const g = c.grupo(p.x, p.y || 0, p.z, null);
    const tinte = estado === "no" ? 0x24202c : 0xf4e8dc;
    const mat = new THREE.MeshBasicMaterial({ alphaTest: 0.5, side: THREE.DoubleSide, color: tinte, toneMapped: false });
    mat.map = textura(carta, mat);
    const malla = new THREE.Mesh(new THREE.PlaneGeometry(alto, alto), mat);
    malla.position.y = alto / 2; if (volteo) malla.scale.x = -1;
    g.add(malla);
    if (!(p.y > 0.05)) {
      const s = new THREE.Mesh(new THREE.CircleGeometry(alto * 0.3, 12), sombraMat); s.userData.compartido = true;
      s.rotation.x = -Math.PI / 2; s.scale.y = 0.5; s.position.y = 0.015 - (p.y || 0); g.add(s);
    }
    c.zona(g, null, titulo);
    capa.add(g);
    vivas.push({ raiz: g, malla, estado, f: i * 0.9, x: p.x, y: p.y || 0, z: p.z, alto });
    return g;
  };
  const efecto = (tex, w, x, y, z, tipo, f) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * tex.image.height / tex.image.width), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.4, toneMapped: false, depthWrite: false }));
    m.position.set(x, y, z); m.renderOrder = 5; capa.add(m);
    vivas.push({ raiz: m, efecto: tipo, f, x, y, z });
  };
  const mira = o => { o.rotation.y = Math.atan2(-o.position.x, 15.4 - o.position.z); };     // mirando a la cámara
  c.alDatos(d => {
    if (d.habitat !== habitat) return;
    vivas.forEach(v => c.soltar(v.raiz)); vivas = [];
    if (d.cria) {
      const a = PAREJA[0], b = PAREJA[1], mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
      bicho(d.cria.carta, a, 0, "tengo", d.cria.titulo, false); bicho(d.cria.carta, b, 1, "tengo", d.cria.titulo, true);
      if (d.cria.fase === 0) [-0.3, 0, 0.3].forEach((dx, k) => efecto(tx.corazon(), 0.32, mx + dx, 1.6, mz, "corazon", k * 0.8));
      else if (d.cria.fase === 1) {
        const huevo = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), c.color(0xf2ead2));
        huevo.scale.y = 1.3; huevo.position.set(mx, 0.3, mz); huevo.castShadow = true; capa.add(huevo);
        vivas.push({ raiz: huevo, efecto: "huevo", f: 0, x: mx, y: 0.3, z: mz });
      } else {
        bicho(d.cria.carta, { x: mx, y: 0, z: mz + 0.25, s: (PAREJA[0].s || 1) * (d.cria.fase === 3 ? 0.62 : 0.5) }, 2, "tengo", "Cría: " + d.cria.titulo, false);
        if (d.cria.fase === 3) [-0.5, -0.17, 0.17, 0.5].forEach((dx, k) => efecto(tx.chispa(), 0.18, mx + dx, 1.5, mz, "chispa", k * 0.5));
      }
    } else {
      (d.especies || []).slice(0, SITIOS.length).forEach((e, i) => bicho(e.carta, SITIOS[i], i, e.estado, e.titulo, i % 2 === 1));
      if (d.descanso && SITIOS[0]) [0, 1, 2].forEach(k => efecto(tx.zeta(), 0.16 + k * 0.05, SITIOS[0].x + 0.3 + k * 0.18, (SITIOS[0].y || 0) + 1.3 + k * 0.25, SITIOS[0].z, "zeta", k * 0.7));
    }
  });
  c.animar((dt, t) => {
    for (const v of vivas) {
      if (v.efecto === "corazon") { const u = ((t + v.f) % 2.4) / 2.4; v.raiz.position.y = v.y + u * 0.9; v.raiz.material.opacity = 1 - u; v.raiz.material.transparent = true; v.raiz.material.alphaTest = 0.05; mira(v.raiz); continue; }
      if (v.efecto === "chispa") { v.raiz.visible = ((t * 2 + v.f) % 1) < 0.6; mira(v.raiz); continue; }
      if (v.efecto === "zeta") { const u = ((t + v.f) % 3) / 3; v.raiz.position.y = v.y + u * 0.6; v.raiz.position.x = v.x + Math.sin(t + v.f) * 0.08; mira(v.raiz); continue; }
      if (v.efecto === "huevo") { v.raiz.rotation.z = c.reducido ? 0 : Math.sin(t * 3) * 0.12; continue; }
      mira(v.raiz);
      if (c.reducido) continue;
      const rebote = v.estado === "lista" ? Math.max(0, Math.sin((t + v.f) * 3)) * 0.06 : 0;
      v.raiz.position.y = v.y + rebote;
      v.malla.scale.y = 1 + Math.sin((t + v.f) * 2.4) * 0.02;
      if (v.estado === "lista") v.malla.material.color.setScalar(0.95 + Math.sin((t + v.f) * 3) * 0.05);
    }
  });
  return capa;
}

/* ================================================================= AVIARIO: jaula de hierro abierta al cielo, perchas y nido */
function aviario(c) {
  const tx = texturas(c), { THREE } = c;
  exterior(c, tx.cesped());
  c.luzAmbiente(1.5, 0xa8c8e8, 0x4a5a34);
  // La jaula: arcos y barrotes
  const hierro = c.color(0x8d8d99);
  [-2.5, 0, 2.5].forEach((z, i) => { const a = new THREE.Mesh(new THREE.TorusGeometry(6.6, 0.06, 4, 24, Math.PI), hierro); a.position.set(0, 0, z - 1); a.scale.y = 0.75; c.add(a); });
  for (let i = 0; i <= 12; i++) { const x = -6.6 + i * 1.1; const h = Math.sqrt(Math.max(0, 6.6 * 6.6 - x * x)) * 0.75; c.caja3(0.04, h, 0.04, hierro, x, 0, -3.5, null, false); }
  c.caja3(13.4, 0.08, 0.08, hierro, 0, 0.02, -3.5, null, false);
  // Perchas a distintas alturas
  const madera = c.color(0x6b4a2f);
  [[-4.2, 1.9, -2.2, 2.4], [0.2, 2.9, -2.8, 2.6], [3.9, 2.2, -1.8, 2.2], [-1.8, 1.2, -0.6, 2.0]].forEach(([x, y, z, w]) => {
    const p = c.caja3(w, 0.1, 0.1, madera, x, y, z); p.castShadow = true;
    c.caja3(0.1, y, 0.1, madera, x - w / 2 + 0.1, 0, z); c.caja3(0.1, y, 0.1, madera, x + w / 2 - 0.1, 0, z);
  });
  // Comederos y el nido de paja delante
  [[-5.4, 1.2], [5.3, 0.4]].forEach(([x, z]) => { c.caja3(0.6, 0.3, 0.35, c.L(c.T.madera("#7a5030", 71)), x, 0, z); c.caja3(0.5, 0.06, 0.25, c.color(0xd4b24a), x, 0.3, z, null, false); });
  nido(c, 0.3, 1.6, 0.6);
  // Plumas que caen
  const plumas = [0, 1, 2, 3].map(i => { const m = c.plano(0.08, 0.16, c.basica(0xf2ead2), -3 + i * 2, 3, -1 + i * 0.6); m.userData.compartido = false; return m; });
  c.animar((dt, t) => { plumas.forEach((m, i) => { const u = ((t * 0.15 + i * 0.27) % 1); m.position.y = 3.6 - u * 3.5; m.position.x = -3 + i * 2 + Math.sin(t + i) * 0.3; m.rotation.z = Math.sin(t * 2 + i); }); });
  criaturas(c, "aviario", [
    { x: -4.6, y: 2.0, z: -2.2, s: 0.8 }, { x: -3.6, y: 2.0, z: -2.2, s: 0.8 }, { x: -0.3, y: 3.0, z: -2.8, s: 0.8 }, { x: 0.8, y: 3.0, z: -2.8, s: 0.8 },
    { x: 3.5, y: 2.3, z: -1.8, s: 0.85 }, { x: 4.4, y: 2.3, z: -1.8, s: 0.85 }, { x: -2.2, y: 1.3, z: -0.6, s: 0.9 }, { x: -1.3, y: 1.3, z: -0.6, s: 0.9 },
    { x: -4.0, y: 0, z: 1.8, s: 1.1 }, { x: 4.2, y: 0, z: 1.7, s: 1.1 }
  ], [{ x: -0.5, y: 0, z: 1.5, s: 1.1 }, { x: 1.1, y: 0, z: 1.5, s: 1.1 }]);
}

/* ================================================================= BOSQUE: un claro con árboles, refugio de ramas y tocón */
function bosque(c) {
  const tx = texturas(c), { THREE } = c;
  exterior(c, tx.cesped(), "#2f5a34");
  c.luzAmbiente(1.45, 0xa8c8a8, 0x4a5a34);
  [[-6.2, -3.6, 3.6], [-4.4, -4.1, 3.0], [-1.6, -4.3, 3.4], [1.4, -4.0, 3.1], [4.2, -4.2, 3.6], [6.3, -3.4, 3.2], [-6.4, -0.8, 2.8], [6.5, 0.2, 2.9], [-6.6, 2.4, 2.4], [6.4, 2.6, 2.5]]
    .forEach(([x, z, h], i) => arbol(c, x, z, h, i % 3 ? 0x2f5a34 : 0x3a6a3a));
  // Refugio de ramas, tocón y senda
  const ramas = c.color(0x6b4a2f);
  [-0.6, -0.2, 0.2, 0.6].forEach((dx, i) => { const r = c.caja3(0.08, 1.9, 0.08, ramas, -3.2 + dx, 0, -1.6); r.rotation.x = 0.55; r.position.z = -1.2; });
  c.caja3(1.6, 0.06, 0.06, ramas, -3.2, 1.55, -2.0, null, false);
  c.cilindro(0.42, 0.48, 0.45, 10, c.color(0x6b4a2f), 1.2, 0, 1.1); c.cilindro(0.4, 0.4, 0.02, 10, c.color(0xc9a06a), 1.2, 0.45, 1.1);
  c.plano(1.4, 8, c.L(c.T.tierra([1, 5])), 0.2, 0.013, -0.5, 0.15, -Math.PI / 2);
  [[-1.5, 2.2], [3.5, 2.6], [-4.6, 1.4]].forEach(([x, z]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 7, 5), c.color(0x3f7a3a)); m.position.set(x, 0.3, z); m.scale.y = 0.65; m.castShadow = true; c.add(m); });
  roca(c, 3.2, -1.4, 0.5); roca(c, -5.2, 2.8, 0.35);
  // Hojas que caen y luciérnagas de noche
  const hojas = [0, 1, 2, 3, 4].map(i => c.plano(0.12, 0.09, c.basica(i % 2 ? 0xc9a14a : 0xb6553a), -4 + i * 2, 3, -1.5 + i * 0.5));
  c.animar((dt, t) => { hojas.forEach((m, i) => { const u = ((t * 0.12 + i * 0.21) % 1); m.position.y = 3.4 - u * 3.3; m.position.x = -4 + i * 2 + Math.sin(t * 0.8 + i) * 0.5; m.rotation.z = t * 2 + i; }); });
  criaturas(c, "bosque", [
    { x: -5.0, y: 0, z: -1.8, s: 1 }, { x: -2.2, y: 0, z: -2.4, s: 0.95 }, { x: 0.4, y: 0, z: -2.6, s: 1 }, { x: 2.8, y: 0, z: -2.2, s: 0.95 }, { x: 5.0, y: 0, z: -1.6, s: 1 },
    { x: -4.4, y: 0, z: 0.6, s: 1.1 }, { x: 4.6, y: 0, z: 0.8, s: 1.1 }, { x: -2.4, y: 0, z: 1.8, s: 1.15 }, { x: 3.0, y: 0, z: 2.2, s: 1.15 }, { x: 1.2, y: 0.45, z: 1.1, s: 0.85 }
  ], [{ x: -0.8, y: 0, z: 0.3, s: 1.2 }, { x: 0.8, y: 0, z: 0.3, s: 1.2 }], 1.25);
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
  criaturas(c, "madriguera", [
    { x: -4.2, y: 0, z: -2.6, s: 0.9 }, { x: -1.0, y: 0, z: -3.2, s: 0.85 }, { x: 2.6, y: 0, z: -3.0, s: 0.85 }, { x: 5.0, y: 0, z: -2.2, s: 0.9 },
    { x: -4.6, y: 0, z: 0.8, s: 1 }, { x: 4.4, y: 0, z: 0.4, s: 1 }, { x: -2.2, y: 0, z: 2.2, s: 1.05 }, { x: 2.4, y: 0, z: 2.4, s: 1.05 }
  ], [{ x: -0.75, y: 0, z: 0.5, s: 1.1 }, { x: 0.75, y: 0, z: 0.5, s: 1.1 }]);
}

/* ================================================================= CIÉNAGA: agua turbia, nenúfares, juncos, muelle y niebla */
function pantano(c) {
  const tx = texturas(c), { THREE } = c;
  exterior(c, tx.barro(), "#2c4a34");
  c.luzAmbiente(1.35, 0x8aa8a0, 0x2c3a24);
  // El agua: una charca que ondula
  const ag = tx.agua();
  const agua = c.plano(9, 4.2, new THREE.MeshLambertMaterial({ map: ag.t, transparent: true, opacity: 0.86 }), 0.4, 0.03, -1.4, 0, -Math.PI / 2);
  c.animar((dt, t) => {
    const k = ag.k; k.fillStyle = "#2f5a5a"; k.fillRect(0, 0, 32, 32);
    k.fillStyle = "#3f7a72"; for (let i = 0; i < 10; i++) k.fillRect(Math.floor((i * 7 + t * 2) % 32), (i * 3) % 32, 4, 1);
    k.fillStyle = "#5a9a8a"; for (let i = 0; i < 4; i++) k.fillRect(Math.floor((i * 11 + t * 3) % 32), (i * 8 + 2) % 32, 2, 1);
    ag.t.needsUpdate = true;
  });
  // Nenúfares, juncos que se mecen, el muelle viejo y un árbol seco
  [[-2.4, -2.0], [1.0, -0.6], [3.2, -2.4], [-0.6, -2.8], [2.0, -1.8]].forEach(([x, z], i) => { const n = c.cilindro(0.28, 0.28, 0.02, 10, c.color(0x3f7a3a), x, 0.04, z, null, Math.PI * 1.8); if (i % 2) c.cilindro(0.06, 0.06, 0.06, 6, c.color(0xff9ac0), x + 0.1, 0.06, z); });
  const juncos = [];
  for (let i = 0; i < 18; i++) { const x = (i < 9 ? -4.8 : 4.6) + (i % 3) * 0.25 - 0.25, z = -3.2 + Math.floor((i % 9) / 3) * 1.1; const j = c.caja3(0.04, 1.1 + (i % 3) * 0.3, 0.04, c.color(0x6a8a3a), x, 0, z, null, false); juncos.push(j); }
  c.animar((dt, t) => juncos.forEach((j, i) => { j.rotation.z = c.reducido ? 0 : Math.sin(t * 1.2 + i) * 0.08; }));
  [[3.4, 1.0], [4.4, 1.0], [5.4, 1.0]].forEach(([x, z]) => c.caja3(0.9, 0.08, 1.2, c.L(c.T.madera("#5a4a36", 72)), x, 0.3, z));
  [[3.0, 0.5], [5.8, 0.5], [3.0, 1.5], [5.8, 1.5]].forEach(([x, z]) => c.caja3(0.1, 0.42, 0.1, c.color(0x3a2a1e), x, 0, z));
  const seco = c.cilindro(0.14, 0.22, 2.6, 6, c.color(0x4a3a2a), -5.6, 0, 1.6);
  [0.7, -0.6].forEach((r, i) => { const rama = c.caja3(0.06, 0.9, 0.06, c.color(0x4a3a2a), -5.6, 1.6 + i * 0.4, 1.6); rama.rotation.z = r; });
  // Niebla y luciérnagas
  const niebla = [0, 1].map(i => { const m = c.plano(10, 1.1, new THREE.MeshBasicMaterial({ color: 0xd5dae4, transparent: true, opacity: 0.12, depthWrite: false }), 0, 0.45 + i * 0.5, -0.8 - i * 1.2); m.renderOrder = 6; return m; });
  c.animar((dt, t) => niebla.forEach((m, i) => { m.position.x = Math.sin(t * 0.1 + i * 2) * 1.2; }));
  criaturas(c, "pantano", [
    { x: -3.6, y: 0, z: 0.6, s: 1 }, { x: -1.6, y: 0.03, z: -2.2, s: 0.9 }, { x: 1.4, y: 0.03, z: -2.8, s: 0.9 }, { x: 3.0, y: 0.03, z: -1.2, s: 0.95 },
    { x: 4.4, y: 0.34, z: 1.0, s: 1 }, { x: -4.8, y: 0, z: 2.6, s: 1.1 }, { x: 1.8, y: 0, z: 2.6, s: 1.1 }, { x: -2.0, y: 0, z: 2.0, s: 1.05 }
  ], [{ x: -0.9, y: 0, z: 1.6, s: 1.15 }, { x: 0.7, y: 0, z: 1.6, s: 1.15 }]);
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
  // El estanque helado y montones de nieve
  const est = c.plano(3.6, 2.2, new THREE.MeshLambertMaterial({ color: 0xa8d8f0, emissive: 0x2a4a5a, emissiveIntensity: 0.3 }), 0, 0.02, -1.2, 0, -Math.PI / 2);
  [[-3.4, 1.4, 0.7], [3.8, 1.8, 0.6], [-1.2, 2.8, 0.45]].forEach(([x, z, r]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 5), c.L(tx.nieve())); m.position.set(x, r * 0.25, z); m.scale.y = 0.55; c.add(m); });
  nido(c, 0, 1.3, 0.6, 0xd8e8f4);
  // Nieve fina que cae y un haz de luz
  const copos = [];
  for (let i = 0; i < 20; i++) copos.push(c.plano(0.05, 0.05, c.basica(0xffffff), -6 + (i * 0.63) % 12, 3, -3 + (i * 0.37) % 6));
  c.animar((dt, t) => copos.forEach((m, i) => { const u = ((t * 0.1 + i * 0.137) % 1); m.position.y = 3.9 - u * 3.9; m.position.x = -6 + (i * 0.63) % 12 + Math.sin(t + i) * 0.2; }));
  c.foco(0xe0f0ff, 32, 12, 0.6, 0.5, 4.3, -1.2, 0, 0, -0.6, true);
  criaturas(c, "glaciar", [
    { x: -3.8, y: 0, z: -2.4, s: 1 }, { x: -1.4, y: 0, z: -3.2, s: 0.9 }, { x: 1.6, y: 0, z: -3.2, s: 0.9 }, { x: 3.8, y: 0, z: -2.2, s: 1 },
    { x: -4.6, y: 0, z: 0.6, s: 1.1 }, { x: 4.8, y: 0, z: 0.4, s: 1.1 }, { x: -2.4, y: 0, z: 2.0, s: 1.15 }, { x: 2.6, y: 0, z: 2.4, s: 1.15 }
  ], [{ x: -0.8, y: 0, z: 1.3, s: 1.2 }, { x: 0.8, y: 0, z: 1.3, s: 1.2 }], 1.3);
}

/* ================================================================= CUBIL: roca caliente, río de lava, huesos, oro y nido de cenizas */
function cubil(c) {
  const tx = texturas(c), { THREE } = c;
  c.cascaron({ pared: tx.roca(), repPared: [6, 2], suelo: tx.ceniza(), zocalo: null, postes: [], viga: c.color(0x2a2022), tapa: 0x0e0a0a });
  c.luzAmbiente(1.7, 0xb07a68, 0x5a2a1a);
  c.fondo(0x060303);
  // El río de lava que cruza por detrás
  const lv = tx.lava();
  c.plano(14, 1.2, new THREE.MeshBasicMaterial({ map: lv.t, toneMapped: false }), 0, 0.03, c.ZF + 1.1, 0, -Math.PI / 2);
  c.animar((dt, t) => {
    const k = lv.k; k.fillStyle = "#d2461a"; k.fillRect(0, 0, 32, 32);
    k.fillStyle = "#f28a2a"; for (let i = 0; i < 12; i++) k.fillRect(Math.floor((i * 9 + t * 4) % 32), (i * 5) % 32, 5, 2);
    k.fillStyle = "#ffd27a"; for (let i = 0; i < 5; i++) k.fillRect(Math.floor((i * 13 + t * 6) % 32), (i * 7 + 3) % 32, 2, 1);
    k.fillStyle = "#7a1f0a"; for (let i = 0; i < 6; i++) k.fillRect(Math.floor((i * 17 + t * 3) % 32), (i * 11 + 1) % 32, 4, 1);
    lv.t.needsUpdate = true;
  });
  const lavaLuz = [-4, 0, 4].map(x => c.puntual(0xff6a2a, 10, 6, x, 0.6, c.ZF + 1.4));
  c.animar((dt, t) => lavaLuz.forEach((l, i) => { l.intensity = c.reducido ? 10 : 8 + Math.sin(t * 2 + i * 2) * 2.5; }));
  // Rocas, huesos, el oro y el nido de cenizas
  [[-5.6, -0.8, 0.6], [5.4, -1.0, 0.7], [-6.0, 2.4, 0.5], [6.0, 2.6, 0.55]].forEach(([x, z, r]) => roca(c, x, z, r, 0x4a3e42));
  const hueso = c.color(0xe9dcc0);
  [[-2.6, 1.8, 0.4], [3.4, 2.4, -0.6], [-4.2, 0.4, 1.0]].forEach(([x, z, r]) => { const h = c.caja3(0.7, 0.07, 0.07, hueso, x, 0.04, z); h.rotation.y = r; c.cilindro(0.06, 0.06, 0.08, 6, hueso, x - 0.32, 0, z); c.cilindro(0.06, 0.06, 0.08, 6, hueso, x + 0.32, 0, z); });
  const oro = c.color(0xe8b84a);
  for (let i = 0; i < 14; i++) c.cilindro(0.08, 0.08, 0.03, 8, oro, 4.2 + (i % 5) * 0.22, Math.floor(i / 5) * 0.03, -2.0 + (i % 3) * 0.18);
  const monton = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.45, 8), oro); monton.position.set(4.6, 0.22, -2.3); c.add(monton);
  nido(c, 0, 0.6, 0.75, 0x3a3236);
  // Brasas que suben
  const brasas = [];
  for (let i = 0; i < 14; i++) brasas.push(c.plano(0.05, 0.05, c.basica(i % 2 ? 0xffb04a : 0xff6a2a), -6 + (i * 0.9) % 12, 0.2, c.ZF + 1.0 + (i % 3) * 0.2));
  c.animar((dt, t) => brasas.forEach((m, i) => { const u = ((t * 0.18 + i * 0.13) % 1); m.position.y = 0.1 + u * 3; m.position.x = -6 + (i * 0.9) % 12 + Math.sin(t * 1.5 + i) * 0.2; m.visible = u < 0.85; }));
  c.puntual(0xffa060, 9, 7, 0, 2.8, 1.5); c.puntual(0xff8a4a, 7, 7, -4, 2.2, 1.0); c.puntual(0xff8a4a, 7, 7, 4, 2.2, 1.0);
  criaturas(c, "cubil", [
    { x: -4.0, y: 0, z: -1.4, s: 1 }, { x: -1.6, y: 0, z: -1.8, s: 0.95 }, { x: 1.4, y: 0, z: -1.8, s: 0.95 }, { x: 3.4, y: 0, z: -1.0, s: 1 },
    { x: -4.6, y: 0, z: 1.4, s: 1.1 }, { x: 4.6, y: 0, z: 0.8, s: 1.1 }, { x: -2.2, y: 0, z: 2.4, s: 1.15 }, { x: 2.6, y: 0, z: 2.4, s: 1.15 }, { x: 0, y: 0, z: -2.8, s: 0.9 }
  ], [{ x: -0.8, y: 0, z: 0.8, s: 1.2 }, { x: 0.8, y: 0, z: 0.8, s: 1.2 }], 1.3);
}

export const SALAS_CORRALES = {
  aviario: { nombre: "Aviario", dibujar: aviario },
  bosque: { nombre: "Corral del bosque", dibujar: bosque },
  madriguera: { nombre: "Madriguera", dibujar: madriguera },
  pantano: { nombre: "Ciénaga", dibujar: pantano },
  glaciar: { nombre: "Cámara de hielo", dibujar: glaciar },
  cubil: { nombre: "Cubil", dibujar: cubil }
};
