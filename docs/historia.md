# Historia del mundo (historia.html)

Cronología global e interactiva: un solo eje temporal, una fila para el Mundo y debajo los territorios (continentes, regiones, reinos y lugares del compendio, más los territorios propios que se creen aquí). Crece a mano, con lo que el grupo va descubriendo. **No se rellena sola con el lore**.

**Estado:** escondida para los jugadores (`js/oculto.js` en su `<head>`). Solo el Admin la abre, desde el globo terráqueo del Despacho. Para abrirla a todos, quita esa línea de `historia.html` y pásala a una sala pública en `js/lobby-salas.js` y `js/salas3d/salas.js`.

## Antes de usarla

Corre `docs/admin/historia.sql` en el SQL Editor de Supabase (después de `admin_historial.sql`). Se puede correr más de una vez. Hasta entonces la página avisa al Admin y ofrece el ejemplo.

`historia.html?ejemplo` (solo Admin) enseña el diseño con datos **inventados** (`docs/pruebas-web/historia-ejemplo.js`), sin servidor y sin guardar nada.

## Cómo se protege lo secreto

- Las tablas solo las lee y escribe el Admin (RLS con `fichas_es_admin`). Un jugador no puede leerlas ni siquiera con la consola.
- Los jugadores reciben la historia por `historia_publica()`, que ya viene filtrada en el servidor por el Side de su cuenta: nada privado sale de la base de datos. Tampoco salen los ids de acontecimientos, épocas o territorios privados que estén enlazados desde algo público, para que no quede ningún hueco que delate que hay algo.
- Un visitante sin cuenta solo ve lo publicado para los dos Sides.
- `parcial` y `público` se ven igual para los jugadores. `parcial` es un recordatorio para ti de que quedan revelaciones por contar.

## Publicar

Cada acontecimiento tiene estado (privado, parcial, público) y Sides. Lo que el grupo descubre después va en **revelaciones**: cada una tiene su propio estado y Sides, y al publicarse puede añadir texto y corregir la ficha (nombre, resumen, fecha, categoría, importancia, época) o sumarle territorios, personajes y relaciones. Publicar un acontecimiento **no** publica sus revelaciones.

Con «Director» arriba a la derecha puedes ver la cronología como la recibe cada Side o un visitante.

## Fechas

Exacta, aproximada (con ± años), intervalo (o «sigue hoy») y desconocida. Sin año conocido no se inventa ninguno: si se sabe la época, el acontecimiento se dibuja ocupando la época entera; si no, va en «Sin fecha conocida». El texto libre de la fecha («el invierno en que se heló el río») sustituye a los números al mostrarla.

## Archivos

- `historia.html`, `css/historia.css`
- `js/historia-datos.js`: lectura, modelo, revelaciones aplicadas, árbol geográfico a partir de `data/lugares.js`.
- `js/historia.js`: la cronología (escala por tramos con eras plegables, filas, densidad según el zoom, ficha).
- `js/historia-admin.js`: el editor (se carga solo al pulsar «Editar»).
- `docs/admin/historia.sql` y su prueba `docs/admin/probar_historia.sh` (contenedor `cartas-pruebas`; comprueba que nada privado llega a los jugadores).
