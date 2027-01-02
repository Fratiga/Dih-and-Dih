/* =============================================================================
   CIRCO ESTRELLADO — las pruebas (Compás, Martillo y Cuerda) dibujadas en un lienzo de 960×540.
   No sabe nada del tablero: recibe quién juega, contra quién y la dificultad, y devuelve el resultado.
============================================================================= */
(function () {
  "use strict";
  const DIFICULTADES = ["Práctica", "Muy fácil", "Fácil", "Intermedio", "Difícil", "Muy difícil", "Desquiciado"];
  const JUEGOS = { compas: "Compás", martillo: "Martillo", cuerda: "Cuerda" };
  const PAYASOS = ["tiburcio", "casilda", "baldo", "pancracio", "nicanor", "benicio", "dalila", "evaristo", "colette"];
  const NARICES = { tiburcio: [175, 195], casilda: [195, 185], baldo: [195, 150], pancracio: [198, 165], nicanor: [130, 222],
    benicio: [203, 135], dalila: [212, 198], evaristo: [222, 135], colette: [190, 165] };

  const limita = (v, a, b) => Math.max(a, Math.min(b, v));
  const azar = (a, b) => a + Math.random() * (b - a);
  const elige = l => l[Math.floor(Math.random() * l.length)];
  const mezcla = l => l.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);

  /* ------------------------------------------------------------ imágenes */
  const cache = new Map();
  function imagen(src) {
    if (!src || typeof Image === "undefined") return null;
    if (!cache.has(src)) { const i = new Image(); i.src = src; cache.set(src, i); }
    return cache.get(src);
  }

  /* ------------------------------------------------------------ sonido */
  let audio = null, salida = null;
  function prepararAudio() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audio) audio = new Ctx();
    if (audio.state === "suspended") audio.resume();
    if (salida) salida.disconnect();
    salida = audio.createGain(); salida.gain.value = .5; salida.connect(audio.destination);
    return audio;
  }
  function callar() { if (salida) { salida.disconnect(); salida = null; } }
  function tono(frec, cuando, dura, tipo, vol) {
    if (!audio || !salida) return;
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = tipo; o.frequency.value = frec;
    g.gain.setValueAtTime(.0001, cuando);
    g.gain.exponentialRampToValueAtTime(vol, cuando + .012);
    g.gain.exponentialRampToValueAtTime(.0001, cuando + dura);
    o.connect(g); g.connect(salida);
    o.start(cuando); o.stop(cuando + dura + .03);
  }
  const ya = () => (audio ? audio.currentTime : 0);
  const campana = f => { tono(f, ya(), .35, "triangle", .5); tono(f * 2.76, ya(), .18, "sine", .12); };
  const golpeSordo = () => tono(90, ya(), .2, "sawtooth", .25);
  const mazazo = () => { tono(130, ya(), .14, "square", .28); tono(62, ya(), .22, "sine", .6); };
  const leerAjuste = () => { try { return parseFloat(localStorage.getItem("circo-ajuste")) || 0; } catch (e) { return 0; } };
  const retardo = () => (audio ? (audio.outputLatency || audio.baseLatency || 0) : 0) + leerAjuste();

  // Ocho golpes de metrónomo: el jugador toca con ellos y se guarda la diferencia
  function calibrar(alContar, alFin) {
    if (!prepararAudio()) return null;
    const s = .6, t0 = audio.currentTime + 1, total = 12, toques = [];
    for (let i = 0; i < total; i++) tono(1000, t0 + i * s, .07, "square", .3);
    return () => {
      const t = audio.currentTime - (audio.outputLatency || audio.baseLatency || 0) - t0;
      const k = Math.round(t / s);
      if (k >= 2 && k < total) toques.push(t - k * s);
      alContar(toques.length);
      if (toques.length >= 8) {
        toques.sort((a, b) => a - b);
        const v = limita(toques[4], -.3, .3);
        try { localStorage.setItem("circo-ajuste", String(v)); } catch (e) { /* sin almacenamiento */ }
        callar(); alFin(v);
      }
    };
  }

  /* ------------------------------------------------------------ dibujo común */
  function texto(x, s, px, py, tam, color, estilo, ali) { x.fillStyle = color; x.font = `${estilo || ""} ${tam}px Georgia, serif`; x.textAlign = ali || "center"; x.fillText(s, px, py); }
  function circulo(x, px, py, r, relleno, borde, ancho) { x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); if (relleno) { x.fillStyle = relleno; x.fill(); } if (borde) { x.strokeStyle = borde; x.lineWidth = ancho || 1; x.stroke(); } }
  function elipse(x, px, py, rx, ry, color) { x.beginPath(); x.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2); x.fillStyle = color; x.fill(); }
  function caja(x, px, py, w, h, r, color, borde, ancho) { x.beginPath(); x.roundRect(px, py, w, h, r); x.fillStyle = color; x.fill(); if (borde) { x.strokeStyle = borde; x.lineWidth = ancho || 1; x.stroke(); } }
  function ficha(x, img, cx, cy, r) {
    if (img && img.complete && img.naturalWidth) x.drawImage(img, cx - r, cy - r, r * 2, r * 2);
    else circulo(x, cx, cy, r, "#4a4254", "#efe4c8", 2);
  }
  // La carpa de noche: gajos que bajan desde la cúpula y un foco sobre el enemigo
  function carpa(x, a, b, foco) {
    x.fillStyle = a; x.fillRect(0, 0, 960, 540);
    x.fillStyle = b;
    for (let i = 0; i < 12; i += 2) { x.beginPath(); x.moveTo(480, -120); x.lineTo(-240 + i * 120, 540); x.lineTo(-120 + i * 120, 540); x.fill(); }
    x.fillStyle = "rgba(255,246,220,.06)"; x.beginPath(); x.moveTo(440, 0); x.lineTo(520, 0); x.lineTo(480 + foco, 540); x.lineTo(480 - foco, 540); x.fill();
  }
  // El enemigo en el centro: respira, se sacude cuando le pegas y se crece cuando fallas. No habla.
  // En la feria no cae ni se crece al acabar, la partida termina sin más
  function enemigo(x, p, cx, cy, r) {
    const t = p.reloj, golpe = limita(1 - (t - p.herido) / .28, 0, 1), burla = limita(1 - (t - p.burla) / .5, 0, 1);
    let px = cx + Math.sin(t * 70) * 9 * golpe, py = cy + Math.sin(t * 2.4) * 3 - 8 * golpe, escala = 1 + .12 * burla, giro = Math.sin(t * 1.7) * .02 + .12 * Math.sin(t * 22) * burla;
    let fin = 0;
    if (p.final && !p.feria && !p.rush) { fin = limita((t - p.finalT) / 1.3, 0, 1); if (p.final !== "Fallo") { giro = fin * (p.final === "Perfecto" ? 5 : 1.2); py += fin * fin * 120; escala = 1 - fin * .45; } else escala = 1 + .25 * Math.sin(fin * Math.PI); }
    x.save(); x.translate(px, py); x.rotate(giro); x.scale(escala, escala);
    ficha(x, p.img.enemigo, 0, 0, r);
    if (golpe > 0) circulo(x, 0, 0, r * .96, `rgba(255,255,255,${.6 * golpe})`);
    if (p.final && p.final !== "Fallo" && !p.feria && !p.rush) {
      for (let i = 0; i < 4; i++) { const a = t * 5 + i * Math.PI / 2; estrella(x, Math.cos(a) * r * .8, -r * .95 + Math.sin(a) * r * .18, 11, "#efe4c8"); }
    }
    x.restore();
  }
  function estrella(x, px, py, r, color) {
    x.fillStyle = color; x.beginPath();
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .45 : r; x.lineTo(px + Math.cos(a) * q, py + Math.sin(a) * q); }
    x.fill();
  }
  // Nombre del enemigo y su aguante, que baja mientras lo haces bien
  function placa(x, nombre, aguante, px, py) {
    caja(x, px, py, 230, 58, 6, "rgba(14,10,20,.72)", "#efe4c8", 1);
    texto(x, nombre, px + 115, py + 25, 21, "#efe4c8");
    caja(x, px + 16, py + 36, 198, 10, 5, "#352c40");
    if (aguante > .01) caja(x, px + 16, py + 36, 198 * limita(aguante, 0, 1), 10, 5, "#c4524b");
  }
  function retratoYo(x, p, px, py) {
    const g = limita(1 - (p.reloj - p.dolor) / .35, 0, 1);
    const dx = Math.sin(p.reloj * 60) * 6 * g;
    ficha(x, p.img.yo, px + dx, py, 34);
    if (g > 0) circulo(x, px + dx, py, 33, `rgba(200,40,40,${.6 * g})`);
    texto(x, p.yo.nombre, px, py + 52, 15, "#efe4c8");
  }
  function mecha(x, f) {
    x.fillStyle = "#352c40"; x.fillRect(0, 0, 960, 7);
    x.fillStyle = "#efe4c8"; x.fillRect(0, 0, 960 * limita(f, 0, 1), 7);
    if (f > 0 && f < 1) circulo(x, 960 * f, 4, 6, "#e8a13c");
  }

  /* ------------------------------------------------------------ las manos del Director */
  const HOJA_MANOS = "assets/circo/manos.webp";
  // Hacia dónde apuntan los dedos de cada mano en su dibujo
  const RUMBO = [-.12, -1.25, -1.45, -1.57, -1.57, .5, -1.57];
  const ARRIBA = -Math.PI / 2;
  function mano(x, i, px, py, alto, giro, alfa) {
    const h = imagen(HOJA_MANOS);
    if (!h || !h.complete || !h.naturalWidth) return;
    x.save(); x.translate(px, py); x.rotate(giro || 0); x.globalAlpha = alfa == null ? 1 : alfa; x.imageSmoothingEnabled = false;
    x.drawImage(h, i * 200, 0, 200, 200, -alto / 2, -alto / 2, alto, alto);
    x.restore();
  }
  // Entran desde los bordes una detrás de otra, se quedan un momento tanteando y se van. No tapan ni reciben clics
  function rondan(x, p, t, alfa) {
    const cada = 1.25 - p.dif * .14;
    if (!p.garras) { p.garras = []; p.proxima = t; }
    if (t >= p.proxima && !p.final) {
      p.proxima = t + cada * azar(.7, 1.3);
      const lado = Math.floor(Math.random() * 4);
      const de = lado === 0 ? [-110, azar(90, 480)] : lado === 1 ? [1070, azar(90, 480)] : lado === 2 ? [azar(100, 860), 660] : [azar(100, 860), -110];
      let a = [azar(120, 840), azar(110, 460)];
      // Cuanto más difícil, más van a por donde está el puntero
      if (p.raton && Math.random() < p.dif * .07) a = [p.raton.x + azar(-90, 90), p.raton.y + azar(-70, 70)];
      const medio = [de[0] + (a[0] - de[0]) * .72, de[1] + (a[1] - de[1]) * .72];
      p.garras.push({ t, dura: azar(1.9, 2.8), i: Math.floor(Math.random() * 7), de, a: medio, alto: azar(125, 185), fase: azar(0, 6) });
    }
    p.garras = p.garras.filter(g => t - g.t < g.dura);
    for (const g of p.garras) {
      const u = (t - g.t) / g.dura, e = u < .34 ? 1 - Math.pow(1 - u / .34, 3) : u > .7 ? 1 - Math.pow((u - .7) / .3, 2) : 1;
      const px = g.de[0] + (g.a[0] - g.de[0]) * e + Math.sin(t * 7 + g.fase) * 6, py = g.de[1] + (g.a[1] - g.de[1]) * e + Math.cos(t * 5 + g.fase) * 6;
      const rumbo = Math.atan2(g.a[1] - g.de[1], g.a[0] - g.de[0]);
      const tic = u > .4 && u < .66 ? Math.sin(t * 26) * .09 : 0;
      mano(x, g.i, px, py, g.alto * (1 + tic * .5), rumbo - RUMBO[g.i] + tic, alfa || .93);
    }
  }

  /* ============================================================ COMPÁS */
  const TECLAS_VIA = { ArrowLeft: 0, KeyA: 0, ArrowDown: 1, KeyS: 1, ArrowUp: 2, KeyW: 2, ArrowRight: 3, KeyD: 3 };
  const VIA_COLOR = ["#c4524b", "#4a7fb5", "#549a62", "#cf9443"];
  const VIA_SIGNO = ["◀", "▼", "▲", "▶"];
  const VIA_NOTA = [523.25, 659.25, 783.99, 1046.5];
  //            pulso notas golpes viaje ventana dobles largas tachadas temblor zigzag apagones velocidad
  const COMPAS = [
    [90, 9, 20, 2.0, 1.45, 0, 0, 0, 0, 0, 0, 0],
    [90, 9, 20, 1.9, 1.35, 0, 0, 0, 0, 0, 0, 0],
    [102, 14, 24, 1.7, 1.2, 0, 0, 0, 0, 0, 0, 0],
    [115, 20, 28, 1.5, 1.05, 2, 1, 0, 0, 0, 0, 0],
    [132, 28, 32, 1.3, .95, 4, 2, 3, 0, 0, 0, 0],
    [150, 40, 38, 1.15, .82, 8, 3, 6, 1, 1, 0, .15],
    [180, 60, 46, .95, .68, 14, 3, 10, 1, 1, 1, .35],
  ].map(a => ({ pulso: a[0], notas: a[1], golpes: a[2], viaje: a[3], ventana: a[4], dobles: a[5], largas: a[6], tachadas: a[7], temblor: a[8], zigzag: a[9], apagones: a[10], velocidad: a[11] }));

  function partitura(d) {
    const paso = d.pulso < 110 ? 1 : .5;
    const sueltas = d.notas - d.dobles, tramo = (d.golpes - 1) / sueltas;
    const lista = [];
    let libre = 0, via = -1, repetidas = 0;
    for (let i = 0; i < sueltas; i++) {
      let b = Math.round((i * tramo + Math.random() * Math.max(0, tramo - paso)) / paso) * paso;
      b = Math.max(b, libre);
      let v;
      do { v = Math.floor(Math.random() * 4); } while (v === via && repetidas >= 1);
      repetidas = v === via ? repetidas + 1 : 0; via = v;
      lista.push({ beat: b, via: v, largo: 0, mala: false });
      libre = b + paso;
    }
    let puestas = 0;
    for (let i = 1; i < lista.length && puestas < d.largas; i += 4) {
      const sig = lista[i + 1];
      if (!sig || sig.beat - lista[i].beat >= 2) { lista[i].largo = 1.5; puestas++; }
    }
    for (let i = 0; i < d.dobles; i++) {
      const base = lista[Math.floor((i + 1) * lista.length / (d.dobles + 1))];
      lista.push({ beat: base.beat, via: (base.via + 1 + Math.floor(Math.random() * 3)) % 4, largo: 0, mala: false });
    }
    let malas = 0, vueltas = 0;
    while (malas < d.tachadas && vueltas++ < 300) {
      const b = Math.round(azar(1, d.golpes - 1) * 4) / 4, v = Math.floor(Math.random() * 4);
      if (lista.every(n => n.via !== v || Math.abs(n.beat - b) >= .75)) { lista.push({ beat: b, via: v, largo: 0, mala: true }); malas++; }
    }
    return lista.sort((a, b) => a.beat - b.beat);
  }

  // El Compás del Rush suena con una canción de la gramola: las notas son golpes de la grabación y el reloj es el de la canción.
  // Empieza donde esté la música y acaba donde acaba su tramo movido, así que los rezagados y los rápidos cierran a la vez.
  const PORSEG = [1.1, 1.1, 1.1, 1.6, 2.2, 2.8, 3.4];
  function deCancion(p, d) {
    const c = p.musica.cancion, cuenta = .75, s0 = p.musica.pos() + cuenta;
    const hasta = Math.min(c.dur - .5, Math.max(c.tramo[1], s0 + 14)), notas = [];
    let dobles = d.dobles * 2;
    const nota = (t, via, mala) => ({ t, via, fin: t, largo: 0, mala, estado: null, puntos: 0, vel: 1 + azar(-d.velocidad, d.velocidad) });
    for (const [t, via, puesto, fuerte] of c.notas) {
      if (t < s0 + d.viaje * .8 || t > hasta) continue;
      // Antes del tramo movido van pocas
      const por = t < c.tramo[0] ? Math.min(1.1, PORSEG[p.dif]) : PORSEG[p.dif], entero = Math.floor(por);
      if (puesto > entero || (puesto === entero && (Math.round(t * 100) % 10) / 10 >= por - entero)) continue;
      notas.push(nota(t - s0, via, false));
      if (fuerte && puesto === 0 && dobles > 0 && p.dif >= 4) { dobles--; notas.push(nota(t - s0, (via + 2) % 4, false)); }
    }
    if (notas.length < 8) return null;
    const fin = hasta - s0 + .3;
    for (let puestas = 0, vueltas = 0; puestas < d.tachadas * 2 && vueltas < 400; vueltas++) {
      const t = azar(2, fin - 1), via = Math.floor(Math.random() * 4);
      if (notas.every(n => n.via !== via || Math.abs(n.t - t) >= .4)) { notas.push(nota(t, via, true)); puestas++; }
    }
    notas.sort((a, b) => a.t - b.t);
    const s = 60 / d.pulso;
    return { d, seg: s, golpes: d.golpes, notas, s0, fin, cuenta, suma: 0, sueltas: 0, fallos: 0, juicio: "", juicioT: -9, pulsadas: [-9, -9, -9, -9],
      apagones: d.apagones ? [.3, .68].map(f => [fin * f, fin * f + s * 3]) : [] };
  }

  const Compas = {
    fondo: ["#2a1219", "#341720"],
    nuevo(p) {
      const d = recorta(p, COMPAS[p.dif]), s = 60 / d.pulso;
      if (p.musica) { const g = deCancion(p, COMPAS[p.dif]); if (g) return g; p.musica = null; }
      const g = {
        d, seg: s, golpes: d.golpes,
        notas: partitura(d).map(n => ({ t: n.beat * s, via: n.via, fin: (n.beat + n.largo) * s, largo: n.largo, mala: n.mala, estado: null, puntos: 0, vel: 1 + azar(-d.velocidad, d.velocidad) })),
        fin: d.golpes * s + .5, cuenta: 4 * s, suma: 0, sueltas: 0, fallos: 0, juicio: "", juicioT: -9, pulsadas: [-9, -9, -9, -9],
        apagones: [],
      };
      if (d.apagones) g.apagones = [.3, .68].map(f => [g.fin * f, g.fin * f + s * 3]);
      return g;
    },
    total: g => g.notas.filter(n => !n.mala).length,
    bien(p, t) { p.herido = t; },
    mal(p, g, t) { g.juicio = "¡Ay!"; g.juicioT = t; p.burla = t; p.dolor = t; },
    pulsar(p, via, t) {
      const g = p.g;
      g.pulsadas[via] = t;
      let mejor = null, dist = 9;
      for (const n of g.notas) {
        if (n.via !== via || n.estado) continue;
        const x = Math.abs(t - n.t);
        if (x < dist) { dist = x; mejor = n; }
      }
      if (mejor && dist <= .13 * g.d.ventana) {
        if (mejor.mala) { mejor.estado = "mala"; g.sueltas++; this.mal(p, g, t); golpeSordo(); return; }
        const perfecta = dist <= .06 * g.d.ventana;
        mejor.estado = mejor.largo ? "sosteniendo" : "ok";
        mejor.puntos = perfecta ? 1 : .6;
        g.suma += mejor.puntos;
        g.juicio = perfecta ? "¡Bravo!" : (t > mejor.t ? "Tarde" : "Bien"); g.juicioT = t;
        this.bien(p, t);
        if (!p.musica) campana(VIA_NOTA[via]);   // sobre una canción la campanita desafina
        return;
      }
      g.sueltas++; this.mal(p, g, t); golpeSordo();
    },
    soltar(p, via, t) {
      const g = p.g;
      for (const n of g.notas) {
        if (n.via === via && n.estado === "sosteniendo") {
          if (t < n.fin - .18) { g.suma -= n.puntos / 2; n.puntos /= 2; g.juicio = "Corta"; g.juicioT = t; }
          n.estado = "ok";
        }
      }
    },
    actualizar(p, t) {
      const g = p.g;
      for (const n of g.notas) {
        if (n.estado === "sosteniendo" && t >= n.fin) n.estado = "ok";
        if (!n.estado && t > n.t + .13 * g.d.ventana) {
          n.estado = n.mala ? "esquivada" : "falta";
          if (!n.mala) { g.fallos++; this.mal(p, g, t); }
        }
      }
      return t >= g.fin;
    },
    puntaje(g) { return limita((g.suma - .3 * g.sueltas) / this.total(g), 0, 1); },
    resultado(p) {
      const g = p.g, pct = Math.round(100 * this.puntaje(g));
      let r = pct >= 60 ? "Con errores" : "Fallo";
      if (pct >= 90 && g.fallos === 0 && g.sueltas === 0) r = "Perfecto";
      return { r, resumen: pct + " %", amigos: {} };
    },
    sonar(g, inicio) {
      const s = g.seg;
      for (let i = -4; i < 0; i++) tono(1200, inicio + i * s, .06, "square", .2);
      const bajos = [130.81, 98, 110, 98], acordes = [[261.6, 329.6], [246.9, 293.7], [261.6, 329.6], [246.9, 349.2]];
      const melodia = [523, 659, 784, 659, 880, 784, 659, 587, 523, 587, 659, 523, 587, 494, 392, 494];
      for (let i = 0; i < g.golpes; i++) {
        const w = inicio + i * s, comp = Math.floor(i / 4) % 4;
        if (i % 2 === 0) tono(bajos[comp], w, s * .8, "triangle", .45);
        else acordes[comp].forEach(f => tono(f, w, s * .35, "square", .06));
        tono(7000, w + s / 2, .03, "square", .03);
        tono(melodia[i % 16], w, s * .45, "sine", .12);
        tono(melodia[(i + 1) % 16], w + s / 2, s * .4, "sine", .08);
      }
    },
    dibujar(x, p, t) {
      const g = p.g;
      carpa(x, this.fondo[0], this.fondo[1], 250);
      const linea = 468, xs = [285, 415, 545, 675], origen = v => 480 + (v - 1.5) * 30, salidaY = 222;
      // las cuatro sendas salen del instrumento del enemigo
      for (let v = 0; v < 4; v++) {
        x.fillStyle = "rgba(10,6,12,.38)"; x.beginPath();
        x.moveTo(origen(v) - 9, salidaY); x.lineTo(origen(v) + 9, salidaY); x.lineTo(xs[v] + 42, linea + 30); x.lineTo(xs[v] - 42, linea + 30); x.fill();
      }
      enemigo(x, p, 480, 138, 92);
      placa(x, p.enemigo.nombre, 1 - this.puntaje(g), 52, 96);
      const temblor = v => (g.d.temblor ? Math.sin(t * 23 + v * 2) * 7 : 0);
      for (let v = 0; v < 4; v++) {
        const cx = xs[v], viva = t >= g.pulsadas[v] && t - g.pulsadas[v] < .13;
        circulo(x, cx, linea, viva ? 36 : 32, viva ? VIA_COLOR[v] : "#170a10", VIA_COLOR[v], 6);
        texto(x, VIA_SIGNO[v], cx, linea + 8, 22, viva ? "#fbf5e6" : VIA_COLOR[v]);
      }
      for (let i = g.notas.length - 1; i >= 0; i--) {
        const n = g.notas[i];
        if (n.estado && n.estado !== "sosteniendo") continue;
        const viaje = g.d.viaje * n.vel, falta = n.t - t;
        if (falta > viaje || n.fin - t < -.15) continue;
        const punto = f => {
          const q = 1 - f / viaje, e = q < 0 ? 0 : Math.pow(q, 1.3);
          let px = origen(n.via) + (xs[n.via] - origen(n.via)) * e, py = salidaY + (linea - salidaY) * e;
          if (g.d.zigzag) px += Math.sin(f * 9) * 36 * limita(f / viaje * 2, 0, 1);
          return [px + temblor(n.via), py, 11 + 17 * limita(e, 0, 1)];
        };
        const [px, py, r] = n.estado === "sosteniendo" ? [xs[n.via], linea, 28] : punto(falta);
        if (n.largo) {
          const [fx, fy] = punto(limita(n.fin - t, 0, viaje));
          x.strokeStyle = VIA_COLOR[n.via]; x.globalAlpha = .55; x.lineWidth = r * .8; x.lineCap = "round";
          x.beginPath(); x.moveTo(px, py); x.lineTo(fx, fy); x.stroke(); x.globalAlpha = 1; x.lineCap = "butt";
        }
        circulo(x, px, py, r, n.mala ? "#4a4650" : VIA_COLOR[n.via], n.mala ? "#efe4c8" : "#fbf5e6", 2);
        texto(x, VIA_SIGNO[n.via], px, py + r * .3, r * .85, "#fbf5e6");
        if (n.mala) { x.strokeStyle = "#efe4c8"; x.lineWidth = 4; x.beginPath(); x.moveTo(px - r * .8, py - r * .8); x.lineTo(px + r * .8, py + r * .8); x.moveTo(px + r * .8, py - r * .8); x.lineTo(px - r * .8, py + r * .8); x.stroke(); }
      }
      for (const [a, b] of g.apagones) if (t >= a && t < b) {
        x.fillStyle = "#07050a"; x.fillRect(230, 250, 500, linea - 292);
      }
      if (t >= g.juicioT && t - g.juicioT < .45) texto(x, g.juicio, 800, 300 - (t - g.juicioT) * 40, 34, g.juicio === "¡Ay!" ? "#e98a80" : "#efe4c8", "italic bold");
      retratoYo(x, p, 110, 440);
      mecha(x, 1 - limita(t / g.fin, 0, 1));
    },
  };

  /* ============================================================ MARTILLO */
  //            huecos dur vive señuelos amigos paso pareja cambio quietos orden humo colette dobles
  const MARTILLO = [
    [3, 12, 1.4, 0, .1, .9, 0, 0, 0, 0, 0, 0, 0],
    [3, 12, 1.3, 0, .14, .85, 0, 0, 0, 0, 0, 0, 0],
    [5, 12, 1.15, .14, .16, .75, 0, 0, 0, 0, 0, 0, 0],
    [5, 12, 1.0, .2, .2, .68, 1, 0, 0, 0, 0, 1, .15],
    [8, 13, .88, .24, .2, .6, 1, 2, 1, 0, 1, 1, .25],
    [8, 14, .74, .27, .22, .52, 2, 2, 2, 1, 2, 2, .4],
    [8, 15, .6, .3, .25, .44, 2, 3, 3, 2, 3, 2, .55],
  ].map(a => ({ huecos: a[0], dur: a[1], vive: a[2], senuelos: a[3], amigos: a[4], paso: a[5], parejas: a[6], cambios: a[7], quietos: a[8], ordenes: a[9], humos: a[10], colettes: a[11], dobles: a[12] }));

  // Los huecos rodean al enemigo, con la forma del teclado numérico (el 5 es él)
  const HUECOS = [[7, 232, 150], [8, 480, 150], [9, 728, 150], [4, 232, 310], [6, 728, 310], [1, 232, 484], [2, 480, 488], [3, 728, 484]]
    .map(a => ({ tecla: a[0], x: a[1], y: a[2] }));
  const huecos = n => HUECOS.filter(h => (n === 3 ? h.tecla <= 3 : n === 5 ? h.tecla <= 6 : true));

  function funciones(p) {
    const d = recorta(p, MARTILLO[p.dif]), hs = huecos(d.huecos);
    const libre = hs.map(() => 0), lista = [], quietos = [];
    let grupo = 0;
    const boss = String(p.enemigo.nombre || "").toLowerCase();
    const tropa = PAYASOS.filter(n => n !== boss);
    const hueco = t => { const l = hs.map((h, i) => i).filter(i => libre[i] <= t); return l.length ? elige(l) : -1; };
    const pon = (t, i, tipo, extra) => {
      const a = Object.assign({ t, dura: d.vive, i, tipo, quien: elige(tropa), estado: null, cuandoT: 0 }, extra || {});
      libre[i] = t + a.dura + .2;
      lista.push(a);
      return a;
    };
    const paso = d.vive * d.paso;
    const turnos = Math.floor((d.dur - .8 - d.vive) / paso) + 1;
    const especiales = [];
    for (const [nombre, n] of [["pareja", d.parejas], ["cambio", d.cambios], ["quietos", d.quietos], ["orden", d.ordenes], ["humo", d.humos], ["colette", d.colettes]]) for (let i = 0; i < n; i++) especiales.push(nombre);
    const reparto = mezcla(especiales).slice(0, Math.max(0, Math.floor(turnos * .55)));
    const cuando = {};
    reparto.forEach((e, k) => { cuando[1 + Math.floor((k + .5) * (turnos - 2) / reparto.length)] = e; });
    const amigosCola = mezcla(p.amigos.map(a => a.id));
    let na = 0;
    for (let k = 0; k < turnos; k++) {
      const t = .4 + k * paso, e = cuando[k];
      const i = hueco(t);
      if (i < 0) continue;
      if (e === "pareja") {
        const j = (libre[i] = 1e9, hueco(t));
        if (j >= 0) { grupo++; pon(t, i, "bueno", { quien: "dalila", pareja: grupo }); pon(t, j, "bueno", { quien: "dalila", pareja: grupo }); } else pon(t, i, "bueno");
      } else if (e === "cambio") {
        const a = pon(t, i, "bueno", { quien: boss === "evaristo" ? elige(tropa) : "evaristo" });
        const j = hueco(t);
        if (j >= 0) { a.destino = j; libre[j] = t + a.dura + .2; }
      } else if (e === "quietos") {
        quietos.push([t, t + Math.max(.9, d.vive)]);
        pon(t, i, "bueno");
      } else if (e === "orden") {
        grupo++;
        const larga = d.vive * 2.2;
        pon(t, i, "bueno", { orden: 1, grupoOrden: grupo, dura: larga });
        for (let o = 2; o <= 3; o++) { const j = hueco(t); if (j < 0) break; pon(t, j, "bueno", { orden: o, grupoOrden: grupo, dura: larga }); }
      } else if (e === "humo") {
        pon(t, i, "humo");
      } else if (e === "colette") {
        if (boss === "colette") pon(t, i, "senuelo"); else pon(t, i, "colette", { quien: "colette" });
      } else {
        const r = Math.random();
        if (amigosCola.length && r < d.amigos) pon(t, i, "amigo", { quien: amigosCola[na++ % amigosCola.length] });
        else pon(t, i, r < d.amigos + d.senuelos ? "senuelo" : "bueno");
        if (Math.random() < d.dobles) { const j = hueco(t + .1); if (j >= 0) pon(t + .1, j, Math.random() < .35 ? "senuelo" : "bueno"); }
      }
    }
    // Si hay compañeros, al menos uno sale
    if (amigosCola.length && !lista.some(a => a.tipo === "amigo")) {
      const l = lista.filter(a => a.tipo === "bueno" && !a.pareja && !a.grupoOrden && a.destino === undefined);
      if (l.length > 2) Object.assign(elige(l), { tipo: "amigo", quien: amigosCola[0] });
    }
    return { hs, lista, quietos, dur: d.dur };
  }

  const Martillo = {
    fondo: ["#1d2230", "#252b3c"],
    nuevo(p) {
      const f = funciones(p);
      return { hs: f.hs, lista: f.lista, quietos: f.quietos, fin: f.dur, cuenta: 3, aciertos: 0, indebidos: 0, alAire: 0, amigos: {},
        mazo: { t: -9, x: 850, y: 330 }, puntero: { x: 850, y: 300 }, listo: 0, siguiente: {}, aviso: "", avisoT: -9, chispas: [] };
    },
    objetivos: g => g.lista.filter(a => a.tipo === "bueno").length,
    donde: (a, t) => (a.destino !== undefined && t > a.t + a.dura * .45 ? a.destino : a.i),
    fuera: (a, t) => t >= a.t && t < a.t + a.dura,
    quieto: (g, t) => g.quietos.some(([a, b]) => t >= a && t < b),
    indebido(p, t, por) { const g = p.g; g.aviso = por; g.avisoT = t; g.indebidos++; p.burla = t; p.dolor = t; golpeSordo(); },
    golpear(p, i, t) {
      const g = p.g;
      if (t < 0 || t < g.listo) return;
      const h = g.hs[i];
      g.mazo = { t, x: h.x, y: h.y - 30 };
      const a = g.lista.find(a => !a.estado && this.fuera(a, t) && this.donde(a, t) === i);
      g.listo = t + (a ? .14 : .3);
      mazazo();
      if (this.quieto(g, t)) { if (a) { a.estado = "tocado"; a.cuandoT = t; } this.indebido(p, t, "¡Quietos!"); return; }
      if (!a) { if (++g.alAire % 3 === 0) this.indebido(p, t, "¡Al aire!"); return; }
      a.cuandoT = t;
      if (a.tipo === "colette") { a.estado = "esfumada"; g.aviso = "¡Ya no está!"; g.avisoT = t; return; }
      if (a.tipo === "amigo") {
        a.estado = "tocado";
        g.amigos[a.quien] = (g.amigos[a.quien] || 0) + 1;
        const am = p.amigos.find(x => x.id === a.quien);
        this.indebido(p, t, "¡" + (am ? am.nombre : "Ese") + "!");
        return;
      }
      if (a.tipo !== "bueno") { a.estado = "tocado"; this.indebido(p, t, "¡Ese no!"); return; }
      if (a.grupoOrden) {
        const toca = g.siguiente[a.grupoOrden] || 1;
        if (a.orden !== toca) { a.estado = "tocado"; this.indebido(p, t, "¡En orden!"); return; }
        g.siguiente[a.grupoOrden] = toca + 1;
      }
      a.estado = "ok"; p.herido = t;
      if (a.pareja) {
        const par = g.lista.filter(b => b.pareja === a.pareja);
        if (par.every(b => b.estado === "ok")) {
          if (Math.abs(par[0].cuandoT - par[1].cuandoT) <= .5) g.aciertos += 2;
          else { g.aviso = "¡Las dos juntas!"; g.avisoT = t; g.aciertos += 1; }
        }
      } else g.aciertos++;
      campana(VIA_NOTA[g.aciertos % 4]);
    },
    actualizar(p, t) { return t >= p.g.fin; },
    puntaje(g) { return limita(g.aciertos / Math.max(1, Math.ceil(this.objetivos(g) * .7 - 1e-9)), 0, 1); },
    resultado(p) {
      const g = p.g, total = this.objetivos(g);
      let r = g.aciertos >= Math.ceil(total * .7 - 1e-9) && g.indebidos <= 1 ? "Con errores" : "Fallo";
      if (g.aciertos >= total && g.indebidos === 0) r = "Perfecto";
      return { r, resumen: `${g.aciertos} de ${total}`, amigos: Object.assign({}, g.amigos) };
    },
    dibujar(x, p, t) {
      const g = p.g;
      carpa(x, this.fondo[0], this.fondo[1], 280);
      // pista
      elipse(x, 480, 330, 430, 215, "#6d4f3a"); elipse(x, 480, 330, 410, 201, "#8a6648");
      enemigo(x, p, 480, 302, 80);
      for (let i = 0; i < g.hs.length; i++) {
        const h = g.hs[i];
        elipse(x, h.x, h.y + 6, 66, 21, "#3a2a20"); elipse(x, h.x, h.y, 62, 18, "#140d0a");
        for (const a of g.lista) {
          if (this.donde(a, t) !== i || a.estado === "esfumada") continue;
          const golpeado = a.estado === "ok" || a.estado === "tocado";
          const edad = t - a.t, resta = a.t + a.dura - t, desde = t - a.cuandoT;
          if (golpeado ? desde > .35 : !this.fuera(a, t)) continue;
          if (a.tipo === "humo" && edad < a.dura * .45) { humo(x, h.x, h.y, edad); continue; }
          const sube = golpeado ? 1 - desde / .35 : limita(Math.min(edad, resta) / .1, 0, 1);
          const aplasta = golpeado ? .45 : 1;
          x.save();
          x.beginPath(); x.rect(h.x - 62, h.y - 130, 124, 130); x.ellipse(h.x, h.y, 62, 18, 0, 0, Math.PI); x.clip();
          x.translate(h.x, h.y + (1 - sube) * 100); x.scale(golpeado ? 1.2 : 1, aplasta);
          if (a.tipo === "amigo") {
            const am = p.amigos.find(q => q.id === a.quien);
            ficha(x, p.img.amigos[a.quien], 0, -52, 52);
            caja(x, -38, -16, 76, 18, 9, "rgba(14,10,20,.85)");
            texto(x, am ? am.nombre : "", 0, -3, 13, "#efe4c8");
          } else {
            const src = p.img.payasos[a.quien];
            ficha(x, src, 0, -52, 52);
            const nz = NARICES[a.quien] || [200, 180], nx = -52 + nz[0] / 400 * 104, ny = -104 + nz[1] / 400 * 104;
            if (a.tipo === "senuelo") caja(x, nx - 11, ny - 11, 22, 22, 3, "#2f5fb0", "#fbf5e6", 2);
            else { circulo(x, nx, ny, 12, "#d5322e", "#fbf5e6", 2); circulo(x, nx - 4, ny - 4, 3, "rgba(255,255,255,.7)"); }
          }
          x.restore();
          if (golpeado) {
            const bueno = a.estado === "ok";
            estrella(x, h.x, h.y - 46, 30 + desde * 90, bueno ? "rgba(239,228,200,.85)" : "rgba(196,82,75,.9)");
            texto(x, bueno ? "¡pum!" : "¡ay!", h.x, h.y - 40, 24, bueno ? "#2f2a26" : "#fbf5e6", "italic bold");
          } else {
            if (a.tipo === "humo") humo(x, h.x, h.y + 4, .6);
            if (a.orden) { circulo(x, h.x + 46, h.y - 92, 17, "#efe4c8", "#2f2a26", 3); texto(x, String(a.orden), h.x + 46, h.y - 85, 20, "#2f2a26", "bold"); }
          }
        }
        // borde delantero del hueco, por encima del que asoma
        x.strokeStyle = "#c9a37a"; x.lineWidth = 5; x.beginPath(); x.ellipse(h.x, h.y, 62, 18, 0, 0, Math.PI); x.stroke();
        const cambia = g.lista.find(a => a.destino !== undefined && a.i === i && this.fuera(a, t) && !a.estado);
        if (cambia) { const d = g.hs[cambia.destino]; x.strokeStyle = "#e3c69a"; x.lineWidth = 4; x.setLineDash([12, 8]); x.lineDashOffset = -t * 70;
          x.beginPath(); x.moveTo(h.x, h.y + 4); x.lineTo(d.x, d.y + 4); x.stroke(); x.setLineDash([]); }
      }
      // marcador: una nariz por cada golpe bueno que hace falta
      placa(x, p.enemigo.nombre, 1 - this.puntaje(g), 14, 20);
      const total = this.objetivos(g), falta = Math.ceil(total * .7 - 1e-9);
      for (let i = 0; i < total; i++) circulo(x, 24 + (i % 10) * 19, 94 + Math.floor(i / 10) * 19, 7, i < g.aciertos ? "#d5322e" : "rgba(10,6,12,.55)", i < falta ? "#efe4c8" : "#7a7088", 2);
      retratoYo(x, p, 900, 58);
      if (this.quieto(g, t)) { caja(x, 370, 16, 220, 56, 8, "#efe4c8", "#8e2f34", 3); texto(x, "¡QUIETOS!", 480, 55, 34, "#8e2f34", "bold"); }
      else if (t >= g.avisoT && t - g.avisoT < .7) texto(x, g.aviso, 480, 48, 36, "#e98a80", "italic bold");
      const e = t - g.mazo.t;
      if (e >= 0 && e < .26) {
        // arranca alzado, cae de golpe, rebota un poco
        const giro = e < .05 ? -1.25 + e / .05 * 1.5 : e < .14 ? .25 - Math.sin((e - .05) / .09 * Math.PI) * .1 : .25 - (e - .14) / .12 * .6;
        mazo(x, g.mazo.x, g.mazo.y, giro);
        if (e > .04 && e < .2) { x.strokeStyle = `rgba(239,228,200,${1 - (e - .04) / .16})`; x.lineWidth = 4; x.beginPath(); x.ellipse(g.mazo.x, g.mazo.y + 22, 30 + (e - .04) * 330, 9 + (e - .04) * 90, 0, 0, Math.PI * 2); x.stroke(); }
      } else mazo(x, g.puntero.x, g.puntero.y, -.45);
      mecha(x, 1 - limita(t / g.fin, 0, 1));
    },
  };

  // Mazo de madera: la cabeza queda en (px, py) cuando el giro es 0.25; gira desde la empuñadura
  function mazo(x, px, py, giro) {
    x.save();
    x.translate(px + 92, py + 34); x.rotate(giro - .25); x.translate(-92, -34);
    // mango
    x.save(); x.translate(12, 4); x.rotate(Math.atan2(30, 80));
    caja(x, 0, -8, 92, 16, 7, "#b98a58", "#4a3120", 2);
    for (let i = 0; i < 4; i++) { x.strokeStyle = "#7a2f2b"; x.lineWidth = 5; x.beginPath(); x.moveTo(56 + i * 9, -8); x.lineTo(62 + i * 9, 8); x.stroke(); }
    circulo(x, 93, 0, 10, "#7a2f2b", "#4a3120", 2);
    x.restore();
    // cabeza: un barril de madera con dos aros
    x.rotate(Math.atan2(30, 80));
    caja(x, -26, -42, 52, 84, 12, "#a8723f", "#4a3120", 3);
    x.fillStyle = "rgba(255,230,190,.28)"; x.fillRect(-16, -38, 9, 76);
    for (const y of [-28, 18]) caja(x, -29, y, 58, 11, 3, "#8d9299", "#3c4046", 2);
    x.beginPath(); x.ellipse(0, 42, 24, 8, 0, 0, Math.PI * 2); x.fillStyle = "#c99762"; x.fill(); x.strokeStyle = "#4a3120"; x.lineWidth = 2; x.stroke();
    x.restore();
  }
  function humo(x, px, py, fase) {
    x.globalAlpha = .9;
    circulo(x, px - 22, py - 10 - fase * 12, 16, "#cfc8ba"); circulo(x, px + 2, py - 20 - fase * 16, 22, "#ded8ca"); circulo(x, px + 24, py - 8 - fase * 9, 14, "#cfc8ba");
    x.globalAlpha = 1;
  }

  /* ============================================================ CUERDA */
  const MANDO_A = 3.8, FRENO = 2.6, VENCE = 1.1, VIENTO_MAX = MANDO_A / 1.25 - VENCE;
  //            dur  tramo  fuerza  cada (mín, máx)  aviso  deriva  ráfagas-seguidas  amagos
  const CUERDA = [
    [10, .44, 1.0, 2.2, 2.6, .9, 0, 0, 0],
    [11, .40, 1.3, 1.9, 2.4, .8, 0, 0, 0],
    [12, .34, 1.55, 1.5, 2.3, .65, 0, 0, 0],
    [13, .29, 1.7, 1.1, 2.1, .52, .08, .15, 0],
    [14, .24, 1.85, .7, 1.8, .4, .2, .28, .12],
    [15, .20, 1.94, .5, 1.5, .31, .3, .4, .22],
    [17, .17, 1.94, .28, 1.2, .24, .4, .5, .36],
  ].map(a => ({ dur: a[0], tramo: a[1], fuerza: a[2], min: a[3], max: a[4], aviso: a[5], deriva: a[6], rafagas: a[7], amagos: a[8] }));

  // Los empujones: lado, fuerza, largo y espera al azar. Nada se repite con un compás fijo
  function vientos(p) {
    const d = recorta(p, CUERDA[p.dif]), lista = [];
    let t = 1, lado = elige([-1, 1]);
    while (t < d.dur - .6) {
      lado = Math.random() < .62 ? -lado : lado;
      const f = lado * d.fuerza * azar(.78, 1.05), largo = azar(.35, p.dif <= 2 ? 1.1 : 1.25);
      if (Math.random() < d.amagos) {
        // amago: un toque corto hacia un lado y enseguida el golpe de verdad hacia el otro
        lista.push({ t, d: azar(.16, .26), f: -f * .7, aviso: d.aviso });
        t += azar(.2, .34);
      }
      lista.push({ t, d: largo, f, aviso: d.aviso });
      t += largo;
      if (Math.random() < d.rafagas) {
        lado = -lado;
        const l2 = azar(.25, .6);
        lista.push({ t: t + .04, d: l2, f: lado * d.fuerza * azar(.8, 1.05), aviso: d.aviso * .7 });
        t += l2 + .04;
      }
      t += azar(d.min, d.max) - largo * .5;
    }
    return lista;
  }

  const Cuerda = {
    fondo: ["#131d33", "#18243f"],
    nuevo(p) {
      const d = recorta(p, CUERDA[p.dif]), lista = vientos(p), lado = lista.length ? Math.sign(lista[0].f) : 1;
      return { d, fin: d.dur, cuenta: 3, x: 0, v: .3 * lado, mando: 0, izq: false, der: false, dentro: 0, jugado: 0, toques: 0, enPoste: false,
        vientos: lista, onda: azar(0, 6), ritmo: azar(1.1, 1.7), ex: 0 };
    },
    centro: (g, t) => g.d.deriva * (Math.sin(t * g.ritmo + g.onda) * .7 + Math.sin(t * g.ritmo * 2.3) * .3),
    viento(g, t) {
      let w = 0;
      for (const v of g.vientos) if (t >= v.t && t < v.t + v.d) w += v.f;
      return limita(w, -VIENTO_MAX, VIENTO_MAX);
    },
    actualizar(p, t, dt) {
      const g = p.g;
      if (t < 0) return false;
      g.mando = (g.der ? 1 : 0) - (g.izq ? 1 : 0);
      const acc = MANDO_A * g.mando + this.viento(g, t) + VENCE * g.x - FRENO * g.v;
      g.v += acc * dt; g.x += g.v * dt;
      if (Math.abs(g.x) >= .96) {
        g.x = Math.sign(g.x) * .96; g.v = -g.v * .4;
        if (!g.enPoste) { g.enPoste = true; g.toques++; p.burla = t; p.dolor = t; golpeSordo(); }
      } else if (Math.abs(g.x) < .8) g.enPoste = false;
      g.jugado += dt;
      if (Math.abs(g.x - this.centro(g, t)) <= g.d.tramo) { g.dentro += dt; }
      return t >= g.fin || g.toques >= 2;
    },
    porcentaje: g => (g.jugado ? Math.round(100 * g.dentro / g.jugado) : 100),
    resultado(p) {
      const g = p.g, pct = this.porcentaje(g);
      let r = pct >= 60 && g.toques < 2 ? "Con errores" : "Fallo";
      if (pct >= 90 && g.toques === 0) r = "Perfecto";
      return { r, resumen: pct + " %", amigos: {} };
    },
    dibujar(x, p, t) {
      const g = p.g;
      carpa(x, this.fondo[0], this.fondo[1], 300);
      // el viento que viene o que sopla
      let viene = 0, sopla = 0;
      for (const v of g.vientos) {
        if (t >= v.t - v.aviso && t < v.t) viene += v.f;
        if (t >= v.t && t < v.t + v.d) sopla += v.f;
      }
      // el enemigo en su trapecio: toma impulso hacia el lado contrario y luego empuja
      const meta = sopla ? Math.sign(sopla) * 150 : -Math.sign(viene) * 110;
      g.ex += (meta - g.ex) * (sopla ? .28 : .16);
      const ex = 480 + g.ex, ey = 150 - Math.abs(g.ex) * .22;
      x.strokeStyle = "#b9a47a"; x.lineWidth = 3;
      x.beginPath(); x.moveTo(480 - 60, 0); x.lineTo(ex - 62, ey + 62); x.moveTo(480 + 60, 0); x.lineTo(ex + 62, ey + 62); x.stroke();
      enemigo(x, p, ex, ey, 74);
      caja(x, ex - 76, ey + 60, 152, 10, 5, "#8a6a45", "#4a3120", 2);
      // cintas que avisan hacia dónde va el aire
      const aire = sopla || viene;
      if (aire) {
        const dir = Math.sign(aire), colores = ["#c4524b", "#d9b45c", "#4f8a8a"];
        x.globalAlpha = sopla ? 1 : .6;
        for (let i = 0; i < 3; i++) {
          const cx = 480 + dir * (((t * (sopla ? 520 : 260) + i * 210) % 620) - 310), cy = 252 + i * 22;
          x.strokeStyle = colores[i]; x.lineWidth = sopla ? 7 : 5; x.lineCap = "round";
          x.beginPath(); x.moveTo(cx - dir * 55, cy); x.quadraticCurveTo(cx - dir * 28, cy - 11, cx, cy); x.quadraticCurveTo(cx + dir * 28, cy + 11, cx + dir * 55, cy); x.stroke();
          x.fillStyle = colores[i]; x.beginPath(); x.moveTo(cx + dir * 70, cy); x.lineTo(cx + dir * 52, cy - 10); x.lineTo(cx + dir * 52, cy + 10); x.fill();
        }
        x.lineCap = "butt"; x.globalAlpha = 1;
      }
      for (const px of [130, 812]) { x.fillStyle = "#ece3cf"; x.fillRect(px, 318, 18, 190); x.fillStyle = "#a33a34"; for (let k = 0; k < 5; k++) x.fillRect(px, 328 + k * 36, 18, 18); }
      const px = 480 + g.x * 310, py = 372 + 28 * (1 - g.x * g.x);
      x.strokeStyle = "#d9ceb0"; x.lineWidth = 5; x.beginPath(); x.moveTo(139, 370); x.lineTo(px, py); x.lineTo(821, 370); x.stroke();
      x.save(); x.translate(px, py - 40); x.rotate(limita(g.x * .35 + g.v * .2, -.5, .5));
      ficha(x, p.img.yo, 0, 0, 40);
      x.strokeStyle = "#b79a6a"; x.lineWidth = 7; x.lineCap = "round";
      x.beginPath(); x.moveTo(-118, 40); x.quadraticCurveTo(0, 24, 118, 40); x.stroke(); x.lineCap = "butt"; x.restore();
      // dónde estás y dónde deberías estar
      const c = this.centro(g, t), dentro = Math.abs(g.x - c) <= g.d.tramo;
      caja(x, 230, 476, 500, 24, 12, "#0b1222");
      const a = limita(480 + (c - g.d.tramo) * 248, 232, 728), b = limita(480 + (c + g.d.tramo) * 248, 232, 728);
      x.fillStyle = "#4f8a5b"; x.fillRect(a, 476, b - a, 24);
      circulo(x, 242, 488, 12, "#a33a34"); circulo(x, 718, 488, 12, "#a33a34");
      const ix = 480 + g.x * 248;
      x.fillStyle = dentro ? "#fbf5e6" : "#e98a80"; x.beginPath(); x.moveTo(ix, 472); x.lineTo(ix - 12, 455); x.lineTo(ix + 12, 455); x.fill(); x.fillRect(ix - 3, 472, 6, 34);
      for (let i = 0; i < 2; i++) circulo(x, 456 + i * 48, 522, 8, i < g.toques ? "#c4524b" : null, "#ece3cf", 2);
      placa(x, p.enemigo.nombre, 1 - limita(g.dentro / (g.d.dur * .9), 0, 1), 22, 24);
      retratoYo(x, p, 894, 60);
      mecha(x, 1 - limita(t / g.fin, 0, 1));
    },
  };

  const MOTORES = { compas: Compas, martillo: Martillo, cuerda: Cuerda };
  // Las pruebas de circo-juegos-2.js se apuntan aquí y usan los mismos dibujos
  // En el rush cada prueba va recortada para que dure unos diez segundos como mucho
  const RECORTE = {
    compas: d => ({ golpes: Math.round(d.golpes * .6), notas: Math.round(d.notas * .6), dobles: Math.round(d.dobles * .6), tachadas: Math.round(d.tachadas * .6) }),
    martillo: d => ({ dur: 9 }),
    cuerda: d => ({ dur: 8 }),
    gabinete: d => ({ rondas: 1 }),
    hilo: d => ({ tiempo: Math.min(d.tiempo, 9) }),
    mascaras: d => ({ tiempo: 9 }),
    dedal: d => ({ tiempo: 5 }),
    cierra: d => ({ dur: 10 }),
    escena: d => ({ redobles: 2 }),
    canon: d => ({ disparos: 3, falsos: Math.min(d.falsos, 1) }),
    caida: d => ({ n: Math.round(d.n * .7) }),
    medidas: d => ({ tiempo: 6 }),
  };
  const recorta = (p, d) => (p.rush ? Object.assign({}, d, RECORTE[p.juego](d)) : d);
  // Pruebas que ya están decididas antes de que se acabe su tiempo: en el rush se pasa a la siguiente enseguida
  const RESUELTA = {
    gabinete: g => !!g.revela && (g.mal || g.ronda + 1 >= g.d.rondas),
    hilo: g => !!g.corte,
    mascaras: g => !!g.acabado,
    dedal: g => !!g.contesta,
    medidas: g => !!g.parado,
    canon: g => g.fase === "bum" && g.tiro + 1 >= g.d.disparos,
    escena: g => !!g.juicio && g.redoble + 1 >= g.d.redobles,
    caida: g => !!g.final,
  };
  const MANDO = { compas: "Flechas", cuerda: "Flechas ◀ ▶", cierra: "1, 2, 3 o ratón", escena: "W A S D o ratón", medidas: "Espacio o ratón" };
  // La tarjeta entre una prueba y la siguiente. Dura menos de un segundo
  function carta(x, p) {
    const r = p.rush;
    x.fillStyle = "#14101c"; x.fillRect(0, 0, 960, 540);
    texto(x, `${r.n} de ${r.total}`, 480, 140, 30, "#b9b0c2");
    texto(x, JUEGOS[p.juego], 480, 280, 80, "#efe4c8", "bold");
    texto(x, MANDO[p.juego] || "Ratón", 480, 352, 32, "#b9b0c2");
    if (r.antes) texto(x, r.antes.dano ? `−${r.antes.dano}` : "Bien", 480, 466, 50, r.antes.dano ? "#e98a80" : "#bdf5c9", "bold");
  }

  const util = { recorta, limita, azar, elige, mezcla, imagen, tono, ya, campana, golpeSordo, mazazo, texto, circulo, elipse, caja, ficha, carpa, enemigo, estrella, placa, retratoYo, mecha, mano, rondan, RUMBO, HOJA_MANOS };
  function registrar(id, nombre, motor) { MOTORES[id] = motor; JUEGOS[id] = nombre; }
  // Un motor que no sale en las listas de pruebas (el Concierto tiene su pestaña)
  function motor(id, m) { MOTORES[id] = m; }

  /* ============================================================ una partida */
  function base(opc) {
    return { juego: opc.juego, feria: !!opc.feria, dif: limita(opc.dif | 0, 0, 6), rush: opc.rush || null, yo: opc.yo, enemigo: opc.enemigo, amigos: opc.amigos || [],
      reloj: 0, herido: -9, burla: -9, dolor: -9, final: null, finalT: 0, g: null };
  }

  function preparar(lienzo, opc) {
    const p = base(opc), J = MOTORES[p.juego];
    p.img = { yo: imagen(p.yo.src), enemigo: imagen(p.enemigo.src), amigos: {}, payasos: {} };
    p.amigos.forEach(a => { p.img.amigos[a.id] = imagen(a.src); });
    p.sujetos = opc.sujetos || [];
    // En la pelea contra el Director sus manos rondan todas las pruebas; en la feria no hay ninguna
    p.manos = p.feria ? false : opc.manos != null ? !!opc.manos : /director/i.test(p.enemigo.nombre || "");
    imagen(HOJA_MANOS);
    if (p.juego === "martillo") PAYASOS.forEach(n => { p.img.payasos[n] = imagen(`assets/enemigos/circo-${n}.png`); });
    const k = Math.min(window.devicePixelRatio || 1, 1.25);
    lienzo.width = 960 * k; lienzo.height = 540 * k;
    const x = lienzo.getContext("2d"); x.setTransform(k, 0, 0, k, 0, 0);
    return { p, J, x };
  }
  function cuentaAtras(x, t, cuenta) {
    const n = limita(Math.ceil(-t / (cuenta / 3)), 1, 3);
    circulo(x, 480, 270, 62, "rgba(14,10,20,.85)", "#efe4c8", 3);
    texto(x, String(n), 480, 292, 66, "#efe4c8", "bold");
  }
  // Fotos de la partida para quien mira: solo lo que cambió desde la anterior, y entera cada tres segundos
  function fotografo() {
    const visto = {};
    let entera = -9;
    return (p, t) => {
      const todo = t - entera >= 3, g = {};
      if (todo) entera = t;
      for (const k of Object.keys(p.g)) {
        const s = JSON.stringify(p.g[k]);
        if (s === undefined) continue;
        if (todo || visto[k] !== s) { visto[k] = s; g[k] = JSON.parse(s); }
      }
      return { todo, t, g, herido: p.herido, burla: p.burla, dolor: p.dolor, final: p.final, finalT: p.finalT, raton: p.raton || null };
    };
  }
  // La partida de otro, dibujada con sus fotos. opc como en «crear»
  function mirar(lienzo, opc) {
    const { p, J, x } = preparar(lienzo, opc);
    let llego = 0, ultima = 0, cuadro = 0, parado = false;
    p.g = null;
    if (J.cargar) J.cargar(Object.assign({}, p, { g: {} }));
    const paso = () => {
      if (parado) return;
      cuadro = requestAnimationFrame(paso);
      if (!p.g) {
        x.fillStyle = "#1a1430"; x.fillRect(0, 0, 960, 540);
        ficha(x, p.img.yo, 480, 230, 70); texto(x, `${p.yo.nombre} está por empezar`, 480, 350, 30, "#efe4c8");
        return;
      }
      // Entre foto y foto el reloj sigue solo
      const t = ultima + Math.min(2.5, (performance.now() - llego) / 1000);
      p.reloj = t;
      J.dibujar(x, p, t);
      if (J.encima) J.encima(x, p, t);
      if (t < 0) cuentaAtras(x, t, p.g.cuenta);
    };
    cuadro = requestAnimationFrame(paso);
    return {
      recibir(f) {
        if (!p.g) { if (!f.todo) return; p.g = {}; }
        Object.assign(p.g, f.g);
        for (const k of ["herido", "burla", "dolor", "final", "finalT", "raton"]) p[k] = f[k];
        ultima = f.t; llego = performance.now();
      },
      parar() { parado = true; cancelAnimationFrame(cuadro); },
    };
  }

  // opc: {juego, dif, feria, yo:{nombre,src}, enemigo:{nombre,src}, amigos:[{id,nombre,src}], sujetos:[{nombre,src}], manos, alTerminar(resultado), alFoto(foto)}
  function crear(lienzo, opc) {
    const { p, J, x } = preparar(lienzo, opc);
    p.musica = opc.musica || null;
    p.g = J.nuevo(p);
    if (J.cargar) J.cargar(p);
    // En el rush la tarjeta hace de cuenta atrás, y cada error cuesta un dado (tres como mucho por prueba)
    if (p.rush) p.g.cuenta = p.juego === "compas" ? .75 : .9;
    let errores = 0, dano = 0, dolido = p.dolor, resueltaEn = null;
    const golpes = [];
    const cobrar = t => {
      if (++errores > 3) return;
      const n = 1 + Math.floor(Math.random() * p.rush.caras);
      dano += n; golpes.push({ t, n });
    };
    const foto = opc.alFoto ? fotografo() : null;
    let fotoEn = 0;
    // Seis por segundo como mucho, para no saturar el canal
    const retratar = (t, ya_) => { if (foto && (ya_ || performance.now() - fotoEn >= 170)) { fotoEn = performance.now(); opc.alFoto(foto(p, t)); } };
    let reloj = null, cuadro = 0, antes = null, acabado = null, parado = false;

    function pintar(t) {
      J.dibujar(x, p, t);
      if (p.manos && !J.sinManos) rondan(x, p, t);
      if (J.encima) J.encima(x, p, t);   // lo que las manos no pueden tapar
      for (const q of golpes) {
        const e = t - q.t;
        if (e < 0 || e > .9) continue;
        x.globalAlpha = limita((.9 - e) / .3, 0, 1);
        texto(x, `−${q.n}`, 483, 233 - e * 70, 72, "#14101c", "bold"); texto(x, `−${q.n}`, 480, 230 - e * 70, 72, "#ff6f61", "bold");
        x.globalAlpha = 1;
      }
      if (p.rush) { if (t < 0) carta(x, p); }
      else if (t < 0 && reloj) cuentaAtras(x, t, p.g.cuenta);
    }
    function paso() {
      if (parado) return;
      const t = reloj();
      p.reloj = t;
      if (!acabado) {
        // En tramos cortos: si la pestaña se frena o queda detrás, la prueba avanza igual lo que haya pasado
        let fin = false;
        if (antes === null) antes = Math.min(t, 0);
        do {
          const dt = limita(t - antes, 0, 1 / 60);
          antes += dt;
          fin = J.actualizar(p, antes, dt);
          if (p.rush && !fin && RESUELTA[p.juego] && RESUELTA[p.juego](p.g)) {
            if (resueltaEn === null) resueltaEn = antes;
            else if (antes - resueltaEn >= .7) fin = true;
          }
        } while (!fin && antes < t - 1e-6);
        if (p.rush && p.dolor !== dolido) { dolido = p.dolor; cobrar(t); }
        if (fin) {
          acabado = J.resultado(p);
          if (p.rush) {
            // Perder la prueba cuesta dos dados como poco
            if (acabado.r === "Fallo") while (errores < 2) cobrar(t);
            acabado.errores = errores; acabado.dano = dano;
          }
          p.final = acabado.r; p.finalT = t;
          if (acabado.r === "Fallo") golpeSordo(); else [0, 1, 2].forEach(i => tono(VIA_NOTA[i], ya() + i * .12, .3, "triangle", .4));
        }
      }
      pintar(t);
      retratar(t, !!acabado && p.finalT === t);
      if (acabado && t - p.finalT >= (p.rush ? 0 : p.feria ? 1 : 1.8)) { retratar(t, true); parado = true; callar(); if (opc.alTerminar) opc.alTerminar(acabado); return; }
      cuadro = requestAnimationFrame(paso);
    }
    const t0 = () => { p.reloj = -p.g.cuenta; pintar(-p.g.cuenta); };
    t0();
    [p.img.yo, p.img.enemigo].forEach(i => { if (i && !i.complete) i.addEventListener("load", () => { if (!reloj) t0(); }, { once: true }); });

    return {
      empezar() {
        if (reloj || parado) return;
        prepararAudio();
        if (p.musica) {
          const m = p.musica, s0 = p.g.s0;
          reloj = () => m.pos() - s0 - retardo();
        } else if (p.juego === "compas" && audio) {
          const inicio = audio.currentTime + .15 + p.g.cuenta;
          Compas.sonar(p.g, inicio);
          reloj = () => audio.currentTime - inicio - retardo();
        } else {
          const inicio = performance.now() / 1000 + p.g.cuenta;
          reloj = () => performance.now() / 1000 - inicio;
        }
        cuadro = requestAnimationFrame(paso);
      },
      parar() { parado = true; cancelAnimationFrame(cuadro); callar(); },
      corriendo: () => !!reloj && !parado,
      // Teclas y botones. Devuelve true si la tecla era de la prueba
      tecla(codigo, abajo) {
        const t = reloj && !acabado ? reloj() : null;
        if (J.tecla) return J.tecla(p, codigo, abajo, t);
        if (p.juego === "compas") {
          const v = TECLAS_VIA[codigo];
          if (v === undefined) return false;
          if (t !== null && t > -.2) { if (abajo) Compas.pulsar(p, v, t); else Compas.soltar(p, v, t); }
        } else if (p.juego === "cuerda") {
          if (codigo === "ArrowLeft" || codigo === "KeyA") p.g.izq = abajo;
          else if (codigo === "ArrowRight" || codigo === "KeyD") p.g.der = abajo;
          else return false;
        } else {
          const m = /^(?:Numpad|Digit)([1-9])$/.exec(codigo);
          if (!m) return false;
          const i = p.g.hs.findIndex(h => h.tecla === Number(m[1]));
          if (abajo && i >= 0 && t !== null) Martillo.golpear(p, i, t);
        }
        return true;
      },
      mover(px, py) { p.raton = { x: px, y: py }; if (p.juego === "martillo") p.g.puntero = { x: px, y: py }; },
      pulsar(px, py) {
        if (!reloj || acabado) return;
        if (J.pulsar) { J.pulsar(p, px, py, reloj()); return; }
        if (p.juego !== "martillo") return;
        const i = p.g.hs.findIndex(h => Math.abs(px - h.x) < 70 && py > h.y - 115 && py < h.y + 28);
        if (i >= 0) Martillo.golpear(p, i, reloj());
      },
      soltarTodo() { if (p.juego === "cuerda") p.g.izq = p.g.der = false; },
    };
  }

  // El rush: una prueba detrás de otra en el mismo lienzo. opc como en «crear», más lista, caras, hechos,
  // alJuego(juego), alPaso(hechos) y alTerminar(hechos)
  function rush(lienzo, opc) {
    const hechos = (opc.hechos || []).slice();
    let actual = null, parado = false;
    lienzo.width = 960; lienzo.height = 540;
    const fondo = lienzo.getContext("2d"); fondo.fillStyle = "#14101c"; fondo.fillRect(0, 0, 960, 540);
    function siguiente() {
      const i = hechos.length;
      if (i >= opc.lista.length) { if (opc.alTerminar) opc.alTerminar(hechos); return; }
      const juego = opc.lista[i];
      if (opc.alJuego) opc.alJuego(juego);
      actual = crear(lienzo, {
        juego, dif: opc.dif, yo: opc.yo, enemigo: opc.enemigo, amigos: opc.amigos, sujetos: opc.sujetos, manos: true, musica: opc.musica,
        rush: { n: i + 1, total: opc.lista.length, caras: opc.caras || 4, antes: hechos[i - 1] || null },
        alTerminar: r => { hechos.push({ juego, r: r.r, errores: r.errores, dano: r.dano }); if (opc.alPaso) opc.alPaso(hechos.slice()); if (!parado) siguiente(); },
      });
      actual.empezar();
    }
    return {
      empezar() { if (!actual && !parado) siguiente(); },
      parar() { parado = true; if (actual) actual.parar(); },
      corriendo: () => !parado && !!actual && actual.corriendo(),
      tecla: (codigo, abajo) => (actual ? actual.tecla(codigo, abajo) : false),
      mover(px, py) { if (actual) actual.mover(px, py); },
      pulsar(px, py) { if (actual) actual.pulsar(px, py); },
      soltarTodo() { if (actual) actual.soltarTodo(); },
    };
  }

  // Juega una partida entera sin lienzo, con un jugador de mentira (para probar la dificultad)
  function simular(opc, bot) {
    const p = base(opc), J = MOTORES[p.juego];
    p.g = J.nuevo(p);
    const dt = 1 / 60, memoria = {};
    let t = 0, fin = false, i = 0;
    while (!fin && i++ < 6000) { p.reloj = t; bot(p, t, J, memoria); fin = J.actualizar(p, t, dt); t += dt; }
    return J.resultado(p);
  }

  window.CircoJuegos = { DIFICULTADES, JUEGOS, VIA_SIGNO, VIA_COLOR, crear, rush, mirar, simular, calibrar, registrar, motor, util };
})();
