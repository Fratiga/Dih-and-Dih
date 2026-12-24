/* =============================================================================
   GENERADOR DE CIUDADES DE FOSA (lo usa js/plano-generador.js cuando plan.tipo es "fosa")
   Hecho para Sepulkrad. Arriba, una ciudad radial: anillos y avenidas en estrella, manzanas
   cortadas por callejas, barrios por sectores, plazas con torres de hueso, un recinto cerrado
   para los pocos humanos con permiso y el cerco de piedra y hueso. En medio, una gran fosa
   abierta que baja en terrazas: cada terraza es un nivel de catacumbas con criptas habitadas,
   un canal de lodo verde junto al borde que cae en cascadas al nivel de abajo y una rampa
   pegada a la pared que baja al siguiente. En el centro, una columna de vértebras unida al
   borde por puentes; al fondo, rodeado de lodo, el Trono de Ceniza.
   generar(plan) → modelo compatible con el visor y la maqueta (los campos de ciudad que no usa, vacíos)
   svg(modelo, opciones) → dibujo del plano
   modelo.alturaEn(x, y) → profundidad de cada punto (la maqueta la usa para todo lo que va encima)
============================================================================= */
(function (raiz) {
  function azar(semilla) {
    let s = semilla >>> 0;
    return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const TAU = Math.PI * 2;
  const grados = g => g * Math.PI / 180;
  const polar = (C, r, a) => [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r];
  const angDe = (C, p) => Math.atan2(p[1] - C[1], p[0] - C[0]);
  const norm = a => ((a % TAU) + TAU) % TAU;
  const entre = (a, a0, a1) => { a = norm(a); a0 = norm(a0); a1 = norm(a1); return a0 <= a1 ? a >= a0 && a <= a1 : a >= a0 || a <= a1; };
  const difAng = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const circulo = (C, r, n = 64) => Array.from({ length: n }, (_, i) => polar(C, r, i / n * TAU));
  // sector anular de r0 a r1 entre los ángulos a0 y a1; los márgenes recortan los lados radiales en metros (no en grados)
  function sector(C, r0, r1, a0, a1, pasos, m0 = 0, m1 = m0) {
    const out = [], A = (r, t) => { const aI = a0 + m0 / r, aF = a1 - m1 / r; return aI + (aF - aI) * t; };
    for (let k = 0; k <= pasos; k++) out.push(polar(C, r1, A(r1, k / pasos)));
    for (let k = pasos; k >= 0; k--) out.push(polar(C, r0, A(r0, k / pasos)));
    return out;
  }
  const centroide = p => p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length], [0, 0]);

  function generar(plan) {
    const W = plan.ancho, H = plan.alto, C = plan.centro, rnd = azar(plan.semilla || 1), F = plan.fosa;
    const prof = F.profundidad || 26, columna = F.columna || 40, nN = F.niveles.length;
    const bordes = [F.radio].concat(F.niveles.map(n => n.radio));      // bordes[t]: borde exterior de la terraza t
    const fondo = -prof * (nN + 1), fondoR = bordes[nN], isla = F.isla || 80;
    const giro = grados(plan.giroRadiales || 0), nRad = plan.radiales || 12;
    const anchoAv = plan.anchoAvenida || 10, anchoAn = plan.anchoAnillo || 8, anchoRonda = plan.anchoRonda || 12;
    const radiales = Array.from({ length: nRad }, (_, j) => giro + j / nRad * TAU);
    const anillos = [F.radio + anchoRonda / 2 + 2].concat(plan.anillos);      // el primero es la ronda del borde de la fosa
    const rExt = anillos[anillos.length - 1];
    const rCerco = rExt + (plan.cerco || 26);

    // ---------- puentes y rampas ----------
    // rampa n: baja del nivel n-1 al nivel n pegada a la pared bordes[n-1]; la última llega al fondo y sigue por una calzada sobre el lodo
    const puentes = (F.puentes || []).map(g => ({ a: grados(g), de: F.radio + 4, a2: columna - 1, ancho: 9 }));
    const enPuente = (a, r, holgura = 4) => puentes.some(p => difAng(a, p.a) * r < p.ancho / 2 + holgura);
    const rampas = [];
    for (let n = 1; n <= nN + 1; n++) {
      let a0 = grados((F.giroRampa || 0) + (n - 1) * (F.pasoRampa || 120));
      const r = bordes[n - 1] - 6, largo = F.largoRampa || 110;
      while (puentes.some(p => entre(p.a, a0 - 0.12, a0 + largo / r + 0.12))) a0 += 0.15;   // ninguna rampa bajo un puente
      rampas.push({ nivel: n, r, a0, a1: a0 + largo / r, y0: -prof * (n - 1), y1: -prof * n, ancho: 8 });
    }
    const ultima = rampas[rampas.length - 1];
    const calzada = { a: ultima.a1, de: ultima.r, a2: isla - 2, ancho: 7 };
    const enRampa = (r, a) => rampas.some(q => Math.abs(r - q.r) < q.ancho / 2 + 3 && entre(a, q.a0 - 0.02, q.a1 + 0.02));

    function alturaEn(x, y) {
      const d = Math.hypot(x - C[0], y - C[1]);
      if (d >= F.radio) return 0;
      const a = angDe(C, [x, y]);
      if (d <= columna + 0.5 || enPuente(a, d, 0)) return 0;   // la columna y los puentes están a la altura de la calle
      for (const q of rampas) if (Math.abs(d - q.r) <= q.ancho / 2 && entre(a, q.a0, q.a1)) { const t = norm(a - q.a0) / (q.a1 - q.a0); return q.y0 + (q.y1 - q.y0) * t; }
      for (let i = 0; i < nN; i++) if (d >= bordes[i + 1]) return -prof * (i + 1);
      return fondo;
    }

    // ---------- superficie ----------
    const barrios = plan.barrios || [];
    const barrioDe = (a, k) => barrios.find(b => !b.nivel && entre(a, grados(b.desde), grados(b.hasta)) && k >= (b.anilloDesde || 0) && k <= (b.anilloHasta == null ? 99 : b.anilloHasta));
    const plazas = (plan.plazas || []).map(p => ({ ...p }));
    const recintos = (plan.recintos || []).map(r => ({ ...r }));
    const edificios = [], puestos = [], establecimientos = [], manzanas = [], callejas = [], sitios = [];
    const CATALOGO = plan.comercios || {};
    let nEd = 0;
    function estilo(b) {
      const E = (b && b.estilo) || {};
      const techos = E.techos || ["#8e8896", "#9a929e", "#857f8a"], paredes = E.paredes || ["#bdb6aa", "#b0a99c", "#c6bfb2"];
      const h = E.alturas || [1, 3];
      const techo = !E.techo || E.techo === "mixto" ? (rnd() < 0.5 ? "cuatro-aguas" : "dos-aguas") : E.techo;
      return { color: techos[Math.floor(rnd() * techos.length)], pared: paredes[Math.floor(rnd() * paredes.length)], altura: h[0] + Math.floor(rnd() * (h[1] - h[0] + 1)), techo, piedra: E.piedra === true };   // sin piedra: fachada con ventanas, que de noche se encienden
    }
    const casa = (poly, b) => { const e = Object.assign({ id: "e" + (nEd++), poly, barrio: b ? b.id : null, tipo: b ? (b.tipo || b.id) : "osses", clase: "edificio" }, estilo(b)); edificios.push(e); return e; };
    // calles: anillos, avenidas y, dentro de cada manzana, callejas
    const calles = [];
    for (const r of anillos) { const c = circulo(C, r, 128); for (let i = 0; i < c.length; i++) calles.push([c[i], c[(i + 1) % c.length]]); }
    for (const a of radiales) for (let k = 0; k < anillos.length - 1; k++) calles.push([polar(C, anillos[k], a), polar(C, anillos[k + 1], a)]);

    for (let k = 0; k < anillos.length - 1; k++) {
      const w0 = k === 0 ? anchoRonda : anchoAn;
      const r0 = anillos[k] + w0 / 2 + 1.5, r1 = anillos[k + 1] - anchoAn / 2 - 1.5, rm = (r0 + r1) / 2;
      for (let j = 0; j < nRad; j++) {
        const a0 = radiales[j], a1 = radiales[j] + TAU / nRad, am = (a0 + a1) / 2;
        const b = barrioDe(am, k), pz = plazas.find(p => p.anillo === k && p.radial === j), rc = recintos.find(p => p.anillo === k && p.radial === j);
        const mg = anchoAv / 2 + 1.5;
        if (pz) {
          pz.poly = sector(C, r0, r1, a0, a1, 24, mg); pz.centro = polar(C, rm, am); pz.a = am; pz.r0 = r0; pz.r1 = r1;
          if (pz.mercado) for (let f = 0; f < 3; f++) for (let q = 0; q < 9; q++) {
            if (rnd() < 0.18) continue;
            const rr = r0 + 14 + f * (r1 - r0 - 28) / 2, aa = a0 + (mg + 16) / rr + q * (a1 - a0 - 2 * (mg + 16) / rr) / 8;
            if (difAng(aa, am) * rr < 18 && Math.abs(rr - rm) < 18) continue;   // el pie de la torre
            const p = polar(C, rr, aa); puestos.push([p[0], p[1], 2.2 + rnd() * 0.8, aa + Math.PI / 2, Math.floor(rnd() * 4)]);
          }
          sitios.push({ id: "plaza:" + pz.id, centro: pz.centro });
          continue;
        }
        const bb = rc ? { id: rc.id, tipo: rc.tipo || "humanos", estilo: rc.estilo, lote: rc.lote, fondo: rc.fondo, comercio: rc.comercio } : b;
        // la manzana se corta en tramos con callejas radiales
        const L = (a1 - a0) * rm, nSub = Math.max(1, Math.round(L / (plan.tramo || 105)));
        for (let s = 0; s < nSub; s++) {
          const s0 = a0 + (a1 - a0) * s / nSub, s1 = a0 + (a1 - a0) * (s + 1) / nSub;
          const m0 = s === 0 ? mg : 2.2, m1 = s === nSub - 1 ? mg : 2.2;
          manzanas.push({ poly: sector(C, r0, r1, s0, s1, 8, m0, m1), barrio: bb ? bb.id : null, recinto: rc ? rc.id : null });
          if (s < nSub - 1) callejas.push([polar(C, r0 - 1, s1), polar(C, r1 + 1, s1)]);
          // filas de casas: una contra cada calle y, si la manzana es honda, alguna suelta en medio (el resto son patios)
          const lote = (bb && bb.lote) || 15, fondoCasa = Math.min((bb && bb.fondo) || 15, (r1 - r0) / 2 - 2);
          const filas = [[r1 - fondoCasa, r1, false], [r0, r0 + fondoCasa, false]];
          if (r1 - r0 - 2 * fondoCasa > 30) filas.push([rm - fondoCasa / 2, rm + fondoCasa / 2, true]);
          for (const [fr0, fr1, suelta] of filas) {
            const rr = (fr0 + fr1) / 2, aI = s0 + (m0 + 1) / rr, aF = s1 - (m1 + 1) / rr, n = Math.max(1, Math.round((aF - aI) * rr / lote));
            for (let q = 0; q < n; q++) {
              if (rnd() < (suelta ? 0.55 : ((bb && bb.vacio) || 0.05))) continue;
              const q0 = aI + (aF - aI) * q / n, q1 = aI + (aF - aI) * (q + 1) / n, sep = 0.7 / rr;
              casa(sector(C, fr0 + 0.4, fr1 - 0.4, q0 + sep, q1 - sep, 1), bb);
            }
          }
        }
        // comercios del sector
        const cat = bb && CATALOGO[bb.comercio || bb.tipo || bb.id];
        if (cat) for (const [tipo, cuantos] of Object.entries(cat)) for (let t = 0; t < cuantos; t++) {
          if (rnd() > 0.32) continue;
          const lista = edificios.filter(e => e.barrio === bb.id && !e.tienda && Math.abs(Math.hypot(...centroide(e.poly).map((v, i) => v - C[i])) - rm) < (r1 - r0) / 2 + 1 && entre(angDe(C, centroide(e.poly)), a0, a1));
          const e = lista[Math.floor(rnd() * lista.length)]; if (!e) continue;
          e.tienda = true; const c = centroide(e.poly); establecimientos.push({ id: "t-" + e.id, tipo, x: c[0], y: c[1], barrio: e.barrio, edificio: e.id });
        }
        if (rc) { rc.poly = sector(C, r0 - 2.5, r1 + 2.5, a0, a1, 16, mg - 2.5); rc.centro = polar(C, rm, am); rc.puerta = polar(C, r1 + 2.5, am); rc.a = am; sitios.push({ id: "recinto:" + rc.id, centro: rc.centro }); }
      }
    }

    // ---------- torres de hueso: alrededor de la fosa y en las plazas que la piden ----------
    const torresHueso = [];
    for (let t = 0; t < (F.torres || 6); t++) {
      const a = grados(F.giroTorres || 0) + (t + 0.5) / (F.torres || 6) * TAU, p = polar(C, anillos[0] + anchoRonda / 2 + 20, a);
      torresHueso.push({ x: p[0], y: p[1], r: 9, alto: 62 + rnd() * 24, giro: rnd() * TAU });
    }
    for (const p of plazas) if (p.torre && p.centro) torresHueso.push({ x: p.centro[0], y: p.centro[1], r: 11, alto: 88 + rnd() * 18, giro: rnd() * TAU, plaza: p.id });
    torresHueso.forEach((t, i) => sitios.push({ id: "torre-" + i, centro: [t.x, t.y] }));
    const quitarCerca = (p, r) => { for (let i = edificios.length - 1; i >= 0; i--) { const c = centroide(edificios[i].poly); if (Math.hypot(c[0] - p[0], c[1] - p[1]) < r) { const e = edificios.splice(i, 1)[0]; const ti = establecimientos.findIndex(t => t.edificio === e.id); if (ti >= 0) establecimientos.splice(ti, 1); } } };
    for (const t of torresHueso) if (!t.plaza) quitarCerca([t.x, t.y], t.r + 13);

    // ---------- cerco exterior, puertas y caminos ----------
    const cerco = circulo(C, rCerco, 96), torresCerco = cerco.filter((_, i) => i % 4 === 2);
    const caminos = [], salidas = [], puertas = [];
    for (const c of plan.caminos || []) {
      const a = grados(c.angulo), fin = c.hacia, pts = [polar(C, rExt, a), polar(C, rCerco + 20, a)];
      const ini = pts[1], L = Math.hypot(fin[0] - ini[0], fin[1] - ini[1]), n = Math.max(2, Math.round(L / 70));
      const nx = -(fin[1] - ini[1]) / L, ny = (fin[0] - ini[0]) / L, amp = c.serpentea == null ? 24 : c.serpentea;
      for (let k = 1; k <= n; k++) { const t = k / n, d = Math.sin(t * Math.PI) * Math.sin(t * 7 + a * 3) * amp; pts.push([ini[0] + (fin[0] - ini[0]) * t + nx * d, ini[1] + (fin[1] - ini[1]) * t + ny * d]); }
      caminos.push({ id: c.id, nombre: c.nombre, destino: c.destino, lugarId: c.lugarId, ancho: c.ancho || 7, puntos: pts });
      const pg = polar(C, rCerco, a); puertas.push([pg[0], pg[1], a + Math.PI / 2]);
      // el letrero de la salida: el último punto que cabe dentro del marco
      let s = pts.length - 1; while (s > 2 && (pts[s][0] < 110 || pts[s][1] < 40 || pts[s][0] > W - 110 || pts[s][1] > H - 40)) s--;
      const q0 = pts[Math.max(1, s - 1)], q1 = pts[s];
      if (!c.sinLetrero) salidas.push({ id: c.id, nombre: c.nombre || "", destino: c.destino, lugarId: c.lugarId, punto: q1, angulo: Math.atan2(q1[1] - q0[1], q1[0] - q0[0]) });
    }
    // recintos de fuera (Karnhold): cerco, puerta hacia la ciudad y barracones en filas
    const fuera = (plan.fuera || []).map(f => {
      const muro = circulo(f.centro, f.radio, 90), barracones = [];
      const ang = Math.atan2(C[1] - f.centro[1], C[0] - f.centro[0]), c = Math.cos(ang + Math.PI / 2), s = Math.sin(ang + Math.PI / 2);
      for (let fila = -9; fila <= 9; fila++) for (let col = -9; col <= 9; col++) {
        const u = fila * 30, v = col * 32, p = [f.centro[0] + u * c - v * s, f.centro[1] + u * s + v * c];
        if (Math.hypot(p[0] - f.centro[0], p[1] - f.centro[1]) > f.radio - 26 || Math.abs(fila) < 1 || p[0] < -30 || p[0] > W + 30 || p[1] < -30 || p[1] > H + 30) continue;
        const P2 = (x, y) => [p[0] + x * c - y * s, p[1] + x * s + y * c];
        barracones.push([P2(-12, -5), P2(12, -5), P2(12, 5), P2(-12, 5)]);
      }
      sitios.push({ id: "fuera:" + f.id, centro: polar(f.centro, f.radio * 0.55, ang) });
      return { ...f, muro, barracones, puerta: polar(f.centro, f.radio, ang), angPuerta: ang };
    });
    const dentroFuera = p => fuera.some(f => Math.hypot(p[0] - f.centro[0], p[1] - f.centro[1]) < f.radio + 18);
    // tierra muerta fuera del cerco: árboles pálidos, sin hojas
    const copas = [];
    for (let k = 0; k < 560; k++) {
      const p = [rnd() * W, rnd() * H];
      if (Math.hypot(p[0] - C[0], p[1] - C[1]) < rCerco + 40 || dentroFuera(p)) continue;
      if (caminos.some(c => c.puntos.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 16))) continue;
      copas.push([p[0], p[1], 2.6 + rnd() * 2.6, rnd() < 0.75 ? 3 : 1]);
    }

    // ---------- la fosa ----------
    const cascadasDe = F.niveles.map((N, i) => { const out = []; for (let c = 0; c < (N.cascadas || 3); c++) { const a = grados((F.giroCascadas || 30) + i * 47 + c * 360 / (N.cascadas || 3)); if (!enPuente(a, bordes[i + 1], 8) && !rampas.some(q => entre(a, q.a0 - 0.1, q.a1 + 0.1))) out.push(a); } return out; });
    const terrazas = [];
    for (let i = 0; i < nN; i++) {
      const ext = bordes[i], int = bordes[i + 1], y = -prof * (i + 1), N = F.niveles[i], ancho = ext - int;
      const casas = [], canal = int + 5, cae = i > 0 ? cascadasDe[i - 1] : [];
      const filas = ancho >= 62 ? [[int + 13, int + 27], [ext - 27, ext - 13]] : [[int + 13, ext - 13]];
      const al = N.alturas || [5, 9];
      for (const [fr0, fr1] of filas) {
        const rr = (fr0 + fr1) / 2, n = Math.floor(TAU * rr / (N.lote || 17));
        for (let q = 0; q < n; q++) {
          const a = q / n * TAU, a1 = (q + 1) / n * TAU, am = (a + a1) / 2;
          if (enRampa(rr, am) || enRampa(fr1, am) || enPuente(am, rr, 7) || rnd() < (N.vacio || 0.1)) continue;
          if (cae.some(c => difAng(am, c) * rr < 13)) continue;                                                  // donde cae la cascada de arriba
          if (rampas.some(rp => rp.nivel === i + 2 && difAng(am, rp.a0) * rr < 16)) continue;                  // la boca de la rampa que baja
          casas.push({ poly: sector(C, fr0, fr1, a + 0.9 / rr, a1 - 0.9 / rr, 1), alto: al[0] + rnd() * (al[1] - al[0]), techo: N.techo || "cripta" });
        }
      }
      terrazas.push({ i, ext, int, y, nombre: N.nombre, id: N.id, casas, cascadas: cascadasDe[i], cae, canal });
      sitios.push({ id: "nivel:" + N.id, centro: polar(C, (ext + int) / 2, grados(N.etiqueta == null ? 200 + i * 40 : N.etiqueta)) });
    }
    const trono = polar(C, (columna + isla) / 2, grados(F.anguloTrono || 90));
    const pozo = polar(C, (columna + isla) / 2 + 2, grados((F.anguloTrono || 90) + 150));
    sitios.push({ id: "trono", centro: trono }, { id: "columna", centro: C }, { id: "pozo", centro: pozo }, { id: "lodo", centro: polar(C, (isla + fondoR) / 2, grados((F.anguloTrono || 90) + 60)) });
    puentes.forEach((p, i) => sitios.push({ id: "puente-" + i, centro: polar(C, (p.de + bordes[1]) / 2, p.a) }));
    rampas.forEach(q => sitios.push({ id: "rampa-" + q.nivel, centro: polar(C, q.r, (q.a0 + q.a1) / 2) }));

    // ---------- etiquetas de barrio ----------
    const etiquetasBarrio = [];
    for (const b of barrios) {
      if (b.nivel) {
        const t = terrazas[b.nivel - 1]; const p = t ? polar(C, (t.ext + t.int) / 2, grados(b.angulo || 0)) : polar(C, (isla + fondoR) / 2, grados(b.angulo || 0));
        etiquetasBarrio.push({ id: b.id, nombre: b.nombre, x: p[0], y: p[1], ancho: 200, zona: "ciudad", texto: b.texto || "" });
        sitios.push({ id: "barrio:" + b.id, centro: p }); continue;
      }
      const d0 = b.desde, d1 = b.hasta < b.desde ? b.hasta + 360 : b.hasta, am = grados(b.etiqueta == null ? (d0 + d1) / 2 : b.etiqueta);
      const k0 = b.anilloDesde || 0, k1 = Math.min(b.anilloHasta == null ? 99 : b.anilloHasta, anillos.length - 2);
      const r = b.radioEtiqueta || (anillos[k0] + anillos[k1 + 1]) / 2, p = polar(C, r, am);
      etiquetasBarrio.push({ id: b.id, nombre: b.nombre, x: p[0], y: p[1], ancho: 320, zona: "ciudad", texto: b.texto || "" });
      sitios.push({ id: "barrio:" + b.id, centro: p });
    }
    for (const r of recintos) if (r.nombre && r.centro) etiquetasBarrio.push({ id: r.id, nombre: r.nombre, x: r.centro[0], y: r.centro[1], ancho: 150, zona: "ciudad", texto: r.texto || "" });
    for (const f of fuera) etiquetasBarrio.push({ id: f.id, nombre: f.nombre, x: f.centro[0] + (f.dxEtiqueta || 0), y: f.centro[1] + (f.dyEtiqueta || 0), ancho: 200, zona: "fuera", texto: f.texto || "" });
    const barrioEn = pt => {
      const d = Math.hypot(pt[0] - C[0], pt[1] - C[1]);
      if (d < F.radio) { for (const t of terrazas) if (d >= t.int) { const b = barrios.find(x => x.nivel === t.i + 1); return b ? b.id : ""; } return ""; }
      let k = 0; while (k < anillos.length - 1 && d > anillos[k + 1]) k++;
      const b = barrioDe(angDe(C, pt), k); return b ? b.id : "";
    };

    return {
      tipo: "fosa", plan, alturaEn, centro: C,
      fosa: { radio: F.radio, bordes, prof, fondo, fondoR, columna, isla, terrazas, rampas, calzada, puentes, trono, pozo, anguloTrono: grados(F.anguloTrono || 90) },
      anillos, radiales, rCerco, cercoPoly: cerco, torresHueso, plazas, recintos, fuera, manzanas, callejas, sitios,
      anchoAv, anchoAn, anchoRonda,
      // lo que la maqueta y el visor esperan de cualquier plano (vacío si aquí no tiene sentido)
      costa: { tierra: [[0, 0], [W, 0], [W, H], [0, H]], linea: [[-200, H + 250], [W + 200, H + 250]], huecos: [circulo(C, F.radio, 160)] },
      parcelas: [], celdas: [], plaza: null, monumentos: [], caminos, calles, edificios, chimeneas: [], puestos,
      recinto: null, fortaleza: null, muralla: [cerco.concat([cerco[0]])], torres: torresCerco, puertas, tapiadas: [], murallaVieja: [], torresViejas: [], muelles: [], barcos: [], islas: [], establecimientos, soportales: [],
      carretas: [], acantilados: [], vallas: [], tumbas: [], surcos: [], copas, etiquetasBarrio, salidas, barrioEn
    };
  }

  /* ---------------- dibujo ---------------- */
  const f1 = n => Math.round(n * 10) / 10;
  const camino = (pts, cerrar) => pts.map((q, i) => (i ? "L" : "M") + f1(q[0]) + " " + f1(q[1])).join("") + (cerrar ? "Z" : "");
  const circ = (x, y, r) => `M${f1(x - r)} ${f1(y)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0`;
  const arco = (C, r, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, k) => polar(C, r, a0 + (a1 - a0) * k / n));
  // franja recta de ancho w entre A y B
  const franja = (A, B, w) => { const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * w / 2, ny = dx / l * w / 2; return [[A[0] - nx, A[1] - ny], [A[0] + nx, A[1] + ny], [B[0] + nx, B[1] + ny], [B[0] - nx, B[1] - ny]]; };
  function svg(m, opciones) {
    const o = opciones || {}, P = m.plan, W = P.ancho, H = P.alto, C = m.centro, F = m.fosa, id = (P.id || "fosa") + "-", out = [];
    out.push(`<defs>
      <radialGradient id="${id}papel" cx=".5" cy=".5" r=".75"><stop offset="0" stop-color="#d3ccb8"/><stop offset=".7" stop-color="#c4bca5"/><stop offset="1" stop-color="#b0a68e"/></radialGradient>
      <radialGradient id="${id}hondo"><stop offset="0" stop-color="#2a2629"/><stop offset="1" stop-color="#4a4446"/></radialGradient>
      <radialGradient id="${id}brillo"><stop offset="0" stop-color="#b6e070" stop-opacity=".5"/><stop offset="1" stop-color="#b6e070" stop-opacity="0"/></radialGradient>
      <pattern id="${id}losas" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="#b9b2a2"/><path d="M0 3.5h7M3.5 0v3.5M0 7V3.5" stroke="#8e877a" stroke-width=".4"/></pattern>
    </defs>`);
    out.push(`<rect x="-60" y="-60" width="${W + 120}" height="${H + 120}" fill="#ada48c"/><rect x="0" y="0" width="${W}" height="${H}" fill="url(#${id}papel)"/>`);
    if (o.ruido) out.push(`<pattern id="${id}ruido" width="160" height="160" patternUnits="userSpaceOnUse"><image href="${o.ruido}" width="160" height="160"/></pattern><rect x="0" y="0" width="${W}" height="${H}" fill="url(#${id}ruido)" opacity=".5"/>`);
    // árboles muertos: copa clara y rala
    out.push(`<path d="${m.copas.map(([x, y, r]) => circ(x + r * .35, y + r * .35, r)).join("")}" fill="#2a2620" fill-opacity=".2"/><path d="${m.copas.map(([x, y, r]) => circ(x, y, r)).join("")}" fill="#b5ad94" stroke="#6e6a5a" stroke-width=".6"/>`);
    // recintos de fuera (Karnhold)
    for (const f of m.fuera) {
      out.push(`<path d="${camino(f.muro, true)}" fill="#b4aa90"/>`);
      out.push(`<path d="${f.barracones.map(b => camino(b, true)).join("")}" fill="#1e1a18" fill-opacity=".22" transform="translate(2 2.5)"/><path d="${f.barracones.map(b => camino(b, true)).join("")}" fill="#7f7466" stroke="#3a3430" stroke-width=".6"/>`);
      out.push(`<path d="${camino(f.muro, true)}" fill="none" stroke="#3a3436" stroke-width="4"/><path d="${camino(f.muro, true)}" fill="none" stroke="#e0d6c0" stroke-width="1" stroke-dasharray="2 5"/>`);
      out.push(`<path d="${circ(f.puerta[0], f.puerta[1], 6)}" fill="#57525a" stroke="#2a2628"/>`);
    }
    // caminos
    for (const c of m.caminos) { const d = camino(c.puntos); out.push(`<path d="${d}" fill="none" stroke="#7a7262" stroke-width="${c.ancho + 2.4}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".6"/><path d="${d}" fill="none" stroke="#d9d2bf" stroke-width="${c.ancho}" stroke-linecap="round" stroke-linejoin="round"/>`); }
    // suelo de la ciudad: las calles son lo que queda entre manzanas
    out.push(`<path d="${circ(C[0], C[1], m.rCerco)}" fill="#ddd6c4"/>`);
    out.push(`<path d="${m.manzanas.filter(z => !z.recinto).map(z => camino(z.poly, true)).join("")}" fill="#a49c8a"/>`);
    const deRecinto = m.manzanas.filter(z => z.recinto); if (deRecinto.length) out.push(`<path d="${deRecinto.map(z => camino(z.poly, true)).join("")}" fill="#b9ab8c"/>`);
    for (const p of m.plazas) if (p.poly) out.push(`<path d="${camino(p.poly, true)}" fill="url(#${id}losas)" stroke="#7e7768" stroke-width=".7"/>`);
    // edificios: con tejado, y sin él (los de los muertos)
    const conTecho = m.edificios.filter(e => e.techo !== "ninguno"), sinTecho = m.edificios.filter(e => e.techo === "ninguno");
    out.push(`<path d="${m.edificios.map(e => camino(e.poly, true)).join("")}" fill="#1e1a18" fill-opacity=".24" transform="translate(2.5 3)"/>`);
    const porColor = {}; conTecho.forEach(e => (porColor[e.color] = porColor[e.color] || []).push(camino(e.poly, true)));
    for (const [c, l] of Object.entries(porColor)) out.push(`<path d="${l.join("")}" fill="${c}" stroke="#2e2a30" stroke-width=".7"/>`);
    if (sinTecho.length) out.push(`<path d="${sinTecho.map(e => camino(e.poly, true)).join("")}" fill="#4b474e" stroke="#c2baa8" stroke-width="1.6" stroke-linejoin="round"/>`);
    // recintos de dentro (el de los humanos): tapia y puerta
    for (const r of m.recintos) if (r.poly) { out.push(`<path d="${camino(r.poly, true)}" fill="none" stroke="#3a3436" stroke-width="2.6"/>`); out.push(`<path d="${circ(r.puerta[0], r.puerta[1], 3.6)}" fill="#ddd6c4" stroke="#3a3436" stroke-width="1.2"/>`); }
    // puestos del mercado
    const tonos = ["#7a5a48", "#5f686a", "#857650", "#6a5040"];
    if (m.puestos.length) out.push(m.puestos.map(([x, y, r, a, k]) => { const c = Math.cos(a), s = Math.sin(a); return `<path d="${camino([[-r, -r * .7], [r, -r * .7], [r, r * .7], [-r, r * .7]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]), true)}" fill="${tonos[k % 4]}" stroke="#3a3430" stroke-width=".5"/>`; }).join(""));

    // ---- la fosa ----
    out.push(`<path d="${circ(C[0], C[1], F.radio + 3)}" fill="none" stroke="#2e2a2c" stroke-width="6"/>`);
    const tonoNivel = i => { const v = Math.round(146 - i * 24); return `rgb(${v},${v - 5},${v - 12})`; };
    F.terrazas.forEach(t => out.push(`<path d="${circ(C[0], C[1], t.ext)}${circ(C[0], C[1], t.int)}" fill="${tonoNivel(t.i)}" fill-rule="evenodd"/>`));
    out.push(`<path d="${circ(C[0], C[1], F.fondoR)}" fill="url(#${id}hondo)"/>`);
    // lodo del fondo, con brillo
    out.push(`<path d="${circ(C[0], C[1], F.fondoR - 2)}${circ(C[0], C[1], F.isla)}" fill="#4e7a2c" fill-rule="evenodd"/><path d="${circ(C[0], C[1], F.fondoR)}" fill="url(#${id}brillo)"/>`);
    for (let k = 0; k < 3; k++) out.push(`<path d="${circ(C[0], C[1], F.isla + 10 + k * (F.fondoR - F.isla - 18) / 2)}" fill="none" stroke="#a8d466" stroke-width="1.2" stroke-dasharray="${5 + k * 3} ${9 + k * 4}" opacity=".7"/>`);
    out.push(`<path d="${circ(C[0], C[1], F.isla)}" fill="#3e3a3b" stroke="#1c1a1c" stroke-width="1.4"/>`);
    const Z = F.calzada; out.push(`<path d="${camino(franja(polar(C, Z.de, Z.a), polar(C, Z.a2, Z.a), Z.ancho), true)}" fill="#8a8478" stroke="#1e1c1e" stroke-width=".8"/>`);
    F.terrazas.forEach(t => {
      // sombra de la pared sobre la terraza, el muro y el canal
      out.push(`<path d="${circ(C[0], C[1], t.ext)}${circ(C[0], C[1], t.ext - 9)}" fill="#000" fill-opacity=".18" fill-rule="evenodd"/>`);
      out.push(`<path d="${circ(C[0], C[1], t.int)}" fill="none" stroke="#1e1c1e" stroke-width="3"/>`);
      out.push(`<path d="${circ(C[0], C[1], t.canal)}" fill="none" stroke="#5e8c34" stroke-width="5.5"/><path d="${circ(C[0], C[1], t.canal)}" fill="none" stroke="#bfe57a" stroke-width="1" stroke-dasharray="4 9" opacity=".8"/>`);
      // lo que cae de arriba corre por un caño hasta el canal de esta terraza
      for (const a of t.cae) out.push(`<path d="${camino([polar(C, t.ext - 2, a), polar(C, t.canal, a)])}" stroke="#5e8c34" stroke-width="4"/>`);
      out.push(`<path d="${t.casas.map(c => camino(c.poly, true)).join("")}" fill="#1a1618" fill-opacity=".3" transform="translate(1.5 2)"/><path d="${t.casas.map(c => camino(c.poly, true)).join("")}" fill="${["#6a6570", "#5d5862", "#524d56", "#48444c"][t.i % 4]}" stroke="#1e1c20" stroke-width=".6"/>`);
      for (const a of t.cascadas) { const p = polar(C, t.canal, a), q = polar(C, t.int - 6, a); out.push(`<path d="${camino([p, q])}" stroke="#8cc24c" stroke-width="7" stroke-linecap="round" opacity=".85"/><path d="${camino([p, q])}" stroke="#d6f29a" stroke-width="1.6" stroke-dasharray="3 4"/>`); }
    });
    // rampas pegadas a la pared, con peldaños
    for (const q of F.rampas) {
      const ext = arco(C, q.r + q.ancho / 2, q.a0, q.a1, 20), int = arco(C, q.r - q.ancho / 2, q.a0, q.a1, 20).reverse();
      out.push(`<path d="${camino(ext.concat(int), true)}" fill="#cfc6b2" stroke="#2e2a28" stroke-width=".9"/>`);
      const pas = []; for (let k = 1; k < 18; k++) { const a = q.a0 + (q.a1 - q.a0) * k / 18; pas.push(camino([polar(C, q.r - q.ancho / 2, a), polar(C, q.r + q.ancho / 2, a)])); }
      out.push(`<path d="${pas.join("")}" stroke="#8a8270" stroke-width=".7"/>`);
    }
    // puentes con sus pilares en cada terraza
    for (const p of F.puentes) {
      const A = polar(C, p.de, p.a), B = polar(C, p.a2, p.a);
      out.push(`<path d="${camino(franja(A, B, p.ancho + 2), true)}" fill="#000" fill-opacity=".28" transform="translate(5 6)"/>`);
      out.push(`<path d="${camino(franja(A, B, p.ancho), true)}" fill="#e2d8c2" stroke="#2e2a28" stroke-width="1.1"/>`);
      const pil = F.terrazas.map(t => polar(C, (t.ext + t.int) / 2, p.a)).concat([polar(C, (F.isla + F.fondoR) / 2, p.a)]);
      out.push(`<path d="${pil.map(([x, y]) => circ(x, y, 2.4)).join("")}" fill="#9a9078"/>`);
    }
    // columna de vértebras vista desde arriba
    out.push(`<path d="${circ(C[0] + 5, C[1] + 6, F.columna)}" fill="#000" fill-opacity=".3"/><path d="${circ(C[0], C[1], F.columna)}" fill="#e6dcc6" stroke="#3a3430" stroke-width="1.6"/>`);
    out.push(`<path d="${circ(C[0], C[1], F.columna * 0.7)}" fill="#d6ccb4" stroke="#9a9078" stroke-width="1.2"/><path d="${circ(C[0], C[1], F.columna * 0.22)}" fill="#2a2628"/>`);
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; out.push(`<path d="${camino([polar(C, F.columna * 0.72, a), polar(C, F.columna * 0.98, a)])}" stroke="#9a9078" stroke-width="1"/>`); }
    // trono y pozo tapado
    const [tx, ty] = F.trono, at = F.anguloTrono;
    out.push(`<path d="${camino(franja(polar(C, F.columna, at), polar(C, F.isla - 4, at), 24), true)}" fill="#2a2628" stroke="#9a9486" stroke-width="1.2"/><path d="${circ(tx, ty, 5)}" fill="#9a9486"/>`);
    const [px, py] = F.pozo; out.push(`<path d="${circ(px, py, 8)}" fill="#141214" stroke="#6a6466" stroke-width="1.4"/><path d="M${f1(px - 8)} ${f1(py)}h16M${f1(px)} ${f1(py - 8)}v16" stroke="#7a7476" stroke-width="1.2"/>`);
    // torres de hueso
    const TH = m.torresHueso;
    out.push(`<path d="${TH.map(t => circ(t.x + 6, t.y + 7, t.r)).join("")}" fill="#1e1a18" fill-opacity=".3"/><path d="${TH.map(t => circ(t.x, t.y, t.r)).join("")}" fill="#ece3ce" stroke="#3a3430" stroke-width="1.2"/>`);
    out.push(`<path d="${TH.map(t => { let d = ""; for (let k = 0; k < 5; k++) { const a = t.giro + k / 5 * TAU; d += camino([polar([t.x, t.y], t.r, a), polar([t.x, t.y], t.r + 6, a + 0.25)]); } return d + circ(t.x, t.y, t.r * 0.45); }).join("")}" fill="none" stroke="#5a5244" stroke-width="1.1"/>`);
    // cerco de piedra y hueso, torres y puertas
    out.push(`<path d="${camino(m.cercoPoly, true)}" fill="none" stroke="#3a3436" stroke-width="5"/><path d="${camino(m.cercoPoly, true)}" fill="none" stroke="#e0d6c0" stroke-width="1.2" stroke-dasharray="2 5"/>`);
    out.push(`<path d="${m.torres.map(([x, y]) => circ(x, y, 6)).join("")}" fill="#57525a" stroke="#2a2628" stroke-width="1"/>`);
    out.push(`<path d="${m.puertas.map(([x, y, a]) => { const c = Math.cos(a), s = Math.sin(a); return camino([[x - c * 8, y - s * 8], [x + c * 8, y + s * 8]]); }).join("")}" stroke="#d9d2bf" stroke-width="7"/>`);
    out.push(`<path d="${m.puertas.map(([x, y, a]) => { const c = Math.cos(a), s = Math.sin(a); return circ(x - c * 11, y - s * 11, 5) + circ(x + c * 11, y + s * 11, 5); }).join("")}" fill="#57525a" stroke="#2a2628"/>`);
    out.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="none" stroke="#5a4f40" stroke-width="3"/>`);
    return out.join("");
  }

  const API = { generar, svg };
  if (typeof module === "object" && module.exports) module.exports = API; else raiz.PlanoFosa = API;
})(typeof window !== "undefined" ? window : globalThis);
