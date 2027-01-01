/* Conquista: cargas de asedio de un solo uso y refuerzo diario de la máquina (29-dic-2026).
   Uso: node tools/probar-conquista-cargas.js */
const raiz = require("path").resolve(__dirname, ".."); process.chdir(raiz);
global.window = global;
["data/lugares.js", "js/fractura-datos.js", "js/fractura-saber.js", "js/fractura-soldados.js", "js/fractura-mapa.js", "js/fractura-motor.js", "js/fractura-ia.js", "js/fractura-campana.js", "js/fractura-conquista.js", "js/fractura-asalto-mapa.js", "js/fractura-asalto.js"].forEach(f => require(raiz + "/" + f));
const CQ = window.FracturaConquista, FM = window.FracturaMotor, S = window.FracturaSoldados;
let ok = 0, mal = 0; const t = (c, m) => { if (c) ok++; else { mal++; console.log("FALLA", m); } };
const nuevo = semilla => {
  const mundo = CQ.generarMundo(window.LUGARES, { huecosJugador: 11, semilla: 77 });
  const temp = CQ.crearTemporada(mundo, { inicio: 0, dias: 30 }); temp.semilla = semilla; temp.reloj = 0;
  const j = CQ.entrarJugador(mundo, temp, { id: "yo", nombre: "Prueba", faccion: "okran" }); j.gloria = 200; j.asedio = {};
  return { mundo, temp, j };
};
// 1. Cargas
{
  const { temp, j } = nuevo(5);
  t(CQ.comprarMejora(temp, "yo", "catapulta") === null && CQ.comprarMejora(temp, "yo", "catapulta") === null, "compra dos catapultas");
  t(j.asedio.catapulta === 2 && j.gloria === 200 - 2 * CQ.MEJORAS.catapulta.coste[0], "cuenta 2 y cobra las dos");
  CQ.comprarMejora(temp, "yo", "catapulta");
  t(CQ.razonMejora(temp, "yo", "catapulta") === "Ya tienes 3.", "tope de 3 cargas");
  CQ.comprarMejora(temp, "yo", "escalas");
  const sin = CQ.asedioParaAsalto(temp, "yo", []);
  t(sin.escalas === true && !sin.catapulta && j.asedio.catapulta === 3, "sin elegirla no se lleva ni se gasta");
  const con = CQ.asedioParaAsalto(temp, "yo", ["catapulta", "zapadores"]);
  t(con.catapulta === true && con.escalas === true && !con.zapadores && j.asedio.catapulta === 2, "se lleva una y se gasta una; sin zapadores no hay zapadores");
  t(j.asedio.escalas === true, "las escalas siguen después del asalto");
  j.asedio.infiltrado = true;    // temporada vieja: la carga guardada como true
  t(CQ.nivelMejora(j.asedio, "infiltrado") === 1 && CQ.asedioParaAsalto(temp, "yo", ["infiltrado"]).infiltrado === true && j.asedio.infiltrado === 0, "una carga vieja (true) vale una");
  t(["catapulta", "zapadores", "infiltrado"].every(k => CQ.MEJORAS[k].carga) && ["escalas", "ariete", "mantas", "refuerzosRapidos", "magos"].every(k => !CQ.MEJORAS[k].carga), "qué es carga y qué es permanente");
  // una repetición vieja con asedio { catapulta: true } sigue cargando
  const est = FM.crearAsalto({ semilla: 3, disposicion: "basica", lugar: { id: "x", nombre: "P", tipo: "fortaleza", terreno: "llanura", defensas: CQ.defensasIniciales("fortaleza"), conducta: "muralla" },
    atacante: { nombre: "A", faccion: "okran", soldados: CQ.soldadosMaquina(S, "okran", 6, 2, 1), asedio: { catapulta: true } }, defensor: { nombre: "B", faccion: "seosan", soldados: CQ.soldadosMaquina(S, "seosan", 4, 2, 2) } });
  est.turno = 2; t(FM.aplicar(est, { t: "catapulta" }).ok, "la catapulta de un cfg viejo dispara");
}
// 2. La máquina se refuerza
{
  const { mundo, temp } = nuevo(9);
  const ctx = { jugador: "yo", S, simularAsalto: cfg => { const e = FM.crearAsalto(cfg); window.FracturaAsalto.simular(e, 220); return e; }, guarnicionDe: () => CQ.soldadosMaquina(S, "okran", 6, 2, 3) };
  const tope = id => CQ.REFUERZO_MAQUINA[CQ.lugarDe(mundo, id).tipo];
  const suma = d => Object.values(d.maquina || {}).reduce((a, b) => a + b, 0);
  const deMaquina = () => mundo.lugares.filter(L => temp.lugares[L.id].dueno.tipo === "maquina" && tope(L.id));
  CQ.avanzar(mundo, temp, 15 * 24 * 3600000, ctx);
  const a15 = deMaquina().map(L => suma(temp.lugares[L.id].defensas));
  t(a15.some(n => n > 0), "a mitad de temporada la máquina ya mejoró algo");
  CQ.avanzar(mundo, temp, 60 * 24 * 3600000, ctx);
  t(deMaquina().every(L => suma(temp.lugares[L.id].defensas) <= tope(L.id).tope), "nunca pasa del tope");
  t(mundo.lugares.filter(L => temp.lugares[L.id].dueno.tipo !== "maquina").every(L => !temp.lugares[L.id].defensas.maquina), "lo libre y lo del jugador no recibe mejoras de la máquina");
  const L = deMaquina().find(l => suma(temp.lugares[l.id].defensas) > 0), d = temp.lugares[L.id].defensas, tipo = CQ.lugarDe(mundo, L.id).tipo, base = CQ.defensasIniciales(tipo);
  t(Object.keys(d.maquina).every(k => CQ.nivelMejora(d, k) <= (CQ.MEJORAS[k].max || 1) && !(CQ.MEJORAS[k].pide && !d[CQ.MEJORAS[k].pide])), "respeta máximos y requisitos");
  CQ.aplicarAsalto(mundo, temp, "yo", L.id, true, [], 61 * 24 * 3600000);
  const d2 = temp.lugares[L.id].defensas;
  t(!d2.maquina && ["muralla", "puerta", "torres", "trampas", "foso", "levas"].every(k => CQ.nivelMejora(d2, k) === CQ.nivelMejora(base, k)) && ["arqueros", "rastrillo", "aceite", "puente"].every(k => !d2[k]), "al tomarlo vuelve a sus defensas de partida");
  // Determinista
  const r1 = nuevo(21), r2 = nuevo(21);
  CQ.avanzar(r1.mundo, r1.temp, 20 * 24 * 3600000, {}); CQ.avanzar(r2.mundo, r2.temp, 20 * 24 * 3600000, {});
  const firma = x => JSON.stringify(Object.values(x.temp.lugares).map(l => [l.id, l.dueno, l.defensas]));
  t(firma(r1) === firma(r2), "dos temporadas con la misma semilla se refuerzan igual");
}
console.log(`${ok} bien, ${mal} mal`);
process.exit(mal ? 1 : 0);
