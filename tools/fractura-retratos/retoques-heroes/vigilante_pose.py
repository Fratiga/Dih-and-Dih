"""Vigilante con la pose de la referencia del usuario (retoques-de-una-vez/heroes/ref_vigilante_pose.png): la espada
clavada en vertical delante del cuerpo, punta abajo, y las dos manos apoyadas una sobre otra en el pomo a la altura del
pecho, con los codos abiertos. Parte de versiones/heroes/vigilante/09_limpio.png: conserva yelmo, halo, alas y
hombreras; quita la espada en diagonal y los brazos cruzados y pinta debajo el peto, los brazos, las manos y la espada
con los mismos tonos de su armadura.
Uso: python retoques-heroes/vigilante_pose.py [SALIDA]"""
import os, sys, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from PIL import Image
from volumen_px import Pintor

AQUI = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.join(AQUI, "..", "versiones", "heroes", "vigilante", "09_limpio.png")
DEST = sys.argv[1] if len(sys.argv) > 1 else os.path.join(AQUI, "..", "..", "..", "assets", "fractura", "retratos", "heroes", "vigilante.png")
ACERO = [(48, 42, 43), (82, 78, 78), (104, 106, 110), (143, 146, 151), (179, 177, 172), (208, 205, 203)]
ACERO_O = [(36, 32, 34), (60, 56, 58), (82, 78, 78), (104, 106, 110), (143, 146, 151), (179, 177, 172)]
ORO = [(80, 60, 30), (129, 103, 63), (159, 129, 83), (197, 165, 103), (217, 193, 128), (240, 224, 170)]
HOJA = [(82, 78, 78), (143, 146, 151), (179, 177, 172), (208, 205, 203), (226, 226, 224), (246, 246, 244)]

def base_sin_espada():
    im = Image.open(BASE).convert("RGBA"); p = im.load(); W, H = im.size
    # la espada en diagonal tapaba la hombrera y el ala de la derecha: se rehacen en espejo de las de la izquierda,
    # que están limpias (fuera del yelmo, que no es simétrico)
    for y in range(H):
        for x in range(41, W):
            sx = W - 1 - x
            if y >= 52 and x < 45: continue
            p[x, y] = p[sx, y]
    # todo lo de abajo (brazos cruzados, empuñadura) fuera, salvo las alas de los costados
    for y in range(52, H):
        for x in range(6, 55): p[x, y] = (0, 0, 0, 0)
    return im

def pintar_manos(im):
    """las dos manos apoyadas en el pomo, como en la referencia: abiertas, una sobre otra, con los dedos que caen hacia
    abajo por delante del pomo; cada una con el dorso de placa, cuatro dedos separados y el puño del guantelete en el
    costado, de donde sale su antebrazo. La de atrás es la derecha (puño a la derecha), la de delante la izquierda."""
    K = (18, 17, 25); D = (82, 78, 78); M = (143, 146, 151); L = (186, 184, 180); W = (226, 224, 220); G = (197, 165, 103)
    p = im.load()
    def pon(x, y, c):
        if 0 <= x < im.width and 0 <= y < im.height: p[x, y] = c + (255,)
    def mano(x0, y0, puno_derecha):
        pts = {}
        for x in range(x0, x0 + 8):                       # el dorso: placa con la luz arriba
            for y in range(y0, y0 + 3): pts[(x, y)] = W if y == y0 else (L if x < x0 + 5 else M)
        for k in range(4):                                # cuatro dedos que caen, separados por una raya oscura
            fx = x0 + k * 2
            for y in range(y0 + 3, y0 + 8):
                pts[(fx, y)] = L if y < y0 + 7 else M
                pts[(fx + 1, y)] = M if k < 3 else D
            pts[(fx, y0 + 3)] = W                          # el nudillo
        cx = x0 + 8 if puno_derecha else x0 - 3            # el puño del guantelete, de lado, con su filete de oro
        for x in range(cx, cx + 3):
            for y in range(y0 - 1, y0 + 4): pts[(x, y)] = M if (x + y) % 3 else L
        for y in range(y0 - 1, y0 + 4): pts[(cx if puno_derecha else cx + 2, y)] = G
        # contorno: lo que rodea a la mano
        borde = set()
        for (x, y) in pts:
            for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                if (x + a, y + b) not in pts: borde.add((x + a, y + b))
        for q in borde: pon(q[0], q[1], K)
        for (x, y), c in pts.items(): pon(x, y, c)
        for k in range(3): pon(x0 + k * 2 + 1, y0 + 7, K)    # las puntas de los dedos, sueltas
    mano(29, 44, True)
    mano(23, 47, False)

def pose():
    P = Pintor((255, 240, 176))
    # el peto y el faldar
    P.forma("peto", [(14, 46), (46, 46), (47, 66), (44, 76), (16, 76), (13, 66)], ACERO[2], mat="metal", R=4, rampa_=ACERO_O)
    P.linea([(30, 48), (30, 64)], 1); P.linea([(31, 49), (31, 64)], -1)
    for y in (66, 70, 74): P.linea([(15, y), (45, y)], -2)
    P.linea([(15, 65), (45, 65)], ORO[3])
    # la espada clavada: la hoja baja por delante del faldar
    P.forma("hoja", [(28, 63), (32, 63), (32, 76), (28, 76)], HOJA[3], mat="metal", R=1, rampa_=HOJA)
    P.linea([(30, 64), (30, 76)], 1)
    # los brazos: del hombro al codo, abiertos, y el antebrazo vuelve hacia el pomo
    for lado in (-1, 1):
        X = lambda x: 30 + lado * (x - 30)
        P.tubo("brazo%d" % lado, [(X(12), 49), (X(8), 64)], [9, 8], ACERO[4], mat="metal", R=3, rampa_=ACERO)
        P.bola("codera%d" % lado, X(8), 65, 4.2, 3.6, ACERO[3], mat="metal", R=3, rampa_=ACERO)
        P.linea([(X(5), 64), (X(10), 64)], ORO[3])
        P.tubo("antebrazo%d" % lado, [(X(10), 66), (X(20), 50)], [8, 7], ACERO[4], mat="metal", R=3, rampa_=ACERO)
    # la cruz, el pomo y las dos manos, una sobre otra, apoyadas en el pomo
    P.forma("cruz", [(21, 60), (39, 60), (40, 62), (20, 62)], ORO[3], mat="metal", R=1, rampa_=ORO)
    P.forma("puno_espada", [(29, 57), (31, 57), (31, 60), (29, 60)], ORO[2], R=1, rampa_=ORO)
    P.bola("pomo", 30, 42, 2, 1.6, ORO[3], mat="metal", R=1, rampa_=ORO)
    return P.imagen()

if __name__ == "__main__":
    out = pose(); out.alpha_composite(base_sin_espada())
    # las manos y el pomo van por delante de todo (el gorjal de la base los tapaba)
    Q = Pintor((255, 240, 176)); Q.bola("pomo", 30, 42, 2, 1.6, ORO[3], mat="metal", R=1, rampa_=ORO)
    delante = Q.imagen(); pintar_manos(delante); out.alpha_composite(delante)
    out.save(DEST); print("ok", DEST)
