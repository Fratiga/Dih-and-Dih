# Brawl: cancelaciones, cadenas y entradas guardadas

**Estado (1-dic-2026).** El usuario aprobó la propuesta.
- **Hecho:** las etapas 1 (búfer de acciones) y 2 (infraestructura de ventanas y salidas tempranas), con sus pruebas en `app/tests/brawl-cancelaciones.test.ts`.
- **Pendiente:** ningún personaje tiene todavía cadenas ni salidas tempranas. Se diseñarán para cada uno probándolas en combate, y cada cancelación se revisará visualmente con el estándar artístico (dibujos puente si hace falta).

## Cómo se definen (para diseñar las cadenas de cada personaje)

En `datos/personajes/<personaje>.ts`, cada golpe puede llevar:

```ts
cancelar: [
  { desde: 7, si: "contacto", hacia: ["medio", "fuerte"] },   // cadena si acierta o se la bloquean
  { desde: 30, hacia: ["guardia", "esquiva"] },               // salida temprana para cubrirse
  { desde: 36, hasta: 40, hacia: ["mover", "salto"] },        // salida temprana para moverse o saltar
],
soloNeutral: true,   // en otro golpe: no puede empezar cancelando
```

- Condiciones (`si`): `siempre`, que es la de por defecto; `contacto`, si acertó o se lo bloquearon; `acierto` o `bloqueo`.
- Salidas (`hacia`):
  - golpes por categoría: `ligero`, `medio`, `fuerte`, `especial`, `agarre` o `definitiva`;
  - acciones: `salto`, `guardia`, `esquiva` o `mover`;
  - o el nombre de un golpe concreto (`"esp_lado"`).
- Reglas del personaje: `cadenas: { max: 3, repetir: false }`. `max` es el número de golpes por cadena contando el primero. `repetir` es si un golpe puede volver a salir en la misma cadena (por defecto no).
- Los aéreos derivados (ligero y fuerte) y el maniquí pesado escalan sus ventanas a su duración.

El búfer guarda 9 ticks propios (`CFG.BUFER`), que no corren en la pausa de impacto ni en la congelación de una definitiva. Gana el último botón pulsado; si dos llegan en el mismo tick, gana el orden de siempre: Especial, Agarre, Fuerte, Medio, Ligero, Salto, Bloqueo. Los comandos de varios botones (definitiva, especial potenciado, cancelación con medidor) se miran antes. Al terminar un golpe, lo guardado sale en ese mismo tick.

## Propuesta original

Lo que sigue es la propuesta tal como se aprobó. Ver también [juego-de-pelea.md](../juego-de-pelea.md) y el [estándar artístico](estandar-artistico.md), en particular las tres calidades: dibujo, animación y jugable.

Dos conceptos distintos:
- **Cancelación:** interrumpir una acción para empezar otra antes de que termine.
- **Entrada guardada (búfer):** recordar una acción pedida un poco antes de que sea posible y ejecutarla en cuanto sea legal.

## Cómo funciona hoy (`app/src/brawl/sim/partida.ts`)

| Pregunta | Respuesta |
|---|---|
| ¿Una acción bloquea hasta que termina su animación? | Sí. Mientras dura un golpe (`estado = "ataque"`) solo corre `logicaGolpe`, y nada más se puede hacer hasta `golpeT >= total`. Entonces pasa a `quieto`, y solo al tick siguiente se leen los botones: hay un tick perdido. |
| ¿Existen cancelaciones? | Solo dos: <br>• **Potenciado:** Especial + Fuerte en los 3 primeros ticks.<br>• **Cancelación con medidor:** Ligero + Medio con 1 segmento, si el golpe acertó o fue bloqueado. Vuelve a la postura neutral, pero no encadena otro golpe en el mismo tick.<br>No hay ventanas por golpe ni cadenas. |
| ¿Hay búfer de entradas? | Sí, pero mínimo. Cada botón guarda el tick en que se pulsó, y `pulsado()` lo da por válido durante `BUFER = 6` ticks.<br>• Si pulsas más de 6 ticks antes de que acabe el golpe, se pierde. Me pasó al grabar el fuerte repetido.<br>• Los ticks del búfer corren también durante la pausa de impacto. Una pulsación durante una pausa de 12 ticks caduca antes de que el atacante pueda moverse.<br>• Si hay varios botones guardados gana el más fuerte (Fuerte, luego Medio, luego Ligero), no el último que pulsaste.<br>• La dirección se lee al ejecutar, no al pulsar. |
| ¿Se pueden encadenar ataques distintos? | No como cadena. Solo uno detrás de otro, cuando el primero termina del todo. |
| ¿Puede cortarse una animación en un fotograma dado? | Técnicamente sí. El dibujo depende solo del fotograma del golpe (`golpeT`), así que si el juego cambia de acción, el siguiente fotograma ya es el primer dibujo de la acción nueva. El salto visual es inmediato. |

## Lo que se conserva sin tocar

- **Las ventanas de impacto:** las cajas con su `ini` y `fin` en `golpeT`.
- **La pausa de impacto:** mientras `pausa > 0` el atacante no avanza (ni su golpe, ni su dibujo, ni sus ventanas).
- **La carga:** el golpe se detiene en `carga.t` mientras se mantiene el botón.
- **La animación como función del fotograma del golpe:** si nadie la interrumpe, se ve entera.

Las cancelaciones solo añaden puntos de salida. No cambian cuándo golpea nada.

## Propuesta

### 1. Ventanas por golpe, en los datos de cada personaje

Cada golpe declara cuándo se puede salir de él y hacia qué:

```ts
interface VentanaCancelacion {
  desde: number; hasta?: number;          // fotogramas del golpe (golpeT); hasta, por defecto, el final
  si?: "siempre" | "contacto" | "acierto"; // contacto = acertó o fue bloqueado
  hacia: Salida[];                        // qué acciones abre
}
type Salida = "ligero" | "medio" | "fuerte" | "especial" | "agarre" | "salto" | "guardia" | "esquiva" | "mover" | IdGolpe;
interface Golpe { /* ... */ cancelar?: VentanaCancelacion[] }
```

- **Cadenas** (de un golpe a otro distinto): por ejemplo, el ligero abre el medio y el fuerte desde el fotograma 7 si hubo contacto. Cada personaje decide sus cadenas. Torvrena, pesada, tendrá pocas y tardías; un personaje rápido, muchas y tempranas.
- **Salida temprana** (el «libre desde»): desde cierto fotograma de la recuperación se puede caminar, saltar, cubrirse o atacar, aunque el golpe no haya acabado. Si nadie hace nada, la animación sigue hasta el final. Esto separa la duración de la animación de la duración del bloqueo jugable.
- **Cada salida con su propio momento:** cubrirse o esquivar puede abrirse antes que atacar. En un golpe pesado, por ejemplo: cubrirse desde la rastra, atacar desde el arranque y moverse desde el acomodo.

### 2. Búfer de acciones

- Al pulsar se guarda la **acción pedida**: botón, dirección en ese momento y tick. El búfer guarda la última, que gana.
- Duración de unos 8 a 10 ticks, ajustable en `CFG`.
- **El búfer no caduca durante la pausa de impacto** del propio luchador. Lo que pulsas durante la pausa sigue vivo cuando el golpe vuelve a moverse.
- Se consume en el primer tick legal: una ventana de cancelación abierta que admita esa acción, la salida temprana o el estado neutral.
- Al terminar un golpe, la acción guardada se ejecuta en ese mismo tick, sin el tick perdido de ahora.

### 3. Orden dentro del tick (`logicaGolpe`)

1. Si hay pausa, no se hace nada (como hoy). El búfer queda congelado.
2. Avanza `golpeT` (o se mantiene en la carga).
3. Se miran las ventanas de cancelación abiertas en `golpeT` y su condición (`acerto` y `bloqueado` ya existen). Si el búfer tiene una acción admitida, se consume y empieza esa acción.
4. Si no, siguen los impulsos, los proyectiles y el kit, como hoy.
5. Al final, o en la salida temprana, si hay una acción guardada se ejecuta. Si no, se pasa a neutral.

Los impactos se resuelven después de la lógica, como hoy. Una cancelación «si acierto» actúa en cuanto termina la pausa del acierto, nunca a mitad de una caja activa.

### 4. Las animaciones al cancelar

- **Sin interrupción**, el dibujo sigue entero. Las recuperaciones que estamos dibujando, como el acomodo o la guardia, siguen viéndose cuando el jugador no hace nada.
- **Con interrupción**, el cambio de dibujo es inmediato, como en cualquier juego de lucha. Para que no se vea un salto:
  - las ventanas se colocan donde la pose permite salir con naturalidad. En el fuerte de Torvrena no tiene sentido salir con la hoja clavada en el suelo, pero sí desde el arranque, con el arma ya subiendo;
  - el primer dibujo de cada golpe se diseña para leerse bien venga de donde venga;
  - para las cancelaciones frecuentes de cada personaje, un dibujo puente de 1 o 2 fotogramas cuando la pose de salida y la de entrada estén muy lejos.
- La revisión de cada golpe incluirá verlo cancelado desde sus ventanas, además de entero.

### 5. Ejemplo para Torvrena (para discutir, no decidido)

| Golpe | Cadenas | Salida temprana |
|---|---|---|
| Ligero | Medio o Fuerte desde el f7 si hay contacto | f12 de 15 |
| Medio | Fuerte o Especial desde el f12 si hay contacto | f20 de 24 |
| Fuerte | Especial si acierta, desde el f21 (empuje terminado) | Cubrirse y esquivar desde el f32 (rastra); atacar y saltar desde el f36 (arranque); moverse desde el f37 (acomodo). El acomodo y la guardia (f37–43) solo se ven si no haces nada. |

### 6. Cómo comprobarlo

- Pruebas de la simulación (`tests/brawl.test.ts`) para lo siguiente:
  - el búfer sobrevive a la pausa de impacto;
  - una cadena sale en el primer fotograma de su ventana y no antes;
  - la condición «si acierto» no se abre al fallar;
  - las cajas activas no cambian;
  - la salida temprana no deja actuar antes de tiempo.
- Tabla de fotogramas por golpe (`tests/brawl-datos-golpes.ts`) con arranque, activos, recuperación y ventanas.
- Grabaciones con el grabador de cadenas reales (ligero, medio y fuerte) y de cancelaciones desde cada ventana.
- En el visor, la línea de tiempo pintará las ventanas además de los fotogramas activos.

## Orden propuesto

1. Búfer de acciones (congelado en la pausa y sin tick perdido). Mejora todo el juego desde ya.
2. Salida temprana por tipo de acción.
3. Ventanas de cadena por golpe y tabla de cadenas por personaje.
4. Para Torvrena: ventanas del fuerte decididas junto con sus dibujos. Las de los demás golpes, cuando se dibujen.
