"""Velocípedo de vapor (Nernib), retrato: la rueda delantera de canto (26-dic-2026, pedido del usuario). El piloto mira
de frente, así que la rueda viene hacia nosotros y se ve de canto (una banda estrecha y alta), no de lado como un disco
con radios. Debajo del manillar se quita el disco y se pinta: el bajo de la chaqueta azul, el cinturón, las piernas a cada
lado (cada una en su pedal) y, delante, la rueda de canto con el guardabarros de latón, las patas de la horquilla de acero
y el buje. Colores sacados del propio retrato. Parte de versiones/nernib/jinete/02_antes_rueda_de_canto.png.
Uso: python retoque_velocipedo_nernib.py"""
import os
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__))
V = os.path.join(AQUI, "versiones", "nernib", "jinete")
im = Image.open(os.path.join(V, "02_antes_rueda_de_canto.png")).convert("RGBA"); p = im.load(); W, H = im.size
K = (12, 12, 16)
AZUL, AZUL_S, AZUL_O = (87, 107, 118), (62, 77, 86), (44, 54, 62)
PANTALON, PANTALON_S = (58, 52, 50), (38, 34, 34)
CUERO, BOTA = (92, 62, 40), (34, 26, 22)
GOMA, GOMA_C, GOMA_O = (52, 50, 54), (92, 90, 96), (30, 29, 32)
ACERO, ACERO_S = (168, 170, 176), (104, 106, 114)
LATON, LATON_S = (190, 150, 80), (128, 96, 50)
Y0 = 55                                                     # debajo del manillar y las manos
for y in range(Y0, H):
    for x in range(W): p[x, y] = (0, 0, 0, 0)
fig = {}
def pon(x, y, c):
    if 0 <= x < W and Y0 - 1 <= y < H: fig[(x, y)] = c
# el bajo de la chaqueta y el cinturón, de lado a lado
for y in range(Y0, Y0 + 4):
    for x in range(11, 45): pon(x, y, AZUL if x < 24 else (AZUL_S if x < 38 else AZUL_O))
for x in range(12, 44): pon(x, Y0 + 4, CUERO)
# las piernas: una a cada lado de la rueda, más estrechas hacia el tobillo, la rodilla marcada (la del pedal de arriba,
# más alta) y la bota
for (xa, xb, alto, hacia) in ((13, 22, 2, 1), (33, 42, 0, -1)):
    yr = Y0 + 9 - alto                                                 # la rodilla
    for y in range(Y0 + 5, H):
        t = max(0, (y - yr) / max(1, H - yr))
        a_ = xa + round(t * 2) + (1 if hacia > 0 and y > yr else 0); b_ = xb - round(t * 2) - (1 if hacia < 0 and y > yr else 0)
        for x in range(a_, b_ + 1):
            pon(x, y, PANTALON if x < a_ + (b_ - a_) * 0.5 else PANTALON_S)
        if y == yr:
            for x in range(a_ + 1, b_): pon(x, y, (78, 70, 66))            # la luz de la rodilla
    yb = H - 3
    for y in range(yb, H):
        for x in range(xa + 1, xb): pon(x, y, BOTA)
# la rueda de canto: una banda estrecha de goma, redondeada arriba, con su brillo en el centro
for y in range(Y0 + 2, H):
    ancho = 2 if y == Y0 + 2 else 3
    for dx in range(-ancho, ancho + 1):
        x = 27 + dx
        c = GOMA_C if dx == 0 else (GOMA if abs(dx) < ancho else GOMA_O)
        pon(x, y, c)
# el guardabarros de latón por encima
for x in range(23, 32): pon(x, Y0, LATON if x < 28 else LATON_S); pon(x, Y0 + 1, LATON_S)
# las patas de la horquilla a cada lado de la goma y el buje abajo
for y in range(Y0, H - 4):
    pon(22, y, ACERO); pon(23, y, ACERO_S); pon(31, y, ACERO); pon(32, y, ACERO_S)
for x in range(20, 35): pon(x, H - 5, ACERO_S if x not in (21, 33) else K)
pon(21, H - 6, ACERO); pon(33, H - 6, ACERO)
for (x, y), c in fig.items(): p[x, y] = c + (255,)
# el perfil negro, solo por fuera, y una línea oscura entre la rueda y lo de detrás
for (x, y) in list(fig):
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        q = (x + dx, y + dy)
        if 0 <= q[0] < W and Y0 <= q[1] < H and p[q][3] == 0: p[q] = K + (255,)
for y in range(Y0 + 3, H):
    for x in (24, 30):
        if p[x, y][:3] in (GOMA_O,) or True:
            pass
im.save(os.path.join(V, "03_rueda_de_canto.png"))
im.save(os.path.join(AQUI, "..", "..", "assets", "fractura", "retratos", "nernib", "jinete.png"))
print("ok")
