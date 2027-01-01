/* =============================================================================
   LA FRACTURA: el emblema de cada ejército. Un escudo plano con el campo del color de su bandera, el filete del color
   del ejército y su símbolo: la torre de Brurland, la estrella de Dolbred, la calavera coronada de Osses, la moneda
   de la Compañía, la ballesta de los Hijos del Acero, el halo de Asmodeo, la luna de Nikaalia, el círculo de Seosan,
   el hacha de Okran, el ancla de Pelgiria, la hormiga de Mravec, el engranaje de Nernib y el laurel de Balutia.
   Uso: FracturaEmblemas.svg(faccion, tamaño, { clase }) → texto SVG.
============================================================================= */
window.FracturaEmblemas = (function () {
  "use strict";
  const D = window.FRACTURA_DATOS;
  const MARFIL = "#f2ead8";
  const ESCUDO = "M4 4H60V34C60 52 46 63 32 69C18 63 4 52 4 34Z";
  const rayos = (n, r0, r1, cx, cy, gira) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + (gira || 0);
    return `${(cx + Math.cos(a) * r0).toFixed(1)},${(cy + Math.sin(a) * r0).toFixed(1)} ${(cx + Math.cos(a + Math.PI / n) * r1).toFixed(1)},${(cy + Math.sin(a + Math.PI / n) * r1).toFixed(1)}`;
  }).join(" ");
  /* c = color del ejército, o = el del campo (bandera, oscurecida) */
  const SIMBOLO = {
    "caballeros-del-reino": (c, o) => `<path fill="${c}" d="M19 20h7v5h3v-5h6v5h3v-5h7v13l-3 3v16H22V36l-3-3z"/><path fill="${o}" d="M28 52V44a4 4 0 0 1 8 0v8z"/><rect x="30" y="30" width="4" height="7" fill="${o}"/>`,
    "academia-arcana-de-dolbred": (c, o) => `<polygon fill="${c}" points="${rayos(8, 18, 7, 32, 33, -Math.PI / 2)}"/><circle cx="32" cy="33" r="5" fill="${MARFIL}"/><circle cx="32" cy="33" r="2" fill="${o}"/>`,
    "trono-de-ceniza": (c, o) => `<path fill="${MARFIL}" d="M21 21l4 5 4-7 3 6 3-6 4 7 4-5v6H21z"/><path fill="${c}" d="M32 27c-8 0-12 5-12 11 0 4 2 6 4 7v6h16v-6c2-1 4-3 4-7 0-6-4-11-12-11z"/><circle cx="27" cy="38" r="3" fill="${o}"/><circle cx="37" cy="38" r="3" fill="${o}"/><path fill="${o}" d="M31 42h2l1 3h-4zM27 48h2v3h-2zM31 48h2v3h-2zM35 48h2v3h-2z"/>`,
    "compania-dorada": (c, o) => `<circle cx="32" cy="35" r="15" fill="${c}"/><circle cx="32" cy="35" r="11" fill="none" stroke="${o}" stroke-width="2"/><path fill="${MARFIL}" d="M31 14h2v28l-1 4-1-4zM26 40h12v2H26zM30.5 42h3v6h-3z"/><circle cx="32" cy="49" r="2" fill="${MARFIL}"/>`,
    "hijos-del-acero": (c, o) => `<path fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" d="M15 30C22 22 42 22 49 30"/><path stroke="${MARFIL}" stroke-width="1.5" d="M15 30L32 40L49 30"/><path fill="${c}" d="M30 18h4v36h-4z"/><path fill="${MARFIL}" d="M32 12l4 7h-8z"/><rect x="28" y="44" width="8" height="4" fill="${o}"/>`,
    "santos-de-asmodeo": (c, o) => `<circle cx="32" cy="33" r="16" fill="none" stroke="${c}" stroke-width="3"/><polygon fill="${c}" points="${rayos(12, 21, 17, 32, 33, 0)}" opacity=".55"/><path fill="${MARFIL}" d="M29 18h6v10h9v6h-9v18h-6V34h-9v-6h9z"/>`,
    nikaalia: (c, o) => `<path fill="${c}" d="M38 16a18 18 0 1 0 0 34a14 14 0 1 1 0-34z"/><path fill="${MARFIL}" d="M40 22l2 2-8 14-2-1zM31 36l4 2-1 2-4-2zM30 40l2 1-3 6-2-1z"/><circle cx="44" cy="40" r="1.5" fill="${MARFIL}"/><circle cx="47" cy="30" r="1" fill="${MARFIL}"/>`,
    seosan: (c, o) => `<path fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" d="M44 22A16 16 0 1 0 47 38"/><path stroke="${MARFIL}" stroke-width="2.5" stroke-linecap="round" d="M22 48L43 20M42 48L21 20"/><path stroke="${c}" stroke-width="3" d="M26 40l4 3M38 40l-4 3"/>`,
    okran: (c, o) => `<path fill="${c}" d="M30 19C21 13 12 19 11 30C12 41 21 47 30 41C26 35 26 25 30 19zM34 19C43 13 52 19 53 30C52 41 43 47 34 41C38 35 38 25 34 19z"/><path fill="${MARFIL}" d="M30.5 13h3v43h-3z"/><path fill="${o}" d="M29 52h6v2h-6zM29 48h6v2h-6z"/>`,
    pelgiria: (c, o) => `<circle cx="32" cy="18" r="4" fill="none" stroke="${c}" stroke-width="3"/><path fill="${c}" d="M30 22h4v28h-4zM23 27h18v3H23z"/><path fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" d="M17 38C18 48 26 52 32 52S46 48 47 38"/><path fill="${c}" d="M13 40l5-6 3 7zM51 40l-5-6-3 7z"/><path fill="none" stroke="${MARFIL}" stroke-width="1.5" d="M14 58c4-3 8 3 12 0s8 3 12 0 8 3 12 0"/>`,
    mravec: (c, o) => `<g stroke="${c}" stroke-width="2.5" stroke-linecap="round" fill="none"><path d="M28 34l-9-5-3 4M36 34l9-5 3 4M28 38l-10 2-2 5M36 38l10 2 2 5M29 42l-7 6v4M35 42l7 6v4M29 20l-5-6M35 20l5-6"/></g><ellipse cx="32" cy="23" rx="5" ry="4.5" fill="${c}"/><ellipse cx="32" cy="35" rx="4" ry="6" fill="${c}"/><ellipse cx="32" cy="49" rx="7" ry="8" fill="${c}"/><path fill="${MARFIL}" d="M28 25l-2 3 3-1zM36 25l2 3-3-1z"/><path stroke="${o}" stroke-width="1.5" d="M26 47h12M26.5 51h11"/>`,
    nernib: (c, o) => `<polygon fill="${c}" points="${Array.from({ length: 10 }, (_, i) => { const a0 = (i / 10) * Math.PI * 2, d = Math.PI / 10; return [[a0 - d * 0.55, 18], [a0 - d * 0.35, 21], [a0 + d * 0.35, 21], [a0 + d * 0.55, 18], [a0 + d * 1.45, 18]].map(([a, r]) => `${(32 + Math.cos(a) * r).toFixed(1)},${(34 + Math.sin(a) * r).toFixed(1)}`).join(" "); }).join(" ")}"/><circle cx="32" cy="34" r="8" fill="${o}"/><circle cx="32" cy="34" r="4" fill="${MARFIL}"/>`,
    balutia: (c, o) => `<g fill="${c}">${[0, 1, 2, 3, 4].map(i => { const a = Math.PI * (0.62 + i * 0.13); const x = 32 + Math.cos(a) * 17, y = 36 + Math.sin(a) * 17; const x2 = 32 - Math.cos(a) * 17; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="2.2" ry="5" transform="rotate(${(a * 180 / Math.PI + 60).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/><ellipse cx="${x2.toFixed(1)}" cy="${y.toFixed(1)}" rx="2.2" ry="5" transform="rotate(${(-(a * 180 / Math.PI + 60)).toFixed(0)} ${x2.toFixed(1)} ${y.toFixed(1)})"/>`; }).join("")}</g><path fill="none" stroke="${c}" stroke-width="2" d="M20 48C14 42 14 30 18 22M44 48C50 42 50 30 46 22"/><path fill="${MARFIL}" d="M30 16l2-4 2 4v24h-4zM25 40h14v3H25zM30.5 43h3v6h-3z"/><circle cx="32" cy="50" r="2" fill="${MARFIL}"/>`
  };
  const mezcla = (a, b, t) => { const h = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)); const p = h(a), q = h(b); return "#" + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
  function svg(faccion, tam, op) {
    op = op || {};
    const id = D.faccionReal ? D.faccionReal(faccion) : faccion, f = D.FACCIONES[id];
    if (!f || !SIMBOLO[id]) return "";
    const campo = mezcla(f.bandera, "#0b090a", 0.35), c = f.color;
    const w = tam || 48, h = Math.round(w * 72 / 64);
    return `<svg class="fr-emblema ${op.clase || ""}" viewBox="0 0 64 72" width="${w}" height="${h}" aria-hidden="true" focusable="false">
      <path d="${ESCUDO}" fill="${campo}" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M9 9H55V34C55 49 44 58 32 63C20 58 9 49 9 34Z" fill="none" stroke="${mezcla(c, campo, 0.55)}" stroke-width="1"/>
      ${SIMBOLO[id](c, campo)}</svg>`;
  }
  return { svg, lista: Object.keys(SIMBOLO) };
})();
