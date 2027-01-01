/* =============================================================================
   LA FRACTURA: el tablero 3D de la guerra. Sustituye al tablero 2D de Phaser con la misma interfaz
   (crear(canvas, ganchos) devuelve poner, estado, reproducir, irA, zoom, vista...), así que el resto del juego
   (paneles, órdenes, reglas, mesas) no cambia. El dibujo vive en fractura-maqueta.html?modo=tablero, dentro de un
   marco que ocupa el sitio del lienzo; ahí se ve el mapa como fragmento flotante, las tropas como escuadras, la niebla
   de guerra y cada acción reproducida. Si el navegador no tiene WebGL, o con ?tablero=2d, se usa el de Phaser.
============================================================================= */
(function () {
  "use strict";
  const VERSION = "20271511";
  function disponible() {
    if (/[?&]tablero=2d\b/.test(location.search)) return false;
    try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; }
  }
  function crear(lienzo, ganchos) {
    const marco = document.createElement("iframe");
    marco.src = `fractura-maqueta.html?modo=tablero&v=${VERSION}`;
    marco.title = "Mapa de la guerra";
    marco.id = "frTablero3d";
    marco.setAttribute("style", "position:absolute;inset:0;width:100%;height:100%;border:0;display:block;background:#05060c");
    lienzo.style.display = "none";
    lienzo.parentNode.insertBefore(marco, lienzo.nextSibling);
    let api = null;
    const pendientes = [];
    const llamar = (n, a) => { if (api) return api[n].apply(api, a); pendientes.push([n, a]); return undefined; };
    marco.addEventListener("load", () => {
      const w = marco.contentWindow;
      (function espera() {
        if (w.TableroMaqueta) { api = w.TableroMaqueta; api.conectar(ganchos); pendientes.splice(0).forEach(([n, a]) => api[n].apply(api, a)); }
        else setTimeout(espera, 40);
      })();
    });
    const t = {};
    ["poner", "estado", "redibujar", "reproducir", "saltar", "onda", "efecto", "reservar", "ajustar", "zoom", "centrar", "verTodo", "irA", "ajustes", "dormir"].forEach(n => { t[n] = function () { return llamar(n, Array.prototype.slice.call(arguments)); }; });
    t.instantanea = () => (api ? api.instantanea() : new Map());
    t.ocupado = () => (api ? api.ocupado() : false);
    t.alTerminar = f => (api ? api.alTerminar(f) : f());
    t.pantallaDe = (x, y) => (api ? api.pantallaDe(x, y) : { x: innerWidth / 2, y: innerHeight / 2, ts: 48 });
    t.vista = () => (api ? api.vista() : { x0: 0, y0: 0, x1: 1, y1: 1 });
    // El marco se lleva el foco al tocarlo: las teclas las devuelve él al juego
    return t;
  }
  window.FracturaTablero3D = { crear, disponible };
})();
