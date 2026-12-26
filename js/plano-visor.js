/* =============================================================================
   VISOR DE PLANOS (plano.html?lugar=kigan)
   Dibuja con PlanoGenerador el plano de data/planos/<id>.js y le pone encima los
   nombres de barrio, las salidas de los caminos y los lugares. Los lugares que ya
   conocen los jugadores sacan su texto de las subsecciones de la ficha (con su
   Side); los que tienen lugarId abren esa ficha. Admin tiene un taller para
   cambiar la semilla, el tamaño, la densidad y mover lugares, y copiar el
   resultado para guardarlo en data/planos.
============================================================================= */
(function () {
  "use strict";
  const V = window.PLANO_V || "1";
  const NS = "http://www.w3.org/2000/svg";
  const $ = id => document.getElementById(id);
  const marco = $("plMarco"), svg = $("plSvg"), carga = $("plCarga"), ficha = $("plFicha"), tooltip = $("plTooltip"), lista = $("plLista");
  const idPlano = (new URLSearchParams(location.search).get("lugar") || "kigan").toLowerCase().replace(/[^a-z0-9-]/g, "");

  let plan = null, original = null, modelo = null, W = 1200, H = 850;
  let vista = { x: 0, y: 0, w: 1200 };
  let capaPins = null, capaBarrios = null, capaSalidas = null;
  let activo = null, moverLugares = false;
  const capasVisibles = { barrios: true, conocidos: true, ciudad: true, comercios: true, salidas: true };

  /* ---------- Iconos de los lugares (20×20 centrados en 0,0) ---------- */
  const T = 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"';
  const F = 'fill="currentColor"';
  const GLIFOS = {
    fogata: `<path ${F} d="M0-8.5c1.8 3 4.6 4.6 4.6 8.2A4.6 4.6 0 0 1 0 4.3a4.6 4.6 0 0 1-4.6-4.6c0-2.4 1.5-3.6 2.4-5.2.3 1.6 1 2.4 2 2.9C-.6-4.6-.6-6.4 0-8.5Z"/><path ${T} d="M-7.5 8.5 7.5 5M-7.5 5l15 3.5"/>`,
    circo: `<path ${F} d="M-8.5 8.5V1L0-6.5 8.5 1v7.5Z"/><path d="M-2.6 8.5 0 0l2.6 8.5Z" fill="#f6f0e1" opacity=".85"/><path ${T} d="M0-6.5v-2.6"/><path ${F} d="M0-9.6l4 1.3-4 1.3Z"/>`,
    mansion: `<path ${F} d="M-8.5 8.5V-1l2-3.5 2 3.5v-2.5L0-8l4.5 4.5v2.5l2-3.5 2 3.5v9.5Z"/><path d="M-5.5 2h2v3h-2ZM3.5 2h2v3h-2ZM-1.2 3h2.4v5.5h-2.4Z" fill="#f6f0e1" opacity=".75"/>`,
    arbol: `<path ${F} d="M0-9a6.2 6.2 0 0 1 6 7.6 4.6 4.6 0 0 1-3.6 6.1H1.3V8.5h-2.6V4.7h-1.1a4.6 4.6 0 0 1-3.6-6.1A6.2 6.2 0 0 1 0-9Z"/>`,
    castillo: `<path ${F} d="M-7.5 8V-3.5h2.2v-3.2h2.4v2.1h1.7v-2.1h2.4v2.1h1.7v-2.1h2.4v3.2h2.2V8H2.6V3.2a2.6 2.6 0 0 0-5.2 0V8Z"/>`,
    torre: `<path ${F} d="M-3.6 8.5V-4.2l-1.3-1.4V-9h2v1.5h1.7V-9h2.4v1.5h1.7V-9h2v3.4l-1.3 1.4V8.5Z"/><path d="M-1 -2h2v3h-2Z" fill="#f6f0e1" opacity=".5"/>`,
    calabozo: `<rect x="-7" y="-7" width="14" height="14" rx="1" ${T}/><path ${T} d="M-3.5-7v14M0-7v14M3.5-7v14"/>`,
    trono: `<path ${F} d="M-4.6-8.5h9.2V-.5h1.6v9h-2.3V3.8h-7.8v4.7h-2.3v-9h1.6Z"/>`,
    taberna: `<path ${F} d="M-6.5-4.5h8.6V7.5h-8.6Z"/><path ${T} d="M2.1-2h2.4a2 2 0 0 1 2 2v2.4a2 2 0 0 1-2 2H2.1"/><path ${F} d="M-7.2-4.4c-.6-2.6 1.4-3.6 2.8-3 1-1.7 3.5-1.6 4.3 0 1.6-.8 3.6.4 3 3Z"/>`,
    refugio: `<path ${T} stroke-width="2.2" d="M-8 7 6-7M-6-7 8 7M-8.5 1.5h17"/>`,
    banos: `<path ${T} d="M-8 3.5h16c0 3-3 4.5-8 4.5s-8-1.5-8-4.5Z"/><path ${T} d="M-4 1c-1.6-1.6 1.6-3 0-4.6s1.6-3 0-4.4M0 1c-1.6-1.6 1.6-3 0-4.6s1.6-3 0-4.4M4 1c-1.6-1.6 1.6-3 0-4.6s1.6-3 0-4.4"/>`,
    barrio: `<path ${F} d="M-8 1 0-7l8 8v7.5H2.2V3.4h-4.4v5.1H-8Z"/>`,
    trasgo: `<path ${F} d="M-6.5-4.5h8.6V7.5h-8.6Z"/><path ${T} d="M2.1-2h2.4a2 2 0 0 1 2 2v2.4a2 2 0 0 1-2 2H2.1"/><path d="M-4.6-2.6-2 0l-1.4 1.6L-.6 4" fill="none" stroke="#f6f0e1" stroke-width="1.1" stroke-linecap="round" opacity=".9"/><path ${F} d="M-8.4-6.8-6-4.6-8.6-4.4Z"/>`,
    callejon: `<path ${F} d="M-8.5-8h4.5V8.5h-4.5ZM4-8h4.5V8.5H4Z"/><path ${T} stroke-dasharray="1.6 2.2" d="M0-7.5V8"/>`,
    puerto: `<path ${T} d="M0-5.5V7.8M-3.6-3h7.2M-7 2.2c.4 3.6 3.4 5.6 7 5.6s6.6-2 7-5.6"/><circle cx="0" cy="-7" r="1.8" ${T}/>`,
    astillero: `<path ${F} d="M-8.5 2h17l-3.2 5.6H-5.3Z"/><path ${T} d="M-1-8.5V2M-1-8l6 7H-1"/>`,
    mercado: `<path ${F} d="M-8.5-2.5-6.5-7h13l2 4.5c0 1.4-1.5 2-3 1.2-1.4.9-2.9.9-4.3 0-1.4.9-2.9.9-4.3 0-1.4.9-2.9.9-4.4 0-1.4.8-2.9.2-2.9-1.2Z"/><path ${T} d="M-6.8 0v7.8h13.6V0M-2.5 7.8V3.5h5v4.3"/>`,
    cuartel: `<path ${F} d="M0-8.5 7.2-6v4.4C7.2 3 4.3 6.6 0 8.5c-4.3-1.9-7.2-5.5-7.2-10.1V-6Z"/><path d="M0-5.5v11M-4 -1h8" stroke="#f6f0e1" stroke-width="1.6" stroke-linecap="round" opacity=".85"/>`,
    picadero: `<path ${T} stroke-width="2.6" d="M-5 7.5V-.5a5 5 0 0 1 10 0v8"/><circle cx="-5" cy="2" r=".9" fill="#f6f0e1"/><circle cx="5" cy="2" r=".9" fill="#f6f0e1"/>`,
    nido: `<path ${T} stroke-width="2" d="M-9 1c2.6-5 6.2-5.6 9-1 2.8-4.6 6.4-4 9 1"/><path ${T} d="M-7 6.5c4.4 1.8 9.6 1.8 14 0"/>`,
    templo: `<path ${F} d="M-2.6-1.8h5.2V8.5h-5.2Z"/><path ${F} d="M0-9c2.2 2.4 2.6 4.4 1.6 5.8-.7 1-2.5 1-3.2 0-1-1.4-.6-3.4 1.6-5.8Z"/><path ${T} d="M-6.5 8.5h13"/>`,
    camposanto: `<path ${F} d="M-5.2 8.5V-2.6a5.2 5.2 0 0 1 10.4 0V8.5Z"/><path d="M0-4.2v6.4M-2.4-1.6h4.8" stroke="#f6f0e1" stroke-width="1.4" stroke-linecap="round" opacity=".85"/>`,
    brecha: `<path ${F} d="M-8.5 8V-2.2h2.2v-2.6h2.4v2.6h1.6L-1 1.8l1.6 1.4L-1 8ZM2.4 8 4 3.4 2.6.6 4.2-2.2h.3v-2.6h2.4v2.6h1.6V8Z"/>`,
    faro: `<path ${F} d="M-3.2 8.5-2-3.6h4L3.2 8.5Z"/><path ${F} d="M-2.6-7.6h5.2v3h-5.2Z"/><path ${T} d="M-5-7.2-8.5-8.8M-5-5-8.5-4M5-7.2l3.5-1.6M5-5l3.5 1"/>`,
    forja: `<path ${F} d="M-8.5-4.4H3.2c.2 2 1.8 3 4.9 3.1v2.1H2.4l1 3H6v2.5H-6.6V3.8h2.6l1-3H-4C-6.8.8-8.5-1-8.5-4.4Z"/>`,
    rojo: `<path ${F} d="M-.9-9h1.8v2h-1.8Z"/><path ${F} d="M-4.6-6.4h9.2l-.9 1.6c1.4 1.8 1.4 7.4 0 9.2l.9 1.6h-9.2l.9-1.6c-1.4-1.8-1.4-7.4 0-9.2Z"/><path d="M0-2.6v4" stroke="#f6f0e1" stroke-width="1.3" stroke-linecap="round" opacity=".75"/>`,
    salida: `<path ${F} d="M-6 4 0-6l6 10H2V8h-4V4Z"/>`,
    aljibe: `<rect ${F} x="-8" y="-8" width="16" height="16" rx="1.5"/><path d="M-4-8v16M0-8v16M4-8v16M-8-4h16M-8 0h16M-8 4h16" stroke="#f6f0e1" stroke-width=".9" opacity=".75"/>`,
    moneda: `<ellipse ${F} cx="0" cy="5" rx="7.5" ry="3"/><ellipse ${F} cx="0" cy="1" rx="7.5" ry="3" opacity=".85"/><ellipse ${F} cx="0" cy="-3.2" rx="7.5" ry="3"/><ellipse cx="0" cy="-3.2" rx="3.2" ry="1.2" fill="#f6f0e1" opacity=".7"/>`,
    granero: `<path ${F} d="M-8.5 8.5V-1.5L0-8l8.5 6.5v10Z"/><path d="M-3.5 8.5V2h7v6.5M-3.5 2l7 6.5M3.5 2l-7 6.5" stroke="#f6f0e1" stroke-width="1.1" fill="none" opacity=".85"/>`,
    jardin: `<circle ${F} cx="0" cy="-2.5" r="6.5"/><path ${F} d="M-1.2 3h2.4v5.5h-2.4Z"/><path ${T} d="M-7 8.5h14"/>`,
    estandarte: `<path ${T} stroke-width="1.6" d="M-5-9V9"/><path ${F} d="M-4.2-8.2H7l-2.6 4 2.6 4H-4.2Z"/>`,
    puerta: `<path ${F} d="M-8 8.5V-2a8 8 0 0 1 16 0v10.5Z"/><path d="M-4.5 8V0h9v8M-4.5 3h9M-4.5 6h9M0 0v3M-2 3v3M2 3v3" stroke="#f6f0e1" stroke-width="1" fill="none" opacity=".85"/>`,
    memorial: `<path ${F} d="M-8.5-6h17v14h-17Z"/><path d="M-6-2.5h12M-6 0.5h9M-6 3.5h11" stroke="#f6f0e1" stroke-width="1.1" opacity=".85"/><path ${T} d="M-9.5 8.5h19"/>`,
    panaderia: `<path ${F} d="M-8.5 3c0-5.5 4-8.5 8.5-8.5s8.5 3 8.5 8.5c0 2.6-2.6 3.6-8.5 3.6s-8.5-1-8.5-3.6Z"/><path d="M-4-3.5l2 3M0-4.5l2 3M4-3.5l2 3" stroke="#f6f0e1" stroke-width="1.3" stroke-linecap="round" opacity=".85"/>`,
    posada: `<path ${F} d="M-9 2.5h18v4h-18Z"/><path ${F} d="M-9-6h2.4V8.5H-9ZM6.6 1h2.4v7.5H6.6Z"/><rect ${F} x="-5.5" y="-2" width="5" height="3.2" rx="1.4"/>`,
    sastreria: `<circle ${T} cx="-4.5" cy="5" r="2.8"/><circle ${T} cx="4.5" cy="5" r="2.8"/><path ${T} d="M-2.6 3 5-8.5M2.6 3-5-8.5"/>`,
    carniceria: `<path ${F} d="M-8-4.5h11.5V3H-8Z"/><path ${T} stroke-width="2.4" d="M3.5-1h5"/><circle cx="-4.5" cy="-1" r="1.2" fill="#f6f0e1"/>`,
    botica: `<path ${F} d="M-2.4-9h4.8v2.4H1.8v3.2c3 1.2 5 3.8 5 7 0 4-3.2 5.8-6.8 5.8s-6.8-1.8-6.8-5.8c0-3.2 2-5.8 5-7v-3.2h-.6Z"/><path d="M-4.5 3h9" stroke="#f6f0e1" stroke-width="1.2" opacity=".8"/>`,
    empeno: `<path ${F} d="M-3.4-8.5h6.8l-1.6 3c4.4 1.4 7 5 7 9 0 3.4-3.3 5-8.8 5s-8.8-1.6-8.8-5c0-4 2.6-7.6 7-9Z"/><path d="M0-1v7M-2 1h3a1.4 1.4 0 0 1 0 2.8H-1.6a1.4 1.4 0 0 0 0 2.8H2" stroke="#f6f0e1" stroke-width="1" fill="none" opacity=".85"/>`,
    libreria: `<path ${F} d="M-8.5-7.5c3-1 6-.6 8 1 2-1.6 5-2 8-1V7c-3-1-6-.6-8 1-2-1.6-5-2-8-1Z"/><path d="M0-6.2V7.6" stroke="#f6f0e1" stroke-width="1.1"/>`,
    escribania: `<path ${F} d="M8.5-9C1.5-7.5-3.5-2.5-5.5 4.5l1.6.6C-1 0 3-3.5 6.5-5.5 4.5-3 1.6-.5-1 2.5 4 1 7.6-3.5 8.5-9Z"/><path ${T} d="M-5.8 4.5-7.5 9M-8 9h9"/>`,
    pescaderia: `<path ${F} d="M-9 0c3.5-5 9-6 13.5-1.5L9-4.5V4.5L4.5 1.5C0 6-5.5 5-9 0Z"/><circle cx="-4.5" cy="-.8" r="1.1" fill="#f6f0e1"/>`,
    especiero: `<path ${F} d="M-7 -1h14l-1.6 8.5h-10.8Z"/><path ${F} d="M-5.5-4.5c1-3.5 4-4.8 5.5-4.8s4.5 1.3 5.5 4.8Z" opacity=".75"/><path ${T} d="M2.5-1 8-8"/>`,
    joyeria: `<path ${F} d="M-8-2.5-4.5-7.5h9L8-2.5 0 8.5Z"/><path d="M-8-2.5H8M-3-2.5 0 8.5 3-2.5M-4.5-7.5-3-2.5M4.5-7.5 3-2.5" stroke="#f6f0e1" stroke-width=".9" fill="none" opacity=".8"/>`,
    carpinteria: `<path ${F} d="M-9 2 6.5-6.5 8.5-3-6 5.5Z"/><path d="M-6.5 4l1-1.6M-3.8 2.5l1-1.6M-1.1 1l1-1.6M1.6-.5l1-1.6M4.3-2l1-1.6" stroke="#f6f0e1" stroke-width=".9"/><path ${F} d="M-9 2-6 5.5-8.6 8-11.4 4.6Z"/>`,
    cereria: `<path ${F} d="M-6.5-2h3.6v10.5h-3.6ZM-1.8-4.5h3.6v13h-3.6ZM2.9-1h3.6v9.5H2.9Z"/><path ${F} d="M-4.7-7.5c1 1.2 1.2 2.4.3 3-.6.4-1.2 0-1.2-.6 0-.8.5-1.4.9-2.4ZM0-9.5c1 1.2 1.2 2.4.3 3-.6.4-1.2 0-1.2-.6 0-.8.5-1.4.9-2.4ZM4.7-6c1 1.2 1.2 2.4.3 3-.6.4-1.2 0-1.2-.6 0-.8.5-1.4.9-2.4Z"/>`,
    mortajas: `<path ${F} d="M-7-8.5h14l-2 17h-10Z"/><path d="M-4.5-4.5h9M-4-1h8M-3.5 2.5h7" stroke="#f6f0e1" stroke-width="1" opacity=".75"/>`,
    curtiduria: `<path ${F} d="M-6.5-8.5 0-6.5l6.5-2-1 5 3 3-3 3 1 6-6.5-2-6.5 2 1-6-3-3 3-3Z"/>`,
    armeria: `<path ${F} d="M7.5-9 8.5-8 -2 2.5-3.5 1Z"/><path ${T} stroke-width="2" d="M-6.5-.5 0 6M-5 5-8.5 8.5"/>`,
    garito: `<rect ${F} x="-8" y="-6" width="10" height="10" rx="1.8" transform="rotate(-12)"/><rect ${F} x="1" y="-2" width="8" height="8" rx="1.6" transform="rotate(14)" opacity=".8"/><circle cx="-4.5" cy="-2.5" r="1.1" fill="#f6f0e1"/><circle cx="-1.5" cy="1" r="1.1" fill="#f6f0e1"/>`,
    cordeleria: `<circle ${T} r="7.5"/><circle ${T} r="4.6"/><circle ${T} r="1.8"/><path ${T} d="M7.5 0 9.5 8"/>`,
    toneleria: `<path ${F} d="M-6-8.5h12c2 3 2 14 0 17H-6c-2-3-2-14 0-17Z"/><path d="M-7.4-3.5h14.8M-7.4 3.5h14.8" stroke="#f6f0e1" stroke-width="1.2" opacity=".8"/>`
  };
  const COMERCIOS = {
    panaderia: ["Panadería", "panaderia"], taberna: ["Taberna", "taberna"], posada: ["Posada", "posada"], sastreria: ["Sastrería", "sastreria"],
    carniceria: ["Carnicería", "carniceria"], botica: ["Botica", "botica"], empeno: ["Casa de empeños", "empeno"], libreria: ["Librería", "libreria"],
    escribania: ["Escribanía", "escribania"], pescaderia: ["Pescadería", "pescaderia"], especiero: ["Especiero", "especiero"], joyeria: ["Joyería", "joyeria"],
    carpinteria: ["Carpintería", "carpinteria"], cereria: ["Cerería", "cereria"], mortajas: ["Taller de mortajas", "mortajas"], herreria: ["Herrería", "forja"],
    curtiduria: ["Curtiduría", "curtiduria"], armeria: ["Armería", "armeria"], establo: ["Establo", "picadero"], garito: ["Garito de juego", "garito"],
    "casa-de-citas": ["Casa de citas", "rojo"], cordeleria: ["Cordelería", "cordeleria"], toneleria: ["Tonelería", "toneleria"]
  };
  const glifo = (icono, extra) => `<svg viewBox="-11 -11 22 22" ${extra || ""} aria-hidden="true"><circle r="10.4" fill="#f6f0e1" stroke="#2f2c36" stroke-width="1.2"/><g style="color:#2f2c36">${GLIFOS[icono] || GLIFOS.barrio}</g></svg>`;

  /* ---------- Datos de los lugares ---------- */
  const fichaLugar = id => (typeof ALL_ENTRIES !== "undefined" ? ALL_ENTRIES : []).find(e => e.id === id) || null;
  const puedeVerSub = sub => { const ambos = typeof veAmbosLados === "function" && veAmbosLados(); const lado = typeof ladoActual === "function" ? ladoActual() : null; return ambos || (!!lado && String(sub.lado || "").includes(lado)); };
  function infoLugar(l) {
    const base = (l.de || plan.lugarId) ? fichaLugar(l.de || plan.lugarId) : null;   // l.de: la subsección es de otra ficha
    if (l.lado && !l.subseccion && !puedeVerSub(l)) return null;                       // lugares propios de un Side
    if (l.subseccion) {
      const subs = (base && base.subsecciones) || [];
      const s = subs.find(x => x.titulo === l.subseccion);
      if (!s || !puedeVerSub(s)) return null;
      const extra = (l.tambien || []).map(t => subs.find(x => x.titulo === t)).filter(x => x && puedeVerSub(x));
      return { nombre: l.nombre || s.titulo, texto: s.texto + extra.map(x => `<h5>${x.titulo}</h5>${x.texto}`).join(""), conocido: true };
    }
    if (l.lugarId) {
      const e = fichaLugar(l.lugarId);
      if (!e || (typeof entryEsVisible === "function" && !entryEsVisible(e))) return null;
      return { nombre: l.nombre || e.title, texto: `<p>${e.summary || ""}</p>`, ficha: e, conocido: false };
    }
    if (l.barrio) {
      const b = (plan.barrios || []).find(x => x.id === l.barrio);
      if (!b) return null;
      return { nombre: l.nombre || b.nombre, texto: b.texto || "", conocido: false };
    }
    return { nombre: l.nombre, texto: l.texto || "", conocido: !!l.lado };
  }
  // el plano se dibuja entero para todos (construcciones, claros y senderos son parte del lugar);
  // lo que depende del Side son los pines y sus textos, que filtra infoLugar
  const planVisible = () => plan;
  const esBosque = () => plan && plan.tipo === "bosque";
  const generadorPropio = () => plan && (plan.tipo === "bosque" || plan.tipo === "fosa" || plan.tipo === "anillos");   // sin tamaño, densidad ni costa: solo cuenta la semilla

  /* ---------- Utilidades ---------- */
  function el(tag, attrs, padre) { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (padre) padre.appendChild(n); return n; }
  function cargarScript(src) { return new Promise((ok, mal) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => mal(new Error("No se pudo cargar " + src)); document.head.appendChild(s); }); }
  function ruidoPapel() {
    try {
      const c = document.createElement("canvas"); c.width = c.height = 160; const x = c.getContext("2d"); const d = x.createImageData(160, 160);
      let s = 12345; const r = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
      for (let i = 0; i < d.data.length; i += 4) { const v = r(); d.data[i] = 90; d.data[i + 1] = 70; d.data[i + 2] = 40; d.data[i + 3] = v < .5 ? Math.round(v * 34) : Math.round((1 - v) * 10); }
      x.putImageData(d, 0, 0); return c.toDataURL("image/png");
    } catch (_) { return null; }
  }
  const RUIDO = ruidoPapel();
  const proporcion = () => { const r = marco.getBoundingClientRect(); return r.height / Math.max(1, r.width); };
  const altoDe = w => w * proporcion();
  const anchoEntero = () => { const p = proporcion(); return Math.max(W, H / p); };
  const minW = () => Math.max(160, W / 13);

  /* ---------- Vista: zoom y arrastre ---------- */
  function limitar() {
    const maxW = anchoEntero() * 1.02;
    vista.w = Math.min(maxW, Math.max(minW(), vista.w));
    const h = altoDe(vista.w);
    const mx = Math.max(0, (vista.w - W) / 2), my = Math.max(0, (h - H) / 2);
    vista.x = Math.min(W - vista.w + mx, Math.max(-mx, vista.x));
    vista.y = Math.min(H - h + my, Math.max(-my, vista.y));
  }
  let pedido = false, fija = null, temporizador = null;
  function aplicarVista() {
    limitar();
    clearTimeout(temporizador); fija = { ...vista }; svg.style.transform = "";
    svg.setAttribute("viewBox", `${vista.x.toFixed(2)} ${vista.y.toFixed(2)} ${vista.w.toFixed(2)} ${altoDe(vista.w).toFixed(2)}`);
    // los lugares y las salidas mantienen su tamaño en pantalla
    const r = marco.getBoundingClientRect(), k = vista.w / Math.max(1, r.width);
    const kp = Math.min(2.2, k * 1.12);
    if (capaPins) for (const g of capaPins.children) g.setAttribute("transform", `translate(${g.dataset.x} ${g.dataset.y}) scale(${kp.toFixed(3)})`);
    if (capaTiendas) for (const g of capaTiendas.children) g.setAttribute("transform", `translate(${g.dataset.x} ${g.dataset.y}) scale(${Math.min(1.4, k * 1.3).toFixed(3)})`);
    const fr = vista.w / anchoEntero(), nivel = fr > 0.5 ? 1 : fr > 0.2 ? 2 : 3;
    if (svg.dataset.nivel !== String(nivel)) { svg.dataset.nivel = nivel; svg.classList.remove("pl-z1", "pl-z2", "pl-z3"); svg.classList.add("pl-z" + nivel); }
    if (capaSalidas) { const ks = Math.min(1.5, k); for (const g of capaSalidas.children) { const media = (+g.dataset.ancho / 2 + 6) * ks, alto = 17 * ks; const x = Math.min(W - media, Math.max(media, +g.dataset.x)), y = Math.min(H - alto, Math.max(alto, +g.dataset.y)); g.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${ks.toFixed(3)})`); } }
    // nombres de barrio: al acercarse mantienen su tamaño en pantalla (no crecen con el plano)
    if (capaBarrios) { const kf = anchoEntero() / Math.max(1, r.width), sb = Math.min(1, (k / kf) * 1.7); for (const g of capaBarrios.children) g.setAttribute("transform", `translate(${g.dataset.x} ${g.dataset.y}) scale(${sb.toFixed(3)})`); }
    actualizarEscala(k);
    if (activo) colocarTooltip();
  }
  /* Durante el arrastre y la rueda solo se mueve la imagen ya dibujada (barato); al parar se vuelve a fijar el viewBox */
  function vistaRapida() {
    limitar();
    if (!fija) return aplicarVista();
    const r = marco.getBoundingClientRect(), u = r.width / vista.w, s = fija.w / vista.w;
    svg.style.transform = `translate3d(${((fija.x - vista.x) * u).toFixed(1)}px, ${((fija.y - vista.y) * u).toFixed(1)}px, 0) scale(${s.toFixed(4)})`;
    actualizarEscala(vista.w / Math.max(1, r.width));
    clearTimeout(temporizador); temporizador = setTimeout(aplicarVista, 160);
  }
  function pedirVista() { if (pedido) return; pedido = true; requestAnimationFrame(() => { pedido = false; vistaRapida(); }); }
  function aPlano(cx, cy) { const r = marco.getBoundingClientRect(); return [vista.x + (cx - r.left) / r.width * vista.w, vista.y + (cy - r.top) / r.height * altoDe(vista.w)]; }
  function zoomEn(cx, cy, f) { const [px, py] = aPlano(cx, cy); const r = marco.getBoundingClientRect(); const nw = Math.min(anchoEntero() * 1.02, Math.max(minW(), vista.w / f)); vista = { x: px - (cx - r.left) / r.width * nw, y: py - (cy - r.top) / r.height * altoDe(nw), w: nw }; pedirVista(); }
  let anim = null;
  function animarA(obj, ms) {
    const a = { ...vista }, t0 = performance.now(); ms = ms || 450; cancelAnimationFrame(anim);
    const paso = t => { const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3); vista = { x: a.x + (obj.x - a.x) * e, y: a.y + (obj.y - a.y) * e, w: a.w + (obj.w - a.w) * e }; if (k < 1) { vistaRapida(); anim = requestAnimationFrame(paso); } else aplicarVista(); };
    anim = requestAnimationFrame(paso);
  }
  function verTodo(animado) { const w = anchoEntero(), h = altoDe(w), obj = { x: (W - w) / 2, y: (H - h) / 2, w }; if (animado) animarA(obj); else { vista = obj; aplicarVista(); } }
  function centrarEn(x, y, w) { const ww = Math.min(w || vista.w, vista.w); animarA({ x: x - ww / 2, y: y - altoDe(ww) / 2, w: ww }); }
  function actualizarEscala(k) {
    const caja = $("plEscala"); if (!caja || !plan) return;
    const mpu = plan.metrosPorUnidad || 1.5, metrosPx = k * mpu; // metros por píxel de pantalla
    const objetivo = 110 * metrosPx, base = Math.pow(10, Math.floor(Math.log10(objetivo))), pasos = [1, 2, 2.5, 5, 10];
    let m = base; for (const p of pasos) if (p * base <= objetivo) m = p * base;
    caja.querySelector(".pl-escala-barra").style.width = (m / metrosPx).toFixed(0) + "px";
    caja.querySelector(".pl-escala-texto").textContent = m >= 1000 ? (m / 1000) + " km" : m + " m";
  }

  /* ---------- Construcción del dibujo ---------- */
  function dibujar(conservarVista) {
    const t0 = performance.now();
    modelo = PlanoGenerador.generar(planVisible());
    W = plan.ancho; H = plan.alto;
    svg.innerHTML = PlanoGenerador.svg(modelo, { ruido: RUIDO });
    // símbolos de los iconos
    const defs = svg.querySelector("defs");
    for (const [k, v] of Object.entries(GLIFOS)) { const s = el("symbol", { id: "plg-" + k, viewBox: "-11 -11 22 22", overflow: "visible" }, defs); s.innerHTML = v; }
    pintarMar(); pintarBarrios(); pintarSalidas(); pintarComercios(); pintarLugares(); pintarLista();
    if (!conservarVista) verTodo(false); else aplicarVista();
    aplicarCapas();
    marco.classList.add("pl-listo"); carga.classList.add("pl-oculto");
    if (window.PLANO_DEPURAR) console.log("plano", Math.round(performance.now() - t0) + " ms", modelo.edificios.length + " edificios");
  }
  function pintarBarrios() {
    capaBarrios = el("g", { class: "pl-capa-barrios" }, svg);
    for (const b of modelo.etiquetasBarrio) {
      const g = el("g", { class: "pl-barrio" + (b.zona === "fuera" ? " pl-fuera" : ""), "data-id": b.id, "data-x": b.x.toFixed(1), "data-y": b.y.toFixed(1) }, capaBarrios);
      const base = W / 1200, tam = b.zona === "fuera" ? 13 * base : Math.min(19, Math.max(14, b.ancho / 16)) * base;
      const largo = b.nombre.length * tam * 0.78;
      if (b.texto) {
        const r = el("rect", { class: "pl-barrio-clic", x: -largo / 2 - 6, y: -tam, width: largo + 12, height: tam * 1.5, tabindex: "0", role: "button", "aria-label": b.nombre }, g);
        r.addEventListener("click", ev => { ev.stopPropagation(); abrirBarrio(b); });
        r.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); abrirBarrio(b); } });
      }
      const t = el("text", { x: 0, y: 0, "text-anchor": "middle", "font-size": tam }, g); t.textContent = b.nombre;
    }
  }
  function pintarMar() {
    const g = el("g", { class: "pl-capa-mar" }, svg);
    for (const m of plan.etiquetasMar || []) { const t = el("text", { x: m.x, y: m.y, "text-anchor": "middle", "font-size": m.tam || 22, class: "pl-mar-texto", transform: m.giro ? `rotate(${m.giro} ${m.x} ${m.y})` : "" }, g); t.textContent = m.texto; }
  }
  function abrirBarrio(b) { mostrarFicha({ nombre: b.nombre, texto: b.texto, tipo: "Barrio" }, "barrio", null); }
  function pintarSalidas() {
    capaSalidas = el("g", { class: "pl-capa-salidas" }, svg);
    for (const s of modelo.salidas) {
      if (!s.punto) continue;
      const e = s.lugarId ? fichaLugar(s.lugarId) : null;
      if (e && typeof entryEsVisible === "function" && !entryEsVisible(e)) continue;
      // dentro del marco, un poco hacia el interior
      const x = s.punto[0], y = s.punto[1];
      const ancho = Math.max(s.destino.length, (s.nombre || "").length * 0.85) * 6.2 + 30;
      const g = el("g", { class: "pl-salida", tabindex: "0", role: "button", "aria-label": `${s.destino} (${s.nombre})`, "data-x": x.toFixed(1), "data-y": y.toFixed(1), "data-ancho": ancho.toFixed(1) }, capaSalidas);
      el("rect", { x: -ancho / 2, y: -15, width: ancho, height: 30, rx: 2 }, g);
      const flecha = el("path", { d: "M-5 3 0-5 5 3 2 3 2 7-2 7-2 3Z", transform: `translate(${(-ancho / 2 + 12).toFixed(1)} -1) rotate(${(s.angulo * 180 / Math.PI + 90).toFixed(0)})` }, g);
      void flecha;
      const t1 = el("text", { x: 6, y: -2, "text-anchor": "middle" }, g); t1.textContent = s.destino;
      const t2 = el("text", { x: 6, y: 10, "text-anchor": "middle", class: "pl-salida-camino" }, g); t2.textContent = (s.nombre || "").toUpperCase();
      const abrir = () => { if (e && typeof openEntryModal === "function") openEntryModal(e); };
      g.addEventListener("click", ev => { ev.stopPropagation(); abrir(); });
      g.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); abrir(); } });
    }
  }
  function posicion(l) {
    let p = null;
    if (l.en && modelo) {
      if (l.en === "castillo" && modelo.fortaleza) p = modelo.fortaleza.centro;
      else if (l.en === "brecha" && modelo.brecha) p = modelo.brecha;
      else if (l.en.startsWith("recinto:") && modelo.recinto) { const R = modelo.recinto, q = l.en.slice(8); p = q === "jardines" ? R.jardinCentro : q === "trono" ? R.salaTrono : q === "puerta" ? ((R.puertas.find(x => x.principal) || {}).p || R.centro) : R.palacioCentro; }
      else if (l.en.startsWith("monumento:")) { const mo = modelo.monumentos.find(x => x.id === l.en.slice(10)); if (mo && mo.centro) p = mo.centro; }
      else if (l.en.startsWith("sitio:") && modelo.sitios) { const s = modelo.sitios.find(x => x.id === l.en.slice(6)); if (s) p = s.centro; }
      else if (l.en.startsWith("hundimiento:") && modelo.construcciones) { const c = modelo.construcciones.find(x => x.sitio === l.en.slice(12) && x.hundimiento); if (c) p = c.hundimiento; }
      else if (l.en.startsWith("barrio:")) { const id = l.en.slice(7); const cs = modelo.celdas.filter(c => c.barrio === id && c.zona !== "mar"); if (cs.length) { let sx = 0, sy = 0, sa = 0; cs.forEach(c => { sx += c.centro[0] * c.area; sy += c.centro[1] * c.area; sa += c.area; }); p = [sx / sa, sy / sa]; } }
    }
    if (!p) p = [l.x || 0, l.y || 0];
    return [p[0] + (l.en ? (l.dx || 0) : 0), p[1] + (l.en ? (l.dy || 0) : 0)];
  }
  const nombreBarrio = pt => { const id = modelo && modelo.barrioEn(pt); const b = id && (plan.barrios || []).find(x => x.id === id); return b ? b.nombre : ""; };
  const visibles = () => plan.lugares.map(l => ({ l, info: infoLugar(l) })).filter(x => x.info);
  function pintarLugares() {
    capaPins = el("g", { class: "pl-capa-pins" }, svg);
    for (const { l, info } of visibles()) {
      const [px, py] = posicion(l); l._x = px; l._y = py;
      const g = el("g", { class: "pl-pin" + (info.conocido ? " pl-conocido" : "") + (l.icono === "rojo" ? " pl-rojo" : "") + " pl-nivel" + (info.conocido ? 1 : (l.nivel || 1)), tabindex: "0", role: "button", "aria-label": info.nombre, "data-id": l.id, "data-x": px.toFixed(1), "data-y": py.toFixed(1) }, capaPins);
      el("circle", { class: "pl-pin-sombra", cx: 1.2, cy: 1.6, r: 10.4 }, g);
      if (info.conocido) el("circle", { class: "pl-pin-anillo", r: 13.2 }, g);
      el("circle", { class: "pl-pin-fondo", r: 10.4 }, g);
      const u = el("use", { href: "#plg-" + (l.icono || "barrio"), x: -11, y: -11, width: 22, height: 22, class: "pl-pin-glifo" }, g);
      if (l.icono === "rojo") u.setAttribute("style", info.conocido ? "" : "color:#a3302a");
      g.addEventListener("pointerenter", () => mostrarTooltip(g, info.nombre));
      g.addEventListener("pointerleave", ocultarTooltip);
      g.addEventListener("click", ev => { ev.stopPropagation(); if (arrastrePin.movido) return; abrirLugar(l.id, false); });
      g.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); abrirLugar(l.id, false); } });
      g.addEventListener("pointerdown", ev => empezarArrastrePin(ev, g, l));
    }
  }
  let capaTiendas = null;
  function pintarComercios() {
    capaTiendas = el("g", { class: "pl-capa-tiendas" }, svg);
    for (const t of modelo.establecimientos) {
      const c = COMERCIOS[t.tipo]; if (!c) continue;
      const g = el("g", { class: "pl-tienda", tabindex: "-1", "data-id": t.id, "data-x": t.x.toFixed(1), "data-y": t.y.toFixed(1), "aria-label": c[0] }, capaTiendas);
      el("circle", { r: 7.2, class: "pl-tienda-fondo" }, g);
      el("use", { href: "#plg-" + c[1], x: -6.8, y: -6.8, width: 13.6, height: 13.6 }, g);
      g.addEventListener("pointerenter", () => mostrarTooltip(g, c[0]));
      g.addEventListener("pointerleave", ocultarTooltip);
      g.addEventListener("click", ev => { ev.stopPropagation(); const b = (plan.barrios || []).find(x => x.id === t.barrio); mostrarFicha({ nombre: c[0], tipo: "Comercio" + (b ? " · " + b.nombre : ""), texto: (plan.textosComercios && plan.textosComercios[t.id]) || "<p>Un comercio del barrio. Todavía no tiene historia propia.</p>" }, c[1], null); });
    }
  }
  function pintarLista() {
    const vis = visibles();
    const conocidos = vis.filter(x => x.info.conocido), resto = vis.filter(x => !x.info.conocido);
    const item = ({ l, info }) => `<button type="button" class="pl-item" data-id="${l.id}">${glifo(l.icono)}<span>${info.nombre}</span></button>`;
    lista.innerHTML =
      `<p class="pl-grupo">Lugares conocidos</p>` + (conocidos.length ? conocidos.map(item).join("") : `<p class="pl-vacio">${typeof ladoActual === "function" && !ladoActual() && !(typeof veAmbosLados === "function" && veAmbosLados()) ? `Inicia sesión para ver lo que tu grupo conoce ${esBosque() ? "del bosque" : "de la ciudad"}.` : "Todavía nada."}</p>`) +
      `<p class="pl-grupo">${esBosque() ? "El bosque" : "La ciudad"}</p>` + resto.map(item).join("") +
      (esBosque() ? "" : `<p class="pl-grupo">Comercios</p><p class="pl-vacio">${modelo.establecimientos.length} comercios repartidos por los barrios. Acércate para verlos.</p>`);
    lista.querySelectorAll(".pl-item").forEach(b => b.addEventListener("click", () => abrirLugar(b.dataset.id, true)));
  }

  /* ---------- Ficha, tooltip ---------- */
  let tooltipNodo = null;
  function mostrarTooltip(nodo, texto) { tooltipNodo = nodo; tooltip.textContent = texto; tooltip.classList.add("visible"); colocarTooltip(); }
  function ocultarTooltip() { tooltipNodo = null; tooltip.classList.remove("visible"); }
  function colocarTooltip() {
    if (!tooltipNodo) return; const r = tooltipNodo.getBoundingClientRect(), m = marco.getBoundingClientRect();
    tooltip.style.left = (r.left + r.width / 2 - m.left) + "px"; tooltip.style.top = (r.top - m.top) + "px";
  }
  function abrirLugar(id, centrar) {
    const l = plan.lugares.find(x => x.id === id); if (!l) return; const info = infoLugar(l); if (!info) return;
    capaPins.querySelectorAll(".pl-pin").forEach(g => g.classList.toggle("pl-activo", g.dataset.id === id));
    lista.querySelectorAll(".pl-item").forEach(b => b.classList.toggle("pl-activo", b.dataset.id === id));
    const nb = nombreBarrio([l._x, l._y]);
    const tipo = (info.conocido ? "Lugar conocido" : (l.lugarId ? "Tiene su propia ficha" : (l.barrio ? "Barrio" : (esBosque() ? "Lugar del bosque" : "Lugar de la ciudad")))) + (nb && !l.barrio ? " · " + nb : "");
    mostrarFicha({ nombre: info.nombre, texto: info.texto, tipo }, l.icono, info.ficha || null);
    if (centrar) {
      centrarEn(l._x, l._y, Math.min(vista.w, W * 0.22));
      const g = capaPins.querySelector(`[data-id="${id}"]`); if (g) { g.classList.remove("pl-destello"); void g.getBBox(); g.classList.add("pl-destello"); }
    }
  }
  function mostrarFicha(info, icono, entrada) {
    ficha.innerHTML = `<button class="pl-ficha-cerrar" type="button" aria-label="Cerrar">×</button>
      <div class="pl-ficha-cabeza">${glifo(icono)}<div><h4>${info.nombre}</h4><p class="pl-ficha-tipo">${info.tipo || ""}</p></div></div>
      <div class="pl-ficha-texto">${info.texto || "<p><em>Sin descripción todavía.</em></p>"}</div>
      <div class="pl-ficha-acciones">${entrada ? `<button type="button" data-accion="ficha">Abrir la ficha de ${entrada.title}</button>` : ""}</div>`;
    ficha.hidden = false;
    ficha.querySelector(".pl-ficha-cerrar").addEventListener("click", cerrarFicha);
    const b = ficha.querySelector('[data-accion="ficha"]'); if (b) b.addEventListener("click", () => { if (typeof openEntryModal === "function") openEntryModal(entrada); });
  }
  function cerrarFicha() { ficha.hidden = true; capaPins && capaPins.querySelectorAll(".pl-activo").forEach(g => g.classList.remove("pl-activo")); lista.querySelectorAll(".pl-activo").forEach(g => g.classList.remove("pl-activo")); }

  /* ---------- Capas ---------- */
  function aplicarCapas() {
    if (capaBarrios) capaBarrios.classList.toggle("pl-oculto-capa", !capasVisibles.barrios);
    if (capaSalidas) capaSalidas.classList.toggle("pl-oculto-capa", !capasVisibles.salidas);
    if (capaPins) capaPins.querySelectorAll(".pl-pin").forEach(g => g.classList.toggle("pl-oculto-capa", g.classList.contains("pl-conocido") ? !capasVisibles.conocidos : !capasVisibles.ciudad));
    if (capaTiendas) capaTiendas.classList.toggle("pl-oculto-capa", !capasVisibles.comercios);
  }

  /* ---------- Interacción con el puntero ---------- */
  const punteros = new Map(); let arrastre = null, pellizco = null;
  const arrastrePin = { g: null, l: null, movido: false };
  function empezarArrastrePin(ev, g, l) {
    if (!moverLugares) return;
    ev.stopPropagation(); arrastrePin.g = g; arrastrePin.l = l; arrastrePin.movido = false; g.setPointerCapture(ev.pointerId);
    const mover = e => { const [x, y] = aPlano(e.clientX, e.clientY); l.x = Math.round(x); l.y = Math.round(y); delete l.en; delete l.dx; delete l.dy; l._x = l.x; l._y = l.y; g.dataset.x = l.x; g.dataset.y = l.y; arrastrePin.movido = true; pedirVista(); };
    const soltar = () => { g.removeEventListener("pointermove", mover); g.removeEventListener("pointerup", soltar); setTimeout(() => { arrastrePin.movido = false; }, 0); avisoTaller("Lugar movido. Copia los datos para guardarlo."); };
    g.addEventListener("pointermove", mover); g.addEventListener("pointerup", soltar);
  }
  marco.addEventListener("pointerdown", ev => {
    if (ev.target.closest(".pl3d")) return;
    if (ev.button !== 0 && ev.pointerType === "mouse") return;
    if (ev.target.closest(".pl-controles, .pl-capas, .pl-ficha")) return;
    punteros.set(ev.pointerId, [ev.clientX, ev.clientY]);   // la captura se pide solo al empezar a arrastrar: si no, el clic no llega a los lugares
    if (punteros.size === 1) arrastre = { x: ev.clientX, y: ev.clientY, v: { ...vista }, movido: false };
    else if (punteros.size === 2) { try { marco.setPointerCapture(ev.pointerId); } catch (_) {} const [a, b] = [...punteros.values()]; pellizco = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), w: vista.w }; arrastre = null; }
  });
  marco.addEventListener("pointermove", ev => {
    if (!punteros.has(ev.pointerId)) return;
    punteros.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (pellizco && punteros.size === 2) { const [a, b] = [...punteros.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); zoomEn((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (vista.w / (pellizco.w * pellizco.d / Math.max(1, d)))); return; }
    if (!arrastre) return;
    const r = marco.getBoundingClientRect(), dx = (ev.clientX - arrastre.x) / r.width * arrastre.v.w, dy = (ev.clientY - arrastre.y) / r.height * altoDe(arrastre.v.w);
    if (!arrastre.movido && Math.abs(ev.clientX - arrastre.x) + Math.abs(ev.clientY - arrastre.y) > 4) { arrastre.movido = true; marco.classList.add("pl-arrastrando"); ocultarTooltip(); try { marco.setPointerCapture(ev.pointerId); } catch (_) {} }
    vista.x = arrastre.v.x - dx; vista.y = arrastre.v.y - dy; pedirVista();
  });
  const finPuntero = ev => { punteros.delete(ev.pointerId); if (punteros.size < 2) pellizco = null; if (!punteros.size) { marco.classList.remove("pl-arrastrando"); setTimeout(() => { arrastre = null; }, 0); } };
  marco.addEventListener("pointerup", finPuntero); marco.addEventListener("pointercancel", finPuntero);
  marco.addEventListener("click", ev => { if (ev.target.closest(".pl3d-lugar")) return; if (arrastre && arrastre.movido) return; if (!ev.target.closest(".pl-pin, .pl-salida, .pl-ficha, .pl-controles, .pl-capas, .pl-barrio-clic")) { cerrarFicha(); } });
  marco.addEventListener("wheel", ev => { if (ev.target.closest(".pl3d")) return; ev.preventDefault(); zoomEn(ev.clientX, ev.clientY, Math.exp(-ev.deltaY * 0.0016)); }, { passive: false });
  marco.addEventListener("keydown", ev => {
    if (ev.target !== marco) return;
    const r = marco.getBoundingClientRect(), paso = vista.w * 0.12;
    const acc = { ArrowLeft: () => { vista.x -= paso; }, ArrowRight: () => { vista.x += paso; }, ArrowUp: () => { vista.y -= paso; }, ArrowDown: () => { vista.y += paso; }, "+": () => zoomEn(r.left + r.width / 2, r.top + r.height / 2, 1.3), "-": () => zoomEn(r.left + r.width / 2, r.top + r.height / 2, 1 / 1.3), Escape: cerrarFicha };
    if (acc[ev.key]) { ev.preventDefault(); acc[ev.key](); pedirVista(); }
  });
  window.addEventListener("resize", () => { if (modelo) pedirVista(); });

  let tresD = null;
  /* ---------- Controles ---------- */
  function botonZoom(f) { const r = marco.getBoundingClientRect(); const cx = vista.x + vista.w / 2, cy = vista.y + altoDe(vista.w) / 2; const nw = Math.min(anchoEntero() * 1.02, Math.max(minW(), vista.w / f)); animarA({ x: cx - nw / 2, y: cy - altoDe(nw) / 2, w: nw }, 260); void r; }
  $("plMas").addEventListener("click", () => tresD ? tresD.acercar(1.5) : botonZoom(1.5));
  $("plMenos").addEventListener("click", () => tresD ? tresD.acercar(1 / 1.5) : botonZoom(1 / 1.5));
  $("plInicio").addEventListener("click", () => tresD ? tresD.inicio() : verTodo(true));
  $("plPantalla").addEventListener("click", () => {
    const on = !marco.classList.contains("pl-pantalla");
    if (on && marco.requestFullscreen) marco.requestFullscreen().catch(() => {}); else if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    marco.classList.toggle("pl-pantalla", on); $("plPantalla").setAttribute("aria-pressed", on); setTimeout(() => verTodo(false), 60);
  });
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && marco.classList.contains("pl-pantalla")) { marco.classList.remove("pl-pantalla"); $("plPantalla").setAttribute("aria-pressed", "false"); setTimeout(() => verTodo(false), 60); } });
  const botonCapas = $("plCapasBoton"), panelCapas = $("plCapas");
  botonCapas.addEventListener("click", ev => { ev.stopPropagation(); const abrir = panelCapas.hidden; panelCapas.hidden = !abrir; botonCapas.setAttribute("aria-expanded", abrir); });
  panelCapas.addEventListener("change", ev => { const c = ev.target.closest("[data-capa]"); if (!c) return; capasVisibles[c.dataset.capa] = c.checked; aplicarCapas(); });
  setTimeout(() => $("plAyuda") && $("plAyuda").classList.add("pl-oculto"), 6000);

  /* ---------- Maqueta 3D (módulo aparte, se carga al pulsar) ---------- */
  const boton3D = $("pl3dBoton");
  if (boton3D) boton3D.addEventListener("click", async () => {
    if (tresD) { tresD.destruir(); tresD = null; marco.classList.remove("pl-en-3d"); boton3D.setAttribute("aria-pressed", "false"); const c = marco.querySelector(".pl3d"); if (c) c.remove(); return; }
    if (!modelo) return;
    boton3D.disabled = true; boton3D.classList.add("pl-cargando"); boton3D.setAttribute("aria-busy", "true");
    try {
      const mod = await import(new URL(`js/plano-3d.js?v=${V}`, location.href).href);
      const cont = document.createElement("div"); cont.className = "pl3d"; marco.appendChild(cont);
      marco.classList.add("pl-en-3d");
      const lugares = visibles().map(({ l, info }) => { const [x, y] = posicion(l); return { id: l.id, nombre: info.nombre, conocido: info.conocido, icono: glifo(l.icono), x, y, altura: l.en === "castillo" ? 66 : (l.en || "").startsWith("monumento:") ? 32 : 20 }; });
      tresD = mod.montar(cont, modelo, { lugares, alPulsarLugar: id => abrirLugar(id, false), alPulsarSalida: s => { const e = s.lugarId && fichaLugar(s.lugarId); if (e && typeof openEntryModal === "function" && (typeof entryEsVisible !== "function" || entryEsVisible(e))) openEntryModal(e); } });
      boton3D.setAttribute("aria-pressed", "true");
    } catch (e) {
      console.error(e); marco.classList.remove("pl-en-3d"); const c = marco.querySelector(".pl3d"); if (c) c.remove();
      mostrarFicha({ nombre: "No se pudo abrir la maqueta", tipo: "Maqueta 3D", texto: "<p>Este navegador no pudo dibujar la maqueta en 3D. El plano sigue funcionando.</p>" }, "castillo", null);
    } finally { boton3D.disabled = false; boton3D.classList.remove("pl-cargando"); boton3D.removeAttribute("aria-busy"); }
  });

  /* ---------- Taller (solo Admin) ---------- */
  function avisoTaller(t) { const a = $("plTallerAviso"); if (a) a.textContent = t; }
  function prepararTaller() {
    const taller = $("plTaller"); if (!taller) return;
    const admin = typeof esAdmin === "function" && esAdmin();
    taller.hidden = !admin; if (!admin) return;
    const semilla = $("plSemilla"), tam = $("plTam"), dens = $("plDens"), rug = $("plRug");
    semilla.value = plan.semilla;
    if (generadorPropio()) for (const i of [tam, dens, rug]) { const lab = i.closest("label"); if (lab) lab.hidden = true; }   // en un bosque solo cuenta la semilla
    else { tam.value = plan.intramuros; dens.value = plan.separacionCiudad; rug.value = plan.costa.rugosidad; }
    let espera = null;
    const regenerar = () => { clearTimeout(espera); espera = setTimeout(() => { dibujar(true); avisoTaller("Cambios sin guardar. Copia los datos para guardarlos."); }, 120); };
    semilla.addEventListener("change", () => { plan.semilla = Math.max(1, parseInt(semilla.value, 10) || 1); regenerar(); });
    $("plOtra").addEventListener("click", () => { plan.semilla = 1 + Math.floor(Math.random() * 99999); semilla.value = plan.semilla; regenerar(); });
    tam.addEventListener("input", () => { plan.intramuros = +tam.value; regenerar(); });
    dens.addEventListener("input", () => { plan.separacionCiudad = +dens.value; regenerar(); });
    rug.addEventListener("input", () => { plan.costa.rugosidad = +rug.value; regenerar(); });
    // recinto real: posición, tamaño, altura del risco y ladera libre
    const R = plan.recintoReal, grupo = $("plTallerRecinto");
    if (!R) { if (grupo) grupo.hidden = true; }
    else {
      const enlazar = (id, clave) => { const i = $(id); i.value = R[clave]; i.addEventListener("input", () => { plan.recintoReal[clave] = +i.value; regenerar(); }); };
      enlazar("plRecAncho", "ancho"); enlazar("plRecFondo", "fondo"); enlazar("plRecAlto", "altura"); enlazar("plRecSep", "separacion");
      const bm = $("plMoverRecinto");
      bm.addEventListener("click", () => { const on = bm.getAttribute("aria-pressed") !== "true"; bm.setAttribute("aria-pressed", on); avisoTaller(on ? "Pulsa en el plano donde quieras el recinto real." : ""); });
      marco.addEventListener("click", ev => {
        if (bm.getAttribute("aria-pressed") !== "true" || ev.target.closest(".pl-controles, .pl-ficha, .pl-capas")) return;
        const [x, y] = aPlano(ev.clientX, ev.clientY); plan.recintoReal.centro = [Math.round(x), Math.round(y)];
        bm.setAttribute("aria-pressed", "false"); dibujar(true); avisoTaller("Recinto movido. Copia los datos para guardarlo.");
      });
    }
    $("plMover").addEventListener("click", () => { moverLugares = !moverLugares; $("plMover").setAttribute("aria-pressed", moverLugares); marco.classList.toggle("pl-moviendo-lugares", moverLugares); avisoTaller(moverLugares ? "Arrastra los lugares para moverlos." : ""); });
    $("plCopiar").addEventListener("click", async () => {
      const texto = `window.PLANOS = window.PLANOS || {};\nwindow.PLANOS[${JSON.stringify(plan.id)}] = ${JSON.stringify(plan, null, 2)};\n`;
      try { await navigator.clipboard.writeText(texto); avisoTaller("Datos copiados. Pégalos en data/planos/" + plan.id + ".js."); }
      catch (_) { avisoTaller("No se pudo copiar al portapapeles."); }
    });
    $("plDeshacer").addEventListener("click", () => { plan = JSON.parse(JSON.stringify(original)); semilla.value = plan.semilla; if (!generadorPropio()) { tam.value = plan.intramuros; dens.value = plan.separacionCiudad; rug.value = plan.costa.rugosidad; } dibujar(true); avisoTaller("Vuelto a los datos guardados."); });
  }

  /* ---------- Arranque ---------- */
  async function iniciar() {
    try {
      await cargarScript(`data/planos/${idPlano}.js?v=${V}`);
      const p = window.PLANOS && window.PLANOS[idPlano];
      if (!p) throw new Error("No hay plano para «" + idPlano + "».");
      original = JSON.parse(JSON.stringify(p)); plan = JSON.parse(JSON.stringify(p));
      document.title = `${plan.titulo} — Planos — Compendio del Mundo`;
      $("pageTitle").textContent = plan.titulo; $("plCartelaTitulo").textContent = plan.titulo; $("plCartelaSub").textContent = plan.subtitulo || "";
      $("plListaTitulo").textContent = "Lugares de " + plan.titulo;
      const volver = $("plVolver"); if (volver && plan.lugarId) volver.href = "mapa.html?lugar=" + encodeURIComponent(plan.lugarId);
      dibujar(false); prepararTaller();
    } catch (e) {
      console.error(e);
      carga.textContent = "No se pudo dibujar el plano. " + (e.message || ""); carga.classList.add("pl-error");
    }
  }
  window.PlanoVisor = { redibujar: () => { if (plan) { dibujar(true); prepararTaller(); } }, abrirLugar: id => abrirLugar(id, true), get tresD() { return tresD; }, verZona: (x, y, w) => { vista = { x: x - w / 2, y: y - altoDe(w) / 2, w }; aplicarVista(); }, get vista() { return { ...vista }; } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
