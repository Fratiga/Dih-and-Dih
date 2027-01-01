"""Adam y el Ceniciento desde la propuesta del usuario (retoques-de-una-vez/heroes/ref_adam_ceniciento.webp). Sus paneles
vienen a 76 × 83 píxeles (más anchos que un retrato): se recorta a lo ancho del retrato y se lee con una rejilla un poco
más gruesa, lo que de paso simplifica el pixelado (a pedido: que no delate tanto la IA); luego paleta corta, fondo fuera,
contorno y el color exacto de los ojos.
Uso: python retoques-heroes/adam_ceniciento_propuesta.py [SALIDA_DIR]"""
import os, sys
import numpy as np
from collections import deque
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
REF = os.path.join(AQUI, "..", "retoques-de-una-vez", "heroes", "ref_adam_ceniciento.webp")
DEST = sys.argv[1] if len(sys.argv) > 1 else os.path.join(AQUI, "..", "..", "..", "assets", "fractura", "retratos", "heroes")
K = (20, 15, 20)
# panel (x0, y0), desfase de su rejilla nativa (3 px), primera columna nativa del recorte, ojo, colores
PANELES = {"adam": ((8, 3), (0.695, 0.586), 6, (223, 246, 234), 26),
           "ceniciento": ((255, 3), (2.377, 0.447), 6, (255, 138, 58), 26)}

def hacer(clave, ojos=()):
    (x0, y0), (ox, oy), c0, ojo, colores = PANELES[clave]
    A = np.asarray(Image.open(REF).convert("RGB")).astype(int)
    # primero se lee la rejilla nativa (3 px por píxel), limpia; luego se recorta a lo ancho del retrato y se reduce
    nat = np.zeros((83, 76, 3), np.uint8)
    for j in range(83):
        for i in range(76):
            xa, ya = x0 + ox + i * 3.0, y0 + oy + j * 3.0
            nat[j, i] = np.median(A[int(ya + 0.75):int(ya + 2.25) + 1, int(xa + 0.75):int(xa + 2.25) + 1].reshape(-1, 3), axis=0)
    out = np.asarray(Image.fromarray(nat[:, c0:c0 + 66]).resize((60, 76), Image.NEAREST))
    im = Image.fromarray(out).convert("RGBA"); p = im.load()
    fondo = tuple(int(v) for v in np.median(out[1:4, 1:4].reshape(-1, 3), axis=0))
    cerca = lambda c: sum(abs(c[i] - fondo[i]) for i in range(3)) < 30
    cola = deque([(x, 0) for x in range(60)] + [(x, y) for y in range(76) for x in (0, 59)]); vis = set()
    while cola:
        q = cola.popleft()
        if q in vis: continue
        vis.add(q)
        if p[q][3] == 0 or not cerca(p[q]): continue
        p[q] = (0, 0, 0, 0); x, y = q
        cola.extend(v for v in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)) if 0 <= v[0] < 60 and 0 <= v[1] < 76)
    rgb = Image.new("RGB", (60, 76)); rgb.paste(im.convert("RGB"))
    q = rgb.quantize(colors=colores, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB").load()
    for y in range(76):
        for x in range(60):
            if p[x, y][3]: p[x, y] = q[x, y] + (255,)
    for xy in ojos: p[xy] = ojo + (255,)
    borde = [(x, y) for y in range(76) for x in range(60) if not p[x, y][3] and any(0 <= x + a < 60 and 0 <= y + b < 76 and p[x + a, y + b][3] and p[x + a, y + b][:3] != K for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for xy in borde: p[xy] = K + (255,)
    return im

OJOS = {"adam": [], "ceniciento": []}
if __name__ == "__main__":
    for clave in PANELES:
        hacer(clave, OJOS[clave]).save(os.path.join(DEST, clave + ".png")); print("ok", clave)
