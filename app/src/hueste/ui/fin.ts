/* El final de la expedición (victoria o derrota) y la crónica (progreso, bestiario y últimas expediciones). */
import { h, boton, esperar, type Shell, type Pantalla } from "../shell.ts";
import { sonido } from "../audio.ts";
import { api } from "../api.ts";
import { figura } from "../arte.ts";
import { dadoObjeto } from "./piezas.ts";
import { volver } from "./coleccion.ts";
import type { Expedicion } from "../tipos.ts";

const ROMANO = ["I", "II", "III", "IV", "V"];

export function pantallaFin(s: Shell, datos?: unknown): Pantalla {
  const e = datos as Expedicion | undefined;
  if (!e) { void s.ir("campamento"); return { desmontar() { /* nada */ } }; }
  const gana = e.estado === "victoria";
  const z = s.estado!.catalogo.zonas.find((x) => x.id === e.zona)!;
  const p = e.premio ?? {};
  sonido.tocar(gana ? "victoria" : "derrota");
  const lineas = h("ol", { clase: "hu-cronica-lineas" });
  for (const x of e.historial) {
    lineas.append(h("li", { clase: x.gana ? "gana" : "pierde" }, h("b", {}, `Paso ${x.nodo}`),
      ` ${x.tipo === "jefe" ? "Jefe" : x.tipo === "elite" ? "Élite" : "Escaramuza"} · ${x.gana ? "victoria" : "derrota"} en ${x.rondas} ${x.rondas === 1 ? "ronda" : "rondas"} · ${x.derrotados} enemigos caídos, ${x.bajas} bajas`));
  }
  const premios = h("div", { clase: "hu-premios" });
  const add = (titulo: string, cuerpo: Node | string, clase = "") => premios.append(h("div", { clase: `hu-premio ${clase}` }, h("small", {}, titulo), typeof cuerpo === "string" ? h("b", {}, cuerpo) : cuerpo));
  if (gana) {
    add("Muescas", h("span", {}, ...e.dados.map((id) => dadoObjeto(s.dado(id), s.dado(id).caras, { escala: 2 }))), "muescas");
    if (p.grado_abierto && p.grado_abierto > e.grado) add("Grado abierto", `${z.nombre} · grado ${ROMANO[p.grado_abierto - 1]}`);
    if (p.zona_abierta) add("Nuevo destino", s.estado!.catalogo.zonas.find((x) => x.id === p.zona_abierta)?.nombre ?? "");
    if (p.dado_desbloqueado) { const d = s.dado(p.dado_desbloqueado); add("Dado nuevo en la fragua", h("span", {}, dadoObjeto(d, d.caras, { escala: 2 }), h("b", {}, d.nombre)), "dado"); }
    if (p.carta?.resultado === "carta") add("Carta de Triunfos", `${p.carta.nombre ?? p.carta.carta}${p.carta.numero ? ` · copia ${p.carta.numero}` : ""}`, "carta");
    else if (p.carta) add("Carta de Triunfos", p.carta.motivo === "tope-diario" ? "Hoy ya ganaste las cartas del día." : "No quedaba ninguna carta que darte.", "apagado");
  }
  const jefe = s.unidad(z.jefe);
  s.ui.append(h("section", { clase: `hu-fin ${gana ? "gana" : "pierde"}` },
    h("div", { clase: "hu-fin-cartel hu-pergamino" },
      h("div", { clase: "hu-fin-jefe" }, figura(z.jefe, 2, true, !gana)),
      h("h1", { clase: "hu-titulo" }, gana ? `${jefe.nombre} ha caído` : "La hueste vuelve a casa"),
      h("p", {}, gana ? `${z.nombre}, grado ${ROMANO[e.grado - 1]}.` : `Llegaste al paso ${Math.min(e.nodo + 1, 10)} de ${z.nombre}.`),
      premios,
      h("details", { clase: "hu-fin-detalle", open: true }, h("summary", {}, "La crónica de la expedición"), lineas),
      boton(h("span", { clase: "hu-btn-txt" }, h("kbd", {}, "Intro"), "Volver al campamento"), async () => { await s.refrescar(); await s.ir("campamento"); }, "hu-btn-grande"))));
  return { desmontar() { /* nada */ }, tecla(ev) { if (ev.key === "Enter" || ev.key === "Escape") { void s.refrescar().then(() => s.ir("campamento")); return true; } return false; } };
}

export function pantallaCronica(s: Shell): Pantalla {
  const e = s.estado!;
  const zonas = h("div", { clase: "hu-cronica-zonas" });
  for (const z of e.catalogo.zonas) {
    const pz = e.progreso.zonas[z.id] ?? {};
    const marcas = h("span", { clase: "hu-grados-hechos" });
    for (let g = 1; g <= 5; g++) marcas.append(h("i", { clase: (pz.vencido ?? 0) >= g ? "hecho" : (pz.grado ?? 1) >= g ? "abierto" : "" , title: `Grado ${ROMANO[g - 1]}` }, ROMANO[g - 1]));
    zonas.append(h("div", { clase: "hu-cronica-zona" }, figura(z.jefe, 1, true, !pz.victorias), h("b", {}, z.nombre), marcas, h("small", {}, pz.victorias ? `${pz.victorias} ${pz.victorias === 1 ? "victoria" : "victorias"}` : "Sin vencer")));
  }
  const bestiario = h("div", { clase: "hu-bestiario" });
  const enemigos = Object.entries(e.catalogo.unidades).filter(([, d]) => d.zona && d.rango !== "invocada" || d.rango === "jefe");
  let vistos = 0;
  for (const [id, d] of enemigos) {
    const n = e.progreso.bestiario[id] ?? 0;
    if (n) vistos++;
    bestiario.append(h("div", { clase: `hu-bestia ${n ? "" : "oculta"}`, title: n ? `${d.nombre} · ${d.atq}/${d.vida} · ${d.texto} · visto ${n} ${n === 1 ? "vez" : "veces"}` : "Todavía no lo has visto" },
      figura(id, 1, true, !n), h("small", {}, n ? d.nombre : "???")));
  }
  const ultimas = h("ol", { clase: "hu-cronica-lineas" }, h("li", {}, "Leyendo la crónica…"));
  void api.cronica(10).then(async (lista) => {
    await esperar(0);
    ultimas.replaceChildren();
    const xs = lista as Expedicion[];
    if (!xs.length) ultimas.append(h("li", { clase: "hu-vacio" }, "Todavía no hay expediciones que contar."));
    for (const x of xs) {
      const z = e.catalogo.zonas.find((q) => q.id === x.zona);
      ultimas.append(h("li", { clase: x.estado === "victoria" ? "gana" : "pierde" }, h("b", {}, `${z?.nombre ?? x.zona} · ${ROMANO[x.grado - 1]}`),
        ` ${x.estado === "victoria" ? "victoria" : x.estado === "abandonada" ? "abandonada" : "derrota"} · paso ${Math.min(x.nodo + (x.estado === "victoria" ? 0 : 1), 10)} · ${x.dados.map((d) => s.dado(d)?.nombre.replace(/^Dado (de la|del|de) /, "")).join(", ")}`));
    }
  }).catch(() => ultimas.replaceChildren(h("li", { clase: "hu-vacio" }, "No se pudo leer la crónica.")));
  s.ui.append(h("section", { clase: "hu-panel hu-panel-cronica" },
    h("header", { clase: "hu-panel-cab" }, h("h1", { clase: "hu-titulo" }, "La crónica"), h("p", {}, `${e.progreso.expediciones} expediciones · ${e.progreso.victorias} jefes vencidos · ${vistos} de ${enemigos.length} criaturas vistas`), volver(s)),
    h("div", { clase: "hu-cronica" },
      h("div", { clase: "hu-pergamino" }, h("h3", {}, "Destinos"), zonas, h("h3", {}, "Últimas expediciones"), ultimas),
      h("div", { clase: "hu-pergamino" }, h("h3", {}, "Bestiario de la hueste"), bestiario))));
  return { desmontar() { /* nada */ }, tecla(ev) { if (ev.key === "Escape") { void s.ir("campamento"); return true; } return false; } };
}
