/* Brawl: comprobación de anatomía de Torvrena. Recorre fotograma a fotograma todos los estados y golpes (con la
   misma luchadora de un fotograma al siguiente, como en el juego, así cuentan los fundidos, la guardia tras golpear
   y la subida del hacha al hombro) y avisa de todo lo que un cuerpo no puede hacer.
   Uso: node tests/brawl-anatomia.ts [golpe]   (sale con error si hay fallos) */
import { articulaciones, pose, OX, OY } from "../src/brawl/arte/torvrena.ts";
import { TORVRENA } from "../src/brawl/datos/personajes/torvrena.ts";
import { AGARRE_COMUN } from "../src/brawl/sim/agarres.ts";
import { completarAereos } from "../src/brawl/sim/aereos.ts";
import type { Golpe, IdGolpe, Luchador } from "../src/brawl/sim/tipos.ts";
import { U } from "../src/brawl/sim/cfg.ts";

type V = [number, number];
const dist = (a: V, b: V) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const ang = (a: V, b: V) => Math.atan2(b[1] - a[1], b[0] - a[0]);
/* ángulo interior del codo o la rodilla, en grados (180 = recto) */
function angulo(a: V, b: V, c: V): number {
  const v1: V = [a[0] - b[0], a[1] - b[1]], v2: V = [c[0] - b[0], c[1] - b[1]];
  const k = (v1[0] * v2[0] + v1[1] * v2[1]) / ((Math.hypot(...v1) * Math.hypot(...v2)) || 1);
  return (Math.acos(Math.max(-1, Math.min(1, k))) * 180) / Math.PI;
}
/* distancia de un punto a un segmento */
function aSegmento(p: V, a: V, b: V): number {
  const vx = b[0] - a[0], vy = b[1] - a[1], l2 = vx * vx + vy * vy || 1;
  const k = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / l2));
  return Math.hypot(p[0] - (a[0] + vx * k), p[1] - (a[1] + vy * k));
}

const golpes: Partial<Record<IdGolpe, Golpe>> = { ...AGARRE_COMUN, ...TORVRENA.golpes };
completarAereos(golpes);
const soloEste = process.argv[2];

interface Fallo { anim: string; t: number; regla: string; detalle: string }
const fallos: Fallo[] = [];
const revisados = { anims: 0, fotos: 0 };

function revisar(anim: string, t: number, l: Luchador, g: Golpe | null, tick: number, enSuelo: boolean): void {
  const P = pose(l, g, tick);
  const A = articulaciones(P);
  revisados.fotos++;
  const mal = (regla: string, detalle: string) => fallos.push({ anim, t, regla, detalle });
  const e = P.estira;
  // largos de brazos y piernas
  const ls: [string, number, number][] = [
    ["brazo delantero", dist(A.hD, A.cD), 10 * e], ["antebrazo delantero", dist(A.cD, A.mD), 10 * e],
    ["brazo trasero", dist(A.hT, A.cT), 10], ["antebrazo trasero", dist(A.cT, A.mT), 10],
    ["muslo delantero", dist(A.caderaD, A.rD), 13], ["pierna delantera", dist(A.rD, A.aD), 12],
    ["muslo trasero", dist(A.caderaT, A.rT), 13], ["pierna trasera", dist(A.rT, A.aT), 12],
  ];
  for (const [n, d, ok] of ls) if (d < ok * 0.85 || d > ok * 1.15) mal("largo", `${n} mide ${d.toFixed(1)} (debería ${ok.toFixed(1)})`);
  // codos y rodillas: ni plegados del todo
  const codoD = angulo(A.hD, A.cD, A.mD), codoT = angulo(A.hT, A.cT, A.mT);
  if (codoD < 30) mal("codo plegado", `codo delantero a ${codoD.toFixed(0)}°`);
  if (codoT < 30) mal("codo plegado", `codo trasero a ${codoT.toFixed(0)}°`);
  // rodillas hacia delante (en el sistema de la cadera hacia los pies, la rodilla no puede quedar detrás)
  for (const [n, c, r, a] of [["delantera", A.caderaD, A.rD, A.aD], ["trasera", A.caderaT, A.rT, A.aT]] as [string, V, V, V][]) {
    const vx = a[0] - c[0], vy = a[1] - c[1], cruz = vx * (r[1] - c[1]) - vy * (r[0] - c[0]);
    // cruz > 0 con la pierna hacia abajo significa rodilla hacia atrás
    if (cruz > 6 && Math.hypot(vx, vy) < 24) mal("rodilla al revés", `rodilla ${n} dobla hacia atrás`);
  }
  // el brazo delantero no atraviesa el pecho: el codo no puede irse por detrás del hombro hacia dentro del cuerpo
  const [nx, ny] = A.normal;
  const nHombro = (A.hD[0] - A.S[0]) * nx + (A.hD[1] - A.S[1]) * ny, nCodo = (A.cD[0] - A.S[0]) * nx + (A.cD[1] - A.S[1]) * ny;
  // solo es un fallo si el codo queda detrás Y el antebrazo vuelve hacia delante cruzando el pecho
  // (un brazo que cuelga relajado con el codo algo atrás es natural)
  const nMano = (A.mD[0] - A.S[0]) * nx + (A.mD[1] - A.S[1]) * ny;
  const bajaCodo = A.cD[1] > A.hD[1] - 2;
  // el fallo de verdad: codo atrás y abajo, y el antebrazo sube en diagonal hasta dejar la mano pegada al pecho o al cuello
  const manoAlPecho = dist(A.mD, A.S) < 12 && A.mD[1] < A.cD[1] - 4;
  if (bajaCodo && nCodo < nHombro - 6 - Math.max(0, -P.giro) * 8 && nMano > nCodo + 6 && manoAlPecho) mal("brazo clavado en el pecho", `codo ${(nHombro - nCodo).toFixed(0)} px detrás del hombro y la mano a ${dist(A.mD, A.S).toFixed(0)} px del cuello`);
  // cabeza: inclinación posible
  if (Math.abs(A.inclinaCabeza) > 0.95) mal("cuello", `cabeza inclinada ${(A.inclinaCabeza * 57.3).toFixed(0)}°`);
  // el antebrazo y la hachuela no cruzan la cara
  if (aSegmento(A.H, A.cD, A.mD) < 5.5 && !anim.startsWith("espera")) mal("brazo en la cara", `el antebrazo pasa a ${aSegmento(A.H, A.cD, A.mD).toFixed(1)} px de la cara`);
  if (P.hoja > 0) {
    const dx = Math.cos(P.hacha), dy = Math.sin(P.hacha), fin: V = [A.mD[0] + dx * 15, A.mD[1] + dy * 15];
    const hoja: V = [fin[0] - dy * 4.5 - dx * 2, fin[1] + dx * 4.5 - dy * 2];
    if (dist(hoja, A.H) < 7) mal("hacha en la cara", `la hoja pasa a ${dist(hoja, A.H).toFixed(1)} px de la cara`);
    const filo1: V = [fin[0] - dy * 9 + dx * 2, fin[1] + dx * 9 + dy * 2], filo2: V = [fin[0] - dy * 9 - dx * 8, fin[1] + dx * 9 - dy * 8];
    const bajo = Math.max(fin[1], filo1[1], filo2[1]) - OY;
    if (enSuelo && bajo > 2) mal("hacha bajo el suelo", `la hoja atraviesa el suelo ${bajo.toFixed(0)} px`);
  }
  // pies dentro del suelo
  if (enSuelo && Math.max(A.aD[1], A.aT[1]) > OY + 0.6) mal("pie bajo el suelo", `un pie baja ${(Math.max(A.aD[1], A.aT[1]) - OY).toFixed(1)} px`);
  void ang; void OX;
}

function falsa(p: Partial<Luchador> = {}): Luchador {
  return { estado: "quieto", x: 0, y: 0, vx: 0, vy: 0, ix: 0, iy: 0, suelo: 0, dir: 1, t: 0, golpe: null, golpeT: 0, carga: 0, pausa: 0, volteo: false, recursos: { arpones: 3, trampas: 2 }, ...p } as unknown as Luchador;
}

let tick = 1000;
function anim(nombre: string, pasos: number, prep: (l: Luchador, t: number) => void, enSuelo = true, g: Golpe | null = null, l = falsa()): Luchador {
  if (soloEste && !nombre.startsWith(soloEste)) return l;
  revisados.anims++;
  for (let t = 0; t <= pasos; t++) { prep(l, t); tick++; revisar(nombre, t, l, g, tick, enSuelo); }
  return l;
}

// estados
anim("quieto (y esperas)", 900, (l, t) => { l.estado = "quieto"; l.t = t; });
anim("caminar", 92, (l, t) => { l.estado = "caminar"; l.x = t * 1.7 * U; });
anim("correr", 128, (l, t) => { l.estado = "correr"; l.x = t * 3.6 * U; });
anim("aire", 60, (l, t) => { l.estado = "aire"; l.suelo = -1; l.vy = (t - 30) * 0.3 * U; }, false);
anim("presalto y aterrizaje", 14, (l, t) => { l.estado = t < 4 ? "presalto" : "aterrizaje"; l.t = t < 4 ? t : t - 4; });
for (const e of ["agachado", "guardia", "guardiaRota", "rodar", "tumbado", "agarrado", "agarrando"]) anim(e, 20, (l, t) => { l.estado = e as Luchador["estado"]; l.t = t; });
anim("aturdido", 24, (l, t) => { l.estado = "aturdido"; l.t = t; });
anim("aturdido despedida", 12, (l, t) => { l.estado = "aturdido"; l.t = t; l.volteo = true; }, false);
anim("indefenso", 12, (l, t) => { l.estado = "indefenso"; l.suelo = -1; l.t = t; }, false);

// golpes: el golpe entero y después 110 fotogramas quieta (guardia y subida del hacha al hombro)
for (const [id, g] of Object.entries(golpes) as [IdGolpe, Golpe][]) {
  if (!g) continue;
  const aereo = !!g.aereo || id.endsWith("_aire");
  const l = anim(id, g.total, (l, t) => { l.estado = "ataque"; l.golpe = id; l.golpeT = t; l.suelo = aereo ? -1 : 0; }, !aereo, g);
  if (!soloEste || id.startsWith(soloEste)) anim(`${id} (después)`, 110, (l2, t) => { l2.estado = "quieto"; l2.golpe = null; l2.suelo = 0; l2.t = t; }, true, null, l);
}

// informe agrupado por animación y regla
const grupos = new Map<string, Fallo[]>();
for (const f of fallos) { const k = `${f.anim} · ${f.regla}`; grupos.set(k, [...(grupos.get(k) ?? []), f]); }
for (const [k, fs] of grupos) console.log(`${k}: ${fs.length} fotogramas (t ${fs[0].t}${fs.length > 1 ? "…" + fs[fs.length - 1].t : ""}) · ${fs[0].detalle}`);
console.log(`${revisados.anims} animaciones, ${revisados.fotos} fotogramas, ${fallos.length} fallos en ${grupos.size} grupos`);
if (fallos.length) process.exit(1);
