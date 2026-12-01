# Brawl: soluciones visuales

Técnicas que funcionaron en las poses de referencia de Torvrena. Son criterios para resolver problemas que se repiten, no plantillas. Cada personaje adapta la solución a su cuerpo y su estilo. El código de estas soluciones vive en `app/src/brawl-visor/concepto.ts`: herramienta local, fuera de git, donde están las funciones `brazo`, `pierna`, `manoAgarre`, `manoAbierta`, `manoPuno`, `hachuelaEnMano`, `falda`, `torso`, `cabeza`, `coleta`, `colaGata`, `filoLuz` y `arco`.

Ver también el [estándar artístico](estandar-artistico.md) y el [control de calidad](control-de-calidad.md).

## Extremidades y articulaciones

- **Volumen:** cada tramo es una forma con grosor que se estrecha hacia la punta (muslo, pantorrilla, brazo, antebrazo), con el músculo abultado hacia un lado. Los extremos son redondos para que las articulaciones no se vean cortadas.
- **Hitos:** a 75 px las articulaciones se leen por sus marcas, no por su forma.
  - En Torvrena son la manga abullonada (hombro), el puño blanco de la manga (codo), la rodilla y la caña de la bota (tobillo).
  - Cada personaje necesita sus propios hitos.
- **Cercano y lejano:** el miembro cercano a la cámara lleva contorno interior oscuro, porque si no se funde con el cuerpo que tiene detrás. El lejano va un tono más oscuro y sin contorno.
- **Cuello:** siempre hay una pieza de cuello entre el pecho y la cabeza. La cabeza se coloca por su pivote (el punto del cuello), nunca por su centro. Colocarla por el centro la desplazaba al inclinarla y la hacía flotar.
- **Longitudes:** se mantienen entre poses salvo exageración buscada. Un brazo encogido por falta de espacio parece roto, no exagerado.

## Manos

- **Agarre de un mango:**
  - Puño con contorno propio. La muñeca entra por el costado que mira al codo.
  - Los dedos rodean el mango por el otro costado, en sombra y con tres separaciones.
  - Una línea de luz marca los nudillos, y el pulgar cierra por encima del mango, hacia la hoja.
  - El mango asoma por los dos extremos del puño.
- **Ángulo de muñeca:** el mango no sigue la línea del antebrazo. Con el brazo colgando, el mango sale hacia delante. En un tajo horizontal, el mango va casi vertical, con el filo de cara al rival.
- **Mano abierta:** palma, cuatro dedos separados hacia donde apunta el brazo y el pulgar a un lado.
- **Puño cerrado:** bloque con la fila de nudillos delante.
- **Visibilidad:** si el agarre importa, la mano va a la vista. Si queda tapada (por ejemplo, detrás de la cabeza), hay que comprobar que el arma no parezca salir de lo que la tapa.

## Armas

- **Contraste:** el pomo lleva un remate de metal y la madera es más clara que el pelo. Sin eso, el mango se pierde en las zonas oscuras.
- **Peso:** el arma marca el ritmo del cuerpo. En la carga va lo más lejos posible, en el impacto el cuerpo va detrás de ella y en el seguimiento la arrastra.
- **Contacto con el suelo:** la hoja apoyada de filo, con grietas bajo el filo y polvo a los lados. Que se clave entera solo si se quiere decir eso.
- **Estela:** un arco alrededor del hombro, detrás de la figura y sin contorno, desde donde venía la hoja hasta donde golpea. Una línea recta entre dos dibujos sostenidos cruzaría el cuerpo.
- **Caja de golpe:** se comprueba contra la zona que golpea en el dibujo. No se alarga solo para cuadrar una cifra.

## Falda y tela

- **La forma sale de las piernas.**
  - Por cada muslo se calcula dónde lo cruza el bajo (a la distancia de la cadera que mide la falda). La tela se monta sobre el muslo hasta ese punto, así que ningún muslo asoma por encima.
  - Entre los dos muslos la tela cae en curva, más cuanto más separadas están las piernas. Por fuera cuelga suelta.
  - Las piernas se dibujan siempre antes que la falda.
- **Puntilla:** en el bajo asoma la enagua, y donde el bajo cruza un muslo hay una línea de puntilla. Así se lee que la tela termina ahí y la pierna sale por debajo.
- **Pliegues de tensión:** van de la cintura a cada muslo, de la cintura a la combadura y en los vuelos sueltos. Cuentan de dónde tira la tela.
- **Inercia:** la tela suelta se desplaza más que la apoyada en los muslos. Se queda atrás al lanzarse y se pasa de largo al frenar. Con el cuerpo doblado, la falda cae por su peso (eje de caída propio), no sigue el eje del tronco.
- **Delantal:** más corto que la falda y con la misma forma del bajo. Va centrado de frente, corrido en tres cuartos, en el borde de perfil y oculto de espaldas.

## Pelo, coletas y cola

- **Coletas:** nacen a los lados de la cabeza en esa vista. Siguen la inercia: atrás al lanzarse, delante al frenar, colgando por su peso.
  - Si una raíz queda tapada, su lazo también. Un lazo rosa suelto se lee como una pieza flotante.
- **Cola:**
  - Curva en J o en S: baja con su peso y la punta sube enroscada. Nunca un gancho rígido de curvatura constante.
  - De espaldas, nace en el centro, bajo el lazo del delantal, y se ve por encima de la falda.
  - De frente o de tres cuartos, asoma por detrás del cuerpo.
  - En una acción rápida, va estirada detrás del movimiento.

## Perspectiva y orientación

- Torso y cabeza tienen versiones por vista: tres cuartos de frente, de frente, de perfil, tres cuartos de espaldas y de espaldas. Cada vista tiene sus propios detalles.
  - Por delante: peto, botones, lazo.
  - Por detrás: tirantes en aspa, lazo del delantal y cordones del corsé.
  - De perfil: busto y peto en el borde.
- La cabeza puede girar contra el pecho para mirar al rival o al arma. Una cabeza de perfil se lee mucho mejor que una nuca inclinada, que a 75 px se convierte en un bloque.
- Regla de giro de un golpe con el brazo cercano: carga con el pecho hacia la cámara, impacto de perfil y seguimiento de espaldas.

## Capas y superposiciones

- El orden de dibujo se decide en cada pose según la profundidad, no según una lista fija. Ejemplos:
  - mano detrás de la cabeza: el brazo va antes que la cabeza;
  - arma que se queda a la zaga en un barrido: el arma va detrás del cuerpo;
  - de espaldas: la cola va encima de la falda.
- Lo oscuro sobre lo oscuro se separa con contorno interior en lo cercano, con un tono más oscuro en lo lejano y con un filo de luz en las aristas del vestido que miran a la luz.
- Efectos sin contorno: la estela detrás de la figura; el polvo y las grietas, encima.

## Silueta

- Se elige antes de colocar el cuerpo. En la misma secuencia, cada pose tiene una silueta distinta.
- Se buscan huecos entre las extremidades y el cuerpo. Un brazo cruzado delante del torso oscuro desaparece.
- Comprobación: rellenada de negro y a ×1, ¿se reconoce la acción?
