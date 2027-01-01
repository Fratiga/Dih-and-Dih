"""Paladín de la Pureza (Santos de Asmodeo): escudo de punta más grande (26-dic-2026, a petición del usuario: más grande
que el que tenía, pero menos que su maqueta). Parte de versiones/santos-de-asmodeo/paladin/02_antes_escudo_grande.png,
con la paleta del escudo viejo: borde de latón, campo gris con la luz arriba a la izquierda y la estrella roja de ocho
puntas en el centro. Uso: python retoque_escudo_paladin_santos.py"""
import os, math
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__))
V = os.path.join(AQUI, "versiones", "santos-de-asmodeo", "paladin")
im = Image.open(os.path.join(V, "02_antes_escudo_grande.png")).convert("RGBA"); p = im.load(); W, H = im.size
NEGRO, BORDE, BORDE_S, BORDE_C = (9, 9, 11), (144, 126, 99), (98, 90, 74), (178, 160, 122)
CAMPO_C, CAMPO, CAMPO_S = (138, 136, 130), (124, 122, 116), (93, 89, 86)
ROJO_O, ROJO, ROJO_C = (84, 16, 18), (118, 26, 26), (160, 48, 40)

X0, X1, Y0, YP = 1, 34, 45, 82          # izquierda, derecha, arriba y la punta (fuera del lienzo: se corta abajo)
CX = (X0 + X1) / 2
def dentro(x, y):
    """escudo de punta: arriba un poco abombado, los lados rectos hasta dos tercios y luego en curva hasta la punta"""
    xc = x + 0.5; yc = y + 0.5
    arriba = Y0 + 2.4 * ((xc - CX) / ((X1 - X0) / 2)) ** 2
    if yc < arriba or xc < X0 or xc > X1 + 1: return False
    corte = Y0 + (YP - Y0) * 0.42
    if yc <= corte: return True
    t = (yc - corte) / (YP - corte); media = ((X1 + 1 - X0) / 2) * math.sqrt(max(0.0, 1 - t * t))
    return abs(xc - (CX + 0.5)) <= media
esc = {(x, y) for y in range(H) for x in range(-2, W) if dentro(x, y)}
def borde(q): return any((q[0] + dx, q[1] + dy) not in esc for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
# el perfil negro alrededor (solo donde da a otra cosa), el borde de latón y el campo
for (x, y) in esc:
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, 1)):
        q = (x + dx, y + dy)
        if q not in esc and 0 <= q[0] < W and 0 <= q[1] < H and (dx == 0 or dy == 0): p[q] = NEGRO + (255,)
anillo = {q for q in esc if borde(q)}
segundo = {q for q in esc if q not in anillo and any((q[0] + dx, q[1] + dy) in anillo for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))}
for (x, y) in esc:
    if not (0 <= x < W and 0 <= y < H): continue
    luz = (x - X0) / (X1 - X0) * 0.7 + (y - Y0) / (H - Y0) * 0.3          # la luz viene de arriba a la izquierda
    if (x, y) in anillo: c = BORDE_C if (y < Y0 + 3 or x < X0 + 2) and luz < 0.45 else (BORDE if luz < 0.7 else BORDE_S)
    elif (x, y) in segundo: c = BORDE_S
    else: c = CAMPO_C if luz < 0.28 else (CAMPO if luz < 0.62 else CAMPO_S)
    p[x, y] = c + (255,)
# la estrella roja de ocho puntas: cuatro largas (arriba, abajo, a los lados) y cuatro cortas en diagonal, gruesas
from PIL import ImageDraw
SX, SY = CX + 0.5, 60
pts = []
for k in range(16):
    a = k * math.pi / 8 - math.pi / 2
    r = (7.5 if k % 4 == 0 else 5.0) if k % 2 == 0 else 2.6
    pts.append((SX + math.cos(a) * r, SY + math.sin(a) * r))
mk = Image.new("L", (W, H), 0); ImageDraw.Draw(mk).polygon(pts, fill=1); m = mk.load()
for y in range(H):
    for x in range(W):
        if not m[x, y] or (x, y) not in esc or (x, y) in anillo or (x, y) in segundo: continue
        dx, dy = x + 0.5 - SX, y + 0.5 - SY
        p[x, y] = (ROJO_O if math.hypot(dx, dy) < 1.5 else (ROJO_C if dx + dy < -0.5 else (ROJO if dx + dy < 2.5 else ROJO_O))) + (255,)
im.save(os.path.join(V, "03_escudo_grande.png"))
im.save(os.path.join(AQUI, "..", "..", "assets", "fractura", "retratos", "santos-de-asmodeo", "paladin.png"))
print("ok")
