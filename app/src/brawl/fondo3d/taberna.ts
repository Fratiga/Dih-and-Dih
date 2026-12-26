/* Brawl, escenario «La Taberna del Gigante» (Brawl, 2 a 4). Cronología, capítulo I: un salón que
   huele a cerveza rancia y madera húmeda, risas en una mesa, una partida de dados en otra y el
   tabernero limpiando jarras que ya están limpias. La última noche tranquila de Kigan antes del
   dragón. Sin la jaula ni Las Comadrejas: lo que traían cambia según el Side.
   - Plano de la pelea, en corte como una maqueta abierta: el suelo de tablones (plataforma principal)
     con la bodega debajo, dos galerías de madera del piso de arriba (plataformas laterales) y la
     lámpara de rueda colgada de una viga (plataforma alta).
   - Fondo: la pared con la barra, el botellero y la chimenea; mesas con clientes. La gente va en
     pixel art sobre planos que miran a la cámara, como el tabernero de la taberna del sitio
     (js/salas3d/texturas.js), del que sale este dibujo.
   - Fuera: la calle de Kigan de noche, tejados con ventanas encendidas y estrellas.
   Nada tapa a los luchadores: el lienzo 3D va entero por debajo del de Phaser. */
import * as THREE from "three";
import { ALTO, Malla, Particulas } from "./motor.ts";
import type { Contexto } from "./motor.ts";

const C = (h: number) => new THREE.Color(h);
function azar(semilla: number): () => number {
  let s = semilla >>> 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const MADERA = C(0x8a5a36), MADERA_OSC = C(0x5a3a22), MADERA_CLARA = C(0xa87448), PIEDRA = C(0x8a8076), REVOCO = C(0x9c8a6c);   // revoco ahumado: la pared no compite con los luchadores

export function construirTaberna(ctx: Contexto): void {
  const { escena, def } = ctx;
  const r = azar(1203);
  const Y = (y: number) => -y;
  const principal = def.plataformas.find((p) => p.tipo === "solida")!;
  const lados = def.plataformas.filter((p) => p.tipo !== "solida").sort((a, b) => a.y - b.y);
  const lampara = lados[0], galerias = lados.slice(1);
  const x0 = principal.x, x1 = principal.x + principal.w, suelo = Y(principal.y);
  const zp = -150;                                  // la pared del fondo
  const techo = suelo + 330;
  const xd = x1 + 84;                               // la pared llega más a la derecha: ahí está la barra

  /* ---------- noche fuera, luz cálida dentro ---------- */
  const NOCHE = 0x121624;
  escena.background = C(NOCHE);
  const niebla = new THREE.Fog(NOCHE, 1400, 9000);
  escena.fog = niebla;
  ctx.alzarCamara(20);
  escena.add(new THREE.HemisphereLight(0x9a7a5a, 0x2a1a12, 0.9));
  const luna = new THREE.DirectionalLight(0x8a9ac8, 0.5); luna.position.set(-800, 900, 600); escena.add(luna);
  const calido = new THREE.DirectionalLight(0xffc890, 0.85); calido.position.set(200, 300, 800); escena.add(calido);
  const lumbre = new THREE.PointLight(0xff9a50, 2.2, 900, 1.1); escena.add(lumbre);

  /* ---------- el salón en corte ---------- */
  const s = new Malla();
  // la bodega bajo el suelo, abierta por delante: muros de piedra y oscuridad
  s.usar("sillar").caja(x0, suelo - 260, zp - 20, x1, suelo - 20, zp, PIEDRA.clone().multiplyScalar(0.55));          // muro del fondo de la bodega
  s.caja(x0, suelo - 300, zp - 20, x0 + 22, suelo - 20, 40, PIEDRA, "a"); s.caja(x1 - 22, suelo - 300, zp - 20, x1, suelo - 20, 40, PIEDRA, "a");
  s.caja(x0, suelo - 320, zp - 20, x1, suelo - 260, 40, PIEDRA.clone().multiplyScalar(0.8), "a");                     // el suelo de la bodega
  s.caja(x0 - 30, suelo - 1400, zp - 40, x1 + 30, suelo - 320, 46, PIEDRA.clone().multiplyScalar(0.7), "a");          // los cimientos
  // el suelo de tablones (la plataforma), con sus vigas vistas en el corte
  s.usar("madera").caja(x0, suelo - 20, zp - 20, x1, suelo, 34, MADERA_CLARA, "b");
  s.caja(x1, suelo - 20, zp - 20, xd, suelo, zp + 110, MADERA_CLARA.clone().multiplyScalar(0.85), "b");   // tras la barra, solo al fondo
  for (let x = x0 + 30; x < x1 - 20; x += 60) s.caja(x, suelo - 34, zp - 20, x + 14, suelo - 20, 32, MADERA_OSC, "a");
  // la pared del fondo: zócalo de piedra, revoco y entramado de madera
  s.usar("sillar").caja(x0 - 40, suelo, zp - 20, xd, suelo + 40, zp, PIEDRA);
  s.usar("revoco").caja(x0 - 40, suelo + 40, zp - 20, xd, techo, zp, REVOCO);
  s.usar("madera");
  for (let x = x0 - 40; x <= xd; x += 116) s.caja(x - 7, suelo + 40, zp - 2, x + 7, techo, zp + 4, MADERA_OSC);
  s.caja(x0 - 40, suelo + 150, zp - 2, xd, suelo + 162, zp + 4, MADERA_OSC);
  // el techo: tablazón y vigas que cruzan hacia la cámara
  s.caja(x0 - 60, techo, zp - 20, xd + 20, techo + 30, 60, MADERA_OSC, "b");
  for (let x = x0 - 20; x <= x1 + 20; x += 100) s.caja(x - 9, techo - 22, zp, x + 9, techo, 60, MADERA, "b");
  // pilares en las esquinas del corte (detrás del borde, para que el suelo se lea entero)
  for (const x of [x0 + 4, x1 - 26]) s.caja(x, suelo, zp + 4, x + 22, techo, zp + 26, MADERA);
  ctx.agregar(s);

  /* ---------- las galerías del piso de arriba (plataformas laterales) ---------- */
  const g = new Malla().usar("madera");
  for (const p of galerias) {
    const y = Y(p.y), a = p.x, b = p.x + p.w;
    g.caja(a, y - 10, zp, b, y, 18, MADERA_CLARA);                                         // tablero
    g.caja(a, y - 18, 10, b, y - 10, 18, MADERA_OSC);                                      // viga delantera
    for (const x of [a + 6, b - 14]) g.caja(x, y - 60, zp + 4, x + 8, y - 10, zp + 12, MADERA_OSC).caja(x, y - 46, zp + 8, x + 8, y - 10, 14, MADERA_OSC, "f");   // ménsulas a la pared
    g.caja(a, y, zp + 2, b, y + 4, zp + 8, MADERA_OSC);                                    // pasamanos al fondo
    for (let x = a; x <= b - 4; x += 16) g.caja(x, y, zp + 2, x + 4, y + 30, zp + 8, MADERA);
    g.caja(a, y + 30, zp + 2, b, y + 35, zp + 8, MADERA_OSC);
  }
  ctx.agregar(g);

  /* ---------- la lámpara de rueda (plataforma alta), colgada con cadenas ---------- */
  const lam = new Malla().usar("madera");
  const yl = Y(lampara.y), cx = lampara.x + lampara.w / 2, rl = lampara.w / 2;
  lam.caja(lampara.x, yl - 10, -30, lampara.x + lampara.w, yl, 22, MADERA_OSC);               // el aro, visto de canto
  lam.caja(cx - 5, yl - 10, -30, cx + 5, yl, 22, MADERA_OSC);
  lam.usar("liso");
  for (const dx of [-rl + 6, rl - 10]) for (let y = yl; y < techo - 22; y += 10) lam.caja(cx + dx, y + 2, -6, cx + dx + 4, y + 8, -2, C(0x3a3a3e));   // cadenas
  ctx.agregar(lam);
  const velas: THREE.Vector3[] = [];
  for (let k = 0; k < 6; k++) velas.push(new THREE.Vector3(lampara.x + 8 + k * ((lampara.w - 16) / 5), yl + 10, -18));
  const cirios = new Malla().usar("liso");
  for (const v of velas) cirios.caja(v.x - 2, yl, v.z - 2, v.x + 2, yl + 10, v.z + 2, C(0xefe3c3));
  ctx.agregar(cirios);

  /* ---------- la barra, el botellero y la chimenea ---------- */
  const mb = new Malla();
  const bx0 = 552, bx1 = 636;                       // la barra, en el extremo derecho: fuera de la galería (que, más cerca de la cámara, tapa lo que tiene detrás)
  mb.usar("madera").caja(bx0, suelo, zp + 60, bx1, suelo + 40, zp + 92, MADERA);
  mb.caja(bx0 - 6, suelo + 40, zp + 56, bx1 + 6, suelo + 45, zp + 96, MADERA_CLARA);
  mb.caja(bx0 + 10, suelo + 60, zp + 2, bx1 - 10, suelo + 140, zp + 14, MADERA_OSC);           // botellero
  for (const y of [suelo + 86, suelo + 114]) mb.caja(bx0 + 10, y, zp + 2, bx1 - 10, y + 3, zp + 20, MADERA);
  mb.usar("liso");
  const vidrios = [0x3a6a3a, 0x6a2a2a, 0x8a6a2a, 0x2a3a6a];
  for (const y of [suelo + 89, suelo + 117]) for (let x = bx0 + 16; x < bx1 - 14; x += 9 + r() * 4) mb.caja(x, y, zp + 10, x + 5, y + 12 + r() * 6, zp + 15, C(vidrios[Math.floor(r() * 4)]));
  // barriles junto a la barra y en la bodega
  const barril = (x: number, y: number, z: number, rad: number, alto: number, tumbado = false) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, alto, 10), new THREE.MeshLambertMaterial({ map: ctx.tx.madera, color: 0xa07040 }));
    m.position.set(x, y, z); if (tumbado) m.rotation.x = Math.PI / 2; escena.add(m);
  };
  barril(bx0 - 24, suelo + 22, zp + 40, 16, 44); barril(bx0 - 52, suelo + 22, zp + 30, 16, 44);
  for (let k = 0; k < 7; k++) barril(x0 + 50 + k * 66, suelo - 285, zp + 30, 18, 46, true);
  // la chimenea, en la pared a la izquierda
  const chx = 150;
  mb.usar("sillar").caja(chx - 46, suelo, zp, chx + 46, suelo + 96, zp + 30, PIEDRA);
  mb.caja(chx - 30, suelo + 96, zp, chx + 30, techo, zp + 22, PIEDRA.clone().multiplyScalar(0.9));
  mb.usar("liso").caja(chx - 26, suelo + 6, zp + 30, chx + 26, suelo + 60, zp + 30.5, C(0x140a06), "t");
  mb.usar("madera").caja(chx - 54, suelo + 96, zp, chx + 54, suelo + 104, zp + 36, MADERA_OSC);
  // ventana a la derecha, con la noche fuera
  mb.usar("liso").caja(296, suelo + 70, zp + 0.5, 356, suelo + 140, zp + 1.5, C(0x24304a), "t");
  mb.usar("madera").caja(323, suelo + 70, zp + 1, 329, suelo + 140, zp + 3, MADERA_OSC).caja(296, suelo + 103, zp + 1, 356, suelo + 107, zp + 3, MADERA_OSC);
  // mesas y bancos detrás de la pelea
  const mesas = [[262, zp + 72], [392, zp + 78]] as const;
  mb.usar("madera");
  for (const [mx, mz] of mesas) {
    mb.caja(mx - 34, suelo + 26, mz - 16, mx + 34, suelo + 31, mz + 16, MADERA_CLARA);
    for (const [ox, oz] of [[-28, -10], [24, -10], [-28, 8], [24, 8]]) mb.caja(mx + ox, suelo, mz + oz, mx + ox + 4, suelo + 26, mz + oz + 3, MADERA_OSC);
    mb.caja(mx - 30, suelo + 14, mz - 34, mx + 30, suelo + 18, mz - 24, MADERA);
  }
  ctx.agregar(mb);

  /* ---------- la gente, en pixel art ---------- */
  const persona = (pintar: (g: CanvasRenderingContext2D, f: number) => void, x: number, y: number, z: number, alto: number, cambio: number, fase = 0, w = 32, h = 48) => {
    const cuadros = [0, 1].map((f) => ctx.lienzo(w, h, (gg) => pintar(gg, f)));
    const mats = cuadros.map((t) => new THREE.SpriteMaterial({ map: t, fog: true }));
    const sp = new THREE.Sprite(mats[0]); sp.center.set(0.5, 0); sp.position.set(x, y, z); sp.scale.set(alto * w / h, alto, 1); escena.add(sp);
    ctx.animar((t) => { sp.material = mats[Math.floor(t / cambio + fase) % 2]; });
  };
  // el tabernero secando una jarra: un semigigante calvo, con patillas, cejas y bigote pelirrojos, ojos azules,
  // media sonrisa, túnica de cuero sin mangas atada en el pecho, cinturón ancho y los brazos enormes al aire
  // (rasgos que dio el usuario el 26-dic-2026)
  persona((g, f) => {
    const px = (c: string, x: number, y: number, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    const PIEL = "#de9a68", PIEL_SOMBRA = "#b8744a", PIEL_LUZ = "#eeb284", PELO = "#e0701e", PELO_OSC = "#a84c14";   // tonos cálidos: el mapeo de tonos de la escena los apaga
    const CUERO = "#6a4a2e", CUERO_OSC = "#4e3420", CINTO = "#5a2e1e", HEBILLA = "#c9a14a";
    // cabeza calva, con la luz arriba y la sombra a un lado
    px(PIEL, 14, 4, 12, 16); px(PIEL, 13, 6, 14, 12); px(PIEL_LUZ, 16, 4, 6, 2); px(PIEL_SOMBRA, 25, 7, 2, 11);
    px(PIEL, 12, 11, 1, 3); px(PIEL, 27, 11, 1, 3);                                        // orejas
    // patillas pelirrojas que bajan hasta el bigote, y cejas gruesas
    px(PELO, 13, 8, 2, 10); px(PELO, 25, 8, 2, 10); px(PELO_OSC, 13, 14, 1, 4); px(PELO_OSC, 26, 14, 1, 4);
    px(PELO, 15, 9, 5, 2); px(PELO, 21, 9, 5, 2); px(PELO_OSC, 15, 10, 5, 1); px(PELO_OSC, 21, 10, 5, 1);
    // ojos azules
    px("#f4f0e8", 16, 11, 3, 2); px("#f4f0e8", 21, 11, 3, 2); px("#4a88c8", 17, 11, 2, 2); px("#4a88c8", 22, 11, 2, 2); px("#1c1422", 18, 12); px("#1c1422", 23, 12);
    // nariz y el bigote grande que cae por los lados
    px(PIEL_SOMBRA, 19, 12, 2, 3); px(PIEL_SOMBRA, 21, 14);
    px(PELO, 15, 15, 10, 2); px(PELO, 14, 16, 2, 3); px(PELO, 24, 16, 2, 3); px(PELO_OSC, 15, 16, 10, 1);
    // media sonrisa bajo el bigote, la mandíbula ancha
    px("#7a3a2a", 18, 18, 4, 1); px("#7a3a2a", 22, 17);
    px(PIEL_SOMBRA, 14, 19, 12, 1);
    // cuello grueso
    px(PIEL, 16, 20, 8, 3); px(PIEL_SOMBRA, 22, 20, 2, 3);
    // hombros y brazos enormes al aire
    px(PIEL, 5, 22, 7, 6); px(PIEL, 28, 22, 7, 6); px(PIEL_SOMBRA, 5, 26, 7, 2); px(PIEL_SOMBRA, 33, 22, 2, 6);
    px(PIEL, 3, 27, 7, 12); px(PIEL_SOMBRA, 3, 34, 2, 5);                                   // brazo izquierdo, colgando con el trapo
    px(PIEL, 3, 38, 7, 4); px("#e9dcc0", 2, 40, 8, 4); px("#cdbf9f", 2, 43, 8, 1);
    const sube = f * 3;                                                                         // brazo derecho, secando la jarra
    px(PIEL, 30, 27, 7, 6); px(PIEL, 31, 28 - sube, 6, 6 + sube); px(PIEL_SOMBRA, 35, 28 - sube, 2, 6 + sube);
    px(HEBILLA, 31, 24 - sube, 7, 7); px("#fff1b0", 31, 23 - sube, 7, 2); px("#a8822e", 37, 25 - sube, 1, 5);   // la jarra con espuma
    // túnica de cuero sin mangas, atada en el pecho con cordones
    px(CUERO, 11, 22, 18, 24); px(CUERO_OSC, 11, 22, 2, 24); px(CUERO_OSC, 27, 22, 2, 24);
    px(PIEL, 18, 22, 4, 6); px(PIEL_SOMBRA, 18, 27, 4, 1);                                     // el escote
    for (let y = 23; y < 31; y += 2) { px("#c9a070", 17, y, 1, 1); px("#c9a070", 22, y, 1, 1); px("#c9a070", 18, y + 1, 4, 1); }
    for (let x = 12; x < 28; x += 3) px("#3a2416", x, 45, 1, 1);                               // puntadas del bajo
    // cinturón ancho con una hebilla lisa
    px(CINTO, 11, 37, 18, 4); px(HEBILLA, 18, 36, 5, 6); px(CINTO, 19, 37, 3, 4);
  }, 598, suelo, zp + 34, 100, 1.1, 0, 40, 56);
  // clientes: dos riendo en una mesa y dos con los dados en la otra
  const cliente = (ropa: string, piel: string, pelo: string, risa: boolean) => (g: CanvasRenderingContext2D, f: number) => {
    const dy = risa ? f : 0;
    g.fillStyle = ropa; g.fillRect(9, 22 + dy, 14, 18);
    g.fillStyle = piel; g.fillRect(11, 10 + dy, 10, 11);
    g.fillStyle = pelo; g.fillRect(10, 8 + dy, 12, 4); g.fillRect(10, 12 + dy, 2, 3);
    g.fillStyle = "#1c1422"; g.fillRect(13, 14 + dy, 2, 1); g.fillRect(18, 14 + dy, 2, 1);
    if (risa) { g.fillStyle = "#5a2a2a"; g.fillRect(14, 18 + dy, 4, 1 + f); }
    g.fillStyle = ropa; g.fillRect(5, 24 + dy, 4, 8); g.fillRect(23, 24 + dy - (risa ? 0 : f * 2), 4, 8);
    g.fillStyle = piel; g.fillRect(5, 31 + dy, 4, 2); g.fillRect(23, 31 + dy - (risa ? 0 : f * 2), 4, 2);
  };
  persona(cliente("#4a5a3a", "#d8a878", "#2a1a12", true), mesas[0][0] - 26, suelo + 4, mesas[0][1] - 24, 58, 0.35, 0);
  persona(cliente("#6a3a3a", "#c89868", "#8a6a3a", true), mesas[0][0] + 24, suelo + 4, mesas[0][1] - 24, 56, 0.35, 1);
  persona(cliente("#3a4a6a", "#e0b890", "#3a2a1a", false), mesas[1][0] - 26, suelo + 4, mesas[1][1] - 24, 58, 0.5, 0);
  persona(cliente("#5a4a3a", "#b88858", "#1a1a1a", false), mesas[1][0] + 22, suelo + 4, mesas[1][1] - 24, 56, 0.5, 1);
  // jarras en las mesas y los dados
  const objs = new Malla().usar("liso");
  for (const [mx, mz] of mesas) for (const ox of [-18, 6, 20]) objs.caja(mx + ox, suelo + 31, mz - 4, mx + ox + 5, suelo + 39, mz + 1, C(0xc9a14a));
  ctx.agregar(objs);
  const dados = [0, 1].map((k) => { const d = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4), new THREE.MeshLambertMaterial({ color: 0xf0e8d8 })); d.position.set(mesas[1][0] - 4 + k * 8, suelo + 33, mesas[1][1] + 6); escena.add(d); return d; });
  ctx.animar((t) => {   // cada tanto, alguien tira los dados
    const v = (t % 6) / 6;
    dados.forEach((d, k) => { const salto = v < 0.12 ? Math.sin((v / 0.12) * Math.PI) * 14 : 0; d.position.y = suelo + 33 + salto; d.rotation.set(t * 9 * (v < 0.12 ? 1 : 0) + k, t * 7 * (v < 0.12 ? 1 : 0), 0); });
  });

  /* ---------- fuego de la chimenea y velas: partículas ---------- */
  {
    const tira = ctx.lienzo(96, 24, (gg) => {
      for (let f = 0; f < 4; f++) {
        const rr = azar(90 + f);
        for (const [col, k] of [["#7a1c10", 1], ["#d8461c", 0.78], ["#f5a030", 0.52], ["#ffe6a0", 0.26]] as [string, number][]) {
          gg.fillStyle = col;
          for (let y = 0; y < 24; y++) { const an = Math.round((1 - y / 24) * 12 * k * (0.75 + rr() * 0.5)), sx = Math.round(Math.sin(y * 0.7 + f * 1.7) * 1.5 * (y / 24)); if (an > 0) gg.fillRect(f * 24 + 12 - Math.floor(an / 2) + sx, 23 - y, an, 1); }
        }
      }
    });
    const llamas = [{ p: new THREE.Vector3(chx - 10, suelo + 6, zp + 34), tam: 40 }, { p: new THREE.Vector3(chx + 10, suelo + 6, zp + 34), tam: 34 }, ...velas.map((p) => ({ p, tam: 10 }))];   // delante del hueco de la chimenea
    const fuego = new Particulas(llamas.length, tira, 4, { niebla, altoPx: ALTO * ctx.calidad });
    const fases = llamas.map(() => Math.floor(r() * 4));
    llamas.forEach((l, i) => { fuego.pos[i * 3] = l.p.x; fuego.pos[i * 3 + 1] = l.p.y + l.tam / 2; fuego.pos[i * 3 + 2] = l.p.z; fuego.tam[i] = l.tam; fuego.alfa[i] = 1; });
    fuego.actualizar(); escena.add(fuego.puntos);
    lumbre.position.set(chx, suelo + 40, zp + 120);
    ctx.animar((t) => {
      const f = Math.floor(t * 10);
      for (let i = 0; i < llamas.length; i++) fuego.cuadro[i] = (f + fases[i]) % 4;
      (fuego.puntos.geometry.attributes.cuadro as THREE.BufferAttribute).needsUpdate = true;
      lumbre.intensity = 2.0 + Math.sin(t * 11) * 0.25 + Math.sin(t * 17.3) * 0.15;
    });
  }

  /* ---------- fuera: la calle de Kigan de noche ---------- */
  {
    const calle = new Malla();
    const cota = suelo - 330;
    calle.usar("empedrado").quad([-4000, cota, 400], [4600, cota, 400], [4600, cota, -3000], [-4000, cota, -3000], C(0x4a4a52));
    for (let k = 0; k < 40; k++) {
      const lado = k % 2 ? 1 : -1, z = -400 - Math.floor(k / 2) * 140 - r() * 60;
      const x = lado < 0 ? x0 - 260 - r() * 1500 : x1 + 260 + r() * 1500;
      const w = 120 + r() * 120, d = 100 + r() * 60, h = 200 + r() * 260;
      calle.usar("pared").caja(x - w / 2, cota, z - d, x + w / 2, cota + h, z, C(0x9a8e7a), "b");
      const yt = cota + h, cima = yt + w * 0.45;
      calle.usar("teja").quad([x - w / 2, yt, z], [x + w / 2, yt, z], [x + w / 2, cima, z - d / 2], [x - w / 2, cima, z - d / 2], C(0x6a3a2e));
    }
    ctx.agregar(calle);
    // estrellas
    const pos: number[] = [];
    for (let i = 0; i < 140; i++) pos.push(-6000 + r() * 13000, 900 + r() * 5000, -8000);
    const ge = new THREE.BufferGeometry(); ge.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    escena.add(new THREE.Points(ge, new THREE.PointsMaterial({ color: 0xd8dcf0, size: 1, sizeAttenuation: false, fog: false })));
  }
}
