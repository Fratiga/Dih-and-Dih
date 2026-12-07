/* =============================================================================
   HISTORIA DEL MUNDO (historia.html): la cronología global.

   Un solo eje temporal compartido y varias filas: arriba el Mundo y debajo los territorios (continentes > regiones > reinos > lugares),
   plegables. Cada acontecimiento es una sola entrada aunque aparezca en varias filas; al señalarlo, una línea une sus marcas.

   Escala: lineal por tramos. Cada era es un tramo que se puede plegar (queda en una columna estrecha con el número de
   acontecimientos) para que las épocas largas y vacías no ocupen la pantalla. El zoom cambia la densidad:
     lejos     eras y solo los grandes acontecimientos con nombre
     medio     períodos y acontecimientos relevantes
     cerca     todos, con fecha
   Lo que no cabe en una fila no se monta encima: se agrupa en un «+N» que acerca la vista al pulsarlo.

   Nada de lo que hay aquí decide qué es secreto: los datos ya llegan filtrados del servidor (js/historia-datos.js).
============================================================================= */
(function () {
  "use strict";
  const D = window.HistoriaDatos;
  const raiz = document.getElementById("histRaiz");
  if (!raiz || !D) return;

  const PLEGADA = 34;          // ancho en px de una era plegada
  const ADMIN = typeof esAdmin === "function" && esAdmin();
  const params = new URLSearchParams(location.search);
  const EJEMPLO = ADMIN && params.has("ejemplo");

  const st = {
    modelo: null, vista: ADMIN ? "director" : "jugador", error: null,
    foco: "mundo", abiertos: new Set(), comparar: [],
    cats: new Set(D.CATEGORIAS.map(c => c.id)), impMin: 1, busca: "",
    k: 1, u0: 0, kFit: 1, factores: {}, dominio: [0, 100], segs: [], pre: [], W: 800,
    sel: null, hover: null, pila: [], animando: null
  };

  /* ======================= utilidades ======================= */
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const icono = (cat, clase) => `<svg class="${clase || "hc-ico"}" viewBox="0 0 16 16" aria-hidden="true"><use href="#hc-i-${cat}"/></svg>`;
  const entradas = () => (typeof ALL_ENTRIES !== "undefined" ? ALL_ENTRIES : []);
  const entrada = id => entradas().find(e => e.id === id);
  const visible = en => !!en && (typeof entryEsVisible !== "function" || entryEsVisible(en));

  function spriteIconos() {
    if (document.getElementById("hcIconos")) return;
    const d = document.createElement("div");
    d.innerHTML = `<svg id="hcIconos" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${D.CATEGORIAS.map(c =>
      `<symbol id="hc-i-${c.id}" viewBox="0 0 16 16"><path d="${c.icono}" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></symbol>`).join("")}
      <symbol id="hc-i-mundo" viewBox="0 0 16 16"><g fill="none" stroke="currentColor" stroke-width="1.2"><circle cx="8" cy="8" r="6.2"/><path d="M1.8 8h12.4M8 1.8c-2.4 2.6-2.4 9.8 0 12.4M8 1.8c2.4 2.6 2.4 9.8 0 12.4"/></g></symbol>
      <symbol id="hc-i-flecha" viewBox="0 0 16 16"><path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></symbol>
      </defs></svg>`;
    document.body.appendChild(d.firstChild);
  }

  /* ======================= esqueleto ======================= */
  function montar() {
    spriteIconos();
    raiz.innerHTML = `
      <div class="hc">
        <div class="hc-barra">
          <nav class="hc-migas" id="hcMigas" aria-label="Perspectiva geográfica"></nav>
          <div class="hc-mandos">
            <div class="hc-desp" data-desp="epocas"><button type="button" class="hc-boton" aria-expanded="false">Épocas</button><div class="hc-panel" id="hcPanelEpocas"></div></div>
            <div class="hc-desp" data-desp="territorios"><button type="button" class="hc-boton" aria-expanded="false">Territorios</button><div class="hc-panel" id="hcPanelTerr"></div></div>
            <div class="hc-desp" data-desp="filtros"><button type="button" class="hc-boton" aria-expanded="false">Filtros<span class="hc-cuenta" id="hcCuentaFiltros"></span></button><div class="hc-panel hc-panel-ancho" id="hcPanelFiltros"></div></div>
            ${ADMIN ? `<div class="hc-desp" data-desp="vista"><button type="button" class="hc-boton hc-boton-dj" aria-expanded="false" id="hcVistaBoton">Director</button><div class="hc-panel" id="hcPanelVista"></div></div>
              <button type="button" class="hc-boton hc-boton-dj" id="hcEditar">Editar</button>` : ""}
          </div>
        </div>
        ${EJEMPLO ? `<p class="hc-aviso">Datos de ejemplo inventados para ver el diseño. No son del mundo ni se guardan. <a href="historia.html">Salir del ejemplo</a></p>` : ""}
        <div class="hc-panorama" id="hcPanorama" aria-hidden="true">
          <button type="button" class="hc-mover" data-mover="-1" title="Retroceder (←)"><svg viewBox="0 0 16 16" style="transform:scaleX(-1)"><use href="#hc-i-flecha"/></svg></button>
          <div class="hc-pano-pista" id="hcPanoPista"></div>
          <button type="button" class="hc-mover" data-mover="1" title="Avanzar (→)"><svg viewBox="0 0 16 16"><use href="#hc-i-flecha"/></svg></button>
        </div>
        <div class="hc-marco" id="hcMarco">
          <div class="hc-regla">
            <div class="hc-etq hc-etq-regla">
              <span id="hcNivel"></span>
              <div class="hc-zoom">
                <button type="button" data-zoom="-1" title="Alejar (−)">−</button>
                <button type="button" data-zoom="0" title="Ver toda la historia (Inicio)">Todo</button>
                <button type="button" data-zoom="1" title="Acercar (+)">+</button>
              </div>
            </div>
            <div class="hc-pista" id="hcRegla"></div>
          </div>
          <div class="hc-filas" id="hcFilas"></div>
        </div>
        <p class="hc-ayuda">Rueda para acercar o alejar · arrastra para moverte · pulsa un acontecimiento para abrir su ficha</p>
        <section class="hc-sinfecha" id="hcSinFecha" hidden></section>
        <aside class="hc-ficha" id="hcFicha" aria-hidden="true" tabindex="-1"></aside>
      </div>`;
    enlazar();
  }

  /* ======================= carga ======================= */
  async function cargar() {
    st.error = null;
    pintarCargando();
    try {
      if (EJEMPLO) {
        await cargarScript("docs/pruebas-web/historia-ejemplo.js");
        st.modelo = D.construir(window.HISTORIA_EJEMPLO || {}, st.vista === "director");
        if (st.vista !== "director") filtrarEjemplo(st.vista);
      } else if (st.vista === "director") st.modelo = await D.cargarDirector();
      else st.modelo = await D.cargarPublica(st.vista === "jugador" ? null : st.vista);
    } catch (e) {
      console.warn("Historia:", e);
      st.error = e;
      st.modelo = D.construir({}, false);
    }
    prepararModelo();
    prepararEscala();
    ajustarTodo(false);
    pintarTodo();
    const h = location.hash.match(/ev=([\w-]+)/);
    if (h && st.modelo.eventoPorId[h[1]]) abrirFicha(h[1], true, null);
  }

  function cargarScript(src) {
    return new Promise((res, rej) => {
      if (window.HISTORIA_EJEMPLO) return res();
      const s = document.createElement("script");
      s.src = src + "?v=20271307"; s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
  }

  // En el ejemplo no hay servidor: se imita lo que haría historia_publica() para poder ver la vista de jugador
  function filtrarEjemplo(como) {
    const d = window.HISTORIA_EJEMPLO || {};
    const lados = como === "A" || como === "B" ? [como] : como === "visitante" ? [] : ["A", "B"];
    const ve = x => x.estado !== "privado" && ((x.lados || ["A", "B"]).length === 2 || (x.lados || []).some(l => lados.includes(l)));
    const eventos = (d.eventos || []).filter(ve).map(v => Object.assign({}, v, { revelaciones: (v.revelaciones || []).filter(r => r.estado === "publico" && ve(Object.assign({}, r, { estado: "publico" }))) }));
    st.modelo = D.construir({ epocas: (d.epocas || []).filter(ve), territorios: (d.territorios || []).filter(ve), eventos }, false);
  }

  /* Índices: para cada acontecimiento, sus nodos (territorios que existen) y todos sus antepasados; para cada nodo, sus acontecimientos */
  function prepararModelo() {
    const m = st.modelo, N = m.nodos;
    m.propios = {}; m.todos = {};
    const add = (map, k, e) => (map[k] = map[k] || []).push(e);
    m.eventos.forEach(e => {
      let nodos = e.territorios.filter(t => N[t]);
      if (!nodos.length) nodos = ["mundo"];
      e._nodos = new Set(nodos);
      const anc = new Set();
      nodos.forEach(n => { anc.add(n); D.ancestros(N, n).forEach(a => anc.add(a)); });
      e._anc = anc;
      nodos.forEach(n => add(m.propios, n, e));
      anc.forEach(n => add(m.todos, n, e));
      const ep = e.epoca && m.epocaPorId[e.epoca];
      const era = eraDeAnio(e.fecha.inicio) || (ep && (ep.padre ? m.epocaPorId[ep.padre] : ep));
      e._color = (ep && ep.padre ? ep.color : null) || (era && era.color) || "var(--accent)";
      e._busca = `${e.nombre} ${e.resumen}`.toLowerCase();
    });
    // Un territorio con algún acontecimiento debajo tiene fila; los demás no aparecen
    m.conEventos = new Set(Object.keys(m.todos));
    Object.values(m.todos).forEach(l => l.sort((a, b) => b.importancia - a.importancia || (a.fecha.inicio ?? Infinity) - (b.fecha.inicio ?? Infinity)));
    Object.values(m.propios).forEach(l => l.sort((a, b) => b.importancia - a.importancia || (a.fecha.inicio ?? Infinity) - (b.fecha.inicio ?? Infinity)));
    if (st.foco !== "mundo" && !m.conEventos.has(st.foco)) st.foco = "mundo";
    st.comparar = st.comparar.filter(id => m.conEventos.has(id));
  }
  function eraDeAnio(y) {
    if (y === null || y === undefined || !st.modelo) return null;
    return st.modelo.epocas.find(e => !e.padre && e.inicio !== null && y >= e.inicio && y <= (e.fin ?? Infinity)) || null;
  }

  /* ======================= escala por tramos ======================= */
  function prepararEscala() {
    const m = st.modelo;
    const eras = m.epocas.filter(e => !e.padre && e.inicio !== null).sort((a, b) => a.inicio - b.inicio);
    let lo = Infinity, hi = -Infinity;
    eras.forEach(e => { lo = Math.min(lo, e.inicio); hi = Math.max(hi, e.fin ?? e.inicio); });
    m.epocas.filter(e => e.padre && e.inicio !== null).forEach(e => { lo = Math.min(lo, e.inicio); hi = Math.max(hi, e.fin ?? e.inicio); });
    m.eventos.forEach(e => { const f = e.fecha; if (f.inicio === null) return; lo = Math.min(lo, f.inicio - f.margen); hi = Math.max(hi, (f.fin ?? f.inicio) + f.margen); });
    if (m.presente !== null) hi = Math.max(hi, m.presente);
    if (!isFinite(lo)) { lo = 0; hi = 100; }
    if (hi - lo < 10) { const c = (lo + hi) / 2; lo = c - 5; hi = c + 5; }
    const pad = Math.max(1, (hi - lo) * 0.025);
    lo -= pad; hi += pad;
    st.dominio = [lo, hi];
    st.presente = m.presente ?? hi;
    const segs = [];
    let cur = lo;
    eras.forEach(era => {
      const a = Math.max(era.inicio, cur), b = Math.min(hi, Math.max(a, era.fin ?? hi));
      if (a > cur) segs.push({ a: cur, b: a, era: null });
      if (b > a) segs.push({ a, b, era });
      cur = Math.max(cur, b);
    });
    if (cur < hi) segs.push({ a: cur, b: hi, era: null });
    st.segs = segs;
    segs.forEach(s => { if (s.era && st.factores[s.era.id] === undefined) st.factores[s.era.id] = 1; });
    recalcular();
  }
  function anchoSeg(s) { return s.era ? lerp(PLEGADA, (s.b - s.a) * st.k, st.factores[s.era.id]) : (s.b - s.a) * st.k; }
  function recalcular() {
    let acc = 0;
    st.pre = st.segs.map(s => { const p = acc; acc += anchoSeg(s); return p; });
    st.total = acc;
  }
  function X(y) {
    const S = st.segs;
    if (!S.length) return 0;
    if (y <= S[0].a) return (y - S[0].a) * st.k;
    for (let i = 0; i < S.length; i++) {
      const s = S[i];
      if (y <= s.b) return st.pre[i] + (y - s.a) / (s.b - s.a) * anchoSeg(s);
    }
    const u = S[S.length - 1];
    return st.total + (y - u.b) * st.k;
  }
  function anioEn(x) {
    const S = st.segs;
    if (!S.length) return 0;
    if (x <= 0) return S[0].a + x / st.k;
    for (let i = 0; i < S.length; i++) {
      const w = anchoSeg(S[i]);
      if (x <= st.pre[i] + w) return S[i].a + (x - st.pre[i]) / (w || 1) * (S[i].b - S[i].a);
    }
    return S[S.length - 1].b + (x - st.total) / st.k;
  }
  const sx = y => X(y) - st.u0;
  const plegada = era => era && st.factores[era.id] < 0.5;

  function medir() {
    const p = document.getElementById("hcRegla");
    st.W = Math.max(200, p ? p.clientWidth : 800);
  }
  function kParaTodo() {
    let plegadas = 0, anios = 0;
    st.segs.forEach(s => { if (s.era && st.factores[s.era.id] < 0.5) plegadas += PLEGADA; else anios += s.b - s.a; });
    return Math.max(1e-6, (st.W - plegadas) / Math.max(1e-6, anios));
  }
  function limitarU0() {
    const margen = st.W * 0.35;
    st.u0 = clamp(st.u0, -margen, Math.max(-margen, st.total - st.W + margen));
  }
  function ajustarTodo(animar) {
    medir();
    st.kFit = Math.max(1e-6, st.W / (st.dominio[1] - st.dominio[0]));
    const k = kParaTodo();
    if (animar) return volar(k, null, 0);
    st.k = k; recalcular(); st.u0 = 0; limitarU0();
  }
  const kMax = () => Math.max(st.kFit * 400, 600);
  function zoom(f, cx) {
    if (cx === undefined) cx = st.W / 2;
    const y = anioEn(cx + st.u0);
    st.k = clamp(st.k * f, st.kFit * 0.6, kMax());
    recalcular();
    st.u0 = X(y) - cx; limitarU0();
    pedir();
  }
  // Viaje suave a un zoom k centrado en el año yc (o, con yc null, en x = u0 objetivo)
  function volar(kObj, yc, u0Obj) {
    const k0 = st.k, yc0 = anioEn(st.u0 + st.W / 2), t0 = performance.now(), dur = 520;
    kObj = clamp(kObj, st.kFit * 0.6, kMax());
    const id = {};
    st.animando = id;
    const paso = ahora => {
      if (st.animando !== id) return;
      const t = Math.min(1, (ahora - t0) / dur), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      st.k = Math.exp(lerp(Math.log(k0), Math.log(kObj), e));
      recalcular();
      if (yc !== null) st.u0 = X(lerp(yc0, yc, e)) - st.W / 2;
      else st.u0 = lerp(X(yc0) - st.W / 2, u0Obj, e);
      limitarU0();
      pintarVista();
      if (t < 1) requestAnimationFrame(paso); else st.animando = null;
    };
    requestAnimationFrame(paso);
  }
  function irARango(a, b) {
    medir();
    let kObj = st.k;
    // Plegadas fuera, se calcula el zoom con el tramo lineal del rango
    if (b > a) kObj = (st.W * 0.82) / (b - a);
    volar(kObj, (a + b) / 2);
  }
  function plegar(eraId, plegar) {
    const t0 = performance.now(), f0 = st.factores[eraId], f1 = plegar ? 0 : 1, yc = anioEn(st.u0 + st.W / 2);
    const paso = ahora => {
      const t = Math.min(1, (ahora - t0) / 320), e = 1 - Math.pow(1 - t, 3);
      st.factores[eraId] = lerp(f0, f1, e);
      recalcular(); st.u0 = X(yc) - st.W / 2; limitarU0();
      pintarVista();
      if (t < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }

  // Nivel de detalle: 0 lejos, 1 medio, 2 cerca
  function nivel() {
    const r = st.k / st.kFit;
    let n = r < 2.4 ? 0 : r < 8 ? 1 : 2;
    if (st.k >= 22) n = 2; else if (st.k >= 2.5) n = Math.max(n, 1);
    return n;
  }

  /* ======================= filas ======================= */
  function hijosConEventos(id) { return (st.modelo.nodos[id].hijos || []).filter(h => st.modelo.conEventos.has(h)); }
  function filas() {
    const m = st.modelo, res = [{ id: "mundo", prof: 0, propio: true, abierto: false }];
    const add = (id, prof, forzar) => {
      if (!m.conEventos.has(id) || res.some(r => r.id === id)) return;
      const hijos = hijosConEventos(id);
      const abierto = hijos.length > 0 && (forzar || st.abiertos.has(id));
      res.push({ id, prof, propio: abierto, abierto, plegable: hijos.length > 0 && !forzar });
      if (abierto) hijos.forEach(h => add(h, prof + 1, false));
    };
    if (st.comparar.length) st.comparar.forEach(id => add(id, 0, false));
    else if (st.foco === "mundo") m.nodos.mundo.hijos.forEach(h => add(h, 0, false));
    else add(st.foco, 0, true);
    return res;
  }
  function pasaFiltros(e) { return st.cats.has(e.categoria) && e.importancia >= st.impMin; }

  /* ======================= pintar ======================= */
  let pendiente = false;
  function pedir() { if (!pendiente) { pendiente = true; requestAnimationFrame(() => { pendiente = false; pintarVista(); }); } }
  function pintarCargando() {
    const f = document.getElementById("hcFilas");
    if (f) f.innerHTML = `<p class="hc-vacio">Ordenando los siglos pi pu pi pu</p>`;
  }
  function pintarTodo() {
    pintarMigas(); pintarPanelEpocas(); pintarPanelTerr(); pintarPanelFiltros(); pintarPanelVista(); pintarSinFecha();
    pintarVista();
  }
  function pintarVista() {
    if (!st.modelo) return;
    const filasEl = document.getElementById("hcFilas");
    if (!st.modelo.eventos.length) {
      document.getElementById("hcRegla").innerHTML = "";
      document.getElementById("hcPanoPista").innerHTML = "";
      filasEl.innerHTML = vacio();
      return;
    }
    medir();
    pintarRegla(); pintarPanorama(); pintarFilas();
  }
  function vacio() {
    if (st.error && ADMIN) {
      const falta = D.faltaSql(st.error);
      return `<div class="hc-vacio"><p>${falta ? "Falta correr <code>docs/admin/historia.sql</code> en Supabase." : `No se pudo leer la historia: ${esc(st.error.message || st.error)}`}</p>
        <p><a href="historia.html?ejemplo">Ver el diseño con datos de ejemplo</a></p></div>`;
    }
    if (st.error) return `<p class="hc-vacio">No se pudo leer la historia. Prueba a recargar la página.</p>`;
    return ADMIN
      ? `<div class="hc-vacio"><p>${st.vista === "director" ? "Aún no hay acontecimientos." : "Con esta vista no hay nada publicado todavía."}</p>${st.vista === "director" ? `<p><button type="button" class="hc-boton" data-nuevo>Crear el primero</button> · <a href="historia.html?ejemplo">ver un ejemplo</a></p>` : ""}</div>`
      : `<p class="hc-vacio">Aún no hay nada escrito aquí. La historia se irá llenando con lo que descubra el grupo.</p>`;
  }

  /* ---- regla: eras, períodos y años ---- */
  function pintarRegla() {
    const m = st.modelo, W = st.W, n = nivel();
    let h = "";
    st.segs.forEach((s, i) => {
      if (!s.era) return;
      const x0 = st.pre[i] - st.u0, w = anchoSeg(s);
      if (x0 > W || x0 + w < 0) return;
      const pl = plegada(s.era);
      h += `<div class="hc-era${pl ? " plegada" : ""}" style="left:${x0}px;width:${w}px;--c:${s.era.color}" data-era="${esc(s.era.id)}" title="${esc(s.era.nombre)}${pl ? " · pulsa para desplegar" : ""}">
        ${pl ? `<span class="hc-era-n">${esc(s.era.nombre)}</span>` : `<button type="button" class="hc-era-nombre" data-ir-era="${esc(s.era.id)}" style="left:${Math.max(0, -x0)}px">${esc(s.era.nombre)}</button>`}
        <button type="button" class="hc-era-plegar" data-plegar="${esc(s.era.id)}" aria-label="${pl ? "Desplegar" : "Plegar"} ${esc(s.era.nombre)}" title="${pl ? "Desplegar" : "Plegar esta era"}">${pl ? "+" : "−"}</button>
      </div>`;
    });
    // Períodos: desde el nivel medio
    if (n >= 1) {
      m.epocas.filter(p => p.padre && p.inicio !== null).forEach(p => {
        const era = m.epocaPorId[p.padre];
        if (era && plegada(era)) return;
        const x0 = sx(p.inicio), x1 = sx(p.fin ?? Math.min(st.presente, era && era.fin !== null ? era.fin : st.presente));
        if (x1 < 0 || x0 > W || x1 - x0 < 3) return;
        h += `<button type="button" class="hc-periodo" style="left:${x0}px;width:${Math.max(3, x1 - x0)}px;--c:${p.color}" data-ir-epoca="${esc(p.id)}" title="${esc(p.nombre)}"><span style="padding-left:${Math.max(0, -x0) + 6}px">${x1 - x0 > 46 ? esc(p.nombre) : ""}</span></button>`;
      });
    }
    // Años
    const paso = pasoMarcas();
    st.segs.forEach((s, i) => {
      if (s.era && plegada(s.era)) return;
      const x0 = st.pre[i] - st.u0, w = anchoSeg(s);
      if (x0 > W || x0 + w < 0) return;
      const ya = Math.max(s.a, anioEn(st.u0)), yb = Math.min(s.b, anioEn(st.u0 + W));
      for (let y = Math.ceil(ya / paso) * paso; y <= yb; y += paso) {
        const x = sx(y);
        if (x < 8 || x > W - 8) continue;
        h += `<span class="hc-marca-anio" style="left:${x}px">${D.anioCorto(y)}</span>`;
      }
    });
    document.getElementById("hcRegla").innerHTML = h;
    document.getElementById("hcNivel").textContent = ["Vista general", "Períodos", "Detalle"][n];
  }
  function pasoMarcas() {
    const pasos = [0.25, 0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000, 50000, 100000];
    return pasos.find(p => p * st.k >= 78) || 100000;
  }

  /* ---- panorama: toda la historia en una franja, con la ventana que se está viendo ---- */
  function pintarPanorama() {
    const el = document.getElementById("hcPanoPista");
    const w = el.clientWidth || 600, [lo, hi] = st.dominio, px = y => (y - lo) / (hi - lo) * w;
    let h = "";
    st.modelo.epocas.filter(e => !e.padre && e.inicio !== null).forEach(e => {
      const a = px(e.inicio), b = px(e.fin ?? hi);
      h += `<button type="button" class="hc-pano-era" style="left:${a}px;width:${Math.max(2, b - a)}px;--c:${e.color}" data-ir-era="${esc(e.id)}" title="${esc(e.nombre)}"><span>${b - a > 60 ? esc(e.nombre) : ""}</span></button>`;
    });
    // Densidad: una rayita por acontecimiento con fecha (los filtrados no cuentan)
    const marcas = new Set();
    st.modelo.eventos.forEach(e => { if (e.fecha.inicio !== null && pasaFiltros(e)) marcas.add(Math.round(px(e.fecha.inicio))); });
    marcas.forEach(x => { h += `<i class="hc-pano-tic" style="left:${x}px"></i>`; });
    const va = clamp(px(anioEn(st.u0)), 0, w), vb = clamp(px(anioEn(st.u0 + st.W)), 0, w);
    h += `<div class="hc-pano-ventana" style="left:${va}px;width:${Math.max(4, vb - va)}px"></div>`;
    el.innerHTML = h;
  }

  /* ---- filas y acontecimientos ---- */
  function pintarFilas() {
    const m = st.modelo, W = st.W, n = nivel(), N = m.nodos;
    const lista = filas();
    const busca = st.busca.trim().toLowerCase();
    const maxCarriles = [2, 3, 4][n], alto = n === 2 ? 38 : 25;
    let fondo = "";
    st.segs.forEach((s, i) => {
      if (!s.era) return;
      const x0 = st.pre[i] - st.u0, w = anchoSeg(s);
      if (x0 > W || x0 + w < 0) return;
      fondo += `<i class="hc-fondo-era${plegada(s.era) ? " plegada" : ""}" style="left:${x0}px;width:${w}px;--c:${s.era.color}"></i>`;
    });
    const xp = sx(st.presente);
    if (xp > 0 && xp < W && m.presente !== null) fondo += `<i class="hc-hoy" style="left:${xp}px" title="Lo más reciente que se conoce"></i>`;

    let h = "";
    lista.forEach(f => {
      const nodo = N[f.id];
      const evs = ((f.propio ? m.propios[f.id] : m.todos[f.id]) || []).filter(pasaFiltros);
      const r = colocar(evs, n, maxCarriles, busca);
      const carriles = Math.max(1, r.carriles);
      const altura = 12 + carriles * alto + (r.grupos.length ? 14 : 0);
      const etiqueta = f.id === "mundo"
        ? `<span class="hc-etq-nombre"><svg class="hc-ico" viewBox="0 0 16 16"><use href="#hc-i-mundo"/></svg> Mundo</span>`
        : `${f.plegable ? `<button type="button" class="hc-plegar-fila${f.abierto ? " abierto" : ""}" data-abrir="${esc(f.id)}" aria-label="${f.abierto ? "Recoger" : "Desplegar"} ${esc(nodo.nombre)}"><svg viewBox="0 0 16 16"><use href="#hc-i-flecha"/></svg></button>` : `<span class="hc-plegar-hueco"></span>`}
           <button type="button" class="hc-etq-nombre" data-foco="${esc(f.id)}" title="Ver la historia de ${esc(nodo.nombre)}">${esc(nodo.nombre)}</button>
           <span class="hc-etq-tipo">${esc(D.TIPOS_TERRITORIO[nodo.tipo] || "")}${ADMIN && st.vista === "director" && nodo.propio && nodo.estado === "privado" ? " · privado" : ""}</span>`;
      h += `<div class="hc-fila${f.id === "mundo" ? " hc-fila-mundo" : ""}" style="--prof:${f.prof}">
        <div class="hc-etq">${etiqueta}</div>
        <div class="hc-pista" style="height:${altura}px">${r.html}${r.grupos.map(g =>
          `<button type="button" class="hc-grupo" style="left:${g.x}px" data-grupo="${g.a},${g.b}" title="${g.n} acontecimiento${g.n === 1 ? "" : "s"} más aquí: pulsa para acercar">+${g.n}</button>`).join("")}${r.plegadas}</div>
      </div>`;
    });
    document.getElementById("hcFilas").innerHTML = `<div class="hc-fondo">${fondo}</div>${h}`;
    unir();
  }

  // Reparte los acontecimientos de una fila en carriles sin que se monten. Lo más importante se coloca primero.
  function colocar(evs, n, maxCarriles, busca) {
    const W = st.W, m = st.modelo;
    const alto = n === 2 ? 38 : 25, ocupado = [];
    const libre = (c, a, b) => !(ocupado[c] || []).some(([x, y]) => a < y + 6 && b > x - 6);
    const tomar = (c, a, b) => (ocupado[c] = ocupado[c] || []).push([a, b]);
    const sobra = [], enPlegadas = {};
    let html = "", carriles = 0;
    const director = ADMIN && st.vista === "director";
    for (const e of evs) {
      const f = e.fecha;
      let x0, x1, tipo;
      if (f.inicio !== null) {
        const era = eraDeAnio(f.inicio);
        if (era && plegada(era)) { enPlegadas[era.id] = (enPlegadas[era.id] || 0) + 1; continue; }
        x0 = sx(f.inicio);
        const fin = f.fin ?? (f.enCurso ? st.presente : null);
        x1 = fin !== null ? sx(fin) : x0;
        tipo = x1 - x0 > 7 ? "tramo" : "punto";
      } else {
        // Sin fecha pero con época: ocupa la época entera, sin fingir un año
        const ep = e.epoca && m.epocaPorId[e.epoca];
        if (!ep || ep.inicio === null) continue;
        const era = ep.padre ? m.epocaPorId[ep.padre] : ep;
        if (era && plegada(era)) { enPlegadas[era.id] = (enPlegadas[era.id] || 0) + 1; continue; }
        if (n === 0 && e.importancia < 4) continue;
        x0 = sx(ep.inicio); x1 = sx(ep.fin ?? st.presente); tipo = "vago";
      }
      if (x1 < -40 || x0 > W + 40) continue;
      const marca = busca && e._busca.includes(busca);
      const quiereNombre = marca || st.sel === e.id || n === 2 || (n === 1 && e.importancia >= 2) || (n === 0 && e.importancia >= 4);
      const anchoNombre = Math.min(230, 20 + e.nombre.length * 6.6);
      const caja = conNombre => tipo === "punto"
        ? [x0 - 9, x0 + (conNombre ? 12 + anchoNombre : 9)]
        : [x0, Math.max(x1, conNombre ? x0 + anchoNombre + 14 : x1)];
      let puesto = null;
      for (const conNombre of quiereNombre ? [true, false] : [false]) {
        const [a, b] = caja(conNombre);
        for (let c = 0; c < maxCarriles; c++) if (libre(c, a, b)) { puesto = { c, conNombre, a, b }; break; }
        if (puesto) break;
      }
      if (!puesto) { sobra.push(x0); continue; }
      tomar(puesto.c, puesto.a, puesto.b);
      carriles = Math.max(carriles, puesto.c + 1);
      const top = 6 + puesto.c * alto;
      const clases = [`hc-ev hc-${tipo} imp-${e.importancia}`, f.precision === "aproximada" || (tipo === "punto" && f.margen) ? "aprox" : "", f.enCurso ? "en-curso" : "",
        st.sel === e.id ? "sel" : "", busca ? (marca ? "marcado" : "apagado") : "", director && e.estado === "privado" ? "es-privado" : "", director && e.conPrivado ? "con-secreto" : "", puesto.conNombre ? "" : "sin-nombre"].filter(Boolean).join(" ");
      const titulo = `${e.nombre} · ${D.textoFecha(e, m.epocaPorId)}`;
      const nombre = puesto.conNombre ? `<span class="hc-nombre">${esc(e.nombre)}${n === 2 ? `<small>${esc(fechaCorta(e))}</small>` : ""}</span>` : "";
      if (tipo === "punto") {
        const mg = f.margen ? Math.max(0, sx(f.inicio + f.margen) - x0) : 0;
        html += `<button type="button" class="${clases}" data-ev="${esc(e.id)}" style="left:${x0}px;top:${top}px;--c:${e._color}" title="${esc(titulo)}">
          ${mg > 3 ? `<i class="hc-margen" style="width:${mg * 2}px;margin-left:${-mg}px"></i>` : ""}<span class="hc-marca">${icono(e.categoria)}</span>${nombre}</button>`;
      } else {
        const izq = Math.max(x0, -4), der = Math.min(x1, W + 4);
        html += `<button type="button" class="${clases}" data-ev="${esc(e.id)}" style="left:${izq}px;top:${top}px;--w:${Math.max(4, der - izq)}px;--c:${e._color}" title="${esc(titulo)}">
          <i class="hc-barra-t"></i><span class="hc-marca">${icono(e.categoria)}</span>${nombre}</button>`;
      }
    }
    // Lo que no cupo se junta en «+N» por zonas de ~40 px
    const grupos = [];
    sobra.sort((a, b) => a - b).forEach(x => {
      const g = grupos[grupos.length - 1];
      if (g && x - g.x0 < 40) { g.n++; g.xs.push(x); } else grupos.push({ x0: x, n: 1, xs: [x] });
    });
    const gr = grupos.map(g => {
      const xm = g.xs.reduce((s, v) => s + v, 0) / g.xs.length;
      return { x: clamp(xm, 10, W - 10), n: g.n, a: anioEn(Math.min(...g.xs) + st.u0), b: anioEn(Math.max(...g.xs) + st.u0) };
    });
    // Eras plegadas: solo el número
    let plegadas = "";
    st.segs.forEach((s, i) => {
      if (!s.era || !enPlegadas[s.era.id]) return;
      const x = st.pre[i] - st.u0 + anchoSeg(s) / 2;
      if (x < 0 || x > W) return;
      plegadas += `<button type="button" class="hc-plegada-n" style="left:${x}px" data-plegar="${esc(s.era.id)}" title="${enPlegadas[s.era.id]} en ${esc(s.era.nombre)}: pulsa para desplegar">${enPlegadas[s.era.id]}</button>`;
    });
    return { html, carriles, grupos: gr, plegadas };
  }
  function fechaCorta(e) {
    const f = e.fecha;
    if (f.texto) return f.texto;
    if (f.inicio === null) return "sin fecha precisa";
    const ap = f.precision === "aproximada" ? "h. " : "";
    if (f.fin !== null && f.fin !== f.inicio) return `${ap}${D.anioCorto(f.inicio)}–${D.anioCorto(f.fin)}`;
    if (f.enCurso) return `${ap}${D.anioCorto(f.inicio)}–hoy`;
    return ap + D.anioCorto(f.inicio);
  }

  // Línea que une las marcas de un mismo acontecimiento en varias filas (el seleccionado y el señalado)
  function unir() {
    const cont = document.getElementById("hcFilas");
    cont.querySelectorAll(".hc-union").forEach(x => x.remove());
    [st.sel, st.hover].filter((v, i, a) => v && a.indexOf(v) === i).forEach(id => {
      const marcas = [...cont.querySelectorAll(`.hc-ev[data-ev="${CSS.escape(id)}"]`)];
      if (marcas.length < 2) return;
      const base = cont.getBoundingClientRect();
      const ys = marcas.map(b => { const r = b.querySelector(".hc-marca").getBoundingClientRect(); return { y: r.top + r.height / 2 - base.top, x: r.left + r.width / 2 - base.left }; });
      const x = ys[0].x, y0 = Math.min(...ys.map(p => p.y)), y1 = Math.max(...ys.map(p => p.y));
      const l = document.createElement("i");
      l.className = "hc-union";
      l.style.cssText = `left:${x}px;top:${y0}px;height:${y1 - y0}px`;
      cont.appendChild(l);
    });
  }

  /* ======================= migas, paneles ======================= */
  function pintarMigas() {
    const N = st.modelo.nodos, el = document.getElementById("hcMigas");
    let h = `<button type="button" data-foco="mundo" class="${st.foco === "mundo" && !st.comparar.length ? "actual" : ""}">Mundo</button>`;
    if (st.comparar.length) {
      h += `<span class="hc-sep">›</span><span class="hc-comparando">Comparando ${st.comparar.map(id => `<span>${esc(N[id].nombre)}<button type="button" data-quitar="${esc(id)}" aria-label="Quitar ${esc(N[id].nombre)}">×</button></span>`).join("")}</span>`;
    } else if (st.foco !== "mundo") {
      D.ancestros(N, st.foco).reverse().filter(a => a !== "mundo").forEach(a => { h += `<span class="hc-sep">›</span><button type="button" data-foco="${esc(a)}">${esc(N[a].nombre)}</button>`; });
      h += `<span class="hc-sep">›</span><button type="button" class="actual" data-foco="${esc(st.foco)}">${esc(N[st.foco].nombre)}</button>`;
      const lugar = N[st.foco].lugar && entrada(N[st.foco].lugar);
      if (visible(lugar)) h += `<button type="button" class="hc-ficha-lugar" data-entrada="${esc(lugar.id)}">ficha del compendio</button>`;
    }
    el.innerHTML = h;
  }
  function pintarPanelEpocas() {
    const m = st.modelo, eras = m.epocas.filter(e => !e.padre);
    const el = document.getElementById("hcPanelEpocas");
    if (!eras.length) { el.innerHTML = `<p class="hc-panel-nota">Todavía no hay épocas.</p>`; return; }
    el.innerHTML = eras.map(e => {
      const per = m.epocas.filter(p => p.padre === e.id);
      return `<div class="hc-ep-item" style="--c:${e.color}">
        <button type="button" data-ir-era="${esc(e.id)}"${e.inicio === null ? " disabled" : ""}><b>${esc(e.nombre)}</b><small>${esc(rangoEpoca(e))}</small></button>
        ${per.map(p => `<button type="button" class="hc-ep-per" data-ir-epoca="${esc(p.id)}"${p.inicio === null ? " disabled" : ""}>${esc(p.nombre)}<small>${esc(rangoEpoca(p))}</small></button>`).join("")}
      </div>`;
    }).join("");
  }
  function rangoEpoca(e) {
    if (e.inicio === null) return "fechas desconocidas";
    const a = (e.inicioAprox ? "h. " : "") + D.anioCorto(e.inicio);
    const b = e.fin === null ? "hoy" : (e.finAprox ? "h. " : "") + D.anioCorto(e.fin);
    return `${a} – ${b}`;
  }
  function pintarPanelTerr() {
    const m = st.modelo, N = m.nodos, el = document.getElementById("hcPanelTerr");
    const arbol = (id, prof) => hijosConEventos(id).map(h => `
      <div class="hc-terr" style="--prof:${prof}">
        <label class="hc-casilla"><input type="checkbox" data-comparar="${esc(h)}"${st.comparar.includes(h) ? " checked" : ""}><span></span></label>
        <button type="button" data-foco="${esc(h)}">${esc(N[h].nombre)}</button><small>${esc(D.TIPOS_TERRITORIO[N[h].tipo] || "")}</small>
      </div>${arbol(h, prof + 1)}`).join("");
    const cuerpo = arbol("mundo", 0);
    el.innerHTML = cuerpo
      ? `<p class="hc-panel-nota">Pulsa un nombre para ver su historia. Marca varios para compararlos.</p>${cuerpo}
         <div class="hc-panel-pie"><button type="button" class="hc-boton" data-foco="mundo">Volver al mundo</button></div>`
      : `<p class="hc-panel-nota">Ningún acontecimiento tiene territorio todavía.</p>`;
  }
  function pintarPanelFiltros() {
    const el = document.getElementById("hcPanelFiltros");
    const imp = [[1, "Todos"], [3, "Notables"], [4, "Grandes"], [5, "Hitos"]];
    el.innerHTML = `
      <label class="hc-buscar"><input type="search" id="hcBuscar" placeholder="Buscar un acontecimiento" value="${esc(st.busca)}" autocomplete="off"></label>
      <div class="hc-resultados" id="hcResultados"></div>
      <p class="hc-panel-titulo">Categorías <button type="button" class="hc-mini" data-cats="todas">todas</button><button type="button" class="hc-mini" data-cats="ninguna">ninguna</button></p>
      ${D.CATEGORIAS.map(c => `<label class="hc-cat"><span class="hc-casilla"><input type="checkbox" data-cat="${c.id}"${st.cats.has(c.id) ? " checked" : ""}><span></span></span>${icono(c.id)}<span>${esc(c.nombre)}</span></label>`).join("")}
      <p class="hc-panel-titulo">Importancia</p>
      <div class="hc-segmentos">${imp.map(([v, t]) => `<button type="button" data-imp="${v}" class="${st.impMin === v ? "actual" : ""}">${t}</button>`).join("")}</div>`;
    pintarResultados();
    const n = (st.cats.size < D.CATEGORIAS.length ? 1 : 0) + (st.impMin > 1 ? 1 : 0) + (st.busca ? 1 : 0);
    document.getElementById("hcCuentaFiltros").textContent = n ? ` · ${n}` : "";
  }
  function pintarResultados() {
    const el = document.getElementById("hcResultados");
    if (!el) return;
    const q = st.busca.trim().toLowerCase();
    if (!q) { el.innerHTML = ""; return; }
    const r = st.modelo.eventos.filter(e => e._busca.includes(q)).slice(0, 12);
    el.innerHTML = r.length ? r.map(e => `<button type="button" data-ir="${esc(e.id)}">${icono(e.categoria)}<span>${esc(e.nombre)}</span><small>${esc(fechaCorta(e))}</small></button>`).join("") : `<p class="hc-panel-nota">Nada con ese nombre.</p>`;
  }
  function pintarPanelVista() {
    if (!ADMIN) return;
    const op = [["director", "Director", "Todo, también lo privado"], ["A", "Jugadores del Side A", "Lo que reciben, tal cual"], ["B", "Jugadores del Side B", "Lo que reciben, tal cual"], ["visitante", "Visitante sin cuenta", "Solo lo publicado para los dos Sides"]];
    document.getElementById("hcPanelVista").innerHTML = op.map(([v, t, s]) => `<button type="button" class="hc-vista${st.vista === v ? " actual" : ""}" data-vista="${v}"><b>${t}</b><small>${s}</small></button>`).join("");
    document.getElementById("hcVistaBoton").textContent = (op.find(o => o[0] === st.vista) || op[0])[1].replace("Jugadores del ", "");
    const ed = document.getElementById("hcEditar");
    if (ed) ed.hidden = st.vista !== "director";
  }
  function pintarSinFecha() {
    const m = st.modelo, el = document.getElementById("hcSinFecha");
    const sin = m.eventos.filter(e => e.fecha.inicio === null && !(e.epoca && m.epocaPorId[e.epoca] && m.epocaPorId[e.epoca].inicio !== null) && pasaFiltros(e));
    el.hidden = !sin.length;
    if (!sin.length) { el.innerHTML = ""; return; }
    el.innerHTML = `<h3>Sin fecha conocida</h3><div class="hc-sinfecha-lista">${sin.map(e => `
      <button type="button" class="hc-tarjeta" data-ev="${esc(e.id)}" style="--c:${e._color}">
        <span class="hc-tarjeta-cat">${icono(e.categoria)}${esc(D.CAT[e.categoria].nombre)}</span>
        <b>${esc(e.nombre)}</b>${e.resumen ? `<span>${esc(e.resumen)}</span>` : ""}
        ${ADMIN && st.vista === "director" && e.estado === "privado" ? `<em class="hc-etiqueta-dj">privado</em>` : ""}
      </button>`).join("")}</div>`;
  }

  /* ======================= ficha ======================= */
  // modo: 'apilar' (se llega desde otra ficha y se puede volver), 'conservar' (se vuelve atrás) o nada (ficha nueva)
  function abrirFicha(id, enfocar, modo) {
    const m = st.modelo, e = m.eventoPorId[id];
    if (!e) return;
    if (modo === "apilar" && st.sel && st.sel !== id) st.pila.push(st.sel);
    if (!modo) st.pila = [];
    st.sel = id;
    const fi = document.getElementById("hcFicha");
    const N = m.nodos, director = ADMIN && st.vista === "director";
    const ep = e.epoca && m.epocaPorId[e.epoca];
    const terr = [...e._nodos].filter(t => t !== "mundo");
    const cat = D.CAT[e.categoria];
    const parrafos = t => {
      const html = String(t || "").split(/\n\s*\n/).map(p => p.trim()).filter(Boolean).map(p => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`).join("");
      return typeof autoLinkEntidades === "function" ? autoLinkEntidades(html) : html;
    };
    const anterior = st.pila.length ? m.eventoPorId[st.pila[st.pila.length - 1]] : null;
    const personaje = p => { const en = entrada(p); return visible(en) ? `<button type="button" class="relation-link hc-chip" data-id="${esc(en.id)}">${esc(en.title)}</button>` : en ? "" : `<span class="hc-chip hc-chip-texto">${esc(p)}</span>`; };
    const rel = e.relacionados.map(r => m.eventoPorId[r]).filter(Boolean);
    fi.innerHTML = `
      <div class="hc-ficha-cabeza" style="--c:${e._color}">
        <div class="hc-ficha-botones">
          ${anterior ? `<button type="button" class="hc-ficha-volver" data-volver>‹ ${esc(anterior.nombre)}</button>` : "<span></span>"}
          <button type="button" class="hc-ficha-cerrar" data-cerrar aria-label="Cerrar">×</button>
        </div>
        <p class="hc-ficha-cat">${icono(e.categoria)}${esc(cat.nombre)}</p>
        <h3>${esc(e.nombre)}</h3>
        <p class="hc-ficha-fecha">${esc(D.textoFecha(e, m.epocaPorId))}</p>
        <div class="hc-ficha-meta">
          <span class="hc-importancia" title="Importancia: ${esc(D.IMPORTANCIA[e.importancia])}">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= e.importancia ? "si" : ""}"></i>`).join("")}<span>${esc(D.IMPORTANCIA[e.importancia])}</span></span>
          ${ep ? `<button type="button" class="hc-chip hc-chip-epoca" style="--c:${ep.color}" data-ir-epoca="${esc(ep.id)}">${esc(ep.nombre)}</button>` : ""}
          ${director ? `<em class="hc-etiqueta-dj">${esc({ privado: "privado", parcial: "parcial", publico: "público" }[e.estado] || "")}${e.lados && e.lados.length === 1 ? ` · solo Side ${esc(e.lados[0])}` : ""}</em>` : ""}
        </div>
      </div>
      <div class="hc-ficha-cuerpo">
        ${e.imagen ? `<figure class="hc-ficha-img"><img src="${esc(e.imagen)}" alt="" loading="lazy" decoding="async"></figure>` : ""}
        ${e.resumen ? `<p class="hc-ficha-resumen">${esc(e.resumen)}</p>` : ""}
        ${parrafos(e.descripcion)}
        ${e.partes.map(p => `<section class="hc-parte${p.privada ? " privada" : ""}">
            ${p.privada ? `<em class="hc-etiqueta-dj">revelación privada${p.lados && p.lados.length === 1 ? ` · Side ${esc(p.lados[0])}` : ""}</em>` : ""}
            ${p.titulo ? `<h4>${esc(p.titulo)}</h4>` : ""}${parrafos(p.texto)}</section>`).join("")}
        ${terr.length || e._nodos.has("mundo") ? `<h4 class="hc-ficha-sub">Dónde</h4><div class="hc-chips">${e._nodos.has("mundo") && !terr.length ? `<span class="hc-chip hc-chip-texto">Todo el mundo</span>` : ""}${terr.map(t => {
            const en = N[t].lugar && entrada(N[t].lugar);
            return `<span class="hc-chip hc-chip-lugar"><button type="button" data-foco="${esc(t)}" title="Ver la historia de ${esc(N[t].nombre)}">${esc(N[t].nombre)}</button>${visible(en) ? `<button type="button" class="relation-link hc-chip-abrir" data-id="${esc(en.id)}" title="Abrir su ficha del compendio">ficha</button>` : ""}</span>`;
          }).join("")}</div>` : ""}
        ${e.personajes.length ? `<h4 class="hc-ficha-sub">Personajes</h4><div class="hc-chips">${e.personajes.map(personaje).join("")}</div>` : ""}
        ${rel.length ? `<h4 class="hc-ficha-sub">Relacionado</h4><div class="hc-relacionados">${rel.map(r => `<button type="button" data-ir="${esc(r.id)}" style="--c:${r._color}">${icono(r.categoria)}<span>${esc(r.nombre)}</span><small>${esc(fechaCorta(r))}</small></button>`).join("")}</div>` : ""}
        ${director && !EJEMPLO ? `<div class="hc-ficha-pie"><button type="button" class="hc-boton" data-editar="${esc(e.id)}">Editar este acontecimiento</button></div>` : ""}
      </div>`;
    fi.classList.add("abierta");
    fi.setAttribute("aria-hidden", "false");
    fi.scrollTop = 0;
    try { history.replaceState(history.state, "", `${location.pathname}${location.search}#ev=${encodeURIComponent(id)}`); } catch (er) { /* sin historial */ }
    hacerSitio(true);
    // Si el acontecimiento no se ve en la ventana actual, se viaja hasta él sin tocar el zoom (o acercando si está agrupado)
    if (enfocar) enfocarEvento(e);
    else asegurarVisible(e);
    pedir();
  }
  function cerrarFicha() {
    const fi = document.getElementById("hcFicha");
    fi.classList.remove("abierta");
    fi.setAttribute("aria-hidden", "true");
    st.sel = null; st.pila = [];
    hacerSitio(false);
    try { history.replaceState(history.state, "", location.pathname + location.search); } catch (er) { /* sin historial */ }
    pedir();
  }
  // Con la ficha abierta, la cronología se estrecha para que la ficha no la tape (en pantallas anchas); el borde izquierdo no se mueve
  function hacerSitio(abierta) {
    const hc = raiz.querySelector(".hc"), y0 = anioEn(st.u0);
    hc.style.paddingRight = "";
    if (abierta && innerWidth >= 1100) {
      const ficha = document.getElementById("hcFicha").offsetWidth || 440;
      const sobra = hc.getBoundingClientRect().right - (innerWidth - ficha) + 12;
      if (sobra > 0) hc.style.paddingRight = `${sobra}px`;
    }
    medir(); recalcular(); st.u0 = X(y0); limitarU0();
  }

  // Al estrecharse por la ficha, lo pulsado puede quedar debajo de ella: se desliza la vista lo justo, sin cambiar el zoom
  function asegurarVisible(e) {
    const y = e.fecha.inicio ?? (e.epoca && st.modelo.epocaPorId[e.epoca] ? st.modelo.epocaPorId[e.epoca].inicio : null);
    if (y === null || y === undefined) return;
    const x = sx(y);
    if (x < 16 || x > st.W - 80) volar(st.k, y);
  }

  function enfocarEvento(e) {
    const m = st.modelo;
    let a = e.fecha.inicio, b = e.fecha.fin ?? (e.fecha.enCurso ? st.presente : a);
    if (a === null) { const ep = e.epoca && m.epocaPorId[e.epoca]; if (!ep || ep.inicio === null) return; a = ep.inicio; b = ep.fin ?? st.presente; }
    const era = eraDeAnio(a);
    if (era && plegada(era)) st.factores[era.id] = 1, recalcular();
    // Que se vea en alguna fila: si ninguna fila lo contiene, se vuelve al mundo
    if (!filas().some(f => (f.propio ? e._nodos : e._anc).has(f.id))) { st.foco = "mundo"; st.comparar = []; pintarMigas(); }
    const xa = sx(a), xb = sx(b);
    const dentro = xa > st.W * 0.08 && xb < st.W * 0.92;
    const k = b > a ? Math.min(kMax(), Math.max(st.k, (st.W * 0.5) / (b - a))) : Math.max(st.k, st.kFit * 3);
    if (!dentro || k > st.k * 1.05) volar(dentro ? st.k : k, (a + b) / 2);
  }

  /* ======================= eventos de la interfaz ======================= */
  function enlazar() {
    const hc = raiz.querySelector(".hc");
    // Desplegables: uno abierto a la vez; se cierran al pulsar fuera
    hc.addEventListener("click", ev => {
      const btn = ev.target.closest(".hc-desp > .hc-boton");
      if (btn) {
        const d = btn.parentElement, abrir = !d.classList.contains("abierto");
        hc.querySelectorAll(".hc-desp.abierto").forEach(x => { x.classList.remove("abierto"); x.firstElementChild.setAttribute("aria-expanded", "false"); });
        if (abrir) { d.classList.add("abierto"); btn.setAttribute("aria-expanded", "true"); if (d.dataset.desp === "filtros") setTimeout(() => { const b = document.getElementById("hcBuscar"); if (b) b.focus(); }, 30); }
      }
    });
    document.addEventListener("pointerdown", ev => {
      if (!ev.target.closest(".hc-desp")) hc.querySelectorAll(".hc-desp.abierto").forEach(x => { x.classList.remove("abierto"); x.firstElementChild.setAttribute("aria-expanded", "false"); });
    });

    hc.addEventListener("click", ev => {
      const t = ev.target;
      if (arrastrado) { arrastrado = false; return; }
      const q = sel => t.closest(sel);
      let b;
      if ((b = q("[data-cerrar]"))) return cerrarFicha();
      if ((b = q("[data-volver]"))) return abrirFicha(st.pila.pop(), true, "conservar");
      if ((b = q(".relation-link"))) { ev.preventDefault(); const en = entrada(b.dataset.id); if (en && typeof openEntryModal === "function") openEntryModal(en); return; }
      if ((b = q("[data-entrada]"))) { const en = entrada(b.dataset.entrada); if (en && typeof openEntryModal === "function") openEntryModal(en); return; }
      if ((b = q("[data-ir]"))) { cerrarDesplegables(); return abrirFicha(b.dataset.ir, true, q(".hc-ficha") ? "apilar" : null); }
      if ((b = q("[data-ev]"))) return abrirFicha(b.dataset.ev, false, null);
      if ((b = q("[data-plegar]"))) { const id = b.dataset.plegar; return plegar(id, !plegada(st.modelo.epocaPorId[id])); }
      if ((b = q("[data-ir-era]"))) { cerrarDesplegables(); return irAEpoca(b.dataset.irEra); }
      if ((b = q("[data-ir-epoca]"))) { cerrarDesplegables(); return irAEpoca(b.dataset.irEpoca); }
      if ((b = q("[data-grupo]"))) { const [a, z] = b.dataset.grupo.split(",").map(Number); return irARango(a - (z - a + 1) * 0.6, z + (z - a + 1) * 0.6); }
      if ((b = q("[data-abrir]"))) { const id = b.dataset.abrir; st.abiertos.has(id) ? st.abiertos.delete(id) : st.abiertos.add(id); return pedir(); }
      if ((b = q("[data-foco]"))) { cerrarDesplegables(); st.foco = b.dataset.foco; st.comparar = []; pintarMigas(); pintarPanelTerr(); return pedir(); }
      if ((b = q("[data-quitar]"))) { st.comparar = st.comparar.filter(x => x !== b.dataset.quitar); pintarMigas(); pintarPanelTerr(); return pedir(); }
      if ((b = q("[data-zoom]"))) { const z = +b.dataset.zoom; return z === 0 ? ajustarTodo(true) : zoom(z > 0 ? 1.6 : 1 / 1.6); }
      if ((b = q("[data-mover]"))) return mover(+b.dataset.mover);
      if ((b = q("[data-cats]"))) { st.cats = new Set(b.dataset.cats === "todas" ? D.CATEGORIAS.map(c => c.id) : []); return refiltrar(); }
      if ((b = q("[data-imp]"))) { st.impMin = +b.dataset.imp; return refiltrar(); }
      if ((b = q("[data-vista]"))) { cerrarDesplegables(); st.vista = b.dataset.vista; cerrarFicha(); pintarPanelVista(); return cargar(); }
      if ((b = q("[data-editar]"))) return editar({ evento: b.dataset.editar });
      if ((b = q("[data-nuevo]")) || (b = q("#hcEditar"))) return editar({});
    });
    hc.addEventListener("change", ev => {
      const t = ev.target;
      if (t.dataset.cat) { t.checked ? st.cats.add(t.dataset.cat) : st.cats.delete(t.dataset.cat); refiltrar(); }
      if (t.dataset.comparar) {
        const id = t.dataset.comparar;
        st.comparar = t.checked ? [...st.comparar.filter(x => x !== id), id] : st.comparar.filter(x => x !== id);
        pintarMigas(); pedir();
      }
    });
    hc.addEventListener("input", ev => {
      if (ev.target.id === "hcBuscar") { st.busca = ev.target.value; pintarResultados(); actualizarCuenta(); pedir(); }
    });
    hc.addEventListener("pointerover", ev => {
      const b = ev.target.closest(".hc-ev");
      const id = b ? b.dataset.ev : null;
      if (id !== st.hover) { st.hover = id; unir(); }
    });

    // Arrastrar para moverse; la rueda acerca o aleja donde está el ratón
    const marco = document.getElementById("hcMarco");
    let arr = null, arrastrado = false;
    marco.addEventListener("pointerdown", ev => {
      if (ev.button !== 0 || ev.target.closest(".hc-etq, .hc-zoom")) return;
      arr = { x: ev.clientX, u0: st.u0, id: ev.pointerId, movido: false };
    });
    window.addEventListener("pointermove", ev => {
      if (!arr || ev.pointerId !== arr.id) return;
      const dx = ev.clientX - arr.x;
      if (!arr.movido && Math.abs(dx) < 4) return;
      if (!arr.movido) { arr.movido = true; marco.classList.add("arrastrando"); try { marco.setPointerCapture(arr.id); } catch (e) { /* */ } }
      st.animando = null;
      st.u0 = arr.u0 - dx; limitarU0(); pedir();
    });
    const soltar = () => { if (arr && arr.movido) { arrastrado = true; setTimeout(() => (arrastrado = false), 0); } arr = null; marco.classList.remove("arrastrando"); };
    window.addEventListener("pointerup", soltar);
    window.addEventListener("pointercancel", soltar);
    marco.addEventListener("wheel", ev => {
      if (ev.target.closest(".hc-etq")) return;
      ev.preventDefault();
      st.animando = null;
      const pista = document.getElementById("hcRegla").getBoundingClientRect();
      if (Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) { st.u0 += ev.deltaX; limitarU0(); return pedir(); }
      zoom(Math.exp(-ev.deltaY * (ev.deltaMode === 1 ? 0.05 : 0.0016)), ev.clientX - pista.left);
    }, { passive: false });

    // Panorama: pulsar o arrastrar mueve la ventana
    const pano = document.getElementById("hcPanoPista");
    let panoArr = false;
    const panoIr = ev => {
      const r = pano.getBoundingClientRect(), [lo, hi] = st.dominio;
      const y = lo + clamp((ev.clientX - r.left) / r.width, 0, 1) * (hi - lo);
      st.animando = null; st.u0 = X(y) - st.W / 2; limitarU0(); pedir();
    };
    pano.addEventListener("pointerdown", ev => { if (ev.target.closest(".hc-pano-era") && ev.detail > 1) return; panoArr = true; panoIr(ev); try { pano.setPointerCapture(ev.pointerId); } catch (e) { /* */ } });
    pano.addEventListener("pointermove", ev => { if (panoArr) panoIr(ev); });
    pano.addEventListener("pointerup", () => (panoArr = false));

    document.addEventListener("keydown", ev => {
      if (ev.target.closest("input, textarea, select, [contenteditable]") || document.querySelector("dialog[open]")) return;
      if (ev.key === "ArrowLeft") { mover(-1); ev.preventDefault(); }
      else if (ev.key === "ArrowRight") { mover(1); ev.preventDefault(); }
      else if (ev.key === "+" || ev.key === "=") zoom(1.6);
      else if (ev.key === "-") zoom(1 / 1.6);
      else if (ev.key === "Home") ajustarTodo(true);
      else if (ev.key === "Escape") { if (document.querySelector(".hc-desp.abierto")) cerrarDesplegables(); else if (st.sel) cerrarFicha(); }
    });
    let rz;
    window.addEventListener("resize", () => {
      clearTimeout(rz);
      rz = setTimeout(() => {
        const todo = Math.abs(st.k / kParaTodo() - 1) < 0.02, y = anioEn(st.u0 + st.W / 2);
        medir();
        if (todo) { ajustarTodo(false); return pedir(); }   // si se veía todo, se sigue viendo todo
        st.kFit = st.W / (st.dominio[1] - st.dominio[0]); st.u0 = X(y) - st.W / 2; limitarU0(); pedir();
      }, 120);
    });
  }
  function cerrarDesplegables() { raiz.querySelectorAll(".hc-desp.abierto").forEach(x => { x.classList.remove("abierto"); x.firstElementChild.setAttribute("aria-expanded", "false"); }); }
  function actualizarCuenta() {
    const n = (st.cats.size < D.CATEGORIAS.length ? 1 : 0) + (st.impMin > 1 ? 1 : 0) + (st.busca ? 1 : 0);
    document.getElementById("hcCuentaFiltros").textContent = n ? ` · ${n}` : "";
  }
  function refiltrar() { pintarPanelFiltros(); pintarSinFecha(); pedir(); }
  function mover(dir) { st.animando = null; volar(st.k, anioEn(st.u0 + st.W / 2 + dir * st.W * 0.45)); }
  function irAEpoca(id) {
    const e = st.modelo.epocaPorId[id];
    if (!e || e.inicio === null) return;
    const era = e.padre ? st.modelo.epocaPorId[e.padre] : e;
    if (era && plegada(era)) { st.factores[era.id] = 1; recalcular(); }
    irARango(e.inicio, e.fin ?? st.presente);
  }

  /* ======================= edición (solo Admin, carga aparte) ======================= */
  function editar(que) {
    if (!ADMIN || EJEMPLO) return;
    const abrir = () => window.HistoriaAdmin.abrir(Object.assign({ modelo: st.modelo, alGuardar: id => { cargar().then(() => { if (id && st.modelo.eventoPorId[id]) abrirFicha(id, true, null); }); } }, que));
    if (window.HistoriaAdmin) return abrir();
    const s = document.createElement("script");
    s.src = "js/historia-admin.js?v=20271307";
    s.onload = abrir;
    document.head.appendChild(s);
  }

  montar();
  cargar();
})();
