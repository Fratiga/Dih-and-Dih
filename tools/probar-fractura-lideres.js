/* Pruebas de las habilidades de los líderes de La Fractura (una por ejército, 28-dic-2026).
   Uso: node tools/probar-fractura-lideres.js */
const D = require("../js/fractura-datos.js");
const FM = require("../js/fractura-motor.js");
let fallos = 0, hechas = 0;
const ok = (c, m) => { hechas++; if (!c) { fallos++; console.log("  FALLO:", m); } };
const guerra = facs => FM.crearGuerra({ semilla: 777, tipo: "reinos", forma: "continente", dificultad: "normal", anio: 1, tregua: 0,
  jugadores: facs.map((f, i) => ({ nombre: `B${i}`, faccion: f, humano: i === 0, nivelIA: "normal" })) });
const limpiar = est => { Object.keys(est.unidades).forEach(k => delete est.unidades[k]); est.trampas = []; };
const llano = (est, x, y) => { const c = est.casillas[y][x]; c.t = "llanura"; delete c.est; };
const poner = (est, j, clase, x, y, extra) => { llano(est, x, y); const u = FM.nuevaUnidad(est, j, clase, x, y, null, extra); u.pm = FM.ef(est, u).mov; return u; };
const zona = est => { const cy = Math.floor(est.casillas.length / 2), cx = Math.floor(est.casillas[0].length / 2); for (let y = cy - 6; y <= cy + 6; y++) for (let x = cx - 7; x <= cx + 7; x++) llano(est, x, y); Object.values(est.ciudades).forEach(ci => { if (Math.abs(ci.x - cx) <= 7 && Math.abs(ci.y - cy) <= 6) { ci.x = -50; ci.y = -50; } }); return { x: cx, y: cy }; };
const hab = (est, u, extra) => FM.aplicar(est, Object.assign({ t: "habilidad", id: "heroe", n: 1, uid: u.uid }, extra || {}));
const preparar = fac => { const est = guerra([fac, "hijos-del-acero"]); limpiar(est); est.activo = 0; const c = zona(est); const L = poner(est, 0, "lider", c.x, c.y, { lider: true }); FM.actualizarVision(est, 0); return { est, c, L }; };

for (const f in D.FACCIONES) ok(D.FACCIONES[f].lider.activa && D.FACCIONES[f].lider.activa.id, `${f} no tiene habilidad de líder`);

{ // Caballeros: Toque de carga
  const { est, c, L } = preparar("caballeros-del-reino");
  const j1 = poner(est, 0, "caballero", c.x + 2, c.y), g = poner(est, 0, "guerrero", c.x - 1, c.y);
  const a0 = FM.ef(est, j1).atq, pm0 = j1.pm, ga = FM.ef(est, g).atq;
  const rh = hab(est, L);
  ok(rh.ok, "Toque de carga falla");
  ok(rh.ev.some(e => e.k === "activa" && e.uid === L.uid && e.lider), "no sale el aviso «activa» para los tableros");
  ok(rh.ev.findIndex(e => e.k === "activa") === 0, "el aviso «activa» no va antes que los efectos");
  ok(FM.ef(est, j1).atq === a0 + 2 && j1.pm === pm0 + 2, "el jinete no gana +2 ataque y +2 movimiento");
  ok(FM.ef(est, g).atq === ga, "el guerrero a pie también se beneficia");
  ok(!hab(est, L).ok && L.cd === 4, "la recarga no es 4");
  ok(!L.atacado, "la habilidad gasta el ataque del líder");
}
{ // Dolbred: Translocación
  const { est, c, L } = preparar("academia-arcana-de-dolbred");
  const m = poner(est, 0, "arcanista", c.x + 4, c.y + 1);
  ok(hab(est, L, { x: m.x, y: m.y }).ok, "Translocación falla");
  ok(Math.max(Math.abs(m.x - L.x), Math.abs(m.y - L.y)) === 1, "la tropa no queda a su lado");
}
{ // Trono: Corona de ceniza
  const { est, c, L } = preparar("trono-de-ceniza");
  const e = poner(est, 1, "guerrero", c.x + 2, c.y); e.hp = 1;
  ok(hab(est, L).ok, "Corona de ceniza falla");
  FM.aplicar(est, { t: "terminar" });
  const esq = Object.values(est.unidades).find(w => w.dueno === 0 && w.clase === "esqueleto");
  ok(!est.unidades[e.uid] && esq && esq.x === c.x + 2, "el enemigo no cae ni se levanta como esqueleto");
}
{ // Compañía Dorada: Botín repartido
  const { est, c, L } = preparar("compania-dorada");
  const m = poner(est, 0, "guerrero", c.x + 1, c.y); m.hp = 3;
  const e = poner(est, 1, "picaro", c.x + 2, c.y); e.hp = 1;
  const oro0 = est.jugadores[0].recursos.oro;
  ok(hab(est, L).ok, "Botín repartido falla");
  ok(FM.aplicar(est, { t: "atacar", uid: m.uid, x: e.x, y: e.y }).ok && !est.unidades[e.uid], "no mata en la prueba");
  ok(est.jugadores[0].recursos.oro >= oro0 + 4 && m.hp >= 6, "no da oro ni cura");
}
{ // Hijos del Acero: Trampa
  const { est, c, L } = preparar("hijos-del-acero");
  ok(hab(est, L, { x: c.x + 2, y: c.y }).ok, "Trampa falla");
  const t = est.trampas.find(q => q.dueno === 0);
  ok(t && t.dano === 4 && t.traba === 2, "la trampa no lleva su daño y su traba");
  ok(!hab(est, L, { x: c.x + 5, y: c.y }).ok, "deja poner la trampa fuera de alcance");
}
{ // Santos: Procesión
  const { est, c, L } = preparar("santos-de-asmodeo");
  const p = poner(est, 0, "guerrero", c.x + 1, c.y); p.hp = 2;
  ok(hab(est, L).ok, "Procesión falla");
  ok(FM.consagradaPara(est, 0, c.x + 2, c.y + 2), "no consagra el radio");
  est.activo = 1; const e = poner(est, 1, "paladin", c.x + 2, c.y);
  FM.aplicar(est, { t: "atacar", uid: e.uid, x: p.x, y: p.y });
  ok(est.unidades[p.uid] && p.hp === 1, "la tropa en procesión cae");
}
{ // Nikaalia: Un encargo
  const { est, c, L } = preparar("nikaalia");
  const s = poner(est, 0, "sicario", c.x - 3, c.y);
  const e = poner(est, 1, "guerrero", c.x + 2, c.y + 1);
  FM.actualizarVision(est, 0);
  ok(hab(est, L, { x: e.x, y: e.y }).ok, "Un encargo falla");
  ok(Math.max(Math.abs(s.x - e.x), Math.abs(s.y - e.y)) === 1 && !s.atacado, "la tropa no aparece junto al enemigo lista para atacar");
  ok(FM.aplicar(est, { t: "atacar", uid: s.uid, x: e.x, y: e.y }).ok, "no puede atacar tras el encargo");
}
{ // Seosan: Guardia del maestro
  const { est, c, L } = preparar("seosan");
  const g = poner(est, 0, "guerrero", c.x + 1, c.y); const d0 = FM.ef(est, g).def;
  ok(hab(est, L).ok, "Guardia del maestro falla");
  ok(FM.ef(est, g).def === d0 + 2 && g.efectos.guardia, "no da la Postura");
}
{ // Okran: Sangre del jefe
  const { est, c, L } = preparar("okran");
  const g = poner(est, 0, "guerrero", c.x + 1, c.y); const a0 = FM.ef(est, g).atq, h0 = L.hp;
  ok(hab(est, L).ok, "Sangre del jefe falla");
  ok(L.hp === h0 - 4 && FM.ef(est, g).atq === a0 + 3, "no se hiere o no da la Furia completa");
}
{ // Pelgiria: ¡Al abordaje!
  const { est, c, L } = preparar("pelgiria");
  const m = poner(est, 0, "guerrero", c.x + 1, c.y + 1); est.casillas[m.y][m.x].t = "agua";
  ok(hab(est, L).ok, "¡Al abordaje! falla");
  ok(est.casillas[m.y][m.x].t !== "agua" && !m.atacado, "la tropa no salta a tierra");
}
{ // Mravec: Mente de colmena
  const { est, c, L } = preparar("mravec");
  const r = poner(est, 0, "guerrero", c.x + 1, c.y); r.rasgos = ["atq"];
  const g = poner(est, 0, "guerrero", c.x - 1, c.y); const a0 = FM.ef(est, g).atq;
  ok(hab(est, L, { x: r.x, y: r.y }).ok, "Mente de colmena falla");
  ok(FM.ef(est, g).atq === a0 + 1, "no reparte el rasgo");
}
{ // Nernib: Sobrecarga
  const { est, c, L } = preparar("nernib");
  const a = poner(est, 0, "automata", c.x + 1, c.y), e1 = poner(est, 1, "guerrero", c.x + 2, c.y);
  ok(hab(est, L, { x: a.x, y: a.y }).ok, "Sobrecarga falla");
  ok(FM.aplicar(est, { t: "atacar", uid: a.uid, x: e1.x, y: e1.y }).ok, "primer golpe");
  if (est.unidades[e1.uid]) ok(FM.aplicar(est, { t: "atacar", uid: a.uid, x: e1.x, y: e1.y }).ok, "no golpea dos veces");
  ok(a.efectos.parado, "no queda parado para el siguiente turno");
}
{ // Balutia: Lanzad pila
  const { est, c, L } = preparar("balutia");
  const g1 = poner(est, 0, "guerrero", c.x + 1, c.y), g2 = poner(est, 0, "guerrero", c.x + 1, c.y + 1);
  const e = poner(est, 1, "paladin", c.x + 3, c.y); const h0 = e.hp;
  FM.actualizarVision(est, 0);
  ok(hab(est, L, { x: e.x, y: e.y }).ok, "Lanzad pila falla");
  ok(h0 - e.hp >= 4 && !g1.atacado && !g2.atacado, "las jabalinas no hacen daño o gastan el ataque");
}
{ // Líder muerto: sin habilidad
  const { est, L } = preparar("caballeros-del-reino");
  est.jugadores[0].liderMuerto = true;
  ok(!hab(est, L).ok, "un líder muerto aún usa su habilidad");
}
// La máquina usa las habilidades: guerras cortas de máquina contra máquina, contando quién usa la suya
{
  const IA = require("../js/fractura-ia.js");
  const usos = {};
  const facs = Object.keys(D.FACCIONES);
  for (let k = 0; k < facs.length; k += 2) {
    const par = [facs[k], facs[(k + 1) % facs.length]];
    const est = FM.crearGuerra({ semilla: 900 + k, tipo: "reinos", forma: "continente", dificultad: "normal", anio: 1, tregua: 0, tamano: "pequeno",
      jugadores: par.map((f, i) => ({ nombre: `M${i}`, faccion: f, humano: false, nivelIA: "dificil" })) });
    const lideres = new Set(Object.values(est.unidades).filter(u => u.lider).map(u => u.uid));
    for (let paso = 0; paso < 400 && est.ganador === null && est.turno <= 30; paso++) {
      const j = est.activo;
      const pasos = IA.turnoCompleto(est, j);
      pasos.forEach(acc => { if (acc.t === "habilidad" && acc.id === "heroe" && lideres.has(acc.uid)) { const f = est.jugadores[j].faccion; usos[f] = (usos[f] || 0) + 1; } });
    }
  }
  console.log("usos de la habilidad del líder por la máquina:", JSON.stringify(usos));
  ok(Object.keys(usos).length >= 6, "la máquina casi no usa las habilidades de líder");
}
console.log(`${hechas - fallos}/${hechas} bien`);
process.exit(fallos ? 1 : 0);
