/* =============================================================================
   MAQUETA 3D DE LAS CIUDADES DE ANILLOS (Nigrastel). La monta js/plano-3d.js cuando modelo.tipo es "anillos".
   Suelos de manzanas y plazas, murallas de piedra negra con almenas, torres, puertas y arcos,
   estandartes capturados y desteñidos, la torre del Palacio de la Corona, chimeneas de las forjas
   con su humo, el muro nuevo en obras (cimientos, andamios, grúas y bloques), el foro con su
   columnata y los campamentos de las legiones. Devuelve { luces(noche) }.
============================================================================= */
export function construirAnillos(ctx) {
  const { THREE, Malla, tejado, color, variar, X, Z, agregar, escena, modelo } = ctx;
  const P = modelo.plan, C = modelo.centro, TAU = Math.PI * 2;
  const W3 = q => [X(q[0]), Z(q[1])];
  let semilla = 6151; const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; };
  const norm = a => ((a % TAU) + TAU) % TAU;
  const enObra = (a, i) => { if (!a.obra) return false; const t = norm(i / a.curva.length * TAU), d = norm(a.obra.desde * Math.PI / 180), h = norm(a.obra.hasta * Math.PI / 180); return d <= h ? t >= d && t <= h : t >= d || t <= h; };
  const S = P.suelo || {};

  /* ---------------- suelos: manzanas y plazas ---------------- */
  {
    const m = new Malla().usar("grano"), man = color(S.manzana || "#8f8778");
    for (const z of modelo.manzanas) m.poligono(z.poly.map(W3), 0.18, variar(man, ((z.poly[0][0] * 7) % 5) * 0.006));
    m.usar("empedrado"); const losa = color("#a8a092");
    for (const p of modelo.plazas) for (const q of p.polys) m.poligono(q.map(W3), 0.24, losa);
    agregar(m, false);
  }

  /* ---------------- murallas: piedra negra, almenas, torres, puertas y estandartes ---------------- */
  const est = [];   // estandartes, aparte (tela)
  {
    const m = new Malla().usar("sillar"), negra = color("#5a5254"), negra2 = color("#4c4547"), cimiento = color("#6e6662");
    const coloresTela = ["#7a5a4c", "#666676", "#76704e", "#566656", "#7a6262", "#625872", "#7a6a50"].map(color);
    for (const a of modelo.anillos) {
      const n = a.curva.length, alto = a.alto, g = a.grosor;
      for (let i = 0; i < n; i++) {
        const p = a.curva[i], q = a.curva[(i + 1) % n], mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
        if (a.puertas.some(pu => Math.hypot(pu.p[0] - mid[0], pu.p[1] - mid[1]) < 9)) continue;
        const [x1, z1] = W3(p), [x2, z2] = W3(q), L = Math.hypot(x2 - x1, z2 - z1), ang = Math.atan2(z2 - z1, x2 - x1), cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
        if (enObra(a, i)) {   // en obras: cimientos y algún tramo a media altura
          const h = (i % 5 < 2) ? alto * (0.3 + 0.4 * ((i * 7) % 3) / 2) : 2.5;
          m.usar("sillar").caja(cx, cz, L + 0.4, g, 0.2, h, ang, cimiento);
          continue;
        }
        m.usar("sillar").caja(cx, cz, L + 0.4, g, 0.2, alto, ang, i % 2 ? negra : negra2);
        // almenas en el lado de fuera
        const ox = -Math.sin(ang) * (g / 2 - 0.5), oz = Math.cos(ang) * (g / 2 - 0.5), dx = Math.cos(ang), dz = Math.sin(ang), nm = Math.max(1, Math.floor(L / 3.2));
        const fuera = (Math.hypot(cx + ox - X(a.c[0]), cz + oz - Z(a.c[1])) > Math.hypot(cx - X(a.c[0]), cz - Z(a.c[1]))) ? 1 : -1;
        for (let k = 0; k < nm; k++) { const t = (k + 0.5) / nm - 0.5; m.caja(cx + dx * t * L + ox * fuera, cz + dz * t * L + oz * fuera, 1.6, 1, alto, alto + 1.6, ang, negra); }
        // estandartes capturados colgando por fuera, cada pocos tramos
        if (i % 4 === 1) est.push([cx + ox * fuera * 1.15, cz + oz * fuera * 1.15, ang, alto, coloresTela[(i + a.k * 3) % coloresTela.length]]);
      }
      // torres
      for (const t of a.torres) { const [x, z] = W3(t); m.usar("sillar").cilindro(x, z, g * 0.9 + 1.2, 0.2, alto + 6, negra2, 10); m.usar("pizarra").cono(x, z, g * 0.9 + 1.8, alto + 6, alto + 13, color("#2a2628"), 10); }
      // puertas: dos torres y, encima, el paso; en la vía principal, un arco alto con su remate
      for (const pu of a.puertas) {
        const [x, z] = W3(pu.p), c = Math.cos(pu.ang), s = Math.sin(pu.ang);
        for (const sg of [-1, 1]) m.usar("sillar").caja(x + c * sg * 10.5, z + s * sg * 10.5, 7, g + 3, 0.2, alto + 5, pu.ang, negra2);
        m.caja(x, z, 15, g + 1, alto - 5, alto + 1, pu.ang, negra);
        if (pu.arco) { m.caja(x, z, 28, g + 4, alto + 1, alto + 6, pu.ang, color("#4a4244")); m.usar("liso").caja(x, z, 20, g + 4.2, alto + 2, alto + 4.5, pu.ang, color("#8a7a5a")); }
      }
    }
    agregar(m);
    // tela de los estandartes
    const tela = new Malla().usar("revoco");
    for (const [x, z, ang, alto, col] of est) tela.caja(x, z, 2.6, 0.12, alto - 7, alto - 0.4, ang, col);
    agregar(tela, false);
  }

  /* ---------------- obras del muro nuevo: andamios, grúas y bloques ---------------- */
  {
    const m = new Malla().usar("madera"), madera = color("#7a5e42"), oscura = color("#4e3a28"), piedra = color("#3a3436");
    for (const p of modelo.obras.andamios) {
      const [x, z] = W3(p);
      for (const [dx, dz] of [[-2, -2], [2, -2], [2, 2], [-2, 2]]) m.cilindro(x + dx, z + dz, 0.15, 0.2, 14, madera, 4, false);
      for (const y of [5, 9.5, 14]) m.caja(x, z, 4.6, 4.6, y, y + 0.25, 0, variar(madera, 0.04));
    }
    for (const p of modelo.obras.gruas) {   // grúa de rueda: mástil, pluma y la rueda donde andan los obreros
      const [x, z] = W3(p), g = azar() * TAU;
      m.caja(x, z, 1, 1, 0.2, 26, g, oscura);
      m.caja(x + Math.cos(g) * 7, z + Math.sin(g) * 7, 16, 0.7, 25, 25.8, g, oscura);
      m.cilindro(x - Math.cos(g) * 2, z - Math.sin(g) * 2, 3, 0.2, 1.2, madera, 12);
      m.usar("liso").caja(x + Math.cos(g) * 14, z + Math.sin(g) * 14, 0.1, 0.1, 12, 25, 0, color("#2a2420")); m.usar("madera");
    }
    m.usar("sillar");
    for (const [bx, by, a] of modelo.obras.bloques) { const [x, z] = W3([bx, by]); for (let k = 0; k < 5; k++) m.caja(x + (k % 3 - 1) * 2.4 * Math.cos(a), z + (k % 3 - 1) * 2.4 * Math.sin(a), 2.2, 1.5, 0.2 + Math.floor(k / 3) * 1.2, 1.4 + Math.floor(k / 3) * 1.2, a, piedra); }
    agregar(m);
  }

  /* ---------------- Palacio de la Corona: cuerpo redondo con patio y la torre ---------------- */
  {
    const m = new Malla(), pa = modelo.palacio, [cx, cz] = W3(C), negra = color("#38323a"), negra2 = color("#2c272c");
    const R = pa.radio, Ri = R * pa.patio, n = 32;
    for (let k = 0; k < n; k++) {   // el anillo del palacio
      const a = k / n * TAU, b = (k + 1) / n * TAU, mid = (a + b) / 2, L = (R - Ri);
      const r = (R + Ri) / 2, x = cx + Math.cos(mid) * r, z = cz + Math.sin(mid) * r;
      const p4 = [[cx + Math.cos(a) * R, cz + Math.sin(a) * R], [cx + Math.cos(b) * R, cz + Math.sin(b) * R], [cx + Math.cos(b) * Ri, cz + Math.sin(b) * Ri], [cx + Math.cos(a) * Ri, cz + Math.sin(a) * Ri]];
      m.usar("palacio").fachada(p4, 0.2, 24, negra, { vano: 3.6, piso: 3.6, filas: 4 });
      m.usar("pizarra").poligono(p4, 24, variar(negra2, 0.04)); void x; void z; void L;
      if (k % 4 === 0) { const q = [cx + Math.cos(a) * R, cz + Math.sin(a) * R]; m.usar("sillar").cilindro(q[0], q[1], 4.5, 0.2, 32, negra2, 8); m.usar("pizarra").cono(q[0], q[1], 5.2, 32, 42, color("#241f24"), 8); }
    }
    m.usar("empedrado").cilindro(cx, cz, Ri, 0.2, 0.3, color("#7a7268"), 24);
    // la torre: escalonada, más alta que todo
    const T = pa.torre, tramos = [[0, 70, T], [70, 118, T * 0.78], [118, 150, T * 0.58], [150, 168, T * 0.4]];
    for (const [y0, y1, r] of tramos) { m.usar("torre").torre(cx, cz, r, y0 + 0.2, y1, negra, 12, { piso: 4.2, filas: 8 }); m.usar("sillar").cilindro(cx, cz, r + 1.4, y1 - 1.4, y1, negra2, 12); }
    m.usar("pizarra").cono(cx, cz, T * 0.42, 168, 205, color("#1e1a1e"), 12);
    // el estandarte imperial en lo alto
    const E = P.estandarte || { fondo: "#3a0f14", franja: "#c23a3a" };
    m.usar("liso").cilindro(cx, cz, 0.4, 205, 222, color("#2a2426"), 5);
    m.usar("revoco").caja(cx + 4, cz, 8, 0.2, 213, 221, 0, color(E.franja)); m.caja(cx + 4, cz + 0.02, 8, 0.22, 216, 218, 0, color(E.fondo));
    agregar(m);
  }

  /* ---------------- forjas: chimeneas altas con la boca encendida y humo ---------------- */
  const bocas = new Malla(); const humoPos = [];
  {
    const m = new Malla().usar("sillar"), ladrillo = color("#4a3a36");
    for (const f of modelo.forjas) {
      const [x, z] = W3([f.x, f.y]);
      m.cilindro(x, z, 1.8, 0.2, f.alto, ladrillo, 8); m.cilindro(x, z, 2.2, f.alto - 1, f.alto, variar(ladrillo, -0.08), 8);
      bocas.usar("liso").caja(x + 2.4, z, 0.2, 2.2, 0.5, 2.6, 0, color("#ff8a3a"));
      for (let q = 0; q < 6; q++) humoPos.push([x + Math.cos(P.viento * Math.PI / 180 || 0) * q * 9 + (azar() - 0.5) * 4, f.alto + 3 + q * 6, z + Math.sin(P.viento * Math.PI / 180 || 0) * q * 9 + (azar() - 0.5) * 4, 3 + q * 2.2]);
    }
    agregar(m);
  }
  const matBocas = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: new THREE.Color(0x000000) });
  if (modelo.forjas.length) escena.add(new THREE.Mesh(bocas.geometria(), matBocas));
  // humo: bolas grises translúcidas que suben y se abren con el viento
  const matHumo = new THREE.MeshLambertMaterial({ color: 0x5a5450, transparent: true, opacity: 0.2, depthWrite: false });
  if (humoPos.length) {
    const humo = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), matHumo, humoPos.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), SC = new THREE.Vector3();
    humoPos.forEach(([x, y, z, r], i) => { Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 1.3); V.set(x, y, z); SC.set(r, r * 0.8, r); M.compose(V, Q, SC); humo.setMatrixAt(i, M); });
    humo.renderOrder = 2; escena.add(humo);
  }

  /* ---------------- foro: columnata, podio y montones de tributo ---------------- */
  {
    const m = new Malla(), piedra = color("#5a5452"), clara = color("#8a8276");
    for (const p of modelo.plazas) {
      for (const q of p.polys) {
        const Q4 = q.map(W3);
        for (let e = 0; e < 4; e++) { const a = Q4[e], b = Q4[(e + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(L / 5); for (let k = 1; k < n; k++) m.usar("sillar").cilindro(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, 0.55, 0.24, 6.5, clara, 8); }
      }
      const [x, z] = W3(p.centro);
      if (!p.mercado) {
        m.usar("sillar").caja(x, z, 16, 10, 0.24, 2.6, p.ang || 0, piedra);   // podio
        m.cilindro(x, z, 1.4, 2.6, 9, clara, 8); m.usar("liso").caja(x, z, 2.4, 2.4, 9, 11.5, 0, color("#8a7a5a"));
        m.usar("madera"); for (let k = 0; k < 18; k++) { const a = azar() * TAU, r = 12 + azar() * 16; m.caja(x + Math.cos(a) * r, z + Math.sin(a) * r, 1.4, 1, 0.24, 1.1 + (k % 3) * 0.5, a, color(k % 2 ? "#7a5e42" : "#c9b48a")); }
      }
    }
    agregar(m);
  }

  /* ---------------- campamentos de las legiones: empalizada, foso, tiendas y la del mando ---------------- */
  {
    const m = new Malla(), estaca = color("#6a5238"), lona = color("#d6ccb2"), lona2 = color("#c8bc9e"), foso = color("#5a4c38");
    for (const cm of modelo.campamentos) {
      const p = cm.poly.map(W3);
      for (let e = 0; e < 4; e++) {
        const a = p[e], b = p[(e + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        const nx = -Math.sin(ang) * 5, nz = Math.cos(ang) * 5, sale = Math.hypot(mx + nx - X(cm.x), mz + nz - Z(cm.y)) > Math.hypot(mx - X(cm.x), mz - Z(cm.y)) ? 1 : -1;
        // dos tramos, con la puerta en medio
        for (const sg of [-1, 1]) { const t = sg * (L / 4 + 3), cx2 = mx + Math.cos(ang) * t, cz2 = mz + Math.sin(ang) * t; m.usar("madera").caja(cx2, cz2, L / 2 - 6, 0.7, 0.2, 3.2, ang, estaca); m.usar("grano").caja(cx2 + nx * sale, cz2 + nz * sale, L / 2 - 6, 4, 0.05, 0.22, ang, foso); }
        for (const sg of [-1, 1]) { const cx2 = mx + Math.cos(ang) * sg * 4, cz2 = mz + Math.sin(ang) * sg * 4; m.usar("madera").caja(cx2, cz2, 2, 2, 0.2, 6.5, ang, estaca); }
      }
      for (const [tx, ty, ta] of cm.tiendas) { const [x, z] = W3([tx, ty]), c = Math.cos(ta), s = Math.sin(ta), pts = [[-2.6, -1.6], [2.6, -1.6], [2.6, 1.6], [-2.6, 1.6]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c]); m.usar("revoco").muros(pts, 0.2, 0.9, lona2); tejado(m, pts, 0.9, "dos-aguas", lona, 1.5, "revoco"); }
      const mp = cm.mando.map(W3); m.usar("revoco").muros(mp, 0.2, 2.6, color("#8a2a2a")); tejado(m, mp, 2.6, "dos-aguas", color("#6a1e1e"), 3, "revoco");
      const E = P.estandarte || { fondo: "#3a0f14", franja: "#c23a3a" }, [x, z] = W3([cm.x, cm.y]);
      m.usar("madera").cilindro(x + 18, z, 0.25, 0.2, 12, color("#2a2426"), 5); m.usar("revoco").caja(x + 19.6, z, 3, 0.12, 7.5, 11.5, 0, color(E.franja));
    }
    agregar(m);
  }

  // aire cargado de humo: la niebla empieza antes
  escena.fog.near = 700; escena.fog.far = 3400;

  /* ---------------- luces: forjas encendidas y el palacio de noche ---------------- */
  const focos = [];
  {
    const fs = modelo.forjas, elegidas = fs.length ? [fs[0], fs[Math.floor(fs.length / 3)], fs[Math.floor(fs.length * 2 / 3)], fs[fs.length - 1]] : [];
    for (const f of elegidas) { const [x, z] = W3([f.x, f.y]); const l = new THREE.PointLight(0xff8a3a, 0, 240, 1.6); l.position.set(x, 14, z); escena.add(l); focos.push(l); }
    const [cx, cz] = W3(C); const l = new THREE.PointLight(0xffb45a, 0, 300, 1.6); l.position.set(cx, 60, cz); escena.add(l); focos.push(l);
  }
  function luces(noche) {
    matBocas.emissive.set(noche ? 0xff7a2a : 0x401a08);
    matHumo.color.set(noche ? 0x3a3432 : 0x5a5450);
    for (const l of focos) l.intensity = noche ? 2.4 : 0;
  }
  return { luces };
}
