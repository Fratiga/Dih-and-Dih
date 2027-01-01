/* Equilibrio del asedio a lo largo de una temporada de Conquista (29-dic-2026).
   La máquina refuerza sus lugares cada día (CQ.reforzarMaquina) y una parte del asedio son cargas de un solo uso.
   Mide qué % de asaltos gana el jugador contra lugares de la máquina al principio, a mitad y al final de la temporada,
   con distintos equipos de asedio. Uso: node tools/medir-conquista-asedio.js [repeticiones]  (MAPA=basica para el tablero simple) */
const S = require("../js/fractura-soldados.js"), C = require("../js/fractura-campana.js"), FM = require("../js/fractura-motor.js");
const AS = require("../js/fractura-asalto.js"), CQ = require("../js/fractura-conquista.js"), D = require("../js/fractura-datos.js");
const N = +process.argv[2] || 8;
const facs = Object.keys(D.FACCIONES);
const PERM = { escalas: true, ariete: true, mantas: true, refuerzosRapidos: true, magos: true };
const CARGAS = { catapulta: true, zapadores: true, infiltrado: true };
const EQUIPOS = {
  "nada": {},
  "día 2 antes (catapulta+ariete)": { catapulta: true, ariete: true },
  "día 2 ahora (ariete+escalas+catapulta)": { ariete: true, escalas: true, catapulta: true },
  "permanentes": PERM,
  "permanentes + 1 carga (catapulta)": Object.assign({ catapulta: true }, PERM),
  "permanentes + 3 cargas": Object.assign({}, PERM, CARGAS)
};
const DIAS = [1, 15, 29];
// Defensas de la máquina tras d días: el mismo reforzarMaquina de la temporada, con un azar por repetición
function defensasDia(tipo, d, r) {
  const mundo = { lugares: [{ id: "x", tipo }] };
  const temp = { lugares: { x: { id: "x", dueno: { tipo: "maquina", faccion: "okran" }, defensas: CQ.defensasIniciales(tipo) } } };
  for (let dia = 1; dia <= d; dia++) {
    let a = (r * 53 + dia * 24 * 104729) >>> 0 || 1;
    const az = () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; };
    CQ.reforzarMaquina(mundo, temp, "x", az);
  }
  return temp.lugares.x.defensas;
}
const tropas = (f, n, pre, semilla, vict) => {
  const ej = C.crearEjercito(f, "A", semilla), l = Object.values(ej.soldados).filter(s => s.estado === "activo"), o = [];
  for (let i = 0; i < n; i++) { const s = C.clon(l[i % l.length]); s.id = `${pre}${i}`; s.victorias = vict; o.push(s); }
  return o;
};
const filas = {}, mejoras = {};
const t0 = Date.now();
for (const tipo of ["ciudad", "fortaleza", "capital"]) for (const dia of DIAS) {
  const fila = filas[`${tipo} día ${dia}`] = {};
  let nMej = 0;
  for (const nombre of Object.keys(EQUIPOS)) {
    let gana = 0;
    for (let r = 0; r < N; r++) {
      const fa = facs[(r * 3) % facs.length], fb = facs[(r * 5 + 1) % facs.length];
      const def = defensasDia(tipo, dia, r + 1);
      if (nombre === "nada") nMej += Object.values(def.maquina || {}).reduce((a, b) => a + b, 0);
      const est = FM.crearAsalto({ semilla: 11 + r * 7, disposicion: process.env.MAPA === "basica" ? "basica" : undefined,
        lugar: { id: "x", nombre: "Prueba", tipo, terreno: ["llanura", "bosque", "montana"][r % 3], defensas: def, conducta: ["muralla", "salir", "emboscada", "capitan"][r % 4] },
        atacante: { nombre: "A", faccion: fa, soldados: tropas(fa, 8, "a", 100 + r, 8), reserva: tropas(fa, 4, "r", 300 + r, 8), asedio: EQUIPOS[nombre] },
        defensor: { nombre: "B", faccion: fb, soldados: CQ.soldadosMaquina(S, fb, Math.max(3, Math.round(CQ.TIPOS[tipo].guarnicion * 0.8)), 2, 700 + r) } });
      AS.simular(est);
      if (est.ganador === 0) gana++;
    }
    fila[nombre] = `${Math.round(100 * gana / N)}%`;
  }
  mejoras[`${tipo} día ${dia}`] = (nMej / N).toFixed(1);
}
console.log(`% de asaltos que gana el jugador (8 + 4 de refuerzo, ${N} por casilla, ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
console.table(filas);
console.log("Mejoras de la máquina de media:", mejoras);
// La economía: gloria de una provincia inicial y precios
const precio = k => CQ.MEJORAS[k].coste[0];
console.log("Permanentes:", Object.keys(PERM).reduce((a, k) => a + precio(k), 0), "· una carga de cada:", Object.keys(CARGAS).reduce((a, k) => a + precio(k), 0));
