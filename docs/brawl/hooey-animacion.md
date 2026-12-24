# Hooey Magoo: animación

Se trabaja siguiendo la [guía de animación](guia-de-animacion.md), §6. Kit aprobado el 24-dic-2026 en [juego-de-pelea.md](../juego-de-pelea.md).

## 1. Quién es y cómo se mueve

Hooey es un slime verde, grande y pesado, con forma de rana o de perro sentado, que viste de mago sin saber magia. Es bárbaro: pega con un martillo de guerra a dos manos y disfruta haciéndolo. No es un luchador con huesos. Su cuerpo es una masa que se aplasta al cargar el peso y se estira al lanzarse, y siempre recupera la forma con un rebote.

- **Peso:** mucho. Se hunde al aterrizar y al pisar, y tarda en arrancar y en frenar. Los golpes que recibe lo deforman más de lo que lo mueven.
- **Aplastar y estirar:** es su forma de moverse y la regla de todas sus poses. La masa se conserva: si se estira hacia arriba, adelgaza; si se aplasta, se ensancha. Después de cada esfuerzo, el cuerpo tiembla y rebota un par de veces antes de quedarse quieto.
- **Ritmo:** lento al prepararse y brutal al soltar. Entre medias no hay nada elegante: el martillo pesa y el cuerpo va detrás de él.
- **Carácter:** contento de pegar. Sonríe al golpear, aprieta los dientes al cargar y abre la boca al gritar el golpe. Tiene gestos de perro en la espera y en la victoria (bio: «más de uno lo confunda con un perro»).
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
- **Dientes apretados:** una sola barra blanca en la boca parecía un puro (el rasgo de Torvrena y Cassius). Después probé dos filas de dientes en una boca alta, y no te gustaron. Ahora son sutiles: la línea de la boca, tensa, con dos dientes sueltos de un píxel dentro del morro.
- **Ojos:** las espirales con su disco claro parecían gafas redondas. Ahora son espirales abiertas, como una @, sin anillo.

Pendiente de tu aprobación. Con las cuatro poses aprobadas sigue la secuencia completa del golpe en el juego (intermedios, carga sostenida y recuperación) y, después, el repertorio por bloques.

