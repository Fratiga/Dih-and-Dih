"""El Vigilante que mandó el usuario el 1-ene-2027 (retoques-de-una-vez/heroes/vigilante_usuario_20270101.webp, el retrato
entero ampliado ~x15 sobre blanco) -> assets/fractura/retratos/heroes/vigilante.png de 60x76.
Cada píxel es la mediana del centro de su celda; el blanco del fondo (y el hueco del halo) queda transparente."""
import os
from collections import deque
import numpy as np
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
ENTRADA = os.path.join(AQUI, "retoques-de-una-vez", "heroes", "vigilante_usuario_20270101.webp")
SALIDA = os.path.join(AQUI, "..", "..", "assets", "fractura", "retratos", "heroes", "vigilante.png")
W, H = 60, 76

a = np.asarray(Image.open(ENTRADA).convert("RGB")).astype(int)
L = a.sum(2).astype(float)
def periodo(g, lo=13, hi=17.5):                        # tamaño del píxel y fase, por la periodicidad de los bordes
    ph = np.arange(len(g)); mejor = None
    for p in np.arange(lo, hi, 0.01):
        z = (g * np.exp(2j * np.pi * ph / p)).sum()
        if mejor is None or abs(z) > mejor[0]: mejor = (abs(z), p, (-np.angle(z) / (2 * np.pi) * p) % p)
    return mejor[1], mejor[2] + 0.5                    # el borde cae entre dos columnas
px, fx = periodo(np.abs(np.diff(L, axis=1)).sum(0)); py, fy = periodo(np.abs(np.diff(L, axis=0)).sum(1))
x0s = np.arange(fx - px * np.ceil(fx / px), a.shape[1] - px * 0.5, px); y0s = np.arange(fy - py * np.ceil(fy / py), a.shape[0] - py * 0.5, py)
cel = np.zeros((len(y0s), len(x0s), 3), np.uint8)
for j, y in enumerate(y0s):
    for i, x in enumerate(x0s):
        sub = a[max(0, int(y + py * .3)):int(y + py * .7) + 1, max(0, int(x + px * .3)):int(x + px * .7) + 1].reshape(-1, 3)
        cel[j, i] = np.median(sub, axis=0)
print("  píxel %.2f x %.2f -> %d x %d celdas" % (px, py, cel.shape[1], cel.shape[0]))
# la imagen viene recortada (le falta una fila arriba y una columna): se encaja abajo, y la columna que falta repite el borde
out = np.zeros((H, W, 4), np.uint8)
ch_, cw_ = min(H, cel.shape[0]), min(W, cel.shape[1])
out[H - ch_:, :cw_, :3] = cel[cel.shape[0] - ch_:, :cw_]; out[H - ch_:, :cw_, 3] = 255
for i in range(cw_, W): out[:, i] = out[:, cw_ - 1]
for j in range(H - ch_): out[j] = (255, 255, 255, 255)
blanco = lambda c: c[0] > 236 and c[1] > 236 and c[2] > 236
# fondo: todo el blanco unido al borde
vis = np.zeros((H, W), bool); q = deque()
for j in range(H):
    for i in range(W):
        if (i in (0, W - 1) or j in (0, H - 1)) and blanco(out[j, i]): q.append((j, i)); vis[j, i] = True
while q:
    j, i = q.popleft(); out[j, i, 3] = 0
    for dj, di in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        y, x = j + dj, i + di
        if 0 <= y < H and 0 <= x < W and not vis[y, x] and blanco(out[y, x]): vis[y, x] = True; q.append((y, x))
# el blanco encerrado (el hueco del halo y los huecos entre las alas y el yelmo): en la armadura no hay blanco puro;
# más abajo de la fila 60 está la hoja de la espada, que no se toca
for j in range(0, 60):
    for i in range(W):
        if blanco(out[j, i]): out[j, i, 3] = 0
# el halo claro del suavizado: gris neutro muy claro pegado a lo transparente
claro = lambda c: int(c[:3].min()) >= 200 and int(c[:3].max()) - int(c[:3].min()) <= 5
quitar = [(j, i) for j in range(0, 60) for i in range(W) if out[j, i, 3] and claro(out[j, i])
          and any(0 <= j + dj < H and 0 <= i + di < W and out[j + dj, i + di, 3] == 0 for dj, di in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
for j, i in quitar: out[j, i, 3] = 0
Image.fromarray(out, "RGBA").save(SALIDA)
print("ok", SALIDA)
