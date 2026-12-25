/* Plano de Sepulkrad (plano.html?lugar=sepulkrad). Ciudad de fosa: la genera js/plano-fosa.js.
   Arriba, la ciudad radial de los monstruos de la Unión; en medio, la fosa de las catacumbas,
   que baja en terrazas hasta el lodo y el Trono de Ceniza. Coordenadas en metros, el norte arriba.
   Los ángulos van en grados: 0 al este, 90 al sur. */
window.PLANOS = window.PLANOS || {};
window.PLANOS.sepulkrad = {
  id: "sepulkrad",
  tipo: "fosa",
  titulo: "Sepulkrad",
  subtitulo: "Capital de la Unión de Osses",
  lugarId: "sepulkrad",
  semilla: 6113,
  ancho: 2700,
  alto: 1700,
  metrosPorUnidad: 1.5,
  interior: true,
  centro: [1330, 860],

  // la ciudad de arriba: anillos (radios) y avenidas en estrella
  anillos: [430, 530, 640, 745],
  cerco: 26,
  radiales: 12,
  giroRadiales: 15,
  anchoAvenida: 10,
  anchoAnillo: 8,
  anchoRonda: 12,
  tramo: 105,

  // la fosa: cada nivel es una terraza (su radio es el borde de abajo)
  fosa: {
    radio: 330, profundidad: 26, columna: 36, isla: 80,
    niveles: [
      { id: "galerias", nombre: "Las Galerías", radio: 262, lote: 17, cascadas: 3, alturas: [6, 10] },
      { id: "osarios", nombre: "Los Osarios", radio: 198, lote: 16, cascadas: 3, alturas: [5, 8] },
      { id: "criptas", nombre: "Las Criptas Hondas", radio: 140, lote: 15, cascadas: 2, alturas: [5, 7] }
    ],
    puentes: [60, 180, 300],
    giroRampa: 100, pasoRampa: 120, largoRampa: 110,
    giroCascadas: 20,
    torres: 6, giroTorres: 0,
    anguloTrono: 90
  },

  // barrios por sectores (de "desde" a "hasta" en grados) y anillos (0 = junto a la fosa)
  barrios: [
    { id: "mercado", nombre: "El Mercado", desde: 315, hasta: 15, anilloDesde: 0, anilloHasta: 1, tipo: "mercado",
      estilo: { techos: ["#9a8a7e", "#8e8896", "#a09282"], alturas: [2, 3] },
      texto: "<p>El barrio de los comerciantes, entre la fosa y el camino de Karnhold. Las tiendas abren de día y de noche. Muchos clientes no duermen.</p>" },
    { id: "callados", nombre: "Los Callados", desde: 15, hasta: 75, anilloDesde: 0, anilloHasta: 1, tipo: "callados", lote: 11, fondo: 11,
      estilo: { techo: "ninguno", paredes: ["#8f8a84", "#7f7a74", "#9a958d"], alturas: [1, 2], piedra: true },
      texto: "<p>Aquí viven los muertos que no sirven en ninguna guarnición. Las casas no tienen tejado ni puertas. Sus vecinos no los necesitan.</p>" },
    { id: "talleres", nombre: "Los Talleres", desde: 315, hasta: 75, anilloDesde: 2, anilloHasta: 3, tipo: "talleres",
      estilo: { techos: ["#9a8670", "#8e7c68", "#a48e76"], alturas: [1, 2] },
      texto: "<p>Curtidores, torneros de hueso y costureros de mortajas. Trabajan lo que llega de Karnhold.</p>" },
    { id: "guarnicion", nombre: "La Guarnición", desde: 75, hasta: 135, tipo: "guarnicion", lote: 26,
      estilo: { techos: ["#7e7a84", "#86828c"], alturas: [2, 2], techo: "dos-aguas" },
      texto: "<p>Cuarteles, establos y almacenes del ejército de la Unión. De aquí sale el camino del sur hacia Fuerte Desdén y Broneland.</p>" },
    { id: "cazaderos", nombre: "Los Cazaderos", desde: 135, hasta: 195, tipo: "cazaderos", lote: 18,
      estilo: { techos: ["#a89676", "#9c8a6c", "#b09c7c"], alturas: [1, 2] },
      texto: "<p>El barrio de los hombres bestia. Traen la carne y las pieles de Fauces Grises y hacen de guías para quien quiera cazar lejos de la ciudad.</p>" },
    { id: "canteros", nombre: "Los Canteros", desde: 195, hasta: 255, tipo: "canteros", lote: 24, fondo: 20,
      estilo: { techos: ["#9a958c", "#8e8a82", "#a49e94"], alturas: [1, 2], techo: "cuatro-aguas" },
      texto: "<p>Trolls y ogros de Fosonegro que trabajan la piedra y la madera de la ciudad. Las casas son grandes y bajas, hechas a su medida.</p>" },
    { id: "nigromantes", nombre: "La Cuesta de los Nigromantes", desde: 255, hasta: 315, tipo: "nigromantes", lote: 12,
      estilo: { techos: ["#746c80", "#7a7086", "#6c6478"], alturas: [3, 5], techo: "dos-aguas" },
      texto: "<p>Casas altas y estrechas de nigromantes, de sus aprendices y de sus sirvientes. El camino del norte lleva a la Cátedra de Ceniza.</p>" },
    // los niveles de la fosa
    { id: "galerias", nombre: "Las Galerías", nivel: 1, angulo: 270,
      texto: "<p>El primer nivel de las catacumbas, abierto al cielo. Las criptas se usan como casas. Viven aquí vivos y muertos.</p>" },
    { id: "osarios", nombre: "Los Osarios", nivel: 2, angulo: 270,
      texto: "<p>Las paredes de este nivel están hechas de cráneos y huesos apilados. Casi todos sus vecinos son muertos.</p>" },
    { id: "criptas", nombre: "Las Criptas Hondas", nivel: 3, angulo: 270,
      texto: "<p>El nivel más hondo de las criptas. Lo guarda la gente del Trono y casi nadie baja sin un motivo.</p>" }
  ],

  // plazas (anillo y avenida a su izquierda) y recintos cerrados
  plazas: [
    { id: "mercado", anillo: 1, radial: 10, mercado: true, torre: true },
    { id: "armas", anillo: 1, radial: 3, torre: true },
    { id: "catedra", anillo: 2, radial: 8, torre: true }
  ],
  recintos: [
    { id: "permiso", anillo: 3, radial: 1, tipo: "humanos", lote: 13, comercio: "humanos",
      estilo: { techos: ["#b07a5c", "#a4765c"], paredes: ["#d8ccb4"], alturas: [1, 2], piedra: false } }
  ],
  // lo que se ve de Karnhold en el borde del plano
  fuera: [
    { id: "karnhold", nombre: "Karnhold", centro: [2441, 1158], radio: 240, dxEtiqueta: -60, dyEtiqueta: -40 }
  ],

  caminos: [
    { id: "karnhold", nombre: "Camino de Karnhold", destino: "Karnhold", lugarId: "karnhold", angulo: 15, hacia: [2209, 1096], serpentea: 0, sinLetrero: true },
    { id: "descanso", nombre: "Camino del Descanso", destino: "Descanso de los Vivos", lugarId: "descanso-de-los-vivos", angulo: 45, hacia: [2210, 1740] },
    { id: "sur", nombre: "Camino de Broneland", destino: "Fuerte Desdén", lugarId: "fuerte-desden", angulo: 75, hacia: [1566, 1740], ancho: 9 },
    { id: "fauces", nombre: "Camino de los cazadores", destino: "Fauces Grises", lugarId: "fauces-grises", angulo: 135, hacia: [450, 1740] },
    { id: "fosonegro", nombre: "Camino de las canteras", destino: "Fosonegro", lugarId: "fosonegro", angulo: 195, hacia: [-40, 493] },
    { id: "catedra", nombre: "Camino de la Cátedra", destino: "Cátedra de Ceniza", lugarId: "catedra-de-ceniza", angulo: 285, hacia: [1571, -40] }
  ],

  comercios: {
    mercado: { carniceria: 3, especiero: 2, empeno: 2, taberna: 2, joyeria: 1, sastreria: 1 },
    callados: { mortajas: 1 },
    talleres: { curtiduria: 3, mortajas: 2, cordeleria: 2, carpinteria: 1 },
    guarnicion: { armeria: 3, herreria: 2, establo: 2 },
    cazaderos: { carniceria: 3, curtiduria: 2, taberna: 1, establo: 1 },
    canteros: { herreria: 2, carpinteria: 2, taberna: 2 },
    nigromantes: { botica: 3, libreria: 2, escribania: 2, cereria: 2 },
    humanos: { panaderia: 1, sastreria: 1 }
  },

  // la maqueta 3D
  poblacion: { vivos: 0.32, alzados: 0.43, trolls: 0.25, pieles: ["#8a7a5a", "#6e6a4a", "#7a5a4a", "#9a8a6a", "#5f6a58"] },
  ambiente: { niebla: 0xa7aa9c },
  suelo: { calle: "#8e8979", empedrado: "#aaa394", manzana: "#9a9282", camino: "#b3ac9b" },   // fuera, tierra muerta; dentro, losas grises
  // fauna del bestiario de Osses: budgers volando dentro de la fosa y sobre la ciudad, bonemares en la Plaza de Armas y en las puertas, sabuesos corruptos ante el Trono
  fauna: [
    { especie: "budger", en: "sitio:columna", n: 16, radio: 200, alto: -30 },
    { especie: "budger", en: "sitio:columna", n: 8, radio: 520, alto: 75 },
    { especie: "bonemare", en: "sitio:plaza:armas", n: 10, radio: 28 },
    { especie: "bonemare", en: "puertas", n: 2, radio: 8 },
    { especie: "sabueso", en: "sitio:trono", dy: 14, n: 6, radio: 12 },
    { especie: "sabueso", en: "puertas", n: 1, radio: 6 }
  ],
  tonosArboles: [0x9a9686, 0x8a8676, 0xa8a492, 0x7a7668],
  estandarte: { fondo: "#3d3a38", franja: "#9a9486" },

  lugares: [
    { id: "trono", icono: "trono", en: "sitio:trono", nombre: "El Trono de Ceniza",
      texto: "<p>Desde aquí, en el nivel más hondo que conocen los vivos, gobierna la Unión de Osses. Se llega por la escalera que baja por dentro de la columna, o por la última rampa y la calzada que cruza el lodo. Pocos vivos lo han visto.</p>" },
    { id: "columna", icono: "torre", en: "sitio:columna", nombre: "La Columna",
      texto: "<p>Una columna de vértebras enormes que sube desde el fondo de la fosa hasta la altura de la calle. Nadie sabe de qué criatura son. Tres puentes la unen al borde, y por dentro baja una escalera hasta el Trono.</p>" },
    { id: "lodo", icono: "aljibe", en: "sitio:lodo", nombre: "El Lodo",
      texto: "<p>Todo lo que corre por los canales de la fosa acaba aquí. Es verde y espeso, y de noche brilla un poco. Rodea la isla del Trono.</p>" },
    { id: "pozo", icono: "calabozo", en: "sitio:pozo", nombre: "El pozo tapado", nivel: 2,
      texto: "<p>Una boca redonda en la isla del fondo, tapada con losas y cadenas. La guardia del Trono no deja que nadie se acerque.</p>" },
    { id: "rampas", icono: "salida", en: "sitio:rampa-1", nombre: "Las rampas",
      texto: "<p>Cada nivel tiene una sola rampa hacia el siguiente, y cada una está en otro lado de la fosa. Para bajar hay que cruzar cada nivel hasta la rampa siguiente.</p>" },
    { id: "torres", icono: "torre", en: "sitio:torre-1", nombre: "Las torres de hueso",
      texto: "<p>Torres hechas con huesos fosilizados de criaturas que nadie ha podido identificar. Seis rodean la fosa y otras tres se levantan en las plazas.</p>" },
    { id: "plaza-mercado", icono: "mercado", en: "sitio:plaza:mercado", nombre: "La Plaza del Mercado",
      texto: "<p>Monstruos de todo el imperio compran y venden aquí sin esconderse. Hay carne de Fauces Grises, piedra de Fosonegro y mercancía de Karnhold.</p>" },
    { id: "plaza-armas", icono: "cuartel", en: "sitio:plaza:armas", nombre: "La Plaza de Armas",
      texto: "<p>Aquí forman las tropas que salen hacia Broneland por el camino del sur. Vivos y alzados forman juntos.</p>" },
    { id: "plaza-catedra", icono: "templo", en: "sitio:plaza:catedra", nombre: "La Plaza de la Cátedra",
      texto: "<p>Al final del camino que baja de la Cátedra de Ceniza. Los nigromantes recién formados entran por aquí en la ciudad.</p>" },
    { id: "permiso", icono: "refugio", en: "sitio:recinto:permiso", nombre: "El Permiso",
      texto: "<p>Unas pocas casas tapiadas donde viven los humanos con permiso de residencia. El permiso se puede revocar en cualquier momento. Tiene una sola puerta, con guardia día y noche.</p>" },
    { id: "karnhold", icono: "calabozo", en: "sitio:fuera:karnhold", lugarId: "karnhold" }
  ]
};
