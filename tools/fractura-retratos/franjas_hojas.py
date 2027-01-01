"""Corta las capturas de hoja_adornos.html en franjas de dos filas ampliadas ×1,5 para revisarlas.
python tools/fractura-retratos/franjas_hojas.py <carpeta>"""
import sys, glob, os
from PIL import Image
d = sys.argv[1]
for f in sorted(glob.glob(os.path.join(d, "*-*.png"))):
    if "franja" in f: continue
    im = Image.open(f); base = os.path.splitext(f)[0]
    for k in range(3):
        y0 = 19 + k * 2 * 155; c = im.crop((0, y0, 984, y0 + 2 * 155))
        if c.getbbox() is None or max(c.convert("L").getextrema()) < 40: continue
        c.resize((c.width * 3 // 2, c.height * 3 // 2), Image.NEAREST).save(f"{base}-franja{k}.png")
