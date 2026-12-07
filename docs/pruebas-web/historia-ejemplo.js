/* Datos INVENTADOS para ver el diseño de historia.html sin servidor (historia.html?ejemplo, solo Admin).
   No son lore del mundo: los nombres llevan «(ejemplo)» y los territorios del compendio se usan solo para tener filas.
   Mismo formato que devuelve historia_publica(), más estado y lados para poder probar las vistas de director y de cada Side. */
window.HISTORIA_EJEMPLO = (function () {
  const P = "publico", Q = "parcial", X = "privado";
  const ev = (id, nombre, o) => Object.assign({ id, nombre, resumen: "", descripcion: "", precision: "exacta", inicio: null, fin: null, margen: 0, en_curso: false, fecha_texto: "", epoca: null, categoria: "politica", importancia: 2, territorios: [], personajes: [], relacionados: [], imagen: "", estado: P, lados: ["A", "B"], revelaciones: [] }, o);
  return {
    epocas: [
      { id: "era-e1", nombre: "Primera era (ejemplo)", inicio: 0, fin: 820, inicio_aprox: true, color: null, orden: 1, estado: P, lados: ["A", "B"] },
      { id: "era-e2", nombre: "Era de los reinos (ejemplo)", inicio: 820, fin: 1390, color: null, orden: 2, estado: P, lados: ["A", "B"] },
      { id: "era-e3", nombre: "Era de las coronas rotas (ejemplo)", inicio: 1390, fin: 1655, color: null, orden: 3, estado: P, lados: ["A", "B"] },
      { id: "era-e4", nombre: "Era presente (ejemplo)", inicio: 1655, fin: null, color: null, orden: 4, estado: P, lados: ["A", "B"] },
      { id: "per-e1", padre: "era-e2", nombre: "Las primeras fundaciones", inicio: 830, fin: 1010, estado: P, lados: ["A", "B"] },
      { id: "per-e2", padre: "era-e2", nombre: "El siglo del comercio", inicio: 1150, fin: 1260, estado: P, lados: ["A", "B"] },
      { id: "per-e3", padre: "era-e3", nombre: "La guerra larga", inicio: 1420, fin: 1512, estado: P, lados: ["A", "B"] },
      { id: "per-e4", padre: "era-e4", nombre: "Los años del dragón", inicio: 1702, fin: null, estado: P, lados: ["A", "B"] }
    ],
    territorios: [
      { id: "civ-ejemplo", nombre: "Civilización de ejemplo", tipo: "civilizacion", padre: "thanea", estado: P, lados: ["A", "B"] },
      { id: "civ-secreta", nombre: "Imperio de ejemplo oculto", tipo: "civilizacion", padre: "sindra", estado: X, lados: ["A", "B"] }
    ],
    eventos: [
      ev("ev-e01", "Se encienden las primeras hogueras (ejemplo)", { precision: "aproximada", inicio: 60, margen: 40, categoria: "civilizaciones", importancia: 5, territorios: ["mundo"], epoca: "era-e1", resumen: "El acontecimiento más antiguo que alguien recuerda.", descripcion: "Texto de ejemplo. Aquí iría lo que el grupo sabe de este momento.\n\nUn segundo párrafo para ver cómo respira la ficha." }),
      ev("ev-e02", "Cae la estrella blanca (ejemplo)", { precision: "desconocida", epoca: "era-e1", categoria: "sobrenatural", importancia: 4, territorios: ["thanea"], resumen: "Nadie sabe el año, solo que fue en la primera era." }),
      ev("ev-e03", "Nace la Civilización de ejemplo", { precision: "aproximada", inicio: 300, margen: 60, categoria: "civilizaciones", importancia: 3, territorios: ["civ-ejemplo"] }),
      ev("ev-e04", "Fundación de la ciudad de ejemplo", { inicio: 845, categoria: "civilizaciones", importancia: 4, territorios: ["brurland"], epoca: "per-e1", relacionados: ["ev-e05"], descripcion: "La ciudad de ejemplo se levanta junto al río." }),
      ev("ev-e05", "La ciudad de ejemplo desaparece", {
        precision: "aproximada", inicio: 1180, margen: 15, categoria: "catastrofe", importancia: 4, territorios: ["brurland"], estado: Q,
        resumen: "Un día la ciudad ya no estaba.", descripcion: "Los viajeros que llegaron encontraron los cimientos y nada más. Así lo cuenta el grupo después de visitar las ruinas.",
        relacionados: ["ev-e04"],
        revelaciones: [
          { id: "rev-e1", orden: 1, titulo: "Hubo una guerra", texto: "En la segunda visita el grupo encontró restos de una batalla bajo las cenizas.", estado: P, lados: ["A", "B"], cambios: { categoria: "guerra", territorios: ["seosan"], relacionados: ["ev-e08"] } },
          { id: "rev-e2", orden: 2, titulo: "La causa verdadera", texto: "Texto privado de ejemplo: lo que el director sabe y el grupo todavía no.", estado: X, lados: ["A", "B"], cambios: { nombre: "Nombre secreto de ejemplo", territorios: ["civ-secreta"] } }
        ]
      }),
      ev("ev-e06", "Tratado del puente (ejemplo)", { inicio: 1201, categoria: "politica", importancia: 3, territorios: ["seosan", "mravec"], personajes: ["Un embajador sin ficha"], epoca: "per-e2" }),
      ev("ev-e07", "Ruta de las caravanas (ejemplo)", { precision: "intervalo", inicio: 1150, fin: 1260, categoria: "descubrimiento", importancia: 3, territorios: ["kalvia", "har", "seosan"], resumen: "Un intervalo que cruza tres territorios: una sola entrada." }),
      ev("ev-e08", "La guerra larga (ejemplo)", { precision: "intervalo", inicio: 1420, fin: 1512, categoria: "guerra", importancia: 5, territorios: ["mundo", "derrovia", "roah"], epoca: "per-e3", resumen: "Casi un siglo de guerra." }),
      ev("ev-e09", "Batalla del vado (ejemplo)", { inicio: 1433, categoria: "guerra", importancia: 3, territorios: ["mravec"], relacionados: ["ev-e08"] }),
      ev("ev-e10", "Batalla de las dos colinas (ejemplo)", { inicio: 1436, categoria: "guerra", importancia: 2, territorios: ["mravec"], relacionados: ["ev-e08"] }),
      ev("ev-e11", "Asedio de la torre (ejemplo)", { inicio: 1437, categoria: "guerra", importancia: 2, territorios: ["mravec"] }),
      ev("ev-e12", "Escaramuza del puente (ejemplo)", { inicio: 1439, categoria: "guerra", importancia: 1, territorios: ["mravec"] }),
      ev("ev-e13", "Saqueo del molino (ejemplo)", { inicio: 1440, categoria: "guerra", importancia: 1, territorios: ["mravec"] }),
      ev("ev-e14", "Paz de los tres sellos (ejemplo)", { inicio: 1512, categoria: "politica", importancia: 4, territorios: ["derrovia", "roah"], relacionados: ["ev-e08"] }),
      ev("ev-e15", "El templo cambia de dios (ejemplo)", { precision: "aproximada", inicio: 1290, margen: 20, categoria: "religion", importancia: 3, territorios: ["asmodeo"] }),
      ev("ev-e16", "Peste del invierno (ejemplo)", { precision: "intervalo", inicio: 1580, fin: 1584, categoria: "catastrofe", importancia: 3, territorios: ["dolbred", "asmodeo"] }),
      ev("ev-e17", "Coronación de una reina (ejemplo)", { inicio: 1660, categoria: "personajes", importancia: 3, territorios: ["brurland"], epoca: "era-e4" }),
      ev("ev-e18", "Los dragones vuelven (ejemplo)", { precision: "intervalo", inicio: 1702, en_curso: true, categoria: "sobrenatural", importancia: 4, territorios: ["mundo"], epoca: "per-e4", resumen: "Sigue pasando hoy." }),
      ev("ev-e19", "Lo que solo vio el Side B (ejemplo)", { inicio: 1710, categoria: "sobrenatural", importancia: 3, territorios: ["uldum"], lados: ["B"] }),
      ev("ev-e20", "Una conspiración (ejemplo, privada)", { inicio: 1178, categoria: "politica", importancia: 5, territorios: ["civ-secreta"], estado: X }),
      ev("ev-e21", "Mercado nuevo en el puerto (ejemplo)", { inicio: 1712, categoria: "civilizaciones", importancia: 1, territorios: ["kalvia"] }),
      ev("ev-e22", "El imperio reclama la costa (ejemplo)", { precision: "aproximada", inicio: 1100, margen: 30, categoria: "politica", importancia: 3, territorios: ["balutia"] }),
      ev("ev-e23", "Una canción que nadie sabe fechar (ejemplo)", { precision: "desconocida", categoria: "religion", importancia: 2, territorios: ["seosan"], resumen: "Sin fecha ni época: va abajo, en «Sin fecha conocida»." })
    ]
  };
})();
