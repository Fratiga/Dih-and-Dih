const raiz = require("path").resolve(__dirname, ".."); process.chdir(raiz);   // node tools/probar-conquista-pagina.js
global.window = global;
["data/lugares.js","js/fractura-datos.js","js/fractura-saber.js","js/fractura-soldados.js","js/fractura-mapa.js","js/fractura-motor.js","js/fractura-ia.js","js/fractura-campana.js","js/fractura-conquista.js","js/fractura-asalto-mapa.js","js/fractura-asalto.js"].forEach(f => { try { require(raiz + "/" + f); } catch (e) { console.log("no carga", f, e.message); } });
const FM = window.FracturaMotor, AS = window.FracturaAsalto, CQ = window.FracturaConquista, S = window.FracturaSoldados, C = window.FracturaCampana;
let ok = 0, mal = 0; const t = (c, m) => { if (c) ok++; else { mal++; console.log("FALLA", m); } };
// 1. Repetición
for (let k = 0; k < 4; k++) {
  const tipo = ["aldea","ciudad","fortaleza","capital"][k];
  const at = CQ.soldadosMaquina(S, "okran", 8, 2, 11 + k), res = CQ.soldadosMaquina(S, "okran", 3, 2, 99 + k), de = CQ.soldadosMaquina(S, "pelgiria", 6, 2, 7 + k);
  const defs = CQ.defensasIniciales(tipo); defs.puente = k % 2 === 1; defs.foso = defs.foso || defs.puente;
  const cfg = { semilla: 1234 + k, lugar: { id: "lugar-" + k, nombre: "L" + k, tipo, terreno: "llanura", defensas: defs, conducta: "muralla" },
    atacante: { nombre: "A", faccion: "okran", soldados: at, reserva: res, asedio: { catapulta: true, escalas: k > 1 } }, defensor: { nombre: "B", faccion: "pelgiria", soldados: de } };
  const est = FM.crearAsalto(cfg); AS.simular(est, 220);
  t(est.ganador !== null, "termina " + tipo);
  const rp = JSON.parse(JSON.stringify({ cfg: est.asalto.cfg, acciones: est.asalto.acciones }));
  const e2 = FM.crearAsalto(rp.cfg); let fallos = 0;
  rp.acciones.forEach(a => { const r = FM.aplicar(e2, a); if (!r.ok) fallos++; });
  t(fallos === 0, `repetición sin errores ${tipo} (${fallos} de ${rp.acciones.length})`);
  const firma = e => JSON.stringify([e.ganador, e.turno, Object.values(e.unidades).map(u => [u.uid, u.x, u.y, u.hp]).sort()]);
  t(firma(e2) === firma(est), "repetición idéntica " + tipo);
  t(rp.cfg.disposicion === "mapa", "usa el diseñador");
}
// 2. Temporada
const mundo = CQ.generarMundo(window.LUGARES, { huecosJugador: 11, semilla: 77 });
const temp = CQ.crearTemporada(mundo, { inicio: 0, dias: 30 }); temp.semilla = 5; temp.reloj = 0;
const j = CQ.entrarJugador(mundo, temp, { id: "yo", nombre: "Prueba", faccion: "okran" }); j.gloria = 20; j.asedio = {};
t(!!j && temp.lugares[j.fortaleza].fortaleza, "entra con fortaleza");
const ej = C.crearEjercito ? C.crearEjercito("okran", { semilla: 3 }) : null;
let defendidas = 0;
const ctx = { jugador: "yo", S, simularAsalto: cfg => { const e = FM.crearAsalto(cfg); AS.simular(e, 220); return e; },
  guarnicionDe: () => CQ.soldadosMaquina(S, "okran", 5, 2, 3), alDefender: () => { defendidas++; } };
const hechos = CQ.avanzar(mundo, temp, 10 * 24 * 3600000, ctx);
t(temp.reloj === 240, "reloj a 240 h: " + temp.reloj);
t(j.gloria > 20, "gana gloria: " + j.gloria);
console.log("hechos", hechos.length, "avisos al jugador", hechos.filter(h => h.k === "aviso").length, "defensas", defendidas, "avisos abiertos", temp.avisos.length);
const lugarMio = j.fortaleza;
t(CQ.comprarMejora(temp, "yo", "foso", lugarMio) === null || temp.lugares[lugarMio].defensas.foso, "compra foso");
t(CQ.razonMejora(temp, "yo", "rastrillo", lugarMio) !== "Ya está al máximo." , "rastrillo comprable o con razón");
const obj = CQ.atacables(mundo, temp, { jugador: "yo" });
t(obj.length > 0, "hay a quién atacar");
console.log("razón asaltar:", CQ.razonAsaltar(mundo, temp, "yo", obj[0], 10 * 24 * 3600000));
CQ.aplicarAsalto(mundo, temp, "yo", obj[0], true, [], 10 * 24 * 3600000);
t(temp.lugares[obj[0]].dueno.jugador === "yo", "toma el lugar");
t(CQ.razonAsaltar(mundo, temp, "yo", obj[0], 0) === "Ya es tuyo.", "razón ya es tuyo");
console.log(`${ok} bien, ${mal} mal`);
