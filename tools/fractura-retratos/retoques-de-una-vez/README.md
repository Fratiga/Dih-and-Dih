# Retoques de una sola vez

Scripts que se usaron una vez para dibujar o retocar un PNG concreto (Adam, el Ceniciento, las piezas de Osses, el grifo,
el caballo del jinete, el paladín de oro, brazos, cuellos, el arco del montaraz). Se guardan como referencia de cómo se hizo cada cosa.

**No volver a ejecutarlos tal cual.**
- Varios leen el PNG que ya está en `assets/` y le aplican un cambio. Ejecutarlos otra vez lo aplicaría dos veces.
- Los retratos de Brurland y Osses los retocó después el usuario a mano: escribir encima borraría sus cambios.
- Algunos dependen de archivos de entrada de aquella sesión que ya no existen (fotos de referencia, `adam_ref_60.png`).
- Los de `grifo.py` y `grifo2.py` tuvieron parches que no se pudieron reproducir al reconstruirlos: pueden no coincidir del todo con lo que se usó.

Si hace falta rehacer una de esas piezas, tomar el script como punto de partida y adaptarlo.

## Okran: Acechador, Jinete de lobo y Arquero (14-dic-2026)

El usuario mandó sus versiones como imágenes ampliadas y recortadas (`okran/*_usuario.jpg`). Se pasan al PNG de 60×76 con:

    python desde_imagen.py retoques-de-una-vez/okran/picaro_usuario.jpg ../../assets/fractura/retratos/okran/picaro.png SALIDA.png "#ffd24a"

`desde_imagen.py` mide el tamaño del píxel, reduce la imagen, la encaja sobre el retrato actual (lo que el recorte no cubre se
queda como estaba), quita el fondo morado y pone los ojos del color exacto. `okran_retratos.py` ya no genera estos tres.
