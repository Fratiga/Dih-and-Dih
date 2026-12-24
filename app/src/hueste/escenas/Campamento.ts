/* El campamento de noche: es el menú del juego.
   Todo el dibujo sale de tools/hueste/campamento.py (assets/hueste/campamento.png + .json): la composición, las piezas con la luz
   ya puesta y los fotogramas de lo que se mueve. Aquí se monta por capas (cielo, montes, bosque, suelo, piezas ordenadas por su base
   y primer plano) y se le da vida: llamas, chispas y humo, el herrero en el yunque, la gente junto al fuego, banderas, faroles que
   titilan, luciérnagas y dados que caen en la mesa. Los cuatro sitios (mesa, fragua, tienda de mando y crónica) se señalan en el
   propio escenario. Con el ratón, los planos del fondo se desplazan un poco (paralaje). */
import Phaser from "phaser";
import { ANCHO, ALTO, campamento as datosCampamento } from "../arte.ts";
import { sonido } from "../audio.ts";

export type Lugar = "mesa" | "fragua" | "mando" | "cronica";
/** x, y: dónde sale el letrero de cada sitio (coordenadas del mundo, 480 × 270) */
export const LUGARES: { id: Lugar; nombre: string; tecla: string; x: number; y: number }[] = [
  { id: "mesa", nombre: "Mesa de los dados", tecla: "1", x: 152, y: 192 },
  { id: "fragua", nombre: "La fragua", tecla: "2", x: 84, y: 88 },
  { id: "mando", nombre: "Tienda de mando", tecla: "3", x: 312, y: 50 },
  { id: "cronica", nombre: "La crónica", tecla: "4", x: 400, y: 120 },
];
/** la gente que trabaja en cada sitio también lo señala */
const DE_QUIEN: Record<string, Lugar> = { herrero: "fragua", jugador: "mesa", guardia: "mando" };

interface Pieza { n: string; x: number; y: number; z: number; plano: number; marcos: string[]; ms: number; lugar?: Lugar }
export interface DatosCampamento {
  cajas: Record<string, [number, number, number, number]>;
  capas: { k: string; x: number; y: number; plano: number }[];
  piezas: Pieza[];
  banderas: { marcos: string[]; x: number; y: number; z: number; ms: number }[];
  placas: { lugar: Lugar; k: string; x: number; y: number; z: number }[];
  fuego: { x: number; y: number }; chimenea: { x: number; y: number }; hogar: { x: number; y: number }; yunque: { x: number; y: number };
  luces: { x: number; y: number; r: number; f: number; t: string }[];
  dados_mesa: { x: number; y: number }[];
}

type Modo = "titulo" | "menu" | "panel";

/** un halo de luz en píxel: anillos de alfa por escalones (sin degradado), para sumar encima con ADD */
function halo(radio: number, color: [number, number, number], fuerza: number): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  cv.width = cv.height = radio * 2;
  const g = cv.getContext("2d")!;
  const im = g.createImageData(cv.width, cv.height);
  for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) {
    const d = Math.hypot(x - radio + 0.5, y - radio + 0.5) / radio;
    if (d >= 1) continue;
    const escalon = Math.ceil((1 - d) * 4) / 4;          // 4 anillos
    const i = (y * cv.width + x) * 4;
    im.data[i] = color[0]; im.data[i + 1] = color[1]; im.data[i + 2] = color[2];
    im.data[i + 3] = Math.round(255 * fuerza * escalon * escalon);
  }
  g.putImageData(im, 0, 0);
  return cv;
}

export class Campamento extends Phaser.Scene {
  private piezas = new Map<string, Phaser.GameObjects.Image>();
  private sitio = new Map<Lugar, Phaser.GameObjects.Image>();
  private placas = new Map<Lugar, Phaser.GameObjects.Image>();
  private fondo: { o: Phaser.GameObjects.Image; x: number; y: number; plano: number }[] = [];
  private animadas: { o: Phaser.GameObjects.Image; marcos: string[]; ms: number; t: number; i: number; n: string }[] = [];
  private llama!: Phaser.GameObjects.Image;
  private luzFuego!: Phaser.GameObjects.Image;
  private luzSuelo!: Phaser.GameObjects.Image;
  private luzHogar!: Phaser.GameObjects.Image;
  private faroles: Phaser.GameObjects.Image[] = [];
  private velo!: Phaser.GameObjects.Rectangle;
  private chispasYunque!: Phaser.GameObjects.Particles.ParticleEmitter;
  private dadosMesa: Phaser.GameObjects.Rectangle[] = [];
  private proximoDado = 3000;
  private herreroT = 0;
  private herreroI = 0;
  private t = 0;
  private px = 0;
  private py = 0;
  private senalado: Lugar | null = null;
  private _modo: Modo = "titulo";
  private entrando = false;

  constructor() { super("Campamento"); }

  get modo(): Modo { return this._modo; }
  set modo(m: Modo) {
    const antes = this._modo;
    this._modo = m;
    this.entrando = false;
    if (!this.velo) return;
    if (m !== "menu") this.senalar(null, false);
    this.tweens.add({ targets: this.velo, alpha: m === "panel" ? 0.55 : 0, duration: 260 });
    for (const p of this.placas.values()) p.setVisible(m === "menu");
    if (m === "menu" && antes !== "menu") {
      const cam = this.cameras.main;
      cam.zoomTo(1, 320, Phaser.Math.Easing.Quadratic.Out);
      cam.pan(ANCHO / 2, ALTO / 2, 320, Phaser.Math.Easing.Quadratic.Out);
    }
  }

  create(): void {
    const d = datosCampamento.v!;
    const tx = this.textures;
    if (!tx.exists("camp")) {
      const t = tx.addImage("camp", datosCampamento.img!)!;
      for (const [k, [x, y, w, h]] of Object.entries(d.cajas)) t.add(k, 0, x, y, w, h);
      const px = document.createElement("canvas"); px.width = px.height = 1;
      const g = px.getContext("2d")!; g.fillStyle = "#ffffff"; g.fillRect(0, 0, 1, 1);
      tx.addCanvas("px", px);
      const humo = document.createElement("canvas"); humo.width = humo.height = 4;
      const gh = humo.getContext("2d")!; gh.fillStyle = "#ffffff"; gh.fillRect(1, 0, 2, 4); gh.fillRect(0, 1, 4, 2);
      tx.addCanvas("humo", humo);
      tx.addCanvas("halo_fuego", halo(70, [255, 150, 70], 0.34));
      tx.addCanvas("halo_hogar", halo(34, [255, 140, 60], 0.4));
      tx.addCanvas("halo_farol", halo(12, [255, 168, 90], 0.36));
    }
    const cam = this.cameras.main;
    cam.setBackgroundColor("#100f1a");

    // capas del fondo y suelo
    for (const c of d.capas) {
      const o = this.add.image(c.x, c.y, "camp", c.k).setOrigin(0).setDepth(c.k === "bosque" ? -500 : c.k === "suelo" ? -600 : -900 + c.plano);
      if (c.plano !== 1) this.fondo.push({ o, x: c.x, y: c.y, plano: c.plano });
    }
    // estrellas que titilan
    for (let i = 0; i < 9; i++) {
      const s = this.add.image(Phaser.Math.Between(4, ANCHO - 4), Phaser.Math.Between(4, 44), "px").setDepth(-850).setTint(0xdcdcf0);
      this.fondo.push({ o: s, x: s.x, y: s.y, plano: 0.12 });
      this.tweens.add({ targets: s, alpha: { from: 0.2, to: 1 }, duration: Phaser.Math.Between(900, 2600), yoyo: true, repeat: -1, delay: Phaser.Math.Between(0, 2000) });
    }

    // las piezas, por su base
    for (const p of d.piezas) {
      const o = this.add.image(p.x, p.y, "camp", p.marcos[0]).setOrigin(0).setDepth(p.z);
      this.piezas.set(p.n, o);
      if (p.plano !== 1) this.fondo.push({ o, x: p.x, y: p.y, plano: p.plano });
      if (p.marcos.length > 1 && p.n !== "herrero")
        this.animadas.push({ o, marcos: p.marcos, ms: p.ms, t: Phaser.Math.Between(0, p.ms * p.marcos.length), i: 0, n: p.n });
      const lugar = p.lugar ?? DE_QUIEN[p.n];
      if (lugar) {
        o.setInteractive({ useHandCursor: true });
        o.on("pointerover", () => this.senalar(lugar, true));
        o.on("pointerout", () => this.senalar(lugar, false));
        o.on("pointerdown", () => this.elegir(lugar));
        if (p.lugar) this.sitio.set(p.lugar, o);
      }
    }
    for (const b of d.banderas) {
      const o = this.add.image(b.x, b.y, "camp", b.marcos[0]).setOrigin(0).setDepth(b.z);
      this.animadas.push({ o, marcos: b.marcos, ms: b.ms, t: Phaser.Math.Between(0, 800), i: 0, n: "bandera" });
    }
    for (const p of d.placas) {
      const o = this.add.image(p.x, p.y, "camp", p.k).setOrigin(0).setDepth(p.z).setAlpha(0.9).setVisible(false);
      o.setInteractive({ useHandCursor: true });
      o.on("pointerover", () => this.senalar(p.lugar, true));
      o.on("pointerout", () => this.senalar(p.lugar, false));
      o.on("pointerdown", () => this.elegir(p.lugar));
      this.placas.set(p.lugar, o);
    }

    // la hoguera: llamas, luz que respira, chispas y humo
    const f = d.fuego;
    this.llama = this.add.image(f.x - 15, f.y - 38, "camp", "llama0").setOrigin(0).setDepth(f.y + 6);
    this.luzSuelo = this.add.image(f.x, f.y + 2, "halo_fuego").setScale(1.6, 0.62).setBlendMode(Phaser.BlendModes.ADD).setDepth(f.y - 40);
    this.luzFuego = this.add.image(f.x, f.y - 12, "halo_fuego").setScale(0.8).setBlendMode(Phaser.BlendModes.ADD).setDepth(900);
    this.add.particles(f.x, f.y - 22, "px", {
      speedY: { min: -40, max: -16 }, speedX: { min: -10, max: 10 }, lifespan: { min: 1200, max: 2600 }, frequency: 120, quantity: 1,
      tint: [0xfae29a, 0xf2a24a, 0xe07a3a], alpha: { start: 1, end: 0 }, x: { min: -6, max: 6 }, accelerationX: 6,
    }).setDepth(f.y + 7);
    this.add.particles(f.x, f.y - 34, "humo", {
      speedY: { min: -14, max: -8 }, speedX: { min: 1, max: 5 }, lifespan: 5200, frequency: 380, quantity: 1,
      scale: { start: 0.8, end: 3.2 }, alpha: { start: 0.22, end: 0 }, tint: 0x6a6470, x: { min: -3, max: 3 }, accelerationX: 2,
    }).setDepth(f.y + 5);

    // la fragua: humo de la chimenea, brillo del hogar y chispas del yunque
    const ch = d.chimenea;
    this.add.particles(ch.x, ch.y, "humo", {
      speedY: { min: -12, max: -7 }, speedX: { min: 2, max: 6 }, lifespan: 6000, frequency: 300, quantity: 1,
      scale: { start: 0.9, end: 3.6 }, alpha: { start: 0.32, end: 0 }, tint: [0x4c4850, 0x5a5560], accelerationX: 3,
    }).setDepth(-450);
    this.luzHogar = this.add.image(d.hogar.x, d.hogar.y, "halo_hogar").setBlendMode(Phaser.BlendModes.ADD).setDepth(901).setScale(1.1, 0.9);
    this.chispasYunque = this.add.particles(d.yunque.x, d.yunque.y, "px", {
      speed: { min: 30, max: 80 }, angle: { min: 200, max: 340 }, gravityY: 160, lifespan: { min: 250, max: 600 }, quantity: 7, emitting: false,
      tint: [0xffffff, 0xfae29a, 0xf2a24a], alpha: { start: 1, end: 0 },
    }).setDepth(400);

    // faroles que titilan (todas las luces menores)
    for (const l of d.luces.slice(2)) {
      const o = this.add.image(l.x, l.y, "halo_farol").setBlendMode(Phaser.BlendModes.ADD).setDepth(902).setScale(1.4 * l.f + 0.6);
      this.faroles.push(o);
      o.setData("fase", Math.random() * 1000);
    }

    // luciérnagas por la hierba
    this.add.particles(0, 0, "px", {
      x: { min: 10, max: ANCHO - 10 }, y: { min: 112, max: 250 }, speedX: { min: -5, max: 5 }, speedY: { min: -4, max: 2 },
      lifespan: 4200, frequency: 700, quantity: 1, tint: 0xd8f08a, alpha: { values: [0, 1, 0.3, 1, 0] },
      emitZone: undefined,
    }).setDepth(950);

    // el velo para cuando hay un panel encima
    this.velo = this.add.rectangle(ANCHO / 2, ALTO / 2, ANCHO * 1.4, ALTO * 1.4, 0x0c0b13, 1).setAlpha(this._modo === "panel" ? 0.55 : 0).setDepth(5000).setScrollFactor(0);

    cam.fadeIn(600, 16, 15, 26);
    this.events.emit("lista");
  }

  /** Resalta un sitio (o ninguno) y avisa a la interfaz para que ponga el letrero */
  senalar(id: Lugar | null, si: boolean): void {
    const nuevo = si && this._modo === "menu" ? id : this.senalado === id || id === null ? null : this.senalado;
    if (nuevo === this.senalado) return;
    if (this.senalado) {
      const o = this.sitio.get(this.senalado);
      o?.setFrame(this.senalado).setY(o.getData("y0") ?? o.y);
      this.placas.get(this.senalado)?.setAlpha(0.9).setY(this.placas.get(this.senalado)!.getData("y0") ?? this.placas.get(this.senalado)!.y);
    }
    this.senalado = nuevo;
    if (nuevo) {
      const o = this.sitio.get(nuevo)!;
      if (o.getData("y0") === undefined) o.setData("y0", o.y);
      o.setFrame(nuevo + "_luz").setY(o.getData("y0") - 1);
      const pl = this.placas.get(nuevo);
      if (pl) { if (pl.getData("y0") === undefined) pl.setData("y0", pl.y); pl.setAlpha(1).setY(pl.getData("y0") - 2); }
      sonido.tocar("hover");
    }
    this.events.emit("senalado", nuevo);
  }

  /** Entrar en un sitio: la cámara se acerca un poco y la interfaz abre su sección */
  elegir(id: Lugar): void {
    if (this._modo !== "menu" || this.entrando) return;
    this.entrando = true;
    const o = this.sitio.get(id);
    if (o) {
      const cam = this.cameras.main;
      cam.pan(Phaser.Math.Linear(ANCHO / 2, o.x + o.width / 2, 0.35), Phaser.Math.Linear(ALTO / 2, o.y + o.height / 2, 0.35), 280, Phaser.Math.Easing.Quadratic.InOut);
      cam.zoomTo(1.12, 280, Phaser.Math.Easing.Quadratic.InOut);
    }
    this.events.emit("lugar", id);
  }

  /** el lugar señalado (para el teclado) */
  get foco(): Lugar | null { return this.senalado; }

  update(_t: number, dt: number): void {
    this.t += dt;
    // llamas y luz
    this.llama.setFrame(`llama${Math.floor(this.t / 85) % 6}`);
    const k = 1 + Math.sin(this.t / 160) * 0.035 + Math.sin(this.t / 47) * 0.02;
    this.luzSuelo.setScale(1.6 * k, 0.62 * k);
    this.luzFuego.setAlpha(0.85 + Math.sin(this.t / 70) * 0.08 + Math.sin(this.t / 23) * 0.05);
    this.luzHogar.setAlpha(Math.min(1, this.luzHogar.alpha * 0.9 + (0.75 + Math.sin(this.t / 110) * 0.12) * 0.1));
    // los faroles titilan por escalones (cada 120 ms cambian un poco)
    if (Math.floor(this.t / 120) !== Math.floor((this.t - dt) / 120))
      for (const o of this.faroles) o.setAlpha(0.72 + 0.28 * Math.abs(Math.sin((this.t + o.getData("fase")) / 260)) - Math.random() * 0.08);
    // gente, banderas y animales
    for (const a of this.animadas) {
      a.t += dt;
      if (a.t >= a.ms) { a.t -= a.ms; a.i = (a.i + 1) % a.marcos.length; a.o.setFrame(a.marcos[a.i]); }
    }
    this.herrero(dt);
    this.dados(dt);
    // paralaje con el ratón (solo se mueven los planos del fondo y el primer plano)
    const p = this.input.activePointer;
    const ox = Phaser.Math.Clamp((p.x / ANCHO) * 2 - 1, -1, 1), oy = Phaser.Math.Clamp((p.y / ALTO) * 2 - 1, -1, 1);
    this.px += (ox - this.px) * Math.min(1, dt / 260);
    this.py += (oy - this.py) * Math.min(1, dt / 260);
    for (const f of this.fondo) f.o.setPosition(f.x + Math.round((f.plano - 1) * 7 * this.px), f.y + Math.round((f.plano - 1) * 3 * this.py));
  }

  /** el herrero: levanta, golpea dos veces y descansa; en cada golpe saltan chispas y se aviva el hogar */
  private herrero(dt: number): void {
    const o = this.piezas.get("herrero");
    if (!o) return;
    const pasos: [string, number][] = [["herrero_arriba", 520], ["herrero_golpe", 150], ["herrero_medio", 220], ["herrero_arriba", 300], ["herrero_golpe", 150], ["herrero_medio", 260], ["herrero_arriba", 1900]];
    this.herreroT += dt;
    if (this.herreroT < pasos[this.herreroI][1]) return;
    this.herreroT = 0;
    this.herreroI = (this.herreroI + 1) % pasos.length;
    o.setFrame(pasos[this.herreroI][0]);
    if (pasos[this.herreroI][0] === "herrero_golpe") {
      this.chispasYunque.explode(7);
      this.luzHogar.setAlpha(1);
      if (this._modo === "menu") sonido.tocar("yunque");
    }
  }

  /** de vez en cuando el jugador tira un dado que rueda por el tapete */
  private dados(dt: number): void {
    this.proximoDado -= dt;
    if (this.proximoDado > 0) return;
    this.proximoDado = Phaser.Math.Between(4500, 8000);
    const mesa = this.piezas.get("mesa");
    if (!mesa) return;
    const colores = [0xe2dccc, 0xa83a32, 0x7896c4, 0xd6b060];
    const dado = this.add.rectangle(mesa.x + 14, mesa.y + 14, 3, 3, Phaser.Utils.Array.GetRandom(colores)).setOrigin(0).setDepth(mesa.depth + 1);
    const fx = mesa.x + Phaser.Math.Between(19, 46), fy = mesa.y + Phaser.Math.Between(13, 20);
    this.tweens.add({ targets: dado, x: fx, duration: 520, ease: "Quad.out" });
    this.tweens.add({ targets: dado, y: { from: mesa.y + 8, to: fy }, duration: 520, ease: "Bounce.out" });
    this.tweens.add({ targets: dado, angle: 360, duration: 420 });
    this.time.delayedCall(540, () => { dado.setAngle(0); if (this._modo === "menu") sonido.tocar("dadoMesa"); });
    this.dadosMesa.push(dado);
    if (this.dadosMesa.length > 3) {
      const viejo = this.dadosMesa.shift()!;
      this.tweens.add({ targets: viejo, alpha: 0, duration: 300, onComplete: () => viejo.destroy() });
    }
  }
}

export const CAMPO = { ANCHO, ALTO };
