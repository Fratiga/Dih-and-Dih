"""Tapa los agujeritos de 1 o 2 píxeles transparentes encerrados dentro de la figura de los retratos a mano (no tocan
el borde): toman el color más repetido de sus vecinos. Los huecos más grandes son aire legítimo (entre el brazo y el
arma) y no se tocan. Guarda antes cada retrato en versiones/<facción>/<clase>/antes_tapar_agujeritos.png.
Uso: python tapa_agujeritos.py"""
import os, shutil
from collections import deque, Counter
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); RET = os.path.join(AQUI, "..", "..", "assets", "fractura", "retratos")
V4 = ((1, 0), (-1, 0), (0, 1), (0, -1))
total = 0
for fac in sorted(os.listdir(RET)):
    d = os.path.join(RET, fac)
    if not os.path.isdir(d) or fac == "originales": continue
    for f in sorted(os.listdir(d)):
        if not f.endswith(".png"): continue
        ruta = os.path.join(d, f); im = Image.open(ruta).convert("RGBA")
        if im.height > 100: continue
        p = im.load(); W, H = im.size; visto = set(); tapar = []
        for y in range(H):
            for x in range(W):
                if (x, y) in visto or p[x, y][3] >= 100: continue
                c = []; q = deque([(x, y)]); borde = False
                while q:
                    a = q.popleft()
                    if a in visto: continue
                    if not (0 <= a[0] < W and 0 <= a[1] < H): borde = True; continue
                    if p[a][3] >= 100: continue
                    visto.add(a); c.append(a); q.extend((a[0] + dx, a[1] + dy) for dx, dy in V4)
                    if a[0] in (0, W - 1) or a[1] in (0, H - 1): borde = True
                if not borde and len(c) <= 2: tapar += c
        if not tapar: continue
        ver = os.path.join(AQUI, "versiones", fac, f[:-4]); os.makedirs(ver, exist_ok=True)
        if not os.path.exists(os.path.join(ver, "antes_tapar_agujeritos.png")): shutil.copy(ruta, os.path.join(ver, "antes_tapar_agujeritos.png"))
        for (x, y) in tapar:
            vec = [p[x + dx, y + dy] for dx, dy in V4 + ((1, 1), (-1, -1), (1, -1), (-1, 1)) if 0 <= x + dx < W and 0 <= y + dy < H and p[x + dx, y + dy][3] >= 100]
            if vec: p[x, y] = Counter(v[:3] for v in vec).most_common(1)[0][0] + (255,)
        im.save(ruta); total += len(tapar); print("%-36s %d" % (fac + "/" + f[:-4], len(tapar)))
print("píxeles tapados:", total)
