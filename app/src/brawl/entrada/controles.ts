/* Brawl: teclado y mandos. Convierte lo que está pulsado en la Entrada de un tick (sim/tipos.ts).
   Siete botones para todos: Ligero, Medio, Fuerte, Especial, Agarre, Bloqueo y Salto.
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

interface Mapa { izq: string[]; der: string[]; arr: string[]; aba: string[]; lig: string[]; med: string[]; fue: string[]; esp: string[]; aga: string[]; blo: string[]; sal: string[] }
export const TECLAS: Record<"teclado1" | "teclado2", Mapa> = {
  teclado1: { izq: ["KeyA"], der: ["KeyD"], arr: ["KeyW"], aba: ["KeyS"], lig: ["KeyU"], med: ["KeyI"], fue: ["KeyO"], esp: ["KeyJ"], aga: ["KeyK"], blo: ["KeyL"], sal: ["Space"] },
  teclado2: { izq: ["ArrowLeft"], der: ["ArrowRight"], arr: ["ArrowUp"], aba: ["ArrowDown"], lig: ["Numpad4"], med: ["Numpad5"], fue: ["Numpad6"], esp: ["Numpad1"], aga: ["Numpad2"], blo: ["Numpad3"], sal: ["Numpad0"] },
};

const pulsadas = new Set<string>();
const TODAS = new Set(Object.values(TECLAS).flatMap((m) => Object.values(m).flat()));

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
  if (alguna(m.izq)) e |= B.IZQ;
  if (alguna(m.der)) e |= B.DER;
  if (alguna(m.arr)) e |= B.ARR;
  if (alguna(m.aba)) e |= B.ABA;
  if (alguna(m.lig)) e |= B.LIG;
  if (alguna(m.med)) e |= B.MED;
  if (alguna(m.fue)) e |= B.FUE;
  if (alguna(m.esp)) e |= B.ESP;
  if (alguna(m.aga)) e |= B.AGA;
  if (alguna(m.blo)) e |= B.BLO;
  if (alguna(m.sal)) e |= B.SAL;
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
  // mando estándar: A 0, B 1, X 2, Y 3, LB 4, RB 5, LT 6, RT 7
  if (bt(2)) e |= B.LIG;
  if (bt(3)) e |= B.MED;
  if (bt(5)) e |= B.FUE;
  if (bt(1)) e |= B.ESP;
  if (bt(4)) e |= B.AGA;
  if (bt(6) || bt(7)) e |= B.BLO;
  if (bt(0)) e |= B.SAL;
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
