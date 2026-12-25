/* Brawl (nombre provisional): entrada de la página. Menú de prueba, pausa, resultados y arranque de Phaser.
   Diseño y fases en docs/juego-de-pelea.md. Página oculta: solo la abre el admin. */
import "./brawl.css";
import Phaser from "phaser";
import { Partida } from "./sim/partida.ts";
import type { ConfigPartida, DefEscenario, DefPersonaje } from "./sim/tipos.ts";
import { PERSONAJES } from "./datos/maniquies.ts";
import { rynEnEstacion } from "./datos/personajes/ryn.ts";
import { VARIANTES_FUERTE, torvrenaConVariante } from "./datos/personajes/torvrena-pruebas.ts";
import { ESCENARIOS_PRUEBA } from "./datos/escenarios.ts";
import { EscenaPelea, COLORES_CSS } from "./render/pelea.ts";
import type { DatosPelea } from "./render/pelea.ts";
import { nombreDibujo } from "./arte/indice.ts";
import { NOMBRE_FUENTE, capturarTeclado, mandosConectados } from "./entrada/controles.ts";
import type { Fuente } from "./entrada/controles.ts";
import { panelControles } from "./entrada/configurar.ts";
import { ELENCO } from "./elenco.ts";
import type { EntradaElenco } from "./elenco.ts";
import { despertarAudio, ponerSonido, sonidoActivo } from "./render/sonido.ts";
import { panelMovimientos } from "./lista-movimientos-ui.ts";
import type { Fondo3D } from "./fondo3d/indice.ts";
import { iniciarMenus, mapaVisible, pintarEscenarios, pintarPortada, pintarPrincipal, registrarVolver, soltarMenus } from "./interfaz/pantallas.ts";
import type { FichaMov } from "./lista-movimientos-ui.ts";

function permitido(): boolean {
  if (import.meta.env.DEV) return true;
  if (["localhost", "127.0.0.1"].includes(location.hostname)) return true;   
  try { return localStorage.getItem("compendioAdmin") === "1"; } catch { return false; }
}


const FUENTES: Fuente[] = ["nadie", "teclado1", "teclado2", "mando0", "mando1", "mando2", "mando3", "ia1", "ia2", "ia3", "maniqui"];
const REGLAS = [
  { id: "v3", texto: "3 vidas", vidas: 3, tiempo: 0 },
  { id: "v1", texto: "1 vida", vidas: 1, tiempo: 0 },
  { id: "v5", texto: "5 vidas", vidas: 5, tiempo: 0 },
  { id: "t2", texto: "2 minutos", vidas: 0, tiempo: 2 * 60 * 60 },
  { id: "t4", texto: "4 minutos", vidas: 0, tiempo: 4 * 60 * 60 },
  { id: "libre", texto: "Entrenamiento", vidas: 0, tiempo: 0 },
];
const EQUIPOS = ["Rojo", "Azul"];

/* pj: índice en PERSONAJES del último luchador jugable elegido; elegido: id del elenco (puede ser uno aún no jugable) */
interface Ranura { fuente: Fuente; pj: number; equipo: number; elegido?: string }
const estado = {
  ranuras: [
    { fuente: "teclado1", pj: 0, equipo: 0 },
    { fuente: "teclado2", pj: 1, equipo: 1 },
    { fuente: "nadie", pj: 0, equipo: 0 },
    { fuente: "nadie", pj: 1, equipo: 1 },
  ] as Ranura[],
  escenario: 0,
  reglas: 0,
  equipos: false,
  fuegoAmigo: false,
  cajas: false,
  fuerteTorvrena: 0,   // variante de prueba de las salidas del fuerte de Torvrena (0: sus datos de siempre)
  estacionRyn: 0,      // la estación de Ryn (una por partida): 0 al azar; 1-4 otoño, invierno, primavera y verano
};
try {
  const g = JSON.parse(localStorage.getItem("brawlMenu") || "null");
  if (g && Array.isArray(g.ranuras)) Object.assign(estado, g);
} catch { /* sin guardado */ }
const guardar = () => { try { localStorage.setItem("brawlMenu", JSON.stringify(estado)); } catch { /* sin almacenamiento */ } };

/* ---------- Phaser ---------- */

const raiz = document.getElementById("br-raiz")!;
const ui = document.getElementById("br-ui")!;
let juego: Phaser.Game | null = null;
let escena: EscenaPelea | null = null;
let fondo: Fondo3D | null = null;
let fondoDe = "";   // escenario del 3D montado (la revancha lo aprovecha)
/* ?directo: sin portada ni mapa, directo a la selección y de ahí a la pelea (lo usan las herramientas de grabación) */
const DIRECTO = new URLSearchParams(location.search).has("directo");
/* Resolución del 3D respecto a la del pixel art (640×360): 1 = mismo tamaño de píxel que los luchadores.
   Se cambia con ?fondo3d=2 en la dirección (para comparar) y se recuerda. */
const calidad3d = (() => {
  const q = Number(new URLSearchParams(location.search).get("fondo3d"));
  if (q >= 1 && q <= 3) { try { localStorage.setItem("brawlFondo3d", String(q)); } catch { /* sin almacenamiento */ } return q; }
  try { return Number(localStorage.getItem("brawlFondo3d")) || 1; } catch { return 1; }
})();
let ultimaConfig: { cfg: ConfigPartida; fuentes: Fuente[]; nombres: string[]; entrenamiento: boolean } | null = null;

function ajustarEscala(): void {
  const k = Math.min(window.innerWidth / 640, window.innerHeight / 360);
  const entero = k >= 1 ? Math.floor(k) : k;
  raiz.style.setProperty("--k", String(entero));   // los menús miden sus letras en píxeles del pixel art
  for (const lienzo of document.querySelectorAll<HTMLCanvasElement>("#br-juego canvas, #br-mundo canvas")) {   // Phaser, el escenario en 3D y el mapa del mundo
    lienzo.style.width = `${Math.round(640 * entero)}px`;
    lienzo.style.height = `${Math.round(360 * entero)}px`;
  }
}
window.addEventListener("resize", ajustarEscala);

function crearJuego(): Promise<void> {
  if (juego) return Promise.resolve();
  return new Promise((resolver) => {
    juego = new Phaser.Game({
      type: Phaser.WEBGL,
      parent: "br-juego",
      width: 640, height: 360,
      backgroundColor: "#0b0a10",
      transparent: true,   // deja ver el escenario en 3D (fondo3d/); los de prueba pintan su cielo en la cámara
      pixelArt: true,
      fps: { target: 60, limit: 60 },
      audio: { noAudio: true },
      scale: { mode: Phaser.Scale.NONE },
      scene: [],
      callbacks: { postBoot: () => { ajustarEscala(); resolver(); } },
    });
  });
}

/* ---------- Pantallas ---------- */

function boton(texto: string, clase = ""): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button"; b.className = `br-boton ${clase}`; b.textContent = texto;
  return b;
}

/* Botón que recorre una lista de opciones (en vez de un desplegable nativo) */
function selector(etiqueta: string, valor: () => string, avanzar: (paso: number) => void): HTMLElement {
  const fila = document.createElement("div");
  fila.className = "br-selector";
  const et = document.createElement("span"); et.className = "br-selector-et"; et.textContent = etiqueta;
  const menos = boton("‹", "br-flecha"), mas = boton("›", "br-flecha");
  const val = document.createElement("span"); val.className = "br-selector-val"; val.textContent = valor();
  menos.onclick = () => { avanzar(-1); val.textContent = valor(); guardar(); pintarMenu(); };
  mas.onclick = () => { avanzar(1); val.textContent = valor(); guardar(); pintarMenu(); };
  fila.append(et, menos, val, mas);
  return fila;
}
const ciclo = (v: number, n: number, paso: number) => (v + paso + n) % n;
/* «Maniquí ligero» → «Ligero» para que quepa en la tarjeta */
const corto = (n: string) => { const s = n.replace("Maniquí ", ""); return s.charAt(0).toUpperCase() + s.slice(1); };

/* ---------- Selección de luchador (al estilo de Smash) ----------
   Arriba, la rejilla del elenco con los retratos normales; abajo, una tarjeta por jugador. Se elige para el jugador
   activo (resaltado; se cambia pulsando su tarjeta) y el activo pasa al siguiente. Un personaje elegido se ve en su
   versión «pick», en la rejilla y en la tarjeta, hasta que empieza la partida. Solo se puede empezar con personajes
   jugables (por ahora, Torvrena y los maniquíes de prueba). */
let activo = 0;
const entradaDe = (r: Ranura): EntradaElenco =>
  ELENCO.find((e) => e.id === r.elegido) ?? ELENCO.find((e) => e.pj === r.pj) ?? ELENCO[0];
function elegir(e: EntradaElenco): void {
  const r = estado.ranuras[activo];
  if (r.fuente === "nadie") r.fuente = activo === 0 ? "teclado1" : activo === 1 ? "teclado2" : "ia2";
  r.elegido = e.id;
  if (e.pj !== null) r.pj = e.pj;
  // el siguiente jugador activo que todavía juega
  for (let k = 1; k <= 4; k++) { const j = (activo + k) % 4; if (estado.ranuras[j].fuente !== "nadie") { activo = j; break; } }
  guardar();
  pintarMenu();
}
function retrato(e: EntradaElenco, pick: boolean, clase: string): HTMLElement {
  const src = pick ? e.pick : e.normal;
  if (src) {
    const im = document.createElement("img");
    im.className = clase; im.src = src; im.alt = e.nombre; im.draggable = false;
    return im;
  }
  const d = document.createElement("div");
  d.className = `${clase} br-maniqui`;
  d.textContent = e.id === "maniqui-pesado" ? "P" : "L";
  return d;
}

function pintarMenu(): void {
  soltarMenus();
  capturarTeclado(false);
  raiz.dataset.pantalla = "menu";
  mapaVisible(!DIRECTO);
  if (!DIRECTO) registrarVolver(() => void pintarPrincipal());
  const mandos = mandosConectados();
  if (estado.ranuras[activo].fuente === "nadie") activo = Math.max(0, estado.ranuras.findIndex((r) => r.fuente !== "nadie"));
  ui.innerHTML = "";
  const caja = document.createElement("div");
  caja.className = "br-sel";

  // cabecera: título y reglas a la vista
  const cab = document.createElement("header");
  cab.className = "br-sel-cab";
  cab.innerHTML = `<h1 class="br-sel-titulo">Elige luchador</h1>`;
  if (!DIRECTO) { const atras = boton("Volver", "br-sel-volver"); atras.onclick = () => void pintarPrincipal(); cab.prepend(atras); }
  const reglas = document.createElement("div");
  reglas.className = "br-sel-reglas";
  reglas.append(selector("Reglas", () => REGLAS[estado.reglas].texto, (p) => { estado.reglas = ciclo(estado.reglas, REGLAS.length, p); }));
  // el escenario se elige en el mapa del mundo (interfaz/pantallas.ts); con ?directo, aquí
  if (DIRECTO) reglas.append(selector("Escenario", () => ESCENARIOS_PRUEBA[estado.escenario].nombre, (p) => { estado.escenario = ciclo(estado.escenario, ESCENARIOS_PRUEBA.length, p); }));
  cab.append(reglas);
  caja.append(cab);

  // la rejilla del elenco
  const rejilla = document.createElement("div");
  rejilla.className = "br-rejilla";
  for (const e of ELENCO) {
    const quien = estado.ranuras.map((r, i) => ({ r, i })).filter(({ r }) => r.fuente !== "nadie" && entradaDe(r).id === e.id);
    const elegido = quien.length > 0;
    const celda = document.createElement("button");
    celda.type = "button";
    celda.className = `br-celda ${elegido ? "is-elegido" : ""} ${e.pj === null ? "is-pronto" : ""} ${e.prueba ? "is-prueba" : ""}`;
    if (elegido) celda.style.setProperty("--color", COLORES_CSS[quien[0].i]);
    celda.append(retrato(e, elegido, "br-celda-img"));
    const nombre = document.createElement("span");
    nombre.className = "br-celda-nombre"; nombre.textContent = e.nombre;
    celda.append(nombre);
    if (e.pj === null) { const t = document.createElement("span"); t.className = "br-celda-pronto"; t.textContent = "Pronto"; celda.append(t); }
    if (elegido) {
      const fichas = document.createElement("span");
      fichas.className = "br-celda-fichas";
      for (const { i } of quien) { const f = document.createElement("span"); f.className = "br-ficha"; f.style.background = COLORES_CSS[i]; f.textContent = `J${i + 1}`; fichas.append(f); }
      celda.append(fichas);
    }
    celda.onclick = () => elegir(e);
    rejilla.append(celda);
  }
  caja.append(rejilla);

  // una tarjeta por jugador
  const cartas = document.createElement("div");
  cartas.className = "br-cartas";
  estado.ranuras.forEach((r, i) => {
    const vacia = r.fuente === "nadie";
    const e = entradaDe(r);
    const carta = document.createElement("div");
    carta.className = `br-carta ${vacia ? "is-vacia" : ""} ${i === activo && !vacia ? "is-activa" : ""}`;
    carta.style.setProperty("--color", COLORES_CSS[i]);
    const marco = document.createElement("div");
    marco.className = "br-carta-marco";
    let mov: HTMLButtonElement | null = null;
    if (!vacia) {
      marco.append(retrato(e, true, "br-carta-img"));
      const nom = document.createElement("div");
      nom.className = "br-carta-nombre"; nom.textContent = e.nombre;
      marco.append(nom);
      if (e.pj === null) { const t = document.createElement("div"); t.className = "br-carta-pronto"; t.textContent = "Aún no se puede we jeje hola"; marco.append(t); }
      marco.onclick = () => { activo = i; pintarMenu(); };
      marco.title = "Elegir luchador para este jugador";
      // la lista de movimientos de su personaje (y las de los demás jugadores, en pestañas)
      mov = boton("Movimientos", "br-carta-mov");
      mov.onclick = () => abrirMovimientosSeleccion(i);
    } else {
      const unir = boton("Añadir jugador", "br-carta-unir");
      unir.onclick = () => { r.fuente = i < 2 ? (i === 0 ? "teclado1" : "teclado2") : "ia2"; activo = i; guardar(); pintarMenu(); };
      marco.append(unir);
    }
    const n = document.createElement("div");
    n.className = "br-carta-n"; n.textContent = `J${i + 1}`;
    carta.append(n, marco);
    if (mov) carta.append(mov);
    carta.append(selector("Control", () => NOMBRE_FUENTE[r.fuente] + (r.fuente.startsWith("mando") && !mandos.includes(Number(r.fuente.slice(-1))) ? " (sin conectar)" : ""), (p) => { r.fuente = FUENTES[ciclo(FUENTES.indexOf(r.fuente), FUENTES.length, p)]; }));
    if (!vacia && estado.equipos) carta.append(selector("Equipo", () => EQUIPOS[r.equipo], (p) => { r.equipo = ciclo(r.equipo, EQUIPOS.length, p); }));
    cartas.append(carta);
  });
  caja.append(cartas);

  // empezar: la banda «¡A luchar!» cuando todo está listo
  const activos = estado.ranuras.filter((r) => r.fuente !== "nadie");
  const libre = REGLAS[estado.reglas].id === "libre";
  const equiposDistintos = new Set(activos.map((r, i) => (estado.equipos ? r.equipo : i))).size;
  const noJugables = activos.map(entradaDe).filter((e) => e.pj === null);
  const puede = activos.length >= 1 && noJugables.length === 0 && (libre || (activos.length >= 2 && equiposDistintos >= 2));
  const aviso = document.createElement("p");
  aviso.className = "br-aviso";
  aviso.textContent = puede ? "" : noJugables.length ? `${noJugables.map((e) => e.nombre).join(" y ")} aun no w.`
    : activos.length < 2 && !libre ? "Hacen falta al menos dos luchadores (o elige Entrenamiento en las reglas)." : "Los equipos tienen que ser al menos dos.";
  const empezar = boton(DIRECTO ? "¡A luchar!" : "Elegir escenario", "br-a-luchar");
  empezar.disabled = !puede;
  empezar.onclick = () => { if (DIRECTO) void empezarPartida(); else void pintarEscenarios(() => pintarMenu()); };
  caja.append(aviso, empezar);

  // el resto de opciones, plegadas
  const mas = document.createElement("details");
  mas.className = "br-mas";
  mas.innerHTML = `<summary>Más opciones</summary>`;
  const opciones = document.createElement("div");
  opciones.className = "br-opciones";
  opciones.append(
    selector("Equipos", () => (estado.equipos ? "Sí" : "No"), () => { estado.equipos = !estado.equipos; }),
    selector("Fuego amigo", () => (estado.fuegoAmigo ? "Sí" : "No"), () => { estado.fuegoAmigo = !estado.fuegoAmigo; }),
    selector("Cajas visibles", () => (estado.cajas ? "Sí" : "No"), () => { estado.cajas = !estado.cajas; }),
    selector("Sonido", () => (sonidoActivo() ? "Sí" : "No"), () => { ponerSonido(!sonidoActivo()); }),
    // prueba: salidas del fuerte de Torvrena (docs/brawl/torvrena-fuerte-salidas.md); no cambia sus datos de siempre
    selector("Estación de Ryn", () => ["Al azar", "Otoño", "Invierno", "Primavera", "Verano"][estado.estacionRyn ?? 0],
      (p) => { estado.estacionRyn = ciclo(estado.estacionRyn ?? 0, 5, p); }),
    selector("Fuerte de Torvrena", () => (estado.fuerteTorvrena ? VARIANTES_FUERTE[estado.fuerteTorvrena - 1].nombre : "Sin salidas (datos actuales)"),
      (p) => { estado.fuerteTorvrena = ciclo(estado.fuerteTorvrena ?? 0, VARIANTES_FUERTE.length + 1, p); }),
  );
  mas.append(opciones, panelControles());
  caja.append(mas);
  ui.append(caja);
}

async function empezarPartida(revancha = false, fondoListo: Fondo3D | null = null): Promise<void> {
  despertarAudio();
  soltarMenus();
  mapaVisible(false);
  if (!revancha || !ultimaConfig) {
    const regla = REGLAS[estado.reglas];
    const activos = estado.ranuras.map((r, i) => ({ r, i })).filter(({ r }) => r.fuente !== "nadie");
    const esc: DefEscenario = ESCENARIOS_PRUEBA[estado.escenario];
    const variante = estado.fuerteTorvrena ? VARIANTES_FUERTE[estado.fuerteTorvrena - 1] : null;
    // Ryn: la estación elegida, o una al azar para cada Ryn de la partida (se guarda para la revancha)
    const defDe = (pj: DefPersonaje) => (variante && pj.id === "torvrena" ? torvrenaConVariante(variante.acierto, variante.bloqueo)
      : pj.id === "ryn" ? rynEnEstacion(estado.estacionRyn ? estado.estacionRyn - 1 : Math.floor(Math.random() * 4)) : pj);
    const jugadores = activos.map(({ r, i }) => ({ pj: defDe(PERSONAJES[r.pj] as DefPersonaje), equipo: estado.equipos ? r.equipo : i }));
    ultimaConfig = {
      cfg: { escenario: esc, jugadores, vidas: regla.vidas, tiempo: regla.tiempo, fuegoAmigo: estado.fuegoAmigo, semilla: Date.now() & 0xffff },
      fuentes: activos.map(({ r }) => r.fuente),
      nombres: activos.map(({ r }) => corto(entradaDe(r).nombre)),
      entrenamiento: regla.id === "libre",
    };
  }
  await crearJuego();
  const c = ultimaConfig!;
  ui.innerHTML = "";
  raiz.dataset.pantalla = "pelea";
  capturarTeclado(true);
  const juegoEl = document.getElementById("br-juego")!;
  if (fondoListo) {
    // el 3D de la vista previa del mapa pasa tal cual a la pelea
    if (fondo !== fondoListo) fondo?.destruir();
    fondo = fondoListo; juegoEl.prepend(fondo.lienzo);
  } else if (!(revancha && fondo && fondoDe === c.cfg.escenario.id)) {
    fondo?.destruir(); fondo = null;
    if (c.cfg.escenario.fondo3d) {
      const { montarFondo } = await import("./fondo3d/indice.ts");
      fondo = montarFondo(juegoEl, c.cfg.escenario, calidad3d);
    }
  }
  fondoDe = c.cfg.escenario.id;
  const datos: DatosPelea = {
    partida: new Partida(c.cfg), fuentes: c.fuentes, nombres: c.nombres, entrenamiento: c.entrenamiento,
    alTerminar: (p) => pintarResultados(p),
    alPausar: () => pintarPausa(),
    fondo,
  };
  const mgr = juego!.scene;
  if (mgr.getScene("pelea")) mgr.remove("pelea");
  mgr.add("pelea", EscenaPelea, true, datos);
  escena = mgr.getScene("pelea") as EscenaPelea;
  escena.verCajas = estado.cajas;
  ajustarEscala();
}

function salirAlMenu(): void {
  if (juego && juego.scene.getScene("pelea")) juego.scene.remove("pelea");
  escena = null;
  fondo?.destruir(); fondo = null;
  pintarMenu();
}

/* La lista de movimientos (lista-movimientos-ui.ts): una pestaña por jugador con su personaje */
function fichasSeleccion(): { fichas: FichaMov[]; ranura: number[] } {
  const fichas: FichaMov[] = [], ranura: number[] = [];
  estado.ranuras.forEach((r, i) => {
    if (r.fuente === "nadie") return;
    const e = entradaDe(r);
    fichas.push({ pj: e.pj !== null ? PERSONAJES[e.pj].id : e.id, nombre: e.nombre, color: COLORES_CSS[i], etiqueta: `J${i + 1}` });
    ranura.push(i);
  });
  return { fichas, ranura };
}
function abrirMovimientosSeleccion(i: number): void {
  const { fichas, ranura } = fichasSeleccion();
  const capa = document.createElement("div");
  capa.className = "br-mov-capa";
  capa.append(panelMovimientos(fichas, () => capa.remove(), Math.max(0, ranura.indexOf(i))));
  ui.append(capa);
}
function pintarMovimientosPausa(): void {
  const c = ultimaConfig;
  if (!c) return;
  raiz.dataset.pantalla = "movimientos";
  ui.innerHTML = "";
  const fichas: FichaMov[] = c.cfg.jugadores.map((j, i) => ({ pj: j.pj.id, nombre: c.nombres[i], color: COLORES_CSS[i], etiqueta: `J${i + 1}` }));
  ui.append(panelMovimientos(fichas, () => pintarPausa()));
}

function pintarPausa(): void {
  if (!escena) return;
  escena.pausado = true;
  capturarTeclado(false);
  raiz.dataset.pantalla = "pausa";
  ui.innerHTML = "";
  const caja = document.createElement("div");
  caja.className = "br-panel";
  caja.innerHTML = `<h2 class="br-panel-titulo">Pausa</h2>`;
  const seguir = boton("Seguir", "br-principal"), movs = boton("Movimientos"), revancha = boton("Empezar de nuevo"), menu = boton("Volver al menú");
  seguir.onclick = reanudar;
  movs.onclick = pintarMovimientosPausa;
  revancha.onclick = () => { void empezarPartida(true); };
  menu.onclick = salirAlMenu;
  caja.append(seguir, movs, revancha, menu);
  ui.append(caja);
  seguir.focus();
}

function reanudar(): void {
  if (!escena) return;
  ui.innerHTML = "";
  raiz.dataset.pantalla = "pelea";
  capturarTeclado(true);
  escena.pausado = false;
  fondo?.reanudar();
}

function pintarResultados(p: Partida): void {
  capturarTeclado(false);
  raiz.dataset.pantalla = "resultados";
  const c = ultimaConfig!;
  const ganadores = p.fin?.ganadores ?? [];
  ui.innerHTML = "";
  const caja = document.createElement("div");
  caja.className = "br-panel br-resultados";
  const titulo = ganadores.length === 1 ? `Gana J${ganadores[0] + 1}` : ganadores.length > 1 ? `Gana el equipo de ${ganadores.map((g) => `J${g + 1}`).join(" y ")}` : "Sin ganador";
  const filas = p.luchadores.map((l, i) => `
    <tr class="${ganadores.includes(i) ? "is-ganador" : ""}">
      <td><span class="br-punto" style="background:${COLORES_CSS[i]}"></span>J${i + 1} ${c.nombres[i]}</td>
      <td>${l.kos}</td><td>${l.muertes}</td><td>${l.porcentaje}%</td>
    </tr>`).join("");
  caja.innerHTML = `<h2 class="br-panel-titulo">${titulo}</h2>
    <table class="br-tabla"><tr><th></th><th>Eliminaciones</th><th>Caídas</th><th>Daño al final</th></tr>${filas}</table>`;
  const revancha = boton("Revancha", "br-principal"), menu = boton("Volver al menú");
  revancha.onclick = () => { void empezarPartida(true); };
  menu.onclick = salirAlMenu;
  caja.append(revancha, menu);
  ui.append(caja);
}

window.addEventListener("keydown", (e) => {
  if (e.code === "F2" && escena) { e.preventDefault(); escena.verCajas = !escena.verCajas; estado.cajas = escena.verCajas; guardar(); }
  if (e.code === "F3" && escena) { e.preventDefault(); escena.verDatos = !escena.verDatos; }
  if (e.code === "Escape" && raiz.dataset.pantalla === "pausa") { e.preventDefault(); reanudar(); }
});
window.addEventListener("gamepadconnected", () => { if (raiz.dataset.pantalla === "menu") pintarMenu(); });
window.addEventListener("gamepaddisconnected", () => { if (raiz.dataset.pantalla === "menu") pintarMenu(); });

/* Para depurar desde la consola (solo admin): brawl.escena() */
(window as unknown as { brawl: unknown }).brawl = { escena: () => escena, dibujo: nombreDibujo, fondo: () => fondo };

iniciarMenus({
  raiz, ui, escenarios: ESCENARIOS_PRUEBA, calidad3d,
  escenarioActual: () => estado.escenario,
  irSeleccion: (entrenamiento) => {
    const libre = REGLAS.findIndex((r) => r.id === "libre");
    if (entrenamiento) estado.reglas = libre; else if (estado.reglas === libre) estado.reglas = 0;
    guardar(); pintarMenu();
  },
  panelControles, sonidoActivo, ponerSonido, despertarAudio, ajustarEscala,
  empezar: (indice, f) => { estado.escenario = indice; guardar(); ultimaConfig = null; void empezarPartida(false, f); },
});

if (!permitido()) window.location.replace("../../minijuegos.html");
else if (DIRECTO) pintarMenu();
else void pintarPortada();
