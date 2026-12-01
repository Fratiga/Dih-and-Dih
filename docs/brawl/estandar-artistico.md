# Brawl: estándar artístico de animación

Este documento fija cómo deben verse y sentirse las animaciones de Brawl. La referencia es el ataque fuerte de Torvrena: sus cuatro poses clave quedaron aprobadas el 1-dic-2026 tras varias rondas de revisión. Todo personaje y toda animación se miden contra este nivel de acabado.

![Las cuatro poses del ataque fuerte de Torvrena](referencias/torvrena-fuerte-4-poses.png)

*Preparación, carga, impacto y seguimiento. Arriba a ×4; abajo, a tamaño real del juego y a ×2.*

Documentos relacionados:
- [Control de calidad](control-de-calidad.md): la revisión obligatoria antes de presentar cualquier pose o animación.
- [Soluciones visuales](soluciones-visuales.md): técnicas concretas para manos, articulaciones, ropa, pelo, armas, colas, perspectivas y capas.
- [Juego de pelea](../juego-de-pelea.md), sección «Filosofía de animación»: las decisiones de dirección del usuario.

## Tres calidades distintas

Cada animación se juzga en tres planos por separado. Que una cumpla no garantiza las otras:
- **Calidad del dibujo:** anatomía, perspectiva, silueta, ropa, manos y detalles de cada pose.
- **Calidad de la animación:** ritmo, peso, aceleración, anticipación, inercia y continuidad entre poses.
- **Calidad jugable:** respuesta al botón, duración del ataque, ventanas de impacto, recuperación y cancelaciones. Esto es de los datos del golpe (`sim/`), y el dibujo se ajusta a ellos o propone cambiarlos con motivo.

## Principio

Cada pose es una ilustración que funciona sola. Si se mira sin contexto, tiene que entenderse qué momento de la acción es. La tecnología (esqueletos, interpolación, código) es una herramienta. Nunca decide cómo se ve el resultado.

Una pose no se da por terminada porque el código funcione o las coordenadas cuadren. Está terminada cuando pasa la revisión de [control de calidad](control-de-calidad.md) ampliada y a tamaño real.

## Lo que hace funcionar las cuatro poses de referencia

### 1. Una silueta distinta para cada momento

Cada pose se diseñó empezando por su silueta y después se colocó el cuerpo dentro:

| Pose | Silueta | Qué comunica |
|---|---|---|
| Preparación | Alta y estrecha, una pierna en el aire | Recoge el peso, alza el arma |
| Carga | Ancha y baja, en aspa | Tensión máxima, muelle cargado |
| Impacto | Diagonal larga del pie de atrás al arma | Todo el cuerpo detrás del golpe |
| Seguimiento | Doblada, con el brazo del arma vertical | La inercia la arrastra |

Ninguna pose reutiliza la silueta de otra. Entre ellas hay espacio negativo: huecos entre brazos, piernas y cuerpo que hacen legible la forma a 75 px de alto.

### 2. Cada pose tiene su propia vista del cuerpo

El cuerpo no se queda en tres cuartos. Gira de verdad, y el torso y la cabeza pueden mirar a sitios distintos:
- Preparación: tres cuartos de frente.
- Carga: pecho de frente, cabeza de perfil mirando al rival. La torsión del cuello transmite la tensión.
- Impacto: perfil.
- Seguimiento: tres cuartos de espaldas, cabeza de perfil mirando el arma.

Regla de giro para un golpe con el brazo cercano a la cámara (mirando a la derecha):
- al cargar, el pecho se gira hacia la cámara;
- al golpear, queda de perfil;
- al seguir, el giro continúa y se ve la espalda.

En tres cuartos de frente, el hombro del brazo cercano queda en el lado de atrás del torso.

### 3. El peso se ve en todo el cuerpo

- **El cuerpo:** postura ancha, rodillas dobladas, cadera sobre el pie de apoyo y tronco inclinado hacia donde va la fuerza.
- **El arma:** el brazo se lleva al extremo en la carga, en el impacto el cuerpo entero se vuelca detrás del golpe y en el seguimiento el arma arrastra al cuerpo. La hoja muerde el suelo con grietas y polvo.
- **El contrapeso:** el brazo libre va siempre en dirección contraria al golpe. La cola compensa.
- **Efectos que suman peso:** estela en arco detrás de la figura, polvo donde pisa el pie, líneas de velocidad.

### 4. La identidad se conserva en cada pose

En Torvrena se mantienen siempre:
- la paleta;
- el puro con su brasa;
- las orejas de gata y la cofia;
- las coletas con lazo rosa;
- el delantal, el lazo con cascabel, las mangas abullonadas y los puños blancos;
- la expresión malhumorada (ojos entornados o de furia, dientes apretados al hacer fuerza);
- la complexión enorme (antebrazos gruesos, hombros anchos, postura pesada).

Una pose puede exagerar y deformar, pero estos rasgos siguen ahí en todas las vistas.

### 5. La ropa está animada

La falda y el delantal son tela, no piezas pegadas:
- se apoyan en los muslos;
- caen entre las piernas;
- se quedan atrás o se pasan de largo con la inercia;
- marcan con pliegues de dónde tiran.

El pelo, las coletas y la cola reaccionan igual: siguen, se retrasan y se pasan.

### 6. Legible a tamaño real

Todo se comprueba a ×1 y ×2 además de ampliado. Para que lo oscuro sobre lo oscuro no se funda:
- las extremidades cercanas llevan contorno interior;
- las lejanas van un tono más oscuras;
- el vestido lleva un filo de luz en las aristas que miran a la luz;
- las articulaciones se marcan con hitos (manga abullonada, puño blanco, rodilla).

## Por personaje

Este estándar es de nivel de cuidado, no de soluciones. Cada personaje tendrá sus poses, su peso y su manera de moverse según su anatomía, su ropa y su estilo de combate. Lo que se repite es el criterio y la revisión, no el dibujo de Torvrena.
