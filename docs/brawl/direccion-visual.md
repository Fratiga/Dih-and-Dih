# Brawl: dirección visual

Documento de referencia para todo lo que rodea a los combates: menús, selección, escenarios, presentación y resultados. Cada pantalla nueva se diseña con él delante. Lo que aquí figura como propuesta espera la aprobación del usuario.

## 1. Identidad

**Brawl es un espectáculo de los personajes de la campaña en los lugares de su mundo.** No es un torneo deportivo ni una liga. Cada escenario es un sitio real del mundo en un momento que los jugadores recuerdan: la atalaya de Kigan la noche del dragón, la taberna de Gareth, el hipódromo.

Decisión del usuario (25-dic-2026): **fondos y escenarios en 3D, como la maqueta de los planos, inspirados en lugares y sucesos del mundo. Los personajes siguen en pixel art.**

De ahí salen tres ideas que valen para todo el juego:

1. **El mundo en 3D, los personajes en pixel art.** El 3D usa las mismas texturas que la maqueta de los planos (`js/plano-texturas.js`), así Kigan tiene las mismas piedras en el plano y en Brawl.
2. **La interfaz también es un lugar.** El mapa del mundo en 3D sirve de columna vertebral: portada, menú y selección de escenario ocurren sobre él, y pasar de una pantalla a otra es mover la cámara, no cambiar de página.
3. **Cada personaje ocupa el espacio a su manera.** Presentaciones, entradas y poses de victoria propias. Ninguno comparte animación con otro.

| Elemento | Lo que debe transmitir |
|---|---|
| Portada y menú | El mundo y el elenco |
| Selección de personajes | Personalidad individual |
| Selección de escenario | Geografía: los sitios están en un mapa que se reconoce |
| Escenarios | Lugares habitados en un momento concreto |
| HUD | Claridad e impacto |
| Resultados | El ganador y su carácter |
| Transiciones | Continuidad: la cámara viaja, no hay cortes en negro |

## 2. Reglas comunes

**Del usuario (encargo del 25-dic-2026):**
- Nada de paneles genéricos encima de un fondo.
- Nada de retratos provisionales como solución definitiva.
- Las animaciones de interfaz no se limitan a agrandar botones.
- Iconos propios cuando el elemento lo merezca.
- Sin fondos estáticos si el sitio pide movimiento.
- La información importante nunca va solo en el color.
- Ningún adorno dificulta leer el combate.
- Ningún personaje se siente intercambiable con otro.

**Técnicas, salidas del prototipo:**
- **Nada tapa a los luchadores.** El 3D se dibuja en un lienzo por debajo del de Phaser. Si algún escenario necesita primer plano (ramas, columnas), irá en una segunda pasada encima, solo en los bordes de la pantalla y semitransparente.
- **Lo que se ve es lo que choca.** Las plataformas en 3D se construyen a partir de las de la simulación, no se dibujan aparte.
- **Ninguna plataforma flota.** Cada una tiene su apoyo: postes, ménsulas, una torre detrás (la misma regla que los planos).
- **El fondo pierde contraste con la distancia.** Niebla del color del ambiente. Lo lejano es más oscuro y apagado que los personajes, que siempre son lo más legible.
- **Cada escenario tiene un suceso ambiental propio:** el dragón que cruza, un carro que pasa, el público que reacciona. No hace falta que sea un peligro jugable.
- **Todo escenario cita de dónde sale** (cronología, lugares, plano). Si hay que inventar algo que el sitio no dice, se pregunta antes.
- **Sin el aspecto de IA del sitio:** superficies planas, sin degradados dorados ni brillos de adorno en la interfaz (ver la memoria del proyecto). Esto vale para los menús, no para el cielo de un escenario.

## 3. Cómo está hecho el 3D

Código en `app/src/brawl/fondo3d/`:
- `motor.ts`: el motor común.
- `indice.ts`: la lista de escenarios.
- un archivo por escenario (`atalaya.ts`).

**Cámara.** La cámara está calculada para que el plano z = 0 coincida píxel a píxel con la vista de 640×360 de la simulación. Lo que está detrás se mueve menos al desplazarse la cámara de la pelea y lo que está delante, más. El paralaje sale solo de la perspectiva, sin capas a mano.

`alzarCamara(alto)` sube la cámara sin inclinarla: desplaza el encuadre en vez de girarlo. El plano de la pelea sigue cuadrando, pero el horizonte sube y lo lejano se ve desde arriba. La atalaya lo usa para que Kigan quede a sus pies.

**Medidas.**
- Un píxel de la vista es una unidad.
- Un metro son 28 unidades (los luchadores miden unos 50 px).
- Las texturas de los planos se reducen un poco (`DENSIDAD`) para que su grano se parezca al del pixel art.

**Resolución.** El 3D se dibuja a 640×360, el mismo tamaño de píxel que los luchadores, y se amplía como el resto del juego. **El usuario eligió esta resolución el 25-dic-2026.** `?fondo3d=2` en la dirección queda solo para comparar.

| | Resolución 1 | Resolución 2 |
|---|---|---|
| Aspecto | Píxeles del mismo tamaño que los de los luchadores. Todo se lee como pixel art | Más detalle lejos (ventanas, llamas finas), pero se nota que son dos técnicas |
| Coste | Mínimo | 4 veces más píxeles |
| Decisión | **Elegida** (25-dic-2026) | |

**Rendimiento** (la gráfica integrada del usuario):
- `Particulas` (en `motor.ts`): cientos de llamas, bocanadas o pájaros en una sola llamada de dibujo, con tamaño, transparencia, fotograma y niebla por partícula. La atalaya pasó de 438 a 33 llamadas de dibujo por fotograma;
- con la cámara quieta, el 3D de la pelea se dibuja a 30 fotogramas por segundo como mucho; si la cámara se mueve o tiembla, se dibuja enseguida;
- sin MSAA;
- una malla por material y capa, con colores por vértice;
- three.js se carga aparte, solo al empezar una partida en un escenario 3D;
- se dibuja solo cuando Phaser dibuja, y en la pausa se para.

**Cómo se conecta.** `DefEscenario.fondo3d` nombra el escenario 3D. `main.ts` lo monta al empezar la partida y `pelea.ts` le pasa la cámara (desplazamiento y sacudida) en cada fotograma. Los escenarios de prueba siguen con su fondo plano.

**Capturas.**
- `node tools/brawl-escenario.mjs <carpeta> --dist <juego compilado> --calidad 1,2` empieza una partida de CPU en un escenario y guarda capturas a 1920×1080. `--query dragon=0` hace pasar al dragón al empezar.
- `node tools/brawl-menus.mjs <carpeta> --dist <juego compilado>` recorre los menús con teclas (portada, menú, selección, mapa, vista previa) y guarda una captura de cada uno. Con `--pasos` se le da otro recorrido.
- Las dos imprimen los errores de la página, así una captura en negro no pasa desapercibida.
- Las herramientas que graban la pelea (`brawl-grabar.mjs`, `brawl-escenario.mjs`) abren el juego con `?directo`: sin portada ni mapa, directo a la selección de siempre con el escenario en un selector.

## 3b. El mapa del mundo en 3D

Código en `app/src/brawl/mapa3d/`:
- `mundo.ts`: la cámara y el bucle;
- `construir-mundo.ts`: lo que hay dentro;
- `interfaz/`: las pantallas sobre él y la navegación con teclado y mando.

**Datos:** los del mapa vectorial del sitio, sin copiarlos.
- `data/mapa-mundo.json`: costas, estados, lagos, relieve (iconos), ríos, caminos y rutas marítimas.
- `data/mapa.js` y `data/lugares.js`: los 362 lugares con punto y sus etiquetas.

**Cómo se hace.** Las tierras se pintan en lienzos pequeños: máscara, costa suavizada, interior, montañas, biomas, estados y campos. De ahí salen la altura de una malla de terreno y una textura pintada píxel a píxel, de un texel por unidad, para que campos, playas y biomas queden nítidos como el pixel art.

**Qué hay** (rehecho el 25-dic-2026 porque el usuario lo vio «muy vacío y aburrido»):
- **Relieve:** la tierra sube desde la playa, las montañas del mapa forman cordilleras con roca y nieve, y la costa baja suave hasta el agua.
- **Mar:** más claro cerca de la orilla, con espuma y oleaje.
- **Biomas:** desierto, ceniza volcánica, bosque y tundra según los iconos del mapa y las etiquetas de los lugares (`desierto`, `volcánico`, `bosque`, `montaña`). Además, prados de dos tonos y campos de cultivo alrededor de pueblos y ciudades.
- **Árboles:** bosques densos donde el mapa los pone y arboledas sueltas en los biomas verdes.
- **Lugares según su etiqueta:**
  - aldea: unas casas;
  - ciudad o mercante: casas, muralla y torre;
  - capital: castillo con estandarte del color de su reino;
  - fortaleza, catedral con aguja, ruinas.

  Los costeros cuyo punto cae en el agua se arriman a tierra.
- **Ambiente:** barcos por las 26 rutas marítimas más largas, humo de chimeneas y volcanes, bandadas de pájaros, nubes, ríos, caminos y fronteras sobre el relieve.
- **Cámara:** cada pantalla es una vista (punto, distancia, inclinación, rumbo). Cambiar de pantalla es un viaje de cámara que se eleva a mitad de camino si el salto es largo. Al llegar, se mece despacio.
- **Rendimiento** (25-dic-2026, el usuario notó tirones):
  - lo que se mueve va instanciado (barcos, nubes, estandartes) o en partículas (humo, pájaros), y los árboles y las casas son mallas instanciadas;
  - el mapa pasó de 287 a 21 llamadas de dibujo por fotograma;
  - 30 fotogramas por segundo cuando la cámara viaja y 20 cuando se mece, y el bucle se para durante la pelea;
  - pintar la textura del terreno tarda 1 o 2 segundos al cargar; mientras tanto se lee «Cargando el mundo…».
- **Escenarios en el mapa:** `datos/escenarios-mapa.ts` dice dónde está cada uno (`lugarId`) y su línea de texto. Los que aún no existen salen como «Pronto»; los de prueba van aparte, sin punto.

## 4. El recorrido del jugador

Estado a 25-dic-2026. Lo marcado como propuesta es lo que se construye en las etapas siguientes.

### Portada
- **Función:** entrar en el juego y despertar el audio.
- **Personalidad:** vuelo de cámara sobre el mapa del mundo en 3D, desde el mar del sur hasta Brurland.
- **Presentación:** las letras del logo caen una a una; «Pulsa cualquier botón» parpadea. Cualquier tecla, clic o botón del mando lleva la cámara al menú sin corte.
- **Hoy:** hecha (25-dic-2026). Falta música.

### Menú principal
- **Función:** Jugar, Entrenamiento, Controles, Opciones, Créditos.
- **Personalidad:** propuesta: el mismo mapa, con la cámara a la deriva sobre una región distinta cada vez. Las opciones son pocas, grandes, sobre la escena y sin panel detrás.
- **Presentación:** al elegir, la cámara viaja hacia lo que sigue.
- **Hoy:** hecho (25-dic-2026). Jugar, Entrenamiento, Controles y Sonido, sobre el mapa, con la cámara meciéndose sobre una región distinta cada vez y su nombre en una esquina. Teclado, mando y ratón. Faltan Opciones (vídeo, volúmenes) y Créditos.

### Selección de personajes
- **Función:**
  - elegir personaje, color, CPU y nivel;
  - personaje al azar;
  - confirmar y cancelar sin confusiones;
  - ver la lista de movimientos (ya existe).
- **Personalidad:** propuesta: cada personaje con una presentación corta propia, pocas poses y bien elegidas:
  - Cassius intenta mantener la pose despreocupada y se recoloca el sombrero;
  - Torvrena ocupa medio panel y se cruje el cuello;
  - Hooey se aplasta y se estira.

  Detrás, el mapa 3D vuela a la región de cada uno al pasar por encima. Es un sitio del mundo que le pertenece, sin texto que lo explique. **Antes de asignar regiones hay que confirmarlas con el usuario.**
- **Presentación:** cursor de jugador con forma propia, reacción al confirmar (la pose «pick» de los retratos del usuario) y paneles por jugador.
- **Hoy:** cuadrícula al estilo de Smash con los retratos del usuario (normal y «pick»), paneles por jugador y botón de movimientos. Desde el 25-dic-2026 va sobre el mapa, tiene «Volver» (y Escape) al menú y termina en «Elegir escenario».

### Selección de escenario
- **Función:** elegir escenario y variante (normal o neutral sin peligros), ver su descripción y su música.
- **Personalidad:** el mapa 3D del mundo con un punto por escenario. Al elegir una región, la cámara se acerca. La vista previa es el propio escenario en 3D, vivo, sin miniaturas hechas a mano.
- **Presentación:** la cámara baja del mapa al escenario y de ahí a la presentación del combate, sin corte.
- **Hoy:** hecha (25-dic-2026).
  - Lista a la izquierda y banderines en el mapa; la cámara vuela al sitio del escenario elegido.
  - Franja inferior con nombre, modalidad y una línea de texto.
  - Al aceptar, la cámara baja hasta el sitio y aparece el escenario en 3D, vivo. «¡A luchar!» empieza la pelea con ese mismo 3D, sin volver a cargarlo.
  - Los escenarios sin 3D (los de prueba) empiezan directamente.
  - Falta música y elegir variante (normal o neutral).

### Presentación del combate
- **Función:** quién contra quién, dónde, cuenta atrás.
- **Personalidad:** como el escenario es 3D, la cámara puede recorrerlo de verdad antes de quedarse en el encuadre de la pelea. Cada luchador entra con su animación de entrada (ya dibujadas: `dibujoEntrada`, `dibujoEntradaC`, `dibujoEntradaH`).
- **Hoy:** cuenta atrás «3, 2, 1, ¡YA!».

### Combate
- **Función:**
  - porcentaje y vidas;
  - medidor;
  - recursos propios (coraje de Cassius, furia y magia de Hooey);
  - estados;
  - aviso de última vida y reloj si la regla lo usa.
- **Personalidad:** cada recurso propio se dibuja como algo de su personaje, no como una barra genérica. El coraje de Cassius, por ejemplo, debe verse como un esfuerzo por sobreponerse al miedo.
- **Hoy:** HUD con retrato, porcentaje, vidas, medidor y recursos para 4 jugadores. Falta revisarlo con porcentajes de 3 cifras, pocos stocks y luchadores pegados al borde.

### Resultados
- **Función:**
  - ganador, empates y equipos;
  - estadísticas que de verdad se registran (eliminaciones, caídas, daño; se pueden añadir daño hecho y recibido, y tiempo vivo);
  - revancha, cambiar personajes o escenario, salir.
- **Personalidad:** la pose de victoria del ganador (ya dibujadas: `dibujoVictoria*`), en el mismo escenario con la cámara acercándose. Los derrotados con su pose de derrota (`dibujoDerrota*`).
- **Hoy:** una tabla en un panel.

### Estados intermedios
Cargar, esperar al segundo jugador, cancelar, volver atrás, reiniciar, abandonar con confirmación, mando desconectado. Cada uno se diseña con la pantalla a la que pertenece, no al final.

## 5. Escenarios

Los de la lista de `docs/juego-de-pelea.md`, más los que salen de los planos 3D que ya existen. Antes de construir cada uno se relee su fuente y se pregunta lo que no esté escrito.

| Escenario | Modalidad | Fuente | Suceso ambiental (propuesta) | Estado |
|---|---|---|---|---|
| La atalaya de la balista | Brawl | Cronología, capítulo III, «La herida». Incluye el antiguo «El castillo y la balista» (fusionados el 25-dic-2026) | La silueta del dragón, muy lejos, cruza el cielo de vez en cuando | **Prototipo hecho** |
| La Taberna del Gigante | Brawl | Cronología, capítulo I; el tabernero de la taberna del sitio (`js/salas3d/texturas.js`) | El tabernero secando jarras, risas en una mesa, dados en otra, la chimenea | **Hecho** (26-dic-2026) |
| Claro de la Espesura | Duel | `data/lugares.js` y el plano de La Espesura: el corro de «Los árboles viejos», lo único del plano que ven todos los Sides | Kelbis pastando, niebla que se mueve, rayos de luz y, muy de vez en cuando, una figura oscura lejos en la niebla que no llega a verse (la presencia «que jamás termina de dejarse ver») | **Hecho** (26-dic-2026) |
| Hipódromo | Brawl | Hipódromo en vivo y sus criaturas | Gradas con público; una carrera al fondo | Por hacer |
| El vientre de la bestia | Brawl | Lista original | Paredes de carne y corazones que laten | Por hacer |
| Laboratorio de Dexter | Brawl | Lista original | El tanque de Viktor y la consola | Por hacer |
| El refugio | Duel o Brawl | Cronología, capítulo II | Oleadas de kobolds contra las barricadas al fondo | Propuesta |
| Ostwyn ocupada, Sepulkrad, Nigrastel | Por decidir | Sus planos 3D | Por decidir | Propuesta |

### La atalaya de la balista (prototipo)
Kigan, la noche del asedio. Los protagonistas se abren paso hasta una atalaya del castillo con una vieja balista de asedio y hieren al dragón por primera vez en su vida.

| Plano | Qué hay |
|---|---|
| Fondo lejano | Kigan ardiendo a los pies del castillo, el golfo a la derecha y dos cordilleras nevadas de Brurland entre el humo |
| Fondo intermedio | El resto del castillo, más abajo: murallas, torres con tejado de pizarra, el palacio con las ventanas encendidas y estandartes granate y oro que ondean |
| Plano principal | La azotea de la atalaya (plataforma principal) con su parapeto almenado detrás, dos andamios de madera con antorchas (plataformas laterales) y el torreón con la balista (plataforma alta) |
| Ambiente | Fuegos animados, columnas de humo, pavesas que suben, estrellas entre el humo y el dragón. **Decisión del usuario (25-dic-2026): del dragón solo se ve la silueta, a lo lejos, pasando de vez en cuando; no quiere que se le vea.** Es una silueta negra contra el resplandor del cielo; cruza en 16 s y vuelve tras una espera de 45 a 105 s, distinta cada vez |

La disposición de las plataformas es la del Brawl de prueba. Se rehará cuando se diseñe el escenario de verdad.

### Claro de la Espesura
Los árboles viejos, en lo más hondo de la niebla de La Espesura. Del plano se usa solo lo que ven todos los Sides; nada de la mansión, la fogata de la máscara ni Ledros.

| Plano | Qué hay |
|---|---|
| Fondo lejano | Bosque cerrado que se pierde en una niebla fría y gris verdosa, y el dosel oscuro con un hueco sobre el claro |
| Fondo intermedio | El resto del corro de árboles viejos, enormes; kelbis pastando (las mismas piezas que el kelbi de la maqueta del plano) |
| Plano principal | Un afloramiento de roca con musgo, helechos y piedras, con raíces colgando por la cara de roca (las paredes sirven para el salto en pared). Las dos plataformas pequeñas son ramas horizontales de dos árboles viejos que crecen detrás, con contrafuertes de raíz y musgo. A los lados, el barranco con un arroyo al fondo |
| Ambiente | Bancos de niebla que se mueven por el suelo y llenan el barranco, rayos de luz entre las copas, hojas que caen, una bandada de pájaros cada 40 s y la presencia: una figura oscura y borrosa, lejos entre la niebla, que aparece unos segundos cada uno o dos minutos y se desvanece |

La disposición de las plataformas es la del Duel de prueba.

### La Taberna del Gigante
Kigan, la última noche tranquila antes del dragón (capítulo I). Sin la jaula ni Las Comadrejas, porque lo que traían cambia según el Side. Al tabernero no se le pone nombre: Gareth es de la ficha del Side B, y en la cronología A es «el tabernero».

| Plano | Qué hay |
|---|---|
| Fuera | La calle de Kigan de noche, casas con las ventanas encendidas y estrellas |
| Fondo | La pared de revoco ahumado con entramado, la chimenea encendida a la izquierda, una ventana, dos mesas con clientes (dos riendo y dos jugando a los dados) y la barra con el botellero y el tabernero a la derecha |
| Plano principal | El salón en corte, como una maqueta abierta: el suelo de tablones con la bodega y sus barriles debajo; dos galerías del piso de arriba sujetas a la pared con ménsulas (plataformas laterales) y la lámpara de rueda con seis velas, colgada con cadenas (plataforma alta) |
| Ambiente | El fuego y las velas en partículas, la luz de la chimenea que parpadea, el tabernero secando una jarra, los clientes que ríen y los dados que alguien tira cada pocos segundos |

La gente va en pixel art sobre planos que miran a la cámara, como el tabernero de la taberna del sitio (el mismo dibujo, a tamaño de semigigante). La disposición de las plataformas es la del Brawl de prueba. En el mapa del mundo comparte Kigan con la atalaya; su banderín va un poco desviado.

**Pendiente de decidir:** si Sigismund, que no va en el juego, debería aparecer de algún modo (propuesta: no).

## 6. Etapas

1. **Dirección visual y arquitectura.** Este documento y el prototipo de la atalaya. *Hecho (25-dic-2026).*
2. **El mapa del mundo en 3D:** portada, menú principal y selección de escenario sobre él. *Hecho (25-dic-2026), pendiente de la prueba del usuario.*
3. **Selección de personajes:** presentaciones propias, cursores, colores, CPU y azar.
4. **Escenarios:** la atalaya terminada, la Taberna del Gigante y el Claro de la Espesura (los dos de la primera versión), con su música.
5. **Presentación, HUD y resultados:** recorrido de cámara, entradas, recursos propios en el HUD, poses de victoria y estadísticas.
6. **Recorrido completo:** de la portada a la revancha, con todos los personajes, escenarios, controles, 2 y 4 jugadores y varias resoluciones.

En cada etapa se prueba dentro del juego y se entregan capturas de cada pantalla y grabaciones de las transiciones.

## 7. Lista maestra

Estado a 25-dic-2026: ✔ hecho, ◐ a medias o de prueba, ✗ falta.

**Flujo y navegación**

| Elemento | Estado |
|---|---|
| Portada y carga | ✔ sobre el mapa 3D |
| Menú principal | ◐ falta Opciones y Créditos |
| Selección de modo | ◐ dentro del menú (reglas) |
| Selección de personajes | ◐ |
| Selección de escenario | ✔ en el mapa, con vista previa viva |
| Confirmar y cancelar | ◐ |
| Pausa | ✔ con lista de movimientos |
| Resultados y revancha | ◐ tabla |
| Volver al menú y abandonar | ◐ sin confirmación |

**Contenido visual**

| Elemento | Estado |
|---|---|
| Retratos de los personajes | ✔ retratos del usuario, normal y «pick» |
| Ilustraciones de selección | ✗ |
| Colores alternativos | ✗ |
| Fondos de menú | ✔ el mapa 3D |
| Escenarios completos | ◐ la atalaya, prototipo |
| Miniaturas de escenarios | ✔ el propio 3D, en vivo |
| Elementos ambientales animados | ◐ la atalaya |
| Poses de victoria | ◐ dibujadas, sin pantalla que las use |
| Iconografía propia | ✗ |

**Interfaz de combate**

| Elemento | Estado |
|---|---|
| HUD para todos los jugadores | ✔ |
| Porcentaje y vidas | ✔ |
| Recursos propios | ◐ barras sencillas |
| Reloj y reglas | ✔ |
| Mensajes de eliminación y victoria | ◐ |
| Indicadores de estado | ◐ |
| Legibilidad en los bordes | ✗ sin revisar |
| Cuatro jugadores | ✔ |

**Audio y presentación**

| Elemento | Estado |
|---|---|
| Música de menú y por escenario | ✗ (pasará por AudioCache) |
| Sonidos de navegación y confirmación | ✗ |
| Introducciones de combate | ✗ |
| Sonidos de victoria | ✗ |
| Volúmenes por separado | ✗ (solo sonido sí o no) |

**Configuración y accesibilidad**

| Elemento | Estado |
|---|---|
| Asignación de controles | ✔ teclado y mando, con restablecer; también desde el menú principal |
| Navegación de menús con mando | ◐ portada, menú y mapa; falta la selección de luchador |
| Conflictos de teclas | ✗ sin aviso |
| Detección de mandos | ✔ |
| Opciones de pantalla | ✗ (la resolución del 3D ya está decidida) |
| Escala de interfaz, contraste | ✗ |
| Pausa y reanudación | ✔ |

**Pruebas y acabado**

| Elemento | Estado |
|---|---|
| Resoluciones y proporciones | ✗ |
| Todos los personajes en selección | ◐ |
| Todos los escenarios en combate | ◐ |
| Dos y cuatro jugadores | ✔ |
| Textos largos | ✗ |
| Errores y desconexión de mandos | ✗ |
| Transiciones sin cortes | ✗ |
| Rendimiento con fondos animados | ◐ sin medir en el PC del usuario |
