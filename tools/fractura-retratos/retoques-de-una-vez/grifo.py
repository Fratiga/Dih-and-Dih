import os, shutil, math
from PIL import Image, ImageDraw
RAIZ = r"C:\Users\mherr\OneDrive\Desktop\dnd\dnd_compendio"
SP = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(RAIZ, "assets", "fractura", "retratos", "caballeros-del-reino")
copia = os.path.join(SP, "jinete_alado_antes_grifo.png")
if not os.path.exists(copia): shutil.copy(os.path.join(D, "jinete_alado.png"), copia)
W, H = 60, 76
im = Image.open(copia).convert("RGBA"); px = im.load()
CONTORNO = (20, 15, 20, 255)
OJO_CAB = (230, 176, 74)
# 1. Se quitan los abanicos de plumas de antes: todo lo que queda fuera del caballero (yelmo, penacho y cuerpo)
for y in range(H):
    for x in range(W):
        if (y <= 42 and (x <= 16 or x >= 43) and not (y <= 13 and 7 <= x <= 31)) or (43 <= y <= 45 and (x <= 4 or x >= 55)):
            px[x, y] = (0, 0, 0, 0)
caballero = {(x, y) for y in range(H) for x in range(W) if px[x, y][3]}
libre = lambda x, y: 0 <= x < W and 0 <= y < H and (x, y) not in caballero and px[x, y][3] == 0
pieza = {}
def pon(x, y, col, p):
    apoyo = p == "cabeza" and (x, y) in caballero and y >= 42 and x >= 45   # la barbilla del grifo descansa sobre la hombrera
    if libre(x, y) or pieza.get((x, y)) == p or apoyo: px[x, y] = col + (255,); pieza[(x, y)] = p

# 2. El grifo apoya la cabeza en la hombrera del caballero y mira al frente, como él
CAB = {"luz": (238, 222, 178), "base": (214, 190, 140), "med": (170, 144, 98), "osc": (112, 88, 56)}
PICO, PICO_L, PICO_O = (226, 150, 40), (250, 196, 96), (146, 92, 22)
OJO_G = (255, 150, 40)
sobre = lambda x, y: (x, y) in caballero and y >= 42 and x >= 40          # por delante de la hombrera
def pinta(x, y, col, p):
    if 0 <= x < W and 0 <= y < H and (libre(x, y) or sobre(x, y) or pieza.get((x, y)) in ("cabeza", "cuello", "pico")):
        px[x, y] = col + (255,); pieza[(x, y)] = p
# un poco de cuello por detrás, hacia el borde derecho
for y in range(32, 46):
    for x in range(55, 60):
        if (x - 59) ** 2 / 20 + (y - 39) ** 2 / 60 <= 1:
            pinta(x, y, CAB["med"] if (x + y) % 3 else CAB["osc"], "cuello")
# cabeza de frente, redonda, con la barbilla sobre el metal
cx, cy, rx, ry = 50.0, 36.5, 7.2, 7.6
for y in range(H):
    for x in range(W):
        nx, ny = (x - cx) / rx, (y - cy) / ry
        if nx * nx + ny * ny <= 1:
            a = nx * 0.55 + ny * 0.8
            t = "luz" if a < -0.45 else "base" if a < 0.3 else "med" if a < 0.75 else "osc"
            if abs(nx) > 0.55 and ny > 0 and (x + y) % 3 == 0: t = "med"          # plumas de las mejillas
            pinta(x, y, CAB[t], "cabeza")
# penachos sobre la cabeza, como orejas
for (a, b) in [((45, 31), (43, 26)), ((46, 30), (45, 25)), ((55, 31), (57, 26)), ((54, 30), (55, 25))]:
    for i in range(7):
        x = round(a[0] + (b[0] - a[0]) * i / 6); y = round(a[1] + (b[1] - a[1]) * i / 6); pinta(x, y, CAB["med"], "cabeza")
# cejas duras, y los dos ojos ámbar mirando al frente
for (x, y) in [(44, 32), (45, 32), (46, 33), (47, 33), (53, 33), (54, 33), (55, 32), (56, 32)]: pinta(x, y, CAB["osc"], "cabeza")
for (ox, oy) in ((45, 34), (54, 34)):
    for (dx, dy) in ((0, 0), (1, 0), (0, 1), (1, 1)): pinta(ox + dx, oy + dy, OJO_G, "cabeza")
    pinta(ox + (1 if ox < 50 else 0), oy + 1, (20, 12, 8), "cabeza")
# pico de frente: ancho arriba, se estrecha y el gancho baja hasta apoyarse en la hombrera
pico = [(47, 35), (53, 35), (53, 38), (52, 41), (51, 44), (50, 45), (49, 44), (48, 41), (47, 38)]
mk = Image.new("L", (W, H), 0); ImageDraw.Draw(mk).polygon(pico, fill=255); mp = mk.load()
for y in range(H):
    for x in range(W):
        if mp[x, y]:
            col = PICO_O if y >= 43 else PICO_L if x <= 49 and y <= 40 else PICO if x <= 51 else PICO_O
            pinta(x, y, col, "pico")
for (x, y) in [(48, 39), (49, 40), (51, 40), (52, 39)]:                   # comisuras
    if pieza.get((x, y)) == "pico": px[x, y] = PICO_O + (255,)

# 3. Alas abiertas detrás, enmarcando el retrato hacia las esquinas de arriba
ALA = {"luz": (210, 160, 100), "base": (172, 118, 60), "med": (132, 86, 40), "osc": (88, 56, 26), "punta": (60, 40, 22)}
def ala(lado):
    """ala alzada: borde de ataque del hombro a la esquina de arriba, cobertoras claras y primarias colgando hacia fuera"""
    pts = [(16, 44), (15, 36), (13, 27), (9, 17), (4, 9), (0, 5), (0, 47), (3, 48), (6, 46), (9, 48), (12, 46), (15, 48)]
    if lado > 0: pts = [(W - 1 - x, y) for (x, y) in pts]
    mk = Image.new("L", (W, H), 0); ImageDraw.Draw(mk).polygon(pts, fill=255); m = mk.load()
    hx, hy = (16, 44) if lado < 0 else (W - 17, 44)
    tx, ty = (0, 5) if lado < 0 else (W - 1, 5)
    L = math.hypot(tx - hx, ty - hy)
    for y in range(H):
        for x in range(W):
            if not m[x, y] or not libre(x, y) or pieza.get((x, y)) in ("cabeza", "pico", "cuello"): continue
            d = abs((tx - hx) * (hy - y) - (hx - x) * (ty - hy)) / L
            if d < 3: t = "luz"
            elif d < 7: t = "luz" if (x + y) % 3 == 0 else "base"
            elif d < 11: t = "base"
            else: t = "med"
            if y >= 44: t = "punta"
            px[x, y] = ALA[t] + (255,); pieza[(x, y)] = "ala"
    for k in range(1, 8):
        f = k / 8; sx, sy = hx + (tx - hx) * f, hy + (ty - hy) * f
        dx, dy = (-0.5 if lado < 0 else 0.5), 0.86
        for i in range(2, 60):
            x, y = round(sx + dx * i * 0.5), round(sy + dy * i * 0.5)
            if not (0 <= x < W and 0 <= y < H) or pieza.get((x, y)) != "ala":
                if i > 8: break
                continue
            if math.hypot(x - sx, y - sy) > 3.5: px[x, y] = ALA["osc"] + (255,)
for lado in (-1, 1): ala(lado)

# 4. Contornos: alrededor de todo lo nuevo y una línea oscura donde la cabeza tapa el ala
nuevos = list(pieza.items())
for (x, y), p in nuevos:
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        qx, qy = x + dx, y + dy
        if 0 <= qx < W and 0 <= qy < H and px[qx, qy][3] == 0: px[qx, qy] = CONTORNO
        if p in ("cabeza", "pico", "cuello") and pieza.get((qx, qy)) == "ala": px[qx, qy] = CONTORNO
# el pico va por delante de la hombrera: su borde se marca sobre el metal
for (x, y), p in list(pieza.items()):
    if p in ("pico", "cabeza", "cuello"):
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + dx, y + dy)
            if q in caballero and q not in pieza and 0 <= q[0] < W and 0 <= q[1] < H: px[q[0], q[1]] = CONTORNO
# el caballero conserva su contorno contra lo de detrás
for (x, y) in caballero:
    for dx, dy in ((1, 0), (-1, 0), (0, -1)):
        q = (x + dx, y + dy)
        if q in pieza and px[x, y][:3] != CONTORNO[:3] and (x, y) not in pieza:
            pass
# comprobación: nada nuevo puede parecer un ojo del caballero
for (x, y), p in pieza.items():
    c = px[x, y]
    if sum(abs(c[i] - OJO_CAB[i]) for i in range(3)) < 48: px[x, y] = tuple(max(0, v - 50) for v in c[:3]) + (255,)
im.save(os.path.join(D, "jinete_alado.png"))
im.resize((W * 6, H * 6), Image.Resampling.NEAREST).save(os.path.join(SP, "grifo_x6.png"))
print("ok")
