/* Prueba del servidor de Conquista en local (31-dic-2026).
   1) cd servidor-conquista && npx wrangler d1 execute fractura-conquista --local --file=schema.sql
   2) cd servidor-conquista && npx wrangler dev --var DEV:1 --port 8787 --test-scheduled
   3) node tools/probar-servidor-conquista.js [http://localhost:8787]
   Usa tokens de prueba «dev:<id>» (solo valen con DEV=1) y adelanta la hora con X-Desfase-H. */
const raiz = require("path").resolve(__dirname, ".."); global.window = global;
["data/lugares.js", "js/fractura-datos.js", "js/fractura-saber.js", "js/fractura-soldados.js", "js/fractura-mapa.js", "js/fractura-motor.js", "js/fractura-ia.js", "js/fractura-campana.js", "js/fractura-conquista.js", "js/fractura-asalto-mapa.js", "js/fractura-asalto.js"].forEach(f => require(`${raiz}/${f}`));
const FM = window.FracturaMotor, AS = window.FracturaAsalto, CQ = window.FracturaConquista, S = window.FracturaSoldados;
const BASE = process.argv[2] || "http://localhost:8787";
const sufijo = Date.now().toString(36);
const A = `dev:a${sufijo}`, B = `dev:b${sufijo}`, idA = A.slice(4);
let ok = 0, mal = 0; const t = (c, m) => { if (c) ok++; else { mal++; console.log("FALLA", m); } };
let desfase = 0;
async function api(tok, ruta, cuerpo, extra) {
  const r = await fetch(BASE + ruta, { method: cuerpo ? "POST" : "GET", headers: Object.assign({ "Content-Type": "application/json", "X-Desfase-H": String(desfase) }, tok ? { Authorization: `Bearer ${tok}` } : {}, extra || {}), body: cuerpo ? JSON.stringify(cuerpo) : undefined });
  const j = await r.json().catch(() => ({})); j._estado = r.status; j._cab = r.headers; return j;
}
(async () => {
  t((await api(null, "/estado"))._estado === 401, "sin sesión no entra");
  const mal1 = await api(null, "/estado", null, { Origin: "https://otro.example" });
  t(!mal1._cab.get("access-control-allow-origin"), "otro origen sin CORS");
  const bien = await api(A, "/estado", null, { Origin: "https://fratiga.github.io" });
  t(bien._cab.get("access-control-allow-origin") === "https://fratiga.github.io", "la web sí tiene CORS");
  // Sin temporada (base vacía): ni consultar ni el cron la empiezan
  if ((await api(A, "/estado")).sinTemporada) {
    t((await api(null, "/mundo")).sinTemporada, "sin temporada, /mundo no la crea");
    await fetch(`${BASE}/__scheduled?cron=5+*+*+*+*`);
    t((await api(A, "/estado")).sinTemporada, "el cron no empieza una temporada");
    t((await api(A, "/mejora", { k: "catapulta" }))._estado === 404, "sin temporada no se compra nada");
  } else console.log("(ya había temporada: no se prueba el arranque)");
  // Entrar (si no hay temporada en marcha, la empieza el primero que entra)
  let e = await api(A, "/entrar", { faccion: "okran", nombre: "Prueba A" });
  const { mundo } = await api(null, "/mundo");
  t(mundo && mundo.lugares && mundo.lugares.length > 50, "da el mundo");
  t(e.temp && e.temp.jugadores[idA] && e.temp.jugadores[idA].gloria === 20, "A entra con 20 de gloria: " + (e.error || ""));
  e = await api(B, "/entrar", { faccion: "seosan", nombre: "Prueba B" });
  t(!e.error, "B entra");
  t((await api(A, "/entrar", { faccion: "okran", nombre: "Otra vez" })).temp.jugadores[idA].nombre === "Prueba A", "entrar dos veces no cambia nada");
  // Mejora y guarnición
  e = await api(A, "/mejora", { k: "catapulta" });
  t(e.temp.jugadores[idA].asedio.catapulta === 1 && e.temp.jugadores[idA].gloria === 20 - CQ.MEJORAS.catapulta.coste[0], "compra una catapulta");
  t((await api(A, "/mejora", { k: "ariete" })).error === `Hace falta ${CQ.MEJORAS.ariete.coste[0]} de gloria.`, "sin gloria no compra");
  const fort = e.temp.jugadores[idA].fortaleza, sol = CQ.soldadosMaquina(S, "okran", 3, 2, 5).map((s, i) => Object.assign(s, { id: `s${i}` }));
  e = await api(A, "/guarnicion", { lugar: fort, ids: sol.map(s => s.id), soldados: sol });
  t(!e.error && e.temp.lugares[fort].guarnicion.length === 3, "pone guarnición: " + (e.error || ""));
  t((await api(B, "/guarnicion", { lugar: fort, ids: [], soldados: [] })).error === "Ese lugar no es tuyo.", "B no toca lo de A");
  e = await api(A, "/conducta", { lugar: fort, conducta: "salir" });
  t(e.temp.lugares[fort].conducta === "salir", "cambia la conducta");
  // Asalto de A contra un vecino
  const objetivo = CQ.atacables(mundo, e.temp, { jugador: idA }).find(id => !CQ.razonAsaltar(mundo, e.temp, idA, id, Date.now()));
  const emp = await api(A, "/asalto/empezar", { lugar: objetivo, llevar: ["catapulta"] });
  t(emp.asaltoId && emp.asedio.catapulta === true && emp.temp.jugadores[idA].asedio.catapulta === 0 && emp.temp.jugadores[idA].asaltosHoy === 1, "empieza el asalto y gasta la catapulta: " + (emp.error || ""));
  const L = CQ.lugarDe(mundo, objetivo), lt = emp.temp.lugares[objetivo];
  const cfg = { semilla: 99, lugar: { id: L.id, nombre: L.nombre, tipo: L.tipo, terreno: L.terreno, defensas: lt.defensas, conducta: "muralla" },
    atacante: { nombre: "A", faccion: "okran", soldados: CQ.soldadosMaquina(S, "okran", 8, 3, 1), reserva: CQ.soldadosMaquina(S, "okran", 4, 3, 2), asedio: emp.asedio },
    defensor: { nombre: "M", faccion: lt.dueno.faccion || "pelgiria", soldados: CQ.soldadosMaquina(S, lt.dueno.faccion || "pelgiria", 3, 1, 3) } };
  const est = FM.crearAsalto(cfg); AS.simular(est, 220);
  const gano = est.ganador === 0;
  e = await api(A, "/asalto/fin", { asaltoId: emp.asaltoId, gano, rotas: est.asalto.rotas, repeticion: { cfg: est.asalto.cfg, acciones: est.asalto.acciones, razon: est.razon } });
  t(!e.error && (e.temp.lugares[objetivo].dueno.jugador === idA) === gano, `aplica el asalto (${gano ? "tomado" : "fracasa"}): ` + (e.error || ""));
  t(e.temp.registro.some(r => r.jugador === idA && r.k === "asalto"), "queda en el registro de A");
  t((await api(A, "/asalto/fin", { asaltoId: emp.asaltoId, gano: true, rotas: [] })).error === "Ese asalto ya se contó.", "no se cuenta dos veces");
  const reps = await api(A, "/repeticiones");
  t(reps.repeticiones.length === 1 && reps.repeticiones[0].lado === "ataque", "A ve su repetición");
  const rp = await api(A, "/repeticion?id=" + reps.repeticiones[0].id);
  t(rp.cfg && rp.acciones.length === est.asalto.acciones.length, "la repetición trae cfg y acciones");
  const e2 = FM.crearAsalto(rp.cfg); rp.acciones.forEach(a => FM.aplicar(e2, a));
  t(e2.ganador === est.ganador, "la repetición del servidor sale igual");
  t((await api(B, "/repeticion?id=" + reps.repeticiones[0].id))._estado === 404, "B no ve repeticiones ajenas");
  t(!(await api(A, "/repeticion/marca", { id: rp.id, marca: "fija" })).error && (await api(A, "/repeticiones")).repeticiones[0].fija, "fija una repetición");
  await api(A, "/repeticion/marca", { id: rp.id, marca: "oculta" });
  t((await api(A, "/repeticiones")).repeticiones.length === 0, "la oculta desaparece de su lista");
  // Pasan los días (8 h por llamada): avisos, defensas pendientes que calcula el navegador
  let resueltas = 0, conPendiente = 0, gloria0 = e.temp.jugadores[idA].gloria;
  for (desfase = 8; desfase <= 24 * 9; desfase += 8) {
    const v = await api(A, "/estado");
    if (v.error) { t(false, "estado con desfase: " + v.error); break; }
    for (const d of v.defensas) {
      const ed = FM.crearAsalto(d.cfg); AS.simular(ed, 220);
      const r = await api(A, "/defensa", { id: d.id, ganador: ed.ganador, rotas: ed.asalto.rotas, acciones: ed.asalto.acciones, razon: ed.razon });
      if (!r.error && !r.yaResuelta) resueltas++;
    }
    for (const tok of [A, B]) {
      const p = (await api(tok, "/estado")).pendientes;
      if (p.length) { conPendiente++; t(p[0].datos && p[0].datos.cfg && p[0].datos.acciones, "el pendiente trae la repetición"); await api(tok, "/pendientes/hecho", { ids: p.map(x => x.id) }); t((await api(tok, "/estado")).pendientes.length === 0, "pendientes hechos"); }
    }
  }
  const fin = await api(A, "/estado");
  t(fin.temp.reloj >= 24 * 9 - 1, "el reloj llega al día 9: " + fin.temp.reloj);
  t(fin.temp.jugadores[idA].gloria > gloria0, "suma gloria cada día");
  t(fin.temp.lugares && Object.values(fin.temp.lugares).some(l => l.defensas.maquina), "la máquina se refuerza");
  console.log(`defensas calculadas: ${resueltas}, jugadores con pendientes: ${conPendiente}, avisos en el registro: ${fin.temp.registro.filter(r => r.k === "aviso").length}`);
  const cron = await fetch(`${BASE}/__scheduled?cron=5+*+*+*+*`);
  t(cron.ok, "el cron responde");
  console.log(`${ok} bien, ${mal} mal`);
  process.exit(mal ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
