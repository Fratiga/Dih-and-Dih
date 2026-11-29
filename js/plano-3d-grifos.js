/* =============================================================================
   GRIFOS DE BRURLAND PARA LA MAQUETA 3D (los usa js/plano-3d-recinto.js)
   Cada grifo es una lista de piezas (cajas giradas) en coordenadas locales: x hacia
   delante (la cabeza), y arriba, z a su izquierda, en metros. Dos posturas elegidas por
   el usuario el 29-nov-2026 en scratchpad/planos/grifos-opciones.html:
     heraldico (A): sentado sobre las patas traseras, pecho erguido y alas alzadas en V.
     reposo    (B): echado, alas recogidas en capas, cabeza alta, con gualdrapa.
   (rampante, la opción C, queda disponible pero no se usa.)
   dibujarGrifo() vuelca las piezas en una Malla de plano-3d.js (todo en una sola malla).
============================================================================= */
const C = { pardo: "#a8773f", pardoO: "#7d5a32", pluma: "#ebe3d0", plumaG: "#c9bfa8", ala1: "#9a7448", ala2: "#6e5232", ala3: "#4e3a26", pico: "#e0a53a", garra: "#3a3330", ojo: "#1d1a1a", gualdrapa: "#7a1f2b", oro: "#c8a24a", cuero: "#5a4030" };

export function grifoPartes(THREE, postura) {
  const Pz = (p, s, c, r = [0, 0, 0], o = "XYZ") => ({ p, s, c, r, o });
  // pieza redondeada: la caja y otra igual girada 45° sobre su eje largo (x), así el corte es ochavado
  const Pr = (p, s, c, r = [0, 0, 0]) => [Pz(p, s, c, r, "ZYX"), Pz(p, [s[0] * 0.98, s[1] * 0.86, s[2] * 0.86], c, [Math.PI / 4, r[1], r[2]], "ZYX")];
  const E = new THREE.Euler(), V = new THREE.Vector3();
  const cabeza = (x, y, alzada = 0) => [
    Pz([x, y, 0], [1.0, 0.82, 0.8], C.pluma, [0, 0, alzada]),
    Pz([x - 0.38, y + 0.42, 0], [0.62, 0.34, 0.5], C.plumaG, [0, 0, 0.45]),
    Pz([x - 0.3, y + 0.42, 0.3], [0.42, 0.28, 0.12], C.plumaG, [0, 0, 0.7]), Pz([x - 0.3, y + 0.42, -0.3], [0.42, 0.28, 0.12], C.plumaG, [0, 0, 0.7]),
    Pz([x + 0.62, y + 0.06, 0], [0.5, 0.3, 0.32], C.pico), Pz([x + 0.86, y - 0.1, 0], [0.18, 0.32, 0.24], C.pico),
    Pz([x + 0.56, y - 0.2, 0], [0.36, 0.14, 0.26], "#c98f2c"),
    Pz([x + 0.3, y + 0.14, 0.41], [0.16, 0.12, 0.04], C.ojo), Pz([x + 0.3, y + 0.14, -0.41], [0.16, 0.12, 0.04], C.ojo)
  ];
  // ala abierta: brazo con cobertoras y un abanico de remeras primarias y secundarias
  const ala = (lado, raiz, alza, abre = 1) => {
    const out = [];
    const dir = (lift, theta) => { E.set(-lado * lift, -lado * theta, 0, "XYZ"); return V.set(0, 0, lado).applyEuler(E).clone(); };
    const pluma = (o, lift, theta, largo, ancho, col, grueso = 0.09) => { const d = dir(lift, theta); out.push(Pz([o[0] + d.x * largo / 2, o[1] + d.y * largo / 2, o[2] + d.z * largo / 2], [ancho, grueso, largo], col, [-lado * lift, -lado * theta, 0])); };
    const brazo = 2.7 * abre, dB = dir(alza, 0.08);
    const muneca = [raiz[0] + dB.x * brazo, raiz[1] + dB.y * brazo, raiz[2] + dB.z * brazo];
    pluma(raiz, alza, 0.08, brazo, 1.15, C.ala1, 0.22);
    pluma([raiz[0] - 0.45, raiz[1] - 0.05, raiz[2]], alza, 0.18, brazo * 0.95, 0.9, C.plumaG, 0.14);
    for (let i = 0; i < 6; i++) pluma(muneca, alza + 0.15 - i * 0.03, (0.05 + i * 0.2) * abre, (2.7 - i * 0.18) * Math.max(0.75, abre), 0.42, i % 2 ? C.ala2 : C.ala1);
    for (let i = 0; i < 5; i++) { const t = 0.2 + i * 0.2, o = [raiz[0] + dB.x * brazo * t - 0.2, raiz[1] + dB.y * brazo * t, raiz[2] + dB.z * brazo * t]; pluma(o, alza * 0.85, 1.35 + i * 0.04, 1.7 - i * 0.08, 0.46, i % 2 ? C.ala3 : C.ala2); }
    return out;
  };
  // ala recogida: capas de plumas largas hacia atrás, cada una un poco más baja
  const alaPlegada = (lado, hombro) => {
    const out = [], capas = [[3.4, 1.0, 0.0, C.ala1], [3.2, 0.85, -0.22, C.plumaG], [3.6, 0.7, -0.42, C.ala2], [3.9, 0.55, -0.6, C.ala3]];
    capas.forEach(([largo, ancho, dy, col], i) => {
      const theta = 1.47 + i * 0.03, lift = -0.18 - i * 0.04;
      E.set(-lado * lift, -lado * theta, 0, "XYZ"); const d = V.set(0, 0, lado).applyEuler(E).clone();
      const o = [hombro[0], hombro[1] + dy, hombro[2] + lado * i * 0.05];
      out.push(Pz([o[0] + d.x * largo / 2, o[1] + d.y * largo / 2, o[2] + d.z * largo / 2], [ancho, 0.1, largo], col, [-lado * lift, -lado * theta, 0]));
    });
    return out;
  };
  const gualdrapa = (x, y, inc = 0) => [Pz([x, y, 0], [1.6, 0.95, 1.78], C.gualdrapa, [0, 0, inc]), Pz([x, y - 0.46, 0], [1.62, 0.12, 1.8], C.oro, [0, 0, inc]), Pz([x, y + 0.5, 0], [1.2, 0.22, 1.5], C.cuero, [0, 0, inc])];
  if (postura === "heraldico") return [
    ...Pr([-0.9, 0.95, 0], [1.9, 1.9, 1.8], C.pardo), ...Pr([0.05, 1.95, 0], [2.1, 1.5, 1.6], C.pardo, [0, 0, 1.0]),
    ...Pr([0.62, 2.7, 0], [1.9, 1.15, 1.45], C.pluma, [0, 0, 1.15]), ...Pr([0.92, 3.6, 0], [1.2, 0.8, 0.9], C.pluma, [0, 0, 1.4]),
    ...cabeza(1.2, 4.3, 0.1),
    Pz([1.0, 0.95, 0.45], [0.34, 1.8, 0.34], C.pico), Pz([1.0, 0.95, -0.45], [0.34, 1.8, 0.34], C.pico),
    Pz([1.25, 0.1, 0.45], [0.62, 0.2, 0.46], C.garra), Pz([1.25, 0.1, -0.45], [0.62, 0.2, 0.46], C.garra),
    Pz([-0.6, 0.38, 0.88], [1.7, 0.74, 0.32], C.pardoO), Pz([-0.6, 0.38, -0.88], [1.7, 0.74, 0.32], C.pardoO),
    Pz([-2.05, 0.22, 0.3], [1.7, 0.24, 0.24], C.pardo, [0, 0.35, 0]), Pz([-2.85, 0.32, 0.65], [0.55, 0.45, 0.45], C.pardoO),
    ...gualdrapa(-0.35, 1.75, 0.5),
    ...ala(1, [0.0, 2.9, 0.7], 1.05), ...ala(-1, [0.0, 2.9, -0.7], 1.05)
  ];
  if (postura === "rampante") return [
    ...Pr([-0.7, 1.4, 0], [1.7, 1.6, 1.7], C.pardo, [0, 0, 0.9]), ...Pr([0.0, 2.6, 0], [2.0, 1.4, 1.6], C.pardo, [0, 0, 1.05]),
    ...Pr([0.45, 3.4, 0], [1.8, 1.1, 1.5], C.pluma, [0, 0, 1.3]), ...Pr([0.75, 4.4, 0], [1.2, 0.8, 0.9], C.pluma, [0, 0, 1.4]),
    ...cabeza(1.15, 5.05, -0.15),
    Pz([1.15, 3.2, 0.5], [1.3, 0.3, 0.3], C.pico, [0, 0, 0.5]), Pz([1.15, 3.2, -0.5], [1.3, 0.3, 0.3], C.pico, [0, 0, 0.3]),
    Pz([1.85, 3.55, 0.5], [0.4, 0.5, 0.48], C.garra, [0, 0, 0.5]), Pz([1.8, 3.4, -0.5], [0.4, 0.5, 0.48], C.garra, [0, 0, 0.3]),
    Pz([-0.95, 0.75, 0.8], [0.6, 1.5, 0.34], C.pardoO, [0, 0, 0.25]), Pz([-0.95, 0.75, -0.8], [0.6, 1.5, 0.34], C.pardoO, [0, 0, 0.25]),
    Pz([-0.75, 0.1, 0.8], [0.8, 0.2, 0.42], C.pardoO), Pz([-0.75, 0.1, -0.8], [0.8, 0.2, 0.42], C.pardoO),
    Pz([-1.9, 0.35, 0], [1.8, 0.25, 0.25], C.pardo, [0, 0, -0.3]), Pz([-2.75, 0.2, 0], [0.55, 0.45, 0.45], C.pardoO),
    ...gualdrapa(-0.35, 2.05, 1.0),
    ...ala(1, [-0.3, 3.3, 0.7], 0.3), ...ala(-1, [-0.3, 3.3, -0.7], 0.3)
  ];
  return [
    ...Pr([-1.4, 0.9, 0], [2.0, 1.5, 1.7], C.pardo), ...Pr([0.1, 1.0, 0], [1.8, 1.5, 1.6], C.pardo),
    ...Pr([1.2, 1.45, 0], [1.8, 1.2, 1.5], C.pluma, [0, 0, 1.3]), ...Pr([1.72, 2.3, 0], [1.2, 0.8, 0.9], C.pluma, [0, 0, 1.25]),
    ...cabeza(2.1, 2.95),
    Pz([2.05, 0.25, 0.5], [1.3, 0.4, 0.35], C.pico), Pz([2.05, 0.25, -0.5], [1.3, 0.4, 0.35], C.pico),
    Pz([2.8, 0.15, 0.5], [0.32, 0.26, 0.5], C.garra), Pz([2.8, 0.15, -0.5], [0.32, 0.26, 0.5], C.garra),
    Pz([-1.2, 0.42, 0.88], [1.6, 0.8, 0.3], C.pardoO), Pz([-1.2, 0.42, -0.88], [1.6, 0.8, 0.3], C.pardoO),
    Pz([-2.65, 0.5, 0.45], [1.4, 0.25, 0.25], C.pardo, [0, 0.6, 0]), Pz([-3.2, 0.55, 1.05], [0.5, 0.42, 0.42], C.pardoO),
    ...gualdrapa(0.2, 1.45),
    ...alaPlegada(1, [0.9, 2.25, 0.85]), ...alaPlegada(-1, [0.9, 2.25, -0.85])
  ];
}

/* Vuelca las piezas en la malla: cada caja girada son 6 caras. ang es el rumbo en el plano de la maqueta
   (la dirección (cos ang, sin ang) en X-Z), como el que usan las cajas de plano-3d.js. */
export function dibujarGrifo(THREE, malla, partes, x, y, z, ang, escala = 1) {
  const M = new THREE.Matrix4(), O = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), v = new THREE.Vector3();
  O.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -ang), new THREE.Vector3(escala, escala, escala));
  const esquinas = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
  const caras = [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 1, 0]];
  malla.usar("liso");
  for (const q of partes) {
    E.set(q.r[0], q.r[1], q.r[2], q.o || "XYZ"); Q.setFromEuler(E);
    M.compose(v.set(...q.p), Q, new THREE.Vector3(...q.s)).premultiply(O);
    const P = esquinas.map(([a, b, c]) => new THREE.Vector3(a * 0.5, b * 0.5, c * 0.5).applyMatrix4(M).toArray());
    const col = new THREE.Color(q.c);
    for (const [a, b, c, d] of caras) malla.quad(P[a], P[b], P[c], P[d], col);
  }
}
