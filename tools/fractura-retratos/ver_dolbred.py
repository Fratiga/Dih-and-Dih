"""Fotogramas de unas tropas de Dolbred ampliados x8 sobre verde, para revisarlos de cerca.
Uso: python ver_dolbred.py salida.png clase [clase ...]"""
import sys
from PIL import Image
import tablero_dolbred as T
out, claves = sys.argv[1], sys.argv[2:]
filas = []
for k, _, f in T.TROPAS:
    if k not in claves: continue
    fo = f(); fila = []
    for n in [x for x in T.FOTOS + T.VUELO if x in fo]:
        im = fo[n]; bg = Image.new("RGBA", im.size, (70, 90, 70, 255)); bg.alpha_composite(im)
        fila.append(bg.resize((im.width * 8, im.height * 8), Image.NEAREST))
    filas.append(fila)
W = max(sum(i.width + 8 for i in f) for f in filas); H = sum(f[0].height + 8 for f in filas)
S = Image.new("RGBA", (W, H), (20, 20, 20, 255)); y = 0
for f in filas:
    x = 0
    for im in f: S.paste(im, (x, y)); x += im.width + 8
    y += f[0].height + 8
S.save(out)
