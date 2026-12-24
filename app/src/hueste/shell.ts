/* El armazón del juego: pantallas, telón entre ellas, estado del servidor, teclado, avisos y piezas de interfaz comunes. */
import type Phaser from "phaser";
import { sonido } from "./audio.ts";
import { api, ErrorHueste } from "./api.ts";
import type { Estado, Expedicion, DadoDef, UnidadDef } from "./tipos.ts";

export type PantallaId = "titulo" | "campamento" | "coleccion" | "fragua" | "mando" | "cronica" | "ruta" | "batalla" | "fin" | "sin_sesion";
export interface Pantalla { desmontar(): void; tecla?(e: KeyboardEvent): boolean }
export type Fabrica = (s: Shell, datos?: unknown) => Pantalla;

type Hijo = string | Node | null | undefined | false;
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, unknown> = {}, ...hijos: Hijo[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false || v === null) continue;
    if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v as EventListener);
    else if (k === "clase") el.className = String(v);
    else if (k === "estilo") el.setAttribute("style", String(v));
    else if (v === true) el.setAttribute(k, "");
    else el.setAttribute(k, String(v));
  }
  for (const c of hijos) if (c) el.append(c);
  return el;
}

export const esperar = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Botón del juego. Si la acción tarda, la espera se ve en el propio botón (círculo + texto + apagado). */
export function boton(texto: string | Node, accion: (b: HTMLButtonElement) => void | Promise<void>, clase = "", tip?: string): HTMLButtonElement {
  const b = h("button", { type: "button", clase: `hu-btn ${clase}`.trim(), title: tip });
  b.append(typeof texto === "string" ? h("span", { clase: "hu-btn-txt" }, texto) : texto);
  b.addEventListener("pointerenter", () => { if (!b.disabled) sonido.tocar("hover"); });
  b.addEventListener("click", async () => {
    if (b.disabled || b.classList.contains("esperando")) return;
    sonido.tocar("clic");
    const r = accion(b);
    if (r instanceof Promise) {
      const t = window.setTimeout(() => b.classList.add("esperando"), 300);
      b.disabled = true;
      try { await r; } finally { window.clearTimeout(t); b.classList.remove("esperando"); b.disabled = false; }
    }
  });
  return b;
}

export class Shell {
  raiz = document.getElementById("hu-raiz") as HTMLElement;
  ui = document.getElementById("hu-ui") as HTMLElement;
  velo = document.getElementById("hu-velo") as HTMLElement;
  juego: Phaser.Game | null = null;
  estado: Estado | null = null;
  actual: Pantalla | null = null;
  nombre: PantallaId | null = null;
  private fabricas = new Map<PantallaId, { f: Fabrica; escena: string; zona?: (s: Shell) => string }>();
  private ocupado = false;

  constructor() {
    document.addEventListener("keydown", (e) => this.tecla(e));
    // los barrotes del telón
    for (let i = 0; i < 14; i++) this.velo.append(h("i", { estilo: `--i:${i}` }));
    document.addEventListener("pointerdown", () => sonido.iniciar(), { once: true });
    document.addEventListener("keydown", () => sonido.iniciar(), { once: true });
  }

  registrar(id: PantallaId, f: Fabrica, escena: string, zona?: (s: Shell) => string): void { this.fabricas.set(id, { f, escena, zona }); }

  get exp(): Expedicion | null { return this.estado?.expedicion ?? null; }
  dado(id: string): DadoDef { return this.estado!.catalogo.dados.find((d) => d.id === id)!; }
  unidad(id: string): UnidadDef { return this.estado!.catalogo.unidades[id]; }
  tiene(id: string): boolean { return !!this.estado?.coleccion.some((c) => c.dado === id); }

  async refrescar(): Promise<Estado> {
    this.estado = await api.estado();
    return this.estado;
  }

  /** Guarda la expedición que devuelve una acción (el servidor manda) */
  ponerExp(e: Expedicion): void {
    if (!this.estado) return;
    this.estado.expedicion = ["victoria", "derrota", "abandonada"].includes(e.estado) ? null : e;
  }

  escena<T extends Phaser.Scene>(clave: string): T | null {
    return (this.juego?.scene.getScene(clave) as T) ?? null;
  }

  async ir(id: PantallaId, datos?: unknown, rapido = false): Promise<void> {
    const reg = this.fabricas.get(id);
    if (!reg || this.ocupado) return;
    this.ocupado = true;
    try {
      const cambiaEscena = !this.nombre || this.fabricas.get(this.nombre)?.escena !== reg.escena || reg.escena === "Batalla";
      const telon = !rapido && (cambiaEscena || id === "ruta" || id === "fin");
      if (telon && this.nombre) { this.velo.classList.remove("abre"); this.velo.classList.add("cierra"); sonido.tocar("pagina"); await esperar(420); }
      this.actual?.desmontar();
      this.ui.replaceChildren();
      this.nombre = id;
      this.raiz.dataset.pantalla = id;
      if (this.juego && cambiaEscena) {
        for (const s of this.juego.scene.getScenes(true)) if (s.scene.key !== reg.escena) this.juego.scene.stop(s.scene.key);
        const zona = reg.zona?.(this);
        const viva = this.juego.scene.isActive(reg.escena);
        if (!viva || reg.escena === "Batalla") this.juego.scene.start(reg.escena, { zona });
        await new Promise<void>((res) => {
          const sc = this.juego!.scene.getScene(reg.escena);
          if (viva && reg.escena !== "Batalla") return res();
          sc.events.once("lista", () => res());
          window.setTimeout(res, 1500);
        });
      }
      this.actual = reg.f(this, datos);
      // Tope de fotogramas (gráfica integrada): el campamento y los paneles se mueven poco; el combate sube él solo a 60
      this.fps(reg.escena === "Batalla" ? 30 : 24);
      if (telon) { this.velo.classList.remove("cierra"); this.velo.classList.add("abre"); }
    } finally {
      this.ocupado = false;
    }
  }

  fps(n: number): void {
    try { this.juego?.loop.setFPSLimit(n); } catch { /* sin tope */ }
  }

  private tecla(e: KeyboardEvent): void {
    const t = e.target as HTMLElement | null;
    if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (this.raiz.querySelector(".hu-modal")) {
      if (e.key === "Escape") (this.raiz.querySelector(".hu-modal [data-cancelar]") as HTMLElement | null)?.click();
      return;
    }
    if (this.actual?.tecla?.(e)) { e.preventDefault(); return; }
    if (e.key === "f" || e.key === "F") { e.preventDefault(); void this.pantallaCompleta(); }
    else if (e.key === "m" || e.key === "M") this.avisar(sonido.alternar() ? "Sonido apagado" : "Sonido encendido", 1200);
  }

  async pantallaCompleta(): Promise<void> {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await this.raiz.requestFullscreen({ navigationUI: "hide" });
    } catch { this.avisar("Tu navegador no deja usar la pantalla completa aquí."); }
  }

  avisar(texto: string, ms = 2600, tipo: "" | "mal" | "bien" = ""): void {
    const a = h("div", { clase: `hu-aviso ${tipo}`, role: "status" }, texto);
    this.raiz.append(a);
    window.setTimeout(() => a.classList.add("fuera"), ms);
    window.setTimeout(() => a.remove(), ms + 400);
  }

  /** Muestra el error de una petición. Si la expedición avanzó en otra pestaña, recarga. */
  async fallo(err: unknown): Promise<void> {
    sonido.tocar("error");
    if (err instanceof ErrorHueste) {
      this.avisar(err.message, 3600, "mal");
      if (err.codigo === "paso_viejo" || err.codigo === "estado") { await this.refrescar(); await this.continuar(); }
    } else {
      this.avisar("Algo salió mal. Inténtalo otra vez.", 3600, "mal");
      console.error(err);
    }
  }

  /** Lleva a donde toca según la expedición en curso */
  async continuar(): Promise<void> {
    const e = this.exp;
    if (!e) return this.ir("campamento");
    if (e.estado === "despliegue" || e.estado === "botin" || e.estado === "hoguera" || e.estado === "evento") return this.ir("batalla", { reanudar: true });
    return this.ir("ruta");
  }

  /** Confirmación con sello de lacre. Devuelve true si se acepta. */
  confirmar(titulo: string, cuerpo: Node | string, aceptar = "Sellar", peligro = false): Promise<boolean> {
    return new Promise((res) => {
      const cerrar = (v: boolean) => { m.classList.add("fuera"); window.setTimeout(() => m.remove(), 220); res(v); };
      const m = h("div", { clase: "hu-modal", role: "dialog", "aria-modal": "true" },
        h("div", { clase: `hu-carta-sello ${peligro ? "peligro" : ""}` },
          h("h2", { clase: "hu-titulo" }, titulo),
          typeof cuerpo === "string" ? h("p", {}, cuerpo) : cuerpo,
          h("div", { clase: "hu-fila-botones" },
            boton("Volver", () => cerrar(false), "hu-btn-plano", "Esc"),
            boton(h("span", { clase: "hu-btn-txt" }, h("i", { clase: "hu-lacre" }), aceptar), () => { sonido.tocar("elige"); cerrar(true); }, "hu-btn-sello")),
        ));
      m.querySelector(".hu-btn-plano")?.setAttribute("data-cancelar", "");
      this.raiz.append(m);
      (m.querySelector(".hu-btn-sello") as HTMLElement)?.focus();
    });
  }
}
