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
export const CONDICION: Record<string, string> = {
  tormenta: "Tormenta: lo que vuela recibe 1 de daño cada ronda.",
  emboscada: "Emboscada: el enemigo actúa antes.",
  santuario: "Suelo sagrado: todos se curan 1 al empezar cada ronda.",
};
const SUCESO: Record<string, { titulo: string; texto: string }> = {
  buhonero: { titulo: "Un buhonero", texto: "Un buhonero con una mula cargada de trastos. Compra y vende lo que sea." },
  tallador: { titulo: "Un tallador", texto: "Un tallador de huesos junto al camino. Por una noche de conversación te talla una cara." },
  santuario: { titulo: "Un santuario abandonado", texto: "Ofrendas viejas al pie de un altar. Dicen que quien deja algo aquí sale con más fuerzas." },
  restos: { titulo: "Restos de una batalla", texto: "Escudos rotos, carros volcados y algo que se mueve debajo." },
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
  // dados fijados (no se relanzan) en este encuentro
  let fijos = new Set<number>();
  // una sola petición a la vez (doble clic, tecla repetida)
  let ocupado = false;
  const despliegue = async (relanzados: number[] | null = null) => {
    const e = s.exp!;
    const t = e.tirada!;
    capa.replaceChildren();
    if (relanzados === null) { esc.limpiar(); fijos = new Set(); }
    esc.modoFormacion(false);
    const cat = s.estado!.catalogo.unidades;
    await esc.lanzarDados(e.dados.map((id, i) => ({ def: s.dado(id), valor: (t.caras[i] ?? 0) + 1 })), relanzados);
    if (!vivo) return;
    for (const i of fijos) esc.fijarDado(i, true);
    // retirar a los de la hueste y volver a colocarlos con la tirada nueva
    for (const [k, f] of esc.figuras) if (f.lado === 0) { f.cont.destroy(); esc.figuras.delete(k); }
    const propios = esc.colocar(0, t.ejercito, cat, 1, "cae");
    if (relanzados === null) esc.colocar(1, e.actual!.enemigos, cat, 100, "anda");
    sonido.tocar("entra");
    await esperar(150 + t.ejercito.length * 70);
    if (!vivo) return;
    esc.modoFormacion(true);
    pintarDespliegue(propios.filter((x) => x.reserva).length);
  };

  const pintarDespliegue = (nReserva: number) => {
    const e = s.exp!;
    const t = e.tirada!;
    const tipo = e.actual!.tipo;
    const enemigos = new Map<string, number>();
    for (const x of e.actual!.enemigos) enemigos.set(x.u, (enemigos.get(x.u) ?? 0) + 1);
    const lista = h("div", { clase: "hu-desp-enemigos" });
    for (const [u, n] of enemigos) lista.append(fichaUnidad(s, u, n, undefined, true));
    const dados = h("div", { clase: "hu-desp-dados" });
    const relanzar = boton(h("span", { clase: "hu-btn-txt" }, h("kbd", {}, "R"), "Relanzar los sueltos"), async () => {
      const sueltos = e.dados.map((_, i) => i).filter((i) => !fijos.has(i));
      if (!sueltos.length) { s.avisar("Todos los dados están fijados. Suelta alguno para relanzarlo."); sonido.tocar("error"); return; }
      if (ocupado) return;
      ocupado = true;
      try {
        const nuevo = await api.relanzar(s.exp!, sueltos);
        s.ponerExp(nuevo);
        await despliegue(sueltos);
      } catch (err) { await s.fallo(err); } finally { ocupado = false; }
    }, "hu-btn-chico hu-btn-relanzar");
    relanzar.disabled = t.relanzar <= 0;
    const pintarDados = () => {
      dados.replaceChildren();
      e.dados.forEach((id, i) => {
        const d = s.dado(id);
        const cara = t.caras[i];
        const fuente = e.tallas[id]?.[String(cara)]?.copia ?? cara;
        const res = d.resultados[fuente].map((x) => `${x.n > 1 ? x.n + "× " : ""}${s.unidad(x.u)?.nombre ?? x.u}`).join(" y ");
        const fijo = fijos.has(i);
        const tarjeta = h("button", { type: "button", clase: `hu-desp-dado ${fijo ? "fijo" : ""} ${t.relanzados?.includes(i) ? "nuevo" : ""} ${t.suerte?.includes(i + 1) ? "suerte" : ""}`,
          title: fijo ? "Fijado: no se relanza. Pulsa para soltarlo." : "Pulsa para fijarlo (no se relanzará)", disabled: t.relanzar <= 0 },
          h("kbd", {}, String(i + 1)), h("b", {}, `${d.nombre.replace(/^Dado (de la|del|de) /, "")} · ${cara + 1}`), h("small", {}, res),
          h("i", { clase: "hu-candado-dado", "aria-hidden": "true" }));
        tarjeta.addEventListener("click", () => {
          if (fijos.has(i)) fijos.delete(i); else fijos.add(i);
          esc.fijarDado(i, fijos.has(i));
          sonido.tocar(fijos.has(i) ? "dadoCae" : "clic");
          pintarDados();
        });
        dados.append(tarjeta);
      });
      dados.append(relanzar);
    };
    pintarDados();
    const cond = e.actual!.condicion;
    capa.replaceChildren(
      h("div", { clase: "hu-desp-cab" }, h("h2", { clase: "hu-titulo" }, tipo === "jefe" ? s.unidad(e.actual!.enemigos[0].u).nombre : tipo === "elite" ? (e.actual!.suceso === "restos" ? "¡Emboscada!" : "Una élite cierra el paso") : "Escaramuza"),
        h("p", {}, t.relanzar > 0 ? `Fija los dados que te gustan y relanza el resto. Te ${t.relanzar === 1 ? "queda 1 relanzamiento" : `quedan ${t.relanzar} relanzamientos`}.` : "Ya no quedan relanzamientos."),
        cond ? h("p", { clase: `hu-condicion c-${cond}` }, h("i", { clase: `hu-icono-cond ic-${cond}` }), CONDICION[cond]) : null),
      h("div", { clase: "hu-desp-pie" },
        dados,
        h("div", { clase: "hu-desp-reserva" }, h("small", {}, "Formación"), h("span", { clase: "hu-desp-ayuda" },
          "Arrastra a los tuyos para cambiarlos de casilla. Delante reciben los golpes primero.", nReserva ? " Los de la izquierda esperan en la reserva: suelta uno encima para cambiarlo." : "")),
        h("div", { clase: "hu-desp-lado" }, h("small", {}, "Enfrente"), lista),
        boton(h("span", { clase: "hu-btn-txt" }, h("kbd", {}, "Intro"), "¡A la carga!"), () => combatir(), "hu-btn-grande hu-btn-carga")));
    teclaActiva = (ev) => {
      if (ev.key === "Enter") { void combatir(); return true; }
      if (ev.key === "r" || ev.key === "R") { relanzar.click(); return true; }
      const n = Number(ev.key);
      if (n >= 1 && n <= e.dados.length) { (dados.children[n - 1] as HTMLButtonElement | undefined)?.click(); return true; }
      return false;
    };
  };

  /* ---------------- combate ---------------- */
  const combatir = async () => {
    if (ocupado) return;
    ocupado = true;
    teclaActiva = null;
    let r: Combate;
    try {
      const formacion = esc.formacion();
      esc.modoFormacion(false);
      const n = s.exp!.tirada!.ejercito.length;
      const completa = formacion.campo.length === Math.min(n, 8) && formacion.campo.length + formacion.reserva.length === n;
      const nuevo = await api.combatir(s.exp!, completa ? formacion : null);
      s.ponerExp(nuevo);
      r = nuevo.ultimo!;
      // si la expedición terminó, la guardamos para la pantalla final
      if (["victoria", "derrota"].includes(nuevo.estado)) (s as unknown as { ultimaExp: unknown }).ultimaExp = nuevo;
      (s as unknown as { expCombate: unknown }).expCombate = nuevo;
    } catch (err) { ocupado = false; await s.fallo(err); return; }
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
        case "D": if (ev[3] === "veneno") linea(`${quien(ev[1])} sufre el veneno`, "veneno"); else if (ev[3] === "agotamiento") linea(`Agotamiento: ${quien(ev[1])}`, "baja"); else if (ev[3] === "tormenta") linea(`La tormenta golpea a ${quien(ev[1])}`, "habilidad"); break;
        case "S": if (ev[2] === "pierde_turno") etiqueta(Number(ev[1]), "Pierde el turno", "malo"); else if (ev[2] === "barrera_rota") etiqueta(Number(ev[1]), "Barrera", "escudo"); break;
        case "H": if (HABILIDAD[String(ev[2])]) { if (Number(ev[1]) > 0) etiqueta(Number(ev[1]), HABILIDAD[String(ev[2])], "habilidad"); linea(`${Number(ev[1]) > 0 ? quien(ev[1]) + ": " : ""}${HABILIDAD[String(ev[2])]}`, "habilidad"); } break;
        case "X": linea(`${quien(ev[1])} sale de la reserva enemiga`, "habilidad"); break;
      }
    };
    s.fps(60);
    await esc.reproducir(r.unidades, r.eventos, alEvento, r.todas);
    s.fps(30);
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

  /* ---------------- sucesos (camino «Misterio») ---------------- */
  const suceso = () => {
    const e = s.exp!;
    const tipo = e.actual!.suceso ?? "buhonero";
    const def = SUCESO[tipo];
    const ops = e.opciones ?? [];
    const mesa = h("div", { clase: "hu-botin-mesa" });
    ops.forEach((o, i) => {
      const rel = o.id ? s.estado!.catalogo.reliquias.find((x) => x.id === o.id) : null;
      const txt = o.tipo === "comprar" ? { b: `Comprar: ${rel?.nombre}`, t: `${rel?.texto} Cuesta un estandarte.`, ic: `rl-${o.id}` }
        : o.tipo === "vender" ? { b: `Vender: ${rel?.nombre}`, t: "Te da un estandarte.", ic: `rl-${o.id}` }
        : o.tipo === "copia" ? { b: "Que te talle una cara", t: "Copia una cara de un dado sobre otra del mismo dado.", ic: "ob-cincel" }
        : o.tipo === "ofrenda" ? { b: "Dejar un estandarte", t: "Todas las caras de un dado dan +1 de vida.", ic: "ob-estandarte" }
        : { b: "Rebuscar", t: "Puede que haya algo útil. Puede que no estés solo.", ic: "ob-reliquia" };
      const obj = h("button", { type: "button", clase: "hu-botin-obj", estilo: `--i:${i}` }, h("i", { clase: `hu-objeto ${txt.ic}` }), h("b", {}, txt.b), h("small", {}, txt.t), h("kbd", {}, String(i + 1)));
      obj.addEventListener("click", () => elegirSuceso(o, i));
      mesa.append(obj);
    });
    sonido.tocar("pagina");
    capa.replaceChildren(h("div", { clase: "hu-botin hu-suceso" },
      h("h2", { clase: "hu-titulo" }, def.titulo), h("p", {}, def.texto),
      ops.length ? mesa : h("p", { clase: "hu-vacio" }, "Ahora mismo no hay nada que hacer aquí."),
      boton(h("span", { clase: "hu-btn-txt" }, h("kbd", {}, "Esc"), "Seguir el camino"), async () => {
        try { s.ponerExp(await api.elegir(s.exp!, null, null)); await s.ir("ruta"); } catch (err) { await s.fallo(err); }
      }, "hu-btn-plano")));
    teclaActiva = (ev) => {
      const n = Number(ev.key);
      if (n >= 1 && n <= ops.length) { elegirSuceso(ops[n - 1], n - 1); return true; }
      if (ev.key === "Escape") { (capa.querySelector(".hu-btn-plano") as HTMLButtonElement | null)?.click(); return true; }
      return false;
    };
  };

  const elegirSuceso = async (o: Opcion, i: number) => {
    if (o.tipo === "copia") return tallar(o, i);
    if (o.tipo === "ofrenda") return elegirDado(i);
    if (ocupado) return;
    ocupado = true;
    try {
      sonido.tocar("elige");
      const r = await api.elegir(s.exp!, i, null);
      s.ponerExp(r);
      if (r.suceso === "emboscada") {
        sonido.tocar("cuerno");
        capa.replaceChildren(h("div", { clase: "hu-resultado pierde hu-aviso-grande" }, h("div", { clase: "hu-resultado-banda" }, h("h2", { clase: "hu-titulo" }, "¡Emboscada!")),
          h("p", { clase: "hu-resultado-motivo" }, "Lo que se movía bajo los restos no estaba muerto. Te atacan antes de que formes.")));
        await esperar(1600);
        await s.ir("batalla");
        return;
      }
      if (r.suceso === "hallazgo") {
        const rel = s.estado!.catalogo.reliquias.find((x) => x.id === r.actual?.reliquia);
        sonido.tocar("botin");
        s.avisar(rel ? `Encuentras ${rel.nombre}.` : "No queda nada que encontrar.", 2400, "bien");
      }
      await s.ir("ruta");
    } catch (err) { ocupado = false; await s.fallo(err); }
  };

  /** La ofrenda del santuario: elegir el dado */
  const elegirDado = (i: number) => {
    const e = s.exp!;
    const fila = h("div", { clase: "hu-tallar-dados" });
    e.dados.forEach((id, k) => {
      const b = h("button", { type: "button", clase: "hu-tallar-dado hu-con-nombre" }, dadoObjeto(s.dado(id), s.dado(id).caras, { escala: 2 }),
        h("small", {}, s.dado(id).nombre.replace(/^Dado (de la|del|de) /, "")));
      b.addEventListener("click", async () => {
        try { sonido.tocar("cura"); s.ponerExp(await api.elegir(s.exp!, i, { dado: k })); s.avisar("Todas sus caras dan +1 de vida.", 2000, "bien"); await s.ir("ruta"); }
        catch (err) { await s.fallo(err); }
      });
      fila.append(b);
    });
    capa.replaceChildren(h("div", { clase: "hu-botin" }, h("div", { clase: "hu-tallar" }, h("h3", { clase: "hu-titulo" }, "¿Qué dado recibe la bendición?"), fila,
      boton("Volver", () => suceso(), "hu-btn-plano"))));
    teclaActiva = (ev) => { if (ev.key === "Escape") { suceso(); return true; } return false; };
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
        boton(s.exp?.estado === "evento" ? "Volver" : "Volver al botín", () => (s.exp?.estado === "evento" ? suceso() : botin()), "hu-btn-plano"));
    };
    pintar();
    capa.replaceChildren(h("div", { clase: "hu-botin" }, zona));
    teclaActiva = (ev) => { if (ev.key === "Escape") { if (s.exp?.estado === "evento") suceso(); else botin(); return true; } return false; };
  };

  // arranque
  const e = s.exp!;
  if (e.estado === "despliegue") void despliegue();
  else if (e.estado === "botin" || e.estado === "hoguera") botin();
  else if (e.estado === "evento") suceso();
  void datos;

  return {
    desmontar() { vivo = false; esc.events.off("ficha", alFicha); esc.saltar = true; esc.pausa = false; },
    tecla(ev) { return teclaActiva ? teclaActiva(ev) : false; },
  };
}
