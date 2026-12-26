/* Brawl, escenario «Claro de la Espesura» (Duel). La Espesura (data/lugares.js y su plano en
   data/planos/la-espesura.js): un bosque denso al que apenas entra el sol, con una niebla fría a ras
   de suelo a cualquier hora, y en lo más hondo de la niebla un corro de árboles enormes («Los
   árboles viejos», lo único del plano que ven todos los Sides). Fauna del plano: kelbis y pájaros.
   El sitio dice que hay una presencia «que jamás termina de dejarse ver»: aquí es una figura oscura,
   lejos entre la niebla, que aparece de vez en cuando y se desvanece sin que se le vea forma.
   - Plano de la pelea: un afloramiento de roca con musgo (plataforma principal, con paredes de roca
     para el salto en pared) y dos ramas horizontales de dos árboles viejos que crecen detrás
     (plataformas pequeñas, simétricas, como pide el Duel).
   - Fondo: el corro de árboles viejos, el bosque que se pierde en la niebla y el dosel.
   - Ambiente: niebla que se mueve, rayos de luz entre las copas, hojas que caen, kelbis pastando,
     pájaros y la presencia.
   Nada tapa a los luchadores: el lienzo 3D va entero por debajo del de Phaser. */
import * as THREE from "three";
import { ALTO, M, Malla, Particulas } from "./motor.ts";
import type { Contexto } from "./motor.ts";

const C = (h: number) => new THREE.Color(h);
function azar(semilla: number): () => number {
  let s = semilla >>> 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function construirClaro(ctx: Contexto): void {
  const { escena, def } = ctx;
  const r = azar(2117);
  const Y = (y: number) => -y;
  const principal = def.plataformas.find((p) => p.tipo === "solida")!;
  const ramas = def.plataformas.filter((p) => p.tipo !== "solida");
  const x0 = principal.x, x1 = principal.x + principal.w, suelo = Y(principal.y);

  /* ---------- niebla y luz: fría, gris verdosa, el sol filtrado por el dosel ---------- */
  const NIEBLA = 0x8f9a92;
  escena.background = C(NIEBLA);
  const niebla = new THREE.Fog(NIEBLA, 260, 2300);
  escena.fog = niebla;
  ctx.alzarCamara(30);
  escena.add(new THREE.HemisphereLight(0xb8c8c0, 0x3a3a2a, 1.25));
  const sol = new THREE.DirectionalLight(0xf2ead0, 1.1); sol.position.set(300, 900, 200); escena.add(sol);

  /* ---------- corteza: textura propia de surcos verticales ---------- */
  const corteza = ctx.lienzo(32, 64, (g) => {
    const rr = azar(5);
    g.fillStyle = "#cfcfcf"; g.fillRect(0, 0, 32, 64);
    for (let x = 0; x < 32; x += 4 + Math.floor(rr() * 3)) { g.fillStyle = "#8a8a8a"; let y = 0; while (y < 64) { const l = 6 + Math.floor(rr() * 14); g.fillRect(x + (rr() < 0.3 ? 1 : 0), y, 1, l); y += l + 2; } }
    for (let i = 0; i < 60; i++) { g.fillStyle = rr() < 0.5 ? "#e6e6e6" : "#a4a4a4"; g.fillRect(Math.floor(rr() * 32), Math.floor(rr() * 64), 1, 1); }
  });
  corteza.wrapS = corteza.wrapT = THREE.RepeatWrapping;
  const matCorteza = (col: number) => new THREE.MeshLambertMaterial({ map: corteza, color: col });
  const tronco = (x: number, z: number, rad: number, y0: number, y1: number, col: number, lados = 10) => {
    const g = new THREE.CylinderGeometry(rad * 0.88, rad, y1 - y0, lados, 1, true);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round((rad * 6.3) / 60)), uv.getY(i) * ((y1 - y0) / 120));
    const m = new THREE.Mesh(g, matCorteza(col)); m.position.set(x, (y0 + y1) / 2, z); escena.add(m);
    return m;
  };

  /* ---------- el suelo del bosque, detrás del claro ---------- */
  const sueloBosque = new Malla();
  sueloBosque.usar("hierba").quad([-6000, suelo, -230], [6000, suelo, -230], [6000, suelo, -6000], [-6000, suelo, -6000], C(0x5e6e46));
  ctx.agregar(sueloBosque);

  // a los lados del afloramiento: el suelo del bosque se corta en un barranco con un arroyo al fondo
  {
    const b = new Malla(), hondo = suelo - 420;
    b.usar("roca").quad([-6000, hondo, -230], [6000, hondo, -230], [6000, suelo, -230], [-6000, suelo, -230], C(0x6e6c62));   // el cortado
    b.usar("hierba").quad([-6000, hondo, 600], [6000, hondo, 600], [6000, hondo, -230], [-6000, hondo, -230], C(0x4e5e3c));   // el fondo
    for (let k = 0; k < 26; k++) { const x = -900 + r() * 2400, z = -200 + r() * 500, s = 14 + r() * 30; b.usar("roca").caja(x - s, hondo, z - s * 0.7, x + s, hondo + s * 0.9, z + s * 0.7, C(0x7a786c)); }
    ctx.agregar(b);
    const agua = new THREE.Mesh(new THREE.PlaneGeometry(9000, 70), new THREE.MeshLambertMaterial({ color: 0x5a7270, emissive: 0x1a2622 }));
    agua.rotation.x = -Math.PI / 2; agua.position.set(320, hondo + 2, -60); escena.add(agua);
  }

  /* ---------- el afloramiento (plataforma principal) ---------- */
  const af = new Malla();
  const zf = 34, zt = -230;
  // cara de roca que baja al barranco, en dos escalones para que no sea una pared lisa
  af.usar("roca").caja(x0, suelo - 1400, zt, x1, suelo - 16, zf, C(0x7a786c), "a");
  af.caja(x0 + 18, suelo - 1400, zf, x1 - 18, suelo - 140, zf + 22, C(0x6c6a60), "a");
  // musgo encima, con el labio que cuelga un poco por delante
  af.usar("hierba").caja(x0, suelo - 16, zt, x1, suelo, zf + 4, C(0x6f8a4a), "b");
  for (let x = x0 + 6; x < x1 - 10; x += 14 + r() * 18) af.caja(x, suelo - 16 - 4 - r() * 10, zf + 2, x + 6 + r() * 10, suelo - 14, zf + 5, C(0x5f7a40), "a");
  // raíces que cuelgan por la cara de roca
  af.usar("liso");
  for (let k = 0; k < 9; k++) {
    const x = x0 + 30 + r() * (x1 - x0 - 60), largo = 40 + r() * 110;
    af.caja(x, suelo - 16 - largo, zf + 1, x + 3, suelo - 16, zf + 4, C(0x4a3a2a), "t");
  }
  // piedras y helechos al fondo del claro (detrás de los luchadores)
  for (let k = 0; k < 7; k++) { const x = x0 + 20 + r() * (x1 - x0 - 40), z = -150 - r() * 70, s = 8 + r() * 14; af.usar("roca").caja(x - s, suelo, z - s * 0.7, x + s, suelo + s * 0.8, z + s * 0.7, C(0x8a887c)); }
  ctx.agregar(af);
  // helechos: dos planos cruzados con una textura de hojas
  {
    const tex = ctx.lienzo(16, 16, (g) => {
      for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4; g.fillStyle = i % 2 ? "#4f6e36" : "#5e7e40"; for (let t = 0; t < 8; t++) g.fillRect(Math.round(8 + Math.sin(a) * t), Math.round(15 - Math.cos(a) * t * 1.5), 1, 1); }
    });
    const mat = new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
    for (let k = 0; k < 14; k++) {
      const x = x0 + 10 + r() * (x1 - x0 - 20), z = -60 - r() * 160, s = 26 + r() * 22;
      for (const giro of [0.4, -0.9]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(s, s), mat); p.position.set(x, suelo + s / 2 - 2, z); p.rotation.y = giro; escena.add(p); }
    }
  }

  /* ---------- los dos árboles viejos y sus ramas (las plataformas pequeñas) ---------- */
  const CORTEZA_VIEJA = 0x9a8a72;
  const viejos: [number, number][] = [];
  for (const p of ramas) {
    const izq = p.x + p.w / 2 < (x0 + x1) / 2;
    const tx = izq ? p.x - 78 : p.x + p.w + 78, tz = -185, rad = 66;
    viejos.push([tx, tz]);
    tronco(tx, tz, rad, suelo - 20, suelo + 1400, CORTEZA_VIEJA, 12);
    // el pie del tronco se abre en contrafuertes de raíz (más ancho abajo), sin raíces sueltas por el claro
    tronco(tx, tz, rad * 1.7, suelo - 10, suelo + 26, 0x8a7a64, 12).scale.set(1, 1, 0.8);
    const pie = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.02, rad * 1.7, 70, 12, 1, true), matCorteza(0x8e7e68)); pie.position.set(tx, suelo + 60, tz); escena.add(pie);
    // manchas de musgo que suben por el lado de la sombra
    const mg = new Malla().usar("hierba");
    for (let k = 0; k < 9; k++) { const a = Math.PI * (0.6 + r() * 0.8) * (izq ? 1 : -1) + (izq ? 0 : Math.PI * 2), yb = suelo + 30 + r() * 420, h = 20 + r() * 70; const cx = tx + Math.cos(a) * (rad - 2), cz = tz + Math.sin(a) * (rad - 2); mg.caja(cx - 7, yb, cz - 7, cx + 7, yb + h, cz + 7, C(0x5f7a40)); }
    ctx.agregar(mg);
    // la rama: un brazo que sale del tronco hacia delante y un tramo horizontal cuyo lomo es la plataforma
    const y = Y(p.y), radR = 14;
    const horiz = new THREE.Mesh(new THREE.CylinderGeometry(radR, radR * 1.15, p.w + 20, 8), matCorteza(0x806e5a));
    horiz.rotation.z = Math.PI / 2; horiz.position.set(p.x + p.w / 2, y - radR + 2, -4); escena.add(horiz);
    const bx = izq ? p.x - 4 : p.x + p.w + 4, desde = new THREE.Vector3(tx + (izq ? rad * 0.6 : -rad * 0.6), y - 50, tz + 30), hasta = new THREE.Vector3(bx, y - radR + 2, -4);
    const brazo = new THREE.Mesh(new THREE.CylinderGeometry(radR * 1.1, radR * 1.6, desde.distanceTo(hasta), 8), matCorteza(0x7a6a56));
    brazo.position.copy(desde).add(hasta).multiplyScalar(0.5);
    brazo.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), hasta.clone().sub(desde).normalize()); escena.add(brazo);
    // musgo sobre la rama
    const musgo = new Malla().usar("hierba").caja(p.x - 4, y - 3, -14, p.x + p.w + 4, y + 1, 8, C(0x6f8a4a));
    ctx.agregar(musgo);
  }

  /* ---------- el corro y el bosque que se pierde en la niebla ---------- */
  {
    const geo = new THREE.CylinderGeometry(0.88, 1, 1, 8, 1, true);
    const uv = geo.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 12);
    const n = 70, inst = new THREE.InstancedMesh(geo, matCorteza(0x6e6252), n);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Vector3(), p = new THREE.Vector3();
    let k = 0;
    // el resto del corro de árboles viejos, enormes, a media distancia
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.12 + 0.76 * (i / 6)), d = 700 + r() * 250, x = 320 + Math.cos(a) * d * 1.4, z = -260 - Math.sin(a) * d, rad = 70 + r() * 40;
      m4.compose(p.set(x, suelo + 700, z), q, e.set(rad, 2000, rad)); inst.setMatrixAt(k++, m4);
    }
    // bosque cerrado detrás, cada vez más lejos y más pálido por la niebla
    while (k < n) {
      const z = -900 - r() * 3500, x = -2500 + r() * 5800, rad = 18 + r() * 30;
      m4.compose(p.set(x, suelo + 700, z), q, e.set(rad, 2000, rad)); inst.setMatrixAt(k++, m4);
    }
    inst.instanceMatrix.needsUpdate = true; escena.add(inst);
  }
  // el dosel: masas de hojas oscuras arriba, con huecos por donde entra la luz
  {
    const geo = new THREE.IcosahedronGeometry(1, 0), n = 60;
    const inst = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: 0x3e5434, flatShading: true }), n);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Vector3(), p = new THREE.Vector3();
    for (let k = 0; k < n; k++) {
      const x = -1800 + r() * 4200, z = -200 - r() * 2600, y = 380 + r() * 260, s = 160 + r() * 220;
      if (Math.abs(x - 320) < 160 && z > -900) { k--; continue; }   // hueco sobre el claro
      m4.compose(p.set(x, y, z), q.setFromEuler(new THREE.Euler(r(), r() * 3, r())), e.set(s, s * 0.45, s * 0.8)); inst.setMatrixAt(k, m4);
    }
    inst.instanceMatrix.needsUpdate = true; escena.add(inst);
  }

  /* ---------- rayos de luz entre las copas ---------- */
  {
    const tex = ctx.lienzo(8, 64, (g) => { for (let y = 0; y < 64; y++) { const a = (y / 64) * (1 - y / 64) * 4 * 0.9; g.fillStyle = `rgba(255,248,220,${a.toFixed(3)})`; g.fillRect(0, y, 8, 1); } g.clearRect(0, 0, 1, 64); g.clearRect(7, 0, 1, 64); });
    tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter;
    const rayos: { m: THREE.Mesh; f: number; base: number }[] = [];
    for (let k = 0; k < 6; k++) {
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0.14 });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(90 + r() * 120, 1600), mat);
      m.position.set(-200 + k * 190 + r() * 80, suelo + 500, -350 - r() * 700); m.rotation.z = -0.32; escena.add(m);
      rayos.push({ m, f: r() * 6, base: 0.08 + r() * 0.08 });
    }
    ctx.animar((t) => { for (const q of rayos) (q.m.material as THREE.MeshBasicMaterial).opacity = q.base * (0.7 + 0.3 * Math.sin(t * 0.25 + q.f)); });
  }

  /* ---------- niebla que se mueve a ras de suelo y llena el barranco ---------- */
  {
    const tex = ctx.lienzo(32, 32, (g) => {
      for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const d = Math.hypot(x - 15.5, y - 15.5) / 16; if (d < 1) { g.fillStyle = `rgba(214,222,214,${((1 - d) * 0.9).toFixed(3)})`; g.fillRect(x, y, 1, 1); } }
    });
    const n = 46, bancos = Array.from({ length: n }, (_, i) => {
      const enBarranco = i < 16;
      return { x: -500 + r() * 1700, y: enBarranco ? suelo - 160 - r() * 300 : suelo + 10 + r() * 60, z: enBarranco ? -40 - r() * 400 : -260 - r() * 1200, tam: 260 + r() * 380, vel: 6 + r() * 10, alfa: enBarranco ? 0.55 : 0.32 };
    });
    const nb = new Particulas(n, tex, 1, { niebla, altoPx: ALTO * ctx.calidad });
    escena.add(nb.puntos);
    ctx.animar((t) => {
      bancos.forEach((b, i) => {
        const x = ((b.x + t * b.vel + 700) % 1900) - 700;
        nb.pos[i * 3] = x; nb.pos[i * 3 + 1] = b.y + Math.sin(t * 0.2 + i) * 8; nb.pos[i * 3 + 2] = b.z;
        nb.tam[i] = b.tam; nb.alfa[i] = b.alfa * Math.min(1, Math.min(x + 700, 1200 - x) / 300);
      });
      nb.actualizar();
    });
  }

  /* ---------- hojas que caen ---------- */
  {
    const tex = ctx.lienzo(8, 8, (g) => { g.fillStyle = "#8a8a3a"; g.fillRect(2, 3, 4, 2); g.fillRect(3, 2, 2, 4); g.fillStyle = "#6a6a2a"; g.fillRect(3, 3, 2, 2); });
    const n = 30, hojas = Array.from({ length: n }, () => ({ x: r() * 900 - 130, z: -40 - r() * 260, f: r(), vel: 0.05 + r() * 0.05, tam: 7 + r() * 5 }));
    const ps = new Particulas(n, tex, 1, { niebla, altoPx: ALTO * ctx.calidad });
    escena.add(ps.puntos);
    ctx.animar((t) => {
      hojas.forEach((h, i) => {
        const v = (t * h.vel + h.f) % 1;
        ps.pos[i * 3] = h.x + Math.sin(t * 1.3 + i) * 30 + v * 60; ps.pos[i * 3 + 1] = suelo + 520 - v * 560; ps.pos[i * 3 + 2] = h.z;
        ps.tam[i] = h.tam; ps.alfa[i] = Math.min(1, (1 - v) * 6) * Math.min(1, v * 8);
      });
      ps.actualizar();
    });
  }

  /* ---------- kelbis pastando al fondo (las piezas del kelbi de la maqueta del plano) ---------- */
  {
    const PARTES: [number, number, number, number, number, number, string, number?][] = [
      [0, 0.95, 0, 1.15, 0.5, 0.42, "#8a6a48"], [0, 0.78, 0, 0.9, 0.14, 0.36, "#d6c6a6"], [0.56, 1.3, 0, 0.24, 0.6, 0.24, "#8a6a48", -0.35], [0.76, 1.6, 0, 0.42, 0.24, 0.22, "#7a5c3e", 0.3],
      [0.66, 1.92, 0.1, 0.06, 0.5, 0.06, "#e8dcc4", 0.5], [0.66, 1.92, -0.1, 0.06, 0.5, 0.06, "#e8dcc4", 0.5], [-0.6, 1.0, 0, 0.12, 0.2, 0.12, "#e8dcc4"],
      [0.42, 0.38, 0.14, 0.09, 0.76, 0.09, "#6a4e34"], [0.42, 0.38, -0.14, 0.09, 0.76, 0.09, "#6a4e34"], [-0.42, 0.38, 0.14, 0.09, 0.76, 0.09, "#6a4e34"], [-0.42, 0.38, -0.14, 0.09, 0.76, 0.09, "#6a4e34"],
    ];
    const kelbi = () => {
      const g = new THREE.Group(), cuello = new THREE.Group(); cuello.position.set(0.5 * M, 1.1 * M, 0); g.add(cuello);
      PARTES.forEach(([x, y, z, w, h, d, col, rz], i) => {
        const me = new THREE.Mesh(new THREE.BoxGeometry(w * M, h * M, d * M), new THREE.MeshLambertMaterial({ color: col }));
        if (rz) me.rotation.z = rz;
        if (i >= 2 && i <= 5) { me.position.set((x - 0.5) * M, (y - 1.1) * M, z * M); cuello.add(me); } else { me.position.set(x * M, y * M, z * M); g.add(me); }
      });
      g.scale.setScalar(1.3); return { g, cuello };
    };
    const reses = [{ x: -180, z: -520, dir: 1 }, { x: 760, z: -620, dir: -1 }, { x: 860, z: -700, dir: -1 }].map((k, i) => {
      const { g, cuello } = kelbi(); g.position.set(k.x, suelo, k.z); g.rotation.y = k.dir > 0 ? 0 : Math.PI; escena.add(g);
      return { g, cuello, ...k, f: i * 2.1 };
    });
    // pastan con la cabeza gacha, a ratos la levantan y dan unos pasos
    ctx.animar((t) => {
      for (const k of reses) {
        const ciclo = (t * 0.12 + k.f) % 1;
        k.cuello.rotation.z = ciclo < 0.7 ? -0.9 + Math.sin(t * 2 + k.f) * 0.05 : -0.1;
        if (ciclo > 0.8) k.g.position.x += 0.25 * k.dir;
      }
    });
  }

  /* ---------- pájaros que cruzan entre las copas ---------- */
  {
    const tex = ctx.lienzo(5, 5, (g) => { g.fillStyle = "#2e2a26"; for (const [x, y] of [[0, 1], [1, 2], [2, 3], [3, 2], [4, 1]]) g.fillRect(x, y, 1, 1); });
    const n = 6, aves = new Particulas(n, tex, 1, { niebla, altoPx: ALTO * ctx.calidad });
    aves.alfa.fill(1); aves.tam.fill(26); escena.add(aves.puntos);
    ctx.animar((t) => {
      const v = (t / 40) % 1;   // una bandada cada 40 s
      for (let i = 0; i < n; i++) { aves.pos[i * 3] = 1800 - v * 3600 + i * 40; aves.pos[i * 3 + 1] = suelo + 380 + Math.sin(t * 4 + i) * 6 + (i % 2) * 20; aves.pos[i * 3 + 2] = -700 - i * 15; }
      aves.actualizar();
    });
  }

  /* ---------- la presencia: una figura oscura, lejos en la niebla, que nunca se deja ver del todo ---------- */
  {
    const tex = ctx.lienzo(16, 48, (g) => {
      for (let y = 0; y < 48; y++) { const w = y < 8 ? 4 + y * 0.6 : y < 30 ? 9 - (y - 8) * 0.08 : 7; for (let x = 0; x < 16; x++) { const d = Math.abs(x - 7.5) / (w / 2); if (d < 1) { g.fillStyle = `rgba(28,30,28,${(0.85 * (1 - d * d)).toFixed(3)})`; g.fillRect(x, y, 1, 1); } } }
    });
    tex.magFilter = THREE.LinearFilter;   // borrosa a propósito: la niebla no deja ver sus bordes
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 });
    const fig = new THREE.Mesh(new THREE.PlaneGeometry(70, 210), mat); escena.add(fig);
    const ra = azar(13); let inicio = 30, sitio = 0;
    ctx.animar((t) => {
      if (t > inicio + 9) { inicio = t + 60 + ra() * 70; sitio = Math.floor(ra() * viejos.length + 2); }
      const v = (t - inicio) / 9;
      if (v < 0 || v > 1) { mat.opacity = 0; return; }
      const xs = [-60, 720, 980, -300], x = xs[sitio % xs.length];
      fig.position.set(x + Math.sin(t * 0.3) * 6, suelo + 105, -1150);
      mat.opacity = 0.42 * Math.sin(v * Math.PI);   // aparece y se va despacio
    });
  }
}
