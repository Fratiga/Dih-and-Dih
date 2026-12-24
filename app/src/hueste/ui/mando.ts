/* La tienda de mando: el mapa con los destinos, el grado y la bandolera con los dados que se llevan (hasta 4). */
import { h, boton, type Shell, type Pantalla } from "../shell.ts";
import { sonido } from "../audio.ts";
import { api, nuevoId } from "../api.ts";
import { fondo, figura, AFINIDAD_COLOR, AFINIDAD_NOMBRE } from "../arte.ts";
import { dadoObjeto } from "./piezas.ts";
import { volver } from "./coleccion.ts";

const ROMANO = ["I", "II", "III", "IV", "V"];
const GRADO_TEXTO = [
  "Tres estandartes. El camino de siempre.",
  "Los enemigos son más y más fuertes.",
  "Los enemigos tienen 1 de vida más.",
  "Solo dos estandartes. El jefe tiene un 30 % más de vida.",
  "Las élites empiezan con Barrera.",
];
const CLAVE = "huesteBandolera";

function recordar(): string[] { try { return JSON.parse(localStorage.getItem(CLAVE) || "[]"); } catch { return []; } }
function guardar(v: string[]): void { try { localStorage.setItem(CLAVE, JSON.stringify(v)); } catch { /* sin almacenamiento */ } }

export function pantallaMando(s: Shell): Pantalla {
  const e = s.estado!;
  if (e.expedicion) { void s.continuar(); return { desmontar() { /* nada */ } }; }
  const abiertas = e.catalogo.zonas.filter((z) => !z.requiere || e.progreso.zonas[z.requiere]?.victorias);
  let zona = abiertas[abiertas.length - 1]?.id ?? "mravec";
  const maxG = (z: string) => Math.min(5, Math.max(1, e.progreso.zonas[z]?.grado ?? 1));
  let grado = maxG(zona);
  let bandolera = recordar().filter((d) => s.tiene(d)).slice(0, 4);
  if (!bandolera.length) bandolera = e.coleccion.map((c) => c.dado).slice(0, 4);

  const mapa = h("div", { clase: "hu-mapa-zonas" });
  const grados = h("div", { clase: "hu-grados" });
  const banda = h("div", { clase: "hu-bandolera" });
  const reserva = h("div", { clase: "hu-reserva-dados" });
  const resumen = h("div", { clase: "hu-resumen-hueste" });
  const partir = boton(h("span", { clase: "hu-btn-txt" }, h("kbd", {}, "Intro"), "Partir"), () => salir(), "hu-btn-grande hu-btn-partir");

  const pintarMapa = () => {
    mapa.replaceChildren();
    for (const z of e.catalogo.zonas) {
      const abierta = !z.requiere || !!e.progreso.zonas[z.requiere]?.victorias;
      const vencido = e.progreso.zonas[z.id]?.vencido ?? 0;
      const vista = fondo(z.id);
      const mini = document.createElement("canvas");
      mini.width = 160; mini.height = 90;
      const g = mini.getContext("2d")!;
      g.imageSmoothingEnabled = false;
      g.drawImage(vista, 80, 90, 320, 180, 0, 0, 160, 90);
      const jefe = figura(z.jefe, 1, true, !abierta);
      const b = h("button", { type: "button", clase: `hu-zona ${z.id === zona ? "sel" : ""} ${abierta ? "" : "cerrada"}`, disabled: !abierta },
        h("span", { clase: "hu-zona-vista" }, mini, h("span", { clase: "hu-zona-jefe" }, jefe)),
        h("span", { clase: "hu-zona-nombre" }, z.nombre),
        h("small", {}, abierta ? (vencido ? `Vencido hasta el grado ${ROMANO[vencido - 1]}` : z.texto) : `Se abre al vencer en ${e.catalogo.zonas.find((x) => x.id === z.requiere)!.nombre}.`),
        abierta ? null : h("i", { clase: "hu-lacre grande" }));
      b.addEventListener("click", () => { zona = z.id; grado = maxG(z.id); sonido.tocar("pagina"); pintar(); });
      mapa.append(b);
    }
  };

  const pintarGrados = () => {
    grados.replaceChildren(h("span", { clase: "hu-grados-tit" }, "Grado"));
    for (let g = 1; g <= 5; g++) {
      const abierto = g <= maxG(zona);
      const b = h("button", { type: "button", clase: `hu-grado ${g === grado ? "sel" : ""}`, disabled: !abierto, title: abierto ? GRADO_TEXTO[g - 1] : "Vence al jefe en el grado anterior" }, ROMANO[g - 1]);
      b.addEventListener("click", () => { grado = g; sonido.tocar("clic"); pintar(); });
      grados.append(b);
    }
    grados.append(h("small", { clase: "hu-grado-texto" }, GRADO_TEXTO.slice(0, grado).slice(-1)[0] + (grado > 1 ? " Y todo lo de antes." : "")));
  };

  const pintarBandolera = () => {
    banda.replaceChildren();
    for (let i = 0; i < 4; i++) {
      const id = bandolera[i];
      const ranura = h("button", { type: "button", clase: `hu-ranura ${id ? "llena" : ""}`, title: id ? "Quitar de la bandolera" : "Ranura libre" });
      if (id) {
        const d = s.dado(id);
        ranura.append(dadoObjeto(d, d.caras, { escala: 3 }), h("span", { clase: "hu-ranura-nombre" }, d.nombre));
        ranura.addEventListener("click", () => { bandolera = bandolera.filter((x) => x !== id); sonido.tocar("clic"); pintar(); });
      } else ranura.append(h("span", { clase: "hu-ranura-vacia" }, String(i + 1)));
      banda.append(ranura);
    }
    reserva.replaceChildren();
    for (const c of e.coleccion) {
      if (bandolera.includes(c.dado)) continue;
      const d = s.dado(c.dado);
      const b = h("button", { type: "button", clase: "hu-dado-suelto", title: `${d.nombre}: ${d.identidad}` }, dadoObjeto(d, d.caras, { escala: 2, muescas: c.victorias }), h("small", {}, d.nombre.replace(/^Dado (de la|del|de) /, "")));
      b.addEventListener("click", () => {
        if (bandolera.length >= 4) { s.avisar("La bandolera lleva 4 dados como mucho. Quita uno antes."); sonido.tocar("error"); return; }
        bandolera.push(c.dado); sonido.tocar("dadoCae"); pintar();
      });
      reserva.append(b);
    }
    if (!reserva.children.length) reserva.append(h("p", { clase: "hu-vacio" }, "Todos tus dados van en la bandolera."));
  };

  const pintarResumen = () => {
    resumen.replaceChildren();
    if (!bandolera.length) { resumen.append(h("p", { clase: "hu-vacio" }, "Sin dados no hay hueste. Elige al menos uno.")); return; }
    let min = 0, max = 0;
    const af = new Map<string, number>();
    for (const id of bandolera) {
      const d = s.dado(id);
      const n = d.resultados.map((r) => r.reduce((t, x) => t + x.n, 0));
      min += Math.min(...n); max += Math.max(...n);
      af.set(d.afinidad, (af.get(d.afinidad) ?? 0) + 1);
    }
    resumen.append(h("p", {}, h("b", {}, `${min} a ${Math.min(max, 12)}`), " unidades por encuentro (8 en el campo, el resto espera en la reserva)."));
    const fila = h("p", { clase: "hu-afinidades" });
    for (const [a, n] of af) fila.append(h("i", { estilo: `--af:${AFINIDAD_COLOR[a]}` }, `${AFINIDAD_NOMBRE[a]}${n > 1 ? ` ×${n}` : ""}`));
    resumen.append(fila);
    const pistas: string[] = [];
    const tiene = (x: string) => bandolera.includes(x);
    if (tiene("carne") && tiene("juramento")) pistas.push("Los Legionarios aguantan delante mientras la Carne crece detrás.");
    if (tiene("caceria") && tiene("sombra")) pistas.push("Halcones y Comadrejas llegan a la retaguardia que la Sombra deja quieta.");
    if (tiene("arcano")) pistas.push("El Arcano cura y da alas a lo que salga de los otros dados.");
    if (tiene("eternidad")) pistas.push("La Eternidad no cae: compra tiempo para que los demás peguen.");
    if (!tiene("juramento") && !tiene("eternidad") && !tiene("osario")) pistas.push("Nadie aguanta delante: tu vanguardia caerá pronto.");
    for (const p of pistas.slice(0, 2)) resumen.append(h("p", { clase: "hu-pista" }, p));
  };

  const salir = async () => {
    if (!bandolera.length) { s.avisar("Elige al menos un dado."); sonido.tocar("error"); return; }
    guardar(bandolera);
    try {
      const ex = await api.empezar(nuevoId(), zona, grado, bandolera);
      s.ponerExp(ex);
      sonido.tocar("cuerno");
      await s.ir("ruta");
    } catch (err) { await s.fallo(err); }
  };

  const pintar = () => { pintarMapa(); pintarGrados(); pintarBandolera(); pintarResumen(); partir.disabled = !bandolera.length; };
  pintar();

  s.ui.append(h("section", { clase: "hu-panel hu-panel-mando" },
    h("header", { clase: "hu-panel-cab" }, h("h1", { clase: "hu-titulo" }, "La tienda de mando"), h("p", {}, "Diez pasos y un jefe. Tres estandartes: cada derrota cuesta uno."), volver(s)),
    h("div", { clase: "hu-mando" },
      h("div", { clase: "hu-mando-mapa hu-pergamino" }, h("h3", {}, "Destino"), mapa, grados),
      h("div", { clase: "hu-mando-hueste" },
        h("h3", {}, "La bandolera"), banda,
        h("h3", {}, "Tus dados"), reserva,
        h("div", { clase: "hu-pergamino hu-mando-resumen" }, resumen, partir)))));
  return {
    desmontar() { /* nada */ },
    tecla(ev) {
      if (ev.key === "Escape") { void s.ir("campamento"); return true; }
      if (ev.key === "Enter") { void salir(); return true; }
      return false;
    },
  };
}
