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
| Controles | Siete botones iguales para todos: Ligero, Medio, Fuerte, Agarre, Bloqueo, Salto y Burla. Los especiales, con movimientos de palanca (9-dic-2026) | Usuario |
| Defensa | Guardia con aguante, bloqueo perfecto (parada), esquivas, agarre e influencia direccional | Usuario (botones) y Claude (detalles) |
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
Siete botones más la dirección. Son los mismos para todos los personajes. Desde el 9-dic-2026 no hay botón de Especial, a petición del usuario (en el mando no cabían más botones y el Fuerte en RB era incómodo): los especiales se hacen con un movimiento de la dirección y un golpe, y el botón que queda libre es la burla.

| Botón | Uso |
|---|---|
| Ligero | Golpe rápido y corto. Abre los combos |
| Medio | Golpe de alcance y velocidad intermedios |
| Fuerte | Golpe lento y potente. De pie y hacia arriba se carga manteniendo el botón (+40 % de daño) |
| Burla | Provoca: una animación de un segundo sin cajas, solo en el suelo y fuera de una cancelación. Torvrena se cruje el cuello |
| Agarre | Agarra a un rival cercano. Con él agarrado, una dirección lo lanza y cada botón hace algo distinto (ver «Con el rival agarrado») |
| Bloqueo | Mantener: guardia. Con dirección: esquiva. En el aire: esquiva aérea |
| Salto | Tocar: salto corto. Mantener: salto completo. En el aire: saltos extra |

**Golpes normales.** Cada botón de golpe tiene versión de pie, agachado (abajo) y en el aire. Además: arriba + Fuerte es un antiaéreo; en el aire, abajo + Fuerte es un golpe hacia abajo; y cualquier botón de golpe mientras se corre da el ataque en carrera. En total, cada personaje tiene 12 golpes normales, 4 especiales, 4 lanzamientos y una definitiva.

**Especiales con movimientos de palanca** (sim/movimientos.ts). Un movimiento de la dirección y, en los 6 ticks siguientes, Ligero o Medio. Las direcciones son relativas a hacia dónde mira; la secuencia cabe en 15 ticks y puede tener otras direcciones entre medias. Cada uno de los cuatro especiales tiene su movimiento:

| Especial | Movimiento | Por qué |
|---|---|---|
| Neutro | ↓↘→ | El cuarto de círculo hacia delante: los que salen hacia delante (el arpón) |
| Lado | ↓↙← | El cuarto de círculo hacia atrás. Sin media vuelta: mira adonde miraba al empezar |
| Arriba | ↓↘→↗ (vale ↓↘↗) | El cuarto de círculo que termina con la palanca arriba: los que suben (la escalada). Hasta el 9-dic-2026 era →↓↘, que al usuario le costaba hacer |
| Abajo | ↓ · ↓ | Dos veces abajo, soltando entre medias (la trampa, en el suelo) |

Si caben dos movimientos (↓↘→↗ también contiene ↓↘→), gana el que terminó más tarde. En el aire salen las versiones aéreas. Mantener abajo y pulsar un golpe sigue siendo el golpe agachado. La CPU usa los especiales directamente.

**Combinaciones con medidor:**
- Movimiento + Fuerte: especial potenciado (1 segmento). Sin medidor sale el especial normal.
- Movimiento + Medio y Fuerte a la vez: definitiva (3 segmentos).
- Ligero + Medio a la vez, durante un golpe que ha acertado o ha sido bloqueado: cancelación (1 segmento).

**Margen para «a la vez»:** 3 ticks. **Búfer de entrada:** 6 ticks. Saltar con «arriba» viene desactivado y se puede activar.

| | Teclado izquierda | Teclado derecha | Mando |
|---|---|---|---|
| Mover | W A S D | Flechas | Stick izquierdo o cruceta |
| Ligero | U | 4 del numérico | X |
| Medio | I | 5 | Y |
| Fuerte | O | 6 | B o stick derecho (Fuerte en esa dirección) |
| Burla | J | 1 | LB (lejos de los golpes) |
| Agarre | K | 2 | RB |
| Bloqueo | L | 3 | LT o RT |
| Salto | Espacio | 0 | A |

Hasta 2 jugadores en un teclado y 4 con mandos (API Gamepad). Las teclas serán configurables en la fase 4.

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
- Si un personaje que sale girando choca con el suelo, una pared o el techo, puede recuperarse pulsando Bloqueo en los 10 ticks antes del choque. En el suelo, puede quedarse en el sitio o rodar a un lado.
- Si no lo hace, rebota (si iba rápido) o queda tumbado 30 ticks. Desde el suelo puede levantarse, rodar o atacar al levantarse.

### Defensa
- **Guardia:** mantener Bloqueo en el suelo. Para los golpes por cualquier lado, como la burbuja de Smash, y no deja moverse. El golpe bloqueado no hace daño ni lanza: empuja un poco y deja al defensor en guardia 4 + daño × 0,5 ticks.
- **Aguante de la guardia:** una barra de 100 que baja con cada golpe bloqueado (el doble de su daño) y 0,2 por tick mientras se mantiene, y se recupera sola al soltar. Si se vacía, la guardia se rompe y el personaje queda aturdido 2 segundos.
- **Bloqueo perfecto (parada):** los 6 primeros ticks de la guardia. Si un golpe cuerpo a cuerpo llega en ese margen, el atacante queda paralizado 40 ticks y quien paró es invulnerable 10 ticks. Si llega un proyectil, lo devuelve y pasa a ser suyo.
- **Esquivas en el suelo:** Bloqueo + lado para rodar (invulnerable del tick 4 al 14, 20 en total) y Bloqueo + abajo para esquivar en el sitio.
- **Esquiva aérea:** Bloqueo en el aire. Una por vuelo, en cualquier dirección, con un desplazamiento fijo. Invulnerable del tick 3 al 15 y 10 ticks sin poder actuar al terminar.
- **Esquivas seguidas:** cada esquiva en menos de 2 segundos desde la anterior pierde 3 ticks de invulnerabilidad (mínimo 4) y recupera 4 ticks más (máximo +12).
- **Espera entre esquivas (8-dic-2026):** tras cualquier esquiva, en el suelo o en el aire, no se puede volver a esquivar hasta 24 ticks después de que termine; mientras tanto, Bloqueo con dirección se cubre. Antes se podían encadenar machacando el botón. Diseño y razones en [combat-design-reference.md](combat-design-reference.md).
- **Agarre:** solo en el suelo y a corta distancia. Sale en el tick 7; si no agarra a nadie, deja 24 ticks expuesto. Gana a la guardia y pierde contra los golpes.
- **Con un rival agarrado:** hasta 45 ticks para elegir. Dirección + cualquier botón de golpe da el lanzamiento adelante, atrás, arriba o abajo. Si no se elige, lo suelta.
- **Correr** (30-nov-2026): dos toques en la misma dirección con menos de 0,4 s entre ellos, o mantener el botón Correr (Q, + del numérico, L3 en el mando) con la dirección.
- **Aéreos** (30-nov-2026; reglas en `app/src/brawl/sim/aereos.ts`): como en Smash y Rivals, la dirección elige el golpe (neutro, adelante, atrás, arriba, abajo); como en Street Fighter y Guilty Gear, el botón elige la fuerza.
  - Ligero: sale antes, pega menos, lanza poco y casi no tiene retraso al aterrizar. El abajo ligero no clava: levanta un poco, para seguir el combo.
  - Medio: el golpe tal como lo define el personaje.
  - Fuerte: tarda más, pega y lanza más, y aterrizar a medias cuesta caro. El abajo fuerte clava.
  - Cada personaje define los cinco de Medio; los de Ligero y Fuerte salen de ellos salvo que el personaje defina los suyos.
  - Cada aéreo es un movimiento propio, distinto de su versión de suelo (pedido del usuario). Varios giran el cuerpo entero (volteretas, giros), cosa que en el suelo no pasa.
  - Torvrena, Ligero: cabezazo (neutro), patada frontal (adelante), revés con el puño (atrás), estocada hacia arriba (arriba), golpe con el pomo hacia abajo (abajo).
  - Torvrena, Medio: barrido girando con la hachuela (neutro), voltereta con tajo (adelante), patada de bota hacia atrás (atrás), voltereta hacia atrás con arco (arriba), pisotón (abajo).
  - Torvrena, Fuerte: doble giro con hachuela y arpón (neutro), hendidura a dos manos en picado (adelante), revés con la hachuela (atrás), hachuela arriba a dos manos (arriba), hachazo en picado que clava (abajo).
- **Especiales en el aire** (30-nov-2026): si el personaje los define, salen en lugar del de suelo; el de arriba es la recuperación y es el mismo en el suelo y en el aire.
  - Torvrena: arpón en picado (neutro, el arpón con cadena sale en diagonal hacia abajo), estudiar desde arriba (lado, señala a la presa con la hachuela y casi se queda suspendida), trampa lanzada (abajo, la tira con las dos manos, cae y se arma donde aterriza).
- **Controles configurables:** en el menú, «Controles»: se pulsa la casilla de una acción y luego la tecla o el botón del mando. Se guardan en el navegador.
- **Con el rival agarrado** (pedido del usuario, 30-nov-2026; reglas en `app/src/brawl/sim/agarres.ts`):
  - Una dirección pulsada lo lanza hacia allí (adelante, atrás, arriba, abajo).
  - Ligero: golpe corto de 3 % que lo deja cerca y aturdido, para seguir el combo.
  - Medio: 7 % y lo aleja.
  - Fuerte: lento, 10 %, con poco lanzamiento base y mucho escalado: sirve para rematar con porcentaje alto.
  - Ligero y Medio a la vez: el agarre especial, propio de cada personaje. Torvrena le clava un arpón con cadena y lo aparta (sin arpones, lo estudia).
  - Bloqueo: pasa por detrás de él y lo deja de espaldas y aturdido 22 ticks; ella se recupera en 9.
  - Agarre otra vez: lo suelta sin daño.
- **Escapar del agarre:** el agarrado que pulsa Agarre en sus 8 primeros ticks rompe el agarre y los dos retroceden.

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
| La atalaya de la balista | Brawl | La atalaya de Kigan con la balista que hirió al dragón. Antes «El castillo y la balista»; fusionados el 25-dic-2026. En 3D (`docs/brawl/direccion-visual.md`) |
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
6. Su lista de movimientos en `app/src/brawl/datos/lista-movimientos.ts` (`LISTAS[id]`): se ve en la pausa y desde la tarjeta de cada jugador en la selección. Sin ella, solo sale la parte común.

### Atributos de cada personaje
Peso, velocidades, saltos (número, altura, salto corto), gravedad, caída rápida, tamaño de su cuerpo para golpes, y la tabla de golpes.

### Primera tanda
Son candidatos, no kits. Los kits se escriben siguiendo el proceso de arriba.

| Personaje | Side | Lo que dice su ficha |
|---|---|---|
| Hooey Magoo | B | Bárbaro slimefolk que viste ropas de mago sin saber magia |
| Cassius Coldgrave | B | Explorador, vaquero charlatán. Tiene saetas modificadas por Dexter |
| Laia | B | Pícaro cambiante criado entre ladrones |
| Enzo | A | Monje humano, cazarrecompensas |
| Hornet | A | Exploradora semielfa |
| Orina | A | Paladín goblin, usado como proyectil contra el dragón |
| Sir Buffolet | A | Bardo aarakocra, el peor bufón de la corona |

Más adelante: Ryn, Eledar, Edge, Mattei, Torvrena, Darian, Ulis, el Coronel Tobi y Adam Kovacs. Dexter sería el jefe del Arcade.

### Propuestas de kit (pendientes de tu aprobación)

Cada elemento dice de dónde sale. Lo marcado **sin fuente** no está en la ficha ni en la crónica y necesita tu decisión. No se empieza el arte de un personaje hasta que apruebes su kit.

**Fuentes:** la ficha de jugador en Supabase (rasgos, conjuros y ataques), `data/personajes.js`, `data/razas.js`, `data/stats.js` (ficha de combate de Torvrena), `data/cronologia-b.js` y las cartas de Triunfos. Sigismund queda fuera del juego por decisión tuya. De Cassius se ignoran las saetas modificadas por Dexter, que fueron cosa de una vez.

#### Torvrena: la de las trampas («set up») · aprobado

Prepara el terreno y castiga a quien cae en él. Es táctica y paciente.

- **Peso:** medio-alto. *Fuente: bio, «grande, cubierta de cicatrices».*
- **Mecánica propia, Arpones y trampas:** lleva 3 arpones y 2 trampas. Un arpón que acierta deja al rival **enganchado** por una cadena y no puede alejarse más allá de su largo. Los arpones vuelven a ella al soltar la cadena o al recogerlos del suelo. *Fuente: ficha de combate, «Tres arpones encadenados», «Dos trampas de mandíbula».*
- **Especial neutral, Arpón encadenado:** lanza un arpón. Si engancha, repetir el movimiento (↓↘→ + golpe) tira de la cadena y acerca al rival 10 pies. A un rival en el aire lo baja. *Fuente: ficha de combate, el arpón engancha, arrastra 10 pies y hace descender a los voladores.*
- **Especial abajo, Trampa de mandíbula:** deja una trampa en el suelo. Quien la pisa queda atrapado un momento y recibe daño. Se ve, así que se puede esquivar o romper. *Fuente: ficha de combate y carta de Triunfos.*
- **Especial lado, Estudiar a la presa:** una pausa breve mirando a un rival. El siguiente golpe que le dé cuenta como contragolpe (más aturdimiento). *Fuente: ficha de combate, revela un punto débil y el siguiente ataque tiene ventaja.*
- **Especial arriba, Escalada:** lanza un arpón hacia arriba o a una pared y tira de sí misma. *Fuente: equipo, «Abrigo y equipo de escalada» y «Cuerda reforzada de 50 pies».*
- **Golpes normales:** con la hachuela de carnicero. Hacen más daño a rivales atrapados, enganchados o tumbados. *Fuente: ficha de combate, «Hachuela de carnicero», +1d6 contra criaturas agarradas, restringidas o derribadas.*
- **Agarre, Presa contra el suelo:** el lanzamiento abajo deja al rival tumbado. Contra un rival enganchado, el agarre llega más lejos. *Fuente: ficha de combate, «Presa contra el suelo».*
- **Pasiva, Rematar a la bestia:** más daño contra rivales de 100 % o más. *Fuente: ficha de combate, +1d4 contra criaturas a la mitad de sus PV o menos.*
- **Pasiva, Aguantar el impacto:** dos veces por vida, un golpe recibido mientras ataca no la interrumpe y le hace menos daño. *Fuente: ficha de combate, reacción de 2 usos que reduce el daño.*
- **Definitiva, Cacería:** lanza los tres arpones a la vez, arrastra a los enganchados y remata con la hachuela. *Fuente: los tres arpones de su equipo.*

#### Cassius Coldgrave: el pistolero que no quiere pelear · aprobado (9-dic-2026)

Aprobado con los movimientos propios por personaje y la burla con efecto. Las cifras se ajustan probando.

**Quién es.** Un pistolero de ballesta, chulo y charlatán, que por dentro está muerto de miedo. Con la ballesta en la mano es temible: tiene muy buena puntería y sus virotes hacen buen daño. Sin ella es un desastre: no tiene fuerza (Fuerza 10 en su ficha), pega como quien no ha peleado nunca y cualquier golpe lo manda lejos. Todo su kit gira en torno a una pregunta: ¿le dejas tiempo para apuntar? Lo que haga más daño se paga con tiempo quieto y vulnerable, y si lo presionan de cerca, le tiembla el pulso.

**Inspiración.** Happy Chaos (Guilty Gear Strive), como pediste, en el manejo del arma:
- la postura de tiro, en la que no puede cubrirse;
- la mira que tarda en asentarse sobre el rival;
- el cargador que solo se rellena recargando a mano;
- una barra de concentración que se gasta apuntando;
- la maldición que marca al rival;
- un señuelo que recibe un golpe por él.

Lo propio de Cassius es el miedo: la barra no es «concentración» sino **coraje**, y se le va más deprisa cuanto más cerca tiene al rival.

De Mega Man viene el **disparo cargado**: mantener el botón carga el virote y soltarlo lo dispara, más fuerte cuanto más haya cargado.

**Fuentes:**
- **la ficha:** Destreza 24, Sabiduría 22, Fuerza 10, ballesta 1d10+1d8 perforante, 25 virotes, Marca del cazador, Golpe del céfiro, Zancada, Asesino de colosos, Defensa ante ataques múltiples y estilo Arquería;
- **la crónica:** cobarde y codicioso, charlatán con carisma, jefe de Billy, Voss y Victor, la vez que volvió a por Torvrena;
- **la carta de Triunfos:** «Cobarde: no puede bloquear», y el vínculo de su banda, «Billy tapa»;
- **tus dibujos y los retratos del elenco:** el normal, con la sonrisa enorme; el de elegirlo, con un ojo asomando y sudando;
- **lo que pidió el jugador de Cassius (9-dic-2026):** cargar el disparo para que pegue más, como en Mega Man, y un ataque en el que se tropieza y cae hacia delante sobre el rival, con un movimiento de abajo y al lado.

**Peso y movimiento**
- **Ligero y frágil:** sale volando con poco (retroceso ×1,15; Torvrena tiene ×0,9). *Fuente: ficha (Fuerza 10) y lo que me dijiste, «cómicamente débil».*
- **Rápido andando y corriendo**, el más rápido de los que hay. *Fuente: conjuro Zancada (Longstrider).*
- **Guardia de cobarde:** aguante 70 (Torvrena, 110). Se le rompe enseguida. *Fuente: carta de Triunfos, «Cobarde: no puede bloquear». Todos bloquean, como pediste, así que se traduce en una guardia peor.*

**La ballesta: postura, munición y coraje** (su mecánica propia)
- **Desenfundar** (↓↙← + golpe: la mano baja y va atrás, a la funda de la cadera). Saca la ballesta de mano y apunta. Aparece una **mira** sobre el rival más cercano, que tarda en asentarse (unos 40 ticks). Mientras no está asentada, los virotes se desvían un poco; asentada, van rectos a donde está.
  - **Dentro de la postura** puede andar (despacio), pero **no puede cubrirse**. Ligero recarga, Medio dispara de frente (mantenido, carga), Fuerte dispara en diagonal hacia arriba (también se carga) y Bloqueo enfunda (unos 8 ticks, y entonces ya se cubre). *Botones cambiados por el usuario el 10-dic-2026; antes Ligero disparaba, Medio recargaba y Fuerte apuntaba con calma.* Saltar o recibir un golpe le hace perder la postura.
  - *Fuente: la ballesta de su ficha y tu dibujo (la sostiene con el brazo estirado, como una pistola). La forma, de At the Ready de Happy Chaos.*
- **Disparar** (Medio en postura): un virote rápido de frente (con una pequeña ayuda de puntería, ±12°), 6 %. Gasta un virote y algo de coraje. *Fuente: ataque de ballesta, 1d10+1d8.*
- **Disparo cargado** (Medio o Fuerte mantenidos en postura): como el cañón de Mega Man. Mientras mantiene el botón, tensa la cuerda y la punta del virote se ilumina más y más. Al soltar, dispara. Puede andar despacio mientras carga.
  - **Tres niveles:** sin cargar, 6 %; medio cargado (unos 30 ticks), 9 % y algo más rápido; cargado del todo (unos 70 ticks), 14 %, atraviesa al primer rival y lo empuja lejos.
  - **Cuesta:** un solo virote, pero cargar gasta coraje sin parar, y si le pegan mientras carga, pierde la carga.
  - *Fuente: lo que pidió el jugador de Cassius.*
- **Disparo alto** (Fuerte en postura): el virote sale en diagonal hacia arriba (40°), contra los que saltan o están en una plataforma. Se carga igual. Sustituye a «apuntar con calma» (cambio del usuario, 10-dic-2026). La mira se sigue asentando sola en la postura y al instante contra el marcado.
- **Cargador de 5 virotes.** No se recarga solo. Con el cargador vacío, la ballesta hace clic.
- **Recargar** (Ligero en postura, o ↓·↓ + golpe fuera de ella): un virote cada medio segundo hasta llenar el cargador, o hasta que haga otra cosa (ver «Recarga» más abajo). Durante la recarga recibe más retroceso (es un contragolpe), así que recargar delante del rival se castiga. *Fuente: los 25 virotes de su ficha (cinco cargadores). La forma, del Reload de Happy Chaos.*
- **Coraje** (rediseñado el 11-dic-2026). Es una reserva de valor, no concentración ni una transformación: Cassius sigue siendo un cobarde. Empieza lleno (1000) y la ballesta lo gasta. Recuperarlo exige una decisión o una oportunidad. La estructura viene de la concentración de Happy Chaos: se gasta usando el arma y se recarga con una acción arriesgada. Cifras en `sim/kits.ts` (`CORAJE`).
  - **Lo gasta:**
    - estar en la postura, 1 por fotograma, que sube a 3 con el rival a menos de 70 px;
    - cargar, 2 más por fotograma;
    - cada disparo, 70;
    - desenfundar, 40;
    - cada golpe que recibe, 100 (el miedo).
    
    Un disparo cargado del todo sale por unos 210 más la postura. La definitiva no gasta coraje.
  - **Lo recupera:**
    - **presumir** (la burla): +300, a cambio de un segundo quieto y vulnerable;
    - **acertar un virote**: +50;
    - **marcar a un rival**: +80;
    - **descansar con la ballesta enfundada**: +2 por fotograma, solo si no le han pegado en los últimos 2 s y el rival está a más de 150 px. Retirarse a recomponerse es una decisión, y la presión del rival se la impide.
  - **Cuatro estados**, que se ven en el cuerpo y en el color de la barra (amarillo, naranja, rojo y gris):
    - **alto (600 o más):** chulo, se planta y apunta firme;
    - **medio (300-599):** nervioso. La mira se asienta más despacio (+2 por fotograma en lugar de +3) y le tiembla el pulso. En reposo mira atrás de reojo y suda;
    - **bajo (1-299):** encogido y temblando. La mira tarda mucho (+1) y no puede pasar del nivel 1 de carga: le tiembla demasiado el pulso. En la postura se echa atrás;
    - **agotado (0):** se le escurre la ballesta y no puede desenfundar hasta recuperar un tercio (333). Se agarra el sombrero y tiembla.
    
    Con el rival a menos de 50 px se le ve un nivel peor.
  - **Las decisiones del ciclo:**
    - **Disparar o no.** Cada disparo y cada fotograma apuntando cuestan, y cargar del todo cuesta mucho más.
    - **Recargar.** Vuelve a dejarlo quieto y vulnerable.
    - **Cuándo enfundar para recomponerse,** si el rival le deja.
    - **Cuándo arriesgarse a presumir.**
    
    Sin gestionarlo, a los 15-20 segundos de presión se queda sin coraje. Si dispara bien (acierta y marca), se sostiene.
  - *Fuente: lo que me dijiste, «confiado, pero en secreto un cobarde». El nombre lo elegiste tú, y el diseño, el 11-dic-2026.*
- **Recarga** (11-dic-2026): un virote cada medio segundo (30 fotogramas, el primero a los 38), no el cargador entero de golpe. Cualquier acción la corta (disparar, enfundar, saltar, agarrar, presumir) y se queda con los que ya metió. Mientras recarga sigue en la postura, gastando coraje, y recibe más retroceso (×1,3). La decisión es cuántos virotes meter antes de volver a disparar.

**Especiales** (cada uno con su movimiento: ver «Movimientos por personaje» abajo)
- **Tropezón** (Fuerte corriendo; hasta el 27-dic-2026 era ↓↘→ + golpe): echa a correr hacia el rival, se le engancha la bota y cae de bruces encima de él, con todo el cuerpo. Es lo más fuerte que hace sin la ballesta (8 %, y lo tumba), porque no es un golpe: es todo Cassius cayéndole encima.
  - **Cuesta:** acaba tirado en el suelo, boca abajo. Si falla o se lo bloquean, tarda en levantarse y está vendido.
  - Con Medio cae más lejos y con Ligero más cerca.
  - *Fuente: lo que pidió el jugador de Cassius.*
- **Marca del cazador** (←→ + golpe, atrás y adelante, como quien echa el brazo atrás para lanzar): lanza la marca como una bola en arco. Si da, el rival queda marcado unos 5 segundos o hasta que a Cassius le peguen (pierde la marca).
  - **Contra el marcado:** la mira se asienta enseguida y los virotes hacen un 30 % más.
  - *Fuente: conjuro Marca del cazador. La forma, de Curse de Happy Chaos.*
- **Golpe del céfiro** (←↙↓↘→, media luna hacia delante, + golpe): un desplazamiento rapidísimo que atraviesa al rival sin que lo golpeen. El siguiente virote hace más daño.
  - Es su forma de salir cuando lo arrinconan, y la de reposicionarse. Al terminar queda unos ticks vendido, de espaldas al rival si lo cruzó.
  - *Fuente: conjuro Zephyr Strike de su ficha. La forma, de Roll de Happy Chaos.*
- **«¡Cúbreme!»** (↓·↓ + golpe con la ballesta fuera; fuera de la postura, ↓·↓ es recargar). Uno de sus antiguos matones aparece un momento delante de él, se come un golpe y se va, mientras Cassius retrocede.
  - **Sale uno de los tres al azar:** Billy, Voss o Victor. Es solo aspecto: los tres hacen exactamente lo mismo.
  - **Cuesta medio segmento de medidor:** a la banda hay que pagarle.
  - *Fuente: la crónica (los tres trabajaban para él), el vínculo de su banda en Triunfos, «Billy tapa», y tu decisión de que salgan los tres. La forma, de Scapegoat de Happy Chaos (que, además, es una cabra, como Billy).*
- **Zancada** (↓↙←↖ + golpe): su recuperación. Un salto enorme **hacia atrás** y hacia arriba, una vez por vuelo, y luego queda indefenso. El movimiento termina con la palanca hacia atrás y arriba: huir es lo suyo. *Fuente: conjuro Zancada (Longstrider) y su cobardía.*
- **En el aire:**
  - **Disparo al vuelo** (↓↙← + golpe): un solo virote en diagonal hacia abajo, sin postura. Gasta virote y coraje.
  - **Marca del cazador aérea** (←→ + golpe).

**Golpes normales: los de alguien que no sabe pelear**
Todos son cortos, flojos y torpes, con poco daño (2-8 %) y recuperaciones largas. La gracia está en la animación: cierra los ojos, aparta la cara, se tropieza. *Fuente: Fuerza 10 en su ficha y lo que me dijiste, «sus golpes físicos deben sentirse poco profesionales y débiles».*
- **Ligero, bofetada:** con la mano abierta y apartando la cara.
- **Medio, patadita:** una patada a la espinilla que casi le hace perder el equilibrio.
- **Fuerte, culatazo:** el único golpe que de verdad empuja, con la culata de la ballesta. Lento y se pasa de largo; si falla, tropieza.
- **Abajo:**
  - Ligero: un pisotón.
  - Medio: **patada de tierra**, que levanta tierra a la cara del rival y lo deja cegado un instante (no ve la mira de Cassius ni dónde está).
  - Fuerte: un barrido que lo deja sentado.
  - *Fuente de la patada de tierra: lo que me dijiste, «pelea sucio, patea tierra al huir».*
- **Hacia arriba:**
  - Ligero: un manotazo al aire.
  - Medio: sombrerazo, golpeando con el sombrero.
  - Batazo: un disparo de la ballesta hacia arriba sin postura, que gasta un virote. Es su único antiaéreo de verdad, y si no tiene virotes, hace clic.
- **Al correr** (27-dic-2026, el usuario: un golpe a la carrera por botón): Ligero, un empujón con los dos brazos y los ojos cerrados, que se queda corto; Medio, el **resbalón**: se tira en plancha con la bota por delante, barre a ras de suelo (levanta un poco) y acaba sentado, castigable si falla; Fuerte, el **tropezón** (ver arriba).
- **Aéreos:** pataleo, patadas torpes y un pisotón con las dos botas. El de abajo fuerte es un culatazo en picado.
- **Agarre y lanzamientos:** agarra mal y lanza poco (no tiene fuerza). Su lanzamiento hacia atrás es un empujón y salir corriendo.
- **Agarre especial** (Ligero + Medio con el rival agarrado): **le dispara a quemarropa**. El único lanzamiento que hace daño de verdad. Gasta un virote.

**Pasivas**
- **Asesino de colosos:** sus virotes hacen un poco más (+1) a quien ya tiene más del 50 %. *Fuente: rasgo de su ficha, +1d8 contra criaturas heridas.*
- **Defensa ante ataques múltiples:** dentro de un mismo combo, cada golpe del mismo rival le hace menos daño que el anterior. Frágil, pero escurridizo. *Fuente: rasgo de su ficha.*
- No entra Enemigo predilecto (draconianos, mutantes y no muertos): en el juego no hay esos rivales.

**Burla: presumir.** Hace girar la ballesta en el dedo y sopla la punta, como un pistolero. Dura un segundo largo y es vulnerable, pero **le devuelve coraje**: hacerse el valiente le calma los nervios.
- Es la única burla con efecto, y se paga como el Focus de Happy Chaos: mucho tiempo quieto delante del rival.
- *Fuente: carismático y charlatán, de la crónica.*

**Definitiva, «Sin Perdón»** (3 segmentos). Deja de temblar, se le ve el ojo por primera vez y vacía el cargador entero sobre el rival marcado, esté donde esté.
- **Si no hay rival marcado,** dispara al más cercano.
- **Al terminar,** sopla la ballesta y vuelve a sudar.
- **Si no tiene virotes,** no sale: al menos uno tiene que haber.
- *Fuente: la crónica, la única vez que, en vez de huir, volvió a por Torvrena. La forma, de Deus Ex Machina de Happy Chaos (busca al rival en toda la pantalla).*

**Animación y personalidad**
- **Reposo de dos caras:**
  - **Lejos del rival y con coraje:** chulo. Mastica el puro, enseña la sonrisa enorme y gira la ballesta.
  - **Rival cerca o coraje bajo:** el retrato de elegirlo. Le asoma un ojo bajo el ala del sombrero, suda y sonríe a la fuerza.
  - El jugador ve el miedo de Cassius sin mirar la barra.
- **Nunca se le ven los ojos,** salvo con miedo (uno) y en la definitiva.
- **Golpes y reacciones exagerados:** grita, se le vuela el sombrero, rueda por el suelo. Lo que en Torvrena es peso, en Cassius es aspaviento.
- **Entrada:** llega silbando con el sombrero calado y se toca el ala, saludando.
- **Victoria:** presume y le cuenta a nadie lo bien que lo hizo, y sopla la ballesta.
- **Derrota:** se hace el muerto, y luego mira de reojo para ver si funcionó.

**Cómo se le gana (para que no sea un tirador imbatible)**
- **De cerca, en postura,** no se puede cubrir y no tiene golpes que asusten. Encima, el coraje se le va el doble de rápido.
- **Recargar, cargar el disparo y presumir** son momentos largos. Quien le pegue mientras carga, le quita la carga.
- **El tropezón** lo deja tirado en el suelo si falla. Quien los lea, castiga.
- **La mira tarda en asentarse:** los primeros virotes se desvían. Esquivar o moverse sin parar le hace gastar munición y coraje.
- **Con la guardia débil y saliendo volando con poco,** una buena entrada le cuesta caro.
- **Sus salidas** (céfiro, «¡Cúbreme!» y Zancada) tienen coste o recuperación, y son castigables si se leen.

**Movimientos por personaje (cambio de sistema que propongo).** Hoy cada movimiento corresponde a una dirección fija, igual para todos: ↓↘→ es el neutro, ↓↙← el de lado, etc.
- **Para Cassius** propongo que cada kit diga qué movimiento saca cada especial y que pueda tener más de cuatro: tiene siete. Así cada movimiento puede contar lo que hace (el especial de cada uno, arriba):
  - ↓↙← es echar mano a la funda;
  - ↓↘→ queda libre (el tropezón pasó a Fuerte corriendo el 27-dic-2026);
  - ←→ es echar el brazo atrás y lanzar;
  - la media luna hacia delante (←↙↓↘→) es cruzar al rival;
  - ↓·↓ es recargar o llamar a la banda;
  - ↓↙←↖ es huir hacia atrás y arriba.
  - Cuando un movimiento contiene a otro (↓↘→ está dentro de la media luna), gana el más largo que se haya completado. Así ya funciona con Torvrena.
  - ←→ tiene la ventana corta (unos 10 ticks entre atrás y adelante), para que retroceder y luego avanzar andando con un golpe no saque la marca sin querer.
- **Torvrena** seguiría igual.

#### Hooey Magoo: pegador pesado y luchador de agarre · aprobado (24-dic-2026)

Lo planteaste como «heavy hitter» con agarres, que disfruta golpear con su martillo de guerra.

- **Peso y aguante:** pesado y muy resistente. *Fuente: ficha, Fuerza 21 y Constitución 26.*
- **Arma:** martillo de guerra a dos manos para los golpes Medio y Fuerte. *Fuente: ataque «martillazo dos manos» de su ficha.*
- **Ligero, «Pum te pego»:** el golpe rápido sin martillo. *Fuente: ataque de su ficha con ese nombre.*
- **Golpe fuerte, Ataque temerario:** pega más fuerte y no se interrumpe con golpes débiles, pero mientras lo hace recibe más retroceso. *Fuente: ataque «Ataque temerario» de su ficha.*
- **Mecánica propia, Furia y Magia salvaje:** al recibir daño se llena la barra de furia. En furia sus golpes hacen más daño, resiste el retroceso y sale un efecto de Magia salvaje al azar, de los ocho de su ficha:
  1. Estalla energía necrótica a su alrededor y gana aguante.
  2. Se teletransporta una vez por turno de furia.
  3. Aparece un espíritu que explota junto a un rival.
  4. El martillo se vuelve arrojadizo y vuelve a su mano.
  5. Quien lo golpea recibe daño.
  6. Unas luces lo protegen a él y a sus compañeros cercanos.
  7. Crecen flores y enredaderas que frenan a los rivales cerca.
  8. Un rayo de luz le sale del pecho.

  El azar sale del generador con semilla de la partida, así que es justo y repetible. *Fuente: rasgos Furia y Magia salvaje (camino de la Magia salvaje) de su ficha.*
- **Agarres fuertes:** su agarre llega más lejos y sus lanzamientos hacen más daño que los del resto. El lanzamiento abajo es un martillazo contra el suelo. *Fuente: Fuerza 21 y el martillo.*
- **Especial neutral, Tragar (agarre especial):** se traga a un rival cercano, lo tiene dentro un momento haciéndole daño y lo escupe en la dirección que elija. También traga proyectiles. *Fuente: raza, el slimefolk conserva lo que consume.*
- **Especial lado, Hechizo de mentira:** hace los gestos de un conjuro, no pasa nada y remata con un martillazo. *Fuente: bio, «viste ropas de mago sin saber una sola palabra de magia».*
- **Especial arriba:** se estira hacia arriba y agarra a quien toque. *Fuente: raza, cuerpo elástico.*
- **Especial abajo:** entrar en furia gastando medidor si la barra no está llena. *Fuente: Furia, acción adicional en la ficha.*
- **Golpe fuerte adelante, Pulso:** el golpe de las apuestas de fuerza. *Fuente: crónica, «se dedicó a hacer fuerza frente a quien quisiera apostar».*
- **Cuerpo de slime:** los golpes cortantes y perforantes (filos, flechas, arpones) le hacen menos daño. El agua y el calor le hacen más. *Fuente: ficha, inmune a daño punzante y cortante, vulnerable al agua y a las altas temperaturas.* Para eso los golpes llevarán tipo de daño.
- **Esquivas, Charco:** al rodar y al esquivar se deshace en una masa baja que pasa por debajo de los proyectiles. *Fuente: raza, «una masa amorfa capaz de colarse por espacios».*
- **Detalles de animación:** gestos de perro en espera y en la victoria. *Fuente: bio, «más de uno lo confunda con un perro».*
- **Definitiva, Furia total:** entra en furia al instante con la barra llena y el doble de duración, salta y cae con el martillo sobre el suelo (la onda de choque lanza a todos los que pisan esa plataforma), y la tirada de Magia salvaje sale reforzada mientras dure la furia. *Fuente: Furia y Magia salvaje.* Lo de Hubert Magnolia queda fuera por decisión tuya.

**Puesta al día del 24-dic-2026.** La propuesta de arriba es anterior a los especiales con movimientos de palanca, a la burla con efecto y a lo aprendido con Cassius. Esto la adapta y deja las decisiones que faltan:

- **Movimientos propios** (se leen según hacia dónde mira al empezar, como los de Cassius; + Ligero o Medio, + Fuerte potenciado, + Medio y Fuerte la definitiva):
  - **Tragar:** ↓↘→. Es el especial que más usará, así que lleva el movimiento más cómodo.
  - **Hechizo de mentira:** ←↙↓↘→, la media luna. El gesto amplio de conjurar que no conjura nada.
  - **Estirarse hacia arriba:** ↓↑. Acaba con la palanca hacia arriba, que te resulta cómodo, y no es el «puño del dragón».
  - **Entrar en furia:** ↓·↓, como la recarga de Cassius.
- **Potenciados con Fuerte (gastan medidor):**
  - Tragar potenciado escupe al rival más lejos y le hace más daño.
  - Hechizo de mentira potenciado sí sale: una tirada de Magia salvaje.
  - Estirarse potenciado llega más alto y lanza a quien agarra.
  - Furia potenciada no existe, porque ya gasta medidor.
- **Ritmo lento:** sus ligeros y medios llevan el ×1,35 de los demás. Sus fuertes, con el martillo, son lentos de por sí.
- **Golpes con tipo de daño:** es un cambio del motor. Hasta ahora ningún golpe lo lleva. Habría que marcar como perforantes los virotes de Cassius y los arpones de Torvrena, y como cortantes los filos. No hay golpes de agua ni de calor en el elenco actual, así que su debilidad no saldría hasta que llegue alguien que los use.

**Tus decisiones (24-dic-2026):**
1. **Resistencia:** los golpes cortantes y perforantes le hacen un 25 % menos de daño, con el retroceso normal. La ficha dice inmune; en la pelea es una resistencia leve, para que Cassius y Torvrena puedan seguir con él.
2. **Burla:** se rasca detrás de la oreja con el pie o se sacude como un perro mojado. No tiene efecto.
3. **Magia salvaje:** los ocho efectos desde el principio.
4. **Animación de referencia:** el martillazo Fuerte.

#### Eledar: el que juega con las cartas que le tocan · aprobado (24-dic-2026)

En el juego desde el 25-dic-2026, con su repertorio entero (docs/brawl/eledar-animacion.md, §4), pendiente de evaluación.

Un tirador de cartas que se prepara la mano. No sabe qué le va a salir, pero cada carta pega distinto según su palo, y decidir cuándo gastarla o cambiarla es su juego. Es la versión del Side B, la que sigue viva. En el Side A murió en Brurland de un arponazo.

**Fuentes:**
- **Su ficha (Supabase):** Cartomante de nivel 7 con Afinidad de Bastos.
  - Carisma 22, Destreza 16, Constitución 16, Fuerza 12; 1,82 m y esbelto.
  - El rasgo Afortunado y la Ascendencia feérica.
  - Sus conjuros, ordenados por palo y por carta.
  - Las notas de la Carta roja y la Carta azul.
  - Su historia: aprendió con su abuela y le guía «La Estrella».
- **La clase y la subclase de la biblioteca:** la Tirada, el Mulligan, el Zorro de los destinos y el Fuego fatuo.
- **`data/personajes.js`** y la crónica.
- **Su carta de Triunfos:** lee el mazo y elige la mejor de tres.

**Aspecto** (el retrato de su ficha, en color, y los del elenco, en línea):
- pelo castaño con un mechón caído sobre la frente, orejas de elfo, piel pálida y ojos gris azulados;
- sonrisa ancha;
- camisa blanca y un abrigo azul marino con estrellas blancas y capucha, forrado en gris lavanda;
- alto y delgado;
- cartas flotando a su alrededor (el retrato de elegirlo).

- **Peso:** medio-ligero. *Fuente: ficha, esbelto, 1,82 m y 78 kg; Constitución 16.*
- **Mecánica propia, La tirada.**
  - Lleva en la mano cinco cartas de los Arcanos Menores, sacadas al azar de su mazo con la semilla de la partida, así que es justo y repetible. En el marcador se ven las cinco, y la de arriba, destacada.
  - Los especiales gastan la carta de arriba. El especial decide la forma del golpe y el **palo** de la carta decide su efecto.
  - Las **figuras** (Sota, Caballo, Reina y Rey) pegan más y amplían el efecto.
  - Cada carta gastada vuelve a la mano a los 4 segundos. Con la mano vacía, el especial sale con una carta en blanco que no hace nada.
  - *Fuente: la clase, «roba cartas hasta formar su tirada y cada carta sirve para lanzar un conjuro»; cinco cartas a nivel 7 (tabla de la clase).*
- **Los cuatro palos,** sacados de los conjuros de su ficha de cada palo:
  - **Bastos (fuego):** el rival arde un momento (poco daño en el tiempo). Además aparece el **zorro espectral** a su lado (ver abajo). *Fuente: Bola de fuego, Manos ardientes, Muralla de fuego; Zorro de los destinos.*
  - **Copas (agua y hielo):** frena al rival; la figura lo deja clavado un instante. *Fuente: Rayo de escarcha, Pico de hielo, Marea.*
  - **Oros (vida y muerte):** le baja a Eledar la mitad del daño que hace. *Fuente: Toque vampírico, Transferencia de vida.*
  - **Espadas (rayo y trueno):** empuja más lejos; la figura atraviesa a todos los que pilla en línea. *Fuente: Thunderwave («empujada 10 pies»), Relámpago (línea de 100 pies).*
- **Especial neutral, Lanzar carta** (↓↘→): lanza la carta de arriba recta y rápida, con el efecto de su palo. *Fuente: la Carta azul de sus notas («ataque asegurado a 60 pies») y Golpe certero.*
- **Especial lado, Carta roja** (←↙↓↘→, media luna hacia delante): lanza la carta en arco. Al caer al suelo, a media distancia, estalla un momento después y golpea en un círculo. Sirve para preparar el terreno. *Fuente: la Carta roja de sus notas («selecciona un punto a 18 metros, radio 9 pies, daño de fuerza»).*
  - **Con el zorro a su lado, en su lugar, Fuego fatuo:** el zorro corre hacia el rival y estalla en llamas. Hace más daño cuantas más cartas de bastos tenga en la mano. *Fuente: subclase, nivel 6.*
- **Especial arriba, Paso brumoso** (↓↑): desaparece en una niebla plateada y reaparece más arriba y adelante. Es su recuperación. Con una carta de espadas, suena un trueno donde estaba y golpea a quien hubiera allí. *Fuente: Paso brumoso, Paso del trueno.*
- **Los trucos, con Medio** (decisión del usuario, 25-dic-2026: «es muy fan del rayo de escarcha, la fogata y cosas así»): con Ligero los especiales usan las cartas; con Medio no gastan carta y sacan sus trucos.
  - **Rayo de escarcha** (↓↘→ + Medio): un rayo de hielo recto a la altura del pecho que frena al rival. *Fuente: Rayo de escarcha, truco de su ficha.*
  - **Crear fogata** (←↙↓↘→ + Medio): prende una hoguera en el suelo, delante, que quema a quien la pisa durante dos segundos. Solo fuego, sin leña. *Fuente: Crear fogata, truco de su ficha.*
- **Especial abajo, Mulligan** (↓·↓): baraja y rehace la mano entera al momento, a cambio de quedarse quieto casi un segundo. *Fuente: la clase, nivel 2, «cambia cartas de la tirada que no le sirven por otras nuevas».*
- **Zorro de los destinos (pasiva):** al gastar una carta de bastos aparece un zorro espectral a su lado. El siguiente golpe que reciba hace menos daño y el zorro desaparece. Solo puede haber uno. *Fuente: subclase, nivel 1.*
- **La burla, Afortunado:** se pasa la carta de arriba entre los dedos y la manda al fondo del mazo, para que suba la siguiente. Tres veces por vida. Es la burla con efecto, como la de Cassius: un segundo quieto y vulnerable para elegir carta. *Fuente: ficha, Afortunado, 3 puntos de suerte; su carta de Triunfos, que mira las de arriba y elige.*
- **Golpes normales:** pelea con cartas entre los dedos, con el filo, sin armas.
  - Ligero: un corte rápido con una carta.
  - Medio: un abanico de cartas en arco.
  - Fuerte: una carta cargada de luz, que se mantiene para cargarla y sale como una estocada. *Fuente: armas sencillas y Golpe certero, «el ataque inflige daño radiante adicional».*
  - Los filos de carta son cortantes: a Hooey le hacen un 25 % menos.
- **Agarre especial, Toque vampírico:** le lee la mano al agarrado y le chupa la vida. Le hace daño y a Eledar le baja el porcentaje. *Fuente: Toque vampírico (Sota de oros).*
- **Definitiva, La Estrella:**
  - Saca un Arcano Mayor, La Estrella.
  - La pantalla se vuelve un cielo estrellado y una estrella cae sobre cada rival a la vista.
  - Al terminar, rehace la mano con cinco figuras.
  
  *Fuente: su historia, «Eledar es guiado por La Estrella para vengar a su abuela»; Gran cartomancia de la clase («roba una carta de los Arcanos Mayores»).*
- **Con Hooey:** por fin hay golpes de fuego y de agua (Bastos y Copas), que a Hooey le hacen más daño por su cuerpo de slime.
- **Lo que no uso:**
  - La ballesta de mano y la daga de su inventario: la ballesta es lo de Cassius.
  - La Ascendencia feérica: en el juego no hay sueño ni encantamientos.
  - Su mazo se llama Darian, por Darian. No lo uso, salvo que quieras que se vea en algún sitio.

**Tus decisiones (24-dic-2026):**
1. **Palos:** el especial decide la forma y el palo de la carta, el efecto. Una animación por especial, con el color y el efecto de cada palo.
2. **Afortunado:** es la burla. Tres veces por vida manda la carta de arriba al fondo del mazo.
3. **Definitiva:** La Estrella, aunque la Gran cartomancia sea de un nivel que todavía no tiene.
4. **Animación de referencia:** Lanzar carta.

## Arte

El nivel mínimo es el de Estocatta. Cada personaje necesita:
- **Silueta propia,** reconocible en negro. Hay esqueletos distintos según el cuerpo (humano, pequeño, aviar, slime).
- **Poses dibujadas para cada golpe,** con anticipación, estela y recuperación. Solo se comparte la base de caminar y correr, y se ajusta a cada uno.
- **Efectos propios:** forma y color de sus impactos, estelas y especiales, y efectos de golpe según la fuerza.
- **Retratos:** busto en pixel art para la selección y uno grande para la pantalla de enfrentamiento.
- **Paletas:** al menos 4, para distinguir a cuatro jugadores con el mismo personaje.
- **Iluminación:** mapas de normales generados desde el esqueleto, para que las luces del escenario y de los efectos los alumbren.

### Editor de arte (herramienta local, 30-nov-2026)

El usuario pidió poder tocar el arte sin pedirlo: pintar píxeles, mover huesos, capas y animaciones. No va en la página: es una herramienta aparte que vive solo en su carpeta (fuera de git).

- **Abrirlo:** doble clic en `tools/brawl-editor.cmd`. Arranca un servidor local (puerto 5190) y abre el editor en el navegador. Ese servidor también sirve el juego en modo desarrollo («Abrir el juego»).
- **Formato:** `app/src/brawl/arte/esqueleto.ts`. Un personaje son huesos (jerarquía), piezas de píxeles pegadas a un hueso con su capa, paletas (la normal y las de cada jugador) y animaciones por fotogramas clave (giro y desplazamiento de cada hueso, piezas ocultas y giro del cuerpo entero).
- **Montaje:** pincel, borrador, cuentagotas y relleno sobre la pieza elegida; mover y girar huesos de la pose de reposo; crear y borrar huesos y piezas; ordenar capas; cambiar el tamaño y el pivote de una pieza; editar la paleta.
- **Animación:** elegir la animación (cada estado y cada golpe por su nombre interno), línea de tiempo, girar huesos arrastrando y moverlos con Mayúsculas (crea o cambia la clave del fotograma), copiar y pegar claves, piezas visibles por clave, giro del cuerpo, papel cebolla, reproducir a 60 fotogramas por segundo.
- **Guardar en el proyecto** escribe `app/src/brawl/arte/datos/<personaje>.json`. Si ese archivo existe, el juego lo usa en lugar del arte por código (`arte/indice.ts`); hay que recompilar dist-brawl para que llegue a la página.
- **Torvrena** se genera desde el arte por código (pose de montaje + todas sus animaciones muestreadas). La cola sale quieta: su vaivén se hace con claves. Lo que se pierde al pasar a piezas rígidas: la falda ya no se deforma con las piernas, las extremidades no se estiran, y no están la bocanada de humo, el crujido ni la brasa avivada.

### Filosofía de animación (decisión del usuario, 1-dic-2026)

Brawl no prioriza la facilidad de producción ni la reutilización de animaciones. Prioriza la calidad y la identidad de cada personaje, y el tiempo de producción no se optimiza. Es mejor tener pocos personajes extraordinariamente animados que muchos mediocres.

- **Poses únicas:** cada personaje tiene poses diseñadas para su anatomía, personalidad, tamaño, arma, ropa y estilo de combate. No hay plantillas de poses que se adapten a otros cuerpos.
- **Cuerpo completo:** cabeza, torso, cadera, piernas, brazos, cola, pelo, ropa y accesorios reaccionan al movimiento cuando corresponde.
- **Exageración y personalidad:** siluetas expresivas, anticipaciones claras, impactos contundentes, deformación y seguimiento. No hace falta una anatomía rígida ni un movimiento realista.
- **Trabajo individual:** cada personaje puede necesitar sus propias soluciones técnicas, poses y deformaciones. La tecnología puede ser compartida; la animación, no. Ningún personaje está obligado a parecerse a otro por culpa del sistema. Torvrena transmite mucho peso; otro personaje puede moverse ligero y atacar casi al instante.
- **El sistema sirve al arte:** esqueletos, herramientas procedurales e interpolación son apoyo. Sus límites no deciden cómo se ve una animación. Si hace falta cambiar la arquitectura, se cambia.
- **Regla:** ningún personaje está terminado hasta que sus animaciones tengan tanta personalidad como su diseño visual.

Orden de trabajo actual: solo Torvrena, empezando por el ataque fuerte como animación de referencia.
1. Las cuatro poses, como ilustraciones independientes, hasta que se aprueben.
2. Los fotogramas intermedios.
3. Temporización, aceleración, anticipación, impacto, seguimiento y recuperación.
4. Detalles secundarios.
5. Revisión a la resolución real del juego.

No se generaliza el sistema ni se avanza con el resto del repertorio hasta entonces. La prueba vive en `app/src/brawl-visor/concepto.ts` (página local `concepto-brawl.html`).

**Estándar y revisión.** Hay tres documentos en `docs/brawl/`:
- [estándar artístico](brawl/estandar-artistico.md), con las cuatro poses de referencia;
- [control de calidad](brawl/control-de-calidad.md), una lista obligatoria antes de presentar nada;
- [soluciones visuales](brawl/soluciones-visuales.md), las técnicas para manos, ropa, capas y perspectivas.

### Sistema de cuerpo (1-dic-2026)

El usuario pidió animación de cuerpo completo para todos los personajes, no una pose base con un brazo que se estira. Las condiciones que puso:
- El esqueleto ayuda a construir la pose, pero no limita la silueta.
- Las cuatro fases de un golpe son una referencia, no una plantilla.
- Los avisos señalan problemas, no imponen nada.
- Manda la aprobación visual: primero la hoja de poses y después la animación completa.
- El sistema no puede depender de un solo cuerpo.
- Se podrá retocar a mano una pose.

Cómo está hecho (`app/src/brawl/cuerpo/`):
- **Común:** tipos, resolución de poses y animaciones, avisos y piezas de dibujo.
  - Cada personaje tiene su esqueleto (huesos y cadenas de dos huesos), su pose de reposo, sus límites para los avisos y su piel (el dibujo).
  - Una **pose** da, para cada hueso, el ángulo absoluto, el largo, el grosor, la torsión y el desplazamiento de su nacimiento. También da los brazos y las piernas por punta o por dirección y alcance, el giro en profundidad de cada zona (pecho, cadera, cabeza), una escala de toda la silueta desde los pies, valores propios de la piel y el orden de dibujo.
  - Una **animación** es una lista de poses clave. Cada clave hereda lo que no cambia de la anterior, se sostiene («corte») o se interpola («suave», «lineal», «entrada», «salida»), y puede ir a dos o a tres fotogramas (`cada`). Las notas («anticipación», «impacto»...) son solo etiquetas.
- **Avisos** (`cuerpo/avisos.ts`): codos y rodillas plegados del todo, rodillas al revés, cuello o cintura muy girados, pies o arma bajo el suelo, deformaciones fuertes y posible rigidez. Esto último salta si el tronco, la cadera, la cabeza y la raíz casi no cambian entre poses clave. Nada de esto bloquea.
- **Retoques a mano:** cada clave tiene un campo `retoque` previsto para un dibujo encima. Aún no se carga.
- **Torvrena** es el primer caso (`cuerpo/personajes/torvrena/`). Su piel conserva el aspecto del arte anterior, pero cada pieza va pegada a su hueso.
  - Al girar hacia el perfil, la línea de los hombros se acorta. Antes, el hombro de la hachuela se iba aún más adelante, y eso empujaba el brazo contra el pecho.
  - La estela del tajo es un arco alrededor del hombro.
  - Hecho por ahora: el ligero, pendiente de aprobación.
- **El juego aún no lo usa.** Cada golpe pasa al juego cuando se aprueba en el visor.

**Visor** (herramienta local, fuera de git): doble clic en `tools/brawl-visor.cmd` (puerto 5192).
- Muestra la animación ampliada y la reproduce a velocidad real, ½, ¼ u ⅛.
- Avanza y retrocede fotograma a fotograma o de clave en clave.
- Tiene hoja de poses clave, piel de cebolla, esqueleto, cajas de golpe y del cuerpo, avisos y comparación con el arte anterior en el mismo fotograma.
- «Guardar PNG» deja la hoja y todos los fotogramas en `app/visor-capturas/`.

Informe por consola: `node tests/brawl-cuerpo.ts [personaje] [animación]`.

### Cambios de juego del 8-dic-2026 (pedidos al probar a Torvrena)
- **Bordes:** al caer pegada a la esquina de una plataforma maciza con pared, se cuelga mirándola.
  - Recupera saltos y especial arriba, y es invulnerable 30 ticks.
  - Arriba, hacia la plataforma o un golpe: sube en 18 ticks, invulnerable.
  - Salto: salta desde el borde.
  - Abajo o alejarse: se suelta, y no puede volver a agarrarse en 30 ticks.
  - Se cae sola a los 180 ticks. Un borde solo admite a uno.
- **Especial arriba:** una vez por vuelo. Se recupera al tocar suelo, al agarrarse a un borde o al recibir un golpe. Antes se encadenaba sin fin.
- **Salto en pared:** también empujando hacia la pared (antes solo sin dirección o alejándose).
- **Correr y atacar:** Ligero embiste; Medio y Fuerte sacan sus golpes de siempre.
- **Golpes hacia arriba de suelo:** Ligero, estocada corta; Medio, arco por encima de la cabeza. El Fuerte hacia arriba (antiaéreo) es un batazo con una caja delante y otra encima, que lanza hacia arriba.
- **Pruebas:** `app/tests/brawl-bordes.test.ts`.

### Pantalla de selección (8-dic-2026)
- Imita la selección de Smash: arriba, la rejilla del elenco con los retratos normales; abajo, una tarjeta por jugador.
- Al elegir un personaje, su retrato pasa a la versión «pick», en la rejilla y en la tarjeta, hasta que empieza la partida.
- Retratos del usuario: originales en `assets/rosterimagenes` (1024 px, sin subir a git); copias a 384 px en `app/src/brawl/elenco`.
- Elenco y cuáles son jugables en `app/src/brawl/elenco.ts`. Hoy son Torvrena, Cassius, Darian, Eledar, Hooey, Laia y Ryn, más los dos maniquíes. Se juega con Torvrena, Cassius, Hooey (desde el 24-dic-2026), Darian (desde el 25-dic-2026) y los maniquíes; los demás salen con «Pronto» y no dejan empezar.

### Ritmo de ligeros y medios, y zancadas (10-dic-2026)

El usuario vio que los ligeros y los medios iban demasiado rápido para leerse, y que el paso al andar parecía apurado para lo que avanzan.
- **Ritmo:** los ligeros y medios de suelo y aire de Torvrena y Cassius duran un 35 % más (`datos/ritmo.ts`, `conRitmo`). Se escalan por igual:
  - la anticipación;
  - los fotogramas activos;
  - los impulsos;
  - las ventanas de cancelación;
  - la recuperación.
  
  El daño y el retroceso no cambian. El dibujo lee el mismo factor (`tiempoDibujo`), así que cada pose se sostiene más y sigue cayendo sobre su caja.
- **Zancadas:**
  - Torvrena pasa de un ciclo de andar de 52 a 64 px.
  - Cassius da zancadas largas y desgarbadas (ciclo de 64 px), y su cadera baja al abrir las piernas.
  - En los dos, el pie apoyado no patina.
  - Si aun así se ve apurado, lo siguiente sería bajar la velocidad de andar, que ya es jugabilidad.
- **Cassius, 11-dic-2026:** al usuario le seguían pareciendo rápidas sus piernas.
  - Anda a 1,4 px por fotograma en lugar de 1,9: más zancada ya no le cabía.
  - Al correr da zancadas más largas, con más tiempo en el aire (unos 26 fotogramas por ciclo frente a 18), sin cambiar su velocidad de carrera.

### Auditoría de la ayuda de puntería del disparo de frente (11-dic-2026)

El disparo de frente lleva una ayuda vertical de ±12°: corrige el ángulo hacia el rival hasta 12° (`sim/kits.ts`). Diagnóstico con `node tests/diag-ayuda-cassius.ts` (y `--sin-ayuda`), con la mira asentada y el maniquí ligero a varias distancias y alturas.

| Rival | Distancia 60 px | 120 px | 200 px | 300 px |
|---|---|---|---|---|
| agachado | falla / falla | **acierta** / falla | **acierta** / falla | **acierta** / falla |
| de pie | acierta / acierta | acierta / acierta | acierta / acierta | acierta / acierta |
| en el aire a 20 px | acierta / acierta | acierta / acierta | acierta / acierta | acierta / acierta |
| a 40 px | acierta / acierta | acierta / acierta | acierta / acierta | acierta / acierta |
| a 60 px | falla / falla | **acierta** / falla | **acierta** / falla | **acierta** / falla |
| a 90 px | falla / falla | falla / falla | falla / falla | **acierta** / falla |

(Con ayuda / sin ayuda.)

**Conclusión: tal como está, a media y larga distancia es autoapuntado.**
- Como es un ángulo, a 300 px corrige unos 60 px de altura: acierta a quien está en el aire a 90 px (un salto entero).
- Acierta a quien se agacha, que sin ayuda pasa por debajo del virote. Agacharse debería ser una forma legítima de esquivarlo.

**Recomendación (no aplicada):** cambiar el ángulo por una corrección de altura fija, de unos 8 px como mucho, sea cual sea la distancia. Así resuelve lo que se quería, que no pase por encima de un rival bajo de pie, sin seguir a quien salta ni a quien se agacha. La alternativa es quitarla del todo. Según lo que muestran las pruebas, el maniquí de pie y en el aire hasta 40 px recibe el virote igual sin ayuda.

### Ritmo lento de ligeros y medios: cómo se aplicó y qué cambia (11-dic-2026)

**Cómo se aplica.** `datos/ritmo.ts`, `conRitmo`, multiplica ×1,35 todos los tiempos del golpe y redondea:
- el total;
- el principio y el final de cada caja;
- los impulsos;
- las ventanas de cancelación;
- el tick del proyectil y el del lanzamiento.

**Qué no toca:**
- el daño, el retroceso y las medidas de las cajas;
- la espera al aterrizar a medias (`aterrizaje`);
- la recuperación extra al fallar (+5);
- los fuertes y los especiales.

**Golpes afectados:** ligero, medio y sus variantes hacia abajo y hacia arriba; los aéreos de Medio y de Ligero.

Ficha completa con `node tests/diag-ritmo.ts` (arranque = primer fotograma activo):

| Golpe | Torvrena arranque | Torvrena total | Cassius arranque | Cassius total |
|---|---|---|---|---|
| ligero | 4 → 5 | 15 → 20 | 6 → 8 | 17 → 23 |
| medio | 7 → 9 | 24 → 32 | 8 → 11 | 24 → 32 |
| ligero abajo | 4 → 5 | 13 → 18 | 5 → 7 | 16 → 22 |
| medio abajo | 7 → 9 | 22 → 30 | 9 → 12 | 28 → 38 |
| aéreo neutro (Medio) | 6 → 8 | 28 → 38 | 6 → 8 | 28 → 38 |
| aéreo abajo (Medio) | 10 → 14 | 34 → 46 | 10 → 14 | 32 → 43 |
| aéreos de Ligero | 3-5 → 4-7 | 20-24 → 27-32 | 4-5 → 5-7 | 20-22 → 27-30 |

**Consecuencias:**
- **Castigos.** La recuperación tras lo activo crece entre 3 y 7 fotogramas: los ligeros y medios fallados se castigan más fácil. Los maniquíes no se ralentizaron, así que un Ligero suyo (arranca a los 3) gana con más margen a los de Torvrena y Cassius.
- **Relación con los fuertes.** Los fuertes no cambian: el Medio de Torvrena (32) queda más cerca de su Fuerte (44), y la diferencia de riesgo entre los dos se reduce.
- **Cadenas.** Las ventanas de cancelación se escalan igual, así que las cadenas siguen encajando: las pruebas de cancelaciones pasan sin cambios. En fotogramas absolutos, enlazar es algo más lento.
- **Aéreos, el problema real.** Un salto corto dura en el aire unos 25 fotogramas. Antes los aéreos de Ligero (20-24) cabían enteros en un salto corto; ahora (27-32) no, y casi siempre aterrizan a medias y sufren la espera de aterrizaje. Los de Medio (35-46) ya no caben ni en un salto normal bajo.

**Recomendación (no aplicada):** dejar los aéreos con un factor menor, por ejemplo ×1,15, o sin ralentizar, y mantener ×1,35 solo en los de suelo, que es donde el usuario veía que no se leían. Es una decisión de jugabilidad.

#### Laia: el ladrón cambiante · aprobado (24-dic-2026)

El kit entero, con sus fuentes y tus decisiones, está en [docs/brawl/laia-kit.md](brawl/laia-kit.md); la animación, en [docs/brawl/laia-animacion.md](brawl/laia-animacion.md).

- **Quién es:** Laia Kieff, cambiante, pícaro Inquisitivo de nivel 7. Ligero y el más rápido del elenco. Más ladrón que espadachín: pelea con la daga empuñada al revés y lleva el estoque envainado en la cadera.
- **Mecánica propia, Ataque furtivo:** +50 % de daño por la espalda, contra un rival ocupado o leído, con un aliado pegado al rival y al salir del escondite.
- **Especiales:**
  - honda (↓↘→, 4 piedras);
  - Leer las intenciones (↓↙←, contraataque por la espalda);
  - Estocada al cielo (↓↘→↗);
  - Esconderse (↓·↓).
- **Agarres:**
  - Manos largas (Ligero) roba medidor;
  - Forma ajena (Ligero y Medio) copia el aspecto y los golpes normales del rival.
- **Pasivas:** Esquiva asombrosa y Evasión.
- **Definitiva:** «Por la espalda».
- **Fuerte:** la estocada a fondo; desenvaina al salir. Es su animación de referencia.
- **Sin ballesta:** es de Cassius.

### Referencias de aspecto

- **Hooey Magoo** (`assets/protagonistas/magoo.png`): slime verde con forma de rana o perro sentado, sombrero de mago morado oscuro con cinta morada, capa negra. Lleva un martillo a dos manos (ficha).
- **Cassius Coldgrave** (dibujos que pasaste el 30-nov-2026): vaquero alto y delgado.
  - **Sombrero:** de ala ancha, rojo anaranjado, con cinta granate y una pluma amarilla. **Nunca se le ven los ojos**, la sombra del sombrero los tapa siempre.
  - **Cara:** pelo castaño largo, barba y bigote, piel morena, cigarro en la boca, aro dorado en la oreja. Sonrisa ancha de dientes grandes.
  - **Ropa:** camisa larga color crema, poncho o capa rojo anaranjado con ribete de triángulos amarillos, pantalón ancho rojo anaranjado con un paño verde en la cadera, cinturón marrón con funda, guantes y botas marrones.
  - **Arma:** una ballesta de mano que sostiene con el brazo estirado, como una pistola.
  - **Dibujos del 9-dic-2026:** dispara con el brazo muy estirado y la ballesta horizontal, el poncho ondeando detrás y el humo del cigarro saliendo de lado, la otra mano en la cadera. En el boceto de la cara, los ojos son una franja negra bajo el ala, la sonrisa ocupa media cara y lleva un puro grueso.
- **Billy, Voss y Victor**, la banda de Cassius (referencias del 9-dic-2026; en Brawl solo salen en «¡Cúbreme!»):
  - **Billy** (hombre bestia cabra): cuernos largos curvados hacia atrás con clavos, chaqueta negra de cuero con pinchos y chapas, camiseta amarilla rota, cadena con candado al cuello, pantalón negro roto con tirantes rojos y amarillos, muñequera de pinchos y botas desparejas. Lleva un bate con clavos.
  - **Voss** (humana): capucha y capa verde oscuro, pelo blanco con flequillo recto, antifaz negro, ojos verdes, vestido azul grisáceo con cinturón marrón, guantes y botas altas marrones con hebillas. Sonrisa pícara.
  - **Victor** (hombre bestia murciélago): pelaje verde, orejas enormes rosadas, hocico de cerdo con colmillos, ojos blancos medio cerrados, cigarro. Traje azul, camisa blanca y corbata roja, zapatos negros. Elegante y con cara de aburrido.
- **Torvrena** (dibujos del 30-nov-2026 y su token del tablero): mujer enorme y muy musculosa, ruda y malhumorada, con la mirada a medio cerrar.
  - **Cara:** mandíbula ancha, piel morena, a veces un puro o un cigarro en la boca.
  - **Pelo:** castaño oscuro, largo, con flequillo recto y dos coletas con lazos rosas. Orejas de gato.
  - **Ropa:** de sirvienta. Cofia blanca con volantes y lazos rosas, vestido negro con cuello blanco de volantes, lazo rosa al cuello con un cascabel dorado, corsé con botones, mangas abullonadas y delantal.
  - **Tamaño:** le saca más de una cabeza a Ryn.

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
Primero tu aprobación de los kits (Torvrena la primera). Después el horneado de esqueletos, sus animaciones, retratos, efectos, luces y sonido.
Hecho cuando: los dos están al nivel de Estocatta y se juegan bien.

**Pulido de Torvrena (30-nov-2026, pedido del usuario).** Cassius, Hooey y el resto quedan en pausa hasta que Torvrena esté pulida, fluida y lista.
- Hecho:
  - Nariz sin hocico.
  - Cola de gata que se mece y reacciona al movimiento.
  - Fundido entre poses al cambiar de estado; los fotogramas que pegan se quedan secos.
  - Inercia después de cada golpe.
  - Coletas, falda y cola con muelle que sigue a la velocidad.
  - Estela de la hachuela por detrás del cuerpo.
  - Polvo al correr y al dar la vuelta.
  - La hachuela vuelve colgando y sube al hombro por detrás.
- Hecho después (esqueleto y efectos):
  - Esqueleto mejorado: columna en dos partes que se dobla, giro de hombros, brazos y piernas con volumen y tres tonos, manos con forma (agarre, puño, abierta) y botas que giran con el pie.
  - Ligero, medio y fuerte por poses clave mantenidas (anticipación, estirón, contacto, inercia, recuperación), como en los juegos de pelea de pixel art.
  - Poses nuevas: aplastarse antes de saltar y al aterrizar, estirada al subir, encogida en lo alto, abierta al caer, carrera inclinada con puños, retroceso al recibir y abierta al salir despedida.
  - Efectos en pixel art (`render/efectos-px.ts`): impacto, impacto fuerte, tajo de la hachuela, bloqueo, parada, polvo, trampa, arpón clavado, marca de presa estudiada, aguantar y brillo al recoger.
  - Rebote del golpeado durante la pausa del impacto, con un destello blanco de solo dos fotogramas.
  - Sonido sintetizado (`render/sonido.ts`, sin archivos): golpes según su fuerza, tajo, silbido al soltar cada golpe, guardia, parada, cadena, trampa, arpón, estudiar, pasos, salto, aterrizaje y KO. Se apaga en el menú.
  - El resto de golpes (bajos, antiaéreo, los 15 aéreos, especiales, agarres y lanzamientos) en poses clave: los que no tienen secuencia escrita a mano la sacan de su preparación e impacto con el mismo patrón (`secuenciaAuto` en arte/torvrena.ts). Escalada con secuencia propia.
  - La cadena se tensa cerca de su largo máximo (recta, vibra y brilla) y la escalada dibuja su cuerda.
- Falta:
  - Adaptar el editor al esqueleto nuevo.
  - Repaso de cada golpe uno por uno con el usuario.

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
