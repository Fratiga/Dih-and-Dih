/* =============================================================================
   CIRCO ESTRELLADO — Gabinete, ¡Corta el hilo!, Máscaras, El dedal y ¡Cierra!
   Se apuntan en CircoJuegos (circo-juegos.js) y usan sus mismos dibujos.
============================================================================= */
(function () {
  "use strict";
  const C = window.CircoJuegos;
  const { limita, azar, elige, mezcla, imagen, tono, ya, campana, golpeSordo, texto, circulo, elipse, caja, ficha, carpa, enemigo, estrella, placa, retratoYo, mecha } = C.util;

  const TINTA = "#efe4c8", OSCURO = "#2a2018", ROJO = "#c4524b", VERDE = "#549a62";
  const numero = codigo => { const m = /^(?:Numpad|Digit)([0-9])$/.exec(codigo); return m ? (Number(m[1]) || 10) : 0; };
  const encima = (p, cx, cy, r) => !!p.raton && Math.hypot(p.raton.x - cx, p.raton.y - cy) <= r;
  const bravo = () => [523, 659, 784].forEach((f, i) => tono(f, ya() + i * .08, .25, "triangle", .35));
  const archivo = nombre => String(nombre || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().split(/\s+/).pop();
  const lista = img => !!img && img.complete && img.naturalWidth > 0;
  const medio = (x, t, s, px, py, tam, color) => { x.globalAlpha = limita(1 - (t - .9) / .3, 0, 1); texto(x, s, px, py, tam, color, "italic bold"); x.globalAlpha = 1; };

  /* ============================================================ GABINETE */
  //              rondas vela tamaño-del-cambio cambios-posibles                 se-mueven fuerza-del-color
  const GABINETE = [
    [1, 18, .24, ["espejo", "tinte", "borrado"], 0, 150],
    [1, 16, .22, ["espejo", "tinte", "borrado"], 0, 150],
    [2, 13, .17, ["borrado", "color", "espejo"], 0, 130],
    [2, 11, .14, ["borrado", "color", "doble", "volteo"], 0, 110],
    [3, 9, .105, ["borrado", "color", "doble", "volteo"], 0, 80],
    [3, 7, .075, ["borrado", "color", "doble", "volteo"], 0, 60],
    [3, 5.5, .052, ["borrado", "color", "doble"], 1, 42],
  ].map(a => ({ rondas: a[0], vela: a[1], tam: a[2], tipos: a[3], mueve: a[4], tono: a[5] }));
  const MARCOS = [110, 295, 480, 665, 850], MARCO_Y = 420, MARCO_R = 76;

  const lienzoDe = n => { const c = document.createElement("canvas"); c.width = c.height = n; return [c, c.getContext("2d", { willReadFrequently: true })]; };
  // Dónde hay detalle en el dibujo (para que el cambio se pueda ver) y dónde está liso
  function puntos(img) {
    const n = 96, celda = 8, [, x] = lienzoDe(n);
    x.drawImage(img, 0, 0, n, n);
    const d = x.getImageData(0, 0, n, n).data, todas = [];
    for (let cy = 0; cy < n; cy += celda) for (let cx = 0; cx < n; cx += celda) {
      const u = (cx + celda / 2) / n, v = (cy + celda / 2) / n;
      if (Math.hypot(u - .5, v - .5) > .33) continue;
      let s = 0, s2 = 0;
      for (let j = 0; j < celda; j++) for (let i = 0; i < celda; i++) { const k = ((cy + j) * n + cx + i) * 4, l = d[k] * .3 + d[k + 1] * .6 + d[k + 2] * .1; s += l; s2 += l * l; }
      const m = celda * celda;
      todas.push({ u, v, detalle: s2 / m - (s / m) ** 2 });
    }
    return todas.sort((a, b) => b.detalle - a.detalle);
  }
  const igual = (a, b) => {
    const n = a.width, p = a.getContext("2d").getImageData(0, 0, n, n).data, q = b.getContext("2d").getImageData(0, 0, n, n).data;
    let cuantos = 0;
    for (let i = 0; i < p.length; i += 4) if (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) > 45) cuantos++;
    return cuantos;
  };
  function retrato(img, tipo, punto, liso, tam, giroColor) {
    const n = 220, [c, x] = lienzoDe(n);
    x.drawImage(img, 0, 0, n, n);
    if (!tipo) return c;
    if (tipo === "espejo") { x.clearRect(0, 0, n, n); x.save(); x.translate(n, 0); x.scale(-1, 1); x.drawImage(img, 0, 0, n, n); x.restore(); return c; }
    if (tipo === "tinte") { x.clearRect(0, 0, n, n); x.filter = "hue-rotate(75deg) saturate(1.3)"; x.drawImage(img, 0, 0, n, n); x.filter = "none"; return c; }
    const r = tam * n, px = punto.u * n, py = punto.v * n, lx = liso.u * n, ly = liso.v * n;
    const recorte = (cx, cy) => { x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.clip(); };
    x.save();
    if (tipo === "borrado") { recorte(px, py); x.drawImage(img, 0, 0, n, n); x.drawImage(c, lx - r, ly - r, 2 * r, 2 * r, px - r, py - r, 2 * r, 2 * r); }
    else if (tipo === "doble") { const [o, ox] = lienzoDe(n); ox.drawImage(img, 0, 0, n, n); recorte(lx, ly); x.drawImage(o, px - r, py - r, 2 * r, 2 * r, lx - r, ly - r, 2 * r, 2 * r); }
    else if (tipo === "color") { recorte(px, py); x.filter = `hue-rotate(${giroColor}deg) saturate(${1 + giroColor / 250}) brightness(${1 - giroColor / 700})`; x.drawImage(img, 0, 0, n, n); x.filter = "none"; }
    else { recorte(px, py); x.translate(px, py); x.rotate(Math.PI); x.translate(-px, -py); x.drawImage(img, 0, 0, n, n); }
    x.restore();
    return c;
  }
  function cuadros(p, img, d) {
    let todos;
    try { todos = puntos(img); } catch (e) { todos = null; }
    // Sin permiso para leer la imagen (viene de otro sitio), los puntos salen a ojo
    if (!todos) todos = mezcla([[.5, .35], [.4, .45], [.6, .45], [.5, .6], [.35, .62], [.65, .62], [.5, .25], [.3, .4]]).map(a => ({ u: a[0], v: a[1], detalle: 0 }));
    const vivos = mezcla(todos.slice(0, Math.max(10, todos.length >> 2))), lisos = todos.slice(-Math.max(8, todos.length >> 2));
    const bueno = retrato(img, null), malos = [];
    let k = 0, vueltas = 0;
    const tipos = mezcla(d.tipos);
    while (malos.length < 4 && vueltas++ < 60) {
      const tipo = tipos[(vueltas - 1) % tipos.length];
      if ((tipo === "espejo" || tipo === "tinte") && malos.some(m => m.tipo === tipo)) continue;
      const punto = vivos[k++ % vivos.length];
      const lejos = lisos.filter(q => Math.hypot(q.u - punto.u, q.v - punto.v) > d.tam * 2);
      const c = retrato(img, tipo, punto, elige(lejos.length ? lejos : lisos), d.tam, d.tono);
      let sirve = true;
      try { sirve = igual(c, bueno) > d.tam * d.tam * 2200; } catch (e) { /* sin permiso para comparar */ }
      if (sirve && !malos.some(m => m.punto === punto && m.tipo === tipo)) malos.push({ c, tipo, punto });
    }
    while (malos.length < 4) malos.push({ c: retrato(img, malos.length % 2 ? "tinte" : "espejo"), tipo: "extra" });
    return mezcla([{ c: bueno, bueno: true }, ...malos]);
  }

  const Gabinete = {
    nuevo(p) {
      const d = C.util.recorta(p, GABINETE[p.dif]);
      return { d, fin: 999, cuenta: 3, ronda: 0, t0: 0, opciones: null, elegido: -1, revela: 0, bien: 0, rapidas: 0, mal: false, orden: [0, 1, 2, 3, 4], mudado: false };
    },
    // En el cartel sale cualquiera del elenco: los fenómenos y también el grupo
    cargar(p) {
      p.local = imagen(`assets/enemigos/circo-${archivo(p.enemigo.nombre)}.png`);
      const vistos = new Set();
      p.elenco = mezcla(p.sujetos.filter(s => s.src && !vistos.has(s.src) && vistos.add(s.src))).slice(0, 6).map(s => imagen(s.src));
    },
    fuente(p) {
      const g = p.g;
      if (g.opciones && g.img) return g.img;
      const hay = p.elenco.filter(lista);
      if (hay.length) return hay[g.ronda % hay.length];
      return lista(p.local) ? p.local : lista(p.img.enemigo) ? p.img.enemigo : null;
    },
    actualizar(p, t) {
      const g = p.g;
      if (t < 0) return false;
      if (g.revela) {
        if (t < g.revela) return false;
        if (g.mal || g.ronda + 1 >= g.d.rondas) return true;
        g.ronda++; g.opciones = null; g.revela = 0; g.elegido = -1; g.mudado = false;
      }
      if (!g.opciones) {
        // Un momento de margen para que carguen todos los retratos
        if (p.elenco.length && t < 2 && !p.elenco.every(i => i.complete)) return false;
        const img = this.fuente(p);
        if (!img) return t > 8;       // la imagen no llega: se acaba la prueba
        g.img = img; g.opciones = cuadros(p, img, g.d); g.t0 = t; g.orden = [0, 1, 2, 3, 4];
      }
      const e = t - g.t0;
      if (g.d.mueve && !g.mudado && e > g.d.vela * .45) { g.mudado = true; g.orden = mezcla(g.orden); g.mudanza = t; golpeSordo(); }
      if (e >= g.d.vela) { g.mal = true; g.revela = t + 1.5; p.burla = t; p.dolor = t; golpeSordo(); }
      return false;
    },
    elegir(p, hueco, t) {
      const g = p.g;
      if (!g.opciones || g.revela || t === null || t < 0 || hueco < 0 || hueco > 4) return;
      g.elegido = g.orden[hueco];
      if (g.opciones[g.elegido].bueno) {
        g.bien++; if (t - g.t0 < g.d.vela / 2) g.rapidas++;
        g.revela = t + 1.1; p.herido = t; bravo();
      } else { g.mal = true; g.revela = t + 1.6; p.burla = t; p.dolor = t; golpeSordo(); }
    },
    pulsar(p, px, py, t) { this.elegir(p, MARCOS.findIndex(mx => Math.hypot(px - mx, py - MARCO_Y) < MARCO_R + 10), t); },
    tecla(p, codigo, abajo, t) { const n = numero(codigo); if (!n || n > 5) return false; if (abajo) this.elegir(p, n - 1, t); return true; },
    resultado(p) {
      const g = p.g, n = g.d.rondas;
      return { r: g.bien < n ? "Fallo" : g.rapidas === n ? "Perfecto" : "Con errores", resumen: `${g.bien} de ${n}`, amigos: {} };
    },
    dibujar(x, p, t) {
      const g = p.g, img = this.fuente(p);
      carpa(x, "#1d1522", "#271c2e", 230);
      if (img) p.img.enemigo = img;
      if (t >= 0 && !g.opciones) { g.t0 = t; }
      // el cartel: el retrato bueno, con su lacre
      caja(x, 342, 22, 276, 282, 10, "#3a2a20", TINTA, 2);
      caja(x, 354, 34, 252, 258, 6, "#d8c9a6");
      enemigo(x, p, 480, 163, 112);
      circulo(x, 592, 274, 24, "#8e2f34", "#5d1c20", 4); estrella(x, 592, 274, 12, "#d9a7a0");
      const e = t - g.t0, resta = g.opciones ? limita(1 - (g.revela ? g.restaFija || 0 : e) / g.d.vela, 0, 1) : 1;
      if (!g.revela) g.restaFija = Math.max(0, e);
      vela(x, 300, 300, resta, t);
      placa(x, p.enemigo.nombre, 1 - g.bien / g.d.rondas, 40, 40);
      for (let i = 0; i < g.d.rondas; i++) circulo(x, 56 + i * 22, 118, 8, i < g.bien ? VERDE : null, TINTA, 2);
      for (let h = 0; h < 5; h++) {
        const cx = MARCOS[h], sube = !g.revela && encima(p, cx, MARCO_Y, MARCO_R) ? 5 : 0;
        let cy = MARCO_Y - sube;
        if (g.mudanza && t - g.mudanza < .35) cy += Math.sin((t - g.mudanza) / .35 * Math.PI) * (h % 2 ? 40 : -40);
        const op = g.opciones && g.opciones[g.orden[h]];
        elipse(x, cx, cy, MARCO_R + 8, MARCO_R + 12, "#5a4028");
        elipse(x, cx, cy, MARCO_R + 2, MARCO_R + 6, "#d8c9a6");
        if (op && t >= 0) x.drawImage(op.c, cx - MARCO_R + 2, cy - MARCO_R + 2, 2 * MARCO_R - 4, 2 * MARCO_R - 4);
        if (g.revela && op) {
          if (op.bueno) circulo(x, cx, cy, MARCO_R + 9, null, VERDE, 8);
          else if (g.orden[h] === g.elegido) circulo(x, cx, cy, MARCO_R + 9, null, ROJO, 8);
        }
        circulo(x, cx, MARCO_Y + MARCO_R + 18, 14, "#14101a", TINTA, 2);
        texto(x, String(h + 1), cx, MARCO_Y + MARCO_R + 24, 17, TINTA, "bold");
      }
      retratoYo(x, p, 894, 60);
      mecha(x, g.opciones && !g.revela ? resta : 0);
    },
  };
  function vela(x, px, py, resta, t) {
    const alto = 14 + resta * 150;
    elipse(x, px, py + 4, 26, 7, "#5a4028");
    caja(x, px - 11, py - alto, 22, alto, 4, "#e8dfc4", "#8a7d5c", 1);
    if (resta > 0) {
      const f = 1 + Math.sin(t * 17) * .12;
      elipse(x, px, py - alto - 13 * f, 7, 14 * f, "#e8a13c"); elipse(x, px, py - alto - 9, 3, 7, "#fbf5e6");
    }
  }

  /* ============================================================ ¡CORTA EL HILO! */
  //           hilos tiempo vueltas cambios un-solo-color
  const HILO = [[4, 24, 1, 0, 0], [4, 20, 1, 0, 0], [5, 17, 1, 0, 0], [6, 15, 2, 0, 1], [7, 14, 2, 1, 1], [8, 13, 3, 1, 1], [10, 12, 4, 2, 1]]
    .map(a => ({ hilos: a[0], tiempo: a[1], vueltas: a[2], cambios: a[3], igual: a[4] }));
  // Sitios del dragón donde puede ir atado un hilo. Los tres primeros son los que se pueden pedir
  const AMARRES = [["la cola", 214, 476], ["el ala", 446, 346], ["la mandíbula", 808, 430], ["el cuerno", 712, 328], ["la cresta", 478, 392],
    ["la pata", 596, 506], ["la otra pata", 374, 506], ["el lomo", 604, 410], ["la panza", 500, 488], ["la punta del ala", 358, 354]];
  const COLORES = ["#c4524b", "#4a7fb5", "#549a62", "#cf9443", "#9a6bc0", "#4fa3a3", "#c77a9b", "#8c9b4a", "#b7b0a2", "#d0663a"];

  function curva(pts) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)];
      for (let k = 0; k < 18; k++) {
        const u = k / 18, u2 = u * u, u3 = u2 * u;
        const f = j => .5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u3);
        out.push([f(0), f(1)]);
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  }
  function trazo(x, pts, color, ancho, hasta) {
    x.strokeStyle = color; x.lineWidth = ancho; x.lineJoin = "round"; x.beginPath();
    pts.slice(0, hasta || pts.length).forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])));
    x.stroke();
  }

  // En la feria no hay dragón: de cada cuerda cuelga un juguete. [nombre, x, altura del nudo]
  const JUGUETES = ["la pelota", "el globo", "la estrella", "el corazón", "el dado", "el gorro", "el aro", "la luna", "la campana", "la cometa"]
    .map((n, i) => [n, 150 + i * 73, i % 2 ? 456 : 392]);
  const colgando = feria => (feria ? JUGUETES : AMARRES);

  const Hilo = {
    nuevo(p) {
      const d = C.util.recorta(p, HILO[p.dif]), n = d.hilos;
      const sitios = p.feria ? mezcla([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, n) : mezcla([0, 1, 2, ...mezcla([3, 4, 5, 6, 7, 8, 9]).slice(0, n - 3)]);
      const hilos = sitios.map((s, i) => {
        const x0 = 220 + i * (520 / (n - 1)), fin = colgando(p.feria)[s], pts = [[x0, 196], [x0, 232]];
        const alturas = d.vueltas;
        for (let k = 1; k <= alturas; k++) pts.push([limita(x0 + (fin[1] - x0) * k / (alturas + 1) + azar(-220, 220), 160, 800), 232 + k * (112 / (alturas + 1)) + azar(-8, 8)]);
        pts.push([fin[1], fin[2] - 34], [fin[1], fin[2]]);
        return { sitio: s, pts: curva(pts), x0, color: d.igual ? "#e3d8bd" : COLORES[i % COLORES.length] };
      });
      const pedidos = p.feria ? mezcla(sitios).slice(0, 3) : mezcla([0, 1, 2]);
      return { d, feria: !!p.feria, fin: d.tiempo, cuenta: 3, hilos, pedidos, pedido: 0, elegido: -1, corte: 0, bien: false, cambioT: -9 };
    },
    parte: g => colgando(g.feria)[g.pedidos[g.pedido]][0],
    actualizar(p, t) {
      const g = p.g;
      if (t < 0) return false;
      if (g.corte) return t >= g.corte + 1.4;
      const toca = g.d.cambios ? Math.min(g.d.cambios, Math.floor(t / (g.d.tiempo / (g.d.cambios + 1.4)))) : 0;
      if (toca > g.pedido) { g.pedido = toca; g.cambioT = t; golpeSordo(); tono(880, ya(), .2, "square", .2); }
      if (t >= g.fin) { g.corte = t; p.burla = t; p.dolor = t; golpeSordo(); }
      return false;
    },
    cortar(p, i, t) {
      const g = p.g;
      if (g.corte || t === null || t < 0 || i < 0 || i >= g.hilos.length) return;
      g.elegido = i; g.corte = t;
      g.bien = g.hilos[i].sitio === g.pedidos[g.pedido];
      g.sobra = 1 - t / g.fin;
      tono(1400, ya(), .06, "square", .25);
      if (g.bien) { p.herido = t; bravo(); } else { p.burla = t; p.dolor = t; golpeSordo(); }
    },
    pulsar(p, px, py, t) {
      const g = p.g;
      // Se corta por el número, o por el tramo de arriba del hilo
      const i = g.hilos.findIndex(h => Math.abs(px - h.x0) < 520 / g.hilos.length / 2 && py > 186 && py < 240);
      this.cortar(p, i, t);
    },
    tecla(p, codigo, abajo, t) { const n = numero(codigo); if (!n) return false; if (abajo) this.cortar(p, n - 1, t); return true; },
    resultado(p) {
      const g = p.g;
      return { r: !g.bien ? "Fallo" : g.sobra >= .35 ? "Perfecto" : "Con errores", resumen: p.feria ? (g.bien ? "cuerda buena" : "cuerda equivocada") : g.bien ? "hilo bueno" : "hilo equivocado", amigos: {}, dato: this.parte(g) };
    },
    dibujar(x, p, t) {
      const g = p.g;
      carpa(x, "#22131c", "#2c1926", 260);
      if (p.feria) g.hilos.forEach(h => {
        const [, jx, jy] = JUGUETES[h.sitio], sale = g.corte && g.bien && h.sitio === g.pedidos[g.pedido];
        juguete(x, h.sitio, jx, jy + 26 + (sale ? Math.sin(t * 11) * 9 : Math.sin(t * 2 + h.sitio) * 2), sale ? 1.35 : 1);
      });
      else dragon(x, t, g.corte && g.bien ? AMARRES[g.pedidos[g.pedido]][0] : null, limita((t - g.corte) / .5, 0, 1));
      enemigo(x, p, 480, 92, 72);
      // la cruceta
      caja(x, 196, 182, 568, 15, 6, "#8a6a45", "#4a3120", 2);
      if (!p.feria) caja(x, 472, 152, 16, 42, 4, "#8a6a45", "#4a3120", 2);
      g.hilos.forEach((h, i) => {
        const cortado = g.corte && g.elegido === i;
        if (cortado) {
          const caida = limita((t - g.corte) / .8, 0, 1);
          trazo(x, h.pts, h.color, 2.5, 14);
          x.save(); x.translate(0, caida * caida * 110); x.globalAlpha = 1 - caida * .8; trazo(x, h.pts.slice(22), h.color, 2.5); x.restore();
        } else {
          trazo(x, h.pts, "rgba(10,6,10,.65)", 5);
          trazo(x, h.pts, g.corte && h.sitio === g.pedidos[g.pedido] ? VERDE : h.color, 2.5);
        }
        const q = h.pts[h.pts.length - 1];
        circulo(x, q[0], q[1], 6, TINTA, OSCURO, 2);
        const viva = !g.corte && !!p.raton && Math.abs(p.raton.x - h.x0) < 520 / g.hilos.length / 2 && p.raton.y > 186 && p.raton.y < 240;
        circulo(x, h.x0, 218, viva ? 19 : 16, viva ? TINTA : "#14101a", h.color, 3);
        texto(x, String((i + 1) % 10), h.x0, 224, 18, viva ? OSCURO : TINTA, "bold");
        if (viva && !p.feria) { x.strokeStyle = TINTA; x.lineWidth = 3; x.beginPath(); x.moveTo(p.raton.x - 12, p.raton.y - 8); x.lineTo(p.raton.x + 12, p.raton.y + 8); x.moveTo(p.raton.x - 12, p.raton.y + 8); x.lineTo(p.raton.x + 12, p.raton.y - 8); x.stroke(); }
      });
      // lo que pide
      const salto = 1 + .35 * limita(1 - (t - g.cambioT) / .5, 0, 1), parte = this.parte(g);
      caja(x, 30, 34, 252, 78, 8, g.cambioT > 0 && t - g.cambioT < .8 ? "#8e2f34" : "rgba(14,10,20,.8)", TINTA, 2);
      texto(x, p.feria ? "Tira de" : "Corta", 156, 58, 17, TINTA, "italic");
      x.save(); x.translate(156, 94); x.scale(salto, salto); texto(x, parte, 0, 0, 27, TINTA, "bold"); x.restore();
      retratoYo(x, p, 894, 60);
      mecha(x, g.corte ? 0 : 1 - limita(t / g.fin, 0, 1));
    },
  };
  // El Dragón de Trapo, de retazos cosidos. El cuerpo sale de una sola espina (punta de la cola → nuca) con su grosor,
  // así que cola, lomo y cuello van unidos y las púas siguen la espalda punto por punto
  const ESPINA = [[134, 430, 3], [164, 458, 8], [222, 480, 14], [292, 478, 21], [362, 458, 37], [442, 450, 49], [528, 452, 51], [590, 446, 42], [642, 420, 27], [692, 398, 21], [740, 392, 22]];
  const LOMO = (() => {
    const pts = [];
    for (let i = 0; i < ESPINA.length - 1; i++) {
      const a = ESPINA[Math.max(0, i - 1)], b = ESPINA[i], c = ESPINA[i + 1], d = ESPINA[Math.min(ESPINA.length - 1, i + 2)];
      for (let k = 0; k < 16; k++) {
        const u = k / 16, u2 = u * u, u3 = u2 * u;
        const f = j => .5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u3);
        pts.push([f(0), f(1), Math.max(2, f(2))]);
      }
    }
    pts.push(ESPINA[ESPINA.length - 1]);
    return pts.map((q, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      return { x: q[0], y: q[1], r: q[2], nx: dy / l, ny: -dx / l };   // la normal mira hacia la espalda
    });
  })();
  const CORTE_COLA = 52, FIN = LOMO.length - 1;
  const TELA = "#5d7a58", SOMBRA = "#46603f", PANZA = "#b9a06c", HILO_D = "#22301f", PUA = "#cf9443", ALA = "#8e4a46";
  const sobre = (q, f) => [q.x + q.nx * q.r * f, q.y + q.ny * q.r * f];

  function figura(x, pts, color, borde, ancho) {
    x.beginPath(); pts.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); x.closePath();
    x.fillStyle = color; x.fill();
    if (borde !== null) { x.strokeStyle = borde || HILO_D; x.lineWidth = ancho || 3; x.lineJoin = "round"; x.stroke(); }
  }
  function puntada(x, pts, color) { x.strokeStyle = color || "rgba(235,225,190,.75)"; x.lineWidth = 2; x.setLineDash([5, 5]); x.beginPath(); pts.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); x.stroke(); x.setLineDash([]); }
  // Un trozo del cuerpo entre dos puntos de la espina. Solo se perfila por arriba y por abajo para que las uniones no se noten
  function tramo(x, de, a) {
    const arriba = [], abajo = [];
    for (let i = de; i <= a; i++) { arriba.push(sobre(LOMO[i], 1)); abajo.push(sobre(LOMO[i], -1)); }
    figura(x, [...arriba, ...abajo.slice().reverse()], TELA, null);
    for (const lado of [arriba, abajo]) { x.strokeStyle = HILO_D; x.lineWidth = 3; x.beginPath(); lado.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); x.stroke(); }
  }
  // Púas: la base va apoyada en el filo de la espalda y la punta sale en la dirección de la normal
  function puas(x, de, a, t) {
    for (let i = de; i <= a; i += 11) {
      const q = LOMO[i], b0 = LOMO[Math.max(0, i - 5)], b1 = LOMO[Math.min(FIN, i + 5)], largo = 7 + q.r * .34 + Math.sin(t * 2 + i) * 1.5;
      const atras = 4 + q.r * .08;
      figura(x, [sobre(b0, .93), [q.x + q.nx * (q.r + largo) - atras * -q.ny, q.y + q.ny * (q.r + largo) - atras * q.nx], sobre(b1, .93)], PUA, HILO_D, 2.5);
    }
  }
  function pata(x, hombro, pie, color, grueso) {
    const [hx, hy] = hombro, [px, py] = pie;
    figura(x, [[hx - grueso, hy], [hx + grueso, hy], [px + grueso * .55, py - 6], [px - grueso * .55, py - 6]], color);
    elipse(x, hx, hy, grueso * 1.15, grueso * 1.05, color);
    x.strokeStyle = HILO_D; x.lineWidth = 3; x.beginPath(); x.ellipse(hx, hy, grueso * 1.15, grueso * 1.05, 0, Math.PI * .95, Math.PI * 2.05); x.stroke();
    x.beginPath(); x.roundRect(px - grueso * .7, py - 10, grueso * 1.9, 14, 7); x.fillStyle = color; x.fill(); x.stroke();
    for (let i = 0; i < 3; i++) { const cx = px - grueso * .3 + i * grueso * .65; figura(x, [[cx - 4, py + 2], [cx + 8, py + 3], [cx + 1, py + 9]], TINTA, HILO_D, 1.5); }
  }
  function alaDragon(x, color, hueso) {
    const S = [556, 424], E = [512, 364], W = [452, 344], dedos = [[352, 352], [380, 396], [436, 414]], base = [508, 430];
    x.beginPath(); x.moveTo(S[0], S[1]); x.lineTo(E[0], E[1]); x.lineTo(W[0], W[1]); x.lineTo(dedos[0][0], dedos[0][1]);
    x.quadraticCurveTo(392, 362, dedos[1][0], dedos[1][1]); x.quadraticCurveTo(414, 382, dedos[2][0], dedos[2][1]); x.quadraticCurveTo(470, 398, base[0], base[1]); x.closePath();
    x.fillStyle = color; x.fill(); x.strokeStyle = HILO_D; x.lineWidth = 3; x.lineJoin = "round"; x.stroke();
    x.lineCap = "round";
    for (const d of dedos) { x.strokeStyle = HILO_D; x.lineWidth = 6; x.beginPath(); x.moveTo(W[0], W[1]); x.lineTo(d[0], d[1]); x.stroke(); x.strokeStyle = hueso; x.lineWidth = 3; x.stroke(); }
    for (const [a, b, g] of [[S, E, 13], [E, W, 10]]) { x.strokeStyle = HILO_D; x.lineWidth = g + 4; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); x.strokeStyle = hueso; x.lineWidth = g; x.stroke(); }
    x.lineCap = "butt";
    figura(x, [[W[0] - 4, W[1] - 4], [W[0] + 2, W[1] - 18], [W[0] + 8, W[1] - 2]], TINTA, HILO_D, 2);
    puntada(x, [[E[0] - 8, E[1] + 14], [444, 376], [412, 388]]);
  }
  function dragon(x, t, cortada, caida) {
    const con = (nombre, eje, giro, baja, dibujo) => {
      x.save();
      if (cortada === nombre) { x.translate(eje[0], eje[1] + baja * caida); x.rotate(giro * caida); x.translate(-eje[0], -eje[1]); }
      dibujo(); x.restore();
    };
    // Lo del lado de allá
    pata(x, [430, 468], [440, 506], SOMBRA, 17); pata(x, [620, 450], [662, 506], SOMBRA, 14);
    x.save(); x.translate(46, -8); x.globalAlpha = .95; alaDragon(x, "#63312f", "#7a5a44"); x.restore();
    // La cola, que puede caerse sola
    con("la cola", [LOMO[CORTE_COLA].x, LOMO[CORTE_COLA].y], -.55, 22, () => {
      const p = LOMO[0];
      figura(x, [[p.x + 4, p.y + 6], [p.x - 20, p.y + 2], [p.x - 8, p.y - 30], [p.x + 14, p.y - 6]], PUA);
      tramo(x, 0, CORTE_COLA); puas(x, 14, CORTE_COLA - 2, t);
      const q = LOMO[CORTE_COLA]; puntada(x, [sobre(q, .85), sobre(q, -.85)]);
    });
    puas(x, CORTE_COLA + 9, FIN - 6, t);
    tramo(x, CORTE_COLA, FIN);
    // Panza de otra tela, con sus pliegues
    const fuera = [], dentro = [];
    for (let i = CORTE_COLA + 6; i <= FIN - 4; i++) { fuera.push(sobre(LOMO[i], -.96)); dentro.push(sobre(LOMO[i], -.34)); }
    figura(x, [...dentro, ...fuera.slice().reverse()], PANZA, HILO_D, 2);
    for (let i = CORTE_COLA + 14; i < FIN - 8; i += 9) { const q = LOMO[i]; x.strokeStyle = "rgba(60,45,20,.55)"; x.lineWidth = 2; x.beginPath(); x.moveTo(...sobre(q, -.36)); x.lineTo(...sobre(q, -.94)); x.stroke(); }
    puntada(x, dentro.filter((_, i) => i % 4 === 0), "rgba(30,40,24,.8)");
    // Dos remiendos
    for (const [px, py, w, h, giro, color] of [[402, 424, 34, 26, -.25, "#7c6a9a"], [586, 428, 26, 22, .3, "#6d8c8a"]]) {
      x.save(); x.translate(px, py); x.rotate(giro); caja(x, -w / 2, -h / 2, w, h, 4, color, HILO_D, 2);
      x.strokeStyle = TINTA; x.lineWidth = 1.5;
      for (let k = -w / 2 + 5; k < w / 2; k += 9) { x.beginPath(); x.moveTo(k - 3, -h / 2 - 3); x.lineTo(k + 3, -h / 2 + 3); x.moveTo(k - 3, h / 2 - 3); x.lineTo(k + 3, h / 2 + 3); x.stroke(); }
      x.restore();
    }
    pata(x, [384, 466], [370, 508], TELA, 20); pata(x, [574, 462], [592, 508], TELA, 17);
    con("el ala", [556, 424], -.7, 40, () => alaDragon(x, ALA, "#b98a58"));
    // Cuernos, mandíbula y cabeza
    for (const [a, c, b] of [[[736, 366], [716, 352], [712, 326]], [[756, 360], [742, 340], [748, 314]]]) {
      x.beginPath(); x.moveTo(a[0] - 7, a[1] + 6); x.quadraticCurveTo(c[0] - 6, c[1], b[0], b[1]); x.quadraticCurveTo(c[0] + 8, c[1] - 4, a[0] + 8, a[1]); x.closePath();
      x.fillStyle = "#e8dcb8"; x.fill(); x.strokeStyle = HILO_D; x.lineWidth = 2.5; x.stroke();
    }
    con("la mandíbula", [754, 414], .7, 8, () => {
      figura(x, [[748, 408], [838, 411], [830, 428], [784, 437], [752, 426]], SOMBRA);
      for (let i = 0; i < 4; i++) figura(x, [[778 + i * 14, 412], [785 + i * 14, 402], [791 + i * 14, 412]], TINTA, HILO_D, 1.5);
    });
    x.beginPath(); x.moveTo(722, 384); x.bezierCurveTo(728, 354, 776, 350, 788, 374); x.quadraticCurveTo(812, 380, 838, 388); x.quadraticCurveTo(852, 398, 842, 408);
    x.lineTo(764, 411); x.quadraticCurveTo(742, 418, 724, 408); x.fillStyle = TELA; x.fill(); x.strokeStyle = HILO_D; x.lineWidth = 3; x.stroke();
    for (let i = 0; i < 5; i++) figura(x, [[776 + i * 13, 410], [782 + i * 13, 420], [788 + i * 13, 410]], TINTA, HILO_D, 1.5);
    circulo(x, 764, 380, 11, "#e8dcb8", HILO_D, 2.5);
    for (const [dx, dy] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) circulo(x, 764 + dx, 380 + dy, 1.8, HILO_D);
    circulo(x, 830, 394, 3.5, HILO_D);
    puntada(x, [[730, 394], [748, 400], [770, 398], [800, 396]], "rgba(30,40,24,.8)");
  }

  const TONOS = ["#c4524b", "#4a7fb5", "#d9b45c", "#c9628f", "#549a62", "#9a6bc0", "#cf7d3c", "#e8dcb8", "#cf9443", "#4f9d9d"];
  // Un juguete de feria por cuerda, cada uno con su forma y su color
  function juguete(x, i, px, py, s) {
    x.save(); x.translate(px, py); x.scale(s, s); x.fillStyle = TONOS[i]; x.strokeStyle = "#241b14"; x.lineWidth = 2.5; x.lineJoin = "round";
    const forma = pts => { x.beginPath(); pts.forEach(([a, b], k) => (k ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); x.stroke(); };
    const redondo = (a, b, r) => { x.beginPath(); x.arc(a, b, r, 0, Math.PI * 2); x.fill(); x.stroke(); };
    if (i === 0) { redondo(0, 0, 24); x.beginPath(); x.moveTo(-23, -6); x.quadraticCurveTo(0, 8, 23, -6); x.stroke(); }
    else if (i === 1) { x.beginPath(); x.ellipse(0, -3, 19, 24, 0, 0, Math.PI * 2); x.fill(); x.stroke(); forma([[-5, 26], [0, 20], [5, 26]]); }
    else if (i === 2) forma(Array.from({ length: 10 }, (_, k) => { const a = k * Math.PI / 5 - Math.PI / 2, q = k % 2 ? 12 : 27; return [Math.cos(a) * q, Math.sin(a) * q]; }));
    else if (i === 3) { x.beginPath(); x.moveTo(0, 22); x.bezierCurveTo(-34, 0, -24, -30, 0, -10); x.bezierCurveTo(24, -30, 34, 0, 0, 22); x.fill(); x.stroke(); }
    else if (i === 4) { forma([[-21, -21], [21, -21], [21, 21], [-21, 21]]); x.fillStyle = "#241b14"; for (const [a, b] of [[-10, -10], [0, 0], [10, 10]]) { x.beginPath(); x.arc(a, b, 3.5, 0, Math.PI * 2); x.fill(); } }
    else if (i === 5) { forma([[0, -28], [22, 20], [-22, 20]]); x.fillStyle = TINTA; redondo(0, -28, 6); }
    else if (i === 6) { x.lineWidth = 12; x.beginPath(); x.arc(0, 0, 18, 0, Math.PI * 2); x.stroke(); x.lineWidth = 7; x.strokeStyle = TONOS[i]; x.stroke(); }
    else if (i === 7) { x.beginPath(); x.arc(0, 0, 24, .6, Math.PI * 2 - .6); x.quadraticCurveTo(-4, 0, Math.cos(.6) * 24, Math.sin(.6) * 24); x.fill(); x.stroke(); }
    else if (i === 8) { x.beginPath(); x.moveTo(-23, 16); x.quadraticCurveTo(-18, 12, -16, -4); x.bezierCurveTo(-14, -30, 14, -30, 16, -4); x.quadraticCurveTo(18, 12, 23, 16); x.closePath(); x.fill(); x.stroke(); redondo(0, 21, 5); }
    else { forma([[0, -26], [19, -4], [0, 24], [-19, -4]]); x.beginPath(); x.moveTo(0, -26); x.lineTo(0, 24); x.moveTo(-19, -4); x.lineTo(19, -4); x.stroke(); }
    x.restore();
  }

  /* ============================================================ ¡PONTE LA MÁSCARA! */
  // Una fila de máscaras por dificultad, de la más simpática a la peor
  const ATLAS = "assets/circo/mascaras.webp", CELDA = 128;
  //               cuántas segundos-cada-una de-más cambios tiempo-para-contestar
  const MASCARAS = [[3, 1.3, 1, 0, 20], [3, 1.15, 1, 0, 18], [4, 1.0, 1, 0, 18], [5, .82, 1, 0, 18], [6, .68, 2, 0, 18], [7, .56, 1, 1, 18], [7, .46, 1, 1, 16]]
    .map(a => ({ n: a[0], cada: a[1], extra: a[2], cambios: a[3], tiempo: a[4] }));

  function mascara(x, fila, m, cx, cy, r) {
    const h = imagen(ATLAS);
    elipse(x, cx, cy, r * .93, r * 1.02, "rgba(214,201,170,.9)");
    if (h && h.complete && h.naturalWidth) x.drawImage(h, m * CELDA, fila * CELDA, CELDA, CELDA, cx - r, cy - r, r * 2, r * 2);
  }

  const Mascaras = {
    nuevo(p) {
      const d = C.util.recorta(p, p.feria ? Object.assign({}, MASCARAS[p.dif], { cambios: 0 }) : MASCARAS[p.dif]);
      const todas = mezcla([0, 1, 2, 3, 4, 5, 6, 7]);
      const orden = todas.slice(0, d.n), libres = todas.slice(d.n);
      const opciones = mezcla([...orden, ...libres.slice(0, d.extra)]);
      const cambios = [];
      mezcla(orden.map((_, i) => i)).slice(0, d.cambios).forEach(i => {
        // Una del orden pasa a ser otra que no había desfilado
        const nueva = libres[libres.length - 1 - cambios.length];
        if (!opciones.includes(nueva)) opciones.splice(Math.floor(Math.random() * opciones.length), 0, nueva);
        cambios.push({ i, nueva });
      });
      const desfile = d.n * d.cada + .5, aviso = cambios.length * 1.7;
      return { d, fin: 999, cuenta: 3, orden, opciones, cambios, desfile, aviso, paso: 0, errores: 0, puestas: [], cambiado: 0, temblor: -9, acabado: 0 };
    },
    cargar() { imagen(ATLAS); },
    actualizar(p, t) {
      const g = p.g;
      if (t < 0) return false;
      if (g.acabado) return t >= g.acabado + 1.2;
      const desde = t - g.desfile;
      if (desde >= 0 && g.cambiado < g.cambios.length && desde >= g.cambiado * 1.7) { const c = g.cambios[g.cambiado++]; g.orden[c.i] = c.nueva; g.cambioT = t; golpeSordo(); }
      if (t - g.desfile - g.aviso >= g.d.tiempo) { g.errores += g.d.n - g.paso; g.paso = g.d.n; g.acabado = t; p.burla = t; }
      return false;
    },
    fase: (g, t) => (t < g.desfile ? "desfile" : t < g.desfile + g.aviso ? "cambio" : "contesta"),
    sitio(g, i) {
      const n = g.opciones.length, porFila = n > 6 ? Math.ceil(n / 2) : n, fila = Math.floor(i / porFila), enFila = Math.min(porFila, n - fila * porFila);
      return { x: 480 + (i % porFila - (enFila - 1) / 2) * 134, y: n > 6 ? 382 + fila * 104 : 436, r: n > 6 ? 52 : 62 };
    },
    elegir(p, i, t) {
      const g = p.g;
      if (g.acabado || t === null || t < 0 || this.fase(g, t) !== "contesta" || i < 0 || i >= g.opciones.length) return;
      const bien = g.opciones[i] === g.orden[g.paso];
      g.puestas.push({ m: g.orden[g.paso], bien });
      if (bien) { p.herido = t; campana([523, 587, 659, 698, 784, 880, 988, 1046][g.paso % 8]); }
      else { g.errores++; g.temblor = t; p.burla = t; p.dolor = t; golpeSordo(); }
      if (++g.paso >= g.d.n) { g.acabado = t; if (g.errores < 2) bravo(); }
    },
    pulsar(p, px, py, t) {
      const g = p.g;
      this.elegir(p, g.opciones.findIndex((_, i) => { const s = this.sitio(g, i); return Math.hypot(px - s.x, py - s.y) < s.r; }), t);
    },
    tecla(p, codigo, abajo, t) { const n = numero(codigo); if (!n) return false; if (abajo) this.elegir(p, n - 1, t); return true; },
    resultado(p) {
      const g = p.g;
      return { r: g.errores === 0 ? "Perfecto" : g.errores === 1 ? "Con errores" : "Fallo", resumen: `${g.d.n - g.errores} de ${g.d.n}`, amigos: {} };
    },
    dibujar(x, p, t) {
      const g = p.g, fase = this.fase(g, t), n = g.d.n, fila = p.feria ? 0 : p.dif;   // en la feria, las simpáticas
      carpa(x, "#161b2b", "#1f2638", 240);
      const temblor = t - g.temblor < .3 ? Math.sin(t * 70) * 8 : 0;
      enemigo(x, p, 480 + temblor, 140, 106);
      if (t >= 0 && fase === "desfile") {
        const i = Math.floor(t / g.d.cada);
        if (i < n) {
          const e = t - i * g.d.cada, entra = limita(e / .12, 0, 1), sale = limita((g.d.cada - e) / .08, 0, 1);
          const talla = 122 * (.7 + .3 * entra) * sale;
          if (talla > 2) mascara(x, fila, g.orden[i], 480, 142, talla);
        }
      }
      if (fase === "cambio" && t - g.cambioT < 1.5) {
        const c = g.cambios[g.cambiado - 1];
        caja(x, 280, 268, 400, 140, 10, "#8e2f34", TINTA, 3);
        texto(x, `¡La ${c.i + 1}.ª cambia!`, 416, 348, 30, TINTA, "bold");
        mascara(x, fila, c.nueva, 610, 338, 62);
      }
      const ancho = Math.min(80, 600 / n);
      for (let i = 0; i < n; i++) {
        const cx = 480 + (i - (n - 1) / 2) * ancho, cy = 290, q = g.puestas[i];
        if (fase === "cambio" && t - g.cambioT < 1.5) break;
        circulo(x, cx, cy, ancho * .4, "rgba(10,6,14,.55)", i === g.paso && fase === "contesta" ? TINTA : "#4a4254", i === g.paso ? 4 : 2);
        if (q) { mascara(x, fila, q.m, cx, cy, ancho * .42); circulo(x, cx, cy, ancho * .45, null, q.bien ? VERDE : ROJO, 4); }
        else texto(x, String(i + 1), cx, cy + 7, 19, "#7a7088", "bold");
      }
      if (fase === "contesta") g.opciones.forEach((m, i) => {
        const s = this.sitio(g, i), viva = !g.acabado && encima(p, s.x, s.y, s.r);
        mascara(x, fila, m, s.x, s.y - (viva ? 6 : 0), viva ? s.r * 1.08 : s.r);
      });
      placa(x, p.enemigo.nombre, 1 - (g.puestas.filter(q => q.bien).length / n), 40, 40);
      retratoYo(x, p, 894, 60);
      mecha(x, fase === "contesta" && !g.acabado ? 1 - limita((t - g.desfile - g.aviso) / g.d.tiempo, 0, 1) : 0);
    },
  };

  /* ============================================================ EL DEDAL */
  // El botón pasa de los dedales a sus manos y vuelve. Puede acabar en cualquiera de los dos sitios
  //             pasos segundos-cada-uno vuelo-del-botón tiempo cuántos-pasos-son-un-tiro
  const DEDAL = [[6, .6, .56, 12, .3], [7, .52, .49, 12, .3], [9, .43, .39, 11, .34], [11, .36, .32, 10, .38], [14, .29, .25, 10, .4], [17, .24, .2, 9, .42], [21, .19, .16, 8, .45]]
    .map(a => ({ pasos: a[0], cada: a[1], vuelo: a[2], tiempo: a[3], tiros: a[4] }));
  const PUESTOS = [290, 480, 670], MESA = 424;
  const SITIOS_MANO = [[118, 344], [216, 178], [744, 178], [842, 344]];
  const MANOS_DEDAL = [1, 2, 4, 5];       // qué dibujo de la hoja es cada una
  // El salto del botón, por dificultad: parte del vuelo que dura y cuánto se levanta
  const SALTO = [.75, .6, .45, .4, .4, .45, .5], ARCO = [44, 34, 24, 18, 16, 14, 14];

  // En la feria es el juego de siempre: tres dedales y nada de manos
  function barajaFeria(d) {
    let loc = Math.floor(Math.random() * 3), antes = "";
    const inicial = loc, movs = [], en = i => ({ mano: false, i });
    for (let k = 0; k < d.pasos; k++) {
      // Los tres últimos son siempre cambios y en los dos del final se mueve el que la tiene
      const resta = d.pasos - k;
      const tipo = resta <= 3 ? "cambio" : Math.random() < d.tiros ? "tiro" : Math.random() < .15 ? "amago" : "cambio";
      const m = { tipo, de: en(loc), a: en(loc), sitio: [0, 1, 2, 3], espera: Math.random() };
      if (tipo === "tiro") loc = (loc + 1 + Math.floor(Math.random() * 2)) % 3;
      else if (tipo === "cambio") {
        let par;
        do { par = mezcla([0, 1, 2]).slice(0, 2).sort(); } while (par.join("") === antes || (resta <= 2 && !par.includes(loc)));
        antes = par.join(""); m.par = par;
        if (par.includes(loc)) loc = par[0] === loc ? par[1] : par[0];
      }
      m.a = en(loc);
      movs.push(m);
    }
    return { inicial, movs, final: en(loc) };
  }
  function baraja(d) {
    const aMano = Math.random() < .5, otro = (n, i) => (i + 1 + Math.floor(Math.random() * (n - 1))) % n;
    let loc = { mano: false, i: Math.floor(Math.random() * 3) }, sitio = [0, 1, 2, 3];
    const inicial = loc.i, movs = [];
    let antes = "";
    for (let k = 0; k < d.pasos; k++) {
      const resta = d.pasos - k;
      let tipo = Math.random() < d.tiros ? "tiro" : Math.random() < .15 ? "amago" : loc.mano && Math.random() < .5 ? "manos" : "cambio";
      let destino = null;
      // Los cuatro últimos pasos dejan el botón donde toque sin que el dibujo de la jugada delate cuál es.
      // Después del último salto quedan dos revoltijos
      if (resta === 4) { tipo = "tiro"; destino = aMano ? { mano: false, i: Math.floor(Math.random() * 3) } : { mano: true, i: Math.floor(Math.random() * 4) }; }
      if (resta === 3) { tipo = "tiro"; destino = aMano ? { mano: true, i: Math.floor(Math.random() * 4) } : { mano: false, i: Math.floor(Math.random() * 3) }; }
      if (resta <= 2) tipo = aMano ? "manos" : "cambio";
      const m = { tipo, de: loc, a: loc, sitio: sitio.slice(), espera: Math.random() };
      if (tipo === "tiro") {
        if (!destino) destino = loc.mano ? (Math.random() < .6 ? { mano: false, i: Math.floor(Math.random() * 3) } : { mano: true, i: otro(4, loc.i) }) : { mano: true, i: Math.floor(Math.random() * 4) };
        if (destino.mano === loc.mano && destino.i === loc.i) destino = { mano: loc.mano, i: otro(loc.mano ? 4 : 3, loc.i) };
        loc = m.a = destino;
      } else if (tipo === "cambio") {
        let par;
        do { par = mezcla([0, 1, 2]).slice(0, 2).sort(); } while (par.join("") === antes || (resta <= 2 && !loc.mano && !par.includes(loc.i)));
        antes = par.join(""); m.par = par;
        if (!loc.mano && par.includes(loc.i)) loc = m.a = { mano: false, i: par[0] === loc.i ? par[1] : par[0] };
      } else if (tipo === "manos") {
        const a = loc.mano ? loc.i : Math.floor(Math.random() * 4), b = otro(4, a);
        const s = sitio[a]; sitio[a] = sitio[b]; sitio[b] = s; m.sitio = sitio.slice(); m.par = [a, b];
      } else m.i = Math.floor(Math.random() * 4);
      movs.push(m);
    }
    return { inicial, movs, final: loc };
  }

  const Dedal = {
    sinManos: true,
    nuevo(p) {
      const d = C.util.recorta(p, DEDAL[p.dif]), b = p.feria ? barajaFeria(d) : baraja(d), ensena = p.rush ? 1.1 : 1.6;
      return { d, fin: 999, cuenta: 3, ensena, baraja: ensena + d.pasos * d.cada, movs: b.movs, inicial: b.inicial, final: b.final, elegido: null, contesta: 0, paso: -1 };
    },
    cargar() { imagen(C.util.HOJA_MANOS); },
    actualizar(p, t) {
      const g = p.g;
      if (t < 0) return false;
      if (g.contesta) return t >= g.contesta + 2;
      const i = Math.floor((t - g.ensena) / g.d.cada);
      if (i >= 0 && i < g.movs.length && i !== g.paso) { g.paso = i; tono(220 + (i % 3) * 40, ya(), .05, "square", .12); }
      if (t >= g.baraja + g.d.tiempo) { g.contesta = t; g.elegido = null; p.burla = t; p.dolor = t; golpeSordo(); }
      return false;
    },
    bien: g => !!g.elegido && g.elegido.mano === g.final.mano && g.elegido.i === g.final.i,
    // Dónde está cada mano ahora mismo (se mecen y a veces cambian de sitio)
    manos(g, t) {
      const i = Math.floor((t - g.ensena) / g.d.cada), n = g.movs.length;
      const m = i >= 0 && i < n ? g.movs[i] : null;
      const ahora = m ? m.sitio : i >= n ? g.movs[n - 1].sitio : [0, 1, 2, 3];
      const antes = m ? (i ? g.movs[i - 1].sitio : [0, 1, 2, 3]) : ahora;
      const u = m ? limita((t - g.ensena - i * g.d.cada) / (g.d.cada * .92), 0, 1) : 1, s = u * u * (3 - 2 * u);
      return [0, 1, 2, 3].map(k => {
        const a = SITIOS_MANO[antes[k]], b = SITIOS_MANO[ahora[k]], arco = antes[k] === ahora[k] ? 0 : Math.sin(s * Math.PI) * (k % 2 ? -52 : 52);
        return { x: a[0] + (b[0] - a[0]) * s + Math.sin(t * 2.1 + k * 2) * 9, y: a[1] + (b[1] - a[1]) * s + arco + Math.cos(t * 2.7 + k) * 8 };
      });
    },
    elegir(p, quien, t) {
      const g = p.g;
      if (g.contesta || t === null || t < g.baraja) return;
      g.contesta = t; g.elegido = quien;
      if (this.bien(g)) { p.herido = t; bravo(); } else { p.burla = t; p.dolor = t; golpeSordo(); }
    },
    pulsar(p, px, py, t) {
      const g = p.g, manos = p.feria ? [] : this.manos(g, t);
      const k = manos.findIndex(m => Math.hypot(px - m.x, py - m.y) < 70);
      if (k >= 0) { this.elegir(p, { mano: true, i: k }, t); return; }
      const i = PUESTOS.findIndex(dx => Math.abs(px - dx) < 62 && py > MESA - 120 && py < MESA + 30);
      if (i >= 0) this.elegir(p, { mano: false, i }, t);
    },
    // 1 a 3 los dedales, 4 a 7 las manos
    tecla(p, codigo, abajo, t) { const n = numero(codigo); if (!n || n > (p.feria ? 3 : 7)) return false; if (abajo) this.elegir(p, n <= 3 ? { mano: false, i: n - 1 } : { mano: true, i: n - 4 }, t); return true; },
    resultado(p) {
      const g = p.g;
      return { r: this.bien(g) ? "Perfecto" : "Fallo", resumen: this.bien(g) ? "encontrado" : g.final.mano ? "estaba en una mano" : p.feria ? "estaba en otro cubilete" : "estaba en otro dedal", amigos: {} };
    },
    dibujar(x, p, t) {
      const g = p.g;
      carpa(x, "#24141a", "#301b22", 220);
      if (p.manos) C.util.rondan(x, p, t, .4);     // pasan por detrás, apagadas: no son de las que guardan el botón
      enemigo(x, p, 480, 150, 108);
      elipse(x, 480, MESA + 34, 340, 76, "#3a2a20"); elipse(x, 480, MESA + 16, 340, 72, "#5f3a3c"); elipse(x, 480, MESA + 16, 310, 62, "#6d4245");
      const i = Math.floor((t - g.ensena) / g.d.cada), m = i >= 0 && i < g.movs.length ? g.movs[i] : null;
      const dentro = m ? t - g.ensena - i * g.d.cada : 0;
      const pos = [0, 1, 2].map(k => ({ x: PUESTOS[k], y: MESA }));
      if (m && m.tipo === "cambio") {
        const [a, b] = m.par, u = limita(dentro / (g.d.cada * .92), 0, 1), s = u * u * (3 - 2 * u);
        pos[a] = { x: PUESTOS[a] + (PUESTOS[b] - PUESTOS[a]) * s, y: MESA - Math.sin(s * Math.PI) * 58 };
        pos[b] = { x: PUESTOS[b] + (PUESTOS[a] - PUESTOS[b]) * s, y: MESA + Math.sin(s * Math.PI) * 34 };
      }
      // En un salto (y en un amago) brincan los tres a la vez
      if (m && !g.contesta && (m.tipo === "tiro" || m.tipo === "amago")) {
        const brinco = Math.sin(limita(dentro / (g.d.cada * .92), 0, 1) * Math.PI) * 16;
        pos.forEach(q => { q.y -= brinco; });
      }
      const manos = this.manos(g, t);
      const lugar = loc => (loc.mano ? manos[loc.i] : { x: PUESTOS[loc.i], y: MESA - 6 });
      const arriba = t >= 0 && t < g.ensena ? Math.min(1, t / .25, (g.ensena - t) / .25) : 0;
      const bolita = p.feria ? pelota : boton, tapa = p.feria ? cubilete : dedal;
      if (t < g.ensena) bolita(x, PUESTOS[g.inicial], MESA + 2);
      const todos = g.contesta ? limita((t - g.contesta - .45) / .25, 0, 1) : 0;
      // el botón en el aire: se dibuja antes que los dedales y las manos, así pasa por detrás
      if (m && m.tipo === "tiro" && !g.contesta) {
        const dura = g.d.vuelo * SALTO[p.dif], f = (dentro - Math.max(0, g.d.cada - dura) * m.espera) / dura;
        if (f > 0 && f < 1) { const a = lugar(m.de), b = lugar(m.a); bolita(x, a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f - Math.sin(f * Math.PI) * ARCO[p.dif]); }
      }
      [0, 1, 2].sort((a, b) => pos[a].y - pos[b].y).forEach(k => {
        let sube = k === g.inicial && t < g.ensena ? arriba * 78 : 0;
        const elegido = g.contesta && g.elegido && !g.elegido.mano && g.elegido.i === k;
        if (g.contesta) sube = 78 * (elegido ? limita((t - g.contesta) / .2, 0, 1) : todos);
        const viva = !g.contesta && t > g.baraja && !!p.raton && Math.abs(p.raton.x - PUESTOS[k]) < 62 && p.raton.y > MESA - 120 && p.raton.y < MESA + 30;
        if (g.contesta && !g.final.mano && g.final.i === k && sube > 4) bolita(x, PUESTOS[k], MESA + 2);
        tapa(x, pos[k].x, pos[k].y - sube - (viva ? 8 : 0));
      });
      (p.feria ? [] : manos).forEach((h, k) => {
        const chasca = m && ((m.tipo === "amago" && m.i === k) || (m.tipo === "tiro" && ((m.a.mano && m.a.i === k) || (m.de.mano && m.de.i === k)))) ? Math.sin(limita(dentro / (g.d.cada * .9), 0, 1) * Math.PI) : 0;
        const viva = !g.contesta && t > g.baraja && encima(p, h.x, h.y, 70);
        const giro = (h.x < 480 ? .5 : -.5) + Math.sin(t * 3 + k) * .07;
        if (g.contesta && g.final.mano && g.final.i === k) circulo(x, h.x, h.y, 76, "rgba(84,154,98,.35)", VERDE, 6);
        else if (g.contesta && g.elegido && g.elegido.mano && g.elegido.i === k) circulo(x, h.x, h.y, 76, "rgba(196,82,75,.3)", ROJO, 6);
        C.util.mano(x, MANOS_DEDAL[k], h.x, h.y, (viva ? 150 : 138) * (1 + chasca * .22), giro);
        if (g.contesta && g.final.mano && g.final.i === k) boton(x, h.x, h.y - 8);
      });
      if (!g.contesta && t >= g.baraja) texto(x, "?", 480, 330, 54 + Math.sin(t * 5) * 4, TINTA, "bold");
      placa(x, p.enemigo.nombre, this.bien(g) ? 0 : 1, 40, 40);
      retratoYo(x, p, 894, 60);
      mecha(x, g.contesta || t < g.baraja ? 0 : 1 - limita((t - g.baraja) / g.d.tiempo, 0, 1));
    },
  };
  function boton(x, px, py) {
    elipse(x, px, py, 17, 11, "#b23a3f"); elipse(x, px, py - 2, 12, 7, "#d5565a");
    [[-4, -3], [4, -3], [-4, 1], [4, 1]].forEach(q => circulo(x, px + q[0], py + q[1], 1.8, "#4a1518"));
  }
  // Los de la feria: una pelota y tres cubiletes de colores
  function pelota(x, px, py) { circulo(x, px, py - 4, 15, "#d5565a", "#4a1518", 2); circulo(x, px - 5, py - 9, 4, "rgba(255,255,255,.65)"); }
  function cubilete(x, px, py) {
    x.beginPath(); x.moveTo(px - 48, py + 8); x.lineTo(px - 32, py - 84); x.quadraticCurveTo(px, py - 92, px + 32, py - 84); x.lineTo(px + 48, py + 8); x.quadraticCurveTo(px, py + 26, px - 48, py + 8);
    x.fillStyle = "#c4524b"; x.fill(); x.strokeStyle = "#4a1f1c"; x.lineWidth = 3; x.stroke();
    x.strokeStyle = "#efe4c8"; x.lineWidth = 9;
    for (const [y, a] of [[-58, 36], [-18, 43]]) { x.beginPath(); x.moveTo(px - a, py + y); x.quadraticCurveTo(px, py + y + 10, px + a, py + y); x.stroke(); }
    elipse(x, px, py - 85, 31, 8, "#a63d38");
  }
  function dedal(x, px, py) {
    x.beginPath(); x.moveTo(px - 46, py + 8); x.lineTo(px - 34, py - 72); x.quadraticCurveTo(px, py - 104, px + 34, py - 72); x.lineTo(px + 46, py + 8); x.quadraticCurveTo(px, py + 24, px - 46, py + 8);
    x.fillStyle = "#9aa0a8"; x.fill(); x.strokeStyle = "#3c4046"; x.lineWidth = 3; x.stroke();
    x.fillStyle = "rgba(255,255,255,.3)"; x.beginPath(); x.moveTo(px - 30, py - 2); x.lineTo(px - 22, py - 68); x.lineTo(px - 10, py - 76); x.lineTo(px - 14, py + 4); x.fill();
    for (let f = 0; f < 3; f++) for (let c = -2; c <= 2; c++) circulo(x, px + c * (11 + f) + (f % 2 ? 5 : 0), py - 68 + f * 17, 2.6, "#5d636c");
    x.beginPath(); x.moveTo(px - 45, py - 2); x.quadraticCurveTo(px, py + 12, px + 45, py - 2); x.strokeStyle = "#3c4046"; x.stroke();
  }

  /* ============================================================ ¡CIERRA! */
  //            segundos cada-cuánto velocidad clases-de-bestia
  const CIERRA = [[16, 3.3, .19, 1], [16, 3.0, .2, 1], [19, 2.4, .23, 2], [21, 2.0, .26, 2], [23, 1.5, .31, 3], [25, 1.15, .37, 4], [27, .9, .43, 4]]
    .map(a => ({ dur: a[0], cada: a[1], vel: a[2], clases: a[3] }));
  const BESTIAS = ["hugo", "toribio", "obdulio", "otto"];
  const VIAS = [250, 480, 710], ARRIBA = 168, ABAJO = 500, EN_PUERTA = .7, SUBE = ARRIBA + (ABAJO - ARRIBA) * EN_PUERTA;
  const paso = { hugo: 1, toribio: 1.3, obdulio: .72, otto: .9 };
  const EMPUJE = 1.1;

  function manada(d) {
    const lista = [];
    let llega = 2.6, via = 1, previa = "";
    while (llega < d.dur - .6) {
      const clase = BESTIAS[Math.floor(Math.random() * d.clases)];
      via = (via + 1 + Math.floor(Math.random() * 2)) % 3;
      const viaje = EN_PUERTA / (d.vel * paso[clase]);
      const otra = (via + 1 + Math.floor(Math.random() * 2)) % 3;
      lista.push({ clase, via, desde: clase === "otto" ? otra : via, sale: llega - viaje, llega, u: 0, estado: "viene", empuje: 0, fin: 0 });
      // hueco suficiente para mover la palanca (y para aguantar al pesado)
      llega += Math.max(clase === "obdulio" ? EMPUJE + .5 : .55, d.cada * azar(.75, 1.25));
      previa = clase;
    }
    return lista;
  }

  const Cierra = {
    nuevo(p) {
      const d = C.util.recorta(p, CIERRA[p.dif]);
      return { d, fin: d.dur, cuenta: 3, bestias: manada(d), cerrada: -1, desde: -9, llegadas: 0, atrapadas: 0, susto: -9 };
    },
    cargar(p) { p.bestias = {}; BESTIAS.forEach(n => { p.bestias[n] = imagen(`assets/enemigos/circo-${n}.png`); }); },
    actualizar(p, t, dt) {
      const g = p.g;
      if (t < 0) return false;
      for (const b of g.bestias) {
        if (t < b.sale || b.estado === "presa" || b.estado === "libre") continue;
        const cerrado = g.cerrada === b.via && t - g.desde >= .08;
        if (b.estado === "empuja") {
          if (!cerrado) b.estado = "pasa";
          else if ((b.empuje += dt) >= EMPUJE) atrapar(p, b, t);
          continue;
        }
        const antes = b.u;
        b.u += g.d.vel * paso[b.clase] * dt;
        // La rana mira: si la puerta ya estaba echada cuando aún venía lejos, la salta
        if (b.clase === "toribio" && b.estado === "viene" && antes < .46 && b.u >= .46 && g.cerrada === b.via) b.estado = "salta";
        if (antes < EN_PUERTA && b.u >= EN_PUERTA && cerrado) {
          if (b.estado === "salta") { /* por encima */ }
          else if (b.clase === "obdulio" && b.estado === "viene") { b.estado = "empuja"; b.u = EN_PUERTA; golpeSordo(); }
          else atrapar(p, b, t);
        }
        if (b.u >= 1) { b.estado = "libre"; b.fin = t; g.llegadas++; g.susto = t; p.burla = t; p.dolor = t; golpeSordo(); }
      }
      return g.llegadas >= 2 || t >= g.fin;
    },
    mover(p, via, t) {
      const g = p.g;
      if (t === null || t < 0 || via < 0 || via > 2) return;
      g.cerrada = g.cerrada === via ? -1 : via;
      g.desde = t;
      tono(g.cerrada < 0 ? 190 : 120, ya(), .09, "square", .25);
    },
    pulsar(p, px, py, t) { if (py > 120) this.mover(p, VIAS.findIndex(vx => Math.abs(px - vx) < 100), t); },
    tecla(p, codigo, abajo, t) {
      const n = numero(codigo), flecha = { ArrowLeft: 1, ArrowDown: 2, ArrowRight: 3 }[codigo] || 0, v = n || flecha;
      if (!v || v > 3) return false;
      if (abajo) this.mover(p, v - 1, t);
      return true;
    },
    resultado(p) {
      const g = p.g;
      return { r: g.llegadas === 0 ? "Perfecto" : g.llegadas === 1 ? "Con errores" : "Fallo", resumen: g.llegadas === 1 ? "se escapó 1" : `se escaparon ${g.llegadas}`, amigos: {} };
    },
    dibujar(x, p, t) {
      const g = p.g;
      carpa(x, "#1b1a14", "#242219", 250);
      VIAS.forEach((vx, i) => {
        caja(x, vx - 82, ARRIBA - 14, 164, ABAJO - ARRIBA + 14, 6, "#6d4f3a");
        x.fillStyle = "#5c4231"; for (let y = ARRIBA; y < ABAJO; y += 34) x.fillRect(vx - 82, y, 164, 3);
        // la jaula abierta
        caja(x, vx - 62, ARRIBA - 34, 124, 44, 5, "#201b18", "#8d9299", 3);
        x.fillStyle = "#8d9299"; for (let k = -2; k <= 2; k++) x.fillRect(vx + k * 24 - 2, ARRIBA - 34, 4, 44);
      });
      enemigo(x, p, 480, 66, 58);
      // las bestias, de atrás hacia delante
      for (const b of g.bestias.filter(b => t >= b.sale).sort((a, c) => a.u - c.u)) {
        if (b.estado === "libre") continue;
        const mezcla_ = limita((b.u - .28) / .2, 0, 1), bx = VIAS[b.desde] + (VIAS[b.via] - VIAS[b.desde]) * mezcla_;
        let u = b.u, alto = 0, giro = 0, alfa = 1;
        if (b.estado === "presa") { const e = t - b.fin; if (e > .6) continue; u = EN_PUERTA - e * .7; alfa = 1 - e / .6; giro = e * 7; }
        if (b.clase === "toribio" && b.estado !== "presa") alto = b.estado === "salta" && u > .55 && u < .86 ? Math.sin((u - .55) / .31 * Math.PI) * 74 : Math.abs(Math.sin(u * 30)) * 14;
        if (b.clase === "otto") alto = 30 + Math.sin(t * 9) * 6;
        const by = ARRIBA + (ABAJO - ARRIBA) * u, r = b.clase === "obdulio" ? 48 : 38;
        const sacude = b.estado === "empuja" ? Math.sin(t * 40) * 5 : 0;
        elipse(x, bx, by + r * .7, r * .8, 9, "rgba(10,8,6,.4)");
        x.save(); x.translate(bx + sacude, by - alto); x.rotate(giro); x.globalAlpha = alfa;
        ficha(x, p.bestias && p.bestias[b.clase], 0, 0, r);
        x.restore();
        if (b.estado === "empuja") { caja(x, bx - 34, by - r - 14, 68, 8, 4, "#14100c"); caja(x, bx - 34, by - r - 14, 68 * limita(b.empuje / EMPUJE, 0, 1), 8, 4, TINTA); }
      }
      VIAS.forEach((vx, i) => {
        const cae = g.cerrada === i ? limita((t - g.desde) / .08, 0, 1) : 0;
        for (const lado of [-90, 82]) caja(x, vx + lado, SUBE - 74, 8, 90, 2, "#4a3120");
        x.save(); x.beginPath(); x.rect(vx - 82, SUBE - 74, 164, 92); x.clip();
        const y = SUBE - 140 + cae * 74;
        x.fillStyle = "#b5bac2"; for (let k = -3; k <= 3; k++) x.fillRect(vx + k * 25 - 3, y, 6, 82);
        x.fillStyle = "#8d9299"; x.fillRect(vx - 82, y + 6, 164, 8); x.fillRect(vx - 82, y + 66, 164, 8);
        x.restore();
        caja(x, vx - 82, SUBE - 82, 164, 12, 4, "#8a6a45", "#4a3120", 2);
        circulo(x, vx - 100, SUBE - 8, 17, g.cerrada === i ? ROJO : "#14101a", TINTA, 2);
        texto(x, String(i + 1), vx - 100, SUBE - 2, 18, TINTA, "bold");
      });
      // el público
      const susto = t - g.susto < .6;
      if (susto) { x.fillStyle = `rgba(196,82,75,${.45 * (1 - (t - g.susto) / .6)})`; x.fillRect(0, 0, 960, 540); }
      for (let i = 0; i < 22; i++) {
        const cx = 22 + i * 44, cy = 540 - 8 - (i % 3) * 5 - (susto ? Math.abs(Math.sin(t * 20 + i)) * 12 : 0);
        circulo(x, cx, cy, 17, "#14101a", "#3b3346", 2); elipse(x, cx, cy + 26, 26, 18, "#14101a");
      }
      placa(x, p.enemigo.nombre, 1 - limita(t / g.fin, 0, 1), 22, 24);
      for (let i = 0; i < 2; i++) circulo(x, 38 + i * 24, 102, 9, i < g.llegadas ? ROJO : null, TINTA, 2);
      retratoYo(x, p, 894, 60);
      mecha(x, 1 - limita(t / g.fin, 0, 1));
    },
  };
  function atrapar(p, b, t) { b.estado = "presa"; b.fin = t; p.g.atrapadas++; p.herido = t; campana(660 + (p.g.atrapadas % 4) * 80); }

  C.registrar("gabinete", "Gabinete", Gabinete);
  C.registrar("hilo", "Corta el hilo", Hilo);
  C.registrar("mascaras", "Máscaras", Mascaras);
  C.registrar("dedal", "El dedal", Dedal);
  C.registrar("cierra", "¡Cierra!", Cierra);
})();
