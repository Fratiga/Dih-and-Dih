"""Adam: la pose del retoque del usuario (images/19.png) con las piezas de la ilustración de referencia."""
import os, math
from PIL import Image
SP = os.path.dirname(os.path.abspath(__file__))
RAIZ = r"C:\Users\mherr\OneDrive\Desktop\dnd\dnd_compendio"
im = Image.open(os.path.join(SP, "..", "images", "19.png")).convert("RGBA"); px = im.load(); W, H = im.size
TINTA = (16, 18, 24, 255)
P = {"brillo": (255, 255, 255), "luz": (208, 214, 224), "base": (172, 180, 190), "med": (130, 138, 150), "osc": (84, 92, 104), "neg": (44, 48, 58)}
V = {"brillo": (140, 222, 204), "luz": (64, 176, 152), "base": (34, 128, 110), "med": (22, 92, 80), "osc": (14, 60, 52), "neg": (8, 36, 32)}
CUERO, CUERO_L, CUERO_O = (88, 52, 30), (120, 76, 42), (48, 28, 16)
ORO, ORO_L, ORO_O = (214, 172, 66), (248, 218, 124), (138, 100, 28)
def pon(x, y, c):
    if 0 <= x < W and 0 <= y < H: px[x, y] = c if len(c) == 4 else c + (255,)
def es(x, y): return 0 <= x < W and 0 <= y < H and px[x, y][3] > 0

# ---------- hombreras: pestaña verde junto al cuello, forro verde bajo cada lámina y rizo verde en el borde ----------
for lado in (-1, 1):
    # pestaña levantada junto al cuello (como el reborde verde de la ilustración)
    base_x = 17 if lado < 0 else 42
    for k, y in enumerate(range(38, 46)):
        for d in range(3):
            x = base_x + (d - 1) * 1 + (0 if lado < 0 else 0) - lado * (k // 3)
            col = V["luz"] if d == (0 if lado < 0 else 2) else V["base"] if d == 1 else V["med"]
            pon(x, y, col)
        pon(base_x + (-2 if lado < 0 else 2) - lado * (k // 3), y, TINTA)
    pon(base_x - lado * 0, 37, TINTA); pon(base_x - 1, 37, TINTA); pon(base_x + 1, 37, TINTA)
    # junta de la lámina con forro verde asomando (fila 50-51)
    x0, x1 = (1, 22) if lado < 0 else (37, 58)
    for x in range(x0, x1 + 1):
        if es(x, 50) and px[x, 50][:3] != TINTA[:3]:
            pon(x, 50, TINTA); pon(x, 51, V["base"] if (x + lado) % 3 else V["luz"])
    # rizo verde en el borde de delante de la hombrera
    cx = 11 if lado < 0 else 48
    rizo = [(0, 0), (1, -1), (2, -1), (3, 0), (3, 1), (2, 2), (1, 2), (1, 1)]
    for (dx, dy) in rizo: pon(cx + dx * -lado, 53 + dy, V["luz"])
    pon(cx + 2 * -lado, 54, V["brillo"]); pon(cx + 4 * -lado, 54, V["base"]); pon(cx + 5 * -lado, 53, V["base"])

# ---------- pecho: dos hojas de acebo con su nervio y la gema en el cuello ----------
for y in range(46, 58):
    for x in range(24, 36):
        if px[x, y][:3] not in (TINTA[:3],) and (px[x, y][1] > px[x, y][0] + 30): pon(x, y, P["luz"] if x < 30 else P["base"])
HOJA = ["..##..", ".#vv#.", "#vlvv#", "#vlvv#", ".#lv#.", "..#..."]
for ox, oy in ((25, 51), (30, 50)):
    for j, fila in enumerate(HOJA):
        for i, ch in enumerate(fila):
            if ch == "#": pon(ox + i, oy + j, TINTA)
            elif ch == "v": pon(ox + i, oy + j, V["base"])
            elif ch == "l": pon(ox + i, oy + j, V["brillo"])
for (x, y, c) in [(29, 46, TINTA), (30, 46, TINTA), (28, 47, TINTA), (31, 47, TINTA), (29, 47, V["brillo"]), (30, 47, V["luz"]), (29, 48, V["base"]), (30, 48, V["med"]), (29, 49, TINTA), (30, 49, TINTA)]:
    pon(x, y, c)

# ---------- correa: tachuelas doradas en forma de hoja ----------
for y in range(56, 75):
    for x in range(10, 40):
        r, g, b, a = px[x, y]
        if a and r > 150 and r > g + 20 and r > b + 40: pon(x, y, CUERO)        # quita las motas naranjas
for (sx, sy) in ((34, 59), (28, 63), (21, 67)):
    for (dx, dy, c) in [(0, 0, ORO_L), (1, 0, ORO), (2, 0, ORO_O), (1, -1, ORO_L), (1, 1, ORO_O), (-1, 0, ORO_O)]:
        pon(sx + dx, sy + dy, c)
# ---------- cinturón: hebilla redonda dorada ----------
for (x, y, c) in [(28, 70, ORO_O), (29, 70, ORO_L), (30, 70, ORO_L), (31, 70, ORO_O), (27, 71, ORO_L), (32, 71, ORO), (27, 72, ORO), (32, 72, ORO_O),
                  (28, 73, ORO_O), (29, 73, ORO), (30, 73, ORO), (31, 73, ORO_O), (28, 71, CUERO_O), (29, 71, CUERO_O), (30, 71, CUERO_O), (31, 71, CUERO_O),
                  (28, 72, CUERO_O), (29, 72, ORO_L), (30, 72, CUERO_O), (31, 72, CUERO_O)]:
    pon(x, y, c)
# la punta del cinto que cuelga
for y in range(74, 76):
    for x in (34, 35, 36): pon(x, y, CUERO if x < 36 else CUERO_O)

# ---------- capa verde con ribete dorado: cae desde debajo de su hombrera izquierda y se abre hacia abajo ----------
capa = set()
for y in range(58, 76):
    a = 53 - (y - 58) * 0.35
    for x in range(int(round(a)), 60): capa.add((x, y))
for (x, y) in capa:
    k = "osc" if (x * 2 + y) % 9 else "neg"
    if x - min(xx for (xx, yy) in capa if yy == y) <= 1: k = "med"
    pon(x, y, V[k])
for y in range(58, 76):                                                        # pliegue
    x = 56 + (1 if (y // 4) % 2 else 0)
    if (x, y) in capa: pon(x, y, V["neg"])
for (x, y) in capa:                                                            # ribete dorado en el borde y contorno
    izq = (x - 1, y) not in capa
    if izq: pon(x, y, TINTA)
    elif (x - 2, y) not in capa: pon(x, y, ORO if y % 2 else ORO_O)
for x in range(51, 60): pon(x, 58, TINTA)
# ---------- brazal izquierdo: rizo verde en el antebrazo ----------
for (dx, dy) in [(0, 0), (1, -1), (2, 0), (2, 1), (1, 2)]: pon(5 + dx, 62 + dy, V["luz"])

# ---------- ojos: solo los dos del visor con su color ----------
OJO = (223, 246, 234)
for y in range(H):
    for x in range(W):
        c = px[x, y]
        if c[3] and sum(abs(c[i] - OJO[i]) for i in range(3)) < 60: pon(x, y, P["brillo"] if sum(c[:3]) >= 690 else P["luz"])
for (x, y) in ((24, 24), (35, 24)): pon(x, y, OJO)
dest = os.path.join(RAIZ, "assets", "fractura", "retratos", "heroes", "adam.png")
im.save(dest)
im.resize((W * 6, H * 6), Image.Resampling.NEAREST).save(os.path.join(SP, "adam_pose_x6.png"))
print("ojos:", [(x, y) for y in range(H) for x in range(W) if px[x, y][3] and sum(abs(px[x, y][i] - OJO[i]) for i in range(3)) < 40])
