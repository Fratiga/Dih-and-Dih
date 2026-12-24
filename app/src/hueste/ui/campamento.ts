/* Título y campamento (el menú). El campamento es la propia escena: los lugares se eligen señalándolos en el mundo,
   con el teclado (1 a 4) o en la tablilla de abajo. */
import { h, boton, type Shell, type Pantalla } from "../shell.ts";
import { sonido } from "../audio.ts";
import type { Campamento, Lugar } from "../escenas/Campamento.ts";
import { LUGARES } from "../escenas/Campamento.ts";
import { dadoCanvas } from "../arte.ts";

const DESTINO: Record<Lugar, "coleccion" | "fragua" | "mando" | "cronica"> = { mesa: "coleccion", fragua: "fragua", mando: "mando", cronica: "cronica" };
const LEMA: Record<Lugar, string> = {
  mesa: "Tus dados, cara por cara.",
  fragua: "Funde cartas y forja dados nuevos.",
  mando: "Elige destino y parte de expedición.",
  cronica: "Lo que has vencido y lo que viste.",
};

export function pantallaTitulo(s: Shell): Pantalla {
  const esc = s.escena<Campamento>("Campamento");
  if (esc) esc.modo = "titulo";
  sonido.hoguera(true);
  const dados = h("div", { clase: "hu-titulo-dados" });
  ["juramento", "caceria", "carne"].forEach((id, i) => {
    const d = s.dado(id);
    const cv = dadoCanvas(d, 1 + ((i * 3 + 2) % d.caras), 3);
    dados.append(h("span", { estilo: `--i:${i}` }, cv));
  });
  const caja = h("div", { clase: "hu-portada" },
    dados,
    h("h1", { clase: "hu-logo" }, h("span", {}, "La Hueste"), h("small", {}, "de los"), h("span", {}, "Dados")),
    h("p", { clase: "hu-pulsa" }, "Pulsa cualquier tecla"),
    h("p", { clase: "hu-pie-titulo" }, "Lanza tus dados. Cada uno es una pequeña hueste."));
  s.ui.append(caja);
  let ido = false;
  const entrar = () => {
    if (ido) return;
    ido = true;
    sonido.iniciar(); sonido.hoguera(true); sonido.tocar("cuerno");
    void s.ir("campamento", undefined, true);
  };
  caja.addEventListener("click", entrar);
  return { desmontar() { /* nada */ }, tecla(e) { if (!["F", "f", "M", "m"].includes(e.key)) { entrar(); return true; } return false; } };
}

export function pantallaCampamento(s: Shell): Pantalla {
  const esc = s.escena<Campamento>("Campamento");
  if (esc) esc.modo = "menu";
  sonido.hoguera(true);
  const e = s.estado!;
  const p = e.progreso;
  const etiqueta = h("div", { clase: "hu-letrero", hidden: true });
  const ir = (l: Lugar) => { if (esc) esc.elegir(l); else void s.ir(DESTINO[l]); };

  const dato = (icono: string, valor: string, resto: string, tip: string) =>
    h("span", { clase: "hu-marca-dato", title: tip }, h("i", { clase: `hu-marca-ic ic-${icono}`, "aria-hidden": "true" }), h("b", {}, valor), resto);
  const cabecera = h("header", { clase: "hu-marcador" },
    h("span", { clase: "hu-marca-titulo" }, "La Hueste de los Dados"),
    dato("dado", String(e.coleccion.length), ` / ${e.catalogo.dados.length}`, "Dados en tu colección"),
    dato("corona", String(p.victorias), "", "Jefes vencidos"),
    dato("estandarte", String(p.expediciones), "", "Expediciones"),
    !e.publico ? h("span", { clase: "hu-marca-prueba", title: "Solo lo ves tú (admin)" }, "En pruebas") : null,
    boton("⤢", () => s.pantallaCompleta(), "hu-btn-icono", "Pantalla completa (F)"));

  const pista = h("p", { clase: "hu-pista-campo" }, "Señala un sitio del campamento", h("span", {}, " · ", h("kbd", {}, "←"), h("kbd", {}, "→"), " o ", h("kbd", {}, "1"), "–", h("kbd", {}, "4")));
  const partes: Node[] = [cabecera, etiqueta, pista];
  if (e.expedicion) {
    const z = e.catalogo.zonas.find((z) => z.id === e.expedicion!.zona)!;
    partes.push(h("div", { clase: "hu-en-curso" },
      h("i", { clase: "hu-marca-ic ic-estandarte", "aria-hidden": "true" }),
      h("p", {}, h("small", {}, "Expedición en marcha"), h("b", {}, z.nombre), h("span", {}, `paso ${e.expedicion.nodo + 1} de 10`)),
      boton(h("span", { clase: "hu-btn-txt" }, h("kbd", {}, "Intro"), "Volver"), () => s.continuar(), "hu-btn-chico")));
  }
  s.ui.append(...partes);

  const alSenalar = (id: Lugar | null) => {
    if (!id || !esc) { etiqueta.hidden = true; return; }
    pista.classList.add("vista");
    const l = LUGARES.find((x) => x.id === id)!;
    const cam = esc.cameras.main;
    const r = s.juego!.canvas.getBoundingClientRect();
    // el letrero sigue al sitio aunque la escala de la pantalla recorte los bordes
    const sx = r.width / cam.width, sy = r.height / cam.height;
    etiqueta.replaceChildren(h("b", {}, l.nombre), h("small", {}, LEMA[id]), h("span", { clase: "hu-letrero-tecla" }, h("kbd", {}, l.tecla), " o clic para entrar"));
    etiqueta.style.left = `${r.left + l.x * sx}px`;
    etiqueta.style.top = `${r.top + l.y * sy}px`;
    etiqueta.hidden = false;
  };
  const alLugar = (id: Lugar) => { sonido.tocar("elige"); window.setTimeout(() => void s.ir(DESTINO[id]), 180); };
  esc?.events.on("senalado", alSenalar);
  esc?.events.on("lugar", alLugar);
  // de izquierda a derecha, para las flechas
  const orden = [...LUGARES].sort((a, b) => a.x - b.x).map((l) => l.id);
  const mover = (paso: number) => {
    const actual = esc?.foco ? orden.indexOf(esc.foco) : paso > 0 ? -1 : 0;
    const sig = orden[(actual + paso + orden.length) % orden.length];
    esc?.senalar(sig, true);
  };
  return {
    desmontar() { esc?.events.off("senalado", alSenalar); esc?.events.off("lugar", alLugar); if (esc) esc.modo = "panel"; },
    tecla(ev) {
      const l = LUGARES.find((x) => x.tecla === ev.key);
      if (l) { ir(l.id); return true; }
      if (ev.key === "ArrowRight" || (ev.key === "Tab" && !ev.shiftKey)) { mover(1); return true; }
      if (ev.key === "ArrowLeft" || (ev.key === "Tab" && ev.shiftKey)) { mover(-1); return true; }
      if (ev.key === "Enter") {
        if (esc?.foco) { esc.elegir(esc.foco); return true; }
        if (e.expedicion) { void s.continuar(); return true; }
      }
      if (ev.key === "Escape" && esc?.foco) { esc.senalar(null, false); return true; }
      return false;
    },
  };
}
