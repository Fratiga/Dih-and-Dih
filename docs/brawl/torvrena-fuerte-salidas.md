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

## A2b: arpón de caza (investigación pedida el 1-dic-2026)

El usuario no aprobó A2 tal como estaba: no cumplía su fantasía, que era aprovechar el brazo libre para convertir el acierto en una caza. Pidió probar una trayectoria ascendente solo para esta salida, sin tocar el arpón normal ni regalar un seguimiento automático.

### Por qué fallaba A2
- El arpón normal sale 10 fotogramas después de pulsar y vuela a 8 px por tick, en horizontal.
- Un rival lanzado a 40 % o más ya se aleja a 8–14 px por tick y subiendo, así que el arpón no lo alcanza nunca. El problema no era solo el ángulo, también el momento y la velocidad: con el arpón lento o tardío, ninguna inclinación lo arregla.

### Rejilla medida
Se compararon el fotograma de lanzamiento (4, 6 o 10) con velocidades de 8 a 16 y ángulos de 0° a 24°, contra los dos maniquíes a 0/40/80/120 %. El rival podía corregir la trayectoria (influencia direccional) hacia ella y abajo, lejos y arriba, solo abajo o solo arriba, y esquivar en el aire cuando el arpón se acercaba.
- **Lanzar en el fotograma 4 es lo que decide.** En el 6 ya casi no engancha nada. Encaja con la idea: el brazo libre ya viene atrás como contrapeso del impacto.
- **Velocidad:** con 12–14 alcanza los porcentajes bajos y medios; con 16 llega hasta 80 % en el ligero y 120 % en el pesado.
- **Ángulo:** entre 14° y 17° funciona; a 23° y más pasa por encima de los porcentajes bajos.

### Lo elegido para probar
Fotograma 4, 16 px por tick, 17° hacia arriba, desde la mano estirada del dibujo del lanzamiento (36, −50 desde los pies). La ventana es solo el fotograma 20: así la salida parte siempre del empuje, que es el dibujo que tiene puente (lo pulsado en la pausa del impacto queda en el búfer y sale ahí). Mismo daño, mismo enganche y la misma recuperación después de lanzarlo (22 ticks) que el arpón normal. Golpe aparte (`esp_neutral_cadena`), que solo sale desde esta ventana; el Especial normal no cambia (lo vigila una prueba).

| ¿Engancha? | ligero 0 / 40 / 80 / 120 % | pesado 0 / 40 / 80 / 120 % |
|---|---|---|
| A2, sin corregir | sí / no / no / no | no / no / no / no |
| A2b, sin corregir | sí / sí / sí / no | sí / sí / sí / sí |
| A2b, corrigiendo hacia ella y abajo, o lejos y arriba | igual que sin corregir | igual |
| A2b, corrigiendo abajo | no / no / no / no | sí / sí / no / no |
| A2b, corrigiendo arriba | sí / sí / no / no | sí / sí / sí / no |

### Coste y escapatorias
- **Escapar:** corregir la trayectoria hacia abajo hace que el arpón pase por encima del ligero siempre, y del pesado a partir de 80 %. Esquivar en el aire no sirve contra él, porque el rival sigue aturdido cuando llega. Es una lectura, no un reflejo.
- **Precisión:** solo sale si el Especial está pulsado (o guardado) en el fotograma 20. Hay que reaccionar al acierto durante la pausa del impacto.
- **No garantiza un segundo golpe.** Tras enganchar, el rival puede actuar 11–13 ticks después, y el tirón de la cadena llega entre 18 y 30 ticks más tarde. Si se defiende (esquiva o escudo), el golpe que sigue al tirón falla.
- **Puede costar un KO.** Junto al borde, el fuerte solo echa al ligero a 80 % y al pesado de 80 a 120 %. Si los engancha, la cadena (150 px) los retiene y sobreviven. Enganchar a porcentaje alto es renunciar a la eliminación.
- **Sigue gastando uno de los tres arpones.**

### Criterios del usuario
1. *Continuación natural del fuerte*: dibujada en el estilo nuevo (2-dic-2026), ver abajo. Falta que el usuario la apruebe jugándola.
2. *Alcanza a rivales con distintos porcentajes*: sí, de 0 a 80 % en el ligero y de 0 a 120 % en el pesado.
3. *No garantiza un segundo golpe*: medido, no lo garantiza.
4. *Gastar el arpón es una decisión*: sí. Cuesta un arpón, puede quitarle un KO y una lectura del rival lo anula.

### Dibujos del arpón de caza (arte/torvrena-fuerte.ts, `CAZA` y `SECUENCIA_CAZA`)
El primer intento usó una pose del arte antiguo y el usuario lo rechazó: el brazo parecía dislocado y en el lanzamiento faltaba un brazo. Ahora son siete dibujos nuevos (cuatro claves y tres puentes) y después la recuperación del fuerte.

| Fotogramas | Dibujo | Brazo izquierdo (lanza) | Brazo derecho (hachuela) |
|---|---|---|---|
| 0 | Alcance (puente desde el empuje) | Sube por detrás de la espalda hacia los arpones | Empieza a bajar la hachuela por delante |
| 1 | Toma | El puño, por encima del hombro, empuña el arpón con la punta arriba | Sigue bajando, como en el arrastre |
| 2 | Giro (puente) | El arpón sale por encima del hombro, por detrás de la cabeza, con el codo bajando | Más abajo |
| 3 | Latigazo | El pecho gira hacia la cámara y el brazo pasa por delante: codo delante, puño armado a la altura del pecho y el asta por encima del puño | Pegado al costado, la hoja baja junto a la rodilla |
| 4–6 | Lanzamiento | Estirado hacia delante y arriba, por delante del cuello, con la mano abierta. De ella sale el arpón | Abajo y separado, la hoja casi en el suelo |
| 7–8 | Recogida (puente) | Empieza a bajar y la mano se cierra sobre la cadena | Empieza a volver |
| 9–11 | Tensión | El puño cerrado delante del pecho sujeta la cadena | La hachuela cuelga por delante de la cadera |
| 12–25 | Barrido, arranque, acomodo y guardia del fuerte | Mano libre delante y luego en la cadera | Sube la hachuela al hombro |

La cadena sale ahora de la mano libre del dibujo (`mano` en cada dibujo y `ArtePersonaje.mano`), no de un punto fijo del pecho.

Lo que queda: al acabar (fotograma 26) pasa al reposo del arte antiguo, el mismo salto que tiene el fuerte al terminar. Desaparece cuando se rehagan el reposo y el andar.

## Visual
Las salidas tempranas saltan todavía al arte antiguo (arpón, guardia, reposo). Sirven para probar el ritmo. Los dibujos puente se harán con la variante elegida. El arpón en vuelo ahora se dibuja apuntando hacia donde va, también el aéreo en picado y los de la Cacería, que antes se veían horizontales aunque volaran en diagonal.
