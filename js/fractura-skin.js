/* La Fractura: la «skin» de la página según el ejército con el que juegas. Al entrar al cuartel (o a la guerra) la
   página toma los colores de esa facción: el acento, los filetes, los títulos, el fondo con su resplandor y la textura
   de su marco (assets/fractura/marcos). En la portada vuelve el oro de siempre. */
window.FracturaSkin = (function () {
  const D = window.FRACTURA_DATOS;
  const hex = h => { h = h.replace("#", ""); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const rgb = c => c.join(", "), css = c => `rgb(${rgb(c)})`;
  const NEGRO = [11, 9, 10], BLANCO = [255, 250, 236];
  const VARS = ["--accent", "--accent-soft", "--border", "--bg", "--panel", "--panel-2", "--sk-oro", "--sk-oro2", "--sk-bronce", "--sk-ambar",
    "--sk-sangre", "--sk-claro", "--sk-oscuro", "--sk-fondo"];
  const BASE = document.currentScript && document.currentScript.src ? new URL("../assets/fractura/marcos/", document.currentScript.src).href : "assets/fractura/marcos/";
  let actual = null;
  function aplicar(facId) {
    const b = document.body; if (!b) return;
    const id = facId && D.faccionReal ? D.faccionReal(facId) : facId, f = id && D.FACCIONES[id];
    if (!f) { if (actual) { delete b.dataset.fac; VARS.forEach(v => b.style.removeProperty(v)); actual = null; } return; }
    if (actual === id) return;
    actual = id; b.dataset.fac = id;
    const c = hex(f.color), o = hex(f.bandera);
    const set = (k, v) => b.style.setProperty(k, v);
    set("--accent", css(c)); set("--accent-soft", css(mix(c, NEGRO, 0.45)));
    set("--border", css(mix(mix(o, c, 0.25), NEGRO, 0.45)));
    set("--bg", css(mix(o, NEGRO, 0.86))); set("--panel", css(mix(o, NEGRO, 0.8))); set("--panel-2", css(mix(o, NEGRO, 0.72)));
    set("--sk-oro", rgb(c)); set("--sk-oro2", rgb(mix(c, BLANCO, 0.1))); set("--sk-bronce", rgb(mix(c, NEGRO, 0.5)));
    set("--sk-ambar", rgb(mix(c, o, 0.35))); set("--sk-sangre", rgb(mix(o, c, 0.15)));
    set("--sk-claro", css(mix(c, BLANCO, 0.5))); set("--sk-oscuro", css(mix(c, NEGRO, 0.55)));
    set("--sk-fondo", `url("${BASE}${id}_fondo.png?v=20271380")`);
  }
  return { aplicar };
})();
