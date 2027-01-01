"""Retoques de estilo sobre los retratos de la Compañía Dorada pasados de la hoja del usuario (compania_desde_hoja.py),
para que vayan con los últimos retratos corregidos (los héroes y las tropas retocadas a mano):
  - las líneas casi negras de dentro de la figura (entre manga y torso, alrededor de los dedos, entre franjas) pasan a
    ser un tono oscuro del color que separan; el contorno de fuera se queda;
  - el contorno de fuera, que salió gris por el difuminado de la hoja, vuelve a ser casi negro y continuo;
  - donde el cuadro corta la figura (los lados y abajo) no va contorno negro;
  - los ojos de brillo amarillo, del color exacto de la tropa (es el que brilla en el juego).
No toca manchas oscuras grandes (el parche, el antifaz, el vacío del Eco, la ropa negra): solo líneas de uno o dos píxeles.
Uso: python compania_estilo.py [clase ...]   (lee y escribe assets/fractura/retratos/compania-dorada/, o DEST_RETRATOS)"""
import os, sys
import numpy as np
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
DEST = os.environ.get("DEST_RETRATOS", os.path.join(AQUI, "..", "..", "assets", "fractura", "retratos"))
CLASES = ["guerrero", "cazador", "arcanista", "paladin", "picaro", "mercenario", "cobrador", "barbero", "lider", "piquero",
          "jinete", "hostigador", "catafracto", "eco"]
OJO = {"arcanista": (255, 224, 138), "eco": (255, 240, 192)}
OJO_DEF = (255, 207, 106)
K = (20, 15, 20)
# los ojos de cada retrato (x, y), mirados a mano sobre la hoja ampliada
# los ojos en la hoja 2, píxel a píxel (leídos sobre la luz de cada píxel de la cara convertida): se repintan nítidos
# del color de la tropa; encima, el párpado oscuro solo donde hay piel.
OJOS = {"guerrero": [(26, 28), (27, 28), (34, 28), (35, 28)], "cazador": [(11, 26), (12, 26), (23, 26), (24, 26)],
        "arcanista": [(23, 28), (24, 28), (35, 28), (36, 28)], "paladin": [(22, 24), (23, 24), (35, 24), (36, 24)],
        "picaro": [(24, 29), (25, 29), (33, 29), (34, 29)], "mercenario": [(36, 28), (37, 28)],
        "lider": [(24, 27), (25, 27), (35, 27), (36, 27)], "piquero": [(25, 29), (26, 29), (34, 29), (35, 29)],
        "jinete": [(12, 22), (13, 22), (21, 22), (22, 22)], "hostigador": [(20, 23), (21, 23), (29, 23), (30, 23)],
        "catafracto": [(13, 27), (14, 27), (22, 27), (23, 27)], "cobrador": [(25, 28), (26, 28), (35, 28), (36, 28)],
        "barbero": [(24, 30), (25, 30), (34, 30), (35, 30)],
        "eco": [(25, 29), (26, 29), (25, 30), (26, 30), (27, 30), (35, 29), (36, 29), (34, 30), (35, 30)]}
SIN_PARPADO = ("picaro", "catafracto", "eco", "arcanista", "barbero")   # el Barbero: la montura de los anteojos hace de párpado

def lum(c): return (int(c[0]) * 3 + int(c[1]) * 4 + int(c[2])) / 8.0

def retocar(im, clave):
    a = np.asarray(im.convert("RGBA")).astype(int).copy(); Hh, Ww = a.shape[:2]
    op = a[:, :, 3] > 0
    L = (a[:, :, 0] * 3 + a[:, :, 1] * 4 + a[:, :, 2]) / 8.0
    vec = lambda x, y: [(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= x + dx < Ww and 0 <= y + dy < Hh]
    borde = np.zeros_like(op)
    for y in range(Hh):
        for x in range(Ww):
            if op[y, x] and any(not op[q[1], q[0]] for q in vec(x, y)): borde[y, x] = True
    # 1) líneas negras de dentro -> tono oscuro del color vecino más claro
    nuevo = a.copy(); n_lin = 0
    for y in range(Hh):
        for x in range(Ww):
            if not op[y, x] or borde[y, x] or L[y, x] >= 42: continue
            claros = [q for q in vec(x, y) if op[q[1], q[0]] and L[q[1], q[0]] >= 58]
            oscuros = [q for q in vec(x, y) if op[q[1], q[0]] and L[q[1], q[0]] < 42]
            if len(claros) >= 2 and len(oscuros) <= 2:
                c = min((a[q[1], q[0], :3] for q in claros), key=lambda c: lum(c))
                nuevo[y, x, :3] = (c * 0.58 + np.array(K) * 0.12).astype(int); n_lin += 1
    a = nuevo
    # 2) el contorno de fuera: casi negro (el gris que dejó el difuminado de la hoja)
    n_bor = 0
    for y in range(Hh):
        for x in range(Ww):
            if borde[y, x] and lum(a[y, x]) < 75 and abs(a[y, x, 0] - a[y, x, 2]) < 24:
                a[y, x, :3] = K; n_bor += 1
    # 3) donde el cuadro corta la figura (izquierda, derecha, abajo) no va contorno: el píxel oscuro del filo toma el color
    #    de su vecino de dentro
    n_filo = 0
    for (x, y, ix, iy) in [(0, y, 1, 0) for y in range(Hh)] + [(Ww - 1, y, -1, 0) for y in range(Hh)] + [(x, Hh - 1, 0, -1) for x in range(Ww)]:
        if a[y, x, 3] and lum(a[y, x]) < 45 and lum(a[y + iy, x + ix]) >= 58:
            a[y, x, :3] = (a[y + iy, x + ix, :3] * 0.9).astype(int); n_filo += 1
    # 4) los ojos
    oc = OJO.get(clave, OJO_DEF); ojos = OJOS.get(clave, []); po = set(ojos)
    if clave not in SIN_PARPADO:
        for (x, y) in ojos:
            for xx in (x - 1, x, x + 1):
                if (xx, y - 1) not in po and a[y - 1, xx, 3] and lum(a[y - 1, xx]) > 90: a[y - 1, xx, :3] = (46, 30, 32)
    for (x, y) in ojos: a[y, x, :3] = oc; a[y, x, 3] = 255
    return Image.fromarray(a.astype(np.uint8), "RGBA"), n_lin, n_bor

if __name__ == "__main__":
    pedidos = [x for x in sys.argv[1:] if not x.startswith("-")] or CLASES
    for clave in pedidos:
        ruta = os.path.join(DEST, "compania-dorada", clave + ".png")
        im, n1, n2 = retocar(Image.open(ruta), clave)
        im.save(ruta); print("%-11s líneas de dentro %d, contorno %d, ojos %d" % (clave, n1, n2, len(OJOS.get(clave, []))))
