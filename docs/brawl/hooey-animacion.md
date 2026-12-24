# Hooey Magoo: animación

Se trabaja siguiendo la [guía de animación](guia-de-animacion.md), §6. Kit aprobado el 24-dic-2026 en [juego-de-pelea.md](../juego-de-pelea.md).

## 1. Quién es y cómo se mueve

Hooey es un slime verde, grande y pesado, con forma de rana o de perro sentado, que viste de mago sin saber magia. Es bárbaro: pega con un martillo de guerra a dos manos y disfruta haciéndolo. No es un luchador con huesos. Su cuerpo es una masa que se aplasta al cargar el peso y se estira al lanzarse, y siempre recupera la forma con un rebote.

- **Peso:** mucho. Se hunde al aterrizar y al pisar, y tarda en arrancar y en frenar. Los golpes que recibe lo deforman más de lo que lo mueven.
- **Aplastar y estirar:** es su forma de moverse y la regla de todas sus poses. La masa se conserva: si se estira hacia arriba, adelgaza; si se aplasta, se ensancha. Después de cada esfuerzo, el cuerpo tiembla y rebota un par de veces antes de quedarse quieto.
- **Ritmo:** lento al prepararse y brutal al soltar. Entre medias no hay nada elegante: el martillo pesa y el cuerpo va detrás de él.
- **Carácter:** contento de pegar. No tiene boca (lo dijiste tú el 24-dic-2026): la cara son los ojos de espiral, con el ceño fruncido cuando hace fuerza, y todo lo demás lo cuenta el cuerpo. Tiene gestos de perro en la espera y en la victoria (bio: «más de uno lo confunda con un perro»).
- **Secundario:** la capa negra (con retraso, se abre al girar), la punta del sombrero (se dobla y rebota con el cuerpo) y la propia masa del slime (ondula al moverse).
- **Siempre:**
  - los ojos de espiral;
  - el sombrero de mago morado con la cinta y los cristales;
  - la capa negra con el broche redondo;
  - el verde del slime, con el brillo que lo hace parecer húmedo.

## 2. Animación de referencia: el martillazo Fuerte

Es el golpe que más lo define (tu decisión del 24-dic-2026). Fija cuánto pesa el martillo y cómo se deforma el cuerpo. Cuatro poses clave, cada una con su silueta:

| Pose | Silueta | Qué comunica |
|---|---|---|
| Preparación | Baja y ancha: aplastado, el martillo arrastrando por detrás | Recoge el peso como un muelle |
| Carga | Alta y estrecha, arqueada atrás, el martillo por encima de la cabeza | Todo el cuerpo estirado detrás del arma |
| Impacto | Larga y plana hacia delante, el martillo clavado en el suelo | Se vuelca entero en el golpe y se aplasta contra él |
| Rebote | Compacta, la masa todavía ondulando, el martillo rebotando | El golpe ha sido tan fuerte que a él también le ha temblado |

Se revisan en la página local `concepto-hooey.html` (visor de Brawl). Las piezas de dibujo son suyas (`app/src/brawl/arte/hooey-piezas.ts`), y la pose y el martillazo están en `app/src/brawl/arte/hooey-martillazo.ts`. La técnica de poses, contorno y revisión es la común.

![Las cuatro poses del martillazo](referencias/hooey-martillazo-4-poses.png)

*Preparación, carga, impacto y rebote. Arriba a ×4; abajo, a tamaño real del juego y a ×2.*

Correcciones del primer borrador (24-dic-2026), revisado a ×4 y ×8:
- **Carga:** el sombrero muy inclinado se confundía con el mango y el brazo cercano tapaba la cara. Ahora sigue mirando al rival y los brazos suben por detrás de la cabeza (la regla de la guía para un arma por encima de la cabeza), con las manos apartadas del cono.
- **Boca:** la primera versión tenía boca de rana, con dientes apretados y una boca abierta al gritar. Hooey no tiene boca, así que se quitó (24-dic-2026).
- **Ojos:** las espirales con su disco claro parecían gafas redondas. Ahora son espirales abiertas, como una @, sin anillo.

Aprobadas el 24-dic-2026 («creo que ahí está bien, empieza a hacer el personaje entero»).

## 3. El repertorio entero (24-dic-2026)

En `app/src/brawl/arte/hooey-repertorio.ts`, con la técnica común (poses de cuerpo entero, claves con intermedios, `mezclaH`) y dos herramientas propias de la masa: `masaK` (aplastar y estirar desde los pies, conservando la masa) y `onda` (la superficie ondula).

- **Reposo:** apoyado en el martillo, con la otra mano en la barriga, y gestos de perro: ladea la cabeza, olfatea y se sienta. En furia, encorvado, con el martillo en alto, la masa hinchada y temblando.
- **Desplazamiento:** anda con el martillo al hombro y la masa aplastándose en cada paso; corre volcado arrastrando el martillo, con la cabeza rascando el suelo; derrapa echándose atrás y el martillo se le va hacia delante.
- **Aire:** se aplasta antes de saltar, sube estirado y estrecho, arriba es una bola, cae estirado hacia los pies y aterriza aplastado como un charco gordo salpicando gotas.
- **Golpes de suelo:**
  - el Ligero, «Pum te pego», es un puñetazo con el brazo libre por delante del cuerpo (no suelta el martillo);
  - el Medio, un barrido de martillo;
  - el Fuerte, el martillazo de la referencia, con un dibujo de paso por encima de la cabeza;
  - el Fuerte abajo, un barrigazo que desparrama la masa a los dos lados;
  - al correr, una panzada resbalando (Ligero) y el Pulso, con el brazo hinchado al triple (Fuerte).
- **Aéreos:** los de Medio y Fuerte con el martillo (vuelta entera, martillazo de frente, culazo de masa, martillo arriba, picado, molinete...). Los de Ligero, con el cuerpo: se infla como un globo, puñetazo, codazo, cabezazo con el sombrero y pisotón de rana. Estos se recuperan hacia la pose del salto que toca.
- **Especiales:**
  - Tragar: la masa se abre en un hueco oscuro y engulle; después lo lleva dentro, con la sombra en la barriga, lo mastica y lo escupe.
  - Hechizo de mentira: dos gestos de mago, se mira la mano, no ha pasado nada, y martillazo.
  - Estirarse: como un chicle, con el brazo por detrás de la cabeza y la mano por encima del sombrero.
  - Furia: se hincha con el martillo en alto.
  - Teletransporte: se deshace en un charco.
  - Martillo arrojadizo: espera con la mano tendida a que vuelva.
  - Furia total: salta, cae a plomo y golpea el suelo.
- **Magia salvaje en pantalla:** vapor en furia, anillo morado del escudo necrótico, espinas, luces que giran, enredaderas a sus pies, el espíritu morado, el rayo de luz y el martillo girando al volar.
- **Reacciones:** el golpe le hunde la masa como gelatina. La esquiva y el rodar son un charco con el sombrero encima. Tumbado, es un charco gordo.
- **Partida:** llega hecho un charco y se levanta; en la victoria alza el martillo y bota como un perro contento, y acaba sentado; en la derrota se queda hecho un charco triste.

Correcciones al revisar las hojas de poses a ×3 y ampliadas:
- **El pomo:** con una mano, el pomo del martillo le tapaba la cara. Ahora agarra el mango por el final.
- **Los puñetazos:** iban a la altura del morro y se confundían con él. Ahora van al pecho, y el bajo ya no lo tapa el martillo.
- **El martillo atravesaba el suelo** en el agachado y el pivote, y caía delante en los agarres.
- **Los aéreos ligeros** llevaban el martillo en horizontal estorbando. Ahora va atrás.
- **Las manos que cruzaban el sombrero:** la del gesto del hechizo y la de estirarse.

