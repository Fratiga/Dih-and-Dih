/* Brawl: navegación de las pantallas de menú con teclado y mando (el ratón va por los propios botones).
   Flechas o palanca para moverse (con repetición al mantener), Intro/Espacio o A para aceptar,
   Escape/Retroceso o B para volver. «cualquiera» recibe cualquier tecla o botón (la portada).
   Devuelve la función que la apaga: cada pantalla apaga la suya al irse. */
export interface Manejadores {
  arriba?: () => void; abajo?: () => void; izq?: () => void; der?: () => void;
  aceptar?: () => void; volver?: () => void; cualquiera?: () => void;
}

const REPETIR_INI = 380, REPETIR = 140;   // milisegundos

export function navegar(h: Manejadores): () => void {
  let vivo = true;
  const tecla = (e: KeyboardEvent) => {
    if (!vivo || e.repeat && !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) return;
    if ((e.target as HTMLElement)?.closest?.(".br-teclas")) return;   // el panel de controles escucha sus propias teclas
    if (h.cualquiera) { e.preventDefault(); h.cualquiera(); return; }
    const f = ({ ArrowUp: h.arriba, ArrowDown: h.abajo, ArrowLeft: h.izq, ArrowRight: h.der, Enter: h.aceptar, NumpadEnter: h.aceptar, Space: h.aceptar, Escape: h.volver, Backspace: h.volver } as Record<string, (() => void) | undefined>)[e.code];
    if (f) { e.preventDefault(); f(); }
  };
  const raton = () => { if (vivo && h.cualquiera) h.cualquiera(); };
  window.addEventListener("keydown", tecla);
  if (h.cualquiera) window.addEventListener("pointerdown", raton);

  // mando: flancos de los botones y la cruceta/palanca con repetición
  const previo = new Set<string>();
  let dir = "", desde = 0, ultimaRep = 0;
  let primero = true;
  const mirar = () => {
    if (!vivo) return;
    requestAnimationFrame(mirar);
    const ahora = performance.now(), pulsados = new Set<string>();
    let d = "";
    for (const m of navigator.getGamepads ? navigator.getGamepads() : []) {
      if (!m || !m.connected) continue;
      m.buttons.forEach((b, n) => { if (b.pressed) pulsados.add(String(n)); });
      const ax = m.axes[0] ?? 0, ay = m.axes[1] ?? 0;
      if (m.buttons[12]?.pressed || ay < -0.6) d = "arriba"; else if (m.buttons[13]?.pressed || ay > 0.6) d = "abajo";
      else if (m.buttons[14]?.pressed || ax < -0.6) d = "izq"; else if (m.buttons[15]?.pressed || ax > 0.6) d = "der";
    }
    if (primero) { for (const k of pulsados) previo.add(k); primero = false; return; }   // lo que ya estaba pulsado al llegar no cuenta
    const nuevo = [...pulsados].filter((k) => !previo.has(k));
    previo.clear(); for (const k of pulsados) previo.add(k);
    if (nuevo.length && h.cualquiera) { h.cualquiera(); return; }
    if (nuevo.includes("0") || nuevo.includes("9")) h.aceptar?.();
    else if (nuevo.includes("1")) h.volver?.();
    if (d !== dir) { dir = d; desde = ahora; ultimaRep = ahora; if (d) h[d as "arriba"]?.(); }
    else if (d && ahora - desde > REPETIR_INI && ahora - ultimaRep > REPETIR) { ultimaRep = ahora; h[d as "arriba"]?.(); }
  };
  requestAnimationFrame(mirar);
  return () => { vivo = false; window.removeEventListener("keydown", tecla); window.removeEventListener("pointerdown", raton); };
}
