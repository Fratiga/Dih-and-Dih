/* Asaltos máquina contra máquina: quién gana según el tipo de lugar, la conducta y el tamaño de cada fuerza.
   Uso: node tools/probar-fractura-asalto.js [repeticiones] */
const C = require("../js/fractura-campana.js"), FM = require("../js/fractura-motor.js"), AS = require("../js/fractura-asalto.js"), CQ = require("../js/fractura-conquista.js");
const D = require("../js/fractura-datos.js");
const N = +process.argv[2] || 6;
const facs = Object.keys(D.FACCIONES);
const sold = (ej, n) => { const l = Object.values(ej.soldados).filter(s => s.estado === "activo").map(s => C.clon(s)); const out = []; for (let i = 0; i < n; i++) { const s = C.clon(l[i % l.length]); s.id = `${s.id}_${i}`; out.push(s); } return out; };
const tabla = {};
let fallos = 0;
for (const tipo of ["aldea", "ciudad", "fortaleza", "capital"]) for (const cond of ["muralla", "salir", "emboscada", "capitan"]) for (const [na, nb] of [[6, 6], [9, 6], [12, 6]]) {
  let gana = 0, turnos = 0;
  for (let r = 0; r < N; r++) {
    const fa = facs[(r * 3) % facs.length], fb = facs[(r * 5 + 1) % facs.length];
    const ejA = C.crearEjercito(fa, "A", 100 + r), ejB = C.crearEjercito(fb, "B", 200 + r);
    const est = FM.crearAsalto({ semilla: 7 + r, lugar: { id: "x", nombre: "Prueba", tipo, terreno: ["llanura", "bosque", "montana"][r % 3], defensas: CQ.defensasIniciales(tipo), conducta: cond },
      atacante: { nombre: "A", faccion: fa, soldados: sold(ejA, na) }, defensor: { nombre: "B", faccion: fb, soldados: sold(ejB, nb) } });
    try { AS.simular(est); } catch (e) { fallos++; console.log("REVIENTA", tipo, cond, fa, fb, e.message); continue; }
    if (est.ganador === 0) gana++;
    turnos += est.turno;
  }
  tabla[`${tipo}|${cond}|${na}v${nb}`] = { ataque: Math.round(100 * gana / N), turnos: (turnos / N).toFixed(1) };
}
const filas = {};
Object.keys(tabla).forEach(k => { const [t, c, n] = k.split("|"); filas[`${t} ${n}`] = filas[`${t} ${n}`] || {}; filas[`${t} ${n}`][c] = `${tabla[k].ataque}% (${tabla[k].turnos})`; });
console.log("% de asaltos que gana el atacante (turnos de media)");
console.table(filas);
process.exit(fallos ? 1 : 0);
