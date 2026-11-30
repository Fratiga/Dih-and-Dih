/* Brawl (nombre provisional): entrada de la página. Menú de prueba, pausa, resultados y arranque de Phaser.
   Diseño y fases en docs/juego-de-pelea.md. Página oculta: solo la abre el admin. */
import "./brawl.css";
import Phaser from "phaser";
import { Partida } from "./sim/partida.ts";
import type { ConfigPartida, DefEscenario, DefPersonaje } from "./sim/tipos.ts";
import { PERSONAJES } from "./datos/maniquies.ts";
import { ESCENARIOS_PRUEBA } from "./datos/escenarios.ts";
import { EscenaPelea, COLORES_CSS } from "./render/pelea.ts";
import type { DatosPelea } from "./render/pelea.ts";
import { NOMBRE_FUENTE, capturarTeclado, mandosConectados } from "./entrada/controles.ts";
import type { Fuente } from "./entrada/controles.ts";

function permitido(): boolean {
  if (import.meta.env.DEV) return true;
  if (["localhost", "127.0.0.1"].includes(location.hostname)) return true;   // probando en el propio PC
  try { return localStorage.getItem("compendioAdmin") === "1"; } catch { return false; }
}

/* ---------- Opciones del menú ---------- */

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

interface Ranura { fuente: Fuente; pj: number; equipo: number }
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
let ultimaConfig: { cfg: ConfigPartida; fuentes: Fuente[]; nombres: string[]; entrenamiento: boolean } | null = null;

function ajustarEscala(): void {
  const lienzo = document.querySelector<HTMLCanvasElement>("#br-juego canvas");
  if (!lienzo) return;
  const k = Math.min(window.innerWidth / 640, window.innerHeight / 360);
  const entero = k >= 1 ? Math.floor(k) : k;
  lienzo.style.width = `${Math.round(640 * entero)}px`;
  lienzo.style.height = `${Math.round(360 * entero)}px`;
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

function pintarMenu(): void {
  capturarTeclado(false);
  raiz.dataset.pantalla = "menu";
  const mandos = mandosConectados();
  ui.innerHTML = "";
  const caja = document.createElement("div");
  caja.className = "br-menu";
  caja.innerHTML = `
    <header class="br-cabecera">
      <h1 class="br-titulo">BRAWL</h1>
      <p class="br-sub">Prueba de las fases 1 y 2 · figuras de prueba en lugar de personajes</p>
    </header>`;
  const ranuras = document.createElement("div");
  ranuras.className = "br-ranuras";
  estado.ranuras.forEach((r, i) => {
    const tarjeta = document.createElement("div");
    tarjeta.className = `br-ranura ${r.fuente === "nadie" ? "is-vacia" : ""}`;
    tarjeta.style.setProperty("--color", COLORES_CSS[i]);
    tarjeta.innerHTML = `<div class="br-ranura-n">J${i + 1}</div>`;
    tarjeta.append(selector("Control", () => NOMBRE_FUENTE[r.fuente] + (r.fuente.startsWith("mando") && !mandos.includes(Number(r.fuente.slice(-1))) ? " (sin conectar)" : ""), (p) => { r.fuente = FUENTES[ciclo(FUENTES.indexOf(r.fuente), FUENTES.length, p)]; }));
    if (r.fuente !== "nadie") {
      tarjeta.append(selector("Luchador", () => corto(PERSONAJES[r.pj].nombre), (p) => { r.pj = ciclo(r.pj, PERSONAJES.length, p); }));
      if (estado.equipos) tarjeta.append(selector("Equipo", () => EQUIPOS[r.equipo], (p) => { r.equipo = ciclo(r.equipo, EQUIPOS.length, p); }));
    }
    ranuras.append(tarjeta);
  });
  caja.append(ranuras);
  const opciones = document.createElement("div");
  opciones.className = "br-opciones";
  opciones.append(
    selector("Escenario", () => ESCENARIOS_PRUEBA[estado.escenario].nombre, (p) => { estado.escenario = ciclo(estado.escenario, ESCENARIOS_PRUEBA.length, p); }),
    selector("Reglas", () => REGLAS[estado.reglas].texto, (p) => { estado.reglas = ciclo(estado.reglas, REGLAS.length, p); }),
    selector("Equipos", () => (estado.equipos ? "Sí" : "No"), () => { estado.equipos = !estado.equipos; }),
    selector("Fuego amigo", () => (estado.fuegoAmigo ? "Sí" : "No"), () => { estado.fuegoAmigo = !estado.fuegoAmigo; }),
    selector("Cajas visibles", () => (estado.cajas ? "Sí" : "No"), () => { estado.cajas = !estado.cajas; }),
  );
  caja.append(opciones);
  const activos = estado.ranuras.filter((r) => r.fuente !== "nadie");
  const libre = REGLAS[estado.reglas].id === "libre";
  const aviso = document.createElement("p");
  aviso.className = "br-aviso";
  const equiposDistintos = new Set(activos.map((r, i) => (estado.equipos ? r.equipo : i))).size;
  const puede = activos.length >= 1 && (libre || (activos.length >= 2 && equiposDistintos >= 2));
  aviso.textContent = puede ? "" : activos.length < 2 && !libre ? "Hacen falta al menos dos luchadores (o elige Entrenamiento)." : "Los equipos tienen que ser al menos dos.";
  const empezar = boton("Empezar", "br-principal");
  empezar.disabled = !puede;
  empezar.onclick = () => { void empezarPartida(); };
  caja.append(aviso, empezar);
  caja.insertAdjacentHTML("beforeend", `
    <details class="br-teclas">
      <summary>Controles</summary>
      <table>
        <tr><th></th><th>Teclado izquierda</th><th>Teclado derecha</th><th>Mando</th></tr>
        <tr><td>Mover</td><td>W A S D</td><td>Flechas</td><td>Stick izquierdo o cruceta</td></tr>
        <tr><td>Ligero</td><td>U</td><td>4 del numérico</td><td>X</td></tr>
        <tr><td>Medio</td><td>I</td><td>5</td><td>Y</td></tr>
        <tr><td>Fuerte</td><td>O</td><td>6</td><td>RB o stick derecho</td></tr>
        <tr><td>Especial</td><td>J</td><td>1</td><td>B</td></tr>
        <tr><td>Agarre</td><td>K</td><td>2</td><td>LB</td></tr>
        <tr><td>Bloqueo</td><td>L</td><td>3</td><td>LT o RT</td></tr>
        <tr><td>Salto</td><td>Espacio</td><td>0</td><td>A</td></tr>
      </table>
      <p>Especial + Fuerte: especial potenciado (1 segmento). Especial + Fuerte + Medio: definitiva (3 segmentos). Ligero + Medio tras acertar o ser bloqueado: cancelación (1 segmento). Bloqueo mantenido: guardia; sus primeros ticks son el bloqueo perfecto.
      Esc o Start: pausa. F2: cajas de golpe. F3: estados.</p>
    </details>`);
  ui.append(caja);
}

async function empezarPartida(revancha = false): Promise<void> {
  if (!revancha || !ultimaConfig) {
    const regla = REGLAS[estado.reglas];
    const activos = estado.ranuras.map((r, i) => ({ r, i })).filter(({ r }) => r.fuente !== "nadie");
    const esc: DefEscenario = ESCENARIOS_PRUEBA[estado.escenario];
    const jugadores = activos.map(({ r, i }) => ({ pj: PERSONAJES[r.pj] as DefPersonaje, equipo: estado.equipos ? r.equipo : i }));
    ultimaConfig = {
      cfg: { escenario: esc, jugadores, vidas: regla.vidas, tiempo: regla.tiempo, fuegoAmigo: estado.fuegoAmigo, semilla: Date.now() & 0xffff },
      fuentes: activos.map(({ r }) => r.fuente),
      nombres: activos.map(({ r }) => corto(PERSONAJES[r.pj].nombre)),
      entrenamiento: regla.id === "libre",
    };
  }
  await crearJuego();
  const c = ultimaConfig!;
  ui.innerHTML = "";
  raiz.dataset.pantalla = "pelea";
  capturarTeclado(true);
  const datos: DatosPelea = {
    partida: new Partida(c.cfg), fuentes: c.fuentes, nombres: c.nombres, entrenamiento: c.entrenamiento,
    alTerminar: (p) => pintarResultados(p),
    alPausar: () => pintarPausa(),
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
  pintarMenu();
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
  const seguir = boton("Seguir", "br-principal"), revancha = boton("Empezar de nuevo"), menu = boton("Volver al menú");
  seguir.onclick = reanudar;
  revancha.onclick = () => { void empezarPartida(true); };
  menu.onclick = salirAlMenu;
  caja.append(seguir, revancha, menu);
  ui.append(caja);
  seguir.focus();
}

function reanudar(): void {
  if (!escena) return;
  ui.innerHTML = "";
  raiz.dataset.pantalla = "pelea";
  capturarTeclado(true);
  escena.pausado = false;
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
(window as unknown as { brawl: unknown }).brawl = { escena: () => escena };

if (!permitido()) window.location.replace("../../minijuegos.html");
else pintarMenu();
