import os, shutil
from PIL import Image
RAIZ = r"C:\Users\mherr\OneDrive\Desktop\dnd\dnd_compendio"
SP = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(RAIZ, "assets", "fractura", "retratos", "caballeros-del-reino")
CONTORNO = (20, 15, 20, 255)
W, H = 60, 76
MALLA, MALLA_OSC, MALLA_LUZ = (74, 78, 90, 255), (46, 48, 58, 255), (104, 110, 124, 255)
hoja = []
for cl in ["caballero", "jinete_alado", "paladin"]:
    copia = os.path.join(SP, f"{cl}_sin_cuello.png")
    if not os.path.exists(copia): shutil.copy(os.path.join(D, f"{cl}.png"), copia)
    im = Image.open(copia).convert("RGBA"); px = im.load()
    op = lambda x, y: px[x, y][3] > 0
    y = 0
    while not op(30, y): y += 1
    while op(30, y): y += 1
    fin_cab = y
    while not op(30, y): y += 1
    cuerpo = y
    y0, y1 = fin_cab - 9, cuerpo + 1
    nuevos = set()
    for y in range(y0, y1 + 1):
        f = (y - y0) / max(1, y1 - y0)
        mitad = 6 + f * 3                      # se ensancha hacia los hombros
        for x in range(int(round(29.5 - mitad)), int(round(29.5 + mitad)) + 1):
            if 0 <= x < W and not op(x, y):
                # cota de malla: anillas alternas, más clara a la izquierda y oscura bajo el yelmo
                c = MALLA_LUZ if (x + y) % 2 == 0 and x < 29 else MALLA if (x + y) % 2 == 0 else MALLA_OSC
                if y <= fin_cab + 1: c = MALLA_OSC
                px[x, y] = c; nuevos.add((x, y))
    for (x, y) in list(nuevos):
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            qx, qy = x + dx, y + dy
            if 0 <= qx < W and 0 <= qy < H and px[qx, qy][3] == 0: px[qx, qy] = CONTORNO
    im.save(os.path.join(D, f"{cl}.png")); hoja.append(im)
    print(cl, "yelmo acaba en", fin_cab, "cuerpo en", cuerpo)
h = Image.new("RGBA", (68 * len(hoja), H), (40, 36, 48, 255))
for i, im in enumerate(hoja): h.paste(im, (i * 68, 0), im)
h.resize((h.width * 6, H * 6), Image.Resampling.NEAREST).save(os.path.join(SP, "con_cuello.png"))
