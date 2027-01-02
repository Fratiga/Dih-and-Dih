/* =============================================================================
   TABLERO — Circo Estrellado. El DJ lanza una prueba desde la barra; cada jugador la juega en su pantalla contra un
   enemigo distinto, y el navegador del DJ aplica lo que salga: aviso en el chat, efecto en las fichas y daño.
   Los navegadores se hablan por el broadcast «circo»:
     DJ → abrir, ya, ack, cancelar      jugador → hola, listo, fin
   Rush: cada jugador encadena cinco pruebas seguidas (manda «paso» tras cada una) y el daño se apunta al terminar la ronda.
   Feria: uno juega un puesto y los demás lo ven en vivo (el que juega manda «ver» con fotos de su partida).
   Pabellón de las bestias (circo-pabellon.js): DJ → pab, pabfin      jugador → pabhacer
   La función del Director (baraja, Fatiga y Aplauso) vive entera en el navegador del DJ.
============================================================================= */
(function () {
  const C = window.CircoJuegos;
  const ID = "circo";
  const ZONAS = {
    compas: ["cornelio", "olegario", "anacleto", "ludovico", "heliodoro"],
    concierto: ["cornelio"],
    martillo: ["tiburcio", "casilda", "evaristo", "baldo", "colette", "pancracio", "dalila", "nicanor", "benicio"],
    cuerda: ["los péndulo", "dorian", "eladio", "madame zafra"],
    gabinete: ["madame barbuda", "madame ojos", "el nudo", "teodoro"],
    hilo: ["el director"], mascaras: ["el director"], dedal: ["el director"],
    cierra: ["el director"], escena: ["el director"], canon: ["el director"], caida: ["el director"], medidas: ["el director"],
  };
  const LIDER = { compas: "cornelio", concierto: "cornelio", martillo: "tiburcio", cuerda: "los péndulo", gabinete: "madame barbuda" };
  const TECLAS = { compas: C.VIA_SIGNO, concierto: C.VIA_SIGNO, cuerda: ["◀", "▶"], cierra: ["1", "2", "3"], escena: ["W", "A", "S", "D", "🖱"], medidas: ["Espacio", "🖱"] };
  const FENOMENOS = ["barbuda", "ojos", "nudo", "teodoro"];
  const GRUPO = /(^|[^a-záéíóú])(ryn|eledar|cassius|hooey|laia|torvrena)([^a-záéíóú]|$)/i;
  const EFECTOS = ["circo_desventaja", "circo_ventaja", "circo_dano"];

  let TB = null, dentro = false, boton = null, panel = null;
  let ronda = null;          // la que dirige el DJ
  let mia = null;            // la que está jugando este navegador
  let cola = Promise.resolve();
  const eleccion = { pestaña: null, juego: null, dif: 3, restarPV: true, filas: new Map(), carta: null };
  const Pab = window.CircoPabellon;
  const guardado = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const guardar = (k, v) => { try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch (e) { /* sin almacenamiento */ } };
  let funcion = guardado("circo-funcion"), pab = guardado("circo-pabellon");
  let mesa = null;           // la pantalla del pabellón abierta en este navegador
  if (pab && (!pab.estado || pab.estado.v !== 4)) pab = null;    // una partida guardada con el plano anterior no sirve

  const el = html => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const esc = s => TBUI.esc(String(s == null ? "" : s));
  const min = s => String(s || "").trim().toLowerCase();
  const dado = (n, caras) => { let t = 0; for (let i = 0; i < n; i++) t += 1 + Math.floor(Math.random() * caras); return t; };
  const enviar = d => TB.red.emitir(ID, Object.assign({ escena: ronda ? ronda.escena : TB.escenaId }, d));
  const aviso = (texto, error) => TBUI.aviso(texto, error);

  /* ------------------------------------------------------------ quién juega y contra quién */
  const fichas = () => (TB.L ? TB.L.objetos().filter(o => o.tipo === "imagen" && (o.capa === "fichas" || o.capa === "gm") && (o.datos || {}).src) : []);
  const nombre = o => (o.datos || {}).nombre || "Ficha";
  // Quién mueve la ficha: lo que diga la propia ficha y, si representa un personaje, también su entrada del diario
  const deJugador = o => {
    const diario = (o.datos || {}).representa ? TB.diario.get(o.datos.representa) : null;
    return [...new Set([...(o.controladores || []), ...((diario && diario.controladores) || [])])].filter(u => u !== TB.yo.uid);
  };
  // En el chat y en la pantalla, el nombre corto del personaje («Ryn», no «Ryn Feycrown»)
  const corto = o => String(((o.datos || {}).representa && (TB.diario.get(o.datos.representa) || {}).nombre) || nombre(o)).trim().split(/\s+/)[0];
  const delGrupo = o => o.capa === "fichas" && (deJugador(o).length > 0 || GRUPO.test(nombre(o)));
  function participantes() {
    const vistos = new Set();
    return fichas().filter(delGrupo)
      .sort((a, b) => (GRUPO.test(nombre(b)) ? 1 : 0) - (GRUPO.test(nombre(a)) ? 1 : 0) || nombre(a).localeCompare(nombre(b)))
      .map(o => {
        const u = deJugador(o)[0];
        const va = !!u && !vistos.has(u);   // una prueba por jugador: la mascota o el familiar no juega solo
        if (u) vistos.add(u);
        return { o, va };
      });
  }
  function enemigos(juego) {
    const otros = fichas().filter(o => !delGrupo(o));
    const zona = otros.filter(o => ZONAS[juego].includes(min(nombre(o))));
    const lista = zona.length ? zona : otros;
    return lista.sort((a, b) => (min(nombre(b)) === LIDER[juego] ? 1 : 0) - (min(nombre(a)) === LIDER[juego] ? 1 : 0) || nombre(a).localeCompare(nombre(b)));
  }
  function juegoDeLaPagina() {
    const n = min((TB.escena() || {}).nombre);
    if (n.includes("payaso")) return "martillo";
    if (n.includes("acr")) return "cuerda";
    if (n.includes("fen")) return "gabinete";
    if (n.includes("director") || n.includes("función")) return "hilo";
    return "compas";
  }

  /* ------------------------------------------------------------ panel del DJ */
  function asegurarBoton() {
    if (!TB.esGM()) return;
    const barra = document.getElementById("tbBarra");
    if (!barra) return;
    if (!boton || !boton.isConnected) {
      boton = el(`<button type="button" class="tb-barra-btn circo-btn" title="Pruebas del circo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="M12 3L3 11h18L12 3zM5 11v10M19 11v10M3 21h18M10 21c0-4 1-7 2-10 1 3 2 6 2 10M12 3V1.5"/></svg></button>`);
      boton.addEventListener("click", () => (panel ? cerrarPanel() : abrirPanel()));
      barra.insertBefore(boton, barra.querySelector(".tb-barra-pie") || null);
    }
    boton.hidden = !(dentro || /circo/i.test((TB.escena() || {}).nombre || "")) && !ronda && !pab;
  }
  function cerrarPanel() { if (panel) panel.remove(); panel = null; }
  function abrirPanel() {
    cerrarPanel();
    panel = el(`<div class="circo-panel" role="dialog" aria-label="Pruebas del circo"></div>`);
    document.body.appendChild(panel);
    eleccion.juego = null; eleccion.pestaña = null; eleccion.carta = null; eleccion.filas.clear();
    pintarPanel();
  }
  const marca = (texto, activo, datos) => `<button type="button" class="circo-op${activo ? " activo" : ""}" ${datos}>${texto}</button>`;
  function pintarPanel() {
    if (!panel) return;
    panel.innerHTML = "";
    panel.appendChild(el(`<div class="circo-cab"><strong>Pruebas del circo</strong><button type="button" class="circo-x" data-cerrar title="Cerrar">✕</button></div>`));
    const c = el(`<div class="circo-cuerpo"></div>`);
    panel.appendChild(c);
    if (!eleccion.pestaña) eleccion.pestaña = /animal|jaula/i.test((TB.escena() || {}).nombre || "") ? "pabellon" : /feria/i.test((TB.escena() || {}).nombre || "") ? "feria" : "prueba";
    const tabs = el(`<div class="circo-tabs">${[["prueba", "Prueba"], ["feria", "Feria"], ["rush", "Rush"], ["funcion", "Función"], ["pabellon", "Pabellón"], ["concierto", "Concierto"]].map(([k, v]) => marca(v, eleccion.pestaña === k, `data-tab="${k}"`)).join("")}</div>`);
    tabs.querySelectorAll("[data-tab]").forEach(b => { b.onclick = () => { eleccion.pestaña = b.dataset.tab; pintarPanel(); }; });
    panel.insertBefore(tabs, c);
    if (eleccion.pestaña === "funcion") pintarFuncion(c);
    else if (eleccion.pestaña === "pabellon") pintarPabellon(c);
    else if (eleccion.pestaña === "concierto") { if (ronda && ronda.concierto) pintarRonda(c); else pintarConcierto(c); }
    else if (eleccion.pestaña === "feria") { if (ronda && ronda.feria) pintarRonda(c); else pintarFeria(c); }
    else if (eleccion.pestaña === "rush") { if (ronda && ronda.rush) pintarRonda(c); else pintarRush(c); }
    else if (ronda) pintarRonda(c); else pintarAjustes(c);
    panel.querySelector("[data-cerrar]").onclick = cerrarPanel;
  }
  function pintarAjustes(c) {
    if (!eleccion.juego) eleccion.juego = juegoDeLaPagina();
    const carta = funcion && eleccion.carta != null ? funcion.cartas[eleccion.carta] : null;
    if (carta) c.appendChild(el(`<p class="circo-titulo">Función, acto ${carta.acto}. ${GRUPAL.includes(carta.juego) ? "De grupo" : "Un solo intérprete"}</p>`));
    c.appendChild(el(`<div class="circo-grupo">${Object.entries(C.JUEGOS).map(([k, v]) => marca(v, eleccion.juego === k, `data-juego="${k}"`)).join("")}</div>`));
    c.appendChild(el(`<div class="circo-difs">${C.DIFICULTADES.map((v, i) => marca(v, eleccion.dif === i, `data-dif="${i}"`)).join("")}</div>`));
    const quienes = participantes(), contra = enemigos(eleccion.juego);
    if (!quienes.length) c.appendChild(el(`<p class="tb-nota">Pon en la página las fichas de los jugadores.</p>`));
    if (!contra.length) c.appendChild(el(`<p class="tb-nota">No hay fichas de enemigos en esta página.</p>`));
    let turno = 0;
    quienes.forEach(({ o, va }) => {
      let f = eleccion.filas.get(o.id);
      // En la función las pruebas de uno solo empiezan sin nadie marcado
      if (!f) { f = { va: carta && !GRUPAL.includes(carta.juego) ? false : va }; eleccion.filas.set(o.id, f); }
      if (!contra.some(e => e.id === f.enemigo)) f.enemigo = contra.length ? contra[turno % contra.length].id : null;
      if (f.va) turno++;
      const fila = el(`<div class="circo-fila${f.va ? "" : " fuera"}">
        <button type="button" class="circo-quien${f.va ? " activo" : ""}" title="Participa o no"><img src="${esc(o.datos.src)}" alt=""><span>${esc(nombre(o))}</span></button>
        <span class="circo-vs">contra</span>
        <select aria-label="Enemigo de ${esc(nombre(o))}">${contra.map(e => `<option value="${e.id}"${e.id === f.enemigo ? " selected" : ""}>${esc(nombre(e))}</option>`).join("")}</select></div>`);
      fila.querySelector(".circo-quien").onclick = () => { f.va = !f.va; pintarPanel(); };
      fila.querySelector("select").onchange = ev => { f.enemigo = ev.target.value; };
      c.appendChild(fila);
    });
    c.appendChild(el(`<div class="circo-grupo">${marca("Restar PV", eleccion.restarPV, "data-pv")}<button type="button" class="circo-op" data-limpiar>Quitar efectos</button></div>`));
    const ir = el(`<button type="button" class="tb-btn tb-btn-acento circo-ir">Empezar</button>`);
    ir.disabled = !contra.length || !quienes.some(q => eleccion.filas.get(q.o.id).va);
    ir.onclick = empezarRonda;
    c.appendChild(ir);
    c.querySelectorAll("[data-juego]").forEach(b => { b.onclick = () => { eleccion.juego = b.dataset.juego; eleccion.carta = null; eleccion.filas.forEach(f => { f.enemigo = null; }); pintarPanel(); }; });
    c.querySelectorAll("[data-dif]").forEach(b => { b.onclick = () => { eleccion.dif = Number(b.dataset.dif); pintarPanel(); }; });
    c.querySelector("[data-pv]").onclick = () => { eleccion.restarPV = !eleccion.restarPV; pintarPanel(); };
    c.querySelector("[data-limpiar]").onclick = quitarEfectos;
  }
  const ESTADOS_RONDA = { esperando: "sin responder", listo: "listo", jugando: "jugando", fin: "" };
  function pintarRonda(c) {
    const titulo = ronda.concierto ? `Concierto de Cornelio · ${C.DIFICULTADES[ronda.dif]}` : ronda.rush ? `Rush, ronda ${ronda.rush.n} · ${C.DIFICULTADES[ronda.dif]}` : `${ronda.feria ? PUESTOS_FERIA[ronda.juego][0] : C.JUEGOS[ronda.juego]} · ${C.DIFICULTADES[ronda.dif]}${ronda.feria ? ` · ${ronda.publico ? "con" : "sin"} público` : ""}`;
    c.appendChild(el(`<p class="circo-titulo">${esc(titulo)}</p>`));
    if (ronda.rush) c.appendChild(el(`<p class="tb-nota">${ronda.rush.lista.map(k => esc(C.JUEGOS[k])).join(" · ")}</p>`));
    if (musicaDe(ronda)) {
      const m = musicaDe(ronda);
      const bloque = el(`<div><p class="tb-nota" data-suena="${esc(m.nombre)}">♪ ${esc(m.nombre)}</p><button type="button" class="circo-op" data-saltar hidden>Que salgan ya</button></div>`);
      bloque.querySelector("[data-saltar]").onclick = () => { ponerCancion(m, m.sale); enviar({ t: "ya", ronda: ronda.id, inicio: m.inicio }); if (mia && mia.ronda === ronda.id) mia.salida(m.inicio); lineaCancion(); };
      c.appendChild(bloque);
      setTimeout(lineaCancion);
    }
    const avance = j => {
      const h = j.hechos || [], n = h.length, d = h.reduce((a, b) => a + b.dano, 0);
      if (!ronda.rush || !n) return j.estado === "fin" ? j.r + " (" + j.resumen + ")" : ESTADOS_RONDA[j.estado];
      return `${j.estado === "fin" ? "" : `${n} de ${ronda.rush.lista.length} · `}${d} de daño`;
    };
    ronda.jugadores.forEach(j => {
      const fila = el(`<div class="circo-fila"><span class="circo-quien activo"><img src="${esc(j.src)}" alt=""><span>${esc(j.nombre)}</span></span>
        <span class="circo-estado">${esc(avance(j))}</span></div>`);
      if (j.estado !== "fin") {
        const aqui = el(`<button type="button" class="circo-op" title="Juégalo tú en esta pantalla">Jugar aquí</button>`);
        aqui.onclick = () => abrirJuego(datosRonda(), j, true);
        fila.appendChild(aqui);
      }
      c.appendChild(fila);
    });
    const pendientes = ronda.jugadores.some(j => j.estado !== "fin");
    c.appendChild(el(`<div class="circo-grupo">${pendientes && !ronda.ya ? '<button type="button" class="tb-btn tb-btn-acento" data-ya>¡Ya!</button>' : ""}
      ${pendientes ? '<button type="button" class="circo-op" data-reenviar>Reenviar</button>' : ""}
      ${pendientes && ronda.feria ? '<button type="button" class="circo-op" data-mirar>Mirar</button>' : ""}
      ${(pendientes && ronda.rush) || (ronda.concierto && ronda.jugadores.some(j => j.estado === "esperando")) ? '<button type="button" class="circo-op" data-cerrar-ronda title="Sin esperar a los que faltan">Cerrar ronda</button>' : ""}
      <button type="button" class="circo-op" data-terminar>${pendientes ? "Cancelar" : ronda.feria ? "Otro turno" : ronda.rush || ronda.concierto ? "Seguir" : "Nueva prueba"}</button></div>`));
    const q = s => c.querySelector(s);
    if (q("[data-ya]")) q("[data-ya]").onclick = darSalida;
    if (q("[data-cerrar-ronda]")) q("[data-cerrar-ronda]").onclick = ronda.concierto ? dejarFuera : cerrarRonda;
    if (q("[data-mirar]")) q("[data-mirar]").onclick = () => { cerrados.delete(ronda.id); abrirMirador(datosRonda()); };
    if (q("[data-reenviar]")) q("[data-reenviar]").onclick = () => enviar(Object.assign({ t: "abrir" }, datosRonda()));
    q("[data-terminar]").onclick = () => { enviar({ t: "cancelar", ronda: ronda.id }); if (mia && mia.ronda === ronda.id) cerrarJuego(); if (mirador && mirador.ronda === ronda.id) cerrarMirador(); ronda = null; pintarPanel(); };
  }

  const datosRonda = () => ({ ronda: ronda.id, juego: ronda.juego, dif: ronda.dif, ya: ronda.ya,
    jugadores: ronda.jugadores.filter(j => j.estado !== "fin").map(j => ({ o: j.o, uids: j.uids, todos: j.todos, nombre: j.nombre, src: j.src, e: j.e, hechos: j.hechos })), rush: ronda.rush || null,
    concierto: !!ronda.concierto, musica: ronda.musica || null,
    grupo: ronda.grupo, sujetos: ronda.sujetos, feria: !!ronda.feria, publico: !!ronda.publico, funcion: ronda.carta != null });
  // Quién puede salir retratado en el Gabinete: el grupo y los fenómenos
  const sujetos = grupo => [...grupo.map(({ o }) => ({ src: o.datos.src })),
    ...fichas().filter(o => ZONAS.gabinete.includes(min(nombre(o)))).map(o => ({ src: o.datos.src })),
    ...FENOMENOS.map(n => ({ src: `assets/enemigos/circo-${n}.png` }))];

  function empezarRonda() {
    const juego = eleccion.juego, dif = eleccion.dif;
    const grupo = participantes();
    const jugadores = grupo.filter(q => (eleccion.filas.get(q.o.id) || {}).va).map(({ o }) => {
      const e = TB.L.objeto(eleccion.filas.get(o.id).enemigo);
      if (!e) return null;
      return { o: o.id, uids: deJugador(o), todos: !!o.controlan_todos, nombre: corto(o), src: o.datos.src, repr: o.datos.representa || null,
        e: { o: e.id, nombre: nombre(e), src: e.datos.src }, estado: "esperando" };
    }).filter(Boolean);
    if (!jugadores.length) return;
    const carta = funcion && eleccion.carta != null && funcion.cartas[eleccion.carta].juego === juego ? eleccion.carta : null;
    ronda = { id: "r" + Date.now().toString(36), juego, dif, ya: false, escena: TB.escenaId, restarPV: eleccion.restarPV, jugadores, carta, sujetos: sujetos(grupo),
      grupo: grupo.map(({ o }) => ({ id: o.id, nombre: corto(o), src: o.datos.src })) };
    enviar(Object.assign({ t: "abrir" }, datosRonda()));
    pintarPanel();
  }
  function darSalida() {
    if (!ronda) return;
    ronda.ya = true;
    ronda.jugadores.forEach(j => { if (j.estado === "listo") j.estado = "jugando"; });
    const m = ronda.rush && ronda.rush.musica;
    if (m && !m.inicio) ponerCancion(m, cancionDe(ronda.rush.n).desde);
    enviar({ t: "ya", ronda: ronda.id, inicio: m ? m.inicio : null });
    if (mia && mia.ronda === ronda.id) mia.salida(m && m.inicio);
    pintarPanel();
  }

  /* ------------------------------------------------------------ lo que sale de cada prueba */
  // Lo que se cuenta en el chat y lo que les pasa a las fichas. Corto y en llano
  function consecuencias(j, res) {
    const P = j.nombre, E = j.e.nombre, lider = min(E) === LIDER[ronda.juego], lista = [];
    const sale = (texto, efectos, de) => lista.push({ texto, efectos: efectos || [], de: de || null });
    const R = res.r;
    if (ronda.juego === "compas" || ronda.juego === "concierto") {
      if (R === "Perfecto") sale(lider ? `${E} pierde Compás y tiene desventaja en su próxima salvación.` : `${E} tiene desventaja en su próxima salvación.`, [{ o: j.e.o, estado: "circo_desventaja" }]);
      else if (R === "Con errores") { const n = dado(1, 6); sale(`${P} recibe ${n} de daño de trueno.`, [{ o: j.o, dano: n }], j); }
      else { const n = dado(3, 6), m = dado(1, 6); sale(`${P} recibe ${n} de daño de trueno. Quien esté a 10 pies de un músico recibe ${m}.`, [{ o: j.o, dano: n }], j); }
    } else if (ronda.juego === "martillo") {
      if (R === "Perfecto") sale(lider ? `${E} pierde Remate y no puede usar Otra vez en pie esta ronda.` : `${E} tiene desventaja en su próximo ataque.`, [{ o: j.e.o, estado: "circo_desventaja" }]);
      else if (R === "Con errores") sale(`${P} aguanta a ${E}, no pasa nada.`, [], j);
      else { const n = dado(2, 6); sale(`${P} recibe ${n} de daño.${lider ? ` A 30 pies de ${E}, Sabiduría CD 14 o sin acción adicional.` : ""}`, [{ o: j.o, dano: n }], j); }
      Object.entries(res.amigos || {}).forEach(([id, veces]) => {
        const amigo = ronda.grupo.find(a => a.id === id);
        if (!amigo) return;
        const n = dado(veces, 4);
        sale(`${P} le dio ${veces > 1 ? veces + " martillazos" : "un martillazo"} a ${amigo.nombre}. ${amigo.nombre} recibe ${n} de daño.`, [{ o: id, dano: n }]);
      });
    } else if (ronda.juego === "gabinete") {
      if (R === "Perfecto") sale(`${P} tiene ventaja en su primer ataque contra ${E}. Madame Barbuda pierde su reacción.`, [{ o: j.o, estado: "circo_ventaja" }, { o: j.e.o, estado: "circo_desventaja" }], j);
      else if (R === "Con errores") sale(`${P} encuentra a ${E}. Se van sus dobles.`, [], j);
      else sale(`${E} está humillado y ataca a ${P} con 1d6 de daño extra.`, [{ o: j.o, estado: "circo_desventaja" }]);
    } else if (ronda.juego === "hilo") {
      const parte = res.dato || "la parte pedida";
      if (R !== "Fallo") sale(`${P} corta el hilo. ${parte.charAt(0).toUpperCase() + parte.slice(1)} del dragón queda inútil.`, [{ o: j.e.o, estado: "circo_desventaja" }], j);
      else { const n = dado(1, 8); sale(`${P} no corta el hilo. El dragón le pega: ${n} de daño.`, [{ o: j.o, dano: n }], j); }
    } else if (ronda.juego === "mascaras") {
      if (R === "Perfecto") sale(`El Director pierde Cambio de vestuario.`, [{ o: j.e.o, estado: "circo_desventaja" }]);
      else if (R === "Con errores") sale(`${P} aguanta la máscara, no pasa nada.`, [], j);
      else { const n = dado(1, 6); sale(`A ${P} le aprieta la máscara: ${n} de daño psíquico.`, [{ o: j.o, dano: n }], j); }
    } else if (ronda.juego === "dedal") {
      if (R === "Perfecto") sale(`${P} encuentra el botón. El Director empieza el combate con una Resistencia legendaria menos.`, [{ o: j.e.o, estado: "circo_desventaja" }], j);
      else sale(`${P} pierde de vista el botón.`, [], j);
    } else if (ronda.juego === "cierra") {
      if (R === "Perfecto") sale(`${P} no deja pasar ninguna bestia. Jovita está de su lado.`, [{ o: j.o, estado: "circo_ventaja" }], j);
      else if (R === "Con errores") sale(`A ${P} se le escapa una bestia, no pasa nada.`, [], j);
      else { const n = dado(1, 6); sale(`Las bestias llegan al público. ${P} recibe ${n} de daño psíquico.`, [{ o: j.o, dano: n }], j); }
    } else if (PROPIAS[ronda.juego]) {
      const x = PROPIAS[ronda.juego];
      if (R === "Perfecto") sale(GANCHOS[ronda.juego](P), [{ o: j.o, estado: "circo_ventaja" }], j);
      else if (R === "Con errores") sale(`${P} sale del paso, no pasa nada.`, [], j);
      else { const n = dado(1, x[0]); sale(`${x[1](P)} ${n} de daño ${x[2]}.`, [{ o: j.o, dano: n }], j); }
    } else {
      if (R === "Perfecto") sale(`${P} puede caer donde quiera en el mapa y tiene ventaja en su próximo ataque. ${lider ? "Los Péndulo pierden Relevo." : `${E} tiene desventaja en su próximo ataque.`}`,
        [{ o: j.o, estado: "circo_ventaja" }, { o: j.e.o, estado: "circo_desventaja" }], j);
      else if (R === "Con errores") sale(`${P} se mantiene en la cuerda, no pasa nada.`, [], j);
      else { const n = dado(2, 6); sale(`${P} cae 20 pies, recibe ${n} de daño y queda derribado.`, [{ o: j.o, dano: n }, { o: j.o, estado: "derribado" }], j); }
    }
    return lista;
  }
  // dado de daño, frase y tipo de las que solo salen en la función
  const PROPIAS = {
    escena: [6, P => `${P} queda fuera de su foco y recibe`, "radiante"],
    canon: [6, P => `El cañón alcanza a ${P} y le hace`, "contundente"],
    caida: [8, P => `Se le rompen las cosas a ${P} y recibe`, "cortante"],
    medidas: [8, P => `${P} se clava un alfiler y recibe`, "perforante"],
  };
  // Lo que se gana para el combate con una prueba perfecta
  const GANCHOS = {
    gabinete: () => "El Director pierde Tres caras.",
    cuerda: P => `El primer empujón o caída de ${P} en el combate no le afecta.`,
    compas: () => "La orquesta empieza el combate callada una ronda.",
    martillo: P => `${P} ve las trampillas del combate.`,
    cierra: () => "Jovita queda de su lado.",
    escena: () => "Las posiciones de ahora son las de salida del combate.",
    hilo: (P, parte) => `${parte} del dragón queda inútil.`,
    canon: P => `${P} tiene ventaja contra el cañón del escenario.`,
    caida: () => "Un contrapeso de la tramoya queda atado y no puede usarse.",
    mascaras: () => "El Director pierde Cambio de vestuario.",
    medidas: P => `Toma de medidas no puede marcar a ${P}.`,
    dedal: () => "El Director empieza el combate con una Resistencia legendaria menos.",
  };
  const GRUPAL = ["escena", "canon", "mascaras"];
  // En la función manda una sola tabla, y se aplica cuando han terminado todos
  function consecuenciasFuncion(r) {
    const lista = [], peso = x => (x === "Fallo" ? 2 : x === "Con errores" ? 1 : 0);
    const grupal = GRUPAL.includes(r.juego), errores = r.jugadores.reduce((a, j) => a + peso(j.r), 0);
    const total = grupal ? (errores === 0 ? 0 : errores === 1 ? 1 : 2) : Math.max(...r.jugadores.map(j => peso(j.r)));
    r.jugadores.forEach(j => {
      const P = j.nombre, mio = peso(j.r), bien = grupal ? total < 2 : mio < 2;
      const sale = (texto, efectos) => lista.push({ texto, efectos: efectos || [], de: j });
      if (!mio && !grupal) {
        sale(`El Director ofrece Aplauso a ${P}.`, [{ o: j.o, estado: "circo_ventaja" }]);
      }
      if (!bien && mio) { const n = dado(1, grupal ? 6 : 8); sale(`${P} recibe ${n} de daño.`, [{ o: j.o, dano: n, suelo: true }]); }
      else if (mio === 1 && !grupal) sale(`${P} supera la prueba por los pelos.`);
      if (r.juego === "hilo" && bien && j.dato) sale(GANCHOS.hilo(P, j.dato.charAt(0).toUpperCase() + j.dato.slice(1)));
      else if (!mio && !grupal && GANCHOS[r.juego] && r.juego !== "hilo") sale(GANCHOS[r.juego](P));
    });
    if (grupal) {
      const j = r.jugadores[0], texto = total === 0 ? `El Director ofrece Aplauso a todos. ${GANCHOS[r.juego](j.nombre)}` : total === 1 ? "El número sale por los pelos." : "El número sale mal.";
      lista.unshift({ texto, efectos: total === 0 ? r.jugadores.map(q => ({ o: q.o, estado: "circo_ventaja" })) : [], de: null });
    }
    return { lista, total };
  }
  async function ponerEstado(id, estado, poner) {
    const o = TB.L.objeto(id);
    if (!o) return;
    const lista = ((o.datos || {}).estados || []).filter(e => e.id !== estado);
    if (poner) lista.push({ id: estado });
    await TB.cambiarObjeto(id, { datos: Object.assign({}, o.datos, { estados: lista }) }, { sinDeshacer: true });
  }
  // Primero los PV temporales. Si la barra va enlazada a la hoja, el daño se apunta en la hoja
  // Con «suelo», la prueba nunca baja a nadie de la mitad de su vida máxima
  async function herir(id, n, suelo, cuenta) {
    const o = TB.L.objeto(id);
    if (!o) return false;
    const b = ((o.datos || {}).barras || [])[0];
    if (b && b.enlace) {
      const f = (await TB.red.fichas()).find(x => x.id === b.enlace), c = f && f.combate;
      if (!c) return false;
      const temp = Math.max(0, Number(c.pvTemp) || 0), tapa = Math.min(temp, n), ahora = Number(c.pvActual) || 0;
      const piso = suelo ? Math.min(ahora, Math.ceil((Number(c.pvMax) || 0) / 2)) : 0;
      const queda = Math.max(piso, ahora - (n - tapa));
      if (cuenta) cuenta.quitado = tapa + ahora - queda;
      await TB.red.fichaPV(b.enlace, { actual: queda, max: null, temp: temp - tapa });
      await TB.refrescarPV();
      return true;
    }
    if (b && b.valor !== "" && b.valor != null && Number.isFinite(Number(b.valor))) {
      const piso = suelo ? Math.min(Number(b.valor), Math.ceil((Number(b.max) || 0) / 2)) : 0;
      const queda = Math.max(piso, Number(b.valor) - n);
      if (cuenta) cuenta.quitado = Number(b.valor) - queda;
      await TB.cambiarBarra(id, 0, queda);
      return true;
    }
    return false;
  }
  // Escribe en el chat, marca las fichas y resta los PV de una lista de consecuencias
  async function contar(cosas, restar) {
    for (const s of cosas) {
      for (const f of s.efectos) {
        if (f.dano) {
          if (restar && TB.L.objeto(f.o) && !(await herir(f.o, f.dano, f.suelo, f))) aviso(`No pude restar los PV de ${s.de ? s.de.nombre : "una ficha"}; hazlo a mano.`, true);
          await ponerEstado(f.o, "circo_dano", true);
          setTimeout(() => { cola = cola.then(() => ponerEstado(f.o, "circo_dano", false)).catch(() => {}); }, 12000);
        } else await ponerEstado(f.o, f.estado, true);
      }
      const como = s.de && s.de.repr && (TB.diario.get(s.de.repr) || {}).tipo === "personaje" ? s.de.repr : null;
      const texto = s.remate ? s.remate() : s.texto;
      await TB.red.decir(texto, "todos", null, como).catch(() => TB.red.decir(texto, "todos", null, null));
    }
  }
  const encolar = f => { cola = cola.then(f).catch(e => aviso(TBUI.mensajeError(e), true)); };
  function recibirFin(d) {
    if (!ronda || d.ronda !== ronda.id) return;
    const j = ronda.jugadores.find(x => x.o === d.o);
    if (!j) return;
    enviar({ t: "ack", ronda: ronda.id, o: j.o });
    if (j.estado === "fin") return;
    j.estado = "fin"; j.r = d.r; j.resumen = d.resumen; j.dato = d.dato; j.amigos = d.amigos;
    const r = ronda;
    if (r.rush) {
      j.hechos = d.hechos || j.hechos || [];
      const errores = j.hechos.reduce((a, b) => a + Math.min(b.errores, 3), 0), dano = j.hechos.reduce((a, b) => a + b.dano, 0);
      if (TB.escenaId !== r.escena && dano) aviso(`Cambiaste de página: los PV de ${j.nombre} van a mano.`, true);
      const golpe = { o: j.o, dano, suelo: rush && rush.suelo };
      // El chat cuenta lo que de verdad se restó: con el tope de la mitad puede ser menos de lo que salió en los dados
      const remate = () => {
        if (!errores) return `${j.nombre} no falla ninguna.`;
        const falla = `${j.nombre} falla ${errores} ${errores === 1 ? "vez" : "veces"}`, q = golpe.quitado;
        if (q === undefined || q >= dano) return `${falla} y recibe ${dano} de daño.`;
        return q ? `${falla} y recibe ${q} de daño, hasta quedarse en la mitad.` : `${falla}. No baja de la mitad de sus PV.`;
      };
      encolar(() => contar([{ remate, efectos: dano ? [golpe] : [], de: j }], r.restarPV));
      if (rush && r.jugadores.every(x => x.estado === "fin")) { rush.hechas = Math.max(rush.hechas, r.rush.n); guardar("circo-rush", rush); }
    } else if (r.feria && r.dif !== 0) {
      const [grande, chico] = premio(r.juego), gana = d.r === "Perfecto" ? grande : d.r === "Con errores" ? chico : "", donde = PUESTOS_FERIA[r.juego][0];
      encolar(() => contar([{ texto: gana ? `${j.nombre} gana ${gana} en ${donde}.` : `${j.nombre} se queda sin premio en ${donde}.`, efectos: [], de: j }], false));
    } else if (r.dif !== 0 && d.r !== "Sin jugar") {
      if (TB.escenaId !== r.escena) aviso(`Cambiaste de página: los efectos y los PV de ${j.nombre} van a mano.`, true);
      if (r.carta == null) encolar(() => contar(consecuencias(j, d), r.restarPV));    // de una en una: dos pruebas pueden tocar la misma ficha
      else if (r.jugadores.every(x => x.estado === "fin")) {
        const { lista, total } = consecuenciasFuncion(r), carta = funcion && funcion.cartas[r.carta];
        if (carta && !carta.hecho) {
          carta.hecho = true; carta.r = ["Perfecto", "Con errores", "Fallo"][total];
          funcion.fatiga += total;
          if (total === 0) funcion.aplauso = [...new Set([...funcion.aplauso, ...r.jugadores.map(x => x.nombre)])];
          guardar("circo-funcion", funcion);
        }
        encolar(() => contar(lista, r.restarPV));
      }
    }
    pintarPanel();
  }

  /* ------------------------------------------------------------ el rush */
  // Antes de la pelea: cinco rondas de cinco pruebas seguidas, de Intermedio a Desquiciado. El Compás cierra cada ronda,
  // a tiempo con la parte movida de su canción
  const DIF_RUSH = [3, 4, 5, 6, 6];
  let rush = guardado("circo-rush");
  // En una ronda no se repite ninguna. De una ronda a otra sí se puede, pero cada vez que ya salió pesa mucho menos
  function nuevoRush() {
    const veces = {};
    const rondas = DIF_RUSH.map(() => {
      const r = [];
      while (r.length < 4) {
        const libres = Object.keys(C.JUEGOS).filter(k => k !== "compas" && !r.includes(k)), pesos = libres.map(k => Math.pow(.3, veces[k] || 0));
        let n = Math.random() * pesos.reduce((a, b) => a + b, 0), i = 0;
        while (i < libres.length - 1 && (n -= pesos[i]) > 0) i++;
        r.push(libres[i]);
      }
      r.forEach(k => { veces[k] = (veces[k] || 0) + 1; });
      return r.concat("compas");
    });
    return { hechas: 0, rondas, caras: 4, restarPV: true, suelo: true };
  }
  // Un Rush guardado de antes (cuatro rondas, sin el Compás al final) se sortea de nuevo
  if (rush && (rush.rondas.length !== DIF_RUSH.length || rush.rondas.some(r => r[r.length - 1] !== "compas"))) {
    rush = Object.assign(nuevoRush(), { hechas: rush.hechas, caras: rush.caras, restarPV: rush.restarPV, suelo: rush.suelo });
  }
  const apuntarRush = () => { guardar("circo-rush", rush); pintarPanel(); };

  /* la música: una canción por ronda, de la gramola del tablero */
  const cancionDe = n => (window.CircoMusica || []).find(c => c.ronda === n);
  function pistaDe(c) {
    if (!c) return null;
    const listas = ((TB.estado.gramola || {}).listas || []).slice().sort((a, b) => /circo/i.test(b.nombre) - /circo/i.test(a.nombre));
    const todas = listas.flatMap(l => l.pistas).filter(p => (p.tipo || "archivo") === "archivo");
    const clave = new RegExp(c.clave, "i");
    return todas.find(p => p.nombre === c.titulo) || todas.find(p => clave.test(p.nombre)) || null;
  }
  // Segundo de la canción: el del reproductor si está sonando aquí; si no, el que marca la hora en que se puso
  function relojDe(m) {
    let dif = null;
    return () => {
      const a = document.getElementById("tbAudio"), ahora = performance.now() / 1000;
      if (!a || a.dataset.orig !== m.src || a.paused || a.readyState < 2) { dif = null; return (Date.now() - m.inicio) / 1000; }
      const d = a.currentTime - ahora;
      dif = dif === null || Math.abs(d - dif) > .08 ? d : dif + (d - dif) * .05;
      return ahora + dif;
    };
  }
  function ponerCancion(m, segundo) {
    m.inicio = Date.now() - segundo * 1000;
    const mus = Object.assign({}, TB.estado.musica || {}, { src: m.src, nombre: m.nombre, tipo: "archivo", id: null, uri: null, inicio: m.inicio, pausado: false, pos: 0, lista: null, indice: 0, bucle: false });
    TB.estado.musica = mus;
    TB.lanzar("musica", mus);
    TB.red.actualizarEstado({ musica: mus }).catch(() => aviso("No se pudo poner la canción.", true));
  }
  const reloj = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, "0")}`;
  // Lo que queda de una canción del Rush que siga sonando, para no lanzar la ronda siguiente encima
  function quedaCancion() {
    const mus = TB.estado.musica || {};
    if (!mus.src || mus.pausado) return 0;
    const c = (window.CircoMusica || []).concat(window.CircoConcierto || []).find(x => { const p = pistaDe(x); return p && p.src === mus.src; });
    return c ? Math.max(0, c.dur - (Date.now() - mus.inicio) / 1000) : 0;
  }
  const musicaDe = r => (r ? (r.rush ? r.rush.musica : r.musica) || null : null);

  /* ------------------------------------------------------------ el concierto de Cornelio */
  // Lo que se haya guardado en el editor (parranda-editor.html?concierto). Si no llega, quedan las flechas del archivo
  function traerFlechas() {
    const c = window.CircoConcierto;
    if (!c || !c.usar || typeof window.fichasCliente !== "function") return Promise.resolve();
    const pedir = Promise.resolve(window.fichasCliente())
      .then(sb => sb.from("parranda_mapas").select("mapa").eq("cancion", "circo:cornelio").eq("dificultad", "experto").maybeSingle())
      .then(r => { if (!r.error) c.usar(r.data && r.data.mapa); });
    return Promise.race([pedir.catch(() => {}), new Promise(listo => setTimeout(listo, 4000))]);
  }
  // La canción final de la carpa de música: todos a la vez contra Cornelio, con la canción entera
  function pintarConcierto(c) {
    if (eleccion.difCon == null) eleccion.difCon = 3;
    const cancion = window.CircoConcierto, pista = pistaDe(cancion);
    c.appendChild(el(pista ? `<p class="tb-nota" data-suena="${esc(pista.nombre)}">♪ ${esc(pista.nombre)}</p>` : `<p class="tb-nota">Su canción no está en la gramola.</p>`));
    if (pista) setTimeout(lineaCancion);
    c.appendChild(el(`<div class="circo-difs">${C.DIFICULTADES.map((v, i) => marca(v, eleccion.difCon === i, `data-dif="${i}"`)).join("")}</div>`));
    const quienes = participantes();
    if (!quienes.length) c.appendChild(el(`<p class="tb-nota">Pon en la página las fichas de los jugadores.</p>`));
    quienes.forEach(({ o, va }) => {
      let f = eleccion.filas.get(o.id);
      if (!f) { f = { va }; eleccion.filas.set(o.id, f); }
      const fila = el(`<div class="circo-fila${f.va ? "" : " fuera"}"><button type="button" class="circo-quien${f.va ? " activo" : ""}" title="Participa o no"><img src="${esc(o.datos.src)}" alt=""><span>${esc(nombre(o))}</span></button></div>`);
      fila.querySelector(".circo-quien").onclick = () => { f.va = !f.va; pintarPanel(); };
      c.appendChild(fila);
    });
    c.appendChild(el(`<div class="circo-grupo">${marca("Restar PV", eleccion.restarPV, "data-pv")}</div>`));
    const ir = el(`<button type="button" class="tb-btn tb-btn-acento circo-ir">Empezar el concierto</button>`);
    ir.disabled = !pista || !quienes.some(q => eleccion.filas.get(q.o.id).va);
    ir.onclick = () => { ir.disabled = true; traerFlechas().then(empezarConcierto); };
    c.appendChild(ir);
    const otra = el(`<div class="circo-grupo"><button type="button" class="circo-op" data-solo title="Solo en tu pantalla, sin efectos">Probarlo yo</button><button type="button" class="circo-op" data-editar>Editar las flechas</button><button type="button" class="circo-op" data-limpiar>Quitar efectos</button></div>`);
    c.appendChild(otra);
    otra.querySelector("[data-solo]").disabled = !pista;
    otra.querySelector("[data-solo]").onclick = () => traerFlechas().then(probarConcierto);
    otra.querySelector("[data-editar]").disabled = !pista;
    otra.querySelector("[data-editar]").onclick = () => window.open("parranda-editor.html?concierto&audio=" + encodeURIComponent(pista.src), "_blank");
    c.querySelectorAll("[data-dif]").forEach(b => { b.onclick = () => { eleccion.difCon = Number(b.dataset.dif); pintarPanel(); }; });
    c.querySelector("[data-pv]").onclick = () => { eleccion.restarPV = !eleccion.restarPV; pintarPanel(); };
    otra.querySelector("[data-limpiar]").onclick = quitarEfectos;
  }
  function empezarConcierto() {
    const cancion = window.CircoConcierto, pista = pistaDe(cancion), grupo = participantes();
    if (!pista) return;
    const jefe = fichas().find(o => min(nombre(o)) === "cornelio");
    const contra = jefe ? { o: jefe.id, nombre: "Cornelio", src: jefe.datos.src } : { o: null, nombre: "Cornelio", src: "assets/enemigos/circo-cornelio.png" };
    const jugadores = grupo.filter(q => (eleccion.filas.get(q.o.id) || {}).va).map(({ o }) =>
      ({ o: o.id, uids: deJugador(o), todos: !!o.controlan_todos, nombre: corto(o), src: o.datos.src, repr: o.datos.representa || null, e: contra, estado: "esperando" }));
    if (!jugadores.length) return;
    const musica = { src: pista.src, nombre: pista.nombre, dur: cancion.dur, sale: 0, inicio: null };
    ronda = { id: "c" + Date.now().toString(36), juego: "concierto", concierto: true, dif: eleccion.difCon, ya: true, escena: TB.escenaId, restarPV: eleccion.restarPV, jugadores, carta: null,
      musica, sujetos: sujetos(grupo), grupo: grupo.map(({ o }) => ({ id: o.id, nombre: corto(o), src: o.datos.src })) };
    ponerCancion(musica, 0);
    enviar(Object.assign({ t: "abrir" }, datosRonda()));
    pintarPanel();
  }
  // El DJ lo toca en su pantalla: la canción suena solo para él, nadie más ve nada y no hay efectos
  function probarConcierto() {
    const cancion = window.CircoConcierto, pista = pistaDe(cancion);
    if (!pista) return;
    const jefe = fichas().find(o => min(nombre(o)) === "cornelio");
    const yo = (TB.presencia || []).find(p => p.uid === TB.yo.uid) || {};
    const tablero = document.getElementById("tbAudio"), solo = new Audio();
    solo.volume = (tablero && tablero.volume) || .5;
    const j = { o: "yo", nombre: yo.apodo || TB.yo.nombre || "Yo", src: yo.avatar || "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="${TB.colorJugador(TB.yo.uid)}"/></svg>`),
      e: { o: null, nombre: "Cornelio", src: jefe ? jefe.datos.src : "assets/enemigos/circo-cornelio.png" } };
    abrirJuego({ juego: "concierto", concierto: true, ronda: "solo", dif: eleccion.difCon, ya: true, grupo: [], sujetos: [],
      musica: { src: pista.src, nombre: pista.nombre, dur: cancion.dur, sale: 0, inicio: null } }, j, true, solo);
  }
  // En el concierto «Cerrar ronda» solo quita a quien no llegó; los demás siguen tocando
  function dejarFuera() {
    ronda.jugadores = ronda.jugadores.filter(j => j.estado !== "esperando");
    if (!ronda.jugadores.length) ronda = null;
    pintarPanel();
  }

  // La línea de la canción en el panel, al día cada segundo
  function lineaCancion() {
    const e = panel && panel.querySelector("[data-suena]");
    if (!e) return;
    const m = musicaDe(ronda);
    if (m && m.inicio) {
      const s = Math.min((Date.now() - m.inicio) / 1000, m.dur), sale = e.parentNode.querySelector("[data-saltar]");
      e.textContent = `♪ ${m.nombre} · ${reloj(s)} de ${reloj(m.dur)}${s < m.sale ? ` · los juegos salen en ${reloj(m.sale - s)}` : ""}`;
      if (sale) sale.hidden = !(s < m.sale - 1);
      return;
    }
    const queda = quedaCancion();
    e.textContent = queda > 1 ? `La canción todavía suena, quedan ${reloj(queda)}` : `♪ ${e.dataset.suena}`;
  }
  setInterval(lineaCancion, 1000);
  function pintarRush(c) {
    if (!rush) { rush = nuevoRush(); guardar("circo-rush", rush); }
    const total = DIF_RUSH.length, n = Math.min(rush.hechas, total - 1), terminado = rush.hechas >= total;
    c.appendChild(el(`<p class="circo-titulo">${terminado ? "Rush terminado" : `Ronda ${n + 1} de ${total} · ${C.DIFICULTADES[DIF_RUSH[n]]}`}</p>`));
    if (!terminado) c.appendChild(el(`<p class="tb-nota">${rush.rondas[n].map(k => esc(C.JUEGOS[k])).join(" · ")}</p>`));
    const pista = !terminado && pistaDe(cancionDe(n + 1));
    if (!terminado) c.appendChild(el(pista ? `<p class="tb-nota" data-suena="${esc(pista.nombre)}">♪ ${esc(pista.nombre)}</p>` : `<p class="tb-nota">Su canción no está en la gramola.</p>`));
    if (pista) setTimeout(lineaCancion);
    const quienes = participantes();
    if (!quienes.length) c.appendChild(el(`<p class="tb-nota">Pon en la página las fichas de los jugadores.</p>`));
    quienes.forEach(({ o, va }) => {
      let f = eleccion.filas.get(o.id);
      if (!f) { f = { va }; eleccion.filas.set(o.id, f); }
      const fila = el(`<div class="circo-fila${f.va ? "" : " fuera"}"><button type="button" class="circo-quien${f.va ? " activo" : ""}" title="Participa o no"><img src="${esc(o.datos.src)}" alt=""><span>${esc(nombre(o))}</span></button></div>`);
      fila.querySelector(".circo-quien").onclick = () => { f.va = !f.va; pintarPanel(); };
      c.appendChild(fila);
    });
    c.appendChild(el(`<p class="circo-titulo">Daño por error</p>`));
    c.appendChild(el(`<div class="circo-grupo">${[4, 6, 8].map(x => marca("1d" + x, rush.caras === x, `data-caras="${x}"`)).join("")}</div>`));
    c.appendChild(el(`<div class="circo-grupo">${marca("Restar PV", rush.restarPV, "data-pv")}${marca("Nunca por debajo de la mitad", rush.suelo, "data-suelo")}</div>`));
    const ir = el(`<button type="button" class="tb-btn tb-btn-acento circo-ir">Empezar ronda ${n + 1}</button>`);
    ir.disabled = terminado || !quienes.some(q => eleccion.filas.get(q.o.id).va);
    ir.onclick = () => empezarRush(n);
    if (!terminado) c.appendChild(ir);
    const otra = el(`<div class="circo-grupo"><button type="button" class="circo-op" data-cero>Empezar de cero</button><button type="button" class="circo-op" data-limpiar>Quitar efectos</button></div>`);
    c.appendChild(otra);
    c.querySelectorAll("[data-caras]").forEach(b => { b.onclick = () => { rush.caras = Number(b.dataset.caras); apuntarRush(); }; });
    c.querySelector("[data-pv]").onclick = () => { rush.restarPV = !rush.restarPV; apuntarRush(); };
    c.querySelector("[data-suelo]").onclick = () => { rush.suelo = !rush.suelo; apuntarRush(); };
    otra.querySelector("[data-cero]").onclick = () => { rush = Object.assign(nuevoRush(), { caras: rush.caras, restarPV: rush.restarPV, suelo: rush.suelo }); apuntarRush(); };
    otra.querySelector("[data-limpiar]").onclick = quitarEfectos;
  }
  function empezarRush(n) {
    const grupo = participantes();
    const director = fichas().find(o => min(nombre(o)) === "el director");
    const contra = director ? { o: director.id, nombre: "El Director", src: director.datos.src } : { o: null, nombre: "El Director", src: "assets/enemigos/circo-director.png" };
    const jugadores = grupo.filter(q => (eleccion.filas.get(q.o.id) || {}).va).map(({ o }) =>
      ({ o: o.id, uids: deJugador(o), todos: !!o.controlan_todos, nombre: corto(o), src: o.datos.src, repr: o.datos.representa || null, e: contra, estado: "esperando", hechos: [] }));
    if (!jugadores.length) return;
    const c = cancionDe(n + 1), pista = pistaDe(c);
    // «sale» es el segundo de la canción en que aparecen los juegos: unos 40 antes de su parte movida, para que caiga en el Compás
    const musica = pista ? { n: n + 1, src: pista.src, nombre: pista.nombre, dur: c.dur, sale: Math.max(c.desde + 3, c.tramo[0] - 40), inicio: null } : null;
    // En el Rush nadie da «¡Listo!»: a cada jugador se le abre la ventana y arranca
    ronda = { id: "u" + Date.now().toString(36), juego: rush.rondas[n][0], dif: DIF_RUSH[n], ya: true, escena: TB.escenaId, restarPV: rush.restarPV, jugadores, carta: null,
      rush: { n: n + 1, total: DIF_RUSH.length, lista: rush.rondas[n], caras: rush.caras, musica }, sujetos: sujetos(grupo), grupo: grupo.map(({ o }) => ({ id: o.id, nombre: corto(o), src: o.datos.src })) };
    if (musica) ponerCancion(musica, c.desde);
    enviar(Object.assign({ t: "abrir" }, datosRonda()));
    pintarPanel();
  }
  // Se cierra sin esperar a los que faltan: quien iba jugando se lleva el daño que llevaba, quien no llegó no recibe nada
  function cerrarRonda() {
    const r = ronda;
    r.jugadores.filter(j => j.estado !== "fin").forEach(j => {
      const hechos = j.hechos || [];
      if (hechos.length) recibirFin({ t: "fin", ronda: r.id, o: j.o, r: "Con errores", resumen: `${hechos.reduce((a, b) => a + b.dano, 0)} de daño`, hechos });
    });
    if (rush) { rush.hechas = Math.max(rush.hechas, r.rush.n); guardar("circo-rush", rush); }
    enviar({ t: "cancelar", ronda: r.id });
    if (mia && mia.ronda === r.id) cerrarJuego();
    ronda = null;
    pintarPanel();
  }
  function recibirPaso(d) {
    const j = ronda && d.ronda === ronda.id && ronda.jugadores.find(x => x.o === d.o);
    if (!j || j.estado === "fin" || (j.hechos || []).length >= d.hechos.length) return;
    j.hechos = d.hechos; j.estado = "jugando";
    pintarPanel();
  }

  /* ------------------------------------------------------------ la feria */
  // Las pruebas que si no solo salen contra el Director, en versión amable y con premio
  const PUESTOS_FERIA = {
    escena: ["Los focos", "una corona de cartón", "un silbato"],
    hilo: ["Las cuerdas", "un osito de peluche", "una piruleta"],
    canon: ["El cañón de confeti", "un casco de hojalata", "una bolsa de confeti"],
    caida: ["Los platos", "tres pelotas de malabar", "un molinete"],
    mascaras: ["Las caretas", "una careta de zorro", "un antifaz de papel"],
    medidas: ["La tira de números", "una armónica", "unas canicas"],
    dedal: ["Los tres cubiletes", "un peluche enorme", ""],
  };
  let premios = guardado("circo-premios") || {};
  const premio = juego => premios[juego] || PUESTOS_FERIA[juego].slice(1);
  // Quien lleva los puestos
  const ANFITRIONA = { o: null, nombre: "Pomni", src: "assets/circo/pomni.webp" };
  const feria = { juego: "escena", quien: null, dif: 2, publico: true };
  // Los jugadores salen de las fichas de la página y, si allí no están, de sus personajes del diario
  function jugadoresFeria() {
    const lista = participantes().filter(q => q.va || GRUPO.test(nombre(q.o))).map(({ o }) => ({ id: o.id, nombre: corto(o), src: o.datos.src, uids: deJugador(o), todos: !!o.controlan_todos, repr: o.datos.representa || null }));
    const tengo = new Set(lista.flatMap(q => [q.repr, ...q.uids]).filter(Boolean)), nombres = new Set(lista.map(q => min(q.nombre)));
    [...TB.diario.values()]
      .filter(e => e.tipo === "personaje" && !e.archivado)
      .map(e => ({ e, uids: (e.controladores || []).filter(u => u !== TB.yo.uid), src: ((e.token || {}).datos || {}).src || e.imagen }))
      .filter(q => q.src && GRUPO.test(q.e.nombre || ""))
      .forEach(({ e, uids, src }) => {
        const corta = String(e.nombre || "").trim().split(/\s+/)[0];
        if (tengo.has(e.id) || uids.some(u => tengo.has(u)) || nombres.has(min(corta))) return;
        [e.id, ...uids].forEach(v => tengo.add(v)); nombres.add(min(corta));
        lista.push({ id: "d:" + e.id, nombre: corta, src, uids, todos: false, repr: e.id });
      });
    return lista;
  }
  function pintarFeria(c) {
    const quienes = jugadoresFeria();
    if (!quienes.some(q => q.id === feria.quien)) feria.quien = quienes.length ? quienes[0].id : null;
    c.appendChild(el(`<p class="circo-titulo">Puesto</p>`));
    c.appendChild(el(`<div class="circo-grupo">${Object.entries(PUESTOS_FERIA).map(([k, v]) => marca(v[0], feria.juego === k, `data-puesto="${k}"`)).join("")}</div>`));
    c.appendChild(el(`<p class="circo-titulo">Quién juega</p>`));
    if (!quienes.length) c.appendChild(el(`<p class="tb-nota">No encuentro personajes de jugadores.</p>`));
    else c.appendChild(el(`<div class="circo-grupo">${quienes.map(q => `<button type="button" class="circo-quien circo-turno${feria.quien === q.id ? " activo" : ""}" data-quien="${esc(q.id)}"><img src="${esc(q.src)}" alt=""><span>${esc(q.nombre)}</span></button>`).join("")}</div>`));
    const elegido = quienes.find(q => q.id === feria.quien);
    if (elegido && !elegido.uids.length && !elegido.todos) c.appendChild(el(`<p class="tb-nota">Sin jugador asignado. Ábrelo con «Jugar aquí».</p>`));
    c.appendChild(el(`<div class="circo-difs">${C.DIFICULTADES.map((v, i) => marca(v, feria.dif === i, `data-dif="${i}"`)).join("")}</div>`));
    c.appendChild(el(`<div class="circo-grupo">${marca("Con público", feria.publico, 'data-publico="1"')}${marca("Sin público", !feria.publico, 'data-publico="0"')}</div>`));
    const [grande, chico] = premio(feria.juego);
    const campo = (rotulo, valor, i) => {
      const f = el(`<label class="circo-premio"><span>${rotulo}</span><input type="text" maxlength="60" value="${esc(valor)}"></label>`);
      f.querySelector("input").oninput = ev => { const v = premio(feria.juego).slice(); v[i] = ev.target.value; premios[feria.juego] = v; guardar("circo-premios", premios); };
      c.appendChild(f);
    };
    campo("Premio", grande, 0);
    if (feria.juego !== "dedal") campo("Consolación", chico, 1);
    const ir = el(`<button type="button" class="tb-btn tb-btn-acento circo-ir">Que juegue</button>`);
    ir.disabled = !feria.quien;
    ir.onclick = abrirPuesto;
    c.appendChild(ir);
    c.querySelectorAll("[data-puesto]").forEach(b => { b.onclick = () => { feria.juego = b.dataset.puesto; pintarPanel(); }; });
    c.querySelectorAll("[data-quien]").forEach(b => { b.onclick = () => { feria.quien = b.dataset.quien; pintarPanel(); }; });
    c.querySelectorAll("[data-dif]").forEach(b => { b.onclick = () => { feria.dif = Number(b.dataset.dif); pintarPanel(); }; });
    c.querySelectorAll("[data-publico]").forEach(b => { b.onclick = () => { feria.publico = b.dataset.publico === "1"; pintarPanel(); }; });
  }
  function abrirPuesto() {
    const grupo = jugadoresFeria(), q = grupo.find(x => x.id === feria.quien);
    if (!q) return;
    if (ronda && ronda.jugadores.some(j => j.estado !== "fin")) enviar({ t: "cancelar", ronda: ronda.id });
    ronda = { id: "f" + Date.now().toString(36), juego: feria.juego, dif: feria.dif, ya: true, feria: true, publico: feria.publico, escena: TB.escenaId, restarPV: false, carta: null, sujetos: [],
      grupo: grupo.map(x => ({ id: x.id, nombre: x.nombre, src: x.src })),
      jugadores: [{ o: q.id, uids: q.uids, todos: q.todos, nombre: q.nombre, src: q.src, repr: q.repr, e: Object.assign({}, ANFITRIONA), estado: "esperando" }] };
    enviar(Object.assign({ t: "abrir" }, datosRonda()));
    abrirMirador(datosRonda());
    pintarPanel();
  }

  /* ------------------------------------------------------------ quien mira */
  let mirador = null;
  const cerrados = new Set();
  function cerrarMirador() {
    if (!mirador) return;
    clearTimeout(mirador.fin);
    mirador.vista.parar(); mirador.velo.remove(); mirador = null;
  }
  function abrirMirador(d) {
    const j = d.jugadores[0];
    if (!j || cerrados.has(d.ronda) || (mirador && mirador.ronda === d.ronda)) return;
    cerrarMirador();
    const velo = el(`<div class="circo-velo"><div class="circo-escena">
      <div class="circo-barra"><span>${esc(PUESTOS_FERIA[d.juego][0])} · juega ${esc(j.nombre)}</span><button type="button" class="circo-x" title="Dejar de mirar">✕</button></div>
      <div class="circo-lienzo circo-mirando"><canvas></canvas></div></div></div>`);
    document.body.appendChild(velo);
    const vista = C.mirar(velo.querySelector("canvas"), { juego: d.juego, dif: d.dif, feria: true, yo: { nombre: j.nombre, src: j.src }, enemigo: j.e,
      amigos: (d.grupo || []).filter(a => a.id !== j.o) });
    mirador = { ronda: d.ronda, velo, vista, fin: 0 };
    velo.querySelector(".circo-x").onclick = () => { cerrados.add(d.ronda); cerrarMirador(); };
  }
  function verFoto(d) {
    if (!mirador || d.ronda !== mirador.ronda) return;
    mirador.vista.recibir(d.f);
    // Se queda un momento con el final a la vista y se cierra solo
    if (d.f.final && !mirador.fin) mirador.fin = setTimeout(() => { cerrados.add(d.ronda); cerrarMirador(); }, 5000);
  }

  /* ------------------------------------------------------------ la función del Director */
  const MONTON = { A: ["gabinete", "cuerda", "compas", "martillo", "cierra"], B: ["escena", "hilo", "canon", "caida", "mascaras", "medidas"] };
  const TIPO = { gabinete: "Mirar", cuerda: "Pulso", compas: "Pulso", martillo: "Reflejos", cierra: "Espacio", escena: "Espacio", hilo: "Mirar", canon: "Reflejos", caida: "Reflejos", mascaras: "Memoria", medidas: "Pulso", dedal: "Mirar" };
  const barajado = l => l.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  // Tres actos de tres. Sin el mismo tipo dos veces seguidas, con alguna de grupo en II y III, y El dedal al final
  function barajar() {
    let orden;
    for (let k = 0; k < 500; k++) {
      const a = barajado(MONTON.A), b = barajado(MONTON.B);
      orden = [a[0], a[1], a[2], ...barajado([a[3], b[0], b[1]]), b[2], b[3], "dedal"];
      if (orden.every((j, i) => !i || TIPO[j] !== TIPO[orden[i - 1]]) && orden.slice(3).some(j => GRUPAL.includes(j))) break;
    }
    return { fatiga: 0, aplauso: [], cartas: orden.map((juego, i) => ({ juego, acto: ["I", "II", "III"][Math.floor(i / 3)], dif: 2 + Math.floor(i / 3), hecho: false, r: null })) };
  }
  const efectoFatiga = f => (f <= 4 ? "El público está con ellos: cada jugador repite una tirada." : f <= 8 ? "Sin cambios en el combate." : f <= 12 ? "Cuatro acciones legendarias en la primera ronda." : "Cuatro acciones legendarias y una Resistencia legendaria más.");
  function pintarFuncion(c) {
    if (!funcion) {
      const b = el(`<button type="button" class="tb-btn tb-btn-acento circo-ir">Barajar la función</button>`);
      b.onclick = () => { funcion = barajar(); guardar("circo-funcion", funcion); pintarPanel(); };
      c.appendChild(b);
      return;
    }
    const cambia = n => { funcion.fatiga = Math.max(0, funcion.fatiga + n); guardar("circo-funcion", funcion); pintarPanel(); };
    const cab = el(`<div class="circo-fila"><strong>Fatiga ${funcion.fatiga}</strong><button type="button" class="circo-op" data-menos>−</button><button type="button" class="circo-op" data-mas>+</button><button type="button" class="circo-op" data-pillado title="Reacción, CD 15">Pillarle</button></div>`);
    cab.querySelector("[data-menos]").onclick = () => cambia(-1);
    cab.querySelector("[data-mas]").onclick = () => cambia(1);
    cab.querySelector("[data-pillado]").onclick = () => cambia(-1);
    c.appendChild(cab);
    c.appendChild(el(`<p class="tb-nota">${efectoFatiga(funcion.fatiga)}${funcion.aplauso.length ? " Con Aplauso: " + esc(funcion.aplauso.join(", ")) + "." : ""}</p>`));
    funcion.cartas.forEach((q, i) => {
      if (i % 3 === 0) c.appendChild(el(`<p class="circo-titulo">Acto ${q.acto} · ${esc(C.DIFICULTADES[q.dif])}</p>`));
      const fila = el(`<div class="circo-fila circo-carta${q.hecho ? " hecha" : ""}"><span class="circo-estado">${esc(C.JUEGOS[q.juego])}${GRUPAL.includes(q.juego) ? " (grupo)" : ""}${q.r ? " · " + esc(q.r) : ""}</span></div>`);
      const b = el(`<button type="button" class="circo-op">${q.hecho ? "Repetir" : "Preparar"}</button>`);
      b.disabled = !!ronda && ronda.jugadores.some(j => j.estado !== "fin");
      b.onclick = () => { q.hecho = false; ronda = null; Object.assign(eleccion, { pestaña: "prueba", juego: q.juego, dif: q.dif, carta: i }); eleccion.filas.clear(); pintarPanel(); };
      fila.appendChild(b);
      c.appendChild(fila);
    });
    const otra = el(`<button type="button" class="circo-op">Quitar la función</button>`);
    otra.onclick = () => { funcion = null; eleccion.carta = null; guardar("circo-funcion", null); pintarPanel(); };
    c.appendChild(otra);
  }

  /* ------------------------------------------------------------ el pabellón de las bestias */
  const ORDEN_PUESTOS = ["vigilante", "cuidador", "seguridad", "combatiente"];
  function pintarPabellon(c) {
    const quienes = participantes();
    if (!pab) {
      c.appendChild(el(`<div class="circo-difs">${C.DIFICULTADES.map((v, i) => marca(v, eleccion.dif === i, `data-dif="${i}"`)).join("")}</div>`));
      c.querySelectorAll("[data-dif]").forEach(b => { b.onclick = () => { eleccion.dif = Number(b.dataset.dif); pintarPanel(); }; });
      if (!/animal/i.test((TB.escena() || {}).nombre || "")) c.appendChild(el(`<p class="tb-nota">Ábrelo en la página Circo · Animales, que es la pista.</p>`));
      if (!quienes.length) c.appendChild(el(`<p class="tb-nota">Pon en la página las fichas de los jugadores.</p>`));
      let turno = 0;
      quienes.forEach(({ o, va }) => {
        let f = eleccion.filas.get("p" + o.id);
        if (!f) { f = { puesto: va ? ORDEN_PUESTOS[turno % 4] : "" }; eleccion.filas.set("p" + o.id, f); }
        if (va) turno++;
        const fila = el(`<div class="circo-fila"><span class="circo-quien activo"><img src="${esc(o.datos.src)}" alt=""><span>${esc(nombre(o))}</span></span>
          <select aria-label="Puesto de ${esc(nombre(o))}">${["", ...ORDEN_PUESTOS].map(k => `<option value="${k}"${k === f.puesto ? " selected" : ""}>${k ? Pab.PUESTOS[k] : "No juega"}</option>`).join("")}</select></div>`);
        fila.querySelector("select").onchange = ev => { f.puesto = ev.target.value; };
        c.appendChild(fila);
      });
      const ir = el(`<button type="button" class="tb-btn tb-btn-acento circo-ir">Abrir el pabellón</button>`);
      ir.onclick = () => {
        const puestos = quienes.map(({ o }) => ({ o: o.id, uids: deJugador(o), todos: !!o.controlan_todos, nombre: corto(o), repr: o.datos.representa || null, puesto: (eleccion.filas.get("p" + o.id) || {}).puesto || "" }));
        pab = { estado: Pab.nuevo(eleccion.dif, puestos.filter(q => q.puesto).map(q => q.nombre)), puestos, escena: TB.escenaId, previo: null };
        difundirPab(); abrirMesaDJ(); pintarPanel();
      };
      c.appendChild(ir);
      return;
    }
    c.appendChild(el(`<p class="circo-titulo">Ronda ${pab.estado.ronda} · ${esc(C.DIFICULTADES[pab.estado.dif])}</p>`));
    pab.puestos.forEach(q => {
      const fila = el(`<div class="circo-fila"><span class="circo-estado">${esc(q.nombre)}</span>
        <select aria-label="Puesto de ${esc(q.nombre)}">${["", ...ORDEN_PUESTOS].map(k => `<option value="${k}"${k === q.puesto ? " selected" : ""}>${k ? Pab.PUESTOS[k] : "No juega"}</option>`).join("")}</select></div>`);
      fila.querySelector("select").onchange = ev => { q.puesto = ev.target.value; difundirPab(); };
      c.appendChild(fila);
    });
    const g = el(`<div class="circo-grupo"><button type="button" class="tb-btn tb-btn-acento" data-ver>Ver la mesa</button><button type="button" class="circo-op" data-atras>Deshacer la ronda</button><button type="button" class="circo-op" data-fin>Cerrar el pabellón</button></div>`);
    g.querySelector("[data-ver]").onclick = abrirMesaDJ;
    g.querySelector("[data-atras]").disabled = !pab.previo;
    g.querySelector("[data-atras]").onclick = () => { pab.estado = JSON.parse(pab.previo); pab.previo = null; difundirPab(); pintarPanel(); };
    g.querySelector("[data-fin]").onclick = () => { TB.red.emitir(ID, { t: "pabfin", escena: TB.escenaId }); pab = null; guardar("circo-pabellon", null); cerrarMesa(); pintarPanel(); };
    c.appendChild(g);
  }
  function difundirPab() {
    if (!pab) return;
    guardar("circo-pabellon", pab);
    TB.red.emitir(ID, { t: "pab", escena: TB.escenaId, vista: Pab.vista(pab.estado), puestos: pab.puestos.map(q => ({ o: q.o, uids: q.uids, todos: q.todos, nombre: q.nombre, puesto: q.puesto })) });
    if (mesa && mesa.dj) mesa.ui.pintar(pab.estado);
    sincronizarPista();
  }
  // En el tablero solo existen las bestias que han llegado a la pista. Casillas de cada entrada del mapa
  const ENTRADAS = { escalera: [6, 15], foso: [22, 15], jovita: [17, 18] };
  function sincronizarPista() {
    if (!pab || !TB.esGM() || TB.escenaId !== pab.escena) return;
    const dentro = new Map(Pab.enPista(pab.estado).map(q => [q.id, q.por]));
    pab.puestas = pab.puestas || {};
    for (const id of Object.keys(Pab.BESTIAS)) {
      const va = dentro.has(id);
      if (!!pab.puestas[id] === va) continue;     // solo al entrar o salir: en la pelea la mueve el DJ
      pab.puestas[id] = va;
      const por = id === "jovita" ? "jovita" : dentro.get(id), antes = [...dentro].filter(([k, v]) => k !== "jovita" && v === por).findIndex(([k]) => k === id);
      encolar(() => (va ? sacarFicha(id, por, Math.max(0, antes)) : esconderFicha(id)));
    }
    guardar("circo-pabellon", pab);
  }
  const fichaDe = id => fichas().find(o => min(nombre(o)) === min(Pab.BESTIAS[id].n));
  async function sacarFicha(id, por, turno) {
    const B = Pab.BESTIAS[id], tam = Number(((TB.escena() || {}).cuadricula || {}).tam) || 70, [cx, cy] = ENTRADAS[por];
    const lado = B.lado * tam, medio = B.lado % 2 ? tam / 2 : 0;
    const x = cx * tam + medio, y = cy * tam + medio + (turno % 2 ? -1 : 1) * Math.ceil(turno / 2) * 2 * tam;
    const o = fichaDe(id);
    if (o) { await TB.cambiarObjeto(o.id, { x, y, capa: "fichas" }, { sinDeshacer: true }); return; }
    const barra = v => ({ valor: v, max: v, ver: false, editar: false, texto: "editores" });
    await TB.crearObjetos([{ tipo: "imagen", capa: "fichas", x, y, ancho: lado, alto: lado,
      datos: { src: `assets/enemigos/circo-${id}.png`, nombre: B.n, verNombre: false, barras: [barra(B.pv), barra(""), barra(B.ca)] } }], { sinDeshacer: true });
  }
  async function esconderFicha(id) {
    const o = fichaDe(id);
    if (o) await TB.cambiarObjeto(o.id, { capa: "gm" }, { sinDeshacer: true });
  }
  function hacerPab(puesto, acc, libre) {
    if (!pab || !Pab.hacer(pab.estado, puesto, acc, libre)) return false;
    const avisos = (pab.estado.avisos || []).map(a => ({ texto: a.texto, efectos: [] }));
    if (avisos.length) encolar(() => contar(avisos, false));
    difundirPab();
    return true;
  }
  function moverPab() {
    if (!pab) return;
    pab.previo = JSON.stringify(pab.estado);
    const dicho = Pab.mover(pab.estado), lista = [];
    for (const d of dicho) {
      // Los eventos se anuncian también en Práctica, sin tocar fichas
      const q = d.de && pab.puestos.find(x => x.nombre === d.de), efectos = [];
      if (q && pab.estado.dif !== 0) efectos.push({ o: q.o, dano: d.dano }, ...(d.derribado ? [{ o: q.o, estado: "derribado" }] : []));
      if (pab.estado.dif !== 0 || d.evento) lista.push({ texto: d.texto, efectos, de: q ? { nombre: q.nombre } : null });
      if (!d.incidente) continue;
      pab.puestos.filter(q => q.puesto === "seguridad").forEach(q => {
        const n = dado(1, 6);
        if (pab.estado.dif !== 0) lista.push({ texto: `${q.nombre} recibe ${n} de daño psíquico por los gritos.`, efectos: [{ o: q.o, dano: n }], de: q });
      });
      if (funcion) { funcion.fatiga++; guardar("circo-funcion", funcion); }
    }
    difundirPab(); pintarPanel();
    if (lista.length) encolar(() => contar(lista, eleccion.restarPV));
  }
  function cerrarMesa() {
    if (!mesa) return;
    mesa.ui.parar(); mesa.velo.remove(); mesa = null;
    const b = document.querySelector(".circo-volver");
    if (b) b.remove();
  }
  // La mesa de control va en su propia ventana encima del tablero y se puede apartar para seguir peleando
  function abrirMesa(titulo, opc) {
    cerrarMesa();
    const velo = el(`<div class="circo-velo"><div class="circo-escena circo-ancha">
      <div class="circo-barra"><span>${esc(titulo)}</span><button type="button" class="circo-x" title="Apartar">—</button></div><div></div></div></div>`);
    document.body.appendChild(velo);
    const ui = Pab.montar(velo.querySelector(".circo-escena > div:last-child"), opc);
    mesa = { velo, ui, dj: !!opc.dj, puesto: opc.puesto };
    velo.querySelector(".circo-x").onclick = () => {
      velo.classList.add("circo-oculto");
      const b = el(`<button type="button" class="circo-volver">Pabellón</button>`);
      b.onclick = () => { velo.classList.remove("circo-oculto"); b.remove(); };
      document.body.appendChild(b);
    };
  }
  function abrirMesaDJ() {
    if (!pab) return;
    abrirMesa("Pabellón de las bestias", { dj: true, alHacer: acc => hacerPab(null, acc, true), alMover: moverPab });
    mesa.ui.pintar(pab.estado);
  }

  async function quitarEfectos() {
    for (const o of fichas()) for (const id of EFECTOS) if (((o.datos || {}).estados || []).some(e => e.id === id)) await ponerEstado(o.id, id, false);
    aviso("Efectos quitados.");
  }

  /* ------------------------------------------------------------ la pantalla del jugador */
  function cerrarJuego() {
    if (!mia) return;
    mia.partida.parar();
    mia.velo.remove();
    clearInterval(mia.espera);
    clearInterval(mia.reintento);
    if (mia.solo) mia.solo.pause();
    const musica = document.getElementById("tbAudio");
    if (musica) musica.muted = mia.mudoAntes;
    window.removeEventListener("keydown", mia.abajo, true);
    window.removeEventListener("keyup", mia.arriba, true);
    window.removeEventListener("blur", mia.fuera);
    mia = null;
  }
  function abrirJuego(d, j, aqui, solo) {
    cerrarJuego();
    cerrarMirador();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    const velo = el(`<div class="circo-velo"><div class="circo-escena">
      <div class="circo-barra"><span>${d.concierto ? `Concierto de Cornelio · ${esc(C.DIFICULTADES[d.dif])} · ${esc(j.nombre)}` : d.rush ? `Rush · ronda ${d.rush.n} de ${d.rush.total || 5} · ${esc(C.DIFICULTADES[d.dif])} · ${esc(j.nombre)}` : d.feria ? `${esc(PUESTOS_FERIA[d.juego][0])} · ${esc(j.nombre)}` : `${esc(C.JUEGOS[d.juego])} · ${esc(C.DIFICULTADES[d.dif])} · ${esc(j.nombre)} contra ${esc(j.e.nombre)}`}</span><button type="button" class="circo-x" title="Salir">✕</button></div>
      <div class="circo-lienzo"><canvas></canvas><div class="circo-previo"></div></div>
      <div class="circo-mandos"></div></div></div>`);
    document.body.appendChild(velo);
    const lienzo = velo.querySelector("canvas"), previo = velo.querySelector(".circo-previo");
    lienzo.dataset.juego = d.juego;
    const estado = { ronda: d.ronda, o: j.o, velo, ya: !!d.ya || aqui, listo: false, fin: false, reintento: null, solo: solo || null };
    const musica = document.getElementById("tbAudio");
    estado.mudoAntes = musica ? musica.muted : false;
    const terminar = fin => {
      estado.fin = true;
      if (solo) { aviso(`Tu resultado: ${fin.r} (${fin.resumen}).`); cerrarJuego(); return; }
      if (aqui) { cerrarJuego(); recibirFin(fin); return; }
      enviar(fin);
      // Se repite hasta que el DJ conteste, por si se corta la conexión
      let veces = 0;
      estado.reintento = setInterval(() => { if (++veces > 6) cerrarJuego(); else enviar(fin); }, 2500);
      velo.classList.add("circo-oculto");
    };
    const comun = { dif: d.dif, yo: { nombre: j.nombre, src: j.src }, enemigo: j.e, amigos: (d.grupo || []).filter(a => a.id !== j.o), sujetos: d.sujetos };
    const m = d.rush ? d.rush.musica : d.concierto ? d.musica : null;
    const cancion = !m ? null : d.rush ? cancionDe(d.rush.n) : window.CircoConcierto;
    // Se va bajando mientras los demás dan «¡Listo!»
    if (cancion && window.AudioCache && !solo) window.AudioCache.obtener(m.src);
    const partida = d.rush
      ? C.rush(lienzo, Object.assign({}, comun, {
        lista: d.rush.lista, caras: d.rush.caras, hechos: j.hechos,
        musica: cancion ? { cancion, pos: relojDe(m) } : null,
        alJuego: juego => ponerPrueba(juego),
        alPaso: hechos => { const paso = { t: "paso", ronda: d.ronda, o: j.o, hechos }; if (aqui) recibirPaso(paso); else enviar(paso); },
        alTerminar: hechos => {
          const dano = hechos.reduce((a, b) => a + b.dano, 0);
          aviso(dano ? `Ronda terminada: ${dano} de daño.` : "Ronda terminada sin fallos.");
          terminar({ t: "fin", ronda: d.ronda, o: j.o, r: dano ? "Con errores" : "Perfecto", resumen: `${dano} de daño`, hechos });
        },
      }))
      : C.crear(lienzo, Object.assign({}, comun, {
        juego: d.juego, feria: !!d.feria, manos: d.funcion ? true : undefined,
        musica: d.concierto && cancion ? { cancion, pos: solo ? () => solo.currentTime : relojDe(m) } : null,
        alFoto: d.feria ? f => TB.red.emitir(ID, { t: "ver", escena: TB.escenaId, ronda: d.ronda, o: j.o, f }) : null,
        alTerminar: res => {
          if (d.dif === 0) aviso(`Práctica: ${res.r} (${res.resumen}).`);
          terminar({ t: "fin", ronda: d.ronda, o: j.o, r: res.r, resumen: res.resumen, amigos: res.amigos, dato: res.dato });
        },
      }));
    estado.partida = partida;
    const salir = () => { clearInterval(estado.espera); previo.hidden = true; partida.empezar(); };
    // Con canción, los juegos aparecen cuando la música llega a su segundo de salida
    const arrancar = () => {
      clearInterval(estado.espera);
      if (solo) {
        // La partida empieza cuando la canción ya suena aquí
        previo.innerHTML = `<p>Cargando la canción…</p>`;
        Promise.resolve(window.AudioCache ? window.AudioCache.obtener(m.src) : m.src).then(url => {
          if (mia !== estado) return;
          solo.src = url;
          return solo.play().then(() => { if (mia === estado) salir(); else solo.pause(); });
        }).catch(() => { if (mia === estado) { cerrarJuego(); aviso("No se pudo poner la canción.", true); } });
        return;
      }
      if (cancion && !m.inicio && TB.esGM()) { ponerCancion(m, cancion.desde); }
      if (!cancion || !m.inicio || (j.hechos || []).length || partida.corriendo()) { salir(); return; }
      const pos = relojDe(m);
      const mirarReloj = () => {
        const falta = m.sale - pos();
        if (falta <= .2) { salir(); return; }
        previo.innerHTML = `<p>Escucha la música</p><p class="circo-cuenta">${reloj(Math.ceil(falta))}</p>`;
      };
      estado.espera = setInterval(mirarReloj, 200);
      mirarReloj();
    };
    estado.salida = inicio => { if (inicio && m) m.inicio = inicio; estado.ya = true; if (estado.listo) arrancar(); };

    const pintarPrevio = () => {
      const teclas = d.feria && d.juego === "dedal" ? ["1", "2", "3", "🖱"] : TECLAS[d.juego] || ["🖱"];
      previo.innerHTML = `${d.rush ? `<p>Ronda ${d.rush.n} de ${d.rush.total || 5} · ${esc(C.DIFICULTADES[d.dif])} · ${d.rush.lista.length} pruebas seguidas</p>` : `<div class="circo-teclas">${teclas.map(t => `<kbd>${t}</kbd>`).join("")}</div>`}
        <button type="button" class="circo-listo">¡Listo!</button>
        ${d.juego === "compas" || (d.rush && d.rush.lista.includes("compas")) ? '<button type="button" class="circo-op circo-calibrar">Ajustar retraso</button>' : ""}`;
      previo.querySelector(".circo-listo").onclick = ev => {
        estado.listo = true;
        if (estado.ya) { arrancar(); return; }
        ev.target.disabled = true; ev.target.textContent = "Esperando a los demás…";
        enviar({ t: "listo", ronda: d.ronda, o: j.o });
      };
      const cal = previo.querySelector(".circo-calibrar");
      if (cal) cal.onclick = () => {
        previo.innerHTML = `<p>Toca con cada golpe. <strong>0</strong> de 8</p><button type="button" class="circo-listo">Tocar</button>`;
        const tocar = C.calibrar(n => { const s = previo.querySelector("strong"); if (s) s.textContent = n; }, () => { estado.calibrar = null; pintarPrevio(); });
        estado.calibrar = tocar;
        if (tocar) previo.querySelector(".circo-listo").onpointerdown = ev => { ev.preventDefault(); tocar(); };
        else pintarPrevio();
      };
    };
    pintarPrevio();

    const mandos = velo.querySelector(".circo-mandos");
    const cuatro = [["ArrowLeft", 0], ["ArrowDown", 1], ["ArrowUp", 2], ["ArrowRight", 3]];
    function ponerPrueba(juego) {
      lienzo.dataset.juego = juego;
      mandos.innerHTML = "";
      const lista = juego === "compas" || juego === "escena" || juego === "concierto" ? cuatro : juego === "cuerda" ? [cuatro[0], cuatro[3]] : [];
      lista.forEach(([codigo, v]) => {
        const b = el(`<button type="button">${C.VIA_SIGNO[v]}</button>`);
        if (juego === "compas" || juego === "concierto") b.style.borderColor = C.VIA_COLOR[v];
        const suelta = () => { if (b.classList.contains("activo")) { b.classList.remove("activo"); partida.tecla(codigo, false); } };
        b.onpointerdown = ev => { ev.preventDefault(); b.classList.add("activo"); partida.tecla(codigo, true); };
        b.onpointerup = suelta; b.onpointerleave = suelta; b.onpointercancel = suelta;
        mandos.appendChild(b);
      });
      // Sin canción del Rush, el Compás trae su propia música y calla la del tablero
      if (musica) musica.muted = solo || (juego === "compas" && !cancion) ? true : estado.mudoAntes;
    }
    if (!d.rush) ponerPrueba(d.juego);
    const punto = ev => { const r = lienzo.getBoundingClientRect(); return [(ev.clientX - r.left) * 960 / r.width, (ev.clientY - r.top) * 540 / r.height]; };
    lienzo.addEventListener("pointermove", ev => partida.mover(...punto(ev)));
    lienzo.addEventListener("pointerdown", ev => { ev.preventDefault(); const p = punto(ev); partida.mover(...p); partida.pulsar(...p); });
    velo.querySelector(".circo-x").onclick = cerrarJuego;
    const sonar = () => { if (cancion && musica && musica.paused && !musica.ended && musica.getAttribute("src") && !(TB.estado.musica || {}).pausado) musica.play().catch(() => {}); };
    velo.addEventListener("pointerdown", sonar);

    // Mientras se juega, el teclado es de la prueba y no del tablero (las flechas moverían la ficha)
    estado.abajo = ev => {
      if (ev.ctrlKey || ev.metaKey || /^F\d+$/.test(ev.key)) return;
      ev.stopImmediatePropagation(); ev.preventDefault();
      if (ev.repeat) return;
      if (estado.calibrar) { estado.calibrar(); return; }
      sonar();
      partida.tecla(ev.code, true);
    };
    estado.arriba = ev => { ev.stopImmediatePropagation(); partida.tecla(ev.code, false); };
    estado.fuera = () => partida.soltarTodo();
    window.addEventListener("keydown", estado.abajo, true);
    window.addEventListener("keyup", estado.arriba, true);
    window.addEventListener("blur", estado.fuera);
    mia = estado;
    if ((d.rush || d.concierto) && estado.ya) {
      estado.listo = true;
      if (!aqui) enviar({ t: "listo", ronda: d.ronda, o: j.o });
      arrancar();
    }
  }

  /* ------------------------------------------------------------ lo que llega */
  let porAbrir = null;         // ronda del concierto que espera sus flechas
  function recibir(d) {
    if (!d || !d.t) return;
    if (d.t === "cancelar" && d.ronda === porAbrir) porAbrir = null;
    if (TB.esGM()) {
      if (d.t === "fin") recibirFin(d);
      else if (d.t === "paso") recibirPaso(d);
      else if (d.t === "hola") { if (ronda && ronda.jugadores.some(j => j.estado !== "fin")) enviar(Object.assign({ t: "abrir" }, datosRonda())); difundirPab(); }
      else if (d.t === "ver") {
        const j = ronda && d.ronda === ronda.id && ronda.jugadores.find(x => x.o === d.o);
        if (j && j.estado === "esperando") { j.estado = "jugando"; pintarPanel(); }
        verFoto(d);
      }
      else if (d.t === "pabhacer") { const q = pab && pab.puestos.find(x => x.o === d.o); if (q) hacerPab(q.puesto, d.acc, false); }
      else if (d.t === "listo" && ronda && d.ronda === ronda.id) {
        const j = ronda.jugadores.find(x => x.o === d.o);
        if (!j || j.estado === "fin") return;
        j.estado = "listo";
        if (ronda.ya) enviar({ t: "ya", ronda: ronda.id, inicio: ronda.rush && ronda.rush.musica ? ronda.rush.musica.inicio : null });
        else if (ronda.jugadores.every(x => x.estado !== "esperando")) darSalida();
        ronda.jugadores.forEach(x => { if (ronda.ya && x.estado === "listo") x.estado = "jugando"; });
        pintarPanel();
      }
      return;
    }
    if (d.t === "pab") {
      const q = (d.puestos || []).find(x => x.todos || (x.uids || []).includes(TB.yo.uid));
      if (!q) return;
      if (!q.puesto || q.puesto === "combatiente") { cerrarMesa(); return; }    // el combatiente juega en el tablero
      if (!mesa || mesa.puesto !== q.puesto) abrirMesa(`Pabellón · ${q.nombre}, ${Pab.PUESTOS[q.puesto].toLowerCase()}`, { puesto: q.puesto, alHacer: acc => TB.red.emitir(ID, { t: "pabhacer", escena: TB.escenaId, o: q.o, acc }) });
      mesa.ui.pintar(d.vista);
    } else if (d.t === "pabfin") cerrarMesa();
    else if (d.t === "abrir") {
      const j = (d.jugadores || []).find(x => x.todos || (x.uids || []).includes(TB.yo.uid));
      if (j && !(mia && mia.ronda === d.ronda)) {
        if (!d.concierto) abrirJuego(d, j, false);
        else if (porAbrir !== d.ronda) {
          porAbrir = d.ronda;
          traerFlechas().then(() => { if (porAbrir !== d.ronda) return; porAbrir = null; abrirJuego(d, j, false); });
        }
      }
      else if (!j && d.feria && d.publico) abrirMirador(d);
    } else if (d.t === "ver") verFoto(d);
    else if (d.t === "cancelar" && mirador && mirador.ronda === d.ronda) cerrarMirador();
    else if (mia && d.ronda === mia.ronda) {
      if (d.t === "ya") mia.salida(d.inicio);
      else if (d.t === "ack" && d.o === mia.o) cerrarJuego();
      else if (d.t === "cancelar") cerrarJuego();
    }
  }

  let iniciado = false;
  TBParticularidades.registrar(ID, {
    nombre: "Pruebas del circo",
    descripcion: "Las pruebas del circo, la función del Director y el pabellón de las bestias. Se lanzan desde su botón en la barra, que también sale solo en las páginas con «Circo» en el nombre.",
    iniciar(tb) {
      TB = tb;
      if (iniciado) return;
      iniciado = true;
      TB.red.on(ID, recibir);
      const alCambiar = () => setTimeout(() => { asegurarBoton(); if (panel && !ronda && eleccion.carta == null) { eleccion.juego = null; eleccion.pestaña = null; eleccion.filas.clear(); pintarPanel(); } }, 0);
      TB.on("escena", alCambiar);
      TB.on("escenaActual", () => setTimeout(asegurarBoton, 0));
      TB.on("escena", () => setTimeout(sincronizarPista, 600));
      // Un jugador que entra o recarga pregunta si hay una prueba en marcha
      [2500, 8000].forEach(ms => setTimeout(() => { if (!TB.esGM()) enviar({ t: "hola" }); }, ms));
    },
    entrar() { dentro = true; asegurarBoton(); },
    actualizar() { asegurarBoton(); },
    salir() { dentro = false; asegurarBoton(); },
  });

  window.TBCirco = { abrirPanel, _ronda: () => ronda, _mia: () => mia, _pab: () => pab, _funcion: () => funcion, _mesa: () => mesa };
})();
