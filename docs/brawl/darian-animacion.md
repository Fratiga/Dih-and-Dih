# Darian Veyr: animación

Se trabaja siguiendo la [guía de animación](guia-de-animacion.md), §6. El kit se aprobó con tus decisiones el 25-dic-2026 ([darian-kit.md](darian-kit.md)).

## 1. Quién es y cómo se mueve

Darian es el más grande y el más pesado del elenco. Es un caballero de unos cincuenta años con un solo brazo: el otro lo perdió contra Harrow. Lleva un yelmo con nasal, una máscara de metal agujereada, almófar y cota de malla, la sobrevesta oscura con la cornamenta blanca y la capa. El brazo que le queda es carne viva. Sus venas se meten en la empuñadura de Desgarro, el mandoble de costilla viva con dientes, venas y un ojo. Donde estaba el otro brazo le sale carne del dominio, que se estira en tentáculos.

- **Peso:** el que más tiene. Arranca tarde, frena tarde y no retrocede. Cada golpe empieza en los pies y le mueve el cuerpo entero.
- **Ritmo:** el arma manda. Desgarro pesa y el cuerpo va detrás de ella: preparación larga, caída brutal y un seguimiento en el que la espada lo arrastra.
- **Carácter:** terco y sin prisa. Nunca se le ve la cara, solo los ojos claros por la máscara. Todo lo cuentan el cuerpo y la espada.
- **Lo que está vivo:** Desgarro abre y cierra el ojo, palpita (la hoja se hincha y las venas engordan) y le crecen dientes en el filo. El brazo de carne late con ella: las venas, los bultos y los tendones al descubierto. El muñón se retuerce.
- **Secundario:** la capa (con retraso), el faldón desflecado de la sobrevesta y el pelo pálido que sale del yelmo.
- **Siempre:**
  - el yelmo con nasal y la máscara agujereada con los dos ojos claros;
  - la cornamenta blanca en el pecho;
  - el brazo rojo de carne viva con las venas metidas en la empuñadura;
  - Desgarro de hueso marfil con su ojo amarillo y las venas rojas.

De tres cuartos de frente, como el resto del elenco: los dos ojos, los hombros anchos, las piernas separadas. La cabeza es una plantilla dibujada a mano píxel a píxel, como la de Ryn; la inclinación solo la mueve un píxel. El brazo de carne es el cercano a la cámara (sale del hombro de atrás) y, cuando sube por encima de la cabeza, pasa por detrás de ella para no taparle la cara.

## 2. Animación de referencia: el tajo Fuerte con Desgarro

Es tu decisión del 25-dic-2026. Fija cuánto pesa Desgarro y cómo se mueve un cuerpo tan grande con un solo brazo. Cuatro poses clave, cada una con su silueta:

| Pose | Silueta | Qué comunica |
|---|---|---|
| Preparación | Alta y estrecha, Desgarro por encima del hombro | Carga el peso atrás; la espada despierta y abre el ojo a medias |
| Carga | Ancha y baja, la espada muy atrás y abajo | Se hunde y gira el pecho; los tentáculos del muñón hacen de contrapeso; la espada palpita |
| Impacto | Diagonal larga, del pie de atrás a la punta | Se vuelca entero; los dientes muerden y salpica sangre |
| Seguimiento | Doblada, la hoja mordiendo el suelo | El peso de Desgarro lo arrastra; la espada se hincha, alimentada |

Se revisan en la página local `concepto-darian.html` (visor de Brawl). Las piezas de dibujo son suyas (`app/src/brawl/arte/darian-piezas.ts`), y la pose y el tajo están en `app/src/brawl/arte/darian-tajo.ts`.

![Las cuatro poses del tajo](referencias/darian-tajo-4-poses.png)

*Preparación, carga, impacto y seguimiento. Arriba a ×4; abajo, a tamaño real del juego y a ×2.*

Correcciones del primer borrador (25-dic-2026), revisado a ×4 y ×8:
- **Desgarro:** fina, parecía una lanza roja. Ahora es ancha como una costilla, con pocas venas para que mande el hueso. El filo va por delante en el tajo (estaba al revés).
- **Muñón:** estirado acababa en una mano y parecía un segundo brazo. Ahora es carne más oscura que se come el hombro, con tentáculos cortos que acaban en punta.
- **Brazo alzado:** en la preparación tapaba media cara. Ahora pasa por detrás de la cabeza.
- **Brazo cruzado:** en el impacto se confundía con el muñón y parecía una bufanda roja. Lleva un filo oscuro alrededor y la mano sale de la silueta.
- **Cornamenta:** el almófar la tapaba. Ha bajado al pecho.
