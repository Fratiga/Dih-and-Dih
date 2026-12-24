/* La ruta de la expedición: un mapa de pergamino con los diez pasos. Abajo lo ya recorrido, arriba el jefe.
   En el paso actual se elige camino (combate, élite u hoguera). Al pasar por un camino se ven sus enemigos. */
import { h, boton, type Shell, type Pantalla } from "../shell.ts";
import { sonido } from "../audio.ts";
import { api } from "../api.ts";
import { figura } from "../arte.ts";
import { dadoObjeto } from "./piezas.ts";
import type { Nodo } from "../tipos.ts";
import { CONDICION } from "./batalla.ts";

const ICONO: Record<string, string> = { combate: "espadas", elite: "calavera", hoguera: "hoguera", jefe: "corona", misterio: "misterio" };
const NOMBRE: Record<string, string> = { combate: "Escaramuza", elite: "Élite", hoguera: "Hoguera", jefe: "Jefe", misterio: "Misterio" };
const DICE: Record<string, string> = {
  combate: "Un encuentro. Si ganas, eliges botín.",
  elite: "Más duro. El botín ofrece reliquias.",
  hoguera: "Descanso: recupera un estandarte o talla un dado.",
  jefe: "El final. Si pierdes aquí, se acaba la expedición.",
  misterio: "No se sabe qué hay. Puede ser un buhonero, un tallador, un santuario o los restos de una batalla.",
};

export function hud(s: Shell): HTMLElement {
  const e = s.exp!;
  const ban = h("span", { clase: "hu-banderas", title: "Estandartes: cada derrota cuesta uno" });
  for (let i = 0; i < e.max_banderas; i++) ban.append(h("i", { clase: i < e.banderas ? "" : "perdida" }));
  const rel = h("span", { clase: "hu-reliquias" });
  for (const id of e.reliquias) {
    const r = s.estado!.catalogo.reliquias.find((x) => x.id === id);
    if (r) rel.append(h("i", { clase: `hu-reliquia rl-${id}`, title: `${r.nombre}: ${r.texto}` }));
  }
  const dados = h("span", { clase: "hu-hud-dados" });
  e.dados.forEach((id) => {
    const d = s.dado(id);
    const tallas = Object.keys(e.tallas[id] ?? {}).length;
    const o = dadoObjeto(d, d.caras, { escala: 1 });
    o.title = `${d.nombre}${tallas ? ` · ${tallas} ${tallas === 1 ? "cara tallada" : "caras talladas"}` : ""}`;
    if (tallas) o.append(h("b", { clase: "hu-talla-marca" }, String(tallas)));
    dados.append(o);
  });
  const z = s.estado!.catalogo.zonas.find((x) => x.id === e.zona)!;
  return h("header", { clase: "hu-hud" },
    h("span", { clase: "hu-hud-zona" }, h("b", {}, z.nombre), h("small", {}, ` · grado ${["I", "II", "III", "IV", "V"][e.grado - 1]} · paso ${Math.min(e.nodo + 1, 10)} de 10`)),
    ban, dados, rel);
}

export function pantallaRuta(s: Shell): Pantalla {
  const e = s.exp;
  if (!e) { void s.ir("campamento"); return { desmontar() { /* nada */ } }; }
  const mapa = h("ol", { clase: "hu-ruta" });
  const ficha = h("aside", { clase: "hu-pergamino hu-ruta-ficha" });
  let elegido = 0;

  const verNodo = (n: Nodo, actual: boolean, idx: number) => {
    ficha.replaceChildren(...[
      h("h3", { clase: "hu-titulo" }, NOMBRE[n.tipo]),
      h("p", {}, DICE[n.tipo]),
      n.condicion ? h("p", { clase: `hu-condicion c-${n.condicion}` }, h("i", { clase: `hu-icono-cond ic-${n.condicion}` }), CONDICION[n.condicion]) : null].filter((x) => !!x) as HTMLElement[]);
    if (n.enemigos.length) {
      const fila = h("div", { clase: "hu-ruta-enemigos" });
      const cuenta = new Map<string, number>();
      for (const x of n.enemigos) cuenta.set(x.u, (cuenta.get(x.u) ?? 0) + 1);
      for (const [u, c] of cuenta) {
        const d = s.unidad(u);
        fila.append(h("span", { clase: "hu-ruta-enemigo", title: `${d.nombre} · ${d.atq}/${d.vida} · ${d.texto}` }, figura(u, d.rango === "jefe" ? 1 : 2, true), c > 1 ? h("b", {}, `×${c}`) : null));
      }
      ficha.append(h("p", { clase: "hu-nota" }, `${n.enemigos.length} ${n.enemigos.length === 1 ? "enemigo" : "enemigos"}`), fila);
    }
    if (actual) ficha.append(boton(h("span", { clase: "hu-btn-txt" }, h("kbd", {}, "Intro"), n.tipo === "hoguera" ? "Acampar" : n.tipo === "jefe" ? "Enfrentar al jefe" : "Ir por aquí"), () => ir(idx), "hu-btn-grande"));
  };

  let yendo = false;
  const ir = async (opcion: number) => {
    if (yendo) return;
    yendo = true;
    try {
      sonido.tocar("paso");
      const ex = await api.ir(e, opcion);
      s.ponerExp(ex);
      await s.ir("batalla");
    } catch (err) { yendo = false; await s.fallo(err); }
  };

  // de arriba (jefe) a abajo (paso 1)
  for (let paso = e.ruta.length - 1; paso >= 0; paso--) {
    const opciones = e.ruta[paso];
    const estado = paso < e.nodo ? "hecho" : paso === e.nodo ? "actual" : "futuro";
    const hist = e.historial.find((x) => x.nodo === paso + 1);
    const fila = h("li", { clase: `hu-ruta-paso ${estado}`, "data-paso": paso + 1 }, h("span", { clase: "hu-ruta-num" }, String(paso + 1)));
    opciones.forEach((n, i) => {
      const b = h("button", { type: "button", clase: `hu-nodo n-${n.tipo} ${estado}`, disabled: estado !== "actual" && estado !== "futuro" && !hist },
        h("i", { clase: `hu-icono ic-${ICONO[n.tipo]}` }), h("span", {}, NOMBRE[n.tipo]),
        n.condicion ? h("i", { clase: `hu-icono-cond mini ic-${n.condicion}`, title: CONDICION[n.condicion] }) : null);
      if (estado === "hecho" && hist) {
        // se marca el camino que se tomó (el que coincide con el tipo del historial)
        if ((hist as { opcion?: number }).opcion === undefined ? hist.tipo === n.tipo : (hist as { opcion?: number }).opcion === i) b.classList.add(hist.gana ? "ganado" : "perdido");
      }
      b.addEventListener("pointerenter", () => { sonido.tocar("hover"); verNodo(n, estado === "actual", i); if (estado === "actual") { elegido = i; marcar(); } });
      b.addEventListener("click", () => { if (estado === "actual") void ir(i); else verNodo(n, false, i); });
      fila.append(b);
    });
    mapa.append(fila);
  }
  const marcar = () => mapa.querySelectorAll(".hu-ruta-paso.actual .hu-nodo").forEach((b, i) => b.classList.toggle("foco", i === elegido));

  s.ui.append(hud(s), h("section", { clase: "hu-ruta-vista" },
    h("div", { clase: "hu-ruta-mapa hu-pergamino" }, mapa),
    ficha,
    boton("Abandonar", async () => {
      if (!(await s.confirmar("¿Abandonar la expedición?", "Volverás al campamento sin botín. Lo que llevas tallado y las reliquias se pierden.", "Abandonar", true))) return;
      try { await api.abandonar(e); await s.refrescar(); await s.ir("campamento"); } catch (err) { await s.fallo(err); }
    }, "hu-btn-plano hu-btn-abandonar"),
    boton(h("span", { clase: "hu-btn-txt" }, h("kbd", {}, "Esc"), "Campamento"), () => s.ir("campamento"), "hu-btn-volver hu-btn-volver-ruta")));
  const actual = e.ruta[e.nodo];
  if (actual) verNodo(actual[0], true, 0);
  marcar();
  // el paso actual, a la vista
  requestAnimationFrame(() => mapa.querySelector(".hu-ruta-paso.actual")?.scrollIntoView({ block: "center" }));
  return {
    desmontar() { /* nada */ },
    tecla(ev) {
      if (ev.key === "Escape") { void s.ir("campamento"); return true; }
      if (!actual) return false;
      if (ev.key === "ArrowLeft" || ev.key === "ArrowRight") {
        elegido = (elegido + (ev.key === "ArrowRight" ? 1 : actual.length - 1)) % actual.length;
        verNodo(actual[elegido], true, elegido); marcar(); sonido.tocar("hover"); return true;
      }
      if (ev.key === "Enter") { void ir(elegido); return true; }
      return false;
    },
  };
}
