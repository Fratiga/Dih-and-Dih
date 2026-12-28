# Cassius: animación

Se trabaja siguiendo la [guía de animación](guia-de-animacion.md), §6. Kit aprobado el 9-dic-2026 en [juego-de-pelea.md](../juego-de-pelea.md).

## 1. Quién es y cómo se mueve

Cassius es alto, flaco y ligero. Con la ballesta en la mano se mueve como un pistolero de cartel: erguido, el brazo estirado del todo, la otra mano en la cadera, el cigarro humeando y la sonrisa enorme. Todo lo hace con pose, para que lo vean. Sin la ballesta es un desastre: los golpes salen con los ojos cerrados, apartando la cara, y el cuerpo va detrás del brazo en vez de empujarlo.

- **Peso:** poco. Se hunde poco al pisar, se le levantan los pies con nada y los golpes que recibe lo mandan lejos, con aspaviento (se le vuela el sombrero, rueda).
- **Ritmo:** rápido para moverse y para desenfundar. Lento y quieto solo cuando apunta, carga o presume.
- **El miedo se ve en el cuerpo:**
  - con coraje: erguido, barbilla alta, sonrisa ancha;
  - con miedo: hombros encogidos, un ojo asomando bajo el ala, gotas de sudor, sonrisa forzada.
- **Secundario:** el poncho (va con retraso y se abre al girar), el pelo largo, la pluma del sombrero y el humo del cigarro.
- **Siempre:** los ojos tapados por la sombra del ala (franja negra), salvo con miedo (uno) y en la definitiva; el cigarro; el aro dorado; el ribete de triángulos amarillos del poncho; el paño verde en la cadera.

## 2. Animación de referencia: el disparo cargado

Es su golpe más propio (la ballesta, la pose de pistolero, la carga que pidió su jugador) y fija su estilo, como el fuerte fijó el de Torvrena. Cuatro poses clave, cada una con su silueta:

| Pose | Silueta | Qué comunica |
|---|---|---|
| Desenfunda | Alta y estrecha, el codo atrás | Echa mano a la funda con chulería |
| Carga | Una «T» tumbada: el brazo y la ballesta en línea recta hacia el rival | Puntería: todo quieto salvo la punta que brilla |
| Disparo | Diagonal hacia atrás: el retroceso lo echa para atrás | El disparo es fuerte y él no tanto |
| Presume | Compacta y vertical, la ballesta junto a la cara | Sopla la punta: «¿lo visteis?» |

Se revisan en la página local `concepto-cassius.html` (visor de Brawl). Las piezas de dibujo son suyas (`app/src/brawl/arte/cassius-piezas.ts`); la técnica de poses, contorno y revisión es la común.

![Las cuatro poses del disparo cargado](referencias/cassius-disparo-4-poses.png)

*Desenfunda, carga, disparo y presume. Arriba a ×4; abajo, a tamaño real del juego y a ×2.*

Correcciones tras la referencia de cuerpo entero del usuario (9-dic-2026):
- **Poncho de verdad:** en forma de A, hasta la cadera, con el escote en pico, una punta delante y otra detrás, y la banda de triángulos cerca del borde. El brazo de la ballesta sale por el costado y el poncho cae sobre su hombro.
- **Chaparreras:** perneras anchas, abiertas en campana sobre la bota. El verde es lo que asoma entre ellas, una uve en la entrepierna; no es un paño.
- **Cabeza:** melena ondulada con volumen, bigote de manillar con la punta hacia arriba, aro dorado grande.
- **Presume:** una ballesta no echa humo. Cassius le echa encima una bocanada de su cigarro para que parezca que humea como un revólver: es puro postureo.

## 3. Intermedios y temporización

Las poses son datos (puntos del cuerpo) y los intermedios salen de mezclarlas (`mezclaC` en `arte/cassius-disparo.ts`), como en el repertorio de Torvrena. Ticks a 60 por segundo:

| Tramo | Ticks | Dibujos |
|---|---|---|
| Desenfundar (↓↙←) | 0-13 | echa mano (0-2, anticipación: el codo atrás), desenfunda (3-5), dos intermedios hacia la postura (6-9), se pasa un pelo hacia arriba (10-11) y asienta |
| Cargar (Ligero mantenido) | 0-70 | la postura con los dientes apretados; el virote brilla por niveles (nivel 1 a los 30, nivel 2 a los 70); con la carga llena le tiembla el pulso (1 px cada dos fotogramas) y suda |
| Disparo | 0-5 | suelta (0-1) y el retroceso (2-5); el virote sale recto hacia la mira y es la ballesta la que salta. Un disparo flojo solo lleva medio retroceso |
| Recuperación | 6-13 | dos intermedios de vuelta a la postura |
| Tras la carga llena | 6-46 | en vez de volver, presume: la bocanada llega a la punta, sonríe, respira, y vuelve. Es una recuperación larga y castigable: no puede contenerse |

![La secuencia completa](referencias/cassius-disparo.gif)

Herramientas: `tools/brawl-tira-fotogramas.py` (fotogramas sueltos ampliados) y `tools/brawl-gif-tira.py` (el GIF) sobre la tira que guarda la página.

Estado (9-dic-2026): aprobada por el usuario («adelante»). Después se hizo todo el repertorio de una vez, a petición suya, y no por bloques.

## 4. El repertorio entero

- **Dónde está.** `app/src/brawl/arte/cassius-repertorio.ts`, con las poses de todo lo demás, y `arte/indice.ts`, que lo conecta al juego.
- **Cómo se describe.** Cada dibujo es una pose de cuerpo entero (`PoseC`).
- **Qué cubre.** Las secciones de la guía, §2:
  - **Reposo de dos caras:**
    - chulo: respira, se toca el ala y tira la ceniza;
    - con miedo (rival encima o poco coraje): encogido, un ojo asomando, sudando y temblando.
  - **Desplazamiento:**
    - andar chulesco con la mano en la cadera;
    - correr sujetándose el sombrero;
    - arranque, derrape, pivote y asentar el peso.
  - **Salto y aire:**
    - impulso, subir, cumbre, caer y aterrizar;
    - el doble salto pataleando;
    - esquiva aérea hecho una bola;
    - indefenso agitando los brazos;
    - salto en pared.
  - **Golpes sin la ballesta, todos torpes y con los ojos cerrados:**
    - bofetada, patadita a la espinilla, culatazo que se pasa de largo;
    - pisotón, patada de tierra, barrido que lo deja sentado;
    - manotazo, sombrerazo;
    - empujón al correr.
  - **Aéreos:** pataleo, molinete, patadas, coz, culatazos, sombrerazo y las dos botas.
  - **La postura de tiro (animación de referencia):**
    - desenfundar, cargar y disparar;
    - presumir tras la carga llena;
    - apuntar con calma, recargar y enfundar;
    - el clic sin virotes;
    - se le cae la ballesta sin coraje.
  - **Especiales:**
    - Marca del cazador (suelo y aire);
    - disparo al vuelo, disparo hacia arriba;
    - Zancada, céfiro;
    - a la carrera (27-dic-2026): Ligero el empujón, Medio el **resbalón** (se tira en plancha con la bota por delante, se desliza casi tumbado con los brazos al aire, frena y acaba sentado) y Fuerte el tropezón (antes un especial con ↓↘→);
    - «¡Cúbreme!», con Billy, Voss o Victor (dibujados en `cassius-piezas.ts`, `secuaz`);
    - «Sin Perdón», con el ojo a la vista.
  - **Agarres:**
    - alcanzar, fallar, sujetar con el brazo estirado y miedo;
    - los cuatro lanzamientos (el de atrás, empujar y salir corriendo);
    - golpes al agarrado;
    - a quemarropa.
  - **Defensa y reacciones:**
    - la guardia del cobarde, encajar, guardia rota con estrellitas;
    - agazaparse, rodar;
    - golpeado (flojo, de frente, por la espalda), despedido;
    - tumbado, levantarse, recuperación técnica;
    - agarrado (empuja, tira, patalea), atrapado en una trampa;
    - parado, trastabillar, KO.
  - **Bordes:** colgado y trepar.
  - **Partida:**
    - entrada silbando y tocándose el ala;
    - victoria contándolo y echando humo a la ballesta;
    - derrota haciéndose el muerto y mirando de reojo.
- **En pantalla.**
  - Virotes con asta, punta y plumas; los que perforan, con estela brillante.
  - La bola de la marca.
  - La mira sobre el rival marcado y la tierra en la cara del cegado.
  - En el marcador, los virotes del cargador y la barra de coraje.
  - Sonidos de la cuerda y del clic.
- **Paletas:** cuatro, para cuatro jugadores con Cassius (roja, azul, oliva y morada).
- **Grabación.** `node tools/brawl-grabar.mjs cassius-<guion>`, con los guiones reposo, desplazamiento, kit, suelo, golpes, aire, aereos, reacciones y momentos.
- **PDF de evaluación.** `python tools/brawl-pdf-cassius.py <carpeta> <salida.pdf>`, con los textos de `node tools/brawl-textos-cassius.ts`.


Cómo se revisan: el visor de Brawl (`tools/brawl-visor.cmd`) sirve `concepto-cassius.html`; con `?guardar=<nombre>` guarda la hoja en `app/visor-capturas`, y `python tools/brawl-recortes.py <hoja> <carpeta>` recorta y amplía cada pose.

## 5. Revisión del usuario (10-dic-2026)

Tras el primer PDF, el usuario pidió una corrección de dirección artística (sin rehacer el personaje ni tocar el kit):

- **Larguirucho.** `alargar()` en `cassius-disparo.ts` dibuja cada pose con otras medidas:
  - piernas un 17 % más largas y brazos un 20 % más largos;
  - el cuello 2,5 px más largo;
  - en los brazos doblados, la mano se queda donde estaba y el codo sale hacia afuera, huesudo;
  - los pies siguen donde estaban.
  
  Además, piezas más flacas: brazos, chaparreras, torso estrecho y poncho más estrecho.
- **Los ojos no se ven nunca** (como Jigen): una sombra sólida bajo el ala, de la sien a la nariz (lo pidió también su creador: «en lugar de las dos rayitas, ensombrecer esa línea por completo»).
  - Sin sombrero, el cráneo entero con la melena aplastada y el flequillo tapando los ojos.
  - Solo en «Sin Perdón» asoma un ojo.
- **El poncho cuelga de los hombros.** La inercia lo mueve entero y poco (tope de 3,5 px): no es una bandera.
- **La ballesta enfundada** se ve en la cadera colgando hacia el suelo: la funda de cuero con la culata asomando.
- **El humo del cigarro está vivo:** volutas que suben, se mecen, crecen y se deshacen con el reloj del juego, y se quedan atrás al moverse.
- **Reposo:** un bucle de 420 fotogramas que no se queda quieto.
  - Cambia el peso de pierna, da una calada y suelta el humo, tira la ceniza y se toca el ala.
  - El poncho se mece.
- **Miedo:** se encoge con las rodillas juntas y tira del ala del sombrero hacia abajo con las dos manos, temblando.
- **Niveles de coraje** (sustituyen al antiguo «valor», que se quitó el 11-dic-2026: Cassius nunca se vuelve un héroe). El cuerpo dice cuánto coraje le queda (`nivelMiedo` en `cassius-repertorio.ts`, calculado en `arte/indice.ts`):
  - **alto:** el reposo normal, chulo, con el cigarro;
  - **medio:** «Guardia nerviosa», que mira atrás de reojo y suda;
  - **bajo:** «Guardia encogida», con las rodillas juntas, y en la postura «Postura con poco coraje», echado atrás y temblando;
  - **agotado:** «Guardia con miedo», agarrado al ala con las dos manos.
  
  Con el rival a menos de 50 px se le ve un nivel peor.
- **Carrera** (rehecha el 11-dic-2026; la intención viene de la de Doorman en Deadlock, descrita por el usuario, sin ver la animación). Volcado hacia delante unos 34°, con la cabeza por delante de los pies. Una mano aplasta el sombrero contra la cabeza; el otro brazo, casi recto, va y viene en diagonal. Zancadas largas y asimétricas: una pierna sube más que la otra. El poncho flamea atrás. Se lee como una huida desesperada y sin dignidad, no como la andadura acelerada. «Arranca» tiene el impulso más volcado todavía; el derrape y el pivote no cambian.
- **Bofetada en cinco tiempos:**
  1. prepara, con la palma abierta bien atrás;
  2. impulso, con el peso de más;
  3. contacto: la palma con los dedos arriba, «¡plaf!»;
  4. le duele la mano y la sacude;
  5. se recompone.
- **Sombrerazo completo:**
  1. se lo arranca (la cabeza entera);
  2. lo echa atrás;
  3. lo barre por encima como un matamoscas;
  4. se pasa;
  5. se lo encasqueta con la palma.
- **Más torpeza:**
  - manotazo como quien espanta una avispa;
  - patadita echándose atrás con los brazos como aspas;
  - pisotón de niño en un charco;
  - el agarre estirándose sin querer acercarse.

## 6. Revisión integral (11-dic-2026)

- **Aéreos rehechos.** Los 15 tienen ahora cinco tiempos (anticipación, ejecución, contacto, seguimiento y recuperación) y una silueta propia. El contacto lleva un trazo (rayas o arco) en la dirección del golpe. Los tiempos de las claves están en los datos sin el ritmo lento; el dibujo los estira solo en los ligeros y medios.

| Dirección | Ligero | Medio | Fuerte |
|---|---|---|---|
| neutro | patadita: rodilla y puntapié estirándose de más | pataleo de bicicleta: se hace una bola y patalea con los ojos apretados | molinete: una vuelta entera de ballesta (atrás, arriba, delante, abajo) |
| adelante | puntapié a la cintura | doble patada de columpio, echado atrás | culatazo a dos manos en diagonal hacia abajo, y se pasa de largo |
| atrás | talonazo sin mirar | coz de mula, después de mirar atrás con miedo | se cruza la ballesta y la lanza atrás sin mirar |
| arriba | manotazo de avispa | sombrerazo con la cabeza descubierta | culata hacia arriba, como quien levanta una tapa |
| abajo | pisotón con una bota | dos botas tiesas, agarrado al sombrero | picado con la culata por delante |

- **Recuperación de los aéreos ligeros** (23-dic-2026, a raíz de una revisión del PDF: «ocupa buena parte de su secuencia en una postura bastante recogida»). El golpe se sostiene un par de fotogramas más, ya sin trazo. Después el cuerpo no vuelve a la bola de la cumbre: va hacia la pose que el salto dibujará a continuación según la velocidad vertical (`poseAireLibre`), que casi siempre es la caída con las piernas sueltas. El manotazo hacia arriba deja las piernas colgando en vez de recogidas. Los tiempos del golpe no cambian.
- **Caída rápida.** Tieso como un lápiz, con las piernas juntas abajo y las dos manos apretando el sombrero.
- **Recarga virote a virote.** Baja la ballesta, tensa y mete un virote cada 30 fotogramas, y repite.
- **Cabeza cuando el sombrero sale despedido.** Antes, en las reacciones, el sombrero se separaba y dejaba la sombra de los ojos flotando. Ahora se dibuja la cabeza entera con el flequillo sobre los ojos.
- **Boca abierta.** Ahora es ancha y baja, con una sola fila de dientes, y el cigarro cuelga del labio. La de antes, alta y con mucho blanco, se leía como un ojo con la cabeza inclinada.


## Efectos de ataque (27-dic-2026)

El usuario: «todos sus ataques deben tener efectos», legibles y propios de Cassius, con la regla de Darian (la caja de golpe, un poco más grande que el efecto). El vocabulario es el de alguien que no sabe pelear: polvo del camino, astillas de la ballesta, el fieltro del sombrero y estrellitas de tebeo. Nada de sangre ni de brillos de espadachín. Código en `arte/cassius-efectos.ts`.

- **Golpes con caja.** Se ve el rastro de lo que golpea (la tabla `GOLPEA`: mano, bota, punta de la ballesta, sombrero o cuerpo) solo mientras la caja está activa. Está recortado a las cajas activas metidas 2 px, así que nunca es mayor que la zona que hace daño. Detrás de lo que golpea van unas rayas de velocidad en la dirección de donde viene. Según el tipo:
  - mano: «¡plas!» de rayas;
  - bota: nubecillas de polvo;
  - culata: estela de madera y astillas;
  - sombrero: estela del color del sombrero de cada jugador;
  - tierra: terrones;
  - cuerpo: estrellita con polvo.

  Los arcos blancos genéricos que traían las poses se quitaron en estos golpes.
- **Disparos** (de frente, alto, al vuelo, antiaéreo, a quemarropa): chasquido de la cuerda y fogonazo de serrín en la punta de la ballesta.
- **Lanzamientos y la marca:** el rastro de los brazos al soltar.
- **Céfiro:** rayas de viento detrás.
- **«Sin Perdón»:** el destello del ojo, fogonazos dorados y virotes con estela dorada (`render/pelea.ts`).
- **Al acertar** (`render/efectos-px.ts`):
  - `pafCassius`: un «¡paf!» de tebeo con polvo, cuerpo a cuerpo;
  - `astillasCassius`: astillas y una pluma, con un virote;
  - `oroCassius`: dorado con punto de mira, con «Sin Perdón».

**Cajas ajustadas al dibujo.** A Cassius se le dibuja con proporciones largas (`alargar`), y las cajas estaban hechas con la pose sin alargar. Por eso la mano de la bofetada se veía 10 px por encima de su caja. Ahora cada caja envuelve el recorrido de lo que golpea, desde un tick antes de pegar, con 5 px de margen y un tamaño mínimo de 12×10 (`tools/brawl-cajas-cassius.ts`). Cambia dónde pega:
- la bofetada y el manotazo, más arriba;
- el culatazo, todo el arco de la ballesta;
- las patadas, en la bota;
- el culatazo aéreo atrás, 19 px más arriba.

El empujón y el tropezón conservan su caja unida con la nueva, porque golpean con todo el cuerpo. El arranque (barre a los dos lados) y el agarre se quedaron como estaban.

**Revisión:** `BRAWL_CAJAS=1 node tools/brawl-grabar.mjs cassius-golpes <dir>` graba con las cajas a la vista. `python tools/brawl-efectos-activos.py <datos .ts> <salida.png> <grabaciones...>` monta solo los fotogramas en que pega cada golpe, ampliados.
