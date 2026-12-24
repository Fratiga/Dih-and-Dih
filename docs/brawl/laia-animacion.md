# Laia: animación

Se trabaja siguiendo la [guía de animación](guia-de-animacion.md), §6. Kit aprobado el 24-dic-2026 en [laia-kit.md](laia-kit.md).

## 1. Quién es y cómo se mueve

Laia es delgado, ligero y preciso. Pelea como un esgrimista con dos estoques: de perfil, poco cuerpo de cara al rival, los pies en línea y el peso siempre listo para saltar adelante o atrás. No malgasta movimiento. Cada golpe sale recto y vuelve a la guardia. Lo tramposo está en dónde golpea: por la espalda, desde donde no lo ves venir. Tiene algo de incómodo y de reservado, como en tus dibujos: el flequillo le tapa media cara y mira de reojo.

- **Peso:** poco. Se hunde poco al pisar y apenas frena al girar. Los golpes que recibe lo mandan lejos.
- **Ritmo:** rápido. Anticipaciones cortas, impactos secos y recuperaciones limpias. La estocada a fondo es lo único largo: recoge el peso, lo suelta de golpe y se queda un instante estirado.
- **La esgrima se ve en el cuerpo:**
  - en guardia, el brazo del estoque delante y el otro alzado detrás;
  - al tirarse a fondo, la pierna de delante doblada sobre el pie y la de atrás estirada;
  - el brazo libre siempre va de contrapeso, al revés que el golpe.
- **Secundario:** la melena larguísima (con retraso y pasándose de largo), los faldones del abrigo y el cuello de piel.
- **Siempre:**
  - la melena rubia clara, atada al final, con el flequillo sobre un ojo;
  - los ojos negros, sin iris;
  - la piel pálida;
  - el abrigo negro largo y abierto con el cuello de piel gris;
  - el chaleco gris a cuadros sobre la camisa clara, y la gargantilla;
  - las botas negras con la banda gris en el tobillo;
  - los dos estoques.

Referencias de aspecto en `docs/brawl/referencias/laia/` (tus seis imágenes del 24-dic-2026; el halo y las alas de una de ellas no son suyos, eran una broma). Retratos del elenco en `assets/rosterimagenes/Laia.png` y `Laiapick.png`.

## 2. Animación de referencia: la estocada a fondo

Es el Fuerte (tu decisión del 24-dic-2026). Fija cómo se mueve su cuerpo y cómo lleva los estoques. Cuatro poses clave, cada una con su silueta:

| Pose | Silueta | Qué comunica |
|---|---|---|
| Recoge | Compacta, el peso atrás, el estoque recogido junto al pecho y el otro alzado detrás | El muelle que se carga |
| Impulso | Diagonal hacia delante, la rodilla de delante en el aire | La pierna de atrás lo dispara |
| A fondo | Larga y baja, una línea del pie de atrás a la punta del estoque | Todo el cuerpo detrás de la punta |
| Vuelve | Erguida, el estoque sacudido hacia abajo, el abrigo cayendo hacia delante | Vuelve a la guardia sin perder el equilibrio |

Se revisan en la página local `concepto-laia.html` (visor de Brawl). Las piezas de dibujo son suyas (`app/src/brawl/arte/laia-piezas.ts`), y la pose y la estocada están en `app/src/brawl/arte/laia-estocada.ts`. La técnica de poses, contorno y revisión es la común.

![Las cuatro poses de la estocada a fondo](referencias/laia-estocada-4-poses.png)

*Recoge, impulso, a fondo y vuelve. Arriba a ×4; abajo, a tamaño real del juego y a ×2.*

Correcciones del primer borrador (24-dic-2026), revisado a ×4 y ×16:
- **La melena no se veía:** iba por detrás del abrigo y parecía pelo corto. Ahora cae por la espalda por encima del abrigo y del cuello de piel, y al lanzarse se queda atrás como una estela.
- **Los faldones del abrigo eran cortos:** ahora llegan casi a la rodilla, como en las referencias.
- **En «Vuelve», el arco de la sacudida parecía la hoja de una guadaña:** ahora son dos rayitas junto a la punta.
- **La estela de la estocada tapaba la mano y la hoja:** ahora va por encima y por debajo de la hoja.

Pendiente de tu aprobación. Con las cuatro poses aprobadas sigue el kit en la simulación y la secuencia completa del golpe en el juego.

