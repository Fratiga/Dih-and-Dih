/* =============================================================================
   LA FRACTURA: CONQUISTA (conquista.html). La página del modo aparte: el mapa de la temporada, las tierras propias con
   su defensa, las mejoras de asedio, los avisos de la máquina, las repeticiones y el marcador.
   Con la sesión iniciada, la temporada es la del servidor (Cloudflare Worker en servidor-conquista/, window.CONQUISTA_SERVIDOR):
   la comparten todos y cada cambio se pide al servidor. Sin sesión, vive en este navegador (localStorage «fracturaConquista»):
   el reloj corre con la hora real y, al abrir la página, se pone al día (FracturaConquista.avanzar).
   Los asaltos se juegan en fractura-guerra.html?conquista=1 y vuelven aquí con su resultado.
============================================================================= */
(function () {
  const D = window.FRACTURA_DATOS, S = window.FracturaSoldados, C = window.FracturaCampana, FM = window.FracturaMotor;
  const AS = window.FracturaAsalto, CQ = window.FracturaConquista, Red = window.FracturaRed, FR = window.FracturaRetratos;
  const { FACCIONES } = D;
  const $ = id => document.getElementById(id);
  const esc = t => String(t === undefined || t === null ? "" : t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  // Prueba en local (solo en localhost): localStorage.conquistaPrueba = {"servidor":"http://localhost:8787","id":"x"} usa el servidor de
  // wrangler dev con un token «dev:x», que solo acepta con DEV=1
  const PRUEBA = location.hostname === "localhost" ? (() => { try { return JSON.parse(localStorage.getItem("conquistaPrueba") || "null"); } catch (e) { return null; } })() : null;
  const SERVIDOR = (PRUEBA && PRUEBA.servidor) || window.CONQUISTA_SERVIDOR || "";
  const sesion = async () => (PRUEBA ? { access_token: `dev:${PRUEBA.id}`, user: { id: PRUEBA.id } } : Red.sesion());
  let YO = "yo", enServidor = false, mundoDe = null, desfaseReloj = 0, defensasPorCalcular = [], pendientesEjercito = [];
  const CLAVE = "fracturaConquista", CLAVE_REP = "conquistaRepeticiones", MAX_REP = 10, MAX_FIJAS = 3;
  const CONDUCTAS = { muralla: "Aguantar en la muralla", salir: "Salir a por ellos", emboscada: "Emboscada", capitan: "Proteger al capitán" };
  const ROMANO = ["", "I", "II", "III"];
  const FF = window.FracturaFiguras, EM = window.FracturaEmblemas;
  const emblema = (f, t, cls) => (EM ? EM.svg(f, t, { clase: cls }) : "");
  /* Retratos de los soldados del ejército: se ponen como lienzos vacíos y se pintan al meterlos en la página */
  const retS = (s, w, anim) => `<canvas class="cq-ret" data-sret="${s.id}" data-w="${w}"${anim ? " data-anim" : ""}></canvas>`;
  function pintarRetratos(raiz) {
    if (!FR || !raiz) return;
    raiz.querySelectorAll("canvas[data-sret]").forEach(cv => {
      const s = ej && ej.soldados[cv.dataset.sret];
      if (!s) return;
      const o = { faccion: ej.faccion, anio: ej.anio, herido: C.convaleciente(ej, s), reliquias: ej.reliquias, w: +cv.dataset.w };
      try { if (cv.hasAttribute("data-anim")) FR.animar(cv, s, o); else FR.dibujar(cv, s, o); } catch (e) { /* sin retrato */ }
    });
  }
  /* Un soldado para elegir: su retrato, su nombre y su tropa */
  const chipSoldado = (s, sel, extra, cls) => `<button type="button" class="cq-chip cq-chip-ret${sel ? " sel" : ""}${cls || ""}" data-sol="${s.id}">${retS(s, 40)}<span>${esc(s.nombre)} ${esc(s.casa)}<small>${esc(D.tropa(ej.faccion, s.clase).nombre)} · ${s.victorias} v${extra || ""}</small></span></button>`;

  let ejercitos = {}, ej = null, mundo = null, temp = null, pestana = "mapa", lugarSel = null, hechosNuevos = [];

  /* --- Guardar y cargar --- */
  const leer = (k, def) => { try { return JSON.parse(localStorage.getItem(k) || "null") || def; } catch (e) { return def; } };
  const escribir = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const guardarTemp = () => { if (!enServidor) escribir(CLAVE, { v: 1, semilla: temp.semillaMundo, temp }); };
  /* El servidor: cada respuesta trae la temporada entera, la hora del servidor y lo pendiente */
  async function api(ruta, cuerpo) {
    const s = await sesion();
    if (!s) throw new Error("Hace falta iniciar sesión.");
    let r, j;
    try {
      r = await fetch(SERVIDOR + ruta, { method: cuerpo ? "POST" : "GET", headers: { "Content-Type": "application/json", Authorization: `Bearer ${s.access_token}` }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
      j = await r.json();
    } catch (e) { throw new Error("El servidor no responde."); }
    if (!r.ok || j.error) throw new Error(j.error || "El servidor no responde.");
    if (j.temp) { temp = j.temp; desfaseReloj = j.ahora - Date.now(); defensasPorCalcular = j.defensas || []; pendientesEjercito = j.pendientes || []; }
    return j;
  }
  async function guardarEjercito() { if (ej) await Red.guardarEjercito(ej); }
  function aviso(t, error) {
    const a = $("cqAviso"); a.textContent = t || ""; a.classList.toggle("hidden", !t); a.classList.toggle("fr-aviso-error", !!error);
    clearTimeout(aviso.t); if (t) aviso.t = setTimeout(() => a.classList.add("hidden"), 5000);
  }
  function repeticiones() { return leer(CLAVE_REP, []); }
  function guardarRepeticion(rp) {
    let l = repeticiones().filter(r => r.id !== rp.id);
    l.unshift(rp);
    const fijas = l.filter(r => r.fija), sueltas = l.filter(r => !r.fija).filter(r => Date.now() - r.fecha < 30 * 864e5).slice(0, MAX_REP);
    l = fijas.concat(sueltas).sort((a, b) => b.fecha - a.fecha);
    if (!escribir(CLAVE_REP, l)) escribir(CLAVE_REP, l.slice(0, 4));
  }

  /* --- La temporada --- */
  const ahora = () => Date.now() + desfaseReloj;
  const hora = () => CQ.horaDe(temp, ahora());
  const yo = () => temp.jugadores[YO];
  const lugar = id => CQ.lugarDe(mundo, id);
  const misLugares = () => mundo.lugares.filter(l => temp.lugares[l.id].dueno.jugador === YO);
  const disponibles = () => C.disponibles(ej);
  function crearMundo(semilla) { return CQ.generarMundo(window.LUGARES || [], { huecosJugador: 11, semilla }); }
  function contexto() {
    return {
      jugador: YO, S,
      simularAsalto: cfg => { const est = FM.crearAsalto(cfg); AS.simular(est, 220); return est; },
      guarnicionDe: lt => (lt.guarnicion || []).map(id => ej.soldados[id]).filter(s => s && disponibles().includes(s)).map(s => C.clon(s)),
      alDefender: (est, a, lt) => {
        const L = lugar(lt.id), r = C.cerrarAsalto(ej, est, 1, "defensa", L.nombre);
        const gano = est.ganador === 1;
        guardarRepeticion({ id: `r${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`, faccion: ej.faccion, lado: "defensa", lugar: lt.id, nombre: L.nombre, gano, fecha: Date.now(), razon: est.razon, cfg: est.asalto.cfg, acciones: est.asalto.acciones, contra: a.faccion });
        hechosNuevos.push({ k: "defensa", texto: `${gano ? "Aguantas" : "Pierdes"} ${L.nombre} ante ${FACCIONES[a.faccion].corto}.${r.muertos.length ? ` Caen ${r.muertos.length}.` : ""}`, gano });
      }
    };
  }
  async function ponerAlDia() {
    const hechos = CQ.avanzar(mundo, temp, ahora(), contexto());
    hechos.filter(h => h.k === "aviso").forEach(h => hechosNuevos.push({ k: "aviso", texto: `${FACCIONES[h.aviso.faccion].corto} viene a por ${lugar(h.aviso.lugar).nombre}.` }));
    temp.registro = (temp.registro || []).concat(hechosNuevos.map(h => Object.assign({ hora: hora() }, h))).slice(-40);
    guardarTemp();
    if (hechosNuevos.some(h => h.k === "defensa")) await guardarEjercito();
  }
  // Lo que dejó un asalto jugado en fractura-guerra.html
  function aplicarResultadoPendiente() {
    const r = leer("conquistaResultado", null);
    if (!r) return;
    localStorage.removeItem("conquistaResultado");
    CQ.aplicarAsalto(mundo, temp, YO, r.lugar, r.gano, r.rotas, ahora());
    if (r.repeticion) guardarRepeticion(r.repeticion);
    hechosNuevos.push({ k: "asalto", texto: `${r.gano ? "Tomas" : "Fracasas en"} ${lugar(r.lugar).nombre}.`, gano: r.gano });
    lugarSel = r.lugar;
  }

  /* --- Arranque --- */
  async function cargarEjercitos() {
    const guardados = await Red.listarEjercitos(Object.keys(FACCIONES));
    ejercitos = {};
    Object.keys(guardados).forEach(f => { ejercitos[f] = guardados[f].ej; });
  }
  function mostrar(id) { ["cqInicio", "cqJuego"].forEach(x => $(x).classList.toggle("hidden", x !== id)); }
  /* Con servidor: lo que llega de los demás (ataques que hay que calcular, bajas de tu ejército) y tu último asalto */
  async function ponerAlDiaServidor() {
    await api("/estado");
    // Los ataques de la máquina pendientes (de cualquier jugador) se calculan aquí; da lo mismo quién lo haga
    for (const d of defensasPorCalcular.slice(0, 3)) {
      const est = FM.crearAsalto(d.cfg); AS.simular(est, 220);
      try { await api("/defensa", { id: d.id, ganador: est.ganador, rotas: est.asalto.rotas, acciones: est.asalto.acciones, razon: est.razon }); } catch (e) { /* otro lo resolvió antes */ }
    }
    // Lo que le pasó a tu ejército defendiendo mientras no estabas: se rehace el asalto desde su repetición
    if (pendientesEjercito.length && ej) {
      const hechos = [];
      pendientesEjercito.forEach(p => {
        try {
          const est = FM.crearAsalto(p.datos.cfg);
          p.datos.acciones.forEach(a => FM.aplicar(est, a));
          const r = C.cerrarAsalto(ej, est, 1, "defensa", p.nombre);
          if (r.muertos.length) aviso(`Caen ${r.muertos.length} de los tuyos defendiendo ${p.nombre}.`, true);
        } catch (e) { console.error(e); }
        hechos.push(p.id);
      });
      await guardarEjercito();
      try { await api("/pendientes/hecho", { ids: hechos }); } catch (e) { /* se reintenta la próxima vez */ }
      pendientesEjercito = [];
    }
  }
  async function enviarResultadoPendiente() {
    const r = leer("conquistaResultado", null), id = leer("conquistaAsaltoId", null);
    if (!r) return;
    try { await api("/asalto/fin", { asaltoId: id, gano: r.gano, rotas: r.rotas, repeticion: r.repeticion ? { cfg: r.repeticion.cfg, acciones: r.repeticion.acciones, razon: r.repeticion.razon } : null }); lugarSel = r.lugar; }
    catch (e) { if (!/ya se contó/.test(e.message)) { aviso(e.message, true); return; } }
    localStorage.removeItem("conquistaResultado"); localStorage.removeItem("conquistaAsaltoId");
  }
  async function entrarEnJuego() {
    ej = ejercitos[temp.jugadores[YO].faccion];
    C.liderDe(ej);
    if (window.FracturaSkin) window.FracturaSkin.aplicar(ej.faccion);
    await enviarResultadoPendiente();
    await ponerAlDiaServidor();
    const p = new URLSearchParams(location.search).get("p");
    if (p) pestana = p;
    if (!lugarSel) lugarSel = temp.jugadores[YO].fortaleza;
    mostrar("cqJuego"); pintar();
    setInterval(async () => {
      if (document.hidden) return;
      try { await ponerAlDiaServidor(); } catch (e) { return; }
      pintarHero(); if (pestana === "avisos" || pestana === "mapa" || pestana === "tierras") pintarVista();
    }, 60000);
  }
  async function arrancar() {
    await cargarEjercitos();
    const s = SERVIDOR ? await sesion() : null;
    if (s) {
      enServidor = true; YO = s.user.id;
      const e0 = await api("/estado");
      if (!e0.sinTemporada) {           // sin temporada en marcha, la empieza el primero que entra
        mundo = (await api("/mundo")).mundo; mundoDe = e0.temporada;
        if (temp.jugadores[YO] && ejercitos[temp.jugadores[YO].faccion]) { await entrarEnJuego(); return; }
      }
      pintarInicio();
      return;
    }
    const g = leer(CLAVE, null);
    if (g && g.temp && g.temp.jugadores[YO] && ejercitos[g.temp.jugadores[YO].faccion]) {
      temp = g.temp; mundo = crearMundo(temp.semillaMundo);
      ej = ejercitos[temp.jugadores[YO].faccion];
      C.liderDe(ej);
      if (window.FracturaSkin) window.FracturaSkin.aplicar(ej.faccion);
      aplicarResultadoPendiente();
      await ponerAlDia();
      const p = new URLSearchParams(location.search).get("p");
      if (p) pestana = p;
      mostrar("cqJuego"); pintar();
      setInterval(async () => { await ponerAlDia(); pintarHero(); if (pestana === "avisos" || pestana === "mapa") pintarVista(); }, 60000);
      return;
    }
    pintarInicio();
  }
  function pintarInicio() {
    mostrar("cqInicio");
    const fs = Object.keys(ejercitos);
    $("cqEjercitos").innerHTML = fs.length ? fs.map(f => {
      const e = ejercitos[f], fac = FACCIONES[f];
      return `<article class="cq-ejercito" style="--c:${fac.color};--b:${fac.bandera}"><canvas class="fr-ret" data-fac="${f}" data-w="110"></canvas>
        <div>${emblema(f, 34, "cq-ej-emblema")}<h3>${esc(e.nombre)}</h3><p class="fr-sub">${esc(fac.nombre)} · ${C.enFila(e).length} en filas</p>
        <button type="button" class="fr-btn fr-btn-principal" data-entrar="${f}">Entrar en la temporada</button></div></article>`;
    }).join("") : `<p class="fr-vacio">No tienes ejércitos. Funda uno en <a href="fractura.html">La Fractura</a>.</p>`;
    $("cqSinSesion").classList.toggle("hidden", enServidor || !SERVIDOR);
    document.querySelectorAll("#cqEjercitos canvas[data-fac]").forEach(cv => { try { FR.retrato(cv, { faccion: cv.dataset.fac }, { w: 110 }); } catch (e) { /* sin retrato */ } });
  }
  $("cqEjercitos").addEventListener("click", async ev => {
    const b = ev.target.closest("[data-entrar]");
    if (!b) return;
    const f = b.dataset.entrar;
    ej = ejercitos[f];
    if (enServidor) {
      b.disabled = true;
      try {
        const r = await api("/entrar", { faccion: f, nombre: ej.nombre });
        if (!mundo || mundoDe !== r.temporada) { mundo = (await api("/mundo")).mundo; mundoDe = r.temporada; }
        await entrarEnJuego();
      } catch (e) { aviso(e.message, true); b.disabled = false; }
      return;
    }
    const semilla = (Date.now() & 0x7fffffff) | 1;
    mundo = crearMundo(semilla);
    temp = CQ.crearTemporada(mundo, { inicio: Date.now(), dias: 30 });
    temp.semillaMundo = semilla; temp.semilla = semilla ^ 0x5bd1e995; temp.reloj = 0;
    const j = CQ.entrarJugador(mundo, temp, { id: YO, nombre: ej.nombre, faccion: f });
    j.gloria = 20; j.asedio = {};
    C.liderDe(ej);
    guardarTemp();
    if (window.FracturaSkin) window.FracturaSkin.aplicar(f);
    mostrar("cqJuego"); pestana = "mapa"; lugarSel = j.fortaleza; pintar();
  });

  /* --- Cabecera --- */
  function pintarHero() {
    const fac = FACCIONES[ej.faccion], j = yo(), dia = Math.min(temp.dias, CQ.diaDe(temp, ahora()) + 1);
    const mios = misLugares(), puntos = CQ.marcador(mundo, temp)[ej.faccion] || 0;
    const avisos = temp.avisos.filter(a => temp.lugares[a.lugar].dueno.jugador === YO).length;
    const cifras = [["⚑", mios.length, mios.length === 1 ? "lugar" : "lugares"], ["✦", j.gloria || 0, "gloria"], ["⚔", `${j.asaltosHoy || 0}/${CQ.ASALTOS_DIA}`, "asaltos hoy"], ["!", avisos, avisos === 1 ? "aviso" : "avisos"], ["♛", puntos, "puntos de tu facción"]];
    const lider = C.liderDe(ej);
    $("cqHero").innerHTML = `<div class="fr-hero cq-hero" style="--c:${fac.color};--b:${fac.bandera}">
      <canvas class="fr-hero-escena" aria-hidden="true"></canvas>
      <i class="fr-esq"></i><i class="fr-esq"></i><i class="fr-esq"></i><i class="fr-esq"></i>
      <span class="fr-hero-banda"></span>
      <div class="fr-hero-ret cq-hero-ret">${lider ? retS(lider, 150, true) : ""}${emblema(ej.faccion, 56, "cq-hero-emblema")}
        ${lider ? `<span>${esc(fac.lider.titulo)}: ${esc(lider.nombre)} ${esc(lider.casa || "")}</span>` : ""}</div>
      <div class="fr-hero-texto">
        <p class="fr-hero-sobre">Temporada · día ${dia} de ${temp.dias}</p>
        <h2 class="fr-hero-nombre">Conquista</h2>
        <p class="fr-hero-faccion">${esc(ej.nombre)} · ${esc(fac.nombre)}</p>
        <div class="fr-hero-cifras">${cifras.map(([i, n, t]) => `<div><i class="fr-cifra-ic" aria-hidden="true">${i}</i><b>${esc(n)}</b>${esc(t)}</div>`).join("")}</div>
      </div>
      <div class="fr-hero-botones"><a class="fr-btn" href="fractura.html">← La Fractura</a></div>
    </div>`;
    pintarRetratos($("cqHero"));
    animarEscena();
  }

  /* La escena detrás de la cabecera, como en el cuartel: el cielo y los montes con los colores del ejército, sus
     estandartes con el emblema y sus soldados formados. A 10 fotogramas por segundo y quieta si no se ve. */
  let escenaAnim = 0, escenaVisible = true, escenaObs = null;
  const imgEmblema = new Map();
  function emblemaImg(f) {
    if (imgEmblema.has(f)) return imgEmblema.get(f);
    const im = new Image(); im.onload = () => { if ($("cqMapa")) dibujarMapa(); }; im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(emblema(f, 64).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" '));
    imgEmblema.set(f, im); return im;
  }
  function animarEscena() {
    cancelAnimationFrame(escenaAnim);
    const cv = document.querySelector("#cqHero .fr-hero-escena");
    if (!cv || !FF || !ej) return;
    if (escenaObs) escenaObs.disconnect();
    if (window.IntersectionObserver) { escenaObs = new IntersectionObserver(e => { escenaVisible = e[0].isIntersecting; }); escenaObs.observe(cv); }
    const fac = FACCIONES[ej.faccion], bando = Object.assign(FF.colorFaccion(ej.faccion), { faccion: ej.faccion }), emb = emblemaImg(ej.faccion);
    const tropa = C.enFila(ej).slice().sort((a, b) => b.victorias - a.victorias).slice(0, 14);
    const atras = tropa.filter((_, i) => i % 2), delante = tropa.filter((_, i) => !(i % 2));
    const montes = Array.from({ length: 18 }, (_, i) => 0.42 + 0.16 * Math.abs(Math.sin(i * 1.9 + ej.faccion.length)) + 0.05 * Math.sin(i * 0.7));
    let ultimo = 0;
    const paso = ahora => {
      if (!cv.isConnected) return;
      escenaAnim = requestAnimationFrame(paso);
      if (!escenaVisible || document.hidden || ahora - ultimo < 100) return;
      ultimo = ahora;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25), w = cv.clientWidth, h = cv.clientHeight;
      if (!w || !h) return;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      const g = cv.getContext("2d"), t = ahora / 1000;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cielo = g.createLinearGradient(0, 0, 0, h);
      cielo.addColorStop(0, FF.mezcla(fac.bandera, "#06050a", 0.7)); cielo.addColorStop(0.6, FF.mezcla(fac.color, "#0a0810", 0.72)); cielo.addColorStop(1, "#0b0910");
      g.fillStyle = cielo; g.fillRect(0, 0, w, h);
      [[0.82, FF.mezcla(fac.color, "#100c16", 0.8), 0], [0.9, "#0e0b13", 0.07]].forEach(([k, col, sube]) => {
        g.fillStyle = col; g.beginPath(); g.moveTo(0, h);
        montes.forEach((m, i) => g.lineTo((i / (montes.length - 1)) * w, h * (m * k + sube + (i % 3 ? 0.04 : 0))));
        g.lineTo(w, h); g.closePath(); g.fill();
      });
      g.fillStyle = "#09070c"; g.fillRect(0, h * 0.84, w, h * 0.16);
      const estandarte = (x, alto, fase) => {
        g.fillStyle = "#2a2018"; g.fillRect(x - 1.5, h * 0.9 - alto, 3, alto);
        const top = h * 0.9 - alto + 4, ancho = alto * 0.36, largo = alto * 0.56;
        g.fillStyle = fac.bandera; g.beginPath(); g.moveTo(x + 1.5, top);
        for (let k = 0; k <= 6; k++) g.lineTo(x + 1.5 + (ancho * k) / 6, top + Math.sin(t * 2.2 + fase + k * 0.7) * 2.2 * (k / 6));
        g.lineTo(x + 1.5 + ancho, top + largo); g.lineTo(x + 1.5 + ancho / 2, top + largo * 0.84); g.lineTo(x + 1.5, top + largo); g.closePath(); g.fill();
        g.fillStyle = fac.color; g.fillRect(x + 1.5, top, ancho, 3);
        if (emb.complete && emb.naturalWidth) { const e = ancho * 0.7; g.drawImage(emb, x + 1.5 + (ancho - e) / 2, top + largo * 0.2 + Math.sin(t * 2.2 + fase + 3) * 1.2, e, e * 72 / 64); }
      };
      if (w >= 700) { estandarte(w * 0.6, h * 0.66, 0); estandarte(w * 0.975, h * 0.72, 1.7); } else estandarte(w * 0.9, Math.min(h * 0.45, 150), 0);
      const fila = (lista, y, sz, x0, x1, desfase) => lista.forEach((sd, i) => {
        const x = x0 + ((i + 0.5 + desfase) / Math.max(lista.length, 1)) * (x1 - x0);
        FF.figura(g, { faccion: ej.faccion, clase: sd.clase }, bando, { x, y, s: sz, dir: -1, t: t + i * 0.37, bob: Math.sin(t * 1.3 + i * 1.7) * 0.5, sinAro: true, cap: sd.capitan });
      });
      const estrecho = w < 700;
      fila(atras, h * (estrecho ? 0.93 : 0.82), Math.min(h * 0.22, w * 0.075), w * (estrecho ? 0.3 : 0.63), w * 0.96, 0.5);
      fila(delante, h * 0.99, Math.min(h * 0.28, w * 0.095), w * (estrecho ? 0.25 : 0.62), w * 0.99, 0);
      if (estrecho) { g.fillStyle = "rgba(10,8,14,.62)"; g.fillRect(0, 0, w, h * 0.86); }
      else {
        const velo = g.createLinearGradient(0, 0, w * 0.66, 0);
        velo.addColorStop(0, "rgba(10,8,14,.92)"); velo.addColorStop(0.7, "rgba(10,8,14,.55)"); velo.addColorStop(1, "rgba(10,8,14,0)");
        g.fillStyle = velo; g.fillRect(0, 0, w * 0.66, h);
      }
    };
    escenaAnim = requestAnimationFrame(paso);
  }

  /* --- Pestañas --- */
  function pintar() { pintarHero(); pintarPestanas(); pintarVista(); }
  function pintarPestanas() { document.querySelectorAll("#cqPestanas [data-p]").forEach(b => b.classList.toggle("activa", b.dataset.p === pestana)); }
  $("cqPestanas").addEventListener("click", ev => {
    const b = ev.target.closest("[data-p]");
    if (!b) return;
    pestana = b.dataset.p; if (pestana === "repeticiones") repsServidor = null; pintarPestanas(); pintarVista();
    try { history.replaceState(null, "", `conquista.html?p=${pestana}`); } catch (e) { /* nada */ }
  });
  function pintarVista() {
    const v = $("cqVista");
    v.dataset.p = pestana;
    ({ mapa: vistaMapa, tierras: vistaTierras, asedio: vistaAsedio, avisos: vistaAvisos, repeticiones: vistaRepeticiones, marcador: vistaMarcador, ayuda: vistaAyuda }[pestana] || vistaMapa)(v);
  }

  /* --- Quién es el dueño de un lugar, en palabras y en color --- */
  function duenoDe(lt) {
    const d = lt.dueno;
    if (d.jugador === YO) return { txt: "Tuyo", col: FACCIONES[ej.faccion].color, mio: true };
    if (d.tipo === "jugador") return { txt: `${esc(temp.jugadores[d.jugador] ? temp.jugadores[d.jugador].nombre : "Otro jugador")}`, col: FACCIONES[d.faccion].color };
    if (d.tipo === "maquina") return { txt: `Máquina de ${FACCIONES[d.faccion].corto}`, col: FACCIONES[d.faccion].color };
    return { txt: "Libre", col: "#8a8a8a" };
  }
  const horas = h => { const m = Math.max(1, Math.round(h * 60)); return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}` : `${m} min`; };

  /* --- Mapa --- */
  let mapaVista = { escala: 1 };
  function vistaMapa(v) {
    v.innerHTML = `<div class="cq-mapa-caja"><div class="cq-mapa-scroll"><canvas id="cqMapa" class="cq-mapa" aria-label="Mapa de la temporada"></canvas></div>
      <aside id="cqLugar" class="cq-lugar"></aside>
      <div class="cq-leyenda"><span><i class="cq-l-tuyo"></i>Tuyo</span><span><i class="cq-l-ataca"></i>Se puede asaltar</span><span><i class="cq-l-escudo"></i>Con escudo</span><span><i class="cq-l-aviso"></i>Le llega un ataque</span></div></div>`;
    dibujarMapa();
    pintarLugar();
  }
  function dibujarMapa() {
    const cv = $("cqMapa");
    if (!cv) return;
    const caja = cv.parentElement, w = Math.max(880, Math.min(caja.clientWidth || 900, 1180)), dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(w * dpr); cv.height = Math.round(w * dpr); cv.style.width = `${w}px`; cv.style.height = `${w}px`;
    const g = cv.getContext("2d"), K = (w * dpr) / mundo.ancho;
    mapaVista = { K, dpr };
    g.fillStyle = "#0c0a14"; g.fillRect(0, 0, cv.width, cv.height);
    // estrellas de la Fractura
    let a = 7; const rn = () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; };
    g.fillStyle = "rgba(160,150,210,.35)"; for (let i = 0; i < 380; i++) g.fillRect(rn() * cv.width, rn() * cv.height, 1.2 * dpr, 1.2 * dpr);
    const h = hora(), ataco = new Set(CQ.atacables(mundo, temp, { jugador: YO })), avisados = new Set(temp.avisos.map(x => x.lugar));
    // islas: una por provincia
    mundo.reinos.forEach(r => {
      const x = r.x * K, y = r.y * K, rad = (r.clase === "centro" ? 62 : 50) * K;
      g.fillStyle = "rgba(0,0,0,.45)"; g.beginPath(); g.ellipse(x, y + rad * 0.75, rad * 0.9, rad * 0.32, 0, 0, 7); g.fill();
      g.fillStyle = r.clase === "centro" ? "#4c3f66" : "#3e4a31"; g.beginPath(); g.ellipse(x, y, rad, rad * 0.86, 0, 0, 7); g.fill();
      g.strokeStyle = "rgba(0,0,0,.6)"; g.lineWidth = 2 * dpr; g.stroke();
    });
    // puentes y caminos
    const idx = {}; mundo.lugares.forEach(l => { idx[l.id] = l; });
    mundo.lugares.forEach(l => l.vecinos.forEach(vv => {
      if (l.id > vv.id) return;
      const o = idx[vv.id];
      g.strokeStyle = vv.mar ? "rgba(170,140,235,.55)" : "rgba(225,214,190,.35)"; g.lineWidth = (vv.mar ? 2 : 1) * dpr;
      g.beginPath(); g.moveTo(l.x * K, l.y * K); g.lineTo(o.x * K, o.y * K); g.stroke();
    }));
    // los lugares
    const R = { capital: 7, fortaleza: 6, ciudad: 5, aldea: 4, ruinas: 4, paraje: 3 };
    mundo.lugares.forEach(l => {
      const lt = temp.lugares[l.id], d = duenoDe(lt), x = l.x * K, y = l.y * K, r = (R[l.tipo] + (lt.fortaleza ? 1 : 0)) * dpr * 1.15;
      g.fillStyle = d.col;
      if (l.tipo === "capital" || l.tipo === "fortaleza" || lt.fortaleza) { g.fillRect(x - r, y - r, r * 2, r * 2); g.strokeStyle = "#0a0808"; g.lineWidth = 1.5 * dpr; g.strokeRect(x - r, y - r, r * 2, r * 2); }
      else { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = "#0a0808"; g.lineWidth = 1.5 * dpr; g.stroke(); }
      const aro = (col, ancho, extra) => { g.strokeStyle = col; g.lineWidth = ancho * dpr; g.beginPath(); g.arc(x, y, r + extra * dpr, 0, 7); g.stroke(); };
      if (d.mio) aro("#f2ead8", 1.6, 3);
      if (ataco.has(l.id) && !(lt.escudo > h) && !(lt.protegido > h)) aro("#e0705f", 1.6, 5);
      if (lt.escudo > h || lt.protegido > h) aro("#8fe3e6", 1.4, 7);
      if (avisados.has(l.id)) { g.fillStyle = "#ff5a3a"; g.font = `bold ${11 * dpr}px sans-serif`; g.textAlign = "center"; g.fillText("!", x, y - r - 5 * dpr); }
      if (l.id === lugarSel) aro("#ffd27a", 2.2, 9);
    });
    // el emblema de quien domina cada provincia (la facción con más lugares en ella)
    mundo.reinos.forEach(r => {
      const n = {}; r.lugares.forEach(id => { const f = temp.lugares[id].dueno.faccion; if (f) n[f] = (n[f] || 0) + 1; });
      const f = Object.keys(n).sort((a, b) => n[b] - n[a])[0];
      if (!f || n[f] * 2 < r.lugares.length) return;
      const im = emblemaImg(f), rad = (r.clase === "centro" ? 62 : 50) * K, e = 22 * dpr;
      if (im.complete && im.naturalWidth) { g.globalAlpha = 0.92; g.drawImage(im, r.x * K - rad * 0.72 - e / 2, r.y * K - rad * 0.72 - e / 2, e, e * 72 / 64); g.globalAlpha = 1; }
    });
    // nombres de las provincias
    g.font = `${Math.round(11 * dpr)}px Georgia, serif`; g.textAlign = "center"; g.fillStyle = "rgba(235,225,200,.85)";
    g.strokeStyle = "rgba(8,6,12,.9)"; g.lineWidth = 3 * dpr; g.lineJoin = "round";
    mundo.reinos.forEach(r => {
      const pj = r.hueco && r.lugares.every(id => temp.lugares[id].dueno.jugador === YO), t = pj ? ej.nombre : r.nombre, y = r.y * K + (r.clase === "centro" ? 66 : 54) * K + 4 * dpr;
      g.strokeText(t, r.x * K, y); g.fillText(t, r.x * K, y);
    });
  }
  document.addEventListener("click", ev => {
    const cv = ev.target.closest && ev.target.closest("#cqMapa");
    if (!cv) return;
    const rc = cv.getBoundingClientRect(), px = (ev.clientX - rc.left) * mapaVista.dpr, py = (ev.clientY - rc.top) * mapaVista.dpr;
    let mejor = null;
    mundo.lugares.forEach(l => { const d = Math.hypot(l.x * mapaVista.K - px, l.y * mapaVista.K - py); if (d < 16 * mapaVista.dpr && (!mejor || d < mejor.d)) mejor = { l, d }; });
    if (!mejor) return;
    lugarSel = mejor.l.id; dibujarMapa(); pintarLugar();
  });
  function resumenDefensas(d) {
    const l = [];
    if (d.muralla) l.push(`Muralla ${ROMANO[d.muralla]}`); if (d.puerta) l.push(`Puerta ${ROMANO[d.puerta]}`); if (d.torres) l.push(`${d.torres} torre${d.torres === 1 ? "" : "s"}`);
    ["foso", "puente", "rastrillo", "aceite", "levas", "atalaya", "arqueros", "poterna"].forEach(k => { if (d[k]) l.push(CQ.MEJORAS[k].nombre); });
    if (d.trampas) l.push(`${d.trampas} trampa${d.trampas === 1 ? "" : "s"}`);
    if ((d.rotas || []).length) l.push(`${d.rotas.length} tramo${d.rotas.length === 1 ? "" : "s"} roto${d.rotas.length === 1 ? "" : "s"}`);
    return l.length ? l.join(" · ") : "Sin defensas";
  }
  function pintarLugar() {
    const caja = $("cqLugar");
    if (!caja) return;
    if (!lugarSel) { caja.innerHTML = `<p class="fr-sub">Toca un lugar del mapa.</p>`; return; }
    const L = lugar(lugarSel), lt = temp.lugares[lugarSel], d = duenoDe(lt), h = hora();
    const T = CQ.TIPOS[lt.fortaleza ? "fortaleza" : L.tipo], razon = CQ.razonAsaltar(mundo, temp, YO, lugarSel, ahora());
    const aviso = temp.avisos.find(a => a.lugar === lugarSel);
    const facDueno = lt.dueno.faccion || (d.mio ? ej.faccion : null);
    const guarPanel = d.mio ? (lt.guarnicion || []).map(id => ej.soldados[id]).filter(Boolean) : [];
    caja.innerHTML = `<div class="cq-lugar-cab">${facDueno ? emblema(facDueno, 40, "cq-lugar-emblema") : `<span class="cq-lugar-libre" aria-hidden="true">⚑</span>`}<div><h3 class="fr-h3">${esc(L.nombre)}</h3>
      <p class="fr-sub">${esc(lt.fortaleza ? "Fortaleza" : T.nombre)} · ${esc(L.provincia)}</p></div></div>
      <p><span class="cq-dueno" style="--c:${d.col}">${d.txt}</span></p>
      <p class="fr-sub">${esc(resumenDefensas(lt.defensas))}</p>
      ${lt.escudo > h ? `<p class="fr-sub">Escudo: ${horas(lt.escudo - h)}</p>` : ""}${lt.protegido > h ? `<p class="fr-sub">Protegido: ${horas(lt.protegido - h)}</p>` : ""}
      ${aviso ? `<p class="cq-alerta">${esc(FACCIONES[aviso.faccion].corto)} llega en ${horas(aviso.llega - h)} · nivel ${aviso.nivel} · unas ${aviso.n} tropas</p>` : ""}
      ${d.mio ? `<p class="fr-sub">Guarnición: ${(lt.guarnicion || []).length} de ${CQ.capacidad(mundo, temp, lugarSel)} · ${esc(CONDUCTAS[lt.conducta])}</p>${guarPanel.length ? `<div class="cq-fila-ret">${guarPanel.map(s => retS(s, 34)).join("")}</div>` : ""}<button type="button" class="fr-btn" data-ir-tierra="${lugarSel}">Defender este lugar</button>`
        : `<button type="button" class="fr-btn fr-btn-principal" data-asaltar="${lugarSel}"${razon ? " disabled" : ""}>Asaltar</button>${razon ? `<p class="fr-sub">${esc(razon)}</p>` : ""}`}`;
    pintarRetratos(caja);
  }
  document.addEventListener("click", ev => {
    const t = ev.target.closest && ev.target.closest("[data-ir-tierra],[data-asaltar]");
    if (!t) return;
    if (t.dataset.irTierra) { pestana = "tierras"; lugarSel = t.dataset.irTierra; pintarPestanas(); pintarVista(); const el = document.querySelector(`[data-tierra="${lugarSel}"]`); if (el) el.scrollIntoView({ block: "center" }); return; }
    elegirContingente(t.dataset.asaltar);
  });

  /* --- Asaltar: elegir contingente y reserva, y a la página de la guerra --- */
  function elegirContingente(lugarId) {
    const r = CQ.razonAsaltar(mundo, temp, YO, lugarId, ahora());
    if (r) { aviso(r, true); return; }
    const L = lugar(lugarId), lista = disponibles().slice().sort((a, b) => b.victorias - a.victorias);
    if (lista.length < 2) { aviso("No tienes soldados disponibles.", true); return; }
    const elegidos = new Set(lista.slice(0, 12).map(s => s.id));
    // Cargas de asedio: se gastan al salir. Por defecto van contra fortalezas y capitales, no contra lo demás
    const tengo = k => CQ.nivelMejora(yo().asedio || {}, k), duro = ["fortaleza", "capital"].includes(temp.lugares[lugarId].fortaleza ? "fortaleza" : L.tipo);
    const llevar = new Set(duro ? CQ.CARGAS.filter(k => tengo(k) > 0) : []);
    const pintarD = () => {
      const orden = lista.filter(s => elegidos.has(s.id)), cargas = CQ.CARGAS.filter(k => tengo(k) > 0);
      const dd = temp.lugares[lugarId].dueno;
      $("cqDialogoCuerpo").innerHTML = `<div class="cq-dlg-cab">${emblema(ej.faccion, 44)}<span class="cq-dlg-contra">contra</span>${dd.faccion ? emblema(dd.faccion, 44) : ""}<h2 class="fr-h2">Asalto a ${esc(L.nombre)}</h2></div>
        <p class="fr-sub">${orden.length} de 12 · entran 8, el resto de refuerzo</p>
        <div class="cq-chips">${lista.map(s => { const i = orden.indexOf(s); return chipSoldado(s, elegidos.has(s.id), i >= 8 ? " · refuerzo" : "", i >= 8 ? " reserva" : ""); }).join("")}</div>
        ${cargas.length ? `<h4 class="cq-sub">Cargas</h4><div class="cq-chips">${cargas.map(k => `<button type="button" class="cq-chip${llevar.has(k) ? " sel" : ""}" data-carga="${k}">${esc(CQ.MEJORAS[k].nombre)}<small>tienes ${tengo(k)}${llevar.has(k) ? " · se gasta 1" : ""}</small></button>`).join("")}</div>` : ""}
        <div class="fr-fila"><button type="button" class="fr-btn fr-btn-principal" data-ir-asalto${orden.length ? "" : " disabled"}>Al asalto</button><button type="button" class="fr-btn" data-cerrar>Cancelar</button></div>`;
      pintarRetratos($("cqDialogoCuerpo"));
    };
    pintarD();
    const dlg = $("cqDialogo");
    dlg.onclick = ev => {
      const s0 = ev.target.closest("[data-sol]");
      if (s0) { if (elegidos.has(s0.dataset.sol)) elegidos.delete(s0.dataset.sol); else if (elegidos.size < 12) elegidos.add(s0.dataset.sol); pintarD(); return; }
      const c0 = ev.target.closest("[data-carga]");
      if (c0) { if (llevar.has(c0.dataset.carga)) llevar.delete(c0.dataset.carga); else llevar.add(c0.dataset.carga); pintarD(); return; }
      if (ev.target.closest("[data-cerrar]") || ev.target === dlg) { dlg.close(); return; }
      if (ev.target.closest("[data-ir-asalto]")) {
        if (enServidor) { lanzarServidor(); return; }
        const orden = lista.filter(s => elegidos.has(s.id)).map(s => C.clon(s));
        const lt = temp.lugares[lugarId], d = lt.dueno, h = hora();
        let defensor;
        if (d.tipo === "jugador") defensor = { nombre: temp.jugadores[d.jugador].nombre, faccion: d.faccion, soldados: [] };
        else { const fac = d.faccion || Object.keys(FACCIONES)[(lugarId.length * 7) % 13]; const T = CQ.TIPOS[L.tipo]; defensor = { nombre: d.tipo === "maquina" ? `Guarnición de ${FACCIONES[fac].corto}` : `Gentes de ${L.nombre}`, faccion: fac, soldados: CQ.soldadosMaquina(S, fac, Math.max(3, Math.round(T.guarnicion * (d.tipo === "maquina" ? 0.8 : 0.6))), d.tipo === "maquina" ? 2 : 1, (h * 131 + lugarId.length) >>> 0) }; }
        const cfg = { semilla: ((Date.now() % 2147483646) + 1), lugar: { id: L.id, nombre: L.nombre, tipo: lt.fortaleza ? "fortaleza" : L.tipo, terreno: L.terreno, defensas: lt.defensas, conducta: lt.conducta || "muralla" },
          atacante: { nombre: ej.nombre, faccion: ej.faccion, humano: true, soldados: orden.slice(0, 8), reserva: orden.slice(8), asedio: CQ.asedioParaAsalto(temp, YO, Array.from(llevar)) }, defensor };
        try { sessionStorage.setItem("conquistaAsalto", JSON.stringify({ faccion: ej.faccion, lugar: lugarId, cfg })); } catch (e) { aviso("Este navegador no deja preparar el asalto.", true); return; }
        yo().asaltosHoy = (yo().asaltosHoy || 0) + 1;     // se cuenta al salir: abandonar no lo devuelve
        guardarTemp();
        location.href = `fractura-guerra.html?f=${encodeURIComponent(ej.faccion)}&conquista=1`;
      }
    };
    // Con servidor: él comprueba, cuenta el asalto, gasta las cargas y da la guarnición si el lugar es de otro jugador
    async function lanzarServidor() {
      const btn = dlg.querySelector("[data-ir-asalto]"); if (btn) btn.disabled = true;
      let r;
      try { r = await api("/asalto/empezar", { lugar: lugarId, llevar: Array.from(llevar) }); }
      catch (e) { aviso(e.message, true); if (btn) btn.disabled = false; return; }
      const orden = lista.filter(s => elegidos.has(s.id)).map(s => C.clon(s)), lt = temp.lugares[lugarId], d = lt.dueno, h = hora();
      let defensor = r.defensor;
      if (!defensor) { const fac = d.faccion || Object.keys(FACCIONES)[(lugarId.length * 7) % 13]; const T = CQ.TIPOS[L.tipo]; defensor = { nombre: d.tipo === "maquina" ? `Guarnición de ${FACCIONES[fac].corto}` : `Gentes de ${L.nombre}`, faccion: fac, soldados: CQ.soldadosMaquina(S, fac, Math.max(3, Math.round(T.guarnicion * (d.tipo === "maquina" ? 0.8 : 0.6))), d.tipo === "maquina" ? 2 : 1, (h * 131 + lugarId.length) >>> 0) }; }
      const cfg = { semilla: ((Date.now() % 2147483646) + 1), lugar: { id: L.id, nombre: L.nombre, tipo: lt.fortaleza ? "fortaleza" : L.tipo, terreno: L.terreno, defensas: lt.defensas, conducta: lt.conducta || "muralla" },
        atacante: { nombre: ej.nombre, faccion: ej.faccion, humano: true, soldados: orden.slice(0, 8), reserva: orden.slice(8), asedio: r.asedio }, defensor };
      try { sessionStorage.setItem("conquistaAsalto", JSON.stringify({ faccion: ej.faccion, lugar: lugarId, cfg })); } catch (e) { aviso("Este navegador no deja preparar el asalto.", true); return; }
      escribir("conquistaAsaltoId", r.asaltoId);
      location.href = `fractura-guerra.html?f=${encodeURIComponent(ej.faccion)}&conquista=1`;
    }
    if (!dlg.open) dlg.showModal();
  }

  /* --- Mis tierras: guarnición, conducta y mejoras de cada lugar --- */
  function botonMejora(k, lugarId) {
    const M = CQ.MEJORAS[k], d = M.lado === "defensa" ? temp.lugares[lugarId].defensas : (yo().asedio || {});
    const n = CQ.nivelMejora(d, k), max = M.max || 1, r = CQ.razonMejora(temp, YO, k, lugarId);
    const al = n >= max, coste = al ? null : CQ.costeMejora(temp, YO, k, lugarId);
    return `<button type="button" class="cq-mejora${al ? " hecha" : ""}" data-mejora="${k}" data-lugar="${lugarId || ""}"${r ? " disabled" : ""} title="${esc(M.texto)}${r && !al ? ` · ${esc(r)}` : ""}">
      <b>${esc(M.nombre)}${max > 1 ? ` ${n}/${max}` : al ? " ✓" : ""}</b><small>${esc(M.texto)}</small>${al ? "" : `<em>✦ ${coste}</em>`}</button>`;
  }
  function vistaTierras(v) {
    const mios = misLugares();
    if (!mios.length) { v.innerHTML = `<p class="fr-vacio">No te queda ningún lugar. Puedes seguir asaltando desde la provincia de tu facción.</p>`; return; }
    const h = hora();
    v.innerHTML = mios.sort((a, b) => (temp.lugares[b.id].fortaleza ? 1 : 0) - (temp.lugares[a.id].fortaleza ? 1 : 0)).map(L => {
      const lt = temp.lugares[L.id], cap = CQ.capacidad(mundo, temp, L.id), aviso = temp.avisos.find(a => a.lugar === L.id);
      const guar = (lt.guarnicion || []).map(id => ej.soldados[id]).filter(Boolean);
      return `<article class="cq-tierra${L.id === lugarSel ? " sel" : ""}" data-tierra="${L.id}">
        ${emblema(ej.faccion, 64, "cq-tierra-marca")}<header><h3 class="fr-h3">${esc(L.nombre)}</h3><span class="fr-sub">${esc(lt.fortaleza ? "Tu fortaleza" : CQ.TIPOS[L.tipo].nombre)} · ${esc(resumenDefensas(lt.defensas))}${lt.escudo > h ? ` · escudo ${horas(lt.escudo - h)}` : ""}</span></header>
        ${aviso ? `<p class="cq-alerta">${esc(FACCIONES[aviso.faccion].corto)} llega en ${horas(aviso.llega - h)} · nivel ${aviso.nivel} · unas ${aviso.n} tropas</p>` : ""}
        <div class="cq-fila"><h4>Guarnición ${guar.length}/${cap}</h4><div class="cq-chips">${guar.map(s => `<span class="cq-chip cq-chip-ret sel">${retS(s, 40)}<span>${esc(s.nombre)} ${esc(s.casa)}<small>${esc(D.tropa(ej.faccion, s.clase).nombre)}${C.convaleciente(ej, s) ? " · herido" : s.estado === "caido" ? " · caído" : ""}</small></span></span>`).join("") || `<span class="fr-sub">Nadie${lt.defensas.levas ? " · defiende la milicia" : ""}</span>`}</div>
          <button type="button" class="fr-btn fr-btn-chico" data-guarnicion="${L.id}">Cambiar</button></div>
        <div class="cq-fila"><h4>Conducta</h4><div class="cq-conductas">${Object.keys(CONDUCTAS).map(k => `<button type="button" class="cq-cond${lt.conducta === k ? " sel" : ""}" data-conducta="${k}" data-lugar="${L.id}">${esc(CONDUCTAS[k])}</button>`).join("")}</div></div>
        <div class="cq-fila"><h4>Mejoras</h4><div class="cq-mejoras">${Object.keys(CQ.MEJORAS).filter(k => CQ.MEJORAS[k].lado === "defensa").map(k => botonMejora(k, L.id)).join("")}</div></div>
      </article>`;
    }).join("");
    pintarRetratos(v);
  }
  document.addEventListener("click", async ev => {
    const t = ev.target.closest && ev.target.closest("[data-mejora],[data-conducta],[data-guarnicion],[data-fijar],[data-borrar-rep]");
    if (!t) return;
    if (t.dataset.mejora && enServidor) {
      try { await api("/mejora", { k: t.dataset.mejora, lugar: t.dataset.lugar || null }); pintarHero(); } catch (e) { aviso(e.message, true); }
      pintarVista(); return;
    }
    if (t.dataset.conducta && enServidor) {
      try { await api("/conducta", { lugar: t.dataset.lugar, conducta: t.dataset.conducta }); } catch (e) { aviso(e.message, true); }
      pintarVista(); return;
    }
    if ((t.dataset.fijar || t.dataset.borrarRep) && enServidor) {
      const id = t.dataset.fijar || t.dataset.borrarRep, rp = (repsServidor || []).find(r => r.id === id);
      try { await api("/repeticion/marca", { id, marca: t.dataset.borrarRep ? "oculta" : rp && rp.fija ? null : "fija" }); } catch (e) { aviso(e.message, true); }
      repsServidor = null; pintarVista(); return;
    }
    if (t.dataset.mejora) {
      const r = CQ.comprarMejora(temp, YO, t.dataset.mejora, t.dataset.lugar || null);
      if (r) aviso(r, true); else { guardarTemp(); pintarHero(); }
      pintarVista(); return;
    }
    if (t.dataset.conducta) { temp.lugares[t.dataset.lugar].conducta = t.dataset.conducta; guardarTemp(); pintarVista(); return; }
    if (t.dataset.guarnicion) { elegirGuarnicion(t.dataset.guarnicion); return; }
    if (t.dataset.fijar) {
      const l = repeticiones(), rp = l.find(r => r.id === t.dataset.fijar);
      if (rp) { if (!rp.fija && l.filter(r => r.fija).length >= MAX_FIJAS) { aviso(`Solo se pueden fijar ${MAX_FIJAS}.`, true); return; } rp.fija = !rp.fija; escribir(CLAVE_REP, l); }
      pintarVista(); return;
    }
    if (t.dataset.borrarRep) { escribir(CLAVE_REP, repeticiones().filter(r => r.id !== t.dataset.borrarRep)); pintarVista(); }
  });
  function elegirGuarnicion(lugarId) {
    const L = lugar(lugarId), lt = temp.lugares[lugarId], cap = CQ.capacidad(mundo, temp, lugarId);
    const otra = {}; Object.values(temp.lugares).forEach(o => { if (o.id !== lugarId && o.dueno.jugador === YO) (o.guarnicion || []).forEach(id => { otra[id] = lugar(o.id).nombre; }); });
    const lista = C.enFila(ej).slice().sort((a, b) => b.victorias - a.victorias), elegidos = new Set(lt.guarnicion || []);
    const pintarD = () => {
      $("cqDialogoCuerpo").innerHTML = `<div class="cq-dlg-cab">${emblema(ej.faccion, 44)}<h2 class="fr-h2">Guarnición de ${esc(L.nombre)}</h2></div><p class="fr-sub">${elegidos.size} de ${cap}</p>
        <div class="cq-chips">${lista.map(s => chipSoldado(s, elegidos.has(s.id), otra[s.id] ? ` · en ${esc(otra[s.id])}` : "")).join("")}</div>
        <div class="fr-fila"><button type="button" class="fr-btn fr-btn-principal" data-ok>Guardar</button><button type="button" class="fr-btn" data-cerrar>Cancelar</button></div>`;
      pintarRetratos($("cqDialogoCuerpo"));
    };
    pintarD();
    const dlg = $("cqDialogo");
    dlg.onclick = ev => {
      const s0 = ev.target.closest("[data-sol]");
      if (s0) { if (elegidos.has(s0.dataset.sol)) elegidos.delete(s0.dataset.sol); else if (elegidos.size < cap) elegidos.add(s0.dataset.sol); pintarD(); return; }
      if (ev.target.closest("[data-cerrar]") || ev.target === dlg) { dlg.close(); return; }
      if (ev.target.closest("[data-ok]") && enServidor) {
        const ids = Array.from(elegidos);
        api("/guarnicion", { lugar: lugarId, ids, soldados: ids.map(id => ej.soldados[id]).filter(Boolean).map(s => C.clon(s)) }).then(() => { dlg.close(); pintarVista(); }, e => aviso(e.message, true));
        return;
      }
      if (ev.target.closest("[data-ok]")) { const r = CQ.ponerGuarnicion(mundo, temp, YO, lugarId, Array.from(elegidos)); if (r) aviso(r, true); guardarTemp(); dlg.close(); pintarVista(); }
    };
    if (!dlg.open) dlg.showModal();
  }

  /* --- Asedio: mejoras de la cuenta para atacar --- */
  function vistaAsedio(v) {
    const j = yo();
    v.innerHTML = `<p class="fr-sub">Gloria: ✦ ${j.gloria || 0} · Asaltos hoy: ${j.asaltosHoy || 0} de ${CQ.ASALTOS_DIA} · Refuerzos: cada ${j.asedio && j.asedio.refuerzosRapidos ? 2 : 3} rondas.</p>
      <div class="cq-mejoras cq-mejoras-grandes">${Object.keys(CQ.MEJORAS).filter(k => CQ.MEJORAS[k].lado === "asedio").map(k => botonMejora(k, null)).join("")}</div>`;
  }

  /* --- Avisos --- */
  function vistaAvisos(v) {
    const h = hora();
    const mios = temp.avisos.filter(a => temp.lugares[a.lugar].dueno.jugador === YO).sort((a, b) => a.llega - b.llega);
    const reg = (temp.registro || []).filter(r => !r.jugador || r.jugador === YO).slice().reverse();
    v.innerHTML = `<h3 class="fr-h3">Ataques en camino</h3>
      ${mios.length ? `<ul class="cq-avisos">${mios.map(a => `<li>${emblema(a.faccion, 30)}<b>${esc(lugar(a.lugar).nombre)}</b> · ${esc(FACCIONES[a.faccion].corto)} · nivel ${a.nivel} · unas ${a.n} tropas<span>llega en ${horas(a.llega - h)}</span><button type="button" class="fr-btn fr-btn-chico" data-ir-tierra="${a.lugar}">Preparar</button></li>`).join("")}</ul>` : `<p class="fr-sub">Nadie viene a por tus tierras.</p>`}
      <h3 class="fr-h3">Lo que ha pasado</h3>
      ${reg.length ? `<ul class="cq-registro">${reg.map(r => `<li class="${r.gano === true ? "bien" : r.gano === false ? "mal" : ""}">${esc(r.texto)}</li>`).join("")}</ul>` : `<p class="fr-sub">Aún nada.</p>`}`;
  }

  /* --- Repeticiones --- */
  let repsServidor = null;
  document.addEventListener("click", async ev => {
    const b = ev.target.closest && ev.target.closest("[data-ver-rep]");
    if (!b) return;
    b.disabled = true;
    try {
      const rp = await api(`/repeticion?id=${encodeURIComponent(b.dataset.verRep)}`);
      guardarRepeticion(Object.assign(rp, { faccion: ej.faccion }));      // el visor de fractura-guerra.html la lee de aquí
      location.href = `fractura-guerra.html?f=${encodeURIComponent(ej.faccion)}&repeticion=${encodeURIComponent(rp.id)}`;
    } catch (e) { aviso(e.message, true); b.disabled = false; }
  });
  function vistaRepeticiones(v) {
    if (enServidor && !repsServidor) {
      v.innerHTML = `<p class="fr-sub">Cargando…</p>`;
      api("/repeticiones").then(r => { repsServidor = r.repeticiones; if (pestana === "repeticiones") pintarVista(); }, e => { v.innerHTML = `<p class="fr-vacio">${esc(e.message)}</p>`; });
      return;
    }
    const l = enServidor ? repsServidor.map(r => Object.assign({ faccion: ej.faccion }, r)) : repeticiones().filter(r => r.faccion === ej.faccion);
    v.innerHTML = (l.length ? `<ul class="cq-reps">${l.map(r => `<li class="${r.gano ? "bien" : "mal"}">
      <b>${esc(r.nombre)}</b><span>${r.lado === "ataque" ? "Asalto" : "Defensa"} · ${r.gano ? "ganado" : "perdido"} · ${new Date(r.fecha).toLocaleString("es", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
      ${enServidor ? `<button type="button" class="fr-btn fr-btn-chico" data-ver-rep="${r.id}">Ver</button>` : `<a class="fr-btn fr-btn-chico" href="fractura-guerra.html?f=${encodeURIComponent(r.faccion)}&repeticion=${encodeURIComponent(r.id)}">Ver</a>`}
      <button type="button" class="fr-btn fr-btn-chico" data-fijar="${r.id}">${r.fija ? "Soltar" : "Fijar"}</button>
      <button type="button" class="fr-btn fr-btn-chico" data-borrar-rep="${r.id}">Borrar</button></li>`).join("")}</ul>` : `<p class="fr-vacio">Aún no hay repeticiones.</p>`);
  }

  /* --- Marcador --- */
  function vistaMarcador(v) {
    const m = CQ.marcador(mundo, temp), filas = Object.keys(FACCIONES).map(f => ({ f, p: m[f] || 0 })).sort((a, b) => b.p - a.p), max = Math.max(1, ...filas.map(x => x.p));
    const lugaresDe = f => mundo.lugares.filter(l => temp.lugares[l.id].dueno.faccion === f).length;
    v.innerHTML = `<h3 class="fr-h3">Facciones</h3><ol class="cq-marcador">${filas.map((x, i) => `<li class="${x.f === ej.faccion ? "tuya" : ""}" style="--c:${FACCIONES[x.f].color}"><span>${emblema(x.f, 26)}${i + 1}. ${esc(FACCIONES[x.f].corto)}</span><i style="width:${Math.round((x.p / max) * 100)}%"></i><b>${x.p}</b><small>${lugaresDe(x.f)} lugares</small></li>`).join("")}</ol>
`;
  }

  /* --- Cómo se juega --- */
  function vistaAyuda(v) {
    v.innerHTML = `<div class="cq-ayuda">
      <h3 class="fr-h3">Conquista</h3>
      <ul>
        <li><strong>La temporada.</strong> Dura ${temp.dias} días. Cada facción y cada jugador empiezan con una provincia igual. Gana la facción con más puntos al final.</li>
        <li><strong>Asaltar.</strong> Solo se ataca un lugar vecino de uno tuyo, ${CQ.ASALTOS_DIA} veces al día. Entran 8 soldados y el resto espera como refuerzos, que llegan cada pocas rondas. Gana quien acaba su turno en el torreón; el defensor gana si aguanta 12 rondas.</li>
        <li><strong>Defender.</strong> Cada lugar tiene su guarnición, su conducta y sus mejoras. Si alguien te asalta, la máquina defiende por ti con lo que dejaste.</li>
        <li><strong>La máquina.</strong> Ataca con aviso: sabrás quién viene, con qué fuerza y cuándo llega.</li>
        <li><strong>Escudos.</strong> Un lugar que aguanta un asalto queda protegido unas horas. Uno recién tomado, también.</li>
        <li><strong>Gloria.</strong> Cada día suma lo que valen tus lugares, más lo que ganes en asaltos y defensas. Con ella se pagan las mejoras.</li>
        <li><strong>Cargas.</strong> Catapulta, zapadores e infiltrado se gastan: cada asalto que los lleva usa uno. Lo demás del asedio es para siempre.</li>
        <li><strong>La máquina se refuerza.</strong> Con los días mejora las defensas de sus capitales, fortalezas y ciudades. Lo pierde si el lugar cambia de manos.</li>
        <li><strong>Puente y puerta.</strong> Con puente levadizo, la puerta no se puede golpear desde fuera: hay que entrar por otro lado y bajarlo desde dentro.</li>
        <li><strong>Edificios del patio.</strong> Se toman acabando el turno en ellos sin enemigos dentro. Cuartel: el defensor saca reclutas mientras lo tenga. Almacén: sin él no hay aceite. Herrería y establos: +1 de ataque y +1 de movimiento a quien se los arrebata. Capilla: cura a los suyos.</li>
        <li><strong>Tus soldados.</strong> Son los del Cuartel. Lo que ganan y lo que pierden aquí se queda, también las muertes.</li>
      </ul></div>`;
  }

  window.addEventListener("resize", () => { if (pestana === "mapa" && $("cqMapa")) dibujarMapa(); });
  arrancar().catch(e => { console.error(e); aviso("No se pudo abrir Conquista.", true); });
})();
