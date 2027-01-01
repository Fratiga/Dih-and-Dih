/* =============================================================================
   LA FRACTURA: CONQUISTA (modo aparte, docs/fractura-conquista.md). El mundo de una temporada: los lugares reales del
   compendio (data/mapa.js y data/lugares.js) como nodos, sus vecinos por caminos, rutas de mar y cercanía, el reino al que
   pertenece cada uno (los polígonos de data/mapa-mundo.json) y el reparto inicial entre las máquinas de cada facción.
   Es JSON simple y determinista: lo mismo en el navegador, en Node y en el Worker de Cloudflare.
============================================================================= */
(function (raiz) {
  const D = raiz.FRACTURA_DATOS || (typeof require !== "undefined" ? require("./fractura-datos.js") : null);
  const { FACCIONES } = D;

  // El reino del mapa (id de data/mapa-mundo.json) que es la casa de cada facción. Las dos sin reino propio empiezan en uno libre.
  const REINO_FACCION = {
    brurland: "caballeros-del-reino", dolbred: "academia-arcana-de-dolbred", osses: "trono-de-ceniza", asmodeo: "santos-de-asmodeo",
    nikaalia: "nikaalia", seosan: "seosan", okran: "okran", pelgiria: "pelgiria", mravec: "mravec", nernib: "nernib", balutia: "balutia",
    har: "compania-dorada", fel: "hijos-del-acero"       // provisional: la Compañía Dorada en Har y los Hijos del Acero en Fel
  };
  // Tipo de lugar por sus etiquetas, del más fuerte al más flojo
  const TIPOS = {
    capital: { nombre: "Capital", valor: 8, rinde: { oro: 6, materiales: 3 }, guarnicion: 10, muralla: 3, torres: 4, puerta: 3 },
    fortaleza: { nombre: "Fortaleza", valor: 6, rinde: { oro: 2, materiales: 4 }, guarnicion: 8, muralla: 3, torres: 3, puerta: 3 },
    ciudad: { nombre: "Ciudad", valor: 4, rinde: { oro: 4, materiales: 2 }, guarnicion: 6, muralla: 2, torres: 2, puerta: 2 },
    aldea: { nombre: "Aldea", valor: 2, rinde: { oro: 2, materiales: 1 }, guarnicion: 4, muralla: 1, torres: 0, puerta: 1 },
    ruinas: { nombre: "Ruinas", valor: 1, rinde: { oro: 1, materiales: 2 }, guarnicion: 3, muralla: 1, torres: 0, puerta: 0 },
    paraje: { nombre: "Paraje", valor: 1, rinde: { oro: 0, materiales: 2 }, guarnicion: 3, muralla: 0, torres: 0, puerta: 0 }
  };
  const tipoDeEtiquetas = tags => {
    const t = new Set(tags || []);
    if (t.has("capital")) return "capital";
    if (t.has("fortaleza") || t.has("ciudadela")) return "fortaleza";
    if (t.has("ciudad")) return "ciudad";
    if (t.has("aldea") || t.has("pueblo")) return "aldea";
    if (t.has("ruinas")) return "ruinas";
    return "paraje";
  };
  // El terreno del tablero de asalto según lo que dice el lugar
  const terrenoDeEtiquetas = tags => {
    const t = new Set(tags || []);
    if (t.has("montaña") || t.has("volcánico")) return "montana";
    if (t.has("bosque") || t.has("naturaleza")) return "bosque";
    if (t.has("desierto")) return "desierto";
    return "llanura";
  };

  /* --- Geometría --- */
  function anillosDe(geo, e) {
    // Cada anillo es una lista de arcos (k < 0: el arco -k-1 al revés)
    return e.anillos.map(an => {
      const pts = [];
      an.forEach(k => {
        const a = geo.arcos[k < 0 ? -k - 1 : k];
        if (!a) return;
        const p = [];
        for (let i = 0; i < a.p.length; i += 2) p.push([a.p[i], a.p[i + 1]]);
        if (k < 0) p.reverse();
        pts.push(...p);
      });
      return pts;
    });
  }
  function dentroDeAnillo(x, y, pts) {
    let dentro = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-9) + xi) dentro = !dentro;
    }
    return dentro;
  }
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const quitarTildes = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  // El Imperio de Balutia ocupa seis provincias: su máquina solo empieza con Kretor, la del trono; las demás empiezan libres
  const PROVINCIA_PROPIA = { balutia: "Kretor" };

  /* --- El mundo: lugares y vecinos (no cambia de una temporada a otra) --- */
  function construirMundo(LUGARES, PUNTOS, MAPA) {
    const porId = {};
    LUGARES.forEach(l => { porId[l.id] = l; });
    const W = MAPA.ancho, H = MAPA.alto, geo = MAPA.geografia;
    const reinos = geo.estados.map(e => ({ id: e.lugarId || e.id, nombre: e.nombre, anillos: anillosDe(geo, e) }));
    const reinoEn = (x, y) => { const r = reinos.find(q => q.anillos.some(a => a.length > 2 && dentroDeAnillo(x, y, a))); return r ? r.id : null; };
    const vistos = new Set();
    const lugares = [];
    PUNTOS.forEach(p => {
      const l = porId[p.lugarId];
      if (!l || vistos.has(l.id)) return;
      const tags = l.tags || [];
      if (tags.includes("continente") || tags.includes("región") || tags.includes("reino")) return;   // son zonas, no sitios
      vistos.add(l.id);
      const x = (p.x / 100) * W, y = (p.y / 100) * H;
      // El reino: el polígono que lo contiene; si cae fuera (islas, costas), el que dice su ficha
      const provincia = String(l.region || "").split(",")[0].trim();
      const porNombre = reinos.find(r => quitarTildes(r.id) === quitarTildes(provincia));
      const reino = reinoEn(x, y) || (porNombre ? porNombre.id : null);
      lugares.push({ id: l.id, nombre: l.title, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, tipo: tipoDeEtiquetas(tags), terreno: terrenoDeEtiquetas(tags), reino, provincia, costa: tags.includes("puerto") || tags.includes("costa") || tags.includes("archipiélago") || tags.includes("isla") });
    });
    const idx = {};
    lugares.forEach((l, i) => { idx[l.id] = i; });
    const aristas = new Map();          // "i|j" -> { mar, camino }
    const unir = (i, j, mar, camino) => {
      if (i === j) return;
      const k = i < j ? `${i}|${j}` : `${j}|${i}`;
      const a = aristas.get(k) || { mar: false, camino: false };
      if (mar) a.mar = true; if (camino) a.camino = true;
      aristas.set(k, a);
    };
    // Caminos y rutas de mar: cada vértice se asigna al lugar más cercano (si lo hay cerca) y se unen los que se suceden
    const cercano = (x, y, r) => { let m = -1, md = r; lugares.forEach((l, i) => { const d = Math.hypot(l.x - x, l.y - y); if (d < md) { md = d; m = i; } }); return m; };
    const seguir = (lineas, mar) => lineas.forEach(ln => {
      let prev = -1;
      for (let i = 0; i < ln.p.length; i += 2) {
        const n = cercano(ln.p[i], ln.p[i + 1], mar ? 22 : 16);
        if (n >= 0) { if (prev >= 0) unir(prev, n, mar, !mar); prev = n; }
      }
    });
    seguir(MAPA.lineas.caminos || [], false);
    seguir(MAPA.lineas.rutas || [], true);
    // Cercanía: cada lugar con sus 3 más cercanos a menos de 45 px (4 km por píxel: unos 180 km)
    lugares.forEach((a, i) => {
      lugares.map((b, j) => ({ j, d: dist(a, b) })).filter(o => o.j !== i && o.d < 45).sort((p, q) => p.d - q.d).slice(0, 3).forEach(o => unir(i, o.j, false, false));
    });
    // Todo conectado: las islas sueltas se unen por mar a su lugar más cercano
    const comp = () => {
      const c = new Array(lugares.length).fill(-1), ady = lugares.map(() => []);
      aristas.forEach((_, k) => { const [i, j] = k.split("|").map(Number); ady[i].push(j); ady[j].push(i); });
      let n = 0;
      for (let s = 0; s < lugares.length; s++) {
        if (c[s] >= 0) continue;
        const pila = [s]; c[s] = n;
        while (pila.length) { const v = pila.pop(); ady[v].forEach(w => { if (c[w] < 0) { c[w] = n; pila.push(w); } }); }
        n++;
      }
      return { c, n };
    };
    for (let vuelta = 0; vuelta < 200; vuelta++) {
      const { c, n } = comp();
      if (n <= 1) break;
      // el componente más pequeño se une al lugar más cercano de cualquier otro
      const tam = {}; c.forEach(k => { tam[k] = (tam[k] || 0) + 1; });
      const peq = Object.keys(tam).sort((a, b) => tam[a] - tam[b])[0] | 0;
      let mejor = null;
      lugares.forEach((a, i) => { if (c[i] !== peq) return; lugares.forEach((b, j) => { if (c[j] === peq) return; const d = dist(a, b); if (!mejor || d < mejor.d) mejor = { i, j, d }; }); });
      unir(mejor.i, mejor.j, true, false);
    }
    const vecinos = lugares.map(() => []);
    aristas.forEach((a, k) => {
      const [i, j] = k.split("|").map(Number);
      vecinos[i].push({ id: lugares[j].id, mar: a.mar && !a.camino });
      vecinos[j].push({ id: lugares[i].id, mar: a.mar && !a.camino });
    });
    lugares.forEach((l, i) => { l.vecinos = vecinos[i].sort((p, q) => (p.id < q.id ? -1 : 1)); });
    return { v: 1, ancho: W, alto: H, lugares, reinos: reinos.map(r => ({ id: r.id, nombre: r.nombre, faccion: REINO_FACCION[r.id] || null })) };
  }


  /* =============================================================================
     EL MAPA PROPIO DE CONQUISTA (28-dic-2026). No sigue la geografía: son fragmentos del mundo que flotan en la Fractura,
     unidos por puentes, con los nombres de lugares del compendio. Es simétrico para que nadie tenga ventaja de paso:
     - un anillo exterior de provincias de partida, todas iguales (una por cada facción y, si se piden, huecos para
       jugadores que quedan libres hasta que alguien entra);
     - entre cada dos de partida, una provincia libre (tierra de nadie);
     - un anillo interior de provincias libres más ricas, cada una unida a tres de las de fuera;
     - en el centro, el Corazón de la Fractura, lo que más vale.
  ============================================================================= */
  // Forma de cada provincia: [tipo de cada lugar] y sus caminos internos (índices)
  const FORMA = {
    partida: { tipos: ["capital", "ciudad", "ciudad", "aldea", "aldea", "paraje"], caminos: [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 5], [1, 2]] },
    libre: { tipos: ["fortaleza", "ciudad", "aldea", "aldea", "paraje"], caminos: [[0, 1], [0, 2], [1, 3], [2, 4], [3, 4]] },
    interior: { tipos: ["fortaleza", "ciudad", "ciudad", "aldea", "ruinas"], caminos: [[0, 1], [0, 2], [1, 3], [2, 4], [1, 2]] },
    centro: { tipos: ["capital", "fortaleza", "fortaleza", "ciudad", "ciudad", "ruinas"], caminos: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 3], [2, 4], [3, 5], [4, 5]] }
  };
  const TERRENOS_AZAR = ["llanura", "llanura", "bosque", "bosque", "montana", "desierto"];
  function generarMundo(LUGARES, opc) {
    opc = opc || {};
    const facs = opc.facciones || Object.keys(FACCIONES);
    const huecos = opc.huecosJugador || 0;                       // provincias de partida para jugadores
    const r = { s: (opc.semilla >>> 0) || 20271228 };
    const azar = () => { r.s = (Math.imul(r.s, 1664525) + 1013904223) >>> 0; return r.s / 4294967296; };
    const barajar = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
    // Nombres: los sitios del compendio para los lugares y las regiones para las provincias libres
    const sitios = barajar(LUGARES.filter(l => !(l.tags || []).some(t => t === "continente" || t === "región" || t === "reino")).map(l => ({ id: l.id, nombre: l.title, tipo: tipoDeEtiquetas(l.tags), terreno: terrenoDeEtiquetas(l.tags) })));
    // las provincias libres no se llaman como el reino de ninguna facción (confundiría con sus fragmentos)
    const deFaccion = new Set(Object.values(FACCIONES).flatMap(f => [f.origen, f.corto]).map(quitarTildes));
    const regiones = barajar(LUGARES.filter(l => ((l.tags || []).includes("región") || (l.tags || []).includes("reino")) && !deFaccion.has(quitarTildes(l.title)) && !Object.keys(REINO_FACCION).includes(l.id)).map(l => l.title));
    const usados = new Set();
    const nombreProvincia = () => { if (regiones.length) return regiones.shift(); const x = sitios.find(q => !usados.has(q.id)); usados.add(x.id); return x.nombre; };
    const sitioPara = tipo => {
      let k = sitios.findIndex(x => !usados.has(x.id) && x.tipo === tipo);
      if (k < 0) k = sitios.findIndex(x => !usados.has(x.id));
      const x = sitios[k]; usados.add(x.id); return x;
    };
    const lugares = [], provincias = [], aristas = new Set();
    const unir = (a, b) => { if (a !== b) aristas.add(a < b ? `${a}|${b}` : `${b}|${a}`); };
    let W = 1000, C = 500;
    function provincia(clase, id, nombre, cx, cy, ang, extra) {
      const f = FORMA[clase], ids = [];
      f.tipos.forEach((tipo, i) => {
        const x = sitioPara(tipo);
        // los lugares en corro alrededor del centro de la provincia, girados hacia fuera
        const a = ang + (i === 0 ? 0 : ((i - 1) / (f.tipos.length - 1)) * Math.PI * 2), rad = i === 0 ? 0 : 34;
        lugares.push({ id: x.id, nombre: x.nombre, x: Math.round(cx + Math.cos(a) * rad), y: Math.round(cy + Math.sin(a) * rad), tipo, terreno: i === 0 ? "llanura" : TERRENOS_AZAR[Math.floor(azar() * TERRENOS_AZAR.length)], reino: id, provincia: nombre, costa: false });
        ids.push(x.id);
      });
      f.caminos.forEach(([a, b]) => unir(ids[a], ids[b]));
      provincias.push(Object.assign({ id, nombre, clase, lugares: ids, x: Math.round(cx), y: Math.round(cy) }, extra || {}));
      return ids;
    }
    // Anillo exterior: provincias de partida (facciones y huecos de jugador) alternadas con libres
    // los huecos de jugador se reparten entre las facciones, no juntos
    const salidas = [];
    const total = facs.length + huecos;
    let fi = 0, hi = 0;
    for (let i = 0; i < total; i++) {
      const tocaHueco = hi < huecos && (fi >= facs.length || Math.floor(((i + 1) * huecos) / total) > hi);
      if (tocaHueco) salidas.push({ hueco: hi++ }); else salidas.push({ faccion: facs[fi++] });
    }
    // el tamaño crece con las provincias: las de partida por fuera y las libres un poco más adentro, en zigzag
    const N = salidas.length, R1 = Math.max(430, 22 * N + 40), RL = R1 - 120, R2 = Math.max(190, RL - 180);
    C = R1 + 110; W = 2 * C;
    const ext = [];
    salidas.forEach((p, i) => {
      const a = (i / N) * Math.PI * 2 - Math.PI / 2, an = ((i + 0.5) / N) * Math.PI * 2 - Math.PI / 2;
      const nom = p.faccion ? `Fragmento de ${FACCIONES[p.faccion].corto}` : `Fragmento ${["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX"][p.hueco] || p.hueco + 1}`;
      const idP = p.faccion ? `p-${p.faccion}` : `p-hueco${p.hueco}`;
      const ip = provincia("partida", idP, nom, C + Math.cos(a) * R1, C + Math.sin(a) * R1, a, p.faccion ? { faccion: p.faccion } : { hueco: true });
      const il = provincia("libre", `l-${i}`, nombreProvincia(), C + Math.cos(an) * RL, C + Math.sin(an) * RL, an);
      ext.push({ ip, il });
    });
    // Puentes del anillo: cada provincia de partida, con la libre de cada lado (por sus lugares del borde)
    ext.forEach((e, i) => { const prev = ext[(i - 1 + N) % N]; unir(e.ip[1], e.il[2]); unir(e.ip[2], prev.il[3]); });
    // Anillo interior: una provincia rica por cada tres de fuera, unida a sus tres libres y a sus vecinas
    const M = Math.max(3, Math.round(N / 3)), int = [];
    for (let k = 0; k < M; k++) {
      const a = ((k + 0.5) / M) * Math.PI * 2 - Math.PI / 2;
      int.push(provincia("interior", `i-${k}`, nombreProvincia(), C + Math.cos(a) * R2, C + Math.sin(a) * R2, a));
    }
    ext.forEach((e, i) => { const k = Math.floor((i / N) * M) % M; unir(e.il[0], int[k][1]); });
    int.forEach((ii, k) => unir(ii[3], int[(k + 1) % M][4]));
    // El centro
    const centro = provincia("centro", "corazon", "Corazón de la Fractura", C, C, 0);
    int.forEach((ii, k) => unir(ii[0], centro[1 + (k % 5)]));
    const idx = {};
    lugares.forEach(l => { idx[l.id] = l; l.vecinos = []; });
    aristas.forEach(k => { const [a, b] = k.split("|"); idx[a].vecinos.push({ id: b, mar: idx[a].reino !== idx[b].reino }); idx[b].vecinos.push({ id: a, mar: idx[a].reino !== idx[b].reino }); });
    lugares.forEach(l => l.vecinos.sort((p, q) => (p.id < q.id ? -1 : 1)));
    return { v: 2, propio: true, ancho: Math.round(W), alto: Math.round(W), lugares, reinos: provincias.map(p => ({ id: p.id, nombre: p.nombre, faccion: p.faccion || null, hueco: !!p.hueco, clase: p.clase, x: p.x, y: p.y, lugares: p.lugares })) };
  }

  /* --- Defensas de partida de un lugar --- */
  function defensasIniciales(tipo) {
    const t = TIPOS[tipo];
    return {
      muralla: t.muralla, puerta: t.puerta, torres: t.torres, foso: tipo === "capital" || tipo === "fortaleza", trampas: 0, levas: tipo === "capital" || tipo === "fortaleza",
      danos: {}          // tramo de muralla -> vida perdida que aún no se ha reparado
    };
  }

  /* --- Una temporada nueva: cada lugar con su dueño y sus defensas --- */
  function crearTemporada(mundo, opc) {
    opc = opc || {};
    const lugares = {};
    mundo.lugares.forEach(l => {
      let fac = mundo.reinos.find(r => r.id === l.reino);
      if (!mundo.propio && fac && PROVINCIA_PROPIA[fac.id] && l.provincia !== PROVINCIA_PROPIA[fac.id]) fac = null;
      lugares[l.id] = {
        id: l.id, dueno: fac && fac.faccion ? { tipo: "maquina", faccion: fac.faccion } : { tipo: "libre" },
        defensas: defensasIniciales(l.tipo), guarnicion: [], conducta: "muralla", escudo: 0, desde: 0
      };
    });
    return { v: 1, id: opc.id || "t1", inicio: opc.inicio || 0, dias: opc.dias || 30, lugares, jugadores: {}, avisos: [], asaltos: [], marcador: {} };
  }

  /* --- Un jugador entra en la temporada: una fortaleza propia en una zona libre de su reino (o la más cercana) --- */
  function entrarJugador(mundo, temp, jugador) {
    if (temp.jugadores[jugador.id]) return temp.jugadores[jugador.id];
    if (mundo.propio) {
      const hueco = mundo.reinos.find(r => r.hueco && r.lugares.every(id => temp.lugares[id].dueno.tipo !== "jugador"));
      if (!hueco) return null;           // temporada llena
      hueco.lugares.forEach((id, i) => {
        const lt = temp.lugares[id];
        lt.dueno = { tipo: "jugador", jugador: jugador.id, faccion: jugador.faccion };
        if (i === 0) { lt.defensas = defensasIniciales("fortaleza"); lt.fortaleza = true; }
        lt.protegido = (temp.reloj || 0) + 3 * 24;
      });
      temp.jugadores[jugador.id] = { id: jugador.id, nombre: jugador.nombre, faccion: jugador.faccion, fortaleza: hueco.lugares[0], provincia: hueco.id, recursos: { oro: 20, materiales: 20 }, asaltosHoy: 0 };
      return temp.jugadores[jugador.id];
    }
    const casa = Object.keys(REINO_FACCION).find(r => REINO_FACCION[r] === jugador.faccion);
    const deMaquina = l => temp.lugares[l.id].dueno.tipo !== "jugador";
    const enCasa = mundo.lugares.filter(l => l.reino === casa && (!PROVINCIA_PROPIA[casa] || l.provincia === PROVINCIA_PROPIA[casa]) && deMaquina(l));
    // Prefiere aldeas y parajes del borde de su reino (lejos de la capital de su máquina) que nadie ha cogido aún
    const orden = { aldea: 0, paraje: 1, ruinas: 2, ciudad: 3, fortaleza: 4, capital: 9 };
    const cand = (enCasa.length ? enCasa : mundo.lugares.filter(deMaquina)).slice().sort((a, b) => orden[a.tipo] - orden[b.tipo] || (a.id < b.id ? -1 : 1));
    const l = cand[0];
    if (!l) return null;
    const lt = temp.lugares[l.id];
    lt.dueno = { tipo: "jugador", jugador: jugador.id, faccion: jugador.faccion };
    lt.defensas = defensasIniciales("fortaleza");      // su fortaleza: defensas de fortaleza aunque fuera una aldea
    lt.fortaleza = true; lt.protegido = (temp.reloj || 0) + 3 * 24;   // tres días de protección al empezar
    temp.jugadores[jugador.id] = { id: jugador.id, nombre: jugador.nombre, faccion: jugador.faccion, fortaleza: l.id, recursos: { oro: 20, materiales: 20 }, asaltosHoy: 0 };
    return temp.jugadores[jugador.id];
  }


  /* =============================================================================
     LA TEMPORADA EN MARCHA (28/29-dic-2026). Mientras no exista el servidor (Cloudflare), la temporada vive en el navegador:
     el reloj corre con la hora real y, al abrir la página, se pone al día (gloria de cada día, reparaciones, ataques
     avisados de la máquina). En este modo no hay recursos de guerra: las mejoras se pagan con gloria.
  ============================================================================= */
  // Mejoras. defensa: se compran para un lugar (lt.defensas). asedio: son de la cuenta del jugador (temp.jugadores[id].asedio)
  const MEJORAS = {
    muralla: { lado: "defensa", nombre: "Muralla", texto: "Un nivel más de muralla (más vida por tramo).", coste: [12, 25, 45], max: 3, nivel: true },
    puerta: { lado: "defensa", nombre: "Puerta", texto: "Un nivel más de puerta.", coste: [8, 18, 30], max: 3, nivel: true },
    torres: { lado: "defensa", nombre: "Torre", texto: "Una torre más sobre la muralla. Dispara al empezar tu turno.", coste: [15, 25, 35, 50], max: 4, nivel: true, pide: "muralla" },
    foso: { lado: "defensa", nombre: "Foso", texto: "Una zanja delante de la muralla. Frena a quien la cruza.", coste: [15] },
    puente: { lado: "defensa", nombre: "Puente levadizo", texto: "Tapa la puerta. Solo se abre bajándolo desde dentro.", coste: [25], pide: "foso" },
    rastrillo: { lado: "defensa", nombre: "Rastrillo", texto: "La puerta aguanta un 50 % más.", coste: [15], pide: "puerta" },
    aceite: { lado: "defensa", nombre: "Aceite hirviendo", texto: "Quema a los que se pegan a la puerta.", coste: [20], pide: "puerta" },
    trampas: { lado: "defensa", nombre: "Trampa", texto: "Una trampa escondida en el camino.", coste: [6, 10, 14], max: 3, nivel: true },
    levas: { lado: "defensa", nombre: "Milicia", texto: "Si hay poca guarnición, salen reclutas a defender.", coste: [10] },
    atalaya: { lado: "defensa", nombre: "Atalaya", texto: "Los ataques a este lugar se ven venir con el doble de tiempo.", coste: [12] },
    arqueros: { lado: "defensa", nombre: "Arqueros de muralla", texto: "Los que disparan desde la muralla pegan más.", coste: [18], pide: "muralla" },
    poterna: { lado: "defensa", nombre: "Poterna", texto: "Una salida escondida al fondo, solo para los tuyos.", coste: [14], pide: "muralla" },
    refuerzosRapidos: { lado: "asedio", nombre: "Refuerzos rápidos", texto: "Los refuerzos llegan cada 2 rondas y son 4.", coste: [30] },
    escalas: { lado: "asedio", nombre: "Escalas", texto: "Tus soldados pueden subir a la muralla desde fuera.", coste: [25] },
    ariete: { lado: "asedio", nombre: "Ariete", texto: "Los golpes cuerpo a cuerpo a la puerta hacen el triple.", coste: [20] },
    catapulta: { lado: "asedio", nombre: "Catapulta", texto: "Cada 2 rondas, una piedra contra la pieza que más estorba. Se gasta en un asalto.", coste: [14], max: 3, carga: true },
    mantas: { lado: "asedio", nombre: "Mantas", texto: "Las torres y el aceite hacen la mitad a los tuyos.", coste: [20] },
    infiltrado: { lado: "asedio", nombre: "Infiltrado", texto: "Un soldado empieza escondido dentro y puede abrir la puerta. Se gasta en un asalto.", coste: [12], max: 3, carga: true },
    zapadores: { lado: "asedio", nombre: "Zapadores", texto: "En la ronda 3 se hunde un tramo de muralla minado. Se gasta en un asalto.", coste: [12], max: 3, carga: true },
    magos: { lado: "asedio", nombre: "Magos de asedio", texto: "Tus magos rompen piedra como una máquina de asedio.", coste: [20] }
  };
  const ASALTOS_DIA = 3, HORAS_AVISO = 6, ESCUDO_DEFENSA = 12, ESCUDO_TOMA = 6;
  // Las cargas (catapulta, zapadores, infiltrado) se cuentan: cuántas tienes. Una temporada vieja las guardaba como true (= 1)
  const nivelMejora = (d, k) => (MEJORAS[k].carga ? (d[k] === true ? 1 : +d[k] || 0) : MEJORAS[k].nivel ? d[k] || 0 : d[k] ? 1 : 0);
  const CARGAS = Object.keys(MEJORAS).filter(k => MEJORAS[k].carga);
  function razonMejora(temp, jugador, k, lugarId) {
    const M = MEJORAS[k], jt = temp.jugadores[jugador];
    if (!M || !jt) return "No se puede.";
    let d;
    if (M.lado === "defensa") {
      const lt = temp.lugares[lugarId];
      if (!lt || lt.dueno.jugador !== jugador) return "Ese lugar no es tuyo.";
      d = lt.defensas;
      if (M.pide && !d[M.pide]) return `Antes hace falta ${MEJORAS[M.pide].nombre.toLowerCase()}.`;
    } else d = jt.asedio = jt.asedio || {};
    const n = nivelMejora(d, k), max = M.max || 1;
    if (n >= max) return M.carga ? `Ya tienes ${max}.` : "Ya está al máximo.";
    const coste = M.coste[Math.min(n, M.coste.length - 1)];
    if ((jt.gloria || 0) < coste) return `Hace falta ${coste} de gloria.`;
    return null;
  }
  const costeMejora = (temp, jugador, k, lugarId) => { const M = MEJORAS[k], jt = temp.jugadores[jugador]; const d = M.lado === "defensa" ? temp.lugares[lugarId].defensas : (jt.asedio || {}); return M.coste[Math.min(nivelMejora(d, k), M.coste.length - 1)]; };
  function comprarMejora(temp, jugador, k, lugarId) {
    const r = razonMejora(temp, jugador, k, lugarId);
    if (r) return r;
    const M = MEJORAS[k], jt = temp.jugadores[jugador];
    jt.gloria -= costeMejora(temp, jugador, k, lugarId);
    const d = M.lado === "defensa" ? temp.lugares[lugarId].defensas : jt.asedio;
    if (M.nivel || M.carga) d[k] = nivelMejora(d, k) + 1; else d[k] = true;
    if (M.lado === "defensa" && (k === "muralla" || k === "puerta")) d.rotas = [];   // al mejorarla se rehace entera
    return null;
  }
  /* Lo de asedio que lleva un asalto: todo lo permanente y las cargas elegidas, que se gastan al salir (una de cada).
     Devuelve banderas (true) para cfg.atacante.asedio, así el motor y las repeticiones viejas no cambian. */
  function asedioParaAsalto(temp, jugador, llevar) {
    const jt = temp.jugadores[jugador], d = jt.asedio = jt.asedio || {}, out = {};
    Object.keys(MEJORAS).forEach(k => {
      const M = MEJORAS[k];
      if (M.lado !== "asedio") return;
      if (!M.carga) { if (d[k]) out[k] = true; return; }
      const n = nivelMejora(d, k);
      if (n > 0 && (llevar || []).includes(k)) { out[k] = true; d[k] = n - 1; }
    });
    return out;
  }

  /* La máquina refuerza sus capitales, fortalezas y ciudades poco a poco (cada día, con probabilidad, hasta un tope).
     Lo que añade queda apuntado en defensas.maquina y se pierde cuando el lugar cambia de manos. */
  const REFUERZO_MAQUINA = { capital: { prob: 0.35, tope: 7 }, fortaleza: { prob: 0.3, tope: 6 }, ciudad: { prob: 0.15, tope: 3 } };
  const ORDEN_MAQUINA = ["muralla", "puerta", "torres", "trampas", "arqueros", "rastrillo", "aceite", "foso", "puente"];
  function reforzarMaquina(mundo, temp, id, az) {
    const lt = temp.lugares[id], R = REFUERZO_MAQUINA[lugarDe(mundo, id).tipo];
    if (!R || lt.dueno.tipo !== "maquina") return null;
    const d = lt.defensas, hecho = d.maquina || {};
    if (Object.values(hecho).reduce((a, b) => a + b, 0) >= R.tope || az() >= R.prob) return null;
    const opc = ORDEN_MAQUINA.filter(k => !(MEJORAS[k].pide && !d[MEJORAS[k].pide]) && nivelMejora(d, k) < (MEJORAS[k].max || 1));
    if (!opc.length) return null;
    const k = opc[Math.floor(az() * opc.length)];
    if (MEJORAS[k].nivel) d[k] = (d[k] || 0) + 1; else d[k] = true;
    hecho[k] = (hecho[k] || 0) + 1; d.maquina = hecho;
    if (k === "muralla" || k === "puerta") d.rotas = [];
    return k;
  }
  function quitarRefuerzosMaquina(d) {
    const h = d && d.maquina;
    if (!h) return;
    Object.keys(h).forEach(k => { if (MEJORAS[k].nivel) d[k] = Math.max(0, (d[k] || 0) - h[k]); else delete d[k]; });
    if (d.puente && !d.foso) delete d.puente;
    delete d.maquina;
  }
  // Guarnición: cada soldado solo en un lugar; cabe lo que diga el tipo
  function ponerGuarnicion(mundo, temp, jugador, lugarId, ids) {
    const lt = temp.lugares[lugarId], L = lugarDe(mundo, lugarId);
    if (!lt || lt.dueno.jugador !== jugador) return "Ese lugar no es tuyo.";
    const cap = TIPOS[L.tipo].guarnicion + (lt.fortaleza ? 2 : 0);
    const lista = Array.from(new Set(ids)).slice(0, cap);
    Object.values(temp.lugares).forEach(o => { if (o !== lt && o.dueno.jugador === jugador) o.guarnicion = (o.guarnicion || []).filter(id => !lista.includes(id)); });
    lt.guarnicion = lista;
    return null;
  }
  const capacidad = (mundo, temp, lugarId) => TIPOS[lugarDe(mundo, lugarId).tipo].guarnicion + (temp.lugares[lugarId].fortaleza ? 2 : 0);

  /* El reloj: hora de la temporada (en horas desde el principio) */
  const horaDe = (temp, ahoraMs) => Math.max(0, (ahoraMs - temp.inicio) / 3600000);
  const diaDe = (temp, ahoraMs) => Math.floor(horaDe(temp, ahoraMs) / 24);
  const azarDe = semilla => { let a = semilla >>> 0 || 1; return () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; }; };

  /* Fuerza de la máquina en un ataque o una defensa: soldados inventados del nivel que toca */
  function soldadosMaquina(S, faccion, n, nivel, semilla) {
    const r = { s: semilla >>> 0 || 1 }, out = [], cl = ["guerrero", "cazador", "paladin", "picaro", "guerrero", "arcanista"];
    for (let i = 0; i < n; i++) { const s = S.crearSoldado(r, { clase: cl[i % cl.length], cultura: (FACCIONES[faccion] || FACCIONES.okran).cultura, anio: 1 }); s.victorias = nivel * 5 + Math.floor(S.rnd(r) * 5); s.maquina = true; out.push(s); }
    return out;
  }

  /* Pone la temporada al día hasta ahoraMs. ctx: { jugador, S, simularAsalto(cfg) -> est final, alDefender(est, lugarId) }.
     Devuelve lo que pasó (para avisar al jugador). Determinista: el azar sale de la temporada y de la hora. */
  function avanzar(mundo, temp, ahoraMs, ctx) {
    const hechos = [];
    const hasta = horaDe(temp, ahoraMs);
    temp.reloj = temp.reloj || 0;
    const jugador = ctx && ctx.jugador;
    while (temp.reloj + 1 <= hasta) {
      temp.reloj += 1;
      const h = temp.reloj, az = azarDe((temp.semilla || 7) * 31 + h * 7919);
      // Cada día: gloria por lo que se tiene, reparaciones y asaltos del día
      if (h % 24 === 0) {
        Object.values(temp.jugadores).forEach(jt => {
          const mio = Object.values(temp.lugares).filter(l => l.dueno.jugador === jt.id);
          jt.gloria = (jt.gloria || 0) + mio.reduce((a, l) => a + TIPOS[lugarDe(mundo, l.id).tipo].valor, 0);
          jt.asaltosHoy = 0;
        });
        Object.values(temp.lugares).forEach(l => { if ((l.defensas.rotas || []).length) l.defensas.rotas.splice(0, 2); });
        const azR = azarDe((temp.semilla || 7) * 53 + h * 104729);                // azar aparte: no mueve el de los avisos
        mundo.lugares.forEach(L => reforzarMaquina(mundo, temp, L.id, azR));    // la máquina refuerza lo suyo
      }
      // Cada 12 horas, la máquina de cada facción anuncia un ataque contra un vecino (a veces no)
      if (h % 12 === 0) Object.keys(FACCIONES).forEach(f => {
        if (az() > 0.55) return;
        const obj = atacables(mundo, temp, { faccion: f }).filter(id => !(temp.lugares[id].protegido > h) && !(temp.lugares[id].escudo > h) && !temp.avisos.some(a => a.lugar === id) && !defensaPendiente(temp, id));
        if (!obj.length) return;
        const deJugador = obj.filter(id => temp.lugares[id].dueno.tipo === "jugador");   // si tiene un jugador al lado, la mitad de las veces va a por él
        const lista = deJugador.length && az() < 0.5 ? deJugador : obj;
        const id = lista[Math.floor(az() * lista.length)], nivel = 1 + Math.floor(az() * 3), lt = temp.lugares[id];
        const aviso = { id: `a${h}${f.slice(0, 3)}`, faccion: f, lugar: id, llega: h + HORAS_AVISO * (lt.defensas.atalaya ? 2 : 1), nivel, n: 4 + nivel * 2, anunciado: h };
        temp.avisos.push(aviso);
        if (lt.dueno.jugador) hechos.push({ k: "aviso", aviso });
      });
      // Los ataques que llegan
      temp.avisos.filter(a => a.llega <= h).forEach(a => {
        temp.avisos.splice(temp.avisos.indexOf(a), 1);
        const lt = temp.lugares[a.lugar];
        if (lt.dueno.faccion === a.faccion && lt.dueno.tipo === "maquina") return;
        let gana;
        if (lt.dueno.tipo === "jugador" && ctx && (ctx.simularAsalto || ctx.diferirDefensas)) {
          // contra un jugador: el asalto de verdad, con su guarnición y sus defensas, y queda la repetición
          const L = lugarDe(mundo, a.lugar), jt0 = temp.jugadores[lt.dueno.jugador];
          const cfg = { semilla: (h * 7919 + 13) >>> 0, lugar: { id: L.id, nombre: L.nombre, tipo: lt.fortaleza ? "fortaleza" : L.tipo, terreno: L.terreno, defensas: JSON.parse(JSON.stringify(lt.defensas)), conducta: lt.conducta },
            atacante: { nombre: `Fuerzas de ${FACCIONES[a.faccion].corto}`, faccion: a.faccion, soldados: soldadosMaquina(ctx.S, a.faccion, a.n, a.nivel, h * 31 + 5), reserva: soldadosMaquina(ctx.S, a.faccion, 3, a.nivel, h * 37 + 9) },
            defensor: { nombre: jt0 ? jt0.nombre : lt.dueno.jugador, faccion: lt.dueno.faccion, soldados: ctx.guarnicionDe ? ctx.guarnicionDe(lt) : [] } };
          if (ctx.diferirDefensas) {
            // En el servidor no se juega el asalto: queda pendiente y lo calcula el navegador de un jugador (resolverDefensa)
            temp.defensasPendientes = temp.defensasPendientes || [];
            temp.defensasPendientes.push({ id: a.id, lugar: a.lugar, jugador: lt.dueno.jugador, faccion: a.faccion, h });
            hechos.push({ k: "defensaPendiente", aviso: a, lugar: a.lugar, jugador: lt.dueno.jugador, cfg });
            return;
          }
          const est = ctx.simularAsalto(cfg);
          gana = est.ganador === 0;
          lt.defensas.rotas = quedaRoto(lt.defensas.rotas, est.asalto.rotas);
          if (ctx.alDefender) ctx.alDefender(est, a, lt);
          const jt = temp.jugadores[lt.dueno.jugador];
          if (!gana && jt) { jt.gloria = (jt.gloria || 0) + 3; lt.escudo = h + ESCUDO_DEFENSA; }
          hechos.push({ k: "defensa", aviso: a, gana: !gana, lugar: a.lugar });
        } else {
          // entre máquinas y contra lugares libres: se resuelve por fuerzas, sin tablero
          const L = lugarDe(mundo, a.lugar), defensa = TIPOS[L.tipo].guarnicion + (lt.defensas.muralla || 0) * 2 + (lt.defensas.torres || 0);
          gana = az() < Math.min(0.85, Math.max(0.1, a.n / (defensa * 1.6)));
        }
        if (gana) { quitarRefuerzosMaquina(lt.defensas); lt.dueno = { tipo: "maquina", faccion: a.faccion }; lt.guarnicion = []; lt.fortaleza = false; lt.escudo = h + ESCUDO_TOMA; }
      });
    }
    temp.marcador = marcador(mundo, temp);
    return hechos;
  }

  /* Un ataque de la máquina contra un jugador que el servidor dejó pendiente: lo calcula un navegador y aquí se aplica.
     ganador 0 = la máquina toma el lugar. Devuelve null o la razón por la que no se aplica. */
  const defensaPendiente = (temp, lugarId) => (temp.defensasPendientes || []).some(p => p.lugar === lugarId);
  function resolverDefensa(mundo, temp, id, ganador, rotas, ahoraMs) {
    const l = temp.defensasPendientes || [], i = l.findIndex(p => p.id === id);
    if (i < 0) return "Esa defensa ya está resuelta.";
    const p = l.splice(i, 1)[0], lt = temp.lugares[p.lugar], h = horaDe(temp, ahoraMs);
    if (lt.dueno.jugador !== p.jugador) return null;          // cambió de manos mientras tanto
    lt.defensas.rotas = quedaRoto(lt.defensas.rotas, rotas);
    const jt = temp.jugadores[p.jugador];
    if (ganador === 0) { quitarRefuerzosMaquina(lt.defensas); lt.dueno = { tipo: "maquina", faccion: p.faccion }; lt.guarnicion = []; lt.fortaleza = false; lt.escudo = h + ESCUDO_TOMA; }
    else { if (jt) jt.gloria = (jt.gloria || 0) + 3; lt.escudo = Math.max(lt.escudo || 0, h + ESCUDO_DEFENSA); }
    temp.marcador = marcador(mundo, temp);
    return null;
  }

  /* Lo que deja un asalto del jugador en la temporada: el lugar cambia de manos o gana escudo; lo roto queda roto */
  // Lo roto que queda tras un asalto: las piezas tiradas (la puerta abierta desde dentro se vuelve a cerrar), sin repetir casillas
  const quedaRoto = (antes, rotas) => { const v = {}; (antes || []).concat((rotas || []).filter(p => !p.abierta)).forEach(p => { v[`${p.x},${p.y}`] = { x: p.x, y: p.y, est: p.est }; }); return Object.values(v); };
  function aplicarAsalto(mundo, temp, jugador, lugarId, gano, rotas, ahoraMs) {
    const lt = temp.lugares[lugarId], jt = temp.jugadores[jugador], h = horaDe(temp, ahoraMs);
    lt.defensas.rotas = quedaRoto(lt.defensas.rotas, rotas);
    if (gano) {
      quitarRefuerzosMaquina(lt.defensas);
      lt.dueno = { tipo: "jugador", jugador, faccion: jt.faccion }; lt.guarnicion = []; lt.fortaleza = false; lt.escudo = h + ESCUDO_TOMA;
      jt.gloria = (jt.gloria || 0) + 5 + TIPOS[lugarDe(mundo, lugarId).tipo].valor;
    } else if (lt.dueno.tipo === "jugador") lt.escudo = h + ESCUDO_DEFENSA;
    temp.marcador = marcador(mundo, temp);
  }
  function razonAsaltar(mundo, temp, jugador, lugarId, ahoraMs) {
    const jt = temp.jugadores[jugador], lt = temp.lugares[lugarId], h = horaDe(temp, ahoraMs);
    if (!jt) return "No estás en esta temporada.";
    if (!lt) return "Ese lugar no existe.";
    if (lt.dueno.jugador === jugador) return "Ya es tuyo.";
    if (!atacables(mundo, temp, { jugador }).includes(lugarId)) return "Solo se ataca un lugar vecino de uno tuyo.";
    if (lt.escudo > h) return `Tiene escudo ${Math.ceil(lt.escudo - h)} h más.`;
    if (lt.protegido > h) return `Está protegido ${Math.ceil(lt.protegido - h)} h más.`;
    if (defensaPendiente(temp, lugarId)) return "Ahora mismo lo está atacando la máquina.";
    if ((jt.asaltosHoy || 0) >= ASALTOS_DIA) return `Ya hiciste tus ${ASALTOS_DIA} asaltos de hoy.`;
    return null;
  }

  /* --- Consultas --- */
  const lugarDe = (mundo, id) => mundo.lugares.find(l => l.id === id);
  const atacables = (mundo, temp, quien) => {
    // Los vecinos de lo suyo que no son suyos (quien: { jugador } o { faccion } de la máquina)
    const mio = d => (quien.jugador ? d.tipo === "jugador" && d.jugador === quien.jugador : d.tipo === "maquina" && d.faccion === quien.faccion);
    const out = new Set();
    mundo.lugares.forEach(l => { if (!mio(temp.lugares[l.id].dueno)) return; l.vecinos.forEach(v => { if (!mio(temp.lugares[v.id].dueno)) out.add(v.id); }); });
    return Array.from(out).sort();
  };
  function marcador(mundo, temp) {
    const m = {};
    mundo.lugares.forEach(l => { const d = temp.lugares[l.id].dueno; if (d.faccion) m[d.faccion] = (m[d.faccion] || 0) + TIPOS[l.tipo].valor; });
    return m;
  }

  const api = { MEJORAS, CARGAS, REFUERZO_MAQUINA, asedioParaAsalto, reforzarMaquina, quitarRefuerzosMaquina, resolverDefensa, defensaPendiente, ASALTOS_DIA, HORAS_AVISO, razonMejora, costeMejora, comprarMejora, ponerGuarnicion, capacidad, horaDe, diaDe, soldadosMaquina, avanzar, aplicarAsalto, razonAsaltar, nivelMejora,
    REINO_FACCION, TIPOS, FORMA, generarMundo, construirMundo, crearTemporada, entrarJugador, defensasIniciales, lugarDe, atacables, marcador, tipoDeEtiquetas, terrenoDeEtiquetas };
  void FACCIONES;
  raiz.FracturaConquista = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
