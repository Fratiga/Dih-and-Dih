import os, shutil, math
from PIL import Image
RAIZ = r"C:\Users\mherr\OneDrive\Desktop\dnd\dnd_compendio"
SP = os.path.dirname(os.path.abspath(__file__))
dest = os.path.join(RAIZ, "assets", "fractura", "retratos", "caballeros-del-reino", "paladin.png")
copia = os.path.join(SP, "paladin_antes_del_oro.png")
if not os.path.exists(copia): shutil.copy(dest, copia)
W, H = 60, 76
im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); px = im.load()
CONTORNO = (20, 15, 20, 255)
OJO = (255, 210, 122, 255)                       # el color de ojos del Escudero
O = {"neg": (46, 30, 8), "osc": (96, 66, 20), "med": (148, 108, 36), "base": (192, 150, 58), "luz": (226, 192, 98), "brillo": (252, 238, 172)}
RAMA, RAMA_L, RAMA_O = (156, 142, 66), (214, 200, 120), (96, 84, 36)
GEMA, GEMA_L, VERDE = (150, 24, 30), (232, 96, 76), (60, 140, 90)
L = (-0.55, -0.83)                               # la luz viene de arriba a la izquierda
def c(k): return O[k] + (255,)
dueno = {}
def pon(x, y, col, pieza):
    if 0 <= x < W and 0 <= y < H: px[x, y] = col if len(col) == 4 else col + (255,); dueno[(x, y)] = pieza
def tono(i):
    return "brillo" if i > 0.78 else "luz" if i > 0.42 else "base" if i > 0.02 else "med" if i > -0.42 else "osc"
def luz_cilindro(nx, ny=0.0):
    nz = math.sqrt(max(0.0, 1 - nx * nx))
    return -(nx * L[0] + ny * L[1]) * 1.25 + nz * 0.2 - 0.12

# ---------- brazos (detrás de las hombreras) ----------
for (xa, xb), lado in (((3, 12), -1), ((47, 56), 1)):
    for y in range(56, H):
        k = y - 56
        a0, a1 = (xa, xb) if k <= 9 else (((xa - 1, xb) if lado < 0 else (xa, xb + 1)) if k <= 13 else ((xa + 1, xb) if lado < 0 else (xa, xb - 1)))
        for x in range(a0, a1 + 1):
            nx = (x - (a0 + a1) / 2) / ((a1 - a0) / 2 + 0.5)
            t = tono(luz_cilindro(nx))
            if k in (3, 7): t = "osc" if t in ("med", "osc") else "med"
            if 10 <= k <= 13: t = "neg" if k in (10, 13) else tono(luz_cilindro(nx) + 0.35)
            pon(x, y, c(t), "brazo")
# ---------- torso: peto ----------
for y in range(43, H):
    m = 14 + min(1, (y - 43) // 6)
    for x in range(int(29.5 - m), int(29.5 + m) + 1):
        nx = (x - 29.5) / (m + 0.5)
        t = tono(luz_cilindro(nx, (y - 58) / 40))
        if abs(x - 29.5) < 1: t = "brillo" if y < 64 else "luz"                     # arista del peto
        if abs(x - 30.5) < 0.6 and y < 66: t = "med"
        pon(x, y, c(t), "torso")
# ribete del peto bajo el gorjal y en los costados
for x in range(16, 44): pon(x, 45, c("neg") if x % 2 else c("osc"), "torso")
# volutas grabadas en cada pectoral
VOL = [".XX.", "X..X", "X.X.", "X...", ".XXX"]
for ox, esp in ((19, False), (37, True)):
    for j, fila in enumerate(VOL):
        for i, ch in enumerate(fila):
            if ch == "X": pon(ox + (3 - i if esp else i), 60 + j, c("osc"), "torso")
# gema en el pecho, con su engaste
for (dx, dy, col) in [(0, -2, c("luz")), (-2, 0, c("osc")), (2, 0, c("osc")), (0, 2, c("osc")), (-1, -1, GEMA), (0, -1, GEMA_L), (1, -1, GEMA), (-1, 0, GEMA), (0, 0, GEMA_L), (1, 0, GEMA), (-1, 1, GEMA), (0, 1, GEMA), (1, 1, VERDE)]:
    pon(29 + dx, 53 + dy, col if len(col) == 4 else col + (255,), "torso")
# cinturón de cadena y faldar de láminas
for x in range(15, 45):
    y = 68 + round(1.4 * math.sin((x - 15) / 29 * math.pi))
    a, b = ("brillo", "neg") if x % 3 == 0 else ("luz", "osc") if x % 3 == 1 else ("med", "neg")
    pon(x, y, c(a), "torso"); pon(x, y + 1, c(b), "torso")
for y in range(72, H):
    for x in range(15, 45):
        if (y - 72) % 2 == 0: pon(x, y, c("neg") if x % 4 else c("osc"), "torso")
# ---------- hombreras: cúpulas con dos láminas y un ribete ----------
for lado in (-1, 1):
    cx, cy, rx, ry = (11.5 if lado < 0 else 47.5), 51, 12.5, 10.5
    for y in range(40, 58):
        for x in range(W):
            nx, ny = (x - cx) / rx, (y - cy) / ry
            d = nx * nx + ny * ny
            if d > 1: continue
            nz = math.sqrt(max(0.0, 1 - d))
            t = tono(-(nx * L[0] + ny * L[1]) * 1.1 + nz * 0.4 - 0.2)
            if 0.80 < d and ny < 0.2: t = "luz" if nx < 0.2 else "med"                 # ribete del borde
            if ny > 0.05 and (0.30 < d < 0.40 or 0.60 < d < 0.70): t = "neg"           # láminas
            if ny > 0.05 and (0.40 <= d < 0.46 or 0.70 <= d < 0.76): t = "luz"         # el canto de cada lámina
            pon(x, y, c(t), "hombrera")
    for x in range(W):
        if dueno.get((x, 57)) == "hombrera": pon(x, 57, c("neg"), "hombrera")
# ---------- gorjal ----------
for y in range(37, 45):
    m = 8 + (y - 37) * 0.45
    for x in range(int(29.5 - m), int(29.5 + m) + 1):
        t = tono(luz_cilindro((x - 29.5) / (m + 0.5)))
        if (y - 37) % 3 == 2: t = "neg"
        pon(x, y, c(t), "gorjal")
# ---------- yelmo alto y estrecho, con el visor calado ----------
for y in range(11, 39):
    if y < 17: m = 2 + (y - 11) * 0.95
    elif y > 34: m = 7 - (y - 34) * 0.5
    else: m = 7.5
    for x in range(int(round(29.5 - m)), int(round(29.5 + m)) + 1):
        nx = (x - 29.5) / (m + 0.5)
        t = tono(luz_cilindro(nx, (y - 20) / 30))
        if abs(x - 29.5) < 1 and y < 21: t = "brillo"
        if 22 <= y <= 34 and 24 <= x <= 35:
            t = "neg" if x % 2 == 0 else tono(luz_cilindro(nx) + 0.1)
            if y in (22, 34): t = "osc"
        if y == 21 and 23 <= x <= 36: t = "luz"
        pon(x, y, c(t), "yelmo")
for x in (26, 32):
    pon(x, 25, OJO, "yelmo"); pon(x, 26, OJO, "yelmo")
# ---------- contornos ----------
for (x, y) in [(x, y) for y in range(H) for x in range(W) if px[x, y][3]]:
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        qx, qy = x + dx, y + dy
        if 0 <= qx < W and 0 <= qy < H and px[qx, qy][3] == 0: px[qx, qy] = CONTORNO
for (x, y), p in list(dueno.items()):
    if p == "hombrera":
        for dx, dy in ((1, 0), (-1, 0), (0, 1)):
            q = (x + dx, y + dy)
            if q in dueno and dueno[q] in ("torso", "brazo") and px[q[0], q[1]][:3] != CONTORNO[:3]: px[q[0], q[1]] = c("neg")
    if p == "yelmo" and dueno.get((x, y + 1)) == "gorjal": px[x, y + 1] = c("neg")
# ---------- cimera de ramas doradas ----------
def linea(a, b, col):
    n = int(max(abs(b[0] - a[0]), abs(b[1] - a[1]))) * 2 + 1
    for i in range(n + 1):
        t = i / n; x = round(a[0] + (b[0] - a[0]) * t); y = round(a[1] + (b[1] - a[1]) * t)
        if 0 <= x < W and 0 <= y < H and dueno.get((x, y)) != "yelmo": px[x, y] = col
def rama(x, y, ang, largo, nivel):
    x2, y2 = x + math.cos(ang) * largo, y - math.sin(ang) * largo
    linea((x, y), (x2, y2), (RAMA_O if nivel == 0 else RAMA if nivel < 3 else RAMA_L) + (255,))
    if nivel < 3 and largo > 1.5:
        for da in (-0.5, 0.45):
            rama(x2, y2, ang + da, largo * 0.68, nivel + 1)
linea((29, 11), (29, 7), RAMA_O + (255,)); linea((30, 11), (30, 7), RAMA_O + (255,))
for ang in (1.05, 1.57, 2.09): rama(29.5, 7.5, ang, 4.2, 1)
rama(29.5, 9, 0.55, 5, 1); rama(29.5, 9, 2.6, 5, 1)
im.save(dest)
im.resize((W * 6, H * 6), Image.Resampling.NEAREST).save(os.path.join(SP, "paladin_oro_x6.png"))
print("ok")
