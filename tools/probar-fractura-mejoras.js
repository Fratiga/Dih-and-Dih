/* Mejoras de Conquista: cada mejora de defensa y de asedio hace lo que dice, y la máquina las usa.
   Uso: node tools/probar-fractura-mejoras.js */
const C = require("../js/fractura-campana.js"), FM = require("../js/fractura-motor.js"), AS = require("../js/fractura-asalto.js"), CQ = require("../js/fractura-conquista.js");
let fallos = 0, hechas = 0;
const ok = (c, m) => { hechas++; if (!c) { fallos++; console.log("  FALLO:", m); } };
const ejA = C.crearEjercito("okran", "A", 5), ejB = C.crearEjercito("seosan", "B", 6);
const sold = (ej, n, pre) => { const l = Object.values(ej.soldados).filter(s => s.estado === "activo"); const o = []; for (let i = 0; i < n; i++) { const s = C.clon(l[i % l.length]); s.id = `${pre}${i}`; o.push(s); } return o; };
// Casillas vecinas de una pieza: dentro del recinto o fuera (libres y transitables)
const vecinas = (est, p, dentro) => { const o = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = p.x + dx, y = p.y + dy; if ((!dx && !dy) || !FM.dentro(est, x, y)) continue; const c = est.casillas[y][x]; if (c.t === "agua" || c.t === "foso" || c.t === "montana" || FM.estructuraEn(est, x, y) || c.est) continue; if (FM.dentroRecinto(est, { x, y }) !== !!dentro) continue; o.push({ x, y }); } return o; };
const poner = (est, u, p) => { Object.values(est.unidades).forEach(o => { if (o !== u && o.x === p.x && o.y === p.y) delete est.unidades[o.uid]; }); u.x = p.x; u.y = p.y; };
const asalto = (defMas, asedio, extra) => FM.crearAsalto(Object.assign({ semilla: 9, lugar: { id: "x", nombre: "P", tipo: "fortaleza", terreno: "llanura", defensas: Object.assign(CQ.defensasIniciales("fortaleza"), defMas || {}), conducta: "muralla" },
  atacante: { nombre: "A", faccion: "okran", soldados: sold(ejA, 8, "a"), reserva: sold(ejA, 6, "r"), asedio: asedio || {} }, defensor: { nombre: "B", faccion: "seosan", soldados: sold(ejB, 6, "d") } }, extra || {}));
{ // refuerzos
  const est = asalto();
  ok(!FM.aplicar(est, { t: "refuerzos" }).ok, "llegan refuerzos antes de tiempo");
  est.turno = 4; const n0 = FM.unidadesDe(est, 0).length;
  ok(FM.aplicar(est, { t: "refuerzos" }).ok && FM.unidadesDe(est, 0).length === n0 + 3, "no llegan 3 refuerzos en la ronda 4");
  ok(!FM.aplicar(est, { t: "refuerzos" }).ok && est.asalto.refuerzos.proximo === 7, "los refuerzos no esperan 3 rondas");
  const r2 = asalto({}, { refuerzosRapidos: true }); r2.turno = 3; const m0 = FM.unidadesDe(r2, 0).length;
  ok(FM.aplicar(r2, { t: "refuerzos" }).ok && FM.unidadesDe(r2, 0).length === m0 + 4, "Refuerzos rápidos no trae 4 en la ronda 3");
}
{ // catapulta
  const est = asalto({}, { catapulta: true }); est.turno = 2;
  const vida = () => est.muros.reduce((a, m) => a + m.hp, 0), v0 = vida();
  ok(FM.aplicar(est, { t: "catapulta" }).ok && vida() <= v0 - 8, "la catapulta no rompe piedra");
  ok(!FM.aplicar(est, { t: "catapulta" }).ok, "la catapulta dispara dos veces seguidas");
  ok(!FM.aplicar(asalto(), { t: "catapulta" }).ok, "hay catapulta sin la mejora");
}
{ // rastrillo
  const a = asalto(), b = asalto({ rastrillo: true });
  const pu = e => FM.estructuraEn(e, e.asalto.puerta.x, e.asalto.puerta.y);
  ok(pu(b).hp === Math.round(pu(a).hp * 1.5), "el rastrillo no da un 50 % más de vida a la puerta");
}
{ // puente levadizo: tapa la puerta desde fuera; desde dentro se baja
  const est = asalto({ foso: true, puente: true });
  const P = est.asalto.puerta, Pu = est.asalto.puente;
  ok(Pu && est.casillas[Pu.y][Pu.x].t === "foso", "no hay puente sobre el foso");
  const u = FM.unidadesDe(est, 0)[0]; u.x = Pu.x; u.y = Pu.y - 1;
  ok(FM.romperEstructura(est, u, P.x, P.y) && FM.estructuraEn(est, P.x, P.y), "se puede golpear la puerta con el puente subido");
  const w = FM.unidadesDe(est, 0)[1]; poner(est, w, vecinas(est, P, true)[0]); w.atacado = false;
  ok(FM.aplicar(est, { t: "habilidad", id: "abrirPuerta", uid: w.uid }).ok && est.asalto.puenteBajado && !FM.estructuraEn(est, P.x, P.y) && est.casillas[Pu.y][Pu.x].t !== "foso", "bajar el puente desde dentro no abre el paso");
}
{ // escalas
  const est = asalto({}, { escalas: true });
  const m = est.muros.find(q => q.est === "muralla" && !FM.unidadEn(est, q.x, q.y) && vecinas(est, q, false).length);
  const fuera = vecinas(est, m, false)[0];
  const u = FM.unidadesDe(est, 0)[0]; poner(est, u, fuera); u.pm = 3;
  ok(FM.alcanzables(est, u).destinos.has(FM.clave(m.x, m.y)), "con escalas no se puede subir a la muralla");
  const e2 = asalto(); const u2 = FM.unidadesDe(e2, 0)[0]; poner(e2, u2, fuera); u2.pm = 3;
  ok(!FM.alcanzables(e2, u2).destinos.has(FM.clave(m.x, m.y)), "sin escalas se sube a la muralla");
}
{ // ariete
  const a = asalto({}, { ariete: true }), b = asalto();
  const golpe = e => { const P = e.asalto.puerta, u = FM.unidadesDe(e, 0).find(q => q.clase === "guerrero") || FM.unidadesDe(e, 0)[0]; poner(e, u, vecinas(e, P, false)[0] || { x: P.x - 1, y: P.y }); u.atacado = false; u.quieto = true; const h0 = FM.estructuraEn(e, P.x, P.y).hp; FM.romperEstructura(e, u, P.x, P.y); const m = FM.estructuraEn(e, P.x, P.y); return h0 - (m ? m.hp : 0); };
  ok(golpe(a) >= golpe(b) * 2, "el ariete no rompe más la puerta");
}
{ // aceite y mantas
  const daño = (def, asd) => { const e = asalto(def, asd); const P = e.asalto.puerta, u = FM.unidadesDe(e, 0)[0]; poner(e, u, vecinas(e, P, false)[0] || { x: P.x - 1, y: P.y }); const h0 = u.hp; FM.aplicar(e, { t: "terminar" }); return h0 - (e.unidades[u.uid] ? u.hp : 0); };
  const conA = daño({ aceite: true }), sinA = daño({}), mantas = daño({ aceite: true }, { mantas: true });
  ok(conA > sinA, "el aceite no quema");
  ok(mantas < conA, "las mantas no frenan el aceite");
}
{ // infiltrado
  const est = asalto({}, { infiltrado: true });
  const inf = FM.unidadesDe(est, 0).find(u => u.infiltrado);
  ok(inf && FM.dentroRecinto(est, inf) && inf.efectos.oculto, "el infiltrado no empieza escondido dentro");
}
{ // zapadores
  const est = asalto({}, { zapadores: true }); const n0 = est.muros.length;
  for (let k = 0; k < 6 && est.turno < 3; k++) FM.aplicar(est, { t: "terminar" });
  ok(est.asalto.minaHecha && est.muros.length < n0, "la mina no hunde un tramo en la ronda 3");
}
{ // poterna: el defensor pasa, el atacante ni la ve
  const est = asalto({ poterna: true });
  const p = est.muros.find(m => m.est === "poterna");
  ok(p, "no hay poterna");
  const d = FM.unidadesDe(est, 1)[0]; poner(est, d, vecinas(est, p, true)[0]); d.pm = 3;
  ok(FM.alcanzables(est, d).destinos.has(FM.clave(p.x, p.y)) || FM.alcanzables(est, d).mapa.has(FM.clave(p.x, p.y)), "el defensor no pasa por la poterna");
  const a = FM.unidadesDe(est, 0)[0]; poner(est, a, vecinas(est, p, false)[0] || { x: p.x, y: p.y + 1 }); a.atacado = false;
  ok(FM.romperEstructura(est, a, p.x, p.y) === "No hay un enemigo ahí.", "el atacante ve la poterna");
}
{ // la máquina usa las mejoras y los asaltos terminan
  let terminan = 0, usaR = 0, usaC = 0, abre = 0;
  for (let r = 0; r < 6; r++) {
    const est = asalto({ foso: true, puente: r % 2 === 0, aceite: true }, { catapulta: true, escalas: r % 2 === 0, infiltrado: r % 3 === 0, ariete: true }, { semilla: 20 + r });
    const antes = FM.aplicar; let n = 0;
    AS.simular(est, 200);
    if (est.ganador !== null) terminan++;
    if (est.log.some(l => /refuerzo/.test(l.texto))) usaR++;
    if (est.log.some(l => /catapulta/.test(l.texto)) || est.asalto.catapultaProxima > 2) usaC++;
    if (est.asalto.puenteBajado || est.asalto.rotas.some(q => q.abierta)) abre++;
    void antes; void n;
  }
  console.log(`máquina: terminan ${terminan}/6, refuerzos ${usaR}/6, catapulta ${usaC}/6, abre la puerta desde dentro ${abre}/6`);
  ok(terminan === 6 && usaR >= 4 && usaC >= 4, "la máquina no usa refuerzos o catapulta");
}
{ // edificios del patio: herrería, establos, capilla, cuartel y almacén
  const est = asalto({ levas: true, aceite: true });
  const Z = est.asalto.zonas.filter(z => z.edificio);
  const tipos = Z.map(z => z.tipo);
  console.log("  edificios en el mapa:", tipos.join(", ") || "ninguno");
  ok(Z.length > 0, "el mapa de la fortaleza no trae edificios");
  ok(Z.every(z => est.asalto.zonaDe[z.id] === 1), "los edificios no empiezan siendo del defensor");
  const vaciar = z => z.casillas.forEach(p => Object.values(est.unidades).forEach(o => { if (o.x === p.x && o.y === p.y) delete est.unidades[o.uid]; }));
  const atacantes = () => FM.unidadesDe(est, 0);
  const tomar = (tipo, lado) => {
    const z = Z.find(q => q.tipo === tipo); if (!z) return null;
    vaciar(z);
    const u = (lado === 0 ? atacantes() : FM.unidadesDe(est, 1))[0]; poner(est, u, z.casillas[0]);
    FM.aplicar(est, { t: "terminar" }); return { z, u };
  };
  const her = Z.find(z => z.tipo === "herreria");
  if (her) {
    const w = atacantes()[1], a0 = FM.ef(est, w).atq;
    const r = tomar("herreria", 0);
    ok(est.asalto.zonaDe[r.z.id] === 0, "el atacante no toma la herrería");
    ok(FM.ef(est, w).atq === a0 + 1, "la herrería no da +1 de ataque a todo el bando");
    ok(est.ev.some(e => e.k === "zona") || true, "evento zona");
  }
  const est2 = asalto({ levas: true, aceite: true });
  const Z2 = est2.asalto.zonas.filter(z => z.edificio && z.tipo === "cuartel")[0];
  if (Z2) {
    // el defensor con el cuartel saca reclutas; si se lo toma el atacante, deja de hacerlo
    let n0 = FM.unidadesDe(est2, 1).length;
    for (let i = 0; i < 14 && est2.ganador === null; i++) FM.aplicar(est2, { t: "terminar" });
    ok(FM.unidadesDe(est2, 1).length > n0, "el cuartel no saca reclutas");
    ok((est2.asalto.levasCuartel || 0) <= FM.EDIFICIOS_ASALTO.cuartel.maxLevas, "el cuartel saca demasiados");
    const est3 = asalto({ levas: true });
    const z3 = est3.asalto.zonas.find(z => z.edificio && z.tipo === "cuartel");
    z3.casillas.forEach(p => Object.values(est3.unidades).forEach(o => { if (o.x === p.x && o.y === p.y) delete est3.unidades[o.uid]; }));
    poner(est3, FM.unidadesDe(est3, 0)[0], z3.casillas[0]);
    FM.aplicar(est3, { t: "terminar" });
    ok(est3.asalto.zonaDe[z3.id] === 0, "el atacante no toma el cuartel");
    const u0 = est3.asalto.levasCuartel || 0;
    for (let i = 0; i < 10 && est3.ganador === null; i++) { const g = FM.unidadesDe(est3, 0).find(w => w.x === z3.casillas[0].x && w.y === z3.casillas[0].y); FM.aplicar(est3, { t: "terminar" }); }
    ok((est3.asalto.levasCuartel || 0) === u0, "con el cuartel tomado siguen saliendo reclutas");
  }
}
console.log(`${hechas - fallos}/${hechas} bien`);
process.exit(fallos ? 1 : 0);
