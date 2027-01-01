"""Ottavia, Brasalba y Aldenvar desde la propuesta del usuario (retoques-de-una-vez/heroes/ref_ottavia_brasalba_aldenvar.webp):
lee la rejilla de píxeles de cada panel, quita el marco del juego, la estrella y el fondo, pone el contorno y el color
exacto de los ojos. Ottavia va tal cual; Brasalba y Aldenvar, un poco más simples (paleta algo más corta), a pedido.
Uso: python retoques-heroes/desde_propuesta.py [SALIDA_DIR]"""
import os, sys
import numpy as np
from collections import deque
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
REF = os.path.join(AQUI, "..", "retoques-de-una-vez", "heroes", "ref_ottavia_brasalba_aldenvar.webp")
DEST = sys.argv[1] if len(sys.argv) > 1 else os.path.join(AQUI, "..", "..", "..", "assets", "fractura", "retratos", "heroes")
K = (20, 15, 20)
# panel (caja), paso de la rejilla y desfase, color de ojos, dónde están los ojos, colores de la paleta (0 = tal cual)
PANELES = {"ottavio": ((698, 7, 910, 275), 3.472, 1.520, 3.514, 3.422, (255, 122, 217), [(33, 28)], 0),
           "brasa": ((468, 283, 680, 549), 3.480, 1.863, 3.494, 0.121, (255, 176, 64), [(31, 30), (32, 30), (40, 30)], 40),
           "umbral": ((928, 283, 1139, 549), 3.482, 0.843, 3.494, 0.131, (200, 160, 255), [(30, 30), (38, 30)], 40)}

def leer(caja, px, ox, py, oy):
    A = np.asarray(Image.open(REF).convert("RGB")).astype(int)
    x0, y0, x1, y1 = caja; a = A[y0:y1, x0:x1]
    xs = [ox + i * px for i in range(-1, 80) if 0 <= ox + i * px and ox + (i + 1) * px <= a.shape[1]]
    ys = [oy + j * py for j in range(-1, 90) if 0 <= oy + j * py and oy + (j + 1) * py <= a.shape[0]]
    nat = np.zeros((len(ys), len(xs), 3), np.uint8)
    for j, y in enumerate(ys):
        for i, x in enumerate(xs):
            nat[j, i] = np.median(a[int(y + py * 0.3):int(y + py * 0.7) + 1, int(x + px * 0.3):int(x + px * 0.7) + 1].reshape(-1, 3), axis=0)
    return nat

def hacer(clave):
    caja, px, ox, py, oy, ojo, ojos, colores = PANELES[clave]
    nat = leer(caja, px, ox, py, oy)
    while nat.shape[0] < 76: nat = np.vstack([nat, nat[-1:]])
    nat = nat[:76, :60]
    im = Image.fromarray(nat).convert("RGBA"); p = im.load()
    fondo = tuple(int(v) for v in np.median(nat[2:8, 2:8].reshape(-1, 3), axis=0))
    if clave == "ottavio":                                           # el marco del juego, fuera
        for y in range(76):
            for x in (0, 1, 58, 59):
                c = p[x, y]
                if x in (0, 59) or (abs(c[0] - c[2]) > 18 and c[0] > 90) or sum(c[:3]) < 150: p[x, y] = fondo + (255,)
        for x in range(60): p[x, 0] = fondo + (255,); p[x, 1] = fondo + (255,) if p[x, 1][0] > 90 else p[x, 1]
        for y in range(0, 4):                                        # la fila del marco de arriba, con su estrella
            for x in range(60): p[x, y] = fondo + (255,)
        for y in range(70, 76):                                      # la esquina del marco, abajo a la derecha
            for x in range(55, 60):
                if p[x, y][0] > 120: p[x, y] = fondo + (255,)
    for y in range(0, 7):                                            # la estrella del marco, arriba al centro
        for x in range(26, 33): p[x, y] = fondo + (255,)
    cerca = lambda c: sum(abs(c[i] - fondo[i]) for i in range(3)) < 26
    cola = deque([(x, 0) for x in range(60)] + [(x, y) for y in range(76) for x in (0, 59)]); vis = set()
    while cola:
        q = cola.popleft()
        if q in vis: continue
        vis.add(q)
        if p[q][3] == 0 or not cerca(p[q]): continue
        p[q] = (0, 0, 0, 0); x, y = q
        cola.extend(v for v in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)) if 0 <= v[0] < 60 and 0 <= v[1] < 76)
    for q_ in ojos: p[q_] = ojo + (255,)
    puestos = ojos
    if colores:
        rgb = Image.new("RGB", (60, 76)); rgb.paste(im.convert("RGB"))
        q = rgb.quantize(colors=colores, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB").load()
        for y in range(76):
            for x in range(60):
                if p[x, y][3] and p[x, y][:3] != ojo: p[x, y] = q[x, y] + (255,)
    nuevos = []
    for y in range(76):
        for x in range(60):
            if p[x, y][3]: continue
            if any(0 <= x + a < 60 and 0 <= y + b < 76 and p[x + a, y + b][3] and p[x + a, y + b][:3] != K for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))): nuevos.append((x, y))
    for q_ in nuevos: p[q_] = K + (255,)
    return im, puestos

if __name__ == "__main__":
    for clave in PANELES:
        im, ojos = hacer(clave)
        im.save(os.path.join(DEST, clave + ".png")); print("ok", clave, "ojos", ojos)
