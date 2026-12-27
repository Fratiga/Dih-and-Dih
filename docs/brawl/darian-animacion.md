# Darian Veyr: animación

Se trabaja siguiendo la [guía de animación](guia-de-animacion.md), §6. El kit se aprobó con tus decisiones el 25-dic-2026 ([darian-kit.md](darian-kit.md)).

## 1. Quién es y cómo se mueve

Darian es el más grande y el más pesado del elenco. Es grande por estatura y por la armadura, no por músculo: está mal alimentado, y la cota de malla le queda holgada sobre unos hombros huesudos. Es un caballero de unos cincuenta años con un solo brazo: el otro lo perdió contra Harrow. Su cabeza sale de su retrato de la selección y de tus referencias: yelmo redondo con banda y una espiral grabada a cada lado, los ojos cansados en la sombra bajo la banda, la máscara en punta con agujeros y el pelo pálido y desgreñado saliendo por los dos lados hasta los hombros. Lleva el almófar alrededor del cuello, el manto azul oscuro sobre los hombros, la sobrevesta oscura con la cornamenta blanca y la capa. El brazo que le queda es carne viva. Sus venas se meten en la empuñadura de Desgarro, el mandoble de costilla viva con dientes, venas y un ojo. Donde estaba el otro brazo le sale carne del dominio, que se estira en tentáculos.

- **Peso:** el que más tiene. Arranca tarde, frena tarde y no retrocede. Cada golpe empieza en los pies y le mueve el cuerpo entero.
- **Ritmo:** el arma manda. Desgarro pesa y el cuerpo va detrás de ella: preparación larga, caída brutal y un seguimiento en el que la espada lo arrastra.
- **Carácter:** terco y sin prisa. Nunca se le ve la cara, solo los ojos claros por la máscara. Todo lo cuentan el cuerpo y la espada.
- **Lo que está vivo:** Desgarro abre y cierra el ojo, palpita (la hoja se hincha y las venas engordan) y le crecen dientes en el filo. El brazo de carne late con ella: las venas, los bultos y los tendones al descubierto. El muñón se retuerce.
- **Secundario:** la capa (con retraso), el faldón desflecado de la sobrevesta y el pelo pálido que sale del yelmo.
- **Siempre:**
  - el yelmo redondo con la banda y las espirales, la máscara en punta con agujeros y los dos ojos claros;
  - el pelo pálido a los dos lados de la máscara;
  - la cornamenta blanca en el pecho;
  - el brazo rojo de carne viva con las venas metidas en la empuñadura;
  - Desgarro de hueso marfil con su ojo amarillo y las venas rojas.

De tres cuartos de frente, como el resto del elenco: los dos ojos, los hombros anchos, las piernas separadas. La cabeza es una plantilla dibujada a mano píxel a píxel, como la de Ryn; la inclinación solo la mueve un píxel. El brazo de carne es el cercano a la cámara (sale del hombro de atrás) y, cuando sube por encima de la cabeza, pasa por detrás de ella para no taparle la cara.

## 2. Animación de referencia: el tajo Fuerte con Desgarro

Es tu decisión del 25-dic-2026. Fija cuánto pesa Desgarro y cómo se mueve un cuerpo tan grande con un solo brazo. Cuatro poses clave, cada una con su silueta:

| Pose | Silueta | Qué comunica |
|---|---|---|
| Preparación | Alta y estrecha, Desgarro por encima del hombro | Carga el peso atrás; la espada despierta y abre el ojo a medias |
| Carga | Ancha y baja, la espada muy atrás y abajo | Se hunde y gira el pecho; los tentáculos del muñón hacen de contrapeso; la espada palpita |
| Impacto | Diagonal larga, del pie de atrás a la punta | Se vuelca entero; los dientes muerden y salpica sangre |
| Seguimiento | Doblada, la hoja mordiendo el suelo | El peso de Desgarro lo arrastra; la espada se hincha, alimentada |

Se revisan en la página local `concepto-darian.html` (visor de Brawl). Las piezas de dibujo son suyas (`app/src/brawl/arte/darian-piezas.ts`), y la pose y el tajo están en `app/src/brawl/arte/darian-tajo.ts`.

![Las cuatro poses del tajo](referencias/darian-tajo-4-poses.png)

*Preparación, carga, impacto y seguimiento. Arriba a ×4; abajo, a tamaño real del juego y a ×2.*

Correcciones del primer borrador (25-dic-2026), revisado a ×4 y ×8:
- **Desgarro:** fina, parecía una lanza roja. Ahora es ancha como una costilla, con pocas venas para que mande el hueso. El filo va por delante en el tajo (estaba al revés).
- **Muñón:** estirado acababa en una mano y parecía un segundo brazo. Ahora es carne más oscura que se come el hombro, con tentáculos cortos que acaban en punta.
- **Brazo alzado:** en la preparación tapaba media cara. Ahora pasa por detrás de la cabeza.
- **Brazo cruzado:** en el impacto se confundía con el muñón y parecía una bufanda roja. Lleva un filo oscuro alrededor y la mano sale de la silueta.
- **Cornamenta:** el almófar la tapaba. Ha bajado al pecho.

Segunda pasada (25-dic-2026, tras tus notas):
- **Cuerpo:** se veía ancho de músculo. Ahora tiene el torso estrecho, los hombros caídos, piernas y brazo delgados, y la malla le cuelga y sobra bajo el cinturón.
- **Cabeza y pelo:** no se parecía. Rehecha a mano desde su retrato: yelmo redondo con el refuerzo del centro y las espirales, banda ancha, ojos en la sombra, máscara en punta partida por la arista, con agujeros y un arañazo, y el pelo a los dos lados. Se han añadido el almófar en tubo y el manto azul.
- **Brazo:** fibroso, con las fibras marcadas, el hueso del codo asomando, el tendón de la muñeca y una vena gruesa. Un filo oscuro lo separa del cuerpo. La carne le ha crecido sobre la empuñadura y trepa por la base de la hoja.
- **Desgarro:** una costilla curva con contorno propio, el surco del tuétano con poros, una vena de un píxel con nudos que se hinchan al latir, el ojo con párpado de carne y pupila rasgada, y los dientes con encías donde aún no han salido.

Tercera pasada (25-dic-2026, «no me gusta su pelo, el brazo espada igual está meh»):
- **Pelo:** es una plantilla propia dibujada a mano (`tools/darian/pelos-variantes.py`, con vista previa ampliada en `pelo-previa.py`). Sale abierto por debajo de la banda, con mechones separados que acaban en punta a la altura de la barbilla y una punta levantada hacia fuera a cada lado. El brillo va solo arriba, con la sombra de la banda encima. El vuelo solo mueve las puntas.
- **Brazo:** ya no es un tubo rojo. Lleva la hombrera de acero con dos láminas en lugar de la bola azul del manto, dos haces de músculo con una grieta oscura entre ellos, el codo de hueso al aire, el cúbito pelado en una franja clara por fuera del antebrazo y la mano con los nudillos de hueso. En la empuñadura, un rodete de carne cubre la guarda y de él trepan dos tiras por la hoja. Antes las tiras salían por detrás de la mano y tapaban el antebrazo. El pomo es corto para no montarse sobre el antebrazo.
- **Pelo, elección (25-dic-2026):** seguía sin convencerte. Comparaste el actual con cuatro variantes (lacio o desgreñado, beige o plateado) y elegiste el desgreñado más largo, pero menos ancho. Es la variante «estrecho»: baja hasta el almófar y sale poco más que la banda.
- **Pelo plateado:** se pone plateado en dos momentos (tu idea y tu elección, 25-dic-2026). `peloDarian` ya acepta el color plateado.
  - mientras el Injerto del Dominio le cierra las heridas;
  - cuando Demasiado Terco le hace aguantar el golpe que lo mandaría fuera, durante la Barrera.
- **Rodillas:** la pierna de atrás llevaba la rodilla forzada hacia atrás con el pie hacia delante, en las cuatro poses. Ahora `pz` dobla siempre la rodilla hacia donde apunta el pie. Revisarlo en cada pose del repertorio.

## 3. El personaje entero (25-dic-2026)

En el juego desde el 25-dic-2026, índice 7 de `PERSONAJES`, pendiente de evaluación.

**Dónde vive:**
- datos: `app/src/brawl/datos/personajes/darian.ts`;
- kit: `app/src/brawl/sim/kit-darian.ts`, con sus pruebas en `app/tests/brawl-darian.test.ts`;
- dibujo: `arte/darian-repertorio.ts` (todas las poses), `arte/darian-arte.ts` (el enganche con el juego), `arte/darian-tajo.ts` y `arte/darian-piezas.ts`;
- efectos en el mundo y marcador: `render/darian-efectos.ts`;
- lista de movimientos: `datos/lista-movimientos.ts`;
- grabación: guiones `darian-*` en `tools/brawl-grabar.mjs`.

**Cómo se construye una pose.** `D()` en el repertorio recibe la cadera, la inclinación del tronco, la mano, el ángulo de Desgarro y los dos pies. El codo y las rodillas salen solos con los largos de siempre, así las proporciones no cambian entre poses y las rodillas siempre van hacia los dedos.

**Decisiones de dibujo:**
- La mano de carne no suelta nunca a Desgarro. Lo que hay que coger (agarres, el borde, arrancar dientes) lo coge el muñón, que se estira en tentáculos. El kit decía «con la mano de carne» para la burla; es el único cambio, pendiente de tu visto bueno.
- Cuelga de los bordes agarrado con el muñón.
- Tumbado se dibuja de pie y el sprite gira un cuarto: los píxeles no se deforman y la cabeza no se rehace.
- La espada alzada como pose quieta (definitiva, victoria) va al lado de la cabeza y por delante. En mitad de un tajo pasa por detrás de la cabeza para no cruzar la cara.
- Lo vivo sale del juego: los dientes que tiene, el latido doble de la hoja, el parpadeo del ojo y el pelo plateado durante el Injerto y la Barrera.

## 4. Intermedios y vida (26-dic-2026)

**El problema.** En la partida, a Darian le faltaban fotogramas intermedios. Se midió en el juego real, dibujando cada tick de los 17 golpes de cada personaje (`app/src/brawl-visor/medir.ts`, página local). Darian tenía tantas poses por golpe como los demás, pero sus golpes duran más y Desgarro es enorme. Cada pose aguantaba quieta hasta 12 ticks y el salto al dibujo siguiente era el mayor del elenco. Ryn, Cassius y Torvrena no se quedan nunca quietos porque siempre se les mueve algo (pelo, humo, respiración).

| Darian | Antes | Después |
|---|---|---|
| Ticks que dura cada pose | 5,2 | 2,6 |
| Salto medio entre dibujos | 963 px | 726 px |
| Tramo quieto más largo por golpe | 12,7 ticks | 1,6 ticks |
| Ticks en los que algo se mueve | 28 % | 94 % |

**Qué se cambió:**
- **Poses de paso dibujadas.** 34 poses nuevas de cuerpo entero en los huecos largos: los cinco aéreos, el Golpe Cauterizante (arde, aprieta, humea, se endereza), la recuperación del Fuerte (la hoja tira, se endereza), «Sujétalo» (acecha, resopla, alza), el Diente, la burla (gira la hoja, tira fuerte, mira el diente), la definitiva (hunde, arranca, resopla), el agarre fallado y las recuperaciones de suelo.
- **Intermedios según el hueco.** `enSecuencia` pone uno, dos o tres dibujos de paso según lo largo que sea el hueco entre claves, siempre más juntos cerca del destino.
- **Poses que ceden.** En los huecos de 8 fotogramas o más, la pose sostenida va cediendo hasta un 18 % hacia la siguiente, como un peso que no se puede aguantar del todo.
- **Siempre vivo** (`vida()` en el repertorio, también en la entrada, la victoria y la derrota):
  - el muñón se retuerce sin parar;
  - un bulto de carne sube por la vena del brazo y llega a la mano justo antes de cada latido de Desgarro;
  - la capa y el pelo se mecen y, en los golpes, van con retraso según se mueve.

## 5. Revisión: el que menos controla lo que lleva encima (26-dic-2026)

Tras la evaluación del PDF, la regla de movimiento quedó así: **Darian no mueve el cuerpo y después la espada. Mueve el cuerpo alrededor de una espada que pesa demasiado y que está viva.** Los tiempos, las cajas y el equilibrio no cambian: todo es dibujo.

**Problemas encontrados, por prioridad, y lo que se hizo:**
1. **El Golpe Cauterizante se encendía de golpe.** Desgarro solo sabía estar al rojo o no estarlo. Ahora `desgarro()` acepta el calor a medias: el hueso se pone al rojo desde la empuñadura hasta donde llega, con un frente de rojo apagado, naranja detrás y amarillo junto a la mano. El golpe:
   - sale de la guardia con un paso;
   - humea;
   - se calienta tramo a tramo en 9 fotogramas, con el ojo latiendo deprisa;
   - suelta brasas desde el tramo caliente;
   - se hinca con el muñón ayudando a sujetarla y descarga;
   - en el suelo se apaga desde la punta, todavía humeando.
2. **Sin inercia.** Desgarro es un muelle colgado de la mano:
   - al acelerar se queda atrás;
   - al frenar se adelanta;
   - al aterrizar da un latigazo hacia abajo;
   - en los golpes, solo un 30 %, para no separarse de las cajas.

   La capa y el pelo van con retraso en el mundo: al girar se quedan un momento del lado de antes.
3. **El reposo**, en tres capas desfasadas:
   - el cuerpo cambia el peso en una curva lenta y respira hondo;
   - el muñón da un espasmo cada 113 fotogramas aunque el cuerpo esté quieto;
   - la actuación: mira a Desgarro y, una vez de cada tres vueltas, sin avisar, se vuelve de golpe hacia su propia sombra con la espada lista. Viene de su ficha: «lanza un cuchillo contra la sombra de quien le hable».
4. **Transiciones y recuperaciones.** El primer fotograma de cada golpe, de agacharse y de aterrizar sale de la pose de antes. Al acabar un golpe no vuelve a la guardia de una vez: el peso se le va hacia delante y tarda 16 fotogramas en asentarse. El segundo tajo del Ataque múltiple compromete todo el cuerpo y el primero es más ligero.
5. **Salto, aire y caídas:**
   - el impulso se hunde del todo;
   - al subir, la espada se queda colgando por debajo;
   - cayendo, la espada se le va;
   - aterriza en dos tiempos, y en el segundo la punta golpea el suelo y el peso le dobla;
   - la caída rápida empieza con un «se deja caer» y lleva rayas de velocidad.
6. **Andar y correr.** El torso va por detrás de las piernas, el muñón compensa el vaivén de la espada y la punta rasca el suelo en los apoyos. Corriendo, Desgarro rebota detrás.
7. **Especiales y momentos:**
   - en el agarre se echa atrás para compensar al muñón, y sujetando se balancea con los tirones;
   - en Abrir el núcleo le cuesta sacar la espada;
   - en la burla el ojo de la hoja mira el diente;
   - en la entrada, la espada llega antes que él y la levanta con esfuerzo;
   - en la victoria, Desgarro inspecciona el escenario mientras él no se mueve;
   - en la derrota, el muñón sigue retorciéndose por el suelo y la espada intenta levantarse sola cada poco.

## 6. Segunda revisión: cada animación por separado (27-dic-2026)

Cada golpe, reacción y transición se revisó tick a tick con escenas locales (`app/src/brawl-visor/escena.ts` y `tira.ts`, que dibujan también la capa de efectos) y en grabaciones del juego. La medida principal pasó a ser **cuánto salta la punta de Desgarro de un tick al siguiente** (`medir.ts`): con una hoja de 44 px, contar píxeles cambiados no distingue un giro suave de un tirón.

**Reglas nuevas:**
- **Entre dos claves el movimiento se reparte por todo el hueco.** En los tramos largos la curva es suave y en los cortos casi lineal. Antes se aguantaba la pose y el camino se recorría en los últimos 3 o 4 fotogramas.
- **El camino angular importa.** La mezcla toma el giro más corto; si un tajo tiene que pasar por encima y el camino corto pasa por debajo, va una clave intermedia. Pasaba en el aéreo adelante y en Lanzar abajo. `caminos.ts` lista los giros de más de 120°, para revisarlos.
- **Agachado, la hoja no puede apuntar hacia abajo** más de unos 30° sin hundirse en el suelo. Cuando pasa de atrás a delante a ras de suelo, se dibuja de frente y acortada (`largo` de la espada, que ahora se mezcla).
- **El tumbado gira alrededor de un punto a 9 px del suelo** (render/pelea.ts). La pose va casi centrada, no desplazada 27 px.
- **Los ciclos de andar y correr salen de la zancada.** Correr iba al doble de rápido que el cuerpo.

**Salto máximo de la punta por tick:**

| Golpe | Antes | Después |
|---|---|---|
| Fuerte abajo | 70 px | 39 (de frente y acortada; la medida exagera) |
| Fuerte | 65 px | 33 |
| Medio (corte doble) | 62 px | 29 |
| Golpe Cauterizante | 51 px | 33 |
| Aéreo adelante | 44 px | 35 |

**Cambio de juego:** las cajas del Fuerte abajo pasan de los ticks 15-17 y 17-19 a 17-19 y 21-23. Con media vuelta del molinete en 2 ticks no había forma de que no saltara, y se pidió expresamente que no fuera tan rápido. Sale 2 ticks más tarde.

**Lo demás que se rehizo:**
- **Desplazamiento:**
  - arranque con esfuerzo;
  - retroceso con el ciclo al revés;
  - giro arrastrando la espada a ras de suelo y tambaleo al salir;
  - carrera cojeando, con el muñón tirando del aire;
  - frenazo en el que la espada se adelanta y él se echa atrás;
  - el cuerpo responde a la inercia de la espada.
- **Reacciones:** el impacto se sostiene durante la pausa. Luego viene el peso de la espada, que le hace dar un paso atrás, y se recompone encorvado. El golpe flojo tiene un respingo de verdad. Los umbrales están ajustados a su peso: Duro le deja pocos ticks de aturdimiento.
- **Calor de Desgarro:** es un estado del luchador. Se conserva si le interrumpen o cambia de animación y se enfría desde la punta. Lleva ondas de calor, brasas y humo.
- **Ojo de Desgarro:** la pupila tiene dirección (`mira`). En la burla sigue al diente; en la victoria, el escenario.
- **Muñón:** el cuerpo compensa, aguanta el tirón y recupera el equilibrio en el Diente, el Zarpazo, «Sujétalo», el agarre y el aéreo atrás.
- **Aéreos:** cada uno tiene su silueta:
  - neutro: una bola que da una vuelta entera;
  - adelante: un picado;
  - atrás: una V;
  - arriba: estirado y vertical;
  - abajo: las piernas abiertas.
- **Inercia vertical:** subiendo, la espada cuelga; cayendo, flota. Nunca toca la hoja mientras sus cajas están activas: la inercia actúa en la preparación y la recuperación.
- **Golpes de suelo revisados uno a uno:**
  - Ligero: una clave por encima, sin cruzar la cara.
  - Medio: el segundo tajo sube por delante.
  - Fuerte: claves según sus tres cajas.
  - Ligero abajo: una estocada.
  - Medio y Fuerte abajo: la hoja de frente al pasar.
  - Ligero arriba: por delante de la cara.
  - Antiaéreo: carga a ras de suelo.
  - Medio arriba y Embestida: se conservan, estaban bien.
- **Entrada, victoria y derrota:**
  - entra andando de verdad;
  - en la victoria la hoja ya no se sale del dibujo y mira a los lados;
  - en la derrota, el muñón se retuerce por el suelo y la espada intenta levantarse.
