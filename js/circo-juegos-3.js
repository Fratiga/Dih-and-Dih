/* =============================================================================
   CIRCO ESTRELLADO — ¡A escena!, ¡Cañonazo!, ¡Que no se caiga! y Tomar medidas
   Se apuntan en CircoJuegos (circo-juegos.js) y usan sus mismos dibujos.
============================================================================= */
(function () {
  "use strict";
  const C = window.CircoJuegos;
  const { limita, azar, elige, mezcla, tono, ya, campana, golpeSordo, texto, circulo, elipse, caja, ficha, carpa, enemigo, estrella, placa, retratoYo, mecha } = C.util;

  const TINTA = "#efe4c8", OSCURO = "#2a2018", ROJO = "#c4524b", VERDE = "#549a62";
  const numero = codigo => { const m = /^(?:Numpad|Digit)([1-9])$/.exec(codigo); return m ? Number(m[1]) : 0; };
  const bravo = () => [523, 659, 784].forEach((f, i) => tono(f, ya() + i * .08, .25, "triangle", .35));
  const fallo = (p, t) => { p.burla = t; p.dolor = t; golpeSordo(); };
  const porFallos = n => (n === 0 ? "Perfecto" : n === 1 ? "Con errores" : "Fallo");

  /* ============================================================ ¡A ESCENA! */
  //             redobles segundos focos cambian por-el-papel falsos
  const ESCENA = [[2, 8, 3, 0, 0, 0], [2, 7, 4, 0, 0, 0], [3, 6, 5, 0, 0, 0], [3, 5.2, 5, 1, 0, 0], [3, 4.5, 5, 1, 1, 0], [4, 3.8, 5, 1, 1, 1], [4, 3.1, 5, 2, 1, 2]]
    .map(a => ({ redobles: a[0], dura: a[1], focos: a[2], cambia: a[3], papel: a[4], falsos: a[5] }));
  const FORMAS = [["el círculo", "#c4524b"], ["el triángulo", "#4a7fb5"], ["la estrella", "#d9b45c"], ["el cuadrado", "#549a62"], ["el rombo", "#9a6bc0"]];
  const PAPELES = { ryn: "La cantante", cassius: "El tirador", hooey: "El guerrero", eledar: "El adivino", laia: "La cazadora" };
  const SITIOS = [[150, 210], [810, 210], [480, 150], [230, 440], [730, 440]];
  const PASO_PIE = 300, RADIO = 54;

  function forma(x, i, px, py, r, relleno, borde, ancho) {
    x.beginPath();
    if (i === 0) x.arc(px, py, r, 0, Math.PI * 2);
    else if (i === 3) x.rect(px - r * .86, py - r * .86, r * 1.72, r * 1.72);
    else {
      const n = i === 2 ? 10 : i === 1 ? 3 : 4, giro = -Math.PI / 2;
      for (let k = 0; k < n; k++) { const a = giro + k * Math.PI * 2 / n, q = i === 2 && k % 2 ? r * .48 : r * (i === 1 ? 1.18 : 1.1); x.lineTo(px + Math.cos(a) * q, py + Math.sin(a) * q); }
      x.closePath();
    }
    if (relleno) { x.fillStyle = relleno; x.fill(); }
    if (borde) { x.strokeStyle = borde; x.lineWidth = ancho || 2; x.stroke(); }
  }

  const Escena = {
    nuevo(p) {
      const d = C.util.recorta(p, p.feria ? Object.assign({}, ESCENA[p.dif], { papel: 0 }) : ESCENA[p.dif]);
      const g = { d, fin: 999, cuenta: 3, x: 480, y: 330, meta: null, teclas: {}, redoble: -1, fallos: 0, focos: [], mio: 0, otros: [], juicio: null, t0: 0, cambiado: 0 };
      this.llamar(p, g, 0);
      return g;
    },
    llamar(p, g, t) {
      const d = g.d;
      g.redoble++; g.t0 = t; g.cambiado = 0; g.juicio = null;
      const sitios = mezcla(SITIOS.map((_, i) => i)).slice(0, d.focos);
      g.focos = sitios.map((s, f) => ({ forma: f, x: SITIOS[s][0], y: SITIOS[s][1], falso: false, de: null }));
      g.mio = Math.floor(Math.random() * d.focos);
      // Los falsos: la misma forma sin el borde doble, en un sitio libre
      const libres = mezcla(SITIOS.map((_, i) => i).filter(i => !sitios.includes(i)));
      for (let k = 0; k < d.falsos && libres.length; k++) { const s = libres.pop(); g.focos.push({ forma: g.mio, x: SITIOS[s][0], y: SITIOS[s][1], falso: true, de: null }); }
      const nombres = mezcla(p.amigos.map(a => a.nombre)).slice(0, Math.min(2, d.focos - 1));
      const llamar = n => (d.papel && PAPELES[n.toLowerCase()] ? PAPELES[n.toLowerCase()] : n);
      const formas = mezcla(g.focos.filter(f => !f.falso && f.forma !== g.mio).map(f => f.forma));
      g.llamada = mezcla([`${llamar(p.yo.nombre)}: ${FORMAS[g.mio][0]}`, ...nombres.map((n, i) => `${llamar(n)}: ${FORMAS[formas[i]][0]}`)]).join("  ·  ");
      g.otros = p.amigos.slice(0, 4).map((a, i) => ({ id: a.id, x: 240 + i * 160, y: 330 + (i % 2) * 60, vx: azar(-90, 90), vy: azar(-60, 60) }));
    },
    cargar() {},
    actualizar(p, t, dt) {
      const g = p.g;
      if (t < 0) return false;
      for (const o of g.otros) {
        o.x += o.vx * dt; o.y += o.vy * dt;
        if (o.x < 90 || o.x > 870) o.vx = -o.vx;
        if (o.y < 130 || o.y > 470) o.vy = -o.vy;
      }
      if (g.juicio) {
        if (t < g.juicio.hasta) return false;
        if (g.redoble + 1 >= g.d.redobles) return true;
        this.llamar(p, g, t);
        return false;
      }
      const e = t - g.t0;
      // Los focos cambian de sitio a mitad del redoble
      if (g.cambiado < g.d.cambia && e > g.d.dura * (.3 + .25 * g.cambiado)) {
        g.cambiado++;
        const reales = mezcla(g.focos.filter(f => !f.falso)).slice(0, 2), [a, b] = reales;
        if (a && b) { a.de = { x: a.x, y: a.y, t }; b.de = { x: b.x, y: b.y, t }; [a.x, b.x] = [b.x, a.x]; [a.y, b.y] = [b.y, a.y]; golpeSordo(); }
      }
      let vx = (g.teclas.der ? 1 : 0) - (g.teclas.izq ? 1 : 0), vy = (g.teclas.abajo ? 1 : 0) - (g.teclas.arriba ? 1 : 0);
      if (vx || vy) g.meta = null;
      else if (g.meta) { vx = g.meta.x - g.x; vy = g.meta.y - g.y; if (Math.hypot(vx, vy) < 4) { g.meta = null; vx = vy = 0; } }
      const l = Math.hypot(vx, vy) || 1;
      g.x = limita(g.x + vx / l * PASO_PIE * dt, 60, 900); g.y = limita(g.y + vy / l * PASO_PIE * dt, 110, 490);
      // Chocar con otro intérprete te frena y te aparta
      for (const o of g.otros) {
        const dx = g.x - o.x, dy = g.y - o.y, dist = Math.hypot(dx, dy) || 1;
        if (dist < 52 && p.dif >= 2) { g.x += dx / dist * (52 - dist) * .5; g.y += dy / dist * (52 - dist) * .5; }
      }
      const tic = Math.floor(e * (e > g.d.dura * .65 ? 8 : 4));
      if (tic !== g.tic) { g.tic = tic; tono(110, ya(), .05, "sine", .3); }
      if (e >= g.d.dura) {
        const bien = g.focos.some(f => !f.falso && f.forma === g.mio && Math.hypot(g.x - f.x, g.y - f.y) <= RADIO);
        if (bien) { p.herido = t; bravo(); } else { g.fallos++; fallo(p, t); }
        g.juicio = { bien, hasta: t + 1.3 };
      }
      return false;
    },
    tecla(p, codigo, abajo) {
      const d = { ArrowLeft: "izq", KeyA: "izq", ArrowRight: "der", KeyD: "der", ArrowUp: "arriba", KeyW: "arriba", ArrowDown: "abajo", KeyS: "abajo" }[codigo];
      if (!d) return false;
      p.g.teclas[d] = abajo;
      return true;
    },
    pulsar(p, px, py, t) { if (t >= 0) p.g.meta = { x: px, y: py }; },
    resultado(p) {
      const g = p.g, n = g.d.redobles;
      return { r: porFallos(g.fallos), resumen: `${n - g.fallos} de ${n}`, amigos: {} };
    },
    dibujar(x, p, t) {
      const g = p.g;
      carpa(x, "#1a1430", "#221a3d", 200);
      elipse(x, 480, 310, 450, 205, "#4a3326"); elipse(x, 480, 310, 432, 192, "#5c4231");
      for (const f of g.focos) {
        let px = f.x, py = f.y;
        if (f.de) { const u = limita((t - f.de.t) / .45, 0, 1); px = f.de.x + (f.x - f.de.x) * u; py = f.de.y + (f.y - f.de.y) * u; if (u >= 1) f.de = null; }
        const color = FORMAS[f.forma][1];
        circulo(x, px, py, RADIO + 8, "rgba(255,246,220,.13)");
        x.globalAlpha = .5; forma(x, f.forma, px, py, RADIO - 10, color); x.globalAlpha = 1;
        forma(x, f.forma, px, py, RADIO - 10, null, color, 4);
        if (!f.falso) forma(x, f.forma, px, py, RADIO - 2, null, TINTA, 2);
      }
      for (const o of g.otros) { x.globalAlpha = .85; ficha(x, p.img.amigos[o.id], o.x, o.y, 25); x.globalAlpha = 1; }
      if (g.meta) circulo(x, g.meta.x, g.meta.y, 9, null, TINTA, 2);
      ficha(x, p.img.yo, g.x, g.y, 30); circulo(x, g.x, g.y, 32, null, TINTA, 3);
      if (g.juicio) texto(x, g.juicio.bien ? "¡Bravo!" : "¡Fuera!", g.x, g.y - 48, 34, g.juicio.bien ? "#bdf5c9" : "#e98a80", "italic bold");
      for (let i = 0; i < g.d.redobles; i++) circulo(x, 34 + i * 22, 520, 8, i < g.redoble + (g.juicio ? 1 : 0) - g.fallos ? VERDE : null, TINTA, 2);
      mecha(x, g.juicio ? 0 : 1 - limita((t - g.t0) / g.d.dura, 0, 1));
    },
    encima(x, p, t) {
      if (t >= 0) { caja(x, 90, 14, 780, 44, 8, "rgba(14,10,20,.85)", TINTA, 2); texto(x, p.g.llamada, 480, 43, 21, TINTA, "bold"); }
    },
  };

  /* ============================================================ ¡CAÑONAZO! */
  //            disparos segundos-para-moverte amagos destrozos tiros-falsos
  const CANON = [[2, 3.0, 0, 0, 0], [2, 2.5, 0, 0, 0], [3, 2.0, 0, 0, 0], [3, 1.6, 1, 0, 0], [4, 1.25, 1, 1, 1], [5, 1.0, 1, 1, 1], [6, .8, 2, 1, 2]]
    .map(a => ({ disparos: a[0], margen: a[1], amagos: a[2], rompe: a[3], falsos: a[4] }));
  const REFUGIOS = [["Barril", 130, 420], ["Piano", 150, 170], ["Trampilla", 480, 108], ["Trapecio", 810, 170], ["Carro", 830, 420]];
  const BOCA = { x: 480, y: 450 };
  const rumbo = i => Math.atan2(REFUGIOS[i][2] - BOCA.y, REFUGIOS[i][1] - BOCA.x);

  const Canon = {
    nuevo(p) {
      const d = C.util.recorta(p, p.feria ? Object.assign({}, CANON[p.dif], { rompe: 0 }) : CANON[p.dif]);
      const falsos = mezcla([...Array(d.disparos).keys()].slice(1)).slice(0, d.falsos);
      // Los compañeros se reparten por los refugios: en cada uno solo caben dos
      // Solo tres compañeros: así, aun con dos refugios rotos, siempre queda uno con sitio
      const otros = p.amigos.slice(0, 3).map((a, i) => ({ id: a.id, en: (i + 1) % 5 }));
      return { d, fin: 999, cuenta: 3, yo: Math.floor(Math.random() * 5), otros, rotos: [], tiro: -1, fase: "", t0: 0, angulo: -Math.PI / 2, falsos, golpes: 0, mio: 0, movido: false };
    },
    libre(g, i) { return !g.rotos.includes(i) && g.otros.filter(o => o.en === i).length < 2; },
    apuntar(p, g, t) {
      g.tiro++; g.t0 = t; g.fase = "gira"; g.movido = false; g.falso = g.falsos.includes(g.tiro);
      const sanos = [0, 1, 2, 3, 4].filter(i => !g.rotos.includes(i));
      // Casi siempre te busca a ti
      g.meta = Math.random() < .72 ? g.yo : elige(sanos.filter(i => i !== g.yo));
      g.amagos = [];
      for (let k = 0; k < g.d.amagos; k++) g.amagos.push(elige(sanos.filter(i => i !== g.meta)));
      g.gira = 1.1 + g.amagos.length * .45;
    },
    actualizar(p, t, dt) {
      const g = p.g;
      if (t < 0) return false;
      if (g.tiro < 0) this.apuntar(p, g, t);
      const e = t - g.t0;
      if (g.fase === "gira") {
        const tramos = [...g.amagos, g.meta], k = Math.min(tramos.length - 1, Math.floor(e / g.gira * tramos.length));
        const quiere = e < g.gira * .2 ? -Math.PI / 2 + Math.sin(e * 14) * 1.2 : rumbo(tramos[k]);
        g.angulo += (quiere - g.angulo) * Math.min(1, dt * 14);
        if (e >= g.gira) { g.angulo = rumbo(g.meta); g.fase = "mecha"; g.t0 = t; golpeSordo(); if (!g.falso) tono(1800, ya(), g.d.margen, "sawtooth", .03); }
      } else if (g.fase === "mecha") {
        if (e >= g.d.margen) {
          g.fase = "bum"; g.t0 = t;
          // Con la mecha sin quemar no sale nada… pero si te moviste, el de verdad va a donde estés
          g.dio = g.falso ? (g.movido ? g.yo : null) : g.meta;
          if (g.dio !== null) {
            golpeSordo(); tono(55, ya(), .5, "sawtooth", .5);
            if (g.dio === g.yo) { g.golpes++; fallo(p, t); } else { p.herido = t; campana(700); }
            const caen = g.otros.filter(o => o.en === g.dio);
            if (g.d.rompe && !g.rotos.includes(g.dio) && g.rotos.length < 2) {
              g.rotos.push(g.dio);
              // A quien se queda sin refugio le toca otro
              caen.forEach(o => { o.en = [0, 1, 2, 3, 4].find(i => this.libre(g, i) && i !== g.yo); });
              if (g.yo === g.dio) g.yo = [0, 1, 2, 3, 4].find(i => this.libre(g, i));
            }
          } else { p.herido = t; bravo(); }
        }
      } else if (e >= 1.2) {
        if (g.tiro + 1 >= g.d.disparos) return true;
        // Los demás se mueven entre tiro y tiro
        const o = elige(g.otros);
        if (o) { const l = [0, 1, 2, 3, 4].filter(i => this.libre(g, i) && i !== g.yo && i !== o.en); if (l.length) o.en = elige(l); }
        this.apuntar(p, g, t);
      }
      return false;
    },
    ir(p, i, t) {
      const g = p.g;
      if (!(i >= 0) || i === g.yo || t === null || t < 0 || g.fase === "bum" || !this.libre(g, i)) return;
      g.de = g.yo; g.yo = i; g.saltoT = t; tono(300, ya(), .06, "square", .15);
      if (g.fase === "mecha") g.movido = true;
    },
    pulsar(p, px, py, t) { this.ir(p, REFUGIOS.findIndex(r => Math.hypot(px - r[1], py - r[2]) < 74), t); },
    tecla(p, codigo, abajo, t) { const n = numero(codigo); if (!n || n > 5) return false; if (abajo) this.ir(p, n - 1, t); return true; },
    resultado(p) {
      const g = p.g;
      return { r: porFallos(g.golpes), resumen: g.golpes === 0 ? "ni un cañonazo" : `${g.golpes} cañonazo${g.golpes > 1 ? "s" : ""}`, amigos: {} };
    },
    dibujar(x, p, t) {
      const g = p.g, e = t - g.t0;
      carpa(x, "#161a24", "#1f2431", 260);
      enemigo(x, p, 480, 290, 62);
      REFUGIOS.forEach((r, i) => {
        const [nombre, px, py] = r, roto = g.rotos.includes(i);
        const viva = !!p.raton && Math.hypot(p.raton.x - px, p.raton.y - py) < 74 && this.libre(g, i);
        circulo(x, px, py, 66, viva ? "#3b3550" : "#2a2638", g.yo === i ? TINTA : "#4a4560", g.yo === i ? 4 : 2);
        refugio(x, i, px, py - 4, roto);
        texto(x, nombre, px, py + 56, 15, roto ? "#6d6878" : TINTA);
        g.otros.filter(o => o.en === i).forEach((o, k) => ficha(x, p.img.amigos[o.id], px - 50 + k * 100, py + 20, 18));
      });
      // yo, saltando de un refugio a otro
      const salto = limita((t - g.saltoT) / .22, 0, 1), a = REFUGIOS[g.saltoT && salto < 1 ? g.de : g.yo], b = REFUGIOS[g.yo];
      const mx = a[1] + (b[1] - a[1]) * (salto || 0), my = a[2] + (b[2] - a[2]) * (salto || 0) - Math.sin((salto || 0) * Math.PI) * 50;
      ficha(x, p.img.yo, g.saltoT ? mx : b[1], (g.saltoT ? my : b[2]) - 60, 23);
      // el cañón
      x.save(); x.translate(BOCA.x, BOCA.y); x.rotate(g.angulo);
      tubo(x, p.feria, g.fase === "bum" && g.dio !== null ? Math.max(0, 16 - e * 50) : 0);
      x.restore();
      rueda(x, BOCA.x, BOCA.y + 18, 32, 8);
      // la mecha del cañón: si no se quema, el tiro es de mentira
      if (g.fase === "mecha") {
        const quemada = g.falso ? 0 : limita(e / g.d.margen, 0, 1), largo = 70 * (1 - quemada);
        x.strokeStyle = "#d9c9a0"; x.lineWidth = 5; x.beginPath(); x.moveTo(440, 474); x.quadraticCurveTo(440 - largo * .5, 500, 440 - largo, 474 + largo * .5); x.stroke();
        if (!g.falso) estrella(x, 440 - largo, 474 + largo * .5, 11 + Math.sin(t * 40) * 3, "#ffb43c");
        caja(x, 390, 505, 180, 10, 5, "#352c40"); caja(x, 390, 505, 180 * limita(1 - e / g.d.margen, 0, 1), 10, 5, TINTA);
      }
      if (g.fase === "bum") {
        if (g.dio !== null) {
          const [, px, py] = REFUGIOS[g.dio], f = limita(e / .25, 0, 1);
          const colores = ["#c4524b", "#d9b45c", "#4a7fb5", "#549a62", "#9a6bc0"];
          if (f < 1) circulo(x, BOCA.x + (px - BOCA.x) * f, BOCA.y + (py - BOCA.y) * f, 16, p.feria ? colores[Math.floor(e * 30) % 5] : "#111");
          else if (p.feria) {
            x.globalAlpha = limita(1 - (e - .25), 0, 1);
            for (let i = 0; i < 26; i++) { const a = i * 2.4, q = (16 + (i % 7) * 11) * (1 + (e - .25) * 1.6); x.save(); x.translate(px + Math.cos(a) * q, py + Math.sin(a) * q + (e - .25) * 40); x.rotate(a + e * 6); caja(x, -5, -3, 10, 6, 1, colores[i % 5]); x.restore(); }
            x.globalAlpha = 1; texto(x, "¡Pum!", px, py, 30, TINTA, "bold");
          } else { estrella(x, px, py, 40 + (e - .25) * 90, `rgba(255,170,60,${limita(1 - (e - .25), 0, 1)})`); texto(x, "¡BUM!", px, py, 30, TINTA, "bold"); }
        } else texto(x, "Era de mentira", 480, 390, 26, TINTA, "italic bold");
      }
      placa(x, p.enemigo.nombre, 1 - (g.tiro + (g.fase === "bum" ? 1 : 0)) / g.d.disparos, 22, 24);
      for (let i = 0; i < 2; i++) circulo(x, 38 + i * 24, 102, 9, i < g.golpes ? ROJO : null, TINTA, 2);
      retratoYo(x, p, 894, 60);
      mecha(x, 1 - (g.tiro + 1) / (g.d.disparos + 1));
    },
  };
  // Dibujos planos con un mismo contorno. Cada refugio cabe en 90 × 84 alrededor de su centro
  const LINEA = "#1d1410";
  function trazo(x, d, relleno, borde, ancho) {
    const q = new Path2D(d);
    if (relleno) { x.fillStyle = relleno; x.fill(q); }
    if (borde) { x.strokeStyle = borde; x.lineWidth = ancho || 3; x.lineJoin = "round"; x.lineCap = "round"; x.stroke(q); }
  }
  const DIBUJOS = [
    function barril(x) {
      const cuerpo = "M-25,-31 C-39,-13 -39,17 -25,37 Q0,44 25,37 C39,17 39,-13 25,-31 Z";
      trazo(x, cuerpo, "#a96f3d");
      trazo(x, "M11,-30 C22,-12 22,18 11,40 Q19,39 25,37 C39,17 39,-13 25,-31 Z", "#86522a");
      trazo(x, "M-13,-30 C-21,-10 -21,18 -13,39 M2,-28 L2,41 M16,-30 C25,-10 25,18 16,38", null, "#6a3f1f", 2);
      trazo(x, cuerpo, null, LINEA);
      for (const y of [-19, 17]) trazo(x, `M-34,${y} Q0,${y + 9} 34,${y} L35,${y + 8} Q0,${y + 17} -35,${y + 8} Z`, "#9aa0a8", LINEA, 2.5);
      trazo(x, "M-25,-31 C-25,-42 25,-42 25,-31 C25,-21 -25,-21 -25,-31 Z", "#c48f58", LINEA);
      trazo(x, "M-9,-38 L-9,-24 M8,-39 L8,-23", null, "#86522a", 1.5);
    },
    function piano(x) {
      trazo(x, "M-31,18 L-33,38 L-26,38 L-23,18 Z M31,18 L33,38 L26,38 L23,18 Z", "#5d2b25", LINEA, 2.5);
      trazo(x, "M-34,-34 L34,-34 L34,22 L-34,22 Z", "#7a372e", LINEA);
      trazo(x, "M-39,-41 L39,-41 L39,-32 L-39,-32 Z", "#944638", LINEA);
      // atril con su partitura
      trazo(x, "M-17,-28 L17,-28 L17,-10 L-17,-10 Z", "#efe4c8", LINEA, 2);
      trazo(x, "M-12,-23 L12,-23 M-12,-19 L12,-19 M-12,-15 L12,-15", null, "#8c8170", 1.2);
      // el teclado, que sobresale
      trazo(x, "M-39,-5 L39,-5 L39,15 L-39,15 Z", "#944638", LINEA);
      trazo(x, "M-34,-2 L34,-2 L34,10 L-34,10 Z", "#f6f1e2", LINEA, 2);
      for (let k = -34 + 8.5; k < 33; k += 8.5) trazo(x, `M${k},-2 L${k},10`, null, "#8c8170", 1.2);
      for (const k of [-27.5, -19, -2, 6.5, 15, 29]) trazo(x, `M${k - 2.4},-2 h4.8 v7 h-4.8 Z`, LINEA);
    },
    function trampilla(x) {
      // las tablas del suelo
      trazo(x, "M-33,-6 L33,-6 L45,36 L-45,36 Z", "#8a623e", LINEA);
      trazo(x, "M-36,5 L36,5 M-39,15 L39,15 M-42,26 L42,26", null, "#6a492c", 1.5);
      // el hueco, con su escalera
      trazo(x, "M-23,1 L23,1 L30,29 L-30,29 Z", "#0d0a0c", LINEA, 2.5);
      trazo(x, "M-9,3 L-13,28 M9,3 L13,28 M-10,10 L10,10 M-11,17 L11,17 M-12,24 L12,24", null, "#b9925f", 2.5);
      // la tapa abierta, con su refuerzo en zeta y la argolla
      trazo(x, "M-23,1 L-19,-37 L19,-37 L23,1 Z", "#b0814f", LINEA);
      trazo(x, "M-7,-36 L-8,0 M7,-36 L8,0", null, "#86603a", 1.5);
      trazo(x, "M-18,-30 L18,-30 M-20,-7 L20,-7 M-18,-9 L16,-28", null, "#6a492c", 5);
      for (const k of [-15, 15]) trazo(x, `M${k - 4},-1 h8 v5 h-8 Z`, "#9aa0a8", LINEA, 1.5);
    },
    function trapecio(x) {
      // colgado de dos argollas y en pleno vaivén
      trazo(x, "M-40,-2 Q-45,10 -41,22 M40,14 Q45,24 39,34", null, "#8c86a0", 2.5);
      for (const k of [-9, 9]) trazo(x, `M${k - 4},-41 a4,4 0 1,0 8,0 a4,4 0 1,0 -8,0`, null, "#c9ced6", 2.5);
      x.translate(0, -41); x.rotate(-.2);
      trazo(x, "M-9,3 L-27,61 M9,3 L27,61", null, LINEA, 6);
      trazo(x, "M-9,3 L-27,61 M9,3 L27,61", null, "#e3d3a8", 3);
      trazo(x, "M-33,59 L33,59 L33,66 L-33,66 Z", "#b98350", LINEA, 2.5);
      for (const k of [-27, 27]) trazo(x, `M${k - 6},56 h12 v13 h-12 Z`, "#c4524b", LINEA, 2.5);
    },
    function carro(x) {
      trazo(x, "M-41,-21 Q0,-53 41,-21 Z", "#f4efe0", LINEA);
      trazo(x, "M-14,-34 Q-19,-28 -20,-21 L-7,-21 Q-7,-30 -4,-37 Z M14,-34 Q19,-28 20,-21 L7,-21 Q7,-30 4,-37 Z", "#c4524b");
      trazo(x, "M-41,-21 Q0,-53 41,-21 Z", null, LINEA);
      trazo(x, "M-37,-21 L37,-21 L37,21 L-37,21 Z", "#a83a3c", LINEA);
      trazo(x, "M-41,-23 L41,-23 L41,-16 L-41,-16 Z M-41,17 L41,17 L41,24 L-41,24 Z", "#f4efe0", LINEA, 2);
      trazo(x, "M-17,-10 L17,-10 L17,11 L-17,11 Z", "#1b1620", LINEA, 2.5);
      trazo(x, "M-8,-10 L-8,11 M0,-10 L0,11 M8,-10 L8,11", null, "#c9ced6", 2.5);
      for (const k of [-25, 25]) rueda(x, k, 27, 13, 6);
    },
  ];
  function rueda(x, px, py, r, radios) {
    circulo(x, px, py, r, "#3a2517", LINEA, 2.5);
    circulo(x, px, py, r * .7, "#d9c9a0");
    x.strokeStyle = "#6a3f1f"; x.lineWidth = Math.max(2, r * .13);
    for (let k = 0; k < radios; k++) { const a = k * Math.PI * 2 / radios; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * r * .72, py + Math.sin(a) * r * .72); x.stroke(); }
    circulo(x, px, py, r * .24, "#9aa0a8", LINEA, 2);
  }
  function refugio(x, i, px, py, roto) {
    x.save(); x.translate(px, py);
    if (roto) {
      for (const [a, b, g] of [[-19, 16, .35], [13, 23, -.55], [23, 4, 1.15], [-7, -4, 2.2], [-2, 27, .05]]) {
        x.save(); x.translate(a, b); x.rotate(g);
        trazo(x, "M-19,-5 L14,-6 L20,-1 L13,1 L18,5 L-18,5 L-15,0 Z", "#8a5a32", LINEA, 2);
        x.restore();
      }
    } else DIBUJOS[i](x);
    x.restore();
  }
  // El cañón: de circo en la feria, de hierro en la pelea
  function tubo(x, feria, atras) {
    x.save(); x.translate(-atras, 0);
    const color = feria ? "#b8453f" : "#4b4f57", aro = feria ? "#f4efe0" : "#8d9299", cuerpo = "M-30,-27 C-52,-22 -52,22 -30,27 L66,19 L66,-19 Z";
    circulo(x, -49, 0, 8, aro, LINEA, 3);
    trazo(x, cuerpo, color);
    trazo(x, "M-41,13 C-38,21 -34,25 -30,27 L66,19 L66,9 Z", "rgba(0,0,0,.25)");
    for (const [a, b] of [[-22, -9], [20, 33]]) {
      const alto = k => 27 - (k + 30) * 8 / 96;
      trazo(x, `M${a},${-alto(a)} L${b},${-alto(b)} L${b},${alto(b)} L${a},${alto(a)} Z`, aro, LINEA, 2);
    }
    trazo(x, cuerpo, null, LINEA);
    trazo(x, "M63,-24 L78,-28 L78,28 L63,24 Z", aro, LINEA);
    trazo(x, "M72,0 C72,-30 86,-30 86,0 C86,30 72,30 72,0 Z", "#17120f", LINEA);
    x.restore();
  }

  /* ============================================================ ¡QUE NO SE CAIGA! */
  //              objetos segundos-de-aro(mín,máx) entre-uno-y-otro vuelve-a-lanzar
  const CAIDA = [[5, 3.6, 3.8, 1.3, 0], [6, 3.0, 3.4, 1.1, 0], [8, 2.6, 3.4, .9, 0], [10, 1.9, 3.4, .75, 0], [12, 1.5, 3.4, .62, 1], [14, 1.2, 3.2, .52, 2], [17, 1.0, 3.0, .43, 3]]
    .map(a => ({ n: a[0], min: a[1], max: a[2], cada: a[3], relanza: a[4] }));
  const OBJETOS = ["plato", "bota", "naipe", "reloj", "copa", "sombrero"];
  const SUELO = 486;

  function cosa(x, tipo, px, py, giro) {
    x.save(); x.translate(px, py); x.rotate(giro); x.lineWidth = 2.5; x.strokeStyle = "#2b211a";
    if (tipo === "plato") { elipse(x, 0, 0, 30, 14, "#e8e2d2"); elipse(x, 0, -1, 19, 8, "#b9cbd6"); x.beginPath(); x.ellipse(0, 0, 30, 14, 0, 0, Math.PI * 2); x.stroke(); }
    else if (tipo === "bota") { x.fillStyle = "#6b4226"; x.beginPath(); x.moveTo(-12, -28); x.lineTo(10, -28); x.lineTo(10, 6); x.quadraticCurveTo(30, 8, 30, 22); x.lineTo(-12, 22); x.closePath(); x.fill(); x.stroke(); caja(x, -14, 22, 46, 7, 2, "#2b211a"); }
    else if (tipo === "naipe") { caja(x, -19, -28, 38, 56, 5, "#f4efe0", "#2b211a", 2.5); texto(x, "♥", 0, 9, 28, "#c4524b"); }
    else if (tipo === "reloj") { circulo(x, 0, 0, 25, "#cf9443", "#2b211a", 2.5); circulo(x, 0, 0, 19, "#f4efe0"); x.beginPath(); x.moveTo(0, -14); x.lineTo(0, 0); x.lineTo(10, 6); x.stroke(); caja(x, -4, -33, 8, 8, 2, "#cf9443"); }
    else if (tipo === "copa") { x.fillStyle = "#8fb6c9"; x.beginPath(); x.moveTo(-18, -26); x.lineTo(18, -26); x.quadraticCurveTo(14, 4, 0, 4); x.quadraticCurveTo(-14, 4, -18, -26); x.fill(); x.stroke(); caja(x, -3, 4, 6, 18, 1, "#8fb6c9"); caja(x, -14, 21, 28, 6, 3, "#8fb6c9", "#2b211a", 2); }
    else { caja(x, -18, -28, 36, 38, 4, "#2b2430", TINTA, 2); caja(x, -32, 8, 64, 9, 4, "#2b2430", TINTA, 2); caja(x, -18, -2, 36, 8, 0, "#8e2f34"); }
    x.restore();
  }

  const Caida = {
    nuevo(p) {
      const d = C.util.recorta(p, CAIDA[p.dif]), cosas = [], columnas = [];
      let sale = .3;
      const bolsa = [...mezcla(OBJETOS), ...mezcla(OBJETOS), ...mezcla(OBJETOS)];   // que no salgan todos iguales
      for (let i = 0; i < d.n; i++) {
        let col;
        do { col = 150 + Math.floor(Math.random() * 6) * 132; } while (columnas.slice(-3).includes(col));
        columnas.push(col);
        cosas.push({ tipo: bolsa[i], x: col, y: azar(150, 300), sale, vida: azar(d.min, d.max), estado: "", fin: 0, giro: azar(-.3, .3) });
        sale += d.cada * azar(.6, 1.2);
      }
      return { d, fin: 999, cuenta: 3, cosas, rotos: 0, relanzados: 0, final: 0 };
    },
    cargar() {},
    plazo: c => c.sale + c.vida,
    actualizar(p, t) {
      const g = p.g;
      if (t < 0) return false;
      for (const c of g.cosas) if (!c.estado && t >= this.plazo(c)) { c.estado = "cae"; c.fin = t; g.rotos++; fallo(p, t); }
      if (g.cosas.every(c => c.estado)) { if (!g.final) g.final = t + 1.1; return t >= g.final; }
      g.final = 0;
      return false;
    },
    tocar(p, px, py, t) {
      const g = p.g;
      if (t === null || t < 0) return;
      const vivas = g.cosas.filter(c => !c.estado && t >= c.sale);
      const c = vivas.filter(c => Math.hypot(px - c.x, py - c.y) < 48).sort((a, b) => this.plazo(a) - this.plazo(b))[0];
      if (!c) return;
      // Solo vale el que se vaya a cerrar antes. Tocar otro lo tira
      const primero = vivas.reduce((a, b) => (this.plazo(b) < this.plazo(a) ? b : a));
      if (this.plazo(c) > this.plazo(primero) + .12) { c.estado = "cae"; c.fin = t; g.rotos++; fallo(p, t); return; }
      c.estado = "salvado"; c.fin = t; p.herido = t; campana(520 + (g.cosas.indexOf(c) % 6) * 90);
      // Alguno que ya estaba salvado vuelve a volar
      if (g.relanzados < g.d.relanza && Math.random() < .35) {
        g.relanzados++;
        g.cosas.push({ tipo: c.tipo, x: c.x, y: c.y, sale: t + .55, vida: azar(g.d.min, g.d.max), estado: "", fin: 0, giro: c.giro, otra: true });
      }
    },
    pulsar(p, px, py, t) { this.tocar(p, px, py, t); },
    resultado(p) {
      const g = p.g;
      return { r: porFallos(g.rotos), resumen: g.rotos === 0 ? "todo entero" : `${g.rotos} roto${g.rotos > 1 ? "s" : ""}`, amigos: {} };
    },
    dibujar(x, p, t) {
      const g = p.g;
      carpa(x, "#24141a", "#2f1b22", 300);
      enemigo(x, p, 480, 74, 58);
      x.fillStyle = "#3a2a20"; x.fillRect(0, SUELO + 24, 960, 540 - SUELO - 24);
      for (const c of g.cosas) {
        if (t < c.sale) continue;
        if (!c.estado) {
          const f = limita((t - c.sale) / c.vida, 0, 1), sube = limita((t - c.sale) / .18, 0, 1);
          const py = c.y + Math.sin((t - c.sale) * 3 + c.x) * 5 + (1 - sube) * 40;
          circulo(x, c.x, py, 34 + 40 * (1 - f), null, f > .75 ? ROJO : TINTA, f > .75 ? 5 : 3);
          cosa(x, c.tipo, c.x, py, c.giro + Math.sin(t * 2 + c.x) * .08);
        } else if (c.estado === "salvado") {
          const e = t - c.fin;
          if (e < .35) { x.globalAlpha = 1 - e / .35; cosa(x, c.tipo, c.x, c.y - e * 90, c.giro); estrella(x, c.x, c.y - 20 - e * 90, 16, TINTA); x.globalAlpha = 1; }
        } else {
          const e = t - c.fin, py = Math.min(SUELO, c.y + 900 * e * e);
          if (py < SUELO) cosa(x, c.tipo, c.x, py, c.giro + e * 8);
          else for (let i = 0; i < 6; i++) { x.save(); x.translate(c.x + (i - 2.5) * 13, SUELO + 12 + (i % 2) * 8); x.rotate(i * 1.3); caja(x, -8, -4, 16, 8, 1, i % 2 ? "#b9b0a0" : "#8d7a66"); x.restore(); }
        }
      }
      placa(x, p.enemigo.nombre, g.cosas.filter(c => !c.estado).length / g.cosas.length, 22, 24);
      for (let i = 0; i < 2; i++) circulo(x, 38 + i * 24, 102, 9, i < g.rotos ? ROJO : null, TINTA, 2);
      retratoYo(x, p, 894, 60);
      mecha(x, g.cosas.filter(c => !c.estado).length / g.cosas.length);
    },
  };

  /* ============================================================ TOMAR MEDIDAS */
  //              velocidad frena-y-acelera números-que-se-ven(segundos) tiempo
  const MEDIDAS = [[14, 0, 99, 14], [18, 0, 99, 13], [24, 0, 99, 12], [30, .45, 99, 11], [38, .55, 3.2, 10], [46, .65, 2.4, 9], [56, .75, 1.6, 8]]
    .map(a => ({ vel: a[0], vaiven: a[1], ve: a[2], tiempo: a[3] }));
  const PX = 30;

  const Medidas = {
    nuevo(p) {
      const d = C.util.recorta(p, MEDIDAS[p.dif]);
      return { d, fin: d.tiempo, cuenta: 3, meta: 34 + Math.floor(Math.random() * 45), v: 0, sentido: 1, parado: 0, onda: azar(0, 6) };
    },
    cargar() {},
    actualizar(p, t, dt) {
      const g = p.g;
      if (t < 0) return false;
      if (g.parado) return t >= g.parado + 1.6;
      const vel = g.d.vel * (1 + g.d.vaiven * Math.sin(t * 2.6 + g.onda));
      g.v += vel * g.sentido * dt;
      if (g.v >= 100) { g.v = 200 - g.v; g.sentido = -1; golpeSordo(); }
      else if (g.v <= 0 && g.sentido < 0) { g.v = -g.v; g.sentido = 1; golpeSordo(); }
      const tic = Math.floor(g.v);
      if (tic !== g.tic) { g.tic = tic; tono(tic % 10 === 0 ? 1100 : 700, ya(), .025, "square", tic % 5 === 0 ? .12 : .05); }
      if (t >= g.fin) this.frenar(p, t);
      return false;
    },
    frenar(p, t) {
      const g = p.g;
      if (g.parado || t === null || t < 0) return;
      g.parado = t; g.error = Math.abs(Math.round(g.v) - g.meta);
      if (g.error <= 5) { p.herido = t; bravo(); } else fallo(p, t);
    },
    pulsar(p, px, py, t) { this.frenar(p, t); },
    tecla(p, codigo, abajo, t) {
      if (codigo !== "Space" && codigo !== "Enter") return false;
      if (abajo) this.frenar(p, t);
      return true;
    },
    resultado(p) {
      const g = p.g, e = g.error == null ? 99 : g.error;
      return { r: e <= 1 ? "Perfecto" : e <= 5 ? "Con errores" : "Fallo", resumen: `paró en ${Math.round(g.v)}, pedía ${g.meta}`, amigos: {} };
    },
    dibujar(x, p, t) {
      const g = p.g;
      carpa(x, "#1d1a14", "#27231a", 240);
      enemigo(x, p, 480, 128, 88);
      caja(x, 380, 232, 200, 92, 10, "rgba(14,10,20,.85)", TINTA, 2);
      texto(x, p.feria ? "Tu número" : "Mi número", 480, 256, 16, TINTA, "italic"); texto(x, String(g.meta), 480, 308, 54, TINTA, "bold");
      // la cinta pasa por debajo de la aguja
      x.fillStyle = p.feria ? "#f4efe0" : "#e6c45a"; x.fillRect(0, 356, 960, 96);
      if (p.feria) for (let n = Math.floor(g.v / 10) * 10 - 20; n <= g.v + 20; n += 10) {
        const desde = Math.max(0, n), hasta = Math.min(100, n + 10);
        if (hasta > desde) { x.fillStyle = ["#e59a94", "#9fc0dd", "#e8d08a", "#a8d0ae"][(Math.max(0, n) / 10) % 4]; x.fillRect(480 + (desde - g.v) * PX, 356, (hasta - desde) * PX, 96); }
      }
      x.fillStyle = p.feria ? "#8e2f34" : "#b8932f"; x.fillRect(0, 356, 960, 5); x.fillRect(0, 447, 960, 5);
      const sinNumeros = t > g.d.ve && !g.parado;
      for (let n = Math.floor(g.v) - 17; n <= g.v + 17; n++) {
        if (n < 0 || n > 100) continue;
        const px = 480 + (n - g.v) * PX, largo = n % 10 === 0 ? 40 : n % 5 === 0 ? 28 : 15;
        x.fillStyle = OSCURO; x.fillRect(px - 1.2, 361, 2.4, largo);
        if (n % 5 === 0 && !sinNumeros) texto(x, String(n), px, 432, n % 10 === 0 ? 24 : 18, OSCURO, "bold");
      }
      x.fillStyle = ROJO; x.beginPath(); x.moveTo(465, 336); x.lineTo(495, 336); x.lineTo(480, 366); x.fill(); x.fillRect(478.5, 360, 3, 96);
      if (g.parado) texto(x, `${Math.round(g.v)}`, 480, 510, 40, g.error <= 5 ? "#bdf5c9" : "#e98a80", "bold");
      else { caja(x, 414, 476, 132, 44, 8, p.raton && Math.abs(p.raton.x - 480) < 66 && p.raton.y > 470 ? TINTA : "#14101a", TINTA, 2); texto(x, "¡Ya!", 480, 506, 24, p.raton && Math.abs(p.raton.x - 480) < 66 && p.raton.y > 470 ? OSCURO : TINTA, "bold"); }
      retratoYo(x, p, 894, 60);
      mecha(x, g.parado ? 0 : 1 - limita(t / g.fin, 0, 1));
    },
  };

  C.registrar("escena", "¡A escena!", Escena);
  C.registrar("canon", "¡Cañonazo!", Canon);
  C.registrar("caida", "¡Que no se caiga!", Caida);
  C.registrar("medidas", "Tomar medidas", Medidas);
})();
