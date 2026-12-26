/* =============================================================================
   GENERADOR DE PLANOS DE BOSQUE (lo usa js/plano-generador.js cuando plan.tipo es "bosque")
   La Espesura y cualquier otro bosque: linde con prados y campos, bosque cerrado de
   copas grandes, claros donde están los sitios, senderos que serpentean (y alguno que
   vuelve sobre sí mismo), un arroyo con su puente, una ciénaga, rocas, troncos caídos,
   un tramo de árboles quebrados, un corro de árboles viejos y las construcciones de cada
   sitio (choza, mansión, granero, fogatas). Misma semilla, mismo bosque.
   Todo se dibuja para todos: lo que depende del Side son los pines y sus textos (los filtra
   el visor), no las construcciones ni los senderos.
   generar(plan, util) → modelo compatible con el visor y la maqueta (campos de ciudad vacíos)
   svg(modelo, opciones) → dibujo del plano
============================================================================= */
(function (raiz) {
  function azar(semilla) {
    let s = semilla >>> 0;
    return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // ruido de valor suave (para la densidad del bosque, los claros naturales y la niebla)
  function hacerRuido(semilla) {
    const h = (x, y) => { let n = (x * 374761393 + y * 668265263 + semilla * 982451653) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
    const suav = t => t * t * (3 - 2 * t);
    const v = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = suav(x - xi), fy = suav(y - yi); const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
    return (x, y, escala) => (v(x / escala, y / escala) * 0.6 + v(x / escala * 2.1 + 17, y / escala * 2.1 + 31) * 0.3 + v(x / escala * 4.3 + 5, y / escala * 4.3 + 9) * 0.1);
  }
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function distSeg(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1; let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2; t = Math.max(0, Math.min(1, t)); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); }
  function distLinea(p, pts) { let m = Infinity; for (let i = 1; i < pts.length; i++) m = Math.min(m, distSeg(p, pts[i - 1], pts[i])); return m; }
  function chaikin(pts, vueltas) { let p = pts; for (let k = 0; k < vueltas; k++) { const n = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; n.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } n.push(p[p.length - 1]); p = n; } return p; }
  // línea que serpentea entre puntos de paso: se subdivide y se desplaza de lado con ruido
  function serpentear(pts, rnd, amplitud, paso) {
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], L = dist(a, b), n = Math.max(1, Math.round(L / paso)), nx = -(b[1] - a[1]) / (L || 1), ny = (b[0] - a[0]) / (L || 1), fase = rnd() * 6.28;
      for (let k = 1; k <= n; k++) { const t = k / n, d = k === n ? 0 : Math.sin(t * Math.PI) * (Math.sin(t * 7.3 + fase) * 0.6 + (rnd() - 0.5) * 0.8) * amplitud; out.push([a[0] + (b[0] - a[0]) * t + nx * d, a[1] + (b[1] - a[1]) * t + ny * d]); }
    }
    return chaikin(out, 2);
  }
  function rectGirado(c, w, h, ang) { const co = Math.cos(ang), si = Math.sin(ang); return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([u, v]) => [c[0] + u * co - v * si, c[1] + u * si + v * co]); }
  function mancha(c, r, rnd, n = 14, irr = 0.25) { const p = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; const k = 1 + (rnd() - 0.5) * irr * 2; p.push([c[0] + Math.cos(a) * r * k, c[1] + Math.sin(a) * r * k]); } return chaikin(p.concat([p[0]]), 2).slice(0, -1); }
  function dentro(p, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  function cruce(a, b, c, d) { const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0]; if (Math.abs(den) < 1e-9) return null; const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + r[0] * t, a[1] + r[1] * t, Math.atan2(r[1], r[0])] : null; }

  function generar(plan) {
    const W = plan.ancho, H = plan.alto, rnd = azar(plan.semilla || 1), ruido = hacerRuido(plan.semilla || 1);
    // linde: por debajo de esta curva hay prado y campos; por encima, bosque
    const L = plan.linde || { y: H * 0.86, ondula: 40 };
    const lindeY = x => L.y + Math.sin(x / 210 + 1.3) * L.ondula + (ruido(x, 0, 160) - 0.5) * L.ondula * 1.6;
    const enBosque = p => p[1] < lindeY(p[0]);
    const sitios = (plan.sitios || []).map(s => ({ ...s, centro: [s.x, s.y], claro: mancha([s.x, s.y], s.radio || 30, rnd, 16, 0.22) }));
    // senderos y caminos: serpentean entre sus puntos de paso
    const senderos = (plan.senderos || []).map(c => {
      const base = c.puntos.slice();
      if (Array.isArray(c.hacia)) base.push(c.hacia);
      return { ...c, puntos: serpentear(base, rnd, c.serpentea == null ? 14 : c.serpentea, 26) };
    });
    const salidas = [];
    for (const c of senderos) if (Array.isArray(c.hacia) && c.destino) {
      const p = c.puntos, a = p[p.length - 2], b = p[p.length - 1], ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const borde = [Math.min(W - 40, Math.max(40, b[0])), Math.min(H - 40, Math.max(40, b[1]))];
      const dentroMarco = [borde[0] - Math.cos(ang) * 60, borde[1] - Math.sin(ang) * 60];
      salidas.push({ id: c.id, nombre: c.nombre || "", destino: c.destino, lugarId: c.lugarId, punto: dentroMarco, angulo: ang });
    }
    // arroyo con su puente donde lo cruza un sendero
    const arroyo = plan.arroyo ? { ...plan.arroyo, puntos: serpentear(plan.arroyo.puntos, rnd, plan.arroyo.serpentea || 22, 30) } : null;
    const puentes = [];
    if (arroyo) for (const c of senderos) for (let i = 1; i < c.puntos.length; i++) for (let j = 1; j < arroyo.puntos.length; j++) {
      const x = cruce(c.puntos[i - 1], c.puntos[i], arroyo.puntos[j - 1], arroyo.puntos[j]);
      if (x && !puentes.some(p => dist(p, x) < 30)) puentes.push([x[0], x[1], x[2], (c.ancho || 3) + 2]);
    }
    // ciénaga: charcas sueltas
    const charcas = [];
    if (plan.cienaga) { const C = plan.cienaga; for (let k = 0; k < (C.charcas || 9); k++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * C.r * 0.85, c = [C.x + Math.cos(a) * d, C.y + Math.sin(a) * d * 0.7], r = 8 + rnd() * 18; if (senderos.some(s => distLinea(c, s.puntos) < r + 6)) continue; charcas.push(mancha(c, r, rnd, 12, 0.35)); } }
    // claros naturales pequeños (donde el ruido es bajo) y el tramo de árboles quebrados
    const quebrados = sitios.filter(s => s.tipo === "quebrados");
    const enQuebrados = p => quebrados.some(s => dentro(p, s.claro));
    // ---- árboles: rejilla con temblor; nada en senderos, claros, agua, construcciones ni prado ----
    const paso = plan.separacionArboles || 15, copas = [], tocones = [], troncos = [], rocas = [], gigantes = [], maleza = [];
    // máscara en rejilla (3 m): 1 sendero, 2 agua, 4 claro. Se rasteriza una vez y luego cada consulta es directa
    const CEL = 3, gw = Math.ceil(W / CEL) + 1, gh = Math.ceil(H / CEL) + 1, mascara = new Uint8Array(gw * gh);
    const marcarLinea = (pts, radio, bit) => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; const x0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - radio) / CEL)), x1 = Math.min(gw - 1, Math.ceil((Math.max(a[0], b[0]) + radio) / CEL)), y0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - radio) / CEL)), y1 = Math.min(gh - 1, Math.ceil((Math.max(a[1], b[1]) + radio) / CEL)); for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) if (distSeg([gx * CEL, gy * CEL], a, b) <= radio) mascara[gy * gw + gx] |= bit; } };
    const marcarPoligono = (poly, bit) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const q of poly) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); } for (let gy = Math.max(0, Math.floor(y0 / CEL)); gy <= Math.min(gh - 1, Math.ceil(y1 / CEL)); gy++) for (let gx = Math.max(0, Math.floor(x0 / CEL)); gx <= Math.min(gw - 1, Math.ceil(x1 / CEL)); gx++) if (dentro([gx * CEL, gy * CEL], poly)) mascara[gy * gw + gx] |= bit; };
    for (const c of senderos) marcarLinea(c.puntos, (c.ancho || 3) / 2 + 4, 1);
    if (arroyo) marcarLinea(arroyo.puntos, (arroyo.ancho || 6) / 2 + 4, 2);
    for (const ch of charcas) marcarPoligono(ch, 2);
    for (const st of sitios) if (st.tipo !== "quebrados") marcarPoligono(st.claro, 4);
    const enMascara = (p, bits) => { const gx = Math.round(p[0] / CEL), gy = Math.round(p[1] / CEL); return gx >= 0 && gy >= 0 && gx < gw && gy < gh && (mascara[gy * gw + gx] & bits) !== 0; };
    const libreDeAgua = p => !enMascara(p, 2);
    const libreDeSendas = p => !enMascara(p, 1);
    const enClaro = p => enMascara(p, 4);
    for (let y = paso / 2; y < H; y += paso * 0.88) for (let x = paso / 2 + ((y / paso) % 2 ? paso / 2 : 0); x < W; x += paso) {
      const p = [x + (rnd() - 0.5) * paso * 0.8, y + (rnd() - 0.5) * paso * 0.8];
      if (p[0] < 2 || p[1] < 2 || p[0] > W - 2 || p[1] > H - 2) continue;
      const dens = ruido(p[0], p[1], 120);
      if (!enBosque(p)) { if (rnd() < 0.05 && p[1] < lindeY(p[0]) + 60 && libreDeSendas(p) && libreDeAgua(p)) copas.push([p[0], p[1], 5 + rnd() * 3, Math.floor(rnd() * 3), 1]); continue; }   // algún árbol suelto en el prado, junto al linde
      if (dens < 0.3 && rnd() < 0.7) {   // claritos naturales: maleza baja y alguna roca
        if (!enClaro(p) && libreDeAgua(p) && libreDeSendas(p)) for (let k = 0; k < 3; k++) maleza.push([p[0] + (rnd() - 0.5) * paso, p[1] + (rnd() - 0.5) * paso, 2 + rnd() * 2.2]);
        if (rnd() < 0.08) rocas.push([p[0], p[1], 2 + rnd() * 3, rnd() * 6.28]); continue;
      }
      if (enClaro(p) || !libreDeAgua(p) || !libreDeSendas(p)) continue;
      if (enQuebrados(p)) { if (rnd() < 0.5) tocones.push([p[0], p[1], 0.9 + rnd() * 0.8]); if (rnd() < 0.55) troncos.push([p[0], p[1], 10 + rnd() * 12, rnd() * 6.28]); continue; }
      const norte = 1 - p[1] / H, conifera = ruido(p[0] + 400, p[1], 260) + norte * 0.35 > 0.72;
      const r = (conifera ? 5.5 : 7) + dens * 4 + rnd() * 2.2;
      copas.push([p[0], p[1], r, conifera ? 3 : Math.floor(rnd() * 3), 0]);
      if (rnd() < 0.018) troncos.push([p[0] + (rnd() - 0.5) * 8, p[1] + (rnd() - 0.5) * 8, 8 + rnd() * 10, rnd() * 6.28]);
      if (rnd() < 0.02) rocas.push([p[0] + (rnd() - 0.5) * 6, p[1] + (rnd() - 0.5) * 6, 1.5 + rnd() * 2.5, rnd() * 6.28]);
    }
    if (arroyo) for (let i = 2; i < arroyo.puntos.length; i += 3) if (rnd() < 0.35) { const q = arroyo.puntos[i], lado = rnd() < 0.5 ? -1 : 1; rocas.push([q[0] + lado * ((arroyo.ancho || 6) / 2 + 1.5), q[1] + (rnd() - 0.5) * 4, 1.2 + rnd() * 1.8, rnd() * 6.28]); }
    // árbol de borde: tiene hueco cerca (claro, sendero, agua) y se le ve el tronco
    const abierto = p => enMascara(p, 7) || !enBosque(p);
    for (const c of copas) if (!c[4]) { const r = c[2] + 5; if ([[r, 0], [-r, 0], [0, r], [0, -r]].some(([dx, dy]) => abierto([c[0] + dx, c[1] + dy]))) c[4] = 1; }

    // ---- construcciones de cada sitio ----
    const construcciones = [], fuegos = [], parcelas = [], cercas = [];
    for (const s of sitios) {
      const c = s.centro, ang = s.giro != null ? s.giro * Math.PI / 180 : rnd() * 6.28;
      if (s.tipo === "choza") {
        construcciones.push({ tipo: "choza", sitio: s.id, poly: rectGirado(c, 8, 6, ang), ang, centro: c, alto: 3, huerto: rectGirado([c[0] + Math.cos(ang + 1.57) * 9, c[1] + Math.sin(ang + 1.57) * 9], 9, 6, ang) });
        fuegos.push([c[0] + Math.cos(ang) * 2.5, c[1] + Math.sin(ang) * 2.5, "chimenea"]);
      } else if (s.tipo === "mansion") {
        const dir = [Math.cos(ang), Math.sin(ang)], perp = [-Math.sin(ang), Math.cos(ang)], en = (u, v) => [c[0] + dir[0] * u + perp[0] * v, c[1] + dir[1] * u + perp[1] * v];
        construcciones.push({ tipo: "mansion", sitio: s.id, poly: rectGirado(c, 34, 18, ang), ala: rectGirado(en(22, -7), 12, 22, ang), ang, centro: c, alto: 12,
          torres: [en(-17, 9), en(17, 9)], verja: rectGirado(en(4, 4), 86, 62, ang), puerta: en(0, 35),
          hundimiento: [...en(-26, 18), 6.5] });   /* el suelo que cedió: debajo está la cueva de carne */
      } else if (s.tipo === "circo") {
        const en = (a, d) => [c[0] + Math.cos(ang + a) * d, c[1] + Math.sin(ang + a) * d];
        const carpas = [0.5, 1.45, 2.5, 3.65, 4.75, 5.75].map((a, i) => ({ centro: en(a, 62 + (i % 2) * 8), radio: 10 + (i % 3) * 2 }));
        const faroles = []; for (let k = 0; k < 34; k++) faroles.push(en(k / 34 * 6.2832, 90));
        construcciones.push({ tipo: "circo", sitio: s.id, poly: rectGirado(c, 60, 60, ang), centro: c, ang, radio: 30, alto: 24, carpas, faroles, entrada: en(0, 92) });
      } else if (s.tipo === "granero") {
        construcciones.push({ tipo: "granero", sitio: s.id, poly: rectGirado(c, 22, 13, ang), ang, centro: c, alto: 6 });
        for (let k = 0; k < 6; k++) { const pc = [c[0] + (k % 3 - 1) * 46 + Math.cos(ang) * 10, c[1] + 34 + Math.floor(k / 3) * 34]; if (!enBosque(pc)) parcelas.push({ poly: rectGirado(pc, 42, 30, (rnd() - 0.5) * 0.3), tono: rnd() }); }
        cercas.push(rectGirado([c[0], c[1] + 4], 54, 36, ang));
      } else if (s.tipo === "fogata") {
        fuegos.push([c[0], c[1], "fogata"]);
        for (let k = 0; k < 3; k++) { const a = ang + k * 2.1; troncos.push([c[0] + Math.cos(a) * 3.2, c[1] + Math.sin(a) * 3.2, 2.6, a + 1.57]); }
      } else if (s.tipo === "viejos") {
        const n = s.arboles || 7;
        for (let k = 0; k < n; k++) { const a = k / n * 6.28 + 0.3, d = (s.radio || 40) * 0.78; gigantes.push([c[0] + Math.cos(a) * d, c[1] + Math.sin(a) * d, 15 + rnd() * 5]); }
        for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28, d = (s.radio || 40) * 0.32; rocas.push([c[0] + Math.cos(a) * d, c[1] + Math.sin(a) * d, 1.2, a]); }
      } else if (s.tipo === "raices") {
        for (let k = 0; k < 5; k++) { const a = rnd() * 6.28; troncos.push([c[0] + Math.cos(a) * 6, c[1] + Math.sin(a) * 6, 6 + rnd() * 6, a]); }
      }
    }
    const etiquetasBarrio = (plan.zonas || []).map(z => ({ id: z.id, nombre: z.nombre, x: z.x, y: z.y, ancho: z.ancho || 400, zona: z.fuera ? "fuera" : "ciudad", texto: z.texto || "" }));
    return {
      tipo: "bosque", plan, sitios, senderos, salidas, arroyo, puentes, charcas, copas, maleza, gigantes, tocones, troncos, rocas, construcciones, fuegos, cercas, lindeY, enBosque,
      niebla: plan.niebla || [],
      // lo que la maqueta y el visor esperan de una ciudad, vacío
      costa: { tierra: [[0, 0], [W, 0], [W, H], [0, H]], linea: [] }, parcelas, celdas: [], plaza: null, monumentos: [], caminos: [], calles: [], edificios: [], chimeneas: [], puestos: [],
      recinto: null, fortaleza: null, muralla: [], torres: [], puertas: [], tapiadas: [], murallaVieja: [], torresViejas: [], muelles: [], barcos: [], islas: [], establecimientos: [], soportales: [],
      carretas: [], acantilados: [], vallas: [], tumbas: [], surcos: [], etiquetasBarrio, barrioEn: () => ""
    };
  }

  /* ---------------- dibujo ---------------- */
  const f1 = n => Math.round(n * 10) / 10;
  const camino = (pts, cerrar) => pts.map((q, i) => (i ? "L" : "M") + f1(q[0]) + " " + f1(q[1])).join("") + (cerrar ? "Z" : "");
  const circ = (x, y, r) => `M${f1(x - r)} ${f1(y)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0`;
  function svg(m, opciones) {
    const o = opciones || {}, P = m.plan, W = P.ancho, H = P.alto, id = (P.id || "bosque") + "-", out = [];
    // el linde como polígono: todo lo que queda por encima es bosque
    const linde = []; for (let x = -20; x <= W + 20; x += 20) linde.push([x, m.lindeY(x)]);
    const bosque = [[-20, -20], [W + 20, -20]].concat(linde.slice().reverse());
    out.push(`<defs>
      <radialGradient id="${id}papel" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#f1ecd2"/><stop offset=".7" stop-color="#e7dfbf"/><stop offset="1" stop-color="#d6cba3"/></radialGradient>
      <radialGradient id="${id}niebla"><stop offset="0" stop-color="#f4f2ea" stop-opacity=".62"/><stop offset=".6" stop-color="#f4f2ea" stop-opacity=".28"/><stop offset="1" stop-color="#f4f2ea" stop-opacity="0"/></radialGradient>
      <pattern id="${id}hierba" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M2 7l1-3M6 4l.8-2.4" stroke="#8c9a62" stroke-width=".6" stroke-linecap="round"/></pattern>
      <pattern id="${id}juncos" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M2 6V3M3.5 6V2.5M5 6V3.5" stroke="#5f7048" stroke-width=".5" stroke-linecap="round"/></pattern>
      <clipPath id="${id}clipBosque"><path d="${camino(bosque, true)}"/></clipPath>
    </defs>`);
    out.push(`<rect x="-60" y="-60" width="${W + 120}" height="${H + 120}" fill="#cfc49e"/><rect x="0" y="0" width="${W}" height="${H}" fill="url(#${id}papel)"/>`);
    if (o.ruido) out.push(`<pattern id="${id}ruido" width="160" height="160" patternUnits="userSpaceOnUse"><image href="${o.ruido}" width="160" height="160"/></pattern><rect x="0" y="0" width="${W}" height="${H}" fill="url(#${id}ruido)" opacity=".5"/>`);
    // prado y campos al sur del linde
    out.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="#dfdcae"/><rect x="0" y="0" width="${W}" height="${H}" fill="url(#${id}hierba)" opacity=".7"/>`);
    const tonos = ["#e6dcb0", "#d9d2a0", "#e9e0bb", "#cfd09a"];
    for (const p of m.parcelas) out.push(`<path d="${camino(p.poly, true)}" fill="${tonos[Math.floor(p.tono * tonos.length)]}" stroke="#b9a87c" stroke-width=".6"/>`);
    for (const c of m.cercas) out.push(`<path d="${camino(c, true)}" fill="none" stroke="#8a7452" stroke-width=".9" stroke-dasharray="3 1.6"/>`);
    // suelo del bosque, oscuro bajo las copas
    out.push(`<path d="${camino(bosque, true)}" fill="#6b7b50"/>`);
    out.push(`<path d="${camino(linde, false)}" fill="none" stroke="#4d5a38" stroke-width="2" stroke-opacity=".5"/>`);
    // claros, ciénaga, arroyo
    out.push(`<g clip-path="url(#${id}clipBosque)"><path d="${m.sitios.map(s => camino(s.claro, true)).join("")}" fill="${"#b9c08e"}" stroke="#8d9965" stroke-width="1"/></g>`);
    out.push(`<path d="${m.sitios.filter(s => s.tipo === "quebrados").map(s => camino(s.claro, true)).join("")}" fill="#a9a57a"/>`);
    if (m.charcas.length) out.push(`<path d="${m.charcas.map(c => camino(c, true)).join("")}" fill="#7f9a92" stroke="#56705f" stroke-width="1"/><path d="${m.charcas.map(c => camino(c, true)).join("")}" fill="url(#${id}juncos)" opacity=".8"/>`);
    // rocas, troncos caídos y tocones
    if (m.rocas.length) out.push(`<path d="${m.rocas.map(([x, y, r, a]) => camino([0, 1, 2, 3, 4].map(k => { const t = a + k * 1.256; return [x + Math.cos(t) * r * (k % 2 ? 0.7 : 1), y + Math.sin(t) * r * (k % 2 ? 0.7 : 1)]; }), true)).join("")}" fill="#9d978a" stroke="#5c574d" stroke-width=".5"/>`);
    if (m.troncos.length) out.push(`<path d="${m.troncos.map(([x, y, l, a]) => { const co = Math.cos(a), si = Math.sin(a); return camino([[-l / 2, -0.7], [l / 2, -0.5], [l / 2, 0.5], [-l / 2, 0.7]].map(([u, v]) => [x + u * co - v * si, y + u * si + v * co]), true); }).join("")}" fill="#7c6244" stroke="#4a3a28" stroke-width=".4"/>`);
    if (m.tocones.length) out.push(`<path d="${m.tocones.map(([x, y, r]) => circ(x, y, r)).join("")}" fill="#a08460" stroke="#5a4430" stroke-width=".4"/>`);
    // construcciones
    for (const c of m.construcciones) {
      if (c.tipo === "mansion") {
        out.push(`<path d="${camino(c.verja, true)}" fill="#8f9672" fill-opacity=".55" stroke="#2f2c36" stroke-width="1" stroke-dasharray="1.2 1.2"/>`);
        out.push(`<path d="${camino(c.poly, true)}${camino(c.ala, true)}" fill="#1d160e" fill-opacity=".25" transform="translate(4 5)"/><path d="${camino(c.poly, true)}${camino(c.ala, true)}" fill="#5c5866" stroke="#25222b" stroke-width="1.1"/>`);
        out.push(`<path d="${c.torres.map(([x, y]) => circ(x, y, 4.2)).join("")}" fill="#4a4652" stroke="#25222b" stroke-width="1"/>`);
        const [hx, hy, hr] = c.hundimiento; out.push(`<path d="${circ(hx, hy, hr)}" fill="#2a1a1c" stroke="#6e3a3a" stroke-width="1.2"/>`);
      } else if (c.tipo === "circo") {
        const gajos = (q, r, n) => { let t = `<path d="${circ(q[0], q[1], r)}" fill="#efe4c8" stroke="#6e2f2a" stroke-width="1.2"/>`; for (let k = 0; k < n; k += 2) { const a = c.ang + k / n * 6.2832, b = c.ang + (k + 1) / n * 6.2832; t += `<path d="M${f1(q[0])} ${f1(q[1])}L${f1(q[0] + Math.cos(a) * r)} ${f1(q[1] + Math.sin(a) * r)}A${r} ${r} 0 0 1 ${f1(q[0] + Math.cos(b) * r)} ${f1(q[1] + Math.sin(b) * r)}Z" fill="#a83c34"/>`; } return t + `<path d="${circ(q[0], q[1], r * 0.14)}" fill="#e6c25a" stroke="#6e2f2a" stroke-width=".6"/>`; };
        out.push(`<path d="${circ(c.centro[0], c.centro[1], 100)}" fill="#f3e3a0" fill-opacity=".45"/>`);
        out.push(gajos(c.centro, c.radio, 16) + c.carpas.map(p => gajos(p.centro, p.radio, 10)).join(""));
        out.push(`<path d="${c.faroles.map(([x, y]) => circ(x, y, 1.8)).join("")}" fill="#ffd76a" stroke="#7a5a20" stroke-width=".4"/>`);
      } else if (c.tipo === "choza") {
        out.push(`<path d="${camino(c.huerto, true)}" fill="#a9a26a" stroke="#6d6542" stroke-width=".6" stroke-dasharray="1.5 1"/><path d="${camino(c.poly, true)}" fill="#7d6a4c" stroke="#3e3224" stroke-width=".9"/>`);
      } else if (c.tipo === "granero") {
        out.push(`<path d="${camino(c.poly, true)}" fill="#1d160e" fill-opacity=".22" transform="translate(3 4)"/><path d="${camino(c.poly, true)}" fill="#9a5a3e" stroke="#4a2c20" stroke-width="1"/>`);
      }
    }
    for (const [x, y, t] of m.fuegos) if (t === "fogata") out.push(`<path d="${circ(x, y, 2.4)}" fill="#e39a3c" stroke="#5a3a24" stroke-width=".8"/>`);
    // maleza de los claritos
    if (m.maleza.length) out.push(`<path d="${m.maleza.map(([x, y, r]) => circ(x + r * .3, y + r * .3, r)).join("")}" fill="#1f2a16" fill-opacity=".25"/><path d="${m.maleza.map(([x, y, r]) => circ(x, y, r)).join("")}" fill="#9aab6c" stroke="#5d6c3e" stroke-width=".4"/>`);
    // copas: sombra, tres tonos de frondosas, coníferas más oscuras, brillo; los árboles viejos aparte
    const copas = m.copas;
    out.push(`<path d="${copas.map(([x, y, r]) => circ(x + r * .28, y + r * .32, r)).join("")}" fill="#1f2a16" fill-opacity=".3"/>`);
    out.push(`<path d="${copas.filter(c => c[3] === 0).map(([x, y, r]) => circ(x, y, r)).join("")}" fill="#7d9158" stroke="#3f4c2a" stroke-width=".6"/>`);
    out.push(`<path d="${copas.filter(c => c[3] === 1).map(([x, y, r]) => circ(x, y, r * .92)).join("")}" fill="#6b8250" stroke="#384628" stroke-width=".6"/>`);
    out.push(`<path d="${copas.filter(c => c[3] === 2).map(([x, y, r]) => circ(x, y, r)).join("")}" fill="#8ea164" stroke="#46542e" stroke-width=".5"/>`);
    out.push(`<path d="${copas.filter(c => c[3] === 3).map(([x, y, r]) => circ(x, y, r)).join("")}" fill="#4f6a3e" stroke="#2c3b22" stroke-width=".5"/>`);
    out.push(`<path d="${copas.map(([x, y, r]) => circ(x - r * .3, y - r * .3, r * .34)).join("")}" fill="#fff" fill-opacity=".13"/>`);
    if (m.gigantes.length) out.push(`<path d="${m.gigantes.map(([x, y, r]) => circ(x + r * .3, y + r * .35, r)).join("")}" fill="#1f2a16" fill-opacity=".35"/><path d="${m.gigantes.map(([x, y, r]) => circ(x, y, r)).join("")}" fill="#56704a" stroke="#2c3b22" stroke-width="1"/><path d="${m.gigantes.map(([x, y, r]) => circ(x - r * .25, y - r * .28, r * .45)).join("")}" fill="#7f9564" fill-opacity=".7"/>`);
    // agua y senderos por encima del follaje, para que se lean
    if (m.arroyo) { const d = camino(m.arroyo.puntos), w = m.arroyo.ancho || 6; out.push(`<path d="${d}" fill="none" stroke="#4f6550" stroke-width="${w + 4}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".7"/><path d="${d}" fill="none" stroke="#7e9cb4" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#c4d6e2" stroke-width="${w * 0.25}" stroke-dasharray="6 9" stroke-linecap="round" stroke-opacity=".7"/>`); }
    for (const c of m.senderos) { const d = camino(c.puntos), w = c.ancho || 3; out.push(`<path d="${d}" fill="none" stroke="#7a6a4c" stroke-width="${w + 1.8}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".55"/><path d="${d}" fill="none" stroke="${c.real ? "#efe5c6" : "#d9c8a0"}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`); }
    for (const [x, y, a, w] of m.puentes) { const co = Math.cos(a), si = Math.sin(a); out.push(`<path d="${camino([[-6, -w / 2], [6, -w / 2], [6, w / 2], [-6, w / 2]].map(([u, v]) => [x + u * co - v * si, y + u * si + v * co]), true)}" fill="#a07e54" stroke="#5a4430" stroke-width=".6"/>`); }
    // niebla: manchas blancas difuminadas, más espesas donde el plan lo dice
    out.push(`<g clip-path="url(#${id}clipBosque)" pointer-events="none">${m.niebla.map(n => `<ellipse cx="${n.x}" cy="${n.y}" rx="${n.rx || n.r || 200}" ry="${(n.ry || (n.r || 200) * 0.7)}" fill="url(#${id}niebla)" opacity="${n.opacidad || 1}"/>`).join("")}</g>`);
    out.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="none" stroke="#5a4f40" stroke-width="3"/>`);
    return out.join("");
  }

  const API = { generar, svg };
  if (typeof module === "object" && module.exports) module.exports = API; else raiz.PlanoBosque = API;
})(typeof window !== "undefined" ? window : globalThis);
