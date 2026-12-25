/* =============================================================================
   FAUNA DE LOS PLANOS 3D (la monta js/plano-3d.js cuando el plan trae `fauna`).
   Animales de tierra que pacen y se mueven despacio dentro de un radio, y aves que dan
   vueltas en el aire batiendo las alas. Cada especie es una figura de cajas (x hacia
   delante, y arriba, z a la izquierda, en metros) instanciada: una sola llamada de dibujo
   por especie. Las entradas del plan:
     { especie, n, x, y }  o  { especie, n, en: "sitio:ID" | "monumento:ID" | "plaza" | "puertas" | "decorados:TIPO" }
     radio: cuánto se alejan del punto; alto: altura de vuelo (aves, absoluta); dx, dy: desplazamiento.
   Devuelve { grupo, actualizar(dt) }.
============================================================================= */
const ESPECIES = {
  // tierra
  caballo: { aves: false, vel: 0.7, partes: [
    [0, 1.35, 0, 1.9, 0.75, 0.6, "#6a4a32"], [0.75, 1.42, 0, 0.5, 0.82, 0.62, "#6a4a32"], [1.05, 1.85, 0, 0.36, 0.85, 0.36, "#5e4230", -0.55], [1.38, 2.12, 0, 0.62, 0.32, 0.3, "#5e4230", 0.45],
    [0.98, 2.05, 0, 0.5, 0.5, 0.1, "#2e2420", -0.55], [-1.05, 1.2, 0, 0.14, 0.75, 0.12, "#2e2420", 0.35], [0, 1.76, 0, 0.85, 0.1, 0.68, "#7a1e1e"],
    [0.68, 0.5, 0.2, 0.16, 1.0, 0.16, "#4a3426"], [0.68, 0.5, -0.2, 0.16, 1.0, 0.16, "#4a3426"], [-0.68, 0.5, 0.2, 0.16, 1.0, 0.16, "#4a3426"], [-0.68, 0.5, -0.2, 0.16, 1.0, 0.16, "#4a3426"]] },
  bonemare: { aves: false, vel: 0.5, partes: [
    [0, 1.35, 0, 1.7, 0.55, 0.46, "#d6ccb2"], [0, 1.15, 0, 1.4, 0.2, 0.3, "#2a2624"], [0.72, 1.4, 0, 0.4, 0.7, 0.48, "#d6ccb2"], [1.02, 1.85, 0, 0.26, 0.85, 0.26, "#cfc4a8", -0.55],
    [1.36, 2.12, 0, 0.6, 0.28, 0.26, "#e0d8c2", 0.45], [1.3, 2.18, 0.14, 0.12, 0.08, 0.04, "#7ad040"], [1.3, 2.18, -0.14, 0.12, 0.08, 0.04, "#7ad040"],
    [0.66, 0.5, 0.18, 0.1, 1.0, 0.1, "#cfc4a8"], [0.66, 0.5, -0.18, 0.1, 1.0, 0.1, "#cfc4a8"], [-0.66, 0.5, 0.18, 0.1, 1.0, 0.1, "#cfc4a8"], [-0.66, 0.5, -0.18, 0.1, 1.0, 0.1, "#cfc4a8"]] },
  kelbi: { aves: false, vel: 0.6, escala: 1.3, partes: [
    [0, 0.95, 0, 1.15, 0.5, 0.42, "#8a6a48"], [0, 0.78, 0, 0.9, 0.14, 0.36, "#d6c6a6"], [0.56, 1.3, 0, 0.24, 0.6, 0.24, "#8a6a48", -0.35], [0.76, 1.6, 0, 0.42, 0.24, 0.22, "#7a5c3e", 0.3],
    [0.66, 1.92, 0.1, 0.06, 0.5, 0.06, "#e8dcc4", 0.5], [0.66, 1.92, -0.1, 0.06, 0.5, 0.06, "#e8dcc4", 0.5], [-0.6, 1.0, 0, 0.12, 0.2, 0.12, "#e8dcc4"],
    [0.42, 0.38, 0.14, 0.09, 0.76, 0.09, "#6a4e34"], [0.42, 0.38, -0.14, 0.09, 0.76, 0.09, "#6a4e34"], [-0.42, 0.38, 0.14, 0.09, 0.76, 0.09, "#6a4e34"], [-0.42, 0.38, -0.14, 0.09, 0.76, 0.09, "#6a4e34"]] },
  conejo: { aves: false, vel: 1.4, escala: 1.6, partes: [
    [0, 0.2, 0, 0.42, 0.26, 0.26, "#9a8a70"], [0.24, 0.34, 0, 0.18, 0.18, 0.18, "#9a8a70"], [0.22, 0.5, 0.05, 0.05, 0.22, 0.05, "#9a8a70", 0.2], [0.22, 0.5, -0.05, 0.05, 0.22, 0.05, "#9a8a70", 0.2], [-0.22, 0.24, 0, 0.08, 0.08, 0.08, "#e8e0d0"]] },
  sabueso: { aves: false, vel: 0.9, partes: [
    [0, 0.62, 0, 1.0, 0.4, 0.36, "#5f6852"], [0.05, 0.86, 0, 0.8, 0.1, 0.08, "#d6ccb2"], [0.6, 0.78, 0, 0.36, 0.3, 0.3, "#566048"], [0.84, 0.72, 0, 0.24, 0.16, 0.18, "#d6ccb2"], [0.82, 0.76, 0.1, 0.06, 0.06, 0.04, "#7ad040"], [0.82, 0.76, -0.1, 0.06, 0.06, 0.04, "#7ad040"],
    [-0.6, 0.7, 0, 0.36, 0.08, 0.08, "#566048", -0.4], [0.38, 0.24, 0.12, 0.1, 0.48, 0.1, "#4a5240"], [0.38, 0.24, -0.12, 0.1, 0.48, 0.1, "#4a5240"], [-0.38, 0.24, 0.12, 0.1, 0.48, 0.1, "#4a5240"], [-0.38, 0.24, -0.12, 0.1, 0.48, 0.1, "#4a5240"]] },
  buey: { aves: false, vel: 0.35, partes: [
    [0, 1.15, 0, 2.0, 0.95, 0.9, "#8a6a4a"], [1.05, 1.05, 0, 0.5, 0.55, 0.5, "#7a5c40"], [1.15, 1.42, 0.28, 0.1, 0.1, 0.4, "#e8dcc4"], [1.15, 1.42, -0.28, 0.1, 0.1, 0.4, "#e8dcc4"],
    [-1.05, 1.1, 0, 0.1, 0.7, 0.1, "#5a4430", 0.2], [0.7, 0.4, 0.3, 0.2, 0.8, 0.2, "#6a5038"], [0.7, 0.4, -0.3, 0.2, 0.8, 0.2, "#6a5038"], [-0.7, 0.4, 0.3, 0.2, 0.8, 0.2, "#6a5038"], [-0.7, 0.4, -0.3, 0.2, 0.8, 0.2, "#6a5038"]] },
  // aire: cuerpo y un ala (la otra es su reflejo); envergadura a escala para que se vean desde lejos
  cuervo: { aves: true, escala: 3.6, cuerpo: [[0, 0, 0, 0.5, 0.16, 0.18, "#1c1a1e"], [0.3, 0.03, 0, 0.16, 0.14, 0.14, "#1c1a1e"], [0.4, 0.02, 0, 0.12, 0.05, 0.06, "#3a3436"], [-0.32, 0, 0, 0.24, 0.04, 0.2, "#1c1a1e"]], ala: [[0, 0, 0.42, 0.3, 0.03, 0.78, "#222024"], [-0.08, 0, 0.82, 0.22, 0.03, 0.2, "#16141a"]] },
  halcon: { aves: true, escala: 4, cuerpo: [[0, 0, 0, 0.46, 0.15, 0.16, "#6a5038"], [0, -0.05, 0, 0.36, 0.06, 0.12, "#d8ccb2"], [0.28, 0.03, 0, 0.15, 0.13, 0.13, "#5a4430"], [0.37, 0.01, 0, 0.08, 0.06, 0.06, "#e0a53a"], [-0.3, 0, 0, 0.22, 0.04, 0.16, "#5a4430"]], ala: [[0.02, 0, 0.4, 0.26, 0.03, 0.74, "#7a5c40"], [-0.04, 0, 0.8, 0.16, 0.03, 0.18, "#3a2a1e"]] },
  budger: { aves: true, escala: 4.6, cuerpo: [[0, 0, 0, 0.6, 0.2, 0.22, "#a8b090"], [0.36, 0.04, 0, 0.22, 0.18, 0.18, "#d6ccb2"], [0.38, 0.06, 0.07, 0.04, 0.04, 0.03, "#7ad040"], [0.38, 0.06, -0.07, 0.04, 0.04, 0.03, "#7ad040"], [-0.42, 0, 0, 0.36, 0.05, 0.08, "#a8b090"]], ala: [[0, 0, 0.18, 0.06, 0.04, 0.4, "#d6ccb2"], [0, 0, 0.5, 0.42, 0.02, 0.7, "#3a3a34"], [0.12, 0, 0.62, 0.04, 0.04, 0.5, "#d6ccb2"]] },
  pajaro: { aves: true, escala: 2.8, cuerpo: [[0, 0, 0, 0.36, 0.12, 0.13, "#5a4a38"], [0.22, 0.02, 0, 0.12, 0.11, 0.11, "#4a3a2c"], [-0.24, 0, 0, 0.18, 0.03, 0.14, "#4a3a2c"]], ala: [[0, 0, 0.3, 0.22, 0.03, 0.56, "#6a5844"]] }
};

export function construirFauna(ctx) {
  const { THREE, X, Z, escena, modelo, altura } = ctx;
  const P = modelo.plan, TAU = Math.PI * 2;
  let semilla = 3313; const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; };
  // figura de cajas → geometría con color por vértice
  function geometria(partes, espejo = false) {
    const pos = [], col = [], c = new THREE.Color();
    for (const [x, y, z, sx, sy, sz, hex, rz = 0, rx = 0] of partes) {
      const g = new THREE.BoxGeometry(sx, sy, sz).toNonIndexed(); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); g.translate(x, y, espejo ? -z : z);
      const p = g.attributes.position.array; c.set(hex); for (let i = 0; i < p.length; i += 3) { pos.push(p[i], p[i + 1], p[i + 2]); col.push(c.r, c.g, c.b); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
  }
  // dónde va cada grupo
  function puntos(f) {
    const d = [f.dx || 0, f.dy || 0], out = [];
    if (f.x != null) out.push([f.x, f.y]);
    else if (f.en === "plaza") { const p = (modelo.plaza && modelo.plaza.fuente) || P.plaza || P.centro; out.push(p); }
    else if (f.en === "puertas") { const C = P.centro; for (const [x, y] of modelo.puertas || []) { const dd = Math.hypot(x - C[0], y - C[1]) || 1; out.push([x + (x - C[0]) / dd * 28, y + (y - C[1]) / dd * 28]); } }
    else if (f.en && f.en.startsWith("sitio:")) { const s = (modelo.sitios || []).find(q => q.id === f.en.slice(6)); if (s) out.push(s.centro); }
    else if (f.en && f.en.startsWith("monumento:")) { const mo = (modelo.monumentos || []).find(q => q.id === f.en.slice(10)); if (mo && mo.centro) out.push(mo.centro); }
    else if (f.en && f.en.startsWith("decorados:")) { const t = f.en.slice(10); for (const o of (modelo.extras && modelo.extras.decorados) || []) if (o.tipo === t) out.push([o.x, o.y]); }
    return out.map(p => [p[0] + d[0], p[1] + d[1]]);
  }
  const grupo = new THREE.Group(); escena.add(grupo);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const porEspecie = {};
  for (const f of P.fauna || []) {
    const E = ESPECIES[f.especie]; if (!E) continue;
    const L = porEspecie[f.especie] = porEspecie[f.especie] || [];
    for (const c of puntos(f)) for (let i = 0; i < (f.n || 4); i++) {
      if (E.aves) L.push({ c, r: (f.radio || 60) * (0.55 + azar() * 0.6), a: azar() * TAU, w: (f.sentido || (azar() < 0.8 ? 1 : -1)) * (0.25 + azar() * 0.15), y: (f.alto || 40) + (azar() - 0.5) * 14, fase: azar() * TAU, batir: 5 + azar() * 3 });
      else { const r = (f.radio || 20) * Math.sqrt(azar()), a = azar() * TAU, p = [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; L.push({ c, radio: f.radio || 20, p, rumbo: azar() * TAU, meta: null, espera: azar() * 6 }); }
    }
  }
  const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), EY = new THREE.Vector3(0, 1, 0), EX = new THREE.Vector3(1, 0, 0);
  const mallas = [];
  for (const [esp, L] of Object.entries(porEspecie)) {
    if (!L.length) continue;
    const E = ESPECIES[esp], k = E.escala || 1;
    if (E.aves) {
      const cuerpo = new THREE.InstancedMesh(geometria(E.cuerpo), mat, L.length), izq = new THREE.InstancedMesh(geometria(E.ala), mat, L.length), der = new THREE.InstancedMesh(geometria(E.ala, true), mat, L.length);
      for (const m of [cuerpo, izq, der]) { m.frustumCulled = false; grupo.add(m); }
      mallas.push({ aves: true, L, k, cuerpo, izq, der });
    } else {
      const m = new THREE.InstancedMesh(geometria(E.partes), mat, L.length); m.frustumCulled = false; m.castShadow = true; grupo.add(m);
      mallas.push({ aves: false, L, k, m, vel: E.vel || 0.6 });
    }
  }
  let reloj = 0;
  function colocar(dt) {
    reloj += dt;
    for (const g of mallas) {
      if (g.aves) {
        g.L.forEach((o, i) => {
          o.a += o.w * dt;
          const x = o.c[0] + Math.cos(o.a) * o.r, y = o.c[1] + Math.sin(o.a) * o.r, h = o.y + Math.sin(reloj * 0.7 + o.fase) * 2.5;
          const rumbo = o.a + Math.sign(o.w) * Math.PI / 2, inclina = -Math.sign(o.w) * 0.35;
          Q.setFromAxisAngle(EY, -rumbo); Q2.setFromAxisAngle(EX, inclina); Q.multiply(Q2);
          V.set(X(x), h, Z(y)); S.set(g.k, g.k, g.k); M.compose(V, Q, S); g.cuerpo.setMatrixAt(i, M);
          const aleteo = Math.sin(reloj * o.batir + o.fase) * 0.55;
          M2.makeRotationX(-aleteo); g.izq.setMatrixAt(i, M2.premultiply(M));
          M2.makeRotationX(aleteo); g.der.setMatrixAt(i, M2.premultiply(M));
        });
        g.cuerpo.instanceMatrix.needsUpdate = g.izq.instanceMatrix.needsUpdate = g.der.instanceMatrix.needsUpdate = true;
      } else {
        g.L.forEach((o, i) => {
          if (dt > 0) {
            if (o.espera > 0) o.espera -= dt;
            else {
              if (!o.meta) { const a = azar() * TAU, r = o.radio * Math.sqrt(azar()); o.meta = [o.c[0] + Math.cos(a) * r, o.c[1] + Math.sin(a) * r]; }
              const dx = o.meta[0] - o.p[0], dy = o.meta[1] - o.p[1], d = Math.hypot(dx, dy);
              if (d < 0.5) { o.meta = null; o.espera = 3 + azar() * 9; }
              else { const paso = Math.min(d, g.vel * dt); o.p[0] += dx / d * paso; o.p[1] += dy / d * paso; o.rumbo = Math.atan2(dy, dx); }
            }
          }
          const baja = o.espera > 0 ? Math.sin(reloj * 0.8 + i) * 0.04 : Math.abs(Math.sin(reloj * 6 + i)) * 0.05;
          Q.setFromAxisAngle(EY, -o.rumbo); V.set(X(o.p[0]), (altura ? altura(o.p[0], o.p[1]) : 0) + 0.2 + baja, Z(o.p[1])); S.set(g.k, g.k, g.k); M.compose(V, Q, S); g.m.setMatrixAt(i, M);
        });
        g.m.instanceMatrix.needsUpdate = true;
      }
    }
  }
  colocar(0);
  return { grupo, actualizar: colocar, cuantos: () => Object.fromEntries(Object.entries(porEspecie).map(([k, v]) => [k, v.length])) };
}
