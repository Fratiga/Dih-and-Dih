/* El campo de batalla. La hueste a la izquierda mirando a la derecha y los enemigos a la derecha, volteados.
   Cada bando: 4 casillas de vanguardia (cerca del centro) y 4 de retaguardia (detrás). La reserva entra andando desde el borde.
   Esta escena NO decide nada: coloca lo que manda el servidor y reproduce su registro de eventos (docs/hueste.sql, «El combate»). */
import Phaser from "phaser";
import { atlas, ANCHO, ALTO, fondo, dibujarDado } from "../arte.ts";
import { sonido } from "../audio.ts";
import type { Evento, UnidadCombate, DadoDef, UnidadDef } from "../tipos.ts";

const CARRIL_Y = [176, 198, 220, 242];
const relleno = (o: Phaser.GameObjects.Image, c: number) => o.setTint(c).setTintMode(Phaser.TintModes.FILL);
const sinRelleno = (o: Phaser.GameObjects.Image) => o.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
export function casilla(lado: number, fila: string, col: number): { x: number; y: number } {
  if (fila === "X") return { x: lado === 0 ? 34 + (col % 2) * 20 : ANCHO - 34 - (col % 2) * 20, y: 186 + Math.floor(col / 2) * 30 + (col % 2) * 8 };
  const y = CARRIL_Y[col] ?? 236;
  const dx = col * 13;
  if (lado === 0) return { x: (fila === "V" ? 214 : 138) - dx, y };
  return { x: (fila === "V" ? 266 : 342) + dx, y };
}

/* Dígitos de 3 × 5 (los números que saltan) */
const DIG: Record<string, string[]> = {
  "0": ["111", "101", "101", "101", "111"], "1": ["010", "110", "010", "010", "111"], "2": ["111", "001", "111", "100", "111"],
  "3": ["111", "001", "011", "001", "111"], "4": ["101", "101", "111", "001", "001"], "5": ["111", "100", "111", "001", "111"],
  "6": ["111", "100", "111", "101", "111"], "7": ["111", "001", "010", "010", "010"], "8": ["111", "101", "111", "101", "111"],
  "9": ["111", "101", "111", "001", "111"], "+": ["000", "010", "111", "010", "000"], "-": ["000", "000", "111", "000", "000"],
};

interface Figura {
  k: number; lado: number; u: string; nombre: string;
  cont: Phaser.GameObjects.Container; spr: Phaser.GameObjects.Image; sombra: Phaser.GameObjects.Ellipse;
  barra: Phaser.GameObjects.Graphics; iconos: Phaser.GameObjects.Container;
  vida: number; vmax: number; atq: number; fila: string; col: number; vivo: boolean; alto: number;
  barrera: boolean; vuela: boolean; veneno: boolean; aturdido: boolean;
  /** índice en el ejército (para la formación) */
  i?: number;
  /* movimiento libre: a dónde quiere ir (casa), con quién está trabado y su deriva */
  ancho: number; hx: number; hy: number; trabado: number; dx: number; dy: number; proxDeriva: number; velPaso: number; mira: number;
  /** a quién busca mientras espera su turno (solo presentación; el golpe real lo marca «trabado») */
  acecha: number;
}

export class Batalla extends Phaser.Scene {
  figuras = new Map<number, Figura>();
  velocidad = 1;
  saltar = false;
  pausa = false;
  private zona = "mravec";
  private dados: Phaser.GameObjects.Image[] = [];
  /** Durante el combate las tropas se mueven por el campo (solo es presentación: el resultado lo decidió el servidor) */
  libre = false;
  private reloj = 0;
  /** Modo formación: las figuras de la hueste se arrastran a otra casilla */
  private marcas: Phaser.GameObjects.GameObject[] = [];
  private arrastre: { f: Figura; x: number; y: number } | null = null;

  constructor() { super("Batalla"); }

  init(datos: { zona?: string }): void { this.zona = datos?.zona ?? "mravec"; }

  create(): void {
    const tx = this.textures;
    const clave = `f_${this.zona}`;
    if (!tx.exists(clave)) tx.addCanvas(clave, fondo(this.zona));
    if (!tx.exists("figuras") && atlas.v) {
      const t = tx.addImage("figuras", atlas.v.img)!;
      for (const [n, [x, y, w, h]] of Object.entries(atlas.v.cajas)) t.add(n, 0, x, y, w, h);
    }
    if (!tx.exists("px")) {
      const c = document.createElement("canvas"); c.width = c.height = 1;
      const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, 1, 1); tx.addCanvas("px", c);
    }
    if (!tx.exists("px2")) {
      const c = document.createElement("canvas"); c.width = c.height = 2;
      const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, 2, 2); tx.addCanvas("px2", c);
    }
    this.add.image(0, 0, clave).setOrigin(0).setDepth(-10);
    // polvo o espuma según la zona
    const color = this.zona === "mravec" ? [0xd8bc8a, 0xc4a06a] : this.zona === "genevia" ? [0xc8dcdc, 0xa8c0c0] : [0x5a7a4a, 0x3a5a2a];
    this.add.particles(0, 0, "px", {
      x: { min: 0, max: ANCHO }, y: { min: 150, max: ALTO }, lifespan: 4000, frequency: 260, quantity: 1,
      speedX: { min: 4, max: 14 }, speedY: { min: -3, max: 3 }, tint: color, alpha: { start: 0.8, end: 0 },
    }).setDepth(-5);
    this.cameras.main.fadeIn(400, 22, 20, 31);
    this.events.emit("lista");
  }

  /* --- el movimiento de cada fotograma --- */
  update(_t: number, dt: number): void {
    this.reloj += dt;
    const lista = [...this.figuras.values()];
    const vivos = lista.filter((f) => f.vivo && f.cont.visible);
    for (const f of vivos) {
      let tx = f.hx, ty = f.hy;
      if (this.libre) {
        // la deriva: cada uno se recoloca un poco de vez en cuando
        const cuerpo = f.fila === "V" && !f.vuela;
        if (this.reloj > f.proxDeriva) {
          f.proxDeriva = this.reloj + (700 + ((f.k * 977) % 1100)) / Math.max(1, this.velocidad);
          f.dx = (Math.random() - 0.5) * (f.fila === "R" ? 26 : 10);
          f.dy = (Math.random() - 0.5) * (f.fila === "R" ? 18 : 10);
          // el cuerpo a cuerpo que espera su turno no se queda mirando: busca al enemigo más cercano
          if (cuerpo && !f.trabado) {
            let mejor: Figura | undefined, md = 1e9;
            for (const o of vivos) {
              if (o.lado === f.lado || o.fila === "X") continue;
              const d = Math.hypot(o.cont.x - f.cont.x, (o.cont.y - f.cont.y) * 1.5) + (o.vuela ? 60 : 0);
              if (d < md) { md = d; mejor = o; }
            }
            f.acecha = mejor?.k ?? 0;
          }
        }
        const real = f.trabado ? this.figuras.get(f.trabado) : undefined;
        const busca = !real && f.acecha ? this.figuras.get(f.acecha) : undefined;
        const t = real && real.vivo && real.cont.visible ? real : busca && busca.vivo && busca.cont.visible ? busca : undefined;
        if (t) {
          // junto a su objetivo, del lado por el que viene (al que solo acecha le queda un paso de separación)
          const lado = Math.sign(f.cont.x - t.cont.x) || (f.lado === 0 ? -1 : 1);
          tx = t.cont.x + lado * ((f.ancho + t.ancho) * 0.32 + (t === real ? 3 : 9));
          ty = t.cont.y + ((f.k % 3) - 1) * 5;
        } else {
          if (f.trabado || f.acecha) { f.trabado = 0; f.acecha = 0; f.hx = f.cont.x; f.hy = f.cont.y; f.proxDeriva = 0; }
          tx = f.hx + f.dx; ty = f.hy + f.dy;
          if (f.vuela) { tx += Math.sin(this.reloj / 700 + f.k) * 12; ty += Math.cos(this.reloj / 900 + f.k) * 5; }
        }
        // no pisarse: se apartan de quien tengan encima
        for (const o of vivos) {
          if (o === f) continue;
          const ddx = f.cont.x - o.cont.x, ddy = (f.cont.y - o.cont.y) * 1.8;
          const d2 = ddx * ddx + ddy * ddy;
          const min = (f.ancho + o.ancho) * 0.3;
          if (d2 < min * min && d2 > 0.01) { const d = Math.sqrt(d2); tx += (ddx / d) * (min - d) * 0.9; ty += (ddy / d) * (min - d) * 0.4; }
        }
        tx = Math.max(18, Math.min(ANCHO - 18, tx));
        ty = Math.max(164, Math.min(250, ty));
      }
      const mx = tx - f.cont.x, my = ty - f.cont.y;
      const dist = Math.hypot(mx, my);
      const paso = (f.velPaso * this.velocidad * dt) / 1000;
      const anda = this.libre && dist > 1.2;
      if (anda) {
        const k = Math.min(1, paso / dist);
        f.cont.x += mx * k; f.cont.y += my * k;
        if (Math.abs(mx) > 1.5) f.mira = Math.sign(mx);
      }
      if (this.libre) {
        // mira hacia su objetivo si está trabado o acechando; si no, hacia donde anda o hacia el enemigo
        const t = this.figuras.get(f.trabado || f.acecha);
        const mira = t ? Math.sign(t.cont.x - f.cont.x) || f.mira : anda ? f.mira : f.lado === 0 ? 1 : -1;
        f.spr.setFlipX(mira < 0);
      }
      f.cont.setDepth(f.cont.y);
      // el paso (dos píxeles) o la respiración (uno), y los que vuelan flotan
      const fase = anda ? Math.floor(this.reloj / 90) % 2 : Math.floor((this.reloj + f.k * 137) / (600 + (f.k % 5) * 90)) % 2;
      f.spr.y = (f.vuela ? -4 + Math.round(Math.sin(this.reloj / 400 + f.k) * 2) : 0) - fase * (anda ? 2 : 1);
    }
  }

  /** Espera a que una figura llegue junto a su objetivo (con un tope, por si se queda atascada) */
  private llegar(a: Figura, t: Figura, tope = 700): Promise<void> {
    if (this.saltar) return Promise.resolve();
    return new Promise((res) => {
      const t0 = this.reloj;
      const mira = () => {
        const cerca = Math.abs(a.cont.x - t.cont.x) <= (a.ancho + t.ancho) * 0.32 + 6 && Math.abs(a.cont.y - t.cont.y) < 10;
        if (cerca || this.saltar || !t.vivo || this.reloj - t0 > tope / this.velocidad) return res();
        this.time.delayedCall(30, mira);
      };
      mira();
    });
  }

  /** Activa o quita el modo formación: casillas marcadas y figuras de la hueste que se arrastran */
  modoFormacion(si: boolean): void {
    for (const m of this.marcas) m.destroy();
    this.marcas = [];
    const propias = [...this.figuras.values()].filter((f) => f.lado === 0);
    if (!si) { for (const f of propias) this.input.setDraggable(f.spr, false); return; }
    for (const fila of ["V", "R"]) for (let c = 0; c < 4; c++) {
      const p = casilla(0, fila, c);
      this.marcas.push(this.add.rectangle(p.x, p.y + 1, 22, 6).setStrokeStyle(1, 0xdccba0, 0.45).setDepth(p.y - 1));
    }
    const nres = propias.filter((f) => f.fila === "X").length;
    for (let c = 0; c < nres; c++) {
      const p = casilla(0, "X", c);
      this.marcas.push(this.add.rectangle(p.x, p.y + 1, 18, 5, 0x140f14, 0.35).setStrokeStyle(1, 0x8c7b55, 0.6).setDepth(p.y - 1));
    }
    for (const f of propias) this.input.setDraggable(f.spr, true);
    this.input.off("dragstart").off("drag").off("dragend");
    this.input.on("dragstart", (_p: Phaser.Input.Pointer, obj: Phaser.GameObjects.Image) => {
      const f = propias.find((x) => x.spr === obj);
      if (!f) return;
      this.arrastre = { f, x: f.cont.x, y: f.cont.y };
      f.cont.setDepth(999);
      this.events.emit("ficha", null);
    });
    this.input.on("drag", (p: Phaser.Input.Pointer) => {
      if (!this.arrastre) return;
      this.arrastre.f.cont.setPosition(p.worldX, p.worldY + this.arrastre.f.alto * 0.4);
    });
    this.input.on("dragend", () => {
      const a = this.arrastre;
      this.arrastre = null;
      if (!a) return;
      const f = a.f;
      // la casilla más cercana (del campo o de la reserva)
      let mejor: { fila: string; col: number; d: number } | null = null;
      const candidatas: { fila: string; col: number }[] = [];
      for (const fila of ["V", "R"]) for (let c = 0; c < 4; c++) candidatas.push({ fila, col: c });
      for (let c = 0; c < nres; c++) candidatas.push({ fila: "X", col: c });
      for (const cd of candidatas) {
        const p = casilla(0, cd.fila, cd.col);
        const d = Math.hypot(p.x - f.cont.x, (p.y - f.cont.y) * 1.4);
        if (d < 30 && (!mejor || d < mejor.d)) mejor = { ...cd, d };
      }
      const otro = mejor ? propias.find((o) => o !== f && o.fila === mejor!.fila && o.col === mejor!.col) : undefined;
      // a una casilla vacía de la reserva no se va (la reserva solo cambia por intercambio)
      if (!mejor || (mejor.fila === "X" && !otro)) {
        this.tweens.add({ targets: f.cont, x: a.x, y: a.y, duration: 140, ease: "Quad.out" });
        sonido.tocar("error");
        return;
      }
      if (otro) {
        otro.fila = f.fila; otro.col = f.col;
        const po = casilla(0, otro.fila, otro.col);
        this.tweens.add({ targets: otro.cont, x: po.x, y: po.y, alpha: otro.fila === "X" ? 0.75 : 1, duration: 160, ease: "Quad.out" });
        otro.hx = po.x; otro.hy = po.y;
      }
      f.fila = mejor.fila; f.col = mejor.col;
      const pf = casilla(0, f.fila, f.col);
      this.tweens.add({ targets: f.cont, x: pf.x, y: pf.y, alpha: f.fila === "X" ? 0.75 : 1, duration: 120, ease: "Quad.out" });
      f.hx = pf.x; f.hy = pf.y;
      f.cont.setDepth(pf.y);
      sonido.tocar("dadoCae");
      this.events.emit("formacion");
    });
  }

  /** La formación tal como está en el campo, para mandarla al servidor */
  formacion(): { campo: { i: number; f: "V" | "R"; c: number }[]; reserva: number[] } {
    const propias = [...this.figuras.values()].filter((f) => f.lado === 0 && f.i !== undefined);
    return {
      campo: propias.filter((f) => f.fila !== "X").map((f) => ({ i: f.i!, f: f.fila as "V" | "R", c: f.col })),
      reserva: propias.filter((f) => f.fila === "X").sort((a, b) => a.col - b.col).map((f) => f.i!),
    };
  }

  /** La carga: al empezar el combate, las dos huestes avanzan hacia el centro */
  cargar(): void {
    this.libre = true;
    for (const f of this.figuras.values()) {
      if (f.fila === "V" && !f.vuela) f.hx += f.lado === 0 ? 26 : -26;
      else f.hx += f.lado === 0 ? 10 : -10;
      f.proxDeriva = this.reloj + 600;
    }
  }

  /* --- utilidades --- */
  aPantalla(x: number, y: number): { x: number; y: number } {
    const r = this.game.canvas.getBoundingClientRect();
    return { x: r.left + (x / ANCHO) * r.width, y: r.top + (y / ALTO) * r.height };
  }

  private espera(ms: number): Promise<void> {
    if (this.saltar) return Promise.resolve();
    return new Promise((res) => {
      const tick = () => {
        if (this.saltar) return res();
        if (this.pausa) { this.time.delayedCall(80, tick); return; }
        this.time.delayedCall(Math.max(10, ms / this.velocidad), () => res());
      };
      tick();
    });
  }

  private numeroTex(texto: string, color: string): string {
    const clave = `n_${texto}_${color}`;
    if (this.textures.exists(clave)) return clave;
    const w = texto.length * 4 + 1, h = 7;
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    const g = cv.getContext("2d")!;
    const pinta = (dx: number, dy: number, c: string) => {
      g.fillStyle = c;
      [...texto].forEach((ch, i) => DIG[ch]?.forEach((f, j) => [...f].forEach((b, x) => { if (b === "1") g.fillRect(1 + i * 4 + x + dx, 1 + j + dy, 1, 1); })));
    };
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) pinta(dx, dy, "#140f14");
    pinta(0, 0, color);
    this.textures.addCanvas(clave, cv);
    return clave;
  }

  flotar(x: number, y: number, texto: string, color: string, escala = 2): void {
    const im = this.add.image(x, y, this.numeroTex(texto, color)).setScale(escala).setDepth(900);
    this.tweens.add({ targets: im, y: y - 16, duration: 700 / this.velocidad, ease: "Cubic.out" });
    this.tweens.add({ targets: im, alpha: 0, delay: 450 / this.velocidad, duration: 350 / this.velocidad, onComplete: () => im.destroy() });
  }

  private pintarBarra(f: Figura, destello = false): void {
    const g = f.barra;
    g.clear();
    const w = 18;
    const x = -w / 2, y = 2;
    g.fillStyle(0x140f14, 1).fillRect(x - 1, y - 1, w + 2, 4);
    g.fillStyle(0x3a2a2e, 1).fillRect(x, y, w, 2);
    const p = Math.max(0, Math.min(1, f.vida / Math.max(1, f.vmax)));
    const col = destello ? 0xffffff : f.lado === 0 ? (p > 0.5 ? 0x8fb86a : p > 0.25 ? 0xd8b25a : 0xc4562e) : (p > 0.5 ? 0xc46a5c : 0xc4562e);
    g.fillStyle(col, 1).fillRect(x, y, Math.max(p > 0 ? 1 : 0, Math.round(w * p)), 2);
    if (f.barrera) { g.fillStyle(0x8fe8ff, 1).fillRect(x - 1, y - 2, w + 2, 1); }
  }

  private pintarIconos(f: Figura): void {
    f.iconos.removeAll(true);
    const ic: [number, number][] = [];
    if (f.veneno) ic.push([0x96e66e, 0]);
    if (f.aturdido) ic.push([0xfae29a, 1]);
    if (f.vuela && f.fila === "V") ic.push([0xd8d0e8, 2]);
    ic.forEach(([c, tipo], i) => {
      const x = -6 + i * 6;
      const r = this.add.rectangle(x, 0, tipo === 1 ? 3 : 2, tipo === 1 ? 3 : 4, c).setStrokeStyle(1, 0x140f14);
      f.iconos.add(r);
      if (tipo === 1) this.tweens.add({ targets: r, angle: 360, duration: 900, repeat: -1 });
    });
  }

  /* --- montar figuras --- */
  crear(u: UnidadCombate | { k: number; lado: number; u: string; nombre: string; atq: number; vida: number; vmax: number; fila: string; col: number; barrera?: boolean; vuela?: boolean },
    entra: "aparece" | "anda" | "cae" = "aparece", retraso = 0): Figura {
    const vieja = this.figuras.get(u.k);
    if (vieja) vieja.cont.destroy();
    const pos = casilla(u.lado, u.fila, u.col);
    const cont = this.add.container(pos.x, pos.y).setDepth(pos.y);
    const frame = atlas.v?.cajas[u.u] ? u.u : "legionario";
    const h = atlas.v?.cajas[frame]?.[3] ?? 40;
    const w = atlas.v?.cajas[frame]?.[2] ?? 40;
    const sombra = this.add.ellipse(0, 0, Math.min(w * 0.7, 46), 6, 0x140f14, 0.45);
    const spr = this.add.image(0, 0, "figuras", frame).setOrigin(0.5, 1).setFlipX(u.lado === 1);
    const barra = this.add.graphics();
    const iconos = this.add.container(0, -h - 3);
    cont.add([sombra, spr, barra, iconos]);
    const f: Figura = { k: u.k, lado: u.lado, u: u.u, nombre: u.nombre, cont, spr, sombra, barra, iconos, vida: u.vida, vmax: u.vmax, atq: u.atq,
      fila: u.fila, col: u.col, vivo: true, alto: h, barrera: !!u.barrera, vuela: !!u.vuela, veneno: false, aturdido: false,
      ancho: w, hx: pos.x, hy: pos.y, trabado: 0, acecha: 0, dx: 0, dy: 0, proxDeriva: 0, velPaso: 34 + (this.registry.get("vel_" + u.u) ?? 4) * 3, mira: u.lado === 0 ? 1 : -1 };
    this.figuras.set(u.k, f);
    this.pintarBarra(f);
    this.pintarIconos(f);
    spr.setInteractive();
    spr.on("pointerover", () => this.events.emit("ficha", f.k));
    spr.on("pointerout", () => this.events.emit("ficha", null));
    if (entra === "anda") {
      cont.x = u.lado === 0 ? -30 : ANCHO + 30;
      if (!this.libre) this.tweens.add({ targets: cont, x: pos.x, duration: 450 / this.velocidad, ease: "Quad.out", delay: retraso });
    } else if (entra === "cae") {
      cont.y = pos.y - 60; cont.alpha = 0;
      this.tweens.add({ targets: cont, y: pos.y, alpha: 1, duration: 320, ease: "Bounce.out", delay: retraso });
    } else {
      cont.alpha = 0;
      this.tweens.add({ targets: cont, alpha: 1, duration: 200, delay: retraso });
    }
    return f;
  }

  limpiar(): void {
    this.libre = false;
    for (const f of this.figuras.values()) f.cont.destroy();
    this.figuras.clear();
    for (const d of this.dados) d.destroy();
    this.dados = [];
  }

  /** Coloca un ejército sin combate (la vista previa del despliegue). Lo que no cabe queda fuera (reserva). */
  colocar(lado: number, lista: { u: string; atq?: number; vida?: number }[], cat: Record<string, UnidadDef>, desdeK: number, entra: "aparece" | "anda" | "cae" = "aparece"): { k: number; u: string; reserva: boolean }[] {
    const ocupadas = new Set<string>();
    const res: { k: number; u: string; reserva: boolean }[] = [];
    lista.forEach((s, i) => {
      const d = cat[s.u];
      if (!d) return;
      let sitio: { fila: string; col: number } | null = null;
      for (const fila of d.fila === "V" ? ["V", "R"] : ["R", "V"]) {
        for (let c = 0; c < 4 && !sitio; c++) if (!ocupadas.has(fila + c)) sitio = { fila, col: c };
        if (sitio) break;
      }
      const k = desdeK + i;
      const reserva = !sitio;
      if (!sitio) sitio = { fila: "X", col: res.filter((x) => x.reserva).length };
      else ocupadas.add(sitio.fila + sitio.col);
      const sit = sitio;
      // todas se crean ya (la formación tiene que estar completa desde el principio); solo la entrada va escalonada
      const f = this.crear({ k, lado, u: s.u, nombre: d.nombre, atq: d.atq + (s.atq ?? 0), vida: d.vida + (s.vida ?? 0), vmax: d.vida + (s.vida ?? 0),
        fila: sit.fila, col: sit.col, barrera: !!d.rasgos.barrera, vuela: !!d.rasgos.vuela }, entra, i * 70);
      f.i = i;
      if (reserva) this.time.delayedCall(i * 70 + 340, () => f.cont.setAlpha(0.75));
      res.push({ k, u: s.u, reserva });
    });
    return res;
  }

  /* --- los dados --- */
  async lanzarDados(lista: { def: DadoDef; valor: number }[], solo: number[] | null = null): Promise<void> {
    if (solo === null) { for (const d of this.dados) d.destroy(); this.dados = []; }
    const n = lista.length;
    const base = ANCHO / 2 - (n - 1) * 22;
    const promesas = lista.map((d, i) => new Promise<void>((res) => {
      if (solo !== null && !solo.includes(i)) return res();
      const clave = (v: number, gi: number) => {
        const c = `d_${d.def.id}_${v}_${gi}`;
        if (!this.textures.exists(c)) this.textures.addCanvas(c, dibujarDado(d.def.id, d.def.caras, v, gi));
        return c;
      };
      const destino = { x: base + i * 44, y: 252 };
      const im = this.dados[i] ?? this.add.image(-20, 200, clave(1, 0)).setDepth(800);
      this.dados[i] = im;
      im.setPosition(-20 - i * 18, 180 + i * 6).setAlpha(1).setScale(1);
      sonido.tocar("dado");
      let tick = 0;
      const cambio = this.time.addEvent({ delay: 55, loop: true, callback: () => {
        tick++;
        im.setTexture(clave(1 + Math.floor(Math.random() * d.def.caras), tick % 4));
      } });
      this.tweens.chain({
        targets: im,
        tweens: [
          { x: destino.x - 70, y: destino.y - 34, duration: 260, ease: "Quad.out" },
          { x: destino.x - 34, y: destino.y, duration: 200, ease: "Quad.in", onComplete: () => sonido.tocar("dadoCae") },
          { x: destino.x - 12, y: destino.y - 12, duration: 160, ease: "Quad.out" },
          { x: destino.x - 2, y: destino.y, duration: 140, ease: "Quad.in" },
          { x: destino.x, y: destino.y - 3, duration: 80, ease: "Quad.out" },
          { x: destino.x, y: destino.y, duration: 80, ease: "Quad.in", onComplete: () => {
            cambio.remove();
            im.setTexture(clave(d.valor, 0));
            sonido.tocar("dadoCae");
            this.tweens.add({ targets: im, scale: { from: 1.25, to: 1 }, duration: 160, ease: "Back.out" });
            res();
          } },
        ],
        delay: (solo ? solo.indexOf(i) : i) * 90,
      });
    }));
    await Promise.all(promesas);
  }

  fijarDado(i: number, fijo: boolean): void {
    const d = this.dados[i];
    if (!d) return;
    d.setTint(fijo ? 0xdccba0 : 0xffffff);
    this.tweens.add({ targets: d, y: fijo ? 246 : 252, duration: 120, ease: "Quad.out" });
  }

  posDado(i: number): { x: number; y: number } | null {
    const d = this.dados[i];
    return d ? this.aPantalla(d.x, d.y) : null;
  }

  /* --- reproducir el combate --- */
  async reproducir(unidades: UnidadCombate[], eventos: Evento[], alEvento?: (e: Evento) => void, final?: { k: number; estado: string; vida: number; vmax: number }[]): Promise<void> {
    this.limpiar();
    this.saltar = false;
    for (const u of unidades) if (u.estado === "campo") this.crear(u, "aparece");
    await this.espera(300);
    this.cargar();
    await this.espera(500);
    const golpeAnterior = new Map<number, number>();
    for (const e of eventos) {
      if (this.saltar) break;
      alEvento?.(e);
      await this.evento(e, golpeAnterior);
    }
    if (this.saltar) {
      // saltar: se aplica el estado final de golpe (los caídos fuera, la vida de los que quedan)
      this.saltar = false;
      for (const u of final ?? []) {
        const f = this.figuras.get(u.k);
        if (!f) continue;
        if (u.estado !== "campo") { f.cont.setVisible(false); f.vivo = false; }
        else { f.vida = u.vida; f.vmax = u.vmax; this.pintarBarra(f); }
      }
    }
  }

  private async evento(e: Evento, previo: Map<number, number>): Promise<void> {
    const tipo = e[0] as string;
    const f = (k: unknown) => this.figuras.get(Number(k));
    switch (tipo) {
      case "R": {
        sonido.tocar("paso");
        await this.espera(260);
        break;
      }
      case "E": {
        const [, k, fila, col, u, atq, vida, vmax, lado, nombre] = e as [string, number, string, number, string, number, number, number, number, string];
        const d = { k, lado, u, nombre, atq, vida, vmax, fila, col };
        this.crear(d, "anda");
        sonido.tocar("entra");
        await this.espera(300);
        break;
      }
      case "A": {
        const a = f(e[1]), t = f(e[2]);
        if (!a || !t) break;
        previo.set(t.k, t.vida);
        const cuerpo = a.fila === "V" && !a.vuela;
        if (cuerpo) {
          // cuerpo a cuerpo: corre hasta su objetivo, se traba con él y golpea
          a.trabado = t.k;
          await this.llegar(a, t);
          const d0 = Math.sign(t.cont.x - a.cont.x) || (a.lado === 0 ? 1 : -1);
          this.tweens.add({ targets: a.spr, x: -d0 * 2, duration: 70 / this.velocidad, ease: "Quad.out" });
          await this.espera(70);
          this.tweens.add({ targets: a.spr, x: d0 * 6, duration: 70 / this.velocidad, ease: "Quad.in", yoyo: true, onComplete: () => { a.spr.x = 0; } });
          await this.espera(80);
        } else {
          // a distancia: se recoloca un poco antes de disparar
          if (this.libre) { a.dy = (Math.random() - 0.5) * 14; a.proxDeriva = this.reloj + 1200; }
          // a distancia o volando: un proyectil
          const dir = Math.sign(t.cont.x - a.cont.x) || (a.lado === 0 ? 1 : -1);
          const p = this.add.image(a.cont.x + dir * 8, a.cont.y - a.alto * 0.6, "px2").setTint(a.lado === 0 ? 0xfae29a : 0xc4562e).setDepth(850);
          this.tweens.add({ targets: a.spr, x: -dir * 2, duration: 80 / this.velocidad, yoyo: true });
          await new Promise<void>((res) => this.tweens.add({ targets: p, x: t.cont.x, y: t.cont.y - t.alto * 0.5, duration: Math.max(40, 220 / this.velocidad), ease: "Quad.in",
            onComplete: () => { p.destroy(); res(); } }));
        }
        // el impacto
        const flag = e[4];
        if (flag === "barrera") sonido.tocar("escudo"); else sonido.tocar(Number(e[3]) >= 5 ? "golpeFuerte" : "golpe");
        relleno(t.spr, 0xffffff);
        this.time.delayedCall(70, () => sinRelleno(t.spr));
        const empuje = Math.sign(t.cont.x - a.cont.x) || 1;
        this.tweens.add({ targets: t.spr, x: empuje * 3, duration: 50, yoyo: true, onComplete: () => { t.spr.x = 0; } });
        this.add.particles(t.cont.x, t.cont.y - t.alto * 0.5, "px", { speed: { min: 20, max: 60 }, lifespan: 260, quantity: 6, emitting: false, tint: [0xffffff, 0xfae29a] })
          .setDepth(860).explode(6);
        if (Number(e[3]) >= 6) this.cameras.main.shake(90, 0.006);
        await this.espera(160);
        break;
      }
      case "V": {
        const t = f(e[1]);
        if (!t) break;
        const antes = previo.get(t.k) ?? t.vida;
        const ahora = Math.max(0, Number(e[2]));
        const dano = antes - ahora;
        t.vida = ahora;
        this.pintarBarra(t, true);
        this.time.delayedCall(80, () => this.pintarBarra(t));
        if (dano > 0) this.flotar(t.cont.x, t.cont.y - t.alto - 4, String(dano), "#f2e6c8");
        else this.flotar(t.cont.x, t.cont.y - t.alto - 4, "0", "#8fe8ff");
        await this.espera(220);
        break;
      }
      case "D": {
        const t = f(e[1]);
        if (!t) break;
        const causa = String(e[3]);
        const col = causa === "veneno" ? "#96e66e" : causa === "agotamiento" ? "#a8a0b8" : causa === "espinas" ? "#e6dcc0" : "#f2a24a";
        sonido.tocar(causa === "veneno" ? "veneno" : "golpe", 0.7);
        t.vida = Math.max(0, Number(e[4]));
        relleno(t.spr, causa === "veneno" ? 0x96e66e : 0xf2a24a);
        this.time.delayedCall(80, () => sinRelleno(t.spr));
        this.pintarBarra(t);
        this.flotar(t.cont.x, t.cont.y - t.alto - 4, String(e[2]), col);
        await this.espera(causa === "agotamiento" ? 90 : 200);
        break;
      }
      case "C": {
        const t = f(e[1]);
        if (!t) break;
        t.vida = Number(e[3]);
        this.pintarBarra(t);
        sonido.tocar("cura");
        this.add.particles(t.cont.x, t.cont.y - 4, "px", { speedY: { min: -40, max: -20 }, speedX: { min: -8, max: 8 }, lifespan: 500, quantity: 8, emitting: false, tint: 0x8fb86a })
          .setDepth(860).explode(8);
        this.flotar(t.cont.x, t.cont.y - t.alto - 4, "+" + e[2], "#8fb86a");
        await this.espera(260);
        break;
      }
      case "M": {
        const t = f(e[1]);
        if (!t) break;
        t.vivo = false;
        sonido.tocar("muere");
        const em = this.add.particles(t.cont.x, t.cont.y - t.alto / 2, "px", {
          speed: { min: 10, max: 50 }, angle: { min: 200, max: 340 }, gravityY: 120, lifespan: 700, quantity: 18, emitting: false,
          tint: t.lado === 0 ? [0xdccba0, 0x8c7b55, 0x140f14] : [0xc46a5c, 0x8e2f2f, 0x140f14],
        }).setDepth(870);
        em.explode(18);
        this.tweens.add({ targets: t.cont, alpha: 0, y: t.cont.y + 2, duration: 380 / this.velocidad, onComplete: () => t.cont.setVisible(false) });
        await this.espera(380);
        break;
      }
      case "N": {
        const t = f(e[1]);
        if (!t) break;
        t.vivo = true; t.vida = Number(e[2]);
        t.cont.setVisible(true);
        this.tweens.add({ targets: t.cont, alpha: 1, duration: 200 });
        this.pintarBarra(t);
        sonido.tocar("cura");
        this.add.particles(t.cont.x, t.cont.y, "px", { speedY: { min: -60, max: -30 }, lifespan: 700, quantity: 14, emitting: false, tint: [0xfae29a, 0xf2a24a] })
          .setDepth(860).explode(14);
        await this.espera(380);
        break;
      }
      case "S": {
        const t = f(e[1]);
        if (!t) break;
        const s = String(e[2]);
        if (s === "barrera_rota") { t.barrera = false; this.pintarBarra(t); sonido.tocar("escudo"); }
        else if (s === "aturdido") { t.aturdido = true; sonido.tocar("aturde"); }
        else if (s === "pierde_turno") { t.aturdido = false; this.tweens.add({ targets: t.spr, angle: { from: -4, to: 4 }, duration: 80, yoyo: true, repeat: 1, onComplete: () => t.spr.setAngle(0) }); }
        else if (s === "veneno") { t.veneno = true; }
        else if (s === "vuela") { t.vuela = true; }
        this.pintarIconos(t);
        await this.espera(s === "pierde_turno" ? 260 : 120);
        break;
      }
      case "B": {
        const t = f(e[1]);
        if (!t) break;
        t.atq = Number(e[2]); t.vida = Number(e[3]); t.vmax = Number(e[4]);
        this.pintarBarra(t);
        this.tweens.add({ targets: t.spr, scale: { from: 1.15, to: 1 }, duration: 220 });
        this.flotar(t.cont.x, t.cont.y - t.alto - 4, "+1", "#c8a25c");
        await this.espera(200);
        break;
      }
      case "H": {
        const a = f(e[1]);
        if (a) this.tweens.add({ targets: a.spr, scaleY: 1.15, scaleX: 0.92, duration: 110 / this.velocidad, yoyo: true });
        sonido.tocar(e[2] === "cura" || e[2] === "purifica" || e[2] === "cuerno" ? "cura" : e[2] === "marea" || e[2] === "podredumbre" || e[2] === "aliento" ? "golpeFuerte" : "elige");
        if (e[2] === "marea" || e[2] === "podredumbre") this.cameras.main.shake(260, 0.008);
        await this.espera(340);
        break;
      }
      case "X": {
        await this.espera(200);
        break;
      }
    }
  }
}
