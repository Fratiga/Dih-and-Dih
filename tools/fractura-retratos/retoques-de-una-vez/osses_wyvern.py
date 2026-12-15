"""Wyvern podrido (Osses): la Abominación con la cabeza de su wyvern apoyada en el hombro, mirando al frente, y las alas detrás."""
import os, shutil, math
from PIL import Image, ImageDraw
RAIZ = r"C:\Users\mherr\OneDrive\Desktop\dnd\dnd_compendio"
SP = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(RAIZ, "assets", "fractura", "retratos", "trono-de-ceniza")
copia = os.path.join(SP, "osses_jinete_alado_antes.png")
if not os.path.exists(copia): shutil.copy(os.path.join(D, "jinete_alado.png"), copia)
W, H = 60, 76
im = Image.open(os.path.join(D, "paladin.png")).convert("RGBA"); px = im.load()
CONT = (20, 15, 20, 255)
abom = {(x, y) for y in range(H) for x in range(W) if px[x, y][3]}
libre = lambda x, y: 0 <= x < W and 0 <= y < H and (x, y) not in abom
PIEL = {"luz": (128, 108, 100), "base": (92, 76, 74), "med": (66, 54, 54), "osc": (44, 36, 38), "neg": (24, 20, 22)}
HUESO = {"luz": (226, 216, 186), "base": (190, 178, 146), "osc": (120, 110, 86)}
CARNE, CARNE_O = (122, 44, 42), (78, 24, 26)
MEMB = {"luz": (112, 98, 104), "base": (86, 74, 82), "osc": (60, 50, 58)}
OJO = (255, 90, 58, 255)
pieza = {}
def pon(x, y, c, p):
    if 0 <= x < W and 0 <= y < H: px[x, y] = c + (255,) if len(c) == 3 else c; pieza[(x, y)] = p
def mascara(poli):
    mk = Image.new("L", (W, H), 0); ImageDraw.Draw(mk).polygon(poli, fill=1); m = mk.load()
    return {(x, y) for y in range(H) for x in range(W) if m[x, y]}
def linea(a, b, c, p, solo_libre=False, grosor=1):
    n = max(abs(b[0] - a[0]), abs(b[1] - a[1])) * 2 or 1
    for i in range(n + 1):
        x = round(a[0] + (b[0] - a[0]) * i / n); y = round(a[1] + (b[1] - a[1]) * i / n)
        for g in range(grosor):
            if not solo_libre or libre(x + g, y): pon(x + g, y, c, p)

# ---------- alas de membrana rota, detrás de todo ----------
for lado in (-1, 1):
    mx = (lambda x: x) if lado < 0 else (lambda x: W - 1 - x)
    muneca = (mx(8), 3)
    raiz = (mx(15), 40)
    membrana = mascara([(mx(15), 40), (mx(8), 3), (mx(0), 6), (mx(0), 44), (mx(3), 40), (mx(5), 45), (mx(8), 39), (mx(11), 43)])
    for (x, y) in membrana:
        if not libre(x, y): continue
        if (x * 7 + y * 3) % 23 == 0 or (lado > 0 and 30 < y < 34 and abs(x - mx(4)) < 2): continue   # agujeros
        t = "base" if (x + y) % 5 else "osc"
        if abs(x - muneca[0]) + abs(y - muneca[1]) < 6: t = "luz"
        pon(x, y, MEMB[t], "ala")
    linea(raiz, muneca, HUESO["base"], "hueso", True, 2)                    # el brazo del ala
    for dedo in ((mx(0), 18), (mx(0), 32), (mx(4), 42)):
        linea(muneca, dedo, HUESO["osc"], "hueso", True)                    # los dedos
    for (dx, dy) in ((0, -1), (1, -2), (-1, -2)): pon(muneca[0] + dx * -lado, muneca[1] + dy, HUESO["luz"], "hueso")   # garra
# ---------- la cabeza del wyvern, de frente, apoyada por delante de su hombro derecho ----------
cabeza = mascara([(42, 25), (50, 22), (58, 25), (60, 31), (60, 38), (57, 44), (56, 49), (53, 53), (47, 53), (44, 49), (43, 44), (40, 38), (40, 30)])
for (x, y) in cabeza:
    nx, ny = (x - 50) / 10, (y - 37) / 15
    a = nx * 0.55 + ny * 0.83
    t = "luz" if a < -0.5 else "base" if a < 0.05 else "med" if a < 0.55 else "osc"
    if (x * 5 + y * 3) % 9 == 0 and t != "luz": t = "osc"                 # escamas
    pon(x, y, PIEL[t], "cabeza")
# cuernos curvos hacia arriba y hacia fuera
for (a, b, c) in [((44, 26), (40, 18), (40, 8)), ((56, 26), (60, 18), (59, 7))]:
    for i in range(21):
        t = i / 20; x = (1 - t) ** 2 * a[0] + 2 * (1 - t) * t * b[0] + t * t * c[0]; y = (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * b[1] + t * t * c[1]
        for g in range(3 if t < 0.35 else 2 if t < 0.7 else 1):
            q = (round(x) + g, round(y))
            if q not in pieza or pieza[q] != "cabeza": pon(q[0], q[1], HUESO["base"] if g == 0 else HUESO["osc"], "cuerno")
# cejas duras y ojos rojos
for (x, y) in [(42, 29), (43, 29), (44, 30), (45, 30), (46, 31), (47, 31), (53, 31), (54, 31), (55, 30), (56, 30), (57, 29), (58, 29)]: pon(x, y, PIEL["neg"], "cabeza")
for (x, y) in [(43, 28), (44, 29), (45, 29), (55, 29), (56, 29), (57, 28)]: pon(x, y, PIEL["luz"], "cabeza")
for (x, y) in [(44, 32), (45, 32), (46, 32), (54, 32), (55, 32), (56, 32)]: pon(x, y, OJO, "ojo")
for (x, y) in [(44, 33), (45, 33), (46, 33), (54, 33), (55, 33), (56, 33)]: pon(x, y, PIEL["osc"], "cabeza")
# hocico: ollares, boca con colmillos y la mandíbula sobre el hombro
for (x, y) in [(47, 45), (48, 45), (52, 45), (53, 45)]: pon(x, y, PIEL["neg"], "cabeza")
for x in range(45, 56): pon(x, 49, PIEL["neg"], "cabeza")
for (x, y) in [(46, 50), (48, 50), (50, 50), (52, 50), (54, 50), (46, 51), (54, 51), (47, 48), (53, 48)]: pon(x, y, HUESO["luz"], "cabeza")   # colmillos
# piel podrida: un trozo de mejilla arrancado deja ver el hueso y la carne
for y in range(35, 43):
    for x in range(55, 60):
        if (x - 57) ** 2 + (y - 38.5) ** 2 <= 8: pon(x, y, HUESO["base"] if (x + y) % 3 else HUESO["luz"], "cabeza")
for (x, y) in [(56, 37), (57, 39), (58, 41), (56, 40), (57, 40), (58, 40)]: pon(x, y, HUESO["osc"] if y < 40 else HUESO["luz"], "cabeza")
for (x, y) in [(54, 35), (54, 36), (54, 37), (54, 38), (55, 41), (55, 42), (56, 43), (57, 43), (58, 34), (59, 35)]: pon(x, y, CARNE, "cabeza")
for (x, y) in [(42, 38), (43, 39), (42, 39), (43, 40)]: pon(x, y, CARNE_O, "cabeza")         # un agujero en el otro lado
for (x, y) in [(46, 26), (47, 27), (48, 26), (51, 25), (52, 26)]: pon(x, y, HUESO["base"], "cabeza")   # cresta de hueso en la frente
# ---------- contornos ----------
for (x, y), p in list(pieza.items()):
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        q = (x + dx, y + dy)
        if not (0 <= q[0] < W and 0 <= q[1] < H): continue
        if px[q[0], q[1]][3] == 0: px[q[0], q[1]] = CONT
        elif p in ("cabeza", "cuerno", "ojo") and q in abom and q not in pieza: px[q[0], q[1]] = CONT   # la cabeza va por delante
        elif p in ("cabeza", "cuerno") and pieza.get(q) in ("ala", "hueso"): px[q[0], q[1]] = CONT
im.save(os.path.join(D, "jinete_alado.png"))
im.resize((W * 6, H * 6), Image.Resampling.NEAREST).save(os.path.join(SP, "osses_wyvern_x6.png"))
print("ojos:", [(x, y) for y in range(H) for x in range(W) if px[x, y][3] and sum(abs(px[x, y][i] - OJO[i]) for i in range(3)) < 40])
