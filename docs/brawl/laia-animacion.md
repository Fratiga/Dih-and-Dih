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

**Segundo repaso (25-dic-2026):**
- **Aéreos de Ligero:** dibujos propios, golpes cortos y secos sin preparación (tajo rápido, pinchazo, talonazo, corte arriba y pinchazo abajo).
- **Aéreos de Fuerte:** saca el estoque, el arma de sus golpes Fuertes. Giro con el estoque (una vuelta más lenta y más ancha), estocada aérea, tajo atrás, estocada arriba y estocada abajo. Lo envaina antes de aterrizar.
- **Forma ajena:** se dibuja con el arte del rival. La burla también: imita la del rival más cercano con su aspecto.
- **Brazo alzado:** al apartarse el pelo, al subir, con la honda y en la victoria, el brazo cercano pasaba por delante de la cara. Ahora sube con el codo hacia atrás, por detrás de la cabeza.
- **Melena:**
  - en las poses bajas termina antes del suelo (la punta se aplastaba contra él y se veía una barra amarilla);
  - tumbada, se extiende por el suelo alrededor de la cabeza.
- **Rayas de velocidad del estoque:** van detrás del cuerpo, no alrededor de la hoja (parecían tres garras).

- **Envainar:** el estoque ya no desaparece de golpe. Entra en la vaina en dos fotogramas: primero medio metido, siguiendo la línea de la vaina, y después solo con la empuñadura en la boca. La mano y la hoja se colocan solas en la boca de la vaina (`envainando` en `laia-estocada.ts`). Va en la estocada a fondo, al desenvainar hacia arriba, en la estocada al cielo, en la definitiva y en los aéreos de Fuerte.
- **Ojos de cambiante con Forma ajena:** con Torvrena, ojos negros enteros; con Hooey, círculos negros en lugar de espirales; con Cassius, nada, porque sus ojos nunca se ven.

**Tercer repaso (25-dic-2026).** El usuario dijo «demasiado agresivamente de perfil, se ve raro en ciertas poses y ataques», y que mirara hacia dónde se doblan las rodillas.
- **Rodillas:** la regla vieja doblaba la pierna de atrás hacia atrás, como la pata de un pájaro, en las 48 poses que lo pedían. Ahora la rodilla apunta siempre hacia donde apuntan los dedos del pie (`pz` en `laia-estocada.ts`). `node tools/brawl-rodillas-laia.ts` revisa las 292 piernas de todas las poses.
- **Vista de 3/4:** las poses tenían los dos hombros casi en el mismo punto, y las caderas también. Al pintar se separan: el hombro cercano hacia la espalda, el lejano hacia el pecho, y las caderas algo menos (`enTresCuartos`). Con la mano por encima del hombro se separan menos.
- **Cara:** casi de frente y centrada en la cabeza, como en las referencias. El flequillo tapa el ojo de atrás y el ojo visible queda cerca del centro, con un toque de nariz. Un mechón cae por delante del hombro.
- **Torso:** más ancho y de pecho, con el chaleco en el centro, el costado en sombra estrecho y el cuello de piel más ancho. La melena de atrás va menos echada hacia atrás.
- **Brazo cercano alzado por delante de la cabeza:** se pinta detrás de la cabeza, para que no tape la cara (desenvainar arriba, la estocada al cielo, la estocada arriba en el aire). Con la mano en la nuca, al apartarse el pelo, sigue por encima.

**Cuarto repaso (25-dic-2026).** El usuario dijo «se ve algo raro en partes su pelo, y su cara también». Revisado a tamaño real, ampliado ×15:
- **Agujero en la mejilla:** entre el borde de la cara y el mechón de delante quedaba un hueco de un píxel, y el contorno lo rellenaba de negro. Ahora el mechón se monta sobre el borde de la cara y sigue la mandíbula.
- **Boca:** era larga y estaba a la altura de la nariz, así que se leía como un bigote. Ahora es corta y está más abajo.
- **Píxeles sueltos de piel:** asomaban por detrás del flequillo. El flequillo llega ahora hasta el borde de atrás de la cara.
- **Melena:** era un bloque liso de borde recto. Ahora son tres mechones con su onda y su ancho sobre un fondo en sombra, juntos en la cinta y abiertos en la punta.
- **Mechón de delante:** más corto y curvado; ya no es una raya recta sobre el pecho.

**Quinto repaso (25-dic-2026).** El usuario dijo «se sigue viendo raro su pelo y su cara, tal vez la forma de la cabeza no me convence». Comparada con Torvrena a la misma escala, la cabeza medía unos 18 px de ancho con el pelo y la cara visible solo 5 o 6, metida entre el flequillo, la melena y el mechón. Cabeza nueva:
- la cara es ancha y alta, con la barbilla marcada, y el pelo es fino alrededor;
- se ven los dos ojos;
- el flequillo va de lado: cruza la frente en diagonal y tapa solo la parte de arriba del ojo de atrás;
- el mechón de delante es fino y sigue la mandíbula;
- la melena es más estrecha arriba, para encajar con la cabeza.

**Sexto repaso: la cabeza en píxeles (25 y 26-dic-2026).** El usuario descartó todas las cabezas hechas con polígonos: la cara no tenía una perspectiva coherente y el flequillo parecía puesto encima. La cabeza es ahora un mapa de píxeles completo, con cráneo, cara, facciones y pelo como una sola pieza (`laia-cabezas-mapas.ts`, pintado por `laia-cabezas.ts`).
- **De dónde sale:** de la referencia 4 del usuario, en 3/4 y reflejada para mirar a la derecha. Se ven la oreja y el ojo negro junto a ella, el flequillo tapa el ojo lejano y caen cortinas de pelo a los dos lados.
- **Recta:** reducir el dibujo tal cual dejaba la cabeza agachada, como en la referencia, y el usuario la vio «muy chueca». El mapa va derecho, con el cráneo centrado sobre la cara.
- **Sin giros pequeños:** el juego ya no gira la cabeza con las inclinaciones de 4 a 20° de las poses, porque girar pixel art unos grados lo deforma. Solo gira a partir de 35°: tumbado, caídas y saltos mortales.
- **Ojos:** el ojo visible es un óvalo negro de 3×3 con el brillo arriba. El usuario lo pidió algo más grande y dijo «así se parece más».
- **Melena colgado del borde:** el tope de largo usaba el suelo del escenario, y colgada la melena salía de lado como una coleta. Ahora usa los pies cuando quedan por debajo.

**Séptimo repaso: dirección «frío y calculador» (26-dic-2026).** Laia es hombre. El usuario pegó una revisión que pedía identidad de actuación y eligió «frío y calculador». Todo está en `docs/brawl/laia-direccion.md`:
- la cabeza quieta, la daga escondida y la mano libre a la espalda;
- erguido y estrecho, con golpes secos;
- la forma verdadera de cambiante según el dibujo del creador: pelo blanco corto y ojos negros grandes.

La entrada, la victoria y la derrota salían como guardia por la caché del dibujo, y el mismo fallo lo tenían Cassius y Hooey en `arte/indice.ts`. Las rodillas se doblan ahora siempre hacia delante.
