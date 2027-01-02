/* =============================================================================
   CONCIERTO DE CORNELIO en el editor de Parranda (parranda-editor.html?concierto)
   Mismas herramientas, otra canción: lo que se guarda es lo que suena en el duelo del circo.
============================================================================= */
(function () {
  "use strict";
  const C = window.CircoConcierto, args = new URLSearchParams(location.search);
  if (!C || !args.has("concierto")) return;
  const PASO = .4, INICIO = .139;                    // 150 pulsos por minuto, medidos sobre la canción
  const CLAVE = "circoConciertoAudio";
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const vale = u => /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\//i.test(u) || (local && /^musica-prueba\/[\w-]+\.mp3$/.test(u));
  let cancion = args.get("audio") || "";             // la dirección la pasa el panel del circo
  try {
    if (vale(cancion)) localStorage.setItem(CLAVE, cancion); else cancion = localStorage.getItem(CLAVE) || "";
  } catch (e) { /* sin almacenamiento */ }
  let trompetas = null;                              // el archivo elegido del equipo, solo en este navegador

  window.ConciertoEditor = {
    cancion: { ruta: "circo:cornelio", nombre: "Concierto de Cornelio" },
    colores: ["#c4524b", "#4a7fb5", "#549a62", "#cf9443"],
    signos: ["←", "↓", "↑", "→"],
    async audio() {
      if (trompetas) return trompetas;
      if (!vale(cancion)) throw new Error("abre el editor desde el panel del circo");
      return window.AudioCache ? window.AudioCache.obtener(cancion) : cancion;
    },
    pulsos(dur) {
      const r = [];
      for (let i = 0; INICIO + i * PASO < dur; i++) r.push(Math.round((INICIO + i * PASO) * 1000) / 1000);
      return r;
    },
    flechas(dur) {
      return { notas: C.notas.filter(n => n[3] <= 5).map(n => [n[0], n[1], n[2]]), pulsos: this.pulsos(dur) };
    },
    montar(ed) {
      const $ = id => document.getElementById(id);
      const ocultar = e => { if (e) e.classList.add("hidden"); };
      document.title = "Editor — Concierto de Cornelio";
      const cab = document.querySelector(".re-cab");
      cab.querySelector(".eyebrow").textContent = "CIRCO · DJ";
      cab.querySelector("h1").textContent = "Concierto de Cornelio";
      cab.querySelector(".re-sub").textContent = "Lo que guardes es lo que suena en el duelo.";
      ["reCancion", "reDif", "reEstiloAuto"].forEach(id => ocultar($(id).closest(".re-campo")));
      ocultar($("reProbar"));
      ocultar($("reProbar").closest(".re-botones").nextElementSibling.nextElementSibling);   // la ayuda de «Probar»
      ocultar($("rePuntajes").closest(".re-botones"));
      ocultar($("reRocolaEnlace").closest(".re-tarjeta"));
      ["tramos", "pulso", "completar", "dificultades", "fondo"].forEach(t => ocultar(document.querySelector(`.re-tab[data-tab="${t}"]`)));
      $("reAuto").textContent = "Flechas originales";
      $("reAuto").title = "Las que salieron del análisis de las trompetas";

      // La trompeta toca en cuartos de pulso: la cuadrícula arranca ahí
      const cuartos = [...document.querySelectorAll('.re-segmentos[data-para="reSnap"] button')].find(b => b.textContent.trim() === "1/4");
      if (cuartos) cuartos.click(); else $("reSnap").value = "4";

      const caja = $("reAuto").parentElement;
      const archivo = document.createElement("input");
      archivo.type = "file"; archivo.accept = "audio/*"; archivo.className = "hidden";
      const boton = (texto, alHacer) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "re-btn"; b.textContent = texto; b.onclick = alHacer;
        caja.appendChild(b);
        return b;
      };
      const oir = async () => {
        try { await ed.cambiarAudio(); ed.mensaje(trompetas ? "Suenan las trompetas." : "Suena la canción completa."); } catch (e) { ed.mensaje("No se pudo cargar el audio: " + e.message, true); }
        entera.classList.toggle("hidden", !trompetas);
      };
      boton("Oír solo las trompetas", () => archivo.click());
      const entera = boton("Oír la canción completa", () => { trompetas = null; oir(); });
      entera.classList.add("hidden");
      caja.appendChild(archivo);
      archivo.onchange = () => {
        if (!archivo.files[0]) return;
        trompetas = URL.createObjectURL(archivo.files[0]);
        archivo.value = "";
        oir();
      };
      ed.mensaje("Pulsa «Cargar guardado» o «Flechas originales».");
    },
  };
})();
