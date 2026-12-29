/* =============================================================================
   TABLERO — red. Dos formas de guardar y sincronizar con la misma interfaz:
   - Supabase (docs/admin/tablero.sql): lo normal. Las filas viajan por Realtime y lo que está en marcha
     (arrastrar una ficha, medir, pings, efectos) por un canal de broadcast, nunca lo de la capa del DJ.
   - Local (?local=1): todo en este navegador, sincronizado entre pestañas. Sirve para preparar sin conexión
     y para probar. ?local=1&jugador=1 abre la vista de un jugador.
   Eventos: objeto, objetoBorrado, escena, escenaBorrada, estado, mensaje, mensajeBorrado, diario,
   diarioBorrado, conexion, presencia, y los de broadcast mov, quitar, ping, regla, fx y camara.
============================================================================= */
(function () {
  function emisor() {
    const oyentes = {};
    return {
      on(ev, f) { (oyentes[ev] = oyentes[ev] || []).push(f); },
      lanzar(ev, d) { (oyentes[ev] || []).forEach(f => { try { f(d); } catch (e) { console.error("[tablero]", ev, e); } }); }
    };
  }
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : "x" + Date.now().toString(36) + Math.random().toString(36).slice(2));
  const ahora = () => new Date().toISOString();
  const ESTADO_VACIO = () => ({ id: 1, escena_jugadores: null, iniciativa: { lista: [], turno: 0, ronda: 1, visible: false }, musica: {}, gramola: {} });
  // Dos mesas (tablero_mesas): cada side tiene su página, su orden de turno, su música y su pausa
  const MESA_VACIA = () => ({ escena: null, iniciativa: { lista: [], turno: 0, ronda: 1, visible: false }, musica: {}, pausa: false });
  const DE_MESA = { escena_jugadores: "escena", iniciativa: "iniciativa", musica: "musica", pausa: "pausa" };
  const unirMesa = (comun, mesa) => { const m = Object.assign(MESA_VACIA(), mesa || {}); return Object.assign({}, comun, { escena_jugadores: m.escena || null, iniciativa: m.iniciativa, musica: m.musica || {}, pausa: !!m.pausa }); };
  const BROADCAST = ["mov", "quitar", "ping", "regla", "fx", "fxFin", "fxMov", "camara", "cursor", "sonido", "explorado", "ficha", "grieta", "circo"];

  /* ============================================================ Supabase */
  function redSupabase() {
    const ev = emisor();
    let sb = null, canales = [], yo = null, mesas = null, comun = {};
    const miLado = () => (yo.esGM ? comun.lado_dj || "B" : yo.side);
    const vista = () => (mesas ? unirMesa(comun, mesas[miLado()]) : comun);
    const miPresencia = () => Object.assign({ uid: yo.uid, nombre: yo.nombre, gm: yo.esGM, side: yo.esGM ? "" : yo.side }, extraPresencia);
    function avisarPresencia() {
      const vistos = new Map();
      canales.forEach(c => { const st = c.presenceState(); Object.keys(st).forEach(k => { const p = st[k][0]; if (p && !vistos.has(p.uid || k)) vistos.set(p.uid || k, p); }); });
      ev.lanzar("presencia", [...vistos.values()]);
    }
    let conectado = false, intentos = 0, temporizador = null, huboCaida = false, extraPresencia = {};

    /* Un solo canal con los cambios de las tablas, el broadcast y quién está conectado. Si se cae (pestaña dormida,
       red, servidor), se vuelve a abrir solo con esperas crecientes y, al volver, la app recarga lo que se perdió. */
    /* Con dos mesas cada side tiene su canal (sus pings, efectos, cursores y presencia no llegan al otro); el DJ
       está en los dos. Los cambios de las tablas van por el primero: el servidor ya filtra lo que ve cada uno. */
    function conectar() {
      const uid = yo.uid;
      const lados = !mesas ? [""] : yo.esGM ? ["A", "B"] : [yo.side];
      const grupo = lados.map((lado, i) => {
        const c = sb.channel(lado ? "tablero-" + lado : "tablero", { config: { broadcast: { self: false }, presence: { key: uid } } });
        c.lado = lado;
        if (i === 0) {
          c.on("postgres_changes", { event: "*", schema: "public", table: "tablero_objetos" }, fila("objeto", "objetoBorrado"))
            .on("postgres_changes", { event: "*", schema: "public", table: "tablero_escenas" }, fila("escena", "escenaBorrada"))
            .on("postgres_changes", { event: "*", schema: "public", table: "tablero_diario" }, fila("diario", "diarioBorrado"))
            .on("postgres_changes", { event: "*", schema: "public", table: "tablero_estado" }, p => { if (p.new && p.new.id) { comun = Object.assign({}, comun, p.new); ev.lanzar("estado", vista()); } })
            .on("postgres_changes", { event: "*", schema: "public", table: "tablero_mensajes" }, fila("mensaje", "mensajeBorrado"));
          if (mesas) c.on("postgres_changes", { event: "*", schema: "public", table: "tablero_mesas" }, p => {
            if (!p.new || !p.new.side) return;
            mesas[p.new.side] = Object.assign({}, mesas[p.new.side], p.new);
            ev.lanzar("mesas", mesas);
            if (p.new.side === miLado()) ev.lanzar("estado", vista());
          });
        }
        c.on("presence", { event: "sync" }, avisarPresencia);
        BROADCAST.forEach(nombre => c.on("broadcast", { event: nombre }, m => ev.lanzar(nombre, m.payload)));
        return c;
      });
      canales = grupo;
      grupo.forEach(c => c.subscribe((estado, err) => {
        if (canales !== grupo) return;
        if (estado === "SUBSCRIBED") {
          c.track(miPresencia()).catch(() => {});
          c.listo = true;
          if (!conectado && grupo.every(x => x.listo)) {
            conectado = true; intentos = 0;
            ev.lanzar("conexion", { estado: "conectado", recuperado: huboCaida });
            huboCaida = false;
          }
        } else if (estado === "CHANNEL_ERROR" || estado === "TIMED_OUT" || estado === "CLOSED") {
          if (estado === "CLOSED" && !conectado) return;
          conectado = false; huboCaida = true;
          if (err) console.warn("[tablero] canal:", estado, err.message || err);
          ev.lanzar("conexion", { estado: "reconectando", intentos });
          reconectar(Math.min(30000, 1500 * Math.pow(2, intentos++)));
        }
      }));
    }
    function reconectar(espera) {
      clearTimeout(temporizador);
      temporizador = setTimeout(() => {
        const viejos = canales;
        canales = [];
        viejos.forEach(c => sb.removeChannel(c).catch(() => {}));
        conectar();
      }, espera);
    }
    const ok = ({ data, error }) => { if (error) throw error; return data; };
    const fila = (nombre, borrado) => p => {
      if (p.eventType === "DELETE") ev.lanzar(borrado, p.old && p.old.id);
      else ev.lanzar(nombre, p.new);
    };

    return {
      modo: "supabase",
      on: ev.on,
      async iniciar() {
        if (typeof fichasCliente !== "function") throw Object.assign(new Error("Sin conexión"), { codigo: "sin-red" });
        sb = await fichasCliente();
        const { data } = await sb.auth.getSession();
        if (!data || !data.session) throw Object.assign(new Error("Sin sesión"), { codigo: "sin-sesion" });
        const uid = data.session.user.id;
        const est = await sb.from("tablero_estado").select("id").eq("id", 1).maybeSingle();
        if (est.error) {
          const falta = /tablero_|does not exist|schema cache/i.test(est.error.message || "");
          throw Object.assign(new Error(est.error.message), { codigo: falta ? "sin-sql" : "error" });
        }
        const { data: esGM } = await sb.rpc("fichas_es_admin");
        const perfil = await sb.from("perfiles").select("username, side").eq("user_id", uid).maybeSingle();
        const side = String((perfil.data && perfil.data.side) || "").trim();
        // Solo juegan quienes tienen un side (el servidor también lo comprueba)
        if (!esGM && !side) throw Object.assign(new Error("Sin side"), { codigo: "sin-side" });
        yo = { uid, esGM: !!esGM, side: side.toUpperCase(), nombre: (perfil.data && perfil.data.username) || "Jugador" };
        // Dos mesas si tablero.sql ya las tiene; si no, una sola como antes
        const m = await sb.from("tablero_mesas").select("*");
        if (m.error) {
          if (!/tablero_mesas|does not exist|schema cache|PGRST205/i.test(String(m.error.message) + (m.error.code || ""))) throw m.error;
          mesas = null;
        } else { mesas = {}; (m.data || []).forEach(r => { mesas[r.side] = r; }); }
        comun = ok(await sb.from("tablero_estado").select("*").eq("id", 1).maybeSingle()) || ESTADO_VACIO();

        conectar();
        // Al volver a la pestaña o recuperar la red, se comprueba el canal
        window.addEventListener("online", () => { if (!conectado) reconectar(0); });
        document.addEventListener("visibilitychange", () => { if (!document.hidden && !conectado) reconectar(0); });
        return yo;
      },
      async escenas() { return ok(await sb.from("tablero_escenas").select("*").order("orden").order("creada")); },
      async estado() {
        comun = ok(await sb.from("tablero_estado").select("*").eq("id", 1).maybeSingle()) || ESTADO_VACIO();
        if (mesas) { mesas = {}; (ok(await sb.from("tablero_mesas").select("*")) || []).forEach(r => { mesas[r.side] = r; }); }
        return vista();
      },
      conMesas() { return !!mesas; },
      mesas() { return mesas ? Object.assign({}, mesas) : null; },
      lado() { return mesas ? miLado() : ""; },
      async actualizarMesa(side, c) {
        ok(await sb.from("tablero_mesas").update(Object.assign({ actualizado: ahora() }, c)).eq("side", side));
        mesas[side] = Object.assign({}, mesas[side], c);
        ev.lanzar("mesas", mesas);
      },
      // El DJ cambia la mesa que dirige: sus turnos, su música, su pausa y el chat al que escribe
      async dirigir(side) {
        if (!mesas || !yo.esGM || side === miLado()) return;
        ok(await sb.from("tablero_estado").update({ lado_dj: side, actualizado: ahora() }).eq("id", 1));
        comun = Object.assign({}, comun, { lado_dj: side });
        ev.lanzar("estado", vista());
      },
      async objetos(escena) { return escena ? ok(await sb.from("tablero_objetos").select("*").eq("escena", escena).order("z")) : []; },
      async mensajes() { return (ok(await sb.from("tablero_mensajes").select("*").order("id", { ascending: false }).limit(150)) || []).reverse(); },
      async diario() { return ok(await sb.from("tablero_diario").select("*").order("orden").order("nombre")); },
      async crearEscena(f) { return ok(await sb.from("tablero_escenas").insert(f).select().single()); },
      async actualizarEscena(id, c) { ok(await sb.from("tablero_escenas").update(Object.assign({ actualizada: ahora() }, c)).eq("id", id)); },
      async borrarEscena(id) { ok(await sb.from("tablero_escenas").delete().eq("id", id)); },
      async actualizarEstado(c) {
        if (!mesas) { ok(await sb.from("tablero_estado").update(Object.assign({ actualizado: ahora() }, c)).eq("id", 1)); return; }
        const propio = {}, deMesa = {};
        Object.keys(c).forEach(k => { if (DE_MESA[k]) deMesa[DE_MESA[k]] = c[k]; else propio[k] = c[k]; });
        if (Object.keys(deMesa).length) await this.actualizarMesa(miLado(), deMesa);
        if (Object.keys(propio).length) { ok(await sb.from("tablero_estado").update(Object.assign({ actualizado: ahora() }, propio)).eq("id", 1)); comun = Object.assign({}, comun, propio); }
      },
      async crearObjetos(filas) { return filas.length ? ok(await sb.from("tablero_objetos").insert(filas).select()) : []; },
      async actualizarObjeto(id, c) { ok(await sb.from("tablero_objetos").update(Object.assign({ actualizado: ahora() }, c)).eq("id", id)); },
      // Muchos a la vez (filas completas): la Grieta gira, voltea o escala toda la página de una vez
      async actualizarObjetos(filas) {
        for (let i = 0; i < filas.length; i += 150) ok(await sb.from("tablero_objetos").upsert(filas.slice(i, i + 150).map(f => Object.assign({}, f, { actualizado: ahora() }))));
      },
      async borrarObjetos(ids) { if (ids.length) ok(await sb.from("tablero_objetos").delete().in("id", ids)); },
      async notaGM(objeto) { const d = ok(await sb.from("tablero_notas_gm").select("texto").eq("objeto", objeto).maybeSingle()); return d ? d.texto : ""; },
      async guardarNotaGM(objeto, texto) { ok(await sb.from("tablero_notas_gm").upsert({ objeto, texto })); },
      async diarioGM(id) { const d = ok(await sb.from("tablero_diario_gm").select("texto").eq("diario", id).maybeSingle()); return d ? d.texto : ""; },
      async guardarDiarioGM(id, texto) { ok(await sb.from("tablero_diario_gm").upsert({ diario: id, texto })); },
      async moverPropio(id, x, y) { ok(await sb.rpc("tablero_mover", { p_id: id, p_x: x, p_y: y })); },
      async puerta(id) { return ok(await sb.rpc("tablero_puerta", { p_objeto: id })); },
      async estados(id, lista) { ok(await sb.rpc("tablero_estados", { p_objeto: id, p_estados: lista })); },
      async apariencia(id, ap) { ok(await sb.rpc("tablero_apariencia", { p_objeto: id, p_ap: ap || null })); },
      async apariencias() { return ok(await sb.from("tablero_apariencias").select("id, nombre, datos").order("creado", { ascending: false })) || []; },
      async guardarApariencia(a) { return ok(await sb.from("tablero_apariencias").insert({ nombre: (a.nombre || "").slice(0, 80), datos: a.datos }).select("id, nombre, datos").single()); },
      async borrarApariencia(id) { ok(await sb.from("tablero_apariencias").delete().eq("id", id)); },
      async barra(id, n, valor, max) {
        const txt = v => (v === "" || v == null ? null : String(v));
        const r = await sb.rpc("tablero_barra_texto", { p_id: id, p_n: n, p_valor: txt(valor), p_max: txt(max) });
        if (r.error && /tablero_barra_texto|PGRST202|function/i.test(String(r.error.message) + (r.error.code || ""))) {
          ok(await sb.rpc("tablero_barra", { p_id: id, p_n: n, p_valor: Number(valor) || 0, p_max: Number(max) || 0 }));
          return;
        }
        ok(r);
      },
      async crearPropio(escena, tipo, x, y, ancho, alto, datos) {
        return ok(await sb.rpc("tablero_crear_propio", { p_escena: escena, p_tipo: tipo, p_x: x, p_y: y, p_ancho: ancho, p_alto: alto, p_datos: datos }));
      },
      async borrarPropio(ids) { return ok(await sb.rpc("tablero_borrar_propio", { p_ids: ids })); },
      async decir(texto, modo, para, como) { ok(await sb.rpc("tablero_decir", { p_texto: texto, p_modo: modo || "todos", p_para: para || null, p_como: como || null })); },
      async tirar(expr, etiqueta, modo, como) { return ok(await sb.rpc("tablero_tirar", { p_expr: expr, p_etiqueta: etiqueta || "", p_modo: modo || "todos", p_como: como || null })); },
      async tirarIniciativa(objeto, mod) { return ok(await sb.rpc("tablero_tirar_iniciativa", { p_objeto: objeto, p_mod: mod | 0 })); },
      async turno(paso) { ok(await sb.rpc("tablero_turno", { p_paso: paso })); },
      async iniciativaValor(objeto, valor) { ok(await sb.rpc("tablero_iniciativa_valor", { p_objeto: objeto, p_valor: valor })); },
      async vaciarChat() { ok(await sb.from("tablero_mensajes").delete().gt("id", 0)); },
      async crearDiario(f) { return ok(await sb.from("tablero_diario").insert(f).select().single()); },
      async actualizarDiario(id, c) { ok(await sb.from("tablero_diario").update(Object.assign({ actualizado: ahora() }, c)).eq("id", id)); },
      async borrarDiario(id) { ok(await sb.from("tablero_diario").delete().eq("id", id)); },
      // El DJ ve su biblioteca (las antiguas no tienen autor); cada jugador, la suya
      async arte() {
        let q = sb.from("tablero_arte").select("*").order("creado", { ascending: false });
        q = yo.esGM ? q.or(`autor.is.null,autor.eq.${yo.uid}`) : q.eq("autor", yo.uid);
        return ok(await q) || [];
      },
      async crearArte(f) { return ok(await sb.from("tablero_arte").insert(f).select().single()); },
      async borrarArte(id) { ok(await sb.from("tablero_arte").delete().eq("id", id)); },
      async actualizarArte(id, c) { ok(await sb.from("tablero_arte").update(c).eq("id", id)); },
      async macros() { return ok(await sb.from("tablero_macros").select("*").order("orden").order("nombre")) || []; },
      async guardarMacro(f) {
        if (f.id) { const { id, ...c } = f; ok(await sb.from("tablero_macros").update(c).eq("id", id)); return f; }
        return ok(await sb.from("tablero_macros").insert(f).select().single());
      },
      async borrarMacro(id) { ok(await sb.from("tablero_macros").delete().eq("id", id)); },
      async tablas() { return ok(await sb.from("tablero_tablas").select("id, nombre, filas, ver_todos").order("nombre")) || []; },
      async guardarTabla(f) {
        const fila = { nombre: f.nombre, filas: f.filas, ver_todos: !!f.ver_todos, actualizado: ahora() };
        if (f.id) return ok(await sb.from("tablero_tablas").update(fila).eq("id", f.id).select("id, nombre, filas, ver_todos").single());
        return ok(await sb.from("tablero_tablas").insert(fila).select("id, nombre, filas, ver_todos").single());
      },
      async borrarTabla(id) { ok(await sb.from("tablero_tablas").delete().eq("id", id)); },
      async tirarTabla(id, modo, como) { return ok(await sb.rpc("tablero_tirar_tabla", { p_tabla: id, p_modo: modo || "todos", p_como: como || null })); },
      async subirImagen(archivo) {
        // Ancho de banda: las imágenes se suben en WebP (js/imagen-compacta.js); los mapas grandes conservan hasta 5000 px
        if (window.ImagenCompacta) archivo = await window.ImagenCompacta.reducir(archivo, { max: 5000, calidad: 0.9 });
        const limpio = archivo.name.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9._-]+/g, "_").replace(/^_+|_+$/g, "") || "imagen.png";
        const ruta = `${uuid()}/${limpio}`;
        const { error } = await sb.storage.from("tablero").upload(ruta, archivo, { contentType: archivo.type, upsert: false, cacheControl: "31536000" });
        if (error) throw error;
        return `${window.FICHAS_SUPABASE_URL}/storage/v1/object/public/tablero/${ruta}`;
      },
      async perfil() {
        // Con color si tablero.sql ya lo tiene; si no, solo el avatar
        let r = await sb.from("tablero_perfil").select("avatar, color, apodo").eq("uid", yo.uid).maybeSingle();
        if (r.error) r = await sb.from("tablero_perfil").select("avatar").eq("uid", yo.uid).maybeSingle();
        const d = ok(r);
        return { avatar: (d && d.avatar) || "", color: (d && d.color) || "", apodo: (d && d.apodo) || "" };
      },
      // El color que eligió cada uno (los que no eligieron, no salen)
      async colores() { const { data, error } = await sb.from("tablero_perfil").select("uid, color").neq("color", ""); return error ? [] : (data || []); },
      async guardarPerfil(c) { ok(await sb.from("tablero_perfil").upsert(Object.assign({ uid: yo.uid, actualizado: ahora() }, c))); },
      async gifs() { return ok(await sb.from("tablero_gifs").select("id, url, nombre").order("creado", { ascending: false })) || []; },
      async agregarGif(g) { return ok(await sb.from("tablero_gifs").insert({ url: g.url, nombre: (g.nombre || "").slice(0, 60) }).select("id, url, nombre").single()); },
      async borrarGif(id) { ok(await sb.from("tablero_gifs").delete().eq("id", id)); },
      // Cualquiera sube lo suyo (avatar, GIFs) a su carpeta u/<su id>/ del bucket del tablero
      async subirPropio(archivo) {
        if (window.ImagenCompacta) archivo = await window.ImagenCompacta.reducir(archivo, { max: 2560, calidad: 0.9 });
        const limpio = archivo.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9._-]+/g, "_").replace(/^_+|_+$/g, "") || "archivo";
        const ruta = `u/${yo.uid}/${uuid()}-${limpio}`;
        const { error } = await sb.storage.from("tablero").upload(ruta, archivo, { contentType: archivo.type, upsert: false, cacheControl: "31536000" });
        if (error) throw error;
        return `${window.FICHAS_SUPABASE_URL}/storage/v1/object/public/tablero/${ruta}`;
      },
      async jugadores() {
        const [otros, mio] = await Promise.all([sb.rpc("cartas_jugadores"), sb.from("perfiles").select("user_id, username").eq("user_id", yo.uid).maybeSingle()]);
        const l = ((otros && otros.data) || []).filter(p => p.username).map(p => ({ uid: p.user_id, nombre: p.username }));
        if (mio && mio.data && mio.data.username) l.push({ uid: mio.data.user_id, nombre: mio.data.username });
        return l.sort((a, b) => a.nombre.localeCompare(b.nombre));
      },
      async fichas() {
        const { data, error } = await sb.from("fichas_personajes").select("id, owner_id, data").eq("archivado", false);
        if (error) return [];
        return (data || []).map(f => { const id = (f.data && f.data.identidad) || {}; return { id: f.id, owner: f.owner_id, nombre: id.nombre || "Sin nombre", combate: f.data && f.data.combate,
          atributos: (f.data && f.data.atributos) || {}, ajustesAtributos: (f.data && f.data.ajustesAtributos) || {},
          retrato: id.retrato || "", raza: id.raza || "", clase: id.clase || "", nivel: id.nivelTotal || null }; });
      },
      emitir(evento, datos) {
        if (!conectado) return;
        let a = canales;
        // El DJ avisa solo a las mesas que están en la página del aviso; el sonido, a la que dirige
        if (mesas && yo.esGM) {
          const lados = datos && datos.escena ? ["A", "B"].filter(s => mesas[s] && mesas[s].escena === datos.escena) : evento === "sonido" ? [miLado()] : ["A", "B"];
          a = canales.filter(c => lados.includes(c.lado));
        }
        a.forEach(c => c.send({ type: "broadcast", event: evento, payload: datos }).catch(() => {}));
      },
      presencia(extra) { extraPresencia = Object.assign({}, extraPresencia, extra); if (conectado) canales.forEach(c => c.track(miPresencia()).catch(() => {})); },
      async fichaCompleta(id) { const d = ok(await sb.from("fichas_personajes").select("id, owner_id, data, roll20").eq("id", id).maybeSingle()); return d; },
      // El DJ reescribe las estadísticas de una ficha y sus tiradas (la Grieta de Dexter)
      async guardarFichaGrieta(id, data, roll20) { ok(await sb.from("fichas_personajes").update({ data, roll20, updated_at: ahora() }).eq("id", id)); },
      async fichasRoll20() {
        const { data, error } = await sb.from("fichas_personajes").select("id, owner_id, roll20, data").eq("archivado", false).not("roll20", "is", null);
        if (error) return [];
        return (data || []).map(f => ({ id: f.id, owner: f.owner_id, nombre: (f.data && f.data.identidad && f.data.identidad.nombre) || (f.roll20 && f.roll20.nombre) || "Sin nombre",
          velocidad: f.roll20 && f.roll20.velocidad, items: (f.roll20 && f.roll20.items) || [], combate: f.data && f.data.combate }));
      },
      async gastarMunicion(ficha, ataque) { return ok(await sb.rpc("fichas_gastar_municion", { p_ficha: ficha, p_ataque: ataque })); },
      async fichaPV(ficha, cambios) { ok(await sb.rpc("tablero_ficha_pv", { p_ficha: ficha, p_actual: cambios.actual, p_max: cambios.max, p_temp: cambios.temp })); },
      async fichaMuerte(ficha, exitos, fallos) { ok(await sb.rpc("tablero_ficha_muerte", { p_ficha: ficha, p_exitos: exitos, p_fallos: fallos })); },
      async ajustarPropio(objeto, datos) { ok(await sb.rpc("tablero_ajustar_propio", { p_objeto: objeto, p_datos: datos })); },
      async darEstado(objeto, estado, poner, n) { ok(await sb.rpc("tablero_dar_estado", { p_objeto: objeto, p_estado: estado, p_poner: !!poner, p_n: n == null ? null : n })); },
      async canciones() {
        // Las canciones que se subieron a la rocola (tabla rocola_canciones); las del sitio vienen en data/musica.js
        const { data, error } = await sb.from("rocola_canciones").select("ruta, titulo, artista").order("creada", { ascending: false });
        if (error) return [];
        return (data || []).map(c => ({ src: c.ruta, nombre: c.titulo + (c.artista ? " - " + c.artista : "") }));
      }
    };
  }

  /* ============================================================ Local */
  function redLocal(comoJugador) {
    const ev = emisor();
    const CLAVE = "tableroLocal";
    const bc = "BroadcastChannel" in window ? new BroadcastChannel("tablero-local") : null;
    const GM = "local-gm", JUG = "local-jugador";
    let d;
    const leer = () => {
      try { d = JSON.parse(localStorage.getItem(CLAVE) || "null"); } catch (e) { d = null; }
      d = Object.assign({ escenas: [], estado: ESTADO_VACIO(), objetos: [], mensajes: [], diario: [], diarioGM: {}, notasGM: {}, arte: [], macros: [], tablas: [],
        fichas: [{ id: "local-ficha", owner: "local-jugador", nombre: "Jugador de prueba", combate: { pvActual: 18, pvMax: 24, pvTemp: 0, salvMuerte: { exitos: 0, fallos: 0 } }, retrato: "", raza: "Humano", clase: "Guerrero", nivel: 3 }] }, d || {});
    };
    const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch (e) { console.warn("[tablero] sin espacio local"); } };
    leer();
    const yo = comoJugador ? { uid: JUG, esGM: false, nombre: "Jugador de prueba" } : { uid: GM, esGM: true, nombre: "DJ" };
    const controla = o => o.controlan_todos || (o.controladores || []).includes(yo.uid);
    const verObjeto = o => yo.esGM || (o.capa !== "gm" && o.escena === d.estado.escena_jugadores);
    const verMensaje = m => yo.esGM || m.modo === "todos" || ((m.modo === "dj" || m.modo === "susurro") && m.autor === yo.uid) || (m.modo === "susurro" && (m.para || []).includes(yo.uid));
    const verDiario = e => yo.esGM || e.ver_todos || (e.ver || []).includes(yo.uid) || (e.controladores || []).includes(yo.uid);
    const avisar = (evento, x) => {
      if (evento === "objeto" && !verObjeto(x)) { ev.lanzar("objetoBorrado", x.id); return; }
      if (evento === "mensaje" && !verMensaje(x)) return;
      if (evento === "diario" && !verDiario(x)) { ev.lanzar("diarioBorrado", x.id); return; }
      ev.lanzar(evento, x);
    };
    const publicar = (evento, x) => { guardar(); avisar(evento, x); if (bc) bc.postMessage({ evento, x }); };
    if (bc) bc.onmessage = m => { leer(); const { evento, x } = m.data || {}; if (!evento) return; if (BROADCAST.includes(evento)) ev.lanzar(evento, x); else avisar(evento, x); };
    const msg = (campos) => {
      const m = Object.assign({ id: Date.now() + Math.random(), autor: yo.uid, nombre: yo.nombre, avatar: "", texto: "", tirada: null, modo: "todos", para: null, creado: ahora() }, campos);
      d.mensajes.push(m); if (d.mensajes.length > 300) d.mensajes.shift(); publicar("mensaje", m);
    };
    const perfilLocal = () => { try { return JSON.parse(localStorage.getItem("tbPerfilLocal:" + yo.uid) || "{}"); } catch (e) { return {}; } };
    const como = id => {
      if (!id) return { nombre: yo.nombre, avatar: perfilLocal().avatar || "" };
      const e = d.diario.find(x => x.id === id && x.tipo === "personaje" && (yo.esGM || (x.controladores || []).includes(yo.uid)));
      if (!e) throw new Error("No puedes hablar como ese personaje.");
      return { nombre: e.nombre, avatar: e.imagen || "" };
    };
    const jugadores = [{ uid: GM, nombre: "DJ" }, { uid: JUG, nombre: "Jugador de prueba" }];

    return {
      modo: "local",
      conMesas() { return false; }, mesas() { return null; }, lado() { return ""; }, async dirigir() {}, async actualizarMesa() {},
      on: ev.on,
      async iniciar() {
        setTimeout(() => { ev.lanzar("conexion", "SUBSCRIBED"); ev.lanzar("presencia", [{ uid: yo.uid, nombre: yo.nombre, gm: yo.esGM }]); }, 0);
        return yo;
      },
      async escenas() { leer(); return yo.esGM ? d.escenas.slice() : d.escenas.filter(e => e.id === d.estado.escena_jugadores); },
      async estado() { leer(); return d.estado; },
      async objetos(escena) { leer(); return d.objetos.filter(o => o.escena === escena && verObjeto(o)).sort((a, b) => a.z - b.z); },
      async mensajes() { leer(); return d.mensajes.filter(verMensaje).slice(-150); },
      async diario() { leer(); return d.diario.filter(verDiario); },
      async crearEscena(f) {
        const e = Object.assign({ id: uuid(), nombre: "Escena", cuadricula: { tam: 70, visible: true, ajustar: true, color: "#c0c0c0", opacidad: 0.5, pies: 5 },
          fondo: "#ffffff", niebla: { activa: false, zonas: [] }, miniatura: "", carpeta: "", orden: d.escenas.length, creada: ahora() }, f);
        d.escenas.push(e); publicar("escena", e); return e;
      },
      async actualizarEscena(id, c) { const e = d.escenas.find(x => x.id === id); if (e) { Object.assign(e, c); publicar("escena", e); } },
      async borrarEscena(id) {
        d.escenas = d.escenas.filter(x => x.id !== id);
        d.objetos = d.objetos.filter(o => o.escena !== id);
        if (d.estado.escena_jugadores === id) { d.estado.escena_jugadores = null; publicar("estado", d.estado); }
        publicar("escenaBorrada", id);
      },
      async actualizarEstado(c) { Object.assign(d.estado, c); publicar("estado", d.estado); },
      async crearObjetos(filas) {
        const nuevas = filas.map(f => Object.assign({ id: uuid(), capa: "fichas", tipo: "imagen", x: 0, y: 0, ancho: 70, alto: 70, rot: 0, z: 0, opacidad: 1,
          bloqueado: false, controladores: [], controlan_todos: false, autor: yo.uid, datos: {} }, f));
        nuevas.forEach(o => { d.objetos.push(o); publicar("objeto", o); });
        return nuevas;
      },
      async actualizarObjeto(id, c) { const o = d.objetos.find(x => x.id === id); if (o) { Object.assign(o, c); publicar("objeto", o); } },
      async actualizarObjetos(filas) { filas.forEach(f => { const o = d.objetos.find(x => x.id === f.id); if (o) { Object.assign(o, f); publicar("objeto", o); } }); },
      async borrarObjetos(ids) { d.objetos = d.objetos.filter(o => !ids.includes(o.id)); ids.forEach(id => publicar("objetoBorrado", id)); },
      async notaGM(objeto) { leer(); return d.notasGM[objeto] || ""; },
      async guardarNotaGM(objeto, texto) { d.notasGM[objeto] = texto; guardar(); },
      async diarioGM(id) { leer(); return d.diarioGM[id] || ""; },
      async guardarDiarioGM(id, texto) { d.diarioGM[id] = texto; guardar(); },
      async apariencia(id, ap) {
        const o = d.objetos.find(q => q.id === id);
        if (!o || !(yo.esGM || (controla(o) && o.capa === "fichas" && (o.datos || {}).cambiaformas))) throw new Error("Tu ficha no puede cambiar de aspecto.");
        let dd = Object.assign({}, o.datos);
        if (!ap) { if (dd.original) { const orig = dd.original; delete dd.original; delete dd.disfraz; dd = Object.assign(dd, orig); } }
        else {
          if (!dd.original) dd.original = { src: dd.src, nombre: dd.nombre, verNombre: dd.verNombre, tinte: dd.tinte, voltearH: dd.voltearH };
          Object.assign(dd, { src: ap.src, nombre: ap.nombre || "", verNombre: !!ap.verNombre, tinte: ap.tinte || null, voltearH: !!ap.voltearH, disfraz: true });
        }
        o.datos = dd; publicar("objeto", o);
      },
      async apariencias() { try { return JSON.parse(localStorage.getItem("tbAparLocal:" + yo.uid) || "[]"); } catch (e) { return []; } },
      async guardarApariencia(a) { const l = await this.apariencias(); const n = { id: uuid(), nombre: a.nombre || "", datos: a.datos }; l.unshift(n); localStorage.setItem("tbAparLocal:" + yo.uid, JSON.stringify(l.slice(0, 200))); return n; },
      async borrarApariencia(id) { localStorage.setItem("tbAparLocal:" + yo.uid, JSON.stringify((await this.apariencias()).filter(x => x.id !== id))); },
      async estados(id, lista) {
        const o = d.objetos.find(q => q.id === id);
        if (!o || !(yo.esGM || (controla(o) && o.capa === "fichas"))) throw new Error("Esa ficha no es tuya.");
        o.datos = Object.assign({}, o.datos, { estados: lista });
        publicar("objeto", o);
      },
      async puerta(id) {
        const o = d.objetos.find(q => q.id === id);
        if (!o || o.capa !== "luz" || (o.datos || {}).muro !== "puerta") throw new Error("Eso no es una puerta.");
        if (!yo.esGM && (o.datos || {}).llave) throw new Error("La puerta está cerrada con llave.");
        o.datos = Object.assign({}, o.datos, { abierta: !(o.datos || {}).abierta });
        publicar("objeto", o);
        return o.datos.abierta;
      },
      async moverPropio(id, x, y) {
        const o = d.objetos.find(q => q.id === id);
        if (!o || !(yo.esGM || (controla(o) && o.capa === "fichas" && !o.bloqueado && o.escena === d.estado.escena_jugadores))) throw new Error("No puedes mover esa ficha.");
        o.x = x; o.y = y; publicar("objeto", o);
      },
      async barra(id, n, valor, max) {
        const o = d.objetos.find(q => q.id === id);
        const b = o && ((o.datos.barras || [])[n - 1] || {});
        if (!o || !(yo.esGM || (controla(o) && b.editar))) throw new Error("No puedes cambiar esa barra.");
        o.datos.barras = o.datos.barras || [{}, {}, {}];
        o.datos.barras[n - 1] = Object.assign({}, b, { valor, max });
        publicar("objeto", o);
      },
      async crearPropio(escena, tipo, x, y, ancho, alto, datos) {
        if (!yo.esGM && escena !== d.estado.escena_jugadores) throw new Error("No puedes dibujar en esa escena.");
        const z = Math.max(0, ...d.objetos.filter(o => o.escena === escena).map(o => o.z)) + 1;
        const [o] = await this.crearObjetos([{ escena, capa: "fichas", tipo, x, y, ancho, alto, z, controladores: [yo.uid], datos }]);
        return o.id;
      },
      async borrarPropio(ids) {
        const mios = d.objetos.filter(o => ids.includes(o.id) && o.autor === yo.uid && (o.tipo === "dibujo" || o.tipo === "texto")).map(o => o.id);
        await this.borrarObjetos(mios); return mios.length;
      },
      async decir(texto, modo, para, comoId) {
        let v = String(texto || "").trim().slice(0, 1000);
        if (!v) return;
        let destinos = null;
        if (modo === "susurro") {
          const p = String(para || "").trim().toLowerCase();
          destinos = jugadores.filter(j => j.nombre.toLowerCase() === p).map(j => j.uid)
            .concat(...d.diario.filter(e => e.tipo === "personaje" && e.nombre.toLowerCase() === p).map(e => e.controladores || []));
          if (!destinos.length) throw new Error(`No encuentro a "${para}".`);
        }
        const c = como(comoId);
        const enlinea = [];
        v = v.replace(/\[\[([^\]]{1,80})\]\]/g, (todo, expr) => { if (enlinea.length >= 10) return todo; enlinea.push(TBDados.tirar(expr)); return "⟦" + (enlinea.length - 1) + "⟧"; });
        msg({ nombre: c.nombre, avatar: c.avatar, texto: v, tirada: enlinea.length ? { enlinea } : null, modo: modo || "todos", para: destinos });
      },
      async tirar(expr, etiqueta, modo, comoId) {
        const c = como(comoId);
        const t = Object.assign(TBDados.tirar(expr), { etiqueta: String(etiqueta || "").trim().slice(0, 60) });
        msg({ nombre: c.nombre, avatar: c.avatar, tirada: t, modo: modo || "todos" });
        return modo === "secreta" && !yo.esGM ? { secreta: true } : t;
      },
      async tirarIniciativa(objeto, mod) {
        const o = d.objetos.find(q => q.id === objeto);
        if (!o || !(yo.esGM || controla(o))) throw new Error("Esa ficha no es tuya.");
        const nombre = (o.datos && o.datos.nombre) || "Ficha";
        const t = Object.assign(TBDados.tirar("1d20" + (mod >= 0 ? "+" : "") + (mod | 0)), { etiqueta: "Iniciativa de " + nombre });
        msg({ tirada: t, modo: o.capa === "gm" ? "secreta" : "todos" });
        const ini = d.estado.iniciativa || { lista: [] };
        ini.lista = (ini.lista || []).filter(e => e.id !== objeto).concat([{ id: objeto, nombre, valor: t.total, oculto: o.capa === "gm", src: (o.datos && o.datos.src) || "" }]).sort((a, b) => b.valor - a.valor);
        d.estado.iniciativa = ini; publicar("estado", d.estado);
        return t;
      },
      async iniciativaValor(objeto, valor) {
        const o = d.objetos.find(q => q.id === objeto);
        if (!yo.esGM && !(o && controla(o))) throw new Error("Esa ficha no es tuya.");
        const ini = d.estado.iniciativa || { lista: [] };
        if (!(ini.lista || []).some(e => e.id === objeto)) throw new Error("Esa ficha no está en el orden de turno.");
        ini.lista = ini.lista.map(e => e.id === objeto ? Object.assign({}, e, { valor: Number(valor) || 0 }) : e);
        d.estado.iniciativa = ini; publicar("estado", d.estado);
      },
      async turno(paso) {
        const ini = d.estado.iniciativa || {}, n = (ini.lista || []).length;
        if (!n) return;
        let t = Math.min(Math.max(ini.turno | 0, 0), n - 1), r = Math.max(ini.ronda | 0, 1);
        if (!yo.esGM) {
          const o = d.objetos.find(q => q.id === ini.lista[t].id);
          if (paso !== 1 || !o || !controla(o)) throw new Error("No es tu turno.");
        }
        if (paso >= 0) { t++; if (t >= n) { t = 0; r++; } } else { t--; if (t < 0) { t = n - 1; r = Math.max(r - 1, 1); } }
        d.estado.iniciativa = Object.assign({}, ini, { turno: t, ronda: r }); publicar("estado", d.estado);
      },
      async vaciarChat() { const ids = d.mensajes.map(m => m.id); d.mensajes = []; ids.forEach(id => publicar("mensajeBorrado", id)); },
      async crearDiario(f) {
        const e = Object.assign({ id: uuid(), tipo: "personaje", nombre: "Nuevo", imagen: "", texto: "", carpeta: "", orden: 0, ver_todos: false, ver: [], controladores: [],
          ficha: null, etiquetas: [], archivado: false, grupo: false, token: null, creado: ahora() }, f);
        d.diario.push(e); publicar("diario", e); return e;
      },
      async actualizarDiario(id, c) { const e = d.diario.find(x => x.id === id); if (e) { Object.assign(e, c); publicar("diario", e); } },
      async borrarDiario(id) { d.diario = d.diario.filter(x => x.id !== id); publicar("diarioBorrado", id); },
      async arte() { leer(); return d.arte.filter(a => (a.autor || GM) === yo.uid); },
      async crearArte(f) { leer(); const a = Object.assign({ id: uuid(), creado: ahora(), autor: yo.uid }, f); d.arte.unshift(a); guardar(); return a; },
      async borrarArte(id) { d.arte = d.arte.filter(a => a.id !== id); guardar(); },
      async actualizarArte(id, c) { const a = d.arte.find(x => x.id === id); if (a) Object.assign(a, c); guardar(); },
      async macros() { leer(); return d.macros.filter(m => m.autor === yo.uid); },
      async guardarMacro(f) {
        if (f.id) { const m = d.macros.find(x => x.id === f.id); if (m) Object.assign(m, f); guardar(); return m; }
        const m = Object.assign({ id: uuid(), autor: yo.uid, en_barra: true, orden: 0 }, f); d.macros.push(m); guardar(); return m;
      },
      async borrarMacro(id) { d.macros = d.macros.filter(m => m.id !== id); guardar(); },
      async tablas() { leer(); return d.tablas.filter(t => yo.esGM || t.ver_todos).sort((a, b) => a.nombre.localeCompare(b.nombre)); },
      async guardarTabla(f) {
        if (!yo.esGM) throw new Error("Solo el DJ hace tablas.");
        if (d.tablas.some(t => t.id !== f.id && t.nombre.trim().toLowerCase() === f.nombre.trim().toLowerCase())) throw new Error("Ya hay una tabla con ese nombre.");
        let t = f.id && d.tablas.find(x => x.id === f.id);
        if (t) Object.assign(t, f); else { t = Object.assign({ id: uuid() }, f); d.tablas.push(t); }
        guardar(); return t;
      },
      async borrarTabla(id) { d.tablas = d.tablas.filter(t => t.id !== id); guardar(); },
      async tirarTabla(id, modo, comoId) {
        const tb = d.tablas.find(t => t.id === id && (yo.esGM || t.ver_todos));
        if (!tb) throw new Error("Esa tabla no existe.");
        const filas = (tb.filas || []).filter(f => String(f.texto || "").trim());
        const peso = f => Math.max(1, Math.min(1000, parseInt(f.peso, 10) || 1));
        const total = filas.reduce((s, f) => s + peso(f), 0);
        if (!total) throw new Error("La tabla está vacía.");
        const r = 1 + Math.floor(Math.random() * total);
        let acc = 0, elegida = filas[0];
        for (const f of filas) { acc += peso(f); elegida = f; if (r <= acc) break; }
        const c = como(comoId);
        const t = { expr: "1t", total: r, partes: [], etiqueta: tb.nombre, tabla: { nombre: tb.nombre, texto: String(elegida.texto).trim().slice(0, 500), de: total } };
        msg({ nombre: c.nombre, avatar: c.avatar, tirada: t, modo: modo || "todos" });
        return modo === "secreta" && !yo.esGM ? { secreta: true } : t;
      },
      async perfil() { return { avatar: perfilLocal().avatar || "", color: perfilLocal().color || "", apodo: perfilLocal().apodo || "" }; },
      async colores() { const c = perfilLocal().color; return c ? [{ uid: yo.uid, color: c }] : []; },
      async guardarPerfil(c) { localStorage.setItem("tbPerfilLocal:" + yo.uid, JSON.stringify(Object.assign(perfilLocal(), c))); },
      async gifs() { try { return JSON.parse(localStorage.getItem("tbGifsLocal:" + yo.uid) || "[]"); } catch (e) { return []; } },
      async agregarGif(g) { const l = await this.gifs(); const n = { id: uuid(), url: g.url, nombre: g.nombre || "" }; l.unshift(n); localStorage.setItem("tbGifsLocal:" + yo.uid, JSON.stringify(l.slice(0, 300))); return n; },
      async borrarGif(id) { const l = (await this.gifs()).filter(x => x.id !== id); localStorage.setItem("tbGifsLocal:" + yo.uid, JSON.stringify(l)); },
      async subirPropio(archivo) { return this.subirImagen(archivo); },
      async subirImagen(archivo) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(archivo); }); },
      async jugadores() { return jugadores.slice(); },
      async fichas() { leer(); return JSON.parse(JSON.stringify(d.fichas)); },
      emitir(evento, x) { if (bc) bc.postMessage({ evento, x }); },
      presencia(extra) { setTimeout(() => ev.lanzar("presencia", [Object.assign({ uid: yo.uid, nombre: yo.nombre, gm: yo.esGM }, extra)]), 0); },
      // En local la ficha completa se arma la primera vez con el modelo de la hoja y se guarda junto al resto
      async fichaCompleta(id) {
        leer();
        const f = d.fichas.find(x => x.id === id);
        if (!f) return null;
        if (!f.data && typeof fichasPersonajeVacio === "function") {
          const p = fichasPersonajeVacio();
          p.identidad.nombre = f.nombre; p.identidad.nivelTotal = f.nivel || 1;
          p.atributos = { fue: 10, des: 14, con: 12, int: 13, sab: 11, car: 15 };
          Object.assign(p.combate, f.combate || {});
          f.data = p; guardar();
        }
        return f.data ? { id: f.id, owner_id: f.owner, data: JSON.parse(JSON.stringify(f.data)), roll20: f.roll20 || null } : null;
      },
      async guardarFichaGrieta(id, data, roll20) { leer(); const f = d.fichas.find(x => x.id === id); if (!f) return; f.data = data; f.roll20 = roll20; f.combate = data.combate; guardar(); },
      async fichasRoll20() {
        leer();
        const fl = d.fichas.find(x => x.roll20);
        if (fl) return [{ id: fl.id, owner: fl.owner, nombre: fl.nombre, velocidad: fl.roll20.velocidad, items: fl.roll20.items || [], combate: fl.combate }];
        return [{ id: "local-ficha", owner: JUG, nombre: "Jugador de prueba", velocidad: 30, combate: { pvActual: 18, pvMax: 24, pvTemp: 0 },
          items: [{ id: "a1", categoria: "Ataques", texto: "Espada larga: +5", cmd: { normal: "/em ataca con la espada larga\nAtaque: [[1d20+5]]\nDaño: [[1d8+3]] cortante", ventaja: "Ataque: [[2d20kh1+5]]\nDaño: [[1d8+3]]", desventaja: "Ataque: [[2d20kl1+5]]\nDaño: [[1d8+3]]" }, favorita: true },
            { id: "s1", categoria: "Habilidades", texto: "Sigilo: +4", cmd: { normal: "Sigilo: [[1d20+4]]", ventaja: "Sigilo: [[2d20kh1+4]]", desventaja: "Sigilo: [[2d20kl1+4]]" } },
            { id: "s2", categoria: "Salvaciones", texto: "Destreza: +4", cmd: { normal: "Salvación de Destreza: [[?{Tipo de tirada|Normal,1d20|Ventaja,2d20kh1|Desventaja,2d20kl1}+4+?{Bonificación adicional|0}]]" } }] }];
      },
      async gastarMunicion() { return 0; },
      async fichaPV(ficha, c) { leer(); const f = d.fichas.find(x => x.id === ficha); if (!f) return; ["actual", "max", "temp"].forEach(k => { if (c[k] != null) f.combate["pv" + k[0].toUpperCase() + k.slice(1)] = c[k]; }); guardar(); },
      async ajustarPropio(objeto, datos) {
        const o = d.objetos.find(q => q.id === objeto);
        if (!o || !(yo.esGM || controla(o))) throw new Error("Esa ficha no es tuya.");
        const limpio = {};
        if ("nombre" in datos) limpio.nombre = String(datos.nombre || "").slice(0, 60);
        if ("verNombre" in datos) limpio.verNombre = !!datos.verNombre;
        if ("barraPos" in datos) limpio.barraPos = datos.barraPos === "debajo" ? "debajo" : "encima";
        if ("barraEstilo" in datos) limpio.barraEstilo = datos.barraEstilo === "compacto" ? "compacto" : "estandar";
        if ("auras" in datos) limpio.auras = (datos.auras || []).slice(0, 2);
        ["voltearH", "voltearV", "sinAjuste"].forEach(k => { if (typeof datos[k] === "boolean") limpio[k] = datos[k]; });
        o.datos = Object.assign({}, o.datos, limpio);
        if ("grupo" in datos) { if (typeof datos.grupo === "string" && datos.grupo) o.datos.grupo = datos.grupo.slice(0, 40); else delete o.datos.grupo; }
        if (typeof datos.ancho === "number") o.ancho = Math.max(10, Math.min(1400, datos.ancho));
        if (typeof datos.alto === "number") o.alto = Math.max(10, Math.min(1400, datos.alto));
        guardar(); publicar("objeto", o);
      },
      async darEstado(objeto, estado, poner, n) {
        const o = d.objetos.find(q => q.id === objeto);
        if (!o) throw new Error("Esa ficha ya no existe.");
        const l = ((o.datos || {}).estados || []).filter(e => e.id !== estado);
        if (poner) l.push(n == null ? { id: estado } : { id: estado, n });
        o.datos = Object.assign({}, o.datos, { estados: l }); guardar(); publicar("objeto", o);
      },
      async fichaMuerte(ficha, exitos, fallos) { leer(); const f = d.fichas.find(x => x.id === ficha); if (!f) return; f.combate.salvMuerte = { exitos: Math.max(0, Math.min(3, exitos | 0)), fallos: Math.max(0, Math.min(3, fallos | 0)) }; guardar(); },
      async canciones() { return []; }
    };
  }

  window.TableroRed = { supabase: redSupabase, local: redLocal };
})();
