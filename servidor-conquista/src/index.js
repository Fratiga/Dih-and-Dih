/* =============================================================================
   SERVIDOR DE CONQUISTA (La Fractura). Cloudflare Worker + D1 (31-dic-2026).
   Guarda la temporada compartida y aplica lo que hacen los jugadores con las mismas reglas que el navegador
   (js/fractura-conquista.js). Los asaltos NO se calculan aquí (el plan gratuito da ~10 ms de CPU por petición):
   - el asalto de un jugador se juega en su navegador y aquí llega el resultado;
   - un ataque de la máquina contra un jugador queda pendiente (tabla defensas) y lo calcula el navegador de
     cualquier jugador; es determinista, así que da lo mismo quién lo calcule.
   Quién eres: el token de la sesión de Supabase de la web (ES256, se comprueba con las claves públicas del proyecto).
============================================================================= */
import "./ventana.js";
import "../../data/lugares.js";
import CQ from "../../js/fractura-conquista.js";
import S from "../../js/fractura-soldados.js";
import D from "../../js/fractura-datos.js";

const HUECOS = 11, DIAS = 30, PASO_MAX_H = 8, MAX_CUERPO = 400000, REP_DIAS = 30, MAX_FIJAS = 3;
const CONDUCTAS = ["muralla", "salir", "emboscada", "capitan"];
const { FACCIONES } = D;
// La hora del servidor. En local (DEV) una prueba puede adelantarla con la cabecera X-Desfase-H para ver pasar días
let desfase = 0;
const ahora = () => Date.now() + desfase;

/* --- Respuestas y CORS --- */
function origenPermitido(origen, env) {
  if (!origen) return null;
  if ((env.ORIGENES || "").split(",").map(s => s.trim()).includes(origen)) return origen;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origen)) return origen;
  return null;
}
function cabeceras(req, env, extra) {
  const o = origenPermitido(req.headers.get("Origin"), env);
  return Object.assign({ "Content-Type": "application/json; charset=utf-8", Vary: "Origin" },
    o ? { "Access-Control-Allow-Origin": o, "Access-Control-Allow-Headers": "Authorization, Content-Type, X-Desfase-H", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Max-Age": "86400" } : {}, extra || {});
}
const responder = (req, env, datos, estado, extra) => new Response(JSON.stringify(datos), { status: estado || 200, headers: cabeceras(req, env, extra) });
class Fallo extends Error { constructor(texto, estado) { super(texto); this.estado = estado || 400; } }

/* --- Quién llama: token de Supabase (ES256) --- */
let jwks = null, jwksT = 0;
const clavesImportadas = {};
const b64u = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=")), c => c.charCodeAt(0));
const texto = b => new TextDecoder().decode(b);
async function claveDe(kid, env) {
  if (clavesImportadas[kid]) return clavesImportadas[kid];
  if (!jwks || ahora() - jwksT > 3600e3 || !jwks.some(k => k.kid === kid)) {
    const r = await fetch(`${env.SUPABASE_URL}/auth/v1/.well-known/jwks.json`);
    jwks = (await r.json()).keys || []; jwksT = ahora();
  }
  const k = jwks.find(x => x.kid === kid && x.alg === "ES256");
  if (!k) return null;
  clavesImportadas[kid] = await crypto.subtle.importKey("jwk", { kty: k.kty, crv: k.crv, x: k.x, y: k.y }, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
  return clavesImportadas[kid];
}
async function usuario(req, env) {
  const t = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!t) throw new Fallo("Hace falta iniciar sesión.", 401);
  if (env.DEV === "1" && t.startsWith("dev:")) return { id: t.slice(4) };         // solo en local (wrangler dev --var DEV:1)
  const [h, p, f] = t.split(".");
  try {
    const cab = JSON.parse(texto(b64u(h)));
    if (cab.alg !== "ES256") throw 0;
    const clave = await claveDe(cab.kid, env);
    if (!clave || !(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, clave, b64u(f), new TextEncoder().encode(`${h}.${p}`)))) throw 0;
    const c = JSON.parse(texto(b64u(p)));
    if (!c.sub || c.role !== "authenticated" || c.iss !== `${env.SUPABASE_URL}/auth/v1` || (c.exp || 0) * 1000 < ahora()) throw 0;
    return { id: c.sub };
  } catch (e) { throw new Fallo("La sesión no vale. Vuelve a iniciarla.", 401); }
}

/* --- La temporada en D1 --- */
const mundos = {};                 // id de temporada -> mundo ya leído (no cambia en toda la temporada)
async function crearTemporadaNueva(env) {
  const semilla = (crypto.getRandomValues(new Uint32Array(1))[0] & 0x7fffffff) | 1;
  const mundo = CQ.generarMundo(globalThis.LUGARES || [], { huecosJugador: HUECOS, semilla });
  const id = `t${ahora().toString(36)}`;
  const temp = CQ.crearTemporada(mundo, { id, inicio: ahora(), dias: DIAS });
  temp.semillaMundo = semilla; temp.semilla = semilla ^ 0x5bd1e995; temp.reloj = 0; temp.registro = [];
  await env.DB.batch([
    env.DB.prepare("UPDATE temporadas SET activa = 0 WHERE activa = 1"),
    env.DB.prepare("INSERT INTO temporadas (id, estado, mundo, version, creada, activa) VALUES (?, ?, ?, 0, ?, 1)").bind(id, JSON.stringify(temp), JSON.stringify(mundo), ahora())
  ]);
  mundos[id] = mundo;
}
// Sin temporada (o si la última acabó hace más de un día) devuelve null; solo /entrar (crear) empieza una nueva,
// así el reloj de 30 días arranca cuando entra el primer jugador y no con una consulta o con el cron.
async function cargar(env, crear) {
  let fila = await env.DB.prepare("SELECT id, estado, version FROM temporadas WHERE activa = 1 ORDER BY creada DESC LIMIT 1").first();
  const vieja = fila && (() => { const t = JSON.parse(fila.estado); return ahora() > t.inicio + (t.dias + 1) * 864e5; })();
  if (!fila || vieja) {
    if (!crear) return null;
    await crearTemporadaNueva(env);
    fila = await env.DB.prepare("SELECT id, estado, version FROM temporadas WHERE activa = 1 ORDER BY creada DESC LIMIT 1").first();
  }
  if (!mundos[fila.id]) mundos[fila.id] = JSON.parse((await env.DB.prepare("SELECT mundo FROM temporadas WHERE id = ?").bind(fila.id).first()).mundo);
  return { id: fila.id, version: fila.version, temp: JSON.parse(fila.estado), mundo: mundos[fila.id] };
}
const registrar = (temp, jugador, k, txt, gano) => { temp.registro = (temp.registro || []).concat([{ jugador, hora: temp.reloj || 0, k, texto: txt, gano }]).slice(-150); };
const nombreLugar = (T, id) => (CQ.lugarDe(T.mundo, id) || {}).nombre || id;

/* Pone el reloj al día (hasta PASO_MAX_H horas por llamada; el cron de cada hora hace el resto).
   Los ataques que llegan a un jugador quedan en la tabla defensas con la guarnición que tenía en ese momento. */
async function alDia(env, T, extra) {
  const antes = T.temp.reloj || 0, fin = T.temp.inicio + T.temp.dias * 864e5;
  const hasta = Math.min(ahora(), fin, T.temp.inicio + (antes + PASO_MAX_H) * 3600e3);
  const hechos = CQ.avanzar(T.mundo, T.temp, hasta, { S, diferirDefensas: true, guarnicionDe: () => [] });
  for (const h of hechos) {
    if (h.k === "aviso" && T.temp.lugares[h.aviso.lugar].dueno.jugador) registrar(T.temp, T.temp.lugares[h.aviso.lugar].dueno.jugador, "aviso", `${FACCIONES[h.aviso.faccion].corto} viene a por ${nombreLugar(T, h.aviso.lugar)}.`);
    if (h.k === "defensaPendiente") {
      const g = await env.DB.prepare("SELECT soldados FROM guarniciones WHERE temporada = ? AND lugar = ? AND jugador = ?").bind(T.id, h.lugar, h.jugador).first();
      const ids = new Set(T.temp.lugares[h.lugar].guarnicion || []);
      h.cfg.defensor.soldados = g ? JSON.parse(g.soldados).filter(s => ids.has(s.id)) : [];
      extra.push(env.DB.prepare("INSERT OR REPLACE INTO defensas (id, temporada, lugar, jugador, cfg, creada) VALUES (?, ?, ?, ?, ?, ?)").bind(`${T.id}:${h.aviso.id}`, T.id, h.lugar, h.jugador, JSON.stringify(h.cfg), ahora()));
    }
  }
  if (ahora() >= fin) T.temp.terminada = true;
  return (T.temp.reloj || 0) !== antes;
}

/* Cambia la temporada: carga, aplica fn y guarda solo si nadie la cambió entretanto (si no, vuelve a intentarlo).
   fn(T, extra) puede añadir sentencias a extra (se ejecutan después de guardar) y devolver { sinCambios: true }. */
async function mutar(env, fn, crear) {
  for (let intento = 0; intento < 5; intento++) {
    const T = await cargar(env, crear), extra = [];
    if (!T) throw new Fallo("No hay ninguna temporada en marcha.", 404);
    const cambio = await alDia(env, T, extra);
    const r = (await fn(T, extra)) || {};
    if (r.sinCambios && !cambio && !extra.length) return Object.assign({ T }, r);
    const u = await env.DB.prepare("UPDATE temporadas SET estado = ?, version = version + 1 WHERE id = ? AND version = ?").bind(JSON.stringify(T.temp), T.id, T.version).run();
    if (u.meta.changes === 1) { if (extra.length) await env.DB.batch(extra); return Object.assign({ T }, r); }
  }
  throw new Fallo("Hay mucha gente tocando la temporada a la vez. Prueba otra vez.", 409);
}
const exigir = razon => { if (razon) throw new Fallo(razon); };
const jugadorDe = (T, u) => { const j = T.temp.jugadores[u.id]; if (!j) throw new Fallo("No estás en esta temporada."); return j; };

/* Lo que ve un jugador: la temporada, las defensas por calcular (de todos) y lo que le toca aplicar a su ejército */
async function vista(env, T, u) {
  const defensas = (await env.DB.prepare("SELECT id, lugar, jugador, cfg FROM defensas WHERE temporada = ? ORDER BY creada LIMIT 6").bind(T.id).all()).results
    .map(d => ({ id: d.id, aviso: d.id.split(":").slice(1).join(":"), lugar: d.lugar, jugador: d.jugador, cfg: JSON.parse(d.cfg) }));
  const pendientes = (await env.DB.prepare("SELECT p.id, p.rep, r.nombre, r.lugar, r.datos FROM pendientes p JOIN repeticiones r ON r.id = p.rep WHERE p.jugador = ? ORDER BY p.id LIMIT 10").bind(u.id).all()).results
    .map(p => ({ id: p.id, rep: p.rep, nombre: p.nombre, lugar: p.lugar, datos: JSON.parse(p.datos) }));
  return { temporada: T.id, ahora: ahora(), temp: T.temp, defensas, pendientes };
}
function guardarRepeticion(env, extra, T, rp) {
  const datos = JSON.stringify({ cfg: rp.cfg, acciones: rp.acciones || [], razon: rp.razon || "" });
  if (datos.length > MAX_CUERPO) throw new Fallo("La repetición es demasiado grande.");
  extra.push(env.DB.prepare("INSERT OR REPLACE INTO repeticiones (id, temporada, atacante, defensor, lugar, nombre, gana_atacante, fecha, datos) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(rp.id, T.id, rp.atacante || null, rp.defensor || null, rp.lugar, rp.nombre, rp.ganaAtacante ? 1 : 0, ahora(), datos));
  if (rp.defensor) extra.push(env.DB.prepare("INSERT INTO pendientes (temporada, jugador, rep, creada) VALUES (?, ?, ?, ?)").bind(T.id, rp.defensor, rp.id, ahora()));
}
const nuevoId = p => `${p}${ahora().toString(36)}${crypto.getRandomValues(new Uint32Array(1))[0].toString(36)}`;

/* --- Rutas --- */
const RUTAS = {
  "GET /estado": async (env, u) => {
    if (!(await cargar(env))) return { sinTemporada: true, ahora: ahora() };
    const { T } = await mutar(env, () => ({ sinCambios: true }));
    return vista(env, T, u);
  },
  "GET /mundo": async env => { const T = await cargar(env); return T ? { temporada: T.id, mundo: T.mundo } : { sinTemporada: true }; },

  "POST /entrar": async (env, u, b) => {
    if (!FACCIONES[b.faccion]) throw new Fallo("Esa facción no existe.");
    const nombre = String(b.nombre || "").slice(0, 60).trim() || "Sin nombre";
    const { T } = await mutar(env, T => {
      if (T.temp.jugadores[u.id]) return { sinCambios: true };
      const j = CQ.entrarJugador(T.mundo, T.temp, { id: u.id, nombre, faccion: b.faccion });
      if (!j) throw new Fallo("La temporada está llena.");
      j.gloria = 20; j.asedio = {};
      registrar(T.temp, u.id, "entrar", "Entras en la temporada.");
    }, true);
    return vista(env, T, u);
  },

  "POST /mejora": async (env, u, b) => {
    const { T } = await mutar(env, T => { jugadorDe(T, u); exigir(CQ.comprarMejora(T.temp, u.id, String(b.k), b.lugar || null)); });
    return vista(env, T, u);
  },

  "POST /conducta": async (env, u, b) => {
    if (!CONDUCTAS.includes(b.conducta)) throw new Fallo("Esa conducta no existe.");
    const { T } = await mutar(env, T => { const lt = T.temp.lugares[b.lugar]; if (!lt || lt.dueno.jugador !== u.id) throw new Fallo("Ese lugar no es tuyo."); lt.conducta = b.conducta; });
    return vista(env, T, u);
  },

  // ids: los soldados que defienden el lugar; soldados: sus copias (lo que hace falta para jugar el asalto)
  "POST /guarnicion": async (env, u, b) => {
    const ids = Array.isArray(b.ids) ? b.ids.map(String).slice(0, 20) : [];
    const copias = (Array.isArray(b.soldados) ? b.soldados : []).filter(s => s && ids.includes(String(s.id)));
    if (JSON.stringify(copias).length > 120000) throw new Fallo("Demasiados datos de soldados.");
    const { T } = await mutar(env, async (T, extra) => {
      jugadorDe(T, u);
      exigir(CQ.ponerGuarnicion(T.mundo, T.temp, u.id, b.lugar, ids));
      const lt = T.temp.lugares[b.lugar];
      extra.push(env.DB.prepare("INSERT OR REPLACE INTO guarniciones (temporada, lugar, jugador, soldados) VALUES (?, ?, ?, ?)").bind(T.id, b.lugar, u.id, JSON.stringify(copias.filter(s => lt.guarnicion.includes(String(s.id))))));
      // los que se movieron de otro lugar dejan de estar allí
      const otros = (await env.DB.prepare("SELECT lugar, soldados FROM guarniciones WHERE temporada = ? AND jugador = ? AND lugar != ?").bind(T.id, u.id, b.lugar).all()).results;
      otros.forEach(o => {
        const quedan = new Set((T.temp.lugares[o.lugar] && T.temp.lugares[o.lugar].dueno.jugador === u.id ? T.temp.lugares[o.lugar].guarnicion : []) || []);
        const l = JSON.parse(o.soldados), f = l.filter(s => quedan.has(String(s.id)));
        if (f.length !== l.length) extra.push(env.DB.prepare("UPDATE guarniciones SET soldados = ? WHERE temporada = ? AND lugar = ?").bind(JSON.stringify(f), T.id, o.lugar));
      });
    });
    return vista(env, T, u);
  },

  // Antes de salir: se comprueba que se puede, se cuenta el asalto y se gastan las cargas elegidas
  "POST /asalto/empezar": async (env, u, b) => {
    let salida = null;
    const { T } = await mutar(env, async T => {
      const j = jugadorDe(T, u), lt = T.temp.lugares[b.lugar];
      exigir(CQ.razonAsaltar(T.mundo, T.temp, u.id, b.lugar, ahora()));
      j.asaltosHoy = (j.asaltosHoy || 0) + 1;
      const asedio = CQ.asedioParaAsalto(T.temp, u.id, Array.isArray(b.llevar) ? b.llevar.map(String) : []);
      j.asaltoEnCurso = { id: nuevoId("a"), lugar: b.lugar, hora: T.temp.reloj };
      let defensor = null;
      if (lt.dueno.tipo === "jugador") {
        const g = await env.DB.prepare("SELECT soldados FROM guarniciones WHERE temporada = ? AND lugar = ?").bind(T.id, b.lugar).first();
        const ids = new Set(lt.guarnicion || []), rival = T.temp.jugadores[lt.dueno.jugador];
        defensor = { nombre: rival ? rival.nombre : "Otro jugador", faccion: lt.dueno.faccion, soldados: g ? JSON.parse(g.soldados).filter(s => ids.has(String(s.id))) : [] };
      }
      salida = { asaltoId: j.asaltoEnCurso.id, asedio, defensor };
    });
    return Object.assign(await vista(env, T, u), salida);
  },

  "POST /asalto/fin": async (env, u, b) => {
    const { T } = await mutar(env, async (T, extra) => {
      const j = jugadorDe(T, u), en = j.asaltoEnCurso;
      if (!en || en.id !== b.asaltoId) throw new Fallo("Ese asalto ya se contó.");
      delete j.asaltoEnCurso;
      const lt = T.temp.lugares[en.lugar], antes = lt.dueno, gano = !!b.gano, nombre = nombreLugar(T, en.lugar);
      CQ.aplicarAsalto(T.mundo, T.temp, u.id, en.lugar, gano, Array.isArray(b.rotas) ? b.rotas.slice(0, 80) : [], ahora());
      const rival = antes.tipo === "jugador" ? antes.jugador : null;
      if (b.repeticion && b.repeticion.cfg) guardarRepeticion(env, extra, T, { id: nuevoId("r"), atacante: u.id, defensor: rival, lugar: en.lugar, nombre, ganaAtacante: gano, cfg: b.repeticion.cfg, acciones: b.repeticion.acciones, razon: b.repeticion.razon });
      registrar(T.temp, u.id, "asalto", `${gano ? "Tomas" : "Fracasas en"} ${nombre}.`, gano);
      if (rival) {
        registrar(T.temp, rival, "defensa", `${gano ? "Pierdes" : "Aguantas"} ${nombre} ante ${j.nombre}.`, !gano);
        if (gano) extra.push(env.DB.prepare("DELETE FROM guarniciones WHERE temporada = ? AND lugar = ?").bind(T.id, en.lugar));
      }
    });
    return vista(env, T, u);
  },

  // El resultado de un ataque de la máquina contra un jugador (lo calculó el navegador de quien llama)
  "POST /defensa": async (env, u, b) => {
    const fila = await env.DB.prepare("DELETE FROM defensas WHERE id = ? RETURNING id, lugar, jugador, cfg").bind(String(b.id)).first();
    if (!fila) { const T = await cargar(env); if (!T) throw new Fallo("No hay ninguna temporada en marcha.", 404); return Object.assign(await vista(env, T, u), { yaResuelta: true }); }
    const ganador = b.ganador === 0 ? 0 : 1, aviso = fila.id.split(":").slice(1).join(":");
    const { T } = await mutar(env, async (T, extra) => {
      CQ.resolverDefensa(T.mundo, T.temp, aviso, ganador, Array.isArray(b.rotas) ? b.rotas.slice(0, 80) : [], ahora());
      const cfg = JSON.parse(fila.cfg), nombre = nombreLugar(T, fila.lugar);
      if (b.acciones) guardarRepeticion(env, extra, T, { id: nuevoId("r"), atacante: null, defensor: fila.jugador, lugar: fila.lugar, nombre, ganaAtacante: ganador === 0, cfg, acciones: b.acciones, razon: b.razon });
      registrar(T.temp, fila.jugador, "defensa", `${ganador === 0 ? "Pierdes" : "Aguantas"} ${nombre} ante ${FACCIONES[cfg.atacante.faccion].corto}.`, ganador !== 0);
      if (ganador === 0) extra.push(env.DB.prepare("DELETE FROM guarniciones WHERE temporada = ? AND lugar = ?").bind(T.id, fila.lugar));
    });
    return vista(env, T, u);
  },

  "POST /pendientes/hecho": async (env, u, b) => {
    const ids = (Array.isArray(b.ids) ? b.ids : []).map(Number).filter(Number.isFinite).slice(0, 20);
    if (ids.length) await env.DB.prepare(`DELETE FROM pendientes WHERE jugador = ? AND id IN (${ids.map(() => "?").join(",")})`).bind(u.id, ...ids).run();
    return { ok: true };
  },

  "GET /repeticiones": async (env, u) => {
    const filas = (await env.DB.prepare(`SELECT r.id, r.atacante, r.defensor, r.lugar, r.nombre, r.gana_atacante, r.fecha, m.marca FROM repeticiones r
      LEFT JOIN marcas m ON m.rep = r.id AND m.jugador = ? WHERE (r.atacante = ? OR r.defensor = ?) ORDER BY r.fecha DESC LIMIT 40`).bind(u.id, u.id, u.id).all()).results;
    return { repeticiones: filas.filter(f => f.marca !== "oculta").map(f => ({ id: f.id, lado: f.atacante === u.id ? "ataque" : "defensa", lugar: f.lugar, nombre: f.nombre, gano: f.atacante === u.id ? !!f.gana_atacante : !f.gana_atacante, fecha: f.fecha, fija: f.marca === "fija" })) };
  },
  "GET /repeticion": async (env, u, b, url) => {
    const f = await env.DB.prepare("SELECT * FROM repeticiones WHERE id = ? AND (atacante = ? OR defensor = ?)").bind(url.searchParams.get("id"), u.id, u.id).first();
    if (!f) throw new Fallo("Esa repetición no existe.", 404);
    return Object.assign({ id: f.id, lado: f.atacante === u.id ? "ataque" : "defensa", lugar: f.lugar, nombre: f.nombre, gano: f.atacante === u.id ? !!f.gana_atacante : !f.gana_atacante, fecha: f.fecha }, JSON.parse(f.datos));
  },
  "POST /repeticion/marca": async (env, u, b) => {
    const id = String(b.id || ""), marca = b.marca === "fija" || b.marca === "oculta" ? b.marca : null;
    if (marca === "fija") {
      const n = (await env.DB.prepare("SELECT COUNT(*) AS n FROM marcas WHERE jugador = ? AND marca = 'fija' AND rep != ?").bind(u.id, id).first()).n;
      if (n >= MAX_FIJAS) throw new Fallo(`Solo se pueden fijar ${MAX_FIJAS}.`);
    }
    if (marca) await env.DB.prepare("INSERT OR REPLACE INTO marcas (jugador, rep, marca) VALUES (?, ?, ?)").bind(u.id, id, marca).run();
    else await env.DB.prepare("DELETE FROM marcas WHERE jugador = ? AND rep = ?").bind(u.id, id).run();
    return { ok: true };
  }
};

export default {
  async fetch(req, env) {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cabeceras(req, env) });
    desfase = env.DEV === "1" ? (+req.headers.get("X-Desfase-H") || 0) * 3600e3 : 0;
    const url = new URL(req.url), ruta = RUTAS[`${req.method} ${url.pathname.replace(/\/+$/, "") || "/"}`];
    if (!ruta) return responder(req, env, { error: "No existe." }, 404);
    try {
      let cuerpo = {};
      if (req.method === "POST") {
        const t = await req.text();
        if (t.length > MAX_CUERPO) throw new Fallo("Demasiados datos.", 413);
        try { cuerpo = t ? JSON.parse(t) : {}; } catch (e) { throw new Fallo("Datos mal formados."); }
      }
      const u = url.pathname === "/mundo" ? null : await usuario(req, env);
      return responder(req, env, await ruta(env, u, cuerpo, url), 200, url.pathname === "/mundo" ? { "Cache-Control": "public, max-age=3600" } : null);
    } catch (e) {
      if (e instanceof Fallo) return responder(req, env, { error: e.message }, e.estado);
      console.error(e);
      return responder(req, env, { error: "Algo falló en el servidor." }, 500);
    }
  },
  // Cada hora: la temporada al día aunque nadie entre, y limpieza de repeticiones viejas
  async scheduled(ev, env, ctx) {
    if (await cargar(env)) await mutar(env, () => ({ sinCambios: true }));
    ctx.waitUntil(env.DB.prepare("DELETE FROM repeticiones WHERE fecha < ? AND id NOT IN (SELECT rep FROM marcas WHERE marca = 'fija') AND id NOT IN (SELECT rep FROM pendientes)").bind(ahora() - REP_DIAS * 864e5).run());
  }
};
