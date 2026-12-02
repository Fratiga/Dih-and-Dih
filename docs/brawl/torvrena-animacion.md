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
   - **Pendiente:** agacharse, y pasar de andar a correr con un dibujo propio (hoy cambia de ciclo de golpe).
4. **Saltos y aire:** despegue, ascenso, caída, aterrizaje; ataques aéreos y su recuperación.
5. **Ataques normales:** todos los golpes de suelo y aéreos, con sus retornos y transiciones.
6. **Especiales:** arpón normal, trampa, Cacería y el resto del kit, con sus variantes visuales.
   - Los arpones que le quedan, atados a la espalda, en **todos** los dibujos nuevos a la vez (hoy solo los lleva la preparación del fuerte). Probados en el reposo el 2-dic-2026: tres astas juntas se leen como un bloque de madera y deben ir separadas y finas.
7. **Reacciones y estados:** bloqueo, recibir daño, lanzamiento, aturdimiento, caída, levantarse y KO.
