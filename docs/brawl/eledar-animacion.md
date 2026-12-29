# Eledar: animación

Se trabaja siguiendo la [guía de animación](guia-de-animacion.md), §6. Kit aprobado el 24-dic-2026 en [juego-de-pelea.md](../juego-de-pelea.md).

## 1. Quién es y cómo se mueve

Eledar es un semielfo alto y delgado (1,82 m) que lee el tarot. Pelea como un mago de salón: con las cartas entre los dedos, giros de muñeca y la sonrisa ancha de quien ya sabe cómo acaba la tirada (aunque no lo sepa). No es torpe como Cassius ni pesado como Torvrena. Es ligero, elegante y teatral. Cada golpe termina con un pequeño gesto de lucimiento.

- **Peso:** medio-ligero. Se hunde poco al pisar y gira sobre las puntas.
- **Ritmo:** rápido de manos y tranquilo de cuerpo. La anticipación está en la muñeca, que se arma hacia atrás, y el golpe sale de un latigazo del brazo.
- **El mazo siempre en la mano lejana,** pegado al pecho, como un mago. La mano cercana es la que saca, lanza y corta con las cartas.
- **Secundario:** los faldones del abrigo (con retraso y se abren al girar), la capucha caída sobre la espalda, el mechón de la frente y, al lanzar, la estela del color del palo.
- **Siempre** (la ilustración de referencia que mandaste el 24-dic-2026, guardada en `assets/rosterimagenes/Eledar-referencia.webp`, fuera de git como los retratos):
  - el pelo castaño oscuro, peinado hacia un lado, con un mechón caído sobre la frente;
  - las orejas de elfo, largas y en punta;
  - los ojos gris azulados;
  - la sonrisa ancha, con un colmillo;
  - la camisa blanca abierta, con botones, y un medallón de oro redondo colgado de una cadena;
  - el abrigo largo azul petróleo oscuro con estrellas y lunas crecientes blancas, de cuello alto, con la capucha caída sobre el hombro y forrada en gris lavanda;
  - el cinturón de cuero marrón con hebilla y una faja de rayas azules y blancas que cuelga de la cintura;
  - los guantes de cuero marrón.
- **Las cartas:** el dorso azul oscuro con un marco blanco. La que lanza brilla en azul, con el dibujo en línea blanca.
- **Los colores de los palos:** la carta es siempre azul con marco blanco, como en la referencia. El palo se ve en el símbolo del centro y en el color de la estela: Bastos naranja (fuego), Copas azul claro (agua), Oros dorado (vida) y Espadas violeta (rayo).

## 2. Animación de referencia: Lanzar carta

Es el golpe que más lo define (tu decisión del 24-dic-2026). Cuatro poses clave, cada una con su silueta:

| Pose | Silueta | Qué comunica |
|---|---|---|
| Saca | Alta y estrecha, vertical | Saca la carta del mazo con un giro de dedos, a la altura del hombro: el truco empieza |
| Arma | Compacta y enroscada, el brazo cruzado por el pecho | La muñeca se arma hacia atrás, el peso en la pierna de atrás |
| Lanza | Una línea larga hacia delante, del pie de atrás a la mano | Latigazo: el brazo se suelta entero y la carta sale con la estela de su palo |
| Remate | Abierta, el brazo estirado con los dedos abiertos | «¿Lo has visto?»: el gesto de mago que termina el truco |

Se revisan en la página local `concepto-eledar.html`, con su propio visor (puerto 5193). Las piezas de dibujo son suyas (`app/src/brawl/arte/eledar-piezas.ts`), y la pose y el lanzamiento están en `app/src/brawl/arte/eledar-lanzar.ts`. La técnica de poses, contorno y revisión es la común.

![Las cuatro poses de Lanzar carta](referencias/eledar-lanzar-4-poses.png)

*Saca, arma, lanza y remate. Arriba a ×4; abajo, a tamaño real del juego y a ×2. La carta va con el palo de Bastos (estela naranja).*

Correcciones del primer borrador (24-dic-2026), revisado a ×4 y ×8:
- **La sonrisa ancha,** su seña, era una rayita y no se leía. Ahora es grande, con los dientes de arriba y el colmillo.
- **La boca tapada:** con la cabeza pegada a los hombros, el brazo que lanza pasaba a la altura de la barbilla. Le alargué el cuello (es esbelto) y aparté los codos de la cara.
- **En «Saca»,** la carta le tapaba la cara. Ahora la enseña delante del hombro.
- **La camisa blanca** quedaba tapada por el brazo cercano. Ahora asoma el cuello de la camisa, abierto, bajo la barbilla.
- **El medallón:** la cadena larga y amarilla parecía una llave. Ahora la cadena es corta y oscura, y se ve el disco redondo.

Segunda ronda (24-dic-2026), por lo que señalaste:
- **«Está demasiado de perfil»:** ahora cada pose tiene su vista, con la regla de giro del estándar artístico. Saca y Remate van de tres cuartos de frente, de cara al público como un mago; Arma, con el pecho entero a la cámara; Lanza, casi de perfil en el latigazo. En tres cuartos el torso se ensancha, la camisa, el medallón y la hebilla quedan en el centro del pecho, se ven las dos solapas y los dos ojos, y el hombro cercano pasa al lado de atrás.
- **Las piernas:** eran finas, iban juntas y con unas botas enormes, y el abrigo largo del mismo índigo las tapaba como una túnica. Ahora nacen separadas de la cadera, son más gruesas, el pantalón es ciruela grisáceo, las botas empiezan justo encima del tobillo y el abrigo llega a medio muslo, abierto entre las dos piernas.
- **Los colores, tomados de tu ilustración y más morados:** piel rosada (#f8b8c7) con sombras malva y magenta, pelo castaño oscuro que la luz vuelve violeta, abrigo índigo con luces lavanda, forro de la capucha pervinca, camisa blanca con sombras rosa lavanda y ojos gris violáceo.
- **Los ojos:** con los dos ojos, la ceja, las pestañas y el mechón se hacía un antifaz oscuro. Ahora el ojo lleva su blanco y un iris más claro, y el mechón no llega a los ojos.

Tercera ronda (24-dic-2026): en «Lanza» y, un poco, en «Remate», las piernas seguían raras. La rodilla de atrás doblaba hacia atrás y la de delante hacia delante, y se abrían en arco, como de vaquero. Ahora las dos rodillas miran hacia delante, adonde mira él. En «Lanza» la pierna de atrás va casi estirada, en diagonal, y es la que da la línea larga del latigazo.

Cuarta ronda (24-dic-2026): «la cara se ve rara en todos los frames». Comparada con las de Torvrena y Cassius, que tienen pocos rasgos pero rotundos, fallaban varias cosas:
- **Los ojos:** eran pequeños y grises, y no se leían. Ahora son oscuros, gris azulado, con un brillo blanco y las pestañas encima, separados por el puente de la nariz (juntos, las pestañas hacían una barra de lado a lado).
- **Las cejas:** van cada una sobre su ojo, y el mechón ya no baja hasta ellas.
- **La mejilla:** la sombra de detrás era una mancha malva que parecía barba, y había un píxel suelto que parecía un grano. Ahora la sombra es solo una línea en la mandíbula.
- **La boca:** el bloque oscuro de debajo de los dientes se ha quedado en una sonrisa con una sola fila de dientes y el colmillo.
- **La nariz:** se marca con una sombrita debajo.

Quinta ronda (24-dic-2026):
- **La boca del remate se veía enorme:** de tres cuartos usaba el ancho de perfil. Ahora se estrecha y se centra bajo la nariz.
- **El pelo, como en la ilustración:** volumen arriba peinado hacia atrás, un remolino que sobresale sobre la frente, puntas sueltas en la nuca, una patilla corta, el mechón cayendo en dos puntas y luces y sombras siguiendo el peinado. Antes era un casco liso. La oreja va ahora por encima del pelo, para que el pelo nuevo no la tape.

Sexta ronda (24-dic-2026): «se ve re deforme aún». El fallo era de construcción: la cabeza estaba hecha con polígonos que se estiraban según la vista, y salía ancha y plana, como un ladrillo, con los ojos pegados sobre un perfil y el pelo como una tapa. Ahora está dibujada a mano, píxel a píxel, en un lienzo pequeño y girada entera, con la misma técnica que la de Torvrena pero con su propio diseño:
- **De tres cuartos:** la cara alargada, con la mandíbula estrecha y la barbilla en punta; los dos ojos oscuros con su brillo; las cejas, la de delante levantada; la nariz que asoma por delante y su sombra; y la sonrisa con los dientes, el colmillo y las comisuras hacia arriba.
- **De perfil:** con su nariz, su barbilla y la nuca corta.
- **En las dos:** el pelo con volumen, el remolino que sobresale y el mechón en dos puntas, y la oreja larga de elfo por encima del pelo.

Séptima ronda (24-dic-2026): el pelo, con las referencias que mandaste (seis dibujos suyos). La cara se queda como estaba. Lo que comparten las referencias y ahora tiene, dibujado fila a fila en las dos vistas:
- **Ondulado y con volumen:** dos rizos en el contorno de arriba y luces en arco que siguen las ondas.
- **El mechón grande:** sale de la raya, cruza la frente, con su luz por encima y su sombra debajo, y se curva en gancho por delante, por encima de la ceja sin taparla.
- **Un mechón sobre la sien** y **la nuca corta, con puntas.**

La primera prueba se iba a tupé y alargaba la cabeza; quedó una fila más baja, con el gancho fino.

Octava ronda (25-dic-2026): «no se parece». En la séptima lo había peinado hacia atrás, con volumen y un gancho, y en todas tus referencias el pelo cae hacia delante:
- **Flequillo largo:** sale de la raya, en el lado de atrás, cruza la frente en diagonal y baja hasta la ceja.
- **El mechón grande:** cae sobre el lado del ojo de delante, con la punta junto al rabillo, sin taparlo.
- **El mechón de la sien:** cuelga delante de la oreja hasta la mejilla.
- **Arriba, redondeado,** sin tupé, y **la nuca corta.**

Novena ronda (25-dic-2026): «sigue sin parecerse». Esta vez reduje tu ilustración al tamaño real de la cabeza del sprite y la reflejé, porque en ella mira a la izquierda y en el juego mira a la derecha. Las dos veces anteriores había colocado la raya y el flequillo al revés. Copiando esa silueta:
- **La raya** va en el lado de la cara, con la frente despejada en ese lado.
- **El pelo** se peina hacia atrás, hacia la oreja, y por ese lado baja hasta la mejilla y sobresale con unas puntas por detrás.
- **Un mechón** baja por el centro de la frente hasta el ojo cercano.

Estado (25-dic-2026): las cuatro poses, aprobadas por el usuario («adelante»).

## 3. Intermedios y temporización

Las poses son datos (puntos del cuerpo) y los intermedios salen de mezclarlas (`mezclaE` en `arte/eledar-lanzar.ts`), como en Cassius. Los intermedios van más cerca del destino: el movimiento arranca rápido y llega seco. Fotogramas a 60 por segundo, 34 en total:

| Tramo | Fotogramas | Dibujos |
|---|---|---|
| Saca | 0-8 | dos intermedios desde la guardia (1-2); saca la carta y la hace girar entre los dedos, cambiando de ángulo cada dos fotogramas, con destellos (3-8) |
| Arma | 9-13 | dos intermedios (9-10); se enrosca un píxel más en cada fotograma, como un muelle (11-13) |
| Lanza | 14-17 | la suelta en el 14 (en el juego, el proyectil sale ahí): la carta vuela a 8 px por fotograma con una estela corta del color de su palo, y el brazo se queda estirado |
| Remate | 18-27 | un intermedio (18); el «¡tachán!», con los destellos girando alrededor de la mano y respirando un píxel (19-27) |
| Vuelta | 28-33 | dos intermedios de vuelta a la guardia |

El paso de «Arma» a «Lanza» es de un solo fotograma: es el latigazo, seco a propósito.

![La secuencia completa](referencias/eledar-lanzar.gif)

*Guardia, el golpe con una carta de Bastos, guardia, el golpe con una de Copas y guardia.*

La estela iba de la mano a la carta y parecía un palo de billar. Ahora es corta y va solo detrás de la carta.

**La boca** (25-dic-2026, el usuario: «me preocupa que esté sonriendo con esa cara de bobo más de lo necesario»): de normal lleva la boca seria, una línea corta como la de «Arma» (la media sonrisa no te gustó). La sonrisa ancha con los dientes queda para el final, cuando se luce en el remate.

Aprobada por el usuario («Ok ahora sigue si», 25-dic-2026). Con la boca: seria de normal y la sonrisa ancha solo en el remate.

## 4. El personaje entero (25-dic-2026)

Eledar ya se puede elegir en el Brawl (índice 6 en PERSONAJES, retrato en el elenco).

- **Reglas:** `app/src/brawl/sim/kit-eledar.ts` (la tirada, los cuatro palos, Lanzar carta, Carta roja, el zorro y el Fuego
  fatuo, Paso brumoso, Mulligan, Afortunado, Toque vampírico y La Estrella). Datos en `app/src/brawl/datos/personajes/eledar.ts`.
  Pruebas: `node tests/brawl-eledar.test.ts` (39).
- **Arte:** `arte/eledar-repertorio.ts` (todas las poses, con su descripción), `arte/eledar-arte.ts` (el puente con el
  juego) y `render/eledar-efectos.ts` (cartas que vuelan, el zorro, la Carta roja en el suelo, el cielo de La Estrella y la
  mano en el marcador: cinco cartas con el color de su palo, las figuras con filete dorado, el zorro y la suerte).
- Lanzar carta usa la secuencia aprobada tal cual; en el juego la carta que vuela es el proyectil, así que el dibujo no la repite.
- **Grabar:** `node tools/brawl-grabar.mjs eledar-<guion>` (reposo, desplazamiento, golpes, suelo, kit, aire, aereos,
  aereos-contacto, reacciones, momentos). Hoja de evaluación: `node tools/brawl-textos-eledar.ts > <carpeta>/textos.json` y
  `python tools/brawl-pdf-eledar.py <carpeta> docs/brawl/eledar-evaluacion.pdf` (no se sube: pesa 45 MB).

Corregido al revisarlo grabado: tumbado (salía boca abajo con las piernas en el aire; ahora de espaldas y plano), la Carta
roja (se lanzaba por arriba; ahora por lo bajo, y la carta sale de la mano), el zorro (marrón apagado; ahora claro, con halo
y una llamita en la cola), la victoria y la derrota (la mano tapaba la cara) y la entrada (las cartas no se movían).
El dibujo de la entrada, la victoria y la derrota no cambiaba porque el reloj de la partida está parado en esos momentos:
el caché del dibujo cuenta también el momento.

Los trucos (25-dic-2026, pedido del usuario): Rayo de escarcha y Crear fogata con Medio en los especiales, sin gastar
carta. Poses «Rayo de escarcha: arma» / «Rayo de escarcha» (dos dedos estirados, perfil al soltar) y «Crear fogata: arma» /
«Crear fogata» (llamita en la palma y la mano volcada hacia el suelo). En el mundo, el rayo de hielo y la hoguera, que es
solo fuego, sin leña (el usuario pidió quitar los troncos).

Velocidad (26-dic-2026, el usuario: «animaciones excesivamente rápidas» y «mueve las piernas demasiado rápido para la
distancia que recorre»):
- El ciclo de andar y correr sale de la zancada (zancada / fracción de apoyo, como Laia): 40 px andando y 75 corriendo.
  Antes era 34 y 26; corriendo, las piernas iban casi tres veces más deprisa que el cuerpo y los pies patinaban.
- Poses que parpadeaban, ahora sostenidas: el Mulligan (9 fotogramas cada mano, antes 5), Afortunado (8, antes 4), la
  pirueta del doble salto (una sola vuelta), el remolino aéreo (una vuelta, antes dos), salir despedido y el KO (se abre
  y gira una vez hasta quedar con las piernas arriba, antes alternaba cada 5), el indefenso (14, antes 6) y la guardia
  (ya no tiembla un píxel cada 4 fotogramas).

## 5. Correcciones de la primera evaluación (28-dic-2026)

La evaluación del PDF pedía más actuación del cuerpo, transiciones con inercia y variedad entre ataques.

- **Transiciones** (`enSecuencia`, con la clave del golpe en `IMPACTO`): hasta el golpe, cada pose se sostiene
  tensándose un poco hacia la siguiente y salta a ella; desde el golpe, la pose aguanta unos fotogramas y el cuerpo
  sigue con inercia, frenando, hasta la guardia. Antes se quedaba quieto y volvía a la guardia de golpe.
- **Reposo:** barajar es una acción con las manos (junta, corta, deja caer las cartas de canto alternando las mitades,
  hace el puente y cuadra el mazo con dos golpecitos) y mirar la carta tiene pausa, un leve asentir y una reacción
  (barbilla alta y guiño).
- **Aéreos:** el ligero se queda corto (80 % del recorrido) y el fuerte se compromete más (125 %); al terminar no se
  quedan en la cumbre, pasan a la pose del salto según cómo cae. Al conectar, el cuerpo se adelanta un píxel.
- **Golpes:** el Golpe certero tiene seguimiento (la estocada termina volcada hacia delante antes del lucimiento); el
  antiaéreo baja los talones y los brazos en vez de usar una pose de salto; el agarre fallido se pasa de largo.
- **Especiales:** la niebla del Paso brumoso se junta donde va a salir y luego recupera el equilibrio; las cartas del
  Mulligan vuelan de una mano a la otra; la escarcha se junta en los dedos antes del rayo; la llama de Crear fogata
  crece en la palma y cae al sitio de la hoguera; Afortunado tiene manipulación, espera, carta al fondo y guiño; tras la
  Carta roja mira dónde cae.
- **Desplazamiento:** al andar, los hombros giran a contrapeso y el mazo bota con el paso; al correr, el mazo también
  bracea; el giro y la esquiva aérea tienen entrada y salida.
- Lanzar carta no se ha tocado: es la secuencia de referencia que aprobó el usuario.

Después, dos peticiones del usuario (28-dic-2026):
- **«Tiene la cara muy de póker en todas las animaciones»:** caras nuevas en las piezas (media sonrisa pícara con una
  comisura arriba, boca en «o», ceja alzada y ceja fruncida) y una cara para cada pose (`CARAS` en el repertorio). La
  guardia sigue seria; al prepararse y en los trucos, pícaro y chulesco; al golpear con esfuerzo, el ceño fruncido o la
  boca abierta; al lucirse, la sonrisa ancha o un guiño; al recibir, sorpresa y dolor.
- **Más protagonismo para la carta en Lanzar carta:** entre los fotogramas 3 y 8 la alza junto a la cara («1b. Enseña la
  carta») y enseña el anverso con su palo al público, con un destello que recorre la esquina. La carta sigue saliendo en
  el fotograma 14.

Segunda parte de la evaluación (reacciones, estados y momentos; 28-dic-2026):
- **Aterrizajes** según el último aéreo (`ATERRIZAJES`, se apunta en `anotarEstadoE`): adelante sigue proyectándose,
  atrás da un paso atrás para no caerse, desde arriba llega casi recto bajando los brazos y desde abajo cae a plomo con
  la mano en el suelo. Después se funde poco a poco con el agachado, sin quedarse quieto.
- **Cubrirse** con el cuerpo (rodillas dobladas, pies abiertos, hombros cerrados) y, al encajar, el tronco cede y el pie
  de atrás aguanta. **Guardia rota:** primero revienta el escudo (brazos despedidos, cartas volando) y luego el mareo.
- **Tumbado** con vida: rebota al caer, se asienta, respira y alza la cabeza para buscar una carta. **Levantarse** funde
  cada fase con la siguiente.
- **Agarrado:** tiran de él (el tronco se va hacia delante, el pie resbala) y él tira hacia atrás afirmando el pie.
  **Rebote:** el choque le dobla hacia atrás desde la cintura antes de trastabillar.
- **Indefenso:** brazos arriba por la caída, la cabeza colgando y las piernas desparejas, con los ojos cerrados; ya no
  parece una pose de espectáculo.
- **Paso brumoso:** la niebla se le deshace encima al salir y recupera el equilibrio con los brazos antes del aire.
- **Entrada:** reparte cartas al público con un barrido del brazo (dos veces), la reverencia baja, florea la mano y
  sube, y mira la carta de arriba antes de la guardia. **Victoria:** abre el abanico, cambia el peso girándolo y termina
  con una pequeña reverencia. **Derrota:** derrumbado, con los hombros caídos, y suspira.

Tercera ronda (29-dic-2026, evaluación del PDF corregido y el usuario):
- **Andar:** «camina muy rápido para lo poco que se mueve». Con la cadera alta la pierna solo llegaba a zancadas de
  22 px y daba casi 5 pasos por segundo. Ahora anda con las rodillas algo dobladas y la cadera 1,5 px más baja: zancada
  de 26 px, unos 3,7 pasos por segundo (como Laia), sin tocar la velocidad del juego. Los faldones se mecen con el paso.
- **Reposo:** juega con una carta en la mano suelta (la gira con la muñeca, la cabeza la sigue) en dos ratos de largos
  distintos, para que no parezca periódico; el abrigo se queda atrás cuando cambia el peso.
- **Guardia:** respira con tensión mientras aguanta. **Parado:** la parada le echa atrás (el brazo rebotado hacia arriba,
  los ojos muy abiertos) y tiembla sin poder moverse. **Agarrado:** forcejea en tres tiempos (le arrastran, tira hacia
  atrás, se retuerce para zafarse por debajo). **Tumbado:** alza más la cabeza y estira más la mano hacia la carta.
- **Aterrizajes:** la pose de la dirección se mantiene en parte hasta el final, en vez de acabar todos en el mismo agachado.
- **Fuego fatuo:** la chispa del chasquido baja de los dedos hasta el zorro y lo enciende. **Victoria:** al cambiar el
  peso, las cartas saltan de una mano a la otra.
- En la hoja de evaluación, los fotogramas negros del final de «salir despedida» son el personaje fuera del recorte de
  la cámara del grabador (vuela fuera de la zona grabada); no es un fallo del dibujo.

Pendiente de tu evaluación con el PDF.

