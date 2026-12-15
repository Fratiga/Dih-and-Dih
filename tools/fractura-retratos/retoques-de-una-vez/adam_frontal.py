"""Adam de frente (la pose de su retrato), con la armadura de la imagen de referencia del usuario."""
import os, math
from PIL import Image
RAIZ = r"C:\Users\mherr\OneDrive\Desktop\dnd\dnd_compendio"
SP = os.path.dirname(os.path.abspath(__file__))
dest = os.path.join(RAIZ, "assets", "fractura", "retratos", "heroes", "adam.png")
W, H = 60, 76
im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); px = im.load()
TINTA = (16, 18, 24, 255)
OJO = (223, 246, 234, 255)
# plata fría (ninguna se parece al color de los ojos de Adam, que es casi blanco)
P = {"brillo": (255, 255, 255), "luz": (208, 214, 224), "base": (172, 180, 190), "med": (130, 138, 150), "osc": (84, 92, 104), "neg": (44, 48, 58)}
V = {"brillo": (140, 222, 204), "luz": (64, 176, 152), "base": (34, 128, 110), "med": (22, 92, 80), "osc": (14, 60, 52), "neg": (8, 36, 32)}
CUERO, CUERO_L, CUERO_O = (96, 58, 32), (128, 82, 46), (52, 30, 16)
ORO, ORO_L, ORO_O = (214, 172, 66), (246, 214, 120), (140, 104, 30)
L = (-0.55, -0.83)
dueno = {}
def pon(x, y, col, pieza):
    if 0 <= x < W and 0 <= y < H: px[x, y] = (col + (255,)) if len(col) == 3 else col; dueno[(x, y)] = pieza
def tono(i): return "brillo" if i > 0.85 else "luz" if i > 0.45 else "base" if i > 0.0 else "med" if i > -0.45 else "osc"
def cil(nx, ny=0.0): return -(nx * L[0] + ny * L[1]) * 1.25 + math.sqrt(max(0.0, 1 - nx * nx)) * 0.2 - 0.12

# ---------- coleta verde: sale de lo alto del yelmo, sube tupida y cae ondulada por la derecha ----------
def bez(p0, p1, p2, p3, t):
    u = 1 - t
    return (u ** 3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t ** 3 * p3[0], u ** 3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t ** 3 * p3[1])
def mechon(p0, p1, p2, p3, w0, wm, w1, sombra=0.0):
    for i in range(240):
        t = i / 239; x, y = bez(p0, p1, p2, p3, t)
        w = w0 + (wm - w0) * math.sin(min(t / 0.45, 1) * math.pi / 2) if t < 0.45 else wm + (w1 - wm) * (t - 0.45) / 0.55
        for yy in range(int(y - w) - 1, int(y + w) + 2):
            for xx in range(int(x - w) - 1, int(x + w) + 2):
                d = math.hypot(xx - x, yy - y)
                if d <= w:
                    f = (xx - x) / max(1, w) * 0.7 + (yy - y) / max(1, w) * 0.3 + sombra
                    k = "brillo" if f < -0.7 else "luz" if f < -0.25 else "base" if f < 0.3 else "med" if f < 0.7 else "osc"
                    if dueno.get((xx, yy)) == "coleta" and k in ("brillo", "luz") and px[xx, yy][:3] in (V["med"], V["osc"]): continue
                    pon(xx, yy, V[k], "coleta")
mechon((30, 11), (31, 1), (45, 0), (49, 12), 2.5, 5.5, 5.5)
mechon((47, 10), (53, 18), (51, 30), (53, 44), 5.5, 5.0, 1.5, 0.15)
mechon((44, 6), (50, 12), (46, 26), (47, 38), 3.0, 3.2, 1.2, 0.35)
mechon((36, 3), (42, -1), (50, 2), (55, 9), 2.0, 2.6, 1.0, -0.1)
# separación de mechones
for (a, b) in [((40, 5), (48, 16)), ((49, 18), (50, 34)), ((52, 22), (53, 38)), ((37, 3), (44, 4))]:
    for i in range(30):
        x = round(a[0] + (b[0] - a[0]) * i / 29 + math.sin(i / 4) * 0.7); y = round(a[1] + (b[1] - a[1]) * i / 29)
        if dueno.get((x, y)) == "coleta": px[x, y] = V["osc"] + (255,)
# ---------- capa verde sobre su hombro izquierdo (a la derecha), cae por detrás del brazo ----------
for y in range(50, H):
    for x in range(52, W):
        k = "osc" if (x + y) % 5 else "med"
        if x == 52 + (y // 6) % 2: k = "neg"
        pon(x, y, V[k], "capa")
# ---------- brazos de placas con ribetes verdes ----------
for (xa, xb), lado in (((2, 11), -1), ((47, 56), 1)):
    for y in range(57, H):
        k = y - 57
        a0, a1 = (xa, xb) if k <= 8 else (((xa - 1, xb) if lado < 0 else (xa, xb + 1)) if k <= 13 else ((xa + 1, xb) if lado < 0 else (xa, xb - 1)))
        for x in range(a0, a1 + 1):
            nx = (x - (a0 + a1) / 2) / ((a1 - a0) / 2 + 0.5)
            t = P[tono(cil(nx))]
            if k in (3, 6): t = P["osc"]
            if 9 <= k <= 13: t = V["luz"] if k in (9, 13) else P[tono(cil(nx) + 0.35)]   # codera con ribete verde
            if k >= 16 and x in (a0, a0 + 1): t = V["base"]                        # filo verde del brazal
            pon(x, y, t, "brazo")
# ---------- ropa verde oscura bajo la armadura, a los lados del peto ----------
for y in range(44, H):
    for x in range(14, 46):
        pon(x, y, V["neg"] if (x * 3 + y) % 6 == 0 else V["osc"], "tela")
# ---------- peto plateado, con arista, hoja de acebo y colgante ----------
for y in range(44, 71):
    m = 11.5 - max(0, y - 62) * 0.35
    for x in range(int(29.5 - m), int(29.5 + m) + 1):
        nx = (x - 29.5) / (m + 0.5)
        t = tono(cil(nx, (y - 56) / 30))
        if abs(x - 29.5) < 1 and 48 < y < 66: t = "brillo"
        pon(x, y, P[t], "peto")
# hoja de acebo (a la izquierda del pecho, como en la referencia)
ACEBO = [(27, 52), (28, 51), (29, 52), (30, 51), (31, 52), (32, 51), (33, 52), (26, 53), (27, 53), (28, 53), (29, 53), (30, 53), (31, 53), (32, 53), (33, 53), (34, 53),
         (27, 54), (28, 54), (29, 54), (30, 54), (31, 54), (32, 54), (33, 54), (26, 55), (27, 55), (28, 55), (29, 55), (30, 55), (31, 55), (32, 55), (33, 55), (34, 55),
         (28, 56), (29, 56), (30, 56), (31, 56), (32, 56), (30, 57)]
for (x, y) in ACEBO: pon(x, y, V["luz"] if x <= 29 else V["base"] if x <= 32 else V["med"], "peto")
for y in range(52, 57): pon(30, y, V["brillo"], "peto")
# colgante: cadenita y gema verde
for (x, y) in [(26, 45), (27, 46), (28, 47), (33, 45), (32, 46), (31, 47)]: pon(x, y, P["med"], "peto")
for (x, y, k) in [(29, 47, "luz"), (30, 47, "base"), (29, 48, "base"), (30, 48, "osc"), (29, 49, "med"), (30, 49, "med")]: pon(x, y, V[k], "peto")
pon(29, 47, V["brillo"], "peto")
# ---------- correa de cuero cruzada (de su hombro izquierdo a la cadera derecha) con tachuelas doradas ----------
A, B = (46, 54), (15, 70)
n = 80
for i in range(n + 1):
    t = i / n; x = A[0] + (B[0] - A[0]) * t; y = A[1] + (B[1] - A[1]) * t
    for d, col in ((-1, CUERO_L), (0, CUERO), (1, CUERO), (2, CUERO_O)):
        pon(round(x), round(y + d), col, "correa")
for t in (0.12, 0.34, 0.56, 0.78):
    x = round(A[0] + (B[0] - A[0]) * t); y = round(A[1] + (B[1] - A[1]) * t)
    pon(x, y, ORO_L, "correa"); pon(x + 1, y, ORO, "correa"); pon(x, y + 1, ORO, "correa"); pon(x + 1, y + 1, ORO_O, "correa")
# cinturón con hebilla
for y in (71, 72, 73):
    for x in range(14, 46): pon(x, y, CUERO_L if y == 71 else CUERO if y == 72 else CUERO_O, "cinto")
for (x, y, c) in [(28, 71, ORO_L), (29, 71, ORO_L), (30, 71, ORO), (31, 71, ORO), (28, 72, ORO), (31, 72, ORO), (28, 73, ORO_O), (29, 73, ORO_O), (30, 73, ORO_O), (31, 73, ORO_O)]:
    pon(x, y, c, "cinto")
pon(29, 72, CUERO_O, "cinto"); pon(30, 72, CUERO_O, "cinto")
for y in (74, 75):
    for x in range(16, 44): pon(x, y, V["osc"] if (x // 3) % 2 else V["med"], "tela")   # faldón verde
# ---------- hombreras de láminas con ribete verde y filigrana ----------
for lado in (-1, 1):
    cx, cy, rx, ry = (11.5 if lado < 0 else 47.5), 51, 12.8, 10.5
    for y in range(40, 59):
        for x in range(W):
            nx, ny = (x - cx) / rx, (y - cy) / ry
            d = nx * nx + ny * ny
            if d > 1 or y > cy + 7: continue
            t = P[tono(-(nx * L[0] + ny * L[1]) * 1.1 + math.sqrt(max(0.0, 1 - d)) * 0.4 - 0.2)]
            if ny > 0.05 and 0.42 < d < 0.52: t = P["neg"]                        # junta de la lámina
            if ny > 0.05 and 0.52 <= d < 0.6: t = P["luz"]
            if y >= cy + 5: t = V["luz"] if y == cy + 5 else V["base"]          # ribete verde del borde
            pon(x, y, t, "hombrera")
    # filigrana verde en la cúpula
    for (dx, dy) in [(-3, -4), (-2, -5), (-1, -5), (0, -4), (0, -3), (-1, -2)]:
        pon(round(cx + dx * -lado), round(cy + dy), V["base"], "hombrera")
# ---------- gorjal ----------
for y in range(37, 45):
    m = 8 + (y - 37) * 0.45
    for x in range(int(29.5 - m), int(29.5 + m) + 1):
        t = P[tono(cil((x - 29.5) / (m + 0.5)))]
        if (y - 37) % 3 == 2: t = P["neg"]
        pon(x, y, t, "gorjal")
# ---------- yelmo cerrado y anguloso, con arista y ranura del visor ----------
for y in range(10, 39):
    if y < 15: m = 3 + (y - 10) * 1.0
    elif y < 30: m = 8
    else: m = 8 - (y - 30) * 0.55
    for x in range(int(round(29.5 - m)), int(round(29.5 + m)) + 1):
        nx = (x - 29.5) / (m + 0.5)
        t = tono(cil(nx, (y - 22) / 30) + (0.15 if y < 24 else 0))
        if abs(x - 29.5) < 1: t = "brillo" if y < 30 else "luz"                 # arista central
        if y >= 28 and abs(x - 29.5) >= 1:                                      # la mandíbula del yelmo, en facetas
            t = "med" if x < 29.5 else "osc"
            if abs(x - 29.5) < 3: t = "base" if x < 29.5 else "med"
        if y == 27: t = "neg"                                                   # canto bajo el visor
        pon(x, y, P[t], "yelmo")
# ranura del visor, en V hacia la arista
for x in range(22, 38):
    y = 24 + (1 if abs(x - 29.5) < 4 else 0)
    pon(x, y, TINTA, "yelmo"); pon(x, y - 1, P["osc"], "yelmo")
for (x, y) in [(26, 24), (33, 24)]: pon(x, y, OJO, "yelmo")
# respiraderos
for (x, y) in [(25, 31), (25, 33), (34, 31), (34, 33)]: pon(x, y, TINTA, "yelmo")
# ---------- tinta: contorno de fuera y líneas entre piezas, como en la ilustración ----------
for (x, y) in [(x, y) for y in range(H) for x in range(W) if px[x, y][3]]:
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        qx, qy = x + dx, y + dy
        if 0 <= qx < W and 0 <= qy < H and px[qx, qy][3] == 0: px[qx, qy] = TINTA
delante = {"yelmo": 9, "gorjal": 8, "hombrera": 7, "correa": 6, "cinto": 6, "peto": 5, "brazo": 4, "tela": 3, "capa": 2, "coleta": 1}
for (x, y), p in list(dueno.items()):
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        q = (x + dx, y + dy)
        if q in dueno and dueno[q] != p and delante[dueno[q]] < delante[p] and p not in ("correa",) and px[q[0], q[1]] != OJO:
            if not (p == "peto" and dueno[q] == "tela") or True: px[q[0], q[1]] = TINTA
im.save(dest)
im.resize((W * 6, H * 6), Image.Resampling.NEAREST).save(os.path.join(SP, "adam_frontal_x6.png"))
pts = [(x, y) for y in range(H) for x in range(W) if px[x, y][3] and sum(abs(px[x, y][i] - OJO[i]) for i in range(3)) < 40]
print("píxeles de ojo:", pts)
