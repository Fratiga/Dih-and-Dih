/* Brawl: el panel de la lista de movimientos (datos/lista-movimientos.ts). Una pestaña por jugador con su personaje;
   primero lo suyo y debajo, plegado, lo que vale para todos. Se abre desde la pausa y desde la tarjeta de cada jugador
   en la selección. */
import { COMUNES, LISTAS } from "./datos/lista-movimientos.ts";
import type { SeccionMov } from "./datos/lista-movimientos.ts";

export interface FichaMov { pj: string; nombre: string; color: string; etiqueta: string }

function tabla(secciones: SeccionMov[]): HTMLElement {
  const caja = document.createElement("div");
  for (const s of secciones) {
    const h = document.createElement("h3");
    h.className = "br-mov-seccion"; h.textContent = s.titulo;
    const t = document.createElement("table");
    t.className = "br-mov-tabla";
    for (const f of s.filas) {
      const tr = document.createElement("tr");
      const a = document.createElement("td"); a.className = "br-mov-nombre"; a.textContent = f.nombre;
      const b = document.createElement("td"); b.className = "br-mov-entrada"; b.textContent = f.entrada;
      const c = document.createElement("td"); c.className = "br-mov-texto"; c.textContent = f.texto;
      tr.append(a, b, c); t.append(tr);
    }
    caja.append(h, t);
  }
  return caja;
}

/* El panel con una pestaña por ficha. alCerrar: al pulsar «Volver» o Escape */
export function panelMovimientos(fichas: FichaMov[], alCerrar: () => void, inicial = 0): HTMLElement {
  const panel = document.createElement("div");
  panel.className = "br-panel br-mov";
  const titulo = document.createElement("h2");
  titulo.className = "br-panel-titulo"; titulo.textContent = "Movimientos";
  const pestanas = document.createElement("div");
  pestanas.className = "br-mov-pestanas";
  const cuerpo = document.createElement("div");
  cuerpo.className = "br-mov-cuerpo";
  let activa = Math.min(inicial, fichas.length - 1);
  const pintar = () => {
    pestanas.innerHTML = "";
    fichas.forEach((f, i) => {
      const b = document.createElement("button");
      b.className = `br-boton br-mov-pestana ${i === activa ? "is-activa" : ""}`;
      b.style.setProperty("--color", f.color);
      b.textContent = `${f.etiqueta} ${f.nombre}`;
      b.onclick = () => { activa = i; pintar(); };
      pestanas.append(b);
    });
    cuerpo.innerHTML = "";
    const f = fichas[activa];
    const propias = LISTAS[f.pj];
    if (propias) cuerpo.append(tabla(propias));
    else { const p = document.createElement("p"); p.className = "br-mov-nada"; p.textContent = `${f.nombre} no tiene movimientos propios todavía.`; cuerpo.append(p); }
    const comunes = document.createElement("details");
    comunes.className = "br-mov-comunes";
    comunes.open = !propias;
    comunes.innerHTML = "<summary>Para todos los personajes</summary>";
    comunes.append(tabla(COMUNES));
    cuerpo.append(comunes);
    cuerpo.scrollTop = 0;
  };
  pintar();
  const volver = document.createElement("button");
  volver.className = "br-boton br-principal";
  volver.textContent = "Volver";
  volver.onclick = () => cerrar();
  const nota = document.createElement("p");
  nota.className = "br-mov-nota";
  nota.textContent = "→ es hacia delante y ← hacia atrás, según hacia dónde mira. «Golpe» es Ligero o Medio.";
  panel.append(titulo, pestanas, nota, cuerpo, volver);
  const tecla = (e: KeyboardEvent) => { if (e.code === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); cerrar(); } };
  window.addEventListener("keydown", tecla, true);
  function cerrar(): void { window.removeEventListener("keydown", tecla, true); alCerrar(); }
  setTimeout(() => volver.focus(), 0);
  return panel;
}
