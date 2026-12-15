"""Cuervo de osario (Osses), rehecho a partir de las fotos de cuervos del usuario."""
import os, shutil, math
from PIL import Image, ImageDraw
RAIZ = r"C:\Users\mherr\OneDrive\Desktop\dnd\dnd_compendio"
SP = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(RAIZ, "assets", "fractura", "retratos", "trono-de-ceniza")
copia = os.path.join(SP, "osses_volador_antes.png")
if not os.path.exists(copia): shutil.copy(os.path.join(D, "volador.png"), copia)
W, H = 60, 76
im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); px = im.load()
CONT = (8, 8, 14, 255)
F = {"brillo": (140, 162, 200), "luz": (88, 104, 142), "base": (50, 58, 84), "med": (34, 40, 60), "osc": (22, 24, 38), "neg": (12, 12, 20)}
PICO = {"brillo": (204, 210, 220), "luz": (128, 132, 142), "base": (64, 66, 74), "osc": (36, 36, 42), "neg": (16, 16, 20)}
OJO = (154, 242, 122, 255)
pieza = {}
def pon(x, y, c, p):
    if 0 <= x < W and 0 <= y < H: px[x, y] = c + (255,) if len(c) == 3 else c; pieza[(x, y)] = p
def mascara(poli):
    mk = Image.new("L", (W, H), 0); ImageDraw.Draw(mk).polygon(poli, fill=1); m = mk.load()
    return {(x, y) for y in range(H) for x in range(W) if m[x, y]}

# ---------- cuerpo: alas plegadas con filas de plumas en escama ----------
cuerpo = mascara([(0, 76), (0, 59), (4, 52), (12, 47), (22, 45), (38, 45), (48, 47), (56, 52), (60, 59), (60, 76)])
for (x, y) in cuerpo:
    fila = (y - 46) // 5; fase = (x + fila * 3) % 7
    t = "osc"
    if fase == 0: t = "neg"                                   # el borde de cada pluma
    elif fase in (1, 2) and (y - 46) % 5 <= 1: t = "base" if x < 30 else "med"   # el canto claro de arriba
    if x < 8 and (y - 46) % 5 == 1: t = "luz"
    pon(x, y, F[t], "cuerpo")
# ---------- plumas erizadas del cuello, en puntas de distinto largo ----------
for x in range(15, 46):
    largo = 50 + int(6 * abs(math.sin(x * 1.7))) + (6 if 25 <= x <= 35 else 2 if 20 <= x <= 40 else 0)
    for y in range(36, largo):
        if x in (15, 45) and y > 44: continue
        t = "base" if x % 3 == 0 else "med" if x % 3 == 1 else "osc"
        if y > largo - 3: t = "luz" if x % 3 == 0 else "base"       # las puntas brillan
        pon(x, y, F[t], "cuello")
# ---------- cabeza: coronilla algo plana, ancha a la altura de los ojos ----------
cabeza = mascara([(20, 9), (26, 7), (34, 7), (40, 9), (45, 14), (48, 22), (48, 31), (45, 39), (39, 43), (21, 43), (15, 39), (12, 31), (12, 22), (15, 14)])
for (x, y) in cabeza:
    nx, ny = (x - 30) / 18, (y - 25) / 18
    a = nx * 0.55 + ny * 0.83
    t = "luz" if a < -0.55 else "base" if a < -0.05 else "med" if a < 0.45 else "osc"
    pon(x, y, F[t], "cabeza")
# pasada de brillo azul en la coronilla y en la mejilla izquierda
for (x, y) in [(21, 9), (22, 9), (23, 8), (24, 8), (25, 8), (19, 10), (20, 10), (17, 12), (18, 11), (16, 14), (15, 16), (14, 18), (14, 20), (13, 22)]:
    pon(x, y, F["brillo"], "cabeza")
for (x, y) in [(22, 10), (23, 10), (24, 9), (26, 9), (19, 12), (17, 15), (16, 17), (15, 21), (14, 24), (14, 26)]:
    pon(x, y, F["luz"], "cabeza")
# penachos despeinados: mechones finos que salen de las esquinas de la coronilla
def mechon(a, b, c):
    n = 20
    for i in range(n + 1):
        t = i / n; x = round(a[0] + (b[0] - a[0]) * t + math.sin(t * 3) * 0.6); y = round(a[1] + (b[1] - a[1]) * t)
        if (x, y) not in cabeza: pon(x, y, c, "penacho")
for (a, b) in [((19, 10), (14, 1)), ((20, 9), (17, 0)), ((21, 8), (21, 2)), ((18, 11), (11, 5)), ((22, 8), (24, 3)),
               ((41, 10), (46, 1)), ((40, 9), (43, 0)), ((39, 8), (39, 2)), ((42, 11), (49, 5)), ((38, 8), (36, 3))]:
    mechon(a, b, F["base"])
for (a, b) in [((19, 9), (15, 2)), ((41, 9), (45, 2))]: mechon(a, b, F["luz"])
# plumas de la frente: una V que baja hacia la base del pico (como en la primera foto)
for y in range(17, 31):
    for x in range(22, 39):
        d = abs(x - 30.5)
        if d < 8.5 - (y - 17) * 0.15 and y >= 17 + d * 0.6:
            # espiga: trazos en diagonal que bajan hacia el centro desde cada lado
            k = (x + y) % 3 if x < 30.5 else (y - x) % 3
            t = "osc" if k == 0 else "med"
            if k == 1 and y < 24: t = "base"
            if d < 1: t = "base"
            pon(x, y, F[t], "frente")
# ---------- el pico: largo, ancho en la base, con el brillo fuerte de un lado y la punta ganchuda ----------
FILAS = [(31, 24, 37), (32, 24, 37), (33, 24, 36), (34, 25, 36), (35, 25, 36), (36, 25, 35), (37, 25, 35), (38, 26, 35), (39, 26, 34), (40, 26, 34),
         (41, 26, 34), (42, 27, 34), (43, 27, 33), (44, 27, 33), (45, 28, 33), (46, 28, 32), (47, 28, 32), (48, 29, 32), (49, 29, 31), (50, 29, 31), (51, 30, 31), (52, 30, 30)]
for (y, a, b) in FILAS:
    for x in range(a, b + 1):
        c = PICO["base"]
        if x == a: c = PICO["luz"]
        if x in (a + 1, a + 2) and y < 47: c = PICO["brillo"] if x == a + 1 else PICO["luz"]
        if x == b or x == b - 1: c = PICO["neg"] if x == b else PICO["osc"]
        if x == 31 and y < 46: c = PICO["osc"] if c == PICO["base"] else c          # el caballete
        if y >= 49: c = PICO["osc"] if x == a else PICO["neg"]
        pon(x, y, c, "pico")
for x in range(24, 38): pon(x, 31, PICO["osc"], "pico")                      # donde acaban las cerdas
for x in (25, 27, 34, 36): pon(x, 31, F["med"], "frente")
# ---------- ojos entornados con el ceño de plumas encima ----------
for (x0, lado) in ((15, -1), (41, 1)):
    ceno = [(x0 + i, 24 + ((i if lado < 0 else 4 - i) // 2)) for i in range(5)]   # baja hacia el pico
    for (x, y) in ceno: pon(x, y, F["neg"], "cabeza")
    for (x, y) in ceno: pon(x, y - 1, F["luz"], "cabeza")
    for i in range(5): pon(x0 + i, 26 + (1 if (i == (4 if lado < 0 else 0)) else 0), F["neg"], "cabeza")   # párpado de arriba
    for i in range(1, 4): pon(x0 + i, 27, OJO, "ojo")
    pon(x0 + (3 if lado < 0 else 1), 27, (18, 26, 14), "ojo")                # la pupila mira hacia delante
    for i in range(5): pon(x0 + i, 28, F["base"], "cabeza")                  # párpado de abajo
# ---------- contornos ----------
for (x, y) in [(x, y) for y in range(H) for x in range(W) if px[x, y][3]]:
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        qx, qy = x + dx, y + dy
        if 0 <= qx < W and 0 <= qy < H and px[qx, qy][3] == 0: px[qx, qy] = CONT
for (x, y), p in list(pieza.items()):                                          # el pico se marca sobre las plumas
    if p == "pico":
        for dx, dy in ((1, 0), (-1, 0), (0, 1)):
            q = (x + dx, y + dy)
            if pieza.get(q) in ("cuello", "cabeza"): px[q[0], q[1]] = CONT
im.save(os.path.join(D, "volador.png"))
im.resize((W * 6, H * 6), Image.Resampling.NEAREST).save(os.path.join(SP, "osses_cuervo_x6.png"))
print("ojos:", [(x, y) for y in range(H) for x in range(W) if px[x, y][3] and sum(abs(px[x, y][i] - OJO[i]) for i in range(3)) < 40])
