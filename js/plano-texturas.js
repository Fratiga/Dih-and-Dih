/* =============================================================================
   TEXTURAS PIXEL ART DE LA MAQUETA 3D DE LOS PLANOS (las usa js/plano-3d.js)
   Lienzos pequeños en gris, pintados con semilla fija. En la maqueta se multiplican
   por el color de cada pieza, así una sola textura de tejas sirve para tejas rojas,
   pardas o de pizarra. De cerca se ven los píxeles (NearestFilter); de lejos se
   promedian con mipmaps para que la ciudad no parpadee al moverse.
   ESCALA: metros del mundo que cubre una repetición de cada textura.
============================================================================= */
export const ESCALA = {
  pared: 13.2,     // 4 vanos x 4 pisos de 3,3 m: una ventana por piso y vano (las fachadas ponen sus propias UV)
  palacio: 20, torre: 16,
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
  function lienzo2(w, h) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d"); g.imageSmoothingEnabled = false;
    return [c, g];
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

  /* Ventana con profundidad: marco claro, jamba en sombra arriba y a la izquierda, vidrio, travesaño y alféizar */
  function ventana(g, x, y, w, h, arco) {
    px(g, x - 1, y - 1, w + 2, h + 2, 200);                 // marco de piedra
    px(g, x, y, w, h, 88);                                  // vidrio
    px(g, x, y, w, 1, 58); px(g, x, y, 1, h, 66);           // sombra del vano (profundidad)
    if (w >= 4) px(g, x + Math.floor(w / 2), y + 1, 1, h - 1, 140);   // parteluz
    px(g, x, y + Math.floor(h * 0.4), w, 1, 128);           // travesaño
    if (arco) { px(g, x - 1, y - 1, 1, 1, 236); px(g, x + w, y - 1, 1, 1, 236); px(g, x, y, 1, 1, 200); px(g, x + w - 1, y, 1, 1, 200); }
    px(g, x - 1, y + h + 1, w + 2, 1, 252);                 // alféizar
  }
  /* Casas: 4 vanos x 4 pisos. La fila de abajo es la planta baja (puertas, tiendas y alguna ventana);
     las UV de cada pared empiezan en su esquina y en el suelo, así ninguna ventana queda cortada. */
  function pared() {
    const [c, g] = lienzo(64), [cm, gm] = lienzo(64), r = rng(7);
    px(g, 0, 0, 64, 64, 238); motas(g, 64, 238, r, 0.12, 12);
    px(gm, 0, 0, 64, 64, 0);
    for (let piso = 0; piso < 4; piso++) for (let fx = 0; fx < 4; fx++) {
      const x0 = fx * 16, y0 = 64 - 16 * (piso + 1);      // el piso 0 es la fila de abajo del lienzo
      px(g, x0, y0 + 15, 16, 1, 214);                       // forjado
      if (piso === 0) {
        px(g, x0, y0 + 13, 16, 3, 222);                     // zócalo
        const tipo = r();
        if (tipo < 0.4) {                                   // puerta con dintel
          px(g, x0 + 5, y0 + 3, 6, 13, 198); px(g, x0 + 6, y0 + 4, 4, 12, 104); px(g, x0 + 6, y0 + 4, 4, 1, 70); px(g, x0 + 8, y0 + 4, 1, 12, 92); px(g, x0 + 9, y0 + 10, 1, 1, 200);
        } else if (tipo < 0.65) {                           // tienda: hueco ancho bajo un toldo
          px(g, x0 + 2, y0 + 3, 12, 2, 150); px(g, x0 + 2, y0 + 3, 12, 1, 120);
          px(g, x0 + 3, y0 + 5, 10, 9, 96); px(g, x0 + 3, y0 + 5, 10, 1, 62);
          if (r() < 0.5) px(gm, x0 + 3, y0 + 6, 10, 8, 150);
        } else { ventana(g, x0 + 6, y0 + 5, 4, 6, false); }
        continue;
      }
      const ancho = r() < 0.25 ? 4 : 6, x = x0 + 8 - ancho / 2, y = y0 + 4;
      ventana(g, x, y, ancho, 7, false);
      if (r() < 0.4) { px(g, x - 3, y - 1, 2, 9, 150); px(g, x + ancho + 1, y - 1, 2, 9, 150); }   // contraventanas
      if (piso === 1 && r() < 0.3) { px(g, x - 2, y + 8, ancho + 4, 1, 120); px(g, x - 2, y + 9, ancho + 4, 1, 170); }   // balconcillo
      const luz = r();
      if (luz < 0.42) px(gm, x, y, ancho, 7, 255); else if (luz < 0.58) px(gm, x, y, ancho, 7, 110);
      if (luz < 0.58) px(gm, x, y + 3, ancho, 1, 60);
    }
    return { mapa: textura(c), luces: textura(cm) };
  }
  /* Palacio: 4 vanos x 8 pisos en sillería. Planta baja con arcada, planta noble con ventanales
     de arco y balcón, pisos altos con ventanas geminadas y molduras en cada forjado. */
  function palacio() {
    const [c, g] = lienzo2(64, 128), [cm, gm] = lienzo2(64, 128), r = rng(41);
    px(g, 0, 0, 64, 128, 232);
    for (let y = 0; y < 128; y += 4) for (let x = (y / 4) % 2 ? 0 : 6; x < 64; x += 12) { px(g, x, y, 1, 4, 214); }
    for (let y = 3; y < 128; y += 4) px(g, 0, y, 64, 1, 218);
    motas(g, 64, 230, r, 0.06, 10);
    px(gm, 0, 0, 64, 128, 0);
    for (let piso = 0; piso < 8; piso++) for (let fx = 0; fx < 4; fx++) {
      const x0 = fx * 16, y0 = 128 - 16 * (piso + 1);
      px(g, x0, y0, 16, 1, 250); px(g, x0, y0 + 15, 16, 1, 200);      // moldura y sombra del forjado
      if (piso === 0) {                                                // arcada
        px(g, x0, y0 + 14, 16, 2, 214);
        px(g, x0 + 2, y0 + 5, 12, 10, 74); px(g, x0 + 3, y0 + 4, 10, 1, 74); px(g, x0 + 5, y0 + 3, 6, 1, 74);
        px(g, x0 + 2, y0 + 5, 12, 1, 52); px(g, x0 + 1, y0 + 5, 1, 10, 246); px(g, x0 + 14, y0 + 5, 1, 10, 196);
        px(g, x0 + 4, y0 + 2, 8, 1, 250);                               // arquivolta
        if (r() < 0.3) px(gm, x0 + 3, y0 + 7, 10, 8, 90);
      } else if (piso === 1) {                                         // planta noble
        ventana(g, x0 + 5, y0 + 3, 6, 9, true); px(g, x0 + 6, y0 + 1, 4, 1, 248);
        px(g, x0 + 2, y0 + 12, 12, 1, 150); for (let k = 0; k < 12; k += 2) px(g, x0 + 2 + k, y0 + 13, 1, 2, 176);   // balcón
        const luz = r(); if (luz < 0.7) px(gm, x0 + 5, y0 + 3, 6, 9, luz < 0.5 ? 255 : 140);
      } else if (piso === 7 || (piso >= 4 && r() < 0.3)) {             // ático: ventana pequeña
        ventana(g, x0 + 6, y0 + 5, 4, 5, false);
        if (r() < 0.35) px(gm, x0 + 6, y0 + 5, 4, 5, 200);
      } else {                                                         // ventanas geminadas con guardapolvo
        px(g, x0 + 4, y0 + 2, 8, 1, 252); px(g, x0 + 3, y0 + 3, 1, 1, 252); px(g, x0 + 12, y0 + 3, 1, 1, 252);
        ventana(g, x0 + 5, y0 + 4, 2, 8, true); ventana(g, x0 + 9, y0 + 4, 2, 8, true);
        const luz = r(); if (luz < 0.45) { px(gm, x0 + 5, y0 + 4, 2, 8, 255); px(gm, x0 + 9, y0 + 4, 2, 8, 255); }
      }
    }
    return { mapa: textura(c), luces: textura(cm) };
  }
  /* Torres: sillería con saeteras y alguna ventana pequeña, repartidas sin cuadrícula fija */
  function torre() {
    const [c, g] = lienzo2(64, 128), [cm, gm] = lienzo2(64, 128), r = rng(43);
    for (let fila = 0; fila < 32; fila++) {
      const y = fila * 4, desf = fila % 2 ? 4 : 0;
      for (let x = -desf; x < 64; x += 8) { const v = 224 + (r() - 0.5) * 22; px(g, x, y, 8, 4, v); px(g, x, y, 8, 1, 178); px(g, x, y, 1, 4, 182); }
    }
    px(gm, 0, 0, 64, 128, 0);
    for (let piso = 0; piso < 8; piso++) for (let fx = 0; fx < 4; fx++) {
      const x0 = fx * 16 + 4 + Math.floor(r() * 6), y0 = 128 - 16 * (piso + 1) + 3, t = r();
      if (piso === 0) continue;
      if (t < 0.34) { px(g, x0 + 2, y0 + 1, 3, 9, 200); px(g, x0 + 3, y0 + 2, 1, 7, 60); if (r() < 0.3) px(gm, x0 + 3, y0 + 2, 1, 7, 200); }
      else if (t < 0.5) { ventana(g, x0 + 1, y0 + 3, 4, 6, true); if (r() < 0.5) px(gm, x0 + 1, y0 + 3, 4, 6, 255); }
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

  const p = pared(), pa = palacio(), to = torre();
  return {
    pared: p.mapa, paredLuces: p.luces, palacio: pa.mapa, palacioLuces: pa.luces, torre: to.mapa, torreLuces: to.luces, sillar: sillar(), teja: teja(), pizarra: pizarra(), madera: madera(), empedrado: empedrado(),
    roca: roca(), hierba: grano(23, 226, 0.38, 22), surcos: surcos(), grano: grano(29, 234, 0.2, 16), revoco: grano(31, 240, 0.14, 10)
  };
}
