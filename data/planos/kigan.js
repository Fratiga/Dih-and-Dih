/* Plano de Kigan, capital de Brurland. Lo dibuja js/plano-generador.js a partir de esto.
   Coordenadas del plano: 2400 × 1700, norte arriba, el golfo al sur. 1 unidad ≈ 1 metro.
   Lugares (pines):
   - con «subseccion»: texto y Side desde la ficha de Kigan (data/lugares.js).
   - con «lugarId»: abren la ficha de ese lugar.
   - con «texto»: lo ven todos.
   Posición: «x, y» fijos, o «en» para seguir a lo que genere el plano ("castillo", "monumento:<id>", "barrio:<id>", "brecha"),
   con «dx, dy» para desplazarlo. «nivel»: 1 se ve siempre, 2 al acercarse un poco. */
window.PLANOS = window.PLANOS || {};
window.PLANOS.kigan = {
  id: "kigan",
  lugarId: "kigan",
  titulo: "Kigan",
  subtitulo: "Capital de Brurland",
  semilla: 7733,
  ancho: 2400,
  alto: 1700,
  centro: [1130, 700],
  plaza: [1130, 690],
  plazaCeldas: 5,
  elipse: [1.4, 0.74],
  separacionCiudad: 34,
  separacionCampo: 66,
  radioCiudad: 470,
  transicion: 260,
  relajar: 1,
  intramuros: 470,
  radioArrabal: 900,
  arrabalAzar: 0.3,
  metrosPorUnidad: 1,
  murallaVieja: { radio: 0.5, conservada: 0.55 },

  costa: {
    puntos: [[-20, 1410], [200, 1380], [380, 1336], [490, 1280], [570, 1200], [630, 1112], [700, 1048], [820, 1012], [960, 1000], [1120, 1012], [1260, 1000], [1400, 1024], [1520, 1084], [1640, 1172], [1760, 1260], [1900, 1336], [2080, 1400], [2260, 1440], [2420, 1468]],
    rugosidad: 14,
    acantilados: [[470, 790], [1760, 2020]]
  },
  islas: [{ id: "islote-torre", centro: [1404, 1400], radio: 34, torre: true }],
  castillo: { ancla: [712, 930], celdas: 5 },
  /* Recinto real: zona especial fijada. El generador no pone viviendas ni en la meseta ni en la ladera,
     aunque se regenere la ciudad. centro, ancho y fondo (metros), separacion = ancho de la ladera libre,
     altura del risco, y hacia dónde abre la puerta secundaria. */
  recintoReal: { centro: [690, 890], ancho: 480, fondo: 400, escalaPalacio: 1.4, separacion: 90, altura: 48, secundaria: [990, 1030], fijado: true },
  brecha: [640, 600],
  bosque: { hastaY: 190 },
  prados: 0.2,
  etiquetasMar: [{ texto: "Golfo de Kigan", x: 1120, y: 1250, tam: 40 }, { texto: "Torre del Silencio", x: 1404, y: 1470, tam: 14 }],

  caminos: [
    { id: "norte", nombre: "Camino del Norte", destino: "La Espesura", lugarId: "la-espesura", por: [[1330, 330], [1430, 180]], hacia: [1520, -20], ancho: 7 },
    { id: "wolfmere", nombre: "Camino de Wolfmere", destino: "Wolfmere y Marshfield", lugarId: "wolfmere", desde: [1430, 180], hacia: [2420, 140], ancho: 6 },
    { id: "oeste", nombre: "Camino del Oeste", destino: "Espuela Rota", lugarId: "espuela-rota", hacia: [-20, 820], ancho: 6 },
    { id: "costa-oeste", nombre: "Senda de la costa", destino: "Campamento de las Astas Caídas", lugarId: "campamento-de-las-astas-caidas", desde: [320, 690], hacia: [-20, 1290], ancho: 4 },
    { id: "este", nombre: "Camino del Este", destino: "Catedral del Juramento", lugarId: "catedral-del-juramento", hacia: [2420, 1050], ancho: 6 },
    { id: "via-real", nombre: "", hacia: "recinto", ancho: 11, interno: true },
    { id: "via-templo", nombre: "", hacia: [1310, 480], ancho: 9, interno: true },
    { id: "puerto", nombre: "", hacia: [1070, 995], ancho: 6, interno: true },
    { id: "muelles", nombre: "", hacia: [1330, 1010], ancho: 6, interno: true }
  ],

  barrios: [
    { id: "vieja", nombre: "La Ciudad Vieja", tipo: "vieja", ancla: [1150, 680], peso: 1.15,
      texto: "<p>El núcleo más antiguo de Kigan, dentro de lo que queda de la primera muralla. Calles estrechas, casas altas pegadas unas a otras, muchas con azotea en lugar de tejado, y tramos de muralla vieja metidos entre las viviendas.</p>" },
    { id: "mercado", nombre: "El Mercado", tipo: "mercado", ancla: [1235, 800], peso: 0.7,
      texto: "<p>Las calles que bajan de la Plaza Mayor a la Lonja. Puestos con toldos, panaderías, carnicerías y vendedores que cantan los precios desde primera hora.</p>" },
    { id: "corona", nombre: "Barrio de la Corona", tipo: "institucional", ancla: [850, 760],
      texto: "<p>Los edificios de la administración del reino, entre el castillo y la Plaza Mayor. Aquí están las escribanías, la Casa de la Moneda y las casas de los cargos de la corte. Las fachadas son de piedra clara y hay guardias en las esquinas.</p>" },
    { id: "alto", nombre: "Barrio Alto", tipo: "nobles", ancla: [960, 440],
      texto: "<p>Las casas de las familias nobles, en la parte alta de la ciudad. Tienen patios interiores, jardines y portones que dan a la calle. Las familias más antiguas tienen su escudo tallado sobre el portón.</p>" },
    { id: "escuderos", nombre: "Barrio de los Escuderos", tipo: "residencial", ancla: [700, 560],
      texto: "<p>Viviendas de soldados, escuderos y familias de la guarnición, junto al cuartel. Se oye el entrenamiento desde la mañana.</p>" },
    { id: "norte", nombre: "Barrio del Norte", tipo: "residencial", ancla: [1180, 330],
      texto: "<p>Casas de artesanos y comerciantes junto a la puerta norte, por donde entran las caravanas de Wolfmere y Marshfield.</p>" },
    { id: "morwyn", nombre: "Barrio de Morwyn", tipo: "tradicional", ancla: [1340, 450],
      texto: "<p>El barrio del templo. Casas bajas y antiguas, cererías y talleres de mortajas. Por aquí pasan casi todos los cortejos fúnebres de la ciudad.</p>" },
    { id: "forjas", nombre: "Las Forjas", tipo: "artesanos", ancla: [1530, 640],
      texto: "<p>Herrerías, armerías y fundiciones con la piedra y el mineral de Stonedelve. Desde el ataque del dragón trabajan de día y de noche.</p>" },
    { id: "puerto-real", nombre: "Puerto Real", tipo: "militar", ancla: [1060, 950], peso: 0.8,
      texto: "<p>La dársena de la flota real y sus astilleros, al pie del castillo. Los mercantes necesitan permiso de la Corona para atracar aquí.</p>" },
    { id: "muelles", nombre: "Muelles de los Mercaderes", tipo: "puerto", ancla: [1300, 965],
      texto: "<p>Los muelles del lado este del golfo, con almacenes y grúas. Aquí descargan los mercantes que llegan desde Genevia y Derrovia.</p>" },
    { id: "ligas", nombre: "Las Ligas", tipo: "rojo", ancla: [1510, 880], peso: 0.55,
      texto: "<p>El barrio de las casas de citas, entre los muelles y Las Forjas. Lo frecuentan sobre todo los marineros de los mercantes. Las puertas llevan farolillos rojos.</p>" },
    { id: "redes", nombre: "Las Redes Rotas", tipo: "abandonado", ancla: [1430, 190], zona: "fuera", radio: 240,
      texto: "<p>Un arrabal al norte de las murallas, sobre el camino que lleva a la Espesura. Fue el barrio de los cordeleros y hoy está casi abandonado.</p>" },
    { id: "arrabal-oeste", nombre: "Arrabal del Oeste", tipo: "arrabal", ancla: [470, 780], zona: "fuera", radio: 230 },
    { id: "pescadores", nombre: "Barrio de los Pescadores", tipo: "pescadores", ancla: [1780, 1160], zona: "fuera", radio: 220,
      texto: "<p>Casas bajas y redes tendidas en la orilla este, fuera de la muralla. Los pescadores venden en la Lonja al amanecer.</p>" },
    { id: "camposanto", nombre: "Camposanto de los Caballeros", tipo: "cementerio", ancla: [300, 560], zona: "fuera", unica: true, etiqueta: false },
    { id: "picadero", nombre: "Picadero Real", tipo: "justas", ancla: [760, 200], zona: "fuera", unica: true, etiqueta: false }
  ],

  monumentos: [
    { id: "templo-de-morwyn", tipo: "templo", ancla: [1310, 500], celdas: 3 },
    { id: "cuartel", tipo: "cuartel", ancla: [860, 520], celdas: 3 },
    { id: "investiduras", tipo: "plaza-ceremonial", ancla: [990, 600], celdas: 2 },
    { id: "lonja", tipo: "mercado-cubierto", ancla: [1240, 880], celdas: 2 },
    { id: "casa-moneda", tipo: "tesoro", ancla: [930, 720], celdas: 2 },
    { id: "graneros", tipo: "graneros", ancla: [1660, 760], celdas: 2 },
    { id: "muro-nombres", tipo: "memorial", ancla: [1040, 840], celdas: 1 },
    { id: "aljibe-mayor", tipo: "aljibe", ancla: [1260, 640], celdas: 1 },
    { id: "faro", tipo: "faro", ancla: [440, 1248] },
    { id: "puerta-broneland", tipo: "puerta-tapiada", ancla: [1000, 160] }
  ],

  muelles: [
    { desde: 960, hasta: 1150, cada: 22, largo: 40, barcos: 0.7, barcoGrande: true, gruas: 0.35 },
    { desde: 1210, hasta: 1480, cada: 24, largo: 34, barcos: 0.55, gruas: 0.3 },
    { desde: 1620, hasta: 1820, cada: 30, largo: 18, barcos: 0.4 }
  ],
  barcosFondeados: [[1080, 1170, 0.25, 1.7], [1250, 1200, -0.4, 1.5], [960, 1215, 0.6, 1.4], [1530, 1260, 0.1, 1.6], [1700, 1330, -0.2, 1.2]],

  /* Qué comercios aparecen en cada tipo de barrio (pesos). Se ven al acercarse. */
  comercios: {
    general: { panaderia: 3, taberna: 2, sastreria: 1, carniceria: 1, botica: 1 },
    residencial: { panaderia: 3, taberna: 2, sastreria: 1, carniceria: 1, botica: 1, posada: 1 },
    vieja: { taberna: 3, panaderia: 2, sastreria: 2, empeno: 2, botica: 1, libreria: 1, posada: 2 },
    mercado: { panaderia: 3, carniceria: 3, pescaderia: 2, especiero: 2, sastreria: 1, joyeria: 1, taberna: 2, posada: 2 },
    institucional: { escribania: 3, libreria: 1, joyeria: 1 },
    nobles: { joyeria: 2, sastreria: 2, libreria: 1 },
    artesanos: { herreria: 4, armeria: 3, carpinteria: 2, curtiduria: 1 },
    puerto: { pescaderia: 2, taberna: 3, posada: 2, cordeleria: 2, toneleria: 2 },
    militar: { armeria: 2, herreria: 1, establo: 1 },
    rojo: { "casa-de-citas": 4, taberna: 3, garito: 2, empeno: 1 },
    tradicional: { cereria: 3, mortajas: 2, panaderia: 1, taberna: 1, botica: 1 },
    arrabal: { establo: 2, taberna: 1, curtiduria: 2 },
    pescadores: { pescaderia: 2, cordeleria: 1, taberna: 1 },
    abandonado: { empeno: 1, taberna: 1 }
  },

  // suelo de la maqueta 3D: campo de hierba seca, calles de piedra clara dentro de la ciudad
  suelo: { calle: "#c3bf92", empedrado: "#d7cdb7", manzana: "#cdc2a2", camino: "#ddd1b4" },

  lugares: [
    // Lugares conocidos (texto y Side desde la ficha de Kigan)
    { id: "castillo-tormentoso", icono: "castillo", en: "castillo", subseccion: "Castillo Tormentoso" },
    { id: "calabozos", icono: "calabozo", en: "castillo", dx: 34, dy: 40, subseccion: "Los Calabozos de Kigan" },
    { id: "taberna-del-gigante", icono: "taberna", x: 1185, y: 600, subseccion: "La Taberna del Gigante", tambien: ["La Taberna del Gigante, después"] },
    { id: "refugio", icono: "refugio", x: 1060, y: 780, subseccion: "El Refugio" },
    { id: "casa-de-banos", icono: "banos", x: 1190, y: 930, subseccion: "La casa de baños" },
    { id: "redes-rotas", icono: "barrio", x: 1440, y: 215, subseccion: "Las Redes Rotas" },
    { id: "descanso-del-trasgo", icono: "trasgo", x: 1560, y: 950, subseccion: "El Descanso del Trasgo" },
    { id: "callejon", icono: "callejon", x: 1390, y: 820, subseccion: "El callejón" },
    { id: "torre-del-silencio", icono: "torre", x: 1404, y: 1352, lugarId: "torre-del-silencio" },

    // Lo que tiene Kigan por ser la sede de la Corona
    { id: "sala-del-trono", icono: "trono", en: "recinto:trono", nombre: "Sala del Trono",
      texto: "<p>La sala del castillo donde el rey Julius Goldenside recibe a la corte y donde se celebran los juicios que la Corona quiere presenciar en persona.</p>" },
    { id: "plaza-mayor", icono: "mercado", x: 1130, y: 690, nombre: "Plaza Mayor",
      texto: "<p>La plaza principal de Kigan, con una fuente en el centro. La rodean soportales, igual que a las calles principales, para resguardarse los pocos días que llueve. Los pregoneros leen aquí los bandos de la Corona.</p>" },
    { id: "aljibe-mayor", icono: "aljibe", en: "monumento:aljibe-mayor", nombre: "Aljibe Mayor",
      texto: "<p>El mayor depósito de agua de la ciudad, bajo una plaza con rejillas. En Brurland casi nunca llueve. Kigan guarda el agua en aljibes como este y en los de las plazuelas de cada barrio.</p>" },
    { id: "puerto-real", icono: "puerto", x: 1065, y: 1052, nombre: "Puerto Real", nivel: 2,
      texto: "<p>La dársena de la flota real, al pie del castillo. Los mercantes necesitan permiso de la Corona para atracar aquí.</p>" },
    { id: "astilleros", icono: "astillero", x: 985, y: 1040, nombre: "Astilleros Reales", nivel: 2,
      texto: "<p>Gradas y almacenes de madera junto al Puerto Real, donde se construyen y reparan los barcos de la flota.</p>" },
    { id: "lonja", icono: "mercado", en: "monumento:lonja", nombre: "La Lonja",
      texto: "<p>El mercado cubierto junto a los muelles. Al amanecer se subasta aquí el pescado, y durante el día se venden los cargamentos que llegan por mar.</p>" },
    { id: "casa-moneda", icono: "moneda", en: "monumento:casa-moneda", nombre: "Casa de la Moneda",
      texto: "<p>Donde la Corona acuña su moneda y guarda parte del tesoro real. La vigila una guardia propia.</p>" },
    { id: "graneros", icono: "granero", en: "monumento:graneros", nombre: "Graneros Reales", nivel: 2,
      texto: "<p>Almacenes del grano que llega de Wheatholt. Con ellos la ciudad puede aguantar un asedio largo.</p>" },
    { id: "jardines", icono: "jardin", en: "recinto:jardines", nombre: "Jardines Reales",
      texto: "<p>Los jardines del recinto real, entre la muralla y el castillo. Tienen parterres con fuentes y un estanque largo que llega hasta el palacio. Solo entran la corte y quien tenga audiencia con el rey.</p>" },
    { id: "puerta-real", icono: "puerta", en: "recinto:puerta", nombre: "Puerta Real",
      texto: "<p>La entrada principal del recinto real, al final de la rampa que sube desde la Vía Real. El público solo entra por aquí los días de audiencia.</p>" },
    { id: "faro", icono: "faro", en: "monumento:faro", dy: -18, nombre: "Faro del Golfo",
      texto: "<p>El faro que marca la entrada del golfo, en la punta del acantilado oeste. Desde arriba se ve la Torre del Silencio en su islote.</p>" },

    // Lo propio de Brurland
    { id: "cuartel-caballeros", icono: "cuartel", en: "monumento:cuartel", nombre: "Cuartel de los Caballeros del Reino",
      texto: "<p>La sede de la élite militar de Brurland, con barracones alrededor de un patio de armas y torres en las esquinas.</p>" },
    { id: "investiduras", icono: "estandarte", en: "monumento:investiduras", nombre: "Plaza de las Investiduras",
      texto: "<p>La plaza ante el cuartel donde se nombra en público a los nuevos caballeros. Las investiduras siguen los ritos funerarios de Morwyn, y cada caballero jura aquí recuperar algún día Broneland.</p>" },
    { id: "puerta-broneland", icono: "puerta", en: "monumento:puerta-broneland", dy: 22, nombre: "Puerta de Broneland",
      texto: "<p>Una puerta de la muralla norte, tapiada desde la capitulación ante la Unión de Osses. Los caballeros juran que se volverá a abrir el día que Broneland sea recuperado.</p>" },
    { id: "templo-de-morwyn", icono: "templo", en: "monumento:templo-de-morwyn", nombre: "Templo de Morwyn",
      texto: "<p>El templo mayor del Mortismo en Kigan. Aquí se celebran los funerales de la ciudad, que en Brurland nunca se interrumpen una vez empezados. Desde el ataque del dragón hay funerales casi todos los días.</p>" },
    { id: "muro-nombres", icono: "memorial", en: "monumento:muro-nombres", nombre: "Muro de los Nombres",
      texto: "<p>Un muro en una plaza pequeña donde las familias escriben los nombres de quienes murieron la noche del dragón. Cada semana aparecen nombres nuevos.</p>" },
    { id: "camposanto", icono: "camposanto", en: "barrio:camposanto", nombre: "Camposanto de los Caballeros",
      texto: "<p>El cementerio de los caballeros caídos, fuera de las murallas. Cada tumba lleva el escudo del caballero que descansa en ella.</p>" },
    { id: "picadero-real", icono: "picadero", en: "barrio:picadero", nombre: "Picadero Real",
      texto: "<p>Pista de entrenamiento y establos de los caballos de guerra de la caballería. Los mejores llevan el hierro de Marshfield.</p>" },
    { id: "grifera", icono: "nido", x: 520, y: 1175, nombre: "La Grifera",
      texto: "<p>Nidos en lo alto del acantilado, bajo el castillo, donde la caballería cría y guarda a sus grifos. Los caballeros grifo salen de aquí a vigilar la costa.</p>" },
    { id: "brecha-vieja", icono: "brecha", en: "brecha", nombre: "La Brecha Vieja",
      texto: "<p>Un tramo de muralla con las marcas de antiguos asedios. La ciudad nunca lo ha reparado del todo.</p>" },
    { id: "forjas-corona", icono: "forja", x: 1545, y: 660, nombre: "Forjas de la Corona", nivel: 2,
      texto: "<p>La herrería mayor de Las Forjas, que trabaja para el ejército y la flota.</p>" },
    { id: "las-ligas", icono: "rojo", en: "barrio:ligas", barrio: "ligas", nivel: 2 }
  ]
};
