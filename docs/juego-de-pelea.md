# Brawl (nombre provisional)

Juego de pelea de plataformas 2D con los personajes de la campaña. Toma el movimiento y las plataformas de Smash, la profundidad mecánica de Rivals of Aether (paradas, influencia direccional, mecánicas propias por personaje) y el medidor y los especiales potenciados de Street Fighter. De 1 a 4 combatientes.

**Estado:** fases 1 y 2 hechas en una primera versión, pendientes de tu prueba: movimiento y sistema de combate completo con dos maniquíes de prueba, dos escenarios de prueba y una CPU básica. El juego se mantiene oculto (solo admin). Ninguna fase siguiente empieza sin tu aprobación.

**Cómo probarlo:** `app/dist-brawl/brawl.html` con la sesión de admin (en la web: `https://fratiga.github.io/Dih-and-Dih/app/dist-brawl/brawl.html`). Para compilar: `npx vite build --config vite.brawl.config.ts` desde `app/`. Pruebas de la simulación: `node tests/brawl.test.ts`.

## Decisiones tomadas

| Tema | Decisión | Quién |
|---|---|---|
| Estética | Pixel art procedural al nivel de Estocatta: esqueleto, IK y poses dibujadas en código | Usuario |
| Sides | Todo el roster es visible para todos | Usuario |
| Prioridad | Local (1 a 4 en el mismo PC) y contra la IA primero. Online al final | Usuario |
| Daño | Porcentaje, retroceso y vidas | Usuario |
| Combatientes | La arquitectura admite 4 desde la primera línea de código | Usuario |
| Modalidades | Brawl (2 a 4, caos) y Duel (1 contra 1, técnico), con escenarios propios para cada una y el mismo núcleo de combate | Usuario |
| Motor | Phaser 4 para el dibujo, sobre una simulación propia en TypeScript | Usuario y Claude |
| Defensa | Sin escudo ni agarre universal. Parada, esquivas e influencia direccional, como Rivals | Claude |
| Bordes | Sin agarrarse al borde. Salto en pared y especial de recuperación, como Rivals | Claude |
| Cámara | Fija por escenario, con un leve desplazamiento. Sin zoom | Claude |
| Objetos | Sin objetos que aparezcan en el escenario. La interacción la ponen los escenarios y las mecánicas de los personajes | Claude |
| Progresión | Solo cosmética (paletas, títulos). La habilidad decide quién gana | Propuesta aceptada |

## Principios

1. **Cuatro combatientes siempre.** Colisiones múltiples, golpes que alcanzan a varios, eliminaciones simultáneas, equipos y reapariciones forman parte del núcleo desde la fase 1. Una partida de dos es un caso particular.
2. **Brawl y Duel son experiencias distintas.** Cada escenario se diseña para una de las dos (ver «Escenarios»).
3. **Cada personaje tiene una mecánica propia**, como en Rivals. No basta con tener otro proyectil.
4. **El arte mantiene el nivel de Estocatta.** Nada de animaciones compartidas o improvisadas para salir del paso.
5. **Los kits salen de las fichas.** No se inventan habilidades ni personalidades para completar el roster. Si la ficha no da para un kit, ese personaje espera.
6. **Oculto y por fases,** con tu prueba y aprobación antes de avanzar.

## Combate

Los números de esta sección son valores iniciales. Viven en una tabla de configuración y se ajustan probando. Lo que no cambia sin tu aprobación son las reglas.

### Simulación
- **60 ticks por segundo,** fijos. Todos los tiempos van en ticks.
- **Determinista.** Posiciones y velocidades en enteros (1 píxel = 100 unidades). Sin trigonometría ni azar del sistema dentro de la simulación. El azar que necesite algún personaje sale de un generador con semilla guardado en el estado.
- **Orden de cada tick:** leer entradas, actualizar estados, mover, resolver colisiones con el escenario, detectar golpes de todos contra todos, aplicarlos a la vez, comprobar eliminaciones.
- **Golpes simultáneos.** Si dos combatientes se golpean en el mismo tick, ambos reciben el golpe (intercambio). El orden de los jugadores nunca da ventaja.
- **Repeticiones:** una partida es su lista de entradas. Sirve para depurar y para guardar jugadas.
- **Pruebas automáticas** en Node sobre la simulación, como en Estocatta.

### Controles
| Botón | Uso |
|---|---|
| Ataque | Golpes normales. La dirección elige el golpe (neutral, adelante, arriba, abajo, y los aéreos) |
| Fuerte | Golpes fuertes en cuatro direcciones. Mantener el botón los carga hasta 1 segundo (+40 % de daño) |
| Especial | Cuatro especiales (neutral, lateral, arriba, abajo) |
| Salto | Tocar: salto corto. Mantener: salto completo. En el aire: saltos extra |
| Defensa | En el suelo, parada. Con dirección, esquiva. En el aire, esquiva aérea con dirección |

- **Combinaciones con medidor:** Fuerte + Especial a la vez da el especial potenciado. Fuerte + Especial + Defensa a la vez da la definitiva. Defensa + Ataque a la vez, en la recuperación de un golpe que acertó, es la cancelación. El cuarto de círculo + Especial es un atajo opcional para el potenciado (pendiente).
- **Margen para «a la vez»:** 3 ticks. Si el segundo botón llega en los 3 primeros ticks de un especial o un golpe fuerte, ese golpe pasa a ser el potenciado.
- **Búfer de entrada:** 6 ticks. Saltar con «arriba» viene desactivado y se puede activar.
- **Teclado y mandos:** hasta 2 jugadores en un teclado y 4 con mandos (API Gamepad). Teclas configurables.

### Movimiento
- Caminar, correr (doble toque o mantener), frenar y girar.
- **Saltos:** 1 en el suelo y 1 en el aire por defecto. Algunos personajes tienen más.
- **Caída rápida:** abajo en el punto más alto del salto o al caer.
- **Plataformas atravesables:** abajo para bajar de ellas.
- **Salto en pared:** uno por vuelo, en las paredes marcadas del escenario.
- **Indefenso:** tras el especial de recuperación (arriba) no se puede atacar ni esquivar hasta tocar suelo o pared, salvo que el kit del personaje diga otra cosa.

### Golpes
Cada golpe tiene: ticks de preparación, impacto y recuperación; una o varias cajas de golpe; daño; ángulo; retroceso base y de escala; aturdimiento extra; pausa de impacto; si se puede cancelar.

- **Grupos de golpe.** Cada golpe alcanza como mucho una vez a cada combatiente por grupo. Los golpes múltiples tienen varios grupos. Así un golpe en área alcanza a tres rivales sin golpear a ninguno dos veces.
- **Choque.** Si dos golpes en el suelo se tocan y su daño difiere en 8 o menos, se anulan y ambos retroceden. Con más diferencia, el fuerte gana y el débil se anula. Los golpes aéreos no chocan, se intercambian.
- **Proyectiles.** Dos proyectiles que se tocan se destruyen si su fuerza es parecida. Un golpe cuerpo a cuerpo destruye un proyectil más débil que él.

### Retroceso y aturdimiento
- **Velocidad de lanzamiento** = (base + escala × porcentaje tras el golpe × 0,12) × multiplicador de peso. El multiplicador va de 0,85 (los más pesados) a 1,15 (los más ligeros).
- **Aturdimiento** en ticks = velocidad de lanzamiento × un factor común. Por encima de un umbral, el personaje sale girando y no puede actuar hasta que termina.
- **Pausa de impacto** = 3 + daño × 0,5 ticks, con un tope de 20. La sufren el atacante y el golpeado. Los golpes de remate tienen pausa extra.
- **Frenado:** la velocidad de lanzamiento baja cada tick. La gravedad sigue actuando.

### Influencia direccional
Durante la pausa de impacto, el golpeado inclina el ángulo de lanzamiento hasta 15° con la dirección que mantenga. El efecto es máximo cuando la dirección es perpendicular al lanzamiento. No hay ajuste de posición durante la pausa.

### Recuperarse de un golpe (tech)
- Si un personaje que sale girando choca con el suelo, una pared o el techo, puede recuperarse pulsando Defensa en los 10 ticks antes del choque. En el suelo, puede quedarse en el sitio o rodar a un lado.
- Si no lo hace, rebota (si iba rápido) o queda tumbado 30 ticks. Desde el suelo puede levantarse, rodar o atacar al levantarse.

### Defensa
- **Parada:** Defensa en el suelo. Está activa del tick 1 al 6 y dura 24 en total. Si recibe un golpe cuerpo a cuerpo en ese margen, lo anula, el atacante queda paralizado 40 ticks y quien paró es invulnerable 10 ticks. Si para un proyectil, lo devuelve y pasa a ser suyo. Si no para nada, queda expuesto hasta el final.
- **Esquivas en el suelo:** rodar a un lado (invulnerable del tick 4 al 14, 20 en total) y esquivar en el sitio (abajo).
- **Esquiva aérea:** una por vuelo, en cualquier dirección, con un desplazamiento fijo. Invulnerable del tick 3 al 15, y 10 ticks sin poder actuar al terminar.
- **Esquivas seguidas:** cada esquiva en menos de 2 segundos desde la anterior pierde 3 ticks de invulnerabilidad, con un mínimo de 4.
- **Sin escudo y sin agarre universal.** Sin escudo, el agarre pierde su función, y el juego premia atacar y leer al rival. Los personajes cuya ficha lo justifique tienen un agarre como especial.

### Medidor
- Tres segmentos de 100 puntos.
- **Se gana:** 1 punto por cada 1 % de daño hecho, 0,6 por cada 1 % recibido y 30 por cada parada.
- **Al recibir un golpe** se recuperan el salto en el aire, el salto en pared y la esquiva aérea, como en Rivals.
- **Se conserva** al perder una vida.
- **Usos:**
  - 1 segmento: especial potenciado.
  - 1 segmento: cancelar la recuperación de un golpe que ha impactado.
  - 3 segmentos: definitiva. Congela la partida 20 ticks para mostrarla. Quien la lanza es invulnerable durante la preparación.

### Eliminaciones, reaparición y fin de partida
- **Eliminación** al cruzar los límites del escenario.
- **Crédito:** la eliminación cuenta para el último que golpeó en los 6 segundos anteriores. Sin golpe reciente, es una caída propia.
- **Reaparición:** en una plataforma sobre el centro. Invulnerable 2 segundos o hasta que actúe. Puede esperar hasta 3 segundos antes de bajar.
- **Por vidas:** 3 por defecto. Gana el último jugador o equipo con vidas.
- **Por tiempo:** puntos = eliminaciones menos las veces que te eliminan.
- **Empates:** si los últimos pierden su última vida en el mismo tick, o hay empate a puntos, hay muerte súbita a 1 vida empezando al 150 %.

### Equipos
- 2 contra 2 o 2 contra 1 contra 1.
- **Fuego amigo** desactivado por defecto. Los golpes y proyectiles atraviesan a los compañeros.
- Un equipo pierde cuando todos sus miembros se quedan sin vidas. No se pueden prestar vidas.

### Mecánicas propias de los personajes
Cada personaje tiene una mecánica distintiva que sale de su ficha. El motor ofrece tres herramientas comunes para construirlas:
- **Marcas:** efectos sobre un rival (por ejemplo, una saeta clavada que cambia otro golpe).
- **Construcciones:** objetos que el personaje coloca, con dueño, vida, duración y un máximo a la vez.
- **Reacciones con el escenario:** las partes del escenario tienen etiquetas (madera, carne, metal, agua, fuego...) y cada kit puede definir qué hace con ellas.

**Reglas:**
- Toda mecánica se ve en pantalla.
- Se puede contrarrestar (se destruye, se esquiva o tiene un límite).
- Ningún escenario puede dar una ventaja exclusiva a un personaje.

## Escenarios

### Duel
- Plataforma principal de tamaño medio, con paredes laterales para saltar.
- Entre 0 y 2 plataformas pequeñas, simétricas.
- Límites moderados.
- Sin peligros ni partes móviles.
- Pensado para 2 jugadores, aunque admite 4.

### Brawl
- Suelo ancho o partido, con 3 a 5 plataformas en dos o tres alturas.
- Límites amplios para que haya persecuciones.
- Partes interactivas (que se rompen, se mueven o reaccionan a las mecánicas) avisadas al menos 2 segundos antes.
- Los peligros se pueden desactivar al crear la partida, y existe una versión neutral de cada escenario.
- Puede ser asimétrico.

### Formato
Cada escenario es un archivo de datos: plataformas (sólidas o atravesables, fijas o móviles), paredes de salto, límites, cuatro puntos de aparición, plataforma de reaparición, partes interactivas con sus etiquetas y capas de fondo.

### Lista
| Escenario | Modalidad | Idea |
|---|---|---|
| La Taberna del Gigante | Brawl | Suelo y mesas como plataformas, Gareth detrás de la barra |
| Claro de la Espesura | Duel | Una plataforma principal, sin distracciones |
| El castillo y la balista | Brawl | Murallas y la atalaya con la balista que hirió al dragón |
| El vientre de la bestia | Brawl | Paredes de carne y corazones que laten |
| Laboratorio de Dexter | Brawl | El tanque de Viktor y la consola |
| Hipódromo | Brawl | Gradas y público |

Los dos primeros son los de la primera versión.

## Personajes

### Cómo se diseña un kit
1. Leo su ficha completa, su bio, su ficha de combate si existe y lo que la cronología cuenta de él.
2. Escribo una propuesta: mecánica propia, especiales, definitiva, peso y estilo de pelea. Cada elemento cita de dónde sale.
3. Tú la apruebas o la corriges.
4. Animación y efectos.
5. Pruebas y balance.

### Atributos de cada personaje
Peso, velocidades, saltos (número, altura, salto corto), gravedad, caída rápida, tamaño de su cuerpo para golpes, y la tabla de golpes.

### Primera tanda
Son candidatos, no kits. Los kits se escriben siguiendo el proceso de arriba.

| Personaje | Side | Lo que dice su ficha |
|---|---|---|
| Sigismund | B | Paladín humano, antiguo discípulo de Ocevat |
| Hooey Magoo | B | Bárbaro slimefolk que viste ropas de mago sin saber magia |
| Cassius Coldgrave | B | Explorador, vaquero charlatán. Tiene saetas modificadas por Dexter |
| Laia | B | Pícaro cambiante criado entre ladrones |
| Enzo | A | Monje humano, cazarrecompensas |
| Hornet | A | Exploradora semielfa |
| Orina | A | Paladín goblin, usado como proyectil contra el dragón |
| Sir Buffolet | A | Bardo aarakocra, el peor bufón de la corona |

Más adelante: Ryn, Eledar, Edge, Mattei, Torvrena, Darian, Ulis, el Coronel Tobi y Adam Kovacs. Dexter sería el jefe del Arcade.

### Propuestas de kit (pendientes de tu aprobación)

Cada elemento dice de dónde sale. Lo marcado **sin fuente** no está en la ficha ni en la crónica: necesito que decidas tú. No se empieza la fase 3 hasta que apruebes o corrijas estas dos propuestas.

**Fuentes consultadas:** `data/personajes.js`, `data/razas.js` (Slimefolk), `data/cronologia-b.js`, las cartas de Triunfos (`js/cartas-datos.js`) y `data/stats.js`. La ficha de jugador de Hooey en Supabase no se pudo leer (el conector no respondía); conviene revisarla antes de cerrar su kit.

#### Sigismund

- **Peso y ritmo:** pesado y lento, salto bajo. *Fuente: bio, «jamás se lo ve sin la armadura pesada que carga incluso para dormir».*
- **Mecánica propia, Armadura pesada:** cada golpe que recibe hace 1 % menos (mínimo 1) y los golpes de menos de 4 % no lo interrumpen. *Fuente: carta de Triunfos, «Duro: recibe 1 menos de daño», y la armadura de la bio.*
- **Estilo:** golpes directos y sin fintas. *Fuente: bio, «bastante recto para su propio bien».*
- **Especial neutral, Balista:** monta y dispara un virote pesado. Es lento de preparar y hace más daño a los rivales en el aire. *Fuente: crónica, la balista de la atalaya, y la carta, «inflige 2 de daño (4 si vuela)».*
- **Especial abajo, Imposición de manos:** se concentra un segundo y se quita 8 %, una vez por vida. *Fuente: clase Paladín de su ficha.*
- **Especial lateral, Castigo:** el siguiente golpe que acierte hace daño radiante extra. *Fuente: clase Paladín.*
- **Especial arriba (recuperación):** **sin fuente.**
- **Definitiva, La atalaya:** la balista dispara un virote que cruza el escenario. *Fuente: crónica, el disparo que hirió al dragón por primera vez.*
- **Arma:** **sin fuente.** La ficha no dice qué arma usa.

#### Hooey Magoo

- **Peso y cuerpo:** peso medio, cuerpo elástico. *Fuente: raza, «piel translúcida y algo elástica».*
- **Mecánica propia, Furia:** al recibir daño se llena una barra de furia. Llena, sus golpes hacen más daño y resiste el retroceso unos segundos. *Fuente: clase Bárbaro de su ficha.*
- **Esquivas, Charco:** al rodar y al esquivar se deshace en una masa baja que pasa por debajo de los proyectiles. *Fuente: raza, «el cuerpo entero se relaja en una masa amorfa capaz de colarse por espacios».*
- **Especial neutral, Tragar:** se traga un proyectil cercano y lo escupe después contra quien quiera. *Fuente: raza, conserva lo que consume.*
- **Especial lateral, Hechizo de mentira:** hace los gestos de un conjuro, no pasa nada y remata con un manotazo. *Fuente: bio, «viste ropas de mago sin saber una sola palabra de magia».*
- **Especial arriba (recuperación):** se estira hacia arriba. *Fuente: raza, cuerpo elástico.*
- **Golpe fuerte adelante, Pulso:** el golpe de fuerza de las apuestas. *Fuente: crónica, «se dedicó a hacer fuerza frente a quien quisiera apostar».*
- **Detalles de animación:** gestos de perro en espera y en la victoria. *Fuente: bio, «más de uno lo confunda con un perro».*
- **Definitiva:** Furia total, la furia llena al instante y un golpe enorme. *Fuente: clase Bárbaro.* La alternativa ligada a Hubert Magnolia y a lo que el Último Apunte cree que lleva dentro toca lore sensible. **No la uso sin tu permiso.**
- **Especial abajo:** **sin fuente.**


Para las fases 1 a 3, Sigismund y Hooey. Son los dos extremos de peso y velocidad.

## Arte

El nivel mínimo es el de Estocatta. Cada personaje necesita:
- **Silueta propia,** reconocible en negro. Hay esqueletos distintos según el cuerpo (humano, pequeño, aviar, slime).
- **Poses dibujadas para cada golpe,** con anticipación, estela y recuperación. Solo se comparte la base de caminar y correr, y se ajusta a cada uno.
- **Efectos propios:** forma y color de sus impactos, estelas y especiales, y efectos de golpe según la fuerza.
- **Retratos:** busto en pixel art para la selección y uno grande para la pantalla de enfrentamiento.
- **Paletas:** al menos 4, para distinguir a cuatro jugadores con el mismo personaje.
- **Iluminación:** mapas de normales generados desde el esqueleto, para que las luces del escenario y de los efectos los alumbren.

Escenarios con varias capas de fondo animadas. Efectos de pantalla: sacudida, destello, onda de choque, viñeta en las definitivas y cámara lenta en la última eliminación.

Se mantiene el estilo del sitio: superficies planas, sin degradados dorados ni brillos de adorno.

## Técnica

### Por qué Phaser 4
Un dibujo ambicioso pide WebGL: partículas, luces con mapas de normales, filtros (resplandor, onda de choque, viñeta, color) y muchos sprites a la vez. Phaser 4.2 trae todo eso. Canvas 2D obligaría a hacerlo a mano y en la CPU.

El problema de rendimiento de La Fractura vino de la configuración, no de Phaser: dibujaba a la resolución completa de la pantalla, con MSAA y a más de 60 fps. Aquí se dibuja a la resolución nativa del pixel art y se amplía, así que cada efecto se calcula sobre 230.000 píxeles en lugar de dos millones.

### Cómo se monta
- **Resolución interna de 640×360,** con `pixelArt: true`. Se amplía a escala entera cuando cabe: ×3 en 1920×1080 y ×2 en 1280×720.
- **Arte procedural horneado:** al cargar, el esqueleto de cada personaje dibuja todas sus poses en un canvas, igual que Estocatta, y se convierten en hojas de sprites y mapas de normales de Phaser. En partida, Phaser solo mueve sprites.
- **Simulación separada:** TypeScript puro, sin Phaser ni navegador. Phaser lee el estado de cada tick y lo dibuja. Las pruebas corren en Node.
- **Rendimiento:** tope de 60 fps, unos 20 en menús quietos, bucle dormido fuera de pantalla, medición de milisegundos por fotograma y una opción de «efectos bajos».
- **Dónde:** `app/` (Vite, TypeScript, Phaser 4.2.1 ya instalado), con su propia página. Se publica compilando `app/dist`.
- **Sonido:** efectos sintetizados. La música, si se usa, pasa por AudioCache (ver `docs/ancho-de-banda.md`).
- **Supabase:** solo estadísticas y récords, sin sondeos frecuentes.
- **Online (fase 8):** la simulación determinista permite rollback. Se elegirá entre servidor (como Estocatta) o conexión directa con WebRTC.

### Carpetas
`app/src/brawl/`:
- `sim/`: reglas (`partida.ts`), física (`fisica.ts`), valores (`cfg.ts`), tipos y aritmética determinista.
- `datos/`: maniquíes de prueba y escenarios de prueba. Los personajes de verdad irán en `datos/personajes/`.
- `render/`: la escena de Phaser (`pelea.ts`) y la letra de píxeles.
- `entrada/`: teclado y mandos.
- `ia/`: la CPU básica de prueba.
- `main.ts`: menú, pausa y resultados.

Se compila aparte, en `app/dist-brawl/`, para no tocar `app/dist`, que compilan otras sesiones.

## Plan por fases

Cada fase termina cuando la pruebas tú y das el visto bueno.

**Fase 1. Movimiento con 4 combatientes.** *(primera versión hecha)*
Simulación base, escenario de prueba y cuatro figuras simples. Caminar, correr, saltos, caída rápida, plataformas, salto en pared, esquivas. Teclado y mandos. Golpes todavía no.
Hecho cuando: moverse se siente ágil y preciso.

**Fase 2. Sistema de combate completo.** *(primera versión hecha, con una CPU básica para probar sin otro jugador)*
Golpes con grupos, choque, retroceso, aturdimiento, pausa de impacto, influencia direccional, tech, parada, medidor, eliminaciones simultáneas, reaparición, equipos, vidas y tiempo. Modo entrenamiento con cajas y datos visibles.
Hecho cuando: cuatro jugadores juegan una partida con figuras simples y el combate se siente bien.

**Fase 3. Arte y primeros personajes.**
Primero tu aprobación de los kits de Sigismund y Hooey. Después el horneado de esqueletos, sus animaciones, retratos, efectos, luces y sonido.
Hecho cuando: los dos están al nivel de Estocatta y se juegan bien.

**Fase 4. Presentación.**
Portada, selección, pantalla de enfrentamiento, HUD, resultados. La Taberna (Brawl) y el Claro de la Espesura (Duel).

**Fase 5. IA y Arcade.**
IA con tres niveles y modo Arcade.

**Fase 6. Roster y escenarios.**
Los ocho de la primera tanda (cada kit aprobado antes), más escenarios y el Torneo.

**Fase 7. El sitio.**
Estadísticas, cosméticos, tarjeta en Minijuegos y en la sala recreativa.

**Fase 8. Online.**
Duel en línea y después 4 jugadores.

## Pendiente
Son decisiones de contenido. Las reglas de combate están todas fijadas arriba.
- Nombre definitivo del juego.
- Kits de cada personaje, uno a uno.
- Diseño visual de cada escenario.
