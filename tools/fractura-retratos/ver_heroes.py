"""Lámina de revisión de héroes sobre magenta: python ver_heroes.py salida.png aumento heroe [heroe ...]
(cada fila un héroe: idle, w1, a0, a1, a2, h1b, h1c, h2b, h2c)"""
import sys, importlib
from PIL import Image
sys.argv, args = [sys.argv[0]], sys.argv[1:]
sal, E, claves = args[0], int(args[1]), args[2:]
T = importlib.import_module("tablero_heroes")
fr = ["idle", "w1", "a0", "a1", "a2", "h1b", "h1c", "h2b", "h2c"]
filas = []
for k in claves:
    f = [t for t in T.TROPAS if t[0] == k][0][2](); w = max(im.width for im in f.values()); h = max(im.height for im in f.values())
    R = Image.new("RGBA", (len(fr) * (w + 2) * E, h * E), (255, 0, 255, 255))
    for i, n in enumerate(fr): R.alpha_composite(f[n].resize((f[n].width * E, f[n].height * E), Image.NEAREST), (i * (w + 2) * E, (h - f[n].height) * E))
    filas.append(R)
S = Image.new("RGBA", (max(r.width for r in filas), sum(r.height for r in filas)), (255, 0, 255, 255)); y = 0
for r in filas: S.alpha_composite(r, (0, y)); y += r.height
S.save(sal); print(sal, S.size)
