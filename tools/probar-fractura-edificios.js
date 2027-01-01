/* Edificios del patio en el asalto: capilla (cura al dueño) y almacén (sin él no hay aceite). Uso: node tools/probar-fractura-edificios.js */
const C = require("../js/fractura-campana.js"), FM = require("../js/fractura-motor.js"), CQ = require("../js/fractura-conquista.js");
let mal = 0, n = 0; const ok = (c, m) => { n++; if (!c) { mal++; console.log("  FALLO:", m); } };
const ejA = C.crearEjercito("okran", "A", 5), ejB = C.crearEjercito("seosan", "B", 6);
const sold = (ej, k, pre) => { const l = Object.values(ej.soldados).filter(s => s.estado === "activo"); return Array.from({ length: k }, (_, i) => Object.assign(C.clon(l[i % l.length]), { id: pre + i })); };
const asalto = def => FM.crearAsalto({ semilla: 9, lugar: { id: "x", nombre: "P", tipo: "fortaleza", terreno: "llanura", defensas: Object.assign(CQ.defensasIniciales("fortaleza"), def || {}), conducta: "muralla" },
  atacante: { nombre: "A", faccion: "okran", soldados: sold(ejA, 8, "a") }, defensor: { nombre: "B", faccion: "seosan", soldados: sold(ejB, 6, "d") } });
const vaciar = (est, z) => z.casillas.forEach(p => Object.values(est.unidades).forEach(o => { if (o.x === p.x && o.y === p.y) delete est.unidades[o.uid]; }));
{ // capilla: un defensor herido junto a ella se cura al empezar su turno
  const est = asalto(), z = est.asalto.zonas.find(q => q.edificio && q.tipo === "capilla");
  if (z) {
    vaciar(est, z);
    const u = FM.unidadesDe(est, 1)[0]; u.x = z.casillas[0].x; u.y = z.casillas[0].y; u.hp = 2;
    FM.aplicar(est, { t: "terminar" });         // acaba el atacante: empieza el defensor
    ok(u.hp === 2 + FM.EDIFICIOS_ASALTO.capilla.cura || u.hp === FM.ef(est, u).hpMax, `la capilla no cura (hp ${u.hp})`);
  } else console.log("  sin capilla en este mapa");
}
{ // almacén: tomado por el atacante, se acaba el aceite
  const est = asalto({ aceite: true }), A = est.asalto, z = A.zonas.find(q => q.edificio && q.tipo === "almacen");
  vaciar(est, z);
  const ocupa = FM.unidadesDe(est, 0)[0]; ocupa.x = z.casillas[0].x; ocupa.y = z.casillas[0].y;
  const pu = A.puerta, w = FM.unidadesDe(est, 0)[1];
  const junto = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: pu.x + dx, y: pu.y + dy })).find(p => !FM.dentroRecinto(est, p) && !FM.estructuraEn(est, p.x, p.y) && est.casillas[p.y][p.x].t !== "agua");
  if (junto) {
    Object.values(est.unidades).forEach(o => { if (o !== w && o.x === junto.x && o.y === junto.y) delete est.unidades[o.uid]; });
    w.x = junto.x; w.y = junto.y;
    // control: sin tomar el almacén, el aceite cae
    const est0 = JSON.parse(JSON.stringify(est)); delete est0.unidades[ocupa.uid];
    const r0 = FM.aplicar(est0, { t: "terminar" });
    ok((r0.ev || []).some(e => e.k === "aceite"), "el aceite no cae ni con el almacén del defensor");
    const r = FM.aplicar(est, { t: "terminar" });
    ok(A.zonaDe[z.id] === 0, "el atacante no toma el almacén");
    ok(!(r.ev || []).some(e => e.k === "aceite"), "con el almacén tomado sigue cayendo aceite");
  } else console.log("  no encuentro casilla junto a la puerta");
}
console.log(`${n - mal}/${n} bien`);
process.exit(mal ? 1 : 0);
