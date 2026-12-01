# Torvrena: salidas del ataque fuerte (propuesta, 1-dic-2026)

Hipótesis para probar, no diseño definitivo. Se aplican solo a Torvrena; no son reglas para otros personajes. Infraestructura en [cancelaciones.md](cancelaciones.md).

Principio: el fuerte es su golpe de compromiso. Pone todo el cuerpo y luego necesita recuperarse. Las salidas se piensan como decisiones durante el combate, no como combos para memorizar. La recuperación también es una mecánica.

## Lo que pasa hoy (medido en la simulación, contra los maniquíes)

| Resultado | Torvrena libre | El rival puede actuar | Ventaja | Distancia |
|---|---|---|---|---|
| Acierta al ligero a 0 % | tick 56 | tick 48 | −8 | sale despedido unos 320 px |
| Acierta al ligero a 60 % | 56 | 62 | +6 | casi fuera del escenario |
| Acierta al pesado a 0 % | 56 | 71 | +15 | 90 px |
| **Bloqueado** (los dos maniquíes) | 53 | 35 | **−18** | 65 px |
| Falla | 44 fotogramas de golpe | — | — | — |

Al acertar con poco porcentaje, a un rival ligero no le saca nada: lo manda lejos y se recupera antes que ella. Bloqueado, el castigo es de 18 fotogramas a corta distancia, y cualquier golpe la alcanza.

## Alternativas por resultado

Fotogramas del golpe y dibujos: impacto (15–16) y empuje (17–19), arrastre (20), seguimiento (21–24), asentado (25–28), tirón del arma (29–31), rastra (32–34), barrido (35), arranque (36), acomodo (37–39) y guardia (40–43).

### Acierta
- **A1. Nada.** El premio es el daño y el lanzamiento. Lo deja como golpe de remate puro.
- **A2. Arpón (especial neutral), solo si acierta, fotogramas 20–24.**
  - El brazo libre, que en el impacto sale atrás de contrapeso, latiguea hacia delante y lanza un arpón al rival que sale volando, mientras la hachuela sigue bajando.
  - Si engancha, la cadena no le deja escapar y otro Especial lo trae de vuelta. Convierte el lanzamiento en presión.
  - Cuesta uno de sus 3 arpones, así que es una decisión. Encaja con quién es: una cazadora.
  - *Recomendada para probar primero.*
- **A3. Estudiar a la presa (especial lado), solo si acierta.** Lo marca para que el siguiente golpe sea contragolpe. Prepara el intercambio siguiente, pero el rival está lejos y no corre riesgo. La descarto por demasiado segura.

### Bloqueado
- **B1. Nada (−18).** Bloquear el fuerte es la respuesta correcta y se castiga. Máximo compromiso.
- **B2. Solo cubrirse, desde la rastra (fotograma 32).** Suelta el tirón del arma para protegerse. Baja el castigo a unos 6 fotogramas: los golpes rápidos aún la castigan, los lentos ya no. Ninguna salida ofensiva.
- **B3. Trampa al bloquear (especial abajo).** Encaja visualmente, porque en el asentado está doblada sobre el suelo, pero no la protege. La trampa aparece en el fotograma 39, después de que llegue el castigo, y alarga su recuperación hasta el 53. La descarto como defensa.
- *Para probar: B1 contra B2.*

### Falla
- Ninguna salida ofensiva ni defensiva temprana. Conserva el compromiso entero.

### Al terminar la recuperación (cualquier resultado)
- **Libre desde el fotograma 40:** moverse, saltar, cubrirse, esquivar y atacar. Lo que queda (40–43) es solo el gesto de asentarse y soltar el humo. Se ve si no haces nada, y se puede abandonar si quieres actuar.

## Transiciones visuales que hacen falta

| Salida | Desde el dibujo | Hacia | Qué hay que dibujar |
|---|---|---|---|
| A2 arpón | Arrastre / seguimiento | El especial del arpón | Un dibujo puente: el brazo libre lanza mientras la hachuela baja. El arpón en el estilo nuevo, porque hoy usa el arte antiguo. |
| B2 cubrirse | Rastra | Guardia | Uno o dos dibujos puente: se planta y alza la hachuela delante, cruzada. La guardia en el estilo nuevo. |
| Libre desde 40 | Guardia (40–43) | Reposo, andar, saltar, golpes | Nada nuevo. El salto de estilo desaparece cuando se rehagan el reposo y el andar. |

Hasta que esas acciones tengan arte nuevo, cancelar hacia ellas saltará al estilo antiguo. Se puede probar el ritmo de juego, pero la transición no se aprueba hasta que esté dibujada.

## Cómo probarlo

1. **Variantes de datos sin tocar a la Torvrena real:** A1 o A2 al acertar, B1 o B2 al ser bloqueado, y libre desde el 40.
2. **Pruebas y grabaciones contra los maniquíes** en las tres situaciones (acierto, bloqueo y fallo), con la ventaja medida de cada una.
3. **Variantes elegibles en tu Brawl de administración** (oculto) para jugarlas tú.
