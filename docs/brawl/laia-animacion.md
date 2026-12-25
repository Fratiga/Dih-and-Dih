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

## 4. El repertorio completo (25-dic-2026)

Está en `app/src/brawl/arte/laia-repertorio.ts`, con la misma técnica que el resto del elenco:
- claves alineadas con las cajas de cada golpe;
- intermedios antes de cada clave;
- los ligeros y medios a su ritmo;
- ciclos atados a la distancia;
- dibujos de paso entre estados.

El arma es siempre la daga al revés, en la mano lejana; la mano cercana queda libre. Por bloques:

- **Reposo:** un bucle de 360 fotogramas. Cambia el peso de pierna, hace girar la daga entre los dedos y se aparta el flequillo. Respira en escalones de un píxel.
- **Desplazamiento:**
  - anda agazapado y sigiloso;
  - corre bajo y volcado, con la melena y el abrigo detrás;
  - arranca, derrapa, pivota y se asienta.
- **Aire:**
  - impulso, subir, cumbre, caer y caída rápida;
  - doble salto con voltereta;
  - aterrizar, salto en la pared, esquiva aérea (envuelto en el abrigo) e indefenso.
- **Golpes de suelo:**
  - cuchillada de revés;
  - dos puñaladas;
  - estocada a fondo;
  - tajo al tobillo;
  - barrido;
  - deslizarse por el suelo;
  - cuchillada y arco hacia arriba;
  - desenvainar hacia arriba (el antiaéreo, con el estoque);
  - resbalón al correr;
  - burla: lanza la daga al aire y la recoge sin mirar.
- **Aéreos:** giro con la daga (da una vuelta entera), puñalada de frente, patada atrás, tajo hacia arriba y puñalada hacia abajo. Los de Ligero y Fuerte usan los mismos dibujos a su tiempo.
- **Especiales:**
  - la honda: la saca, la hace girar por encima de la cabeza y suelta;
  - Leer las intenciones: el ojo muy abierto, y luego le señala con la daga;
  - el contraataque: aparece agachado a su espalda y le da la puñalada;
  - Estocada al cielo: desenvaina en diagonal y vuela detrás de la punta;
  - Esconderse: se envuelve en el abrigo y se agazapa;
  - «Por la espalda»: desaparece, aparece detrás, puñaladas alternas y remata desenvainando a fondo.
- **Agarres:**
  - alcanzar, fallar y sujetar (con la daga delante);
  - los cuatro lanzamientos;
  - Manos largas: le mete la mano en el bolsillo;
  - Forma ajena: le toca la cara y la suya se rompe en pedazos;
  - rodillazo y golpe con el pomo.
- **Defensa y reacciones:**
  - cubrirse, guardia rota, esquiva y rueda;
  - golpeado (leve, de frente y por la espalda) y despedido;
  - tumbado, sentado, rodilla y levantarse;
  - trastabillar, agarrado, atrapado y parado.
- **Bordes y partida:**
  - colgado y trepar;
  - entrada: sale de las sombras y saca la daga dándole vueltas;
  - victoria: la hace girar y se la guarda;
  - derrota: sentado, abrazado a las rodillas.

**Correcciones del primer repaso,** en la hoja de poses de `concepto-laia.html`:
- La vaina salía siempre en la misma diagonal, como un palo. Ahora cuelga de la cadera según la inclinación del cuerpo.
- Las estelas de la daga eran medias lunas gruesas que parecían guadañas. Ahora miden 2 px.
- La melena se metía por el suelo en las poses bajas. Ahora no pasa del suelo.
- Al alzar el brazo cercano (subir, la honda, apartarse el pelo, la victoria y Forma ajena), pasaba por delante de la cara. Ahora va por detrás de la cabeza.

**Pendiente:**
- dibujos propios para los aéreos de Ligero y Fuerte;
- el dibujo de Forma ajena con la forma del rival;
- que la burla imite al rival, como proponía el kit;
- la melena del tumbado, que queda como un bulto junto a la cabeza.

