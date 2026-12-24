/* La fragua: se eligen copias de cartas de la afinidad del dado hasta llenar el molde. Común 1 punto, infrecuente 2, rara 4.
   Las legendarias y limitadas no se funden (el servidor ni las ofrece). Las copias vuelven a la reserva del mercado.
   La fabricación la hace el servidor de una vez: o se consumen las copias y se desbloquea el dado, o no pasa nada. */
import { h, boton, esperar, type Shell, type Pantalla } from "../shell.ts";
import { sonido } from "../audio.ts";
import { api } from "../api.ts";
import { dadoCanvas, AFINIDAD_NOMBRE } from "../arte.ts";
import { dadoObjeto, sello, tablaCaras } from "./piezas.ts";
import { volver, bloqueo } from "./coleccion.ts";
import type { CartaLibre, DadoDef } from "../tipos.ts";

declare global {
  interface Window {
    cartaPorId?: (id: string) => unknown;
    CartasVista?: { htmlCarta: (c: unknown, tengo: boolean, cantidad: number, numeros?: number[] | null) => string };
    CARTAS_RAREZAS?: Record<string, { nombre: string }>;
  }
}
const NOMBRE_RAREZA: Record<string, string> = { comun: "Común", infrecuente: "Infrecuente", rara: "Rara" };

function cartaHTML(id: string): string {
  const c = window.cartaPorId?.(id);
  if (c && window.CartasVista) return window.CartasVista.htmlCarta(c, true, 1).replace(/^\s*<button type="button"/, "<div").replace(/<\/button>\s*$/, "</div>");
  return `<div class="carta hu-carta-dorso"><b>${id}</b></div>`;
}
function nombreCarta(id: string): string {
  const c = window.cartaPorId?.(id) as { nombre?: string } | null;
  return c?.nombre ?? id;
}

export function pantallaFragua(s: Shell, datos?: unknown): Pantalla {
  const e = s.estado!;
  const forjables = e.catalogo.dados.filter((d) => !s.tiene(d.id) && !(d.requiere && !e.progreso.zonas[d.requiere]?.victorias) && d.receta.puntos > 0);
  let dado: DadoDef | null = forjables.find((d) => d.id === (datos as { dado?: string } | undefined)?.dado) ?? forjables[0] ?? null;
  let elegidas: string[] = [];
  const estante = h("div", { clase: "hu-estante" });
  const molde = h("div", { clase: "hu-molde" });
  const crisol = h("div", { clase: "hu-crisol" });
  const montones = h("div", { clase: "hu-montones" });
  const accion = h("div", { clase: "hu-fragua-accion" });

  const validas = (d: DadoDef) => e.cartas.filter((c) => c.afinidad.some((a) => d.receta.afinidades.includes(a)));
  const puntos = () => elegidas.reduce((t, id) => t + (e.cartas.find((c) => c.ejemplar === id)?.puntos ?? 0), 0);

  const pintarEstante = () => {
    estante.replaceChildren();
    if (!forjables.length) { estante.append(h("p", { clase: "hu-vacio" }, "No queda ningún dado por forjar ahora mismo. Vence a los jefes de las expediciones para conocer otros.")); return; }
    for (const d of forjables) {
      const b = h("button", { type: "button", clase: `hu-molde-mini ${d === dado ? "sel" : ""}` }, dadoObjeto(d, d.caras, { apagado: true, escala: 2 }), h("span", {}, d.nombre), h("small", {}, `${d.receta.puntos} puntos`));
      b.addEventListener("click", () => { dado = d; elegidas = []; sonido.tocar("pagina"); pintar(); });
      estante.append(b);
    }
  };

  const pintarMolde = () => {
    molde.replaceChildren();
    if (!dado) return;
    const p = puntos(), meta = dado.receta.puntos;
    const lleno = Math.min(1, p / meta);
    const cv = dadoCanvas(dado, dado.caras, 6, p < meta);
    molde.append(
      h("h2", { clase: "hu-titulo" }, dado.nombre),
      h("p", { clase: "hu-detalle-sub" }, "Se funde con cartas de ", ...dado.receta.afinidades.flatMap((a, i) => [i ? " o " : "", sello(a)])),
      h("div", { clase: "hu-molde-hueco", estilo: `--lleno:${lleno}` }, h("span", { clase: "hu-molde-metal" }), cv),
      h("p", { clase: "hu-molde-cuenta" }, h("b", {}, String(p)), ` / ${meta} puntos`),
    );
  };

  const pintarCrisol = () => {
    crisol.replaceChildren(h("h3", {}, "En el crisol"));
    if (!elegidas.length) { crisol.append(h("p", { clase: "hu-vacio" }, "Elige cartas de abajo. Cada copia suma según su rareza.")); return; }
    const fila = h("div", { clase: "hu-crisol-fila" });
    for (const id of elegidas) {
      const c = e.cartas.find((x) => x.ejemplar === id)!;
      const ficha = h("button", { type: "button", clase: `hu-crisol-carta r-${c.rareza}`, title: "Quitar del crisol" }, h("span", { clase: "hu-mini-carta" }), h("i", {}, `+${c.puntos}`));
      (ficha.firstChild as HTMLElement).innerHTML = cartaHTML(c.carta);
      ficha.addEventListener("click", () => { elegidas = elegidas.filter((x) => x !== id); sonido.tocar("clic"); pintar(); });
      fila.append(ficha);
    }
    crisol.append(fila);
  };

  const pintarMontones = () => {
    montones.replaceChildren();
    if (!dado) return;
    const lista = validas(dado);
    if (!lista.length) {
      montones.append(h("p", { clase: "hu-vacio" }, `No tienes copias libres de ${dado.receta.afinidades.map((a) => AFINIDAD_NOMBRE[a]).join(" ni de ")}. Las que están apostadas o en un intercambio no cuentan.`));
      return;
    }
    const grupos = new Map<string, CartaLibre[]>();
    for (const c of lista) grupos.set(c.carta, [...(grupos.get(c.carta) ?? []), c]);
    const orden = [...grupos.entries()].sort((a, b) => a[1][0].puntos - b[1][0].puntos || nombreCarta(a[0]).localeCompare(nombreCarta(b[0])));
    for (const [id, copias] of orden) {
      const usadas = copias.filter((c) => elegidas.includes(c.ejemplar)).length;
      const libres = copias.length - usadas;
      const m = h("button", { type: "button", clase: `hu-monton r-${copias[0].rareza} ${libres ? "" : "agotado"}`, disabled: !libres,
        title: `${nombreCarta(id)} · ${NOMBRE_RAREZA[copias[0].rareza]} · ${copias[0].puntos} ${copias[0].puntos === 1 ? "punto" : "puntos"}` },
        h("span", { clase: "hu-mini-carta" }),
        h("span", { clase: "hu-monton-pie" }, h("b", {}, `+${copias[0].puntos}`), h("small", {}, `${libres} de ${copias.length}`)));
      (m.firstChild as HTMLElement).innerHTML = cartaHTML(id);
      m.addEventListener("click", () => {
        const libre = copias.find((c) => !elegidas.includes(c.ejemplar));
        if (!libre) return;
        elegidas.push(libre.ejemplar);
        sonido.tocar("funde");
        pintar();
      });
      m.addEventListener("pointerenter", () => sonido.tocar("hover"));
      montones.append(m);
    }
  };

  const pintarAccion = () => {
    accion.replaceChildren();
    if (!dado) return;
    const p = puntos(), meta = dado.receta.puntos;
    const minimo = Math.min(...elegidas.map((id) => e.cartas.find((c) => c.ejemplar === id)?.puntos ?? 99));
    let motivo = "";
    if (p < meta) motivo = `Faltan ${meta - p} ${meta - p === 1 ? "punto" : "puntos"}.`;
    else if (elegidas.length && p - minimo >= meta) motivo = "Sobran cartas: con una menos ya llegas. Quita alguna para no gastarla.";
    const b = boton(h("span", { clase: "hu-btn-txt" }, h("i", { clase: "hu-martillo" }), "Forjar"), () => forjar(), "hu-btn-grande hu-btn-forjar");
    b.disabled = !!motivo || !elegidas.length;
    accion.append(...[h("p", { clase: `hu-fragua-motivo ${motivo ? "" : "listo"}` }, motivo || "El molde está lleno. Las cartas se funden y vuelven a la reserva del mercado."), b,
      elegidas.length ? boton("Vaciar el crisol", () => { elegidas = []; pintar(); }, "hu-btn-plano") : null].filter((x) => !!x) as HTMLElement[]);
  };

  const forjar = async () => {
    if (!dado) return;
    const d = dado;
    const lista = h("ul", { clase: "hu-lista-sacrificio" });
    for (const id of elegidas) {
      const c = e.cartas.find((x) => x.ejemplar === id)!;
      lista.append(h("li", {}, nombreCarta(c.carta), h("small", {}, ` · ${NOMBRE_RAREZA[c.rareza]} · copia ${c.numero}`)));
    }
    const ok = await s.confirmar(`¿Forjar el ${d.nombre}?`, h("div", {}, h("p", {}, `Se funden ${elegidas.length} ${elegidas.length === 1 ? "copia" : "copias"} y no vuelven a tu colección:`), lista,
      h("p", { clase: "hu-nota" }, "El dado queda tuyo para siempre y no se gasta al usarlo.")), "Forjar", true);
    if (!ok) return;
    try {
      await api.fabricar(d.id, elegidas);
    } catch (err) { await s.fallo(err); return; }
    await celebrar(s, d);
    await s.refrescar();
    void s.ir("coleccion", { dado: d.id });
  };

  const pintar = () => { pintarEstante(); pintarMolde(); pintarCrisol(); pintarMontones(); pintarAccion(); };
  pintar();

  s.ui.append(h("section", { clase: "hu-panel hu-panel-fragua" },
    h("header", { clase: "hu-panel-cab" }, h("h1", { clase: "hu-titulo" }, "La fragua"),
      h("p", {}, "Común 1 punto · Infrecuente 2 · Rara 4. Las legendarias y limitadas no se funden."), volver(s)),
    h("div", { clase: "hu-fragua" },
      h("aside", { clase: "hu-fragua-estante" }, h("h3", {}, "Moldes"), estante),
      h("div", { clase: "hu-fragua-centro hu-pergamino" }, molde, crisol, accion),
      h("div", { clase: "hu-fragua-cartas" }, h("h3", {}, "Tus cartas libres"), montones)),
    dado ? h("details", { clase: "hu-fragua-caras" }, h("summary", {}, "Ver las caras de este dado"), tablaCaras(s, dado)) : null));
  void bloqueo;
  return { desmontar() { /* nada */ }, tecla(ev) { if (ev.key === "Escape") { void s.ir("campamento"); return true; } return false; } };
}

/** El martillo cae tres veces y sale el dado */
async function celebrar(s: Shell, d: DadoDef): Promise<void> {
  const cv = dadoCanvas(d, d.caras, 8);
  const capa = h("div", { clase: "hu-forja-anim" }, h("div", { clase: "hu-yunque-grande" }, h("span", { clase: "hu-chispas" }), cv), h("p", { clase: "hu-titulo" }, d.nombre), h("small", {}, "Forjado. Ya es tuyo."));
  s.raiz.append(capa);
  for (let i = 0; i < 3; i++) {
    await esperar(380);
    sonido.tocar("fragua");
    capa.classList.remove("golpe"); void capa.offsetWidth; capa.classList.add("golpe");
  }
  await esperar(500);
  sonido.tocar("victoria");
  capa.classList.add("listo");
  await esperar(1600);
  capa.classList.add("fuera");
  await esperar(300);
  capa.remove();
}
