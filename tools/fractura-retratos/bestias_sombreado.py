"""Sombreado de las bestias de la hoja del usuario (bestias_desde_hoja.py), que vienen en colores planos. No es un filtro
de toda la imagen: cada mancha de color plano de la figura (el lomo, el pecho, una rosca de la sierpe...) se sombrea con
su propia forma, como hace volumen_px.Pintor: la normal sale de la distancia al borde de la mancha, la luz viene de
arriba a la izquierda y cada mancha queda en cuatro tonos (sombra honda, sombra, base y luz), más un filo de luz donde da
al fondo por arriba y por la izquierda. Los detalles pequeños (ojos, dientes, narices, uñas) y el contorno no se tocan.
Luego, a mano: la ceniza del oso, las raíces y la corteza de la sierpe, y los ojos del color exacto que brilla.
Uso: python bestias_sombreado.py [clave ...]   (lee y escribe assets/fractura/retratos/criaturas/, o DEST_RETRATOS)"""
import os, sys, math
from collections import deque
import numpy as np
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
DEST = os.environ.get("DEST_RETRATOS", os.path.join(AQUI, "..", "..", "assets", "fractura", "retratos"))
OJO = {"lobo": (232, 210, 122), "oso": (201, 138, 74), "arana": (184, 224, 208), "sierpe": (216, 224, 112),
       "wyvern": (255, 200, 80), "caragor": (255, 208, 80)}
LUZ = np.array([-0.55, -0.7, 0.45]); LUZ = LUZ / np.linalg.norm(LUZ)
FRIO, CALIDO = np.array([26, 18, 44]), np.array([255, 246, 222])

def lum(c): return (int(c[0]) * 3 + int(c[1]) * 4 + int(c[2])) / 8.0

def manchas(a, tol=34, minimo=30):
    """las manchas de color plano: vecinos de color parecido, sin el contorno (casi negro)"""
    Hh, Ww = a.shape[:2]; eti = -np.ones((Hh, Ww), int); lista = []
    for y in range(Hh):
        for x in range(Ww):
            if eti[y, x] >= 0 or not a[y, x, 3] or lum(a[y, x]) < 36: continue
            n = len(lista); comp = []; cola = deque([(x, y)]); eti[y, x] = n; base = a[y, x, :3].astype(int)
            while cola:
                px, py = cola.popleft(); comp.append((px, py))
                for qx, qy in ((px + 1, py), (px - 1, py), (px, py + 1), (px, py - 1)):
                    if 0 <= qx < Ww and 0 <= qy < Hh and eti[qy, qx] < 0 and a[qy, qx, 3] and lum(a[qy, qx]) >= 36 \
                            and np.abs(a[qy, qx, :3].astype(int) - a[py, px, :3].astype(int)).sum() <= tol // 2 \
                            and np.abs(a[qy, qx, :3].astype(int) - base).sum() <= tol:
                        eti[qy, qx] = n; cola.append((qx, qy))
            lista.append(comp)
    return eti, [c if len(c) >= minimo else None for c in lista]

def sombrear(a, fuerza=1.0):
    Hh, Ww = a.shape[:2]; eti, lista = manchas(a); out = a.copy()
    op = a[:, :, 3] > 0
    for n, comp in enumerate(lista):
        if comp is None: continue
        m = eti == n
        borde = m & ~(np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1))
        by, bx = np.nonzero(borde); iy, ix = np.nonzero(m)
        d = np.sqrt(((iy[:, None] - by[None, :]) ** 2 + (ix[:, None] - bx[None, :]) ** 2).min(1)) + 0.5
        dist = np.zeros((Hh, Ww)); dist[iy, ix] = d
        gy, gx = np.gradient(dist); nx, ny = -gx, -gy; ln = np.hypot(nx, ny) + 1e-6; nx, ny = nx / ln, ny / ln
        R = min(9.0, max(2.0, d.max() * 0.8)); s = np.clip(dist / R, 0, 1); h = 1 - (1 - s) ** 2
        N = np.stack([nx * (1 - h), ny * (1 - h), h + 0.12]); N = N / np.linalg.norm(N, axis=0)
        I = N[0] * LUZ[0] + N[1] * LUZ[1] + N[2] * LUZ[2]
        base = np.median(a[iy, ix, :3], axis=0)
        tonos = [base + (FRIO - base) * 0.5 * fuerza, base + (FRIO - base) * 0.26 * fuerza, base, base + (CALIDO - base) * 0.2 * fuerza]
        for (y, x) in zip(iy, ix):
            t = I[y, x]; k = 0 if t < -0.05 else (1 if t < 0.32 else (2 if t < 0.74 else 3))
            # se respeta el dibujo: lo que el usuario pintó más oscuro o más claro que su mancha se mueve igual
            dif = (a[y, x, :3].astype(float) - base) * (0.35 if len(comp) > 120 else 1.0)   # en las manchas grandes, el ruido de la hoja se calma
            out[y, x, :3] = np.clip(tonos[k] + dif, 0, 255)
        # filo de luz donde la mancha da al fondo por arriba o por la izquierda
        for (y, x) in zip(iy, ix):
            if (y > 0 and not op[y - 1, x]) or (x > 0 and not op[y, x - 1]):
                out[y, x, :3] = np.clip(out[y, x, :3].astype(float) + (CALIDO - out[y, x, :3]) * 0.22, 0, 255)
    return out

# las partes de cada bestia, de atrás adelante: (centro x, centro y, radio x, radio y, sombra debajo). Cada una se
# sombrea como un volumen redondo con la luz de arriba a la izquierda; la de delante tapa a la de atrás; las que llevan
# "sombra debajo" la echan sobre lo que tienen detrás (la cabeza sobre el pecho).
PARTES = {
    "lobo": [(30, 66, 23, 16, False), (22, 14, 5, 8, False), (42, 14, 5, 8, False), (31, 36, 14, 16, True)],
    "oso": [(30, 66, 32, 18, False), (17, 13, 5, 5, False), (44, 13, 5, 5, False), (30, 32, 18, 19, True)],
    "arana": [(30, 64, 17, 12, False), (30, 42, 13, 10, True)],
    "sierpe": [(30, 66, 27, 10, False), (27, 47, 7, 9, True), (28, 31, 13, 10, True)],
    "wyvern": [(8, 45, 10, 32, False), (52, 45, 10, 32, False), (31, 60, 9, 18, False), (31, 30, 11, 14, True)],
    "caragor": [(30, 66, 30, 14, False), (17, 16, 6, 9, False), (44, 16, 6, 9, False), (30, 37, 17, 19, True)]}

def volumen(a, clave):
    Hh, Ww = a.shape[:2]; out = a.astype(float).copy()
    cuerpo = (a[:, :, 3] > 0) & ((a[:, :, 0] * 3 + a[:, :, 1] * 4 + a[:, :, 2]) / 8.0 >= 34)
    dueno = -np.ones((Hh, Ww), int)
    yy, xx = np.mgrid[0:Hh, 0:Ww]
    partes = PARTES[clave]
    for n, (cx, cy, rx, ry, _) in enumerate(partes):
        dentro = (((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1.0) & cuerpo
        dueno[dentro] = n
    for n, (cx, cy, rx, ry, _) in enumerate(partes):
        sel = dueno == n
        nx = (xx - cx) / rx; ny = (yy - cy) / ry; nz = np.sqrt(np.clip(1 - nx ** 2 - ny ** 2, 0, 1))
        N = np.stack([nx, ny, nz + 0.25]); N = N / (np.linalg.norm(N, axis=0) + 1e-6)
        I = N[0] * LUZ[0] + N[1] * LUZ[1] + N[2] * LUZ[2]
        # sombreado suave y continuo, como el de los demás retratos de la hoja: la sombra apaga hasta un 24 % hacia un
        # gris frío y la luz apenas aclara (6 %); sin escalones duros
        sombra = np.clip((0.62 - I) * 0.34, 0, 0.24); luz = np.clip((I - 0.8) * 0.4, 0, 0.06)
        c = out[sel, :3]
        out[sel, :3] = c + (FRIO - c) * sombra[sel][:, None] + (CALIDO - c) * luz[sel][:, None]
    # la sombra que echa una parte sobre lo que tiene detrás, justo debajo de ella
    for n, (cx, cy, rx, ry, sombra) in enumerate(partes):
        if not sombra: continue
        for x in range(max(0, int(cx - rx)), min(Ww, int(cx + rx) + 1)):
            t = 1 - ((x - cx) / rx) ** 2
            if t <= 0: continue
            yb = cy + ry * math.sqrt(t)
            for y in range(int(yb) + 1, min(Hh, int(yb) + 5)):
                if cuerpo[y, x] and dueno[y, x] < n and dueno[y, x] >= 0:
                    out[y, x, :3] = out[y, x, :3] + (FRIO - out[y, x, :3]) * (0.18 - 0.04 * (y - int(yb)))
    # el filo de luz arriba y a la izquierda, donde la figura da al fondo
    op = a[:, :, 3] > 0
    for y in range(Hh):
        for x in range(Ww):
            if False and cuerpo[y, x]: pass                    # sin filo de luz: los demás retratos no lo llevan
    return np.clip(out, 0, 255).astype(int)

def apagar(a, gris=0.22, oscuro=0.88):
    """la paleta de la hoja va más viva y clara que la de los demás retratos (Hijos, Santos, la Compañía): se apaga un
    poco hacia su gris y se oscurece, para que las bestias no desentonen al lado de las tropas"""
    out = a.copy()
    L = (a[:, :, 0] * 0.299 + a[:, :, 1] * 0.587 + a[:, :, 2] * 0.114)[:, :, None]
    out[:, :, :3] = np.clip((a[:, :, :3] * (1 - gris) + L * gris) * oscuro, 0, 255).astype(int)
    return out

# los ojos de cada bestia, píxel a píxel (leídos en la hoja convertida): se pintan enteros y del color exacto que brilla,
# para que no queden a medias (unos píxeles encendidos y otros apagados). La araña conserva los suyos (los cuatro
# cuadrados claros), que ya son del color de brillo.
def _rect(x0, x1, y0, y1): return [(x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)]
OJOS_A_MANO = {"lobo": _rect(23, 25, 30, 31) + _rect(36, 38, 30, 31),
               "oso": _rect(23, 24, 28, 29) + _rect(36, 37, 28, 29),
               "sierpe": _rect(20, 20, 29, 31) + _rect(37, 37, 29, 31),
               "wyvern": _rect(22, 23, 28, 28) + _rect(34, 35, 28, 28),
               "caragor": _rect(21, 22, 27, 27) + _rect(37, 38, 27, 27)}

def ojos(a, clave):
    oc = OJO[clave]
    if clave == "arana":
        n = 0
        for y in range(30, 50):
            for x in range(60):
                c = a[y, x]
                if c[3] and c[2] > 170 and c[1] > 170 and c[0] < 170: a[y, x, :3] = oc; n += 1
        return n
    for (x, y) in OJOS_A_MANO.get(clave, []): a[y, x, :3] = oc; a[y, x, 3] = 255
    return len(OJOS_A_MANO.get(clave, []))

def retoques(a, clave):
    """lo que pide el nombre: la ceniza del oso, las raíces y la corteza de la sierpe"""
    Hh, Ww = a.shape[:2]; op = a[:, :, 3] > 0
    def pon(x, y, col, t=1.0):
        if 0 <= x < Ww and 0 <= y < Hh:
            a[y, x, :3] = (a[y, x, :3] * (1 - t) + np.array(col) * t).astype(int); a[y, x, 3] = 255
    if clave == "oso":
        # la ceniza: vetas claras sobre el pelo, más en la cabeza y los hombros (donde cae)
        CENIZA = (206, 200, 192)
        for (x, y, l) in ((14, 22, 3), (20, 18, 4), (38, 19, 4), (44, 24, 3), (8, 54, 4), (14, 50, 3), (46, 52, 4), (52, 56, 3), (24, 56, 3), (40, 58, 3)):
            for k in range(l):
                if op[y + k // 2, x + k] and lum(a[y + k // 2, x + k]) > 45: pon(x + k, y + k // 2, CENIZA, 0.55 if k % 2 else 0.4)
    if clave == "sierpe":
        # la corteza: arcos oscuros a lo largo del cuello y de las roscas, como las grietas de una raíz
        for (x0, x1, y, paso) in ((20, 38, 62, 5), (8, 54, 67, 5), (6, 56, 72, 6)):
            for x in range(x0, x1, paso):
                for k in range(3):
                    if op[y - (1 if k == 1 else 0), x + k]: pon(x + k, y - (1 if k == 1 else 0), (30, 36, 22), 0.5)
        for y in range(42, 58, 4):
            for k in range(3):
                if op[y + (1 if k == 1 else 0), 25 + k]: pon(25 + k, y + (1 if k == 1 else 0), (30, 36, 22), 0.5)
        # las barbas de raíz que cuelgan del morro, con sus ramitas
        RAIZ, RAIZ_L = (112, 84, 54), (150, 118, 78)
        for (x, y, largo, lado) in ((21, 39, 8, -1), (25, 40, 10, 1), (31, 40, 9, -1), (35, 39, 7, 1)):
            for j in range(largo):
                xx = x + (j // 4) * lado
                pon(xx, y + j, RAIZ_L if j % 3 == 0 else RAIZ)
                pon(xx + 1, y + j, (52, 38, 24), 0.7)
            pon(x + lado * 2, y + largo // 2 + 1, RAIZ); pon(x + lado * 3, y + largo // 2 + 2, RAIZ)
    return a

if __name__ == "__main__":
    pedidos = [x for x in sys.argv[1:] if not x.startswith("-")] or ["lobo", "oso", "arana", "sierpe", "wyvern", "caragor", "graug"]
    for clave in pedidos:
        ruta = os.path.join(DEST, "criaturas", clave + ".png")
        a = np.asarray(Image.open(ruta).convert("RGBA")).astype(int).copy()
        if clave == "graug":                      # el Graug ya tiene su volumen (volumen_px): solo se apaga como los demás
            a = apagar(a); n = 0
        else:
            a = volumen(a, clave); n = ojos(a, clave)
            oc = np.array(OJO[clave]); en_ojo = (a[:, :, :3] == oc).all(2)        # los ojos se buscan antes de apagar y no se apagan
            a = apagar(a); a[en_ojo, :3] = oc; a = retoques(a, clave)
        Image.fromarray(a.astype(np.uint8), "RGBA").save(ruta); print("ok %s (ojos %d)" % (clave, n))
