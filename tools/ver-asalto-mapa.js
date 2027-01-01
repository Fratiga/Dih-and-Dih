// Vista en texto del tablero de asalto de un lugar: node tools/ver-asalto-mapa.js [tipo] [id]
const AM = require("../js/fractura-asalto-mapa.js");
const tipo = process.argv[2] || "fortaleza", id = process.argv[3] || "prueba";
const d = AM.disenar({ id, tipo, terreno: "llanura", defensas: { muralla: 3, puerta: 3, torres: 3, foso: true, trampas: 2, poterna: true, puente: true } });
const P = new Map(d.piezas.map(p => [p.x + "," + p.y, p]));
const Z = new Map(); d.zonas.filter(z => z.edificio).forEach(z => { for (let y = z.y; y < z.y + z.h; y++) for (let x = z.x; x < z.x + z.w; x++) Z.set(x + "," + y, z.tipo[0].toUpperCase()); });
const PR = new Set([...d.decor.puentesRio, ...d.decor.vado].map(p => p.x + "," + p.y));
const lleg = new Set(d.llegada.map(p => p.x + "," + p.y));
for (let y = 0; y < d.alto; y++) {
  let s = "";
  for (let x = 0; x < d.ancho; x++) {
    const c = d.casillas[y][x], p = P.get(x + "," + y), kk = x + "," + y;
    s += d.torreon.x === x && d.torreon.y === y ? "@" : p ? (p.est === "torre" ? "T" : p.est === "poterna" ? "p" : p.est === "puerta" ? "D" : p.interior ? "+" : "#") : Z.get(kk) || (PR.has(kk) ? "=" : c.t === "agua" ? "~" : c.t === "foso" ? "o" : c.t === "montana" ? "^" : c.t === "bosque" ? "♣" : c.camino ? ":" : lleg.has(kk) ? "," : ".");
  }
  console.log(s);
}
console.log(`${d.ancho}×${d.alto} piezas ${d.piezas.length} zonas ${d.zonas.map(z => z.id).join(" ")} puente ${JSON.stringify(d.puente)} llegada ${d.llegada.length} recinto ${d.recinto.length} trampas ${d.trampas.length} infiltrado ${JSON.stringify(d.infiltrado)}`);
