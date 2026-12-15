"""El Ceniciento (héroe de Osses), rediseñado: caballero quemado con corona de púas en llamas, grietas de lava y capucha raída."""
import os, shutil, math
from PIL import Image, ImageDraw
RAIZ = r"C:\Users\mherr\OneDrive\Desktop\dnd\dnd_compendio"
SP = os.path.dirname(os.path.abspath(__file__))
dest = os.path.join(RAIZ, "assets", "fractura", "retratos", "heroes", "ceniciento.png")
copia = os.path.join(SP, "ceniciento_antes.png")
if not os.path.exists(copia): shutil.copy(dest, copia)
W, H = 60, 76
im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); px = im.load()
CONT = (14, 10, 10, 255)
A = {"brillo": (176, 156, 122), "luz": (128, 110, 88), "base": (90, 76, 62), "med": (62, 52, 44), "osc": (38, 30, 26), "neg": (20, 16, 14)}
TELA = {"luz": (104, 78, 56), "base": (78, 58, 42), "osc": (52, 38, 30), "neg": (32, 24, 20)}
CORONA = {"luz": (168, 132, 72), "base": (122, 92, 52), "osc": (78, 58, 34)}
FUEGO = [(255, 240, 150), (255, 196, 70), (240, 110, 30), (168, 48, 20)]   # ninguno se confunde con sus ojos
OJO = (255, 138, 58, 255)
L = (-0.55, -0.83)
pieza = {}
def pon(x, y, c, p):
    if 0 <= x < W and 0 <= y < H: px[x, y] = c + (255,) if len(c) == 3 else c; pieza[(x, y)] = p
def mascara(poli):
    mk = Image.new("L", (W, H), 0); ImageDraw.Draw(mk).polygon(poli, fill=1); m = mk.load()
    return {(x, y) for y in range(H) for x in range(W) if m[x, y]}
def tono(i): return "brillo" if i > 0.8 else "luz" if i > 0.4 else "base" if i > -0.05 else "med" if i > -0.45 else "osc"
def grieta(puntos, ancho=1):
    for (a, b) in zip(puntos, puntos[1:]):
        n = max(abs(b[0] - a[0]), abs(b[1] - a[1])) * 2 or 1
        for i in range(n + 1):
            x = round(a[0] + (b[0] - a[0]) * i / n); y = round(a[1] + (b[1] - a[1]) * i / n)
            if (x, y) in pieza:
                pon(x, y, FUEGO[1] if i % 3 else FUEGO[0], pieza[(x, y)])
                for dx, dy in ((1, 0), (0, 1)):
                    q = (x + dx, y + dy)
                    if q in pieza and px[q[0], q[1]][:3] not in FUEGO[:2]: pon(q[0], q[1], FUEGO[2], pieza[q])

# ---------- jirones de tela que arden: salen de detrás de la capucha y ondean hacia fuera y hacia arriba ----------
TIRAS = [(17, 36, 20, 3.2, 0.0), (17, 40, 30, 3.0, 1.6), (17, 44, 39, 2.8, 3.0), (18, 47, 47, 2.4, 0.8)]   # raíz x, raíz y, altura final, grosor, fase
for (rx, ry, yfin, grosor, fase) in TIRAS:
    pasos = 80
    for i in range(pasos + 1):
        t = i / pasos
        x = rx - rx * t
        y = ry + (yfin - ry) * t + 2.2 * math.sin(t * math.pi * 2.2 + fase)
        g = max(1.0, grosor * (1 - 0.6 * t))
        quema = t > 0.72                                                        # el final de la tira arde
        # el grosor va de través a la tira (perpendicular a su dirección)
        t2 = min(1.0, t + 0.01)
        x2 = rx - rx * t2; y2 = ry + (yfin - ry) * t2 + 2.2 * math.sin(t2 * math.pi * 2.2 + fase)
        dx_, dy_ = x2 - x, y2 - y; n_ = math.hypot(dx_, dy_) or 1; nx_, ny_ = -dy_ / n_, dx_ / n_
        if ny_ > 0: nx_, ny_ = -nx_, -ny_
        for k in range(-int(g), int(g) + 1):
            xx, yy = round(x + nx_ * k * 0.7), round(y + ny_ * k * 0.7)
            if not (0 <= xx < W and 0 <= yy < H): continue
            if quema:
                c = FUEGO[0] if abs(k) == 0 and t > 0.85 else FUEGO[1] if t > 0.8 else FUEGO[2]
                if (xx + yy) % 5 == 0: c = FUEGO[3]
            else:
                c = TELA["luz"] if k < 0 and k == -int(g) else TELA["osc"] if k == int(g) else TELA["base"]
                if (xx * 3 + yy) % 9 == 0: c = TELA["neg"]                       # roturas de la tela
            pon(xx, yy, c, "llama" if quema else "jiron")
    # lenguas de fuego que suben desde la punta quemada
    tx, ty = 0, yfin + 2.2 * math.sin(math.pi * 2.2 + fase)
    for (dx, dy, c) in [(1, -1, FUEGO[1]), (1, -2, FUEGO[0]), (2, -3, FUEGO[1]), (0, -2, FUEGO[2]), (3, -1, FUEGO[2]), (2, -4, FUEGO[0])]:
        pon(round(tx + dx), round(ty + dy), c, "llama")
# chispas sueltas que vuelan
for (x, y) in [(3, 14), (6, 11), (1, 18), (9, 16), (5, 26), (12, 22), (2, 33)]: pon(x, y, FUEGO[1] if (x + y) % 2 else FUEGO[0], "llama")
# ---------- brazos con grietas ----------
for (xa, xb) in ((3, 12), (47, 56)):
    for y in range(58, H):
        for x in range(xa, xb + 1):
            nx = (x - (xa + xb) / 2) / ((xb - xa) / 2 + 0.5)
            t = tono(-nx * L[0] * 1.2 - 0.1)
            if (y - 58) % 5 == 4: t = "osc"
            pon(x, y, A[t], "brazo")
# ---------- peto acanalado ----------
for y in range(44, H):
    m = 15 if y > 50 else 13 + (y - 44) // 3
    for x in range(int(29.5 - m), int(29.5 + m) + 1):
        nx = (x - 29.5) / (m + 0.5)
        t = tono(-(nx * L[0]) * 1.2 + math.sqrt(max(0, 1 - nx * nx)) * 0.25 - 0.15)
        k = (y - 46) % 4
        if k == 0: t = "luz" if t in ("base", "luz", "brillo") else "base"     # canto de cada costilla
        elif k == 3: t = "osc"
        pon(x, y, A[t], "peto")
# ---------- hombreras: la de su izquierda grande, de láminas acanaladas; la otra, menor y cubierta de tela ----------
grande = mascara([(36, 43), (44, 39), (52, 40), (58, 45), (60, 52), (60, 61), (55, 62), (48, 61), (40, 58), (36, 52)])
for (x, y) in grande:
    t = "base"
    if x % 3 == 0: t = "luz" if y < 50 else "base"                             # estrías
    elif x % 3 == 2: t = "osc"
    if y in (47, 52, 57): t = "neg"                                             # juntas de las láminas
    if y in (48, 53, 58) and x % 3 != 2: t = "brillo" if x < 46 else "luz"
    pon(x, y, A[t], "hombrera")
chica = mascara([(23, 44), (14, 43), (6, 46), (2, 52), (2, 60), (8, 61), (15, 59), (21, 55), (24, 49)])
for (x, y) in chica:
    nx, ny = (x - 12) / 11, (y - 52) / 9
    t = tono(-(nx * L[0] + ny * L[1]) * 1.1)
    if (x - y) % 7 == 0: t = "med"
    pon(x, y, A[t], "hombrera")
# ---------- capucha de tela raída alrededor del cuello, cayendo sobre los hombros ----------
capucha = mascara([(17, 30), (21, 27), (38, 27), (42, 30), (44, 40), (40, 47), (33, 50), (26, 50), (19, 47), (15, 40)])
for (x, y) in capucha:
    nx = (x - 29.5) / 14
    t = "luz" if nx < -0.6 else "base" if nx < 0.2 else "osc"
    if x in (22, 27, 33, 38) and y > 36: t = "osc" if t != "osc" else "neg"      # pliegues
    if x in (23, 28, 34) and y > 37 and t != "osc": t = "luz"
    pon(x, y, TELA[t], "capucha")
for x in range(19, 41, 3): pon(x, 50 + (x % 2), TELA["neg"], "capucha")    # el borde deshilachado
# ---------- yelmo cerrado y quemado ----------
for y in range(12, 38):
    m = 9 if y < 33 else 9 - (y - 33) * 0.8
    for x in range(int(round(29.5 - m)), int(round(29.5 + m)) + 1):
        nx = (x - 29.5) / (m + 0.5)
        t = tono(-(nx * L[0]) * 1.25 + math.sqrt(max(0, 1 - nx * nx)) * 0.2 - 0.1 + (0.15 if y < 20 else 0))
        if y in (20, 21): t = "luz" if y == 20 else "osc"                     # el canto de la frente
        if y == 23: t = "neg"                                                   # la ranura de los ojos
        if 25 <= y <= 35 and 23 <= x <= 36 and (x % 2 == 0): t = "neg"         # rejilla vertical, como dientes
        if 25 <= y <= 35 and 23 <= x <= 36 and (x % 2 == 1) and t in ("brillo",): t = "luz"
        pon(x, y, A[t], "yelmo")
for (x, y) in ((25, 23), (34, 23)): pon(x, y, OJO, "ojo")
# ---------- corona de púas irregulares, torcidas hacia fuera, con lenguas de fuego entre ellas ----------
for x in range(19, 41):
    pon(x, 12, CORONA["osc"], "corona"); pon(x, 11, CORONA["luz"] if x % 3 == 0 else CORONA["base"], "corona")
PUAS = [(19, 5, -2), (22, 8, -1), (25, 6, -1), (27, 10, 0), (30, 7, 0), (32, 11, 1), (35, 6, 1), (37, 9, 2), (40, 5, 2)]
for (bx, alto, inclina) in PUAS:
    for k in range(alto):
        y = 10 - k; x = bx + round(inclina * k / alto * 1.5)
        ancho = 3 if k < alto * 0.35 else 2 if k < alto * 0.7 else 1
        for w in range(ancho):
            pon(x + w - ancho // 2, y, CORONA["luz"] if w == 0 else CORONA["osc"] if w == ancho - 1 and ancho > 1 else CORONA["base"], "corona")
def llama(x0, y0, alto):
    for k in range(alto):
        y = y0 - k; w = 1 if k > alto * 0.6 else 2
        for d in range(w):
            c = FUEGO[0] if k < alto * 0.3 else FUEGO[1] if k < alto * 0.7 else FUEGO[2]
            pon(x0 + d + (1 if k % 3 == 2 else 0), y, c, "llama")
for (x, y, a) in [(20, 8, 5), (23, 6, 5), (28, 7, 6), (33, 7, 7), (38, 8, 5), (25, 4, 4), (31, 2, 3), (36, 4, 4)]:
    llama(x, y, a)
# ---------- grietas de lava (pocas, como en las referencias: el pecho y el hombro arden) y brasas ----------
grieta([(17, 46), (20, 50), (19, 54), (23, 58), (22, 62)])
grieta([(20, 50), (24, 51), (27, 55)])
grieta([(41, 42), (45, 44), (49, 43)])
grieta([(52, 55), (55, 58)])
grieta([(7, 64), (9, 68)])
for (x, y) in [(18, 60), (29, 47), (44, 51), (12, 55), (26, 66), (47, 60), (35, 70)]:
    if (x, y) in pieza: pon(x, y, FUEGO[1], pieza[(x, y)])
# ---------- contorno ----------
for (x, y) in [(x, y) for y in range(H) for x in range(W) if px[x, y][3]]:
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        qx, qy = x + dx, y + dy
        if 0 <= qx < W and 0 <= qy < H and px[qx, qy][3] == 0 and pieza.get((x, y)) != "llama": px[qx, qy] = CONT
orden = {"yelmo": 9, "corona": 9, "ojo": 9, "capucha": 8, "hombrera": 7, "peto": 5, "brazo": 4, "jiron": 1, "llama": 0}
for (x, y), p in list(pieza.items()):
    for dx, dy in ((1, 0), (-1, 0), (0, 1)):
        q = (x + dx, y + dy)
        if q in pieza and orden.get(pieza[q], 0) < orden.get(p, 0) and p not in ("llama",) and px[q[0], q[1]][:3] not in FUEGO: px[q[0], q[1]] = CONT
im.save(dest)
im.resize((W * 6, H * 6), Image.Resampling.NEAREST).save(os.path.join(SP, "ceniciento_x6.png"))
print("ojos:", [(x, y) for y in range(H) for x in range(W) if px[x, y][3] and sum(abs(px[x, y][i] - OJO[i]) for i in range(3)) < 40])
