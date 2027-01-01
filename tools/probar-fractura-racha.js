/* La racha de La Fractura (29-dic-2026): cuatro bajas seguidas encienden el fuego de la tropa en el tablero;
   se apaga a los tres turnos sin atacar. Solo se ve, no cambia nada del combate.
   Uso: node tools/probar-fractura-racha.js */
const D = require("../js/fractura-datos.js");
const FM = require("../js/fractura-motor.js");
const IA = require("../js/fractura-ia.js");
let fallos = 0, hechas = 0;
const ok = (c, m) => { hechas++; if (!c) { fallos++; console.log("  FALLO:", m); } };
const est = FM.crearGuerra({ semilla: 11, tipo: "reinos", forma: "sierras", dificultad: "normal", anio: 1, tamano: "normal", mapaPara: 2,
  jugadores: ["caballeros-del-reino", "okran"].map((f, i) => ({ nombre: f, faccion: f, humano: false, nivelIA: "normal" })) });
const u = Object.values(est.unidades).find(w => w.dueno === 0 && !w.lider);
ok(!FM.enRacha(u), "una tropa nueva empieza en racha");
// Las bajas suben la racha (se simulan con matar, como hace el motor al rematar)
for (let k = 0; k < 4; k++) {
  const v = Object.values(est.unidades).find(w => w.dueno === 1 && !w.lider) || FM.nuevaUnidad(est, 1, "guerrero", u.x + 1, u.y);
  FM.matar(est, v, u);
}
ok((u.rachaN || 0) === 4 && FM.enRacha(u), `tras cuatro bajas no está en racha (${u.rachaN})`);
ok(u.rachaT === est.turno, "la racha no apunta el turno del último ataque");
// Tres turnos sin atacar la mantienen; el cuarto la apaga
const t0 = est.turno;
const pasarRonda = () => { const t = est.turno; let n = 0; while (est.turno === t && est.ganador === null && n++ < 20) FM.terminarTurno(est); };
for (let r = 0; r < 3; r++) pasarRonda();
ok(est.turno === t0 + 3 && FM.enRacha(u), `a los tres turnos sin atacar ya no está en racha (turno ${est.turno})`);
pasarRonda();
ok(!FM.enRacha(u) && !u.rachaN, "pasados tres turnos sin atacar sigue en racha");
// Atacar la mantiene viva
u.rachaN = 5; u.rachaT = est.turno;
pasarRonda(); pasarRonda(); u.rachaT = est.turno; pasarRonda(); pasarRonda(); pasarRonda();
ok(FM.enRacha(u), "atacar no mantiene la racha");
// Una guerra entera con la máquina: nadie queda en racha sin haber matado cuatro veces
const e2 = FM.crearGuerra({ semilla: 5, tipo: "reinos", forma: "sierras", dificultad: "normal", anio: 1, tamano: "normal", mapaPara: 2,
  jugadores: ["trono-de-ceniza", "okran"].map(f => ({ nombre: f, faccion: f, humano: false, nivelIA: "normal" })) });
let vistas = 0;
for (let i = 0; i < 60 && e2.ganador === null; i++) {
  IA.turnoCompleto(e2, e2.activo);
  Object.values(e2.unidades).forEach(w => { if (FM.enRacha(w)) { vistas++; ok((w.vicG || 0) >= 4, "en racha sin cuatro victorias"); ok(e2.turno - w.rachaT <= 3, "en racha tras más de tres turnos sin atacar"); } });
}
console.log(`tropas en racha vistas en la guerra de la máquina: ${vistas}`);
console.log(`${hechas - fallos}/${hechas} bien`);
process.exit(fallos ? 1 : 0);
