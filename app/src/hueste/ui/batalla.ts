/* El encuentro: lanzar los dados, ver la hueste desplegada, relanzar si hace falta, el combate (que reproduce lo que resolvió
   el servidor), el resultado y el botín. La hoguera también pasa por aquí. */
import { h, boton, esperar, type Shell, type Pantalla } from "../shell.ts";
import { sonido } from "../audio.ts";
import { api } from "../api.ts";
import { figura } from "../arte.ts";
import { fichaUnidad, tablaCaras, dadoObjeto, stats, rasgos } from "./piezas.ts";
import { hud } from "./ruta.ts";
import type { Batalla } from "../escenas/Batalla.ts";
import type { Combate, Evento, Opcion } from "../tipos.ts";

const HABILIDAD: Record<string, string> = {
  aliento: "¡Aliento!", nube: "Nube tóxica", hechizo: "Hechizo", roba: "Roba de la reserva", "puñal": "Puñal", purifica: "Purifica", cuerno: "Cuerno sagrado",
  alas: "Da alas", taller: "¡Autómatas!", cura: "Cura", mirada: "Mirada de piedra", deja: "Deja restos", pare: "Pare un gusano", marea: "¡Marea!",
  podredumbre: "Aliento podrido", bomba: "¡Bomba de Nernib!",
};
const MOTIVO: Record<string, string> = {
  aplastante: "Aplastante: la línea enemiga no aguantó ni tres rondas.",
  linea_rota: "La hueste rompió la línea enemiga.",
  sin_unidades: "Tu hueste se quedó sin nadie en pie.",
  agotamiento: "El agotamiento acabó con los tuyos antes que con ellos.",
  tiempo: "Treinta rondas y nadie cedió: quien defiende se queda el campo.",
  mutua: "Cayeron todos a la vez. Sin vencedor, el campo es de quien lo defendía.",
};
const OPCION: Record<string, { nombre: string; texto: string; icono: string }> = {
  estandarte: { nombre: "Estandarte", texto: "Recuperas un estandarte.", icono: "estandarte" },
  filo: { nombre: "Piedra de afilar", texto: "Una cara de un dado da unidades con +1 de ataque.", icono: "piedra" },
  escudo: { nombre: "Remaches", texto: "Una cara de un dado da unidades con +2 de vida.", icono: "remaches" },
  copia: { nombre: "Cincel", texto: "Copia una cara de un dado sobre otra del mismo dado.", icono: "cincel" },
  reliquia: { nombre: "Reliquia", texto: "", icono: "reliquia" },
};

export function pantallaBatalla(s: Shell, datos?: unknown): Pantalla {
  const esc = s.escena<Batalla>("Batalla");
  const ex = s.exp;
  if (!esc || !ex) { void s.continuar(); return { desmontar() { /* nada */ } }; }
  let vivo = true;
  const capa = h("div", { clase: "hu-batalla" });
  const cabeza = hud(s);
  s.ui.append(cabeza, capa);
  let teclaActiva: ((e: KeyboardEvent) => boolean) | null = null;

  // la ficha de una unidad al pasar el ratón por ella en el campo
  const tip = h("div", { clase: "hu-tip-unidad", hidden: true });
  s.ui.append(tip);
  const alFicha = (k: number | null) => {
    if (k === null) { tip.hidden = true; return; }
    const f = esc.figuras.get(k);
    if (!f) return;
    const d = s.unidad(f.u);
    const p = esc.aPantalla(f.cont.x, f.cont.y - f.alto - 6);
    tip.replaceChildren(...[h("b", {}, f.nombre), stats(f.atq, f.vida), d ? rasgos(d) : null, d ? h("small", {}, d.texto) : null].filter((x): x is HTMLElement => !!x));
    tip.style.left = `${p.x}px`; tip.style.top = `${p.y}px`;
    tip.classList.toggle("enemigo", f.lado === 1);
    tip.hidden = false;
  };
  esc.events.on("ficha", alFicha);
  // la velocidad de cada unidad (para que las rápidas anden más deprisa por el campo)
  for (const [id, d] of Object.entries(s.estado!.catalogo.unidades)) esc.registry.set("vel_" + id, d.vel);

  const etiqueta = (k: number, texto: string, clase = "") => {
    const f = esc.figuras.get(k);
    if (!f) return;
    const p = esc.aPantalla(f.cont.x, f.cont.y - f.alto - 10);
    const el = h("div", { clase: `hu-cartel ${clase} ${f.lado === 1 ? "enemigo" : ""}`, estilo: `left:${p.x}px;top:${p.y}px` }, texto);
    s.ui.append(el);
    window.setTimeout(() => el.remove(), 1300 / Math.max(1, esc.velocidad * 0.7));
  };

  /* ---------------- despliegue ---------------- */
  const despliegue = async (relanzado: number | null = null) => {
    const e = s.exp!;
    const t = e.tirada!;
    capa.replaceChildren();
    if (relanzado === null) esc.limpiar();
    const cat = s.estado!.catalogo.unidades;
    await esc.lanzarDados(e.dados.map((id, i) => ({ def: s.dado(id), valor: (t.caras[i] ?? 0) + 1 })), relanzado);
    if (!vivo) return;
    // retirar a los de la hueste y volver a colocarlos con la tirada nueva
    for (const [k, f] of esc.figuras) if (f.lado === 0) { f.cont.destroy(); esc.figuras.delete(k); }
    const propios = esc.colocar(0, t.ejercito, cat, 1, "cae");
    if (relanzado === null) esc.colocar(1, e.actual!.enemigos, cat, 100, "anda");
    sonido.tocar("entra");
    await esperar(400);
    if (!vivo) return;
    pintarDespliegue(propios.filter((x) => x.reserva).map((x) => x.u));
  };

  const pintarDespliegue = (reserva: string[]) => {
    const e = s.exp!;
    const t = e.tirada!;
    const tipo = e.actual!.tipo;
    const enemigos = new Map<string, number>();
    for (const x of e.actual!.enemigos) enemigos.set(x.u, (enemigos.get(x.u) ?? 0) + 1);
    const lista = h("div", { clase: "hu-desp-enemigos" });
    for (const [u, n] of enemigos) lista.append(fichaUnidad(s, u, n, undefined, true));
    const dados = h("div", { clase: "hu-desp-dados" });
    e.dados.forEach((id, i) => {
      const d = s.dado(id);
      const cara = t.caras[i];
      const fuente = e.tallas[id]?.[String(cara)]?.copia ?? cara;
      const res = d.resultados[fuente].map((r) => `${r.n > 1 ? r.n + "× " : ""}${s.unidad(r.u)?.nombre ?? r.u}`).join(" y ");
      const b = boton(h("span", { clase: "hu-btn-txt" }, h("kbd", {}, String(i + 1)), "Relanzar"), async () => {
        try {
          const nuevo = await api.relanzar(s.exp!, i);
          s.ponerExp(nuevo);
          await despliegue(i);
        } catch (err) { await s.fallo(err); }
      }, "hu-btn-chico");
      b.disabled = t.relanzar <= 0;
      dados.append(h("div", { clase: `hu-desp-dado ${t.relanzado === i ? "nuevo" : ""} ${t.suerte?.includes(i + 1) ? "suerte" : ""}` },
        h("b", {}, `${d.nombre.replace(/^Dado (de la|del|de) /, "")} · ${cara + 1}`), h("small", {}, res), b));
    });
    capa.replaceChildren(
      h("div", { clase: "hu-desp-cab" }, h("h2", { clase: "hu-titulo" }, tipo === "jefe" ? s.unidad(e.actual!.enemigos[0].u).nombre : tipo === "elite" ? "Una élite cierra el paso" : "Escaramuza"),
        h("p", {}, t.relanzar > 0 ? `Te ${t.relanzar === 1 ? "queda 1 relanzamiento" : `quedan ${t.relanzar} relanzamientos`} en este encuentro.` : "Ya no quedan relanzamientos.")),
      h("div", { clase: "hu-desp-pie" },
        dados,
        reserva.length ? h("div", { clase: "hu-desp-reserva" }, h("small", {}, "En la reserva (entran cuando cae alguien)"), h("span", {}, ...reserva.map((u) => figura(u, 1)))) : null,
        h("div", { clase: "hu-desp-lado" }, h("small", {}, "Enfrente"), lista),
        boton(h("span", { clase: "hu-btn-txt" }, h("kbd", {}, "Intro"), "¡A la carga!"), () => combatir(), "hu-btn-grande hu-btn-carga")));
    teclaActiva = (ev) => {
      if (ev.key === "Enter") { void combatir(); return true; }
      const n = Number(ev.key);
      if (n >= 1 && n <= e.dados.length) { (dados.children[n - 1]?.querySelector("button") as HTMLButtonElement | null)?.click(); return true; }
      return false;
    };
  };

  /* ---------------- combate ---------------- */
  const combatir = async () => {
    teclaActiva = null;
    let r: Combate;
    try {
      const nuevo = await api.combatir(s.exp!);
      s.ponerExp(nuevo);
      r = nuevo.ultimo!;
      // si la expedición terminó, la guardamos para la pantalla final
      if (["victoria", "derrota"].includes(nuevo.estado)) (s as unknown as { ultimaExp: unknown }).ultimaExp = nuevo;
      (s as unknown as { expCombate: unknown }).expCombate = nuevo;
    } catch (err) { await s.fallo(err); return; }
    sonido.tocar("cuerno");
    const ronda = h("div", { clase: "hu-ronda" }, "Ronda 1");
    const registro = h("ol", { clase: "hu-registro" });
    const nombres = new Map<number, { n: string; lado: number }>();
    for (const u of r.unidades) nombres.set(u.k, { n: u.nombre, lado: u.lado });
    const vel = h("div", { clase: "hu-velocidad" });
    const pon = (v: number) => { esc.velocidad = v; vel.querySelectorAll("button").forEach((b) => b.classList.toggle("sel", Number(b.dataset.v) === v)); };
    for (const v of [1, 2, 4]) { const b = boton(`×${v}`, () => pon(v), "hu-btn-chico"); b.dataset.v = String(v); vel.append(b); }
    const pausa = boton(h("span", { clase: "hu-btn-txt" }, h("kbd", {}, "Espacio"), "Pausa"), () => { esc.pausa = !esc.pausa; pausa.classList.toggle("sel", esc.pausa); }, "hu-btn-chico");
    const saltar = boton(h("span", { clase: "hu-btn-txt" }, h("kbd", {}, "S"), "Saltar"), () => { esc.saltar = true; }, "hu-btn-chico");
    vel.append(pausa, saltar);
    pon(esc.velocidad > 1 ? esc.velocidad : 1);
    capa.replaceChildren(ronda, h("div", { clase: "hu-combate-pie" }, vel, registro));
    teclaActiva = (ev) => {
      if (ev.key === " ") { (pausa as HTMLButtonElement).click(); return true; }
      if (ev.key === "s" || ev.key === "S") { esc.saltar = true; return true; }
      if (["1", "2", "4"].includes(ev.key)) { pon(Number(ev.key)); return true; }
      return false;
    };
    const linea = (txt: string, clase = "") => {
      registro.append(h("li", { clase }, txt));
      while (registro.children.length > 40) registro.firstChild?.remove();
      registro.scrollTop = registro.scrollHeight;
    };
    const quien = (k: unknown) => nombres.get(Number(k))?.n ?? "???";
    const alEvento = (ev: Evento) => {
      switch (ev[0]) {
        case "R": ronda.textContent = `Ronda ${ev[1]}`; ronda.classList.remove("late"); void ronda.offsetWidth; ronda.classList.add("late"); break;
        case "E": nombres.set(Number(ev[1]), { n: String(ev[9]), lado: Number(ev[8]) }); linea(`Entra ${ev[9]}`, Number(ev[8]) === 0 ? "propio" : "ajeno"); break;
        case "A": linea(`${quien(ev[1])} → ${quien(ev[2])}${ev[4] === "barrera" ? " (barrera)" : ev[4] === "arrollar" ? " (arrolla)" : ev[4] === "doble" ? " (doble)" : ""}`, nombres.get(Number(ev[1]))?.lado === 0 ? "propio" : "ajeno"); break;
        case "M": linea(`Cae ${quien(ev[1])}`, "baja"); break;
        case "N": linea(`${quien(ev[1])} se levanta`, "cura"); etiqueta(Number(ev[1]), "¡Renace!", "bueno"); break;
        case "C": linea(`${quien(ev[1])} +${ev[2]}`, "cura"); break;
        case "D": if (ev[3] === "veneno") linea(`${quien(ev[1])} sufre el veneno`, "veneno"); else if (ev[3] === "agotamiento") linea(`Agotamiento: ${quien(ev[1])}`, "baja"); break;
        case "S": if (ev[2] === "pierde_turno") etiqueta(Number(ev[1]), "Pierde el turno", "malo"); else if (ev[2] === "barrera_rota") etiqueta(Number(ev[1]), "Barrera", "escudo"); break;
        case "H": if (HABILIDAD[String(ev[2])]) { if (Number(ev[1]) > 0) etiqueta(Number(ev[1]), HABILIDAD[String(ev[2])], "habilidad"); linea(`${Number(ev[1]) > 0 ? quien(ev[1]) + ": " : ""}${HABILIDAD[String(ev[2])]}`, "habilidad"); } break;
        case "X": linea(`${quien(ev[1])} sale de la reserva enemiga`, "habilidad"); break;
      }
    };
    await esc.reproducir(r.unidades, r.eventos, alEvento, r.todas);
    if (!vivo) return;
    await esperar(500);
    resultado(r);
  };

  /* ---------------- resultado ---------------- */
  const resultado = (r: Combate) => {
    teclaActiva = null;
    const e = s.exp;
    const final = (s as unknown as { expCombate: { estado: string } }).expCombate;
    sonido.tocar(r.gana ? "victoria" : "derrota");
    const propias = r.todas.filter((u) => u.lado === 0);
    const mejor = [...propias].sort((a, b) => b.hecho - a.hecho || b.bajas - a.bajas)[0];
    const sigue = () => {
      const st = final.estado;
      if (st === "botin") return botin();
      if (st === "victoria" || st === "derrota") return s.ir("fin", final);
      return s.ir("ruta");
    };
    const cartel = h("div", { clase: `hu-resultado ${r.gana ? "gana" : "pierde"}` },
      h("div", { clase: "hu-resultado-banda" }, h("h2", { clase: "hu-titulo" }, r.gana ? "Victoria" : "Derrota")),
      h("p", { clase: "hu-resultado-motivo" }, MOTIVO[r.motivo] ?? "", r.taberna ? " En la Taberna del Camino recuperas un estandarte." : ""),
      h("dl", { clase: "hu-resultado-datos" },
        h("dt", {}, "Rondas"), h("dd", {}, String(r.rondas)),
        h("dt", {}, "Daño hecho"), h("dd", {}, String(r.resumen.hecho)),
        h("dt", {}, "Daño recibido"), h("dd", {}, String(r.resumen.recibido)),
        h("dt", {}, "Enemigos caídos"), h("dd", {}, String(r.resumen.bajas_enemigas)),
        h("dt", {}, "Bajas propias"), h("dd", {}, String(r.resumen.bajas_propias)),
        h("dt", {}, "En pie"), h("dd", {}, String(r.resumen.supervivientes))),
      mejor && mejor.hecho > 0 ? h("div", { clase: "hu-mejor" }, h("small", {}, "El que más hizo"), figura(mejor.u, 2), h("b", {}, mejor.nombre), h("span", {}, `${mejor.hecho} de daño${mejor.bajas ? ` · ${mejor.bajas} ${mejor.bajas === 1 ? "baja" : "bajas"}` : ""}`)) : null,
      !r.gana && e && final.estado === "ruta" ? h("p", { clase: "hu-resultado-coste" }, `Pierdes un estandarte. Te ${e.banderas === 1 ? "queda 1" : `quedan ${e.banderas}`}.`) : null,
      boton(h("span", { clase: "hu-btn-txt" }, h("kbd", {}, "Intro"), final.estado === "botin" ? "Ver el botín" : ["victoria", "derrota"].includes(final.estado) ? "Terminar la expedición" : "Seguir el camino"), () => sigue(), "hu-btn-grande"));
    capa.replaceChildren(cartel);
    cabeza.replaceWith(e ? hud(s) : cabeza);
    teclaActiva = (ev) => { if (ev.key === "Enter") { void sigue(); return true; } return false; };
  };

  /* ---------------- botín y hoguera ---------------- */
  const botin = () => {
    const e = s.exp!;
    const hoguera = e.estado === "hoguera";
    if (hoguera) sonido.hoguera(true);
    const ops = e.opciones ?? [];
    const mesa = h("div", { clase: "hu-botin-mesa" });
    ops.forEach((o, i) => {
      const def = OPCION[o.tipo];
      const rel = o.tipo === "reliquia" ? s.estado!.catalogo.reliquias.find((r) => r.id === o.id) : null;
      const obj = h("button", { type: "button", clase: `hu-botin-obj o-${o.tipo}`, estilo: `--i:${i}` },
        h("i", { clase: `hu-objeto ${o.tipo === "reliquia" ? "rl-" + o.id : "ob-" + def.icono}` }),
        h("b", {}, rel ? rel.nombre : def.nombre),
        h("small", {}, rel ? rel.texto : def.texto),
        h("kbd", {}, String(i + 1)));
      obj.addEventListener("click", () => elegir(o, i));
      obj.addEventListener("pointerenter", () => sonido.tocar("hover"));
      mesa.append(obj);
    });
    sonido.tocar("botin");
    capa.replaceChildren(h("div", { clase: `hu-botin ${hoguera ? "hoguera" : ""}` },
      h("h2", { clase: "hu-titulo" }, hoguera ? "Hoguera" : "Botín"),
      h("p", {}, hoguera ? "Una noche tranquila. Elige qué hacer antes de seguir." : "Elige una cosa. El resto se queda en el camino."),
      mesa,
      boton("Seguir sin nada", async () => { try { s.ponerExp(await api.elegir(s.exp!, null, null)); await s.ir("ruta"); } catch (err) { await s.fallo(err); } }, "hu-btn-plano")));
    teclaActiva = (ev) => {
      const n = Number(ev.key);
      if (n >= 1 && n <= ops.length) { elegir(ops[n - 1], n - 1); return true; }
      return false;
    };
  };

  const elegir = async (o: Opcion, i: number) => {
    if (o.tipo === "filo" || o.tipo === "escudo" || o.tipo === "copia") return tallar(o, i);
    try {
      sonido.tocar("elige");
      s.ponerExp(await api.elegir(s.exp!, i, null));
      await s.ir("ruta");
    } catch (err) { await s.fallo(err); }
  };

  /** Elegir dado y cara para una talla (en la copia, primero la cara que se copia y luego dónde) */
  const tallar = (o: Opcion, i: number) => {
    const e = s.exp!;
    let dado = 0;
    let de: number | null = null;
    const zona = h("div", { clase: "hu-tallar" });
    const pintar = () => {
      const d = s.dado(e.dados[dado]);
      const elecDados = h("div", { clase: "hu-tallar-dados" });
      e.dados.forEach((id, k) => {
        const b = h("button", { type: "button", clase: `hu-tallar-dado ${k === dado ? "sel" : ""}` }, dadoObjeto(s.dado(id), s.dado(id).caras, { escala: 2 }));
        b.addEventListener("click", () => { dado = k; de = null; sonido.tocar("dadoCae"); pintar(); });
        elecDados.append(b);
      });
      const titulo = o.tipo === "copia" ? (de === null ? "¿Qué cara copias?" : `Copiar la cara ${de + 1} sobre…`) : o.tipo === "filo" ? "¿Qué cara afilas? (+1 de ataque)" : "¿Qué cara refuerzas? (+2 de vida)";
      zona.replaceChildren(h("h3", { clase: "hu-titulo" }, titulo), elecDados,
        tablaCaras(s, d, e.tallas[d.id], async (cara) => {
          if (o.tipo === "copia" && de === null) { de = cara; sonido.tocar("clic"); pintar(); return; }
          if (o.tipo === "copia" && de === cara) return;
          try {
            sonido.tocar("fragua");
            s.ponerExp(await api.elegir(s.exp!, i, { dado, cara, de }));
            s.avisar(o.tipo === "copia" ? "Cara copiada." : "Cara tallada.", 1600, "bien");
            await s.ir("ruta");
          } catch (err) { await s.fallo(err); }
        }, de ?? undefined),
        boton("Volver al botín", () => botin(), "hu-btn-plano"));
    };
    pintar();
    capa.replaceChildren(h("div", { clase: "hu-botin" }, zona));
    teclaActiva = (ev) => { if (ev.key === "Escape") { botin(); return true; } return false; };
  };

  // arranque
  const e = s.exp!;
  if (e.estado === "despliegue") void despliegue();
  else if (e.estado === "botin" || e.estado === "hoguera") botin();
  void datos;

  return {
    desmontar() { vivo = false; esc.events.off("ficha", alFicha); esc.saltar = true; esc.pausa = false; },
    tecla(ev) { return teclaActiva ? teclaActiva(ev) : false; },
  };
}
