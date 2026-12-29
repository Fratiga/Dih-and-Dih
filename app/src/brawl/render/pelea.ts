/* Brawl: escena de combate en Phaser 4. Solo dibuja: las reglas están en sim/partida.ts.
   Fases 1 y 2: figuras simples en lugar de personajes (el arte de verdad llega en la fase 3).
   La simulación avanza a 60 ticks fijos por segundo, separada del ritmo de dibujo. */
import Phaser from "phaser";
import type { Partida } from "../sim/partida.ts";
import type { Evento, Luchador } from "../sim/tipos.ts";
import { U } from "../sim/cfg.ts";
import { leer, pausaPulsada } from "../entrada/controles.ts";
import type { Fuente } from "../entrada/controles.ts";
import { anchoTexto, dibujarTexto } from "./letra.ts";
import { IABasica } from "../ia/basica.ts";
import { ARTE, usarMomento, usarRivales } from "../arte/indice.ts";
import { dibujarHudEledar, dibujarMundoEledar, dibujarProyectilEledar } from "./eledar-efectos.ts";
import { dibujarHudRyn, dibujarMundoRyn, dibujarProyectilRyn } from "./ryn-efectos.ts";
import { dibujarHudDarian, dibujarMundoDarian, dibujarProyectilDarian } from "./darian-efectos.ts";
import { contornear, crearLienzos } from "../arte/pixel.ts";
import { EFECTOS, crearTexturasEfectos } from "./efectos-px.ts";
import { SON, sonidoGolpe } from "./sonido.ts";
import type { Lienzos } from "../arte/pixel.ts";
import type { NivelIA } from "../ia/basica.ts";

export const COLORES = [0xd9483b, 0x3b7dd9, 0x4fae5a, 0xe0a83a];
export const COLORES_CSS = ["#d9483b", "#3b7dd9", "#4fae5a", "#e0a83a"];
const OSCURO = 0x0b0a10;
const MS_TICK = 1000 / 60;

export interface DatosPelea {
  partida: Partida;
  fuentes: Fuente[];
  nombres: string[];
  entrenamiento: boolean;
  alTerminar: (p: Partida) => void;
  alPausar: () => void;
  /* Escenario en 3D (fondo3d/motor.ts): va debajo, se dibuja con la cámara de Phaser */
  fondo?: { dibujar(scrollX: number, scrollY: number, ox: number, oy: number): void; reanudar(): void } | null;
}

const hex = (c: number) => "#" + c.toString(16).padStart(6, "0");
const aclarar = (c: number, k: number) => {
  const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
  const f = (v: number) => Math.round(v + (255 - v) * k);
  return (f(r) << 16) | (f(g) << 8) | f(b);
};

/* Texto en la letra de píxeles, redibujado solo cuando cambia */
class TextoPixel {
  private tex: Phaser.Textures.CanvasTexture;
  img: Phaser.GameObjects.Image;
  private actual = "";
  private static n = 0;
  constructor(escena: Phaser.Scene, x: number, y: number, w: number, h: number, ox = 0, oy = 0) {
    const clave = `brawl-txt-${TextoPixel.n++}`;
    this.tex = escena.textures.createCanvas(clave, w, h)!;
    this.img = escena.add.image(x, y, clave).setOrigin(ox, oy).setScrollFactor(0);
  }
  poner(s: string, color: string, esc = 1, alinear: "izq" | "centro" | "der" = "izq", sombra = "#0b0a10"): this {
    const k = `${s}|${color}|${esc}|${alinear}`;
    if (k === this.actual) return this;
    this.actual = k;
    const ctx = this.tex.getContext();
    ctx.clearRect(0, 0, this.tex.width, this.tex.height);
    const w = anchoTexto(s, esc);
    const x = alinear === "izq" ? 0 : alinear === "centro" ? Math.floor((this.tex.width - w) / 2) : this.tex.width - w - esc;
    dibujarTexto(ctx, s, x, 0, color, esc, sombra);
    this.tex.refresh();
    return this;
  }
}

interface Ficha { marco: Phaser.GameObjects.Graphics; nombre: TextoPixel; porc: TextoPixel }

export class EscenaPelea extends Phaser.Scene {
  private d!: DatosPelea;
  private p!: Partida;
  private acumulado = 0;
  private cuenta = 0;               // fotogramas de la cuenta atrás inicial
  private finTicks = -1;
  pausado = false;
  verCajas = false;
  verDatos = false;
  private gLuchadores: Phaser.GameObjects.Graphics[] = [];
  private gEfectos!: Phaser.GameObjects.Graphics;
  private gHud!: Phaser.GameObjects.Graphics;
  private marcas: TextoPixel[] = [];
  private fichas: Ficha[] = [];
  private textoCentro!: TextoPixel;
  private textoReloj!: TextoPixel;
  private textoDatos: TextoPixel[] = [];
  private chispas!: Phaser.GameObjects.Particles.ParticleEmitter;
  private polvo!: Phaser.GameObjects.Particles.ParticleEmitter;
  private estallido!: Phaser.GameObjects.Particles.ParticleEmitter;
  private destellos: { x: number; y: number; r: number; vida: number; max: number; color: number; anillo: boolean }[] = [];
  private efectosPx: { img: Phaser.GameObjects.Image; tipo: string; t: number }[] = [];
  private inicioGolpe: number[] = [];                 // tick en que cada luchador recibió el último golpe (destello breve)
  private avisoCentro = { texto: "", vida: 0, color: "#f4efe6" };
  private oscurecer = 0;
  private vineta: { strength: number } | null = null;
  private ias: (IABasica | null)[] = [];
  private sprites: ({ img: Phaser.GameObjects.Image; tex: Phaser.Textures.CanvasTexture; lz: Lienzos } | null)[] = [];
  private retratos: ({ img: Phaser.GameObjects.Image; tex: Phaser.Textures.CanvasTexture } | null)[] = [];
  private static nTex = 0;

  constructor() { super("pelea"); }

  init(d: DatosPelea): void {
    this.d = d; this.p = d.partida;
    this.acumulado = 0; this.cuenta = d.entrenamiento ? 0 : 150; this.finTicks = -1; this.pausado = false;
    this.ias = d.fuentes.map((f) => (f.startsWith("ia") ? new IABasica(Number(f.slice(2)) as NivelIA) : null));
    this.sprites = []; this.retratos = [];
    this.gLuchadores = []; this.marcas = []; this.fichas = []; this.textoDatos = []; this.destellos = []; this.efectosPx = [];
  }

  create(): void {
    const esc = this.p.cfg.escenario;
    if (!this.d.fondo) this.cameras.main.setBackgroundColor(esc.colores?.cielo ?? "#1d2433");
    try {
      const v = (this.cameras.main as unknown as { filters: { internal: { addVignette: (x: number, y: number, r: number, s: number) => { strength: number } } } }).filters.internal.addVignette(0.5, 0.5, 0.9, 0.3);
      this.vineta = v;
    } catch { this.vineta = null; }
    this.dibujarEscenario();

    crearTexturasEfectos(this);
    if (!this.textures.exists("brawl-px")) {
      const t = this.textures.createCanvas("brawl-px", 2, 2)!;
      const c = t.getContext(); c.fillStyle = "#ffffff"; c.fillRect(0, 0, 2, 2); t.refresh();
    }
    const base = { lifespan: { min: 180, max: 420 }, speed: { min: 60, max: 240 }, angle: { min: 0, max: 360 }, scale: { start: 1.2, end: 0 }, emitting: false };
    this.chispas = this.add.particles(0, 0, "brawl-px", { ...base, tint: [0xffffff, 0xfff1b8, 0xffd27a], gravityY: 200 }).setDepth(30);
    this.polvo = this.add.particles(0, 0, "brawl-px", { ...base, speed: { min: 20, max: 70 }, angle: { min: 200, max: 340 }, tint: [0xc9c2b4, 0x9a9384], gravityY: -20, lifespan: { min: 200, max: 380 } }).setDepth(9);
    this.estallido = this.add.particles(0, 0, "brawl-px", { ...base, speed: { min: 150, max: 520 }, scale: { start: 2.2, end: 0 }, lifespan: { min: 300, max: 700 }, tint: [0xffffff, 0xffe08a, 0xff8a5a] }).setDepth(31);

    this.p.luchadores.forEach((l, i) => {
      this.gLuchadores.push(this.add.graphics().setDepth(10 + i));
      const arte = ARTE[l.pj];
      if (arte) {
        const clave = `brawl-pj-${EscenaPelea.nTex++}`;
        const tex = this.textures.createCanvas(clave, arte.ANCHO, arte.ALTO)!;
        const img = this.add.image(0, 0, clave).setOrigin(arte.OX / arte.ANCHO, arte.OY / arte.ALTO).setDepth(10 + i);
        this.sprites.push({ img, tex, lz: crearLienzos(arte.ANCHO, arte.ALTO) });
      } else this.sprites.push(null);
      this.marcas.push(new TextoPixel(this, 0, 0, 16, 9, 0.5, 1).poner(`J${i + 1}`, hex(COLORES[i]), 1, "centro"));
      this.marcas[i].img.setScrollFactor(1).setDepth(20);
      this.textoDatos.push(new TextoPixel(this, 0, 0, 120, 9, 0.5, 1));
      this.textoDatos[i].img.setScrollFactor(1).setDepth(21);
    });
    this.gEfectos = this.add.graphics().setDepth(25);
    this.gHud = this.add.graphics().setDepth(40).setScrollFactor(0);
    const n = this.p.luchadores.length;
    const ancho = 148, hueco = 8, x0 = Math.round((640 - (n * ancho + (n - 1) * hueco)) / 2);
    for (let i = 0; i < n; i++) {
      const x = x0 + i * (ancho + hueco);
      const marco = this.add.graphics().setDepth(40).setScrollFactor(0);
      marco.setPosition(x, 306);
      const nombre = new TextoPixel(this, x + 8, 312, 132, 9);
      nombre.img.setDepth(41);
      nombre.poner(`J${i + 1} ${this.d.nombres[i]}`, "#f4efe6");
      const porc = new TextoPixel(this, x + ancho - 8, 323, 90, 22, 1, 0);
      porc.img.setDepth(41);
      this.fichas.push({ marco, nombre, porc });
      const arte = ARTE[this.p.luchadores[i].pj];
      if (arte) {
        const clave = `brawl-ret-${EscenaPelea.nTex++}`;
        const tex = this.textures.createCanvas(clave, 32, 32)!;
        const img = this.add.image(x + ancho - 36, 288, clave).setOrigin(0, 0).setDepth(41).setScrollFactor(0);
        this.retratos.push({ img, tex });
      } else this.retratos.push(null);
    }
    this.textoCentro = new TextoPixel(this, 320, 140, 400, 40, 0.5, 0.5);
    this.textoCentro.img.setDepth(50);
    this.textoReloj = new TextoPixel(this, 320, 8, 80, 16, 0.5, 0);
    this.textoReloj.img.setDepth(41);
    this.dibujarTodo();
  }

  /* ---------- Escenario (se dibuja una vez) ---------- */

  private dibujarEscenario(): void {
    if (this.d.fondo) return;   // el escenario en 3D ya dibuja sus plataformas
    const e = this.p.cfg.escenario;
    const col = e.colores ?? { cielo: "#1d2433", fondo: "#2a3246", suelo: "#5a5f6e", borde: "#8a90a0" };
    const n = (s: string) => parseInt(s.slice(1), 16);
    const g = this.add.graphics().setDepth(0);
    // fondo: dos franjas de siluetas planas, sin degradados
    g.fillStyle(n(col.fondo), 1);
    for (let x = -40; x < 700; x += 70) g.fillRect(x, 150 + ((x * 37) % 40), 52, 260);
    g.fillStyle(aclarar(n(col.fondo), 0.06), 1);
    for (let x = -10; x < 700; x += 110) g.fillRect(x, 200 + ((x * 13) % 30), 84, 200);
    for (const pl of e.plataformas) {
      if (pl.tipo === "solida") {
        g.fillStyle(n(col.suelo), 1).fillRect(pl.x, pl.y, pl.w, pl.h);
        g.fillStyle(n(col.borde), 1).fillRect(pl.x, pl.y, pl.w, 3);
        g.fillStyle(OSCURO, 0.25);
        for (let y = pl.y + 14; y < pl.y + pl.h; y += 14) g.fillRect(pl.x, y, pl.w, 1);
        g.fillStyle(OSCURO, 0.35).fillRect(pl.x, pl.y + 3, 2, pl.h - 3).fillRect(pl.x + pl.w - 2, pl.y + 3, 2, pl.h - 3);
      } else {
        g.fillStyle(n(col.borde), 1).fillRect(pl.x, pl.y, pl.w, 4);
        g.fillStyle(n(col.suelo), 1).fillRect(pl.x, pl.y + 4, pl.w, 2);
        g.fillStyle(n(col.suelo), 0.6).fillRect(pl.x + 6, pl.y + 6, 3, 10).fillRect(pl.x + pl.w - 9, pl.y + 6, 3, 10);
      }
    }
  }

  /* ---------- Bucle ---------- */

  update(_t: number, delta: number): void {
    if (pausaPulsada() && !this.p.fin) { this.d.alPausar(); }
    if (this.pausado) return;
    if (this.cuenta > 0) {
      this.cuenta--;
      const s = Math.ceil(this.cuenta / 50);
      this.aviso(this.cuenta > 0 ? String(s) : "¡YA!", "#f4efe6", this.cuenta > 0 ? 2 : 40);
      if (this.cuenta === 0) this.avisoCentro.vida = 40;
      this.dibujarTodo();
      return;
    }
    this.acumulado = Math.min(this.acumulado + delta, MS_TICK * 4);
    while (this.acumulado >= MS_TICK) {
      this.acumulado -= MS_TICK;
      if (this.finTicks >= 0) { this.finTicks++; if (this.finTicks === 100) this.d.alTerminar(this.p); continue; }
      this.p.paso(this.d.fuentes.map((f, i) => (this.ias[i] ? this.ias[i]!.decidir(this.p, i) : leer(f))));
      for (const e of this.p.eventos) this.efecto(e);
      this.envejecerEfectos();
      if (this.p.fin && this.finTicks < 0) { this.finTicks = 0; this.aviso("¡FIN!", "#f4efe6", 100); }
    }
    this.dibujarTodo();
  }

  /* Para pruebas: avanza un tick con entradas dadas y dibuja (no depende del ritmo del navegador) */
  pasoManual(ents: number[]): void {
    this.cuenta = 0;
    this.p.paso(ents);
    for (const e of this.p.eventos) this.efecto(e);
    this.envejecerEfectos();
    this.dibujarTodo();
  }

  /* Los destellos y avisos duran ticks de simulación, no fotogramas de dibujo */
  private envejecerEfectos(): void {
    for (const d of this.destellos) d.vida--;
    this.efectosPx = this.efectosPx.filter((e) => {
      const d = EFECTOS[e.tipo], f = Math.floor(++e.t / d.ritmo);
      if (f >= d.n) { e.img.destroy(); return false; }
      e.img.setFrame(f);
      return true;
    });
    if (this.oscurecer > 0) this.oscurecer--;
    if (this.avisoCentro.vida > 0) this.avisoCentro.vida--;
    // silbido al soltar un golpe: un poco antes de que pegue, más grave cuanto más fuerte
    for (const l of this.p.luchadores) {
      if (l.estado !== "ataque" || !l.golpe) continue;
      const g = this.p.golpeDe(l);
      const ini = g && g.cajas.length ? Math.min(...g.cajas.map((c) => c.ini)) : g?.proyectil?.t ?? 0;
      if (ini > 0 && l.golpeT === Math.max(1, ini - 2)) SON.silbido(/fuerte|_f$/.test(l.golpe) ? 1 : /medio|antiaereo/.test(l.golpe) ? 0.5 : 0);
    }
    // polvo bajo los pies al correr y al dar la vuelta en carrera
    for (const l of this.p.luchadores) {
      if (l.suelo < 0) continue;
      if (l.estado === "correr" && this.p.tick % 9 === 0) { this.polvo.explode(2, l.x / U - l.dir * 6, l.y / U); SON.paso(); }
      if (l.estado === "girar" && l.t === 1) this.polvo.explode(6, l.x / U, l.y / U);
    }
  }

  private aviso(texto: string, color: string, vida: number): void { this.avisoCentro = { texto, vida, color }; }

  /* Un efecto de pixel art en el mundo (efectos-px.ts), mirando a dir y girado rot */
  private fx(tipo: string, x: number, y: number, dir = 1, rot = 0, fondo = false): void {
    if (!EFECTOS[tipo]) return;
    const img = this.add.image(Math.round(x), Math.round(y), `brawl-fx-${tipo}`, 0).setDepth(fondo ? 8 : 32).setFlipX(dir < 0).setRotation(rot);
    this.efectosPx.push({ img, tipo, t: 0 });
  }

  /* ---------- Efectos de los eventos ---------- */

  private efecto(e: Evento): void {
    const x = e.x / U, y = e.y / U, cam = this.cameras.main;
    switch (e.tipo) {
      case "golpe": {
        const f = e.fuerza ?? 0;
        this.inicioGolpe[e.idx] = this.p.tick;
        this.chispas.explode(Math.round(6 + f * 2), x, y);
        const autor = e.otro !== undefined ? this.p.luchadores[e.otro] : null;
        // Cassius: su propio impacto (render/efectos-px.ts): «¡paf!» cuerpo a cuerpo, astillas con un virote, dorado con «Sin Perdón»
        if (autor?.pj === "cassius") this.fx(impactoCassius(autor, this.p.golpeDe(autor)), x, y, autor.dir);
        // Ryn: el suyo (render/efectos-px.ts): destello de la daga, acorde del laúd, o estrellita con pétalos
        else if (autor?.pj === "ryn") this.fx(impactoRyn(autor, this.p.golpeDe(autor)), x, y, autor.dir);
        // Torvrena: el suyo (render/efectos-px.ts): tajo de hierro con chispas, golpe sordo con grava, o eslabones del arpón
        else if (autor?.pj === "torvrena") this.fx(impactoTorvrena(autor, this.p.golpeDe(autor), f), x, y, autor.dir, autor.golpe?.includes("abajo") ? 0.6 * autor.dir : autor.golpe?.includes("arriba") || autor.golpe === "antiaereo" ? -0.6 * autor.dir : 0);
        else this.fx(f >= 7 ? "impactoFuerte" : "impacto", x, y);
        sonidoGolpe(f);
        const a = e.otro !== undefined ? this.p.luchadores[e.otro] : null;
        if (a && a.pj === "torvrena" && a.estado === "ataque" && a.golpe && !/^esp|^lanzar|^agarre/.test(a.golpe) && a.golpe !== "aire_neutro_l") SON.tajo();
        if (f > 5) cam.shake(60 + f * 8, Math.min(0.012, 0.0015 * f));
        break;
      }
      case "parada":
        this.fx("parada", x, y);
        SON.parada();
        this.chispas.explode(10, x, y);
        break;
      case "bloqueo":
        this.fx("bloqueo", x, y);
        SON.bloqueo();
        break;
      case "enganche":
        this.fx("enganche", x, y);
        SON.enganche();
        this.chispas.explode(4, x, y);
        break;
      case "trampa":
        this.fx("trampa", x, y - 10);
        SON.trampa();
        this.chispas.explode(8, x, y - 4);
        cam.shake(90, 0.004);
        break;
      case "estudio":
        this.fx(e.fuerza ? "brillo" : "estudio", x, y);
        SON.estudio();
        break;
      case "armadura":
        this.fx("armadura", x, y);
        SON.armadura();
        break;
      case "recoger":
        this.fx("brillo", x, y - 6);
        SON.recoger();
        break;
      case "tirar":
        SON.cadena();
        break;
      case "agarre":
        SON.agarre();
        this.destellos.push({ x, y, r: 12, vida: 8, max: 8, color: 0xfff1b8, anillo: true });
        break;
      case "guardiaRota":
        SON.guardiaRota();
        this.destellos.push({ x, y, r: 40, vida: 20, max: 20, color: 0x8fd3ff, anillo: true });
        this.chispas.explode(24, x, y);
        cam.shake(160, 0.008);
        break;
      // Hooey: entrar en furia (y la onda de la definitiva), la tirada de Magia salvaje y tragar
      case "furia":
        if (e.fuerza === 2) { this.polvo.explode(20, x, y); cam.shake(220, 0.012); this.destellos.push({ x, y: y - 4, r: 60, vida: 18, max: 18, color: 0xffd27a, anillo: true }); SON.guardiaRota(); }
        else if (e.fuerza === 1) { this.destellos.push({ x, y, r: 30, vida: 16, max: 16, color: 0xff5a3a, anillo: true }); cam.shake(120, 0.006); SON.armadura(); }
        break;
      case "magia":
        this.destellos.push({ x, y, r: 22, vida: 14, max: 14, color: 0xb89cf0, anillo: true });
        this.chispas.explode(10, x, y);
        SON.estudio();
        break;
      case "traga":
        this.destellos.push({ x, y, r: e.fuerza === 1 ? 8 : 14, vida: 8, max: 8, color: 0x8ddc66, anillo: true });
        SON.agarre();
        break;
      case "virote":
        SON.virote();
        this.chispas.explode(3, x, y);
        break;
      case "clic":
        SON.clic();
        break;
      case "señuelo":
        SON.armadura();
        this.chispas.explode(10, x, y);
        this.destellos.push({ x, y, r: 16, vida: 10, max: 10, color: 0xfff1b8, anillo: true });
        break;
      case "marcado":
        this.fx("estudio", x, y);
        SON.estudio();
        break;
      case "panico":
        SON.clic();
        break;
      case "choque":
        SON.choque();
        this.destellos.push({ x, y, r: 14, vida: 10, max: 10, color: 0xfff1b8, anillo: true });
        this.chispas.explode(8, x, y);
        break;
      case "tech":
        SON.tech();
        this.destellos.push({ x, y: y - 10, r: 18, vida: 10, max: 10, color: 0xffffff, anillo: true });
        this.polvo.explode(8, x, y);
        break;
      case "salto":
        if ((e.fuerza ?? 0) === 0) { this.polvo.explode(5, x, y); this.fx("polvo", x, y - 9, 1, 0, true); }
        SON.salto();
        break;
      case "aterrizaje":
        this.polvo.explode(e.fuerza ? 10 : 4, x, y);
        this.fx("polvo", x, y - 9, 1, 0, true);
        SON.aterrizaje(!!e.fuerza);
        break;
      case "ko": {
        SON.ko();
        const cx = Math.max(10, Math.min(630, x)), cy = Math.max(10, Math.min(350, y));
        this.estallido.explode(60, cx, cy);
        this.destellos.push({ x: cx, y: cy, r: 70, vida: 22, max: 22, color: COLORES[e.idx % 4], anillo: true });
        cam.shake(260, 0.014);
        cam.flash(120, 255, 255, 255);
        break;
      }
      case "definitiva":
        SON.definitiva();
        cam.flash(160, 255, 255, 255);
        this.oscurecer = 24;
        this.destellos.push({ x, y, r: 60, vida: 24, max: 24, color: COLORES[e.idx % 4], anillo: true });
        break;
      case "cancelacion":
        SON.cancelacion();
        this.destellos.push({ x, y, r: 24, vida: 12, max: 12, color: 0xb98cff, anillo: true });
        break;
      case "muerteSubita":
        this.aviso("MUERTE SÚBITA", "#ff8a5a", 120);
        break;
      default:
        break;
    }
  }

  /* ---------- Dibujo ---------- */

  private dibujarTodo(): void {
    const p = this.p, cam = this.cameras.main;
    // cámara: un leve desplazamiento hacia donde está la pelea
    const vivos = p.luchadores.filter((l) => !["ko", "fuera"].includes(l.estado));
    if (vivos.length) {
      const media = vivos.reduce((s, l) => s + l.x, 0) / vivos.length / U;
      const objetivo = Math.round(Math.max(-12, Math.min(12, (media - 320) * 0.08)));
      cam.scrollX += Math.sign(objetivo - cam.scrollX);
    }
    if (this.d.fondo) {
      const sac = (cam as unknown as { shakeEffect?: { _offsetX?: number; _offsetY?: number } }).shakeEffect;
      this.d.fondo.dibujar(cam.scrollX, cam.scrollY, sac?._offsetX ?? 0, sac?._offsetY ?? 0);
    }
    p.luchadores.forEach((l, i) => this.dibujarLuchador(l, i));
    this.dibujarEfectos();
    this.dibujarHud();
    if (this.vineta) this.vineta.strength = this.p.congelado > 0 || this.oscurecer > 0 ? 0.7 : 0.3;
  }

  private dibujarLuchador(l: Luchador, i: number): void {
    if (i === 0) usarRivales(this.p.luchadores);
    const g = this.gLuchadores[i], marca = this.marcas[i].img, datos = this.textoDatos[i];
    g.clear();
    // el tragado por Hooey no se ve: está dentro de él (se le ve la sombra en la barriga)
    const oculto = l.estado === "ko" || l.estado === "fuera" || l.marcas.some((m) => m.tipo === "tragado");
    marca.setVisible(!oculto);
    datos.img.setVisible(!oculto && this.verDatos);
    if (oculto) { this.sprites[i]?.img.setVisible(false); return; }
    const p = this.p, pj = p.pj(l);
    const color = COLORES[i];
    let w = pj.w / U, h = pj.h / U;
    const fx = l.x / U, fy = l.y / U;
    let rot = 0;
    switch (l.estado) {
      case "agachado": h *= 0.65; w *= 1.1; break;
      case "tumbado": { const t = w; w = h * 1.1; h = t * 0.7; break; }
      case "presalto": case "aterrizaje": h *= 0.86; w *= 1.12; break;
      case "aire": if (l.vy < -3 * U) { h *= 1.06; w *= 0.92; } break;
      default: break;
    }
    if (l.estado === "aturdido" && l.volteo && l.pausa === 0) rot = (p.tick * 0.35) * l.dir;
    const temblor = l.pausa > 0 && l.lanzar ? ((p.tick & 1) ? 1 : -1) : 0;
    const cx = Math.round(fx + temblor), cy = Math.round(fy - h / 2);
    g.setPosition(cx, cy).setRotation(rot);
    const invul = p.invulnerable(l) && l.estado !== "reaparicion";
    g.setAlpha(invul && (p.tick >> 2) % 2 ? 0.45 : 1);
    if (this.sprites[i]) g.setRotation(0);
    if (l.estado === "reaparicion") {
      g.fillStyle(aclarar(color, 0.5), 1).fillRect(-18, h / 2 + 1, 36, 3);
      g.fillStyle(color, 0.35).fillRect(-14, h / 2 + 4, 28, 2);
    }
    const golpeado = l.estado === "aturdido" && l.pausa > 0;
    const sp = this.sprites[i], arte = ARTE[l.pj];
    if (sp && arte) {
      // personaje con arte: se dibuja en su lienzo, con contorno y destello blanco al recibir un golpe
      const ga = sp.lz.ga;
      ga.clearRect(0, 0, arte.ANCHO, arte.ALTO);
      // momento de la partida para el arte: entrada en la cuenta atrás; victoria y derrota al terminar
      usarMomento({ cuenta: this.cuenta, fin: this.finTicks, ganadores: p.fin?.ganadores ?? [] });
      // colores de jugador solo si otro jugador anterior lleva el mismo personaje (26-dic-2026, el usuario)
      arte.dibujar(ga, l, p.golpeDe(l), p.tick, paletaDe(p.luchadores, i));
      // el destello blanco dura dos fotogramas; el resto de la pausa se ve la pose de daño con la sacudida
      const blanco = golpeado && p.tick - (this.inicioGolpe[i] ?? -99) < 2;
      if (blanco || (l.estado === "paralizado" && p.tick & 4)) {
        ga.globalCompositeOperation = "source-atop";
        ga.fillStyle = blanco ? "#ffffff" : "rgba(150,155,170,0.6)";
        ga.fillRect(0, 0, arte.ANCHO, arte.ALTO);
        ga.globalCompositeOperation = "source-over";
      }
      const ctx = sp.tex.getContext();
      ctx.clearRect(0, 0, arte.ANCHO, arte.ALTO);
      arte.detras?.(ctx, l, p.golpeDe(l), p.tick, i);
      contornear(sp.lz, ctx, "#0a0710");
      arte.encima?.(ctx, l, p.golpeDe(l), p.tick, i);
      sp.tex.refresh();
      // el giro propio del golpe (volteretas) se suma al de salir despedido; hacia delante según a dónde mira
      const rotA = rot || (arte.giro ? arte.giro(l, p.golpeDe(l)) * l.dir : 0);
      sp.img.setPosition(Math.round(fx + temblor), Math.round(fy) + (rotA ? -Math.round(h / 2) : 0)).setFlipX(l.dir < 0).setRotation(rotA)
        .setOrigin(arte.OX / arte.ANCHO, rotA ? (arte.OY - h / 2) / arte.ALTO : arte.OY / arte.ALTO)
        .setAlpha(invul && (p.tick >> 2) % 2 ? 0.45 : (l.recursos.escondido ?? 0) > 0 ? 0.2 : 1).setVisible(true);   // escondido (Laia): casi invisible
      // fotogramas de impacto: quien recibe se aplasta y se estira alternando durante la pausa del golpe
      if (golpeado) { const k = (l.pausa >> 1) & 1; sp.img.setScale(k ? 1.1 : 0.94, k ? 0.9 : 1.06); }
      else sp.img.setScale(1, 1);
    } else {
      const cuerpo = golpeado ? 0xffffff : l.estado === "paralizado" ? (p.tick & 4 ? 0x8a8f9a : color) : color;
      // figura de prueba: cuerpo, cabeza y ojo
      g.fillStyle(OSCURO, 1).fillRect(-w / 2 - 1, -h / 2 - 1, w + 2, h + 2);
      g.fillStyle(cuerpo, 1).fillRect(-w / 2, -h / 2, w, h);
      g.fillStyle(aclarar(cuerpo, 0.35), 1).fillRect(-w / 2, -h / 2, w, Math.round(h * 0.32));
      g.fillStyle(OSCURO, 0.35).fillRect(-w / 2, -h / 2 + Math.round(h * 0.58), w, 2);
      if (l.estado !== "tumbado") g.fillStyle(OSCURO, 1).fillRect(l.dir * (w / 2 - 6) - 1, -h / 2 + Math.round(h * 0.14), 3, 3);
    }
    // marcas: atrapado (mandíbulas en los pies) y estudiado (rombo sobre la cabeza)
    if (p.marca(l, "atrapado")) {
      g.fillStyle(0x8f96a3, 1).fillRect(-10, h / 2 - 4, 20, 4);
      for (let k = -9; k <= 7; k += 4) g.fillStyle(0xdfe4ea, 1).fillTriangle(k, h / 2 - 4, k + 2, h / 2 - 8, k + 4, h / 2 - 4);
    }
    if (p.marca(l, "cazado")) {
      // la Marca del cazador: una mira que gira sobre la cabeza
      const yy = -h / 2 - 18, a = p.tick / 10;
      g.lineStyle(1, 0xb8e07a, 1).strokeCircle(0, yy, 5);
      for (let k = 0; k < 4; k++) { const b = a + (k * Math.PI) / 2; g.lineBetween(Math.cos(b) * 3, yy + Math.sin(b) * 3, Math.cos(b) * 8, yy + Math.sin(b) * 8); }
      g.fillStyle(0xf4f7d8, 1).fillRect(-1, yy - 1, 2, 2);
    }
    if (p.marca(l, "cegado")) {
      // tierra en la cara: unos granos que dan vueltas alrededor de la cabeza
      for (let k = 0; k < 6; k++) { const b = p.tick / 5 + k; g.fillStyle(0xb8a888, 0.9).fillRect(Math.round(Math.cos(b) * 7), Math.round(-h / 2 + 6 + Math.sin(b * 1.3) * 3), 2, 2); }
    }
    if (p.marca(l, "estudiado")) {
      const yy = -h / 2 - 18 + Math.round(Math.sin(p.tick / 8));
      g.fillStyle(0xffe08a, 1).fillTriangle(0, yy - 4, 4, yy, 0, yy + 4).fillTriangle(0, yy - 4, -4, yy, 0, yy + 4);
    }
    // guardia: burbuja que encoge con el aguante; los primeros ticks (bloqueo perfecto) brillan
    if (l.estado === "guardia") {
      const perfecta = l.t >= 1 && l.t <= 6 && l.aturdido === 0;
      const k = Math.max(0.25, l.aguante / ((pj.def.aguante ?? 100) * 100));
      const r = Math.max(w, h) * 0.62 * (0.55 + 0.45 * k);
      g.fillStyle(perfecta ? 0xffffff : 0x8fd3ff, perfecta ? 0.35 : 0.18 + (l.aturdido > 0 ? 0.15 : 0)).fillCircle(0, 0, r);
      g.lineStyle(2, perfecta ? 0xffffff : 0x8fd3ff, 0.9).strokeCircle(0, 0, r);
    }
    if (l.estado === "guardiaRota") {
      for (let k = 0; k < 3; k++) {
        const a = (p.tick * 0.12) + (k * Math.PI * 2) / 3;
        g.fillStyle(0xfff1b8, 1).fillRect(Math.round(Math.cos(a) * 10) - 1, -h / 2 - 8 + Math.round(Math.sin(a) * 3), 3, 3);
      }
    }
    if (!this.sprites[i] && (l.estado === "agarrando" || (l.estado === "ataque" && l.golpe === "agarre" && l.golpeT >= 5))) {
      g.lineStyle(4, aclarar(color, 0.5), 1).lineBetween(0, 0, l.dir * (w / 2 + 8), -2);
      g.fillStyle(aclarar(color, 0.65), 1).fillRect(l.dir * (w / 2 + 6) - 3, -5, 6, 6);
    }
    // golpe: brazo hacia cada caja activa (y las cajas si están visibles)
    const golpe = p.golpeDe(l);
    if (l.estado === "ataque" && golpe && (!this.sprites[i] || this.verCajas)) {
      const prep = golpe.cajas.length ? Math.min(...golpe.cajas.map((c) => c.ini)) : 0;
      if (l.golpeT < prep) g.lineStyle(1, 0xffffff, 0.7).strokeRect(-w / 2 - 2, -h / 2 - 2, w + 4, h + 4);
      for (const c of golpe.cajas) {
        if (l.golpeT < c.ini || l.golpeT > c.fin) continue;
        const bx = l.dir === 1 ? c.x : -c.x - c.w;
        const by = fy + c.y - cy;
        const ox = bx + c.w / 2, oy = by + c.h / 2;
        g.lineStyle(4, aclarar(color, 0.5), 1).lineBetween(0, 0, ox * 0.85, oy * 0.85);
        g.fillStyle(aclarar(color, 0.65), 0.55).fillRect(bx, by, c.w, c.h);
        if (this.verCajas) g.lineStyle(1, 0xff3b3b, 1).strokeRect(bx, by, c.w, c.h);
      }
      if (l.carga > 0) g.lineStyle(1, 0xfff1b8, (p.tick & 2) ? 1 : 0.4).strokeRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6);
    }
    if (this.verCajas) {
      const [x1, y1, x2, y2] = p.cuerpo(l);
      g.lineStyle(1, 0xffe14a, 1).strokeRect(x1 / U - cx, y1 / U - cy, (x2 - x1) / U, (y2 - y1) / U);
    }
    marca.setPosition(cx, Math.round(fy - pj.h / U - 6));
    if (this.verDatos) datos.poner(`${l.estado} ${l.estado === "ataque" ? String(l.golpe).replace(/_/g, " ") + " " + l.golpeT : l.t}`, "#f4efe6").img.setPosition(cx, Math.round(fy - pj.h / U - 16));
  }

  private dibujarEfectos(): void {
    const g = this.gEfectos;
    g.clear();
    const p = this.p;
    // la mano libre del dibujo si el arte la da (arpón de caza); si no, un punto fijo a la altura del pecho
    const manoDe = (l: Luchador): [number, number] => {
      const m = ARTE[l.pj]?.mano?.(l);
      return m ? [l.x / U + l.dir * m[0], l.y / U + m[1]] : [l.x / U + l.dir * 14, l.y / U - p.pj(l).h / U * 0.7];
    };
    const cadena = (x0: number, y0: number, x1: number, y1: number, largo = 150) => {
      // floja se comba; cerca del largo máximo se tensa: recta, vibrando y con brillo en los eslabones
      const d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.floor(d / 4));
      const tension = Math.max(0, Math.min(1, (d - largo * 0.72) / (largo * 0.28)));
      const nx = -(y1 - y0) / (d || 1), ny = (x1 - x0) / (d || 1);
      for (let k = 0; k <= n; k++) {
        const t = k / n, comba = Math.sin(t * Math.PI) * d * 0.06 * (1 - tension);
        const vibra = tension > 0.5 ? Math.sin(t * Math.PI * 6 + p.tick * 1.7) * tension * 1.2 : 0;
        const brillo = tension > 0.6 && (k + (p.tick >> 1)) % 5 === 0;
        g.fillStyle(brillo ? 0xffffff : k % 2 ? 0x7f8794 : 0xc9ced6, 1).fillRect(Math.round(x0 + (x1 - x0) * t + nx * vibra) - 1, Math.round(y0 + (y1 - y0) * t + comba + ny * vibra) - 1, 2, 2);
      }
    };
    // escalada: la cuerda desde la mano hasta el arpón clavado en la cornisa
    for (const l of p.luchadores) {
      if (!l.ancla) continue;
      const [x0, y0] = manoDe(l), ax = l.ancla[0] / U, ay = l.ancla[1] / U;
      const d = Math.hypot(ax - x0, ay - y0), n = Math.max(1, Math.floor(d / 2));
      for (let k = 0; k <= n; k++) { const t = k / n; g.fillStyle(k % 3 ? 0x8a6440 : 0x6b4a2e, 1).fillRect(Math.round(x0 + (ax - x0) * t), Math.round(y0 + (ay - y0) * t), 1, 1); }
      g.fillStyle(0xc9ced6, 1).fillTriangle(ax - 3, ay + 2, ax + 3, ay + 2, ax, ay - 4);
    }
    for (const d of p.luchadores) for (const m of d.marcas) {
      if (m.tipo !== "enganchado") continue;
      const o = p.luchadores[m.de];
      const [x0, y0] = manoDe(o);
      cadena(x0, y0, d.x / U, d.y / U - p.pj(d).h / U / 2);
    }
    for (const c of p.construcciones) {
      const x = c.x / U, y = c.y / U;
      if (c.tipo === "trampa") {
        const lista = c.armada === 0;
        g.fillStyle(OSCURO, 1).fillRect(x - 11, y - 4, 22, 4);
        g.fillStyle(0x8f96a3, 1).fillRect(x - 10, y - 3, 20, 2);
        for (let k = -9; k <= 7; k += 4) g.fillStyle(lista ? 0xdfe4ea : 0x8f96a3, 1).fillTriangle(x + k, y - 3, x + k + 2, y - (lista ? 7 : 5), x + k + 4, y - 3);
      } else {
        g.lineStyle(2, 0x6b4a2e, 1).lineBetween(x - 7, y + 1, x + 6, y - 5);
        g.fillStyle(0xc9ced6, 1).fillTriangle(x + 6, y - 8, x + 10, y - 6, x + 5, y - 3);
      }
    }
    dibujarMundoEledar(g, p);   // Eledar: el zorro, la Carta roja y La Estrella (render/eledar-efectos.ts)
    dibujarMundoRyn(g, p);   // Ryn: la cabaña, los encantados, los escudos y la orden (render/ryn-efectos.ts)
    dibujarMundoDarian(g, p);   // Darian: Abrir el núcleo y la Barrera (render/darian-efectos.ts)
    for (const pr of this.p.proyectiles) {
      if (dibujarProyectilEledar(g, pr, p.tick)) continue;
      if (dibujarProyectilRyn(g, pr, p.tick)) continue;
      if (dibujarProyectilDarian(g, pr, p.tick)) continue;
      if (pr.efecto === "enganchar" || pr.recogible) {
        // arpón: asta, punta y la cadena hasta la mano de quien lo lanzó
        // apunta hacia donde vuela (los que van rectos se ven igual que siempre)
        const x = pr.x / U, y = pr.y / U, vl = Math.hypot(pr.vx, pr.vy) || 1, ux = pr.vx ? pr.vx / vl : 1, uy = pr.vx ? pr.vy / vl : 0;
        const o = p.luchadores[pr.origen];
        if (o && pr.efecto) { const [x0, y0] = manoDe(o); cadena(x0, y0, x - ux * 6, y - uy * 6); }
        g.lineStyle(2, 0x6b4a2e, 1).lineBetween(x - ux * 10, y - uy * 10, x + ux * 3, y + uy * 3);
        g.fillStyle(0xc9ced6, 1).fillTriangle(x + ux * 3 + uy * 3, y + uy * 3 - ux * 3, x + ux * 8, y + uy * 8, x + ux * 3 - uy * 3, y + uy * 3 + ux * 3);
        continue;
      }
      if (pr.virote) {
        // virote de ballesta: asta clara, punta de metal y plumas, con una estela corta
        const x = pr.x / U, y = pr.y / U, vl = Math.hypot(pr.vx, pr.vy) || 1, ux = pr.vx / vl, uy = pr.vy / vl;
        // los de «Sin Perdón», con una estela dorada larga
        const due = this.p.luchadores[pr.dueno], oro = due?.estado === "ataque" && due.golpe === "definitiva";
        if (oro) { g.lineStyle(3, 0xf2c94c, 0.45).lineBetween(x - ux * 34, y - uy * 34, x - ux * 8, y - uy * 8); g.lineStyle(1, 0xfff1b8, 0.9).lineBetween(x - ux * 26, y - uy * 26, x - ux * 8, y - uy * 8); }
        g.lineStyle(1, 0xfff1b8, pr.perfora ? 0.7 : 0.35).lineBetween(x - ux * 22, y - uy * 22, x - ux * 8, y - uy * 8);
        g.lineStyle(2, OSCURO, 1).lineBetween(x - ux * 9, y - uy * 9, x + ux * 2, y + uy * 2);
        g.lineStyle(1, 0xc9a46a, 1).lineBetween(x - ux * 8, y - uy * 8, x + ux * 1, y + uy * 1);
        g.fillStyle(0xd8dde4, 1).fillTriangle(x + ux * 4, y + uy * 4, x + ux * 1 - uy * 2, y + uy * 1 + ux * 2, x + ux * 1 + uy * 2, y + uy * 1 - ux * 2);
        g.fillStyle(0xf4b834, 1).fillRect(x - ux * 9 - 1, y - uy * 9 - 1, 2, 2);
        if (pr.perfora) g.fillStyle(0xffe08a, 0.8).fillCircle(x + ux * 3, y + uy * 3, 2);
        continue;
      }
      // Hooey (Magia salvaje): el espíritu, el rayo de luz y el martillo que vuelve
      if (pr.tag === "espiritu") {
        const x = pr.x / U, y = pr.y / U, a = this.p.tick / 5;
        g.fillStyle(0x9a7ad8, 0.3).fillCircle(x - pr.vx / U * 3, y - pr.vy / U * 3, 5);
        g.fillStyle(0xb89cf0, 0.85).fillCircle(x, y + Math.sin(a) * 1, 5);
        g.fillStyle(0xe8dcff, 1).fillRect(x - 2, y - 2, 1, 2).fillRect(x + 1, y - 2, 1, 2);
        g.fillStyle(0xb89cf0, 0.7).fillTriangle(x - 4, y + 3, x + 4, y + 3, x + Math.sin(a) * 3, y + 9);
        continue;
      }
      if (pr.tag === "rayo") {
        const x = pr.x / U, y = pr.y / U, vl = Math.hypot(pr.vx, pr.vy) || 1, ux = pr.vx / vl, uy = pr.vy / vl;
        g.lineStyle(5, 0xfff1b8, 0.35).lineBetween(x - ux * 18, y - uy * 18, x + ux * 4, y + uy * 4);
        g.lineStyle(2, 0xffffff, 1).lineBetween(x - ux * 14, y - uy * 14, x + ux * 4, y + uy * 4);
        continue;
      }
      if (pr.tag === "martillo") {
        // gira mientras vuela: mango de madera y cabeza de hierro
        const x = pr.x / U, y = pr.y / U, a = this.p.tick / 2.2, c = Math.cos(a), s2 = Math.sin(a);
        g.lineStyle(3, 0x5b3a1c, 1).lineBetween(x - c * 10, y - s2 * 10, x + c * 6, y + s2 * 6);
        g.lineStyle(2, 0x8c5a30, 1).lineBetween(x - c * 10, y - s2 * 10, x + c * 6, y + s2 * 6);
        g.fillStyle(OSCURO, 1).fillRect(x + c * 8 - 5, y + s2 * 8 - 5, 10, 10);
        g.fillStyle(0x8f99aa, 1).fillRect(x + c * 8 - 4, y + s2 * 8 - 4, 8, 8);
        g.fillStyle(0xcdd5e1, 1).fillRect(x + c * 8 - 4, y + s2 * 8 - 4, 8, 2);
        continue;
      }
      if (pr.efecto === "marcar") {
        // la Marca del cazador: una bola de luz verde dorada que gira, con su estela
        const x = pr.x / U, y = pr.y / U, a = this.p.tick / 4;
        g.fillStyle(0xb8e07a, 0.25).fillCircle(x - pr.vx / U * 2, y - pr.vy / U * 2, 4);
        g.fillStyle(0xb8e07a, 0.5).fillCircle(x, y, 5);
        g.fillStyle(0xf4f7d8, 1).fillCircle(x, y, 2);
        for (let k = 0; k < 4; k++) { const b = a + (k * Math.PI) / 2; g.fillStyle(0xe8f5a8, 1).fillRect(Math.round(x + Math.cos(b) * 6), Math.round(y + Math.sin(b) * 6), 1, 1); }
        continue;
      }
      const c = COLORES[pr.dueno % 4];
      const x = pr.x / U, y = pr.y / U, w = pr.w / U, h = pr.h / U;
      g.fillStyle(c, 0.35).fillRect(x - w / 2 - (pr.vx > 0 ? 8 : -8) - w / 2, y - h / 4, w, h / 2);
      g.fillStyle(OSCURO, 1).fillRect(x - w / 2 - 1, y - h / 2 - 1, w + 2, h + 2);
      g.fillStyle(aclarar(c, 0.55), 1).fillRect(x - w / 2, y - h / 2, w, h);
    }
    this.destellos = this.destellos.filter((d) => d.vida > 0);
    for (const d of this.destellos) {
      const k = d.vida / d.max;
      if (d.anillo) g.lineStyle(2, d.color, k).strokeCircle(d.x, d.y, d.r * (1.2 - k * 0.6));
      else g.fillStyle(d.color, k).fillCircle(d.x, d.y, d.r * k);
    }
    if (this.p.congelado > 0 || this.oscurecer > 0) {
      g.fillStyle(OSCURO, 0.45).fillRect(-40, -40, 720, 440);
    }
  }

  private dibujarHud(): void {
    const p = this.p, g = this.gHud;
    g.clear();
    this.fichas.forEach((f, i) => {
      const l = p.luchadores[i];
      const m = f.marco;
      m.clear();
      m.fillStyle(OSCURO, 0.82).fillRect(0, 0, 148, 50);
      m.fillStyle(COLORES[i], 1).fillRect(0, 0, 148, 3);
      // marco del retrato, asomando por encima de la esquina derecha
      if (this.retratos[i]) {
        m.fillStyle(COLORES[i], 1).fillRect(148 - 38, -20, 36, 36);
        m.fillStyle(0x1b1922, 1).fillRect(148 - 36, -18, 32, 32);
      }
      // vidas
      const vidas = p.porVidas || p.muerteSubita ? l.vidas : 0;
      for (let k = 0; k < Math.min(vidas, 8); k++) m.fillStyle(COLORES[i], 1).fillRect(8 + k * 7, 26, 5, 5);
      if (!(p.porVidas || p.muerteSubita)) {
        const pts = l.kos - l.muertes;
        f.nombre.poner(`J${i + 1} ${this.d.nombres[i]}  ${pts >= 0 ? "+" : ""}${pts}`, "#f4efe6");
      }
      // recursos del kit (arpones y trampas)
      let rx = 90;
      for (let k = 0; k < (l.recursos.arpones ?? 0); k++) { m.fillStyle(0xc9ced6, 1).fillRect(rx, 26, 2, 6); m.fillStyle(0x6b4a2e, 1).fillRect(rx, 30, 2, 2); rx += 4; }
      if (l.recursos.trampas !== undefined) rx += 3;
      for (let k = 0; k < (l.recursos.trampas ?? 0); k++) { m.fillStyle(0x8f96a3, 1).fillRect(rx, 28, 6, 3); rx += 8; }
      // Cassius: los virotes del cargador y la barra de coraje (amarilla; roja con miedo, gris en pánico)
      if (l.recursos.virotes !== undefined && l.pj !== "ryn") {
        for (let k = 0; k < 5; k++) { const hay = k < l.recursos.virotes; m.fillStyle(hay ? 0xc9a46a : 0x3a3644, 1).fillRect(rx, 25, 1, 7); m.fillStyle(hay ? 0xd8dde4 : 0x3a3644, 1).fillRect(rx, 25, 1, 2); rx += 3; }
        const cor = Math.max(0, Math.min(1, (l.recursos.coraje ?? 0) / 1000));
        m.fillStyle(0x2a2733, 1).fillRect(90, 34, 50, 2);
        // amarillo con mucho coraje, naranja a medias, rojo con poco y gris en pánico (sim/kits.ts, el coraje)
        m.fillStyle(l.recursos.panico ? 0x6a6575 : cor < 0.3 ? 0xff5a4a : cor < 0.6 ? 0xff9a4a : 0xf4c434, 1).fillRect(90, 34, Math.round(50 * cor), 2);
      }
      // Hooey: la barra de furia (roja; parpadea llena; en furia, lo que le queda) y el efecto de Magia salvaje
      if (l.recursos.furia !== undefined) {
        const enF = (l.recursos.enFuria ?? 0) > 0;
        const k = enF ? Math.min(1, l.recursos.enFuria / (l.recursos.fuerte ? 960 : 480)) : Math.min(1, (l.recursos.furia ?? 0) / 1000);
        const llena = !enF && k >= 1;
        m.fillStyle(0x2a2733, 1).fillRect(90, 30, 50, 3);
        m.fillStyle(enF ? 0xff5a3a : llena && (p.tick >> 3) & 1 ? 0xffd27a : 0xc8402a, 1).fillRect(90, 30, Math.round(50 * k), 3);
        const mg = enF || (l.recursos.magiaT ?? 0) > 0 ? l.recursos.magia ?? 0 : 0;
        if (mg) for (let d = 0; d < mg; d++) m.fillStyle(0xb89cf0, 1).fillRect(90 + d * 4, 25, 2, 3);
      }
      dibujarHudEledar(m, l, 90);   // Eledar: la mano
      dibujarHudRyn(m, l, 90);   // Ryn: la Inspiración, los virotes y la estación
      dibujarHudDarian(m, l, 90);   // Darian: los dientes, el Cauterizante y Demasiado Terco
      const ret = this.retratos[i], arteR = ARTE[l.pj];
      if (ret && arteR) {
        const ctx = ret.tex.getContext();
        ctx.clearRect(0, 0, 32, 32);
        arteR.retrato(ctx, paletaDe(this.p.luchadores, i), this.p.tick);
        ret.tex.refresh();
      }
      // medidor en tres segmentos
      for (let s = 0; s < 3; s++) {
        const lleno = Math.max(0, Math.min(1, (l.medidor - s * 100) / 100));
        m.fillStyle(0x2a2733, 1).fillRect(8 + s * 26, 38, 24, 5);
        if (lleno > 0) m.fillStyle(lleno >= 1 ? 0xb98cff : 0x7a5fb0, 1).fillRect(8 + s * 26, 38, Math.round(24 * lleno), 5);
      }
      const fuera = l.estado === "fuera";
      const porc = l.porcentaje;
      const tono = porc < 50 ? "#f4efe6" : porc < 100 ? "#ffd8a8" : porc < 150 ? "#ff9a6a" : "#ff5a4a";
      f.porc.poner(fuera ? "--" : `${porc}%`, fuera ? "#6a6575" : tono, 3, "der");
    });
    if (p.cfg.tiempo > 0 && !p.muerteSubita) {
      const rest = Math.max(0, Math.ceil((p.cfg.tiempo - p.tick) / 60));
      this.textoReloj.poner(`${Math.floor(rest / 60)}:${String(rest % 60).padStart(2, "0")}`, "#f4efe6", 2, "centro");
    } else this.textoReloj.poner("", "#f4efe6");
    if (this.avisoCentro.vida > 0) {
      this.textoCentro.poner(this.avisoCentro.texto, this.avisoCentro.color, 4, "centro");
      this.textoCentro.img.setVisible(true);
    } else this.textoCentro.img.setVisible(false);
  }
}

/* La paleta de cada luchador: la normal, salvo que otro jugador anterior haya elegido el mismo personaje */
function paletaDe(ls: { pj: string }[], i: number): number {
  let n = 0;
  for (let k = 0; k < i; k++) if (ls[k].pj === ls[i].pj) n++;
  return n;
}

/* El impacto de Cassius (27-dic-2026): con «Sin Perdón», dorado; si está pegando con una caja activa, el «¡paf!»; si no,
   le ha dado un virote (astillas) */
function impactoCassius(a: { estado: string; golpe: string | null; golpeT: number }, g: { cajas: { ini: number; fin: number }[] } | null): string {
  if (a.estado === "ataque" && a.golpe === "definitiva") return "oroCassius";
  if (a.estado === "ataque" && g && g.cajas.some((k) => a.golpeT >= k.ini && a.golpeT <= k.fin)) return "pafCassius";
  if (a.estado === "ataque" && a.golpe?.startsWith("lanzar_")) return "pafCassius";
  return "astillasCassius";
}

/* El impacto de Ryn (28-dic-2026): según lo que golpea; si no está pegando con una caja (el virote, el insulto), el
   destello */
function impactoRyn(a: { estado: string; golpe: string | null; golpeT: number }, g: { cajas: { ini: number; fin: number }[] } | null): string {
  const id = (a.golpe ?? "").replace(/_(l|f)$/, "");
  if (a.estado !== "ataque" || !g || !g.cajas.some((k) => a.golpeT >= k.ini && a.golpeT <= k.fin)) return "brilloRyn";
  if (["fuerte", "fuerte_abajo", "antiaereo", "aire_abajo", "fuerte_carrera"].includes(id)) return "acordeRyn";
  if (["medio_abajo", "aire_neutro", "aire_atras", "levantarse"].includes(id)) return "hojasRyn";
  if (id === "medio_carrera") return "acordeRyn";
  return "brilloRyn";
}

/* El impacto de Torvrena (28-dic-2026): con la hoja de la hachuela, el tajo de hierro (más grande si pega fuerte); con
   el pomo, la bota, el cuerpo o al lanzar, el golpe sordo; si no está pegando con una caja, le ha dado un arpón */
function impactoTorvrena(a: { estado: string; golpe: string | null; golpeT: number }, g: { tipo?: string; cajas: { ini: number; fin: number }[] } | null, fuerza: number): string {
  const pegando = a.estado === "ataque" && !!g && g.cajas.some((k) => a.golpeT >= k.ini && a.golpeT <= k.fin);
  if (pegando && g!.tipo === "cortante") return fuerza >= 7 ? "tajoTorvrenaFuerte" : "tajoTorvrena";
  if (pegando || (a.estado === "ataque" && a.golpe?.startsWith("lanzar_"))) return "golpeTorvrena";
  return "garfioTorvrena";
}
