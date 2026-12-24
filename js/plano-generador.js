/* =============================================================================
   GENERADOR DE PLANOS DE CIUDADES (propio)
   Convierte la descripción de una ciudad (data/planos/*.js) en geometría: costa,
   celdas de Voronoi, murallas, calles, caminos, barrios, edificios, muelles,
   campos y bosque. Es determinista: la misma semilla con los mismos parámetros
   da siempre el mismo plano. No toca el DOM; PlanoGenerador.svg() devuelve el
   dibujo como texto, así que también corre en Node para probarlo.
============================================================================= */
(function (raiz) {
  "use strict";

  /* ---------- Azar con semilla ---------- */
  function azar(semilla) {
    let a = (semilla >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- Geometría básica ---------- */
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function area(p) { let s = 0; for (let i = 0, n = p.length; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
  function centroide(p) {
    let x = 0, y = 0, s = 0;
    for (let i = 0, n = p.length; i < n; i++) { const a = p[i], b = p[(i + 1) % n], c = a[0] * b[1] - b[0] * a[1]; x += (a[0] + b[0]) * c; y += (a[1] + b[1]) * c; s += c; }
    if (Math.abs(s) < 1e-9) { let mx = 0, my = 0; p.forEach(q => { mx += q[0]; my += q[1]; }); return [mx / p.length, my / p.length]; }
    return [x / (3 * s), y / (3 * s)];
  }
  function orientar(p) { return area(p) < 0 ? p.slice().reverse() : p; }
  function dentro(pt, p) {
    let d = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const a = p[i], b = p[j];
      if ((a[1] > pt[1]) !== (b[1] > pt[1]) && pt[0] < (b[0] - a[0]) * (pt[1] - a[1]) / (b[1] - a[1]) + a[0]) d = !d;
    }
    return d;
  }
  /* Recorta un polígono por el semiplano a·x + b·y <= c */
  function semiplano(p, a, b, c) {
    const out = [];
    for (let i = 0, n = p.length; i < n; i++) {
      const P = p[i], Q = p[(i + 1) % n];
      const fp = a * P[0] + b * P[1] - c, fq = a * Q[0] + b * Q[1] - c;
      if (fp <= 0) out.push(P);
      if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) { const t = fp / (fp - fq); out.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]); }
    }
    return out;
  }
  /* Recorta cualquier polígono (sujeto) por uno convexo (recortador) */
  function recortar(sujeto, convexo) {
    let out = sujeto; const c = orientar(convexo);
    for (let i = 0, n = c.length; i < n && out.length; i++) {
      const A = c[i], B = c[(i + 1) % n];
      // interior a la izquierda de A→B (orientación positiva): (B-A)×(P-A) >= 0  ->  -dy·x + dx·y ... normalizado a semiplano
      const dx = B[0] - A[0], dy = B[1] - A[1];
      out = semiplano(out, dy, -dx, dy * A[0] - dx * A[1]);
    }
    return out;
  }
  /* Encoge un polígono convexo: cada lado se mete hacia dentro su propia distancia */
  function encoger(p, d) {
    p = orientar(p); const n = p.length; if (n < 3) return [];
    const lineas = [];
    for (let i = 0; i < n; i++) {
      const A = p[i], B = p[(i + 1) % n]; let dx = B[0] - A[0], dy = B[1] - A[1]; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
      const k = typeof d === "number" ? d : d[i];
      // normal hacia dentro (orientación positiva con y hacia abajo en pantalla da igual: usamos la izquierda)
      const nx = -dy, ny = dx;
      lineas.push([A[0] + nx * k, A[1] + ny * k, dx, dy]);
    }
    const out = [];
    for (let i = 0; i < n; i++) {
      const L1 = lineas[(i + n - 1) % n], L2 = lineas[i];
      const den = L1[2] * L2[3] - L1[3] * L2[2];
      if (Math.abs(den) < 1e-9) { out.push([L2[0], L2[1]]); continue; }
      const t = ((L2[0] - L1[0]) * L2[3] - (L2[1] - L1[1]) * L2[2]) / den;
      out.push([L1[0] + L1[2] * t, L1[1] + L1[3] * t]);
    }
    // si se dio la vuelta (encogido de más) o salió deforme, no sirve
    if (area(out) <= 0) return [];
    for (let i = 0; i < n; i++) {
      const A = out[i], B = out[(i + 1) % n], a0 = p[i], b0 = p[(i + 1) % n];
      if ((B[0] - A[0]) * (b0[0] - a0[0]) + (B[1] - A[1]) * (b0[1] - a0[1]) < 0) return encogerSeguro(p, d);
    }
    return out;
  }
  /* Encogido robusto (más lento): recorta el polígono por cada lado desplazado */
  function encogerSeguro(p, d) {
    let out = p; const n = p.length;
    for (let i = 0; i < n && out.length; i++) {
      const A = p[i], B = p[(i + 1) % n]; let dx = B[0] - A[0], dy = B[1] - A[1]; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
      const k = typeof d === "number" ? d : d[i]; const nx = -dy, ny = dx; const ax = A[0] + nx * k, ay = A[1] + ny * k;
      out = semiplano(out, dy, -dx, dy * ax - dx * ay);
    }
    return out.length >= 3 && area(out) > 0 ? out : [];
  }
  /* Parte un convexo por la recta que pasa por o con dirección (dx,dy) */
  function partir(p, o, dx, dy) {
    const nx = -dy, ny = dx, c = nx * o[0] + ny * o[1];
    return [semiplano(p, nx, ny, c), semiplano(p, -nx, -ny, -c)].filter(q => q.length >= 3);
  }
  function chaikin(pts, vueltas, cerrado) {
    let p = pts;
    for (let v = 0; v < vueltas; v++) {
      const q = []; const n = p.length;
      if (!cerrado) q.push(p[0]);
      for (let i = 0; i < (cerrado ? n : n - 1); i++) {
        const a = p[i], b = p[(i + 1) % n];
        q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]);
      }
      if (!cerrado) q.push(p[n - 1]);
      p = q;
    }
    return p;
  }
  /* Recorta un segmento por un convexo (Cyrus-Beck); devuelve el trozo o null */
  function segmentoEn(a, b, conv) {
    let t0 = 0, t1 = 1; const p = orientar(conv), dx = b[0] - a[0], dy = b[1] - a[1];
    for (let i = 0, n = p.length; i < n; i++) {
      const A = p[i], B = p[(i + 1) % n]; const ex = B[0] - A[0], ey = B[1] - A[1];
      const num = ex * (a[1] - A[1]) - ey * (a[0] - A[0]); // >=0 dentro
      const den = -(ex * dy - ey * dx);
      if (Math.abs(den) < 1e-12) { if (num < 0) return null; continue; }
      const t = num / den;
      if (den > 0) { if (t < t1) t1 = t; } else { if (t > t0) t0 = t; }
      if (t0 > t1) return null;
    }
    return [[a[0] + dx * t0, a[1] + dy * t0], [a[0] + dx * t1, a[1] + dy * t1]];
  }

  function cascoConvexo(pts) {
    const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p;
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = []; for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    const up = []; for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    up.pop(); lo.pop(); return lo.concat(up);
  }

  function cruzan(p, q) {
    const seg = (a, b, c, d) => { const o = (p1, p2, p3) => (p2[0] - p1[0]) * (p3[1] - p1[1]) - (p2[1] - p1[1]) * (p3[0] - p1[0]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
    for (let i = 0; i < p.length; i++) for (let j = 0; j < q.length; j++) if (seg(p[i], p[(i + 1) % p.length], q[j], q[(j + 1) % q.length])) return true;
    return false;
  }

  /* ---------- Costa ---------- */
  function construirCosta(plan, rnd) {
    const W = plan.ancho, H = plan.alto, base = plan.costa.puntos;
    // desplazamiento de punto medio para que la orilla no parezca hecha con regla
    let p = base.map(q => q.slice());
    const rug = plan.costa.rugosidad == null ? 9 : plan.costa.rugosidad;
    for (let r = 0, amp = rug; r < 4; r++, amp *= .55) {
      const q = [];
      for (let i = 0; i < p.length - 1; i++) {
        const a = p[i], b = p[i + 1]; q.push(a);
        const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, L = dist(a, b) || 1;
        const nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, k = (rnd() * 2 - 1) * amp;
        q.push([mx + nx * k, my + ny * k]);
      }
      q.push(p[p.length - 1]); p = q;
    }
    const linea = chaikin(p, 2, false);
    // tierra = todo lo que queda al norte de la línea
    const tierra = [[-5, -5], [W + 5, -5]].concat([[W + 5, linea[linea.length - 1][1]]], linea.slice().reverse(), [[-5, linea[0][1]]]);
    return { linea, tierra };
  }
  function costaY(linea, x) {
    for (let i = 0; i < linea.length - 1; i++) {
      const a = linea[i], b = linea[i + 1];
      if ((a[0] <= x && x <= b[0]) || (b[0] <= x && x <= a[0])) { const t = (x - a[0]) / ((b[0] - a[0]) || 1); return a[1] + (b[1] - a[1]) * t; }
    }
    return x < linea[0][0] ? linea[0][1] : linea[linea.length - 1][1];
  }
  function islote(c, r, rnd, n) {
    const p = [];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = r * (0.72 + rnd() * 0.42); p.push([c[0] + Math.cos(a) * k, c[1] + Math.sin(a) * k * 0.82]); }
    return chaikin(p, 2, true);
  }

  /* ---------- Voronoi por recorte de semiplanos, con rejilla para visitar primero a los vecinos cercanos ---------- */
  function voronoi(sitios, W, H) {
    const caja = [[-60, -60], [W + 60, -60], [W + 60, H + 60], [-60, H + 60]];
    const tam = 48, cubos = new Map(), k = (x, y) => x + "," + y;
    sitios.forEach((s, i) => { const kk = k(Math.floor(s[0] / tam), Math.floor(s[1] / tam)); (cubos.get(kk) || cubos.set(kk, []).get(kk)).push(i); });
    return sitios.map((s, i) => {
      let celda = caja.map(q => q.slice()), radio = Infinity;
      const cx = Math.floor(s[0] / tam), cy = Math.floor(s[1] / tam);
      for (let anillo = 0; anillo < 400; anillo++) {
        if ((anillo - 1) * tam > 2 * radio) break;
        for (let y = cy - anillo; y <= cy + anillo; y++) for (let x = cx - anillo; x <= cx + anillo; x++) {
          if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) !== anillo) continue;
          const l = cubos.get(k(x, y)); if (!l) continue;
          for (const j of l) {
            if (j === i) continue;
            const o = sitios[j]; if (dist(o, s) > 2 * radio) continue;
            celda = semiplano(celda, o[0] - s[0], o[1] - s[1], (o[0] * o[0] + o[1] * o[1] - s[0] * s[0] - s[1] * s[1]) / 2);
            radio = 0; for (const q of celda) radio = Math.max(radio, dist(q, s));
          }
        }
        if (anillo > 0 && radio === Infinity) continue;
      }
      return celda;
    });
  }

  /* ---------- Grafo de vértices y aristas compartidas ---------- */
  function grafo(celdas) {
    const vert = [], indice = new Map(), aristas = new Map();
    const clave = q => Math.round(q[0] * 4) + "," + Math.round(q[1] * 4);
    const idv = q => { const k = clave(q); let v = indice.get(k); if (v === undefined) { v = vert.length; vert.push(q.slice()); indice.set(k, v); } return v; };
    celdas.forEach((c, ci) => {
      c.v = c.poly.map(idv);
      for (let i = 0, n = c.v.length; i < n; i++) {
        const a = c.v[i], b = c.v[(i + 1) % n]; if (a === b) continue;
        const k = a < b ? a + "|" + b : b + "|" + a;
        let e = aristas.get(k); if (!e) { e = { a: Math.min(a, b), b: Math.max(a, b), celdas: [] }; aristas.set(k, e); }
        e.celdas.push(ci);
      }
    });
    const vecinos = vert.map(() => []);
    for (const e of aristas.values()) { vecinos[e.a].push(e); vecinos[e.b].push(e); }
    return { vert, aristas: [...aristas.values()], vecinos, clave: (a, b) => (a < b ? a + "|" + b : b + "|" + a), mapa: aristas };
  }
  function dijkstra(G, origen, destino, coste) {
    const n = G.vert.length, d = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), hecho = new Uint8Array(n);
    d[origen] = 0;
    // montículo simple
    const heap = [[0, origen]];
    const push = x => { heap.push(x); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    while (heap.length) {
      const [du, u] = pop(); if (hecho[u]) continue; hecho[u] = 1; if (u === destino) break;
      for (const e of G.vecinos[u]) {
        const v = e.a === u ? e.b : e.a; const w = coste(e, u, v); if (!isFinite(w)) continue;
        if (du + w < d[v]) { d[v] = du + w; prev[v] = u; push([d[v], v]); }
      }
    }
    if (!isFinite(d[destino])) return null;
    const camino = []; for (let v = destino; v !== -1; v = prev[v]) camino.push(v);
    return camino.reverse();
  }

  /* ---------- Recinto real: risco, meseta, ladera de separación, palacio, jardines y muralla ----------
     Es una zona especial: el generador no construye viviendas ni en la meseta ni en la ladera,
     y los caminos la rodean salvo la Vía Real, que sube por la rampa hasta la puerta principal. */
  function distBorde(pt, poly) {
    let m = Infinity;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dy) / L2));
      m = Math.min(m, Math.hypot(pt[0] - a[0] - dx * t, pt[1] - a[1] - dy * t));
    }
    return m;
  }
  const suaveEscalon = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  /* Altura del terreno en un punto (0 fuera del risco). La ladera es suave abajo y cae en roca arriba. */
  function alturaRecinto(real, pt) {
    if (!real) return 0;
    const ondula = Math.sin(pt[0] * 0.043) * Math.cos(pt[1] * 0.037);
    if (dentro(pt, real.poligono)) return real.altura;
    const d1 = distBorde(pt, real.poligono);
    if (d1 < 1.5) return real.altura;          // en el borde de la meseta (también donde toca la costa, donde ladera y meseta coinciden)
    if (!dentro(pt, real.ladera)) return 0;
    const d2 = distBorde(pt, real.ladera), t = d2 / (d1 + d2 || 1);
    return real.altura * (0.22 * t + 0.78 * suaveEscalon(0.5, 0.93, t + ondula * 0.04));
  }
  function construirRecinto(R, costa, C, semilla) {
    const rnd = azar(semilla + 4321);
    const c0 = R.centro, ancho = R.ancho || 380, fondo = R.fondo || 280, sep = R.separacion || 80, H = R.altura || 42;
    let ux = C[0] - c0[0], uy = C[1] - c0[1];
    if (R.giro != null) { ux = Math.cos(R.giro * Math.PI / 180); uy = Math.sin(R.giro * Math.PI / 180); }
    const L = Math.hypot(ux, uy) || 1; ux /= L; uy /= L;
    const vx = -uy, vy = ux;
    const W2 = (a, b) => [c0[0] + vx * a + ux * b, c0[1] + vy * a + uy * b];     // a: a lo ancho, b: hacia la ciudad
    const forma = (sa, sb, n) => { const p = []; for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, ct = Math.cos(t), st = Math.sin(t); p.push(W2(Math.sign(ct) * Math.pow(Math.abs(ct), 0.55) * sa * (1 + (rnd() - .5) * 0.05), Math.sign(st) * Math.pow(Math.abs(st), 0.55) * sb * (1 + (rnd() - .5) * 0.05))); } return p; };
    const poligono = orientar(recortar(costa.tierra, orientar(cascoConvexo(forma(ancho / 2, fondo / 2, 44)))));
    const ladera = orientar(recortar(costa.tierra, orientar(cascoConvexo(forma(ancho / 2 + sep, fondo / 2 + sep, 44)))));
    const margen = 9, cabe = q => dentro(q, poligono) && distBorde(q, poligono) >= margen;
    const rectL = (a, b, w, d) => [W2(a - w / 2, b - d / 2), W2(a + w / 2, b - d / 2), W2(a + w / 2, b + d / 2), W2(a - w / 2, b + d / 2)];
    const ok = p => p.every(cabe);
    const lado = R.capilla || -1;

    // --- Palacio, al fondo del recinto (del lado del mar), mirando a la ciudad ---
    const S = R.escalaPalacio || 1.4, b0 = -fondo * (R.fondoPalacio || 0.18);
    const formas = [], torres = [], patios = [];
    const F = (a, db, w, d, clase, pisos, techo) => { const p = rectL(a * S, b0 + db * S, w * S, d * S); if (ok(p)) formas.push({ poly: p, clase, pisos, techo }); };
    const T = (a, db, r, pisos, aguja) => { const q = W2(a * S, b0 + db * S); if (cabe(q)) torres.push([q[0], q[1], r * Math.sqrt(S), pisos, aguja]); };
    F(0, 0, 140, 44, "palacio", 4, "cuatro-aguas");
    F(0, -38, 92, 30, "palacio", 5, "cuatro-aguas");                // sala del trono
    F(-62, 52, 24, 72, "palacio", 3, "dos-aguas"); F(62, 52, 24, 72, "palacio", 3, "dos-aguas");
    F(0, 91, 76, 9, "galeria", 2, "dos-aguas");
    F(lado * 100, 6, 26, 16, "capilla", 3, "dos-aguas");
    F(lado * -100, 10, 30, 22, "palacio", 2, "cuatro-aguas");       // cocinas y servicio
    { const p = rectL(0, b0 - 28 * S, 26 * S, 26 * S); if (ok(p)) formas.push({ poly: p, clase: "torreon", pisos: 14, techo: "aguja" }); }
    T(-70, -22, 11, 9, true); T(70, -22, 11, 9, true); T(-70, 22, 10, 7, true); T(70, 22, 10, 7, true);
    T(-62, 90, 8, 6, true); T(62, 90, 8, 6, true); T(-38, -50, 5.5, 11, true); T(38, -50, 5.5, 11, true);
    T(lado * 100, -6, 6, 7, true); T(lado * 100, 18, 4.5, 5, true);
    let atalaya = null;
    { let mejor = null; for (let a = -ancho * 0.4; a <= ancho * 0.4; a += 10) for (const db of [-70, -60, -50]) { const q = W2(a, b0 + db * S); if (cabe(q) && (!mejor || Math.abs(a + lado * 60 * S) < Math.abs(mejor[2] + lado * 60 * S))) mejor = [q[0], q[1], a]; } if (mejor) { atalaya = [mejor[0], mejor[1]]; torres.push([mejor[0], mejor[1], 10, 18, true]); } }
    { const p = rectL(0, b0 + 52 * S, 100 * S, 74 * S); if (ok(p)) patios.push(p); const q = rectL(0, b0, 60 * S, 16 * S); if (ok(q)) patios.push(q); }

    // --- Jardines entre el palacio y la puerta principal ---
    const jb0 = b0 + 102 * S, jb1 = fondo / 2 - 34, mitad = (jb0 + jb1) / 2;
    const parterres = [], caminos = [], estanques = [], fuentes = [], arboles = [];
    caminos.push(rectL(0, mitad, 14, jb1 - jb0 + 20));
    { const p = rectL(0, mitad + 6, 8, (jb1 - jb0) * 0.5); if (ok(p)) estanques.push(p); }
    { const q = W2(0, jb0 + 15); if (cabe(q)) fuentes.push([q[0], q[1], 11]); /* dentro del jardín, sin pisar la galería */ const q2 = W2(0, jb1 - 10); if (cabe(q2)) fuentes.push([q2[0], q2[1], 8]); }
    // simétricos respecto al eje: un parterre solo entra si también cabe su pareja del otro lado
    for (const a0 of [36, 86, 136]) for (let b = jb0 + 26; b <= jb1 - 18; b += 46) {
      if (!ok(rectL(a0, b, 40, 36)) || !ok(rectL(-a0, b, 40, 36))) continue;
      const tipo = Math.floor(rnd() * 3);
      for (const a of [-a0, a0]) parterres.push({ poly: rectL(a, b, 40, 36), borde: rectL(a, b, 30, 26), cruz: [[W2(a - 15, b), W2(a + 15, b)], [W2(a, b - 13), W2(a, b + 13)]], centro: W2(a, b), tipo });
    }
    for (const a of [-ancho / 2 + 44, ancho / 2 - 44]) for (let b = b0 + 60 * S; b <= jb1; b += 10) { const q = W2(a, b); if (cabe(q)) arboles.push([q[0], q[1], 3.2, 3]); }
    for (let k = 0; k < 220; k++) { const a = (rnd() - .5) * ancho, b = (rnd() - .5) * fondo; if (Math.abs(a) < 168 && b > b0 - 60 * S) continue; const q = W2(a, b); if (cabe(q) && !formas.some(f => dentro(q, f.poly))) arboles.push([q[0], q[1], 4 + rnd() * 3, rnd() < .5 ? 0 : 1]); }

    // --- Muralla: todo el recinto, con torres repartidas y dos accesos ---
    const puertas = [];
    const puertaEn = (dirA, dirB, principal) => {
      const d = [vx * dirA + ux * dirB, vy * dirA + uy * dirB], n = Math.hypot(d[0], d[1]) || 1; d[0] /= n; d[1] /= n;
      let mejor = null, md = Infinity;
      for (let i = 0; i < poligono.length; i++) { const p = poligono[i], q = poligono[(i + 1) % poligono.length]; for (let t = 0; t <= 1; t += 0.05) { const x = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; const w = [x[0] - c0[0], x[1] - c0[1]], ln = Math.hypot(w[0], w[1]) || 1; const err = 1 - (w[0] * d[0] + w[1] * d[1]) / ln; if (err < md) { md = err; mejor = { p: x, ang: Math.atan2(q[1] - p[1], q[0] - p[0]) }; } } }
      if (mejor) puertas.push({ ...mejor, principal });
      return mejor;
    };
    const principal = puertaEn(0, 1, true);
    if (R.secundaria) { const s = [R.secundaria[0] - c0[0], R.secundaria[1] - c0[1]]; puertaEn(s[0] * vx + s[1] * vy, s[0] * ux + s[1] * uy, false); }
    const torresMuro = [];
    { let acum = 0; for (let i = 0; i < poligono.length; i++) { const p = poligono[i], q = poligono[(i + 1) % poligono.length], Lp = dist(p, q); for (let t = 0; t < Lp; t += 4) { acum += 4; if (acum >= 46) { acum = 0; const x = [p[0] + (q[0] - p[0]) * t / Lp, p[1] + (q[1] - p[1]) * t / Lp]; if (!puertas.some(g => dist(g.p, x) < 26)) torresMuro.push(x); } } } }

    // --- Rampa: sube en zigzag por la ladera desde el pie del risco hasta la puerta principal ---
    let rampa = [], pieRampa = null;
    if (principal) {
      const g = principal.p, out = [g[0] - c0[0], g[1] - c0[1]], no = Math.hypot(out[0], out[1]) || 1, ox = out[0] / no, oy = out[1] / no, px = -oy, py = ox;
      const P2 = (k, s) => [g[0] + ox * k + px * s, g[1] + oy * k + py * s];
      rampa = [g, P2(10, 0), P2(sep * 0.3, 34), P2(sep * 0.55, -34), P2(sep * 0.8, 28), P2(sep + 16, 0)];
      pieRampa = rampa[rampa.length - 1];
    }

    return {
      poligono, ladera, altura: H, separacion: sep, centro: c0, eje: [ux, uy],
      palacio: { formas, torres, patios, atalaya }, jardines: { parterres, caminos, estanques, fuentes, arboles },
      puertas, torresMuro, rampa, pieRampa,
      palacioCentro: W2(0, b0), jardinCentro: W2(0, mitad), salaTrono: W2(0, b0 - 38 * S)
    };
  }

  /* ---------- Generación ---------- */
  // los bosques tienen su propio generador (js/plano-bosque.js)
  const bosque = () => (typeof module === "object" && module.exports ? require("./plano-bosque.js") : raiz.PlanoBosque);
  // ciudades ocupadas: río, daños y decoración (js/plano-ocupacion.js)
  const ocupacion = () => (typeof module === "object" && module.exports ? require("./plano-ocupacion.js") : raiz.PlanoOcupacion);
  // las ciudades de fosa (Sepulkrad) también tienen el suyo (js/plano-fosa.js)
  const fosa = () => (typeof module === "object" && module.exports ? require("./plano-fosa.js") : raiz.PlanoFosa);
  // y las de anillos de murallas (Nigrastel), js/plano-anillos.js
  const anillos = () => (typeof module === "object" && module.exports ? require("./plano-anillos.js") : raiz.PlanoAnillos);
  function generar(plan) {
    if (plan.tipo === "bosque") return bosque().generar(plan);
    if (plan.tipo === "fosa") return fosa().generar(plan);
    if (plan.tipo === "anillos") return anillos().generar(plan);
    const rnd = azar(plan.semilla), W = plan.ancho, H = plan.alto, C = plan.centro;
    const costa = construirCosta(plan, rnd);
    const enMar = q => q[1] > costaY(costa.linea, q[0]);
    const islas = (plan.islas || []).map(i => ({ ...i, poly: islote(i.centro, i.radio, azar(plan.semilla + 77), 14) }));

    // Sitios: muestreo de Poisson con separación variable (manzanas pequeñas en la ciudad, parcelas grandes en el campo)
    const sitios = [], ex = plan.elipse || [1.15, 0.9];
    const sep1 = plan.separacionCiudad || 34, sep2 = plan.separacionCampo || 60, R1 = plan.radioCiudad || 250, R2 = R1 + (plan.transicion || 170);
    const elip = q => Math.hypot((q[0] - C[0]) / ex[0], (q[1] - C[1]) / ex[1]);
    const sep = q => { const e = elip(q); return e <= R1 ? sep1 : e >= R2 ? sep2 : sep1 + (sep2 - sep1) * ((e - R1) / (R2 - R1)); };
    const celdaR = 12, cols = Math.ceil((W + 120) / celdaR), rejilla = new Map();
    const llave = q => Math.floor((q[0] + 60) / celdaR) + Math.floor((q[1] + 60) / celdaR) * cols;
    const libre = q => {
      const r = sep(q), n = Math.ceil(r / celdaR), cx = Math.floor((q[0] + 60) / celdaR), cy = Math.floor((q[1] + 60) / celdaR);
      for (let y = cy - n; y <= cy + n; y++) for (let x = cx - n; x <= cx + n; x++) {
        const l = rejilla.get(x + y * cols); if (!l) continue;
        for (const p of l) if (dist(p, q) < Math.min(r, sep(p))) return false;
      }
      return true;
    };
    const poner = q => { sitios.push(q); const k = llave(q); (rejilla.get(k) || rejilla.set(k, []).get(k)).push(q); };
    poner([C[0], C[1]]);
    const activos = [0];
    while (activos.length) {
      const ai = Math.floor(rnd() * activos.length), p = sitios[activos[ai]]; let puesto = false;
      for (let t = 0; t < 24; t++) {
        const r = sep(p) * (1 + rnd()), ang = rnd() * Math.PI * 2, q = [p[0] + Math.cos(ang) * r, p[1] + Math.sin(ang) * r];
        if (q[0] < -50 || q[0] > W + 50 || q[1] < -50 || q[1] > H + 50) continue;
        if (libre(q)) { poner(q); activos.push(sitios.length - 1); puesto = true; break; }
      }
      if (!puesto) activos.splice(ai, 1);
    }
    const nInterior = sitios.length;
    // Lloyd en la parte de la ciudad para que las manzanas sean más regulares
    let polys = voronoi(sitios, W, H);
    for (let it = 0; it < (plan.relajar == null ? 2 : plan.relajar); it++) {
      for (let i = 0; i < nInterior; i++) { if (elip(sitios[i]) > R2) continue; const c = centroide(polys[i]); sitios[i] = [sitios[i][0] * .5 + c[0] * .5, sitios[i][1] * .5 + c[1] * .5]; }
      polys = voronoi(sitios, W, H);
    }
    const celdas = polys.map((poly, i) => {
      const c = centroide(poly); const tierra = recortar(costa.tierra, poly);
      const at = tierra.length >= 3 ? Math.abs(area(tierra)) : 0, a = Math.abs(area(poly));
      return { i, sitio: sitios[i], poly, centro: c, area: a, tierra, fraccionTierra: a ? at / a : 0, tipo: null, barrio: null };
    });
    const G = grafo(celdas);
    const vertMar = G.vert.map(q => enMar(q));

    // ---- Ciudad intramuros ----
    const esTierra = c => c.fraccionTierra > 0.55;
    const tierraOrden = celdas.filter(c => esTierra(c) && c.centro[0] > 0 && c.centro[0] < W && c.centro[1] > 0 && c.centro[1] < H)
      .map(c => ({ c, d: elip(c.centro) * (0.92 + rnd() * 0.16) })).sort((a, b) => a.d - b.d);
    const ciudad = new Set();
    for (const { c } of tierraOrden.slice(0, plan.intramuros || 100)) ciudad.add(c.i);
    const masCercana = (pt, filtro) => { let m = null, md = Infinity; for (const c of celdas) { if (filtro && !filtro(c)) continue; const d = dist(c.centro, pt); if (d < md) { md = d; m = c; } } return m; };
    // el castillo siempre dentro
    const castillo = plan.castillo && !plan.recintoReal ? masCercana(plan.castillo.ancla, esTierra) : null;
    if (castillo) ciudad.add(castillo.i);
    // conectar y rellenar huecos
    const vecinosCelda = celdas.map(() => new Set());
    for (const e of G.aristas) if (e.celdas.length === 2) { vecinosCelda[e.celdas[0]].add(e.celdas[1]); vecinosCelda[e.celdas[1]].add(e.celdas[0]); }
    for (let r = 0; r < 3; r++) for (const c of celdas) {
      if (ciudad.has(c.i) || !esTierra(c)) continue;
      const v = [...vecinosCelda[c.i]], n = v.filter(j => ciudad.has(j)).length;
      if (n >= Math.max(3, v.length - 1)) ciudad.add(c.i);
    }
    const plaza = masCercana(plan.plaza || C, c => ciudad.has(c.i));
    { const vis = new Set([plaza.i]), cola = [plaza.i]; while (cola.length) { const u = cola.pop(); for (const v of vecinosCelda[u]) if (ciudad.has(v) && !vis.has(v)) { vis.add(v); cola.push(v); } } for (const i of [...ciudad]) if (!vis.has(i)) ciudad.delete(i); }
    celdas.forEach(c => { if (ciudad.has(c.i)) c.zona = "ciudad"; else if (esTierra(c)) c.zona = "campo"; else c.zona = "mar"; });
    // Recinto real: zona especial con su propia huella (meseta y ladera); nada de viviendas dentro
    const real = plan.recintoReal ? construirRecinto(plan.recintoReal, costa, C, plan.semilla) : null;
    if (real) for (const c of celdas) { if (c.zona === "mar") continue; if (dentro(c.centro, real.poligono)) c.recinto = "real"; else if (dentro(c.centro, real.ladera) || c.poly.some(q => dentro(q, real.poligono))) c.recinto = "ladera"; }

    // ---- Muralla: aristas entre ciudad y tierra de fuera ----
    const aristaMuralla = new Set();
    for (const e of G.aristas) {
      if (e.celdas.length !== 2) continue;
      const [x, y] = e.celdas, dx = ciudad.has(x) || !!celdas[x].recinto, dy = ciudad.has(y) || !!celdas[y].recinto;
      if (dx === dy) continue;
      const fuera = celdas[dx ? y : x];
      if (fuera.zona === "mar") continue;
      if (vertMar[e.a] && vertMar[e.b]) continue;
      aristaMuralla.add(G.clave(e.a, e.b));
    }
    const enMuralla = new Set(); for (const k of aristaMuralla) { const [a, b] = k.split("|").map(Number); enMuralla.add(a); enMuralla.add(b); }

    // ---- Caminos ----
    const vertPlaza = plaza.v.reduce((m, v) => (dist(G.vert[v], plaza.centro) < dist(G.vert[m], plaza.centro) ? v : m), plaza.v[0]);
    const vertMasCercano = (pt, ok) => { let m = -1, md = Infinity; G.vert.forEach((q, i) => { if (ok && !ok(i)) return; const d = dist(q, pt); if (d < md) { md = d; m = i; } }); return m; };
    const aristaCamino = new Map(); // clave -> anchura
    const puertas = new Set();
    const caminos = [];
    const costeBase = (e, u, v) => {
      if (vertMar[u] || vertMar[v]) return Infinity;
      const pu = G.vert[u], pv = G.vert[v], L = dist(pu, pv);
      for (const t of [0.25, 0.5, 0.75]) if (enMar([pu[0] + (pv[0] - pu[0]) * t, pu[1] + (pv[1] - pu[1]) * t])) return Infinity;
      const k = G.clave(e.a, e.b);
      let f = 1;
      if (real) { const mm = [(pu[0] + pv[0]) / 2, (pu[1] + pv[1]) / 2]; if (dentro(mm, real.poligono)) return Infinity; if (dentro(mm, real.ladera)) f *= 8; }
      if (aristaMuralla.has(k)) f = 60;
      if (aristaCamino.has(k)) f *= 0.55;           // reaprovecha calles ya trazadas
      return L * f;
    };
    for (const cam of plan.caminos || []) {
      const etapas = [cam.desde || null].concat(cam.por || [], [cam.hacia === "recinto" ? ((real && real.pieRampa) || C) : cam.hacia]);
      let actual = cam.desde ? vertMasCercano(cam.desde, i => !vertMar[i]) : vertPlaza;
      const total = [];
      for (const objetivo of etapas.slice(1)) {
        const destino = vertMasCercano(objetivo, i => !vertMar[i]);
        const tramo = dijkstra(G, actual, destino, costeBase);
        if (!tramo) continue;
        if (total.length) tramo.shift();
        total.push(...tramo); actual = destino;
      }
      for (let i = 0; i < total.length - 1; i++) aristaCamino.set(G.clave(total[i], total[i + 1]), cam.ancho || 5);
      total.forEach(v => { if (enMuralla.has(v)) puertas.add(v); });
      caminos.push({ ...cam, vertices: total, puntos: total.map(v => G.vert[v]) });
    }
    // las puertas solo cuentan donde el camino cruza (vértice con camino dentro y fuera)
    // ---- Arrabales: tierra pegada a la ciudad y a un camino ----
    const tocaCamino = c => c.v.some((v, i) => aristaCamino.has(G.clave(v, c.v[(i + 1) % c.v.length])));
    for (const c of celdas) {
      if (c.zona !== "campo") continue;
      const junto = [...vecinosCelda[c.i]].some(j => ciudad.has(j));
      const d = dist(c.centro, C);
      if (junto && (tocaCamino(c) || rnd() < (plan.arrabalAzar || 0.25)) && d < (plan.radioArrabal || 420)) c.zona = "arrabal";
    }


    // ---- Barrios por anclas ----
    const barrios = plan.barrios || [];
    const anclasDe = zona => barrios.filter(b => !b.unica && ((b.zona || "ciudad") === zona || (zona === "arrabal" && b.zona === "fuera")));
    for (const c of celdas) {
      if (c.zona === "mar") continue;
      const cand = c.zona === "ciudad" ? anclasDe("ciudad") : anclasDe("arrabal");
      let m = null, md = Infinity;
      for (const b of cand) { const d = dist(c.centro, b.ancla) / (b.peso || 1); if (d < md) { md = d; m = b; } }
      if (m && (c.zona !== "campo" || md < (m.radio || 0))) { c.barrio = m.id; c.tipo = m.tipo; if (c.zona === "campo") c.zona = "fuera"; }
    }
    if (plaza) { plaza.tipo = "plaza"; plaza.barrio = plaza.barrio || null; }
    if (castillo) { castillo.tipo = "castillo"; }
    for (const c of celdas) if (c.recinto) { c.tipo = c.recinto; c.barrio = "recinto-real"; }
    for (const b of barrios) if (b.unica) { const c = masCercana(b.ancla, x => x.zona !== "mar" && x !== plaza && x !== castillo); if (c) { c.tipo = b.tipo; c.barrio = b.id; if (c.zona === "campo") c.zona = "fuera"; } }
    for (const c of celdas) {
      if (c.zona !== "campo") continue;
      const bos = plan.bosque && c.centro[1] < plan.bosque.hastaY + (rnd() - .5) * 60;
      c.tipo = bos ? "bosque" : (rnd() < (plan.prados || 0.22) ? "prado" : "cultivo");
    }

    // ---- Perfiles de barrio: deciden cómo se construye cada uno ----
    const PERFILES = {
      residencial: { azoteas: 0.3, toldos: 0.06, lote: 150, hueco: 0.9, vacio: 0.06, alturas: [2, 3], techos: ["#cdb995", "#c4ac86", "#d6c3a0"], tiendas: 0.07 },
      vieja: { azoteas: 0.35, toldos: 0.08, lote: 105, hueco: 0.65, vacio: 0.03, irregular: true, alturas: [2, 4], techos: ["#c7a982", "#bc9c75", "#cfb48d", "#b99673"], tiendas: 0.1 },
      nobles: { azoteas: 0.08, toldos: 0.04, lote: 560, hueco: 2.8, vacio: 0.16, patio: 0.75, jardines: true, alturas: [2, 3], techos: ["#dccaa6", "#e2d2b2", "#d0bd97"], techo: "cuatro", tiendas: 0.02 },
      institucional: { lote: 460, hueco: 2.2, vacio: 0.1, patio: 0.55, alturas: [3, 4], techos: ["#d3cbbb", "#c9c0ad", "#ddd6c6"], techo: "cuatro", piedra: true, tiendas: 0.03 },
      artesanos: { lote: 250, hueco: 1.1, vacio: 0.05, chimenea: 0.45, alturas: [1, 2], techos: ["#a99b88", "#9e8f7b", "#b4a692"], tiendas: 0.14 },
      puerto: { azoteas: 0.15, lote: 380, hueco: 1.4, vacio: 0.08, alturas: [2, 3], techos: ["#b9a17e", "#c3ab87", "#ac9471"], largos: true, tiendas: 0.08 },
      militar: { lote: 520, hueco: 2.2, vacio: 0.12, alturas: [2, 3], techos: ["#bdb3a0", "#b3a995", "#c6bcaa"], piedra: true, tiendas: 0.02 },
      mercado: { azoteas: 0.3, lote: 115, hueco: 0.8, vacio: 0.1, alturas: [1, 2], techos: ["#d3a27a", "#c8956b", "#dcb08a"], toldos: 0.35, tiendas: 0.3 },
      tradicional: { azoteas: 0.25, toldos: 0.05, lote: 185, hueco: 1.1, vacio: 0.07, alturas: [1, 2], techos: ["#aea580", "#b5ab87", "#a29a76"], musgo: true, tiendas: 0.06 },
      rojo: { azoteas: 0.2, toldos: 0.1, lote: 130, hueco: 0.8, vacio: 0.05, alturas: [2, 3], techos: ["#d8a99a", "#cf9c8c", "#e0b2a4"], farolillos: true, tiendas: 0.25 },
      arrabal: { azoteas: 0.25, lote: 130, hueco: 1.6, vacio: 0.38, densidad: 0.62, irregular: true, alturas: [1, 1], techos: ["#c9b897", "#bfae8c", "#d1c09e"], tiendas: 0.03 },
      abandonado: { lote: 120, hueco: 1.7, vacio: 0.45, densidad: 0.7, irregular: true, ruinas: 0.35, alturas: [1, 1], techos: ["#b9a98a", "#ae9e80"], tiendas: 0.01 },
      pescadores: { azoteas: 0.2, lote: 105, hueco: 1.5, vacio: 0.28, densidad: 0.8, irregular: true, alturas: [1, 1], techos: ["#c3b08e", "#b8a582", "#cbb995"], redes: true, tiendas: 0.04 }
    };
    const perfilDe = tipo => PERFILES[tipo] ? Object.assign({}, PERFILES[tipo], (plan.perfiles || {})[tipo] || {}) : null;

    // ---- Monumentos: celdas reservadas para que el generador no construya encima ----
    const reservadas = new Map(), monumentos = [];
    for (const mo of plan.monumentos || []) {
      if (mo.tipo === "faro" || mo.tipo === "puerta-tapiada") { monumentos.push({ ...mo, celdas: [] }); continue; }
      const ok = c => c.zona !== "mar" && c !== plaza && c.tipo !== "castillo" && !c.recinto && !reservadas.has(c.i) && c.fraccionTierra > 0.6;
      const primera = masCercana(mo.ancla, ok); if (!primera) continue;
      const cel = [primera];
      while (cel.length < (mo.celdas || 1)) {
        const cand = [...new Set(cel.flatMap(c => [...vecinosCelda[c.i]]))].map(j => celdas[j]).filter(c => ok(c) && !cel.includes(c)).sort((a, b) => dist(a.centro, mo.ancla) - dist(b.centro, mo.ancla));
        if (!cand.length) break; cel.push(cand[0]);
      }
      cel.forEach(c => { reservadas.set(c.i, mo.id); if (c.zona === "campo") { c.zona = "fuera"; c.tipo = c.tipo || "arrabal"; } });
      monumentos.push({ ...mo, celdas: cel.map(c => c.i) });
    }

    // ---- Plazuelas: algunos cruces de calles se abren en una plaza pequeña ----
    for (const c of celdas) {
      if (c.zona !== "ciudad" || c === plaza || reservadas.has(c.i) || c.tipo === "castillo" || c.recinto) continue;
      const p = perfilDe(c.tipo); if (!p) continue;
      const nCam = c.v.filter((v, i) => aristaCamino.has(G.clave(v, c.v[(i + 1) % c.v.length]))).length;
      const r = azar(plan.semilla * 17 + c.i * 31)();
      if ((nCam >= 3 && r < 0.55) || r < (p.plazuelas || 0.025)) c.plazuela = true;
    }

    // ---- Edificios ----
    const edificios = [];
    const anchoCalle = plan.anchoCalle || 2.6;
    const anchoDe = (c, i) => { const a = c.v[i], b = c.v[(i + 1) % c.v.length], k = G.clave(a, b); const w = aristaCamino.get(k); if (w) return w / 2 + 1; if (aristaMuralla.has(k)) return 4.5; return anchoCalle; };
    function lotes(poly, perfil, r, prof) {
      const a = area(poly);
      if (a < perfil.lote * (0.7 + r() * 0.9) || prof > 10) return [poly];
      let li = 0, lm = 0; for (let i = 0; i < poly.length; i++) { const L = dist(poly[i], poly[(i + 1) % poly.length]); if (L > lm) { lm = L; li = i; } }
      const A = poly[li], B = poly[(li + 1) % poly.length], t = 0.38 + r() * 0.24;
      const o = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
      let dx = B[0] - A[0], dy = B[1] - A[1]; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
      const giro = (perfil.irregular ? 0.38 : 0.08) * (r() - .5);
      // en los muelles los almacenes son alargados: cortes paralelos al lado largo de vez en cuando
      const par = perfil.largos && r() < 0.35;
      const ux = par ? dx : -dy, uy = par ? dy : dx;
      const cx = ux * Math.cos(giro) - uy * Math.sin(giro), cy = ux * Math.sin(giro) + uy * Math.cos(giro);
      const partes = partir(poly, par ? centroide(poly) : o, cx, cy);
      if (partes.length < 2) return [poly];
      return partes.flatMap(q => lotes(q, perfil, r, prof + 1));
    }
    const arboles = [], chimeneas = [], toldos = [], redes = [];
    let nEd = 0;
    for (const c of celdas) {
      if (c.zona === "mar" || !c.tipo || reservadas.has(c.i) || c.tipo === "castillo" || c.recinto || c === plaza) continue;
      const perfil = perfilDe(c.tipo); if (!perfil) continue;
      const r = azar(plan.semilla * 31 + c.i * 7919);
      const manzana = encoger(c.poly, c.v.map((_, i) => anchoDe(c, i)));
      if (manzana.length < 3) continue;
      if (recortar(costa.tierra, manzana).length < 3) continue;
      c.manzana = manzana;
      // plazuela: queda un hueco empedrado en medio de la manzana
      let hueco = null;
      if (c.plazuela) { hueco = encogerSeguro(orientar(manzana), Math.sqrt(Math.abs(area(manzana))) * 0.3); c.hueco = hueco.length >= 3 ? hueco : null; }
      for (let lote of lotes(manzana, perfil, r, 0)) {
        let cl = centroide(lote);
        if (c.hueco) {
          if (dentro(cl, c.hueco)) continue;
          // si el lote pisa la plazuela, se recorta por el lado del hueco que mira hacia él (con un pasillo de 2 m)
          if (lote.some(q => dentro(q, c.hueco)) || c.hueco.some(q => dentro(q, lote))) {
            const H0 = orientar(c.hueco); let mejor = -1, md = -Infinity;
            for (let i = 0; i < H0.length; i++) { const A = H0[i], B = H0[(i + 1) % H0.length], L = dist(A, B) || 1, nx = (B[1] - A[1]) / L, ny = -(B[0] - A[0]) / L, d = (cl[0] - A[0]) * nx + (cl[1] - A[1]) * ny; if (d > md) { md = d; mejor = i; } }
            const A = H0[mejor], B = H0[(mejor + 1) % H0.length], L = dist(A, B) || 1, nx = (B[1] - A[1]) / L, ny = -(B[0] - A[0]) / L;
            // queda la parte con (p - A)·n >= 2  →  -n·p <= -(n·A + 2)
            lote = semiplano(lote, -nx, -ny, -(nx * A[0] + ny * A[1] + 2));
            if (lote.length < 3 || Math.abs(area(lote)) < 20) continue;
            cl = centroide(lote);
          }
        }
        if (r() < perfil.vacio) { if (perfil.jardines && r() < .85) arboles.push([cl[0], cl[1], 3 + r() * 3.5]); else if (r() < .3) arboles.push([cl[0], cl[1], 2.5 + r() * 2]); continue; }
        if (perfil.densidad < 1 && dist(cl, centroide(manzana)) > Math.sqrt(area(manzana)) * 0.5 * perfil.densidad + 8 && r() < 0.6) continue;
        let ed = encoger(lote, perfil.hueco * (0.6 + r() * 0.8));
        if (ed.length < 3 || area(ed) < 14) continue;
        if (ed.some(q => enMar(q))) { ed = recortar(costa.tierra, ed); if (ed.length < 3 || area(orientar(ed)) < 14) continue; }
        const ruina = perfil.ruinas && r() < perfil.ruinas;
        const [h0, h1] = perfil.alturas || [1, 2];
        const e = {
          id: "e" + (nEd++), poly: ed, celda: c.i, barrio: c.barrio, tipo: c.tipo,
          clase: ruina ? "ruina" : "edificio",
          color: perfil.techos[Math.floor(r() * perfil.techos.length)],
          altura: ruina ? 0 : h0 + Math.floor(r() * (h1 - h0 + 1)),
          techo: ruina ? "ruina" : (perfil.azoteas && r() < perfil.azoteas ? "azotea" : perfil.techo === "cuatro" ? "cuatro-aguas" : (r() < 0.12 && perfil.chimenea ? "plano" : "dos-aguas")),
          piedra: !!perfil.piedra, musgo: perfil.musgo && r() < 0.5, farolillo: perfil.farolillos && r() < 0.35
        };
        const A = Math.abs(area(ed));
        if (perfil.patio && A > 650 && r() < perfil.patio) { const pt = encogerSeguro(orientar(ed), Math.sqrt(A) * 0.27); if (pt.length >= 3) { e.patio = pt; if (r() < .6) { const cp = centroide(pt); arboles.push([cp[0], cp[1], 2.6 + r() * 2]); } } }
        if (perfil.chimenea && r() < perfil.chimenea && A > 60) { const cc = centroide(ed); const q = ed[Math.floor(r() * ed.length)]; chimeneas.push([cc[0] * .6 + q[0] * .4, cc[1] * .6 + q[1] * .4]); }
        if (perfil.toldos && r() < perfil.toldos) { let li = 0, lm = 0; for (let i = 0; i < ed.length; i++) { const L = dist(ed[i], ed[(i + 1) % ed.length]); if (L > lm) { lm = L; li = i; } } toldos.push([ed[li], ed[(li + 1) % ed.length], r(), "e" + nEd]); }
        edificios.push(e);
      }
      if (perfil.redes) { const r2 = azar(plan.semilla + c.i); for (let k = 0; k < 2; k++) if (r2() < .5) { const q = c.poly[Math.floor(r2() * c.poly.length)], cc = centroide(manzana); redes.push([(cc[0] + q[0]) / 2, (cc[1] + q[1]) / 2, r2() * Math.PI]); } }
    }

    // ---- Establecimientos: comercios y servicios repartidos según el perfil de cada barrio ----
    const CATALOGO = plan.comercios || {};
    const establecimientos = [];
    const porCelda = new Map(); for (const e of edificios) { if (e.clase !== "edificio") continue; (porCelda.get(e.celda) || porCelda.set(e.celda, []).get(e.celda)).push(e); }
    for (const [ci, eds] of porCelda) {
      const c = celdas[ci], perfil = perfilDe(c.tipo); if (!perfil || !perfil.tiendas) continue;
      const pesos = CATALOGO[c.tipo] || CATALOGO.general; if (!pesos) continue;
      const r = azar(plan.semilla * 101 + ci * 13);
      const total = Object.values(pesos).reduce((s, v) => s + v, 0);
      for (const e of eds) {
        if (r() >= perfil.tiendas) continue;
        let x = r() * total, tipo = null; for (const [k, v] of Object.entries(pesos)) { x -= v; if (x <= 0) { tipo = k; break; } }
        if (!tipo) continue;
        const cc = centroide(e.poly); e.establecimiento = tipo;
        establecimientos.push({ id: "t-" + e.id, tipo, x: cc[0], y: cc[1], barrio: c.barrio, edificio: e.id });
      }
    }

    if (real && real.rampa.length > 1) for (let i = edificios.length - 1; i >= 0; i--) { const e = edificios[i]; if (e.poly.concat([centroide(e.poly)]).some(q => real.rampa.some((r, k) => k && distBorde(q, [real.rampa[k - 1], r]) < 9))) edificios.splice(i, 1); }

    // ---- Árboles: bosque, prados y jardines ----
    const copas = [];
    for (const c of celdas) {
      if (c.zona === "mar") continue;
      const r = azar(plan.semilla * 7 + c.i * 2654435761);
      if (c.tipo === "bosque" || c.tipo === "prado") {
        const m = encoger(c.poly, 1.5); if (m.length < 3) continue;
        const n = Math.round(Math.abs(area(m)) / (c.tipo === "bosque" ? 150 : 900));
        const bb = m.reduce((b, q) => [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[0]), Math.max(b[3], q[1])], [1e9, 1e9, -1e9, -1e9]);
        for (let k = 0; k < n; k++) {
          const p = [bb[0] + r() * (bb[2] - bb[0]), bb[1] + r() * (bb[3] - bb[1])];
          if (!dentro(p, m) || enMar(p)) continue;
          copas.push([p[0], p[1], c.tipo === "bosque" ? 6 + r() * 4 : 4 + r() * 3, c.tipo === "bosque" ? (r() < .35 ? 1 : 0) : 0]);
        }
      }
    }
    arboles.forEach(a => copas.push([a[0], a[1], a[2], 2]));
    const rocas = [];
    if (real) {
      // nada construido en la ladera ni en la meseta, aunque la celda fuera de otro barrio
      for (let i = edificios.length - 1; i >= 0; i--) { const cc = centroide(edificios[i].poly); if (dentro(cc, real.ladera) || edificios[i].poly.some(q => dentro(q, real.ladera))) edificios.splice(i, 1); }
      for (let i = copas.length - 1; i >= 0; i--) if (dentro(copas[i], real.ladera)) copas.splice(i, 1);
      const r = azar(plan.semilla + 2222);
      const bb = real.ladera.reduce((b, q) => [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[0]), Math.max(b[3], q[1])], [1e9, 1e9, -1e9, -1e9]);
      for (let k = 0; k < 900; k++) {
        const p = [bb[0] + r() * (bb[2] - bb[0]), bb[1] + r() * (bb[3] - bb[1])];
        if (!dentro(p, real.ladera) || dentro(p, real.poligono) || enMar(p)) continue;
        if (real.rampa.some((q, i) => i && distBorde(p, [real.rampa[i - 1], q]) < 9)) continue;
        const t = distBorde(p, real.poligono) / real.separacion;
        if (t < 0.45 && r() < 0.55) rocas.push([p[0], p[1], 2.5 + r() * 4, r() * Math.PI]);
        else if (r() < 0.12) copas.push([p[0], p[1], 3.5 + r() * 3, r() < .5 ? 0 : 1]);
      }
      real.jardines.arboles.forEach(a => copas.push(a));
    }

    // ---- Castillo: recinto con varias celdas, torres y torreón ----
    let fortaleza = null;
    if (castillo) {
      const nCel = (plan.castillo && plan.castillo.celdas) || 1;
      const cel = [castillo];
      while (cel.length < nCel) {
        const cand = [...new Set(cel.flatMap(c => [...vecinosCelda[c.i]]))].map(j => celdas[j]).filter(c => ciudad.has(c.i) && c !== plaza && !cel.includes(c) && !reservadas.has(c.i)).sort((x, y) => dist(x.centro, plan.castillo.ancla) - dist(y.centro, plan.castillo.ancla));
        if (!cand.length) break; cel.push(cand[0]);
      }
      cel.forEach(c => { c.tipo = "castillo"; });
      const pts = []; cel.forEach(c => c.poly.forEach(q => pts.push(q)));
      const recinto0 = encogerSeguro(orientar(cascoConvexo(pts)), 7);
      const recintoT = recinto0.length >= 3 ? recortar(costa.tierra, recinto0) : [];
      const pr = recintoT.length >= 3 ? recintoT : castillo.poly, cc = centroide(pr);
      let li = 0, lm = 0; for (let i = 0; i < pr.length; i++) { const L = dist(pr[i], pr[(i + 1) % pr.length]); if (L > lm) { lm = L; li = i; } }
      const A = pr[li], B = pr[(li + 1) % pr.length], ang = Math.atan2(B[1] - A[1], B[0] - A[0]);
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const dentroDe = (polys, cont) => { const m = encogerSeguro(orientar(cont), 3); return m.length >= 3 && polys.every(p => p.every(q => dentro(q, m))); };
      let esc = Math.min(1.6, Math.max(0.8, Math.sqrt(Math.abs(area(pr))) / 95)), torreon, alas;
      for (let intento = 0; intento < 12; intento++, esc *= 0.88) {
        const R = (x, y, w, h) => rect(cc[0] + (x * ca - y * sa) * esc, cc[1] + (x * sa + y * ca) * esc, w * esc, h * esc, ang);
        torreon = R(0, 0, 21, 15); alas = [R(36, 0, 11, 20), R(-33, 4, 10, 12), R(0, 27, 18, 7), R(-6, -26, 14, 6)];
        if (dentroDe([torreon].concat(alas), pr)) break;
      }
      const torres = []; for (let i = 0; i < pr.length; i++) { const p = pr[i], q = pr[(i + 1) % pr.length]; torres.push(p); const L = dist(p, q); for (let k = 1; k < Math.floor(L / 42); k++) torres.push([p[0] + (q[0] - p[0]) * k / Math.floor(L / 42), p[1] + (q[1] - p[1]) * k / Math.floor(L / 42)]); }
      fortaleza = { recinto: recintoT, torres, torreon, alas, centro: cc, patio: encogerSeguro(orientar(pr), 10), atalaya: [cc[0] + (24 * ca + 20 * sa) * esc, cc[1] + (24 * sa - 20 * ca) * esc] };
      const dentroCastillo = q => pr.length >= 3 && dentro(q, pr);
      for (let i = edificios.length - 1; i >= 0; i--) if (dentroCastillo(centroide(edificios[i].poly))) edificios.splice(i, 1);
      for (let i = copas.length - 1; i >= 0; i--) if (dentroCastillo(copas[i])) copas.splice(i, 1);
    }

    // ---- Monumentos: cada tipo tiene su propia arquitectura ----
    function rect(cx, cy, w, h, a) { const c = Math.cos(a), s = Math.sin(a); return [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]); }
    function circulo(cx, cy, r, n) { const p = []; for (let i = 0; i < (n || 18); i++) { const a = i / (n || 18) * Math.PI * 2; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return p; }
    for (const mo of monumentos) {
      let suelo = null, centro = mo.ancla, ang = mo.giro != null ? mo.giro * Math.PI / 180 : 0;
      if (mo.celdas.length) {
        const pts = []; mo.celdas.forEach(i => { const c = celdas[i]; const m = encoger(c.poly, c.v.map((_, k) => anchoDe(c, k))); (m.length >= 3 ? m : c.poly).forEach(q => pts.push(q)); });
        suelo = recortar(costa.tierra, orientar(cascoConvexo(pts)));
        if (suelo.length >= 3) {
          centro = centroide(suelo);
          if (mo.giro == null) { let li = 0, lm = 0; for (let i = 0; i < suelo.length; i++) { const L = dist(suelo[i], suelo[(i + 1) % suelo.length]); if (L > lm) { lm = L; li = i; } } ang = Math.atan2(suelo[(li + 1) % suelo.length][1] - suelo[li][1], suelo[(li + 1) % suelo.length][0] - suelo[li][0]); }
        }
      }
      const tam = suelo && suelo.length >= 3 ? Math.sqrt(Math.abs(area(suelo))) : 60;
      let s0 = Math.min(1.7, Math.max(0.55, tam / 100)) * (mo.escala || 1), formas, extras;
      const cabe = suelo && suelo.length >= 3 ? encogerSeguro(orientar(suelo), 2) : null;
      // se prueban varios giros y se queda el que deja el monumento más grande dentro de su plaza
      const angBase = ang, sIni = s0; let mejor = null;
      const angulos = mo.giro != null || !cabe || cabe.length < 3 ? [angBase] : Array.from({ length: 12 }, (_, k) => angBase + k * Math.PI / 12);
      for (const angP of angulos) {
      ang = angP; s0 = sIni; let cupo = false;
      for (let intento = 0; intento < 14; intento++, s0 *= 0.9) {
      const s = s0; formas = [];
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const P = (x, y) => [centro[0] + (x * ca - y * sa) * s, centro[1] + (x * sa + y * ca) * s];
      const R = (x, y, w, h, clase, altura, techo) => formas.push({ poly: rect(P(x, y)[0], P(x, y)[1], w * s, h * s, ang), clase: clase || "monumento", altura: altura || 2, techo: techo || "dos-aguas" });
      extras = { estatuas: [], postes: [], arboles: [], pozos: [] };
      switch (mo.tipo) {
        case "templo": {
          R(-6, 0, 38, 11, "templo", 4); R(14, 0, 9, 25, "templo", 4);
          const abs = []; for (let k = 0; k <= 10; k++) { const t = -Math.PI / 2 + k / 10 * Math.PI; abs.push(P(32 + Math.cos(t) * 11, Math.sin(t) * 11)); } formas.push({ poly: abs, clase: "templo", altura: 4, techo: "cupula" });
          R(-50, 0, 8, 8, "torre", 7, "aguja"); R(-6, 24, 22, 7, "edificio", 2); R(-6, -24, 22, 7, "edificio", 2);
          for (let k = -2; k <= 2; k++) extras.arboles.push([...P(-70, k * 9), 3]);
          break;
        }
        case "cuartel": {
          R(0, -30, 46, 7, "cuartel", 3); R(0, 30, 46, 7, "cuartel", 3); R(-40, 0, 7, 23, "cuartel", 3); R(40, 0, 7, 23, "cuartel", 3);
          [[-44, -34], [44, -34], [-44, 34], [44, 34]].forEach(([x, y]) => formas.push({ poly: circulo(...P(x, y), 7.5 * s, 12), clase: "torre", altura: 5, techo: "plano" }));
          extras.postes.push(...[-24, -8, 8, 24].map(x => P(x, -14)));
          break;
        }
        case "plaza-ceremonial": {
          extras.estatuas.push([...P(0, 0), 7 * s]);
          for (let k = -3; k <= 3; k++) { extras.postes.push(P(k * 14, -30)); extras.postes.push(P(k * 14, 30)); }
          break;
        }
        case "mercado-cubierto": {
          R(0, 0, 44, 13, "mercado", 2, "dos-aguas");
          for (let k = -3; k <= 3; k++) { formas.push({ poly: rect(...P(k * 13, 26), 4.5 * s, 3 * s, ang), clase: "puesto", altura: 1, techo: "toldo" }); formas.push({ poly: rect(...P(k * 13, -26), 4.5 * s, 3 * s, ang), clase: "puesto", altura: 1, techo: "toldo" }); }
          extras.pozos.push(P(56, 0));
          break;
        }
        case "tesoro": {
          const ext = rect(...P(0, 0), 26 * s, 26 * s, ang); formas.push({ poly: ext, clase: "noble", altura: 3, techo: "cuatro-aguas", patio: rect(...P(0, 0), 10 * s, 10 * s, ang) });
          [[-26, -26], [26, -26], [-26, 26], [26, 26]].forEach(([x, y]) => formas.push({ poly: circulo(...P(x, y), 5 * s, 10), clase: "torre", altura: 4, techo: "aguja" }));
          break;
        }
        case "graneros": { for (let k = -1.5; k <= 1.5; k++) R(0, k * 16, 34, 5.5, "almacen", 2); break; }
        case "memorial": {
          R(0, -18, 34, 2.6, "muro", 1, "plano");
          for (let k = -2; k <= 2; k++) extras.arboles.push([...P(k * 15, 12), 4]);
          extras.estatuas.push([...P(0, -6), 3.5 * s]);
          break;
        }
        case "aljibe": {
          R(0, 0, 24, 24, "aljibe", 1, "plano");
          for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) formas.push({ poly: rect(...P(i * 13, j * 13), 3.2 * s, 3.2 * s, ang), clase: "rejilla", altura: 1, techo: "plano" });
          [[-32, 0], [32, 0], [0, -32], [0, 32]].forEach(([x, y]) => extras.arboles.push([...P(x, y), 3.6]));
          break;
        }
        case "jardin": { for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; extras.arboles.push([...P(Math.cos(a) * 34, Math.sin(a) * 24), 4.5]); } extras.pozos.push(P(0, 0)); break; }
        case "faro": {
          formas.push({ poly: circulo(centro[0], centro[1], 8 * (mo.escala || 1), 16), clase: "torre", altura: 8, techo: "faro" });
          formas.push({ poly: rect(centro[0] + 15, centro[1] + 4, 7, 5, 0.3), clase: "edificio", altura: 1, techo: "dos-aguas" });
          break;
        }
        default: R(0, 0, 24, 16, "monumento", 2);
      }
      if (!cabe || cabe.length < 3 || formas.every(f => f.poly.every(q => dentro(q, cabe)))) { cupo = true; break; }
      }
      if (cupo && (!mejor || s0 > mejor.s)) mejor = { s: s0, ang, formas, extras };
      if (cupo && angulos.length === 1) break;
      }
      if (mejor) { formas = mejor.formas; extras = mejor.extras; ang = mejor.ang; }
      mo.formas = formas; mo.suelo = suelo; mo.centro = centro; mo.extras = extras;
      // nada de edificios encima del monumento ni de su plaza
      const pisa = e => (suelo && suelo.length >= 3 && (dentro(centroide(e.poly), suelo) || e.poly.some(q => dentro(q, suelo)))) || formas.some(f => e.poly.some(q => dentro(q, f.poly)) || f.poly.some(q => dentro(q, e.poly)));
      for (let i = edificios.length - 1; i >= 0; i--) if (pisa(edificios[i])) edificios.splice(i, 1);
    }

    // ---- Plaza mayor: puestos y fuente ----
    const puestos = [];
    if (plaza) {
      const r = azar(plan.semilla + 9);
      const nP = plan.plazaCeldas || 1, celP = [plaza];
      while (celP.length < nP) { const cand = [...new Set(celP.flatMap(c => [...vecinosCelda[c.i]]))].map(j => celdas[j]).filter(c => ciudad.has(c.i) && !celP.includes(c) && !reservadas.has(c.i) && c.tipo !== "castillo").sort((a, b) => dist(a.centro, plaza.centro) - dist(b.centro, plaza.centro)); if (!cand.length) break; celP.push(cand[0]); }
      const ptsP = []; celP.forEach(c => { const mm = encoger(c.poly, c.v.map((_, i) => anchoDe(c, i))); (mm.length >= 3 ? mm : c.poly).forEach(q => ptsP.push(q)); });
      const pz = celP.length > 1 ? orientar(cascoConvexo(ptsP)) : encoger(plaza.poly, plaza.v.map((_, i) => anchoDe(plaza, i)));
      for (let i = edificios.length - 1; i >= 0; i--) if (pz.length >= 3 && dentro(centroide(edificios[i].poly), pz)) edificios.splice(i, 1);
      for (let i = establecimientos.length - 1; i >= 0; i--) if (pz.length >= 3 && dentro([establecimientos[i].x, establecimientos[i].y], pz)) establecimientos.splice(i, 1);
      const cc = centroide(pz.length ? pz : plaza.poly), R0 = pz.length ? Math.sqrt(Math.abs(area(pz))) * 0.42 : 30;
      {
        // puestos en hileras siguiendo el lado más largo de la plaza, sin pisarse y dejando libre la fuente
        let li = 0, lm = 0; const bp = pz.length >= 3 ? pz : plaza.poly; for (let i = 0; i < bp.length; i++) { const L = dist(bp[i], bp[(i + 1) % bp.length]); if (L > lm) { lm = L; li = i; } }
        const ang = Math.atan2(bp[(li + 1) % bp.length][1] - bp[li][1], bp[(li + 1) % bp.length][0] - bp[li][0]), ca = Math.cos(ang), sa = Math.sin(ang);
        const zona = pz.length >= 3 ? encogerSeguro(orientar(pz), 7) : [];
        for (let fu = -12; fu <= 12; fu++) for (let co = -14; co <= 14; co++) {
          if (fu % 3 === 0) continue;                                  // pasillos cada tres hileras
          const u = co * 9.5, v = fu * 7.5, x = cc[0] + u * ca - v * sa, y = cc[1] + u * sa + v * ca;
          if (zona.length < 3 || !dentro([x, y], zona) || dist([x, y], cc) < 19 || r() < 0.15) continue;
          puestos.push([x, y, 2.5 + r() * 0.8, ang + (r() - .5) * 0.08, Math.floor(r() * 4)]);
        }
      }
      plaza.pavimento = pz; plaza.fuente = cc;
      // las plazuelas que quedaron dentro de la plaza mayor desaparecen (sin aljibe suelto en medio)
      if (pz.length >= 3) for (const c of celdas) if (c.hueco && (dentro(centroide(c.hueco), pz) || c.hueco.some(q => dentro(q, pz)))) c.hueco = null;
    }

    // ---- Cementerio, picadero y cultivos ----
    const surcos = [], parcelas = [], tumbas = [], vallas = [], especiales = [];
    for (const c of celdas) {
      if (c.zona === "mar" || reservadas.has(c.i)) continue;
      const r = azar(plan.semilla * 13 + c.i * 104729);
      if (c.tipo === "cultivo") {
        const m = encoger(c.poly, 2.2); if (m.length < 3) continue;
        for (const p of lotes(m, { lote: 2600, irregular: true }, r, 0)) {
          const pp = encoger(p, 1.6); if (pp.length < 3) continue;
          const ang = r() * Math.PI, dx = Math.cos(ang), dy = Math.sin(ang), cc = centroide(pp), RR = 120, paso = 4.2 + r() * 2;
          for (let o = -RR; o <= RR; o += paso) {
            const a = [cc[0] - dx * RR - dy * o, cc[1] - dy * RR + dx * o], b = [cc[0] + dx * RR - dy * o, cc[1] + dy * RR + dx * o];
            const sg = segmentoEn(a, b, pp); if (!sg || enMar(sg[0]) || enMar(sg[1])) continue; surcos.push(sg);
          }
          parcelas.push({ poly: pp, tono: r() });
        }
      } else if (c.tipo === "cementerio") {
        const m = encoger(c.poly, 4); if (m.length < 3) continue;
        vallas.push({ poly: m, clase: "cementerio" });
        const cc = centroide(m), ang = r() * 0.4 - 0.2, co = Math.cos(ang), si = Math.sin(ang);
        for (let y = -60; y <= 60; y += 6.5) for (let x = -70; x <= 70; x += 5) { const p = [cc[0] + x * co - y * si, cc[1] + x * si + y * co]; if (dentro(p, m) && r() > 0.12) tumbas.push([p[0], p[1], ang]); }
        especiales.push({ clase: "capilla", poly: rect(cc[0], cc[1], 7, 10, ang), altura: 2, techo: "dos-aguas" });
      } else if (c.tipo === "justas") {
        const m = encoger(c.poly, 6); if (m.length < 3) continue;
        const cc = centroide(m), RR = Math.sqrt(Math.abs(area(m))) * 0.34;
        vallas.push({ elipse: [cc[0], cc[1], RR * 1.4, RR * 0.75], clase: "picadero" });
        especiales.push({ clase: "establo", poly: rect(cc[0], cc[1] - RR * 0.75 - 12, 24, 5, 0), altura: 1, techo: "dos-aguas" });
      }
    }

    // ---- Muelles, barcos y grúas ----
    const muelles = [], barcos = [], gruas = [];
    for (const m of plan.muelles || []) {
      const r = azar(plan.semilla + Math.round(m.desde) * 3);
      for (let x = m.desde; x <= m.hasta; x += m.cada || 24) {
        const xx = x + (r() - .5) * 6, y0 = costaY(costa.linea, xx);
        const dx = 1, dy = (costaY(costa.linea, xx + 2) - costaY(costa.linea, xx - 2)) / 4;
        const L = Math.hypot(dx, dy); const nx = -dy / L, ny = dx / L;
        const largo = (m.largo || 26) * (0.7 + r() * 0.6), ancho = 2.6;
        const a = [xx - dx / L * ancho, y0 - dy / L * ancho - 1], b = [xx + dx / L * ancho, y0 + dy / L * ancho - 1];
        const muelle = [a, b, [b[0] + nx * largo, b[1] + ny * largo], [a[0] + nx * largo, a[1] + ny * largo]];
        // en la curva de la bahía dos muelles podrían cruzarse: se salta el que choca
        const ancho2 = encogerSeguro(orientar(muelle), -2.5);
        if (muelles.some(q => q.some(p => dentro(p, ancho2.length >= 3 ? ancho2 : muelle)) || muelle.some(p => dentro(p, q)) || cruzan(muelle, q))) continue;
        muelles.push(muelle);
        if (r() < (m.barcos || 0.5)) { const k = (m.barcoGrande ? 1.1 : 0.8) + r() * 0.35, lado = r() < .5 ? -1 : 1, tx = dx / L, ty = dy / L, sep = ancho + 3.4 * k + 1.2, d = Math.max(11 * k, largo * 0.55); barcos.push([xx + nx * d + tx * sep * lado, y0 + ny * d + ty * sep * lado, Math.atan2(ny, nx), k, true]); }
        if (m.gruas && r() < m.gruas) gruas.push([xx + nx * largo * 0.85, y0 + ny * largo * 0.85, r() * Math.PI]);
      }
    }
    for (const b of plan.barcosFondeados || []) barcos.push(b);
    { // quita los barcos que chocan con muelles o con otros barcos
      const casco = ([x, y, a, k]) => { const c = Math.cos(a), s = Math.sin(a); return [[-11, -3.4], [11, -3.4], [11, 3.4], [-11, 3.4]].map(([u, v]) => [x + (u * c - v * s) * k, y + (u * s + v * c) * k]); };
      const choca = (p, q) => p.some(a => dentro(a, q)) || q.some(a => dentro(a, p)) || dist(centroide(p), centroide(q)) < 2;
      const buenos = [];
      for (const b of barcos) { const p = casco(b); if (muelles.some(mq => choca(p, mq)) || buenos.some(o => choca(p, casco(o)))) continue; if (p.some(q => !enMar(q))) continue; buenos.push(b); }
      barcos.length = 0; barcos.push(...buenos);
    }

    // ---- Acantilados ----
    const acantilados = [];
    for (const tramo of plan.costa.acantilados || []) {
      for (let x = tramo[0]; x <= tramo[1]; x += 3.4) {
        const y = costaY(costa.linea, x), y2 = costaY(costa.linea, x + 1);
        const L = Math.hypot(1, y2 - y), nx = (y2 - y) / L, ny = -1 / L;
        const largo = 4 + Math.abs(Math.sin(x * 1.7)) * 6;
        acantilados.push([[x, y - 0.6], [x + nx * largo, y + ny * largo]]);
      }
    }

    // ---- Muralla exterior: tramos, torres y puertas ----
    function encadenar(claves) {
      const out = [], usado = new Set(), adj = new Map();
      for (const k of claves) { const [a, b] = k.split("|").map(Number); (adj.get(a) || adj.set(a, []).get(a)).push(b); (adj.get(b) || adj.set(b, []).get(b)).push(a); }
      const inicio = [...adj.keys()].sort((x, y) => (adj.get(x).length === 1 ? -1 : 0) - (adj.get(y).length === 1 ? -1 : 0));
      for (const s0 of inicio) for (const n0 of adj.get(s0)) {
        const k0 = G.clave(s0, n0); if (usado.has(k0)) continue;
        const cad = [s0, n0]; usado.add(k0); let prev = s0, cur = n0;
        for (;;) { const sig = (adj.get(cur) || []).find(x => x !== prev && !usado.has(G.clave(cur, x))); if (sig === undefined) break; usado.add(G.clave(cur, sig)); cad.push(sig); prev = cur; cur = sig; }
        out.push(cad);
      }
      return out;
    }
    // en el risco del recinto real no hay muralla de la ciudad: la pendiente y la muralla real hacen de defensa
    const enRisco = q => !!real && (dentro(q, real.ladera) || dentro(q, real.poligono));
    const tramos = [];
    for (const t of encadenar(aristaMuralla)) {
      let cur = [t[0]];
      for (let i = 1; i < t.length; i++) {
        const a = G.vert[t[i - 1]], b = G.vert[t[i]];
        if (enRisco([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])) { if (cur.length > 1) tramos.push(cur); cur = [t[i]]; }
        else cur.push(t[i]);
      }
      if (cur.length > 1) tramos.push(cur);
    }
    // los trocitos que quedan sueltos al pie del risco sobran
    if (real) for (let i = tramos.length - 1; i >= 0; i--) { const t = tramos[i]; if (t.length < 8 && [t[0], t[t.length - 1]].some(v => distBorde(G.vert[v], real.ladera) < 15)) tramos.splice(i, 1); }
    const muralla = tramos.map(t => t.map(v => G.vert[v]));
    const enTramo = new Set(tramos.flat());
    const brecha = plan.brecha ? vertMasCercano(plan.brecha, i => enTramo.has(i) && !puertas.has(i)) : -1;
    const tapiadas = monumentos.filter(m => m.tipo === "puerta-tapiada").map(m => { const v = vertMasCercano(m.ancla, i => enTramo.has(i) && !puertas.has(i)); m.centro = G.vert[v]; return v; });
    const angEnMuro = v => { const vec = G.vecinos[v].filter(e => aristaMuralla.has(G.clave(e.a, e.b))).map(e => G.vert[e.a === v ? e.b : e.a]); return vec.length >= 2 ? Math.atan2(vec[1][1] - vec[0][1], vec[1][0] - vec[0][0]) : 0; };
    const torres = [...enMuralla].filter(v => enTramo.has(v) && !puertas.has(v) && !tapiadas.includes(v) && !enRisco(G.vert[v])).map(v => G.vert[v]);
    const puertasPts = [...puertas].map(v => [G.vert[v][0], G.vert[v][1], angEnMuro(v)]);
    const tapiadasPts = tapiadas.map(v => [G.vert[v][0], G.vert[v][1], angEnMuro(v)]);

    // ---- Muralla vieja: la de cuando la ciudad era más pequeña, absorbida y medio desmontada ----
    let murallaVieja = [], torresViejas = [];
    if (plan.murallaVieja) {
      const RV = R1 * plan.murallaVieja.radio, centroV = plan.murallaVieja.centro || C;
      const nucleo = new Set(celdas.filter(c => c.zona === "ciudad" && Math.hypot((c.centro[0] - centroV[0]) / ex[0], (c.centro[1] - centroV[1]) / ex[1]) < RV).map(c => c.i));
      const claves = [];
      for (const e of G.aristas) { if (e.celdas.length !== 2) continue; const [x, y] = e.celdas; if (nucleo.has(x) !== nucleo.has(y) && ciudad.has(x) && ciudad.has(y) && !celdas[x].recinto && !celdas[y].recinto) claves.push(G.clave(e.a, e.b)); }
      const rv = azar(plan.semilla + 555), d = anchoCalle + 2.4;
      for (const k of claves) {
        if (aristaCamino.has(k)) continue;                       // por aquí pasa una calle principal: era una puerta
        if (rv() > (plan.murallaVieja.conservada || 0.6)) continue;
        const [va, vb] = k.split("|").map(Number), A = G.vert[va], B = G.vert[vb];
        const e = G.mapa.get(k); if (!e) continue;
        const dentroN = e.celdas.find(i => nucleo.has(i)); if (dentroN === undefined) continue;
        const cc = celdas[dentroN].centro, L = dist(A, B); if (L < 8) continue;
        let nx = -(B[1] - A[1]) / L, ny = (B[0] - A[0]) / L;
        if ((cc[0] - A[0]) * nx + (cc[1] - A[1]) * ny < 0) { nx = -nx; ny = -ny; }
        const ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L, rec = Math.min(4, L * 0.2);
        const p = [A[0] + nx * d + ux * rec, A[1] + ny * d + uy * rec], q = [B[0] + nx * d - ux * rec, B[1] + ny * d - uy * rec];
        const mm = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
        if (real && [p, q, mm].some(v => dentro(v, real.ladera) || distBorde(v, real.ladera) < 6)) continue;   // nada de muralla vieja en el risco
        if ((plaza && plaza.pavimento && plaza.pavimento.length >= 3 && dentro(mm, plaza.pavimento)) || monumentos.some(mo => mo.suelo && mo.suelo.length >= 3 && dentro(mm, mo.suelo)) || celdas.some(c => c.hueco && dentro(mm, c.hueco))) continue;
        murallaVieja.push([p, q]);
        if (rv() < 0.35) torresViejas.push(p);
      }
      // las casas que el muro atraviesa se van (el muro quedó absorbido entre ellas)
      for (let i = edificios.length - 1; i >= 0; i--) { const e = edificios[i]; if (murallaVieja.some(([p, q]) => e.poly.concat([centroide(e.poly)]).some(v => distBorde(v, [p, q]) < 2.6) || e.poly.some(v => false))) edificios.splice(i, 1); }
      for (let i = edificios.length - 1; i >= 0; i--) { const e = edificios[i]; if (murallaVieja.some(([p, q]) => dentro(p, e.poly) || dentro(q, e.poly) || cruzan(e.poly, [p, q, [q[0] + 0.01, q[1] + 0.01]]))) edificios.splice(i, 1); }
    }

    // ---- Soportales: columnas a los lados de las calles principales dentro de la muralla ----
    const soportales = [];
    { const vertCiudad = new Set(); celdas.forEach(c => { if (c.zona === "ciudad" && c.tipo !== "castillo" && !c.recinto) c.v.forEach(v => vertCiudad.add(v)); });
      const offset = (pts, d) => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [p[0] - dy / L * d, p[1] + dx / L * d]; });
      for (const c of caminos) {
        if ((c.ancho || 5) < 6) continue;
        let tramo = [];
        const cerrar = () => { if (tramo.length >= 3) { const s = chaikin(tramo, 2, false), d = (c.ancho || 6) / 2 + 1.8; soportales.push(offset(s, d), offset(s, -d)); } tramo = []; };
        for (const v of c.vertices) { if (vertCiudad.has(v) && !enMuralla.has(v)) tramo.push(G.vert[v]); else cerrar(); }
        cerrar();
      }
    }

    // los soportales se cortan donde empieza una plaza o un monumento
    {
      const suelos = monumentos.filter(m => m.suelo && m.suelo.length >= 3).map(m => m.suelo);
      if (plaza && plaza.pavimento && plaza.pavimento.length >= 3) suelos.push(plaza.pavimento);
      celdas.forEach(c => { if (c.hueco) suelos.push(c.hueco); });
      const libre = q => !suelos.some(s => dentro(q, s) || distBorde(q, s) < 3);
      const trozos = [];
      for (const t of soportales) { let cur = []; for (const q of t) { if (libre(q)) cur.push(q); else { if (cur.length > 1) trozos.push(cur); cur = []; } } if (cur.length > 1) trozos.push(cur); }
      soportales.length = 0; soportales.push(...trozos);
      soportales.suelos = suelos;
    }

    // ---- Calles y carretas ----
    const calles = [], carretas = [];
    const urb = z => z === "ciudad" || z === "arrabal" || z === "fuera";
    for (const e of G.aristas) {
      if (e.celdas.length !== 2) continue;
      const [x, y] = e.celdas;
      if (!(urb(celdas[x].zona) && urb(celdas[y].zona))) continue;
      if (celdas[x].recinto || celdas[y].recinto) continue;
      if (vertMar[e.a] || vertMar[e.b]) continue;
      calles.push([G.vert[e.a], G.vert[e.b]]);
    }
    { const r = azar(plan.semilla + 4242); for (const [k] of aristaCamino) { if (r() > 0.22) continue; const [a, b] = k.split("|").map(Number); const p = G.vert[a], q = G.vert[b], t = 0.3 + r() * 0.4; const cx = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; if ((soportales.suelos || []).some(s => dentro(cx, s)) || (real && dentro(cx, real.ladera))) continue; carretas.push([cx[0], cx[1], Math.atan2(q[1] - p[1], q[0] - p[0])]); } }

    // los comercios de edificios que se quitaron después (castillo, plaza) también se van
    { const vivos = new Set(edificios.map(e => e.id)); for (let i = establecimientos.length - 1; i >= 0; i--) if (!vivos.has(establecimientos[i].edificio)) establecimientos.splice(i, 1); for (let i = toldos.length - 1; i >= 0; i--) if (toldos[i][3] && !vivos.has(toldos[i][3])) toldos.splice(i, 1); for (let i = chimeneas.length - 1; i >= 0; i--) if (plaza && plaza.pavimento && plaza.pavimento.length >= 3 && dentro(chimeneas[i], plaza.pavimento)) chimeneas.splice(i, 1); }

    // ---- Nombres de barrio ----
    const etiquetasBarrio = [];
    for (const b of barrios) {
      if (b.etiqueta === false) continue;
      const cs = celdas.filter(c => c.barrio === b.id && c.zona !== "mar"); if (!cs.length) continue;
      let sx = 0, sy = 0, sa = 0, minx = 1e9, maxx = -1e9;
      for (const c of cs) { const a = c.area; sx += c.centro[0] * a; sy += c.centro[1] * a; sa += a; minx = Math.min(minx, c.centro[0]); maxx = Math.max(maxx, c.centro[0]); }
      const p = b.etiquetaEn || [sx / sa, sy / sa];
      etiquetasBarrio.push({ id: b.id, nombre: b.nombre, x: p[0], y: p[1], ancho: Math.max(60, maxx - minx + 40), zona: b.zona || "ciudad", texto: b.texto || "", giro: b.giro || 0 });
    }
    const salidas = (plan.caminos || []).filter(c => !c.interno).map(c => ({ id: c.id, nombre: c.nombre, destino: c.destino, lugarId: c.lugarId, punto: null }));
    caminos.forEach(c => { const s = salidas.find(x => x.id === c.id); if (s && c.puntos.length) { const fin = c.puntos[c.puntos.length - 1], antes = c.puntos[Math.max(0, c.puntos.length - 4)]; s.punto = fin; s.angulo = Math.atan2(fin[1] - antes[1], fin[0] - antes[0]); } });
    if (real) fortaleza = { centro: real.palacioCentro, recinto: [], torres: [], alas: [], torreon: [], patio: [], atalaya: real.palacio.atalaya || real.palacioCentro };
    const barrioEn = pt => { const c = masCercana(pt, x => x.zona !== "mar"); return c ? c.barrio : null; };

    const modelo = {
      plan, costa, islas, celdas, edificios, especiales, fortaleza, monumentos, muralla, torres, puertas: puertasPts, tapiadas: tapiadasPts,
      brecha: brecha >= 0 ? G.vert[brecha] : null, soportales, murallaVieja, torresViejas, caminos, calles, carretas, puestos, plaza,
      surcos, parcelas, tumbas, vallas, copas, muelles, barcos, gruas, acantilados, chimeneas, toldos, redes,
      establecimientos, etiquetasBarrio, salidas, barrioEn, recinto: real, rocas
    };
    if ((plan.rio || plan.danos || plan.ocupacion) && ocupacion()) ocupacion().aplicar(modelo, plan, { centroide, dentro, distBorde, chaikin, dist });
    return modelo;
  }

  /* ---------- Dibujo SVG (texto) ---------- */
  const f1 = n => Math.round(n * 10) / 10;
  const camino = (pts, cerrar) => pts.length ? "M" + pts.map(q => f1(q[0]) + " " + f1(q[1])).join("L") + (cerrar ? "Z" : "") : "";
  const suave = (pts, cerrar) => {
    if (pts.length < 3) return camino(pts, cerrar);
    const P = cerrar ? pts : [pts[0]].concat(pts, [pts[pts.length - 1]]);
    const n = P.length; let d = "M" + f1(P[cerrar ? 0 : 1][0]) + " " + f1(P[cerrar ? 0 : 1][1]);
    const ini = cerrar ? 0 : 1, fin = cerrar ? n : n - 2;
    for (let i = ini; i < fin; i++) {
      const p0 = P[(i - 1 + n) % n], p1 = P[i % n], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
      d += "C" + f1(p1[0] + (p2[0] - p0[0]) / 6) + " " + f1(p1[1] + (p2[1] - p0[1]) / 6) + " " + f1(p2[0] - (p3[0] - p1[0]) / 6) + " " + f1(p2[1] - (p3[1] - p1[1]) / 6) + " " + f1(p2[0]) + " " + f1(p2[1]);
    }
    return d + (cerrar ? "Z" : "");
  };
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const aclarar = (hex, f) => { const n = parseInt(hex.slice(1), 16); const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v + f)))); return "#" + c.map(v => v.toString(16).padStart(2, "0")).join(""); };
  const desplazar = (p, dx, dy) => p.map(q => [q[0] + dx, q[1] + dy]);
  const circ = (x, y, r) => `M${f1(x - r)} ${f1(y)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0Z`;
  /* Tejado: cumbrera (dos aguas) o limatesas (cuatro aguas) para los edificios de cuatro lados */
  function tejado(p, tipo) {
    if (p.length !== 4) return "";
    const l0 = dist(p[0], p[1]), l1 = dist(p[1], p[2]);
    const [i0, i1, i2, i3] = l0 > l1 ? [1, 2, 3, 0] : [0, 1, 2, 3];
    const m1 = [(p[i0][0] + p[i1][0]) / 2, (p[i0][1] + p[i1][1]) / 2], m2 = [(p[i2][0] + p[i3][0]) / 2, (p[i2][1] + p[i3][1]) / 2];
    if (tipo === "cuatro-aguas") {
      const t = 0.3, a = [m1[0] + (m2[0] - m1[0]) * t, m1[1] + (m2[1] - m1[1]) * t], b = [m2[0] + (m1[0] - m2[0]) * t, m2[1] + (m1[1] - m2[1]) * t];
      return camino([a, b]) + camino([p[i0], a]) + camino([p[i1], a]) + camino([p[i2], b]) + camino([p[i3], b]);
    }
    if (tipo !== "dos-aguas") return "";
    const t = 0.12; return camino([[m1[0] + (m2[0] - m1[0]) * t, m1[1] + (m2[1] - m1[1]) * t], [m2[0] + (m1[0] - m2[0]) * t, m2[1] + (m1[1] - m2[1]) * t]]);
  }

  function faldonSombra(p) {
    if (p.length !== 4) return "";
    const l0 = dist(p[0], p[1]), l1 = dist(p[1], p[2]);
    const [i0, i1, i2, i3] = l0 > l1 ? [1, 2, 3, 0] : [0, 1, 2, 3];
    const m1 = [(p[i0][0] + p[i1][0]) / 2, (p[i0][1] + p[i1][1]) / 2], m2 = [(p[i2][0] + p[i3][0]) / 2, (p[i2][1] + p[i3][1]) / 2];
    const c = [(m1[0] + m2[0]) / 2, (m1[1] + m2[1]) / 2];
    const a = [p[i1], p[i2], m2, m1], b = [p[i3], p[i0], m1, m2];
    const ca = centroide(a); // la luz viene de arriba a la izquierda: se oscurece el faldón que mira abajo a la derecha
    return camino((ca[0] - c[0]) + (ca[1] - c[1]) > 0 ? a : b, true);
  }

  function svg(m, opciones) {
    if (m.tipo === "bosque") return bosque().svg(m, opciones);
    if (m.tipo === "fosa") return fosa().svg(m, opciones);
    if (m.tipo === "anillos") return anillos().svg(m, opciones);
    const o = opciones || {}, P = m.plan, W = P.ancho, H = P.alto, out = [];
    const id = (P.id || "plano") + "-";
    out.push(`<defs>
      <linearGradient id="${id}mar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7f9cc6"/><stop offset=".55" stop-color="#6684b2"/><stop offset="1" stop-color="#536f9c"/></linearGradient>
      <radialGradient id="${id}papel" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#f4ecd6"/><stop offset=".7" stop-color="#ece1c5"/><stop offset="1" stop-color="#ddcda9"/></radialGradient>
      <pattern id="${id}olas" width="22" height="9" patternUnits="userSpaceOnUse"><path d="M1 6c2.5-2.4 5-2.4 7.5 0" fill="none" stroke="#dbe6f4" stroke-opacity=".38" stroke-width=".7" stroke-linecap="round"/><path d="M12 2c2-1.8 4-1.8 6 0" fill="none" stroke="#dbe6f4" stroke-opacity=".25" stroke-width=".6" stroke-linecap="round"/></pattern>
      <pattern id="${id}empedrado" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#ebdfc2"/><path d="M0 3h6M3 0v3M0 6V3M6 6V3" stroke="#cdbb93" stroke-width=".4"/></pattern>
      <clipPath id="${id}clipMar"><path d="${camino(m.costa.linea.concat([[W + 5, H + 5], [-5, H + 5]]), true)}"/></clipPath>
      <clipPath id="${id}clipTierra"><path d="${camino(m.costa.tierra, true)}"/></clipPath>
    </defs>`);
    const costaSuave = suave(m.costa.linea, false);
    // Mar y tierra
    if (P.interior) out.push(`<rect x="-60" y="-60" width="${W + 120}" height="${H + 120}" fill="#d9cba7"/>`);   // ciudad de interior: alrededor, tierra
    else out.push(`<rect x="-60" y="-60" width="${W + 120}" height="${H + 120}" fill="url(#${id}mar)"/><rect x="-60" y="-60" width="${W + 120}" height="${H + 120}" fill="url(#${id}olas)" clip-path="url(#${id}clipMar)"/>`);
    out.push(`<g clip-path="url(#${id}clipMar)" fill="none" stroke-linejoin="round"><path d="${costaSuave}" stroke="#a9c1e2" stroke-opacity=".35" stroke-width="52"/><path d="${costaSuave}" stroke="#bcd0ea" stroke-opacity=".45" stroke-width="22"/><path d="${costaSuave}" stroke="#e8f0f9" stroke-opacity=".55" stroke-width="5"/>${m.islas.map(i => `<path d="${suave(i.poly, true)}" stroke="#bcd0ea" stroke-opacity=".5" stroke-width="16"/>`).join("")}</g>`);
    out.push(`<path d="${camino(m.costa.tierra, true)}" fill="url(#${id}papel)"/>`);
    if (o.ruido) out.push(`<pattern id="${id}ruido" width="160" height="160" patternUnits="userSpaceOnUse"><image href="${o.ruido}" width="160" height="160"/></pattern><rect x="0" y="0" width="${W}" height="${H}" fill="url(#${id}ruido)" clip-path="url(#${id}clipTierra)" opacity=".55"/>`);
    for (const i of m.islas) out.push(`<path d="${suave(i.poly, true)}" fill="#e4d7b8" stroke="#4a4f5c" stroke-width="1.1"/>`);

    // Campos
    const tonos = ["#e6dcb8", "#dfd6ad", "#e9e0c1", "#d9d2a4", "#e3d4b0"];
    const porTono = {}; m.parcelas.forEach(p => { const t = tonos[Math.floor(p.tono * tonos.length)]; (porTono[t] = porTono[t] || []).push(camino(p.poly, true)); });
    for (const [t, l] of Object.entries(porTono)) out.push(`<path d="${l.join("")}" fill="${t}" stroke="#c9b98f" stroke-width=".5"/>`);
    if (m.surcos.length) out.push(`<path d="${m.surcos.map(s => camino(s)).join("")}" fill="none" stroke="#b9a57a" stroke-width=".45" stroke-opacity=".7"/>`);

    // Suelo urbano, plaza mayor, plazuelas y suelos de monumentos
    const suelo = m.celdas.filter(c => c.zona === "ciudad" || c.zona === "arrabal" || c.zona === "fuera");
    out.push(`<path d="${suelo.map(c => camino(c.tierra.length >= 3 ? c.tierra : c.poly, true)).join("")}" fill="#e3d6b6" fill-opacity=".55"/>`);
    const empedrados = [];
    if (m.plaza && m.plaza.pavimento && m.plaza.pavimento.length) empedrados.push(camino(m.plaza.pavimento, true));
    m.celdas.forEach(c => { if (c.hueco) empedrados.push(camino(c.hueco, true)); });
    m.monumentos.forEach(mo => { if (mo.suelo && mo.suelo.length >= 3) empedrados.push(camino(mo.suelo, true)); });

    // Río y puentes (ciudades con río): debajo de caminos y calles, que pasan por encima
    if (m.extras && ocupacion()) out.push(ocupacion().svgRio(m), ocupacion().svgPuentes(m));
    // Caminos y calles
    for (const c of m.caminos) {
      if (!c.puntos || c.puntos.length < 2) continue;
      const pts = chaikin(c.puntos, 2, false), w = c.ancho || 5;
      out.push(`<path d="${camino(pts)}" fill="none" stroke="#b8a27c" stroke-width="${w + 2.4}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".55"/><path d="${camino(pts)}" fill="none" stroke="#f3ead2" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`);
    }
    out.push(`<path d="${m.calles.map(s => camino(s)).join("")}" fill="none" stroke="#f5edd6" stroke-width="2.2" stroke-linecap="round"/>`);
    if (empedrados.length) out.push(`<path d="${empedrados.join("")}" fill="url(#${id}empedrado)" stroke="#bfae88" stroke-width=".6"/>`);
    if (m.acantilados.length) out.push(`<path d="${m.acantilados.map(s => camino(s)).join("")}" fill="none" stroke="#6d6252" stroke-width=".9" stroke-linecap="round" stroke-opacity=".75"/>`);
    out.push(`<path d="${costaSuave}" fill="none" stroke="#3c4252" stroke-width="1.6" stroke-linejoin="round"/>`);

    // Vallas, tumbas
    for (const v of m.vallas) {
      if (v.elipse) out.push(`<ellipse cx="${f1(v.elipse[0])}" cy="${f1(v.elipse[1])}" rx="${f1(v.elipse[2])}" ry="${f1(v.elipse[3])}" fill="#e8dbb6" stroke="#8a7452" stroke-width="1.2" stroke-dasharray="3 1.5"/><ellipse cx="${f1(v.elipse[0])}" cy="${f1(v.elipse[1])}" rx="${f1(v.elipse[2] * .55)}" ry="${f1(v.elipse[3] * .18)}" fill="none" stroke="#8a7452" stroke-width=".8"/>`);
      else out.push(`<path d="${camino(v.poly, true)}" fill="#dfdcc0" stroke="#6f6a5c" stroke-width="1" stroke-dasharray="2.5 1.2"/>`);
    }
    if (m.tumbas.length) out.push(`<path d="${m.tumbas.map(([x, y, a]) => { const c = Math.cos(a), s = Math.sin(a); return camino([[-1.2, -2], [1.2, -2], [1.2, 2], [-1.2, 2]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]), true); }).join("")}" fill="#b9b5a7" stroke="#5f5a50" stroke-width=".35"/>`);

    // Recinto real
    if (m.recinto) {
      const Rr = m.recinto, lux = [-0.7071, -0.7071];
      out.push(`<path d="${camino(Rr.ladera, true)}" fill="#1d160e" fill-opacity=".16" transform="translate(7 9)"/>`);
      out.push(`<path d="${camino(Rr.ladera, true)}${camino(Rr.poligono.slice().reverse(), true)}" fill="#d6caa3" fill-rule="evenodd"/>`);
      // sombreado de la ladera: trazos cuesta abajo, más oscuros en la cara que no da al sol
      let claros = "", oscuros = "", roca = "";
      const P = Rr.poligono;
      for (let i = 0; i < P.length; i++) {
        const a = P[i], b = P[(i + 1) % P.length], L = dist(a, b) || 1, nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L;
        const cara = nx * lux[0] + ny * lux[1];
        for (let t = 0; t < L; t += 4.5) {
          const p = [a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L];
          let k = 0; while (k < Rr.separacion * 1.6 && dentro([p[0] + nx * (k + 4), p[1] + ny * (k + 4)], Rr.ladera)) k += 4;
          const largo = Math.min(k, 6 + Math.abs(Math.sin(p[0] * 0.7 + p[1] * 0.3)) * k * 0.55);
          const seg = camino([p, [p[0] + nx * largo, p[1] + ny * largo]]);
          if (cara < 0.15) oscuros += seg; else claros += seg;
          roca += camino([p, [p[0] + nx * (2.5 + Math.abs(Math.sin(t * 1.3)) * 4), p[1] + ny * (2.5 + Math.abs(Math.sin(t * 1.3)) * 4)]]);
        }
      }
      out.push(`<path d="${claros}" stroke="#a89a78" stroke-width=".8" stroke-opacity=".6" fill="none"/><path d="${oscuros}" stroke="#6b5e4a" stroke-width="1" stroke-opacity=".7" fill="none"/>`);
      if (m.rocas && m.rocas.length) out.push(`<path d="${m.rocas.map(([x, y, r, a]) => camino([0, 1, 2, 3, 4].map(k => { const t = a + k * 1.256; return [x + Math.cos(t) * r * (k % 2 ? 0.7 : 1), y + Math.sin(t) * r * (k % 2 ? 0.7 : 1)]; }), true)).join("")}" fill="#a39886" stroke="#5f564a" stroke-width=".6"/>`);
      // la meseta: césped de los jardines
      out.push(`<path d="${camino(P, true)}" fill="#bfc78f"/>`);
      out.push(`<path d="${roca}" stroke="#4f463c" stroke-width="1.6" stroke-linecap="round" fill="none"/>`);
      const J = Rr.jardines;
      if (J.caminos.length) out.push(`<path d="${J.caminos.map(p => camino(p, true)).join("")}" fill="#efe5cc"/>`);
      for (const pa of J.parterres) {
        const col = ["#9cb36c", "#a9bb76", "#93ab66"][pa.tipo];
        out.push(`<path d="${camino(pa.poly, true)}" fill="#efe5cc"/><path d="${camino(pa.borde, true)}" fill="${col}" stroke="#6f8a48" stroke-width=".8"/><path d="${pa.cruz.map(s => camino(s)).join("")}" stroke="#efe5cc" stroke-width="2.6"/><path d="${circ(pa.centro[0], pa.centro[1], 3.6)}" fill="#efe5cc" stroke="#6f8a48" stroke-width=".6"/>`);
        if (pa.tipo === 1) out.push(`<path class="pl-lod2" d="${circ(pa.centro[0], pa.centro[1], 1.8)}" fill="#c56b7a"/>`);
      }
      if (J.estanques.length) out.push(`<path d="${J.estanques.map(p => camino(p, true)).join("")}" fill="#8fb0d6" stroke="#4d6a8f" stroke-width=".9"/>`);
      for (const [x, y, r] of J.fuentes) out.push(`<path d="${circ(x, y, r)}" fill="#dccfb2" stroke="#5f564a" stroke-width="1"/><path d="${circ(x, y, r * .75)}" fill="#8fb0d6"/><path d="${circ(x, y, r * .25)}" fill="#d6cdb9" stroke="#5f564a" stroke-width=".6"/>`);
      // palacio
      const Pa = Rr.palacio;
      if (Pa.patios.length) out.push(`<path d="${Pa.patios.map(p => camino(p, true)).join("")}" fill="url(#${id}empedrado)" stroke="#b5aa96" stroke-width=".6"/>`);
      for (const f of Pa.formas) {
        const fill = f.clase === "torreon" ? "#c8bfb1" : f.clase === "capilla" ? "#e9e1d0" : "#e4dccb";
        out.push(`<path d="${camino(desplazar(f.poly, 2 + f.pisos * .6, 2.4 + f.pisos * .7), true)}" fill="#1d160e" fill-opacity=".28"/><path d="${camino(f.poly, true)}" fill="${fill}" stroke="#3b3742" stroke-width="1.1"/>`);
        if (f.techo === "aguja") { const c = centroide(f.poly); out.push(`<path d="${f.poly.map(q => camino([q, c])).join("")}" stroke="#3b3742" stroke-width=".7" stroke-opacity=".7"/><path d="${circ(c[0], c[1], 2.2)}" fill="#5b5563"/>`); }
        else out.push(`<path class="pl-lod2" d="${tejado(f.poly, f.techo)}" fill="none" stroke="#3b3742" stroke-width=".6" stroke-opacity=".6"/><g class="pl-lod2"><path d="${faldonSombra(f.poly)}" fill="#2a2015" fill-opacity=".12"/></g>`);
      }
      out.push(`<g>${Pa.torres.map(([x, y, r, pisos]) => `<path d="${circ(x + 1.5 + pisos * .45, y + 2 + pisos * .5, r)}" fill="#1d160e" fill-opacity=".28"/><path d="${circ(x, y, r)}" fill="#a8a094" stroke="#2f2b33" stroke-width="1"/><path d="${[0, 1, 2, 3, 4, 5, 6, 7].map(k => camino([[x, y], [x + Math.cos(k * .785) * r, y + Math.sin(k * .785) * r]])).join("")}" stroke="#2f2b33" stroke-width=".5" stroke-opacity=".6"/><path d="${circ(x, y, r * .22)}" fill="#4a4552"/>`).join("")}</g>`);
      // rampa de subida con peldaños
      if (Rr.rampa.length) out.push(`<path d="${camino(Rr.rampa)}" fill="none" stroke="#8c7a5e" stroke-width="11" stroke-linejoin="round" stroke-linecap="round"/><path d="${camino(Rr.rampa)}" fill="none" stroke="#efe5cc" stroke-width="8.5" stroke-linejoin="round" stroke-linecap="round"/><path class="pl-lod2" d="${camino(Rr.rampa)}" fill="none" stroke="#b9a77f" stroke-width="7" stroke-dasharray=".7 2.4"/>`);
      // muralla del recinto
      out.push(`<path d="${camino(P, true)}" fill="none" stroke="#2f2b33" stroke-width="9" stroke-opacity=".3" stroke-linejoin="round" transform="translate(1.6 2)"/><path d="${camino(P, true)}" fill="none" stroke="#4a4552" stroke-width="8" stroke-linejoin="round"/><path d="${camino(P, true)}" fill="none" stroke="#b3aba1" stroke-width="2.4" stroke-dasharray="3.2 2.2" stroke-linejoin="round"/>`);
      out.push(`<g fill="#5b5563" stroke="#2f2b33" stroke-width="1">${Rr.torresMuro.map(([x, y]) => `<path d="${circ(x, y, 7.2)}"/>`).join("")}</g>`);
      for (const pu of Rr.puertas) {
        const c = Math.cos(pu.ang), s = Math.sin(pu.ang), x = pu.p[0], y = pu.p[1], k = pu.principal ? 1.35 : 0.9, R2 = (u, v) => [x + (u * c - v * s) * k, y + (u * s + v * c) * k];
        out.push(`<path d="${camino([R2(-16, -9), R2(-6, -9), R2(-6, 9), R2(-16, 9)], true)}${camino([R2(6, -9), R2(16, -9), R2(16, 9), R2(6, 9)], true)}" fill="#5b5563" stroke="#2f2b33" stroke-width="1"/><path d="${camino([R2(-6, -5), R2(6, -5), R2(6, 5), R2(-6, 5)], true)}" fill="#7a5a3a" stroke="#2f2b33" stroke-width=".8"/>`);
      }
    }

    // Árboles
    const copas = m.copas;
    out.push(`<path d="${copas.map(([x, y, r]) => circ(x + r * .3, y + r * .35, r)).join("")}" fill="#3b4a2c" fill-opacity=".25"/>`);
    out.push(`<path d="${copas.filter(c => c[3] === 0).map(([x, y, r]) => circ(x, y, r)).join("")}" fill="#93a46a" stroke="#4d5a35" stroke-width=".6"/>`);
    out.push(`<path d="${copas.filter(c => c[3] === 1).map(([x, y, r]) => circ(x, y, r * .9)).join("")}" fill="#7e9364" stroke="#43502f" stroke-width=".6"/>`);
    out.push(`<path d="${copas.filter(c => c[3] === 2).map(([x, y, r]) => circ(x, y, r)).join("")}" fill="#a2b27a" stroke="#56633c" stroke-width=".5"/>`);
    out.push(`<path d="${copas.filter(c => c[3] === 3).map(([x, y, r]) => circ(x, y, r)).join("")}" fill="#5f7a45" stroke="#34452a" stroke-width=".5"/>`);
    out.push(`<path d="${copas.map(([x, y, r]) => circ(x - r * .3, y - r * .3, r * .35)).join("")}" fill="#fff" fill-opacity=".18"/>`);

    // Edificios: sombra (según altura), cuerpo por color, patios y tejados
    const vivos = m.edificios.filter(e => e.clase !== "ruina");
    const porAltura = {}; vivos.forEach(e => { const k = Math.min(4, e.altura || 1); (porAltura[k] = porAltura[k] || []).push(e); });
    for (const [k, l] of Object.entries(porAltura)) out.push(`<path d="${l.map(e => camino(desplazar(e.poly, 0.6 + k * 0.45, 0.8 + k * 0.5), true)).join("")}" fill="#3a2f22" fill-opacity="${(0.16 + k * 0.025).toFixed(3)}"/>`);
    const porColor = {}; vivos.forEach(e => { (porColor[e.color] = porColor[e.color] || []).push(e); });
    for (const [col, l] of Object.entries(porColor)) {
      const piedra = l[0].piedra;
      out.push(`<path d="${l.map(e => camino(e.poly, true)).join("")}" fill="${col}" stroke="${aclarar(col, -95)}" stroke-width="${piedra ? .7 : .55}"/>`);
    }
    const ruinas = m.edificios.filter(e => e.clase === "ruina");
    if (ruinas.length) out.push(`<path d="${ruinas.map(e => camino(e.poly, true)).join("")}" fill="none" stroke="#8a7a62" stroke-width=".7" stroke-dasharray="2 1.4"/>`);
    const patios = vivos.filter(e => e.patio);
    if (patios.length) out.push(`<path d="${patios.map(e => camino(e.patio, true)).join("")}" fill="#ece3cb" stroke="#8c7a5e" stroke-width=".5"/>`);
    const musgo = vivos.filter(e => e.musgo);
    if (musgo.length) out.push(`<path d="${musgo.map(e => camino(e.poly, true)).join("")}" fill="#7f8f5a" fill-opacity=".18"/>`);
    // azoteas: más claras y con pretil
    const azoteas = vivos.filter(e => e.techo === "azotea");
    if (azoteas.length) out.push(`<path d="${azoteas.map(e => camino(e.poly, true)).join("")}" fill="#efe4c8" fill-opacity=".55"/><g class="pl-lod2"><path d="${azoteas.map(e => { const q = encogerSeguro(orientar(e.poly), 1.3); return q.length >= 3 ? camino(q, true) : ""; }).join("")}" fill="none" stroke="#8c7a5e" stroke-width=".45" stroke-opacity=".8"/></g>`);
    // faldones en sombra y cumbreras (nivel de detalle medio)
    out.push(`<g class="pl-lod2"><path d="${vivos.map(e => faldonSombra(e.poly)).join("")}" fill="#2a2015" fill-opacity=".13"/></g>`);
    out.push(`<g class="pl-lod2"><path d="${vivos.map(e => tejado(e.poly, e.techo)).join("")}" fill="none" stroke="#5e4f3c" stroke-width=".42" stroke-opacity=".55"/></g>`);
    // toldos del mercado
    if (m.toldos.length) out.push(`<g class="pl-lod2">${m.toldos.map(([a, b, r]) => { const col = ["#b8503d", "#d2a24a", "#4f7a8c", "#7d5a8c"][Math.floor(r * 4)]; const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, t = 0.12, a2 = [a[0] + dx * t, a[1] + dy * t], b2 = [b[0] - dx * t, b[1] - dy * t], nx = -dy / L * 2.4, ny = dx / L * 2.4; return `<path d="${camino([a2, b2, [b2[0] + nx, b2[1] + ny], [a2[0] + nx, a2[1] + ny]], true)}" fill="${col}" stroke="#4a3428" stroke-width=".35" stroke-dasharray="1.2 .8"/>`; }).join("")}</g>`);
    // chimeneas y humo (de cerca)
    if (m.chimeneas.length) out.push(`<path d="${m.chimeneas.map(([x, y]) => camino([[x - .9, y - .9], [x + .9, y - .9], [x + .9, y + .9], [x - .9, y + .9]], true)).join("")}" fill="#7d7066" stroke="#3a302a" stroke-width=".3"/><g class="pl-lod3"><path d="${m.chimeneas.map(([x, y]) => circ(x + 2.5, y - 3, 1.6) + circ(x + 4.5, y - 6, 2.1)).join("")}" fill="#8f8a86" fill-opacity=".35"/></g>`);
    // farolillos del barrio rojo
    const farol = vivos.filter(e => e.farolillo);
    if (farol.length) out.push(`<path d="${farol.map(e => { const c = centroide(e.poly); return circ(c[0], c[1], 1.15); }).join("")}" fill="#c7332b"/>`);
    // redes tendidas
    if (m.redes.length) out.push(`<g class="pl-lod2" stroke="#7a6a52" stroke-width=".4" fill="none">${m.redes.map(([x, y, a]) => { const c = Math.cos(a), s = Math.sin(a); let d = ""; for (let k = -3; k <= 3; k++) d += camino([[x + (k * 1.6) * c - 4 * s, y + (k * 1.6) * s + 4 * c], [x + (k * 1.6) * c + 4 * s, y + (k * 1.6) * s - 4 * c]]); return `<path d="${d}${camino([[x - 5 * c, y - 5 * s], [x + 5 * c, y + 5 * s]])}"/>`; }).join("")}</g>`);

    // Especiales (capilla, establo)
    for (const e of m.especiales) out.push(`<path d="${camino(desplazar(e.poly, 1.3, 1.5), true)}" fill="#2b241c" fill-opacity=".25"/><path d="${camino(e.poly, true)}" fill="#cfc7b5" stroke="#4d4640" stroke-width=".9"/>`);

    // Monumentos
    const COLM = { aljibe: ["#cfc6b2", "#4d4640"], rejilla: ["#7f97b8", "#3f4656"], templo: ["#d8d0bf", "#3f3a36"], torre: ["#a8a094", "#2f2b33"], cuartel: ["#bfb5a3", "#3f3a36"], mercado: ["#c99a6c", "#4a3428"], puesto: ["#c9643f", "#4a3428"], noble: ["#e0cfac", "#4a3e30"], almacen: ["#b9a17e", "#4a3e30"], muro: ["#8f877c", "#2f2b33"], edificio: ["#cdb995", "#5e4f3c"], monumento: ["#d8d0bf", "#3f3a36"] };
    for (const mo of m.monumentos) {
      for (const f of mo.formas || []) {
        const [fill, stroke] = COLM[f.clase] || COLM.monumento;
        out.push(`<path d="${camino(desplazar(f.poly, 1.2 + (f.altura || 2) * .5, 1.4 + (f.altura || 2) * .55), true)}" fill="#2b241c" fill-opacity=".27"/><path d="${camino(f.poly, true)}" fill="${fill}" stroke="${stroke}" stroke-width="1"/>`);
        if (f.patio) out.push(`<path d="${camino(f.patio, true)}" fill="#ece3cb" stroke="${stroke}" stroke-width=".7"/>`);
        if (f.techo === "dos-aguas" || f.techo === "cuatro-aguas") out.push(`<path class="pl-lod2" d="${tejado(f.poly, f.techo)}" fill="none" stroke="${stroke}" stroke-width=".55" stroke-opacity=".6"/>`);
        if (f.techo === "aguja") { const c = centroide(f.poly); out.push(`<path d="${f.poly.map(q => camino([q, c])).join("")}" stroke="${stroke}" stroke-width=".5" stroke-opacity=".7"/>`); }
        if (f.techo === "faro") { const c = centroide(f.poly); out.push(`<path d="${circ(c[0], c[1], 3.4)}" fill="#f2d27a" stroke="#6b4a1c" stroke-width=".6"/><g class="pl-lod2" stroke="#f2d27a" stroke-opacity=".55" stroke-width="1.2" stroke-linecap="round"><path d="M${f1(c[0] + 10)} ${f1(c[1] - 3)}l14 -5M${f1(c[0] + 10)} ${f1(c[1] + 3)}l14 5"/></g>`); }
      }
      const x = mo.extras || {};
      if (x.arboles && x.arboles.length) out.push(`<path d="${x.arboles.map(([a, b, r]) => circ(a + r * .3, b + r * .35, r)).join("")}" fill="#3b4a2c" fill-opacity=".25"/><path d="${x.arboles.map(([a, b, r]) => circ(a, b, r)).join("")}" fill="#8fa266" stroke="#4d5a35" stroke-width=".55"/>`);
      for (const [a, b, r] of x.estatuas || []) out.push(`<path d="${camino([[a - r * 1.4, b - r * 1.4], [a + r * 1.4, b - r * 1.4], [a + r * 1.4, b + r * 1.4], [a - r * 1.4, b + r * 1.4]], true)}" fill="#d6cdb9" stroke="#4d4640" stroke-width=".7"/><path d="${circ(a, b, r * .7)}" fill="#a39b8d" stroke="#3f3a36" stroke-width=".7"/>`);
      if (x.postes && x.postes.length) out.push(`<g class="pl-lod2">${x.postes.map(([a, b]) => `<circle cx="${f1(a)}" cy="${f1(b)}" r=".9" fill="#4a4040"/><path d="M${f1(a)} ${f1(b)}l4 -1.2v3l-4 -.6Z" fill="#8a2f2a"/>`).join("")}</g>`);
      for (const [a, b] of x.pozos || []) out.push(`<path d="${circ(a, b, 3.2)}" fill="#a9c1e2" stroke="#4d5568" stroke-width=".8"/>`);
    }

    // Plaza mayor: puestos y fuente
    if (m.puestos.length) {
      const cols = ["#c9643f", "#d2a24a", "#4f7a8c", "#a5704a"];
      for (let k = 0; k < 4; k++) { const l = m.puestos.filter(p => p[4] === k); if (l.length) out.push(`<path d="${l.map(([x, y, r, a]) => { const c = Math.cos(a), s = Math.sin(a); return camino([[-r, -r * .7], [r, -r * .7], [r, r * .7], [-r, r * .7]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]), true); }).join("")}" fill="${cols[k]}" stroke="#4a3428" stroke-width=".4"/>`); }
    }
    if (m.plaza && m.plaza.fuente) out.push(`<path d="${circ(m.plaza.fuente[0], m.plaza.fuente[1], 7)}" fill="#cfc4ab" stroke="#4d5568" stroke-width="1"/><path d="${circ(m.plaza.fuente[0], m.plaza.fuente[1], 5)}" fill="#a9c1e2"/><path d="${circ(m.plaza.fuente[0], m.plaza.fuente[1], 1.6)}" fill="#4d5568"/>`);
    // pozos en plazuelas
    const pozos = m.celdas.filter(c => c.hueco).map(c => centroide(c.hueco));
    if (pozos.length) out.push(`<path d="${pozos.map(([x, y]) => camino([[x - 3.4, y - 3.4], [x + 3.4, y - 3.4], [x + 3.4, y + 3.4], [x - 3.4, y + 3.4]], true)).join("")}" fill="#cfc4ab" stroke="#4d5568" stroke-width=".7"/><path d="${pozos.map(([x, y]) => camino([[x - 2, y - 2], [x + 2, y - 2], [x + 2, y + 2], [x - 2, y + 2]], true)).join("")}" fill="#7f97b8"/><g class="pl-lod2"><path d="${pozos.map(([x, y]) => camino([[x - 2, y], [x + 2, y]]) + camino([[x, y - 2], [x, y + 2]])).join("")}" stroke="#4d5568" stroke-width=".5"/></g>`);

    // Soportales (columnas) en las calles principales
    if (m.soportales && m.soportales.length) out.push(`<g class="pl-lod2"><path d="${m.soportales.map(t => camino(t)).join("")}" fill="none" stroke="#7b6a52" stroke-width="1.3" stroke-dasharray="1.2 3.2" stroke-linecap="round"/></g>`);
    // Muelles, barcos y grúas
    if (m.muelles.length) out.push(`<path d="${m.muelles.map(p => camino(p, true)).join("")}" fill="#b69a72" stroke="#4f4130" stroke-width=".6"/>`);
    for (const [x, y, a, k] of m.barcos) {
      const c = Math.cos(a), s = Math.sin(a), T = ([u, v]) => [x + (u * c - v * s) * k, y + (u * s + v * c) * k];
      out.push(`<path d="${camino([[-1.5, 6], [-1.5, 8.5], [1.5, 8.5], [1.5, 6]].map(([u, v]) => T([u, v + 1.5])), true)}" fill="#1f2a3c" fill-opacity=".2"/><path d="${camino([[-10, 0], [-6.5, -3], [6, -3], [11, 0], [6, 3], [-6.5, 3]].map(T), true)}" fill="#8d6c4a" stroke="#3e2f20" stroke-width=".5"/><path d="${camino([[-2, -4.2], [-2, 4.2]].map(T))}" stroke="#f3ecd9" stroke-width="2.3" stroke-linecap="round"/><path class="pl-lod2" d="${camino([[4, -3.2], [4, 3.2]].map(T))}" stroke="#f3ecd9" stroke-width="1.5" stroke-linecap="round"/>`);
    }
    if (m.gruas.length) out.push(`<g class="pl-lod2" stroke="#4f4130" stroke-width="1" stroke-linecap="round">${m.gruas.map(([x, y, a]) => `<path d="M${f1(x)} ${f1(y)}l${f1(Math.cos(a) * 9)} ${f1(Math.sin(a) * 9)}"/><circle cx="${f1(x)}" cy="${f1(y)}" r="1.8" fill="#6b5a44"/>`).join("")}</g>`);

    // Carretas (de cerca)
    if (m.carretas.length) out.push(`<g class="pl-lod3">${m.carretas.map(([x, y, a]) => { const c = Math.cos(a), s = Math.sin(a), R = (u, v) => [x + u * c - v * s, y + u * s + v * c]; return `<path d="${camino([R(-2.6, -1.4), R(2.6, -1.4), R(2.6, 1.4), R(-2.6, 1.4)], true)}" fill="#8a6a46" stroke="#3e2f20" stroke-width=".35"/><path d="${camino([R(2.6, 0), R(5.4, 0)])}" stroke="#3e2f20" stroke-width=".4"/>`; }).join("")}</g>`);

    // Decoración de la ocupación: escombros, fosas, hogueras, tótems, jaulas, horcas, controles y estandartes
    if (m.extras && ocupacion()) out.push(ocupacion().svgDecorados(m));
    // Muralla vieja
    if (m.murallaVieja.length) {
      out.push(`<path d="${m.murallaVieja.map(t => camino(t)).join("")}" fill="none" stroke="#8a8174" stroke-width="3.4" stroke-linecap="butt" stroke-linejoin="round" stroke-dasharray="7 2.2 3 1.6"/>`);
      out.push(`<g fill="#a1998d" stroke="#5a544c" stroke-width=".7">${m.torresViejas.map(([x, y]) => `<path d="${circ(x, y, 3.4)}"/>`).join("")}</g>`);
    }
    // Muralla exterior
    out.push(`<path d="${m.muralla.map(t => camino(t)).join("")}" fill="none" stroke="#2f2b33" stroke-width="5.8" stroke-linejoin="round" stroke-linecap="round" stroke-opacity=".35" transform="translate(1.2 1.4)"/>`);
    out.push(`<path d="${m.muralla.map(t => camino(t)).join("")}" fill="none" stroke="#4a4552" stroke-width="5.2" stroke-linejoin="round" stroke-linecap="round"/><path d="${m.muralla.map(t => camino(t)).join("")}" fill="none" stroke="#a49c94" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="3 2"/>`);
    out.push(`<g fill="#5b5563" stroke="#2f2b33" stroke-width=".9">${m.torres.map(([x, y]) => `<path d="${circ(x, y, 4.6)}"/>`).join("")}</g>`);
    for (const [x, y, a] of m.puertas) { const c = Math.cos(a), s = Math.sin(a), R = (u, v) => [x + u * c - v * s, y + u * s + v * c]; out.push(`<path d="${camino([R(-10, -5), R(-3.4, -5), R(-3.4, 5), R(-10, 5)], true)}${camino([R(3.4, -5), R(10, -5), R(10, 5), R(3.4, 5)], true)}" fill="#5b5563" stroke="#2f2b33" stroke-width=".9"/>`); }
    for (const [x, y, a] of m.tapiadas) { const c = Math.cos(a), s = Math.sin(a), R = (u, v) => [x + u * c - v * s, y + u * s + v * c]; out.push(`<path d="${camino([R(-11, -6), R(11, -6), R(11, 6), R(-11, 6)], true)}" fill="#6b6472" stroke="#2f2b33" stroke-width="1"/><path d="${camino([R(-4, -4), R(4, 4)])}${camino([R(-4, 4), R(4, -4)])}" stroke="#c9c1b4" stroke-width="1.3"/>`); }
    if (m.brecha) out.push(`<g transform="translate(${f1(m.brecha[0])} ${f1(m.brecha[1])})"><path d="M-8 -3l3 -2l2 2l3 -3l4 3l-2 4l-4 1l-3 -2l-3 2z" fill="#a49c94" stroke="#4a4552" stroke-width=".7"/><path d="M-4 4l1 2M3 5l2 1M-9 1l-2 1" stroke="#4a4552" stroke-width=".7"/></g>`);

    // Castillo
    if (m.fortaleza && m.fortaleza.recinto.length >= 3) {

      const F = m.fortaleza;
      out.push(`<path d="${camino(F.recinto, true)}" fill="#ddd4c0" stroke="#3b3742" stroke-width="4.4" stroke-linejoin="round"/><path d="${camino(F.recinto, true)}" fill="none" stroke="#9e958c" stroke-width="1.2" stroke-dasharray="2.5 2"/>`);
      if (F.patio && F.patio.length >= 3) out.push(`<path d="${camino(F.patio, true)}" fill="url(#${id}empedrado)" stroke="#b5aa96" stroke-width=".6"/>`);
      out.push(`<g fill="#5b5563" stroke="#2f2b33" stroke-width=".9">${F.torres.map(([x, y]) => `<path d="${circ(x, y, 5.8)}"/>`).join("")}</g>`);
      for (const p of [F.torreon].concat(F.alas)) out.push(`<path d="${camino(desplazar(p, 2, 2.4), true)}" fill="#1f1a15" fill-opacity=".3"/><path d="${camino(p, true)}" fill="#b4ab9e" stroke="#3b3742" stroke-width="1"/><path class="pl-lod2" d="${tejado(p, "cuatro-aguas")}" fill="none" stroke="#3b3742" stroke-width=".5" stroke-opacity=".55"/>`);
      out.push(`<path d="${circ(F.torreon[0][0], F.torreon[0][1], 4.4) + circ(F.torreon[2][0], F.torreon[2][1], 4.4)}" fill="#8f8679" stroke="#3b3742" stroke-width=".9"/><path d="${circ(F.atalaya[0], F.atalaya[1], 6.5)}" fill="#8f8679" stroke="#3b3742" stroke-width="1.1"/><path d="${circ(F.atalaya[0], F.atalaya[1], 2.4)}" fill="#5b5563"/>`);
    }
    for (const i of m.islas) if (i.torre) out.push(`<path d="${circ(i.centro[0] + 1.5, i.centro[1] + 2, 9)}" fill="#1f1a15" fill-opacity=".3"/><path d="${circ(i.centro[0], i.centro[1], 9)}" fill="#9e968b" stroke="#2f2b33" stroke-width="1.2"/><path d="${circ(i.centro[0], i.centro[1], 4)}" fill="#5b5563" stroke="#2f2b33" stroke-width=".8"/>`);

    return out.join("\n");
  }

  /* Datos para la futura maqueta 3D: planta, alturas (en pisos) y tipo de tejado de cada construcción */
  function maqueta(m) {
    return {
      ancho: m.plan.ancho, alto: m.plan.alto,
      edificios: m.edificios.map(e => ({ id: e.id, planta: e.poly, pisos: e.altura, tejado: e.techo, color: e.color, barrio: e.barrio, patio: e.patio || null })),
      monumentos: m.monumentos.map(mo => ({ id: mo.id, tipo: mo.tipo, piezas: (mo.formas || []).map(f => ({ planta: f.poly, pisos: f.altura, tejado: f.techo, clase: f.clase })) })),
      muralla: m.muralla, torres: m.torres, puertas: m.puertas, castillo: m.fortaleza, recinto: m.recinto
    };
  }

  const API = { generar, svg, maqueta, util: { centroide, area, dist, chaikin, suave, camino, esc, costaY, dentro, distBorde, alturaRecinto } };
  if (typeof module === "object" && module.exports) module.exports = API; else raiz.PlanoGenerador = API;
})(typeof window !== "undefined" ? window : globalThis);
