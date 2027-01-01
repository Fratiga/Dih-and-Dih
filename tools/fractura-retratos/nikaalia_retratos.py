"""Nikaalia, retrato a retrato. Familias de Umbrathil bajo la noche del domo: humanos pálidos, un gnomo de las profundidades,
un duergar y un fungril. Caras con forma propia (nada de óvalos iguales), luz de lado como el miliciano."""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from retrato_px import ESCALA, azar, Retrato, rampa, mezcla, hexc, guardar, hoja, spline, W, H
SP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "hojas"); os.makedirs(SP, exist_ok=True)   # hojas de revisión
DEST = os.environ.get("DEST_RETRATOS") or r"C:\Users\mherr\OneDrive\Desktop\dnd\dnd_compendio\assets\fractura\retratos"
OJOS = {'guerrero': '#ff9a5a', 'cazador': '#ff9a5a', 'arcanista': '#c08aff', 'paladin': '#ff9a5a', 'picaro': '#ff9a5a', 'capo': '#ffd27a',
        'sicario': '#ffd27a', 'matasanos': '#9be8ff', 'lider': '#ffd27a', 'piquero': '#ff9a5a', 'jinete': '#ff9a5a', 'volador': '#ff4a4a',
        'heroe:ottavio': '#ff7ad9'}

PALIDA = (196, 170, 152); PALIDA2 = (176, 150, 138); NEGRO = (40, 36, 44); GRIS = (70, 68, 76); PARDO = (92, 72, 58)

# ---------------- piezas comunes ----------------
def cara(r, pts, piel, sombra_y=None, pieza="cara"):
    """la cara es un contorno a mano (cada tropa el suyo); por encima de sombra_y la tapa la sombra del ala del sombrero"""
    osc = mezcla(piel, (20, 14, 22), 0.55)
    tex = (lambda x, y, k, c: osc if y <= sombra_y else None) if sombra_y else None
    return r.forma(pts, piel, pieza, textura=tex)

def nariz(r, x, y0, y1, piel, ancha=False):
    """la nariz se dibuja con su sombra (la luz viene de la izquierda) y la aleta"""
    s = mezcla(piel, (20, 14, 22), 0.4)
    for y in range(y0, y1 + 1): r.pon(x + 1, y, s, "_rasgo")
    r.pon(x, y1 + 1, s, "_rasgo"); r.pon(x + 1, y1 + 1, s, "_rasgo")
    if ancha: r.pon(x - 1, y1 + 1, s, "_rasgo"); r.pon(x + 2, y1 + 1, s, "_rasgo")
    r.pon(x, y0 + 1, mezcla(piel, (255, 240, 220), 0.25), "_rasgo")

def boca(r, puntos, piel, f=0.5):
    for (x, y) in puntos: r.pon(x, y, mezcla(piel, (20, 10, 14), f), "_rasgo")

def cejas(r, puntos, color):
    for (x, y) in puntos: r.pon(x, y, color, "_rasgo")

def sombrero(r, cx, ala_y, ala_w, copa_h, copa_w, color, inclina=0, banda=None, pieza="sombrero", ala_alto=2, curva=0):
    """sombrero de ala: el ala es una elipse aplastada, la copa un tronco con su hendidura"""
    l, rr = cx - ala_w, cx + ala_w
    r.forma([(l, ala_y + inclina), (cx - copa_w, ala_y - 1), (cx, ala_y - 1 - abs(inclina) * 0.3), (cx + copa_w, ala_y - 1), (rr, ala_y - inclina),
             (rr - 2, ala_y + ala_alto - inclina), (cx, ala_y + ala_alto + 1 + curva), (l + 2, ala_y + ala_alto + inclina)], color, pieza + "_ala")
    top = ala_y - copa_h
    r.forma([(cx - copa_w, ala_y), (cx - copa_w + 1, top + 2), (cx - 2, top), (cx, top + 2), (cx + 2, top), (cx + copa_w - 1, top + 2), (cx + copa_w, ala_y)], color, pieza + "_copa")
    if banda:
        for x in range(int(cx - copa_w), int(cx + copa_w) + 1):
            r.pon(x, ala_y - 2, banda, "_banda"); r.pon(x, ala_y - 1, mezcla(banda, (0, 0, 0), 0.35), "_banda")

def solapas(r, cx, y0, y1, abre, color, camisa=(200, 194, 182), corbata=None):
    """el pico de la camisa y las solapas del abrigo, en V"""
    r.forma([(cx - abre, y0), (cx + abre, y0), (cx, y1)], camisa, "camisa", suave=False)
    if corbata:
        r.forma([(cx - 1, y0), (cx + 1, y0), (cx + 2, y1 - 2), (cx, y1 + 1), (cx - 2, y1 - 2)], corbata, "corbata", suave=False)
    for lado in (-1, 1):
        r.forma([(cx + lado * abre, y0 - 1), (cx + lado * (abre + 5), y0 + 2), (cx + lado * 3, y1 + 4), (cx, y1 + 1)], color, "solapa%d" % lado, suave=False)

def cuello(r, cx, y0, y1, ancho, piel):
    r.forma([(cx - ancho, y0), (cx + ancho, y0), (cx + ancho + 1, y1), (cx - ancho - 1, y1)], piel, "cuello",
            textura=lambda x, y, k, c: mezcla(c, (20, 14, 22), 0.35))

def brazo(r, pts, manga, pieza, ancho=5, puno=None):
    """brazo en tres bloques: hombro ancho, bíceps que se estrecha con una curva leve hacia fuera y antebrazo
    que se ensancha un poco hacia la muñeca; con su lado de sombra y el puño de la camisa"""
    rr = rampa(manga)
    if len(pts) >= 3:
        (hx, hy), (cx_, cy_) = pts[0], pts[1]
        d = math.hypot(cx_ - hx, cy_ - hy) or 1
        nx, ny = -(cy_ - hy) / d, (cx_ - hx) / d
        if (nx * ((hx + cx_) / 2 - 30)) < 0: nx, ny = -nx, -ny          # la curva del bíceps, hacia fuera del cuerpo
        mid = ((hx + cx_) / 2 + nx * 1.0, (hy + cy_) / 2 + ny * 1.0)
        r.tramo(pts[0], mid, ancho, rr[1], rr[3], pieza)
        r.tramo(mid, pts[1], ancho - 1, rr[1], rr[3], pieza)
        (ex, ey), (wx, wy) = pts[1], pts[2]
        m2 = (ex + (wx - ex) * 0.55, ey + (wy - ey) * 0.55)
        r.tramo(pts[1], m2, ancho - 2 if ancho > 5 else ancho - 1, rr[1], rr[3], pieza)
        r.tramo(m2, pts[2], ancho - 1, rr[1], rr[3], pieza)
        r.pon(pts[1][0], pts[1][1], rr[3], pieza)                      # el pliegue del codo
    else:
        r.tramo(pts[0], pts[1], ancho, rr[1], rr[3], pieza)
    if puno:
        (ax, ay), (bx, by) = pts[-2], pts[-1]
        d = math.hypot(bx - ax, by - ay) or 1
        px_, py_ = bx - (bx - ax) / d * 1.5, by - (by - ay) / d * 1.5
        r.tramo((px_ - (by - ay) / d * 2, py_ + (bx - ax) / d * 2), (px_ + (by - ay) / d * 2, py_ - (bx - ax) / d * 2), 2, puno, mezcla(puno, (0, 0, 0), 0.25), pieza + "_puno")

def mano(r, cx, cy, piel, pieza, ancho=5, alto=5, pulgar=1, anillos=()):
    """puño cerrado que agarra algo: nudillos marcados, la raya entre dedos y el pulgar por encima"""
    pts = [(cx - ancho / 2, cy - alto / 2 + 1), (cx - ancho / 2 + 1, cy - alto / 2), (cx + ancho / 2, cy - alto / 2), (cx + ancho / 2 + 0.5, cy + alto / 2 - 1),
           (cx + ancho / 2 - 1, cy + alto / 2), (cx - ancho / 2, cy + alto / 2)]
    r.forma(pts, piel, pieza, suave=False)
    osc = mezcla(piel, (20, 14, 20), 0.45)
    for x in range(int(round(cx - ancho / 2)) + 1, int(round(cx + ancho / 2))):           # los nudillos con luz
        r.pon(x, cy - alto / 2, mezcla(piel, (255, 240, 220), 0.2), "_" + pieza + "_nudillos")
    for k in range(1, 3):
        y = int(round(cy - alto / 2 + k * alto / 3))
        for x in range(int(round(cx - ancho / 2)) + 1, int(round(cx + ancho / 2))): r.pon(x, y, osc, "_" + pieza + "_dedos")
    r.pon(cx + pulgar * (ancho / 2 - 1), cy - alto / 2, mezcla(piel, (255, 240, 220), 0.3), "_" + pieza + "_pulgar")
    for (x, y) in anillos: r.pon(x, y, (226, 186, 80), "_" + pieza + "_anillo")

def volumen(r, pix, piel, pomulo_y, ojos_x, menton=True):
    """que la cara no sea plana: lado de sombra, hundido bajo los pómulos y sombra bajo la mandíbula"""
    if not pix: return
    xmax = max(x for x, y in pix)
    osc = lambda f: mezcla(piel, (20, 14, 22), f)
    for (x, y) in pix:
        if r.px.get((x, y), (None, ""))[1] == "ojos": continue
        if x >= xmax - 1 and (x + 1, y) not in pix: r.pon(x, y, osc(0.35), "_vol")
    for ox in ojos_x:
        lado = -1 if ox < 30 else 1
        for k in range(3): r.pon(ox + lado * (1 - k * 0.5) + (1 if lado > 0 else 0), pomulo_y + k, osc(0.25), "_vol")
    if menton:
        for (x, y) in pix:
            if (x, y + 1) not in pix and (x, y - 1) in pix: r.pon(x, y, osc(0.4), "_vol")

def resplandor(r, cx, cy, rad, col, f, salvo=()):
    """luz de color que tiñe lo que hay cerca (sin tocar los ojos ni la fuente)"""
    for (x, y), (c, p) in list(r.px.items()):
        if p == "ojos" or p in salvo: continue
        d = math.hypot(x - cx, y - cy)
        if d < rad: r.px[(x, y)] = (mezcla(c, col, f * (1 - d / rad)), p)

def luz_borde(r, piezas, col, f=0.45, lado=(0, -1)):
    """un píxel de luz en el borde de unas piezas que da al fondo (separa del fondo oscuro)"""
    for (x, y), (c, p) in list(r.px.items()):
        if p in piezas and (x + lado[0], y + lado[1]) not in r.px: r.px[(x, y)] = (mezcla(c, col, f), p)

# ---------------- las tropas ----------------
def guerrero():
    """Matón: ancho, cuello de toro, gorra plana, nariz rota, barba de tres días y el tubo de plomo al hombro."""
    r = Retrato(hexc(OJOS['guerrero']))
    GAB = (96, 82, 66)
    r.forma([(1, 76), (3, 60), (12, 50), (22, 47), (38, 47), (49, 50), (57, 60), (59, 76)], GAB, "gabardina")
    for lado in (-1, 1):
        r.forma([(30 + lado * 2, 48), (30 + lado * 12, 49), (30 + lado * 8, 62), (30 + lado * 3, 70)], mezcla(GAB, (0, 0, 0), 0.15), "solapa%d" % lado, suave=False)
    r.forma([(27, 49), (33, 49), (31, 62), (29, 62)], (60, 54, 52), "jersey", suave=False)
    cuello(r, 30, 40, 50, 7, PALIDA2)
    # cara cuadrada, mandíbula ancha y un poco torcida
    cp = cara(r, [(23, 22), (37, 21), (39, 30), (38, 40), (33, 45), (26, 45), (21, 40), (20, 30)], PALIDA2, sombra_y=26)
    volumen(r, cp, PALIDA2, 35, (24, 34))
    for y in range(38, 45):
        for x in range(22, 39):
            if azar(x, y) < 0.35 and (x, y) in r.px and r.px[(x, y)][1] == "cara": r.pon(x, y, mezcla(PALIDA2, (40, 34, 30), 0.45), "_barba")
    r.ojos([(24, 30), (33, 30)], 2)
    cejas(r, [(23, 28), (24, 28), (25, 29), (33, 29), (34, 28), (35, 28)], (60, 46, 40))
    nariz(r, 29, 31, 35, PALIDA2, ancha=True); r.pon(28, 32, mezcla(PALIDA2, (0, 0, 0), 0.4), "_rasgo")   # el tabique roto
    boca(r, [(27, 40), (28, 40), (29, 40), (30, 39), (31, 39), (32, 40)], PALIDA2)
    r.pon(37, 33, (150, 70, 60), "_rasgo"); r.pon(37, 34, (150, 70, 60), "_rasgo")                   # oreja golpeada
    # gorra plana, ladeada
    r.forma([(19, 25), (21, 17), (30, 14), (39, 16), (42, 22), (41, 26), (30, 25)], (74, 70, 64), "gorra")
    r.forma([(18, 25), (30, 24), (41, 26), (36, 28), (22, 28)], mezcla((74, 70, 64), (0, 0, 0), 0.3), "visera")
    # el tubo de plomo apoyado en el hombro derecho y la mano que lo agarra
    r.trazo([(36, 76), (44, 50), (52, 22)], 3, (164, 170, 182), "tubo")
    r.trazo([(43, 50), (51, 23)], 1, (214, 218, 226), "_brillo_tubo")
    brazo(r, [(46, 51), (57, 67), (47, 61)], (116, 100, 80), "brazo", ancho=7)
    mano(r, 45, 60, (206, 180, 160), "mano", ancho=6, alto=5, pulgar=-1)
    return r

def cazador():
    """Pistolero de callejón: flaco, sombrero calado (los ojos brillan bajo el ala), bigote caído,
    la pistola de rueda alzada junto al hombro, inclinada, con su culata curva y el pomo."""
    r = Retrato(hexc(OJOS['cazador'])); r.fuerte += ("canon", "llave", "culata", "pomo")
    TRAJE = (52, 50, 60); MANGA = (88, 82, 98)
    r.forma([(4, 76), (7, 60), (16, 51), (30, 49), (44, 51), (52, 60), (55, 76)], TRAJE, "traje")
    solapas(r, 30, 50, 64, 3, mezcla(TRAJE, (0, 0, 0), 0.2), corbata=(110, 40, 46))
    cuello(r, 30, 40, 51, 4, PALIDA)
    # cara enjuta: pómulos marcados y mejillas hundidas
    cara(r, [(24, 26), (36, 26), (37, 33), (35, 40), (31, 44), (28, 44), (25, 40), (23, 33)], PALIDA, sombra_y=32)
    r.pon(25, 37, mezcla(PALIDA, (0, 0, 0), 0.3), "_rasgo"); r.pon(35, 37, mezcla(PALIDA, (0, 0, 0), 0.3), "_rasgo")
    r.ojos([(26, 32), (32, 32)], 2)
    nariz(r, 29, 34, 37, PALIDA)
    # el bigote, fino y caído por las puntas
    boca(r, [(25, 40), (26, 39), (27, 39), (28, 39), (29, 39), (30, 39), (31, 39), (32, 39), (33, 39), (34, 40)], PALIDA, 0.75)
    boca(r, [(29, 42), (30, 42)], PALIDA, 0.4)
    sombrero(r, 30, 27, 15, 9, 8, (46, 42, 50), inclina=1, banda=(84, 70, 60), curva=1)
    for x in range(17, 44):                                                               # el canto del ala, con luz
        if (x, 26) in r.px and (x, 25) not in r.px: r.px[(x, 26)] = (mezcla(r.px[(x, 26)][0], (150, 144, 160), 0.5), r.px[(x, 26)][1])
    # el brazo derecho sube por delante del traje, con la manga más clara
    # el brazo: del hombro baja al codo y el antebrazo sube doblado hasta la mano, con el puño de la camisa
    r.forma([(40, 51), (47, 52), (53, 66), (51, 72), (46, 70), (42, 60)], MANGA, "brazo")
    r.trazo([(50, 69), (48, 63), (46, 60)], 5, MANGA, "antebrazo")
    r.trazo([(45, 60), (48, 60)], 2, (196, 190, 178), "puno")
    # la pistola de rueda: culata curva con su pomo, la llave con la rueda y el cañón inclinado hacia arriba
    r.trazo([(45, 54), (48, 58), (49, 61)], 3, (150, 100, 58), "culata")
    r.bola(49.5, 62.5, 2.2, 2.2, (196, 170, 100), "pomo", grano=0)
    r.forma([(41, 47), (47, 46), (48, 53), (42, 54)], (170, 172, 182), "llave", suave=False)
    r.bola(44.5, 50, 2.2, 2.2, (214, 180, 100), "rueda", grano=0); r.pon(44, 50, (90, 70, 36), "rueda")
    r.trazo([(44, 48), (54, 33)], 4, (170, 172, 184), "canon")
    r.trazo([(43, 47), (53, 32)], 1, (232, 234, 240), "_brillo_canon")
    r.pon(55, 32, (24, 22, 26), "canon")
    # la mano enguantada en la culata
    mano(r, 46, 56, PALIDA, "mano", ancho=5, alto=5, pulgar=-1)
    for (x, y) in [(56, 30), (57, 28), (56, 26), (58, 24)]: r.pon(x, y, (110, 106, 112), "_humo")
    return r

def arcanista():
    """Alquimista de Bajovela: gnomo de las profundidades. Calvo, piel gris, orejas y nariz grandes,
    gafas ahumadas (los ojos violetas brillan detrás), delantal de cuero y un frasco de Nigredo."""
    r = Retrato(hexc(OJOS['arcanista'])); r.fuerte += ("frasco",)
    GNO = (126, 128, 138); CUERO = (104, 70, 48)
    r.forma([(6, 76), (9, 62), (18, 54), (30, 52), (42, 54), (51, 62), (54, 76)], (70, 62, 70), "camisa")
    r.forma([(16, 76), (18, 58), (24, 55), (36, 55), (42, 58), (44, 76)], CUERO, "delantal",
            textura=lambda x, y, k, c: mezcla(c, (60, 40, 28), 0.5) if azar(x, y) < 0.05 else None)
    for (x, y) in [(22, 58), (38, 58)]: r.bola(x, y, 1, 1, (170, 140, 80), "_hebilla%d" % x, grano=0)
    r.trazo([(22, 57), (26, 48)], 1, CUERO, "_correa1"); r.trazo([(38, 57), (34, 48)], 1, CUERO, "_correa2")
    cuello(r, 30, 44, 54, 5, GNO)
    # orejas grandes y puntiagudas
    r.forma([(18, 32), (8, 26), (11, 34), (18, 38)], GNO, "oreja_i"); r.forma([(42, 32), (52, 25), (49, 34), (42, 38)], GNO, "oreja_d")
    # cabeza calva, ancha arriba, con arrugas en la frente
    cp = cara(r, [(21, 22), (30, 17), (39, 22), (42, 31), (39, 41), (32, 47), (27, 47), (21, 41), (18, 31)], GNO)
    volumen(r, cp, GNO, 36, (24, 35))
    for x in range(25, 35): r.pon(x, 23 + (1 if x in (25, 34) else 0), mezcla(GNO, (0, 0, 0), 0.25), "_arruga")
    for x in range(26, 34): r.pon(x, 25, mezcla(GNO, (0, 0, 0), 0.2), "_arruga")
    # las gafas ahumadas, redondas, con su correa
    for x in range(18, 43): r.pon(x, 29, (60, 46, 34), "_correa_gafas")
    for cx in (25, 35):
        r.bola(cx, 30, 3.5, 3, [(120, 100, 140), (80, 66, 100), (50, 40, 66), (36, 28, 48), (26, 20, 34)], "lente%d" % cx, grano=0)
        r.pon(cx - 2, 28, (180, 170, 190), "lente%d" % cx)
    r.ojos([(24, 31), (34, 31)], 2)
    nariz(r, 29, 33, 38, GNO, ancha=True); r.pon(29, 39, mezcla(GNO, (0, 0, 0), 0.3), "_rasgo")
    boca(r, [(26, 43), (27, 43), (28, 42), (31, 42), (32, 43), (33, 43)], GNO)
    # el frasco de Nigredo que brilla en violeta, en la mano
    brazo(r, [(43, 56), (54, 74)], (124, 112, 124), "brazo", ancho=6)
    brazo(r, [(54, 74), (48, 65)], GNO, "antebrazo", ancho=4)
    r.trazo([(52, 75), (56, 71)], 2, (150, 138, 150), "remango")
    mano(r, 47, 64, GNO, "mano", ancho=4, alto=4, pulgar=-1)
    r.forma([(45, 50), (49, 50), (51, 58), (49, 62), (45, 62), (43, 58)], [(230, 200, 255), (180, 130, 240), (130, 80, 200), (90, 50, 150), (60, 30, 100)], "frasco")
    r.forma([(46, 46), (48, 46), (48, 50), (46, 50)], (120, 90, 60), "tapon", suave=False)
    r.pon(45, 53, (240, 230, 255), "frasco")
    resplandor(r, 47, 55, 18, (170, 110, 240), 0.45, salvo=("frasco", "tapon"))
    return r

def paladin():
    """Guardaespaldas: enorme, calvo, con una cicatriz; abrigo largo sobre placas y una puerta de carruaje por escudo."""
    r = Retrato(hexc(OJOS['paladin'])); r.fuerte += ("puerta",)
    ABR = (58, 52, 56); PIEL = (184, 150, 130)
    r.forma([(0, 76), (0, 52), (8, 42), (20, 38), (40, 38), (52, 42), (60, 52), (60, 76)], ABR, "abrigo")
    # las placas asoman bajo el abrigo abierto
    r.forma([(21, 46), (39, 46), (42, 60), (39, 76), (21, 76), (18, 60)], (110, 112, 120), "peto",
            textura=lambda x, y, k, c: (150, 152, 160) if x == 29 else ((70, 72, 80) if x == 30 or y == 66 else None))
    for (x, y) in [(22, 48), (38, 48)]: r.pon(x, y, (180, 170, 140), "_remache")
    cuello(r, 30, 34, 42, 9, PIEL)
    # cabeza pequeña para el cuerpo, calva, frente baja, cicatriz que cruza el ojo
    cp = cara(r, [(24, 16), (32, 14), (38, 18), (40, 27), (38, 36), (32, 40), (26, 40), (21, 35), (20, 26)], PIEL)
    volumen(r, cp, PIEL, 30, (24, 34))
    for (x, y) in [(28, 33), (29, 33), (30, 33), (31, 33)]: r.pon(x, y, mezcla(PIEL, (20, 14, 22), 0.3), "_vol")   # sombra bajo la nariz
    r.ojos([(24, 26), (33, 26)], 2)
    cejas(r, [(23, 24), (24, 24), (25, 24), (26, 24), (33, 24), (34, 24), (35, 24), (36, 24)], mezcla(PIEL, (0, 0, 0), 0.5))
    nariz(r, 29, 27, 31, PIEL, ancha=True)
    boca(r, [(26, 35), (27, 35), (28, 35), (29, 35), (30, 35), (31, 35), (32, 35)], PIEL)
    for (x, y) in [(35, 21), (35, 22), (34, 23), (34, 25), (34, 28), (35, 29), (35, 30)]: r.pon(x, y, (170, 110, 100), "_cicatriz")
    r.pon(26, 16, mezcla(PIEL, (255, 255, 255), 0.3), "_brillo"); r.pon(27, 16, mezcla(PIEL, (255, 255, 255), 0.3), "_brillo")
    # la puerta del carruaje como escudo: madera oscura, ventanilla y el escudo de la familia pintado
    r.forma([(1, 48), (18, 46), (19, 76), (0, 76)], (96, 62, 42), "puerta", suave=False,
            textura=lambda x, y, k, c: (150, 110, 70) if x in (1, 2) or y in (47, 48) else ((50, 30, 20) if x in (17, 18) else None))
    for y in range(62, 74, 3): r.pon(16, y, (60, 38, 26), "_tabla")
    r.trazo([(14, 63), (14, 66)], 1, (210, 176, 96), "_tirador")
    r.forma([(4, 51), (15, 50), (15, 59), (4, 60)], (30, 30, 40), "ventanilla", suave=False)
    for (x, y) in [(6, 53), (7, 52), (8, 53)]: r.pon(x, y, (110, 120, 140), "_reflejo")
    r.bola(9.5, 67, 3, 3, (150, 60, 120), "_emblema", grano=0); r.pon(9, 67, (220, 180, 90), "_emblema"); r.pon(10, 67, (220, 180, 90), "_emblema")
    brazo(r, [(24, 46), (32, 66), (21, 63)], (78, 70, 76), "brazo", ancho=8, puno=(170, 164, 154))
    mano(r, 19, 62, PIEL, "mano", ancho=6, alto=6)
    brazo(r, [(47, 44), (55, 60), (54, 76)], (78, 70, 76), "brazo_d", ancho=8)
    return r

def picaro():
    """Sicario: capucha, bufanda sobre la cara, guantes y el estilete alzado delante, de punta."""
    r = Retrato(hexc(OJOS['picaro'])); r.fuerte += ("hoja", "guarda")
    CAP = (48, 44, 54); BUF = (110, 46, 58)
    r.forma([(3, 76), (6, 60), (14, 50), (30, 46), (46, 50), (54, 60), (57, 76)], CAP, "capa")
    r.forma([(16, 30), (20, 14), (30, 9), (40, 14), (44, 30), (46, 48), (30, 52), (14, 48)], CAP, "capucha")
    cara(r, [(23, 24), (37, 24), (38, 34), (30, 40), (22, 34)], PALIDA, sombra_y=27)
    r.ojos([(25, 30), (32, 30)], 2)
    cejas(r, [(24, 28), (25, 28), (26, 29), (32, 29), (33, 28), (34, 28)], (40, 30, 34))
    # la bufanda sube hasta la nariz, enrollada, con un extremo que cuelga
    r.forma([(20, 34), (30, 32), (40, 34), (42, 42), (36, 48), (24, 48), (18, 42)], BUF, "bufanda",
            textura=lambda x, y, k, c: mezcla(c, (0, 0, 0), 0.3) if y in (38, 43) else None)
    r.forma([(36, 46), (42, 46), (44, 66), (38, 66)], BUF, "bufanda_cae", textura=lambda x, y, k, c: (190, 170, 120) if y in (62, 64) else None)
    # la mano enguantada con el estilete, punta arriba
    brazo(r, [(14, 52), (9, 70), (22, 62)], (84, 78, 92), "brazo", ancho=7)
    mano(r, 23, 61, (74, 64, 72), "guante", ancho=6, alto=5, pulgar=-1)
    r.trazo([(24, 58), (28, 50), (31, 45)], lambda t: 2 if t < 0.6 else 1, (226, 226, 236), "hoja")
    r.pon(31, 44, (255, 255, 255), "hoja"); r.pon(26, 54, (255, 255, 255), "hoja")
    r.trazo([(21, 59), (26, 58)], 1, (170, 140, 80), "guarda")
    return r

def capo():
    """Capo: sin sombrero, pelo engominado hacia atrás, entradas, traje de raya, abrigo echado sobre los hombros y bastón de estoque."""
    r = Retrato(hexc(OJOS['capo']))
    RAYA = (64, 60, 72); ABR = (96, 84, 74); PIEL = (190, 162, 140)
    r.forma([(0, 76), (2, 56), (10, 48), (20, 46), (40, 46), (50, 48), (58, 56), (60, 76)], ABR, "abrigo")
    r.forma([(12, 76), (14, 56), (22, 49), (38, 49), (46, 56), (48, 76)], RAYA, "traje",
            textura=lambda x, y, k, c: mezcla(c, (170, 166, 176), 0.35) if int(math.floor((x - 30) * 40 / (y - 4) + 0.5)) % 4 == 0 else None)
    solapas(r, 30, 50, 62, 3, mezcla(RAYA, (0, 0, 0), 0.2), corbata=(160, 120, 60))
    r.bola(20, 56, 1.5, 1.5, (190, 60, 70), "_clavel", grano=0)
    cuello(r, 30, 40, 50, 5, PIEL)
    # cara de hombre maduro: mandíbula pesada, papada leve, un poco girado
    cp = cara(r, [(23, 21), (36, 20), (39, 28), (38, 38), (34, 45), (27, 46), (22, 41), (21, 30)], PIEL)
    volumen(r, cp, PIEL, 35, (25, 34))
    for (x, y) in [(28, 37), (29, 37), (30, 37)]: r.pon(x, y, mezcla(PIEL, (20, 14, 22), 0.3), "_vol")
    r.ojos([(25, 30), (33, 30)], 2)
    cejas(r, [(24, 28), (25, 27), (26, 27), (27, 28), (32, 28), (33, 27), (34, 27), (35, 28)], (50, 40, 36))
    for (x, y) in [(24, 32), (25, 32), (34, 32), (35, 32)]: r.pon(x, y, mezcla(PIEL, (0, 0, 0), 0.25), "_ojera")
    nariz(r, 29, 31, 36, PIEL)
    boca(r, [(26, 40), (27, 41), (28, 41), (29, 41), (30, 41), (31, 41), (32, 40)], PIEL)
    r.pon(31, 41, (230, 190, 90), "_diente")                                                         # el diente de oro
    # pelo engominado, con brillo y canas en las sienes
    r.forma([(21, 27), (21, 20), (27, 16), (35, 16), (40, 21), (40, 27), (38, 22), (33, 21), (28, 22), (24, 23)], (36, 32, 34), "pelo",
            textura=lambda x, y, k, c: (96, 92, 98) if (y == 18 and 24 <= x <= 33) or (y == 19 and 33 <= x <= 36) else ((150, 146, 150) if (x <= 22 or x >= 39) and y > 22 else None))
    # el bastón de estoque, con el pomo de plata
    r.trazo([(50, 76), (50, 46)], 2, (40, 30, 28), "baston")
    r.bola(50, 44, 2.5, 2, (190, 190, 200), "pomo", grano=0)
    brazo(r, [(41, 53), (53, 70), (50, 52)], (84, 80, 94), "brazo", ancho=6, puno=(200, 194, 182))
    mano(r, 50, 49, PIEL, "mano", ancho=6, alto=5, pulgar=-1, anillos=[(48, 50)])
    return r

def sicario():
    """Sicario de la familia: duergar. Piel gris ceniza, barba trenzada con anillas, cuello del abrigo subido,
    gorro de lana y un cuchillo fino que asoma de la manga."""
    r = Retrato(hexc(OJOS['sicario'])); r.fuerte += ("cuchillo",)
    PIEL = (150, 144, 146); ABR = (44, 42, 48)
    r.forma([(1, 76), (3, 56), (12, 46), (30, 44), (48, 46), (57, 56), (59, 76)], ABR, "abrigo")
    # cuello del abrigo subido a los dos lados de la cara
    r.forma([(12, 50), (14, 34), (20, 30), (22, 48)], ABR, "cuello_i"); r.forma([(48, 50), (46, 34), (40, 30), (38, 48)], ABR, "cuello_d")
    # cara ancha y baja de enano, nariz grande
    cp = cara(r, [(20, 24), (30, 21), (40, 24), (42, 32), (39, 40), (21, 40), (18, 32)], PIEL)
    volumen(r, cp, PIEL, 34, (24, 35), menton=False)
    nariz(r, 29, 30, 35, PIEL, ancha=True); r.pon(30, 36, mezcla(PIEL, (0, 0, 0), 0.3), "_rasgo")
    # la barba: larga, partida en dos trenzas con anillas de hierro
    r.forma([(20, 36), (30, 38), (40, 36), (40, 46), (34, 52), (26, 52), (20, 46)], (96, 92, 98), "barba",
            textura=lambda x, y, k, c: mezcla(c, (40, 38, 44), 0.35) if x % 3 == 0 and y > 40 else None)
    for cx in (26, 34):
        r.trazo([(cx, 50), (cx, 58), (cx + (1 if cx > 30 else -1), 64)], 3, (96, 92, 98), "trenza%d" % cx)
        r.trazo([(cx - 2, 57), (cx + 2, 57)], 1, (150, 150, 160), "anilla%d" % cx)
    boca(r, [(27, 40), (28, 40), (29, 40), (30, 40), (31, 40), (32, 40)], (96, 92, 98), 0.6)
    # gorro de lana ceñido
    r.forma([(19, 26), (20, 17), (30, 12), (40, 17), (41, 26), (30, 24)], (70, 52, 50), "gorro",
            textura=lambda x, y, k, c: mezcla(c, (30, 20, 20), 0.35) if x % 3 == 0 else None)
    r.forma([(18, 27), (30, 24), (42, 27), (41, 29), (19, 29)], (86, 64, 60), "vuelta")
    r.ojos([(23, 32), (34, 32)], 2)
    cejas(r, [(22, 30), (23, 30), (24, 30), (25, 30), (26, 31), (33, 31), (34, 30), (35, 30), (36, 30), (37, 30)], (80, 76, 80))
    # el cuchillo fino sale de la manga, cogido al revés
    brazo(r, [(46, 50), (54, 72), (49, 65)], (80, 76, 88), "brazo", ancho=7)
    mano(r, 49, 64, (70, 62, 68), "guante", ancho=6, alto=5, pulgar=-1)
    r.trazo([(48, 62), (43, 50)], 2, (226, 226, 236), "cuchillo")
    r.pon(43, 49, (255, 255, 255), "cuchillo")
    return r

def matasanos():
    """Matasanos de la familia: fungril. Sombrero de hongo con láminas por debajo, esporas que brillan en cian,
    bata blanca bajo el abrigo, maletín negro."""
    r = Retrato(hexc(OJOS['matasanos']))
    SETA = (120, 90, 120); CARNE = (176, 168, 156); CIAN = (120, 200, 210); ABR = (54, 50, 62)
    r.forma([(2, 76), (4, 58), (14, 50), (30, 48), (46, 50), (56, 58), (58, 76)], ABR, "abrigo")
    r.forma([(18, 76), (20, 54), (30, 51), (40, 54), (42, 76)], (200, 196, 186), "bata")
    for y in (60, 67, 74): r.pon(30, y, (120, 116, 110), "_boton")
    r.trazo([(30, 52), (30, 76)], 1, (150, 146, 140), "_raya_bata")
    for (a, b, c) in [((24, 56), (23, 66), (25, 76)), ((36, 57), (37, 67), (35, 76)), ((27, 64), (27, 76), (27, 76))]:
        r.trazo([a, b, c], 1, (160, 156, 148), "_pliegue%d" % a[0])
    # tallo como cuello y cara lisa sin nariz
    r.forma([(25, 36), (35, 36), (36, 52), (24, 52)], CARNE, "tallo", textura=lambda x, y, k, c: mezcla(c, (100, 94, 90), 0.3) if x % 3 == 0 else None)
    cara(r, [(23, 28), (37, 28), (38, 36), (33, 44), (27, 44), (22, 36)], CARNE)
    r.ojos([(25, 34), (32, 34)], 2, gesto=False)
    boca(r, [(28, 40), (29, 40), (30, 40), (31, 40)], CARNE, 0.4)
    # el sombrero: ancho, caído por los lados, con manchas que brillan
    r.forma([(6, 32), (10, 20), (20, 12), (30, 10), (40, 12), (50, 20), (54, 32), (44, 30), (30, 29), (16, 30)], SETA, "sombrero",
            textura=lambda x, y, k, c: CIAN if any((x - a) ** 2 + (y - b) ** 2 < 3 for (a, b) in [(18, 18), (30, 14), (40, 20), (24, 24), (46, 26), (12, 26)]) else None)
    for x in range(10, 51, 2): r.pon(x, 31, mezcla(SETA, (255, 230, 220), 0.25), "_lamina")
    luz_borde(r, ("sombrero",), (220, 200, 220), 0.5)
    for (x, y) in [(10, 38), (49, 36), (8, 44), (52, 46), (14, 50)]: r.pon(x, y, CIAN, "_espora")
    # el maletín negro, delante
    r.forma([(34, 64), (54, 62), (55, 76), (35, 76)], (36, 30, 32), "maletin",
            textura=lambda x, y, k, c: (170, 150, 90) if (y in (66, 67) and x in (44, 45)) else None)
    r.trazo([(40, 63), (42, 59), (48, 59), (50, 62)], 1, (60, 50, 50), "asa")
    brazo(r, [(44, 51), (54, 66), (47, 59)], ABR, "brazo", ancho=6, puno=(200, 196, 186))
    mano(r, 45, 59, CARNE, "mano", ancho=5, alto=4, pulgar=-1)
    return r

def lider():
    """El Don: viejo y pesado, papada, puro en la boca, abrigo de pieles, sombrero, y un anillo en cada dedo de las manos juntas."""
    r = Retrato(hexc(OJOS['lider']))
    PIEL = (186, 156, 140); PIEL_ABR = (120, 100, 80); TRAJE = (40, 36, 44)
    r.forma([(0, 76), (0, 54), (10, 46), (30, 44), (50, 46), (60, 54), (60, 76)], TRAJE, "traje")
    solapas(r, 30, 48, 62, 3, mezcla(TRAJE, (0, 0, 0), 0.2), corbata=(120, 30, 40))
    # el abrigo de pieles: cuello enorme y desigual
    piel_tex = lambda x, y, k, c: mezcla(c, (60, 48, 38), 0.45) if azar(x, y) < 0.3 else (mezcla(c, (220, 200, 170), 0.25) if azar(x + 3, y) < 0.12 else None)
    r.forma([(0, 76), (0, 50), (6, 42), (16, 42), (22, 50), (20, 76)], PIEL_ABR, "pieles_i", textura=piel_tex)
    r.forma([(60, 76), (60, 50), (54, 42), (44, 42), (38, 50), (40, 76)], PIEL_ABR, "pieles_d", textura=piel_tex)
    cuello(r, 30, 38, 46, 8, PIEL)
    # cara ancha y caída, papada, ojos pequeños bajo los párpados
    cp = cara(r, [(22, 22), (38, 22), (41, 30), (41, 40), (36, 47), (24, 47), (19, 40), (19, 30)], PIEL, sombra_y=24)
    volumen(r, cp, PIEL, 35, (24, 34))
    for x in range(23, 38): r.pon(x, 44, mezcla(PIEL, (0, 0, 0), 0.25), "_papada")
    r.ojos([(24, 30), (33, 30)], 2, gesto=False)
    for (x, y) in [(24, 29), (25, 29), (33, 29), (34, 29)]: r.pon(x, y, mezcla(PIEL, (0, 0, 0), 0.4), "_parpado")
    nariz(r, 29, 31, 36, PIEL, ancha=True)
    boca(r, [(26, 40), (27, 40), (28, 41), (29, 41), (30, 41), (31, 41), (32, 40), (33, 40)], PIEL)
    # el puro, con la brasa
    r.trazo([(32, 41), (38, 43)], 2, (110, 74, 50), "puro"); r.pon(39, 43, (240, 140, 60), "_brasa")
    for (x, y) in [(40, 41), (41, 39), (40, 37), (42, 35)]: r.pon(x, y, (120, 116, 120), "_humo")
    sombrero(r, 30, 25, 14, 8, 9, (50, 46, 50), banda=(120, 100, 70))
    # las manos juntas delante, anillos en todos los dedos
    # solo asoman los antebrazos, por debajo de las pieles, hasta las manos juntas
    brazo(r, [(12, 80), (24, 70)], (64, 58, 70), "brazo_i", ancho=8, puno=PIEL_ABR)
    brazo(r, [(48, 80), (37, 68)], (64, 58, 70), "brazo_d", ancho=8, puno=PIEL_ABR)
    mano(r, 27, 68, PIEL, "mano_i", ancho=8, alto=6, anillos=[(24, 67), (26, 67), (28, 67), (30, 67)])
    mano(r, 33, 66, PIEL, "mano_d", ancho=8, alto=6, pulgar=-1, anillos=[(30, 65), (32, 65), (34, 65), (36, 65)])
    return r

def piquero():
    """Matón de la vara: rapado con un tatuaje en la sien, pañuelo de cuadros sobre la cara, chaleco y la vara larga con clavos.
    Hombros caídos hacia la vara, la cabeza ladeada y las dos manos en la vara a distinta altura."""
    r = Retrato(hexc(OJOS['piquero'])); r.fuerte += ("vara",)
    PIEL = (200, 168, 146); CHAL = (84, 66, 52); MADERA = (118, 86, 56)
    # hombros inclinados: el izquierdo (el de la vara) más alto
    r.forma([(4, 76), (5, 58), (14, 48), (30, 48), (46, 52), (55, 62), (56, 76)], (150, 140, 120), "camisa")
    r.forma([(10, 76), (11, 56), (19, 50), (26, 61), (24, 76)], CHAL, "chaleco_i"); r.forma([(50, 76), (48, 60), (40, 53), (34, 62), (36, 76)], CHAL, "chaleco_d")
    # la vara con clavos: veta de madera, nudos y una arista con luz
    r.trazo([(10, 76), (10, 4)], 3, MADERA, "vara")
    for y in range(4, 76):
        if azar(10, y) < 0.25: r.pon(10, y, mezcla(MADERA, (40, 26, 16), 0.45), "_veta")
        r.pon(9, y, mezcla(MADERA, (230, 200, 160), 0.3), "_veta_luz")
    for y in (20, 47): r.pon(10, y, (50, 32, 20), "_nudo"); r.pon(11, y, (50, 32, 20), "_nudo")
    for y in range(6, 30, 4): r.pon(7, y, (200, 200, 206), "_clavo"); r.pon(13, y + 2, (200, 200, 206), "_clavo")
    # la cabeza, un poco ladeada hacia la vara
    r.off = (-2, 1)
    cuello(r, 31, 40, 50, 6, PIEL)
    r.forma([(18, 28), (15, 31), (18, 35)], PIEL, "oreja_i"); r.forma([(42, 28), (45, 31), (42, 35)], PIEL, "oreja_d")
    cp = cara(r, [(22, 20), (30, 15), (38, 19), (41, 28), (39, 38), (34, 44), (26, 44), (21, 38), (19, 28)], PIEL)
    for (x, y) in [(x, y) for x in range(21, 40) for y in range(16, 24) if azar(x, y) < 0.12]:
        if (x - 2, y + 1) in r.px and r.px[(x - 2, y + 1)][1] == "cara": r.pon(x, y, mezcla(PIEL, (50, 40, 36), 0.3), "_rapado")
    for (x, y) in [(37, 22), (38, 23), (39, 24), (38, 25), (37, 26), (39, 26)]: r.pon(x, y, (60, 70, 90), "_tatuaje")
    r.ojos([(24, 28), (32, 28)], 2)
    cejas(r, [(23, 26), (24, 26), (25, 26), (32, 26), (33, 26), (34, 25)], mezcla(PIEL, (0, 0, 0), 0.45))
    r.forma([(20, 33), (30, 32), (40, 33), (40, 39), (34, 45), (26, 45), (20, 39)], (130, 60, 50), "panuelo",
            textura=lambda x, y, k, c: mezcla(c, (40, 20, 20), 0.35) if (x % 4 == 0 or y % 4 == 0) else None)
    r.forma([(40, 33), (45, 36), (43, 40), (40, 38)], (130, 60, 50), "nudo")
    r.off = (0, 0)
    vol = {(x - 2, y + 1) for (x, y) in cp}
    volumen(r, {q for q in vol if q in r.px and r.px[q][1] == "cara"}, PIEL, 30, (22, 31), menton=False)
    # mano de arriba: el brazo izquierdo sube doblado hasta agarrar la vara alto
    brazo(r, [(15, 52), (20, 66), (11, 46)], (150, 140, 120), "brazo", ancho=7)
    mano(r, 10, 45, PIEL, "mano", ancho=6, alto=5)
    # mano de abajo: el brazo derecho cruza por delante y la agarra más abajo
    brazo(r, [(45, 54), (40, 74), (13, 65)], (150, 140, 120), "brazo_d", ancho=7)
    mano(r, 11, 64, PIEL, "mano_d", ancho=6, alto=5, pulgar=-1)
    return r

def jinete():
    """Correo nocturno: el caballo negro, de perfil, le tapa un ojo; capa, sombrero de tres picos y el farol apagado."""
    r = Retrato(hexc(OJOS['jinete'])); r.fuerte += ("cabeza_caballo", "hocico", "farol")
    CAPA = (92, 72, 58); CAB = (66, 60, 70)
    r.forma([(1, 76), (3, 56), (12, 46), (26, 44), (40, 46), (48, 56), (50, 76)], CAPA, "capa")
    r.trazo([(26, 46), (26, 52)], 2, (150, 130, 80), "_broche")
    cuello(r, 23, 38, 47, 4, PALIDA)
    r.forma([(15, 46), (22, 43), (28, 46), (22, 50)], (170, 160, 146), "cuello_camisa")
    cara(r, [(17, 22), (30, 21), (31, 30), (29, 38), (24, 43), (19, 38), (16, 30)], PALIDA, sombra_y=25)
    r.ojos([(19, 29)], 2, gesto=False)
    cejas(r, [(18, 27), (19, 27), (20, 27)], (50, 40, 40))
    boca(r, [(20, 37), (21, 37), (22, 37)], PALIDA)
    # sombrero de tres picos
    r.forma([(8, 24), (16, 14), (24, 12), (32, 13), (38, 22), (30, 20), (24, 24), (16, 22)], (40, 36, 44), "tricornio")
    r.trazo([(10, 23), (24, 24), (36, 21)], 1, (140, 120, 80), "_ribete")
    # la cabeza del caballo, de perfil, mirando a la izquierda: quijada ancha, frente larga y hocico redondo que le tapa el otro ojo
    r.forma([(60, 14), (54, 12), (48, 11), (40, 16), (32, 23), (25, 30), (22, 36), (23, 42), (28, 45), (36, 44), (44, 46), (52, 52), (60, 54)], CAB, "cabeza_caballo")
    r.forma([(45, 12), (47, 3), (51, 11)], CAB, "oreja")
    r.forma([(52, 10), (60, 6), (60, 30), (56, 22)], (30, 26, 32), "crin")
    r.bola(43, 22, 1.5, 1.5, (20, 16, 20), "ojo_caballo", grano=0); r.pon(42, 21, (140, 130, 150), "ojo_caballo")
    for (x, y) in [(38, 20), (36, 22), (34, 24), (32, 26), (30, 28), (37, 21), (35, 23), (33, 25)]: r.pon(x, y, (200, 196, 190), "_lucero")
    r.forma([(22, 34), (28, 31), (31, 38), (29, 45), (23, 43)], (110, 102, 106), "hocico")
    r.pon(24, 36, (16, 12, 16), "_ollar"); r.pon(25, 37, (16, 12, 16), "_ollar")
    for (x, y) in [(23, 42), (24, 43), (25, 43), (26, 43)]: r.pon(x, y, (40, 34, 38), "_labio")
    for (x, y) in [(44, 30), (45, 34), (44, 38)]: r.pon(x, y, mezcla(CAB, (0, 0, 0), 0.35), "_quijada")
    r.trazo([(29, 40), (38, 34), (48, 30)], 1, (120, 90, 60), "brida")
    # el farol apagado en la mano, abajo
    brazo(r, [(10, 48), (5, 70), (12, 55)], (128, 104, 84), "brazo", ancho=6)
    mano(r, 12, 53, (120, 90, 64), "guante", ancho=5, alto=4)
    r.trazo([(12, 55), (12, 58)], 1, (100, 90, 80), "_asa_farol")
    r.forma([(9, 58), (15, 58), (15, 66), (9, 66)], (70, 66, 60), "farol", suave=False, textura=lambda x, y, k, c: (34, 32, 36) if 10 <= x <= 14 and 59 <= y <= 65 else None)
    return r

def volador():
    """Murciélago espía (vampiro común, según las fotos): cabeza redonda y peluda sin cuello, orejas grandes y rosadas abiertas
    hacia los lados, hoja nasal rosa en U, ojitos pequeños, boca abierta con los incisivos, pecho gris claro, nuca parda,
    alas oscuras con los dedos marcados y los codos alzados. Lleva el collar de su familia."""
    r = Retrato(hexc(OJOS['volador']))
    MEMB = (60, 46, 50); HUESO = (110, 74, 70); PARDO = (150, 112, 80); GRIS = (142, 134, 128); ROSA = (196, 128, 120)
    # alas: el brazo sube hasta el codo/muñeca, con el pulgar en garra, y la membrana cae con los dedos marcados
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        r.forma([(X(12), 50), (X(22), 26), (X(28), 30), (X(30), 48), (X(29), 76), (X(10), 76)], MEMB, "membrana%d" % lado,
                textura=lambda x, y, k, c, lado=lado: mezcla(c, (16, 10, 14), 0.45 * max(0.0, 1 - (abs(x - 30) - 10) / 12)))
        for (a, b) in [((X(22), 27), (X(29), 50)), ((X(22), 27), (X(26), 76)), ((X(22), 27), (X(17), 76))]:
            r.trazo([a, b], 1, HUESO, "_dedo%d%d" % (lado, b[0]))
        r.trazo([(X(13), 54), (X(18), 38), (X(22), 26)], lambda t: 3 if t < 0.5 else 2, HUESO, "brazo%d" % lado)
        r.trazo([(X(22), 26), (X(21), 21), (X(19), 19)], 1, (170, 130, 120), "pulgar%d" % lado)
    # cuerpo peludo: pecho gris claro
    pelo = lambda base: (lambda x, y, k, c: mezcla(c, mezcla(base, (255, 245, 230), 0.25), 0.6) if azar(x, y) < 0.06 else None)
    r.forma([(14, 76), (14, 56), (22, 46), (30, 44), (38, 46), (46, 56), (46, 76)], GRIS, "pecho", textura=pelo(GRIS))
    # orejas: grandes, abiertas hacia fuera, rosadas por dentro con pliegues
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        r.forma([(X(6), 24), (X(12), 12), (X(22), 3), (X(27), 4), (X(25), 14), (X(19), 26), (X(12), 30)], (124, 92, 80), "oreja%d" % lado,
                textura=lambda x, y, k, c, lado=lado: ROSA if (abs((x - 30) * lado - (12 + (26 - y) * 0.45)) < 3.2 and 7 < y < 26) else None)
        for (d, yy) in [(16, 18), (19, 13), (22, 8)]:
            r.pon(X(d), yy, (150, 90, 86), "_pliegue%d%d" % (lado, yy)); r.pon(X(d + 1), yy, (150, 90, 86), "_pliegue%d%d" % (lado, yy))
    # cabeza ancha y redonda, parda por arriba y gris en las mejillas
    r.forma([(30, 17), (40, 20), (46, 30), (45, 40), (38, 48), (30, 50), (22, 48), (15, 40), (14, 30), (20, 20)], PARDO, "cabeza",
            textura=lambda x, y, k, c: (mezcla(GRIS, c, 0.3) if y > 34 else None) if azar(x, y + 5) > 0.06 else mezcla(c, (220, 200, 170), 0.3))
    # ojitos pequeños junto a la hoja nasal
    # hoja nasal rosa en U, con las fosas
    r.forma([(27, 30), (30, 29), (33, 30), (34, 34), (32, 38), (28, 38), (26, 34)], ROSA, "nariz")
    for (x, y) in [(20, 30), (21, 29), (38, 29), (39, 30)]: r.pon(x, y, (20, 14, 16), "_ojo")
    r.ojos([(21, 30), (37, 30)], 2, gesto=False)
    r.pon(28, 35, (90, 40, 44), "nariz"); r.pon(32, 35, (90, 40, 44), "nariz")
    # boca abierta, encías rosas, los dos incisivos largos y los colmillos
    r.forma([(25, 39), (35, 39), (34, 44), (30, 46), (26, 44)], (70, 24, 34), "boca", grano=0)
    for (x, y) in [(29, 40), (29, 41), (30, 40), (30, 41), (31, 40), (31, 41), (26, 40), (34, 40)]: r.pon(x, y, (236, 228, 210), "_diente")
    for x in range(26, 35): r.pon(x, 39, ROSA, "_encia")
    for x in range(27, 34): r.pon(x, 45, (190, 120, 116), "_labio")
    # el collar de la familia, medio hundido en el pelo
    r.forma([(19, 49), (30, 52), (41, 49), (41, 52), (30, 55), (19, 52)], (190, 150, 70), "collar")
    r.bola(30, 55, 2, 2, (170, 60, 130), "gema", grano=0)
    return r

def ottavio():
    """Doña Ottavia Umbral, inspirada en Wraith (Deadlock): fedora negra de copa pellizcada con cinta y lazo de cuerda rosas
    y una carta en la cinta; mechón oscuro que le tapa un ojo; cuello blanco enorme y levantado en punta; pajarita rosa,
    camisa blanca con tirantes; abrigo negro a rayas sobre los hombros; mano mecánica dorada con cartas y una carta que flota."""
    r = Retrato(hexc(OJOS['heroe:ottavio']))
    ABR = (34, 30, 40); CAMISA = (224, 212, 228); PIEL = (150, 104, 80); MEL = (30, 22, 28); ROSA = (222, 76, 170)
    ORO_M = (196, 150, 70); NEGRO_S = (30, 26, 34)
    # el abrigo a rayas, echado sobre los hombros
    r.forma([(1, 76), (3, 56), (11, 47), (22, 45), (38, 45), (49, 47), (57, 56), (59, 76)], ABR, "abrigo",
            textura=lambda x, y, k, c: mezcla(c, (110, 100, 120), 0.3) if x % 4 == 1 and y > 50 and (x < 17 or x > 43) else None)
    # la melena larga por detrás
    r.forma([(17, 24), (43, 24), (45, 44), (38, 47), (37, 30), (23, 30), (21, 47), (15, 44)], MEL, "melena")
    # camisa blanca con los tirantes oscuros y sus botones
    r.forma([(17, 76), (19, 53), (30, 49), (41, 53), (43, 76)], CAMISA, "camisa")
    for (a, b) in [((23, 53), (22, 76)), ((37, 53), (38, 76))]:
        r.trazo([a, b], 1, (52, 42, 60), "_tirante%d" % a[0])
    cuello(r, 30, 40, 50, 4, PIEL)
    # el cuello de la camisa, enorme, levantado en dos puntas junto a la mandíbula
    r.forma([(24, 51), (13, 33), (17, 32), (27, 45)], CAMISA, "cuello_i", suave=False)
    r.forma([(36, 51), (47, 33), (43, 32), (33, 45)], CAMISA, "cuello_d", suave=False)
    # pajarita rosa
    r.forma([(24, 47), (30, 50), (24, 53)], ROSA, "pajarita_i", suave=False); r.forma([(36, 47), (30, 50), (36, 53)], ROSA, "pajarita_d", suave=False)
    r.bola(30, 50, 1.5, 1.5, mezcla(ROSA, (0, 0, 0), 0.2), "nudo", grano=0)
    # cara: mandíbula firme y pómulos altos
    cp = cara(r, [(24, 22), (36, 22), (38, 29), (37, 36), (33, 42), (28, 43), (24, 38), (22, 30)], PIEL, sombra_y=24)
    r.ojos([(32, 29)], 2, gesto=False)
    cejas(r, [(31, 27), (32, 26), (33, 26), (34, 27), (35, 27)], (30, 20, 24))
    nariz(r, 29, 30, 35, PIEL)
    for (x, y) in [(27, 38), (28, 38), (29, 38), (30, 38), (31, 38), (28, 39), (29, 39), (30, 39)]: r.pon(x, y, (80, 36, 58), "_labios")
    r.pon(35, 33, mezcla(PIEL, (0, 0, 0), 0.3), "_pomulo"); r.pon(36, 34, mezcla(PIEL, (0, 0, 0), 0.3), "_pomulo")
    # el mechón que cae de lado y le tapa un ojo
    r.forma([(19, 22), (31, 22), (29, 26), (27, 31), (26, 36), (23, 40), (19, 35)], MEL, "mechon",
            textura=lambda x, y, k, c: mezcla(c, (110, 80, 110), 0.4) if (x + y) % 7 == 0 and y < 34 else None)
    # la fedora: copa pellizcada, ala inclinada hacia abajo por el lado del mechón
    r.forma([(20, 21), (21, 13), (25, 10), (30, 12), (35, 10), (39, 13), (40, 21)], NEGRO_S, "copa")
    r.forma([(8, 25), (19, 20), (41, 19), (52, 17), (50, 21), (40, 23), (22, 25), (11, 27)], NEGRO_S, "ala")
    for x in range(20, 41): r.pon(x, 18, ROSA, "_cinta"); r.pon(x, 19, mezcla(ROSA, (0, 0, 0), 0.3), "_cinta")
    # el lazo de cuerda rosa, a un lado
    for (a, b, c) in [((38, 18), (42, 14), (44, 18)), ((38, 19), (43, 21), (45, 19))]: r.trazo([a, b, c], 2, ROSA, "_lazo%d" % b[1])
    # la carta metida en la cinta
    r.forma([(23, 12), (27, 11), (28, 18), (24, 19)], (236, 230, 220), "carta_sombrero", suave=False)
    r.pon(25, 14, (190, 40, 70), "carta_sombrero"); r.pon(26, 14, (190, 40, 70), "carta_sombrero"); r.pon(25, 15, (190, 40, 70), "carta_sombrero")
    # la mano mecánica dorada abajo a la derecha, con cartas en abanico
    for i, (bx, by, ang) in enumerate([(44, 62, -0.6), (47, 61, -0.2), (50, 61, 0.2), (53, 62, 0.6)]):
        ux, uy = math.sin(ang), -math.cos(ang)
        vx, vy = -uy, ux
        pts = [(bx - vx * 2.5, by - vy * 2.5), (bx + vx * 2.5, by + vy * 2.5), (bx + vx * 2.5 + ux * 10, by + vy * 2.5 + uy * 10), (bx - vx * 2.5 + ux * 10, by - vy * 2.5 + uy * 10)]
        r.forma(pts, [(250, 236, 246), (236, 214, 232), (214, 190, 212), (180, 156, 180), (150, 126, 150)], "carta%d" % i, suave=False)
        r.pon(bx + ux * 7, by + uy * 7, ROSA if i % 2 == 0 else (40, 34, 40), "carta%d" % i)
    brazo(r, [(46, 52), (57, 69), (49, 66)], (60, 54, 68), "brazo", ancho=7)
    r.trazo([(54, 74), (49, 67)], 3, ORO_M, "antebrazo_meca")
    for (x, y) in [(52, 71), (50, 68)]: r.pon(x, y, mezcla(ORO_M, (0, 0, 0), 0.5), "_remache")
    r.forma([(43, 64), (50, 61), (53, 66), (50, 70), (45, 70)], ORO_M, "mano_meca")
    for (x0) in (44, 47, 50): r.trazo([(x0, 64), (x0 + 1, 60)], 1, mezcla(ORO_M, (255, 240, 200), 0.3), "_dedo%d" % x0)
    for (x, y) in [(46, 67), (49, 67), (47, 70)]: r.pon(x, y, mezcla(ORO_M, (0, 0, 0), 0.45), "_junta")
    # la carta que flota en el otro lado, con el brillo rosa
    r.forma([(6, 44), (11, 42), (13, 50), (8, 52)], [(255, 200, 240), (250, 150, 222), ROSA, (170, 50, 130), (120, 30, 90)], "carta_flota", suave=False)
    r.pon(9, 47, (255, 240, 250), "carta_flota")
    for (x, y) in [(4, 42), (14, 40), (15, 53), (5, 54), (9, 39), (3, 48)]: r.pon(x, y, (236, 120, 210), "_brillo")
    # luz de borde: el canto del sombrero y la mejilla, para separarlos del fondo y del pelo
    luz_borde(r, ("copa", "ala"), (150, 120, 170), 0.55)
    for (x, y) in cp:
        if (x + 1, y) in r.px and r.px[(x + 1, y)][1] == "melena" and r.px[(x, y)][1] == "cara": r.px[(x, y)] = (mezcla(r.px[(x, y)][0], (230, 190, 200), 0.4), "cara")
    return r

TROPAS = [("guerrero", "Maton", guerrero), ("cazador", "Pistolero", cazador), ("arcanista", "Alquimista", arcanista), ("paladin", "Guardaesp.", paladin),
          ("picaro", "Sicario", picaro), ("capo", "Capo", capo), ("sicario", "Sicario fam.", sicario), ("matasanos", "Matasanos", matasanos),
          ("lider", "El Don", lider), ("piquero", "Vara", piquero), ("jinete", "Correo", jinete), ("volador", "Murcielago", volador),
          ("heroe:ottavio", "Ottavia", ottavio)]
TAMANO = {"paladin": 1.0}

if __name__ == "__main__":
    solo = sys.argv[1:] or None
    lista = []
    for clave, nombre, f in TROPAS:
        if solo and clave not in solo: continue
        if clave == "heroe:ottavio" and "--forzar" not in sys.argv: continue      # Ottavia sale de la propuesta del usuario (retoques-heroes/desde_propuesta.py)
        ESCALA[0] = TAMANO.get(clave, 1.0)
        r = f()
        ruta = os.path.join(DEST, "heroes", "ottavio.png") if clave.startswith("heroe:") else os.path.join(DEST, "nikaalia", clave + ".png")
        lista.append((nombre, guardar(r, ruta, hexc(OJOS[clave]))))
    hoja(lista, os.path.join(SP, os.environ.get("HOJA", "nikaalia_a_mano.png")), E=5 if solo else 4)
    print("ok", len(lista))
