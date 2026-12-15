# Generadores de arte de La Fractura

Scripts en Python (PIL) que dibujan en pixel art los retratos de 60 × 76 y las figuras del tablero.
Se reconstruyeron el 9-dic-2026 a partir del registro de la sesión, porque la carpeta temporal donde vivían se vació.
Se comprobó píxel a píxel que vuelven a dar los mismos PNG que hay en `assets/` (detalles abajo).

**Cuidado:** casi todos escriben directamente en `assets/fractura/...`. Para probar sin pisar nada, usa las variables
`DEST_RETRATOS` / `DEST_FIGURAS` con una carpeta aparte.

## Herramienta común

| Archivo | Qué es |
|---|---|
| `tropas_px.py` | `Lienzo`: dibujo por piezas y articulaciones, paleta, contorno selectivo (negro solo por fuera; dentro, la pieza de atrás se oscurece). `fuerte`: piezas que se separan con una línea bien oscura (brazos, manos, armas). |
| `retrato_px.py` | `Retrato` (60 × 76) sobre `Lienzo`: formas curvas (spline), luz, `ojos`, `guardar` (tonos apagados y paleta corta), `hoja`. Estilo `plano` por defecto (luz de lado en planos, pocos tonos, como el miliciano del usuario); `ESTILO=redondo` vuelve al primero. `escala`, `off` y `zoom` sirven para encoger, desplazar o achicar partes. |

## Generadores

| Archivo | Uso | Escribe en |
|---|---|---|
| `mravec_retratos.py` | `python mravec_retratos.py [clase ...]` | `assets/fractura/retratos/mravec/*.png` y `heroes/zaphar.png` |
| `nikaalia_v2.py` | `python nikaalia_v2.py [clase ...]` (la versión buena: cuerpos con anatomía, esqueleto primero) | `assets/fractura/retratos/nikaalia/*.png` y `heroes/ottavio.png` |
| `nikaalia_retratos.py` | primera pasada de Nikaalia; hoy solo aporta piezas (caras, sombreros, `volumen`, `resplandor`…) y el murciélago a `nikaalia_v2.py` | (no ejecutarlo: dejaría la versión vieja) |
| `nikaalia_dagas.py` | lo llama `nikaalia_v2.py`: retoque final de las armas de los dos sicarios (agarre natural de la muñeca) | — |
| `brurland_tablero.py` | `python brurland_tablero.py` hace las hojas de revisión; `python brurland_tablero.py --exportar` escribe las 13 figuras con las claves magenta del bando | `assets/fractura/figuras/caballeros-del-reino/<clase>.png` |
| `pixelar_faccion.py` | `python pixelar_faccion.py <facción> <figuras.json> [hoja]`: pasa a pixel art las figuras procedurales exportadas con `sacar.js` (así salió la primera tanda de Brurland, Osses, Mravec, Nikaalia y Okran) | `assets/fractura/retratos/<facción>/` |
| `pixelar.py` | el miliciano dibujado por el usuario, pasado a 60 × 76 | — |
| `faccion_comun.py` | lo usan los generadores de las facciones nuevas: el bucle que pinta cada tropa con su tono de piel, guarda el PNG y monta la hoja | — |
| `dolbred_retratos.py`, `compania_retratos.py`, `hijos_retratos.py`, `santos_retratos.py` | `python <archivo> [clase ...]` | `assets/fractura/retratos/<facción>/` |
| `seosan_retratos.py`, `pelgiria_retratos.py`, `nernib_retratos.py`, `balutia_retratos.py` | `python <archivo> [clase ...]` | `assets/fractura/retratos/<facción>/` |
| `osses_retratos.py` | las 5 tropas de Osses que no retocó el usuario | `assets/fractura/retratos/trono-de-ceniza/` |
| `okran_retratos.py`, `afinar_okran_usuario.py`, `criaturas_retratos.py` | Okran (salta las que retocó el usuario) y las criaturas sin bando | `okran/`, `criaturas/` |
| `brurland_piquero.py`, `brurland_jinete.py`, `brurland_miliciano.py` | el Piquero y el jinete del Jinete de Brurland (el caballo del usuario intacto), y el casco del Miliciano retocado sobre el dibujo del usuario | `caballeros-del-reino/` |
| `desde_imagen.py` | `python desde_imagen.py ENTRADA RETRATO_ACTUAL SALIDA [#ojo]`: pasa a 60 × 76 un retoque del usuario mandado como imagen ampliada (`PX_MIN=3` si la captura está a menos de ×8) | — |
| `ver_carpeta.py` | `python ver_carpeta.py CARPETA SALIDA [clases...]`: hoja grande de repaso | — |
| `sacar.js` | `node sacar.js <url> <salida.json>`: abre una página en Chrome sin ventana y guarda `window.__datos` (usa `ws` de `servidor/estocatta/node_modules`) | — |

Las hojas de revisión (todas las tropas juntas, ampliadas) se guardan en `hojas/`.

Variables de entorno: `DEST_RETRATOS` (carpeta de retratos en vez de `assets/fractura/retratos`), `DEST_FIGURAS` (figuras del tablero),
`ESTILO` (`plano` / `redondo`), `HOJA` (nombre de la hoja de Mravec).

## Páginas (`paginas/`)

Páginas que dibujan con el motor del juego (`js/fractura-retratos.js`) para exportar o revisar: `figuras_faccion.html?f=<facción>[&solo=heroes]`
exporta las figuras sin fondo y la posición de los ojos (entrada de `pixelar_faccion.py`). Hay que abrirlas servidas desde la raíz del proyecto.

## Estado de la verificación (9-dic-2026)

- Mravec (13 + Zaphar): idénticos a `assets`.
- Nikaalia (12 + Ottavia): idénticos, menos el Sicario de la familia (`sicario.png`), que difiere en 70 píxeles de contorno casi negro
  (valores entre 10 y 18): el PNG de `assets` salió de una ejecución con una paleta un pelo distinta. No se ve; si se vuelve a generar, se igualan.
- Figuras del tablero de Brurland (13): idénticas.
- Los retratos de Brurland y Osses los retocó a mano el usuario en Piskel: `pixelar_faccion.py` da la base de antes de sus retoques. No volver a generarlos.

## Reglas que pidió el usuario (dic-2026)

- Cada generador tiene su `NO_TOCAR`: los retratos que retocó el usuario no se regeneran (los originales que mandó están en `retoques-de-una-vez/<facción>/`).
- Orden de dibujo con armas: primero los brazos, luego el arma, al final las manos encima (el arma nunca queda detrás de lo que no toca).
- Nada de cabezas flotantes: gorjal bajo los yelmos, esclavina bajo las capuchas, el yelmo se apoya en los hombros.
- Siluetas distintas por tropa (torso en V, columna, reloj de arena, capa abierta con forro), no cuerpos de campana.
- La mirada según el carácter: `Retrato.ojos(..., estilo=...)` o `cara_neutra(..., gesto="cansado")` (enfado, sereno, entornado, fiero, cansado, astuto, abierto, alerta, sonriente).

## `retoques-de-una-vez/`

Ver el README de esa carpeta: scripts que modificaron un PNG concreto una sola vez. No se deben volver a ejecutar.
