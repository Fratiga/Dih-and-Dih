# Brawl: referencia de diseño de combate

Documento permanente. Se consulta antes de tocar golpes, cajas, defensas o el kit de cualquier personaje. Recoge lo estudiado el 8-dic-2026 y lo aplicado a Brawl. La idea central es que cada mecánica forma parte de un sistema. Un golpe no se diseña solo con su animación. También cuenta qué espacio controla, cuánto cuesta fallarlo, cómo se defiende el rival y qué le queda por hacer después.

Ver también: [juego-de-pelea.md](juego-de-pelea.md) (reglas del juego), [brawl/control-de-calidad.md](brawl/control-de-calidad.md) (calidad de animación).

## 1. Referencias y qué enseña cada una

| Fuente | Qué aporta |
|---|---|
| CabalCrow, «Hitboxes» (blog.crowsneststudio.org/posts/hitboxes) | Las fases de un golpe con sus cajas: arranque, miembro adelantado, activos, recuperación con el miembro fuera y recuperación. Alcance, castigo del fallo, contrapoke, carriles de altura y alinear las cajas con el dibujo. |
| Brawlhalla wiki: Combat y Movement (brawlhalla.wiki.gg) | Esquiva con invulnerabilidad corta, sin recuperación y con tiempo de espera largo (más largo en el aire). Bloqueo de esquiva tras fallar un golpe. Recuperación mayor al fallar que al acertar. Límite de acciones en el aire contra quien se cuelga de la pared. |
| Ultimate Frame Data (ultimateframedata.com) | Cómo se mide un golpe: arranque, activos, total, retraso al aterrizar y ventaja en escudo. Órdenes de magnitud de Smash: golpe rápido de 2-3 fotogramas, tilts de 5, smash de 9-15 y esquiva en el sitio de unos 14 de intangibilidad en 20-25 totales. Un -2 en escudo es casi neutro y un -13 o peor se castiga. |
| Capcom, columna de SFV 131422 | No se pudo leer. El 8-dic-2026 el sitio daba error (503, en mantenimiento) y el lector automático, 403. Lo que habría aportado (ventaja en guardia y en golpe, aturdimiento y castigos) está cubierto por las otras tres fuentes. Si vuelve a estar disponible, conviene leerla y completar esta sección. |

Las cifras de Smash y Brawlhalla son referencias de sistema, no plantillas. Brawl tiene sus propios números en `sim/cfg.ts` y en cada personaje.

## 2. Vocabulario

- **Caja de golpe (hitbox):** zona que hace daño mientras está activa. En Brawl es un rectángulo por golpe y tramo de fotogramas (`CajaGolpe`: x, y, ancho, alto, ini, fin), relativo a los pies y mirando a la derecha.
- **Cuerpo (hurtbox):** zona donde se recibe. En Brawl es un rectángulo por personaje (un 65 % de alto al agacharse y un 40 % tumbado). Desde el 9-dic-2026 se adelanta con el brazo que golpea (ver §8).
- **Arranque (startup):** fotogramas hasta el primer activo. **Activos:** los que pueden golpear. **Recuperación:** desde el último activo hasta poder actuar.
- **Ventaja:** quién actúa antes después del golpe. En guardia, el que golpea sale con ventaja = aturdimiento del bloqueo − recuperación que le queda. Si es negativa, el que bloqueó actúa antes.
- **Castigo:** golpear al rival mientras se recupera de algo que falló o que se bloqueó. **Castigo del fallo:** golpear durante la recuperación de un golpe que no tocó nada.
- **Aturdimiento (hitstun / blockstun):** fotogramas en que el que recibe o bloquea no puede actuar. **Retroceso (knockback):** el empujón; en Brawl crece con el porcentaje.
- **Invulnerabilidad:** fotogramas en que el cuerpo no recibe golpes (esquivas, levantarse, borde, reaparición).
- **Disjoint:** una caja de golpe que llega más lejos que el cuerpo del atacante (un arma). Cuanto mayor es, más difícil castigar el golpe por el extremo.
- **Neutral:** nadie tiene ventaja y los dos buscan la primera apertura. **Presión:** quien tiene ventaja mantiene al otro en guardia y le obliga a adivinar. **Lectura:** anticipar la opción del rival y elegir la que le gana.

## 3. Principios para Brawl

1. **Un golpe controla el espacio que su movimiento recorre.** Las cajas siguen la trayectoria del arma o del miembro desde el primer fotograma activo, no solo la pose final. Si la estela nace delante, el golpe es peligroso delante.
2. **Ninguna caja más allá del dibujo.** Si la caja pasa del sprite, parece que golpea a distancia. Es mejor quedarse un poco corta que larga. La excepción son los golpes que se desplazan, como un picado: su caja puede ir algo por delante en el sentido del movimiento.
3. **Cada herramienta tiene un coste.** Lo rápido alcanza poco o hace poco daño. Lo que alcanza lejos o pega fuerte tarda o queda expuesto al fallar. Las defensas protegen un momento y dejan una ventana para responder.
4. **Nada defensivo se puede repetir sin compromiso.** Esquivar, cubrirse y salir del suelo tienen recuperación o espera, y el rival puede castigarlo si los lee.
5. **Piedra, papel y tijera.** El golpe le gana al agarre que llega tarde. La guardia le gana al golpe. El agarre le gana a la guardia. La esquiva le gana a todo, pero un momento, y deja recuperación. El castigo le gana a la esquiva y al golpe fallado.
6. **Lo que se ve es lo que pasa.** El jugador juzga por la animación. Si algo debería golpear por cómo se ve, golpea. Si no debería, no golpea.
7. **Decidir a partir de pruebas.** Cada regla tiene su prueba en `app/tests/` y la cobertura se audita con números (§5).

## 4. Diseñar las cajas de un golpe

Antes de poner números, contestar por escrito:

1. **Desde dónde empieza** el arma o el miembro y **hacia dónde va la fuerza** (delante, arriba, en diagonal, detrás, abajo).
2. **Qué espacio recorre** fotograma a fotograma, sobre todo en los activos, por donde pasa la estela.
3. **Cuándo empieza a ser peligroso.** Desde el primer activo, y donde está el arma en ese fotograma.
4. **Hasta dónde llega.** El extremo de la caja, apenas por dentro del extremo del arma.
5. **A quién debe golpear.** Al rival pegado delante, encima, detrás o en diagonal, contra el rival bajo (maniquí ligero, 48 de alto) y el alto (Torvrena, 62).

Cómo se construyen:

- **Una caja por tramo de la trayectoria**, con su `ini`/`fin`. Un arco de delante a detrás lleva tres: delante, encima y detrás, cada una cuando el arma pasa por allí. Todas en el mismo grupo para que golpeen una sola vez.
- **El primer activo cubre también el tramo que la estela acaba de recorrer** si el arma llegó ahí en el mismo movimiento (ligero y medio hacia arriba).
- **Los carriles de altura importan.** Un golpe alto que pasa por encima de un rival agachado es una decisión, no un accidente. Si un golpe hacia arriba no debe golpear a ras de suelo, se comprueba que no lo haga.
- **No se cambia** el arranque, los activos, el daño ni el retroceso para arreglar la cobertura, salvo que el fallo esté justo ahí.

Cómo se evalúa:

- `node tests/brawl-auditoria-cajas.ts [golpe]` imprime, por fotograma, la pose dibujada, dónde está la hoja y qué cajas están activas. Se compara la hoja con las cajas.
- `node tools/brawl-grabar.mjs cajas <carpeta>` graba los golpes con las cajas a la vista.
- `tests/brawl-combate.test.ts` coloca a los maniquíes en cada posición y comprueba:
  - que golpea donde debe;
  - que no hay huecos entre pegado y su alcance máximo;
  - que nada golpea más allá de su caja;
  - que las cajas solo existen en su ventana.

## 5. Defensas y esquivas en Brawl

| Defensa | Cómo es | Qué la limita |
|---|---|---|
| **Guardia** (Bloqueo) | Para los golpes. Bloqueo perfecto los 6 primeros fotogramas. | Gasta aguante y se rompe. El agarre le gana. El aturdimiento del bloqueo (4 + la mitad del daño) la retiene un momento. |
| **Rodar** (Bloqueo + lado) | 20 fotogramas, invulnerable del 4 al 14, recorre 64 px (Torvrena). | Recuperación vulnerable del 15 al 19 y espera. |
| **Esquiva en el sitio** (Bloqueo + abajo) | 20 fotogramas, invulnerable del 3 al 14. | Lo mismo. |
| **Esquiva aérea** (Bloqueo en el aire) | 22 fotogramas, invulnerable del 3 al 15, con dirección. | Una por vuelo: vuelve al tocar suelo o al recibir un golpe. Si aterriza esquivando, tiene 6 fotogramas de aterrizaje. También pone la espera. |
| **Salir del suelo** (rodar, levantarse, golpe) | Invulnerable al empezar. | No cuenta para la espera ni la fatiga: siempre hay que poder levantarse. |
| **Tras fallar un golpe** | No se puede esquivar durante el golpe fallado ni hasta 7 ticks después (ver §8). | Cubrirse sí. |

**La espera (8-dic-2026).** Tras cualquier esquiva no se puede volver a esquivar hasta `ESQUIVA_ESPERA` = 24 fotogramas después de que termine. Entre el comienzo de una esquiva y el de la siguiente pasan como mínimo 44 fotogramas (0,73 s). Durante la espera, Bloqueo con dirección se cubre: la defensa no desaparece, pero la guardia se puede agarrar. Una pulsación hecha durante la esquiva no se guarda para encadenar otra.

**La fatiga.** Cada esquiva que llega dentro de los 120 fotogramas de la anterior:
- protege 3 fotogramas menos (como mínimo 4);
- recupera 4 fotogramas más (como máximo +12), quieta. Al rodar, el desplazamiento no crece.

**Por qué el suelo y el aire se tratan distinto.** En el suelo la esquiva no gasta nada, así que la limita el tiempo: la espera y la fatiga. En el aire ya la limita un recurso, una por vuelo, y además se queda sin defensa hasta aterrizar o recibir un golpe. Las dos comparten la espera, para que no se pueda esquivar en el aire, aterrizar y rodar al instante.

**Por qué recibir un golpe no borra la espera.** Así no se puede esquivar mal, comerse el golpe y volver a esquivar al instante. La esquiva aérea sí vuelve al recibir el golpe, para poder salir de un combo en el aire, pero solo se puede usar cuando pase la espera.

**Antes (hasta el 8-dic-2026).** El búfer de 9 fotogramas guardaba la pulsación hecha durante la esquiva. La siguiente salía el mismo fotograma en que acababa la anterior, sin espera. La fatiga solo recortaba la invulnerabilidad, así que machacando se encadenaban 17 esquivas en 6 segundos (una cada 22 fotogramas). Ahora caben como mucho 9.

## 6. ¿Es demasiado seguro, demasiado repetible o imposible de castigar?

Preguntas para cada golpe y cada defensa:

- **Ventaja en guardia:** aturdimiento del bloqueo (4 + daño/2) − (total − primer activo − 1). Si es −7 o peor, el agarre desde la guardia (arranque 7) lo castiga. Ejemplos de Torvrena, aproximados y pegando en el primer activo:
  - ligero ≈ −4: seguro;
  - medio ≈ −8;
  - medio hacia arriba ≈ −8;
  - fuerte ≈ −16;
  - batazo ≈ −18.
  Los dos últimos se castigan claramente en guardia: son golpes de lectura.
- **Castigo del fallo:** ¿cuánta recuperación queda tras el último activo, y llega algún golpe rápido del rival a esa distancia? Un golpe largo y lento debe dejar al atacante expuesto si falla.
- **Repetición:** ¿se puede usar en bucle sin dar ventana? Comprobar el hueco mínimo entre dos usos y si el rival tiene alguna respuesta que gane en ese hueco.
- **Defensa:** ¿qué le gana? Si nada le gana, está rota. La esquiva le gana a todo, pero la recuperación y la espera le dan respuesta al rival.
- **Recursos:** lo que se gasta (arpones, trampas, la esquiva aérea, la recuperación hacia arriba) ¿se recarga de forma que no se pueda abusar? El especial hacia arriba se usa una vez por vuelo y la esquiva aérea, una por vuelo.

## 7. Ejemplos de nuestras mecánicas (auditoría del 8-dic-2026)

| Golpe | Antes | Ahora | Por qué |
|---|---|---|---|
| Medio hacia arriba | Una caja de 52 a 84 px de alto. Contra el maniquí ligero (48) no golpeaba nunca pegado delante; contra el pesado (58), solo 6 px de cabeza. | Tres cajas por la trayectoria: delante a la altura del pecho (fotogramas 7-8), encima (7-9) y detrás arriba (10-11). | El arco nace delante y termina detrás de la cabeza. |
| Ligero hacia arriba | Solo encima de la cabeza; hueco de 20 a 27 px delante. | El primer activo también cubre delante del pecho, por donde pasa la estela. | La estocada sale del pecho hacia arriba. |
| Batazo (antiaéreo) | Delante (12-14) y encima (15-18), sin nada entre medias. | Más un tramo en diagonal (14-15). | El bate sube de delante hacia arriba, y un rival que salta en diagonal también debe recibir. |
| Aéreo hacia arriba (medio, ligero y fuerte) | Solo encima. | El primer activo cubre delante y arriba. | La hachuela sube desde delante de las rodillas. |
| Patada aérea ligera | Golpeaba hasta 13 px más allá de la bota. | La caja termina en la bota. | No debe golpear a distancia. |
| Pomo aéreo hacia abajo | La caja estaba 10 px por debajo del puño. | Donde están el puño y el pomo. | Lo mismo. |

Revisados sin cambios porque su caja ya coincide con el dibujo:
- de suelo: ligero, medio, fuerte, los de abajo, la embestida al correr y el agarre;
- aéreos: neutros, adelante medio y fuerte, los de atrás y abajo medio y fuerte;
- el ataque al levantarse y la definitiva.

## 8. Cambios de sistema del 9-dic-2026

Los tres que quedaron por decidir el día 8, aprobados por el usuario y aplicados. Valores en `sim/cfg.ts`; pruebas en `tests/brawl-combate.test.ts`.

- **El cuerpo se adelanta con el golpe** (`Partida.extendidos`, `CUERPO_EXTENDIDO` = 6). Mientras las cajas de un golpe están activas, y 6 ticks después, la caja también recibe golpes.
  - Se le quita la parte del arma: `disjunto` del personaje (Torvrena, 12 px de hoja), recortada por el lado que más sale del cuerpo. Así se recorta delante en un golpe frontal y arriba en uno hacia arriba.
  - Un golpe fallado se puede castigar por la mano. Quien pega con un arma larga solo arriesga el brazo, no la hoja.
  - Ejemplo probado: el Medio de Torvrena no llega al maniquí ligero, pero el Ligero del maniquí, soltado a tiempo, le da en el brazo. Si llega cuando ya ha recogido el brazo, no.
  - Los agarres no se adelantan.
- **Un golpe fallado recupera más** (`FALLO_RECUPERACION` = 5).
  - Si un golpe con cajas no toca a nadie ni lo bloquean, se queda 5 ticks más sin poder actuar.
  - Los agarres tienen su propia recuperación al fallar y no cuentan.
- **Tras fallar un golpe no se puede esquivar enseguida** (`FALLO_SIN_ESQUIVA` = 7).
  - Durante un golpe que está fallando no se puede cancelar en esquiva.
  - Al terminarlo, hay que esperar 7 ticks más.
  - Así, fallar no se tapa con una esquiva gratis.

Juntas, las tres hacen que fallar cueste: el atacante se queda vendido unos ticks más, con el brazo expuesto y sin esquiva. Acertar o ser bloqueado no cambia nada.

## 9. Controles y entradas (9-dic-2026)

Desde el 9-dic-2026 no hay botón de Especial. Los especiales son un movimiento de palanca y un golpe (`sim/movimientos.ts`):
- ↓↘→ neutro;
- ↓↙← de lado;
- ↓↘→↗ hacia arriba (termina con la palanca arriba; hasta el 9-dic era →↓↘, difícil de hacer);
- ↓·↓ hacia abajo.

Con Fuerte sale el potenciado, y con Medio y Fuerte, la definitiva. Al diseñar el kit de un personaje nuevo:

- **El movimiento dice hacia dónde va el especial.** Los que salen hacia delante van en ↓↘→. Los que suben, en un movimiento que termina con la palanca arriba (↓↘→↗): se lee y se hace fácil, y no hay que tener miedo a terminar hacia arriba. El →↓↘ resultó difícil de hacer. Los que se quedan en el sitio o van al suelo, en ↓·↓. El de lado, en ↓↙←.
- **El detector no toca la simulación,** solo pone la pulsación de Especial. Las reglas de cada especial siguen en el kit (`sim/kits.ts`), y la CPU puede seguir pulsando Especial directamente.
- **Lo que antes era «botón + Especial» pasa a ser una combinación de botones de golpe.** Con el rival agarrado, Ligero y Medio a la vez hacen el agarre especial.
- **La burla tiene botón propio.** Solo sale en el suelo y fuera de una cancelación, dura un segundo y no tiene cajas: provocar cuesta quedar vendido.
