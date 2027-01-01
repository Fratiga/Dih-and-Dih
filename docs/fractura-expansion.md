# La Fractura: expansión a trece ejércitos

Documento de reglas y de trabajo. Todo lo que sigue es plan. Todavía no hay código. Se cierra aquí lo que pueda obligar a rehacer cosas después. Los números son una primera estimación y se ajustan con simulaciones.

Estado: aprobado el concepto el 29-oct-2026. **La primera versión jugable de la expansión se programó el 11-nov-2026** (ver «Estado de la implementación»). El resto del documento sigue siendo la referencia de diseño.

## Estado de la implementación (11-nov-2026)

Reglas versión 3 (`FRACTURA_DATOS.REGLAS`). Una guerra guardada o un duelo empezados con otra versión no se pueden continuar.

Hecho:

- **Trece ejércitos** con sus tropas (nombre y aspecto por ejército sobre los cinco roles), su exclusiva y su mecánica: fortalezas (Brurland), investigación (Dolbred), Ánima (Osses), oro (Compañía), caza mayor (Hijos del Acero), consagración (Santos de Asmodeo), noche y sobornos (Nikaalia), duelo (Seosan), furia (Okran), el mar (Pelgiria), devorar y adaptar (Mravec), taller (Nernib) y tributo (Balutia). Pólvora para las tropas marcadas.
- **Héroes**: uno por ejército (tres candidatos en Dolbred, con el nombre sorteado por la semilla), con requisitos, coste, efectos pasivos y habilidades. La máquina los invoca y usa sus habilidades.
- **De 2 a 8 bandos** contra la máquina, todos contra todos o en dos equipos (visión compartida). Tregua de 3 turnos con más de dos bandos, eliminación al perder la capital, Refugio, ejércitos que se deshacen (Osses y Mravec), límite de turnos según los bandos (35 con 2, 5 más por cada bando, 10 más en los mapas de mar).
- **Mapas** de tamaño según los bandos (17x13 con 2, hasta 27x25 con 8; 4 casillas más de ancho y de alto en los mapas de mar), con biomas agrupados y una provincia alrededor de cada ciudad, fortaleza y el Núcleo.
- **Formas de mapa** (ver «El mar»): continente, tierra de lagos, ríos, continentes, archipiélago, mar interior, sierras, cráter, valles, penínsulas y marismas.
- **El mar** (ver más abajo): agua navegable, embarque, muelles en tres niveles, ocho barcos y una marina distinta para cada ejército.
- **Pactos y traición** en las guerras de más de dos bandos (sección 13), con desertores que otros bandos pueden reclutar.
- **Frentes** (12-nov-2026): una rotación de guerras ya montadas contra la máquina, la misma para todos (sale de la fecha, `js/fractura-frentes.js`). Tres al día (escaramuza, guerra abierta y frente duro) y una gran guerra a la semana. Solo los frentes dan cartas, una vez cada uno; una guerra libre no da nada. El nivel lo vuelve a calcular el servidor con los bandos y la dificultad: escaramuza (2 bandos en normal, tramo bueno), guerra (3 o 4 bandos, o difícil, tramo excelente) y gran guerra (5 o más, o 4 en difícil, tramo extraordinario). Pasa por el sistema oficial de recompensas, con sus topes y sellos.
- **Mesas** (12-nov-2026): guerras entre jugadores de 2 a 8, por turnos y cada quien cuando puede, con plazas para la máquina si se quiere. Cada jugador apuesta las cartas que quiera, o ninguna, sin que tengan que parecerse; todos dan su visto bueno a lo que hay en juego antes de empezar. Quien gana se lleva las cartas de los que pierden (si ganan varios, se reparten por turnos de la más rara a la más común). Si a alguien se le pasa el plazo, otro puede pedir que juegue la máquina. El final lo avisa cada navegador y con apuestas hace falta más de la mitad o la confirmación de todos los que pierden; si los avisos chocan, lo resuelve el admin. SQL en `docs/fractura-3_frentes_y_mesas.sql`, repetición de la guerra en `js/fractura-mesa.js`. Sustituyen a los duelos de dos (`fractura_partidas` queda sin uso).
- **La máquina en los mapas de mar**: ya no cuenta una flota cerca como amenaza a su capital, así que sigue atacando. Se probaron asaltos concentrados y desembarcos en oleadas y no mejoraban nada, así que no se dejaron.
- **Mercado de las Sombras**: si Nikaalia está en la guerra, una ciudad sin dueño cercana a su capital (la segunda más cercana) es el Mercado. Da 2 de oro por turno a quien la tenga y es el requisito de Don Ottavio.
- **Noche eterna** de verdad: a las tropas de Nikaalia no se las ve hasta tener a alguien al lado. Sí se las ve en ciudades, fortalezas y sobre el Núcleo, y la que ataca queda a la vista hasta su siguiente turno.
- **Duelo de Seosan** completo: +2 de ataque contra una unidad sola y, en ese combate, nadie recibe ayuda de los de al lado (ni auras, ni formación, ni el guerrero que cubre).
- **La máquina** con varios rivales y manías por ejército. Hace muelles y barcos según lo marinero que sea y lo que pese el agua en el mapa, cruza embarcando, propone pactos y, según su carácter, los traiciona.
- **Mapa en Phaser**: mar abierto o abismo animado, agua navegable más clara con su borde, costa, suelo horneado, caminos, bosques y sierras con volumen, provincias con el color del dueño, niebla de bordes blandos, figuras por tropa, por héroe y por barco, barca bajo las tropas embarcadas, animaciones por tipo de arma.
- **Interfaz**: portada, códice (con la marina y la palabra de cada ejército), ayuda, ajustes, pantalla completa, recursos con desglose, tira de bandos, minimapa, tarjeta de selección, ciudad con tropas, flota, edificios y héroe, árbol del saber, marcador con pactos, crónica, resumen de ronda, atajos y sonido.
- **Retratos** por tropa y ejército, a juego con las figuras del mapa.
- Pruebas de las mesas: `node tools/probar-fractura-mesa.js [mesas]` (varios navegadores que solo se pasan lo que guarda el servidor tienen que ver la misma guerra) y `BD=fractura_mesas sh docs/pruebas/t_fractura_mesas.sh` (apuestas, reparto, disputas y plazos en la base local).
- Prueba automática: `node tools/probar-fractura.js [guerras] [bandos]`. Recorre los tipos de Fractura y las formas de mapa, comprueba la coherencia del estado y que la misma semilla da la misma guerra, y cuenta barcos, embarques, pactos y traiciones.

Diferencias con el plan:

- El Vigilante pide la Catedral y 12 casillas consagradas. El plan decía 3, pero la capital ya consagra 9 al empezar, así que 3 se cumplían en el turno 1. Con 12 hay que consagrar algo fuera de la capital.
- La Contención de Rykerd: sin el Maestro Cazador ataca a lo más cercano durante 3 turnos.
- Los pactos son de dos bandos y cada bando solo puede tener uno. El porcentaje de desertores (25 %) es fijo.
- El efecto de la traición en la campaña es más sencillo que en el plan: los que desertan se retiran del ejército del traidor, sea la guerra del tipo que sea.

Pendiente:

- Pegar `docs/fractura-3_frentes_y_mesas.sql` en Supabase (también enciende las recompensas de La Fractura).
- Simulaciones de equilibrio por emparejamiento. Las estadísticas de las exclusivas, los héroes y los barcos siguen siendo provisionales.
- Toda la sección de retención (contratos, rachas, remontada, némesis activo, códice de campaña, Fractura del día).
- Retratos propios para líderes y héroes (hoy usan su figura del mapa). Adam y Rykerd ya tienen figura propia según las referencias del autor.
- El móvil queda fuera por decisión del autor (11-nov-2026).

### El mar

- **Agua navegable y mar abierto.** El agua clara (`agua`) se navega. El mar oscuro de fuera (`vacio`) no. Alrededor de toda la tierra hay dos casillas de agua navegable. El Horizonte Roto no tiene mar.
- **Formas de mapa** (`FORMAS_MAPA`, opción `forma` al crear la guerra): continente (una masa de tierra), tierra de lagos, ríos (bajan del centro al mar, con vados cada pocas casillas), continentes (cada bando en su tierra, con el Núcleo en una isla), archipiélago y mar interior (anillo de tierra con el Núcleo en una isla). En las tres últimas hace falta el mar para llegar a los demás y todos empiezan con un muelle. Desde el 25-dic-2026 hay cinco formas de tierra con relieve propio, trazado sobre los rayos que van del centro a cada capital y al medio entre dos vecinas (así respeta la simetría): sierras (una cordillera de dos casillas entre cada dos bandos, con dos puertos), cráter (anillo de montañas alrededor del Núcleo con una puerta hacia cada capital y la hondonada rica en maná o ánima), valles (tierras altas de montaña y bosque con valles de cada capital al centro y un camino en anillo), penínsulas (un brazo de tierra por bando unidos en el centro, agua entre ellos) y marismas (charcas y canales, sin montañas). En las crestas no se colocan ciudades, fortalezas ni costuras. Los frentes las usan desde el 26-dic-2026; los abiertos antes no cambian.
- **Embarcar.** Con un Muelle en cualquiera de tus ciudades (o de un aliado), todas tus tropas pueden entrar en el agua desde cualquier orilla. Entrar gasta el movimiento. Embarcada, una tropa mueve 3, no ataca y no tiene defensa. Desembarcar cuesta 1 y gasta lo que quede.
- **Combate.** A lo que está en el agua solo le llegan las tropas con alcance 2 o más y los barcos. Una tropa embarcada no responde a los golpes.
- **Muelles.** Muelle (botar galeras, +1 de alimento y +1 de oro), Astillero (brulotes y barcos propios de nivel 2) y Atarazana (galeones de bombardas). Piden agua a dos casillas de la ciudad y no ocupan hueco. Los barcos salen al agua de al lado y se reparan junto a un muelle propio.
- **Barcos comunes.** Galera (11 de vida, 3 de ataque, alcance 2, mueve 4), Brulote (+3 contra lo que está en el agua, rápido y frágil) y Galeón de bombardas (alcance 3, +2 contra ciudades y fortalezas, no puede moverse y disparar).
- **Barcos propios.** Bergantín (Pelgiria, dispara y sigue navegando), Trirreme (Balutia, embiste con +3 si avanza dos casillas), Acorazado de vapor (Nernib, muy duro, no come), Nave de los ahogados (Osses, se paga con Ánima, se cura al matar) y Carraca mercante (Compañía, da 2 de oro por turno).
- **Cada ejército, a su manera** (`FACCIONES[f].naval`):
  - Maestros: Pelgiria. Embarcan sin muelle y sin perder el turno ni la defensa, pelean embarcados, muelles a mitad de precio, barcos con +1 de movimiento y +1 de ataque.
  - Buenos: Compañía Dorada (cada muelle rinde 2 de oro más), Nikaalia, Seosan (barcos con +1 de movimiento), Nernib (barcos con +1 de defensa), Balutia.
  - Corrientes: Caballeros del Reino, Dolbred (sus arcanistas pueden secar una casilla de agua con Transmutación), Santos de Asmodeo.
  - Flojos: Hijos del Acero (no pasan del Astillero).
  - Torpes: Okran (muelles al doble, solo galeras, embarcados mueven 2).
  - A su manera: Osses. Cruzan por el fondo sin muelle, despacio y con su defensa. Solo galeras y la Nave de los ahogados.
  - Negados: Mravec. Ni muelles ni barcos. Cruzan en balsas, despacio y sin defensa.

## 1. Qué cambia

- Los ejércitos pasan de seis a trece.
- Cada ejército tiene sus propias tropas (nombre, texto y dibujo) sobre los mismos cinco roles de hoy, más una exclusiva.
- Cada ejército tiene un único héroe invocable, con requisitos propios. Dolbred tiene un sorteo de tres.
- Cada ejército tiene una mecánica propia y una curva de poder esperada.
- Los Peregrinos del Alba pasan a ser los Santos de Asmodeo. Los Hijos del Acero se quedan, con Rykerd como héroe.

Lo que no cambia: el motor determinista, la campaña (rangos, casas, reliquias, caídos), las guerras entre jugadores y la regla de que lo que pasa en la Fractura no altera la historia del mundo.

## 2. Los trece ejércitos

| Nombre visible | Identificador | Mecánica propia | Líder |
|---|---|---|---|
| Brurland (Caballeros del Reino) | `caballeros-del-reino` | Fortalezas más fuertes. Magia rudimentaria: su escuela arcana no pasa del escalón 2 | Mariscal del Reino |
| Dolbred (Academia Arcana) | `academia-arcana-de-dolbred` | Investigar más barato | Rector de la Academia |
| Osses (Trono de Ceniza) | `trono-de-ceniza` | Todo se paga con Ánima | Ceniza Coronada |
| Compañía Dorada | `compania-dorada` | Oro | Capitán General |
| Hijos del Acero | `hijos-del-acero` | +2 de ataque a monstruos y criaturas salvajes | Maestro Cazador |
| Santos de Asmodeo | `santos-de-asmodeo` | Consagración | Primado de Ithranor |
| Nikaalia (Natonocturnos) | `nikaalia` | Noche eterna y sobornos | El Don |
| Seosan | `seosan` | Duelo | Gran Maestro de Kaishoto |
| Okran | `okran` | Furia | Jefe de Vornhaal |
| Pelgiria (Hermandad de Cala Ronca) | `pelgiria` | Navegar | Capitán de la Hermandad |
| Mravec | `mravec` | Devorar y adaptar | La Satrapía |
| Nernib | `nernib` | Taller | Oligarca |
| Balutia | `balutia` | Tributo | Emperador |

Los identificadores antiguos se conservan (ver sección 8). Los nombres visibles pueden cambiar sin tocar los identificadores.

### Anclas de lore

- **Brurland.** Adam Kovacs, capitán de los Caballeros del Reino. Instituto Vesalio. Ocupación de Broneland por Osses.
- **Dolbred.** Miraveil con sus siete torres, la Academia y los tratados «Fundamentos de...». Guardián de Vaelmoot. Konnovan, el zorro de fuego del bosque.
- **Osses.** Sepulkrad y Ceniza Coronada. Cátedra de Ceniza. Fuerte Desdén, donde se retiene a Rykerd.
- **Compañía Dorada.** Mano de Oro, que ha servido y combatido contra casi todas las naciones.
- **Hijos del Acero.** Cazadores de monstruos a sueldo. Cobraron el triple por la cacería de Rykerd.
- **Santos de Asmodeo.** Teocracia humana de clérigos y paladines, desconfiada de las demás razas. Catedral de la Vigilia, del Alba y de la Pureza, Fyre, Vigía del Camino, Bosque de las Confesiones. Es el brazo armado de la Iglesia de Asmodeo, con el tono de una cruzada. Conserva de los Peregrinos lo sagrado: curación, paladines y santuarios.
- **Nikaalia.** Noche eterna bajo un domo de Nigredo. Umbrathil, Bajovela, Mercado de las Sombras. Los Natonocturnos son gánsteres de estilo noir.
- **Seosan.** Escuelas marciales que se respetan entre sí, duelos formales, la religión Senkai y la leyenda del Kirin. Kaishoto es la capital.
- **Okran.** Clanes bárbaros y hombres bestia. Vornhaal, Círculo de Huesos, Tierras Altas.
- **Pelgiria.** Archipiélago. Thalassar, Cala Ronca, Puerto Franco, los escudontes (tortugas gigantes de mar). La Hermandad de Cala Ronca es un invento pirata para la Fractura, con aire de gánster de cubierta y pólvora.
- **Mravec.** Satrapía de insectoides, descendientes de Reginamex, la Reina Hormiga. Quitinismo. Zaphara, Kelbara, la Madre del Desierto y los gusanos de arena. Su mecánica toma de las hormigas quimera de Hunter x Hunter y del aire de Silithus y Ahn'Qiraj.
- **Nernib.** Ciudad-estado de gnomos y warforged. Autómatas, Guardiópetras, Mirmeción (guardianes contra hormigas gigantes), Balistrix, Runexis.
- **Balutia.** Imperio de legiones. La Ergástula, el Yunque Ardiente y las dodogamas. Utiliza las costumbres locales como herramienta de dominio.

## 3. Tropas

Los cinco roles de siempre (primera línea, hostigador, artillería, tanque, infiltrador) más una exclusiva. Cada ejército pone nombre, texto y dibujo. Donde la tabla marca **P** hay silueta propia. Donde no, la tropa comparte base y solo cambia nombre y colores. Cada tropa se compone de piezas intercambiables: cuerpo del rol, cabeza o yelmo de la facción, arma y paleta.

🔫 usa pólvora. ★ puede devorar y adaptar (solo tres tropas en total, las de Mravec).

| Ejército | Primera línea | Hostigador | Artillería | Tanque | Infiltrador | Exclusiva |
|---|---|---|---|---|---|---|
| Brurland | Miliciano (P) | Montaraz | Hechicero de armas | Escudero de Hierro | Batidor | Caballero |
| Dolbred | Guardián del Colegio | Cartógrafo de campo | Adepto (P) | Armadura animada (P) | Ilusionista | Archimago |
| Osses | Caminante (P) | Acechador | Nigromante de la Cátedra (P) | Abominación (P) | Carroñero | Legión de huesos |
| Compañía Dorada | Alabardero a sueldo | Ballestero contratado (P) | Hechicero a sueldo | Escudero de Oro | Cuchillo de alquiler | Mercenario |
| Hijos del Acero | Alanceador de caza | Batidor de caza | Alquimista de cazadores | Escudero de cacería | Rastreador | Ballestero pesado |
| Santos de Asmodeo | Cruzado (P) | Vigía del Camino | Oficiante del Alba | Paladín de la Pureza (P) | Confesor | Consagrador |
| Nikaalia | Matón (P) | Pistolero de callejón 🔫 | Alquimista de Bajovela | Guardaespaldas | Sicario | Capo |
| Seosan | Discípulo de escuela (P) | Arquero de Yumigaoka | Monje de Senkai (P) | Guardián de templo | Sombra de Tetsumura | Maestro de escuela |
| Okran | Guerrero de clan (P) | Lanzador de huesos | Chamán de huesos | Gran hombre bestia (P) | Acechador de estepa | Berserker |
| Pelgiria | Marinero de abordaje | Arcabucero de cubierta 🔫 | Cañonero 🔫 | Jinete de escudonte (P) | Contrabandista | Barrilero |
| Mravec | Guerrera del Panal ★ | Escupidor de ácido | Sacerdote de Quitina | Centinela de quitina (P) | Acechador de arena ★ | Quimera ★ |
| Nernib | Operario acorazado | Artillero de Balistrix 🔫 | Artificiero gnomo | Warforged (P) | Explorador mecánico | Autómata |
| Balutia | Legionario (P) | Auxiliar de provincias | Pirotecnista del Yunque 🔫 | Pretoriano | Delator de la Corte | Condenado de la Ergástula |

El Eco (magia única, escuela arcana 4) sigue siendo común a todos y no cambia.

### Exclusivas nuevas: estadísticas provisionales

Formato: vida / ataque / defensa / movimiento / alcance. Las exclusivas que ya existen no cambian.

| Tropa | Estadísticas | Coste | Requiere | Efecto |
|---|---|---|---|---|
| Capo (Nikaalia) | 9 / 4 / 1 / 3 / 1 | 2 comida, 4 oro | Cuartel | Los aliados adyacentes ganan +1 de ataque |
| Maestro de escuela (Seosan) | 10 / 5 / 1 / 4 / 1 | 3 comida, 4 oro, 1 mineral | Cuartel | +2 de ataque contra una unidad que está sola |
| Berserker (Okran) | 11 / 4 / 0 / 3 / 1 | 3 comida, 2 oro | Nada | Furia reforzada: +1 de ataque extra a partir de la mitad de vida |
| Barrilero (Pelgiria) | 6 / 3 / 0 / 3 / 1 | 1 comida, 3 oro | Nada | Al morir explota: 3 de daño en 3x3 |
| Quimera (Mravec) ★ | 11 / 4 / 2 / 3 / 1 | 3 comida, 2 oro, 2 mineral | Cuartel | Devora y adapta |
| Autómata (Nernib) | 8 / 3 / 2 / 3 / 1 | 2 materiales, 1 mineral | Taller | Sin comida |
| Condenado de la Ergástula (Balutia) | 8 / 3 / 1 / 3 / 1 | 1 comida, 1 oro | Nada | Tropa barata |
| Consagrador (Asmodeo) | 9 / 1 / 1 / 3 / 1 | 2 comida, 2 oro | Santuario | Cura 4 a los aliados de al lado al empezar tu turno (el rol del Sanador) |

### Escala común

Para no ajustar a mano 78 emparejamientos, cada tropa se mide con un presupuesto de puntos aproximado: vida / 2 + 1,5 por cada punto de ataque, defensa y alcance + 1 por movimiento. Una tropa común ronda los 9 a 11 puntos y una exclusiva, los 11 a 13. Los héroes quedan por tramos, según su nivel (sección 5). La escala sirve para detectar tropas fuera de línea. No sustituye a las simulaciones.

## 4. Mecánicas propias

Cada mecánica tiene una regla de una línea para que no quede ambigua.

| Mecánica | Ejército | Regla |
|---|---|---|
| Fortalezas fuertes | Brurland | Las fortalezas dan +1 de defensa extra. La escuela arcana tiene techo en el escalón 2 (no hay Eco ni archimagos) |
| Investigación barata | Dolbred | Investigar cuesta un 25 % menos de maná |
| Ánima | Osses | Sin comida. Cada baja deja Ánima extra. Las ciudades dan 1 de oro menos |
| Oro | Compañía | +3 de oro por ciudad y 12 de oro extra al empezar. Los mercenarios no necesitan edificio |
| Caza mayor | Hijos del Acero | +2 de ataque contra monstruos y criaturas salvajes |
| Consagración | Santos de Asmodeo | Una casilla consagrada (la ciudad y un anillo alrededor) da +1 de defensa a los aliados y cura 1 más por turno. Consagrar cuesta un turno de un Consagrador |
| Noche eterna | Nikaalia | Los rivales ven una casilla menos. Una unidad escondida no se puede seleccionar ni atacar hasta que un enemigo esté a 1 casilla. Los sobornos cuestan oro y cambian de bando a una criatura salvaje 2 turnos |
| Duelo | Seosan | +2 de ataque a una unidad que ataca a otra que está sola, y ambas se quedan sin ayuda de aliados adyacentes |
| Furia | Okran | +1 de ataque por cada 25 % de vida perdida, con tope de +3 |
| Navegar | Pelgiria | Solo las unidades de Pelgiria cruzan casillas de agua, a coste 1 |
| Devorar y adaptar | Mravec | Solo tres tropas (★). Quien mata gana un rasgo según el rol del muerto: primera línea, +2 de vida máxima; hostigador, +1 de alcance; artillería, +1 de ataque; tanque, +1 de defensa; infiltrador, +1 de movimiento. Máximo 2 rasgos por unidad y por guerra, sin repetir el mismo. Una unidad con 2 rasgos no gana más. Las tropas creadas durante la guerra también pueden adaptarse |
| Taller | Nernib | Un Autómata gratis cada 4 turnos, máximo 3 vivos. Si no hay casilla libre se salta ese turno |
| Tributo | Balutia | Al conquistar una ciudad aparece un Auxiliar de provincias. Una vez por ciudad, máximo 3 por guerra |

### Pólvora

- Daño alto. El disparo consume la recarga y esta se recupera al empezar tu siguiente turno.
- No se puede mover y disparar en el mismo turno.
- «Atraviesa 1»: resta 1 a la defensa del objetivo solo en ese golpe, y se aplica una sola vez en el cálculo de daño.

## 5. Héroes

### Reglas comunes de invocación

1. Cada ejército tiene un único héroe. Dolbred tiene un sorteo al empezar la guerra.
2. Se puede invocar una sola vez por guerra y no vuelve si cae.
3. Los requisitos se comprueban solo al invocar. Si después se pierde el edificio, el héroe sigue.
4. Las condiciones de partida (bajas, saqueos, duelos, regiones) cuentan solo los acontecimientos de esa guerra.
5. Aparece junto a la ciudad desde la que se invoca. Si no hay casilla libre, el botón queda apagado con el motivo.
6. Cuenta para el máximo de unidades (18).
7. Son ecos. No entran en la lista de soldados, no ganan experiencia y no llevan equipo.
8. Lo que crean (mercenarios, autómatas) se queda aunque el héroe caiga.
9. La interfaz muestra los requisitos como una lista con marca de cumplido o pendiente y la cantidad que falta.
10. Dolbred: el sorteo usa el generador de la propia guerra, así que es reproducible.

### Niveles

| Nivel | Vida | Ataque | Defensa | Uso |
|---|---|---|---|---|
| 1 | 18 a 20 | 4 a 5 | 3 a 4 | Requisitos moderados |
| 2 | 22 a 24 | 5 | 3 | Requisitos altos |
| 3 | 30 | 6 | 3 | El más difícil de invocar y el más recompensante |

### Lista

| Nivel | Héroe | Ejército | Requisitos | Efecto principal |
|---|---|---|---|---|
| 1 | Adam Kovacs (lore) | Brurland | Fortaleza propia y herrería. Coste: 3 comida, 4 oro, 3 mineral | Los aliados a 2 casillas ganan +1 de ataque. Activa: «Formad filas», los adyacentes ganan +1 de defensa hasta tu próximo turno (cada 3 turnos) |
| 1 | Mano de Oro (lore) | Compañía | 12 de oro, sin edificio | Llega con 2 Mercenarios. +2 de oro por turno mientras viva. Activa: paga 4 de oro y una criatura salvaje adyacente lucha por ti 3 turnos |
| 1 | Primer Engranaje (lore) | Nernib | Taller y 10 de materiales | Crea 2 Autómatas. Tus Autómatas tienen +1 de ataque |
| 1 | Don Ottavio Umbral (invento) | Nikaalia | Controlar el Mercado de las Sombras y 10 de oro de soborno | Sus sobornos cuestan la mitad. Aura que oculta a los aliados adyacentes |
| 2 | Maestros de los Colegios | Dolbred | Torre de magia, escuela arcana 3 y 10 de maná | Ver abajo |
| 2 | El Ceniciento | Osses | Escuela de muerte 3, 10 de Ánima y un aliado caído en esa guerra | Habilidad de Ceniza Coronada: alza una vez a la unidad aliada caída más fuerte con 2 de vida. Cuando muere un aliado cercano aparece una Legión de huesos gratis (máximo 1 por turno) |
| 2 | El Vigilante (invento) | Asmodeo | Catedral en la ciudad y 3 casillas consagradas | Consagra las casillas que pisa. Los aliados cercanos ignoran el primer golpe de cada turno |
| 2 | Kirin (lore) | Seosan | Dojo y 3 duelos ganados | Ataque eléctrico en línea. Los enemigos que golpea no pueden retirarse ese turno |
| 2 | Ebonrabia (lore) | Okran | Círculo de Huesos y 3 bajas sin perder una unidad | Furia ampliada (tope de +5). Se cura al matar |
| 2 | Capitana Dientesal (invento) | Pelgiria | Puerto propio y haber saqueado 2 ciudades | «Andanada de barriles»: 3 de daño en 3x3. «Limonada de a bordo»: cura 3 a los aliados cercanos |
| 2 | Zaphar, primer vástago (invento) | Mravec | Haber devorado 5 enemigos | Devora y adapta sin tope. Los rasgos de los muertos se suman a él |
| 2 | Legada Orsa Valcarón (invento) | Balutia | Controlar 3 regiones | El Tributo da una tropa de nivel superior. Los aliados de provincias ganan +1 de defensa |
| 3 | Rykerd, El Imperdonable (lore) | Hijos del Acero | Cuatro condiciones, ver abajo | Temible, Rencor, +2 contra monstruos, Contención |

### Dolbred: los tres Colegios

Las tres escuelas de magia de la Academia se llaman Colegios. No se confunden con la Cátedra de Ceniza de Osses. Al empezar la guerra el juego sortea un candidato por Colegio. Ves los tres que salen y puedes invocar uno.

| Colegio | Candidatos | Aspecto | Efecto |
|---|---|---|---|
| **Brasa Viva** (ataque) | Ilvaren Brasalba, o Konnovan (lore, zorro de fuego) | Elfo de fuego, melena y túnica a medio arder. O el zorro | Alcance 3. Activa «Pira»: 3 de daño en 3x3 cada 4 turnos |
| **Humores** (apoyo) | Maese Croacio Verruguilla, o el Decano de los Fundamentos (lore) | Hombre sapo pequeño con máscara de doctor de la peste y maletín de ampollas. O el Decano | +2 de maná por turno. Activa «Triaca»: cura 4 a todos los cercanos |
| **Umbral** (defensa) | Custodia Aldenvar, o Ysolde Vaelward (guardiana de Vaelmoot) | Anciana alta con armadura de pergaminos rúnicos y un grimorio como escudo. O la guardiana | +2 de defensa a los adyacentes. Activa «Muro de runas»: bloquea una casilla 2 turnos |

### Rykerd, el más difícil

Debe cumplir los cuatro requisitos a la vez:

1. Una **fortaleza capturada**, que hace de Fuerte Desdén.
2. Haber **cazado 3 criaturas salvajes**.
3. Escuela militar 3 y un edificio nuevo, la **Perrera de Cadenas** (6 de mineral, 4 de materiales).
4. **Pagar** 12 de oro, 8 de mineral, 6 de comida y 4 de Ánima, y estar al menos en el turno 8.

Estadísticas aproximadas: 30 / 6 / 3 / 3 / 1.

- **Temible:** los enemigos adyacentes pierden 1 de ataque.
- **Rencor:** +2 de ataque cada vez que muere un aliado (como en la carta).
- **+2 contra monstruos**, por la ventaja del ejército.
- **No muerto:** no gasta comida.
- **Contención:** si cae el Maestro Cazador, Rykerd se desata y ataca a la unidad más cercana, de cualquier bando, durante 3 turnos. Pasados los tres turnos vuelve a obedecer.

La Contención es lo que pasa después de invocarlo. No es un requisito.

## 6. Curvas de poder

La idea de fondo: no todos los ejércitos son fuertes en todo momento de la guerra. Hay estrategias claras contra cada uno, por ejemplo atacar pronto a quien necesita tiempo, o aguantar a quien se agota. No se busca un 50 % de victorias idéntico para todos.

La curva sale de las propias mecánicas. No se aplican bonificaciones ni penalizaciones por llegar a cierto turno.

| Tipo | Ejércitos | De dónde sale la fuerza | Cómo se contrarresta |
|---|---|---|---|
| Temprana | Compañía Dorada, Okran, Nikaalia | Oro inicial, Furia, sigilo y sobornos | Aguantar el primer empuje. Los rivales desarrollan defensas y economía |
| Tardía | Dolbred, Nernib, Mravec | Tecnología, producción y adaptaciones | Presionarlos antes de que acumulen |
| Desgaste | Osses | Las bajas dan Ánima | No alimentarlo con bajas y destruir sus fuerzas antes de que acumulen |
| Pico | Hijos del Acero, Balutia | Rykerd preparado, conquistas en cadena | Cortar la expansión o matar al Maestro Cazador |
| Situacional | Seosan, Pelgiria, Asmodeo, Brurland | Duelos y composición, el agua del mapa, el territorio consagrado, las fortalezas | Elegir el campo de batalla y la formación |

Reglas de diseño:

- Un ejército débil al inicio siempre debe tener algo que hacer (defender, expandirse, investigar).
- El reloj de 35 turnos es una regla común a todos. Los ejércitos tardíos deben alcanzar su fuerza hacia el turno 20 o 25. Si su pico llega después, no se pueden jugar.
- Los requisitos de los héroes son difíciles pero comprensibles y alcanzables.

### Medición

Un script que enfrenta N partidas por emparejamiento, en ambos lados, con mapas y posiciones iniciales variados. Mide:

1. **Resultados:** victorias, derrotas y empates, y cómo termina cada guerra.
2. **Estado de la guerra** en turnos fijos (6, 12, 18, 24 y 35): territorio, ciudades, economía, tecnología y unidades supervivientes.
3. **Condición de victoria** y recursos que le quedan al vencedor.

No se mide la victoria por la duración de la partida, porque confunde el poder de un ejército con lo que tarda en cerrar. No hace falta probar los 78 emparejamientos antes de seguir desarrollando: pruebas de humo, enfrentamientos representativos y simulaciones repetidas de los que parezcan más desequilibrados.

## 7. Interfaz e IA

- La portada pasa a trece tarjetas en cuadrícula, con la etiqueta de la curva del ejército («Empieza fuerte», «Tardío», «Depende del mapa»).
- En la ciudad, un botón «Invocar héroe» con la lista de requisitos.
- La IA necesita un perfil por curva (agresiva pronto o constructora), saber invocar héroes y usar pólvora (recarga), devorar y sigilo.
- Cada ejército necesita su lista de nombres y apellidos (13 culturas).

## 8. Datos guardados y compatibilidad

- **Identificadores:** se conservan los seis actuales. `peregrinos-del-alba` se trata como alias de `santos-de-asmodeo`.
- **Ejércitos guardados:** `fractura_ejercitos` se indexa por usuario y facción. Al cargar un ejército de `peregrinos-del-alba`, se escribe una vez con el nuevo identificador y se borra el antiguo. Si existieran los dos, se conserva el nuevo y no se pisa.
- **Soldados:** conservan su clase base. Cambian solo el nombre y el dibujo que se muestran según el ejército.
- **Historial** (`fractura_guerras`): los textos antiguos se mantienen. El nombre se resuelve con el alias.
- **Versión de reglas:** cada guerra lleva un número de versión de reglas. Una guerra empezada con una versión antigua se reproduce con las reglas y datos de esa versión. Se conserva una copia congelada de los datos de los seis ejércitos actuales. Sin esto, una partida ya empezada, o una entre jugadores, no daría el mismo resultado al reproducirla.
- **Guerra en curso del navegador:** si existe al actualizar, se termina con las reglas antiguas.
- **SQL:** puede que no haga falta cambiar el esquema. Se confirma antes de empezar, mirando qué hay en las tablas reales.

## 9. Orden de trabajo

0. **Base común:** tabla de tropas por ejército, versión de reglas, alias de identificadores, sistema de invocación con requisitos, piezas de arte intercambiables y listas de nombres.
1. **Prueba vertical: Brurland contra Osses**, con Adam y el Ceniciento, de principio a fin. Tropas, invocación, guardado, partida contra la IA y repetición de una partida entre jugadores. No se abre el resto hasta que esto funcione.
2. **Bloque 1:** Dolbred, Compañía, Hijos del Acero (con Rykerd) y Santos de Asmodeo, y la migración de los Peregrinos.
3. **Bloque 2:** Okran, Balutia, Seosan, Nikaalia (con pólvora).
4. **Bloque 3:** Pelgiria, Mravec, Nernib, que tienen las mecánicas más raras y pueden tocar el motor (navegar, devorar, taller).
5. **Equilibrio:** simulaciones tras cada bloque, empezando por los ejércitos nuevos y los que tengan ventajas económicas acumulativas.

El arte no bloquea el sistema. Primero cada unidad tiene una representación coherente con su ejército y su rol, y después se añaden los retratos especiales de los héroes y las unidades emblemáticas. Calculo unos 40 retratos y figuras de tablero nuevos entre tropas y héroes. Con las piezas intercambiables sale bastante menos.

## 10. Decisiones tomadas y abiertas

Cerradas:
- Un héroe por ejército. Selenia y Behemoth no entran como héroes.
- Okran invoca a Ebonrabia, de la familia del Behemoth.
- El sacerdote de Asmodeo se llama Consagrador y conserva el rol de curación.
- Brurland tiene magia, más rudimentaria que la de Dolbred.
- Hay armas de fuego, equilibradas con recarga y perforación parcial.
- Solo tres tropas de Mravec devoran y adaptan.

Abiertas, con mi valor por defecto:
- Los nombres inventados (Don Ottavio Umbral, Capitana Dientesal, Zaphar, Legada Orsa Valcarón, El Vigilante, y los de los Colegios) se pueden cambiar.
- Las estadísticas de las exclusivas nuevas y de los héroes son provisionales y se ajustan con las simulaciones.
- Selenia y Behemoth podrían ser jefes neutrales en algún tipo de Fractura más adelante. No entra en este plan.

## 11. Retención y bucle entre guerras

Ideas aprobadas el 30-oct-2026. Todas son plan, nada está programado. Objetivo: que cada guerra deje algo que contar y una decisión que tomar, y que el jugador quiera «una guerra más».

**Los premios en cartas quedan fuera por ahora.** Nada de esta sección da cartas. El premio actual por ganar contra la IA no cambia. Cómo ganar cartas con estos sistemas se decide más adelante.

### Bucle de después de la guerra

1. **Un momento garantizado.** Al cerrar cada guerra, el soldado con más peso narrativo (más guerras, heridas y vínculos) vive algo concreto: salva a otro, sobrevive por poco, hereda una reliquia, es ascendido. No es al azar puro. Los textos deben ser llanos y concretos, sin tono grandilocuente, y se revisan a mano.
2. **Una decisión con coste.** Ejemplo: un veterano queda convaleciente y eliges entre retirarlo a la reserva, forzarlo a volver (riesgo de morir) o darle el mando de una compañía (sube pero no combate). Se suman a las que ya existen (especialización del veterano, quién hereda una reliquia, capitanes).
3. **Evaluación S/A/B** de cada guerra, según bajas sufridas, eficiencia y turnos usados. Hay que definir bien qué mide para que no se pueda «cultivar».

### Némesis activo

- **Tablón de caza:** lista visible de tus némesis vivos, con nombre, facción, dónde aparecieron y qué te quitaron. Cada uno lleva una recompensa (una reliquia, oro o un rasgo para quien lo mate).
- **Deuda de sangre:** si un némesis mata a 3 de los tuyos, sube de rango y pasa a ser un mini jefe con botín garantizado.
- **El ciclo:** al matar a uno, su hijo o hermano aparece más tarde con +1.

### Botín y descubrimientos

- **Pity visible en las ruinas:** cada ruina saqueada sin reliquia suma un 5 % a la siguiente, y el contador se ve. Persiste entre guerras en el ejército y entra en la configuración de la guerra al empezar.
- **Casi narrado:** cuando sale un recurso en vez de una reliquia, el texto lo cuenta («entre los escombros ves el hueco vacío de un pedestal»). Solo en el texto de las ruinas, no en los premios de cartas.
- **Un hallazgo con nombre por guerra:** una reliquia, una criatura con nombre propio y trofeo (enlazada con el bestiario), una región secreta o un suceso único.

### Antes de la guerra: contratos

La pantalla de preparar ofrece 3 contratos con riesgo y recompensa crecientes:

| Contrato | Condición | Recompensa |
|---|---|---|
| Seguro | Sin riesgo añadido | Una reliquia garantizada |
| Arriesgado | Los heridos no se curan entre guerras | Doble de botín |
| De sangre | Sin reclutas de relleno | Invocas al héroe sin cumplir los requisitos de partida (sigues pagando su coste). No vale para Rykerd |

Las recompensas de los contratos no son cartas.

### Dentro de la partida

- **Rachas:** una unidad que mata a 2 enemigos en un mismo turno gana +1 de ataque hasta el final de su próximo turno, y con 3 gana +2 (tope). Es por unidad, no por ejército, y va acompañada de un efecto visual y sonoro.
- **Remontada explícita («la Fractura se apiada de los caídos»):** si un bando va muy por detrás en puntuación, recibe una vez por guerra una ayuda a elegir entre tres (una unidad extra con la mitad de estadísticas junto a su capital, Ánima o curar a todos). Se activa por diferencia de puntos, no por turno, así que no borra las curvas de poder de cada ejército. Es la regla más delicada del plan: las simulaciones tienen que confirmar que no aplana las diferencias entre ejércitos, y si lo hace se endurece o se quita.

### Apego y progresión de cuenta

- **Herencia con rasgo:** si el hijo hereda la reliquia de su padre, gana +1 a una característica (respetando el tope de 10) o un rasgo único.
- **Prestigio de casa:** con 3 generaciones, la casa recibe un título y un estandarte propio. Con 20 victorias de la casa, +1 al máximo del contingente (con tope de +2 en total entre todas las casas).
- **Renombrar:** se puede renombrar a un soldado una vez, o ponerle un apodo propio.
- **Códice:** siluetas de las reliquias no halladas, bestiario con las criaturas aún sin matar y árbol de casas con huecos, con porcentaje de completado.
- **Logros con barra de progreso** (50 guerras, 10 casas, 5 némesis muertos, primera Leyenda, 3 generaciones…). Ninguno binario.

### Retención diaria y social

- **Fractura del día:** una guerra al día con semilla fija. Mismo mapa, mismo rival y un ejército preparado igual para todos, un solo intento. Hay ranking diario. Como el motor corre en el navegador, la clasificación es fácil de falsear. Para que valga hay que **comprobarla en el servidor** reproduciendo las acciones con el mismo motor (el Hipódromo ya usa una función de servidor con el código fijado a una versión). Requiere SQL y esa función.
- **Liga de duelos:** temporadas de 2 semanas. El ascenso y descenso de división solo tiene sentido con 8 jugadores o más. Con menos, una sola clasificación de temporada por victorias.
- **Avisos por Discord:** el bot ya envía avisos. Se añaden «es tu turno en tu duelo» y «tu soldado ha vuelto herido», y un resumen semanal de la crónica del mundo (el bot ya tiene uno hecho, sin desplegar).

### Cuándo se hace cada cosa

| Grupo | Qué incluye | Depende de |
|---|---|---|
| R1, sin cambiar reglas | Tablón de némesis, Códice y logros, renombrar, S/A/B, avisos de Discord, momento y decisión de después de la guerra | Nada. Se puede hacer en paralelo con la base común |
| R2, cambia reglas | Pity, contratos, rachas, remontada, herencia con rasgo, prestigio de casa | La **versión de reglas** del plan, para no romper partidas guardadas |
| R3, necesita servidor | Fractura del día y liga | SQL y la función de servidor. Y que haya jugadores suficientes para que merezca la pena |

La interfaz de cada una espera al rediseño visual que está en otra sesión.

## 12. Duelos entre jugadores y rivalidades

Ideas aprobadas el 2-nov-2026. Todo plan. Objetivo: que pelear contra otro jugador tenga un atractivo parecido al de los némesis contra la IA.

**Los némesis solo funcionan contra la IA.** En un duelo no se crean ni aparecen, porque el rival decide a quién lleva. Para los duelos hay estas piezas:

- **Rivalidades:** historial cara a cara entre dos jugadores y entre sus casas. Se anota «el soldado X de tal jugador mató a tu soldado Y», y si lo matas tú después, queda «cobrada», con apodo o título.
- **Prisioneros:** el ganador de un duelo puede capturar a un soldado enemigo en vez de matarlo. Su dueño puede pagar un rescate o jugar un duelo de rescate con ese objetivo.
- **Estandarte del campeón:** una pieza única que lleva quien ganó el último duelo del grupo. Los demás la retan.
- **Revancha inmediata o mejor de tres,** con los lados cambiados.
- **Guerra igualada o a muerte.** Igualada usa ejércitos estandarizados y no deja consecuencias en la campaña. A muerte es como ahora: quien cae, cae de verdad.
- **Crónica compartida:** el mismo duelo contado desde cada bando.
- **Torneo de la mesa:** cuadro de eliminatorias entre los jugadores.

Las recompensas son de juego (títulos, apodos, estandartes). Nunca materiales (reliquias, oro, rasgos) ni cartas, porque dos amigos podrían ponerse de acuerdo para repartírselos.

## 13. Guerras de varios bandos (2 a 8)

Decisiones del 2-nov-2026. Todo plan. Es un trabajo de la talla de la propia expansión: el motor da hoy por hecho que hay dos jugadores.

### Modos
- **Todos contra todos** y **por equipos** (2 contra 2, 3 contra 3, 4 contra 4 y otras composiciones). En equipos los aliados son fijos: comparten visión y no se atacan.
- Hasta **8 bandos**. Los huecos que no cubra un jugador los llena la IA.

### Mapa
- El mapa crece con el número de bandos. Tamaños provisionales: 13x13 para 2, 17x17 para 3 o 4, 21x21 para 5 o 6, 25x25 para 7 u 8.
- Con 2 bandos se mantiene la simetría de giro de 180 grados, y con 4, la de 90. Para 3, 5, 6, 7 y 8 no hay simetría exacta. Cada bando recibe **un espacio de salida parecido** (terreno, recursos, distancia a los vecinos), que se comprueba al generar el mapa y se descarta si salen muy desiguales.
- Hay un Núcleo del Sueño en el centro.

### Inicio
- Cada uno tiene un espacio en el que asentarse y preparar su primera jugada. **Explorar o afirmar lo que ya tienes es decisión de cada uno.**
- No hay compensación de oro para quien mueve después. Solo se mantiene la actual (+4 de oro y +2 de comida al segundo) en las guerras de 2.
- **Tregua inicial** (propuesta mía, editable): los primeros 3 turnos no se pueden atacar unidades de otros bandos.
- El orden de turnos se sortea al empezar y se queda fijo.

### Tiempo por turno (guerras asíncronas)
- Por defecto, **1 día** para jugar cada turno. **Se puede cambiar al crear la partida** (de 1 hora a 7 días).
- Si se agota el tiempo, el turno **se salta**: las unidades no actúan y la economía sigue funcionando.
- **Por defecto, tras 3 turnos saltados seguidos la IA toma el control** de ese bando. Es una propuesta mía y también se puede cambiar o desactivar.

### Eliminación y refugios
- Quien pierde su capital **queda eliminado**, y sus tropas **quedan neutrales** (se vuelven criaturas sin dueño).
- Un **Refugio** es una construcción que cambia eso: una ciudad con Refugio actúa como capital de reserva. Si cae la capital, el jugador sigue en la guerra desde el refugio.
- Hay ejércitos **irrefugiables**, con un efecto parecido a la Herejía de Age of Empires II. No pueden construir refugios, y a cambio, al caer su capital, su ejército **se disuelve** en vez de quedar neutral para otros. Confirmado el 3-nov-2026. Qué ejércitos lo son se decide más adelante, a partir de su lore (candidatos naturales: Osses y Mravec).

### Victoria
- **Todos contra todos:** gana el último bando en pie, o quien mantenga el Núcleo del Sueño **6 turnos seguidos** (cualquier otro bando que lo ocupe reinicia el contador), o quien tenga más puntos al acabar el tiempo. El límite de turnos crece con el número de bandos (35 más 5 por cada bando extra, provisional).
- **Por equipos:** gana el equipo del que quede algún miembro cuando el resto estén eliminados. El Núcleo y los puntos cuentan por equipo.

### Qué cambia en las reglas
- «El rival» pasa a ser **cualquier bando que no sea tú ni tu aliado**. Los efectos de facción que hablaban de un rival (Noche eterna, el Tributo, la Furia contra heridos…) se reescriben para que valgan contra cualquiera.
- La niebla de guerra es por bando (con visión compartida entre aliados). El Núcleo, las bajas y los puntos son contadores por bando.
- Las partidas se guardan con una **lista de participantes**, no solo dos jugadores, y eso necesita un cambio en el servidor (SQL).
- Las guerras de varios bandos usan la **versión de reglas** nueva. Las de 2 bandos ya guardadas se reproducen igual que antes.

### Alianzas y traición

- **Equipos:** los aliados son fijos. Comparten visión y no se atacan.
- **Todos contra todos:** los bandos pueden proponerse **pactos**: alianza temporal con visión compartida y sin ataques entre ellos. Cada bando, un pacto a la vez. No comparte la victoria: si solo quedan los que pactaron, el pacto se rompe sin castigo. Hecho el 11-nov-2026.
- **Traicionar** es una acción que se puede hacer una vez por guerra y no durante la tregua inicial. Reglas:
  1. **Coste:** una porción de tu ejército **se retira y lo pierdes**. Por defecto el 25 % de tus unidades (redondeado hacia arriba, mínimo 1), sin contar al Líder ni al héroe. El porcentaje se puede cambiar al crear la partida.
  2. **Quién se va:** las unidades más cercanas a las de tus aliados, porque se niegan a combatir contra sus antiguos compañeros. Así traicionar también tiene un coste táctico.
  3. **Efecto:** la alianza termina al instante para ti. Dejas de compartir visión y quedas como bando independiente, en guerra con todos. Tus antiguos aliados conservan la alianza entre ellos.
  4. **Los desertores:** las unidades que se retiran no desaparecen. Quedan en una reserva de la guerra. Cuando **otro jugador** (el traicionado o cualquier otro, nunca el traidor) entrena una unidad de la misma clase, hay un 50 % de que sea un desertor en vez de un recluta nuevo, con su nombre, su rango y su historia. Lo que no se aprovecha se pierde al terminar la guerra.
  5. **En la campaña:** en guerras **a muerte**, los soldados que desertan salen para siempre del ejército del traidor, con una nota en su diario («Desertó de…»). Si aparecen como reclutas de otro jugador y están entre los cinco que más destacaron, **pasan a su ejército**. En guerras **igualadas** no hay efecto en la campaña.
  6. **Reputación:** el traidor queda marcado en la crónica. Todas las IA le guardan rencor y no hacen pactos con él el resto de la guerra.
- **La IA de reemplazo** (la que toma el control de un humano ausente) **nunca traiciona**.

### La IA con varios rivales

Decisiones confirmadas el 3-nov-2026: la IA se comporta **según el lore de cada ejército**, además de lo que sea lógico para ganar. Cada ejército tiene un perfil que modifica sus reglas básicas:

- **Reglas básicas (lógica común):** ataca al enemigo cercano más débil, da prioridad a quien va muy por delante en puntos (para que el líder no se escape), recuerda quién la atacó y respeta a sus aliados en equipos.
- **El perfil de ejército** cambia a quién prefiere atacar, cómo trata los pactos y cuánto se inclina a traicionar.

| Ejército | Prefiere atacar | Pactos y traición | Rencor |
|---|---|---|---|
| Brurland | A quien invade su territorio. Prioridad a Osses (la ocupación de Broneland) | Leal. Nunca traiciona | Alto contra Osses |
| Dolbred | Solo cuando ya tiene ventaja de tecnología. Atiende primero a quien amenaza sus ciudades de investigación. Algo más de prioridad a Nernib | Pacta con facilidad si lo dejan investigar. Traiciona muy rara vez | Bajo |
| Osses | Expansión. Prioridad a Brurland. Ataca a los débiles para acumular Ánima | No pacta, o solo por interés. Puede traicionar si le conviene | Medio |
| Compañía Dorada | A quien paga o tiene más oro | Se alía con el más fuerte y traiciona al aliado que va ganando por mucho | Bajo (es negocio) |
| Hijos del Acero | Monstruos y criaturas salvajes, y los ejércitos que los usan (Osses, Okran, Mravec) | Cumplen su palabra. Nunca traicionan | Medio |
| Santos de Asmodeo | Ejércitos no humanos primero (Mravec, Okran, Osses, Nernib, Pelgiria) | Se alían con humanos y traicionan a un aliado no humano en cuanto les estorba | Alto |
| Nikaalia | Al vecino débil, para cobrar «protección». Evita los combates abiertos | Pacta y traiciona con facilidad cuando le sale rentable | Medio |
| Seosan | Al más fuerte de su entorno, por honor. Solo responde a quien la atacó o la retó | Cumple. Nunca traiciona | Alto, y lo cobra en duelo |
| Okran | Al más fuerte cercano. Solo respeta la fuerza | Rompe la alianza con un aliado que ve débil | Alto |
| Pelgiria | A los débiles con costa o agua cerca. Saquea | Pacta por comercio y traiciona de forma oportunista | Bajo |
| Mravec | Al que tenga más comida y más ejército cerca, para devorarlo | Sin alianzas por voluntad propia. Solo en equipos | Bajo |
| Nernib | Lo que amenaza sus talleres. Prioridad a Mravec (los Mirmeción nacieron contra las hormigas) | Pacta si le conviene el comercio. Traiciona con poca frecuencia | Bajo |
| Balutia | Al vecino débil más cercano, para absorberlo con el Tributo | Mide a los aliados por utilidad: traiciona al que deja de serle útil | Medio |

Las cifras exactas (probabilidades de traicionar, pesos de preferencia) se ajustan con las simulaciones. Cada ejército de IA también puede usar la dificultad que se elija para él.

### Orden de trabajo
1. Pasar el motor de 2 a N jugadores **sin cambiar el comportamiento de las guerras de 2**. Se comprueba repitiendo guerras ya guardadas.
2. 3 o 4 bandos con la IA completando huecos, en un mapa con simetría de giro.
3. Equipos y alianzas fijas.
4. De 6 a 8 bandos con mapas grandes y los límites de tiempo.

Esto va **antes** de los bloques de ejércitos y justo después de la base común. Las mecánicas nuevas de cada ejército se escriben pensando en «cualquier rival», y reescribirlas después sale más caro.

## 14. Dirección visual (resumen)

Va en una sesión aparte, en paralelo, y no cambia reglas. El encargo completo está en la ficha del rediseño. Lo esencial:

- **Recursos:** barra con iconos, cantidad y balance por turno, con desglose al tocar.
- **Tablero:** rejilla de casillas más tenue, fronteras de región más claras y terreno con más continuidad.
- **Paneles:** ciudad con ranuras de edificios, reclutamiento y hueco para invocar héroes, e investigación como árbol visual de las tres escuelas.
- **Fin de turno:** resumen breve de lo que ha pasado.
- **Preparado para varios bandos:** el diseño debe funcionar igual con 2 que con 8: paleta de 8 bandos, orden de turnos, fronteras con varios dueños y un tamaño de mapa que se lea de la guerra.
- **Criterio de éxito:** una captura de la guerra se ve claramente mejor y menos «herramienta de administración» que hoy, con las reglas intactas.

## 15. Reglas 4 (noviembre de 2026)

Las partidas guardadas con reglas anteriores no se cargan (`D.REGLAS = 4`).

### Saber por ejército
- Cada ejército tiene su árbol en `js/fractura-saber.js`: 4 ramas de 6 escalones y 3 saberes «Especiales» que piden un nivel en dos ramas.
- Los textos se escriben solos a partir de los efectos (`describir`), con los nombres de las tropas de ese ejército.
- `jug.tech` guarda el nivel de cada rama y los cruces aprendidos; `jug.sabEf` junta todos los efectos y el motor solo mira ahí.
- Solo el Trono de Ceniza levanta a los muertos.

### Tropas
- Todas las tropas tienen `tipo` y `contra` (ventajas por tipo, como en AoE: piqueros contra caballería, tiradores contra voladores...).
- Nuevas: piquero (todos), jinete, hostigador, catafracto, volador, jinete alado, y el Kirin (tropa única de Seosan, ya no es héroe).
- Carga: la caballería que avanza 2 casillas antes de atacar suma su `carga`.
- Voladores: 1 de movimiento en cualquier casilla salvo el vacío, no pueden quedarse en el agua y no se traban.
- Límite de tropas por ejército (`poblacion` en cada facción): base + lo que da cada nivel de cada ciudad + el saber, con un tope. Los reanimados no cuentan.

### Mapa
- Tamaños pequeño (el de antes), normal, grande y enorme (`TAMANO_MAPA` en `fractura-mapa.js`): la distancia entre capitales vecinas manda.
- «Mapa para N bandos»: se genera para N y las capitales que sobran quedan como ciudades libres.
- Portales: la mitad que antes. Un enemigo en cualquiera de los dos extremos cierra el portal.
- Cada ejército tiene su arquitectura de ciudad en el tablero (`ESTILO_CIUDAD` en `app/src/fractura/pinturas.ts`).

### Ciudades, pactos y caídos
- Una ciudad con dueño se asedia: cae al empezar el siguiente turno del sitiador si su tropa sigue dentro.
- Pactar con un ejército que el tuyo odia (`odia` en cada facción) hace que algunos soldados se vuelvan contra todos.
- Cuando cae un ejército, sus tropas quedan «sin bandera»: no atacan y se pueden acoger pagando oro.

### Frentes
- Como mucho 2 cartas al día entre todos los frentes. Cada frente da 2 intentos y el intento se gasta al empezar (`fractura_frente_empezar`).
- Sin intentos, con el frente cobrado o con las 2 cartas del día, el frente se juega igual pero sin premio.

### Pruebas
- `node tools/probar-fractura.js 2` (guerras enteras con la IA, todos los tamaños y mapas para más bandos).
- `node tools/probar-fractura-v4.js` (saber, límite, asedio, portales, acoger, renegados, voladores, tipos, mapas).
- `node tools/probar-fractura-mesa.js 4` (mesas en varios navegadores).
- `BD=fractura_mesas sh docs/pruebas/t_fractura_mesas.sh` (SQL de frentes y mesas).

## 16. Reglas 5 (noviembre de 2026)

Las partidas guardadas y las mesas en curso con reglas anteriores no se cargan (`D.REGLAS = 5`). El plan completo está en `docs/fractura-plan-v5.md`.

### Órdenes
- Seis órdenes (`ORDENES` en `js/fractura-ia.js`): Explorar, Defender, Conquistar, Matanza, Reforzar y Curarse. Viven en `u.orden` y no entran en la firma del estado.
- `IA.cumplirOrdenes(est, j, aplicar)` las convierte en acciones normales al terminar el turno, así que funcionan igual en las mesas. Devuelve los avisos de las órdenes que se cortan.
- Con poca vida (35 % o menos) la tropa pasa a Curarse y recuerda su orden anterior.
- Mayús + arrastrar en el tablero elige un grupo (`alCaja` en `escena.ts`), y el grupo recibe la misma orden.

### Retaguardia
- Moverse por provincias propias cuesta la mitad (en `alcanzables`).
- Punto de reunión por ciudad (`ciudad.reunion`): lo que entrena va solo con la orden Reforzar.
- Portal: edificio de ciudad de nivel 5 con el escalón 4 del saber. Cada viaje cuesta 4 de oro y 2 de maná, el doble para las tropas pesadas, los héroes y los gigantes. Un viaje por portal y turno, y no funciona con la ciudad sitiada o con enemigos al lado.

### Recursos
- Administración: desde la cuarta ciudad, cada turno se pagan `(n-3)(n-2)/2` de oro.
- Transmutación: hasta 6 por ciudad y turno, 3 por 2 (Dolbred 1 por 1). El Ánima no se consigue así.
- Obras de ciudad (`OBRAS` en los datos): Fortificar, Fiesta, Levas y Vigías.

### Sanadores
- Un sanador propio por ejército (`sanador` en cada clase, con variantes: cobra oro, solo cura a los suyos, repara máquinas, cura más las heridas de monstruo, cura barcos, cura a 2 casillas).

### Héroes
- Más raros: piden `RENOMBRE_HEROE` de renombre y un turno mínimo según el tamaño del mapa (`TURNO_HEROE`, 2 más si el mapa es para más de 4 bandos). Cuestan el triple.
- Más fuertes: unos 50 de vida y 10 de ataque, una pasiva y dos habilidades (`ef.activa` y `ef.activa2`, bloque `HEROES_V5`).
- El primer golpe mortal los deja con 1 de vida (`aguanteUsado`). Se curan 3 por turno. Un héroe que ataca a otro dispara el «Duelo de leyendas» (evento en el tablero y en la crónica).
- El Ceniciento levanta a 2 por turno a 3 casillas o menos, con su misma clase si eran de Osses (los demás vuelven como Legión). No cuentan para el límite y no le quitan su habilidad.

### Gigantes
- Rykerd, Zaphar, Ebonrabia y el Primer Engranaje ocupan 2×2 (`tam: 2`, anclados arriba a la izquierda). `dist`, `ocupa`, `celdasDe` y `unidadEn` tienen en cuenta su huella.
- Se mueven con `alcanzablesGrande`: el bosque les cuesta 1. Para cruzar el mar, Rykerd salta 5 y Ebonrabia 3, Zaphar tiende un puente (1 casilla por turno, sin defensa) y el Engranaje camina por el fondo a media marcha (allí no ataca ni le atacan).
- En el tablero se dibujan 1,7 veces más grandes, centrados en su huella, con la textura al doble de resolución para que no se pixelen.
- Figuras y retratos propios: Rykerd (según una maqueta del usuario: torso con costillas, piernas de dragón, sonrisa de dientes, cola de ramas con espinas), Zaphar (señor de la colmena con abdomen, seis patas, guadañas y racimo de ojos) y el Primer Engranaje (coloso armado con sus cuatro autómatas como brazos y piernas, cada uno de un color).

### Núcleo del Sueño
- Al empezar el turno, si alguien retiene el Núcleo sale un aviso grande con la cuenta (n de `est.hold`) y una onda sobre el Núcleo. En la barra de arriba, el aviso late en rojo si es un rival, y al tocarlo la vista va al Núcleo.
- La máquina va a por quien lo retiene: en `mejorAccionDeAtaque`, atacarlo suma 8 + 2,5 por turno retenido; al moverse, toda tropa a 14 casillas o menos va hacia el Núcleo, y todas cuando faltan 2 turnos.

### Requisitos de los héroes
- `REQ_V5` en los datos endurece los requisitos propios de cada héroe. Tipos nuevos en `requisitosHeroe`: `muertos` (caídos en la guerra, de cualquier bando), `matados` (enemigos que ha matado tu ejército) y `oficiales` (líderes, capitanes y veteranos enemigos).

### Magia contra no muertos
- Las tropas de tipo magia pegan 2 más a los no muertos: todo el ejército de Osses (`mods.sinComida`), los levantados y las tropas `muertoViviente`. La máquina entrena el doble de magos si tiene a Osses de rival. Osses no se tocó: la respuesta es que los demás sepan pelearle.

### Recursos
- El terreno rinde fracciones: llanura y agua 0,5 de comida; bosque, montaña y desierto 0,75; zona mágica 1,5 de maná. El anillo exterior de las ciudades de nivel 3 o más rinde la mitad. Se suma todo y se redondea al final de `ingresoDe`.
- Cada ciudad alimenta a 2 tropas, no a 3.
- Medir lo que sobra: `node scratchpad/medir_recursos.js [desde] [cuántas]` (fuera de git).

### Música de los héroes (Admin)
- `js/fractura-musica-heroes.js`: el Admin elige en la portada («Música de los héroes», solo con su cuenta) una canción de la Rocola de fondos para cada héroe, con volumen y modo («Mientras viva» en bucle hasta que cae, o «Una vez»). Se guarda en `musica_paginas`, fila `fractura-heroes.html`, con `musica_pagina_guardar` (sin SQL nuevo).
- Suena al llegar a la crónica la entrada `heroe` (ahora lleva el id del héroe; `heroe_cae` también), así que vale para la máquina y para las mesas. Mientras suena, la música de la partida (`MusicaPaginas.audio`) queda en pausa. Respeta el ♪ silenciado y el ajuste «Música de los héroes al invocarlos».

### Ayuda
- Sección «Límite de tropas»: cómo subirlo y una tabla con base, lo que suma cada nivel de ciudad, el tope y los escalones del saber que lo suben, de los trece ejércitos.

### Figuras
- Cada figura del tablero se revisó contra su retrato (`scratchpad/figura_retrato.html?f=ejercito`, fuera de git).

### Pruebas
- Además de las de las reglas 4: `node tools/probar-fractura-v5.js` (órdenes, caminos, portal, administración, transmutación, obras, sanadores, héroes y gigantes).
- `node tools/probar-fractura.js 2` ahora cuenta, por tamaño de mapa, las guerras con héroe y los recursos que sobran al final.

## 17. Dos páginas (noviembre de 2026)

- `fractura.html`: portada, elegir ejército, cuartel, vestíbulo de mesas, Códice y ayuda. No carga el motor, la IA ni el tablero (Phaser).
- `fractura-guerra.html`: el tablero, el final de la guerra y la guerra de una mesa. Se entra con `?f=<ejército>` (la guerra guardada), `?nueva=1` (una guerra preparada en el cuartel, que llega por `sessionStorage`) o `?mesa=<id>` (el ejército sale de la propia mesa). Al salir o acabar vuelve a `fractura.html?f=<ejército>&p=<pestaña>`, con un aviso si hace falta.
- El código de la interfaz está en `js/fractura-ui/` (`comun.js`, `cuartel.js`, `guerra.js`). `node tools/construir-fractura-ui.js` arma `js/fractura-cuartel.js` y `js/fractura-guerra.js` (archivos generados: no se editan a mano) y avisa si una página usa algo que solo existe en la otra.
- La música de partida de `fractura.html` suena también en la guerra (`window.MUSICA_PAGINA` en `js/musica-paginas.js`).
- La portada enseña «Tus guerras»: la guardada en este navegador y las mesas en curso o en espera, con el ejército de cada una.


## 18. Okran (noviembre de 2026)

- Berserker: +1 de ataque y +1 de defensa por cada enemigo pegado a él de más que aliados pegados, hasta +3 (`minoriaBerserker`). Sin el +1 de la mitad de vida.
- Botín (`mods.botin`): cada enemigo que mata da +2 comida y +1 oro (+5/+5 si era líder o héroe). Al tomar una ciudad de otro bando se lleva el 20 % de su comida, oro y materiales (hasta 30 de cada).
- Viejas deudas (`mods.deudas`): +1 de ataque contra los ejércitos de `odia`.
- Trofeos de caza (saber `trofeos`, Furia 3 «Trofeos», antes `curaMatar: 2`): matar una criatura salvaje cura 3 y deja +1 de vida para toda la guerra (`u.trofeos`, hasta 5).
- Marcha de la horda (`mods.horda`): +1 de movimiento a quien empieza el turno junto a otra tropa propia.
- Campamentos (saber `campamento`, Clanes 1 «Fuegos de campamento», antes `comidaCiudad: 1`; `mods.campamento: "chaman"` dice qué tropa los levanta): el chamán levanta uno en una casilla de al lado (6 materiales y 4 comida), lejos de enemigos y ciudades enemigas; dura 6 turnos, hasta 2 a la vez. Cura 3 a las tropas propias en él o a su lado y entrena una tropa básica por turno (`reclutar` con `campamento`). Un enemigo que lo pisa lo arrasa. Están en `est.campamentos`; la IA los levanta cuando su chamán queda a 6 casillas o más de sus ciudades.

## 19. Los demás ejércitos: pasivas y saber (noviembre de 2026)

Cada ejército poco trabajado gana una pasiva de serie (en `mods`) y una pieza que se aprende. La pieza de saber sustituye a un escalón genérico de su árbol, no añade escalones.

| Ejército | De serie | En el saber (escalón que sustituye) |
|---|---|---|
| Hijos del Acero | Marcar la presa (`mods.marcar`) | Trampas (`trampas`, Caza Mayor 1, antes `contra: { monstruo: 1 }`) |
| Seosan | Postura (`mods.postura`) | Camino de la espada (`caminoEspada`, Escuelas 6, antes `duelo: 1`; sigue con `atq: 1`) |
| Mravec | Enjambre (`mods.enjambre: 1`) | Túneles (`tuneles`, Panal 3, antes «Enjambre» con `formacion`) |
| Brurland | Leva feudal (`mods.levaFeudal: 1`) | Levas del Reino (`levaFortaleza`, Murallas 3, antes `poblacion: 3`) |
| Compañía Dorada | Rescates (`mods.rescate: 6`) | Contratos (`contratos`, Contratas 4, antes «Sede de la Compañía» con `poblacion: 4`) |
| Balutia | Testudo (`mods.testudo: { clase: "guerrero", max: 2 }`) | Castra (`castra`, Legión 2, antes «Testudo» con `formacion`) |

- Marcar la presa: ballesteros y halconeros marcan a un enemigo a la vista a 5 casillas o menos (`habilidad` con `id: "marcar"`). No gasta el turno; vuelve a los 3 turnos (`u.cdMarca`). La marca (`efectos.marca = { por, hasta }`) dura 2 turnos: `veUnidad` la ve aunque haya niebla o noche y todo su equipo le pega +1 (`marcadaPara`). La IA marca justo antes de atacar si alguien puede.
- Trampas: cazadores, ballesteros y halconeros esconden una en un bosque libre de al lado (3 materiales, hasta 4, gasta el turno; `id: "trampa"`). Están en `est.trampas` y solo las dibuja su equipo. Al mover, la primera trampa enemiga del camino lo para ahí (si la casilla está libre), deja el movimiento a 0 y quita 2 de vida. La IA las pone en bosques a 4 casillas o menos de sus ciudades cuando no tiene a quién pegar.
- Postura: al acabar su turno, las tropas que no se movieron (`recorrido` 0) quedan con `efectos.postura`: +2 de defensa y, si las atacan cuerpo a cuerpo, responden antes del golpe (y no otra vez después). Se quita al empezar su siguiente turno.
- Camino de la espada: matar en duelo (a una unidad sola) suma 1 victoria más.
- Enjambre: +1 de defensa con 2 o más aliados pegados.
- Túneles: la Obrera zapadora abre una boca donde está y otra a entre 2 y 6 casillas, las dos en provincias propias (6 materiales, hasta 2, gasta el turno; `id: "tunel"`). Están en `est.tuneles`. `alcanzables` une las dos bocas por 1 de movimiento para las tropas de su dueño. Una tropa enemiga que pisa o cruza una boca hunde el túnel (`derrumbarTuneles`). La IA cava uno si acerca 3 casillas o más a una ciudad que tomar.
- Leva feudal: `limiteTropas` suma 1 por cada fortaleza (`fortalezasDe`: las del mapa tomadas y las ciudades con Fortaleza en uso).
- Levas del Reino: cada fortaleza entrega un Miliciano cada 5 turnos si cabe en el límite (`est.levaFeudal[j]` guarda el turno de cada una).
- Rescates: matar a un oficial (capitán, veterano o mejor), un héroe o el líder hace pagar a su bando 6 (12 por héroe o líder), en oro y, si no le llega, en comida, materiales, mineral y maná (`cobrarRescate`).
- Contratos: compra una ciudad sin dueño vacía por `10 + 8 × nivel` de oro con una tropa a 3 casillas o menos, una por turno (`id: "contrato"`). Usa `capturarCiudad` pero la tropa conserva su movimiento y su turno. La IA compra la más barata si le sobran 8 de oro.
- Testudo: contra un ataque a distancia (`dist > 1`), el legionario suma +1 de defensa por cada legionario aliado pegado, hasta +2.
- Castra: la ciudad que se conquista queda con `obras.fortificar` 3 turnos, gratis.
- Pruebas: `tools/probar-fractura-v5.js` (116 comprobaciones). En 14 guerras de 4 bandos con estos ejércitos, la IA marcó 346 veces, puso 23 trampas, cavó 14 túneles (10 hundidos), recibió 18 milicianos de leva, golpeó primero en guardia 286 veces, fortificó 30 ciudades con Castra, cobró 4 rescates y compró 2 ciudades.

## 20. Retratos dibujados a mano (diciembre de 2026)

- Los retratos de las tropas pueden ser un PNG en pixel art en vez del dibujo por código: `assets/fractura/retratos/<ejército>/<clase>.png`, 60 × 76 (o cualquier tamaño con proporción 15:19), fondo transparente. Se apuntan en `MANO` (js/fractura-retratos.js). Hoy: las 13 tropas de Brurland.
- El juego les pone la luz encima, el fondo, el marco y los galones, y saca la respiración deformando el dibujo (la cabeza sube y el pecho se estira; el borde de abajo no se mueve). `prepararSprite` hace todo eso.
- Ojos: brillan los píxeles del color de ojos de esa tropa (el de su retrato por código, distancia menor de 40). Solo cuentan los que están a la altura de la cara, cerca de los más altos; un adorno del mismo color más abajo no brilla. Los hombros se buscan solos.
- Al cambiar un PNG hay que subir `VER_MANO` en js/fractura-retratos.js, o los navegadores siguen con el viejo.
- El Escudero de Hierro de Brurland tiene figura propia en el tablero: yelmo alto de oro con rejilla y cimera de ramas (`yelmoArbol`), armadura y hombreras de oro, escudo redondo y capa oliva.


### Ciudades grandes: recinto de 3×3 (28-dic-2026)

Las ciudades de nivel 4 o más, y las capitales desde el nivel 3, ocupan un recinto: su casilla y las ocho de alrededor que sean de tierra (también montaña) y no tengan otro sitio. En todo el recinto valen los bonos de estar en la ciudad para las tropas del dueño (la defensa de la ciudad, +1 de capital, fortificar, herrería, el edificio fortaleza, el saber y la curación), y los atacantes con bonos contra plazas también los aplican ahí. El asedio, la captura, la compra y la prohibición de entrar en ciudades ajenas durante la tregua siguen siendo solo en la casilla del centro. Motor: `recintoDe`, `ciudadDelRecinto`, `recintoGrande` (js/fractura-motor.js); MOTOR 20271413. En el tablero 3D la ciudad se extiende por el recinto con barrios y muralla por el borde de fuera.
