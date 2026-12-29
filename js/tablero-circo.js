/* =============================================================================
   TABLERO — Circo Estrellado. El DJ lanza una prueba desde la barra; cada jugador la juega en su pantalla contra un
   enemigo distinto, y el navegador del DJ aplica lo que salga: aviso en el chat, efecto en las fichas y daño.
   Los navegadores se hablan por el broadcast «circo»:
     DJ → abrir, ya, ack, cancelar      jugador → hola, listo, fin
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
  const eleccion = { juego: null, dif: 3, restarPV: true, filas: new Map() };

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
    boton.hidden = !(dentro || /circo/i.test((TB.escena() || {}).nombre || "")) && !ronda;
  }
  function cerrarPanel() { if (panel) panel.remove(); panel = null; }
  function abrirPanel() {
    cerrarPanel();
    panel = el(`<div class="circo-panel" role="dialog" aria-label="Pruebas del circo"></div>`);
    document.body.appendChild(panel);
    eleccion.juego = null; eleccion.filas.clear();
    pintarPanel();
  }
  const marca = (texto, activo, datos) => `<button type="button" class="circo-op${activo ? " activo" : ""}" ${datos}>${texto}</button>`;
  function pintarPanel() {
    if (!panel) return;
    panel.innerHTML = "";
    panel.appendChild(el(`<div class="circo-cab"><strong>Pruebas del circo</strong><button type="button" class="circo-x" data-cerrar title="Cerrar">✕</button></div>`));
    const c = el(`<div class="circo-cuerpo"></div>`);
    panel.appendChild(c);
    if (ronda) pintarRonda(c); else pintarAjustes(c);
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
  async function aplicar(j, res) {
    if (!ronda || ronda.dif === 0) return;
    const restar = ronda.restarPV;
    if (TB.escenaId !== ronda.escena) aviso(`Cambiaste de página: los efectos y los PV de ${j.nombre} van a mano.`, true);
    for (const s of consecuencias(j, res)) {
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
      else if (d.t === "hola") { if (ronda && ronda.jugadores.some(j => j.estado !== "fin")) enviar(Object.assign({ t: "abrir" }, datosRonda())); }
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
    if (d.t === "abrir") {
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
    descripcion: "Compás, Martillo y Cuerda: cada jugador en su pantalla contra un enemigo. Se lanzan desde su botón en la barra, que también sale solo en las páginas con «Circo» en el nombre.",
    iniciar(tb) {
      TB = tb;
      if (iniciado) return;
      iniciado = true;
      TB.red.on(ID, recibir);
      const alCambiar = () => setTimeout(() => { asegurarBoton(); if (panel && !ronda) { eleccion.juego = null; eleccion.filas.clear(); pintarPanel(); } }, 0);
      TB.on("escena", alCambiar);
      TB.on("escenaActual", () => setTimeout(asegurarBoton, 0));
      // Un jugador que entra o recarga pregunta si hay una prueba en marcha
      [2500, 8000].forEach(ms => setTimeout(() => { if (!TB.esGM()) enviar({ t: "hola" }); }, ms));
    },
    entrar() { dentro = true; asegurarBoton(); },
    actualizar() { asegurarBoton(); },
    salir() { dentro = false; asegurarBoton(); },
  });

  window.TBCirco = { abrirPanel, _ronda: () => ronda, _mia: () => mia };
})();
