# Torvrena: plan de animación (2-dic-2026)

Plan del usuario para que Torvrena sea un personaje visualmente terminado, con todo el kit coherente, no solo «todos los ataques con sprites». Criterios en el [estándar artístico](estandar-artistico.md); revisión en el [control de calidad](control-de-calidad.md).

## Regla de los vecinos
Cada movimiento nuevo se prueba **solo y conectado con sus movimientos vecinos**: de dónde se puede llegar a él (reposo, andar, otro golpe, una cancelación) y a dónde sale (reposo, andar, el siguiente golpe). Se graba la cadena entera en el juego y se revisa la transición cuadro a cuadro. Así no se acumulan animaciones bonitas que luego no encajan entre sí.

## Orden
El reposo y el desplazamiento van pronto, no al final: dan la coherencia visual de todo el personaje. Después, ataques y especiales.

1. **Cerrar el arpón de caza** (salida A2b del fuerte, [torvrena-fuerte-salidas.md](torvrena-fuerte-salidas.md)): intermedios, transición desde el fuerte, lanzamiento y recuperación, continuidad de los dos brazos. *Hecho el 2-dic-2026, pendiente de que el usuario lo juegue.*
2. **Reposo:** pose de respiración con peso, personalidad y presencia; que no parezca congelada. Quita el salto al arte antiguo al final del fuerte y del arpón de caza.
3. **Desplazamiento:** caminar, correr, frenar y cambiar de dirección. Especial atención a cómo lleva la hachuela.
4. **Saltos y aire:** despegue, ascenso, caída, aterrizaje; ataques aéreos y su recuperación.
5. **Ataques normales:** todos los golpes de suelo y aéreos, con sus retornos y transiciones.
6. **Especiales:** arpón normal, trampa, Cacería y el resto del kit, con sus variantes visuales.
7. **Reacciones y estados:** bloqueo, recibir daño, lanzamiento, aturdimiento, caída, levantarse y KO.
