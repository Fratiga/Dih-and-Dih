/* Brawl, sistema de cuerpo: avisos para revisar a ojo. No imponen nada ni bloquean nada: señalan fotogramas
   donde puede haber una articulación rota o un movimiento rígido, y el visor los marca para mirarlos. */
import { poseEn, posesClave, resolver } from "./resolver.ts";
import type { Animacion, Aviso, Personaje, Resuelto, V } from "./tipos.ts";

const grados = (r: number) => (r * 180) / Math.PI;
function difAng(a: number, b: number): number {
  let d = grados(b - a);
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}

/* Avisos de anatomía de una pose ya resuelta */
export function avisosPose(per: Personaje, r: Resuelto, t: number): Aviso[] {
  const out: Aviso[] = [];
  const oy = per.lienzo.oy;
  for (const s of r.avisos) out.push({ t, tipo: "alcance", texto: s, grave: false });
  for (const lim of per.limites) {
    if (lim.tipo === "pliegue") {
      const a = r.h[lim.a], b = r.h[lim.b];
      const interior = 180 - Math.abs(difAng(a.ang, b.ang));
      if (interior < lim.min) out.push({ t, tipo: "pliegue", texto: `${lim.nombre} doblado a ${interior.toFixed(0)}° (mínimo natural ${lim.min}°)`, grave: interior < lim.min * 0.6 });
    } else if (lim.tipo === "lado") {
      const c = per.esqueleto.cadenas.find((x) => x.id === lim.cadena)!;
      const a = r.h[c.huesos[0]], b = r.h[c.huesos[1]];
      const d = difAng(a.ang, b.ang);
      if (Math.abs(d) > 8 && Math.sign(d) !== lim.lado) out.push({ t, tipo: "lado", texto: `${lim.nombre} dobla hacia el lado contrario`, grave: Math.abs(d) > 25 });
    } else if (lim.tipo === "giro") {
      const d = Math.abs(difAng(r.h[lim.a].ang, r.h[lim.b].ang));
      if (d > lim.max) out.push({ t, tipo: "giro", texto: `${lim.nombre} girado ${d.toFixed(0)}° (máximo natural ${lim.max}°)`, grave: d > lim.max * 1.4 });
    } else if (lim.tipo === "suelo") {
      const p = r.h[lim.hueso][lim.punto];
      const bajo = p[1] - oy - (lim.margen ?? 0.6);
      if (bajo > 0) out.push({ t, tipo: "suelo", texto: `${lim.nombre} se mete ${bajo.toFixed(1)} px en el suelo`, grave: bajo > 2 });
    }
  }
  for (const a of per.avisosPropios?.(r) ?? []) out.push({ t, ...a });
  // deformaciones fuertes: no son un error (pueden ser a propósito), solo se señalan
  for (const id in r.pose.huesos) {
    const ph = r.pose.huesos[id];
    if ((ph.l ?? 1) > 1.3 || (ph.l ?? 1) < 0.75) out.push({ t, tipo: "deformación", texto: `${id} estirado o encogido a ×${(ph.l ?? 1).toFixed(2)} (¿a propósito?)`, grave: false });
  }
  return out;
}

/* Cuánto cambia el cuerpo entre las poses clave. Si solo se mueven los brazos o el arma y el resto del cuerpo
   apenas cambia, avisa de posible rigidez; un golpe compacto a propósito puede ignorar el aviso. */
export interface Rango { nombre: string; valor: number; unidad: string }
export function rigidez(per: Personaje, an: Animacion): { rangos: Rango[]; aviso: string | null } {
  const ps = posesClave(per, an).map((p) => resolver(per, p));
  if (ps.length < 2) return { rangos: [], aviso: null };
  const ang = (id: string) => ps.map((r) => grados(r.h[id]?.ang ?? 0));
  const rango = (xs: number[]) => Math.max(...xs) - Math.min(...xs);
  const raizId = per.esqueleto.raiz;
  const tronco = per.esqueleto.huesos.filter((h) => !per.esqueleto.cadenas.some((c) => c.huesos.includes(h.id)) && h.padre !== null).map((h) => h.id);
  const raiz = ps.map((r) => r.h[raizId].o);
  const desp = Math.max(rango(raiz.map((p) => p[0])), rango(raiz.map((p) => p[1])));
  const caja = ps.map((r) => {
    const xs: number[] = [], ys: number[] = [];
    for (const id in r.h) { const b = r.h[id]; xs.push(b.o[0], b.f[0]); ys.push(b.o[1], b.f[1]); }
    return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)] as V;
  });
  const vistas = new Set<string>();
  for (const r of ps) for (const k in r.pose.vista) vistas.add(k);
  const rangos: Rango[] = [
    { nombre: "desplazamiento del cuerpo", valor: desp, unidad: "px" },
    ...tronco.map((id) => ({ nombre: `ángulo de ${id}`, valor: rango(ang(id)), unidad: "°" })),
    ...[...vistas].map((k) => ({ nombre: `giro de ${k}`, valor: rango(ps.map((r) => r.pose.vista[k] ?? 0)), unidad: "" })),
    { nombre: "ancho de la silueta", valor: rango(caja.map((c) => c[0])), unidad: "px" },
    { nombre: "alto de la silueta", valor: rango(caja.map((c) => c[1])), unidad: "px" },
  ];
  const troncoMax = Math.max(0, ...tronco.map((id) => rango(ang(id))));
  const vistaMax = Math.max(0, ...[...vistas].map((k) => rango(ps.map((r) => r.pose.vista[k] ?? 0))));
  const poco = desp < 3 && troncoMax < 10 && vistaMax < 0.3;
  return { rangos, aviso: poco ? "El tronco, la cadera y la cabeza casi no cambian entre las poses clave: revisa si el golpe se ve rígido (si es compacto a propósito, ignora este aviso)." : null };
}

/* Todos los avisos de una animación, fotograma a fotograma */
export function avisosAnimacion(per: Personaje, an: Animacion): Aviso[] {
  const out: Aviso[] = [];
  for (let t = 0; t < an.total; t++) out.push(...avisosPose(per, resolver(per, poseEn(per, an, t).pose), t));
  return out;
}
