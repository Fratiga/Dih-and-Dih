"""Nikaalia, segunda pasada: cuerpos con anatomía. Primero el esqueleto (cuello, hombros, codos, muñecas) y encima la ropa.
Torso en V con trapecio y hombros redondos, brazos que nacen del hombro con bíceps y codo, manos con muñeca y nudillos,
cuello visible y posturas asimétricas. Las caras, sombreros y detalles vienen de nikaalia_retratos."""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from retrato_px import ESCALA, azar, Retrato, rampa, mezcla, hexc, guardar, hoja, W, H
import nikaalia_retratos as N
import nikaalia_dagas
from nikaalia_retratos import cara, nariz, boca, cejas, sombrero, solapas, cuello, volumen, resplandor, luz_borde, OJOS, PALIDA, PALIDA2, DEST, SP

# ---------------- anatomía ----------------
def torso(r, cx, cuello_y, hi, hd, ai, ad, color, pieza="torso", textura=None, estrecha=3, suave=True):
    """torso en V: el trapecio baja del cuello al hombro, el hombro se redondea y el costado se estrecha hacia abajo.
    hi/hd: altura de cada hombro (si no son iguales, la postura deja de ser simétrica); ai/ad: medio ancho a cada lado"""
    pts = [(cx - 4, cuello_y), (cx - ai + 5, hi), (cx - ai + 1, hi + 2), (cx - ai - 1, hi + 6), (cx - ai, hi + 12), (cx - ai + estrecha, H + 1),
           (cx + ad - estrecha, H + 1), (cx + ad, hd + 12), (cx + ad + 1, hd + 6), (cx + ad - 1, hd + 2), (cx + ad - 5, hd), (cx + 4, cuello_y)]
    return r.forma(pts, color, pieza, textura=textura, suave=suave)      # suave=False: con esquinas, sin forma de huevo

def pecho(r, pix, cx, y, ancho, color, f=0.3):
    """una línea suave que insinúa el pecho bajo la ropa"""
    for x in range(int(cx - ancho), int(cx + ancho) + 1):
        yy = int(round(y + ((x - cx) / ancho) ** 2 * 2))
        if (x, yy) in pix and r.px.get((x, yy), (0, ""))[1] in ("torso", "camisa", "traje", "abrigo"):
            r.pon(x, yy, mezcla(color, (20, 14, 22), f), "_pecho")

def brazo(r, hombro, codo, muneca, manga, pieza, ancho=6, puno=None):
    """el brazo nace del hombro: deltoides redondo, bíceps que se estrecha con una curva hacia fuera, el pico del codo
    y el antebrazo que se ensancha un poco antes de la muñeca"""
    rr = rampa(manga)
    r.bola(hombro[0], hombro[1], ancho * 0.5 + 0.4, ancho * 0.5 + 0.6, manga, pieza)          # el deltoides
    (hx, hy), (ex, ey), (wx, wy) = hombro, codo, muneca
    d = math.hypot(ex - hx, ey - hy) or 1
    nx, ny = -(ey - hy) / d, (ex - hx) / d
    if nx * ((hx + ex) / 2 - 30) < 0: nx, ny = -nx, -ny
    mid = ((hx + ex) / 2 + nx * 1.0, (hy + ey) / 2 + ny * 1.0)
    r.tramo(hombro, mid, ancho, rr[1], rr[3], pieza)
    r.tramo(mid, codo, ancho - 1, rr[1], rr[3], pieza)
    m2 = (ex + (wx - ex) * 0.6, ey + (wy - ey) * 0.6)
    r.tramo(codo, m2, ancho - 2, rr[1], rr[3], pieza)
    r.tramo(m2, muneca, ancho - 1, rr[1], rr[3], pieza)
    # el pico del codo, un píxel de sombra hacia fuera
    r.pon(ex + nx * (ancho / 2 - 0.5), ey + ny * (ancho / 2 - 0.5), rr[4], pieza)
    if puno:
        u = ((wx - ex) / (math.hypot(wx - ex, wy - ey) or 1), (wy - ey) / (math.hypot(wx - ex, wy - ey) or 1))
        p = (wx - u[0] * 1.0, wy - u[1] * 1.0)
        r.tramo((p[0] - u[1] * (ancho / 2), p[1] + u[0] * (ancho / 2)), (p[0] + u[1] * (ancho / 2), p[1] - u[0] * (ancho / 2)), 2, puno, mezcla(puno, (0, 0, 0), 0.25), pieza + "_puno")

def mano(r, centro, codo, piel, pieza, anillos=0, ancho=2.8, guante=False):
    """mano que agarra lo que pasa por 'centro': muñeca más fina que viene del antebrazo, puño más ancho, una raya entre los
    dedos cruzada al brazo, nudillos con luz y el pulgar por encima"""
    cx, cy = centro
    d = math.hypot(cx - codo[0], cy - codo[1]) or 1
    ux, uy = (cx - codo[0]) / d, (cy - codo[1]) / d
    vx, vy = -uy, ux
    rr = rampa(piel)
    r.tramo((cx - ux * 4.5, cy - uy * 4.5), (cx - ux * 2, cy - uy * 2), 2.6, rr[1], rr[3], pieza)          # la muñeca
    pts = [(cx - ux * 2.5 + vx * ancho, cy - uy * 2.5 + vy * ancho), (cx + ux * 2.2 + vx * (ancho + 0.3), cy + uy * 2.2 + vy * (ancho + 0.3)),
           (cx + ux * 2.8, cy + uy * 2.8), (cx + ux * 2.2 - vx * (ancho + 0.3), cy + uy * 2.2 - vy * (ancho + 0.3)), (cx - ux * 2.5 - vx * ancho, cy - uy * 2.5 - vy * ancho)]
    r.forma(pts, piel, pieza)
    osc = mezcla(piel, (20, 14, 20), 0.45)
    for t in (-1.6, -0.5, 0.6, 1.7): r.pon(cx + ux * 0.6 + vx * t, cy + uy * 0.6 + vy * t, osc, "_" + pieza + "_dedos")
    for t in (-1.2, 0.0, 1.2): r.pon(cx + ux * 2.2 + vx * t, cy + uy * 2.2 + vy * t, mezcla(piel, (255, 240, 220), 0.25), "_" + pieza + "_nudillos")
    r.pon(cx - ux * 1.2 + vx * (ancho + 0.2), cy - uy * 1.2 + vy * (ancho + 0.2), mezcla(piel, (255, 240, 220), 0.3), "_" + pieza + "_pulgar")
    for i in range(anillos): r.pon(cx + ux * 1.4 + vx * (-1.5 + i), cy + uy * 1.4 + vy * (-1.5 + i), (226, 186, 80), "_" + pieza + "_anillo")

def esqueleto(lista):
    """dibuja solo el esqueleto de palitos de una tropa (para revisarlo antes de vestirla)"""
    from PIL import Image, ImageDraw
    im = Image.new("RGBA", (W, H), (40, 36, 48, 255)); d = ImageDraw.Draw(im)
    for seg in lista:
        d.line(seg, fill=(230, 220, 200), width=1)
        for p in seg: d.point(p, fill=(255, 120, 80))
    return im

# ---------------- las tropas ----------------
def guerrero():
    """Matón: hombros anchos en V; el brazo izquierdo cae relajado separado del costado; el derecho, con el codo hacia fuera,
    agarra el tubo de plomo apoyado en el hombro."""
    r = Retrato(hexc(OJOS['guerrero'])); r.fuerte += ("tubo",)
    GAB = (96, 82, 66); MANGA = (116, 100, 80)
    t = torso(r, 30, 45, 48, 49, 22, 22, GAB, "torso", suave=False)
    for lado in (-1, 1):
        r.forma([(30 + lado * 2, 47), (30 + lado * 11, 50), (30 + lado * 8, 63), (30 + lado * 3, 71)], mezcla(GAB, (0, 0, 0), 0.15), "solapa%d" % lado, suave=False)
    r.forma([(27, 48), (33, 48), (31, 64), (29, 64)], (60, 54, 52), "jersey", suave=False)
    pecho(r, t, 30, 60, 9, GAB)
    cuello(r, 30, 39, 48, 7, PALIDA2)
    cp = cara(r, [(23, 21), (37, 20), (39, 29), (38, 39), (33, 44), (26, 44), (21, 39), (20, 29)], PALIDA2, sombra_y=25)
    for y in range(37, 44):
        for x in range(22, 39):
            if azar(x, y) < 0.35 and r.px.get((x, y), (0, ""))[1] == "cara": r.pon(x, y, mezcla(PALIDA2, (40, 34, 30), 0.45), "_barba")
    volumen(r, cp, PALIDA2, 34, (24, 34))
    r.ojos([(24, 29), (33, 29)], 2, estilo="fiero")
    cejas(r, [(23, 27), (24, 27), (25, 28), (33, 28), (34, 27), (35, 27)], (60, 46, 40))
    nariz(r, 29, 30, 34, PALIDA2, ancha=True); r.pon(28, 31, mezcla(PALIDA2, (0, 0, 0), 0.4), "_rasgo")
    boca(r, [(27, 39), (28, 39), (29, 39), (30, 38), (31, 38), (32, 39)], PALIDA2)
    r.pon(37, 32, (150, 70, 60), "_rasgo"); r.pon(37, 33, (150, 70, 60), "_rasgo")
    r.forma([(19, 24), (21, 16), (30, 13), (39, 15), (42, 21), (41, 25), (30, 24)], (74, 70, 64), "gorra")
    r.forma([(18, 24), (30, 23), (41, 25), (36, 27), (22, 27)], mezcla((74, 70, 64), (0, 0, 0), 0.3), "visera")
    # brazo izquierdo relajado, con el codo un poco abierto
    brazo(r, (9, 53), (6, 68), (9, 82), MANGA, "brazo_i", ancho=7)
    # el tubo, y el brazo derecho que lo agarra con el codo hacia fuera
    r.trazo([(36, 76), (44, 48), (52, 20)], 3, (164, 170, 182), "tubo")
    r.trazo([(43, 48), (51, 21)], 1, (214, 218, 226), "_brillo_tubo")
    brazo(r, (51, 53), (57, 68), (45, 62), MANGA, "brazo_d", ancho=7)
    mano(r, (42.5, 58), (57, 68), (206, 180, 160), "mano")
    return r, [[(30, 45), (30, 76)], [(9, 53), (51, 53)], [(9, 53), (6, 68), (9, 82)], [(51, 53), (57, 68), (45, 62)], [(30, 45), (30, 22)]]

def cazador():
    """Pistolero: hombros altos; el brazo de la pistola con el codo bajo, a la altura de la cintura, y el antebrazo que
    sube en diagonal hasta el pecho; el otro brazo cae junto al costado."""
    r = Retrato(hexc(OJOS['cazador'])); r.fuerte += ("canon", "llave", "culata", "pomo")
    TRAJE = (52, 50, 60); MANGA = (84, 80, 96)
    t = torso(r, 30, 46, 47, 47, 20, 20, TRAJE, suave=False)
    solapas(r, 30, 49, 64, 3, mezcla(TRAJE, (0, 0, 0), 0.2), corbata=(110, 40, 46))
    pecho(r, t, 30, 58, 8, TRAJE)
    cuello(r, 30, 40, 50, 4, PALIDA)
    cp = cara(r, [(24, 26), (36, 26), (37, 33), (35, 40), (31, 44), (28, 44), (25, 40), (23, 33)], PALIDA, sombra_y=32)
    volumen(r, cp, PALIDA, 36, (26, 33))
    r.ojos([(26, 32), (32, 32)], 2, estilo="entornado")
    nariz(r, 29, 34, 37, PALIDA)
    boca(r, [(25, 40), (26, 39), (27, 39), (28, 39), (29, 39), (30, 39), (31, 39), (32, 39), (33, 39), (34, 40)], PALIDA, 0.75)
    boca(r, [(29, 42), (30, 42)], PALIDA, 0.4)
    sombrero(r, 30, 27, 15, 9, 8, (46, 42, 50), inclina=1, banda=(84, 70, 60), curva=1)
    for x in range(17, 44):
        if (x, 26) in r.px and (x, 25) not in r.px: r.px[(x, 26)] = (mezcla(r.px[(x, 26)][0], (150, 144, 160), 0.5), r.px[(x, 26)][1])
    brazo(r, (11, 51), (8, 68), (11, 82), MANGA, "brazo_i", ancho=6)
    # el brazo de la pistola: codo bajo y el antebrazo sube en diagonal hasta el pecho
    brazo(r, (49, 51), (52, 73), (43, 60), MANGA, "brazo_d", ancho=6, puno=(196, 190, 178))
    # la pistola de rueda en la mano, con el cañón hacia arriba
    r.trazo([(41, 58), (44, 62), (45, 65)], 3, (150, 100, 58), "culata")
    r.bola(45.5, 66, 2, 2, (196, 170, 100), "pomo", grano=0)
    r.forma([(37, 50), (42, 49), (43, 56), (38, 57)], (170, 172, 182), "llave", suave=False)
    r.bola(40, 53, 2, 2, (214, 180, 100), "rueda", grano=0); r.pon(40, 53, (90, 70, 36), "rueda")
    r.trazo([(40, 51), (44.5, 39)], 3, (170, 172, 184), "canon")          # cañón corto de pistola, no de mosquete
    r.trazo([(39, 50), (43.5, 38)], 1, (232, 234, 240), "_brillo_canon")
    r.pon(44.5, 38, (24, 22, 26), "canon")
    mano(r, (41.5, 58), (52, 73), PALIDA, "mano")
    for (x, y) in [(45, 36), (46, 34), (45, 32), (47, 30)]: r.pon(x, y, (110, 106, 112), "_humo")
    return r, [[(30, 46), (30, 76)], [(11, 51), (49, 51)], [(11, 51), (8, 68), (11, 82)], [(49, 51), (52, 73), (43, 60)], [(30, 46), (30, 26)]]

def arcanista():
    """Alquimista: gnomo de las profundidades. Cabeza algo más chica, cuello a la vista, hombros bajos; el brazo con el codo
    en ángulo recto sube la mano hasta el pecho con el frasco, que tiñe de violeta lo que tiene cerca."""
    r = Retrato(hexc(OJOS['arcanista'])); r.fuerte += ("frasco",)
    GNO = (126, 128, 138); CUERO = (104, 70, 48); CAM = (96, 86, 96)
    t = torso(r, 30, 50, 54, 54, 19, 19, CAM, "torso")
    r.forma([(17, 76), (19, 60), (25, 57), (35, 57), (41, 60), (43, 76)], CUERO, "delantal",
            textura=lambda x, y, k, c: mezcla(c, (60, 40, 28), 0.5) if azar(x, y) < 0.05 else None)
    for (x, y) in [(22, 60), (38, 60)]: r.bola(x, y, 1, 1, (170, 140, 80), "_hebilla%d" % x, grano=0)
    r.trazo([(22, 59), (26, 51)], 1, CUERO, "_correa1"); r.trazo([(38, 59), (34, 51)], 1, CUERO, "_correa2")
    cuello(r, 30, 42, 53, 4, GNO)
    # la cabeza, al 85 %, con la barbilla en su sitio
    r.zoom = (30, 46, 0.85)
    r.forma([(18, 32), (8, 26), (11, 34), (18, 38)], GNO, "oreja_i"); r.forma([(42, 32), (52, 25), (49, 34), (42, 38)], GNO, "oreja_d")
    cp = cara(r, [(21, 22), (30, 17), (39, 22), (42, 31), (39, 41), (32, 47), (27, 47), (21, 41), (18, 31)], GNO)
    for x in range(25, 35): r.pon(x, 23 + (1 if x in (25, 34) else 0), mezcla(GNO, (0, 0, 0), 0.25), "_arruga")
    for x in range(18, 43): r.pon(x, 29, (60, 46, 34), "_correa_gafas")
    for cx in (25, 35):
        r.bola(cx, 30, 3.5, 3, [(120, 100, 140), (80, 66, 100), (50, 40, 66), (36, 28, 48), (26, 20, 34)], "lente%d" % cx, grano=0)
        r.pon(cx - 2, 28, (180, 170, 190), "lente%d" % cx)
    nariz(r, 29, 33, 38, GNO, ancha=True)
    boca(r, [(26, 43), (27, 43), (28, 42), (31, 42), (32, 43), (33, 43)], GNO)
    r.zoom = None
    volumen(r, {(round(30 + (x - 30) * 0.85), round(46 + (y - 46) * 0.85)) for (x, y) in cp}, GNO, 36, (26, 34))
    r.ojos([(25, 31), (33, 31)], 2, estilo="abierto")
    brazo(r, (12, 57), (9, 72), (12, 84), CAM, "brazo_i", ancho=6)
    # el brazo del frasco: el codo en ángulo recto y la mano a la altura del pecho
    brazo(r, (48, 57), (52, 72), (43, 66), CAM, "brazo_d", ancho=6)
    r.trazo([(50, 70), (54, 73)], 2, (150, 138, 150), "remango")
    r.forma([(38, 52), (42, 52), (44, 59), (42, 63), (38, 63), (36, 59)], [(230, 200, 255), (180, 130, 240), (130, 80, 200), (90, 50, 150), (60, 30, 100)], "frasco")
    r.forma([(39, 48), (41, 48), (41, 52), (39, 52)], (120, 90, 60), "tapon", suave=False)
    r.pon(38, 55, (240, 230, 255), "frasco")
    mano(r, (40.5, 63), (52, 72), GNO, "mano", ancho=2.4)
    resplandor(r, 40, 57, 17, (170, 110, 240), 0.45, salvo=("frasco", "tapon"))
    return r, [[(30, 50), (30, 76)], [(12, 57), (48, 57)], [(12, 57), (9, 72), (12, 84)], [(48, 57), (52, 72), (43, 66)], [(30, 50), (30, 26)]]

def paladin():
    """Guardaespaldas: trapecio enorme, hombros anchos y cintura algo más estrecha; agarra la puerta con el codo flexionado;
    el otro brazo cuelga separado del costado."""
    r = Retrato(hexc(OJOS['paladin'])); r.fuerte += ("puerta",)
    ABR = (58, 52, 56); PIEL = (184, 150, 130); MANGA = (78, 70, 76)
    t = torso(r, 30, 38, 40, 40, 24, 24, ABR, "torso", estrecha=5)
    r.forma([(21, 45), (39, 45), (42, 58), (39, 76), (21, 76), (18, 58)], (110, 112, 120), "peto",
            textura=lambda x, y, k, c: (150, 152, 160) if x == 29 else ((70, 72, 80) if x == 30 or y == 66 else None))
    for (x, y) in [(22, 47), (38, 47)]: r.pon(x, y, (180, 170, 140), "_remache")
    cuello(r, 30, 33, 42, 9, PIEL)
    cp = cara(r, [(24, 15), (32, 13), (38, 17), (40, 26), (38, 35), (32, 39), (26, 39), (21, 34), (20, 25)], PIEL)
    volumen(r, cp, PIEL, 29, (24, 34))
    for (x, y) in [(28, 32), (29, 32), (30, 32), (31, 32)]: r.pon(x, y, mezcla(PIEL, (20, 14, 22), 0.3), "_vol")
    r.ojos([(24, 25), (33, 25)], 2, estilo="sereno")
    cejas(r, [(23, 23), (24, 23), (25, 23), (26, 23), (33, 23), (34, 23), (35, 23), (36, 23)], mezcla(PIEL, (0, 0, 0), 0.5))
    nariz(r, 29, 26, 30, PIEL, ancha=True)
    boca(r, [(26, 34), (27, 34), (28, 34), (29, 34), (30, 34), (31, 34), (32, 34)], PIEL)
    for (x, y) in [(35, 20), (35, 21), (34, 22), (34, 24), (34, 27), (35, 28), (35, 29)]: r.pon(x, y, (170, 110, 100), "_cicatriz")
    # el brazo de la puerta va detrás de ella; la mano agarra el canto por delante
    brazo(r, (8, 45), (4, 62), (16, 63), MANGA, "brazo_i", ancho=8)
    r.forma([(0, 48), (17, 46), (18, 76), (0, 76)], (96, 62, 42), "puerta", suave=False,
            textura=lambda x, y, k, c: (150, 110, 70) if x in (0, 1) or y in (47, 48) else ((50, 30, 20) if x in (16, 17) else None))
    r.forma([(3, 51), (14, 50), (14, 59), (3, 60)], (30, 30, 40), "ventanilla", suave=False)
    for (x, y) in [(5, 53), (6, 52), (7, 53)]: r.pon(x, y, (110, 120, 140), "_reflejo")
    r.bola(8.5, 67, 3, 3, (150, 60, 120), "_emblema", grano=0); r.pon(8, 67, (220, 180, 90), "_emblema"); r.pon(9, 67, (220, 180, 90), "_emblema")
    mano(r, (17, 62), (4, 62), PIEL, "mano", ancho=3)
    # el otro brazo cuelga, con aire entre él y el costado
    brazo(r, (52, 45), (57, 62), (56, 80), MANGA, "brazo_d", ancho=8)
    return r, [[(30, 38), (30, 76)], [(8, 45), (52, 45)], [(8, 45), (4, 62), (16, 63)], [(52, 45), (57, 62), (56, 80)], [(30, 38), (30, 14)]]

def picaro():
    """Sicario: fibroso y estrecho de hombros, encogido bajo una capucha ajustada, con brazos finos y largos. La bufanda le tapa
    la cara; con la mano enguantada sostiene el estilete ante el pecho: la hoja sale casi vertical por encima del puño
    (perpendicular al antebrazo, sin forzar la muñeca), con la guarda encima y el pomo debajo."""
    r = Retrato(hexc(OJOS['picaro'])); r.fuerte += ("hoja", "guarda", "guante")
    CAP = (48, 44, 54); BUF = (110, 46, 58); MANGA = (70, 64, 78); GUANTE = (132, 98, 70); ORO_G = (222, 184, 104)
    r.forma([(17, 76), (18, 60), (22, 52), (30, 49), (38, 52), (42, 60), (43, 76)], CAP, "torso")
    r.forma([(20, 31), (22, 15), (30, 10), (38, 15), (40, 31), (41, 46), (30, 50), (19, 46)], CAP, "capucha")
    cara(r, [(24, 24), (36, 24), (37, 33), (30, 39), (23, 33)], PALIDA, sombra_y=27)
    r.ojos([(25, 30), (32, 30)], 2, estilo="astuto")
    cejas(r, [(24, 28), (25, 28), (26, 29), (32, 29), (33, 28), (34, 28)], (40, 30, 34))
    r.forma([(21, 34), (30, 32), (39, 34), (40, 42), (35, 47), (25, 47), (20, 42)], BUF, "bufanda",
            textura=lambda x, y, k, c: mezcla(c, (0, 0, 0), 0.3) if y in (38, 43) else None)
    r.forma([(34, 46), (39, 46), (40, 66), (35, 66)], BUF, "bufanda_cae", textura=lambda x, y, k, c: (190, 170, 120) if y in (62, 64) else None)
    # el brazo derecho cuelga, fino
    brazo(r, (40, 54), (44, 68), (42, 84), MANGA, "brazo_d", ancho=4)
    # el izquierdo: codo abajo y hacia fuera, la mano ante el pecho con el estilete
    brazo(r, (20, 54), (13, 68), (21, 62), MANGA, "brazo_i", ancho=4)
    r.trazo([(22, 56), (20.5, 47), (19.5, 40)], lambda t: 2 if t < 0.75 else 1, (226, 226, 236), "hoja")
    for y in range(42, 55): r.pon(19.5 + (56 - y) * 0.1, y, (250, 250, 255), "hoja")
    r.trazo([(18, 56), (26, 56)], 2, ORO_G, "guarda")
    mano(r, (22.5, 59.5), (13, 68), GUANTE, "guante", ancho=2.4)
    r.pon(23, 63, ORO_G, "_pomo"); r.pon(24, 63, ORO_G, "_pomo")
    return r, [[(30, 46), (30, 76)], [(20, 54), (40, 54)], [(20, 54), (13, 68), (21, 62)], [(40, 54), (44, 68), (42, 84)], [(30, 46), (30, 24)]]

def capo():
    """Capo: pecho con volumen bajo el traje de raya, abrigo sobre los hombros; el brazo con el codo fuera y un antebrazo
    largo que sube hasta el pomo del bastón."""
    r = Retrato(hexc(OJOS['capo']))
    RAYA = (64, 60, 72); ABR = (96, 84, 74); PIEL = (190, 162, 140); MANGA = (84, 80, 94)
    # el abrigo echado por encima, más ancho que los hombros
    r.forma([(0, 76), (1, 54), (8, 46), (20, 44), (40, 44), (52, 46), (59, 54), (60, 76)], ABR, "abrigo")
    t = torso(r, 30, 46, 49, 49, 17, 17, RAYA, "traje", suave=False,
              textura=lambda x, y, k, c: mezcla(c, (170, 166, 176), 0.35) if int(math.floor((x - 30) * 40 / (y - 4) + 0.5)) % 4 == 0 else None)
    solapas(r, 30, 50, 62, 3, mezcla(RAYA, (0, 0, 0), 0.2), corbata=(160, 120, 60))
    pecho(r, t, 30, 58, 10, RAYA, 0.4)
    r.bola(20, 56, 1.5, 1.5, (190, 60, 70), "_clavel", grano=0)
    cuello(r, 30, 40, 50, 5, PIEL)
    cp = cara(r, [(23, 21), (36, 20), (39, 28), (38, 38), (34, 45), (27, 46), (22, 41), (21, 30)], PIEL)
    volumen(r, cp, PIEL, 35, (25, 34))
    for (x, y) in [(28, 37), (29, 37), (30, 37)]: r.pon(x, y, mezcla(PIEL, (20, 14, 22), 0.3), "_vol")
    r.ojos([(25, 30), (33, 30)], 2, estilo="astuto")
    cejas(r, [(24, 28), (25, 27), (26, 27), (27, 28), (32, 28), (33, 27), (34, 27), (35, 28)], (50, 40, 36))
    nariz(r, 29, 31, 36, PIEL)
    boca(r, [(26, 40), (27, 41), (28, 41), (29, 41), (30, 41), (31, 41), (32, 40)], PIEL)
    r.pon(31, 41, (230, 190, 90), "_diente")
    r.forma([(21, 27), (21, 20), (27, 16), (35, 16), (40, 21), (40, 27), (38, 22), (33, 21), (28, 22), (24, 23)], (36, 32, 34), "pelo",
            textura=lambda x, y, k, c: (96, 92, 98) if (y == 18 and 24 <= x <= 33) or (y == 19 and 33 <= x <= 36) else ((150, 146, 150) if (x <= 22 or x >= 39) and y > 22 else None))
    r.trazo([(50, 76), (50, 44)], 2, (40, 30, 28), "baston")
    r.bola(50, 42, 2.5, 2, (190, 190, 200), "pomo", grano=0)
    brazo(r, (44, 53), (54, 71), (50, 52), MANGA, "brazo", ancho=6, puno=(200, 194, 182))
    mano(r, (50, 47.5), (54, 71), PIEL, "mano", anillos=1)
    return r, [[(30, 46), (30, 76)], [(16, 53), (44, 53)], [(44, 53), (54, 71), (50, 52)], [(30, 46), (30, 22)]]

def sicario():
    """Sicario de la familia: duergar. El abrigo en grises para que se lea el hombro y el codo; el brazo con el codo fuera
    y el cuchillo fino al revés, saliendo de la manga."""
    r = Retrato(hexc(OJOS['sicario'])); r.fuerte += ("cuchillo",)
    PIEL = (150, 144, 146); ABR = (54, 52, 60); MANGA = (84, 80, 92)
    torso(r, 30, 44, 47, 48, 22, 22, ABR, "torso", suave=False)
    r.forma([(12, 50), (14, 34), (20, 30), (22, 48)], ABR, "cuello_i"); r.forma([(48, 50), (46, 34), (40, 30), (38, 48)], ABR, "cuello_d")
    cp = cara(r, [(20, 24), (30, 21), (40, 24), (42, 32), (39, 40), (21, 40), (18, 32)], PIEL)
    volumen(r, cp, PIEL, 34, (24, 35), menton=False)
    nariz(r, 29, 32, 36, PIEL, ancha=True)
    r.forma([(20, 37), (30, 39), (40, 37), (40, 46), (34, 52), (26, 52), (20, 46)], (106, 102, 108), "barba",
            textura=lambda x, y, k, c: mezcla(c, (40, 38, 44), 0.35) if x % 3 == 0 and y > 41 else None)
    for cx in (26, 34):
        r.trazo([(cx, 50), (cx, 58), (cx + (1 if cx > 30 else -1), 64)], 3, (106, 102, 108), "trenza%d" % cx)
        r.trazo([(cx - 2, 57), (cx + 2, 57)], 1, (150, 150, 160), "anilla%d" % cx)
    boca(r, [(27, 41), (28, 41), (29, 41), (30, 41), (31, 41), (32, 41)], (106, 102, 108), 0.6)
    r.forma([(19, 26), (20, 17), (30, 12), (40, 17), (41, 26), (30, 24)], (70, 52, 50), "gorro",
            textura=lambda x, y, k, c: mezcla(c, (30, 20, 20), 0.35) if x % 3 == 0 else None)
    r.forma([(18, 27), (30, 24), (42, 27), (41, 29), (19, 29)], (86, 64, 60), "vuelta")
    r.ojos([(23, 32), (34, 32)], 2, estilo="entornado")
    cejas(r, [(22, 30), (23, 30), (24, 30), (25, 30), (26, 31), (33, 31), (34, 30), (35, 30), (36, 30), (37, 30)], (80, 76, 80))
    brazo(r, (10, 52), (6, 68), (9, 84), MANGA, "brazo_i", ancho=7)
    brazo(r, (50, 52), (57, 68), (48, 64), MANGA, "brazo_d", ancho=7)
    r.trazo([(46, 60), (41, 49)], 2, (226, 226, 236), "cuchillo")
    r.pon(41, 48, (255, 255, 255), "cuchillo")
    mano(r, (46, 62), (57, 68), (70, 62, 68), "guante")
    return r, [[(30, 44), (30, 76)], [(10, 52), (50, 52)], [(10, 52), (6, 68), (9, 84)], [(50, 52), (57, 68), (48, 64)], [(30, 44), (30, 24)]]

def matasanos():
    """Matasanos: fungril. La bata cae con pliegues sobre el cuerpo; el hombro baja y el codo se dobla hacia delante
    para sostener el maletín por el asa."""
    r = Retrato(hexc(OJOS['matasanos']))
    SETA = (120, 90, 120); CARNE = (176, 168, 156); CIAN = (120, 200, 210); ABR = (54, 50, 62); MANGA = (78, 72, 88)
    torso(r, 30, 48, 51, 52, 20, 20, ABR, "torso")
    r.forma([(19, 76), (21, 55), (30, 51), (39, 55), (41, 76)], (200, 196, 186), "bata")
    for y in (60, 67, 74): r.pon(30, y, (120, 116, 110), "_boton")
    r.trazo([(30, 52), (30, 76)], 1, (150, 146, 140), "_raya_bata")
    for (a, b, c) in [((24, 56), (23, 66), (25, 76)), ((36, 57), (37, 67), (35, 76)), ((27, 63), (26, 70), (27, 76))]:
        r.trazo([a, b, c], 1, (156, 152, 144), "_pliegue%d" % a[0])
    r.forma([(25, 36), (35, 36), (36, 52), (24, 52)], CARNE, "tallo", textura=lambda x, y, k, c: mezcla(c, (100, 94, 90), 0.3) if x % 3 == 0 else None)
    cara(r, [(23, 28), (37, 28), (38, 36), (33, 44), (27, 44), (22, 36)], CARNE)
    r.ojos([(25, 34), (32, 34)], 2, gesto=False)
    boca(r, [(28, 40), (29, 40), (30, 40), (31, 40)], CARNE, 0.4)
    r.forma([(6, 32), (10, 20), (20, 12), (30, 10), (40, 12), (50, 20), (54, 32), (44, 30), (30, 29), (16, 30)], SETA, "sombrero",
            textura=lambda x, y, k, c: CIAN if any((x - a) ** 2 + (y - b) ** 2 < 3 for (a, b) in [(18, 18), (30, 14), (40, 20), (24, 24), (46, 26), (12, 26)]) else None)
    for x in range(10, 51, 2): r.pon(x, 31, mezcla(SETA, (255, 230, 220), 0.25), "_lamina")
    luz_borde(r, ("sombrero",), (220, 200, 220), 0.5)
    for (x, y) in [(6, 38), (52, 36), (4, 44), (55, 46)]: r.pon(x, y, CIAN, "_espora")
    brazo(r, (11, 55), (8, 70), (11, 84), MANGA, "brazo_i", ancho=6)
    # el maletín cuelga del asa; la mano lo sujeta con el codo adelantado
    r.forma([(33, 64), (52, 62), (53, 76), (34, 76)], (36, 30, 32), "maletin",
            textura=lambda x, y, k, c: (170, 150, 90) if (y in (66, 67) and x in (42, 43)) else None)
    r.trazo([(38, 63), (40, 59), (46, 59), (48, 62)], 1, (60, 50, 50), "asa")
    brazo(r, (49, 55), (53, 70), (46, 63), MANGA, "brazo_d", ancho=6, puno=(200, 196, 186))
    mano(r, (43.5, 59.5), (53, 70), CARNE, "mano")
    return r, [[(30, 48), (30, 76)], [(11, 55), (49, 55)], [(11, 55), (8, 70), (11, 84)], [(49, 55), (53, 70), (46, 63)], [(30, 48), (30, 28)]]

def lider():
    """El Don: contrapposto (un hombro más alto y la cabeza un poco ladeada); los brazos, largos, salen del abrigo de pieles
    y juntan las manos con anillos."""
    r = Retrato(hexc(OJOS['lider']))
    PIEL = (186, 156, 140); PIEL_ABR = (120, 100, 80); TRAJE = (40, 36, 44); MANGA = (70, 64, 78)
    t = torso(r, 30, 44, 45, 48, 24, 24, TRAJE, "torso")
    solapas(r, 30, 47, 61, 3, mezcla(TRAJE, (0, 0, 0), 0.2), corbata=(120, 30, 40))
    piel_tex = lambda x, y, k, c: mezcla(c, (60, 48, 38), 0.45) if azar(x, y) < 0.3 else (mezcla(c, (220, 200, 170), 0.25) if azar(x + 3, y) < 0.12 else None)
    r.forma([(1, 76), (1, 50), (6, 42), (16, 41), (22, 49), (19, 62), (12, 76)], PIEL_ABR, "pieles_i", textura=piel_tex)
    r.forma([(59, 76), (59, 53), (54, 45), (44, 44), (38, 52), (41, 64), (48, 76)], PIEL_ABR, "pieles_d", textura=piel_tex)
    r.trazo([(24, 54), (30, 58), (36, 54)], 1, (220, 180, 80), "_cadena")
    r.off = (1, 0)
    cuello(r, 30, 38, 46, 8, PIEL)
    cp = cara(r, [(22, 22), (38, 22), (41, 30), (41, 40), (36, 47), (24, 47), (19, 40), (19, 30)], PIEL, sombra_y=24)
    for x in range(23, 38): r.pon(x, 44, mezcla(PIEL, (0, 0, 0), 0.25), "_papada")
    nariz(r, 29, 31, 36, PIEL, ancha=True)
    boca(r, [(26, 40), (27, 40), (28, 41), (29, 41), (30, 41), (31, 41), (32, 40), (33, 40)], PIEL)
    r.trazo([(32, 41), (38, 43)], 2, (110, 74, 50), "puro"); r.pon(39, 43, (240, 140, 60), "_brasa")
    for (x, y) in [(40, 41), (41, 39), (40, 37), (42, 35)]: r.pon(x, y, (120, 116, 120), "_humo")
    sombrero(r, 30, 25, 14, 8, 9, (50, 46, 50), banda=(120, 100, 70), inclina=1)
    r.ojos([(24, 30), (33, 30)], 2, gesto=False)
    for (x, y) in [(24, 29), (25, 29), (33, 29), (34, 29)]: r.pon(x, y, mezcla(PIEL, (0, 0, 0), 0.4), "_parpado")
    r.off = (0, 0)
    volumen(r, {(x + 1, y) for (x, y) in cp}, PIEL, 35, (25, 35))
    # los brazos salen de entre las pieles, con el codo abajo, y las manos se juntan delante
    brazo(r, (12, 52), (14, 72), (25, 67), MANGA, "brazo_i", ancho=7, puno=PIEL_ABR)
    brazo(r, (48, 55), (46, 74), (36, 67), MANGA, "brazo_d", ancho=7, puno=PIEL_ABR)
    mano(r, (28.5, 66), (14, 72), PIEL, "mano_i", anillos=3, ancho=3)
    mano(r, (32.5, 64), (46, 74), PIEL, "mano_d", anillos=3, ancho=3)
    return r, [[(30, 44), (30, 76)], [(12, 52), (48, 55)], [(12, 52), (14, 72), (25, 67)], [(48, 55), (46, 74), (36, 67)], [(31, 44), (31, 22)]]

def piquero():
    """Matón de la vara: torso girado a tres cuartos (el hombro de delante más ancho), cabeza ladeada,
    una mano alta en la vara y la otra cruzando el cuerpo para agarrarla más abajo."""
    r = Retrato(hexc(OJOS['piquero'])); r.fuerte += ("vara",)
    PIEL = (200, 168, 146); CHAL = (84, 66, 52); MADERA = (118, 86, 56); CAMISA = (150, 140, 120)
    t = torso(r, 28, 47, 48, 53, 18, 24, CAMISA, "torso", suave=False)
    r.forma([(11, 76), (12, 58), (19, 51), (25, 61), (23, 76)], CHAL, "chaleco_i"); r.forma([(52, 76), (50, 61), (40, 54), (33, 63), (35, 76)], CHAL, "chaleco_d")
    pecho(r, t, 29, 60, 8, CAMISA)
    VX = 15
    r.trazo([(VX, 76), (VX + 1, 3)], 3, MADERA, "vara")
    for y in range(3, 76):
        x = VX + (76 - y) / 73
        if azar(VX, y) < 0.25: r.pon(x, y, mezcla(MADERA, (40, 26, 16), 0.45), "_veta")
        r.pon(x - 1, y, mezcla(MADERA, (230, 200, 160), 0.3), "_veta_luz")
    for y in (20, 52): r.pon(VX + 0.7, y, (50, 32, 20), "_nudo")
    for y in range(5, 26, 4): r.pon(VX - 2.5, y, (200, 200, 206), "_clavo"); r.pon(VX + 3.5, y + 2, (200, 200, 206), "_clavo")
    r.off = (-1, 1)
    cuello(r, 30, 40, 50, 6, PIEL)
    r.forma([(18, 28), (15, 31), (18, 35)], PIEL, "oreja_i"); r.forma([(42, 28), (45, 31), (42, 35)], PIEL, "oreja_d")
    cp = cara(r, [(22, 20), (30, 15), (38, 19), (41, 28), (39, 38), (34, 44), (26, 44), (21, 38), (19, 28)], PIEL)
    for (x, y) in [(x, y) for x in range(21, 40) for y in range(16, 24) if azar(x, y) < 0.12]:
        if r.px.get((x - 1, y + 1), (0, ""))[1] == "cara": r.pon(x, y, mezcla(PIEL, (50, 40, 36), 0.3), "_rapado")
    for (x, y) in [(37, 22), (38, 23), (39, 24), (38, 25), (37, 26), (39, 26)]: r.pon(x, y, (60, 70, 90), "_tatuaje")
    r.ojos([(24, 28), (32, 28)], 2, estilo="alerta")
    cejas(r, [(23, 26), (24, 26), (25, 26), (32, 26), (33, 26), (34, 25)], mezcla(PIEL, (0, 0, 0), 0.45))
    r.forma([(20, 33), (30, 32), (40, 33), (40, 39), (34, 45), (26, 45), (20, 39)], (130, 60, 50), "panuelo",
            textura=lambda x, y, k, c: mezcla(c, (40, 20, 20), 0.35) if (x % 4 == 0 or y % 4 == 0) else None)
    r.forma([(40, 33), (45, 36), (43, 40), (40, 38)], (130, 60, 50), "nudo")
    r.off = (0, 0)
    volumen(r, {q for q in {(x - 1, y + 1) for (x, y) in cp} if r.px.get(q, (0, ""))[1] == "cara"}, PIEL, 30, (23, 31), menton=False)
    # mano alta: el brazo de atrás sube doblado hasta la vara
    brazo(r, (12, 52), (8, 64), (VX + 1, 46), CAMISA, "brazo_i", ancho=6)
    mano(r, (VX + 0.6, 44), (8, 64), PIEL, "mano_i")
    # mano baja: el brazo de delante cruza el cuerpo
    brazo(r, (49, 56), (40, 74), (VX + 3, 66), CAMISA, "brazo_d", ancho=7)
    mano(r, (VX + 0.3, 64.5), (40, 74), PIEL, "mano_d")
    return r, [[(28, 47), (29, 76)], [(12, 52), (49, 56)], [(12, 52), (8, 64), (16, 46)], [(49, 56), (40, 74), (18, 66)], [(29, 47), (29, 22)]]

def caballo_ebano(r):
    """pinta en el retrato el caballo del Jinete de Brurland (cabeza, crin y cuello) recoloreado en negro ébano"""
    from collections import deque
    from PIL import Image
    ref = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "referencias", "caballo_brurland.png")).convert("RGBA")
    p = ref.load(); Wr, Hr = ref.size
    clase = lambda c: "." if c[3] == 0 else ("k" if max(c[:3]) < 36 else ("H" if c[0] - c[2] > 18 else "o"))
    # el caballo: la mancha de píxeles pardos que contiene la mejilla, y su contorno oscuro (crin incluida)
    caballo = set(); cola = deque([(40, 40)])
    while cola:
        q = cola.popleft()
        if q in caballo or not (0 <= q[0] < Wr and 11 <= q[1] < Hr) or clase(p[q]) != "H": continue
        if q[0] < 15: continue
        caballo.add(q); x, y = q
        cola.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    for _ in range(3):   # el contorno y la crin: los oscuros pegados al caballo
        borde = {(x + dx, y + dy) for (x, y) in caballo for (dx, dy) in ((1, 0), (-1, 0), (0, 1), (0, -1))}
        caballo |= {q for q in borde if 0 <= q[0] < Wr and 0 <= q[1] < Hr and clase(p[q]) == "k" and (q[0] >= 40 or _ == 0)}
    # los ojos/brillos claros dentro de la cabeza
    caballo |= {(x, y) for (x, y) in [(35, 30), (37, 30), (36, 31)] if clase(p[(x, y)]) == "o"}
    for (x, y) in caballo:
        c = p[(x, y)]; L = (c[0] * 3 + c[1] * 4 + c[2]) / 8
        if clase(c) == "o":                      # el brillo del ojo
            col = (226, 222, 236)
        elif clase(c) == "k":
            col = (18, 14, 22)
        else:
            interior = all(0 <= x + dx < Wr and 0 <= y + dy < Hr and clase(p[(x + dx, y + dy)]) == "H" for (dx, dy) in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            if c[0] - c[2] <= 40 and interior and x < 47:      # las correas de la cabezada: cuero
                col = (170, 120, 70)
            else:
                v = max(0.0, (L - 30) / 90.0)                  # 0 en la sombra, 1 en la luz
                col = (int(26 + v * 62), int(22 + v * 58), int(32 + v * 74))      # negro ébano: la luz no pasa de un gris azulado oscuro
        r.pon(x, y, col, "cabeza_caballo")

def jinete():
    """Correo nocturno: hombros marcados bajo la capa, cuello a la vista entre la barbilla y la capa (el hocico del caballo
    termina antes), y el brazo con el codo abajo que sube el farol junto a la cara."""
    r = Retrato(hexc(OJOS['jinete'])); r.fuerte += ("cabeza_caballo", "hocico", "farol")
    CAPA = (92, 72, 58); MANGA = (128, 104, 84)
    torso(r, 24, 46, 48, 48, 20, 20, CAPA, "torso", suave=False)
    r.trazo([(24, 48), (24, 54)], 2, (150, 130, 80), "_broche")
    cuello(r, 23, 38, 48, 4, PALIDA)
    r.forma([(15, 47), (22, 44), (29, 47), (22, 51)], (170, 160, 146), "cuello_camisa")
    cara(r, [(17, 22), (30, 21), (31, 30), (29, 37), (24, 41), (19, 37), (16, 30)], PALIDA, sombra_y=25)
    r.ojos([(19, 29)], 2, gesto=False)
    cejas(r, [(18, 27), (19, 27), (20, 27)], (50, 40, 40))
    boca(r, [(20, 36), (21, 36), (22, 36)], PALIDA)
    r.forma([(8, 24), (16, 14), (24, 12), (32, 13), (38, 22), (30, 20), (24, 24), (16, 22)], (40, 36, 44), "tricornio")
    r.trazo([(10, 23), (24, 24), (36, 21)], 1, (140, 120, 80), "_ribete")
    # el caballo: la forma del caballo del Jinete de Brurland del usuario (referencias/caballo_brurland.png), pasada a negro
    # ébano según la luminosidad de cada píxel; las correas de la cabezada en cuero y el brillo del ojo se conservan
    caballo_ebano(r)
    r.trazo([(24, 50), (30, 54), (36, 58)], 1, (150, 108, 66), "riendas")
    # el farol, alzado junto a la cara con el codo abajo
    brazo(r, (6, 52), (4, 70), (11, 57), MANGA, "brazo", ancho=6)
    r.trazo([(11, 53), (11, 56)], 1, (100, 90, 80), "_asa_farol")
    # el farol encendido: cristal con la luz cálida dentro, más clara en el centro
    r.forma([(8, 56), (14, 56), (14, 64), (8, 64)], (70, 66, 60), "farol", suave=False,
            textura=lambda x, y, k, c: ((255, 226, 150) if 10 <= x <= 12 and 59 <= y <= 61 else (226, 160, 70)) if 9 <= x <= 13 and 57 <= y <= 63 else None)
    mano(r, (11, 52), (4, 70), (120, 90, 64), "guante")
    # el otro brazo: con el codo abajo, la mano sujeta las riendas que bajan desde el bocado del caballo
    brazo(r, (41, 52), (47, 69), (38, 62), MANGA, "brazo_d", ancho=6)
    mano(r, (36, 58.5), (47, 69), (120, 90, 64), "guante_d")
    return r, [[(24, 46), (24, 76)], [(6, 52), (41, 52)], [(6, 52), (4, 70), (11, 57)], [(41, 52), (47, 69), (38, 62)], [(24, 46), (24, 22)]]

def ottavio():
    """Doña Ottavia (inspirada en Wraith): escote limpio, el hombro derecho bien marcado; el brazo sube desde el hombro,
    dobla el codo y levanta las cartas junto a la cara. La otra mano, en el bolsillo."""
    r = Retrato(hexc(OJOS['heroe:ottavio']))
    ABR = (34, 30, 40); CAMISA = (224, 212, 228); PIEL = (150, 104, 80); MEL = (30, 22, 28); ROSA = (222, 76, 170)
    ORO_M = (196, 150, 70); NEGRO_S = (30, 26, 34); MANGA = (62, 56, 70)
    torso(r, 30, 46, 50, 49, 20, 20, ABR, "torso",
          textura=lambda x, y, k, c: mezcla(c, (110, 100, 120), 0.3) if x % 4 == 1 and y > 52 and (x < 18 or x > 42) else None)
    r.forma([(17, 76), (19, 55), (30, 50), (41, 55), (43, 76)], CAMISA, "camisa")
    for (a, b) in [((23, 54), (22, 76)), ((37, 54), (38, 76))]: r.trazo([a, b], 1, (52, 42, 60), "_tirante%d" % a[0])
    r.forma([(1, 76), (3, 60), (10, 52), (17, 54), (19, 76)], MEL, "melena_cae")
    cuello(r, 30, 40, 50, 4, PIEL)
    r.forma([(24, 51), (14, 34), (18, 33), (27, 45)], CAMISA, "cuello_i", suave=False)
    r.forma([(36, 51), (46, 34), (42, 33), (33, 45)], CAMISA, "cuello_d", suave=False)
    r.forma([(24, 47), (30, 50), (24, 53)], ROSA, "pajarita_i", suave=False); r.forma([(36, 47), (30, 50), (36, 53)], ROSA, "pajarita_d", suave=False)
    r.bola(30, 50, 1.5, 1.5, mezcla(ROSA, (0, 0, 0), 0.2), "nudo", grano=0)
    r.forma([(17, 24), (43, 24), (45, 44), (38, 47), (37, 30), (23, 30), (21, 47), (15, 44)], MEL, "melena")
    cp = cara(r, [(24, 22), (36, 22), (38, 29), (37, 36), (33, 42), (28, 43), (24, 38), (22, 30)], PIEL, sombra_y=24)
    cejas(r, [(31, 27), (32, 26), (33, 26), (34, 27), (35, 27)], (30, 20, 24))
    nariz(r, 29, 30, 35, PIEL)
    for (x, y) in [(27, 38), (28, 38), (29, 38), (30, 38), (31, 38), (28, 39), (29, 39), (30, 39)]: r.pon(x, y, (80, 36, 58), "_labios")
    r.pon(35, 33, mezcla(PIEL, (0, 0, 0), 0.3), "_pomulo"); r.pon(36, 34, mezcla(PIEL, (0, 0, 0), 0.3), "_pomulo")
    r.forma([(19, 22), (31, 22), (29, 26), (27, 31), (26, 36), (23, 40), (19, 35)], MEL, "mechon",
            textura=lambda x, y, k, c: mezcla(c, (110, 80, 110), 0.4) if (x + y) % 7 == 0 and y < 34 else None)
    r.ojos([(32, 29)], 2, gesto=False)
    r.forma([(20, 21), (21, 13), (25, 10), (30, 12), (35, 10), (39, 13), (40, 21)], NEGRO_S, "copa")
    r.forma([(8, 25), (19, 20), (41, 19), (52, 17), (50, 21), (40, 23), (22, 25), (11, 27)], NEGRO_S, "ala")
    for x in range(20, 41): r.pon(x, 18, ROSA, "_cinta"); r.pon(x, 19, mezcla(ROSA, (0, 0, 0), 0.3), "_cinta")
    for (a, b, c) in [((38, 18), (42, 14), (44, 18)), ((38, 19), (43, 21), (45, 19))]: r.trazo([a, b, c], 2, ROSA, "_lazo%d" % b[1])
    r.forma([(23, 12), (27, 11), (28, 18), (24, 19)], (236, 230, 220), "carta_sombrero", suave=False)
    for (x, y) in [(25, 14), (26, 14), (25, 15)]: r.pon(x, y, (190, 40, 70), "carta_sombrero")
    # el brazo derecho: nace del hombro, el codo baja y se abre, y la mano de latón sube las cartas junto a la cara
    brazo(r, (49, 53), (55, 68), (50, 56), MANGA, "brazo", ancho=7)
    r.trazo([(55, 67), (51, 58)], 3, ORO_M, "antebrazo_meca")
    for (x, y) in [(54, 64), (52, 60)]: r.pon(x, y, mezcla(ORO_M, (0, 0, 0), 0.5), "_remache")
    for i, (bx, by, ang) in enumerate([(45, 49, -0.6), (48, 48, -0.2), (51, 48, 0.2), (54, 49, 0.6)]):
        ux, uy = math.sin(ang), -math.cos(ang)
        vx, vy = -uy, ux
        pts = [(bx - vx * 2.5, by - vy * 2.5), (bx + vx * 2.5, by + vy * 2.5), (bx + vx * 2.5 + ux * 10, by + vy * 2.5 + uy * 10), (bx - vx * 2.5 + ux * 10, by - vy * 2.5 + uy * 10)]
        r.forma(pts, [(250, 236, 246), (236, 214, 232), (214, 190, 212), (180, 156, 180), (150, 126, 150)], "carta%d" % i, suave=False)
        r.pon(bx + ux * 7, by + uy * 7, ROSA if i % 2 == 0 else (40, 34, 40), "carta%d" % i)
    mano(r, (49.5, 52), (55, 68), ORO_M, "mano_meca", ancho=3)
    for (x, y) in [(40, 40), (58, 42), (57, 34), (44, 32)]: r.pon(x, y, (236, 120, 210), "_brillo")
    luz_borde(r, ("copa", "ala"), (150, 120, 170), 0.55)
    for (x, y) in cp:
        if r.px.get((x + 1, y), (0, ""))[1] == "melena" and r.px.get((x, y), (0, ""))[1] == "cara": r.px[(x, y)] = (mezcla(r.px[(x, y)][0], (230, 190, 200), 0.4), "cara")
    return r, [[(30, 46), (30, 76)], [(10, 53), (49, 53)], [(49, 53), (55, 68), (50, 56)], [(30, 46), (30, 22)]]

def volador():
    r = N.volador()
    # la caja torácica bajo el pelo del pecho
    for (y, w) in [(58, 9), (62, 10), (66, 11)]:
        for x in range(30 - w, 31 + w):
            yy = int(round(y + ((x - 30) / w) ** 2 * 2))
            if r.px.get((x, yy), (0, ""))[1] == "pecho": r.pon(x, yy, mezcla(r.px[(x, yy)][0], (30, 24, 26), 0.25), "_costilla")
    return r, []

TROPAS = [("guerrero", "Maton", guerrero), ("cazador", "Pistolero", cazador), ("arcanista", "Alquimista", arcanista), ("paladin", "Guardaesp.", paladin),
          ("picaro", "Sicario", picaro), ("capo", "Capo", capo), ("sicario", "Sicario fam.", sicario), ("matasanos", "Matasanos", matasanos),
          ("lider", "El Don", lider), ("piquero", "Vara", piquero), ("jinete", "Correo", jinete), ("volador", "Murcielago", volador),
          ("heroe:ottavio", "Ottavia", ottavio)]

if __name__ == "__main__":
    from PIL import Image
    solo = [a for a in sys.argv[1:] if not a.startswith("-")] or None
    lista, esqs, sils = [], [], []
    for clave, nombre, f in TROPAS:
        if solo and clave not in solo: continue
        ESCALA[0] = 1.0
        r, esq = f()
        ruta = os.path.join(DEST, "heroes", "ottavio.png") if clave.startswith("heroe:") else os.path.join(DEST, "nikaalia", clave + ".png")
        guardar(r, ruta, hexc(OJOS[clave]))
        im = nikaalia_dagas.aplicar(clave, ruta)          # retoque final de las armas de los dos sicarios
        lista.append((nombre, im))
        esqs.append((nombre, esqueleto(esq)))
        sil = Image.new("RGBA", (W, H), (0, 0, 0, 0)); a = im.split()[3]
        sil.paste((0, 0, 0, 255), (0, 0), a); fondo = Image.new("RGBA", (W, H), (226, 220, 206, 255)); fondo.alpha_composite(sil)
        sils.append((nombre, fondo))
    hoja(lista, os.path.join(SP, "nikaalia_a_mano.png"), E=5 if solo else 4)
    hoja(esqs, os.path.join(SP, "nikaalia_esqueletos.png"), E=3)
    hoja(sils, os.path.join(SP, "nikaalia_siluetas.png"), E=3)
    print("ok", len(lista))
