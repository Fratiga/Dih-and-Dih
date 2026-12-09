/* Brawl: panel del menú para ver y cambiar las teclas de los dos teclados y los botones del mando.
   Se pulsa la casilla de una acción y luego la tecla (o el botón del mando); Escape cancela. */
import { ACCIONES, MANDO, TECLAS, asignarBotonMando, asignarTecla, esperarBotonMando, nombreBotonMando, nombreTecla, restablecerControles } from "./controles.ts";
import type { Accion } from "./controles.ts";

export function panelControles(): HTMLElement {
  const panel = document.createElement("details");
  panel.className = "br-teclas";
  panel.innerHTML = "<summary>Controles (pulsa una casilla para cambiarla)</summary>";
  const tabla = document.createElement("table");
  const notas = document.createElement("p");
  notas.textContent = "Correr: dos toques seguidos en la misma dirección (menos de 0,4 s) o mantener Correr con la dirección. " +
    "En el aire, la dirección elige el aéreo (neutro, adelante, atrás, arriba, abajo) y Ligero, Medio o Fuerte su fuerza. " +
    "Especiales (no hay botón de Especial): un movimiento de la dirección y luego Ligero o Medio. ↓↘→ especial neutro, ↓↙← especial de lado, ↓↘→↗ especial hacia arriba, ↓·↓ (dos veces abajo) especial hacia abajo. " +
    "Con Fuerte sale el especial potenciado (1 segmento); con Medio y Fuerte a la vez, la definitiva (3 segmentos). " +
    "Ligero + Medio tras acertar o ser bloqueado: cancelación (1 segmento). Bloqueo mantenido: guardia; sus primeros ticks son el bloqueo perfecto. " +
    "Con un rival agarrado: una dirección lo lanza; Ligero, Medio y Fuerte hacen su golpe; Ligero y Medio a la vez, el agarre especial; Bloqueo pasa por detrás; Agarre lo suelta. Burla: provoca. " +
    "En el mando, el stick derecho hace el Fuerte en su dirección. Esc o Start: pausa. F2: cajas de golpe. F3: estados.";
  const restablecer = document.createElement("button");
  restablecer.className = "br-boton br-restablecer";
  restablecer.textContent = "Volver a los controles de fábrica";

  let cancelar: (() => void) | null = null;
  const parar = () => { if (cancelar) { cancelar(); cancelar = null; } };

  const casilla = (texto: string, alPulsar: ((b: HTMLButtonElement) => void) | null) => {
    const td = document.createElement("td");
    if (!alPulsar) { td.textContent = texto; td.className = "br-tecla-fija"; return td; }
    const b = document.createElement("button");
    b.className = "br-tecla";
    b.textContent = texto;
    b.onclick = () => alPulsar(b);
    td.append(b);
    return td;
  };

  function esperarTecla(b: HTMLButtonElement, t: "teclado1" | "teclado2", a: Accion): void {
    parar();
    b.textContent = "Pulsa una tecla…"; b.classList.add("is-esperando");
    const al = (e: KeyboardEvent) => {
      e.preventDefault(); e.stopPropagation();
      window.removeEventListener("keydown", al, true);
      cancelar = null;
      if (e.code !== "Escape") asignarTecla(t, a, e.code);
      pintar();
    };
    window.addEventListener("keydown", al, true);
    cancelar = () => window.removeEventListener("keydown", al, true);
  }

  function esperarMando(b: HTMLButtonElement, a: Accion): void {
    parar();
    b.textContent = "Pulsa un botón del mando… (Esc cancela)"; b.classList.add("is-esperando");
    const esc = (e: KeyboardEvent) => { if (e.code === "Escape") { e.preventDefault(); parar(); pintar(); } };
    const quitarEsc = () => window.removeEventListener("keydown", esc, true);
    const fin = esperarBotonMando((n) => { quitarEsc(); cancelar = null; asignarBotonMando(a, n); pintar(); });
    window.addEventListener("keydown", esc, true);
    cancelar = () => { fin(); quitarEsc(); };
  }

  function pintar(): void {
    parar();
    tabla.innerHTML = "<tr><th></th><th>Teclado izquierda</th><th>Teclado derecha</th><th>Mando</th></tr>";
    for (const a of ACCIONES) {
      const tr = document.createElement("tr");
      const nombre = document.createElement("td");
      nombre.textContent = a.nombre;
      tr.append(nombre);
      for (const t of ["teclado1", "teclado2"] as const) {
        tr.append(casilla(TECLAS[t][a.id].map(nombreTecla).join(" o ") || "—", (b) => esperarTecla(b, t, a.id)));
      }
      const direccion = ["izq", "der", "arr", "aba"].includes(a.id);
      tr.append(direccion
        ? casilla("Stick izquierdo o cruceta", null)
        : casilla((MANDO[a.id] ?? []).map(nombreBotonMando).join(" o ") || "—", (b) => esperarMando(b, a.id)));
      tabla.append(tr);
    }
  }
  restablecer.onclick = () => { restablecerControles(); pintar(); };
  pintar();
  panel.addEventListener("toggle", () => { if (!panel.open) parar(); });
  panel.append(tabla, restablecer, notas);
  return panel;
}
