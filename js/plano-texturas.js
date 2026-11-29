/* =============================================================================
   TEXTURAS PIXEL ART DE LA MAQUETA 3D DE LOS PLANOS (las usa js/plano-3d.js)
   Lienzos pequeños en gris, pintados con semilla fija. En la maqueta se multiplican
   por el color de cada pieza, así una sola textura de tejas sirve para tejas rojas,
   pardas o de pizarra. De cerca se ven los píxeles (NearestFilter); de lejos se
   promedian con mipmaps para que la ciudad no parpadee al moverse.
   ESCALA: metros del mundo que cubre una repetición de cada textura.
============================================================================= */
export const ESCALA = {
  pared: 13.2,     // 4 vanos x 4 pisos de 3,3 m: una ventana por piso y vano
  sillar: 4, revoco: 4, teja: 3, pizarra: 3, madera: 3, empedrado: 4,
  roca: 14, hierba: 6, surcos: 10, grano: 8
};

export function crearTexturas(THREE, anisotropia = 1) {
  function rng(semilla) {
    let s = semilla >>> 0;
    return () => {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function lienzo(n) {
    const c = document.createElement("canvas"); c.width = c.height = n;
    const g = c.getContext("2d"); g.imageSmoothingEnabled = false;
    return [c, g];
  }
  const gris = v => { v = Math.max(0, Math.min(255, Math.round(v))); return `rgb(${v},${v},${v})`; };
  function px(g, x, y, w, h, v) { g.fillStyle = gris(v); g.fillRect(x, y, w, h); }
  function motas(g, n, base, r, prob, amp) {
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (r() < prob) px(g, x, y, 1, 1, base + (r() < 0.5 ? -amp : amp * 0.6));
  }
  function textura(c) {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = anisotropia;
    return t;
  }

  /* Fachada: revoco, línea de forjado en cada piso y una ventana por vano.
     La máscara marca qué ventanas se encienden de noche (no todas). */
  function pared() {
    const [c, g] = lienzo(64), [cm, gm] = lienzo(64), r = rng(7);
    px(g, 0, 0, 64, 64, 238); motas(g, 64, 238, r, 0.12, 12);
    px(gm, 0, 0, 64, 64, 0);
    for (let fy = 0; fy < 4; fy++) for (let fx = 0; fx < 4; fx++) {
      const x0 = fx * 16, y0 = fy * 16;
      px(g, x0, y0 + 15, 16, 1, 214);                       // forjado
      const ancho = r() < 0.25 ? 4 : 6, x = x0 + 8 - ancho / 2, y = y0 + 4;
      px(g, x - 1, y - 1, ancho + 2, 9, 196);               // marco
      px(g, x, y, ancho, 7, 92);                            // vidrio
      px(g, x, y + 3, ancho, 1, 130);                       // travesaño
      px(g, x - 1, y + 8, ancho + 2, 1, 252);               // alféizar
      if (r() < 0.4) { px(g, x - 3, y - 1, 2, 9, 150); px(g, x + ancho + 1, y - 1, 2, 9, 150); }   // contraventanas
      const luz = r();
      if (luz < 0.42) px(gm, x, y, ancho, 7, 255); else if (luz < 0.58) px(gm, x, y, ancho, 7, 110);
      if (luz < 0.58) px(gm, x, y + 3, ancho, 1, 60);
    }
    return { mapa: textura(c), luces: textura(cm) };
  }
  /* Sillares: hiladas de un metro, piezas desfasadas, juntas oscuras */
  function sillar() {
    const [c, g] = lienzo(32), r = rng(11);
    for (let fila = 0; fila < 4; fila++) {
      const y = fila * 8, desf = fila % 2 ? 8 : 0;
      for (let k = -1; k < 3; k++) {
        const x = k * 16 + desf, v = 226 + (r() - 0.5) * 22;
        px(g, x, y, 16, 8, v); px(g, x + 1, y + 1, 14, 1, v + 12);
        px(g, x, y, 16, 1, 172); px(g, x, y, 1, 8, 172);
        for (let m = 0; m < 5; m++) px(g, x + 2 + Math.floor(r() * 12), y + 2 + Math.floor(r() * 5), 1, 1, v - 18);
      }
    }
    return textura(c);
  }
  /* Tejas árabes: hileras con brillo arriba y sombra abajo, juntas desfasadas */
  function teja() {
    const [c, g] = lienzo(32), r = rng(5);
    for (let fila = 0; fila < 8; fila++) {
      const y = fila * 4, desf = fila % 2 ? 3 : 0;
      for (let x = -desf; x < 32; x += 6) {
        const v = 220 + (r() - 0.5) * 26;
        px(g, x, y, 6, 4, v); px(g, x + 1, y, 3, 1, v + 22); px(g, x, y + 3, 6, 1, v - 52); px(g, x + 5, y, 1, 3, v - 34);
      }
    }
    return textura(c);
  }
  /* Pizarra: placas pequeñas y oscuras con el borde inferior redondeado */
  function pizarra() {
    const [c, g] = lienzo(32), r = rng(9);
    for (let fila = 0; fila < 8; fila++) {
      const y = fila * 4, desf = fila % 2 ? 2 : 0;
      for (let x = -desf; x < 32; x += 4) {
        const v = 214 + (r() - 0.5) * 30;
        px(g, x, y, 4, 4, v); px(g, x, y + 3, 1, 1, v - 60); px(g, x + 3, y + 3, 1, 1, v - 60); px(g, x + 1, y + 3, 2, 1, v - 30); px(g, x + 1, y, 2, 1, v + 16);
      }
    }
    return textura(c);
  }
  /* Tablones con vetas y clavos */
  function madera() {
    const [c, g] = lienzo(32), r = rng(3);
    for (let y = 0; y < 32; y += 8) {
      const s = (r() - 0.5) * 22;
      px(g, 0, y, 32, 8, 222 + s); px(g, 0, y, 32, 1, 238 + s); px(g, 0, y + 7, 32, 1, 168 + s);
      for (let k = 0; k < 4; k++) px(g, Math.floor(r() * 32), y + 2 + Math.floor(r() * 4), 4 + Math.floor(r() * 10), 1, 200 + s);
      const j = Math.floor(r() * 32); px(g, j, y, 1, 7, 160 + s); px(g, (j + 2) % 32, y + 2, 1, 1, 120); px(g, (j + 2) % 32, y + 5, 1, 1, 120);
    }
    return textura(c);
  }
  /* Empedrado: cantos irregulares con juntas de tierra */
  function empedrado() {
    const [c, g] = lienzo(32), r = rng(13);
    px(g, 0, 0, 32, 32, 176);
    for (let cy = 0; cy < 4; cy++) for (let cx = 0; cx < 4; cx++) {
      const w = 5 + Math.floor(r() * 3), h = 5 + Math.floor(r() * 3), x = cx * 8 + Math.floor(r() * (8 - w)), y = cy * 8 + Math.floor(r() * (8 - h)), v = 224 + (r() - 0.5) * 26;
      px(g, x, y, w, h, v); px(g, x, y, w - 1, 1, v + 16); px(g, x, y + h - 1, w, 1, v - 26);
    }
    return textura(c);
  }
  /* Roca: manchas y grietas */
  function roca() {
    const [c, g] = lienzo(64), r = rng(17);
    px(g, 0, 0, 64, 64, 214);
    for (let i = 0; i < 140; i++) px(g, Math.floor(r() * 64), Math.floor(r() * 64), 2 + Math.floor(r() * 5), 1 + Math.floor(r() * 3), 196 + r() * 44);
    for (let i = 0; i < 9; i++) { let x = Math.floor(r() * 64), y = Math.floor(r() * 64); for (let k = 0; k < 10; k++) { px(g, x & 63, y & 63, 1, 1, 150); x += r() < 0.5 ? 1 : 0; y += 1; } }
    return textura(c);
  }
  function grano(semilla, base, prob, amp) { const [c, g] = lienzo(32), r = rng(semilla); px(g, 0, 0, 32, 32, base); motas(g, 32, base, r, prob, amp); return textura(c); }
  /* Surcos de los campos */
  function surcos() {
    const [c, g] = lienzo(32), r = rng(19);
    for (let y = 0; y < 32; y += 4) { px(g, 0, y, 32, 2, 236); px(g, 0, y + 2, 32, 1, 214); px(g, 0, y + 3, 32, 1, 196); }
    motas(g, 32, 222, r, 0.1, 14);
    return textura(c);
  }

  const p = pared();
  return {
    pared: p.mapa, paredLuces: p.luces, sillar: sillar(), teja: teja(), pizarra: pizarra(), madera: madera(), empedrado: empedrado(),
    roca: roca(), hierba: grano(23, 226, 0.38, 22), surcos: surcos(), grano: grano(29, 234, 0.2, 16), revoco: grano(31, 240, 0.14, 10)
  };
}
