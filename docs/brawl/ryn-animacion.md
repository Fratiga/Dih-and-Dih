# Ryn Feycrown: animación

Se trabaja siguiendo la [guía de animación](guia-de-animacion.md), §6. Kit aprobado el 24-dic-2026 en [ryn-kit.md](ryn-kit.md).

## 1. Quién es y cómo se mueve

Ryn es una eladrin bajita (1,49 m: Torvrena le saca mucho más de una cabeza) y algo anchita, criada entre libros en una casa rica de Fel y escapada para vivir el mundo de primera mano. Se mueve como alguien educado para que la miren: espalda recta, barbilla alta y gestos amplios y teatrales de bardo. No pelea con fuerza. Pelea con aplomo: cada orden es una pose, un dedo que señala y una palabra que obliga. Cuando la presionan se le ve la cara de quien ha visto morir a alguien por ella. No tiembla, frunce el ceño.

- **Peso:** poco. Pisa ligera, casi de puntillas, y se recupera rápido, pero los golpes la mandan lejos.
- **Ritmo:** rápida con la daga (gestos cortos y precisos) y lenta solo cuando da una orden. La orden necesita su pausa teatral antes de soltarse.
- **Secundario:** el pelo largo y ondulado, que va con retraso en cada giro; la falda larga, como tela, con las patadas que la levantan; las mangas largas y sueltas, que cuelgan y se van con el brazo; y el laúd a la espalda.
- **Siempre:**
  - las orejas largas de eladrin con sus pendientes;
  - los dos piercings de la ceja y el del labio;
  - la gargantilla verde con su anilla;
  - el corpiño naranja de mangas abullonadas, la falda verde y las mangas verde salvia (con la paleta de otoño; cada estación tiene sus colores).

## 2. Animación de referencia: la Orden imperiosa

Es su golpe más propio (24-dic-2026): fija su postura teatral, el gesto de mando y la magia del Glamour. Cuatro poses clave, cada una con su silueta:

| Pose | Silueta | Qué comunica |
|---|---|---|
| Aplomo | Alta y estrecha: erguida, se echa el pelo atrás | Se prepara para que la miren |
| Gesto | Retorcida hacia atrás: el pecho de frente, el brazo arriba y atrás | Coge impulso para la orden, como quien va a señalar desde un escenario |
| Orden | Diagonal larga del pie de atrás a la punta del dedo | La palabra sale con todo el cuerpo detrás, y la magia con ella |
| Remate | Compacta y vertical, la mano en la cadera | Satisfecha: «obedece» |

Se revisan en la página local `concepto-ryn.html` (visor de Brawl). Las piezas de dibujo son suyas (`app/src/brawl/arte/ryn-piezas.ts`), y la pose y la orden están en `app/src/brawl/arte/ryn-orden.ts`. La técnica de poses, contorno y revisión es la común.

![Las cuatro poses de la Orden imperiosa](referencias/ryn-orden-4-poses.png)

*Aplomo, gesto, orden y remate, con la paleta de otoño. Arriba a ×4; abajo, a tamaño real del juego y a ×2.*

Correcciones del primer borrador (24-dic-2026), revisado a ×4 y ×8:
- **Orejas:** el pelo de delante tapaba la oreja de eladrin y solo asomaba la punta. Ahora sale larga hacia atrás, por encima del pelo, con sus dos pendientes, como en tus retratos.
- **Ojos:** la línea de las pestañas cruzaba de un ojo al otro y, con las cejas casi negras, parecían unas gafas de sol. Ahora cada ojo lleva su pestaña y las cejas son castaño oscuro.
- **Gesto:** la manga del brazo alzado colgaba por delante de la cara. El brazo sube por detrás de la cabeza y la manga cae hacia la espalda.
- **Falda:** con poco vuelo se leía como un tubo. Ahora es en A, estrecha en el talle y con vuelo abajo.
- **Remate:** se parecía al aplomo. Ahora carga el peso en una cadera, con el codo abierto y la cabeza ladeada.

Tus correcciones del 24-dic-2026:
- **«Demasiado de perfil» en comparación con los demás.** Ahora va de tres cuartos de frente, como Torvrena y Cassius:
  - la cara mira a la cámara con los dos ojos enteros;
  - la oreja de este lado sale hacia atrás y la del otro asoma en escorzo por detrás del pelo;
  - un mechón enmarca la cara por cada lado;
  - el corpiño se ve ancho, con el escote centrado;
  - el hombro cercano queda en el lado de atrás del torso y el lejano en el de delante, así que cada brazo va a un lado;
  - las piernas, separadas.
  
  En la orden se gira de perfil al soltarla, como manda la regla de giro de un golpe.
- **«Ryn es más morenita».** La piel es ahora morena cálida, como en los fanarts a color. Además, la oreja lleva la fila de aritos del borde que se ve en los dibujos de cuerpo entero.

- **«Se le ve rara la cara en el 3».** El brazo que señala salía a la altura de la barbilla y le tapaba la boca y media cara justo al dar la orden, y el mechón del otro lado caía sobre el borde de la cara y la partía en dos. Ahora el brazo pasa por debajo de la barbilla, la cabeza sube un poco y el mechón enmarca la cara por fuera.

- **«Mide 1,49 m, es bien bajita; un poco más anchita; no se lee bien la cara; cejas demasiado gruesas».**
  - **Estatura:** las poses se dibujan encogidas desde los pies (`ESTATURA` = 0,86 en `ryn-orden.ts`): unos 49 px en vez de 56.
  - **Cabeza:** no se encoge y es algo mayor (`K_CABEZA` = 1,12), así que queda proporcionalmente más grande, como en una persona bajita.
  - **Anchura:** el corpiño, el talle, la falda, los brazos y las piernas son algo más anchos, sin sobrepeso.
  - **Ojos:** el ámbar sobre la piel morena casi no contrastaba. Ahora cada ojo lleva la pestaña oscura, la pupila oscura y el blanco al lado.
  - **Boca:** más oscura.
  - **Cejas:** finas, de castaño medio y separadas del ojo.
  - **Barbilla y gargantilla:** la gargantilla se dibuja antes que la cabeza, que sube un poco, así que la barbilla ya no queda tapada.

- **«En el 2 la posición de los ojos la hace ver medio deforme; en el 3 y el 4 la cara está horrible».** La causa era la técnica: cada rasgo se giraba con la inclinación de la cabeza y, a tan pocos píxeles, se deformaba (los ojos a distinta altura, un ojo enorme, la sonrisa torcida). Ahora la cara es una **plantilla dibujada a mano píxel a píxel** (`CARA_BASE` en `ryn-piezas.ts`): once por doce píxeles de tres cuartos, recta. La inclinación solo la sube o la baja un píxel, y cada expresión cambia solo sus píxeles (párpados, ceño, boca). Además, el mechón del otro lado ya no se mete en la cara con la inercia, que en la orden le tapaba un ojo.

- **«En la 3 parece que tiene un solo diente».** La boca abierta es ahora oscura con la lengua abajo.
- **«El pelo no se parece»** (con cinco referencias nuevas):
  - castaño oscuro, con mechas más claras en la masa de atrás;
  - muy largo, por los muslos, y voluminoso, en ondas grandes;
  - la coronilla con más volumen y la raya del lado de allá;
  - el flequillo ladeado que barre la frente hacia este lado;
  - la **mecha crema** que nace en la raya, cruza la frente y sigue por el mechón que cae junto a la cara.

- **«Te falta el mechón de su frente».** El mechón que en sus retratos cae desde el flequillo por la frente: ahora baja curvado entre los dos ojos, sin taparlos, hasta la nariz. Está dibujado a mano sobre la plantilla de la cara (`MECHON` en `ryn-piezas.ts`).

- **«Ahora se ve muy frentona»** (con su fanart de la ropa como referencia). El flequillo baja casi hasta las cejas, en picos de mechones, y las dos filas de arriba de la plantilla de la cara son ya flequillo: la frente queda tapada incline como incline la cabeza.

- **«Se sigue viendo muy distinto el pelo» (25-dic-2026).** El fallo estaba en la forma general, no en los detalles. En sus dibujos el pelo es un volumen grande y redondo alrededor de toda la cabeza, más ancho que la cara por los dos lados, que cae en dos mechones gruesos y ondulados a ambos lados de la cara hasta el pecho; la cara queda enmarcada dentro y las orejas salen horizontales a través del pelo. Mi versión era un casquete plano con dos mechones finos como hilos y la masa aparte. Ahora:
  - la coronilla es más grande y redonda;
  - los dos mechones son gruesos y caen en ondas hasta el pecho, con la mecha crema bajando por el de este lado;
  - las dos orejas van horizontales por encima del pelo.

- **«Demasiado cabezona, le diste demasiado volumen; el mechón de la izquierda cuelga feo, como un bulto».**
  - **Volumen:** la coronilla y la melena junto a la cabeza tienen menos, y el pelo y las orejas ya no se agrandan tanto (`K_CABEZA` 1,12 → 1,04). La cara sigue igual.
  - **Mechones:** se estrechan hasta acabar en punta. El de este lado es corto, hasta la barbilla, con la mecha crema encima.

- **«Se ve muy tieso su pelo».** La melena era una masa compacta de borde liso, terminada en un bloque, y caía casi igual en las cuatro poses. Ahora:
  - ondula en S a lo largo de toda la melena (las ondas se mueven con el tiempo);
  - la inercia crece hacia abajo, así que la punta se va mucho más que la raíz;
  - el final se abre en varios mechones en punta, con las mechas claras siguiendo las ondas;
  - cada pose tiene su caída: echada atrás por la mano en el aplomo, cayendo atrás en el gesto, ondeando con el impulso en la orden y meciéndose en el remate.

- **«Es un truco visual: cuando se mueve se ve que la parte de atrás es más delgada de lo que cubre el cuerpo».** Era así: la melena era una franja estrecha detrás de la espalda y el cuerpo disimulaba el resto. Ahora tiene su ancho real, sigue por detrás de todo el cuerpo hasta el otro lado de la espalda y se abre en ocho mechones a lo ancho, así que al desplazarse (al correr o girar) lo que asoma es una melena gruesa. Probado en la página local con la melena muy desplazada hacia atrás y hacia delante.

- **«Extremadamente tieso».** Ondular el borde no bastaba: seguía siendo un solo bloque que se movía entero, como una tabla. La melena ahora son ocho mechones sueltos en dos capas (la de atrás oscura, la de delante con mecha clara). Cada uno tiene su propia onda y su fase, va lleno y solapado con los demás arriba y se estrecha y se separa hacia la punta, donde acaba en un rizo. Con el tiempo cada mechón se mece a su ritmo. Si se separaban desde arriba, con el contorno entre ellos parecían rastas.

**Aprobadas el 25-dic-2026.** Sigue la secuencia completa de la orden en el juego (la simulación del kit ya está: [ryn-kit.md](ryn-kit.md), «En la simulación»).


## 3. En el juego (25-dic-2026)

Ryn se puede elegir en la selección (índice 8 en `PERSONAJES`). Su repertorio entero está dibujado con las mismas piezas que las cuatro poses aprobadas, en `app/src/brawl/arte/ryn-repertorio.ts`, y se conecta al juego en `ryn-arte.ts`. Lo que pinta en el mundo y en el marcador está en `app/src/brawl/render/ryn-efectos.ts`.

- **La Orden imperiosa** es la secuencia aprobada, fotograma a fotograma: aplomo (se echa la melena atrás), gesto (toma aire), la palabra y el remate. En la palabra, el gesto cambia según la orden:
  - «¡Fuera!» es la pose aprobada, el dedo que señala;
  - «¡Ven!» se echa atrás con la palma alzada y lo llama;
  - «¡Al suelo!» señala el suelo delante del rival;
  - «¡Alto!» queda erguida y plantada, con la palma de cara.

  Sobre el rival aparece el símbolo de la orden que ha salido. La potenciada lleva más anillos, más chispas, el dedo que brilla antes de la palabra y un aro doble en el símbolo. Con el Manto se salta el aplomo.
- **El laúd** se descuelga para los acordes (Fuerte, abajo, arriba y en el aire), sale delante con su propio contorno y suelta una onda de sonido con notas. Para cubrirse lo pone de canto delante del cuerpo, como un escudo, y lo toca en la burla.
- **La daga** sirve para las puñaladas y los tajos.
- **Especiales:**
  - la Burla cruel suelta un bocadillo con garabatos que vuela;
  - en el Paso feérico se deshace en hojas, copos, pétalos o chispas, según su estación, y reaparece entre ellas;
  - para la cabaña se arrodilla y apoya la palma en el suelo, y la cúpula sale del color de su estación;
  - la ballesta se dispara de mano, y sin virotes hace clic;
  - en Persona encantadora le levanta la barbilla y le susurra, y salen corazones;
  - en el Manto de majestad alza los brazos y resplandece.
- **Partida:** entra tocando y hace una reverencia de corte. En la victoria señala al cielo, y en la derrota se sienta con los brazos cruzados.
- **Tumbada:** el dibujo de pie se gira un cuarto de vuelta. Así la falda le cubre las piernas y la melena se extiende por el suelo. La cara es una plantilla recta y no se podía tumbar.
- **La melena y la falda** reciben además la inercia de la velocidad: al correr se van atrás y al caer suben.
- **La estación** se elige en «Más opciones», en la fila «Estación de Ryn»: al azar (cada Ryn de la partida la suya) o una fija. La estación matiza su paleta. En el marcador, junto a los rombos de la Inspiración y los dos virotes, hay un punto del color de la estación.

Para revisarla:
- hoja con todas las poses: `concepto-ryn.html` en el visor local (con `?estacion=1` sale en invierno);
- partidas grabadas: `node tools/brawl-grabar.mjs ryn-orden`, y también `ryn-golpes`, `ryn-kit`, `ryn-reposo`, `ryn-suelo`, `ryn-aire`, `ryn-aereos`, `ryn-reacciones`, `ryn-desplazamiento` y `ryn-momentos`.

- **«Solo cambia sutilmente su paleta con las estaciones, no completamente su pelo y ropa» (26-dic-2026).** Antes, cada estación cambiaba el pelo y la ropa por otros colores: gris y azul en invierno, rosa en primavera, rojo y amarillo en verano. Ahora es siempre la misma ropa y el mismo pelo, apenas teñidos hacia el tono de la estación: el pelo un 10 % y la ropa un 15 %. La piel y los ojos no cambian. La magia sí lleva el color de la estación (chispas, cúpula, el punto del marcador).
  - **Invierno:** más fría y apagada.
  - **Primavera:** más fresca, con el corpiño algo rosado.
  - **Verano:** más cálida.

![Las cuatro estaciones](referencias/ryn-estaciones.png)

*Otoño, invierno, primavera y verano.*
