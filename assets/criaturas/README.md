# Criaturas de los corrales

Cada criatura que se puede criar sale en su hábitat con el archivo `assets/criaturas/<id de la carta>.png`
(por ejemplo `rata.png`, `cuervo-del-augurio.png`, `mamut-gelido.png`). Si falta el archivo se usa `generica.png`.

- PNG con fondo transparente, **mirando a la derecha** y con los pies tocando la base de la imagen.
- Sirve cualquier tamaño cuadrado. Los de ahora son 48 x 48 px y 64 x 64 para las excepcionales (las que tienen sección propia al fondo
  de cada corral en la maqueta 2.5D).
- Los dibuja `python tools/criaturas_sprites.py` a partir de la ilustración de cada carta (`--hoja` saca una hoja de contacto ampliada;
  con ids sueltos rehace solo esos). Ese script pisa los PNG: si dibujas uno a mano, quítalo de la lista `ESPECIES` del script.
- Una criatura nueva sin dibujo se queda con `generica.png`. `python tools/criaturas_placeholder.py` crea siluetas de prueba para las que falten (no pisa ningún PNG que ya exista).
- En la maqueta, el tamaño de cada criatura y qué especies van en la sección de excepcionales se fijan en `js/salas3d/corrales.js` (`ALTO` y `seccion` de cada bioma).
- Una criatura nueva del catálogo: añade su PNG con el id de la carta y, para que aparezca en un corral, configúrala en Admin → Economía → Crianza.
