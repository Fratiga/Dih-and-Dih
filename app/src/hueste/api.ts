/* La conversación con el servidor (docs/hueste.sql). Nada de aquí decide un resultado: el navegador pide y muestra.
   Con ?local las llamadas van al puente de pruebas (tools/hueste-local.mjs), que las ejecuta en la base de Docker. */
import type { Estado, Expedicion, Formacion } from "./tipos.ts";

export class ErrorHueste extends Error {
  constructor(public tipo: "red" | "servidor", mensaje: string, public codigo = "") {
    super(mensaje);
  }
}

declare global {
  interface Window {
    fichasCliente?: () => Promise<{ rpc: (f: string, a: object) => Promise<{ data: unknown; error: { message: string; hint?: string; code?: string } | null }> }>;
    fichasSesionActual?: () => Promise<{ user: { id: string } } | null>;
  }
}

export const LOCAL = new URLSearchParams(location.search).has("local");
const TIEMPO_MAX = 15000;

async function llamar<T>(fn: string, args: object = {}): Promise<T> {
  if (LOCAL) {
    let r: Response;
    try {
      r = await fetch(`/rpc/${fn}`, { method: "POST", body: JSON.stringify(args), headers: { "content-type": "application/json" } });
    } catch {
      throw new ErrorHueste("red", "No hay conexión con el puente local.");
    }
    const j = await r.json();
    if (!r.ok) throw new ErrorHueste("servidor", String(j.message || "Error"), j.hint || "");
    return j as T;
  }
  const crear = window.fichasCliente;
  if (!crear) throw new ErrorHueste("red", "No se pudo cargar la conexión.");
  let res: Awaited<ReturnType<Awaited<ReturnType<NonNullable<typeof crear>>>["rpc"]>>;
  try {
    const cliente = await crear();
    res = await Promise.race([
      cliente.rpc(fn, args),
      new Promise<never>((_, no) => setTimeout(() => no(new Error("timeout")), TIEMPO_MAX)),
    ]);
  } catch {
    throw new ErrorHueste("red", "El campamento tardó demasiado en responder.");
  }
  if (res.error) {
    const e = res.error;
    if (e.hint || e.code === "P0001") throw new ErrorHueste("servidor", String(e.message || "").replace(/^ERROR:\s*/, ""), e.hint || "");
    throw new ErrorHueste("red", e.message || "Sin conexión.");
  }
  return res.data as T;
}

export async function haySesion(): Promise<boolean> {
  if (LOCAL) return true;
  try { return !!(await window.fichasSesionActual?.()); } catch { return false; }
}

export const nuevoId = (): string =>
  crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g, () => ((Math.random() * 16) | 0).toString(16));

export const api = {
  estado: () => llamar<Estado>("hueste_estado"),
  cronica: (limite = 12) => llamar<unknown[]>("hueste_cronica", { p_limite: limite }),
  fabricar: (dado: string, ejemplares: string[]) => llamar<{ dado: string; nombre: string; puntos: number; cartas: number }>("hueste_fabricar", { p_dado: dado, p_ejemplares: ejemplares }),
  empezar: (cliente: string, zona: string, grado: number, dados: string[]) => llamar<Expedicion>("hueste_empezar", { p_cliente: cliente, p_zona: zona, p_grado: grado, p_dados: dados }),
  ir: (e: Expedicion, opcion: number) => llamar<Expedicion>("hueste_ir", { p_exp: e.id, p_paso: e.paso, p_opcion: opcion }),
  relanzar: (e: Expedicion, indices: number[]) => llamar<Expedicion>("hueste_relanzar", { p_exp: e.id, p_paso: e.paso, p_indices: indices }),
  combatir: (e: Expedicion, formacion: Formacion | null) => llamar<Expedicion>("hueste_combatir", { p_exp: e.id, p_paso: e.paso, p_formacion: formacion }),
  elegir: (e: Expedicion, opcion: number | null, objetivo: object | null) => llamar<Expedicion & { suceso?: string }>("hueste_elegir", { p_exp: e.id, p_paso: e.paso, p_opcion: opcion, p_objetivo: objetivo }),
  abandonar: (e: Expedicion) => llamar<Expedicion>("hueste_abandonar", { p_exp: e.id }),
};
