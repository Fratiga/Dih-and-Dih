/* Brawl, sistema de cuerpo: de una pose a la posición de cada hueso, y de una animación a la pose de cada fotograma. */
import type { Animacion, Clave, DefCadena, HuesoResuelto, Paso, Personaje, Pose, PoseCadena, PoseParcial, Resuelto, V } from "./tipos.ts";

const RAD = Math.PI / 180;
const rec = (a: number) => (a * 180) / Math.PI;

/* Punto sobre un hueso: a lo largo (px de referencia, escalados por l) y de lado (escalados por g), con cizalla */
export function punto(h: HuesoResuelto, a: number, n: number): V {
  const al = a * h.l, nn = n * h.g + a * h.k;
  return [h.o[0] + h.dir[0] * al + h.nor[0] * nn, h.o[1] + h.dir[1] * al + h.nor[1] * nn];
}

function huesoDe(id: string, o: V, angRad: number, largo: number, l: number, g: number, k: number): HuesoResuelto {
  const dir: V = [Math.cos(angRad), Math.sin(angRad)];
  return { id, o, f: [o[0] + dir[0] * largo * l, o[1] + dir[1] * largo * l], ang: angRad, dir, nor: [-dir[1], dir[0]], largo, l, g, k };
}

/* Las dos soluciones de un miembro de dos huesos (ángulos del primero y del segundo) */
function dosHuesos(o: V, t: V, l1: number, l2: number, signo: number): [number, number, V, boolean] {
  const dx = t[0] - o[0], dy = t[1] - o[1];
  const d0 = Math.hypot(dx, dy);
  const llega = d0 <= l1 + l2 - 0.01 && d0 >= Math.abs(l1 - l2) + 0.01;
  const d = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(l1 + l2 - 0.01, d0)) || 0.01;
  const a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const base = Math.atan2(dy, dx);
  const a1 = base + signo * a;
  const codo: V = [o[0] + Math.cos(a1) * l1, o[1] + Math.sin(a1) * l1];
  const fin: V = [o[0] + Math.cos(base) * d, o[1] + Math.sin(base) * d];
  const a2 = Math.atan2(fin[1] - codo[1], fin[0] - codo[0]);
  return [a1, a2, codo, llega];
}

export function resolver(per: Personaje, P: Pose): Resuelto {
  const { esqueleto: E, lienzo: L } = per;
  const anclas = per.anclar ? per.anclar(P) : {};
  const h: Record<string, HuesoResuelto> = {};
  const avisos: string[] = [];
  const cadenaDe = new Map<string, DefCadena>();
  for (const c of E.cadenas) cadenaDe.set(c.huesos[0], c);
  const angIK = new Map<string, number>();
  for (const d of E.huesos) {
    const ph = P.huesos[d.id] ?? {};
    let o: V;
    if (!d.padre) o = [L.ox + P.raiz[0], L.oy + P.raiz[1]];
    else {
      const pa = h[d.padre];
      const en = anclas[d.id] ?? d.en ?? [pa.largo, 0];
      const de = ph.de ?? [0, 0];
      o = punto(pa, en[0] + de[0], en[1] + de[1]);
    }
    // cadena por cinemática inversa
    const cad = cadenaDe.get(d.id);
    const pc: PoseCadena | undefined = cad ? P.cadenas[cad.id] : undefined;
    if (cad && pc && (pc.punta || pc.dir !== undefined)) {
      const d2 = E.huesos.find((x) => x.id === cad.huesos[1])!;
      const l1 = d.largo * (ph.l ?? 1), l2 = d2.largo * (P.huesos[d2.id]?.l ?? 1);
      const t: V = pc.punta ? [L.ox + pc.punta[0], L.oy + pc.punta[1]]
        : [o[0] + Math.cos((pc.dir ?? 0) * RAD) * (pc.alc ?? 0.9) * (l1 + l2), o[1] + Math.sin((pc.dir ?? 0) * RAD) * (pc.alc ?? 0.9) * (l1 + l2)];
      let sol = dosHuesos(o, t, l1, l2, pc.polo ?? cad.polo);
      if (pc.codo !== undefined) {
        const otra = dosHuesos(o, t, l1, l2, -(pc.polo ?? cad.polo));
        const quiero: V = [o[0] + Math.cos(pc.codo * RAD) * l1, o[1] + Math.sin(pc.codo * RAD) * l1];
        const dist = (p: V) => Math.hypot(p[0] - quiero[0], p[1] - quiero[1]);
        if (dist(otra[2]) < dist(sol[2])) sol = otra;
      }
      if (!sol[3]) avisos.push(`${cad.id}: la punta pedida no está al alcance`);
      angIK.set(d.id, sol[0]); angIK.set(d2.id, sol[1]);
    }
    const ang = angIK.get(d.id) ?? (ph.a ?? d.ang) * RAD;
    h[d.id] = huesoDe(d.id, o, ang, d.largo, ph.l ?? 1, ph.g ?? 1, ph.k ?? 0);
  }
  // la silueta entera se estira o se aplasta desde los pies
  const [sx, sy] = P.escala;
  if (sx !== 1 || sy !== 1) {
    const esc = (p: V): V => [L.ox + (p[0] - L.ox) * sx, L.oy + (p[1] - L.oy) * sy];
    for (const id in h) {
      const b = h[id], o = esc(b.o), f = esc(b.f);
      const largo = Math.hypot(f[0] - o[0], f[1] - o[1]);
      const ang = largo > 0.001 ? Math.atan2(f[1] - o[1], f[0] - o[0]) : b.ang;
      const nb = huesoDe(id, o, ang, b.largo, b.largo > 0 ? largo / b.largo : b.l, b.g * Math.sqrt(sx * sy), b.k);
      h[id] = nb;
    }
  }
  return { pose: P, h, avisos };
}

/* ---------- Mezclar poses ---------- */

const mezclar = (a: number, b: number, k: number) => a + (b - a) * k;
const mezclarV = (a: V, b: V, k: number): V => [mezclar(a[0], b[0], k), mezclar(a[1], b[1], k)];
function mezclarAng(a: number, b: number, k: number): number {
  let d = b - a;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return a + d * k;
}

export function completar(base: Pose, p: PoseParcial): Pose {
  const huesos: Pose["huesos"] = { ...base.huesos };
  for (const id in p.huesos ?? {}) huesos[id] = { ...huesos[id], ...p.huesos![id] };
  const cadenas: Pose["cadenas"] = { ...base.cadenas };
  for (const id in p.cadenas ?? {}) {
    const n = p.cadenas![id];
    // una cadena nueva sustituye a la anterior si cambia de manera de colocarse; si no, se combina
    const viejo = cadenas[id] ?? {};
    const mismoModo = (!!n.punta === !!viejo.punta) && ((n.dir !== undefined) === (viejo.dir !== undefined));
    cadenas[id] = mismoModo ? { ...viejo, ...n } : { ...n };
  }
  return {
    raiz: p.raiz ?? base.raiz, escala: p.escala ?? base.escala,
    huesos, cadenas,
    vista: { ...base.vista, ...p.vista }, extra: { ...base.extra, ...p.extra }, z: { ...base.z, ...p.z },
  };
}

export function mezclarPoses(per: Personaje, A: Pose, B: Pose, k: number): Pose {
  if (k <= 0) return A;
  if (k >= 1) return B;
  const disc = new Set(per.discretos ?? []);
  const huesos: Pose["huesos"] = {};
  for (const d of per.esqueleto.huesos) {
    const a = A.huesos[d.id] ?? {}, b = B.huesos[d.id] ?? {};
    huesos[d.id] = {
      a: mezclarAng(a.a ?? d.ang, b.a ?? d.ang, k), l: mezclar(a.l ?? 1, b.l ?? 1, k), g: mezclar(a.g ?? 1, b.g ?? 1, k),
      k: mezclar(a.k ?? 0, b.k ?? 0, k), de: mezclarV(a.de ?? [0, 0], b.de ?? [0, 0], k),
    };
  }
  const cadenas: Pose["cadenas"] = {};
  let resA: Resuelto | null = null, resB: Resuelto | null = null;
  for (const c of per.esqueleto.cadenas) {
    const a = A.cadenas[c.id] ?? {}, b = B.cadenas[c.id] ?? {};
    const codo = a.codo !== undefined && b.codo !== undefined ? mezclarAng(a.codo, b.codo, k) : k < 0.5 ? a.codo : b.codo;
    const polo = k < 0.5 ? a.polo : b.polo;
    if (a.punta && b.punta) cadenas[c.id] = { punta: mezclarV(a.punta, b.punta, k), codo, polo };
    else if (a.dir !== undefined && b.dir !== undefined) cadenas[c.id] = { dir: mezclarAng(a.dir, b.dir, k), alc: mezclar(a.alc ?? 0.9, b.alc ?? 0.9, k), codo, polo };
    else {
      // modos distintos: se mezclan los ángulos ya resueltos de sus dos huesos
      resA ??= resolver(per, A); resB ??= resolver(per, B);
      for (const id of c.huesos) huesos[id] = { ...huesos[id], a: mezclarAng(rec(resA.h[id].ang), rec(resB.h[id].ang), k) };
      cadenas[c.id] = {};
    }
  }
  const vista: Record<string, number> = {};
  for (const id of new Set([...Object.keys(A.vista), ...Object.keys(B.vista)])) vista[id] = mezclar(A.vista[id] ?? 0, B.vista[id] ?? 0, k);
  const extra: Record<string, number> = {};
  for (const id of new Set([...Object.keys(A.extra), ...Object.keys(B.extra)])) {
    const a = A.extra[id] ?? 0, b = B.extra[id] ?? 0;
    extra[id] = disc.has(id) ? (k < 0.5 ? a : b) : id.startsWith("ang") ? mezclarAng(a, b, k) : mezclar(a, b, k);
  }
  return { raiz: mezclarV(A.raiz, B.raiz, k), escala: mezclarV(A.escala, B.escala, k), huesos, cadenas, vista, extra, z: k < 0.5 ? A.z : B.z };
}

/* ---------- Animaciones ---------- */

export function curva(p: Paso, u: number): number {
  switch (p) {
    case "corte": return 0;
    case "lineal": return u;
    case "suave": return u * u * (3 - 2 * u);
    case "entrada": return u * u;
    case "salida": return 1 - (1 - u) * (1 - u);
  }
}

/* Las poses completas de cada clave (cada una hereda lo que no cambia de la anterior) */
const cacheClaves = new WeakMap<Animacion, Pose[]>();
export function posesClave(per: Personaje, an: Animacion): Pose[] {
  let ps = cacheClaves.get(an);
  if (ps) return ps;
  ps = [];
  let prev = an.desde ? completar(per.reposo, an.desde) : per.reposo;
  for (const c of an.claves) { prev = completar(prev, c.pose); ps.push(prev); }
  cacheClaves.set(an, ps);
  return ps;
}

export interface Muestra { pose: Pose; clave: number; nota?: string; enClave: boolean }
/* Pose en el fotograma t (antes del 0, la de partida; después del último, la última clave sostenida) */
export function poseEn(per: Personaje, an: Animacion, t: number): Muestra {
  const ps = posesClave(per, an);
  const cs = an.claves;
  if (t < cs[0].t) return { pose: an.desde ? completar(per.reposo, an.desde) : per.reposo, clave: -1, enClave: false };
  let i = 0;
  while (i + 1 < cs.length && cs[i + 1].t <= t) i++;
  const c: Clave = cs[i];
  const sig = i + 1 < cs.length ? cs[i + 1] : null;
  const paso = c.paso ?? "corte";
  if (!sig || paso === "corte") return { pose: ps[i], clave: i, nota: c.nota, enClave: t === c.t };
  const cada = c.cada ?? 1;
  const tq = c.t + Math.floor((t - c.t) / cada) * cada;
  const u = (tq - c.t) / (sig.t - c.t);
  return { pose: mezclarPoses(per, ps[i], ps[i + 1], curva(paso, u)), clave: i, nota: c.nota, enClave: t === c.t };
}
