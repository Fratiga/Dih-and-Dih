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
  const ir = (l: Lugar) => { sonido.tocar("elige"); void s.ir(DESTINO[l]); };

  const cabecera = h("header", { clase: "hu-marcador" },
    h("span", { clase: "hu-marca-titulo" }, "La Hueste de los Dados"),
    h("span", { clase: "hu-marca-dato", title: "Dados en tu colección" }, h("b", {}, String(e.coleccion.length)), ` de ${e.catalogo.dados.length} dados`),
    h("span", { clase: "hu-marca-dato", title: "Jefes vencidos" }, h("b", {}, String(p.victorias)), p.victorias === 1 ? " victoria" : " victorias"),
    h("span", { clase: "hu-marca-dato", title: "Expediciones" }, h("b", {}, String(p.expediciones)), " expediciones"),
    !e.publico ? h("span", { clase: "hu-marca-prueba", title: "Solo lo ves tú (admin)" }, "En pruebas") : null,
    boton("⤢", () => s.pantallaCompleta(), "hu-btn-icono", "Pantalla completa (F)"));

  const tablilla = h("nav", { clase: "hu-tablilla" });
  for (const l of LUGARES) {
    const b = boton(h("span", { clase: "hu-btn-txt" }, h("kbd", {}, l.tecla), l.nombre), () => ir(l.id), "hu-btn-tabla");
    b.addEventListener("pointerenter", () => esc?.senalar(l.id, true));
    b.addEventListener("pointerleave", () => esc?.senalar(l.id, false));
    tablilla.append(b);
  }

  const partes: Node[] = [cabecera, etiqueta, tablilla];
  if (e.expedicion) {
    const z = e.catalogo.zonas.find((z) => z.id === e.expedicion!.zona)!;
    partes.push(h("div", { clase: "hu-en-curso" },
      h("p", {}, h("small", {}, "Expedición en marcha"), h("b", {}, z.nombre), ` · paso ${e.expedicion.nodo + 1} de 10`),
      boton("Volver a la expedición", () => s.continuar(), "hu-btn-grande")));
  }
  s.ui.append(...partes);

  const alSenalar = (id: Lugar | null) => {
    if (!id || !esc) { etiqueta.hidden = true; return; }
    const l = LUGARES.find((x) => x.id === id)!;
    const r = s.juego!.canvas.getBoundingClientRect();
    etiqueta.replaceChildren(h("b", {}, l.nombre), h("small", {}, LEMA[id]));
    etiqueta.style.left = `${r.left + (l.x / 480) * r.width}px`;
    etiqueta.style.top = `${r.top + (l.y / 270) * r.height}px`;
    etiqueta.hidden = false;
  };
  const alLugar = (id: Lugar) => ir(id);
  esc?.events.on("senalado", alSenalar);
  esc?.events.on("lugar", alLugar);
  return {
    desmontar() { esc?.events.off("senalado", alSenalar); esc?.events.off("lugar", alLugar); if (esc) esc.modo = "panel"; },
    tecla(ev) {
      const l = LUGARES.find((x) => x.tecla === ev.key);
      if (l) { ir(l.id); return true; }
      if (ev.key === "Enter" && e.expedicion) { void s.continuar(); return true; }
      return false;
    },
  };
}
