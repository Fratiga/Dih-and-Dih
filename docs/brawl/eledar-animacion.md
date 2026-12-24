# Eledar: animación

Se trabaja siguiendo la [guía de animación](guia-de-animacion.md), §6. Kit aprobado el 24-dic-2026 en [juego-de-pelea.md](../juego-de-pelea.md).

## 1. Quién es y cómo se mueve

Eledar es un semielfo alto y delgado (1,82 m) que lee el tarot. Pelea como un mago de salón: con las cartas entre los dedos, giros de muñeca y la sonrisa ancha de quien ya sabe cómo acaba la tirada (aunque no lo sepa). No es torpe como Cassius ni pesado como Torvrena. Es ligero, elegante y teatral. Cada golpe termina con un pequeño gesto de lucimiento.

- **Peso:** medio-ligero. Se hunde poco al pisar y gira sobre las puntas.
- **Ritmo:** rápido de manos y tranquilo de cuerpo. La anticipación está en la muñeca, que se arma hacia atrás, y el golpe sale de un latigazo del brazo.
- **El mazo siempre en la mano lejana,** pegado al pecho, como un mago. La mano cercana es la que saca, lanza y corta con las cartas.
- **Secundario:** los faldones del abrigo (con retraso y se abren al girar), la capucha caída sobre la espalda, el mechón de la frente y, al lanzar, la estela del color del palo.
- **Siempre** (la ilustración de referencia que mandaste el 24-dic-2026, guardada en `assets/rosterimagenes/Eledar-referencia.webp`, fuera de git como los retratos):
  - el pelo castaño oscuro, peinado hacia un lado, con un mechón caído sobre la frente;
  - las orejas de elfo, largas y en punta;
  - los ojos gris azulados;
  - la sonrisa ancha, con un colmillo;
  - la camisa blanca abierta, con botones, y un medallón de oro redondo colgado de una cadena;
  - el abrigo largo azul petróleo oscuro con estrellas y lunas crecientes blancas, de cuello alto, con la capucha caída sobre el hombro y forrada en gris lavanda;
  - el cinturón de cuero marrón con hebilla y una faja de rayas azules y blancas que cuelga de la cintura;
  - los guantes de cuero marrón.
- **Las cartas:** el dorso azul oscuro con un marco blanco. La que lanza brilla en azul, con el dibujo en línea blanca.
- **Los colores de los palos:** la carta es siempre azul con marco blanco, como en la referencia. El palo se ve en el símbolo del centro y en el color de la estela: Bastos naranja (fuego), Copas azul claro (agua), Oros dorado (vida) y Espadas violeta (rayo).

## 2. Animación de referencia: Lanzar carta

Es el golpe que más lo define (tu decisión del 24-dic-2026). Cuatro poses clave, cada una con su silueta:

| Pose | Silueta | Qué comunica |
|---|---|---|
| Saca | Alta y estrecha, vertical | Saca la carta del mazo con un giro de dedos, a la altura del hombro: el truco empieza |
| Arma | Compacta y enroscada, el brazo cruzado por el pecho | La muñeca se arma hacia atrás, el peso en la pierna de atrás |
| Lanza | Una línea larga hacia delante, del pie de atrás a la mano | Latigazo: el brazo se suelta entero y la carta sale con la estela de su palo |
| Remate | Abierta, el brazo estirado con los dedos abiertos | «¿Lo has visto?»: el gesto de mago que termina el truco |

Se revisan en la página local `concepto-eledar.html`, con su propio visor (puerto 5193). Las piezas de dibujo son suyas (`app/src/brawl/arte/eledar-piezas.ts`), y la pose y el lanzamiento están en `app/src/brawl/arte/eledar-lanzar.ts`. La técnica de poses, contorno y revisión es la común.

![Las cuatro poses de Lanzar carta](referencias/eledar-lanzar-4-poses.png)

*Saca, arma, lanza y remate. Arriba a ×4; abajo, a tamaño real del juego y a ×2. La carta va con el palo de Bastos (estela naranja).*

Correcciones del primer borrador (24-dic-2026), revisado a ×4 y ×8:
- **La sonrisa ancha,** su seña, era una rayita y no se leía. Ahora es grande, con los dientes de arriba y el colmillo.
- **La boca tapada:** con la cabeza pegada a los hombros, el brazo que lanza pasaba a la altura de la barbilla. Le alargué el cuello (es esbelto) y aparté los codos de la cara.
- **En «Saca»,** la carta le tapaba la cara. Ahora la enseña delante del hombro.
- **La camisa blanca** quedaba tapada por el brazo cercano. Ahora asoma el cuello de la camisa, abierto, bajo la barbilla.
- **El medallón:** la cadena larga y amarilla parecía una llave. Ahora la cadena es corta y oscura, y se ve el disco redondo.

Pendiente de tu aprobación. Con las cuatro poses aprobadas sigue la secuencia completa del golpe en el juego y, después, el repertorio por bloques.

