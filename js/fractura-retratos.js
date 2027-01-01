/* =============================================================================
   LA FRACTURA: retratos de los soldados, en estilo de fantasía oscura. Un busto por soldado dibujado en
   canvas: la silueta (yelmo, capucha, máscara, calavera, corona) sale de su clase, los colores de su
   facción, y el metal, el penacho, las cicatrices y el pelaje de su id (siempre el mismo). Casi nadie
   enseña la cara: ojos encendidos en la sombra. Los animados respiran, sus ojos brillan y suben brasas.
   Uso: FracturaRetratos.dibujar(canvas, soldado, { faccion, herido, w }) / animar(...) / generico(...)
============================================================================= */
window.FracturaRetratos = (function () {
  "use strict";
  const D = window.FRACTURA_DATOS;
  const FACCIONES = D.FACCIONES, RANGOS = D.RANGOS;
  const REDUCIDO = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const W = 300, H = 380;
/* ---------- colores ---------- */
const nn = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mix = (a, b, t) => { const x = nn(a), y = nn(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const osc = (c, t) => mix(c, "#000000", t), cla = (c, t) => mix(c, "#ffffff", t);
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }


/* ---------- pinceles ---------- */
const P2 = d => new Path2D(d);
function relleno(c, d, fill, trazo, lw) { const p = P2(d); c.fillStyle = fill; c.fill(p); if (trazo) { c.strokeStyle = trazo; c.lineWidth = lw || 1.5; c.lineJoin = "round"; c.stroke(p); } }
function metal(c, x0, y0, x1, y1, base) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, cla(base, 0.32)); g.addColorStop(0.3, base); g.addColorStop(0.55, osc(base, 0.5)); g.addColorStop(0.78, mix(base, "#000000", 0.18)); g.addColorStop(1, osc(base, 0.78));
  return g;
}
function cuero(c, x0, y0, x1, y1, base) { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, cla(base, 0.12)); g.addColorStop(0.5, base); g.addColorStop(1, osc(base, 0.6)); return g; }
function linea(c, col, w, x1, y1, x2, y2) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
function disco(c, col, x, y, r) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
const NEGRO = "#050405";
function ojo(S, x, y, rx, ry, col) { const k = S.k || 1, ky = S.ky || 1; S.ojos.push({ x: 150 + (x - 150) * k, y: 226 + (y - 226) * ky, rx: rx * Math.min(k, 1.15), ry: ry * ky, col: S.ojoOrigen || col || S.ojoCol }); }
/* cuánto se ensancha cada cabeza (se dibujó angosta): más los yelmos y la calavera, menos lo que ya tiene vuelo */
const ANCHO = { paladin: 1.24, caballero: 1.22, guerrero: 1.22, ballestero: 1.2, lider: 1.22, esqueleto: 1.06, mercenario: 1.18, picaro: 1.14, cazador: 1.12, salvaje: 1.14, arcanista: 1.08, sanador: 1.1, eco: 1.1, archimago: 1.1 };
/* alto de la cabeza (los yelmos se achatan un poco para que no parezcan cajas altas) y ancho del cuerpo: los hombros llegan casi al borde */
const ALTO = { paladin: 0.92, caballero: 0.94, guerrero: 0.94, ballestero: 0.94, lider: 0.94, mercenario: 0.97 };
const CUERPO_ANCHO = { paladin: 1.3, caballero: 1.3, guerrero: 1.28, ballestero: 1.26, lider: 1.22, mercenario: 1.24, cazador: 1.2, picaro: 1.2, salvaje: 1.14, esqueleto: 1.0, arcanista: 1.1, archimago: 1.1, sanador: 1.1, eco: 1.1 };
/* filo de luz: línea fina clara sobre el borde de una pieza */
function filo(c, d, col, lw) { c.strokeStyle = col || "rgba(255,244,214,.35)"; c.lineWidth = lw || 1.2; c.lineCap = "round"; c.stroke(P2(d)); }

/* ---------- fondo ---------- */
function escena(c, S) {
  const g = c.createRadialGradient(150, 130, 10, 150, 170, 320);
  g.addColorStop(0, mix(S.col, "#000000", 0.58)); g.addColorStop(0.55, mix(S.col, "#000000", 0.88)); g.addColorStop(1, "#030203");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const grupo = S.grupo, oscuro = "#07060a";
  c.fillStyle = oscuro;
  if (grupo === "ruinas") {
    c.fillRect(0, 300, W, 80);
    relleno(c, "M0 300 L0 190 Q30 150 60 190 L60 300 Z M240 300 L240 170 Q270 120 300 170 L300 300 Z", "#0a090c");
    relleno(c, "M70 300 L70 230 L100 230 L100 300 Z M196 300 L196 215 L226 215 L226 300 Z", "#08070a");
    relleno(c, "M62 70 L66 70 L66 300 L62 300 Z", "#1a1410");
    relleno(c, "M66 74 L112 82 L104 104 L112 128 L66 118 Z", mix(S.ban, "#000000", 0.35));
  } else if (grupo === "bosque") {
    for (let i = 0; i < 9; i++) { const x = 10 + i * 36 + (i % 2) * 8, h = 120 + (i * 53) % 80; relleno(c, `M${x} 330 L${x + 22} ${330 - h} L${x + 44} 330 Z`, i % 2 ? "#07090a" : "#0a0c0c"); }
    c.fillStyle = "rgba(210,220,205,.10)"; c.beginPath(); c.arc(235, 70, 24, 0, 7); c.fill(); c.fillStyle = "rgba(210,220,205,.06)"; c.beginPath(); c.arc(235, 70, 36, 0, 7); c.fill();
  } else if (grupo === "arcano") {
    c.fillStyle = "rgba(190,175,255,.07)"; c.beginPath(); c.arc(150, 130, 120, 0, 7); c.fill(); c.fillStyle = "rgba(190,175,255,.05)"; c.beginPath(); c.arc(150, 130, 150, 0, 7); c.fill();
    relleno(c, "M30 340 L48 170 L66 340 Z M236 340 L258 120 L280 340 Z M84 340 L96 230 L108 340 Z", "#0b0a12");
    const r = S.r; c.fillStyle = "rgba(200,190,255,.55)"; for (let i = 0; i < 22; i++) { c.beginPath(); c.arc(r() * W, r() * 260, 0.6 + r() * 1.2, 0, 7); c.fill(); }
  } else {
    relleno(c, "M0 380 L0 150 Q20 120 38 150 L50 380 Z M262 380 L274 140 Q290 110 300 150 L300 380 Z", "#08070a");
    c.strokeStyle = "#0b0a0c"; c.lineWidth = 7; c.lineCap = "round"; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(20 + i * 60, 380); c.quadraticCurveTo(40 + i * 60, 250, 20 + i * 60 + (i % 2 ? 40 : -30), 170); c.stroke(); }
  }
  // haz de luz de lado
  const hz = c.createLinearGradient(0, 0, 260, 300);
  hz.addColorStop(0, "rgba(255,230,180,.13)"); hz.addColorStop(1, "rgba(255,230,180,0)");
  c.fillStyle = hz; c.beginPath(); c.moveTo(0, 0); c.lineTo(120, 0); c.lineTo(300, 320); c.lineTo(190, 380); c.lineTo(0, 120); c.closePath(); c.fill();
}

/* ---------- cuerpos ---------- */
function hombrerasPlaca(c, S, base, pesadas) {
  const m = metal(c, 40, 200, 260, 380, base), m2 = metal(c, 260, 200, 40, 380, base);
  relleno(c, "M96 232 L150 266 L204 232 L214 380 L86 380 Z", metal(c, 90, 230, 210, 380, osc(base, 0.1)), "#0c0c0f", 2);
  relleno(c, `M${pesadas ? 28 : 44} 270 C${pesadas ? 26 : 42} ${pesadas ? 196 : 210} 94 196 112 240 L102 336 L${pesadas ? 22 : 34} 316 Z`, m, "#0b0b0e", 2);
  relleno(c, `M${pesadas ? 272 : 256} 270 C${pesadas ? 274 : 258} ${pesadas ? 196 : 210} 206 196 188 240 L198 336 L${pesadas ? 278 : 266} 316 Z`, m2, "#0b0b0e", 2);
  filo(c, `M${pesadas ? 34 : 50} 262 C ${pesadas ? 40 : 56} 214 92 208 108 242`, "rgba(255,244,214,.4)");
  filo(c, `M${pesadas ? 266 : 250} 262 C ${pesadas ? 260 : 244} 214 208 208 192 242`, "rgba(255,244,214,.18)");
  c.strokeStyle = S.oro; c.lineWidth = 2.2; c.stroke(P2("M104 240 L104 330")); c.stroke(P2("M196 240 L196 330"));
  linea(c, "#0c0c0f", 3, 150, 266, 150, 380);
  [[120, 316], [180, 316], [126, 346], [174, 346]].forEach(p => disco(c, S.oro, p[0], p[1], 2.4));
  // rasguños
  c.strokeStyle = "rgba(0,0,0,.55)"; c.lineWidth = 1.6; c.stroke(P2(`M${pesadas ? 52 : 60} 262 l22 24 M${pesadas ? 60 : 68} 258 l16 18`));
}
function tabardo(c, S, ancho) {
  const a = ancho || 22;
  relleno(c, `M${150 - a} 262 L${150 + a} 262 L${156 + a} 380 L${144 - a} 380 Z`, cuero(c, 0, 262, 0, 380, mix(S.ban, "#000000", 0.2)), "#120505", 1.5);
  c.strokeStyle = S.oro; c.lineWidth = 1.4; c.stroke(P2(`M${150 - a + 4} 270 L${150 - a + 6} 380 M${150 + a - 4} 270 L${150 + a - 2} 380`));
}
function cuerpoCuero(c, S, base) {
  relleno(c, "M52 262 Q150 226 248 262 L270 380 L30 380 Z", cuero(c, 40, 230, 260, 380, base), "#0a0705", 2);
  relleno(c, "M92 246 L150 268 L208 246 L218 380 L82 380 Z", cuero(c, 80, 240, 220, 380, osc(base, 0.3)), "#0a0705", 2);
  linea(c, osc(base, 0.7), 9, 70, 258, 226, 346); linea(c, "rgba(255,230,180,.12)", 1.5, 70, 253, 226, 341);
  disco(c, S.oro, 146, 296, 6.5); disco(c, osc(S.oro, 0.5), 146, 296, 3);
  filo(c, "M52 262 Q150 226 248 262", "rgba(255,244,214,.18)");
}
function cuerpoTunica(c, S, base, pliegues) {
  relleno(c, "M64 256 Q150 232 236 256 L274 380 L26 380 Z", cuero(c, 40, 230, 260, 380, base), "#08070a", 2);
  relleno(c, "M110 252 L150 300 L190 252 L204 380 L96 380 Z", cuero(c, 90, 250, 210, 380, osc(base, 0.35)), null);
  c.strokeStyle = "rgba(0,0,0,.45)"; c.lineWidth = 2; for (let i = 0; i < pliegues; i++) { const x = 56 + i * (190 / pliegues); c.beginPath(); c.moveTo(x, 270); c.lineTo(x - 8 + (i % 2) * 10, 380); c.stroke(); }
  linea(c, S.oro, 2, 112, 252, 150, 300); linea(c, S.oro, 2, 188, 252, 150, 300);
  relleno(c, "M150 296 L158 308 L150 322 L142 308 Z", S.oro, "#000", 1);
}
function cuerpoPiel(c, S, base) {
  relleno(c, "M44 270 C44 214 100 198 150 226 C200 198 256 214 256 270 L274 380 L26 380 Z", cuero(c, 40, 210, 260, 380, base), "#070506", 2);
  c.fillStyle = cla(base, 0.16); for (let i = 0; i < 18; i++) { const x = 46 + i * 12; c.beginPath(); c.moveTo(x, 232 + Math.abs(i - 9) * 3.5); c.lineTo(x + 6, 252 + Math.abs(i - 9) * 3.5); c.lineTo(x + 12, 232 + Math.abs(i - 9) * 3.5); c.fill(); }
}
function cuerpoHueso(c, S) {
  const carne = "#7a8670", hueso = "#d6cdb4", tela = mix(S.ban, "#08080a", 0.45), tela2 = mix(S.ban, "#08080a", 0.62);
  // capa hecha jirones, con el borde roto
  relleno(c, "M14 380 L24 292 C50 254 100 244 150 250 C200 244 250 254 276 292 L286 380 L268 358 L252 380 L234 354 L216 380 L198 356 L182 380 L150 360 L118 380 L102 356 L84 380 L66 354 L48 380 L32 358 Z", cuero(c, 20, 250, 280, 380, tela), "#050506", 2);
  linea(c, "rgba(0,0,0,.45)", 1.6, 60, 290, 52, 372); linea(c, "rgba(0,0,0,.45)", 1.6, 240, 290, 250, 372);
  // pecho: la túnica se abre y deja ver la carne gris y las costillas
  relleno(c, "M112 262 Q150 254 188 262 L180 380 L120 380 Z", metal(c, 112, 254, 188, 380, carne), "#0b0d09", 1.5);
  c.save(); c.beginPath(); c.moveTo(112, 262); c.quadraticCurveTo(150, 254, 188, 262); c.lineTo(180, 380); c.lineTo(120, 380); c.closePath(); c.clip();
  c.fillStyle = "rgba(0,0,0,.28)"; c.fillRect(150, 250, 50, 140);
  for (let i = 0; i < 5; i++) {
    const y = 276 + i * 20;
    c.strokeStyle = "rgba(0,0,0,.55)"; c.lineWidth = 6; c.beginPath(); c.moveTo(150, y - 4); c.quadraticCurveTo(122, y - 8, 112, y + 14); c.moveTo(150, y - 4); c.quadraticCurveTo(178, y - 8, 188, y + 14); c.stroke();
    c.strokeStyle = hueso; c.lineWidth = 3.6; c.beginPath(); c.moveTo(150, y - 4); c.quadraticCurveTo(122, y - 8, 112, y + 14); c.moveTo(150, y - 4); c.quadraticCurveTo(178, y - 8, 188, y + 14); c.stroke();
  }
  linea(c, hueso, 4.5, 150, 262, 150, 380);
  c.restore();
  // paneles de la túnica, rasgados en el borde
  relleno(c, "M70 270 L112 262 L120 380 L58 380 L66 340 L60 312 Z", cuero(c, 60, 262, 120, 380, tela2), "#050506", 1.6);
  relleno(c, "M230 270 L188 262 L180 380 L242 380 L234 340 L240 312 Z", cuero(c, 240, 262, 180, 380, tela2), "#050506", 1.6);
  linea(c, "rgba(0,0,0,.5)", 1.4, 92, 272, 86, 372); linea(c, "rgba(0,0,0,.5)", 1.4, 208, 272, 214, 372);
  // cuello flaco con tendones y una venda sucia
  relleno(c, "M132 226 L168 226 L176 268 L124 268 Z", metal(c, 124, 226, 176, 268, carne), "#0b0d09", 1.5);
  linea(c, "rgba(0,0,0,.4)", 2, 140, 232, 136, 264); linea(c, "rgba(0,0,0,.4)", 2, 160, 232, 164, 264);
  relleno(c, "M126 246 L174 242 L175 252 L125 256 Z", "#b8ad92", "#2a251c", 1); relleno(c, "M128 258 L176 256 L174 264 L127 267 Z", "#a79c82", "#2a251c", 1);
  // clavículas que asoman
  c.strokeStyle = hueso; c.lineWidth = 5; c.lineCap = "round"; c.beginPath(); c.moveTo(148, 270); c.quadraticCurveTo(118, 262, 92, 278); c.moveTo(152, 270); c.quadraticCurveTo(182, 262, 208, 278); c.stroke();
  // hombro izquierdo: hombrera oxidada con pinchos
  relleno(c, "M28 318 C24 270 78 246 116 280 L102 336 L34 336 Z", metal(c, 28, 250, 116, 336, "#6b5240"), "#0a0705", 2.2);
  [[48, 276, 40, 244, 62, 270], [74, 262, 72, 232, 92, 266]].forEach(p => relleno(c, `M${p[0]} ${p[1]} L${p[2]} ${p[3]} L${p[4]} ${p[5]} Z`, metal(c, p[2], p[3], p[4], p[5], "#8a6a52"), "#0a0705", 1.2));
  linea(c, "#9a4a22", 1.8, 44, 300, 62, 318); linea(c, "rgba(255,230,190,.25)", 1.2, 40, 292, 70, 268);
  [[52, 316], [84, 322]].forEach(p => disco(c, "#b3a58a", p[0], p[1], 2.2));
  // hombro derecho: sin armadura, carne gris y hueso a la vista
  relleno(c, "M272 316 C276 272 226 250 188 282 L200 330 L266 330 Z", metal(c, 188, 250, 272, 330, carne), "#0b0d09", 2);
  linea(c, "rgba(0,0,0,.4)", 1.6, 214, 296, 232, 314); linea(c, "rgba(214,205,180,.55)", 2.2, 236, 300, 252, 318);
  linea(c, "rgba(0,0,0,.4)", 1.6, 230, 318, 240, 332);
}

/* ---------- cabezas: cada una ocupa una silueta distinta, sin cara humana entera ---------- */
const CABEZA = {
  paladin(c, S) {
    const a = S.acero;
    relleno(c, "M106 100 Q106 60 150 56 Q194 60 194 100 L194 194 Q194 216 150 224 Q106 216 106 194 Z", metal(c, 100, 60, 200, 224, a), "#09090b", 2.5);
    relleno(c, "M106 112 L194 112 L194 124 L106 124 Z", S.oro, "#3a2a06", 1);
    relleno(c, "M112 134 L188 134 L188 146 L112 146 Z", NEGRO); relleno(c, "M144 134 L156 134 L156 188 L144 188 Z", NEGRO);
    [[172, 168], [178, 176], [172, 184], [178, 192]].forEach(p => disco(c, NEGRO, p[0], p[1], 2));
    ojo(S, 130, 140, 8, 2.6); ojo(S, 170, 140, 8, 2.6);
    filo(c, "M112 100 Q112 66 150 62", "rgba(255,244,214,.45)", 1.6);
    relleno(c, "M150 58 C120 18 86 20 64 42 C98 38 122 52 138 74 Z", cuero(c, 60, 20, 150, 70, S.ban), "#120406", 1.5);
  },
  caballero(c, S) {
    const a = S.acero;
    relleno(c, "M108 136 Q108 54 150 50 Q192 54 192 136 Z", metal(c, 100, 50, 200, 140, a), "#09090b", 2.5);
    relleno(c, "M106 128 L194 128 L184 188 L150 238 L116 188 Z", metal(c, 106, 128, 194, 238, osc(a, 0.12)), "#09090b", 2.5);
    linea(c, "rgba(0,0,0,.6)", 2.5, 150, 56, 150, 236); linea(c, "rgba(255,244,214,.3)", 1, 152, 62, 152, 226);
    relleno(c, "M120 142 L144 150 L144 158 L122 154 Z M180 142 L156 150 L156 158 L178 154 Z", NEGRO);
    [[166, 176], [170, 188], [166, 200], [162, 212]].forEach(p => disco(c, NEGRO, p[0], p[1], 1.8));
    ojo(S, 132, 152, 8, 2.4); ojo(S, 168, 152, 8, 2.4);
    relleno(c, "M110 120 L190 120 L192 132 L108 132 Z", S.oro, "#2c2006", 1);
    relleno(c, "M150 50 C136 4 176 -18 222 2 C192 12 180 34 170 56 Z", cuero(c, 140, 0, 220, 50, S.ban), "#120406", 1.5);
  },
  guerrero(c, S) {
    const a = S.acero;
    relleno(c, "M104 164 L196 164 L208 238 Q150 266 92 238 Z", cuero(c, 90, 164, 210, 250, "#3a3e44"), "#08080a", 2);
    c.strokeStyle = "rgba(0,0,0,.5)"; c.lineWidth = 1; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(100 + i * 4, 176 + i * 11); c.lineTo(200 - i * 4, 176 + i * 11); c.stroke(); }
    relleno(c, "M118 150 L182 150 L176 208 Q150 228 124 208 Z", "#0a0807");
    ojo(S, 136, 160, 6, 2.2); ojo(S, 164, 160, 6, 2.2);
    relleno(c, "M146 150 L154 150 L153 214 L147 214 Z", metal(c, 140, 150, 160, 214, a), "#08080a", 1);
    relleno(c, "M104 158 Q102 66 150 62 Q198 66 196 158 L196 172 L104 172 Z", metal(c, 98, 60, 202, 174, a), "#08080a", 2.5);
    relleno(c, "M104 148 L196 148 L196 162 L104 162 Z", S.oro, "#2c2006", 1);
    filo(c, "M110 150 Q110 74 150 68", "rgba(255,244,214,.45)", 1.6);
    disco(c, osc(S.oro, 0.4), 116, 155, 2.2); disco(c, osc(S.oro, 0.4), 184, 155, 2.2);
  },
  cazador(c, S) {
    relleno(c, "M88 226 C74 120 116 66 150 14 C184 66 226 120 212 226 C190 252 110 252 88 226 Z", cuero(c, 80, 20, 220, 250, mix(S.ban, "#1a140e", 0.55)), "#080605", 2.5);
    relleno(c, "M110 210 C102 130 126 94 150 72 C174 94 198 130 190 210 Q150 232 110 210 Z", "#060505");
    relleno(c, "M130 118 Q150 100 170 118 L162 158 L150 222 L138 158 Z", metal(c, 130, 100, 170, 222, "#d9d0b8"), "#1a1408", 1.5);
    linea(c, "rgba(0,0,0,.5)", 1.5, 150, 108, 150, 218);
    relleno(c, "M134 124 a7 8 0 1 0 0.1 0 Z", NEGRO); relleno(c, "M166 124 a7 8 0 1 0 0.1 0 Z", NEGRO);
    ojo(S, 135, 128, 4, 4); ojo(S, 165, 128, 4, 4);
    for (let i = 0; i < 3; i++) relleno(c, `M${84 - i * 8} ${70 + i * 22} C${70 - i * 8} ${96 + i * 22} ${74 - i * 8} ${128 + i * 22} ${96} ${150 + i * 18} C${92 - i * 4} ${124 + i * 20} ${90 - i * 4} ${96 + i * 20} ${84 - i * 8} ${70 + i * 22} Z`, i === 1 ? S.ban : "#17130e", "#050403", 1);
    filo(c, "M120 90 C130 60 142 40 150 22", "rgba(255,244,214,.22)", 1.4);
  },
  arcanista(c, S) {
    c.strokeStyle = "rgba(170,150,255,.35)"; c.lineWidth = 1.4; c.beginPath(); c.arc(150, 150, 104, 0, 7); c.stroke();
    c.setLineDash([2, 9]); c.strokeStyle = "rgba(170,150,255,.5)"; c.lineWidth = 3; c.beginPath(); c.arc(150, 150, 114, 0, 7); c.stroke(); c.setLineDash([]);
    relleno(c, "M84 230 C80 124 118 72 150 10 C182 72 220 124 216 230 C190 256 110 256 84 230 Z", cuero(c, 80, 10, 220, 250, mix(S.ban, "#0c0a14", 0.3)), "#060509", 2.5);
    relleno(c, "M112 208 C106 130 130 98 150 84 C170 98 194 130 188 208 Q150 230 112 208 Z", "#030208");
    ojo(S, 136, 152, 7, 2.6, "#8fe8ff"); ojo(S, 164, 152, 7, 2.6, "#8fe8ff");
    filo(c, "M96 200 C94 130 122 84 150 24", "rgba(200,190,255,.3)", 1.5);
    relleno(c, "M150 40 L154 46 L150 52 L146 46 Z", "#cfc6ff", null);
  },
  picaro(c, S) {
    relleno(c, "M86 224 C82 114 116 74 150 70 C184 74 218 114 214 224 Q150 254 86 224 Z", cuero(c, 80, 70, 220, 250, "#18221b"), "#030504", 2.5);
    relleno(c, "M114 132 L186 132 L184 160 L116 160 Z", "#2a2018");
    relleno(c, "M108 150 L192 150 L184 214 L150 240 L116 214 Z", cuero(c, 108, 150, 192, 240, "#26301f"), "#050705", 2);
    linea(c, "#0c130e", 2, 150, 152, 150, 236);
    [[128, 172], [172, 172], [134, 198], [166, 198]].forEach(p => disco(c, "#6b7c6c", p[0], p[1], 2.1));
    relleno(c, "M110 126 L190 126 L186 138 L114 138 Z", "#030403");
    ojo(S, 135, 146, 6, 2.1, "#a8f0d6"); ojo(S, 165, 146, 6, 2.1, "#a8f0d6");
    filo(c, "M96 200 C94 120 122 84 150 78", "rgba(200,255,220,.18)", 1.4);
  },
  esqueleto(c, S) {
    const hueso = "#d6cdb4", carne = "#7a8670", tela = mix(S.ban, "#08080a", 0.35);
    // capucha rota: el borde de abajo y los costados son tiras de tela
    relleno(c, "M80 236 C70 150 94 90 150 36 C206 90 230 150 220 236 L210 252 L200 234 L190 256 L176 238 L164 258 L150 240 L136 258 L124 238 L110 256 L100 234 L90 252 Z", cuero(c, 80, 36, 220, 256, tela), "#050506", 2.5);
    relleno(c, "M74 214 L62 250 L84 230 Z M226 214 L240 252 L216 230 Z", tela, "#050506", 1.4);
    filo(c, "M92 190 C88 126 112 80 150 46", "rgba(255,244,214,.16)", 1.5);
    c.strokeStyle = "rgba(0,0,0,.5)"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(184, 70); c.lineTo(194, 120); c.moveTo(112, 86); c.lineTo(104, 128); c.stroke();
    // hueco oscuro de la capucha y la cara chupada dentro
    relleno(c, "M108 204 C100 130 122 94 150 76 C178 94 200 130 192 204 Q150 230 108 204 Z", "#040306");
    relleno(c, "M117 150 C117 108 183 108 183 150 C183 178 177 196 168 216 L132 216 C123 196 117 178 117 150 Z", metal(c, 117, 108, 183, 216, carne), "#0b0d09", 1.6);
    c.fillStyle = "rgba(0,0,0,.32)"; c.beginPath(); c.ellipse(127, 180, 8, 20, 0.15, 0, 7); c.fill(); c.beginPath(); c.ellipse(173, 180, 8, 20, -0.15, 0, 7); c.fill();
    // hueso a la vista: la frente rota y el pómulo derecho
    relleno(c, "M119 140 C121 114 142 108 156 112 L150 124 L142 130 L148 142 L132 148 Z", metal(c, 119, 110, 156, 148, hueso), "#1a1810", 1.2);
    linea(c, "#5c5546", 1.2, 128, 118, 140, 136); linea(c, "#5c5546", 1.2, 140, 128, 150, 132);
    relleno(c, "M170 176 L184 154 L184 196 L172 212 L166 198 Z", metal(c, 166, 154, 184, 212, hueso), "#1a1810", 1.2);
    // cuencas hundidas con el brillo enfermizo
    relleno(c, "M122 150 C122 134 150 132 152 152 C152 166 124 168 122 150 Z", "#030205");
    relleno(c, "M154 152 C156 136 180 136 180 152 C180 164 156 166 154 152 Z", "#030205");
    ojo(S, 136, 152, 6, 6, "#c9f25a"); ojo(S, 167, 153, 4.6, 4.8, "#c9f25a");
    linea(c, "#0b0d09", 3, 120, 138, 152, 144); linea(c, "#0b0d09", 3, 156, 144, 182, 138);
    // sin nariz: un hueco, y la boca abierta con la mandíbula colgando
    relleno(c, "M150 168 L142 188 L150 183 L158 188 Z", "#030205");
    relleno(c, "M130 198 Q150 192 170 198 L168 222 Q150 244 132 222 Z", "#030205");
    c.fillStyle = hueso; for (let i = 0; i < 6; i++) { c.fillRect(132 + i * 6.4, 198 + Math.abs(i - 2.5) * 0.6, 4.6, 8 - Math.abs(i - 2.5)); }
    relleno(c, "M130 224 Q150 256 170 224 L166 240 Q150 258 134 240 Z", metal(c, 130, 224, 170, 258, hueso), "#1a1810", 1.4);
    c.fillStyle = hueso; for (let i = 0; i < 4; i++) c.fillRect(137 + i * 7.5, 216, 4.2, 6);
    // cicatriz cosida en la mejilla
    linea(c, "#0b0d09", 1.6, 124, 172, 140, 190);
    for (let i = 0; i < 4; i++) linea(c, "#0b0d09", 1.3, 127 + i * 4.6 - 3, 176 + i * 4.8 + 2, 127 + i * 4.6 + 3, 176 + i * 4.8 - 2);
    // mechones ralos que se escapan de la capucha
    c.strokeStyle = "#9a948a"; c.lineWidth = 1.3; c.lineCap = "round";
    [[118, 134, 104, 168, 108, 206], [122, 128, 110, 160, 118, 196], [182, 138, 196, 170, 192, 204]].forEach(p => { c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[2], p[3], p[4], p[5]); c.stroke(); });
    // los bordes de la capucha caen delante, sombreando la frente
    relleno(c, "M110 124 C112 100 134 84 150 80 C130 92 118 106 118 128 Z M190 124 C188 100 166 84 150 80 C170 92 182 106 182 128 Z", tela, "#050506", 1);
    relleno(c, "M114 118 Q150 94 186 118 L186 104 Q150 78 114 104 Z", "rgba(0,0,0,.55)");
  },
  archimago(c, S) {
    relleno(c, "M112 118 C112 108 188 108 188 118 L186 196 C172 220 128 220 114 196 Z", "#040307");
    ojo(S, 136, 150, 6, 2.2, "#d6e8ff"); ojo(S, 164, 150, 6, 2.2, "#d6e8ff");
    relleno(c, "M110 176 C106 232 128 292 150 334 C172 292 194 232 190 176 C172 202 128 202 110 176 Z", metal(c, 110, 176, 190, 334, "#e6e2da"), "#1a1814", 1.5);
    c.strokeStyle = "rgba(0,0,0,.2)"; c.lineWidth = 1; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(126 + i * 9, 196 + (i % 2) * 6); c.lineTo(146 + (i - 3) * 2, 300 - Math.abs(i - 2.5) * 8); c.stroke(); }
    relleno(c, "M42 116 C60 98 240 98 258 116 C240 140 60 140 42 116 Z", cuero(c, 40, 98, 260, 140, mix(S.ban, "#0b0914", 0.45)), "#050408", 2);
    relleno(c, "M94 112 C108 74 128 38 164 -14 C184 8 196 28 182 52 C200 72 208 92 206 112 Z", cuero(c, 90, -10, 210, 112, mix(S.ban, "#0b0914", 0.4)), "#050408", 2);
    relleno(c, "M96 104 L204 104 L206 116 L94 116 Z", S.oro, "#2c2006", 1);
    [[150, 60], [166, 30], [136, 84]].forEach(p => relleno(c, `M${p[0]} ${p[1] - 5} L${p[0] + 3} ${p[1]} L${p[0]} ${p[1] + 5} L${p[0] - 3} ${p[1]} Z`, S.oro));
  },
  ballestero(c, S) {
    const a = S.acero;
    relleno(c, "M98 156 C98 70 202 70 202 156 L210 200 L194 238 L150 248 L106 238 L90 200 Z", metal(c, 90, 70, 210, 248, a), "#08080a", 2.5);
    relleno(c, "M110 142 L190 142 L190 156 L110 156 Z", NEGRO); ojo(S, 134, 149, 7, 2, "#ffcf6a"); ojo(S, 166, 149, 7, 2, "#ffcf6a");
    linea(c, "rgba(0,0,0,.55)", 2, 150, 160, 150, 244); for (let i = 0; i < 4; i++) linea(c, "rgba(0,0,0,.4)", 1.6, 112 + i * 4, 176 + i * 14, 188 - i * 4, 176 + i * 14);
    relleno(c, "M92 140 L208 140 L214 152 L86 152 Z", S.oro, "#2c2006", 1);
    filo(c, "M108 138 C106 82 146 74 150 74", "rgba(255,244,214,.4)", 1.6);
  },
  mercenario(c, S) {
    // capucha de cuero ajustada que cae sobre el cuello
    relleno(c, "M92 158 C90 82 118 62 150 62 C182 62 210 82 208 158 C210 190 214 208 218 226 Q150 262 82 226 C86 208 90 190 92 158 Z", cuero(c, 88, 62, 212, 250, "#4a3422"), "#0a0705", 2.5);
    filo(c, "M100 150 C98 90 122 70 150 68", "rgba(255,230,190,.3)", 1.5);
    // el trozo de cara que queda a la vista: un óvalo bajo el pañuelo
    relleno(c, "M108 146 C108 118 192 118 192 146 C192 172 174 182 150 182 C126 182 108 172 108 146 Z", cuero(c, 108, 118, 192, 184, "#5a3d2c"), "#150c07", 1.5);
    // ojo izquierdo con ceja y cicatriz; el derecho tapado por un parche redondo con su correa
    relleno(c, "M117 140 Q132 134 146 141 Q132 150 117 144 Z", "#0a0705"); ojo(S, 132, 142, 6, 2.2, "#ffd24a");
    linea(c, "#2a1810", 3, 116, 132, 146, 134);
    linea(c, "#b0584c", 1.8, 122, 128, 134, 158); linea(c, "rgba(0,0,0,.5)", 0.8, 124, 128, 136, 158);
    c.strokeStyle = "#140d0a"; c.lineWidth = 2.2; c.beginPath(); c.moveTo(108, 124); c.quadraticCurveTo(150, 118, 192, 132); c.stroke();
    c.fillStyle = "#090606"; c.beginPath(); c.ellipse(168, 144, 15, 13, 0.25, 0, 7); c.fill();
    c.strokeStyle = "rgba(255,230,190,.14)"; c.lineWidth = 1; c.beginPath(); c.ellipse(168, 144, 15, 13, 0.25, Math.PI * 1.1, Math.PI * 1.7); c.stroke();
    // pañuelo sobre nariz y boca
    relleno(c, "M104 166 C124 156 176 156 196 166 C196 190 190 212 184 226 Q150 246 116 226 C110 212 104 190 104 166 Z", cuero(c, 104, 156, 196, 244, "#2e2622"), "#080605", 2);
    c.strokeStyle = "rgba(0,0,0,.5)"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(122, 172); c.quadraticCurveTo(150, 186, 178, 172); c.stroke();
    c.beginPath(); c.moveTo(130, 200); c.quadraticCurveTo(150, 210, 170, 200); c.stroke();
    // pañuelo de cabeza rojo, siguiendo la curva del cráneo, con el nudo cayendo a un lado
    relleno(c, "M90 126 C104 90 196 90 210 126 L208 140 C190 122 110 122 92 140 Z", cuero(c, 90, 90, 210, 140, "#9a2e26"), "#1a0505", 1.5);
    filo(c, "M100 112 C120 98 180 98 200 112", "rgba(255,200,180,.3)", 1.3);
    relleno(c, "M96 128 C80 128 66 138 60 156 C76 152 88 150 100 142 Z", "#7a2019", "#1a0505", 1.2);
    relleno(c, "M98 132 C90 150 86 166 90 180 C98 168 104 154 106 138 Z", "#7a2019", "#1a0505", 1.2);
  },
  sanador(c, S) {
    c.strokeStyle = "rgba(240,210,120,.5)"; c.lineWidth = 2; c.beginPath(); c.arc(150, 142, 100, 0, 7); c.stroke();
    relleno(c, "M88 228 C82 112 118 60 150 52 C182 60 218 112 212 228 Q150 256 88 228 Z", cuero(c, 80, 50, 220, 250, "#d9d2c0"), "#1c1810", 2.5);
    relleno(c, "M124 108 Q150 88 176 108 L174 170 Q150 218 126 170 Z", metal(c, 124, 90, 176, 214, "#d6b25a"), "#2a1f08", 1.5);
    relleno(c, "M132 138 Q142 132 146 142 Q140 148 132 144 Z M168 138 Q158 132 154 142 Q160 148 168 144 Z", "#150f06");
    ojo(S, 139, 141, 3, 1.4, "#ffe9a6"); ojo(S, 161, 141, 3, 1.4, "#ffe9a6");
    linea(c, "#2a1f08", 1.4, 150, 148, 148, 168); relleno(c, "M142 182 Q150 187 158 182 Q150 190 142 182 Z", "#4a2e0a");
    disco(c, S.ban, 150, 112, 3);
    filo(c, "M98 200 C94 124 124 72 150 60", "rgba(255,255,255,.35)", 1.5);
  },
  eco(c, S) {
    c.save(); c.globalAlpha = 0.72;
    relleno(c, "M88 228 C82 116 118 64 150 56 C182 64 218 116 212 228 C196 250 176 238 160 256 C146 244 126 262 110 244 C100 244 92 238 88 228 Z", cuero(c, 80, 56, 220, 260, "#8fb8c8"), "rgba(200,240,255,.4)", 1.5);
    relleno(c, "M112 206 C106 134 130 100 150 88 C170 100 194 134 188 206 Q150 226 112 206 Z", "#04141a");
    c.restore();
    ojo(S, 136, 152, 7, 3, "#e9fbff"); ojo(S, 164, 152, 7, 3, "#e9fbff");
    c.strokeStyle = "rgba(190,235,255,.35)"; c.lineWidth = 1.4; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(150, 238, 60 + i * 24, 12 + i * 5, 0, 0, 7); c.stroke(); }
  },
  lider(c, S) {
    const a = S.acero;
    relleno(c, "M104 104 Q104 72 150 68 Q196 72 196 104 L196 196 Q196 218 150 226 Q104 218 104 196 Z", metal(c, 98, 70, 202, 226, a), "#09090b", 2.5);
    relleno(c, "M110 128 L190 128 L190 142 L110 142 Z", NEGRO); relleno(c, "M110 142 L124 142 L150 186 L176 142 L190 142 L152 196 L148 196 Z", NEGRO);
    ojo(S, 130, 135, 8, 2.4, "#ff5a3a"); ojo(S, 170, 135, 8, 2.4, "#ff5a3a");
    relleno(c, "M102 98 L198 98 L198 112 L102 112 Z", S.oro, "#2c2006", 1);
    relleno(c, "M102 98 L108 54 L124 88 L138 40 L150 84 L162 40 L176 88 L192 54 L198 98 Z", metal(c, 100, 40, 200, 100, S.oro), "#2c2006", 1.5);
    [[108, 54], [138, 40], [162, 40], [192, 54]].forEach(p => disco(c, S.ban, p[0], p[1] + 2, 2.4));
    relleno(c, "M104 96 C84 70 84 34 108 12 C98 40 106 66 118 84 Z M196 96 C216 70 216 34 192 12 C202 40 194 66 182 84 Z", metal(c, 80, 10, 220, 96, "#6b5a46"), "#0a0705", 1.5);
  },
  salvaje(c, S) {
    const pel = S.pelaje;
    relleno(c, "M104 98 L96 36 L142 76 Z M196 98 L204 36 L158 76 Z", osc(pel, 0.3), "#050304", 2);
    relleno(c, "M94 158 C88 88 120 62 150 62 C180 62 212 88 206 158 C202 202 178 236 150 244 C122 236 98 202 94 158 Z", cuero(c, 90, 62, 210, 244, pel), "#050304", 2.5);
    relleno(c, "M118 176 C118 160 182 160 182 176 C184 210 166 234 150 238 C134 234 116 210 118 176 Z", cuero(c, 118, 160, 182, 238, cla(pel, 0.18)), "#080506", 1.5);
    relleno(c, "M138 176 L162 176 L158 190 L142 190 Z", NEGRO);
    relleno(c, "M122 130 L144 142 L142 150 L120 138 Z M178 130 L156 142 L158 150 L180 138 Z", NEGRO);
    ojo(S, 133, 141, 8, 2.8, "#ffd24a"); ojo(S, 167, 141, 8, 2.8, "#ffd24a");
    relleno(c, "M128 214 L134 192 L140 214 Z M160 214 L166 192 L172 214 Z", "#efe6cf", "#0a0806", 1);
    linea(c, "rgba(0,0,0,.5)", 1.5, 150, 190, 150, 226);
    linea(c, "rgba(255,244,214,.14)", 1.2, 108, 120, 120, 90);
  }
};
const CUERPO = {
  guerrero(c, S) { cuerpoPiel(c, S, "#463a2e"); hombrerasPlaca(c, S, S.acero, false); },
  paladin(c, S) { hombrerasPlaca(c, S, S.acero, true); tabardo(c, S, 24); },
  caballero(c, S) { hombrerasPlaca(c, S, S.acero, true); tabardo(c, S, 14); },
  lider(c, S) { relleno(c, "M16 380 L28 250 C70 214 230 214 272 250 L284 380 Z", cuero(c, 20, 220, 280, 380, osc(S.ban, 0.2)), "#0a0305", 2); hombrerasPlaca(c, S, S.acero, true); cuerpoPielCuello(c, S); },
  cazador(c, S) { cuerpoCuero(c, S, "#4a3722"); },
  picaro(c, S) { cuerpoCuero(c, S, "#202a22"); relleno(c, "M108 262 L122 262 L126 308 L104 308 Z", metal(c, 104, 262, 126, 308, "#6a6e72"), "#050505", 1); relleno(c, "M178 262 L192 262 L196 308 L174 308 Z", metal(c, 174, 262, 196, 308, "#6a6e72"), "#050505", 1); },
  ballestero(c, S) { cuerpoCuero(c, S, "#3a3d33"); hombrerasPlaca(c, S, S.acero, false); },
  mercenario(c, S) { cuerpoCuero(c, S, "#4d3a28"); relleno(c, "M40 270 C38 224 88 214 106 244 L98 330 L32 312 Z", metal(c, 36, 214, 106, 330, S.acero), "#0a0a0c", 2); linea(c, "#8a2a24", 12, 64, 258, 232, 350); },
  arcanista(c, S) { cuerpoTunica(c, S, mix(S.ban, "#0c0a16", 0.25), 7); },
  archimago(c, S) { cuerpoTunica(c, S, mix(S.ban, "#0c0a16", 0.3), 9); },
  sanador(c, S) { cuerpoTunica(c, S, "#cfc8b4", 7); },
  eco(c, S) { c.save(); c.globalAlpha = 0.6; cuerpoTunica(c, S, "#7ea0b2", 6); c.restore(); },
  esqueleto(c, S) { cuerpoHueso(c, S); },
  salvaje(c, S) { cuerpoPiel(c, S, S.pelaje); }
};
function cuerpoPielCuello(c, S) { c.fillStyle = "#e8e2d0"; for (let i = 0; i < 9; i++) { const x = 70 + i * 20; c.beginPath(); c.moveTo(x, 236 + Math.abs(i - 4) * 4); c.lineTo(x + 10, 262 + Math.abs(i - 4) * 4); c.lineTo(x + 20, 236 + Math.abs(i - 4) * 4); c.fill(); } }


/* =============================================================================
   ASPECTO POR EJÉRCITO. Cada tropa de cada ejército tiene su cabeza y su cuerpo, a juego con su figura
   del mapa: el sombrero del matón de Nikaalia, el yelmo con cresta del legionario, la cabeza de hormiga
   de Mravec... Las cabezas siguen la regla de siempre: casi nadie enseña la cara.
   o: opciones de la receta (colores, adornos).
============================================================================= */
const sombraCara = (c, S, o, y0) => { relleno(c, `M112 ${y0 || 122} C112 108 188 108 188 ${y0 || 122} L186 196 C172 222 128 222 114 196 Z`, "#050407"); };
const dosOjos = (S, y, col, rx, ry) => { ojo(S, 135, y, rx || 6.5, ry || 2.3, col); ojo(S, 165, y, rx || 6.5, ry || 2.3, col); };
const CABEZA2 = {
  /* Adam: yelmo cerrado plateado con ribetes verdes, una hoja de acebo en la frente y un penacho largo de pelo verde */
  adam(c, S, o) {
    const m = o.metal || "#dbe1e6", v = o.verde || "#1f9a66";
    relleno(c, "M150 62 C178 18 240 24 254 80 C266 132 244 196 258 262 C228 222 222 156 214 116 C206 86 184 78 160 82 Z", cuero(c, 150, 20, 266, 262, v), "#062a1a", 1.6);
    for (let i = 0; i < 5; i++) filo(c, `M${168 + i * 6} ${74 + i * 4} C${206 + i * 4} ${60 + i * 6} ${226 + i * 3} ${120 + i * 8} ${228 + i * 4} ${190 + i * 10}`, "rgba(200,255,220,.22)", 1.2);
    relleno(c, "M104 120 C104 72 128 56 150 56 C172 56 196 72 196 120 L198 208 Q150 238 102 208 Z", metal(c, 100, 56, 200, 238, m), "#09090b", 2.5);
    relleno(c, "M145 60 L155 60 L157 212 L143 212 Z", metal(c, 143, 60, 157, 212, cla(m, 0.2)), "rgba(0,0,0,.45)", 1);
    relleno(c, "M110 136 L190 136 L188 147 L112 147 Z", NEGRO);
    ojo(S, 130, 141, 8, 2.4, o.ojo || "#dff6ea"); ojo(S, 170, 141, 8, 2.4, o.ojo || "#dff6ea");
    [[124, 172], [132, 184], [124, 196], [176, 172], [168, 184], [176, 196]].forEach(q => disco(c, NEGRO, q[0], q[1], 2.2));
    c.strokeStyle = v; c.lineWidth = 3.4; c.lineCap = "round";
    c.beginPath(); c.moveTo(106, 124); c.quadraticCurveTo(150, 106, 194, 124); c.stroke();
    c.beginPath(); c.moveTo(104, 202); c.quadraticCurveTo(150, 226, 196, 202); c.stroke();
    relleno(c, "M150 84 L156 92 L164 94 L158 100 L160 110 L150 104 L140 110 L142 100 L136 94 L144 92 Z", v, "#062a1a", 1);
    filo(c, "M110 112 C110 78 132 64 146 62", "rgba(255,255,255,.5)", 1.8);
  },
  /* El dragón pálido (Rykerd): cabeza larga y lisa, cresta de cuernos, placas de roca en la frente y dos ojos fijos */
  dragon(c, S, o) {
    const p = o.piel || "#cfc0ca", sb = osc(p, 0.38), roca = "#4f474e";
    relleno(c, "M118 96 C102 58 88 32 64 14 C94 26 118 48 132 84 Z", metal(c, 64, 14, 132, 96, sb), "#140c12", 1.6);
    relleno(c, "M182 96 C198 58 212 32 236 14 C206 26 182 48 168 84 Z", metal(c, 168, 14, 236, 96, sb), "#140c12", 1.6);
    relleno(c, "M136 82 C138 52 146 30 150 16 C154 30 162 52 164 82 Z", metal(c, 136, 16, 164, 82, sb), "#140c12", 1.4);
    relleno(c, "M96 122 C96 84 124 68 150 68 C176 68 204 84 204 122 C204 162 188 196 172 226 Q150 252 128 226 C112 196 96 162 96 122 Z", metal(c, 96, 68, 204, 252, p), "#160e14", 2.5);
    for (let i = 0; i < 6; i++) { const y = 176 + i * 9; c.strokeStyle = "rgba(60,40,52,.35)"; c.lineWidth = 1.2; c.beginPath(); c.arc(150, y, 24 - i * 2.6, 0.3, Math.PI - 0.3); c.stroke(); }
    relleno(c, "M112 104 L134 96 L142 114 L120 120 Z M188 104 L166 96 L158 114 L180 120 Z", metal(c, 112, 96, 188, 120, roca), "#0e0a0c", 1.2);
    relleno(c, "M112 146 Q128 136 144 148 Q128 160 112 152 Z M188 146 Q172 136 156 148 Q172 160 188 152 Z", "#1a1216");
    ojo(S, 129, 149, 9, 3.4, o.ojo || "#ff9a3a"); ojo(S, 171, 149, 9, 3.4, o.ojo || "#ff9a3a");
    linea(c, "#3a2a30", 1.8, 140, 214, 146, 220); linea(c, "#3a2a30", 1.8, 160, 214, 154, 220);
    relleno(c, "M126 228 Q150 242 174 228 L170 236 Q150 250 130 236 Z", "#2a1a22");
    filo(c, "M104 140 C102 100 126 76 150 72", "rgba(255,240,250,.45)", 1.6);
  },
  capacete(c, S, o) {
    relleno(c, "M100 150 L200 150 L212 236 Q150 262 88 236 Z", cuero(c, 88, 150, 212, 258, "#3b3f46"), "#08080a", 2);
    c.strokeStyle = "rgba(0,0,0,.45)"; c.lineWidth = 1; for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(96 + i * 3, 166 + i * 11); c.lineTo(204 - i * 3, 166 + i * 11); c.stroke(); }
    relleno(c, "M118 138 L182 138 L178 206 Q150 226 122 206 Z", "#070605"); dosOjos(S, 158, o.ojo || "#ffc86a");
    relleno(c, "M110 142 Q108 70 150 64 Q192 70 190 142 Z", metal(c, 104, 64, 196, 144, S.acero), "#08080a", 2.5);
    relleno(c, "M64 150 Q150 112 236 150 L226 160 Q150 136 74 160 Z", metal(c, 64, 118, 236, 160, S.acero), "#08080a", 2.2);
    filo(c, "M116 132 Q116 78 150 70", "rgba(255,244,214,.42)", 1.6); filo(c, "M72 150 Q150 118 228 150", "rgba(255,244,214,.3)", 1.3);
  },
  sombreroAla(c, S, o) {
    const t = o.tela || "#3a2e22";
    sombraCara(c, S, o); dosOjos(S, 150, o.ojo || "#ffcf6a");
    relleno(c, "M104 166 C124 156 176 156 196 166 C196 192 190 214 184 228 Q150 248 116 228 C110 214 104 192 104 166 Z", cuero(c, 104, 156, 196, 246, osc(t, 0.25)), "#080605", 2);
    c.strokeStyle = "rgba(0,0,0,.45)"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(122, 176); c.quadraticCurveTo(150, 190, 178, 176); c.stroke();
    relleno(c, "M28 128 Q150 86 272 128 Q260 146 150 122 Q40 146 28 128 Z", cuero(c, 28, 90, 272, 146, t), "#070504", 2.4);
    relleno(c, "M100 116 Q104 44 150 40 Q196 44 200 116 Q150 100 100 116 Z", cuero(c, 100, 40, 200, 118, cla(t, 0.07)), "#070504", 2.4);
    relleno(c, "M100 104 Q150 88 200 104 L200 116 Q150 100 100 116 Z", S.ban, "#120406", 1);
    filo(c, "M38 126 Q150 92 262 126", "rgba(255,240,210,.22)", 1.4);
    if (o.pluma) relleno(c, "M186 100 C214 60 250 40 276 44 C250 62 232 84 206 112 Z", cuero(c, 186, 40, 276, 112, S.col), "#120406", 1.5);
  },
  plumas(c, S, o) {
    sombraCara(c, S, o); dosOjos(S, 150, o.ojo || "#ffd24a");
    relleno(c, "M104 166 C124 156 176 156 196 166 C196 192 190 214 184 228 Q150 248 116 228 C110 214 104 192 104 166 Z", cuero(c, 104, 156, 196, 246, "#2e2622"), "#080605", 2);
    relleno(c, "M46 122 C70 84 230 70 262 110 C240 132 80 150 46 122 Z", cuero(c, 46, 76, 262, 146, S.ban), "#0a0504", 2.4);
    relleno(c, "M92 114 C96 66 204 56 212 104 C180 118 124 124 92 114 Z", cuero(c, 92, 60, 212, 122, S.col), "#0a0504", 2.2);
    [112, 134, 158, 182].forEach(x => linea(c, osc(S.col, 0.55), 3, x, 76, x - 4, 114));
    relleno(c, "M96 96 C60 60 30 20 34 -6 C56 22 84 52 116 84 Z", metal(c, 30, -6, 116, 96, "#f2ead6"), "#2a251c", 1.5);
    relleno(c, "M108 90 C84 50 78 16 90 -10 C98 24 112 54 128 82 Z", cuero(c, 78, -10, 128, 90, S.col), "#120406", 1.5);
  },
  morrion(c, S, o) {
    const m = o.metal || S.acero;
    sombraCara(c, S, o, 132); dosOjos(S, 154, o.ojo || "#ffd24a");
    relleno(c, "M104 170 C124 160 176 160 196 170 C196 194 190 214 184 228 Q150 248 116 228 C110 214 104 194 104 170 Z", cuero(c, 104, 160, 196, 246, "#2e2622"), "#080605", 2);
    relleno(c, "M104 140 Q102 62 150 54 Q198 62 196 140 Z", metal(c, 100, 54, 200, 142, m), "#08080a", 2.5);
    relleno(c, "M52 154 Q150 104 248 154 Q150 132 52 154 Z", metal(c, 52, 108, 248, 156, m), "#08080a", 2.2);
    relleno(c, "M142 58 Q150 20 158 58 L156 134 L144 134 Z", metal(c, 142, 20, 158, 134, cla(m, 0.1)), "#08080a", 1.5);
    filo(c, "M110 132 Q110 72 148 60", "rgba(255,244,214,.42)", 1.6);
  },
  granYelmo(c, S, o) {
    const m = o.metal || "#c9ccd0";
    if (o.halo) { c.strokeStyle = "rgba(240,210,120,.75)"; c.lineWidth = 5; c.beginPath(); c.ellipse(150, 52, 76, 18, 0, 0, 7); c.stroke(); }
    relleno(c, "M102 74 L198 74 L204 214 Q150 240 96 214 Z", metal(c, 96, 74, 204, 236, m), "#09090b", 2.5);
    relleno(c, "M106 56 L194 56 L198 76 L102 76 Z", metal(c, 102, 56, 198, 76, cla(m, 0.12)), "#09090b", 2);
    relleno(c, "M110 132 L190 132 L190 144 L110 144 Z", NEGRO); relleno(c, "M144 96 L156 96 L156 206 L144 206 Z", NEGRO);
    ojo(S, 128, 138, 8, 2.6, o.ojo || "#ffe08a"); ojo(S, 172, 138, 8, 2.6, o.ojo || "#ffe08a");
    [[120, 170], [128, 184], [120, 198], [180, 170], [172, 184], [180, 198]].forEach(p => disco(c, NEGRO, p[0], p[1], 2.2));
    c.strokeStyle = S.oro; c.lineWidth = 2; c.strokeRect(108, 130, 84, 16);
    filo(c, "M108 84 L104 204", "rgba(255,255,255,.4)", 1.6);
  },
  cogulla(c, S, o) {
    const t = o.tela || "#2a2622";
    relleno(c, "M84 232 C76 122 116 60 150 48 C184 60 224 122 216 232 C190 258 110 258 84 232 Z", cuero(c, 80, 48, 220, 256, t), "#060505", 2.5);
    relleno(c, "M112 212 C104 136 128 100 150 90 C172 100 196 136 188 212 Q150 234 112 212 Z", "#040305");
    dosOjos(S, 156, o.ojo || "#ffb86a", 6, 2.2);
    filo(c, "M96 204 C92 126 124 76 150 58", "rgba(255,244,214,.2)", 1.5);
    if (o.cuerda) { linea(c, "#8a7a5a", 3.5, 108, 240, 192, 240); linea(c, "#8a7a5a", 3, 150, 240, 146, 262); }
    if (o.sol) { disco(c, S.oro, 150, 76, 5); for (let i = 0; i < 8; i++) linea(c, S.oro, 1.4, 150 + Math.cos(i * 0.785) * 8, 76 + Math.sin(i * 0.785) * 8, 150 + Math.cos(i * 0.785) * 13, 76 + Math.sin(i * 0.785) * 13); }
  },
  fedora(c, S, o) {
    const t = o.tela || "#1d1b24";
    // melena larga por detrás (Ottavia)
    if (o.melena) relleno(c, "M96 112 C70 170 72 250 90 310 L124 300 C112 246 112 190 118 140 Z M204 112 C230 170 228 250 210 310 L176 300 C188 246 188 190 182 140 Z", cuero(c, 70, 112, 230, 310, o.melena), "#050304", 2);
    // cuello del abrigo subido
    relleno(c, "M92 250 L112 178 L150 214 L188 178 L208 250 Q150 270 92 250 Z", cuero(c, 92, 178, 208, 266, cla(t, 0.08)), "#050407", 2);
    sombraCara(c, S, o, 126);
    ojo(S, 135, 152, 6.5, 2, o.ojo || "#ff9a5a"); ojo(S, 165, 152, 6.5, 2, o.ojo || "#ff9a5a");
    if (o.bufanda) relleno(c, "M106 168 C126 160 174 160 194 168 L190 226 Q150 246 110 226 Z", cuero(c, 106, 160, 194, 244, S.col), "#120406", 1.8);
    relleno(c, "M30 132 Q150 96 270 124 Q262 144 150 128 Q44 150 30 132 Z", cuero(c, 30, 98, 270, 148, t), "#040305", 2.4);
    relleno(c, "M98 120 C96 60 124 44 140 52 Q150 62 160 50 C180 42 204 62 202 118 Q150 106 98 120 Z", cuero(c, 96, 44, 204, 120, cla(t, 0.06)), "#040305", 2.4);
    relleno(c, "M98 106 Q150 92 202 104 L202 118 Q150 106 98 120 Z", S.col, "#120406", 1);
    filo(c, "M40 130 Q150 100 262 124", "rgba(255,240,220,.2)", 1.4);
    if (o.cigarro) { linea(c, "#e9e4da", 3, 168, 196, 196, 204); disco(c, "#ff8a3a", 198, 205, 3.2); S.ojos.push({ x: 198, y: 205, rx: 3, ry: 3, col: "#ff8a3a" }); }
  },
  gafas(c, S, o) {
    const cuero0 = o.cuero || "#4a3722";
    relleno(c, "M94 150 C92 84 120 62 150 62 C180 62 208 84 206 150 C208 196 196 226 150 240 C104 226 92 196 94 150 Z", cuero(c, 92, 62, 208, 240, cuero0), "#0a0705", 2.5);
    linea(c, osc(cuero0, 0.5), 8, 94, 142, 206, 142);
    [[130, 142], [170, 142]].forEach(p => { disco(c, "#17130f", p[0], p[1], 20); c.strokeStyle = "#c79a44"; c.lineWidth = 4; c.beginPath(); c.arc(p[0], p[1], 20, 0, 7); c.stroke(); disco(c, "#06100f", p[0], p[1], 14); });
    ojo(S, 130, 142, 9, 9, o.ojo || "#9be8ff"); ojo(S, 170, 142, 9, 9, o.ojo || "#9be8ff");
    relleno(c, "M118 178 L182 178 L176 226 Q150 240 124 226 Z", cuero(c, 118, 178, 182, 238, "#2a241e"), "#070504", 2);
    [[136, 198], [150, 204], [164, 198]].forEach(p => disco(c, "#0a0806", p[0], p[1], 3));
    disco(c, "#5a4a36", 118, 204, 9); disco(c, "#5a4a36", 182, 204, 9);
    filo(c, "M102 132 C104 92 124 72 150 68", "rgba(255,230,190,.28)", 1.5);
  },
  kasa(c, S, o) {
    const p = o.paja || "#c9a964";
    sombraCara(c, S, o, 130); dosOjos(S, 164, o.ojo || "#ffd98a", 6, 2);
    relleno(c, "M106 180 C126 172 174 172 194 180 L188 230 Q150 248 112 230 Z", cuero(c, 106, 172, 194, 246, osc(S.ban, 0.1)), "#080605", 2);
    relleno(c, "M22 154 L150 44 L278 154 Q150 128 22 154 Z", metal(c, 22, 44, 278, 156, p), "#1a1408", 2.5);
    c.strokeStyle = "rgba(60,40,10,.4)"; c.lineWidth = 1.2; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(150, 46); c.lineTo(40 + i * 27.5, 148 - Math.abs(i - 4) * 2); c.stroke(); }
    c.strokeStyle = "rgba(60,40,10,.3)"; [0.35, 0.6, 0.82].forEach(f => { c.beginPath(); c.moveTo(150 - 128 * f, 44 + 110 * f); c.quadraticCurveTo(150, 44 + 110 * f - 22 * f, 150 + 128 * f, 44 + 110 * f); c.stroke(); });
    disco(c, osc(p, 0.4), 150, 46, 5);
  },
  cinta(c, S, o) {
    relleno(c, "M100 150 C98 92 122 70 150 70 C178 70 202 92 200 150 C200 192 184 226 150 238 C116 226 100 192 100 150 Z", cuero(c, 100, 70, 200, 238, "#17131a"), "#050407", 2.5);
    relleno(c, "M112 136 L188 136 L186 160 L114 160 Z", cuero(c, 112, 136, 188, 160, "#5a3d2c"), "#150c07", 1.2);
    relleno(c, "M118 144 Q134 138 146 146 Q134 154 118 150 Z M182 144 Q166 138 154 146 Q166 154 182 150 Z", "#0a0705");
    ojo(S, 133, 146, 6, 2.2, o.ojo || "#ffe0a0"); ojo(S, 167, 146, 6, 2.2, o.ojo || "#ffe0a0");
    relleno(c, "M110 166 C130 158 170 158 190 166 L184 222 Q150 240 116 222 Z", cuero(c, 110, 158, 190, 238, osc(S.ban, 0.05)), "#080605", 2);
    relleno(c, "M98 112 Q150 96 202 112 L202 128 Q150 112 98 128 Z", S.col, "#120406", 1.4);
    relleno(c, "M98 116 C74 116 56 128 46 150 C66 144 82 140 100 130 Z", S.col, "#120406", 1.2); relleno(c, "M98 124 C84 144 78 162 82 178 C92 164 100 148 104 132 Z", osc(S.col, 0.2), "#120406", 1.2);
    relleno(c, "M136 72 C130 44 142 26 158 24 C170 30 172 52 164 72 Z", "#17131a", "#050407", 2);
    linea(c, S.col, 3, 138, 62, 164, 62);
  },
  kabuto(c, S, o) {
    const m = o.metal || "#2b2a30", mas = o.mascara || "#8a1f1f";
    c.strokeStyle = S.oro; c.lineWidth = 7; c.lineCap = "round"; c.beginPath(); c.moveTo(126, 78); c.quadraticCurveTo(70, 50, 82, -6); c.moveTo(174, 78); c.quadraticCurveTo(230, 50, 218, -6); c.stroke();
    relleno(c, "M98 150 Q96 68 150 60 Q204 68 202 150 Z", metal(c, 96, 60, 204, 152, m), "#050506", 2.5);
    [[96, 150, 60, 214, 100, 226], [204, 150, 240, 214, 200, 226]].forEach(p => relleno(c, `M${p[0]} ${p[1]} L${p[2]} ${p[3]} L${p[4]} ${p[5]} Z`, metal(c, p[2], p[1], p[4], p[5], m), "#050506", 2));
    relleno(c, "M96 136 Q150 118 204 136 L204 152 Q150 136 96 152 Z", S.oro, "#2c2006", 1);
    relleno(c, "M110 152 L190 152 L186 214 Q150 244 114 214 Z", metal(c, 110, 152, 190, 240, mas), "#1a0505", 2);
    relleno(c, "M118 158 L144 166 L142 176 L120 170 Z M182 158 L156 166 L158 176 L180 170 Z", NEGRO);
    ojo(S, 132, 168, 7, 2.6, o.ojo || "#ffd24a"); ojo(S, 168, 168, 7, 2.6, o.ojo || "#ffd24a");
    relleno(c, "M128 206 Q150 196 172 206 L168 220 Q150 212 132 220 Z", NEGRO);
    c.fillStyle = "#e8e0cb"; [[134, 207], [144, 205], [156, 205], [166, 207]].forEach(p => { c.beginPath(); c.moveTo(p[0] - 3, p[1]); c.lineTo(p[0], p[1] + 10); c.lineTo(p[0] + 3, p[1]); c.fill(); });
    filo(c, "M104 140 Q104 80 148 66", "rgba(255,244,214,.35)", 1.6);
  },
  barbaro(c, S, o) {
    const piel = o.cara || "#b08a68", pelo = o.pelo || "#3a2c20";
    relleno(c, "M82 240 C70 150 92 84 150 62 C208 84 230 150 218 240 C200 262 100 262 82 240 Z", cuero(c, 80, 62, 220, 260, pelo), "#050304", 2.5);
    relleno(c, "M106 150 C106 104 194 104 194 150 C194 196 176 222 150 230 C124 222 106 196 106 150 Z", cuero(c, 106, 104, 194, 230, piel), "#150c07", 1.8);
    relleno(c, "M108 138 Q150 128 192 138 L192 158 Q150 148 108 158 Z", S.col, null);
    relleno(c, "M116 142 Q134 136 146 146 Q134 156 116 150 Z M184 142 Q166 136 154 146 Q166 156 184 150 Z", "#0a0705");
    ojo(S, 132, 147, 6, 2.4, o.ojo || "#ffd24a"); ojo(S, 168, 147, 6, 2.4, o.ojo || "#ffd24a");
    linea(c, osc(piel, 0.55), 2, 150, 156, 146, 180);
    linea(c, osc(piel, 0.6), 2.4, 132, 200, 168, 200);
    if (o.barba !== false) relleno(c, "M116 204 C132 196 168 196 184 204 C186 236 170 262 150 270 C130 262 114 236 116 204 Z", cuero(c, 116, 196, 184, 268, pelo), "#050304", 2);
    [[92, 150, 78, 250], [208, 150, 222, 250]].forEach(p => { linea(c, osc(pelo, 0.3), 9, p[0], p[1], p[2], p[3]); linea(c, S.oro, 3, p[2] - 5, p[3] - 22, p[2] + 5, p[3] - 22); });
    if (o.cuernos) { relleno(c, "M100 96 Q150 78 200 96 L200 116 Q150 98 100 116 Z", metal(c, 100, 80, 200, 116, S.acero), "#08080a", 2); relleno(c, "M106 96 C72 78 62 40 78 8 C88 44 106 66 124 84 Z M194 96 C228 78 238 40 222 8 C212 44 194 66 176 84 Z", metal(c, 60, 8, 240, 96, "#e8e0cb"), "#1a1810", 1.8); }
    filo(c, "M96 200 C92 130 116 84 150 70", "rgba(255,244,214,.14)", 1.4);
  },
  craneoCiervo(c, S, o) {
    const h = "#d6cdb4";
    c.strokeStyle = h; c.lineWidth = 7; c.lineCap = "round"; c.lineJoin = "round";
    c.beginPath(); c.moveTo(128, 92); c.lineTo(104, 40); c.lineTo(70, 22); c.moveTo(104, 40); c.lineTo(110, 0); c.moveTo(88, 31); c.lineTo(64, 52); c.moveTo(172, 92); c.lineTo(196, 40); c.lineTo(230, 22); c.moveTo(196, 40); c.lineTo(190, 0); c.moveTo(212, 31); c.lineTo(236, 52); c.stroke();
    relleno(c, "M84 236 C76 150 96 96 150 84 C204 96 224 150 216 236 C196 258 104 258 84 236 Z", cuero(c, 80, 84, 220, 256, "#3a2c20"), "#050304", 2.5);
    relleno(c, "M116 94 C116 80 184 80 184 94 L178 170 L164 246 L150 262 L136 246 L122 170 Z", metal(c, 116, 80, 184, 262, h), "#1a1810", 2);
    relleno(c, "M122 124 C122 108 146 108 146 126 C146 142 124 142 122 124 Z M154 126 C154 108 178 108 178 124 C176 142 154 142 154 126 Z", "#030205");
    ojo(S, 134, 126, 5.5, 5.5, o.ojo || "#9af27a"); ojo(S, 166, 126, 5.5, 5.5, o.ojo || "#9af27a");
    relleno(c, "M144 196 L150 226 L156 196 Z", "#030205"); linea(c, "#5c5546", 1.4, 150, 150, 150, 190);
    [[126, 176], [174, 176]].forEach(p => linea(c, "#5c5546", 1.3, p[0], p[1], p[0] + (p[0] < 150 ? 8 : -8), p[1] + 30));
  },
  bestia(c, S, o) {
    const p = o.pelo || "#4a3626";
    c.strokeStyle = o.cuerno || "#e8e0cb"; c.lineWidth = 12; c.lineCap = "round"; c.beginPath(); c.moveTo(110, 96); c.quadraticCurveTo(44, 84, 40, 22); c.moveTo(190, 96); c.quadraticCurveTo(256, 84, 260, 22); c.stroke();
    c.strokeStyle = "rgba(0,0,0,.25)"; c.lineWidth = 3; c.beginPath(); c.moveTo(112, 100); c.quadraticCurveTo(50, 90, 44, 30); c.stroke();
    relleno(c, "M84 150 C80 88 116 62 150 62 C184 62 220 88 216 150 C214 206 186 252 150 262 C114 252 86 206 84 150 Z", cuero(c, 80, 62, 220, 262, p), "#050304", 2.5);
    c.fillStyle = cla(p, 0.14); for (let i = 0; i < 9; i++) { const x = 106 + i * 11; c.beginPath(); c.moveTo(x, 70 + Math.abs(i - 4) * 3); c.lineTo(x + 5, 96 + Math.abs(i - 4) * 3); c.lineTo(x + 10, 70 + Math.abs(i - 4) * 3); c.fill(); }
    relleno(c, "M116 188 C116 170 184 170 184 188 C186 226 170 254 150 258 C130 254 114 226 116 188 Z", cuero(c, 116, 170, 184, 258, cla(p, 0.2)), "#080506", 1.6);
    relleno(c, "M132 216 Q150 206 168 216 L164 232 Q150 240 136 232 Z", NEGRO); disco(c, "#c79a44", 150, 244, 9); disco(c, cla(p, 0.2), 150, 241, 6);
    relleno(c, "M112 138 L142 150 L140 160 L110 148 Z M188 138 L158 150 L160 160 L190 148 Z", NEGRO);
    ojo(S, 128, 149, 8, 3, o.ojo || "#ffb03a"); ojo(S, 172, 149, 8, 3, o.ojo || "#ffb03a");
  },
  tricornio(c, S, o) {
    const t = o.tela || "#22242c";
    sombraCara(c, S, o, 130); dosOjos(S, 156, o.ojo || "#ffcf6a");
    relleno(c, "M104 172 C124 162 176 162 196 172 C196 196 190 216 184 230 Q150 250 116 230 C110 216 104 196 104 172 Z", cuero(c, 104, 162, 196, 248, o.panuelo ? S.col : "#2e2622"), "#080605", 2);
    relleno(c, "M24 136 C70 150 110 104 150 60 C190 104 230 150 276 136 C236 168 64 168 24 136 Z", cuero(c, 24, 60, 276, 166, t), "#040305", 2.5);
    c.strokeStyle = o.galon || S.oro; c.lineWidth = 3; c.lineCap = "round"; c.beginPath(); c.moveTo(32, 138); c.quadraticCurveTo(100, 140, 150, 68); c.quadraticCurveTo(200, 140, 268, 138); c.stroke();
    disco(c, S.col, 150, 122, 9); disco(c, o.galon || S.oro, 150, 122, 4);
    if (o.pluma) relleno(c, "M176 92 C204 50 244 30 270 34 C246 52 226 76 198 108 Z", cuero(c, 176, 30, 270, 108, S.col), "#120406", 1.5);
  },
  hormiga(c, S, o) {
    const q = o.quitina || "#6b4a2a";
    c.strokeStyle = osc(q, 0.25); c.lineWidth = 6; c.lineCap = "round"; c.beginPath(); c.moveTo(126, 86); c.quadraticCurveTo(96, 30, 54, 28); c.moveTo(174, 86); c.quadraticCurveTo(204, 30, 246, 28); c.stroke();
    relleno(c, "M88 140 C88 86 122 66 150 66 C178 66 212 86 212 140 C212 190 188 226 150 232 C112 226 88 190 88 140 Z", metal(c, 84, 66, 216, 232, q), "#050304", 2.5);
    [[124, 138, -0.25], [176, 138, 0.25]].forEach(p => { c.fillStyle = "#050304"; c.beginPath(); c.ellipse(p[0], p[1], 20, 30, p[2], 0, 7); c.fill(); c.strokeStyle = "rgba(255,255,255,.08)"; c.lineWidth = 1; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(p[0] - 16, p[1] + i * 9); c.lineTo(p[0] + 16, p[1] + i * 9); c.stroke(); } });
    ojo(S, 124, 136, 9, 13, o.ojo || "#ffb03a"); ojo(S, 176, 136, 9, 13, o.ojo || "#ffb03a");
    c.strokeStyle = osc(q, 0.45); c.lineWidth = 12; c.beginPath(); c.moveTo(126, 214); c.quadraticCurveTo(110, 262, 146, 276); c.moveTo(174, 214); c.quadraticCurveTo(190, 262, 154, 276); c.stroke();
    c.strokeStyle = cla(q, 0.25); c.lineWidth = 2; c.beginPath(); c.moveTo(124, 220); c.quadraticCurveTo(112, 258, 142, 272); c.stroke();
    filo(c, "M98 126 C100 92 124 74 150 72", "rgba(255,240,200,.3)", 1.6);
    if (o.velo) { c.save(); c.globalAlpha = 0.55; relleno(c, "M70 120 C70 60 230 60 230 120 L244 280 L56 280 Z", S.col, null); c.restore(); }
  },
  mantis(c, S, o) {
    const q = o.quitina || "#7a8a3a";
    c.strokeStyle = osc(q, 0.3); c.lineWidth = 4; c.lineCap = "round"; c.beginPath(); c.moveTo(134, 80); c.quadraticCurveTo(120, 30, 84, 6); c.moveTo(166, 80); c.quadraticCurveTo(180, 30, 216, 6); c.stroke();
    relleno(c, "M64 96 Q150 60 236 96 L162 240 Q150 252 138 240 Z", metal(c, 64, 64, 236, 250, q), "#050304", 2.5);
    [[96, 116, -0.5], [204, 116, 0.5]].forEach(p => { c.fillStyle = "#050304"; c.beginPath(); c.ellipse(p[0], p[1], 26, 18, p[2], 0, 7); c.fill(); });
    ojo(S, 96, 116, 12, 8, o.ojo || "#e8ff7a"); ojo(S, 204, 116, 12, 8, o.ojo || "#e8ff7a");
    linea(c, osc(q, 0.5), 2, 150, 92, 150, 220); linea(c, osc(q, 0.5), 5, 142, 232, 132, 258); linea(c, osc(q, 0.5), 5, 158, 232, 168, 258);
    if (o.velo) { c.save(); c.globalAlpha = 0.5; relleno(c, "M58 104 Q150 30 242 104 L250 280 L50 280 Z", S.col, null); c.restore(); disco(c, "#f0b84a", 150, 84, 7); }
  },
  escarabajo(c, S, o) {
    const q = o.quitina || "#3a3440";
    relleno(c, "M138 96 C120 40 150 -4 196 -10 C174 16 172 52 166 96 Z", metal(c, 120, -10, 196, 96, cla(q, 0.18)), "#050304", 2.5);
    relleno(c, "M78 150 C78 90 116 72 150 72 C184 72 222 90 222 150 C222 206 192 240 150 246 C108 240 78 206 78 150 Z", metal(c, 74, 72, 226, 246, q), "#050304", 2.5);
    linea(c, "rgba(0,0,0,.5)", 2.5, 150, 96, 150, 244); filo(c, "M90 140 C92 100 120 82 148 78", "rgba(210,200,255,.3)", 1.8);
    relleno(c, "M104 150 L140 160 L138 174 L102 164 Z M196 150 L160 160 L162 174 L198 164 Z", NEGRO);
    ojo(S, 122, 162, 9, 3, o.ojo || "#ff8a3a"); ojo(S, 178, 162, 9, 3, o.ojo || "#ff8a3a");
    c.strokeStyle = osc(q, 0.4); c.lineWidth = 10; c.lineCap = "round"; c.beginPath(); c.moveTo(128, 232); c.lineTo(120, 262); c.moveTo(172, 232); c.lineTo(180, 262); c.stroke();
  },
  lente(c, S, o) {
    const m = o.metal || "#c79a44";
    if (o.antena) { linea(c, osc(m, 0.4), 4, 120, 70, 104, 14); disco(c, "#ff6a4a", 104, 12, 6); S.ojos.push({ x: 104, y: 12, rx: 3, ry: 3, col: "#ff6a4a" }); }
    relleno(c, "M92 84 L208 84 L214 210 Q150 244 86 210 Z", metal(c, 86, 84, 214, 240, m), "#0a0806", 2.5);
    relleno(c, "M100 62 L200 62 L208 86 L92 86 Z", metal(c, 92, 62, 208, 86, cla(m, 0.1)), "#0a0806", 2);
    disco(c, "#0a0806", 150, 144, 44); c.strokeStyle = osc(m, 0.4); c.lineWidth = 6; c.beginPath(); c.arc(150, 144, 44, 0, 7); c.stroke();
    disco(c, "#06100f", 150, 144, 32); ojo(S, 150, 144, 16, 16, o.ojo || "#7fe3ff");
    c.strokeStyle = "rgba(255,255,255,.14)"; c.lineWidth = 2; c.beginPath(); c.arc(150, 144, 26, 3.6, 4.9); c.stroke();
    [[104, 98], [196, 98], [100, 196], [200, 196]].forEach(p => disco(c, osc(m, 0.55), p[0], p[1], 4.5));
    relleno(c, "M122 204 L178 204 L174 226 L126 226 Z", "#0a0806"); [132, 142, 152, 162].forEach(x => linea(c, osc(m, 0.2), 2, x, 206, x, 224));
    filo(c, "M98 92 L92 204", "rgba(255,244,214,.35)", 1.6);
  },
  galea(c, S, o) {
    const m = o.metal || "#b07a3c";
    if (o.cresta === "t") relleno(c, "M40 86 Q150 18 260 86 L244 104 Q150 52 56 104 Z", cuero(c, 40, 20, 260, 104, S.col), "#120406", 2);
    else if (o.cresta) relleno(c, "M126 76 C120 20 150 -8 190 -2 C214 20 208 56 186 80 Z", cuero(c, 120, -8, 214, 80, S.col), "#120406", 2);
    sombraCara(c, S, o, 132); dosOjos(S, 154, o.ojo || "#ffd27a");
    relleno(c, "M102 140 Q100 66 150 58 Q200 66 198 140 Z", metal(c, 98, 58, 202, 142, m), "#0a0806", 2.5);
    relleno(c, "M98 132 L202 132 L204 148 L96 148 Z", metal(c, 96, 132, 204, 148, cla(m, 0.12)), "#0a0806", 1.6);
    relleno(c, "M100 148 L126 148 L132 214 L118 238 L98 204 Z", metal(c, 98, 148, 132, 238, m), "#0a0806", 2); relleno(c, "M200 148 L174 148 L168 214 L182 238 L202 204 Z", metal(c, 202, 148, 168, 238, osc(m, 0.15)), "#0a0806", 2);
    relleno(c, "M84 150 L60 196 L98 176 Z M216 150 L240 196 L202 176 Z", metal(c, 60, 150, 240, 196, osc(m, 0.1)), "#0a0806", 1.8);
    filo(c, "M108 132 Q108 76 148 64", "rgba(255,244,214,.42)", 1.6);
  },
  /* Necrófago: cráneo alargado y calvo, orejas en punta, ojos hundidos y una boca ancha llena de agujas */
  necrofago(c, S, o) {
    const carne = o.carne || "#8f9a90";
    if (o.capucha) relleno(c, "M70 250 C60 150 90 60 150 40 C210 60 240 150 230 250 L204 250 C210 170 192 108 150 96 C108 108 90 170 96 250 Z", cuero(c, 60, 40, 240, 250, o.capucha), "#050407", 2.2);
    relleno(c, "M106 140 L58 104 L98 170 Z", metal(c, 58, 104, 106, 170, carne), "#0b0d09", 1.8);
    relleno(c, "M194 140 L242 104 L202 170 Z", metal(c, 194, 104, 242, 170, carne), "#0b0d09", 1.8);
    relleno(c, "M104 160 C98 78 120 42 150 40 C180 42 202 78 196 160 C194 210 178 240 150 248 C122 240 106 210 104 160 Z", metal(c, 98, 40, 202, 248, carne), "#0b0d09", 2.5);
    linea(c, "rgba(40,60,50,.5)", 1.4, 130, 66, 136, 108); linea(c, "rgba(40,60,50,.5)", 1.4, 170, 62, 164, 102);
    relleno(c, "M114 140 Q130 122 146 142 Q130 162 114 150 Z M186 140 Q170 122 154 142 Q170 162 186 150 Z", "#030205");
    ojo(S, 131, 143, 7, 5, o.ojo || "#d8f25a"); ojo(S, 169, 143, 7, 5, o.ojo || "#d8f25a");
    relleno(c, "M146 166 L141 184 L159 184 L154 166 Z", "#1a1a14");
    relleno(c, "M112 198 Q150 184 188 198 Q178 228 150 232 Q122 228 112 198 Z", "#030205");
    c.fillStyle = "#e0d8c2";
    for (let i = 0; i < 9; i++) { const x = 118 + i * 7.6; c.beginPath(); c.moveTo(x, 197); c.lineTo(x + 3, 210); c.lineTo(x + 6, 197); c.fill(); }
    for (let i = 0; i < 8; i++) { const x = 122 + i * 7.4; c.beginPath(); c.moveTo(x, 226); c.lineTo(x + 3, 215); c.lineTo(x + 6, 226); c.fill(); }
    linea(c, "rgba(0,0,0,.35)", 2, 112, 176, 126, 196); linea(c, "rgba(0,0,0,.35)", 2, 188, 176, 174, 196);
  },
  /* Genichiro: hocico de cocodrilo rojo y escamoso, barba, y el sombrero de paja tapándole la mirada */
  cocodrilo(c, S, o) {
    const piel = o.piel || "#a8322a", pp = o.paja || "#c9a964";
    relleno(c, "M96 150 C92 104 118 86 150 86 C182 86 208 104 204 150 L190 250 Q150 284 110 250 Z", metal(c, 92, 86, 208, 280, piel), "#160505", 2.5);
    for (let r = 0; r < 6; r++) for (let k = -3; k <= 3; k++) { const x = 150 + k * 16 + (r % 2) * 8, y = 160 + r * 17; if (Math.abs(x - 150) > 46 - r * 3) continue; c.strokeStyle = "rgba(40,8,6,.45)"; c.lineWidth = 1.2; c.beginPath(); c.arc(x, y, 7, 0.2, Math.PI - 0.2); c.stroke(); }
    [[136, 182], [164, 182], [140, 206], [160, 206]].forEach(p => disco(c, osc(piel, 0.35), p[0], p[1], 3.4));
    c.fillStyle = "#efe6d0";
    for (let i = 0; i < 5; i++) [[110 + i * 3, 196 + i * 11, -1], [190 - i * 3, 196 + i * 11, 1]].forEach(([x, y, l]) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x - l * 6, y + 5); c.lineTo(x, y + 8); c.fill(); });
    disco(c, "#2a0806", 142, 256, 3); disco(c, "#2a0806", 158, 256, 3);
    relleno(c, "M118 252 C130 262 170 262 182 252 C184 290 168 322 150 338 C132 322 116 290 118 252 Z", cuero(c, 116, 250, 184, 338, o.barba || "#2a2420"), "#050304", 2);
    for (let i = 0; i < 5; i++) linea(c, "rgba(255,255,255,.12)", 1, 128 + i * 11, 264, 134 + i * 8, 320);
    relleno(c, "M62 156 Q150 144 238 156 L232 180 Q150 170 68 180 Z", "rgba(0,0,0,.55)", null);
    ojo(S, 128, 166, 7, 2, o.ojo || "#ffcf3a"); ojo(S, 172, 166, 7, 2, o.ojo || "#ffcf3a");
    relleno(c, "M12 162 L150 50 L288 162 Q150 138 12 162 Z", metal(c, 12, 50, 288, 164, pp), "#1a1408", 2.5);
    c.strokeStyle = "rgba(60,40,10,.4)"; c.lineWidth = 1.2; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(150, 52); c.lineTo(30 + i * 30, 158 - Math.abs(i - 4) * 2); c.stroke(); }
    disco(c, osc(pp, 0.4), 150, 52, 5);
  },
  /* Reinhardt: pelo rojo corto, barba corta, una cicatriz y un parche en el ojo */
  general(c, S, o) {
    const piel = o.cara || "#c8a080", pelo = o.pelo || "#a8401e";
    relleno(c, "M104 150 C94 146 92 170 106 176 Z M196 150 C206 146 208 170 194 176 Z", piel, "#1a0c06", 1.4);
    relleno(c, "M104 132 C104 100 196 100 196 132 L194 190 C190 226 172 246 150 250 C128 246 110 226 106 190 Z", cuero(c, 104, 100, 196, 250, piel), "#1a0c06", 2);
    relleno(c, "M100 142 C96 84 124 62 150 62 C176 62 204 84 200 142 C192 112 174 100 150 100 C126 100 108 112 100 142 Z", cuero(c, 96, 62, 204, 142, pelo), "#1a0804", 2);
    linea(c, osc(pelo, 0.2), 4, 118, 136, 142, 140); linea(c, osc(pelo, 0.2), 4, 158, 140, 182, 134);
    relleno(c, "M120 148 Q131 142 142 150 Q131 156 120 152 Z", "#0a0705"); ojo(S, 131, 150, 5, 2.2, o.ojo || "#cfe0ff");
    linea(c, "#0d0b0e", 3, 100, 118, 202, 166);
    relleno(c, "M154 140 Q170 134 186 142 L184 162 Q170 168 156 162 Z", "#0d0b0e", "#000", 1.2);
    linea(c, osc(piel, 0.45), 2, 150, 152, 146, 184);
    linea(c, "rgba(120,40,30,.6)", 2, 176, 172, 186, 196);
    relleno(c, "M108 188 C118 214 132 226 150 228 C168 226 182 214 192 188 L196 200 C192 238 172 258 150 262 C128 258 108 238 104 200 Z", cuero(c, 104, 188, 196, 262, pelo), "#1a0804", 1.6);
    relleno(c, "M104 140 L114 140 L116 196 L106 200 Z M196 140 L186 140 L184 196 L194 200 Z", cuero(c, 104, 140, 196, 200, pelo), "#1a0804", 1.2);
    relleno(c, "M132 206 Q150 200 168 206 Q150 214 132 206 Z", osc(pelo, 0.3));
    relleno(c, "M120 200 Q134 186 150 194 Q166 186 180 200 Q168 204 150 200 Q132 204 120 200 Z", cuero(c, 120, 186, 180, 206, pelo), "#1a0804", 1.4);
  },
  /* Ilvaren: elfo de cara fina, orejas largas y el pelo en llamas */
  elfo(c, S, o) {
    const piel = o.cara || "#e6c9a8", pelo = o.pelo || "#e0602a";
    [[104, 1], [196, -1]].forEach(([x, l]) => relleno(c, `M${x} 150 L${x - l * 48} 112 L${x + l * 2} 176 Z`, piel, "#2a160a", 1.6));
    relleno(c, "M106 128 C106 98 194 98 194 128 L190 186 C184 220 168 240 150 244 C132 240 116 220 110 186 Z", cuero(c, 106, 98, 194, 244, piel), "#2a160a", 2);
    for (let i = 0; i < 7; i++) { const x = 100 + i * 17; relleno(c, `M${x - 12} 128 Q${x - 6} ${70 - (i % 2) * 22} ${x + 2} ${46 - (i % 3) * 10} Q${x + 8} ${82 - (i % 2) * 14} ${x + 14} 128 Z`, i % 2 ? "#ffb03a" : pelo, null); }
    relleno(c, "M104 136 C110 104 190 104 196 136 C182 118 118 118 104 136 Z", osc(pelo, 0.2), null);
    relleno(c, "M118 150 Q131 142 144 152 Q131 158 118 154 Z M182 150 Q169 142 156 152 Q169 158 182 154 Z", "#0a0705");
    ojo(S, 131, 151, 6, 2.4, o.ojo || "#ffd27a"); ojo(S, 169, 151, 6, 2.4, o.ojo || "#ffd27a");
    linea(c, osc(piel, 0.4), 1.6, 150, 160, 147, 186); linea(c, osc(piel, 0.5), 2, 138, 208, 162, 208);
  },
  /* Maese Croacio: cara de sapo, ojos saltones y la máscara de pico de los médicos de la peste */
  sapo(c, S, o) {
    const piel = o.cara || "#6f8a44";
    relleno(c, "M86 170 C80 116 112 96 150 96 C188 96 220 116 214 170 C210 216 186 240 150 244 C114 240 90 216 86 170 Z", metal(c, 80, 96, 220, 244, piel), "#0e140a", 2.4);
    [[120, 100], [180, 100]].forEach(([x, y]) => { disco(c, piel, x, y, 24); disco(c, "#f0e6b0", x, y + 2, 15); disco(c, "#0a0705", x, y + 3, 7); });
    ojo(S, 120, 103, 6, 6, o.ojo || "#9af27a"); ojo(S, 180, 103, 6, 6, o.ojo || "#9af27a");
    [[106, 150], [196, 160], [118, 196], [182, 200], [100, 178]].forEach(([x, y]) => disco(c, osc(piel, 0.25), x, y, 5));
    relleno(c, "M122 132 Q150 120 178 132 L170 172 L150 248 L130 172 Z", metal(c, 122, 120, 178, 248, "#d9d0b8"), "#1a1408", 1.8);
    linea(c, "rgba(0,0,0,.5)", 1.5, 150, 126, 150, 244);
    linea(c, "#3a2614", 4, 92, 138, 208, 138);
  },
  /* Cuervo (y águila): cabeza de pájaro con pico largo hacia abajo */
  cuervo(c, S, o) {
    const p = o.pluma || "#1e1c22", cab = o.testa || cla(p, 0.1), pico = o.pico || "#8a8478";
    for (let i = 0; i < 7; i++) relleno(c, `M${92 + i * 19} 252 L${101 + i * 19} 196 L${113 + i * 19} 252 Z`, i % 2 ? osc(p, 0.18) : p, null);
    relleno(c, "M96 160 C92 100 120 70 150 70 C182 70 208 100 204 160 C202 210 180 240 150 246 C120 240 98 210 96 160 Z", metal(c, 92, 70, 208, 246, cab), "#050407", 2.5);
    relleno(c, "M110 98 L150 80 L190 98 L180 108 L150 94 L120 108 Z", osc(cab, 0.3), null);
    relleno(c, "M128 150 L172 150 L160 232 L150 254 L140 232 Z", metal(c, 128, 150, 172, 254, pico), "#050407", 2);
    linea(c, "rgba(0,0,0,.5)", 1.5, 150, 152, 150, 248);
    relleno(c, "M110 128 Q126 114 142 130 Q126 144 110 136 Z M190 128 Q174 114 158 130 Q174 144 190 136 Z", "#030205");
    ojo(S, 126, 131, 6, 5, o.ojo || "#9af27a"); ojo(S, 174, 131, 6, 5, o.ojo || "#9af27a");
  },
  /* Murciélago: orejas enormes, hocico corto y colmillos */
  murcielago(c, S, o) {
    const p = o.piel || "#2e2630";
    relleno(c, "M106 122 L70 18 L138 92 Z M194 122 L230 18 L162 92 Z", p, "#050407", 2);
    relleno(c, "M108 110 L84 42 L128 96 Z M192 110 L216 42 L172 96 Z", "#6a3a48", null);
    relleno(c, "M98 160 C94 104 120 84 150 84 C180 84 206 104 202 160 C200 206 180 236 150 244 C120 236 100 206 98 160 Z", cuero(c, 94, 84, 206, 244, p), "#050407", 2.5);
    relleno(c, "M136 168 Q150 158 164 168 L158 186 L142 186 Z", osc(p, 0.45), null);
    relleno(c, "M118 140 Q130 130 142 142 Q130 150 118 146 Z M182 140 Q170 130 158 142 Q170 150 182 146 Z", "#030205");
    ojo(S, 130, 142, 6, 4, o.ojo || "#ff4a4a"); ojo(S, 170, 142, 6, 4, o.ojo || "#ff4a4a");
    relleno(c, "M126 204 Q150 216 174 204 L170 214 Q150 226 130 214 Z", "#030205");
    c.fillStyle = "#efe6cf"; [[132, 206], [162, 206]].forEach(([x, y]) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 3, y + 13); c.lineTo(x + 6, y); c.fill(); });
  },
  /* Gato negro (el familiar de Dolbred): orejas en punta, bigotes y ojos de gato */
  gato(c, S, o) {
    const p = o.pelo || "#141018";
    relleno(c, "M104 128 L94 54 L146 94 Z M196 128 L206 54 L154 94 Z", p, "#050407", 2);
    relleno(c, "M108 112 L102 70 L134 96 Z M192 112 L198 70 L166 96 Z", "#3a2d4a", null);
    relleno(c, "M94 170 C90 112 118 88 150 88 C182 88 210 112 206 170 C204 212 180 238 150 244 C120 238 96 212 94 170 Z", cuero(c, 90, 88, 210, 244, p), "#050407", 2.5);
    relleno(c, "M114 150 Q130 136 146 152 Q130 164 114 156 Z M186 150 Q170 136 154 152 Q170 164 186 156 Z", o.ojo || "#8fe8ff", "#030205", 1);
    relleno(c, "M128 150 L131 140 L134 150 L131 160 Z M166 150 L169 140 L172 150 L169 160 Z", "#030205");
    S.ojos.push({ x: 130, y: 150, rx: 6, ry: 5, col: o.ojo || "#8fe8ff" }, { x: 170, y: 150, rx: 6, ry: 5, col: o.ojo || "#8fe8ff" });
    relleno(c, "M142 182 L158 182 L150 192 Z", "#6a3a48");
    [[-1, 0], [-1, 10], [1, 0], [1, 10]].forEach(([l, d]) => linea(c, "rgba(233,226,207,.55)", 1.2, 150 + l * 16, 192 + d / 2, 150 + l * 70, 186 + d));
  },
  /* Tortuga: cabeza ancha y lisa, boca de pico y ojos a los lados */
  reptil(c, S, o) {
    const p = o.piel || "#5a7a52";
    relleno(c, "M88 170 C86 112 116 88 150 88 C184 88 214 112 212 170 C210 216 184 244 150 248 C116 244 90 216 88 170 Z", metal(c, 86, 88, 214, 248, p), "#0e140a", 2.5);
    [[116, 112], [150, 100], [184, 112], [104, 150], [196, 150]].forEach(q => relleno(c, `M${q[0] - 10} ${q[1]} L${q[0]} ${q[1] - 8} L${q[0] + 10} ${q[1]} L${q[0]} ${q[1] + 8} Z`, osc(p, 0.18), null));
    relleno(c, "M104 146 Q120 132 136 148 Q120 160 104 154 Z M196 146 Q180 132 164 148 Q180 160 196 154 Z", "#030205");
    ojo(S, 120, 148, 6, 4, o.ojo || "#ffd27a"); ojo(S, 180, 148, 6, 4, o.ojo || "#ffd27a");
    relleno(c, "M118 200 Q150 186 182 200 Q172 226 150 230 Q128 226 118 200 Z", osc(p, 0.4), "#0e140a", 1.4);
    linea(c, "#0e140a", 2, 120, 202, 180, 202);
  },
  zombi(c, S, o) {
    const carne = o.carne || "#7d8a72", hueso = "#d6cdb4";
    relleno(c, "M98 150 C96 92 122 70 150 70 C178 70 204 92 202 150 C202 196 184 232 150 242 C116 232 98 196 98 150 Z", metal(c, 96, 70, 204, 242, carne), "#0b0d09", 2.5);
    relleno(c, "M98 120 C100 86 126 70 150 70 C140 84 124 96 112 104 L116 124 Z", cuero(c, 98, 70, 150, 124, "#2a2622"), "#050506", 1.5);
    relleno(c, "M154 110 C170 96 196 110 198 136 L190 168 L168 172 L158 150 Z", metal(c, 154, 100, 198, 172, hueso), "#1a1810", 1.5);
    relleno(c, "M160 132 C162 118 186 118 186 134 C186 148 162 148 160 132 Z", "#030205"); ojo(S, 173, 134, 6, 6, o.ojo || "#c9f25a");
    relleno(c, "M114 132 Q130 126 144 136 Q130 146 114 142 Z", "#0a0705"); ojo(S, 129, 137, 5, 2.2, o.ojo || "#c9f25a");
    relleno(c, "M146 162 L140 182 L150 178 L158 184 Z", "#030205");
    relleno(c, "M124 200 Q150 192 176 200 L172 218 Q150 228 128 218 Z", "#030205");
    c.fillStyle = hueso; for (let i = 0; i < 6; i++) c.fillRect(128 + i * 8, 200 + Math.abs(i - 2.5) * 0.8, 5.4, o.colmillos && (i === 1 || i === 4) ? 16 : 8);
    linea(c, "#0b0d09", 1.8, 112, 170, 132, 190); for (let i = 0; i < 4; i++) linea(c, "#0b0d09", 1.3, 114 + i * 5, 176 + i * 4.6, 119 + i * 5, 171 + i * 4.6);
    if (o.grillete) { relleno(c, "M104 232 L196 232 L198 256 L102 256 Z", metal(c, 102, 232, 198, 256, "#5d5f66"), "#08080a", 2); disco(c, "#2a2c30", 150, 244, 6); }
    if (o.yelmo) {
      relleno(c, "M96 128 C94 76 120 62 150 62 C180 62 206 76 204 128 Q150 112 96 128 Z", cuero(c, 94, 62, 206, 128, "#6a5040"), "#120a06", 2.2);
      relleno(c, "M84 132 Q150 108 216 132 L212 142 Q150 122 88 142 Z", cuero(c, 84, 108, 216, 142, "#5a4232"), "#120a06", 2);
      linea(c, "rgba(0,0,0,.35)", 1.4, 104, 100, 196, 100);
      [[122, 84], [176, 78], [186, 112]].forEach(q => disco(c, "rgba(120,60,30,.55)", q[0], q[1], 4.5));
    }
  },
  capirote(c, S, o) {
    const t = o.tela || "#14121a";
    relleno(c, "M82 240 C80 150 130 60 150 -20 C170 60 220 150 218 240 C196 262 104 262 82 240 Z", cuero(c, 80, -20, 220, 260, t), "#040305", 2.5);
    relleno(c, "M116 132 C116 104 184 104 184 132 C184 170 176 196 166 214 L134 214 C124 196 116 170 116 132 Z", metal(c, 116, 104, 184, 214, "#d6cdb4"), "#1a1810", 1.8);
    relleno(c, "M122 138 C122 122 146 122 146 140 C146 154 124 154 122 138 Z M154 140 C154 122 178 122 178 138 C176 154 154 154 154 140 Z", "#030205");
    ojo(S, 134, 140, 5.5, 5.5, o.ojo || "#b6f26a"); ojo(S, 166, 140, 5.5, 5.5, o.ojo || "#b6f26a");
    relleno(c, "M146 164 L150 180 L154 164 Z", "#030205"); c.fillStyle = "#030205"; for (let i = 0; i < 5; i++) c.fillRect(134 + i * 7, 196, 1.6, 16);
    filo(c, "M96 220 C96 150 136 70 149 -6", "rgba(200,255,200,.14)", 1.5);
  },
  cosido(c, S, o) {
    const carne = o.carne || "#6d7a62";
    relleno(c, "M84 160 C80 96 112 66 150 62 C196 66 224 100 216 164 C214 214 190 250 150 256 C110 250 88 214 84 160 Z", metal(c, 80, 62, 220, 256, carne), "#0b0d09", 2.5);
    relleno(c, "M150 62 C196 66 224 100 216 164 L190 150 L170 98 Z", metal(c, 150, 62, 224, 164, osc(carne, 0.22)), "#0b0d09", 1.5);
    relleno(c, "M92 96 L160 80 L164 108 L96 126 Z", metal(c, 92, 80, 164, 126, "#5d5f66"), "#08080a", 2); [[104, 108], [150, 96]].forEach(p => disco(c, "#2a2c30", p[0], p[1], 4));
    relleno(c, "M160 132 C162 116 192 116 192 134 C192 150 162 152 160 132 Z", "#030205"); ojo(S, 176, 134, 8, 8, o.ojo || "#ff5a3a");
    relleno(c, "M110 140 Q126 134 140 144 Q126 152 110 148 Z", "#0a0705"); ojo(S, 125, 144, 4.5, 2, o.ojo || "#ff5a3a");
    c.strokeStyle = "#1a1210"; c.lineWidth = 2.4; c.lineCap = "round"; c.beginPath(); c.moveTo(170, 98); c.lineTo(150, 168); c.lineTo(162, 240); c.stroke();
    for (let i = 0; i < 9; i++) { const t = i / 8, x = i < 4 ? 170 - (i / 4) * 20 : 150 + ((i - 4) / 4) * 12, y = 98 + t * 142; linea(c, "#1a1210", 1.8, x - 7, y - 2, x + 7, y + 2); }
    relleno(c, "M116 204 Q150 194 180 206 L176 226 Q150 236 120 224 Z", "#030205"); c.fillStyle = "#d6cdb4"; for (let i = 0; i < 6; i++) c.fillRect(122 + i * 9, 206, 6, i % 2 ? 9 : 13);
  },
  vacia(c, S, o) {
    const m = o.metal || "#6b6f8a", luz = o.ojo || "#b98cff";
    c.save(); c.globalAlpha = 0.5; const g = c.createLinearGradient(150, 20, 150, 150); g.addColorStop(0, "rgba(185,140,255,0)"); g.addColorStop(1, luz); c.fillStyle = g; c.beginPath(); c.moveTo(128, 138); c.quadraticCurveTo(110, 60, 150, 4); c.quadraticCurveTo(190, 60, 172, 138); c.fill(); c.restore();
    relleno(c, "M104 104 Q104 62 150 56 Q196 62 196 104 L196 198 Q196 222 150 232 Q104 222 104 198 Z", metal(c, 98, 56, 202, 232, m), "#07070c", 2.5);
    relleno(c, "M112 124 L188 124 L188 156 L112 156 Z", "#040308");
    S.ojos.push({ x: 150, y: 140, rx: 30, ry: 10, col: luz });
    [[124, 176], [136, 176], [164, 176], [176, 176], [130, 190], [170, 190]].forEach(p => disco(c, "#040308", p[0], p[1], 2.4));
    linea(c, "rgba(0,0,0,.5)", 2.5, 150, 160, 150, 230); c.strokeStyle = luz; c.globalAlpha = 0.5; c.lineWidth = 1.5; c.beginPath(); c.moveTo(120, 100); c.lineTo(132, 84); c.lineTo(144, 100); c.moveTo(156, 100); c.lineTo(168, 84); c.lineTo(180, 100); c.stroke(); c.globalAlpha = 1;
    filo(c, "M110 104 Q110 68 148 62", "rgba(220,210,255,.45)", 1.6);
  },
  mascaraLisa(c, S, o) {
    relleno(c, "M84 234 C76 124 116 62 150 52 C184 62 224 124 216 234 C190 258 110 258 84 234 Z", cuero(c, 80, 52, 220, 256, mix(S.col, "#201830", 0.55)), "#060509", 2.5);
    relleno(c, "M112 150 C112 104 188 104 188 150 C188 196 172 226 150 232 C128 226 112 196 112 150 Z", metal(c, 112, 104, 188, 232, "#e9e4da"), "#2a251c", 2);
    relleno(c, "M124 146 Q134 140 144 146 Q134 152 124 146 Z M156 146 Q166 140 176 146 Q166 152 156 146 Z", "#0a0806");
    ojo(S, 134, 146, 4.5, 1.8, o.ojo || "#c9a6ff"); ojo(S, 166, 146, 4.5, 1.8, o.ojo || "#c9a6ff");
    linea(c, "rgba(0,0,0,.18)", 1.4, 150, 112, 150, 228); filo(c, "M118 150 C118 116 136 108 148 108", "rgba(255,255,255,.6)", 1.6);
  },
  mitra(c, S, o) {
    relleno(c, "M108 110 L150 -6 L192 110 Q150 96 108 110 Z", metal(c, 108, -6, 192, 112, "#efe6cf"), "#2a251c", 2.5);
    linea(c, S.ban, 6, 150, 6, 150, 100); linea(c, S.oro, 2, 150, 6, 150, 100); relleno(c, "M106 100 Q150 86 194 100 L194 116 Q150 102 106 116 Z", S.oro, "#2c2006", 1);
    CABEZA2.cogulla(c, S, { tela: "#d9d2c0", ojo: o.ojo || "#fff0b0" });
  }
};

/* Cuerpos que no existían */
function cuerpoAbrigo(c, S, base) {
  relleno(c, "M40 268 Q150 224 260 268 L282 380 L18 380 Z", cuero(c, 30, 230, 270, 380, base), "#050407", 2.4);
  relleno(c, "M112 250 L150 320 L188 250 L204 380 L96 380 Z", cuero(c, 96, 250, 204, 380, "#e4ddcc"), "#1a1814", 1.4);
  relleno(c, "M146 262 L154 262 L158 380 L142 380 Z", S.col, "#120406", 1);
  relleno(c, "M70 256 L118 246 L150 322 L112 380 L84 380 Z", cuero(c, 70, 246, 150, 380, cla(base, 0.08)), "#050407", 2); relleno(c, "M230 256 L182 246 L150 322 L188 380 L216 380 Z", cuero(c, 230, 246, 150, 380, osc(base, 0.12)), "#050407", 2);
  filo(c, "M46 268 Q150 228 254 268", "rgba(255,240,220,.16)");
}
function cuerpoQuitina(c, S, base) {
  relleno(c, "M40 276 C44 220 110 204 150 232 C190 204 256 220 260 276 L276 380 L24 380 Z", metal(c, 30, 210, 270, 380, base), "#050304", 2.4);
  for (let i = 0; i < 4; i++) { c.strokeStyle = "rgba(0,0,0,.5)"; c.lineWidth = 2.4; c.beginPath(); c.moveTo(56 - i * 4, 286 + i * 26); c.quadraticCurveTo(150, 262 + i * 26, 244 + i * 4, 286 + i * 26); c.stroke(); c.strokeStyle = "rgba(255,240,200,.12)"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(56 - i * 4, 289 + i * 26); c.quadraticCurveTo(150, 265 + i * 26, 244 + i * 4, 289 + i * 26); c.stroke(); }
  linea(c, S.col, 4, 110, 248, 190, 248);
}
function cuerpoMaquina(c, S, base) {
  hombrerasPlaca(c, S, base, true);
  [[70, 270], [98, 262], [230, 270], [202, 262], [130, 296], [170, 296]].forEach(p => disco(c, osc(base, 0.55), p[0], p[1], 3.4));
  disco(c, "#0a0806", 150, 330, 20); c.strokeStyle = osc(base, 0.4); c.lineWidth = 4; c.beginPath(); c.arc(150, 330, 20, 0, 7); c.stroke();
  S.ojos.push({ x: 150, y: 330, rx: 9, ry: 9, col: "#7fe3ff" });
}
function cuerpoLegion(c, S, base) {
  relleno(c, "M30 380 L44 268 Q150 232 256 268 L270 380 Z", cuero(c, 30, 240, 270, 380, mix(S.col, "#2a0a0a", 0.4)), "#120406", 2);
  relleno(c, "M84 250 Q150 232 216 250 L226 380 L74 380 Z", metal(c, 74, 240, 226, 380, base), "#0a0806", 2.2);
  for (let i = 0; i < 5; i++) { linea(c, "rgba(0,0,0,.5)", 2.2, 80 - i, 272 + i * 24, 220 + i, 272 + i * 24); linea(c, "rgba(255,244,214,.18)", 1.1, 80 - i, 275 + i * 24, 220 + i, 275 + i * 24); }
  [[52, 262, 104, 244], [248, 262, 196, 244]].forEach(p => { relleno(c, `M${p[0] - 22} 300 C${p[0] - 24} ${p[1] - 26} ${p[2]} ${p[3] - 16} ${p[2] + (p[0] < 150 ? 10 : -10)} ${p[3] + 14} L${p[2]} 320 L${p[0] - 14} 322 Z`, metal(c, p[0] - 24, p[1] - 30, p[2], 322, base), "#0a0806", 2); });
}

/* Receta de cada tropa: [cabeza, cuerpo, opciones]. Lo que no está aquí usa la cabeza y el cuerpo de su clase. */
const T = (cabeza, cuerpo, o) => Object.assign({ cabeza, cuerpo }, o || {});
const VIS = {
  "caballeros-del-reino": { guerrero: T("capacete", "cuero", { cuero: "#6a5a46" }) },
  "academia-arcana-de-dolbred": {
    guerrero: T("guerrero", "tunica", { tela: "#3a3560", acero: "#8f93b8", ojo: "#b98cff" }), cazador: T("sombreroAla", "cuero", { tela: "#2d2a4a", cuero: "#3d3a52", grupo: "arcano" }),
    paladin: T("vacia", "placas", { acero: "#6b6f8a", pesado: true, grupo: "arcano" }), picaro: T("mascaraLisa", "tunica", { tela: "#2a2440", grupo: "arcano" })
  },
  "trono-de-ceniza": {
    guerrero: T("zombi", "harapos", { grupo: "cripta", yelmo: true }), cazador: T("necrofago", "harapos", { carne: "#9aa49a", grupo: "cripta" }), arcanista: T("capirote", "tunica", { tela: "#14121a", grupo: "cripta" }),
    paladin: T("cosido", "piel", { piel: "#5a6652", grupo: "cripta", ancho: 1.2, cuerpoAncho: 1.3 }), picaro: T("necrofago", "harapos", { carne: "#7a8278", ojo: "#ff8a5a", capucha: "#2a2622", grupo: "cripta" })
  },
  "compania-dorada": {
    guerrero: T("plumas", "jubon"), cazador: T("morrion", "jubon"), arcanista: T("plumas", "tunica", { tela: "#4a3a1e" }), paladin: T("morrion", "placas", { acero: "#c9a23a", metal: "#c9a23a", pesado: true }),
    picaro: T("picaro", "cuero", { cuero: "#3a2e22" })
  },
  "hijos-del-acero": {
    guerrero: T("sombreroAla", "cuero", { cuero: "#4a3e30" }), cazador: T("sombreroAla", "cuero", { pluma: true, grupo: "bosque" }), arcanista: T("gafas", "cuero", { cuero: "#3a3d33", ojo: "#9af27a" }),
    paladin: T("capacete", "placas", { pesado: true }), picaro: T("cazador", "piel", { piel: "#5a4a36" })
  },
  "santos-de-asmodeo": {
    guerrero: T("granYelmo", "sobreveste"), cazador: T("capacete", "cuero", { cuero: "#7a6a52", grupo: "bosque" }), arcanista: T("cogulla", "tunica", { tela: "#d9d2c0", ojo: "#fff0b0", sol: true, grupo: "arcano" }),
    paladin: T("granYelmo", "placas", { halo: true, metal: "#e2e5e8", acero: "#d9dce0", pesado: true }), picaro: T("cogulla", "tunica", { tela: "#2a2622", cuerda: true }), sanador: T("sanador", "tunica", { tela: "#d9d2c0" })
  },
  nikaalia: {
    guerrero: T("fedora", "abrigo"), cazador: T("fedora", "abrigo", { tela: "#1a1820", cigarro: true }), arcanista: T("gafas", "cuero", { cuero: "#3a2e2a", ojo: "#c08aff" }),
    paladin: T("fedora", "abrigo", { tela: "#15141a", ancho: 1.26, cuerpoAncho: 1.3 }), picaro: T("fedora", "abrigo", { tela: "#18171c", bufanda: true }), capo: T("fedora", "abrigo", { tela: "#2a2630", abrigo: "#34303c", ojo: "#ffd27a", cigarro: true })
  },
  seosan: {
    guerrero: T("cinta", "tunica", { tela: "#24302a" }), cazador: T("kasa", "tunica", { tela: "#3a4a42", grupo: "bosque" }), arcanista: T("kasa", "tunica", { tela: "#c9862e", grupo: "arcano" }),
    paladin: T("kabuto", "placas", { acero: "#4a2a2a", pesado: true }), picaro: T("picaro", "tunica", { tela: "#15141a" }), maestro: T("cinta", "tunica", { tela: "#e9e4da", ojo: "#fff0b0" }),
    kirin: T("bestia", "animal", { forma: "escamas", pelo: "#3f8f72", piel: "#2e6a54", crin: "#bff2ff", ojo: "#fff6a0", grupo: "arcano", cuerno: "#e8f4d0", tras: "rayos", cuerpoAncho: 1 })
  },
  okran: {
    guerrero: T("barbaro", "piel", { piel: "#5a4632" }), cazador: T("barbaro", "piel", { piel: "#5a4632", barba: false, grupo: "bosque" }), arcanista: T("craneoCiervo", "piel", { piel: "#3a2c20", grupo: "bosque" }),
    paladin: T("bestia", "piel", { piel: "#4a3626", ancho: 1.2, cuerpoAncho: 1.34 }), picaro: T("salvaje", "piel", { piel: "#5a5650", grupo: "bosque" }), berserker: T("barbaro", "piel", { piel: "#8a6a4e", ojo: "#ff5a3a", pelo: "#7a2a1a" })
  },
  pelgiria: {
    guerrero: T("mercenario", "cuero", { cuero: "#3d4a52" }), cazador: T("tricornio", "cuero", { cuero: "#3a3340" }), arcanista: T("gafas", "cuero", { cuero: "#3d4a52", ojo: "#ffb03a" }),
    paladin: T("morrion", "placas", { acero: "#5a7a72", metal: "#5a7a72" }), picaro: T("tricornio", "abrigo", { panuelo: true, abrigo: "#2a3238" }), barrilero: T("mercenario", "cuero", { cuero: "#4a3a2a" })
  },
  mravec: {
    guerrero: T("hormiga", "quitina", { grupo: "cripta" }), cazador: T("hormiga", "quitina", { quitina: "#7a6a2a", ojo: "#b6f23a", grupo: "cripta" }), arcanista: T("mantis", "quitina", { quitina: "#6a7a32", grupo: "arcano" }),
    paladin: T("escarabajo", "quitina", { quitina: "#3a3440", ancho: 1.2, cuerpoAncho: 1.3, grupo: "cripta" }), picaro: T("hormiga", "quitina", { quitina: "#b08a4a", grupo: "cripta" }), quimera: T("hormiga", "quitina", { quitina: "#5a4a3a", ojo: "#ff5a3a", grupo: "cripta" })
  },
  nernib: {
    guerrero: T("gafas", "maquina", { metal: "#7a7468" }), cazador: T("gafas", "cuero", { cuero: "#4a4038" }), arcanista: T("gafas", "cuero", { cuero: "#3a4450", ojo: "#ffe36a", grupo: "arcano" }),
    paladin: T("lente", "maquina", { metal: "#8a7a5a" }), picaro: T("lente", "maquina", { metal: "#c79a44", antena: true }), automata: T("lente", "maquina", { metal: "#c79a44", antena: true })
  },
  balutia: {
    guerrero: T("galea", "legion", { metal: "#9aa0a8" }), cazador: T("galea", "cuero", { metal: "#8a7a5a", cuero: "#6a5a46" }), arcanista: T("galea", "cuero", { metal: "#5a5046", cuero: "#4a3a2a" }),
    paladin: T("galea", "legion", { metal: "#c9a23a", cresta: true, ancho: 1.2 }), picaro: T("cogulla", "tunica", { tela: "#5a5a60", ojo: "#ffe0a0" }), condenado: T("zombi", "harapos", { carne: "#b08a68", ojo: "#ffd24a", grillete: true })
  }
};
const CUERPO2 = {
  lider(c, S) { CUERPO.lider(c, S); },
  /* Adam: armadura plateada pesada, tabardo verde con la hoja de acebo y correas cruzadas con remaches dorados */
  adam(c, S, o) {
    const v = o.verde || "#1f9a66";
    hombrerasPlaca(c, S, o.acero || "#cdd4da", true);
    relleno(c, "M110 262 L190 262 L198 380 L102 380 Z", cuero(c, 102, 262, 198, 380, osc(v, 0.45)), "#03140c", 1.6);
    relleno(c, "M150 286 L160 300 L174 302 L164 314 L168 330 L150 322 L132 330 L136 314 L126 302 L140 300 Z", v, "#062a1a", 1.2);
    linea(c, "#3a2614", 9, 52, 262, 236, 352); linea(c, "rgba(255,230,180,.15)", 1.5, 52, 257, 236, 347);
    [[84, 278], [120, 296], [156, 314], [192, 331]].forEach(q => { disco(c, "#c79a44", q[0], q[1], 3.4); disco(c, "#7a5a1a", q[0], q[1], 1.6); });
    c.strokeStyle = v; c.lineWidth = 3; c.beginPath(); c.arc(70, 262, 34, 3.6, 5.6); c.stroke(); c.beginPath(); c.arc(230, 262, 34, 3.8, 5.8); c.stroke();
  },
  /* El dragón pálido: alas acabadas en dedos detrás, pecho de escamas y una coraza de roca en el hombro */
  dragon(c, S, o) {
    const p = o.piel || "#cfc0ca", sb = osc(p, 0.35);
    [-1, 1].forEach(l => {
      const hx = 150 + l * 70, mx = 150 + l * 116, my = 150;
      c.save(); c.globalAlpha = 0.55;
      relleno(c, `M${hx} 280 L${mx} ${my} L${150 + l * 150} 40 L${150 + l * 168} 92 L${150 + l * 176} 150 L${150 + l * 168} 210 Z`, "#d8a8b8");
      c.restore();
      linea(c, sb, 7, hx, 280, mx, my);
      [[150 + l * 150, 40], [150 + l * 168, 92], [150 + l * 176, 150], [150 + l * 168, 210]].forEach(q => { linea(c, sb, 3.4, mx, my, q[0], q[1]); disco(c, "#efe6ea", q[0], q[1], 3); });
    });
    relleno(c, "M58 380 C66 300 100 262 150 252 C200 262 234 300 242 380 Z", metal(c, 58, 252, 242, 380, p), "#160e14", 2.2);
    for (let r = 0; r < 5; r++) for (let k = -3; k <= 3; k++) { const x = 150 + k * 22 + (r % 2) * 11, y = 288 + r * 20; if (Math.abs(x - 150) > 70 - r * 2) continue; c.strokeStyle = "rgba(80,56,70,.35)"; c.lineWidth = 1.3; c.beginPath(); c.arc(x, y, 10, 0.2, Math.PI - 0.2); c.stroke(); }
    relleno(c, "M206 270 L250 286 L262 330 L224 320 Z", metal(c, 206, 270, 262, 330, "#4f474e"), "#0e0a0c", 1.4);
    c.strokeStyle = "#6d7178"; c.lineWidth = 2.4; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(76, 330); c.quadraticCurveTo(110, 360, 92, 380); c.stroke(); c.setLineDash([]);
  },
  /* Animales: nada de hombros ni ropa. o.forma: ave, murcielago, gato, tortuga, insecto, escamas */
  animal(c, S, o) {
    const p = o.pluma || o.piel || o.pelo || o.quitina || "#2a2630", f = o.forma;
    if (f === "ave") {
      relleno(c, "M70 380 C72 300 104 252 150 246 C196 252 228 300 230 380 Z", metal(c, 70, 246, 230, 380, p), "#050407", 2);
      for (let r = 0; r < 5; r++) for (let k = -3; k <= 3; k++) { const x = 150 + k * 22 + (r % 2) * 11, y = 270 + r * 22; if (Math.abs(x - 150) > 60 + r * 6) continue; c.strokeStyle = cla(p, 0.18); c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x, y + 9); c.lineTo(x + 8, y); c.stroke(); }
      [[-1], [1]].forEach(([l]) => {
        relleno(c, `M${150 + l * 70} 268 C${150 + l * 112} 286 ${150 + l * 126} 330 ${150 + l * 120} 380 L${150 + l * 62} 380 C${150 + l * 70} 330 ${150 + l * 66} 300 ${150 + l * 70} 268 Z`, osc(p, 0.22), "#050407", 2);
        for (let i = 0; i < 4; i++) linea(c, osc(p, 0.5), 1.4, 150 + l * (76 + i * 10), 300 + i * 14, 150 + l * (78 + i * 10), 380);
      });
      return;
    }
    if (f === "murcielago") {
      relleno(c, "M110 380 C112 300 128 262 150 256 C172 262 188 300 190 380 Z", cuero(c, 110, 256, 190, 380, cla(p, 0.08)), "#050407", 2);
      [[-1], [1]].forEach(([l]) => {
        relleno(c, `M${150 + l * 26} 270 L${150 + l * 120} 236 L${150 + l * 132} 300 L${150 + l * 112} 380 L${150 + l * 40} 380 Z`, p, "#050407", 2);
        [[120, 236, 92, 380], [120, 236, 70, 380], [120, 236, 132, 300]].forEach(q => linea(c, osc(p, 0.5), 2.4, 150 + l * q[0], q[1], 150 + l * q[2], q[3]));
        disco(c, "#d9d1bb", 150 + l * 120, 236, 4);
      });
      if (o.collar) relleno(c, "M120 262 Q150 274 180 262 L182 274 Q150 286 118 274 Z", o.collar === "@col" ? S.col : o.collar, "#120406", 1.2);
      return;
    }
    if (f === "gato") {
      relleno(c, "M78 380 C80 300 110 252 150 248 C190 252 220 300 222 380 Z", cuero(c, 78, 248, 222, 380, p), "#050407", 2);
      relleno(c, "M128 262 Q150 296 172 262 L166 330 Q150 340 134 330 Z", cla(p, 0.12), null);
      [[112], [188]].forEach(([x]) => { relleno(c, `M${x - 22} 380 L${x - 18} 340 Q${x} 326 ${x + 18} 340 L${x + 22} 380 Z`, cla(p, 0.06), "#050407", 1.8); for (let i = -1; i <= 1; i++) linea(c, "#050407", 1.4, x + i * 9, 344, x + i * 9, 356); });
      return;
    }
    if (f === "tortuga") {
      relleno(c, "M132 230 L168 230 L174 290 L126 290 Z", metal(c, 126, 230, 174, 290, p), "#0e140a", 2);
      relleno(c, "M70 380 C76 312 104 280 150 278 C196 280 224 312 230 380 Z", metal(c, 70, 278, 230, 380, "#c9b46a"), "#2a240a", 2);
      for (let i = 0; i < 3; i++) linea(c, "#8a7a3a", 2, 92 + i * 4, 314 + i * 22, 208 - i * 4, 314 + i * 22);
      linea(c, "#8a7a3a", 2, 150, 284, 150, 380);
      [[-1], [1]].forEach(([l]) => relleno(c, `M${150 + l * 80} 318 C${150 + l * 128} 320 ${150 + l * 150} 352 ${150 + l * 146} 380 L${150 + l * 96} 380 Z`, metal(c, 150 + l * 80, 318, 150 + l * 150, 380, p), "#0e140a", 2));
      return;
    }
    if (f === "insecto") {
      relleno(c, "M104 380 C104 300 124 256 150 252 C176 256 196 300 196 380 Z", metal(c, 104, 252, 196, 380, p), "#0a0806", 2);
      for (let i = 0; i < 4; i++) relleno(c, `M${108 + i * 2} ${290 + i * 24} Q150 ${280 + i * 24} ${192 - i * 2} ${290 + i * 24} L${192 - i * 2} ${302 + i * 24} Q150 ${292 + i * 24} ${108 + i * 2} ${302 + i * 24} Z`, "#1c1a16", null);
      [[-1], [1]].forEach(([l]) => { for (let i = 0; i < 3; i++) { c.strokeStyle = "#1c1a16"; c.lineWidth = 4; c.lineCap = "round"; c.beginPath(); c.moveTo(150 + l * 40, 280 + i * 26); c.lineTo(150 + l * (90 + i * 6), 300 + i * 30); c.lineTo(150 + l * (100 + i * 4), 360 + i * 8); c.stroke(); } });
      c.save(); c.globalAlpha = 0.45; [[-1], [1]].forEach(([l]) => { c.fillStyle = "#e6f2f4"; c.beginPath(); c.ellipse(150 + l * 92, 250, 70, 22, l * -0.5, 0, 7); c.fill(); }); c.restore();
      return;
    }
    // escamas (Kirin y bestias de cuello largo)
    relleno(c, "M112 380 C114 300 126 250 150 244 C174 250 186 300 188 380 Z", metal(c, 112, 244, 188, 380, p), "#050407", 2);
    for (let r = 0; r < 6; r++) for (let k = -2; k <= 2; k++) { const x = 150 + k * 16 + (r % 2) * 8, y = 264 + r * 20; if (Math.abs(x - 150) > 30 + r * 2) continue; c.strokeStyle = "rgba(0,0,0,.3)"; c.lineWidth = 1.3; c.beginPath(); c.arc(x, y, 8, 0.2, Math.PI - 0.2); c.stroke(); }
    if (o.crin) for (let i = 0; i < 6; i++) relleno(c, `M${116 - i * 4} ${250 + i * 22} L${92 - i * 6} ${262 + i * 22} L${118 - i * 4} ${270 + i * 22} Z`, o.crin, null);
  },
  placas(c, S, o) { hombrerasPlaca(c, S, o.acero || S.acero, !!o.pesado); tabardo(c, S, o.pesado ? 22 : 14); },
  cuero(c, S, o) { cuerpoCuero(c, S, o.cuero || "#4a3722"); },
  tunica(c, S, o) { cuerpoTunica(c, S, o.tela || mix(S.ban, "#0c0a16", 0.25), 7); },
  piel(c, S, o) { cuerpoPiel(c, S, o.piel || "#463a2e"); linea(c, S.col, 6, 78, 262, 222, 330); },
  harapos(c, S, o) { cuerpoCuero(c, S, "#3a342c"); relleno(c, "M126 250 L174 250 L166 300 L134 300 Z", metal(c, 126, 250, 174, 300, o.carne || "#7d8a72"), "#0b0d09", 1.5); },
  jubon(c, S, o) { cuerpoTunica(c, S, S.col, 0); [70, 98, 126, 174, 202, 230].forEach(x => linea(c, S.ban, 7, x, 262, x + (x < 150 ? -10 : 10), 380)); disco(c, S.col, 56, 282, 30); disco(c, S.col, 244, 282, 30); [-12, 0, 12].forEach(d => { linea(c, S.ban, 4, 56 + d, 258, 56 + d, 306); linea(c, S.ban, 4, 244 + d, 258, 244 + d, 306); }); },
  sobreveste(c, S, o) { hombrerasPlaca(c, S, S.acero, false); relleno(c, "M96 250 L204 250 L214 380 L86 380 Z", cuero(c, 86, 250, 214, 380, "#e2dccb"), "#2a251c", 1.6); disco(c, S.ban, 150, 312, 20); for (let i = 0; i < 8; i++) linea(c, S.ban, 3, 150 + Math.cos(i * 0.785) * 24, 312 + Math.sin(i * 0.785) * 24, 150 + Math.cos(i * 0.785) * 34, 312 + Math.sin(i * 0.785) * 34); },
  abrigo(c, S, o) { cuerpoAbrigo(c, S, o.abrigo || o.tela || "#22202a"); },
  quitina(c, S, o) { cuerpoQuitina(c, S, o.quitina || "#6b4a2a"); },
  maquina(c, S, o) { cuerpoMaquina(c, S, o.metal || "#c79a44"); },
  legion(c, S, o) { cuerpoLegion(c, S, o.metal || "#b07a3c"); }
};

/* Los líderes de cada ejército: su propia cabeza y su cuerpo, con el aspecto de su figura del mapa */
/* Los gigantes de 2×2: el retrato copia la figura del tablero */
Object.assign(CABEZA2, {
  /* Rykerd: cabeza lisa y pálida, dos cuernos de cresta, ojos redondos que no parpadean y una sonrisa llena de dientes */
  rykerd(c, S, o) {
    const p = o.piel || "#cfc0ca", sb = "#8f8090";
    relleno(c, "M110 116 L66 34 L136 100 Z", metal(c, 66, 34, 136, 116, sb), "#140c12", 1.6);
    relleno(c, "M146 102 L136 16 L180 98 Z", metal(c, 136, 16, 180, 102, sb), "#140c12", 1.6);
    c.fillStyle = metal(c, 80, 96, 222, 232, p); c.beginPath(); c.ellipse(152, 162, 72, 58, 0.12, 0, 7); c.fill();
    c.strokeStyle = "#160e14"; c.lineWidth = 2.5; c.stroke();
    [[122, 150], [180, 146]].forEach(([x, y]) => { disco(c, "#1a1216", x, y, 21); disco(c, "#ff9a3a", x, y, 12); disco(c, "#2a0e04", x, y, 4.5); ojo(S, x, y, 9, 9, "#ff9a3a"); });
    relleno(c, "M94 184 Q150 212 212 178 Q198 236 152 240 Q108 238 94 184 Z", "#2a1a20", "#160e14", 2);
    for (let i = 0; i < 9; i++) {
      const t = (i + 0.5) / 9, x = 94 + (212 - 94) * t, ya = 184 + (178 - 184) * t + Math.sin(t * Math.PI) * 14;
      relleno(c, `M${x - 5} ${ya} L${x + 5} ${ya} L${x} ${ya + 15} Z`, "#f2ece4");
      if (i > 0 && i < 8) { const yb = 232 - Math.sin(t * Math.PI) * 4 - (1 - Math.sin(t * Math.PI)) * 30; relleno(c, `M${x - 4.5} ${yb} L${x + 4.5} ${yb} L${x} ${yb - 13} Z`, "#f2ece4"); }
    }
    filo(c, "M86 150 C88 120 116 104 148 104", "rgba(255,240,250,.45)", 1.6);
  },
  /* Zaphar: corona de púas doradas, un racimo de ojos, antenas y mandíbulas abiertas sobre una boca de dientes */
  zaphar(c, S, o) {
    const q = o.quitina || "#8a5a22", os = "#4a2e12", oro = "#e0b23a";
    c.strokeStyle = osc(q, 0.25); c.lineWidth = 6; c.lineCap = "round"; c.beginPath(); c.moveTo(124, 90); c.quadraticCurveTo(96, 30, 50, 24); c.moveTo(176, 90); c.quadraticCurveTo(206, 30, 252, 24); c.stroke();
    [[96, 100], [124, 82], [150, 76], [176, 82], [204, 100]].forEach(([x, y], i) => relleno(c, `M${x - 12} ${y + 14} L${x} ${y - 30 - (i === 2 ? 12 : 0)} L${x + 12} ${y + 14} Z`, metal(c, x - 12, y - 40, x + 12, y + 14, oro), "#3a2a08", 1.4));
    relleno(c, "M84 146 C84 90 120 74 150 74 C180 74 216 90 216 146 C216 190 196 220 150 226 C104 220 84 190 84 146 Z", metal(c, 80, 74, 220, 226, q), "#050304", 2.5);
    [[124, 120], [176, 120], [104, 146], [196, 146], [138, 150], [162, 150]].forEach(([x, y], i) => { const r = i < 2 ? 15 : 11; disco(c, "#0a0604", x, y, r); ojo(S, x, y, r * 0.55, r * 0.55, "#fff0a0"); });
    relleno(c, "M112 190 Q150 176 188 190 L182 232 Q150 246 118 232 Z", "#1a0e06", "#050304", 2);
    for (let i = 0; i < 6; i++) { const x = 122 + i * 11.2; relleno(c, `M${x - 4} 188 L${x + 4} 188 L${x} 202 Z`, "#efe6cf"); relleno(c, `M${x - 4} 236 L${x + 4} 236 L${x} 222 Z`, "#efe6cf"); }
    relleno(c, "M96 196 C64 210 52 250 74 280 C80 256 92 236 116 222 Z", metal(c, 52, 196, 116, 280, os), "#050304", 2);
    relleno(c, "M204 196 C236 210 248 250 226 280 C220 256 208 236 184 222 Z", metal(c, 184, 196, 248, 280, os), "#050304", 2);
    filo(c, "M92 140 C94 104 120 84 150 82", "rgba(255,240,200,.35)", 1.6);
  },
  /* El Primer Engranaje: yelmo con cresta de latón, visera negra con una línea de luz y su ojo, antenas a los lados */
  mecha(c, S, o) {
    const acero = "#3e4a44", laton = "#c79a44";
    linea(c, laton, 6, 96, 118, 66, 58); linea(c, laton, 6, 204, 118, 234, 58); disco(c, laton, 66, 58, 6); disco(c, laton, 234, 58, 6);
    relleno(c, "M140 74 L160 74 L178 8 L148 40 Z", metal(c, 140, 8, 178, 74, laton), "#2a1e08", 2);
    relleno(c, "M92 236 L88 132 L118 78 L182 78 L212 132 L208 236 Z", metal(c, 88, 78, 212, 236, acero), "#0a0c0b", 2.5);
    relleno(c, "M98 146 L202 146 L196 176 L104 176 Z", "#050605", "#0a0c0b", 1.5);
    c.fillStyle = "rgba(255,210,122,.85)"; c.fillRect(110, 159, 80, 3);
    ojo(S, 150, 160, 10, 10, "#ffd27a");
    relleno(c, "M116 196 L184 196 L174 232 L126 232 Z", metal(c, 116, 196, 184, 232, laton), "#2a1e08", 1.8);
    [130, 150, 170].forEach(x => linea(c, "#5a4418", 2, x, 202, x, 226));
    filo(c, "M96 138 L120 84 L180 84", "rgba(255,244,214,.35)", 1.6);
  }
});
Object.assign(CUERPO2, {
  /* Rykerd: alas acabadas en dedos, la cola de ramas con espinas asomando, cuello largo y el torso pálido con costillas */
  rykerd(c, S, o) {
    const p = o.piel || "#cfc0ca", sb = "#8f8090", rama = "#7d6f80";
    const espinas = (x0, y0, cx, cy, x1, y1, w) => {
      c.strokeStyle = rama; c.lineWidth = w; c.lineCap = "round"; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.stroke();
      for (let i = 1; i <= 5; i++) {
        const t = i / 6, u = 1 - t, x = u * u * x0 + 2 * u * t * cx + t * t * x1, y = u * u * y0 + 2 * u * t * cy + t * t * y1;
        const dx = 2 * u * (cx - x0) + 2 * t * (x1 - cx), dy = 2 * u * (cy - y0) + 2 * t * (y1 - cy), l = Math.hypot(dx, dy) || 1, sg = i % 2 ? 1 : -1, ln = w * 1.4 + 4;
        relleno(c, `M${x - dx / l * 3} ${y - dy / l * 3} L${x + dx / l * 3} ${y + dy / l * 3} L${x - dy / l * sg * ln + dx / l * 4} ${y + dx / l * sg * ln + dy / l * 4} Z`, rama);
      }
    };
    espinas(70, 380, 30, 300, 12, 230, 9); espinas(90, 380, 60, 290, 40, 200, 7); espinas(60, 350, 20, 340, 4, 300, 6);
    espinas(230, 380, 270, 300, 290, 236, 8);
    [-1, 1].forEach(l => {
      const hx = 150 + l * 74, mx = 150 + l * 118, my = 150;
      c.save(); c.globalAlpha = 0.5; relleno(c, `M${mx} ${my} L${150 + l * 150} 30 L${150 + l * 172} 84 L${150 + l * 182} 146 L${150 + l * 172} 206 Z`, "#d8a8b8"); c.restore();
      linea(c, sb, 8, hx, 290, mx, my);
      [[150 + l * 150, 30], [150 + l * 172, 84], [150 + l * 182, 146], [150 + l * 172, 206]].forEach(q => { linea(c, sb, 3.6, mx, my, q[0], q[1]); disco(c, "#efe6ea", q[0], q[1], 3.4); });
    });
    relleno(c, "M118 230 L182 230 L196 300 L104 300 Z", metal(c, 104, 230, 196, 300, p), "#160e14", 2);
    c.fillStyle = metal(c, 50, 260, 250, 420, p); c.beginPath(); c.ellipse(150, 352, 100, 86, 0, 0, 7); c.fill(); c.strokeStyle = "#160e14"; c.lineWidth = 2.2; c.stroke();
    for (let i = 0; i < 3; i++) { c.strokeStyle = "rgba(110,90,110,.75)"; c.lineWidth = 5; c.beginPath(); c.arc(150, 300 + i * 30, 54, 0.45, Math.PI - 0.45); c.stroke(); }
    c.strokeStyle = "#6d7178"; c.lineWidth = 3; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(56, 320); c.quadraticCurveTo(40, 352, 60, 380); c.moveTo(244, 320); c.quadraticCurveTo(260, 352, 240, 380); c.stroke(); c.setLineDash([]);
  },
  /* Zaphar: alas transparentes, el tórax de quitina con púas y dos guadañas alzadas */
  zaphar(c, S, o) {
    const q = o.quitina || "#8a5a22", os = "#4a2e12";
    c.save(); c.globalAlpha = 0.4; relleno(c, "M120 260 L10 120 L0 260 L80 300 Z", "#f0b84a"); relleno(c, "M180 260 L290 120 L300 260 L220 300 Z", "#ffd98a"); c.restore();
    cuerpoQuitina(c, S, q);
    [[56, 262], [244, 262]].forEach(([x, y]) => relleno(c, `M${x - 14} ${y} L${x + (x < 150 ? -18 : 18)} ${y - 46} L${x + 14} ${y} Z`, os, "#050304", 1.5));
    [-1, 1].forEach(l => {
      const ex = 150 + l * 118, ey = 300;
      linea(c, os, 16, 150 + l * 86, 340, ex, ey);
      relleno(c, `M${ex} ${ey - 6} L${ex + l * 16} ${ey - 14} L${150 + l * 96} ${130} L${ex - l * 6} ${ey + 8} Z`, metal(c, 150 + l * 96, 130, ex + l * 16, ey + 8, cla(q, 0.12)), "#050304", 2);
    });
  },
  /* El Primer Engranaje: torso de acero con placa de latón en uve y el engranaje del pecho; cada hombro es uno de sus autómatas */
  mecha(c, S, o) {
    const acero = "#3e4a44", laton = "#c79a44";
    relleno(c, "M70 250 L230 250 L222 380 L78 380 Z", metal(c, 70, 250, 230, 380, acero), "#0a0c0b", 2.2);
    relleno(c, "M86 262 L214 262 L150 340 Z", metal(c, 86, 262, 214, 340, laton), "#2a1e08", 2);
    c.strokeStyle = "#5a4418"; c.lineWidth = 5; c.beginPath(); c.arc(150, 300, 20, 0, 7); c.stroke();
    for (let i = 0; i < 8; i++) { const a = i * 0.785; linea(c, "#5a4418", 7, 150 + Math.cos(a) * 20, 300 + Math.sin(a) * 20, 150 + Math.cos(a) * 28, 300 + Math.sin(a) * 28); }
    S.ojos.push({ x: 150, y: 300, rx: 9, ry: 9, col: "#ffd27a" });
    [[-1, "#c9a23a"], [1, "#6fa36a"]].forEach(([l, col]) => {
      const x0 = 150 + l * 80, x1 = 150 + l * 146;
      relleno(c, `M${x0} 246 L${x1} 252 L${x1 - l * 6} 330 L${x0 + l * 4} 324 Z`, metal(c, Math.min(x0, x1), 246, Math.max(x0, x1), 330, col), "#0a0c0b", 2);
      linea(c, laton, 3, x0, 248, x1, 254);
      disco(c, "#050605", (x0 + x1) / 2, 290, 9); S.ojos.push({ x: (x0 + x1) / 2, y: 290, rx: 5, ry: 5, col: "#ffd27a" });
    });
    linea(c, laton, 3, 72, 380, 228, 380);
  }
});
const LIDER_VIS = {
  "caballeros-del-reino": T("lider", "lider"),
  "academia-arcana-de-dolbred": T("mitra", "tunica", { tela: "#3a3560", ojo: "#b98cff", grupo: "arcano" }),
  "trono-de-ceniza": T("lider", "lider", { acero: "#3a3432", ojo: "#ff8a3a", grupo: "cripta" }),
  "compania-dorada": T("plumas", "placas", { acero: "#c9a23a", pesado: true }),
  "hijos-del-acero": T("sombreroAla", "cuero", { cuero: "#4a3e30", pluma: true, grupo: "bosque" }),
  "santos-de-asmodeo": T("mitra", "sobreveste", { ojo: "#fff0b0", grupo: "arcano" }),
  nikaalia: T("fedora", "abrigo", { tela: "#15141a", abrigo: "#2a2630", ojo: "#ffd27a", cigarro: true }),
  seosan: T("kabuto", "placas", { metal: "#2b2a30", acero: "#2b2a30", mascara: "#c9a23a", pesado: true }),
  okran: T("barbaro", "piel", { piel: "#4a3626", pelo: "#3a2a1a", cuernos: true, ancho: 1.22, cuerpoAncho: 1.32 }),
  pelgiria: T("tricornio", "abrigo", { abrigo: "#2a3238", galon: "#e3bb4e", pluma: true, panuelo: true }),
  mravec: T("mantis", "quitina", { quitina: "#b08a2a", ojo: "#fff0a0", grupo: "cripta" }),
  nernib: T("gafas", "abrigo", { abrigo: "#2e3a33", cuero: "#3a4450", ojo: "#ffe36a" }),
  balutia: T("galea", "legion", { metal: "#c9a23a", cresta: true, ancho: 1.2 })
};
/* Los héroes. Adam y Rykerd siguen las referencias del autor (docs/fractura-expansion.md). */
const HEROE_VIS = {
  adam: T("adam", "adam", { acero: "#cdd4da", verde: "#1f9a66", ojo: "#dff6ea" }),
  mano_de_oro: T("capacete", "placas", { acero: "#2a2a30", pesado: true, ojo: "#ffd24a" }),
  engranaje: T("mecha", "mecha", { ojo: "#ffd27a", ancho: 1, cuerpoAncho: 1 }),
  ottavio: T("fedora", "abrigo", { tela: "#e9e4da", abrigo: "#15141a", ojo: "#ff7ad9", melena: "#2a1e1a" }),
  genichiro: T("cocodrilo", "placas", { piel: "#a8322a", barba: "#2a2420", acero: "#6a1e18", pesado: true, ojo: "#ffcf3a" }),
  reinhardt: T("general", "placas", { pelo: "#a8401e", acero: "#26262c", pesado: true, tras: "alabarda" }),
  brasa: T("elfo", "tunica", { tela: "#8a2a1a", ojo: "#ffd27a", grupo: "arcano", tras: "chispas" }),
  humores: T("sapo", "tunica", { tela: "#3a4a32", ojo: "#9af27a", grupo: "arcano" }),
  umbral: T("cogulla", "tunica", { tela: "#d9d2c0", ojo: "#b98cff", sol: true, grupo: "arcano" }),
  ceniciento: T("vacia", "placas", { acero: "#4a4442", pesado: true, ojo: "#ff8a3a", grupo: "cripta" }),
  vigilante: T("granYelmo", "placas", { halo: true, metal: "#f4f5f6", acero: "#e2e5e8", pesado: true, ojo: "#fff6c8", grupo: "arcano" }),
  ebonrabia: T("bestia", "piel", { pelo: "#17141a", piel: "#1d1a20", ojo: "#ff3a2a", cuerno: "#e0b23a", grupo: "bosque", tras: "chispas" }),
  dientesal: T("tricornio", "abrigo", { abrigo: "#8a1f1f", galon: "#ffffff", pluma: true }),
  zaphar: T("zaphar", "zaphar", { quitina: "#8a5a22", ojo: "#fff0a0", grupo: "cripta", ancho: 1, cuerpoAncho: 1 }),
  rykerd: T("rykerd", "rykerd", { piel: "#cfc0ca", ojo: "#ff9a3a", grupo: "cripta", ancho: 1, cuerpoAncho: 1 })
};

/* Las tropas nuevas (piqueros, jinetes, voladores...) toman el busto de una tropa a pie de su ejército
   y llevan detrás lo que las distingue: la pica, la cabeza de su montura o las alas */
const NUEVA = { piquero: ["guerrero", "pica"], jinete: ["guerrero", "montura"], hostigador: ["cazador", "montura"], catafracto: ["paladin", "montura"], jinete_alado: ["paladin", "alas"], volador: [null, "alas"] };
const MONTURA_RET = {
  "caballeros-del-reino": { jinete: ["caballo", "#7a5634"], jinete_alado: ["grifo", "#a57a46"] },
  "academia-arcana-de-dolbred": { jinete_alado: ["manticora", "#6a3a58"], volador: ["membrana", "#3a2d6b"] },
  "trono-de-ceniza": { jinete: ["hueso", "#b8b0a0"], jinete_alado: ["membrana", "#6a7a5a"], volador: ["plumas", "#1e1c22"] },
  "compania-dorada": { jinete: ["caballo", "#8a5a32"], hostigador: ["caballo", "#4a3424"], catafracto: ["caballo", "#c9a24a"] },
  "hijos-del-acero": { jinete: ["caballo", "#6e6a62"], hostigador: ["caballo", "#5a4636"] },
  "santos-de-asmodeo": { catafracto: ["caballo", "#f2ede2"], jinete_alado: ["grifo", "#ece6da"] },
  nikaalia: { jinete: ["caballo", "#1e1a22"], volador: ["membrana", "#2e2630"] },
  seosan: { hostigador: ["caballo", "#7a4a2e"] },
  okran: { jinete: ["lobo", "#7d7a74"], hostigador: ["lobo", "#9a8a72"] },
  mravec: { catafracto: ["escarabajo", "#2f3a2a"], jinete_alado: ["insecto", "#3f8f72"], volador: ["insecto", "#e3b23a"] },
  nernib: { jinete: ["rueda", "#c79a44"], volador: ["metal", "#c79a44"] },
  balutia: { jinete: ["caballo", "#5a3a24"], catafracto: ["caballo", "#b07a3c"] }
};
/* Los voladores sin jinete: el busto es el de la propia bestia */
const VOLADOR_RET = {
  "academia-arcana-de-dolbred": T("gato", "animal", { forma: "gato", pelo: "#141018", ojo: "#8fe8ff", grupo: "arcano", tras: "membrana", trasCol: "#3a2d6b", cuerpoAncho: 1 }),
  "trono-de-ceniza": T("cuervo", "animal", { forma: "ave", pluma: "#24222a", ojo: "#9af27a", grupo: "cripta", cuerpoAncho: 1 }),
  nikaalia: T("murcielago", "animal", { forma: "murcielago", piel: "#2e2630", ojo: "#ff4a4a", grupo: "cripta", collar: "@col", cuerpoAncho: 1 }),
  mravec: T("hormiga", "animal", { forma: "insecto", quitina: "#c9962a", ojo: "#1c1a16", grupo: "cripta", cuerpoAncho: 1 }),
  nernib: T("lente", "maquina", { metal: "#a0623c", antena: true, ojo: "#8fd8ff" })
};
/* Las tropas propias nuevas: su propio busto */
const UNICAS_RET = {
  heraldo: T("capacete", "sobreveste", { tras: "estandarte" }),
  golem: T("vacia", "placas", { acero: "#7a7088", ojo: "#c79bff", pesado: true, grupo: "arcano", ancho: 1.25, cuerpoAncho: 1.36 }),
  coloso: T("craneoCiervo", "harapos", { carne: "#d9d1bb", ojo: "#9af27a", grupo: "cripta", ancho: 1.2, cuerpoAncho: 1.36 }),
  cobrador: T("plumas", "jubon", { tras: "monedas" }),
  halconero: T("sombreroAla", "cuero", { cuero: "#4a3e30", grupo: "bosque", tras: "halcon" }),
  inquisidor: T("sombreroAla", "abrigo", { abrigo: "#8a1f1f", tela: "#1a1418", ojo: "#fff0b0", grupo: "arcano" }),
  sicario: T("fedora", "abrigo", { tela: "#141218", abrigo: "#141218", bufanda: true, ojo: "#ffd27a" }),
  aguila: T("cuervo", "animal", { forma: "ave", pluma: "#6a4a2c", testa: "#efe6cf", pico: "#e3bb4e", ojo: "#ffd27a", grupo: "bosque", cuerpoAncho: 1 }),
  tortuga: T("reptil", "animal", { forma: "tortuga", piel: "#5a7a52", ojo: "#ffd27a", ancho: 1.2, cuerpoAncho: 1.15, tras: "caparazon" }),
  zapadora: T("hormiga", "quitina", { quitina: "#8a6a3a", grupo: "cripta", tras: "pico" }),
  carro: T("gafas", "maquina", { metal: "#6a6e74", ojo: "#ffd48a", tras: "rueda", trasCol: "#6a6e74" }),
  escorpion: T("galea", "legion", { metal: "#9aa0a8", tras: "ballesta" }),
  // Sanadores: el busto de su ejército con la bolsa de curar delante
  capellan: T("cogulla", "tunica", { tela: "#e9e4da", ojo: "#fff0b0", sol: true, grupo: "arcano", tras: "botiquin" }),
  alquimista: T("gafas", "tunica", { tela: "#3a4a32", ojo: "#9af27a", grupo: "arcano", tras: "botiquin" }),
  embalsamador: T("capirote", "harapos", { tela: "#1a1814", carne: "#c9b48a", ojo: "#9af27a", grupo: "cripta", tras: "vendas" }),
  barbero: T("plumas", "jubon", { tras: "botiquin" }),
  curandero: T("sombreroAla", "cuero", { cuero: "#5a4a36", grupo: "bosque", tras: "botiquin" }),
  matasanos: T("fedora", "abrigo", { tela: "#e9e4da", abrigo: "#d9d2c0", ojo: "#9be8ff", tras: "botiquin" }),
  monje: T("kasa", "tunica", { tela: "#c9862e", grupo: "bosque", tras: "botiquin" }),
  chaman: T("craneoCiervo", "piel", { piel: "#3a2c20", grupo: "bosque", tras: "botiquin" }),
  cirujano: T("tricornio", "cuero", { cuero: "#3a3340", tras: "botiquin" }),
  nodriza: T("hormiga", "quitina", { quitina: "#c9a964", ojo: "#3a2a10", grupo: "cripta", tras: "botiquin" }),
  mecanico: T("gafas", "cuero", { cuero: "#4a4038", ojo: "#ffd48a", tras: "llave" }),
  medicus: T("galea", "legion", { metal: "#9aa0a8", tras: "botiquin" })
};
function visNueva(facId, clase) {
  if (UNICAS_RET[clase]) return UNICAS_RET[clase];
  const [de, tras] = NUEVA[clase];
  const base = clase === "volador" ? VOLADOR_RET[facId] : (VIS[facId] && (VIS[facId][de] || (de === "paladin" ? T("paladin", "placas") : VIS[facId].guerrero))) || T(de, de === "paladin" ? "placas" : de === "cazador" ? "cuero" : "cuero");
  if (!base) return null;
  const m = (MONTURA_RET[facId] || {})[clase] || ["caballo", "#6b4a2e"];
  if (clase === "volador") return base;
  return Object.assign({}, base, { tras: tras === "montura" ? m[0] : tras === "alas" ? m[0] : tras, trasCol: m[1], barda: clase === "catafracto" ? osc(m[1], 0.1) : null });
}
const TRAS = {
  pica(c, S) { linea(c, "#2a1a0c", 9, 60, 380, 288, 64); linea(c, "#6a4a2c", 6, 60, 380, 288, 64); relleno(c, "M280 76 L300 34 L296 84 Z", "#cfd6dc", "#20262c", 1.6); linea(c, S.col, 4, 266, 98, 280, 106); },
  alabarda(c, S) { linea(c, "#3a2614", 7, 44, 380, 252, 10); relleno(c, "M246 22 C268 10 284 30 276 52 L256 40 Z", "#9aa0a8", "#20262c", 1.6); relleno(c, "M252 10 L262 -16 L258 14 Z", "#cfd6dc", "#20262c", 1.2); },
  /* Las monturas asoman abajo a la izquierda, delante del busto */
  caballo(c, S, o) {
    const p = o.trasCol || "#6b4a2e", d = osc(p, 0.35);
    relleno(c, "M18 380 L56 286 L104 298 L120 380 Z", cuero(c, 18, 286, 120, 380, p), "#0a0604", 2);
    relleno(c, "M96 294 L126 380 L110 380 L86 302 Z", osc(p, 0.55), null);
    c.save(); c.translate(54, 264); c.rotate(0.55);
    relleno(c, "M-22 -40 C-26 -10 -20 30 -12 52 C-4 62 12 62 18 50 C24 26 22 -14 16 -42 C6 -54 -14 -52 -22 -40 Z", cuero(c, -26, -54, 24, 62, p), "#0a0604", 2);
    disco(c, d, -2, 46, 12); disco(c, "#0a0604", -6, 50, 2.2); disco(c, "#0a0604", 4, 50, 2.2);
    c.restore();
    relleno(c, "M62 228 L68 202 L78 232 Z", p, "#0a0604", 1.4);
    disco(c, "#0a0604", 68, 252, 4.4); disco(c, "rgba(255,255,255,.5)", 69.4, 250.6, 1.2);
    linea(c, S.col, 3, 46, 238, 36, 302);
    if (o.barda) relleno(c, "M24 380 L52 300 L102 312 L114 380 Z", o.barda, "#0a0604", 1.6);
  },
  hueso(c, S, o) { TRAS.caballo(c, S, { trasCol: o.trasCol }); for (let i = 0; i < 4; i++) linea(c, "#2a2622", 2, 40 + i * 16, 320, 50 + i * 16, 380); disco(c, "#9af27a", 68, 252, 4.6); },
  lobo(c, S, o) {
    const p = o.trasCol || "#7d7a74";
    relleno(c, "M10 380 L40 300 L104 310 L118 380 Z", cuero(c, 10, 300, 118, 380, p), "#0a0604", 2);
    relleno(c, "M30 300 C20 276 30 250 56 244 C84 240 104 262 98 290 L70 316 L18 324 Z", cuero(c, 18, 240, 104, 324, p), "#0a0604", 2);
    relleno(c, "M40 252 L34 214 L58 246 Z M74 246 L90 212 L92 254 Z", osc(p, 0.25), "#0a0604", 1.4);
    relleno(c, "M18 318 L4 330 L30 330 Z", "#0a0604"); c.fillStyle = "#efe6cf"; c.beginPath(); c.moveTo(14, 318); c.lineTo(18, 330); c.lineTo(22, 318); c.fill();
    disco(c, "#ffd27a", 50, 276, 3.6); disco(c, "#ffd27a", 76, 274, 3.6);
  },
  escarabajo(c, S, o) { relleno(c, "M0 380 C4 300 50 266 120 280 L130 380 Z", metal(c, 0, 266, 130, 380, o.trasCol || "#2f3a2a"), "#050604", 2); linea(c, "rgba(0,0,0,.5)", 2, 64, 274, 62, 380); relleno(c, "M30 290 L6 250 L44 282 Z", "#1c1a16"); },
  rueda(c, S, o) { c.strokeStyle = o.trasCol || "#c79a44"; c.lineWidth = 6; c.beginPath(); c.arc(64, 330, 52, 0, 7); c.stroke(); for (let k = 0; k < 6; k++) linea(c, "#8a8e94", 2, 64, 330, 64 + Math.cos(k) * 52, 330 + Math.sin(k) * 52); disco(c, "#3a3c40", 64, 330, 8); },
  grifo(c, S, o) { TRAS.plumas(c, S, o); },
  plumas(c, S, o) {
    const p = o.trasCol || "#6a4a2c";
    [-1, 1].forEach(l => { for (let i = 0; i < 5; i++) relleno(c, `M${150 + l * 70} 270 L${150 + l * (120 + i * 8)} ${70 + i * 30} L${150 + l * (104 + i * 8)} ${96 + i * 30} Z`, i % 2 ? osc(p, 0.2) : p, "#0a0604", 1.2); });
  },
  membrana(c, S, o) {
    const p = o.trasCol || "#3a2d38";
    [-1, 1].forEach(l => { relleno(c, `M${150 + l * 66} 270 L${150 + l * 130} 70 L${150 + l * 146} 140 L${150 + l * 140} 210 L${150 + l * 110} 250 Z`, p, "#050304", 1.6); linea(c, osc(p, 0.4), 3, 150 + l * 66, 270, 150 + l * 130, 70); linea(c, osc(p, 0.4), 2, 150 + l * 130, 70, 150 + l * 140, 210); });
  },
  manticora(c, S, o) { TRAS.membrana(c, S, o); c.strokeStyle = "#8a5a2a"; c.lineWidth = 8; c.lineCap = "round"; c.beginPath(); c.moveTo(250, 380); c.quadraticCurveTo(300, 260, 250, 190); c.stroke(); relleno(c, "M250 190 L236 164 L262 176 Z", "#2a1a22"); },
  insecto(c, S, o) { c.save(); c.globalAlpha = 0.5; [-1, 1].forEach(l => { c.fillStyle = "#cfeef0"; c.beginPath(); c.ellipse(150 + l * 104, 150, 70, 22, l * -0.6, 0, 7); c.fill(); c.beginPath(); c.ellipse(150 + l * 96, 206, 60, 18, l * -0.3, 0, 7); c.fill(); }); c.restore(); },
  metal(c, S, o) { [-1, 1].forEach(l => { linea(c, o.trasCol || "#c79a44", 4, 150 + l * 60, 230, 150 + l * 146, 120); c.save(); c.globalAlpha = 0.75; relleno(c, `M${150 + l * 60} 230 L${150 + l * 146} 120 L${150 + l * 140} 190 Z`, "#d8c9a6", "#3a2a14", 1.2); c.restore(); }); },
  botiquin(c) { relleno(c, "M196 300 L262 296 L268 368 L200 372 Z", cuero(c, 196, 296, 268, 372, "#6a4a2c"), "#1a0e06", 2); relleno(c, "M222 310 L240 309 L242 360 L224 361 Z", "#efe6cf", null); relleno(c, "M208 328 L256 326 L256 342 L208 344 Z", "#efe6cf", null); disco(c, "#8fd8ff", 214, 288, 9); relleno(c, "M210 270 L218 270 L218 282 L210 282 Z", "#c9a964", null); },
  vendas(c) { for (let i = 0; i < 5; i++) linea(c, "#e8e0cb", 6, 40 + i * 4, 300 + i * 14, 120 + i * 4, 286 + i * 14); relleno(c, "M204 300 L250 300 L246 362 L208 362 Z", "#c9a964", "#3a2a10", 2); },
  llave(c) { linea(c, "#8a8e94", 10, 60, 380, 120, 270); disco(c, "#8a8e94", 124, 262, 18); disco(c, "#2a2a2e", 124, 262, 8); },
  estandarte(c, S) { linea(c, "#5a3e24", 6, 236, 380, 250, 20); relleno(c, "M250 24 L250 120 L196 104 L196 36 Z", S.col, "#120406", 1.6); relleno(c, "M222 52 L232 66 L222 80 L212 66 Z", S.ban, null); },
  monedas(c) { [[52, 318], [70, 300], [238, 324], [256, 304], [244, 286]].forEach(([x, y]) => { disco(c, "#c9a24a", x, y, 12); disco(c, "#e3bb4e", x, y, 9); linea(c, "#8a6a1e", 1.4, x - 4, y, x + 4, y); }); },
  halcon(c) { relleno(c, "M206 236 C214 214 240 206 252 218 C262 230 252 250 236 256 L214 262 Z", cuero(c, 206, 206, 262, 262, "#6a4a2c"), "#1a0e06", 1.6); disco(c, "#efe6cf", 246, 214, 12); relleno(c, "M254 212 L268 218 L254 222 Z", "#e3bb4e"); disco(c, "#0a0705", 248, 211, 2.6); relleno(c, "M210 236 L170 200 L198 248 Z", osc("#6a4a2c", 0.2), "#1a0e06", 1.2); },
  caparazon(c) { relleno(c, "M20 300 C30 200 270 200 280 300 Z", metal(c, 20, 200, 280, 300, "#4a6a3a"), "#0e140a", 2); for (let i = -2; i <= 2; i++) { c.strokeStyle = "#2f4a2a"; c.lineWidth = 2; c.beginPath(); c.arc(150 + i * 46, 290, 22, Math.PI, 0); c.stroke(); } },
  pico(c) { linea(c, "#5a3e24", 6, 40, 380, 240, 120); relleno(c, "M226 112 C246 96 270 100 282 118 L244 128 Z", "#9aa0a8", "#20262c", 1.4); },
  ballesta(c) { linea(c, "#6a4a2c", 10, 20, 150, 280, 150); c.strokeStyle = "#5a3e24"; c.lineWidth = 6; c.beginPath(); c.moveTo(30, 100); c.quadraticCurveTo(150, 190, 270, 100); c.stroke(); linea(c, "#d9d1bb", 1.6, 30, 100, 270, 100); relleno(c, "M280 144 L298 150 L280 156 Z", "#cfd6dc"); },
  chispas(c) { for (let i = 0; i < 10; i++) { const x = 40 + (i % 5) * 54, y = 60 + Math.floor(i / 5) * 230; linea(c, "#ffe36a", 2, x, y, x + 10, y - 16); linea(c, "#ffe36a", 2, x + 10, y - 16, x + 2, y - 26); } },
  rayos(c) { [[30, 40], [252, 70], [40, 300], [260, 310]].forEach(([x, y]) => { linea(c, "#bff2ff", 3, x, y, x + 14, y + 26); linea(c, "#bff2ff", 3, x + 14, y + 26, x + 4, y + 40); linea(c, "#bff2ff", 3, x + 4, y + 40, x + 18, y + 64); }); }
};

const GRUPO = { guerrero: "ruinas", caballero: "ruinas", paladin: "ruinas", lider: "ruinas", mercenario: "ruinas", ballestero: "ruinas", cazador: "bosque", picaro: "bosque", salvaje: "bosque", arcanista: "arcano", archimago: "arcano", sanador: "arcano", eco: "arcano", esqueleto: "cripta" };
const ACEROS = ["#8a939e", "#7b8791", "#8f8d86", "#6f7d7a", "#948873"];
const OJOS = { guerrero: "#e6b04a", paladin: "#ffd27a", caballero: "#ffb84a" };


  /* =========================================================================
     UN RETRATO. Tres capas: fondo, figura (respira) y velo final (viñeta, grano, marco, galones y cinta).
     Entre la figura y el velo se pintan lo que se mueve: niebla, ojos encendidos y brasas.
  ========================================================================= */
  const RANGO_COL = ["#5b4660", "#8f8498", "#c4c9d2", "#e0b24c", "#f0cf6a"];
  const OJO_ORIGEN = { eco: "#8fe8ff", criatura: "#a6e36a" };

  // Estilos de presentación del retrato (luz, velo, halos de ojos, nitidez). El elegido es ESTILO_DEFECTO; las otras
  // opciones se pueden ver con o.estilo o window.FRACTURA_ESTILO_RETRATO (tools/fractura-retratos/opciones_retratos.html)
  const ESTILOS = {
    actual:    { luz: "actual", velo: 0.82, grano: true,  niebla: true,  halo: 3.6, nitido: false },
    limpio:    { luz: "no",     velo: 0.3,  grano: false, niebla: false, halo: 1.8, nitido: true },
    contraste: { luz: "suave",  velo: 0.45, grano: false, niebla: false, halo: 2.2, nitido: true },
    foco:      { luz: "borde",  velo: 0.6,  grano: false, niebla: false, halo: 2.2, nitido: true, foco: true },
    vivo:      { luz: "no",     velo: 0.38, grano: false, niebla: false, halo: 2,   nitido: true, filtro: "contrast(1.12) saturate(1.18) brightness(1.06)" }
  };
  const ESTILO_DEFECTO = "vivo";
  const estiloDe = o => ESTILOS[o.estilo || window.FRACTURA_ESTILO_RETRATO || ESTILO_DEFECTO] || ESTILOS.actual;

  function construir(canvas, s, o) {
    const EST = estiloDe(o);
    const wpx = o.w || +canvas.dataset.w || 170;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const bw = Math.round(wpx * dpr), bh = Math.round(bw * H / W), esc = bw / W;
    if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
    const mk = () => { const k = document.createElement("canvas"); k.width = bw; k.height = bh; const x = k.getContext("2d"); x.setTransform(esc, 0, 0, esc, 0, 0); return [k, x]; };
    const [kb, cb] = mk(), [kf, cf] = mk(), [ko, co] = mk();
    const fac = FACCIONES[o.faccion] || FACCIONES[Object.keys(FACCIONES)[0]];
    const r = rng(hashStr(String(s.id)));
    // La receta de esta tropa en su ejército; si no tiene, la cabeza y el cuerpo de su clase
    const facId = D.faccionReal ? D.faccionReal(o.faccion) : o.faccion;
    let vis = (o.heroe && HEROE_VIS[o.heroe]) || (s.clase === "lider" && LIDER_VIS[facId]) || (VIS[facId] && VIS[facId][s.clase]) || null;
    if (!vis && (NUEVA[s.clase] || UNICAS_RET[s.clase])) vis = visNueva(facId, s.clase);
    const BASE = { capo: "picaro", maestro: "guerrero", berserker: "guerrero", barrilero: "mercenario", quimera: "salvaje", automata: "paladin", condenado: "esqueleto", heroe: "lider" };
    const cl = CABEZA[s.clase] ? s.clase : BASE[s.clase] || "guerrero";
    const victorias = s.victorias || 0;
    let rango = 0; RANGOS.forEach((x, i) => { if (victorias >= x.desde) rango = i; });
    const S = {
      col: fac.color, ban: fac.bandera, oro: mix(fac.color, "#6b5010", 0.35), cl, grupo: (vis && vis.grupo) || GRUPO[cl] || "ruinas", ojos: [], r,
      ojoCol: (vis && vis.ojo) || OJOS[cl] || "#ffcf6a", ojoOrigen: s.reanimado ? "#c9f0c9" : OJO_ORIGEN[s.origen] || null,
      acero: ACEROS[Math.floor(r() * ACEROS.length)], pelaje: ["#4a3c40", "#5a4630", "#3c4650", "#5a3a30"][Math.floor(r() * 4)], fase: r() * 6
    };
    if (cl === "esqueleto" && !vis) S.ban = "#4a3a30";
    // Retrato dibujado a mano: el que se pasa (o.sprite) o el del registro de su ejército (assets/fractura/retratos).
    // Sus ojos son los píxeles del color de ojos de esa tropa.
    const sprite = o.sprite || (o.sinMano ? null : o.criatura ? spriteMano("criaturas", o.criatura, o.alListo, OJO_CRIATURA[o.criatura] || S.ojoCol, EST.luz) : o.heroe ? spriteMano("heroes", o.heroe, o.alListo, OJO_PNG["heroes/" + o.heroe] || S.ojoCol, EST.luz) : (k => spriteMano(facId, k, o.alListo, OJO_PNG[facId + "/" + k] || S.ojoCol, EST.luz))(claveMano(facId, s)));
    if (vis && vis.acero) S.acero = vis.acero;
    // Fondo y marco de su ejército (assets/fractura/marcos, tools/fractura-marcos); mientras cargan, la escena de siempre
    const MK = marcosDe(o.criatura ? "criaturas" : facId, o.alListo);
    if (MK) { cb.imageSmoothingEnabled = false; cb.drawImage(MK.fondo, 0, 0, W, H); } else escena(cb, S);
    if (EST.foco) {                                    // un foco del color del ejército detrás de la cabeza
      const g = cb.createRadialGradient(150, 150, 10, 150, 165, 170); g.addColorStop(0, mix(fac.color, "#ffffff", 0.25) + "88"); g.addColorStop(0.55, fac.color + "33"); g.addColorStop(1, "#00000000");
      cb.fillStyle = g; cb.fillRect(0, 0, W, H);
    }
    // Un retrato dibujado a mano sustituye a la figura pintada por código
    // el color de los ojos es el de esta tropa (el sprite se pudo preparar antes, al precargar, sin saberlo)
    const ojoTropa = o.criatura ? OJO_CRIATURA[o.criatura] || S.ojoCol : o.heroe ? OJO_PNG["heroes/" + o.heroe] || S.ojoCol : OJO_PNG[facId + "/" + claveMano(facId, s)] || S.ojoCol;
    if (sprite) S.ojos = sprite.ojos.map(e => Object.assign({}, e, { col: S.ojoOrigen || ojoTropa }));
    else {
    const DELANTE = { pica: 1, caballo: 1, hueso: 1, lobo: 1, escarabajo: 1, rueda: 1, botiquin: 1, vendas: 1, llave: 1 };
    if (vis && vis.tras && !DELANTE[vis.tras]) TRAS[vis.tras](cf, S, vis);
    const kcu = vis ? vis.cuerpoAncho || 1.16 : CUERPO_ANCHO[cl] || 1.2;
    cf.save(); cf.translate(150, 0); cf.scale(kcu, 1); cf.translate(-150, 0);
    if (vis) CUERPO2[vis.cuerpo](cf, S, vis); else (CUERPO[cl] || CUERPO.guerrero)(cf, S);
    cf.restore();
    const propia = vis && CABEZA2[vis.cabeza];
    S.k = vis ? vis.ancho || (propia ? 1.12 : ANCHO[vis.cabeza] || 1.15) : ANCHO[cl] || 1.15;
    S.ky = vis ? (propia ? 1 : ALTO[vis.cabeza] || 1) : ALTO[cl] || 1;
    cf.save(); cf.translate(150, 226); cf.scale(S.k, S.ky); cf.translate(-150, -226);
    if (vis) (CABEZA2[vis.cabeza] || CABEZA[vis.cabeza] || CABEZA.guerrero)(cf, S, vis); else (CABEZA[cl] || CABEZA.guerrero)(cf, S);
    cf.restore();
    if (vis && vis.tras && DELANTE[vis.tras]) TRAS[vis.tras](cf, S, vis);
    }
    // cicatrices: marcas en el yelmo o la capucha
    const nCic = sprite ? 0 : Math.min(4, s.cicatrices || 0);
    for (let i = 0; i < nCic; i++) {
      const x = 118 + r() * 64, y = 92 + r() * 90;
      cf.lineCap = "round"; cf.strokeStyle = "rgba(0,0,0,.55)"; cf.lineWidth = 1.8; cf.beginPath(); cf.moveTo(x, y); cf.lineTo(x + 14, y + 18); cf.stroke();
      cf.strokeStyle = "rgba(255,240,210,.35)"; cf.lineWidth = 0.8; cf.beginPath(); cf.moveTo(x + 1.5, y); cf.lineTo(x + 15.5, y + 18); cf.stroke();
    }
    // herido: lo pintan los adornos (venda en el pecho y en la frente, en píxeles); el trapo de antes solo sin adornos
    if (o.herido && o.sinAdornos) {
      relleno(cf, "M58 262 L108 250 L150 300 L128 322 Z", "#d9d2bf", "#2a241a", 1.4);
      cf.strokeStyle = "rgba(0,0,0,.25)"; cf.lineWidth = 1; cf.beginPath(); cf.moveTo(70, 266); cf.lineTo(132, 314); cf.moveTo(84, 258); cf.lineTo(142, 306); cf.stroke();
      cf.fillStyle = "#7a1212"; cf.beginPath(); cf.ellipse(112, 292, 9, 12, 0.6, 0, 7); cf.fill();
      cf.fillStyle = "rgba(122,18,18,.5)"; cf.beginPath(); cf.ellipse(120, 312, 4, 10, 0.4, 0, 7); cf.fill();
    }
    // luto: brazalete negro con hilo dorado sobre el hombro
    if (s.luto) {
      relleno(cf, "M16 300 L74 272 L82 294 L22 324 Z", "#0d0b0e", "#000", 1);
      cf.strokeStyle = S.oro; cf.lineWidth = 1.4; cf.beginPath(); cf.moveTo(22, 306); cf.lineTo(76, 280); cf.stroke();
    }
    // velo final: viñeta, grano, marco con el color del rango, galones y cinta de capitán
    const vg = co.createRadialGradient(150, 170, 90, 150, 190, 270); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, `rgba(0,0,0,${EST.velo})`);
    co.fillStyle = vg; co.fillRect(0, 0, W, H);
    if (EST.grano) { co.fillStyle = "rgba(255,255,255,.035)"; for (let i = 0; i < 1100; i++) co.fillRect(r() * W, r() * H, 1, 1); }
    if (MK) {
      co.imageSmoothingEnabled = false; co.drawImage(MK.marco, 0, 0, W, H);
      // el rango alto, un filete de su color por dentro del marco (los galones siguen abajo)
      if (rango >= 3) { co.strokeStyle = RANGO_COL[rango]; co.globalAlpha = rango >= 4 ? 0.8 : 0.55; co.lineWidth = 2; co.strokeRect(22, 22, W - 44, H - 44); co.globalAlpha = 1; }
    } else {
      const colMarco = rango >= 3 ? RANGO_COL[rango] : fac.color;
      co.strokeStyle = colMarco; co.globalAlpha = rango >= 3 ? 0.85 : 0.42; co.lineWidth = rango >= 3 ? 2.6 : 1.5; co.strokeRect(5, 5, W - 10, H - 10);
      co.globalAlpha = rango >= 4 ? 0.7 : 0.18; co.lineWidth = 1; co.strokeRect(11, 11, W - 22, H - 22); co.globalAlpha = 1;
      if (rango >= 4) [[11, 11], [W - 11, 11], [11, H - 11], [W - 11, H - 11]].forEach(p => { co.fillStyle = RANGO_COL[4]; co.beginPath(); co.arc(p[0], p[1], 5, 0, 7); co.fill(); });
    }
    if (o.heroe || s.clase === "lider") {
      // Héroes y líderes: un filete dorado (por dentro del marco de su ejército, que se sigue viendo) y su insignia arriba
      co.strokeStyle = "#e3bb4e";
      if (MK) { co.globalAlpha = 0.85; co.lineWidth = 2.5; co.strokeRect(21, 21, W - 42, H - 42); co.globalAlpha = 1; }
      else { co.globalAlpha = 0.9; co.lineWidth = 3; co.strokeRect(5, 5, W - 10, H - 10); co.globalAlpha = 0.5; co.lineWidth = 1; co.strokeRect(12, 12, W - 24, H - 24); co.globalAlpha = 1; }
      co.fillStyle = "#0b0910"; co.beginPath(); co.arc(W / 2, 14, 15, 0, 7); co.fill();
      co.fillStyle = "#f0cf6a"; co.beginPath();
      if (o.heroe) for (let i = 0; i < 10; i++) { const rr = i % 2 ? 4.6 : 11, a = -Math.PI / 2 + (i * Math.PI) / 5; co.lineTo(W / 2 + Math.cos(a) * rr, 15 + Math.sin(a) * rr); }
      else { co.moveTo(W / 2 - 10, 21); co.lineTo(W / 2 - 10, 9); co.lineTo(W / 2 - 5, 15); co.lineTo(W / 2, 6); co.lineTo(W / 2 + 5, 15); co.lineTo(W / 2 + 10, 9); co.lineTo(W / 2 + 10, 21); }
      co.closePath(); co.fill();
    }
    co.strokeStyle = RANGO_COL[Math.max(2, rango)]; co.lineWidth = 5; co.lineCap = "round"; co.lineJoin = "round";
    for (let i = 0; i < rango; i++) { const y = H - 26 - i * 15; co.beginPath(); co.moveTo(22, y + 8); co.lineTo(40, y); co.lineTo(58, y + 8); co.stroke(); }
    if (s.capitan) {
      relleno(co, "M236 0 L284 0 L284 76 L260 62 L236 76 Z", S.ban, "#050303", 2);
      co.strokeStyle = S.oro; co.lineWidth = 1.5; co.strokeRect(241, 4, 38, 62);
      co.fillStyle = "#f4ecd8"; co.font = "bold 24px Cinzel, Georgia, serif"; co.textAlign = "center"; co.textBaseline = "middle"; co.fillText(["", "I", "II", "III"][s.compania] || "C", 260, 34);
    }
    const AD = o.sinAdornos ? null : adornos(s, o, S, sprite, fac);
    const [kd, cdd] = mk(), [kz, czz] = mk(), [kh, chh] = mk();
    canvas.__anclas = AD ? AD.anclas : null;
    if (AD) { AD.capas.detras.forEach(f => f(cdd)); AD.capas.delante.forEach(f => f(czz)); AD.capas.cabeza.forEach(f => f(chh)); }
    const embers = Array.from({ length: 12 }, () => ({ x: r() * W, y: r() * H, v: 6 + r() * 12, f: r() * 6 }));
    const c = canvas.getContext("2d");
    return function cuadro(t) {
      const anim = !!o.anim && !REDUCIDO;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, bw, bh);
      const resp = anim ? Math.sin(t * 1.5 + S.fase) * 1.8 * esc : 0;
      if (o.soloFigura) canvas.__ojos = S.ojos.map(e => ({ x: e.x, y: e.y, rx: e.rx, ry: e.ry, col: e.col }));
      else c.drawImage(kb, 0, 0);
      if (AD) c.drawImage(kd, 0, 0);                    // lo que va detrás de la figura (capa, estandarte, arma, escudo)
      let alzaOjos = 0;
      if (sprite) {
        // Respira deformando el dibujo: la cabeza sube y el pecho se estira; se elige el fotograma por la fase
        const sp = sprite, fase = anim ? (Math.sin(t * 1.5 + S.fase) + 1) / 2 : 0, k = Math.round(fase * (sp.cuadros.length - 1));
        c.imageSmoothingEnabled = !EST.nitido; if (EST.filtro) c.filter = EST.filtro;
        if (AD && AD.palido) c.filter = (EST.filtro ? EST.filtro + " " : "") + "saturate(.7) brightness(.9)";   // el herido, más pálido
        c.drawImage(sp.cuadros[k], 0, 0, bw, bh);
        c.filter = "none"; c.imageSmoothingEnabled = true;
        alzaOjos = -sp.alza * (k / (sp.cuadros.length - 1)) * esc;
        c.drawImage(kf, 0, 0);
      } else c.drawImage(kf, 0, resp);
      if (AD) { c.drawImage(kz, 0, 0); c.drawImage(kh, 0, sprite ? alzaOjos : resp); }   // delante y en la cabeza (sube con la respiración)
      c.setTransform(esc, 0, 0, esc, 0, 0);
      if (o.soloFigura) return;
      if (anim && EST.niebla) {
        c.fillStyle = "rgba(150,160,170,.07)";
        for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(((t * (8 + i * 5) + i * 120) % (W + 240)) - 120, 330 + i * 18, 120, 22, 0, 0, 7); c.fill(); }
      }
      S.ojos.forEach((e, i) => {
        const f = anim ? 0.78 + 0.22 * Math.sin(t * 3.1 + i * 1.7 + S.fase) : 1, y = e.y + (sprite ? alzaOjos : resp) / esc;
        const hr = e.rx * EST.halo, g = c.createRadialGradient(e.x, y, 0, e.x, y, hr); g.addColorStop(0, e.col + "aa"); g.addColorStop(1, e.col + "00");
        c.globalAlpha = f; c.fillStyle = g; c.beginPath(); c.arc(e.x, y, hr, 0, 7); c.fill(); c.globalAlpha = 1;
        c.fillStyle = e.col; c.beginPath(); c.ellipse(e.x, y, e.rx * 0.62, e.ry * 0.8, 0, 0, 7); c.fill();
        c.fillStyle = "#fff"; c.globalAlpha = f * 0.8; c.beginPath(); c.ellipse(e.x, y, e.rx * 0.28, e.ry * 0.36, 0, 0, 7); c.fill(); c.globalAlpha = 1;
      });
      if (anim) embers.forEach(e => { const y = (e.y - t * e.v) % H, yy = y < 0 ? y + H : y, a = 0.15 + 0.35 * Math.abs(Math.sin(t + e.f)); c.fillStyle = `rgba(255,170,70,${a})`; c.fillRect(e.x + Math.sin(t * 0.8 + e.f) * 6, yy, 1.6, 1.6); });
      c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(ko, 0, 0);
    };
  }

  /* --- Adornos del soldado sobre su retrato: lo que lo distingue de otro de su misma tropa. Se pintan en píxeles del
         tamaño de los del dibujo (5 unidades), en tres capas: detrás de la figura (asoma por la silueta: la capa del
         rango, el estandarte, el arma de reliquia, el escudo a la espalda), delante recortado a la silueta (medalla,
         banda de capitán, insignia de la especialidad, amuleto, trofeo del título, coraza, vendas) y en la cabeza
         (venda, cimera del yelmo), que sube y baja con la respiración. --- */
  const P5 = 5;
  const RELIQUIA_VIS = {
    espada_osses: { t: "espada", hoja: "#c9ccd2", filo: "#f2f4f6", puno: "#d9cfb4", cruz: "#6e6a62" },
    lanza_tres_puertas: { t: "lanza", asta: "#7a5a36", hoja: "#d8dce2", cinta: "#a8323a" },
    martillo_alba: { t: "martillo", asta: "#6b4a2c", cabeza: "#e0b24c", luz: "#fff1b8" },
    arco_vigia: { t: "arco", madera: "#8a6238", cuerda: "#e8e0cc" },
    daga_sin_nombre: { t: "daga", hoja: "#3a3644", filo: "#9a94b0", puno: "#20141a" },
    baston_dolbred: { t: "baston", asta: "#5a3e5e", cristal: "#7ad2ff", luz: "#dff6ff" },
    escudo_ultimo_guardia: { t: "escudo", campo: "#4a5a7a", borde: "#c4c9d2", umbo: "#e3bb4e" },
    coraza_quebrada: { t: "coraza", placa: "#9aa0aa", sombra: "#5c606a", grieta: "#1a1a20" },
    manto_cazador_gris: { t: "manto", tela: "#5f6a5c", sombra: "#3e463c" },
    yelmo_gylas: { t: "yelmo", metal: "#c9b27a", pluma: "#a8323a" },
    anillo_nernib: { t: "anillo", oro: "#e3bb4e", gema: "#7ae0a0" },
    cristal_mana: { t: "cristal", gema: "#5ab8ff", luz: "#dff6ff" },
    brujula_cartografos: { t: "brujula", laton: "#c79a3e", esfera: "#efe6cc", aguja: "#b02a2a" },
    talisman_alba: { t: "talisman", oro: "#f0cf6a", centro: "#fff6d0" },
    colmillo_dragon: { t: "colmillo", hueso: "#f1ead6", sombra: "#b8ae94" },
    estandarte_brurland: { t: "pendon", tela: "#7a1f2b", dibujo: "#e3bb4e" },
    pendon_cenizas: { t: "pendon", tela: "#3a3640", dibujo: "#b8b0a8" },
    bandera_sexto_sol: { t: "pendon", tela: "#2a4a8a", dibujo: "#f0cf6a" },
    estandarte_dorado: { t: "pendon", tela: "#d6a63a", dibujo: "#7a4a12" }
  };
  // insignias de especialidad: 5×5 (#: color, o: luz), sobre un parche oscuro
  const INSIGNIA = {
    guardia: [".###.", "#ooo#", "#ooo#", ".#o#.", "..#.."], duelista: ["#...#", ".#.#.", "..#..", ".#.#.", "#...#"],
    explorador: ["..#..", ".#o#.", "#o.o#", ".#o#.", "..#.."], tirador: [".###.", "#...#", "#.o.#", "#...#", ".###."],
    rompelineas: ["###..", "####.", "#####", "#####", ".###."], ingeniero: ["##...", "##...", ".##..", "..##.", "...##"],
    defensorMuro: ["#.#.#", "#####", "#o#o#", "#####", "#####"], asaltante: ["#...#", "#####", "#...#", "#####", "#...#"],
    rastreador: [".#.#.", "#.#.#", ".....", ".###.", "#####"]
  };
  /* Ajustes a mano de las anclas de los adornos, por dibujo («ejército/tropa»), en casillas del dibujo de 60 × 76:
     hombros (fila de los hombros), cuello y pecho (columnas), punta (columna del hombro de delante),
     tapa (columna desde la que una montura o un brazo tapa el pecho: ahí no se pinta nada de delante) y sin (adornos que no van) */
  const MONTURA_DELANTE = ["colgante", "medalla", "coraza"];          // con la cabeza de la montura delante del pecho
  const AJUSTE_ADORNOS = {
    "caballeros-del-reino/jinete": { tapa: 18, sin: MONTURA_DELANTE }, "caballeros-del-reino/jinete_alado": { tapa: 38 },
    "trono-de-ceniza/jinete": { tapa: 19, sin: MONTURA_DELANTE }, "trono-de-ceniza/jinete_alado": { tapa: 31, sin: MONTURA_DELANTE },
    "mravec/catafracto": { tapa: 30, sin: MONTURA_DELANTE }, "mravec/jinete_alado": { tapa: 40 },
    "mravec/quimera": { sin: ["colgante", "coraza", "medalla"] }, "trono-de-ceniza/picaro": { pechoY: 54 },
    "santos-de-asmodeo/catafracto": { tapa: 22, sin: MONTURA_DELANTE }, "santos-de-asmodeo/jinete_alado": { tapa: 22, sin: MONTURA_DELANTE },
    "hijos-del-acero/jinete": { tapa: 22, sin: MONTURA_DELANTE }, "hijos-del-acero/hostigador": { tapa: 18, sin: MONTURA_DELANTE },
    "compania-dorada/jinete": { tapa: 20, sin: MONTURA_DELANTE }, "compania-dorada/hostigador": { tapa: 31 }, "compania-dorada/catafracto": { tapa: 22, sin: MONTURA_DELANTE },
    "academia-arcana-de-dolbred/jinete_alado": { tapa: 0 },              // el jinete va encima del león: el pecho es el del león
    "okran/jinete": { tapa: 26, sin: MONTURA_DELANTE }, "okran/hostigador": { tapa: 36 },
    "pelgiria/tortuga": { tapa: 0 }, "pelgiria/paladin": { tapa: 24, sin: MONTURA_DELANTE },
    "balutia/jinete": { tapa: 25, sin: MONTURA_DELANTE }, "balutia/catafracto": { tapa: 30 }
  };
  function adornos(s, o, S, sprite, fac) {
    const capas = { detras: [], delante: [], cabeza: [] };
    const GW = W / P5, GH = H / P5;
    const AJ = AJUSTE_ADORNOS[`${o.faccion}/${o.heroe || s.clase}`] || {}, sin = new Set(AJ.sin || []);
    const ojos = S.ojos.length ? S.ojos : [{ x: 150, y: 150 }];
    const ex = Math.round(ojos.reduce((a, e) => a + e.x, 0) / ojos.length / P5), ey = Math.round(ojos.reduce((a, e) => a + e.y, 0) / ojos.length / P5);
    let hom = AJ.hombros !== undefined ? AJ.hombros : Math.round(((sprite && sprite.hombros) || 250) / P5); const tapa = AJ.tapa !== undefined ? AJ.tapa : GW;
    // ¿hay figura en esta casilla del dibujo? (sin dibujo a mano: un busto aproximado)
    const opaco = (gx, gy) => {
      if (sprite && sprite.silueta) {
        const k = sprite.sw / GW, x = Math.floor((gx + 0.5) * k), y = Math.floor((gy + 0.5) * k);
        return x >= 0 && y >= 0 && x < sprite.sw && y < sprite.sh && sprite.silueta[y * sprite.sw + x] === 1;
      }
      return gy >= hom ? Math.abs(gx - ex) <= 13 + (gy - hom) * 0.6 : Math.abs(gx - ex) <= 8 && gy >= ey - 9;
    };
    // Los hombros no pueden estar a la altura de la cara: unas orejas, un ala de sombrero o los cuernos ensanchan esa fila.
    // Se buscan por debajo de la boca
    if (AJ.hombros === undefined && sprite && sprite.silueta && hom < ey + 7) {
      const ancho = y => { let a = -1, z = -1; for (let x = 0; x < GW; x++) if (opaco(x, y)) { if (a < 0) a = x; z = x; } return a < 0 ? 0 : z - a; };
      let h = null; for (let y = ey + 7; y < GH - 4 && h === null; y++) if (ancho(y) >= GW * 0.6) h = y;
      hom = h === null ? ey + 9 : h;
    }
    // --- Las anclas, leídas en la silueta de este dibujo (cada tropa tiene el cuello, el pecho y los hombros en otro sitio)
    const tramo = (gy, x0) => {                                                 // el tramo de figura de esa fila que pasa por x0
      let x = x0; for (let d = 0; d <= 3 && !opaco(x, gy); d++) x = opaco(x0 - d, gy) ? x0 - d : opaco(x0 + d, gy) ? x0 + d : x;
      if (!opaco(x, gy)) return null;
      let a = x, b = x; while (a > 0 && opaco(a - 1, gy)) a--; while (b < GW - 1 && opaco(b + 1, gy)) b++;
      return [a, b];
    };
    // el cuello: bajo la cara. Solo se corre al centro de su tramo si este es estrecho (un cuello de verdad, no la cabeza de una montura al lado)
    const tN = tramo(hom - 2, ex), nx = AJ.cuello !== undefined ? AJ.cuello : tN && tN[1] - tN[0] < 11 ? Math.max(ex - 2, Math.min(ex + 2, Math.round((tN[0] + tN[1]) / 2))) : ex;
    const tC0 = tramo(hom + 4, nx) || [nx - 12, nx + 12], tC = [Math.max(tC0[0], nx - 16), Math.min(tC0[1], nx + 16)];   // el pecho, sin la montura ni los brazos abiertos
    const cx = AJ.pecho !== undefined ? AJ.pecho : Math.max(nx - 3, Math.min(nx + 3, Math.round((tC[0] + tC[1]) / 2)));   // el centro del pecho
    const tH = tramo(hom + 3, nx) || tC, punta = AJ.punta !== undefined ? AJ.punta : Math.max(1, tH[0]);   // la punta del hombro de delante
    // Dónde empieza el pecho: bajo los hombros y bajo la barbilla. La barbilla se calcula con la separación de los ojos,
    // que dice lo grande que es la cabeza (un ogro o un escarabajo tienen la boca muy por debajo de los ojos)
    const sepOjos = ojos.length > 1 ? (Math.max(...ojos.map(e => e.x)) - Math.min(...ojos.map(e => e.x))) / P5 : 4;
    const pec = AJ.pechoY !== undefined ? AJ.pechoY : Math.min(GH - 14, Math.max(hom, ey + Math.max(5, Math.round(sepOjos * 1.5))));
    const alto = gx => { for (let y = hom - 7; y <= hom + 8; y++) if (opaco(gx, y)) return y; return null; };           // lo alto del hombro en esa columna
    const px = (c, gx, gy, col, recorta) => { if (recorta && (!opaco(gx, gy) || (gx >= tapa && gy > ey + 1))) return; c.fillStyle = col; c.fillRect(gx * P5, gy * P5, P5, P5); };
    const rejilla = (c, x0, y0, filas, cols, recorta) => filas.forEach((f, j) => [...f].forEach((ch, i) => { if (cols[ch]) px(c, x0 + i, y0 + j, cols[ch], recorta); }));
    const linea = (c, a, b, ancho, colF, recorta) => {                       // un trazo de casillas de a a b, de «ancho» casillas
      const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) * 2 || 1;
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
        for (let k = 0; k < ancho; k++) px(c, Math.round(x), Math.round(y) + k, colF(t, k), recorta);
      }
    };
    const enFigura = (x, y, r) => { for (let d = 0; d <= r; d++) for (const dx of [0, -d, d]) if (opaco(x + dx, y)) return [x + dx, y]; return [x, y]; };
    const rango = (() => { let r = 0; RANGOS.forEach((x, i) => { if ((s.victorias || 0) >= x.desde) r = i; }); return r; })();
    const oro = "#e3bb4e", plata = "#c4c9d2", bronce = "#b07a44";
    const eq = s.equipo || {};
    // en el ejército se guarda el ejemplar (r…): su tipo está en def (o.reliquias son las del ejército o de la guerra)
    const rel = slot => { const id = eq[slot], inst = id && o.reliquias && o.reliquias[id]; return (id && RELIQUIA_VIS[inst ? inst.def : id]) || null; };
    const arm = rel("armadura");

    // --- Detrás (asoma por la silueta): la capa del rango o del capitán, el estandarte, el arma de reliquia, el escudo
    const manto = arm && arm.t === "manto" ? arm : null;
    if ((rango >= 2 || s.capitan || manto) && !sin.has("capa")) capas.detras.push(c => {
      const tela = manto ? manto.tela : s.capitan ? S.ban : mix(fac.color, "#1a1420", 0.45), som = manto ? manto.sombra : mix(tela, "#000000", 0.4);
      const ribete = rango >= 3 ? oro : rango >= 2 ? mix(fac.color, "#ffffff", 0.15) : null;
      const top = hom - 6;
      for (let gy = top; gy < GH; gy++) {
        const t = (gy - top) / (GH - top), ancho = 8 + t * 16 + (gy < hom ? 0 : 3);
        for (let gx = Math.round(nx - ancho); gx <= Math.round(nx + ancho); gx++) {
          const borde = gx <= Math.round(nx - ancho) || gx >= Math.round(nx + ancho) || gy === top;
          px(c, gx, gy, borde && ribete ? ribete : ((gx + gy) % 7 === 0 ? som : (gx < nx ? tela : som)));
        }
      }
    });
    const est = rel("estandarte");
    if (est && !sin.has("estandarte")) capas.detras.push(c => {                                           // el asta detrás del hombro lejano y la tela por encima
      const x = Math.min(GW - 5, Math.max(tC[1] - 2, nx + 14)), y0 = Math.max(3, ey - 17);
      linea(c, [x, GH], [x, y0], 1, () => "#5a3e26"); linea(c, [x + 1, GH], [x + 1, y0], 1, () => "#3a2616");
      rejilla(c, x - 1, y0 - 2, [".o.", "ooo"], { o: oro });
      for (let j = 0; j < 9; j++) for (let i = 2; i <= 12 - (j > 6 ? (j - 6) * 3 : 0); i++)
        px(c, x - i, y0 + j, i === 2 || j === 0 ? mix(est.tela, "#000000", 0.35) : (j === 4 && i > 4 && i < 10) || (i === 7 && j > 1 && j < 7) ? est.dibujo : est.tela);
    });
    const arma = rel("arma");
    if (arma && !sin.has("arma")) capas.detras.push(c => {                                          // cruzada a la espalda: asoma por encima del hombro lejano
      const a = [nx - 14, Math.min(GH - 1, hom + 18)], b = [Math.min(GW - 3, Math.max(tC[1], nx + 14) + 3), Math.max(2, ey - 6)];
      if (arma.t === "arco") { for (let i = 0; i <= 20; i++) { const t = i / 20, x = b[0] - 3 + Math.sin(t * Math.PI) * 5, y = b[1] - 2 + t * 26; px(c, Math.round(x), Math.round(y), arma.madera); } linea(c, [b[0] - 3, b[1] - 2], [b[0] - 3, b[1] + 24], 1, () => arma.cuerda); return; }
      if (arma.t === "daga") { linea(c, [b[0] - 2, b[1] + 8], [b[0], b[1] + 2], 1, t => (t < 0.35 ? arma.puno : arma.hoja)); return; }
      const asta = arma.asta || arma.puno;
      linea(c, a, b, arma.t === "espada" ? 2 : 1, t => (arma.t === "espada" ? (t > 0.8 ? arma.puno : t < 0.03 ? arma.filo : arma.hoja) : asta));
      if (arma.t === "espada") rejilla(c, b[0] - 3, b[1] + 4, ["#....", ".#...", "..#..", "...#.", "....#"].map(f => f), { "#": arma.cruz });
      if (arma.t === "lanza") { rejilla(c, b[0] - 1, b[1] - 3, [".#", "##", "##", "#."], { "#": arma.hoja }); px(c, b[0] - 2, b[1] + 1, arma.cinta); }
      if (arma.t === "martillo") rejilla(c, b[0] - 2, b[1] - 2, ["####", "#oo#", "####"], { "#": arma.cabeza, o: arma.luz });
      if (arma.t === "baston") rejilla(c, b[0] - 1, b[1] - 3, [".o.", "ooo", ".#.", ".#."], { "#": arma.cristal, o: arma.luz });
    });
    if (arm && arm.t === "escudo" && !sin.has("escudo")) capas.detras.push(c => {                     // el escudo a la espalda, asoma por el lado de delante
      const cx0 = punta + 3, cy0 = hom + 6, r = 10;
      for (let gy = cy0 - r; gy <= cy0 + r; gy++) for (let gx = cx0 - r; gx <= cx0 + r; gx++) {
        const d = Math.hypot(gx - cx0, gy - cy0); if (d > r) continue;
        px(c, gx, gy, d > r - 1.3 ? arm.borde : d < 2 ? arm.umbo : arm.campo);
      }
    });

    // --- Delante (recortado a la silueta y pegado a su contorno)
    if (arm && arm.t === "coraza" && !sin.has("coraza")) capas.delante.push(c => {                    // el peto de la coraza, con la raja y los remaches
      // tan ancha como el pecho de este dibujo, con las esquinas romas, la luz arriba a la izquierda y la sombra abajo
      // un peto: ancho arriba, con el escote del cuello, que se estrecha hacia la cintura; arista en medio, luz a la izquierda
      const a = Math.max(6, Math.min(11, Math.round((tC[1] - tC[0]) * 0.34))), y0 = pec, alto = 15, luz = mix(arm.placa, "#ffffff", 0.35);
      for (let j = 0; j < alto; j++) {
        const media = Math.round(a - Math.max(0, j - 4) * 0.32), escote = j < 3 ? 3 - j : 0;
        for (let i = -media; i <= media; i++) {
          if (Math.abs(i) < escote) continue;
          const borde = j === alto - 1 || Math.abs(i) === media || (j === 0) || Math.abs(i) === escote && j < 3;
          px(c, cx + i, y0 + j, borde ? arm.grieta : i === 0 ? luz : i < -media + 3 && j < alto - 4 ? luz : i > media - 3 || j > alto - 4 ? arm.sombra : arm.placa, true);
        }
      }
      linea(c, [cx - 3, y0 + 5], [cx, y0 + 8], 1, () => arm.grieta, true); linea(c, [cx, y0 + 8], [cx - 2, y0 + 12], 1, () => arm.grieta, true);   // la raja
      [[-a + 2, 2], [a - 2, 2]].forEach(([dx, dy]) => px(c, cx + dx, y0 + dy, "#e8ecf0", true));
    });
    if ((rango >= 2 || s.capitan) && nx - punta >= 6 && !sin.has("esclavina")) capas.delante.push(c => { // la esclavina: tela que sigue el hombro de delante, con flecos
      const tela = s.capitan ? S.ban : mix(fac.color, "#1a1420", 0.4), som = mix(tela, "#000000", 0.35), luz = mix(tela, "#ffffff", 0.2);
      const ribete = rango >= 4 ? oro : rango >= 3 ? plata : s.capitan ? oro : mix(fac.color, "#ffffff", 0.3), broche = rango >= 4 ? oro : rango >= 3 ? plata : bronce;
      for (let gx = punta; gx <= nx - 5; gx++) {
        const y0 = alto(gx); if (y0 === null || y0 < hom - 3) continue;           // por encima es ya la cabeza, la capucha o el yelmo
        for (let k = 0; k < 5; k++) px(c, gx, y0 + k, k === 0 ? luz : gx - punta < 2 || k === 4 ? som : tela, true);
        px(c, gx, y0 + 5, ribete, true); if ((gx - punta) % 2 === 0) px(c, gx, y0 + 6, ribete, true);
        if (rango >= 4 && (gx - punta) % 3 === 1) px(c, gx, y0 + 2, oro, true);
      }
      let bx = nx - 5; while (bx > punta && (alto(bx) === null || alto(bx) < hom - 3)) bx--;
      const by = alto(bx); if (by !== null && bx > punta) rejilla(c, bx - 1, by, [".b.", "bob", ".b."], { b: broche, o: "#fff6d0" }, true);
    });
    if (s.capitan && !sin.has("banda")) capas.delante.push(c => {                                    // la banda de capitán: del hombro de delante a la cadera contraria
      const ban = S.ban, banO = mix(S.ban, "#000000", 0.35), banL = mix(S.ban, "#ffffff", 0.2);
      let sx = nx - 4; while (sx > punta && (alto(sx) === null || alto(sx) < hom - 3)) sx--;
      const y0 = alto(sx); if (y0 === null) return;
      const fin = [Math.min(tC[1] - 1, cx + 11), Math.min(GH - 3, y0 + 18)];
      linea(c, [sx, y0 + 1], fin, 4, (t, k) => (k === 0 ? banL : k === 3 ? banO : Math.round(t * 12) % 3 === 0 && k === 2 ? banO : ban), true);
      rejilla(c, fin[0] - 1, fin[1] + 2, [".o.", "ooo", "o.o"], { o: oro }, true);              // la borla
    });
    if (rango >= 2 && !sin.has("medalla")) capas.delante.push(c => {                                   // la medalla del rango, en el pecho
      const col = rango >= 4 ? oro : rango >= 3 ? plata : bronce, [x, y] = enFigura(cx + 4, pec + 3, 3);
      rejilla(c, x - 1, y, ["r.r", "rr.", ".m.", "mmm", ".m."], { r: S.ban, m: col }, true);
      if (rango >= 4) px(c, x, y + 3, "#fff6d0", true);
    });
    const ins = s.spec && INSIGNIA[s.spec];
    if (ins && !sin.has("insignia")) capas.delante.push(c => {                                          // la insignia de su especialidad, en el brazo de delante
      const gx = Math.round((punta + nx - 3) / 2) - 3, y0 = alto(gx + 3); if (y0 === null) return;
      const y = y0 + ((rango >= 2 || s.capitan) && nx - punta >= 6 ? 8 : 2);
      rejilla(c, gx - 1, y - 1, ["#######", "#fffff#", "#fffff#", "#fffff#", "#fffff#", "#fffff#", "#######"], { "#": oro, f: "#1a1420" }, true);
      rejilla(c, gx, y, ins, { "#": "#f2ead6", o: S.col }, true);
    });
    const acc = rel("accesorio");
    if ((acc || s.apodo) && !sin.has("colgante")) capas.delante.push(c => {                               // el colgante al cuello: el accesorio o el trofeo del título
      const y = pec + 1, cordon = acc ? "#3a2a1e" : "#6a5a44";       // por debajo de la barbilla
      linea(c, [nx - 3, y - 3], [nx, y + 1], 1, () => cordon, true); linea(c, [nx + 3, y - 3], [nx, y + 1], 1, () => cordon, true);
      if (!acc) rejilla(c, nx - 2, y + 1, ["w.w.w", "w.w.w"], { w: "#efe6cc" }, true);          // dientes de los que lo ganó
      else if (acc.t === "anillo") rejilla(c, nx - 1, y + 1, [".#.", "#g#", ".#."], { "#": acc.oro, g: acc.gema }, true);
      else if (acc.t === "cristal") rejilla(c, nx - 1, y + 1, [".o.", "###", "###", ".#."], { "#": acc.gema, o: acc.luz }, true);
      else if (acc.t === "brujula") rejilla(c, nx - 2, y + 1, [".###.", "#eae#", "#e#e#", ".###."], { "#": acc.laton, e: acc.esfera, a: acc.aguja }, true);
      else if (acc.t === "talisman") rejilla(c, nx - 2, y + 1, ["#.#.#", ".###.", "##o##", ".###.", "#.#.#"], { "#": acc.oro, o: acc.centro }, true);
      else if (acc.t === "colmillo") rejilla(c, nx, y + 1, ["#", "#", "s", "s"], { "#": acc.hueso, s: acc.sombra }, true);
    });
    // herido o convaleciente: la muleta detrás, el brazo vendado con la sangre calada y manchas de sangre en la ropa
    if (o.herido && !sin.has("muleta")) capas.detras.push(c => {
      const x = Math.max(2, punta + 1), y0 = (alto(punta + 2) || hom) - 1;
      linea(c, [x, GH], [x, y0 + 2], 1, () => "#8a6a44"); linea(c, [x + 1, GH], [x + 1, y0 + 2], 1, () => "#5a4228");
      rejilla(c, x - 2, y0, ["######", ".####."], { "#": "#6a5038" });             // la almohadilla bajo el brazo
    });
    if (o.herido && !sin.has("vendas")) capas.delante.push(c => {
      for (let gx = punta; gx <= Math.min(nx - 5, punta + 7); gx++) {            // el vendaje del brazo, siguiendo el hombro
        const y0 = alto(gx); if (y0 === null) continue;
        for (let k = 3; k <= 5; k++) px(c, gx, y0 + k, (gx + k) % 3 === 0 ? "#c9c0aa" : "#e8e1cf", true);
      }
      const vx = punta + 3, vy = alto(vx); if (vy !== null) rejilla(c, vx, vy + 3, ["r.", "rr"], { r: "#8a1414" }, true);
      [[cx + 3, pec + 6], [cx - 3, pec + 11], [cx + 6, pec + 13]].forEach(([x, y], k) => rejilla(c, x, y, k ? ["r."] : ["rr", ".r"], { r: k ? "#6a1010" : "#7a1212" }, true));
    });

    // --- En la cabeza (sube con la respiración): la venda solo a lo ancho de la cabeza, y la cimera del yelmo
    if (o.herido && !sin.has("vendaCabeza")) capas.cabeza.push(c => {
      const by = ey - 3, t = tramo(by, ex); if (!t || t[1] - t[0] > 15) return;   // solo sobre una cabeza (no el ala de un sombrero ni una capucha ancha)
      const a = Math.max(t[0], ex - 8), b = Math.min(t[1], ex + 8);
      for (let gx = a; gx <= b; gx++) { px(c, gx, by, "#e8e1cf"); px(c, gx, by + 1, "#c9c0aa"); }
      px(c, Math.round((a + b) / 2) + 3, by, "#9a1a1a"); px(c, Math.round((a + b) / 2) + 4, by + 1, "#7a1212");
      rejilla(c, a - 2, by, ["##.", ".##", "#.."], { "#": "#e8e1cf" });          // el nudo y sus cabos, por fuera
    });
    if (arm && arm.t === "yelmo" && !sin.has("cimera")) capas.cabeza.push(c => {
      let ty = ey - 3; while (ty > 0 && opaco(ex, ty - 1)) ty--;                 // lo alto de la cabeza
      rejilla(c, ex - 2, ty - 7, ["..pp.", ".ppp.", "pppp.", ".ppp.", "..pq.", "..q..", ".mmm."], { p: arm.pluma, q: mix(arm.pluma, "#000000", 0.35), m: arm.metal });   // la cimera con su pluma
    });
    return { capas, palido: !!o.herido, anclas: { ex, ey, hom, nx, cx, punta, tapa, pec, pecho: tC } };
  }

  /* --- Estático: se pinta una vez --- */
  function dibujar(canvas, s, o) { o = o || {}; registro.delete(canvas); construir(canvas, s, Object.assign({ alListo: () => dibujar(canvas, s, o) }, o))(0); }

  /* --- Animado: un solo bucle para todos los que se ven --- */
  const registro = new Map();
  let bucle = 0, ultimo = 0, visibles = null;
  if (window.IntersectionObserver) visibles = new IntersectionObserver(es => es.forEach(e => { e.target.__fvis = e.isIntersecting; }), { rootMargin: "80px" });
  function animar(canvas, s, o) {
    const o0 = o;
    o = Object.assign({ alListo: () => animar(canvas, s, o0) }, o, { anim: true });
    const f = construir(canvas, s, o);
    f(0);
    if (REDUCIDO) return;
    registro.set(canvas, { f, t0: performance.now() });
    canvas.__fvis = true;
    if (visibles) visibles.observe(canvas);
    if (!bucle) bucle = requestAnimationFrame(paso);
  }
  function paso(ahora) {
    bucle = 0;
    if (!registro.size) return;
    if (ahora - ultimo >= 66) {
      ultimo = ahora;
      registro.forEach((v, canvas) => {
        if (!canvas.isConnected) { registro.delete(canvas); if (visibles) visibles.unobserve(canvas); return; }
        if (canvas.__fvis === false) return;
        v.f((ahora - v.t0) / 1000);
      });
    }
    bucle = requestAnimationFrame(paso);
  }

  /* Soldado de relleno para mostrar una clase y una facción sin tener a nadie (portadas) */
  function generico(clase, id, sexo) { return { id: String(id), clase, sexo: sexo || "m", origen: "voluntario", nacimiento: -22, victorias: 0, cicatrices: 0, estado: "activo" }; }

  /* Retrato de un líder o de un héroe sin tener su ficha de soldado. q: { faccion, heroe } (sin héroe, el líder). */
  function soldadoDe(q) { return q.criatura ? generico("salvaje", `criatura:${q.criatura}`, "m") : generico(q.heroe ? "heroe" : "lider", `${q.faccion}:${q.heroe || "lider"}`, "m"); }   // las criaturas, sin marco de líder
  function retrato(canvas, q, o) { const op = Object.assign({ faccion: q.faccion, heroe: q.heroe || null, criatura: q.criatura || null }, o || {}); if (op.anim) animar(canvas, soldadoDe(q), op); else dibujar(canvas, soldadoDe(q), op); }
  /* La misma imagen como dirección de datos, guardada: sirve para pintarla muchas veces sin redibujar (barras, listas) */
  const urls = new Map();
  function retratoURL(q, w) {
    const k = `${q.faccion}:${q.heroe || "lider"}:${w}`;
    if (urls.has(k)) return urls.get(k);
    const cv = document.createElement("canvas"); dibujar(cv, soldadoDe(q), { faccion: q.faccion, heroe: q.heroe || null, w });
    const url = cv.toDataURL("image/png");
    // Si su retrato a mano (o el marco) aún está cargando, esta versión es provisional: no se guarda y, cuando llega
    // lo que faltaba, se cambia en las imágenes que ya la muestran
    const fr = D.faccionReal ? D.faccionReal(q.faccion) : q.faccion;
    const espera = () => (q.heroe ? esperaMano("heroes", q.heroe) : esperaMano(fr, "lider")) || esperaMarcos(fr);
    if (!espera()) { urls.set(k, url); return url; }
    let intentos = 0;
    const mirar = () => {
      if (espera() && ++intentos < 100) { setTimeout(mirar, 150); return; }
      if (urls.has(k)) return;
      const buena = retratoURL(q, w);
      document.querySelectorAll("img").forEach(im => { if (im.getAttribute("src") === url) im.setAttribute("src", buena); });
    };
    setTimeout(mirar, 150);
    return url;
  }

  /* =========================================================================
     RETRATOS DIBUJADOS A MANO. Un PNG con fondo transparente y proporción 15:19 (60 × 76 en pixel art, o más
     grande). Van en assets/fractura/retratos/<ejército>/<tropa>.png (los héroes, en heroes/<id>.png) y se apuntan en MANO.
     - Los ojos son los píxeles del color de ojos de esa tropa (el de su retrato por código): el juego los hace brillar.
     - Los hombros se buscan solos: la primera fila, de la mitad hacia abajo, en la que la silueta ocupa el 70 % del ancho.
     prepararSprite le pone luz (cálida arriba a la izquierda, sombra fría abajo a la derecha, sombra bajo la cabeza,
     borde de luz en el lado derecho y algo de grano) y saca los fotogramas de la respiración. El pixel art se ilumina a
     su propio tamaño, así cada píxel sigue siendo de un solo color, y se agranda sin suavizar.
     opc (todo opcional): { ojos: [[x, y]], hombros: y (en píxeles del dibujo), sinLuz, pixel }
  ========================================================================= */
  const MANO = {
    "caballeros-del-reino": ["guerrero", "cazador", "arcanista", "paladin", "picaro", "caballero", "heraldo", "capellan", "lider", "piquero", "jinete", "jinete_alado", "eco"],
    "trono-de-ceniza": ["guerrero", "cazador", "arcanista", "paladin", "picaro", "esqueleto", "coloso", "embalsamador", "lider", "piquero", "jinete", "volador", "jinete_alado", "eco"],
    mravec: ["guerrero", "cazador", "arcanista", "paladin", "picaro", "quimera", "zapadora", "nodriza", "lider", "piquero", "volador", "jinete_alado", "catafracto"],
    "santos-de-asmodeo": ["guerrero", "cazador", "arcanista", "paladin", "picaro", "sanador", "inquisidor", "lider", "piquero", "catafracto", "jinete_alado", "eco"],
    "hijos-del-acero": ["guerrero", "cazador", "arcanista", "paladin", "picaro", "ballestero", "halconero", "curandero", "lider", "piquero", "jinete", "hostigador"],
    "compania-dorada": ["guerrero", "cazador", "arcanista", "paladin", "picaro", "mercenario", "cobrador", "barbero", "lider", "piquero", "jinete", "hostigador", "catafracto", "eco"],
    "academia-arcana-de-dolbred": ["guerrero", "cazador", "arcanista", "paladin", "picaro", "archimago", "golem", "alquimista", "lider", "piquero", "volador", "jinete_alado", "eco"],
    nikaalia: ["guerrero", "cazador", "arcanista", "paladin", "picaro", "capo", "sicario", "matasanos", "lider", "piquero", "jinete", "volador"],
    okran: ["guerrero", "guerrero_f", "guerrero_goliath", "cazador", "cazador_f", "arcanista", "chaman", "chaman_f", "paladin", "paladin_goliath", "picaro", "berserker", "berserker_f", "piquero", "jinete", "hostigador", "aguila", "eco", "lider"],
    seosan: ["guerrero", "cazador", "arcanista", "paladin", "picaro", "maestro", "monje", "lider", "piquero", "hostigador", "kirin"],
    pelgiria: ["guerrero", "cazador", "arcanista", "paladin", "picaro", "barrilero", "tortuga", "cirujano", "lider", "piquero"],
    nernib: ["guerrero", "cazador", "arcanista", "paladin", "picaro", "automata", "carro", "mecanico", "lider", "piquero", "jinete", "volador", "eco"],
    balutia: ["guerrero", "cazador", "arcanista", "paladin", "picaro", "condenado", "escorpion", "medicus", "lider", "piquero", "jinete", "catafracto", "eco"],
    heroes: ["adam", "ceniciento", "zaphar", "ottavio", "ebonrabia", "mano_de_oro", "engranaje", "brasa", "humores", "umbral", "vigilante", "genichiro", "dientesal", "reinhardt", "rykerd"],       // los héroes, por su id: assets/fractura/retratos/heroes/<id>.png
    criaturas: ["recaudador", "lobo", "oso", "arana", "sierpe", "wyvern", "graug", "caragor", "errante", "aparecido", "guardian"]   // las criaturas sin bando (y las raras): assets/fractura/retratos/criaturas/<id>.png
  };
  /* Variantes del retrato a mano según el soldado: f = la versión de mujer (si el soldado es mujer); alt = variantes
     cosméticas que se reparten por soldado (siempre la misma para el mismo soldado) */
  const VARIANTES = {
    okran: { guerrero: { f: "guerrero_f", alt: ["guerrero_goliath"] }, cazador: { f: "cazador_f" }, chaman: { f: "chaman_f" }, berserker: { f: "berserker_f" }, paladin: { alt: ["paladin_goliath"] } }
  };
  function claveMano(fac, s) {
    const v = (VARIANTES[fac] || {})[s.clase];
    if (!v) return s.clase;
    if (s.sexo === "f" && v.f) return v.f;
    if (!v.alt) return s.clase;
    let h = 0; for (const ch of String(s.id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const ops = [s.clase].concat(v.alt);
    return ops[h % ops.length];
  }
  // el color exacto de los ojos en cada dibujo a mano generado (con él se encuentran para hacerlos brillar)
  const OJO_PNG = {"trono-de-ceniza/guerrero": "#9af27a", "trono-de-ceniza/cazador": "#b6f26a", "trono-de-ceniza/picaro": "#ff8a5a", "trono-de-ceniza/piquero": "#9af27a", "trono-de-ceniza/jinete": "#ff5a3a", "trono-de-ceniza/paladin": "#ff5a3a", "trono-de-ceniza/embalsamador": "#9af27a", "trono-de-ceniza/arcanista": "#b6f26a", "trono-de-ceniza/jinete_alado": "#ff5a3a", "trono-de-ceniza/lider": "#ff5a3a", "trono-de-ceniza/coloso": "#9af27a", "trono-de-ceniza/volador": "#9af27a", "santos-de-asmodeo/guerrero": "#fff0b0", "santos-de-asmodeo/cazador": "#fff0b0", "santos-de-asmodeo/arcanista": "#fff0b0", "santos-de-asmodeo/paladin": "#fff0b0", "santos-de-asmodeo/picaro": "#fff0b0", "santos-de-asmodeo/sanador": "#fff0b0", "santos-de-asmodeo/inquisidor": "#fff0b0", "santos-de-asmodeo/lider": "#fff0b0", "santos-de-asmodeo/piquero": "#fff0b0", "santos-de-asmodeo/catafracto": "#fff0b0", "santos-de-asmodeo/jinete_alado": "#fff0b0", "santos-de-asmodeo/eco": "#fff0b0", "hijos-del-acero/guerrero": "#ffd27a", "hijos-del-acero/cazador": "#ffd27a", "hijos-del-acero/arcanista": "#9af27a", "hijos-del-acero/paladin": "#ffd27a", "hijos-del-acero/picaro": "#ffd27a", "hijos-del-acero/ballestero": "#ffd27a", "hijos-del-acero/halconero": "#ffd27a", "hijos-del-acero/curandero": "#ffd27a", "hijos-del-acero/lider": "#ffd27a", "hijos-del-acero/piquero": "#ffd27a", "hijos-del-acero/jinete": "#ffd27a", "hijos-del-acero/hostigador": "#ffd27a", "compania-dorada/guerrero": "#ffcf6a", "compania-dorada/cazador": "#ffcf6a", "compania-dorada/arcanista": "#ffe08a", "compania-dorada/paladin": "#ffcf6a", "compania-dorada/picaro": "#ffcf6a", "compania-dorada/mercenario": "#ffcf6a", "compania-dorada/cobrador": "#ffcf6a", "compania-dorada/barbero": "#ffcf6a", "compania-dorada/lider": "#ffcf6a", "compania-dorada/piquero": "#ffcf6a", "compania-dorada/jinete": "#ffcf6a", "compania-dorada/hostigador": "#ffcf6a", "compania-dorada/catafracto": "#ffcf6a", "compania-dorada/eco": "#fff0c0", "academia-arcana-de-dolbred/guerrero": "#b98cff", "academia-arcana-de-dolbred/cazador": "#b98cff", "academia-arcana-de-dolbred/arcanista": "#b98cff", "academia-arcana-de-dolbred/piquero": "#b98cff", "academia-arcana-de-dolbred/picaro": "#b98cff", "academia-arcana-de-dolbred/lider": "#b98cff", "academia-arcana-de-dolbred/archimago": "#b98cff", "academia-arcana-de-dolbred/paladin": "#b98cff", "academia-arcana-de-dolbred/golem": "#b98cff", "academia-arcana-de-dolbred/alquimista": "#b8f08a", "academia-arcana-de-dolbred/volador": "#8fe8ff", "academia-arcana-de-dolbred/jinete_alado": "#b98cff", "academia-arcana-de-dolbred/eco": "#e2d6ff", "mravec/guerrero": "#ffb03a", "mravec/cazador": "#b6f23a", "mravec/arcanista": "#e8ff7a", "mravec/paladin": "#ff8a3a", "mravec/picaro": "#ffb03a", "mravec/quimera": "#ff5a3a", "mravec/zapadora": "#ffb03a", "mravec/nodriza": "#3a2a10", "mravec/lider": "#fff0a0", "mravec/piquero": "#ffb03a", "mravec/volador": "#1c1a16", "mravec/jinete_alado": "#ff8a3a", "mravec/catafracto": "#ff8a3a", "heroes/zaphar": "#fff0a0", "nikaalia/guerrero": "#ff9a5a", "nikaalia/cazador": "#ff9a5a", "nikaalia/arcanista": "#c08aff", "nikaalia/paladin": "#ff9a5a", "nikaalia/picaro": "#ff9a5a", "nikaalia/capo": "#ffd27a", "nikaalia/sicario": "#ffd27a", "nikaalia/matasanos": "#9be8ff", "nikaalia/lider": "#ffd27a", "nikaalia/piquero": "#ff9a5a", "nikaalia/jinete": "#ff9a5a", "nikaalia/volador": "#ff4a4a", "heroes/ottavio": "#ff7ad9", "okran/guerrero": "#ffd24a", "okran/guerrero_f": "#ffd24a", "okran/guerrero_goliath": "#ffd24a", "okran/cazador": "#ffd24a", "okran/cazador_f": "#ffd24a", "okran/arcanista": "#9af27a", "okran/chaman": "#9af27a", "okran/chaman_f": "#9af27a", "okran/paladin": "#ffb03a", "okran/paladin_goliath": "#ffb03a", "okran/picaro": "#ffd24a", "okran/berserker": "#ff5a3a", "okran/berserker_f": "#ff5a3a", "okran/piquero": "#ffd24a", "okran/jinete": "#ffd24a", "okran/hostigador": "#ffd24a", "okran/aguila": "#ffd27a", "okran/eco": "#e9fbff", "okran/lider": "#ffd24a", "heroes/ebonrabia": "#ff3a2a", "seosan/guerrero": "#a8f0c8", "seosan/cazador": "#a8f0c8", "seosan/arcanista": "#a8f0c8", "seosan/paladin": "#ff8a5a", "seosan/picaro": "#a8f0c8", "seosan/maestro": "#a8f0c8", "seosan/monje": "#a8f0c8", "seosan/lider": "#ffd36a", "seosan/piquero": "#a8f0c8", "seosan/hostigador": "#a8f0c8", "seosan/kirin": "#f0f0a0", "pelgiria/guerrero": "#8ff4ea", "pelgiria/cazador": "#8ff4ea", "pelgiria/arcanista": "#8ff4ea", "pelgiria/paladin": "#8ff4ea", "pelgiria/picaro": "#8ff4ea", "pelgiria/barrilero": "#ffb060", "pelgiria/tortuga": "#f0e080", "pelgiria/cirujano": "#8ff4ea", "pelgiria/lider": "#8ff4ea", "pelgiria/piquero": "#8ff4ea", "nernib/guerrero": "#9fe2ff", "nernib/cazador": "#9fe2ff", "nernib/arcanista": "#9fe2ff", "nernib/paladin": "#9fe2ff", "nernib/picaro": "#9fe2ff", "nernib/automata": "#ffd27a", "nernib/carro": "#ffb060", "nernib/mecanico": "#9fe2ff", "nernib/lider": "#9fe2ff", "nernib/piquero": "#9fe2ff", "nernib/jinete": "#9fe2ff", "nernib/volador": "#9fe2ff", "nernib/eco": "#9fe2ff", "balutia/guerrero": "#ffd08a", "balutia/cazador": "#ffd08a", "balutia/arcanista": "#ffb060", "balutia/paladin": "#ffd08a", "balutia/picaro": "#ffd08a", "balutia/condenado": "#ffd08a", "balutia/escorpion": "#ffd08a", "balutia/medicus": "#ffd08a", "balutia/lider": "#ffd08a", "balutia/piquero": "#ffd08a", "balutia/jinete": "#ffd08a", "balutia/catafracto": "#ffd08a", "balutia/eco": "#fff0c0", "heroes/mano_de_oro": "#ffcf6a", "heroes/engranaje": "#6ff0ff", "heroes/brasa": "#ffb040", "heroes/humores": "#9af27a", "heroes/umbral": "#c8a0ff", "heroes/vigilante": "#fff0b0", "heroes/genichiro": "#ffd040", "heroes/dientesal": "#ff4a3a", "heroes/reinhardt": "#7fe8d0", "heroes/rykerd": "#ffd040"};
  // el color de los ojos de cada criatura (con él se encuentran en el dibujo para hacerlos brillar)
  const OJO_CRIATURA = { recaudador: "#d8b070", lobo: "#e8d27a", oso: "#c98a4a", arana: "#b8e0d0", sierpe: "#d8e070", wyvern: "#ffc850", graug: "#ff9640", caragor: "#ffd050", errante: "#ffb03a", aparecido: "#9af2c8", guardian: "#e8d27a" };
  const OJOS_MANO = {"academia-arcana-de-dolbred/alquimista":[[27.5,29.5],[35,29.5]],"academia-arcana-de-dolbred/arcanista":[[28.8,33.2],[34.8,33.0]],"academia-arcana-de-dolbred/archimago":[[33.8,31.2],[27.0,31.5]],"academia-arcana-de-dolbred/cazador":[[29.5,32.5],[32.5,32.5]],"academia-arcana-de-dolbred/eco":[[27.2,29.8],[33.8,29.8]],"academia-arcana-de-dolbred/golem":[[27.0,33.5],[33.5,33.5]],"academia-arcana-de-dolbred/guerrero":[[28,31.5]],"academia-arcana-de-dolbred/jinete_alado":[[27.0,10.5],[33.0,10.5]],"academia-arcana-de-dolbred/lider":[[28,31.5],[34,31.5]],"academia-arcana-de-dolbred/paladin":[[34.0,29.5],[26.0,29.5]],"academia-arcana-de-dolbred/picaro":[[25,30],[32,30]],"academia-arcana-de-dolbred/piquero":[[23.5,31.0],[29.5,31.0]],"academia-arcana-de-dolbred/volador":[[36.2,41.3],[26.5,42.0]],"balutia/arcanista":[[26.0,32.5],[33.0,32.5]],"balutia/catafracto":[],"balutia/cazador":[[24.5,37.5],[32.5,37.5]],"balutia/condenado":[[32.0,35.5]],"balutia/eco":[[26.5,31.5],[32.5,31.5]],"balutia/escorpion":[[26.5,24.5],[35.2,25.2]],"balutia/guerrero":[[27.0,32.2],[35.7,32.8]],"balutia/jinete":[[16.0,32.5],[25.5,32.5]],"balutia/lider":[[26.0,32.5],[35.8,31.8]],"balutia/medicus":[[25.5,33.5],[33.5,33.5]],"balutia/paladin":[[25.7,33.7],[33.2,33.7]],"balutia/picaro":[[27.5,34.0],[35.0,34.0]],"balutia/piquero":[[25,42.5],[33.5,42.5]],"caballeros-del-reino/arcanista":[[27.0,30.0],[33.0,30.0]],"caballeros-del-reino/caballero":[[35.2,30.7],[24.8,30.7]],"caballeros-del-reino/capellan":[[27.2,31.5],[32.8,31.5]],"caballeros-del-reino/cazador":[[27,25],[33.5,25]],"caballeros-del-reino/eco":[[26.25,30],[33,30]],"caballeros-del-reino/guerrero":[[26.7,31.1],[32.3,31.1]],"caballeros-del-reino/heraldo":[[25.5,32.0],[32.5,32.0]],"caballeros-del-reino/jinete":[[20.5,20.8],[29.5,20.8]],"caballeros-del-reino/jinete_alado":[[25.5,29.5],[34.5,29.5]],"caballeros-del-reino/lider":[[25,27.5],[35,27.5]],"caballeros-del-reino/paladin":[],"caballeros-del-reino/picaro":[[33.5,29.5],[26.5,29.5]],"caballeros-del-reino/piquero":[[25.5,28.8],[33.5,28.8]],"compania-dorada/arcanista":[[24.0,28.5],[36.0,28.5]],"compania-dorada/barbero":[[25.5,29.5],[32.5,29.5]],"compania-dorada/catafracto":[[14.0,27.5],[23.0,27.5]],"compania-dorada/cazador":[[23.5,26.5],[10.7,26.7]],"compania-dorada/cobrador":[[36.5,28.5],[26.5,28.5]],"compania-dorada/eco":[[26.3,30.1],[35.5,30.0]],"compania-dorada/guerrero":[[26.25,28.25],[34.5,28.25]],"compania-dorada/hostigador":[[22,23.25],[29.5,23.25]],"compania-dorada/jinete":[[22.0,22.5],[13.0,22.5]],"compania-dorada/lider":[[26.25,27.5],[36.25,27.5]],"compania-dorada/mercenario":[[37,28.25]],"compania-dorada/paladin":[[36.0,24.5],[22.5,23.8]],"compania-dorada/picaro":[[25.0,29.5],[34.0,29.5]],"compania-dorada/piquero":[[35.0,29.5],[26.0,29.5]],"criaturas/aparecido":[[26.0,32.5],[34.0,32.5]],"criaturas/arana":[[33.5,43.5],[26.5,43.5]],"criaturas/caragor":[[23,27],[37.5,27]],"criaturas/errante":[[25.0,32.5],[36.0,32.5]],"criaturas/graug":[[26.0,35.5],[34.5,35.5]],"criaturas/guardian":[[26.0,34.5],[34.0,34.5]],"criaturas/lobo":[[24.25,30.75],[38.75,30.75]],"criaturas/oso":[[36.5,29.0],[23.5,29.0]],"criaturas/recaudador":[[26.5,30.5],[33.5,30.5]],"criaturas/sierpe":[[20,30.5],[38.75,30.5]],"criaturas/wyvern":[[35.0,28.5],[25.0,28.5]],"heroes/adam":[],"heroes/brasa":[[31.2,30.5],[40.5,30]],"heroes/ceniciento":[],"heroes/dientesal":[[33.6,20]],"heroes/ebonrabia":[[25,27.3],[35,27.3]],"heroes/engranaje":[[26,23],[35,23]],"heroes/genichiro":[[25.8,35.3]],"heroes/humores":[[16,16.7],[33.4,15.8]],"heroes/mano_de_oro":[[24,24.5],[33,24.5]],"heroes/ottavio":[[33,28.4]],"heroes/reinhardt":[[30.7,29.6]],"heroes/rykerd":[[84,65]],"heroes/umbral":[[32.2,29.6],[38.3,30]],"heroes/vigilante":[],"heroes/zaphar":[[22.3,29.4],[36.8,29.4]],"hijos-del-acero/arcanista":[[25.5,29.5],[34.0,29.5]],"hijos-del-acero/ballestero":[[31.5,29.5],[21.4,30.5]],"hijos-del-acero/cazador":[[34.5,32.5],[25.8,32.0]],"hijos-del-acero/curandero":[[38.0,30.5],[31.5,30.8]],"hijos-del-acero/guerrero":[[31.5,30.5],[37.5,30.5]],"hijos-del-acero/halconero":[[28.5,31.0],[34.5,31.0]],"hijos-del-acero/hostigador":[[17.5,29.5],[24.2,28.5]],"hijos-del-acero/jinete":[[16.8,28.8],[23.2,29.2]],"hijos-del-acero/lider":[[28.0,31.8],[33.0,31.8]],"hijos-del-acero/paladin":[[27.0,34.5],[33.5,34.5]],"hijos-del-acero/picaro":[[33.8,34.8],[27.5,35.6]],"hijos-del-acero/piquero":[[30.8,33.6],[35.6,33.8]],"mravec/arcanista":[[17,18],[43.75,18]],"mravec/catafracto":[[19.0,36.5]],"mravec/cazador":[[25.5,50.8],[34.5,50.8]],"mravec/guerrero":[[23.5,39.8],[36.5,39.8]],"mravec/jinete_alado":[[19.5,36.8],[29.5,36.8]],"mravec/lider":[[26.5,24.8],[33.5,24.8]],"mravec/nodriza":[],"mravec/paladin":[[25.5,51.8],[34.5,51.8]],"mravec/picaro":[[25.0,28.0],[35.0,28.0]],"mravec/piquero":[[23.0,34.0],[37.0,34.0]],"mravec/quimera":[[24.0,35.0],[15.5,35.1]],"mravec/volador":[],"mravec/zapadora":[[24.5,39.8],[35.5,39.8]],"nernib/arcanista":[[39.2,34.2],[30.1,33.7]],"nernib/automata":[[24.0,29.0],[34.0,29.0]],"nernib/carro":[[32.7,37.9],[27.0,37.8]],"nernib/cazador":[[25.0,29.5],[29.5,30.0]],"nernib/eco":[[27.0,28.5],[33.0,28.5]],"nernib/guerrero":[[33,30.5]],"nernib/jinete":[[22.3,28.4],[30.6,28.6]],"nernib/lider":[[34,35.3]],"nernib/mecanico":[[35.2,32.8],[26.8,32.8]],"nernib/paladin":[[30,28.7]],"nernib/picaro":[[29.5,37.5]],"nernib/piquero":[[23.0,35.0],[31.1,36.5]],"nernib/volador":[[26.7,35.9],[35.2,36.2]],"nikaalia/arcanista":[[25.0,30.0],[33.0,30.0]],"nikaalia/capo":[[34.5,19.5],[25.5,19.5]],"nikaalia/cazador":[[33.5,29.8]],"nikaalia/guerrero":[[25.0,27.8],[33.0,27.8]],"nikaalia/jinete":[[26.0,18.5],[18.5,18.5]],"nikaalia/lider":[[36.5,22.5],[26.5,22.5]],"nikaalia/matasanos":[[24.5,25.5],[32.0,25.5]],"nikaalia/paladin":[[26.0,21.5],[35.0,21.5]],"nikaalia/picaro":[[27.5,43.2],[37.4,42.6]],"nikaalia/piquero":[[24.5,24.5],[32,24.5]],"nikaalia/sicario":[[36.5,22.5],[26.5,22.5]],"nikaalia/volador":[[21.25,33.25],[37.5,33.25]],"okran/aguila":[[36.2,33.2],[23.5,33.5]],"okran/arcanista":[[25.5,25],[34,25]],"okran/berserker":[[25.5,28.5],[33.5,28.5]],"okran/berserker_f":[[26,28.5],[33.5,28.5]],"okran/cazador":[[24.5,30.0],[29.7,30.1]],"okran/cazador_f":[[27.5,29.5],[32.5,29.8]],"okran/chaman":[[25.5,29.5],[31.5,29.5]],"okran/chaman_f":[[23,30.5],[30,30]],"okran/eco":[[27.0,27.5],[33.0,27.5]],"okran/guerrero":[[26.5,30.8],[31.5,30.5]],"okran/guerrero_f":[[30.5,30.0],[25.3,30.1]],"okran/guerrero_goliath":[[27.0,30.5],[31.8,30.2]],"okran/hostigador":[[30.0,30.0],[26.5,30.5]],"okran/jinete":[[24.0,24.5],[17.5,24.5]],"okran/lider":[[23.8,30.2],[29.8,30.2]],"okran/paladin":[[23.0,30.0],[35.0,30.0]],"okran/paladin_goliath":[[32.4,25.4],[27.0,25.0]],"okran/picaro":[[23.5,29.0],[35.5,29.5]],"okran/piquero":[[25.0,27.5],[31.0,27.5]],"pelgiria/arcanista":[[30.0,31.0],[36.0,31.0]],"pelgiria/barrilero":[[23.5,37.0],[28.0,37.0]],"pelgiria/cazador":[[25.5,31.5],[32.5,31.5]],"pelgiria/cirujano":[[24.0,31.5],[31.0,31.5]],"pelgiria/guerrero":[[27.5,31.5],[33.0,31.2]],"pelgiria/lider":[[32.8,31.8],[26.2,31.8]],"pelgiria/paladin":[[46.2,23.2]],"pelgiria/picaro":[[26.5,36.2],[33.5,36.2]],"pelgiria/piquero":[[28.0,31.5],[22.5,31.5]],"pelgiria/tortuga":[[9.0,39.5]],"santos-de-asmodeo/arcanista":[[26.2,31.8],[32.2,31.8]],"santos-de-asmodeo/catafracto":[[17.5,21.5],[21.5,20.5]],"santos-de-asmodeo/cazador":[[33,32],[38.75,32]],"santos-de-asmodeo/eco":[[27.1,29.7],[34.5,29.8]],"santos-de-asmodeo/guerrero":[[30,26.5],[38.5,26.5]],"santos-de-asmodeo/inquisidor":[[27,31.5],[34.5,31.5]],"santos-de-asmodeo/jinete_alado":[[15.8,21.2],[20.2,21.2]],"santos-de-asmodeo/lider":[],"santos-de-asmodeo/paladin":[[26.0,28.5],[37.0,28.5]],"santos-de-asmodeo/picaro":[[23.5,29.2],[30.5,29.2]],"santos-de-asmodeo/piquero":[[29.6,30.6],[35.0,30.5]],"santos-de-asmodeo/sanador":[[29.5,31.5],[35.5,31.5]],"seosan/arcanista":[[36.0,26.5],[29.5,26.2]],"seosan/cazador":[[33.2,32],[37.5,32]],"seosan/guerrero":[[31.25,24.25],[35.5,24.25]],"seosan/hostigador":[[17.5,33.75],[23.25,33.75]],"seosan/kirin":[[25.75,28.75]],"seosan/lider":[[24.5,30.0],[34.0,30.0]],"seosan/maestro":[[39.0,29.0],[35.0,28.5]],"seosan/monje":[[34.5,31.0],[29.0,30.5]],"seosan/paladin":[[35.5,27.5],[28.0,28.0]],"seosan/picaro":[[30.5,30],[37.5,30]],"seosan/piquero":[[24.25,32],[31.25,32]],"trono-de-ceniza/arcanista":[[26.25,28],[32.75,28]],"trono-de-ceniza/cazador":[[26.5,34.8],[34.5,34.8]],"trono-de-ceniza/coloso":[[35.2,26.2],[25.0,25.5]],"trono-de-ceniza/eco":[[29.8,39.2],[24.5,38.6]],"trono-de-ceniza/embalsamador":[[34.5,29.0],[30.2,28.5]],"trono-de-ceniza/esqueleto":[[25.1,30.9],[33.5,30.5]],"trono-de-ceniza/guerrero":[[28.0,32.5]],"trono-de-ceniza/jinete":[[15.0,29.5],[22.0,29.5]],"trono-de-ceniza/jinete_alado":[[21.5,30.5],[31.5,29.5]],"trono-de-ceniza/lider":[[35.0,28.0],[25.0,28.0]],"trono-de-ceniza/paladin":[[23,28.25],[36.25,26.75]],"trono-de-ceniza/picaro":[[27.5,38.8],[32.5,38.8]],"trono-de-ceniza/piquero":[[27.0,30.5],[34.0,30.5]],"trono-de-ceniza/volador":[[17,27],[43.75,27.5]]};
  // Fondos y marcos de cada ejército (tools/fractura-marcos/marcos.py): <ejército>_fondo.png y <ejército>_marco.png, 60 x 76
  const VER_MARCOS = "20271380";
  const BASE_MARCOS = document.currentScript && document.currentScript.src ? new URL("../assets/fractura/marcos/", document.currentScript.src).href : "assets/fractura/marcos/";
  const EJ_MARCOS = ["caballeros-del-reino", "academia-arcana-de-dolbred", "trono-de-ceniza", "compania-dorada", "hijos-del-acero", "santos-de-asmodeo", "nikaalia", "seosan", "okran", "pelgiria", "mravec", "nernib", "balutia", "criaturas"];
  const marcosCache = new Map();
  function marcosDe(fac, alListo) {
    if (!EJ_MARCOS.includes(fac)) return null;
    let e = marcosCache.get(fac);
    if (!e) {
      e = { estado: "cargando", fondo: new Image(), marco: new Image(), faltan: 2, espera: [] };
      marcosCache.set(fac, e);
      const fin = ok => { if (!ok) e.estado = "error"; if (--e.faltan > 0) return; if (e.estado !== "error") e.estado = "listo"; e.espera.splice(0).forEach(f => { try { f(); } catch (er) { /* el lienzo ya no está */ } }); };
      e.fondo.onload = () => fin(true); e.marco.onload = () => fin(true); e.fondo.onerror = e.marco.onerror = () => fin(false);
      e.fondo.src = `${BASE_MARCOS}${fac}_fondo.png?v=${VER_MARCOS}`; e.marco.src = `${BASE_MARCOS}${fac}_marco.png?v=${VER_MARCOS}`;
    }
    if (e.estado === "listo") return e;
    if (e.estado === "cargando" && alListo) e.espera.push(alListo);
    return null;
  }
  const esperaMarcos = fac => EJ_MARCOS.includes(fac) && (!marcosCache.has(fac) || marcosCache.get(fac).estado === "cargando");
  EJ_MARCOS.forEach(f => marcosDe(f));
  const VER_MANO = "20271602";
  // La carpeta se busca desde este archivo (js/), así sirve igual desde cualquier página
  const BASE_MANO = document.currentScript && document.currentScript.src ? new URL("../assets/fractura/retratos/", document.currentScript.src).href : "assets/fractura/retratos/";
  const manoCache = new Map();
  function spriteMano(fac, clase, alListo, ojoCol, luz) {
    if (!(MANO[fac] || []).includes(clase)) return null;
    const k = `${fac}/${clase}`, kc = luz && luz !== "actual" ? `${k}|${luz}` : k;
    let e = manoCache.get(kc);
    if (!e) {
      e = { estado: "cargando", sp: null, espera: [] };
      manoCache.set(kc, e);
      const img = new Image();
      const fin = estado => { e.estado = estado; e.espera.splice(0).forEach(f => { try { f(); } catch (er) { /* el lienzo ya no está */ } }); };
      // los ojos van donde dice OJOS_MANO (se revisaron uno a uno: tools/fractura-retratos/ojos_mano.py); sin entrada, se buscan por color
      // Al llegar solo se guarda la imagen: la luz y la respiración se preparan la primera vez que se pinta (prepararlos
      // todos al cargar la página eran casi 200 tareas seguidas que la dejaban sin responder unos segundos)
      img.onload = () => { e.prep = () => prepararSprite(img, { ojo: ojoCol, ojos: OJOS_MANO[k], luz: luz || "actual" }); fin("listo"); };
      img.onerror = () => fin("error");
      img.src = `${BASE_MANO}${k}.png?v=${VER_MANO}`;
    }
    if (e.estado === "listo" && !e.sp && e.prep) { try { e.sp = e.prep(); } catch (er) { e.estado = "error"; } e.prep = null; }
    if (e.estado === "listo") return e.sp;
    if (e.estado === "cargando" && alListo) e.espera.push(alListo);
    return null;
  }
  const esperaMano = (fac, clase) => {                  // con la misma clave que spriteMano (lleva la luz del estilo)
    if (!(MANO[fac] || []).includes(clase)) return false;
    const luz = estiloDe({}).luz, k = `${fac}/${clase}`, e = manoCache.get(luz && luz !== "actual" ? `${k}|${luz}` : k);
    return !e || e.estado === "cargando";
  };

  function prepararSprite(img, opc) {
    opc = opc || {};
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    const pixel = opc.pixel !== undefined ? opc.pixel : ih <= 200;
    const lienzo = (w, h) => { const k = document.createElement("canvas"); k.width = w; k.height = h; const x = k.getContext("2d"); x.imageSmoothingEnabled = !pixel; return [k, x]; };
    // Dónde trabaja la luz: el pixel art a su tamaño; un dibujo grande, al doble del retrato
    const LH = pixel ? ih : H * 2, LW = Math.round(LH * W / H), esc = LH / ih, dx = Math.round((LW - iw * esc) / 2), u = LH / H;
    const [base, b] = lienzo(LW, LH);
    b.drawImage(img, dx, 0, iw * esc, LH);
    // Ojos y hombros, mirando el dibujo. Los ojos: los píxeles del color de ojos de la tropa (opc.ojo)
    const px = b.getImageData(0, 0, LW, LH).data;
    const hx = (opc.ojo || "#ffcf6a").replace("#", ""), OJO_MANO = [0, 2, 4].map(i => parseInt(hx.slice(i, i + 2), 16));
    let ojos = opc.ojos ? opc.ojos.map(([x, y]) => [dx + x * esc, y * esc]) : null;
    if (!ojos) {
      const pts = [];
      for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) { const i = (y * LW + x) * 4; if (px[i + 3] > 100 && Math.abs(px[i] - OJO_MANO[0]) + Math.abs(px[i + 1] - OJO_MANO[1]) + Math.abs(px[i + 2] - OJO_MANO[2]) < 40) pts.push([x + 0.5, y + 0.5]); }
      const grupos = [];
      pts.forEach(q => { const g = grupos.find(gr => gr.some(r => Math.abs(r[0] - q[0]) <= 2 * u + 1 && Math.abs(r[1] - q[1]) <= 2 * u + 1)); if (g) g.push(q); else grupos.push([q]); });
      ojos = grupos.map(g => [g.reduce((a, q) => a + q[0], 0) / g.length, g.reduce((a, q) => a + q[1], 0) / g.length]);
      // Solo cuentan los que están a la altura de la cara (cerca de los más altos): un adorno del mismo color más abajo no brilla
      if (ojos.length) { const alto = Math.min(...ojos.map(o => o[1])); ojos = ojos.filter(o => o[1] <= alto + LH * 0.13); }
    }
    let hom = opc.hombros !== undefined ? opc.hombros * esc : null;
    if (hom === null) {
      for (let y = Math.floor(LH * 0.45); y < LH && hom === null; y++) { let a = -1, z = -1; for (let x = 0; x < LW; x++) if (px[(y * LW + x) * 4 + 3] > 100) { if (a < 0) a = x; z = x; } if (a >= 0 && z - a >= LW * 0.7) hom = y; }
      if (hom === null) hom = LH * 0.66;
    }
    const luz = opc.sinLuz ? "no" : (opc.luz || "actual");
    if (luz === "suave" || luz === "borde") {
      // la luz de la otra opción: solo una luz cálida arriba a la izquierda y el filo de luz en la silueta, sin oscurecer
      const [mascara, m] = lienzo(LW, LH); m.drawImage(base, 0, 0);
      const capa = (modo, alfa, pinta) => { const [k, x] = lienzo(LW, LH); pinta(x); x.globalCompositeOperation = "destination-in"; x.drawImage(mascara, 0, 0); b.save(); b.globalCompositeOperation = modo; b.globalAlpha = alfa; b.drawImage(k, 0, 0); b.restore(); };
      if (luz === "suave") capa("soft-light", 0.55, x => { const g = x.createRadialGradient(LW * 0.3, LH * 0.2, 0, LW * 0.3, LH * 0.2, LW * 0.85); g.addColorStop(0, "rgba(255,226,170,1)"); g.addColorStop(1, "rgba(60,50,80,1)"); x.fillStyle = g; x.fillRect(0, 0, LW, LH); });
      const esq = [[dx, 0], [dx + Math.round(iw * esc) - 1, 0], [dx, LH - 1], [dx + Math.round(iw * esc) - 1, LH - 1]];
      if (!esq.every(([x, y]) => px[(y * LW + Math.max(0, Math.min(LW - 1, x))) * 4 + 3] > 200)) {
        const [borde, r] = lienzo(LW, LH);
        r.drawImage(mascara, 0, 0); r.globalCompositeOperation = "source-in"; r.fillStyle = "#dfe8ff"; r.fillRect(0, 0, LW, LH);
        r.globalCompositeOperation = "destination-out"; r.drawImage(mascara, -Math.max(1, Math.round(u)), Math.round(u));
        b.save(); b.globalCompositeOperation = "screen"; b.globalAlpha = luz === "borde" ? 0.45 : 0.3; b.drawImage(borde, 0, 0); b.restore();
      }
    }
    if (luz === "actual") {
      const [mascara, m] = lienzo(LW, LH); m.drawImage(base, 0, 0);
      const capa = (modo, alfa, pinta) => { const [k, x] = lienzo(LW, LH); pinta(x); x.globalCompositeOperation = "destination-in"; x.drawImage(mascara, 0, 0); b.save(); b.globalCompositeOperation = modo; b.globalAlpha = alfa; b.drawImage(k, 0, 0); b.restore(); };
      capa("multiply", 1, x => { const g = x.createLinearGradient(LW * 0.15, LH * 0.1, LW * 0.95, LH); g.addColorStop(0, "#ffffff"); g.addColorStop(0.4, pixel ? "#d8d2dc" : "#bdb5c4"); g.addColorStop(1, pixel ? "#6a6478" : "#332e42"); x.fillStyle = g; x.fillRect(0, 0, LW, LH); });
      capa("soft-light", 1, x => { const g = x.createRadialGradient(LW * 0.32, LH * 0.18, 0, LW * 0.32, LH * 0.18, LW * 0.75); g.addColorStop(0, "rgba(255,214,150,1)"); g.addColorStop(1, "rgba(255,214,150,0)"); x.fillStyle = g; x.fillRect(0, 0, LW, LH); });
      const yo = ojos.length ? ojos[0][1] : LH * 0.4;
      capa("multiply", pixel ? 0.5 : 0.85, x => { const g = x.createLinearGradient(0, yo - 40 * u, 0, yo + 120 * u); g.addColorStop(0, "#ffffff"); g.addColorStop(0.25, "#8a8496"); g.addColorStop(1, "#ffffff"); x.fillStyle = g; x.fillRect(0, 0, LW, LH); });
      // La luz de borde sigue la silueta; un dibujo con fondo propio (las cuatro esquinas opacas) no tiene silueta y
      // la luz saldría como una franja en el borde del rectángulo: ahí no se pone
      const esq = [[dx, 0], [dx + Math.round(iw * esc) - 1, 0], [dx, LH - 1], [dx + Math.round(iw * esc) - 1, LH - 1]];
      const conFondo = esq.every(([x, y]) => px[(y * LW + Math.max(0, Math.min(LW - 1, x))) * 4 + 3] > 200);
      const [borde, r] = lienzo(LW, LH);
      if (!conFondo) {
      r.drawImage(mascara, 0, 0); r.globalCompositeOperation = "source-in"; r.fillStyle = "#a9c2e8"; r.fillRect(0, 0, LW, LH);
      r.globalCompositeOperation = "destination-out"; r.drawImage(mascara, -Math.max(1, Math.round(5 * u)), Math.round(2 * u));
      b.save(); b.globalCompositeOperation = "screen"; b.globalAlpha = pixel ? 0.3 : 0.4; if (!pixel) b.filter = `blur(${2 * u}px)`; b.drawImage(borde, 0, 0); b.restore();
      }
      const punto = Math.max(1, Math.round(u)), n = Math.round(26000 * (LW * LH) / (W * 2 * H * 2));
      capa("overlay", pixel ? 0.1 : 0.22, x => { let a = 12345; const rn = () => { a = (a * 1103515245 + 12345) >>> 0; return a / 4294967296; }; for (let i = 0; i < n; i++) { x.fillStyle = rn() < 0.5 ? "#000" : "#fff"; x.fillRect(Math.floor(rn() * LW / punto) * punto, Math.floor(rn() * LH / punto) * punto, punto, punto); } });
    }
    // Se agranda al tamaño de trabajo de la respiración (el pixel art sin suavizar)
    const Q = 2, AW = W * Q, AH = H * Q, k2 = AH / LH;
    const [grande, gr] = lienzo(AW, AH); gr.drawImage(base, 0, 0, AW, AH);
    const alza = opc.alza || 2.2, N = 9, homA = hom * k2;
    const cuadros = [];
    for (let k = 0; k < N; k++) {
      const p = k / (N - 1), [cv, x] = lienzo(AW, AH);
      if (k === 0) { x.drawImage(grande, 0, 0); cuadros.push(cv); continue; }
      const sube = y => (y <= homA ? 1 : Math.max(0, (AH - y) / (AH - homA))) * alza * Q * p;
      for (let y = 0; y < AH; y += 2) { const d = sube(y); x.drawImage(grande, 0, y, AW, 3, 0, y - d, AW, 3); }
      cuadros.push(cv);
    }
    const ojosB = ojos.map(([x, y]) => ({ x: x / u, y: y / u, rx: pixel ? 2.6 : 3.2, ry: pixel ? 2.2 : 2.6, col: opc.ojo || "#ffcf6a" }));
    // la silueta (alfa del dibujo original), para recortar los adornos que van encima: el equipo, las vendas, la banda
    const silueta = new Uint8Array(LW * LH); for (let i = 0; i < LW * LH; i++) silueta[i] = px[i * 4 + 3] > 100 ? 1 : 0;
    return { cuadros, ojos: ojosB, alza, hombros: hom / u, silueta, sw: LW, sh: LH };
  }
  // Se bajan cuando la página ya está quieta: pesan poco y así ya están cuando se pinta un retrato. Los que hacen falta
  // antes se piden solos al pintarlos.
  (window.requestIdleCallback || (f => setTimeout(f, 1500)))(() => Object.keys(MANO).forEach(f => MANO[f].forEach(c => spriteMano(f, c))), { timeout: 4000 });

  return { dibujar, animar, generico, retrato, retratoURL, prepararSprite, MANO };
})();
