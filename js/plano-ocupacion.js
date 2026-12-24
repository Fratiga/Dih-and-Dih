/* =============================================================================
   CAPA DE CIUDAD OCUPADA PARA LOS PLANOS (la aplica js/plano-generador.js después de generar
   la ciudad, solo si el plan trae rio, danos u ocupacion; Kigan no la usa)
   - rio: un río que cruza la ciudad; quita lo que queda encima, pone puentes donde lo
     cruzan caminos y calles, y desde un punto (verdeDesde) el agua baja verde.
   - danos: zonas del asedio. Casas en ruinas, casas quemadas sin tejado y escombros.
   - ocupacion: tótems de huesos en puertas y caminos, jaulas y horca en la plaza mayor,
     controles en las puertas, hogueras en las zonas dañadas, fosas abiertas en el
     camposanto y lo que rodea al edificio donde se levanta a los muertos.
   aplicar(m, plan, util) modifica el modelo; svgRio(m) y svgDecorados(m) lo dibujan.
============================================================================= */
(function (raiz) {
  function azar(semilla) {
    let s = semilla >>> 0;
    return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function distSeg(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1; let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2; t = Math.max(0, Math.min(1, t)); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); }
  function distLinea(p, pts) { let m = Infinity; for (let i = 1; i < pts.length; i++) m = Math.min(m, distSeg(p, pts[i - 1], pts[i])); return m; }
  function cruce(a, b, c, d) { const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0]; if (Math.abs(den) < 1e-9) return null; const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + r[0] * t, a[1] + r[1] * t, Math.atan2(r[1], r[0])] : null; }

  function aplicar(m, plan, U) {
    const rnd = azar((plan.semilla || 1) * 13 + 977), decorados = [], escombros = [], puentes = [];
    const enEdificio = p => m.edificios.some(e => U.dentro(p, e.poly));
    const quitarEdificios = prueba => { const fuera = new Set(); m.edificios = m.edificios.filter(e => { if (prueba(e)) { fuera.add(e); return false; } return true; }); return fuera; };

    /* ---------- río ---------- */
    let rio = null;
    if (plan.rio) {
      // meandros: cada tramo se subdivide y se desplaza de lado con una onda que cambia de fase
      const base = [plan.rio.puntos[0]], amp = plan.rio.meandros == null ? 34 : plan.rio.meandros;
      for (let i = 1; i < plan.rio.puntos.length; i++) {
        const a = plan.rio.puntos[i - 1], b = plan.rio.puntos[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(L / 60)), nx = -(b[1] - a[1]) / (L || 1), ny = (b[0] - a[0]) / (L || 1), fase = rnd() * 6.28;
        for (let k = 1; k <= n; k++) { const t = k / n, d = k === n ? 0 : Math.sin(t * Math.PI * 2 + fase) * amp * (0.6 + rnd() * 0.5); base.push([a[0] + (b[0] - a[0]) * t + nx * d, a[1] + (b[1] - a[1]) * t + ny * d]); }
      }
      const w = plan.rio.ancho || 24, margen = w / 2 + 3;
      let pts = U.chaikin(base, 3, false);
      // el río rodea monumentos, palacio y plaza: los puntos que se acercan demasiado se empujan hacia fuera
      const obstaculos = [];
      for (const mo of m.monumentos) for (const f of mo.formas || []) if (f.poly && f.poly.length >= 3) obstaculos.push(f.poly);
      if (m.fortaleza && m.fortaleza.recinto) obstaculos.push(m.fortaleza.recinto);
      if (m.plaza && m.plaza.pavimento && m.plaza.pavimento.length >= 3) obstaculos.push(m.plaza.pavimento);
      const holgura = w / 2 + 6;
      for (let vuelta = 0; vuelta < 10; vuelta++) {
        let movido = false;
        pts = pts.map((q, i) => {
          if (i === 0 || i === pts.length - 1) return q;
          let r = q;
          for (const o of obstaculos) {
            const dentro = U.dentro(r, o), d = U.distBorde(r, o);
            if (!dentro && d >= holgura) continue;
            const c = U.centroide(o); let dx = r[0] - c[0], dy = r[1] - c[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
            const empuje = (dentro ? d + holgura : holgura - d) + 1;
            r = [r[0] + dx * empuje, r[1] + dy * empuje]; movido = true;
          }
          return r;
        });
        // suavizado: cada punto se acerca a la media de sus vecinos para que el río no se quiebre
        pts = pts.map((q, i) => (i === 0 || i === pts.length - 1) ? q : [q[0] * 0.5 + (pts[i - 1][0] + pts[i + 1][0]) * 0.25, q[1] * 0.5 + (pts[i - 1][1] + pts[i + 1][1]) * 0.25]);
        if (!movido) break;
      }
      quitarEdificios(e => e.poly.concat([U.centroide(e.poly)]).some(q => distLinea(q, pts) < margen));
      m.copas = m.copas.filter(c => distLinea(c, pts) > w / 2 + c[2] * 0.6);
      m.establecimientos = m.establecimientos.filter(t => distLinea([t.x, t.y], pts) > margen);
      m.chimeneas = m.chimeneas.filter(c => distLinea(c, pts) > margen);
      m.toldos = m.toldos.filter(t => distLinea([(t[0][0] + t[1][0]) / 2, (t[0][1] + t[1][1]) / 2], pts) > margen);
      m.soportales = (m.soportales || []).map(t => t.filter(q => distLinea(q, pts) > margen)).filter(t => t.length > 1);
      m.carretas = (m.carretas || []).filter(c => distLinea(c, pts) > margen);
      // la muralla vieja no cruza el agua (sus restos se quedan en las orillas)
      m.murallaVieja = (m.murallaVieja || []).filter(([a, b]) => ![a, b, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]].some(q => distLinea(q, pts) < margen));
      m.torresViejas = (m.torresViejas || []).filter(q => distLinea(q, pts) > margen);
      // puentes: donde un camino o una calle cruza el río
      const cruzar = (a, b, ancho) => { for (let j = 1; j < pts.length; j++) { const x = cruce(a, b, pts[j - 1], pts[j]); if (x && !puentes.some(p => Math.hypot(p[0] - x[0], p[1] - x[1]) < 14)) puentes.push([x[0], x[1], x[2], ancho]); } };
      for (const c of m.caminos) if (c.puntos) for (let i = 1; i < c.puntos.length; i++) cruzar(c.puntos[i - 1], c.puntos[i], (c.ancho || 5) + 2);
      for (const [a, b] of m.calles) cruzar(a, b, 4);
      // desde dónde baja verde
      let iv = pts.length;
      if (plan.rio.verdeDesde) { let md = Infinity; pts.forEach((q, i) => { const d = Math.hypot(q[0] - plan.rio.verdeDesde[0], q[1] - plan.rio.verdeDesde[1]); if (d < md) { md = d; iv = i; } }); }
      rio = { puntos: pts, ancho: w, verdeDesde: iv };
    }

    /* ---------- daños del asedio ---------- */
    for (const z of plan.danos || []) {
      for (const e of m.edificios) {
        if (e.clase !== "edificio") continue;
        const c = U.centroide(e.poly), d = Math.hypot(c[0] - z.x, c[1] - z.y); if (d > z.r) continue;
        const k = 1 - d / z.r * 0.5, t = rnd();
        if (t < (z.ruina || 0) * k) { e.clase = "ruina"; e.techo = "ruina"; e.altura = 0; for (let i = 0; i < 2; i++) escombros.push([c[0] + (rnd() - 0.5) * 8, c[1] + (rnd() - 0.5) * 8, 1.2 + rnd() * 1.8]); }
        else if (t < ((z.ruina || 0) + (z.quemado || 0)) * k) { e.quemado = true; e.color = ["#5e554d", "#6a5f55", "#544c45"][Math.floor(rnd() * 3)]; e.techo = "quemado"; e.altura = Math.max(1, e.altura - 1); }
      }
    }
    const rotos = m.edificios.filter(e => e.clase === "ruina" || e.quemado);
    m.establecimientos = m.establecimientos.filter(t => !rotos.some(e => U.dentro([t.x, t.y], e.poly)));
    m.chimeneas = m.chimeneas.filter(c => !rotos.some(e => U.dentro(c, e.poly)));
    m.toldos = m.toldos.filter(t => !rotos.some(e => U.dentro(t[0], e.poly) || U.dentro(t[1], e.poly) || U.distBorde(t[0], e.poly) < 0.5));

    /* ---------- ocupación ---------- */
    const O = plan.ocupacion;
    if (O) {
      const C = plan.centro || [plan.ancho / 2, plan.alto / 2], dentroCiudad = p => Math.hypot(p[0] - C[0], p[1] - C[1]) < (plan.intramuros || 460) * 1.05;
      const poner = (tipo, x, y, ang = 0, extra) => { decorados.push({ tipo, x, y, ang, ...(extra || {}) }); };
      const despejar = (x, y, r) => quitarEdificios(e => U.dentro([x, y], e.poly) || U.distBorde([x, y], e.poly) < r);
      // puertas: tótems a los dos lados por dentro, control y estandarte por fuera
      for (const [x, y, a] of m.puertas) {
        let ix = C[0] - x, iy = C[1] - y; const l = Math.hypot(ix, iy) || 1; ix /= l; iy /= l;
        const tx = Math.cos(a), ty = Math.sin(a);
        for (const lado of [-1, 1]) { const px = x + tx * 10 * lado + ix * 12, py = y + ty * 10 * lado + iy * 12; despejar(px, py, 2.5); poner("totem", px, py, a); }
        poner("control", x - ix * 16, y - iy * 16, a);
        poner("estandarte", x - ix * 9 + tx * 13, y - iy * 9 + ty * 13, a);
      }
      // caminos dentro de la muralla: un tótem cada tanto, a un lado y a otro
      if (O.totems) for (const c of m.caminos) {
        if (!c.puntos || c.puntos.length < 2) continue;
        let acum = 0, lado = 1;
        for (let i = 1; i < c.puntos.length; i++) {
          const a = c.puntos[i - 1], b = c.puntos[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
          for (let t = 0; t < L; t += 6) {
            acum += 6; if (acum < (O.cadaTotem || 120)) continue; acum = 0;
            const p = [a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L]; if (!dentroCiudad(p)) continue;
            const nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, d = (c.ancho || 5) / 2 + 3, q = [p[0] + nx * d * lado, p[1] + ny * d * lado]; lado = -lado;
            if (rio && distLinea(q, rio.puntos) < rio.ancho / 2 + 3) continue;
            despejar(q[0], q[1], 2.2); poner("totem", q[0], q[1], Math.atan2(ny, nx));
          }
        }
      }
      // plaza mayor: jaulas en corro y la horca; fuera los puestos que estorban
      if (m.plaza && m.plaza.fuente) {
        const [fx, fy] = m.plaza.fuente, n = O.jaulas || 8, sitios = [];
        for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, r = O.radioJaulas || 17; sitios.push(["jaula", fx + Math.cos(a) * r, fy + Math.sin(a) * r, a]); }
        for (let k = 0; k < (O.horcas || 0); k++) { const a = Math.PI / 2 + k * Math.PI; sitios.push(["horca", fx + Math.cos(a) * 28, fy + Math.sin(a) * 28, a + Math.PI / 2]); }
        for (const [t, x, y, a] of sitios) poner(t, x, y, a);
        m.puestos = (m.puestos || []).filter(p => !sitios.some(([, x, y]) => Math.hypot(p[0] - x, p[1] - y) < 6));
      }
      // hogueras en las zonas dañadas, donde no haya casas
      for (const z of plan.danos || []) for (let k = 0, puestas = 0; k < 60 && puestas < (z.hogueras || 0); k++) {
        const a = rnd() * 6.28, d = Math.sqrt(rnd()) * z.r * 0.8, p = [z.x + Math.cos(a) * d, z.y + Math.sin(a) * d];
        if (enEdificio(p) || m.edificios.some(e => U.distBorde(p, e.poly) < 3) || (rio && distLinea(p, rio.puntos) < rio.ancho / 2 + 4)) continue;
        poner("hoguera", p[0], p[1], 0); puestas++;
      }
      // camposanto: buena parte de las tumbas, abiertas
      if (O.fosas) { const quedan = []; for (const t of m.tumbas) { if (rnd() < O.fosas) poner("fosa", t[0], t[1], t[2]); else quedan.push(t); } m.tumbas = quedan; }
      // el edificio donde se levanta a los muertos: tótems alrededor, hogueras verdes y carros de cadáveres
      if (O.alzadero) {
        const mo = m.monumentos.find(x => x.id === O.alzadero);
        if (mo && mo.centro) {
          const [cx, cy] = mo.centro, R = O.radioAlzadero || 44;
          for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28 + 0.2, q = [cx + Math.cos(a) * R, cy + Math.sin(a) * R]; if (enEdificio(q)) continue; poner(k % 2 ? "totem" : "hoguera", q[0], q[1], a, k % 2 ? null : { verde: true }); }
          for (let k = 0; k < 3; k++) { const a = rnd() * 6.28, q = [cx + Math.cos(a) * (R + 10), cy + Math.sin(a) * (R + 10)]; if (enEdificio(q)) continue; poner("carro", q[0], q[1], a + 1.57); }
        }
      }
      // estandartes de Osses en las torres de la muralla (uno de cada tres)
      if (O.estandartes) m.torres.forEach(([x, y], i) => { if (i % 3 === 0) poner("estandarte-torre", x, y, 0); });
    }
    m.extras = { rio, puentes, decorados, escombros, colores: plan.estandarte || { fondo: "#3d3a38", franja: "#9a9486" } };
  }

  /* ---------------- dibujo ---------------- */
  const f1 = n => Math.round(n * 10) / 10;
  const camino = pts => pts.map((q, i) => (i ? "L" : "M") + f1(q[0]) + " " + f1(q[1])).join("");
  const circ = (x, y, r) => `M${f1(x - r)} ${f1(y)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0`;
  function svgRio(m) {
    const R = m.extras && m.extras.rio; if (!R) return "";
    const w = R.ancho, sano = R.puntos.slice(0, R.verdeDesde + 1), verde = R.puntos.slice(Math.max(0, R.verdeDesde - 1));
    const out = [`<path d="${camino(R.puntos)}" fill="none" stroke="#6b6250" stroke-width="${w + 7}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".75"/>`];
    if (sano.length > 1) out.push(`<path d="${camino(sano)}" fill="none" stroke="#7f9ab0" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/><path d="${camino(sano)}" fill="none" stroke="#c6d6e2" stroke-width="${w * 0.12}" stroke-dasharray="9 14" stroke-linecap="round" stroke-opacity=".6"/>`);
    if (verde.length > 1) out.push(`<path d="${camino(verde)}" fill="none" stroke="#9fd25a" stroke-width="${w + 10}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".18"/><path d="${camino(verde)}" fill="none" stroke="#6f9c3e" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/><path d="${camino(verde)}" fill="none" stroke="#c4ec7a" stroke-width="${w * 0.14}" stroke-dasharray="5 11" stroke-linecap="round" stroke-opacity=".75"/>`);
    return out.join("");
  }
  function svgPuentes(m) {
    const P = (m.extras && m.extras.puentes) || []; if (!P.length) return "";
    return `<path d="${P.map(([x, y, a, w]) => { const c = Math.cos(a), s = Math.sin(a), L = (m.extras.rio.ancho || 24) / 2 + 4; return camino([[-L, -w / 2], [L, -w / 2], [L, w / 2], [-L, w / 2], [-L, -w / 2]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c])); }).join("")}" fill="#d8ccae" stroke="#5f5648" stroke-width=".8"/>`;
  }
  function svgDecorados(m) {
    const X = m.extras; if (!X) return "";
    const out = [], col = X.colores;
    if (X.escombros.length) out.push(`<path d="${X.escombros.map(([x, y, r]) => circ(x, y, r)).join("")}" fill="#a8a090" stroke="#6b6458" stroke-width=".4"/>`);
    const por = t => X.decorados.filter(d => d.tipo === t);
    const fosas = por("fosa"); if (fosas.length) out.push(`<path d="${fosas.map(({ x, y, ang }) => { const c = Math.cos(ang), s = Math.sin(ang); return camino([[-1.3, -2.2], [1.3, -2.2], [1.3, 2.2], [-1.3, 2.2], [-1.3, -2.2]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c])); }).join("")}" fill="#2e2620" stroke="#6b5a48" stroke-width=".5"/>`);
    const hog = por("hoguera"); if (hog.length) out.push(`<g>${hog.map(({ x, y, verde }) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="6" fill="${verde ? "#b7f06a" : "#f2a44a"}" opacity=".3"/><circle cx="${f1(x)}" cy="${f1(y)}" r="2.6" fill="${verde ? "#8fd14a" : "#e07a2e"}" stroke="#3a2a20" stroke-width=".6"/>`).join("")}</g>`);
    const tot = por("totem"); if (tot.length) out.push(`<path d="${tot.map(({ x, y }) => circ(x, y, 1.9)).join("")}" fill="#ece4d2" stroke="#3a3430" stroke-width=".7"/><path d="${tot.map(({ x, y }) => circ(x, y, 0.7)).join("")}" fill="#3a3430"/>`);
    const jau = por("jaula"); if (jau.length) out.push(`<path d="${jau.map(({ x, y }) => camino([[x - 2, y - 2], [x + 2, y - 2], [x + 2, y + 2], [x - 2, y + 2], [x - 2, y - 2], [x, y - 2], [x, y + 2]])).join("")}" fill="#3a3430" fill-opacity=".25" stroke="#2a2628" stroke-width=".7"/>`);
    const hor = por("horca"); if (hor.length) out.push(`<path d="${hor.map(({ x, y, ang }) => { const c = Math.cos(ang), s = Math.sin(ang); return camino([[-4, 0], [4, 0]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c])) + camino([[4, 0], [4, 3]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c])); }).join("")}" fill="none" stroke="#3a2c22" stroke-width="1.4" stroke-linecap="round"/>`);
    const con = por("control"); if (con.length) out.push(`<path d="${con.map(({ x, y, ang }) => { const c = Math.cos(ang), s = Math.sin(ang); return camino([[-6, 0], [6, 0]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c])); }).join("")}" fill="none" stroke="#5a4636" stroke-width="2.2"/><path d="${con.map(({ x, y, ang }) => { const c = Math.cos(ang), s = Math.sin(ang); return [[-4, -1.5], [0, -1.5], [4, -1.5]].map(([u, v]) => circ(x + u * c - v * s, y + u * s + v * c, 0.9)).join(""); }).join("")}" fill="#ece4d2"/>`);
    const est = por("estandarte").concat(por("estandarte-torre")); if (est.length) out.push(`<path d="${est.map(({ x, y }) => camino([[x, y], [x, y - 6], [x + 4.5, y - 4.8], [x, y - 3.6]])).join("")}" fill="${col.fondo}" stroke="${col.franja}" stroke-width=".6"/>`);
    const car = por("carro"); if (car.length) out.push(`<path d="${car.map(({ x, y, ang }) => { const c = Math.cos(ang), s = Math.sin(ang); return camino([[-2.4, -1.4], [2.4, -1.4], [2.4, 1.4], [-2.4, 1.4], [-2.4, -1.4]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c])); }).join("")}" fill="#6b5a46" stroke="#3a2c22" stroke-width=".5"/>`);
    return out.join("");
  }

  const API = { aplicar, svgRio, svgPuentes, svgDecorados };
  if (typeof module === "object" && module.exports) module.exports = API; else raiz.PlanoOcupacion = API;
})(typeof window !== "undefined" ? window : globalThis);
