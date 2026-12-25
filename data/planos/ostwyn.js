/* Plano de Ostwyn, antigua capital brurlandesa de Broneland, hoy sede de la ocupación de la Unión de Osses.
   Lo dibuja js/plano-generador.js; el río, los daños del asedio y la decoración de la ocupación los añade
   js/plano-ocupacion.js. Coordenadas 2400 × 1700, norte arriba, 1 unidad ≈ 1 metro. Ciudad de interior:
   la costa queda fuera del plano, al sur.
   El plano cuenta su historia: la ciudad vieja de piedra clara, la brecha del norte y el barrio quemado de
   detrás, el templo de Morwyn convertido en el Alzadero, el río que baja verde desde sus desagües, la plaza
   con las jaulas, el camposanto removido y los desplazados acampados contra la muralla. */
window.PLANOS = window.PLANOS || {};
window.PLANOS.ostwyn = {
  id: "ostwyn",
  lugarId: "ostwyn",
  titulo: "Ostwyn",
  subtitulo: "Broneland ocupado",
  semilla: 4409,
  ancho: 2400,
  alto: 1700,
  centro: [1150, 820],
  plaza: [1040, 860],
  plazaCeldas: 4,
  elipse: [1.3, 0.82],
  separacionCiudad: 34,
  separacionCampo: 66,
  radioCiudad: 460,
  transicion: 250,
  relajar: 1,
  intramuros: 460,
  radioArrabal: 820,
  arrabalAzar: 0.25,
  metrosPorUnidad: 1,
  murallaVieja: { radio: 0.48, conservada: 0.45 },

  // la costa queda lejos, fuera del plano
  interior: true,
  costa: { puntos: [[-20, 1960], [800, 1940], [1600, 1960], [2420, 1950]], rugosidad: 4, acantilados: [] },
  islas: [],
  castillo: { ancla: [930, 590], celdas: 5 },
  brecha: [1170, 345],
  bosque: { hastaY: 140 },
  prados: 0.25,

  caminos: [
    { id: "sur", nombre: "Camino del Sur", destino: "Paso de los Fugitivos", lugarId: "paso-de-los-fugitivos", hacia: [1120, 1740], ancho: 7 },
    { id: "fuerte", nombre: "Camino de la Guarnición", destino: "Fuerte Ceniza", lugarId: "fuerte-ceniza", hacia: [2440, 880], ancho: 7 },
    { id: "buen-trato", nombre: "Camino del Oeste", destino: "Buen Trato", lugarId: "buen-trato", hacia: [-20, 720], ancho: 6 },
    { id: "pantano", nombre: "Camino del Pantano", destino: "Pantano de la Rendición", lugarId: "pantano-de-la-rendicion", hacia: [520, -20], ancho: 5 },
    { id: "via-palacio", nombre: "", hacia: [930, 590], ancho: 10, interno: true },
    { id: "via-alzadero", nombre: "", hacia: [1400, 610], ancho: 8, interno: true }
  ],

  // el río cruza la ciudad de nordeste a suroeste; desde los desagües del Alzadero baja verde
  rio: { ancho: 30, meandros: 36, verdeDesde: [1395, 640], puntos: [[1990, -20], [1720, 300], [1440, 575], [1250, 790], [1080, 990], [840, 1250], [540, 1490], [300, 1720]] },
  danos: [
    { x: 1170, y: 420, r: 190, ruina: 0.42, quemado: 0.34, hogueras: 4 },
    { x: 1500, y: 560, r: 120, ruina: 0.14, quemado: 0.22, hogueras: 1 },
    { x: 720, y: 1010, r: 110, ruina: 0.1, quemado: 0.18, hogueras: 1 },
    { x: 1150, y: 820, r: 560, ruina: 0.035, quemado: 0.055 }   // desgaste repartido: alguna casa hundida o quemada en cualquier barrio
  ],
  ocupacion: { totems: true, cadaTotem: 125, jaulas: 9, radioJaulas: 17, horcas: 1, fosas: 0.65, alzadero: "alzadero", radioAlzadero: 46, estandartes: true },
  estandarte: { fondo: "#3d3a38", franja: "#9a9486" },
  // la maqueta 3D: quién anda por las calles y el tinte del aire
  poblacion: { vivos: 0.5, alzados: 0.38, trolls: 0.12 },
  ambiente: { niebla: 0xa9b3a0 },

  barrios: [
    { id: "vieja", nombre: "La Ciudad Vieja", tipo: "vieja", ancla: [1060, 760], peso: 1.1,
      texto: "<p>El núcleo brurlandés de Ostwyn, de piedra clara, con azoteas y soportales en las calles principales. Aquí vive casi toda la población original, entre la resignación y la resistencia silenciosa.</p>" },
    { id: "mercado", nombre: "El Mercado", tipo: "mercado", ancla: [1120, 930], peso: 0.7,
      texto: "<p>Las calles de los puestos, entre la plaza y la Aduana. El mercado sigue abierto, aunque cada venta paga el impuesto de ocupación.</p>" },
    { id: "administracion", nombre: "Barrio de la Administración", tipo: "institucional", ancla: [860, 660],
      texto: "<p>Los edificios oficiales alrededor del antiguo palacio. Trabajan aquí los funcionarios de Osses y los escribanos brurlandeses que aceptaron servirles.</p>" },
    { id: "puente", nombre: "Barrio del Puente", tipo: "nobles", ancla: [1330, 930],
      texto: "<p>Las casas mejor cuidadas de la ciudad, en la orilla este junto al puente principal. Viven aquí los colaboradores de la ocupación, con estandartes de Osses en los balcones.</p>" },
    { id: "quemado", nombre: "El Barrio Quemado", tipo: "abandonado", ancla: [1170, 430],
      texto: "<p>Las calles detrás de la brecha norte. Ardieron en el asedio y nadie las ha reconstruido. Quedan muros sin tejado, escombros y alguna hoguera.</p>" },
    { id: "alzados", nombre: "Barrio de los Alzados", tipo: "tradicional", ancla: [1490, 560],
      texto: "<p>Las calles junto al Alzadero, donde viven los muertos levantados que trabajan para la ocupación. Los vivos no pasan por aquí si pueden evitarlo.</p>" },
    { id: "guarnicion", nombre: "La Guarnición", tipo: "militar", ancla: [740, 780],
      texto: "<p>Cuarteles y almacenes de la ocupación en la parte oeste de la ciudad. Patrullan desde aquí las tropas de trolls y los colaboradores armados.</p>" },
    { id: "forjas", nombre: "Las Forjas", tipo: "artesanos", ancla: [1360, 1080],
      texto: "<p>Herrerías y talleres en la orilla este. Trabajan para la guarnición por encargo y por obligación.</p>" },
    { id: "desplazados", nombre: "Campamento de los desplazados", tipo: "arrabal", ancla: [1130, 1360], zona: "fuera", radio: 220,
      texto: "<p>Familias que perdieron la casa en el asedio o en las requisas, acampadas contra la muralla sur. Muchas esperan un permiso para cruzar a Brurland por el Paso de los Fugitivos.</p>" },
    { id: "arrabal-oeste", nombre: "Arrabal del Oeste", tipo: "arrabal", ancla: [470, 760], zona: "fuera", radio: 200 },
    { id: "camposanto", nombre: "Camposanto removido", tipo: "cementerio", ancla: [640, 1210], zona: "fuera", unica: true, etiqueta: false }
  ],

  perfiles: {
    tradicional: { ruinas: 0.08, techos: ["#8f8a7c", "#857f72", "#9a9384"], musgo: true, tiendas: 0.01 },
    abandonado: { ruinas: 0.25, techos: ["#8e8270", "#83786a"] },
    nobles: { techos: ["#d8c8a6", "#e0d0ae"] }
  },

  monumentos: [
    { id: "alzadero", tipo: "templo", ancla: [1400, 610], celdas: 3 },
    { id: "cuartel-trolls", tipo: "cuartel", ancla: [740, 700], celdas: 3 },
    { id: "aduana", tipo: "mercado-cubierto", ancla: [1170, 990], celdas: 2 },
    { id: "muro-raspado", tipo: "memorial", ancla: [990, 760], celdas: 1 },
    { id: "aljibe", tipo: "aljibe", ancla: [1110, 700], celdas: 1 },
    { id: "requisa", tipo: "graneros", ancla: [1530, 960], celdas: 2 }
  ],

  comercios: {
    general: { panaderia: 2, taberna: 2, sastreria: 1, botica: 1 },
    vieja: { taberna: 3, panaderia: 2, empeno: 3, sastreria: 1, botica: 1 },
    mercado: { panaderia: 3, carniceria: 2, especiero: 1, sastreria: 1, taberna: 2, empeno: 2 },
    institucional: { escribania: 4 },
    nobles: { joyeria: 2, sastreria: 2 },
    artesanos: { herreria: 4, armeria: 3, carpinteria: 1 },
    militar: { armeria: 2, herreria: 1, establo: 2 },
    tradicional: { mortajas: 1 },
    arrabal: { taberna: 1, establo: 1 },
    abandonado: { empeno: 1 }
  },

  // suelo de la maqueta 3D: campo seco, calles empedradas y ennegrecidas por el humo
  suelo: { calle: "#b8b289", empedrado: "#b8af9b", manzana: "#c8bd9e", camino: "#cfc3a6" },
  // fauna: cuervos sobre el Alzadero, la horca y las fosas abiertas; bonemares y sabuesos corruptos en los controles y junto a los carros
  fauna: [
    { especie: "cuervo", en: "monumento:alzadero", n: 14, radio: 70, alto: 48 },
    { especie: "cuervo", en: "plaza", n: 8, radio: 40, alto: 32 },
    { especie: "cuervo", en: "decorados:fosa", n: 1, radio: 14, alto: 14 },
    { especie: "bonemare", en: "decorados:control", n: 2, radio: 9 },
    { especie: "sabueso", en: "decorados:control", n: 1, radio: 7 },
    { especie: "bonemare", en: "decorados:carro", n: 1, radio: 4 }
  ],

  lugares: [
    { id: "palacio", icono: "castillo", en: "castillo", nombre: "Palacio de la Administración",
      texto: "<p>El antiguo palacio del gobernador brurlandés. Ahora gobierna desde aquí la administración de la Unión de Osses. De las torres cuelgan sus estandartes y la puerta la guardan trolls.</p>" },
    { id: "alzadero", icono: "templo", en: "monumento:alzadero", nombre: "El Alzadero",
      texto: "<p>Fue el templo de Morwyn. La ocupación lo convirtió en el lugar donde levanta a los muertos de la ciudad para que trabajen y sirvan en sus guarniciones. El agua de sus desagües tiñe de verde el río a partir de aquí.</p>" },
    { id: "plaza", icono: "calabozo", x: 1040, y: 860, nombre: "Plaza de las Jaulas",
      texto: "<p>La antigua plaza mayor. Cuelgan aquí las jaulas con los presos de la ocupación, a la vista de todo el que va al mercado. Junto a la fuente hay una horca.</p>" },
    { id: "cuartel-trolls", icono: "cuartel", en: "monumento:cuartel-trolls", nombre: "Cuartel de los Trolls",
      texto: "<p>Las tropas de choque de la ocupación. Las heridas que les hace la resistencia se les cierran enseguida, y su sola presencia suele bastar para que nadie intente un sabotaje.</p>" },
    { id: "aduana", icono: "moneda", en: "monumento:aduana", nombre: "La Aduana",
      texto: "<p>El mercado cubierto sigue abierto. A la entrada, los recaudadores cobran a cada puesto el impuesto de ocupación.</p>" },
    { id: "muro-raspado", icono: "memorial", en: "monumento:muro-raspado", nombre: "El Muro Raspado",
      texto: "<p>Una estela con los nombres de los reyes de Brurland. La ocupación mandó rasparlos. Casi cada noche alguien los vuelve a escribir con carbón.</p>" },
    { id: "brecha", icono: "brecha", en: "brecha", nombre: "La Brecha Norte",
      texto: "<p>Un tramo de muralla derribado durante el asedio, antes de la capitulación. El barrio de detrás sigue quemado.</p>" },
    { id: "taberna", icono: "taberna", x: 1010, y: 720, nombre: "Taberna de los Molineros",
      texto: "<p>Una taberna de la Ciudad Vieja. De noche se cantan aquí, en voz baja, canciones brurlandesas antiguas. Los colaboradores no suelen entrar.</p>" },
    { id: "requisa", icono: "granero", en: "monumento:requisa", nombre: "Almacenes de la Requisa", nivel: 2,
      texto: "<p>Donde la ocupación guarda el grano y el ganado que requisa en los campos de Broneland. Los guarda la guarnición día y noche.</p>" },
    { id: "camposanto", icono: "camposanto", en: "barrio:camposanto", nombre: "Camposanto removido",
      texto: "<p>El cementerio de la ciudad, con la mayoría de las tumbas abiertas. De aquí salen los muertos que la ocupación lleva al Alzadero.</p>" },
    { id: "desplazados", icono: "refugio", en: "barrio:desplazados", barrio: "desplazados", nivel: 2 },
    { id: "puente", icono: "estandarte", en: "barrio:puente", barrio: "puente", nivel: 2 }
  ]
};
