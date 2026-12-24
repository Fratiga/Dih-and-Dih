/* =============================================================================
   MI HABITACIÓN EN 2.5D (la monta js/salas3d/motor.js desde habitacion.html)
   Una sola sala, con el aspecto de las de la taberna: la cama bajo la ventana es el foco; la estantería de tu colección se llena según
   las cartas distintas que tienes; la mesa de los mazos, la puerta de la forja con el resplandor del fuego, la puerta del patio (baja a los
   Establos, con la lámpara que avisa de las crías) y la escalera de vuelta a la taberna.
   Datos que le pasa js/habitacion.js con api.datos(): { pct } (0 a 1, cuánto del álbum tienes) y { lampara } ("listo", "cria",
   "disponible" o "").
============================================================================= */
import { PIEZAS } from "./salas.js?v=20271371";

const { estanteria, planta, silla, farol } = PIEZAS;

function habitacion(c) {
  const { T, S, ZF } = c;
  // Más estrecha que las salas de la taberna (10 de ancho) y con la cámara más cerca: un cuarto, no un salón
  c.cascaron({ ancho: 10, pared: T.papel("#5a3c52", "#664660"), zocalo: T.maderaVertical("#4a3020"), suelo: (() => { const t = T.suelo().clone(); t.repeat.set(5, 4); t.needsUpdate = true; return t; })() });
  c.camara([0, 6.0, 11.6], [0, 1.15, -0.55]);
  c.luzAmbiente(1.65, 0x9a8ab0, 0x4a3a2a);

  // La ventana y, debajo, la cama: el foco de la habitación
  c.ventana(-1.5, 1.75, 1.3, 1.3);
  {
    const madera = c.L(T.madera("#6b4425", 61)), oscura = c.color(0x4a2f1c);
    c.caja3(1.7, 1.15, 0.12, madera, -1.5, 0, ZF + 0.22);               // cabecero
    c.caja3(1.6, 0.38, 2.15, oscura, -1.5, 0, ZF + 1.3);                // armazón
    c.caja3(1.5, 0.18, 2.0, c.color(0xe9dcc0), -1.5, 0.38, ZF + 1.3);    // colchón
    c.caja3(1.54, 0.06, 1.35, c.color(0x7a2f4a), -1.5, 0.56, ZF + 1.62); // manta
    c.caja3(1.54, 0.02, 0.12, c.color(0xd4a24a), -1.5, 0.62, ZF + 1.0, null, false);
    c.caja3(0.95, 0.14, 0.4, c.color(0xf2ead2), -1.5, 0.56, ZF + 0.55);  // almohada
    c.caja3(1.7, 0.6, 0.1, madera, -1.5, 0, ZF + 2.42);                 // piecero
    // El baúl a los pies de la cama
    c.caja3(1.0, 0.45, 0.5, c.L(T.madera("#5a3a22", 62)), -1.5, 0, ZF + 2.85);
    c.caja3(1.02, 0.06, 0.52, c.color(0xb8862e), -1.5, 0.45, ZF + 2.85, null, false);
    c.ocupar(-1.5, ZF + 1.6, 1.8, 3.0);
  }
  // Mesilla con vela y un libro
  c.caja3(0.55, 0.6, 0.45, c.L(T.madera("#5a3b22", 63)), -0.3, 0, ZF + 0.4);
  c.vela(-0.42, 0.6, ZF + 0.4, 0.2);
  c.caja3(0.24, 0.06, 0.18, c.color(0x2f4f7a), -0.18, 0.6, ZF + 0.42, null, false);

  // El armario, al fondo a la izquierda (decoración)
  {
    const madera = c.L(T.madera("#4a2f1c", 64));
    c.caja3(1.5, 2.5, 0.6, madera, -3.85, 0, ZF + 0.32);
    c.caja3(0.04, 2.2, 0.02, c.color(0x2a1a10), -3.85, 0.15, ZF + 0.63, null, false);
    [-3.97, -3.73].forEach(x => c.caja3(0.06, 0.18, 0.04, c.color(0xc9a14a), x, 1.2, ZF + 0.64, null, false));
    c.caja3(1.6, 0.1, 0.66, c.color(0x3a2516), -3.85, 2.5, ZF + 0.32);
  }

  // La estantería de tu colección: los lomos se encienden según las cartas distintas que tienes
  {
    const g = c.grupo(2.75, 0, ZF + 0.32, null);
    const marco = c.L(T.madera("#5a3b22", 2));
    c.caja3(2.3, 2.7, 0.5, marco, 0, 0, 0, g);
    c.caja3(2.44, 0.12, 0.6, marco, 0, 2.7, 0, g);
    const W = 80, H = 96, [lz] = c.lienzo(W, H), k = lz.getContext("2d"), tex = c.textura(lz);
    c.plano(2.16, 2.56, c.L(tex), 0, 1.35, 0.255, 0, 0, g);
    const colores = ["#8e2f2f", "#2f4f7a", "#b88a2e", "#3f6b3a", "#5d3a78", "#a0522d", "#2f6b6b", "#7a2f52"];
    const pintar = pct => {
      k.fillStyle = "#3a2516"; k.fillRect(0, 0, W, H);
      let n = 0;
      const total = 4 * 13, llenos = Math.round(total * Math.max(0, Math.min(1, pct || 0)));
      for (let f = 0; f < 4; f++) {
        const y0 = 3 + f * 23;
        k.fillStyle = "#1e130b"; k.fillRect(2, y0, W - 4, 19);
        let x = 4;
        for (let i = 0; i < 13 && x < W - 6; i++, n++) {
          const w = 4 + ((n * 7) % 2), h = 12 + ((n * 5) % 6);
          if (n < llenos) {
            k.fillStyle = colores[(n * 3) % colores.length]; k.fillRect(x, y0 + 19 - h, w, h);
            k.fillStyle = "rgba(255,240,200,.35)"; k.fillRect(x, y0 + 19 - h + 3, w, 1);
          } else { k.fillStyle = "#2a1b10"; k.fillRect(x, y0 + 19 - h, w, h); }
          x += w + 1;
        }
        k.fillStyle = "#6b4a2f"; k.fillRect(0, y0 + 19, W, 3); k.fillStyle = "#8d6a45"; k.fillRect(0, y0 + 19, W, 1);
      }
      tex.needsUpdate = true;
    };
    pintar(0);
    let ultimo = -1;
    c.alDatos(d => { if (typeof d.pct === "number" && d.pct !== ultimo) { ultimo = d.pct; pintar(d.pct); } });
    c.plano(1.3, 0.24, new c.THREE.MeshLambertMaterial({ map: T.letrero("TU COLECCIÓN", "#2a1a10", "#e8c87a", 112, 20) }), 0, 2.98, 0.32, 0, 0, g);
    c.zona(g, "cartas.html", "Tu colección (el álbum)");
    c.sprite(S.planta(), 0.5, 0.66, 0.85, 3.15, 0.05, 0, g);
    c.ocupar(2.75, ZF + 0.32, 2.3, 0.6);
  }

  // Pared izquierda: la puerta del patio (baja a los Establos) con la lámpara de las crías, y la escalera de vuelta a la taberna
  c.puerta(-1, -2.2, "index.html#establos", "El patio: baja a los Establos (allí están los corrales)", { madera: "#6b5a3a", ventanita: true });
  {
    const bombilla = c.caja3(0.18, 0.18, 0.18, c.basica(0x3a3440), c.X0 + 0.2, 2.55, -2.2, null, false);
    const luz = c.puntual(0xe8b84a, 0, 3, c.X0 + 0.6, 2.4, -2.2);
    const COLOR = { listo: 0x6fe08a, cria: 0x5fa8e0, disponible: 0xe8b84a };
    let parpadea = false;
    c.alDatos(d => {
      const col = COLOR[d.lampara];
      bombilla.material.color.set(col || 0x3a3440);
      luz.color.set(col || 0xe8b84a); luz.intensity = col ? 4 : 0;
      parpadea = d.lampara === "listo";
    });
    c.animar((dt, t) => { if (parpadea && !c.reducido) luz.intensity = 3 + Math.sin(t * 4) * 1.5; });
  }
  c.puerta(-1, 1.3, "index.html", "Bajar a la taberna", { letrero: "TABERNA" });

  // Pared derecha: la puerta de la forja, con el resplandor del fuego por debajo y un yunque pintado encima
  {
    c.puerta(1, -1.7, "forja.html", "La forja", { madera: "#3d2a1a", letrero: "FORJA" });
    const brillo = c.plano(1.0, 0.12, new c.THREE.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: 0.8 }), c.X1 - 0.12, 0.05, -1.7, -Math.PI / 2);
    const luz = c.puntual(0xff7a2a, 4, 3.5, c.X1 - 0.6, 0.5, -1.7);
    c.animar((dt, t) => { const p = c.reducido ? 1 : 0.8 + Math.sin(t * 9) * 0.12 + Math.random() * 0.08; luz.intensity = 4 * p; brillo.material.opacity = 0.6 + p * 0.25; });
  }
  // Estante de trofeos en la pared derecha (decoración)
  {
    c.caja3(0.3, 0.06, 1.3, c.color(0x4a2f1c), c.X1 - 0.3, 2.1, 0.4, null, false);
    [[0.0, 0xd4a24a, 0.28], [0.4, 0xc8ccd8, 0.22], [0.8, 0xb87333, 0.2]].forEach(([dz, col, alto]) => {
      c.cilindro(0.05, 0.08, alto, 8, c.color(col), c.X1 - 0.3, 2.16, dz, null);
      c.cilindro(0.09, 0.05, 0.08, 8, c.color(col), c.X1 - 0.3, 2.16 + alto, dz, null);
    });
  }

  // La mesa de los mazos, delante a la derecha: cajas de mazos y cartas repartidas
  {
    const g = c.grupo(3.2, 0, 1.55, null);
    const madera = c.L(T.madera("#6b4a2f", 65));
    c.caja3(1.6, 0.08, 0.9, madera, 0, 0.74, 0, g);
    [[-0.72, -0.38], [0.72, -0.38], [-0.72, 0.38], [0.72, 0.38]].forEach(([x, z]) => c.caja3(0.08, 0.74, 0.08, c.color(0x4a2f1c), x, 0, z, g));
    [[-0.5, -0.15, 0x7a2f4a], [-0.2, -0.2, 0x3b4a8a], [0.1, -0.18, 0x3f6b3a]].forEach(([x, z, col]) => c.caja3(0.22, 0.3, 0.16, c.color(col), x, 0.82, z, g));
    [[0.35, 0.1, 0.2], [0.55, 0.15, -0.3], [0.0, 0.22, 0.5]].forEach(([x, z, r], i) => { const ca = c.plano(0.2, 0.27, c.L(S.carta(i % 2 ? "#efe3c2" : "#d9d0b8")), x, 0.83 + i * 0.002, z, 0, -Math.PI / 2, g); ca.rotation.z = r; });
    c.vela(0.65, 0.82, -0.25, 0.2, g);
    c.zona(g, "mazos.html", "Tus mazos");
    silla(c, 3.2, 2.4, Math.PI);
    c.ocupar(3.2, 1.55, 1.7, 1.0);
  }

  // Alfombra, planta, farol y la luz de la vela de techo
  c.plano(3.6, 2.2, c.L(T.alfombra()), 0.4, 0.012, 0.7, 0, -Math.PI / 2);
  planta(c, -4.4, 2.6, 1.0); planta(c, 4.45, ZF + 0.6, 0.8);
  farol(c, c.X0 + 0.25, 2.9, -0.5, 0xffb060, 7);
  c.foco(0xffd8a8, 34, 11, 1.0, 0.3, 4.1, 0.4, 0.3, 0, 0.2, true);
  c.puntual(0xffc880, 7, 5, 2.8, 2.4, ZF + 1.6); c.puntual(0xffc880, 6, 5, 3.0, 2.2, 2.0);
  c.puntual(0xffc880, 7, 5, -1.5, 2.2, ZF + 1.8);
}

export const SALAS_HABITACION = { habitacion: { nombre: "Mi habitación", dibujar: habitacion } };
