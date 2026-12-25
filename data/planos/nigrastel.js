/* Plano de Nigrastel (plano.html?lugar=nigrastel). Ciudad de anillos: la genera js/plano-anillos.js.
   Un núcleo viejo alrededor del Palacio de la Corona y una muralla por cada conquista, cada una
   algo descentrada; la última, en obras. Calzadas rectas desde el palacio y campamentos de las
   legiones fuera. Coordenadas en metros, el norte arriba. Ángulos en grados: 0 al este, 90 al sur. */
window.PLANOS = window.PLANOS || {};
window.PLANOS.nigrastel = {
  id: "nigrastel",
  tipo: "anillos",
  titulo: "Nigrastel",
  subtitulo: "Capital imperial de Balutia",
  lugarId: "nigrastel",
  semilla: 7307,
  ancho: 2600,
  alto: 1900,
  metrosPorUnidad: 1.5,
  interior: true,
  centro: [1300, 950],
  viento: -20,

  palacio: { radio: 62, torre: 22, patio: 0.55 },
  // de dentro afuera: el núcleo y una muralla por conquista (R = radio medio)
  anillos: [
    { id: "ciudadela", nombre: "La Ciudadela", R: 150, ondula: 0.11, giroCuadricula: 17, manzana: [34, 26], calle: 5, desorden: 8, alto: 14, etiqueta: 200 },
    { id: "grandeu", nombre: "Muro de Grandeu", R: 280, desplaza: [6, 14], ondula: 0.06, manzana: [52, 40], desorden: 3, alto: 17, etiqueta: 215 },
    { id: "ornamen", nombre: "Muro de Ornamen", R: 410, desplaza: [10, 30], ondula: 0.055, manzana: [58, 46], desorden: 1.5, alto: 19, etiqueta: 230 },
    { id: "goloria", nombre: "Muro de Goloria", R: 545, desplaza: [14, 46], ondula: 0.05, manzana: [60, 46], desorden: 1, alto: 21, etiqueta: 245 },
    { id: "nuevo", nombre: "El muro nuevo", R: 680, desplaza: [20, 64], ondula: 0.045, manzana: [62, 48], desorden: 0.5, alto: 22, etiqueta: 260, obra: { desde: 315, hasta: 30 } }
  ],

  // calzadas: salen rectas del palacio; la principal pasa bajo un arco en cada muralla
  calzadas: [
    { id: "confluencia", nombre: "Calzada de Confluencia", destino: "Confluencia", lugarId: "confluencia", angulo: 95, principal: true },
    { id: "canteras", nombre: "Calzada de las canteras", destino: "Canteras del Óbolo", lugarId: "canteras-del-obolo", angulo: -16 },
    { id: "frumentia", nombre: "Calzada del norte", destino: "Frumentia", lugarId: "frumentia", angulo: -115, tumbas: true },
    { id: "miliario", nombre: "Calzada del oeste", destino: "Miliario de Piedra", lugarId: "miliario-de-piedra", angulo: 170, tumbas: true },
    { id: "catedral", nombre: "Calzada de la Catedral", destino: "Catedral de la Corona", lugarId: "catedral-de-la-corona", angulo: 52, tumbas: true }
  ],

  // barrios por banda (0 = el núcleo; 1 = entre el núcleo y el muro de Grandeu...) y, si hace falta, por sector
  barrios: [
    { id: "ciudadela", nombre: "La Ciudadela", banda: 0, tipo: "vecindad", lote: 9, estilo: { alturas: [3, 4] }, etiqueta: 250,
      texto: "<p>El núcleo más antiguo, de antes de la primera muralla de conquista. Las calles son estrechas y torcidas. Es lo único de Nigrastel que no sigue un plano.</p>" },
    { id: "cancilleria", nombre: "La Cancillería", banda: 1, tipo: "domus", estilo: { alturas: [2, 3], techos: ["#9e7c7c", "#a68680", "#947478"] }, etiqueta: 290,
      texto: "<p>Las casas grandes de los altos funcionarios y de la Corte, cada una con su patio. Desde aquí se despachan los asuntos de todas las provincias.</p>" },
    { id: "guardia", nombre: "Los Cuarteles de la Guardia", banda: 2, desde: 190, hasta: 320, tipo: "cuartel", estilo: { techos: ["#948a8c", "#9c9290"] },
      texto: "<p>Los cuarteles de la Guardia Imperial Balutiana, la que protege el palacio y la capital.</p>" },
    { id: "foro", nombre: "El Foro", banda: 2, tipo: "vecindad", comercio: "foro", estilo: { alturas: [3, 4] }, etiqueta: 60,
      texto: "<p>Calles de tiendas, oficinas y almacenes alrededor del Foro del Tributo.</p>" },
    { id: "forjas", nombre: "Las Forjas Imperiales", banda: 3, desde: 300, hasta: 70, tipo: "forjas", estilo: { techos: ["#8e847c", "#968a80"] }, etiqueta: 10,
      texto: "<p>Naves de forja y fundiciones que trabajan día y noche para las legiones. El humo de sus chimeneas cubre la ciudad.</p>" },
    { id: "provincias", nombre: "El Barrio de las Provincias", banda: 3, tipo: "vecindad", comercio: "provincias", estilo: { alturas: [2, 3] }, etiqueta: 160,
      texto: "<p>Artesanos y comerciantes traídos de todas las provincias. Cada calle lleva todavía el nombre de la tierra de donde llegó su gente.</p>" },
    { id: "reasentados", nombre: "Los Reasentados", banda: 4, tipo: "vecindad", lote: 10, vacio: 0.22, estilo: { alturas: [1, 2], techos: ["#b0806a", "#a47a66", "#b88a72"] }, etiqueta: 200,
      texto: "<p>El anillo más nuevo, entre el muro de Goloria y el muro en obras. Viven aquí los obreros que lo construyen y las familias que la Corona trasladó para poblarlo.</p>" }
  ],

  // plazas: varias manzanas juntas alrededor de un punto
  plazas: [
    { id: "foro", banda: 2, centro: [1340, 1300], radio: 62 },
    { id: "mercado", banda: 3, centro: [880, 1130], radio: 48, mercado: true }
  ],

  campamentos: [
    { id: "oeste", x: 330, y: 640, ancho: 250, alto: 180, giro: 0 },
    { id: "suroeste", x: 360, y: 1420, ancho: 250, alto: 180, giro: 0 },
    { id: "este", x: 2260, y: 1260, ancho: 240, alto: 180, giro: 8 }
  ],
  campos: 0.62,
  villas: 0.07,
  // acueducto: trae el agua desde el norte por encima de los campos y la entrega en un depósito del anillo nuevo
  acueducto: { alto: 20, puntos: [[2120, -40], [1900, 250], [1600, 480]] },
  // campo de armas junto a los campamentos del oeste
  campoArmas: { x: 330, y: 950, ancho: 300, alto: 170, giro: 0, cohortes: 4 },
  etiquetasFuera: [
    { id: "arrabales", nombre: "Los arrabales", x: 1320, y: 1800, texto: "<p>Fuera de cada puerta, a los dos lados de la calzada, hay posadas, establos, herrerías y cuadras de alquiler para los convoyes y los mensajeros que llegan después del cierre.</p>" }
  ],

  comercios: {
    vecindad: { taberna: 3, panaderia: 2, sastreria: 1 },
    domus: { escribania: 4 },
    foro: { escribania: 3, empeno: 2, joyeria: 2, taberna: 2, especiero: 1 },
    provincias: { sastreria: 2, especiero: 2, carpinteria: 2, curtiduria: 2, taberna: 2, cereria: 1 },
    forjas: { herreria: 4, armeria: 3 },
    cuartel: { armeria: 2, establo: 2 }
  },

  // la maqueta 3D
  ambiente: { niebla: 0x8e857a, humo: true },
  suelo: { calle: "#a4a37c", manzana: "#7f766a", empedrado: "#77716a", camino: "#a39b8c" },   // fuera, hierba seca; dentro, calles de piedra oscura y patios de tierra
  estandarte: { fondo: "#3a0f14", franja: "#c23a3a" },

  // fauna: halcones de los cetreros imperiales sobre la torre, caballos de guerra junto a los campamentos, bueyes de los convoyes en el Foro
  fauna: [
    { especie: "halcon", en: "sitio:palacio", n: 7, radio: 90, alto: 150 },
    { especie: "caballo", x: 330, y: 795, n: 12, radio: 30 },
    { especie: "caballo", x: 2260, y: 1395, n: 10, radio: 30 },
    { especie: "caballo", x: 360, y: 1555, n: 8, radio: 26 },
    { especie: "buey", en: "sitio:plaza:foro", n: 6, radio: 30 }
  ],

  lugares: [
    { id: "palacio", icono: "castillo", en: "sitio:palacio", nombre: "El Palacio de la Corona",
      texto: "<p>Su torre se ve desde cualquier punto de Kretor en un día despejado. Con el humo de las forjas, eso pasa pocas veces al año. Desde aquí gobierna la Corte Imperial.</p>" },
    { id: "foro", icono: "moneda", en: "sitio:plaza:foro", nombre: "El Foro del Tributo",
      texto: "<p>Aquí descargan los convoyes que llegan por la calzada de Confluencia. Los escribas de la Corona cuentan cada saco y cada lingote antes de que pase a los almacenes.</p>" },
    { id: "arcos", icono: "puerta", en: "sitio:arco-2", nombre: "Los arcos de las conquistas",
      texto: "<p>En la calzada de Confluencia, cada puerta de muralla es un arco. Sobre cada uno está grabado el nombre de la conquista que conmemora su anillo.</p>" },
    { id: "estandartes", icono: "estandarte", en: "sitio:muro:goloria", nombre: "Los estandartes capturados",
      texto: "<p>De las almenas de cada anillo cuelgan los estandartes de los reinos y provincias que conquistó la Corona. El hollín los ha desteñido tanto que muchos ya no se distinguen entre sí.</p>" },
    { id: "forjas", icono: "forja", en: "sitio:forjas", nombre: "Las Forjas Imperiales",
      texto: "<p>De sus chimeneas sale el humo que tapa el cielo de Nigrastel casi todo el año. Arman a las legiones de todo el imperio.</p>" },
    { id: "obras", icono: "brecha", en: "sitio:obras", nombre: "El muro nuevo",
      texto: "<p>El anillo más nuevo sigue en obras. Los bloques llegan cortados a medida desde las Canteras del Óbolo por la calzada del este. Todavía no se sabe qué conquista conmemorará.</p>" },
    { id: "campamentos", icono: "cuartel", en: "sitio:campamento:oeste", nombre: "Los campamentos de las legiones",
      texto: "<p>Legiones enteras acampan fuera de las murallas de forma permanente. Las calzadas están hechas para que salgan rápido hacia cualquier provincia.</p>" },
    { id: "avenida", icono: "memorial", en: "sitio:avenida", nombre: "La avenida de los emperadores",
      texto: "<p>A los dos lados de la calzada de Confluencia, del palacio a la puerta exterior, hay una estatua por cada emperador de Balutia. Las dos más grandes, ante el palacio, son las del emperador que reina y la de su predecesor.</p>" },
    { id: "ecuestre", icono: "memorial", en: "sitio:plaza:foro", dx: 34, dy: 18, nombre: "La estatua ecuestre del Foro",
      texto: "<p>Un emperador a caballo, en bronce y tres veces más alto que un hombre, en el centro del Foro del Tributo. Mira hacia la puerta por la que entran los convoyes.</p>" },
    { id: "acueducto", icono: "aljibe", en: "sitio:acueducto", nombre: "El acueducto",
      texto: "<p>Trae el agua desde el norte sobre una fila de arcos de piedra negra y la entrega en un depósito junto al muro nuevo. Lo vigila una guarnición propia.</p>" },
    { id: "campo-armas", icono: "estandarte", en: "sitio:campo-armas", nombre: "El campo de armas",
      texto: "<p>Las cohortes de los campamentos forman aquí cada mañana. Al fondo hay una fila de dianas para los arqueros.</p>" },
    { id: "mercado", icono: "mercado", en: "sitio:plaza:mercado", nombre: "El mercado de las provincias",
      texto: "<p>Aquí se vende de todo el imperio. Cada puesto suele ser de una familia llegada de una provincia distinta.</p>" }
  ]
};
