"""Brawl: arma un GIF a partir de la tira de fotogramas de una página de conceptos (celdas de 224×208 con 14 px de
rótulo encima, 16 por fila; la guarda concepto-cassius.html con ?guardar=<nombre>). Uso:
python tools/brawl-gif-tira.py <tira.png> <salida.gif> <n fotogramas> [ms por fotograma]"""
import sys
from PIL import Image

tira = Image.open(sys.argv[1]).convert("RGB")
n = int(sys.argv[3]); ms = int(sys.argv[4]) if len(sys.argv) > 4 else 20
CW, CH, COL = 224, 208, 16
fotos = []
for k in range(n):
    x, y = (k % COL) * CW, (k // COL) * (CH + 14) + 14
    fotos.append(tira.crop((x, y, x + CW, y + CH)))
fotos[0].save(sys.argv[2], save_all=True, append_images=fotos[1:], duration=ms, loop=0)
print("ok", n)
