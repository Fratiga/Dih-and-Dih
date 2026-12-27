# Laia: kit · aprobado (24-dic-2026)

Se escribió aparte de [juego-de-pelea.md](../juego-de-pelea.md) porque la sesión de Hooey edita ese documento estos días. Cuando la apruebes, pasa a su sección «Propuestas de kit».

Cada elemento dice de dónde sale. Lo marcado **sin fuente** no está en la ficha, la crónica ni la carta, y necesita tu decisión.

**Fuentes:**
- **La ficha de jugador (Supabase):**
  - Laia Kieff, cambiante, pícaro Inquisitivo de nivel 7, «He/Him».
  - Destreza 18, Sabiduría 18, Carisma 16, Fuerza 14, Constitución 14, Inteligencia 12. PV 46 y CA 12.
  - Armas: dos estoques, espada corta, daga, «daga cool» (perforante), ballesta de mano y honda con 4 piedritas.
  - Competencias: Sigilo, Percepción, Persuasión y Perspicacia. Herramientas de ladrón.
  - Su lista de rasgos está vacía, así que los de clase salen del pícaro Inquisitivo de nivel 7 y del cambiante.
- **La bio** (`data/personajes.js`): criado en una familia de ladrones, quiere entender las emociones propias y ajenas.
- **La crónica** (`data/cronologia-b.js`):
  - roba las llaves con Ryn sin que nadie lo note;
  - Harrow y Dexter lo quieren estudiar, y Dexter lo obliga a tomar su forma básica;
  - en la Grieta se ve en su forma base, sin rasgos, y la imagen lo deja marcado.
- **La carta de Triunfos:** «toma la forma de otra unidad» (copia su ataque y su vida) y «tiene las manos largas» (roba al atacar).
- **Tus retratos** (`assets/rosterimagenes/Laia.png` y `Laiapick.png`):
  - melena larga y lisa que le tapa media cara;
  - ojos negros almendrados, sin iris;
  - oreja algo puntiaguda;
  - cuello de pelo o piel con mechones.
  
  En el retrato de elegirlo la cara se le rompe en pedazos que dejan ver otros ojos debajo.

## Estilo de pelea

Rápido, preciso y tramposo. Pega poco de frente y mucho por la espalda. Entra, pincha y sale. El cuerpo a cuerpo es de navaja: cuchilladas cortas con la daga. Solo saca el estoque para la estocada a fondo.

- **Peso:** ligero. Sale despedido antes que los demás. *Fuente: Constitución 14, 46 PV, CA 12.*
- **Velocidad:** la más alta del elenco al andar y al correr, y buen control en el aire. *Fuente: Destreza 18.*
- **Golpes (cambiado el 24-dic-2026: «usa más una daga que un estoque; es más un ladrón que un espadachín»):**
  - **La daga es su arma.** La lleva en la mano, empuñada al revés como un ladrón. Con ella son el Ligero, el Medio, los golpes bajos y hacia arriba, los aéreos, los agarres y las Manos largas: cuchilladas cortas y rápidas.
  - **El estoque va envainado en la cadera.** Solo lo saca para el Fuerte: desenvaina al lanzarse y se tira a fondo, una estocada que cruza medio escenario (la animación de referencia). También remata con él la definitiva.
  
  Todos perforantes o cortantes: contra Hooey hacen un 25 % menos. *Fuente: «una daga», «daga cool» y «estoque» de su ficha, y su vida de ladrón (bio y carta).*
- **Sin ballesta.** La ballesta de mano es la identidad de Cassius, así que se queda fuera, como las saetas de Dexter con él. *Decisión mía: dime si la quieres.*

## Mecánica propia: Ataque furtivo

Sus golpes hacen un 50 % más de daño y aturden más cuando:
- **el rival le da la espalda;**
- **el rival está ocupado:** atacando a otro o recuperándose de un golpe fallado;
- **un aliado de Laia está pegado al rival** (en partidas por equipos);
- **sale de su escondite** (ver Esconderse);
- **el rival está leído** (ver Leer las intenciones).

Un destello pequeño en la daga avisa de que el golpe va a ser furtivo. Sin eso, es un esgrimista flojo.

*Fuente:*
- el Ataque furtivo del pícaro, que exige ventaja o un aliado junto al objetivo;
- la Lucha perspicaz del Inquisitivo, que da el ataque furtivo leyendo al rival.

## Especiales

Movimientos según la regla del elenco: hacia delante ↓↘→, de lado ↓↙←, hacia arriba ↓↘→↗ y en el sitio ↓·↓.

- **Neutral, Ballesta de mano (↓↘→):** saca la ballesta del abrigo con la mano libre, apunta con el brazo estirado y dispara un virote recto y rápido. Hace poco daño y corta lo que esté haciendo el rival. Lleva 4 virotes y recupera uno cada 4 segundos. También en el aire.

  *Fuente: «ballesta de mano» de su ficha. Hasta el 27-dic-2026 era una honda (también de su ficha); el usuario prefirió la ballesta de mano. Ryn también tiene una ballesta (2 virotes por vida) y Cassius la suya de postura; la de Laia es rápida, de una mano, y se recarga sola.*
- **Lado, Leer las intenciones (↓↙←):** se queda medio segundo mirando al rival.
  - Si el rival le ataca en ese momento, se aparta y aparece a su espalda con una estocada furtiva. Es un contraataque.
  - Si no pasa nada, el rival queda leído 4 segundos: el siguiente golpe que le dé es furtivo.
  - Se diferencia del «Estudiar a la presa» de Torvrena en que lo suyo es un contraataque. Torvrena solo marca.
  
  *Fuente: Lucha perspicaz (Perspicacia contra Engaño) del Inquisitivo y su competencia en Perspicacia.*
- **Arriba, Estocada al cielo (↓↘→↗):** su recuperación. Salta en diagonal con la daga por delante. Una vez por vuelo, como todos.
  - Potenciado: llega más alto y hace dos tajos.
  
  *Fuente: la daga y la Destreza. La forma del movimiento no tiene fuente: hace falta una recuperación.*
- **Abajo, Esconderse (↓·↓):** se funde con el fondo y queda casi invisible unos segundos; solo se ve un rielar.
  - El primer golpe que dé al salir es furtivo.
  - Recibir un golpe, agarrar o pasar 4 segundos lo descubre.
  - Potenciado: dura más y no lo descubre el primer golpe que recibe.
  
  *Fuente: Acción astuta (esconderse como acción adicional) y su competencia en Sigilo; en la crónica, roba las llaves sin que lo vean.*

## Agarres

- **Agarre especial, Forma ajena (Ligero y Medio con el rival agarrado):** le toca la cara y toma su forma durante 8 segundos.
  - Se ve como el rival, pero con sus ojos negros de cambiante: es el detalle que lo delata.
  - Sus Ligero, Medio, Fuerte y aéreos pasan a ser los del rival, con el peso y la velocidad de Laia.
  - Al acabar, la cara se le rompe en pedazos, como en tu retrato de elegirlo, y vuelve a ser él.
  
  *Fuente: Cambiaformas (cambiante) y la carta, «toma la forma de otra unidad» y copia su ataque.*
- **Manos largas (Ligero con el rival agarrado):** en lugar del golpe corto, le roba medio segmento de medidor y se lo queda.
  
  *Fuente: la carta, «tiene las manos largas», la familia de ladrones y las herramientas de ladrón.*
- Los lanzamientos, flojos: no tiene la fuerza de Torvrena ni la de Hooey. *Fuente: Fuerza 14.*

## Pasivas

- **Esquiva asombrosa:** una vez cada 8 segundos, el primer golpe que recibe le hace la mitad de daño y de retroceso. Lo ves porque se gira en el último momento. *Fuente: rasgo del pícaro de nivel 5.*
- **Evasión:** los golpes de área (ondas, estallidos, como la onda de la definitiva de Hooey) le hacen la mitad de daño. *Fuente: rasgo del pícaro de nivel 7.*

## Burla

**Sin fuente.** Propuesta: imita la pose de reposo del rival, burlándose. Sin efecto, como la de Torvrena.

## Definitiva: «Por la espalda»

Desaparece, aparece detrás del rival leído (o del más cercano) y le da una ráfaga de estocadas con los dos estoques. Todas cuentan como furtivas. Remata desenvainando el estoque en una estocada que lo lanza.

*Fuente: Ataque furtivo, Acción astuta, la daga y el estoque.*

**Alternativa que depende de ti, porque toca lore:** «Sin rasgos». La cara se le rompe y, durante unos segundos, pelea en su forma base sin rasgos, la que vio en la Grieta, con todos sus golpes furtivos. Es potente, pero en la crónica esa imagen lo marcó, así que no la uso sin que lo digas.

## Tus decisiones (24-dic-2026)

1. **Forma ajena:** copia el aspecto y los golpes del rival: sus Ligero, Medio, Fuerte y aéreos, con el peso y la velocidad de Laia. No copia sus especiales. Los ojos negros de cambiante lo delatan.
2. **Definitiva:** «Por la espalda». «Sin rasgos» queda descartada.
3. **Animación de referencia:** la estocada a fondo (el Fuerte).
4. **Colores:** me pasas una referencia (pendiente).

## En la simulación (24-dic-2026)

El kit vive en `app/src/brawl/sim/kit-laia.ts`, que se registra solo, y los datos en `app/src/brawl/datos/personajes/laia.ts`. Pruebas: `node tests/brawl-laia.test.ts`, 39 comprobaciones.

- **Ataque furtivo:** +50 % de daño. Lo dispara cualquiera de estas condiciones: el rival de espaldas, el rival ocupado (atacando a otro o recuperando un golpe fallado), un aliado de Laia a menos de 40 px del rival, el rival leído, el primer golpe al salir del escondite y toda la definitiva. Además aturde un 30 % más (25-dic-2026).
- **Ballesta de mano:** 4 virotes (el recurso `saetas`), que se recuperan de uno en uno cada 4 s. El virote va recto a 9 px por tick y hace 4. Antes era una honda con piedras en arco.
- **Leer las intenciones:** contraataca del tick 4 al 22. Si le pegan en ese tramo, no recibe el golpe, aparece a la espalda de quien le atacó y le da una puñalada furtiva. Si nadie le ataca, el rival de delante queda leído 4 s.
- **Esconderse:** 4 s, o 6 potenciado. En la pantalla se ve al 20 % de opacidad.
- **Manos largas:** roba 50 de medidor.
- **Forma ajena:** 8 s. Copia los golpes normales de suelo y los aéreos (Ligero, Medio y Fuerte) de todo el elenco: Torvrena, Cassius, Hooey, Eledar, Darian y Ryn (`FORMAS_LAIA`). Hasta el 27-dic-2026 solo copiaba a los tres primeros, porque los demás llegaron después. Una prueba avisa si falta alguien de `PERSONAJES`. El aéreo empieza como el suyo y en el primer tick pasa a la copia, desde el propio kit, sin tocar el motor. Se dibuja con el arte del rival, con la paleta de Laia, salvo en sus propios trucos (especiales y definitiva), que se ven con su aspecto. Lo delatan los ojos de cambiante. Como Torvrena y Hooey ya tienen los ojos casi negros, lo que cambia es la forma:
  - con Torvrena, ojos negros enteros y más altos, sin brillo, en lugar de sus rendijas entornadas;
  - con Hooey, dos círculos negros macizos en lugar de las espirales;
  - con Cassius, nada: sus ojos nunca se ven (los tapa el sombrero);
  - con Eledar, Darian y Ryn, que tienen ojos de verdad (blanco, iris y pupila), el ojo entero se vuelve negro, solo en la cabeza.

  Se hace sobre los píxeles ya pintados, sin tocar el arte de los demás. Un personaje nuevo con ojos visibles necesita su color y su forma en `OJOS_AJENOS` (`arte/laia-arte.ts`). **Pendiente:**
  - los personajes que se añadan después (hay que sumarlos a la lista);
  - con los maniquíes no copia nada.
- **Burla:** imita la burla del rival más cercano con su aspecto. La cara se le rompe al empezar y al acabar. Contra quien no puede imitar (los maniquíes), lanza la daga al aire y la recoge.
- **Aéreos de Fuerte:** sacan el estoque. Duran y pegan lo mismo que la variante de Fuerte de siempre, pero la caja llega más lejos hacia donde apunta la hoja. El de atrás pasa de patada a tajo.
- **Esquiva asombrosa:** la mitad de daño y de retroceso, una vez cada 8 s.
- **Evasión:** la mitad de daño de los golpes sin caja ni proyectil (ondas y estallidos de los kits).
- **Por la espalda:** aparece detrás del rival en su tick 18, contando la congelación de 20 ticks del inicio. En las pruebas hace 40 de daño al maniquí.
- **Estocada a fondo (Fuerte):**
  - impulso de 7 px/tick en el tick 8;
  - caja larga de 38 px a la altura del pecho, del tick 13 al 15;
  - 13 de daño;
  - en total, 44 ticks.


## Golpes a la carrera (27-dic-2026)

El usuario eligió «zancadilla + estocada». Antes solo tenía el de Ligero.
- **Ligero corriendo, resbalón:** resbala bajo y corta a la cintura con la daga. Es el que ya tenía.
- **Medio corriendo, zancadilla:** se tira al suelo sobre la mano libre y barre el tobillo con la pierna estirada. Hace 4 de daño y el rival en el suelo queda tumbado (`sim/kit-laia.ts`, tras el combate). Si falla, se queda abajo y es castigable.
- **Fuerte corriendo, estocada en picado:** salta corto desenvainando y al caer clava el estoque en diagonal hacia abajo, delante, con una rodilla casi en el suelo. Hace 10 de daño y lanza. Es a propósito distinta de la estocada a fondo, que va horizontal y de pie, y del desenvainar hacia arriba.
