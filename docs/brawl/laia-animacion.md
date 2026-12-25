# Laia: animación

Se trabaja siguiendo la [guía de animación](guia-de-animacion.md), §6. Kit aprobado el 24-dic-2026 en [laia-kit.md](laia-kit.md).

## 1. Quién es y cómo se mueve

Laia es delgado, ligero y preciso, y es más ladrón que espadachín. Pelea con una daga empuñada al revés, de perfil, con poco cuerpo de cara al rival y el peso siempre listo para saltar adelante o atrás. Lleva el estoque envainado en la cadera y solo lo saca para la estocada a fondo. No malgasta movimiento. Cada golpe sale recto y vuelve a la guardia. Lo tramposo está en dónde golpea: por la espalda, desde donde no lo ves venir. Tiene algo de incómodo y de reservado, como en tus dibujos: el flequillo le tapa media cara y mira de reojo.

- **Peso:** poco. Se hunde poco al pisar y apenas frena al girar. Los golpes que recibe lo mandan lejos.
- **Ritmo:** rápido. Anticipaciones cortas, impactos secos y recuperaciones limpias. La estocada a fondo es lo único largo: recoge el peso, lo suelta de golpe y se queda un instante estirado.
- **El ladrón se ve en el cuerpo:**
  - en guardia, agazapado, con la daga al revés delante del pecho;
  - al tirarse a fondo con el estoque, la pierna de delante doblada sobre el pie y la de atrás estirada;
  - el brazo libre siempre va de contrapeso, al revés que el golpe.
- **Secundario:** la melena larguísima (con retraso y pasándose de largo), los faldones del abrigo y el cuello de piel.
- **Siempre:**
  - la melena rubia clara, larga, lisa y suelta, con solo la punta atada, y el flequillo sobre un ojo;
  - los ojos negros, sin iris;
  - la piel pálida;
  - el abrigo negro largo y abierto con el cuello de piel gris;
  - el chaleco gris a cuadros sobre la camisa clara, y la gargantilla;
  - las botas negras con la banda gris en el tobillo;
  - la daga en la mano y el estoque en su vaina, en la cadera.

Referencias de aspecto en `docs/brawl/referencias/laia/` (tus seis imágenes del 24-dic-2026; el halo y las alas de una de ellas no son suyos, eran una broma). Retratos del elenco en `assets/rosterimagenes/Laia.png` y `Laiapick.png`.

## 2. Animación de referencia: la estocada a fondo

Es el Fuerte (tu decisión del 24-dic-2026). Fija cómo se mueve su cuerpo y cómo lleva los estoques. Cuatro poses clave, cada una con su silueta:

| Pose | Silueta | Qué comunica |
|---|---|---|
| Recoge | Compacta, agazapada, la mano en la empuñadura del estoque y la daga al revés delante | El muelle que se carga |
| Impulso | Diagonal hacia delante, desenvainando, la rodilla de delante en el aire | La pierna de atrás lo dispara |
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

**Más ladrón que espadachín (24-dic-2026, tu comentario):** el arma es la daga, al revés. El estoque va envainado en la cadera: en «Recoge» echa mano a la empuñadura, en «Impulso» desenvaina al salir, a fondo se tira con él con la daga de contrapeso, y en «Vuelve» lo sacude antes de envainarlo, con la daga ya delante. La daga, al revés, lleva la hoja hacia abajo por delante del pecho: a lo largo del antebrazo la tapaba el cuerpo.

**La cara (24-dic-2026, tu comentario: «se ve rara en todos los frames»):** de perfil estricto, la cara era una tira pálida estrecha delante del pelo, con la barbilla y la nariz en pico, partida por el flequillo, y el ojo entornado parecía un tajo. Ahora la cabeza es de tres cuartos, como en tus referencias: un óvalo pálido con el ojo negro almendrado grande y su punto de luz, y el flequillo de lado sobre el otro ojo.

**Tres cuartos, como el resto del elenco (24-dic-2026, tu comentario: «el resto no está tan de perfil»):** comparada a tamaño real con Torvrena, Cassius y Eledar, Laia estaba casi de perfil: el torso estrecho, la melena tapando la mitad del pecho y abrigo, mangas y pantalón fundidos en una sola mancha negra. Ahora:
- el pecho va de tres cuartos, con los hombros más anchos;
- el abrigo está abierto, con las dos solapas y su filo de luz, y en medio se ven el chaleco gris, la camisa y la gargantilla;
- el cuello de piel va de hombro a hombro;
- el faldón de delante cae por delante del muslo;
- el pantalón es algo más claro que el abrigo;
- la melena cae por detrás de la espalda;
- la cara ocupa más de la cabeza, más de frente.

De paso apareció un fallo: en el torso, lo que se llamaba «delante» apuntaba hacia atrás, y por eso la camisa, la gargantilla y el borde del abrigo salían en la espalda.

**La melena suelta (24-dic-2026, tu comentario: «parece cola de caballo, no es la idea»):** salía de un punto de la nuca como un tubo estrecho atado. Ahora es una cortina ancha que nace de toda la parte de atrás de la cabeza y cae suelta sobre la espalda del abrigo, por detrás del torso, con solo la punta atada.

Aprobadas el 24-dic-2026 («aceptable»).

## 3. La secuencia completa en el juego (24-dic-2026)

La estocada a fondo se juega entera (`app/src/brawl/arte/laia-repertorio.ts`, `fotogramaFuerte`). Sobre los tiempos del golpe (impulso en el 8, activo del 13 al 15, total 44):

| Ticks | Qué hace |
|---|---|
| 0-6 | De la guardia a echar mano a la empuñadura |
| 7-11 | Desenvaina al salir |
| 12-19 | A fondo; el impacto se sostiene durante la pausa del golpe |
| 20-33 | Vuelve y sacude el estoque |
| 34-39 | Envaina, con la hoja hacia atrás |
| 40 en adelante | Vuelve a la guardia |

Antes de cada clave van uno o dos intermedios. Se grabó en el juego con `node tools/brawl-grabar.mjs laia-fuerte <carpeta>`, conectando con el maniquí y en el aire.

Poses nuevas:
- **Guardia:** agazapado, con la daga al revés delante del pecho, el estoque envainado y la otra mano cerca de la empuñadura.
- **Envaina.**

El resto de estados usa de momento esa guardia, que respira, más un salto y un paso sencillos. El repertorio completo por bloques es lo siguiente.

