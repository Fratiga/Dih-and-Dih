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

## Prototipo (aprobado el 1-dic-2026, montado)

- **Variantes aisladas** en `app/src/brawl/datos/personajes/torvrena-pruebas.ts`. Se aplican a una copia de Torvrena al empezar la partida. `torvrena.ts` no cambia, y una prueba lo vigila.
  - A1·B1, A1·B2, A2·B1 y A2·B2. Las cuatro son libres desde el 40 en cualquier resultado, y ninguna tiene salida temprana al fallar.
  - A2: Especial entre los fotogramas 20 y 24, solo si acierta, hacia el arpón (`esp_neutral`).
  - B2: Bloqueo desde el 32, solo si se lo bloquean, hacia la guardia.
- **En el Brawl de administración:** opción «Fuerte de Torvrena» del menú de partida. Por defecto, «Sin salidas (datos actuales)».
- **Pruebas:** `app/tests/brawl-torvrena-fuerte.test.ts` (45). Al final imprime las mediciones.
- **Arreglo de paso:** pulsar Especial durante un golpe gastaba un arpón aunque la ventana no permitiera cancelar. Ahora se pregunta antes de gastar.

### Mediciones

**Bloqueado** (el rival pulsa Ligero en cuanto puede):
- B1: Torvrena puede actuar 14 ticks después de que el rival empieza su ligero.
- B2: 3 ticks después. Los golpes rápidos todavía la alcanzan, como se quería. No se recorta más.

**A2: ¿el arpón alcanza al rival despedido?**
- Engancha al maniquí ligero a 0 % si no se defiende. Si esquiva en el aire, escapa.
- A partir de 40 % el rival sale entre 120 y 240 px por delante y entre 50 y 125 px más alto, y el arpón no llega. Solo un caso suelto (pesado a 40 %) quedó enganchado.
- Adelantar la ventana a los fotogramas 16 o 18 casi no cambia esto.
- Conclusión: tal como está, A2 no es dominante ni da una continuación gratis. Fuera del porcentaje bajo suele ser un arpón tirado. Opciones para decidir después de jugarlo:
  - dejarlo así, como apuesta;
  - un arpón inclinado hacia arriba, solo en esta salida, para seguir al rival que vuela;
  - descartarlo y quedarse con A1.

### Visual
Las salidas tempranas saltan todavía al arte antiguo (arpón, guardia, reposo). Sirven para probar el ritmo. Los dibujos puente se harán con la variante elegida.
