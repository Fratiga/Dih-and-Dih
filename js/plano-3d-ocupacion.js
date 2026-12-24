/* =============================================================================
   CIUDAD OCUPADA EN LA MAQUETA 3D (lo usa js/plano-3d.js cuando el modelo trae extras de
   js/plano-ocupacion.js)
   El río (azul arriba, verde y con un brillo débil desde los desagües del Alzadero),
   pretiles en los puentes, escombros, fosas abiertas, hogueras (verdes junto al Alzadero),
   tótems de huesos, jaulas colgadas, la horca, controles de estacas, estandartes de la
   ocupación (también en las torres de la muralla y del palacio) y carros de cadáveres.
   De noche el río verde y las hogueras alumbran.
============================================================================= */
export function construirOcupacion(ctx) {
  const { THREE, Malla, color, variar, X, Z, agregar, escena, modelo } = ctx;
  const EX = modelo.extras, col = EX.colores, md = new Malla();
  const P3 = q => [X(q[0]), Z(q[1])];
  let semilla = 6113; const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; };
  const hueso = color("#e6dcc6"), huesoO = color("#bfb39a"), maderaO = color("#4a3a2c"), hierro = color("#2c2a2e"), tierraC = color("#5a4a38");
  const fondo = color(col.fondo), franja = color(col.franja);
  // pieza girada en coordenadas locales (u hacia delante, v a un lado)
  const pieza = (mm, x, z, ang) => (u, v, lu, lv, y0, y1, c, extra = 0) => { const co = Math.cos(ang), si = Math.sin(ang); mm.caja(x + co * u - si * v, z + si * u + co * v, lu, lv, y0, y1, ang + extra, c); };
  const y0 = 0.3;

  /* ---------------- río ---------------- */
  const llamas = new Malla();
  let matRioVerde = null;
  if (EX.rio) {
    const R = EX.rio, w = R.ancho;
    const cinta = (mm, pts, ancho, c, y) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * ancho / 2, nz = dx / l * ancho / 2; mm.quad([X(a[0] - nx), y, Z(a[1] - nz)], [X(a[0] + nx), y, Z(a[1] + nz)], [X(b[0] + nx), y, Z(b[1] + nz)], [X(b[0] - nx), y, Z(b[1] - nz)], c); mm.cilindro(X(b[0]), Z(b[1]), ancho / 2, y - 0.004, y, c, 10); } };
    const orilla = new Malla().usar("grano"); cinta(orilla, R.puntos, w + 6, color("#5e5240"), 0.42);   /* capas del río separadas varios cm: si no, parpadean al mover la cámara */ agregar(orilla, false);
    const sano = R.puntos.slice(0, R.verdeDesde + 1), verde = R.puntos.slice(Math.max(0, R.verdeDesde - 1));
    if (sano.length > 1) { const a = new Malla().usar("liso"); cinta(a, sano, w, color("#5f7f96"), 0.5); agregar(a, false); }
    if (verde.length > 1) {
      const v = new Malla(); cinta(v, verde, w, color("#3c5628"), 0.5); cinta(v, verde, w * 0.55, color("#34502a"), 0.57);   // más oscuro en el centro, donde es hondo
      matRioVerde = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: new THREE.Color(0x0c1c04) });
      const me = new THREE.Mesh(v.geometria(), matRioVerde); me.receiveShadow = true; escena.add(me);
      // estelas de corriente: rayas claras a lo largo del cauce, y alguna mancha de espuma
      const e = new Malla();
      for (let i = 1; i < verde.length - 1; i += 2) {
        const a = verde[i], b = verde[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, off = (azar() - 0.5) * w * 0.6, nx = -dy / l * off, ny = dx / l * off;
        const [x, z] = P3([(a[0] + b[0]) / 2 + nx, (a[1] + b[1]) / 2 + ny]); e.caja(x, z, l * (0.4 + azar() * 0.5), 0.5, 0.6, 0.64, Math.atan2(dy, dx), color("#7fa652"));
        if (azar() < 0.25) e.cilindro(x + (azar() - 0.5) * 6, z + (azar() - 0.5) * 6, 0.7 + azar() * 1.2, 0.6, 0.66, color("#a8c87a"), 7);
      }
      escena.add(new THREE.Mesh(e.geometria(), matRioVerde));
    }
    // pretiles de los puentes
    const pt = new Malla().usar("sillar");
    for (const [x, y, a, an] of EX.puentes) { const [cx, cz] = P3([x, y]), L = w + 8; for (const lado of [-1, 1]) { const ox = -Math.sin(a) * (an / 2 + 0.3) * lado, oz = Math.cos(a) * (an / 2 + 0.3) * lado; pt.caja(cx + ox, cz + oz, L, 0.5, 0.3, 1.9, a, color("#b8ae9c")); } pt.usar("empedrado").caja(cx, cz, L, an + 0.6, 0.3, 0.95, a, color("#d6ccb6")); pt.usar("sillar"); }   /* tablero del puente, por encima del agua */
    agregar(pt);
  }

  /* ---------------- decoración ---------------- */
  const fuegos = [];
  for (const [x, y, r] of EX.escombros) { const [cx, cz] = P3([x, y]); for (let k = 0; k < 3; k++) md.usar("sillar").caja(cx + (azar() - 0.5) * r * 2, cz + (azar() - 0.5) * r * 2, r * (0.6 + azar() * 0.6), r * (0.5 + azar() * 0.5), 0, r * 0.5 + azar() * 0.5, azar() * 3, variar(color("#a39a8a"), (azar() - 0.5) * 0.08)); }
  const figura = (mm, x, z, yb, cuerpo, cabeza, ang = 0) => { const B = pieza(mm.usar("liso"), x, z, ang); B(0, 0, 0.42, 0.6, yb, yb + 1.25, cuerpo); B(0, 0, 0.32, 0.32, yb + 1.25, yb + 1.6, cabeza); };
  for (const d of EX.decorados) {
    const [x, z] = P3([d.x, d.y]), a = d.ang || 0, B = pieza(md.usar("liso"), x, z, a);
    if (d.tipo === "totem") {
      md.usar("madera").cilindro(x, z, 0.22, y0, y0 + 5.2, maderaO, 6); md.usar("liso");
      B(0, 0, 1.6, 0.3, y0 + 4.2, y0 + 4.5, maderaO);                                     // travesaño
      for (const [yy, s] of [[2.2, 0.62], [3.0, 0.7], [3.8, 0.66], [5.2, 0.8]]) { B(0, 0, s, s * 0.9, y0 + yy, y0 + yy + s, hueso); B(s * 0.5, 0, 0.06, s * 0.5, y0 + yy + s * 0.35, y0 + yy + s * 0.6, hierro); }   // calaveras con las cuencas
      for (const lado of [-1, 1]) { B(0, lado * 0.8, 0.14, 1.1, y0 + 5.8, y0 + 6.1, huesoO, lado * 0.5); B(0, lado * 1.35, 0.12, 0.6, y0 + 6.0, y0 + 6.9, huesoO); }      // cuernos
      for (const lado of [-1, 1]) B(0, lado * 0.7, 0.12, 0.12, y0 + 3.1, y0 + 4.2, huesoO);   // huesos colgando del travesaño
    } else if (d.tipo === "jaula") {
      md.usar("madera").cilindro(x, z, 0.2, y0, y0 + 6.5, maderaO, 6); md.usar("liso");
      B(1.2, 0, 2.6, 0.2, y0 + 6.2, y0 + 6.5, maderaO); B(2.3, 0, 0.05, 0.05, y0 + 5.1, y0 + 6.2, hierro);
      const cx = x + Math.cos(a) * 2.3, cz = z + Math.sin(a) * 2.3, C = pieza(md, cx, cz, a);
      for (const [u, v] of [[-0.6, -0.6], [0.6, -0.6], [0.6, 0.6], [-0.6, 0.6], [0, -0.6], [0, 0.6], [-0.6, 0], [0.6, 0]]) C(u, v, 0.07, 0.07, y0 + 2.4, y0 + 5.1, hierro);
      C(0, 0, 1.3, 1.3, y0 + 2.3, y0 + 2.45, hierro); C(0, 0, 1.3, 1.3, y0 + 5.0, y0 + 5.12, hierro);
      figura(md, cx, cz, y0 + 2.45, color(["#5a4e44", "#4a4a52", "#6a5e4a"][Math.floor(azar() * 3)]), color("#c9a487"), a + 0.4);
    } else if (d.tipo === "horca") {
      md.usar("madera"); B(0, 0, 5, 3.2, y0, y0 + 1.2, maderaO);
      for (const lado of [-1, 1]) B(lado * 1.8, 0, 0.3, 0.3, y0 + 1.2, y0 + 5.4, maderaO);
      B(0, 0, 4.2, 0.3, y0 + 5.2, y0 + 5.5, maderaO); md.usar("liso"); B(0.6, 0, 0.05, 0.05, y0 + 3.8, y0 + 5.2, color("#8a7a5a")); B(-0.8, 0, 0.05, 0.05, y0 + 3.8, y0 + 5.2, color("#8a7a5a"));
    } else if (d.tipo === "hoguera") {
      md.usar("madera"); for (let k = 0; k < 4; k++) B(0, 0, 3.2, 0.4, y0 + k * 0.35, y0 + k * 0.35 + 0.4, maderaO, k * 0.8);
      if (!d.verde) for (let k = 0; k < 3; k++) md.usar("liso").caja(x + (azar() - 0.5) * 1.6, z + (azar() - 0.5) * 1.6, 1.4, 0.5, y0 + 1.3, y0 + 1.7, azar() * 3, color("#c9b49a"));   // bultos envueltos
      llamas.cono(x, z, 1.1, y0 + 1.2, y0 + 3.6, color(d.verde ? "#9be04a" : "#ffa040"), 6); llamas.cono(x, z, 0.6, y0 + 1.5, y0 + 4.3, color(d.verde ? "#d8ff9a" : "#ffe08a"), 5);
      fuegos.push({ x, z, verde: !!d.verde });
    } else if (d.tipo === "control") {
      for (let k = -5; k <= 5; k++) md.usar("madera").caja(x + Math.cos(a) * k * 1.1, z + Math.sin(a) * k * 1.1, 0.3, 0.3, y0, y0 + 2.2, a, maderaO);
      B(0, 0, 12, 0.3, y0 + 1.1, y0 + 1.4, maderaO); B(0, 0, 12, 0.3, y0 + 0.4, y0 + 0.7, maderaO);
      for (let k = -4; k <= 4; k += 2) B(k * 1.1, 0.9, 0.18, 1.8, y0 + 0.4, y0 + 0.6, hueso, 0.6);   // estacas hacia fuera
      B(0, 0, 1.4, 1.4, y0 + 2.2, y0 + 2.9, hueso);
    } else if (d.tipo === "estandarte" || d.tipo === "estandarte-torre") {
      const base = d.tipo === "estandarte-torre" ? 14 : y0, alto = d.tipo === "estandarte-torre" ? 6 : 8;
      md.usar("liso").cilindro(x, z, 0.14, base, base + alto, hierro, 5); md.cilindro(x, z, 0.3, base + alto, base + alto + 0.35, huesoO, 6);
      B(0.95, 0, 1.8, 0.12, base + alto - 3.6, base + alto - 0.2, fondo); B(0.95, 0, 1.82, 0.14, base + alto - 2.4, base + alto - 1.9, franja);
      B(0.95, 0, 0.6, 0.15, base + alto - 1.5, base + alto - 0.9, hueso);                   // calavera pintada
    } else if (d.tipo === "fosa") {
      md.usar("liso"); B(0, 0, 1.4, 2.4, y0 - 0.02, y0 + 0.02, color("#1e1814"));
      md.usar("grano"); B(1.6, 0, 1.2, 2.2, y0, y0 + 0.7, tierraC);
    } else if (d.tipo === "carro") {
      md.usar("madera"); B(0, 0, 3.6, 1.8, y0 + 0.9, y0 + 1.6, maderaO); md.usar("liso");
      for (const [u, v] of [[1.1, 1], [1.1, -1], [-1.1, 1], [-1.1, -1]]) B(u, v, 1, 0.16, y0, y0 + 1, hierro);
      for (let k = 0; k < 3; k++) B(-1 + k, 0, 0.7, 1.5, y0 + 1.6, y0 + 2.1, color("#cbbfa6"), 0.1);
    }
  }
  // estandartes de la ocupación en las torres del palacio
  if (modelo.fortaleza && modelo.fortaleza.torres) for (const [tx, ty] of modelo.fortaleza.torres) { const [x, z] = P3([tx, ty]); md.usar("liso").cilindro(x, z, 0.16, 26, 33, hierro, 5); const B = pieza(md, x, z, 0.6); B(1.0, 0, 1.9, 0.12, 29, 32.6, fondo); B(1.0, 0, 1.92, 0.14, 30.2, 30.8, franja); }

  agregar(md);
  const matLlama = new THREE.MeshBasicMaterial({ vertexColors: true });   // las llamas brillan con su propio color (verde o naranja)
  escena.add(new THREE.Mesh(llamas.geometria(), matLlama));
  // luces: las hogueras verdes del Alzadero y unas pocas más (el resto brilla solo)
  const elegidas = fuegos.filter(f => f.verde).slice(0, 4).concat(fuegos.filter(f => !f.verde).slice(0, 2));
  const luces = elegidas.map(f => { const l = new THREE.PointLight(f.verde ? 0x9be04a : 0xffa045, 0, 110, 1.6); l.position.set(f.x, 4, f.z); l.userData.fuerza = f.verde ? 2.6 : 2; escena.add(l); return l; });
  return {
    luces(noche) { if (matRioVerde) matRioVerde.emissive.set(noche ? 0x15340a : 0x081404); for (const l of luces) l.intensity = noche ? l.userData.fuerza : 0; }
  };
}
