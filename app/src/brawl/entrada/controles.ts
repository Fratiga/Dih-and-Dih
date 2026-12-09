/* Brawl: teclado y mandos. Convierte lo que está pulsado en la Entrada de un tick (sim/tipos.ts).
   Siete botones para todos: Ligero, Medio, Fuerte, Agarre, Bloqueo, Salto y Burla, más Correr. No hay botón de Especial
   (9-dic-2026): los especiales son un movimiento de la dirección y un golpe (sim/movimientos.ts).
   Las teclas y los botones del mando se pueden cambiar desde el menú y se guardan en el navegador.
   Dos jugadores pueden compartir un teclado; los mandos usan la API Gamepad (hasta 4).
   En el mando, el stick derecho hace el golpe Fuerte en su dirección, como los «strongs» de Rivals. */
import { B } from "../sim/tipos.ts";
import type { Entrada } from "../sim/tipos.ts";

export type Fuente = "nadie" | "teclado1" | "teclado2" | "mando0" | "mando1" | "mando2" | "mando3" | "ia1" | "ia2" | "ia3" | "maniqui";

export const NOMBRE_FUENTE: Record<Fuente, string> = {
  nadie: "Vacío", teclado1: "Teclado izquierda", teclado2: "Teclado derecha",
  mando0: "Mando 1", mando1: "Mando 2", mando2: "Mando 3", mando3: "Mando 4",
  ia1: "CPU fácil", ia2: "CPU normal", ia3: "CPU difícil", maniqui: "Maniquí quieto",
};

/* Acciones que se pueden asignar. Las direcciones del mando son siempre el stick izquierdo y la cruceta. */
export type Accion = "izq" | "der" | "arr" | "aba" | "lig" | "med" | "fue" | "aga" | "blo" | "sal" | "bur" | "cor";
export const ACCIONES: { id: Accion; nombre: string; bit: number }[] = [
  { id: "izq", nombre: "Izquierda", bit: B.IZQ }, { id: "der", nombre: "Derecha", bit: B.DER },
  { id: "arr", nombre: "Arriba", bit: B.ARR }, { id: "aba", nombre: "Abajo", bit: B.ABA },
  { id: "lig", nombre: "Ligero", bit: B.LIG }, { id: "med", nombre: "Medio", bit: B.MED }, { id: "fue", nombre: "Fuerte", bit: B.FUE },
  { id: "aga", nombre: "Agarre", bit: B.AGA }, { id: "blo", nombre: "Bloqueo", bit: B.BLO },
  { id: "sal", nombre: "Salto", bit: B.SAL }, { id: "bur", nombre: "Burla", bit: B.BUR }, { id: "cor", nombre: "Correr", bit: B.COR },
];
type Mapa = Record<Accion, string[]>;
type Teclado = "teclado1" | "teclado2";
const DEFECTO_TECLAS: Record<Teclado, Mapa> = {
  teclado1: { izq: ["KeyA"], der: ["KeyD"], arr: ["KeyW"], aba: ["KeyS"], lig: ["KeyU"], med: ["KeyI"], fue: ["KeyO"], aga: ["KeyK"], blo: ["KeyL"], sal: ["Space"], bur: ["KeyJ"], cor: ["KeyQ"] },
  teclado2: { izq: ["ArrowLeft"], der: ["ArrowRight"], arr: ["ArrowUp"], aba: ["ArrowDown"], lig: ["Numpad4"], med: ["Numpad5"], fue: ["Numpad6"], aga: ["Numpad2"], blo: ["Numpad3"], sal: ["Numpad0"], bur: ["Numpad1"], cor: ["NumpadAdd"] },
};
// mando estándar: A 0, B 1, X 2, Y 3, LB 4, RB 5, LT 6, RT 7, L3 10. El Fuerte en B, el agarre en RB y la burla en
// LB, lejos de los botones de golpe (9-dic-2026)
const DEFECTO_MANDO: Partial<Record<Accion, number[]>> = { lig: [2], med: [3], fue: [1], aga: [5], blo: [6, 7], sal: [0], bur: [4], cor: [10] };

const copia = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
export let TECLAS: Record<Teclado, Mapa> = copia(DEFECTO_TECLAS);
export let MANDO: Partial<Record<Accion, number[]>> = copia(DEFECTO_MANDO);
try {
  const g = JSON.parse(localStorage.getItem("brawlTeclas3") || "null");
  if (g?.teclas) for (const t of ["teclado1", "teclado2"] as Teclado[]) TECLAS[t] = { ...TECLAS[t], ...g.teclas[t] };
  if (g?.mando) MANDO = { ...MANDO, ...g.mando };
} catch { /* sin guardado */ }

const pulsadas = new Set<string>();
let TODAS = new Set<string>();
const recalcular = () => { TODAS = new Set(Object.values(TECLAS).flatMap((m) => Object.values(m).flat())); };
recalcular();
function guardarTeclas(): void {
  recalcular();
  try { localStorage.setItem("brawlTeclas3", JSON.stringify({ teclas: TECLAS, mando: MANDO })); } catch { /* sin almacenamiento */ }
}

/* Cambiar una tecla: si ya la usaba otra acción del mismo teclado, esa se queda sin ella */
export function asignarTecla(t: Teclado, a: Accion, codigo: string): void {
  for (const k of Object.keys(TECLAS[t]) as Accion[]) TECLAS[t][k] = TECLAS[t][k].filter((c) => c !== codigo);
  TECLAS[t][a] = [codigo];
  guardarTeclas();
}
export function asignarBotonMando(a: Accion, n: number): void {
  for (const k of Object.keys(MANDO) as Accion[]) MANDO[k] = (MANDO[k] ?? []).filter((x) => x !== n);
  MANDO[a] = [n];
  guardarTeclas();
}
export function restablecerControles(): void {
  TECLAS = copia(DEFECTO_TECLAS); MANDO = copia(DEFECTO_MANDO);
  guardarTeclas();
}

const NOMBRES: Record<string, string> = {
  Space: "Espacio", ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑", ArrowDown: "↓", Enter: "Intro", NumpadEnter: "Intro num.",
  ShiftLeft: "Mayús izq.", ShiftRight: "Mayús der.", ControlLeft: "Ctrl izq.", ControlRight: "Ctrl der.", AltLeft: "Alt", AltRight: "Alt Gr",
  Tab: "Tab", Backspace: "Retroceso", NumpadAdd: "+ num.", NumpadSubtract: "- num.", NumpadMultiply: "* num.", NumpadDivide: "/ num.", NumpadDecimal: ". num.",
  Comma: ",", Period: ".", Semicolon: "Ñ", Slash: "-", IntlBackslash: "<",
};
export function nombreTecla(c: string): string {
  if (NOMBRES[c]) return NOMBRES[c];
  if (c.startsWith("Key")) return c.slice(3);
  if (c.startsWith("Digit")) return c.slice(5);
  if (c.startsWith("Numpad")) return c.slice(6) + " num.";
  return c;
}
const NOMBRES_MANDO = ["A", "B", "X", "Y", "LB", "RB", "LT", "RT", "Select", "Start", "L3", "R3", "↑", "↓", "←", "→"];
export const nombreBotonMando = (n: number): string => NOMBRES_MANDO[n] ?? `Botón ${n}`;

/* Espera al siguiente botón pulsado en cualquier mando (para asignarlo). Devuelve una función para cancelar. */
export function esperarBotonMando(alPulsar: (n: number) => void): () => void {
  let vivo = true;
  const antes = new Set<string>();
  const leerPulsados = () => {
    const out: string[] = [];
    for (const m of navigator.getGamepads ? navigator.getGamepads() : []) {
      if (!m || !m.connected) continue;
      m.buttons.forEach((b, n) => { if (b.pressed || b.value > 0.5) out.push(`${m.index}:${n}`); });
    }
    return out;
  };
  for (const k of leerPulsados()) antes.add(k);
  const mirar = () => {
    if (!vivo) return;
    const ahora = leerPulsados();
    const nuevo = ahora.find((k) => !antes.has(k));
    if (nuevo && Number(nuevo.split(":")[1]) !== 9) { vivo = false; alPulsar(Number(nuevo.split(":")[1])); return; }
    antes.clear(); for (const k of ahora) antes.add(k);
    requestAnimationFrame(mirar);
  };
  requestAnimationFrame(mirar);
  return () => { vivo = false; };
}

let capturando = false;
export function capturarTeclado(si: boolean): void { capturando = si; if (!si) pulsadas.clear(); }

window.addEventListener("keydown", (e) => {
  if (!capturando) return;
  if (TODAS.has(e.code)) { e.preventDefault(); pulsadas.add(e.code); }
});
window.addEventListener("keyup", (e) => { pulsadas.delete(e.code); });
window.addEventListener("blur", () => pulsadas.clear());

const alguna = (codigos: string[]) => codigos.some((c) => pulsadas.has(c));

function teclado(m: Mapa): Entrada {
  let e = 0;
  for (const a of ACCIONES) if (alguna(m[a.id] ?? [])) e |= a.bit;
  if ((e & B.IZQ) && (e & B.DER)) e &= ~(B.IZQ | B.DER);
  if ((e & B.ARR) && (e & B.ABA)) e &= ~(B.ARR | B.ABA);
  return e;
}

const ZONA = 0.5;
function mando(i: number): Entrada {
  const m = navigator.getGamepads ? navigator.getGamepads()[i] : null;
  if (!m || !m.connected) return 0;
  const bt = (n: number) => !!m.buttons[n] && (m.buttons[n].pressed || m.buttons[n].value > 0.5);
  const ax = (n: number) => m.axes[n] ?? 0;
  let e = 0;
  const x = ax(0), y = ax(1);
  if (x < -ZONA || bt(14)) e |= B.IZQ;
  if (x > ZONA || bt(15)) e |= B.DER;
  if (y < -ZONA || bt(12)) e |= B.ARR;
  if (y > ZONA || bt(13)) e |= B.ABA;
  for (const a of ACCIONES) if (["izq", "der", "arr", "aba"].indexOf(a.id) < 0 && (MANDO[a.id] ?? []).some(bt)) e |= a.bit;
  // stick derecho: golpe fuerte en esa dirección (manda sobre la del stick izquierdo en ese tick)
  const cx = ax(2), cy = ax(3);
  if (Math.abs(cx) > ZONA || Math.abs(cy) > ZONA) {
    e &= ~(B.IZQ | B.DER | B.ARR | B.ABA);
    if (Math.abs(cx) >= Math.abs(cy)) e |= cx < 0 ? B.IZQ : B.DER;
    else e |= cy < 0 ? B.ARR : B.ABA;
    e |= B.FUE;
  }
  return e;
}

export function leer(f: Fuente): Entrada {
  switch (f) {
    case "teclado1": return teclado(TECLAS.teclado1);
    case "teclado2": return teclado(TECLAS.teclado2);
    case "mando0": return mando(0);
    case "mando1": return mando(1);
    case "mando2": return mando(2);
    case "mando3": return mando(3);
    default: return 0;
  }
}

/* Mandos conectados ahora mismo (para el menú) */
export function mandosConectados(): number[] {
  const ms = navigator.getGamepads ? navigator.getGamepads() : [];
  const out: number[] = [];
  for (let i = 0; i < Math.min(4, ms.length); i++) if (ms[i] && ms[i]!.connected) out.push(i);
  return out;
}

/* Botón de pausa: Escape en el teclado, Start (9) en cualquier mando */
let startPrevio = false;
export function pausaPulsada(): boolean {
  if (pulsadas.has("Escape")) { pulsadas.delete("Escape"); return true; }
  const ms = navigator.getGamepads ? navigator.getGamepads() : [];
  let start = false;
  for (const m of ms) if (m && m.connected && m.buttons[9]?.pressed) start = true;
  const r = start && !startPrevio;
  startPrevio = start;
  return r;
}
window.addEventListener("keydown", (e) => { if (capturando && e.code === "Escape") pulsadas.add("Escape"); });
