/* =============================================================================
   HISTORIA DEL MUNDO: datos (ver docs/admin/historia.sql y docs/historia.md).

   Los jugadores reciben la historia por la función historia_publica(), que ya viene filtrada en el servidor por su Side:
   aquí no llega nada privado, así que nada de lo que hay aquí decide qué es secreto. El Admin, en la vista de director,
   lee las tablas enteras (la RLS solo se las deja a él).

   El modelo que sale de aquí es el mismo para las dos vistas:
     epocas      eras (sin padre) y períodos (con era), ordenadas
     nodos       el árbol geográfico: «mundo», los lugares del compendio y los territorios propios de la cronología
     eventos     cada acontecimiento con sus revelaciones ya aplicadas, en orden
   Un acontecimiento es UNA sola entrada aunque toque varios territorios: las filas solo apuntan a él por su id.
============================================================================= */
window.HistoriaDatos = (function () {
  "use strict";

  const CATEGORIAS = [
    { id: "politica", nombre: "Política y diplomacia", icono: "M8 2v12M4.5 14h7M2.5 4.5h11M2.5 4.5 1 8.5h3zM13.5 4.5 12 8.5h3z" },
    { id: "guerra", nombre: "Guerras y conflictos", icono: "M3 3l10 10M13 3 3 13M2 10.5l3.5 3.5M10.5 14 14 10.5" },
    { id: "civilizaciones", nombre: "Fundación y caída de civilizaciones", icono: "M2.5 14V6.5h2v-2h2v2h3v-2h2v2h2V14zM6.8 14v-3.2h2.4V14" },
    { id: "religion", nombre: "Religión y mitología", icono: "M8 5.2a2.8 2.8 0 1 0 0 5.6a2.8 2.8 0 1 0 0-5.6M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.4 1.4M11.6 11.6 13 13M3 13l1.4-1.4M11.6 4.4 13 3" },
    { id: "descubrimiento", nombre: "Descubrimientos", icono: "M8 1.8a6.2 6.2 0 1 0 0 12.4a6.2 6.2 0 1 0 0-12.4M8 4l1.6 4L8 12 6.4 8z" },
    { id: "catastrofe", nombre: "Catástrofes", icono: "M9.5 1 4 9h4l-1.5 6L12 7H8z" },
    { id: "personajes", nombre: "Personajes históricos", icono: "M8 2.5a2.6 2.6 0 1 0 0 5.2a2.6 2.6 0 1 0 0-5.2M3 14.5c0-3 2.2-5 5-5s5 2 5 5" },
    { id: "sobrenatural", nombre: "Acontecimientos sobrenaturales", icono: "M8 1l1.6 5.4L15 8l-5.4 1.6L8 15l-1.6-5.4L1 8l5.4-1.6z" }
  ];
  const CAT = Object.fromEntries(CATEGORIAS.map(c => [c.id, c]));
  const IMPORTANCIA = ["", "Menor", "Local", "Notable", "Gran acontecimiento", "Hito del mundo"];
  const PALETA = ["#c39566", "#7f9db6", "#ad6b5f", "#8faa7c", "#9d84b2", "#5f9f98", "#b8a06a", "#8a95a4"];
  const TIPOS_TERRITORIO = { continente: "Continente", region: "Región", reino: "Reino", civilizacion: "Civilización", territorio: "Territorio", lugar: "Lugar" };

  /* ---------------- servidor ---------------- */
  async function cliente() { return fichasCliente(); }
  function ok({ data, error }) { if (error) throw error; return data; }
  function faltaSql(e) {
    const t = String((e && (e.message || e.code)) || e);
    return /PGRST20[25]|42P01|42883|does not exist|Could not find|schema cache/i.test(t);
  }

  // Vista de jugador (o previsualización del Admin con como = 'A' | 'B' | 'visitante')
  async function cargarPublica(como) {
    const sb = await cliente();
    const d = ok(await sb.rpc("historia_publica", como ? { p_como: como } : {}));
    return construir(d || {}, false);
  }

  // Vista de director: todo, con estados y Sides
  async function cargarDirector() {
    const sb = await cliente();
    const [ep, te, ev, rv] = await Promise.all([
      sb.from("historia_epocas").select("*"),
      sb.from("historia_territorios").select("*"),
      sb.from("historia_eventos").select("*"),
      sb.from("historia_revelaciones").select("*").order("orden")
    ]);
    const porEvento = {};
    ok(rv).forEach(r => (porEvento[r.evento] = porEvento[r.evento] || []).push(r));
    const eventos = ok(ev).map(v => Object.assign({}, v, { revelaciones: porEvento[v.id] || [] }));
    return construir({ epocas: ok(ep), territorios: ok(te), eventos }, true);
  }

  /* ---------------- construcción del modelo ---------------- */
  function num(v) { return v === null || v === undefined || v === "" ? null : Number(v); }

  function construir(d, director) {
    const epocas = (d.epocas || []).map(e => ({
      id: e.id, padre: e.padre || null, nombre: e.nombre, resumen: e.resumen || "",
      inicio: num(e.inicio), fin: num(e.fin), inicioAprox: !!e.inicio_aprox, finAprox: !!e.fin_aprox,
      color: e.color || null, orden: e.orden || 0, estado: e.estado, lados: e.lados
    }));
    epocas.sort((a, b) => (a.inicio ?? Infinity) - (b.inicio ?? Infinity) || a.orden - b.orden);
    let i = 0;
    epocas.filter(e => !e.padre).forEach(e => { if (!e.color) e.color = PALETA[i % PALETA.length]; i++; });
    const epocaPorId = Object.fromEntries(epocas.map(e => [e.id, e]));
    epocas.filter(e => e.padre).forEach(p => { if (!p.color) p.color = (epocaPorId[p.padre] || {}).color || PALETA[0]; });

    const eventos = (d.eventos || []).map(v => aplicarRevelaciones(v, director));
    const nodos = construirNodos(d.territorios || [], director);
    const presente = calcularPresente(epocas, eventos);
    return { director, epocas, epocaPorId, eventos, eventoPorId: Object.fromEntries(eventos.map(e => [e.id, e])), nodos, presente };
  }

  // Cada revelación publicada añade su texto y, si trae cambios, corrige o amplía la ficha. En orden.
  function aplicarRevelaciones(v, director) {
    const e = {
      id: v.id, nombre: v.nombre, resumen: v.resumen || "", descripcion: v.descripcion || "",
      fecha: { precision: v.precision || "desconocida", inicio: num(v.inicio), fin: num(v.fin), margen: num(v.margen) || 0, enCurso: !!v.en_curso, texto: v.fecha_texto || "" },
      epoca: v.epoca || null, categoria: CAT[v.categoria] ? v.categoria : "politica", importancia: Math.min(5, Math.max(1, v.importancia || 2)),
      territorios: (v.territorios || []).slice(), personajes: (v.personajes || []).slice(), relacionados: (v.relacionados || []).slice(),
      imagen: v.imagen || "", partes: [], estado: v.estado, lados: v.lados
    };
    (v.revelaciones || []).slice().sort((a, b) => (a.orden || 0) - (b.orden || 0)).forEach(r => {
      const c = r.cambios || {};
      if (c.nombre) e.nombre = c.nombre;
      if (c.resumen) e.resumen = c.resumen;
      if (c.imagen) e.imagen = c.imagen;
      if (c.categoria && CAT[c.categoria]) e.categoria = c.categoria;
      if (c.importancia) e.importancia = Math.min(5, Math.max(1, +c.importancia));
      if (c.epoca) e.epoca = c.epoca;
      if (c.fecha) {
        const f = c.fecha;
        e.fecha = { precision: f.precision || e.fecha.precision, inicio: num(f.inicio), fin: num(f.fin), margen: num(f.margen) || 0, enCurso: !!f.en_curso, texto: f.texto || "" };
        if (e.fecha.precision !== "desconocida" && e.fecha.inicio === null) e.fecha.precision = "desconocida";
      }
      ["territorios", "personajes", "relacionados"].forEach(k => (c[k] || []).forEach(x => { if (x && !e[k].includes(x)) e[k].push(x); }));
      if (director && r.estado !== "publico") e.conPrivado = true;
      if (r.texto || r.titulo) e.partes.push({ id: r.id, titulo: r.titulo || "", texto: r.texto || "", privada: director && r.estado !== "publico", lados: r.lados });
    });
    if (e.fecha.precision === "desconocida") { e.fecha.inicio = null; e.fecha.fin = null; }
    e.relacionados = e.relacionados.filter(x => x !== e.id);
    return e;
  }

  function calcularPresente(epocas, eventos) {
    let m = -Infinity;
    epocas.forEach(e => { if (e.fin !== null) m = Math.max(m, e.fin); if (e.inicio !== null) m = Math.max(m, e.inicio); });
    eventos.forEach(e => { if (e.fecha.inicio !== null) m = Math.max(m, e.fecha.fin ?? e.fecha.inicio); });
    return m === -Infinity ? null : m;
  }

  /* ---------------- geografía ---------------- */
  function tipoDeLugar(l) {
    const t = (l.tags || [])[0] || "";
    if (t === "continente") return "continente";
    if (t === "región") return "region";
    if (t === "reino" || t === "imperio") return "reino";
    return "lugar";
  }
  function sinTildes(s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim(); }

  // Árbol: «mundo» > continentes > regiones > reinos > lugares, sacado de data/lugares.js; más los territorios propios.
  function construirNodos(extras, director) {
    const nodos = { mundo: { id: "mundo", nombre: "Mundo", tipo: "mundo", padre: null, hijos: [], lugar: null, orden: 0 } };
    const lugares = window.LUGARES || [];
    const porTitulo = {};
    lugares.forEach(l => {
      porTitulo[sinTildes(l.title)] = l.id;
      const corto = sinTildes(l.title).replace(/^(imperio|reino|union|satrapia|marchas|territorio libre|oligarquia|reinos unidos) de /, "");
      if (!porTitulo[corto]) porTitulo[corto] = l.id;
    });
    lugares.forEach((l, i) => {
      const cadena = String(l.region || "").split(",").map(s => sinTildes(s)).filter(Boolean);
      let padre = null;
      for (const nombre of cadena) { const id = porTitulo[nombre]; if (id && id !== l.id) { padre = id; break; } }
      nodos[l.id] = { id: l.id, nombre: l.title, tipo: tipoDeLugar(l), padre: padre || "mundo", hijos: [], lugar: l.id, orden: i };
    });
    extras.forEach((t, i) => {
      nodos[t.id] = { id: t.id, nombre: t.nombre, tipo: t.tipo || "territorio", padre: t.padre || "mundo", hijos: [], lugar: t.lugar || null, orden: 10000 + (t.orden || 0) * 100 + i, propio: true, estado: director ? t.estado : undefined, lados: director ? t.lados : undefined };
    });
    Object.values(nodos).forEach(n => {
      if (n.id === "mundo") return;
      if (!nodos[n.padre] || n.padre === n.id) n.padre = "mundo";
    });
    // Ciclos (un territorio propio que cuelga de su propio hijo): se cortan colgándolo del mundo
    Object.values(nodos).forEach(n => {
      const vistos = new Set([n.id]);
      let p = n.padre;
      while (p && p !== "mundo") { if (vistos.has(p)) { n.padre = "mundo"; break; } vistos.add(p); p = nodos[p] && nodos[p].padre; }
    });
    Object.values(nodos).forEach(n => { if (n.id !== "mundo") nodos[n.padre].hijos.push(n.id); });
    Object.values(nodos).forEach(n => n.hijos.sort((a, b) => nodos[a].orden - nodos[b].orden));
    return nodos;
  }

  function ancestros(nodos, id) {
    const r = [];
    let n = nodos[id];
    while (n && n.padre) { r.push(n.padre); n = nodos[n.padre]; }
    return r;
  }

  /* ---------------- fechas ---------------- */
  function anio(n) {
    if (n === null || n === undefined) return "";
    const r = Math.round(n * 100) / 100 || 0;
    return r < 0 ? `${Math.abs(r).toLocaleString("es")} antes del año 0` : `año ${r.toLocaleString("es")}`;
  }
  function anioCorto(n) {
    const r = Math.round(n * 100) / 100 || 0;   // sin «−0»
    return r < 0 ? `−${Math.abs(r).toLocaleString("es")}` : r.toLocaleString("es");
  }
  function textoFecha(e, epocaPorId) {
    const f = e.fecha;
    if (f.texto) return f.texto;
    const ep = e.epoca && epocaPorId && epocaPorId[e.epoca];
    if (f.precision === "desconocida") return ep ? `En algún momento de ${ep.nombre}` : "Fecha desconocida";
    const m = f.margen ? ` (± ${f.margen.toLocaleString("es")} años)` : "";
    if (f.precision === "exacta") return f.fin !== null && f.fin !== f.inicio ? `Del ${anio(f.inicio)} al ${anio(f.fin)}` : cap(anio(f.inicio));
    if (f.precision === "aproximada") return f.fin !== null && f.fin !== f.inicio ? `Hacia el ${anio(f.inicio)} y hasta el ${anio(f.fin)}${m}` : `Hacia el ${anio(f.inicio)}${m}`;
    if (f.enCurso) return `Desde el ${anio(f.inicio)}, y sigue${m}`;
    return `Del ${anio(f.inicio)} al ${anio(f.fin)}${m}`;
  }
  function cap(s) { return s ? s[0].toUpperCase() + s.slice(1) : s; }

  /* ---------------- escritura (solo Admin; la RLS lo impide a cualquier otro) ---------------- */
  function nuevoId(prefijo) {
    const a = new Uint8Array(6);
    crypto.getRandomValues(a);
    return `${prefijo}-${Array.from(a, b => (b % 36).toString(36)).join("")}${Date.now().toString(36).slice(-3)}`;
  }

  async function guardarEvento(fila, revelaciones, revelacionesBorradas) {
    const sb = await cliente();
    const guardado = ok(await sb.from("historia_eventos").upsert(fila).select().single());
    if (revelacionesBorradas && revelacionesBorradas.length) ok(await sb.from("historia_revelaciones").delete().in("id", revelacionesBorradas));
    if (revelaciones && revelaciones.length) ok(await sb.from("historia_revelaciones").upsert(revelaciones.map((r, i) => Object.assign({}, r, { evento: guardado.id, orden: i + 1 }))));
    return guardado;
  }
  async function borrarEvento(id) { const sb = await cliente(); ok(await sb.from("historia_eventos").delete().eq("id", id)); }
  async function guardarEpoca(fila) { const sb = await cliente(); return ok(await sb.from("historia_epocas").upsert(fila).select().single()); }
  async function borrarEpoca(id) { const sb = await cliente(); ok(await sb.from("historia_epocas").delete().eq("id", id)); }
  async function guardarTerritorio(fila) { const sb = await cliente(); return ok(await sb.from("historia_territorios").upsert(fila).select().single()); }
  async function borrarTerritorio(id) { const sb = await cliente(); ok(await sb.from("historia_territorios").delete().eq("id", id)); }
  // Filas crudas para el editor (con revelaciones privadas)
  async function leerEventoCrudo(id) {
    const sb = await cliente();
    const [v, r] = await Promise.all([
      sb.from("historia_eventos").select("*").eq("id", id).maybeSingle(),
      sb.from("historia_revelaciones").select("*").eq("evento", id).order("orden")
    ]);
    return { evento: ok(v), revelaciones: ok(r) || [] };
  }

  return {
    CATEGORIAS, CAT, IMPORTANCIA, PALETA, TIPOS_TERRITORIO,
    cargarPublica, cargarDirector, construir, faltaSql, ancestros, textoFecha, anio, anioCorto, nuevoId,
    guardarEvento, borrarEvento, guardarEpoca, borrarEpoca, guardarTerritorio, borrarTerritorio, leerEventoCrudo
  };
})();
