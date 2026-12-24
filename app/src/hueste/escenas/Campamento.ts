/* El campamento de noche: es el menú del juego. Hoguera con llamas y pavesas, tiendas, estandartes que ondean y cuatro lugares
   que se señalan con el ratón: la mesa de los dados, la fragua, la tienda de mando y el atril de la crónica. */
import Phaser from "phaser";
import { ANCHO, ALTO, fondo } from "../arte.ts";
import { rejilla, TIENDA, TIENDA_MANDO, MESA, YUNQUE, FRAGUA, ATRIL, ESTANDARTE, LENOS, LLAMAS } from "../props.ts";

export type Lugar = "mesa" | "fragua" | "mando" | "cronica";
export const LUGARES: { id: Lugar; nombre: string; tecla: string; x: number; y: number }[] = [
  { id: "mesa", nombre: "Mesa de los dados", tecla: "1", x: 146, y: 218 },
  { id: "fragua", nombre: "La fragua", tecla: "2", x: 62, y: 188 },
  { id: "mando", nombre: "Tienda de mando", tecla: "3", x: 396, y: 160 },
  { id: "cronica", nombre: "La crónica", tecla: "4", x: 324, y: 222 },
];

function contorno(cv: HTMLCanvasElement, color: string): HTMLCanvasElement {
  // copia del objeto con el contorno de un color (para cuando el ratón lo señala)
  const out = document.createElement("canvas");
  out.width = cv.width; out.height = cv.height;
  const g = out.getContext("2d")!;
  g.drawImage(cv, 0, 0);
  const im = g.getImageData(0, 0, out.width, out.height);
  const d = im.data;
  for (let i = 0; i < d.length; i += 4) if (d[i] === 20 && d[i + 1] === 15 && d[i + 2] === 20 && d[i + 3] === 255) {
    d[i] = parseInt(color.slice(1, 3), 16); d[i + 1] = parseInt(color.slice(3, 5), 16); d[i + 2] = parseInt(color.slice(5, 7), 16);
  }
  g.putImageData(im, 0, 0);
  return out;
}

export class Campamento extends Phaser.Scene {
  private objetos = new Map<Lugar, Phaser.GameObjects.Image>();
  private llama!: Phaser.GameObjects.Image;
  private luz!: Phaser.GameObjects.Ellipse;
  private t = 0;
  modo: "titulo" | "menu" | "panel" = "titulo";

  constructor() { super("Campamento"); }

  create(): void {
    const tx = this.textures;
    if (!tx.exists("f_campamento")) {
      tx.addCanvas("f_campamento", fondo("campamento"));
      tx.addCanvas("tienda", rejilla(TIENDA));
      tx.addCanvas("estandarte", rejilla(ESTANDARTE));
      tx.addCanvas("lenos", rejilla(LENOS));
      LLAMAS.forEach((f, i) => tx.addCanvas(`llama${i}`, rejilla(f)));
      const piezas: Record<Lugar, string[]> = { mesa: MESA, fragua: FRAGUA, mando: TIENDA_MANDO, cronica: ATRIL };
      for (const [id, filas] of Object.entries(piezas)) {
        const cv = rejilla(filas);
        tx.addCanvas(`p_${id}`, cv);
        tx.addCanvas(`p_${id}_luz`, contorno(cv, "#dccba0"));
      }
      tx.addCanvas("yunque", rejilla(YUNQUE));
      const chispa = document.createElement("canvas"); chispa.width = chispa.height = 1;
      const g = chispa.getContext("2d")!; g.fillStyle = "#ffffff"; g.fillRect(0, 0, 1, 1);
      tx.addCanvas("px", chispa);
    }
    this.add.image(0, 0, "f_campamento").setOrigin(0);
    // tiendas del fondo
    this.add.image(36, 184, "tienda").setOrigin(0.5, 1).setScale(2).setTint(0x8a8274);
    this.add.image(236, 176, "tienda").setOrigin(0.5, 1).setScale(2).setTint(0x6e675c);
    this.add.image(300, 180, "tienda").setOrigin(0.5, 1).setScale(2).setTint(0x7a7266).setFlipX(true);
    // estandartes
    for (const [x, y] of [[196, 196], [272, 198]] as const) {
      const e = this.add.image(x, y, "estandarte").setOrigin(0, 1).setScale(2);
      this.tweens.add({ targets: e, scaleX: { from: 2, to: 1.7 }, duration: 1300 + x * 2, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    }
    // la hoguera
    this.luz = this.add.ellipse(240, 232, 210, 46, 0xe07a3a, 0.1);
    this.add.image(240, 240, "lenos").setOrigin(0.5, 1).setScale(2);
    this.llama = this.add.image(240, 230, "llama0").setOrigin(0.5, 1).setScale(3);
    this.add.particles(240, 200, "px", {
      speedY: { min: -34, max: -14 }, speedX: { min: -8, max: 8 }, lifespan: 2600, frequency: 110, quantity: 1, scale: { min: 1, max: 2 },
      tint: [0xfae29a, 0xf2a24a, 0xe07a3a], alpha: { start: 1, end: 0 }, x: { min: -6, max: 6 },
    });
    // los lugares
    const pos: Record<Lugar, [number, number]> = { mesa: [146, 250], fragua: [58, 226], mando: [400, 214], cronica: [324, 254] };
    this.add.image(104, 232, "yunque").setOrigin(0.5, 1).setScale(2);
    for (const l of LUGARES) {
      const [x, y] = pos[l.id];
      const im = this.add.image(x, y, `p_${l.id}`).setOrigin(0.5, 1).setScale(2).setInteractive({ useHandCursor: true, pixelPerfect: false });
      im.on("pointerover", () => this.senalar(l.id, true));
      im.on("pointerout", () => this.senalar(l.id, false));
      im.on("pointerdown", () => { if (this.modo === "menu") this.events.emit("lugar", l.id); });
      this.objetos.set(l.id, im);
    }
    // el brillo de las brasas de la fragua
    const brasas = this.add.rectangle(58, 202, 16, 6, 0xe07a3a, 0.7);
    this.tweens.add({ targets: brasas, alpha: { from: 0.4, to: 0.9 }, duration: 700, yoyo: true, repeat: -1 });
    this.cameras.main.fadeIn(500, 22, 20, 31);
    this.events.emit("lista");
  }

  senalar(id: Lugar | null, si: boolean): void {
    for (const [l, im] of this.objetos) {
      const activo = si && l === id && this.modo === "menu";
      im.setTexture(activo ? `p_${l}_luz` : `p_${l}`);
      im.y = Math.round(activo ? im.getData("y0") ?? im.y : im.getData("y0") ?? im.y);
      if (im.getData("y0") === undefined) im.setData("y0", im.y);
      im.y = im.getData("y0") - (activo ? 1 : 0);
    }
    this.events.emit("senalado", si && this.modo === "menu" ? id : null);
  }

  update(_t: number, dt: number): void {
    this.t += dt;
    const f = Math.floor(this.t / 110) % 4;
    if (this.llama) this.llama.setTexture(`llama${f}`);
    if (this.luz) { const k = 1 + Math.sin(this.t / 170) * 0.04 + Math.sin(this.t / 53) * 0.02; this.luz.setScale(k, 1); }
  }
}

export const CAMPO = { ANCHO, ALTO };
