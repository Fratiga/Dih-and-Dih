/* Brawl: el mapa del mundo en 3D, columna de la portada, el menú y la selección de escenario
   (docs/brawl/direccion-visual.md). Se levanta con los datos del mapa vectorial del sitio
   (data/mapa-mundo.json): las costas y los estados salen de sus anillos de arcos, el relieve de sus
   iconos (montañas, colinas, bosques, dunas, volcanes), y además ríos, lagos y hielo. Los lugares
   salen de data/mapa.js (MAPA_PUNTOS, en tanto por ciento del mapa).
   Se dibuja a 640×360, el mismo tamaño de píxel que los luchadores, y se amplía como el resto.
   Coordenadas: x = x del mapa − 747, z = y del mapa − 374, y hacia arriba. Una unidad = un píxel
   del mapa vectorial (1494×748).
   Rendimiento: una malla por material, colores por vértice, tope de 30 fotogramas por segundo y
   el bucle parado mientras no se ve. */
import * as THREE from "three";
import { Malla } from "../fondo3d/motor.ts";
import MUNDO from "../../../../data/mapa-mundo.json";
import "../../../../data/mapa.js";   // módulo JS del sitio: asigna window.MAPA_PUNTOS

export const ANCHO_MAPA = 1494, ALTO_MAPA = 748;
const RX = ANCHO_MAPA / 2, RZ = ALTO_MAPA / 2;
const TIERRA = 2.2;   // altura de la tierra sobre el mar

interface Arco { p: number[] }
interface Region { id: string; nombre?: string; color?: string; anillos: number[][] }
interface Relieve { t: string; x: number; y: number; s: number }
interface Etiqueta { tipo: string; l: string[]; x: number; y: number; lugarId?: string }
const M = MUNDO as unknown as {
  geografia: { arcos: Arco[]; estados: Region[]; neutrales: Region[]; lagos: Region[]; colorLago: string; hielo: { arcos: number[][]; anillos: number[][] } };
  lineas: { rios: { p: number[] }[] };
  relieve: Relieve[];
  etiquetas: Etiqueta[];
};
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
function azar(semilla: number): () => number {
  let s = semilla >>> 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const suave = (t: number) => t * t * (3 - 2 * t);

export class MapaMundo {
  readonly lienzo: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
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

  /* ---------- la escena ---------- */
  private construir(): void {
    const E = this.escena, A = M.geografia.arcos;
    const neblina = 0xb8c6cf;
    E.background = C(neblina);
    E.fog = new THREE.Fog(neblina, 900, 2600);
    E.add(new THREE.HemisphereLight(0xeaf0ff, 0x6a5a44, 1.25));
    const sol = new THREE.DirectionalLight(0xfff0d8, 1.7); sol.position.set(-400, 700, -300); E.add(sol);

    const puntos = (an: number[], arcos: number[][] = A.map((a) => a.p)): [number, number][] => {
      const r: [number, number][] = [];
      for (const k of an) {
        const p = arcos[k < 0 ? -k - 1 : k];
        if (k >= 0) for (let i = 0; i < p.length; i += 2) r.push([p[i] - RX, p[i + 1] - RZ]);
        else for (let i = p.length - 2; i >= 0; i -= 2) r.push([p[i] - RX, p[i + 1] - RZ]);
      }
      return r;
    };
    const forma = (pts: [number, number][]) => new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z)));
    const extruir = (pts: [number, number][], alto: number) => { const g = new THREE.ExtrudeGeometry(forma(pts), { depth: alto, bevelEnabled: false, curveSegments: 1 }); g.rotateX(Math.PI / 2); g.translate(0, alto, 0); return g; };

    // texturas de grano (las mismas ideas que la maqueta de los planos, más finas para el mapa)
    const lienzoTex = (n: number, pintar: (g: CanvasRenderingContext2D, r: () => number) => void, semilla: number) => {
      const c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d")!; pintar(g, azar(semilla));
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.colorSpace = THREE.SRGBColorSpace; return t;
    };
    const grano = lienzoTex(32, (g, r) => { g.fillStyle = "#e8e8e8"; g.fillRect(0, 0, 32, 32); for (let i = 0; i < 140; i++) { const v = r() < 0.5 ? 205 : 250; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(Math.floor(r() * 32), Math.floor(r() * 32), 1, 1); } }, 5);
    grano.repeat.set(1 / 24, 1 / 24);

    // la tierra: cada estado con su color de mapa, apagado hacia el verde y el ocre de un relieve
    const base = C(0xa9a77a);
    for (const reg of [...M.geografia.estados, ...M.geografia.neutrales]) {
      const helada = reg.id.startsWith("hielos") || reg.id === "rasganorte";
      const col = helada ? C(0xdfe6ea) : base.clone().lerp(C(reg.color ?? "#cccccc"), 0.3);
      const mat = new THREE.MeshLambertMaterial({ color: col, map: grano });
      for (const an of reg.anillos) {
        const pts = puntos(an);
        if (pts.length < 3) continue;
        const g = extruir(pts, TIERRA);
        // UV del grano por posición (las de ExtrudeGeometry van por contorno)
        const p = g.attributes.position, uv = g.attributes.uv as THREE.BufferAttribute;
        for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getZ(i) + p.getY(i) * 3);
        E.add(new THREE.Mesh(g, mat));
      }
    }
    // hielo y lagos, apenas por encima
    {
      const hielo = new THREE.MeshLambertMaterial({ color: 0xeef3f6, map: grano });
      for (const an of M.geografia.hielo.anillos) { const pts = puntos(an, M.geografia.hielo.arcos); if (pts.length > 2) E.add(new THREE.Mesh(extruir(pts, TIERRA + 0.6), hielo)); }
      const lago = new THREE.MeshLambertMaterial({ color: C(M.geografia.colorLago).multiplyScalar(0.85) });
      for (const reg of M.geografia.lagos) for (const an of reg.anillos) {
        const pts = puntos(an); if (pts.length < 3) continue;
        const g = new THREE.ShapeGeometry(forma(pts)); g.rotateX(Math.PI / 2); g.translate(0, TIERRA + 0.15, 0); E.add(new THREE.Mesh(g, lago));
      }
    }
    // fronteras y costas: líneas finas, de un píxel
    {
      const fr: number[] = [], co: number[] = [];
      for (const a of A as (Arco & { tipo?: string })[]) {
        const dest = a.tipo === "frontera" ? fr : a.tipo === "costa" ? co : null;
        if (!dest) continue;
        const y = a.tipo === "frontera" ? TIERRA + 0.25 : 0.2;
        for (let i = 0; i + 3 < a.p.length; i += 2) dest.push(a.p[i] - RX, y, a.p[i + 1] - RZ, a.p[i + 2] - RX, y, a.p[i + 3] - RZ);
      }
      const lin = (pos: number[], color: number, op: number) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); E.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: op < 1, opacity: op }))); };
      lin(fr, 0x5a4636, 0.55);
      lin(co, 0xe6f0f2, 0.7);
      const ri: number[] = [];
      for (const r of M.lineas.rios) for (let i = 0; i + 3 < r.p.length; i += 2) ri.push(r.p[i] - RX, TIERRA + 0.2, r.p[i + 1] - RZ, r.p[i + 2] - RX, TIERRA + 0.2, r.p[i + 3] - RZ);
      lin(ri, 0x5d86b8, 0.9);
    }
    // el mar, con oleaje de píxeles que se desplaza
    {
      const ola = lienzoTex(64, (g, r) => {
        g.fillStyle = "#3d6289"; g.fillRect(0, 0, 64, 64);
        for (let i = 0; i < 22; i++) { const x = Math.floor(r() * 64), y = Math.floor(r() * 64), w = 2 + Math.floor(r() * 4); g.fillStyle = r() < 0.5 ? "#4f77a0" : "#35587e"; g.fillRect(x, y, w, 1); }
      }, 9);
      ola.repeat.set(40, 20);
      const mar = new THREE.Mesh(new THREE.PlaneGeometry(ANCHO_MAPA * 6, ALTO_MAPA * 8), new THREE.MeshLambertMaterial({ map: ola }));
      mar.rotation.x = -Math.PI / 2; E.add(mar);
      this.anims.push((t) => { ola.offset.set(t * 0.012, Math.sin(t * 0.3) * 0.01); });
    }

    // el relieve
    const m = new Malla(), r = azar(31);
    const ROCA = C(0x8a8078), NIEVE = C(0xf2f4f6), PINO = C(0x3f5a3a), HOJA = C(0x5f7f3e), ARENA = C(0xd8c38a), COLINA = C(0x9a9a68), SECO = C(0x7a6a58);
    const humos: THREE.Vector3[] = [];
    for (const q of M.relieve) {
      const x = q.x - RX, z = q.y - RZ, s = q.s, y = TIERRA;
      const tipo = q.t.replace(/-\d+$/, "");
      if (tipo === "mount" || tipo === "mountSnow" || tipo === "vulcan") {
        const h = s * (0.85 + r() * 0.3), rad = s * 0.55;
        m.cilindro(x, z, rad, 0, y, y + h, 6, tipo === "vulcan" ? C(0x5a4a44) : ROCA);
        if (tipo === "mountSnow") m.cilindro(x, z, rad * 0.42, 0, y + h * 0.58, y + h + 0.3, 6, NIEVE);
        if (tipo === "vulcan") { m.cilindro(x, z, rad * 0.2, rad * 0.16, y + h * 0.78, y + h * 0.82, 6, C(0xff6a2a)); humos.push(new THREE.Vector3(x, y + h, z)); }
        // estribaciones a los lados, para que no sean conos sueltos
        for (let k = 0; k < 2; k++) { const a = r() * Math.PI * 2, d = rad * 0.7; m.cilindro(x + Math.cos(a) * d, z + Math.sin(a) * d, rad * 0.55, 0, y, y + h * 0.55, 5, ROCA.clone().multiplyScalar(0.92)); }
      } else if (tipo === "hill") {
        m.cilindro(x, z, s * 0.6, s * 0.2, y, y + s * 0.28, 7, COLINA);
      } else if (tipo === "conifer" || tipo === "coniferSnow") {
        for (let k = 0; k < 4; k++) { const ox = (r() - 0.5) * s * 0.8, oz = (r() - 0.5) * s * 0.5, h = s * (0.4 + r() * 0.2); m.cilindro(x + ox, z + oz, s * 0.14, 0, y, y + h, 5, tipo === "coniferSnow" ? C(0x6f8a80) : PINO); }
      } else if (tipo === "deciduous" || tipo === "palm") {
        for (let k = 0; k < 3; k++) { const ox = (r() - 0.5) * s * 0.8, oz = (r() - 0.5) * s * 0.5, h = s * (0.25 + r() * 0.1), cx = x + ox, cz = z + oz; m.cilindro(cx, cz, s * 0.17, s * 0.12, y, y + h * 0.7, 6, HOJA); m.cilindro(cx, cz, s * 0.12, 0, y + h * 0.7, y + h, 6, HOJA.clone().multiplyScalar(1.1)); }
      } else if (tipo === "deadTree" || tipo === "cactus") {
        for (let k = 0; k < 2; k++) m.cilindro(x + (r() - 0.5) * s * 0.6, z + (r() - 0.5) * s * 0.4, s * 0.05, 0, y, y + s * 0.35, 4, tipo === "cactus" ? C(0x6a8a4a) : SECO);
      } else if (tipo === "dune") {
        // duna: un lomo bajo de sección triangular, con la cara al viento más clara
        const a0 = r() * 0.6 - 0.3, ca = Math.cos(a0), sa = Math.sin(a0), L = s * 0.5, W = s * 0.16, H = s * 0.09;
        const P = (u: number, v: number, h: number): [number, number, number] => [x + u * ca - v * sa, y + h, z + u * sa + v * ca];
        m.quad(P(-L, W, 0), P(L, W, 0), P(L * 0.8, 0, H), P(-L * 0.8, 0, H), ARENA);
        m.quad(P(L, -W, 0), P(-L, -W, 0), P(-L * 0.8, 0, H), P(L * 0.8, 0, H), ARENA.clone().multiplyScalar(0.82));
        m.tri(P(-L, -W, 0), P(-L, W, 0), P(-L * 0.8, 0, H), ARENA.clone().multiplyScalar(0.9)).tri(P(L, W, 0), P(L, -W, 0), P(L * 0.8, 0, H), ARENA.clone().multiplyScalar(0.9));
      }
    }
    const { geo, claves } = m.geometria();
    E.add(new THREE.Mesh(geo, claves.map(() => new THREE.MeshLambertMaterial({ vertexColors: true }))));

    // humo de los volcanes
    {
      const c = document.createElement("canvas"); c.width = c.height = 16; const g = c.getContext("2d")!;
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5) / 8; if (d < 1) { g.fillStyle = `rgba(90,86,84,${d < 0.6 ? 0.9 : 0.5})`; g.fillRect(x, y, 1, 1); } }
      const tex = new THREE.CanvasTexture(c); tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
      const bocanadas: { s: THREE.Sprite; b: THREE.Vector3; f: number }[] = [];
      for (const b of humos) for (let k = 0; k < 5; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); E.add(sp); bocanadas.push({ s: sp, b, f: k / 5 }); }
      this.anims.push((t) => { for (const q of bocanadas) { const v = (t * 0.08 + q.f) % 1; q.s.position.set(q.b.x + v * 18, q.b.y + v * 30, q.b.z - v * 6); const k = 3 + v * 14; q.s.scale.set(k, k, 1); (q.s.material as THREE.SpriteMaterial).opacity = (1 - v) * Math.min(1, v * 5); } });
    }
    // nubes que pasan por encima
    {
      const nubes: THREE.Group[] = [], matN = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
      const rn = azar(12);
      for (let i = 0; i < 14; i++) {
        const g = new THREE.Group();
        for (let k = 0; k < 4; k++) { const w = 18 + rn() * 26; const b = new THREE.Mesh(new THREE.BoxGeometry(w, 5 + rn() * 4, w * 0.6), matN); b.position.set((rn() - 0.5) * 40, rn() * 4, (rn() - 0.5) * 16); g.add(b); }
        g.position.set((rn() - 0.5) * ANCHO_MAPA * 1.6, 70 + rn() * 30, (rn() - 0.5) * ALTO_MAPA * 1.4); E.add(g); nubes.push(g);
      }
      this.anims.push((t) => { nubes.forEach((n, i) => { n.position.x = ((n.userData.x0 ??= n.position.x) + t * (4 + (i % 3)) + ANCHO_MAPA * 0.8) % (ANCHO_MAPA * 1.6) - ANCHO_MAPA * 0.8; }); });
    }
  }

  /* ---------- cámara ---------- */
  private colocar(v: Vista): void {
    const inc = (v.incl * Math.PI) / 180, ru = (v.rumbo * Math.PI) / 180;
    const tx = v.x - RX, tz = v.y - RZ;
    this.camara.position.set(tx + Math.sin(ru) * Math.cos(inc) * v.dist, TIERRA + Math.sin(inc) * v.dist, tz + Math.cos(ru) * Math.cos(inc) * v.dist);
    this.camara.lookAt(tx, TIERRA, tz);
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
    const p = new THREE.Vector3(x - RX, TIERRA + alto, y - RZ).project(this.camara);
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
    if (ahora - this.ultimo < 1000 / 30 - 1) return;   // tope de 30 fotogramas por segundo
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
