# Laia: dirección de actuación «frío y calculador»

Propuesta del 26-dic-2026, aprobada y aplicada al repertorio ese mismo día («Aplica la dirección a todo el repertorio»). Laia es hombre (él). El 26-dic-2026 el usuario eligió «frío y calculador» como su actitud dominante en una pelea. Las otras opciones eran jugar con el rival, teatral y cruel.

Las poses clave de la propuesta siguen en `app/src/brawl/arte/laia-direccion.ts`, y el visor las guarda en `NOMBRE-direccion.png`. Las del juego están en `laia-repertorio.ts`.

## Las reglas

1. **La cabeza es el punto fijo.** No cabecea al andar ni al correr, y al girarse se gira primero. Toda la calma del personaje se lee ahí.
2. **La daga va escondida.** La lleva al revés, con la hoja tendida a lo largo del antebrazo, junto al muslo. El rival no la ve hasta que corta. La guardia de ahora la pone delante del pecho, como cualquier luchador.
3. **La mano libre va a la espalda.** Pelea con una mano. La otra solo sale para robar, agarrar, la ballesta de mano o la cara.
4. **Erguido y estrecho.** Tiene los pies juntos y casi nunca se agazapa. Es una columna fina con el abrigo, lo contrario de la guardia ancha de Torvrena, y se reconoce sin verle la cara.
5. **Quietud y golpe seco.** Cada golpe sale de la quietud, sin preparación, por el camino más corto, y para en seco. No hay florituras ni vuelve a la guardia con rebote.
6. **La melena y el abrigo enseñan la velocidad.** El cuerpo para en seco y el pelo sigue, y después cae. No se mueven solos.
7. **Su cara es su compostura.** Es un cambiante, y cuando pierde el control de la cara, en un golpe fuerte o en la derrota, se le escapa la forma verdadera durante un par de fotogramas. Es tal como la dibujó su creador: otra cabeza, con el pelo blanco muy corto y sin melena, los dos ojos negros grandes, casi sin nariz, la boca pequeña y la piel marfil con un poco de lila bajo los ojos (mapa «verdadera» en `laia-cabezas-mapas.ts`). En la entrada se pone la cara delante del rival. Es lo único que nunca tiene otro personaje.
8. **Solo hay un golpe de cuerpo entero:** la estocada a fondo con el estoque. Por eso pesa.

## Cómo se ve en cada momento

| Momento | Ahora | Propuesta |
|---|---|---|
| Reposo | Agazapado, daga delante del pecho, juega con ella | **Quieto**: erguido, mano a la espalda, daga escondida. Solo mira. Una variación: sube la daga a los ojos y pasa el pulgar por el filo, mirando al rival por encima |
| Andar | Agazapado y sigiloso | **Paso medido**, estrecho, sin bote, mano a la espalda |
| Correr | Inclinado, convencional | **Se desliza bajo**, cabeza firme al frente, daga atrás pegada al brazo, melena estirada |
| Girar | Pivote de frente | Gira la cabeza primero y el cuerpo después; la melena y el abrigo acaban el giro |
| Ligero | Prepara y extiende el brazo | **Tajo** desde el muslo, sin preparación, para en seco; la otra mano no sale de la espalda |
| Fuerte | Estocada a fondo | Se queda: es el único golpe que compromete el cuerpo |
| Especial | Lee las intenciones (mira fijo) | **El cebo**: abre la guardia a propósito, brazos caídos y la daga colgando de dos dedos. Parece un error y es una trampa |
| Reacción | La cabeza se va atrás | Los pies no se mueven; **un instante sin cara** (forma verdadera: pelo blanco corto, ojos negros grandes), y **se recompone** limpiándose la mejilla |
| Entrada | Sale agazapado de la sombra | Ya estaba ahí, sin cara; **se pasa la mano y se pone la de Laia** |
| Victoria | Hace girar la daga | **La bolsa**: no celebra; sopesa la bolsa que le ha robado al rival, sin mirarlo, y se la guarda |
| Derrota | Sentado, abrazado a las rodillas | **Pierde la cara**: de rodillas, tapándose la cara; ya no sostiene la cara de Laia: se queda con su forma verdadera y se mira la mano |

## Qué se conserva

- La estocada a fondo, que es su animación de referencia.
- «Por la espalda» y Forma ajena: encajan con la dirección, porque es el engaño de alguien que calcula.
- La burla que imita al rival, pero hecha con la cara seria: copia la burla del otro sin gracia, como quien demuestra que puede.

## Rodillas

El 26-dic-2026 el usuario vio rodillas dobladas hacia atrás en la propuesta: la pierna de atrás al correr y la rodilla apoyada en la derrota. La regla de `pz` era «la rodilla hacia los dedos del pie», y con el pie de puntillas hacia atrás doblaba la rodilla al revés. Ahora la rodilla va siempre en el lado de delante de la línea cadera-tobillo. Con esta regla no cambia ninguna pose del repertorio actual; solo las de la propuesta. Se comprueba con `node tools/brawl-rodillas-laia.ts`, que también revisa las poses de la propuesta.

## Qué se aplicó (26-dic-2026)

- **Guardia y reposo:** la guardia es la pose «quieto». El reposo, de 360 fotogramas, está casi todo quieto, con una respiración lenta. Comprueba el filo una vez y cambia el peso otra. Ya no hace girar la daga ni se aparta el pelo.
- **Andar:** sin bote, mano a la espalda, daga escondida y paso de 3 px de alto.
- **Correr:** bajo, con la cabeza firme y un bote de 1 px como mucho. El brazo libre va recogido, la daga atrás contra el brazo y la melena estirada.
- **Arranque:** la cabeza no se mueve.
- **Agachado, cumbre del salto y envainar:** la daga va escondida.
- **Golpes de suelo:**
  - el Ligero es el tajo desde el muslo, sin preparación, que para en seco y vuelve a esconderse;
  - el Medio da la vuelta a la daga junto al muslo, sin levantarla;
  - en los golpes con la daga, la mano libre se queda a la espalda;
  - la preparación de los golpes bajos y del de arriba mantiene la daga escondida.
- **Burla:** limpia la hoja entre dos dedos con los ojos cerrados, sin mirar al rival. Antes lanzaba la daga al aire.
- **Lee las intenciones:** es el cebo. Si el rival pica, sube la daga de golpe y le señala.
- **Reacciones:**
  - un golpe fuerte le hace perder la cara durante 4 fotogramas;
  - en el KO va con la forma verdadera todo el rato;
  - al salir del aturdimiento se recompone limpiándose la mejilla, durante 10 fotogramas.
- **Aéreos:** la melena y el abrigo siguen a cada golpe, en dirección contraria, y lo alcanzan al parar en seco.
- **Entrada:** ya estaba ahí, sin cara, y se pasa la mano para ponerse la de Laia.
- **Victoria:** sopesa la bolsa y se la guarda.
- **Derrota:** cae de rodillas y pierde la cara.

## Segunda pasada: aéreos, agarres y giro (27-dic-2026)

El usuario pidió «Haz los aéreos, los agarres y el giro» y pegó una segunda revisión. De ella se tomó solo lo que toca a esas tres cosas.
- **Aéreos:** cada uno despliega el cuerpo a su manera; ya no son la cumbre recogida con otro brazo. La preparación tiene una pose propia: se encoge hacia atrás, se hace un ovillo o mira por encima del hombro. Golpea con el cuerpo entero detrás; por ejemplo, la puñalada aérea va estirada como una flecha y la patada atrás con el tronco volcado. Después para en seco con `recupera()`: la melena y el abrigo, que iban al revés del golpe, lo alcanzan. Los de Ligero tienen cada uno su gesto pequeño. Los de Fuerte con estoque estiran las piernas, y el tajo atrás mira por encima del hombro.
- **Despedido:** pierde el control de la silueta. El tronco se arquea y se retuerce, las piernas van sueltas, los brazos buscan el equilibrio y la melena le cae por delante de la cara.
- **Agarres:**
  - la mano sale de la espalda directa al cuello y la daga sigue escondida;
  - al sujetar le apoya la hoja en el cuello;
  - lanzar adelante es una patada de empuje sin moverse del sitio;
  - lanzar atrás mira primero a donde lo va a tirar;
  - Manos largas roba con la daga en el cuello y sin apartar los ojos;
  - si falla, mira su mano vacía sin perder la calma.
- **Transformación (Forma ajena y burla):**
  - **Al tocarle la cara**, se le borra la suya y asoma la forma verdadera.
  - **El cuerpo pasa al del rival** por filas, de la cabeza a los pies, mientras la caja se estira de sus proporciones a las del otro. La carne tiembla, más a medio camino, y al final se asienta.
  - **Cuándo pasa:** dura 12 ticks al tomar la forma y otros 12 al soltarla, y 8 al empezar y al acabar la burla imitada (`pintarMorph` en `laia-arte.ts`).
- **Giro:** primero frena y vuelve la cabeza hacia atrás (`cabezaAtras`: el mapa de la cabeza reflejado). Después pivota de frente. Por último el cuerpo llega al otro lado, con la melena y el abrigo terminando la vuelta por delante.

## Lo que falta

- Revisar el PDF y el juego a tamaño real y en movimiento.

## Aéreo neutro de Fuerte y dibujos de paso (27-dic-2026)

El usuario dijo «no me gusta que su aéreo medio y aéreo fuerte sean los dos una voltereta, solo que una es más rápida», y también: «sobre todo, que no haya tanto salto entre fotogramas, que se lean bien los ataques y qué está haciendo».
- **Neutro de Fuerte, la media luna:** desenvaina hacia atrás, sube el estoque por encima de la cabeza arqueándose y lo baja en un arco grande por delante, doblándose detrás de él. No gira; el giro queda para la daga (el Medio). La caja de golpe va por encima y por delante, no alrededor (`ESTOQUE_AIRE.neutro` en `datos/personajes/laia.ts`).
- **Brazos en arco:** entre dos poses, el codo y la mano giran alrededor del hombro y el arma gira por el lado corto (`mezclaL` en `laia-estocada.ts`). Antes atajaban en línea recta.
- **Dibujos de paso (`enSecuencia`):**
  - hacia un golpe, dos y muy cerca del destino, para que salga seco;
  - después de un golpe, el golpe aguanta con su estela y solo al final recupera;
  - hacia lo demás, hasta cuatro, con aceleración y frenada.
- **Arranque:** los golpes parten de la pose en que estaba, de pie o en el aire, durante sus 3 primeros ticks. Antes saltaban de golpe a la preparación.
- **Andar más lento de cadencia (27-dic-2026):** el usuario dijo «la animación de caminar es demasiado rápida para la velocidad». La zancada pasó de 24 a 30 px, el apoyo dura la mitad del ciclo y la cadera va 2 px más baja al andar. Son 60 px por ciclo, unos 3,6 pasos por segundo, frente a 5 antes. Si aún se ve rápido, lo que queda es bajar la velocidad de andar, 1,8 px por tick, como se hizo con Cassius. Eso toca el kit.

## Ballesta de mano en lugar de la honda (27-dic-2026)

El usuario dijo «preferiría que en vez de una honda, usara una ballesta de mano». La ballesta de mano está en su ficha.
- **En el juego:** dispara un virote recto y rápido en vez de una piedra en arco. Sigue con 4 virotes, que se recuperan de uno en uno cada 4 s, el mismo daño y el mismo corte de la acción del rival.
- **El dibujo:** la mano libre sale de la espalda y saca la ballesta de dentro del abrigo. Apunta con el brazo estirado y la cabeza firme, y dispara con un culatazo seco hacia arriba que deja la cuerda suelta. Después la guarda. La ballesta es un arma de la mano (`ballestaLaia` en `laia-piezas.ts`), así que se mezcla en los dibujos de paso en lugar de aparecer y desaparecer.

## Forma ajena con todo el elenco (27-dic-2026)

El usuario vio que no podía copiar a Darian: ni el agarre especial ni la burla hacían nada contra él. La lista de formas solo tenía a Torvrena, Cassius y Hooey, los que había cuando se hizo el kit. Ahora están los seis.
- **La lista vive en un solo sitio:** `FORMAS_LAIA` en `datos/personajes/laia.ts`. El kit la recibe de ahí, en vez de tener su propia copia.
- **Una prueba lo vigila** (`tests/brawl-laia.test.ts`, 8c): falla si un personaje de `PERSONAJES` no está en la lista. También comprueba que el agarre especial da la forma y la burla imita a cada uno.
- **Ojos:** Eledar, Darian y Ryn tienen el ojo entero negro con su forma.

## Fluidez comparada con Darian (28-dic-2026)

El usuario pidió comparar a Laia con Darian en cómo camina, la velocidad de la animación, la postura, la fluidez y lo naturales que se sienten, y subirla a ese nivel. Para medirlo se usa `tools/brawl-medir-movimiento.py` sobre grabaciones hechas con `BRAWL_SPRITE=1`, que guardan el sprite solo, sin fondo. La herramienta da, por estado y por golpe:
- el cambio medio por fotograma;
- los tirones;
- los fotogramas congelados;
- el cabeceo.

| | Darian | Laia antes | Laia ahora |
|---|---|---|---|
| Andar: cambio por fotograma / cabeceo | 1,01 / 2 px | 0,21 / 0 px | 0,55 / 4 px |
| Correr: cambio / cabeceo | 1,88 / 6 px | 0,57 / 1 px | 0,83 / 3 px |
| Aéreos de Medio: congelados de 39 | 0-1 | ~22 | 11-15 |
| Aéreos de Fuerte: congelados | 0 | 14-16 | 3-6 |
| Golpes de suelo: tirones (Fuerte abajo) | 11 | 11 | 1 |

Qué cambió:
- **Reposo:**
  - respira continuo;
  - parpadea;
  - el pelo y el abrigo se mecen;
  - hace girar unos grados la daga escondida;
  - los gestos entran y salen suaves.
- **Andar:**
  - se hunde en cada apoyo y el tronco empuja;
  - la daga va y viene;
  - el primer paso sale de la guardia, al parar el peso se asienta y hacia atrás tiene su propio ciclo.
- **Correr:** con bote, y el puño y la melena ondean.
- **Inercia:** la melena y el abrigo siguen al cuerpo con retraso, y al cambiar de estado se parte de la pose anterior (`conInercia`).
- **Dibujos de paso entre claves (`enSecuencia`):** el camino se reparte por todo el hueco, con una curva suave, en lugar de quedarse quieto y saltar. Después de un golpe, la pose para en seco y aguanta el primer tercio con su estela; eso es lo suyo.
- **Tiempo del dibujo con decimales:** los golpes a ritmo lento redondeaban y repetían un fotograma de cada tres.
- **Aéreos:** acabadas sus claves, pasan poco a poco a la pose de vuelo según cómo sube o cae, y esa pose es continua en vez de tres escalones.
- **Rueda, recuperación técnica y esquiva:** ya no son una pose quieta.

## Andar, finales, burla y volteretas (28-dic-2026)

Lo que pidió el usuario:
- **Andar:** dijo que «parece que solo mueve las piernas y tiene la espalda tiesa». Ahora los brazos se balancean al revés que su pierna, con la daga escondida contra el brazo. Los hombros contrarrestan a la cadera y el tronco va algo echado hacia delante. La mano ya no va a la espalda al andar.
- **Medio y Fuerte corriendo, y Fuerte abajo:** se quedaban parados al final. La zancadilla además «rebotaba», porque se recuperaba con una pose de aire. Ahora:
  - se levanta desde una rodilla;
  - los dibujos llegan hasta el final del golpe;
  - el golpe dura algo menos: Medio corriendo de 34 a 30 ticks, Fuerte corriendo de 46 a 41 y Fuerte abajo de 36 a 30.
- **Burla con una forma ajena:** le devuelve la suya, con la transformación de vuelta, y después hace su propia burla.
- **Volteretas:** el juego gira el sprite alrededor de media altura (30 px), justo donde estaba la cabeza en la rueda, que por eso quedaba clavada en el centro. Ahora Laia gira su propio dibujo alrededor del centro del ovillo (`rueda` en `DibujoL`), con una curva que arranca y frena:
  - **la rueda:** se agacha, se enrolla, gira y se despliega;
  - **la voltereta del doble salto:** se recoge, gira y se estira para caer;
  - **la recuperación técnica:** usa la misma rueda.
- **Melena:** tiene una onda que baja por ella con el tiempo, más rápida cuanto más rápido va. En el aire, el abrigo ondea.
