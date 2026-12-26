/* Comprueba que ningún edificio pise un camino en los planos de data/planos.
   Uso: node tools/planos-casas-en-caminos.js [id ...]   (sin ids: todos) */
global.window = global;
require("../js/plano-ocupacion.js"); require("../js/plano-bosque.js"); require("../js/plano-fosa.js"); require("../js/plano-anillos.js");
const G = require("../js/plano-generador.js"), fs = require("fs"), path = require("path");
const dir = path.join(__dirname, "..", "data", "planos");
const ids = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(dir).filter(f => f.endsWith(".js")).map(f => f.slice(0, -3));
const segDist = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1; let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l; t = Math.max(0, Math.min(1, t)); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); };
const cruzan = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b); };
const dentroPoly = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
function distPolySeg(poly, a, b) {
  if (dentroPoly(a, poly) || dentroPoly(b, poly)) return 0;
  let d = Infinity;
  for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; if (cruzan(p, q, a, b)) return 0; d = Math.min(d, segDist(p, a, b), segDist(q, a, b), segDist(a, p, q), segDist(b, p, q)); }
  return d;
}
let total = 0;
for (const id of ids) {
  require(path.join(dir, id + ".js")); const P = window.PLANOS[id]; if (!P) continue;
  const m = G.generar(P), malos = [];
  const vias = (m.caminos || []).concat((m.senderos || []).filter(s => s.puntos)).filter(c => c.puntos && c.puntos.length > 1);
  const piezas = (m.edificios || []).concat((m.construcciones || []).map((c, i) => ({ id: "c" + i, tipo: c.tipo, poly: c.poly }))).concat((m.parcelas || []).map((p, i) => ({ id: "p" + i, tipo: "campo", poly: p.poly })));
  for (const e of piezas) for (const c of vias) {
    const w = (c.ancho || 5) / 2;
    let hit = false; for (let i = 1; i < c.puntos.length && !hit; i++) if (distPolySeg(e.poly, c.puntos[i - 1], c.puntos[i]) < w) hit = true;
    if (hit) { malos.push({ e: e.id, tipo: e.tipo, camino: c.id, en: e.poly[0].map(Math.round) }); break; }
  }
  total += malos.length;
  console.log(`${id}: ${(m.edificios || []).length} edificios, ${(m.construcciones || []).length} construcciones, ${(m.parcelas || []).length} campos, ${vias.length} caminos; ${malos.length} encima de un camino`);
  const porCamino = {}; for (const x of malos) (porCamino[x.camino] = porCamino[x.camino] || []).push(x);
  for (const [c, l] of Object.entries(porCamino)) console.log(`   ${c}: ${l.length}  p.ej. ${l.slice(0, 3).map(x => x.tipo + "@" + x.en).join("  ")}`);
}
process.exitCode = total ? 1 : 0;
