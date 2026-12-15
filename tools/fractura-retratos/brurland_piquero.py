"""Piquero del Reino (Caballeros del Reino, Brurland). "Pica larga, capacete y peto con el escudo del Reino."
Diseño propio (no el Heraldo con otra pieza): celada con el visor bajado (ranura de la vista con los ojos), barbote y gola de malla;
cuerpo ligero con mangas de gambesón granate; peto de acero con el escudo del Reino; la pica de pie delante del cuerpo,
agarrada a dos manos (el asta asoma por encima y por debajo de cada guantelete). Firme: 11 de vida y 2 de defensa.
Dibujado con la técnica de los retratos del usuario: volúmenes grandes, luz en planos arriba a la izquierda, separaciones
oscuras del mismo tono (no negras), sin damero, la cabeza a su escala; al final, cada píxel se lleva al color más cercano
de la paleta de los PNG de Brurland del usuario.
Uso: python brurland_piquero.py [carpeta_destino]"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from retrato_px import Retrato, mezcla, guardar, W, H
from nikaalia_v2 import brazo, mano

AQUI = os.path.dirname(os.path.abspath(__file__))
CARPETA = os.path.join(AQUI, "..", "..", "assets", "fractura", "retratos", "caballeros-del-reino")
OJO = (255, 200, 106)
ACERO = (176, 192, 198); BRILLO = (214, 222, 220); GRANATE = (156, 52, 64); BLANCO = (236, 232, 220); MALLA = (132, 144, 148)
MADERA = (140, 112, 84); PIEL = (156, 140, 112)        # la cara, en sombra como en los retratos del usuario

def paleta_brurland():
    """los colores de los PNG de Brurland del usuario (sin el piquero ni el jinete, y sin los ojos)"""
    cols = set()
    for f in os.listdir(CARPETA):
        if not f.endswith(".png") or f in ("piquero.png", "jinete.png"): continue
        im = Image.open(os.path.join(CARPETA, f)).convert("RGBA"); p = im.load()
        for y in range(im.height):
            for x in range(im.width):
                c = p[x, y]
                if c[3] and not (c[0] > 230 and c[1] > 150 and c[2] < 140): cols.add(c[:3])
    return list(cols)

def piquero():
    r = Retrato(OJO)
    r.fuerte = ()                       # sin líneas negras por dentro: solo las separaciones suaves, como en los del usuario
    # el gambesón granate: hombros de tela, el cuerpo hasta abajo
    r.forma([(5, 76), (6, 58), (11, 50), (20, 46), (30, 45), (40, 46), (49, 50), (54, 58), (55, 76)], GRANATE, "gambeson", suave=False)
    # el peto de acero, con la arista central y su luz arriba a la izquierda
    r.forma([(16, 76), (16, 57), (20, 51), (30, 49), (40, 51), (44, 57), (44, 76)], ACERO, "peto")
    for y in range(52, 76): r.pon(30, y, BRILLO, "_arista")
    # el escudo del Reino en el peto: blanco, con el sol rojo
    r.forma([(23, 51), (37, 51), (37, 59), (30, 64), (23, 59)], BLANCO, "escudo_reino", suave=False)
    for y in range(52, 63):
        for x in range(24, 37):
            dx, dy = x - 30, y - 56
            d2 = dx * dx + dy * dy
            if d2 <= 5 or (d2 <= 13 and (dx == 0 or dy == 0 or abs(dx) == abs(dy))): r.pon(x, y, GRANATE, "_sol")
    # la gola de malla gris bajo la celada, con sus filas (no damero)
    r.forma([(18, 50), (19, 40), (30, 38), (41, 40), (42, 50), (30, 52)], MALLA, "gola",
            textura=lambda x, y, k, c: mezcla(c, (60, 68, 72), 0.3) if y % 3 == 0 else None)
    # la barbote: cubre la barbilla y el cuello por delante, con su arista
    r.forma([(19, 34), (41, 34), (41, 41), (36, 46), (24, 46), (19, 41)], ACERO, "barbote", suave=False)
    for y in range(35, 46): r.pon(30, y, BRILLO, "_arista_barbote")
    # la celada con el visor bajado: copa redonda, cola que se abre a los lados, la ranura de la vista con los ojos dentro
    r.forma([(16, 35), (17, 22), (21, 14), (30, 10), (39, 14), (43, 22), (44, 35), (41, 34), (30, 33), (19, 34)], ACERO, "celada")
    r.trazo([(30, 11), (30, 27)], 1, BRILLO, "_cresta")
    r.forma([(20, 27), (40, 27), (40, 30), (20, 30)], (34, 36, 40), "visor_ranura", suave=False)
    r.ojos([(24, 28), (33, 28)], 2)
    for x in (24, 27, 33, 36):                                       # los respiraderos bajo la ranura
        r.pon(x, 32, (60, 66, 70), "_respiradero")
    r.trazo([(21, 19), (23, 15), (27, 12)], 1, BRILLO, "_brillo_celada")
    # la pica de pie delante del cuerpo, a la derecha, agarrada a dos manos
    r.trazo([(46, 76), (46, 6)], 3, MADERA, "pica")
    r.forma([(44, 9), (46, 0), (48, 9), (46, 11)], BRILLO, "pica_punta", suave=False)
    r.trazo([(43, 11), (49, 11)], 1, mezcla(ACERO, (40, 46, 50), 0.4), "pica_arandela")
    brazo(r, (47, 54), (54, 62), (46, 50), GRANATE, "brazo_d", ancho=9)
    mano(r, (46, 48), (54, 62), ACERO, "guantelete_d", ancho=3.2, guante=True)
    brazo(r, (13, 54), (20, 72), (43, 69), GRANATE, "brazo_i", ancho=9)
    mano(r, (46, 69), (20, 72), ACERO, "guantelete_i", ancho=3.2, guante=True)
    return r

if __name__ == "__main__":
    destino = sys.argv[1] if len(sys.argv) > 1 else CARPETA
    pal = paleta_brurland()
    os.makedirs(destino, exist_ok=True)
    ruta = os.path.join(destino, "piquero.png")
    guardar(piquero(), ruta, OJO)
    im = Image.open(ruta).convert("RGBA"); p = im.load()
    for y in range(H):
        for x in range(W):
            c = p[x, y]
            if not c[3] or c[:3] == OJO: continue
            p[x, y] = min(pal, key=lambda q: (q[0] - c[0]) ** 2 + (q[1] - c[1]) ** 2 + (q[2] - c[2]) ** 2) + (255,)
    im.save(ruta)
    print("ok", ruta)
