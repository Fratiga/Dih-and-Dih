/* Piezas de interfaz que se repiten: un dado como objeto, la tabla de sus caras, la ficha de una unidad y los rasgos. */
import { h } from "../shell.ts";
import type { Shell } from "../shell.ts";
import { dadoCanvas, figura, AFINIDAD_COLOR, AFINIDAD_NOMBRE } from "../arte.ts";
import type { DadoDef, UnidadDef } from "../tipos.ts";

export const RASGO: Record<string, (v: number | string) => string> = {
  provocar: () => "Provocar", vuela: () => "Vuela", duro: () => "Duro", barrera: () => "Barrera", regen: (v) => `Regenera ${v}`,
  veneno: (v) => `Veneno ${v}`, renace: () => "Renace", arrollar: () => "Arrollar", doble: () => "Doble golpe", sanador: (v) => `Cura ${v}`,
  escurridizo: () => "Escurridizo", asesino: () => "Asesino", cazador: () => "Remata heridos", manada: () => "Manada", absorber: () => "Absorbe",
  espinas: () => "Espinas", vampiro: () => "Vampiro", petrifica: () => "Mirada", devora: () => "Devora", tesoro: () => "Tesoro",
  al_entrar_dano: () => "Aliento", al_entrar_todos: () => "Nube", al_entrar_aturdir: () => "Hechiza", al_entrar_reserva: () => "Roba",
  al_entrar_cura_todos: () => "Purifica", al_entrar_cura_max: () => "Cuerno", al_entrar_vuela: () => "Alas", al_entrar_crea: () => "Taller",
  al_morir_crea: () => "Deja restos", al_morir_aturde: () => "Trampa", aura_carne: () => "Aura de Carne", aura_automata: () => "Jefe de taller",
  aura_frente: () => "Augurio", contra_tierra: () => "Cazador del cielo", jefe: () => "Jefe",
};
const OCULTOS = new Set(["crea_n"]);

export function rasgos(d: UnidadDef): HTMLElement {
  const f = h("span", { clase: "hu-rasgos" });
  for (const [k, v] of Object.entries(d.rasgos)) {
    if (OCULTOS.has(k) || !RASGO[k]) continue;
    f.append(h("i", { clase: `hu-rasgo r-${k}` }, RASGO[k](v)));
  }
  return f;
}

export function stats(atq: number, vida: number): HTMLElement {
  return h("span", { clase: "hu-stats" }, h("b", { clase: "atq", title: "Ataque" }, String(atq)), h("b", { clase: "vida", title: "Vida" }, String(vida)));
}

/** Ficha de una unidad (figura + nombre + números + rasgos). mas: suma de tallas. */
export function fichaUnidad(s: Shell, u: string, n = 1, mas?: { atq?: number; vida?: number }, compacta = false): HTMLElement {
  const d = s.unidad(u);
  if (!d) return h("span", {}, u);
  const fig = figura(u, compacta ? 1 : 2);
  return h("div", { clase: `hu-ficha ${compacta ? "compacta" : ""}`, title: d.texto },
    h("span", { clase: "hu-ficha-fig" }, fig),
    h("span", { clase: "hu-ficha-cuerpo" },
      h("span", { clase: "hu-ficha-nombre" }, n > 1 ? h("em", {}, `${n}×`) : null, d.nombre),
      stats(d.atq + (mas?.atq ?? 0), d.vida + (mas?.vida ?? 0)),
      compacta ? null : rasgos(d)));
}

/** Un dado como objeto físico. valor: la cara que muestra. */
export function dadoObjeto(d: DadoDef, valor: number, opciones: { apagado?: boolean; escala?: number; muescas?: number; seleccionado?: boolean } = {}): HTMLElement {
  const cv = dadoCanvas(d, valor, opciones.escala ?? 3, opciones.apagado);
  const el = h("div", { clase: `hu-dado ${opciones.apagado ? "apagado" : ""} ${opciones.seleccionado ? "sel" : ""}`, "data-dado": d.id, estilo: `--af:${AFINIDAD_COLOR[d.afinidad]}` },
    h("span", { clase: "hu-dado-sombra" }), cv,
    h("span", { clase: "hu-dado-tipo" }, `d${d.caras}`));
  if (opciones.muescas) {
    const m = h("span", { clase: "hu-muescas", title: `${opciones.muescas} jefes vencidos con este dado` });
    for (let i = 0; i < Math.min(opciones.muescas, 10); i++) m.append(h("i"));
    el.append(m);
  }
  // al pasar el ratón el dado «rueda» a otra cara, como si lo giraras en la mano
  let giro = 0;
  el.addEventListener("pointerenter", () => {
    if (opciones.apagado) return;
    giro = (giro + 1) % 4;
    const otro = dadoCanvas(d, 1 + ((valor + giro * 2) % d.caras), opciones.escala ?? 3, false, 0);
    cv.getContext("2d")!.clearRect(0, 0, cv.width, cv.height);
    cv.getContext("2d")!.drawImage(otro, 0, 0);
  });
  el.addEventListener("pointerleave", () => {
    if (opciones.apagado) return;
    const base = dadoCanvas(d, valor, opciones.escala ?? 3, false);
    cv.getContext("2d")!.clearRect(0, 0, cv.width, cv.height);
    cv.getContext("2d")!.drawImage(base, 0, 0);
  });
  return el;
}

/** Tabla de caras de un dado: una fila por cara con lo que sale. tallas: las de la expedición. */
export function tablaCaras(s: Shell, d: DadoDef, tallas?: Record<string, { copia?: number; atq?: number; vida?: number }>, alElegir?: (cara: number) => void, marcada?: number): HTMLElement {
  const t = h("ol", { clase: "hu-caras" });
  d.resultados.forEach((_, i) => {
    const ta = tallas?.[String(i)];
    const fuente = ta?.copia ?? i;
    const fila = h("li", { clase: `hu-cara ${ta ? "tallada" : ""} ${marcada === i ? "marcada" : ""} ${alElegir ? "elegible" : ""}` },
      h("span", { clase: "hu-cara-num" }, String(i + 1)));
    const cuerpo = h("span", { clase: "hu-cara-cuerpo" });
    for (const r of d.resultados[fuente]) cuerpo.append(fichaUnidad(s, r.u, r.n, ta, true));
    fila.append(cuerpo);
    if (ta) fila.append(h("span", { clase: "hu-cara-talla", title: "Tallada en esta expedición" },
      ta.copia !== undefined ? `copia de la ${ta.copia + 1}` : "", ta.atq ? ` +${ta.atq} atq` : "", ta.vida ? ` +${ta.vida} vida` : ""));
    if (alElegir) fila.addEventListener("click", () => alElegir(i));
    t.append(fila);
  });
  return t;
}

export function sello(afinidad: string): HTMLElement {
  return h("span", { clase: "hu-sello-af", estilo: `--af:${AFINIDAD_COLOR[afinidad] ?? "#c8a25c"}` }, AFINIDAD_NOMBRE[afinidad] ?? afinidad);
}
