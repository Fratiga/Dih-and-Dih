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

## 4. Revisión de la evaluación del PDF (27-dic-2026)

Revisaste el PDF y la conclusión fue: «Hay demasiadas poses sostenidas, poca participación del cuerpo en algunos ataques y demasiada dependencia de la guardia». Para no corregir a ojo, primero se midió.

**La auditoría** (`node tools/brawl-auditar-ryn.ts [filtro] [--detalle]`, desde la raíz) juega cada animación en la simulación real, tick a tick. Usa la pose que elige el juego, con la inercia y las transiciones, y mide dos cosas:
- cuánto salta cada pieza del cuerpo de un tick al siguiente (manos, codos, cabeza, cuello, cadera, rodillas, pies, punta de la daga y laúd);
- cuántos ticks seguidos se queda el cuerpo sin apartarse medio píxel de donde estaba. El pelo no cuenta, porque se mueve siempre.

Recorre 53 casos: reposo, andar, correr y girar, agacharse, saltos, los 18 golpes de suelo y especiales, 11 aéreos, las cuatro órdenes, los agarres, las reacciones, la entrada, la victoria y la derrota. Las mediciones sirven para encontrar problemas, no son el objetivo (control-de-calidad.md).

| | Antes | Después |
|---|---|---|
| Salto mayor de una pieza entre dos ticks | 33 px (la daga al pasar a caída rápida) | 16 px |
| Saltos de más de 6 px | 358 | 312 |

La medida de lo congelado cambió a mitad de la revisión: al principio contaba los ticks en que nada se movía 0,3 px, y eso daba por quieto un movimiento lento. Por eso no se comparan los números de antes y de después. Con la medida final, lo más largo sin moverse son 33 ticks (frenando tras correr y girar); el reposo, 23; un golpe, 27 como mucho.

Los saltos de más de 6 px que quedan son casi todos movimientos rápidos a propósito:
- los pies al correr, que van atados a la distancia recorrida;
- el latigazo del dedo al soltar la orden, ahora en tres fotogramas en vez de uno;
- la punta de la daga en las puñaladas de 4 fotogramas;
- el KO, que da vueltas mientras sale volando.

**Lo general, que afecta a todo el repertorio:**
- **Entre claves, la pose aguanta y viaja.** Antes cada pose clave se quedaba quieta y saltaba a la siguiente en dos fotogramas de paso. Ahora aguanta un instante cediendo un poco hacia la siguiente (no se congela) y viaja repartida por todo el hueco. Mientras aguanta conserva sus efectos.
- **Brazos en arco.** Los brazos pasan de una pose a otra mezclando los ángulos del brazo y del antebrazo, no los puntos. En línea recta, el brazo se acortaba al cruzar por delante del cuerpo.
- **Piernas.** La rodilla se recoloca con los largos reales del muslo y la pierna. Si las dos poses la doblan hacia lados distintos, la pierna gira en arco: antes la rodilla cambiaba de lado de golpe (hasta 21 px).
- **Daga y laúd** giran por el camino corto.
- **Transiciones entre estados.** Lo que pedías: que no se reinicie en la guardia. Al cambiar de estado, la pose nueva sale de la que se estaba viendo:
  - 3 fotogramas al empezar un golpe;
  - 8 al volver de un golpe;
  - 6 al quedarse quieta o agacharse;
  - 4 al aterrizar;
  - casi al instante al recibir un golpe.

  No se mezcla cuando el dibujo gira entero (tumbada, rueda), se refleja (el giro) o desaparece (Paso feérico).

**Lo concreto, punto por punto de la revisión:**
- **Reposo.** El bucle de 360 fotogramas viaja despacio entre sus claves. Siempre respira, el peso se mece, la cabeza se ladea y la mano suelta se mueve.
  - El mechón va en cuatro tiempos: la mano sube a la sien con la cabeza ladeada hacia ella, los dedos toman el mechón, lo llevan tras la oreja con la barbilla subiendo, y la mano baja resbalando por la melena.
  - El filo, también en cuatro: alza la daga, la gira hasta que un destello recorre la hoja (la cabeza sigue el arma), la gira al otro lado y la baja con un giro de muñeca. La mano va por delante de la cara, no encima, para que no la tape.
- **Andar.** La cadera gira con cada paso y los hombros van a contrapeso. La cabeza acompaña con retraso y la barbilla sube y baja. La daga se mece. La falda reacciona después de cada paso y el pelo lleva otro ritmo.
- **Correr.** El tronco se adelanta con cada zancada y la cabeza lo sigue con retraso.
- **Girar.** Frena, gira de frente sobre la punta del pie y arranca. Al reflejarse, la melena y la falda siguen yendo hacia donde iban y la alcanzan, en vez de cambiar de lado de golpe.
- **Salto.** Tiene compresión más honda (el pecho sobre las rodillas) y un despegue estirado de puntillas, con los brazos arriba y la falda y la melena abajo un instante. Subida, cumbre y caída se funden sin escalones según la velocidad. Al acabar un aéreo no vuelve a una cumbre fija: sigue el salto por donde va.
- **Aéreos con silueta propia:**
  - adelante, se lanza entera en diagonal como una flecha, con las piernas estiradas detrás;
  - arriba, se estira en vertical de los pies a la punta de la daga;
  - abajo, abre las piernas y rasguea entre ellas;
  - el neutro (la falda) y el taconazo ya la tenían.
- **La orden.** El gesto se construye en los tres fotogramas anteriores a la palabra, que sale en el mismo tick, sin acelerar. El remate llega en cuatro fotogramas, y cada orden tiene el suyo:
  - tras «¡Fuera!», la mano en la cadera (el aprobado);
  - tras «¡Ven!», lo sigue llamando con el dedo;
  - tras «¡Al suelo!», se echa la melena atrás;
  - tras «¡Alto!», baja la palma despacio, seria.
- **Acorde.** En la carga ya no sostiene el laúd quieta: los dedos tantean las cuerdas y el instrumento vibra.
- **Burla cruel.** La risita tiene cuerpo: se tapa la boca con el dorso de la mano, echada atrás y con los hombros arriba, y la risa le sacude los hombros.
- **Manto de majestad.** El mantenimiento respira: los brazos flotan un poco más arriba y el peso cambia de pierna.
- **Reacciones:**
  - el golpe en el suelo va por tiempos: el impacto (se encoge, con los hombros arriba), el rebote y se recompone sacudiendo la cabeza;
  - la despedida, la guardia rota y el KO se funden entre sus poses en vez de alternar en seco;
  - la tumbada respira;
  - la agachada respira y mece el peso.
- **Entrada.** La reverencia tiene trayectoria: baja, recoge la falda, aguanta, la abre, se incorpora y vuelve a la guardia.
- **Victoria.** Señala al cielo, baja el brazo en un arco hacia el público, hace una reverencia corta y queda en la pose final, que respira y se echa la melena atrás de vez en cuando.
- **Derrota.** Se deja caer sentada de golpe y no se queda quieta: resopla, aparta la cara y da un taconazo, contrariada.

Sin cambios en tiempos, cajas ni ventanas de combate.

**«En casi todos los frames se le sale un poco la pierna atravesando la falda» (27-dic-2026).** Eran dos fallos:
- **Rendijas.** La falda se rellenaba con triángulos en abanico, y en los más finos el redondeo dejaba columnas de un píxel sin pintar. Ahora se rellena entera como un solo polígono.
- **La falda era más estrecha que la pierna.** En el borde de delante asomaban la rodilla o la espinilla. Ahora la tela envuelve las piernas:
  - el muslo, siempre;
  - la espinilla, hasta el bajo, si va más o menos vertical;
  - en una patada (el muslo casi horizontal, el pie en el aire y la pierna estirada: taconazo, salto en la pared) solo media pierna, que sale por debajo.

De paso salieron tres poses con las piernas mal construidas (la arrodillada, el acorde grave y la sentada): la rodilla salía disparada por encima de la cadera.

La comprobación (`node tools/brawl-falda-ryn.ts`, y la columna de la falda en `tools/brawl-auditar-ryn.ts`) pinta cada pose en una cuadrícula y cuenta los píxeles de pierna a la vista por encima del bajo. Antes asomaba en 80 de las 151 poses. Ahora asoma en 3, todas a propósito: el taconazo, el salto en la pared y la voltereta al salir despedida. Tick a tick en el juego, andar, correr, la guardia, los golpes y las órdenes quedan limpios. Por debajo del bajo se siguen viendo los zapatos y, al dar el paso, la pantorrilla, como con una falda larga de verdad.

## 5. El pelo, como en sus dibujos (28-dic-2026)

**«Ondulado largo hasta casi las rodillas».** La melena llega hasta casi las rodillas y hace dos eses y media bien marcadas a lo largo, con todos los mechones a la vez. Antes la onda daba solo media vuelta en todo el largo y se veía como una lámina recta en diagonal. La melena se abre hacia abajo y el borde queda en lóbulos, como en el dibujo de su ropa. Un mechón cae por detrás del hombro de delante y asoma por ese lado, así que el pelo enmarca todo el cuerpo.

Los dos mechones que enmarcan la cara caen ondulados por delante de los hombros hasta el pecho. El de este lado empieza con la mecha crema y se aclara a ceniza hacia la punta. Las puntas de la capa de delante también pasan a ceniza (`peloC` y `peloCS` en la paleta; las estaciones los matizan como al resto del pelo).

**Las alitas.** Son dos mechones que se levantan encima de cada oreja, en media luna: anchos en la raíz, acabados en punta y del color del pelo, con filo oscuro y una luz por dentro de la curva. La punta se mece un poco. Antes probé otras formas que no eran: un rizo que colgaba bajo la oreja («flácidas») y una nubecita de rizos en la raíz.

Todo está en las piezas (`ryn-piezas.ts`), así que vale para las 151 poses del repertorio. Sin cambios en tiempos, cajas ni ventanas de combate. Las grabaciones y el PDF son anteriores a este cambio.

## 6. Efectos de ataque (28-dic-2026)

Con la regla de todos (Darian y Cassius): cada ataque lleva un efecto obvio que sigue lo que golpea, solo mientras la caja está activa y recortado a las cajas activas metidas 2 px por cada lado. Nunca es más grande que la zona que hace daño. En los golpes con caja se quitaron los arcos y rayas blancos genéricos que traían las poses. Código en `arte/ryn-efectos-ataque.ts`.

Es el vocabulario de una barda del Glamour: plata, rosado, dorado, notas y las hojas de su estación, con toques naranjas y cafés (el usuario: «un par de efectos naranjas con café, en sus notas musicales»). Nada de sangre ni de polvo de pelea bruta.

- **Daga** (ligeros, medios, carrera, aéreos adelante y arriba): una estocada recta de plata con borde rosado a lo largo de la hoja, que acaba un poco más allá de la punta, y un destello de cuatro puntas. Las cajas de la daga son pequeñas: un hilo que solo seguía la punta casi no se veía.
- **Zancadilla:** la estela clara de la falda tras el pie que barre y hojas de su estación.
- **Vuelta en el aire:** un remolino claro que gira con la falda. La mitad de atrás va detrás del cuerpo y la de delante encima; detrás entera la tapaba la falda.
- **Barrido al levantarse:** la falda a ras de suelo a los dos lados.
- **Taconazo:** la estela en el tono cálido del corpiño y un «¡tac!» de estrellita dorada.
- **Acordes** (Fuerte, grave, antiaéreo y aéreo abajo): la onda de sonido con sus notas, recortada a la caja. El anillo de fuera es naranja y las notas llevan sombra café.
- **Agarre:** chispitas en la mano.
- **Sin caja:** el chasquido de la cuerda con hojas al disparar la ballesta, el «clic» sin virotes, el rastro de las manos al lanzar y un destello al clavar la daga en el suelo.
- **Al acertar** (`render/efectos-px.ts`, elegido en `render/pelea.ts`):
  - `brilloRyn`, con la daga o un virote: un destello fino, blanco y rosado, con chispitas naranjas y cafés;
  - `acordeRyn`, con el laúd: anillos de rosa a naranja y café, y dos corcheas;
  - `hojasRyn`, con la falda o el tacón: una estrellita, pétalos rosados y hojitas naranjas con borde café.

Sin cambios en cajas, tiempos ni daño. **Revisión:** `BRAWL_CAJAS=1 node tools/brawl-grabar.mjs ryn-golpes <dir>` (y `ryn-aereos-contacto`, `ryn-kit`), y después `python tools/brawl-efectos-activos.py app/src/brawl/datos/personajes/ryn.ts <salida.png> <grabaciones...>`.

## 7. Ritmo al moverse, caras, cabaña y melena al viento (28-dic-2026)

**«Van DEMASIADO rápidas las animaciones para la velocidad que se mueve».** El largo de cada ciclo de pasos sale ahora de la zancada: el pie apoyado retrocede la zancada (encogida con la estatura) en la parte del ciclo que está en el suelo, así no patina. Andando el ciclo pasa de 30 a 38 px. Corriendo pasa de 22 a 65 px, con poco apoyo y mucho vuelo para que corra ligera, de puntillas; antes los pies iban a más del doble de lo que avanzaba. La velocidad del juego no cambia. Los saltos de más de 6 px de la auditoría bajan de 312 a unos 250.

**Caras según la situación.** La plantilla de la cara tiene cinco expresiones nuevas, revisables con `node tools/brawl-caras-ryn.ts > caras.json` y `python tools/brawl-caras-ryn.py caras.json caras.png`:
- dolor: los ojos apretados en «> <» y las cejas que suben por dentro;
- sorpresa: el ojo entero, sin párpado, con blanco a los lados del iris;
- esfuerzo: los dientes apretados;
- concentración: el párpado fino en vez del grueso;
- fastidio: las comisuras abajo.

Dolor al recibir golpes y con la guardia rota; sorpresa al trastabillar, al quedarse sin virotes, al caer indefensa y al esquivar; dientes al forcejear cuando la agarran o la atrapan, al lanzar y al trepar; concentrada al correr, saltar y aterrizar; fastidio al perder. Andando, en guardia y al lucirse conserva su cara altanera.

**La cúpula de la pequeña cabaña** se dibuja con el tamaño de la zona que protege (el radio a cada lado y el doble hacia arriba) y cubre a Ryn entera. Antes era media circunferencia del radio, más baja que ella. La regla no cambia.

**La melena al moverse** («parece algas, muy tieso al moverse y correr»; y después «no le estires el pelo»):
- cada mechón tiene su propia amplitud y su propio largo de onda, y quieta la melena solo se mece entera, despacio;
- la luz va a trazos en la cresta de cada onda, con una sombra en el hueco: se leen como rizos y no como cintas;
- la inercia dobla cada mechón como una cuerda desde la raíz, más hacia la punta, sin estirarlo, y conserva sus ondas; cada mechón se dobla un poco distinto;
- va con un muelle (`ryn-arte.ts`): al arrancar se queda atrás, al frenar sigue de largo y vuelve.

**Menos volumen en la cabeza** («redúcele un poco el volumen del pelo, sobre todo en la cabeza, pero no le toques las ondas»). La coronilla y la masa de pelo de detrás de la cabeza quedan más ceñidas al cráneo, con la mecha crema y los brillos recolocados dentro. Los mechones de la melena son un pelín más finos y se abren algo menos hacia abajo. Las ondas no cambian.

## 8. Más lenta, golpes a la carrera con el laúd, melena sin sacudidas y orejas (29-dic-2026)

**«Aún es muy rápida la animación, no pasa nada si haces que se mueva más lento ingame»** («bájale dos rayas, de una forma u otra, o ambas»). Las dos cosas: en el juego anda a 1,3 (antes 1,6) y corre a 3,5 (antes 4,1), y el ciclo de correr lleva algo más de vuelo (apoyo 0,29), así que da los pasos más espaciados.

**Golpes a la carrera con Medio y Fuerte** («no tiene ataque corriendo con medio y fuerte»; y después «¿no tendría más sentido que tomara el laúd desde el mango para pegar como si fuese un bate?»):
- **Batazo** (Medio corriendo): agarra el laúd por el mástil con las dos manos, lo echa atrás por encima del hombro y lo pasa de lado a la altura del pecho con la caja por delante; sigue de largo por encima del otro hombro. 7 de daño. Efecto: estela de madera con una nota naranja.
- **Mazazo** (Fuerte corriendo): levanta el laúd por encima de la cabeza y lo estampa contra el suelo delante; el acorde corre a ras del suelo. 9 de daño. Se queda un instante sobre el laúd apoyado.

El laúd se dibuja desde la caja con el mástil hacia `ang`: en los dos, las manos van en la punta del mástil. Los dos están en la lista de movimientos y en las pruebas.

**La melena ya no se sacude** al aterrizar ni al frenar. El muelle de la inercia sigue la melena entera (la de la pose más la inercia), casi sin rebote y con la velocidad limitada. Antes, al aterrizar la velocidad pasaba de golpe a cero y el muelle rebotaba, y la melena de cada pose saltaba sin suavizar.

**Orejas** («parecen cachos», «están muy arriba, parecen cuernos», «se siente que salen de su frente»): más cortas y finas, casi horizontales, y nacen al costado de la cabeza, por fuera del borde de la cara, a la altura de los ojos y la nariz.

**Las alitas, apoyadas en la oreja** («se supone que se apoyan en su oreja para tener esa forma»): nacen justo encima de la raíz de cada oreja, se dibujan después de ella y se curvan hacia arriba desde ahí; antes salían sueltas de lo alto de la cabeza.
