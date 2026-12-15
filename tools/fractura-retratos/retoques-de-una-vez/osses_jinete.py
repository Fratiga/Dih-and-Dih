"""Jinete de huesos (Osses): el Caminante con la calavera de su caballo esquelético de perfil tapándole un ojo."""
import os, shutil, math
from PIL import Image, ImageDraw
RAIZ = r"C:\Users\mherr\OneDrive\Desktop\dnd\dnd_compendio"
SP = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(RAIZ, "assets", "fractura", "retratos", "trono-de-ceniza")
copia = os.path.join(SP, "osses_jinete_antes.png")
if not os.path.exists(copia): shutil.copy(os.path.join(D, "jinete.png"), copia)
W, H = 60, 76
im = Image.open(os.path.join(D, "guerrero.png")).convert("RGBA"); px = im.load()
CONT = (20, 15, 20, 255)
HUESO = {"brillo": (236, 228, 204), "luz": (214, 204, 178), "base": (184, 172, 144), "med": (142, 130, 104), "osc": (98, 88, 68), "neg": (58, 50, 40)}
OJO = (201, 242, 90, 255)                          # el verde de los ojos del jinete: la cuenca brilla como sus ojos
CADENA, CADENA_L = (78, 74, 70), (128, 122, 112)

# silueta: calavera de caballo de perfil mirando a la izquierda, con las vértebras del cuello hacia el borde derecho
craneo = [(51, 13), (46, 12), (41, 16), (35, 21), (29, 26), (24, 31), (20, 35), (19, 38), (20, 40), (24, 40), (30, 38), (36, 37), (42, 35), (48, 33), (52, 28), (54, 20)]
mandibula = [(20, 41), (24, 41), (30, 39), (36, 38), (42, 36), (48, 34), (51, 37), (51, 42), (48, 46), (43, 47), (36, 45), (28, 44), (22, 43)]
mk = Image.new("L", (W, H), 0); dr = ImageDraw.Draw(mk)
dr.polygon(craneo, fill=255); dr.polygon(mandibula, fill=2)
m = mk.load()
def es(x, y): return 0 <= x < W and 0 <= y < H and m[x, y] > 0
def fuera(x, y): return 0 <= x < W and 0 <= y < H and m[x, y] == 0
# vértebras del cuello: bloques de hueso separados que bajan hacia la esquina de abajo a la derecha
vertebras = []
for i, (cx, cy) in enumerate([(52, 31), (54, 37), (55, 43), (56, 49), (57, 55), (58, 61), (59, 67)]):
    for y in range(cy - 2, cy + 3):
        for x in range(cx - 3, cx + 3):
            if 0 <= x < W and 0 <= y < H: vertebras.append((x, y))
piel = []
for i in range(40):
    t = i / 39; cx = 51 + 8 * t; cy = 32 + 42 * t
    for y in range(int(cy) - 3, int(cy) + 4):
        for x in range(int(cx) - 4, int(cx) + 4):
            if 0 <= x < W and 0 <= y < H and m[x, y] == 0: piel.append((x, y))
for (x, y) in piel: m[x, y] = 4
for (x, y) in vertebras: m[x, y] = 3
for y in range(H):
    for x in range(W):
        v = m[x, y]
        if not v: continue
        t = "base"
        if v == 1 and x + y < 62: t = "luz"
        if fuera(x - 1, y - 1) or fuera(x - 1, y): t = "brillo"
        if fuera(x + 1, y + 1) or fuera(x, y + 1): t = "osc"
        if v == 2: t = "med" if t not in ("osc",) else "osc"
        if v == 3: t = "luz" if (x + y) % 5 == 0 else "med" if (y % 6) in (0, 5) else "base"
        if v == 4: px[x, y] = ((58, 54, 46) if (x + y * 2) % 5 else (40, 36, 32)) + (255,); continue
        px[x, y] = HUESO[t] + (255,)
# separaciones entre vértebras
for cy in (34, 40, 46, 52, 58, 64, 70):
    for x in range(48, 60):
        if 0 <= cy < H and m[x, cy] == 3: px[x, cy] = HUESO["neg"] + (255,)
# la órbita: un hueco grande y oscuro con la brasa verde dentro
for (x, y) in [(44, 18), (45, 18), (46, 18), (43, 19), (44, 19), (45, 19), (46, 19), (47, 19), (43, 20), (44, 20), (45, 20), (46, 20), (47, 20), (44, 21), (45, 21), (46, 21)]:
    px[x, y] = HUESO["neg"] + (255,)
px[45, 19] = OJO; px[44, 20] = OJO; px[45, 20] = OJO
for (x, y) in [(43, 17), (44, 17), (45, 17), (46, 17), (47, 17)]: px[x, y] = HUESO["brillo"] + (255,)
# cresta de la mejilla: del ojo hacia delante
for (x, y) in [(44, 24), (42, 25), (40, 26), (38, 27), (36, 28)]: px[x, y] = HUESO["osc"] + (255,)
for (x, y) in [(44, 25), (42, 26), (40, 27), (38, 28)]: px[x, y] = HUESO["luz"] + (255,)
# fosa nasal larga en la caña de la nariz y el agujero de delante
for (x, y) in [(31, 26), (30, 27), (29, 28), (28, 29)]: px[x, y] = HUESO["osc"] + (255,)
for (x, y) in [(22, 35), (23, 35), (22, 36)]: px[x, y] = HUESO["neg"] + (255,)
# dientes: fila de arriba y fila de abajo, con huecos entre ellos
for x in range(20, 25):                                                     # incisivos
    px[x, 40] = (HUESO["brillo"] if x % 2 else HUESO["neg"]) + (255,)
    px[x, 41] = (HUESO["luz"] if x % 2 == 0 else HUESO["neg"]) + (255,)
for x in range(29, 44, 2):                                                  # muelas a lo largo de la quijada
    y = 38 - (x - 29) // 6
    px[x, y] = HUESO["neg"] + (255,); px[x + 1, y] = HUESO["brillo"] + (255,)
for (x, y) in [(46, 38), (47, 40), (47, 42), (45, 44)]: px[x, y] = HUESO["osc"] + (255,)   # el ángulo de la quijada
# grietas del cráneo
for (x, y) in [(50, 15), (49, 16), (50, 17), (38, 22), (37, 23)]: px[x, y] = HUESO["osc"] + (255,)
# brida de cadena oxidada
def linea(a, b, c1, c2):
    n = max(abs(b[0] - a[0]), abs(b[1] - a[1])) * 2 or 1
    for i in range(n + 1):
        x = round(a[0] + (b[0] - a[0]) * i / n); y = round(a[1] + (b[1] - a[1]) * i / n)
        if es(x, y): px[x, y] = (c1 if (x + y) % 2 else c2) + (255,)
linea((49, 14), (41, 33), CADENA, CADENA_L)
linea((26, 32), (29, 39), CADENA, CADENA_L)
linea((41, 33), (29, 38), CADENA, CADENA_L)
# contorno por dentro del borde (va por delante de la cara del jinete)
for y in range(H):
    for x in range(W):
        if es(x, y) and any(fuera(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))) and px[x, y] != OJO: px[x, y] = CONT
# jirones de crin podrida colgando de la nuca
for (a, b) in [((51, 14), (55, 21)), ((52, 16), (57, 24)), ((53, 19), (58, 28))]:
    n = 10
    for i in range(n + 1):
        x = round(a[0] + (b[0] - a[0]) * i / n); y = round(a[1] + (b[1] - a[1]) * i / n)
        if 0 <= x < W and 0 <= y < H: px[x, y] = (70, 66, 60, 255) if i % 3 else (44, 40, 38, 255)
im.save(os.path.join(D, "jinete.png"))
im.resize((W * 6, H * 6), Image.Resampling.NEAREST).save(os.path.join(SP, "osses_jinete_x6.png"))
print("ojos:", [(x, y) for y in range(H) for x in range(W) if px[x, y][3] and sum(abs(px[x, y][i] - OJO[i]) for i in range(3)) < 40])
