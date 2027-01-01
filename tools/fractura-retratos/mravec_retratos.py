"""Mravec, retrato a retrato. Insectos de verdad (y un hombre serpiente). Cada tropa tiene su propio cuerpo:
jorobas de caparazón, abdómenes, pronotos, garras de cavar, mandíbulas abiertas... nada de hombros humanos.
Inspiración: Qiraji (Ahn'Qiraj) y tiránidos."""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from retrato_px import ESCALA, azar, Retrato, rampa, mezcla, hexc, guardar, hoja, spline, W, H
SP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "hojas"); os.makedirs(SP, exist_ok=True)   # hojas de revisión
DEST = os.environ.get("DEST_RETRATOS") or r"C:\Users\mherr\OneDrive\Desktop\dnd\dnd_compendio\assets\fractura\retratos"
OJOS = {'guerrero': '#ffb03a', 'cazador': '#b6f23a', 'arcanista': '#e8ff7a', 'paladin': '#ff8a3a', 'picaro': '#ffb03a', 'quimera': '#ff5a3a',
        'zapadora': '#ffb03a', 'nodriza': '#3a2a10', 'lider': '#fff0a0', 'piquero': '#ffb03a', 'volador': '#1c1a16', 'jinete_alado': '#ff8a3a',
        'catafracto': '#ff8a3a', 'heroe:zaphar': '#fff0a0'}

OBS = (58, 48, 70); ORO = (176, 136, 64); CARNE = (112, 58, 78); BRONCE = (150, 104, 52)

# ---------------- piezas comunes ----------------
def bandas(r, pix, color, filas, curva=4, cx=30, ancho=26, borde=True):
    """juntas entre placas de caparazón: una línea oscura y, debajo, el canto claro de la placa siguiente"""
    rr = rampa(color)
    for yy in filas:
        for x in range(0, W):
            y = int(round(yy + ((x - cx) / ancho) ** 2 * curva))
            if (x, y) in pix:
                r.pon(x, y, rr[4], "_junta")
                if borde and (x, y + 1) in pix: r.pon(x, y + 1, rr[1], "_junta")

def pata(r, puntos, color, pieza, garra=True, ancho=(3, 2, 2), puas=False):
    """pata o garra segmentada, con sus articulaciones marcadas"""
    rr = rampa(color)
    for i, (a, b) in enumerate(zip(puntos, puntos[1:])):
        r.tramo(a, b, ancho[min(i, len(ancho) - 1)], rr[1], rr[3], pieza)
        if puas and i >= 1:
            for t in (0.3, 0.6):
                px_, py_ = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
                d = math.hypot(b[0] - a[0], b[1] - a[1]) or 1
                r.pon(px_ - (b[1] - a[1]) / d * 2, py_ + (b[0] - a[0]) / d * 2, rr[0], pieza)
    for (x, y) in puntos[1:-1]: r.pon(x, y, rr[0], pieza)
    if garra:
        (ax, ay), (bx, by) = puntos[-2], puntos[-1]
        d = math.hypot(bx - ax, by - ay) or 1
        r.pon(bx + (bx - ax) / d * 1.2, by + (by - ay) / d * 1.2, rr[4], pieza)

def antena(r, puntos, color, pieza="antena", maza=False):
    rr = rampa(color)
    pts = spline(puntos, 6, False)
    for a, b in zip(pts, pts[1:]): r.linea(a, b, rr[3], pieza)
    r.pon(*puntos[-1], rr[1], pieza)
    if maza: r.bola(puntos[-1][0], puntos[-1][1], 1.3, 1.3, color, pieza, grano=0)

def ojo_compuesto(r, cx, cy, rx, ry, base, pieza="ojo_c"):
    """ojo compuesto: oscuro, con facetas y un reflejo arriba; el punto que brilla lo pone r.ojos"""
    for y in range(int(cy - ry), int(cy + ry) + 1):
        for x in range(int(cx - rx), int(cx + rx) + 1):
            if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1:
                c = base if (x + y) % 2 else mezcla(base, (0, 0, 0), 0.28)
                if x <= cx - rx * 0.3 and y <= cy - ry * 0.3: c = mezcla(base, (255, 255, 255), 0.3)
                r.pon(x, y, c, pieza)

def mandibula(r, lado, cx, y, pts_rel, color, pieza="mandibula", ancho=None):
    pts = [(cx + lado * dx, y + dy) for dx, dy in pts_rel]
    r.trazo(pts, ancho or (lambda t: 3 if t < 0.4 else 2 if t < 0.8 else 1), color, pieza + str(lado))

def textura_quitina(oscuro, n=9):
    return lambda x, y, k, c: mezcla(c, oscuro, 0.35) if (azar(x + n, y * 3) < 1.0 / n * 0.55 and k >= 2) else None

# ---------------- las tropas ----------------
def guerrero():
    """Guerrera de la Colmena: joroba de caparazón alta detrás de la cabeza, con hojas doradas; la cabeza baja y adelantada.
    Cuatro brazos: los de arriba sostienen la lanza, los de abajo el escudo de quitina."""
    r = Retrato(hexc(OJOS['guerrero']))
    for (a, b, c, w) in [((17, 30), (9, 17), (6, 5), 4), ((24, 25), (20, 12), (21, 2), 3), ((43, 30), (51, 17), (54, 5), 4), ((36, 25), (40, 12), (39, 2), 3)]:
        r.trazo([a, b, c], lambda t, w=w: w if t < 0.35 else w - 1 if t < 0.7 else 1, ORO, "hoja%d" % a[0])
    jor = r.forma([(1, 76), (2, 58), (6, 42), (14, 30), (30, 23), (46, 30), (54, 42), (58, 58), (59, 76)], OBS, "joroba", textura=textura_quitina((30, 22, 40)))
    bandas(r, jor, OBS, [40, 58], curva=7, ancho=28)
    pe = r.forma([(21, 50), (39, 50), (41, 76), (19, 76)], (84, 62, 80), "pecho")
    bandas(r, pe, CARNE, [56, 62, 68, 74], curva=1, ancho=10, borde=False)
    r.forma([(30, 28), (37, 30), (40, 37), (38, 45), (33, 51), (30, 53), (27, 51), (22, 45), (20, 37), (23, 30)], OBS, "cabeza", textura=textura_quitina((30, 22, 40), 7))
    ojo_compuesto(r, 23, 38, 2.5, 3.5, (86, 46, 22)); ojo_compuesto(r, 37, 38, 2.5, 3.5, (86, 46, 22))
    r.ojos([(22, 39), (36, 39)], 2)
    r.pon(30, 33, ORO, "cabeza"); r.pon(30, 34, mezcla(ORO, (0, 0, 0), 0.4), "cabeza")
    mandibula(r, -1, 30, 49, [(2, 0), (5, 3), (8, 8), (10, 12)], ORO); mandibula(r, 1, 30, 49, [(2, 0), (5, 3), (8, 8), (10, 12)], ORO)
    antena(r, [(27, 30), (23, 22), (16, 20)], OBS); antena(r, [(33, 30), (37, 22), (44, 20)], OBS)
    pata(r, [(16, 60), (8, 62), (10, 70)], OBS, "brazo_bajo_i", garra=False)
    r.forma([(1, 52), (8, 49), (15, 54), (14, 70), (7, 75), (1, 69)], BRONCE, "escudo", textura=lambda x, y, k, c: mezcla(c, (40, 26, 14), 0.35) if (x + 2 * y) % 9 == 0 else None)
    pata(r, [(44, 52), (52, 50), (51, 42)], OBS, "brazo_alto_d", garra=False)
    r.linea((51, 76), (48, 4), (96, 72, 46), "lanza"); r.linea((52, 76), (49, 4), (66, 48, 30), "lanza")
    r.trazo([(47, 10), (48, 1), (49, 10)], 2, (196, 192, 176), "punta")
    pata(r, [(16, 52), (8, 48), (6, 40)], OBS, "brazo_alto_i", ancho=(3, 2))
    return r

def cazador():
    """Escupidor: el abdomen lleno de ácido se alza por detrás como un saco que brilla; la cabeza, pequeña, va muy baja."""
    r = Retrato(hexc(OJOS['cazador']))
    CAR = (70, 76, 46); ACIDO = (120, 190, 60)
    sac = r.forma([(5, 50), (6, 28), (16, 10), (30, 5), (44, 10), (54, 28), (55, 50), (44, 58), (16, 58)], (74, 80, 50), "saco", textura=textura_quitina((40, 44, 26), 7))
    for (yy, an) in [(15, 2), (26, 3), (38, 2), (49, 1)]:
        for (x, y) in sac:
            d = y - (yy + ((x - 30) / 24) ** 2 * 6)
            if 0 <= d < an:
                borde = abs(x - 30) > 20
                r.pon(x, y, (150, 214, 90) if (d == 0 and not borde) else (100, 160, 56), "_luz")
            elif d == an and abs(x - 30) < 22: r.pon(x, y, (112, 120, 76), "_luz")
    for (x, y) in [(20, 20), (21, 21), (38, 31), (24, 43)]: r.pon(x, y, (126, 170, 80), "_vena")
    pata(r, [(16, 64), (6, 56), (2, 68)], CAR, "pata_i"); pata(r, [(44, 64), (54, 56), (58, 68)], CAR, "pata_d")
    pata(r, [(18, 70), (10, 66), (8, 76)], CAR, "pata_i2"); pata(r, [(42, 70), (50, 66), (52, 76)], CAR, "pata_d2")
    t = r.forma([(14, 76), (16, 62), (24, 55), (36, 55), (44, 62), (46, 76)], CAR, "torax", textura=textura_quitina((36, 40, 22)))
    bandas(r, t, CAR, [66, 72], curva=2, ancho=16)
    r.forma([(30, 44), (37, 46), (39, 52), (35, 58), (25, 58), (21, 52), (23, 46)], CAR, "cabeza")
    ojo_compuesto(r, 25, 50, 2, 2, (30, 40, 20)); ojo_compuesto(r, 35, 50, 2, 2, (30, 40, 20))
    r.ojos([(24, 50), (34, 50)], 2)
    r.bola(30, 60, 4, 3, [(196, 240, 140), (150, 214, 90), ACIDO, (70, 130, 40), (44, 90, 30)], "boca", grano=0)
    mandibula(r, -1, 30, 57, [(2, 0), (5, 3), (3, 6)], (60, 50, 30)); mandibula(r, 1, 30, 57, [(2, 0), (5, 3), (3, 6)], (60, 50, 30))
    for (x, y0, n) in [(27, 63, 5), (31, 63, 9), (34, 62, 4)]:
        for k in range(n): r.pon(x, y0 + k, ACIDO if k < n - 1 else (200, 244, 150), "_gota")
    antena(r, [(27, 45), (22, 40), (17, 41)], CAR); antena(r, [(33, 45), (38, 40), (43, 41)], CAR)
    return r

def arcanista():
    """Sacerdote de la Colmena: mantis. Cabeza triangular sobre un cuello largo, velo que cae, garras raptoras juntas."""
    r = Retrato(hexc(OJOS['arcanista']))
    MAN = (110, 136, 70); VELO = (78, 44, 72)
    r.forma([(22, 26), (30, 24), (38, 26), (50, 46), (56, 76), (4, 76), (10, 46)], VELO, "velo",
            textura=lambda x, y, k, c: mezcla(c, (0, 0, 0), 0.2) if azar(x, y + 9) < 0.05 else None)
    r.forma([(26, 56), (27, 34), (33, 34), (34, 56)], MAN, "cuello")
    pata(r, [(20, 72), (14, 58), (24, 48), (29, 54)], MAN, "garra_i", ancho=(4, 3, 2), puas=True)
    pata(r, [(40, 72), (46, 58), (36, 48), (31, 54)], MAN, "garra_d", ancho=(4, 3, 2), puas=True)
    r.forma([(15, 17), (22, 13), (30, 15), (38, 13), (45, 17), (40, 26), (33, 35), (30, 37), (27, 35), (20, 26)], MAN, "cabeza")
    ojo_compuesto(r, 17, 18, 3, 3.5, (96, 122, 44)); ojo_compuesto(r, 43, 18, 3, 3.5, (96, 122, 44))
    r.ojos([(16, 19), (42, 19)], 2, gesto=False)
    for (x, y) in [(28, 17), (32, 17), (30, 15)]: r.pon(x, y, (200, 210, 120), "cabeza")
    r.pon(29, 34, (50, 60, 30), "cabeza"); r.pon(31, 34, (50, 60, 30), "cabeza")
    antena(r, [(28, 14), (24, 6), (17, 1)], MAN); antena(r, [(32, 14), (36, 6), (43, 1)], MAN)
    r.linea((53, 76), (52, 34), (110, 80, 40), "baculo"); r.linea((54, 76), (53, 34), (76, 54, 26), "baculo")
    r.bola(52, 30, 3.5, 4, [(255, 230, 160), (236, 176, 70), (200, 130, 40), (150, 90, 28), (100, 56, 20)], "ambar", grano=0)
    r.pon(51, 29, (255, 250, 220), "ambar")
    return r

def paladin():
    """Centinela de quitina: escarabajo hércules. Pronoto enorme y brillante del que sale el cuerno largo;
    debajo, la cabeza pequeña con un cuerno corto que sube a su encuentro."""
    r = Retrato(hexc(OJOS['paladin']))
    ESC = (58, 66, 90)
    brillo = lambda x, y, k, c: (176, 190, 214) if k == 0 else None
    r.forma([(0, 76), (2, 60), (10, 52), (30, 50), (50, 52), (58, 60), (60, 76)], ESC, "elitros", textura=brillo)
    for y in range(52, 76): r.pon(30, y, (16, 18, 26), "_costura")
    pata(r, [(10, 58), (3, 48), (1, 40)], ESC, "pata_i", ancho=(4, 3), puas=True); pata(r, [(50, 58), (57, 48), (59, 40)], ESC, "pata_d", ancho=(4, 3), puas=True)
    r.forma([(8, 52), (10, 36), (18, 26), (30, 22), (42, 26), (50, 36), (52, 52), (40, 48), (30, 47), (20, 48)], ESC, "pronoto", textura=brillo)
    r.trazo([(30, 26), (29, 14), (31, 5), (36, 1)], lambda t: 6 if t < 0.25 else 5 if t < 0.5 else 3 if t < 0.8 else 2, ESC, "cuerno")
    for y in range(12, 22): r.pon(31, y, (120, 60, 34), "_pelo")
    r.forma([(23, 48), (30, 45), (37, 48), (36, 56), (30, 59), (24, 56)], ESC, "cabeza")
    r.trazo([(30, 52), (30, 44), (31, 38)], lambda t: 3 if t < 0.5 else 2, (60, 66, 84), "cuerno_bajo")
    r.ojos([(24, 51), (34, 51)], 2)
    return r

def picaro():
    """Acechador de arena, hombre serpiente: capucha de cobra abierta (por delante, pálida y con bandas oscuras),
    cabeza en cuña con pupilas de rendija, cuerpo envuelto en tela del desierto y una daga curva."""
    r = Retrato(hexc(OJOS['picaro']))
    ESC = (150, 116, 70); PALIDO = (210, 186, 140); DIB = (70, 48, 30); TELA = (110, 84, 62)
    def capucha_tex(x, y, k, c):
        if abs(x - 30) < 7 - max(0, y - 50) * 0.3 and y > 36:
            if y in (45, 46, 52): return DIB
            return mezcla(PALIDO, c, 0.45)
        if azar(x, y + 21) < 0.1 or ((x - 30) ** 2 + (y - 30) ** 2 > 330 and azar(x + 4, y) < 0.3): return mezcla(c, DIB, 0.5)
        return None
    r.forma([(30, 10), (41, 14), (51, 24), (55, 36), (51, 48), (40, 57), (20, 57), (9, 48), (5, 36), (9, 24), (19, 14)], ESC, "capucha", textura=capucha_tex)
    # la tela del desierto envuelve los hombros y sube cruzada hasta el cuello
    r.forma([(1, 76), (3, 64), (14, 55), (24, 58), (30, 66), (36, 58), (46, 55), (57, 64), (59, 76)], TELA, "tela",
            textura=lambda x, y, k, c: mezcla(c, (60, 44, 32), 0.35) if azar(x, y + 3) < 0.06 else None)
    r.forma([(14, 56), (24, 57), (40, 74), (30, 76), (12, 62)], (96, 60, 46), "pliegue",
            textura=lambda x, y, k, c: (150, 120, 70) if (x - y) % 11 == 0 else None)
    r.forma([(30, 20), (37, 21), (41, 26), (39, 32), (34, 38), (30, 40), (26, 38), (21, 32), (19, 26), (23, 21)], ESC, "cabeza",
            textura=lambda x, y, k, c: mezcla(c, DIB, 0.55) if ((x + y) % 4 == 0 and y < 30) else None)
    for (x, y) in [(24, 24), (25, 23), (35, 23), (36, 24)]: r.pon(x, y, DIB, "cabeza")
    r.ojos([(23, 27), (35, 27)], 2, gesto=True)
    r.pon(24, 27, (30, 18, 8), "cabeza"); r.pon(36, 27, (30, 18, 8), "cabeza")
    for (x, y) in [(27, 36), (33, 36), (28, 37), (29, 37), (30, 37), (31, 37), (32, 37)]: r.pon(x, y, DIB, "cabeza")
    r.pon(28, 33, DIB, "cabeza"); r.pon(32, 33, DIB, "cabeza")
    for (x, y) in [(30, 38), (30, 39), (30, 40), (29, 41), (31, 41)]: r.pon(x, y, (170, 50, 56), "_lengua")
    r.trazo([(50, 76), (52, 66), (50, 60)], 4, TELA, "manga")
    r.bola(50, 59, 2.5, 2, ESC, "mano", grano=0)
    r.trazo([(50, 57), (49, 48), (51, 41), (55, 38)], lambda t: 2 if t < 0.7 else 1, (190, 184, 166), "daga")
    r.trazo([(47, 57), (53, 57)], 1, ORO, "guarda")
    return r

def quimera():
    """Quimera de enjambre: nada en ella va a juego. Guadaña de mantis a un lado, pinza de escorpión al otro,
    una sola ala de avispa, la cola enroscada por arriba, placas robadas de otros bichos y ojos distintos."""
    r = Retrato(hexc(OJOS['quimera']))
    VERDE = (84, 104, 58); ROJO = (140, 62, 40); AMAR = (176, 150, 60); MORADO = (80, 56, 90)
    r.forma([(22, 40), (4, 18), (1, 26), (2, 34), (14, 46)], (190, 200, 192), "ala", textura=lambda x, y, k, c: (120, 130, 124) if (x + y) % 7 == 0 else None)
    r.trazo([(42, 58), (54, 44), (55, 22), (46, 10), (36, 9)], lambda t: 5 if t < 0.25 else 4 if t < 0.6 else 3, ROJO, "cola")
    for (x, y) in [(54, 40), (55, 32), (54, 24), (50, 15), (43, 10)]: r.pon(x, y, (70, 30, 20), "_anillo"); r.pon(x + 1, y, (70, 30, 20), "_anillo")
    r.trazo([(36, 9), (31, 12), (30, 17)], lambda t: 3 if t < 0.5 else 1, (220, 200, 150), "aguijon")
    r.forma([(2, 76), (4, 62), (12, 52), (26, 49), (40, 50), (50, 56), (57, 66), (58, 76)], VERDE, "cuerpo", textura=textura_quitina((40, 50, 28)))
    r.forma([(4, 64), (12, 56), (22, 58), (20, 70), (6, 72)], ROJO, "placa_roja")
    r.forma([(36, 60), (48, 58), (54, 66), (46, 74), (36, 72)], AMAR, "placa_amarilla", textura=lambda x, y, k, c: (50, 40, 22) if (x + y // 2) % 5 == 0 else None)
    r.forma([(22, 66), (32, 64), (34, 75), (22, 75)], MORADO, "placa_morada")
    for (x, y) in [(21, 62), (22, 63), (23, 64), (34, 63), (35, 64), (33, 70), (21, 71)]: r.pon(x, y, CARNE, "_costura")
    for i in range(4): r.trazo([(52 + i, 60 + i * 4), (58, 58 + i * 4)], 1, (150, 110, 60), "_patita%d" % i)
    r.forma([(29, 26), (38, 28), (41, 36), (37, 46), (28, 49), (20, 44), (18, 34), (22, 28)], (96, 106, 66), "cabeza")
    ojo_compuesto(r, 24, 35, 4, 5, (110, 30, 26))
    r.ojos([(23, 35), (35, 32), (38, 35), (35, 38)], 1, gesto=False)
    r.pon(24, 35, hexc(OJOS['quimera']), "ojos")
    mandibula(r, -1, 30, 46, [(2, 0), (7, 4), (6, 10), (2, 12)], (200, 188, 150))
    mandibula(r, 1, 30, 46, [(2, 0), (5, 3), (4, 6)], (110, 70, 50))
    pata(r, [(14, 56), (6, 48), (9, 30), (14, 38)], (110, 150, 70), "guadana", ancho=(4, 3, 2), puas=True)
    pata(r, [(46, 58), (52, 54), (51, 46)], ROJO, "brazo_pinza", garra=False, ancho=(4, 3))
    r.forma([(47, 46), (50, 38), (54, 36), (55, 42), (53, 46)], ROJO, "pinza1"); r.forma([(52, 47), (58, 43), (59, 48), (55, 50)], ROJO, "pinza2")
    return r

def zapadora():
    """Zapadora: grillo topo. Pronoto aterciopelado como una capucha cilíndrica, cabeza chica,
    y las patas de cavar delante: anchas, planas y con dientes."""
    r = Retrato(hexc(OJOS['zapadora']))
    TIE = (112, 80, 52); VEL = (92, 66, 44)
    terciopelo = lambda x, y, k, c: mezcla(c, (150, 120, 84), 0.25) if (azar(x + 7, y) < 0.08 and k < 3) else None
    cu = r.forma([(0, 76), (2, 62), (12, 54), (30, 52), (48, 54), (58, 62), (60, 76)], VEL, "cuerpo", textura=terciopelo)
    bandas(r, cu, VEL, [64, 70], curva=3, ancho=28)
    r.forma([(13, 52), (14, 30), (20, 19), (30, 16), (40, 19), (46, 30), (47, 52), (40, 57), (20, 57)], TIE, "pronoto", textura=terciopelo)
    for y in range(20, 34): r.pon(30, y, (70, 50, 32), "_surco")
    r.forma([(22, 36), (30, 32), (38, 36), (39, 44), (34, 50), (26, 50), (21, 44)], (120, 88, 58), "cabeza")
    for (x, y) in [(26, 35), (27, 34), (28, 34)]: r.pon(x, y, (170, 136, 96), "cabeza")
    r.ojos([(23, 39), (35, 39)], 2)
    antena(r, [(27, 34), (22, 28), (14, 26)], TIE); antena(r, [(33, 34), (38, 28), (46, 26)], TIE)
    mandibula(r, -1, 30, 49, [(1, 0), (4, 3), (2, 5)], (60, 40, 24)); mandibula(r, 1, 30, 49, [(1, 0), (4, 3), (2, 5)], (60, 40, 24))
    for lado in (-1, 1):
        cx = 30 + lado * 20
        r.trazo([(30 + lado * 8, 66), (30 + lado * 16, 62), (cx, 54)], lambda t: 6 if t < 0.5 else 5, TIE, "antebrazo%d" % lado)
        r.forma([(cx - lado * 6, 56), (cx - lado * 6, 46), (cx - lado * 2, 40), (cx + lado * 5, 40), (cx + lado * 9, 46), (cx + lado * 7, 56), (cx, 59)], (176, 138, 92), "pala%d" % lado,
                textura=lambda x, y, k, c: mezcla(c, (90, 66, 42), 0.35) if azar(x, y + 2) < 0.1 else None)
        for i, (dx, dy) in enumerate([(-5, -1), (-1, -4), (3, -4), (7, -1)]):
            bx, by = cx + lado * dx, 41 + dy * 0.2
            r.trazo([(bx, by + 2), (bx + lado * dx * 0.25, by - 4 + abs(dx) * 0.2)], lambda t: 2 if t < 0.6 else 1, (70, 50, 34), "diente%d%d" % (lado, i))
    for (x, y) in [(24, 60), (36, 59), (8, 36), (52, 35), (4, 30), (57, 30), (12, 33)]: r.bola(x, y, 1.3, 1.1, (124, 98, 70), "_tierra%d" % x, grano=0)
    return r

def nodriza():
    """Nodriza: polilla. Antenas de pluma, collar de pelo espeso, alas plegadas como un manto con ojos pintados,
    y en brazos una larva envuelta en seda."""
    r = Retrato(hexc(OJOS['nodriza']))
    POL = (150, 120, 104); PELO = (220, 206, 184); MANTO = (110, 88, 76)
    for lado in (-1, 1):
        tallo = [(30 + lado * 3, 18), (30 + lado * 10, 8), (30 + lado * 20, 3)]
        antena(r, tallo, POL, "antena%d" % lado)
        sp = spline(tallo, 4, False)
        for t in range(1, len(sp)):
            p = sp[t]
            r.linea(p, (p[0] + lado * 1, p[1] - 3), (170, 146, 120), "_pluma%d%d" % (lado, t))
            r.linea(p, (p[0] + lado * 3, p[1] + 1), (170, 146, 120), "_plumb%d%d" % (lado, t))
    def ojo_ala(x, y, k, c):
        # rayas en zigzag de polilla, una clara y una oscura
        return None
    r.forma([(0, 76), (1, 56), (10, 40), (30, 34), (50, 40), (59, 56), (60, 76)], MANTO, "manto", textura=ojo_ala)
    # el collar de pelo: mechones irregulares
    mech = [(9, 50), (12, 43), (17, 43), (19, 37), (25, 39), (30, 35), (35, 39), (41, 37), (43, 43), (48, 43), (51, 50), (45, 55), (38, 53), (30, 56), (22, 53), (15, 55)]
    r.forma(mech, (176, 160, 138), "_collar", textura=lambda x, y, k, c: mezcla(c, (130, 116, 96), 0.4) if azar(x, y + 6) < 0.15 else None)
    # cabeza peluda, ojos grandes a los lados y un copete
    r.forma([(30, 14), (36, 16), (40, 23), (38, 32), (30, 38), (22, 32), (20, 23), (24, 16)], POL, "cabeza",
            textura=lambda x, y, k, c: mezcla(c, (200, 176, 150), 0.3) if azar(x, y + 5) < 0.15 else None)
    for (x, y) in [(27, 13), (29, 12), (31, 12), (33, 13), (28, 14), (32, 14)]: r.pon(x, y, (180, 156, 130), "_copete")
    ojo_compuesto(r, 22, 25, 3, 4.5, (58, 44, 30)); ojo_compuesto(r, 38, 25, 3, 4.5, (58, 44, 30))
    r.ojos([(21, 26), (37, 26)], 2, gesto=False)
    # la trompa enrollada
    for (x, y) in [(30, 33), (30, 34), (31, 35), (30, 36), (29, 35)]: r.pon(x, y, (90, 64, 50), "_trompa")
    # la larva, gorda y en anillos, acunada en dos brazos finos
    r.forma([(18, 66), (22, 60), (30, 58), (40, 60), (44, 66), (38, 70), (28, 69), (22, 70)], (226, 218, 196), "larva",
            textura=lambda x, y, k, c: (176, 166, 146) if (x - 18) % 4 == 0 else None)
    r.bola(41, 63, 2.5, 2.5, (190, 130, 80), "cabeza_larva", grano=0)
    # dos brazos finos de polilla, segmentados, que bajan de los hombros y acunan la larva por debajo
    pata(r, [(14, 52), (12, 64), (20, 71), (26, 70)], (170, 140, 120), "brazo_i", garra=False, ancho=(3, 3, 2))
    pata(r, [(46, 52), (48, 64), (40, 71), (34, 70)], (170, 140, 120), "brazo_d", garra=False, ancho=(3, 3, 2))
    return r

def lider():
    """La Voz de la Reina: alta y estrecha. Cabeza larga con corona de púas de ámbar, cuello fino,
    alas largas que caen como un manto y dos pares de brazos delgados cruzados."""
    r = Retrato(hexc(OJOS['lider']))
    REG = (66, 50, 34); AMB = (226, 160, 60)
    def iris(x, y, k, c):
        t = ((x * 2 + y) % 14) / 14
        return mezcla(c, [(130, 170, 180), (170, 140, 180), (190, 180, 130)][int(t * 3)], 0.3)
    for lado in (-1, 1):
        r.forma([(30 + lado * 3, 32), (30 + lado * 18, 34), (30 + lado * 27, 60), (30 + lado * 25, 76), (30 + lado * 6, 76)], (150, 156, 162), "ala%d" % lado, textura=iris)
        for k in range(3): r.linea((30 + lado * 6, 36), (30 + lado * (12 + k * 6), 76), (100, 104, 110), "_nervio%d%d" % (lado, k))
    cu = r.forma([(18, 76), (20, 54), (25, 44), (35, 44), (40, 54), (42, 76)], REG, "cuerpo", textura=textura_quitina((40, 30, 20)))
    bandas(r, cu, REG, [52, 59, 66, 73], curva=1, ancho=12)
    r.forma([(27, 44), (27, 34), (33, 34), (33, 44)], REG, "cuello")
    pata(r, [(20, 56), (26, 62), (36, 58)], REG, "brazo1", garra=False, ancho=(2, 2)); pata(r, [(40, 56), (34, 62), (24, 58)], REG, "brazo2", garra=False, ancho=(2, 2))
    pata(r, [(21, 64), (27, 70), (37, 67)], REG, "brazo3", garra=False, ancho=(2, 2)); pata(r, [(39, 64), (33, 70), (23, 67)], REG, "brazo4", garra=False, ancho=(2, 2))
    r.forma([(30, 13), (36, 16), (37, 26), (34, 34), (30, 37), (26, 34), (23, 26), (24, 16)], REG, "cabeza", textura=textura_quitina((40, 30, 20), 6))
    for (x, y) in [(25, 23), (26, 23), (27, 24), (33, 23), (34, 23), (35, 24)]: r.pon(x, y, (24, 16, 10), "cabeza")
    r.ojos([(25, 24), (33, 24)], 2)
    mandibula(r, -1, 30, 34, [(1, 0), (3, 2), (1, 4)], ORO); mandibula(r, 1, 30, 34, [(1, 0), (3, 2), (1, 4)], ORO)
    for (bx, alto) in [(24, 5), (26, 8), (28, 10), (30, 12), (32, 10), (34, 8), (36, 5)]:
        r.trazo([(bx, 17), (bx + (bx - 30) * 0.25, 17 - alto)], lambda t: 2 if t < 0.5 else 1, AMB, "corona")
    r.bola(30, 16, 2, 1.5, (255, 226, 150), "gema", grano=0)
    return r

def piquero():
    """Lancera de la Colmena: hormiga mandíbula-trampa. Cabeza larga y las mandíbulas abiertas del todo,
    rectas, cruzando el retrato de lado a lado con los dientes en la punta."""
    r = Retrato(hexc(OJOS['piquero']))
    ROJ = (124, 62, 38)
    pata(r, [(22, 62), (10, 58), (4, 70)], ROJ, "pata_i"); pata(r, [(38, 62), (50, 58), (56, 70)], ROJ, "pata_d")
    pata(r, [(22, 68), (14, 68), (10, 76)], ROJ, "pata_i2"); pata(r, [(38, 68), (46, 68), (50, 76)], ROJ, "pata_d2")
    r.forma([(18, 76), (20, 62), (26, 54), (34, 54), (40, 62), (42, 76)], ROJ, "torax", textura=textura_quitina((60, 28, 16)))
    r.bola(30, 74, 9, 6, ROJ, "nudo")
    r.forma([(30, 16), (37, 18), (40, 26), (39, 38), (36, 48), (30, 52), (24, 48), (21, 38), (20, 26), (23, 18)], ROJ, "cabeza", textura=textura_quitina((60, 28, 16), 7))
    for y in range(20, 40): r.pon(30, y, (70, 34, 20), "_surco")
    ojo_compuesto(r, 22, 32, 2, 3, (60, 30, 16)); ojo_compuesto(r, 38, 32, 2, 3, (60, 30, 16))
    r.ojos([(21, 33), (37, 33)], 2)
    antena(r, [(26, 20), (16, 14), (12, 22)], ROJ); antena(r, [(34, 20), (44, 14), (48, 22)], ROJ)
    for lado in (-1, 1):
        r.trazo([(30 + lado * 3, 48), (30 + lado * 12, 47), (30 + lado * 28, 45)], lambda t: 3 if t < 0.2 else 2, (196, 150, 90), "pica%d" % lado)
        for d in range(3): r.pon(30 + lado * (27 - d), 43 - (1 if d == 1 else 0), (232, 222, 196), "pica%d" % lado)
    r.pon(29, 52, (220, 200, 160), "_pelo"); r.pon(31, 52, (220, 200, 160), "_pelo")
    return r

def volador():
    """Avispa de guerra: avispón gigante. Cara ancha arriba y estrecha en las mandíbulas, ojos en riñón,
    tres ocelos, tórax oscuro y peludo, alas que asoman a los lados."""
    r = Retrato(hexc(OJOS['volador']))
    NAR = (196, 156, 56); NE = (40, 32, 26)
    for lado in (-1, 1):
        r.forma([(30 + lado * 10, 46), (30 + lado * 28, 26), (30 + lado * 30, 38), (30 + lado * 18, 54)], (196, 190, 166), "ala%d" % lado,
                textura=lambda x, y, k, c: (150, 140, 116) if (x - y) % 7 == 0 else None)
    ab = r.forma([(8, 76), (10, 62), (30, 58), (50, 62), (52, 76)], (190, 150, 50), "abdomen")
    for (y0, y1) in [(64, 67), (71, 74)]:
        for (x, y) in ab:
            if y0 <= y - abs(x - 30) * 0.12 <= y1: r.pon(x, y, (54, 40, 26), "_banda")
    r.forma([(14, 62), (18, 50), (30, 46), (42, 50), (46, 62), (30, 64)], NE, "torax",
            textura=None)
    # la cabeza: triangular, ancha arriba; casi toda la cara son los dos ojos
    r.forma([(30, 15), (41, 17), (45, 25), (41, 37), (35, 45), (30, 47), (25, 45), (19, 37), (15, 25), (19, 17)], NAR, "cabeza",
            textura=lambda x, y, k, c: NE if y < 18 or (abs(x - 30) <= 1 and 18 <= y < 24) else None)
    for lado in (-1, 1):
        X = lambda d: 30 + lado * d
        r.forma([(X(6), 17), (X(12), 17), (X(16), 24), (X(15), 33), (X(11), 41), (X(8), 39), (X(9), 32), (X(7), 25)],
                [(130, 110, 86), (84, 68, 52), (50, 40, 32), (34, 26, 20), (22, 16, 12)], "ojo%d" % lado)
    r.ojos([(17, 24), (42, 24)], 1, gesto=False)
    for (x, y) in [(29, 16), (31, 16), (30, 15)]: r.pon(x, y, (150, 120, 60), "_ocelo")
    for (x, y) in [(30, 33), (29, 34), (30, 34), (31, 34)]: r.pon(x, y, (120, 92, 40), "_marca")
    # las mandíbulas se cruzan por delante, como en las avispas de verdad
    mandibula(r, -1, 30, 40, [(7, 0), (5, 4), (1, 6), (-2, 6)], (150, 90, 36), ancho=lambda t: 3 if t < 0.5 else 2)
    mandibula(r, 1, 30, 41, [(7, 0), (5, 4), (1, 6), (-2, 6)], (126, 74, 30), ancho=lambda t: 3 if t < 0.5 else 2)
    antena(r, [(27, 17), (22, 8), (17, 7)], NE); antena(r, [(33, 17), (38, 8), (43, 7)], NE)
    return r

def jinete(r, cx=24, color=OBS):
    """la jinete: hormiga soldado delgada, sin la joroba de la guerrera; cabeza alargada"""
    j = r.forma([(cx - 22, 76), (cx - 20, 62), (cx - 12, 52), (cx, 50), (cx + 12, 52), (cx + 20, 62), (cx + 22, 76)], color, "jinete_cuerpo", textura=textura_quitina((30, 22, 40)))
    bandas(r, j, color, [60, 68], curva=4, cx=cx, ancho=22)
    r.forma([(cx, 22), (cx + 7, 25), (cx + 9, 33), (cx + 6, 42), (cx, 46), (cx - 6, 42), (cx - 9, 33), (cx - 7, 25)], color, "jinete_cabeza", textura=textura_quitina((30, 22, 40), 7))
    antena(r, [(cx - 3, 24), (cx - 8, 16), (cx - 15, 18)], color, "jinete_antena_i"); antena(r, [(cx + 3, 24), (cx + 8, 17), (cx + 13, 12)], color, "jinete_antena_d")
    mandibula(r, -1, cx, 44, [(1, 0), (3, 3), (5, 6)], ORO); mandibula(r, 1, cx, 44, [(1, 0), (3, 3), (5, 6)], ORO)

def jinete_alado():
    """Jinete de libélula: la libélula apoya la cabeza entera en el hombro de la jinete y las dos miran al frente."""
    r = Retrato(hexc(OJOS['jinete_alado']))
    LIB = (40, 120, 116)
    # las alas como las lleva una libélula: abiertas en horizontal, dos pares, uno a cada lado del tórax (que queda detrás de
    # su cabeza). El par de la izquierda pasa por detrás de la jinete y se ven sus puntas; el de la derecha lo corta el
    # borde. En cada par, el ala de delante sube un poco y la de detrás baja. Nervio central y pterostigma en la punta.
    for i, (raiz, punta, ancho) in enumerate([((46, 37), (1, 27), 3.4), ((46, 40), (2, 41), 3.8), ((54, 37), (61, 31), 3.4), ((54, 40), (61, 44), 3.8)]):
        ux, uy = punta[0] - raiz[0], punta[1] - raiz[1]; largo = math.hypot(ux, uy); ux, uy = ux / largo, uy / largo; vx, vy = -uy, ux
        P = lambda t, w: (raiz[0] + ux * largo * t + vx * w, raiz[1] + uy * largo * t + vy * w)
        r.forma([P(0, 1), P(0.25, ancho * 0.8), P(0.8, ancho), P(1, 0.6), P(1, -0.6), P(0.8, -ancho * 0.8), P(0.25, -ancho * 0.6), P(0, -1)], (190, 214, 210), "ala%d" % i)
        for k in range(3, int(largo * 0.95)):
            q = P(k / largo, 0); r.pon(q[0], q[1], (124, 158, 154), "_nervio%d" % i)
        if largo > 20:
            for d in (0.88, 0.92): q = P(d, 0); r.pon(q[0], q[1], (54, 70, 68), "_estigma%d" % i); r.pon(q[0] + vx, q[1] + vy, (54, 70, 68), "_estigma%d" % i)
    jinete(r, 24)
    ojo_compuesto(r, 18, 33, 2, 3, (86, 46, 22)); ojo_compuesto(r, 30, 33, 2, 3, (86, 46, 22))
    r.ojos([(17, 34), (29, 34)], 2)
    r.forma([(40, 60), (46, 54), (60, 56), (60, 66), (46, 66)], LIB, "cuerpo_lib", textura=lambda x, y, k, c: (20, 60, 56) if x % 4 == 0 else None)
    r.forma([(36, 52), (38, 40), (46, 34), (54, 36), (58, 44), (56, 54), (46, 58)], LIB, "cabeza_lib")
    ojo_compuesto(r, 43, 43, 5, 6, (54, 170, 160)); ojo_compuesto(r, 53, 43, 4.5, 6, (54, 170, 160))
    r.forma([(43, 51), (53, 51), (51, 57), (45, 57)], (30, 80, 76), "boca_lib")
    for (x, y) in [(45, 55), (51, 55)]: r.pon(x, y, (190, 210, 190), "boca_lib")
    return r

def catafracto():
    """Escarabajo de guerra: un ciervo volante con una guerrera encima. La cabeza del escarabajo, de caparazón brillante,
    de perfil y delante de la jinete; sus mandíbulas largas, con sus puntas, cruzan por delante; una montura de bronce
    con correas sobre su pronoto dice que va montado."""
    r = Retrato(hexc(OJOS['catafracto']))
    CIE = (118, 52, 32); BRILLO = (236, 170, 120); ASTA = (150, 96, 54)       # pardo rojizo brillante: se separa de la jinete
    jinete(r, 24, (70, 54, 62))
    ojo_compuesto(r, 18, 33, 2, 3, (86, 46, 22))
    r.ojos([(17, 34)], 2, gesto=False)
    # el pronoto del escarabajo (caparazón) y la montura de bronce encima
    pr = r.forma([(60, 38), (46, 40), (38, 50), (42, 64), (60, 70)], CIE, "pronoto_esc", suave=False)
    for k in range(10): r.pon(48 + k, 43 + k * 0.4, BRILLO, "_brillo_pronoto")
    r.forma([(44, 48), (54, 46), (56, 54), (46, 56)], BRONCE, "montura", suave=False)
    r.trazo([(46, 56), (44, 66)], 1, (70, 50, 30), "_correa"); r.trazo([(55, 54), (58, 66)], 1, (70, 50, 30), "_correa")
    # la cabeza del ciervo volante, de perfil, brillante
    r.forma([(48, 28), (40, 25), (31, 28), (27, 35), (30, 43), (40, 46), (49, 41)], CIE, "cabeza_esc", suave=False)
    for k in range(8): r.pon(33 + k, 29 - k * 0.2, BRILLO, "_brillo_cabeza")
    ojo_compuesto(r, 42, 32, 1.6, 1.6, (24, 20, 16))
    # las mandíbulas: largas, en curva, con sus puntas (la de arriba con un diente a mitad)
    r.trazo([(30, 33), (20, 27), (11, 21), (6, 13)], lambda t: 4 if t < 0.3 else 3 if t < 0.7 else 2, ASTA, "asta_alta")
    r.trazo([(16, 24), (14, 18)], 2, ASTA, "diente_asta"); r.trazo([(8, 17), (3, 15)], 1, ASTA, "punta_asta")
    r.trazo([(30, 40), (20, 43), (11, 41), (6, 35)], lambda t: 3 if t < 0.5 else 2, mezcla(ASTA, (0, 0, 0), 0.15), "asta_baja")
    r.trazo([(14, 42), (13, 37)], 1, ASTA, "diente_asta_baja")
    for k in range(6): r.pon(24 - k * 2, 29 - k * 1.3, mezcla(ASTA, (255, 230, 200), 0.4), "_brillo_asta")
    antena(r, [(38, 42), (35, 50), (30, 52)], CIE, "antena_esc", maza=True)
    return r

def zaphar():
    """Zaphar, el Devorador: un tirano de la colmena. Cráneo alargado de hueso con una cresta que sube hacia atrás,
    carne morada entre las placas, tres ojos por lado, fauces con colmillos y dos guadañas arqueadas sobre él."""
    r = Retrato(hexc(OJOS['heroe:zaphar']))
    HUE = (196, 184, 152); CAR2 = (104, 52, 92); OSC = (60, 30, 54)
    # la izquierda, alzada por detrás
    r.trazo([(12, 60), (4, 46)], 6, HUE, "brazo_i")
    r.forma([(4, 48), (1, 34), (2, 18), (8, 6), (18, 1), (12, 8), (8, 18), (8, 32), (9, 44)], HUE, "guadana_i",
            textura=lambda x, y, k, c: (226, 216, 190) if (x > 8 and y < 44) else None)
    for yy in range(12, 44, 5): r.pon(8.5 if yy > 16 else 10.5, yy, (120, 110, 88), "_sierra_i%d" % yy)
    r.forma([(2, 76), (4, 60), (14, 52), (30, 50), (46, 52), (56, 60), (58, 76)], CAR2, "carne",
            textura=lambda x, y, k, c: mezcla(c, (150, 80, 130), 0.3) if azar(x, y + 8) < 0.06 else None)
    for (pts, nom) in [([(6, 64), (16, 54), (26, 56), (24, 66), (10, 70)], "placa1"), ([(54, 64), (44, 54), (34, 56), (36, 66), (50, 70)], "placa2"),
                       ([(22, 56), (30, 50), (38, 56), (37, 66), (30, 70), (23, 66)], "placa3"), ([(24, 70), (30, 68), (36, 70), (35, 76), (25, 76)], "placa4")]:
        r.forma(pts, HUE, nom, textura=textura_quitina((120, 110, 90)))
    for (x, y, dx) in [(10, 56, -3), (14, 53, -2), (50, 56, 3), (46, 53, 2)]: r.trazo([(x, y), (x + dx, y - 6)], lambda t: 2 if t < 0.5 else 1, HUE, "_pua%d" % x)
    for (a, b) in [((24, 20), (20, 4)), ((30, 18), (30, 1)), ((36, 20), (40, 4))]:
        r.trazo([a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 1), b], lambda t: 5 if t < 0.4 else 3 if t < 0.8 else 1, HUE, "cresta%d" % a[0])
    r.forma([(30, 16), (40, 19), (45, 28), (41, 38), (36, 46), (30, 50), (24, 46), (19, 38), (15, 28), (20, 19)], HUE, "craneo", textura=textura_quitina((130, 116, 90), 7))
    for (x, y) in [(23, 30), (22, 31), (37, 30), (38, 31), (29, 22), (30, 23), (31, 22)]: r.pon(x, y, CAR2, "_surco")
    for (x, y) in [(20, 26), (22, 28), (24, 30), (40, 26), (38, 28), (36, 30)]:
        r.pon(x - 1, y, OSC, "cuencas"); r.pon(x + 1, y, OSC, "cuencas")
    r.ojos([(20, 26), (22, 28), (24, 30), (40, 26), (38, 28), (36, 30)], 1, gesto=False)
    r.forma([(23, 37), (30, 35), (37, 37), (36, 43), (30, 47), (24, 43)], (40, 14, 30), "fauces", grano=0)
    for (x, y0, l) in [(26, 36, 5), (28, 36, 3), (32, 36, 3), (34, 36, 5)]:
        for k in range(l): r.pon(x, y0 + k, (232, 222, 196), "_colmillo")
    for (x, y0, l) in [(27, 48, 3), (33, 48, 3), (30, 49, 2)]:
        for k in range(l): r.pon(x, y0 - k, (232, 222, 196), "_colmillo")
    r.trazo([(50, 60), (56, 52)], 6, HUE, "brazo_d")
    r.forma([(56, 54), (54, 62), (46, 68), (32, 72), (20, 72), (30, 68), (42, 63), (50, 56)], HUE, "guadana_d",
            textura=lambda x, y, k, c: (226, 216, 190) if y > 67 else None)
    for xx in range(26, 50, 5): r.pon(xx, 70 - (xx - 26) * 0.3, (120, 110, 88), "_sierra_d%d" % xx)
    mandibula(r, -1, 30, 42, [(7, 0), (11, 4), (14, 10), (17, 13)], HUE, ancho=lambda t: 3 if t < 0.5 else 2)
    mandibula(r, 1, 30, 42, [(7, 0), (11, 4), (14, 10), (17, 13)], HUE, ancho=lambda t: 3 if t < 0.5 else 2)
    return r

TROPAS = [("guerrero", "Guerrera", guerrero), ("cazador", "Escupidor", cazador), ("arcanista", "Sacerdote", arcanista), ("paladin", "Centinela", paladin),
          ("picaro", "Acechador", picaro), ("quimera", "Quimera", quimera), ("zapadora", "Zapadora", zapadora), ("nodriza", "Nodriza", nodriza),
          ("lider", "Voz", lider), ("piquero", "Lancera", piquero), ("volador", "Avispa", volador), ("jinete_alado", "Libelula", jinete_alado),
          ("catafracto", "Escarabajo", catafracto), ("heroe:zaphar", "Zaphar", zaphar)]

# las que llenaban todo el marco se encogen un poco para que se vea fondo a los lados, como en el miliciano
TAMANO = {"guerrero": 0.88, "cazador": 0.9, "paladin": 0.9, "zapadora": 0.9, "nodriza": 0.92, "quimera": 0.94, "picaro": 0.94, "jinete_alado": 0.95, "catafracto": 0.95}

if __name__ == "__main__":
    solo = sys.argv[1:] or None
    lista = []
    for clave, nombre, f in TROPAS:
        if solo and clave not in solo: continue
        if clave == "heroe:zaphar" and "--forzar" not in sys.argv: continue        # Zaphar ya lo dibuja heroes_mano.py (16-dic-2026)
        ESCALA[0] = TAMANO.get(clave, 1.0)
        r = f()
        ruta = os.path.join(DEST, "heroes", "zaphar.png") if clave.startswith("heroe:") else os.path.join(DEST, "mravec", clave + ".png")
        lista.append((nombre, guardar(r, ruta, hexc(OJOS[clave]))))
    hoja(lista, os.path.join(SP, os.environ.get("HOJA", "mravec_a_mano.png")), E=5 if solo else 4)
    print("ok", len(lista))
