/* =============================================================================
   LA FRACTURA: campaña. Lo que dura entre guerras: el ejército de una cuenta con sus soldados,
   casas, reliquias, némesis e historia. Aquí se prepara cada guerra (contingente, rival, mapa) y
   se cierra (experiencia, rangos, muertes, herencias, hijos, relaciones, luto, apodos y crónica).
   Todo es JSON simple para guardarlo en el navegador o en el servidor.
   Se usa igual en el navegador y en Node.
============================================================================= */
(function (raiz) {
  const D = raiz.FRACTURA_DATOS || (typeof require !== "undefined" ? require("./fractura-datos.js") : null);
  const S = raiz.FracturaSoldados || (typeof require !== "undefined" ? require("./fractura-soldados.js") : null);
  const FM = raiz.FracturaMotor || (typeof require !== "undefined" ? require("./fractura-motor.js") : null);
  const { CLASES, RANGOS, FACCIONES, TIPOS_FRACTURA, RELIQUIAS, DIFICULTADES } = D;

  const MAX_SOLDADOS = 80;
  const MAX_CAPITANES = 3;
  const MAX_HISTORIA = 40;
  const EDAD_ALISTARSE = 16;

  const rn = ej => { const o = { s: ej.rs }; const v = S.rnd(o); ej.rs = o.s; return v; };
  const ri = (ej, n) => Math.floor(rn(ej) * n);
  const hito = (s, anio, texto) => { s.hitos.push({ anio, texto }); if (s.hitos.length > 60) s.hitos.splice(0, s.hitos.length - 60); };
  const clon = o => JSON.parse(JSON.stringify(o));

  /* --- Crear el ejército --- */
  function crearEjercito(faccionId, nombre, semilla) {
    const fac = FACCIONES[faccionId];
    const ej = {
      v: 1, faccion: faccionId, nombre: nombre || `Ejército de ${fac.corto}`, rs: (semilla >>> 0) || ((Date.now() & 0x7fffffff) | 1), anio: 1,
      guerras: 0, ganadas: 0, perdidas: 0, empatadas: 0, soldados: {}, reliquias: {}, nemesis: [], historia: [], victoriasContra: {},
      config: { tipo: "reinos", dificultad: "normal" }, logros: {}
    };
    const base = ["guerrero", "guerrero", "cazador", "cazador", "picaro", "paladin"];
    if (faccionId === "academia-arcana-de-dolbred") { base[4] = "arcanista"; base[5] = "arcanista"; }
    if (faccionId === "trono-de-ceniza") { base[5] = "esqueleto"; base[4] = "esqueleto"; }
    if (faccionId === "peregrinos-del-alba") { base[4] = "sanador"; }
    if (faccionId === "hijos-del-acero") { base[4] = "ballestero"; base[5] = "ballestero"; }
    if (faccionId === "caballeros-del-reino") { base[5] = "caballero"; }
    if (faccionId === "compania-dorada") { base[4] = "mercenario"; base[5] = "mercenario"; }
    const r = { s: ej.rs };
    const casas = [S.casaNueva(r, fac.cultura), S.casaNueva(r, fac.cultura), S.casaNueva(r, fac.cultura)];
    const usados = new Set();
    base.forEach((clase, i) => {
      let s;
      for (let intento = 0; intento < 20; intento++) {
        s = S.crearSoldado(r, { clase, cultura: fac.cultura, origen: fac.origenes[i % fac.origenes.length], anio: 1, edad: 19 + (i * 3) % 9, casa: i < 4 ? casas[i % 3] : undefined });
        if (!usados.has(S.nombreCompleto(s))) break;
      }
      usados.add(S.nombreCompleto(s));
      hito(s, 1, "Se une a la compañía fundadora.");
      ej.soldados[s.id] = s;
    });
    ej.rs = r.s;
    liderDe(ej);
    return ej;
  }

  /* --- Consultas --- */
  const todos = ej => Object.values(ej.soldados);
  const vivos = ej => todos(ej).filter(s => s.estado === "activo" || s.estado === "establecido");
  const enFila = ej => todos(ej).filter(s => s.estado === "activo" || s.estado === "establecido");
  const convaleciente = (ej, s) => !!(s.herida && s.herida.hasta >= ej.guerras);
  const disponibles = ej => enFila(ej).filter(s => !convaleciente(ej, s));
  const caidos = ej => todos(ej).filter(s => s.estado === "caido").sort((a, b) => (b.muerte ? b.muerte.anio : 0) - (a.muerte ? a.muerte.anio : 0));
  const retirados = ej => todos(ej).filter(s => s.estado === "retirado");
  const ninos = ej => todos(ej).filter(s => s.estado === "nino");
  const capitanes = ej => enFila(ej).filter(s => s.capitan);
  const limiteContingente = ej => 6 + Math.min(6, Math.floor(ej.ganadas / 3));

  /* Casas: agrupa a todos los soldados por apellido */
  function casas(ej) {
    const mapa = {};
    todos(ej).forEach(s => {
      const c = mapa[s.casa] = mapa[s.casa] || { casa: s.casa, miembros: [], desde: s.nacimiento, victorias: 0, caidos: 0 };
      c.miembros.push(s);
      c.desde = Math.min(c.desde, s.nacimiento);
      c.victorias += s.victorias;
      if (s.estado === "caido") c.caidos++;
    });
    return Object.values(mapa).sort((a, b) => b.miembros.length - a.miembros.length || b.victorias - a.victorias).map(c => {
      c.generaciones = generaciones(ej, c.miembros);
      c.anios = ej.anio - c.desde;
      return c;
    });
  }
  function generaciones(ej, miembros) {
    let max = 1;
    const prof = s => { let n = 1, p = s; const vistos = new Set(); while (p && p.padre && ej.soldados[p.padre] && !vistos.has(p.id)) { vistos.add(p.id); p = ej.soldados[p.padre]; n++; } return n; };
    miembros.forEach(s => { max = Math.max(max, prof(s)); });
    return max;
  }

  const reliquiasDe = ej => Object.values(ej.reliquias);
  function reliquiasLibres(ej) {
    const llevadas = new Set();
    todos(ej).forEach(s => { if (s.estado !== "caido") Object.values(s.equipo || {}).forEach(id => llevadas.add(id)); });
    return reliquiasDe(ej).filter(r => r.estado !== "perdida" && !llevadas.has(r.id));
  }


  /* =============================================================================
     EL LÍDER Y LOS CONSEJEROS (28-dic-2026). El líder es una persona del ejército, como los soldados: envejece, tiene
     hijos, sale herido de las guerras y, en casos contados, muere. Entonces lo hereda su hijo o su hija, o si no el
     capitán más curtido. Los líderes retirados y los capitanes veteranos pueden aconsejar a una compañía: entre guerras
     la entrenan y le enseñan algo según lo que vivieron.
  ============================================================================= */
  const MAX_CONSEJEROS = 3;
  const ROMANO = ["", "I", "II", "III"];
  const SECUELAS = ["tuerto", "cojo", "manco", "ronco", "tísico"];
  const secuela = (s, k) => (s && s.sexo === "f" && /o$/.test(k) ? k.slice(0, -1) + "a" : k);   // tuerta, coja...
  const ENSENANZAS = {
    hp: { nombre: "Aguante", texto: "+2 de vida" }, atq: { nombre: "Filo", texto: "+1 de ataque" },
    def: { nombre: "Guardia", texto: "+1 de defensa" }, mov: { nombre: "Marcha", texto: "+1 de movimiento" }
  };
  const esLiderActual = (ej, s) => !!s && s.id === ej.liderId && s.estado === "lider";

  /* El líder de este ejército; los ejércitos de antes no tenían, y se les nombra uno al abrirlos */
  function liderDe(ej) {
    const L = ej.liderId && ej.soldados[ej.liderId];
    if (L && L.estado === "lider") return L;
    if (L && L.estado !== "lider") return pasarMando(ej, "vacante", null);
    const fac = FACCIONES[ej.faccion], r = { s: ej.rs };
    const n = S.crearSoldado(r, { clase: "lider", cultura: fac.cultura, origen: "habitante", anio: ej.anio, edad: 36 + S.ent(r, 12) });
    ej.rs = r.s;
    n.estado = "lider"; n.esLider = true; n.mandoDesde = ej.anio; n.secuelas = [];
    hito(n, ej.anio, `Toma el mando de ${ej.nombre}.`);
    ej.soldados[n.id] = n; ej.liderId = n.id;
    ej.lideres = ej.lideres || [];
    ej.lideres.push({ id: n.id, nombre: S.nombreCompleto(n), desde: ej.anio, motivo: "fundacion" });
    return n;
  }
  /* Lo que la guerra necesita saber del líder */
  const liderParaGuerra = ej => { const L = liderDe(ej); return { id: L.id, nombre: S.nombreCompleto(L) }; };

  /* Quién puede heredar el mando: primero sus hijos en filas, después los capitanes, después el resto por victorias */
  function candidatosSucesion(ej) {
    const L = ej.soldados[ej.liderId];
    const orden = a => a.slice().sort((x, y) => y.victorias - x.victorias || x.nacimiento - y.nacimiento);
    const hijos = L ? enFila(ej).filter(s => s.padre === L.id || s.madre === L.id) : [];
    const caps = capitanes(ej).filter(s => !hijos.includes(s));
    const resto = enFila(ej).filter(s => !hijos.includes(s) && !caps.includes(s));   // los más curtidos primero; un recluta, solo si no hay nadie más
    return orden(hijos).concat(orden(caps), orden(resto));
  }
  const parentescoConLider = (ej, s) => { const L = ej.soldados[ej.liderId]; return L && (s.padre === L.id || s.madre === L.id) ? (s.sexo === "f" ? "hija" : "hijo") : null; };

  /* El mando pasa a otro. motivo: "muerte", "vejez", "retiro" o "vacante". Devuelve el nuevo líder */
  function pasarMando(ej, motivo, resumen, elegidoId) {
    const antes = ej.liderId && ej.soldados[ej.liderId] && ej.soldados[ej.liderId].id !== elegidoId ? ej.soldados[ej.liderId] : null;
    const cand = candidatosSucesion(ej);
    const nuevo = (elegidoId && cand.find(s => s.id === elegidoId)) || cand[0];
    ej.lideres = ej.lideres || [];
    const fin = ej.lideres.find(x => antes && x.id === antes.id && !x.hasta);
    if (fin) { fin.hasta = ej.anio; fin.motivoFin = motivo; }
    let L;
    if (!nuevo) {
      ej.liderId = null;
      L = liderDe(ej);                                  // nadie en filas puede: llega alguien de fuera
      ej.lideres[ej.lideres.length - 1].motivo = "de fuera";
    } else {
      const par = parentescoConLider(ej, nuevo), eraCapitan = nuevo.capitan;
      if (nuevo.capitan) quitarCapitan(ej, nuevo.id);
      nuevo.compania = null; nuevo.equipo = {};
      nuevo.estado = "lider"; nuevo.esLider = true; nuevo.mandoDesde = ej.anio; nuevo.secuelas = nuevo.secuelas || [];
      ej.liderId = nuevo.id;
      hito(nuevo, ej.anio, antes ? `Recibe el mando de ${ej.nombre}${par ? `, que era de su ${antes.sexo === "f" ? "madre" : "padre"}` : ` tras ${S.nombreCompleto(antes)}`}.` : `Toma el mando de ${ej.nombre}.`);
      ej.lideres.push({ id: nuevo.id, nombre: S.nombreCompleto(nuevo), desde: ej.anio, motivo: par || (eraCapitan ? "capitan" : "veterano") });
      L = nuevo;
    }
    const reg = { antes: antes ? S.nombreCompleto(antes) : null, nuevo: S.nombreCompleto(L), motivo, anio: ej.anio, parentesco: nuevo ? parentescoConLider(ej, L) : null };
    ej.sucesiones = ej.sucesiones || []; ej.sucesiones.push(reg);
    if (resumen) resumen.sucesion = reg;
    return L;
  }

  /* El jugador retira a su líder y elige quién lo sucede (o el primero de la lista). El retirado pasa a consejero si hay sitio */
  function retirarLider(ej, sucesorId) {
    const L = liderDe(ej);
    if (sucesorId && !candidatosSucesion(ej).some(s => s.id === sucesorId)) return "Ese soldado no puede heredar el mando.";
    L.estado = "retirado"; L.exLider = true;
    hito(L, ej.anio, `Deja el mando de ${ej.nombre} a los ${S.edadDe(L, ej.anio)} años.`);
    pasarMando(ej, "retiro", null, sucesorId);
    const libre = [1, 2, 3].find(c => !consejerosDe(ej).some(x => x.compania === c));
    if (libre && consejerosDe(ej).length < MAX_CONSEJEROS) nombrarConsejero(ej, L.id, libre);
    return null;
  }

  /* --- Consejeros --- */
  const consejerosDe = ej => (ej.consejeros || []).filter(c => ej.soldados[c.id] && ej.soldados[c.id].estado === "retirado");
  const fueCapitan = s => !!s.fueCapitan || s.capitan || (s.hitos || []).some(h => /capitán de la/.test(h.texto));
  const puedeAconsejar = (ej, s) => !!s && s.estado === "retirado" && (s.exLider || fueCapitan(s) || S.rangoIndice(s.victorias) >= 2);
  const candidatosConsejero = ej => todos(ej).filter(s => puedeAconsejar(ej, s) && !consejerosDe(ej).some(c => c.id === s.id)).sort((a, b) => (b.exLider ? 1 : 0) - (a.exLider ? 1 : 0) || b.victorias - a.victorias);
  function nombrarConsejero(ej, id, compania) {
    const s = ej.soldados[id];
    if (!puedeAconsejar(ej, s)) return "Solo aconsejan los retirados que fueron líder, capitán o veteranos.";
    if (![1, 2, 3].includes(compania)) return "Elige una compañía.";
    const otros = consejerosDe(ej).filter(c => c.id !== id);
    if (otros.some(c => c.compania === compania)) return "Esa compañía ya tiene consejero.";
    ej.consejeros = otros.concat([{ id, compania, desde: ej.anio }]);
    hito(s, ej.anio, `Pasa a aconsejar a la ${ROMANO[compania]} compañía.`);
    return null;
  }
  function quitarConsejero(ej, id) {
    const c = consejerosDe(ej).find(x => x.id === id);
    if (!c) return;
    ej.consejeros = consejerosDe(ej).filter(x => x.id !== id);
    hito(ej.soldados[id], ej.anio, "Deja de aconsejar a su compañía.");
  }
  /* Un capitán o un veterano en filas se retira para aconsejar */
  function retirarParaAconsejar(ej, id, compania) {
    const s = ej.soldados[id];
    if (!s || !enFila(ej).includes(s)) return "Ese soldado no está en filas.";
    if (!fueCapitan(s) && S.rangoIndice(s.victorias) < 2) return "Hace falta haber sido capitán o ser veterano.";
    if (consejerosDe(ej).some(c => c.compania === compania)) return "Esa compañía ya tiene consejero.";
    if (s.capitan) { s.fueCapitan = true; quitarCapitan(ej, id); }
    s.estado = "retirado";
    hito(s, ej.anio, `Se retira para aconsejar a los ${S.edadDe(s, ej.anio)} años.`);
    return nombrarConsejero(ej, id, compania);
  }
  /* Qué enseña un consejero, según lo que vivió */
  function ensenanzaDe(ej, s) {
    const g = Math.max(1, s.guerras || 0), uso = s.uso || {};
    if ((s.cicatrices || 0) >= 3 || (uso.borde || 0) >= 4 || (s.secuelas || []).length >= 2) return "hp";
    if ((s.bajas || 0) / g >= 2) return "atq";
    if ((uso.pasos || 0) / g >= 25) return "mov";
    return "def";
  }
  /* A cada soldado de una compañía con consejero se le apunta lo que aprendió (solo en la copia que va a la guerra) */
  function aplicarEnsenanzas(ej, soldados) {
    const ens = {};
    consejerosDe(ej).forEach(c => { ens[c.compania] = ensenanzaDe(ej, ej.soldados[c.id]); });
    soldados.forEach(c => { if (c.compania && ens[c.compania]) c.ensenanza = ens[c.compania]; });
  }

  /* Al cerrar la guerra: qué fue del líder */
  function cerrarLider(ej, est, jIdx, resumen, anioGuerra, gano, rivalFaccion) {
    const L = ej.soldados[ej.liderId];
    if (!L || L.estado !== "lider") return;
    const uL = Object.values(est.unidades).find(u => u.dueno === jIdx && u.lider);
    const caida = est.liderCaido && est.liderCaido[jIdx];
    L.guerras += 1; if (gano) L.ganadas += 1;
    L.victorias += uL ? (uL.vicG || 0) : caida ? caida.vicG || 0 : 0;
    L.bajas += uL ? (uL.bajasG || 0) : 0;
    L.secuelas = L.secuelas || [];
    if (!caida) return;
    const deVerdad = caida.heroe || caida.lider || caida.nemesis || L.secuelas.length >= 3;
    if (deVerdad) {
      L.estado = "caido";
      L.muerte = { anio: anioGuerra, guerra: ej.guerras, causa: caida.por || "la Fractura", lugar: caida.region, rivalFaccion };
      hito(L, anioGuerra, `Muere en ${caida.region}${caida.por ? ` a manos de ${caida.por}` : ""}.`);
      resumen.liderMuerto = L;
      // sus hijos lo lloran
      L.hijos.map(h => ej.soldados[h]).filter(h => h && enFila(ej).includes(h)).forEach(h => {
        h.luto = { por: L.id, nombre: S.nombreCompleto(L), restantes: 3 };
        hito(h, anioGuerra, `Llora a su ${L.sexo === "f" ? "madre" : "padre"}, ${S.nombreCompleto(L)}.`);
        resumen.luto.push({ quien: h, por: L });
      });
      pasarMando(ej, "muerte", resumen);
      return;
    }
    const libres = SECUELAS.filter(x => !L.secuelas.includes(x));
    const sec = libres[ri(ej, libres.length)] || SECUELAS[0];
    L.secuelas.push(sec); L.cicatrices = (L.cicatrices || 0) + 1;
    hito(L, anioGuerra, `Cae malherido en ${caida.region}${caida.por ? ` ante ${caida.por}` : ""}. Queda ${secuela(L, sec)}.`);
    resumen.liderHerido = { s: L, secuela: secuela(L, sec) };
  }
  /* Entre guerras: el líder envejece, tiene hijos, se retira o muere; los consejeros también envejecen */
  function familiaDelLider(ej, rr, resumen) {
    const L = ej.soldados[ej.liderId];
    if (L && L.estado === "lider") {
      const edad = S.edadDe(L, ej.anio);
      if (L.hijos.length < 3 && edad >= 28 && edad <= 56 && L.guerras >= 3 && (!L.ultimoHijo || ej.anio - L.ultimoHijo >= 5) && ninos(ej).length < 6 && rn(ej) < 0.3) tenerHijo(ej, rr, L, resumen);
      if (edad >= 70 && rn(ej) < 0.4) {
        L.estado = "caido"; L.muerte = { anio: ej.anio, guerra: ej.guerras, lugar: "su casa", causa: "la vejez", natural: true };
        hito(L, ej.anio, `Muere de viejo a los ${edad} años.`);
        resumen.vejez.push(L); resumen.liderMuerto = L;
        pasarMando(ej, "vejez", resumen);
      } else if (edad >= 60 && rn(ej) < 0.2) {
        L.estado = "retirado"; L.exLider = true;
        hito(L, ej.anio, `Deja el mando de ${ej.nombre} a los ${edad} años.`);
        resumen.retirados.push(L);
        pasarMando(ej, "retiro", resumen);
        const libre = [1, 2, 3].find(c => !consejerosDe(ej).some(x => x.compania === c));
        if (libre) nombrarConsejero(ej, L.id, libre);
      }
    }
    consejerosDe(ej).forEach(c => {
      const s = ej.soldados[c.id], edad = S.edadDe(s, ej.anio);
      if (edad >= 72 && rn(ej) < 0.35) {
        s.estado = "caido"; s.muerte = { anio: ej.anio, guerra: ej.guerras, lugar: "su casa", causa: "la vejez", natural: true };
        hito(s, ej.anio, `Muere de viejo a los ${edad} años.`);
        resumen.vejez.push(s);
      }
    });
    ej.consejeros = consejerosDe(ej);
  }


  /* --- Conquista: cerrar un asalto (docs/fractura-conquista.md). Más corto que una guerra: experiencia, manías, heridas y
     muertes de los soldados de este ejército que estuvieron en el asalto. lado: "ataque" o "defensa". --- */
  function cerrarAsalto(ej, est, jIdx, lado, lugarNombre) {
    const resumen = { gano: FM.ganoJugador(est, jIdx), muertos: [], heridos: [], ascensos: [] };
    const anio = ej.anio;
    const vivas = Object.values(est.unidades).filter(u => u.dueno === jIdx && u.s && ej.soldados[u.s.id]);
    const caidas = (est.caidos || []).filter(c => c.dueno === jIdx && c.s && ej.soldados[c.s.id]);
    const sumar = (sN, vicG, bajasG) => {
      const s = ej.soldados[sN.id];
      if (sN.usoG) { s.uso = s.uso || {}; Object.keys(sN.usoG).forEach(k => { s.uso[k] = (s.uso[k] || 0) + sN.usoG[k]; }); }
      s.uso = s.uso || {};
      s.uso[lado === "ataque" ? "asaltos" : "defensas"] = (s.uso[lado === "ataque" ? "asaltos" : "defensas"] || 0) + 1;
      if (resumen.gano) s.uso[lado === "ataque" ? "asaltosGanados" : "defensasGanadas"] = (s.uso[lado === "ataque" ? "asaltosGanados" : "defensasGanadas"] || 0) + 1;
      const antes = S.rangoIndice(s.victorias);
      s.victorias += vicG; s.bajas += bajasG; s.cicatrices = sN.cicatrices || s.cicatrices;
      if (S.rangoIndice(s.victorias) > antes) { resumen.ascensos.push(s); if (S.rangoIndice(s.victorias) >= 2 && !s.spec) s.ascensoPendiente = true; }
      return s;
    };
    vivas.forEach(u => sumar(u.s, u.vicG || 0, u.bajasG || 0));
    caidas.forEach(c => {
      const s = sumar(c.s, c.vicG || 0, 0);
      const pHerida = Math.min(0.7, 0.33 + 0.03 * s.stats.VOL + 0.02 * s.stats.CON);
      if (rn(ej) < pHerida) {
        s.herida = { hasta: ej.guerras + 1 }; s.cicatrices = (s.cicatrices || 0) + 1;
        hito(s, anio, `Cae malherido en el asalto a ${lugarNombre}.`);
        resumen.heridos.push(s);
      } else {
        s.estado = "caido"; if (s.capitan) { s.capitan = false; s.compania = null; }
        s.muerte = { anio, guerra: ej.guerras, lugar: lugarNombre, causa: c.por ? c.por.nombre : "el asalto" };
        hito(s, anio, `Muere en el asalto a ${lugarNombre}${c.por ? ` a manos de ${c.por.nombre}` : ""}.`);
        resumen.muertos.push(s);
      }
    });
    return resumen;
  }

  /* --- Gestión: capitanes, compañías y reliquias (lo que hace el jugador entre guerras) --- */
  function nombrarCapitan(ej, id, compania) {
    const s = ej.soldados[id];
    if (!s || !enFila(ej).includes(s)) return "Ese soldado no está en filas.";
    if (S.rangoIndice(s.victorias) < 1) return "Hay que ser al menos soldado para mandar una compañía.";
    if (capitanes(ej).filter(c => c.id !== id).some(c => c.compania === compania)) return "Esa compañía ya tiene capitán.";
    if (!s.capitan && capitanes(ej).length >= MAX_CAPITANES) return `Solo puedes nombrar ${MAX_CAPITANES} capitanes.`;
    s.capitan = true; s.compania = compania; s.fueCapitan = true;
    if (!s.apodo) s.apodo = null;
    hito(s, ej.anio, `Nombrado capitán de la ${["", "I", "II", "III"][compania]} compañía.`);
    return null;
  }
  function quitarCapitan(ej, id) {
    const s = ej.soldados[id];
    if (!s || !s.capitan) return;
    s.capitan = false;
    hito(s, ej.anio, "Deja el mando de su compañía.");
    todos(ej).forEach(o => { if (o.compania === s.compania && o.id !== id) o.compania = null; });
    s.compania = null;
  }
  function asignarCompania(ej, id, compania) {
    const s = ej.soldados[id];
    if (!s || s.capitan) return "Ese soldado es capitán.";
    if (compania && !capitanes(ej).some(c => c.compania === compania)) return "Esa compañía no tiene capitán.";
    if (compania && enFila(ej).filter(o => o.compania === compania && !o.capitan).length >= 4 && s.compania !== compania) return "La compañía está completa (capitán y cuatro soldados).";
    s.compania = compania || null;
    return null;
  }
  function equipar(ej, soldadoId, reliquiaId) {
    const s = ej.soldados[soldadoId], rel = ej.reliquias[reliquiaId];
    if (!s || !rel || rel.estado === "perdida") return "No se puede.";
    if (rel.slot === "estandarte" && !s.capitan) return "Solo un capitán lleva estandarte.";
    // Quitársela a quien la lleva
    todos(ej).forEach(o => { Object.keys(o.equipo || {}).forEach(k => { if (o.equipo[k] === reliquiaId) delete o.equipo[k]; }); });
    const previa = s.equipo[rel.slot];
    s.equipo[rel.slot] = reliquiaId;
    const ult = rel.propietarios[rel.propietarios.length - 1];
    const heredada = ult && ult.sId && s.padre === ult.sId;
    rel.propietarios.push({ nombre: S.nombreCompleto(s), sId: s.id, desde: ej.anio, heredada: !!heredada });
    hito(s, ej.anio, heredada ? `Recibe ${rel.nombre}, la que llevaba su ${s.sexo === "f" ? "padre" : "padre"}.` : `Recibe ${rel.nombre}.`);
    void previa;
    return null;
  }
  function desequipar(ej, soldadoId, slot) {
    const s = ej.soldados[soldadoId];
    if (s && s.equipo && s.equipo[slot]) delete s.equipo[slot];
  }
  function renombrarEjercito(ej, nombre) { ej.nombre = String(nombre).trim().slice(0, 40) || ej.nombre; }

  /* --- Preparar una guerra --- */
  function elegirContingenteAuto(ej) {
    const lim = limiteContingente(ej);
    const lista = disponibles(ej).slice().sort((a, b) => {
      const pa = (a.capitan ? 100 : 0) + a.victorias + S.rangoIndice(a.victorias) * 5;
      const pb = (b.capitan ? 100 : 0) + b.victorias + S.rangoIndice(b.victorias) * 5;
      return pb - pa;
    });
    // Variedad: no más de la mitad de la misma clase
    const out = [], cuenta = {};
    lista.forEach(s => { if (out.length < lim && (cuenta[s.clase] || 0) < Math.ceil(lim / 2)) { out.push(s.id); cuenta[s.clase] = (cuenta[s.clase] || 0) + 1; } });
    lista.forEach(s => { if (out.length < lim && !out.includes(s.id)) out.push(s.id); });
    return out;
  }

  function rivalElegido(ej, preferida) {
    if (preferida && FACCIONES[preferida] && preferida !== ej.faccion) return preferida;
    const otras = Object.keys(FACCIONES).filter(f => f !== ej.faccion);
    // Prefiere facciones contra las que aún no se ganó
    const nuevas = otras.filter(f => !(ej.victoriasContra[f] > 0));
    const pool = nuevas.length && rn(ej) < 0.6 ? nuevas : otras;
    return pool[ri(ej, pool.length)];
  }

  const elegirOrigen = (fac, r) => fac.origenes[S.ent(r, fac.origenes.length)];

  /* El bando de este ejército para una guerra entre jugadores: soldados clonados y las reliquias que llevan */
  function prepararBando(ej, ids) {
    const lim = limiteContingente(ej);
    const elegidos = (ids && ids.length ? ids : elegirContingenteAuto(ej)).slice(0, lim).map(id => ej.soldados[id]).filter(s => s && disponibles(ej).includes(s));
    const soldados = elegidos.map(s => { const c = clon(s); c.victoriasAntes = s.victorias; return c; });
    const fac = FACCIONES[ej.faccion];
    const r = { s: ej.rs };
    const mezcla = ["guerrero", "cazador", "guerrero", "cazador", "picaro", "paladin"];
    for (let i = soldados.length; i < 6; i++) {
      let clase = mezcla[i % mezcla.length];
      if (CLASES[clase].exclusiva && CLASES[clase].exclusiva !== ej.faccion) clase = "guerrero";
      const s = S.crearSoldado(r, { clase, cultura: fac.cultura, origen: elegirOrigen(fac, r), anio: ej.anio });
      s.victoriasAntes = 0; s.reemplazo = true;
      soldados.push(s);
    }
    ej.rs = r.s;
    const reliquias = [];
    const vistas = new Set();
    soldados.forEach(s => Object.values(s.equipo || {}).forEach(id => { if (ej.reliquias[id] && !vistas.has(id)) { vistas.add(id); reliquias.push(clon(ej.reliquias[id])); } }));
    aplicarEnsenanzas(ej, soldados);
    return { nombre: ej.nombre, faccion: ej.faccion, humano: true, soldados, reliquias, ejercito: true, lider: liderParaGuerra(ej) };
  }

  function prepararGuerra(ej, ids, opciones) {
    opciones = opciones || {};
    const dif = opciones.dificultad || ej.config.dificultad || "normal";
    // Si el jugador pidió una forma de mapa, el lugar al azar no puede ser el Horizonte Roto, que no tiene mar ni formas
    const tiposAzar = Object.keys(TIPOS_FRACTURA).filter(t => !(D.FORMAS_MAPA[opciones.forma] && t === "horizonte"));
    const tipo = TIPOS_FRACTURA[opciones.tipo] ? opciones.tipo : (opciones.tipo === "azar" || !opciones.tipo ? tiposAzar[ri(ej, tiposAzar.length)] : "reinos");
    // Un frente trae sus rivales ya decididos (opciones.rivales); en una guerra libre se elige uno y el resto sale al azar
    const fijos = (opciones.rivales || []).filter(f => FACCIONES[f] && f !== ej.faccion);
    const rival = fijos.length ? fijos[0] : rivalElegido(ej, opciones.rival);
    const bandos = Math.max(2, Math.min(8, opciones.bandos || 2));
    const elegidos = (ids && ids.length ? ids : elegirContingenteAuto(ej)).slice(0, limiteContingente(ej)).map(id => ej.soldados[id]).filter(s => s && disponibles(ej).includes(s));
    const soldados = elegidos.map(s => { const c = clon(s); c.victoriasAntes = s.victorias; return c; });
    // Si faltan soldados, la compañía recibe reclutas para llegar a seis
    const falta = 6 - soldados.length;
    if (falta > 0) {
      const fac = FACCIONES[ej.faccion];
      const r = { s: ej.rs };
      const mezcla = ["guerrero", "cazador", "guerrero", "cazador", "picaro", "paladin"];
      const propia = (FACCIONES[ej.faccion].clasesExtra || []).find(c => !CLASES[c].requiere.edificio && !CLASES[c].sanador);
      if (propia) mezcla.splice(4, 2, propia, propia);
      for (let i = 0; i < falta; i++) {
        let clase = mezcla[(soldados.length + i) % mezcla.length];
        if (CLASES[clase].exclusiva && CLASES[clase].exclusiva !== ej.faccion) clase = "guerrero";
        const s = S.crearSoldado(r, { clase, cultura: fac.cultura, origen: elegirOrigen(fac, r), anio: ej.anio });
        s.victoriasAntes = 0; s.reemplazo = true;
        soldados.push(s);
      }
      ej.rs = r.s;
    }
    const reliquias = [];
    const vistas = new Set();
    soldados.forEach(s => Object.values(s.equipo || {}).forEach(id => { if (ej.reliquias[id] && !vistas.has(id)) { vistas.add(id); reliquias.push(clon(ej.reliquias[id])); } }));
    const semilla = opciones.semilla > 0 ? Math.floor(opciones.semilla) : (Math.floor(rn(ej) * 2147483646) + 1);
    // Un némesis puede volver como capitán del rival
    // El rival crece con tu ejército: más tropas y más curtidas cuanto más has ganado
    const prom = soldados.reduce((a, s) => a + s.victorias, 0) / Math.max(1, soldados.length);
    const jugRival = { nombre: `Fuerzas de ${FACCIONES[rival].corto}`, faccion: rival, humano: false, nivelIA: dif, escala: prom, extraTropas: Math.min(4, Math.floor(ej.ganadas / 4)) };
    const nem = ej.nemesis.filter(n => n.faccion === rival || rn(ej) < 0.35);
    if (nem.length) {
      const n = nem[ri(ej, nem.length)];
      const r = { s: semilla };
      const s = S.crearSoldado(r, { clase: n.clase, cultura: FACCIONES[n.faccion].cultura, origen: "voluntario", anio: ej.anio, edad: 30 });
      s.nombre = n.nombre; s.casa = n.casa; s.apodo = n.apodo; s.victorias = n.victorias; s.capitan = true; s.compania = 1; s.nemesisId = n.id; s.sexo = n.sexo || s.sexo;
      s.stats.CON = Math.min(10, s.stats.CON + 1); s.stats.FUE = Math.min(10, s.stats.FUE + 1);
      jugRival.soldados = [s];
      jugRival.nemesis = n.id;
    }
    aplicarEnsenanzas(ej, soldados);
    const jugadores = [{ nombre: ej.nombre, faccion: ej.faccion, humano: true, soldados, reliquias, ejercito: true, lider: liderParaGuerra(ej) }, jugRival];
    // Con más de dos bandos, los demás se sacan al azar sin repetir ejército
    const usadas = new Set([ej.faccion, rival]);
    for (let i = 2; i < bandos; i++) {
      const libres = Object.keys(FACCIONES).filter(f => !usadas.has(f));
      const pedido = fijos.find(x => !usadas.has(x));
      const f = pedido || libres[ri(ej, libres.length)];
      usadas.add(f);
      jugadores.push({ nombre: `Fuerzas de ${FACCIONES[f].corto}`, faccion: f, humano: false, nivelIA: dif, escala: prom, extraTropas: Math.min(4, Math.floor(ej.ganadas / 4)) });
    }
    // Por equipos: se alternan alrededor del mapa, así cada bando tiene un enemigo a cada lado
    if (opciones.equipos && bandos >= 4 && bandos % 2 === 0) jugadores.forEach((j, i) => { j.equipo = i % 2; });
    // La forma del mapa: la elegida o una al azar
    const formas = Object.keys(D.FORMAS_MAPA);
    const forma = D.FORMAS_MAPA[opciones.forma] ? opciones.forma : formas[ri(ej, formas.length)];
    const tamano = opciones.tamano || "normal";
    const mapaPara = Math.max(jugadores.length, Math.min(8, opciones.mapaPara || jugadores.length));
    return { semilla, tipo, forma, tamano, mapaPara, dificultad: dif, anio: ej.anio, hold: 6, jugadores, rivalFaccion: rival, ids: elegidos.map(s => s.id) };
  }

  /* --- Cerrar una guerra --- */
  const NOMBRE_RANGO = i => RANGOS[i].nombre;

  const APODOS_TERRENO = ["bosque", "montana", "desierto", "huesos", "magica", "vacio"];
  function apodoSiProcede(ej, s, r, ctx) {
    if (s.apodo) return;
    // Nadie del ejército (vivo o muerto) repite el apodo de otro
    const usados = new Set(todos(ej).map(o => o.apodo).filter(Boolean));
    const ap = tipo => S.apodoPara(r, s, tipo, usados);
    const u = s.uso || {}, g = u.golpes || 0;
    const odio = Object.keys(u).filter(k => k.startsWith("f:")).sort((a, b) => u[b] - u[a])[0];
    // el terreno donde más ha peleado, si es más de la mitad de las veces (y tiene títulos propios)
    const ters = Object.keys(u).filter(k => k.startsWith("t:")), totT = ters.reduce((a, k) => a + u[k], 0);
    const topT = ters.sort((a, b) => u[b] - u[a])[0];
    const terreno = topT && totT >= 8 && u[topT] >= totT * 0.55 && APODOS_TERRENO.includes(topT.slice(2)) ? topT.slice(2) : null;
    // Primero lo que más se recuerda: matar jefes y no morir
    if ((u.jefes || 0) >= 1 && rn(ej) < 0.8) s.apodo = ap("jefes");
    else if ((u.borde || 0) >= 3) s.apodo = ap("inmortal");
    else if ((s.renacido || 0) >= 1 && rn(ej) < 0.7) s.apodo = ap("renacido");
    else if ((s.secuelas || []).length && rn(ej) < 0.6) s.apodo = ap("secuela");
    else if ((s.oficiales || 0) >= 3 && rn(ej) < 0.7) s.apodo = ap("oficiales");
    else if (((u.asaltos || 0) >= 10 || (u.muros || 0) >= 20) && rn(ej) < 0.7) s.apodo = ap("asedio");
    else if ((u.defensas || 0) >= 5 && (u.desdeMuro || 0) >= 3 && rn(ej) < 0.7) s.apodo = ap("muralla");
    else if (s.luto && rn(ej) < 0.4) s.apodo = ap("luto");
    else if (odio && u[odio] >= 5 && FACCIONES[odio.slice(2)] && rn(ej) < 0.6 && !usados.has(`Azote de ${FACCIONES[odio.slice(2)].corto}`)) s.apodo = `Azote de ${FACCIONES[odio.slice(2)].corto}`;
    else if ((u.monstruos || 0) >= 3 && rn(ej) < 0.7) s.apodo = ap("monstruos");
    else if ((s.cicatrices || 0) >= 1 && rn(ej) < 0.7) s.apodo = ap("cicatriz");
    else if (ctx && ctx.bajasG >= 4) s.apodo = ap("matador");
    else if (g >= 10 && (u.lejos || 0) >= g * 0.7) s.apodo = ap("lejos");
    else if (g >= 10 && (u.cerca || 0) >= g * 0.85 && rn(ej) < 0.6) s.apodo = ap("cerca");
    else if ((u.solos || 0) >= 8) s.apodo = ap("solos");
    else if ((u.ciudades || 0) + (u.ruinas || 0) >= 4) s.apodo = ap("saqueo");
    else if ((u.mar || 0) >= 6) s.apodo = ap("mar");
    else if ((u.pasos || 0) >= 60 && rn(ej) < 0.5) s.apodo = ap("andarin");
    else if ((u.trampa || 0) >= 3) s.apodo = ap("trampas");
    else if ((s.guerras || 0) >= 4 && (s.ganadas || 0) === s.guerras && rn(ej) < 0.6) s.apodo = ap("invicto");
    else if ((s.guerras || 0) >= 5 && (s.ganadas || 0) <= 1 && rn(ej) < 0.6) s.apodo = ap("derrotas");
    else if ((s.bajas || 0) >= 10 && g > 0 && s.bajas / g >= 0.5 && rn(ej) < 0.6) s.apodo = ap("certero");
    else if (terreno && rn(ej) < 0.6) s.apodo = ap(terreno);
    else if (S.rangoIndice(s.victorias) >= 2 && s.stats.VEL >= 8) s.apodo = ap("veloz");
    else if (S.rangoIndice(s.victorias) >= 2 && s.stats.INT >= 8) s.apodo = ap("sabio");
    else if (S.rangoIndice(s.victorias) >= 2 && s.stats.CON >= 8) s.apodo = ap("firme");
    else if (S.rangoIndice(s.victorias) >= 3 && rn(ej) < 0.5) s.apodo = ap("longevo");
    if (s.apodo) hito(s, ej.anio, `Empiezan a llamarlo ${s.apodo}.`);
  }

  function cerrarGuerra(ej, est, cfg, jIdx) {
    jIdx = jIdx || 0;
    const rr = { s: ej.rs };
    const jug = est.jugadores[jIdx];
    const gano = FM.ganoJugador(est, jIdx), empate = est.ganador === "empate", perdio = !gano && !empate;
    // El rival principal: quien ganó si perdiste; si no, el enemigo que más puntos hizo
    const esRival = d => d !== null && d >= 0 && FM.hostil(est, d, jIdx);
    const rivales = est.jugadores.filter(o => esRival(o.id)).sort((a, b) => FM.puntuacion(est, b.id) - FM.puntuacion(est, a.id));
    const rivalPrincipal = perdio && est.ganador !== null && esRival(est.ganador) ? est.jugadores[est.ganador] : rivales[0];
    const rivalFaccion = rivalPrincipal.faccion;
    const resumen = { levasPerdidas: 0, heridos: [], gano, perdio, empate, ascensos: [], muertos: [], nacimientos: [], alistados: [], retirados: [], renacidos: [], reliquiasPerdidas: [], reliquiasHalladas: [], luto: [], nemesisNuevo: [], nemesisCaido: [], vejez: [], sinFamilia: [], ganancias: [] };
    const anioGuerra = ej.anio;
    ej.guerras += 1;
    // Los que desertaron cuando su bando rompió un pacto no vuelven a filas
    (est.desertaron || []).filter(d => d.de === jIdx).forEach(d => {
      const s = ej.soldados[d.id];
      if (!s || s.estado === "caido") return;
      s.estado = "retirado"; if (s.capitan) { s.capitan = false; s.compania = null; }
      hito(s, anioGuerra, "Deserta: se niega a traicionar a sus aliados.");
      resumen.retirados.push(s);
    });
    if (gano) { ej.ganadas += 1; ej.victoriasContra[rivalFaccion] = (ej.victoriasContra[rivalFaccion] || 0) + 1; } else if (perdio) ej.perdidas += 1; else ej.empatadas += 1;

    // Participantes: los que quedan en pie y los que cayeron
    const unidadesVivas = Object.values(est.unidades).filter(u => u.dueno === jIdx && u.s);
    const caidosGuerra = (est.caidos || []).filter(c => c.dueno === jIdx);
    const participantes = [];
    const rangoAntes = {};
    // De los reclutas que se hicieron durante la guerra solo se quedan los cinco que más destacaron
    const admitidos = new Set(unidadesVivas.filter(u => !u.lider && !ej.soldados[u.s.id]).sort((a, b) => (b.vicG || 0) - (a.vicG || 0)).slice(0, 5).map(u => u.s.id));
    const actualizar = (sNuevo, vicG, bajasG, esCaido) => {
      let s = ej.soldados[sNuevo.id];
      const nuevoEnCampana = !s;
      if (nuevoEnCampana && (esCaido || !admitidos.has(sNuevo.id))) { resumen.levasPerdidas += 1; return null; }
      if (nuevoEnCampana) {
        s = clon(sNuevo);
        s.ingreso = anioGuerra;
        hito(s, anioGuerra, "Se alista durante la guerra.");
        ej.soldados[s.id] = s;
        resumen.alistados.push(s);
      } else {
        // Se copian los datos que cambian en la guerra
        s.equipo = clon(sNuevo.equipo || {});
        s.cicatrices = sNuevo.cicatrices || 0;
        s.oficiales = sNuevo.oficiales || 0;
        s.reanimado = sNuevo.reanimado || false;
      }
      // Lo que hizo en esta guerra se suma a lo de siempre (manías y apodos)
      if (sNuevo.usoG) { s.uso = s.uso || {}; Object.keys(sNuevo.usoG).forEach(k => { s.uso[k] = (s.uso[k] || 0) + sNuevo.usoG[k]; }); }
      delete s.usoG;
      rangoAntes[s.id] = nuevoEnCampana ? 0 : S.rangoIndice(s.victorias);
      s.victorias += vicG;
      s.bajas += bajasG;
      s.guerras += 1;
      if (gano) s.ganadas += 1;
      participantes.push({ s, vicG, bajasG, esCaido });
      return s;
    };
    unidadesVivas.forEach(u => { if (!u.lider) actualizar(u.s, u.vicG || 0, u.bajasG || 0, false); });
    caidosGuerra.forEach(c => { const s = actualizar(c.s, c.vicG || 0, 0, true); if (s) { s.muerte = c.s.muerte; c._s = s; } });

    // Caídos: a veces quedan gravemente heridos en vez de morir; después, la inmortalidad
    caidosGuerra.forEach(c => {
      const s = c._s;
      if (!s || s.estado === "caido" || s.estado === "renaciente") return;
      const pHerida = Math.min(0.65, 0.28 + 0.03 * s.stats.VOL + 0.02 * s.stats.CON);
      if (rn(ej) < pHerida) {
        s.herida = { hasta: ej.guerras + 2 };
        s.cicatrices = (s.cicatrices || 0) + 1;
        s.muerte = null;
        hito(s, anioGuerra, `Cae en ${c.region} y lo dan por muerto, pero sobrevive con heridas graves.`);
        resumen.heridos.push(s);
        c._herido = true;
        return;
      }
      s.estado = "caido";
      const killer = c.por;
      s.muerte = Object.assign({}, s.muerte, { anio: anioGuerra, guerra: ej.guerras, causa: killer ? killer.nombre : "la Fractura", rivalFaccion });
      hito(s, anioGuerra, `Muere en ${c.region}${killer ? ` a manos de ${killer.nombre}` : ""}.`);
      resumen.muertos.push(s);
      if ((jug.sabEf || {}).inmortalidad && rn(ej) < 0.5) {
        s.estado = "activo"; s.muerte = null; s.renacido = (s.renacido || 0) + 1; s.cicatrices = (s.cicatrices || 0) + 1;
        s.nacimiento += 2;   // vuelve distinto
        hito(s, anioGuerra, "Regresa como Renaciente.");
        resumen.muertos.splice(resumen.muertos.indexOf(s), 1);
        resumen.renacidos.push(s);
      }
    });

    // Reliquias: las que llevaban los vivos, las del reliquiario de la guerra y las que se quedaron en el suelo
    const idsEnGuerra = new Set(Object.keys(est.reliquias));
    idsEnGuerra.forEach(id => {
      const inst = est.reliquias[id];
      const eraMia = !!ej.reliquias[id];
      let ubicacion = null;     // "viva" (la lleva un soldado), "mochila", "suelo", "cae"
      if (unidadesVivas.some(u => u.s && Object.values(u.s.equipo || {}).includes(id))) ubicacion = "viva";
      else if (jug.mochila.includes(id)) ubicacion = "mochila";
      else if (est.casillas.some(f => f.some(c => c.objetos.includes(id)))) ubicacion = "suelo";
      else if (rivales.some(o => o.mochila.includes(id)) || Object.values(est.unidades).some(u => esRival(u.dueno) && u.s && Object.values(u.s.equipo || {}).includes(id))) ubicacion = "enemigo";
      if (!eraMia && !["viva", "mochila"].includes(ubicacion)) return;
      if (ubicacion === "enemigo" && !eraMia) return;
      const registro = ej.reliquias[id] || (ej.reliquias[id] = Object.assign({ estado: "activa" }, clon(inst)));
      registro.propietarios = clon(inst.propietarios);
      if (ubicacion === "enemigo") { registro.estado = "perdida"; resumen.reliquiasPerdidas.push(registro); return; }
      if (ubicacion === "suelo") {
        if (gano || (empate && rn(ej) < 0.5)) { registro.estado = "activa"; }
        else if (rn(ej) < 0.5) { registro.estado = "perdida"; resumen.reliquiasPerdidas.push(registro); return; }
      }
      if (!eraMia) resumen.reliquiasHalladas.push(registro);
      // Las de los soldados caídos quedan sin dueño en el reliquiario
      todos(ej).forEach(o => { if (o.estado === "caido") Object.keys(o.equipo || {}).forEach(k => { if (o.equipo[k] === id) delete o.equipo[k]; }); });
    });
    // Los caídos y los heridos graves ya no llevan nada: lo suyo queda en el reliquiario
    caidosGuerra.forEach(c => { if (c._s) c._s.equipo = {}; });

    // Compañeros de armas: cada par que luchó junto suma una guerra
    for (let i = 0; i < participantes.length; i++) for (let k = i + 1; k < participantes.length; k++) {
      const a = participantes[i].s, b = participantes[k].s;
      a.companeros[b.id] = (a.companeros[b.id] || 0) + 1;
      b.companeros[a.id] = (b.companeros[a.id] || 0) + 1;
    }
    // Luto: quienes más combatieron junto a un caído
    resumen.muertos.forEach(m => {
      const amigos = participantes.filter(p => !p.esCaido && p.s.estado !== "caido" && (p.s.companeros[m.id] || 0) >= 3).sort((a, b) => (b.s.companeros[m.id] || 0) - (a.s.companeros[m.id] || 0)).slice(0, 2);
      amigos.forEach(p => {
        p.s.luto = { por: m.id, nombre: S.nombreCompleto(m), restantes: 3 };
        hito(p.s, anioGuerra, `Llora a ${S.nombreCompleto(m)}, con quien combatió ${p.s.companeros[m.id]} veces.`);
        resumen.luto.push({ quien: p.s, por: m });
      });
    });
    todos(ej).forEach(s => {
      if (s.luto && !resumen.luto.some(l => l.quien === s)) { s.luto.restantes -= 1; if (s.luto.restantes <= 0) s.luto = null; }
    });

    // Rangos, ascensos y apodos
    participantes.forEach(p => {
      const s = p.s;
      if (p.esCaido && s.estado === "caido") return;
      const nuevo = S.rangoIndice(s.victorias);
      if (nuevo > (rangoAntes[s.id] || 0)) {
        hito(s, anioGuerra, `Asciende a ${NOMBRE_RANGO(nuevo)} con ${s.victorias} victorias.`);
        resumen.ascensos.push({ s, rango: NOMBRE_RANGO(nuevo) });
      }
      if (nuevo >= 2 && !s.spec) s.ascensoPendiente = true;
      apodoSiProcede(ej, s, rr, { bajasG: p.bajasG });
      if (gano && s.stats.INT >= 8 && !p.esCaido) s.victorias += 1;   // los estudiosos aprenden de lo que viven
    });

    // Némesis: quien mató a un veterano y sigue vivo vuelve la próxima vez; quien cae por tu mano desaparece
    caidosGuerra.forEach(c => {
      const s = c._s;
      if (est.pvp || !s || !c.por || c.por.dueno === jIdx || s.estado !== "caido") return;
      const sigue = c.por.uid && est.unidades[c.por.uid];
      if (!sigue || !c.por.sId) return;
      const asesino = est.unidades[c.por.uid].s;
      if (!asesino || S.rangoIndice(s.victorias) < 1) return;
      let n = ej.nemesis.find(x => x.nombre === asesino.nombre && x.casa === asesino.casa);
      if (!n) {
        n = { id: `n${ej.nemesis.length + 1}${asesino.id.slice(1, 4)}`, nombre: asesino.nombre, casa: asesino.casa, sexo: asesino.sexo, apodo: asesino.apodo, clase: asesino.clase, faccion: c.por.faccion || rivalFaccion, victorias: asesino.victorias + (est.unidades[c.por.uid].vicG || 0), bajas: [] };
        ej.nemesis.push(n);
        resumen.nemesisNuevo.push(n);
      }
      n.bajas.push(s.id);
    });
    (est.caidos || []).filter(c => esRival(c.dueno) && c.s.nemesisId).forEach(c => {
      const i = ej.nemesis.findIndex(n => n.id === c.s.nemesisId);
      if (i >= 0) { resumen.nemesisCaido.push(ej.nemesis[i]); ej.nemesis.splice(i, 1); }
    });

    // El líder: lo que hizo, si cayó y si alguien hereda el mando
    cerrarLider(ej, est, jIdx, resumen, anioGuerra, gano, rivalFaccion);

    // El tiempo pasa: 1 o 2 años por guerra
    const paso = 1 + (rn(ej) < 0.5 ? 1 : 0);
    ej.anio += paso;
    // Hijos, retiros y vejez
    procesarFamilia(ej, rr, resumen);
    familiaDelLider(ej, rr, resumen);
    ej.rs = rr.s;

    // Historia
    const logros = calcularLogros(ej, est, jIdx, resumen);
    const reg = { n: ej.guerras, anio: anioGuerra, resultado: gano ? "victoria" : perdio ? "derrota" : "empate", rival: rivalFaccion, tipo: est.tipo, turnos: est.turno, razon: est.razon,
      bajas: est.stats.bajas.slice(), muertos: resumen.muertos.map(s => S.nombreCompleto(s)), logros, sucesion: resumen.sucesion || null };
    ej.historia.push(reg);
    if (ej.historia.length > MAX_HISTORIA) ej.historia.splice(0, ej.historia.length - MAX_HISTORIA);
    resumen.registro = reg;
    resumen.logros = logros;
    return resumen;
  }

  function calcularLogros(ej, est, jIdx, resumen) {
    const l = [];
    const gano = FM.ganoJugador(est, jIdx);
    const rivalFac = (ej.historia.length && ej.historia[ej.historia.length - 1].rival) || null;
    if (gano) l.push("victoria");
    if (gano && est.dificultad === "dificil") l.push("victoria_dificil");
    if (gano && est.razon && est.razon.includes("Núcleo")) l.push("nucleo");
    if (gano && est.razon && est.razon.includes("capital")) l.push("capital");
    est.jugadores.forEach(o => { if (gano && o.id !== jIdx && FM.hostil(est, o.id, jIdx) && ej.victoriasContra[o.faccion] === 1) l.push(`primera_victoria:${o.faccion}`); });
    void rivalFac;
    if (resumen.ascensos.some(a => a.rango === "Leyenda")) l.push("leyenda");
    if (resumen.nemesisCaido.length) l.push("nemesis");
    if (casas(ej).some(c => c.generaciones >= 3)) l.push("tres_generaciones");
    if (resumen.reliquiasHalladas.length) l.push("reliquia");
    return l;
  }

  /* Hijos, establecimiento, retiro y vejez: se resuelve al cerrar cada guerra */
  function procesarFamilia(ej, rr, resumen) {
    // Los niños que ya tienen edad se alistan
    ninos(ej).forEach(n => {
      if (S.edadDe(n, ej.anio) >= EDAD_ALISTARSE) {
        n.estado = "activo"; n.ingreso = ej.anio;
        hito(n, ej.anio, `Se alista a los ${S.edadDe(n, ej.anio)} años.`);
        resumen.alistados.push(n);
      }
    });
    // Establecerse y tener descendencia
    enFila(ej).forEach(s => {
      if (s.estado === "caido" || s.hijos.length >= 3) return;
      const edad = S.edadDe(s, ej.anio);
      if (edad < 28 || s.victorias < 10 || S.aniosDeServicio(s, ej.anio) < 4) return;
      if (s.ultimoHijo && ej.anio - s.ultimoHijo < 5) return;
      if (rn(ej) > 0.3) return;
      const sinFamilia = todos(ej).filter(o => o.estado === "nino").length >= 6;
      if (sinFamilia) return;
      tenerHijo(ej, rr, s, resumen);
    });
    // Retiro y vejez
    enFila(ej).forEach(s => {
      const edad = S.edadDe(s, ej.anio);
      if (edad >= 66 && rn(ej) < 0.5) {
        s.estado = "caido"; s.muerte = { anio: ej.anio, guerra: ej.guerras, lugar: "su casa", causa: "la vejez", natural: true };
        hito(s, ej.anio, `Muere en paz a los ${edad} años.`);
        resumen.vejez.push(s);
      } else if (edad >= 52 && rn(ej) < 0.25) {
        s.estado = "retirado"; if (s.capitan) { s.capitan = false; s.compania = null; }
        hito(s, ej.anio, `Se retira del servicio a los ${edad} años.`);
        resumen.retirados.push(s);
      }
    });
    // El ejército tiene un tope: se retiran los más veteranos y viejos
    let activos = enFila(ej);
    while (activos.length > MAX_SOLDADOS) {
      const s = activos.slice().sort((a, b) => S.edadDe(b, ej.anio) - S.edadDe(a, ej.anio))[0];
      s.estado = "retirado"; hito(s, ej.anio, "Se retira para dejar sitio a los nuevos.");
      resumen.retirados.push(s);
      activos = enFila(ej);
    }
  }

  function tenerHijo(ej, rr, padre, resumen) {
    const fac = FACCIONES[ej.faccion];
    // Pareja: otro soldado que lleva tiempo a su lado, o alguien de fuera
    let pareja = null;
    const candidatos = enFila(ej).filter(o => o.id !== padre.id && !S.parentescoEntre(padre, o) && (padre.companeros[o.id] || 0) >= 4 && !o.pareja && o.estado !== "caido" && S.edadDe(o, ej.anio) >= 22);
    if (candidatos.length && rn(ej) < 0.4) pareja = candidatos[ri(ej, candidatos.length)];
    const sexo = rn(ej) < 0.5 ? "m" : "f";
    // Clase del hijo: la del padre la mitad de las veces
    const clases = Object.keys(CLASES).filter(c => !CLASES[c].noReclutable && (!CLASES[c].exclusiva || CLASES[c].exclusiva === ej.faccion) && c !== "eco");
    const clase = rn(ej) < 0.5 && !CLASES[padre.clase].noReclutable ? padre.clase : clases[ri(ej, clases.length)];
    const madreNombre = pareja ? null : S.nombreNuevo(rr, fac.cultura, padre.sexo === "f" ? "m" : "f");
    const hijo = S.crearSoldado(rr, { clase, cultura: fac.cultura, origen: padre.origen === "eco" || padre.origen === "criatura" ? padre.origen : "habitante", anio: ej.anio, edad: 0, sexo, casa: padre.casa, padre, nacimiento: ej.anio, madreId: pareja ? pareja.id : null, madreNombre });
    hijo.estado = "nino";
    hijo.ingreso = ej.anio + EDAD_ALISTARSE;
    hito(hijo, ej.anio, `Nace ${sexo === "f" ? "hija" : "hijo"} de ${S.nombreCompleto(padre)}${pareja ? ` y ${S.nombreCompleto(pareja)}` : ""}.`);
    ej.soldados[hijo.id] = hijo;
    padre.hijos.push(hijo.id);
    padre.ultimoHijo = ej.anio;
    if (padre.estado === "activo") { padre.estado = "establecido"; hito(padre, ej.anio, "Se establece y forma una familia."); }
    if (pareja) {
      padre.pareja = pareja.id; pareja.pareja = padre.id; pareja.hijos.push(hijo.id);
      if (pareja.estado === "activo") pareja.estado = "establecido";
      hito(pareja, ej.anio, `Tiene ${sexo === "f" ? "una hija" : "un hijo"} con ${S.nombreCompleto(padre)}.`);
    } else { padre.parejaNombre = madreNombre; }
    resumen.nacimientos.push({ hijo, padre, pareja });
  }

  /* Ascensos: el jugador elige la especialización de un veterano */
  function elegirEspecializacion(ej, id, spec) {
    const s = ej.soldados[id];
    if (!s || !D.ESPECIALIZACIONES[spec]) return "No se puede.";
    s.spec = spec; s.ascensoPendiente = false;
    hito(s, ej.anio, `Elige ser ${D.ESPECIALIZACIONES[spec].nombre.toLowerCase()}.`);
    return null;
  }
  const pendientesDeAscenso = ej => enFila(ej).filter(s => s.ascensoPendiente);

  /* Relaciones de un soldado: familia y compañeros de armas */
  function relaciones(ej, s) {
    const out = [];
    const cita = (o, tipo) => out.push({ tipo, s: o });
    if (s.padre && ej.soldados[s.padre]) cita(ej.soldados[s.padre], s.sexo === "f" ? "hija de" : "hijo de");
    if (s.madre && ej.soldados[s.madre]) cita(ej.soldados[s.madre], s.sexo === "f" ? "hija de" : "hijo de");
    if (s.pareja && ej.soldados[s.pareja]) cita(ej.soldados[s.pareja], "pareja");
    s.hijos.forEach(h => { if (ej.soldados[h]) cita(ej.soldados[h], ej.soldados[h].sexo === "f" ? "padre de" : "padre de"); });
    todos(ej).forEach(o => { if (o.id !== s.id && o.padre && o.padre === s.padre) cita(o, "hermano"); });
    Object.keys(s.companeros).filter(id => (s.companeros[id] || 0) >= 3 && ej.soldados[id] && !out.some(r => r.s.id === id)).sort((a, b) => s.companeros[b] - s.companeros[a]).slice(0, 4)
      .forEach(id => out.push({ tipo: `compañero de ${s.companeros[id]} guerras`, s: ej.soldados[id] }));
    return out;
  }

  /* Dibujo del árbol de una casa: del más antiguo a los hijos */
  function arbolDeCasa(ej, nombreCasa) {
    const miembros = todos(ej).filter(s => s.casa === nombreCasa);
    const raices = miembros.filter(s => !s.padre || !ej.soldados[s.padre] || ej.soldados[s.padre].casa !== nombreCasa);
    const hijosDe = s => miembros.filter(o => o.padre === s.id).sort((a, b) => a.nacimiento - b.nacimiento);
    const nodo = s => ({ s, hijos: hijosDe(s).map(nodo) });
    return raices.sort((a, b) => a.nacimiento - b.nacimiento).map(nodo);
  }

  /* Reliquia con su historial de propietarios */
  function historialReliquia(ej, id) { const r = ej.reliquias[id]; return r ? r.propietarios.slice() : []; }

  /* Los ejércitos de antes podían repetir apodos: al segundo que lo lleve se le da otro de la misma lista */
  function repararApodos(ej) {
    const vistos = new Set();
    let cambios = 0;
    todos(ej).slice().sort((a, b) => (a.nacimiento - b.nacimiento) || (a.id < b.id ? -1 : 1)).forEach(s => {
      if (!s.apodo) return;
      if (!vistos.has(s.apodo)) { vistos.add(s.apodo); return; }
      const tipo = Object.keys(D.APODOS).find(k => D.APODOS[k].some(par => par.includes(s.apodo)));
      const r = { s: (parseInt(String(s.id).replace(/\D/g, "").slice(0, 8) || "7", 10) * 2654435761) >>> 0 || 7 };
      const nuevo = S.apodoPara(r, s, tipo || "cicatriz", vistos);
      s.apodo = nuevo; if (nuevo) vistos.add(nuevo);
      cambios++;
    });
    return cambios;
  }

  raiz.FracturaCampana = {
    repararApodos,
    MAX_SOLDADOS, MAX_CAPITANES, crearEjercito, todos, vivos, enFila, caidos, retirados, ninos, capitanes, limiteContingente, casas, reliquiasDe, reliquiasLibres,
    nombrarCapitan, quitarCapitan, asignarCompania, equipar, desequipar, renombrarEjercito, elegirContingenteAuto, prepararBando, prepararGuerra, cerrarGuerra,
    disponibles, convaleciente, elegirEspecializacion, pendientesDeAscenso, relaciones, arbolDeCasa, historialReliquia, calcularLogros, hito, clon,
    MAX_CONSEJEROS, ENSENANZAS, SECUELAS, secuela, liderDe, liderParaGuerra, candidatosSucesion, pasarMando, retirarLider, esLiderActual, parentescoConLider,
    cerrarAsalto, consejerosDe, candidatosConsejero, puedeAconsejar, nombrarConsejero, quitarConsejero, retirarParaAconsejar, ensenanzaDe
  };
  if (typeof module !== "undefined" && module.exports) module.exports = raiz.FracturaCampana;
})(typeof window !== "undefined" ? window : globalThis);
