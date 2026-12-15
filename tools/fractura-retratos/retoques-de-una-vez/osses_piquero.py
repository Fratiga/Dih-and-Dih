"""Lancero sin carne (Osses): una calavera clavada en la pica, bajo la hoja, con un trapo atado."""
import os, shutil
from PIL import Image
RAIZ = r"C:\Users\mherr\OneDrive\Desktop\dnd\dnd_compendio"
SP = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(RAIZ, "assets", "fractura", "retratos", "trono-de-ceniza")
copia = os.path.join(SP, "osses_piquero_antes.png")
if not os.path.exists(copia): shutil.copy(os.path.join(D, "piquero.png"), copia)
W, H = 60, 76
im = Image.open(copia).convert("RGBA"); px = im.load()
antes = {(x, y) for y in range(76) for x in range(60) if px[x, y][3]}
C = {"#": (20, 15, 20), "l": (232, 222, 196), "b": (196, 184, 156), "o": (138, 126, 100), "n": (34, 28, 26), "w": (240, 234, 214), "k": (60, 50, 44)}
CALAVERA = ["..#####..",
            ".#lllbb#.",
            "#llbbbbo#",
            "#lnnbnno#",
            "#lnnbnno#",
            ".#bbnbbo#",
            ".#wkwkw#.",
            "..#####.."]
ox, oy = 48, 16
for j, fila in enumerate(CALAVERA):
    for i, ch in enumerate(fila):
        if ch != ".": px[ox + i, oy + j] = C[ch] + (255,)
for (x, y) in [(50, 17), (51, 18)]: px[x, y] = C["o"] + (255,)            # grieta
# trapo atado al asta, bajo la calavera, con jirones que cuelgan
TRAPO, TRAPO_O = (112, 40, 36), (74, 26, 24)
for (x, y) in [(49, 24), (50, 24), (51, 24), (48, 25), (49, 25), (50, 25)]: px[x, y] = TRAPO + (255,)
for (x0, largo) in ((47, 7), (48, 5), (49, 8), (50, 4)):
    for k in range(largo):
        x = x0 - k // 3; y = 26 + k
        if 0 <= x < W and 0 <= y < H: px[x, y] = (TRAPO if k % 2 else TRAPO_O) + (255,)
# contorno a lo que haya quedado al aire
for (x, y) in [(x, y) for y in range(H) for x in range(W) if px[x, y][3] and (x, y) not in antes]:
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        qx, qy = x + dx, y + dy
        if 0 <= qx < W and 0 <= qy < H and px[qx, qy][3] == 0: px[qx, qy] = C["#"] + (255,)
im.save(os.path.join(D, "piquero.png"))
im.resize((W * 6, H * 6), Image.Resampling.NEAREST).save(os.path.join(SP, "osses_piquero_x6.png"))
print("ok")
