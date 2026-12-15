"""Retoque final de las armas de los dos sicarios de Nikaalia (9-dic-2026), aplicado sobre el PNG que sale de nikaalia_v2.

Primer paso (que se lea el arma): guante de cuero en vez de negro, hoja clara con el filo iluminado, guarda y pomo dorados.
Segundo paso (agarre natural): la hoja sale casi perpendicular al antebrazo, porque la muñeca no se dobla más de ~20° hacia el
pulgar ni ~30° hacia el meñique.
  - Sicario (picaro): estilete con la hoja casi vertical por encima del puño, un poco inclinada hacia fuera.
  - Sicario de la familia (sicario): cogido al revés; el pomo asoma por el lado del pulgar y la hoja sale por el meñique,
    pegada al borde de abajo del antebrazo, con la punta hacia el codo (el cuchillo escondido en la manga).
nikaalia_v2.py lo llama solo para esas dos tropas. Las coordenadas dependen de cómo dibuja nikaalia_v2 a esas dos tropas:
si se cambian sus brazos, hay que revisar esto."""
import math
from PIL import Image

K = (20, 15, 20, 255)
CUERO = [(132, 100, 74), (104, 78, 58), (78, 58, 44)]      # luz, medio, sombra
ORO = [(222, 184, 104), (170, 132, 66)]
FILO = (238, 238, 246, 255); HOJA = (176, 178, 192, 255)
ORO_A = (222, 184, 104, 255); ORO_B = (170, 132, 66, 255)

def br(c): return sum(c[:3]) // 3

def dist_seg(p, a, b):
    ax, ay = a; bx, by = b; px_, py_ = p
    dx, dy = bx - ax, by - ay; L2 = dx * dx + dy * dy or 1
    t = max(0, min(1, ((px_ - ax) * dx + (py_ - ay) * dy) / L2))
    return math.hypot(px_ - (ax + dx * t), py_ - (ay + dy * t))

# ---------------- primer paso: que se lea ----------------
def legible(px, caja_guante, hoja_base, hoja_punta, guarda, pomo):
    x0, y0, x1, y1 = caja_guante
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            c = px[x, y]
            if c[3] and 26 <= br(c) <= 90:
                px[x, y] = (CUERO[0] if br(c) >= 50 else CUERO[1] if br(c) >= 36 else CUERO[2]) + (255,)
    (bx, by), (tx, ty) = hoja_base, hoja_punta
    n = max(abs(tx - bx), abs(ty - by))
    for i in range(n + 1):
        x = round(bx + (tx - bx) * i / n); y = round(by + (ty - by) * i / n)
        px[x, y] = (238, 238, 246, 255)
        if i < n - 1: px[x + 1, y] = (176, 178, 192, 255)
    hoja = {(round(bx + (tx - bx) * i / n) + d, round(by + (ty - by) * i / n)) for i in range(n + 1) for d in (0, 1) if not (i >= n - 1 and d == 1)}
    for (x, y) in hoja:
        for dx, dy in ((1, 0), (-1, 0), (0, -1)):
            q = (x + dx, y + dy)
            if q not in hoja and px[q][3] and br(px[q]) > 20 and not (x0 <= q[0] <= x1 and y0 <= q[1] <= y1): px[q] = K
    for (x, y) in guarda: px[x, y] = ORO[0] + (255,)
    for (x, y) in guarda:
        if px[x, y + 1][3] and (x, y + 1) not in guarda: px[x, y + 1] = ORO[1] + (255,)
    for (x, y) in pomo: px[x, y] = ORO[0] + (255,)

# ---------------- segundo paso: agarre natural ----------------
def borrar(px, quitar, guante):
    """rellena lo borrado con la ropa de al lado en la misma fila (la tela de estos retratos va en bandas horizontales)"""
    for (x, y) in sorted(quitar):
        for d in (2, -2, 3, -3, 4, -4, 5, -5, 6, -6):
            q = (x + d, y)
            if q not in quitar and q not in guante and 0 <= q[0] < 60 and px[q][3] and br(px[q]) > 18 and br(px[q]) < 120:
                px[x, y] = px[q]; break

def hoja(px, base, punta, guante):
    n = max(abs(punta[0] - base[0]), abs(punta[1] - base[1]))
    pts = [(round(base[0] + (punta[0] - base[0]) * i / n), round(base[1] + (punta[1] - base[1]) * i / n)) for i in range(n + 1)]
    hoja_px = set()
    for (x, y) in pts: px[x, y] = FILO; hoja_px.add((x, y))
    dx, dy = punta[0] - base[0], punta[1] - base[1]; L = math.hypot(dx, dy)
    sx, sy = round(-dy / L), round(dx / L)
    if (sx, sy) == (0, 0): sx = 1
    for (x, y) in pts[:-2]:
        q = (x + sx, y + sy)
        if q not in hoja_px: px[q] = HOJA; hoja_px.add(q)
    for (x, y) in hoja_px:
        for ddx, ddy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + ddx, y + ddy)
            if q not in hoja_px and q not in guante and 0 <= q[0] < 60 and 0 <= q[1] < 76 and px[q][3]: px[q] = K
    return hoja_px

def picaro(px):
    legible(px, (19, 57, 26, 64), (25, 55), (30, 43), [(21, 57), (22, 57), (23, 56), (24, 56), (25, 56), (26, 55), (27, 55)], [(21, 65), (22, 65)])
    guante = {(x, y) for x in range(19, 27) for y in range(57, 65)}
    quitar = {(x, y) for x in range(15, 36) for y in range(40, 60) if dist_seg((x, y), (25, 56), (30, 43)) <= 1.8 and (x, y) not in guante}
    quitar |= {(21, 57), (22, 57), (23, 56), (24, 56), (25, 56), (26, 55), (27, 55), (21, 58), (22, 58), (23, 57), (24, 57), (25, 57), (26, 56), (27, 56)}
    quitar -= guante
    borrar(px, quitar, guante)
    for (x, y) in [(21, 65), (22, 65)]: px[x, y] = px[x, y + 2] if px[x, y + 2][3] else px[x, y]
    for x in range(20, 26): px[x, 56] = ORO_A
    for x in range(21, 25): px[x, 57] = ORO_B if px[x, 57][3] else px[x, 57]
    hoja(px, (22, 55), (19, 43), guante)
    for (x, y) in [(23, 65), (24, 65)]: px[x, y] = ORO_A

def sicario(px):
    legible(px, (42, 57, 49, 65), (44, 56), (41, 47), [(41, 57), (42, 57), (43, 57), (44, 57), (45, 57), (46, 57)], [(48, 66), (49, 66)])
    guante = {(x, y) for x in range(42, 50) for y in range(58, 66)}
    quitar = {(x, y) for x in range(36, 50) for y in range(44, 60) if dist_seg((x, y), (44, 57), (41, 46)) <= 1.8}
    quitar |= {(x, 57) for x in range(40, 48)} | {(x, 58) for x in range(40, 48)}
    quitar |= {(48, 66), (49, 66)}
    quitar -= guante
    borrar(px, quitar, guante)
    for (x, y) in [(45, 57), (46, 57)]: px[x, y] = ORO_A
    for (x, y) in [(43, 66), (44, 66), (45, 67)]: px[x, y] = ORO_A
    hoja(px, (46, 67), (55, 72), guante)

PASOS = {"sicario": sicario}   # el Sicario (picaro) ya trae su estilete dibujado en nikaalia_v2

def aplicar(clave, ruta):
    """aplica el retoque a la tropa (si lo tiene), guarda el PNG y devuelve la imagen"""
    im = Image.open(ruta).convert("RGBA")
    if clave in PASOS:
        PASOS[clave](im.load())
        im.save(ruta)
    return im
