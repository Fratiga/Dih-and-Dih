/* Plano de La Espesura (plano.html?lugar=la-espesura). Bosque: lo genera js/plano-bosque.js.
   El bosque, sus construcciones y sus senderos se dibujan para todos. Los lugares (pines y
   textos) con lado ("A", "B") solo los ve quien puede ver ese Side. El lado de los sitios y
   senderos es solo informativo. Coordenadas en metros, el sur abajo (hacia Kigan). */
window.PLANOS = window.PLANOS || {};
window.PLANOS["la-espesura"] = {
  id: "la-espesura",
  tipo: "bosque",
  titulo: "La Espesura",
  subtitulo: "Brurland",
  lugarId: "la-espesura",
  semilla: 2117,
  ancho: 2400,
  alto: 1700,
  metrosPorUnidad: 1.5,
  separacionArboles: 15,
  linde: { y: 1430, ondula: 36 },

  // claros y sitios: lo que se construye en cada uno sale de su tipo
  sitios: [
    { id: "granero", tipo: "granero", lado: "A", x: 820, y: 1575, radio: 30, giro: 4 },
    { id: "quebrados", tipo: "quebrados", x: 860, y: 1060, radio: 95 },
    { id: "fogata-a", tipo: "fogata", lado: "A", x: 610, y: 850, radio: 20 },
    { id: "raices", tipo: "raices", lado: "B", x: 1255, y: 1185, radio: 22 },
    { id: "fogata-b", tipo: "fogata", lado: "B", x: 1490, y: 1020, radio: 22 },
    { id: "choza", tipo: "choza", lado: "B", x: 1735, y: 760, radio: 26, giro: 20 },
    { id: "mansion", tipo: "mansion", lado: "B", x: 1510, y: 410, radio: 72, giro: -8 },
    { id: "viejos", tipo: "viejos", x: 880, y: 445, radio: 50, arboles: 7 },
    { id: "fogata-humo", tipo: "fogata", lado: "B", x: 1010, y: 560, radio: 22 },
    { id: "circo", tipo: "circo", lado: "B", x: 420, y: 430, radio: 110, giro: 8 }
  ],

  // caminos: el real entra desde Kigan; dentro todo son senderos, y uno da la vuelta sobre sí mismo
  senderos: [
    { id: "norte", nombre: "Camino del Norte", destino: "Kigan", lugarId: "kigan", real: true, ancho: 5, serpentea: 8, puntos: [[1190, 1160], [1160, 1420]], hacia: [1150, 1740] },
    { id: "hondo", ancho: 3, puntos: [[1190, 1160], [1265, 905], [1385, 700]] },
    { id: "a-la-mansion", lado: "B", ancho: 3, puntos: [[1385, 700], [1500, 500], [1506, 452]] },
    { id: "a-la-fogata", lado: "B", ancho: 2, puntos: [[1265, 905], [1490, 1020]] },
    { id: "a-la-choza", lado: "B", ancho: 1.8, serpentea: 20, puntos: [[1385, 700], [1600, 715], [1706, 748]] },   /* termina en la puerta de la choza, no dentro */
    { id: "vuelta", ancho: 2.5, puntos: [[1265, 905], [1010, 820], [860, 1060], [1010, 1205], [1190, 1160]] },
    { id: "al-circo", lado: "B", ancho: 3, puntos: [[1500, 500], [1250, 545], [1010, 560], [760, 500], [555, 455]] },
    { id: "oeste", ancho: 2, puntos: [[1010, 820], [610, 850], [760, 600], [880, 470]] },
    { id: "este", nombre: "Senda del Este", destino: "Marshfield", lugarId: "marshfield", ancho: 2.5, puntos: [[1385, 700], [1900, 640], [2200, 600]], hacia: [2440, 585] },
    { id: "guias", nombre: "Senda de los guías", destino: "Marchas Nobrianas", lugarId: "nobriana", ancho: 2, puntos: [[610, 850], [300, 780]], hacia: [-40, 760] }
  ],
  arroyo: { ancho: 7, puntos: [[-20, 690], [680, 820], [1290, 905], [1900, 770], [2420, 820]] },
  cienaga: { x: 420, y: 1180, r: 170, charcas: 12 },

  // niebla: más espesa en el centro y hacia el norte
  niebla: [
    { x: 1150, y: 650, r: 560, opacidad: 0.9 },
    { x: 880, y: 445, r: 330 },
    { x: 1510, y: 410, r: 280 },
    { x: 700, y: 1000, r: 320, opacidad: 0.55 },
    { x: 1720, y: 800, r: 300, opacidad: 0.7 },
    { x: 420, y: 1180, r: 280, opacidad: 0.8 },
    { x: 2050, y: 450, r: 360, opacidad: 0.6 }
  ],
  zonas: [
    { id: "cienaga", nombre: "La Ciénaga", x: 420, y: 1290, ancho: 300 },
    { id: "prado", nombre: "Prados del linde", x: 1600, y: 1600, ancho: 300, fuera: true }
  ],

  // suelo de la maqueta 3D (los prados del linde) y fauna: kelbis en los claros y el prado, conejos, pájaros sobre el bosque
  suelo: { calle: "#a8ac72" },
  fauna: [
    { especie: "kelbi", en: "sitio:viejos", n: 4, radio: 30 },
    { especie: "kelbi", en: "sitio:quebrados", n: 6, radio: 50 },
    { especie: "kelbi", x: 1650, y: 1600, n: 8, radio: 110 },
    { especie: "conejo", x: 900, y: 1610, n: 10, radio: 120 },
    { especie: "conejo", x: 1950, y: 1560, n: 8, radio: 90 },
    { especie: "pajaro", x: 1150, y: 650, n: 14, radio: 260, alto: 60 },
    { especie: "pajaro", x: 800, y: 1000, n: 8, radio: 150, alto: 45 }
  ],

  lugares: [
    // Side B
    { id: "raices", icono: "memorial", en: "sitio:raices", nombre: "Donde yacía la armadura", lado: "B",
      texto: "<p>Aquí encontró el grupo a Ledros, tirado entre las raíces. La armadura se levantó sola, habló de una lluvia que no caía en ningún lugar visible y echó a andar. De sus grietas cayeron almas errantes que levantaron el barro, las piedras y la madera de alrededor.</p>" },
    { id: "fogata-b", icono: "fogata", en: "sitio:fogata-b", nombre: "La fogata de la máscara", lado: "B",
      texto: "<p>Con Eledar cojeando, el grupo pasó aquí la primera noche. Del otro lado del fuego apareció una criatura tan oscura que ni los ojos élficos le dieron forma. Les ofreció tres objetos y eligieron una máscara.</p>" },
    { id: "choza", icono: "refugio", en: "sitio:choza", subseccion: "La choza de la ermitaña" },
    { id: "mansion", icono: "mansion", en: "sitio:mansion", subseccion: "La mansión misteriosa" },
    { id: "cueva", icono: "calabozo", en: "hundimiento:mansion", subseccion: "La cueva de carne" },
    { id: "fogata-humo", icono: "fogata", en: "sitio:fogata-humo", nombre: "La fogata del humo", lado: "B",
      texto: "<p>Aquí descansó el grupo después de dejar el laboratorio, dentro del espacio que Ryn levantó con su magia. De noche un humo envolvió a Cassius. Despertó con un ojo menos y una moneda extraña en el bolsillo.</p>" },
    { id: "circo", icono: "circo", en: "sitio:circo", nombre: "Circo Estrellado", lado: "B",
      texto: "<p>Un circo que brilla en plena Espesura, de una manera casi antinatural. El grupo llegó hasta su entrada junto a un pequeño mercader hombre bestia.</p>" },
    // Side A
    { id: "granero", icono: "granero", en: "sitio:granero", de: "brurland", subseccion: "El granero de Dagren" },
    { id: "ledros-a", icono: "memorial", en: "sitio:quebrados", dx: 40, dy: -20, nombre: "Donde hablaron con Ledros", lado: "A",
      texto: "<p>Entre árboles quebrados y claros pisoteados, el grupo se topó con Ledros y esta vez nadie sacó un arma. Hablaron largo rato y les dijo su nombre. Cuando Sir Buffolet lo hizo llorar, Ledros se marchó soltando espíritus que levantaron el barro, los troncos y las piedras. Sir Buffolet murió aquí.</p>" },
    { id: "fogata-a", icono: "fogata", en: "sitio:fogata-a", nombre: "La fogata de Hornet y Edge", lado: "A",
      texto: "<p>Hornet y Edge encendieron aquí una fogata después de huir. Enzo y Mattei vieron la luz entre los troncos y se reunieron con ellos.</p>" },
    // de todos
    { id: "viejos", icono: "arbol", en: "sitio:viejos", nombre: "Los árboles viejos",
      texto: "<p>Un corro de árboles enormes en lo más hondo de la niebla. Algunos silvanos de las Marchas cuentan que los más viejos de su pueblo entraron en la Espesura hace generaciones y no volvieron a salir. Los guías de Vernúmbra prefieren no hablar de ello con forasteros.</p>" },
    { id: "quebrados", icono: "brecha", en: "sitio:quebrados", nombre: "Los árboles quebrados", nivel: 2, lado: "A",
      texto: "<p>Un tramo de bosque con los troncos partidos y el suelo pisoteado. Lo dejó así el dragón cuando pasó por la Espesura.</p>" },
    { id: "cienaga", icono: "aljibe", x: 420, y: 1180, nombre: "La Ciénaga", nivel: 2,
      texto: "<p>Charcas de agua negra entre juncos, al oeste del camino. La niebla se queda aquí más que en ninguna otra parte del bosque.</p>" }
  ]
};
