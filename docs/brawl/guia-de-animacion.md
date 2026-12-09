# Brawl: guía de animación de luchadores

Torvrena es el mínimo de cuidado y coherencia que debe tener cualquier luchador de Brawl; se cerró el 9-dic-2026. Esta guía convierte su trabajo en un método. Un personaje nuevo no tiene que moverse como ella: cada uno tiene su peso, su ritmo y su personalidad. Lo que sí tiene que recibir es el mismo nivel de atención.

Se lee junto con:
- el [estándar artístico](estandar-artistico.md), que fija el estilo;
- el [control de calidad](control-de-calidad.md), con la lista que se revisa en cada dibujo;
- la [referencia de diseño de combate](../combat-design-reference.md), que explica qué hace cada golpe en el juego;
- [torvrena-animacion.md](torvrena-animacion.md), con la historia de cómo se hizo Torvrena y por qué.

## 1. Antes de dibujar: quién es

Escribir en un párrafo cómo se mueve el personaje y por qué.

- **Torvrena** es pesada, contundente y comprometida. Todo pasa por los apoyos, la transferencia de peso y la inercia, no por rebotes. Lleva la hachuela al hombro y fuma.
- **Un personaje ligero** se definiría al revés: rápido, con poca anticipación, recuperaciones cortas y saltos altos.

Ese párrafo decide los tiempos de cada pose, la amplitud de la respiración, si se hunde mucho o poco al correr, y qué hace con las manos cuando espera.

## 2. El repertorio completo

Un luchador está terminado cuando tiene todo esto en su estilo, sin dibujos prestados de otro personaje:

| Bloque | Qué incluye |
|---|---|
| Reposo | Guardia viva: respiración, movimiento secundario y algún gesto propio de vez en cuando |
| Desplazamiento | Andar, arrancar a correr, correr, frenar, girar corriendo y girar quieto |
| Salto y aire | Impulso, subir, cumbre, caer, aterrizar, doble salto, esquiva aérea, indefensa |
| Golpes de suelo | Ligero, medio, fuerte (con su carga), agachados, hacia arriba, antiaéreo y golpe al correr |
| Aéreos | Neutro, adelante, atrás, arriba y abajo, en ligero, medio y fuerte |
| Especiales | Los cuatro, sus versiones aéreas y lo que añada su kit |
| Agarres | Alcanzar, fallar, sujetar, los cuatro lanzamientos y los cuatro golpes al agarrado |
| Defensa y reacciones | Guardia, encajar, guardia rota, esquivas, golpeada (flojo, de frente, por la espalda), despedida, tumbada, levantarse, recuperación técnica, agarrada, atrapada, parada, rebote, KO |
| Bordes | Colgarse, balancearse, trepar, salto en pared |
| Partida | Entrada, victoria, derrota y burla |

## 3. Cómo se construye (técnica compartida)

La técnica es común y está en `app/src/brawl/arte/torvrena-repertorio.ts` y `torvrena-fuerte.ts`. Cada personaje tiene su propio archivo de poses.

**Qué se reutiliza y qué no** (aprendido al empezar a Cassius):
- **Se reutiliza:**
  - las utilidades de geometría (`q`, `sum`, `lerp`, `caja`…);
  - el contorno (`dibujarConcepto`), los efectos genéricos (`polvo`, `rayas`, `arco`) y `miembro`;
  - la forma de describir una pose por puntos (cadera, cintura, cuello, brazos, piernas);
  - la página de revisión y las herramientas.
- **No se reutiliza:** las piezas de dibujo (`brazo`, `torso`, `cabeza`, `falda`, `coleta`, `hachuela`). Son el cuerpo de Torvrena. Cada personaje tiene las suyas en `arte/<personaje>-piezas.ts` (ver `cassius-piezas.ts`).
- **Paleta con valores separados:** piel, pelo y cuero no pueden tener el mismo tono, o la figura se funde a tamaño real. El primer intento de Cassius era marrón entero.

- **Una pose de cuerpo entero.** Una pose se describe con sus puntos: cadera C, cintura W, cuello N, cabeza, brazos, piernas, arma, cola, pelo y falda. Las piernas sin rodilla se resuelven con cinemática inversa. Nunca se hace pose base + brazo: cada pose clave mueve el cuerpo entero (ver la memoria «animación de cuerpo completo»).
- **Claves e intermedios.** Un golpe es una lista `[fotograma, pose]` alineada con sus cajas de golpe. `enSecuencia` añade uno o dos dibujos intermedios (`mezcla`) justo antes de cada clave, más cerca del destino: el movimiento arranca rápido y llega seco.
- **Estelas.** Siguen el filo, no el mango (`conEstela` con el sentido `horario`/`antihorario` cuando el golpe lo pide).
- **Poses sostenidas vivas.** Ninguna pose larga se congela. Hay cuatro herramientas:
  - `tronco`: respiración y esfuerzo; con `manosFijas`, para cuando las manos están agarradas a algo;
  - `secundario`: cola y pelo;
  - `respiro`: escalones de un píxel;
  - `ciclo`: varias poses con un dibujo de paso entre cada dos.
- **Pasos entre estados.** Agacharse, levantarse, terminar un frenazo y salir de un giro tienen su dibujo de paso (`dibujoSeLevanta`, `dibujoAsienta`, `dibujoTrasGiro`…). El estado anterior lo da `estadoAnterior`.
- **Ciclos atados a la distancia.** Andar, correr y el arranque calculan la fase con lo recorrido (`recorrido` en `arte/indice.ts`), así el pie apoyado no patina.
- **Movimiento secundario automático.** `usarViento` hace que pelo, cola y falda vayan con retraso según la velocidad y el cuello del fotograma anterior.
- **Espejo.** Para dibujar mirando al otro lado sin redibujar (la salida del giro, la tumbada) se usa `espejo: true` en el `Dibujo`.
- **Momentos de la partida.** Entrada, victoria y derrota van con su propio reloj, porque el de la partida está parado.

## 4. Las secuencias de referencia

Cada tira es una grabación del juego (`node tools/brawl-grabar.mjs <guion>`). Se miran ampliadas y fotograma a fotograma.

**El fuerte: anticipación, impacto, seguimiento y recuperación.** La animación de referencia. El cuerpo entero carga (el pecho se gira de frente, la hachuela muy atrás), desenrosca, golpea de perfil, sigue de espaldas y vuelve a la guardia tirando del arma. Cada pose es de cuerpo entero y distinta de las demás.
![El fuerte](guia/fuerte.png)

**El giro: el peso manda.** Derrapa clavando el talón, pasa el peso al pie de delante, pivota de frente con la hachuela por detrás de la cabeza y sale del otro lado empujando con el mismo pie. Al arrancar, el pie que empuja no patina.
![El giro](guia/giro.png)

**La carga máxima: una pose que aguanta sin congelarse.** Misma pose y misma duración que antes, pero se hunde por tramos, contiene el aire, el puño aprieta y la cola da latigazos.
![La carga máxima](guia/carga-maxima.png)

**La agarrada: la situación concreta.** No hace movimientos de combate al azar: empuja el brazo que la sujeta, tira para soltarse temblando y patea con la pierna que se ve.
![La agarrada](guia/agarrada.png)

**El revés aéreo: la lectura antes que nada.** El arma que tapaba el golpe se va por delante, de contrapeso, y el puño queda solo detrás. En el fuerte, brazo y hoja estirados atrás y la estela por encima.
![El revés aéreo](guia/reves-aereo.png)

**La victoria: un final que respira.** Alza la hachuela, el peso remata y vuelve, respira con ella en alto, la sacude dos veces y suelta una bocanada.
![La victoria](guia/victoria.png)

**La burla: personalidad.** Se cruje el cuello sin manos, como un boxeador: cabeza atrás (crac), cabeza vencida adelante (crac) y los hombros encogidos con media sonrisa. Dice quién es sin una palabra. La primera versión llevaba la mano a la nuca, pero con su brazo el codo asomaba por delante de la cara.
![La burla](guia/burla.png)

## 5. Lista de revisión por bloque

Además de la lista general del [control de calidad](control-de-calidad.md):

- **Reposo:** ¿respira? ¿Algo se mueve de vez en cuando sin que se mueva todo?
- **Desplazamiento:**
  - ¿El pie apoyado se queda quieto en el suelo mientras el cuerpo avanza?
  - ¿Se ve el peso (hundirse al apoyar, inclinarse al empujar)?
  - ¿El giro y el frenazo tienen su pose, no un corte?
- **Golpes:**
  - ¿Anticipación, acción, impacto y recuperación?
  - ¿La pose de impacto se ve mientras su caja está activa?
  - ¿La estela sigue el filo y va en el sentido del golpe?
  - ¿Las cajas cubren lo que el arma recorre y no más (auditar con `node tests/brawl-auditoria-cajas.ts`)?
- **Aire:** ¿subir, cumbre y caer tienen siluetas distintas? ¿Los aéreos se entienden sin mirar las cajas?
- **Poses sostenidas** (carga, agarrada, atrapada, indefensa, colgada, entrada, victoria, derrota): ¿se mueven según la situación y en escalones de un píxel?
- **Rival pegado:** lo que golpea a un rival pegado (rodillazos, puñaladas) ¿se ve por encima o por delante de él? El dibujo del rival tapa lo que queda detrás.
- **Capas:**
  - un arma por encima de la cabeza, ¿pasa por detrás para no cruzar la cara?
  - la cola en las poses bajas, ¿atraviesa el suelo?
  - el humo o los efectos, ¿cruzan la cara?
- **Transiciones:** cada animación se graba conectada con la anterior y la siguiente. Ninguna pieza salta de sitio sin motivo.
- **Regresiones:** comparar la grabación de antes y la de después, animación por animación, en la zona del personaje (`python tools/brawl-regresion.py <antes> <después>`). Solo puede cambiar lo que se quería cambiar.

## 6. Proceso de trabajo

1. Escribir el párrafo del personaje (§1) y su kit aprobado (`docs/juego-de-pelea.md`).
2. Dibujar primero **una animación de referencia** (para Torvrena fue el fuerte; para Cassius, el disparo cargado) hasta que el usuario la apruebe. Es la que fija el estilo del personaje. Se empieza por sus cuatro poses clave como ilustraciones, en una página de conceptos (`concepto-cassius.html` es el modelo), revisadas ampliadas con `tools/brawl-recortes.py`.
3. Seguir por bloques (§2), grabando y revisando cada uno ampliado y conectado con sus vecinos.
4. Hacer el PDF de evaluación con todos los fotogramas (`python tools/brawl-pdf-torvrena.py <carpeta> <salida.pdf>`, adaptado al personaje).
5. Hacer un diagnóstico (correcta / pulible / deficiente, con página, fotogramas, propuesta y prioridad) y corregir.
6. Pasar las pruebas del juego: la animación no cambia la jugabilidad.
7. El usuario cierra el personaje.
