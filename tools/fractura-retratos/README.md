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
| `hijos_desde_hoja.py` (Hijos del Acero: la hoja retocada por el usuario, `retoques-de-una-vez/hijos-del-acero/hoja_retocada_usuario.webp`; el Alanceador en espejo; `hijos_retratos.py` ya no regenera ninguno) | `python hijos_desde_hoja.py` | `assets/fractura/retratos/hijos-del-acero/` |
| `santos_desde_hoja.py` (Santos de Asmodeo: la hoja retocada por el usuario, `retoques-de-una-vez/santos-de-asmodeo/`; usa `hijos_desde_hoja.py`; `santos_retratos.py` ya no regenera ninguno) | `python santos_desde_hoja.py` | `assets/fractura/retratos/santos-de-asmodeo/` |
| `dolbred_retratos.py` | `python <archivo> [clase ...]` | `assets/fractura/retratos/<facción>/` |
| `compania_desde_hoja.py` + `compania_estilo.py` (Compañía Dorada: la hoja retocada por el usuario, `retoques-de-una-vez/compania-dorada/hoja_retocada_usuario.webp`, pasada a 60 × 76 y con el estilo de los últimos retratos: sin líneas negras dentro ni en el filo del cuadro, ojos del color de la tropa). `compania_mano.py` es la base con `volumen_px.Pintor` y ya solo escribe con `--forzar`; versiones en `versiones/compania-dorada/<clase>/` | `python compania_desde_hoja.py && python compania_embozos.py && python compania_estilo.py` (la hoja 2, con las caras embozadas; `compania_embozos.py` da a cada embozo su material y le baja el suyo al Cobrador) | `assets/fractura/retratos/compania-dorada/` |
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

## Héroes: estándar común (16-dic-2026)

Los quince héroes (`assets/fractura/retratos/heroes/<id>.png`, 60 × 76 con alfa, registrados en `MANO.heroes` y `OJO_PNG`
de `js/fractura-retratos.js`) siguen el lenguaje de **Adam**:

- **Píxel:** de 3 a 4 tonos por material y un brillo; planchas casi planas con bisel; líneas casi negras (16, 18, 24) en la
  silueta y entre piezas; luz arriba a la izquierda; nada de degradados en anillos ni píxeles sueltos.
- **Busto humanoide:** cabeza de 18 a 22 px de ancho; hombros de 40 a 46 px (delgado), de 46 a 54 (normal) o de 54 a 60
  (pesado); brazo de 6 a 13 px de grueso según la constitución; puño de 6 a 8 px. Un gigante tiene la cabeza de tamaño
  normal y se lee grande por la masa de hombros y brazos, no por una cabeza pequeña.
- **Criaturas y máquinas:** las mismas reglas de articulación y volumen, adaptadas (Rykerd, Verruguilla, Engranaje).

De dónde sale cada uno:
- `heroes_mano.py` (con `volumen_px.Pintor`): Engranaje, Brasalba, Verruguilla, Aldenvar, Rykerd, Reinhardt y Vigilante.
- Imágenes del usuario (`retoques-de-una-vez/heroes/`): Mano de Oro, Dientesal y Genichiro; solo se les oscurecieron las
  líneas hasta el negro de Adam (Genichiro, además, sin píxeles sueltos). Rehacerlos con el pintor los dejaba peor.
- Generadores de facción: Zaphar (`mravec_retratos.py`), Ottavia (`nikaalia_retratos.py`), Ebonrabia (`okran_retratos.py`);
  Adam y el Ceniciento, de `retoques-de-una-vez/`.
- `heroes_retratos.py` y `heroes_busto.py` ya no generan ninguno (NO_TOCAR con todos).

## Criaturas sin bando

`assets/fractura/retratos/criaturas/`: lobo, oso, araña, sierpe, Wyvern y Caragor salen de la hoja del usuario (`bestias_desde_hoja.py` + `bestias_sombreado.py`); el Graug, la criatura errante, el Aparecido y el Guardián, de `criaturas_raras.py` (con la paleta apagada de las bestias); el recaudador es retoque del usuario. El juego elige el retrato por `u.bestia`, `u.criatura` (errante, aparecido, guardian) o `u.recaudador`. Figuras del tablero: `tablero_criaturas.py`.

## Clanes de Okran

Los 19 retratos salen de la hoja retocada por el usuario (`retoques-de-una-vez/okran/hoja_retocada_usuario.webp`) con `okran_desde_hoja.py` (hoja pequeña: píxel fijo de 2,7 y transparencia rehecha desde las celdas, `MASCARA_CELDAS`, para no perder trozos de la ropa oscura). `okran_retratos.py` ya no los pisa. Figuras del tablero: `tablero_okran.py`, con las mismas variantes que los retratos (guerrero_f, guerrero_goliath, cazador_f, paladin_goliath, berserker_f, chaman_f): al meter las figuras en el juego hay que elegirlas con la misma regla que `claveMano` de `js/fractura-retratos.js`.

Brutos (`paladin`, `paladin_goliath`): poses medidas en píxeles del lienzo con medidas fijas (rodillas y codos por ik) y el orden de capas fijo. `python revisa_bruto.py` dibuja `hojas/okran_brutos_capas.png` (cada pieza de un color) y lista qué pisa el tronco en cada fotograma; nunca debe pisar la cabeza.

## Academia Arcana de Dolbred

Los 12 retratos de tropa salen de la hoja retocada por el usuario (`retoques-de-una-vez/dolbred/hoja_retocada_usuario.webp`) con `dolbred_desde_hoja.py` (píxel fijo de 3,07, `MASCARA_CELDAS`, grietas del gólem rellenas, motas de la hoja quitadas). El Eco no sale de la hoja: el usuario pidió ignorarlo. `dolbred_retratos.py` ya no los pisa sin `--forzar`.
Manos: `retoque_manos_dolbred.py` redibuja a mano las manos con los dedos mal contados (abiertas con 4 dedos y pulgar, puños con el pulgar arriba y 4 dedos), partiendo de `01_hoja_usuario.png` y guardando `02_manos.png`. Si se vuelve a pasar la hoja con `dolbred_desde_hoja.py`, hay que repetir este retoque.
Figuras del tablero: `tablero_dolbred.py` (13 tropas; el Familiar y la mantícora vuelan, con alas de murciélago de `ala_murcielago`). Al generar imprime todo lo que pisa una cabeza y dibuja `hojas/dolbred_capas.png`; `python ver_dolbred.py salida.png clase ...` amplía los fotogramas x8. Sin exportar hasta tener todas las facciones.

## Escuelas de Seosan (redibujo del 24-dic-2026)

Los 11 retratos salen del redibujo del usuario (`retoques-de-una-vez/seosan/hoja_usuario_24dic.webp`): `seosan_desde_hoja.py` pasa la hoja a `retoques-de-una-vez/seosan/dibujo/` y `seosan_recolor.py` le cambia el coloreado (al usuario le gustó el dibujo, no el color): reduce cada retrato a 14-20 tonos con bandas limpias, aviva croma y contraste, y pinta los ojos del color de `OJO_PNG`. Ese primer recoloreado no gustó: los PNG del juego salen de `seosan_sombreado.py`, que sombrea como las demás facciones (negro solo en el contorno de la silueta, las rayas de dentro pasan a un tono oscuro de su material, volumen con la luz de arriba a la izquierda, color natural). `seosan_retratos.py` ya no los pisa. Versiones: `00_antes_hoja_usuario.png` (los de antes), `01_dibujo_usuario_recoloreado.png` y `02_sombreado_facciones.png` (el del juego).
El caballo del Arquero yabusame lo pone `seosan_caballo.py` (lo llama `seosan_sombreado.py`): la forma del caballo de los Caballeros del Reino, colocada como el usuario pone los caballos en las demás tropas, con el castaño y la lista blanca del caballo que tenía el arquero.
Figuras del tablero: `tablero_seosan.py` (11 tropas; el Kirin vuela y galopa en el aire, el Arquero yabusame va en el caballo de `tablero_anim.caballo`). Al generar imprime lo que pisa una cabeza y las manos fuera de alcance, y dibuja `hojas/seosan_capas.png`; `python ver_seosan.py salida.png clase ...` amplía los fotogramas x8. Sin exportar hasta tener todas las facciones.

## Efectos de ataque (todas las facciones, 25-dic-2026)

`efectos.py` es común a todas las figuras del tablero (lo importa `tablero_anim.py`): los efectos se pintan aparte, encima de la figura y sin perfil negro, con brillo y semitransparencia (tajos en media luna, destellos de impacto, líneas de velocidad, proyectiles con estela, ondas, rayos quebrados, haces de luz, humo y fuego). Además da a todos los lienzos 20 px de margen a la derecha para que los ataques no se corten. Si un efecto cae sobre una cabeza, avisa al terminar. `python revisa_bordes.py` lista los ataques que tocan el borde del lienzo. Seosan usa sus propios efectos (los mismos, en `tablero_seosan.py`).

## Sin píxeles cortados y proyectiles propios (25-dic-2026)

- `efectos.py` dibuja sin recortar y la imagen final lleva margen a los cuatro lados (10 px a la izquierda, 12 arriba, 4 abajo y 20 a la derecha). El origen del dibujo queda en (10, 12) de cada fotograma. Si algo se sale o queda pegado al borde sin sitio para su perfil, avisa al terminar: «PÍXELES CORTADOS». `python revisa_bordes.py` dice qué tropa es.
- Cada tipo de proyectil tiene su dibujo, con un perfil oscuro fino: `flecha` (arco largo, plumas del color de la tropa), `flecha_corta` (estepa, punta de hueso), `virote` y `virote(pesado=True)`, `jabalina` (madera o `hueso=True`), `esquirlas`, `frasco`, `bala` y `monedas`.
- `python ver_tropa.py <modulo> <clave> [salida] [aumento]` amplía los fotogramas sobre magenta. `python piezas_tropa.py <modulo> <clave> [pieza ...]` da la caja de cada pieza por fotograma (sirve para ver qué pisa la cabeza).

## Revisores de figuras (26-dic-2026)

- `python revisa_cabezas.py <modulo> [clave ...]`: lo que pisa una cabeza (arma, brazo o efecto), por tropa y fotograma. Las hombreras y el cuello de escarcha del Eco del Reino van encima a propósito.
- `python revisa_cuerpos.py <modulo> [clave ...]`: la silueta de las tropas a pie: joroba del brazo de atrás detrás del hombro, pecho que sobresale por delante de la cara y cabeza echada atrás. En `a_pie` el codo de atrás se dobla hacia delante por defecto (`flex` = (-1, 1)); doblado hacia atrás hacía joroba.
- `python hoja_zoom.py <modulo> <salida.png> [clave ...] [--x N]`: hoja ampliada sobre magenta, cada tropa recortada a su marco.

## Figuras del tablero 3D (28-dic-2026)

El tablero de la guerra es 3D (`js/fractura-tablero3d.js` + `fractura-maqueta.html?modo=tablero`). Sus figuras son las mismas tiras animadas de los `tablero_*.py`, exportadas con `python tools/fractura-retratos/exportar_figuras3d.py` (o solo algunas: `... tablero_okran tablero_seosan`) a `assets/fractura/figuras3d/<ejército>/<clase>.png`, con `indice.json` (tamaño de fotograma, fotogramas, pies, ancho y alto real del dibujo). Hay que volver a exportar cada vez que cambie un generador.
