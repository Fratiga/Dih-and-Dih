/* =============================================================================
   MAQUETA 3D DE LAS CIUDADES DE FOSA (Sepulkrad). La monta js/plano-3d.js cuando modelo.tipo es "fosa".
   - Arriba: manzanas y plazas, pretil del borde, torres de hueso, púas sobre el cerco,
     la tapia del recinto de los humanos, Karnhold en el borde y estandartes en las puertas.
   - La fosa: paredes con nichos (las del nivel de los osarios, de cráneos), terrazas, canales
     y cascadas de lodo verde, criptas habitadas, rampas talladas en la pared, puentes con
     pilares, la columna de vértebras, la isla con el Trono de Ceniza, el pozo tapado y el lodo.
   - Gente en la fosa: muertos y algún vivo andando por las terrazas, las rampas y los puentes.
   Devuelve { grupo, actualizar(dt), luces(noche), cuantos() }.
============================================================================= */
export function construirFosa(ctx) {
  const { THREE, Malla, tejado, color, variar, X, Z, agregar, escena, modelo } = ctx;
  const P = modelo.plan, F = modelo.fosa, C = modelo.centro;
  const cx = X(C[0]), cz = Z(C[1]), TAU = Math.PI * 2;
  const pol = (r, a) => [cx + Math.cos(a) * r, cz + Math.sin(a) * r];
  const enMundo = q => [X(q[0]), Z(q[1])];
  let semilla = 4471; const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; };
  const difAng = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const nivelY = t => -F.prof * (t + 1);   // suelo de la terraza t

  // franja de un sector anular dibujado por plano-fosa (mitad exterior, mitad interior al revés): sin triángulos que se salgan
  function sectorSuelo(m, poly, y, col) {
    const n = poly.length / 2, Q = poly.map(enMundo);
    for (let k = 0; k < n - 1; k++) { const o0 = Q[k], o1 = Q[k + 1], i0 = Q[2 * n - 1 - k], i1 = Q[2 * n - 2 - k]; m.quad([o0[0], y, o0[1]], [o1[0], y, o1[1]], [i1[0], y, i1[1]], [i0[0], y, i0[1]], col); }
  }
  // anillo horizontal (de r0 a r1) a la altura y
  function anillo(m, r0, r1, y, col, n = 160, a0 = 0, a1 = TAU) {
    for (let k = 0; k < n; k++) { const a = a0 + (a1 - a0) * k / n, b = a0 + (a1 - a0) * (k + 1) / n, A0 = pol(r0, a), A1 = pol(r1, a), B0 = pol(r0, b), B1 = pol(r1, b); m.quad([A0[0], y, A0[1]], [B0[0], y, B0[1]], [B1[0], y, B1[1]], [A1[0], y, A1[1]], k % 2 ? col : variar(col, 0.012)); }
  }
  // pared cilíndrica de radio r entre y0 e y1
  function pared(m, r, y0, y1, col, n = 160, a0 = 0, a1 = TAU) {
    for (let k = 0; k < n; k++) { const a = a0 + (a1 - a0) * k / n, b = a0 + (a1 - a0) * (k + 1) / n, A = pol(r, a), B = pol(r, b); m.quad([A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]], variar(col, (k % 3) * 0.012 - 0.01)); }
  }
  // prisma de cuatro caras entre dos puntos cualesquiera (huesos, púas y costillas inclinadas)
  const V3 = THREE.Vector3, arriba = new V3(0, 1, 0), lado = new V3(1, 0, 0);
  function hueso(m, A, B, r0, r1, col) {
    const a = new V3(...A), b = new V3(...B), d = b.clone().sub(a).normalize();
    const u = new V3().crossVectors(d, Math.abs(d.y) > 0.9 ? lado : arriba).normalize(), v = new V3().crossVectors(d, u).normalize();
    const anillo4 = (c, r) => [0, 1, 2, 3].map(i => { const t = i / 4 * TAU + Math.PI / 4; return c.clone().addScaledVector(u, Math.cos(t) * r).addScaledVector(v, Math.sin(t) * r).toArray(); });
    const ra = anillo4(a, r0), rb = anillo4(b, r1);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; m.quad(ra[i], ra[j], rb[j], rb[i], variar(col, i % 2 ? -0.05 : 0.03)); }
    if (r1 > 0.05) m.quad(rb[0], rb[1], rb[2], rb[3], col);
  }

  const grupoVida = new THREE.Group(); grupoVida.visible = false; escena.add(grupoVida);
  const lodoCol = color("#3e6226");
  const matLodo = new THREE.MeshLambertMaterial({ color: 0x36522a, emissive: 0x060e02 });
  const matCae = new THREE.MeshLambertMaterial({ color: 0x587a3c, emissive: 0x081404, side: THREE.DoubleSide });
  const malla = (m, mat) => { const me = new THREE.Mesh(m.geometria(), mat); me.receiveShadow = true; escena.add(me); return me; };

  /* ---------------- superficie: manzanas, plazas y pretil ---------------- */
  {
    const m = new Malla().usar("grano"), S = P.suelo || {}, man = color(S.manzana || "#a39b89"), rec = color("#b6a888");
    if (S.empedrado) { m.usar("empedrado"); anillo(m, F.radio, modelo.rCerco, 0.1, color(S.empedrado), 200); m.usar("grano"); }   // las calles de la ciudad, enlosadas
    for (const z of modelo.manzanas) sectorSuelo(m, z.poly, 0.18, z.recinto ? rec : variar(man, (z.poly[0][0] % 7) * 0.004));
    m.usar("empedrado"); const losa = color("#c3bcac");
    for (const p of modelo.plazas) if (p.poly) sectorSuelo(m, p.poly, 0.24, losa);
    // la ronda del borde, enlosada
    anillo(m, F.radio, modelo.anillos[0] + modelo.anchoRonda / 2, 0.22, color("#bdb5a3"));
    agregar(m, false);
  }
  {
    // pretil del borde: hueco en los puentes y donde empieza la primera rampa
    const m = new Malla().usar("sillar"), col = color("#7a746c"), n = 200, r1 = F.rampas[0];
    for (let k = 0; k < n; k++) {
      const a = k / n * TAU, b = (k + 1) / n * TAU, am = (a + b) / 2;
      if (F.puentes.some(p => difAng(am, p.a) * F.radio < p.ancho / 2 + 0.5) || difAng(am, r1.a0) * F.radio < 6) continue;
      const A = pol(F.radio + 0.8, a), B = pol(F.radio + 0.8, b), c = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
      m.caja(c[0], c[1], Math.hypot(B[0] - A[0], B[1] - A[1]) + 0.1, 1.1, 0.2, 1.4, Math.atan2(B[1] - A[1], B[0] - A[0]), col);
      if (k % 10 === 0) m.caja(c[0], c[1], 1.4, 1.4, 0.2, 2.2, 0, variar(col, -0.04));
    }
    agregar(m);
  }

  /* ---------------- la fosa: paredes con nichos, terrazas, canales y criptas ---------------- */
  const tonosPared = ["#77716a", "#a89e88", "#5f5a56", "#4f4b48"];   // el segundo es el de los osarios: hueso
  const tonosSuelo = ["#8d877c", "#7c766c", "#6c675f", "#5d5952"];
  {
    const m = new Malla(), nicho = color("#1c1a1b");
    for (let t = 0; t <= F.terrazas.length; t++) {
      const r = F.bordes[t], y0 = t === F.terrazas.length ? F.fondo : nivelY(t), y1 = t === 0 ? 0 : nivelY(t - 1);
      const osario = t === 1, col = color(tonosPared[t % tonosPared.length]);
      m.usar(osario ? "roca" : "sillar"); pared(m, r, y0 - 0.5, y1, col, Math.round(r * 0.55));
      // nichos de las catacumbas en filas (en los osarios, además, cráneos entre fila y fila)
      m.usar("liso");
      const filas = Math.max(1, Math.floor((y1 - y0 - 5) / 5)), paso = 3.8, nN = Math.floor(TAU * r / paso);
      const cae = t > 0 ? F.terrazas[t - 1].cascadas : [];
      for (let f = 0; f < filas; f++) {
        const yb = y0 + 3 + f * 5;
        for (let k = 0; k < nN; k++) {
          const a = (k + (f % 2) * 0.5) / nN * TAU;
          if (cae.some(c => difAng(a, c) * r < 5)) continue;
          if (azar() < 0.12) continue;
          const da = 0.8 / r, A = pol(r - 0.08, a - da), B = pol(r - 0.08, a + da);
          m.quad([A[0], yb, A[1]], [B[0], yb, B[1]], [B[0], yb + 2.4, B[1]], [A[0], yb + 2.4, A[1]], nicho);
          if (osario) { const cra = color(azar() < 0.5 ? "#e2d8c0" : "#d2c8ae"); for (const dy of [2.9, 3.7]) for (const s of [-1.2, 0, 1.2]) { const p = pol(r - 0.15, a + (s + (dy > 3 ? 0.6 : 0)) / r); m.caja(p[0], p[1], 0.62, 0.4, yb + dy, yb + dy + 0.6, a + Math.PI / 2, cra); } }
        }
      }
    }
    agregar(m);
  }
  {
    const m = new Malla();
    F.terrazas.forEach(t => {
      const suelo = color(tonosSuelo[t.i % tonosSuelo.length]);
      m.usar("grano"); anillo(m, t.int, t.ext, t.y, suelo, Math.round(t.ext * 0.5));
      // bordillos del canal
      m.usar("sillar"); const bord = color("#4f4a46");
      pared(m, t.canal - 3.4, t.y, t.y + 0.6, bord, 140); pared(m, t.canal + 3.4, t.y, t.y + 0.6, bord, 140);
      anillo(m, t.int, t.canal - 3.4, t.y + 0.6, variar(bord, 0.05), 140);
    });
    agregar(m, false);
    // lodo de los canales y caños que llevan al canal lo que cae de arriba
    const L = new Malla();
    F.terrazas.forEach(t => {
      anillo(L, t.canal - 3.2, t.canal + 3.2, t.y + 0.35, lodoCol, 140);
      for (const a of t.cae) { const da = 2 / t.ext; for (let k = 0; k < 6; k++) { const r0 = t.canal + 3 + (t.ext - 3 - t.canal - 3) * k / 6, r1 = t.canal + 3 + (t.ext - 3 - t.canal - 3) * (k + 1) / 6; const A0 = pol(r0, a - da), A1 = pol(r0, a + da), B0 = pol(r1, a - da), B1 = pol(r1, a + da); L.quad([A0[0], t.y + 0.3, A0[1]], [A1[0], t.y + 0.3, A1[1]], [B1[0], t.y + 0.3, B1[1]], [B0[0], t.y + 0.3, B0[1]], lodoCol); } }
    });
    malla(L, matLodo);
    // cascadas: caen del canal por la pared hasta el nivel de abajo (o al lodo del fondo)
    const K = new Malla(), cae = color("#7fb04a"), espuma = color("#b8e07a");
    F.terrazas.forEach((t, i) => {
      const yAbajo = i === F.terrazas.length - 1 ? F.fondo + 0.6 : nivelY(i + 1);
      for (const a of t.cascadas) {
        for (let s = -2; s < 2; s++) {
          const a0 = a + s * 0.9 / t.int, a1 = a + (s + 1) * 0.9 / t.int, A = pol(t.int - 0.7 - Math.abs(s + 0.5) * 0.15, a0), B = pol(t.int - 0.7 - Math.abs(s + 0.5) * 0.15, a1);
          K.quad([A[0], yAbajo, A[1]], [B[0], yAbajo, B[1]], [B[0], t.y + 0.4, B[1]], [A[0], t.y + 0.4, A[1]], s % 2 ? cae : variar(cae, 0.05));
        }
        const q = pol(t.int - 3, a); K.cilindro(q[0], q[1], 3.2, yAbajo + 0.1, yAbajo + 0.55, espuma, 9);
        const lab = pol(t.int + 1.5, a); K.caja(lab[0], lab[1], 4, 3.6, t.y + 0.3, t.y + 0.5, a, cae);
      }
    });
    malla(K, matCae);
  }
  {
    // criptas habitadas: piedra oscura, tejado de losas y una puerta negra hacia el paso
    const m = new Malla(), puerta = color("#151314");
    F.terrazas.forEach(t => {
      const muro = color(["#8a847a", "#b0a690", "#6e6962", "#5e5a55"][t.i % 4]), losa = color(["#8e8894", "#a39a84", "#7c7682", "#6e6974"][t.i % 4]);
      const medio = (t.ext + t.int) / 2;
      for (const c of t.casas) {
        const p = c.poly.map(enMundo), y = t.y, h = y + c.alto;
        m.usar("sillar").muros(p, y, h, variar(muro, (p[0][0] % 5) * 0.01 - 0.02));
        tejado(m, p, h, "dos-aguas", losa, 2.2, "pizarra");
        const rc = Math.hypot(...[(p[0][0] + p[2][0]) / 2 - cx, (p[0][1] + p[2][1]) / 2 - cz]);
        const [A, B] = rc < medio ? [p[0], p[1]] : [p[2], p[3]];   // la cara que da al paso del medio
        const mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2, dx = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dx, dz) || 1;
        const nx = -dz / l * 0.08 * (rc < medio ? -1 : 1), nz = dx / l * 0.08 * (rc < medio ? -1 : 1), ux = dx / l * 0.9, uz = dz / l * 0.9;
        m.usar("liso").quad([mx - ux + nx, y, mz - uz + nz], [mx + ux + nx, y, mz + uz + nz], [mx + ux + nx, y + 2.6, mz + uz + nz], [mx - ux + nx, y + 2.6, mz - uz + nz], puerta);
      }
    });
    agregar(m);
  }

  /* ---------------- rampas, pasarelas sobre los canales y la calzada del fondo ---------------- */
  {
    const m = new Malla(), piedra = color("#a59d8e"), cuna = color("#6e6862");
    for (const q of F.rampas) {
      const n = 28, yB = q.y1;
      for (let k = 0; k < n; k++) {
        const a = q.a0 + (q.a1 - q.a0) * k / n, b = q.a0 + (q.a1 - q.a0) * (k + 1) / n, ya = q.y0 + (q.y1 - q.y0) * k / n, yb = q.y0 + (q.y1 - q.y0) * (k + 1) / n;
        const Ae = pol(q.r + q.ancho / 2 + 0.6, a), Ai = pol(q.r - q.ancho / 2, a), Be = pol(q.r + q.ancho / 2 + 0.6, b), Bi = pol(q.r - q.ancho / 2, b);
        m.usar("empedrado").quad([Ae[0], ya, Ae[1]], [Be[0], yb, Be[1]], [Bi[0], yb, Bi[1]], [Ai[0], ya, Ai[1]], variar(piedra, k % 2 ? 0.02 : -0.02));
        // la cuña de piedra bajo la rampa y su pretil
        m.usar("sillar").quad([Ai[0], yB, Ai[1]], [Bi[0], yB, Bi[1]], [Bi[0], yb, Bi[1]], [Ai[0], ya, Ai[1]], cuna);
        m.quad([Ai[0], ya, Ai[1]], [Bi[0], yb, Bi[1]], [Bi[0], yb + 1.1, Bi[1]], [Ai[0], ya + 1.1, Ai[1]], variar(cuna, 0.06));
      }
      if (q.nivel === 1) continue;
      // pasarela sobre el canal de la terraza de arriba, para llegar a la rampa
      const t = F.terrazas[q.nivel - 2], A = pol(t.canal + 7, q.a0 + 2 / t.int), B = pol(t.int - 2, q.a0 + 2 / t.int);
      m.usar("madera").caja((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, Math.hypot(B[0] - A[0], B[1] - A[1]), 7, t.y + 0.4, t.y + 0.9, Math.atan2(B[1] - A[1], B[0] - A[0]), color("#6a5a48"));
    }
    // calzada sobre el lodo, de la última rampa a la isla, con postes
    const Zc = F.calzada, A = pol(Zc.de, Zc.a), B = pol(Zc.a2, Zc.a), L = Math.hypot(B[0] - A[0], B[1] - A[1]), ang = Math.atan2(B[1] - A[1], B[0] - A[0]);
    m.usar("sillar").caja((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, L, Zc.ancho, F.fondo, F.fondo + 1.3, ang, color("#6a645c"));
    for (let k = 0; k <= 6; k++) for (const s of [-1, 1]) { const p = [A[0] + (B[0] - A[0]) * k / 6 + Math.cos(ang + Math.PI / 2) * s * Zc.ancho / 2, A[1] + (B[1] - A[1]) * k / 6 + Math.sin(ang + Math.PI / 2) * s * Zc.ancho / 2]; m.usar("madera").cilindro(p[0], p[1], 0.25, F.fondo + 1.3, F.fondo + 3.2, color("#3a3230"), 5); }
    agregar(m);
  }

  /* ---------------- el fondo: lodo, isla, Trono de Ceniza y pozo tapado ---------------- */
  {
    const L = new Malla(); anillo(L, F.isla - 1, F.fondoR, F.fondo + 0.6, lodoCol, 120);
    // burbujas y manchas más claras
    for (let k = 0; k < 60; k++) { const a = azar() * TAU, r = F.isla + 4 + azar() * (F.fondoR - F.isla - 8), p = pol(r, a); L.cilindro(p[0], p[1], 0.6 + azar() * 2.2, F.fondo + 0.6, F.fondo + 0.68, color(azar() < 0.5 ? "#7fb04a" : "#a8d070"), 8); }
    malla(L, matLodo);
    const m = new Malla();
    m.usar("roca").cilindro(cx, cz, F.isla, F.fondo - 1, F.fondo + 2, color("#55504c"), 48);
    m.usar("empedrado"); anillo(m, F.columna, F.isla - 3, F.fondo + 2.05, color("#6c665e"), 60);
    // el Trono: una sala de piedra de ceniza pegada a la columna, con dos agujas y la entrada hacia fuera
    const at = F.anguloTrono, r0 = F.columna - 2, r1 = F.isla - 6, ancho = 36, alto = 21, ceniza = color("#5c5652"), oscura = color("#3a3634");
    const c = Math.cos(at), s = Math.sin(at), Pp = (r, w) => [cx + c * r - s * w, cz + s * r + c * w];
    const planta = [Pp(r0, -ancho / 2), Pp(r1, -ancho / 2), Pp(r1, ancho / 2), Pp(r0, ancho / 2)];
    const y0 = F.fondo + 2;
    m.usar("sillar").muros(planta, y0, y0 + alto, ceniza);
    tejado(m, planta, y0 + alto, "dos-aguas", oscura, 9, "pizarra");
    for (const w of [-ancho / 2, ancho / 2]) { const q = Pp(r1, w); m.usar("sillar").cilindro(q[0], q[1], 4.2, y0, y0 + alto + 16, oscura, 8); m.usar("pizarra").cono(q[0], q[1], 5, y0 + alto + 16, y0 + alto + 38, oscura, 8); }
    for (const w of [-ancho / 4, ancho / 4]) { const q = Pp(r1, w); m.usar("sillar").cilindro(q[0], q[1], 2.4, y0, y0 + alto + 6, variar(oscura, 0.04), 8); m.usar("pizarra").cono(q[0], q[1], 3, y0 + alto + 6, y0 + alto + 20, oscura, 8); }
    // escalinata y puerta
    for (let k = 0; k < 4; k++) { const q = Pp(r1 + 1.5 + k * 1.4, 0); m.usar("sillar").caja(q[0], q[1], 1.4, 12 - k, y0, y0 + 1.2 - k * 0.3, at, variar(ceniza, 0.05)); }
    { const q = Pp(r1 + 0.1, 0), u = [-s * 3, c * 3]; m.usar("liso").quad([q[0] - u[0], y0, q[1] - u[1]], [q[0] + u[0], y0, q[1] + u[1]], [q[0] + u[0], y0 + 8, q[1] + u[1]], [q[0] - u[0], y0 + 8, q[1] - u[1]], color("#100e0f")); }
    // braseros a los lados de la escalinata
    const llamas = new Malla(), verde = color("#8ee05a"), verdeOsc = color("#3f8a22");
    for (const w of [-10, 10, -18, 18]) { const q = Pp(r1 + 7, w); m.usar("sillar").cilindro(q[0], q[1], 1.3, y0, y0 + 3, oscura, 8); llamas.cono(q[0], q[1], 1.1, y0 + 3, y0 + 6.5, verde, 6); llamas.cono(q[0], q[1], 0.7, y0 + 3, y0 + 8, verdeOsc, 5, 0.5); }
    { const me = new THREE.Mesh(llamas.geometria(), new THREE.MeshBasicMaterial({ vertexColors: true })); escena.add(me); }
    // pozo tapado con losas y cadenas
    const [px, pz] = enMundo(F.pozo); m.usar("sillar").cilindro(px, pz, 8.5, y0, y0 + 0.9, color("#2e2b2c"), 16); m.usar("empedrado").cilindro(px, pz, 7, y0 + 0.9, y0 + 1.1, color("#4a4646"), 16);
    for (const g of [0, Math.PI / 2]) m.usar("liso").caja(px, pz, 17, 0.5, y0 + 1.1, y0 + 1.5, g, color("#2a2626"));
    agregar(m);
  }

  /* ---------------- la columna de vértebras y los puentes ---------------- */
  {
    const m = new Malla(), hue = color("#d8cdb2"), hueOsc = color("#b4a88c"), R = F.columna;
    const alto = -F.fondo + 2, nV = Math.max(5, Math.round(alto / 11));
    for (let k = 0; k < nV; k++) {
      const yb = F.fondo + 2 + k * alto / nV, yt = yb + alto / nV;
      m.usar("roca").cilindro(cx, cz, R * 0.8, yb, yb + 2.4, variar(hueOsc, -0.08), 20, false);                                   // disco entre vértebras
      m.cilindro(cx, cz, R * 0.94, yb + 2.4, yb + 3.4, hue, 20, false); m.cilindro(cx, cz, R, yb + 3.4, yt - 1, variar(hue, (k % 2) * 0.03), 20, false); m.cilindro(cx, cz, R * 0.94, yt - 1, yt, hue, 20, k === nV - 1);
      if (k < nV - 1) {                                                                                    // apófisis alineadas a lo largo de toda la columna
        const g = F.anguloTrono + Math.PI / 2, ym = (yb + 2 + yt) / 2;
        for (const a of [g, g + Math.PI]) { const A = pol(R - 2, a), B = pol(R + 15, a - 0.06), Cc = pol(R + 19, a - 0.1); hueso(m, [A[0], ym + 1, A[1]], [B[0], ym - 1, B[1]], 3, 1.6, hueOsc); hueso(m, [B[0], ym - 1, B[1]], [Cc[0], ym - 3.5, Cc[1]], 1.6, 0.2, hueOsc); }
        const A = pol(R - 2, g - Math.PI / 2), B = pol(R + 11, g - Math.PI / 2); hueso(m, [A[0], ym + 2, A[1]], [B[0], ym - 4, B[1]], 2.4, 0.3, hue);
      }
    }
    // remate: plaza redonda, cabeza de la escalera y corona de púas
    m.usar("empedrado"); anillo(m, 0, R - 0.2, 0.3, color("#cfc5ae"), 40);
    m.usar("sillar").cilindro(cx, cz, 7, 0.3, 6.5, color("#8a8276"), 12); m.usar("pizarra").cono(cx, cz, 8, 6.5, 12, color("#4a4550"), 12);
    for (let q = 0; q < 14; q++) {
      const a = q / 14 * TAU; if (F.puentes.some(p => difAng(a, p.a) * R < 7)) continue;
      const A = pol(R - 1.2, a), B = pol(R + 2.5, a); hueso(m, [A[0], 0.2, A[1]], [B[0], 7 + (q % 3) * 2, B[1]], 0.9, 0.05, hue);
    }
    // puentes: tablero, pretiles y pilares hasta cada terraza
    const piedra = color("#c9bfa8");
    for (const p of F.puentes) {
      const A = pol(p.de, p.a), B = pol(p.a2, p.a), L = Math.hypot(B[0] - A[0], B[1] - A[1]), ang = Math.atan2(B[1] - A[1], B[0] - A[0]);
      m.usar("sillar").caja((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, L, p.ancho, -1.6, 0.25, ang, piedra);
      for (const sgn of [-1, 1]) { const o = [Math.cos(ang + Math.PI / 2) * sgn * (p.ancho / 2 - 0.3), Math.sin(ang + Math.PI / 2) * sgn * (p.ancho / 2 - 0.3)]; m.caja((A[0] + B[0]) / 2 + o[0], (A[1] + B[1]) / 2 + o[1], L, 0.6, 0.25, 1.3, ang, variar(piedra, -0.06)); }
      const pilares = F.terrazas.map(t => [(t.ext + t.int) / 2 + 8, t.y]).concat([[(F.isla + F.fondoR) / 2, F.fondo + 0.5]]);
      for (const [r, y] of pilares) { const q = pol(r, p.a); m.usar("sillar").cilindro(q[0], q[1], 3.2, y, -1.6, variar(hueOsc, -0.1), 10, false); m.cilindro(q[0], q[1], 4.2, y, y + 1.5, variar(hueOsc, -0.16), 10); }
      // arcos de hueso bajo el tablero entre pilar y pilar
      for (let k = 0; k < pilares.length; k++) {
        const ra = k === 0 ? p.de : pilares[k - 1][0], rb = pilares[k][0], qa = pol(ra, p.a), qb = pol(rb, p.a), qm = pol((ra + rb) / 2, p.a);
        hueso(m, [qa[0], -1.6, qa[1]], [qm[0], -6, qm[1]], 1.2, 1.2, hueOsc); hueso(m, [qm[0], -6, qm[1]], [qb[0], -1.6, qb[1]], 1.2, 1.2, hueOsc);
      }
    }
    agregar(m);
  }

  /* ---------------- torres de hueso ---------------- */
  {
    const m = new Malla(), hue = color("#e2d8c0"), hueOsc = color("#bfb398"), base = color("#6e6862");
    for (const t of modelo.torresHueso) {
      const [x, z] = enMundo([t.x, t.y]), H = t.alto, n = Math.round(H / 7);
      m.usar("sillar").cilindro(x, z, t.r + 3.5, 0.2, 3.2, base, 10);
      for (let k = 0; k < n; k++) {
        const y0 = 3.2 + k * (H - 3.2) / n, y1 = y0 + (H - 3.2) / n, r = t.r * (1 - 0.55 * k / n);
        m.usar("roca").cilindro(x, z, r * 0.82, y0, y0 + 1, hueOsc, 9, false);
        m.cilindro(x, z, r, y0 + 1, y1, variar(hue, (k % 2) * -0.04), 9, k === n - 1);
        if (k % 2 === 1 && k < n - 2) for (let q = 0; q < 4; q++) { const a = t.giro + q / 4 * TAU + k; const A = [x + Math.cos(a) * r, z + Math.sin(a) * r], B = [x + Math.cos(a) * (r + 5), z + Math.sin(a) * (r + 5)]; hueso(m, [A[0], y0 + 3, A[1]], [B[0], y0 + 1, B[1]], 0.9, 0.1, hueOsc); }
      }
      // corona: costillas que se abren y vuelven a cerrarse hacia arriba, como una garra
      const rTop = t.r * 0.45;
      for (let q = 0; q < 6; q++) {
        const a = t.giro + q / 6 * TAU, p = (rr, h) => [x + Math.cos(a) * rr, H * h, z + Math.sin(a) * rr];
        const p0 = p(rTop, 0.88), p1 = p(rTop + 6, 0.94), p2 = p(rTop + 8, 1.03), p3 = p(rTop + 4.5, 1.13);
        hueso(m, p0, p1, 1.3, 1.1, hue); hueso(m, p1, p2, 1.1, 0.8, hue); hueso(m, p2, p3, 0.8, 0.05, hueOsc);
      }
    }
    agregar(m);
  }

  /* ---------------- púas del cerco, tapia del Permiso, Karnhold y estandartes ---------------- */
  {
    const m = new Malla(), hue = color("#d6ccb2");
    const cerco = modelo.cercoPoly, n = cerco.length;
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
      const a = cerco[i], b = cerco[(i + 1) % n], q = enMundo([a[0] + (b[0] - a[0]) * k / 4, a[1] + (b[1] - a[1]) * k / 4]);
      if (modelo.puertas.some(([x, y]) => Math.hypot(X(x) - q[0], Z(y) - q[1]) < 18)) continue;
      m.cono(q[0], q[1], 0.7, 10, 13.5 + ((i + k) % 3), hue, 5);
    }
    // tapia del recinto de los humanos
    for (const r of modelo.recintos) if (r.poly) {
      const p = r.poly.map(enMundo), pu = enMundo(r.puerta);
      for (let i = 0; i < p.length; i++) {
        const a = p[i], b = p[(i + 1) % p.length], c2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if (Math.hypot(c2[0] - pu[0], c2[1] - pu[1]) < 4) continue;
        m.usar("sillar").caja(c2[0], c2[1], Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.3, 0.9, 0.2, 3.4, Math.atan2(b[1] - a[1], b[0] - a[0]), color("#77706a"));
      }
      for (const s of [-3, 3]) { const q = [pu[0] + Math.cos(r.a + Math.PI / 2) * s, pu[1] + Math.sin(r.a + Math.PI / 2) * s]; m.usar("sillar").cilindro(q[0], q[1], 1.2, 0.2, 4.6, color("#5e5852"), 6); }
    }
    // Karnhold: cerco con púas, puerta y barracones
    for (const f of modelo.fuera) {
      const mu = f.muro.map(enMundo);
      for (let i = 0; i < mu.length; i++) {
        const a = mu[i], b = mu[(i + 1) % mu.length], c2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if (Math.hypot(c2[0] - X(f.puerta[0]), c2[1] - Z(f.puerta[1])) < 7) continue;
        m.usar("sillar").caja(c2[0], c2[1], Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.4, 2.2, 0.2, 7, Math.atan2(b[1] - a[1], b[0] - a[0]), color("#6e6862"));
        if (i % 2 === 0) m.usar("liso").cono(c2[0], c2[1], 0.5, 7, 9.5, hue, 5);
        if (i % 12 === 0) { m.usar("sillar").cilindro(c2[0], c2[1], 3.2, 0.2, 13, color("#5e5852"), 8); m.usar("pizarra").cono(c2[0], c2[1], 3.8, 13, 17, color("#3e3a40"), 8); }
      }
      for (const b of f.barracones) { const p = b.map(enMundo); m.usar("sillar").muros(p, 0.2, 3.6, color("#7e766a")); tejado(m, p, 3.6, "dos-aguas", color("#4e4a50"), 2, "pizarra"); }
    }
    // estandartes de Osses a los lados de cada puerta del cerco
    const E = P.estandarte || { fondo: "#3d3a38", franja: "#9a9486" }, fondoE = color(E.fondo), franja = color(E.franja);
    for (const [x, y, a] of modelo.puertas) for (const s of [-1, 1]) {
      const q = [X(x) + Math.cos(a) * s * 19, Z(y) + Math.sin(a) * s * 19];
      m.usar("madera").cilindro(q[0], q[1], 0.35, 0.2, 17, color("#2a2626"), 5);
      m.usar("revoco").caja(q[0] + Math.cos(a + Math.PI / 2) * 0.6, q[1] + Math.sin(a + Math.PI / 2) * 0.6, 3.4, 0.15, 9, 16, a, fondoE);
      m.caja(q[0] + Math.cos(a + Math.PI / 2) * 0.62, q[1] + Math.sin(a + Math.PI / 2) * 0.62, 0.8, 0.16, 9.2, 15.8, a, franja);
    }
    agregar(m);
  }

  /* ---------------- gente en la fosa: muertos y algún vivo por las terrazas, las rampas y los puentes ---------------- */
  const andantes = [];
  F.terrazas.forEach(t => {
    const carriles = [t.canal + 7, (t.ext + t.int) / 2, t.ext - 9];
    const n = Math.round(TAU * (t.ext + t.int) / 2 / 16);
    for (let k = 0; k < n; k++) andantes.push({ tipo: "anillo", r: carriles[k % 3] + (azar() - 0.5) * 2.5, a: azar() * TAU, w: (azar() < 0.5 ? -1 : 1) * (0.6 + azar() * 0.5), y: t.y, vivo: azar() < (t.i === 0 ? 0.25 : 0.08) });
  });
  for (const q of F.rampas) for (let k = 0; k < 6; k++) andantes.push({ tipo: "rampa", q, t: azar(), w: (azar() < 0.5 ? -1 : 1) * (0.6 + azar() * 0.4), lado: (azar() - 0.5) * 4, vivo: azar() < 0.15 });
  for (const p of F.puentes) for (let k = 0; k < 8; k++) andantes.push({ tipo: "puente", p, t: azar(), w: (azar() < 0.5 ? -1 : 1) * (0.9 + azar() * 0.5), lado: (azar() - 0.5) * 5, vivo: azar() < 0.4 });
  for (let k = 0; k < 14; k++) andantes.push({ tipo: "guardia", r: F.isla - 6 - azar() * 10, a: F.anguloTrono + (azar() - 0.5) * 1.6, w: 0, y: F.fondo + 2.1, vivo: false });
  const nA = andantes.length;
  const cuerpoG = new THREE.BoxGeometry(0.62, 1.2, 0.42); cuerpoG.translate(0, 0.7, 0);
  const cabezaG = new THREE.BoxGeometry(0.4, 0.42, 0.4); cabezaG.translate(0, 1.55, 0);
  const cuerpos = new THREE.InstancedMesh(cuerpoG, new THREE.MeshLambertMaterial(), nA), cabezas = new THREE.InstancedMesh(cabezaG, new THREE.MeshLambertMaterial(), nA);
  const ropaM = ["#6b7262", "#5c6356", "#7a7a68", "#4f5649", "#3a3634"].map(color), pielM = ["#a8b39a", "#9aa58c", "#b4b8a4", "#d8d0bc"].map(color);
  const ropaV = ["#5a4e44", "#4a4a52", "#6a5e4a"].map(color), pielV = ((P.poblacion && P.poblacion.pieles) || ["#8a7a5a", "#6e6a4a"]).map(color);
  andantes.forEach((o, i) => { cuerpos.setColorAt(i, (o.vivo ? ropaV : ropaM)[i % 3]); cabezas.setColorAt(i, (o.vivo ? pielV : pielM)[i % (o.vivo ? pielV.length : 4)]); });
  cuerpos.frustumCulled = cabezas.frustumCulled = false;
  grupoVida.add(cuerpos, cabezas);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Vv = new THREE.Vector3(), E1 = new THREE.Vector3(1, 1, 1), EJE = new THREE.Vector3(0, 1, 0);
  let reloj = 0;
  function actualizar(dt) {
    reloj += dt;
    andantes.forEach((o, i) => {
      let x, y, z, rumbo;
      if (o.tipo === "anillo" || o.tipo === "guardia") {
        o.a += o.w * dt / o.r; const p = pol(o.r, o.a); x = p[0]; z = p[1]; y = o.y; rumbo = o.a + (o.w > 0 ? Math.PI / 2 : -Math.PI / 2);
      } else if (o.tipo === "rampa") {
        const q = o.q, L = (q.a1 - q.a0) * q.r; o.t += o.w * dt / L; if (o.t > 1 || o.t < 0) { o.w = -o.w; o.t = Math.min(1, Math.max(0, o.t)); }
        const a = q.a0 + (q.a1 - q.a0) * o.t, p = pol(q.r + o.lado, a); x = p[0]; z = p[1]; y = q.y0 + (q.y1 - q.y0) * o.t + 0.1; rumbo = a + (o.w > 0 ? Math.PI / 2 : -Math.PI / 2);
      } else {
        const p = o.p, L = p.de - p.a2; o.t += o.w * dt / L; if (o.t > 1 || o.t < 0) { o.w = -o.w; o.t = Math.min(1, Math.max(0, o.t)); }
        const r = p.de + (p.a2 - p.de) * o.t, c = pol(r, p.a); x = c[0] + Math.cos(p.a + Math.PI / 2) * o.lado; z = c[1] + Math.sin(p.a + Math.PI / 2) * o.lado; y = 0.3; rumbo = p.a + (o.w > 0 ? Math.PI : 0);
      }
      const salto = o.w ? Math.abs(Math.sin((reloj * 6 + i) * Math.abs(o.w))) * 0.07 : 0;
      Q.setFromAxisAngle(EJE, -rumbo); Vv.set(x, y + 0.2 + salto, z); M.compose(Vv, Q, E1); cuerpos.setMatrixAt(i, M); cabezas.setMatrixAt(i, M);
    });
    cuerpos.instanceMatrix.needsUpdate = cabezas.instanceMatrix.needsUpdate = true;
  }
  actualizar(0);

  /* ---------------- luces de noche: el lodo brilla y arden braseros verdes junto al Trono ---------------- */
  const focos = [];
  {
    const at = F.anguloTrono, rT = F.isla + 2;
    const sitios = [[pol(rT, at - 0.25), F.fondo + 6, 0x7ad040, 200], [pol(rT, at + 0.25), F.fondo + 6, 0x7ad040, 200], [pol((F.isla + F.fondoR) / 2, at + Math.PI), F.fondo + 8, 0x6ab030, 240]];
    for (const p of modelo.plazas.slice(0, 3)) if (p.centro) sitios.push([enMundo(p.centro), 14, 0xffb45a, 220]);
    for (const [[x, z], y, c, d] of sitios) { const l = new THREE.PointLight(c, 0, d, 1.6); l.position.set(x, y, z); escena.add(l); focos.push(l); }
  }
  function luces(noche) {
    matLodo.emissive.set(noche ? 0x14340a : 0x060e02); matCae.emissive.set(noche ? 0x1e4410 : 0x081404);
    focos.forEach((l, i) => { l.intensity = noche ? (i < 3 ? 3 : 2) : (i < 3 ? 0.6 : 0); });
  }
  return { grupo: grupoVida, actualizar, luces, cuantos: () => ({ andantes: nA }) };
}
