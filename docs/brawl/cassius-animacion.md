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

Estado (9-dic-2026): primera propuesta, pendiente de tu aprobación. Después de aprobarlas vienen los intermedios, la temporización y su paso al juego (guía, §6).

Cómo se revisan: el visor de Brawl (`tools/brawl-visor.cmd`) sirve `concepto-cassius.html`; con `?guardar=<nombre>` guarda la hoja en `app/visor-capturas`, y `python tools/brawl-recortes.py <hoja> <carpeta>` recorta y amplía cada pose.
