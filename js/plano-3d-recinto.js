/* =============================================================================
   RECINTO REAL EN LA MAQUETA 3D (lo usa js/plano-3d.js)
   El Castillo Tormentoso de Kigan sobre su risco: palacio con fachadas de sillería
   (arcada abajo, planta noble con balcones, ventanas geminadas arriba), cornisas,
   buhardillas, chimeneas y contrafuertes; torres de cuatro tipos (redonda con aguja,
   almenada con linterna, ochavada y cuadrada) y una con andamios por el ataque del
   dragón; jardines por jerarquía (parterres de bordado frente al palacio, cuadros de
   césped con flores a los lados), fuentes de varios pisos con chorros, estatuas de
   reyes y leones en el eje, glorietas; muralla almenada; estandartes de Brurland a
   media asta; guardias en las puertas y el patio, centinelas en la muralla y
   jardineros. Todo sale de los datos del generador: nada se coloca a mano.
   Colores de Brurland: granate y oro, los de los Caballeros del Reino en La Fractura (se cambian en BRURLAND).
============================================================================= */
const BRURLAND = { fondo: "#7a1f2b", franja: "#c8a24a" };   // granate y oro: los colores de los Caballeros del Reino en La Fractura

export function construirRecinto(ctx) {
  const { THREE, Malla, tejado, color, variar, X, Z, pl, altura, real, U, PISO, agregar, centroideDe, escena } = ctx;
  const H0 = real.altura, ux = real.eje[0], uy = real.eje[1], vx = -uy, vy = ux, c0 = real.centro;
  const local = q => [(q[0] - c0[0]) * vx + (q[1] - c0[1]) * vy, (q[0] - c0[0]) * ux + (q[1] - c0[1]) * uy];   // a (a lo ancho), b (hacia la ciudad)
  const P3 = q => [X(q[0]), Z(q[1])];
  let semilla = 7771; const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; };
  const libre = (q, margen = 10) => U.dentro(q, real.poligono) && U.distBorde(q, real.poligono) >= margen && !real.palacio.formas.some(f => U.dentro(q, f.poly)) && !real.jardines.parterres.some(pa => U.dentro(q, pa.poly));
  const caras = poly => {   // lados con su normal hacia fuera (en coordenadas del plano)
    const c = U.centroide(poly);
    return poly.map((a, i) => { const b = poly[(i + 1) % poly.length], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; let nx = -dy / L, ny = dx / L; const mm = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if ((mm[0] - c[0]) * nx + (mm[1] - c[1]) * ny < 0) { nx = -nx; ny = -ny; } return { a, b, L, nx, ny, mm, tx: dx / L, ty: dy / L }; });
  };
  const ensanchar = (poly, d) => { const c = U.centroide(poly); return poly.map(q => { const dx = q[0] - c[0], dy = q[1] - c[1], l = Math.hypot(dx, dy) || 1; return [q[0] + dx / l * d * 1.41, q[1] + dy / l * d * 1.41]; }); };

  const m = new Malla(), md = new Malla();   // md: detalle fino que se oculta de lejos
  const piedra = color("#e6dccb"), sillarC = color("#cfc5b4"), pizarraC = color("#79809a"), tejaC = color("#a8603e"), hierro = color("#3b3a42");
  const azul = color(BRURLAND.fondo), ocre = color(BRURLAND.franja), madera = color("#8a6a46");
  const alturaForma = f => H0 + 0.2 + f.pisos * PISO * 1.15;
  const pinaculo = (x, z, y) => { md.usar("liso").cilindro(x, z, 0.16, y, y + 2.4, hierro, 5); md.cilindro(x, z, 0.42, y + 2.4, y + 3.0, hierro, 6); };
  // estandarte a media asta: mástil y paño azul con franja ocre que cae hacia el mismo lado en todo el castillo
  const banderas = [];
  const bandera = (x, z, y, largo = 9) => {
    m.usar("liso").cilindro(x, z, 0.2, y, y + largo, hierro, 5);
    const yb = y + largo * 0.5, ang = 0.6;
    m.caja(x + Math.cos(ang) * 2.4, z + Math.sin(ang) * 2.4, 4.6, 0.14, yb - 2.6, yb, ang, azul);
    m.caja(x + Math.cos(ang) * 2.4, z + Math.sin(ang) * 2.4, 4.62, 0.16, yb - 1.6, yb - 1.1, ang, ocre);
    banderas.push([x, z, yb]);
  };

  /* ---------------- palacio ---------------- */
  const formas = real.palacio.formas;
  for (const pt of real.palacio.patios) { m.usar("empedrado").poligono(pl(pt), H0 + 0.3, color("#e2d7bd")); m.usar("sillar").muros(pl(pt), H0 + 0.05, H0 + 0.32, color("#cfc4ab")); }
  let fachadaPrincipal = null;
  formas.forEach((f, i) => {
    const p = pl(f.poly), h = alturaForma(f), esTorreon = f.clase === "torreon";
    const tono = variar(esTorreon ? sillarC : piedra, (i % 3 - 1) * 0.025);
    if (esTorreon) {
      m.usar("torre").fachada(p, H0, h, tono, { vano: 5, piso: 3.8, filas: 8, u0: 0.25 });
      // matacanes, parapeto almenado y cuatro garitas en las esquinas
      const ancho = ensanchar(f.poly, 0.9), pa = pl(ancho);
      m.usar("sillar").muros(pa, h - 1.6, h + 1.4, variar(tono, -0.04)); m.usar("empedrado").poligono(pa, h - 1.6, variar(tono, -0.1));
      for (const q of ancho) { const [x, z] = P3(q); m.usar("torre").torre(x, z, 2.4, h - 7, h + 2.2, tono, 10, { piso: 3, vano: 3 }); m.usar("pizarra").cono(x, z, 2.9, h + 2.2, h + 8, pizarraC, 10); pinaculo(x, z, h + 8); }
      const c = centroideDe(p), r = Math.hypot(p[0][0] - c[0], p[0][1] - c[1]);
      m.usar("pizarra").cono(c[0], c[1], r * 0.92, h + 1.4, h + 1.4 + r * 2.6, pizarraC, 4); pinaculo(c[0], c[1], h + 1.4 + r * 2.6);
      { const [bx, bz] = P3(ancho[0]); bandera(bx, bz, h + 8.6, 8); }
      return;
    }
    const piso = PISO * 1.15;
    m.usar("palacio").fachada(p, H0, h, tono, { vano: 5.2, piso, filas: 8, u0: (i % 4) * 0.25 });
    // cornisa y zócalo
    const cor = pl(ensanchar(f.poly, 0.45));
    m.usar("sillar").muros(cor, h - 0.55, h + 0.15, variar(tono, 0.04));
    m.usar("sillar").muros(pl(ensanchar(f.poly, 0.3)), H0 - 0.5, H0 + 0.9, variar(tono, -0.06));
    // tejados: pizarra azulada en el cuerpo principal, teja en galería y servicio, más empinados en la sala del trono
    const esTrono = f.pisos >= 5, mat = f.clase === "galeria" || (f.clase === "palacio" && f.pisos <= 2) ? "teja" : "pizarra";
    const col = mat === "teja" ? variar(tejaC, (i % 2) * 0.03) : variar(pizarraC, (i % 3 - 1) * 0.04);
    const hr = esTrono ? 14 : f.techo === "cuatro-aguas" ? 9 : f.clase === "galeria" ? 3.5 : 7;
    if (p.length === 4) tejado(m, p, h + 0.15, f.techo, col, hr, mat); else m.usar(mat).poligono(p, h, col);
    if (p.length !== 4) return;
    const C = caras(f.poly);
    const largos = C.slice().sort((a, b) => b.L - a.L).slice(0, 2), fondo = Math.min(C[0].L, C[1].L);
    // buhardillas en los faldones largos y chimeneas sobre la cumbrera
    if (f.clase === "palacio" || f.clase === "capilla") {
      for (const cara of largos) {
        const n = Math.floor((cara.L - 10) / 11);
        for (let k = 1; k <= n; k++) {
          const t = k / (n + 1), base = [cara.a[0] + (cara.b[0] - cara.a[0]) * t - cara.nx * 2.2, cara.a[1] + (cara.b[1] - cara.a[1]) * t - cara.ny * 2.2];
          const yb = h + 0.15 + hr * (2.2 / (fondo / 2)) * 0.9, w = 2.6, d = 3.4;
          const pie = [[base[0] - cara.tx * w / 2 + cara.nx * 0.6, base[1] - cara.ty * w / 2 + cara.ny * 0.6], [base[0] + cara.tx * w / 2 + cara.nx * 0.6, base[1] + cara.ty * w / 2 + cara.ny * 0.6], [base[0] + cara.tx * w / 2 - cara.nx * d, base[1] + cara.ty * w / 2 - cara.ny * d], [base[0] - cara.tx * w / 2 - cara.nx * d, base[1] - cara.ty * w / 2 - cara.ny * d]];
          const pp = pl(pie);
          md.usar("revoco").muros(pp, yb - 1, yb + 2.4, variar(tono, 0.02));
          const fr = [base[0] + cara.nx * 0.65, base[1] + cara.ny * 0.65], [fx, fz] = P3(fr);
          md.usar("liso").caja(fx, fz, 1.1, 0.12, yb + 0.2, yb + 1.8, Math.atan2(Z(base[1] + cara.ty) - Z(base[1]), X(base[0] + cara.tx) - X(base[0])), color("#4a5060"));
          tejado(md, pp, yb + 2.4, "dos-aguas", col, 1.6, mat);
        }
      }
      const cc = U.centroide(f.poly), lg = largos[0];
      for (const t of [-0.32, 0.32]) { const q = [cc[0] + lg.tx * lg.L * t, cc[1] + lg.ty * lg.L * t], [x, z] = P3(q); m.usar("sillar").caja(x, z, 1.8, 1.8, h + hr * 0.4, h + hr + 2.6, Math.atan2(lg.ty, lg.tx), variar(tono, -0.08)); m.usar("liso").caja(x, z, 2.2, 2.2, h + hr + 2.6, h + hr + 3, Math.atan2(lg.ty, lg.tx), variar(tono, -0.15)); }
    }
    // contrafuertes en la sala del trono
    if (esTrono) for (const cara of largos) { const n = Math.floor(cara.L / 8); for (let k = 1; k < n; k++) { const t = k / n, q = [cara.a[0] + (cara.b[0] - cara.a[0]) * t + cara.nx * 1.1, cara.a[1] + (cara.b[1] - cara.a[1]) * t + cara.ny * 1.1], [x, z] = P3(q); m.usar("sillar").caja(x, z, 1.4, 2.2, H0, H0 + (h - H0) * 0.78, Math.atan2(Z(q[1] + cara.ny) - Z(q[1]), X(q[0] + cara.nx) - X(q[0])), variar(tono, -0.05)); m.usar("pizarra").cono(x, z, 1.4, H0 + (h - H0) * 0.78, H0 + (h - H0) * 0.78 + 2.2, pizarraC, 4); } }
    // la cara que mira a la ciudad del cuerpo principal lleva los estandartes colgados
    if (i === 0) fachadaPrincipal = { cara: C.reduce((best, c) => (c.nx * ux + c.ny * uy > best.nx * ux + best.ny * uy ? c : best)), h };
  });
  if (fachadaPrincipal) {
    const { cara, h } = fachadaPrincipal;
    for (const t of [0.2, 0.4, 0.6, 0.8]) {
      const q = [cara.a[0] + (cara.b[0] - cara.a[0]) * t + cara.nx * 0.55, cara.a[1] + (cara.b[1] - cara.a[1]) * t + cara.ny * 0.55], [x, z] = P3(q), ang = Math.atan2(Z(q[1] + cara.ty) - Z(q[1]), X(q[0] + cara.tx) - X(q[0]));
      m.usar("liso").caja(x, z, 2.4, 0.12, h - 9.5, h - 0.8, ang, azul); m.caja(x, z, 2.44, 0.16, h - 8.4, h - 7.6, ang, ocre); m.caja(x, z, 2.8, 0.3, h - 1, h - 0.6, ang, hierro);
    }
  }

  /* ---------------- torres del palacio: cuatro tipos ---------------- */
  const giro = Math.atan2(Z(c0[1] + uy) - Z(c0[1]), X(c0[0] + ux) - X(c0[0]));
  const torres = real.palacio.torres;
  const masAlta = torres.reduce((k, t, i) => (t[3] > torres[k][3] ? i : k), 0);
  torres.forEach(([tx, ty, r, pisos, aguja], i) => {
    const [x, z] = P3([tx, ty]), h = H0 + pisos * PISO * 1.15;
    const quemada = i === 1;                                   // la del ataque del dragón: piedra ennegrecida y andamios
    const tono = quemada ? color("#9a9184") : variar(sillarC, ((i * 7) % 5 - 2) * 0.02);
    const tipo = i === masAlta ? 0 : [0, 1, 2, 3][i % 4];
    if (tipo === 3) {                                          // cuadrada con chapitel de cuatro faldones
      m.usar("torre").torre(x, z, r * 1.05, H0, h, tono, 4, { piso: 3.8, vano: 4.5, giro: giro + Math.PI / 4 });
      m.usar("sillar").torre(x, z, r * 1.2, h - 1.2, h, variar(tono, 0.04), 4, { giro: giro + Math.PI / 4 });
      m.usar("pizarra").cono(x, z, r * 1.25, h, h + r * 2.2, pizarraC, 4, giro + Math.PI / 4); pinaculo(x, z, h + r * 2.2);
    } else if (tipo === 2) {                                   // ochavada, aguja alta
      m.usar("torre").torre(x, z, r, H0, h, tono, 8, { piso: 3.8, vano: 4 });
      m.usar("sillar").cilindro(x, z, r * 1.1, h - 1, h, variar(tono, 0.05), 8);
      m.usar("pizarra").cono(x, z, r * 1.14, h, h + r * 3.3, variar(pizarraC, -0.03), 8); pinaculo(x, z, h + r * 3.3);
    } else if (tipo === 1) {                                   // almenada, con linterna encima
      m.usar("torre").torre(x, z, r, H0, h, tono, 14, { piso: 3.8, vano: 4 });
      m.usar("sillar").cilindro(x, z, r * 1.16, h - 1.8, h + 1.2, variar(tono, 0.03), 14, false);
      m.usar("empedrado").cilindro(x, z, r * 1.12, h - 1.8, h - 0.2, variar(tono, -0.1), 14);
      for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; md.usar("sillar").caja(x + Math.cos(a) * r * 1.1, z + Math.sin(a) * r * 1.1, 1.3, 0.8, h + 1.2, h + 2.3, a + Math.PI / 2, tono); }
      m.usar("torre").torre(x, z, r * 0.42, h - 0.2, h + 4, tono, 8, { piso: 3, vano: 3 });
      m.usar("pizarra").cono(x, z, r * 0.55, h + 4, h + 4 + r * 1.4, pizarraC, 8); pinaculo(x, z, h + 4 + r * 1.4);
    } else {                                                   // redonda con aguja cónica
      m.usar("torre").torre(x, z, r, H0, h, tono, 14, { piso: 3.8, vano: 4 });
      m.usar("sillar").cilindro(x, z, r * 1.08, h - 1, h, variar(tono, 0.05), 14);
      m.usar("pizarra").cono(x, z, r * 1.15, h, h + r * (aguja ? 2.7 : 1.2), pizarraC, 14); pinaculo(x, z, h + r * (aguja ? 2.7 : 1.2));
    }
    if (i === masAlta || (tipo === 0 && r >= 9)) bandera(x, z, h + r * 2.7 + 2.6, 8);
    if (quemada) {                                              // andamios de madera alrededor
      const R = r + 1.6, n = 8;
      for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; m.usar("liso").cilindro(x + Math.cos(a) * R, z + Math.sin(a) * R, 0.18, H0, h - 2, madera, 4, false); }
      for (let y = H0 + 3; y < h - 2; y += 3.4) for (let k = 0; k < n; k++) {
        const a = k / n * Math.PI * 2, b = (k + 1) / n * Math.PI * 2, p1 = [x + Math.cos(a) * R, z + Math.sin(a) * R], p2 = [x + Math.cos(b) * R, z + Math.sin(b) * R];
        m.usar("madera").caja((p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2, Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), 1.1, y, y + 0.18, Math.atan2(p2[1] - p1[1], p2[0] - p1[0]), madera);
      }
    }
  });

  /* ---------------- muralla del recinto: almenas, torres variadas y puertas ---------------- */
  {
    const muro = color("#c9c1b4"), torreM = color("#b2a999"), P0 = real.poligono, cs = caras(P0);
    cs.forEach(({ a, b, L, nx, ny, tx, ty }) => {
      const base = Math.min(altura(a[0], a[1]), altura(b[0], b[1])) - 2, [cx, cz] = P3([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]), ang = Math.atan2(Z(b[1]) - Z(a[1]), X(b[0]) - X(a[0]));
      m.usar("sillar").caja(cx, cz, L + 1.5, 6, base, H0 + 13, ang, muro);
      const n = Math.floor(L / 2.6);
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, q = [a[0] + (b[0] - a[0]) * t + nx * 2.5, a[1] + (b[1] - a[1]) * t + ny * 2.5], [x, z] = P3(q); md.caja(x, z, 1.3, 1, H0 + 13, H0 + 14.5, ang, muro); }
    });
    real.torresMuro.forEach(([tx, ty], i) => {
      const [x, z] = P3([tx, ty]), base = altura(tx, ty) - 3, alto = H0 + 18 + (i * 5 % 4);
      m.usar("torre").torre(x, z, 7.2, base, alto, variar(torreM, (i % 3 - 1) * 0.02), 12, { piso: 3.6, vano: 5 });
      if (i % 3 === 0) { m.usar("sillar").cilindro(x, z, 7.9, alto - 1, alto, torreM, 12); m.usar("pizarra").cono(x, z, 8.4, alto, alto + 9, pizarraC, 12); pinaculo(x, z, alto + 9); }
      else {
        m.usar("sillar").cilindro(x, z, 8, alto - 1.5, alto + 0.8, torreM, 12, false); m.usar("empedrado").cilindro(x, z, 7.6, alto - 1.5, alto - 0.3, variar(torreM, -0.1), 12);
        for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; md.usar("sillar").caja(x + Math.cos(a) * 7.6, z + Math.sin(a) * 7.6, 1.6, 0.9, alto + 0.8, alto + 2, a + Math.PI / 2, torreM); }
      }
    });
    for (const pu of real.puertas) {
      const k = pu.principal ? 1.35 : 0.9, c = Math.cos(pu.ang), s = Math.sin(pu.ang), [x, y] = pu.p;
      for (const lado of [-1, 1]) {
        const tx = x + c * 11 * k * lado, ty = y + s * 11 * k * lado, [X1, Z1] = P3([tx, ty]);
        m.usar("torre").torre(X1, Z1, 8 * k, altura(tx, ty) - 3, H0 + 24 * k, torreM, 12, { piso: 3.6, vano: 5 });
        m.usar("sillar").cilindro(X1, Z1, 8.6 * k, H0 + 23 * k, H0 + 24 * k, torreM, 12);
        m.usar("pizarra").cono(X1, Z1, 9 * k, H0 + 24 * k, H0 + 35 * k, pizarraC, 12); pinaculo(X1, Z1, H0 + 35 * k);
        if (pu.principal) bandera(X1, Z1, H0 + 37 * k, 7);
      }
      const [gx, gz] = P3([x, y]), ang = Math.atan2(Z(y + s) - Z(y), X(x + c) - X(x));
      m.usar("sillar").caja(gx, gz, 14 * k, 10 * k, H0 + 9 * k, H0 + 18 * k, ang, muro);
      m.usar("liso").caja(gx, gz, 8 * k, 10.4 * k, H0, H0 + 9 * k, ang, color("#2b2622"));            // el hueco del portón
      m.usar("liso").caja(gx, gz, 8.8 * k, 10.6 * k, H0 + 8.6 * k, H0 + 9.4 * k, ang, color("#e8dfcc"));   // dovelas
    }
  }

  /* ---------------- jardines: bordados frente al palacio, cuadros con flores a los lados ---------------- */
  const J = real.jardines, setoC = color("#47703a"), cespedC = color("#8fb060"), gravaC = color("#ece3c9");
  const flores = ["#b04a52", "#c98a98", "#c9aa52", "#8c78a8", "#e2dccb"].map(color);
  const yJ = H0 + 0.3;
  const seto = (p, q, ancho, alto, col = setoC) => { const [x1, z1] = P3(p), [x2, z2] = P3(q); m.usar("hierba").caja((x1 + x2) / 2, (z1 + z2) / 2, Math.hypot(x2 - x1, z2 - z1) + ancho, ancho, yJ, yJ + alto, Math.atan2(z2 - z1, x2 - x1), col); };
  const topiario = (q, r, alto) => { const [x, z] = P3(q); md.usar("hierba").cilindro(x, z, r * 0.5, yJ, yJ + alto * 0.25, variar(setoC, -0.04), 6); md.cono(x, z, r, yJ + alto * 0.2, yJ + alto, variar(setoC, 0.02), 8); };
  const bola = (q, r) => { const [x, z] = P3(q); md.usar("hierba").cilindro(x, z, r * 0.8, yJ, yJ + r * 0.6, setoC, 8); md.cono(x, z, r, yJ + r * 0.6, yJ + r * 2, variar(setoC, 0.03), 8); };
  const cesped = (pts, col = cespedC) => { m.usar("hierba").poligono(pl(pts), yJ + 0.1, col); };
  // suelo de grava de todo el jardín, cerrado por un seto con aberturas en el eje (los caminos y los parterres van encima)
  const W = (a, b) => [c0[0] + vx * a + ux * b, c0[1] + vy * a + uy * b];
  // el marco no se mete bajo la muralla: cada pareja de esquinas gemelas (izquierda y derecha) lleva el
  // mismo chaflán, el mínimo para quedar a 7 m del muro, así el jardín sigue siendo simétrico
  let marco = null, marcoL = null;
  if (J.parterres.length) {
    const as = J.parterres.map(pa => local(pa.centro)[0]), bs = J.parterres.map(pa => local(pa.centro)[1]);
    const a1 = Math.max(Math.max(...as), -Math.min(...as)) + 28, a0 = -a1, b0 = Math.min(...bs) - 26, b1 = Math.max(...bs) + 26;
    const bien = (a, b) => { const q = W(a, b); return U.dentro(q, real.poligono) && U.distBorde(q, real.poligono) >= 7; };
    const chaflan = (b, sb) => {          // sb: hacia dónde queda el interior a lo largo del eje b
      for (let t = 0; t < 80; t += 2) {
        let ok = true;
        for (const sa of [-1, 1]) {
          for (let k = 0; k <= 8 && ok; k++) { const s2 = k / 8; if (!bien(sa * (a1 - t * (1 - s2)), b + sb * t * s2)) ok = false; }
          for (let bb = b + sb * t; ok && (sb > 0 ? bb <= b1 : bb >= b0); bb += sb * 4) if (!bien(sa * a1, bb)) ok = false;
          for (let aa = -a1 + t; ok && aa <= a1 - t; aa += 4) if (!bien(aa, b)) ok = false;
        }
        if (ok) return t;
      }
      return 0;
    };
    const t0 = chaflan(b0, 1), t1 = chaflan(b1, -1);
    const pts = [[a0 + t0, b0], [a1 - t0, b0], [a1, b0 + t0], [a1, b1 - t1], [a1 - t1, b1], [a0 + t1, b1], [a0, b1 - t1], [a0, b0 + t0]].filter((q, i, l) => i === 0 || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 0.5);
    marco = pts.map(([a, b]) => W(a, b)); marcoL = { a1, b0, b1, t0, t1 };
    m.usar("grano").poligono(pl(marco), H0 + 0.2, gravaC);
    const hueco = 10;
    for (let i = 0; i < pts.length; i++) {
      const [pa, pb] = pts[i], [qa, qb] = pts[(i + 1) % pts.length];
      if (Math.abs(pb - qb) < 0.5 && (pb === b0 || pb === b1) && Math.min(pa, qa) < -hueco && Math.max(pa, qa) > hueco) {   // lado con la abertura del eje
        const iz = Math.min(pa, qa), de = Math.max(pa, qa); seto(W(iz, pb), W(-hueco, pb), 1.1, 1.3); seto(W(hueco, pb), W(de, pb), 1.1, 1.3);
      } else seto(W(pa, pb), W(qa, qb), 1.1, 1.3);
    }
  }
  for (const p of J.caminos) m.usar("grano").poligono(pl(p), yJ + 0.05, gravaC);
  J.parterres.forEach((pa, idx) => {
    const P = pa.poly, e1 = [P[1][0] - P[0][0], P[1][1] - P[0][1]], e2 = [P[3][0] - P[0][0], P[3][1] - P[0][1]], L1 = Math.hypot(...e1), L2 = Math.hypot(...e2);
    const R = (s, t) => [P[0][0] + e1[0] * s + e2[0] * t, P[0][1] + e1[1] * s + e2[1] * t];
    const rect = (s0, t0, s1, t1) => [R(s0, t0), R(s1, t0), R(s1, t1), R(s0, t1)];
    const angE1 = Math.atan2(e1[1], e1[0]);
    // macizo de flores en alto (una caja baja con su color), así no parpadea contra el césped
    const macizo = (s0, t0, s1, t1, col, alto = 0.42) => { const [x, z] = P3(R((s0 + s1) / 2, (t0 + t1) / 2)); md.usar("hierba").caja(x, z, L1 * (s1 - s0), L2 * (t1 - t0), yJ, yJ + alto, angE1, col); };
    const ceremonial = Math.abs(local(pa.centro)[0]) < 60, flor = flores[pa.tipo % 4];
    if (ceremonial) {
      // bordado: marco de boj, césped, diagonales, macizo redondo de flores con un topiario y bolas en las esquinas
      cesped(rect(0.08, 0.08, 0.92, 0.92));
      seto(R(0.07, 0.07), R(0.93, 0.07), 0.9, 0.8); seto(R(0.93, 0.07), R(0.93, 0.93), 0.9, 0.8); seto(R(0.93, 0.93), R(0.07, 0.93), 0.9, 0.8); seto(R(0.07, 0.93), R(0.07, 0.07), 0.9, 0.8);
      for (const [s, t] of [[0.16, 0.16], [0.84, 0.16], [0.84, 0.84], [0.16, 0.84]]) seto(R(s, t), R(0.5 + (s - 0.5) * 0.42, 0.5 + (t - 0.5) * 0.42), 0.7, 0.6);
      const c = R(0.5, 0.5), rc = Math.min(L1, L2) * 0.17, [cx, cz] = P3(c);
      m.usar("hierba").cilindro(cx, cz, rc, yJ, yJ + 0.6, setoC, 16, false);
      m.usar("hierba").cilindro(cx, cz, rc * 0.92, yJ, yJ + 0.45, flor, 16);
      topiario(c, 1.2, 4.2);
      for (const [s, t] of [[0.12, 0.12], [0.88, 0.12], [0.88, 0.88], [0.12, 0.88]]) bola(R(s, t), 0.9);
      macizo(0.3, 0.13, 0.7, 0.17, flor); macizo(0.3, 0.83, 0.7, 0.87, flor);
    } else {
      // cuatro cuadros de césped separados por una cruz de grava; cada uno con seto bajo, una cenefa de flores
      // por el lado de la cruz y un topiario en medio; en el cruce, un jarrón de piedra
      for (const [s0, t0, s1, t1, sx, ty] of [[0.05, 0.05, 0.45, 0.45, 1, 1], [0.55, 0.05, 0.95, 0.45, 0, 1], [0.05, 0.55, 0.45, 0.95, 1, 0], [0.55, 0.55, 0.95, 0.95, 0, 0]]) {
        cesped(rect(s0, t0, s1, t1), variar(cespedC, 0.02));
        seto(R(s0, t0), R(s1, t0), 0.6, 0.5); seto(R(s1, t0), R(s1, t1), 0.6, 0.5); seto(R(s1, t1), R(s0, t1), 0.6, 0.5); seto(R(s0, t1), R(s0, t0), 0.6, 0.5);
        const fs = sx ? [s1 - 0.07, t0 + 0.04, s1 - 0.03, t1 - 0.04] : [s0 + 0.03, t0 + 0.04, s0 + 0.07, t1 - 0.04];
        macizo(fs[0], fs[1], fs[2], fs[3], flor, 0.38);
        const ft = ty ? [s0 + 0.04, t1 - 0.07, s1 - 0.04, t1 - 0.03] : [s0 + 0.04, t0 + 0.03, s1 - 0.04, t0 + 0.07];
        macizo(ft[0], ft[1], ft[2], ft[3], flores[4], 0.32);
        topiario(R((s0 + s1) / 2, (t0 + t1) / 2), 0.8, 2.6);
      }
      const [ux2, uz2] = P3(R(0.5, 0.5));
      m.usar("sillar").cilindro(ux2, uz2, 0.7, yJ, yJ + 0.9, color("#ddd4c0"), 8); m.cilindro(ux2, uz2, 1.1, yJ + 0.9, yJ + 1.5, color("#e6ddca"), 10);
    }
  });
  // fuentes: la grande de tres pisos con chorros en arco; la pequeña con un león sobre rocas
  const chorros = new Malla();
  const arco = (x0, z0, x1, z1, y0, alto, ancho = 0.22) => {
    const n = 7; let prev = null;
    for (let k = 0; k <= n; k++) {
      const t = k / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = y0 + 4 * alto * t * (1 - t), dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1, px = -dz / l * ancho, pz = dx / l * ancho;
      const cur = [[x - px, y, z - pz], [x + px, y, z + pz]];
      if (prev) chorros.quad(prev[0], prev[1], cur[1], cur[0], color("#ffffff"));
      prev = cur;
    }
  };
  const figura = (x, z, y, alto, col) => { md.usar("liso").cilindro(x, z, alto * 0.18, y, y + alto * 0.72, col, 8); md.cilindro(x, z, alto * 0.11, y + alto * 0.72, y + alto, col, 8); };
  J.fuentes.forEach(([fx, fy, r], i) => {
    const [x, z] = P3([fx, fy]), agua = color("#7fa6cf"), borde = color("#ddd3bd");
    if (i === 0) {
      m.usar("sillar").cilindro(x, z, r, yJ, yJ + 1.1, borde, 8); m.usar("liso").cilindro(x, z, r * 0.9, yJ + 0.2, yJ + 0.9, agua, 8);
      m.usar("sillar").cilindro(x, z, r * 0.16, yJ + 0.9, yJ + 3, borde, 8); m.cilindro(x, z, r * 0.42, yJ + 3, yJ + 3.5, borde, 12); m.usar("liso").cilindro(x, z, r * 0.36, yJ + 3.2, yJ + 3.55, agua, 12);
      m.usar("sillar").cilindro(x, z, r * 0.1, yJ + 3.5, yJ + 5.2, borde, 8); m.cilindro(x, z, r * 0.22, yJ + 5.2, yJ + 5.6, borde, 10);
      figura(x, z, yJ + 5.6, 3, color("#7a7466"));
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; arco(x + Math.cos(a) * r * 0.84, z + Math.sin(a) * r * 0.84, x + Math.cos(a) * r * 0.45, z + Math.sin(a) * r * 0.45, yJ + 1, 2.4); }
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + 0.3; arco(x + Math.cos(a) * r * 0.3, z + Math.sin(a) * r * 0.3, x + Math.cos(a) * r * 0.62, z + Math.sin(a) * r * 0.62, yJ + 3.5, 1.2, 0.16); }
    } else {
      m.usar("sillar").cilindro(x, z, r, yJ, yJ + 1, borde, 16); m.usar("liso").cilindro(x, z, r * 0.9, yJ + 0.2, yJ + 0.85, agua, 16);
      for (const [dx, dz, rr, hh] of [[0, 0, r * 0.36, 1.8], [r * 0.18, r * 0.1, r * 0.22, 2.4], [-r * 0.14, -r * 0.12, r * 0.2, 2.1]]) m.usar("roca").cilindro(x + dx, z + dz, rr, yJ + 0.5, yJ + hh, color("#8d8676"), 7);
      // león tendido sobre las rocas
      const ang = giro, c = Math.cos(ang), s = Math.sin(ang), bronce = color("#6f6656");
      m.usar("liso").caja(x, z, 2.4, 1, yJ + 2.4, yJ + 3.4, ang, bronce); m.caja(x + c * 1.4, z + s * 1.4, 0.9, 0.9, yJ + 2.9, yJ + 4, ang, bronce); m.caja(x + c * 1.6, z + s * 1.6, 1.2, 1.2, yJ + 3.3, yJ + 4.1, ang, variar(bronce, -0.05));
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; arco(x + Math.cos(a) * r * 0.85, z + Math.sin(a) * r * 0.85, x + Math.cos(a) * r * 0.42, z + Math.sin(a) * r * 0.42, yJ + 0.9, 1.8, 0.18); }
    }
  });
  // canal: borde de piedra y surtidores a los lados
  for (const p of J.estanques) {
    const q = pl(p); m.usar("sillar").muros(q, yJ - 0.1, yJ + 0.8, color("#d8ccae")); m.usar("liso").poligono(q, yJ + 0.55, color("#7fa6cf"));
    const C = caras(p), lg = C.slice().sort((a, b) => b.L - a.L)[0], n = Math.floor(lg.L / 7);
    const cc = U.centroide(p);
    for (let k = 0; k <= n; k++) for (const lado of [-1, 1]) {
      const t = k / n - 0.5, w = Math.min(C[0].L, C[1].L) * 0.32, q2 = [cc[0] + lg.tx * lg.L * t * 0.94 + lg.nx * w * lado, cc[1] + lg.ty * lg.L * t * 0.94 + lg.ny * w * lado], [x, z] = P3(q2);
      chorros.cono(x, z, 0.16, yJ + 0.55, yJ + 2.2, color("#ffffff"), 5);
    }
  }
  // estatuas de reyes (en bronce) y leones (en piedra) a los dos lados del eje del jardín
  {
    const bs = J.parterres.map(pa => local(pa.centro)[1]), b0 = Math.min(...bs) - 10, b1 = Math.max(...bs) + 10;
    const anchoEje = 7 + 3.2;
    let k = 0;
    for (let b = b0; b <= b1; b += 23, k++) for (const lado of [-1, 1]) {
      const q = [c0[0] + vx * anchoEje * lado + ux * b, c0[1] + vy * anchoEje * lado + uy * b];
      if (!U.dentro(q, real.poligono) || J.estanques.some(e => U.distBorde(q, e) < 2 || U.dentro(q, e)) || J.fuentes.some(f => Math.hypot(q[0] - f[0], q[1] - f[1]) < f[2] + 2)) continue;
      const [x, z] = P3(q);
      md.usar("sillar").caja(x, z, 1.9, 1.9, yJ, yJ + 1.8, giro, color("#ddd4c0")); md.caja(x, z, 2.3, 2.3, yJ + 1.8, yJ + 2.1, giro, color("#e6ddca"));
      if (k % 2 === 0) { figura(x, z, yJ + 2.1, 3.4, color("#6e6a5c")); md.usar("liso").caja(x, z, 0.5, 0.5, yJ + 5.5, yJ + 5.8, giro, color("#8a7a4a")); }
      else { const c = Math.cos(giro), s = Math.sin(giro), piedraL = color("#d6cdb9"); md.usar("liso").caja(x, z, 1.6, 0.8, yJ + 2.1, yJ + 3, giro, piedraL); md.caja(x + c * 0.9, z + s * 0.9, 0.8, 0.8, yJ + 2.6, yJ + 3.7, giro, piedraL); }
    }
  }
  // glorieta: columnas sobre un estrado redondo y cúpula verde
  const glorieta = (x, z, r = 4.4) => {
    const verde = color("#6f8f80");
    m.usar("sillar").cilindro(x, z, r, yJ, yJ + 0.5, color("#e2d9c4"), 12);
    for (let k = 0; k < 8; k++) { const ang = k / 8 * Math.PI * 2; m.usar("liso").cilindro(x + Math.cos(ang) * r * 0.82, z + Math.sin(ang) * r * 0.82, 0.24, yJ + 0.5, yJ + 3.9, color("#efe8d8"), 6); }
    m.usar("liso").cilindro(x, z, r * 0.98, yJ + 3.9, yJ + 4.3, color("#e8e0cc"), 12, false);
    m.usar("pizarra").cono(x, z, r * 1.05, yJ + 4.3, yJ + 7.2, verde, 12); pinaculo(x, z, yJ + 7.2);
  };
  // rosal: mata verde con la copa en flor
  const rosal = (x, z, col) => { md.usar("hierba").cilindro(x, z, 0.75, yJ, yJ + 0.9, variar(setoC, 0.04), 6); md.usar("liso").cilindro(x, z, 0.62, yJ + 0.9, yJ + 1.15, col, 6); };
  // rosaleda: seto circular con cuatro entradas, césped, anillo de rosales, paseo de grava y una glorieta en medio
  const rosaleda = (q, R) => {
    const [x, z] = P3(q), anillo = n => Array.from({ length: n }, (_, k) => [x + Math.cos(k / n * Math.PI * 2) * R, z + Math.sin(k / n * Math.PI * 2) * R]);
    m.usar("hierba").poligono(anillo(24).map(([px, pz]) => [px, pz]), yJ + 0.1, cespedC);
    m.usar("grano").cilindro(x, z, R * 0.55, yJ + 0.1, yJ + 0.16, gravaC, 20);
    for (let k = 0; k < 24; k++) {
      const a0 = k / 24 * Math.PI * 2 + giro, a1 = (k + 1) / 24 * Math.PI * 2 + giro;
      if (k % 6 === 5 || k % 6 === 0) continue;                    // cuatro entradas, alineadas con el eje del jardín
      const p1 = [x + Math.cos(a0) * R, z + Math.sin(a0) * R], p2 = [x + Math.cos(a1) * R, z + Math.sin(a1) * R];
      m.usar("hierba").caja((p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2, Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) + 0.5, 0.9, yJ, yJ + 1.1, Math.atan2(p2[1] - p1[1], p2[0] - p1[0]), setoC);
    }
    const tonos = [flores[0], flores[1], color("#d65a6a"), flores[4]];
    for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2 + giro + 0.17; if (Math.abs(Math.sin(2 * (a - giro))) < 0.22) continue; rosal(x + Math.cos(a) * R * 0.75, z + Math.sin(a) * R * 0.75, tonos[k % tonos.length]); }
    glorieta(x, z, Math.min(4.4, R * 0.3));
  };
  // los huecos de la cuadrícula del jardín (donde un parterre no cabía por el borde del risco) son rosaledas;
  // si no hay huecos, las glorietas van a los lados, donde haya sitio
  {
    const L = J.parterres.map(pa => local(pa.centro)), cols = [...new Set(L.map(([a]) => Math.round(Math.abs(a))))], filas = [...new Set(L.map(([, b]) => Math.round(b)))];
    const hay = (a, b) => L.some(([a2, b2]) => Math.abs(a2 - a) < 2 && Math.abs(b2 - b) < 2);
    let puestas = 0;
    for (const a of cols) for (const b of filas) for (const lado of [-1, 1]) {
      if (hay(a * lado, b)) continue;
      const q = W(a * lado, b);
      let R = 15; while (R > 8 && !(U.dentro(q, real.poligono) && U.distBorde(q, real.poligono) >= R + 4 && (!marco || (U.dentro(q, marco) && U.distBorde(q, marco) >= R + 2)))) R -= 1;
      if (R > 8) { rosaleda(q, R); puestas++; }
    }
    if (!puestas) {
      const as = L.map(([a]) => a), bs = L.map(([, b]) => b), bm = (Math.min(...bs) + Math.max(...bs)) / 2;
      for (const lado of [-1, 1]) { const q = W(lado > 0 ? Math.max(...as) + 40 : Math.min(...as) - 40, bm); if (libre(q, 14)) { const [x, z] = P3(q); glorieta(x, z); } }
    }
  }


  /* ---------------- pérgolas con rosales a los dos lados del jardín, arco ceremonial y columna ---------------- */
  if (marcoL) {
    const { a1, b0, b1, t0, t1 } = marcoL, hierroV = color("#3f4a42"), hojas = color("#4e7a3e");
    const rosas = [color("#c45468"), color("#e3a0b0"), color("#f0e6e0"), color("#b03a48")];
    // pérgola: arcos de hierro cada 3 m, largueros arriba y rosales trepando por encima; una a cada lado, iguales
    const bA = b0 + t0 + 8, bB = b1 - t1 - 8, aP = a1 - 4.2, ancho = 3.2, alto = 3.4;
    if (bB - bA > 20) for (const lado of [-1, 1]) {
      const a = lado * aP, n = Math.floor((bB - bA) / 3);
      let azarP = 4242; const az = () => { azarP = (azarP * 16807) % 2147483647; return azarP / 2147483647; };
      for (let k = 0; k <= n; k++) {
        const b = bA + (bB - bA) * k / n;
        const pI = P3(W(a - ancho / 2, b)), pD = P3(W(a + ancho / 2, b));
        md.usar("liso").cilindro(pI[0], pI[1], 0.12, yJ, yJ + alto, hierroV, 4, false); md.cilindro(pD[0], pD[1], 0.12, yJ, yJ + alto, hierroV, 4, false);
        // medio punto con tres tramos
        let prev = null;
        for (let j = 0; j <= 4; j++) { const ang = Math.PI * j / 4, q = P3(W(a - Math.cos(ang) * ancho / 2, b)), y = yJ + alto + Math.sin(ang) * 1.3; if (prev) { const [x1, y1, z1] = prev, mx = (x1 + q[0]) / 2, mz = (z1 + q[1]) / 2; md.caja(mx, mz, Math.hypot(q[0] - x1, q[1] - z1) + 0.1, 0.16, Math.min(y1, y) - 0.08, Math.max(y1, y) + 0.08, Math.atan2(q[1] - z1, q[0] - x1), hierroV); } prev = [q[0], y, q[1]]; }
        if (k < n) {   // rosales sobre el tramo hasta el arco siguiente
          const bm = b + (bB - bA) / n / 2, c = P3(W(a, bm)), ang = Math.atan2(P3(W(a + 1, bm))[1] - c[1], P3(W(a + 1, bm))[0] - c[0]);
          md.usar("hierba").caja(c[0], c[1], ancho + 0.6, 1.9, yJ + alto + 0.7, yJ + alto + 1.5, ang, variar(hojas, (k % 3 - 1) * 0.04));
          for (let f = 0; f < 3; f++) { const fx = (az() - 0.5) * ancho, fz = (az() - 0.5) * 2.4, q = P3(W(a + fx, bm + fz)); md.usar("liso").caja(q[0], q[1], 0.5, 0.5, yJ + alto + 1.5, yJ + alto + 1.75, ang, rosas[(k + f) % rosas.length]); }
          for (const sa of [-1, 1]) { const q = P3(W(a + sa * (ancho / 2 + 0.2), bm)); md.usar("hierba").caja(q[0], q[1], 0.45, 0.9, yJ, yJ + alto * (0.35 + az() * 0.35), ang, variar(hojas, 0.05)); md.usar("liso").caja(q[0], q[1], 0.56, 0.6, yJ + 1.2 + az(), yJ + 1.5 + az(), ang, rosas[(k + (sa > 0 ? 1 : 2)) % rosas.length]); }
        }
      }
      // banco de piedra y fuente pequeña al final de cada pérgola
      const fin = P3(W(a, bB + 4)); m.usar("sillar").cilindro(fin[0], fin[1], 1.6, yJ, yJ + 0.8, color("#ddd3bd"), 10); m.usar("liso").cilindro(fin[0], fin[1], 1.3, yJ + 0.5, yJ + 0.85, color("#7fa6cf"), 10);
    }
    // arco ceremonial sobre el eje, en la entrada del jardín desde la puerta principal
    {
      const f2 = J.fuentes[1], fb = f2 ? local(f2)[1] + f2[2] + 9 : -1e9;
      let bArco = Math.max(b1, fb);
      const pilares = b => [W(-9.5, b), W(9.5, b)];
      if (!pilares(bArco).every(q => U.dentro(q, real.poligono) && U.distBorde(q, real.poligono) >= 10)) bArco = b1;
      if (pilares(bArco).every(q => U.dentro(q, real.poligono) && U.distBorde(q, real.poligono) >= 6)) {
        const piedraA = color("#e4dac6"), ang = Math.atan2(P3(W(1, bArco))[1] - P3(W(0, bArco))[1], P3(W(1, bArco))[0] - P3(W(0, bArco))[0]);
        for (const sa of [-1, 1]) {
          const q = P3(W(sa * 9.5, bArco));
          m.usar("sillar").caja(q[0], q[1], 4, 4.4, yJ, yJ + 9.5, ang, piedraA);
          m.usar("sillar").caja(q[0], q[1], 4.6, 5, yJ, yJ + 1.2, ang, variar(piedraA, -0.06));
          const hc = P3(W(sa * 9.5, bArco + 2.35)); md.usar("liso").caja(hc[0], hc[1], 1.6, 0.3, yJ + 3, yJ + 6.5, ang, variar(piedraA, -0.12));   // hornacina
          figura(hc[0], hc[1], yJ + 3.2, 3, color("#7a7466"));
        }
        const c = P3(W(0, bArco));
        m.usar("sillar").caja(c[0], c[1], 23, 4.6, yJ + 9.5, yJ + 13.5, ang, piedraA);
        m.usar("liso").caja(c[0], c[1], 23.4, 5, yJ + 13.5, yJ + 14.1, ang, variar(piedraA, 0.05));
        m.usar("liso").caja(c[0], c[1], 12, 4.62, yJ + 10.6, yJ + 12.2, ang, ocre);                                // franja con la divisa
        for (let j = 0; j < 5; j++) {   // dovelas del medio punto
          const a0 = Math.PI * j / 5, a1 = Math.PI * (j + 1) / 5, p1 = [-Math.cos(a0) * 7.5, Math.sin(a0) * 2.4], p2 = [-Math.cos(a1) * 7.5, Math.sin(a1) * 2.4];
          const mm = P3(W((p1[0] + p2[0]) / 2, bArco)), y0 = yJ + 7 + Math.min(p1[1], p2[1]);
          m.usar("sillar").caja(mm[0], mm[1], Math.abs(p2[0] - p1[0]) + 0.4, 4.4, y0, yJ + 9.6, ang, variar(piedraA, -0.03));
        }
        figura(c[0], c[1], yJ + 14.1, 3.6, color("#6e6a5c")); bandera(c[0] + 0.01, c[1], yJ + 14.1, 6);
      }
    }
  }
  // columna conmemorativa en el centro del patio de honor
  if (real.palacio.patios[0]) {
    const [x, z] = P3(U.centroide(real.palacio.patios[0])), y = H0 + 0.3, pied = color("#ddd3bd");
    m.usar("sillar").cilindro(x, z, 3.4, y, y + 0.5, pied, 12); m.cilindro(x, z, 2.6, y + 0.5, y + 1.1, pied, 12);
    m.usar("sillar").caja(x, z, 3, 3, y + 1.1, y + 4.2, giro, variar(pied, 0.03)); m.caja(x, z, 3.4, 3.4, y + 4.2, y + 4.7, giro, pied);
    m.usar("torre").torre(x, z, 0.95, y + 4.7, y + 21, variar(pied, 0.02), 12, { piso: 2, vano: 2 });
    m.usar("sillar").caja(x, z, 2.6, 2.6, y + 21, y + 21.9, giro, pied);
    figura(x, z, y + 21.9, 4, color("#6e6a5c"));
  }

  /* ---------------- sombra de contacto horneada en la meseta: palacio, torres y muralla oscurecen el suelo de alrededor ---------------- */
  {
    const P0 = real.poligono, bb = P0.reduce((b, q) => [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[0]), Math.max(b[3], q[1])], [1e9, 1e9, -1e9, -1e9]);
    const x0 = bb[0] - 10, y0 = bb[1] - 10, x1 = bb[2] + 10, y1 = bb[3] + 10, k = Math.min(1024, Math.ceil((x1 - x0) / 0.6)) / (x1 - x0);
    const cw = Math.ceil((x1 - x0) * k), ch = Math.ceil((y1 - y0) * k);
    const base = document.createElement("canvas"); base.width = cw; base.height = ch; const g = base.getContext("2d");
    const camino2 = pts => { g.beginPath(); pts.forEach((q, i) => i ? g.lineTo((q[0] - x0) * k, (q[1] - y0) * k) : g.moveTo((q[0] - x0) * k, (q[1] - y0) * k)); g.closePath(); };
    g.fillStyle = "#000"; g.strokeStyle = "#000"; g.lineJoin = "round";
    for (const f of real.palacio.formas) { camino2(f.poly); g.fill(); }
    for (const [x, y, r] of real.palacio.torres) { g.beginPath(); g.arc((x - x0) * k, (y - y0) * k, r * 1.15 * k, 0, Math.PI * 2); g.fill(); }
    for (const [x, y] of real.torresMuro) { g.beginPath(); g.arc((x - x0) * k, (y - y0) * k, 7.5 * k, 0, Math.PI * 2); g.fill(); }
    camino2(P0); g.lineWidth = 6.5 * k; g.stroke();
    const final = document.createElement("canvas"); final.width = cw; final.height = ch; const g2 = final.getContext("2d");
    g2.filter = `blur(${Math.max(2, 3.2 * k)}px)`; g2.globalAlpha = 0.5; g2.drawImage(base, 0, 0);
    const tx = new THREE.CanvasTexture(final); tx.colorSpace = THREE.SRGBColorSpace;
    const ao = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    ao.rotation.x = -Math.PI / 2; ao.position.set(X((x0 + x1) / 2), H0 + 0.47, Z((y0 + y1) / 2)); escena.add(ao);
  }
  agregar(m);
  const mallaDetalle = agregar(md);
  const matChorro = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false });
  const mc = new THREE.Mesh(chorros.geometria(), matChorro); mc.renderOrder = 2; escena.add(mc);

  /* ---------------- gente del recinto: guardias quietos, centinelas, jardineros y cortesanos ---------------- */
  const geoDe = mal => mal.geometria();
  const guardiaM = new Malla(); {
    const tabardo = azul, acero = color("#9aa0a8"), piel = color("#d4a582");
    guardiaM.caja(0, 0, 0.62, 0.42, 0.1, 1.35, 0, tabardo); guardiaM.caja(0, 0, 0.64, 0.44, 0.75, 0.9, 0, ocre);
    guardiaM.caja(0, 0, 0.36, 0.36, 1.35, 1.62, 0, piel); guardiaM.caja(0, 0, 0.44, 0.44, 1.58, 1.86, 0, acero);
    guardiaM.caja(0.38, 0, 0.07, 0.07, 0.1, 2.6, 0, color("#6a4f34")); guardiaM.caja(0.38, 0, 0.1, 0.06, 2.6, 2.95, 0, acero);
  }
  const civilM = new Malla(); civilM.caja(0, 0, 0.6, 0.42, 0.1, 1.32, 0, color("#ffffff")); civilM.caja(0, 0, 0.34, 0.34, 1.32, 1.68, 0, color("#d9b493"));
  const matVc = new THREE.MeshLambertMaterial({ vertexColors: true });
  const fijos = [], rutas = [];
  // guardias en filas delante de cada puerta del recinto y en el patio de honor
  for (const pu of real.puertas) {
    const out = [pu.p[0] - c0[0], pu.p[1] - c0[1]], l = Math.hypot(...out) || 1, ox = out[0] / l, oy = out[1] / l, n = pu.principal ? 3 : 2;
    for (let k = 0; k < n; k++) for (const lado of [-1, 1]) fijos.push([pu.p[0] + ox * (8 + k * 3.2) - oy * 4.2 * lado, pu.p[1] + oy * (8 + k * 3.2) + ox * 4.2 * lado, Math.atan2(oy, ox), H0 + 0.1]);
  }
  /* ---------------- patio de honor ----------------
     Brurland despide a sus caballeros con todo el ceremonial: en el eje, la capilla ardiente de un caballero
     caído (catafalco con el ataúd bajo la bandera del Reino, cirios y capellanes de hábito blanco) entre dos
     filas de la guardia de honor. A los lados, dos escuadras de caballeros montados en revista y una pareja de
     caballeros grifo. Pegadas a las alas, las Cuadras Reales con caballos, pacas y abrevaderos. Junto a la
     galería, la carroza real lista para salir. Estandartes a media asta, faroles alrededor de la columna y un
     dibujo de piedra en el suelo. Todo simétrico respecto al eje. */
  const mp = new Malla(), farolesM = new Malla();
  const matFarol = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: new THREE.Color(0x000000) });
  let mallaPatio = null, mallaFaroles = null;
  if (real.palacio.patios[0]) {
    const P = real.palacio.patios[0], e1 = [P[1][0] - P[0][0], P[1][1] - P[0][1]], e2 = [P[3][0] - P[0][0], P[3][1] - P[0][1]];
    const L1 = Math.hypot(...e1), L2 = Math.hypot(...e2), yP = H0 + 0.3;
    const R = (s2, t) => [P[0][0] + e1[0] * s2 + e2[0] * t, P[0][1] + e1[1] * s2 + e2[1] * t];
    const angA = Math.atan2(e1[1], e1[0]), angB = Math.atan2(e2[1], e2[0]);    // a lo ancho / hacia la galería
    const tabardo = azul, acero = color("#9aa0a8"), piel = color("#d4a582"), blancoH = color("#ece6d8"), negro = color("#2a2628");
    // pieza en coordenadas locales de un objeto (u hacia delante, v a su izquierda)
    const pieza = (mm, x, z, ang) => (u, v, lu, lv, y0, y1, col, extra = 0) => { const c = Math.cos(ang), sn = Math.sin(ang); mm.caja(x + c * u - sn * v, z + sn * u + c * v, lu, lv, y0, y1, ang + extra, col); };
    const caballo = (x, z, y, ang, col, barda) => {
      const B = pieza(mp.usar("liso"), x, z, ang), crin = variar(col, -0.18);
      B(0, 0, 2.2, 0.82, y + 1.0, y + 1.85, col);
      for (const [u, v] of [[0.8, 0.27], [0.8, -0.27], [-0.8, 0.27], [-0.8, -0.27]]) B(u, v, 0.2, 0.2, y, y + 1.05, variar(col, -0.06));
      B(1.12, 0, 0.5, 0.44, y + 1.55, y + 2.45, col); B(1.5, 0, 0.78, 0.36, y + 2.2, y + 2.62, col); B(1.0, 0, 0.3, 0.12, y + 1.9, y + 2.6, crin);
      B(-1.2, 0, 0.22, 0.16, y + 1.05, y + 1.8, crin);
      if (barda) { B(0, 0, 2.32, 0.92, y + 1.05, y + 1.62, barda); B(0, 0, 2.34, 0.94, y + 1.05, y + 1.15, ocre); }
    };
    const jinete = (x, z, y, ang, lanza) => {
      const B = pieza(mp.usar("liso"), x, z, ang);
      B(-0.1, 0, 0.5, 0.64, y + 1.85, y + 2.75, acero); B(-0.1, 0, 0.52, 0.66, y + 2.1, y + 2.5, tabardo);
      B(-0.1, 0, 0.36, 0.36, y + 2.75, y + 3.12, acero); B(-0.16, 0, 0.34, 0.1, y + 3.12, y + 3.5, ocre);     // yelmo y penacho
      if (lanza) { B(0.15, 0.42, 0.08, 0.08, y + 1.6, y + 6.2, color("#6a4f34")); B(0.15, 0.62, 0.05, 0.36, y + 5.5, y + 6.0, tabardo); }
    };
    const persona = (x, z, y, ang, cuerpo, cabeza = piel, alto = 1.7) => { const B = pieza(mp.usar("liso"), x, z, ang); B(0, 0, 0.42, 0.6, y, y + alto * 0.78, cuerpo); B(0, 0, 0.32, 0.32, y + alto * 0.78, y + alto, cabeza); };
    const grifo = (x, z, y, ang) => {
      const B0 = pieza(mp.usar("liso"), x, z, ang), k = 1.9, B = (u, v, lu, lv, y0, y1, col) => B0(u * k, v * k, lu * k, lv * k, y + (y0 - y) * k, y + (y1 - y) * k, col), pardo = color("#a57a46"), pluma = color("#d8ccb4"), pico = color("#d9a53a");
      B(-0.5, 0, 2.8, 1.2, y + 1.0, y + 2.1, pardo);
      for (const [u, v] of [[0.6, 0.4], [0.6, -0.4], [-1.5, 0.4], [-1.5, -0.4]]) B(u, v, 0.28, 0.26, y, y + 1.1, variar(pardo, -0.08));
      B(0.95, 0, 1.0, 1.1, y + 1.1, y + 2.6, pluma); B(1.55, 0, 0.7, 0.62, y + 2.4, y + 3.1, pluma); B(2.0, 0, 0.4, 0.22, y + 2.55, y + 2.8, pico);
      for (const lado of [-1, 1]) { B(-0.2, lado * 1.7, 2.4, 2.4, y + 2.05, y + 2.3, variar(pardo, 0.04)); B(-0.6, lado * 3.1, 1.6, 1.0, y + 2.3, y + 3.0, variar(pardo, 0.06)); }
      B(-2.15, 0, 1.0, 0.2, y + 1.4, y + 1.6, pardo); B(-2.7, 0, 0.3, 0.32, y + 1.35, y + 1.7, variar(pardo, -0.15));
      B(-0.3, 0, 0.9, 1.25, y + 2.1, y + 2.4, tabardo);   // silla con gualdrapa
    };

    // suelo: cruz de piedra más oscura en los dos ejes y anillo alrededor de la columna
    const piedraO = color("#cdbf9f"), cx0 = R(0.5, 0.5);
    mp.usar("empedrado");
    mp.poligono(pl([R(0.475, 0), R(0.525, 0), R(0.525, 1), R(0.475, 1)]), yP + 0.08, piedraO);
    mp.poligono(pl([R(0, 0.47), R(1, 0.47), R(1, 0.53), R(0, 0.53)]), yP + 0.08, piedraO);
    { const [x, z] = P3(cx0); for (let k = 0; k < 32; k++) { const a0 = k / 32 * Math.PI * 2, a1 = (k + 1) / 32 * Math.PI * 2; mp.quad([x + Math.cos(a0) * 11, yP + 0.1, z + Math.sin(a0) * 11], [x + Math.cos(a1) * 11, yP + 0.1, z + Math.sin(a1) * 11], [x + Math.cos(a1) * 13.5, yP + 0.1, z + Math.sin(a1) * 13.5], [x + Math.cos(a0) * 13.5, yP + 0.1, z + Math.sin(a0) * 13.5], piedraO); } }

    // capilla ardiente en el eje, entre la puerta del palacio y la columna
    {
      const [x, z] = P3(R(0.5, 0.26)), B = pieza(mp, x, z, angB);
      mp.usar("sillar"); B(0, 0, 9, 6, yP, yP + 0.4, color("#d8ceb8")); B(0, 0, 7, 4.4, yP + 0.4, yP + 0.8, color("#d8ceb8"));
      mp.usar("liso"); B(0, 0, 3.2, 1.6, yP + 0.8, yP + 1.6, negro); B(0, 0, 2.6, 1.0, yP + 1.6, yP + 2.15, color("#5a3e2a"));   // catafalco y ataúd
      B(0, 0, 2.7, 1.1, yP + 2.15, yP + 2.25, tabardo); B(0, 0.56, 2.7, 0.04, yP + 1.4, yP + 2.25, tabardo); B(0, -0.56, 2.7, 0.04, yP + 1.4, yP + 2.25, tabardo); B(0, 0, 0.5, 1.12, yP + 2.15, yP + 2.27, ocre);
      B(0.4, 0, 0.9, 0.5, yP + 2.27, yP + 2.37, acero);   // la espada del caballero sobre la bandera
      for (const [u, v] of [[2, 1.6], [2, -1.6], [-2, 1.6], [-2, -1.6]]) {   // cirios altos
        const c = Math.cos(angB), sn = Math.sin(angB), px = x + c * u - sn * v, pz = z + sn * u + c * v;
        mp.usar("liso").cilindro(px, pz, 0.16, yP + 0.8, yP + 3.2, color("#3a3436"), 6); mp.cilindro(px, pz, 0.12, yP + 3.2, yP + 3.9, color("#f2ead8"), 6);
        farolesM.cilindro(px, pz, 0.09, yP + 3.9, yP + 4.2, color("#ffcf7a"), 5);
      }
      for (const lado of [-1, 1]) { const q = P3(R(0.5 + lado * 0.03, 0.26)); persona(q[0], q[1], yP + 0.4, angA + (lado > 0 ? Math.PI : 0), blancoH, piel, 1.75); }   // capellanes
      for (let k = 0; k < 6; k++) { const q = P3(R(0.47 + k * 0.012, 0.32)); persona(q[0], q[1], yP, angB + Math.PI, color(["#2e2a30", "#3a3438", "#4a3e44"][k % 3]), piel, 1.6 + (k % 2) * 0.12); }   // dolientes
    }
    // guardia de honor a los dos lados del eje
    for (let k = 0; k < 5; k++) for (const lado of [-1, 1]) {
      const q = R(0.5 + lado * 0.06, 0.08 + k * 0.07), ang = Math.atan2(-e1[1] * lado, -e1[0] * lado);
      fijos.push([q[0], q[1], ang, yP + 0.05]);
    }
    // caballeros montados en revista, mirando al eje
    for (const lado of [-1, 1]) for (let f = 0; f < 2; f++) for (let k = 0; k < 4; k++) {
      const [x, z] = P3(R(0.5 + lado * (0.22 + f * 0.035), 0.56 + k * 0.05)), ang = lado > 0 ? angA + Math.PI : angA;
      caballo(x, z, yP, ang, [color("#5a4636"), color("#7a5634"), color("#3e3230"), color("#8a6a4a")][(k + f) % 4], tabardo); jinete(x, z, yP, ang, true);
    }
    // caballeros grifo: el grifo con las alas abiertas, su caballero al lado y un cuidador con un cubo
    for (const lado of [-1, 1]) {
      const [x, z] = P3(R(0.5 + lado * 0.24, 0.3)), ang = angB + Math.PI;
      grifo(x, z, yP, ang);
      const c1 = P3(R(0.5 + lado * 0.24, 0.3 - 8 / L2)); persona(c1[0], c1[1], yP, angB, acero, acero, 1.8);
      const c2 = P3(R(0.5 + lado * 0.24 + lado * 3 / L1, 0.3 - 7 / L2)); persona(c2[0], c2[1], yP, angB, color("#6a5a44")); mp.usar("liso").cilindro(...P3(R(0.5 + lado * 0.24 + lado * 4 / L1, 0.3 - 6.4 / L2)), 0.25, yP, yP + 0.45, color("#7a6248"), 6);
    }
    // Cuadras Reales: cobertizo de teja pegado a cada ala, con caballos, pacas y abrevaderos
    for (const lado of [-1, 1]) {
      const sW = lado > 0 ? 1 : 0, sF = sW - lado * 6.5 / L1, t0 = 0.22, t1 = 0.78, n = 9;
      const yT = yP + 4.6, yF = yP + 3.2;
      const muro0 = P3(R(sW, t0)), muro1 = P3(R(sW, t1)), fr0 = P3(R(sF, t0)), fr1 = P3(R(sF, t1));
      mp.usar("teja").quad([muro0[0], yT, muro0[1]], [muro1[0], yT, muro1[1]], [fr1[0], yF, fr1[1]], [fr0[0], yF, fr0[1]], variar(tejaC, -0.03));
      for (let k = 0; k <= n; k++) { const t = t0 + (t1 - t0) * k / n, q = P3(R(sF, t)); mp.usar("madera").caja(q[0], q[1], 0.3, 0.3, yP, yF, angA, madera); if (k < n) { const w = P3(R(sW - lado * 3.2 / L1, t)); mp.caja(w[0], w[1], 0.15, 6.2, yP, yP + 1.4, angA, variar(madera, -0.05)); } }
      for (let k = 0; k < n; k++) {
        const t = t0 + (t1 - t0) * (k + 0.5) / n, [x, z] = P3(R(sW - lado * 3.6 / L1, t)), ang = lado > 0 ? angA : angA + Math.PI;
        if (k % 4 !== 3) caballo(x, z, yP, ang, [color("#6a4a32"), color("#8a6a4a"), color("#d8cfc0"), color("#3e3230")][k % 4], null);
        else { const pc = P3(R(sW - lado * 2.4 / L1, t)); mp.usar("liso").caja(pc[0], pc[1], 1.2, 0.9, yP, yP + 0.8, angA, color("#cfb56a")); mp.caja(pc[0], pc[1], 1.2, 0.9, yP + 0.8, yP + 1.6, angA + 0.4, color("#c4aa5e")); }
      }
      const ab = P3(R(sF + lado * 1.2 / L1, 0.5)); mp.usar("madera").caja(ab[0], ab[1], 1.0, 6, yP, yP + 0.7, angB, madera); mp.usar("liso").caja(ab[0], ab[1], 0.8, 5.8, yP + 0.55, yP + 0.72, angB, color("#7fa6cf"));
    }
    // carroza real junto a la galería, lista para salir por el eje
    {
      const [x, z] = P3(R(0.5, 0.84)), B = pieza(mp.usar("liso"), x, z, angB);
      B(0, 0, 3.4, 1.8, yP + 1.0, yP + 2.9, tabardo); B(0, 0, 3.6, 2.0, yP + 2.9, yP + 3.1, ocre); B(0, 0, 0.6, 0.6, yP + 3.1, yP + 3.5, ocre);
      B(0, 0, 3.42, 1.82, yP + 1.8, yP + 1.95, ocre);
      for (const [u, v] of [[1.15, 1.0], [1.15, -1.0], [-1.15, 1.0], [-1.15, -1.0]]) B(u, v, 1.35, 0.12, yP, yP + 1.35, negro);
      B(2.0, 0, 0.7, 1.5, yP + 1.6, yP + 1.95, madera); persona(...P3(R(0.5, 0.84 + 2.0 / L2)), yP + 1.95, angB, tabardo);
      for (const [u, v] of [[3.8, 0.62], [3.8, -0.62], [6.2, 0.62], [6.2, -0.62]]) { const c = Math.cos(angB), sn = Math.sin(angB); caballo(x + c * u - sn * v, z + sn * u + c * v, yP, angB, color("#e8e2d6"), tabardo); }
    }
    // estandartes a media asta delante del palacio y de la galería; faroles en anillo alrededor de la columna
    const banderaP = (x, z, y, largo) => { mp.usar("liso").cilindro(x, z, 0.2, y, y + largo, hierro, 5); mp.cilindro(x, z, 0.36, y + largo, y + largo + 0.4, ocre, 6); const yb = y + largo * 0.5, ang = 0.6; mp.caja(x + Math.cos(ang) * 2.4, z + Math.sin(ang) * 2.4, 4.6, 0.14, yb - 2.6, yb, ang, azul); mp.caja(x + Math.cos(ang) * 2.4, z + Math.sin(ang) * 2.4, 4.62, 0.16, yb - 1.6, yb - 1.1, ang, ocre); };
    for (const t of [0.05, 0.95]) for (const sx of [0.2, 0.35, 0.65, 0.8]) { const [x, z] = P3(R(sx, t)); banderaP(x, z, yP, 11); }
    { const [x, z] = P3(cx0); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + angA + Math.PI / 8, px = x + Math.cos(a) * 14.5, pz = z + Math.sin(a) * 14.5; mp.usar("liso").cilindro(px, pz, 0.14, yP, yP + 4.2, hierro, 6); mp.cilindro(px, pz, 0.32, yP + 4.2, yP + 4.35, hierro, 6); farolesM.caja(px, pz, 0.5, 0.5, yP + 4.35, yP + 5.0, 0, color("#ffcf7a")); mp.cono(px, pz, 0.42, yP + 5.0, yP + 5.5, hierro, 4); } }
    // mozos de cuadra entre las cuadras y el abrevadero, sirvientes cruzando hacia el palacio
    for (const lado of [-1, 1]) {
      const sF = (lado > 0 ? 1 : 0) - lado * 8.5 / L1;
      rutas.push({ tipo: "civil", pts: [R(sF, 0.24), R(sF, 0.76)], y: yP + 0.05, t: 0.3, vel: 0.8, cerrada: false, color: "#7a6248" });
      rutas.push({ tipo: "civil", pts: [R(sF, 0.7), R(sF, 0.3)], y: yP + 0.05, t: 0.6, vel: 0.7, cerrada: false, color: "#5f6a4a" });
      rutas.push({ tipo: "civil", pts: [R(0.5 + lado * 0.1, 0.03), R(0.5 + lado * 0.38, 0.45), R(0.5 + lado * 0.1, 0.9)], y: yP + 0.05, t: 0.2, vel: 0.9, cerrada: false, color: "#d8cdb4" });
    }
    mallaPatio = agregar(mp, true);
    mallaFaroles = new THREE.Mesh(farolesM.geometria(), matFarol); escena.add(mallaFaroles);
  }
  // centinelas por el adarve, jardineros alrededor de los parterres y cortesanos por el eje
  const adarve = ensanchar(real.poligono, -1.6);
  for (let k = 0; k < 10; k++) rutas.push({ tipo: "guardia", pts: adarve, y: H0 + 13, t: k / 10, vel: 1.1, cerrada: true });
  J.parterres.forEach((pa, i) => { if (i % 2 === 0) rutas.push({ tipo: "civil", pts: ensanchar(pa.poly, 0.9), y: yJ + 0.1, t: azar(), vel: 0.7, cerrada: true, color: "#7a6a4a" }); });
  if (J.caminos[0]) {
    const C = caras(J.caminos[0]), lg = C.slice().sort((a, b) => b.L - a.L)[0], cc = U.centroide(J.caminos[0]);
    const ida = [[cc[0] - lg.tx * lg.L * 0.45, cc[1] - lg.ty * lg.L * 0.45], [cc[0] + lg.tx * lg.L * 0.45, cc[1] + lg.ty * lg.L * 0.45]];
    const ropa = ["#8a3a4a", "#4a5a8a", "#6a7a3a", "#a5704a", "#5b3f52", "#d8cdb4"];
    const medioCanal = J.estanques[0] ? Math.min(...caras(J.estanques[0]).map(c => c.L)) / 2 : 0;
    for (let k = 0; k < 8; k++) { const d = (k % 2 ? 1 : -1) * (medioCanal + 1.3 + azar() * 1.2); /* por los andenes, a los lados del canal */ rutas.push({ tipo: "civil", pts: ida.map(q => [q[0] + lg.nx * d, q[1] + lg.ny * d]), y: yJ + 0.1, t: azar(), vel: 0.6 + azar() * 0.3, cerrada: false, color: ropa[k % ropa.length] }); }
  }
  const nGuardias = fijos.length + rutas.filter(r => r.tipo === "guardia").length, civiles = rutas.filter(r => r.tipo === "civil");
  const guardias = new THREE.InstancedMesh(geoDe(guardiaM), matVc, Math.max(1, nGuardias));
  const gente = new THREE.InstancedMesh(geoDe(civilM), matVc, Math.max(1, civiles.length));
  civiles.forEach((r, i) => gente.setColorAt(i, color(r.color)));
  for (const o of [guardias, gente]) o.frustumCulled = false;
  const grupo = new THREE.Group(); grupo.add(guardias, gente); grupo.visible = false; escena.add(grupo);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), E = new THREE.Vector3(1, 1, 1), EJE = new THREE.Vector3(0, 1, 0);
  const poner = (malla, i, x, y, h, ang) => { Q.setFromAxisAngle(EJE, -ang); V.set(X(x), h, Z(y)); M.compose(V, Q, E); malla.setMatrixAt(i, M); };
  fijos.forEach(([x, y, ang, h], i) => poner(guardias, i, x, y, h, Math.atan2(Z(y + Math.sin(ang)) - Z(y), X(x + Math.cos(ang)) - X(x))));
  const largo = r => { let L = 0; const n = r.pts.length; for (let i = 0; i < (r.cerrada ? n : n - 1); i++) { const a = r.pts[i], b = r.pts[(i + 1) % n]; L += Math.hypot(b[0] - a[0], b[1] - a[1]); } return L; };
  rutas.forEach(r => { r.L = largo(r); r.sentido = 1; });
  function enRuta(r) {
    let d = r.t * r.L; const n = r.pts.length;
    for (let i = 0; i < (r.cerrada ? n : n - 1); i++) { const a = r.pts[i], b = r.pts[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= l) { const t = d / (l || 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[1] - a[1], b[0] - a[0]) + (r.sentido < 0 ? Math.PI : 0)]; } d -= l; }
    return [r.pts[0][0], r.pts[0][1], 0];
  }
  function actualizar(dt) {
    let ig = fijos.length, ic = 0;
    for (const r of rutas) {
      r.t += r.sentido * r.vel * dt / (r.L || 1);
      if (r.cerrada) r.t = ((r.t % 1) + 1) % 1; else if (r.t > 1 || r.t < 0) { r.sentido = -r.sentido; r.t = Math.min(1, Math.max(0, r.t)); }
      const [x, y, ang] = enRuta(r);
      if (r.tipo === "guardia") poner(guardias, ig++, x, y, r.y, ang); else poner(gente, ic++, x, y, r.y, ang);
    }
    guardias.instanceMatrix.needsUpdate = gente.instanceMatrix.needsUpdate = true;
  }
  actualizar(0);
  const luces = noche => matFarol.emissive.set(noche ? 0xffb456 : 0x000000);
  return { grupo, actualizar, luces, detalle: [mallaDetalle, mc, mallaPatio, mallaFaroles].filter(Boolean), cuantos: () => ({ guardias: nGuardias, civiles: civiles.length, banderas: banderas.length }) };
}
