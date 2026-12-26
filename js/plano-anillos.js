/* =============================================================================
   GENERADOR DE CIUDADES DE ANILLOS (lo usa js/plano-generador.js cuando plan.tipo es "anillos")
   Hecho para Nigrastel. La ciudad crece hacia fuera como los anillos de un tronco: un núcleo
   viejo e irregular alrededor del palacio y, a su alrededor, una muralla por cada conquista,
   cada una algo descentrada respecto a la anterior. Entre muralla y muralla, manzanas en
   cuadrícula con casas de vecindad alrededor de un patio (cuanto más nuevo el anillo, más
   regular). Las calzadas salen rectas del palacio y atraviesan cada muralla por una puerta;
   en la vía principal, cada puerta es un arco. El último anillo está en obras. Fuera, los
   campamentos de las legiones, los campos y los caminos.
   generar(plan) → modelo compatible con el visor y la maqueta
   svg(modelo, opciones) → dibujo del plano
============================================================================= */
(function (raiz) {
  function azar(semilla) {
    let s = semilla >>> 0;
    return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const TAU = Math.PI * 2, grados = g => g * Math.PI / 180;
  const centroide = p => p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length], [0, 0]);
  const distSeg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1; let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l; t = Math.max(0, Math.min(1, t)); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); };
  const difAng = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const norm = a => ((a % TAU) + TAU) % TAU;
  const entre = (a, a0, a1) => { a = norm(a); a0 = norm(a0); a1 = norm(a1); return a0 <= a1 ? a >= a0 && a <= a1 : a >= a0 || a <= a1; };

  function generar(plan) {
    const W = plan.ancho, H = plan.alto, C = plan.centro, rnd = azar(plan.semilla || 1);
    const A = plan.anillos;   // [{ R, ondula, desplaza:[dx,dy], nombre, ... }]
    // ---------- las murallas: curvas cerradas, cada una descentrada ----------
    const anillos = A.map((a, k) => {
      const c = [C[0] + (a.desplaza ? a.desplaza[0] : 0), C[1] + (a.desplaza ? a.desplaza[1] : 0)];
      const f1 = rnd() * TAU, f2 = rnd() * TAU, f3 = rnd() * TAU, o = a.ondula == null ? 0.05 : a.ondula;
      const radio = t => a.R * (1 + o * Math.sin(2 * t + f1) + o * 0.6 * Math.sin(3 * t + f2) + o * 0.35 * Math.sin(5 * t + f3));
      const curva = Array.from({ length: 200 }, (_, i) => { const t = i / 200 * TAU, r = radio(t); return [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r]; });
      return { k, c, R: a.R, radio, curva, nombre: a.nombre, id: a.id || "anillo-" + k, obra: a.obra || null, alto: a.alto || 16 + k * 2, grosor: a.grosor || 6 + k * 0.6, puertas: [], torres: [] };
    });
    const nA = anillos.length;
    // dentro de la muralla k, con un margen en metros (positivo = más hacia dentro)
    const dentro = (p, k, margen = 0) => { const a = anillos[k], t = Math.atan2(p[1] - a.c[1], p[0] - a.c[0]); return Math.hypot(p[0] - a.c[0], p[1] - a.c[1]) < a.radio(t) - margen; };
    const banda = p => { for (let k = 0; k < nA; k++) if (dentro(p, k)) return k; return nA; };   // 0 = núcleo, nA = fuera
    const sobreMuro = (p, k) => { const a = anillos[k], t = Math.atan2(p[1] - a.c[1], p[0] - a.c[0]); return [a.c[0] + Math.cos(t) * a.radio(t), a.c[1] + Math.sin(t) * a.radio(t)]; };
    const enObra = (k, t) => anillos[k].obra && entre(t, grados(anillos[k].obra.desde), grados(anillos[k].obra.hasta));

    // dónde corta a la muralla k una recta que sale del palacio en la dirección dir (búsqueda binaria)
    const cruce = (dir, k) => { let lo = 0, hi = 3000; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (dentro([C[0] + dir[0] * m, C[1] + dir[1] * m], k)) lo = m; else hi = m; } return [C[0] + dir[0] * lo, C[1] + dir[1] * lo]; };
    // ---------- calzadas: rectas desde el palacio, con una puerta en cada muralla ----------
    const calzadas = (plan.calzadas || []).map(z => {
      const ang = grados(z.angulo), dir = [Math.cos(ang), Math.sin(ang)], ini = [C[0] + dir[0] * (plan.palacio.radio + 10), C[1] + dir[1] * (plan.palacio.radio + 10)];
      const fin = z.hacia || [C[0] + dir[0] * 3000, C[1] + dir[1] * 3000];
      // la calzada va recta hasta la última muralla y desde ahí, recta también, a su destino
      const ultima = cruce(dir, nA - 1);
      const sal = [ultima[0] + dir[0] * 40, ultima[1] + dir[1] * 40];
      return { ...z, ang, dir, puntos: [ini, ultima, sal, fin], ancho: z.ancho || (z.principal ? 16 : 11) };
    });
    calzadas.forEach(z => anillos.forEach(a => { const p = cruce(z.dir, a.k); a.puertas.push({ p, ang: z.ang + Math.PI / 2, arco: !!z.principal, calzada: z.id }); }));
    const cercaCalzada = (p, m) => calzadas.some(z => distSeg(p, z.puntos[0], z.puntos[2]) < z.ancho / 2 + m);
    // si un polígono (una manzana) toca la franja de alguna calzada: no basta con mirar las esquinas, la calzada puede cruzarlo por el medio
    const cruzan = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b); };
    const polyEnCalzada = (poly, m, i0 = 0, i1 = 2) => calzadas.some(z => { const a = z.puntos[i0], b = z.puntos[i1], w = z.ancho / 2 + m; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; if (cruzan(p, q, a, b) || distSeg(p, a, b) < w || distSeg(a, p, q) < w || distSeg(b, p, q) < w) return true; } return false; });
    // torres a lo largo de cada muralla, salvo en las puertas y en el tramo en obras
    anillos.forEach(a => {
      const paso = Math.max(10, Math.round(200 * 55 / (TAU * a.R)));
      for (let i = 0; i < a.curva.length; i += paso) { const p = a.curva[i], t = i / 200 * TAU; if (a.puertas.some(q => Math.hypot(q.p[0] - p[0], q.p[1] - p[1]) < 30) || enObra(a.k, t)) continue; a.torres.push(p); }
    });

    // ---------- palacio de la Corona ----------
    const PZ = plan.palacio, palacio = { centro: C, radio: PZ.radio, torre: PZ.torre || 22, patio: PZ.patio || 0.55 };

    // ---------- manzanas y casas ----------
    const barrios = plan.barrios || [];
    const barrioDe = (p, k) => barrios.find(b => b.banda === k && (b.desde == null || entre(Math.atan2(p[1] - C[1], p[0] - C[0]), grados(b.desde), grados(b.hasta))));
    const edificios = [], manzanas = [], plazas = [], chimeneas = [], forjas = [], calles = [], establecimientos = [], sitios = [], puestos = [];
    let nE = 0;
    const estilo = (b, k) => {
      const E = (b && b.estilo) || {}, al = E.alturas || [Math.max(1, 4 - k), Math.max(2, 5 - k)];
      const t = E.techos || ["#b07a64", "#a4786a", "#b8866e", "#9c8282"], pa = E.paredes || ["#6e6662", "#625a56", "#7a716b", "#58514d"];
      return { color: t[Math.floor(rnd() * t.length)], pared: pa[Math.floor(rnd() * pa.length)], altura: al[0] + Math.floor(rnd() * (al[1] - al[0] + 1)), techo: E.techo || (rnd() < 0.55 ? "cuatro-aguas" : "dos-aguas"), piedra: false };
    };
    const rect = (cx, cy, u, v, ang) => { const c = Math.cos(ang), s = Math.sin(ang); return [[-u, -v], [u, -v], [u, v], [-u, v]].map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]); };
    const libre = (poly, k, marDentro, marFuera) => poly.every(q => dentro(q, k, marDentro) && (k === 0 || !dentro(q, k - 1, -marFuera))) && !polyEnCalzada(poly, 3) && !poly.some(q => Math.hypot(q[0] - C[0], q[1] - C[1]) < palacio.radio + 18);
    const PL = (plan.plazas || []).map(p => ({ ...p }));
    for (let k = 0; k < nA; k++) {
      const a = A[k], ang = grados(a.giroCuadricula || 0), bw = a.manzana ? a.manzana[0] : 58, bh = a.manzana ? a.manzana[1] : 46, sw = a.calle || 7, jit = a.desorden || 0;
      const c = Math.cos(ang), s = Math.sin(ang), aMundo = (u, v) => [C[0] + u * c - v * s, C[1] + u * s + v * c];
      const ext = anillos[k].R * 1.35, ni = Math.ceil(ext / (bw + sw)), nj = Math.ceil(ext / (bh + sw));
      // las manzanas que no caben enteras junto a una muralla se parten en mitades y cuartos
      const trozos = [];
      for (let i = -ni; i <= ni; i++) for (let j = -nj; j <= nj; j++) {
        const u0 = i * (bw + sw) + sw / 2 + (rnd() - 0.5) * jit, v0 = j * (bh + sw) + sw / 2 + (rnd() - 0.5) * jit, w = bw - rnd() * jit * 0.6, h = bh - rnd() * jit * 0.6;
        const probar = (u0, v0, w, h, nivel) => {
          const poly = [aMundo(u0, v0), aMundo(u0 + w, v0), aMundo(u0 + w, v0 + h), aMundo(u0, v0 + h)];
          if (libre(poly, k, 10, 7)) { trozos.push([u0, v0, w, h]); return; }
          if (nivel >= 2 || !poly.some(q => dentro(q, k, 10) && (k === 0 || !dentro(q, k - 1, -7)))) return;
          if (w >= h) { const m2 = (w - sw) / 2; probar(u0, v0, m2, h, nivel + 1); probar(u0 + m2 + sw, v0, m2, h, nivel + 1); }
          else { const m2 = (h - sw) / 2; probar(u0, v0, w, m2, nivel + 1); probar(u0, v0 + m2 + sw, w, m2, nivel + 1); }
        };
        probar(u0, v0, w, h, 0);
      }
      for (const [u0, v0, w, h] of trozos) {
        const cen = aMundo(u0 + w / 2, v0 + h / 2);
        const poly = [aMundo(u0, v0), aMundo(u0 + w, v0), aMundo(u0 + w, v0 + h), aMundo(u0, v0 + h)];
        // calles alrededor (para la gente): los cuatro lados de la manzana, a media calle
        const m = sw / 2, ca = [aMundo(u0 - m, v0 - m), aMundo(u0 + w + m, v0 - m), aMundo(u0 + w + m, v0 + h + m), aMundo(u0 - m, v0 + h + m)];
        for (let e = 0; e < 4; e++) calles.push([ca[e], ca[(e + 1) % 4]]);
        const b = barrioDe(cen, k);
        const pz = PL.find(p => p.banda === k && Math.hypot(cen[0] - p.centro[0], cen[1] - p.centro[1]) < (p.radio || Math.max(bw, bh) * 0.75));
        if (pz) { (pz.polys = pz.polys || []).push(poly); pz.ang = ang; if (!plazas.includes(pz)) { plazas.push(pz); sitios.push({ id: "plaza:" + pz.id, centro: pz.centro }); } continue; }
        manzanas.push({ poly, barrio: b ? b.id : null, banda: k });
        const tipo = b ? b.tipo : "vecindad";
        if (tipo === "forjas") {
          // naves de forja con chimeneas altas
          const n = rnd() < 0.5 ? 1 : 2;
          for (let q = 0; q < n; q++) {
            const pu = u0 + 3 + q * (w - 6) / n, pw = (w - 6) / n - 3, ph = h - 8;
            const p = [aMundo(pu, v0 + 4), aMundo(pu + pw, v0 + 4), aMundo(pu + pw, v0 + 4 + ph), aMundo(pu, v0 + 4 + ph)];
            edificios.push(Object.assign({ id: "e" + (nE++), poly: p, barrio: b ? b.id : null, tipo: "forjas", clase: "edificio" }, estilo(b, k), { altura: 2, techo: "dos-aguas" }));
            const ch = aMundo(pu + pw * (0.2 + rnd() * 0.6), v0 + 4 + ph * (0.25 + rnd() * 0.5)); forjas.push({ x: ch[0], y: ch[1], alto: 24 + rnd() * 16 });
          }
          continue;
        }
        if (tipo === "domus") {
          // casas grandes de una pieza con patio
          const p = [aMundo(u0 + 2, v0 + 2), aMundo(u0 + w - 2, v0 + 2), aMundo(u0 + w - 2, v0 + h - 2), aMundo(u0 + 2, v0 + h - 2)];
          const pi = [aMundo(u0 + w * 0.3, v0 + h * 0.3), aMundo(u0 + w * 0.7, v0 + h * 0.3), aMundo(u0 + w * 0.7, v0 + h * 0.7), aMundo(u0 + w * 0.3, v0 + h * 0.7)];
          edificios.push(Object.assign({ id: "e" + (nE++), poly: p, barrio: b ? b.id : null, tipo: "domus", clase: "edificio", patio: pi }, estilo(b, k)));
          continue;
        }
        if (tipo === "cuartel") {
          // barracones largos en filas
          for (let q = 0; q < 3; q++) { const vv = v0 + 3 + q * (h - 6) / 3, p = [aMundo(u0 + 3, vv), aMundo(u0 + w - 3, vv), aMundo(u0 + w - 3, vv + (h - 6) / 3 - 4), aMundo(u0 + 3, vv + (h - 6) / 3 - 4)]; edificios.push(Object.assign({ id: "e" + (nE++), poly: p, barrio: b ? b.id : null, tipo: "cuartel", clase: "edificio" }, estilo(b, k), { altura: 2, techo: "dos-aguas" })); }
          continue;
        }
        // casas de vecindad alrededor de un patio
        const d = Math.min(12, Math.min(w, h) / 3), lote = (b && b.lote) || 11, vacio = (b && b.vacio) || 0.05;
        const tiras = [[u0, v0, w, d, true], [u0, v0 + h - d, w, d, true], [u0, v0 + d, d, h - 2 * d, false], [u0 + w - d, v0 + d, d, h - 2 * d, false]];
        for (const [tu, tv, tw, th, horiz] of tiras) {
          const L = horiz ? tw : th, n = Math.max(1, Math.round(L / lote));
          for (let q = 0; q < n; q++) {
            if (rnd() < vacio) continue;
            const p = horiz ? [aMundo(tu + q * L / n + 0.35, tv + 0.35), aMundo(tu + (q + 1) * L / n - 0.35, tv + 0.35), aMundo(tu + (q + 1) * L / n - 0.35, tv + th - 0.35), aMundo(tu + q * L / n + 0.35, tv + th - 0.35)]
                            : [aMundo(tu + 0.35, tv + q * L / n + 0.35), aMundo(tu + tw - 0.35, tv + q * L / n + 0.35), aMundo(tu + tw - 0.35, tv + (q + 1) * L / n - 0.35), aMundo(tu + 0.35, tv + (q + 1) * L / n - 0.35)];
            edificios.push(Object.assign({ id: "e" + (nE++), poly: p, barrio: b ? b.id : null, tipo, clase: "edificio" }, estilo(b, k)));
          }
        }
      }
    }
    // comercios por barrio
    const CAT = plan.comercios || {};
    for (const b of barrios) { const cat = CAT[b.comercio || b.tipo]; if (!cat) continue; const lista = edificios.filter(e => e.barrio === b.id); for (const [tipo, n] of Object.entries(cat)) for (let t = 0; t < n && lista.length; t++) { const e = lista.splice(Math.floor(rnd() * lista.length), 1)[0]; const c = centroide(e.poly); establecimientos.push({ id: "t-" + e.id, tipo, x: c[0], y: c[1], barrio: b.id, edificio: e.id }); } }
    // puestos en las plazas de mercado
    for (const p of plazas) if (p.mercado) for (const pol of p.polys) { const c = centroide(pol); for (let q = 0; q < 14; q++) { const x = c[0] + (rnd() - 0.5) * 40, y = c[1] + (rnd() - 0.5) * 30; puestos.push([x, y, 2 + rnd(), p.ang, Math.floor(rnd() * 4)]); } }

    // ---------- arcos de la vía principal y obras del último anillo ----------
    const principal = calzadas.find(z => z.principal);
    const arcos = principal ? anillos.map(a => a.puertas.find(q => q.calzada === principal.id)).filter(Boolean).map((q, i) => ({ x: q.p[0], y: q.p[1], ang: q.ang, anillo: i })) : [];
    const obras = { andamios: [], gruas: [], bloques: [] };
    anillos.forEach(a => {
      if (!a.obra) return;
      for (let i = 0; i < a.curva.length; i++) { const t = i / 200 * TAU; if (!enObra(a.k, t)) continue; if (i % 3 === 0) obras.andamios.push(a.curva[i]); if (i % 17 === 5) { const p = a.curva[i], d = Math.hypot(p[0] - a.c[0], p[1] - a.c[1]); obras.gruas.push([p[0] + (p[0] - a.c[0]) / d * 14, p[1] + (p[1] - a.c[1]) / d * 14]); } if (i % 6 === 2) { const p = a.curva[i], d = Math.hypot(p[0] - a.c[0], p[1] - a.c[1]); obras.bloques.push([p[0] + (p[0] - a.c[0]) / d * (22 + rnd() * 20), p[1] + (p[1] - a.c[1]) / d * (22 + rnd() * 20), rnd() * TAU]); } }
      const t0 = grados((a.obra.desde + a.obra.hasta + (a.obra.hasta < a.obra.desde ? 360 : 0)) / 2); sitios.push({ id: "obras", centro: sobreMuro([C[0] + Math.cos(t0) * 9999, C[1] + Math.sin(t0) * 9999], a.k) });
    });

    // ---------- fuera: campamentos de las legiones, campos y árboles ----------
    const rFuera = p => !dentro(p, nA - 1, -30);
    const campamentos = (plan.campamentos || []).map(cm => {
      const ang = grados(cm.giro || 0), poly = rect(cm.x, cm.y, cm.ancho / 2, cm.alto / 2, ang), tiendas = [];
      for (let u = -cm.ancho / 2 + 14; u < cm.ancho / 2 - 10; u += 9) for (let v = -cm.alto / 2 + 12; v < cm.alto / 2 - 10; v += 7) {
        if (Math.abs(u) < 22 && Math.abs(v) < 16) continue;   // la tienda del mando en el centro
        if (Math.abs(u) < 5 || Math.abs(v) < 4) continue;   // las dos calles del campamento
        const c = Math.cos(ang), s = Math.sin(ang); tiendas.push([cm.x + u * c - v * s, cm.y + u * s + v * c, ang]);
      }
      sitios.push({ id: "campamento:" + cm.id, centro: [cm.x, cm.y] });
      return { ...cm, ang, poly, tiendas, mando: rect(cm.x, cm.y, 14, 9, ang) };
    });
    const enCampo = p => campamentos.some(cm => { const c = Math.cos(-cm.ang), s = Math.sin(-cm.ang), dx = p[0] - cm.x, dy = p[1] - cm.y; return Math.abs(dx * c - dy * s) < cm.ancho / 2 + 20 && Math.abs(dx * s + dy * c) < cm.alto / 2 + 20; });
    const caminos = calzadas.map(z => ({ id: z.id, nombre: z.nombre, destino: z.destino, lugarId: z.lugarId, ancho: z.ancho, puntos: z.puntos }));
    const parcelas = [], copas = [];

    // ---------- alrededores: arrabales, tumbas y miliarios junto a las calzadas, acueducto, campo de armas ----------
    const ocupado = [];   // círculos [x, y, r] donde ya hay algo (los campos no se ponen encima)
    const libreDe = p => !ocupado.some(([x, y, r]) => Math.hypot(p[0] - x, p[1] - y) < r);
    const sepulcros = [], miliarios = [], estatuas = [], soldados = [];
    const estiloArrabal = () => ({ color: ["#a87c64", "#9c7660", "#b08670"][Math.floor(rnd() * 3)], pared: ["#9a8e7e", "#8e8474", "#a69a88"][Math.floor(rnd() * 3)], altura: 1 + Math.floor(rnd() * 2), techo: rnd() < 0.6 ? "dos-aguas" : "cuatro-aguas", piedra: false });
    for (const z of calzadas) {
      const d0 = Math.hypot(z.puntos[1][0] - C[0], z.puntos[1][1] - C[1]), n = [-z.dir[1], z.dir[0]], en = (d, lado) => [C[0] + z.dir[0] * d + n[0] * lado, C[1] + z.dir[1] * d + n[1] * lado];
      const largoArr = z.arrabal == null ? 260 : z.arrabal, largoTum = z.tumbas ? 380 : 0;
      // arrabal: posadas, establos y herrerías a los dos lados del camino
      for (let d = d0 + 45; d < d0 + 45 + largoArr; d += 15) for (const sg of [-1, 1]) {
        if (rnd() < 0.22) continue;
        const c = en(d, sg * (z.ancho / 2 + 4 + 6)), poly = rect(c[0], c[1], 6.4, 5.5, z.ang);
        if (poly.some(q => !rFuera(q) || enCampo(q) || q[0] < 0 || q[1] < 0 || q[0] > W || q[1] > H) || calzadas.some(o => o !== z && distSeg(c, o.puntos[1], o.puntos[3]) < o.ancho / 2 + 14)) continue;
        const e = Object.assign({ id: "e" + (nE++), poly, barrio: "arrabales", tipo: "arrabal", clase: "edificio" }, estiloArrabal()); edificios.push(e); ocupado.push([c[0], c[1], 12]);
        if (rnd() < 0.12) { const t = ["posada", "establo", "herreria", "taberna"][Math.floor(rnd() * 4)]; establecimientos.push({ id: "t-" + e.id, tipo: t, x: c[0], y: c[1], barrio: "arrabales", edificio: e.id }); }
      }
      // tumbas en fila al borde del camino
      for (let d = d0 + 70 + largoArr; d < d0 + 70 + largoArr + largoTum; d += 21) for (const sg of [-1, 1]) {
        if (rnd() < 0.2) continue;
        const c = en(d + (sg > 0 ? 10 : 0), sg * (z.ancho / 2 + 6)); if (c[0] < 10 || c[1] < 10 || c[0] > W - 10 || c[1] > H - 10 || enCampo(c)) continue;
        sepulcros.push([c[0], c[1], z.ang, 2 + rnd() * 2.2, 3 + rnd() * 5, Math.floor(rnd() * 3)]); ocupado.push([c[0], c[1], 9]);
      }
      // miliarios cada cien metros
      for (let d = d0 + 100; d < 3000; d += 100) { const c = en(d, z.ancho / 2 + 1.8); if (c[0] < 0 || c[1] < 0 || c[0] > W || c[1] > H) break; miliarios.push(c); }
      // dos legionarios de piedra a la salida de cada puerta exterior
      for (const sg of [-1, 1]) { const c = en(d0 + 20, sg * (z.ancho / 2 + 6)); estatuas.push([c[0], c[1], z.ang + Math.PI, "legionario", 1.2]); }
    }
    // la avenida de los emperadores: estatuas a los dos lados de la calzada principal, del palacio a la puerta exterior
    if (principal) {
      const z = principal, d0 = Math.hypot(z.puntos[1][0] - C[0], z.puntos[1][1] - C[1]), n = [-z.dir[1], z.dir[0]];
      for (let d = palacio.radio + 34; d < d0 - 20; d += 36) {
        const p = [C[0] + z.dir[0] * d, C[1] + z.dir[1] * d];
        if (anillos.some(a => a.puertas.some(q => q.calzada === z.id && Math.hypot(q.p[0] - p[0], q.p[1] - p[1]) < 26))) continue;
        if (plazas.some(pz => !pz.mercado && Math.hypot(pz.centro[0] - p[0], pz.centro[1] - p[1]) < (pz.radio || 40) + 10)) continue;
        for (const sg of [-1, 1]) estatuas.push([p[0] + n[0] * sg * (z.ancho / 2 + 2.6), p[1] + n[1] * sg * (z.ancho / 2 + 2.6), z.ang + sg * Math.PI / 2, "emperador", 1]);
      }
      for (const sg of [-1, 1]) { const d = palacio.radio + 16; estatuas.push([C[0] + z.dir[0] * d + n[0] * sg * (z.ancho / 2 + 6), C[1] + z.dir[1] * d + n[1] * sg * (z.ancho / 2 + 6), z.ang, "emperador", 2.2]); }
      sitios.push({ id: "avenida", centro: [C[0] + z.dir[0] * (palacio.radio + 120), C[1] + z.dir[1] * (palacio.radio + 120)] });
    }
    // estatua ecuestre en el centro de cada plaza que no es mercado
    for (const pz of plazas) if (!pz.mercado) estatuas.push([pz.centro[0], pz.centro[1], principal ? principal.ang + Math.PI : 0, "ecuestre", 2.6]);
    // acueducto: arcos desde el borde del plano hasta un depósito dentro de la ciudad
    let acueducto = null;
    if (plan.acueducto) {
      const pts = plan.acueducto.puntos, fin = pts[pts.length - 1];
      acueducto = { puntos: pts, alto: plan.acueducto.alto || 18, deposito: fin };
      for (let i = edificios.length - 1; i >= 0; i--) { const c = centroide(edificios[i].poly); if (pts.some((q, k) => k && distSeg(c, pts[k - 1], q) < 11) || Math.hypot(c[0] - fin[0], c[1] - fin[1]) < 18) edificios.splice(i, 1); }
      for (let k = 1; k < pts.length; k++) { const L = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); for (let t = 0; t <= L; t += 20) ocupado.push([pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * t / L, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * t / L, 14]); }
      sitios.push({ id: "acueducto", centro: pts[Math.max(0, pts.length - 2)] }, { id: "deposito", centro: fin });
    }
    // campo de armas: cohortes formadas y una fila de dianas
    let campoArmas = null;
    if (plan.campoArmas) {
      const ca = plan.campoArmas, ang = grados(ca.giro || 0), c = Math.cos(ang), s = Math.sin(ang), aM = (u, v) => [ca.x + u * c - v * s, ca.y + u * s + v * c];
      const bloques = ca.cohortes || 4, dianas = [];
      for (let b = 0; b < bloques; b++) {
        const u0 = -ca.ancho / 2 + 30 + b * (ca.ancho - 60) / bloques;
        for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) { const p = aM(u0 + i * 1.8, -ca.alto / 4 + j * 1.8); soldados.push([p[0], p[1], ang + Math.PI / 2, 0]); }
      }
      for (let i = 0; i < 12; i++) dianas.push(aM(-ca.ancho / 2 + 20 + i * (ca.ancho - 40) / 11, ca.alto / 2 - 10));
      for (let i = 0; i < 12; i++) { const p = aM(-ca.ancho / 2 + 20 + i * (ca.ancho - 40) / 11, ca.alto / 2 - 45); soldados.push([p[0], p[1], ang + Math.PI / 2, 1]); }   // arqueros ante las dianas
      campoArmas = { ...ca, ang, poly: rect(ca.x, ca.y, ca.ancho / 2, ca.alto / 2, ang), dianas };
      ocupado.push([ca.x, ca.y, Math.hypot(ca.ancho, ca.alto) / 2 + 10]);
      sitios.push({ id: "campo-armas", centro: [ca.x, ca.y] });
    }
    // legionarios entre las tiendas de los campamentos
    for (const cm of campamentos) for (let i = 0; i < 70; i++) { const u = (rnd() - 0.5) * (cm.ancho - 30), v = (rnd() < 0.5 ? -1 : 1) * rnd() * 3.5, c = Math.cos(cm.ang), s = Math.sin(cm.ang), dir = rnd() < 0.5; soldados.push([cm.x + (dir ? u : v) * c - (dir ? v : u * 0.7) * s, cm.y + (dir ? u : v) * s + (dir ? v : u * 0.7) * c, rnd() * TAU, 2]); }
    // campos en tiras de anchos distintos, como los repartos de tierra junto a las calzadas; de vez en cuando, una villa
    const libreFuera = q => q.every(rFuera) && q.every(libreDe) && !q.some(p => enCampo(p)) && !polyEnCalzada(q, 6, 1, 3);
    const villas = [];
    for (let x = 0; x < W; x += 150) for (let y = 0; y < H; y += 110) {
      const horiz = rnd() < 0.5, n = 2 + Math.floor(rnd() * 3), cortes = [0]; for (let t = 1; t < n; t++) cortes.push(t / n + (rnd() - 0.5) * 0.12); cortes.push(1);
      for (let t = 0; t < n; t++) {
        const a = cortes[t], b = cortes[t + 1];
        const q = horiz ? [[x + 3, y + 3 + a * 104], [x + 147, y + 3 + a * 104], [x + 147, y + b * 104], [x + 3, y + b * 104]] : [[x + 3 + a * 144, y + 3], [x + b * 144, y + 3], [x + b * 144, y + 107], [x + 3 + a * 144, y + 107]];
        if (!libreFuera(q)) continue;
        if (t === 0 && rnd() < (plan.villas == null ? 0.06 : plan.villas) && villas.every(v => Math.hypot(v[0] - x, v[1] - y) > 260)) {   // villa de labranza: casa con patio, granero y unos árboles
          const c = centroide(q); villas.push(c);
          edificios.push(Object.assign({ id: "e" + (nE++), poly: rect(c[0], c[1], 15, 11, 0), barrio: "villas", tipo: "villa", clase: "edificio", patio: rect(c[0], c[1], 6, 4.5, 0) }, estiloArrabal(), { altura: 1 }));
          edificios.push(Object.assign({ id: "e" + (nE++), poly: rect(c[0] + 26, c[1] + 4, 8, 5, 0), barrio: "villas", tipo: "villa", clase: "edificio" }, estiloArrabal(), { altura: 1, techo: "dos-aguas" }));
          for (let k = 0; k < 6; k++) copas.push([c[0] + (rnd() - 0.5) * 70, c[1] + (rnd() < 0.5 ? -1 : 1) * (16 + rnd() * 10), 3 + rnd() * 2, 0]);
          continue;
        }
        if (rnd() < (plan.campos == null ? 0.7 : plan.campos)) parcelas.push({ poly: q, tono: rnd() });
        else { const c = centroide(q); for (let k = 0; k < 4; k++) copas.push([c[0] + (rnd() - 0.5) * 50, c[1] + (rnd() - 0.5) * 30, 3 + rnd() * 2.5, rnd() < 0.2 ? 3 : 0]); }
      }
    }
    // caminos de fuera de la cuadrícula: las salidas
    const salidas = calzadas.filter(z => !z.sinLetrero).map(z => {
      const pts = z.puntos; let q = pts[3];
      const a = pts[2], b = pts[3]; for (let t = 1; t >= 0; t -= 0.02) { const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; if (p[0] > 120 && p[0] < W - 120 && p[1] > 40 && p[1] < H - 40) { q = p; break; } }
      return { id: z.id, nombre: z.nombre || "", destino: z.destino, lugarId: z.lugarId, punto: q, angulo: Math.atan2(b[1] - a[1], b[0] - a[0]) };
    });

    // ---------- humo de las forjas: manchas que el viento arrastra ----------
    const viento = grados(plan.viento == null ? -20 : plan.viento), humo = [];
    for (const f of forjas.filter((_, i) => i % 2 === 0)) for (let q = 0; q < 3; q++) { const d = 12 + q * 26 + rnd() * 14; humo.push([f.x + Math.cos(viento) * d + (rnd() - 0.5) * 10, f.y + Math.sin(viento) * d + (rnd() - 0.5) * 10, 10 + q * 7 + rnd() * 6]); }

    // ---------- sitios con nombre y etiquetas ----------
    sitios.push({ id: "palacio", centro: C });
    arcos.forEach((a, i) => sitios.push({ id: "arco-" + i, centro: [a.x, a.y] }));
    anillos.forEach(a => { const t = grados(a.etiqueta == null ? 200 : a.etiqueta); sitios.push({ id: "muro:" + a.id, centro: sobreMuro([C[0] + Math.cos(t) * 9999, C[1] + Math.sin(t) * 9999], a.k) }); });
    anillos.forEach(a => a.puertas.forEach(q => { if (a.k === nA - 1) sitios.push({ id: "puerta:" + q.calzada, centro: q.p }); }));
    if (forjas.length) sitios.push({ id: "forjas", centro: centroide(forjas.map(f => [f.x, f.y])) });
    const etiquetasBarrio = [];
    for (const b of barrios) {
      const pts = edificios.filter(e => e.barrio === b.id).map(e => centroide(e.poly)); if (!pts.length) continue;
      let p = centroide(pts);
      if (b.etiqueta != null) { const t = grados(b.etiqueta), k = b.banda, r0 = k ? anillos[k - 1].radio(t) : palacio.radio, r1 = anillos[k].radio(t), r = (r0 + r1) / 2; p = [C[0] + Math.cos(t) * r, C[1] + Math.sin(t) * r]; }
      etiquetasBarrio.push({ id: b.id, nombre: b.nombre, x: p[0], y: p[1], ancho: 300, zona: "ciudad", texto: b.texto || "" });
      sitios.push({ id: "barrio:" + b.id, centro: p });
    }
    for (const e of plan.etiquetasFuera || []) etiquetasBarrio.push({ id: e.id, nombre: e.nombre, x: e.x, y: e.y, ancho: 220, zona: "fuera", texto: e.texto || "" });
    for (const cm of campamentos) if (cm.nombre) etiquetasBarrio.push({ id: cm.id, nombre: cm.nombre, x: cm.x, y: cm.y - cm.alto / 2 - 18, ancho: 200, zona: "fuera", texto: cm.texto || "" });
    const barrioEn = p => { const k = banda(p); const b = barrioDe(p, k); return b ? b.id : ""; };

    return {
      tipo: "anillos", plan, centro: C, anillos, palacio, calzadas, arcos, obras, forjas, humo, campamentos, manzanas, plazas, sitios,
      sepulcros, miliarios, estatuas, soldados, acueducto, campoArmas,
      costa: { tierra: [[0, 0], [W, 0], [W, H], [0, H]], linea: [[-200, H + 250], [W + 200, H + 250]] },
      parcelas, celdas: [], plaza: null, monumentos: [], caminos, calles, edificios, chimeneas, puestos,
      recinto: null, fortaleza: null, muralla: [], torres: [], puertas: [], tapiadas: [], murallaVieja: [], torresViejas: [], muelles: [], barcos: [], islas: [], establecimientos, soportales: [],
      carretas: [], acantilados: [], vallas: [], tumbas: [], surcos: [], copas, etiquetasBarrio, salidas, barrioEn, banda
    };
  }

  /* ---------------- dibujo ---------------- */
  const f1 = n => Math.round(n * 10) / 10;
  const camino = (pts, cerrar) => pts.map((q, i) => (i ? "L" : "M") + f1(q[0]) + " " + f1(q[1])).join("") + (cerrar ? "Z" : "");
  const circ = (x, y, r) => `M${f1(x - r)} ${f1(y)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0`;
  function svg(m, opciones) {
    const o = opciones || {}, P = m.plan, W = P.ancho, H = P.alto, C = m.centro, id = (P.id || "anillos") + "-", out = [];
    const TAU = Math.PI * 2, nA = m.anillos.length;
    out.push(`<defs>
      <radialGradient id="${id}papel" cx=".5" cy=".5" r=".75"><stop offset="0" stop-color="#d8cfba"/><stop offset=".7" stop-color="#cbc0a6"/><stop offset="1" stop-color="#b6aa8e"/></radialGradient>
      <radialGradient id="${id}humo"><stop offset="0" stop-color="#5a5450" stop-opacity=".13"/><stop offset="1" stop-color="#4a4440" stop-opacity="0"/></radialGradient>
      <pattern id="${id}losas" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#a8a092"/><path d="M0 3h6M3 0v3M0 6V3" stroke="#827a6c" stroke-width=".4"/></pattern>
    </defs>`);
    out.push(`<rect x="-60" y="-60" width="${W + 120}" height="${H + 120}" fill="#ada48c"/><rect x="0" y="0" width="${W}" height="${H}" fill="url(#${id}papel)"/>`);
    if (o.ruido) out.push(`<pattern id="${id}ruido" width="160" height="160" patternUnits="userSpaceOnUse"><image href="${o.ruido}" width="160" height="160"/></pattern><rect x="0" y="0" width="${W}" height="${H}" fill="url(#${id}ruido)" opacity=".5"/>`);
    // campos y árboles de fuera
    const tonos = ["#c9bf98", "#c2b88f", "#cec4a0", "#bdb58c"];
    const porTono = {}; m.parcelas.forEach(p => { const t = tonos[Math.floor(p.tono * 4) % 4]; (porTono[t] = porTono[t] || []).push(camino(p.poly, true)); });
    for (const [t, l] of Object.entries(porTono)) out.push(`<path d="${l.join("")}" fill="${t}" stroke="#a49870" stroke-width=".6"/>`);
    out.push(`<path d="${m.copas.map(([x, y, r]) => circ(x + r * .3, y + r * .3, r)).join("")}" fill="#2a2620" fill-opacity=".2"/><path d="${m.copas.map(([x, y, r]) => circ(x, y, r)).join("")}" fill="#7f8f5a" stroke="#4e5a38" stroke-width=".6"/>`);
    // campamentos
    for (const cm of m.campamentos) {
      out.push(`<path d="${camino(cm.poly, true)}" fill="#bdb08c" stroke="#5a4a36" stroke-width="2.6"/>`);
      out.push(`<path d="${cm.tiendas.map(([x, y, a]) => { const c = Math.cos(a), s = Math.sin(a); return camino([[-3, -2], [3, -2], [3, 2], [-3, 2]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]), true); }).join("")}" fill="#e6dcc2" stroke="#7a6a52" stroke-width=".4"/>`);
      out.push(`<path d="${camino(cm.mando, true)}" fill="#8a2a2a" stroke="#3a1a14" stroke-width=".8"/>`);
    }
    // suelo dentro de la última muralla (las calles son lo que queda entre manzanas)
    const ultimo = m.anillos[nA - 1];
    out.push(`<path d="${camino(ultimo.curva, true)}" fill="#c9c0ac"/>`);
    // campo de armas
    if (m.campoArmas) { const ca = m.campoArmas; out.push(`<path d="${camino(ca.poly, true)}" fill="#c8bc96" stroke="#7a6a4e" stroke-width="1.2" stroke-dasharray="5 3"/>`); out.push(`<path d="${ca.dianas.map(([x, y]) => circ(x, y, 2.2)).join("")}" fill="#e6dcc2" stroke="#8a2a2a" stroke-width="1"/>`); }
    if (m.soldados.length) out.push(`<path d="${m.soldados.map(([x, y]) => circ(x, y, 0.55)).join("")}" fill="#8a2a2a"/>`);
    // tumbas junto a las calzadas
    out.push(`<path d="${m.sepulcros.map(([x, y, a, r]) => { const c = Math.cos(a), s = Math.sin(a); return camino([[-r, -r], [r, -r], [r, r], [-r, r]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]), true); }).join("")}" fill="#b4ab98" stroke="#4a4440" stroke-width=".6"/>`);
    // calzadas: por encima del suelo de la ciudad, por debajo de las manzanas
    for (const c of m.caminos) { const d = camino(c.puntos); out.push(`<path d="${d}" fill="none" stroke="#6e665a" stroke-width="${c.ancho + 2.4}" stroke-linecap="square" stroke-opacity=".7"/><path d="${d}" fill="none" stroke="#d4ccb8" stroke-width="${c.ancho}" stroke-linecap="square"/><path d="${d}" fill="none" stroke="#b0a690" stroke-width=".7" stroke-dasharray="1 6"/>`); }
    out.push(`<path d="${m.manzanas.map(z => camino(z.poly, true)).join("")}" fill="#9d9584"/>`);
    for (const p of m.plazas) out.push(`<path d="${p.polys.map(q => camino(q, true)).join("")}" fill="url(#${id}losas)" stroke="#5e584e" stroke-width=".8"/>`);
    // edificios: piedra oscura
    out.push(`<path d="${m.edificios.map(e => camino(e.poly, true)).join("")}" fill="#1a1614" fill-opacity=".3" transform="translate(2.5 3)"/>`);
    const porColor = {}; m.edificios.forEach(e => (porColor[e.color] = porColor[e.color] || []).push(camino(e.poly, true) + (e.patio ? camino(e.patio, true) : "")));
    for (const [c, l] of Object.entries(porColor)) out.push(`<path d="${l.join("")}" fill="${c}" fill-rule="evenodd" stroke="#1e1a1a" stroke-width=".6"/>`);
    // puestos
    const tp = ["#7a5a48", "#6a6050", "#857650", "#6a5040"]; if (m.puestos.length) out.push(m.puestos.map(([x, y, r, a, k]) => { const c = Math.cos(a), s = Math.sin(a); return `<path d="${camino([[-r, -r * .7], [r, -r * .7], [r, r * .7], [-r, r * .7]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]), true)}" fill="${tp[k % 4]}" stroke="#2e2a26" stroke-width=".4"/>`; }).join(""));
    // forjas: boca de la chimenea
    out.push(`<path d="${m.forjas.map(f => circ(f.x, f.y, 2.6)).join("")}" fill="#1a1414" stroke="#c0603a" stroke-width="1"/>`);
    // palacio de la Corona
    const pa = m.palacio; out.push(`<path d="${circ(C[0] + 6, C[1] + 7, pa.radio)}" fill="#000" fill-opacity=".3"/><path d="${circ(C[0], C[1], pa.radio)}" fill="#3a3436" stroke="#141012" stroke-width="2"/><path d="${circ(C[0], C[1], pa.radio * pa.patio)}" fill="#8a8274" stroke="#141012"/><path d="${circ(C[0], C[1], pa.torre)}" fill="#1e1a1c" stroke="#9a8a74" stroke-width="1.6"/><path d="${circ(C[0], C[1], pa.torre * 0.45)}" fill="#c23a3a"/>`);
    // murallas, de dentro afuera: muro, almenas con estandartes, torres y puertas
    for (const a of m.anillos) {
      const tramos = []; let cur = [];
      a.curva.forEach((p, i) => { const t = i / 200 * TAU, obra = a.obra && (function () { const n = x => ((x % TAU) + TAU) % TAU, x = n(t), d = n(a.obra.desde * Math.PI / 180), h = n(a.obra.hasta * Math.PI / 180); return d <= h ? x >= d && x <= h : x >= d || x <= h; })(); if (obra) { if (cur.length > 1) tramos.push(cur); cur = []; } else cur.push(p); });
      if (cur.length > 1) { if (tramos.length && a.obra && cur[cur.length - 1] === a.curva[a.curva.length - 1] && tramos[0][0] === a.curva[0]) tramos[0] = cur.concat(tramos[0]); else tramos.push(cur); }   // el tramo que cruza el principio de la curva va entero
      const cerrada = !a.obra;
      const d = cerrada ? camino(a.curva, true) : tramos.map(t => camino(t)).join("");
      out.push(`<path d="${d}" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="${a.grosor + 3}" transform="translate(3 4)"/><path d="${d}" fill="none" stroke="#211c1e" stroke-width="${a.grosor}" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#6e6466" stroke-width="1" stroke-dasharray="2 4"/>`);
      if (a.obra) { const ob = []; a.curva.forEach((p, i) => { const t = i / 200 * TAU, n = x => ((x % TAU) + TAU) % TAU, x = n(t), dd = n(a.obra.desde * Math.PI / 180), h = n(a.obra.hasta * Math.PI / 180); if (dd <= h ? x >= dd && x <= h : x >= dd || x <= h) ob.push(p); }); out.push(`<path d="${camino(ob)}" fill="none" stroke="#5a5250" stroke-width="${a.grosor}" stroke-dasharray="7 5" opacity=".7"/>`); }
      out.push(`<path d="${a.torres.map(([x, y]) => circ(x, y, a.grosor * 0.9)).join("")}" fill="#2a2426" stroke="#0e0a0c"/>`);
      out.push(`<path d="${a.puertas.map(q => { const c = Math.cos(q.ang), s = Math.sin(q.ang); return camino([[q.p[0] - c * 8, q.p[1] - s * 8], [q.p[0] + c * 8, q.p[1] + s * 8]]); }).join("")}" stroke="#d4ccb8" stroke-width="${a.grosor + 2}"/>`);
      out.push(`<path d="${a.puertas.map(q => { const c = Math.cos(q.ang), s = Math.sin(q.ang); return circ(q.p[0] - c * 11, q.p[1] - s * 11, a.grosor * 0.95) + circ(q.p[0] + c * 11, q.p[1] + s * 11, a.grosor * 0.95); }).join("")}" fill="#2a2426" stroke="#0e0a0c"/>`);
      // estandartes capturados: puntos de colores apagados a lo largo del muro
      const cols = ["#8a5a4a", "#6a6a7a", "#7a7050", "#5a6a5a", "#8a6a6a", "#6a5a7a"], est = [];
      for (let i = 1; i < a.curva.length; i += 4) { if (a.obra) { const t = i / 200 * TAU, n = x => ((x % TAU) + TAU) % TAU, x = n(t), dd = n(a.obra.desde * Math.PI / 180), h = n(a.obra.hasta * Math.PI / 180); if (dd <= h ? x >= dd && x <= h : x >= dd || x <= h) continue; } est.push(`<path d="${circ(a.curva[i][0], a.curva[i][1], 1.5)}" fill="${cols[(i + a.k) % cols.length]}"/>`); }
      out.push(est.join(""));
    }
    // arcos de la vía principal
    out.push(`<path d="${m.arcos.map(a => { const c = Math.cos(a.ang), s = Math.sin(a.ang); return camino([[a.x - c * 10 - s * 4, a.y - s * 10 + c * 4], [a.x + c * 10 - s * 4, a.y + s * 10 + c * 4], [a.x + c * 10 + s * 4, a.y + s * 10 - c * 4], [a.x - c * 10 + s * 4, a.y - s * 10 - c * 4]], true); }).join("")}" fill="#4a4244" stroke="#c9b48a" stroke-width="1"/>`);
    // obras: andamios, grúas y bloques
    out.push(`<path d="${m.obras.bloques.map(([x, y, a]) => { const c = Math.cos(a), s = Math.sin(a); return camino([[-3, -2], [3, -2], [3, 2], [-3, 2]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]), true); }).join("")}" fill="#3a3436" stroke="#141012" stroke-width=".4"/>`);
    out.push(`<path d="${m.obras.andamios.map(([x, y]) => `M${f1(x - 2.5)} ${f1(y - 2.5)}l5 5M${f1(x + 2.5)} ${f1(y - 2.5)}l-5 5`).join("")}" stroke="#8a6a46" stroke-width=".8"/>`);
    out.push(`<path d="${m.obras.gruas.map(([x, y]) => circ(x, y, 3)).join("")}" fill="#8a6a46" stroke="#4a3626"/>`);
    // miliarios y estatuas
    out.push(`<path d="${m.miliarios.map(([x, y]) => circ(x, y, 1.1)).join("")}" fill="#4a4440"/>`);
    out.push(`<path d="${m.estatuas.map(([x, y, , , e]) => circ(x, y, 1.8 * e)).join("")}" fill="#d6ccb4" stroke="#3a3430" stroke-width=".8"/><path d="${m.estatuas.map(([x, y, , , e]) => circ(x, y, 0.7 * e)).join("")}" fill="#5a5448"/>`);
    // acueducto: canal sobre arcos y el depósito
    if (m.acueducto) { const a = m.acueducto, d = camino(a.puntos); out.push(`<path d="${d}" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="7" transform="translate(4 5)"/><path d="${d}" fill="none" stroke="#5a5254" stroke-width="5"/><path d="${d}" fill="none" stroke="#9ab0c0" stroke-width="1.4"/>`); const [x, y] = a.deposito; out.push(`<path d="${circ(x, y, 9)}" fill="#3a3436" stroke="#141012" stroke-width="1.2"/><path d="${circ(x, y, 5)}" fill="#7f97b8"/>`); }
    // humo sobre la ciudad
    out.push(m.humo.map(([x, y, r]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 2.6)}" fill="url(#${id}humo)"/>`).join(""));
    out.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="none" stroke="#5a4f40" stroke-width="3"/>`);
    return out.join("");
  }

  const API = { generar, svg };
  if (typeof module === "object" && module.exports) module.exports = API; else raiz.PlanoAnillos = API;
})(typeof window !== "undefined" ? window : globalThis);
