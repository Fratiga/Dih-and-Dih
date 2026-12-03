/* Batalla de Triunfos: lobby (retos entre jugadores), tablero y modo "probar solo".
   Las reglas las lleva js/cartas-motor.js; aquí solo se dibuja y se mandan las acciones. */
(function () {
  const { esc, htmlCarta } = window.CartasVista;
  const M = window.CartasMotor;
  const $ = id => document.getElementById(id);

  let supa = null;
  let miId = null;
  let esEditor = CartasCliente.editorCacheado();
  let mazos = [];
  let jugadores = [];
  let partidas = [];

  let apuestaSel = null;       // { ids, copias }: cartas que se apuestan al retar (economía de cartas)
  let ultimoRefresco = 0;      // para pedir al servidor que ponga al día lo caducado, no en cada consulta

  // Partida abierta
  let modo = "lobby";          // lobby | partida | local
  let fila = null;             // fila de cartas_partidas (en línea)
  let est = null;              // estado del motor
  let lista = [];              // acciones ya aplicadas al estado (como texto, para compararlas con el servidor)
  let ventana = { id: 0, desde: 0, enviado: false };  // reacción pendiente que se está esperando
  let yo = 0;                  // mi índice de jugador (0 o 1)
  let sel = null;              // { tipo: 'mano', i } | { tipo: 'unidad', uid } | { tipo: 'ver', uid }
  let cerrando = false;
  let mostradaMirada = "";
  let reveladoPila = null;     // carta superior de tu mazo que ya conoces: { carta, largo }
  let atacantesSel = new Set();  // unidades que has preparado para atacar (aún sin declarar)
  let bloqueosTmp = {};          // bloqueos elegidos y sin confirmar: { uidAtacante: uidBloqueador }
  let desafiosSel = {};          // desafíos elegidos al preparar el ataque: { uidAtacante: uidDefensor }
  let bloqueoPid = 0;            // ventana de bloqueo a la que pertenecen
  let combateVisto = 0;          // último combate ya animado
  let fxVisto = 0;               // último aviso visual del motor (est.fx) ya animado
  let animCombate = null;        // { hasta, datos } mientras se anima cómo salió un combate
  let pvPrevios = new Map();
  let ultimoTurno = 0;         // para saber cuándo cambió el turno y avisarlo
  let ultimoTerreno = "";      // lo mismo con el terreno
  let arrastre = null;         // arrastre de carta o de unidad en curso
  let cementerioVista = null;  // cementerio abierto en pantalla: "yo", "rival" o null
  let cemPrevio = [];          // cuántas cartas tenía cada cementerio la última vez, para avisar cuando crece
  let orbes = {};              // nivel (en %) con el que se pintó cada esfera la última vez, para vaciarla o llenarla en vez de saltar
  let ignorarClic = false;     // tras un arrastre, el clic que lo cierra no cuenta
  let primeroDeLaPartida = 0;  // quién empieza (para la presentación)
  let introVisible = false;
  let bannerTimer = null;
  let vincVisto = null;        // hasta qué aviso de vínculo (est.vincSeq) se ha mostrado
  let colaVinc = [];           // avisos de vínculos pendientes de mostrar
  let vincMostrando = false;
  let vincTimer = null;
  let tablero = "terciopelo";
  try { tablero = localStorage.getItem("cartasTablero") || "terciopelo"; } catch (e) { /* sin almacenamiento */ }

  const local = () => modo === "local";
  const miTurno = () => est && est.ganador === null && est.activo === yo;
  const indiceYo = () => (local() ? M.quienActua(est) : yo);
  const ESPERA_REACCION = 20000;       // cuánto espera el rival para reaccionar
  const ESPERA_ACTOR = 22000;          // cuánto espera quien actuó antes de seguir sin su respuesta
  const ESPERA_BLOQUEO = 45000;        // elegir bloqueos lleva más que decidir una reacción

  /* ---------------------------------------------------------------- avisos */
  function aviso(texto) {
    const el = $("btAviso");
    el.textContent = texto || "";
    el.classList.toggle("hidden", !texto);
  }
  let toastTimer = null;
  function toast(texto) {
    const el = $("btToast");
    el.textContent = texto;
    el.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("visible"), 3200);
  }

  /* ----------------------------------------------------------------- lobby */
  const mazoPorId = id => mazos.find(m => m.id === id);
  const totalMazo = m => Object.values(m.cartas).reduce((s, n) => s + n, 0);
  const nombreDe = (idUsuario) => (jugadores.find(j => j.user_id === idUsuario) || {}).username;

  function opcionesMazos(seleccion) {
    return mazos.length
      ? mazos.map(m => `<option value="${m.id}" ${m.id === seleccion ? "selected" : ""}>${esc(m.nombre)} (${totalMazo(m)})</option>`).join("")
      : `<option value="">No tienes mazos</option>`;
  }

  function pintarLobby() {
    const eleccion = $("btMazo").value;
    $("btMazo").innerHTML = opcionesMazos(eleccion);
    $("btMazoInfo").innerHTML = mazos.length ? "" : `Primero arma un mazo en <a href="mazos.html">Mazos</a>.`;
    $("btLocalA").innerHTML = opcionesMazos($("btLocalA").value);
    $("btLocalB").innerHTML = opcionesMazos($("btLocalB").value || (mazos[1] || mazos[0] || {}).id);

    $("btJugadores").innerHTML = jugadores.length ? jugadores.map(j => `
      <li><span>${esc(j.username)}</span><button type="button" class="cartas-boton" data-retar="${j.user_id}">Retar</button></li>`).join("")
      : `<li class="bt-vacio">${miId ? "No hay otros jugadores." : "Inicia sesión para retar a alguien."}</li>`;

    const mias = id => partidas.filter(p => id(p));
    const recibidos = mias(p => p.estado === "pendiente" && p.j2 === miId);
    const enviados = mias(p => p.estado === "pendiente" && p.j1 === miId);
    const curso = mias(p => p.estado === "en_curso" || p.estado === "disputa");
    const fin = mias(p => p.estado === "terminada" || p.estado === "cancelada").slice(0, 8);
    const rival = p => (p.j1 === miId ? p.nombre2 : p.nombre1);

    const apuestaDe = p => (p.apuesta1_info && p.apuesta1_info.length ? `<span class="ba-linea">Apuesta del retador: <b>${BatallaApuestas.texto(p.apuesta1_info)}</b>. Para aceptar eliges ${p.apuesta1_info.length} carta${p.apuesta1_info.length === 1 ? "" : "s"} tuya${p.apuesta1_info.length === 1 ? "" : "s"}.</span>` : "");
    const apuestaMia = p => {
      const mia = p.j1 === miId ? p.apuesta1_info : p.apuesta2_info, suya = p.j1 === miId ? p.apuesta2_info : p.apuesta1_info;
      if (!(mia && mia.length) && !(suya && suya.length)) return "";
      return `<span class="ba-linea">Apuestas: tú <b>${BatallaApuestas.texto(mia) || "—"}</b> · ${esc(rival(p))} <b>${BatallaApuestas.texto(suya) || "—"}</b></span>`;
    };
    $("btApuestaTexto").innerHTML = apuestaSel ? apuestaSel.copias.map(c => esc(c.nombre)).join(", ") : "ninguna";
    $("btApuestaQuitar").classList.toggle("hidden", !apuestaSel);
    $("btApuestaElegir").textContent = apuestaSel ? "Cambiar cartas" : "Elegir cartas";

    $("btRecibidos").innerHTML = recibidos.length ? recibidos.map(p => `
      <li><span>${esc(p.nombre1)} te retó${p.apuesta1_info && p.apuesta1_info.length ? ' <i class="ba-sello">con apuesta</i>' : ""}${apuestaDe(p)}</span>
        <select data-mazo-de="${p.id}">${opcionesMazos("")}</select>
        <button type="button" class="cartas-boton cartas-boton-principal" data-aceptar="${p.id}">Aceptar</button>
        <button type="button" class="cartas-boton" data-rechazar="${p.id}">Rechazar</button></li>`).join("")
      : `<li class="bt-vacio">Ninguno.</li>`;
    $("btEnviados").innerHTML = enviados.length ? enviados.map(p => `
      <li><span>A ${esc(p.nombre2)}, esperando respuesta${apuestaMia(p)}</span><button type="button" class="cartas-boton" data-cancelar="${p.id}">Cancelar</button></li>`).join("")
      : `<li class="bt-vacio">Ninguno.</li>`;
    $("btCurso").innerHTML = curso.length ? curso.map(p => {
      const suTurno = p.turno === miId;
      return `<li><span>Contra ${esc(rival(p))}${suTurno ? " · <b class=\"bt-tuturno\">te toca</b>" : ""}${p.estado === "disputa" ? ' <i class="ba-sello ba-disputa">disputa</i>' : ""}${apuestaMia(p)}${p.estado === "disputa" ? '<span class="ba-linea ba-disputa">Los dos avisaron resultados distintos: lo resuelve el máster.</span>' : ""}</span>
        <button type="button" class="cartas-boton cartas-boton-principal" data-abrir="${p.id}">Jugar</button></li>`;
    }).join("") : `<li class="bt-vacio">Ninguna.</li>`;
    $("btTerminadas").innerHTML = fin.length ? fin.map(p => {
      const yoSoyJ1 = p.j1 === miId;
      const gane = p.resultado === (yoSoyJ1 ? "j1" : "j2");
      const cancelada = p.estado === "cancelada";
      const texto = cancelada ? "Partida cancelada" : p.resultado === "empate" ? "Empate" : gane ? "Ganaste" : "Perdiste";
      let cartas = "";
      if (p.apuesta_estado === "resuelta" || p.apuesta_estado === "devuelta") {
        const mia = yoSoyJ1 ? p.apuesta1_info : p.apuesta2_info, suya = yoSoyJ1 ? p.apuesta2_info : p.apuesta1_info;
        if (p.apuesta_estado === "devuelta") cartas = `<span class="ba-linea">Apuesta devuelta: ${p.motivo === "tiempo" ? "nadie confirmó el resultado a tiempo, así que no gana nadie y " : ""}cada carta volvió a su dueño.</span>`;
        else if (p.resultado === "empate") cartas = `<span class="ba-linea">Empate: cada quien recuperó sus cartas.</span>`;
        else if (gane) cartas = `<span class="ba-linea">Te llevaste: <b>${BatallaApuestas.texto(suya)}</b></span>`;
        else cartas = `<span class="ba-linea">Perdiste: <b>${BatallaApuestas.texto(mia)}</b></span>`;
      }
      return `<li><span>${texto} contra ${esc(rival(p))}${p.motivo === "rendicion" ? " (rendición)" : ""}${p.motivo === "admin" ? (cancelada ? " (cancelada por el máster)" : " (resuelta por el máster)") : ""}${cartas}</span></li>`;
    }).join("") : `<li class="bt-vacio">Todavía no hay.</li>`;
  }

  async function cargarJugadores() {
    try {
      const { data, error } = await supa.rpc("cartas_jugadores");
      if (error) throw error;
      jugadores = data || [];
    } catch (e) { jugadores = []; }
  }

  async function cargarPartidas() {
    // Pone al día lo que caducó (retos sin respuesta, resultados que nadie contradijo); no hace falta en cada consulta
    if (miId && Date.now() - ultimoRefresco > 60000) {
      ultimoRefresco = Date.now();
      try { await supa.rpc("cartas_refrescar"); } catch (e) { /* aún sin economia_4_apuestas.sql */ }
    }
    try {
      const { data, error } = await supa.from("cartas_partidas").select("*").order("actualizada", { ascending: false }).limit(40);
      if (error) throw error;
      partidas = data || [];
    } catch (e) {
      partidas = [];
      if (miId) aviso("No se pudieron cargar las partidas. Si eres el máster, corre scratchpad/cartas_combate.sql en Supabase.");
    }
    if (modo === "partida") sincronizar();
    else if (modo === "lobby") pintarLobby();
    verificarPendientes();
  }

  /* Una apuesta que no se resuelve sola (avisos distintos, un solo aviso, rival que no contesta o que desapareció) la
     comprueba el servidor volviendo a jugar el registro de acciones (Edge Function cartas-verificar): lo que cada jugador
     avise no manda, manda lo que pasó en la partida. Si la función no existe todavía, valen las reglas de tiempo del servidor. */
  const verificadas = new Map();    // id de partida -> última vez que se pidió
  async function verificarPartida(id) {
    if (Date.now() - (verificadas.get(id) || 0) < 600000) return;
    verificadas.set(id, Date.now());
    try {
      const { data, error } = await supa.functions.invoke("cartas-verificar", { body: { partida: id } });
      if (!error && data && data.aplicado) programarCarga();
    } catch (e) { /* sin la función: valen las reglas de tiempo */ }
  }
  function verificarPendientes() {
    if (!miId) return;
    partidas.forEach(p => {
      if (p.apuesta_estado !== "activa" || (p.estado !== "en_curso" && p.estado !== "disputa")) return;
      const desdeAviso = p.reportado ? Date.now() - Date.parse(p.reportado) : 0;
      const quieta = Date.now() - Date.parse(p.actualizada);
      if (p.estado === "disputa" || (p.reportado && desdeAviso > 120000) || quieta > 6 * 3600000) verificarPartida(p.id);
    });
  }

  let cargaPendiente = null;
  function programarCarga() {
    clearTimeout(cargaPendiente);
    cargaPendiente = setTimeout(cargarPartidas, 250);
  }

  async function accionServidor(rpc, args, ok) {
    const { error } = await supa.rpc(rpc, args);
    if (error) { toast(error.message || "No se pudo completar la acción."); return false; }
    if (ok) toast(ok);
    await cargarPartidas();
    return true;
  }

  async function retar(rivalId) {
    const m = mazoPorId($("btMazo").value);
    if (!m) { toast("Elige uno de tus mazos primero."); return; }
    const args = { p_rival: rivalId, p_mazo: m.id, p_cartas: CartasCliente.instantanea(CartasCliente.aplanar(m.cartas)) };
    if (apuestaSel) args.p_apuesta = apuestaSel.ids;
    const ok = await accionServidor("cartas_retar", args, apuestaSel ? "Reto enviado con tu apuesta." : "Reto enviado.");
    if (ok && apuestaSel) { apuestaSel = null; pintarLobby(); }
  }

  async function elegirApuesta() {
    const r = await BatallaApuestas.elegir({ cantidad: null, titulo: "Elige las cartas que apuestas" });
    if (!r) return;
    if (r.error) { toast(r.error); return; }
    apuestaSel = r;
    pintarLobby();
  }

  async function responder(id, aceptar) {
    if (!aceptar) return accionServidor("cartas_responder", { p_id: id, p_aceptar: false, p_mazo: null, p_cartas: {} });
    const sel = document.querySelector(`[data-mazo-de="${id}"]`);
    const m = sel && mazoPorId(sel.value);
    if (!m) { toast("Elige uno de tus mazos para aceptar."); return; }
    const args = { p_id: id, p_aceptar: true, p_mazo: m.id, p_cartas: CartasCliente.instantanea(CartasCliente.aplanar(m.cartas)) };
    const reto = partidas.find(p => p.id === id);
    if (reto && reto.apuesta1 && reto.apuesta1.length) {
      const r = await BatallaApuestas.elegir({ cantidad: reto.apuesta1.length, titulo: "Acepta el reto con tu apuesta", contra: reto.apuesta1_info });
      if (!r) return;
      if (r.error) { toast(r.error); return; }
      args.p_apuesta = r.ids;
    }
    const ok = await accionServidor("cartas_responder", args);
    if (ok) abrirPartida(id);
  }

  /* --------------------------------------------------------------- partida */
  function construir(f) {
    const e = M.crearPartida({
      semilla: f.semilla, primero: f.primero, cartas: f.cartas,
      jugadores: [{ id: f.j1, nombre: f.nombre1, mazo: f.mazo1 }, { id: f.j2, nombre: f.nombre2, mazo: f.mazo2 }]
    });
    const l = [];
    // Una acción que no vale se ignora igual en todos los navegadores
    for (const a of f.acciones) { M.reproducir(e, a); l.push(JSON.stringify(a)); }
    return { e, l };
  }

  function entrarPartida(titulo) {
    if (window.MusicaPaginas) MusicaPaginas.partida(true);
    modo = modo === "local" ? "local" : "partida";
    sel = null;
    cerrando = false;
    mostradaMirada = "";
    reveladoPila = null;
    atacantesSel = new Set(); bloqueosTmp = {}; desafiosSel = {}; bloqueoPid = 0; animCombate = null;
    combateVisto = est && est.ultimoCombate ? est.ultimoCombate.id : 0;
    fxVisto = est ? (est.fxN || 0) : 0;
    pvPrevios = new Map();
    ultimoTurno = 0;
    ultimoTerreno = "";
    vincVisto = null; colaVinc = []; vincMostrando = false;
    arrastre = null;
    cementerioVista = null; cemPrevio = []; orbes = {};
    document.body.classList.add("bt-en-partida");
    $("btLobby").classList.add("hidden");
    $("btPartida").classList.remove("hidden");
    $("btFinal").classList.add("hidden");
    $("btTitulo").textContent = titulo;
    $("btRendirse").textContent = local() ? "Salir" : "Rendirse";
    aplicarTablero();
    pintarTablero();
    // Presentación: una vez por partida y sesión, y solo si la partida acaba de empezar
    let ver = true;
    if (fila) {
      try { ver = !sessionStorage.getItem(`btIntro:${fila.id}`); sessionStorage.setItem(`btIntro:${fila.id}`, "1"); } catch (e) { /* sin almacenamiento */ }
    }
    if (ver && est.turno <= 3) mostrarIntro();
    else anunciarTurno(true);
  }

  function abrirPartida(id) {
    const f = partidas.find(p => p.id === id);
    if (!f || f.estado === "pendiente" || f.estado === "rechazada") return;
    fila = f;
    modo = "partida";
    // La partida lleva su instantánea (participantes, cartas, mazos, semilla, vínculos y versión del motor, tomada al aceptar el reto
    // y que nadie puede cambiar). Se juega con ELLA, no con los vínculos de hoy, y una partida apostada solo se juega con la versión
    // del motor que fijó el servidor: así los dos navegadores y la comprobación del servidor repiten exactamente lo mismo.
    const inst = f.instantanea;
    if (inst && inst.motor && f.apuesta_estado && M.VERSION !== inst.motor) {
      toast(`Esta partida apostada usa la versión ${inst.motor} del motor y tu navegador tiene la ${M.VERSION}. Recarga la página (Ctrl+F5) y vuelve a abrirla.`);
      return;
    }
    if (inst && typeof window.aplicarVinculosServidor === "function") window.aplicarVinculosServidor(inst.vinculos || []);
    primeroDeLaPartida = f.primero;
    const { e, l } = construir(f);
    est = e; lista = l;
    yo = f.j1 === miId ? 0 : 1;
    entrarPartida(`${f.nombre1} contra ${f.nombre2}`);
    cerrarSiHaceFalta();
  }

  function empezarLocal() {
    const a = mazoPorId($("btLocalA").value), b = mazoPorId($("btLocalB").value);
    if (!a || !b) { toast("Elige dos mazos para probar."); return; }
    const cartas = CartasCliente.instantanea([...CartasCliente.aplanar(a.cartas), ...CartasCliente.aplanar(b.cartas)]);
    est = M.crearPartida({
      semilla: Math.floor(Math.random() * 2147483647), primero: Math.random() < 0.5 ? 0 : 1, cartas,
      jugadores: [{ id: "a", nombre: a.nombre, mazo: CartasCliente.aplanar(a.cartas) }, { id: "b", nombre: b.nombre === a.nombre ? `${b.nombre} (2)` : b.nombre, mazo: CartasCliente.aplanar(b.cartas) }]
    });
    fila = null; lista = [];
    primeroDeLaPartida = est.activo;
    modo = "local";
    entrarPartida("Prueba en solitario");
  }

  function volverAlLobby() {
    // Los vínculos de la partida que se cierra (su instantánea) dejan paso a los de hoy para la práctica en solitario
    if (window.CartasCliente && typeof CartasCliente.cargarVinculos === "function") CartasCliente.cargarVinculos().catch(() => {});
    if (window.MusicaPaginas) MusicaPaginas.partida(false);
    modo = "lobby";
    est = null; fila = null;
    document.body.classList.remove("bt-en-partida");
    ocultarFlecha();
    $("btPartida").classList.add("hidden");
    $("btLobby").classList.remove("hidden");
    cargarPartidas();
  }

  /* Trae del servidor las acciones que todavía no se aplicaron */
  function sincronizar() {
    if (!fila) return;
    const nueva = partidas.find(p => p.id === fila.id);
    if (!nueva) return;
    fila = nueva;
    // ¿Lo que ya aplicamos coincide con lo que guardó el servidor? Si no (por una carrera entre jugadores), se rehace
    const acciones = fila.acciones;
    const comun = Math.min(lista.length, acciones.length);
    let i = 0;
    while (i < comun && lista[i] === JSON.stringify(acciones[i])) i++;
    if (i < comun) {
      const r = construir(fila);
      est = r.e; lista = r.l;
    } else {
      for (let k = lista.length; k < acciones.length; k++) {
        M.reproducir(est, acciones[k]);
        lista.push(JSON.stringify(acciones[k]));
      }
    }
    if (fila.estado === "terminada" && est.ganador === null) {
      // El rival se rindió
      est.ganador = fila.resultado === "empate" ? "empate" : fila.resultado === "j1" ? 0 : 1;
      est.motivo = fila.motivo || "rendicion";
    }
    pintarTablero();
    cerrarSiHaceFalta();
  }

  async function cerrarSiHaceFalta() {
    if (local() || !est || est.ganador === null || !fila || fila.estado !== "en_curso" || cerrando || est.motivo === "rendicion") return;
    cerrando = true;
    const resultado = est.ganador === "empate" ? "empate" : est.ganador === 0 ? "j1" : "j2";
    const id = fila.id;
    try { await supa.rpc("cartas_terminar", { p_id: id, p_resultado: resultado }); } catch (e) { /* lo intentará el otro jugador */ }
    await cargarPartidas();
    // Si el rival no ha avisado todavía, el servidor comprueba el resultado con el registro sin esperar
    const p = partidas.find(x => x.id === id);
    if (p && p.apuesta_estado === "activa" && (p.estado === "en_curso" || p.estado === "disputa")) verificarPartida(id);
  }

  async function enviar(accion) {
    if (!est || est.ganador !== null) return;
    let jugador = indiceYo();
    const sigueSinEsperar = !!accion.forzar && est.activo === yo;
    if (sigueSinEsperar) jugador = yo;
    else if (!local() && M.quienActua(est) !== yo) { toast(est.pendiente ? "Espera la respuesta de tu rival." : "No es tu turno."); return; }
    const r = M.aplicar(est, accion, jugador);
    if (r.error) { toast(r.error); return; }
    sel = null;
    ocultarFlecha();
    if (accion.t === "bloquear") bloqueosTmp = {};
    if (!local()) {
      lista.push(JSON.stringify(accion));
      pintarTablero();
      const { error } = await supa.rpc("cartas_accion", { p_id: fila.id, p_accion: accion });
      if (error) {
        toast(error.message || "No se pudo enviar la jugada.");
        await cargarPartidas();
        const r2 = construir(partidas.find(p => p.id === fila.id) || fila);
        est = r2.e; lista = r2.l;
        pintarTablero();
        return;
      }
      cerrarSiHaceFalta();
    } else {
      pintarTablero();
    }
  }

  async function rendirse() {
    if (local()) { volverAlLobby(); return; }
    if (!est || est.ganador !== null || !(await dialogo.confirmar("¿Te rindes?", { titulo: "Rendirse", aceptar: "Rendirme", peligro: true }))) return;
    await accionServidor("cartas_rendirse", { p_id: fila.id });
  }

  /* ---------------------------------------------------------------- dibujo */
  const verMeta = u => M.meta(est, u.cartaId);

  /* Datos de la carta con los números de ahora, para dibujarla en el campo */
  function vistaUnidad(u) {
    const m = verMeta(u);
    return Object.assign({}, m, { id: u.cartaId, atq: M.atqEfectivo(est, u), pv: u.pv, borrador: false, limite: null, forma: u.flags.forma || 0 });
  }

  /* Palabras clave: qué significan (se muestran al ver una unidad). El texto sale de la guía del lobby
     (data/triunfos-guia.js), para que haya una sola versión. */
  const PALABRAS = {};
  ((window.TRIUNFOS_GUIA || {}).palabras || []).forEach(p => { PALABRAS[p.id] = { nombre: p.nombre, texto: p.resumen }; });
  const infoPalabra = k => PALABRAS[k] || { nombre: k, texto: "" };
  /* Cada palabra clave tiene su icono (trazo fino, se tiñe con el color de la palabra) */
  const svg = d => `<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICONOS = {
    volar: svg('<path d="M2 9l6-5 6 5M2 13l6-5 6 5"/>'),
    arrollar: svg('<path d="M2 8h9M8 4l4 4-4 4"/><path d="M14.5 3v10" stroke-dasharray="1.5 2"/>'),
    barrera: svg('<path d="M8 1.5l5.5 2v4.2c0 3.2-2.4 5.6-5.5 6.8-3.1-1.2-5.5-3.6-5.5-6.8V3.5z"/>'),
    provocar: svg('<path d="M2 6.5h3l6-3.5v10l-6-3.5H2z"/><path d="M13.5 6.5v3"/>'),
    escurridizo: svg('<circle cx="8" cy="8" r="5.5" stroke-dasharray="2 2"/>'),
    duro: svg('<path d="M8 1.5l5.5 3.2v6.6L8 14.5l-5.5-3.2V4.7z"/><circle cx="8" cy="8" r="1.2"/>'),
    esquivo: svg('<path d="M2 12c0-6 5-8 9-6M9 2.5l2.5 3.3-3.8 1.4"/>'),
    veloz: svg('<path d="M2 5h5M1 8h8M3 11h5M10 4l4 4-4 4"/>'),
    temible: svg('<path d="M2 12l2-8 2.5 5L8 3l1.5 6L12 4l2 8z"/>'),
    desafiante: svg('<path d="M3 3l10 10M13 3L3 13"/>'),
    noBloquea: svg('<path d="M8 1.5l5.5 2v4.2c0 3.2-2.4 5.6-5.5 6.8-3.1-1.2-5.5-3.6-5.5-6.8V3.5z"/><path d="M3 3l10 10"/>'),
    marcada: svg('<circle cx="8" cy="8" r="4"/><path d="M8 1v4M8 11v4M1 8h4M11 8h4"/>')
  };
  // Las que además dibujan algo alrededor de la carta mientras la unidad las tiene
  const CON_AURA = ["barrera", "duro", "provocar", "volar", "escurridizo", "veloz", "esquivo"];

  /* Efectos al activarse (los avisa el motor en est.fx): barrera que se rompe, daño que resta Duro, golpe esquivado,
     Veloz que golpea primero y Arrollar que pasa al jugador. Se pegan a la unidad que los sufre o los causa. */
  function reproducirFx() {
    const nuevos = (est.fx || []).filter(e => e.n > fxVisto);
    if (!nuevos.length) return;
    fxVisto = est.fxN || 0;
    if (introVisible || sinAnimaciones() || document.hidden) return;
    const idx = indiceYo();
    nuevos.forEach((e, k) => {
      const dest = document.querySelector(`[data-fx-uid="${e.u}"]`);
      if (!dest) return;
      const el = document.createElement("span");
      el.className = `bt-fx fx-${e.t}`;
      el.style.setProperty("--d", `${Math.min(k, 6) * 0.1}s`);
      const rotulo = t => `<b class="fx-rotulo">${t}</b>`;
      if (e.t === "barrera") {
        el.innerHTML = '<i class="aro"></i>' + Array.from({ length: 8 }, (_, i) => `<i class="esquirla" style="--a:${i * 45 + 14}deg"></i>`).join("") + rotulo("Barrera");
      } else if (e.t === "duro") {
        el.innerHTML = Array.from({ length: 7 }, (_, i) => `<i class="chispa" style="--a:${-70 + i * 23}deg"></i>`).join("") + rotulo("Duro");
      } else if (e.t === "esquivo") {
        el.innerHTML = '<i class="fantasma"></i>' + rotulo("Esquiva");
      } else if (e.t === "veloz") {
        el.innerHTML = '<i class="raya r1"></i><i class="raya r2"></i><i class="raya r3"></i>' + rotulo("Veloz");
      } else if (e.t === "arrollar") {
        el.style.setProperty("--dir", e.j === idx ? 1 : -1);
        el.innerHTML = `<i class="flecha"></i>${rotulo(`Arrolla ${e.v}`)}`;
      }
      dest.appendChild(el);
      setTimeout(() => el.remove(), 2000);
    });
  }

  function palabrasDe(u) {
    const out = ["desafiante", "provocar", "volar", "temible", "veloz", "arrollar", "duro", "esquivo", "noBloquea"].filter(k => M.tienePalabra(est, u, k));
    if (M.esEscurridizo(est, u)) out.push("escurridizo");
    if (M.marcadaVigente(est, u) !== null) out.push("marcada");
    if (u.flags.barrera) out.push("barrera");
    if (u.flags.noBloqueaHasta >= est.turno && !out.includes("noBloquea")) out.push("noBloquea");
    return out;
  }

  /* ¿Me toca elegir bloqueos? Y qué unidades mías pueden bloquear a quién */
  const bloqueoVigente = idx => est.ganador === null && !!est.pendiente && est.pendiente.tipo === "bloqueo" && est.pendiente.reactor === idx && !!est.combate;
  function atacantesQuePuedeBloquear(blk) {
    if (!est.combate) return [];
    const forzados = est.combate.forzados || {};
    if (Object.values(forzados).includes(blk.uid)) return [];       // ya está obligado a bloquear a otro
    return est.combate.atacantes.filter(uid => { const h = M.buscar(est, uid); return h && !(uid in forzados) && M.puedeBloquear(est, blk, h.u); });
  }
  const puedeBloquearAlguno = blk => atacantesQuePuedeBloquear(blk).length > 0;
  const paresTmp = () => Object.entries(bloqueosTmp).map(([a, b]) => [Number(a), b]).filter(([a, b]) => {
    const ha = M.buscar(est, a), hb = M.buscar(est, b);
    return ha && hb && M.puedeBloquear(est, hb.u, ha.u);
  });
  function asignarBloqueo(blkUid, atkUid) {
    const hb = M.buscar(est, blkUid), ha = M.buscar(est, atkUid);
    if (!hb || !ha || !M.puedeBloquear(est, hb.u, ha.u)) { toast("Esa unidad no puede bloquear a ese atacante."); return; }
    Object.keys(bloqueosTmp).forEach(a => { if (bloqueosTmp[a] === blkUid || Number(a) === atkUid) delete bloqueosTmp[a]; });
    bloqueosTmp[atkUid] = blkUid;
    sel = null;
    ocultarFlecha();
    pintarTablero();
  }

  function htmlUnidad(u, miIdx) {
    const m = verMeta(u);
    let html = htmlCarta(vistaUnidad(u), true, 0, null);
    if (u.pv < u.pvMax) html = html.replace('class="carta-stat pv"', 'class="carta-stat pv herida"');
    if (M.atqEfectivo(est, u) > u.atqBase) html = html.replace('class="carta-stat atq"', 'class="carta-stat atq sube"');
    const claves = palabrasDe(u);
    const chips = claves.map(k => `<span class="kw kw-${k}" title="${esc(infoPalabra(k).texto)}">${ICONOS[k] || ""}${esc(infoPalabra(k).nombre)}</span>`);
    if (u.flags.inmune) chips.push(`<span class="kw kw-barrera" title="Las habilidades enemigas no pueden elegirla.">${ICONOS.barrera}Protegida</span>`);
    if (u.flags.noAtacaHasta >= est.turno) chips.push("<span>No ataca</span>");
    if (u.entro === est.turno && u.dueno === est.activo) chips.push("<span>Recién llegada</span>");
    if (u.flags.alfa || u.cartaId === "gofiri-la-jauria") chips.unshift("<span>Alfa</span>");
    const nForma = M.nombreForma(est, u);
    if (nForma) chips.unshift(`<span>${esc(nForma)}</span>`);
    const auras = claves.filter(k => CON_AURA.includes(k)).map(k => `<span class="bt-aura kw-${k}" aria-hidden="true"></span>`).join("");
    const vinc = M.vinculosActivos(est, u);
    const chipsVinc = vinc.map(v => `<span class="${v.tipo === "rivalidad" ? "rivalidad" : "vinculo"}" title="${esc(v.nombre)}">${v.tipo === "rivalidad" ? "Rivalidad" : "Unidos"}</span>`);
    const listo = u.dueno === miIdx && miTurnoDe(miIdx) && M.unidadPuedeAtacar(est, u);
    const bloquea = bloqueoVigente(miIdx) && u.dueno === miIdx && puedeBloquearAlguno(u);
    const clases = [listo ? "lista" : "", atacantesSel.has(u.uid) ? "en-ataque" : "", bloquea ? "puede-bloquear" : "", sel && sel.uid === u.uid ? "elegida" : "", ...claves.map(k => `kw-${k}`)].filter(Boolean).join(" ");
    return `<div class="bt-unidad ${clases}" data-uid="${u.uid}" data-fx-uid="${u.uid}" title="${esc(m.nombre)}">
      ${html}${auras}
      <div class="bt-chips">${chips.join("")}${chipsVinc.join("")}</div>
    </div>`;
  }

  // Turno normal de ese jugador (sin ninguna reacción en el aire)
  const miTurnoDe = idx => est.ganador === null && est.activo === idx && !est.pendiente;
  // Le toca decidir si reacciona
  const reaccionaYo = idx => est.ganador === null && !!est.pendiente && est.pendiente.reactor === idx;

  /* Orbe de energía: se llena con la energía que queda y se vacía al gastarla. Si hay una carta elegida,
     la parte que gastaría se ve en naranja. */
  /* Las esferas son de cristal con un líquido dentro: la roja es la vida (de 0 a 20) y la azul, la energía.
     Al cambiar el nivel el líquido baja o sube y, si baja, queda un rastro pálido que se vacía más despacio.
     El panel se vuelve a crear en cada pintada, así que se arranca desde el nivel de la vez anterior (--llena y
     --rastro) y animarOrbes() lo lleva al nivel nuevo (data-llena). */
  function htmlEsfera(clave, tipo, pct, titulo, dentro, estilo = "", clases = "") {
    const previo = orbes[clave] === undefined ? pct : orbes[clave];
    orbes[clave] = pct;
    return `<div class="bt-orbe ${tipo} ${clases}" title="${titulo}" data-llena="${pct}%" style="--llena:${previo}%;--rastro:${Math.max(previo, pct)}%;${estilo}">
      <div class="vidrio">
        <div class="rastro"></div>
        <div class="liquido"><i class="burbuja b1"></i><i class="burbuja b2"></i><i class="burbuja b3"></i></div>
        ${tipo === "energia" ? '<div class="gasto"></div>' : ""}
        <div class="cristal"></div>
        ${dentro}
      </div>
    </div>`;
  }

  function animarOrbes() {
    document.querySelectorAll(".bt-orbe[data-llena]").forEach(el => {
      void el.offsetWidth;   // fija el nivel de partida antes de cambiarlo, para que el líquido se mueva
      el.style.setProperty("--llena", el.dataset.llena);
      el.style.setProperty("--rastro", el.dataset.llena);
    });
  }

  function htmlOrbeVida(J, idx) {
    const pct = Math.max(0, Math.min(100, Math.round((100 * J.vida) / M.C.VIDA)));
    return htmlEsfera(`${idx}-vida`, "vida", pct, `Vida: ${Math.max(0, J.vida)} de ${M.C.VIDA}`, `<span class="num">${Math.max(0, J.vida)}</span>`, "", J.vida <= 5 ? "baja" : "");
  }

  function htmlOrbe(J, idx) {
    const max = Math.max(J.energiaMax, 1);
    const llena = Math.min(100, Math.round((100 * J.energia) / max));
    let gasto = 0;
    if (sel && sel.tipo === "mano" && idx === indiceYo() && miTurnoDe(idx)) {
      const id = J.mano[sel.i];
      if (id && !M.esReaccion(est, id)) gasto = Math.min(J.energia, M.costeDe(est, idx, id));
    }
    const gastoPct = Math.round((100 * gasto) / max);
    const extra = J.energia > J.energiaMax ? `<b class="extra">+${J.energia - J.energiaMax}</b>` : "";
    return htmlEsfera(`${idx}-energia`, "energia", llena, `Energía: ${J.energia} de ${J.energiaMax}`, `<span class="num">${J.energia}</span><small>/ ${J.energiaMax}</small>${extra}`, `--gasto:${gastoPct}%`, J.energia === 0 ? "vacia" : "")
      + (gasto ? `<span class="bt-orbe-gasto">−${gasto}</span>` : "");
  }

  /* El mazo sobre la mesa, boca abajo. Si has mirado la carta superior (Cuervo del augurio), se da vuelta
     y se queda a la vista: es la siguiente que robarás. Solo la ves tú; la del rival siempre va boca abajo. */
  function htmlPila(J, idx, rival) {
    const n = J.mazo.length;
    const rev = !rival && reveladoPila && n > 0 && reveladoPila.largo === n && J.mazo[0] === reveladoPila.carta;
    let frente = "", nombre = "";
    if (rev) {
      const m = M.meta(est, reveladoPila.carta);
      nombre = m.nombre;
      const vista = Object.assign({}, m, { id: reveladoPila.carta, coste: M.costeDe(est, idx, reveladoPila.carta), borrador: false, limite: null });
      frente = `<div class="bt-pila-frente">${htmlCarta(vista, true, 0, null)}</div>`;
    }
    return `<div class="bt-pila ${n === 0 ? "vacia" : ""} ${rev ? "con-revelada" : ""}" title="${rev ? `Siguiente carta: ${esc(nombre)}` : `Mazo: ${n} cartas`}">
      ${n > 2 ? '<i class="bt-pila-capa c2"></i>' : ""}${n > 1 ? '<i class="bt-pila-capa c1"></i>' : ""}
      ${n ? `<div class="bt-pila-tope ${rev ? "revelada" : ""}"><div class="bt-pila-giro"><div class="bt-vuelo-dorso"><i></i></div>${frente}</div></div>` : '<div class="bt-pila-vacia">0</div>'}
    </div>`;
  }

  /* El cementerio de un jugador: la última carta que cayó, apagada, y cuántas hay. Se abre con un clic. */
  function htmlCementerio(J, rival) {
    const n = J.cementerio.length;
    const id = n ? J.cementerio[n - 1] : null;
    const cara = id ? `<div class="bt-cem-tope">${htmlCarta(Object.assign({}, M.meta(est, id), { id, borrador: false, limite: null }), true, 0, null)}</div>` : '<div class="bt-cem-vacio">†</div>';
    // Un div y no un botón: la carta de dentro ya es un botón y no se pueden anidar
    return `<div class="bt-cem ${n ? "" : "vacio"}" role="button" tabindex="0" data-cementerio="${rival ? "rival" : "yo"}" title="Cementerio: ${n} carta${n === 1 ? "" : "s"}. Clic para verlo">${cara}<b class="bt-cem-n">${n}</b></div>`;
  }

  /* El cementerio abierto: todas sus cartas, la más reciente primero. Es público: se pueden mirar los dos. */
  function pintarCementerioVista() {
    const el = $("btCementerioVista");
    if (!cementerioVista || !est) { el.classList.add("hidden"); el.innerHTML = ""; return; }
    const idx = indiceYo();
    const J = est.jugadores[cementerioVista === "yo" ? idx : 1 - idx];
    const cartas = J.cementerio.slice().reverse();
    const n = cartas.length;
    el.innerHTML = `<div class="bt-cem-caja">
      <div class="bt-cem-cab"><h3>Cementerio de ${esc(J.nombre)} <small>${n} carta${n === 1 ? "" : "s"}</small></h3><button type="button" class="cartas-boton" data-cementerio-cerrar>Cerrar</button></div>
      <p class="bt-nota">Aquí van las unidades que caen y los objetos, acciones, reacciones y terrenos que ya se usaron. La primera es la última en llegar.</p>
      ${n ? `<div class="bt-cem-grid">${cartas.map((id, k) => `<div class="bt-cem-carta">${k === 0 ? '<span class="bt-cem-ultima">Última</span>' : ""}${htmlCarta(Object.assign({}, M.meta(est, id), { id, borrador: false, limite: null }), true, 0, null)}</div>`).join("")}</div>` : '<p class="bt-vacio">Está vacío.</p>'}
    </div>`;
    el.classList.remove("hidden");
  }

  function htmlJugador(idx, rival) {
    const J = est.jugadores[idx];
    const activo = est.ganador === null && est.activo === idx;
    return `${htmlOrbeVida(J, idx)}
      <div class="bt-datos">
        <div class="bt-nombre">${esc(J.nombre)}${activo ? '<em class="bt-tag-turno">Su turno</em>' : ""}</div>
        <div class="bt-conteo">${rival ? `Mano <strong>${J.mano.length}</strong> · ` : ""}Mazo <strong>${J.mazo.length}</strong></div>
      </div>
      ${htmlPila(J, idx, rival)}
      ${htmlCementerio(J, rival)}
      ${htmlOrbe(J, idx)}
      ${rival ? '<div class="bt-atacar-cartel">⚔ Atacar al jugador</div>' : ""}`;
  }

  function objetivosVigentes() {
    // Lista de objetivos { u } / { j } que se pueden elegir con la selección actual
    if (!sel) return [];
    const idx = indiceYo();
    if (sel.tipo === "mano") {
      const id = est.jugadores[idx].mano[sel.i];
      if (!id) return [];
      if (M.esReaccion(est, id)) {
        // Reacciones que piden elegir una unidad atacante (Bomba de humo)
        if (!reaccionaYo(idx) || est.pendiente.tipo !== "ataque") return [];
        const req = M.requisitoDeReaccion(est, idx, id);
        return req ? req.validos : [];
      }
      if (est.pendiente || !miTurnoDe(idx)) return [];
      const req = M.requisitoDeJugada(est, idx, id);
      return req ? req.validos : [];
    }
    if (sel.tipo === "desafio" && miTurnoDe(idx)) {
      const hit = M.buscar(est, sel.uid);
      const tomados = new Set(Object.entries(desafiosSel).filter(([a]) => Number(a) !== sel.uid).map(([, d]) => d));
      return hit ? M.objetivosDeDesafio(est, hit.u).filter(d => !tomados.has(d)).map(u => ({ u })) : [];
    }
    if (sel.tipo === "bloqueador" && bloqueoVigente(idx)) {
      const hit = M.buscar(est, sel.uid);
      return hit ? atacantesQuePuedeBloquear(hit.u).map(u => ({ u })) : [];
    }
    // Arrastrando una unidad para atacar: se resaltan las enemigas a las que puede desafiar
    if (sel.tipo === "unidad" && arrastre && arrastre.destinos && arrastre.destinos.zona === "ataque") return arrastre.destinos.objetivos;
    return [];
  }

  /* Animación de robar: la carta sale del mazo, cruza la mesa y se gira en la mano. Para el rival
     solo viaja el dorso hasta su contador de mano. Se compara la mano con la del dibujo anterior,
     así que sirve también para cartas que llegan por efectos. */
  let robo = null;   // lo que había en la última pasada: mano propia, mazo, turno y manos del rival
  function sinAnimaciones() { return window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function pulso(el) {
    if (!el) return;
    el.classList.remove("bt-pulso"); void el.offsetWidth; el.classList.add("bt-pulso");
    el.addEventListener("animationend", () => el.classList.remove("bt-pulso"), { once: true });
  }
  function volar(origen, destino, opts) {
    const a = origen.getBoundingClientRect(), d = destino.getBoundingClientRect();
    const ancho = opts.ancho, alto = opts.alto;
    const fantasma = document.createElement("div");
    fantasma.className = "bt-vuelo" + (opts.soloDorso ? " solo-dorso" : "");
    fantasma.style.cssText = `left:${d.left + d.width / 2 - ancho / 2}px;top:${d.top + d.height / 2 - alto / 2}px;width:${ancho}px;height:${alto}px`;
    fantasma.innerHTML = `<div class="bt-vuelo-giro"><div class="bt-vuelo-dorso"><i></i></div>${opts.frente ? `<div class="bt-vuelo-frente">${opts.frente}</div>` : ""}</div>`;
    document.body.appendChild(fantasma);
    const dx = a.left + a.width / 2 - (d.left + d.width / 2), dy = a.top + a.height / 2 - (d.top + d.height / 2);
    const giro = opts.giro || 0;
    const viaje = fantasma.animate(opts.soloDorso
      ? [{ transform: `translate(${dx}px,${dy}px) scale(.55) rotate(-10deg)`, opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .75 }, { transform: "translate(0,0) scale(.2) rotate(8deg)", opacity: 0 }]
      : [{ transform: `translate(${dx}px,${dy}px) scale(.3) rotate(-14deg)`, opacity: 0 }, { opacity: 1, offset: .12 }, { transform: `translate(${dx * .15}px,${dy * .15 - 30}px) scale(1.12) rotate(${giro / 2}deg)`, offset: .78 }, { transform: `translate(0,0) scale(1) rotate(${giro}deg)`, opacity: 1 }],
      { duration: opts.duracion, delay: opts.retraso, easing: "cubic-bezier(.22,.8,.3,1)", fill: "both" });
    if (!opts.soloDorso) {
      fantasma.querySelector(".bt-vuelo-giro").animate([{ transform: "rotateY(0deg)" }, { transform: "rotateY(0deg)", offset: .4 }, { transform: "rotateY(180deg)" }],
        { duration: opts.duracion, delay: opts.retraso, easing: "ease-in-out", fill: "both" });
    }
    return viaje.finished.catch(() => {}).then(() => fantasma.remove());
  }
  function animarRobos(idx) {
    const J = est.jugadores[idx], R = est.jugadores[1 - idx];
    const antes = robo;
    robo = { mano: J.mano.slice(), mazo: J.mazo.length, turno: est.turno, manoRival: R.mano.length, mazoRival: R.mazo.length };
    // Partida nueva (el mazo crece o el turno vuelve atrás) o primer dibujo: nada que animar
    if (!antes || J.mazo.length > antes.mazo || est.turno < antes.turno || R.mazo.length > antes.mazoRival) return;
    if (document.hidden || sinAnimaciones()) return;

    // Cartas propias nuevas: lo que hay ahora en la mano y no estaba antes
    const restantes = new Map();
    antes.mano.forEach(id => restantes.set(id, (restantes.get(id) || 0) + 1));
    const nuevas = [];
    J.mano.forEach((id, i) => {
      const n = restantes.get(id) || 0;
      if (n > 0) restantes.set(id, n - 1); else nuevas.push(i);
    });
    const mazoYo = document.querySelector("#btYo .bt-pila") || document.querySelector("#btYo .bt-conteo strong:last-child");
    if (nuevas.length && mazoYo) {
      nuevas.slice(0, 4).forEach((i, k) => {
        const el = document.querySelector(`#btMano [data-i="${i}"]`);
        if (!el) return;
        const cartaEl = el.querySelector(".carta");
        const frente = cartaEl ? cartaEl.outerHTML : "";
        el.style.visibility = "hidden";
        const giro = parseFloat(el.style.getPropertyValue("--r")) || 0;
        pulso(document.querySelector("#btYo .bt-conteo strong:last-child"));
        volar(mazoYo, el, { ancho: el.offsetWidth, alto: el.offsetHeight || el.offsetWidth * 1.5, frente, giro, duracion: 760, retraso: k * 190 })
          .then(() => {
            el.style.visibility = "";
            el.classList.add("bt-llega");
            el.addEventListener("animationend", () => el.classList.remove("bt-llega"), { once: true });
          });
      });
      nuevas.slice(4).forEach(i => { const el = document.querySelector(`#btMano [data-i="${i}"]`); if (el) el.classList.add("bt-llega"); });
    }

    // Cartas del rival: el dorso viaja del mazo a su contador de mano
    const robadasRival = R.mano.length - antes.manoRival;
    const mazoR = document.querySelector("#btRival .bt-pila") || document.querySelector("#btRival .bt-conteo strong:last-child");
    const manoR = document.querySelector("#btRival .bt-conteo strong:first-child");
    if (robadasRival > 0 && mazoR && manoR) {
      pulso(document.querySelector("#btRival .bt-conteo strong:last-child"));
      for (let k = 0; k < Math.min(robadasRival, 4); k++) {
        volar(mazoR, manoR, { ancho: 46, alto: 69, soloDorso: true, duracion: 640, retraso: k * 170 }).then(() => { if (k === 0) pulso(manoR); });
      }
    }
  }

  /* --- Combate en pantalla ---------------------------------------------------------
     Franja de combate entre los dos campos: una columna por atacante, con su bloqueador al otro lado. */
  function prepararCombate(idx) {
    // Los bloqueos sin confirmar pertenecen a una ventana; al cambiar de ventana se descartan
    const pid = est.pendiente && est.pendiente.tipo === "bloqueo" ? est.pendiente.id : 0;
    if (pid !== bloqueoPid) { bloqueoPid = pid; bloqueosTmp = {}; }
    // Atacantes preparados: solo mientras sea mi turno y la unidad pueda atacar
    atacantesSel.forEach(uid => { const h = M.buscar(est, uid); if (!h || !miTurnoDe(idx) || !M.unidadPuedeAtacar(est, h.u)) atacantesSel.delete(uid); });
    // Desafíos elegidos: solo valen para atacantes preparados y objetivos que sigan siendo válidos
    Object.keys(desafiosSel).forEach(k => {
      const h = M.buscar(est, Number(k));
      if (!h || !atacantesSel.has(Number(k)) || !M.objetivosDeDesafio(est, h.u).includes(desafiosSel[k])) delete desafiosSel[k];
    });
    // Un combate nuevo (el último guardado en el estado): se anima cómo salió
    const uc = est.ultimoCombate;
    if (uc && uc.id > combateVisto) {
      combateVisto = uc.id;
      if (!introVisible && !sinAnimaciones() && !document.hidden) {
        animCombate = { id: uc.id, datos: uc };
        setTimeout(() => { if (animCombate && animCombate.id === uc.id) { animCombate = null; if (est) pintarTablero(); } }, 2300);
      }
    }
  }

  const htmlSnap = s => htmlCarta(Object.assign({}, M.meta(est, s.cartaId), { id: s.cartaId, atq: s.atq, pv: s.pv, borrador: false, limite: null, forma: s.forma || 0 }), true, 0, null);

  function pintarCombate(idx) {
    const el = $("btCombate");
    const lado = dueno => (dueno === idx ? "abajo" : "arriba");   // mis unidades abajo, las del rival arriba
    const carril = (atk, arriba, abajo, extra = "", datos = "") => `<div class="bt-carril ${extra}" ${datos}><div class="bt-carril-celda arriba">${arriba}</div><div class="bt-carril-celda abajo">${abajo}</div></div>`;
    let html = "", clase = "bt-combate";
    if (animCombate) {
      // Cómo salió el combate: cada pareja se mide y se ve el daño
      const uc = animCombate.datos;
      html = uc.pares.map((par, k) => {
        const sideA = lado(par.a.dueno), sideB = par.b ? lado(par.b.dueno) : (sideA === "abajo" ? "arriba" : "abajo");
        const celdaA = `<div class="bt-snap atacante ${par.aMuere ? "cae" : ""}" data-fx-uid="${par.a.uid}" style="--k:${k}">${htmlSnap(par.a)}${par.dB > 0 ? `<b class="bt-dano">−${par.dB}</b>` : ""}</div>`;
        const celdaB = par.b
          ? `<div class="bt-snap bloqueador ${par.bMuere ? "cae" : ""}" data-fx-uid="${par.b.uid}" style="--k:${k}">${htmlSnap(par.b)}${par.dA > 0 ? `<b class="bt-dano">−${par.dA}</b>` : ""}</div>`
          : `<div class="bt-golpe-jugador" style="--k:${k}"><span>${par.jugador > 0 ? `−${par.jugador}` : "¡Golpe!"}</span><small>${esc(est.jugadores[uc.atacante === idx ? 1 - idx : idx].nombre)}</small></div>`;
        const arriba = sideA === "arriba" ? celdaA : celdaB, abajo = sideA === "abajo" ? celdaA : celdaB;
        return carril(null, arriba, abajo, "resolviendo", `data-sentido="${sideA}"`);
      }).join("");
      clase += " activo resolviendo";
    } else if (est.combate) {
      const c = est.combate;
      const defensor = bloqueoVigente(idx);
      html = c.atacantes.map(uid => {
        const h = M.buscar(est, uid);
        if (!h) return "";
        const sideA = lado(h.j);
        const celdaA = htmlUnidad(h.u, idx);
        const forzado = (c.forzados || {})[uid];
        const bUid = forzado !== undefined ? forzado : (defensor ? bloqueosTmp[uid] : undefined);
        const hb = bUid !== undefined ? M.buscar(est, bUid) : null;
        let celdaB;
        const posible = sel && sel.tipo === "bloqueador" && objetivosVigentes().some(o => o.u === uid);
        if (forzado !== undefined && hb) celdaB = `<div class="bt-forzado" title="Desafiado: tiene que bloquear a este atacante">${htmlUnidad(hb.u, idx)}<span class="bt-forzado-sello">Desafiado</span></div>`;
        else if (hb) celdaB = `<div class="bt-bloqueador-asignado" data-bloqueador-de="${uid}" title="Quitar este bloqueo">${htmlUnidad(hb.u, idx)}</div>`;
        else if (defensor) celdaB = `<div class="bt-bloqueo-hueco ${posible ? "posible" : ""}" data-bloquea="${uid}"><span>${posible ? "Bloquear aquí" : "Sin bloqueo"}</span></div>`;
        else celdaB = `<div class="bt-bloqueo-hueco vacio"><span>${est.pendiente && est.pendiente.tipo === "bloqueo" ? "Eligiendo bloqueo…" : ""}</span></div>`;
        const arriba = sideA === "arriba" ? celdaA : celdaB, abajo = sideA === "abajo" ? celdaA : celdaB;
        return carril(uid, arriba, abajo, "", `data-atk="${uid}"`);
      }).join("");
      if (defensor) {
        const nBloq = paresTmp().length;
        html += `<div class="bt-combate-pie"><button type="button" class="bt-confirmar" data-bloquear-ok>${nBloq ? `✔ Confirmar bloqueos (${nBloq})` : "✔ Sin bloquear"}</button>${nBloq ? `<button type="button" class="bt-no-bloquear" data-bloquear-no>No bloquear</button>` : ""}</div>`;
      }
      clase += " activo";
    } else if (atacantesSel.size && miTurnoDe(idx)) {
      html = [...atacantesSel].map(uid => {
        const h = M.buscar(est, uid);
        if (!h) return "";
        const dUid = desafiosSel[uid], hd = dUid !== undefined ? M.buscar(est, dUid) : null;
        const puedeDesafiar = M.objetivosDeDesafio(est, h.u).length > 0;
        const elegido = sel && sel.tipo === "desafio" && sel.uid === uid;
        const rival = hd ? `<div class="bt-forzado" data-quita-desafio="${uid}" title="Quitar el desafío">${htmlUnidad(hd.u, idx)}<span class="bt-forzado-sello">Desafiar</span></div>`
          : puedeDesafiar ? `<div class="bt-bloqueo-hueco desafiable ${elegido ? "elegido" : ""}" data-desafia="${uid}"><span>${elegido ? "Elige la unidad enemiga" : "Desafiar a…"}</span></div>`
          : `<div class="bt-bloqueo-hueco vacio"><span>Rival</span></div>`;
        return carril(uid, rival, `<div class="bt-previa" data-uid-previa="${uid}">${htmlUnidad(h.u, idx)}</div>`, "previa");
      }).join("");
      clase += " activo previa";
    }
    el.style.setProperty("--n", Math.max(1, (html.match(/class="bt-carril /g) || []).length));
    el.className = html ? clase : "bt-combate hidden";
    el.innerHTML = html;
  }

  function pintarTablero() {
    if (!est) return;
    if (arrastre && arrastre.activo) { arrastre.repintar = true; return; }
    const idx = indiceYo();
    const rival = 1 - idx;
    const J = est.jugadores[idx];
    const mesa = $("btMesa");
    prepararCombate(idx);

    mesa.dataset.turno = est.ganador !== null ? "fin" : reaccionaYo(idx) ? "reaccion" : miTurnoDe(idx) ? "mio" : "rival";

    // Los paneles de jugador no se vuelven a crear: se les quita la marca de objetivo de la vez anterior
    ["btRival", "btYo"].forEach(id => $(id).classList.remove("objetivo", "sobre"));
    $("btRival").innerHTML = htmlJugador(rival, true);
    $("btYo").innerHTML = htmlJugador(idx, false);
    animarOrbes();
    $("btRival").classList.toggle("activo", est.ganador === null && est.activo === rival);
    $("btYo").classList.toggle("activo", est.ganador === null && est.activo === idx);

    // Diez huecos por campo: se ve cuánto sitio queda
    // Cada unidad ocupa el hueco que se eligió al jugarla; los demás quedan vacíos en su sitio
    // Las que están en el combate salen del campo y se ven en la franja de combate
    const enCombate = new Set();
    if (est.combate) {
      est.combate.atacantes.forEach(uid => enCombate.add(uid));
      Object.values(est.combate.forzados || {}).forEach(uid => enCombate.add(uid));
      Object.values(bloqueosTmp).forEach(uid => { if (bloqueoVigente(idx)) enCombate.add(uid); });
    }
    Object.values(desafiosSel).forEach(uid => { if (miTurnoDe(idx) && !est.combate) enCombate.add(uid); });
    if (animCombate) animCombate.datos.pares.forEach(par => { enCombate.add(par.a.uid); if (par.b) enCombate.add(par.b.uid); });
    atacantesSel.forEach(uid => { if (miTurnoDe(idx) && !est.combate) enCombate.add(uid); });
    const htmlCampo = Jx => Array.from({ length: M.C.CAMPO_MAX }, (_, k) => {
      const u = Jx.campo.find(x => x.hueco === k);
      if (u && enCombate.has(u.uid)) return `<div class="bt-hueco en-combate" title="${esc(M.nombre(est, u))} está en combate"></div>`;
      return u ? htmlUnidad(u, idx) : `<div class="bt-hueco" data-hueco="${k}"></div>`;
    }).join("");
    $("btCampoRival").style.setProperty("--hmax", M.C.CAMPO_MAX);
    $("btCampoYo").style.setProperty("--hmax", M.C.CAMPO_MAX);
    $("btCampoRival").innerHTML = htmlCampo(est.jugadores[rival]);
    $("btCampoYo").innerHTML = htmlCampo(J);
    // Con una unidad de la mano elegida, los huecos libres de tu campo se ofrecen como destino
    const cartaElegida = sel && sel.tipo === "mano" ? J.mano[sel.i] : null;
    $("btCampoYo").classList.toggle("eligiendo", !!(cartaElegida && M.esUnidad(M.meta(est, cartaElegida)) && miTurnoDe(idx) && !est.pendiente));

    if (!sel && !arrastre) ocultarFlecha();
    pintarCentro(idx);
    pintarCombate(idx);
    aplicarBioma();

    const n = J.mano.length;
    const medio = (n - 1) / 2;
    $("btMano").innerHTML = J.mano.map((id, i) => {
      const m = M.meta(est, id);
      const coste = M.costeDe(est, idx, id);
      const esReaccion = M.esReaccion(est, id);
      const jugable = est.pendiente
        ? reaccionaYo(idx) && M.reaccionesPosibles(est, idx, est.pendiente.evento).includes(i)
        : miTurnoDe(idx) && coste <= J.energia && !esReaccion && !M.motivoVeto(est, idx, m);
      const vista = Object.assign({}, m, { id, coste, borrador: false, limite: null });
      const giro = ((i - medio) * Math.min(4, 22 / Math.max(n, 1))).toFixed(1);
      const baja = (Math.abs(i - medio) ** 2 * 1.4).toFixed(1);
      return `<div class="bt-carta ${jugable ? "jugable" : ""} ${esReaccion ? "es-reaccion" : ""} ${sel && sel.tipo === "mano" && sel.i === i ? "elegida" : ""}" data-i="${i}" style="--r:${giro}deg;--y:${baja}px">${esReaccion ? '<span class="bt-etiqueta">Reacción</span>' : ""}${htmlCarta(vista, true, 0, null)}</div>`;
    }).join("") || `<p class="bt-vacio">Sin cartas en la mano</p>`;
    animarRobos(idx);

    // Objetivos que se pueden elegir
    objetivosVigentes().forEach(o => {
      const el = o.u !== undefined ? document.querySelector(`[data-uid="${o.u}"]`) : document.querySelector(`[data-jugador="${o.j === idx ? "yo" : "rival"}"]`);
      if (el) el.classList.add("objetivo");
    });

    // Golpes: parpadeo de las unidades que perdieron vida
    est.jugadores.forEach(Jx => Jx.campo.forEach(u => {
      const antes = pvPrevios.get(u.uid);
      if (antes !== undefined && u.pv < antes) {
        const el = document.querySelector(`[data-uid="${u.uid}"]`);
        if (el) el.classList.add("golpe");
      }
      pvPrevios.set(u.uid, u.pv);
    }));
    reproducirFx();

    const turnoEl = $("btTurno");
    const reactor = est.pendiente ? est.jugadores[est.pendiente.reactor].nombre : "";
    turnoEl.textContent = est.ganador !== null ? "Partida terminada"
      : est.pendiente && est.pendiente.tipo === "bloqueo" ? (local() ? `${reactor} elige sus bloqueos` : reaccionaYo(idx) ? "Elige tus bloqueos" : `${reactor} elige sus bloqueos`)
      : est.pendiente ? (local() ? `${reactor} puede reaccionar` : reaccionaYo(idx) ? "Puedes reaccionar" : `Esperando la reacción de ${reactor}`)
      : local() ? `Turno de ${est.jugadores[est.activo].nombre}` : miTurno() ? "Es tu turno" : `Turno de ${est.jugadores[est.activo].nombre}`;
    turnoEl.className = `bt-turno ${miTurnoDe(idx) || reaccionaYo(idx) ? "mio" : ""}`;
    pintarVentana();

    $("btLog").innerHTML = est.log.slice(-40).map(l => `<li class="${l.startsWith("—") ? "turno" : ""}">${esc(l)}</li>`).join("");
    $("btLog").scrollTop = $("btLog").scrollHeight;
    pintarInspector();
    pintarFinal();
    est.jugadores.forEach((Jx, k) => {
      const n = Jx.cementerio.length;
      if (cemPrevio[k] !== undefined && n > cemPrevio[k]) pulso(document.querySelector(`[data-jugador="${k === idx ? "yo" : "rival"}"] .bt-cem`));
      cemPrevio[k] = n;
    });
    pintarCementerioVista();
    avisarMirada();
    anunciarMoneda();
    anunciarTurno(false);
    anunciarTerreno();
    anunciarVinculos();
  }

  /* Franja del centro: terreno actual, de quién es el turno y el botón de terminar turno */
  /* Botones de ataque: solo en tu turno, antes de haber atacado */
  function botonAtacar(idx, miTurnoAhora) {
    if (!miTurnoAhora || est.atacado === est.turno || est.combate) return "";
    const listas = est.jugadores[idx].campo.filter(u => M.unidadPuedeAtacar(est, u));
    if (!listas.length) return "";
    const n = atacantesSel.size;
    return `${listas.length > 1 && n < listas.length ? `<button type="button" class="bt-todas" data-atacar-todas title="Preparar a todas las unidades que pueden atacar">Todas</button>` : ""}
      <button type="button" class="bt-atacar ${n ? "activo" : ""}" data-atacar ${n ? "" : "disabled"}>⚔ Atacar${n ? ` (${n})` : ""}</button>`;
  }

  function pintarCentro(idx) {
    const T = est.terreno;
    const m = T ? M.meta(est, T.cartaId) : null;
    const terreno = T
      ? `<div class="bt-terreno-ficha carta-rareza-${esc(m.rareza)}" title="${esc(m.habilidad)}">
          <span class="bt-terreno-icono"></span>
          <div><strong>${esc(m.nombre)}</strong><small>${T.restantes === null ? "hasta que entre otro" : `${T.restantes} turno${T.restantes === 1 ? "" : "s"}`} · de ${esc(est.jugadores[T.dueno].nombre)}</small></div>
        </div>`
      : `<div class="bt-terreno-ficha vacia"><span class="bt-terreno-icono"></span><div><small>Sin terreno</small></div></div>`;
    const miTurnoAhora = miTurnoDe(idx);
    const cinta = est.ganador !== null ? "Fin de la partida"
      : est.pendiente ? (est.pendiente.tipo === "bloqueo" ? (reaccionaYo(idx) ? "¡Elige bloqueos!" : "Eligiendo bloqueos") : reaccionaYo(idx) ? "¡Reacciona!" : "Esperando respuesta")
      : local() ? `Turno de ${est.jugadores[est.activo].nombre}` : miTurnoAhora ? "Tu turno" : `Turno de ${est.jugadores[est.activo].nombre}`;
    $("btCentro").innerHTML = `${terreno}
      <div class="bt-cinta ${miTurnoAhora ? "mio" : ""}">${esc(cinta)}</div>
      <div class="bt-acciones">${botonAtacar(idx, miTurnoAhora)}
        <button type="button" id="btFin" class="bt-fin ${miTurnoAhora ? "activo" : ""}" ${miTurnoAhora ? "" : "disabled"}>Terminar turno</button>
      </div>`;
  }

  /* ----------------------------------------------------------- tableros y biomas */
  const TABLEROS = [
    { id: "terciopelo", nombre: "Terciopelo" },
    { id: "pano", nombre: "Paño verde" },
    { id: "taberna", nombre: "Mesa de taberna" },
    { id: "cripta", nombre: "Cripta" },
    { id: "bosque", nombre: "Claro del bosque" },
    { id: "cenizas", nombre: "Llanura de ceniza" },
    { id: "glaciar", nombre: "Glaciar" }
  ];
  // Cada terreno cambia el ambiente de todo el tablero (ver css/cartas-juego.css)
  const BIOMAS = {
    "puente-de-las-legiones": "puente", "los-huesos": "huesos", "glaciar-eterno": "hielo", "vado-ceniza": "ceniza",
    "desierto-de-cenizas": "desierto", "catedral-del-juramento": "catedral", "el-crater": "crater", "kigan": "puerto",
    "torre-del-silencio": "torre", "la-espesura": "espesura", "osario-de-la-frontera": "osario", "cueva-de-carne": "carne",
    "campamento-de-las-astas-caidas": "campamento", "fauces-grises": "fauces", "montana-del-eco-arcano": "eco", "pozo-de-la-eternidad": "pozo", "carronada": "carronada", "tormenta-de-zraith": "tormenta"
  };

  function aplicarTablero() {
    if (!TABLEROS.some(t => t.id === tablero)) tablero = "terciopelo";
    $("btMesa").dataset.tablero = tablero;
    $("btTablero").value = tablero;
  }

  let biomaActual = "";
  function aplicarBioma() {
    const el = $("btBioma");
    const T = est && est.terreno;
    const nuevo = T ? (BIOMAS[T.cartaId] || "generico") : "";
    if (nuevo === biomaActual) return;
    biomaActual = nuevo;
    // Se desvanece el ambiente anterior y entra el nuevo
    el.classList.remove("on");
    setTimeout(() => {
      if (biomaActual !== nuevo) return;
      el.dataset.b = nuevo;
      if (nuevo) { void el.offsetWidth; el.classList.add("on"); }
    }, nuevo && el.dataset.b ? 450 : 0);
  }

  function mostrarBanner(titulo, subtitulo, clase, ms) {
    const b = $("btBanner");
    b.className = `bt-banner ${clase || ""}`;
    b.innerHTML = `<strong>${esc(titulo)}</strong>${subtitulo ? `<span>${esc(subtitulo)}</span>` : ""}`;
    void b.offsetWidth;
    b.classList.add("visible");
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => b.classList.remove("visible"), ms || 1900);
  }

  /* Cartel grande cuando cambia el turno */
  function anunciarTurno(forzar) {
    if (!est || introVisible || est.ganador !== null) return;
    if (!forzar && est.turno === ultimoTurno) return;
    const primera = ultimoTurno === 0;
    ultimoTurno = est.turno;
    if (primera && !forzar) return;
    const idx = indiceYo();
    const mio = est.activo === idx || local();
    mostrarBanner(local() ? `Turno de ${est.jugadores[est.activo].nombre}` : mio ? "Tu turno" : `Turno de ${est.jugadores[est.activo].nombre}`,
      `Turno ${est.turno}`, local() ? "mio" : mio ? "mio" : "rival");
  }

  /* Aviso breve cuando se activa un vínculo, un lazo o una rivalidad (el motor deja los avisos en est.vincAvisos).
     Aparece y se va solo; si se activan varios a la vez, salen uno tras otro. Un toque lo cierra antes. */
  function anunciarVinculos() {
    if (!est) return;
    const seq = est.vincSeq || 0;
    if (vincVisto === null || seq < vincVisto) { vincVisto = seq; return; }   // partida recién abierta o nueva: no hay nada que contar
    if (seq === vincVisto) return;
    const nuevos = (est.vincAvisos || []).filter(a => a.seq > vincVisto);
    vincVisto = seq;
    if (introVisible) return;
    colaVinc.push(...nuevos);
    if (colaVinc.length > 5) colaVinc.splice(0, colaVinc.length - 5);
    if (!vincMostrando) siguienteVinculo();
  }

  function siguienteVinculo() {
    const a = colaVinc.shift();
    const el = $("btVinculo");
    if (!a) { vincMostrando = false; return; }
    vincMostrando = true;
    el.className = `bt-vinculo-modal ${a.tipo}`;
    el.innerHTML = `<small>${esc(a.titulo)}${a.completo ? " completo" : ""}</small><strong>${esc(a.nombre)}</strong>
      <em>${esc(a.cartas)}</em>${a.texto ? `<p>${esc(a.texto)}</p>` : ""}${a.efecto && a.tipo !== "rivalidad" ? `<p class="efecto">${esc(a.efecto[0].toUpperCase() + a.efecto.slice(1))}.</p>` : ""}`;
    void el.offsetWidth;
    el.classList.add("entra");
    const ms = Math.min(5200, 2600 + (a.texto || "").length * 12);
    const cerrar = () => {
      clearTimeout(vincTimer);
      el.removeEventListener("click", cerrar);
      el.classList.remove("entra");
      el.classList.add("sale");
      setTimeout(() => { el.classList.remove("sale"); siguienteVinculo(); }, 260);
    };
    el.addEventListener("click", cerrar);
    vincTimer = setTimeout(cerrar, ms);
  }

  /* Cartel cuando entra un terreno nuevo (o se va) */
  function anunciarTerreno() {
    const T = est.terreno;
    const clave = T ? `${T.cartaId}:${T.desde}` : "";
    if (clave === ultimoTerreno) return;
    const habiaAntes = ultimoTerreno !== "";
    ultimoTerreno = clave;
    if (introVisible) return;
    if (T) {
      const m = M.meta(est, T.cartaId);
      mostrarBanner(m.nombre, m.habilidad, "terreno", 3200);
    } else if (habiaAntes) {
      mostrarBanner("El terreno se desvanece", "", "terreno", 1600);
    }
  }

  /* Presentación de la partida: los dos nombres, el sorteo y quién empieza */
  function mostrarIntro() {
    const el = $("btIntro");
    const a = indiceYo(), b = 1 - a;
    const JA = est.jugadores[a], JB = est.jugadores[b];
    const empieza = est.jugadores[primeroDeLaPartida].nombre;
    introVisible = true;
    el.innerHTML = `<div class="bt-intro-caja">
        <div class="bt-intro-j izq"><small>${local() ? "Jugador 1" : "Tú"}</small><strong>${esc(JA.nombre)}</strong></div>
        <div class="bt-intro-vs">VS</div>
        <div class="bt-intro-j der"><small>${local() ? "Jugador 2" : "Rival"}</small><strong>${esc(JB.nombre)}</strong></div>
        <div class="bt-intro-moneda"><i></i></div>
        <p class="bt-intro-primero">Empieza <strong>${esc(empieza)}</strong></p>
        <small class="bt-intro-skip">Toca para empezar</small>
      </div>`;
    el.className = "bt-intro";
    const cerrar = () => {
      if (!introVisible) return;
      introVisible = false;
      el.classList.add("salir");
      setTimeout(() => { el.classList.add("hidden"); el.classList.remove("salir"); }, 500);
      anunciarTurno(true);
    };
    el.onclick = cerrar;
    setTimeout(cerrar, 4200);
  }

  /* ----------------------------------------------------------------- flechas */
  function posicionEnMesa(el) {
    const r = el.getBoundingClientRect(), m = $("btMesa").getBoundingClientRect();
    return { x: r.left + r.width / 2 - m.left, y: r.top + r.height / 2 - m.top };
  }

  function dibujarFlecha(a, b, valida) {
    const svg = $("btFlecha");
    const dx = b.x - a.x, dy = b.y - a.y;
    const cx = (a.x + b.x) / 2 - dy * 0.12, cy = (a.y + b.y) / 2 + dx * 0.12 - Math.min(90, Math.hypot(dx, dy) * 0.25);
    // La punta se orienta con la tangente de la curva y el trazo termina donde empieza su base
    let tx = b.x - cx, ty = b.y - cy;
    const tl = Math.hypot(tx, ty) || 1;
    tx /= tl; ty /= tl;
    const escala = valida ? 1.2 : 1;
    const d = `M${a.x},${a.y} Q${cx},${cy} ${b.x - tx * 22 * escala},${b.y - ty * 22 * escala}`;
    ["btFlechaSombra", "btFlechaTrazo", "btFlechaBrillo"].forEach(id => $(id).setAttribute("d", d));
    $("btFlechaPunta").setAttribute("transform", `translate(${b.x},${b.y}) rotate(${(Math.atan2(ty, tx) * 180 / Math.PI).toFixed(1)}) scale(${escala})`);
    $("btFlechaOrigen").setAttribute("transform", `translate(${a.x},${a.y})`);
    $("btFlechaDiana").setAttribute("transform", `translate(${b.x},${b.y})`);
    svg.classList.add("visible");
    svg.classList.toggle("valida", !!valida);
  }
  const ocultarFlecha = () => $("btFlecha").classList.remove("visible", "valida");

  /* Panel de la reacción en el aire: a quien le toca decidir le ofrece sus cartas; al otro le avisa de que espera */
  function pintarVentana() {
    const el = $("btVentana");
    const p = est && est.ganador === null ? est.pendiente : null;
    if (!p) { el.classList.add("hidden"); ventana = { id: 0, desde: 0, enviado: false }; return; }
    if (ventana.id !== p.id) ventana = { id: p.id, desde: Date.now(), enviado: false };
    const idx = indiceYo();
    const quien = est.jugadores[p.actor].nombre;
    const nombresAtacantes = () => (est.combate ? est.combate.atacantes : []).map(uid => { const h = M.buscar(est, uid); return h ? M.nombre(est, h.u) : null; }).filter(Boolean).join(", ") || "sus unidades";
    const textoDesafios = () => Object.entries(est.combate ? est.combate.desafios || {} : {}).map(([a, d]) => { const ha = M.buscar(est, Number(a)), hd = M.buscar(est, d); return ha && hd ? ` ${M.nombre(est, ha.u)} desafía a ${M.nombre(est, hd.u)}.` : ""; }).join("");
    const que = p.tipo === "ataque" ? `${quien} ataca con ${nombresAtacantes()}.${textoDesafios()}`
      : p.tipo === "bloqueo" ? `${quien} ataca con ${nombresAtacantes()}.${textoDesafios()}`
      : `${quien} juega ${M.meta(est, p.datos.id).nombre}.`;
    const cuenta = local() ? "" : `<span id="btCuenta" class="bt-cuenta"></span>`;
    if (p.tipo === "bloqueo") {
      if (reaccionaYo(idx)) {
        el.innerHTML = `<p><strong>${esc(que)}</strong></p>
          <p class="bt-nota">Elige una unidad tuya y luego el atacante al que bloquea (o arrástrala hasta él). Cada atacante recibe un solo bloqueador. Confirma con el botón dorado de la franja de combate.${cuenta ? ` ${cuenta}` : ""}</p>`;
      } else {
        el.innerHTML = `<p><strong>${esc(que)}</strong></p><p class="bt-nota">${esc(est.jugadores[p.reactor].nombre)} está eligiendo sus bloqueos... ${cuenta}</p>`;
      }
      el.classList.remove("hidden");
      actualizarCuenta();
      return;
    }
    if (reaccionaYo(idx)) {
      const vistas = new Set();
      const botones = M.reaccionesPosibles(est, idx, p.evento).filter(i => {
        // Una sola opción por carta distinta, aunque haya copias en la mano
        const id = est.jugadores[idx].mano[i];
        if (vistas.has(id)) return false;
        vistas.add(id);
        return true;
      }).map(i => {
        const id = est.jugadores[idx].mano[i];
        const pide = M.requisitoDeReaccion(est, idx, id);
        return `<button type="button" class="cartas-boton cartas-boton-principal" data-reaccionar="${i}">Reaccionar con ${esc(M.meta(est, id).nombre)} (${M.costeDe(est, idx, id)})${pide ? " · elige un atacante" : ""}</button>`;
      }).join("");
      el.innerHTML = `<p><strong>${esc(que)}</strong></p><div class="bt-ventana-botones">${botones}<button type="button" class="cartas-boton" data-pasar>Dejar pasar</button>${cuenta}</div>`;
    } else {
      el.innerHTML = `<p><strong>${esc(que)}</strong></p><p class="bt-nota">Esperando la reacción de ${esc(est.jugadores[p.reactor].nombre)} pi pu pi pu ${cuenta}</p>`;
    }
    el.classList.remove("hidden");
    actualizarCuenta();
  }

  /* Cuenta atrás de la reacción. Al acabar, el rival pasa solo; si no responde, quien actuó sigue sin esperarlo. */
  function actualizarCuenta() {
    if (!est || !est.pendiente || local() || est.ganador !== null) return;
    const p = est.pendiente;
    if (ventana.id !== p.id) return;
    const soyReactor = est.pendiente.reactor === yo;
    const bloqueo = p.tipo === "bloqueo";
    const limite = soyReactor ? (bloqueo ? ESPERA_BLOQUEO : ESPERA_REACCION) : (bloqueo ? ESPERA_BLOQUEO + 4000 : ESPERA_ACTOR);
    const falta = Math.max(0, Math.ceil((limite - (Date.now() - ventana.desde)) / 1000));
    const el = $("btCuenta");
    if (el) el.textContent = `${falta} s`;
    if (falta === 0 && !ventana.enviado) {
      ventana.enviado = true;
      // Al acabarse el tiempo se manda lo que ya estaba elegido (los bloqueos a medias no se pierden)
      enviar(soyReactor ? (bloqueo ? { t: "bloquear", b: paresTmp() } : { t: "pasar" }) : { t: "pasar", forzar: true });
    }
  }
  setInterval(actualizarCuenta, 500);

  function pintarInspector() {
    const el = $("btInspector");
    const idx = indiceYo();
    let c = null, extra = "";
    if (sel && sel.tipo === "mano") {
      const id = est.jugadores[idx].mano[sel.i];
      if (id) {
        const m = M.meta(est, id);
        c = Object.assign({}, m, { id, coste: M.costeDe(est, idx, id), borrador: false, limite: null });
        const req = M.requisitoDeJugada(est, idx, id);
        const energia = est.jugadores[idx].energia;
        if (M.esReaccion(est, id)) {
          if (reaccionaYo(idx) && M.reaccionesPosibles(est, idx, est.pendiente.evento).includes(sel.i)) extra = `<button type="button" class="cartas-boton cartas-boton-principal" data-reaccionar="${sel.i}">Reaccionar (${c.coste})</button>`;
          else if (reaccionaYo(idx)) extra = `<p class="bt-nota">No encaja con lo que está pasando, o no te alcanza la energía.</p>`;
          else extra = `<p class="bt-nota">Se juega como respuesta en el turno del rival, con la energía que te sobre.</p>`;
        }
        else if (!miTurnoDe(idx)) extra = `<p class="bt-nota">Espera tu turno.</p>`;
        else if (c.coste > energia) extra = `<p class="bt-nota">Te faltan ${c.coste - energia} de energía.</p>`;
        else if (req && req.validos.length) extra = `<p class="bt-nota">Elige un objetivo resaltado en el tablero.</p>`;
        else if (req && !req.opcional) extra = `<p class="bt-nota">No hay objetivos válidos para esta carta.</p>`;
        else extra = `<button type="button" class="cartas-boton cartas-boton-principal" data-jugar>Jugar (${c.coste})</button>`;
      }
    } else if (sel && (sel.tipo === "unidad" || sel.tipo === "ver" || sel.tipo === "bloqueador" || sel.tipo === "desafio")) {
      const hit = M.buscar(est, sel.uid);
      if (hit) {
        c = vistaUnidad(hit.u);
        const jug = hit.j === idx;
        if (sel.tipo === "bloqueador") extra = `<p class="bt-nota">Elige el atacante al que bloquea.</p>`;
        else if (sel.tipo === "desafio") extra = `<p class="bt-nota">Elige la unidad enemiga resaltada que tendrá que bloquearla.</p>`;
        else if (jug && miTurnoDe(idx)) {
          if (est.atacado === est.turno) extra = `<p class="bt-nota">Ya atacaste este turno.</p>`;
          else extra = M.unidadPuedeAtacar(est, hit.u)
            ? `<p class="bt-nota">${atacantesSel.has(hit.u.uid) ? "Está preparada para atacar. Pulsa «Atacar» o elige más unidades." : "Haz clic para prepararla como atacante, o arrástrala hasta el rival para atacar ya."}</p>`
            : `<p class="bt-nota">Esta unidad no puede atacar ahora.</p>`;
        }
        extra += `<p class="bt-nota">Vida ${hit.u.pv}/${hit.u.pvMax} · Ataque ${c.atq}</p>`;
        extra += palabrasDe(hit.u).map(k => `<p class="bt-nota kw kw-${k}"><b>${ICONOS[k] || ""}${infoPalabra(k).nombre}.</b> ${infoPalabra(k).texto}</p>`).join("");
        extra += M.vinculosActivos(est, hit.u).map(v => `<p class="bt-nota bt-vinculo ${v.tipo === "rivalidad" ? "rivalidad" : ""}"><b>${v.tipo === "rivalidad" ? "Rivalidad" : v.tipo === "lazo" ? "Lazo" : "Vínculo"}: ${esc(v.nombre)}.</b> ${esc(v.texto)}${v.completo ? " <em>¡Completo!</em>" : ""}</p>`).join("");
      }
    }
    if (!c) { el.innerHTML = `<p class="bt-nota">Pasa el ratón o elige una carta o unidad para verla aquí.</p>`; return; }
    el.innerHTML = `<div class="bt-inspector-carta">${htmlCarta(c, true, 0, null, { completa: true })}</div>
      <div class="bt-inspector-texto"><h3>${esc(c.nombre)}</h3><p class="carta-meta">${esc(c.tipo)} · ${esc((window.CARTAS_RAREZAS[c.rareza] || {}).nombre || c.rareza)}</p>${c.habilidad ? `<p>${esc(c.habilidad)}</p>` : ""}${extra}</div>`;
  }

  function pintarFinal() {
    const el = $("btFinal");
    if (est.ganador === null) { el.classList.add("hidden"); return; }
    if (window.MusicaPaginas) MusicaPaginas.partida(false);
    let texto;
    if (est.ganador === "empate") texto = "Empate";
    else if (local()) texto = `Gana ${est.jugadores[est.ganador].nombre}`;
    else texto = est.ganador === yo ? "¡Ganaste!" : "Perdiste";
    const motivo = est.motivo === "rendicion" ? "Por rendición." : "";
    el.innerHTML = `<h2>${esc(texto)}</h2><p>${motivo}</p><button type="button" class="cartas-boton cartas-boton-principal" id="btVolver2">Volver al lobby</button>`;
    el.classList.remove("hidden");
  }

  /* Moneda de la suerte: la moneda sube, gira en el aire y cae de cara o de cruz (est.moneda lo deja anotado el efecto) */
  let monedaMostrada = 0;
  function anunciarMoneda() {
    const m = est.moneda;
    if (!m || m.turno !== est.turno || m.n === monedaMostrada) return;
    monedaMostrada = m.n;
    if (introVisible) return;
    const quien = local() ? est.jugadores[m.j].nombre : (m.j === indiceYo() ? "Lanzas la moneda" : `${est.jugadores[m.j].nombre} lanza la moneda`);
    if (sinAnimaciones()) { mostrarBanner(m.cara ? "Cara" : "Cruz", m.texto, "terreno", 2200); return; }
    const raiz = $("btBanner").parentNode;
    const viejo = raiz.querySelector(".bt-moneda");
    if (viejo) viejo.remove();
    const el = document.createElement("div");
    el.className = `bt-moneda ${m.cara ? "cara" : "cruz"}`;
    el.setAttribute("role", "status");
    el.innerHTML = `<div class="bt-moneda-vuelo"><div class="bt-moneda-disco">
        <div class="bt-moneda-lado cara"><span>☀</span></div><div class="bt-moneda-lado cruz"><span>♛</span></div>
      </div></div><div class="bt-moneda-sombra"></div>
      <div class="bt-moneda-texto"><small>${esc(quien)}</small><strong>${m.cara ? "Cara" : "Cruz"}</strong><span>${esc(m.texto)}</span></div>`;
    raiz.appendChild(el);
    setTimeout(() => el.remove(), 4300);
  }

  /* El Cuervo del augurio deja ver la carta superior, solo a su dueño */
  function avisarMirada() {
    const m = est.mirada;
    if (!m || m.turno !== est.turno || m.j !== indiceYo()) return;
    const clave = `${m.turno}-${m.carta || (m.cartas || []).join("+")}-${m.j}`;
    if (clave === mostradaMirada) return;
    mostradaMirada = clave;
    if (m.cartas) toast(`Lectura: ${m.cartas.map(id => M.meta(est, id).nombre).join(", ")}. Robas ${M.meta(est, m.elegida).nombre}.`);
    else if (m.carta) {
      // La carta superior del mazo se levanta, se da vuelta y queda a la vista hasta que se robe
      reveladoPila = { carta: m.carta, largo: est.jugadores[m.j].mazo.length };
      const vieja = document.querySelector("#btYo .bt-pila");
      if (vieja) vieja.outerHTML = htmlPila(est.jugadores[m.j], m.j, false);
      animarRevelado();
    } else toast("Tu mazo está vacío.");
  }

  function animarRevelado() {
    if (sinAnimaciones()) return;
    const tope = document.querySelector("#btYo .bt-pila-tope");
    if (!tope) return;
    const giro = tope.querySelector(".bt-pila-giro");
    const opts = { duration: 2600, easing: "cubic-bezier(.2,.8,.25,1)" };
    const arriba = "translateY(-96px) scale(3.1)";
    tope.animate([{ transform: "translateY(0) scale(1)" }, { transform: arriba, offset: .3 }, { transform: arriba, offset: .82 }, { transform: "translateY(0) scale(1)" }], opts);
    giro.animate([{ transform: "rotateY(0deg)" }, { transform: "rotateY(180deg)", offset: .34 }, { transform: "rotateY(180deg)" }], Object.assign({ fill: "none" }, opts));
  }

  /* --------------------------------------------------------- arrastrar y soltar */
  /* Se arrastra una carta de la mano hacia el tablero (o hacia su objetivo), o una unidad hacia lo que quiere atacar. */
  function destinosDe(a) {
    const idx = indiceYo();
    if (a.tipo === "mano") {
      const id = est.jugadores[idx].mano[a.i];
      if (!id) return null;
      if (M.esReaccion(est, id)) {
        const req = M.requisitoDeReaccion(est, idx, id);
        return req && req.validos.length ? { zona: null, objetivos: req.validos, pideObjetivo: true } : { zona: "mesa", objetivos: [] };
      }
      const req = M.requisitoDeJugada(est, idx, id);
      if (req && req.validos.length) return { zona: "campo", objetivos: req.validos, pideObjetivo: true };
      return { zona: "campo", objetivos: [] };
    }
    const hit = M.buscar(est, a.uid);
    if (!hit) return null;
    // Bloquear: se arrastra una unidad tuya hasta el atacante al que bloquea
    if (a.tipo === "bloqueador") {
      if (!bloqueoVigente(idx) || hit.j !== idx) return null;
      const validos = atacantesQuePuedeBloquear(hit.u).map(u => ({ u }));
      return validos.length ? { zona: null, objetivos: validos, pideObjetivo: true } : null;
    }
    // Atacar: se arrastra una unidad lista hasta el lado del rival (ataca ya) o hasta una unidad enemiga a la que desafía
    if (!miTurnoDe(idx) || hit.j !== idx || !M.unidadPuedeAtacar(est, hit.u)) return null;
    return { zona: "ataque", objetivos: M.objetivosDeDesafio(est, hit.u).map(u => ({ u })), flecha: true };
  }

  /* Declara el ataque con las unidades preparadas y, si se arrastró una, también esa (con su desafío, si lo hay) */
  function declararAtaque(uidExtra, desafio) {
    const idx = indiceYo();
    if (!miTurnoDe(idx)) return;
    const unidades = new Set(atacantesSel);
    if (uidExtra !== undefined) unidades.add(uidExtra);
    if (!unidades.size) return;
    const d = Object.assign({}, desafiosSel);
    if (desafio !== undefined) d[uidExtra] = desafio;
    const u = [...unidades];
    atacantesSel.clear(); desafiosSel = {}; sel = null;
    enviar(Object.keys(d).length ? { t: "atacar", u, d } : { t: "atacar", u });
  }

  function elementoDeObjetivo(o) {
    const idx = indiceYo();
    return o.u !== undefined ? document.querySelector(`[data-uid="${o.u}"]`) : document.querySelector(`[data-jugador="${o.j === idx ? "yo" : "rival"}"]`);
  }

  function iniciarArrastre() {
    const a = arrastre;
    a.destinos = destinosDe(a);
    if (!a.destinos) { arrastre = null; return; }
    sel = a.tipo === "mano" ? { tipo: "mano", i: a.i } : { tipo: a.tipo, uid: a.uid };
    pintarTablero();           // marca los objetivos posibles
    a.activo = true;
    document.body.classList.add("bt-arrastrando");
    if (a.tipo === "mano") {
      const idx = indiceYo();
      const id = est.jugadores[idx].mano[a.i];
      const m = M.meta(est, id);
      const vista = Object.assign({}, m, { id, coste: M.costeDe(est, idx, id), borrador: false, limite: null });
      const f = document.createElement("div");
      f.className = "bt-fantasma";
      f.innerHTML = htmlCarta(vista, true, 0, null);
      document.body.appendChild(f);
      a.fantasma = f;
      const original = document.querySelector(`.bt-carta[data-i="${a.i}"]`);
      if (original) original.classList.add("arrastrando");
      a.origen = original ? posicionEnMesa(original) : null;
    } else {
      const original = document.querySelector(`.bt-unidad[data-uid="${a.uid}"]`);
      a.origen = original ? posicionEnMesa(original) : null;
    }
    // Zonas donde se puede soltar
    if (a.destinos.zona === "campo") { $("btCampoYo").classList.add("zona-soltar"); $("btCentro").classList.add("zona-soltar"); }
    if (a.destinos.zona === "ataque") { $("btCampoRival").classList.add("zona-soltar"); $("btCentro").classList.add("zona-soltar"); $("btRival").classList.add("objetivo"); }
    if (a.destinos.zona === "mesa") $("btMesa").classList.add("zona-soltar");
  }

  /* El hueco libre de tu campo más cercano en horizontal (para soltar una carta entre dos huecos) */
  function huecoCercano(x) {
    let mejor, dist = Infinity;
    document.querySelectorAll("#btCampoYo .bt-hueco").forEach(h => {
      const r = h.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - x);
      if (d < dist) { dist = d; mejor = Number(h.dataset.hueco); }
    });
    return mejor;
  }

  /* Acción de jugar una carta, con el hueco elegido si es una unidad */
  function accionJugar(i, o, hueco) {
    const id = est.jugadores[indiceYo()].mano[i];
    if (id && M.esReaccion(est, id)) { const r = { t: "reaccionar", i }; if (o) r.o = o; return r; }
    const a = { t: "jugar", i };
    if (o) a.o = o;
    const h = hueco !== undefined ? hueco : sel && sel.tipo === "mano" && sel.i === i ? sel.hueco : undefined;
    if (h !== undefined && id && M.esUnidad(M.meta(est, id))) a.h = h;
    return a;
  }

  /* ¿Sobre qué cosa válida está el puntero? { objetivo } o { zona } o null */
  function destinoBajo(a, x, y) {
    const el = document.elementFromPoint(x, y);
    if (!el) return null;
    const unidad = el.closest("[data-uid]"), jugador = el.closest("[data-jugador]");
    const idx = indiceYo();
    const carrilEl = el.closest("[data-atk]");
    for (const o of a.destinos.objetivos) {
      if (o.u !== undefined && unidad && Number(unidad.dataset.uid) === o.u) return { objetivo: o, el: unidad };
      if (o.u !== undefined && carrilEl && Number(carrilEl.dataset.atk) === o.u) return { objetivo: o, el: carrilEl };
      if (o.j !== undefined && jugador && (jugador.dataset.jugador === "yo" ? idx : 1 - idx) === o.j) return { objetivo: o, el: jugador };
    }
    if (a.destinos.zona === "campo") {
      const hz = el.closest("#btCampoYo .bt-hueco");
      if (hz) return { zona: true, hueco: Number(hz.dataset.hueco), el: hz };
      if (el.closest("#btCampoYo, #btCentro")) return { zona: true, hueco: huecoCercano(x), el: $("btCampoYo") };
    }
    if (a.destinos.zona === "mesa" && el.closest("#btMesa")) return { zona: true, el: $("btMesa") };
    if (a.destinos.zona === "ataque" && el.closest("#btCampoRival, #btRival, #btCentro, #btCombate")) return { zona: true, el: $("btCampoRival") };
    return null;
  }

  function moverArrastre(ev) {
    const a = arrastre;
    if (a.fantasma) a.fantasma.style.transform = `translate(${ev.clientX}px, ${ev.clientY}px) translate(-50%, -60%) rotate(-4deg)`;
    const mesa = $("btMesa").getBoundingClientRect();
    const dest = destinoBajo(a, ev.clientX, ev.clientY);
    document.querySelectorAll(".sobre").forEach(e => e.classList.remove("sobre"));
    if (dest) dest.el.classList.add("sobre");
    // Flecha: desde el origen hasta el puntero (o hasta el objetivo si está encima)
    if (a.origen && (a.destinos.pideObjetivo || a.destinos.flecha)) {
      const hasta = dest && dest.objetivo ? posicionEnMesa(dest.el) : { x: ev.clientX - mesa.left, y: ev.clientY - mesa.top };
      dibujarFlecha(a.origen, hasta, !!dest);
    }
  }

  function terminarArrastre(a, ev) {
    const dest = destinoBajo(a, ev.clientX, ev.clientY);
    if (a.fantasma) a.fantasma.remove();
    document.body.classList.remove("bt-arrastrando");
    document.querySelectorAll(".sobre, .zona-soltar, .arrastrando").forEach(e => e.classList.remove("sobre", "zona-soltar", "arrastrando"));
    $("btRival").classList.remove("objetivo");
    ocultarFlecha();
    if (dest && dest.objetivo) {
      const o = dest.objetivo;
      if (a.tipo === "mano") enviar(accionJugar(a.i, o));
      else if (a.tipo === "bloqueador") asignarBloqueo(a.uid, o.u);
      else declararAtaque(a.uid, o.u);
      return;
    }
    if (dest && dest.zona) {
      if (a.destinos.zona === "ataque") { declararAtaque(a.uid); return; }
      if (a.destinos.zona === "mesa") { enviar({ t: "reaccionar", i: a.i }); return; }
      if (a.destinos.pideObjetivo) { if (sel && dest.hueco !== undefined) sel.hueco = dest.hueco; pintarTablero(); toast("Ahora elige el objetivo."); return; }  // la carta queda elegida
      enviar(accionJugar(a.i, null, dest.hueco));
      return;
    }
    sel = null;
    pintarTablero();
  }

  function cancelarArrastre() {
    if (!arrastre) return;
    const a = arrastre;
    arrastre = null;
    if (a.activo) {
      if (a.fantasma) a.fantasma.remove();
      document.body.classList.remove("bt-arrastrando");
      document.querySelectorAll(".sobre, .zona-soltar, .arrastrando").forEach(e => e.classList.remove("sobre", "zona-soltar", "arrastrando"));
      ocultarFlecha();
      sel = null;
      pintarTablero();
    }
  }

  $("btMesa").addEventListener("pointerdown", ev => {
    if (ev.button !== 0 || !est) return;
    const carta = ev.target.closest(".bt-carta.jugable");
    const unidad = ev.target.closest(".bt-unidad.lista:not(.en-ataque), .bt-unidad.puede-bloquear");
    if (!carta && !unidad) return;
    arrastre = {
      tipo: carta ? "mano" : unidad.classList.contains("puede-bloquear") ? "bloqueador" : "unidad", i: carta ? Number(carta.dataset.i) : null, uid: unidad ? Number(unidad.dataset.uid) : null,
      x0: ev.clientX, y0: ev.clientY, activo: false
    };
  });
  document.addEventListener("pointermove", ev => {
    if (!arrastre) return;
    if (!arrastre.activo) {
      if (Math.hypot(ev.clientX - arrastre.x0, ev.clientY - arrastre.y0) < 8) return;
      iniciarArrastre();
      if (!arrastre) return;
    }
    moverArrastre(ev);
    ev.preventDefault();
  });
  document.addEventListener("pointerup", ev => {
    if (!arrastre) return;
    const a = arrastre;
    arrastre = null;
    if (!a.activo) return;                       // fue un clic normal
    ignorarClic = true;
    setTimeout(() => { ignorarClic = false; }, 120);
    a.activo = false;
    terminarArrastre(a, ev);
  });
  document.addEventListener("pointercancel", cancelarArrastre);

  /* Con una carta o una unidad elegida, la flecha sigue al ratón y se marca el objetivo */
  $("btMesa").addEventListener("mousemove", ev => {
    if (!est || arrastre || !sel) return;
    const objetivos = objetivosVigentes();
    if (!objetivos.length) { ocultarFlecha(); return; }
    const origen = sel.tipo === "mano" ? document.querySelector(`.bt-carta[data-i="${sel.i}"]`) : document.querySelector(`.bt-unidad[data-uid="${sel.uid}"]`);
    if (!origen) { ocultarFlecha(); return; }
    const mesa = $("btMesa").getBoundingClientRect();
    const el = ev.target.closest("[data-uid], [data-jugador]");
    let valido = null;
    if (el) {
      const idx = indiceYo();
      valido = objetivos.find(o => (o.u !== undefined && el.dataset.uid && Number(el.dataset.uid) === o.u) || (o.j !== undefined && el.dataset.jugador && (el.dataset.jugador === "yo" ? idx : 1 - idx) === o.j));
    }
    dibujarFlecha(posicionEnMesa(origen), valido ? posicionEnMesa(el) : { x: ev.clientX - mesa.left, y: ev.clientY - mesa.top }, !!valido);
  });
  $("btMesa").addEventListener("mouseleave", () => { if (!arrastre) ocultarFlecha(); });

  $("btTablero").innerHTML = TABLEROS.map(t => `<option value="${t.id}">${t.nombre}</option>`).join("");
  $("btTablero").addEventListener("change", () => {
    tablero = $("btTablero").value;
    try { localStorage.setItem("cartasTablero", tablero); } catch (e) { /* sin almacenamiento */ }
    aplicarTablero();
  });

  /* ---------------------------------------------------------------- eventos */
  function alClicTablero(ev) {
    if (!est) return;
    if (ignorarClic) return;
    const idx = indiceYo();
    const cem = ev.target.closest("[data-cementerio]");
    if (cem) { cementerioVista = cementerioVista === cem.dataset.cementerio ? null : cem.dataset.cementerio; pintarCementerioVista(); return; }
    if (cementerioVista && (ev.target.closest("[data-cementerio-cerrar]") || ev.target.id === "btCementerioVista")) { cementerioVista = null; pintarCementerioVista(); return; }
    if (ev.target.closest("#btFin")) { if (miTurnoDe(idx)) { atacantesSel.clear(); desafiosSel = {}; enviar({ t: "fin" }); } return; }
    // Ataque: se preparan las unidades y se declara todo junto
    if (ev.target.closest("[data-atacar-todas]")) {
      if (miTurnoDe(idx)) { est.jugadores[idx].campo.forEach(u => { if (M.unidadPuedeAtacar(est, u)) atacantesSel.add(u.uid); }); pintarTablero(); }
      return;
    }
    if (ev.target.closest("[data-atacar]")) { declararAtaque(); return; }
    // Desafíos al preparar el ataque: elegir al atacante, y luego la unidad enemiga
    const ranuraDesafio = ev.target.closest("[data-desafia]");
    if (ranuraDesafio && miTurnoDe(idx)) {
      const uid = Number(ranuraDesafio.dataset.desafia);
      sel = sel && sel.tipo === "desafio" && sel.uid === uid ? null : { tipo: "desafio", uid };
      pintarTablero();
      return;
    }
    const quitar = ev.target.closest("[data-quita-desafio]");
    if (quitar) { delete desafiosSel[quitar.dataset.quitaDesafio]; sel = null; pintarTablero(); return; }
    // Bloqueo: confirmar lo elegido, o no bloquear
    if (ev.target.closest("[data-bloquear-ok]")) { if (bloqueoVigente(idx)) enviar({ t: "bloquear", b: paresTmp() }); return; }
    if (ev.target.closest("[data-bloquear-no]")) { if (bloqueoVigente(idx)) enviar({ t: "bloquear", b: [] }); return; }
    if (bloqueoVigente(idx)) {
      // Quitar un bloqueo ya puesto
      const asignado = ev.target.closest("[data-bloqueador-de]");
      if (asignado) { delete bloqueosTmp[asignado.dataset.bloqueadorDe]; sel = null; pintarTablero(); return; }
      // Poner el bloqueador elegido sobre un atacante (sobre su columna o su hueco)
      const columna = ev.target.closest("[data-atk], [data-bloquea]");
      if (columna && sel && sel.tipo === "bloqueador") {
        asignarBloqueo(sel.uid, Number(columna.dataset.atk !== undefined ? columna.dataset.atk : columna.dataset.bloquea));
        return;
      }
    }
    if (ev.target.closest("#btRendirse")) { rendirse(); return; }
    if (ev.target.closest("#btVolver2")) { volverAlLobby(); return; }
    if (ev.target.closest("[data-jugar]")) { if (sel && sel.tipo === "mano") enviar(accionJugar(sel.i)); return; }
    // Una unidad de la mano elegida se coloca en el hueco libre que se toque
    const hueco = ev.target.closest("#btCampoYo .bt-hueco[data-hueco]");
    if (hueco && sel && sel.tipo === "mano" && miTurnoDe(idx) && !est.pendiente) {
      const id = est.jugadores[idx].mano[sel.i];
      if (id && M.esUnidad(M.meta(est, id))) {
        const h = Number(hueco.dataset.hueco);
        const req = M.requisitoDeJugada(est, idx, id);
        if (req && req.validos.length) { sel.hueco = h; pintarTablero(); toast("Ahora elige el objetivo."); }
        else enviar(accionJugar(sel.i, null, h));
        return;
      }
    }
    if (ev.target.closest("[data-pasar]")) { if (reaccionaYo(idx)) enviar({ t: "pasar" }); return; }
    const botonReaccion = ev.target.closest("[data-reaccionar]");
    if (botonReaccion) {
      if (reaccionaYo(idx)) {
        const i = Number(botonReaccion.dataset.reaccionar);
        if (M.requisitoDeReaccion(est, idx, est.jugadores[idx].mano[i])) { sel = { tipo: "mano", i }; pintarTablero(); toast("Elige la unidad atacante resaltada."); }
        else enviar({ t: "reaccionar", i });
      }
      return;
    }

    const objetivos = objetivosVigentes();
    const unidad = ev.target.closest("[data-uid]");
    const jugador = ev.target.closest("[data-jugador]");
    const carta = ev.target.closest("[data-i]");

    // ¿Es un objetivo válido de lo que hay elegido?
    if (unidad && sel) {
      const uid = Number(unidad.dataset.uid);
      if (objetivos.some(o => o.u === uid)) {
        if (sel.tipo === "mano") enviar(accionJugar(sel.i, { u: uid }));
        else if (sel.tipo === "bloqueador") asignarBloqueo(sel.uid, uid);
        else if (sel.tipo === "desafio") { desafiosSel[sel.uid] = uid; sel = null; ocultarFlecha(); pintarTablero(); }
        return;
      }
    }
    if (jugador && sel) {
      const j = jugador.dataset.jugador === "yo" ? idx : 1 - idx;
      if (objetivos.some(o => o.j === j) && sel.tipo === "mano") { enviar(accionJugar(sel.i, { j })); return; }
    }

    if (carta) {
      const i = Number(carta.dataset.i);
      if (sel && sel.tipo === "mano" && sel.i === i) {
        // Segundo clic: jugarla si no pide objetivo
        const id = est.jugadores[idx].mano[i];
        if (M.esReaccion(est, id)) {
          if (reaccionaYo(idx) && M.reaccionesPosibles(est, idx, est.pendiente.evento).includes(i)) {
            if (M.requisitoDeReaccion(est, idx, id)) toast("Elige la unidad atacante resaltada.");
            else enviar({ t: "reaccionar", i });
          } else { sel = null; pintarTablero(); }
          return;
        }
        const req = M.requisitoDeJugada(est, idx, id);
        if (miTurnoDe(idx) && (!req || (req.opcional && !req.validos.length))) enviar(accionJugar(i));
        else { sel = null; pintarTablero(); }
      } else {
        sel = { tipo: "mano", i };
        pintarTablero();
      }
      return;
    }
    if (unidad) {
      const uid = Number(unidad.dataset.uid);
      const hit = M.buscar(est, uid);
      if (!hit) return;
      // Eligiendo bloqueos: una unidad tuya que pueda bloquear se elige para luego señalar al atacante
      if (bloqueoVigente(idx) && hit.j === idx && puedeBloquearAlguno(hit.u)) {
        sel = sel && sel.tipo === "bloqueador" && sel.uid === uid ? null : { tipo: "bloqueador", uid };
        pintarTablero();
        return;
      }
      // En tu turno, una unidad lista se prepara (o se desprepara) para atacar
      if (hit.j === idx && miTurnoDe(idx) && M.unidadPuedeAtacar(est, hit.u)) {
        if (atacantesSel.has(uid)) atacantesSel.delete(uid); else atacantesSel.add(uid);
        sel = { tipo: "unidad", uid };
        pintarTablero();
        return;
      }
      if (sel && sel.uid === uid) sel = null;
      else sel = { tipo: hit.j === idx ? "unidad" : "ver", uid };
      pintarTablero();
      return;
    }
    if (sel) { sel = null; ocultarFlecha(); pintarTablero(); }
  }

  function alPasarRaton(ev) {
    // Con el ratón encima se muestra la carta en el inspector (sin cambiar la selección)
    if (!est || (sel && sel.tipo === "mano")) return;
    const unidad = ev.target.closest("[data-uid]");
    if (!unidad || (sel && sel.uid)) return;
    const hit = M.buscar(est, Number(unidad.dataset.uid));
    if (!hit) return;
    const guardada = sel;
    sel = { tipo: "ver", uid: hit.u.uid };
    pintarInspector();
    sel = guardada;
  }

  document.addEventListener("animationend", ev => { if (ev.target.classList && ev.target.classList.contains("golpe")) ev.target.classList.remove("golpe"); });
  $("btPartida").addEventListener("click", alClicTablero);
  $("btMesa").addEventListener("mouseover", alPasarRaton);
  $("btVolver").addEventListener("click", volverAlLobby);
  document.addEventListener("keydown", ev => {
    if (!est) return;
    if ((ev.key === "Enter" || ev.key === " ") && ev.target.closest && ev.target.closest("[data-cementerio]")) {
      ev.preventDefault();
      const quien = ev.target.closest("[data-cementerio]").dataset.cementerio;
      cementerioVista = cementerioVista === quien ? null : quien;
      pintarCementerioVista();
      return;
    }
    if (ev.key !== "Escape") return;
    if (cementerioVista) { cementerioVista = null; pintarCementerioVista(); return; }
    if (sel || atacantesSel.size) { sel = null; atacantesSel.clear(); desafiosSel = {}; pintarTablero(); }
  });

  $("btLobby").addEventListener("click", ev => {
    const b = ev.target.closest("button");
    if (!b) return;
    if (b.dataset.retar) retar(b.dataset.retar);
    else if (b.dataset.aceptar) responder(b.dataset.aceptar, true);
    else if (b.dataset.rechazar) responder(b.dataset.rechazar, false);
    else if (b.dataset.cancelar) accionServidor("cartas_rendirse", { p_id: b.dataset.cancelar });
    else if (b.dataset.abrir) abrirPartida(b.dataset.abrir);
  });
  $("btLocalIr").addEventListener("click", empezarLocal);
  $("btApuestaElegir").addEventListener("click", elegirApuesta);
  $("btApuestaQuitar").addEventListener("click", () => { apuestaSel = null; pintarLobby(); });

  /* ------------------------------------------------------------------ inicio */
  function suscribir() {
    try {
      supa.channel("cartas-partidas")
        .on("postgres_changes", { event: "*", schema: "public", table: "cartas_partidas" }, programarCarga)
        .subscribe();
    } catch (e) { /* sin tiempo real: queda la consulta periódica */ }
    setInterval(() => { if (!document.hidden && modo !== "local") cargarPartidas(); }, 4000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden && modo !== "local") cargarPartidas(); });
  }

  (async function iniciar() {
    pintarLobby();
    const rol = await CartasCliente.verificarRol();
    esEditor = rol.puede;
    await CartasCliente.cargarDefiniciones(esEditor);
    if (window.TriunfosGuia) window.TriunfosGuia.pintar();   // por si el catálogo cambió
    try {
      const ses = await fichasSesionActual();
      miId = ses ? ses.user.id : null;
      supa = await fichasCliente();
    } catch (e) { miId = null; }
    if (!miId) { aviso("Inicia sesión para armar mazos y jugar."); pintarLobby(); return; }
    try { mazos = await CartasCliente.listarMazos(); } catch (e) {
      mazos = [];
      aviso("No se pudieron cargar tus mazos. Si eres el máster, corre scratchpad/cartas_combate.sql en Supabase.");
    }
    await cargarJugadores();
    await cargarPartidas();
    suscribir();
    pintarLobby();
  })();
})();
