/* Brawl: escenarios en 3D detrás de los luchadores en pixel art (docs/brawl/direccion-visual.md).
   three.js dibuja en su propio lienzo, debajo del de Phaser, que queda transparente. La cámara está
   calculada para que el plano z = 0 coincida píxel a píxel con la vista de 640×360 de la simulación:
   lo que está en z = 0 se ve justo donde la simulación lo pone (las plataformas, los pies). Lo que
   está detrás (z < 0) se mueve menos al desplazarse la cámara y lo que está delante, más; el
   paralaje sale solo de la perspectiva.
   Coordenadas: x = x de la simulación, y = −y de la simulación (hacia arriba), z hacia la cámara.
   Medidas: un píxel de la vista = una unidad. Los luchadores miden unos 50 px, así que un metro son
   unos 28 px (M). Las texturas son las de la maqueta de los planos (js/plano-texturas.js), las
   mismas piedras y tejas que Kigan, para que todo parezca el mismo mundo.
   Rendimiento (gráfica integrada): sin MSAA, una malla por material y capa, colores por vértice,
   tope de resolución, y se dibuja solo cuando Phaser dibuja. */
import * as THREE from "three";
// @ts-expect-error: módulo JS del sitio, sin tipos (lo usa también js/plano-3d.js)
import { crearTexturas, ESCALA } from "../../../../js/plano-texturas.js";
import type { DefEscenario } from "../sim/tipos.ts";

export const M = 28;                       // unidades (píxeles de la vista) por metro
export const ANCHO = 640, ALTO = 360;
const FOV = 30;
export const DIST = (ALTO / 2) / Math.tan((FOV / 2) * Math.PI / 180);   // distancia de la cámara al plano de la pelea

/* Densidad de las texturas: cuántas unidades cubre una repetición. En los planos una repetición de
   sillar son 4 m; aquí se reduce para que el grano de la piedra se parezca al del pixel art. */
const DENSIDAD = 0.55;
export const repeticion = (k: string): number => ((ESCALA as Record<string, number>)[k] ?? 4) * M * DENSIDAD;

export type Texturas = Record<string, THREE.Texture>;

/* Acumulador de triángulos con color por vértice, agrupados por material (como el de js/plano-3d.js).
   Las UV salen de la posición: en suelos, x-z; en paredes, a lo largo de la cara y hacia arriba, así
   las hiladas quedan siempre horizontales. */
type V = [number, number, number];
interface Grupo { p: number[]; c: number[]; uv: number[] }
export class Malla {
  private g = new Map<string, Grupo>();
  private b!: Grupo;
  private k = "liso";
  constructor() { this.usar("liso"); }
  usar(k: string): this {
    if (!this.g.has(k)) this.g.set(k, { p: [], c: [], uv: [] });
    this.b = this.g.get(k)!; this.k = k; return this;
  }
  tri(a: V, b: V, c: V, col: THREE.Color | THREE.Color[]): this {
    const B = this.b;
    B.p.push(...a, ...b, ...c);
    if (Array.isArray(col)) for (const k of col) B.c.push(k.r, k.g, k.b); else for (let i = 0; i < 3; i++) B.c.push(col.r, col.g, col.b);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const e = 1 / repeticion(this.k);
    for (const q of [a, b, c]) {
      if (Math.abs(ny) > 0.9) B.uv.push(q[0] * e, q[2] * e);
      else { const h = Math.hypot(nx, nz) || 1, tx = -nz / h, tz = nx / h; B.uv.push((q[0] * tx + q[2] * tz) * e, q[1] * e); }
    }
    return this;
  }
  quad(a: V, b: V, c: V, d: V, col: THREE.Color | THREE.Color[]): this {
    if (Array.isArray(col)) { this.tri(a, b, c, [col[0], col[1], col[2]]); return this.tri(a, c, d, [col[0], col[2], col[3]]); }
    this.tri(a, b, c, col); return this.tri(a, c, d, col);
  }
  /* Caja alineada con los ejes. «sin» quita caras: "f" delante, "t" detrás, "a" arriba, "b" abajo, "i" izquierda, "d" derecha */
  caja(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, col: THREE.Color, sin = ""): this {
    const k = (f: number) => col.clone().multiplyScalar(f);
    if (!sin.includes("f")) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col);
    if (!sin.includes("t")) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], k(0.8));
    if (!sin.includes("a")) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], k(1.08));
    if (!sin.includes("b")) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], k(0.6));
    if (!sin.includes("i")) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], k(0.86));
    if (!sin.includes("d")) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], k(0.86));
    return this;
  }
  /* Cilindro (o cono si r1 ≠ r0) vertical con n lados, con tapa arriba */
  cilindro(cx: number, cz: number, r0: number, r1: number, y0: number, y1: number, n: number, col: THREE.Color, tapa = true): this {
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
      const p = (r: number, a: number, y: number): V => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r];
      const sombra = col.clone().multiplyScalar(0.84 + 0.16 * Math.cos((a0 + a1) / 2 - Math.PI / 2));
      if (r1 > 0.01) this.quad(p(r0, a1, y0), p(r0, a0, y0), p(r1, a0, y1), p(r1, a1, y1), sombra);
      else this.tri(p(r0, a1, y0), p(r0, a0, y0), [cx, y1, cz], sombra);
      if (tapa && r1 > 0.01) this.tri([cx, y1, cz], p(r1, a1, y1), p(r1, a0, y1), col);
    }
    return this;
  }
  /* Prisma vertical: polígono en x-z (en cualquier sentido) entre y0 e y1 */
  prisma(pts: [number, number][], y0: number, y1: number, col: THREE.Color, tapa = true): this {
    let s = 0;
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; }
    if (s > 0) pts = pts.slice().reverse();   // así las normales de las paredes miran hacia fuera
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      this.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], col);
    }
    if (tapa) {
      const tris = THREE.ShapeUtils.triangulateShape(pts.map((q) => new THREE.Vector2(q[0], q[1])), []);
      for (const [i, j, k] of tris) this.triArriba([pts[i][0], y1, pts[i][1]], [pts[j][0], y1, pts[j][1]], [pts[k][0], y1, pts[k][1]], col);
    }
    return this;
  }
  /* Triángulo horizontal con la cara hacia arriba, sea cual sea el orden de los puntos */
  triArriba(a: V, b: V, c: V, col: THREE.Color): this {
    const ny = (c[0] - a[0]) * (b[2] - a[2]) - (b[0] - a[0]) * (c[2] - a[2]);
    return ny >= 0 ? this.tri(a, b, c, col) : this.tri(a, c, b, col);
  }
  vacia(): boolean { for (const g of this.g.values()) if (g.p.length) return false; return true; }
  geometria(): { geo: THREE.BufferGeometry; claves: string[] } {
    const geo = new THREE.BufferGeometry(), claves: string[] = [];
    let total = 0;
    for (const g of this.g.values()) total += g.p.length / 3;
    const p = new Float32Array(total * 3), c = new Float32Array(total * 3), uv = new Float32Array(total * 2);
    let ini = 0;
    for (const [k, g] of this.g) {
      if (!g.p.length) continue;
      const n = g.p.length / 3;
      p.set(g.p, ini * 3); c.set(g.c, ini * 3); uv.set(g.uv, ini * 2);   // sin «push(...)»: con ciudades enteras desborda la pila
      geo.addGroup(ini, n, claves.length); claves.push(k); ini += n;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(p, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(c, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    return { geo, claves };
  }
}

/* Lo que recibe cada escenario para construirse */
export interface Contexto {
  escena: THREE.Scene;
  calidad: number;          // resolución del 3D respecto a 640×360 (las partículas miden su tamaño en píxeles del lienzo)
  def: DefEscenario;
  tx: Texturas;
  mat: Record<string, THREE.Material>;
  /* Añade una malla con los materiales por clave */
  agregar(m: Malla, padre?: THREE.Object3D): THREE.Mesh | null;
  /* Algo que se mueve: se llama en cada dibujo con el tiempo en segundos y el paso */
  animar(fn: (t: number, dt: number) => void): void;
  /* Sube la cámara «alto» unidades sin inclinarla: el plano de la pelea sigue cuadrando píxel a píxel
     (se desplaza el encuadre, no se gira), pero el horizonte sube y lo lejano se ve desde arriba */
  alzarCamara(alto: number): void;
  /* Lienzo de pixel art para una textura propia (sprites de fuego, humo, estandartes) */
  lienzo(w: number, h: number, pintar: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture;
}
export type ConstruirEscenario = (ctx: Contexto) => void;

export class Fondo3D {
  readonly lienzo: HTMLCanvasElement;
  readonly renderer: THREE.WebGLRenderer;
  private escena = new THREE.Scene();
  private camara: THREE.PerspectiveCamera;
  private anims: ((t: number, dt: number) => void)[] = [];
  private t = 0;
  private ultimo = 0;
  private texturas: THREE.Texture[] = [];
  private alto = 0;

  constructor(padre: HTMLElement, def: DefEscenario, construir: ConstruirEscenario, readonly calidad = 1) {
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "low-power", alpha: false });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(ANCHO * calidad, ALTO * calidad, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.lienzo = this.renderer.domElement;
    this.lienzo.className = "br-fondo3d";
    padre.prepend(this.lienzo);
    this.camara = new THREE.PerspectiveCamera(FOV, ANCHO / ALTO, 20, 60000);
    this.camara.position.set(ANCHO / 2, -ALTO / 2, DIST);

    const tx = crearTexturas(THREE, 1) as Texturas;
    for (const k of Object.keys(tx)) { tx[k].minFilter = THREE.NearestMipmapLinearFilter; this.texturas.push(tx[k]); }
    const mat: Record<string, THREE.Material> = { liso: new THREE.MeshLambertMaterial({ vertexColors: true }) };
    for (const k of Object.keys(ESCALA)) {
      const m = new THREE.MeshLambertMaterial({ vertexColors: true, map: tx[k] });
      const luces = tx[k + "Luces"];
      if (luces) { m.emissiveMap = luces; m.emissive = new THREE.Color(0xffb060); m.emissiveIntensity = 0.5; }
      mat[k] = m;
    }
    const ctx: Contexto = {
      escena: this.escena, def, tx, mat, calidad,
      agregar: (m, padre2) => {
        if (m.vacia()) return null;
        const { geo, claves } = m.geometria();
        const me = new THREE.Mesh(geo, claves.map((k) => mat[k] ?? mat.liso));
        (padre2 ?? this.escena).add(me);
        return me;
      },
      animar: (fn) => { this.anims.push(fn); },
      alzarCamara: (alto) => { this.alto = alto; },
      lienzo: (w, h, pintar) => {
        const c = document.createElement("canvas"); c.width = w; c.height = h;
        const g = c.getContext("2d")!; g.imageSmoothingEnabled = false; pintar(g);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
        this.texturas.push(t);
        return t;
      },
    };
    construir(ctx);
    // encuadre desplazado: el punto central de la vista (y = −180 en z = 0) cae en el centro aunque la cámara esté más alta
    this.camara.updateProjectionMatrix();
    this.camara.projectionMatrix.elements[9] = -this.alto / (ALTO / 2);
    this.camara.projectionMatrixInverse.copy(this.camara.projectionMatrix).invert();
  }

  /* Cada fotograma de Phaser: la cámara sigue el desplazamiento de la de Phaser (y su sacudida) */
  /* Rendimiento: con la cámara quieta, el ambiente se dibuja a 30 fotogramas por segundo como mucho.
     Si la cámara se mueve o tiembla, se dibuja enseguida para no desfasarse de los luchadores. */
  dibujar(scrollX: number, scrollY = 0, ox = 0, oy = 0): void {
    const ahora = performance.now();
    const cx = ANCHO / 2 + scrollX + ox, cy = -ALTO / 2 - scrollY - oy + this.alto;
    const movida = cx !== this.camara.position.x || cy !== this.camara.position.y;
    if (!movida && this.ultimo && ahora - this.ultimo < 1000 / 30 - 1) return;
    const dt = this.ultimo ? Math.min(0.1, (ahora - this.ultimo) / 1000) : 1 / 60;
    this.ultimo = ahora; this.t += dt;
    for (const f of this.anims) f(this.t, dt);
    this.camara.position.set(cx, cy, DIST);
    this.renderer.render(this.escena, this.camara);
  }

  /* Tras la pausa no hay que recuperar el tiempo perdido */
  reanudar(): void { this.ultimo = 0; }

  destruir(): void {
    this.escena.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
      for (const x of mats) x.dispose();
    });
    for (const t of this.texturas) t.dispose();
    this.renderer.dispose();
    this.lienzo.remove();
  }
}

/* ---------- Partículas: cientos de llamas, bocanadas o pájaros en una sola llamada de dibujo ----------
   Cada partícula tiene posición, tamaño (en unidades del mundo), transparencia y fotograma (la textura
   es una tira de «cuadros» fotogramas cuadrados). Se ven como cuadrados de cara a la cámara, con la
   misma niebla que la escena. El que las usa rellena los arrays y llama a «actualizar». */
export class Particulas {
  readonly puntos: THREE.Points;
  readonly pos: Float32Array; readonly tam: Float32Array; readonly alfa: Float32Array; readonly cuadro: Float32Array;
  private geo = new THREE.BufferGeometry();
  constructor(readonly n: number, mapa: THREE.Texture, cuadros = 1, opciones: { niebla?: THREE.Fog | null; altoPx?: number; fov?: number } = {}) {
    this.pos = new Float32Array(n * 3); this.tam = new Float32Array(n); this.alfa = new Float32Array(n); this.cuadro = new Float32Array(n);
    this.geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    this.geo.setAttribute("tam", new THREE.BufferAttribute(this.tam, 1));
    this.geo.setAttribute("alfa", new THREE.BufferAttribute(this.alfa, 1));
    this.geo.setAttribute("cuadro", new THREE.BufferAttribute(this.cuadro, 1));
    const f = opciones.niebla ?? null, alto = opciones.altoPx ?? ALTO, fov = opciones.fov ?? FOV;
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: {
        mapa: { value: mapa }, cuadros: { value: cuadros },
        escala: { value: (alto / 2) / Math.tan((fov / 2) * Math.PI / 180) },
        colNiebla: { value: f ? f.color.clone() : new THREE.Color(0) }, cerca: { value: f ? f.near : 1e9 }, lejos: { value: f ? f.far : 2e9 },
      },
      vertexShader: `
        attribute float tam; attribute float alfa; attribute float cuadro;
        uniform float escala; uniform float cerca; uniform float lejos;
        varying float vAlfa; varying float vCuadro; varying float vNiebla;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = tam * escala / max(1.0, -mv.z);
          vAlfa = alfa; vCuadro = cuadro; vNiebla = smoothstep(cerca, lejos, -mv.z);
        }`,
      fragmentShader: `
        uniform sampler2D mapa; uniform float cuadros; uniform vec3 colNiebla;
        varying float vAlfa; varying float vCuadro; varying float vNiebla;
        void main() {
          vec4 c = texture2D(mapa, vec2((gl_PointCoord.x + vCuadro) / cuadros, 1.0 - gl_PointCoord.y));
          c.a *= vAlfa;
          if (c.a < 0.03) discard;
          c.rgb = mix(c.rgb, colNiebla, vNiebla);
          gl_FragColor = c;
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.puntos = new THREE.Points(this.geo, mat);
    this.puntos.frustumCulled = false;
  }
  actualizar(): void {
    for (const k of ["position", "tam", "alfa", "cuadro"]) (this.geo.attributes[k] as THREE.BufferAttribute).needsUpdate = true;
  }
}

