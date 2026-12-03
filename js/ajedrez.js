/* Ajedrez contra rivales con su propia forma de jugar. Las reglas (movimientos legales, jaque, mate,
   tablas, enroque, al paso) las da chess.js, que se carga al abrir la página;
   la parte que piensa (evaluación y búsqueda con poda alfa-beta) es propia. */
(function () {
  const tableroEl = document.getElementById("ajTablero");
  const estadoEl = document.getElementById("ajEstado");
  const jugadasEl = document.getElementById("ajJugadas");
  const capturasJ = document.getElementById("ajCapturasJugador");
  const capturasR = document.getElementById("ajCapturasRival");
  const colorEl = document.getElementById("ajColor");
  const rendirseEl = document.getElementById("ajRendirse");
  const rivalesEl = document.getElementById("ajRivales");
  const rivalActualEl = document.getElementById("ajRivalActual");
  const comentarioEl = document.getElementById("ajComentario");
  const jugarCapaEl = document.getElementById("ajJugarCapa");
  const modoMaquinaEl = document.getElementById("ajModoMaquina");
  const modoJugadoresEl = document.getElementById("ajModoJugadores");
  const pvpAvisoEl = document.getElementById("ajPvpAviso");
  const pvpPartidasEl = document.getElementById("ajPvpPartidas");
  const pvpJugadoresEl = document.getElementById("ajPvpJugadores");
  const controlesEl = document.getElementById("ajControles");
  const colorLabelEl = document.getElementById("ajColorLabel");
  const cerrarOnlineEl = document.getElementById("ajCerrarOnline");
  const revanchaEl = document.getElementById("ajRevancha");
  const zonaEl = document.querySelector(".aj-zona");

  const GLIFOS = {
    wk: "♔", wq: "♕", wr: "♖", wb: "♗", wn: "♘", wp: "♙",
    bk: "♚", bq: "♛", br: "♜", bb: "♝", bn: "♞", bp: "♟"
  };
  // En el tablero las dos bandos usan la silueta rellena y se distinguen por color (♟ con selector de texto: sin emoji)
  const RELLENO = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟︎" };
  const VALOR = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  const CLAVE_RECORD = "compendioAjedrezRecord";
  const MUSICA_FONDO = "assets/cosas/Pizza Parlor Theme.mp3";
  const SONIDO_VICTORIA = "assets/cosas/Happy Wheels victory.mp3";
  const CLAVE_REGISTRADAS = "compendioAjedrezPvpRegistradas";

  // Tablas de posición simples (desde el punto de vista de las blancas, fila 8 arriba)
  const PST_PEON = [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0];
  const PST_CABALLO = [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50];
  const PST_ALFIL = [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20];
  const PST = { p: PST_PEON, n: PST_CABALLO, b: PST_ALFIL };

  /* Cada rival tiene su dificultad (cuánto calcula y cuánto se equivoca), su ritmo
     al pensar y unas frases propias para que se sienta que hay alguien enfrente.
     prof = jugadas que mira por adelantado; tiempo = tope de cálculo (ms);
     error = probabilidad de elegir una jugada peor; pausa = [min, max] segundos
     que "piensa" antes de mover. tiempoTotal = segundos que tiene cada lado en
     toda la partida, como en chess.com (quien se queda sin tiempo pierde; sin valor, no hay reloj). azar = no calcula nada: elige una pieza que pueda
     moverse al azar y mueve esa pieza a una casilla legal al azar. sinRanking = la
     partida no suma a récords ni rankings.
     estilo = su forma de jugar, además de cuánto calcula. Son bonos (en centésimas de
     peón) que suma a las jugadas que le gustan, así entre jugadas parecidas elige
     "como él": piezas = bono por tipo de pieza (p, n, b, r, q, k); jaque, captura,
     enroque = bono por ese tipo de jugada; centro = bono por llegar al centro;
     avance = bono por empujar peones. Las jugadas de pieza solo reciben el bono
     completo si acercan la pieza al centro, capturan o dan jaque.
     ataqueRey = bono por cada casilla que una pieza se acerca al rey rival.
     momentos = cambios de humor según cómo va la partida: la primera condición que se
     cumple (cuando(ctx)) reemplaza a su estilo base mientras dure y suelta una frase
     al entrar en ese humor. ctx = { mias, suyas (piezas por tipo), material (suyo menos
     del rival, en centésimas de peón), jugadas, enJaque }.
     Su estilo no se anuncia en pantalla: que cada jugador lo descubra. */
  const RIVALES = [
    { id: "hooey", nombre: "Hooey Magoo", dificultad: "Caos", azar: true, sinRanking: true, prof: 0, tiempo: 0, error: 0, pausa: [0.4, 1.3],
      frases: { saludo: "¡Yo juego con las de arriba! ¿Cuáles son las de arriba?", jaque: "¿Eso es jaque? Yo solo quería mover algo.", capturaRival: "¡Me comí una! No sé cuál era.", capturaJugador: "Ah, esa se movía sola, ¿no?", gana: "¿Gané? ¿Eso era ganar?", pierde: "Perdí. ¿Puedo jugar otra? Guau. Digo, sí." } },
    { id: "ocevat", nombre: "Ocevat", dificultad: "Fácil", estilo: { piezas: { p: 12, b: 6, q: -25 }, enroque: 45, jaque: -10, captura: -5 },
      momentos: [
        { id: "determinado", cuando: c => c.material <= -200, estilo: { piezas: { q: 22, n: 14, r: 10 }, jaque: 35, captura: 22, ataqueRey: 14, avance: 5 }, frase: "No pienso rendirme. Que sea lo que tenga que ser." }
      ], tiempoTotal: 240, prof: 2, tiempo: 500, error: 0.18, pausa: [0.9, 2.2],
      frases: { saludo: "Una partida tranquila. Que gane quien lo merezca.", jaque: "Jaque. Con cuidado, amigo.", capturaRival: "Lo siento, era necesario.", capturaJugador: "Bien tomada. No la vi venir.", gana: "Buena partida. Gracias por jugarla.", pierde: "Me ganaste limpio. Te felicito." } },
    { id: "baraja", nombre: "Baraja", dificultad: "Media", estilo: { piezas: { q: 18 }, jaque: 30, captura: 14 },
      momentos: [
        { id: "doble", cuando: c => c.material <= -200, estilo: { piezas: { q: 40, r: 16 }, jaque: 70, captura: 40, ataqueRey: 22, avance: 8 }, frase: "Subo la apuesta. Todo o nada." },
        { id: "cobra", cuando: c => c.material >= 300, estilo: { piezas: { p: 10 }, captura: 22, enroque: 45, jaque: -25 }, frase: "Con esto me alcanza. Me quedo con la ganancia." }
      ], tiempoTotal: 180, prof: 3, tiempo: 900, error: 0.08, pausa: [1.2, 3.0],
      frases: { saludo: "Adelante, tú primero.", jaque: "Jaque. Tranquilo.", capturaRival: "Gracias por la pieza.", capturaJugador: "Una carta menos. Nada grave.", gana: "Así se juega la última mano.", pierde: "Esta vez te tocó a ti." } },
    { id: "ilyth", nombre: "General Ilyth", dificultad: "Difícil", estilo: { piezas: { p: 8, r: 14 }, centro: 22, avance: 6, enroque: 20 },
      momentos: [
        { id: "asedio", cuando: c => c.material >= 200, estilo: { piezas: { p: 10, r: 18, q: 14 }, captura: 30, jaque: 30, avance: 12, centro: 12, ataqueRey: 14 }, frase: "Es hora de cerrar el cerco." },
        { id: "repliegue", cuando: c => c.material <= -200, estilo: { piezas: { p: 14, b: 8 }, enroque: 50, captura: -10, jaque: -15 }, frase: "Repliego las tropas. La línea se sostiene." }
      ], tiempoTotal: 120, prof: 4, tiempo: 1500, error: 0.02, pausa: [1.5, 3.6],
      frases: { saludo: "Siéntate. Veamos cómo mueves tus tropas.", jaque: "Jaque. Tu flanco quedó abierto.", capturaRival: "Una baja. Habrá más.", capturaJugador: "Un sacrificio. Lo anoto.", gana: "Partida cerrada. La frontera sigue en pie.", pierde: "Bien jugado. Pocos llegan hasta aquí." } },
    { id: "perro", nombre: "El perro sabio", dificultad: "Muy difícil", estilo: { piezas: { n: 35, b: -6 }, centro: 8 },
      momentos: [
        { id: "furia", cuando: c => c.mias.n === 0, estilo: { piezas: { q: 40, r: 26, b: 16, p: 10 }, jaque: 90, captura: 45, ataqueRey: 32, avance: 12 }, frase: "Mis caballos... Se acabó la paciencia. Ahora voy por ti." },
        { id: "inquieto", cuando: c => c.mias.n === 1, estilo: { piezas: { n: 30, q: 14 }, jaque: 30, captura: 18, ataqueRey: 10, centro: 8 }, frase: "Perdí un caballo. Mal presagio." }
      ], tiempoTotal: 90, prof: 5, tiempo: 2600, error: 0, pausa: [2.0, 4.5],
      frases: { saludo: "Veamos qué sabes.", jaque: "Jaque. Con calma.", capturaRival: "Gracias por la pieza.", capturaJugador: "Interesante.", gana: "Todavía te falta aprender.", pierde: "Buena partida. Aprendí algo." } }
  ];
  // La dificultad de cada rival puede cambiarla el Admin desde su panel (pestaña Rivales, js/rivales-ajustes.js)
  if (window.RivalesAjustes) RivalesAjustes.aplicar("ajedrez", RIVALES);

  let Chess = null;
  let juego = null;
  let colorJugador = "w";
  let seleccion = null;
  let ultimaJugada = null;
  let pensando = false;
  let iniciada = true; // contra la máquina no empieza hasta pulsar Jugar; en línea siempre está en marcha
  let rival = null;
  let partidaId = 0;
  let capturadas = { w: [], b: [] };
  let terminado = false;
  let online = null; // partida contra otro jugador abierta: { id, oponente }
  let modo = "maquina";
  let record = {};
  try { record = JSON.parse(localStorage.getItem(CLAVE_RECORD) || "{}") || {}; } catch (err) { record = {}; }

  /* --- Evaluación y búsqueda --------------------------------------------- */
  function evaluar(g) {
    let total = 0;
    const tablero = g.board();
    for (let f = 0; f < 8; f++) {
      for (let c = 0; c < 8; c++) {
        const p = tablero[f][c];
        if (!p) continue;
        const idx = p.color === "w" ? f * 8 + c : (7 - f) * 8 + c;
        const pst = PST[p.type] ? PST[p.type][idx] : 0;
        const v = VALOR[p.type] + pst;
        total += p.color === "w" ? v : -v;
      }
    }
    return total;
  }

  function ordenar(movs) {
    return movs.sort((a, b) => (b.captured ? VALOR[b.captured] * 10 - VALOR[b.piece] : 0) - (a.captured ? VALOR[a.captured] * 10 - VALOR[a.piece] : 0) + (b.promotion ? 800 : 0) - (a.promotion ? 800 : 0));
  }

  let limite = 0;
  let agotado = false;

  function buscar(g, prof, alfa, beta) {
    if (performance.now() > limite) { agotado = true; return 0; }
    if (g.isCheckmate()) return g.turn() === "w" ? -100000 - prof : 100000 + prof;
    if (g.isDraw()) return 0;
    if (prof === 0) return evaluar(g);
    const movs = ordenar(g.moves({ verbose: true }));
    const maximiza = g.turn() === "w";
    let mejor = maximiza ? -Infinity : Infinity;
    for (const m of movs) {
      g.move(m);
      const v = buscar(g, prof - 1, alfa, beta);
      g.undo();
      if (agotado) return 0;
      if (maximiza) { if (v > mejor) mejor = v; if (v > alfa) alfa = v; }
      else { if (v < mejor) mejor = v; if (v < beta) beta = v; }
      if (beta <= alfa) break;
    }
    return mejor;
  }

  const CENTRO = new Set(["c4", "d4", "e4", "f4", "c5", "d5", "e5", "f5", "d3", "e3", "d6", "e6"]);

  function distanciaCentro(casilla) {
    return Math.max(Math.abs("abcdefgh".indexOf(casilla[0]) - 3.5), Math.abs(Number(casilla[1]) - 1 - 3.5));
  }

  const DECIR_HUMOR = false;
  let momentoElegido = null; // humor con el que acaba de elegir su última jugada
  let momentoActual = null;  // id del humor en el que está, para avisar solo cuando cambia

  /* Cómo va la partida desde el punto de vista de quien mueve (para los cambios de humor). */
  function contextoDe(g, color) {
    const mias = { p: 0, n: 0, b: 0, r: 0, q: 0 };
    const suyas = { p: 0, n: 0, b: 0, r: 0, q: 0 };
    let material = 0;
    let reyRival = null;
    g.board().forEach((fila, f) => fila.forEach((p, c) => {
      if (!p) return;
      if (p.type === "k") { if (p.color !== color) reyRival = casillaNombre(f, c); return; }
      (p.color === color ? mias : suyas)[p.type] += 1;
      material += (p.color === color ? 1 : -1) * VALOR[p.type];
    }));
    return { mias, suyas, material, jugadas: g.history().length, enJaque: g.inCheck(), reyRival };
  }

  function distanciaCasillas(a, b) {
    return Math.max(Math.abs("abcdefgh".indexOf(a[0]) - "abcdefgh".indexOf(b[0])), Math.abs(Number(a[1]) - Number(b[1])));
  }

  /* Cuánto le gusta a este rival una jugada, en centésimas de peón. */
  function bonoEstilo(m, estilo, ctx) {
    if (!estilo) return 0;
    let b = 0;
    if (estilo.ataqueRey && ctx && ctx.reyRival && m.piece !== "k") {
      const acerca = distanciaCasillas(m.from, ctx.reyRival) - distanciaCasillas(m.to, ctx.reyRival);
      b += estilo.ataqueRey * Math.max(-2, Math.min(2, acerca));
    }
    const jaque = m.san.includes("+") || m.san.includes("#");
    const conProposito = jaque || !!m.captured || distanciaCentro(m.to) < distanciaCentro(m.from);
    const porPieza = (estilo.piezas && estilo.piezas[m.piece]) || 0;
    b += porPieza * (conProposito || m.piece === "p" ? 1 : 0.35);
    if (estilo.jaque && jaque) b += estilo.jaque;
    if (estilo.captura && m.captured) b += estilo.captura;
    if (estilo.enroque && (m.flags.includes("k") || m.flags.includes("q"))) b += estilo.enroque;
    if (estilo.centro && CENTRO.has(m.to)) b += estilo.centro;
    if (estilo.avance && m.piece === "p") {
      const pasos = m.color === "w" ? Number(m.to[1]) - 2 : 7 - Number(m.to[1]);
      b += estilo.avance * Math.max(0, pasos);
    }
    return b;
  }

  function elegirJugada(g, cfg) {
    const movs = ordenar(g.moves({ verbose: true }));
    if (!movs.length) return null;
    if (cfg.azar) {
      // Primero una pieza al azar de las que pueden moverse, luego un movimiento suyo al azar
      const casillas = [...new Set(movs.map(m => m.from))];
      const origen = casillas[Math.floor(Math.random() * casillas.length)];
      const suyos = movs.filter(m => m.from === origen);
      return suyos[Math.floor(Math.random() * suyos.length)];
    }
    const maximiza = g.turn() === "w";
    // Humor del momento: si la partida va de cierta manera, juega distinto a su estilo base.
    const ctx = contextoDe(g, g.turn());
    const momento = cfg.momentos ? cfg.momentos.find(x => x.cuando(ctx)) : null;
    const estiloAhora = momento ? momento.estilo : cfg.estilo;
    momentoElegido = momento || null;
    limite = performance.now() + cfg.tiempo;
    let mejorGlobal = null;

    // Profundización iterativa: se queda con lo mejor de la última profundidad completa.
    for (let prof = 1; prof <= cfg.prof; prof++) {
      agotado = false;
      let mejor = null;
      let mejorVal = maximiza ? -Infinity : Infinity;
      const puntajes = [];
      for (const m of movs) {
        g.move(m);
        const v = buscar(g, prof - 1, -Infinity, Infinity);
        g.undo();
        if (agotado) break;
        puntajes.push({ m, v });
        if (maximiza ? v > mejorVal : v < mejorVal) { mejorVal = v; mejor = m; }
      }
      if (agotado) break;
      mejorGlobal = { mejor, puntajes, maximiza };
      if (Math.abs(mejorVal) > 90000) break;
    }
    if (!mejorGlobal) return movs[0];

    // Su forma de jugar: las jugadas que le gustan suben un poco de valor (las que le gustan
    // menos, bajan), así que entre alternativas parecidas elige como lo haría él.
    if (estiloAhora) {
      mejorGlobal.puntajes = mejorGlobal.puntajes.map(p => ({ m: p.m, v: p.v + (maximiza ? 1 : -1) * bonoEstilo(p.m, estiloAhora, ctx) }));
      mejorGlobal.mejor = mejorGlobal.puntajes.reduce((a, c) => ((maximiza ? c.v > a.v : c.v < a.v) ? c : a)).m;
    }

    // Los niveles bajos a veces eligen una jugada que no es la mejor
    if (cfg.error > 0 && Math.random() < cfg.error) {
      const ord = mejorGlobal.puntajes.slice().sort((a, b) => (maximiza ? b.v - a.v : a.v - b.v));
      const k = Math.min(ord.length - 1, 1 + Math.floor(Math.random() * 3));
      return ord[k].m;
    }
    // Entre jugadas casi iguales, un poco de variedad
    const bestVal = mejorGlobal.puntajes.find(p => p.m === mejorGlobal.mejor).v;
    const parecidas = mejorGlobal.puntajes.filter(p => Math.abs(p.v - bestVal) <= 6);
    return parecidas[Math.floor(Math.random() * parecidas.length)].m;
  }

  /* --- Interfaz ---------------------------------------------------------- */
  // 240 -> "4 min", 90 -> "1,5 min"
  function minutos(segundos) { return `${String(segundos / 60).replace(".", ",")} min`; }

  function casillaNombre(f, c) { return "abcdefgh"[c] + (8 - f); }

  function pintarTablero() {
    const tablero = juego.board();
    const sel = seleccion;
    const destinos = sel ? new Set(juego.moves({ square: sel, verbose: true }).map(m => m.to)) : new Set();
    const enJaque = juego.inCheck() ? juego.turn() : null;
    const orden = colorJugador === "w" ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
    let html = "";
    orden.forEach(f => {
      orden.slice().sort((a, b) => (colorJugador === "w" ? a - b : b - a)).forEach(c => {
        const nombre = casillaNombre(f, c);
        const p = tablero[f][c];
        const oscura = (f + c) % 2 === 1;
        const clases = ["aj-casilla", oscura ? "aj-oscura" : "aj-clara"];
        if (sel === nombre) clases.push("aj-sel");
        if (destinos.has(nombre)) clases.push(p ? "aj-captura" : "aj-destino");
        if (ultimaJugada && (ultimaJugada.from === nombre || ultimaJugada.to === nombre)) clases.push("aj-ultima");
        if (enJaque && p && p.type === "k" && p.color === enJaque) clases.push("aj-jaque");
        html += `<button type="button" class="${clases.join(" ")}" data-casilla="${nombre}" aria-label="${nombre}">${p ? `<span class="aj-pieza aj-${p.color}">${RELLENO[p.type]}</span>` : ""}</button>`;
      });
    });
    tableroEl.innerHTML = html;
  }

  function pintarLaterales() {
    const hist = juego.history();
    let filas = "";
    for (let i = 0; i < hist.length; i += 2) {
      filas += `<li><span>${i / 2 + 1}.</span> ${hist[i]} ${hist[i + 1] || ""}</li>`;
    }
    jugadasEl.innerHTML = filas;
    jugadasEl.scrollTop = jugadasEl.scrollHeight;
    const rival = colorJugador === "w" ? "b" : "w";
    capturasJ.textContent = capturadas[rival].map(t => GLIFOS[rival + t]).join(" ");
    capturasR.textContent = capturadas[colorJugador].map(t => GLIFOS[colorJugador + t]).join(" ");
  }

  function mensaje(texto) { estadoEl.textContent = texto; }

  function comentar(clave, probabilidad) {
    if (!rival || !rival.frases || Math.random() > (probabilidad === undefined ? 1 : probabilidad)) return;
    comentarioEl.textContent = `${rival.nombre}: «${rival.frases[clave]}»`;
  }

  /* Por qué terminó en tablas, para que no parezca que el juego se quedó pegado. */
  function textoTablas() {
    if (juego.isStalemate()) {
      const quien = juego.turn() === colorJugador ? "Tú no tienes" : `${rival.nombre} no tiene`;
      return `Tablas por rey ahogado: ${quien} jugadas legales y su rey no está en jaque.`;
    }
    if (juego.isThreefoldRepetition()) return "Tablas por repetición: la misma posición se repitió tres veces.";
    if (juego.isInsufficientMaterial()) return "Tablas por material insuficiente: ya no se puede dar mate.";
    if (juego.isDrawByFiftyMoves()) return "Tablas por la regla de las 50 jugadas sin capturas ni peones.";
    return "Tablas.";
  }

  function actualizarEstado() {
    if (juego.isCheckmate()) {
      const gano = juego.turn() !== colorJugador;
      terminar(gano ? `Jaque mate. Le ganaste a ${rival.nombre}.` : `Jaque mate. ${rival.nombre} te ganó.`, gano ? "gana" : "pierde");
    } else if (juego.isDraw()) {
      terminar(textoTablas(), "tablas");
    } else if (juego.turn() === colorJugador) {
      mensaje(juego.inCheck() ? "Estás en jaque. Te toca." : "Te toca.");
    } else if (online) {
      mensaje(`Esperando a ${rival.nombre} pi pu pi pu`);
    }
  }

  /* --- Pantalla de victoria ---------------------------------------------------
     Sale unos instantes después de ganar, con su sonido y las victorias que llevas
     contra ese mismo rival (por dificultad) o contra ese jugador. */
  const victoriaEl = document.getElementById("ajVictoria");
  const confetiEl = document.getElementById("ajConfeti");
  let victoriaTimer = null;

  function sumarVictoria(clave) {
    record[clave] = (record[clave] || 0) + 1;
    try { localStorage.setItem(CLAVE_RECORD, JSON.stringify(record)); } catch (err) { /* sin almacenamiento */ }
    return record[clave];
  }

  function ocultarVictoria() {
    clearTimeout(victoriaTimer);
    victoriaEl.classList.add("hidden");
    confetiEl.innerHTML = "";
    if (window.MjMusica) MjMusica.agachar(false);
  }

  function mostrarVictoria(texto, conteo, derrota, tablas) {
    victoriaEl.classList.toggle("aj-derrota", !!derrota);
    document.getElementById("ajVictoriaTitulo").textContent = tablas ? "Tablas" : (derrota ? "Derrota" : "¡Victoria!");
    // Las imágenes son opcionales: si el archivo no está, la pantalla sale sin ella
    const img = document.getElementById("ajVictoriaImg");
    img.classList.add("hidden");
    img.onload = () => img.classList.remove("hidden");
    img.onerror = () => img.classList.add("hidden");
    img.alt = derrota ? "Stunned Solomon" : "Solomon impressed";
    img.src = derrota ? "assets/cosas/derrota-ajedrez.png" : "assets/cosas/victoria-ajedrez.png";
    document.getElementById("ajVictoriaSup").textContent = tablas ? "Nadie ganó" : (derrota ? "Esta vez no fue" : "Partida terminada");
    document.getElementById("ajVictoriaTexto").textContent = texto;
    document.getElementById("ajVictoriaConteo").textContent = conteo || "";
    document.getElementById("ajVictoriaOtra").textContent = online ? "Revancha" : (tablas ? "Jugar otra" : (derrota ? "Intentar de nuevo" : "Jugar otra"));
    if (derrota) {
      // sin confeti ni sonido de victoria: solo el aviso, con el fondo más bajo
      confetiEl.innerHTML = "";
      victoriaEl.classList.remove("hidden");
      if (window.MjMusica) MjMusica.agachar(true);
      return;
    }
    const colores = ["#e0b45c", "#8fdcff", "#e8837b", "#f1ecd6", "#7fd48a"];
    confetiEl.innerHTML = Array.from({ length: 38 }, () => {
      const x = Math.random() * 100;
      const d = Math.random() * 1.6;
      const t = 2.4 + Math.random() * 2;
      const c = colores[Math.floor(Math.random() * colores.length)];
      return `<i style="left:${x}%;background:${c};animation-delay:${d}s;animation-duration:${t}s"></i>`;
    }).join("");
    victoriaEl.classList.remove("hidden");
    if (window.MjMusica) { MjMusica.agachar(true); MjMusica.efecto(SONIDO_VICTORIA, 0.85); }
  }

  function victoriaProgramada(texto, conteo, derrota, tablas) {
    clearTimeout(victoriaTimer);
    const miPartida = partidaId;
    // un momento para ver el tablero final antes de que tape todo
    victoriaTimer = setTimeout(() => { if (miPartida === partidaId) mostrarVictoria(texto, conteo, derrota, tablas); }, 900);
  }

  function conteoContra(clave, nombre) {
    return `Victorias contra ${nombre}: ${record[clave] || 0}`;
  }

  document.getElementById("ajVictoriaCerrar").addEventListener("click", ocultarVictoria);
  document.getElementById("ajVictoriaOtra").addEventListener("click", () => {
    ocultarVictoria();
    if (online) revanchaEl.click();
    else if (rival) nuevaPartida(rival);
  });

  function terminar(texto, resultado) {
    if (window.MusicaPaginas) MusicaPaginas.partida(false);
    terminado = true;
    detenerReloj();
    mensaje(texto);
    rendirseEl.disabled = true;
    if (online) {
      // Contra otro jugador: el resultado sale de la partida guardada y se anota solo
      setTimeout(cargarPartidas, 600);
      revanchaEl.classList.remove("hidden");
      if (resultado === "gana") {
        const n = sumarVictoria("j-" + online.oponente);
        victoriaProgramada(`Le ganaste a ${rival.nombre}.`, `Victorias contra ${rival.nombre}: ${n}`);
      } else if (resultado === "pierde") {
        victoriaProgramada(texto, conteoContra("j-" + online.oponente, rival.nombre), true);
      } else if (resultado === "tablas") {
        victoriaProgramada(texto, "", true, true);
      }
      return;
    }
    if (window.Recompensas) Recompensas.terminar("ajedrez", resultado);
    if (resultado === "gana" && !rival.sinRanking) {
      const n = sumarVictoria(rival.id);
      comentar("pierde");
      victoriaProgramada(`Le ganaste a ${rival.nombre} (${rival.dificultad}).`, `Victorias contra ${rival.nombre}: ${n}`);
    } else if (resultado === "gana") {
      comentar("pierde");
      victoriaProgramada(`Le ganaste a ${rival.nombre}.`, "Contra Hooey no se cuentan victorias.");
    } else if (resultado === "pierde") {
      comentar("gana");
      victoriaProgramada(texto, rival.sinRanking ? "" : conteoContra(rival.id, rival.nombre), true);
    } else if (resultado === "tablas") {
      victoriaProgramada(texto, "", true, true);
    }
    pintarRivales();
    if (!rival.sinRanking) anotarPartida(resultado, texto.startsWith("Jaque mate"));
  }

  /* Manda la partida al ranking (solo con sesión iniciada). */
  async function anotarPartida(resultado, esMate) {
    if (!window.MjStats || !juego) return;
    const mias = juego.history({ verbose: true }).filter(m => m.color === colorJugador).length;
    const suma = { jugadas: mias, capturas: capturadas[colorJugador].length };
    const min = {};
    if (resultado === "gana" && esMate) min.mate = Math.max(1, mias);
    const res = await MjStats.registrar("ajedrez", rival.id, resultado, { suma, min });
    if (res.guardado) cargarRanking();
  }

  /* --- Ranking ----------------------------------------------------------- */
  const rankingEl = document.getElementById("ajRankings");

  function cargarRanking() {
    if (!rankingEl || !window.MjStats) return;
    MjStats.cargarYPintar("ajedrez", rankingEl, usuarios => {
      const nombres = new Map(usuarios.map(u => [u.id, u.username]));
      const victoriasCon = clave => u => (u.porClave[clave] ? u.porClave[clave].victorias : 0);
      const defs = [
        { grupo: "General", titulo: "Más victorias", valor: u => u.victorias },
        { grupo: "General", titulo: "Más tablas", valor: u => u.tablas },
        { grupo: "General", titulo: "Mate más rápido (jugadas)", valor: u => u.minimo.mate, menorEsMejor: true },
        { grupo: "General", titulo: "Más piezas capturadas", valor: u => u.suma.capturas }
      ];
      // una lista por cada rival de la máquina, de menor a mayor dificultad
      RIVALES.filter(r => !r.sinRanking).forEach(r => {
        defs.push({ grupo: "Contra la máquina", titulo: `${r.nombre} (${r.dificultad})`, valor: victoriasCon(r.id) });
      });
      // y una por cada jugador al que alguien ya le ganó ("j-" + id del jugador)
      const rivales = new Set();
      usuarios.forEach(u => Object.entries(u.porClave).forEach(([k, f]) => { if (k.startsWith("j-") && f.victorias > 0) rivales.add(k); }));
      [...rivales]
        .map(k => ({ k, nombre: nombres.get(k.slice(2)) || "otro jugador" }))
        .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
        .forEach(({ k, nombre }) => defs.push({ grupo: "Contra otros jugadores", titulo: `Victorias contra ${nombre}`, valor: victoriasCon(k) }));
      return defs;
    });
  }

  if (window.MjStats) MjStats.cargarSesion().then(cargarRanking);

  function pintarRivales() {
    rivalesEl.innerHTML = RIVALES.map(r => `
      <button type="button" class="aj-rival ${rival && rival.id === r.id ? "activo" : ""}" data-rival="${r.id}">
        <strong>${r.nombre}</strong>
        <span>${r.dificultad}${r.tiempoTotal ? ` · ${minutos(r.tiempoTotal)} por jugador` : ""}</span>
        <small>${r.sinRanking ? "No cuenta para el ranking" : record[r.id] ? `Victorias: ${record[r.id]}` : "Sin vencer"}</small>
      </button>`).join("");
  }

  function registrarCaptura(m) {
    if (m.captured) capturadas[m.color].push(m.captured);
  }

  /* La pieza se desliza de su casilla a la de destino (también la torre al enrocar).
     Es un FLIP: se pinta ya en el destino y se la devuelve al origen con transform
     para soltarla con una transición. */
  function deslizar(desde, hasta, ms) {
    const a = tableroEl.querySelector(`[data-casilla="${desde}"]`);
    const b = tableroEl.querySelector(`[data-casilla="${hasta}"]`);
    const pieza = b && b.querySelector(".aj-pieza");
    if (!a || !pieza) return;
    const ra = a.getBoundingClientRect();
    const rb = b.getBoundingClientRect();
    pieza.style.transition = "none";
    pieza.style.transform = `translate(${ra.left - rb.left}px, ${ra.top - rb.top}px)`;
    b.classList.add("aj-deslizando");
    pieza.getBoundingClientRect();
    pieza.style.transition = `transform ${ms}ms cubic-bezier(.2,.8,.25,1)`;
    pieza.style.transform = "";
    setTimeout(() => { b.classList.remove("aj-deslizando"); pieza.style.transition = ""; pieza.classList.add("aj-asienta"); }, ms + 40);
  }

  function jugar(m, esRival, sinAnimar) {
    const hecha = juego.move(m);
    registrarCaptura(hecha);
    ultimaJugada = { from: hecha.from, to: hecha.to };
    seleccion = null;
    pintarTablero();
    if (!sinAnimar) {
      const ms = esRival ? 340 : 220;
      deslizar(hecha.from, hecha.to, ms);
      if (hecha.flags.includes("k") || hecha.flags.includes("q")) {
        const fila = hecha.to[1];
        const corto = hecha.flags.includes("k");
        deslizar(corto ? "h" + fila : "a" + fila, corto ? "f" + fila : "d" + fila, ms);
      }
    }
    pintarLaterales();
    actualizarEstado();
    if (!terminado) {
      if (esRival && juego.inCheck()) comentar("jaque", 0.7);
      else if (esRival && hecha.captured) comentar("capturaRival", 0.45);
      else if (!esRival && hecha.captured) comentar("capturaJugador", 0.35);
    }
    sincronizarReloj();
    return hecha;
  }

  /* --- Relojes de la partida --------------------------------------------------
     Como en chess.com: cada lado tiene su tiempo total y solo corre el reloj de quien
     tiene el turno. Empiezan al pulsar Jugar. Quien se queda sin tiempo pierde.
     Solo contra la máquina (y no con Hooey, que no tiene reloj). */
  const relojesEl = document.getElementById("ajRelojes");
  const relojRivalEl = document.getElementById("ajRelojRival");
  const relojJugadorEl = document.getElementById("ajRelojJugador");
  let relojes = { w: 0, b: 0 }; // ms que le quedan a cada color
  let relojColor = null;        // color cuyo reloj corre ahora
  let relojDesde = 0;
  let relojTimer = null;

  function restanteDe(color) {
    return relojes[color] - (relojColor === color ? performance.now() - relojDesde : 0);
  }

  function textoReloj(ms) {
    ms = Math.max(0, ms);
    if (ms < 10000) return `0:0${(ms / 1000).toFixed(1)}`;
    const seg = Math.ceil(ms / 1000);
    return `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, "0")}`;
  }

  function pintarRelojes() {
    const aplica = rival && rival.tiempoTotal && !online;
    relojesEl.classList.toggle("hidden", !aplica);
    if (!aplica) return;
    const yo = colorJugador;
    const el = yo === "w" ? "b" : "w";
    [[relojRivalEl, el], [relojJugadorEl, yo]].forEach(([nodo, color]) => {
      const ms = restanteDe(color);
      nodo.querySelector("strong").textContent = textoReloj(ms);
      nodo.classList.toggle("activo", relojColor === color);
      nodo.classList.toggle("urgente", ms < 10000);
    });
    relojRivalEl.querySelector("span").textContent = rival.nombre;
  }

  function detenerReloj() {
    if (relojColor) relojes[relojColor] = Math.max(0, restanteDe(relojColor));
    clearInterval(relojTimer);
    relojTimer = null;
    relojColor = null;
    pintarRelojes();
  }

  function caerBandera(color) {
    detenerReloj();
    limpiarArrastre();
    if (color === colorJugador) terminar(`Se te acabó el tiempo. ${rival.nombre} gana.`, "pierde");
    else terminar(`A ${rival.nombre} se le acabó el tiempo. Ganaste.`, "gana");
  }

  function correrReloj(color) {
    if (relojColor === color) return;
    if (relojColor) relojes[relojColor] = Math.max(0, restanteDe(relojColor));
    relojColor = color;
    relojDesde = performance.now();
    clearInterval(relojTimer);
    const miPartida = partidaId;
    relojTimer = setInterval(() => {
      if (miPartida !== partidaId || terminado) { detenerReloj(); return; }
      pintarRelojes();
      if (restanteDe(color) <= 0) caerBandera(color);
    }, 100);
    pintarRelojes();
  }

  /* Pone en marcha el reloj de quien tiene el turno (o lo para si no corresponde). */
  function sincronizarReloj() {
    const aplica = !online && rival && rival.tiempoTotal && juego && iniciada && !terminado;
    if (!aplica) { detenerReloj(); return; }
    correrReloj(juego.turn());
  }

  function reiniciarRelojes() {
    detenerReloj();
    const t = rival && rival.tiempoTotal ? rival.tiempoTotal * 1000 : 0;
    relojes = { w: t, b: t };
    pintarRelojes();
  }

  /* Después de mi jugada: la máquina contesta, o se manda al otro jugador. */
  function tras(hecha) {
    if (!online) turnoRival();
    else enviarJugada(hecha);
  }

  function turnoRival() {
    if (terminado || !iniciada || juego.turn() === colorJugador) return;
    pensando = true;
    mensaje(`${rival.nombre} piensa...`);
    const miPartida = partidaId;
    const inicio = performance.now();
    // Con reloj, gasta una parte de lo que le queda en cada jugada: nunca se queda sin tiempo de golpe
    // y, si va justo, juega más rápido (calcula menos).
    let cfg = rival;
    let tope = Infinity;
    if (rival.tiempoTotal) {
      const propias = Math.floor(juego.history().length / 2);
      const presupuesto = Math.max(0, restanteDe(juego.turn())) / Math.max(8, 40 - propias);
      cfg = { ...rival, tiempo: Math.max(80, Math.min(rival.tiempo, presupuesto * 0.7)) };
      tope = presupuesto * 0.95;
    }
    setTimeout(() => {
      if (miPartida !== partidaId) return;
      const legales = juego.moves({ verbose: true });
      const m = elegirJugada(juego, cfg);
      // Ritmo humano: tarda más en posiciones abiertas que en apertura, recapturas o jugadas obligadas.
      let [min, max] = rival.pausa;
      const triviales = legales.length === 1 || juego.history().length < 8;
      if (triviales) { min *= 0.35; max *= 0.5; }
      const objetivo = Math.min((min + Math.random() * (max - min)) * 1000, tope);
      const espera = Math.max(0, objetivo - (performance.now() - inicio));
      setTimeout(() => {
        if (miPartida !== partidaId) return;
        pensando = false;
        const humor = momentoElegido;
        if (m && !terminado) {
          jugar(m, true);
          // Al cambiar de humor podría decirlo con sus palabras (frase de cada momento). Por ahora
          // no dicen nada: poner DECIR_HUMOR en true para activarlo.
          const id = humor ? humor.id : null;
          if (id !== momentoActual) {
            momentoActual = id;
            if (DECIR_HUMOR && humor && humor.frase && !terminado) comentarioEl.textContent = `${rival.nombre}: «${humor.frase}»`;
          }
        }
      }, espera);
    }, 80);
  }

  tableroEl.addEventListener("click", ev => {
    if (sinClic) return;
    const b = ev.target.closest("[data-casilla]");
    if (!b || terminado || pensando || !iniciada || !juego || juego.turn() !== colorJugador) return;
    const casilla = b.dataset.casilla;
    const pieza = juego.get(casilla);
    if (seleccion) {
      const mov = juego.moves({ square: seleccion, verbose: true }).find(m => m.to === casilla);
      if (mov) {
        // Coronación automática a dama
        tras(jugar({ from: mov.from, to: mov.to, promotion: mov.promotion ? "q" : undefined }, false));
        return;
      }
    }
    if (pieza && pieza.color === colorJugador) seleccion = seleccion === casilla ? null : casilla;
    else seleccion = null;
    pintarTablero();
  });

  /* --- Arrastrar piezas --------------------------------------------------
     Se arrastra con ratón o dedo. La pieza se levanta, sigue al puntero, las casillas
     legales se marcan al pasar por encima y al soltar entra en la casilla o vuelve a
     su sitio. Hacer clic en la pieza y luego en el destino sigue funcionando igual. */
  let arrastre = null;
  let sinClic = false;

  function centroDe(casilla) {
    const el = tableroEl.querySelector(`[data-casilla="${casilla}"]`);
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  function limpiarArrastre() {
    if (!arrastre) return;
    if (arrastre.fantasma) arrastre.fantasma.remove();
    tableroEl.querySelectorAll(".aj-arrastrando, .aj-sobre").forEach(el => el.classList.remove("aj-arrastrando", "aj-sobre"));
    arrastre = null;
  }

  tableroEl.addEventListener("pointerdown", ev => {
    if (ev.button > 0 || arrastre) return;
    const b = ev.target.closest("[data-casilla]");
    if (!b || terminado || pensando || !iniciada || !juego || juego.turn() !== colorJugador) return;
    const pieza = juego.get(b.dataset.casilla);
    if (!pieza || pieza.color !== colorJugador) return;
    arrastre = { casilla: b.dataset.casilla, id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, activo: false, fantasma: null, sobre: null };
  });

  tableroEl.addEventListener("pointermove", ev => {
    if (!arrastre || ev.pointerId !== arrastre.id) return;
    if (!arrastre.activo) {
      if (Math.hypot(ev.clientX - arrastre.x0, ev.clientY - arrastre.y0) < 6) return;
      arrastre.activo = true;
      try { tableroEl.setPointerCapture(ev.pointerId); } catch (err) { /* sin captura */ }
      if (seleccion !== arrastre.casilla) { seleccion = arrastre.casilla; pintarTablero(); }
      const origen = tableroEl.querySelector(`[data-casilla="${arrastre.casilla}"]`);
      const glifo = origen.querySelector(".aj-pieza");
      origen.classList.add("aj-arrastrando");
      const f = glifo.cloneNode(true);
      f.className = glifo.className + " aj-fantasma";
      f.style.fontSize = getComputedStyle(glifo).fontSize;
      document.body.appendChild(f);
      arrastre.fantasma = f;
      arrastre.legales = new Set(juego.moves({ square: arrastre.casilla, verbose: true }).map(m => m.to));
    }
    const f = arrastre.fantasma;
    f.style.transition = "none";
    f.style.left = ev.clientX + "px";
    f.style.top = ev.clientY + "px";
    const sobre = document.elementFromPoint(ev.clientX, ev.clientY)?.closest("[data-casilla]");
    const nombre = sobre && arrastre.legales.has(sobre.dataset.casilla) ? sobre.dataset.casilla : null;
    if (nombre !== arrastre.sobre) {
      tableroEl.querySelector(".aj-sobre")?.classList.remove("aj-sobre");
      if (nombre) sobre.classList.add("aj-sobre");
      arrastre.sobre = nombre;
    }
  });

  function soltar(ev, cancelado) {
    if (!arrastre || ev.pointerId !== arrastre.id) return;
    if (!arrastre.activo) { arrastre = null; return; }
    sinClic = true;
    setTimeout(() => { sinClic = false; }, 0);
    const { fantasma, casilla } = arrastre;
    const destino = cancelado ? null : document.elementFromPoint(ev.clientX, ev.clientY)?.closest("[data-casilla]")?.dataset.casilla;
    const mov = destino && juego.moves({ square: casilla, verbose: true }).find(m => m.to === destino);
    const ir = centroDe(mov ? destino : casilla);
    fantasma.style.transition = "left .12s ease-out, top .12s ease-out, transform .12s ease-out";
    fantasma.style.left = ir.x + "px";
    fantasma.style.top = ir.y + "px";
    fantasma.style.transform = "translate(-50%, -50%) scale(1)";
    const miPartida = partidaId;
    // mientras entra o vuelve, no se acepta otro arrastre
    arrastre.id = -1;
    setTimeout(() => {
      limpiarArrastre();
      if (miPartida !== partidaId || terminado) return;
      if (mov) {
        tras(jugar({ from: mov.from, to: mov.to, promotion: mov.promotion ? "q" : undefined }, false, true));
      }
    }, 130);
  }
  tableroEl.addEventListener("pointerup", ev => soltar(ev, false));
  tableroEl.addEventListener("pointercancel", ev => soltar(ev, true));

  function nuevaPartida(r) {
    if (!r) return;
    if (window.MusicaPaginas) MusicaPaginas.partida(true);
    if (window.Recompensas) Recompensas.iniciar("ajedrez", r.id);
    ocultarVictoria();
    online = null;
    rival = r;
    momentoActual = null; momentoElegido = null;
    partidaId += 1;
    limpiarArrastre();
    juego = new Chess();
    colorJugador = colorEl.value === "negras" ? "b" : "w";
    seleccion = null; ultimaJugada = null; pensando = false; terminado = false;
    capturadas = { w: [], b: [] };
    comentarioEl.textContent = "";
    rivalActualEl.textContent = `Contra ${r.nombre} · ${r.dificultad}`;
    // La partida queda preparada, pero no empieza (ni corre el reloj, ni mueve el rival) hasta pulsar Jugar
    iniciada = false;
    rendirseEl.disabled = true;
    reiniciarRelojes();
    pintarRivales();
    refrescarVistas();
    pintarTablero(); pintarLaterales();
    const tiempo = r.tiempoTotal ? ` · ${minutos(r.tiempoTotal)} por jugador` : " · sin reloj";
    document.getElementById("ajJugarRival").textContent = `Contra ${r.nombre}`;
    document.getElementById("ajJugarDetalle").textContent = `${r.dificultad}${tiempo} · juegas con ${colorJugador === "w" ? "blancas" : "negras"}`;
    jugarCapaEl.classList.remove("hidden");
    mensaje("Pulsa Jugar cuando estés listo.");
  }

  /* El botón Jugar: aquí empieza la partida de verdad. */
  function iniciarPartida() {
    if (iniciada || !juego || online) return;
    iniciada = true;
    jugarCapaEl.classList.add("hidden");
    rendirseEl.disabled = false;
    mensaje(colorJugador === "w" ? "Te toca." : `${rival.nombre} empieza.`);
    comentar("saludo");
    sincronizarReloj();
    if (colorJugador === "b") turnoRival();
  }
  document.getElementById("ajJugarBtn").addEventListener("click", iniciarPartida);

  rivalesEl.addEventListener("click", async ev => {
    const b = ev.target.closest("[data-rival]");
    if (!b || !Chess) return;
    if (juego && !terminado && juego.history().length > 0 && rival && rival.id !== b.dataset.rival) {
      if (!(await dialogo.confirmar("Hay una partida en curso. ¿Abandonarla y cambiar de rival?", { titulo: "Cambiar de rival", aceptar: "Abandonar", peligro: true }))) return;
    }
    nuevaPartida(RIVALES.find(r => r.id === b.dataset.rival));
  });

  colorEl.addEventListener("change", () => { if (!online && rival && juego && (terminado || juego.history().length === 0)) nuevaPartida(rival); });

  rendirseEl.addEventListener("click", async () => {
    if (!juego || terminado) return;
    if (!(await dialogo.confirmar("¿Te rindes?", { titulo: "Rendirse", aceptar: "Rendirme", peligro: true }))) return;
    if (online) {
      const { error } = await supa.rpc("ajedrez_rendirse", { p_id: online.id });
      if (error) { mensaje("No se pudo registrar la rendición. Inténtalo otra vez."); return; }
    }
    partidaId += 1; pensando = false;
    terminar(`Te rendiste. ${rival.nombre} gana.`, "pierde");
  });

  /* --- Contra otros jugadores ----------------------------------------------
     Las partidas viven en la tabla ajedrez_partidas (scratchpad/ajedrez_pvp.sql).
     Cada jugada se manda con una función del servidor que comprueba el turno; el
     otro navegador la recibe por Realtime y, como respaldo, por consulta cada pocos
     segundos. El resultado de cada partida lo anota cada jugador a partir de la fila
     guardada, una sola vez por partida. */
  let supa = null;
  let miId = null;
  let jugadores = [];
  let partidas = [];
  let presentes = new Set();
  let enLinea = false;
  let temporizador = null;
  let aplazado = null;
  let registradas = new Set();
  try { registradas = new Set(JSON.parse(localStorage.getItem(CLAVE_REGISTRADAS) || "[]")); } catch (err) { registradas = new Set(); }

  function esc(t) {
    return String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function refrescarVistas() {
    const pvp = modo === "jugadores";
    modoMaquinaEl.classList.toggle("hidden", pvp);
    modoJugadoresEl.classList.toggle("hidden", !pvp || !!online);
    colorLabelEl.classList.toggle("hidden", pvp);
    controlesEl.classList.toggle("hidden", pvp && !online);
    zonaEl.classList.toggle("hidden", pvp && !online);
    cerrarOnlineEl.classList.toggle("hidden", !online);
    revanchaEl.classList.toggle("hidden", !online || !terminado);
    document.querySelectorAll(".aj-modo").forEach(b => b.classList.toggle("activo", b.dataset.modo === modo));
  }

  function nombreOponente(f) { return f.blancas === miId ? f.nombre_negras : f.nombre_blancas; }
  function idOponente(f) { return f.blancas === miId ? f.negras : f.blancas; }
  function turnoDe(f) { return f.jugadas.length % 2 === 0 ? f.blancas : f.negras; }
  function parseJugada(t) { return { from: t.slice(0, 2), to: t.slice(2, 4), promotion: t[4] || undefined }; }

  function textoResultado(f) {
    if (f.resultado === "tablas") return "Tablas";
    const gane = (f.resultado === "blancas") === (f.blancas === miId);
    const como = f.motivo === "mate" ? "por jaque mate" : "por rendición";
    return gane ? `Ganaste ${como}` : `Perdiste ${como}`;
  }

  function pintarPvp() {
    if (!supa) return;
    const abiertas = partidas.filter(f => f.estado === "pendiente" || f.estado === "en_curso");
    const recibidos = abiertas.filter(f => f.estado === "pendiente" && f.retador !== miId);
    const enviados = abiertas.filter(f => f.estado === "pendiente" && f.retador === miId);
    const enCurso = abiertas.filter(f => f.estado === "en_curso");
    const terminadas = partidas.filter(f => f.estado === "terminada").slice(0, 5);
    const ocupadosRev = new Set(abiertas.map(idOponente));
    let html = "";
    if (recibidos.length) {
      html += `<h3 class="aj-pvp-titulo">Te retaron</h3>` + recibidos.map(f => `
        <div class="aj-pvp-fila aj-pvp-aviso">
          <span><strong>${esc(nombreOponente(f))}</strong> te reta a una partida</span>
          <span><button type="button" class="aj-boton" data-aceptar="${f.id}">Aceptar</button> <button type="button" class="aj-boton" data-rechazar="${f.id}">Rechazar</button></span>
        </div>`).join("");
    }
    if (enCurso.length) {
      html += `<h3 class="aj-pvp-titulo">En curso</h3>` + enCurso.map(f => `
        <div class="aj-pvp-fila">
          <span><strong>${esc(nombreOponente(f))}</strong> · ${turnoDe(f) === miId ? "te toca a ti" : "le toca a él"} · ${f.jugadas.length} jugadas</span>
          <button type="button" class="aj-boton" data-abrir="${f.id}">Abrir</button>
        </div>`).join("");
    }
    if (enviados.length) {
      html += `<h3 class="aj-pvp-titulo">Esperando respuesta</h3>` + enviados.map(f => `
        <div class="aj-pvp-fila">
          <span>Reto a <strong>${esc(nombreOponente(f))}</strong></span>
          <button type="button" class="aj-boton" data-cancelar="${f.id}">Cancelar</button>
        </div>`).join("");
    }
    if (terminadas.length) {
      html += `<h3 class="aj-pvp-titulo">Últimas partidas</h3>` + terminadas.map(f => `
        <div class="aj-pvp-fila">
          <span>contra <strong>${esc(nombreOponente(f))}</strong> · ${esc(textoResultado(f))}</span>
          <span><button type="button" class="aj-boton" data-abrir="${f.id}">Ver</button> <button type="button" class="aj-boton" data-revancha="${f.id}" ${ocupadosRev.has(idOponente(f)) ? "disabled" : ""}>Revancha</button></span>
        </div>`).join("");
    }
    pvpPartidasEl.innerHTML = html;

    const ocupados = new Set(abiertas.map(idOponente));
    pvpJugadoresEl.innerHTML = jugadores.length ? jugadores.map(j => `
      <div class="aj-pvp-fila">
        <span><i class="aj-punto ${presentes.has(j.user_id) ? "on" : ""}" title="${presentes.has(j.user_id) ? "En línea" : "Desconectado"}"></i> ${esc(j.username)}</span>
        <button type="button" class="aj-boton" data-retar="${j.user_id}" ${ocupados.has(j.user_id) ? "disabled" : ""}>${ocupados.has(j.user_id) ? "Partida abierta" : "Retar"}</button>
      </div>`).join("") : `<p class="aj-ayuda">No hay otros jugadores con cuenta todavía.</p>`;
  }

  async function cargarJugadores() {
    const { data } = await supa.rpc("ajedrez_jugadores");
    jugadores = data || [];
    pintarPvp();
  }

  async function cargarPartidas() {
    if (!supa) return;
    const { data, error } = await supa.from("ajedrez_partidas").select("*").order("actualizada", { ascending: false }).limit(40);
    if (error) return;
    partidas = data || [];
    if (online) {
      const f = partidas.find(x => x.id === online.id);
      if (f) aplicarRemoto(f);
    }
    pintarPvp();
    registrarPendientes();
  }

  function programarCarga() {
    clearTimeout(aplazado);
    aplazado = setTimeout(cargarPartidas, 150);
  }

  /* Anota en el ranking las partidas terminadas de los últimos días que aún no
     se anotaron (una vez por partida, aunque se abra desde otro navegador). */
  async function registrarPendientes() {
    if (!window.MjStats || !Chess) return;
    const limite = Date.now() - 3 * 86400000;
    for (const f of partidas) {
      if (f.estado !== "terminada" || !f.resultado || registradas.has(f.id)) continue;
      if (new Date(f.actualizada).getTime() < limite) { registradas.add(f.id); continue; }
      const miColor = f.blancas === miId ? "w" : "b";
      const g = new Chess();
      let mias = 0; let capturas = 0;
      for (const t of f.jugadas) {
        let m = null;
        try { m = g.move(parseJugada(t)); } catch (err) { break; }
        if (m && m.color === miColor) { mias += 1; if (m.captured) capturas += 1; }
      }
      const resultado = f.resultado === "tablas" ? "tablas" : ((f.resultado === "blancas") === (miColor === "w") ? "gana" : "pierde");
      const min = {};
      if (resultado === "gana" && f.motivo === "mate") min.mate = Math.max(1, mias);
      const res = await MjStats.registrar("ajedrez", "j-" + idOponente(f), resultado, { suma: { jugadas: mias, capturas }, min });
      if (!res.guardado) return; // se reintenta en la siguiente consulta
      registradas.add(f.id);
      try { localStorage.setItem(CLAVE_REGISTRADAS, JSON.stringify([...registradas].slice(-200))); } catch (err) { /* sin almacenamiento */ }
      cargarRanking();
    }
  }

  /* Pone en el tablero la partida guardada desde cero. */
  function abrirOnline(f) {
    if (!Chess) return;
    modo = "jugadores";
    if (window.MusicaPaginas) MusicaPaginas.partida(f.estado === "en_curso" || f.estado === "activa");
    ocultarVictoria();
    online = { id: f.id, oponente: idOponente(f) };
    iniciada = true;
    jugarCapaEl.classList.add("hidden");
    detenerReloj();
    rival = { id: "jugador", nombre: nombreOponente(f), dificultad: "Jugador", frases: null };
    partidaId += 1;
    limpiarArrastre();
    juego = new Chess();
    colorJugador = f.blancas === miId ? "w" : "b";
    seleccion = null; ultimaJugada = null; pensando = false; terminado = false;
    capturadas = { w: [], b: [] };
    comentarioEl.textContent = "";
    for (const t of f.jugadas) {
      try { const h = juego.move(parseJugada(t)); registrarCaptura(h); ultimaJugada = { from: h.from, to: h.to }; } catch (err) { break; }
    }
    rivalActualEl.textContent = `Contra ${rival.nombre} · Jugador`;
    rendirseEl.disabled = f.estado !== "en_curso";
    refrescarVistas();
    pintarTablero(); pintarLaterales();
    mensaje(colorJugador === "w" ? "Te toca." : `Esperando a ${rival.nombre} pi pu pi pu`);
    if (f.estado === "terminada") { terminado = true; mensaje(`${textoResultado(f)}.`); rendirseEl.disabled = true; revanchaEl.classList.remove("hidden"); }
    else actualizarEstado();
    document.querySelector(".aj-zona").scrollIntoView({ block: "nearest" });
  }

  /* Pone al día la partida abierta con lo que hay guardado (jugadas nuevas del
     rival o final de la partida). */
  function aplicarRemoto(f) {
    if (!online || f.id !== online.id || !juego || pensando) return;
    const hechas = juego.history().length;
    if (f.jugadas.length > hechas) {
      for (let i = hechas; i < f.jugadas.length; i++) {
        try { jugar(parseJugada(f.jugadas[i]), true); } catch (err) { abrirOnline(f); return; }
      }
    } else if (f.jugadas.length < hechas) {
      abrirOnline(f);
      return;
    }
    if (f.estado === "terminada" && !terminado) {
      if (f.motivo === "rendicion") {
        const gane = (f.resultado === "blancas") === (f.blancas === miId);
        terminar(gane ? `${rival.nombre} se rindió. Ganaste.` : `Te rendiste. ${rival.nombre} gana.`, gane ? "gana" : "pierde");
      } else {
        const gane = (f.resultado === "blancas") === (f.blancas === miId);
        terminar(`${textoResultado(f)}.`, f.resultado === "tablas" ? "tablas" : (gane ? "gana" : "pierde"));
      }
    }
  }

  async function enviarJugada(hecha) {
    if (!online || !hecha) return;
    const fin = juego.isCheckmate() ? "mate" : (juego.isDraw() ? "tablas" : null);
    pensando = true;
    const { error } = await supa.rpc("ajedrez_mover", {
      p_id: online.id,
      p_jugada: hecha.from + hecha.to + (hecha.promotion || ""),
      p_fin: fin
    });
    pensando = false;
    if (error) {
      // La jugada no llegó: se vuelve a lo que dice el servidor.
      mensaje("No se pudo enviar la jugada. Se restaura la partida.");
      const { data } = await supa.from("ajedrez_partidas").select("*").eq("id", online.id).maybeSingle();
      if (data) abrirOnline(data);
      return;
    }
    cargarPartidas();
  }

  async function accion(rpc, args) {
    const { error } = await supa.rpc(rpc, args);
    if (error) dialogo.avisar(error.message || "No se pudo completar la acción.");
    await cargarPartidas();
  }

  function suscribir() {
    try {
      supa.channel("ajedrez-partidas")
        .on("postgres_changes", { event: "*", schema: "public", table: "ajedrez_partidas" }, programarCarga)
        .subscribe();
      // Solo se ve en línea a quien es de tu Side (canal por Side, js/presencia.js); sin ese ayudante no se muestra a nadie
      if (typeof presenciaPorLado === "function") {
        const pres = presenciaPorLado(supa, "ajedrez-presencia", miId, () => { presentes = new Set(Object.keys(pres.estado())); pintarPvp(); }, () => ({ en: Date.now() }));
      }
    } catch (err) { /* sin tiempo real: queda la consulta periódica */ }
    temporizador = setInterval(() => { if (modo === "jugadores" && !document.hidden) cargarPartidas(); }, 4000);
    document.addEventListener("visibilitychange", () => { if (modo === "jugadores" && !document.hidden) cargarPartidas(); });
  }

  async function iniciarOnline() {
    if (enLinea) { cargarJugadores(); cargarPartidas(); return; }
    pvpAvisoEl.textContent = "Conectando pi pu pi pu";
    try {
      const sesion = window.MjStats ? (await MjStats.cargarSesion()).sesion : null;
      if (!sesion) { pvpAvisoEl.textContent = "Inicia sesión (arriba a la derecha) para jugar contra otros jugadores."; return; }
      miId = sesion.user.id;
      supa = await fichasCliente();
      enLinea = true;
      pvpAvisoEl.textContent = "Reta a alguien de la lista. Cuando acepte, la partida queda abierta aunque cierres la página: las jugadas esperan a su turno.";
      try { await supa.rpc("ajedrez_caducar"); } catch (err) { /* aún sin el SQL de caducidad */ }
      await Promise.all([cargarJugadores(), cargarPartidas()]);
      suscribir();
    } catch (err) {
      pvpAvisoEl.textContent = "No se pudo conectar. Revisa tu conexión y que el SQL de ajedrez_pvp esté corrido.";
    }
  }

  document.querySelectorAll(".aj-modo").forEach(b => b.addEventListener("click", () => {
    modo = b.dataset.modo;
    if (modo === "jugadores") {
      if (!online) { juego = null; terminado = false; }
      iniciarOnline();
    }
    refrescarVistas();
  }));

  cerrarOnlineEl.addEventListener("click", () => {
    ocultarVictoria();
    if (window.MusicaPaginas) MusicaPaginas.partida(false);
    online = null; juego = null; partidaId += 1; limpiarArrastre();
    refrescarVistas();
    cargarPartidas();
  });

  revanchaEl.addEventListener("click", async () => {
    if (!online || !supa) return;
    const id = online.id;
    revanchaEl.disabled = true;
    await accion("ajedrez_revancha", { p_id: id });
    revanchaEl.disabled = false;
    cerrarOnlineEl.click();
  });

  modoJugadoresEl.addEventListener("click", async ev => {
    const b = ev.target.closest("button");
    if (!b || !supa) return;
    const d = b.dataset;
    if (d.retar) { b.disabled = true; await accion("ajedrez_retar", { p_rival: d.retar }); }
    else if (d.aceptar) { await accion("ajedrez_responder", { p_id: d.aceptar, p_aceptar: true }); const f = partidas.find(x => x.id === d.aceptar); if (f && f.estado === "en_curso") abrirOnline(f); }
    else if (d.rechazar) await accion("ajedrez_responder", { p_id: d.rechazar, p_aceptar: false });
    else if (d.revancha) await accion("ajedrez_revancha", { p_id: d.revancha });
    else if (d.cancelar) await accion("ajedrez_rendirse", { p_id: d.cancelar });
    else if (d.abrir) { const f = partidas.find(x => x.id === d.abrir); if (f) abrirOnline(f); }
  });

  function irAJugadores() {
    if (location.hash !== "#jugadores") return;
    if (modo !== "jugadores") document.querySelector('.aj-modo[data-modo="jugadores"]').click();
    else if (online && terminado) cerrarOnlineEl.click();
    else if (supa) cargarPartidas();
  }
  window.addEventListener("hashchange", irAJugadores);
  irAJugadores();

  if (window.MjMusica) MjMusica.iniciar(MUSICA_FONDO, { volumen: 0.35 });
  pintarRivales();
  mensaje("Cargando el tablero pi pu pi pu");
  import("https://cdn.jsdelivr.net/npm/chess.js@1.0.0/+esm")
    .then(mod => { Chess = mod.Chess; mensaje("Elige a un rival para empezar."); })
    .catch(() => mensaje("No se pudo cargar el motor de ajedrez. Revisa tu conexión a internet y recarga."));
})();
