"""Convierte una imagen ampliada de un retrato (p. ej. un retoque del usuario en JPG, a otra escala y recortado) en el PNG
de 60x76 del juego:
  1. mide el tamaño del píxel y su fase en cada eje (la periodicidad de los bordes),
  2. toma la mediana del centro de cada celda,
  3. busca dónde encaja dentro del retrato actual (el retoque parte de él) y lo coloca ahí; lo que el recorte no cubre se
     queda como estaba,
  4. quita el fondo morado por inundación desde los bordes y pone los ojos del color exacto de la tropa.
Uso: python desde_imagen.py ENTRADA RETRATO_ACTUAL SALIDA [#colorojos]"""
import os, sys
from collections import deque
import numpy as np
from PIL import Image

W, H = 60, 76

def periodo(g):
    mejor = None; ph = np.arange(len(g))
    for p in np.arange(float(os.environ.get("PX_MIN", 8)), 40, 0.02):   # PX_MIN=3 para capturas a menos de x8
        z = (g * np.exp(2j * np.pi * ph / p)).sum()
        if mejor is None or abs(z) > mejor[0]: mejor = (abs(z), p, (-np.angle(z) / (2 * np.pi) * p) % p)
    return mejor[1], mejor[2]

def reducir(ruta):
    a = np.asarray(Image.open(ruta).convert("RGB")).astype(int); L = a.sum(2).astype(float)
    px, fx = periodo(np.abs(np.diff(L, axis=1)).sum(0)); py, fy = periodo(np.abs(np.diff(L, axis=0)).sum(1))
    fx += 0.5; fy += 0.5                                   # el borde está entre dos columnas
    xs = np.arange(fx - px if fx > px / 2 else fx, a.shape[1] - 1, px); ys = np.arange(fy - py if fy > py / 2 else fy, a.shape[0] - 1, py)
    cel = np.zeros((len(ys) - 1, len(xs) - 1, 3), int)
    for j in range(len(ys) - 1):
        for i in range(len(xs) - 1):
            x0, x1 = xs[i], xs[i + 1]; y0, y1 = ys[j], ys[j + 1]
            sub = a[int(max(0, y0 + (y1 - y0) * .3)):int(y0 + (y1 - y0) * .7) + 1, int(max(0, x0 + (x1 - x0) * .3)):int(x0 + (x1 - x0) * .7) + 1].reshape(-1, 3)
            cel[j, i] = np.median(sub, axis=0)
    # celdas cortadas a medias por el borde: fuera
    if xs[0] < 0: cel = cel[:, 1:]
    if ys[0] < 0: cel = cel[1:]
    print("  píxel %.2f x %.2f -> %d x %d celdas" % (px, py, cel.shape[1], cel.shape[0]))
    return cel

def es_fondo(c, bg, tol=16):
    return max(abs(int(c[i]) - bg[i]) for i in range(3)) <= tol and c[2] >= c[0] - 2

def encajar(cel, actual):
    """busca el desplazamiento de la imagen reducida sobre el retrato actual que menos difiere"""
    ref = np.zeros((H, W, 3), int) + np.array([40, 36, 48])
    a = np.asarray(actual.convert("RGBA")).astype(int); al = a[:, :, 3:4] / 255.0
    ref = (a[:, :, :3] * al + ref * (1 - al)).astype(int)
    h, w = cel.shape[:2]; mejor = None
    for dy in range(-h + 20, H - 20):
        for dx in range(-w + 20, W - 20):
            y0, y1 = max(0, dy), min(H, dy + h); x0, x1 = max(0, dx), min(W, dx + w)
            if (y1 - y0) * (x1 - x0) < 0.6 * min(h * w, H * W): continue
            d = np.abs(ref[y0:y1, x0:x1] - cel[y0 - dy:y1 - dy, x0 - dx:x1 - dx]).sum(2)
            e = d.mean()
            if mejor is None or e < mejor[0]: mejor = (e, dx, dy)
    print("  encaja en dx=%d dy=%d (diferencia media %.1f)" % (mejor[1], mejor[2], mejor[0]))
    return mejor[1], mejor[2]

def conv(entrada, actual, salida, ojo=None):
    cel = reducir(entrada); act = Image.open(actual).convert("RGBA")
    dx, dy = encajar(cel, act)
    bg = tuple(int(v) for v in cel[0, 0])
    out = act.copy(); o = out.load(); h, w = cel.shape[:2]
    cubre = set()
    for j in range(h):
        for i in range(w):
            x, y = i + dx, j + dy
            if 0 <= x < W and 0 <= y < H: o[x, y] = tuple(int(v) for v in cel[j, i]) + (255,); cubre.add((x, y))
    # quitar el fondo: inundación desde los bordes de la zona cubierta
    cola = deque(p for p in cubre if p[0] in (0, W - 1, dx, dx + w - 1) or p[1] in (0, H - 1, dy, dy + h - 1)); visto = set()
    while cola:
        p = cola.popleft()
        if p in visto or p not in cubre: continue
        visto.add(p)
        if not es_fondo(o[p], bg): continue
        o[p] = (0, 0, 0, 0)
        x, y = p
        cola.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    if ojo:
        oc = tuple(int(ojo.lstrip("#")[i:i + 2], 16) for i in (0, 2, 4)); n = 0
        for (x, y) in cubre:
            c = o[x, y]
            if c[3] and sum(abs(c[i] - oc[i]) for i in range(3)) <= 80 and c[0] > 200 and c[1] > 150: o[x, y] = oc + (255,); n += 1
        print("  ojos ajustados:", n)
    out.save(salida)

if __name__ == "__main__":
    conv(*sys.argv[1:4], sys.argv[4] if len(sys.argv) > 4 else None)
