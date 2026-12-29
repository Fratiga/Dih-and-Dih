# Torvrena: plan de animación (2-dic-2026)

Plan del usuario para que Torvrena sea un personaje visualmente terminado, con todo el kit coherente, no solo «todos los ataques con sprites». Criterios en el [estándar artístico](estandar-artistico.md); revisión en el [control de calidad](control-de-calidad.md).

## Regla de los vecinos
Cada movimiento nuevo se prueba **solo y conectado con sus movimientos vecinos**: de dónde se puede llegar a él (reposo, andar, otro golpe, una cancelación) y a dónde sale (reposo, andar, el siguiente golpe). Se graba la cadena entera en el juego y se revisa la transición cuadro a cuadro. Así no se acumulan animaciones bonitas que luego no encajan entre sí.

## Orden
El reposo y el desplazamiento van pronto, no al final: dan la coherencia visual de todo el personaje. Después, ataques y especiales.

1. **Cerrar el arpón de caza** (salida A2b del fuerte, [torvrena-fuerte-salidas.md](torvrena-fuerte-salidas.md)): intermedios, transición desde el fuerte, lanzamiento y recuperación, continuidad de los dos brazos. *Hecho el 2-dic-2026, pendiente de que el usuario lo juegue.*
2. **Reposo:** pose de respiración con peso, personalidad y presencia; que no parezca congelada. Quita el salto al arte antiguo al final del fuerte y del arpón de caza. *Hecho el 2-dic-2026* (`dibujoReposo` en arte/torvrena-fuerte.ts):
   - es la guardia del fuerte, respirando en escalones de un píxel (pecho, hombros, cabeza y hachuela; la cadera y los pies, quietos);
   - la cola se mece despacio y cada 6 segundos le da una calada al puro y suelta una bocanada;
   - si llega desde la guardia del fuerte o del arpón de caza, la bocanada de esa guardia sigue subiendo y se deshace;
   - la cadena del arpón sale de la mano en la cadera.
3. **Desplazamiento:** caminar, correr, frenar y cambiar de dirección. Especial atención a cómo lleva la hachuela. *Hecho el 2-dic-2026* (`dibujoAndar`, `dibujoCorrer`, `dibujoFrenar` y `dibujoGirar`; guion `node tools/brawl-grabar.mjs desplazamiento`):
   - **La hachuela** va siempre al hombro, como en el reposo, rebotando con cada paso y con retraso. Así no cambia de sitio entre el reposo, el andar y la carrera.
   - **Al correr** se inclina hacia atrás. **Al frenar**, la inercia se la levanta del hombro y la aguanta en alto antes de devolverla.
   - **Los pies apoyados no patinan:** el ciclo va atado a la distancia recorrida.
   - **Andar:** tres cuartos, pesado, con zancada larga y cadera que baja en la pisada.
   - **Correr:** de perfil, volcada, con el talón de atrás que sube antes de que la rodilla vaya adelante.
   - **Frenar:** cuando suelta la carrera y sigue deslizando (es el estado de reposo con velocidad), se echa atrás clavando el pie y levanta polvo.
   - **Girar:** derrape y media vuelta de frente, con la hachuela por encima de la cabeza.
   - **La falda al dar el paso:** se apoya en unos muslos normalizados (`muslosFalda`); con los de verdad se rompía al cruzarse las piernas.
   - **Arranque de la carrera:** de tres cuartos a perfil, en sus primeros 6 fotogramas.
4. **Saltos y aire:** despegue, ascenso, caída, aterrizaje; ataques aéreos y su recuperación. *Hecho el 2-dic-2026*:
   - agachada, impulso, subida, cumbre, caída, voltereta del doble salto, esquiva aérea, indefensa y aterrizaje;
   - los quince aéreos, con giros de cuerpo entero.
5. **Ataques normales:** todos los golpes de suelo y aéreos, con sus retornos y transiciones. *Hecho el 2-dic-2026*:
   - golpes de suelo: ligero, medio, ligero abajo, medio abajo, fuerte abajo, antiaéreo y carrera;
   - los golpes agachados terminan con un dibujo de incorporarse.
6. **Especiales:** arpón normal, trampa, Cacería y el resto del kit, con sus variantes visuales. *Hecho el 2-dic-2026*:
   - arpón, tirar de la cadena, estudiar, escalada y trampa, y sus versiones en el aire;
   - agarre, sujetar, los cuatro lanzamientos, los tres golpes al agarrado y el arpón clavado;
   - el ataque al levantarse y la Cacería.
   - **Arpones que le quedan:** van atados en horizontal a la cintura, por detrás, en todos los dibujos nuevos y según los que le queden (`usarArpones`). Antes probé dos sitios que no funcionaron:
     - por encima del hombro, las puntas se confundían con el puro y con la hoja;
     - con astas gruesas y juntas, parecían un bloque de madera.
7. **Reacciones y estados:** bloqueo, recibir daño, lanzamiento, aturdimiento, caída, levantarse y KO. *Hecho el 2-dic-2026*:
   - cubrirse y encajar, guardia rota, esquiva y rodar;
   - golpeada y despedida;
   - tumbada, despegarse del suelo, sentada, de rodillas e incorporarse;
   - recuperación técnica, agarrada, atrapada, parada en seco y rebote.
   - El KO no se dibuja: es cuando ya ha salido de la pantalla.

## Cómo está hecho
- **El fuerte, el arpón de caza, el reposo y el desplazamiento:** en `arte/torvrena-fuerte.ts`.
- **El resto del repertorio:** en `arte/torvrena-repertorio.ts`. Ahí cada dibujo es una pose de cuerpo entero descrita con sus puntos y dibujada con las mismas piezas que el fuerte, y cada golpe es una lista de claves (fotograma de inicio y pose) alineada con sus cajas.
- **Las coletas** nacen siempre de la cabeza de la pose.
- **La falda** se apoya en los muslos de verdad. Solo al dar pasos con las piernas cruzadas se apoya en unos normalizados.
- **Revisión:** cada tanda se graba con su guion en `tools/brawl-grabar.mjs` y se revisa cuadro a cuadro ampliada.
- **Hoja de evaluación en PDF:** `python tools/brawl-pdf-torvrena.py <carpeta> <salida.pdf>`. Usa las grabaciones de los guiones (cada fotograma lleva el nombre de su dibujo, desde `brawl.dibujo`). La primera se hizo el 2-dic-2026: 182 páginas, 156 animaciones, 3758 fotogramas y 146 dibujos.

## Segunda pasada (8-dic-2026)
- **Intermedios automáticos:** entre cada dos poses clave de un golpe, uno o dos dibujos intermedios (`mezcla`, más cerca de la pose de destino).
- **Movimiento secundario:** las coletas, la cola y el vuelo de la falda siguen el movimiento del cuerpo con retraso (`usarViento`).
- **Cargas:** tiembla al cargar y el humo sube animado.
- **Giro:** se gira quieta o andando.
- **Golpes recibidos:** golpe flojo, de frente o por la espalda, decidido una vez por golpe. La tumbada cae del lado hacia el que salió volando.
- **Andar y correr:** menos agachada y con más impulso; la cadera se balancea al andar.
- **Momentos de partida:** entrada durante la cuenta atrás, victoria y derrota, con paso suave entre sus poses. Se graban con el guion `momentos`.
- **Estelas:** siguen el filo, no el mango. Se calculan del filo de la pose anterior al de la actual.
- **Nuevos dibujos:** colgada del borde, trepar, salto en pared, golpes hacia arriba, batazo y la cuerda de la escalada.
- **Revisión:** cajas de golpe comprobadas con el guion `cajas` (los golpes con las cajas a la vista).
- **Falta:** la burla, que el juego no tiene botón para ella.

## Tercera pasada: calidad (8-dic-2026)
Diagnóstico de las 177 animaciones del PDF (69 movimientos distintos): 43 correctos, 23 pulibles y 3 deficientes. Se corrigió todo en una sola pasada, sin tocar la jugabilidad (velocidades, cajas, duraciones ni ventanas).

- **Giro de la carrera** (`dibujoGiro`, 8 fotogramas):
  - de la carrera al derrape hay un dibujo de paso;
  - derrape con el talón clavado (2 fotogramas, mientras aún desliza);
  - pivota sobre ese pie, de frente a la cámara y con la hachuela por detrás de la cabeza;
  - sale mirando al otro lado (en espejo), empujando con el mismo pie.
  - El ciclo de carrera empieza (`INICIO_CARRERA`) con el pie que pivotó detrás, así que el arranque sigue sin saltos.
  - Al terminar el giro no se vuelve a girar (antes salía también el giro sin carrera).
- **Giro sin carrera** (`dibujoSeGira`): mirando aún al lado de antes, de frente y llega a la guardia.
- **Arranque** (`dibujoArranque`): el cuerpo pasa de tres cuartos a perfil según lo recorrido; las piernas ya son las del ciclo de carrera, así que el pie que empuja no patina.
- **Correr y andar:** más peso. Al correr se hunde 2 px en la pisada y se vuelca; al andar baja 1 px al apoyar. La hachuela rebota con más retraso.
- **Frenazo:** al parar asienta el peso y baja la hachuela al hombro (`ASIENTA`) antes del reposo.
- **Agachada:** más baja y encorvada. Al agacharse y al levantarse (de la agachada o del aterrizaje) hay un dibujo de paso.
- **Salto:** sube estirada con las piernas atrás y cae abierta buscando el suelo, con un dibujo de paso entre sube, cumbre y cae.
- **Carga máxima del fuerte** (`usarCarga`) y cargas del fuerte abajo y del batazo (`esfuerzoPose`): se hunde por tramos, contiene el aire, aprieta el mango y la cola da latigazos. Sin carga es la pose de siempre.
- **Estados sostenidos** (`ciclo`):
  - agarrada: empuja, tira para soltarse y patalea;
  - atrapada: tira del pie, lo mira y da un tirón;
  - indefensa: manotea;
  - colgada: el tirón al agarrarse y luego se balancea;
  - estudiar desde arriba: respira.
- **Aéreos que no se leían:**
  - cabezazo: el cuerpo entero detrás de la cabeza;
  - patada: la pierna cercana, por debajo de la falda;
  - revés ligero: la hachuela por delante y el puño solo detrás;
  - revés fuerte: brazo y hoja estirados atrás, estela por encima;
  - pomo abajo: el puño por debajo de todo.
- **Agarres:**
  - lanzar adelante: carga, empujón con todo el cuerpo y vuelta;
  - lanzar arriba: carga, se estira y lo mira subir;
  - agarre que falla: se pasa de largo y se rehace;
  - el brazo de la hachuela sigue al hombro al alcanzar, fallar, sujetar y cargar los lanzamientos: se quedaba en el sitio de la guardia, tieso y separado del cuerpo (lo vio el usuario);
  - pomo, rodillazo y arpón: se ven por encima o por delante del agarrado.
- **Suelo:**
  - fuerte abajo: recupera la hachuela agachada (`FA_RECOGE`), sin pasar por la carga del medio abajo;
  - batazo: el seguimiento rodea el hombro y vuelve a la guardia (`BAT_ASIENTA`).
- **Entrada, victoria y derrota:** van con su propio reloj, porque el de la partida está parado.
  - Entrada: respira y el humo sube.
  - Victoria: remata, respira, sacude dos veces y suelta la bocanada.
  - Derrota: jadea y se hunde más.
- **Sin tocar, a propósito:**
  - el ataque al levantarse: usa el barrido del medio abajo, que es el mismo gesto;
  - la patada agachada: se lee bien ampliada;
  - el KO: sigue con el arte antiguo, porque ya está fuera de la pantalla.
- **Pendiente:** las mandíbulas de la trampa las dibuja el escenario donde se plantó la trampa, que puede quedar a unos 20 px de los pies. Para cerrarlas sobre el pie, el arte necesita saber dónde está la trampa.

## Cierre (9-dic-2026)
El usuario aprobó el PDF de la tercera pasada. Se añadieron:
- **la burla**, con botón propio: se cruje el cuello, como en sus esperas del arte antiguo (pedido del usuario);
- **las mandíbulas de la trampa**, cerradas en el tobillo del pie atrapado. El chasquido de la trampa sale ahora en sus pies;
- **el KO**, en el estilo nuevo (vueltas de despedida).

**Torvrena queda cerrada** como mínimo de calidad para el resto del elenco. Lo aprendido está en la [guía de animación](guia-de-animacion.md).

## Efectos de ataque (28-dic-2026)

El usuario: «dale efectos a Torvrena igual» que a Cassius. Son todos sus ataques, legibles y propios de ella, con la regla de Darian: la caja de golpe, un poco más grande que el efecto. El vocabulario es el de la cazadora de la hachuela de carnicero, los arpones con cadena y las trampas de mandíbula: hierro con el filo blanco, chispas de metal, eslabones y grava del suelo. Nada de sangre (Darian), plata (Ryn) ni polvo de tebeo (Cassius). Código en `arte/torvrena-efectos.ts`.

- **Golpes con caja.** Se ve el rastro de lo que golpea (tabla `GOLPEA`) solo mientras pega, recortado a las cajas del golpe metidas 2 px. Las cajas de Torvrena van a lo largo de la trayectoria, así que el efecto sigue el golpe entero sin salirse de la zona que hace daño.
  - **Tajos de la hachuela:** media luna de acero azulado alrededor del hombro, con el filo blanco. Del gris de la hoja no se distinguía. Acaba antes de la hoja, para no taparla, y lleva rayas de velocidad, chispas y grava si toca el suelo.
  - **Estocadas hacia arriba:** la punta.
  - **Pomo, puño y revés:** cruz de rayas y chispas.
  - **Patadas, coz y pisotón:** grava.
  - **Embestida y cabezazo:** dos arcos de golpe sordo.
- **Arpones** (lanzar, tirar de la cadena, escalada, arpón de caza, a quemarropa y los tres de la Cacería): eslabones que salen de la mano y un chasquido de chispas.
- **Trampa:** el hierro golpea el suelo.
- **Lanzamientos:** el rastro de los brazos.
- **El fuerte** (`torvrena-fuerte.ts`): la historia del filo sale de su propia secuencia (`hojas`). Del Tirón al Seguimiento, los arcos blancos genéricos del fondo se sustituyen por el suyo; el dibujo del cuerpo no cambia.
- **Al acertar** (`render/efectos-px.ts`; sustituyen al impacto genérico y al «corte» blanco que llevaba):
  - `tajoTorvrena` y `tajoTorvrenaFuerte`: tajo de hierro con chispas;
  - `golpeTorvrena`: golpe sordo con grava;
  - `garfioTorvrena`: eslabones y chispas, cuando acierta un arpón.

**Qué golpea de verdad.** Los nombres de las poses activas lo dicen: el ligero abajo es una patada y el aéreo abajo un pisotón, aunque los datos los cuenten como cortantes.

**Cajas ampliadas al dibujo** (`tools/brawl-cajas-torvrena.ts`). Donde la hoja o la bota dibujada se salía de la caja, la caja se amplió para envolver su recorrido activo con 5 px de margen, sin encoger ninguna. Pasó en el ligero, el medio abajo, aire neutro, aire adelante, aire atrás ligero, aire neutro fuerte y aire atrás fuerte. Al medio solo se le subió la caja: su alcance horizontal se queda, por la prueba de fallo y castigo de `tests/brawl-combate.test.ts`, y su efecto sigue el centro de la hoja. A la estocada aérea hacia arriba se le bajó la segunda caja. El antiaéreo y el arco hacia arriba fallan un solo tick y se quedaron.
