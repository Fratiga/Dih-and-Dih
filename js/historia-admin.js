/* =============================================================================
   HISTORIA DEL MUNDO: editor del director (solo Admin; se carga al pulsar «Editar»).
   Escribe directo en las tablas de docs/admin/historia.sql: la RLS solo se lo permite al Admin.

   Publicar es siempre a mano: un acontecimiento y cada una de sus revelaciones tienen su propio estado
   (privado / parcial / público) y sus Sides. Publicar el acontecimiento no publica sus revelaciones.
============================================================================= */
window.HistoriaAdmin = (function () {
  "use strict";
  const D = window.HistoriaDatos;
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ESTADOS = [["privado", "Privado", "Solo lo ves tú"], ["parcial", "Parcial", "Los jugadores ven lo publicado; quedan revelaciones por contar"], ["publico", "Público", "Los jugadores lo ven"]];
  const PRECISIONES = [["exacta", "Exacta"], ["aproximada", "Aproximada"], ["intervalo", "Intervalo"], ["desconocida", "Desconocida"]];

  let dlg, ctx = {}, crudo = { epocas: [], territorios: [], eventos: [] }, pestana = "eventos";

  async function cliente() { return fichasCliente(); }
  function ok({ data, error }) { if (error) throw error; return data; }

  function crearDialogo() {
    if (dlg) return;
    dlg = document.createElement("dialog");
    dlg.className = "ha";
    dlg.innerHTML = `
      <div class="ha-cabeza">
        <nav class="ha-pestanas">
          <button type="button" data-pestana="eventos">Acontecimientos</button>
          <button type="button" data-pestana="epocas">Épocas</button>
          <button type="button" data-pestana="territorios">Territorios</button>
        </nav>
        <button type="button" class="ha-cerrar" data-cerrar-ha aria-label="Cerrar">×</button>
      </div>
      <div class="ha-cuerpo" id="haCuerpo"></div>`;
    document.body.appendChild(dlg);
    dlg.addEventListener("click", ev => {
      const b = ev.target.closest("[data-pestana]");
      if (b) { pestana = b.dataset.pestana; return lista(); }
      if (ev.target.closest("[data-cerrar-ha]")) dlg.close();
    });
    dlg.addEventListener("cancel", ev => { if (dlg.querySelector(".ha-form.sucio")) { if (!confirm("Hay cambios sin guardar. ¿Cerrar igual?")) ev.preventDefault(); } });
  }

  async function abrir(opciones) {
    ctx = opciones || {};
    crearDialogo();
    if (!dlg.open) dlg.showModal();
    cuerpo().innerHTML = `<p class="ha-nota">Leyendo pi pu pi pu</p>`;
    try { await leerCrudo(); } catch (e) { cuerpo().innerHTML = `<p class="ha-error">${esc(D.faltaSql(e) ? "Falta correr docs/admin/historia.sql en Supabase." : e.message || e)}</p>`; return; }
    if (ctx.evento) { pestana = "eventos"; marcarPestana(); return formEvento(ctx.evento); }
    lista();
  }
  const cuerpo = () => dlg.querySelector("#haCuerpo");
  function marcarPestana() { dlg.querySelectorAll("[data-pestana]").forEach(b => b.classList.toggle("actual", b.dataset.pestana === pestana)); }

  async function leerCrudo() {
    const sb = await cliente();
    const [ep, te, ev] = await Promise.all([
      sb.from("historia_epocas").select("*").order("inicio", { nullsFirst: false }),
      sb.from("historia_territorios").select("*").order("orden"),
      sb.from("historia_eventos").select("id, nombre, estado, lados, precision, inicio, fin, categoria, importancia").order("inicio", { nullsFirst: false })
    ]);
    crudo = { epocas: ok(ep), territorios: ok(te), eventos: ok(ev) };
  }

  /* ---------------- listas ---------------- */
  function etiquetaEstado(e) { return `<span class="ha-estado ha-estado-${e.estado}">${esc({ privado: "privado", parcial: "parcial", publico: "público" }[e.estado] || e.estado)}${e.lados && e.lados.length === 1 ? ` · ${esc(e.lados[0])}` : ""}</span>`; }
  function lista() {
    marcarPestana();
    const c = cuerpo();
    if (pestana === "eventos") {
      c.innerHTML = `
        <div class="ha-lista-cabeza">
          <input type="search" class="ha-input" id="haFiltro" placeholder="Buscar" autocomplete="off">
          <select class="ha-input" id="haFiltroEstado"><option value="">Todos</option>${ESTADOS.map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}</select>
          <button type="button" class="ha-boton ha-primario" id="haNuevo">Nuevo acontecimiento</button>
        </div>
        <div class="ha-lista" id="haLista"></div>`;
      const pintar = () => {
        const q = c.querySelector("#haFiltro").value.trim().toLowerCase(), est = c.querySelector("#haFiltroEstado").value;
        const r = crudo.eventos.filter(e => (!q || e.nombre.toLowerCase().includes(q)) && (!est || e.estado === est));
        c.querySelector("#haLista").innerHTML = r.length ? r.map(e => `<button type="button" class="ha-fila" data-editar-ev="${esc(e.id)}">
          <svg class="hc-ico" viewBox="0 0 16 16"><use href="#hc-i-${esc(e.categoria)}"/></svg><span>${esc(e.nombre)}</span>
          <small>${e.inicio === null ? "sin fecha" : D.anioCorto(+e.inicio)}${e.fin !== null && e.fin !== undefined ? `–${D.anioCorto(+e.fin)}` : ""}</small>${etiquetaEstado(e)}</button>`).join("")
          : `<p class="ha-nota">${crudo.eventos.length ? "Nada con ese filtro." : "Todavía no hay acontecimientos."}</p>`;
      };
      c.querySelector("#haFiltro").addEventListener("input", pintar);
      c.querySelector("#haFiltroEstado").addEventListener("change", pintar);
      c.querySelector("#haNuevo").addEventListener("click", () => formEvento(null));
      c.querySelector("#haLista").addEventListener("click", ev => { const b = ev.target.closest("[data-editar-ev]"); if (b) formEvento(b.dataset.editarEv); });
      pintar();
    } else if (pestana === "epocas") {
      const eras = crudo.epocas.filter(e => !e.padre);
      c.innerHTML = `
        <div class="ha-lista-cabeza"><p class="ha-nota">Las eras se pliegan en la cronología; los períodos cuelgan de una era.</p><button type="button" class="ha-boton ha-primario" id="haNueva">Nueva época</button></div>
        <div class="ha-lista">${eras.length ? eras.map(e => filaEpoca(e) + crudo.epocas.filter(p => p.padre === e.id).map(p => filaEpoca(p, true)).join("")).join("") : `<p class="ha-nota">Todavía no hay épocas.</p>`}</div>`;
      c.querySelector("#haNueva").addEventListener("click", () => formEpoca(null));
      c.querySelectorAll("[data-editar-ep]").forEach(b => b.addEventListener("click", () => formEpoca(b.dataset.editarEp)));
    } else {
      c.innerHTML = `
        <div class="ha-lista-cabeza"><p class="ha-nota">Los continentes, regiones, reinos y lugares del compendio ya están. Aquí van los que no tienen entrada: civilizaciones antiguas, territorios desaparecidos…</p><button type="button" class="ha-boton ha-primario" id="haNuevo">Nuevo territorio</button></div>
        <div class="ha-lista">${crudo.territorios.length ? crudo.territorios.map(t => `<button type="button" class="ha-fila" data-editar-te="${esc(t.id)}"><span>${esc(t.nombre)}</span><small>${esc(D.TIPOS_TERRITORIO[t.tipo] || t.tipo)}${t.padre ? ` · en ${esc(nombreNodo(t.padre))}` : ""}</small>${etiquetaEstado(t)}</button>`).join("") : `<p class="ha-nota">Ninguno todavía.</p>`}</div>`;
      c.querySelector("#haNuevo").addEventListener("click", () => formTerritorio(null));
      c.querySelectorAll("[data-editar-te]").forEach(b => b.addEventListener("click", () => formTerritorio(b.dataset.editarTe)));
    }
  }
  function filaEpoca(e, per) {
    const color = e.color || "";
    return `<button type="button" class="ha-fila${per ? " ha-sub" : ""}" data-editar-ep="${esc(e.id)}"><i class="ha-color" style="background:${esc(color || "var(--border)")}"></i><span>${esc(e.nombre)}</span>
      <small>${e.inicio === null ? "sin fechas" : `${D.anioCorto(+e.inicio)} – ${e.fin === null ? "hoy" : D.anioCorto(+e.fin)}`}</small>${etiquetaEstado(e)}</button>`;
  }

  /* ---------------- piezas de formulario ---------------- */
  function opcionesNodos() {
    const N = (ctx.modelo && ctx.modelo.nodos) || {};
    return Object.values(N).map(n => ({ id: n.id, nombre: n.nombre, extra: D.TIPOS_TERRITORIO[n.tipo] || (n.id === "mundo" ? "todo el mundo" : "") }));
  }
  function nombreNodo(id) { const n = ctx.modelo && ctx.modelo.nodos[id]; return n ? n.nombre : id; }
  function opcionesPersonajes() { return (window.PERSONAJES || []).map(p => ({ id: p.id, nombre: p.title, extra: (p.lado ? `Side ${[].concat(p.lado).join("")}` : "") })); }
  function opcionesEventos(excepto) { return crudo.eventos.filter(e => e.id !== excepto).map(e => ({ id: e.id, nombre: e.nombre, extra: e.inicio === null ? "" : D.anioCorto(+e.inicio) })); }

  // Lista de etiquetas con buscador. libre: deja añadir texto que no está en las opciones (personajes sin ficha).
  function chips(el, valores, opciones, libre) {
    const vals = (valores || []).slice();
    const nombre = id => (opciones.find(o => o.id === id) || {}).nombre || id;
    const lid = "haDl" + Math.random().toString(36).slice(2, 8);
    el.classList.add("ha-chips");
    const pintar = () => {
      el.innerHTML = `${vals.map((v, i) => `<span class="ha-chip">${esc(nombre(v))}<button type="button" data-quitar-chip="${i}" aria-label="Quitar">×</button></span>`).join("")}
        <input class="ha-chip-input" list="${lid}" placeholder="${vals.length ? "" : "Escribe para buscar"}"><datalist id="${lid}">${opciones.map(o => `<option value="${esc(o.nombre)}">${esc(o.extra || "")}</option>`).join("")}</datalist>`;
      const inp = el.querySelector("input");
      const anadir = () => {
        const t = inp.value.trim();
        if (!t) return;
        const o = opciones.find(x => x.nombre.toLowerCase() === t.toLowerCase()) || opciones.find(x => x.id === t);
        const v = o ? o.id : libre ? t : null;
        if (!v) { inp.classList.add("ha-mal"); return; }
        if (!vals.includes(v)) vals.push(v);
        pintar(); el.querySelector("input").focus(); sucio(el);
      };
      inp.addEventListener("keydown", ev => { if (ev.key === "Enter") { ev.preventDefault(); anadir(); } inp.classList.remove("ha-mal"); });
      inp.addEventListener("change", () => { if (opciones.some(x => x.nombre.toLowerCase() === inp.value.trim().toLowerCase())) anadir(); });
    };
    el.addEventListener("click", ev => { const b = ev.target.closest("[data-quitar-chip]"); if (b) { vals.splice(+b.dataset.quitarChip, 1); pintar(); sucio(el); } });
    pintar();
    return () => vals.slice();
  }
  function sucio(el) { const f = el.closest(".ha-form"); if (f) f.classList.add("sucio"); }
  function selectHtml(id, op, val) { return `<select class="ha-input" id="${id}">${op.map(([v, t]) => `<option value="${esc(v)}"${String(val) === String(v) ? " selected" : ""}>${esc(t)}</option>`).join("")}</select>`; }
  function estadoHtml(nombre, val, soloDos) {
    const op = soloDos ? [["privado", "Privada", "Aún no se ha contado"], ["publico", "Pública", "Los jugadores la ven"]] : ESTADOS;
    return `<div class="ha-segmentos" data-grupo="${nombre}">${op.map(([v, t, s]) => `<label title="${esc(s)}"><input type="radio" name="${nombre}" value="${v}"${val === v ? " checked" : ""}><span>${t}</span></label>`).join("")}</div>`;
  }
  function ladosHtml(nombre, lados) {
    lados = lados || ["A", "B"];
    return `<div class="ha-lados">${["A", "B"].map(l => `<label class="hc-casilla-txt"><span class="hc-casilla"><input type="checkbox" name="${nombre}" value="${l}"${lados.includes(l) ? " checked" : ""}><span></span></span>Side ${l}</label>`).join("")}</div>`;
  }
  const valor = (raiz, sel) => { const e = raiz.querySelector(sel); return e ? e.value : ""; };
  const radio = (raiz, nombre) => { const e = raiz.querySelector(`input[name="${nombre}"]:checked`); return e ? e.value : null; };
  const lados = (raiz, nombre) => [...raiz.querySelectorAll(`input[name="${nombre}"]:checked`)].map(i => i.value);
  const numero = v => { v = String(v).trim().replace(",", "."); return v === "" ? null : Number(v); };
  function opcionesEpoca(sel) {
    return `<option value="">Ninguna</option>${crudo.epocas.filter(e => !e.padre).map(e => `<option value="${esc(e.id)}"${sel === e.id ? " selected" : ""}>${esc(e.nombre)}</option>${crudo.epocas.filter(p => p.padre === e.id).map(p => `<option value="${esc(p.id)}"${sel === p.id ? " selected" : ""}>  · ${esc(p.nombre)}</option>`).join("")}`).join("")}`;
  }
  function bloqueFecha(pre, f) {
    f = f || {};
    return `<div class="ha-rejilla ha-fecha" data-fecha="${pre}">
      <label class="ha-campo">Precisión ${selectHtml(pre + "Prec", PRECISIONES, f.precision || "desconocida")}</label>
      <label class="ha-campo">Año ${pre === "ev" ? "" : "nuevo"}<input class="ha-input" id="${pre}Ini" inputmode="decimal" value="${f.inicio ?? ""}"></label>
      <label class="ha-campo">Hasta el año <input class="ha-input" id="${pre}Fin" inputmode="decimal" value="${f.fin ?? ""}"></label>
      <label class="ha-campo">± años <input class="ha-input" id="${pre}Mar" inputmode="decimal" value="${f.margen || ""}"></label>
      <label class="hc-casilla-txt ha-campo-casilla"><span class="hc-casilla"><input type="checkbox" id="${pre}Curso"${f.en_curso ? " checked" : ""}><span></span></span>Sigue hoy</label>
      <label class="ha-campo ha-ancho">Cómo se cuenta la fecha (opcional) <input class="ha-input" id="${pre}Txt" maxlength="120" placeholder="Por ejemplo: «el invierno en que se heló el río»" value="${esc(f.fecha_texto || f.texto || "")}"></label>
    </div>`;
  }
  function leerFecha(raiz, pre) {
    const f = { precision: valor(raiz, `#${pre}Prec`), inicio: numero(valor(raiz, `#${pre}Ini`)), fin: numero(valor(raiz, `#${pre}Fin`)), margen: numero(valor(raiz, `#${pre}Mar`)) || 0, en_curso: raiz.querySelector(`#${pre}Curso`).checked, texto: valor(raiz, `#${pre}Txt`).trim() };
    if ([f.inicio, f.fin, f.margen].some(v => v !== null && !isFinite(v))) throw new Error("Los años tienen que ser números (pueden ser negativos o con decimales).");
    if (f.precision === "desconocida") { f.inicio = null; f.fin = null; f.margen = 0; f.en_curso = false; }
    else if (f.inicio === null) throw new Error("Con esa precisión hace falta el año. Si no se sabe, pon «Desconocida» y, si acaso, la época.");
    if (f.precision === "intervalo" && f.fin === null && !f.en_curso) throw new Error("Un intervalo necesita el año en que acaba o «Sigue hoy».");
    if (f.fin !== null && f.inicio !== null && f.fin < f.inicio) throw new Error("El año final es anterior al de inicio.");
    if (f.precision !== "intervalo") f.en_curso = false;
    return f;
  }

  /* ---------------- formulario de acontecimiento ---------------- */
  async function formEvento(id) {
    marcarPestana();
    const c = cuerpo();
    let ev = { id: null, nombre: "", resumen: "", descripcion: "", precision: "desconocida", inicio: null, fin: null, margen: 0, en_curso: false, fecha_texto: "", epoca: null, categoria: "politica", importancia: 2, territorios: [], personajes: [], relacionados: [], imagen: "", estado: "privado", lados: ["A", "B"] };
    let revs = [];
    if (id) {
      c.innerHTML = `<p class="ha-nota">Leyendo pi pu pi pu</p>`;
      try { const r = await D.leerEventoCrudo(id); if (r.evento) { ev = r.evento; revs = r.revelaciones; } } catch (e) { c.innerHTML = `<p class="ha-error">${esc(e.message || e)}</p>`; return; }
    }
    const borradas = [];
    c.innerHTML = `
      <form class="ha-form" autocomplete="off">
        <div class="ha-form-cabeza">
          <button type="button" class="ha-volver" data-volver-lista>‹ Lista</button>
          <h3>${id ? "Editar acontecimiento" : "Nuevo acontecimiento"}</h3>
        </div>
        <section class="ha-seccion">
          <label class="ha-campo">Nombre <input class="ha-input" id="evNom" maxlength="160" required value="${esc(ev.nombre)}"></label>
          <label class="ha-campo">Resumen (una línea) <input class="ha-input" id="evRes" maxlength="400" value="${esc(ev.resumen)}"></label>
          <label class="ha-campo">Lo que sabe el grupo <textarea class="ha-input" id="evDes" rows="6" maxlength="20000" placeholder="Párrafos separados por una línea en blanco.">${esc(ev.descripcion)}</textarea></label>
        </section>
        <section class="ha-seccion">
          <h4>Fecha</h4>
          ${bloqueFecha("ev", ev)}
          <label class="ha-campo">Época <select class="ha-input" id="evEpoca">${opcionesEpoca(ev.epoca)}</select></label>
          <p class="ha-nota">Sin año conocido, la época basta: se dibuja ocupando toda la época, sin inventar una fecha.</p>
        </section>
        <section class="ha-seccion ha-rejilla">
          <label class="ha-campo">Categoría ${selectHtml("evCat", D.CATEGORIAS.map(x => [x.id, x.nombre]), ev.categoria)}</label>
          <label class="ha-campo">Importancia ${selectHtml("evImp", [1, 2, 3, 4, 5].map(i => [i, `${i} · ${D.IMPORTANCIA[i]}`]), ev.importancia)}</label>
          <label class="ha-campo ha-ancho">Ilustración (https://… o assets/…) <input class="ha-input" id="evImg" maxlength="500" value="${esc(ev.imagen)}"></label>
        </section>
        <section class="ha-seccion">
          <div class="ha-campo">Dónde (territorios; «Mundo» para lo que afecta a todos) <div id="evTerr"></div></div>
          <div class="ha-campo">Personajes (del compendio, o un nombre suelto con Intro) <div id="evPers"></div></div>
          <div class="ha-campo">Acontecimientos relacionados <div id="evRel"></div></div>
        </section>
        <section class="ha-seccion ha-publicar">
          <h4>Publicación</h4>
          ${estadoHtml("evEstado", ev.estado)}
          ${ladosHtml("evLados", ev.lados)}
          <p class="ha-nota" id="evAvisoEstado"></p>
        </section>
        <section class="ha-seccion">
          <h4>Revelaciones</h4>
          <p class="ha-nota">Lo que el grupo va descubriendo después. Cada una se publica por separado y puede corregir la ficha (nombre, fecha, categoría…) o añadirle territorios, personajes y relaciones cuando se publica.</p>
          <div id="evRevs"></div>
          <button type="button" class="ha-boton" id="evNuevaRev">Añadir revelación</button>
        </section>
        <p class="ha-error" id="evError" hidden></p>
        <div class="ha-acciones">
          ${id ? `<button type="button" class="ha-boton ha-peligro" id="evBorrar">Borrar</button>` : "<span></span>"}
          <div><button type="button" class="ha-boton" data-volver-lista>Cancelar</button> <button type="submit" class="ha-boton ha-primario" id="evGuardar">Guardar</button></div>
        </div>
      </form>`;
    const f = c.querySelector("form");
    const nodos = opcionesNodos(), pers = opcionesPersonajes(), evs = opcionesEventos(ev.id);
    const getTerr = chips(f.querySelector("#evTerr"), ev.territorios, nodos, false);
    const getPers = chips(f.querySelector("#evPers"), ev.personajes, pers, true);
    const getRel = chips(f.querySelector("#evRel"), ev.relacionados, evs, false);

    // Revelaciones
    const contRevs = f.querySelector("#evRevs");
    const lectores = [];
    const pintarRev = (r, i) => {
      const cm = r.cambios || {};
      const d = document.createElement("div");
      d.className = "ha-rev";
      d.dataset.id = r.id;
      d.innerHTML = `
        <div class="ha-rev-cabeza"><b>Revelación ${i + 1}</b>
          <span><button type="button" class="ha-mini" data-subir>subir</button><button type="button" class="ha-mini" data-bajar>bajar</button><button type="button" class="ha-mini ha-peligro" data-quitar-rev>quitar</button></span></div>
        <label class="ha-campo">Título (opcional) <input class="ha-input" data-k="titulo" maxlength="160" value="${esc(r.titulo)}"></label>
        <label class="ha-campo">Texto <textarea class="ha-input" data-k="texto" rows="4" maxlength="20000">${esc(r.texto)}</textarea></label>
        ${estadoHtml("rev-" + r.id, r.estado, true)}
        ${ladosHtml("revl-" + r.id, r.lados)}
        <details class="ha-cambios"${Object.keys(cm).length ? " open" : ""}><summary>Cambios en la ficha al publicarse${Object.keys(cm).length ? ` (${Object.keys(cm).length})` : ""}</summary>
          <div class="ha-rejilla">
            <label class="ha-campo ha-ancho">Nombre nuevo <input class="ha-input" data-c="nombre" maxlength="160" value="${esc(cm.nombre || "")}"></label>
            <label class="ha-campo ha-ancho">Resumen nuevo <input class="ha-input" data-c="resumen" maxlength="400" value="${esc(cm.resumen || "")}"></label>
            <label class="ha-campo">Categoría ${selectHtml("c-cat-" + r.id, [["", "Sin cambio"], ...D.CATEGORIAS.map(x => [x.id, x.nombre])], cm.categoria || "")}</label>
            <label class="ha-campo">Importancia ${selectHtml("c-imp-" + r.id, [["", "Sin cambio"], ...[1, 2, 3, 4, 5].map(n => [n, `${n} · ${D.IMPORTANCIA[n]}`])], cm.importancia || "")}</label>
            <label class="ha-campo">Época <select class="ha-input" id="c-ep-${r.id}">${opcionesEpoca(cm.epoca || "").replace("Ninguna", "Sin cambio")}</select></label>
          </div>
          <label class="hc-casilla-txt"><span class="hc-casilla"><input type="checkbox" data-cambia-fecha${cm.fecha ? " checked" : ""}><span></span></span>Corrige la fecha</label>
          <div data-fecha-rev${cm.fecha ? "" : " hidden"}>${bloqueFecha("rf-" + r.id, cm.fecha || { precision: ev.precision, inicio: ev.inicio, fin: ev.fin, margen: ev.margen, en_curso: ev.en_curso })}</div>
          <div class="ha-campo">Añade territorios <div data-chips="territorios"></div></div>
          <div class="ha-campo">Añade personajes <div data-chips="personajes"></div></div>
          <div class="ha-campo">Añade relaciones <div data-chips="relacionados"></div></div>
        </details>`;
      const g = {
        territorios: chips(d.querySelector('[data-chips="territorios"]'), cm.territorios, nodos, false),
        personajes: chips(d.querySelector('[data-chips="personajes"]'), cm.personajes, pers, true),
        relacionados: chips(d.querySelector('[data-chips="relacionados"]'), cm.relacionados, evs, false)
      };
      d.querySelector("[data-cambia-fecha]").addEventListener("change", e2 => { d.querySelector("[data-fecha-rev]").hidden = !e2.target.checked; });
      lectores.push({ el: d, leer: () => {
        const cambios = {};
        ["nombre", "resumen"].forEach(k => { const v = d.querySelector(`[data-c="${k}"]`).value.trim(); if (v) cambios[k] = v; });
        const cat = valor(d, `#c-cat-${CSS.escape(r.id)}`), imp = valor(d, `#c-imp-${CSS.escape(r.id)}`), ep = valor(d, `#c-ep-${CSS.escape(r.id)}`);
        if (cat) cambios.categoria = cat;
        if (imp) cambios.importancia = +imp;
        if (ep) cambios.epoca = ep;
        if (d.querySelector("[data-cambia-fecha]").checked) cambios.fecha = leerFecha(d, "rf-" + r.id);
        Object.entries(g).forEach(([k, get]) => { const v = get(); if (v.length) cambios[k] = v; });
        const l = lados(d, "revl-" + r.id);
        if (!l.length) throw new Error(`La revelación ${[...contRevs.children].indexOf(d) + 1} no tiene ningún Side.`);
        return { id: r.id, titulo: d.querySelector('[data-k="titulo"]').value.trim(), texto: d.querySelector('[data-k="texto"]').value, estado: radio(d, "rev-" + r.id) || "privado", lados: l, cambios };
      } });
      return d;
    };
    const anadirRev = r => contRevs.appendChild(pintarRev(r, contRevs.children.length));
    revs.forEach(anadirRev);
    f.querySelector("#evNuevaRev").addEventListener("click", () => { anadirRev({ id: D.nuevoId("rev"), titulo: "", texto: "", estado: "privado", lados: ["A", "B"], cambios: {} }); sucio(f); });
    const renumerar = () => [...contRevs.children].forEach((d, i) => { d.querySelector(".ha-rev-cabeza b").textContent = `Revelación ${i + 1}`; });
    contRevs.addEventListener("click", e2 => {
      const d = e2.target.closest(".ha-rev");
      if (!d) return;
      if (e2.target.closest("[data-subir]") && d.previousElementSibling) contRevs.insertBefore(d, d.previousElementSibling);
      else if (e2.target.closest("[data-bajar]") && d.nextElementSibling) contRevs.insertBefore(d.nextElementSibling, d);
      else if (e2.target.closest("[data-quitar-rev]")) {
        if (!confirm("¿Quitar esta revelación? Se borra al guardar.")) return;
        if (revs.some(x => x.id === d.dataset.id)) borradas.push(d.dataset.id);
        lectores.splice(lectores.findIndex(l => l.el === d), 1);
        d.remove();
      } else return;
      renumerar(); sucio(f);
    });

    const avisar = () => {
      const est = radio(f, "evEstado");
      const privadas = [...contRevs.querySelectorAll(".ha-rev")].filter(d => radio(d, "rev-" + d.dataset.id) !== "publico").length;
      const t = est === "privado" ? "Los jugadores no ven nada de este acontecimiento." :
        est === "publico" && privadas ? `Tiene ${privadas} revelación${privadas === 1 ? "" : "es"} sin publicar: quizá prefieras «Parcial» como recordatorio. Los jugadores lo verán igual.` :
        "Los jugadores ven la ficha y solo las revelaciones públicas. Publicar esto no publica ninguna revelación.";
      f.querySelector("#evAvisoEstado").textContent = t;
    };
    f.addEventListener("change", () => { sucio(f); avisar(); });
    f.addEventListener("input", () => sucio(f));
    avisar();
    f.querySelectorAll("[data-volver-lista]").forEach(b => b.addEventListener("click", () => { if (!f.classList.contains("sucio") || confirm("Hay cambios sin guardar. ¿Salir igual?")) lista(); }));

    f.addEventListener("submit", async e2 => {
      e2.preventDefault();
      const err = f.querySelector("#evError");
      err.hidden = true;
      const btn = f.querySelector("#evGuardar");
      try {
        const fecha = leerFecha(f, "ev");
        const l = lados(f, "evLados");
        if (!l.length) throw new Error("Marca al menos un Side.");
        const nombre = valor(f, "#evNom").trim();
        if (!nombre) throw new Error("Falta el nombre.");
        const img = valor(f, "#evImg").trim();
        if (img && !/^(https:\/\/|assets\/)/.test(img)) throw new Error("La ilustración tiene que empezar por https:// o por assets/.");
        const fila = {
          id: ev.id || D.nuevoId("ev"), nombre, resumen: valor(f, "#evRes").trim(), descripcion: valor(f, "#evDes"),
          precision: fecha.precision, inicio: fecha.inicio, fin: fecha.fin, margen: fecha.margen, en_curso: fecha.en_curso, fecha_texto: fecha.texto,
          epoca: valor(f, "#evEpoca") || null, categoria: valor(f, "#evCat"), importancia: +valor(f, "#evImp"),
          territorios: getTerr(), personajes: getPers(), relacionados: getRel(), imagen: img,
          estado: radio(f, "evEstado") || "privado", lados: l
        };
        // Una revelación sin título, texto ni cambios no aporta nada: se descarta (y se borra si ya estaba guardada)
        const filasRev = [...contRevs.children].map(d => lectores.find(x => x.el === d).leer()).filter(r => {
          const util = r.titulo || r.texto.trim() || Object.keys(r.cambios).length;
          if (!util && revs.some(x => x.id === r.id)) borradas.push(r.id);
          return util;
        });
        if (window.HipEspera) HipEspera.poner(btn, "Guardando pi pu pi pu");
        await D.guardarEvento(fila, filasRev, borradas);
        f.classList.remove("sucio");
        dlg.close();
        if (ctx.alGuardar) ctx.alGuardar(fila.id);
      } catch (x) {
        err.textContent = traducir(x);
        err.hidden = false;
        err.scrollIntoView({ block: "nearest" });
      } finally { if (window.HipEspera) HipEspera.quitar(btn); }
    });
    const borrar = f.querySelector("#evBorrar");
    if (borrar) borrar.addEventListener("click", async () => {
      if (!confirm(`¿Borrar «${ev.nombre}» y sus revelaciones? Queda en el historial de Admin, desde donde se puede deshacer.`)) return;
      try { if (window.HipEspera) HipEspera.poner(borrar, "Borrando pi pu pi pu"); await D.borrarEvento(ev.id); f.classList.remove("sucio"); dlg.close(); if (ctx.alGuardar) ctx.alGuardar(null); }
      catch (x) { const err = f.querySelector("#evError"); err.textContent = traducir(x); err.hidden = false; }
      finally { if (window.HipEspera) HipEspera.quitar(borrar); }
    });
  }

  function traducir(x) {
    const t = String((x && x.message) || x);
    if (/row-level security|permission denied|No autorizado/i.test(t)) return "Supabase no te deja guardar: ¿has iniciado sesión con la cuenta de Admin?";
    if (D.faltaSql(x)) return "Falta correr docs/admin/historia.sql en Supabase.";
    if (/violates foreign key.*historia_epocas/i.test(t)) return "Esa era tiene períodos: bórralos o muévelos antes.";
    if (/check constraint/i.test(t)) return `Algún dato no tiene el formato esperado (${t}).`;
    return t;
  }

  /* ---------------- épocas ---------------- */
  function formEpoca(id) {
    marcarPestana();
    const e = crudo.epocas.find(x => x.id === id) || { id: null, padre: null, nombre: "", resumen: "", inicio: null, fin: null, inicio_aprox: false, fin_aprox: false, color: null, orden: 0, estado: "privado", lados: ["A", "B"] };
    const tienePeriodos = id && crudo.epocas.some(p => p.padre === id);
    const c = cuerpo();
    c.innerHTML = `
      <form class="ha-form" autocomplete="off">
        <div class="ha-form-cabeza"><button type="button" class="ha-volver" data-volver-lista>‹ Lista</button><h3>${id ? "Editar época" : "Nueva época"}</h3></div>
        <section class="ha-seccion ha-rejilla">
          <label class="ha-campo ha-ancho">Nombre <input class="ha-input" id="epNom" maxlength="120" value="${esc(e.nombre)}"></label>
          <label class="ha-campo ha-ancho">Es <select class="ha-input" id="epPadre"${tienePeriodos ? " disabled" : ""}><option value="">una era</option>${crudo.epocas.filter(x => !x.padre && x.id !== e.id).map(x => `<option value="${esc(x.id)}"${e.padre === x.id ? " selected" : ""}>un período de ${esc(x.nombre)}</option>`).join("")}</select></label>
          <label class="ha-campo">Desde el año <input class="ha-input" id="epIni" inputmode="decimal" value="${e.inicio ?? ""}"></label>
          <label class="hc-casilla-txt ha-campo-casilla"><span class="hc-casilla"><input type="checkbox" id="epIniAp"${e.inicio_aprox ? " checked" : ""}><span></span></span>aproximado</label>
          <label class="ha-campo">Hasta el año (vacío: hoy) <input class="ha-input" id="epFin" inputmode="decimal" value="${e.fin ?? ""}"></label>
          <label class="hc-casilla-txt ha-campo-casilla"><span class="hc-casilla"><input type="checkbox" id="epFinAp"${e.fin_aprox ? " checked" : ""}><span></span></span>aproximado</label>
          <div class="ha-campo ha-ancho">Color <div class="ha-paleta">${D.PALETA.map(p => `<button type="button" class="ha-muestra${(e.color || "").toLowerCase() === p ? " actual" : ""}" data-color="${p}" style="background:${p}" aria-label="${p}"></button>`).join("")}
            <input class="ha-input ha-hex" id="epColor" maxlength="7" placeholder="automático" value="${esc(e.color || "")}"></div></div>
          <label class="ha-campo ha-ancho">Resumen <textarea class="ha-input" id="epRes" rows="3" maxlength="4000">${esc(e.resumen)}</textarea></label>
        </section>
        <section class="ha-seccion ha-publicar"><h4>Publicación</h4>${estadoHtml("epEstado", e.estado)}${ladosHtml("epLados", e.lados)}
          <p class="ha-nota">Una época privada no aparece en la cronología de los jugadores, aunque tenga acontecimientos públicos.</p></section>
        <p class="ha-error" id="epError" hidden></p>
        <div class="ha-acciones">${id ? `<button type="button" class="ha-boton ha-peligro" id="epBorrar">Borrar</button>` : "<span></span>"}
          <div><button type="button" class="ha-boton" data-volver-lista>Cancelar</button> <button type="submit" class="ha-boton ha-primario" id="epGuardar">Guardar</button></div></div>
      </form>`;
    const f = c.querySelector("form");
    f.querySelector(".ha-paleta").addEventListener("click", ev => { const b = ev.target.closest("[data-color]"); if (!b) return; f.querySelector("#epColor").value = b.dataset.color; f.querySelectorAll(".ha-muestra").forEach(x => x.classList.toggle("actual", x === b)); });
    f.querySelectorAll("[data-volver-lista]").forEach(b => b.addEventListener("click", lista));
    f.addEventListener("submit", ev => guardarCon(ev, f, "#epGuardar", "#epError", async () => {
      const ini = numero(valor(f, "#epIni")), fin = numero(valor(f, "#epFin")), color = valor(f, "#epColor").trim();
      if ([ini, fin].some(v => v !== null && !isFinite(v))) throw new Error("Los años tienen que ser números.");
      if (ini !== null && fin !== null && fin < ini) throw new Error("El año final es anterior al de inicio.");
      if (color && !/^#[0-9a-fA-F]{6}$/.test(color)) throw new Error("El color va como #a1b2c3.");
      const l = lados(f, "epLados");
      if (!l.length) throw new Error("Marca al menos un Side.");
      if (!valor(f, "#epNom").trim()) throw new Error("Falta el nombre.");
      await D.guardarEpoca({ id: e.id || D.nuevoId("ep"), padre: tienePeriodos ? null : valor(f, "#epPadre") || null, nombre: valor(f, "#epNom").trim(), resumen: valor(f, "#epRes"), inicio: ini, fin, inicio_aprox: f.querySelector("#epIniAp").checked, fin_aprox: f.querySelector("#epFinAp").checked, color: color || null, estado: radio(f, "epEstado"), lados: l });
    }));
    const b = f.querySelector("#epBorrar");
    if (b) b.addEventListener("click", ev => { if (confirm(`¿Borrar «${e.nombre}»? Los acontecimientos de esta época se quedan sin época.`)) guardarCon(ev, f, "#epBorrar", "#epError", () => D.borrarEpoca(e.id)); });
  }

  /* ---------------- territorios ---------------- */
  function formTerritorio(id) {
    marcarPestana();
    const t = crudo.territorios.find(x => x.id === id) || { id: null, nombre: "", tipo: "civilizacion", padre: null, lugar: null, orden: 0, estado: "privado", lados: ["A", "B"] };
    const c = cuerpo();
    c.innerHTML = `
      <form class="ha-form" autocomplete="off">
        <div class="ha-form-cabeza"><button type="button" class="ha-volver" data-volver-lista>‹ Lista</button><h3>${id ? "Editar territorio" : "Nuevo territorio"}</h3></div>
        <section class="ha-seccion ha-rejilla">
          <label class="ha-campo ha-ancho">Nombre <input class="ha-input" id="teNom" maxlength="120" value="${esc(t.nombre)}"></label>
          <label class="ha-campo">Tipo ${selectHtml("teTipo", ["continente", "region", "reino", "civilizacion", "territorio"].map(x => [x, D.TIPOS_TERRITORIO[x]]), t.tipo)}</label>
          <label class="ha-campo">Orden <input class="ha-input" id="teOrden" inputmode="numeric" value="${t.orden || 0}"></label>
          <div class="ha-campo ha-ancho">Dentro de (vacío: directamente en el mundo) <div id="tePadre"></div></div>
          <div class="ha-campo ha-ancho">Ficha del compendio que lo describe (opcional) <div id="teLugar"></div></div>
        </section>
        <section class="ha-seccion ha-publicar"><h4>Publicación</h4>${estadoHtml("teEstado", t.estado)}${ladosHtml("teLados", t.lados)}
          <p class="ha-nota">Un territorio privado no da nombre a ninguna fila: sus acontecimientos públicos se ven en el territorio que lo contiene.</p></section>
        <p class="ha-error" id="teError" hidden></p>
        <div class="ha-acciones">${id ? `<button type="button" class="ha-boton ha-peligro" id="teBorrar">Borrar</button>` : "<span></span>"}
          <div><button type="button" class="ha-boton" data-volver-lista>Cancelar</button> <button type="submit" class="ha-boton ha-primario" id="teGuardar">Guardar</button></div></div>
      </form>`;
    const f = c.querySelector("form");
    const getPadre = chips(f.querySelector("#tePadre"), t.padre ? [t.padre] : [], opcionesNodos().filter(n => n.id !== "mundo" && n.id !== t.id), false);
    const getLugar = chips(f.querySelector("#teLugar"), t.lugar ? [t.lugar] : [], (window.LUGARES || []).map(l => ({ id: l.id, nombre: l.title, extra: l.region || "" })), false);
    f.querySelectorAll("[data-volver-lista]").forEach(b => b.addEventListener("click", lista));
    f.addEventListener("submit", ev => guardarCon(ev, f, "#teGuardar", "#teError", async () => {
      const l = lados(f, "teLados");
      if (!l.length) throw new Error("Marca al menos un Side.");
      if (!valor(f, "#teNom").trim()) throw new Error("Falta el nombre.");
      if (getPadre().length > 1 || getLugar().length > 1) throw new Error("Solo puede estar dentro de un sitio y tener una ficha.");
      await D.guardarTerritorio({ id: t.id || D.nuevoId("te"), nombre: valor(f, "#teNom").trim(), tipo: valor(f, "#teTipo"), padre: getPadre()[0] || null, lugar: getLugar()[0] || null, orden: parseInt(valor(f, "#teOrden"), 10) || 0, estado: radio(f, "teEstado"), lados: l });
    }));
    const b = f.querySelector("#teBorrar");
    if (b) b.addEventListener("click", ev => { if (confirm(`¿Borrar «${t.nombre}»? Sus acontecimientos pasan a la fila del mundo.`)) guardarCon(ev, f, "#teBorrar", "#teError", () => D.borrarTerritorio(t.id)); });
  }

  async function guardarCon(ev, f, selBtn, selErr, accion) {
    ev.preventDefault();
    const btn = f.querySelector(selBtn), err = f.querySelector(selErr);
    err.hidden = true;
    try {
      if (window.HipEspera) HipEspera.poner(btn, "Guardando pi pu pi pu");
      await accion();
      await leerCrudo();
      if (ctx.alGuardar) ctx.alGuardar(null);
      lista();
    } catch (x) { err.textContent = traducir(x); err.hidden = false; }
    finally { if (window.HipEspera) HipEspera.quitar(btn); }
  }

  return { abrir };
})();
