/* =============================================================================
   TABLERO — Circo Estrellado. El DJ lanza una prueba desde la barra; cada jugador la juega en su pantalla contra un
   enemigo distinto, y el navegador del DJ aplica lo que salga: aviso en el chat, efecto en las fichas y daño.
   Los navegadores se hablan por el broadcast «circo»:
     DJ → abrir, ya, ack, cancelar      jugador → hola, listo, fin
   Pabellón de las bestias (circo-pabellon.js): DJ → pab, pabfin      jugador → pabhacer
============================================================================= */
(function () {
  const C = window.CircoJuegos;
  const ID = "circo";
  const ZONAS = {
    compas: ["cornelio", "olegario", "anacleto", "ludovico", "heliodoro"],
    martillo: ["tiburcio", "casilda", "evaristo", "baldo", "colette", "pancracio", "dalila", "nicanor", "benicio"],
    cuerda: ["los péndulo", "dorian", "eladio", "madame zafra"],
  };
  const LIDER = { compas: "cornelio", martillo: "tiburcio", cuerda: "los péndulo" };
  const GRUPO = /(^|[^a-záéíóú])(ryn|eledar|cassius|hooey|laia|torvrena)([^a-záéíóú]|$)/i;
  const EFECTOS = ["circo_desventaja", "circo_ventaja", "circo_dano"];

  let TB = null, dentro = false, boton = null, panel = null;
  let ronda = null;          // la que dirige el DJ
  let mia = null;            // la que está jugando este navegador
  let cola = Promise.resolve();
  const eleccion = { pestaña: null, juego: null, dif: 3, restarPV: true, filas: new Map() };
  const Pab = window.CircoPabellon;
  const guardado = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const guardar = (k, v) => { try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch (e) { /* sin almacenamiento */ } };
  let pab = guardado("circo-pabellon");
  let mesa = null;           // la pantalla del pabellón abierta en este navegador
  if (pab && (!pab.estado || pab.estado.v !== 4)) pab = null;    // una partida guardada con otro plano no sirve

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
    eleccion.juego = null; eleccion.pestaña = null; eleccion.filas.clear();
    pintarPanel();
  }
  const marca = (texto, activo, datos) => `<button type="button" class="circo-op${activo ? " activo" : ""}" ${datos}>${texto}</button>`;
  function pintarPanel() {
    if (!panel) return;
    panel.innerHTML = "";
    panel.appendChild(el(`<div class="circo-cab"><strong>Pruebas del circo</strong><button type="button" class="circo-x" data-cerrar title="Cerrar">✕</button></div>`));
    const c = el(`<div class="circo-cuerpo"></div>`);
    panel.appendChild(c);
    if (!eleccion.pestaña) eleccion.pestaña = /animal|jaula/i.test((TB.escena() || {}).nombre || "") ? "pabellon" : "prueba";
    const tabs = el(`<div class="circo-tabs">${[["prueba", "Prueba"], ["pabellon", "Pabellón"]].map(([k, v]) => marca(v, eleccion.pestaña === k, `data-tab="${k}"`)).join("")}</div>`);
    tabs.querySelectorAll("[data-tab]").forEach(b => { b.onclick = () => { eleccion.pestaña = b.dataset.tab; pintarPanel(); }; });
    panel.insertBefore(tabs, c);
    if (eleccion.pestaña === "pabellon") pintarPabellon(c);
    else if (ronda) pintarRonda(c); else pintarAjustes(c);
    panel.querySelector("[data-cerrar]").onclick = cerrarPanel;
  }
  function pintarAjustes(c) {
    if (!eleccion.juego) eleccion.juego = juegoDeLaPagina();
    c.appendChild(el(`<div class="circo-grupo">${Object.entries(C.JUEGOS).map(([k, v]) => marca(v, eleccion.juego === k, `data-juego="${k}"`)).join("")}</div>`));
    c.appendChild(el(`<div class="circo-difs">${C.DIFICULTADES.map((v, i) => marca(v, eleccion.dif === i, `data-dif="${i}"`)).join("")}</div>`));
    const quienes = participantes(), contra = enemigos(eleccion.juego);
    if (!quienes.length) c.appendChild(el(`<p class="tb-nota">Pon en la página las fichas de los jugadores.</p>`));
    if (!contra.length) c.appendChild(el(`<p class="tb-nota">No hay fichas de enemigos en esta página.</p>`));
    let turno = 0;
    quienes.forEach(({ o, va }) => {
      let f = eleccion.filas.get(o.id);
      if (!f) { f = { va }; eleccion.filas.set(o.id, f); }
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
    c.querySelectorAll("[data-juego]").forEach(b => { b.onclick = () => { eleccion.juego = b.dataset.juego; eleccion.filas.forEach(f => { f.enemigo = null; }); pintarPanel(); }; });
    c.querySelectorAll("[data-dif]").forEach(b => { b.onclick = () => { eleccion.dif = Number(b.dataset.dif); pintarPanel(); }; });
    c.querySelector("[data-pv]").onclick = () => { eleccion.restarPV = !eleccion.restarPV; pintarPanel(); };
    c.querySelector("[data-limpiar]").onclick = quitarEfectos;
  }
  const ESTADOS_RONDA = { esperando: "sin responder", listo: "listo", jugando: "jugando", fin: "" };
  function pintarRonda(c) {
    c.appendChild(el(`<p class="circo-titulo">${esc(C.JUEGOS[ronda.juego])} · ${esc(C.DIFICULTADES[ronda.dif])}</p>`));
    ronda.jugadores.forEach(j => {
      const fila = el(`<div class="circo-fila"><span class="circo-quien activo"><img src="${esc(j.src)}" alt=""><span>${esc(j.nombre)}</span></span>
        <span class="circo-estado">${j.estado === "fin" ? esc(j.r + " (" + j.resumen + ")") : ESTADOS_RONDA[j.estado]}</span></div>`);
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
      <button type="button" class="circo-op" data-terminar>${pendientes ? "Cancelar" : "Nueva prueba"}</button></div>`));
    const q = s => c.querySelector(s);
    if (q("[data-ya]")) q("[data-ya]").onclick = darSalida;
    if (q("[data-reenviar]")) q("[data-reenviar]").onclick = () => enviar(Object.assign({ t: "abrir" }, datosRonda()));
    q("[data-terminar]").onclick = () => { enviar({ t: "cancelar", ronda: ronda.id }); if (mia && mia.ronda === ronda.id) cerrarJuego(); ronda = null; pintarPanel(); };
  }

  const datosRonda = () => ({ ronda: ronda.id, juego: ronda.juego, dif: ronda.dif, ya: ronda.ya,
    jugadores: ronda.jugadores.filter(j => j.estado !== "fin").map(j => ({ o: j.o, uids: j.uids, todos: j.todos, nombre: j.nombre, src: j.src, e: j.e })),
    grupo: ronda.grupo });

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
    ronda = { id: "r" + Date.now().toString(36), juego, dif, ya: false, escena: TB.escenaId, restarPV: eleccion.restarPV, jugadores,
      grupo: grupo.map(({ o }) => ({ id: o.id, nombre: corto(o), src: o.datos.src })) };
    enviar(Object.assign({ t: "abrir" }, datosRonda()));
    pintarPanel();
  }
  function darSalida() {
    if (!ronda) return;
    ronda.ya = true;
    ronda.jugadores.forEach(j => { if (j.estado === "listo") j.estado = "jugando"; });
    enviar({ t: "ya", ronda: ronda.id });
    if (mia && mia.ronda === ronda.id) mia.salida();
    pintarPanel();
  }

  /* ------------------------------------------------------------ lo que sale de cada prueba */
  // Lo que se cuenta en el chat y lo que les pasa a las fichas. Corto y en llano
  function consecuencias(j, res) {
    const P = j.nombre, E = j.e.nombre, lider = min(E) === LIDER[ronda.juego], lista = [];
    const sale = (texto, efectos, de) => lista.push({ texto, efectos: efectos || [], de: de || null });
    const R = res.r;
    if (ronda.juego === "compas") {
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
    } else {
      if (R === "Perfecto") sale(`${P} puede caer donde quiera en el mapa y tiene ventaja en su próximo ataque. ${lider ? "Los Péndulo pierden Relevo." : `${E} tiene desventaja en su próximo ataque.`}`,
        [{ o: j.o, estado: "circo_ventaja" }, { o: j.e.o, estado: "circo_desventaja" }], j);
      else if (R === "Con errores") sale(`${P} se mantiene en la cuerda, no pasa nada.`, [], j);
      else { const n = dado(2, 6); sale(`${P} cae 20 pies, recibe ${n} de daño y queda derribado.`, [{ o: j.o, dano: n }, { o: j.o, estado: "derribado" }], j); }
    }
    return lista;
  }
  async function ponerEstado(id, estado, poner) {
    const o = TB.L.objeto(id);
    if (!o) return;
    const lista = ((o.datos || {}).estados || []).filter(e => e.id !== estado);
    if (poner) lista.push({ id: estado });
    await TB.cambiarObjeto(id, { datos: Object.assign({}, o.datos, { estados: lista }) }, { sinDeshacer: true });
  }
  // Primero los PV temporales. Si la barra va enlazada a la hoja, el daño se apunta en la hoja
  async function herir(id, n) {
    const o = TB.L.objeto(id);
    if (!o) return false;
    const b = ((o.datos || {}).barras || [])[0];
    if (b && b.enlace) {
      const f = (await TB.red.fichas()).find(x => x.id === b.enlace), c = f && f.combate;
      if (!c) return false;
      const temp = Math.max(0, Number(c.pvTemp) || 0), tapa = Math.min(temp, n);
      await TB.red.fichaPV(b.enlace, { actual: Math.max(0, (Number(c.pvActual) || 0) - (n - tapa)), max: null, temp: temp - tapa });
      await TB.refrescarPV();
      return true;
    }
    if (b && b.valor !== "" && b.valor != null && Number.isFinite(Number(b.valor))) { await TB.cambiarBarra(id, 0, Math.max(0, Number(b.valor) - n)); return true; }
    return false;
  }
  // Escribe en el chat, marca las fichas y resta los PV de una lista de consecuencias
  async function contar(cosas, restar) {
    for (const s of cosas) {
      for (const f of s.efectos) {
        if (f.dano) {
          if (restar && TB.L.objeto(f.o) && !(await herir(f.o, f.dano))) aviso(`No pude restar los PV de ${s.de ? s.de.nombre : "una ficha"}; hazlo a mano.`, true);
          await ponerEstado(f.o, "circo_dano", true);
          setTimeout(() => { cola = cola.then(() => ponerEstado(f.o, "circo_dano", false)).catch(() => {}); }, 12000);
        } else await ponerEstado(f.o, f.estado, true);
      }
      const como = s.de && s.de.repr && (TB.diario.get(s.de.repr) || {}).tipo === "personaje" ? s.de.repr : null;
      await TB.red.decir(s.texto, "todos", null, como).catch(() => TB.red.decir(s.texto, "todos", null, null));
    }
  }
  const encolar = f => { cola = cola.then(f).catch(e => aviso(TBUI.mensajeError(e), true)); };
  async function aplicar(j, res) {
    if (!ronda || ronda.dif === 0) return;
    if (TB.escenaId !== ronda.escena) aviso(`Cambiaste de página: los efectos y los PV de ${j.nombre} van a mano.`, true);
    await contar(consecuencias(j, res), ronda.restarPV);
  }
  function recibirFin(d) {
    if (!ronda || d.ronda !== ronda.id) return;
    const j = ronda.jugadores.find(x => x.o === d.o);
    if (!j) return;
    enviar({ t: "ack", ronda: ronda.id, o: j.o });
    if (j.estado === "fin") return;
    j.estado = "fin"; j.r = d.r; j.resumen = d.resumen;
    // De una en una: dos pruebas pueden tocar la misma ficha
    cola = cola.then(() => aplicar(j, d)).catch(e => aviso(TBUI.mensajeError(e), true));
    pintarPanel();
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
    clearInterval(mia.reintento);
    const musica = document.getElementById("tbAudio");
    if (musica) musica.muted = mia.mudoAntes;
    window.removeEventListener("keydown", mia.abajo, true);
    window.removeEventListener("keyup", mia.arriba, true);
    window.removeEventListener("blur", mia.fuera);
    mia = null;
  }
  function abrirJuego(d, j, aqui) {
    cerrarJuego();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    const velo = el(`<div class="circo-velo"><div class="circo-escena">
      <div class="circo-barra"><span>${esc(C.JUEGOS[d.juego])} · ${esc(C.DIFICULTADES[d.dif])} · ${esc(j.nombre)} contra ${esc(j.e.nombre)}</span><button type="button" class="circo-x" title="Salir">✕</button></div>
      <div class="circo-lienzo"><canvas></canvas><div class="circo-previo"></div></div>
      <div class="circo-mandos"></div></div></div>`);
    document.body.appendChild(velo);
    const lienzo = velo.querySelector("canvas"), previo = velo.querySelector(".circo-previo");
    const estado = { ronda: d.ronda, o: j.o, velo, ya: !!d.ya || aqui, listo: false, fin: false, reintento: null };
    const partida = C.crear(lienzo, {
      juego: d.juego, dif: d.dif, yo: { nombre: j.nombre, src: j.src }, enemigo: j.e,
      amigos: (d.grupo || []).filter(a => a.id !== j.o),
      alTerminar: res => {
        estado.fin = true;
        const fin = { t: "fin", ronda: d.ronda, o: j.o, r: res.r, resumen: res.resumen, amigos: res.amigos };
        if (d.dif === 0) aviso(`Práctica: ${res.r} (${res.resumen}).`);
        if (aqui) { cerrarJuego(); recibirFin(fin); return; }
        enviar(fin);
        // Se repite hasta que el DJ conteste, por si se corta la conexión
        let veces = 0;
        estado.reintento = setInterval(() => { if (++veces > 6) cerrarJuego(); else enviar(fin); }, 2500);
        velo.classList.add("circo-oculto");
      },
    });
    estado.partida = partida;
    const arrancar = () => { previo.hidden = true; partida.empezar(); };
    estado.salida = () => { estado.ya = true; if (estado.listo) arrancar(); };

    const pintarPrevio = () => {
      const teclas = d.juego === "compas" ? C.VIA_SIGNO : d.juego === "cuerda" ? ["◀", "▶"] : ["🖱"];
      previo.innerHTML = `<div class="circo-teclas">${teclas.map(t => `<kbd>${t}</kbd>`).join("")}</div>
        <button type="button" class="circo-listo">¡Listo!</button>
        ${d.juego === "compas" ? '<button type="button" class="circo-op circo-calibrar">Ajustar retraso</button>' : ""}`;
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
    const lista = d.juego === "compas" ? [["ArrowLeft", 0], ["ArrowDown", 1], ["ArrowUp", 2], ["ArrowRight", 3]] : d.juego === "cuerda" ? [["ArrowLeft", 0], ["ArrowRight", 3]] : [];
    lista.forEach(([codigo, v]) => {
      const b = el(`<button type="button">${C.VIA_SIGNO[v]}</button>`);
      if (d.juego === "compas") b.style.borderColor = C.VIA_COLOR[v];
      const suelta = () => { if (b.classList.contains("activo")) { b.classList.remove("activo"); partida.tecla(codigo, false); } };
      b.onpointerdown = ev => { ev.preventDefault(); b.classList.add("activo"); partida.tecla(codigo, true); };
      b.onpointerup = suelta; b.onpointerleave = suelta; b.onpointercancel = suelta;
      mandos.appendChild(b);
    });
    const punto = ev => { const r = lienzo.getBoundingClientRect(); return [(ev.clientX - r.left) * 960 / r.width, (ev.clientY - r.top) * 540 / r.height]; };
    lienzo.addEventListener("pointermove", ev => partida.mover(...punto(ev)));
    lienzo.addEventListener("pointerdown", ev => { ev.preventDefault(); const p = punto(ev); partida.mover(...p); partida.pulsar(...p); });
    velo.querySelector(".circo-x").onclick = cerrarJuego;

    // Mientras se juega, el teclado es de la prueba y no del tablero (las flechas moverían la ficha)
    estado.abajo = ev => {
      if (ev.ctrlKey || ev.metaKey || /^F\d+$/.test(ev.key)) return;
      ev.stopImmediatePropagation(); ev.preventDefault();
      if (ev.repeat) return;
      if (estado.calibrar) { estado.calibrar(); return; }
      partida.tecla(ev.code, true);
    };
    estado.arriba = ev => { ev.stopImmediatePropagation(); partida.tecla(ev.code, false); };
    estado.fuera = () => partida.soltarTodo();
    window.addEventListener("keydown", estado.abajo, true);
    window.addEventListener("keyup", estado.arriba, true);
    window.addEventListener("blur", estado.fuera);
    const musica = document.getElementById("tbAudio");
    estado.mudoAntes = musica ? musica.muted : false;
    if (musica && d.juego === "compas") musica.muted = true;
    mia = estado;
  }

  /* ------------------------------------------------------------ lo que llega */
  function recibir(d) {
    if (!d || !d.t) return;
    if (TB.esGM()) {
      if (d.t === "fin") recibirFin(d);
      else if (d.t === "hola") { if (ronda && ronda.jugadores.some(j => j.estado !== "fin")) enviar(Object.assign({ t: "abrir" }, datosRonda())); difundirPab(); }
      else if (d.t === "pabhacer") { const q = pab && pab.puestos.find(x => x.o === d.o); if (q) hacerPab(q.puesto, d.acc, false); }
      else if (d.t === "listo" && ronda && d.ronda === ronda.id) {
        const j = ronda.jugadores.find(x => x.o === d.o);
        if (!j || j.estado === "fin") return;
        j.estado = "listo";
        if (ronda.ya) enviar({ t: "ya", ronda: ronda.id });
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
      if (j && !(mia && mia.ronda === d.ronda)) abrirJuego(d, j, false);
    } else if (mia && d.ronda === mia.ronda) {
      if (d.t === "ya") mia.salida();
      else if (d.t === "ack" && d.o === mia.o) cerrarJuego();
      else if (d.t === "cancelar") cerrarJuego();
    }
  }

  let iniciado = false;
  TBParticularidades.registrar(ID, {
    nombre: "Pruebas del circo",
    descripcion: "Compás, Martillo, Cuerda y el pabellón de las bestias. Se lanzan desde su botón en la barra, que también sale solo en las páginas con «Circo» en el nombre.",
    iniciar(tb) {
      TB = tb;
      if (iniciado) return;
      iniciado = true;
      TB.red.on(ID, recibir);
      const alCambiar = () => setTimeout(() => { asegurarBoton(); if (panel && !ronda) { eleccion.juego = null; eleccion.pestaña = null; eleccion.filas.clear(); pintarPanel(); } }, 0);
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

  window.TBCirco = { abrirPanel, _ronda: () => ronda, _mia: () => mia, _pab: () => pab, _mesa: () => mesa };
})();
