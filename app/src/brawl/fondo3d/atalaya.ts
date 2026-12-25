/* Brawl, escenario «La atalaya de la balista» (Brawl, 2 a 4). Kigan, la noche del asedio del dragón
   (cronología, capítulo III, «La herida»): los protagonistas se abren paso hasta una atalaya del
   castillo donde queda una vieja balista de asedio y hieren al dragón por primera vez.
   - Plano de la pelea: la azotea de la atalaya (plataforma principal), dos andamios de madera en las
     esquinas (las plataformas laterales) y el torreón de la balista en el centro (la plataforma alta).
     Todo sale de las plataformas de la simulación: lo que se ve es lo que choca.
   - Fondo intermedio: el resto del castillo, más abajo, con tejados de pizarra y estandartes de
     Brurland (granate y oro).
   - Fondo lejano: Kigan ardiendo a los pies del castillo, el golfo a la derecha y las montañas
     nevadas de Brurland.
   - Ambiente: fuegos, columnas de humo, pavesas, antorchas y el dragón, que cruza el cielo a lo lejos
     cada cierto tiempo y escupe fuego sobre la ciudad.
   Nada de esto tapa a los luchadores: el lienzo 3D va entero por debajo del de Phaser. */
import * as THREE from "three";
import { Malla } from "./motor.ts";
import type { Contexto } from "./motor.ts";

const C = (h: number) => new THREE.Color(h);
function azar(semilla: number): () => number {
  let s = semilla >>> 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const PIEDRA = C(0x9a9184), PIEDRA_OSC = C(0x6f685f), MADERA = C(0x7a5434), MADERA_OSC = C(0x553a24);
const PIZARRA = C(0x4a5160), TEJA = C(0x8a4a36), GRANATE = "#7a1f2b", ORO = "#c8a24a";

export function construirAtalaya(ctx: Contexto): void {
  const { escena, def } = ctx;
  const r = azar(1847);

  /* ---------- cielo, niebla y luz ---------- */
  const humo = 0x2b1d20;
  escena.background = C(humo);
  escena.fog = new THREE.Fog(humo, 900, 12000);
  ctx.alzarCamara(110);   // se ve desde lo alto de la atalaya: la ciudad queda abajo
  {
    // bóveda: humo oscuro arriba, el resplandor del incendio en el horizonte
    const g = new THREE.SphereGeometry(40000, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.62);
    const col: number[] = [], p = g.attributes.position;
    const alto = C(0x10131d), medio = C(0x2a1b24), bajo = C(0x7a3a22);
    for (let i = 0; i < p.count; i++) {
      const h = p.getY(i) / 40000;                          // 1 arriba, ~0 en el horizonte
      const c = h > 0.35 ? alto.clone().lerp(medio, Math.max(0, (0.75 - h) / 0.4)) : medio.clone().lerp(bajo, Math.min(1, (0.35 - h) / 0.33));
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    const cielo = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
    cielo.position.set(320, -600, -2000); cielo.renderOrder = -1;
    escena.add(cielo);
    // estrellas que asoman entre el humo
    const pos: number[] = [];
    for (let i = 0; i < 160; i++) { const a = r() * Math.PI * 1.1 - Math.PI * 0.05, e = 0.22 + r() * 0.5; pos.push(320 + Math.cos(a) * 36000 * Math.cos(e) * 1.4, -600 + Math.sin(e) * 36000, -2000 - Math.sin(a) * 36000 * Math.cos(e)); }
    const ge = new THREE.BufferGeometry(); ge.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    escena.add(new THREE.Points(ge, new THREE.PointsMaterial({ color: 0xc8cde0, size: 1, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.55 })));
  }
  escena.add(new THREE.HemisphereLight(0x5a6890, 0x3a2216, 1.05));
  const luna = new THREE.DirectionalLight(0xaebfe6, 0.9); luna.position.set(-600, 900, 700); escena.add(luna);
  const brasa = new THREE.DirectionalLight(0xff8a44, 1.25); brasa.position.set(500, -500, -900); escena.add(brasa);   // el incendio, desde abajo y detrás
  const antorchas = new THREE.DirectionalLight(0xffb070, 0.55); antorchas.position.set(200, 200, 900); escena.add(antorchas);

  const Y = (y: number) => -y;   // de la simulación (y hacia abajo) a three (y hacia arriba)
  const principal = def.plataformas.find((p) => p.tipo === "solida")!;
  const lados = def.plataformas.filter((p) => p.tipo !== "solida").sort((a, b) => a.y - b.y);
  const alta = lados[0], laterales = lados.slice(1);

  /* ---------- la atalaya (plano de la pelea) ---------- */
  const at = new Malla();
  const x0 = principal.x, x1 = principal.x + principal.w, suelo = Y(principal.y);
  const zf = 30, zt = -64;                     // cara delantera y trasera de la azotea
  // cuerpo de la torre: baja hasta perderse en el humo
  at.usar("sillar").caja(x0, suelo - 1600, zt - 40, x1, suelo - 22, zf, PIEDRA, "a");
  // cornisa de matacanes bajo la azotea: una hilada que sobresale por delante con ménsulas
  at.caja(x0, suelo - 22, zt - 40, x1, suelo - 4, zf + 8, PIEDRA_OSC.clone().multiplyScalar(1.15), "a");
  for (let x = x0 + 10; x < x1 - 6; x += 22) at.caja(x, suelo - 38, zf, x + 8, suelo - 22, zf + 8, PIEDRA_OSC, "a");
  // aspilleras en la cara de la torre
  at.usar("liso");
  for (const fila of [-120, -260, -430]) for (let x = x0 + 60; x < x1 - 40; x += 110) at.caja(x, suelo + fila - 26, zf + 0.5, x + 5, suelo + fila, zf + 1.2, C(0x1a1210), "t");
  // suelo de la azotea
  at.usar("empedrado").caja(x0, suelo - 4, zt, x1, suelo, zf + 8, C(0xa89c8a), "b");
  // parapeto trasero con almenas (detrás de los luchadores)
  at.usar("sillar").caja(x0, suelo, zt, x1, suelo + 14, zt + 14, PIEDRA);
  for (let x = x0; x < x1 - 4; x += 36) at.caja(x, suelo + 14, zt, Math.min(x1, x + 22), suelo + 36, zt + 14, PIEDRA);
  ctx.agregar(at);

  /* ---------- andamios de madera en las esquinas (plataformas laterales) ---------- */
  const md = new Malla().usar("madera");
  for (const p of laterales) {
    const y = Y(p.y), a = p.x, b = p.x + p.w;
    md.caja(a, y - 6, -44, b, y, 22, MADERA);                                   // tablero
    md.caja(a - 2, y - 12, 14, b + 2, y - 6, 20, MADERA_OSC);                   // viga delantera
    for (const x of [a + 4, b - 12]) {
      md.caja(x, suelo, -42, x + 8, y - 6, -34, MADERA_OSC);                    // postes atrás, hasta la azotea
      md.caja(x, y - 40, -40, x + 8, y - 6, 16, MADERA_OSC.clone().multiplyScalar(0.9), "f");   // jabalcón
    }
    // barandilla trasera
    md.caja(a, y, -44, b, y + 3, -40, MADERA_OSC);
    for (let x = a; x <= b - 4; x += 28) md.caja(x, y, -44, x + 4, y + 22, -40, MADERA_OSC);
    md.caja(a, y + 22, -44, b, y + 26, -40, MADERA);
  }

  /* ---------- torreón de la balista (plataforma alta) ---------- */
  const tr = new Malla();
  {
    const y = Y(alta.y), a = alta.x, b = alta.x + alta.w;
    tr.usar("torre").caja(a + 10, suelo, -130, b - 10, y - 10, -44, PIEDRA);
    tr.usar("madera").caja(a, y - 8, -60, b, y, 24, MADERA);                   // tablero de la balista
    tr.caja(a - 2, y - 14, 16, b + 2, y - 8, 22, MADERA_OSC);
    for (const x of [a + 14, (a + b) / 2 - 4, b - 22]) tr.caja(x, y - 46, -44, x + 8, y - 8, 14, MADERA_OSC, "f");
  }
  ctx.agregar(tr);
  ctx.agregar(md);
  // la balista: una vieja balista de asedio sobre el torreón, apuntando al cielo
  {
    const y = Y(alta.y), cx = (alta.x + alta.x + alta.w) / 2;
    const bal = new THREE.Group(); bal.position.set(cx, y, -36); bal.scale.setScalar(0.72);
    const mb = new Malla().usar("madera");
    mb.caja(-30, 0, -10, 30, 10, 10, MADERA_OSC);                               // caballete
    mb.caja(-6, 10, -6, 6, 26, 6, MADERA_OSC);                                  // pivote
    ctx.agregar(mb, bal);
    const brazo = new THREE.Group(); brazo.position.set(0, 26, 0); brazo.rotation.z = 0.5; brazo.rotation.y = -0.35; bal.add(brazo);
    const mc = new Malla().usar("madera");
    mc.caja(-44, -4, -5, 40, 5, 5, MADERA);                                     // la caja de la saeta
    mc.caja(18, -3, -42, 26, 4, 42, MADERA_OSC);                                // los brazos del arco
    mc.usar("liso").caja(-40, 5, -1.5, 52, 8, 1.5, C(0x3a3430));                // la saeta, con punta
    mc.caja(52, 3, -3, 60, 10, 3, C(0x8c8c90));
    ctx.agregar(mc, brazo);
    const cuerda = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(22, 0, -42), new THREE.Vector3(-20, 2, 0), new THREE.Vector3(22, 0, 42)]);
    brazo.add(new THREE.Line(cuerda, new THREE.LineBasicMaterial({ color: 0xd8cdb4 })));
    escena.add(bal);
  }

  /* ---------- el castillo, más abajo y detrás ---------- */
  const ca = new Malla();
  const estandartes: THREE.Vector3[] = [];
  const torre = (cx: number, cz: number, rad: number, y0: number, y1: number, puntiaguda: boolean) => {
    ca.usar("torre").cilindro(cx, cz, rad, rad, y0, y1, 10, PIEDRA, !puntiaguda);
    if (puntiaguda) { ca.usar("pizarra").cilindro(cx, cz, rad + 6, 0, y1, y1 + rad * 2.3, 10, PIZARRA); estandartes.push(new THREE.Vector3(cx, y1 + rad * 2.3, cz)); }
    else for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; ca.usar("sillar").caja(cx + Math.cos(a) * rad - 8, y1, cz + Math.sin(a) * rad - 8, cx + Math.cos(a) * rad + 8, y1 + 22, cz + Math.sin(a) * rad + 8, PIEDRA); }
  };
  const lienzo = (ax: number, az: number, bx: number, bz: number, y0: number, y1: number) => {
    const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz * 22, nz = ux * 22;
    ca.usar("sillar").prisma([[ax - nx, az - nz], [bx - nx, bz - nz], [bx + nx, bz + nz], [ax + nx, az + nz]], y0, y1, PIEDRA_OSC);
    for (let s = 0; s < L - 20; s += 40) { const x = ax + ux * s, z = az + uz * s; ca.caja(x - 9, y1, z - 9, x + 9, y1 + 20, z + 9, PIEDRA_OSC); }
  };
  // el recinto del castillo, más abajo que la atalaya: murallas a la izquierda, el palacio a la derecha
  const piso = -760, adarve = -520;
  lienzo(-2600, -1500, -900, -1250, piso, adarve); lienzo(-900, -1250, -300, -2300, piso, adarve);
  lienzo(1300, -1700, 2600, -1500, piso, adarve); lienzo(2600, -1500, 3200, -2700, piso, adarve);
  torre(-900, -1250, 75, piso, -420, true); torre(-2600, -1500, 75, piso, -440, true); torre(-300, -2300, 80, piso, -400, true);
  torre(1300, -1700, 75, piso, -420, true); torre(2600, -1500, 80, piso, -400, true); torre(3200, -2700, 90, piso, -380, true);
  // el palacio
  const px0 = 1100, px1 = 2300, pz0 = -3300, pz1 = -2800, ptecho = -330;
  ca.usar("palacio").caja(px0, piso, pz0, px1, ptecho, pz1, C(0xb3a690));
  ca.usar("pizarra");
  ca.quad([px0, ptecho, pz1], [px1, ptecho, pz1], [px1, ptecho + 200, (pz0 + pz1) / 2], [px0, ptecho + 200, (pz0 + pz1) / 2], PIZARRA);
  ca.quad([px1, ptecho, pz0], [px0, ptecho, pz0], [px0, ptecho + 200, (pz0 + pz1) / 2], [px1, ptecho + 200, (pz0 + pz1) / 2], PIZARRA.clone().multiplyScalar(0.8));
  torre(px0 - 40, pz1, 100, piso, -150, true); torre(px1 + 40, pz1, 100, piso, -150, true); torre((px0 + px1) / 2, pz0 - 60, 120, ptecho, 60, true);
  // el suelo del recinto y la ladera del cerro que baja hasta la ciudad
  ca.usar("grano").quad([-6000, piso, -500], [6000, piso, -500], [6000, piso, -3600], [-6000, piso, -3600], C(0x5a5048));
  ca.usar("roca").quad([-8000, piso, -3600], [8000, piso, -3600], [8000, -1500, -4800], [-8000, -1500, -4800], C(0x5a524c));
  ctx.agregar(ca);
  // estandartes de Brurland: granate y oro, ondeando
  {
    const tex = ctx.lienzo(16, 24, (g) => {
      g.fillStyle = GRANATE; g.fillRect(0, 0, 16, 24);
      g.fillStyle = ORO; g.fillRect(0, 0, 16, 2); g.fillRect(0, 22, 16, 2);
      g.fillRect(7, 6, 2, 12); g.fillRect(4, 9, 8, 2);
    });
    const mat = new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide });
    for (const p of estandartes) {
      const g = new THREE.PlaneGeometry(150, 90, 6, 1); g.translate(75, -45, 0);
      const m = new THREE.Mesh(g, mat); m.position.copy(p); m.position.y += 8; escena.add(m);
      const mastil = new Malla().usar("liso").caja(-3, 0, -3, 3, 110, 3, C(0x3a2a20)); const ms = ctx.agregar(mastil); ms?.position.set(p.x, p.y - 100, p.z);
      const base = g.attributes.position.array.slice() as Float32Array, fase = r() * 6;
      ctx.animar((t) => {
        const a = g.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < a.count; i++) { const x = base[i * 3]; a.setZ(i, Math.sin(t * 3 + fase - x * 0.04) * x * 0.12); a.setY(i, base[i * 3 + 1] - x * 0.08); }
        a.needsUpdate = true;
      });
    }
  }

  /* ---------- Kigan ardiendo, a los pies del castillo ---------- */
  const ciudad = new Malla(), cotaCiudad = -1500;
  const fuegos: THREE.Vector3[] = [];
  {
    // la tierra: una ladera que baja hacia el golfo (a la derecha queda el agua)
    const costa = (z: number) => 3400 + (z + 3000) * -0.32;   // x donde empieza el agua, según la distancia
    const filas: number[] = [];
    for (let z = -3400; z > -11000; z -= 160 + r() * 80) filas.push(z);
    ciudad.usar("grano").quad([-9000, cotaCiudad, -2000], [costa(-2000), cotaCiudad, -2000], [costa(-12000), cotaCiudad, -12000], [-9000, cotaCiudad, -12000], C(0x4a3f34));
    for (const z of filas) {
      for (let x = -6200 + (z + 3400) * 0.5 + r() * 200; x < costa(z) - 120; x += 150 + r() * 120) {
        if (r() < 0.12) continue;                                  // calles y plazas
        const w = 90 + r() * 80, d = 80 + r() * 60, h = 110 + r() * 120, y0 = cotaCiudad;
        const quemada = r() < 0.22;
        ciudad.usar("pared").caja(x, y0, z - d, x + w, y0 + h, z, quemada ? C(0x5a4a40) : C(0xc8b89c), "b");
        if (!quemada) {
          ciudad.usar("teja");
          const yt = y0 + h, cima = yt + w * 0.45;
          ciudad.quad([x, yt, z], [x + w, yt, z], [x + w, cima, z - d / 2], [x, cima, z - d / 2], TEJA);
          ciudad.quad([x + w, yt, z - d], [x, yt, z - d], [x, cima, z - d / 2], [x + w, cima, z - d / 2], TEJA.clone().multiplyScalar(0.75));
          ciudad.tri([x, yt, z - d], [x, yt, z], [x, cima, z - d / 2], C(0xc8b89c)); ciudad.tri([x + w, yt, z], [x + w, yt, z - d], [x + w, cima, z - d / 2], C(0xc8b89c));
        }
        if (quemada || r() < 0.08) fuegos.push(new THREE.Vector3(x + w / 2, y0 + h * (quemada ? 0.7 : 1.1), z - d / 2));
      }
    }
    // el golfo
    const agua = new THREE.Mesh(new THREE.PlaneGeometry(30000, 20000), new THREE.MeshLambertMaterial({ color: 0x1c2638, emissive: 0x3a1a10, emissiveIntensity: 0.35 }));
    agua.rotation.x = -Math.PI / 2; agua.position.set(9000, cotaCiudad - 30, -10000); escena.add(agua);
  }
  ctx.agregar(ciudad);
  // las montañas nevadas de Brurland, muy lejos: dos cordilleras con la cresta quebrada y nieve en las cumbres
  {
    const velo = C(humo);
    for (const [z, alto, semilla, nubla] of [[-34000, 3200, 3, 0.8], [-24000, 1700, 8, 0.66]] as const) {
      const ra = azar(semilla), pos: number[] = [], col: number[] = [];
      const cresta: number[] = [];
      let h = 0.5;
      for (let i = 0; i <= 240; i++) { h += (ra() - 0.5) * 0.3; h = Math.max(0.12, Math.min(1, h)); cresta.push(h * (0.55 + 0.45 * Math.abs(Math.sin(i * 0.29 + semilla))) * (0.85 + ra() * 0.3)); }
      const x0 = -60000, paso = 500;
      for (let i = 0; i < 240; i++) {
        const xa = x0 + i * paso, xb = xa + paso, ya = cotaCiudad + cresta[i] * alto, yb = cotaCiudad + cresta[i + 1] * alto, base = cotaCiudad - 200;
        const roca = C(0x26262e).lerp(velo, nubla), nieve = C(0x9aa0ae).lerp(velo, nubla * 0.8);
        const cumbre = (y: number) => (y > cotaCiudad + alto * 0.78 ? nieve : roca);
        pos.push(xa, base, z, xb, base, z, xb, yb, z, xa, base, z, xb, yb, z, xa, ya, z);
        for (const c of [roca, roca, cumbre(yb), roca, cumbre(yb), cumbre(ya)]) col.push(c.r, c.g, c.b);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      escena.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })));
    }
  }

  /* ---------- fuego, humo, pavesas y antorchas ---------- */
  const fotogramas = (pintar: (g: CanvasRenderingContext2D, f: number) => void, w: number, h: number, n: number) =>
    Array.from({ length: n }, (_, f) => ctx.lienzo(w, h, (g) => pintar(g, f)));
  const llama = (g: CanvasRenderingContext2D, f: number) => {
    const rr = azar(90 + f);
    const capas: [string, number][] = [["#7a1c10", 1], ["#d8461c", 0.78], ["#f5a030", 0.52], ["#ffe6a0", 0.26]];
    for (const [col, k] of capas) {
      g.fillStyle = col;
      for (let y = 0; y < 24; y++) {
        const ancho = Math.round((1 - y / 24) * 12 * k * (0.75 + rr() * 0.5)), sx = Math.round(Math.sin(y * 0.7 + f * 1.7) * 1.5 * (y / 24));
        if (ancho > 0) g.fillRect(8 - Math.floor(ancho / 2) + sx, 23 - y, ancho, 1);
      }
    }
  };
  const texLlama = fotogramas(llama, 16, 24, 4);
  const matsLlama = texLlama.map((t) => new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: true }));
  const llamas: { s: THREE.Sprite; fase: number }[] = [];
  const ponerLlama = (p: THREE.Vector3, tam: number) => {
    const s = new THREE.Sprite(matsLlama[0]); s.center.set(0.5, 0); s.position.copy(p); s.scale.set(tam * 0.66, tam, 1);
    escena.add(s); llamas.push({ s, fase: Math.floor(r() * 4) });
  };
  for (const p of fuegos) ponerLlama(p, 70 + r() * 80);
  // antorchas en la atalaya: en los postes de los andamios y a los lados del torreón
  const puntosAntorcha: THREE.Vector3[] = [];
  for (const p of laterales) puntosAntorcha.push(new THREE.Vector3(p.x + 8, Y(p.y) + 26, -38), new THREE.Vector3(p.x + p.w - 8, Y(p.y) + 26, -38));
  puntosAntorcha.push(new THREE.Vector3(alta.x + 4, suelo + 60, -42), new THREE.Vector3(alta.x + alta.w - 4, suelo + 60, -42));
  for (const p of puntosAntorcha) {
    const m = new Malla().usar("liso").caja(-2, -14, -2, 2, 0, 2, C(0x2a1a12)); const me = ctx.agregar(m); me?.position.copy(p);
    ponerLlama(p, 16);
  }
  ctx.animar((t) => {
    const f = Math.floor(t * 10);
    for (const l of llamas) l.s.material = matsLlama[(f + l.fase) % 4];
  });

  // columnas de humo sobre la ciudad
  const texHumo = ctx.lienzo(32, 32, (g) => {
    const rr = azar(7);
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const d = Math.hypot(x - 15.5, y - 15.5) / 16 + (rr() - 0.5) * 0.25;
      if (d < 1) { const v = d < 0.55 ? 92 : 72; g.fillStyle = `rgba(${v},${v - 14},${v - 18},${d < 0.8 ? 1 : 0.6})`; g.fillRect(x, y, 1, 1); }
    }
  });
  const bocanadas: { s: THREE.Sprite; base: THREE.Vector3; fase: number; vel: number }[] = [];
  const focos = fuegos.filter(() => r() < 0.3).slice(0, 10);
  for (const f of focos) for (let k = 0; k < 6; k++) {
    const m = new THREE.SpriteMaterial({ map: texHumo, transparent: true, depthWrite: false, opacity: 0.5 });
    const s = new THREE.Sprite(m); escena.add(s);
    bocanadas.push({ s, base: f.clone(), fase: k / 6, vel: 0.05 + r() * 0.03 });
  }
  ctx.animar((t) => {
    for (const b of bocanadas) {
      const v = (t * b.vel + b.fase) % 1;
      b.s.position.set(b.base.x + v * 900 + Math.sin(v * 5 + b.fase * 9) * 60, b.base.y + 100 + v * 2600, b.base.z);
      const tam = 260 + v * 1400; b.s.scale.set(tam, tam, 1);
      (b.s.material as THREE.SpriteMaterial).opacity = 0.55 * Math.min(1, v * 6) * (1 - v);
    }
  });

  // pavesas que suben por delante del castillo
  {
    const n = 90, pos = new Float32Array(n * 3), semillas = Array.from({ length: n }, () => [r() * 1400 - 380, r(), 0.08 + r() * 0.1, -260 + r() * 300, r() * 6]);
    const ge = new THREE.BufferGeometry(); ge.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(ge, new THREE.PointsMaterial({ color: 0xffa040, size: 2, sizeAttenuation: false, transparent: true, opacity: 0.85, depthWrite: false }));
    escena.add(pts);
    ctx.animar((t) => {
      for (let i = 0; i < n; i++) {
        const [x, f, vel, z, fase] = semillas[i], v = (t * vel + f) % 1;
        pos[i * 3] = x + Math.sin(t * 1.3 + fase) * 30 + v * 160; pos[i * 3 + 1] = -700 + v * 1000; pos[i * 3 + 2] = z;
      }
      ge.attributes.position.needsUpdate = true;
    });
  }

  /* ---------- el dragón ---------- */
  {
    const dr = new THREE.Group(); escena.add(dr);
    const escama = C(0x3a1c18), vientre = C(0x7a4026), memb = C(0x4e2420);
    // tramo de cuerpo: tronco de seis lados a lo largo de x, de (xa, ya) con radio ra a (xb, yb) con radio rb
    const tramo = (m: Malla, xa: number, ya: number, ra: number, xb: number, yb: number, rb: number, col: THREE.Color) => {
      const n = 6;
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
        const P = (x: number, y: number, rr: number, a: number): [number, number, number] => [x, y + Math.sin(a) * rr, Math.cos(a) * rr];
        const c = (Math.sin((a0 + a1) / 2) < -0.3 ? vientre : col).clone().multiplyScalar(0.8 + 0.25 * Math.sin((a0 + a1) / 2));
        m.quad(P(xa, ya, ra, a0), P(xb, yb, rb, a0), P(xb, yb, rb, a1), P(xa, ya, ra, a1), c);
      }
    };
    const cuerpo = new Malla().usar("liso");
    tramo(cuerpo, -70, 0, 20, -10, 4, 30, escama); tramo(cuerpo, -10, 4, 30, 50, 6, 26, escama); tramo(cuerpo, 50, 6, 26, 90, 12, 15, escama);
    tramo(cuerpo, 90, 12, 15, 130, 26, 11, escama); tramo(cuerpo, 130, 26, 11, 168, 32, 10, escama);                 // cuello
    tramo(cuerpo, 168, 32, 12, 200, 30, 9, escama); tramo(cuerpo, 200, 30, 9, 226, 24, 4, escama);                    // cabeza y hocico
    tramo(cuerpo, 172, 40, 3, 150, 58, 0.5, C(0x8a7a66)); tramo(cuerpo, 176, 38, 3, 158, 60, 0.5, C(0x8a7a66));       // cuernos
    tramo(cuerpo, 40, -10, 7, 54, -34, 4, escama); tramo(cuerpo, -40, -8, 8, -60, -30, 5, escama);                    // patas recogidas
    ctx.agregar(cuerpo, dr);
    // la cola, en tres trozos que se mecen
    const cola: THREE.Group[] = [];
    let padre: THREE.Object3D = dr, x = -70;
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Group(); g.position.set(i === 0 ? x : -80, 0, 0); padre.add(g);
      const m = new Malla().usar("liso"); tramo(m, 0, 0, 18 - i * 4.5, -80, 0, Math.max(1, 13.5 - i * 4.5), escama);
      if (i === 3) { m.tri([-80, 0, 0], [-110, 14, 0], [-104, -10, 0], escama).tri([-80, 0, 0], [-104, -10, 0], [-110, 14, 0], escama); }
      ctx.agregar(m, g); cola.push(g); padre = g; x = 0;
    }
    // alas: brazo, tres dedos y la membrana entre ellos
    const ala = (lado: 1 | -1) => {
      const g = new THREE.Group(); g.position.set(20, 22, 16 * lado); dr.add(g);
      const m = new Malla().usar("liso");
      const L = (x2: number, y2: number, z2: number): [number, number, number] => [x2, y2, z2 * lado];
      const hombro = L(0, 0, 0), codo = L(-20, 10, 110), muneca = L(30, 14, 200);
      const dedos = [L(-170, -10, 330), L(-200, -16, 230), L(-170, -14, 120)], raiz = L(-90, 0, 0);
      const poner = (a: [number, number, number], b2: [number, number, number], c: [number, number, number]) => { m.tri(a, b2, c, memb); m.tri(a, c, b2, memb.clone().multiplyScalar(0.8)); };
      poner(hombro, codo, muneca);
      poner(muneca, dedos[0], dedos[1]); poner(muneca, dedos[1], dedos[2]); poner(muneca, dedos[2], codo); poner(codo, dedos[2], raiz); poner(codo, raiz, hombro);
      for (const [a2, b2] of [[hombro, codo], [codo, muneca], [muneca, dedos[0]], [muneca, dedos[1]], [muneca, dedos[2]]] as const) {
        const d = new THREE.Vector3(...b2).sub(new THREE.Vector3(...a2)), n = new THREE.Vector3(0, 1, 0).cross(d).normalize().multiplyScalar(4);
        m.quad(a2, b2, [b2[0] + n.x, b2[1] + 3, b2[2] + n.z], [a2[0] + n.x, a2[1] + 3, a2[2] + n.z], escama);
      }
      ctx.agregar(m, g);
      return g;
    };
    const alaI = ala(1), alaD = ala(-1);
    dr.scale.setScalar(2.1);
    const PERIODO = 28;
    // aliento: un chorro de llamas de la boca a la ciudad
    const aliento: THREE.Sprite[] = [];
    for (let i = 0; i < 34; i++) { const sp = new THREE.Sprite(matsLlama[i % 4]); sp.center.set(0.5, 0.5); sp.visible = false; escena.add(sp); aliento.push(sp); }
    const destello = new THREE.PointLight(0xff7a30, 0, 9000, 1.2); escena.add(destello);
    const boca = new THREE.Vector3();
    ctx.animar((t) => {
      const v = ((t + 9) % PERIODO) / PERIODO;   // empieza a mitad de camino para que se vea pronto
      const x2 = 6000 - v * 12500, z = -3600 - Math.sin(v * Math.PI) * 500, y = -250 + Math.sin(v * 7) * 50 + Math.sin(v * Math.PI) * 140;
      dr.position.set(x2, y, z);
      const echa = v > 0.4 && v < 0.6, k = echa ? Math.sin(((v - 0.4) / 0.2) * Math.PI) : 0;
      dr.rotation.set(0, Math.PI, -0.05 - k * 0.32 + Math.sin(t * 1.6) * 0.04);   // al escupir agacha la cabeza
      const aleteo = Math.sin(t * 4.6);
      alaI.rotation.x = aleteo * 0.6 + 0.1; alaD.rotation.x = -aleteo * 0.6 - 0.1;
      cola.forEach((c, i) => { c.rotation.y = Math.sin(t * 2.2 - i * 0.8) * 0.18; c.rotation.z = Math.sin(t * 1.7 - i) * 0.08; });
      dr.updateMatrixWorld(); boca.set(226, 24, 0).applyMatrix4(dr.matrixWorld);
      destello.intensity = k * 2.2; destello.position.set(boca.x - 400, cotaCiudad + 300, z - 400);
      brasa.intensity = 1.25 + k * 0.9;
      aliento.forEach((sp, i) => {
        sp.visible = k > 0.05;
        if (!sp.visible) return;
        const u = (t * 1.3 + i / aliento.length) % 1, abre = Math.sin(i * 2.3) * u * 160;
        sp.position.set(boca.x - 40 - u * 520 + abre, boca.y - 20 - u * u * 1300, boca.z + u * 200 + abre);
        const tam = (70 + u * 520) * Math.min(1, k * 2); sp.scale.set(tam, tam * 1.15, 1);
        sp.material = matsLlama[(Math.floor(t * 12) + i) % 4];
      });
    });
  }
}
