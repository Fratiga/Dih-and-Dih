"""Brawl: saca unos fotogramas de la tira de una página de conceptos y los pone en una hoja, ampliados, para
revisarlos uno a uno. Uso: python tools/brawl-tira-fotogramas.py <tira.png> <salida.png> <desde> <hasta> [columnas]"""
import sys
from PIL import Image, ImageDraw

tira = Image.open(sys.argv[1]).convert("RGB")
a, b = int(sys.argv[3]), int(sys.argv[4]); col = int(sys.argv[5]) if len(sys.argv) > 5 else 7
CW, CH, COL = 224, 208, 16
# zona del personaje dentro de la celda (a ×2): de -30 a +40 px de los pies en x, de -72 a +2 en y
x0, x1, y0, y1 = (52 - 30) * 2, (52 + 42) * 2, (96 - 74) * 2, (96 + 4) * 2
w, h = (x1 - x0) * 2, (y1 - y0) * 2
n = b - a + 1
hoja = Image.new("RGB", (min(n, col) * (w + 6), ((n + col - 1) // col) * (h + 18)), "#121018")
dib = ImageDraw.Draw(hoja)
for i, k in enumerate(range(a, b + 1)):
    x, y = (k % COL) * CW, (k // COL) * (CH + 14) + 14
    f = tira.crop((x + x0, y + y0, x + x1, y + y1)).resize((w, h), Image.NEAREST)
    px, py = (i % col) * (w + 6), (i // col) * (h + 18)
    hoja.paste(f, (px, py + 16)); dib.text((px + 3, py + 2), str(k), fill="#ece6da")
hoja.save(sys.argv[2]); print("ok")
