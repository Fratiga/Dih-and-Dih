/* =============================================================================
   LA FRACTURA: CONQUISTA. El tablero de un asalto: cómo es el lugar que se ataca.
   FracturaAsaltoMapa.disenar(lugar) da la disposición, siempre la misma para el mismo lugar (sale de su id, no de la
   batalla), para que lo roto en un asalto siga en su sitio en el siguiente.
   - Al oeste, la llegada: el campamento de los sitiadores, donde aparecen.
   - En medio, el acercamiento: un río que serpentea con un puente en el camino y un vado escondido, bosques y peñascos
     agrupados, y el camino de tierra hasta la puerta.
   - Al este, el lugar: planta irregular hecha de varios cuerpos (esquinas y salientes, nunca en zigzag), puerta principal
     con puente sobre el foso, poterna en un costado (fortalezas y capitales) y, dentro, el patio de armas y la ciudadela
     con su propia muralla, su puerta y el torreón. En los patios, edificios: cuartel, herrería, pozo, establos, capilla...
   - Detrás, la peña: roca que cierra el paso por la espalda.
   No toca el estado de la partida: crearAsalto (FracturaMotor) monta el tablero con lo que devuelve.
============================================================================= */
(function (raiz) {
  const TAM = { aldea: [20, 13], ruinas: [20, 13], paraje: [20, 13], ciudad: [24, 15], fortaleza: [26, 17], capital: [28, 19] };
  const CUERPO = { aldea: [6, 6], ruinas: [6, 6], paraje: [5, 5], ciudad: [8, 8], fortaleza: [9, 10], capital: [10, 12] };

  const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const azarDe = sem => { let a = sem >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  // ruido de valor suave en la rejilla (para bosques y peñascos en manchas)
  const ruido = (rn, W, H, esc) => {
    const gw = Math.ceil(W / esc) + 2, gh = Math.ceil(H / esc) + 2, g = Array.from({ length: gw * gh }, rn);
    const s = t => t * t * (3 - 2 * t);
    return (x, y) => { const u = x / esc, v = y / esc, i = Math.floor(u), j = Math.floor(v), fu = s(u - i), fv = s(v - j), a = g[j * gw + i], b = g[j * gw + i + 1], c = g[(j + 1) * gw + i], d = g[(j + 1) * gw + i + 1]; return a + (b - a) * fu + (c - a) * fv + (a - b - c + d) * fu * fv; };
  };

  function disenar(lugar) {
    const L = lugar || {}, tipo = TAM[L.tipo] ? L.tipo : "fortaleza", def = L.defensas || {};
    const rn = azarDe(hash((L.id || L.nombre || ("s" + (L.semilla || 1))) + "|asalto"));
    const ri = (a, b) => a + Math.floor(rn() * (b - a + 1));
    const [W, H] = TAM[tipo];
    const base = ["llanura", "bosque", "desierto", "huesos", "magica"].includes(L.terreno) ? L.terreno : "llanura", montes = L.terreno === "montana";
    const C = [];
    for (let y = 0; y < H; y++) { const f = []; for (let x = 0; x < W; x++) f.push({ t: base, region: 0, objetos: [], est: null, rio: false, camino: false }); C.push(f); }
    const dentroM = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
    const k = (x, y) => x + "," + y;
    const grande = tipo === "fortaleza" || tipo === "capital";

    // ---- 1. La planta del lugar: un cuerpo principal y uno o dos cuerpos más que sobresalen (salientes, baluartes)
    let [fw, fh] = CUERPO[tipo]; fh = Math.min(fh, H - 4);
    const fx0 = W - fw - 2, cy = Math.floor(H / 2) + ri(-1, 1), fy0 = Math.max(2, Math.min(H - 2 - fh, cy - Math.floor(fh / 2)));
    const I = new Set(), mete = (x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (x >= 1 && y >= 1 && x < W - 1 && y < H - 1) I.add(k(x, y)); };
    mete(fx0, fy0, fw, fh);
    const salientes = tipo === "capital" ? 2 : tipo === "aldea" || tipo === "paraje" || tipo === "ruinas" ? (rn() < 0.5 ? 1 : 0) : 1;
    const lados = rn() < 0.5 ? [-1, 1] : [1, -1];
    for (let s = 0; s < salientes; s++) {
      const lado = lados[s % 2], w = ri(3, Math.min(5, fw - 2)), h = ri(2, 3);
      const x0 = fx0 + ri(0, Math.max(0, Math.floor(fw / 2) - 2));
      const y0 = lado < 0 ? Math.max(1, fy0 - h + 1) : Math.min(H - 1 - h, fy0 + fh - 1);
      mete(x0, y0, w, h);
    }
    // un saliente al frente en las grandes: el baluarte de la puerta queda hundido entre dos cuerpos
    if (grande) mete(fx0 - 2, fy0 + ri(0, 1), 3, ri(2, 3));
    if (grande) mete(fx0 - 2, fy0 + fh - ri(2, 3) - ri(0, 1), 3, 3);
    const en = (x, y) => I.has(k(x, y));
    // muro: toda casilla de dentro que toca fuera, también en diagonal (si no, en los escalones queda un hueco en diagonal)
    const anillo = [...I].map(s => s.split(",").map(Number)).filter(([x, y]) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && !en(x + dx, y + dy)) return true; return false; });
    const esMuro = new Set(anillo.map(([x, y]) => k(x, y)));

    // ---- 2. La puerta principal: en un tramo recto que mira al oeste, lo más cerca del centro
    const rectoV = (x, y) => esMuro.has(k(x, y - 1)) && esMuro.has(k(x, y + 1)) && !esMuro.has(k(x - 1, y)) && !esMuro.has(k(x + 1, y));
    const rectoH = (x, y) => esMuro.has(k(x - 1, y)) && esMuro.has(k(x + 1, y)) && !esMuro.has(k(x, y - 1)) && !esMuro.has(k(x, y + 1));
    const frente = anillo.filter(([x, y]) => !en(x - 1, y) && rectoV(x, y)).sort((a, b) => Math.abs(a[1] - cy) - Math.abs(b[1] - cy) + (a[0] - b[0]) * 0.3);
    const puerta = frente[0] || anillo.slice().sort((a, b) => a[0] - b[0])[0];
    // la poterna: puerta pequeña escondida en la muralla del fondo (la contraria a la llegada), solo para el defensor
    let poterna = null;
    if (def.poterna && def.muralla) {
      const fondo = anillo.filter(([x, y]) => !en(x + 1, y) && rectoV(x, y)).sort((a, b) => b[0] - a[0] || Math.abs(a[1] - cy) - Math.abs(b[1] - cy));
      poterna = fondo.length ? fondo[Math.min(fondo.length - 1, Math.floor(rn() * Math.min(3, fondo.length)))] : null;
    }

    // ---- 3. La ciudadela (fortalezas y capitales): un recinto dentro del recinto, pegado a la espalda, con el torreón
    let ciudadela = null;
    const interiores = [...I].map(s => s.split(",").map(Number)).filter(([x, y]) => !esMuro.has(k(x, y)));
    const piezas = [];
    if (grande) {
      const cw = Math.max(4, Math.round(fw * 0.5)), ch = Math.max(4, Math.min(fh - 2, Math.round(fh * 0.6)));
      const cx0 = fx0 + fw - cw, cy0 = Math.max(fy0, Math.min(fy0 + fh - ch, cy - Math.floor(ch / 2)));
      ciudadela = { x0: cx0, y0: cy0, w: cw, h: ch };
      const interna = [];
      for (let y = cy0; y < cy0 + ch; y++) for (let x = cx0; x < cx0 + cw; x++) {
        if (esMuro.has(k(x, y))) continue;               // la espalda y los lados ya son muralla de fuera
        if (x === cx0 || y === cy0 || y === cy0 + ch - 1) interna.push([x, y]);
      }
      const pi = interna.filter(([x, y]) => x === cx0 && y > cy0 && y < cy0 + ch - 1).sort((a, b) => Math.abs(a[1] - cy) - Math.abs(b[1] - cy))[0];
      interna.forEach(([x, y]) => {
        const esP = pi && x === pi[0] && y === pi[1];
        piezas.push({ x, y, est: esP ? "puerta" : "muralla", nivel: Math.max(1, (esP ? def.puerta || 1 : def.muralla || 1) - 1), interior: true });
      });
      ciudadela.puerta = pi ? { x: pi[0], y: pi[1] } : null;
    }
    const enCiudadela = (x, y) => ciudadela && x >= ciudadela.x0 && x < ciudadela.x0 + ciudadela.w && y >= ciudadela.y0 && y < ciudadela.y0 + ciudadela.h;
    const torreon = ciudadela
      ? { x: ciudadela.x0 + Math.ceil(ciudadela.w / 2), y: ciudadela.y0 + Math.floor(ciudadela.h / 2) }
      : (() => { const c = interiores.slice().sort((a, b) => (b[0] - a[0]) * 2 - Math.abs(b[1] - cy) + Math.abs(a[1] - cy))[0]; return { x: c[0] - (interiores.some(([x, y]) => x === c[0] - 1 && y === c[1]) ? 1 : 0), y: c[1] }; })();

    // ---- 4. La muralla de fuera: puertas, torres en las esquinas que sobresalen (antes las que miran al oeste)
    const nM = def.muralla || 0, nP = def.puerta || 0, nT = def.torres || 0;
    const esquina = ([x, y]) => { const a = esMuro.has(k(x - 1, y)) || esMuro.has(k(x + 1, y)), b = esMuro.has(k(x, y - 1)) || esMuro.has(k(x, y + 1)); const fuera = [[1, 1], [1, -1], [-1, 1], [-1, -1]].filter(([dx, dy]) => !en(x + dx, y + dy)).length; return a && b && fuera >= 1 && (!en(x - 1, y) || !en(x + 1, y)) && (!en(x, y - 1) || !en(x, y + 1)); };
    const torres = anillo.filter(esquina).sort((a, b) => a[0] - b[0] + (rn() - 0.5) * 2).slice(0, nM > 0 ? nT : 0).map(([x, y]) => k(x, y));
    anillo.forEach(([x, y]) => {
      const esPuerta = x === puerta[0] && y === puerta[1], esPoterna = poterna && x === poterna[0] && y === poterna[1];
      if (esPoterna) { piezas.push({ x, y, est: "poterna", nivel: Math.max(1, nM) }); return; }
      if (esPuerta) { if (nP > 0) piezas.push({ x, y, est: "puerta", nivel: nP }); return; }
      if (nM > 0) piezas.push({ x, y, est: torres.includes(k(x, y)) ? "torre" : "muralla", nivel: torres.includes(k(x, y)) ? Math.min(3, nM) : nM });
    });

    // ---- 5. La peña detrás del lugar y algo de roca en los flancos (obliga a ir por delante o por la poterna)
    for (let y = 0; y < H; y++) for (let x = W - 2; x < W; x++) if (!en(x, y)) C[y][x].t = "montana";
    const peñas = ruido(rn, W, H, 3.5);
    for (let y = 0; y < H; y++) for (let x = fx0 - 1; x < W; x++) if (!en(x, y) && (y <= 0 || y >= H - 1 || peñas(x, y) > 0.66)) C[y][x].t = "montana";

    // ---- 6. El foso: alrededor de la muralla por delante y por los costados; delante de cada puerta, un puente
    const delante = (p, dx, dy) => p ? k(p[0] + dx, p[1] + dy) : "";
    const frentePuerta = delante(puerta, -1, 0), puentes = new Set();
    const foso = [];
    if (def.foso) for (let y = 0; y < H; y++) for (let x = 1; x < W - 2; x++) {
      if (en(x, y) || puentes.has(k(x, y)) || x > fx0 + fw - 1) continue;
      let pegado = false; for (let dy = -1; dy <= 1 && !pegado; dy++) for (let dx = -1; dx <= 1; dx++) if (esMuro.has(k(x + dx, y + dy))) { pegado = true; break; }
      if (pegado) { C[y][x].t = "foso"; foso.push({ x, y }); }
    }
    void puentes;

    // ---- 7. La llegada: el campamento de los sitiadores, al oeste
    const llegada = [];
    const campX = tipo === "capital" ? 3 : 2;
    for (let y = 1; y < H - 1; y++) for (let x = 0; x <= campX; x++) { C[y][x].t = "llanura"; llegada.push({ x, y }); }

    // ---- 8. El acercamiento: bosques y peñascos en manchas, y un río que serpentea de norte a sur
    const nb = ruido(rn, W, H, 3), nr = ruido(rn, W, H, 2.6);
    for (let y = 0; y < H; y++) for (let x = campX + 1; x < fx0 - 1; x++) {
      if (base !== "bosque" && nb(x, y) > 0.64) C[y][x].t = "bosque";
      else if (base === "bosque" && nb(x, y) < 0.42) C[y][x].t = "llanura";
      if (nr(x, y) > (montes ? 0.66 : 0.84)) C[y][x].t = "montana";
    }
    const rio = [], rioLinea = [];
    const hayRio = tipo !== "paraje" && (W >= 22 || rn() < 0.6);
    if (hayRio) {
      const x0 = Math.round(campX + 2 + (fx0 - campX - 5) * (0.3 + rn() * 0.3)), amp = 1.2 + rn() * 1.3, fr = 0.35 + rn() * 0.25, ph = rn() * 6.28;
      let prev = null;
      for (let y = -1; y <= H; y++) rioLinea.push({ x: x0 + Math.sin(y * fr + ph) * amp + 0.5, y: y + 0.5 });
      for (let y = 0; y < H; y++) {
        const cxr = Math.round(x0 + Math.sin(y * fr + ph) * amp);
        const desde = prev === null ? cxr : Math.min(prev, cxr), hasta = prev === null ? cxr : Math.max(prev, cxr);
        for (let x = desde; x <= hasta; x++) if (x > campX && x < fx0 - 1) { C[y][x].t = "agua"; C[y][x].rio = true; rio.push({ x, y }); }
        prev = cxr;
      }
    }

    // ---- 9. El camino: del campamento a la puerta por lo más barato; donde cruza el río, un puente. Sigue por dentro hasta el torreón
    const coste = (x, y) => { const t = C[y][x].t; if (en(x, y) && !(x === puerta[0] && y === puerta[1])) return 999; return t === "llanura" || t === "desierto" || t === "huesos" || t === "magica" ? 1 : t === "bosque" ? 3 : t === "agua" ? 7 : t === "foso" ? (k(x, y) === frentePuerta ? 1 : 999) : 8; };
    const ruta = (a, b, costeF) => {
      const d = new Map([[k(a.x, a.y), 0]]), de = new Map(), cola = [[a.x, a.y]];
      while (cola.length) {
        cola.sort((p, q) => d.get(k(p[0], p[1])) - d.get(k(q[0], q[1])));
        const [x, y] = cola.shift(); if (x === b.x && y === b.y) break;
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
          const nx = x + dx, ny = y + dy; if (!dentroM(nx, ny)) return;
          const c = costeF(nx, ny); if (c >= 999) return;
          const nv = d.get(k(x, y)) + c + (dy ? 0.05 : 0);
          if (!d.has(k(nx, ny)) || nv < d.get(k(nx, ny))) { d.set(k(nx, ny), nv); de.set(k(nx, ny), [x, y]); cola.push([nx, ny]); }
        });
      }
      const out = []; let p = [b.x, b.y]; if (!de.has(k(b.x, b.y))) return out;
      while (p) { out.unshift({ x: p[0], y: p[1] }); p = de.get(k(p[0], p[1])); }
      return out;
    };
    const camino = ruta({ x: 1, y: cy }, { x: puerta[0] - 1, y: puerta[1] }, coste);
    const puentesRio = [];
    camino.forEach(p => { const c = C[p.y][p.x]; if (c.t === "agua") { c.t = "llanura"; c.rio = false; puentesRio.push({ x: p.x, y: p.y }); } else if (c.t !== "foso") { if (c.t === "montana" || c.t === "bosque") c.t = "llanura"; } c.camino = true; });
    // el vado: el río se puede cruzar a pie en otro sitio, lejos del puente (atajo para quien lo encuentre)
    let vado = null;
    if (rio.length) {
      const pc = puentesRio[0];
      const cand = rio.filter(p => !pc || Math.abs(p.y - pc.y) >= 4).filter(p => p.y > 0 && p.y < H - 1);
      vado = cand[Math.floor(rn() * cand.length)] || null;
      if (vado) { vado = rio.filter(p => p.y === vado.y); vado.forEach(p => { C[p.y][p.x].t = "llanura"; C[p.y][p.x].rio = false; }); }
    }
    // dentro: de la puerta al torreón, pasando por la puerta de la ciudadela
    const dentroCoste = (x, y) => (!en(x, y) ? 999 : 1);
    const tramoDentro = ciudadela && ciudadela.puerta
      ? ruta({ x: puerta[0], y: puerta[1] }, { x: ciudadela.puerta.x - 1, y: ciudadela.puerta.y }, (x, y) => (enCiudadela(x, y) || (esMuro.has(k(x, y)) && !(x === puerta[0] && y === puerta[1])) ? 999 : dentroCoste(x, y))).concat(ruta(ciudadela.puerta, torreon, (x, y) => (!enCiudadela(x, y) ? 999 : 1)))
      : ruta({ x: puerta[0], y: puerta[1] }, torreon, (x, y) => (esMuro.has(k(x, y)) && !(x === puerta[0] && y === puerta[1]) ? 999 : dentroCoste(x, y)));
    tramoDentro.forEach(p => { C[p.y][p.x].camino = true; });
    // dentro del lugar el suelo es llano (patios), salvo lo que ya sea terreno especial del lugar
    I.forEach(s => { const [x, y] = s.split(",").map(Number); if (C[y][x].t !== "huesos" && C[y][x].t !== "magica" && C[y][x].t !== "desierto") C[y][x].t = "llanura"; });

    // ---- 10. Los edificios de los patios (zonas): donde no hay camino, ni muralla, ni torreón
    const libre = new Set(interiores.filter(([x, y]) => !C[y][x].camino && !(x === torreon.x && y === torreon.y) && !piezas.some(p => p.x === x && p.y === y)).map(([x, y]) => k(x, y)));
    const zonas = [];
    const poner = (tipoZ, w, h, filtro) => {
      const cand = [...libre].map(s => s.split(",").map(Number)).filter(([x, y]) => filtro(x, y)).sort(() => rn() - 0.5);
      for (const [x, y] of cand) {
        let ok = true; for (let dy = 0; dy < h && ok; dy++) for (let dx = 0; dx < w; dx++) if (!libre.has(k(x + dx, y + dy)) || !filtro(x + dx, y + dy)) { ok = false; break; }
        if (!ok) continue;
        for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) libre.delete(k(x + dx, y + dy));
        zonas.push({ tipo: tipoZ, x, y, w, h }); return true;
      }
      return false;
    };
    const fueraC = (x, y) => !enCiudadela(x, y);
    const lista = tipo === "aldea" || tipo === "paraje" || tipo === "ruinas"
      ? [["casas", 2, 1, fueraC], ["pozo", 1, 1, fueraC], ["casas", 2, 1, fueraC], ["establos", 2, 1, fueraC]]
      : tipo === "ciudad"
        ? [["mercado", 2, 2, fueraC], ["casas", 2, 1, fueraC], ["cuartel", 2, 1, fueraC], ["pozo", 1, 1, fueraC], ["casas", 2, 1, fueraC], ["herreria", 1, 1, fueraC], ["casas", 2, 1, fueraC]]
        : [["cuartel", 2, 1, fueraC], ["herreria", 1, 1, fueraC], ["establos", 2, 1, fueraC], ["pozo", 1, 1, fueraC], ["almacen", 1, 1, fueraC], ["capilla", 1, 1, enCiudadela], ["casas", 2, 1, fueraC], ["almacen", 1, 1, enCiudadela]];
    lista.forEach(([t, w, h, f]) => { if (!poner(t, w, h, f) && w > 1) poner(t, 1, h, f); });

    // ---- 11. Sitios de partida
    const sitiosA = llegada.slice().sort((a, b) => Math.abs(a.y - cy) - Math.abs(b.y - cy) || b.x - a.x).filter(p => C[p.y][p.x].t === "llanura");
    const enMuro = piezas.filter(p => !p.interior && p.est !== "puerta" && p.est !== "poterna").sort((a, b) => a.x - b.x || Math.abs(a.y - cy) - Math.abs(b.y - cy)).map(p => ({ x: p.x, y: p.y }));
    const muroInterior = piezas.filter(p => p.interior && p.est !== "puerta").map(p => ({ x: p.x, y: p.y }));
    const patio = [...libre].map(s => s.split(",").map(Number)).map(([x, y]) => ({ x, y })).filter(p => !enCiudadela(p.x, p.y));
    const dentroC = interiores.filter(([x, y]) => enCiudadela(x, y) && !(x === torreon.x && y === torreon.y)).map(([x, y]) => ({ x, y }));
    const fuera = []; for (let y = 1; y < H - 1; y++) for (let x = fx0 - 4; x < fx0 - 1; x++) if (dentroM(x, y) && TMov(C[y][x].t)) fuera.push({ x, y });
    const emboscada = []; for (let y = 1; y < H - 1; y++) for (let x = campX + 3; x < fx0 - 1; x++) if (C[y][x].t === "bosque" && camino.some(p => Math.abs(p.x - x) + Math.abs(p.y - y) <= 2)) emboscada.push({ x, y });
    // trampas: en el camino, antes del puente del foso, y junto a la poterna
    const trampas = camino.filter((p, i) => i > camino.length - 7 && i < camino.length - 1 && C[p.y][p.x].t !== "foso" && !puentesRio.some(q => q.x === p.x && q.y === p.y)).map(p => ({ x: p.x, y: p.y }));
    if (poterna) [[-1, 0], [1, 0]].forEach(([dx]) => { const p = { x: poterna[0] + dx, y: poterna[1] + (en(poterna[0], poterna[1] - 1) ? 2 : -2) }; if (dentroM(p.x, p.y) && TMov(C[p.y][p.x].t)) trampas.push(p); });

    const esPieza = new Set(piezas.map(p => k(p.x, p.y)));
    const recinto = [...I].filter(s2 => !esPieza.has(s2) && !esMuro.has(s2)).map(s2 => s2.split(",").map(Number)).map(([x, y]) => ({ x, y }));
    const dentroK = {}; recinto.forEach(p => { dentroK[k(p.x, p.y)] = 1; });
    const NOMBRE_Z = { patio: "Patio de armas", ciudadela: "Ciudadela", cuartel: "Cuartel", herreria: "Herrería", establos: "Establos", pozo: "Pozo", almacen: "Almacén", capilla: "Capilla", casas: "Casas", mercado: "Mercado" };
    const celdas = z => { const o = []; for (let y = z.y; y < z.y + z.h; y++) for (let x = z.x; x < z.x + z.w; x++) o.push({ x, y }); return o; };
    const zonasM = [{ id: "patio", nombre: NOMBRE_Z.patio, casillas: recinto.filter(p => !enCiudadela(p.x, p.y)) }];
    if (ciudadela) zonasM.push({ id: "ciudadela", nombre: NOMBRE_Z.ciudadela, casillas: recinto.filter(p => enCiudadela(p.x, p.y)) });
    const cuenta = {}; zonas.forEach(z => { cuenta[z.tipo] = (cuenta[z.tipo] || 0) + 1; zonasM.push({ id: z.tipo + (cuenta[z.tipo] > 1 ? cuenta[z.tipo] : ""), tipo: z.tipo, nombre: NOMBRE_Z[z.tipo] || z.tipo, casillas: celdas(z), x: z.x, y: z.y, w: z.w, h: z.h, edificio: true }); });
    const llegadaO = sitiosA.concat(llegada.filter(p => !sitiosA.includes(p)));
    const campamento = [{ x: campX, y: Math.min(H - 2, cy + 2) }, { x: 0, y: Math.max(1, cy - 3) }, { x: 0, y: Math.min(H - 2, cy + 3) }, { x: 1, y: Math.max(1, cy - 2) }];
    const capitan = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = torreon.x + dx, y = torreon.y + dy; if ((dx || dy) && dentroK[k(x, y)]) capitan.push({ x, y }); }
    const cerca = recinto.filter(p => !enCiudadela(p.x, p.y)).sort((a, b) => Math.abs(a.x - puerta[0]) + Math.abs(a.y - puerta[1]) - Math.abs(b.x - puerta[0]) - Math.abs(b.y - puerta[1]));
    return {
      ancho: W, alto: H, casillas: C, piezas, torreon, recinto, dentroK,
      puerta: { x: puerta[0], y: puerta[1] }, puente: def.foso && def.puente ? { x: puerta[0] - 1, y: puerta[1] } : null,
      poterna: poterna ? { x: poterna[0], y: poterna[1] } : null,
      llegada: llegadaO, campamento, zonas: zonasM,
      sitios: { muralla: enMuro.concat(muroInterior), patio: patio.slice().sort((a, b) => a.x - b.x), ciudadela: dentroC, fuera, emboscada, capitan },
      trampas, infiltrado: cerca[1] || cerca[0] || null,
      ciudadela, decor: { camino, caminoDentro: tramoDentro, rioLinea, puentesRio, vado: vado || [], tiendas: campamento.slice(1), torreon }
    };
  }
  function TMov(t) { return t !== "agua" && t !== "montana" && t !== "vacio" && t !== "foso"; }

  const api = { disenar, TAM };
  raiz.FracturaAsaltoMapa = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
