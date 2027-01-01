/* Una temporada de Conquista simulada con bots (docs/fractura-conquista.md), para medir cuántos asaltos al día aguanta el
   mundo y qué manías salen de pelear en él.
   Uso: node tools/simular-conquista.js [asaltos al día por jugador] [días] [jugadores] [salida.json] */
global.window = globalThis;
const fs = require("fs");
eval(fs.readFileSync(__dirname + "/../data/lugares.js", "utf8"));
eval(fs.readFileSync(__dirname + "/../data/mapa.js", "utf8"));
const MAPA = JSON.parse(fs.readFileSync(__dirname + "/../data/mapa-mundo.json", "utf8"));
const D = require("../js/fractura-datos.js"), S = require("../js/fractura-soldados.js"), C = require("../js/fractura-campana.js");
const FM = require("../js/fractura-motor.js"), AS = require("../js/fractura-asalto.js"), CQ = require("../js/fractura-conquista.js");
const K = +process.argv[2] || 3, DIAS = +process.argv[3] || 30, NJ = +process.argv[4] || 12, SALIDA = process.argv[5];
// El mapa propio de Conquista (fragmentos simétricos), con una provincia de partida por jugador; con «real» se usa el del compendio
const mundo = process.env.MAPA === "real" ? CQ.construirMundo(LUGARES, MAPA_PUNTOS, MAPA) : CQ.generarMundo(LUGARES, { huecosJugador: NJ });
const temp = CQ.crearTemporada(mundo);
const lug = id => mundo.lugares.find(l => l.id === id);
let semilla = 12345;
const azar = () => { semilla = (Math.imul(semilla, 1664525) + 1013904223) >>> 0; return semilla / 4294967296; };
const facs = Object.keys(D.FACCIONES);
// Bots: un ejército de campaña cada uno, con 12 soldados de experiencia variada
const bots = [];
for (let i = 0; i < NJ; i++) {
  const f = facs[i % facs.length];
  const ej = C.crearEjercito(f, `Bot ${i + 1}`, 1000 + i);
  const r = { s: 77 + i };
  while (C.enFila(ej).length < 12) { const s = S.crearSoldado(r, { clase: ["guerrero", "cazador", "paladin", "picaro"][C.enFila(ej).length % 4], cultura: D.FACCIONES[f].cultura, anio: 1 }); ej.soldados[s.id] = s; }
  C.enFila(ej).forEach(s => { s.victorias = Math.floor(azar() * 20); });
  bots.push({ id: `b${i}`, ej, faccion: f });
  CQ.entrarJugador(mundo, temp, { id: `b${i}`, nombre: `Bot ${i + 1}`, faccion: f });
}
const bot = id => bots.find(b => b.id === id);
const herido = new Map();         // soldado -> hora hasta la que está herido
const disponibles = (b, h) => C.enFila(b.ej).filter(s => !((herido.get(s.id) || 0) > h));
// Guarniciones de un bot: la fortaleza con los 6 mejores, el resto con 2 (pueden repetirse soldados en guerras, no en guarniciones)
function guarnecer(b, h) {
  const mios = Object.values(temp.lugares).filter(l => l.dueno.jugador === b.id);
  const libres = disponibles(b, h).sort((a, c) => c.victorias - a.victorias);
  mios.sort((a, c) => (c.fortaleza ? 1 : 0) - (a.fortaleza ? 1 : 0)).forEach(l => {
    const n = l.fortaleza ? 6 : 2;
    l.guarnicion = libres.splice(0, n).map(s => s.id);
  });
}
// Fuerza de la máquina: depende del tipo de lugar y de cuánto tiene su facción
function soldadosMaquina(faccion, n, nivel, seed) {
  const r = { s: seed >>> 0 || 1 }, out = [];
  const cl = ["guerrero", "cazador", "paladin", "picaro", "guerrero", "cazador"];
  for (let i = 0; i < n; i++) { const s = S.crearSoldado(r, { clase: cl[i % cl.length], cultura: D.FACCIONES[faccion || "okran"].cultura, anio: 1 }); s.victorias = nivel * 5 + Math.floor(S.rnd(r) * 5); out.push(s); }
  return out;
}
const stats = { asaltos: 0, ganaAtaque: 0, tomas: 0, porDia: [], muertes: {}, maquinaAtaques: 0, maquinaGana: 0, escudos: 0, eliminados: 0 };
const avisos = [];
function asaltar(h, atq, lugarId) {
  const L = lug(lugarId), lt = temp.lugares[lugarId], d = lt.dueno;
  let defSold, defFac, bDef = null;
  if (d.tipo === "jugador") { bDef = bot(d.jugador); defFac = bDef.faccion; defSold = lt.guarnicion.map(id => bDef.ej.soldados[id]).filter(s => s && s.estado !== "caido" && !((herido.get(s.id) || 0) > h)).map(s => C.clon(s)); }
  else { defFac = d.faccion || facs[(L.id.length * 7) % facs.length]; const T = CQ.TIPOS[L.tipo]; defSold = soldadosMaquina(defFac, Math.max(2, Math.round(T.guarnicion * 0.6)), d.tipo === "maquina" ? 2 : 1, h * 31 + L.id.length); }
  const atqSold = atq.soldados.map(s => C.clon(s));
  const est = FM.crearAsalto({ semilla: (h * 7919 + stats.asaltos) >>> 0 || 1, lugar: { id: L.id, nombre: L.nombre, tipo: L.tipo, terreno: L.terreno, defensas: lt.defensas, conducta: lt.conducta },
    atacante: { nombre: atq.nombre, faccion: atq.faccion, soldados: atqSold }, defensor: { nombre: "Defensa", faccion: defFac, soldados: defSold } });
  AS.simular(est, 120);
  stats.asaltos++;
  const ganaA = est.ganador === 0;
  if (ganaA) stats.ganaAtaque++;
  // la campaña de cada bot
  if (atq.bot) { const r = C.cerrarAsalto(atq.bot.ej, est, 0, "ataque", L.nombre); r.heridos.forEach(s => herido.set(s.id, h + 24)); stats.muertes[atq.bot.id] = (stats.muertes[atq.bot.id] || 0) + r.muertos.length; }
  if (bDef) { const r = C.cerrarAsalto(bDef.ej, est, 1, "defensa", L.nombre); r.heridos.forEach(s => herido.set(s.id, h + 24)); stats.muertes[bDef.id] = (stats.muertes[bDef.id] || 0) + r.muertos.length; }
  // lo roto se queda roto
  lt.defensas.rotas = (lt.defensas.rotas || []).concat(est.asalto.rotas || []);
  if (ganaA) {
    stats.tomas++;
    lt.dueno = atq.bot ? { tipo: "jugador", jugador: atq.bot.id, faccion: atq.faccion } : { tipo: "maquina", faccion: atq.faccion };
    lt.guarnicion = []; lt.escudo = h + 6; lt.fortaleza = false;
  } else if (atq.bot && bDef) { lt.escudo = h + 12; stats.escudos++; }
  return ganaA;
}
for (let h = 0; h < DIAS * 24; h += 6) {
  const dia = Math.floor(h / 24);
  if (h % 24 === 0) {
    stats.porDia[dia] = { asaltos: 0, tomas: 0 };
    bots.forEach(b => {
      temp.jugadores[b.id].asaltosHoy = 0;
      // un recluta al día (lo que trae el Cuartel) y se repara un tramo roto en cada lugar suyo
      const r = { s: 999 + h + b.id.length }; const s = S.crearSoldado(r, { clase: "guerrero", cultura: D.FACCIONES[b.faccion].cultura, anio: 1 }); b.ej.soldados[s.id] = s;
      Object.values(temp.lugares).filter(l => l.dueno.jugador === b.id).forEach(l => { if ((l.defensas.rotas || []).length) l.defensas.rotas.shift(); });
    });
    Object.values(temp.lugares).filter(l => l.dueno.tipo !== "jugador").forEach(l => { if ((l.defensas.rotas || []).length) l.defensas.rotas.shift(); });
  }
  bots.forEach(b => guarnecer(b, h));
  // Los bots atacan: el vecino más flojo que no tenga escudo, si tienen al menos 4 soldados libres
  bots.slice().sort(() => azar() - 0.5).forEach(b => {
    const jb = temp.jugadores[b.id];
    if (jb.asaltosHoy >= K) return;
    if (!Object.values(temp.lugares).some(l => l.dueno.jugador === b.id)) return;
    const libres = disponibles(b, h).sort((a, c) => c.victorias - a.victorias);
    if (libres.length < 4) return;
    const obj = CQ.atacables(mundo, temp, { jugador: b.id }).filter(id => !(temp.lugares[id].escudo > h) && !(temp.lugares[id].protegido > h))
      .map(id => ({ id, peso: CQ.TIPOS[lug(id).tipo].guarnicion + (temp.lugares[id].dueno.tipo === "jugador" ? temp.lugares[id].guarnicion.length : 0) - (temp.lugares[id].defensas.rotas || []).length * 0.5 - CQ.TIPOS[lug(id).tipo].valor * 0.3 }))
      .sort((a, c) => a.peso - c.peso)[0];
    if (!obj) return;
    jb.asaltosHoy++;
    const toma = asaltar(h, { nombre: b.id, faccion: b.faccion, soldados: libres.slice(0, 10), bot: b }, obj.id);
    stats.porDia[dia].asaltos++; if (toma) stats.porDia[dia].tomas++;
  });
  // La máquina: cada facción anuncia un ataque contra un vecino (con 6 h de aviso) y resuelve los que llegan
  avisos.filter(a => a.llega <= h).forEach(a => {
    avisos.splice(avisos.indexOf(a), 1);
    if (temp.lugares[a.lugar].dueno.faccion === a.faccion) return;
    stats.maquinaAtaques++;
    const toma = asaltar(h, { nombre: `Máquina de ${a.faccion}`, faccion: a.faccion, soldados: soldadosMaquina(a.faccion, a.n, a.nivel, h + a.lugar.length) }, a.lugar);
    if (toma) stats.maquinaGana++;
  });
  if (h % 12 === 0) facs.forEach(f => {
    const obj = CQ.atacables(mundo, temp, { faccion: f }).filter(id => !(temp.lugares[id].protegido > h));
    if (!obj.length || azar() > 0.5) return;
    const id = obj[Math.floor(azar() * obj.length)];
    const nivel = 1 + Math.floor(azar() * 3);
    avisos.push({ faccion: f, lugar: id, llega: h + 6, nivel, n: 4 + nivel * 2 });
  });
}
// Resultados
const dueno = {}; Object.values(temp.lugares).forEach(l => { const k = l.dueno.jugador || (l.dueno.faccion ? `máquina ${l.dueno.faccion}` : "libre"); dueno[k] = (dueno[k] || 0) + 1; });
const porBot = bots.map(b => ({ id: b.id, faccion: b.faccion, lugares: dueno[b.id] || 0, vivos: C.enFila(b.ej).length, muertos: stats.muertes[b.id] || 0 }));
const usos = {};
bots.forEach(b => C.todos(b.ej).forEach(s => { Object.keys(s.uso || {}).forEach(k => { (usos[k] = usos[k] || []).push(s.uso[k]); }); }));
const pct = (a, p) => { const o = a.slice().sort((x, y) => x - y); return o[Math.min(o.length - 1, Math.floor(o.length * p))]; };
const resumenUsos = {}; Object.keys(usos).forEach(k => { resumenUsos[k] = { n: usos[k].length, p50: pct(usos[k], 0.5), p80: pct(usos[k], 0.8), p95: pct(usos[k], 0.95), max: Math.max(...usos[k]) }; });
const salida = { K, DIAS, NJ, asaltos: stats.asaltos, ganaAtaque: Math.round(100 * stats.ganaAtaque / Math.max(1, stats.asaltos)), tomas: stats.tomas, maquina: { ataques: stats.maquinaAtaques, gana: stats.maquinaGana }, escudos: stats.escudos,
  tomasPorDia: (stats.tomas / DIAS).toFixed(1), porBot, eliminados: porBot.filter(b => !b.lugares).length, mediaMuertosBot: (porBot.reduce((a, b) => a + b.muertos, 0) / NJ).toFixed(1), usos: resumenUsos,
  maquinaLugares: Object.fromEntries(Object.entries(dueno).filter(([k]) => k.startsWith("máquina"))), libres: dueno.libre || 0 };
console.log(JSON.stringify(salida, null, 1));
if (SALIDA) fs.writeFileSync(SALIDA, JSON.stringify(salida, null, 1));
