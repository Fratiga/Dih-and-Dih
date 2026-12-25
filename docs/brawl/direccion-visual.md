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

**Resolución.** El 3D se dibuja por defecto a 640×360, el mismo tamaño de píxel que los luchadores, y se amplía como el resto del juego. Se puede probar a doble resolución con `?fondo3d=2` en la dirección (queda guardado).

| | Resolución 1 | Resolución 2 |
|---|---|---|
| Aspecto | Píxeles del mismo tamaño que los de los luchadores. Todo se lee como pixel art | Más detalle lejos (ventanas, llamas finas), pero se nota que son dos técnicas |
| Coste | Mínimo | 4 veces más píxeles |
| Recomendación | Esta, salvo que el usuario prefiera la otra | |

**Rendimiento** (la gráfica integrada del usuario):
- sin MSAA;
- una malla por material y capa, con colores por vértice;
- three.js se carga aparte, solo al empezar una partida en un escenario 3D;
- se dibuja solo cuando Phaser dibuja, y en la pausa se para.

**Cómo se conecta.** `DefEscenario.fondo3d` nombra el escenario 3D. `main.ts` lo monta al empezar la partida y `pelea.ts` le pasa la cámara (desplazamiento y sacudida) en cada fotograma. Los escenarios de prueba siguen con su fondo plano.

**Capturas.** `node tools/brawl-escenario.mjs <carpeta> --dist <juego compilado> --calidad 1,2` abre el juego compilado, empieza una partida de CPU en el escenario y guarda capturas a 1920×1080. Imprime los errores de la página, así una captura en negro no pasa desapercibida.

## 4. El recorrido del jugador

Estado a 25-dic-2026. Lo marcado como propuesta es lo que se construye en las etapas siguientes.

### Portada
- **Función:** entrar en el juego y despertar el audio.
- **Personalidad:** propuesta: vuelo de cámara sobre el mapa del mundo en 3D (relieve, costas, ríos y nombres de `data/mapa-mundo.json`) que termina sobre el logo.
- **Presentación:** el logo se monta sobre el mapa; pulsar cualquier botón lleva la cámara al menú sin corte.
- **Hoy:** no existe. Se entra directo al menú de prueba.

### Menú principal
- **Función:** Jugar, Entrenamiento, Controles, Opciones, Créditos.
- **Personalidad:** propuesta: el mismo mapa, con la cámara a la deriva sobre una región distinta cada vez. Las opciones son pocas, grandes, sobre la escena y sin panel detrás.
- **Presentación:** al elegir, la cámara viaja hacia lo que sigue.
- **Hoy:** un panel HTML con todo junto (jugadores, escenario, reglas, controles). Funciona, pero es un menú de prueba.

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
- **Hoy:** cuadrícula al estilo de Smash con los retratos del usuario (normal y «pick»), paneles por jugador y botón de movimientos.

### Selección de escenario
- **Función:** elegir escenario y variante (normal o neutral sin peligros), ver su descripción y su música.
- **Personalidad:** el mapa 3D del mundo con un punto por escenario. Al elegir una región, la cámara se acerca. La vista previa es el propio escenario en 3D, vivo, sin miniaturas hechas a mano.
- **Presentación:** la cámara baja del mapa al escenario y de ahí a la presentación del combate, sin corte.
- **Hoy:** un selector de texto en el menú.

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
| La atalaya de la balista | Brawl | Cronología, capítulo III, «La herida» | El dragón cruza el cielo y escupe fuego sobre Kigan | **Prototipo hecho** |
| La Taberna del Gigante | Brawl | Gareth y su taberna (capítulo III); salas 3D de la taberna en `js/salas3d` | Gareth detrás de la barra; clientes que reaccionan | Por hacer |
| Claro de la Espesura | Duel | Plano de La Espesura (`js/plano-3d-bosque.js`) | Fauna del bestiario que cruza al fondo | Por hacer |
| Hipódromo | Brawl | Hipódromo en vivo y sus criaturas | Gradas con público; una carrera al fondo | Por hacer |
| El castillo y la balista | Brawl | Lista original | Fusionado con la atalaya. Pendiente de confirmar | |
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
| Ambiente | Fuegos animados, columnas de humo, pavesas que suben, estrellas entre el humo y el dragón. Cada 28 s cruza el cielo y, a mitad de camino, agacha la cabeza y escupe fuego sobre la ciudad. El resplandor ilumina el castillo |

La disposición de las plataformas es la del Brawl de prueba. Se rehará cuando se diseñe el escenario de verdad.

**Pendiente de decidir:**
- el aspecto del dragón (la cronología no lo describe);
- si Sigismund, que no va en el juego, debería aparecer de algún modo (propuesta: no).

## 6. Etapas

1. **Dirección visual y arquitectura.** Este documento y el prototipo de la atalaya. *Hecho, pendiente de aprobación.*
2. **El mapa del mundo en 3D:** portada, menú principal y selección de escenario sobre él.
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
| Portada y carga | ✗ |
| Menú principal | ◐ menú de prueba |
| Selección de modo | ◐ dentro del menú (reglas) |
| Selección de personajes | ◐ |
| Selección de escenario | ◐ selector de texto |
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
| Fondos de menú | ✗ (el mapa 3D) |
| Escenarios completos | ◐ la atalaya, prototipo |
| Miniaturas de escenarios | El propio 3D, en vivo |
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
| Asignación de controles | ✔ teclado y mando, con restablecer |
| Conflictos de teclas | ✗ sin aviso |
| Detección de mandos | ✔ |
| Opciones de pantalla y de resolución del 3D | ◐ solo `?fondo3d=` |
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
