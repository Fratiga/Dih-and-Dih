/* =============================================================================
   HIPÓDROMO. Dos modos con la misma pantalla:
   - Servidor (el normal, con sesión): el mundo es uno solo para todos y lo escribe la Edge Function. La página lo lee
     (js/hipodromo-online.js), apuesta y manda órdenes a la cuadra con funciones que comprueban saldo y plazo.
   - Prueba local (sin sesión, sin servidor o con ?local en la dirección): el mundo de js/hipodromo-motor.js corre entero
     en este navegador y se guarda en localStorage. El reloj es virtual para adelantar el tiempo; los tokens son de aquí.
   Mira docs/hipodromo.md.
============================================================================= */
(function () {
  "use strict";
  const M = window.HipodromoMotor, D = window.HipodromoDibujo;
  if (!M || !D) return;
  const C = M.C, POR_DIA = 1440 / C.MINUTOS;   // carreras al día
  const YO = "yo";   // en modo local el único dueño eres tú
  const CLAVE = "hipodromoLocal", CLAVE_OCULTO = "hipodromoOculto", CLAVE_PESTANA = "hipodromoPestana";
  const SALDO_INICIAL = 1000, MAX_NOTICIAS = 200, MAX_ARCHIVO = 250, MAX_RESULTADOS = 12, MAX_HISTORIAL = 80;
  const VELOCIDADES = [[0, "Pausa"], [1, "1×"], [10, "10×"], [60, "60×"], [600, "600×"]];
  const FASES = { abierta: "Apuestas abiertas", cerrada: "Apuestas cerradas", corriendo: "En pista", terminada: "Resultado" };
  const TIPOS_NOTICIA = { resultado: "Carrera", lesion: "Lesión", accidente: "Establo", enfermedad: "Salud", fuga: "Fuga", regreso: "Regreso", muerte: "Adiós", retiro: "Retiro", nacimiento: "Nacimiento", racha: "Racha", debut: "Debut", record: "Récord", rumor: "Rumor", suspendida: "Aviso", subasta: "Subasta", patrocinio: "Patrocinio", cuadra: "Cuadras" };

  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const norm = s => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const coma = (x, d) => Number(x).toFixed(d == null ? 1 : d).replace(".", ",");
  const pad = n => String(n).padStart(2, "0");
  const horaTxt = ms => new Date(ms).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" });
  const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), mi = Math.floor(s / 60) % 60; return h ? `${h}:${pad(mi)}:${pad(s % 60)}` : `${pad(mi)}:${pad(s % 60)}`; };
  const monedas = x => (Math.round(x * 100) / 100).toLocaleString("es", { maximumFractionDigits: 2 });
  const T = (clave, texto) => (window.HipodromoGlosario ? window.HipodromoGlosario.tip(clave, texto) : texto);   // palabra técnica con su explicación al señalarla
  const poner = (el, html) => { if (el && el._h !== html) { el.innerHTML = html; el._h = html; } };
  const textoDe = (el, t) => { if (el && el._t !== t) { el.textContent = t; el._t = t; } };

  let cuadraUI = null, cartasUI = null, online = null;
  let est = null, m = null, pestana = "inicio", oculto = false, escena = null, fichaId = null, ultimoMarco = 0, ultimoPintado = 0, ultimaEscena = 0, mostrarMas = 48, nUI = -1, velEfectiva = 1;
  const filtros = { estado: "pista", orden: "vic", q: "" };
  try { oculto = localStorage.getItem(CLAVE_OCULTO) === "1"; pestana = "inicio"; } catch (e) { /* sin almacenamiento */ }
  // la página en vivo manda aquí con #carrera, #noticias... (apostar, resultados completos)
  { const h = location.hash.slice(1); if (["inicio", "carrera", "cuadra", "cartas", "criaturas", "subastas", "noticias", "novedades", "apuestas", "mundo"].includes(h)) pestana = h; }
  /* El aviso «nuevo» de la pestaña Novedades: se apaga al abrirla (se acuerda en el navegador de cuál fue la última que se vio) */
  const NOVEDADES_ULTIMA = "2026-11-18", CLAVE_NOVEDADES = "hipodromoNovedadesVista";
  function marcaNovedades(vista) {
    let v = null; try { if (vista) localStorage.setItem(CLAVE_NOVEDADES, NOVEDADES_ULTIMA); v = localStorage.getItem(CLAVE_NOVEDADES); } catch (e) { /* sin almacenamiento */ }
    const n = document.getElementById("hipNovedadesNuevo"); if (n) n.classList.toggle("hidden", v === NOVEDADES_ULTIMA);
  }
  marcaNovedades(false);
  // la cuadra tiene su propia pantalla completa (hipodromo.html?cuadra): las entradas antiguas con #cuadra y la pestaña guardada llevan allí o a la carrera
  const PLENO = /[?&]cuadra\b/.test(location.search);
  const LOCAL = /[?&]local\b/.test(location.search) ? "&local" : "";   // la prueba local se conserva al ir y volver de la cuadra
  if (!PLENO && location.hash === "#cuadra") location.replace("hipodromo.html?cuadra" + LOCAL);
  if (PLENO) pestana = "cuadra"; else if (pestana === "cuadra") pestana = "inicio";

  /* ---------------------------------------------------------------- guardar y crear */
  function cargar() {
    try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g && g.v === 1 && g.mundo && g.mundo.proxima) { g.avisos = g.avisos || []; return g; } } catch (e) { /* vacío o dañado */ }
    return null;
  }
  function guardar() {
    if (!est) return;
    if (online) { online.guardarFavoritos(); return; }
    try { localStorage.setItem(CLAVE, JSON.stringify(est)); }
    catch (e) {
      try { const ids = Object.keys(est.archivo).slice(-60); const nuevo = {}; ids.forEach(i => { nuevo[i] = est.archivo[i]; }); est.archivo = nuevo; localStorage.setItem(CLAVE, JSON.stringify(est)); }
      catch (e2) { /* sin espacio: se sigue sin guardar */ }
    }
  }
  function crear(semilla) {
    $("hipCargando").textContent = "Creando el mundo, con 300 carreras de historia pi pu pi pu";
    $("hipCargando").classList.remove("hidden");
    document.querySelector(".hip-pagina").classList.add("cargando");
    setTimeout(() => {
      const r = M.paso(null, Date.now(), { calentar: 300, semilla, simsCalentar: 12 });
      const mundo = r.lote.mundo;
      est = { v: 1, semilla, mundo, virtual: mundo.proxima.hora - 4 * 60000, vel: 10, saldo: SALDO_INICIAL, pendientes: [], historial: [], noticias: [], archivo: {}, resultados: [], favoritos: [], avisos: [], desde: Date.now() };
      m = est.mundo;
      nUI = -1; escena = null;
      guardar();
      $("hipCargando").classList.add("hidden");
      pintarTodo();
    }, 40);
  }
  const semillaAzar = () => "mundo-" + Math.random().toString(36).slice(2, 8);

  /* ---------------------------------------------------------------- datos de ayuda */
  const perfilDe = id => { if (online) return online.perfil(id); const c = M.buscar(m, id); return c ? M.perfil(m, c) : est.archivo[id] || null; };
  const nombreDe = id => { const p = perfilDe(id); return p ? p.nombre : "#" + id; };
  const edadDe = p => (m.n - p.nac) / C.ANIO;
  const edadTxt = p => { const e = edadDe(p); return e < 0 ? "por nacer" : `${coma(e, 1)} años`; };
  const sexoTxt = p => (p.sexo === "f" ? "Hembra" : "Macho");
  function estrellasTxt(x) {
    if (x == null) return '<span class="hip-sin">sin salidas</span>';
    const llenas = Math.floor(x), media = x - llenas >= 0.5;
    return `<span class="hip-estrellas" title="${coma(x, 1)} de 5">${"★".repeat(llenas)}${media ? "½" : ""}<i>${"★".repeat(5 - llenas - (media ? 1 : 0))}</i></span>`;
  }
  const chipPuesto = h => `<span class="hip-puesto ${h.pos === 1 ? "oro" : h.pos <= 3 ? "plata" : ""}" title="Carrera ${h.n}: ${h.pos}º de ${h.campo} sobre ${h.dist} m">${h.pos}º</span>`;
  const nombreBtn = (id, texto) => `<button type="button" class="hip-enlace" data-ficha="${id}">${esc(texto || nombreDe(id))}</button>`;
  function etiquetasEstado(p) {
    const e = [];
    if (p.estado === "fallecido") e.push(`<span class="hip-sello gris">${T("retirada", "Fallecida")}</span>`);
    else if (p.estado === "retirado") e.push(`<span class="hip-sello gris">${T("retirada", "Retirada")}</span>`);
    else if (p.estado === "criador") e.push(`<span class="hip-sello">${T("criador", "Cría")}</span>`);
    if (p.lesion) e.push(`<span class="hip-sello rojo">${T("lesion", esc(p.lesion.tipo))}</span>`);
    if (p.leyenda) e.push(`<span class="hip-sello oro">${T("leyenda", "Leyenda")}</span>`);
    return e.join("");
  }

  /* ---------------------------------------------------------------- el reloj y el paso del tiempo */
  function bucle(ts) {
    requestAnimationFrame(bucle);
    if (!est || !m) { ultimoMarco = ts; return; }
    if (online) {          // el reloj es el del servidor: la página no adelanta nada
      est.virtual = online.ahora(); velEfectiva = 1;
      if (ts - ultimaEscena >= 32) { ultimaEscena = ts; pintarEscena(); }   // la carrera, como mucho a 30 fps
      if (ts - ultimoPintado > 200) { ultimoPintado = ts; pintarReloj(); }
      return;
    }
    const dt = Math.min(1000, ts - ultimoMarco); ultimoMarco = ts;
    if (dt <= 0) return;
    let v = est.vel;
    const p = m.proxima, f = M.ventana(p, est.virtual);
    if (f === "corriendo" || f === "terminada") v = Math.min(v, 10);         // la carrera no se acelera más de 10×
    let nuevo = est.virtual + dt * v;
    if (v > 1 && est.virtual < p.hora && nuevo > p.hora) nuevo = p.hora;       // frena en la salida
    velEfectiva = v;
    est.virtual = nuevo;
    let tope = 0;
    while (est.virtual >= m.proxima.hora + C.APLICAR_SEG * 1000 && tope++ < 6) aplicar();
    if (ts - ultimaEscena >= 32) { ultimaEscena = ts; pintarEscena(); }   // la carrera, como mucho a 30 fps
    if (ts - ultimoPintado > 200) { ultimoPintado = ts; pintarReloj(); }
  }

  function aplicar() {
    const prog = m.proxima, n = prog.n;
    const ev = M.avanzar(m, { sims: C.SIMS });
    const res = ev.resultado;
    const msgs = [];
    if (res) {
      est.resultados.unshift(Object.assign({}, res, { tramos: undefined }));
      est.resultados.length = Math.min(est.resultados.length, MAX_RESULTADOS);
    }
    // el pozo se reparte entre todas las apuestas al pozo de esa carrera (aquí, solo las tuyas más el bote)
    const pozoPagos = new Map(), enPozo = est.pendientes.filter(ap => ap.n === n && ap.tipo === "pozo");
    const tribuna = (prog.tribuna || []).map(b => ({ id: "npc", sel: b.sel, monto: b.monto }));
    if (res && enPozo.length) M.pagarPozo(enPozo.map((ap, i) => ({ id: i, sel: ap.sel, monto: ap.monto })).concat(tribuna), res.llegada[0].id).slice(0, enPozo.length).forEach((x, i) => pozoPagos.set(enPozo[i], x.pago));
    const nuevas = [];
    est.pendientes = est.pendientes.filter(ap => {
      if (ap.n !== n) return true;
      if (!res) { est.saldo += ap.monto; est.historial.unshift(Object.assign({}, ap, { gana: false, pago: ap.monto, devuelta: true })); return false; }
      const r = ap.tipo === "pozo" ? { gana: res.llegada[0].id === ap.sel, pago: pozoPagos.get(ap) || 0 } : M.liquidar(ap, res);
      est.historial.unshift(Object.assign({}, ap, { gana: r.gana, pago: r.pago, ganador: res.llegada[0].nombre }));
      // doble: lo ganado no se cobra, pasa a ganador al favorito de la siguiente carrera si todavía se puede apostar
      const fav = r.gana && ap.doble ? M.favoritoDe(m.proxima) : null;
      if (fav && est.virtual < m.proxima.cierre) {
        nuevas.push({ n: m.proxima.n, tipo: "ganador", sel: fav.id, monto: r.pago, cuota: fav.cuota, nombres: [fav.nombre], carrera: m.proxima.nombre });
        msgs.push(`Ganaste ${monedas(r.pago)} tokens (${TIPOS_TXT(ap)}): pasan a ${fav.nombre} en la siguiente (doble)`);
        return false;
      }
      est.saldo += r.pago;
      msgs.push(r.gana ? `Ganaste ${monedas(r.pago)} tokens (${TIPOS_TXT(ap)})` : `Perdiste ${monedas(ap.monto)} tokens (${TIPOS_TXT(ap)})`);
      return false;
    });
    est.pendientes = est.pendientes.concat(nuevas);
    est.historial.length = Math.min(est.historial.length, MAX_HISTORIAL);
    ev.pagos.filter(q => q.dueno === YO).forEach(q => { est.saldo += q.monto; });
    est.avisos = ev.avisos.filter(a => a.dueno === YO).reverse().concat(est.avisos).slice(0, 60);
    const premio = ev.pagos.filter(q => q.dueno === YO && q.monto > 0 && /^Premio/.test(q.concepto)).reduce((t, q) => t + q.monto, 0);
    if (premio) msgs.push(`Tu cuadra cobra ${monedas(premio)} tokens de premios`);
    est.noticias = ev.noticias.slice().reverse().concat(est.noticias).slice(0, MAX_NOTICIAS);
    ev.perfiles.filter(p => p.estado === "retirado" || p.estado === "fallecido").forEach(p => { est.archivo[p.id] = p; });
    const ids = Object.keys(est.archivo);
    if (ids.length > MAX_ARCHIVO) ids.slice(0, ids.length - MAX_ARCHIVO).forEach(i => delete est.archivo[i]);
    nUI = -1; escena = null;
    // a la hora real, un boleto con su sello; con el reloj de prueba acelerado, solo la línea de siempre
    const liqAhora = est.historial.filter(h => h.n === n);
    if (!(velEfectiva <= 1 && mostrarResultado(liqAhora, premio, prog.nombre)) && msgs.length) avisar(msgs.join(" · "), msgs.some(x => x.startsWith("Ganaste")) ? "bien" : "mal");
    guardar();
    pintarTodo();
  }
  const TIPOS_TXT = ap => `${M.TIPOS_APUESTA[ap.tipo].nombre.toLowerCase()} a ${ap.nombres.join(" y ")}`;

  function avisar(texto, clase) {
    const el = $("hipAviso");
    el.textContent = texto; el.className = "hip-aviso " + (clase || "");
    clearTimeout(avisar._t); avisar._t = setTimeout(() => { el.textContent = ""; el.className = "hip-aviso"; }, 9000);
  }

  /* ---------------------------------------------------------------- reloj en pantalla */
  function pintarReloj() {
    const p = m.proxima, f = M.ventana(p, est.virtual);
    document.body.dataset.fase = f;
    let cuenta;
    if (f === "abierta") cuenta = `cierran en ${mmss(p.cierre - est.virtual)}`;
    else if (f === "cerrada") cuenta = `sale en ${mmss(p.hora - est.virtual)}`;
    else if (f === "corriendo") cuenta = mmss(p.hora + C.DURACION_SEG * 1000 - est.virtual);
    else cuenta = `siguiente en ${mmss(p.hora + C.APLICAR_SEG * 1000 - est.virtual)}`;
    textoDe($("hipFase"), FASES[f]);
    textoDe($("hipCuenta"), cuenta);
    $("hipCuenta").dataset.t = cuenta.replace(/^.* /, "");   // en pantallas estrechas el marcador enseña solo la cifra
    textoDe($("hipRelojInfo"), `Carrera n.º ${p.n} · sale a las ${horaTxt(p.hora)} · hora del mundo ${horaTxt(est.virtual)}`);
    pintarSaldo(); alCambiarFase(f); urgencia(f, p); relojInicio();
    if (R && !PLENO) R.momento(new Date(est.virtual).getHours());
    const saltar = $("hipSaltar");
    textoDe(saltar, f === "abierta" || f === "cerrada" ? "Ir a la salida" : f === "corriendo" ? "Saltar la carrera" : "Siguiente carrera");
    $("hipApostar").disabled = f !== "abierta" || !!p.suspendida;
    textoDe($("hipApuestaFlotaDato"), f === "abierta" ? "· cierra en " + mmss(p.cierre - est.virtual) : "· cerradas");
    $("hipVelocidad").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(Number(b.dataset.vel) === est.vel)));
    const aviso = (f === "corriendo" || f === "terminada") && est.vel > 10 ? "Durante la carrera el reloj no pasa de 10×." : "";
    textoDe($("hipRelojNota"), aviso);
  }
  function saltar() {
    const p = m.proxima, f = M.ventana(p, est.virtual);
    if (f === "abierta" || f === "cerrada") est.virtual = p.hora;
    else if (f === "corriendo") est.virtual = p.hora + C.DURACION_SEG * 1000;
    else est.virtual = p.hora + C.APLICAR_SEG * 1000;
    pintarReloj();
  }

  /* ---------------------------------------------------------------- pestaña Carrera */
  function pronosticoTxt(p) {
    return p.pron.filter(x => x.prob > 0).sort((a, b) => b.prob - a.prob).map(x => `<span class="hip-chip">${esc(M.CLIMAS[x.clima].texto)} ${Math.round(x.prob * 100)} %</span>`).join("");
  }
  function pintarPrograma() {
    const p = m.proxima, pista = M.PISTAS[p.pista], G = M.GRADOS[p.grado];
    const humPrev = Math.max(0, Math.min(1, p.mojadoPrevio * 0.7 * (1 - 0.5 * pista.drenaje)));
    const barra = (v, t) => `<span class="hip-barrita" title="${t}: ${Math.round(v * 100)} %"><i style="width:${Math.round(v * 100)}%"></i></span>`;
    poner($("hipPrograma"), `
      <div class="hip-prog-cab">
        <div><p class="hip-grado${G.copa ? " copa" : ""}">${G.copa ? "★ " : ""}${T("grado_" + p.grado, esc(G.nombre))}</p><h2>${esc(p.nombre)}</h2></div>
        <div class="hip-prog-hora"><span>n.º ${p.n}</span><strong>${horaTxt(p.hora)}</strong></div>
      </div>
      <div class="hip-datos">
        <div><span>${T("pista", "Pista")}</span><strong>${esc(pista.nombre)}</strong><small>${T("suelo", esc(pista.suelo))} · ${T("terreno_" + M.etiquetaPista(humPrev), esc(M.etiquetaPista(humPrev)))}</small></div>
        <div><span>${T("distancia", "Distancia")}</span><strong>${p.dist} m</strong><small>${p.dist / 100} ${T("tramo", "tramos")}</small></div>
        <div><span>${T("bolsa", "Bolsa")}</span><strong>${monedas(p.bolsa)}</strong><small>reparto entre los 5 primeros</small></div>
        <div><span>Pista en detalle</span><small class="hip-barras">${T("curvas", "Curvas")} ${barra(pista.curvas, "Curvas")} ${T("cuestas", "Cuestas")} ${barra(pista.cuestas, "Cuestas")} ${T("drenaje", "Drenaje")} ${barra(pista.drenaje, "Drenaje")}</small></div>
      </div>
      ${p.patrocinio ? `<p class="hj-prog-pat">Patrocina ${cuadraTxt(p.patrocinio.dueno)}: ${monedas(p.patrocinio.monto)} tokens más en la bolsa.</p>` : ""}
      ${G.copa ? `<p class="hip-copa-nota"><strong>${esc(G.nombre)}.</strong> Corren las mejores del mundo (el ${Math.round(G.copa.top * 100)} % mejor valorado) y la bolsa es de ${monedas(p.bolsa)}: ${monedas(Math.round(p.bolsa * 0.5))} para quien gane. Inscribir cuesta ${monedas(M.inscripcionDe(G))}.</p>` : ""}
      ${pista.arcana ? `<p class="hip-arcana"><strong>${T("arcana", "Pista arcana")} · ${esc(M.REGLAS_ARCANAS[pista.arcana].nombre)}.</strong> ${esc(M.REGLAS_ARCANAS[pista.arcana].texto)} Las criaturas con núcleo responden mejor aquí.</p>` : ""}
      <div class="hip-pron"><span>${T("pronostico", "Pronóstico")}</span>${pronosticoTxt(p)}</div>
      ${p.rumores.length ? `<ul class="hip-rumores">${p.rumores.map(r => `<li>${esc(r.texto)}</li>`).join("")}</ul>` : ""}
      ${p.suspendida ? '<p class="hip-vacio">No hay criaturas en condiciones de correr. La carrera se aplaza.</p>' : ""}`);
  }

  /* Las copas de la semana: las que caen en los próximos dos días, con lo que pide cada una y cuáles de tus criaturas llegan */
  function pintarCopas() {
    const el = $("hipCopas"); if (!el) return;
    let cal = [], mias = [];
    try { cal = (online ? online.calendario() : apiLocal.calendario()).filter(x => x.copa); mias = online ? online.mias() : apiLocal.mias(); } catch (e) { /* aún sin datos */ }
    const hora = new Date(Date.UTC(2026, 0, 5, C.HORA_COPAS)).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" });
    const dia = ms => new Date(ms).toLocaleDateString("es", { weekday: "long", day: "numeric" }) + ", " + horaTxt(ms);
    const items = cal.map(x => {
      const G = M.GRADOS[x.grado], llegan = mias.filter(e => ((e.c && e.c.copas) || []).includes(x.grado));
      return `<li class="hip-copa-item ${x.grado}"><div class="hip-copa-cab"><span class="hip-sello copa">★ ${esc(x.gradoNombre)}</span><strong>${esc(x.nombre)}</strong></div>
        <div class="hip-copa-datos"><span>${esc(dia(x.hora))}</span><span>${x.dist} m</span><span>${T("bolsa", "Bolsa")} <b>${monedas(x.bolsa)}</b></span><span>Inscribir <b>${monedas(x.inscripcion)}</b></span></div>
        <small>Solo el ${Math.round(G.copa.top * 100)} % mejor valorado del mundo, con al menos ${G.copa.salidas} salidas. ${mias.length ? (llegan.length ? `Llegan: ${llegan.map(e => esc(e.p.nombre)).join(", ")}.` : "Ninguna de las tuyas llega ahora mismo.") : ""}</small></li>`;
    }).join("");
    poner(el, `<h3>Copas de la semana</h3>
      <p class="hip-nota">Cada semana: el miércoles la Copa de Bronce, el viernes la de Plata y el domingo la de Oro (una de cada cuatro semanas, la de las Leyendas), a las ${hora} de tu hora. Solo corren las criaturas mejor valoradas del mundo. Pagan mucho más que un Gran Premio y su inscripción es más cara cuanto mayor es la copa. Se pueden inscribir con dos días de antelación desde Mi cuadra.</p>
      ${items ? `<ul class="hip-copa-lista">${items}</ul>` : '<p class="hip-vacio">No hay ninguna copa en los próximos dos días.</p>'}`);
  }

  function pintarTribuna() {
    const el = $("hipTribuna"); if (!el) return;
    const NPC = window.HipodromoNPC, ap = tribunaVisible(), tot = ap.reduce((t, b) => t + b.monto, 0);
    if (!NPC || !m.proxima || !m.proxima.tribuna) { poner(el, ""); el.classList.add("hidden"); return; }
    el.classList.remove("hidden");
    const items = ap.slice().reverse().slice(0, 8).map(b => `<li><strong>${esc(b.quien)}</strong> ${monedas(b.monto)} al pozo por <button type="button" class="hip-enlace" data-ficha="${b.sel}">${esc(b.criatura)}</button></li>`).join("");
    poner(el, `<h3>En la tribuna</h3>
      <p class="hip-nota">En la tribuna también se juega al pozo. Lo que ponen cuenta en el reparto igual que lo tuyo, y las apuestas van llegando durante la hora.</p>
      ${items ? `<ul class="hip-lista-apuestas hip-tribuna">${items}</ul><p class="hip-nota">${ap.length} ${ap.length === 1 ? "apuesta" : "apuestas"} de la tribuna, ${monedas(tot)} tokens en total.</p>` : '<p class="hip-vacio">Todavía no ha apostado nadie de la tribuna.</p>'}`);
  }
  /* Las cuadras del mundo: quién es cada personaje, qué criaturas tiene y cuánto hay en su caja */
  function pintarCuadrasNpc() {
    const el = $("hipCuadrasNpc"); if (!el) return;
    const NPC = window.HipodromoNPC, vivo = (m.proxima && m.proxima.cuadrasNpc) || [];
    if (!NPC || !vivo.length) { poner(el, ""); el.classList.add("hidden"); return; }
    el.classList.remove("hidden");
    const tarjetas = vivo.map(P => {
      const cri = P.criaturas.map(id => perfilDe(id)).filter(Boolean);
      return `<li class="hip-npc"><div class="hip-npc-cab"><strong>${esc(P.nombre)}</strong><small>${esc(P.apodo)}${P.cuadra ? " · " + esc(P.cuadra) : " · de la grada"}${P.activo === false ? " · descansando" : ""}</small></div>
        <p class="hip-npc-lema">«${esc(P.lema)}»</p><p class="hip-nota">${esc(P.bio)}</p>
        <p class="hip-npc-pie"><span>Caja: <b>${monedas(P.saldo)}</b></span>${P.cuadra ? `<span>${cri.length ? cri.map(p => `<button type="button" class="hip-enlace" data-ficha="${p.id}">${esc(p.nombre)}</button>`).join(", ") : "sin criaturas ahora"}</span>` : "<span>apuesta al pozo</span>"}</p></li>`;
    }).join("");
    poner(el, `<h3>Las cuadras del mundo</h3><p class="hip-nota">Dueños y aficionados del hipódromo. Cada uno tiene su caja y juega con las mismas reglas que tú. Sus criaturas corren en los mismos campos que las demás.</p><ul class="hip-npc-lista">${tarjetas}</ul>`);
  }

  function pintarInscritos() {
    const p = m.proxima, sec = p.secreto;
    const menor = p.entrantes.reduce((a, e) => (e.gan < a ? e.gan : a), Infinity);
    const items = p.entrantes.map((e, k) => {
      const per = perfilDe(e.id); if (!per) return "";
      const fav = est.favoritos.includes(e.id), real = sec && sec.pReal ? sec.pReal.gan[k] : null, mia = e.dueno && soyYo(e.dueno.id);
      const sellos = (e.gan === menor ? '<span class="hip-sello oro">Favorita</span>' : "") + (e.dueno ? `<span class="hip-sello${mia ? "" : " gris"} hj-cuadra">${casaca(e.dueno.divisa, "mini")}${mia ? "★ Tuya" : "cuadra de " + esc(e.dueno.nombre || "otro jugador")}</span>` : "");
      return `<li class="hip-insc${mia ? " mia" : ""}${e.gan === menor ? " favorita" : ""}">
        <span class="hip-insc-pta" title="Puerta de salida">${e.puerta}</span>
        <div class="hip-insc-fig">${D.silueta(per, { clase: "hip-mini" })}</div>
        <div class="hip-insc-info">
          <div class="hip-insc-nombre"><button type="button" class="hip-enlace" data-ficha="${e.id}">${fav ? "♥ " : ""}${esc(per.nombre)}</button>${sellos}</div>
          <small>${sexoTxt(per)} · ${T("etapa", esc(per.etapa))} · ${edadTxt(per)}${per.arquetipo ? " · " + T("arq_" + norm(per.arquetipo), esc(per.arquetipo)) : ""}</small>
          <div class="hip-insc-meta">${estrellasTxt(per.estrellas)}<span class="hip-insc-rec">${per.salidas ? `${per.salidas} salidas · ${per.vic}-${per.seg}-${per.ter}` : "debuta"}</span><span class="hip-insc-ult">${per.ultimas.slice(0, 4).map(chipPuesto).join("") || ""}</span></div>
          ${oculto && real != null ? `<small class="hip-oculto-col">Real ${coma(real * 100, 1)} % · vale ${coma(real * e.gan, 2)}</small>` : ""}
        </div>
        <button type="button" class="hip-cuota-btn hip-insc-cuota" data-apostar="${e.id}" aria-label="Apostar a ${esc(per.nombre)}, cuota ${M.fmtCuota(e.gan)}"><span>Ganador</span><strong>${M.fmtCuota(e.gan)}</strong><small>${T("podio", "podio")} ${M.fmtCuota(e.pod)}</small></button>
      </li>`;
    }).join("");
    poner($("hipInscritos"), `<ol class="hip-insc-lista">${items}</ol>`);
  }

  /* boleto de apuesta: junto a las inscritas en pantalla ancha; en pantalla estrecha, una hoja que sube desde abajo */
  const esMovil = () => window.matchMedia("(max-width: 959px)").matches;
  function abrirBoleto(si) {
    $("hipPanelApuesta").classList.toggle("abierta", si);
    $("hipApuestaFlota").setAttribute("aria-expanded", String(si));
    document.body.classList.toggle("hip-con-boleto", si && esMovil());
  }

  // en pantalla estrecha el boleto se cierra solo y la confirmación queda arriba
  function cerrarBoletoTrasApostar(texto) { if (!esMovil()) return; avisar(texto, "bien"); setTimeout(() => abrirBoleto(false), 1200); }

  /* panel de apuestas */
  /* Lo que hay apostado ahora al pozo de la carrera que viene, por criatura: del servidor, o de tus apuestas en modo local */
  /* Las apuestas que ya ha hecho la tribuna (los personajes del hipódromo, js/hipodromo-npc.js): van llegando a lo largo de la hora, cada una a su hora */
  function tribunaVisible() {
    const t = (m.proxima && m.proxima.tribuna) || [], ahora = online ? online.ahora() : est.virtual;
    return t.filter(b => b.hora <= ahora);
  }
  function pozosAhora() {
    const t = {};
    if (online && est.pozos) Object.keys(est.pozos).forEach(k => { t[k] = est.pozos[k]; });
    else est.pendientes.filter(a => a.n === m.proxima.n && a.tipo === "pozo").forEach(a => { t[a.sel] = (t[a.sel] || 0) + a.monto; });
    tribunaVisible().forEach(b => { t[b.sel] = (t[b.sel] || 0) + b.monto; });
    return t;
  }
  function opcionesApuesta(tipo, quitar) {
    const p = m.proxima, pz = tipo === "pozo" ? pozosAhora() : null;
    return p.entrantes.filter(e => e.id !== quitar).map(e => `<option value="${e.id}">${e.puerta}. ${esc(e.nombre)}${tipo === "exacta" ? "" : tipo === "pozo" ? " (pozo " + monedas(pz[e.id] || 0) + ")" : " (" + M.fmtCuota(tipo === "podio" ? e.pod : e.gan) + ")"}</option>`).join("");
  }
  function pintarPanelApuesta(reset) {
    const tipo = $("hipTipo").value, a = $("hipSel1"), b = $("hipSel2");
    const v1 = a.value, v2 = b.value;
    if (reset || a._tipo !== tipo || a._n !== m.proxima.n) {
      a.innerHTML = opcionesApuesta(tipo); a._tipo = tipo; a._n = m.proxima.n;
      if (v1 && [...a.options].some(o => o.value === v1) && !reset) a.value = v1;
    }
    $("hipSel2Caja").classList.toggle("hidden", tipo !== "exacta");
    $("hipDobleCaja").classList.toggle("hidden", tipo !== "ganador");
    if (tipo !== "ganador") $("hipDoble").checked = false;
    if (tipo === "pozo" && a._pozo !== JSON.stringify(pozosAhora())) { a._pozo = JSON.stringify(pozosAhora()); const v = a.value; a.innerHTML = opcionesApuesta(tipo); if (v) a.value = v; }
    $("hipSel1Etiqueta").textContent = tipo === "exacta" ? "Primero" : "Criatura";
    if (tipo === "exacta") {
      b.innerHTML = opcionesApuesta(tipo, Number(a.value));
      if (v2 && [...b.options].some(o => o.value === v2) && v2 !== a.value) b.value = v2;
    }
    pintarCuotaApuesta();
  }
  function seleccion() {
    const tipo = $("hipTipo").value, a = Number($("hipSel1").value), b = Number($("hipSel2").value);
    return { tipo, sel: tipo === "exacta" ? [a, b] : a };
  }
  /* El retrato de la criatura (o las dos, en la exacta) a la que se apuesta: dibujo quieto, de qué viene y qué piensa el mercado. Para pensárselo antes de apostar. */
  function retratoApuesta(id, tipo, orden) {
    const p = m.proxima, e = p.entrantes.find(x => x.id === id), per = e && perfilDe(id);
    if (!e || !per) return "";
    const menor = p.entrantes.reduce((a, x) => (x.gan < a ? x.gan : a), Infinity);
    const cuota = tipo === "podio" ? e.pod : e.gan, prob = cuota ? Math.min(99, Math.round(100 / cuota)) : null;
    const mias = est.pendientes.filter(a => a.n === p.n && (a.tipo === "exacta" ? a.sel.includes(id) : a.sel === id)).reduce((t, a) => t + a.monto, 0);
    const sellos = (e.gan === menor ? '<span class="hip-sello oro">Favorita</span>' : "") + (e.dueno && soyYo(e.dueno.id) ? '<span class="hip-sello">★ Tuya</span>' : "");
    return `<figure class="hip-retrato">
      <div class="hip-retrato-fig">${D.silueta(per, { clase: "hip-silueta mediana" })}<span class="hip-retrato-pta" title="Puerta de salida">${e.puerta}</span></div>
      <figcaption>
        ${orden ? `<small class="hip-retrato-orden">${orden}</small>` : ""}
        <strong><button type="button" class="hip-enlace" data-ficha="${id}">${esc(per.nombre)}</button></strong>${sellos}
        <small>${sexoTxt(per)} · ${T("etapa", esc(per.etapa))} · ${edadTxt(per)}</small>
        <span class="hip-retrato-datos">${estrellasTxt(per.estrellas)} <span>${per.salidas ? `${per.salidas} salidas · ${per.vic}-${per.seg}-${per.ter}` : "debuta"}</span></span>
        <span class="hip-retrato-ult">${per.ultimas.slice(0, 5).map(chipPuesto).join("")}</span>
        ${prob != null && tipo !== "exacta" && tipo !== "pozo" ? `<small>El mercado le da ${prob} % de ${tipo === "podio" ? "llegar entre las tres primeras" : "ganar"}.</small>` : ""}
        ${mias ? `<small class="hip-retrato-ya">Ya llevas ${monedas(mias)} tokens apostados con ella.</small>` : ""}
      </figcaption></figure>`;
  }
  function pintarFoto() {
    const { tipo, sel } = seleccion();
    poner($("hipFoto"), tipo === "exacta" ? retratoApuesta(sel[0], tipo, "Primero") + retratoApuesta(sel[1], tipo, "Segundo") : retratoApuesta(sel, tipo, ""));
  }
  /* Toda apuesta pide confirmación: «Apostar» se cambia por «¿Seguro? Sí / No» en el mismo sitio. Si cambias algo del boleto mientras tanto, se vuelve a pedir. */
  let confirmando = null;   // la firma de la apuesta que se está confirmando (tipo, criaturas, importe y doble)
  let temporizadorConfirma = null;
  const firmaDe = (tipo, sel, monto, doble) => tipo + "/" + (tipo === "exacta" ? sel : [sel]).join() + "/" + monto + "/" + !!doble;
  function pedirConfirmacion(firma) {
    confirmando = firma;
    $("hipApostar").classList.add("hidden"); $("hipConfirma").classList.remove("hidden");
    $("hipConfirmaSi").focus();
    clearTimeout(temporizadorConfirma); temporizadorConfirma = setTimeout(cancelarConfirmacion, 10000);
  }
  function cancelarConfirmacion() {
    confirmando = null; clearTimeout(temporizadorConfirma);
    $("hipConfirma").classList.add("hidden"); $("hipApostar").classList.remove("hidden");
  }
  function pintarCuotaApuesta() {
    const { tipo, sel } = seleccion(), monto = Math.floor(Number($("hipMonto").value) || 0);
    pintarFoto();
    if (confirmando && confirmando !== firmaDe(tipo, sel, monto, tipo === "ganador" && $("hipDoble").checked)) cancelarConfirmacion();
    const cuota = tipo === "pozo" ? (M.cuotaApuesta(m.proxima, tipo, sel) === null ? null : M.cuotaPozo(pozosAhora(), sel, Math.max(1, monto))) : M.cuotaApuesta(m.proxima, tipo, sel);
    textoDe($("hipCuotaApuesta"), cuota ? (tipo === "pozo" ? "≈ " : "") + M.fmtCuota(cuota) : "-");
    textoDe($("hipPosible"), cuota && monto > 0 ? monedas(monto * cuota) : "-");
    textoDe($("hipTipoAyuda"), M.TIPOS_APUESTA[tipo].texto);
    // lo que se juega, dicho claro: lo que pierdes, lo que ganas y cuánto es de tus tokens
    const riesgo = $("hipRiesgo");
    if (cuota && monto > 0) {
      const parte = est.saldo > 0 ? Math.round(100 * monto / est.saldo) : 100;
      riesgo.innerHTML = `Si pierdes, te quedas con <strong>${monedas(Math.max(0, est.saldo - monto))}</strong>. Si aciertas, ganas <strong>+${monedas(monto * cuota - monto)}</strong>.` + (parte >= 30 ? ` <span class="hip-riesgo-aviso">Es el ${Math.min(100, parte)} % de tus tokens.</span>` : "");
      riesgo.classList.toggle("alto", parte >= 30);
    } else { riesgo.textContent = ""; riesgo.classList.remove("alto"); }
  }
  async function apostar() {
    const p = m.proxima, f = M.ventana(p, est.virtual), msg = $("hipApuestaMsg");
    const falla = t => { msg.textContent = t; msg.className = "hip-aviso mal"; };
    if (f !== "abierta") return falla("Las apuestas de esta carrera están cerradas.");
    const { tipo, sel } = seleccion(), monto = Math.floor(Number($("hipMonto").value) || 0);
    if (!(monto >= 1)) return falla("Pon un importe de al menos 1 token.");
    if (monto > est.saldo) return falla("No tienes tantos tokens.");
    const cuotaFija = M.cuotaApuesta(p, tipo, sel), doble = tipo === "ganador" && $("hipDoble").checked;
    if (cuotaFija === null) return falla(tipo === "exacta" ? "Elige dos criaturas distintas." : "Esa criatura no corre.");
    const cuota = tipo === "pozo" ? M.cuotaPozo(pozosAhora(), sel, monto) : cuotaFija;
    const ids = tipo === "exacta" ? sel : [sel];
    const firma = firmaDe(tipo, sel, monto, doble);
    if (confirmando !== firma) { pedirConfirmacion(firma); return; }   // primero «¿Seguro?»; con el Sí vuelve aquí y apuesta
    cancelarConfirmacion();
    if (online) {
      window.HipEspera.poner($("hipApostar"), "Apostando...");
      let r; try { r = await online.apostar(p.n, tipo, sel, monto, doble); } finally { window.HipEspera.quitar($("hipApostar")); }
      if (!r.ok) return falla(r.error || "No se pudo apostar.");
      msg.textContent = `Apuesta hecha: ${M.TIPOS_APUESTA[tipo].nombre.toLowerCase()} a ${ids.map(nombreDe).join(" y ")}, ${monedas(monto)} tokens a ${tipo === "pozo" ? "≈ " : ""}${M.fmtCuota(Number(r.cuota))}${doble ? " (doble)" : ""}.`;
      msg.className = "hip-aviso bien"; sellar();
      pintarPendientesCarrera(); pintarApuestas(); pintarReloj(); pintarCuotaApuesta();
      cerrarBoletoTrasApostar(msg.textContent);
      return;
    }
    est.saldo -= monto;
    est.pendientes.push({ n: p.n, tipo, sel, monto, cuota, nombres: ids.map(nombreDe), carrera: p.nombre, doble });
    guardar();
    msg.textContent = `Apuesta hecha: ${M.TIPOS_APUESTA[tipo].nombre.toLowerCase()} a ${ids.map(nombreDe).join(" y ")}, ${monedas(monto)} tokens a ${tipo === "pozo" ? "≈ " : ""}${M.fmtCuota(cuota)}${doble ? " (doble)" : ""}.`;
    msg.className = "hip-aviso bien"; sellar();
    pintarPendientesCarrera(); pintarApuestas(); pintarReloj(); pintarCuotaApuesta();
    cerrarBoletoTrasApostar(msg.textContent);
  }
  function pintarPendientesCarrera() {
    const mias = est.pendientes.filter(a => a.n === m.proxima.n);
    poner($("hipMias"), mias.length ? `<h3>Tus apuestas en esta carrera</h3><ul class="hip-lista-apuestas">${mias.map(a => `<li><strong>${esc(M.TIPOS_APUESTA[a.tipo].nombre)}${a.doble ? " doble" : ""}</strong> ${esc(a.nombres.join(" y "))} · ${monedas(a.monto)} a ${a.tipo === "pozo" ? "≈ " : ""}${M.fmtCuota(a.cuota)} <small>(si acierta, ${a.tipo === "pozo" ? "unas " : ""}${monedas(a.monto * a.cuota)})</small></li>`).join("")}</ul>` : "");
  }

  function tablaResultado(res) {
    return `<table class="hip-tabla"><thead><tr><th>Pos.</th><th>Criatura</th><th>Tiempo</th><th class="hip-col-extra">${T("margen", "Distancia")}</th><th>${T("cuota", "Cuota")}</th><th class="hip-col-extra">${T("bolsa", "Premio")}</th></tr></thead><tbody>${res.llegada.map(l => `<tr>
      <td class="hip-puerta">${l.pos}</td><td>${nombreBtn(l.id, l.nombre)}${l.lesion ? ` <span class="hip-sello rojo">${T("lesion", "lesión")}</span>` : ""}${l.id === res.favorito ? ` <span class="hip-sello">${T("favorito", "favorito")}</span>` : ""}</td>
      <td>${M.fmtTiempo(l.t)}</td><td class="hip-col-extra">${l.pos === 1 ? "-" : "+" + coma(l.margen, 1) + " cuerpos"}</td><td class="hip-cuota">${M.fmtCuota(l.cuota)}</td><td class="hip-cuota hip-col-extra">${l.premio ? monedas(l.premio) : ""}</td></tr>`).join("")}</tbody></table>${res.fotoMeta ? '<p class="hip-nota">Foto de meta: ganó por un hocico.</p>' : ""}`;
  }
  function pintarUltimo() {
    const res = est.resultados[0];
    if (!res) { poner($("hipUltimo"), '<p class="hip-vacio">Todavía no se ha corrido ninguna carrera en este mundo.</p>'); return; }
    const mias = est.historial.filter(h => h.n === res.n);
    poner($("hipUltimo"), `<div class="hip-ultimo-cab"><h3>${esc(res.nombre)}</h3><span>n.º ${res.n} · ${res.dist} m · ${esc(M.PISTAS[res.pista].nombre)} · terreno ${esc(res.estadoPista)} · ${esc(M.CLIMAS[res.clima].texto)}</span></div>${tablaResultado(res)}
      ${mias.length ? `<ul class="hip-lista-apuestas">${mias.map(h => `<li class="${h.devuelta ? "" : h.gana ? "gana" : "pierde"}">${esc(M.TIPOS_APUESTA[h.tipo].nombre)} a ${esc(h.nombres.join(" y "))}: ${h.devuelta ? "devuelta" : h.gana ? "ganaste " + monedas(h.pago) : "perdiste " + monedas(h.monto)}</li>`).join("")}</ul>` : ""}`);
  }

  /* ---------------------------------------------------------------- la carrera en pista */
  function metrosEn(tramos, T) {
    const n = tramos.length;
    if (T <= 0) return 0;
    if (T >= tramos[n - 1]) return n * 100;
    let s = 0; while (s < n && tramos[s] <= T) s++;
    const t0 = s === 0 ? 0 : tramos[s - 1], t1 = tramos[s];
    return (s + (T - t0) / (t1 - t0)) * 100;
  }
  function construirEscena(res) {
    const p = m.proxima;
    const ultimo = Math.max.apply(null, res.llegada.map(l => l.t));
    const carriles = p.entrantes.map(e => {
      const per = perfilDe(e.id), l = res.llegada.find(x => x.id === e.id);
      return { id: e.id, nombre: e.nombre, puerta: e.puerta, per, tramos: res.tramos[e.id], pos: l.pos, t: l.t };
    });
    if (escena && escena.pista) escena.pista.destruir();
    const marcadas = new Set();   // las criaturas por las que apostaste llevan su nombre a la vista
    est.pendientes.filter(a => a.n === p.n).forEach(a => carriles.forEach(c => { if (a.nombres.includes(c.nombre)) marcadas.add(c.id); }));
    $("hipPista")._h = null;
    const suelo = (M.PISTAS && M.PISTAS[res.pista]) ? M.PISTAS[res.pista] : null;
    const pista = HipodromoPista.crear($("hipPista"), { res, carriles, ultimo, D, marcadas, suelo: suelo ? suelo.suelo : "hierba", cuestas: suelo ? suelo.cuestas : 0, arcana: suelo ? suelo.arcana : null, zonas: suelo && suelo.arcana ? M.zonasArcanas(suelo.arcana, res.n, res.dist / 100) : [] });
    escena = { n: p.n, carriles, dist: res.dist, res, pista, resFinal: false };
    $("hipEscenaTitulo").textContent = `${res.nombre} · ${res.dist} m · terreno ${res.estadoPista} · ${M.CLIMAS[res.clima].texto}`;
    $("hipEscenaRes").innerHTML = "";
  }
  function pintarEscena() {
    const p = m.proxima, caja = $("hipEscena");
    const visible = est.virtual >= p.hora && p.secreto && p.secreto.res;
    caja.classList.toggle("hidden", !visible);
    if (!visible) return;
    if (!escena || escena.n !== p.n) construirEscena(p.secreto.res);
    const el = Math.max(0, (est.virtual - p.hora) / 1000);
    const r = escena.pista.dibujar(el);
    textoDe($("hipEscenaProgreso"), r.fin ? "Meta" : `${Math.min(escena.dist, Math.round(r.metrosLider / 10) * 10)} m de ${escena.dist} m`);
    if (r.hecho && !escena.resFinal) { escena.resFinal = true; $("hipEscenaRes").innerHTML = tablaResultado(escena.res); }
  }

  /* ---------------------------------------------------------------- pestaña Criaturas y ficha */
  function listaCriaturas() {
    const todas = online ? online.perfiles() : m.vivos.concat(m.criadores).map(c => M.perfil(m, c)).concat(Object.values(est.archivo));
    todas.forEach(p => D.registrar(p));   // el dibujo hereda los rasgos por linaje: que conozca a toda la familia
    const q = norm(filtros.q.trim());
    const pasa = p => {
      const e = edadDe(p);
      switch (filtros.estado) {
        case "pista": if (!(p.estado === "activo" && e >= C.DEBUT && !p.lesion)) return false; break;
        case "lesionadas": if (!(p.estado === "activo" && p.lesion)) return false; break;
        case "jovenes": if (!(p.estado === "activo" && e < C.DEBUT)) return false; break;
        case "criadoras": if (p.estado !== "criador") return false; break;
        case "retiradas": if (!(p.estado === "retirado" || p.estado === "fallecido")) return false; break;
        case "leyendas": if (!p.leyenda) return false; break;
        case "favoritas": if (!est.favoritos.includes(p.id)) return false; break;
        default: break;
      }
      return !q || norm(p.nombre).includes(q);
    };
    const orden = { vic: (a, b) => b.vic - a.vic || b.premios - a.premios, prem: (a, b) => b.premios - a.premios, sal: (a, b) => b.salidas - a.salidas, edad: (a, b) => b.nac - a.nac, nombre: (a, b) => a.nombre.localeCompare(b.nombre, "es") }[filtros.orden];
    return todas.filter(pasa).sort(orden);
  }
  function tarjetaCria(p) {
    const fav = est.favoritos.includes(p.id);
    return `<button type="button" class="hip-cria" data-ficha="${p.id}">${D.silueta(p, { clase: "hip-silueta mediana" })}
      <strong>${fav ? "♥ " : ""}${esc(p.nombre)}</strong>
      <small>${sexoTxt(p)} · ${T("etapa", esc(p.etapa))} · ${T("generacion", "gen.")} ${p.gen}</small>
      <span class="hip-cria-record">${p.salidas ? `${p.salidas} salidas · ${p.vic}-${p.seg}-${p.ter}` : "sin salidas"}</span>
      ${estrellasTxt(p.estrellas)}<span class="hip-sellos">${etiquetasEstado(p)}</span>${(p.mut || []).some(id => window.HipodromoRasgos.MUT[id] && window.HipodromoRasgos.MUT[id].g) ? '<span class="hip-sello oro" title="Trae una mutación grande">✦ mutación</span>' : ""}</button>`;
  }
  function pintarCriaturas() {
    const l = listaCriaturas();
    poner($("hipCriaCuenta"), `${l.length} ${l.length === 1 ? "criatura" : "criaturas"}`);
    poner($("hipCriaLista"), l.slice(0, mostrarMas).map(tarjetaCria).join("") || '<p class="hip-vacio">No hay criaturas que coincidan.</p>');
    $("hipCriaMas").classList.toggle("hidden", l.length <= mostrarMas);
  }

  /* Rasgos de la criatura: los que hacen algo en la carrera llevan su efecto escrito; los demás son adorno */
  function rasgosHtml(p) {
    const lista = D.rasgosDetalle(p), mu = D.mutacionesDetalle(p), ma = D.maniasDetalle(p);
    const con = lista.filter(x => x.hace);
    let h = "";
    if (lista.length) h += `<p class="hip-rasgos">${lista.map(x => `<span class="hip-rasgo${x.hace ? " activo" : ""}" ${x.hace ? `title="${esc(x.hace)}"` : ""}>${esc(x.texto)}</span>`).join(" ")}</p>` +
      (con.length ? `<ul class="hip-rasgos-hace">${con.map(x => `<li><strong>${esc(x.texto)}.</strong> ${esc(x.hace)}</li>`).join("")}</ul>` : "");
    // mutaciones (✦ las grandes) y carácter: de los padres o nuevas; lo que hacen, escrito
    if (mu.length || ma.length || p.consanguinea) {
      const ficha = (x, clase) => `<span class="${clase} ${x.tipo}${x.grande ? " grande" : ""}" title="${esc(x.hace)}">${x.grande ? "✦ " : ""}${esc(x.texto)}</span>`;
      h += `<p class="hip-chips">${mu.map(x => ficha(x, "hip-mut")).concat(ma.map(x => ficha(x, "hip-mania"))).join(" ")}${p.consanguinea ? ' <span class="hip-mut tara" title="Sus padres eran parientes cercanos">consanguínea</span>' : ""}</p>` +
        `<ul class="hip-rasgos-hace">${mu.concat(ma).map(x => `<li><strong>${esc(x.texto)}.</strong> ${esc(x.hace)}</li>`).join("")}</ul>`;
    }
    return h;
  }
  function duenoHtml(p) {
    const corro = p.subasta ? ` Está en el corro de subastas: ${p.subasta.pujador ? `manda una puja de ${monedas(p.subasta.puja)} tokens` : `sale por ${monedas(p.subasta.min)} tokens`}. <button type="button" class="hip-boton chico" data-ir="subastas" data-cierra-ficha>Ir al corro</button>` : "";
    if (p.dueno) return `<section class="hip-ficha-sec"><h3>Cuadra</h3><p>${casaca(p.dueno.divisa, "media", "Divisa de la cuadra")} De ${esc(p.dueno.nombre || "otro jugador")}${soyYo(p.dueno.id) ? " (es tuya)" : ""}.${corro}${p.montaPrecio && p.estado === "criador" ? ` Monta: ${monedas(p.montaPrecio)} tokens.` : ""}</p></section>`;
    if (corro) return `<section class="hip-ficha-sec"><h3>Cuadra</h3><p>Sin dueño.${corro}</p></section>`;
    if (p.precio) return `<section class="hip-ficha-sec"><h3>Cuadra</h3><p>Sin dueño. A la venta por ${monedas(p.precio)} tokens. <button type="button" class="hip-boton chico" data-ir-cuadra>Ir al mercado</button></p></section>`;
    if (p.montaPrecio) return `<section class="hip-ficha-sec"><h3>Cuadra</h3><p>En la cría. Monta: ${monedas(p.montaPrecio)} tokens.</p></section>`;
    return "";
  }
  function fichaHtml(p) {
    const c = online ? null : M.buscar(m, p.id), apt = p.aptitudes;
    const nombres = { firme: "Firme", bueno: "Bueno", blando: "Blando", pesado: "Pesado" };
    const fav = est.favoritos.includes(p.id);
    const lesion = p.lesion ? `<p class="hip-nota rojo">${esc(p.lesion.tipo)} (${esc(p.lesion.gravedad)})${p.lesion.gravedad === "grave" ? "" : `, vuelve en unas ${Math.max(1, p.lesion.hasta - m.n)} carreras`}.</p>` : "";
    const apuestas = est.historial.filter(h => h.nombres.includes(p.nombre)), apostado = apuestas.reduce((a, h) => a + h.monto, 0), cobrado = apuestas.reduce((a, h) => a + h.pago, 0);
    const linaje = !p.padre && !p.madre ? `<span class="hip-sin">${p.gen === 1 ? "Fundadora: no se conocen sus padres." : "Llegó de otra región: no se conocen sus padres."}</span>` : `Padre: ${p.padre ? nombreBtn(p.padre.id, p.padre.nombre) : '<span class="hip-sin">desconocido</span>'} · Madre: ${p.madre ? nombreBtn(p.madre.id, p.madre.nombre) : '<span class="hip-sin">desconocida</span>'}`;
    let ocultoHtml = "";
    if (oculto) {
      if (c) {
        const base = M._interno.statsBase(c);
        ocultoHtml = `<section class="hip-ficha-sec hip-oculto-col"><h3>Lo oculto</h3>
          <p>Rating real ${Math.round(c.rating)} · forma ${coma(c.forma, 2)} · fatiga ${Math.round(c.fatiga)} · fragilidad ${coma(M._interno.fragilidad(c), 2)} · ritmo ${coma(c.ritmo, 2)}</p>
          <p>Capacidades: ${M.STATS.map(s => `${s} ${Math.round(base[s])} (talento ${coma(c.talento[s], 1)})`).join(" · ")}</p>
          <p>Genes: ${M.GENES.map(g => `${g} ${coma(c.genes[g], 2)}`).join(" · ")}</p></section>`;
      } else ocultoHtml = '<section class="hip-ficha-sec hip-oculto-col"><h3>Lo oculto</h3><p>Ya no está en el mundo, no se guardan sus datos secretos.</p></section>';
    }
    return `<div class="hip-ficha-cab">
        <div class="hip-ficha-dibujo">${D.silueta(p, { clase: "hip-silueta grande" })}</div>
        <div class="hip-ficha-titulo"><h2>${esc(p.nombre)}</h2>
          <p>${sexoTxt(p)} · ${T("etapa", esc(p.etapa))} · ${edadTxt(p)} · ${T("generacion", "generación")} ${p.gen}${p.arquetipo ? " · " + T("arq_" + norm(p.arquetipo), esc(p.arquetipo)) : ""}</p>
          ${rasgosHtml(p)}
          <p class="hip-sellos">${etiquetasEstado(p)}${p.etiquetas.filter(t => t !== "Leyenda").map(t => `<span class="hip-sello">${T(window.HipodromoGlosario ? window.HipodromoGlosario.claveEtiqueta(t) : null, esc(t.replace(/^Se crece en/, "Rinde mejor en")))}</span>`).join("")}</p>
          <button type="button" class="hip-boton" data-favorito="${p.id}" aria-pressed="${fav}">${fav ? "♥ En favoritas" : "♡ Seguir"}</button></div></div>
      ${lesion}
      <div class="hip-datos"><div><span>Salidas</span><strong>${p.salidas}</strong><small>${p.vic} victorias · ${p.seg} segundos · ${p.ter} terceros</small></div>
        <div><span>Premios</span><strong>${monedas(p.premios)}</strong><small>${p.gp ? p.gp + (p.gp > 1 ? " Grandes Premios" : " Gran Premio") : "sin Grandes Premios"}${p.copas ? " · " + p.copas + (p.copas > 1 ? " copas" : " copa") : ""}</small></div>
        <div><span>${T("valoracion", "Valoración")}</span><strong>${estrellasTxt(p.estrellas)}</strong><small>${p.estilo ? T("estilo", esc(p.estilo)) : "estilo por conocer"}</small></div>
        <div><span>${T("tipo_dist", "Tipo")}</span><strong>${esc(p.perfilDist)}</strong><small>${p.crias ? p.crias + " crías" : "sin crías"}</small></div></div>
      <section class="hip-ficha-sec"><h3>Cuerpo</h3><ul class="hip-cuerpo">${p.cuerpo.map(x => `<li><span>${T("cuerpo_" + x.clave, esc(x.parte))}</span> ${esc(x.texto)} <i class="hip-nivel" title="nivel ${x.nivel} de 5">${"●".repeat(x.nivel)}${"○".repeat(5 - x.nivel)}</i></li>`).join("")}</ul>
        <p class="hip-nota">Capa ${esc(p.capa)}.${p.secuelas.length ? " Secuelas: " + esc(p.secuelas.join("; ")) + "." : ""}</p></section>
      <section class="hip-ficha-sec"><h3>${T("aptitudes", "En cada tipo de terreno")}</h3><div class="hip-aptitudes">${Object.keys(nombres).map(k => `<div><span>${T("terreno_" + k, nombres[k])}</span>${apt[k] ? estrellasTxt(apt[k].estrellas) + `<small>${apt[k].salidas} salidas</small>` : '<span class="hip-sin">sin datos</span>'}</div>`).join("")}</div></section>
      <section class="hip-ficha-sec"><h3>Linaje</h3><p>${linaje}</p></section>
      <section class="hip-ficha-sec"><h3>Últimas carreras</h3>${p.ultimas.length ? `<table class="hip-tabla"><thead><tr><th>n.º</th><th>Pista</th><th>Metros</th><th>Puesto</th><th>Cuota</th></tr></thead><tbody>${p.ultimas.map(h => `<tr><td>${h.n}</td><td>${esc(M.PISTAS[h.pista].nombre)}<small> ${esc(h.estadoPista)}</small></td><td>${h.dist}</td><td>${chipPuesto(h)} <small>de ${h.campo}</small></td><td>${M.fmtCuota(h.cuota)}</td></tr>`).join("")}</tbody></table>` : '<p class="hip-sin">Todavía no ha corrido.</p>'}</section>
      ${duenoHtml(p)}
      ${apuestas.length ? `<section class="hip-ficha-sec"><h3>Tus apuestas por ${esc(p.nombre)}</h3><p>${apuestas.length} ${apuestas.length === 1 ? "apuesta" : "apuestas"}: apostaste ${monedas(apostado)} y cobraste ${monedas(cobrado)}.</p></section>` : ""}
      ${ocultoHtml}`;
  }
  function abrirFicha(id) {
    const p = perfilDe(id); if (!p) return;
    fichaId = id; S.tocar("carta");
    $("hipFichaCuerpo").innerHTML = fichaHtml(p);
    $("hipFicha").classList.remove("hidden");
    document.body.classList.add("hip-con-ficha");
    $("hipFichaCerrar").focus();
  }
  function cerrarFicha() { fichaId = null; $("hipFicha").classList.add("hidden"); document.body.classList.remove("hip-con-ficha"); }

  /* ---------------------------------------------------------------- Noticias, apuestas, mundo */
  function pintarNoticias() {
    poner($("hipNoticiasLista"), est.noticias.length ? est.noticias.map(n => `<article class="hip-noticia ${esc(n.tipo)}"><div class="hip-noticia-cab"><span class="hip-sello">${esc(TIPOS_NOTICIA[n.tipo] || n.tipo)}</span><small>n.º ${n.n} · ${horaTxt(n.hora)}</small></div>
      <h3>${esc(n.titulo)}</h3><p>${esc(n.texto)}</p>${n.ids.length ? `<p class="hip-noticia-ids">${n.ids.slice(0, 3).filter(perfilDe).map(id => nombreBtn(id)).join(" ")}</p>` : ""}</article>`).join("") : '<p class="hip-vacio">La Gaceta sale con la primera carrera. Vuelve cuando haya corrido alguna.</p>');
  }
  function pintarApuestas() {
    const tot = est.historial.reduce((a, h) => ({ ap: a.ap + (h.devuelta ? 0 : h.monto), co: a.co + (h.devuelta ? 0 : h.pago) }), { ap: 0, co: 0 });
    poner($("hipApuestasResumen"), `<div class="hip-datos"><div><span>Tokens</span><strong>${monedas(est.saldo)}</strong></div><div><span>Apostado</span><strong>${monedas(tot.ap)}</strong></div><div><span>Cobrado</span><strong>${monedas(tot.co)}</strong></div><div><span>${T("rendimiento", "Rendimiento")}</span><strong>${tot.ap ? coma((tot.co / tot.ap - 1) * 100, 1) + " %" : "-"}</strong></div></div>`);
    poner($("hipApuestasPend"), est.pendientes.length ? `<h3>Pendientes</h3><ul class="hip-lista-apuestas">${est.pendientes.map(a => `<li>n.º ${a.n} · <strong>${esc(M.TIPOS_APUESTA[a.tipo].nombre)}</strong> ${esc(a.nombres.join(" y "))} · ${monedas(a.monto)} a ${M.fmtCuota(a.cuota)}</li>`).join("")}</ul>` : "");
    poner($("hipApuestasHist"), est.historial.length ? `<h3>Historial</h3><table class="hip-tabla"><thead><tr><th>n.º</th><th>Apuesta</th><th>Importe</th><th>Cuota</th><th>Resultado</th></tr></thead><tbody>${est.historial.map(h => `<tr class="${h.devuelta ? "" : h.gana ? "gana" : "pierde"}"><td>${h.n}</td><td>${esc(M.TIPOS_APUESTA[h.tipo].nombre)} a ${esc(h.nombres.join(" y "))}</td><td>${monedas(h.monto)}</td><td>${M.fmtCuota(h.cuota)}</td><td>${h.devuelta ? "devuelta" : h.gana ? "+" + monedas(h.pago - h.monto) : "-" + monedas(h.monto)}</td></tr>`).join("")}</tbody></table>` : '<p class="hip-vacio">Ningún boleto todavía. La taquilla abre con cada carrera: elige una criatura en la pista y prueba suerte.</p>');
  }
  function pintarMundo() {
    if (online) {
      const ps = online.perfiles(), vivas = ps.filter(x => x.estado === "activo").length, cria = ps.filter(x => x.estado === "criador").length, ley = ps.filter(x => x.leyenda).length;
      poner($("hipMundoDatos"), `<div class="hip-datos">
        <div><span>Carrera actual</span><strong>n.º ${m.n}</strong><small>${coma(Math.max(0, (m.n - 300) / POR_DIA), 1)} días de mundo en vivo</small></div>
        <div><span>Criaturas en pista</span><strong>${vivas}</strong><small>${cria} en la cría</small></div>
        <div><span>Leyendas</span><strong>${ley}</strong><small>ganadoras de 14 carreras o 3 Grandes Premios</small></div>
        <div><span>Tu cuadra</span><strong>${online.mias().length}</strong><small>de ${((online.mias()[0] || {}).c || {}).plazas || C.MAX_CABALLOS} plazas</small></div></div>
        <p class="hip-nota">Un año de las criaturas son ${C.ANIO} carreras (${coma(C.ANIO / POR_DIA, 1)} días). Hay una carrera cada ${C.MINUTOS} minutos para todo el mundo.</p>`);
      return;
    }
    const s = m.stats, vivas = m.vivos.length;
    const dias = (m.n - 300) / POR_DIA;
    poner($("hipMundoDatos"), `<div class="hip-datos">
      <div><span>Carreras corridas</span><strong>${s.carreras}</strong><small>${coma(Math.max(0, dias), 1)} días desde que empezó aquí</small></div>
      <div><span>Criaturas vivas</span><strong>${vivas}</strong><small>${m.criadores.length} en la cría</small></div>
      <div><span>Nacimientos</span><strong>${s.nacidos}</strong><small>${s.retirados} retiros</small></div>
      <div><span>Lesiones</span><strong>${s.lesiones}</strong><small>${s.incidentes} incidentes de establo, ${s.muertes} ${s.muertes === 1 ? "muerte" : "muertes"}</small></div></div>
      <p class="hip-nota">Semilla: <code>${esc(est.semilla)}</code>. Un año de las criaturas son ${C.ANIO} carreras (${coma(C.ANIO / POR_DIA, 1)} días). Con la misma semilla el mundo sale igual.</p>`);
    $("hipOculto").checked = oculto;
  }

  /* ---------------------------------------------------------------- el recinto (la entrada) y las respuestas del juego
     La página es un sitio: se entra por el recinto (el dibujo del hipódromo con sus carteles) y cada sección es un lugar de él.
     Aquí está lo que hace que responda: el programa de mano de la entrada, los tokens que ruedan, la megafonía al cambiar la fase,
     el sello del boleto, el resultado de las apuestas y los sonidos (js/hipodromo-sonido.js). No cambia ninguna regla. */
  const R = window.HipodromoRecinto, S = window.HipodromoSonido || { tocar() {}, poner() {}, activo: () => false };
  const QUIETO = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const CTA = { abierta: "Apostar", cerrada: "Ver la salida", corriendo: "Ver la carrera", terminada: "Ver el resultado" };
  const FRASES_GRADA = ["¡Vamos, que ya salen!", "¡Ese boleto es mío!", "¡A por ellas!", "¿Quién lleva el programa?", "¡La cuatro, la cuatro!"];
  function miasAhora() { try { return online ? online.mias() : apiLocal.mias(); } catch (e) { return []; } }
  function lineasSitios() {
    const p = m.proxima, G = M.GRADOS[p.grado], mias = miasAhora(), pend = est.pendientes.length, ult = est.noticias[0];
    const vivas = online ? online.perfiles().filter(x => x.estado === "activo").length : m.vivos.length;
    let vista = true; try { vista = localStorage.getItem(CLAVE_NOVEDADES) === NOVEDADES_ULTIMA; } catch (e) { /* sin almacenamiento */ }
    const nLotes = lotes().length;
    return {
      carrera: p.suspendida ? "Carrera aplazada" : `${G.nombre} · ${p.entrantes.length} inscritas`,
      vivo: "",
      cuadra: mias.length ? `${mias.length} ${mias.length === 1 ? "criatura" : "criaturas"} en tu cuadra` : "Aún no tienes criaturas",
      mundo: `Carrera n.º ${m.n} del mundo`,
      subastas: nLotes ? `${pluralTxt(nLotes, "lote", "lotes")} en el corro` : "El corro está vacío",
      apuestas: pend ? `${pend} ${pend === 1 ? "boleto" : "boletos"} en juego` : "Tus boletos y tu historial",
      criaturas: `${vivas} en condiciones de correr`,
      novedades: vista ? "Lo último que se añadió" : "Hay novedades sin leer",
      noticias: ult ? ult.titulo : "La Gaceta aún no ha salido",
      cartas: "Cartas por tokens, con el Buhonero"
    };
  }
  function pintarInicio() {
    if (PLENO || !R || !m || !m.proxima) return;
    const p = m.proxima, G = M.GRADOS[p.grado], pista = M.PISTAS[p.pista], caja = $("hjSitios");
    if (!caja.firstChild) caja.innerHTML = R.SITIOS.map((s, i) => (s.enlace
      ? `<a class="hj-sitio" href="${s.enlace}" data-sitio="${s.id}" style="left:${s.x}%;top:${s.y}%;--i:${i}">${R.icono(s.id)}<b>${s.nombre}</b><small></small></a>`
      : `<button type="button" class="hj-sitio${s.principal ? " principal" : ""}" data-ir="${s.id}" data-sitio="${s.id}" style="left:${s.x}%;top:${s.y}%;--i:${i}">${R.icono(s.id)}<b>${s.nombre}</b><small></small></button>`)).join("")
      + '<button type="button" class="hj-secreto reloj" data-secreto="reloj" aria-label="El reloj de la torre" tabindex="-1"></button><button type="button" class="hj-secreto grada" data-secreto="grada" aria-label="La grada" tabindex="-1"></button>';
    const lin = lineasSitios();
    caja.querySelectorAll("[data-sitio]").forEach(el => textoDe(el.querySelector("small"), lin[el.dataset.sitio] || ""));
    const menor = p.entrantes.reduce((a, e) => (e.gan < a ? e.gan : a), Infinity);
    const filas = p.entrantes.map((e, i) => {
      const per = perfilDe(e.id); if (!per) return "";
      const mia = e.dueno && soyYo(e.dueno.id);
      return `<li style="--i:${i}" class="${mia ? "mia" : ""}"><button type="button" data-ficha="${e.id}" title="Ver la ficha de ${esc(per.nombre)}"><span class="hj-pta">${e.puerta}</span><span class="hj-fig">${D.silueta(per, { clase: "hip-mini" })}</span><span class="hj-nom">${e.dueno ? casaca(e.dueno.divisa, "mini", "Cuadra de " + (e.dueno.nombre || "otro jugador")) : ""}${esc(per.nombre)}<small>${mia ? "Tuya · " : e.gan === menor ? "Favorita · " : ""}${per.salidas ? `${per.vic} ${per.vic === 1 ? "victoria" : "victorias"} en ${per.salidas}` : "debuta"}</small></span><span class="hj-cuota">${M.fmtCuota(e.gan)}</span></button></li>`;
    }).join("");
    poner($("hjPrograma"), `<p class="hj-prog-oficial"><span>Programa oficial</span><span>Carrera n.º ${p.n}</span></p>
      <p class="hj-prog-grado">${G.copa ? "★ " : ""}${esc(G.nombre)}</p>
      <h1>${esc(p.nombre)}</h1>
      <p class="hj-prog-linea">${esc(pista.nombre)} · ${p.dist} m · bolsa de ${monedas(p.bolsa)}${p.patrocinio ? ` · patrocina ${esc(p.patrocinio.dueno.nombre || "una cuadra")}` : ""}</p>
      <div class="hj-prog-cuenta"><span id="hjFase"></span><strong id="hjCuenta"></strong></div>
      <div class="hj-prog-acciones"><button type="button" class="hj-btn principal" data-ir="carrera" id="hjCta"></button><a class="hj-btn" href="hipodromo-vivo.html" title="La pista a pantalla completa">${R.icono("vivo")}En vivo</a></div>
      <p class="hj-prog-sub"><span>Inscritas</span><small>puerta · criatura · paga por token</small></p>
      ${p.suspendida || !filas ? '<p class="hj-prog-vacio">Nadie en los cajones. Los mozos dicen que la próxima sí sale.</p>' : `<ol class="hj-roster">${filas}</ol>`}`);
    relojInicio();
  }
  function relojInicio() {
    const fEl = $("hjFase"); if (!fEl) return;
    const f = M.ventana(m.proxima, est.virtual);
    textoDe(fEl, FASES[f]); textoDe($("hjCuenta"), $("hipCuenta").textContent.replace(/^(cierran en|sale en|siguiente en) /, "")); textoDe($("hjCta"), CTA[f] || "Apostar");
  }
  /* Los tokens del marcador: al cambiar, el número rueda hasta el nuevo y sale por debajo lo ganado o lo gastado */
  let saldoVisto = null, saldoAnim = 0;
  function pintarSaldo() {
    const el = $("hipSaldo"), v = est.saldo;
    if (saldoVisto === null || PLENO || QUIETO || document.hidden) { saldoVisto = v; textoDe(el, monedas(v)); return; }
    if (v === saldoVisto) return;
    const de = saldoVisto, dif = v - de, caja = el.closest(".hj-tokens"), mueve = $("hjSaldoMueve"), t0 = performance.now();
    saldoVisto = v; cancelAnimationFrame(saldoAnim);
    if (caja) { caja.classList.remove("sube", "baja"); void caja.offsetWidth; caja.classList.add(dif > 0 ? "sube" : "baja"); clearTimeout(pintarSaldo._t); pintarSaldo._t = setTimeout(() => caja.classList.remove("sube", "baja"), 1500); }
    if (mueve) { mueve.textContent = (dif > 0 ? "+" : "−") + monedas(Math.abs(dif)); mueve.className = "hj-saldo-mueve " + (dif > 0 ? "mas" : "menos"); void mueve.offsetWidth; mueve.classList.add("va"); }
    const paso = t => { const k = Math.min(1, (t - t0) / 700), e = 1 - Math.pow(1 - k, 3); el.textContent = monedas(Math.round((de + dif * e) * 100) / 100); el._t = el.textContent; if (k < 1) saldoAnim = requestAnimationFrame(paso); };
    saldoAnim = requestAnimationFrame(paso);
  }
  /* La megafonía: una franja que cruza la pantalla cuando cambia la fase de la carrera, con su sonido */
  function megafonia(texto, clase) { const c = $("hjMegafonia"); if (c && !PLENO) c.innerHTML = `<span class="${clase || ""}">${esc(texto)}</span>`; }
  let faseVista = null, ticVisto = -1;
  function alCambiarFase(f) {
    if (faseVista === null) { faseVista = f; return; }
    if (f === faseVista) return;
    const antes = faseVista; faseVista = f;
    if (!online && velEfectiva > 1) return;   // con el reloj de prueba acelerado no se anuncia cada cosa
    if (f === "cerrada") { megafonia("Apuestas cerradas", "oscuro"); S.tocar("cierre"); }
    else if (f === "corriendo") { megafonia("¡Salen!"); S.tocar("campana"); }
    else if (f === "terminada") { megafonia("Llegada", "verde"); S.tocar("llegada"); }
    else if (f === "abierta" && antes === "terminada") megafonia("Apuestas abiertas", "verde");
  }
  /* Los últimos diez segundos antes del cierre: el reloj late y suena un tic por segundo */
  function urgencia(f, p) {
    const queda = p.cierre - est.virtual, urg = f === "abierta" && queda <= 10000 && queda > 0;
    document.body.classList.toggle("hj-urgente", urg);
    if (!urg) return;
    const s = Math.ceil(queda / 1000);
    if (s !== ticVisto) { ticVisto = s; if (online || velEfectiva <= 1) S.tocar("tic"); }
  }
  /* El sello del boleto al apostar */
  function sellar() {
    const b = $("hipPanelApuesta"); if (!b || PLENO) return;
    S.tocar("sello");
    b.querySelectorAll(".hj-sello").forEach(x => x.remove());
    b.insertAdjacentHTML("beforeend", '<span class="hj-sello">Apostado</span>');
    if (!esMovil() && !QUIETO) { b.classList.remove("hj-golpe"); void b.offsetWidth; b.classList.add("hj-golpe"); }
    setTimeout(() => b.querySelectorAll(".hj-sello").forEach(x => x.remove()), 2000);
  }
  /* Lo que pasó con tus boletos: un boleto que cae con su sello, las monedas si hubo premio y el detalle de cada apuesta */
  function mostrarResultado(liq, premio, carrera) {
    const caja = $("hjResultado"); if (!caja || PLENO) return false;
    const jugadas = liq.filter(h => !h.devuelta); if (!jugadas.length && !premio) return false;
    const cobrado = jugadas.reduce((t, h) => t + (h.gana ? h.pago : 0), 0), puesto = jugadas.reduce((t, h) => t + h.monto, 0), neto = cobrado - puesto + (premio || 0), gano = cobrado > 0 || premio > 0;
    const filas = jugadas.map(h => `<li class="${h.gana ? "gana" : "pierde"}"><span>${esc(M.TIPOS_APUESTA[h.tipo] ? M.TIPOS_APUESTA[h.tipo].nombre : h.tipo)} a ${esc((h.nombres || []).join(" y "))}</span><b>${h.gana ? "+" + monedas(h.pago) : "−" + monedas(h.monto)}</b></li>`).join("")
      + (premio ? `<li class="gana"><span>Premios de tu cuadra</span><b>+${monedas(premio)}</b></li>` : "");
    let lluvia = "";
    if (gano && !QUIETO) for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = 110 + (i % 4) * 34; lluvia += `<i class="hj-moneda" style="--dx:${Math.round(Math.cos(a) * r)}px;--dy:${Math.round(Math.sin(a) * r * 0.7 - 60)}px;animation-delay:${(0.5 + (i % 5) * 0.04).toFixed(2)}s"></i>`; }
    caja.innerHTML = `<div class="hj-res-boleto${gano ? "" : " perdido"}"><p class="hj-res-cab"><span>Taquilla</span><span>${esc(carrera || "")}</span></p>
      <h2>${gano ? (jugadas.some(h => h.gana) ? "Boleto premiado" : "Tu cuadra cobra") : "Esta vez no"}</h2>
      <p class="hj-res-cifra" id="hjResCifra">${neto >= 0 ? "+" : "−"}0</p>
      <ul class="hj-res-lista">${filas}</ul>
      <button type="button" class="hj-btn" id="hjResSeguir">Seguir</button>
      <span class="hj-res-sello">${gano ? "Premiado" : "Sin premio"}</span>${lluvia}</div>`;
    caja.classList.remove("hidden");
    S.tocar(gano ? "monedas" : "pierde"); setTimeout(() => S.tocar("sello"), 450);
    const el = $("hjResCifra"), t0 = performance.now(), fin = Math.abs(neto);
    const paso = t => { const k = QUIETO ? 1 : Math.min(1, (t - t0 - 350) / 900); if (k > 0) { const e = 1 - Math.pow(1 - k, 3); el.textContent = (neto >= 0 ? "+" : "−") + monedas(Math.round(fin * e * 100) / 100); } if (k < 1 && !caja.classList.contains("hidden")) requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
    $("hjResSeguir").focus();
    return true;
  }
  function cerrarResultado() { const c = $("hjResultado"); if (c && !c.classList.contains("hidden")) { c.classList.add("hidden"); c.innerHTML = ""; } }
  function plenoPantalla() { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); } catch (e) { /* sin pantalla completa */ } }
  /* Dos cosas escondidas en el dibujo: el reloj de la torre da la hora del mundo y la grada contesta */
  function secreto(b) {
    const caja = $("hjSitios"), bocadillo = (x, y, t) => { caja.querySelectorAll(".hj-bocadillo").forEach(q => q.remove()); caja.insertAdjacentHTML("beforeend", `<span class="hj-bocadillo" style="left:${x}%;top:${y}%">${esc(t)}</span>`); setTimeout(() => caja.querySelectorAll(".hj-bocadillo").forEach(q => q.remove()), 2700); };
    if (b.dataset.secreto === "reloj") { S.tocar("hora"); bocadillo(83.2, 41, `Son las ${horaTxt(est.virtual)} en el hipódromo`); }
    else { S.tocar("ovacion"); const f = $("hjFondo"); f.classList.add("ovacion"); setTimeout(() => f.classList.remove("ovacion"), 1500); bocadillo(60, 34.5, FRASES_GRADA[Math.floor(Math.random() * FRASES_GRADA.length)]); }
  }
  function eventosJuego() {
    document.addEventListener("click", e => { if (e.target.closest("button, .hj-btn, .hj-sitio, .hip-vivo, summary")) S.tocar("madera"); }, true);
    document.addEventListener("click", e => {
      const ir = e.target.closest("[data-ir]"); if (ir) { mostrarPestana(ir.dataset.ir); return; }
      const sec = e.target.closest("[data-secreto]"); if (sec) { secreto(sec); return; }
      if (e.target.closest("#hjResSeguir") || e.target === $("hjResultado")) cerrarResultado();
    });
    let roce = null;
    document.addEventListener("pointerover", e => { const s = e.target.closest(".hj-sitio, .hj-dock button"); if (s && s !== roce) S.tocar("roce"); roce = s; });
    const son = $("hjSonido"); if (son) { son.setAttribute("aria-pressed", String(S.activo())); son.addEventListener("click", () => { S.poner(!S.activo()); son.setAttribute("aria-pressed", String(S.activo())); }); }
    const pl = $("hjPleno"); if (pl) pl.addEventListener("click", plenoPantalla);
    document.addEventListener("keydown", e => {
      if (PLENO || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName || "") || document.querySelector("dialog[open]")) return;
      if (e.key === "Escape" && !$("hjResultado").classList.contains("hidden")) { cerrarResultado(); return; }
      if (e.key === "f" || e.key === "F") { plenoPantalla(); return; }
      if (fichaId != null) return;
      const k = e.key === "0" ? 10 : Number(e.key);
      if (k >= 1 && k <= 10) { const b = document.querySelectorAll(".hj-dock [data-pestana]")[k - 1]; if (b) mostrarPestana(b.dataset.pestana); }
    });
  }

  /* ---------------------------------------------------------------- la cuadra como casa: divisas, cuadras, patrocinio y el corro de subastas
     Las cuentas las hace el motor (js/hipodromo-motor.js, «la cuadra como casa»). Aquí se pinta: la casaca de cada cuadra junto a su nombre, las cuadras de los
     jugadores y el salón de la fama en el registro, las próximas carreras con lo que cada dueño ha puesto en su bolsa, y los lotes del corro. Si el servidor
     todavía corre con un motor anterior (su programa no trae las cuadras), estas piezas no salen. */
  const soyYo = id => id != null && id === (online ? online.yo : YO);
  const hayCasa = () => !online || !!(m && m.proxima && m.proxima.cuadras);
  const nombreMio = () => { try { return localStorage.getItem("compendioUsername") || (online ? "Jugador" : "Tú"); } catch (e) { return "Jugador"; } };
  const casaca = (dv, clase, titulo) => (D.divisa ? D.divisa(dv, { clase: clase || "mini", titulo, sinEmblema: !clase || clase === "mini" }) : "");
  const cuadraTxt = d => (d ? `<span class="hj-cuadra">${casaca(d.divisa, "mini")}${esc(d.nombre || "otro jugador")}</span>` : "");
  const pluralTxt = (k, uno, varios) => `${k} ${k === 1 ? uno : varios}`;
  async function ordenCasa(o, boton, texto) {
    if (boton) window.HipEspera.poner(boton, texto || "Un momento pi pu pi pu");
    let r; try { r = await (online ? online.ordenar(o) : apiLocal.ordenar(o)); } catch (e) { r = { ok: false, error: "No se pudo enviar la orden." }; }
    if (boton) window.HipEspera.quitar(boton);
    avisar(r.ok ? r.texto || "Hecho." : r.error || "No se pudo.", r.ok ? "bien" : "mal");
    return r;
  }

  /* ---- el corro de subastas */
  function lotes() {
    if (!m || !hayCasa()) return [];
    const ps = online ? online.perfiles() : (m.subastas || []).map(x => M.buscar(m, x.id)).filter(Boolean).map(c => M.perfil(m, c));
    return ps.filter(p => p && p.subasta).sort((a, b) => a.subasta.hasta - b.subasta.hasta || a.id - b.id);
  }
  function cuandoCierra(s) {
    const quedan = Math.max(1, s.hasta - m.n), ms = m.proxima.hora + (quedan - 1) * C.MINUTOS * 60000 + C.APLICAR_SEG * 1000, d = new Date(ms), hoy = new Date(est.virtual);
    const dia = d.toDateString() === hoy.toDateString() ? "hoy" : d.toLocaleDateString("es", { weekday: "long" });
    return { quedan, texto: `${dia}, hacia las ${horaTxt(ms)}` };
  }
  function pintarSubastas() {
    const el = $("hipSubastas"); if (!el || !m || !m.proxima) return;
    if (!hayCasa()) { poner(el, '<p class="hip-vacio">El corro de subastas todavía no ha abierto en el servidor. Vuelve en un rato.</p>'); return; }
    const l = lotes();
    const items = l.map((p, i) => {
      const s = p.subasta, mio = s.vendedor && soyYo(s.vendedor.id), mando = s.pujador && soyYo(s.pujador.id), c = cuandoCierra(s), lleno = s.sigue > s.tope;
      const linaje = p.padre && p.madre ? `${esc(p.padre.nombre)} × ${esc(p.madre.nombre)}` : p.gen === 1 ? "fundadora" : "de otra región";
      let accion;
      if (mio) accion = `<p class="hj-lote-nota">Es tu lote.</p>${s.pujador ? "" : `<button type="button" class="hip-boton chico" data-lote-retirar="${p.id}">Retirar del corro</button>`}`;
      else if (mando) accion = '<p class="hj-lote-mando">Mandas tú</p><p class="hj-lote-nota">Si te superan, tu puja vuelve entera.</p>';
      else if (lleno) accion = '<p class="hj-lote-nota">Ha llegado a su tope: ya no admite más pujas.</p>';
      else accion = `<label>Tu puja <input type="number" data-puja="${p.id}" min="${s.sigue}" max="${s.tope}" step="10" value="${s.sigue}" inputmode="numeric"></label><button type="button" class="hip-boton principal" data-pujar="${p.id}">Pujar</button><p class="hj-lote-nota">Mínimo ${monedas(s.sigue)}.</p>`;
      return `<li class="hj-lote${mio ? " mio" : ""}${mando ? " mando" : ""}" data-lote="${p.id}" style="--i:${i}">
        <div class="hj-lote-num"><span>Lote</span><b>${i + 1}</b></div>
        <div class="hj-lote-fig">${D.silueta(p, { clase: "hip-silueta mediana" })}</div>
        <div class="hj-lote-info"><h3><button type="button" class="hip-enlace" data-ficha="${p.id}">${esc(p.nombre)}</button></h3>
          <p>${sexoTxt(p)} · ${esc(p.etapa)} · ${edadTxt(p)}${p.salidas ? ` · ${p.salidas} salidas, ${p.vic} victorias` : " · sin salidas"}</p>
          <p>Linaje: ${linaje}</p>
          <p>Vende ${s.vendedor ? cuadraTxt(s.vendedor) : "la casa"} · en el mercado valdría unos ${monedas(s.valor)}</p></div>
        <div class="hj-lote-pizarra"><span>${s.pujador ? "Puja que manda" : "Salida"}</span><strong>${monedas(s.pujador ? s.puja : s.min)}</strong>
          <small>${s.pujador ? `${cuadraTxt(s.pujador)} · ${pluralTxt(s.pujas, "puja", "pujas")}` : "nadie ha pujado todavía"}</small>
          <small>Se adjudica ${esc(c.texto)} (${c.quedan === 1 ? "al terminar esta carrera" : `quedan ${c.quedan} carreras`})</small></div>
        <div class="hj-lote-accion">${accion}</div></li>`;
    }).join("");
    const mios = (est.avisos || []).filter(a => /subasta|adjudic|Pujan|pujó/i.test(a.texto)).slice(0, 5);
    poner(el, `<p class="hj-corro-reglas">La puja se cobra al hacerla y vuelve entera si alguien te supera. Cada puja sube al menos un ${Math.round(C.SUBASTA_SUBE * 100)} %. La casa saca cada día una cría de buen linaje, y desde Mi cuadra puedes traer una de las tuyas (la casa se queda el ${Math.round(C.SUBASTA_COMISION * 100)} % de la venta).</p>
      ${items ? `<ol class="hj-lotes">${items}</ol>` : '<p class="hj-corro-vacio">El corro está vacío. El subastador barre la arena y espera el lote de mañana.</p>'}
      ${mios.length ? `<section class="hj-corro-avisos"><h3>Lo último que te toca del corro</h3><ul>${mios.map(a => `<li><small>n.º ${a.n}</small> ${esc(a.texto)}</li>`).join("")}</ul></section>` : ""}`);
  }
  async function pujar(b) {
    const id = Number(b.dataset.pujar), p = perfilDe(id), inp = document.querySelector(`[data-puja="${id}"]`), v = Math.round(Number(inp && inp.value));
    if (!p || !p.subasta) return;
    if (!(v >= p.subasta.sigue)) { avisar(`Hay que ofrecer al menos ${monedas(p.subasta.sigue)} tokens.`, "mal"); return; }
    if (v > est.saldo) { avisar("No tienes tokens suficientes para esa puja.", "mal"); return; }
    if (!(await dialogo.confirmar(`Pujas ${monedas(v)} tokens por ${p.nombre}. Se cobran ahora y vuelven enteros si alguien te supera.`, { titulo: "Pujar", aceptar: "Pujar" }))) return;
    const r = await ordenCasa({ tipo: "pujar", id, precio: v, nombre: nombreMio() }, b, "Pujando...");
    if (r.ok) {
      S.tocar("mazo"); pintarSubastas();
      const li = document.querySelector(`[data-lote="${id}"]`);
      if (li && !QUIETO) { li.classList.remove("hj-golpe"); void li.offsetWidth; li.classList.add("hj-golpe"); li.insertAdjacentHTML("beforeend", '<span class="hj-sello verde">Mandas</span>'); setTimeout(() => { const x = li.querySelector(".hj-sello"); if (x) x.remove(); }, 2000); }
    }
  }
  async function retirarLote(b) {
    const id = Number(b.dataset.loteRetirar), p = perfilDe(id); if (!p) return;
    if (!(await dialogo.confirmar(`${p.nombre} sale del corro y sigue en tu cuadra.`, { titulo: "Retirar del corro", aceptar: "Retirar" }))) return;
    const r = await ordenCasa({ tipo: "subastar", id, quitar: true }, b, "Retirando..."); if (r.ok) pintarSubastas();
  }

  /* ---- las próximas carreras y su patrocinio */
  function pintarCalendario() {
    const el = $("hipCalendario"); if (!el) return;
    let cal = []; try { cal = online ? online.calendario() : apiLocal.calendario(); } catch (e) { /* aún sin datos */ }
    if (!hayCasa() || !cal.length) { poner(el, ""); el.classList.add("hidden"); return; }
    el.classList.remove("hidden");
    const cuando = ms => { const d = new Date(ms), hoy = new Date(est.virtual); return (d.toDateString() === hoy.toDateString() ? "" : d.toLocaleDateString("es", { weekday: "short" }) + " ") + horaTxt(ms); };
    const filas = cal.map(x => {
      const pt = x.patrocinio, puedo = !pt || soyYo(pt.dueno.id);
      return `<tr class="${x.copa ? "copa" : ""}${pt ? " pat" : ""}"><td>${x.n}</td><td>${esc(cuando(x.hora))}</td>
        <td><span class="hj-cal-grado">${x.copa ? "★ " : ""}${esc(x.gradoNombre)}</span><strong>${esc(x.nombre)}</strong>${pt ? `<small>Patrocina ${cuadraTxt(pt.dueno)} con ${monedas(pt.monto)} tokens</small>` : ""}</td>
        <td>${x.dist} m</td><td class="hj-cal-bolsa">${monedas(x.bolsa)}</td>
        <td>${puedo ? `<button type="button" class="hip-boton chico" data-patrocinar="${x.n}">${pt ? "Poner más" : "Patrocinar"}</button>` : ""}</td></tr>`;
    }).join("");
    poner(el, `<h3>Próximas carreras</h3>
      <p class="hip-nota">Una cuadra puede patrocinar una carrera. Lo que pone (de ${monedas(C.PATROCINIO_MIN)} a ${monedas(C.PATROCINIO_MAX)} tokens) se suma a la bolsa y la carrera puede llevar el nombre que elija. La inscripción no sube. Si la carrera no se corre, el patrocinio se devuelve.</p>
      <div class="hip-tabla-ancha"><table class="hip-tabla hj-cal"><thead><tr><th>n.º</th><th>Hora</th><th>Carrera</th><th>Dist.</th><th>Bolsa</th><th></th></tr></thead><tbody>${filas}</tbody></table></div>`);
  }
  async function patrocinar(b) {
    const n = Number(b.dataset.patrocinar);
    let cal = []; try { cal = online ? online.calendario() : apiLocal.calendario(); } catch (e) { /* sin datos */ }
    const x = cal.find(k => k.n === n); if (!x) return;
    const txt = await dialogo.pedir(`¿Cuántos tokens pones en la bolsa de «${x.nombre}» (carrera n.º ${n})? De ${monedas(C.PATROCINIO_MIN)} a ${monedas(C.PATROCINIO_MAX)}. Tienes ${monedas(est.saldo)}. Ahora la bolsa es de ${monedas(x.bolsa)}.`, String(Math.max(C.PATROCINIO_MIN, Math.min(1000, Math.floor(est.saldo / 100) * 100))), { titulo: "Patrocinar una carrera", marcador: "Tokens", aceptar: "Seguir" });
    if (txt === null) return;
    const monto = Math.round(Number(String(txt).replace(/[^\d]/g, "")));
    if (!(monto >= C.PATROCINIO_MIN && monto <= C.PATROCINIO_MAX)) { avisar(`El patrocinio va de ${monedas(C.PATROCINIO_MIN)} a ${monedas(C.PATROCINIO_MAX)} tokens.`, "mal"); return; }
    if (monto > est.saldo) { avisar("No tienes tokens suficientes.", "mal"); return; }
    let titulo = "";
    if (!x.copa) {
      const t = await dialogo.pedir(`Pones ${monedas(monto)} tokens. Si quieres, la carrera corre con el nombre que escribas (de 3 a 32 letras). Déjalo vacío y conserva el suyo.`, "", { titulo: "Nombre de la carrera", marcador: x.nombre, aceptar: "Patrocinar" });
      if (t === null) return; titulo = t.trim();
    } else if (!(await dialogo.confirmar(`Pones ${monedas(monto)} tokens en la bolsa de ${x.nombre}. Las copas conservan su nombre.`, { titulo: "Patrocinar una copa", aceptar: "Patrocinar" }))) return;
    const r = await ordenCasa({ tipo: "patrocinar", n, monto, titulo, nombre: nombreMio() }, b, "Patrocinando...");
    if (r.ok) { S.tocar("monedas"); pintarCalendario(); pintarCopas(); }
  }

  /* ---- el registro: las cuadras de los jugadores, con su vitrina, y el salón de la fama */
  function pintarCuadras() {
    const el = $("hipCuadras"); if (!el) return;
    const l = (m.proxima && m.proxima.cuadras) || [];
    if (!l.length) { poner(el, ""); el.classList.add("hidden"); return; }
    el.classList.remove("hidden");
    const items = l.slice().sort((a, b) => b.copas - a.copas || b.gp - a.gp || b.vic - a.vic || b.premios - a.premios).map(q => {
      const cri = q.criaturas.map(perfilDe).filter(Boolean), obras = [q.inst && q.inst.vet ? `enfermería ${q.inst.vet}` : "", q.inst && q.inst.pista ? `pista ${q.inst.pista}` : ""].filter(Boolean).join(" · ");
      const trofeos = q.trofeos.slice().reverse().map(t => `<li class="${M.GRADOS[t.grado] && M.GRADOS[t.grado].copa ? "copa" : "gp"}" title="${esc(t.carrera)}, con ${esc(t.nombre)} (carrera n.º ${t.n})">${R.icono("trofeo")}<span>${esc(t.carrera)}</span><small>${esc(t.nombre)}</small></li>`).join("");
      const num = (t, v) => `<div><dt>${t}</dt><dd>${v}</dd></div>`;
      return `<li class="hj-casa${soyYo(q.id) ? " mia" : ""}">
        <div class="hj-casa-placa">${casaca(q.divisa, "grande", q.divisa ? "Divisa de " + (q.nombre || "la cuadra") : "Sin divisa")}<div><strong>${esc(q.nombre || "Cuadra sin nombre")}</strong><small>${soyYo(q.id) ? "Tu cuadra · " : ""}${cri.length} de ${q.plazas} plazas${obras ? " · " + obras : ""}</small></div></div>
        <dl class="hj-casa-nums">${num("Victorias", q.vic)}${num("Salidas", q.salidas)}${num("Copas", q.copas)}${num("Grandes Premios", q.gp)}${num("Premios", monedas(q.premios))}${q.patrocinios ? num("Patrocinó", pluralTxt(q.patrocinios, "carrera", "carreras")) : ""}</dl>
        <div class="hj-casa-balda">${trofeos ? `<ul>${trofeos}</ul>` : "<p>Balda vacía. Aquí irán sus copas y sus grandes premios.</p>"}</div>
        <p class="hj-casa-cri">${cri.length ? cri.map(p => nombreBtn(p.id, p.nombre)).join(", ") : "sin criaturas ahora"}</p></li>`;
    }).join("");
    poner(el, `<h3>Las cuadras de los jugadores</h3><p class="hip-nota">Cada cuadra con su divisa, lo que ha ganado y su vitrina. Una copa se queda en la vitrina aunque la criatura se venda o muera.</p><ul class="hj-casas">${items}</ul>`);
  }
  function pintarFama() {
    const el = $("hipFama"); if (!el || pestana !== "mundo") return;
    const vistos = new Set(), todas = (online ? online.perfiles() : m.vivos.concat(m.criadores).filter(M.esLeyenda).map(c => M.perfil(m, c))).concat(Object.values(est.archivo));
    const ley = todas.filter(p => p && p.leyenda && !vistos.has(p.id) && vistos.add(p.id)).sort((a, b) => (b.copas || 0) - (a.copas || 0) || b.gp - a.gp || b.vic - a.vic).slice(0, 12);
    ley.forEach(p => D.registrar(p));
    poner(el, `<h3>Salón de la fama</h3>${ley.length ? `<ul class="hj-fama">${ley.map(p => `<li><button type="button" data-ficha="${p.id}"><span class="hj-fama-marco">${D.silueta(p, { clase: "hip-silueta mediana" })}</span><strong>${esc(p.nombre)}</strong>
      <small>${p.vic} victorias${p.gp ? ` · ${p.gp} GP` : ""}${p.copas ? ` · ${pluralTxt(p.copas, "copa", "copas")}` : ""}</small><small>${p.estado === "fallecido" ? "murió" : p.estado === "retirado" ? "retirada" : p.estado === "criador" ? "en la cría" : "sigue corriendo"}${p.dueno && p.dueno.nombre ? " · " + esc(p.dueno.nombre) : ""}</small></button></li>`).join("")}</ul>`
      : '<p class="hip-vacio">Todavía no hay ninguna leyenda. Hacen falta 14 victorias o 3 Grandes Premios.</p>'}`);
  }
  function eventosCasa() {
    document.addEventListener("click", e => {
      const pj = e.target.closest("[data-pujar]"); if (pj && !pj.disabled) { pujar(pj); return; }
      const rt = e.target.closest("[data-lote-retirar]"); if (rt && !rt.disabled) { retirarLote(rt); return; }
      const pt = e.target.closest("[data-patrocinar]"); if (pt && !pt.disabled) patrocinar(pt);
    });
    // con el corro abierto, las pujas de los demás se ven sin esperar a la carrera siguiente
    setInterval(() => { if (online && online.refrescarDatos && pestana === "subastas" && !document.hidden) online.refrescarDatos(); }, 20000);
  }

  /* ---------------------------------------------------------------- pintar */
  function pintarTodo() {
    document.querySelector(".hip-pagina").classList.remove("cargando");
    $("hipCargando").classList.add("hidden");
    pintarReloj();
    pintarApuestas(); pintarNoticias(); pintarMundo(); pintarInicio();
    if (nUI !== m.proxima.n) {
      nUI = m.proxima.n;
      pintarPrograma(); pintarPanelApuesta(true); pintarPendientesCarrera(); pintarUltimo();
    }
    pintarCopas(); pintarCalendario();
    pintarInscritos();
    pintarTribuna();
    pintarCuadras(); pintarFama();
    pintarCuadrasNpc();
    pintarSubastas();
    pintarCriaturas();
    if (cuadraUI) cuadraUI.pintar();
    if (cartasUI) cartasUI.pintar();
    mostrarPestana(pestana, true);
  }
  let saleT = 0;
  function mostrarPestana(id, sinGuardar) {
    if (id === "cuadra" && !PLENO) { location.href = "hipodromo.html?cuadra" + LOCAL; return; }
    const cambia = id !== pestana, sale = document.querySelector(".hip-panel:not(.hidden)");
    pestana = id;
    const poner2 = () => {
      document.body.dataset.pestana = id;
      if (id !== "carrera") abrirBoleto(false);
      document.querySelectorAll(".hip-pestanas [data-pestana]").forEach(b => { const on = b.dataset.pestana === id; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; });
      document.querySelectorAll(".hip-panel").forEach(p => p.classList.toggle("hidden", p.id !== "hipPanel-" + id));
      if (id === "novedades") marcaNovedades(true);
      if (id === "criaturas") pintarCriaturas();
      if (id === "cuadra" && cuadraUI) cuadraUI.pintar();
      if (id === "cartas" && cartasUI) cartasUI.abrir();
      if (id === "inicio") pintarInicio();
      if (id === "subastas") { pintarSubastas(); if (online && online.refrescarDatos) online.refrescarDatos(); }
      if (id === "mundo") { pintarFama(); if (online && !online.retiradasCargadas) { online.retiradasCargadas = true; online.leerRetiradas().then(pintarFama, () => {}); } }
      if (cambia && !PLENO) window.scrollTo(0, 0);
    };
    clearTimeout(saleT); document.querySelectorAll(".hip-panel.hj-sale").forEach(p => p.classList.remove("hj-sale"));
    const animar = cambia && !sinGuardar && !PLENO;
    if (animar) { if (R) R.enfocar(id); S.tocar("papel"); }
    if (animar && !QUIETO && sale && sale.id !== "hipPanel-" + id && sale.id !== "hipPanel-inicio") { sale.classList.add("hj-sale"); saleT = setTimeout(() => { sale.classList.remove("hj-sale"); poner2(); }, 150); }
    else poner2();
  }

  /* ---------------------------------------------------------------- eventos */
  function iniciarEventos() {
    if (R) R.montar();
    eventosJuego(); eventosCasa();
    $("hipVelocidad").innerHTML = VELOCIDADES.map(([v, t]) => `<button type="button" class="hip-boton chico" data-vel="${v}" aria-pressed="false">${t}</button>`).join("");
    $("hipVelocidad").addEventListener("click", e => { const b = e.target.closest("[data-vel]"); if (!b) return; est.vel = Number(b.dataset.vel); guardar(); pintarReloj(); });
    $("hipSaltar").addEventListener("click", saltar);
    $("hipApuestaFlota").addEventListener("click", () => abrirBoleto(!$("hipPanelApuesta").classList.contains("abierta")));
    $("hipApuestaCierra").addEventListener("click", () => abrirBoleto(false));
    document.querySelector(".hip-pestanas").addEventListener("click", e => { const b = e.target.closest("[data-pestana]"); if (b) mostrarPestana(b.dataset.pestana); });
    document.querySelector(".hip-pestanas").addEventListener("keydown", e => {
      if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
      const bs = [...document.querySelectorAll(".hip-pestanas [data-pestana]")], i = bs.findIndex(b => b.getAttribute("aria-selected") === "true");
      const sig = bs[(i + (e.key === "ArrowRight" ? 1 : bs.length - 1)) % bs.length]; mostrarPestana(sig.dataset.pestana); sig.focus();
    });
    document.addEventListener("click", e => {
      const f = e.target.closest("[data-ficha]"); if (f) { abrirFicha(Number(f.dataset.ficha)); return; }
      const a = e.target.closest("[data-apostar]");
      if (a) { $("hipSel1").value = a.dataset.apostar; pintarPanelApuesta(false); if (esMovil()) abrirBoleto(true); else { $("hipPanelApuesta").scrollIntoView({ behavior: "smooth", block: "center" }); $("hipMonto").focus(); } return; }
      if (e.target.closest("[data-ir-cuadra]")) { cerrarFicha(); mostrarPestana("cuadra"); return; }
      if (e.target.closest("[data-cierra-ficha]")) cerrarFicha();
      const fav = e.target.closest("[data-favorito]");
      if (fav) {
        const id = Number(fav.dataset.favorito), i = est.favoritos.indexOf(id);
        if (i >= 0) est.favoritos.splice(i, 1); else est.favoritos.push(id);
        guardar(); abrirFicha(id); nUI = -1; pintarInscritos(); pintarCriaturas(); return;
      }
      if (e.target.closest("#hipFichaCerrar") || e.target === $("hipFicha")) cerrarFicha();
    });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && fichaId != null) cerrarFicha(); });
    $("hipTipo").addEventListener("change", () => pintarPanelApuesta(true));
    $("hipSel1").addEventListener("change", () => pintarPanelApuesta(false));
    $("hipSel2").addEventListener("change", pintarCuotaApuesta);
    $("hipMonto").addEventListener("input", pintarCuotaApuesta);
    document.querySelectorAll("[data-monto]").forEach(b => b.addEventListener("click", () => { $("hipMonto").value = b.dataset.monto === "todo" ? Math.floor(est.saldo) : b.dataset.monto; pintarCuotaApuesta(); }));
    $("hipApostar").addEventListener("click", apostar);
    $("hipConfirmaSi").addEventListener("click", apostar);
    $("hipConfirmaNo").addEventListener("click", cancelarConfirmacion);
    $("hipConfirma").addEventListener("keydown", e => { if (e.key === "Escape") cancelarConfirmacion(); });
    $("hipCriaEstado").addEventListener("change", e => {
      filtros.estado = e.target.value; mostrarMas = 48; pintarCriaturas();
      if (online && (filtros.estado === "retiradas" || filtros.estado === "todas" || filtros.estado === "leyendas") && !online.retiradasCargadas) { online.retiradasCargadas = true; online.leerRetiradas().then(pintarCriaturas); }
    });
    $("hipCriaOrden").addEventListener("change", e => { filtros.orden = e.target.value; pintarCriaturas(); });
    $("hipCriaBuscar").addEventListener("input", e => { filtros.q = e.target.value; mostrarMas = 48; pintarCriaturas(); });
    $("hipCriaMas").addEventListener("click", () => { mostrarMas += 48; pintarCriaturas(); });
    $("hipOculto").addEventListener("change", e => { oculto = e.target.checked; try { localStorage.setItem(CLAVE_OCULTO, oculto ? "1" : "0"); } catch (x) { /* sin almacenamiento */ } nUI = -1; pintarTodo(); if (fichaId != null) abrirFicha(fichaId); });
    $("hipReiniciar").addEventListener("click", async () => {
      const semilla = await dialogo.pedir("Se borra este mundo, tus tokens y tus apuestas, y empieza otro. Escribe una semilla, o déjala vacía para una al azar.", "", { titulo: "Empezar un mundo nuevo", marcador: "mundo-1", aceptar: "Empezar" });
      if (semilla === null) return;
      crear(semilla.trim() || semillaAzar());
    });
    $("hipMonedas").addEventListener("click", async () => {
      if (!(await dialogo.confirmar(`Vuelves a tener ${SALDO_INICIAL} tokens y se borran tus apuestas pendientes. El mundo sigue igual.`, { titulo: "Reiniciar los tokens", aceptar: "Reiniciar" }))) return;
      est.pendientes = []; est.historial = []; est.saldo = SALDO_INICIAL; guardar(); pintarTodo(); pintarPendientesCarrera();
    });
    window.addEventListener("beforeunload", guardar);
    document.addEventListener("visibilitychange", () => { if (document.hidden) guardar(); });
  }

  /* ---------------------------------------------------------------- modo servidor */
  function alCambiarOnline(tipo) {
    if (!online) return;   // la primera lectura llega antes de que la página tenga el objeto
    if (tipo === "carrera") {
      const liq = est.liquidadas || []; est.liquidadas = [];
      const ganadas = liq.filter(h => h.gana), perdidas = liq.filter(h => !h.gana && !h.devuelta);
      if (liq.length && !mostrarResultado(liq, 0, est.resultados[0] ? est.resultados[0].nombre : "")) avisar([ganadas.length ? `Ganaste ${monedas(ganadas.reduce((t, h) => t + h.pago, 0))} tokens (${ganadas.length} ${ganadas.length === 1 ? "apuesta" : "apuestas"})` : "", perdidas.length ? `Perdiste ${perdidas.length} ${perdidas.length === 1 ? "apuesta" : "apuestas"}` : ""].filter(Boolean).join(" · "), ganadas.length ? "bien" : "mal");
      nUI = -1; escena = null;
    }
    pintarTodo();
  }
  function apiOnlineCuadra() {
    const lineaje = p => { if (p) D.registrar(p); return p; };
    return {
      M, D, monedas, edadTxt, estrellasTxt, listo: () => !!(online && est && m.proxima),
      saldo: () => est.saldo, perfil: id => perfilDe(id),
      nombreJugador: () => { try { return localStorage.getItem("compendioUsername") || "Jugador"; } catch (e) { return "Jugador"; } },
      adoptada: () => online.adoptada(),
      mias: () => online.mias().map(x => ({ p: lineaje(x.p), c: x.c })),
      calendario: () => online.calendario(),
      mercado: () => online.perfiles().filter(x => !x.dueno && x.precio && x.estado === "activo" && !m.proxima.entrantes.some(e => e.id === x.id)).map(lineaje)
        .sort((a, b) => (a.etapa === "cría" || a.etapa === "potro" ? 0 : 1) - (b.etapa === "cría" || b.etapa === "potro" ? 0 : 1) || a.precio - b.precio).slice(0, 40),
      sementales: () => online.perfiles().filter(x => x.estado === "criador" && x.sexo === "m" && x.montaPrecio).map(lineaje),
      avisos: () => est.avisos,
      todas: () => online.perfiles(),
      cargarHistoria: () => { if (online.retiradasCargadas) return Promise.resolve(false); online.retiradasCargadas = true; return online.leerRetiradas().then(() => true, () => false); },   // todas las criaturas que se conocen (para los descendientes del árbol)
      objetos: () => { const l = online.mias(); return (l[0] && l[0].c && l[0].c.objetos) || []; },   // los objetos del criadero viajan en lo privado de cada criatura mía
      casa: () => hayCasa(),
      cuadra: () => { const l = online.mias(), c = (l[0] && l[0].c) || {}; return { plazas: c.plazas || C.MAX_CABALLOS, ampliacion: c.ampliacion || 0, inst: c.inst || { vet: 0, pista: 0 }, divisa: c.divisa || null }; },   // y lo de la cuadra entera, igual
      clave: () => "s" + online.yo,
      ordenar: o => online.ordenar(o)
    };
  }
  function ponerModoServidor() {
    oculto = false;
    document.querySelector(".hip-modo").textContent = "Servidor: un mundo para todos, a la hora real";
    ["hipVelocidad", "hipSaltar", "hipRelojPrueba"].forEach(id => $(id).classList.add("hidden"));
    document.querySelectorAll(".hip-solo-local").forEach(el => el.classList.add("hidden"));
    $("hipRelojNota").textContent = "";
  }
  async function iniciarServidor() {
    if (/[?&]local\b/.test(location.search) || !window.HipodromoOnline) return false;
    let r;
    // si el servidor tarda demasiado se sigue con la prueba local; si responde más tarde, se deja de preguntarle
    let tarde = false;
    const intento = window.HipodromoOnline.conectar(M, alCambiarOnline);
    intento.then(x => { if (tarde && x.ok) x.en.parar(); }, () => {});
    try { r = await Promise.race([intento, new Promise(ok => setTimeout(() => { tarde = true; ok({ ok: false, motivo: "servidor", detalle: "tardó demasiado en pedir " + window.HipodromoOnline.paso() }); }, 40000))]); }
    catch (e) { r = { ok: false, motivo: "servidor", detalle: String(e && e.message || e) }; }
    if (!r.ok) {
      const nota = $("hipModoNota"), motivos = { sesion: 'Estás en la prueba local: el mundo corre en este navegador. Para entrar al mundo de verdad, <a href="fichas.html">inicia sesión</a> y vuelve.', vacio: "Estás en la prueba local: el servidor todavía no tiene el hipódromo en marcha.", servidor: "Estás en la prueba local: no se pudo hablar con el servidor." };
      if (r.motivo === "servidor") console.warn("Hipódromo: no se pudo conectar:", r.detalle);
      if (nota) {
        nota.innerHTML = (motivos[r.motivo] || motivos.servidor) + (r.motivo === "servidor" ? ' <button type="button" class="hip-boton chico" id="hipReintentar">Reintentar</button>' : "");
        nota.classList.remove("hidden");
        const re = $("hipReintentar"); if (re) re.addEventListener("click", () => { window.HipEspera.poner(re, "Conectando pi pu pi pu"); location.reload(); });
      }
      return false;
    }
    online = r.en; est = online.est; m = online.m;
    ponerModoServidor();
    if (window.HipodromoCuadraUI) cuadraUI = window.HipodromoCuadraUI.crear(apiOnlineCuadra(), $("hipCuadra"), { pleno: PLENO });
    if (window.HipodromoCartas) cartasUI = window.HipodromoCartas.crear({ supa: online.supa, yo: online.yo, saldo: () => est.saldo, monedas, refrescarCuenta: online.refrescarCuenta }, $("hipCartas"));
    $("hipCargando").classList.add("hidden");
    pintarTodo();
    requestAnimationFrame(ts => { ultimoMarco = ts; bucle(ts); });
    return true;
  }

  /* ---------------------------------------------------------------- la cuadra (modo local) */
  const conLinaje = p => { D.registrar(p); return p; };
  const apiLocal = {
    M, D, monedas, edadTxt, estrellasTxt, listo: () => !!(est && m),
    saldo: () => est.saldo,
    perfil: id => perfilDe(id),
    nombreJugador: () => { try { return localStorage.getItem("compendioUsername") || "Tú"; } catch (e) { return "Tú"; } },
    adoptada: () => !!(m.duenos && m.duenos[YO] && m.duenos[YO].adoptada),
    mias: () => M.cuadraDe(m, YO).map(c => ({ p: conLinaje(M.perfil(m, c)), c: M.perfilCuadra(m, c) })),
    calendario: () => M.calendarioVisible(m).map(x => Object.assign(x, { cierra: M.horaDe(m, x.n - 1) + C.APLICAR_SEG * 1000 })),
    mercado: () => M.enVenta(m).map(c => conLinaje(M.perfil(m, c))).sort((a, b) => (a.etapa === "cría" || a.etapa === "potro" ? 0 : 1) - (b.etapa === "cría" || b.etapa === "potro" ? 0 : 1) || a.precio - b.precio).slice(0, 40),
    sementales: () => m.criadores.filter(c => c.sexo === "m" && M.edadAnios(m.n, c) < 12).map(c => conLinaje(M.perfil(m, c))),
    avisos: () => est.avisos,
    todas: () => m.vivos.concat(m.criadores).map(c => M.perfil(m, c)),
    objetos: () => ((m.duenos && m.duenos[YO] && m.duenos[YO].objetos) || []),
    casa: () => true,
    cuadra: () => { const du = (m.duenos && m.duenos[YO]) || {}; return { plazas: M.maxCuadra(m, YO), ampliacion: du.ampliacion || 0, inst: { vet: M.nivelInst(m, YO, "vet"), pista: M.nivelInst(m, YO, "pista") }, divisa: du.divisa || null }; },
    clave: () => "local",
    async ordenar(o) {
      const saldos = { [YO]: est.saldo };
      const r = M.procesarOrdenes(m, [Object.assign({ oid: 1, dueno: YO }, o)], saldos);
      const res = r.resultados[0];
      if (!res.ok) return res;
      est.saldo = saldos[YO];
      est.avisos = (r.avisos || []).filter(a => a.dueno === YO).reverse().concat(est.avisos || []).slice(0, 60);
      est.noticias = r.noticias.slice().reverse().concat(est.noticias).slice(0, MAX_NOTICIAS);
      nUI = -1; guardar(); pintarTodo();
      return res;
    }
  };

  /* ---------------------------------------------------------------- arranque */
  async function iniciar() {
    iniciarEventos();
    if (await iniciarServidor()) return;
    if (window.HipodromoCuadraUI) cuadraUI = window.HipodromoCuadraUI.crear(apiLocal, $("hipCuadra"), { pleno: PLENO });
    est = cargar();
    if (est) {
      m = est.mundo; est.vel = est.vel == null ? 10 : est.vel;
      pintarTodo();
    } else crear(semillaAzar());
    requestAnimationFrame(ts => { ultimoMarco = ts; bucle(ts); });
  }
  iniciar();
})();
