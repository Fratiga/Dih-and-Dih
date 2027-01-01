/* =============================================================================
   LA FRACTURA: generación del mapa. Todo sale de una semilla, así que la misma semilla da el mismo
   mapa. El mapa es un trozo de mundo con silueta irregular: fuera queda el vacío (se pinta como mar
   o abismo). Los terrenos se agrupan en biomas y cada ciudad, fortaleza y el Núcleo tienen su
   provincia alrededor (las regiones).
   De 2 a 8 bandos. Con 2 el mapa es simétrico por giro de 180 grados y con 4, de 90. Con otro número
   no hay simetría exacta: cada bando recibe la misma zona de salida y los mismos sitios a distancias
   parecidas.
   La forma (opciones.forma) decide cómo se reparten la tierra y el agua: continente, lagos, ríos,
   continentes, archipiélago, mar interior, sierras, cráter, valles, penínsulas o marismas. El agua ("agua") se navega; el vacío de fuera, no.
============================================================================= */
(function (raiz) {
  const D = raiz.FRACTURA_DATOS || (typeof require !== "undefined" ? require("./fractura-datos.js") : null);
  const S = raiz.FracturaSoldados || (typeof require !== "undefined" ? require("./fractura-soldados.js") : null);
  const { TERRENOS, TIPOS_FRACTURA, FRAGMENTOS } = D;
  const { rnd, ent } = S;

  // Tamaño del mapa según el número de bandos
  const TAMANOS = { 2: [17, 13], 3: [19, 17], 4: [19, 19], 5: [23, 21], 6: [25, 21], 7: [27, 23], 8: [27, 25] };
  const ANCHO = 17, ALTO = 13;
  /* Tamaños de mapa: la distancia que se busca entre dos capitales vecinas. «Pequeño» es el mapa apretado de antes */
  const TAMANO_MAPA = {
    pequeno: { nombre: "Pequeño", sep: 0, turnos: 0, extra: 0 },
    normal: { nombre: "Normal", sep: 12, turnos: 6, extra: 0 },
    grande: { nombre: "Grande", sep: 15, turnos: 12, extra: 1 },
    enorme: { nombre: "Enorme", sep: 18, turnos: 18, extra: 1 }
  };
  const impar = n => (n % 2 ? n : n + 1);
  /* Ancho y alto del mapa según los bandos, el tamaño pedido y si hay mar */
  function medidas(N, tamano, maritimo) {
    N = Math.max(2, Math.min(8, N || 2));
    const t = TAMANO_MAPA[tamano] || TAMANO_MAPA.normal, base = TAMANOS[N];
    let w = base[0], h = base[1];
    if (t.sep) {
      // Capitales en una elipse: la cuerda entre dos vecinas debe medir sep
      const R = N === 2 ? t.sep * 0.62 : t.sep / (2 * Math.sin(Math.PI / N));
      const w2 = Math.round((2 * R) / 0.74) + 2;
      w = Math.max(w, impar(w2));
      h = N === 4 ? w : Math.max(h, impar(Math.round(w * base[1] / base[0])));
    }
    const m = maritimo ? 4 : 0;
    return { w: Math.min(61, w + m), h: Math.min(61, h + m) };
  }
  const turnosDe = (N, maritimo, tamano) => 35 + 5 * (N - 2) + (maritimo ? 10 : 0) + (TAMANO_MAPA[tamano] || TAMANO_MAPA.normal).turnos;
  const dist = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  const espejo = (x, y, w, h) => ({ x: w - 1 - x, y: h - 1 - y });
  const pasable = c => TERRENOS[c.t].mov > 0;

  function barajar(r, lista) {
    const a = lista.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = ent(r, i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function pesoElegir(r, pesos) {
    let total = 0;
    Object.keys(pesos).forEach(k => { total += pesos[k]; });
    let v = rnd(r) * total;
    for (const k of Object.keys(pesos)) { v -= pesos[k]; if (v < 0) return k; }
    return Object.keys(pesos)[0];
  }

  /* Ruido suave y repetible: valores al azar en una rejilla, interpolados */
  function hacerRuido(semilla) {
    const h = (x, y) => { let n = (x * 374761393 + y * 668265263 + semilla * 1442695041) | 0; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
    const sua = t => t * t * (3 - 2 * t);
    return (x, y) => {
      const x0 = Math.floor(x), y0 = Math.floor(y), fx = sua(x - x0), fy = sua(y - y0);
      const a = h(x0, y0), b = h(x0 + 1, y0), c = h(x0, y0 + 1), d = h(x0 + 1, y0 + 1);
      return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
    };
  }

  function conectado(casillas, w, h, a, b, pasa) {
    pasa = pasa || pasable;
    const visto = new Set([`${a.x},${a.y}`]);
    const cola = [a];
    while (cola.length) {
      const p = cola.shift();
      if (p.x === b.x && p.y === b.y) return true;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const x = p.x + dx, y = p.y + dy;
        if (x < 0 || y < 0 || x >= w || y >= h || visto.has(`${x},${y}`) || !pasa(casillas[y][x])) continue;
        visto.add(`${x},${y}`);
        cola.push({ x, y });
      }
    }
    return false;
  }

  function generarMapa(semilla, tipoId, opciones) {
    opciones = opciones || {};
    const tipo = TIPOS_FRACTURA[tipoId] || TIPOS_FRACTURA.reinos;
    const N = Math.max(2, Math.min(8, opciones.bandos || 2));
    // El Horizonte Roto no tiene mar: son fragmentos flotando en el vacío, sea cual sea la forma pedida
    const sinMar = tipoId === "horizonte";
    const forma = !sinMar && D.FORMAS_MAPA[opciones.forma] ? opciones.forma : "continente";
    const maritimo = !!D.FORMAS_MAPA[forma].maritimo;
    const tam = TAMANO_MAPA[opciones.tamano] ? opciones.tamano : "normal";
    const { w, h } = medidas(N, tam, maritimo);
    const sim = N === 2 ? 2 : N === 4 ? 4 : 1;
    const r = { s: (semilla >>> 0) || 1 };
    const cx = (w - 1) / 2, cy = (h - 1) / 2;
    const dentro = (x, y) => x >= 0 && y >= 0 && x < w && y < h;

    /* Las casillas que deben ser iguales por la simetría del mapa */
    const orbita = (x, y) => {
      if (sim === 2) { const m = espejo(x, y, w, h); return m.x === x && m.y === y ? [{ x, y }] : [{ x, y }, m]; }
      if (sim === 4) {
        const out = [{ x, y }];
        let p = { x, y };
        for (let i = 0; i < 3; i++) { p = { x: w - 1 - p.y, y: p.x }; if (!out.some(o => o.x === p.x && o.y === p.y)) out.push(p); }
        return out;
      }
      return [{ x, y }];
    };
    const canonica = (x, y) => orbita(x, y).reduce((m, p) => (p.y < m.y || (p.y === m.y && p.x < m.x) ? p : m));

    // --- Capitales: repartidas alrededor del centro ---
    const capitales = [];
    const angulo0 = N === 2 ? -Math.PI * 0.8 : -Math.PI / 2 - Math.PI / N;
    const capEn = k => {
      const a = angulo0 + (2 * Math.PI * k) / N;
      return { x: Math.max(1, Math.min(w - 2, Math.round(cx + Math.cos(a) * (w / 2) * 0.74))), y: Math.max(1, Math.min(h - 2, Math.round(cy + Math.sin(a) * (h / 2) * 0.72))) };
    };
    if (sim === 1) for (let k = 0; k < N; k++) capitales.push(capEn(k));
    else {
      // Con simetría, las demás capitales son la imagen de la primera, en el orden del giro
      let p = capEn(0);
      capitales.push(p);
      for (let k = 1; k < N; k++) { p = sim === 2 ? espejo(p.x, p.y, w, h) : { x: w - 1 - p.y, y: p.x }; capitales.push(p); }
    }
    const centro = { x: Math.round(cx), y: Math.round(cy) };

    // --- Rayos del mapa: del centro hacia cada capital y hacia el medio entre dos capitales vecinas. Las formas con relieve
    //     (sierras, cráter, valles, penínsulas) se trazan sobre ellos. Todo sale de las capitales, así que respeta la simetría.
    const capV = capitales.map(p => ({ x: p.x - cx, y: p.y - cy }));
    const angN = v => Math.atan2(v.y / (h / 2), v.x / (w / 2));
    const ordenCap = capV.map(v => angN(v)).sort((p, q) => p - q);
    const medV = ordenCap.map((a1, i) => { let a2 = ordenCap[(i + 1) % ordenCap.length]; if (a2 <= a1) a2 += 2 * Math.PI; const b = (a1 + a2) / 2; return { x: Math.cos(b) * w / 2, y: Math.sin(b) * h / 2 }; });
    /* t: lo que avanza la casilla a lo largo del rayo, p: lo que se aparta de él (en casillas), L: lo que mide el rayo */
    const rayo = (c, v) => { const L = Math.hypot(v.x, v.y) || 1, ux = v.x / L, uy = v.y / L, px = c.x - cx, py = c.y - cy; return { t: px * ux + py * uy, p: py * ux - px * uy, L }; };
    // --- Silueta: qué es tierra, qué es agua navegable y qué queda fuera ---
    const rForma = hacerRuido(ent(r, 1e6)), rHueco = hacerRuido(ent(r, 1e6)), rIsla = hacerRuido(ent(r, 1e6));
    const casillas = [];
    for (let y = 0; y < h; y++) { casillas.push([]); for (let x = 0; x < w; x++) casillas[y].push({ t: "vacio", region: -1, est: null, objetos: [] }); }
    const poner = (x, y, cambios) => orbita(x, y).forEach(p => Object.assign(casillas[p.y][p.x], cambios));
    const formaDe = (x, y) => {
      const c = canonica(x, y);
      const dx = (c.x - cx) / (w / 2), dy = (c.y - cy) / (h / 2);
      const rr = Math.sqrt(dx * dx + dy * dy);
      let lim = 0.9 + (rForma(c.x * 0.3, c.y * 0.3) - 0.5) * 0.5;
      if (c.x === 0 || c.y === 0 || c.x === w - 1 || c.y === h - 1) lim -= 0.12;
      const dc = dist(c, centro);
      const dcap = capitales.reduce((m, p) => Math.min(m, dist(p, c)), 99);
      if (forma === "continentes") {
        if (rr >= lim + 0.05) return "vacio";
        if (dc <= 1) return "tierra";                 // la isla del Núcleo
        if (dc <= 3) return "agua";
        let d1 = 1e9, d2 = 1e9;
        capitales.forEach(p => { const d = Math.hypot(c.x - p.x, c.y - p.y); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; });
        if (d2 - d1 < 1.7 + rHueco(c.x * 0.4, c.y * 0.4) * 1.5) return "agua";   // el brazo de mar entre dos tierras
        return rr < lim ? "tierra" : "agua";
      }
      if (forma === "archipielago") {
        if (rr >= lim + 0.08) return "vacio";
        if (dc <= 1 || dcap <= 2) return "tierra";
        // Entre la isla de un bando y la del vecino siempre hay un canal
        let d1 = 1e9, d2 = 1e9;
        capitales.forEach(p => { const d = Math.hypot(c.x - p.x, c.y - p.y); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; });
        if (d2 - d1 < 1.5) return "agua";
        const v = rIsla(c.x * 0.46 + 2.3, c.y * 0.46) * 0.66 + rHueco(c.x * 1.05, c.y * 1.05) * 0.34 + Math.max(0, 0.2 - dcap * 0.04);
        return v > 0.58 ? "tierra" : "agua";
      }
      if (forma === "mar_interior") {
        if (rr >= lim + 0.04) return "vacio";
        if (dc <= 1) return "tierra";
        if (rr < 0.4 + (rHueco(c.x * 0.4, c.y * 0.4) - 0.5) * 0.16 || dc <= 3) return "agua";
        return "tierra";
      }
      if (forma === "peninsulas") {
        // Un centro de tierra y un brazo hacia cada capital, que se ensancha al llegar; entre los brazos, agua
        if (rr >= lim + 0.05) return "vacio";
        const Rh = Math.max(2.6, Math.min(w, h) * 0.17);
        if (Math.hypot(c.x - cx, c.y - cy) < Rh + (rHueco(c.x * 0.5, c.y * 0.5) - 0.5) * 1.6 || dcap <= 2) return "tierra";
        for (const v of capV) {
          const q = rayo(c, v);
          if (q.t > 0 && q.t < q.L + 2.5 && Math.abs(q.p) < 1.5 + Math.min(1, q.t / q.L) * 1.6 + (rHueco(c.x * 0.6 + 4, c.y * 0.6) - 0.5) * 1.3) return "tierra";
        }
        return "agua";
      }
      if (forma === "marismas") {
        // Charcas y canales por todas partes: se rodean o se cruzan por los vados
        if (rr >= lim + 0.05) return "vacio";
        if (dc <= 2 || dcap <= 2) return "tierra";
        const v = rIsla(c.x * 0.75 + 3.3, c.y * 0.75) * 0.62 + rHueco(c.x * 1.5, c.y * 1.5) * 0.38;
        return v > 0.565 ? "agua" : "tierra";
      }
      if (tipo.vacio && rr > 0.2 && rHueco(c.x * 0.45 + 9, c.y * 0.45) < tipo.vacio / 100 * 0.9) return "vacio";
      if (forma === "lagos") {
        if (rr >= lim + 0.05) return "vacio";
        if (dc > 2 && dcap > 2 && rIsla(c.x * 0.34 + 5.1, c.y * 0.34) > 0.66) return "agua";
        return "tierra";
      }
      return rr < lim ? "tierra" : "vacio";
    };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const f = formaDe(x, y); if (f !== "vacio") casillas[y][x].t = f === "agua" ? "agua" : "llanura"; }

    // --- Biomas: cada terreno tiene su campo de ruido y gana el más alto. El sesgo se ajusta para acercarse al reparto del tipo ---
    const tipos = Object.keys(tipo.terrenos).filter(t => t !== "vacio" && tipo.terrenos[t] > 0 && !(maritimo && t === "agua"));
    const ESCALA = { llanura: 0.2, bosque: 0.27, montana: 0.3, desierto: 0.2, agua: 0.33, magica: 0.55, huesos: 0.42 };
    const campos = {}, sesgo = {};
    let totalPeso = 0;
    tipos.forEach(t => { campos[t] = hacerRuido(ent(r, 1e6)); totalPeso += tipo.terrenos[t]; });
    tipos.forEach(t => { sesgo[t] = (tipo.terrenos[t] / totalPeso - 1 / tipos.length) * 0.9; });
    const tierra = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = canonica(x, y); if (c.x === x && c.y === y && casillas[y][x].t === "llanura") tierra.push({ x, y }); }
    const elegirTerreno = p => {
      let mejor = null, mv = -9;
      tipos.forEach(t => { const v = campos[t](p.x * ESCALA[t] + 3.1, p.y * ESCALA[t] + 7.7) + sesgo[t]; if (v > mv) { mv = v; mejor = t; } });
      return mejor;
    };
    for (let it = 0; it < 12; it++) {
      const cuenta = {};
      tierra.forEach(p => { const t = elegirTerreno(p); cuenta[t] = (cuenta[t] || 0) + 1; });
      tipos.forEach(t => { sesgo[t] += (tipo.terrenos[t] / totalPeso - (cuenta[t] || 0) / Math.max(1, tierra.length)) * 0.55; });
    }
    tierra.forEach(p => poner(p.x, p.y, { t: elegirTerreno(p) }));

    // --- Relieve: las formas que imponen montañas o quitan las que no pegan ---
    const especial = tipo.terrenos.huesos > tipo.terrenos.magica ? "huesos" : "magica";
    const rRel = hacerRuido(ent(r, 1e6)), rRel2 = hacerRuido(ent(r, 1e6));
    let cresta = false;
    const relieve = c => {
      const t0 = casillas[c.y][c.x].t, d = Math.hypot(c.x - cx, c.y - cy), dcap = capitales.reduce((m, p) => Math.min(m, dist(p, c)), 99);
      if (forma === "sierras") {
        // Una cordillera en el medio de cada dos bandos vecinos, de dos casillas de ancho, con dos puertos para cruzarla
        for (const v of medV) {
          const q = rayo(c, v);
          if (q.t < 2.6 || q.t > q.L + 1.5) continue;
          if (Math.abs(q.p) < 1.45 + rRel(c.x * 0.5, c.y * 0.5) * 0.6) { if ([0.42, 0.8].some(f => Math.abs(q.t - f * q.L) < 0.62)) return "llanura"; cresta = true; return "montana"; }
        }
        // Fuera de las sierras quedan pocas montañas sueltas: así las cordilleras se leen
        return t0 === "montana" && rRel2(c.x * 0.7, c.y * 0.7) < 0.65 ? "bosque" : t0;
      }
      if (forma === "crater") {
        // Un anillo de montañas alrededor del Núcleo, con una puerta hacia cada capital; dentro, la hondonada rica
        const Rc = Math.max(4, Math.min(w, h) * 0.22);
        if (Math.abs(d - Rc) < 1) { if (capV.some(v => { const q = rayo(c, v); return q.t > 0 && Math.abs(q.p) < 1.05; })) return "llanura"; cresta = true; return "montana"; }
        if (d < Rc - 1) return rRel(c.x * 0.6, c.y * 0.6) > 0.5 ? especial : "llanura";
        // la falda de fuera, sin montañas sueltas ni lagos que tapen el anillo
        if (d < Rc + 2.4 && (t0 === "montana" || t0 === "agua")) return "llanura";
        return t0;
      }
      if (forma === "valles") {
        // Tierras altas de montaña y bosque de ladera; los valles bajan de cada capital al centro y un camino los rodea
        let valle = d < 2.1 || dcap <= 2;
        capV.forEach((v, k) => {
          if (valle) return;
          const q = rayo(c, v);
          if (q.t < -1 || q.t > q.L + 2) return;
          const ondea = (rRel2(q.t * 0.32 + k * 13.7, 3.3 + k) - 0.5) * 3.2 * Math.min(1, Math.max(0, q.t) / 4) * Math.min(1, Math.max(0, q.L - q.t) / 3);
          if (Math.abs(q.p - ondea) < 0.8) valle = true;
        });
        if (!valle) { const rrr = Math.hypot((c.x - cx) / (w / 2), (c.y - cy) / (h / 2)); if (Math.abs(rrr - 0.5) * Math.min(w, h) / 2 < 0.65 + rRel(c.x * 0.4, c.y * 0.4) * 0.3) valle = true; }
        if (valle) return t0 === "montana" ? "llanura" : t0;
        return rRel(c.x * 0.55, c.y * 0.55) > 0.42 ? "montana" : "bosque";
      }
      if (forma === "marismas") return t0 === "montana" ? "bosque" : t0 === "desierto" ? "llanura" : t0;
      return t0;
    };
    if (["sierras", "crater", "valles", "marismas"].includes(forma)) tierra.forEach(p => { cresta = false; const t = relieve(p); poner(p.x, p.y, cresta ? { t, cresta: true } : { t }); });

    // --- Ríos: nacen cerca del centro y bajan hasta el mar serpenteando. Cada pocos pasos dejan un vado. ---
    if (forma === "rios") {
      const cuantos = sim === 1 ? N + 1 : sim === 2 ? 2 : 1;
      for (let i = 0; i < cuantos; i++) {
        const ang = rnd(r) * Math.PI * 2, rumbo = rnd(r) * 20;
        let x = Math.round(cx + Math.cos(ang) * 2.6), y = Math.round(cy + Math.sin(ang) * 2.6);
        let paso = 0, vado = 2 + ent(r, 3);
        for (let n = 0; n < w + h; n++) {
          if (!dentro(x, y) || casillas[y][x].t === "vacio") break;
          if (capitales.every(c => dist(c, { x, y }) > 1) && dist(centro, { x, y }) > 1) {
            if (paso >= vado) { poner(x, y, { t: "llanura", vado: true }); vado = paso + 4 + ent(r, 3); }
            else if (!casillas[y][x].vado) poner(x, y, { t: "agua" });
          }
          paso++;
          const a = Math.atan2((y - cy) / h, (x - cx) / w) + (rHueco(x * 0.33 + rumbo, y * 0.33) - 0.5) * 2.5;
          if (Math.abs(Math.cos(a)) > Math.abs(Math.sin(a))) x += Math.sign(Math.cos(a)); else y += Math.sign(Math.sin(a));
        }
      }
    }

    // --- Zona de salida: igual para todos ---
    const patron = [];
    for (let i = 0; i < 9; i++) patron.push(i === 4 ? "llanura" : rnd(r) < 0.55 ? "llanura" : rnd(r) < 0.6 ? "bosque" : "montana");
    const sellar = cap => {
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const x = cap.x + dx, y = cap.y + dy;
        if (!dentro(x, y)) continue;
        const borde = Math.max(Math.abs(dx), Math.abs(dy)) === 2;
        if (borde) { if (casillas[y][x].t === "vacio" && Math.abs(dx) + Math.abs(dy) < 4) casillas[y][x].t = "llanura"; continue; }
        casillas[y][x].t = patron[(dy + 1) * 3 + (dx + 1)];
      }
    };
    if (sim === 1) capitales.forEach(sellar);
    else { sellar(capitales[0]); for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const x = capitales[0].x + dx, y = capitales[0].y + dy; if (dentro(x, y)) poner(x, y, { t: casillas[y][x].t }); } }
    // Núcleo del Sueño en el centro, con tierra alrededor
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const c = casillas[centro.y + dy][centro.x + dx]; if (!pasable(c)) c.t = "llanura"; }
    casillas[centro.y][centro.x].t = "llanura";
    casillas[centro.y][centro.x].est = "nucleo";

    // --- Sitios: ciudades sin dueño, fortalezas y ruinas, los mismos para cada bando ---
    const ocupadas = capitales.map(c => ({ x: c.x, y: c.y })).concat([centro]);
    capitales.forEach(c => { casillas[c.y][c.x].est = "ciudad"; });
    const sitios = [], fortalezas = [], ruinas = [];
    const propio = (p, k) => capitales.every((c, i) => i === k || dist(c, p) >= dist(capitales[k], p));
    const valido = (p, sepCap, sepEntre) => dentro(p.x, p.y) && pasable(casillas[p.y][p.x]) && !casillas[p.y][p.x].est && !casillas[p.y][p.x].cresta && p.x > 0 && p.y > 0 && p.x < w - 1 && p.y < h - 1 &&
      capitales.every(c => dist(c, p) >= sepCap) && ocupadas.every(o => dist(o, p) >= sepEntre);
    const escala = Math.max(1, Math.min(w, h) / 13);
    function buscar(k, objetivo, sepCap, sepEntre, haciaCentro) {
      const cap = capitales[k];
      let mejor = null;
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const p = { x, y };
        if (!valido(p, sepCap, sepEntre)) continue;
        if (sim > 1 && !orbita(x, y).every((q, i, arr) => valido(q, sepCap, sepEntre) && arr.every((o, j) => i === j || dist(o, q) >= 2))) continue;
        let v = Math.abs(dist(cap, p) - objetivo) * 1.4 + rnd(r) * 1.6;
        if (!propio(p, k)) v += 5;
        if (haciaCentro) v += Math.max(0, dist(p, centro) - dist(cap, centro) + 1) * 0.8;
        if (!mejor || v < mejor.v) mejor = { v, p };
      }
      return mejor ? mejor.p : null;
    }
    function colocar(lista, est, cuantosPorBando, objetivos, sepCap, sepEntre, haciaCentro) {
      for (let i = 0; i < cuantosPorBando; i++) {
        const bandos = sim === 1 ? N : 1;
        for (let k = 0; k < bandos; k++) {
          const obj = Math.round(objetivos[i % objetivos.length] * escala);
          // Si el mapa está muy apretado se aceptan sitios algo más juntos antes que dejar a un bando sin el suyo
          const p = buscar(k, obj, sepCap, sepEntre, haciaCentro && i % 2 === 1) || buscar(k, obj, sepCap - 1, sepEntre - 1, false) || buscar(k, obj, 2, 1, false);
          if (!p) continue;
          orbita(p.x, p.y).forEach(q => { casillas[q.y][q.x].est = est; ocupadas.push(q); lista.push({ x: q.x, y: q.y }); });
        }
      }
    }
    colocar(sitios, "ciudad", Math.max(1, Math.round(tipo.neutrales / 2)) + TAMANO_MAPA[tam].extra, [4, 6, 5, 7], 4, 3, true);
    colocar(fortalezas, "fortaleza", Math.max(1, Math.round(tipo.fortalezas / 2)), [5, 7], 3, 3, true);
    colocar(ruinas, "ruinas", Math.max(1, Math.round(tipo.ruinas / 2)) + TAMANO_MAPA[tam].extra, [3, 6, 5, 7], 3, 2, false);

    // --- Comunicación asegurada: todo sitio importante se alcanza desde la primera capital ---
    const pasa = maritimo ? (c => pasable(c) || c.t === "agua") : pasable;
    const abrir = (a, b) => {
      let x = a.x, y = a.y;
      while (x !== b.x || y !== b.y) {
        if (x !== b.x) x += Math.sign(b.x - x);
        if (y !== b.y) y += Math.sign(b.y - y);
        if (!pasa(casillas[y][x])) poner(x, y, { t: maritimo && casillas[y][x].t === "vacio" ? "agua" : "llanura" });
      }
    };
    capitales.concat(sitios, fortalezas).forEach(p => { if (!conectado(casillas, w, h, p, centro, pasa)) abrir(p, centro); });
    ruinas.forEach(p => { if (!conectado(casillas, w, h, p, centro, pasa)) abrir(p, centro); });

    // --- El mar de alrededor: dos casillas de agua navegable pegadas a la costa. Más allá, mar abierto. ---
    if (!sinMar) {
      const costa = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (casillas[y][x].t !== "vacio") continue;
        let cerca = false;
        for (let dy = -2; dy <= 2 && !cerca; dy++) for (let dx = -2; dx <= 2; dx++) if (dentro(x + dx, y + dy) && casillas[y + dy][x + dx].t !== "vacio" && casillas[y + dy][x + dx].t !== "agua") { cerca = true; break; }
        if (cerca) costa.push({ x, y });
      }
      costa.forEach(p => { casillas[p.y][p.x].t = "agua"; });
      // En los mapas marítimos toda capital tiene el agua a dos casillas, para poder hacer su muelle
      if (maritimo) {
        const cala = cap => {
          let m = null;
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (casillas[y][x].t === "agua") { const d = dist(cap, { x, y }); if (!m || d < m.d) m = { x, y, d }; }
          if (!m || m.d <= 2) return;
          let x = m.x, y = m.y;
          while (dist(cap, { x, y }) > 2) {
            x += Math.sign(cap.x - x); y += Math.sign(cap.y - y);
            if (casillas[y][x].est) break;
            poner(x, y, { t: "agua" });
          }
        };
        if (sim === 1) capitales.forEach(cala); else cala(capitales[0]);
      }
    }

    // --- Provincias: cada ciudad, fortaleza y el Núcleo extienden la suya hasta tocar la del vecino ---
    const semillas = capitales.map((p, k) => ({ x: p.x, y: p.y, capital: k })).concat(sitios.map(p => ({ x: p.x, y: p.y })), fortalezas.map(p => ({ x: p.x, y: p.y, fortaleza: true })), [{ x: centro.x, y: centro.y, nucleo: true }]);
    const rBorde = hacerRuido(ent(r, 1e6));
    const coste = new Array(w * h).fill(1e9);
    const abiertos = [];
    semillas.forEach((sm, i) => { coste[sm.y * w + sm.x] = 0; casillas[sm.y][sm.x].region = i; abiertos.push(sm.y * w + sm.x); });
    while (abiertos.length) {
      abiertos.sort((a, b) => coste[a] - coste[b]);
      const i = abiertos.shift();
      const x = i % w, y = Math.floor(i / w);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (!dentro(nx, ny) || casillas[ny][nx].t === "vacio") continue;
        const cn = canonica(nx, ny);
        const nc = coste[i] + 1 + rBorde(cn.x * 0.5, cn.y * 0.5) * 0.9 + (casillas[ny][nx].t === "agua" ? 1.6 : 0);
        if (nc < coste[ny * w + nx]) { coste[ny * w + nx] = nc; casillas[ny][nx].region = casillas[y][x].region; abiertos.push(ny * w + nx); }
      }
    }
    // Islas sueltas: a la provincia de la semilla más cercana
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = casillas[y][x];
      if (c.t === "vacio" || c.region >= 0) continue;
      let m = 0;
      semillas.forEach((sm, i) => { if (dist(sm, { x, y }) < dist(semillas[m], { x, y })) m = i; });
      c.region = m;
    }
    const nombresUsados = new Set();
    const regiones = semillas.map((sm, i) => {
      const tf = sm.capital !== undefined ? "estable" : sm.nucleo ? (tipoId === "reinos" || tipoId === "archivo" ? "onirico" : "imposible") : pesoElegir(r, tipo.tiposFragmento);
      const pool = barajar(r, FRAGMENTOS[tf]).filter(nm => !nombresUsados.has(nm));
      // Si se acaban los nombres de su clase se toman de las otras; si se acaban todos, el nombre lleva el punto cardinal
      const otros = pool.length ? pool : barajar(r, [].concat(...Object.values(FRAGMENTOS))).filter(nm => !nombresUsados.has(nm));
      const rumbo = Math.abs(sm.x - cx) > Math.abs(sm.y - cy) ? (sm.x < cx ? "del Oeste" : "del Este") : (sm.y < cy ? "del Norte" : "del Sur");
      let nombre = otros.length ? otros[0] : `${FRAGMENTOS[tf][i % FRAGMENTOS[tf].length]} ${rumbo}`;
      if (nombresUsados.has(nombre)) nombre = `${FRAGMENTOS[tf][i % FRAGMENTOS[tf].length]} ${rumbo === "del Norte" ? "Alto" : "Bajo"}`;
      nombresUsados.add(nombre);
      const e = Math.round(tipo.estab[0] + rnd(r) * (tipo.estab[1] - tipo.estab[0])) + (tf === "estable" ? 15 : tf === "imposible" ? -15 : 0);
      return { id: i, nombre: tf === "estable" ? `Fragmento de ${nombre}` : nombre, tipo: tf, estab: Math.max(5, Math.min(100, e)), dueno: null, sitio: { x: sm.x, y: sm.y }, capitalDe: sm.capital === undefined ? null : sm.capital };
    });

    // --- Costuras: pares de casillas unidas, lejos una de otra ---
    const costuras = [];
    // Pocos portales: uno por cada dos bandos en los tipos normales
    const pares = Math.max(1, Math.round(tipo.costuras * N / 4));
    const candidatas = [];
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (valido({ x, y }, 3, 1)) candidatas.push({ x, y });
    const lejos = Math.min(w, h) * 0.34;
    barajar(r, candidatas).forEach(a => {
      if (costuras.length >= pares || !valido(a, 3, 1)) return;
      let b = null;
      if (sim > 1) { const o = orbita(a.x, a.y); if (o.length > 1) b = o[1 + ent(r, o.length - 1)]; }
      else b = barajar(r, candidatas).find(q => dist(a, q) >= lejos && valido(q, 3, 1)) || null;
      if (!b || dist(a, b) < lejos || !valido(b, 3, 1)) return;
      casillas[a.y][a.x].est = "costura"; casillas[b.y][b.x].est = "costura";
      casillas[a.y][a.x].costura = costuras.length; casillas[b.y][b.x].costura = costuras.length;
      costuras.push({ a, b });
      ocupadas.push(a, b);
    });

    casillas.forEach(fila => fila.forEach(c => { delete c.cresta; }));
    return { ancho: w, alto: h, casillas, regiones, costuras, capitales, nucleo: centro, sitios, fortalezas, ruinas, rng: r.s, sim, bandos: N, forma, maritimo, tamano: tam };
  }

  /* Mueve una costura a otras dos casillas (en los mapas inestables). Devuelve true si algo cambió. */
  function moverCostura(est, r, indice, ocupado) {
    const w = est.ancho, h = est.alto;
    const c = est.costuras[indice];
    if (!c) return false;
    const libre = p => { const k = est.casillas[p.y][p.x]; return !k.est && pasable(k) && est.capitales.every(cap => dist(cap, p) >= 3) && !(ocupado && ocupado(p.x, p.y)); };
    for (let intento = 0; intento < 80; intento++) {
      const a = { x: 1 + ent(r, w - 2), y: 1 + ent(r, h - 2) }, b = { x: 1 + ent(r, w - 2), y: 1 + ent(r, h - 2) };
      if (dist(a, b) < Math.min(w, h) * 0.4 || !libre(a) || !libre(b)) continue;
      const va = est.casillas[c.a.y][c.a.x], vb = est.casillas[c.b.y][c.b.x];
      va.est = null; delete va.costura; vb.est = null; delete vb.costura;
      const na = est.casillas[a.y][a.x], nb = est.casillas[b.y][b.x];
      na.est = "costura"; na.costura = indice; nb.est = "costura"; nb.costura = indice;
      c.a = a; c.b = b;
      return true;
    }
    return false;
  }

  raiz.FracturaMapa = { ANCHO, ALTO, TAMANOS, TAMANO_MAPA, medidas, turnosDe, espejo, dist, generarMapa, moverCostura, conectado, pasable };
  if (typeof module !== "undefined" && module.exports) module.exports = raiz.FracturaMapa;
})(typeof window !== "undefined" ? window : globalThis);
