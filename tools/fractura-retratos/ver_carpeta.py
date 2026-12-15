"""Hoja grande de repaso: python ver_carpeta.py CARPETA SALIDA [claves...] (E=6, fondo del juego)"""
import os, sys
from PIL import Image
d, sal = sys.argv[1], sys.argv[2]; cl = sys.argv[3:] or sorted(f[:-4] for f in os.listdir(d) if f.endswith(".png"))
E = 6; h = Image.new("RGBA", (64 * len(cl), 76), (40, 36, 48, 255))
for i, c in enumerate(cl): h.alpha_composite(Image.open(os.path.join(d, c + ".png")).convert("RGBA"), (i * 64 + 2, 0))
h.resize((h.width * E, 76 * E), Image.NEAREST).save(sal)
