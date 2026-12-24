/* =============================================================================
   LA FRACTURA: cada cuánto avisa el bot de Discord «The great mice» cuando es tu turno en una mesa.
   El cuartel deja un hueco <div data-avisos-discord> en la pestaña Mesas y aquí se rellena.
   La parte del servidor está en docs/discord-4_fractura.sql. Si todavía no se ha corrido, no se muestra nada.
============================================================================= */
window.FracturaAvisos = (function () {
  const OPCIONES = [[-1, "No avisar"], [0, "Una vez"], [1, "Cada 1 h"], [3, "Cada 3 h"], [6, "Cada 6 h"], [12, "Cada 12 h"], [24, "Cada 24 h"]];
  let uid = null, datos = null, pedido = 0, guardando = null, error = "";

  async function rpc(nombre, args) {
    const sb = await fichasCliente();
    const r = await sb.rpc(nombre, args);
    if (r.error) throw r.error;
    return r.data;
  }

  const explica = cada => cada < 0 ? "No recibirás mensajes sobre tus turnos."
    : cada === 0 ? "El bot te escribe por privado una vez cada vez que te toca."
      : `El bot te escribe por privado cuando te toca y lo repite cada ${cada === 1 ? "hora" : `${cada} horas`} hasta que juegues o venza el plazo.`;

  function html() {
    if (!datos) return "";
    const titulo = `<span class="fr-avisos-titulo">Avisos de turno por Discord</span>`;
    if (!datos.vinculado) return `${titulo}<p class="fr-sub">Para que el bot te avise cuando te toque, primero <a href="discord.html">vincula tu cuenta de Discord</a>.</p>`;
    const elegida = guardando === null ? datos.cada : guardando;
    return `${titulo}<div class="fr-segmentos fr-seg-fila">${OPCIONES.map(([v, t]) =>
      `<button type="button" class="fr-opcion${v === elegida ? " sel" : ""}${v === guardando ? " fr-esperando" : ""}" data-aviso-cada="${v}" aria-pressed="${v === elegida}"${guardando === null ? "" : " disabled"}>${t}</button>`).join("")}</div>
      <p class="fr-sub" aria-live="polite">${error || explica(elegida)}</p>`;
  }

  function repintar() {
    const h = html();
    document.querySelectorAll("[data-avisos-discord]").forEach(c => { c.innerHTML = h; c.classList.toggle("fr-avisos", !!h); });
  }

  /* Se llama cada vez que la pestaña Mesas se vuelve a dibujar. Sin cuenta vinculada se vuelve a preguntar (como mucho una vez
     por minuto), para que aparezcan las opciones después de vincularla en otra pestaña. */
  async function pintar(usuario) {
    if (usuario !== uid) { uid = usuario; datos = null; pedido = 0; guardando = null; error = ""; }
    repintar();
    if ((datos && datos.vinculado) || Date.now() - pedido < 60000) return;
    pedido = Date.now();
    try {
      const d = await rpc("discord_fractura_preferencia", {});
      if (usuario === uid) { datos = d; repintar(); }
    } catch (e) { /* sin el SQL o sin red: no se muestra */ }
  }

  document.addEventListener("click", async ev => {
    const b = ev.target.closest("[data-aviso-cada]");
    if (!b || guardando !== null || !datos) return;
    const v = Number(b.dataset.avisoCada);
    if (v === datos.cada && !error) return;
    guardando = v; error = ""; repintar();
    try { datos = await rpc("discord_fractura_guardar", { p_cada: v }); }
    catch (e) { error = "No se pudo guardar. Revisa la conexión y vuelve a intentarlo."; }
    guardando = null;
    repintar();
  });

  return { pintar };
})();
