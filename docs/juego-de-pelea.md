# Juego de pelea (nombre provisional: Trifulca)

Arena fighter 2D con los personajes de la campaña. Mezcla el movimiento y las plataformas de Smash y Rivals of Aether con los especiales, cancelaciones y medidor de Street Fighter. De 1 a 4 jugadores.

Este documento recoge las decisiones de diseño y el plan por fases. Se actualiza al cerrar cada fase.

## Decisiones tomadas

| Tema | Decisión | Quién |
|---|---|---|
| Estética | Pixel art procedural como Estocatta: personajes con esqueleto e IK dibujados en código, lienzo bajo ampliado sin suavizado | Usuario |
| Sides | Todo el roster es visible para todos. El juego no filtra por Side A o B | Usuario |
| Prioridad | Local (1 a 4 en el mismo PC, teclado y mandos) y contra la IA primero. El online llega al final | Usuario |
| Daño | Porcentaje, retroceso y vidas, como Smash y Rivals | Usuario |
| Modos de combate | Un solo núcleo para Brawl (2 a 4) y Duel (1 contra 1). Lo que cambia es el escenario | Propuesta aceptada |
| Tecnología | TypeScript en `app/` con Vite. Simulación determinista aparte. Dibujo con Canvas 2D, no con Phaser (ver «Técnica») | Claude |
| Cámara | Fija por escenario, con un leve desplazamiento. Sin zoom en la primera versión | Claude |
| Progresión | Solo cosmética (paletas, títulos). La habilidad decide quién gana | Propuesta aceptada |

## Combate

### Simulación
- **60 ticks por segundo,** fijos. Todos los tiempos de los golpes se dan en ticks (fotogramas).
- **Determinista.** Mismas entradas dan el mismo resultado. Las posiciones van en enteros (subpíxeles) y no se usan funciones trigonométricas dentro de la simulación, para que el online por rollback sea posible más adelante.
- **Repeticiones gratis:** una partida es la lista de entradas. Sirve para depurar y para guardar jugadas.
- **Pruebas automáticas** como en Estocatta (`node --test`): física, golpes, retroceso, vidas.

### Controles
Cinco botones más la dirección.

| Botón | Uso |
|---|---|
| Ataque | Golpes normales. Con dirección cambia el golpe (adelante, arriba, abajo, en el aire) |
| Fuerte | Golpe fuerte. Mantenerlo carga el golpe (el «smash») |
| Especial | Cuatro especiales por personaje (neutral, lateral, arriba, abajo) |
| Salto | Salto corto si se toca, completo si se mantiene. Doble salto en el aire |
| Defensa | Guardia en el suelo. Con dirección, esquiva rodando. En el aire, esquiva aérea. Con Ataque, agarre |

Los especiales salen con dirección más Especial, sin combinaciones difíciles. Como guiño a Street Fighter, el cuarto de círculo más Especial da la versión potenciada si hay medidor. Es opcional: quien no lo sepa hacer puede usar dirección más Especial más Fuerte.

### Daño, retroceso y vidas
- Cada golpe suma porcentaje. El retroceso crece con el porcentaje y baja con el peso del personaje.
- El tiempo de aturdimiento al recibir un golpe depende del retroceso. Así hay combos a porcentaje bajo y lanzamientos a porcentaje alto.
- **Pausa de impacto** (hitstop) de unos ticks en cada golpe, más larga en los fuertes. Es lo que hace que un golpe se sienta.
- Pierdes una vida al cruzar los límites del escenario. Por defecto 3 vidas. También hay partida por tiempo.

### Defensa
- **Guardia:** bloquea, pero se desgasta. Si se rompe, quedas aturdido.
- **Esquivas:** rodar en el suelo y esquiva aérea, con tiempo de recuperación.
- **Parada:** tocar Defensa justo antes del golpe lo anula y deja al atacante expuesto (inspirado en Rivals).
- **Agarres:** ganan a la guardia. Cada personaje tiene lanzamientos en cuatro direcciones.

### Medidor
Tres segmentos que se llenan al golpear y al recibir golpes.
- 1 segmento: especial potenciado o cancelar la recuperación de un golpe.
- 3 segmentos: definitiva, propia de cada personaje.

### Choque de golpes
Si dos golpes de fuerza parecida se tocan, se anulan con un destello y ambos retroceden. Un golpe mucho más fuerte gana. Los proyectiles se destruyen entre sí.

### Fuera de la primera versión
Agarrarse al borde, objetos, influencia direccional del retroceso. Se decide después de probar el núcleo.

## Personajes

### Cómo se definen
Cada personaje es un archivo de datos con tres partes:
- **Atributos:** peso, velocidades, altura de salto, número de saltos, gravedad.
- **Golpes:** para cada golpe, ticks de preparación, impacto y recuperación; cajas de golpe; daño; ángulo y fuerza del retroceso; si se puede cancelar.
- **Animación:** poses clave del esqueleto, paleta y accesorios (capa, sombrero, arma).

El dibujo sale del mismo sistema que Estocatta (esqueleto, IK, píxeles enteros), ampliado a varios cuerpos y tamaños. El balance vive en los datos y no toca el dibujo.

Cada personaje necesita: espera, caminar, correr, saltar, caer, agacharse, guardia, esquivas, recibir golpe, salir despedido, los golpes normales y fuertes, cuatro especiales, agarre y lanzamientos, definitiva, entrada, victoria y derrota.

### Primera tanda (propuesta)
Cada kit sale de la ficha y la historia del personaje. Antes de diseñar cada uno se revisa su ficha completa.

| Personaje | Side | Papel | Idea |
|---|---|---|---|
| Sigismund | B | Todoterreno | Paladín. El personaje de referencia, fácil de aprender |
| Hooey Magoo | B | Pesado | Bárbaro slime. Se estira, rebota y aguanta mucho retroceso |
| Cassius Coldgrave | B | A distancia | Vaquero con ballesta. Las saetas modificadas de Dexter son sus especiales. Tiene una huida |
| Laia | B | Técnico | Cambiante. Cambia de forma y de ritmo a mitad de combo |
| Enzo | A | Combos | Monje. El más parecido a Street Fighter: cadenas y aturdidos |
| Hornet | A | Control | Exploradora. Arco y trampas para controlar el espacio |
| Orina | A | Ligero | Paladín goblin. Pequeño, se lanza a sí mismo como proyectil |
| Sir Buffolet | A | Aéreo | Bardo aarakocra. Varios saltos y canciones malas que molestan |

Más adelante: Ryn, Eledar, Edge, Mattei, Torvrena, Darian, Ulis (se transforma en monstruo ajolote), el Coronel Tobi y Adam Kovacs. Dexter sería el jefe del modo Arcade.

**Para las fases 1 y 2:** Sigismund y Hooey. Son los dos extremos de peso y velocidad, y prueban bien la física.

## Escenarios

Se definen por datos: plataformas (sólidas o atravesables), límites, puntos de aparición, partes móviles y peligros. Cada escenario interactivo tiene una versión neutral para quien quiera jugar sin sorpresas.

| Escenario | Tipo | Idea |
|---|---|---|
| La Taberna del Gigante | Brawl | Suelo y mesas como plataformas, Gareth detrás de la barra |
| Claro de la Espesura | Duel | Una plataforma principal, sin distracciones |
| El castillo y la balista | Brawl | Murallas y una atalaya con la balista que hirió al dragón |
| El vientre de la bestia | Brawl, interactivo | Paredes de carne y corazones que laten |
| Laboratorio de Dexter | Brawl, interactivo | El tanque de Viktor y la consola |
| Hipódromo | Brawl | Gradas y público |

**Primera versión:** la Taberna (Brawl) y el Claro de la Espesura (Duel).

## Modos
- **Versus:** 1 a 4, vidas o tiempo, todos contra todos o por equipos (fuego amigo opcional).
- **Entrenamiento:** maniquí configurable, cajas de golpe visibles, datos de cada golpe.
- **Arcade:** seis combates contra la IA y Dexter como jefe.
- **Torneo:** cuadro de 8, con jugadores o IA.
- **Online:** al final. Primero Duel, después 4 jugadores.

## Presentación
Portada, selección de personaje con retrato y animación de espera, pantalla de enfrentamiento, combate y resultados. Debe parecer un videojuego, no una página del compendio, como se hizo con Estocatta.

- **HUD:** abajo, una ficha por jugador con retrato, porcentaje grande, vidas y medidor.
- **Estilo:** superficies planas, sin degradados dorados ni brillos. Mismo criterio que el resto del sitio.
- **Sonido:** efectos sintetizados en el navegador. La música, si se usa, pasa por AudioCache (ver `docs/ancho-de-banda.md`).

## Técnica

- **Dónde:** en `app/` (Vite y TypeScript), con su propia página. Se publica compilando `app/dist` como el resto de `app/`.
- **Simulación:** TypeScript puro, sin dependencias del navegador. Se puede ejecutar en Node para las pruebas y, más adelante, en el servidor online.
- **Dibujo con Canvas 2D:** el arte es procedural, píxel a píxel, como en Estocatta. Phaser no ayuda con ese tipo de dibujo, y una prueba de Phaser a pantalla completa ya dejó lento el PC del usuario. Lienzo de 640×360 ampliado sin suavizado.
- **Rendimiento** (gráfica integrada): tope de 60 fps, bajar a unos 20 en menús quietos, dormir el bucle fuera de pantalla, medir los milisegundos de dibujo.
- **Entrada:** teclado (hasta 2 jugadores en uno) y mandos con la API Gamepad (hasta 4). Teclas configurables.
- **IA:** lee el estado de la simulación y decide como un jugador, con niveles de dificultad.
- **Online:** con la simulación determinista se puede hacer rollback. Se decidirá entre servidor (como Estocatta, en Render gratis) o conexión directa con WebRTC cuando llegue la fase.
- **Supabase:** solo estadísticas y récords. Pocas llamadas y sin sondeos frecuentes.

## Plan por fases

Cada fase termina cuando la pruebas tú. Nada se abre a los jugadores hasta que lo digas: mientras tanto va oculto, solo para admin.

**Fase 1. Movimiento.**
Simulación base, un escenario de prueba y dos personajes como figuras simples. Caminar, correr, salto corto y completo, doble salto, caída rápida, plataformas atravesables, esquivas.
Hecho cuando: moverse se siente ágil y preciso con teclado y con mando.

**Fase 2. Combate base.**
Cajas de golpe, porcentaje, retroceso, aturdimiento, pausa de impacto, vidas, límites, guardia, parada y agarres. Modo entrenamiento con las cajas visibles.
Hecho cuando: dos jugadores en un PC juegan una partida a 3 vidas y se siente bien.

**Fase 3. Primeros personajes de verdad.**
Sigismund y Hooey con esqueleto, todas sus animaciones, especiales, medidor y definitiva. Efectos de impacto y sonido.
Hecho cuando: los dos se sienten distintos y se juegan bien entre sí.

**Fase 4. Presentación y 4 jugadores.**
Portada, selección, pantalla de enfrentamiento, HUD y resultados. La Taberna y el Claro de la Espesura. Partidas de 4 jugadores y por equipos.

**Fase 5. IA y Arcade.**
IA con tres niveles. Modo Arcade.

**Fase 6. Roster y escenarios.**
Los ocho de la primera tanda, dos o tres escenarios más y el Torneo.

**Fase 7. El sitio.**
Estadísticas, cosméticos, tarjeta en Minijuegos y en la sala recreativa.

**Fase 8. Online.**
Duel en línea y después 4 jugadores.

## Dudas abiertas
No bloquean la fase 1.
- Nombre del juego.
- Roster definitivo y kits, a revisar ficha por ficha.
- Agarrarse al borde, objetos e influencia direccional del retroceso.
- Fuego amigo por defecto en equipos.
