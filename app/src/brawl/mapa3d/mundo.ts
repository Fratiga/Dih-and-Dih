/* Brawl: el mapa del mundo en 3D, columna de la portada, el menú y la selección de escenario
   (docs/brawl/direccion-visual.md). Se levanta con los datos del mapa vectorial del sitio
   (data/mapa-mundo.json): las costas y los estados salen de sus anillos de arcos, el relieve de sus
   iconos (montañas, colinas, bosques, dunas, volcanes), y además ríos, lagos y hielo. Los lugares
   salen de data/mapa.js (MAPA_PUNTOS, en tanto por ciento del mapa).
   Se dibuja a 640×360, el mismo tamaño de píxel que los luchadores, y se amplía como el resto.
   Coordenadas: x = x del mapa − 747, z = y del mapa − 374, y hacia arriba. Una unidad = un píxel
   del mapa vectorial (1494×748).
   Rendimiento: mallas instanciadas y partículas (pocas llamadas de dibujo), 30 fotogramas por segundo
   cuando la cámara viaja y 20 cuando se mece, y el bucle parado mientras no se ve. */
import * as THREE from "three";
import { construirMundo } from "./construir-mundo.ts";
import type { Mundo } from "./construir-mundo.ts";
import MUNDO from "../../../../data/mapa-mundo.json";
import "../../../../data/mapa.js";   // módulo JS del sitio: asigna window.MAPA_PUNTOS

export const ANCHO_MAPA = 1494, ALTO_MAPA = 748;
const RX = ANCHO_MAPA / 2, RZ = ALTO_MAPA / 2;
interface Etiqueta { tipo: string; l: string[]; x: number; y: number; lugarId?: string }
const M = MUNDO as unknown as { etiquetas: Etiqueta[] };
const PUNTOS = ((window as unknown as { MAPA_PUNTOS?: { lugarId: string; x: number; y: number }[] }).MAPA_PUNTOS) ?? [];

/* Posición en el mapa (píxeles del mapa vectorial) de un lugar de data/lugares.js */
export function puntoDeLugar(lugarId: string): { x: number; y: number } | null {
  const p = PUNTOS.find((q) => q.lugarId === lugarId);
  return p ? { x: (p.x / 100) * ANCHO_MAPA, y: (p.y / 100) * ALTO_MAPA } : null;
}
/* Centro de la etiqueta de un estado (para encuadrar regiones) */
export function etiquetaDeEstado(id: string): { x: number; y: number } | null {
  const e = M.etiquetas.find((q) => q.tipo === "estado" && q.lugarId === id);
  return e ? { x: e.x, y: e.y } : null;
}
export const ESTADOS = M.etiquetas.filter((e) => e.tipo === "estado").map((e) => ({ id: e.lugarId ?? "", nombre: e.l.join(" "), x: e.x, y: e.y }));

/* Una vista de cámara: a qué punto del mapa mira, desde qué distancia, con qué inclinación (0 = de
   lado, 90 = desde arriba) y desde qué rumbo (grados alrededor del punto) */
export interface Vista { x: number; y: number; dist: number; incl: number; rumbo: number }

const C = (h: number | string) => new THREE.Color(h);
const suave = (t: number) => t * t * (3 - 2 * t);

export class MapaMundo {
  readonly lienzo: HTMLCanvasElement;
  readonly renderer: THREE.WebGLRenderer;
  private escena = new THREE.Scene();
  private camara = new THREE.PerspectiveCamera(32, 640 / 360, 2, 20000);
  private anims: ((t: number) => void)[] = [];
  private vista: Vista = { x: 440, y: 520, dist: 600, incl: 50, rumbo: 0 };
  private viaje: { de: Vista; a: Vista; t0: number; dur: number; alLlegar?: () => void } | null = null;
  private deriva: { amp: number; vel: number } | null = null;
  private t0 = performance.now();
  private bucle = 0;
  private ultimo = 0;
  private alDibujar: (() => void)[] = [];

  constructor(padre: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "low-power" });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(640, 360, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.lienzo = this.renderer.domElement;
    this.lienzo.className = "br-mundo-lienzo";
    padre.append(this.lienzo);
    this.construir();
  }

  /* ---------- la escena (el contenido, en construir-mundo.ts) ---------- */
  private mundo!: Mundo;
  private construir(): void {
    const E = this.escena, neblina = 0xc3cfd6;
    E.background = C(neblina);
    E.fog = new THREE.Fog(neblina, 700, 2400);
    E.add(new THREE.HemisphereLight(0xeef2ff, 0x5a4a38, 1.15));
    const sol = new THREE.DirectionalLight(0xfff0d6, 2.0); sol.position.set(-500, 420, -260); E.add(sol);   // sol bajo: las laderas se leen
    this.mundo = construirMundo(E, this.anims);
  }
  /* Altura del terreno en un punto del mapa (para poner cosas encima) */
  alturaEn(x: number, y: number): number { return Math.max(0, this.mundo.alturaEn(x, y)); }

  /* ---------- cámara ---------- */
  private colocar(v: Vista): void {
    const inc = (v.incl * Math.PI) / 180, ru = (v.rumbo * Math.PI) / 180;
    const tx = v.x - RX, tz = v.y - RZ;
    const suelo = this.mundo ? this.alturaEn(v.x, v.y) * 0.5 : 0;   // mira un poco por encima del terreno en ese punto
    this.camara.position.set(tx + Math.sin(ru) * Math.cos(inc) * v.dist, suelo + Math.sin(inc) * v.dist, tz + Math.cos(ru) * Math.cos(inc) * v.dist);
    this.camara.lookAt(tx, suelo, tz);
  }
  /* Viaja a una vista en «seg» segundos (0: salta). Con «deriva», al llegar se mece despacio alrededor */
  irA(v: Vista, seg = 1.6, opciones: { deriva?: { amp: number; vel: number }; alLlegar?: () => void } = {}): void {
    const de = { ...this.vistaActual() };
    this.deriva = opciones.deriva ?? null;
    if (seg <= 0) { this.vista = { ...v }; this.viaje = null; opciones.alLlegar?.(); return; }
    this.viaje = { de, a: { ...v }, t0: this.reloj(), dur: seg, alLlegar: opciones.alLlegar };
  }
  vistaActual(): Vista {
    const v = { ...this.vista };
    if (this.deriva) v.rumbo += Math.sin(this.reloj() * this.deriva.vel) * this.deriva.amp;
    return v;
  }
  /* Dónde cae en la pantalla (en píxeles CSS del lienzo) un punto del mapa; null si queda detrás */
  proyectar(x: number, y: number, alto = 0): { x: number; y: number } | null {
    const p = new THREE.Vector3(x - RX, this.alturaEn(x, y) + alto, y - RZ).project(this.camara);
    if (p.z > 1) return null;
    const r = this.lienzo.getBoundingClientRect();
    return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height };
  }
  /* Se llama tras cada dibujo (para mover lo que va encima en HTML) */
  cadaDibujo(fn: () => void): () => void { this.alDibujar.push(fn); return () => { this.alDibujar = this.alDibujar.filter((f) => f !== fn); }; }

  /* ---------- bucle ---------- */
  private reloj(): number { return (performance.now() - this.t0) / 1000; }
  private paso = (): void => {
    this.bucle = requestAnimationFrame(this.paso);
    const ahora = performance.now();
    if (ahora - this.ultimo < 1000 / (this.viaje ? 30 : 20) - 1) return;   // 30 fotogramas por segundo cuando la cámara viaja, 20 cuando solo se mece
    this.ultimo = ahora;
    const t = this.reloj();
    if (this.viaje) {
      const k = Math.min(1, (t - this.viaje.t0) / this.viaje.dur), e = suave(k), a = this.viaje.de, b = this.viaje.a;
      // la distancia sube a mitad de camino si el viaje es largo: un salto de cámara, no un deslizamiento raso
      const lejos = Math.hypot(b.x - a.x, b.y - a.y), arco = Math.sin(k * Math.PI) * Math.min(400, lejos * 0.5);
      this.vista = { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, dist: a.dist + (b.dist - a.dist) * e + arco, incl: a.incl + (b.incl - a.incl) * e, rumbo: a.rumbo + (b.rumbo - a.rumbo) * e };
      if (k >= 1) { const fin = this.viaje.alLlegar; this.viaje = null; this.vista = { ...b }; fin?.(); }
    }
    for (const f of this.anims) f(t);
    this.colocar(this.vistaActual());
    this.renderer.render(this.escena, this.camara);
    for (const f of this.alDibujar) f();
  };
  arrancar(): void { if (!this.bucle) { this.ultimo = 0; this.bucle = requestAnimationFrame(this.paso); } }
  parar(): void { cancelAnimationFrame(this.bucle); this.bucle = 0; }
  destruir(): void {
    this.parar();
    this.escena.traverse((o) => { const me = o as THREE.Mesh; me.geometry?.dispose(); const ms = me.material ? (Array.isArray(me.material) ? me.material : [me.material]) : []; for (const x of ms) x.dispose(); });
    this.renderer.dispose(); this.lienzo.remove();
  }
}
