"""El caballo del Équite de Balutia (26-dic-2026): el caballo estándar, el de los Caballeros del Reino (el mismo molde que
seosan_caballo.py), con sus colores, en el sitio del que dibujó el usuario: la cabeza de tres cuartos mirando a la
izquierda, en primer plano, cruzando por delante del jinete. Se quita el caballo de la hoja y se pone el de molde.
Lo usa balutia_desde_hoja_26dic.py; solo, escribe la prueba en retoques-de-una-vez/balutia/caballo.png."""
import os, sys
import numpy as np
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
from seosan_caballo import caballo_molde, pardo, lum, K
MOVER = (6, 3)

def poner(base, mover=MOVER):
    a = base.copy(); q = a.load(); W, H = a.size
    # 1. fuera el caballo de la hoja: el pardo de la derecha y de debajo del jinete, el verde del fondo que quedó entre el
    #    cuello y el borde, y su contorno
    viejo = np.zeros((H, W), bool)
    for y in range(H):
        for x in range(W):
            c = q[x, y]
            if c[3] < 128: continue
            verde = c[1] > c[0] + 6 and c[1] > c[2] + 6
            if (pardo(c[:3], 0.62) and (x >= 31 or (y >= 44 and x >= 24))) or (verde and x >= 30): viejo[y, x] = True
    for _ in range(2):
        for y in range(H):
            for x in range(W):
                c = q[x, y]
                if c[3] > 128 and not viejo[y, x] and lum(c[:3]) < 60 and x >= 31:
                    if any(0 <= x + dx < W and 0 <= y + dy < H and viejo[y + dy, x + dx] for dx in (-1, 0, 1) for dy in (-1, 0, 1)): viejo[y, x] = True
    for y in range(H):
        for x in range(W):
            if viejo[y, x]: q[x, y] = (0, 0, 0, 0)
    # 2. el caballo de molde, con sus colores, encima
    p, m, malla = caballo_molde(); dx, dy = mover
    # la gualdrapa roja del caballo de los Caballeros pasa a ser el pecho: el pardo del propio caballo, con su luz
    import colorsys
    hls = lambda c: colorsys.rgb_to_hls(c[0] / 255, c[1] / 255, c[2] / 255)
    rojo = lambda c: (lambda h, l, s_: s_ > 0.25 and (h * 360 < 12 or h * 360 > 340))(*hls(c))
    pelo = [hls(p[x, y][:3]) for y in range(H) for x in range(W) if m[y, x] and not rojo(p[x, y][:3])]
    hp, lp, sp = (float(np.median([t[i] for t in pelo])) for i in range(3))
    def pecho(c):
        h, l, s_ = hls(c); r, g, b = colorsys.hls_to_rgb(hp, min(1, l * 1.35), sp)
        return (int(r * 255), int(g * 255), int(b * 255))
    for y in range(H):
        for x in range(W):
            if not malla[y, x]: continue
            X, Y = x + dx, y + dy
            if not (0 <= X < W and 0 <= Y < H): continue
            c = p[x, y][:3]
            q[X, Y] = ((pecho(c) if rojo(c) else c) + (255,)) if m[y, x] else (K + (255,))
    # lo que queda a la derecha y no es el caballo nuevo, fuera
    for y in range(H):
        for x in range(38, W):
            X0, Y0 = x - dx, y - dy
            if not (0 <= X0 < W and 0 <= Y0 < H and malla[Y0, X0]): q[x, y] = (0, 0, 0, 0)
    # 3. el hueco de abajo, entre el jinete y el cuello: el cuerpo del caballo en sombra
    sombra = (92, 52, 30)
    for y in range(50, H):
        fila = [x for x in range(W) if q[x, y][3] > 128]
        for x in range(16, 48):
            if q[x, y][3] < 128 and any(i < x for i in fila) and any(i > x for i in fila): q[x, y] = sombra + (255,)
    # 4. los agujeritos que quedan encerrados entre el jinete y la cabeza del caballo: del negro del contorno
    from collections import deque
    visto = set()
    for y0 in range(H):
        for x0 in range(W):
            if (x0, y0) in visto or q[x0, y0][3] > 128: continue
            comp = []; cola = deque([(x0, y0)]); borde = False
            while cola:
                c_ = cola.popleft()
                if c_ in visto: continue
                if not (0 <= c_[0] < W and 0 <= c_[1] < H): borde = True; continue
                if q[c_][3] > 128: continue
                visto.add(c_); comp.append(c_); cola.extend(((c_[0] + 1, c_[1]), (c_[0] - 1, c_[1]), (c_[0], c_[1] + 1), (c_[0], c_[1] - 1)))
            if not borde and len(comp) <= 12:
                for c_ in comp: q[c_] = K + (255,)
    # 5. los píxeles sueltos, fuera
    for y in range(H):
        for x in range(W):
            if q[x, y][3] > 128 and not any(0 <= x + i < W and 0 <= y + j < H and q[x + i, y + j][3] > 128 for i in (-1, 0, 1) for j in (-1, 0, 1) if i or j):
                q[x, y] = (0, 0, 0, 0)
    return a

if __name__ == "__main__":
    base = Image.open(os.path.join(AQUI, "retoques-de-una-vez", "balutia", "dibujo_26dic", "balutia", "jinete.png")).convert("RGBA")
    poner(base).save(os.path.join(AQUI, "retoques-de-una-vez", "balutia", "caballo.png")); print("ok")
