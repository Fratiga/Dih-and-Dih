"""El caballo del Arquero yabusame de Seosan, colocado como el usuario pone los caballos en las demás tropas (24-dic-2026):
la cabeza de tres cuartos mirando a la izquierda, en primer plano, cruzando por delante del jinete; el cuello baja hacia
abajo a la derecha con la crin en el borde; el jinete queda detrás, arriba a la izquierda.

La forma es la del caballo de los Caballeros del Reino (assets/fractura/retratos/caballeros-del-reino/jinete.png, el
más limpio de separar de su jinete), corrida 6 píxeles a la derecha y 3 abajo: el borde de la cara pasa junto a la cara del arquero y la mano que tensa sin taparlas, y el morro queda bajo las manos. Los
colores son los del caballo que tenía el arquero en el dibujo del usuario (castaño, crin oscura, la lista blanca por la
cara): cada píxel conserva su luz relativa, así que el sombreado es el de los caballos de las demás facciones. La
gualdrapa roja de aquel caballo pasa a ser el pecho.
Lo usa seosan_sombreado.py al hacer el hostigador; solo, escribe la prueba en retoques-de-una-vez/seosan/caballo.png."""
import os, sys, colorsys
import numpy as np
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__))
RET = os.path.join(AQUI, "..", "..", "assets", "fractura", "retratos")
DIBUJO = os.path.join(AQUI, "retoques-de-una-vez", "seosan", "dibujo", "seosan", "hostigador.png")
MOVER = (6, 3)
K = (22, 18, 24)

def hls(c): return colorsys.rgb_to_hls(c[0] / 255, c[1] / 255, c[2] / 255)
def pardo(c, lmax=0.55): h, l, s = hls(c); return s > 0.15 and 8 <= h * 360 <= 45 and l < lmax
def lum(c): return c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1

def rampa_castano():
    """los colores del caballo que tenía el arquero en el dibujo del usuario, ordenados por luz"""
    p = Image.open(DIBUJO).convert("RGBA").load()
    cols = [p[x, y][:3] for y in range(9, 76) for x in range(38, 60) if p[x, y][3] > 128 and pardo(p[x, y][:3], 0.6) and 45 <= lum(p[x, y][:3]) <= 200]
    return sorted(cols, key=lum)

def caballo_molde():
    """la cabeza, el cuello y el pecho del caballo de los Caballeros: máscara y colores"""
    im = Image.open(os.path.join(RET, "caballeros-del-reino", "jinete.png")).convert("RGBA"); p = im.load(); W, H = im.size
    m = np.zeros((H, W), bool)
    for y in range(10, H):
        for x in range(17, W):
            c = p[x, y]
            if c[3] < 128 or (x < 34 and y < 26): continue      # arriba a la izquierda está su jinete (los ojos, la bandera)
            h, l, s = hls(c[:3]); h *= 360
            if s > 0.2 and 12 <= h <= 45: m[y, x] = True                     # el pelo
            elif s > 0.25 and (h < 12 or h > 340) and x >= 28: m[y, x] = True  # la gualdrapa: será el pecho
    # las rayas oscuras de dentro (bridas, crin, juntas) y el contorno que toca al caballo
    malla = m.copy()
    for y in range(H):
        for x in range(W):
            if m[y, x] or p[x, y][3] < 128 or lum(p[x, y][:3]) > 45: continue
            vec = sum(m[j, i] for j in range(max(0, y - 1), min(H, y + 2)) for i in range(max(0, x - 1), min(W, x + 2)))
            if vec >= 3 and not (x < 34 and y < 26): malla[y, x] = True
    # los huecos cerrados (orejas y crin, de pelo oscuro poco saturado) son caballo, y solo cuenta la pieza principal
    from scipy import ndimage
    malla = ndimage.binary_fill_holes(malla)
    malla[:24, :42] = False                     # encima y a la izquierda de las orejas solo hay trazos del jinete de molde
    lab, n = ndimage.label(malla, structure=np.ones((3, 3)))
    if n > 1:
        tam = ndimage.sum(malla, lab, range(1, n + 1)); malla = lab == (1 + int(np.argmax(tam)))
    for y in range(H):
        for x in range(W):
            if malla[y, x] and not m[y, x] and p[x, y][3] > 128 and lum(p[x, y][:3]) >= 45: m[y, x] = True
    m &= malla
    return p, m, malla

def poner_caballo(base):
    """base: el retrato del arquero (RGBA). Quita el caballo de frente y pone el nuevo."""
    a = base.copy(); q = a.load(); W, H = a.size
    # 1. fuera el caballo viejo: el pardo de la derecha y de debajo del jinete, y su contorno
    viejo = np.zeros((H, W), bool)
    for y in range(H):
        for x in range(W):
            c = q[x, y]
            if c[3] > 128 and pardo(c[:3], 0.6) and (x >= 36 or (y >= 49 and x >= 22)): viejo[y, x] = True
    for y in range(H):
        for x in range(W):
            c = q[x, y]
            if c[3] > 128 and lum(c[:3]) < 40 and (x >= 36 or y >= 49):
                if any(0 <= x + dx < W and 0 <= y + dy < H and viejo[y + dy, x + dx] for dx in (-1, 0, 1) for dy in (-1, 0, 1)):
                    viejo[y, x] = True
    for y in range(H):
        for x in range(W):
            if viejo[y, x]: q[x, y] = (0, 0, 0, 0)
    # 2. el caballo nuevo, con los colores del castaño
    p, m, malla = caballo_molde(); rampa = rampa_castano()
    luces = sorted(lum(p[x, y][:3]) for y in range(H) for x in range(W) if m[y, x])
    # el matiz y la saturación del castaño del dibujo del usuario; la luz, la del caballo de molde (algo más oscura: el
    # de molde es alazán claro), así el sombreado queda idéntico al de las demás facciones
    hc = np.median([hls(c)[0] for c in rampa]); sc = np.median([hls(c)[2] for c in rampa])
    def castano(c):
        h, l, s_ = hls(c)
        r, g, b = colorsys.hls_to_rgb(hc, l * 0.8, min(1, s_ * 0.5 + sc * 0.5))
        return (int(r * 255), int(g * 255), int(b * 255))
    dx, dy = MOVER
    for y in range(H):
        for x in range(W):
            if not malla[y, x]: continue
            X, Y = x + dx, y + dy
            if not (0 <= X < W and 0 <= Y < H): continue
            c = p[x, y][:3]
            q[X, Y] = (castano(c) + (255,)) if m[y, x] else (K + (255,))
    # lo que queda a la derecha del jinete y no es el caballo nuevo, fuera (restos del caballo de frente)
    for y in range(H):
        for x in range(38, W):
            X0, Y0 = x - dx, y - dy
            if not (0 <= X0 < W and 0 <= Y0 < H and malla[Y0, X0]): q[x, y] = (0, 0, 0, 0)
    # 3. la lista blanca: de la frente al morro, por el frente de la cara (más ancha arriba)
    for t in np.linspace(0, 1, 40):
        x0, y0 = 43 + (23 - 43) * t, 22 + (47 - 22) * t       # por el frente de la cara, entre el borde y el ojo
        for w in range(2 if t < 0.55 else 1):
            X, Y = int(round(x0 + w)) + dx, int(round(y0)) + dy
            if 0 <= X < W and 0 <= Y < H and m[int(round(y0)), int(round(x0 + w))]:
                q[X, Y] = (214, 204, 188, 255) if t < 0.8 else (188, 176, 160, 255)
    # el hueco que deja abajo el caballo de frente, entre la pierna del arquero y el cuello: el cuerpo del caballo en sombra
    sombra = castano((96, 58, 34))
    for y in range(54, H):
        fila = [x for x in range(W) if q[x, y][3] > 128]
        for x in range(18, 46):
            if q[x, y][3] < 128 and any(i < x for i in fila) and any(i > x for i in fila): q[x, y] = sombra + (255,)
    # los píxeles sueltos (sin ningún vecino), fuera
    for y in range(H):
        for x in range(W):
            if q[x, y][3] > 128 and not any(0 <= x + i < W and 0 <= y + j < H and q[x + i, y + j][3] > 128 for i in (-1, 0, 1) for j in (-1, 0, 1) if i or j):
                q[x, y] = (0, 0, 0, 0)
    # el ojo: oscuro con su brillo
    for (x, y, col) in ((35, 30, (34, 22, 18)), (36, 30, (34, 22, 18)), (36, 29, (232, 226, 214)), (35, 29, (60, 40, 30))):
        q[x + dx, y + dy] = col + (255,)
    return a

if __name__ == "__main__":
    base = Image.open(os.path.join(RET, "seosan", "hostigador.png")).convert("RGBA")
    poner_caballo(base).save(os.path.join(AQUI, "retoques-de-una-vez", "seosan", "caballo.png")); print("ok")
