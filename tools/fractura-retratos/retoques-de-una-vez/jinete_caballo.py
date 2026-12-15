import os, shutil, math
from PIL import Image, ImageDraw
RAIZ = r"C:\Users\mherr\OneDrive\Desktop\dnd\dnd_compendio"
SP = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(RAIZ, "assets", "fractura", "retratos", "caballeros-del-reino")
copia = os.path.join(SP, "jinete_antes.png")
if not os.path.exists(copia): shutil.copy(os.path.join(D, "jinete.png"), copia)
W, H = 60, 76
im = Image.open(os.path.join(D, "guerrero.png")).convert("RGBA"); px = im.load()
CONTORNO = (20, 15, 20, 255)
P = {"brillo": (176, 128, 80), "luz": (148, 102, 60), "base": (120, 80, 46), "med": (94, 62, 36), "osc": (66, 42, 24)}
HOCICO, HOCICO_O = (84, 62, 48), (56, 40, 32)
CRIN, CRIN_L = (30, 22, 20), (64, 48, 38)
CUERO, CUERO_L, ANILLA = (46, 28, 16), (86, 56, 32), (206, 192, 156)

silueta = [(46, 20), (40, 23), (33, 27), (26, 34), (22, 39), (19, 43), (17, 45), (16, 48), (17, 51), (19, 53), (21, 53),
           (20, 55), (23, 57), (26, 56), (30, 54), (34, 53), (38, 51), (43, 50), (46, 48), (47, 51), (49, 56), (51, 63), (53, 76),
           (60, 76), (60, 38), (58, 33), (55, 27), (51, 22)]
mask = Image.new("L", (W, H), 0); dr = ImageDraw.Draw(mask)
dr.polygon(silueta, fill=255)
dr.ellipse((33, 37, 47, 51), fill=255)                    # la quijada, redonda
dr.polygon([(43, 22), (44, 12), (47, 20)], fill=255)      # orejas
dr.polygon([(46, 21), (50, 13), (51, 22)], fill=255)
m = mask.load()
es = lambda x, y: 0 <= x < W and 0 <= y < H and m[x, y] > 0
fuera = lambda x, y: 0 <= x < W and 0 <= y < H and m[x, y] == 0
cuello = lambda x, y: x >= 48 and y >= 30 and (x - 48) * 1.0 > (y - 50) * -0.6   # lo que queda detrás de la quijada
for y in range(H):
    for x in range(W):
        if not es(x, y): continue
        t = "luz" if (x - 46) * 0.62 + (y - 20) * 0.78 < 9 else "base"   # la parte alta de la cabeza recibe más luz
        if cuello(x, y): t = "med" if x < 54 else "osc"
        d = math.hypot(x - 40, y - 44)
        if d < 7.5 and not cuello(x, y):
            a = ((x - 40) * 0.6 + (y - 44) * 0.8) / 7.5
            t = "luz" if a < -0.4 else "base" if a < 0.3 else "med" if a < 0.75 else "osc"
        if fuera(x - 1, y - 1) or fuera(x - 1, y): t = "brillo" if fuera(x - 1, y - 1) and fuera(x, y - 1) else "luz"
        elif fuera(x - 2, y - 2) and t != "osc": t = "luz"
        if fuera(x + 1, y + 1) or fuera(x, y + 1): t = "osc"
        elif fuera(x + 2, y + 2) and t not in ("brillo",): t = "med"
        col = P[t]
        if x + y < 68 and x < 23: col = HOCICO_O if t in ("osc", "med") else HOCICO   # hocico más oscuro
        px[x, y] = col + (255,)
# separación de cabeza y cuello: una sombra desde la nuca hasta el hueco de la garganta
for (x, y) in [(48, 30), (48, 32), (48, 34), (49, 36), (49, 38), (49, 40), (48, 42), (48, 44), (47, 46)]:
    if es(x, y): px[x, y] = P["osc"] + (255,)
# cresta del pómulo, clara, bajo el ojo hacia el hocico
for (x, y) in [(35, 33), (34, 34), (33, 35), (32, 36), (31, 37), (30, 38)]:
    if es(x, y): px[x, y] = P["brillo"] + (255,)
for (x, y) in [(35, 34), (34, 35), (33, 36), (32, 37), (31, 38)]:
    if es(x, y): px[x, y] = P["med"] + (255,)
# orejas: hueco oscuro por dentro
for (x, y) in [(44, 15), (44, 16), (45, 17), (45, 18), (49, 16), (49, 17), (49, 18), (48, 19)]:
    if es(x, y): px[x, y] = P["osc"] + (255,)
# ojo grande con su brillo y el párpado
for (x, y) in [(35, 30), (36, 30), (37, 30), (35, 31), (36, 31), (37, 31)]: px[x, y] = (16, 10, 8, 255)
px[36, 30] = (236, 226, 206, 255)
for (x, y) in [(34, 29), (35, 29), (36, 29), (37, 29), (38, 30)]: px[x, y] = P["osc"] + (255,)
# ollar en C y la boca
for (x, y) in [(19, 46), (18, 47), (18, 48), (19, 49)]: px[x, y] = HOCICO_O + (255,)
px[19, 47] = (30, 20, 16, 255); px[19, 48] = (30, 20, 16, 255)
for x in range(18, 22): px[x, 53] = HOCICO_O + (255,)
# la brida: frontalera, carrillera, muserola y la anilla del bocado
def linea(a, b, col, solo_caballo=True):
    n = max(abs(b[0] - a[0]), abs(b[1] - a[1])) * 2 or 1
    for i in range(n + 1):
        x = round(a[0] + (b[0] - a[0]) * i / n); y = round(a[1] + (b[1] - a[1]) * i / n)
        if (not solo_caballo and 0 <= x < W and 0 <= y < H) or es(x, y): px[x, y] = col
linea((42, 24), (48, 22), CUERO + (255,))
linea((47, 23), (38, 45), CUERO + (255,)); linea((46, 23), (37, 44), CUERO_L + (255,))
linea((25, 39), (30, 51), CUERO + (255,)); linea((26, 39), (31, 50), CUERO_L + (255,))
linea((37, 45), (31, 49), CUERO + (255,))
for (x, y) in [(23, 52), (24, 52), (23, 53), (24, 53)]: px[x, y] = ANILLA + (255,)
linea((30, 51), (25, 52), CUERO + (255,))
# contorno por dentro del borde: el caballo va por delante de la cara
borde = [(x, y) for y in range(H) for x in range(W) if es(x, y) and any(fuera(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
for (x, y) in borde: px[x, y] = CONTORNO
# crin: banda oscura pegada a la cerviz con mechones que salen, y el copete entre las orejas
for y in range(H):
    for x in range(W):
        if es(x, y) and x >= 48 and y <= 42 and not (x < 52 and y > 30):
            # dentro de la banda si está a menos de 3 píxeles del borde de arriba a la derecha
            if any(fuera(x + k, y - k) or fuera(x + k, y) for k in (1, 2, 3)):
                px[x, y] = (CRIN_L if (x + y) % 3 == 0 else CRIN) + (255,)
for (x, y) in []:
    if 0 <= x < W and 0 <= y < H: px[x, y] = CRIN + (255,)
for (a, b) in [((46, 21), (43, 27)), ((47, 22), (45, 28)), ((48, 22), (47, 26))]:
    linea(a, b, CRIN + (255,), False)
linea((46, 22), (44, 26), CRIN_L + (255,), False)
im.save(os.path.join(D, "jinete.png"))
im.resize((W * 6, H * 6), Image.Resampling.NEAREST).save(os.path.join(SP, "jinete_x6.png"))
print("ok")
