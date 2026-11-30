/* Brawl: aritmética determinista. La simulación no llama a Math.sin ni Math.cos en cada tick:
   usa esta tabla de enteros (×1024), calculada una vez y redondeada, para que el resultado sea
   el mismo en cualquier navegador. */
const COS: number[] = [];
const SIN: number[] = [];
for (let g = 0; g < 360; g++) {
  COS.push(Math.round(Math.cos((g * Math.PI) / 180) * 1024));
  SIN.push(Math.round(Math.sin((g * Math.PI) / 180) * 1024));
}

export const normGrados = (g: number): number => ((Math.round(g) % 360) + 360) % 360;
export const cos1024 = (g: number): number => COS[normGrados(g)];
export const sin1024 = (g: number): number => SIN[normGrados(g)];

/* Vector de una de las 8 direcciones del mando (eje y hacia arriba), con módulo 1024. */
export function direccion(x: number, y: number): [number, number] {
  if (x === 0 && y === 0) return [0, 0];
  if (x === 0) return [0, 1024 * Math.sign(y)];
  if (y === 0) return [1024 * Math.sign(x), 0];
  return [724 * Math.sign(x), 724 * Math.sign(y)];
}

export const limitar = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);

/* Acerca v a objetivo en pasos de como mucho paso (todo enteros). */
export function acercar(v: number, objetivo: number, paso: number): number {
  if (v < objetivo) return Math.min(objetivo, v + paso);
  if (v > objetivo) return Math.max(objetivo, v - paso);
  return v;
}

/* Generador con semilla (mulberry32), por si algún personaje necesita azar. Vive en el estado de la partida. */
export function siguienteAzar(estado: { semilla: number }): number {
  let t = (estado.semilla = (estado.semilla + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
