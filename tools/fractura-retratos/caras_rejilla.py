"""Amplía la zona de la cara de varios retratos con una rejilla numerada cada 2 píxeles, para leer a mano dónde están
los ojos. Uso: python caras_rejilla.py salida.png facción/clase [facción/clase ...]  (zona y 10-46)"""
import os, sys
from PIL import Image, ImageDraw
AQUI = os.path.dirname(os.path.abspath(__file__)); RET = os.path.join(AQUI, "..", "..", "assets", "fractura", "retratos")
sal, claves = sys.argv[1], sys.argv[2:]
E = 9; X0, X1, Y0, Y1 = 8, 52, 10, 46; w, h = (X1 - X0) * E, (Y1 - Y0) * E
cols = 3; filas = (len(claves) + cols - 1) // cols
S = Image.new("RGB", (cols * (w + 30), filas * (h + 30)), (0, 0, 0)); d = ImageDraw.Draw(S)
for i, k in enumerate(claves):
    im = Image.open(os.path.join(RET, k + ".png")).convert("RGBA")
    if im.height > 100: im = im.resize((60, 76), Image.NEAREST)
    bg = Image.new("RGBA", im.size, (255, 0, 255, 255)); bg.alpha_composite(im)
    ox, oy = (i % cols) * (w + 30) + 25, (i // cols) * (h + 30) + 20
    S.paste(bg.crop((X0, Y0, X1, Y1)).resize((w, h), Image.NEAREST).convert("RGB"), (ox, oy))
    for x in range(X0, X1 + 1, 2):
        d.line([(ox + (x - X0) * E, oy), (ox + (x - X0) * E, oy + h)], fill=(0, 255, 255) if x % 10 == 0 else (0, 110, 110))
        if x % 10 == 0: d.text((ox + (x - X0) * E - 6, oy - 12), str(x), fill=(255, 255, 255))
    for y in range(Y0, Y1 + 1, 2):
        d.line([(ox, oy + (y - Y0) * E), (ox + w, oy + (y - Y0) * E)], fill=(0, 255, 255) if y % 10 == 0 else (0, 110, 110))
        if y % 10 == 0: d.text((ox - 22, oy + (y - Y0) * E - 6), str(y), fill=(255, 255, 255))
    d.text((ox + 4, oy + h + 4), k, fill=(255, 220, 120))
S.save(sal); print(sal, S.size)
