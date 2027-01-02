/* =============================================================================
   CIRCO ESTRELLADO: CONCIERTO DE CORNELIO
   Duelo de cuatro flechas contra el jefe de la carpa de música, con una canción entera de la gramola.
   Las notas son las de las trompetas (js/circo-concierto-chart.js) y el reloj es el de la canción.
============================================================================= */
(function () {
  "use strict";
  const C = window.CircoJuegos;
  if (!C) return;
  const { limita, texto, caja, ficha, carpa, mecha, golpeSordo } = C.util;
  const COLOR = C.VIA_COLOR;
  const TECLA = { ArrowLeft: 0, KeyA: 0, ArrowDown: 1, KeyS: 1, ArrowUp: 2, KeyW: 2, ArrowRight: 3, KeyD: 3 };
  //               Práctica ............................. Desquiciado
  const VIAJE = [1.7, 1.7, 1.6, 1.45, 1.3, 1.15, 1.05], VENTANA = [1.4, 1.4, 1.25, 1.1, 1, .9, .85];
  const X = [360, 440, 520, 600], ARRIBA = 200, LINEA = 448;
  const GIRO = [Math.PI, Math.PI / 2, -Math.PI / 2, 0];

  function flecha(x, px, py, r, via, relleno, borde, ancho) {
    x.save(); x.translate(px, py); x.rotate(GIRO[via]);
    x.beginPath();
    [[1, 0], [-.05, -1], [-.05, -.46], [-.92, -.46], [-.92, .46], [-.05, .46], [-.05, 1]].forEach(([a, b], i) => x[i ? "lineTo" : "moveTo"](a * r, b * r));
    x.closePath();
    x.lineJoin = "round";
    if (relleno) { x.fillStyle = relleno; x.fill(); }
    if (borde) { x.strokeStyle = borde; x.lineWidth = ancho || 2; x.stroke(); }
    x.restore();
  }

  function fallar(p, g, t) {
    g.combo = 0; g.vida = limita(g.vida - .035, 0, 1); g.juicio = "¡Ay!"; g.juicioT = t;
    p.burla = t; p.dolor = t;
  }

  function pulsar(p, via, t) {
    const g = p.g;
    g.pulsadas[via] = t;
    let mejor = null, dist = 9;
    for (let i = g.ini; i < g.notas.length; i++) {
      const n = g.notas[i];
      if (n.t > t + .3) break;
      if (n.via !== via || n.estado) continue;
      const d = Math.abs(t - n.t);
      if (d < dist) { dist = d; mejor = n; }
    }
    if (mejor && dist <= .13 * g.ventana) {
      const perfecta = dist <= .06 * g.ventana;
      mejor.estado = mejor.largo ? "sosteniendo" : "ok";
      mejor.puntos = perfecta ? 1 : .6;
      g.juzgadas++;
      g.suma += mejor.puntos;
      g.combo++; g.mejor = Math.max(g.mejor, g.combo);
      g.vida = limita(g.vida + (perfecta ? .022 : .014), 0, 1);
      g.juicio = perfecta ? "¡Bravo!" : (t > mejor.t ? "Tarde" : "Bien"); g.juicioT = t;
      p.herido = t;
      return;
    }
    g.sueltas++; g.vida = limita(g.vida - .015, 0, 1); golpeSordo();
  }
  function soltar(p, via, t) {
    const g = p.g;
    for (let i = g.ini; i < g.notas.length && g.notas[i].t <= t; i++) {
      const n = g.notas[i];
      if (n.via !== via || n.estado !== "sosteniendo") continue;
      if (t < n.fin - .2) { g.suma -= n.puntos / 2; n.puntos /= 2; g.juicio = "Corta"; g.juicioT = t; }
      n.estado = "ok";
    }
  }

  const Concierto = {
    nuevo(p) {
      const c = p.musica.cancion, nivel = Math.max(1, p.dif), desde = p.musica.pos() + 1.2;
      // Quien entra tarde toca lo que queda
      const notas = c.notas.filter(n => n[3] <= nivel && n[0] >= desde).map(([t, via, largo]) => ({ t, via, largo, fin: t + largo, estado: null, puntos: 0 }));
      const ultima = notas.length ? notas[notas.length - 1].fin : desde;
      return {
        notas, s0: 0, ini: 0, canta: 0, cantadas: [], fin: Math.min(c.dur - .3, ultima + 3), cuenta: .5, fase: c.fase, pulso: c.pulso,
        viaje: VIAJE[p.dif], ventana: VENTANA[p.dif], suma: 0, sueltas: 0, fallos: 0, juzgadas: 0, combo: 0, mejor: 0, vida: .5,
        juicio: "", juicioT: -9, pulsadas: [-9, -9, -9, -9], apoyada: [false, false, false, false],
      };
    },
    actualizar(p, t) {
      const g = p.g, margen = .13 * g.ventana;
      for (let i = g.ini; i < g.notas.length; i++) {
        const n = g.notas[i];
        if (n.t > t) break;
        if (n.estado === "sosteniendo" && t >= n.fin) n.estado = "ok";
        if (!n.estado && t > n.t + margen) { n.estado = "falta"; g.fallos++; g.juzgadas++; fallar(p, g, t); }
      }
      while (g.ini < g.notas.length && g.notas[g.ini].estado && g.notas[g.ini].estado !== "sosteniendo") g.ini++;
      // Cornelio toca cada nota cuando le toca, la aciertes o no
      while (g.canta < g.notas.length && g.notas[g.canta].t <= t) {
        g.cantadas.push({ t: g.notas[g.canta].t, via: g.notas[g.canta].via, largo: g.notas[g.canta].largo });
        if (g.cantadas.length > 8) g.cantadas.shift();
        g.canta++;
      }
      return t >= g.fin;
    },
    puntaje: g => limita((g.suma - .2 * g.sueltas) / Math.max(1, g.notas.length), 0, 1),
    resultado(p) {
      const g = p.g, pct = Math.round(100 * this.puntaje(g));
      if (!g.notas.length) return { r: "Sin jugar", resumen: "sin notas", amigos: {} };
      return { r: pct >= 90 ? "Perfecto" : pct >= 60 ? "Con errores" : "Fallo", resumen: pct + " %", amigos: {} };
    },
    tecla(p, codigo, abajo, t) {
      const v = TECLA[codigo];
      if (v === undefined) return false;
      p.g.apoyada[v] = abajo;
      if (t !== null && t > 0) { if (abajo) pulsar(p, v, t); else soltar(p, v, t); }
      return true;
    },
    dibujar(x, p, t) {
      const g = p.g;
      carpa(x, "#1d1420", "#271a2a", 260);

      // Cornelio, en el centro: marca el pulso y se inclina hacia la flecha que toca
      const golpe = Math.exp(-((((t - g.fase) % g.pulso) + g.pulso) % g.pulso) * 12);
      const ult = g.cantadas[g.cantadas.length - 1];
      const canta = ult ? limita(1 - (t - ult.t - ult.largo) / .2, 0, 1) : 0;
      const via = ult ? ult.via : -1, burla = limita(1 - (t - p.burla) / .4, 0, 1);
      const dx = via === 0 ? -22 * canta : via === 3 ? 22 * canta : 0;
      const dy = via === 1 ? 10 * canta : via === 2 ? -12 * canta : 0;
      const giro = via === 0 ? -.14 * canta : via === 3 ? .14 * canta : 0;
      const ancho = 1 + .03 * golpe + .05 * burla + (via === 1 ? .07 * canta : via === 2 ? -.05 * canta : 0);
      const alto = 1 + .03 * golpe + .05 * burla + (via === 1 ? -.09 * canta : via === 2 ? .09 * canta : 0);
      x.save(); x.translate(480 + dx, 112 + dy); x.rotate(giro); x.scale(ancho, alto);
      ficha(x, p.img.enemigo, 0, 0, 104);
      x.restore();
      for (const c of g.cantadas) {
        const e = t - c.t;
        if (e < 0 || e > .8) continue;
        const lado = c.via < 2 ? -1 : 1;
        x.globalAlpha = 1 - e / .8;
        texto(x, c.via % 2 ? "♫" : "♪", 480 + lado * (128 + e * 95 + c.via * 5), 118 - e * 70 + (c.via % 2) * 30, 34, COLOR[c.via], "bold");
        x.globalAlpha = 1;
      }

      // Las cuatro sendas y sus flechas de llegada
      for (let v = 0; v < 4; v++) {
        x.fillStyle = "rgba(8,5,10,.45)"; x.fillRect(X[v] - 36, ARRIBA + 14, 72, LINEA + 38 - ARRIBA - 14);
        const viva = g.apoyada[v] || (t >= g.pulsadas[v] && t - g.pulsadas[v] < .12);
        flecha(x, X[v], LINEA, viva ? 32 : 29, v, viva ? COLOR[v] : "#1a1420", viva ? "#fbf5e6" : "#8d8397", 4);
      }
      const altura = s => LINEA - (s - t) / g.viaje * (LINEA - ARRIBA);
      let hasta = g.ini;
      while (hasta < g.notas.length && g.notas[hasta].t - t <= g.viaje) hasta++;
      for (let i = hasta - 1; i >= g.ini; i--) {
        const n = g.notas[i];
        if (n.estado && n.estado !== "sosteniendo") continue;
        const py = n.estado ? LINEA : altura(n.t);
        if (py > 500) continue;
        x.globalAlpha = limita((py - ARRIBA) / 36, 0, 1);
        if (n.largo) {
          const fy = Math.max(ARRIBA, altura(n.fin));
          if (fy < py) {
            x.globalAlpha *= .6; x.strokeStyle = COLOR[n.via]; x.lineWidth = 18; x.lineCap = "round";
            x.beginPath(); x.moveTo(X[n.via], py); x.lineTo(X[n.via], fy); x.stroke(); x.lineCap = "butt";
            x.globalAlpha = limita((py - ARRIBA) / 36, 0, 1);
          }
        }
        flecha(x, X[n.via], py, 27, n.via, COLOR[n.via], "#fbf5e6", 3);
        x.globalAlpha = 1;
      }

      // La barra del duelo: a la izquierda gana Cornelio, a la derecha quien toca
      const bx = 270, bw = 420, corte = bx + bw * (1 - g.vida);
      caja(x, bx - 3, 499, bw + 6, 20, 5, "#0e0a14");
      x.fillStyle = "#a4443f"; x.fillRect(bx, 502, corte - bx, 14);
      x.fillStyle = "#4f9a63"; x.fillRect(corte, 502, bx + bw - corte, 14);
      ficha(x, p.img.enemigo, corte - 19, 509, 18);
      ficha(x, p.img.yo, corte + 19, 509, 18);

      if (t >= g.juicioT && t - g.juicioT < .45) texto(x, g.juicio, 775, 300 - (t - g.juicioT) * 30, 36, g.juicio === "¡Ay!" ? "#e98a80" : "#efe4c8", "italic bold");
      if (g.combo > 4) texto(x, String(g.combo), 775, 362, 44, "#efe4c8", "bold");
      // La precisión hasta ahora, sobre las notas que ya pasaron
      if (g.juzgadas) texto(x, Math.round(100 * limita((g.suma - .2 * g.sueltas) / g.juzgadas, 0, 1)) + " %", 180, 362, 26, "#b9b0c2");
      texto(x, p.yo.nombre, 180, 328, 20, "#efe4c8");
      mecha(x, limita(t / g.fin, 0, 1));
    },
  };
  C.motor("concierto", Concierto);

  /* Las flechas guardadas desde el editor (parranda-editor.html?concierto) mandan sobre las del archivo. Lo guardado
     es Desquiciado; las dificultades de abajo salen quitando flechas, primero las que caen fuera del pulso. */
  const CH = window.CircoConcierto, ORIGINAL = CH && { notas: CH.notas, fase: CH.fase };
  if (CH) CH.usar = mapa => {
    if (!mapa || !Array.isArray(mapa.notas) || !mapa.notas.length) { Object.assign(CH, ORIGINAL); return; }
    const desfase = (Number(mapa.offset) || 0) / 1000;
    const notas = mapa.notas.map(n => [n[0] + desfase, limita(n[1] | 0, 0, 3), n[2] >= .15 ? n[2] : 0, 6]).sort((a, b) => a[0] - b[0]);
    const fase = (((((mapa.pulsos || [])[0] || ORIGINAL.fase) + desfase) % .4) + .4) % .4;
    const cerca = (t, paso) => { const v = (t - fase) / paso; return Math.abs(v - Math.round(v)) * paso; };
    const peso = n => (cerca(n[0], .4) < .04 ? 1.2 : cerca(n[0], .2) < .04 ? .6 : 0) + (n[2] ? 1 : 0);
    const orden = notas.map((n, i) => i).sort((a, b) => peso(notas[b]) - peso(notas[a]) || a - b);
    const puestas = [];
    [.75, .55, .38, .28, .18].forEach((hueco, k) => {
      orden.forEach(i => {
        const t = notas[i][0];
        if (notas[i][3] === 6 && puestas.every(u => Math.abs(t - u) >= hueco - .02)) { notas[i][3] = k + 1; puestas.push(t); }
      });
    });
    CH.notas = notas; CH.fase = fase;
  };
})();
