"""Vigilante un poco más simple, para que no parezca tan de IA (a pedido): parte de su imagen (versiones/heroes/vigilante/04),
paleta más corta, sin píxeles sueltos de un tono casi igual al de al lado (sí se quedan los detalles de otro color:
ribetes, rejilla, halo) y el contorno negro por fuera.
Uso: python retoques-heroes/vigilante_simple.py [SALIDA]"""
import os, sys
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.join(AQUI, "..", "versiones", "heroes", "vigilante", "04_desde_imagen_usuario.png")
DEST = sys.argv[1] if len(sys.argv) > 1 else os.path.join(AQUI, "..", "..", "..", "assets", "fractura", "retratos", "heroes", "vigilante.png")
K = (20, 15, 20)

im = Image.open(BASE).convert("RGBA"); W, H = im.size
import colorsys
p = im.load()
# el oro (ribetes, halo, cruz) se reduce aparte, para que no se pierda entre los grises
oro = lambda c: (lambda h, s_, v: 0.07 < h < 0.18 and s_ > 0.3 and v > 0.35)(*colorsys.rgb_to_hsv(*[t / 255 for t in c[:3]]))
for grupo, n in ((True, 4), (False, 14)):
    pts = [(x, y) for y in range(H) for x in range(W) if p[x, y][3] and oro(p[x, y]) == grupo]
    if not pts: continue
    tira = Image.new("RGB", (len(pts), 1)); tp = tira.load()
    for i, (x, y) in enumerate(pts): tp[i, 0] = p[x, y][:3]
    q = tira.quantize(colors=n, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB").load()
    for i, (x, y) in enumerate(pts): p[x, y] = q[i, 0] + (255,)
dist = lambda a, b: sum(abs(a[i] - b[i]) for i in range(3))
for _ in range(2):
    nuevo = {}
    for y in range(1, H - 1):
        for x in range(1, W - 1):
            c = p[x, y]
            if not c[3]: continue
            v8 = [p[x + a, y + b] for a in (-1, 0, 1) for b in (-1, 0, 1) if (a or b) and p[x + a, y + b][3]]
            if len(v8) < 8 or c in v8[:0]: continue
            m = max(set(v8), key=v8.count)
            if m != c and v8.count(m) >= 5 and dist(m, c) < 90 and not oro(c): nuevo[(x, y)] = m
    for k, v in nuevo.items(): p[k] = v
borde = [(x, y) for y in range(H) for x in range(W) if not p[x, y][3] and any(0 <= x + a < W and 0 <= y + b < H and p[x + a, y + b][3] and p[x + a, y + b][:3] != K for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
for xy in borde: p[xy] = K + (255,)
im.save(DEST); print("ok", DEST)
