import os, shutil
from PIL import Image
RAIZ = r"C:\Users\mherr\OneDrive\Desktop\dnd\dnd_compendio"
SP = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(RAIZ, "assets", "fractura", "retratos", "caballeros-del-reino")
CONTORNO = (20, 15, 20, 255)
W, H = 60, 76
def aj(c, d): return tuple(max(0, min(255, v + d)) for v in c[:3]) + (255,)

hoja = []
for cl in ["heraldo", "lider", "caballero", "jinete_alado", "paladin"]:
    copia = os.path.join(SP, f"{cl}_sin_brazos.png")
    if not os.path.exists(copia): shutil.copy(os.path.join(D, f"{cl}.png"), copia)
    im = Image.open(copia).convert("RGBA"); px = im.load()
    op = lambda x, y: px[x, y][3] > 0
    fila = [x for x in range(W) if op(x, H - 1)]
    lleno = min(fila) <= 1 and max(fila) >= W - 2          # el cuerpo llega a los dos bordes (el Mariscal)
    # dónde empieza la hombrera (primera fila ancha) y dónde se corta para que asome el brazo
    def tramo(y):   # lo que mide el cuerpo de forma continua desde el centro (las alas no cuentan)
        a = b = W // 2
        while a > 0 and op(a - 1, y): a -= 1
        while b < W - 1 and op(b + 1, y): b += 1
        return b - a + 1
    arriba = next(y for y in range(30, H) if tramo(y) >= W * 0.7)
    pie = arriba + 13
    for lado in (-1, 1):
        tx = (13 if lado < 0 else 46) if lleno else (min(fila) if lado < 0 else max(fila))
        if lado < 0: xa, xb = tx - 10, tx - 1
        else: xa, xb = tx + 1, tx + 10
        fuera = (lambda x: x < tx) if lado < 0 else (lambda x: x > tx)
        cx = (xa + xb) // 2
        # el metal de la hombrera, justo encima del corte
        from collections import Counter
        cuenta = Counter(px[x, y] for y in range(arriba + 1, pie - 1) for x in range(xa, xb + 1) if px[x, y][3] and px[x, y][:3] != CONTORNO[:3])
        metal = cuenta.most_common(1)[0][0] if cuenta else (140, 150, 160, 255)
        luz, sombra, oscuro = aj(metal, 34), aj(metal, -30), aj(metal, -60)
        # se vacía todo lo que queda por fuera del torso bajo el corte
        for y in range(pie, H):
            for x in range(W):
                if fuera(x): px[x, y] = (0, 0, 0, 0)
        nuevos = set()
        def pon(x, y, c):
            if 0 <= x < W and 0 <= y < H: px[x, y] = c; nuevos.add((x, y))
        sale = -1 if lado < 0 else 1                         # hacia fuera
        for y in range(pie, H):
            k = y - pie
            if k <= 9:   a0, a1 = xa, xb                     # brazal
            elif k <= 14: a0, a1 = (xa - 1, xb) if lado < 0 else (xa, xb + 1)   # codera, sobresale hacia fuera
            else:        a0, a1 = (xa + 1, xb) if lado < 0 else (xa, xb - 1)    # antebrazo, algo más fino
            for x in range(a0, a1 + 1):
                i = x - a0; n = a1 - a0
                c = luz if i <= 1 else sombra if i >= n - 1 else metal
                if k <= 9 and k in (3, 7): c = sombra                         # juntas de las láminas
                if 10 <= k <= 14:
                    c = oscuro if k in (10, 14) else (luz if i <= n // 2 else metal)
                pon(x, y, c)
        # contornos: hacia fuera del brazo, costura con el torso y el borde de la hombrera
        for (x, y) in list(nuevos):
            for dx, dy in ((1, 0), (-1, 0), (0, 1)):
                qx, qy = x + dx, y + dy
                if 0 <= qx < W and 0 <= qy < H and px[qx, qy][3] == 0: px[qx, qy] = CONTORNO
        for y in range(pie, H): px[xb if lado < 0 else xa, y] = CONTORNO
        for x in range(W):
            if fuera(x) and op(x, pie - 1): px[x, pie - 1] = CONTORNO
        # el canto inferior de la hombrera, que tape el arranque del brazo
        for x in range(W):
            if fuera(x) and op(x, pie - 2) and px[x, pie - 2][:3] != CONTORNO[:3]: px[x, pie - 2] = aj(px[x, pie - 2], -30)
    im.save(os.path.join(D, f"{cl}.png"))
    hoja.append(im)
h = Image.new("RGBA", (68 * len(hoja), H), (40, 36, 48, 255))
for i, im in enumerate(hoja): h.paste(im, (i * 68, 0), im)
h.resize((h.width * 5, H * 5), Image.Resampling.NEAREST).save(os.path.join(SP, "con_brazos.png"))
print("ok")
