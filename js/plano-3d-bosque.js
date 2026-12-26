/* =============================================================================
   BOSQUE EN LA MAQUETA 3D (lo usa js/plano-3d.js cuando el modelo es de tipo "bosque")
   Suelo de musgo bajo el dosel, prado y campos al sur del linde, claros, ciénaga, arroyo
   con puentes, senderos de tierra, miles de copas instanciadas (frondosas y coníferas; solo
   los árboles de borde llevan tronco, que es lo único que se ve), maleza, rocas, troncos
   caídos, el corro de árboles viejos y las construcciones de cada sitio (choza, mansión,
   granero, fogatas). La niebla son capas de bruma pintadas con las manchas del plan.
   De noche: luciérnagas y fogatas encendidas. Lo menudo se oculta de lejos.
============================================================================= */
export function construirBosque(ctx) {
  const { THREE, Malla, tejado, color, variar, X, Z, pl, agregar, escena, MAT, modelo } = ctx;
  const P = modelo.plan, W = P.ancho, H = P.alto;
  const m = new Malla(), md = new Malla();       // md: detalle menudo que se oculta de lejos
  let semilla = 4471; const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; };
  const P3 = q => [X(q[0]), Z(q[1])];

  /* ---------------- suelos ---------------- */
  // abanico desde el centro: sirve para manchas que no son convexas (claros, charcas)
  const abanico = (mm, poly, y, c) => { const ce = poly.reduce((a, q) => [a[0] + q[0] / poly.length, a[1] + q[1] / poly.length], [0, 0]), [cx, cz] = P3(ce); for (let i = 0; i < poly.length; i++) { const a = P3(poly[i]), b = P3(poly[(i + 1) % poly.length]); mm.tri([cx, y, cz], [b[0], y, b[1]], [a[0], y, a[1]], c); } };
  // suelo de musgo hasta el linde, en franjas (el linde ondula)
  m.usar("hierba");
  const musgo = color("#5b6a40");
  for (let x = 0; x < W; x += 16) { const x2 = Math.min(W, x + 16), y1 = modelo.lindeY(x), y2 = modelo.lindeY(x2); m.quad([X(x), 0.06, Z(0)], [X(x2), 0.06, Z(0)], [X(x2), 0.06, Z(y2)], [X(x), 0.06, Z(y1)], musgo); }
  // el bosque sigue fuera del plano: musgo arriba y a los lados hasta el linde
  const FUERA = 900;
  m.quad([X(-FUERA), 0.06, Z(-FUERA)], [X(W + FUERA), 0.06, Z(-FUERA)], [X(W + FUERA), 0.06, Z(0)], [X(-FUERA), 0.06, Z(0)], musgo);
  for (const [xa, xb] of [[-FUERA, 0], [W, W + FUERA]]) for (let x = xa; x < xb; x += 30) { const x2 = Math.min(xb, x + 30); m.quad([X(x), 0.06, Z(0)], [X(x2), 0.06, Z(0)], [X(x2), 0.06, Z(modelo.lindeY(x2))], [X(x), 0.06, Z(modelo.lindeY(x))], musgo); }
  for (const s of modelo.sitios) if (s.tipo !== "granero") abanico(m.usar("hierba"), s.claro, 0.12, s.tipo === "quebrados" ? color("#948f62") : color("#8c9a5a"));
  // ciénaga: charcas oscuras con orilla de barro y juncos
  for (const ch of modelo.charcas) {
    abanico(m.usar("grano"), ch, 0.1, color("#4e4a34"));
    const c = ch.reduce((a, q) => [a[0] + q[0] / ch.length, a[1] + q[1] / ch.length], [0, 0]);
    abanico(m.usar("liso"), ch.map(q => [c[0] + (q[0] - c[0]) * 0.86, c[1] + (q[1] - c[1]) * 0.86]), 0.16, color("#3f5a58"));
    for (let i = 0; i < ch.length; i += 2) { const q = ch[i], [x, z] = P3(q); for (let k = 0; k < 3; k++) md.usar("liso").caja(x + (azar() - 0.5) * 3, z + (azar() - 0.5) * 3, 0.12, 0.12, 0.1, 1.2 + azar() * 1.2, azar() * 3, color("#6f7d48")); }
  }
  // cinta sobre el suelo (arroyo, orillas, senderos)
  const cinta = (mm, pts, w, col, y) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2;
      mm.quad([X(a[0] - nx), y, Z(a[1] - nz)], [X(a[0] + nx), y, Z(a[1] + nz)], [X(b[0] + nx), y, Z(b[1] + nz)], [X(b[0] - nx), y, Z(b[1] - nz)], col);
      mm.cilindro(X(b[0]), Z(b[1]), w / 2, y - 0.005, y, col, 8);
    }
  };
  if (modelo.arroyo) { const w = modelo.arroyo.ancho || 6; cinta(m.usar("grano"), modelo.arroyo.puntos, w + 3.5, color("#544733"), 0.13); cinta(m.usar("liso"), modelo.arroyo.puntos, w, color("#5d7e93"), 0.19); }
  for (const s of modelo.senderos) cinta(m.usar("grano"), s.puntos, s.ancho || 3, s.real ? color("#c9b48c") : color("#a48d66"), 0.24);
  for (const [x, y, a, w] of modelo.puentes) {
    const [cx, cz] = P3([x, y]), madera = color("#8a6a46");
    m.usar("madera").caja(cx, cz, 13, w + 0.6, 0.3, 0.75, a, madera);
    for (const lado of [-1, 1]) { const ox = -Math.sin(a) * (w / 2 + 0.2) * lado, oz = Math.cos(a) * (w / 2 + 0.2) * lado; m.caja(cx + ox, cz + oz, 13, 0.18, 0.75, 1.8, a, variar(madera, -0.08)); }
  }
  for (const p of modelo.parcelas) { m.usar("surcos"); let la = 0, ang = 0; for (let i = 0; i < p.poly.length; i++) { const a = p.poly[i], b = p.poly[(i + 1) % p.poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > la) { la = l; ang = Math.atan2(b[1] - a[1], b[0] - a[0]); } } m.ang = ang; m.poligono(pl(p.poly), 0.15, color(["#cfc48e", "#bfb77e", "#d6cc98", "#b8b47a"][Math.floor(p.tono * 4)])); }
  m.ang = 0;
  for (const c of modelo.cercas) for (let i = 0; i < c.length; i++) { const a = c[i], b = c[(i + 1) % c.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(L / 3); for (let k = 0; k < n; k++) { const q = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], [x, z] = P3(q); md.usar("madera").caja(x, z, 0.18, 0.18, 0, 1.3, 0, color("#7a5f40")); } const [mx, mz] = P3([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); md.caja(mx, mz, L, 0.1, 0.9, 1.05, Math.atan2(Z(b[1]) - Z(a[1]), X(b[0]) - X(a[0])), color("#7a5f40")); }

  /* ---------------- árboles: copas instanciadas; tronco solo en los de borde ---------------- */
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), EJE = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  // árboles de fuera del plano: más espaciados y algo mayores, para que el bosque no se corte en el borde
  const copasFuera = [];
  { let s = 9127; const az = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const dentro = modelo.copas.filter(c => !c[4] && c[1] < modelo.lindeY(c[0]));
    for (let i = 0; i < 16000 && dentro.length; i++) {
      const x = -900 + az() * (W + 1800), y = -900 + az() * 2400;
      if ((x >= 0 && x <= W && y >= 0) || y > modelo.lindeY(x) - 6) continue;
      const c = dentro[Math.floor(az() * dentro.length)]; copasFuera.push([x, y, c[2] * 1.6, c[3], 0]);
    } }
  const todas = modelo.copas.concat(copasFuera);
  const frondosas = todas.filter(c => c[3] !== 3), coniferas = todas.filter(c => c[3] === 3), conTronco = modelo.copas.filter(c => c[4]);
  const matCopa = new THREE.MeshLambertMaterial({ flatShading: true });
  const geoFrondosa = new THREE.IcosahedronGeometry(1, 0);
  const geoConifera = (() => { const a = new THREE.ConeGeometry(1, 1.6, 7, 1, true); a.translate(0, 0.8, 0); const b = new THREE.ConeGeometry(0.72, 1.3, 7, 1, true); b.translate(0, 1.55, 0); const P = [], N = []; for (const g of [a, b]) { const n = g.toNonIndexed(); P.push(...n.attributes.position.array); } const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.computeVertexNormals(); return geo; })();
  const tonosF = [0x6e8a4c, 0x5e7a44, 0x7f9656].map(c => new THREE.Color(c)), tonoC = new THREE.Color(0x3f5a36);
  const alturaTronco = r => 6 + r * 0.55;
  const instanciar = (lista, geo, poner) => { if (!lista.length) return null; const im = new THREE.InstancedMesh(geo, matCopa, lista.length); lista.forEach((c, i) => poner(c, i, im)); im.castShadow = true; im.receiveShadow = true; escena.add(im); return im; };
  instanciar(frondosas, geoFrondosa, ([x, y, r, t], i, im) => {
    const h = alturaTronco(r); Q.setFromAxisAngle(EJE, (i * 2.399) % 6.28); V.set(X(x), h + r * 0.55, Z(y)); S.set(r, r * (0.72 + ((i * 13) % 7) * 0.03), r);
    M.compose(V, Q, S); im.setMatrixAt(i, M); col.copy(tonosF[t % 3]).offsetHSL(((i * 7) % 5 - 2) * 0.006, 0, ((i * 11) % 9 - 4) * 0.012); im.setColorAt(i, col);
  });
  instanciar(coniferas, geoConifera, ([x, y, r], i, im) => {
    Q.setFromAxisAngle(EJE, (i * 1.7) % 6.28); V.set(X(x), 3.5, Z(y)); S.set(r * 0.85, r * 2.1, r * 0.85);
    M.compose(V, Q, S); im.setMatrixAt(i, M); col.copy(tonoC).offsetHSL(0, 0, ((i * 11) % 9 - 4) * 0.012); im.setColorAt(i, col);
  });
  const geoTronco = new THREE.CylinderGeometry(0.75, 1, 1, 6, 1, true); geoTronco.translate(0, 0.5, 0);
  const troncosIM = new THREE.InstancedMesh(geoTronco, new THREE.MeshLambertMaterial({ color: 0x5a4632, flatShading: true }), Math.max(1, conTronco.length));
  conTronco.forEach(([x, y, r, t], i) => { const h = t === 3 ? 4 : alturaTronco(r) + r * 0.2; Q.identity(); V.set(X(x), 0, Z(y)); S.set(0.28 + r * 0.04, h, 0.28 + r * 0.04); M.compose(V, Q, S); troncosIM.setMatrixAt(i, M); });
  troncosIM.count = conTronco.length; troncosIM.castShadow = true; escena.add(troncosIM);
  // maleza: matas bajas (octaedros), solo de cerca
  const matMaleza = new THREE.MeshLambertMaterial({ flatShading: true });
  const maleza = modelo.maleza.length ? new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), matMaleza, modelo.maleza.length) : null;
  if (maleza) { modelo.maleza.forEach(([x, y, r], i) => { Q.setFromAxisAngle(EJE, i * 0.7); V.set(X(x), r * 0.5, Z(y)); S.set(r, r * 0.75, r); M.compose(V, Q, S); maleza.setMatrixAt(i, M); col.set(0x7d8f50).offsetHSL(0, 0, ((i * 7) % 9 - 4) * 0.015); maleza.setColorAt(i, col); }); escena.add(maleza); }
  // rocas
  const rocas = modelo.rocas.length ? new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ flatShading: true }), modelo.rocas.length) : null;
  if (rocas) { modelo.rocas.forEach(([x, y, r, a], i) => { Q.setFromAxisAngle(EJE, a); V.set(X(x), r * 0.3, Z(y)); S.set(r, r * 0.65, r * 0.85); M.compose(V, Q, S); rocas.setMatrixAt(i, M); col.set(i % 3 ? 0x8d887c : 0x7c8466); rocas.setColorAt(i, col); }); rocas.castShadow = true; rocas.receiveShadow = true; escena.add(rocas); }
  // troncos caídos y tocones
  for (const [x, y, l, a] of modelo.troncos) { const [cx, cz] = P3([x, y]); md.usar("madera").caja(cx, cz, l, 1.1, 0, 1.0, a, color("#6e5638")); }
  for (const [x, y, r] of modelo.tocones) { const [cx, cz] = P3([x, y]); md.usar("liso").cilindro(cx, cz, r, 0, 1.2 + r, color("#7a6244"), 7); md.cilindro(cx, cz, r * 0.9, 1.2 + r, 1.25 + r, color("#b39a72"), 7); }

  /* ---------------- el corro de árboles viejos ---------------- */
  for (const [gx, gy, r] of modelo.gigantes) {
    const [x, z] = P3([gx, gy]), corteza = color("#5c4a36"), h = 26;
    m.usar("liso").cilindro(x, z, 3.2, 0, 3, variar(corteza, -0.04), 9); m.cilindro(x, z, 2.4, 3, h, corteza, 9);
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28 + gx * 0.01; md.usar("liso").caja(x + Math.cos(a) * 4, z + Math.sin(a) * 4, 5, 1.1, 0, 1.2, a, variar(corteza, -0.06)); }   // raíces
    m.usar("hierba");
    for (const [dx, dy, dz, k] of [[0, h + 4, 0, 1], [r * 0.45, h + 1, r * 0.2, 0.7], [-r * 0.4, h + 2, -r * 0.3, 0.72], [r * 0.1, h + 7, -r * 0.35, 0.6]]) {
      const g = new THREE.IcosahedronGeometry(r * k, 1); const pos = g.toNonIndexed().attributes.position.array, c = color(k === 1 ? "#4c6640" : "#587449");
      for (let i = 0; i < pos.length; i += 9) m.tri([x + dx + pos[i], dy + pos[i + 1] * 0.75, z + dz + pos[i + 2]], [x + dx + pos[i + 3], dy + pos[i + 4] * 0.75, z + dz + pos[i + 5]], [x + dx + pos[i + 6], dy + pos[i + 7] * 0.75, z + dz + pos[i + 8]], c);
    }
  }

  /* ---------------- construcciones ---------------- */
  const luces = [], fuegoM = new Malla();
  for (const c of modelo.construcciones) {
    const ang = Math.atan2(Math.sin(c.ang), Math.cos(c.ang)), p = pl(c.poly);
    if (c.tipo === "choza") {
      const piedra = color("#8c8476"), madera = color("#6e5638"), paja = color("#8f7a4c");
      m.usar("sillar").muros(p, 0, 1.2, piedra); m.usar("madera").muros(p, 1.2, 3.1, madera);
      tejado(m, p, 3.1, "dos-aguas", paja, 3, "teja");
      const [hx, hz] = P3(c.huerto.reduce((a, q) => [a[0] + q[0] / 4, a[1] + q[1] / 4], [0, 0]));
      abanico(md.usar("grano"), c.huerto, 0.18, color("#6a5a3a"));
      for (let k = 0; k < 10; k++) md.usar("liso").caja(hx + (azar() - 0.5) * 7, hz + (azar() - 0.5) * 4, 0.6, 0.6, 0.18, 0.7, 0, color(["#6d8a4a", "#8a6a9a", "#9aa05a"][k % 3]));
    } else if (c.tipo === "mansion") {
      const piedra = color("#6c6872"), pizarra = color("#3e3c46"), hiedra = color("#4c6a3c");
      for (const [poly, h] of [[p, c.alto], [pl(c.ala), c.alto * 0.8]]) {
        m.usar("palacio").fachada(poly, 0, h, piedra, { vano: 4.5, piso: 3.8, filas: 8 });
        if (poly.length === 4) tejado(m, poly, h, "cuatro-aguas", pizarra, 8, "pizarra"); else m.usar("pizarra").poligono(poly, h, pizarra);
      }
      for (const t of c.torres) { const [x, z] = P3(t); m.usar("torre").torre(x, z, 3.6, 0, c.alto + 6, variar(piedra, -0.03), 10, { piso: 3.6, vano: 4 }); m.usar("pizarra").cono(x, z, 4.2, c.alto + 6, c.alto + 17, pizarra, 10); }
      // hiedra en las paredes y la verja de hierro con su puerta
      for (let k = 0; k < 14; k++) { const i = Math.floor(azar() * 4), a = p[i], b = p[(i + 1) % 4], t = azar(), x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; md.usar("hierba").caja(x, z, 2 + azar() * 3, 0.4, 0, 3 + azar() * 6, Math.atan2(b[1] - a[1], b[0] - a[0]), hiedra); }
      const verja = c.verja;
      for (let i = 0; i < 4; i++) { const a = verja[i], b = verja[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(L / 2.2); for (let k = 0; k < n; k++) { const q = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]; if (c.puerta && Math.hypot(q[0] - c.puerta[0], q[1] - c.puerta[1]) < 3) continue; const [x, z] = P3(q); md.usar("liso").cilindro(x, z, 0.08, 0, 2.4, color("#24222a"), 4, false); } const [mx, mz] = P3([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); md.caja(mx, mz, L, 0.08, 2.1, 2.2, Math.atan2(Z(b[1]) - Z(a[1]), X(b[0]) - X(a[0])), color("#24222a")); }
      if (c.puerta) { const [x, z] = P3(c.puerta); for (const lado of [-1, 1]) m.usar("sillar").caja(x + Math.cos(ang) * 3.2 * lado, z + Math.sin(ang) * 3.2 * lado, 1.2, 1.2, 0, 3.2, ang, piedra); }
      // árboles muertos del jardín
      for (let k = 0; k < 6; k++) { const q = [c.centro[0] + (azar() - 0.5) * 70, c.centro[1] + (azar() - 0.2) * 50]; if (Math.hypot(q[0] - c.centro[0], q[1] - c.centro[1]) < 24) continue; const [x, z] = P3(q); md.usar("liso").cilindro(x, z, 0.35, 0, 6, color("#3e3630"), 5); for (let j = 0; j < 3; j++) { const a = azar() * 6.28; md.caja(x + Math.cos(a) * 1.2, z + Math.sin(a) * 1.2, 2.6, 0.18, 4 + j, 4.3 + j, a, color("#3e3630")); } }
      // el hundimiento: el suelo cedió y debajo asoma la carne
      const [hx, hy, hr] = c.hundimiento, [x, z] = P3([hx, hy]);
      m.usar("liso").cilindro(x, z, hr, 0.05, 0.2, color("#2a2420"), 16); m.cilindro(x, z, hr * 0.8, 0.18, 0.22, color("#5a2a2c"), 16); m.cilindro(x, z, hr * 0.5, 0.2, 0.24, color("#120c0c"), 16);
      luces.push({ x, z, y: c.alto * 0.6, color: 0x9ab4a0, fuerza: 0.6 });   // una ventana con luz fría
    } else if (c.tipo === "circo") {
      // carpas a rayas: paredes y techo por gajos de dos colores, con un banderín arriba
      const rojo = color("#a83c34"), crema = color("#e9dcbc"), oro = color("#e6c25a");
      const carpa = (q, r, alto, n) => {
        const [x, z] = P3(q), g = m.usar("liso");
        for (let i = 0; i < n; i++) {
          const a = i / n * 6.2832 + c.ang, b = (i + 1) / n * 6.2832 + c.ang, col = i % 2 ? crema : rojo;
          const A = [x + Math.cos(a) * r, z + Math.sin(a) * r], B = [x + Math.cos(b) * r, z + Math.sin(b) * r], h = alto * 0.45;
          g.tri([A[0], 0, A[1]], [B[0], 0, B[1]], [B[0], h, B[1]], col); g.tri([A[0], 0, A[1]], [B[0], h, B[1]], [A[0], h, A[1]], col);
          g.tri([A[0], h, A[1]], [B[0], h, B[1]], [x, alto, z], col);
        }
        md.usar("liso").cilindro(x, z, 0.18, alto, alto + 4, color("#3e3224"), 5); md.cono(x, z, 0.9, alto + 3, alto + 5, oro, 6);
      };
      carpa(c.centro, c.radio, 24, 20);
      for (const p of c.carpas) carpa(p.centro, p.radio, p.radio * 0.9, 12);
      for (const f of c.faroles) { const [x, z] = P3(f); md.usar("liso").cilindro(x, z, 0.14, 0, 4, color("#3e3224"), 5); fuegoM.cono(x, z, 0.6, 3.8, 5, color("#ffd76a"), 6); }
      for (const q of [c.centro, c.entrada, c.carpas[2].centro]) { const [x, z] = P3(q); luces.unshift({ x, z, y: 14, color: 0xffd27a, fuerza: 3 }); }
    } else if (c.tipo === "granero") {
      const madera = color("#8a4a32");
      m.usar("madera").muros(p, 0, 5.2, madera); tejado(m, p, 5.2, "dos-aguas", color("#5a4434"), 4, "teja");
      const [x, z] = P3(c.centro); md.usar("liso").caja(x + Math.cos(ang) * 14, z + Math.sin(ang) * 14, 2.2, 1.6, 0, 1.4, ang, color("#cfb56a")); md.caja(x + Math.cos(ang) * 14, z + Math.sin(ang) * 14 + 2, 2.2, 1.6, 0, 1.4, ang + 0.3, color("#c4aa5e"));
    }
  }
  // fogatas: anillo de piedras, leña y la llama (se enciende de noche)
  for (const [fx, fy, t] of modelo.fuegos) {
    const [x, z] = P3([fx, fy]);
    if (t === "chimenea") { m.usar("sillar").caja(x, z, 1.2, 1.2, 2.5, 6.4, 0, color("#7a7268")); for (let k = 0; k < 4; k++) md.usar("liso").cilindro(x + k * 0.5, z - k * 0.4, 0.6 + k * 0.35, 6.6 + k * 1.3, 7.4 + k * 1.3, color("#cfcac2"), 7); continue; }
    for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28; m.usar("liso").caja(x + Math.cos(a) * 1.5, z + Math.sin(a) * 1.5, 0.6, 0.5, 0, 0.4, a, color("#7d776c")); }
    fuegoM.cono(x, z, 0.9, 0.3, 2.2, color("#ffb04a"), 6); fuegoM.cono(x, z, 0.5, 0.5, 2.8, color("#ffe08a"), 5);
    luces.push({ x, z, y: 2.5, color: 0xffa045, fuerza: 2.4 });
  }
  const matFuego = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: new THREE.Color(0x000000) });
  const mallaFuego = new THREE.Mesh(fuegoM.geometria(), matFuego); escena.add(mallaFuego);
  const puntos = luces.slice(0, 6).map(l => { const pl2 = new THREE.PointLight(l.color, 0, 90, 1.6); pl2.position.set(l.x, l.y, l.z); pl2.userData.fuerza = l.fuerza; escena.add(pl2); return pl2; });

  /* ---------------- bruma: capas con las manchas de niebla del plan ---------------- */
  const capas = [];
  {
    const k = 1024 / W, cw = 1024, ch = Math.ceil(H * k);
    const lienzo = document.createElement("canvas"); lienzo.width = cw; lienzo.height = ch; const g = lienzo.getContext("2d");
    for (const n of modelo.niebla) {
      const rx = (n.rx || n.r || 200) * k, ry = (n.ry || (n.r || 200) * 0.7) * k, gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      gr.addColorStop(0, `rgba(236,238,230,${0.85 * (n.opacidad || 1)})`); gr.addColorStop(0.6, `rgba(236,238,230,${0.35 * (n.opacidad || 1)})`); gr.addColorStop(1, "rgba(236,238,230,0)");
      g.save(); g.translate(n.x * k, n.y * k); g.scale(rx, ry); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill(); g.restore();
    }
    // jirones: manchas pequeñas que rompen la forma
    for (let i = 0; i < 260; i++) { const x = azar() * cw, y = azar() * ch * 0.9, r = 10 + azar() * 40; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(236,238,230,.22)"); gr.addColorStop(1, "rgba(236,238,230,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    const tx = new THREE.CanvasTexture(lienzo); tx.colorSpace = THREE.SRGBColorSpace;
    for (const [y, op] of [[5, 0.55], [12, 0.4], [21, 0.3]]) {
      const capa = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tx, transparent: true, opacity: op, depthWrite: false }));
      capa.rotation.x = -Math.PI / 2; capa.position.set(0, y, 0); capa.renderOrder = 3; escena.add(capa); capas.push(capa);
    }
  }
  /* ---------------- luciérnagas (solo de noche) ---------------- */
  const pos = [];
  for (const s of modelo.sitios) for (let k = 0; k < 40; k++) { const a = azar() * 6.28, d = Math.sqrt(azar()) * (s.radio || 30); pos.push(X(s.x + Math.cos(a) * d), 1 + azar() * 5, Z(s.y + Math.sin(a) * d)); }
  if (modelo.arroyo) for (let i = 0; i < modelo.arroyo.puntos.length; i += 2) { const q = modelo.arroyo.puntos[i]; for (let k = 0; k < 3; k++) pos.push(X(q[0] + (azar() - 0.5) * 30), 0.8 + azar() * 4, Z(q[1] + (azar() - 0.5) * 30)); }
  const gl = new THREE.BufferGeometry(); gl.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  const luciernagas = new THREE.Points(gl, new THREE.PointsMaterial({ color: 0xd8f07a, size: 1.6, sizeAttenuation: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  luciernagas.visible = false; escena.add(luciernagas);

  agregar(m);
  const mallaDetalle = agregar(md);
  return {
    detalle: [mallaDetalle, maleza].filter(Boolean),
    niebla: { color: 0xb9c1b4, cerca: 260, lejos: 2600 },
    luces(noche) { matFuego.emissive.set(noche ? 0xff8a2a : 0x6a3a10); for (const l of puntos) l.intensity = noche ? l.userData.fuerza : 0; luciernagas.visible = noche; for (const c of capas) c.material.color.set(noche ? 0x6a7488 : 0xffffff); }
  };
}
