/* Pruebas del líder persistente, la sucesión y los consejeros de La Fractura (28-dic-2026).
   Uso: node tools/probar-fractura-mando.js */
const D = require("../js/fractura-datos.js");
const S = require("../js/fractura-soldados.js");
const FM = require("../js/fractura-motor.js");
const C = require("../js/fractura-campana.js");
const IA = require("../js/fractura-ia.js");
let fallos = 0, hechas = 0;
const ok = (c, m) => { hechas++; if (!c) { fallos++; console.log("  FALLO:", m); } };

// Un ejército nuevo nace con su líder, que no va en el contingente
const ej = C.crearEjercito("caballeros-del-reino", "Prueba", 1234);
const L = C.liderDe(ej);
ok(L && L.estado === "lider" && ej.liderId === L.id, "el ejército nuevo no tiene líder");
ok(!C.disponibles(ej).includes(L), "el líder sale entre los soldados del contingente");
// Un ejército de antes, sin líder, recibe uno al abrirlo
const viejo = C.crearEjercito("okran", "Viejo", 99); delete viejo.soldados[viejo.liderId]; delete viejo.liderId;
ok(C.liderDe(viejo).estado === "lider", "un ejército antiguo no recibe líder");

// La guerra lleva su nombre
const cfg = C.prepararGuerra(ej, null, { bandos: 2 });
ok(cfg.jugadores[0].lider && cfg.jugadores[0].lider.id === L.id, "la guerra no lleva al líder de la campaña");
const est = FM.crearGuerra(cfg);
const uL = Object.values(est.unidades).find(u => u.dueno === 0 && u.lider);
ok(uL.nombre.endsWith(S.nombreCompleto(L)) && uL.liderId === L.id, "en el tablero el líder no tiene su nombre");

// Cae ante una tropa cualquiera: vuelve malherido, con secuela
{
  const e2 = FM.crearGuerra(cfg); const u = Object.values(e2.unidades).find(w => w.dueno === 0 && w.lider);
  const t = Object.values(e2.unidades).find(w => w.dueno === 1 && !w.lider && !w.heroe);
  FM.matar(e2, u, t); e2.ganador = 1;
  const r = C.cerrarGuerra(ej, e2, cfg, 0);
  ok(r.liderHerido && L.estado === "lider" && L.secuelas.length === 1 && L.cicatrices >= 1, "caer ante una tropa no lo deja malherido con secuela");
}
// Cae ante el líder enemigo: muere y lo hereda un capitán (o su hijo si lo tiene)
{
  const cand = C.enFila(ej).sort((a, b) => b.victorias - a.victorias)[0];
  cand.victorias = 12; C.nombrarCapitan(ej, cand.id, 1);
  const cfg2 = C.prepararGuerra(ej, null, { bandos: 2 });
  const e3 = FM.crearGuerra(cfg2); const u = Object.values(e3.unidades).find(w => w.dueno === 0 && w.lider);
  const t = Object.values(e3.unidades).find(w => w.dueno === 1 && w.lider);
  FM.matar(e3, u, t); e3.ganador = 1;
  const antes = L.id;
  const r = C.cerrarGuerra(ej, e3, cfg2, 0);
  ok(r.liderMuerto && ej.soldados[antes].estado === "caido", "caer ante el líder enemigo no lo mata");
  ok(r.sucesion && ej.liderId === cand.id && cand.estado === "lider" && !cand.capitan, "no hereda el capitán");
  ok((ej.lideres || []).length >= 2 && ej.lideres[0].hasta, "no queda la lista de líderes");
}
// Un hijo del líder hereda antes que los capitanes
{
  const L2 = C.liderDe(ej);
  const rr = { s: 5 };
  const hijo = S.crearSoldado(rr, { clase: "guerrero", cultura: "comun", anio: ej.anio, edad: 20, padre: L2, casa: L2.casa });
  ej.soldados[hijo.id] = hijo; L2.hijos.push(hijo.id);
  ok(C.candidatosSucesion(ej)[0] === hijo, "el hijo del líder no va primero en la sucesión");
  ok(!C.retirarLider(ej) && ej.liderId === hijo.id && L2.exLider && L2.estado === "retirado", "retirar al líder no pasa el mando a su hijo");
  ok(C.consejerosDe(ej).some(c => c.id === L2.id), "el líder retirado no pasa a consejero");
}
// Consejeros: enseñan a su compañía en la guerra
{
  const cons = C.consejerosDe(ej)[0];
  const comp = cons.compania;
  let cap = C.capitanes(ej).find(c => c.compania === comp);
  if (!cap) { const s0 = C.enFila(ej).find(s => !s.capitan && s.id !== ej.liderId); s0.victorias = Math.max(s0.victorias, 6); ok(!C.nombrarCapitan(ej, s0.id, comp), "no se nombra capitán"); cap = s0; }
  const cfg3 = C.prepararGuerra(ej, [cap.id], { bandos: 2 });
  const copia = cfg3.jugadores[0].soldados.find(s => s.id === cap.id);
  const k = C.ensenanzaDe(ej, ej.soldados[cons.id]);
  ok(copia && copia.ensenanza === k, "la compañía no lleva la enseñanza de su consejero");
  ok(!ej.soldados[cap.id].ensenanza, "la enseñanza se queda guardada en el soldado y no solo en la copia");
  const e4 = FM.crearGuerra(cfg3);
  const u = Object.values(e4.unidades).find(w => w.s && w.s.id === cap.id);
  const a = FM.ef(e4, u); const guardada = u.s.ensenanza; u.s.ensenanza = null; const b = FM.ef(e4, u); u.s.ensenanza = guardada;
  const dif = { hp: a.hpMax - b.hpMax, atq: a.atq - b.atq, def: a.def - b.def, mov: a.mov - b.mov }[k];
  ok(dif === (k === "hp" ? 2 : 1), "la enseñanza no cambia sus números en la guerra");
  ok(C.nombrarConsejero(ej, cons.id, comp) === null && C.consejerosDe(ej).length === 1, "renombrar al mismo consejero lo duplica");
  const vet = C.enFila(ej).find(s => !s.capitan && s.id !== ej.liderId);
  vet.victorias = 20;
  const otra = [1, 2, 3].find(c => !C.consejerosDe(ej).some(x => x.compania === c));
  ok(!C.retirarParaAconsejar(ej, vet.id, otra) && vet.estado === "retirado", "un veterano no puede retirarse para aconsejar");
  ok(C.nombrarConsejero(ej, vet.id, comp) === "Esa compañía ya tiene consejero.", "deja dos consejeros en la misma compañía");
}
// Sin nadie en filas, llega un líder de fuera
{
  const ej2 = C.crearEjercito("seosan", "Solo", 77);
  C.enFila(ej2).forEach(s => { s.estado = "retirado"; });
  const antes = ej2.liderId;
  C.pasarMando(ej2, "muerte", null);
  ok(ej2.liderId && ej2.liderId !== antes && ej2.soldados[ej2.liderId].estado === "lider", "sin herederos no llega nadie de fuera");
}
// Guerras enteras de campaña: el mando aguanta muchas guerras sin romperse
{
  const ej3 = C.crearEjercito("balutia", "Larga", 4242);
  let sucesiones = 0;
  for (let g = 0; g < 30; g++) {
    const c3 = C.prepararGuerra(ej3, null, { bandos: 2, tamano: "pequeno" });
    const e = FM.crearGuerra(c3);
    let guard = 0;
    while (e.ganador === null && guard++ < 400) IA.turnoCompleto(e, e.activo);
    if (e.ganador === null) e.ganador = "empate";
    const r = C.cerrarGuerra(ej3, e, c3, 0);
    if (r.sucesion) sucesiones++;
    const Lx = ej3.soldados[ej3.liderId];
    ok(Lx && Lx.estado === "lider", `guerra ${g + 1}: el ejército se queda sin líder`);
    ok(C.consejerosDe(ej3).every(c => ej3.soldados[c.id].estado === "retirado"), `guerra ${g + 1}: un consejero no está retirado`);
    if (fallos) break;
  }
  console.log(`30 guerras de campaña: ${sucesiones} sucesiones, líderes: ${(ej3.lideres || []).map(x => `${x.nombre} (${x.desde}-${x.hasta || "hoy"}, ${x.motivo}${x.motivoFin ? `→${x.motivoFin}` : ""})`).join("; ")}`);
}
console.log(`${hechas - fallos}/${hechas} bien`);
process.exit(fallos ? 1 : 0);
