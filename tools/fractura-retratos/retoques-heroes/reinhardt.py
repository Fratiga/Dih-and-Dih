"""Reinhardt: pose nueva, de pie y relajado, con dos brazos completos. La cabeza (pelo cobrizo, parche, cicatriz, barba
con su textura) es la de su maqueta (versiones/heroes/reinhardt/04); el cuerpo se construye debajo: torso ancho y pesado,
hombreras que envuelven el arriba del brazo y apoyan en el gorjal, el brazo izquierdo cae a un lado y la mano derecha
agarra el asta de la alabarda, que está plantada en vertical junto a él."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from PIL import Image
from volumen_px import Pintor

AQUI = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.join(AQUI, "..", "versiones", "heroes", "reinhardt", "04_desde_imagen_usuario.png")
DEST = os.path.join(AQUI, "..", "..", "..", "assets", "fractura", "retratos", "heroes", "reinhardt.png")
ACERO = [(26, 28, 34), (42, 46, 52), (56, 60, 68), (80, 86, 94), (104, 110, 118), (140, 146, 152)]
ACERO_C = [(34, 36, 42), (52, 56, 64), (70, 74, 82), (96, 102, 110), (124, 130, 138), (166, 172, 178)]
ORO = [(110, 70, 0), (168, 110, 0), (210, 150, 0), (240, 186, 0), (246, 210, 90), (252, 236, 160)]
MADERA = [(34, 24, 20), (52, 36, 28), (70, 50, 36), (92, 66, 46), (118, 88, 62), (146, 112, 80)]
DX = 3                                         # la cabeza de la maqueta se corre a la derecha para quedar sobre el cuerpo

def cuerpo():
    P = Pintor((127, 232, 208))
    m = lambda c: c[3]
    # la alabarda plantada en vertical, a su derecha: asta, hoja de hacha, pica y gancho
    P.tubo("asta", [(54, 3), (54, 76)], 2.6, MADERA[3], R=1, rampa_=MADERA)
    P.forma("hoja", [(55, 9), (58, 7), (60, 11), (60, 24), (58, 28), (55, 25), (56, 17)], ORO[3], mat="metal", R=2, rampa_=ORO)
    P.forma("pica", [(53, 4), (54, 0), (55, 4)], ORO[3], mat="metal", R=1, rampa_=ORO)
    P.forma("gancho", [(53, 13), (49, 11), (50, 15), (53, 17)], ORO[3], mat="metal", R=1, rampa_=ORO)
    P.forma("cubo", [(52, 27), (56, 27), (56, 31), (52, 31)], ORO[3], mat="metal", R=1, rampa_=ORO)
    # el torso: ancho y pesado, la armadura sigue el pecho y se cierra en la cintura
    P.forma("peto", [(15, 76), (13, 64), (11, 54), (15, 46), (41, 46), (45, 54), (43, 64), (41, 76)], ACERO[3], mat="metal", R=5, rampa_=ACERO)
    P.linea([(28, 50), (28, 69)], -1); P.linea([(17, 52), (21, 48)], 2)
    for lado in (-1, 1):
        P.linea([(28 + lado * 3, 58), (28 + lado * 9, 56), (28 + lado * 12, 61)], ORO[3])
        P.linea([(28 + lado * 2, 64), (28 + lado * 10, 63)], -2)
    P.forma("cinturon", [(15, 69), (41, 69), (41, 73), (15, 73)], (66, 48, 38), R=1)
    P.forma("hebilla", [(25, 68), (31, 68), (31, 74), (25, 74)], ORO[3], mat="metal", R=1, rampa_=ORO)
    P.forma("faldar", [(15, 73), (41, 73), (42, 76), (14, 76)], ACERO[3], mat="metal", R=1, rampa_=ACERO)
    # brazo izquierdo: cae a un lado; hombro, brazo, codo, antebrazo, muñeca y puño
    P.tubo("brazo_i", [(9, 50), (6, 62)], [11, 10], ACERO[3], mat="metal", R=3, rampa_=ACERO)
    P.bola("codera_i", 6, 63, 4.6, 4, ACERO_C[3], mat="metal", R=3, rampa_=ACERO_C)
    P.linea([(3, 62), (9, 62)], ORO[3])
    P.tubo("antebrazo_i", [(6, 64), (8, 71)], [9, 8], ACERO[3], mat="metal", R=3, rampa_=ACERO)
    P.forma("puno_i", [(4, 70), (12, 70), (13, 76), (3, 76)], ACERO_C[3], mat="metal", R=2, rampa_=ACERO_C)
    for k in range(3): P.linea([(5 + k * 3, 72), (5 + k * 3, 75)], -2)
    # brazo derecho: baja junto al cuerpo y la mano agarra el asta a la altura de la cadera
    P.tubo("brazo_d", [(46, 50), (49, 62)], [11, 10], ACERO[3], mat="metal", R=3, rampa_=ACERO)
    P.bola("codera_d", 49, 63, 4.6, 4, ACERO_C[3], mat="metal", R=3, rampa_=ACERO_C)
    P.linea([(46, 62), (52, 62)], ORO[3])
    P.tubo("antebrazo_d", [(49, 64), (52, 69)], [9, 8], ACERO[3], mat="metal", R=3, rampa_=ACERO)
    # las hombreras: envuelven el arriba del brazo y apoyan en el gorjal, con una lámina debajo
    for lado in (-1, 1):
        X = lambda x: 28 + lado * (x - 28)
        P.forma("lamina%d" % lado, [(X(3), 55), (X(13), 54), (X(16), 58), (X(5), 61)], ACERO_C[3], mat="metal", R=2, rampa_=ACERO_C)
        P.forma("hombrera%d" % lado, [(X(1), 53), (X(2), 46), (X(8), 41), (X(16), 41), (X(21), 45), (X(20), 50), (X(13), 55), (X(5), 57)], ACERO_C[3], mat="metal", R=4, suave=True, rampa_=ACERO_C)
        P.linea([(X(3), 54), (X(8), 55), (X(13), 54), (X(19), 49)], ORO[3])
        P.linea([(X(6), 45), (X(10), 43)], 2)
    P.forma("gorjal", [(19, 43), (37, 43), (36, 50), (28, 53), (20, 50)], ORO[3], mat="metal", R=2, rampa_=ORO)
    P.linea([(21, 48), (28, 51), (35, 48)], -2)
    # la mano derecha: los dedos rodean el asta (el asta asoma por arriba y por abajo del puño)
    P.forma("puno_d", [(50, 66), (57, 66), (58, 73), (50, 73)], ACERO_C[3], mat="metal", R=2, rampa_=ACERO_C)
    for y in (68, 70): P.linea([(51, y), (57, y)], -2)
    P.linea([(50, 67), (50, 72)], 1)
    return P.imagen()

def cabeza():
    """la cabeza de la maqueta: pelo, piel, barba y parche (no los brazos ni la armadura de alrededor)"""
    b = Image.open(BASE).convert("RGBA"); p = b.load()
    out = Image.new("RGBA", (60, 76), (0, 0, 0, 0)); q = out.load()
    calido = lambda c: c[3] and c[0] > c[2] + 30
    parche = lambda x, y, c: 14 <= x <= 23 and 25 <= y <= 32 and c[3] and c[2] >= c[0] and sum(c[:3]) < 200
    for y in range(12, 48):
        for x in range(13, 38):
            c = p[x, y]
            if calido(c) or parche(x, y, c) or c[:3] == (127, 232, 208) or (y == 29 and 25 <= x <= 29 and c[1] > 200): q[x + DX, y] = c
    # el contorno oscuro de la cabeza: los píxeles oscuros pegados a la cabeza, dentro del óvalo
    for y in range(12, 48):
        for x in range(13, 38):
            c = p[x, y]
            if q[x + DX, y][3] or not c[3] or sum(c[:3]) > 120: continue
            if ((x - 25) / 12.5) ** 2 + ((y - 30) / 18) ** 2 > 1.05: continue
            if any(0 <= x + DX + a < 60 and q[x + DX + a, y + b_][3] and q[x + DX + a, y + b_][:3] != (20, 15, 20) for a, b_ in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                q[x + DX, y] = (20, 15, 20, 255)
    return out

if __name__ == "__main__":
    out = cuerpo(); out.alpha_composite(cabeza())
    out.save(sys.argv[1] if len(sys.argv) > 1 else DEST); print("ok reinhardt")
