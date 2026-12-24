/* La escena de la habitacion: dibuja el corte del laboratorio, los objetos y las criaturas, lleva la camara y hace avanzar la simulacion
   (a la velocidad que se elija). La escena solo representa lo que pasa en la simulacion: no decide nada. */

import Phaser from "phaser";
import { AJ } from "../nucleo/ajustes.ts";
import { CATALOGO } from "../nucleo/catalogo.ts";
import type { Criatura } from "../nucleo/criatura.ts";
import type { Objeto } from "../nucleo/mundo.ts";
import { C } from "../nucleo/tipos.ts";
import { sonido } from "../audio/audio.ts";
import { crearObjetos, icono, type Sprite } from "../arte/objetos.ts";
import { lienzoCriatura, actualizarVista, nuevaVista, pintarCriatura, type Vista } from "../arte/criatura.ts";
import { pintarFrente, pintarHalo, pintarHaz, pintarPared, pintarPunto, pintarSuelo } from "../arte/fondo.ts";
import { ESCALA, MUNDO_H, MUNDO_W, PUERTA, SUELO_Y, px, unidades } from "../arte/medidas.ts";
import type { Cruce } from "../nucleo/simulacion.ts";
import { Juego } from "../juego.ts";

const PIES = SUELO_Y + 12;
/** Segundos (del reloj de pantalla) que se tarda en ver subir o bajar una puerta, y en ver entrar o salir a una criatura por ella. */
const T_PUERTA = 0.55;
const T_CRUCE = 0.75;
/** Lo que dura el fundido con el que la vista pasa a la otra sala, al final de la entrada. */
const T_FUNDIDO = 0.25;
/** El color del rotulo de cada tipo de sala, el mismo que tiene en el mapa. */
const COLOR_SALA: Record<string, number> = { principal: 0x9db3b4, comedor: 0xffb35c, habitat: 0x7cf08a, obstaculos: 0xff6a5c, acuatica: 0x46d9e8, elevada: 0xb79cff, observacion: 0xd8dde0 };

/** Un cruce que se esta dibujando: la criatura entra por la puerta de una sala y sale por la de la otra. */
interface Transito {
  cruce: Cruce;
  ini: number;
  /** Cuando se empezo a ver salir por la otra puerta (null hasta que se dibuja esa sala). */
  sale: number | null;
  /** El dibujo de lo que lleva, mientras entra (en la sala que deja ya no hay objeto). */
  carga: SprObjeto | null;
}

/** El color con el que se tiñe el fondo de cada tipo de sala, para reconocerlas de un vistazo (blanco no cambia nada). */
const TINTE_SALA: Record<string, number> = { principal: 0xffffff, comedor: 0xffe2b8, habitat: 0xc4f0c8, obstaculos: 0xffd2a8, acuatica: 0xa8dcff, elevada: 0xd8c8ff, observacion: 0xd8dde0 };
const DT = AJ.dt;

interface SprCriatura {
  img: Phaser.GameObjects.Image;
  sombra: Phaser.GameObjects.Image;
  tex: Phaser.Textures.CanvasTexture;
  ctx: CanvasRenderingContext2D;
  etiqueta: Phaser.GameObjects.Text;
  aro: Phaser.GameObjects.Image;
  burbuja: Phaser.GameObjects.Container;
  burbujaClave: string;
  burbujaAlpha: number;
  ultT: number;
  ultDano: number;
  proxRonquido: number;
  proxVoz: number;
  durmiendo: boolean;
  x: number;
  y: number;
}

interface SprObjeto {
  img: Phaser.GameObjects.Image;
  sombra: Phaser.GameObjects.Image;
  extra: Phaser.GameObjects.Image[];
  tipo: string;
  nace: number;
  rot: number;
  ultX: number;
  ultPx: number;
  squash: number;
  aterrizo: boolean;
  chispa: number;
  /** Donde lo tiene en la boca quien lo lleva (y desde cuando lo ha soltado, para que caiga desde ahi y no de golpe). */
  boca?: { x: number; y: number; suelto: number | null };
  /** Solo en las puertas: la hoja que sube, la luz, el rotulo con la sala a la que lleva y cuanto esta abierta (de 0 a 1). */
  puerta?: { hoja: Phaser.GameObjects.Image; luz: Phaser.GameObjects.Arc; rotulo: Phaser.GameObjects.Text; estado: Phaser.GameObjects.Text; franja: Phaser.GameObjects.Rectangle; ap: number; cerrada: boolean };
}

export class Laboratorio extends Phaser.Scene {
  juego!: Juego;
  vistas = new Map<number, Vista>();
  private crit = new Map<number, SprCriatura>();
  private objs = new Map<number, SprObjeto>();
  private arte: Record<string, Sprite> = {};
  private acc = 0;
  private prevC = new Map<number, number>();
  private prevO = new Map<number, { x: number; z: number; vz: number }>();
  private autoguardado = 0;
  private noche?: Phaser.GameObjects.Rectangle;
  private luces: { img: Phaser.GameObjects.Image; base: number; fase: number; vel: number }[] = [];
  private baliza?: Phaser.GameObjects.Image;
  private chispas?: Phaser.GameObjects.Particles.ParticleEmitter;
  private migas?: Phaser.GameObjects.Particles.ParticleEmitter;
  private premios?: Phaser.GameObjects.Particles.ParticleEmitter;
  private polvo?: Phaser.GameObjects.Particles.ParticleEmitter;
  private zoomActual = 0.5;
  private margen = 40;
  /** Desplazamiento de la camara al arrastrar con el boton derecho o el central (se pierde al cambiar de plano o de criatura). */
  private desplazamiento = { x: 0, y: 0 };
  private raton = { x: 0, y: 0, enSala: false };
  private centro = { x: MUNDO_W / 2, y: MUNDO_H / 2 };
  /** Lo ancho que es la sala que se dibuja, en pixeles (la de siempre mide MUNDO_W; las mas anchas repiten el fondo). */
  private mundoW = MUNDO_W;
  private fondos: Phaser.GameObjects.TileSprite[] = [];
  private salaPintada = 0;
  private salaSeleccionadaAntes = 0;
  /** Cruces que se estan dibujando (por criatura) y los que ya se han tenido en cuenta. */
  private transitos = new Map<number, Transito>();
  private crucesVistos = new WeakSet<Cruce>();
  /** Cuando se pasa a la otra sala siguiendo a la criatura elegida (reloj de pantalla), o null. */
  private pasarEn: number | null = null;
  private fundiendo = false;
  private arrastre: { id: number | null; tipo: string; ghost: Phaser.GameObjects.Image | null } | null = null;
  private tiempoReal = 0;
  private cuadro = 0;
  enTitulo = true;
  colocando: string | null = null;
  lista = false;

  constructor() { super("Laboratorio"); }

  create(): void {
    const reg = this.registry.get("juego") as Juego;
    this.juego = reg;
    const t = this.textures;
    t.addCanvas("v:pared", pintarPared());
    t.addCanvas("v:suelo", pintarSuelo());
    t.addCanvas("v:frente", pintarFrente());
    t.addCanvas("v:halo", pintarHalo());
    t.addCanvas("v:haz", pintarHaz());
    t.addCanvas("v:punto", pintarPunto());
    this.arte = crearObjetos();
    for (const [k, s] of Object.entries(this.arte)) t.addCanvas(`o:${k}`, s.cv);
    for (const k of Object.keys(CATALOGO)) if (this.arte[k]) t.addCanvas(`i:${k}`, icono(k, this.arte, 96));
    // Una sombra suave para todo lo que pisa el suelo
    const sc = document.createElement("canvas"); sc.width = 128; sc.height = 32;
    const sx = sc.getContext("2d") as CanvasRenderingContext2D;
    const gr = sx.createRadialGradient(64, 16, 2, 64, 16, 62); gr.addColorStop(0, "rgba(0,0,0,0.7)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    sx.fillStyle = gr; sx.save(); sx.scale(1, 0.26); sx.fillRect(0, 0, 128, 128); sx.restore();
    t.addCanvas("v:sombra", sc);
    const ar = document.createElement("canvas"); ar.width = 256; ar.height = 64;
    const ax = ar.getContext("2d") as CanvasRenderingContext2D;
    ax.strokeStyle = "rgba(70,217,232,0.9)"; ax.lineWidth = 3; ax.beginPath(); ax.ellipse(128, 32, 118, 22, 0, 0, Math.PI * 2); ax.stroke();
    ax.strokeStyle = "rgba(70,217,232,0.25)"; ax.lineWidth = 8; ax.beginPath(); ax.ellipse(128, 32, 124, 26, 0, 0, Math.PI * 2); ax.stroke();
    t.addCanvas("v:aro", ar);

    const alto = (k: string): number => (this.textures.get(k).getSourceImage() as HTMLCanvasElement).height;
    this.fondos = [
      this.add.tileSprite(0, 0, MUNDO_W, alto("v:pared"), "v:pared").setOrigin(0, 0).setDepth(0),
      this.add.tileSprite(0, SUELO_Y, MUNDO_W, alto("v:suelo"), "v:suelo").setOrigin(0, 0).setDepth(10),
      this.add.tileSprite(0, 0, MUNDO_W, alto("v:frente"), "v:frente").setOrigin(0, 0).setDepth(100),
    ];
    this.noche = this.add.rectangle(0, 0, MUNDO_W, MUNDO_H, 0x03101c, 0).setOrigin(0, 0).setDepth(150);

    // Luces: suman encima (mezcla aditiva)
    const luz = (x: number, y: number, esc: number, color: number, alpha: number, vel = 0, tex = "v:halo"): Phaser.GameObjects.Image => {
      const im = this.add.image(x, y, tex).setBlendMode(Phaser.BlendModes.ADD).setTint(color).setAlpha(alpha).setScale(esc).setDepth(160);
      if (vel) this.luces.push({ img: im, base: alpha, fase: Math.random() * 6, vel });
      return im;
    };
    luz(640, 330, 7.5, 0xffb35c, 0.45, 0.6);
    luz(640, 340, 2.4, 0xffd9a0, 0.5, 0.9);
    for (const x of [400, 1050, 1700, 2250]) {
      luz(x, 125, 3, 0xbfeaf2, 0.35, 0.3);
      this.add.image(x, 130, "v:haz").setBlendMode(Phaser.BlendModes.ADD).setTint(0xbfeaf2).setAlpha(0.07).setScale(2.4, 2.6).setOrigin(0.5, 0).setDepth(160);
    }
    for (const x of [1960, 2230, 2470]) luz(x, 700, x === 2470 ? 4.5 : 6.5, x === 2230 ? 0x46d9e8 : 0x7cf08a, 0.22, 0.7);
    this.baliza = luz(2510, 322, 2.6, 0xff5a4d, 0.0);
    luz(1480, 560, 8, 0x46d9e8, 0.1, 0.2);

    // Burbujas en los tubos, polvo y esporas
    for (const [x, ancho] of [[1960, 150], [2230, 150], [2470, 100]] as number[][]) {
      this.add.particles(0, 0, "v:punto", { x: { min: x - ancho / 2, max: x + ancho / 2 }, y: { min: 880, max: 1000 }, speedY: { min: -70, max: -130 }, speedX: { min: -8, max: 8 }, scale: { start: 0.18, end: 0.5 }, alpha: { start: 0.55, end: 0 }, lifespan: 4200, frequency: 420, blendMode: "ADD", tint: 0xc8fff0 }).setDepth(40);
    }
    this.add.particles(0, 0, "v:punto", { x: { min: 80, max: MUNDO_W - 80 }, y: { min: 200, max: SUELO_Y }, speedY: { min: -10, max: -3 }, speedX: { min: -6, max: 6 }, scale: { start: 0.1, end: 0.28 }, alpha: { start: 0, end: 0.3 }, lifespan: 7000, frequency: 160, blendMode: "ADD", tint: 0xbfeaf2 }).setDepth(155);
    this.chispas = this.add.particles(0, 0, "v:punto", { emitting: false, speed: { min: 120, max: 460 }, scale: { start: 0.35, end: 0 }, alpha: { start: 1, end: 0 }, lifespan: 420, gravityY: 900, blendMode: "ADD", tint: 0xfff0a0 }).setDepth(120);
    this.polvo = this.add.particles(0, 0, "v:punto", { emitting: false, speed: { min: 20, max: 90 }, speedY: { min: -60, max: -10 }, scale: { start: 0.45, end: 0.9 }, alpha: { start: 0.35, end: 0 }, lifespan: 520, tint: 0x9db3b4 }).setDepth(26);
    this.premios = this.add.particles(0, 0, "v:punto", { emitting: false, speed: { min: 40, max: 200 }, scale: { start: 0.5, end: 0 }, alpha: { start: 0.9, end: 0 }, lifespan: 1500, gravityY: -120, blendMode: "ADD", tint: 0x7cf0e8 }).setDepth(125);
    this.migas = this.add.particles(0, 0, "v:punto", { emitting: false, speed: { min: 60, max: 240 }, scale: { start: 0.25, end: 0 }, alpha: { start: 1, end: 0 }, lifespan: 480, gravityY: 800, tint: 0x7fb6ff }).setDepth(120);

    // Camara
    const cam = this.cameras.main;
    cam.setBackgroundColor("#040a0d");
    this.zoomActual = this.zoomPanorama();
    cam.setZoom(this.zoomActual);
    cam.centerOn(MUNDO_W / 2, MUNDO_H / 2);

    // Criaturas
    for (const c of this.juego.sim.criaturas) this.crearCriatura(c);
    this.salaPintada = this.juego.salaVista;
    this.cambiarSala();
    this.input.mouse?.disableContextMenu();
    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => this.alPulsar(p));
    this.input.on("pointermove", (p: Phaser.Input.Pointer) => this.alMover(p));
    this.input.on("pointerup", (p: Phaser.Input.Pointer) => this.alSoltar(p));
    // Rueda sobre la sala (no sobre la interfaz): hacia arriba se acerca (sala, seguir, cerca) y hacia abajo se aleja, un paso por gesto.
    // Se escucha en la ventana (no en el lienzo de Phaser) para que funcione igual con cualquier raton o panel tactil.
    let ultimaRueda = 0;
    const rueda = (e: WheelEvent): void => {
      if (this.enTitulo || e.deltaY === 0) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest?.(".va-panel, .va-pie, .va-barra, .va-modal, .va-titulo, .va-lengueta, .va-puertas")) return;
      const ahora = performance.now();
      if (ahora - ultimaRueda < 220) return;
      ultimaRueda = ahora;
      const orden = ["panorama", "seguir", "cercano"] as const;
      const i = orden.indexOf(this.juego.ajustes.camara);
      const n = Math.max(0, Math.min(orden.length - 1, i + (e.deltaY < 0 ? 1 : -1)));
      if (n !== i) this.juego.fijarCamara(orden[n]);
    };
    window.addEventListener("wheel", rueda, { passive: true });
    this.events.once("shutdown", () => window.removeEventListener("wheel", rueda));
    this.juego.on("simNueva", () => this.reiniciar());
    this.juego.on("premio", (id) => this.efectoPremio(id as number));
    this.juego.on("susto", (id) => this.efectoSusto(id as number));
    this.scale.on("resize", () => { this.zoomActual = this.zoomObjetivo(); });
    // Donde esta el raton y si esta sobre la sala (y no sobre un panel), para el atajo de quitar objetos
    const sobreBandeja = (e: PointerEvent): boolean => !!(document.elementFromPoint(e.clientX, e.clientY)?.closest(".va-pie")) || e.clientY > window.innerHeight - 40;
    const seguir = (e: PointerEvent): void => {
      this.raton = { x: e.clientX, y: e.clientY, enSala: e.target instanceof HTMLCanvasElement };
      if (this.arrastre?.id == null) return;
      // El objeto sigue al raton aunque pase por encima de la interfaz, y la bandeja avisa de que ahi se quita
      const w = this.cameras.main.getWorldPoint(e.clientX, e.clientY);
      this.juego.mover(this.arrastre.id, unidades(w.x));
      document.querySelector(".va-pie")?.classList.toggle("recibe", sobreBandeja(e));
    };
    const soltar = (e: PointerEvent): void => {
      const a = this.arrastre;
      if (!a || a.id == null) return;
      document.querySelector(".va-pie")?.classList.remove("recibe");
      this.arrastre = null;
      this.input.setDefaultCursor("default");
      if (sobreBandeja(e)) { this.juego.quitar(a.id); this.juego.emit("quitadoConArrastre"); } else this.juego.guardar();
    };
    // Arrastrar con el boton derecho o el central mueve la camara (en los planos cercanos)
    let paneo: { x: number; y: number } | null = null;
    const empezarPaneo = (e: PointerEvent): void => {
      if ((e.button !== 2 && e.button !== 1) || this.enTitulo || !(e.target instanceof HTMLCanvasElement) || (this.juego.ajustes.camara === "panorama" && this.mundoW <= MUNDO_W)) return;
      paneo = { x: e.clientX, y: e.clientY };
      this.input.setDefaultCursor("grabbing");
    };
    const moverPaneo = (e: PointerEvent): void => {
      if (!paneo) return;
      const z = this.cameras.main.zoom;
      this.desplazamiento.x -= (e.clientX - paneo.x) / z;
      this.desplazamiento.y -= (e.clientY - paneo.y) / z;
      paneo = { x: e.clientX, y: e.clientY };
    };
    const acabarPaneo = (): void => { if (paneo) { paneo = null; this.input.setDefaultCursor("default"); } };
    window.addEventListener("pointerdown", empezarPaneo);
    window.addEventListener("pointermove", moverPaneo);
    window.addEventListener("pointerup", acabarPaneo);
    this.juego.on("camara", () => { this.desplazamiento.x = 0; this.desplazamiento.y = 0; });
    this.juego.on("seleccion", () => { this.desplazamiento.x = 0; this.desplazamiento.y = 0; });
    window.addEventListener("pointermove", seguir);
    window.addEventListener("pointerup", soltar);
    this.events.once("shutdown", () => { window.removeEventListener("pointerdown", empezarPaneo); window.removeEventListener("pointermove", moverPaneo); window.removeEventListener("pointerup", acabarPaneo); window.removeEventListener("pointermove", seguir); window.removeEventListener("pointerup", soltar); });
    this.lista = true;
  }

  /** Se ha cambiado de simulacion: se quitan los dibujos de la anterior. */
  private reiniciar(): void {
    for (const s of this.crit.values()) { s.img.destroy(); s.sombra.destroy(); s.etiqueta.destroy(); s.aro.destroy(); s.burbuja.destroy(); }
    for (const s of this.objs.values()) this.destruirObjeto(s);
    for (const t of this.transitos.values()) if (t.carga) this.destruirObjeto(t.carga);
    this.transitos.clear(); this.pasarEn = null;
    for (const q of this.juego.sim.cruces) this.crucesVistos.add(q);
    for (const id of this.crit.keys()) this.textures.remove(`crit:${id}`);
    this.crit.clear(); this.objs.clear(); this.vistas.clear(); this.prevC.clear(); this.prevO.clear();
    this.acc = 0;
    this.salaSeleccionadaAntes = this.juego.criatura.sala;
    // La sala nueva puede medir otra cosa aunque tenga el mismo numero
    this.cambiarSala();
  }

  private destruirObjeto(s: SprObjeto): void {
    s.img.destroy(); s.sombra.destroy(); s.extra.forEach((q) => q.destroy());
    if (s.puerta) { s.puerta.hoja.destroy(); s.puerta.luz.destroy(); s.puerta.rotulo.destroy(); s.puerta.estado.destroy(); s.puerta.franja.destroy(); }
  }

  /* ---------- Camara ---------- */
  private zoomPanorama(): number {
    const { width: w, height: h } = this.scale;
    return Math.max(w / Math.min(this.mundoW, MUNDO_W), h / MUNDO_H);
  }

  /** Se pasa a dibujar otra sala: su ancho, su color y sus objetos (los sprites de la anterior se quitan). */
  private cambiarSala(): void {
    const j = this.juego;
    this.salaPintada = j.salaVista;
    const sala = j.salaActual;
    this.mundoW = Math.round(sala.mundo.ancho * ESCALA + 2 * 40);
    for (const f of this.fondos) { f.setSize(this.mundoW, f.height); f.setTint(TINTE_SALA[sala.tipo] ?? 0xffffff); }
    this.noche?.setSize(this.mundoW, MUNDO_H);
    for (const s of this.objs.values()) this.destruirObjeto(s);
    this.objs.clear(); this.prevO.clear();
    for (const t of this.transitos.values()) if (t.carga) { this.destruirObjeto(t.carga); t.carga = null; }
    this.pasarEn = null;
    for (const c of j.sim.criaturas) this.prevC.set(c.id, c.x);
    this.desplazamiento.x = 0; this.desplazamiento.y = 0;
    const s = this.crit.get(j.criatura.id);
    const t = this.transitos.get(j.criatura.id);
    // Al llegar siguiendo a una criatura, la camara ya esta en la puerta por la que sale
    this.centro.x = j.criatura.sala !== j.salaVista ? this.mundoW / 2 : t && t.cruce.a.sala === j.salaVista ? px(t.cruce.a.x) : s ? px(j.criatura.x) : this.mundoW / 2;
    if (s) s.x = this.centro.x;
    const cam = this.cameras.main;
    cam.resetFX();
    if (this.lista && !this.enTitulo) cam.fadeIn(260, 4, 10, 13);
  }

  /** Apunta los cruces nuevos de la simulacion y prepara su dibujo. */
  private anotarCruces(): void {
    const sim = this.juego.sim;
    for (const q of sim.cruces) {
      if (this.crucesVistos.has(q)) continue;
      this.crucesVistos.add(q);
      const viejo = this.transitos.get(q.criatura);
      if (viejo?.carga) this.destruirObjeto(viejo.carga);
      const t: Transito = { cruce: q, ini: this.tiempoReal, sale: null, carga: null };
      if (q.de.sala === this.salaPintada && q.lleva !== null) {
        // Lo que lleva sale de la sala con ella: su dibujo la acompana hasta la puerta en lugar de desaparecer
        const o = this.objs.get(q.lleva);
        if (o) { t.carga = o; this.objs.delete(q.lleva); this.prevO.delete(q.lleva); }
      }
      this.transitos.set(q.criatura, t);
      const c = sim.criatura(q.criatura);
      if (c) this.prevC.set(c.id, c.x);
    }
  }

  /** Dibuja a una criatura entrando por la puerta de la sala que deja. Devuelve false cuando ya no se ve. */
  private pintarEntrando(c: Criatura, t: Transito, alpha: number, dtAnim: number, dtR: number): boolean {
    const p = (this.tiempoReal - t.ini) / T_CRUCE;
    if (p >= 1) { if (t.carga) { this.destruirObjeto(t.carga); t.carga = null; } return false; }
    const s = this.crit.get(c.id)!;
    this.pintar(c, alpha, dtAnim, dtR);
    // Primero llega al hueco y despues se aleja hacia dentro
    const anda = Math.min(1, p / 0.45), entra = Math.max(0, (p - 0.35) / 0.65);
    this.ponerEnPuerta(s, px(t.cruce.de.desde + (t.cruce.de.x - t.cruce.de.desde) * anda), entra, t.carga, c.dir);
    return true;
  }

  /** La dibuja saliendo por la puerta de la sala a la que llega, hasta su sitio de verdad. */
  private pintarSaliendo(c: Criatura, t: Transito): void {
    t.sale ??= this.tiempoReal;
    const p = (this.tiempoReal - t.sale) / T_CRUCE;
    const s = this.crit.get(c.id)!;
    const lleva = t.cruce.lleva !== null ? this.objs.get(t.cruce.lleva) ?? null : null;
    if (p >= 1) { if (lleva) { lleva.img.setAlpha(1); lleva.sombra.setAlpha(0.7); } this.transitos.delete(c.id); return; }
    const dentro = Math.max(0, 1 - p / 0.6), anda = Math.max(0, (p - 0.35) / 0.65);
    this.ponerEnPuerta(s, px(t.cruce.a.x) + (s.x - px(t.cruce.a.x)) * anda, dentro, lleva, c.dir);
    if (lleva && dentro === 0) lleva.img.setAlpha(1);
  }

  /** Coloca a una criatura (y lo que lleva) en el hueco de una puerta. `dentro` va de 0 (en la sala) a 1 (perdida en el paso). */
  private ponerEnPuerta(s: SprCriatura, x: number, dentro: number, carga: SprObjeto | null, dir: number): void {
    const esc = 1 - 0.28 * dentro, a = 1 - dentro * dentro;
    s.x = x;
    s.img.setPosition(x, PIES - 34 * dentro).setScale(esc / lienzoCriatura.res).setAlpha(a);
    s.sombra.setPosition(x, PIES + 6 - 34 * dentro).setAlpha(0.7 * a);
    s.aro.setAlpha(s.aro.alpha * a).setX(x);
    s.etiqueta.setX(x).setAlpha(0);
    s.burbuja.setX(x).setAlpha(0);
    if (carga) this.enLaBoca(carga, x, dir, esc, 34 * dentro, a);
  }

  /** Lo que lleva se dibuja en su boca, por delante de ella. */
  private enLaBoca(o: SprObjeto, x: number, dir: number, esc = 1, sube = 0, alfa = 1): void {
    // Cuelga de la boca, algo mas pequeno, para que se le vea la cara
    const k = 0.62 * esc, bx = x + dir * 122 * esc, by = Math.min(PIES - 8, PIES - 132 * esc + o.img.height * o.img.originY * k) - sube;
    o.boca = { x: bx, y: by, suelto: null };
    o.img.setPosition(bx, by).setRotation(dir * 0.1).setScale(k).setDepth(60).setAlpha(alfa);
    o.sombra.setAlpha(0);
  }

  private mostrarCriatura(s: SprCriatura, ver: boolean): void {
    s.img.setVisible(ver); s.sombra.setVisible(ver); s.etiqueta.setVisible(ver); s.aro.setVisible(ver); s.burbuja.setVisible(ver);
  }

  private zoomObjetivo(): number {
    if (this.enTitulo) return this.zoomPanorama() * 1.25;
    const base = this.zoomPanorama();
    const m = this.juego.ajustes.camara;
    return m === "panorama" ? base : m === "seguir" ? base * 1.7 : base * 2.35;
  }

  private moverCamara(dt: number): void {
    const cam = this.cameras.main;
    const k = 1 - Math.exp(-dt * 2.6);
    const zObj = this.zoomObjetivo();
    this.zoomActual += (zObj - this.zoomActual) * k;
    cam.setZoom(this.zoomActual);
    let tx = this.mundoW / 2;
    let ty = MUNDO_H / 2;
    const base = this.zoomPanorama();
    if (this.enTitulo) {
      tx = this.mundoW / 2 + Math.sin(this.tiempoReal * 0.07) * 700;
      ty = SUELO_Y - 340;
    } else if (this.juego.ajustes.camara === "panorama") {
      ty = (MUNDO_H / 2);
      // Si sobra alto, se muestra mas suelo que techo
      const alto = cam.height / this.zoomActual;
      ty = Math.min(MUNDO_H - alto / 2, Math.max(alto / 2, SUELO_Y - alto * 0.62));
      // En una sala mas ancha que la pantalla, el panorama acompana a la criatura elegida
      if (this.mundoW > MUNDO_W) { const s = this.crit.get(this.juego.criatura.id); if (s && this.siguiendola()) tx = s.x; }
    } else {
      const c = this.juego.criatura;
      const s = this.crit.get(c.id);
      if (this.siguiendola()) tx = s ? s.x : px(c.x);
      ty = SUELO_Y - (this.juego.ajustes.camara === "cercano" ? 215 : 255);
    }
    if (this.juego.ajustes.camara === "panorama" && this.mundoW <= MUNDO_W) { this.desplazamiento.x = 0; this.desplazamiento.y = 0; }
    tx += this.desplazamiento.x; ty += this.desplazamiento.y;
    const c0 = this.centro;
    const kc = this.juego.ajustes.camara === "seguir" || this.juego.ajustes.camara === "cercano" ? 1 - Math.exp(-dt * 2.2) : 1 - Math.exp(-dt * 3);
    c0.x += (tx - c0.x) * kc;
    c0.y += (ty - c0.y) * kc;
    // La interfaz de abajo (la bandeja) tapa parte de la pantalla: la camara baja el centro para que el suelo y los objetos queden libres
    this.margen += (this.juego.margenInferior - this.margen) * k;
    const desp = this.margen / (2 * this.zoomActual);
    const mw = cam.width / this.zoomActual / 2, mh = cam.height / this.zoomActual / 2;
    const cx = Math.min(this.mundoW - mw, Math.max(mw, c0.x));
    const cy = Math.min(MUNDO_H - mh + desp, Math.max(mh, c0.y + desp));
    cam.centerOn(cx, cy);
    void base;
  }

  /** Si la criatura elegida se ve en la sala que se dibuja (o esta saliendo de ella por una puerta). */
  private siguiendola(): boolean {
    const c = this.juego.criatura;
    if (c.sala === this.salaPintada) return true;
    const t = this.transitos.get(c.id);
    return !!t && t.cruce.de.sala === this.salaPintada && this.tiempoReal - t.ini < T_CRUCE + 0.3;
  }

  private pan(xPx: number): number {
    const cam = this.cameras.main;
    const mitad = cam.width / this.zoomActual / 2;
    return Math.max(-1, Math.min(1, (xPx - (cam.midPoint.x)) / mitad));
  }

  /* ---------- Criaturas ---------- */
  private crearCriatura(c: Criatura): void {
    const L = lienzoCriatura;
    const key = `crit:${c.id}`;
    const tex = this.textures.createCanvas(key, Math.round(L.w * L.res), Math.round(L.h * L.res)) as Phaser.Textures.CanvasTexture;
    const ctx = tex.getContext();
    const sombra = this.add.image(0, PIES, "v:sombra").setDepth(29).setAlpha(0.8).setScale(4.2, 2.4);
    const img = this.add.image(0, PIES, key).setOrigin(L.ox / L.w, L.oy / L.h).setScale(1 / L.res).setDepth(30 + c.id);
    const aro = this.add.image(0, PIES + 2, "v:aro").setDepth(28).setAlpha(0).setScale(1.5);
    const etiqueta = this.add.text(0, 0, c.nombre.toUpperCase(), { fontFamily: '"Chakra Petch", sans-serif', fontSize: "26px", color: "#d9e4de" }).setOrigin(0.5, 1).setDepth(140).setAlpha(0.85);
    etiqueta.setLetterSpacing(4);
    const burbuja = this.add.container(0, 0).setDepth(141).setAlpha(0);
    this.vistas.set(c.id, nuevaVista(c.id * 977 + 13));
    this.crit.set(c.id, { img, sombra, tex, ctx, etiqueta, aro, burbuja, burbujaClave: "", burbujaAlpha: 0, ultT: c.t, ultDano: c.ultimoDano, proxRonquido: 3, proxVoz: 6, durmiendo: false, x: px(c.x), y: PIES });
    this.prevC.set(c.id, c.x);
  }

  /* ---------- Objetos ---------- */
  private crearObjeto(o: Objeto): SprObjeto {
    const a = this.arte[o.tipo === "placa" ? "placa_on" : o.tipo] ?? this.arte.fruta;
    const def = CATALOGO[o.tipo];
    const tex = o.tipo === "placa" ? "o:placa_on" : `o:${o.tipo}`;
    const sombra = this.add.image(0, PIES, "v:sombra").setDepth(19).setAlpha(0.7);
    const prof = o.tipo === "placa" ? 17 : o.tipo === "granulo" ? 22 : def.masa > 0 ? 24 : 21;
    const img = this.add.image(0, 0, tex).setOrigin(a.ax, a.ay).setDepth(prof);
    const extra: Phaser.GameObjects.Image[] = [];
    if (o.tipo === "palanca" || o.tipo === "palanca_rota") {
      extra.push(this.add.image(0, 0, "o:palanca_brazo").setOrigin(0.5, 0.93).setDepth(prof + 1));
      extra.push(this.add.image(0, 0, "v:halo").setBlendMode(Phaser.BlendModes.ADD).setTint(0x7cf08a).setAlpha(0).setScale(2.6).setDepth(160));
    } else if (o.tipo === "placa") {
      extra.push(this.add.image(0, 0, "v:halo").setBlendMode(Phaser.BlendModes.ADD).setTint(0xff5a4d).setAlpha(0).setScale(5, 1.2).setDepth(160));
    } else if (o.tipo.startsWith("foco")) {
      extra.push(this.add.image(0, 0, "v:halo").setBlendMode(Phaser.BlendModes.ADD).setTint(o.tipo === "foco_azul" ? 0x46d9e8 : 0xff5a4d).setAlpha(0.3).setScale(3.2).setDepth(160));
    }
    if (o.tipo === "puerta") {
      const sala = o.destino ? this.juego.sim.salas[o.destino.sala] : undefined;
      const color = COLOR_SALA[sala?.tipo ?? ""] ?? 0x9db3b4;
      img.setDepth(12);
      sombra.setVisible(false);
      const puerta = {
        hoja: this.add.image(0, 0, "o:puerta_hoja").setOrigin(0.5, 0).setDepth(13),
        luz: this.add.circle(0, 0, 10, 0x7cf08a).setStrokeStyle(3, 0x071216).setDepth(14),
        rotulo: this.add.text(0, 0, "", { fontFamily: '"Chakra Petch", sans-serif', fontSize: "30px", fontStyle: "600", color: "#e6efe9" }).setOrigin(0.5, 0.5).setDepth(14),
        estado: this.add.text(0, 0, "", { fontFamily: '"Chakra Petch", sans-serif', fontSize: "20px", fontStyle: "600", color: "#d9e4de" }).setOrigin(0, 0.5).setDepth(14),
        franja: this.add.rectangle(0, 0, PUERTA.w - 48, 5, color).setDepth(14),
        ap: o.cerrada ? 0 : 1, cerrada: !!o.cerrada,
      };
      return { img, sombra, extra, tipo: o.tipo, nace: this.tiempoReal - 9, rot: 0, ultX: o.x, ultPx: px(o.x), squash: 0, aterrizo: true, chispa: 0, puerta };
    }
    return { img, sombra, extra, tipo: o.tipo, nace: this.tiempoReal, rot: 0, ultX: o.x, ultPx: px(o.x), squash: 0, aterrizo: o.z <= 0, chispa: 0 };
  }

  private actualizarObjetos(alpha: number, dt: number): void {
    const mundo = this.juego.mundoVisto;
    const vivos = new Set<number>();
    for (const o of mundo.objetos) {
      vivos.add(o.id);
      let s = this.objs.get(o.id);
      if (!s) { if (o.z > 300 && (o.tipo === "fruta" || o.tipo === "granulo")) this.destelloTecho(px(o.x)); s = this.crearObjeto(o); this.objs.set(o.id, s); this.prevO.set(o.id, { x: o.x, z: o.z, vz: o.vz }); }
      const def = CATALOGO[o.tipo];
      const pv = this.prevO.get(o.id) ?? { x: o.x, z: o.z, vz: o.vz };
      const x = px(pv.x + (o.x - pv.x) * alpha);
      const a = this.arte[o.tipo === "placa" ? (o.activo ? "placa_on" : "placa_off") : o.tipo] ?? this.arte.fruta;
      // La altura se interpola con la caida real (parabola), no en linea recta entre pasos: cae de forma suave y rebota donde toca
      const tau = alpha * DT;
      const rebote = pv.vz * o.vz < 0 || (pv.z <= 0 && o.z > 0);
      const zU = (o.z > 0 || pv.z > 0) && !rebote ? Math.max(0, pv.z + pv.vz * tau - 350 * tau * tau) : pv.z + (o.z - pv.z) * alpha;
      const z = Math.max(0, zU) * ESCALA;
      const edad = this.tiempoReal - s.nace;
      const pop = Math.min(1, 0.4 + edad * 4);
      let y: number;
      if (o.tipo === "pelota") {
        const r = a.cv.height * 0.45;
        y = PIES - r - z;
        s.rot += (x - s.ultPx) / r;
        s.img.setRotation(s.rot);
      } else {
        y = PIES - z;
        // Lo que cae se balancea un poco en el aire
        if (z > 6 && o.tipo !== "placa" && def.masa > 0) s.img.setRotation(Math.sin(edad * 7 + o.id) * 0.14);
        else if (o.tipo !== "placa" && def.masa > 0) s.img.setRotation(s.img.rotation * 0.8);
      }
      s.ultX = o.x;
      s.ultPx = x;
      if (o.tipo === "placa") s.img.setTexture(o.activo ? "o:placa_on" : "o:placa_off");
      s.squash *= Math.exp(-dt * 14);
      s.img.setPosition(x, y).setScale(pop * (1 + 0.14 * s.squash), pop * (1 - 0.2 * s.squash));
      const alto = a.cv.height * a.ay;
      s.sombra.setPosition(x, PIES + 4).setScale((def.peligro ? 2.6 : 1.2 + alto / 220) * (1 - Math.min(0.5, z / 700)), 1.6).setAlpha(0.7 * (1 - Math.min(0.7, z / 500)));
      if (!s.aterrizo && o.z <= 0 && edad > 0.2) {
        s.aterrizo = true;
        s.squash = 1;
        this.polvo?.explode(6, x, PIES + 4);
        sonido.bote(this.pan(x), o.tipo === "fruta" ? 0.1 : 0.06);
      }
      // Rasgos propios de cada objeto
      const e = s.extra;
      if (s.boca && o.llevadoPor === undefined) {
        // Lo acaba de soltar: va de la boca al sitio donde queda de verdad
        s.boca.suelto ??= this.tiempoReal;
        const q = Math.min(1, (this.tiempoReal - s.boca.suelto) / 0.25);
        s.img.setPosition(s.boca.x + (x - s.boca.x) * q, s.boca.y + (y - s.boca.y) * q * q).setAlpha(1).setDepth(def.masa > 0 ? 24 : 21);
        if (q >= 1) s.boca = undefined;
      }
      if (s.puerta) this.actualizarPuerta(o, s, x, dt);
      if ((o.tipo === "palanca" || o.tipo === "palanca_rota") && e.length) {
        const t = mundo.t - o.luz;
        const pulso = t >= 0 && t < 0.6 ? Math.sin((t / 0.6) * Math.PI) : 0;
        e[0].setPosition(x, y - a.cv.height * a.ay * 0.45).setRotation(-0.6 + pulso * 1.3);
        e[1].setPosition(x - 20, y - a.cv.height * 0.67).setAlpha(o.tipo === "palanca" ? 0.25 + 0.5 * pulso : 0.1 * pulso).setTint(o.tipo === "palanca" ? 0x7cf08a : 0xff5a4d);
      } else if (o.tipo === "placa" && e.length) {
        const parpadeo = 0.5 + 0.5 * Math.sin(this.tiempoReal * 16) * Math.sin(this.tiempoReal * 5.3);
        e[0].setPosition(x, y - 14).setAlpha(o.activo ? 0.25 + 0.35 * parpadeo : 0);
        if (o.activo) {
          for (const c of this.juego.criaturasVistas) {
            if (Math.abs(c.x - o.x) <= (def.peligro?.ancho ?? 0) / 2) {
              s.chispa -= dt;
              if (s.chispa <= 0) { s.chispa = 0.09; this.chispas?.explode(4, px(c.x) + (Math.random() - 0.5) * 100, PIES - 10); this.cameras.main.shake(60, 0.0016); }
            }
          }
        }
      } else if (o.tipo.startsWith("foco") && e.length) {
        const t = mundo.t - o.luz;
        const flash = t >= 0 && t < 0.4 ? 1 - t / 0.4 : 0;
        e[0].setPosition(x, y - a.cv.height * 0.72).setAlpha(0.28 + 0.07 * Math.sin(this.tiempoReal * 2 + o.id) + flash * 0.6).setScale(3.2 + flash * 2);
      }
    }
    for (const [id, s] of this.objs) {
      if (vivos.has(id)) continue;
      if (s.tipo === "fruta" || s.tipo === "granulo" || s.tipo === "baya") this.migas?.explode(8, s.img.x, s.img.y - 30);
      this.destruirObjeto(s);
      this.objs.delete(id); this.prevO.delete(id);
    }
  }

  /** La puerta se dibuja segun su estado de verdad: la hoja sube o baja cuando la simulacion la abre o la cierra. */
  private actualizarPuerta(o: Objeto, s: SprObjeto, x: number, dt: number): void {
    const p = s.puerta!;
    const cerrada = !!o.cerrada;
    if (cerrada !== p.cerrada) { p.cerrada = cerrada; sonido.puerta(); }
    const meta = cerrada ? 0 : 1;
    p.ap = meta > p.ap ? Math.min(meta, p.ap + dt / T_PUERTA) : Math.max(meta, p.ap - dt / T_PUERTA);
    const arriba = PIES - PUERTA.hh, sube = Math.round(p.ap * PUERTA.hh);
    // Lo que ya ha subido queda dentro del dintel y no se dibuja
    p.hoja.setVisible(sube < PUERTA.hh - 1).setPosition(x, arriba - sube).setCrop(0, sube, PUERTA.hw, PUERTA.hh - sube);
    const alto = arriba - PUERTA.hy;
    p.luz.setPosition(x - 58, alto + 99).setFillStyle(cerrada ? 0xff5a4d : 0x7cf08a);
    p.estado.setPosition(x - 38, alto + 100);
    const dice = cerrada ? "CERRADA" : "ABIERTA";
    if (p.estado.text !== dice) p.estado.setText(dice).setColor(cerrada ? "#ff9a8f" : "#a9efb2");
    const sala = o.destino ? this.juego.sim.salas[o.destino.sala] : undefined;
    const texto = sala?.nombre ?? "Otra sala";
    // El nombre cabe siempre en la placa: los largos se achican
    if (p.rotulo.text !== texto) { p.rotulo.setText(texto); p.rotulo.setScale(Math.min(1, (PUERTA.w - 62) / p.rotulo.width)); }
    p.franja.setPosition(x, alto + 75);
    p.rotulo.setPosition(x, alto + 51);
  }

  /** Una trampilla del techo que se abre un instante donde cae algo del dispensador. */
  private destelloTecho(x: number): void {
    const h = this.add.image(x, 168, "v:halo").setBlendMode(Phaser.BlendModes.ADD).setTint(0xbfeaf2).setAlpha(0.8).setScale(1.6, 0.8).setDepth(160);
    this.tweens.add({ targets: h, alpha: 0, scaleX: 3, duration: 520, ease: "Quad.easeOut", onComplete: () => h.destroy() });
    sonido.fruta(this.pan(x));
  }

  /* ---------- Un fotograma ---------- */
  update(_t: number, deltaMs: number): void {
    if (!this.lista) return;
    const dtR = Math.min(0.1, deltaMs / 1000);
    this.tiempoReal += dtR;
    this.cuadro++;
    const j = this.juego;
    const vel = j.pausado ? 0 : j.ajustes.velocidad;
    const sim = j.sim;
    // Si la criatura elegida cruza una puerta y se la sigue de cerca, la vista pasa a su sala
    const selSala = j.criatura.sala;
    if (selSala !== this.salaSeleccionadaAntes) {
      this.salaSeleccionadaAntes = selSala;
      // Primero se la ve entrar por la puerta, y entonces la vista pasa con un fundido
      if (j.ajustes.camara !== "panorama" && selSala !== j.salaVista) { this.pasarEn = this.tiempoReal + T_CRUCE; this.fundiendo = false; }
    }
    if (this.pasarEn !== null && !this.fundiendo && this.tiempoReal >= this.pasarEn - T_FUNDIDO) { this.fundiendo = true; this.cameras.main.fadeOut(T_FUNDIDO * 1000, 4, 10, 13); }
    if (this.pasarEn !== null && this.tiempoReal >= this.pasarEn) {
      this.pasarEn = null;
      if (selSala !== j.salaVista) j.verSala(selSala); else this.cameras.main.fadeIn(200, 4, 10, 13);
    }
    if (this.salaPintada !== j.salaVista) this.cambiarSala();
    this.acc += dtR * vel;
    let n = 0;
    while (this.acc >= DT && n < 160) {
      if (this.acc < 2 * DT || n === 159) this.instantanea();
      sim.paso(DT);
      this.acc -= DT;
      n++;
    }
    if (n >= 160) this.acc = 0;
    this.anotarCruces();
    const alpha = this.acc / DT;
    const dtAnim = dtR * Math.min(vel, 4);

    this.moverCamara(dtR);
    this.actualizarObjetos(alpha, dtR);
    for (const c of sim.criaturas) {
      if (!this.crit.has(c.id)) this.crearCriatura(c);
      const s = this.crit.get(c.id)!;
      const t = this.transitos.get(c.id);
      const aqui = c.sala === this.salaPintada;
      if (t && t.cruce.de.sala === this.salaPintada && t.cruce.a.sala !== this.salaPintada && this.pintarEntrando(c, t, alpha, dtAnim, dtR)) { this.mostrarCriatura(s, true); continue; }
      this.mostrarCriatura(s, aqui);
      if (aqui) {
        this.pintar(c, alpha, dtAnim, dtR);
        const o = c.lleva !== null ? this.objs.get(c.lleva) : undefined;
        if (o) this.enLaBoca(o, s.x, c.dir, c.genoma.cuerpo.tamano);
        if (t) this.pintarSaliendo(c, t);
      } else {
        this.prevC.set(c.id, c.x);
        // Nadie lo va a ver salir: se olvida
        if (t && this.tiempoReal - t.ini > 4) this.transitos.delete(c.id);
      }
    }
    this.ambiente(dtR);
    this.autoguardado += dtR;
    if (this.autoguardado > 20) { this.autoguardado = 0; j.guardar(true); }
  }

  /** Posiciones justo antes del ultimo paso: sirven para suavizar el movimiento entre pasos de la simulacion. */
  private instantanea(): void {
    for (const c of this.juego.sim.criaturas) this.prevC.set(c.id, c.x);
    for (const o of this.juego.mundoVisto.objetos) this.prevO.set(o.id, { x: o.x, z: o.z, vz: o.vz });
  }

  private pintar(c: Criatura, alpha: number, dtAnim: number, dtR: number): void {
    const s = this.crit.get(c.id)!;
    const v = this.vistas.get(c.id)!;
    const prev = this.prevC.get(c.id) ?? c.x;
    const x = px(prev + (c.x - prev) * alpha);
    s.x = x;
    const foco = this.enfoque(c);
    actualizarVista(v, c, dtAnim, foco);
    // Cada criatura se redibuja una de cada dos veces (30 por segundo): se nota igual de fluido y cuesta la mitad (y dormida, un cuarto)
    if ((this.cuadro + c.id) % (v.pose.dormido > 0.9 ? 4 : 2) === 0) { pintarCriatura(s.ctx, v, c.genoma, c.huella); s.tex.refresh(); }
    const profundo = (c.id % 2) * 8;
    s.img.setPosition(x, PIES + profundo).setScale(1 / lienzoCriatura.res);
    if (!c.vivo) s.img.setTint(0x8a9a9a).setAlpha(0.8); else s.img.clearTint().setAlpha(1);
    s.sombra.setPosition(x, PIES + 6 + profundo).setScale(4 - v.pose.agacha * 0.3, 2.3).setAlpha(0.7);
    const sel = this.juego.seleccion === c.id && !this.enTitulo;
    s.aro.setPosition(x, PIES + 4 + profundo).setAlpha(sel ? 0.5 + 0.2 * Math.sin(this.tiempoReal * 3) : 0);
    const alto = 360 * c.genoma.cuerpo.tamano - v.pose.agacha * 130;
    s.etiqueta.setPosition(x, PIES - alto - 30).setAlpha(this.enTitulo ? 0 : sel ? 0.95 : 0.55).setFontSize(26);
    // Delante de una puerta su nombre taparia el rotulo
    for (const q of this.objs.values()) if (q.puerta && Math.abs(q.img.x - x) < 190) { s.etiqueta.setAlpha(0); break; }
    this.burbujaDe(c, s, x, PIES - alto - 70, sel, dtR);
    this.sonidos(c, s, v, x);
  }

  /** Hacia donde mira: lo que esta haciendo con algo, o lo que tiene a la vista. */
  private enfoque(c: Criatura): [number, number] | null {
    const a = c.accion;
    let tx: number | null = null;
    let ty = 0;
    if (a && a.obj >= 0) {
      if (a.esCriatura) { const o = this.juego.criaturasVistas.find((q) => 1000 + q.id === a.obj); if (o) tx = o.x; }
      else { const o = this.juego.mundoVisto.obj(a.obj); tx = o ? o.x : a.dest; ty = 0.5; }
    } else if (a && (a.v === "explorar" || a.v === "evitar")) { tx = a.dest; ty = 0; }
    if (tx === null) return null;
    const dx = (tx - c.x) * c.dir;
    return [Math.max(-1, Math.min(1, dx / 260)), ty];
  }

  /** Lo que piensa hacer, en una burbuja sobre la cabeza. */
  private burbujaDe(c: Criatura, s: SprCriatura, x: number, y: number, sel: boolean, dt: number): void {
    const a = c.accion;
    let clave = "";
    let icono_ = "";
    let texto = "";
    let color = "#d9e4de";
    if (!c.vivo) { clave = ""; }
    else if (c.incap >= 0) { clave = "+"; texto = "+"; color = "#ff7a6c"; }
    else if (c.dormido) { clave = "z"; texto = "Zzz"; }
    else if (a) {
      if (a.obj >= 0 && !a.esCriatura && a.v !== "evitar" && this.textures.exists(`i:${a.tipo}`)) { clave = `i:${a.tipo}`; icono_ = clave; }
      else if (a.v === "evitar") { clave = "!"; texto = "!"; color = "#ff7a6c"; }
      else if (a.v === "explorar") { clave = "?"; texto = "?"; }
      else if (a.v === "descansar") { clave = "…"; texto = "…"; }
      else if (a.esCriatura) { clave = "c"; texto = "♪"; }
    }
    const muestra = (sel || this.juego.observar) && !this.enTitulo && clave !== "";
    s.burbujaAlpha += ((muestra ? 1 : 0) - s.burbujaAlpha) * (1 - Math.exp(-dt * 6));
    if (clave !== s.burbujaClave && clave !== "") {
      s.burbuja.removeAll(true);
      const g = this.add.graphics();
      g.fillStyle(0x07151a, 0.82); g.lineStyle(3, 0x46d9e8, 0.7);
      g.fillRoundedRect(-52, -46, 104, 80, 20); g.strokeRoundedRect(-52, -46, 104, 80, 20);
      g.fillTriangle(-12, 33, 12, 33, 0, 52); g.lineBetween(-12, 34, 0, 51); g.lineBetween(12, 34, 0, 51);
      s.burbuja.add(g);
      if (icono_) s.burbuja.add(this.add.image(0, -6, icono_).setScale(0.78));
      else s.burbuja.add(this.add.text(0, -8, texto, { fontFamily: '"Chakra Petch", sans-serif', fontSize: "44px", color }).setOrigin(0.5));
      s.burbujaClave = clave;
    }
    s.burbuja.setPosition(x, y + Math.sin(this.tiempoReal * 2 + c.id) * 4).setAlpha(s.burbujaAlpha);
  }

  /* ---------- Sonidos y efectos que salen de lo que hace cada criatura ---------- */
  private sonidos(c: Criatura, s: SprCriatura, v: Vista, x: number): void {
    const pan = this.pan(x);
    const tono = 0.85 + (c.huella * 0.4);
    for (const r of c.registro) {
      if (r.t <= s.ultT) continue;
      if (r.kind === "impacto") {
        const res = r.res ?? [];
        if (r.v === "probar" && (res[C.sacia] ?? 0) > 0) { sonido.mordisco(pan); this.migas?.explode(6, x + 60 * c.dir, PIES - 120); if (Math.random() < 0.6) sonido.trino(pan, tono); }
        else if (r.v === "probar" && (res[C.dano] ?? 0) > 0.1) sonido.queja(pan, tono);
        else if (r.v === "empujar" || r.v === "tocar") {
          if (r.tipo === "pelota") { sonido.golpePelota(pan); this.chispas?.explode(5, x + 90 * c.dir, PIES - 70); }
          else if (r.tipo === "palanca" || r.tipo === "palanca_rota") sonido.palanca(pan);
          else if ((res[C.dano] ?? 0) > 0) sonido.descarga(pan);
          else sonido.fruta(pan);
          if ((res[C.diversion] ?? 0) > 0.3 && Math.random() < 0.4) sonido.trino(pan, tono);
        }
      } else if (r.v === "explorar" && Math.random() < 0.2) sonido.curiosear(pan, tono);
    }
    s.ultT = c.t;
    if (c.ultimoDano !== s.ultDano) {
      s.ultDano = c.ultimoDano;
      sonido.descarga(pan);
      if (Math.random() < 0.7) sonido.grito(pan, tono); else sonido.queja(pan, tono);
      this.chispas?.explode(8, x, PIES - 120);
    }
    if (c.dormido && !s.durmiendo) { s.durmiendo = true; sonido.bostezo(pan, tono); }
    if (!c.dormido) s.durmiendo = false;
    if (c.dormido) { s.proxRonquido -= 1 / 60; if (s.proxRonquido <= 0) { s.proxRonquido = 3.5 + Math.random() * 2; sonido.ronquido(pan); } }
    s.proxVoz -= 1 / 60;
    if (s.proxVoz <= 0) {
      s.proxVoz = 8 + Math.random() * 12;
      if (!c.dormido && c.emo[4] > 0.4) sonido.trino(pan, tono);
      else if (!c.dormido && c.emo[0] > 0.4) sonido.queja(pan, tono);
    }
    void v;
  }

  /** Luces que parpadean, baliza y la noche. */
  private ambiente(dt: number): void {
    const t = this.tiempoReal;
    for (const l of this.luces) l.img.setAlpha(l.base * (0.85 + 0.15 * Math.sin(t * l.vel * 2 + l.fase) + 0.04 * Math.sin(t * 17 + l.fase)));
    if (this.baliza) this.baliza.setAlpha(Math.max(0, Math.sin(t * 2.4)) * 0.5);
    const r = Juego.reloj(this.juego.sim.t).fraccion;
    // Anochece desde las 20 h y amanece a las 6 h
    const hora = r * 24;
    const noche = hora >= 20 ? Math.min(1, (hora - 20) / 1.5) : hora < 5 ? 1 : hora < 6.5 ? 1 - (hora - 5) / 1.5 : 0;
    this.noche?.setAlpha(noche * 0.36);
    sonido.noche(noche);
    void dt;
  }

  /* ---------- Efectos del jugador ---------- */
  private efectoPremio(id: number): void {
    const s = this.crit.get(id);
    if (!s) return;
    this.premios?.explode(22, s.x, PIES - 260);
    sonido.premio(this.pan(s.x));
    const c = this.juego.sim.criatura(id);
    if (c) sonido.trino(this.pan(s.x), 0.85 + c.huella * 0.4);
  }

  private efectoSusto(id: number): void {
    const s = this.crit.get(id);
    this.cameras.main.shake(260, 0.006);
    this.cameras.main.flash(120, 255, 255, 255, false);
    sonido.asustar();
    if (s) this.chispas?.explode(12, s.x, PIES - 200);
  }

  /* ---------- Raton ---------- */
  private mundoDe(p: Phaser.Input.Pointer): { x: number; y: number } {
    const w = this.cameras.main.getWorldPoint(p.x, p.y);
    return { x: w.x, y: w.y };
  }

  /** El objeto que hay en ese punto. La zona para agarrarlo es todo su sprite (con un margen), y como minimo un cuadro comodo para los pequenos. */
  private objetoEn(wx: number, wy: number): number | null {
    let mejor: number | null = null;
    let prof = -1;
    for (const [id, s] of this.objs) {
      if (s.puerta) continue;
      const im = s.img;
      const w = Math.max(im.displayWidth, 96) + 28;
      const h = Math.max(im.displayHeight, 96) + 28;
      const cx = im.x - im.displayWidth * (im.originX - 0.5);
      const cy = im.y - im.displayHeight * (im.originY - 0.5);
      if (Math.abs(wx - cx) > w / 2 || Math.abs(wy - cy) > h / 2) continue;
      // Entre varios, el que esta por delante (la placa, que va por el suelo, pierde)
      if (im.depth > prof) { mejor = id; prof = im.depth; }
    }
    return mejor;
  }

  /** La puerta que hay en ese punto (el hueco y el dintel). */
  private puertaEn(wx: number, wy: number): number | null {
    for (const [id, s] of this.objs) if (s.puerta && Math.abs(wx - s.img.x) < PUERTA.w / 2 - 10 && wy < PIES + 10 && wy > PIES - PUERTA.hh - PUERTA.hy) return id;
    return null;
  }

  private criaturaEn(wx: number, wy: number): number | null {
    for (const c of this.juego.criaturasVistas) {
      const s = this.crit.get(c.id);
      if (!s) continue;
      if (Math.abs(wx - s.x) < 120 && wy > PIES - 380 && wy < PIES + 30) return c.id;
    }
    return null;
  }

  private alPulsar(p: Phaser.Input.Pointer): void {
    if (this.enTitulo) return;
    const w = this.mundoDe(p);
    if (this.colocando) {
      this.juego.soltar(this.colocando, unidades(w.x));
      this.colocando = null;
      this.juego.emit("colocado");
      return;
    }
    const id = this.objetoEn(w.x, w.y);
    const cid = this.criaturaEn(w.x, w.y);
    // Una placa en el suelo se puede coger aunque haya una criatura encima: solo gana la criatura si se pulsa en su cuerpo, por encima de los pies
    const placaDebajo = id !== null && this.objs.get(id)?.tipo === "placa" && w.y > PIES - 100;
    if (cid !== null && (id === null || p.event.shiftKey || (this.objs.get(id)?.tipo === "placa" && !placaDebajo))) { this.juego.seleccionar(cid); return; }
    if (id !== null) { this.arrastre = { id, tipo: this.objs.get(id)!.tipo, ghost: null }; this.input.setDefaultCursor("grabbing"); return; }
    // Un clic en una puerta la abre o la cierra
    const pid = p.leftButtonDown() ? this.puertaEn(w.x, w.y) : null;
    if (pid !== null) { const e = this.juego.alternarPuerta(pid); if (e) this.juego.emit("avisoPuerta", e); }
  }

  private alMover(p: Phaser.Input.Pointer): void {
    const w = this.mundoDe(p);
    if (this.arrastre?.id != null) { this.juego.mover(this.arrastre.id, unidades(w.x)); return; }
    if (this.colocando) { this.input.setDefaultCursor("copy"); return; }
    const sobre = !this.enTitulo && (this.objetoEn(w.x, w.y) !== null || this.criaturaEn(w.x, w.y) !== null || this.puertaEn(w.x, w.y) !== null);
    this.input.setDefaultCursor(sobre ? "pointer" : "default");
  }

  private alSoltar(_p: Phaser.Input.Pointer): void {
    // Soltar un objeto de la sala se resuelve en el listener de ventana (ver create), porque sobre la bandeja el lienzo no recibe el raton
  }

  /** Atajo: quita el objeto que hay bajo el raton (o el que se esta arrastrando). Devuelve si habia alguno. */
  quitarBajoRaton(): boolean {
    if (this.enTitulo || !this.raton.enSala) return false;
    const w = this.cameras.main.getWorldPoint(this.raton.x, this.raton.y);
    const id = this.arrastre?.id ?? this.objetoEn(w.x, w.y);
    if (id === null || id === undefined) return false;
    this.juego.quitar(id);
    this.arrastre = null;
    this.input.setDefaultCursor("default");
    return true;
  }

  /** Desde la bandeja: se arrastra un objeto nuevo hasta la habitacion. */
  arrastrarNuevo(tipo: string): void {
    const a = this.arte[tipo];
    if (!a) return;
    const ghost = this.add.image(0, 0, `o:${tipo === "placa" ? "placa_on" : tipo}`).setOrigin(a.ax, a.ay).setAlpha(0.7).setDepth(130);
    this.arrastre = { id: null, tipo, ghost };
  }

  moverFantasma(cx: number, cy: number): void {
    const g = this.arrastre?.ghost;
    if (!g) return;
    const w = this.cameras.main.getWorldPoint(cx, cy);
    g.setPosition(w.x, PIES);
  }

  /** Suelta el objeto que se arrastraba desde la bandeja. Devuelve si quedo dentro de la habitacion. */
  soltarFantasma(cx: number, cy: number, dentro: boolean): boolean {
    const a = this.arrastre;
    if (!a || !a.ghost) return false;
    const w = this.cameras.main.getWorldPoint(cx, cy);
    a.ghost.destroy();
    this.arrastre = null;
    if (!dentro) return false;
    this.juego.soltar(a.tipo, unidades(w.x));
    return true;
  }

  /** Para la bandeja: una criatura donde esta ahora (px de pantalla), por si la interfaz quiere apuntar a ella. */
  posicionPantalla(id: number): { x: number; y: number } | null {
    const s = this.crit.get(id);
    if (!s) return null;
    const cam = this.cameras.main;
    return { x: (s.x - cam.worldView.x) * this.zoomActual, y: (PIES - 300 - cam.worldView.y) * this.zoomActual };
  }
}
