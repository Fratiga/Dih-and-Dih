/* =============================================================================
   CIRCO ESTRELLADO — el pabellón de las bestias (el número de los animales)
   Los personajes están en la pista (el tablero). Las jaulas quedan detrás y solo se ven por las cámaras.
   Cuatro puestos: vigilante (cámaras), cuidador (cebos), seguridad (palancas) y combatiente (pelea en la pista).
   Las bestias se mueven solas con reglas fijas. El estado verdadero solo lo tiene el DJ; a los jugadores les llega
   «vista(estado)», con lo que se haya mirado.
============================================================================= */
(function () {
  "use strict";
  const C = window.CircoJuegos;
  const { elige, imagen, texto, circulo, caja, ficha } = C.util;
  const TINTA = "#efe4c8", ROJO = "#c4524b", VERDE = "#549a62", LATON = "#b99a52", BORDE = "#5d4a22";
  const S = 40, ANCHO = 22 * S, ALTO = 17 * S;          // la imagen de las jaulas mide 22 × 17 casillas
  const FONDO = "assets/circo/jaulas.webp";

  // Salas y jaulas en casillas. «camara» es la sala que las enseña; x, y es donde se dibuja quien está dentro
  const NODOS = {
    nave: { n: "Nave", camara: "nave", x: 16, y: 4.6, zonas: [[18, 1, 21, 3], [12, 3, 21, 6], [12, 6, 15, 8]] },
    celdas: { n: "Celdas", camara: "celdas", x: 5, y: 10, zonas: [[1, 1, 9, 11]] },
    cruce: { n: "Cruce", camara: "cruce", x: 12.5, y: 12.5, zonas: [[12, 8, 13, 13], [10, 12, 14, 13]] },
    foso: { n: "Foso", camara: "foso", x: 17.5, y: 12.6, circulo: [17.5, 12.45, 3.55] },
    trastienda: { n: "Trastienda", camara: "trastienda", x: 8, y: 14, zonas: [[1, 12, 4, 16], [6, 12, 10, 16]] },
    escalera: { n: "Escalera", camara: "escalera", x: 5, y: 13.3, zonas: [[4, 11, 6, 17]] },
    pista: { n: "Pista", x: 12, y: 15.2, zonas: [[10.6, 14, 13.6, 16.6]] },
    bosque: { n: "Bosque", x: 19.5, y: 1.2, zonas: [[18, 0, 21, 3]] },
    j_hugo: { n: "Jaula de Hugo", camara: "nave", x: 16.5, y: 2, zonas: [[15, 1, 18, 3]] },
    j_toribio: { n: "Jaula de Toribio", camara: "nave", x: 16.5, y: 7, zonas: [[15, 6, 18, 8]] },
    j_otto: { n: "Jaula de Otto", camara: "nave", x: 19.5, y: 7, zonas: [[18, 6, 21, 8]] },
    j_obdulio: { n: "Jaula de Obdulio", camara: "celdas", x: 6, y: 6, zonas: [[5, 5, 7, 7]] },
    j_wenceslao: { n: "Jaula de Wenceslao", camara: "celdas", x: 6, y: 8, zonas: [[5, 7, 7, 9]] },
    j_prudencio: { n: "Jaula de Prudencio", camara: "nave", x: 13.5, y: 2, zonas: [[12, 1, 15, 3]] },
    j_arsenio: { n: "Jaula de Arsenio", camara: "celdas", x: 4, y: 2, zonas: [[3, 1, 5, 3]] },
    j_sinforoso: { n: "Jaula de Sinforoso", camara: "celdas", x: 6, y: 2, zonas: [[5, 1, 7, 3]] },
    j_clodoveo: { n: "Jaula de Clodoveo", camara: "celdas", x: 6, y: 4, zonas: [[5, 3, 7, 5]] },
    j_nemesio: { n: "Jaula de Nemesio", camara: "celdas", x: 4, y: 6, zonas: [[3, 5, 5, 7]] },
  };
  // Las altas paran hasta a Toribio. Sin id es un paso sin compuerta
  const PASOS = [["S1", "nave", "bosque", 1], ["G1", "celdas", "nave"], ["G2", "nave", "cruce"], ["G3", "cruce", "foso"], ["G4", "cruce", "trastienda"],
    ["G5", "celdas", "escalera"], ["G6", "escalera", "pista", 1], ["G7", "foso", "pista", 1], [null, "trastienda", "escalera"],
    [null, "j_hugo", "nave"], [null, "j_toribio", "nave"], [null, "j_otto", "nave"], [null, "j_obdulio", "celdas"], [null, "j_wenceslao", "celdas"],
    [null, "j_prudencio", "nave"], [null, "j_arsenio", "celdas"], [null, "j_sinforoso", "celdas"], [null, "j_clodoveo", "celdas"], [null, "j_nemesio", "celdas"]]
    .map(a => ({ id: a[0], de: a[1], a: a[2], alta: !!a[3] }));
  // Dónde se dibuja cada compuerta: centro, giro, largo y sitio de su rótulo
  const PUERTAS = {
    S1: [19.5, 3, "h", 2.4, 0, .6], G1: [10, 4.95, "v", 1.9, .8, 0], G2: [12.5, 8, "h", .9, 1.3, 0], G3: [14, 12.5, "v", 1.2, .8, 0],
    G4: [10, 12.5, "v", 1.2, .8, 0], G5: [5, 11, "h", 1.9, -1.6, 0], G6: [5, 15.7, "h", 1.9, 0, -.6], G7: [17.5, 9.45, "h", 1.6, 0, -.6],
  };
  const ABIERTAS = ["G1", "G3", "G5"];                  // así empieza la función
  const CAMARAS = { nave: "Nave", celdas: "Celdas", foso: "Foso", cruce: "Cruce", escalera: "Escalera", trastienda: "Trastienda" };
  const CHAPAS = { nave: [15, 4.3], celdas: [2, 8.6], foso: [17.5, 15], cruce: [12.6, 10.4], escalera: [5, 12], trastienda: [8, 14.9] };
  // Cada cebo atrae a dos. «salas» son las que anda por turno; «alterna», un turno sí y otro no
  const BESTIAS = {
    toribio: { n: "Toribio", cebo: "grillos", entra: 1, salas: 2, alterna: true, salta: true, pv: 85, ca: 16, lado: 1 },
    prudencio: { n: "Prudencio", cebo: "grillos", entra: 1, salas: 1, pv: 70, ca: 15, lado: 1 },
    hugo: { n: "Hugo", cebo: "carne", entra: 2, salas: 1, pv: 170, ca: 16, lado: 2 },
    jovita: { n: "Jovita", entra: 3, salas: 0, pv: 35, ca: 15, lado: 1 },          // está en la pista desde el principio
    sinforoso: { n: "Sinforoso", cebo: "farol", entra: 3, salas: 1, salta: true, vuela: true, pv: 85, ca: 15, lado: 2 },
    otto: { n: "Otto", cebo: "farol", entra: 4, salas: 1, salta: true, vuela: true, pv: 95, ca: 15, lado: 2 },
    clodoveo: { n: "Clodoveo", cebo: "carne", entra: 5, salas: 2, pv: 80, ca: 16, lado: 2 },
    obdulio: { n: "Obdulio", cebo: "melaza", entra: 6, salas: 1, empuja: true, pv: 95, ca: 16, lado: 2 },
    arsenio: { n: "Arsenio", cebo: "metal", entra: 7, salas: 2, alterna: true, salta: true, vuela: true, pv: 55, ca: 16, lado: 1 },
    wenceslao: { n: "Wenceslao", cebo: "metal", entra: 8, salas: 1, pv: 85, ca: 17, lado: 2 },
    nemesio: { n: "Nemesio", cebo: "melaza", entra: 9, salas: 1, escupe: true, pv: 90, ca: 15, lado: 2 },
  };
  const casa = id => (id === "jovita" ? "pista" : "j_" + id);
  const CEBOS = { carne: "Carne", grillos: "Grillos", farol: "Farol", melaza: "Melaza", metal: "Metal" };
  const PUESTOS = { vigilante: "Vigilante", cuidador: "Cuidador", seguridad: "Seguridad", combatiente: "Combatiente" };
  //              cámaras palancas aguante-contra-Obdulio sabotaje-desde-la-ronda rondas-en-que-Melquíades-llama cebos-por-ronda
  const DIF = [[3, 4, 3, 99, [3, 6], 2], [3, 4, 3, 99, [3, 6], 2], [3, 4, 3, 9, [2, 5, 8], 2], [3, 3, 2, 8, [2, 5, 8], 2], [2, 3, 2, 7, [2, 4, 6, 9], 2], [2, 2, 2, 5, [2, 4, 6, 9], 1], [2, 2, 1, 3, [2, 3, 5, 7, 9], 1]]
    .map(a => ({ camaras: a[0], palancas: a[1], aguanta: a[2], sabotea: a[3], llama: a[4], cebos: a[5] }));
  const LIMITE = 5;                                     // incidentes con los que se cancela la función
  const ULTIMA = 12;                                     // al acabar esta ronda Melquíades baja el telón

  const vecinos = n => PASOS.filter(p => p.de === n || p.a === n).map(p => ({ paso: p, a: p.de === n ? p.a : p.de }));
  // En una jaula solo entra su dueña
  const puede = (id, v) => !v.a.startsWith("j_") || v.a === casa(id);
  // Las que saltan o vuelan pasan las compuertas bajas
  const salta = (id, paso) => !paso.alta && !!BESTIAS[id].salta;
  // ¿Le deja pasar la compuerta? Obdulio y Nemesio cuentan todas como camino porque las estropean
  const pasa = (e, id, paso) => !paso.id || !!BESTIAS[id].empuja || !!BESTIAS[id].escupe || e.puertas[paso.id] !== "cerrada" || salta(id, paso);
  // Pasos hasta la meta más cercana
  function distancia(id, desde, metas, vale) {
    const visto = { [desde]: 0 }, cola = [desde];
    while (cola.length) {
      const n = cola.shift();
      if (metas.includes(n)) return visto[n];
      if (n === "pista" || n === "bosque") continue;     // fuera de las jaulas no se sigue
      for (const v of vecinos(n)) if (visto[v.a] === undefined && puede(id, v) && (!vale || vale(v))) { visto[v.a] = visto[n] + 1; cola.push(v.a); }
    }
    return 99;
  }

  function nuevo(dif, personajes) {
    const e = {
      personajes: (personajes || []).slice(), eventos: {}, hubo: {}, avisos: [],
      v: 4, dif, ronda: 1, incidentes: 0, fin: null, puertas: {}, bestias: {}, cebos: [], reserva: {}, vistas: {}, previsto: null,
      rota: null, humo: null, red: null, silbato: null, gasto: null,
    };
    PASOS.forEach(p => { if (p.id) e.puertas[p.id] = ABIERTAS.includes(p.id) ? "abierta" : "cerrada"; });
    Object.keys(BESTIAS).forEach(id => {
      e.bestias[id] = { en: casa(id), estado: id === "jovita" ? "suelta" : "jaula", herida: false, empuja: 0, salio: false, come: false, frenada: false, por: "foso" };
    });
    Object.keys(CEBOS).forEach(k => { e.reserva[k] = 7; });
    entran(e);
    renovar(e);
    return e;
  }
  function renovar(e) {
    const d = DIF[e.dif];
    e.gasto = { camaras: d.camaras, palancas: d.palancas + (e.bestias.jovita.estado === "amiga" ? 1 : 0), cebo: d.cebos, arrastre: 1, prever: 1 };
    e.previsto = null;
  }
  const quitarCebo = (e, tipo, en) => { e.cebos = e.cebos.filter(c => !(c.tipo === tipo && c.en === en)); };
  function entran(e) {
    Object.entries(BESTIAS).forEach(([id, B]) => {
      const b = e.bestias[id];
      if (B.entra !== e.ronda || b.estado !== "jaula") return;
      b.estado = "suelta";
      quitarCebo(e, B.cebo, casa(id));                   // si le dejaron comida antes de salir, se la come
    });
  }

  /* ------------------------------------------------------------ los dos eventos de la pista */
  // Toribio anuncia un salto que se puede parar entre varios. Sinforoso agarra a alguien y se lo quiere llevar.
  // Cada uno ocurre una sola vez por función y se resuelve en el siguiente «Mover bestias»
  const NECESITA = [1, 1, 2, 2, 2, 2, 3];               // intervenciones para que Toribio no salte, según la dificultad
  const INTERVENCIONES = { grillos: "Grillos", trato: "Trato", interponer: "Se interpone", reja: "Reja", zafa: "Se zafó", red: "Red", farol: "Farol", esquiva: "Lo esquiva" };
  const dados = (n, caras) => Array.from({ length: n }, () => 1 + Math.floor(Math.random() * caras)).reduce((a, b) => a + b, 0);
  function llegada(e, id, dicho) {
    if ((id !== "toribio" && id !== "sinforoso") || e.hubo[id]) return;
    e.hubo[id] = true;
    const quienes = e.personajes.length ? e.personajes.slice() : ["alguien"];
    if (id === "toribio") {
      const objetivos = [];
      while (quienes.length && objetivos.length < 2) objetivos.push(quienes.splice(dados(1, quienes.length) - 1, 1)[0]);
      e.eventos.toribio = { objetivos, real: elige(objetivos), hechas: {}, visto: false };
      dicho.push({ texto: `Toribio infla la garganta. Mira a ${objetivos.join(" y a ")}.`, evento: true });
    } else {
      const presa = elige(quienes);
      e.eventos.sinforoso = { presa, primera: presa, hechas: {} };
      dicho.push({ texto: `Sinforoso se lanza sobre ${presa}. Salvación de Fuerza CD 15.`, evento: true });
    }
  }
  // Cuántas de las hechas cuentan contra el salto. Interponerse y la reja solo valen ante el objetivo de verdad
  const cuentan = ev => Object.entries(ev.hechas).filter(([tipo, ante]) => (tipo !== "interponer" && tipo !== "reja") || ante === ev.real).length;
  const lengua = () => `${dados(1, 20) + 7} para impactar, ${dados(1, 10) + 4} de daño y arrastra 10 pies`;
  const colmillos = () => `${dados(1, 20) + 7} para impactar, ${dados(2, 8) + 4} de daño`;
  // Antes de que nadie ande. Devuelve las que esta ronda ya no se mueven
  function resolver(e, dicho) {
    const quietas = new Set();
    for (const id of ["toribio", "sinforoso"]) {
      const ev = e.eventos[id], b = e.bestias[id];
      if (b.estado !== "suelta" || b.en !== "pista") { delete e.eventos[id]; continue; }
      if (!ev) {
        // Ya pasado su momento, ataca a quien la tenga frenada
        if (!e.hubo[id] || !b.frenada) continue;
        const texto = id === "sinforoso" ? `Sinforoso muerde a quien lo frena. ${colmillos()}.`
          : dados(1, 6) >= 5 ? `Toribio salta sobre quien lo frena. Destreza CD 15 o ${dados(4, 6)} de daño.`
          : `Toribio ataca con la lengua a quien lo frena. ${lengua()}.`;
        dicho.push({ texto, evento: true });
        continue;
      }
      quietas.add(id);
      if (id === "toribio") {
        const n = cuentan(ev), falta = NECESITA[e.dif] - n;
        if (falta <= 0) {
          b.en = b.por; b.frenada = false;
          dicho.push({ texto: "Toribio se distrae y no salta. Vuelve a las jaulas.", evento: true });
        } else {
          const ventaja = n > 0 && falta === 1 ? " con ventaja" : "";
          dicho.push({ texto: `Toribio salta sobre ${ev.real}. Destreza CD 15${ventaja} o ${dados(4, 6)} de daño contundente.`, evento: true });
        }
        delete e.eventos[id];
        continue;
      }
      const suelta = !!ev.hechas.zafa, sujeto = !!ev.hechas.red || !!ev.hechas.farol || (suelta && b.frenada);
      if (sujeto && suelta) {
        dicho.push({ texto: "Sinforoso pierde la presa y se queda en la pista.", evento: true });
        delete e.eventos[id];
      } else if (sujeto) {
        dicho.push({ texto: `Sinforoso sigue apretando a ${ev.presa} y muerde. ${colmillos()}.`, evento: true });
        ev.hechas = {};                                  // la ronda que viene vuelve a intentar despegar
      } else {
        if (!suelta) {
          const n = dados(2, 6);
          dicho.push({ texto: `Sinforoso despega con ${ev.presa}. ${ev.presa} cae, recibe ${n} de daño y queda derribado.`, evento: true, de: ev.presa, dano: n, derribado: true });
        }
        delete e.eventos[id];
        escapa(e, id, "publico", dicho);
      }
    }
    return quietas;
  }
  // Una intervención. El DJ la marca o la quita; un jugador solo gasta lo de su puesto
  function intervenir(e, puesto, acc, libre) {
    const ev = e.eventos[acc.quien], tipo = acc.tipo;
    if (!ev) return false;
    const valen = acc.quien === "toribio" ? ["grillos", "trato", "interponer", "reja"] : ["esquiva", "zafa", "red", "farol"];
    if (!valen.includes(tipo)) return false;
    const conAnte = tipo === "interponer" || tipo === "reja";
    if (conAnte && !ev.objetivos.includes(acc.ante)) return false;
    if (tipo === "esquiva") {
      if (!libre) return false;
      ev.presa = ev.presa === "Jovita" ? ev.primera : "Jovita";
      if (ev.presa === "Jovita") e.avisos.push({ texto: "Sinforoso se enrosca en Jovita y abre las alas." });
      return true;
    }
    if (ev.hechas[tipo]) {                               // ninguna se repite
      if (!libre) return false;
      if (conAnte && ev.hechas[tipo] !== acc.ante) ev.hechas[tipo] = acc.ante; else delete ev.hechas[tipo];
      return true;
    }
    if (!libre) {
      const cebo = tipo === "grillos" || tipo === "farol", palanca = tipo === "reja" || tipo === "red";
      if (cebo && !(puesto === "cuidador" && e.gasto.cebo > 0 && e.reserva[tipo] > 0)) return false;
      if (palanca && !(puesto === "seguridad" && e.gasto.palancas > 0)) return false;
      if (!cebo && !palanca) return false;
      if (cebo) { e.gasto.cebo--; e.reserva[tipo]--; } else e.gasto.palancas--;
    }
    ev.hechas[tipo] = conAnte ? acc.ante : true;
    return true;
  }

  /* ------------------------------------------------------------ cómo se mueven */
  // Devuelve a qué sitio quiere ir una bestia suelta
  function quiere(e, id) {
    const b = e.bestias[id], B = BESTIAS[id], aqui = b.en, libre = v => pasa(e, id, v.paso);
    const hacia = (metas, vale) => {
      if (metas.includes(aqui)) return aqui;
      const l = vecinos(aqui).filter(v => puede(id, v) && (!vale || vale(v))).map(v => ({ v, d: distancia(id, v.a, metas, vale) })).filter(x => x.d < 99);
      if (!l.length) return aqui;
      const min = Math.min(...l.map(x => x.d));
      return elige(l.filter(x => x.d === min)).v.a;
    };
    const cebo = e.cebos.filter(c => c.tipo === B.cebo).map(c => ({ c, d: distancia(id, aqui, [c.en]) })).sort((x, y) => x.d - y.d)[0];
    if (cebo && cebo.d <= 2) return hacia([cebo.c.en]);
    if (e.silbato === id) return hacia(["pista"]);
    const fuera = ["pista", "bosque"];
    // Rodea las compuertas cerradas; si no hay por dónde, se queda pegada a la más cercana
    return distancia(id, aqui, fuera, libre) < 99 ? hacia(fuera, libre) : hacia(fuera);
  }
  function pasosDe(e, id) {
    const B = BESTIAS[id];
    if (B.alterna && (e.ronda - B.entra) % 2) return 0;
    return id === "hugo" && e.bestias.hugo.herida ? 2 : B.salas;
  }
  const escapa = (e, id, donde, dicho) => {
    e.bestias[id].estado = "fuera"; e.incidentes++;
    dicho.push({ texto: donde === "publico" ? `${BESTIAS[id].n} salta a las gradas.` : `${BESTIAS[id].n} se escapa al bosque.`, incidente: true });
  };
  // Si donde está hay de lo suyo, se para a comerlo. En su jaula, después de haber salido, cae la reja
  function comer(e, id, dicho) {
    const b = e.bestias[id], tipo = BESTIAS[id].cebo;
    if (!tipo || !e.cebos.some(c => c.tipo === tipo && c.en === b.en)) return false;
    // La reja solo cae si ya había salido. Si no, se lo come y pierde el turno, como en cualquier sitio
    if (b.en === casa(id) && b.salio) { b.estado = "calma"; dicho.push({ texto: "Cae una reja." }); }
    else b.come = true;
    quitarCebo(e, tipo, b.en);
    return true;
  }
  // Las bestias actúan (iniciativa 10) y empieza la ronda siguiente. Devuelve lo que se cuenta en el chat
  function mover(e) {
    const dicho = [];
    if (e.fin) return dicho;
    const d = DIF[e.dif];
    e.humo = null;
    e.avisos = [];
    const quietas = resolver(e, dicho);
    for (const id of Object.keys(BESTIAS)) {
      const b = e.bestias[id];
      if (id === "jovita" || b.estado !== "suelta" || quietas.has(id)) continue;
      // En la pista, a la que nadie frene se va a las gradas
      if (b.en === "pista") { if (!b.frenada) escapa(e, id, "publico", dicho); continue; }
      if (BESTIAS[id].vuela && e.red === b.en) continue;   // las redes del techo
      if (b.come) { b.come = false; continue; }
      if (comer(e, id, dicho)) { if (b.come) b.come = false; continue; }
      for (let k = 0; k < pasosDe(e, id); k++) {
        const meta = quiere(e, id);
        if (meta === b.en) break;
        const paso = vecinos(b.en).find(v => v.a === meta).paso;
        const estado = paso.id ? e.puertas[paso.id] : "abierta";
        if (estado === "cerrada" && !salta(id, paso)) {
          if (BESTIAS[id].empuja && ++b.empuja >= d.aguanta) { e.puertas[paso.id] = "rota"; b.empuja = 0; dicho.push({ texto: "Algo rompe una compuerta." }); }
          else if (BESTIAS[id].empuja) dicho.push({ texto: "Algo empuja una compuerta." });
          else if (BESTIAS[id].escupe) { e.puertas[paso.id] = "dañada"; dicho.push({ texto: "Algo sisea en una compuerta." }); }
          break;
        }
        if (estado === "dañada") e.puertas[paso.id] = "rota";
        const desde = b.en;
        if (desde === casa(id)) b.salio = true;
        b.en = meta; b.empuja = 0;
        if (meta === "bosque") { escapa(e, id, "bosque", dicho); break; }
        if (meta === "pista") { b.por = desde === "foso" ? "foso" : "escalera"; b.frenada = false; dicho.push({ texto: `${BESTIAS[id].n} sale a la pista.` }); llegada(e, id, dicho); break; }
        if (comer(e, id, dicho)) break;
      }
      if (id === "wenceslao" && NODOS[b.en].camara) e.humo = NODOS[b.en].camara;
    }
    // Jovita, mientras no esté de tu lado, tira de una palanca
    if (e.ronda >= BESTIAS.jovita.entra && e.bestias.jovita.estado === "suelta") {
      const cerradas = Object.keys(e.puertas).filter(k => e.puertas[k] === "cerrada");
      if (cerradas.length) { e.puertas[elige(cerradas)] = "abierta"; dicho.push({ texto: "Jovita tira de una palanca." }); }
    }
    e.red = null; e.silbato = null;
    e.ronda++;
    entran(e);
    if (d.llama.includes(e.ronda)) llamar(e, dicho, quietas);
    renovar(e);
    if (e.ronda >= d.sabotea) sabotear(e, elige(["cable", "cebo", "cierre"]));
    revisar(e, dicho);
    return dicho;
  }
  // El número tiene que verse. Melquíades silba y sube la que esté más cerca de la pista, sin mirar compuertas.
  // Si no hay ninguna suelta por las jaulas, adelanta a la siguiente que iba a salir
  function llamar(e, dicho, quietas) {
    const ids = Object.keys(e.bestias).filter(id => id !== "jovita" && !quietas.has(id));   // no vuelve a silbar a la que acaban de parar
    let posibles = ids.filter(id => e.bestias[id].estado === "suelta" && e.bestias[id].en !== "pista")
      .map(id => ({ id, d: distancia(id, e.bestias[id].en, ["pista"]) }));
    if (!posibles.length) posibles = ids.filter(id => e.bestias[id].estado === "jaula").map(id => ({ id, d: BESTIAS[id].entra }));
    if (!posibles.length) return;
    const min = Math.min(...posibles.map(q => q.d)), { id } = elige(posibles.filter(q => q.d === min)), b = e.bestias[id];
    // por la trampilla si viene del foso o de la nave; si no, por la escalera
    b.por = ["foso", "cruce", "nave"].includes(b.en) || (NODOS[b.en].camara === "nave") ? "foso" : "escalera";
    b.estado = "suelta"; b.en = "pista"; b.salio = true; b.come = false; b.frenada = false;
    dicho.push({ texto: `Melquíades silba. ${BESTIAS[id].n} sale a la pista.` });
    llegada(e, id, dicho);
  }
  function revisar(e, dicho) {
    if (e.fin) return;
    if (e.incidentes >= LIMITE) { e.fin = "Fallo"; dicho.push({ texto: "Demasiados incidentes. La función se cancela y Melquíades huye." }); return; }
    const sueltas = Object.keys(e.bestias).filter(id => id !== "jovita" && e.bestias[id].estado !== "calma" && e.bestias[id].estado !== "fuera");
    if (!sueltas.length && e.ronda >= 6) { e.fin = e.incidentes ? "Con errores" : "Perfecto"; dicho.push({ texto: "Todas las bestias están dentro. Melquíades se rinde." }); }
    else if (e.ronda > ULTIMA) { e.fin = e.incidentes ? "Con errores" : "Perfecto"; dicho.push({ texto: "Melquíades baja el telón. Se acaba el número." }); }
  }
  function sabotear(e, tipo) {
    if (tipo === "cable") e.rota = elige(Object.keys(CAMARAS));
    else if (tipo === "cebo" && e.cebos.length) { const c = elige(e.cebos); c.tipo = elige(Object.keys(CEBOS).filter(k => k !== c.tipo)); }
    else {
      const l = Object.keys(e.puertas).filter(k => e.puertas[k] === "cerrada");
      if (l.length) e.puertas[elige(l)] = "dañada";
    }
  }

  /* ------------------------------------------------------------ lo que hacen los puestos */
  const presentes = (e, n) => Object.keys(e.bestias).filter(id => e.bestias[id].en === n && e.bestias[id].estado !== "fuera");
  const ciega = (e, camara) => e.rota === camara || e.humo === camara;
  const cebable = n => !!NODOS[n] && !!NODOS[n].camara;
  // acc: {que, ...}. «libre» es el DJ: sin contar acciones
  function hacer(e, puesto, acc, libre) {
    if (!acc || e.fin) return false;
    const tiene = (clase, p) => libre || (puesto === p && e.gasto[clase] > 0);
    const gasta = clase => { if (!libre) e.gasto[clase]--; };
    const b = e.bestias[acc.bestia];
    e.avisos = [];
    if (acc.que === "evento") return intervenir(e, puesto, acc, libre);
    if (acc.que === "prever" && acc.salto) {             // gasta su tirada en saber sobre quién salta
      const ev = e.eventos.toribio;
      if (!ev || !tiene("prever", "vigilante") || !(acc.tirada >= 1)) return false;
      if (acc.tirada >= 13) ev.visto = true;
      gasta("prever");
    } else if (acc.que === "mirar") {
      if (!tiene("camaras", "vigilante") || !CAMARAS[acc.camara] || ciega(e, acc.camara)) return false;
      const salas = Object.keys(NODOS).filter(k => NODOS[k].camara === acc.camara);
      e.vistas[acc.camara] = {
        ronda: e.ronda, bestias: salas.flatMap(n => presentes(e, n).map(id => ({ id, en: n, estado: e.bestias[id].estado }))),
        cebos: e.cebos.filter(c => salas.includes(c.en)).map(c => ({ tipo: c.tipo, en: c.en })),
      };
      gasta("camaras");
    } else if (acc.que === "prever") {
      if (!tiene("prever", "vigilante") || !(acc.tirada >= 1)) return false;   // una tirada por ronda, salga lo que salga
      const sueltas = Object.keys(e.bestias).filter(id => id !== "jovita" && e.bestias[id].estado === "suelta" && e.bestias[id].en !== "pista");
      // Con 18 se sabe de todas; con 13, de una de las que se han visto
      const vistas = sueltas.filter(id => Object.values(e.vistas).some(v => v.bestias.some(q => q.id === id)));
      const quienes = acc.tirada >= 18 ? sueltas : acc.tirada < 13 ? [] : (vistas.includes(acc.bestia) ? [acc.bestia] : vistas.slice(0, 1));
      e.previsto = quienes.map(id => ({ id, de: e.bestias[id].en, a: pasosDe(e, id) && !e.bestias[id].come ? quiere(e, id) : e.bestias[id].en }));
      gasta("prever");
    } else if (acc.que === "puerta") {
      if (!tiene("palancas", "seguridad") || e.puertas[acc.puerta] === undefined) return false;
      e.puertas[acc.puerta] = e.puertas[acc.puerta] === "cerrada" ? "abierta" : "cerrada";   // reparar una rota o dañada la deja cerrada
      gasta("palancas");
    } else if (acc.que === "reparar") {
      if (!tiene("palancas", "seguridad") || !e.rota) return false;
      e.rota = null; gasta("palancas");
    } else if (acc.que === "red") {
      if (!tiene("palancas", "seguridad") || !cebable(acc.nodo)) return false;
      e.red = acc.nodo; gasta("palancas");
    } else if (acc.que === "cebo") {
      if (!tiene("cebo", "cuidador") || !cebable(acc.nodo) || !(e.reserva[acc.tipo] > 0)) return false;
      quitarCebo(e, acc.tipo, acc.nodo);
      e.cebos.push({ tipo: acc.tipo, en: acc.nodo }); e.reserva[acc.tipo]--; gasta("cebo");
    } else if (acc.que === "arrastrar") {
      const c = e.cebos.find(x => x.en === acc.de && x.tipo === acc.tipo);
      if (!tiene("arrastre", "cuidador") || !c || !cebable(acc.nodo) || !vecinos(acc.de).some(v => v.a === acc.nodo)) return false;
      c.en = acc.nodo; gasta("arrastre");
    } else if (!libre) return false;
    else if (acc.que === "llevar") {
      if (!b || !NODOS[acc.nodo]) return false;
      const sube = acc.nodo === "pista" && b.en !== "pista";
      if (sube) { b.por = b.en === "foso" ? "foso" : "escalera"; b.frenada = false; }
      if (b.en === casa(acc.bestia)) b.salio = true;
      b.en = acc.nodo; if (b.estado !== "amiga") b.estado = "suelta";
      if (sube) llegada(e, acc.bestia, e.avisos);
      else if (acc.nodo !== "pista") delete e.eventos[acc.bestia];
    } else if (acc.que === "estado") {
      if (!b) return false;
      if (b.estado === acc.estado) b.estado = "suelta";
      else {
        b.estado = acc.estado;
        if (acc.estado === "calma") { b.en = casa(acc.bestia); b.frenada = false; b.come = false; delete e.eventos[acc.bestia]; }   // calmada, vuelve a su jaula
      }
    } else if (acc.que === "frenada") { if (!b) return false; b.frenada = !b.frenada; }
    else if (acc.que === "herida") { if (!b) return false; b.herida = !b.herida; }
    else if (acc.que === "silbato") e.silbato = acc.bestia;
    else if (acc.que === "sabotaje") sabotear(e, acc.tipo);
    else return false;
    return true;
  }
  // Lo que pueden saber los jugadores: lo mirado, y lo que está a la vista en la pista
  const enPista = e => Object.keys(e.bestias).filter(id => e.bestias[id].en === "pista" && e.bestias[id].estado !== "fuera" && e.bestias[id].estado !== "calma")
    .map(id => ({ id, por: e.bestias[id].por }));
  // De los eventos, el objetivo de verdad solo sale si el vigilante lo ha descubierto
  const eventosVista = e => {
    const t = e.eventos.toribio, s = e.eventos.sinforoso, v = {};
    if (t) v.toribio = { objetivos: t.objetivos, hechas: t.hechas, visto: t.visto, real: t.visto ? t.real : null };
    if (s) v.sinforoso = { presa: s.presa, hechas: s.hechas };
    return v;
  };
  const vista = e => ({
    eventos: eventosVista(e), dif: e.dif, ronda: e.ronda, incidentes: e.incidentes, fin: e.fin, puertas: e.puertas, cebos: e.cebos, reserva: e.reserva, vistas: e.vistas,
    previsto: e.previsto, rota: e.rota, humo: e.humo, red: e.red, gasto: e.gasto, enPista: enPista(e),
    alarma: Object.values(e.bestias).some(b => b.estado === "suelta" && (b.en === "escalera" || b.en === "foso")),
  });

  /* ------------------------------------------------------------ dibujo */
  // Un solo dibujo por cosa, el mismo en el plano y en los botones. Cada trazo es [camino, relleno] en una caja de 24
  const ICONOS = {
    carne: [["M14 3c4 0 7 3 7 7s-4 7-8 7c-2 0-3-1-4-2s-2-2-2-4c0-4 3-8 7-8z", 1], ["M9 15l-4 4"], ["M4 17a2 2 0 1 0 .1 0zM7 20a2 2 0 1 0 .1 0z", 1]],
    grillos: [["M4 15c1-3 5-4 9-4 2 0 3 1 3 3s-2 3-6 3-6 0-6-2z", 1], ["M18 10a3 3 0 1 0 .1 0z", 1], ["M19 10c0-4 1-6 4-7M17 10c-2-4-4-6-7-7"], ["M11 13L6 5 2 20M12 17l-2 4M15 16l3 5h3"]],
    farol: [["M9 5c0-4 6-4 6 0M7 6h10M8 8h8l1 11H7zM6 21h12"], ["M12 10c3 3 2 7 0 7s-3-4 0-7z", 1]],
    melaza: [["M7 3h10v3H7z", 1], ["M6 8h12l1 3v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-8z"], ["M8 8h8v4c0 2-3 2-3 0 0 5-4 5-4 0l-1-1z", 1]],
    metal: [["M9 5h6l2 5H7zM4.5 14h5l2 5h-9zM14.5 14h5l2 5h-9z", 1]],
    ojo: [["M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7s-7-2-10-7z"], ["M12 8.500a3.5 3.5 0 1 0 .1 0z", 1]],
    cerrado: [["M5 11h14v10H5z", 1], ["M8 11V7a4 4 0 0 1 8 0v4"]],
    abierto: [["M3 11h13v10H3z", 1], ["M13 11V7a4 4 0 0 1 8 0v3"]],
    roto: [["M6 6l12 12M18 6L6 18"]],
    red: [["M3 6h18M3 12h18M3 18h18M6 3v18M12 3v18M18 3v18"]],
    llave: [["M14 4a5 5 0 0 0-5 6.500L3 16.5 7.500 21l6-6A5 5 0 0 0 20 9l-3 3-3-1-1-3 3-3z"]],
    mover: [["M3 12h16M13 6l6 6-6 6M3 7v10"]],
    adivinar: [["M12 2a7 7 0 1 0 .1 0z"], ["M9 9c1-2 2-3 4-3"], ["M7 21h10l-2-5H9z", 1]],
  };
  const COMIDA = { carne: "#8f3b35", grillos: "#3f6b32", farol: "#8f6a16", melaza: "#6e4520", metal: "#4d5f70" };
  const svg = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONOS[n].map(([d, f]) => `<path d="${d}" fill="${f ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`).join("")}</svg>`;
  const caminos = {};
  function insignia(x, nombre, cx, cy, r, fondo, borde) {
    circulo(x, cx, cy, r, fondo, borde || TINTA, r > 12 ? 2 : 1.5);
    x.save(); x.translate(cx - r * .68, cy - r * .68); x.scale(r * 1.36 / 24, r * 1.36 / 24);
    x.lineWidth = 2.2; x.lineCap = "round"; x.lineJoin = "round"; x.strokeStyle = TINTA; x.fillStyle = TINTA;
    for (const [d, f] of ICONOS[nombre]) { const p = caminos[d] || (caminos[d] = new Path2D(d)); if (f) x.fill(p); x.stroke(p); }
    x.restore();
  }
  // Aro de puntos: «aquí se puede tocar»
  function aro(x, cx, cy, r) { x.setLineDash([5, 5]); circulo(x, cx, cy, r, null, "#ffffff", 2.5); x.setLineDash([]); }
  const retrato = id => imagen(`assets/enemigos/circo-${id}.png`);
  const lista = img => img && img.complete && img.naturalWidth > 0;
  let nieve = null;
  function hacerNieve() {
    nieve = document.createElement("canvas"); nieve.width = 220; nieve.height = 170;
    const c = nieve.getContext("2d"), d = c.createImageData(220, 170);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 190; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    c.putImageData(d, 0, 0);
  }
  function trazar(x, camaraOsala) {
    x.beginPath();
    Object.entries(NODOS).forEach(([k, n]) => {
      if (n.camara !== camaraOsala && k !== camaraOsala) return;
      if (n.circulo) { const [cx, cy, r] = n.circulo; x.moveTo((cx + r) * S, cy * S); x.arc(cx * S, cy * S, r * S, 0, 6.283); }
      else n.zonas.forEach(([a, b, c, d]) => x.rect(a * S, b * S, (c - a) * S, (d - b) * S));
    });
  }
  function chapa(x, t, cx, cy, tam, borde) {
    x.font = `bold ${tam}px Georgia, serif`;
    const w = x.measureText(t).width + 12;
    caja(x, cx - w / 2, cy - tam * .75, w, tam * 1.5, 4, "rgba(29,22,15,.92)", borde || BORDE, 1.5);
    texto(x, t, cx, cy + tam * .36, tam, TINTA);
  }
  function compuerta(x, id, estado, vivo) {
    const [gx, gy, giro, largo, ox, oy] = PUERTAS[id], alta = PASOS.find(p => p.id === id).alta;
    const cx = gx * S, cy = gy * S, m = largo * S / 2, h = giro === "h";
    const color = estado === "cerrada" ? ROJO : estado === "dañada" ? "#d98b33" : LATON;
    const barra = s => {
      const dx = h ? 0 : s, dy = h ? s : 0;
      for (const [ancho, c] of [[8, "#0f0a08"], [4, color]]) {
        x.strokeStyle = c; x.lineWidth = ancho; x.beginPath();
        x.moveTo(cx + dx - (h ? m : 0), cy + dy - (h ? 0 : m)); x.lineTo(cx + dx + (h ? m : 0), cy + dy + (h ? 0 : m)); x.stroke();
      }
    };
    if (estado === "cerrada" || estado === "dañada") (alta ? [-4, 4] : [0]).forEach(barra);
    if (estado === "rota") { x.strokeStyle = ROJO; x.lineWidth = 4; x.beginPath(); x.moveTo(cx - 9, cy - 9); x.lineTo(cx + 9, cy + 9); x.moveTo(cx + 9, cy - 9); x.lineTo(cx - 9, cy + 9); x.stroke(); }
    const r = alta ? 7 : 5;
    for (const k of [-1, 1]) caja(x, cx + (h ? k * m : 0) - r, cy + (h ? 0 : k * m) - r, r * 2, r * 2, 2, "#3a2c1c", "#0f0a08", 2);
    const px = cx + ox * S, py = cy + oy * S, rr = alta ? 17 : 14;
    const [dibujo, fondo] = estado === "cerrada" ? ["cerrado", "#a3352e"] : estado === "dañada" ? ["cerrado", "#a8661f"] : estado === "rota" ? ["roto", "#4a1f1c"] : ["abierto", "#2f6a3d"];
    insignia(x, dibujo, px, py, rr, fondo);
    if (alta) circulo(x, px, py, rr + 3, null, LATON, 2);
    if (vivo) aro(x, px, py, rr + 6);
    texto(x, id, px, py + rr + (vivo ? 16 : 10), 10, TINTA, "bold");
  }
  function retratoEn(x, id, px, py, r, alfa, elegido, b) {
    x.globalAlpha = alfa; ficha(x, retrato(id), px, py, r); x.globalAlpha = 1;
    if (b) {
      if (b.estado !== "suelta") circulo(x, px, py, r + 1, null, b.estado === "amiga" ? VERDE : "#8d9299", 3);
      if (b.frenada) circulo(x, px, py, r + 1, null, VERDE, 3);
      if (b.herida) circulo(x, px + r * .7, py - r * .7, 5, ROJO, TINTA, 1);
    }
    if (elegido) circulo(x, px, py, r + 4, null, TINTA, 3);
    const come = BESTIAS[id].cebo;
    if (come) { x.globalAlpha = alfa; insignia(x, come, px + r * .72, py + r * .72, Math.max(7, r * .46), COMIDA[come]); x.globalAlpha = 1; }
  }
  // Varias en el mismo sitio se reparten en filas, más pequeñas cuantas más son
  const reparto = (i, n) => {
    const porFila = n > 8 ? 4 : 3, r = n > 6 ? 15 : n > 1 ? 21 : 28, paso = r * 2 + 3, enFila = Math.min(porFila, n - Math.floor(i / porFila) * porFila);
    return { dx: (i % porFila - (enFila - 1) / 2) * paso, dy: (Math.floor(i / porFila) - (Math.ceil(n / porFila) - 1) / 2) * paso, r };
  };
  // Sitio de cada una en la caja «En la pista»
  const enCaja = (i, n) => {
    const porFila = n > 6 ? 4 : 3, ancho = 3 / porFila;
    return { x: (10.6 + ancho * (i % porFila + .5)) * S, y: (15.1 + Math.floor(i / porFila) * (n > 6 ? .62 : .95)) * S, r: n > 6 ? 12 : 17 };
  };
  // v: la vista (o el estado completo si verdad es true)
  function dibujar(x, v, t, opc) {
    const o = opc || {}, mapa = imagen(FONDO);
    if (!nieve) hacerNieve();
    x.fillStyle = "#14100c"; x.fillRect(0, 0, ANCHO, ALTO);
    if (lista(mapa)) x.drawImage(mapa, 0, 0, ANCHO, ALTO);
    x.fillStyle = "rgba(6,5,4,.66)"; x.fillRect(0, 0, ANCHO, ALTO);
    for (const k of Object.keys(CAMARAS)) {
      const visto = v.vistas[k], estado = o.verdad ? "ahora" : ciega(v, k) ? "rota" : visto && visto.ronda === v.ronda ? "ahora" : visto ? "antes" : "nieve";   // el DJ lo ve todo
      x.save(); trazar(x, k); x.clip();
      if (estado === "nieve" || estado === "rota") {
        const dx = (Math.floor(t * 9) * 37) % 60, dy = (Math.floor(t * 9) * 53) % 40;
        x.globalAlpha = estado === "rota" ? .62 : .3;
        x.drawImage(nieve, -dx, -dy, ANCHO + 60, ALTO + 40);
        x.globalAlpha = 1;
      } else if (lista(mapa)) {
        x.globalAlpha = estado === "ahora" ? 1 : .55; x.drawImage(mapa, 0, 0, ANCHO, ALTO); x.globalAlpha = 1;
        if (estado === "ahora") { x.fillStyle = "rgba(70,150,90,.13)"; x.fillRect(0, 0, ANCHO, ALTO); }
      }
      x.restore();
    }
    for (const p of PASOS) if (p.id) compuerta(x, p.id, v.puertas[p.id], o.puertas);
    // bestias y cebos en las salas
    const vistas = o.verdad
      ? Object.keys(NODOS).filter(n => NODOS[n].camara).flatMap(n => presentes(v, n).map(id => ({ id, en: n, hace: 0 })))
      : Object.entries(v.vistas).flatMap(([k, q]) => ciega(v, k) ? [] : q.bestias.map(b => Object.assign({ hace: v.ronda - q.ronda }, b)));
    Object.keys(NODOS).forEach(n => {
      const aqui = vistas.filter(q => q.en === n);
      aqui.forEach((q, i) => {
        const p = reparto(i, aqui.length), b = o.verdad ? v.bestias[q.id] : q;
        retratoEn(x, q.id, NODOS[n].x * S + p.dx, NODOS[n].y * S + p.dy, p.r, q.hace ? .45 : 1, o.elegida === q.id, o.verdad ? b : b.estado === "calma" ? b : null);
      });
    });
    v.cebos.forEach(c => {
      const puestos = v.cebos.filter(q => q.en === c.en), i = puestos.indexOf(c), n = NODOS[c.en];
      const px = n.x * S + (i - (puestos.length - 1) / 2) * 40, py = n.y * S + 26;
      insignia(x, c.tipo, px, py, 15, COMIDA[c.tipo]);
    });
    if (v.red && NODOS[v.red]) {
      const n = NODOS[v.red]; x.strokeStyle = "rgba(235,228,210,.8)"; x.lineWidth = 1.5;
      for (let i = -30; i <= 30; i += 15) { x.beginPath(); x.moveTo(n.x * S + i, n.y * S - 34); x.lineTo(n.x * S + i, n.y * S + 34); x.moveTo(n.x * S - 34, n.y * S + i); x.lineTo(n.x * S + 34, n.y * S + i); x.stroke(); }
    }
    // nombres de las salas
    for (const k of Object.keys(CAMARAS)) {
      const q = v.vistas[k], nota = ciega(v, k) ? " · sin señal" : o.verdad || (q && q.ronda === v.ronda) ? "" : q ? ` · hace ${v.ronda - q.ronda}` : " · sin mirar";
      chapa(x, CAMARAS[k] + nota, CHAPAS[k][0] * S, CHAPAS[k][1] * S, 13, !nota && !o.verdad ? VERDE : BORDE);
    }
    // Dónde puede tocar quien está jugando
    if (o.ojos) for (const k of Object.keys(CAMARAS)) {
      const q = v.vistas[k];
      if (!ciega(v, k) && !(q && q.ronda === v.ronda)) { const n = NODOS[k], oy = (n.y + (k === "nave" ? .8 : 0)) * S;   // en la nave baja para no tapar su nombre
        insignia(x, "ojo", n.x * S, oy, 22, "rgba(29,22,15,.88)"); aro(x, n.x * S, oy, 28); }
    }
    for (const k of o.destinos || []) aro(x, NODOS[k].x * S, NODOS[k].y * S, k.startsWith("j_") ? 30 : 34);
    chapa(x, "Bosque", 19.5 * S, .45 * S, 12);
    chapa(x, "A la pista", 5 * S, 16.55 * S, 12, ROJO);
    chapa(x, "A la pista", 17.5 * S, 10.2 * S, 12, ROJO);
    // las que ya están en la pista, a la vista de todos
    const fuera = o.verdad ? enPista(v) : v.enPista || [];
    caja(x, 10.6 * S, 14 * S, 3 * S, 2.7 * S, 5, "rgba(29,22,15,.9)", fuera.some(q => q.id !== "jovita") ? ROJO : BORDE, 1.5);
    texto(x, "En la pista", 12.1 * S, 14.45 * S, 12, TINTA);
    fuera.forEach((q, i) => {
      const p = enCaja(i, fuera.length);
      retratoEn(x, q.id, p.x, p.y, p.r, 1, o.elegida === q.id, o.verdad ? v.bestias[q.id] : null);
    });
    if (o.marca && NODOS[o.marca]) { trazar(x, o.marca); x.strokeStyle = TINTA; x.lineWidth = 3; x.stroke(); }
    // lo que el vigilante ha deducido: flechas hacia donde irá cada una
    for (const q of (o.previsto ? v.previsto || [] : [])) {
      const A = NODOS[q.de], B = NODOS[q.a];
      if (q.de === q.a) { texto(x, "zz", A.x * S + 32, A.y * S - 28, 18, "#ffe27a", "italic bold"); continue; }
      const ax = A.x * S, ay = A.y * S, bx = B.x * S, by = B.y * S, ang = Math.atan2(by - ay, bx - ax), largo = Math.hypot(bx - ax, by - ay);
      const x0 = ax + Math.cos(ang) * Math.min(28, largo / 4), y0 = ay + Math.sin(ang) * Math.min(28, largo / 4), x1 = bx - Math.cos(ang) * 16, y1 = by - Math.sin(ang) * 16;
      x.strokeStyle = "#ffe27a"; x.lineWidth = 5; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke();
      x.fillStyle = "#ffe27a"; x.beginPath(); x.moveTo(x1 + Math.cos(ang) * 12, y1 + Math.sin(ang) * 12); x.lineTo(x1 + Math.cos(ang + 2.4) * 13, y1 + Math.sin(ang + 2.4) * 13); x.lineTo(x1 + Math.cos(ang - 2.4) * 13, y1 + Math.sin(ang - 2.4) * 13); x.fill();
      ficha(x, retrato(q.id), (x0 + x1) / 2, (y0 + y1) / 2, 13);
    }
    const alarma = v.alarma != null ? v.alarma : vista(v).alarma;
    circulo(x, 10.6 * S, .9 * S, 12, alarma && Math.sin(t * 7) > 0 ? "#ff5a4a" : "#4a1d1a", LATON, 3);
  }
  // Qué sitio hay bajo un punto: primero las jaulas, que van dentro de las salas
  function sitio(px, py) {
    const cx = px / S, cy = py / S;
    const dentro = k => {
      const n = NODOS[k];
      if (n.circulo) return Math.hypot(cx - n.circulo[0], cy - n.circulo[1]) <= n.circulo[2];
      return n.zonas.some(([a, b, c, d]) => cx >= a && cx < c && cy >= b && cy < d);
    };
    const orden = Object.keys(NODOS).sort((a, b) => (b.startsWith("j_") || b === "pista" || b === "bosque" ? 1 : 0) - (a.startsWith("j_") || a === "pista" || a === "bosque" ? 1 : 0));
    return orden.find(dentro) || null;
  }

  /* ------------------------------------------------------------ la mesa de control */
  // opc: {dj, puesto, alHacer(acc), alMover()}. Devuelve {pintar(datos), parar()}
  function montar(caja_, opc) {
    caja_.innerHTML = `<div class="circo-pab"><canvas width="${ANCHO}" height="${ALTO}"></canvas><div class="circo-pab-mandos"></div></div>`;
    const lienzo = caja_.querySelector("canvas"), mandos = caja_.querySelector(".circo-pab-mandos"), x = lienzo.getContext("2d");
    let datos = null, modo = null, elegida = null, tirada = "", cuadro = 0, parado = false, visto = 0;
    const libre = !!opc.dj;
    const boton = (texto_, activo, alPulsar, apagado) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "circo-op" + (activo ? " activo" : ""); b.textContent = texto_; b.disabled = !!apagado; b.onclick = alPulsar;
      return b;
    };
    const grupo = (titulo, ...hijos) => {
      const g = document.createElement("div"); g.className = "circo-pab-grupo";
      if (titulo) { const t = document.createElement("strong"); t.textContent = titulo; g.appendChild(t); }
      hijos.forEach(h => g.appendChild(h));
      mandos.appendChild(g);
      return g;
    };
    const elegirModo = m => { modo = modo && modo.que === m.que && modo.tipo === m.tipo ? null : m; pintarMandos(); };
    const es = (que, tipo) => !!modo && modo.que === que && modo.tipo === tipo;

    const nodo_ = (tipo, clase, html) => { const n = document.createElement(tipo); n.className = clase; if (html) n.innerHTML = html; return n; };
    // Botón grande con dibujo, nombre corto y, si hace falta, algo a la derecha
    const ficha_ = (icono, nombre, o) => {
      const b = nodo_("button", "circo-op circo-pab-ficha" + (o.activo ? " activo" : ""),
        `<i style="background:${o.color || "#3a3242"}">${svg(icono)}</i><span>${nombre}</span>${o.extra || ""}`);
      b.type = "button"; b.disabled = !!o.apagado; b.onclick = o.alPulsar;
      return b;
    };
    const puntos = (quedan, total) => nodo_("span", "circo-pab-puntos", Array.from({ length: Math.max(quedan, total) }, (_, i) => `<b class="${i < quedan ? "" : "gastado"}"></b>`).join(""));
    const CABECERA = { vigilante: ["ojo", "Toca una sala para verla"], cuidador: ["carne", "Elige comida y toca dónde"], seguridad: ["cerrado", "Toca un candado"] };
    function mandosJugador(e, g, P) {
      const d = DIF[e.dif], [icono, haz] = CABECERA[P];
      mandos.appendChild(nodo_("div", "circo-pab-cab", `${svg(icono)}<div><strong>${PUESTOS[P]}</strong><span>${modo ? "Ahora toca dónde" : haz}</span></div>`));
      if (e.fin) return;
      pintarEventos(e, g, P);
      if (P === "vigilante") {
        grupo("Salas por mirar", puntos(g.camaras, d.camaras));
        const campo = document.createElement("input");
        campo.type = "number"; campo.min = "1"; campo.max = "40"; campo.placeholder = "Tirada"; campo.value = tirada; campo.className = "circo-pab-campo";
        campo.oninput = () => { tirada = campo.value; };
        const salto = e.eventos.toribio && !e.eventos.toribio.visto
          ? [ficha_("adivinar", "¿A quién salta?", { apagado: !g.prever, alPulsar: () => opc.alHacer({ que: "prever", salto: true, tirada: Number(tirada) }) })] : [];
        grupo("Percepción o Investigación", campo, ficha_("adivinar", "¿A dónde van?", { apagado: !g.prever, alPulsar: () => opc.alHacer({ que: "prever", tirada: Number(tirada) }) }), ...salto);
      } else if (P === "cuidador") {
        grupo("Poner comida", puntos(g.cebo, d.cebos), ...Object.entries(CEBOS).map(([k, v]) => ficha_(k, v, {
          color: COMIDA[k], activo: es("cebo", k), apagado: !g.cebo || !e.reserva[k], alPulsar: () => elegirModo({ que: "cebo", tipo: k }),
          extra: `<em class="circo-pab-caras">${Object.entries(BESTIAS).filter(([, B]) => B.cebo === k).map(([id]) => `<img src="assets/enemigos/circo-${id}.png" alt="${BESTIAS[id].n}">`).join("")}</em><u>${e.reserva[k]}</u>`,
        })));
        grupo("Mover comida", puntos(g.arrastre, 1), ficha_("mover", "Moverla al lado", { activo: es("arrastrar"), apagado: !g.arrastre || !e.cebos.length, alPulsar: () => elegirModo({ que: "arrastrar" }) }));
      } else if (P === "seguridad") {
        grupo("Palancas", puntos(g.palancas, d.palancas));
        grupo("", nodo_("div", "circo-pab-leyenda", `<i style="background:#a3352e">${svg("cerrado")}</i>Cerrada<i style="background:#2f6a3d">${svg("abierto")}</i>Abierta`),
          ficha_("red", "Echar la red", { activo: es("red"), apagado: !g.palancas, alPulsar: () => elegirModo({ que: "red" }) }),
          ficha_("llave", "Arreglar cámara", { apagado: !g.palancas || !e.rota, alPulsar: () => opc.alHacer({ que: "reparar" }) }));
      }
    }

    function pintarMandos() {
      if (!datos) return;
      mandos.innerHTML = "";
      const e = datos, g = e.gasto, P = opc.puesto;
      grupo(`Ronda ${e.ronda} · Incidentes ${e.incidentes} de ${LIMITE}`);
      if (e.fin) grupo(e.fin === "Fallo" ? "La función se cancela" : "Se acabó el número");
      if (!libre) return mandosJugador(e, g, P);
      if (!e.fin) pintarEventos(e, g, P);
      if (libre) {
        const q = elegida && e.bestias[elegida], orden = a => () => opc.alHacer(Object.assign({ bestia: elegida }, a));
        grupo("", boton("Mover bestias", false, () => opc.alMover(), !!e.fin));
        grupo("Bestia elegida" + (elegida ? `: ${BESTIAS[elegida].n}` : ""),
          boton("Frenada", q && q.frenada, orden({ que: "frenada" }), !q || q.en !== "pista" || elegida === "jovita"),
          boton("Calmada", q && q.estado === "calma", orden({ que: "estado", estado: "calma" }), !q || elegida === "jovita"),
          boton("De tu lado", q && q.estado === "amiga", orden({ que: "estado", estado: "amiga" }), elegida !== "jovita"),
          boton("Herida", q && q.herida, orden({ que: "herida" }), !q),
          boton("Silbato", !!elegida && e.silbato === elegida, orden({ que: "silbato" }), !q || elegida === "jovita"));
        grupo("Melquíades", ...[["cable", "Corta el cable"], ["cebo", "Cambia el cebo"], ["cierre", "Fuerza el cierre"]].map(([k, v]) => boton(v, false, () => opc.alHacer({ que: "sabotaje", tipo: k }))));
      }
      {
        const campo = document.createElement("input");
        campo.type = "number"; campo.min = "1"; campo.max = "40"; campo.placeholder = "Tirada"; campo.value = tirada; campo.className = "circo-pab-campo";
        campo.oninput = () => { tirada = campo.value; };
        const salto = e.eventos.toribio && !e.eventos.toribio.visto
          ? [boton("Prever el salto", false, () => opc.alHacer({ que: "prever", salto: true, tirada: Number(tirada) }))] : [];
        grupo("Vigilante", campo, boton("Prever", false, () => opc.alHacer({ que: "prever", tirada: Number(tirada), bestia: elegida })), ...salto);
      }
      grupo("Cebos",
        ...Object.entries(CEBOS).map(([k, v]) => boton(`${v} ${e.reserva[k]}`, es("cebo", k), () => elegirModo({ que: "cebo", tipo: k }), !e.reserva[k])),
        boton("Arrastrar", es("arrastrar"), () => elegirModo({ que: "arrastrar" }), !e.cebos.length));
      grupo("Seguridad",
        boton("Red", es("red"), () => elegirModo({ que: "red" })),
        boton("Arreglar cámara", false, () => opc.alHacer({ que: "reparar" }), !e.rota));
    }

    const linea = t => { const s = document.createElement("span"); s.textContent = t; return s; };
    // Lo que está pasando en la pista y lo que cada uno puede hacer para pararlo
    function pintarEventos(e, g, P) {
      const hacer_ = (quien, tipo, ante) => () => opc.alHacer({ que: "evento", quien, tipo, ante });
      const toca = (ev, quien, tipo, nombre, puede, ante) => {
        const hecha = tipo === "esquiva" ? ev.presa === "Jovita" : !!ev.hechas[tipo] && (!ante || ev.hechas[tipo] === ante);
        const dibujo = { grillos: "grillos", farol: "farol", red: "red", reja: "cerrado" }[tipo];
        if (!libre) return ficha_(dibujo, nombre, { color: COMIDA[tipo], activo: hecha, apagado: !!ev.hechas[tipo] || !puede, alPulsar: hacer_(quien, tipo, ante) });
        return boton(nombre, hecha, hacer_(quien, tipo, ante));
      };
      const resumen = ev => Object.entries(ev.hechas).map(([k, v]) => INTERVENCIONES[k] + (v === true ? "" : ` ante ${v}`)).join(", ");
      const t = e.eventos.toribio, s = e.eventos.sinforoso;
      if (t) {
        const botones = [];
        if (libre) botones.push(toca(t, "toribio", "grillos", "Grillos", true), toca(t, "toribio", "trato", "Trato superado", true),
          ...t.objetivos.map(n => toca(t, "toribio", "interponer", `Se interpone ante ${n}`, true, n)),
          ...t.objetivos.map(n => toca(t, "toribio", "reja", `Reja ante ${n}`, true, n)));
        else if (P === "cuidador") botones.push(toca(t, "toribio", "grillos", "Lanzar grillos", g.cebo && e.reserva.grillos));
        else if (P === "seguridad") botones.push(...t.objetivos.map(n => toca(t, "toribio", "reja", `Reja ante ${n}`, g.palancas, n)));
        const lineas = [];
        if (libre) lineas.push(linea(`Salta sobre ${t.real}. Cuentan ${cuentan(t)} de ${NECESITA[e.dif]}.`));
        else if (P === "vigilante" && t.visto) lineas.push(linea(`Salta sobre ${t.real}.`));
        if (resumen(t)) lineas.push(linea(`Frenos: ${resumen(t)}`));
        grupo(`Toribio mira a ${t.objetivos.join(" y a ")}`, ...lineas, ...botones);
      }
      if (s) {
        const botones = [];
        if (libre) botones.push(toca(s, "sinforoso", "esquiva", "Lo esquiva", true), toca(s, "sinforoso", "zafa", "Se zafó", true),
          toca(s, "sinforoso", "red", "Red del techo", true), toca(s, "sinforoso", "farol", "Farol", true));
        else if (P === "cuidador") botones.push(toca(s, "sinforoso", "farol", "Farol", g.cebo && e.reserva.farol));
        else if (P === "seguridad") botones.push(toca(s, "sinforoso", "red", "Red del techo", g.palancas));
        grupo(`Sinforoso tiene a ${s.presa}`, ...(resumen(s) ? [linea(resumen(s))] : []), ...botones);
      }
    }
    function punto(ev) { const r = lienzo.getBoundingClientRect(); return [(ev.clientX - r.left) * ANCHO / r.width, (ev.clientY - r.top) * ALTO / r.height]; }
    // Quién está dibujado bajo el punto (solo el DJ elige bestias)
    function bestiaEn(px, py) {
      const fuera = enPista(datos);
      const i = fuera.findIndex((q, k) => { const p = enCaja(k, fuera.length); return Math.hypot(px - p.x, py - p.y) < p.r + 2; });
      if (i >= 0) return fuera[i].id;
      for (const n of Object.keys(NODOS)) {
        if (!NODOS[n].camara) continue;
        const aqui = presentes(datos, n);
        const k = aqui.findIndex((id, j) => { const p = reparto(j, aqui.length); return Math.hypot(px - NODOS[n].x * S - p.dx, py - NODOS[n].y * S - p.dy) < p.r + 3; });
        if (k >= 0) return aqui[k];
      }
      return null;
    }
    lienzo.addEventListener("pointerdown", ev => {
      if (!datos || ev.button) return;
      ev.preventDefault();
      const [px, py] = punto(ev), P = opc.puesto;
      const puerta = Object.keys(PUERTAS).find(id => { const [gx, gy, , , ox, oy] = PUERTAS[id]; return Math.hypot(px - gx * S, py - gy * S) < 22 || Math.hypot(px - (gx + ox) * S, py - (gy + oy) * S) < 22; });
      if (puerta && !modo && (libre || P === "seguridad")) { opc.alHacer({ que: "puerta", puerta }); return; }
      const nodo = sitio(px, py);
      if (modo) {
        if (!nodo) return;
        if (modo.que === "arrastrar") {
          if (!modo.de) { const c = datos.cebos.find(q => q.en === nodo); if (c) { modo.de = nodo; modo.cual = c.tipo; } return; }
          opc.alHacer({ que: "arrastrar", de: modo.de, tipo: modo.cual, nodo });
        } else opc.alHacer({ que: modo.que, tipo: modo.tipo, nodo });
        modo = null; pintarMandos(); return;
      }
      if (libre) {
        // El DJ toca una bestia para elegirla y luego un sitio para llevarla
        const id = bestiaEn(px, py);
        if (id) { elegida = id; pintarMandos(); return; }
        if (elegida && nodo) opc.alHacer({ que: "llevar", bestia: elegida, nodo });
      } else if (P === "vigilante" && nodo && NODOS[nodo].camara) opc.alHacer({ que: "mirar", camara: NODOS[nodo].camara });
    });

    function paso(ms) {
      if (parado) return;
      if (datos && ms - visto > 110) {
        visto = ms;
        const P = opc.puesto, g = datos.gasto, salas = () => Object.keys(NODOS).filter(cebable);
        dibujar(x, datos, ms / 1000, { verdad: libre, previsto: libre || P === "vigilante", elegida, marca: modo && modo.de,
          puertas: !libre && P === "seguridad" && !modo && g.palancas > 0 && !datos.fin,
          ojos: !libre && P === "vigilante" && g.camaras > 0 && !datos.fin,
          destinos: libre || !modo ? null : modo.que === "arrastrar" && !modo.de ? datos.cebos.map(c => c.en) : salas() });
      }
      cuadro = requestAnimationFrame(paso);
    }
    cuadro = requestAnimationFrame(paso);
    return {
      pintar(d) { datos = d; visto = 0; pintarMandos(); },
      parar() { parado = true; cancelAnimationFrame(cuadro); },
    };
  }

  window.CircoPabellon = { NODOS, BESTIAS, CEBOS, PUESTOS, CAMARAS, PASOS, LIMITE, casa, nuevo, mover, hacer, vista, enPista, dibujar, montar };
})();
