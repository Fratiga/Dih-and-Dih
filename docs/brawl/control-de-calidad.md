# Brawl: control de calidad de poses y animaciones

Revisión obligatoria antes de presentar al usuario cualquier pose, fotograma o animación. Si un punto falla, se corrige y se vuelve a revisar. Nada se enseña como terminado con un fallo conocido. Si queda algo que no se ha podido resolver, se dice de forma explícita al presentarlo.

Ver también el [estándar artístico](estandar-artistico.md), las [soluciones visuales](soluciones-visuales.md) y la [guía de animación](guia-de-animacion.md).

## Cómo se revisa

1. **Intención.** Antes de dibujar, escribir en una frase qué momento es, hacia dónde va la fuerza y cuál es la silueta.
2. **Dos escalas, siempre.**
   - A tamaño real (×1) y a ×2: ¿se lee la pose?
   - Ampliado ×8 entero, y ×12 a ×20 en cada zona de contacto. Las hojas de fotogramas pequeñas no sirven para ver detalles de 1 o 2 píxeles.
3. **Zona por zona,** con la lista de abajo. No se da nada por bueno por haberlo mirado en conjunto.
4. **Corregir y repetir** hasta que pase entera. Cada corrección se vuelve a mirar ampliada. «Arreglado» solo se dice tras ver la zona ampliada.
5. **Al presentar,** decir qué se revisó, qué se corrigió y qué queda dudoso.
6. **Regla del usuario (2-dic-2026), tras el arpón de caza.** Ninguna pose ni animación se da por terminada solo con pruebas o mediciones. Cada vez que se tocan poses, fotogramas o ventanas de cancelación que cambian la pose:
   - se graba la hoja de fotogramas en el juego (`node tools/brawl-grabar.mjs <guion>`);
   - se revisa cuadro a cuadro, ampliado, la continuidad de la silueta, los pivotes y las articulaciones, y que estén las dos manos y los dos brazos (el que actúa y el libre), cada uno visible, anclado a su hombro y sin fundirse con el torso, la cabeza o el arma;
   - antes de darlo por listo se escribe qué fotogramas se revisaron y qué se cambió en cada uno.
   - Cada movimiento se prueba solo y conectado con sus vecinos (de dónde llega y a dónde sale), grabando la cadena entera en el juego. Ver [torvrena-animacion.md](torvrena-animacion.md).
   - Pista que salió de ese caso: un brazo lejano que se estira hacia delante en perfil queda tapado por la cabeza y el cuello. Si el gesto lo pide, se gira el pecho hacia la cámara (como manda la rotación del cuerpo) y el brazo pasa por delante.

## Lista

### Construcción del cuerpo
- [ ] Cada articulación está unida: hombro con brazo, codo con antebrazo, muñeca con mano, cadera con muslo, rodilla con pierna, tobillo con bota.
- [ ] La cabeza está unida al cuerpo por un cuello visible. No flota.
- [ ] Los largos de los miembros son coherentes con las otras poses. Si se exageran, es a propósito y se nota.
- [ ] Ninguna extremidad parece salir del sitio equivocado (un antebrazo que nace del hombro, un brazo clavado en el pecho).
- [ ] Las rodillas y los codos doblan hacia el lado posible, salvo deformación buscada.

### Manos y armas
- [ ] Cada mano tiene construcción reconocible: puño, mano abierta con dedos o agarre.
- [ ] El agarre es real:
  - los dedos rodean el mango y el mango asoma por los dos lados del puño;
  - la muñeca entra por el costado que mira al codo;
  - hay un ángulo de muñeca, de modo que el mango no continúa recto el antebrazo.
- [ ] La mano que sujeta un arma está a la vista, o el arma no parece salir de otra pieza (la cabeza, el pelo, el codo).
- [ ] El pomo y la hoja contrastan con lo que tienen detrás.
- [ ] La hoja no nace de una articulación ni pisa el pie. Si toca el suelo, es a propósito (grietas, polvo).

### Ropa y tela
- [ ] Ninguna pierna atraviesa la falda y la falda no atraviesa ninguna pierna. Los muslos quedan dentro de la tela y la pierna sale por debajo del bajo.
- [ ] La falda se adapta a las piernas: se apoya en los muslos, cae entre ellos y sube con una rodilla levantada.
- [ ] La tela tiene pliegues que explican de dónde tira y reacciona a la inercia, con retraso en los movimientos bruscos.
- [ ] El delantal, los lazos, el cuello blanco y los puños siguen en su sitio y con la forma propia de la vista.
- [ ] El pelo, las coletas y la cola nacen del sitio correcto en esa vista. De espaldas, la cola sale del centro; de frente, asoma por detrás.

### Perspectiva y capas
- [ ] La vista del torso, la cadera y la cabeza es coherente en cada pieza y con la regla de giro del golpe.
- [ ] El orden de capas responde a la profundidad: lo que está detrás queda tapado, y lo cercano lleva contorno interior.
- [ ] No hay piezas flotantes, uniones extrañas ni intersecciones involuntarias (lazos sueltos, puntas que asoman fuera de sitio).
- [ ] Lo oscuro sobre lo oscuro se separa con contorno interior, filo de luz o un tono distinto.

### Lectura y acción
- [ ] La silueta se entiende a tamaño real. Rellenada de negro seguiría leyéndose.
- [ ] La pose es distinta de las demás de la secuencia. No es la misma postura con el brazo en otro sitio.
- [ ] El peso y la dirección de la fuerza se perciben en las piernas, la cadera y el tronco, no solo en el brazo.
- [ ] La identidad del personaje está completa: rasgos, accesorios y expresión.
- [ ] Ningún detalle importante se pierde o se confunde a ×1 (arma, manos, cara, pies).
- [ ] La caja de golpe coincide con la zona que golpea en el dibujo.

### Solo en animaciones
Las mediciones (cuánto se mueve la hoja, la cadera o la cabeza de un fotograma a otro) sirven para detectar paradas, saltos y frenazos. No son el objetivo: una trayectoria matemáticamente suave puede ser aburrida, y un salto grande puede ser justo el impulso que pide el momento. Manda cómo se ve.

- [ ] Continuidad: ninguna pieza salta de sitio entre fotogramas sin un motivo de movimiento.
- [ ] La temporización tiene ritmo propio: anticipación legible, impacto sostenido y recuperación que devuelve el equilibrio.
- [ ] El movimiento secundario (tela, pelo, cola) va con retraso y se pasa de largo, sin repetir la pose del cuerpo.
- [ ] Revisada reproduciéndola a velocidad real y fotograma a fotograma.
- [ ] Ninguna pose sostenida se queda congelada (cargas, agarrada, trampa, caída indefensa, colgada, entrada, victoria y derrota). Respira, hace fuerza o forcejea según la situación, con cambios de un píxel y un dibujo de paso entre cada dos poses. No se mueve por moverse: lo que hace explica dónde está.
- [ ] Al cambiar de estado no salta: agacharse, levantarse de cuclillas, terminar un frenazo o un giro y arrancar a correr tienen su dibujo de paso.
- [ ] Los pies apoyados no patinan: en los ciclos (andar, correr, arranque) van atados a la distancia recorrida. El único pie que se desliza es el del derrape, y a propósito.

### Trampas que ya han salido (tercera pasada de Torvrena, 8-dic-2026)
- Un arma que sube por encima de la cabeza (giro, pomo al agarrado, arpón clavado) cruza la cara si el brazo va por delante. El brazo pasa por detrás de la cabeza y la mano asoma por encima.
- Lo que golpea a un rival pegado (rodillazo, arpón, pomo) queda tapado por su cuerpo. El golpe se lleva por encima o se da con la pierna cercana, por delante de la falda.
- Una pierna lejana que patea queda escondida tras la falda: patea la cercana, con el vuelo de la falda levantado.
- Una cola con el ángulo hacia abajo en una pose agachada o echada atrás atraviesa el suelo. Se mira el borde inferior de cada pose baja.
- El humo que sube desde una cabeza gacha le cruza la cara. Sin cabeza alta, no hay humo.
- Un golpe hacia atrás con la hachuela al hombro queda tapado por la hoja. La hachuela se va por delante, de contrapeso, y el puño queda solo.
