/* Brawl: portada, menú principal, controles y selección de escenario sobre el mapa del mundo en 3D
   (mapa3d/mundo.ts, docs/brawl/direccion-visual.md §4). El mapa sigue vivo entre estas pantallas:
   pasar de una a otra es mover la cámara, no cambiar de página. La selección de luchador sigue en
   main.ts (pintarMenu) y se rehará en la etapa siguiente.
   Todo el texto va en HTML encima del lienzo, medido en «--k» (la escala entera del pixel art) para
   que el tamaño de las letras acompañe al de los píxeles. */
import type { MapaMundo, Vista } from "../mapa3d/mundo.ts";
import type { Fondo3D } from "../fondo3d/indice.ts";
import type { DefEscenario } from "../sim/tipos.ts";
import { FICHAS_ESCENARIO, NOMBRE_MODALIDAD } from "../datos/escenarios-mapa.ts";
import type { FichaEscenario } from "../datos/escenarios-mapa.ts";
import { navegar } from "./navegacion.ts";

export interface ContextoMenus {
  raiz: HTMLElement;
  ui: HTMLElement;
  escenarios: DefEscenario[];
  calidad3d: number;
  escenarioActual(): number;
  irSeleccion(entrenamiento: boolean): void;
  panelControles(): HTMLElement;
  sonidoActivo(): boolean;
  ponerSonido(si: boolean): void;
  despertarAudio(): void;
  ajustarEscala(): void;
  /* Empieza la partida en ese escenario; si viene de la vista previa, con su 3D ya montado */
  empezar(indice: number, fondo: Fondo3D | null): void;
}

let ctx: ContextoMenus;
let mapa: MapaMundo | null = null;
let cargando: Promise<MapaMundo> | null = null;
let caja: HTMLElement | null = null;      // contenedor del lienzo del mapa (#br-mundo)
let apagar: (() => void)[] = [];          // lo que hay que soltar al cambiar de pantalla

export function iniciarMenus(c: ContextoMenus): void { ctx = c; }

function limpiar(): void { for (const f of apagar) f(); apagar = []; ctx.ui.innerHTML = ""; }

function el<K extends keyof HTMLElementTagNameMap>(tag: K, clase = "", texto = ""): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag); if (clase) e.className = clase; if (texto) e.textContent = texto; return e;
}

/* ---------- el mapa ---------- */
export function contenedorMapa(): HTMLElement {
  if (!caja) { caja = el("div"); caja.id = "br-mundo"; ctx.raiz.insertBefore(caja, ctx.ui); }
  return caja;
}
async function elMapa(): Promise<MapaMundo> {
  if (mapa) return mapa;
  if (!cargando) cargando = (async () => {
    const { MapaMundo } = await import("../mapa3d/mundo.ts");
    try { await document.fonts.load('16px "Pixelify Sans"'); } catch { /* sin fuente: se ve con la de reserva */ }
    mapa = new MapaMundo(contenedorMapa());
    (window as unknown as { brawlMapa: MapaMundo }).brawlMapa = mapa;   // para revisarlo desde la consola
    ctx.ajustarEscala();
    return mapa;
  })();
  return cargando;
}
/* El mapa solo se dibuja mientras se ve (en la pelea se para) */
export function mapaVisible(si: boolean): void {
  if (caja) caja.hidden = !si;
  if (mapa) { if (si) mapa.arrancar(); else mapa.parar(); }
}

/* Vistas con nombre. Brurland es donde están hoy los escenarios. */
const VISTAS: Record<string, Vista> = {
  inicio: { x: 520, y: 760, dist: 260, incl: 14, rumbo: 0 },
  sobreVuelo: { x: 450, y: 520, dist: 520, incl: 42, rumbo: 12 },
  escenarios: { x: 450, y: 545, dist: 300, incl: 58, rumbo: 0 },
};

/* ---------- portada ---------- */
export async function pintarPortada(): Promise<void> {
  limpiar();
  ctx.raiz.dataset.pantalla = "portada";
  const capa = el("div", "br-escena br-portada");
  const espera = el("p", "br-cargando", "Cargando el mundo…");
  capa.append(espera);
  ctx.ui.append(capa);
  const m = await elMapa();
  mapaVisible(true);
  m.irA(VISTAS.inicio, 0);
  m.irA(VISTAS.sobreVuelo, 9, { deriva: { amp: 6, vel: 0.15 } });
  espera.remove();
  const logo = el("h1", "br-logo");
  [..."BRAWL"].forEach((c, i) => { const s = el("span", "", c); s.style.animationDelay = `${0.35 + i * 0.12}s`; logo.append(s); });
  const pulsa = el("p", "br-pulsa", "Pulsa cualquier botón");
  capa.append(logo, pulsa);
  apagar.push(navegar({ cualquiera: () => { ctx.despertarAudio(); void pintarPrincipal(); } }));
}

/* ---------- menú principal ---------- */
interface Opcion { texto: () => string; hacer: () => void }
function lista(contenedor: HTMLElement, opciones: Opcion[], volver?: () => void, inicial = 0): void {
  let sel = inicial;
  const botones = opciones.map((o, i) => {
    const b = el("button", "br-op", o.texto()); b.type = "button";
    b.onmouseenter = () => { sel = i; marcar(); };
    b.onclick = () => { sel = i; o.hacer(); botones.forEach((x, k) => (x.textContent = opciones[k].texto())); };
    contenedor.append(b); return b;
  });
  const marcar = () => botones.forEach((b, i) => b.classList.toggle("is-sel", i === sel));
  marcar();
  apagar.push(navegar({
    arriba: () => { sel = (sel + opciones.length - 1) % opciones.length; marcar(); },
    abajo: () => { sel = (sel + 1) % opciones.length; marcar(); },
    aceptar: () => botones[sel].click(),
    volver,
  }));
}

let ultimaRegion = -1;
export async function pintarPrincipal(): Promise<void> {
  limpiar();
  ctx.raiz.dataset.pantalla = "principal";
  const m = await elMapa();
  mapaVisible(true);
  // cada vez, la cámara se va a otra región del mundo y se queda meciéndose sobre ella
  const { ESTADOS } = await import("../mapa3d/mundo.ts");
  const posibles = ESTADOS.filter((e) => e.id);
  let i = Math.floor(Math.random() * posibles.length);
  if (i === ultimaRegion) i = (i + 1) % posibles.length;
  ultimaRegion = i;
  const reg = posibles[i];
  m.irA({ x: reg.x, y: reg.y, dist: 300, incl: 38, rumbo: -20 + Math.random() * 40 }, 2.4, { deriva: { amp: 10, vel: 0.08 } });

  const capa = el("div", "br-escena br-menu-principal");
  const logo = el("div", "br-logo-chico", "BRAWL");
  const ops = el("nav", "br-ops");
  const lugar = el("p", "br-lugar", reg.nombre);
  capa.append(logo, ops, lugar);
  ctx.ui.append(capa);
  lista(ops, [
    { texto: () => "Jugar", hacer: () => ctx.irSeleccion(false) },
    { texto: () => "Entrenamiento", hacer: () => ctx.irSeleccion(true) },
    { texto: () => "Controles", hacer: () => pintarControles() },
    { texto: () => `Sonido: ${ctx.sonidoActivo() ? "sí" : "no"}`, hacer: () => ctx.ponerSonido(!ctx.sonidoActivo()) },
  ], () => void pintarPortada());
}

/* ---------- controles ---------- */
function pintarControles(): void {
  limpiar();
  ctx.raiz.dataset.pantalla = "controles";
  const capa = el("div", "br-escena br-controles");
  const panel = el("div", "br-hoja");
  const tit = el("h2", "br-hoja-titulo", "Controles");
  const tabla = ctx.panelControles();
  (tabla as HTMLDetailsElement).open = true;
  const volver = el("button", "br-op br-volver", "Volver"); volver.type = "button";
  volver.onclick = () => void pintarPrincipal();
  panel.append(tit, tabla, volver);
  capa.append(panel);
  ctx.ui.append(capa);
  apagar.push(navegar({ volver: () => void pintarPrincipal() }));
}

/* ---------- selección de escenario ---------- */
export async function pintarEscenarios(alVolver: () => void): Promise<void> {
  limpiar();
  ctx.raiz.dataset.pantalla = "escenario";
  const m = await elMapa();
  mapaVisible(true);
  const { puntoDeLugar } = await import("../mapa3d/mundo.ts");
  m.irA(VISTAS.escenarios, 1.8, { deriva: { amp: 4, vel: 0.1 } });

  const capa = el("div", "br-escena br-escenarios");
  const cab = el("h2", "br-esc-titulo", "Elige escenario");
  const col = el("nav", "br-esc-lista");
  const ficha = el("div", "br-esc-ficha");
  capa.append(cab, col, ficha);
  ctx.ui.append(capa);

  const fichas = FICHAS_ESCENARIO;
  // el banderín de cada escenario, con su desvío si comparte lugar con otro
  const puntoDesviado = (f: FichaEscenario) => { const p = f.lugarId ? puntoDeLugar(f.lugarId) : null; return p ? { x: p.x + (f.dx ?? 0), y: p.y + (f.dy ?? 0) } : null; };
  let sel = Math.max(0, fichas.findIndex((f) => f.indice === ctx.escenarioActual()));
  // un punto en el mapa por escenario del mundo
  const pines = fichas.map((f, i) => {
    const p = f.lugarId ? puntoDesviado(f) : null;
    if (!p) return null;
    const b = el("button", `br-pin ${f.indice == null ? "is-pronto" : ""}`); b.type = "button";
    b.append(el("span", "br-pin-marca"), el("span", "br-pin-nombre", f.nombre));
    b.onclick = () => { sel = i; marcar(); elegir(); };
    capa.append(b);
    return { b, p };
  });
  apagar.push(m.cadaDibujo(() => {
    for (const q of pines) {
      if (!q) continue;
      const s = m.proyectar(q.p.x, q.p.y, 3);
      q.b.hidden = !s;
      if (s) { q.b.style.left = `${Math.round(s.x)}px`; q.b.style.top = `${Math.round(s.y)}px`; }
    }
  }));
  const botones = fichas.map((f, i) => {
    const b = el("button", `br-op br-esc-op ${f.indice == null ? "is-pronto" : ""} ${f.prueba ? "is-prueba" : ""}`, f.nombre); b.type = "button";
    if (f.indice == null) b.append(el("span", "br-esc-pronto", "Pronto"));
    b.onmouseenter = () => { sel = i; marcar(); };
    b.onclick = () => { sel = i; marcar(); elegir(); };
    if (f.prueba && !fichas[i - 1]?.prueba) col.append(el("p", "br-esc-sep", "De prueba"));
    col.append(b); return b;
  });
  const volver = el("button", "br-op br-volver", "Volver"); volver.type = "button"; volver.onclick = alVolver;
  col.append(volver);

  let enPrevia = false;
  const marcar = () => {
    botones.forEach((b, i) => b.classList.toggle("is-sel", i === sel));
    pines.forEach((q, i) => q?.b.classList.toggle("is-sel", i === sel));
    const f = fichas[sel];
    ficha.innerHTML = "";
    ficha.append(el("h3", "br-esc-nombre", f.nombre), el("p", "br-esc-modo", NOMBRE_MODALIDAD[f.modalidad]), el("p", "br-esc-texto", f.texto));
    // la cámara se acerca al sitio del escenario elegido
    const p = f.lugarId ? puntoDesviado(f) : null;
    if (p && !enPrevia) m.irA({ x: p.x, y: p.y, dist: 170, incl: 48, rumbo: 0 }, 1.2, { deriva: { amp: 5, vel: 0.12 } });
    else if (!enPrevia) m.irA(VISTAS.escenarios, 1.2, { deriva: { amp: 4, vel: 0.1 } });
  };
  marcar();

  const elegir = () => {
    const f = fichas[sel];
    if (f.indice == null) { ficha.classList.remove("is-aviso"); void ficha.offsetWidth; ficha.classList.add("is-aviso"); return; }
    const def = ctx.escenarios[f.indice];
    if (!def.fondo3d) { ctx.empezar(f.indice, null); return; }
    void vistaPrevia(f, f.indice);
  };
  apagar.push(navegar({
    arriba: () => { if (enPrevia) return; sel = (sel + fichas.length - 1) % fichas.length; marcar(); },
    abajo: () => { if (enPrevia) return; sel = (sel + 1) % fichas.length; marcar(); },
    aceptar: () => { if (!enPrevia) elegir(); },
    volver: () => { if (!enPrevia) alVolver(); },
  }));

  /* La vista previa es el propio escenario en 3D, vivo. Al aceptar, ese mismo 3D pasa a la pelea. */
  async function vistaPrevia(f: FichaEscenario, indice: number): Promise<void> {
    enPrevia = true;
    const p = f.lugarId ? puntoDesviado(f) : null;
    const llegar = new Promise<void>((ok) => { if (p) m.irA({ x: p.x, y: p.y, dist: 60, incl: 32, rumbo: 0 }, 1.1, { alLlegar: ok }); else ok(); });
    const { montarFondo } = await import("../fondo3d/indice.ts");
    await llegar;
    const fondo = montarFondo(contenedorMapa(), ctx.escenarios[indice], ctx.calidad3d);
    if (!fondo) { enPrevia = false; return; }
    fondo.lienzo.classList.add("br-previa");
    ctx.ajustarEscala();
    requestAnimationFrame(() => fondo.lienzo.classList.add("is-visible"));
    let vivo = true, ultimo = 0;
    const t0 = performance.now();
    const bucle = (ahora: number) => {
      if (!vivo) return;
      requestAnimationFrame(bucle);
      if (ahora - ultimo < 1000 / 30 - 1) return;
      ultimo = ahora;
      fondo.dibujar(Math.round(Math.sin((ahora - t0) / 4000) * 40));
    };
    requestAnimationFrame(bucle);
    m.parar();
    capa.classList.add("is-previa");
    const barra = el("div", "br-previa-barra");
    const luchar = el("button", "br-op br-a-luchar-op", "¡A luchar!"); luchar.type = "button";
    const atras = el("button", "br-op br-volver", "Volver al mapa"); atras.type = "button";
    barra.append(luchar, atras);
    capa.append(barra);
    let quitarNav = () => {};
    const salir = () => {
      vivo = false; quitarNav(); barra.remove(); capa.classList.remove("is-previa");
      fondo.destruir(); m.arrancar(); enPrevia = false; marcar();
    };
    luchar.onclick = () => { vivo = false; quitarNav(); fondo.lienzo.classList.remove("br-previa", "is-visible"); fondo.reanudar(); ctx.empezar(indice, fondo); };
    atras.onclick = salir;
    // la navegación de la lista queda en pausa (enPrevia); esta solo acepta o vuelve
    setTimeout(() => { quitarNav = navegar({ aceptar: () => luchar.click(), volver: salir }); apagar.push(quitarNav); }, 0);
  }
}

export function soltarMenus(): void { limpiar(); }
/* Para pantallas de main.ts (la selección de luchador): Escape o B vuelven */
export function registrarVolver(fn: () => void): void { apagar.push(navegar({ volver: fn })); }
