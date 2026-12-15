import os, math
from PIL import Image, ImageDraw
RAIZ = r"C:\Users\mherr\OneDrive\Desktop\dnd\dnd_compendio"
SP = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(RAIZ, "assets", "fractura", "retratos", "caballeros-del-reino")
W, H = 60, 76
im = Image.open(os.path.join(SP, "jinete_alado_antes_grifo.png")).convert("RGBA"); px = im.load()
CONTORNO = (20, 15, 20, 255)
OJO_CAB = (230, 176, 74)
# 1. El caballero solo, sin los abanicos de plumas de antes
for y in range(H):
    for x in range(W):
        if (y <= 42 and (x <= 16 or x >= 43) and not (y <= 13 and 7 <= x <= 31)) or (43 <= y <= 45 and (x <= 4 or x >= 55)):
            px[x, y] = (0, 0, 0, 0)
caballero = {(x, y) for y in range(H) for x in range(W) if px[x, y][3]}
libre = lambda x, y: 0 <= x < W and 0 <= y < H and (x, y) not in caballero
pieza = {}

# 2. La cabeza del grifo: águila blanca, grande, por detrás del yelmo y por delante de la hombrera
BL = {"luz": (252, 250, 244), "base": (228, 226, 216), "med": (186, 184, 174), "osc": (122, 120, 112), "neg": (70, 68, 64)}
PICO_L, PICO, PICO_M, PICO_O = (252, 222, 92), (238, 196, 40), (214, 160, 34), (150, 98, 22)
IRIS = (236, 214, 120)
def cabeza_ok(x, y): return libre(x, y) or ((x, y) in caballero and y >= 42 and x >= 37)
def pon(x, y, col, p="cabeza"):
    if 0 <= x < W and 0 <= y < H and (cabeza_ok(x, y) or pieza.get((x, y)) in ("cabeza", "pico")):
        px[x, y] = col + (255,); pieza[(x, y)] = p
cx, cy = 50.5, 30.0
for y in range(14, 50):
    for x in range(34, 60):
        # cráneo redondo arriba; mejillas anchas; abajo, plumas largas que caen sobre la hombrera
        if y <= 31: dentro = ((x - cx) / 11.2) ** 2 + ((y - cy) / 13.5) ** 2 <= 1
        else:
            ancho = 11.2 - (y - 31) * 0.12
            dentro = abs(x - cx) <= ancho and y <= 44 + (2 if (x * 7) % 5 < 2 else 0) + (1 if x % 3 == 0 else 0)
        if not dentro: continue
        nx, ny = (x - cx) / 11.2, (y - cy) / 14
        a = nx * 0.6 + ny * 0.75
        t = "luz" if a < -0.35 else "base" if a < 0.25 else "med" if a < 0.65 else "osc"
        if y >= 33 and (x * 3 + y) % 7 == 0: t = "med"                     # mechas de plumas largas
        if y >= 38 and (x * 5 + y * 2) % 9 == 0: t = "osc"
        pon(x, y, BL[t])
# cejas salientes, inclinadas hacia el pico (gesto duro)
for (x, y) in [(41, 23), (42, 23), (43, 24), (44, 24), (45, 24), (46, 25), (47, 25), (53, 25), (54, 25), (55, 24), (56, 24), (57, 24), (58, 23), (59, 23)]:
    pon(x, y, BL["luz"])
# ojos claros y hundidos, cada uno a su lado del pico
for (ox, oy) in ((43, 26), (55, 26)):
    for dx in range(-1, 4): pon(ox + dx, oy - 1, BL["neg"])
    for dy in (0, 1): pon(ox - 1, oy + dy, BL["osc"]); pon(ox + 3, oy + dy, BL["osc"])
    for dx in range(0, 3): pon(ox + dx, oy + 2, BL["osc"])
    for (dx, dy) in ((0, 0), (1, 0), (2, 0), (0, 1), (1, 1), (2, 1)): pon(ox + dx, oy + dy, IRIS)
    pupila = ox + (2 if ox < 50 else 0)
    pon(pupila, oy, (16, 12, 10)); pon(pupila, oy + 1, (16, 12, 10))
# el pico: la cera por debajo de los ojos, y se afina hasta el gancho que baja a la hombrera
FILAS = {28: (47, 53), 29: (47, 53), 30: (47, 53), 31: (47, 53), 32: (47, 53), 33: (48, 53), 34: (48, 52), 35: (48, 52), 36: (48, 52),
         37: (48, 52), 38: (49, 52), 39: (49, 51), 40: (49, 51), 41: (49, 51), 42: (49, 51), 43: (50, 51), 44: (50, 51), 45: (50, 51), 46: (50, 50), 47: (50, 50)}
for y, (a, b) in FILAS.items():
    for x in range(a, b + 1):
        if y <= 30: c = PICO_L if x < 50 else PICO
        elif x == a: c = PICO_L
        elif x == b: c = PICO_O if y > 34 else PICO_M
        elif x == 50 and y < 41: c = PICO_L
        else: c = PICO if x < 51 else PICO_M
        if y >= 44: c = PICO_O if x == b else PICO_M
        pon(x, y, c, "pico")
for x in range(47, 54): pon(x, 31, PICO_M, "pico")                         # borde de la cera
pon(48, 32, PICO_O, "pico"); pon(52, 32, PICO_O, "pico")                    # orificios
# comisuras amarillas que se abren hacia los lados
for (x, y) in [(46, 34), (45, 35), (44, 36), (54, 34), (55, 35), (56, 36)]: pon(x, y, PICO_L, "pico")
for (x, y) in [(46, 35), (45, 36), (54, 35), (55, 36)]: pon(x, y, PICO_O, "pico")

# 3. Las alas del grifo: nacen de su cuerpo, detrás del caballero
ALA = {"luz": (150, 110, 70), "base": (112, 78, 46), "med": (84, 56, 32), "osc": (56, 36, 20), "punta": (40, 26, 14)}
def ala(pts, raiz, filo):
    mk = Image.new("L", (W, H), 0); ImageDraw.Draw(mk).polygon(pts, fill=255); m = mk.load()
    (ax, ay), (bx, by) = filo; L = math.hypot(bx - ax, by - ay)
    for y in range(H):
        for x in range(W):
            if not m[x, y] or not libre(x, y) or (x, y) in pieza: continue
            d = abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / L        # distancia al borde de ataque
            t = "luz" if d < 2.5 else ("luz" if (x + y) % 3 == 0 else "base") if d < 6 else "base" if d < 10 else "med"
            px[x, y] = ALA[t] + (255,); pieza[(x, y)] = "ala"
    # primarias: líneas desde la raíz hacia el borde de fuera, y las puntas oscuras
    for k in range(1, 9):
        f = k / 9; sx, sy = ax + (bx - ax) * f, ay + (by - ay) * f
        vx, vy = sx - raiz[0], sy - raiz[1]; n = math.hypot(vx, vy) or 1
        dx, dy = -vy / n, vx / n
        if dy < 0: dx, dy = -dx, -dy
        for i in range(4, 70):
            x, y = round(sx + dx * i * 0.5), round(sy + dy * i * 0.5)
            if not (0 <= x < W and 0 <= y < H) or pieza.get((x, y)) != "ala": continue
            px[x, y] = ALA["osc"] + (255,)
    for (x, y), p in list(pieza.items()):
        if p == "ala" and any(not (0 <= x + dx < W and 0 <= y + dy < H) or (px[x + dx, y + dy][3] == 0) for dx, dy in ((0, 1), (-1, 0), (1, 0))) and y > 6:
            px[x, y] = ALA["punta"] + (255,)
# ala izquierda: cruza por detrás del yelmo y se abre hacia arriba a la izquierda
ala([(42, 14), (34, 6), (22, 1), (8, 0), (0, 1), (0, 38), (3, 41), (6, 36), (9, 39), (12, 31), (15, 34), (17, 26), (21, 20), (27, 16), (34, 15)],
    raiz=(40, 18), filo=((42, 14), (0, 1)))
# ala derecha: por detrás de la cabeza, hacia la esquina de arriba a la derecha
ala([(44, 18), (48, 9), (53, 3), (59, 0), (59, 24), (55, 20)], raiz=(46, 22), filo=((44, 18), (59, 0)))

# 4. Contornos
for (x, y), p in list(pieza.items()):
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        q = (x + dx, y + dy)
        if not (0 <= q[0] < W and 0 <= q[1] < H): continue
        if px[q[0], q[1]][3] == 0: px[q[0], q[1]] = CONTORNO
        elif p in ("cabeza", "pico") and pieza.get(q) == "ala": px[q[0], q[1]] = CONTORNO
        elif p in ("cabeza", "pico") and q in caballero and q not in pieza and q[1] >= 42: px[q[0], q[1]] = CONTORNO
# nada nuevo puede parecer un ojo del caballero
for (x, y), p in pieza.items():
    c = px[x, y]
    if sum(abs(c[i] - OJO_CAB[i]) for i in range(3)) < 48: print("parecido al ojo:", x, y, c)
im.save(os.path.join(D, "jinete_alado.png"))
im.resize((W * 6, H * 6), Image.Resampling.NEAREST).save(os.path.join(SP, "grifo_x6.png"))
print("ok")
