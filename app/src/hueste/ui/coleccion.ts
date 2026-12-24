/* La mesa de los dados: la colección. A la izquierda, el tapete con los dados como objetos; a la derecha, el pergamino del dado elegido. */
import { h, boton, type Shell, type Pantalla } from "../shell.ts";
import { sonido } from "../audio.ts";
import { figura } from "../arte.ts";
import { dadoObjeto, tablaCaras, sello } from "./piezas.ts";
import type { DadoDef } from "../tipos.ts";

export function volver(s: Shell, texto = "Volver al campamento"): HTMLButtonElement {
  return boton(h("span", { clase: "hu-btn-txt" }, h("kbd", {}, "Esc"), texto), () => s.ir("campamento"), "hu-btn-volver");
}

export function bloqueo(s: Shell, d: DadoDef): string | null {
  if (s.tiene(d.id)) return null;
  if (d.requiere && !(s.estado!.progreso.zonas[d.requiere]?.victorias)) {
    const z = s.estado!.catalogo.zonas.find((z) => z.id === d.requiere)!;
    return `Vence a ${s.unidad(z.jefe).nombre} en ${z.nombre} para conocerlo.`;
  }
  return `Se forja en la fragua con ${d.receta.puntos} puntos de cartas.`;
}

export function pantallaColeccion(s: Shell, datos?: unknown): Pantalla {
  const e = s.estado!;
  let elegido = (datos as { dado?: string } | undefined)?.dado ?? e.coleccion[0]?.dado ?? e.catalogo.dados[0].id;
  const tapete = h("div", { clase: "hu-tapete" });
  const hoja = h("article", { clase: "hu-pergamino hu-detalle" });

  const pintarTapete = () => {
    tapete.replaceChildren();
    for (const d of e.catalogo.dados) {
      const tengo = s.tiene(d.id);
      const col = e.coleccion.find((c) => c.dado === d.id);
      const obj = dadoObjeto(d, d.caras, { apagado: !tengo, escala: 3, muescas: col?.victorias, seleccionado: d.id === elegido });
      const casilla = h("button", { type: "button", clase: `hu-casilla-dado ${d.id === elegido ? "sel" : ""} ${tengo ? "" : "bloqueado"}`, "aria-label": d.nombre },
        obj, h("span", { clase: "hu-casilla-nombre" }, tengo ? d.nombre : d.requiere && !e.progreso.zonas[d.requiere]?.victorias ? "???" : d.nombre),
        tengo ? null : h("span", { clase: "hu-candado", "aria-hidden": "true" }));
      casilla.addEventListener("click", () => { elegido = d.id; sonido.tocar("dadoCae"); pintar(); });
      casilla.addEventListener("pointerenter", () => sonido.tocar("hover"));
      tapete.append(casilla);
    }
  };

  const pintarHoja = () => {
    const d = s.dado(elegido);
    const tengo = s.tiene(d.id);
    const oculto = !tengo && !!d.requiere && !e.progreso.zonas[d.requiere]?.victorias;
    const col = e.coleccion.find((c) => c.dado === d.id);
    hoja.replaceChildren(...[
      h("header", { clase: "hu-detalle-cab" },
        h("div", {}, h("h2", { clase: "hu-titulo" }, oculto ? "Un dado sin nombre" : d.nombre),
          h("p", { clase: "hu-detalle-sub" }, sello(d.afinidad), ` d${d.caras} · ${d.material}`)),
        dadoObjeto(d, d.caras, { apagado: !tengo, escala: 4, muescas: col?.victorias })),
      h("p", { clase: "hu-detalle-identidad" }, oculto ? "Dicen que en el fondo de la expedición se encuentra algo de lo que se puede hacer un dado." : d.identidad),
      !tengo ? h("p", { clase: "hu-detalle-bloqueo" }, bloqueo(s, d)) : null,
      oculto ? caraSiluetas(s, d) : tablaCaras(s, d),
      tengo && col?.victorias ? h("p", { clase: "hu-detalle-muescas" }, `${col.victorias} ${col.victorias === 1 ? "muesca" : "muescas"}: jefes vencidos con este dado.`) : null,
      !tengo && !oculto ? boton("Forjarlo en la fragua", () => s.ir("fragua", { dado: d.id }), "hu-btn-grande") : null,
    ].filter((x) => !!x) as HTMLElement[]);
    hoja.classList.remove("entra"); void hoja.offsetWidth; hoja.classList.add("entra");
  };
  const pintar = () => { pintarTapete(); pintarHoja(); };
  pintar();

  s.ui.append(h("section", { clase: "hu-panel hu-panel-mesa" },
    h("header", { clase: "hu-panel-cab" }, h("h1", { clase: "hu-titulo" }, "La mesa de los dados"),
      h("p", {}, `${e.coleccion.length} de ${e.catalogo.dados.length}. Pasa el ratón para girarlos; elige uno para leer sus caras.`), volver(s)),
    h("div", { clase: "hu-mesa" }, tapete, hoja)));
  return {
    desmontar() { /* nada */ },
    tecla(ev) {
      if (ev.key === "Escape") { void s.ir("campamento"); return true; }
      if (ev.key === "ArrowRight" || ev.key === "ArrowLeft") {
        const lista = e.catalogo.dados;
        const i = lista.findIndex((d) => d.id === elegido);
        elegido = lista[(i + (ev.key === "ArrowRight" ? 1 : lista.length - 1)) % lista.length].id;
        sonido.tocar("dadoCae"); pintar(); return true;
      }
      return false;
    },
  };
}

function caraSiluetas(_s: Shell, d: DadoDef): HTMLElement {
  const t = h("ol", { clase: "hu-caras oculto" });
  d.resultados.forEach((r, i) => {
    const cuerpo = h("span", { clase: "hu-cara-cuerpo" });
    for (const x of r) cuerpo.append(h("span", { clase: "hu-ficha compacta" }, h("span", { clase: "hu-ficha-fig" }, figura(x.u, 1, false, true)), h("span", { clase: "hu-ficha-nombre" }, x.n > 1 ? `${x.n}× ???` : "???")));
    t.append(h("li", { clase: "hu-cara" }, h("span", { clase: "hu-cara-num" }, String(i + 1)), cuerpo));
  });
  return t;
}
