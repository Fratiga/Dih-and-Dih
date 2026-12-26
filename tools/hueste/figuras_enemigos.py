"""Figuras enemigas de La Hueste de los Dados: Mravec, Genevia y Osses, con sus jefes. Miran a la derecha (el juego las voltea)."""
import math
from comun import T, lienzo, elipse, poli, miembro, ojo, cuadrupedo, ala, insecto, humano, cabeza

S = 39


def _ala_insecto(c, raiz, punta, ancho, pieza):
    ala(c, raiz, punta, ancho, ((206, 214, 214), (164, 176, 180), (120, 132, 140)), pieza, plumas=2)


# ================================================== MRAVEC
def carapek():
    """escarabajo domesticado: caparazón alto y mandíbulas curvas"""
    c = lienzo(44, 40, "ambar")
    insecto(c, 6, S, T["quitina"], largo=28, alto=12, abdomen=False, ojo_col=(255, 200, 106))
    elipse(c, 17, S - 11, 12, 8, T["quitina"], "elitros", corte=lambda x, y: y < S - 6)
    c.linea((17, S - 19), (17, S - 6), (62, 46, 36), "elitros")
    for (x, y) in [(11, S - 14), (14, S - 16), (21, S - 15)]: c.pon(x, y, (176, 140, 100), "_brillo")
    return c


def zumbral():
    """mosquito colosal de los oasis: patas largas colgando, aguja"""
    c = lienzo(40, 40, "rojo")
    t = T["quitina"]
    _ala_insecto(c, (17, 17), (7, 5), 4, "ala_t")
    for i in range(3):
        miembro(c, [(16 + i * 3, 22), (12 + i * 4, 28), (11 + i * 5, 36)], [1, 1], t, f"pata{i}")
    elipse(c, 13, 20, 6, 2.5, t, "abdomen")
    for x in range(9, 18, 3): c.pon(x, 20, (150, 118, 82), "abdomen")
    elipse(c, 21, 19, 3, 3, t, "torax")
    elipse(c, 26, 18, 2.5, 2.5, t, "cabeza")
    c.pon(27, 17, "o", "_ojo"); c.linea((28, 19), (35, 24), (60, 48, 40), "aguja")
    _ala_insecto(c, (20, 16), (30, 4), 4, "ala_d")
    return c


def melkora():
    """abeja colosal: franjas, alas y el aguijón por delante"""
    c = lienzo(40, 40, "ambar")
    _ala_insecto(c, (18, 15), (8, 3), 5, "ala_t")
    elipse(c, 12, 21, 7, 5, T["ambar"], "abdomen")
    for x in (9, 13): c.linea((x, 17), (x, 25), (40, 32, 28), "abdomen")
    poli(c, [(5, 20), (1, 23), (6, 23)], T["quitina_negra"], "aguijon")
    elipse(c, 21, 19, 4, 4, ((96, 80, 56), (70, 58, 40), (46, 38, 28)), "torax")
    elipse(c, 27, 18, 3, 3, T["quitina_negra"], "cabeza")
    ojo(c, 28, 17, n=2)
    miembro(c, [(28, 15), (31, 10)], [1], T["quitina_negra"], "antena")
    for i in range(3): miembro(c, [(19 + i * 2, 23), (18 + i * 3, 28)], [1], T["quitina_negra"], f"pata{i}")
    _ala_insecto(c, (21, 15), (30, 2), 5, "ala_d")
    return c


def customex():
    """hormiga guerrera: cabeza grande con mandíbulas que trituran"""
    c = lienzo(44, 40, "ambar")
    hx, hy = insecto(c, 5, S, ((150, 70, 50), (112, 50, 38), (76, 34, 28)), largo=30, alto=11, ojo_col=(255, 200, 106))
    elipse(c, hx + 1, hy, 5, 4, ((150, 70, 50), (112, 50, 38), (76, 34, 28)), "cabeza_g")
    ojo(c, int(hx + 1), int(hy - 1), n=2)
    miembro(c, [(hx + 4, hy + 2), (hx + 9, hy + 3), (hx + 8, hy + 6)], [2, 2], ((232, 214, 180), (196, 176, 140), (140, 124, 96)), "mandibula_g")
    miembro(c, [(hx + 4, hy - 3), (hx + 7, hy - 8)], [1], ((76, 34, 28),) * 3, "antena")
    return c


def segantula():
    """araña de los oasis: ocho patas en arco hacia los dos lados y abdomen con marca de veneno"""
    c = lienzo(48, 40, "verde")
    t = ((96, 90, 70), (70, 64, 50), (46, 42, 34))
    osc = tuple(tuple(int(v * 0.75) for v in col) for col in t)
    for i in range(4):                                   # patas lejanas: hacia atrás y arriba
        bx = 16 + i * 2
        miembro(c, [(14, 24 + i), (10 - i * 3, 15 + i * 2), (max(1, 7 - i * 2), S - (3 - i))], [1, 1], osc, f"pl{i}")
    elipse(c, 14, 26, 8, 7, t, "abdomen")
    for (x, y) in [(12, 23), (13, 24), (11, 24), (12, 25), (13, 22)]: c.pon(x, y, (150, 200, 90), "_marca")
    elipse(c, 26, 28, 5, 4, t, "cabeza")
    for (x, y) in [(28, 26), (30, 26), (29, 27)]: c.pon(x, y, (150, 236, 110), "_ojo")
    miembro(c, [(30, 30), (32, 32)], [1], ((232, 214, 180),) * 3, "quelicero")
    for i in range(4):                                   # patas cercanas: hacia delante
        bx = 22 + i * 2
        miembro(c, [(25, 29 + i // 2), (30 + i * 4, 18 + i * 2), (min(46, 33 + i * 4), S - (3 - i))], [1, 1], t, f"pc{i}")
    return c


def latespina():
    """ciempiés colosal: segmentos y decenas de patas, la cabeza alzada"""
    c = lienzo(48, 40, "ambar")
    t = T["caparazon"]
    segs = [(6, 34), (11, 33), (16, 33), (21, 32), (26, 30), (30, 26), (33, 21), (35, 16)]
    for i, (x, y) in enumerate(segs):
        miembro(c, [(x, y + 2), (x - 2, S)], [1], tuple(tuple(int(v * 0.8) for v in col) for col in t), f"pl{i}")
    for i, (x, y) in enumerate(segs): elipse(c, x, y, 3.5, 3, t, f"seg{i}")
    for i, (x, y) in enumerate(segs): miembro(c, [(x, y + 2), (x + 2, S)], [1], t, f"pc{i}")
    for (x, y) in segs[:-1]: c.pon(x, y - 3, (220, 196, 160), "_espina")
    elipse(c, 38, 13, 3.5, 3, t, "cabeza")
    ojo(c, 39, 12, n=2)
    miembro(c, [(40, 15), (43, 17)], [1], ((232, 214, 180),) * 3, "colmillo")
    return c


def venatomex():
    """hormiga alada cazadora"""
    c = lienzo(40, 40, "ambar")
    t = ((128, 60, 46), (96, 44, 36), (64, 30, 26))
    _ala_insecto(c, (17, 15), (6, 4), 5, "ala_t")
    insecto(c, 6, 32, t, largo=24, alto=8, ojo_col=(255, 200, 106))
    _ala_insecto(c, (19, 14), (30, 2), 5, "ala_d")
    return c


def toxocien():
    """escorpión diminuto entre la arena: la cola alzada con la gota de veneno"""
    c = lienzo(40, 40, "verde")
    t = T["arena"]
    hx, hy = insecto(c, 10, S, t, largo=18, alto=6, aguijon=True, ojo_col=(150, 236, 110))
    miembro(c, [(hx + 1, hy + 1), (hx + 5, hy - 1)], [2], t, "pinza")
    c.rejilla(int(hx) + 5, int(hy) - 3, ["SS", "S.", "SS"], "pinza")
    c.pon(19, S - 18, (150, 236, 110), "_gota")
    for (x, y) in [(6, 38), (9, 37), (30, 38), (33, 38)]: c.pon(x, y, (196, 166, 112), "_arena")
    return c


def quelarion():
    """insecto colosal casi ciego, coraza de arenisca y pinzas"""
    c = lienzo(52, 44, "blanco")
    s = 43
    t = ((176, 150, 110), (136, 112, 80), (96, 78, 54))
    hx, hy = insecto(c, 6, s, t, largo=36, alto=16, abdomen=True, mandibulas=False, ojo_col=(120, 110, 90))
    elipse(c, 20, s - 15, 14, 9, t, "coraza", corte=lambda x, y: y < s - 9)
    for (a, b) in [((10, s - 18), (30, s - 19)), ((14, s - 22), (26, s - 22))]: c.linea(a, b, (96, 78, 54), "coraza")
    miembro(c, [(hx + 2, hy + 3), (hx + 8, hy + 2), (hx + 12, hy - 2)], [4, 3], t, "pinza")
    poli(c, [(hx + 11, hy - 5), (hx + 15, hy - 3), (hx + 12, hy)], t, "pinza")
    return c


def voravermis():
    """gusano colosal que sale de la arena: boca circular llena de dientes"""
    c = lienzo(48, 48, "rojo")
    s = 47
    t = T["gusano"]
    elipse(c, 22, s - 2, 20, 3, T["arena"], "arena_b")
    miembro(c, [(16, s - 2), (14, 30), (20, 16), (30, 10)], [11, 10, 9], t, "cuerpo")
    for y in range(18, 44, 4): c.linea((10, y), (24, y - 1), (106, 74, 68), "cuerpo")
    elipse(c, 33, 9, 6, 6, ((120, 50, 54), (90, 34, 40), (60, 22, 28)), "boca")
    for k in range(8):
        a = k * math.pi / 4
        c.pon(33 + 4 * math.cos(a), 9 + 4 * math.sin(a), (236, 228, 206), "boca")
    elipse(c, 22, s - 3, 10, 2, T["arena"], "arena_d")
    for (x, y) in [(6, 44), (38, 44), (42, 43)]: c.pon(x, y, (196, 166, 112), "_grano")
    return c


def gusano():
    c = lienzo(40, 40, "rojo")
    t = T["gusano"]
    elipse(c, 18, S - 1, 14, 2, T["arena"], "arena_b")
    miembro(c, [(14, S - 1), (14, 28), (19, 22)], [6, 5], t, "cuerpo")
    for y in range(26, 38, 3): c.linea((11, y), (17, y), (106, 74, 68), "cuerpo")
    elipse(c, 22, 21, 3.5, 3.5, ((120, 50, 54), (90, 34, 40), (60, 22, 28)), "boca")
    for (x, y) in [(22, 18), (25, 21), (22, 24), (19, 21)]: c.pon(x, y, (236, 228, 206), "boca")
    elipse(c, 15, S - 1, 7, 1.5, T["arena"], "arena_d")
    return c


def cria_madre():
    c = lienzo(44, 40, "rojo")
    t = ((200, 140, 120), (160, 104, 92), (114, 72, 66))
    elipse(c, 20, S - 1, 17, 2, T["arena"], "arena_b")
    miembro(c, [(12, S - 1), (14, 26), (22, 18), (30, 16)], [9, 8, 7], t, "cuerpo")
    for y in range(20, 38, 4): c.linea((9, y), (20, y - 2), (114, 72, 66), "cuerpo")
    elipse(c, 32, 15, 4.5, 4.5, ((120, 50, 54), (90, 34, 40), (60, 22, 28)), "boca")
    for k in range(6):
        a = k * math.pi / 3
        c.pon(32 + 3 * math.cos(a), 15 + 3 * math.sin(a), (236, 228, 206), "boca")
    return c


def madre():
    """LA MADRE DEL DESIERTO (jefe, 96 × 80): un gusano colosal que se alza de la duna, con anillos y velos de arena"""
    c = lienzo(96, 80, "rojo")
    s = 79
    t = ((206, 160, 140), (164, 118, 104), (116, 78, 72))
    elipse(c, 46, s - 3, 44, 5, T["arena"], "duna_b")
    miembro(c, [(30, s - 4), (24, 54), (30, 32), (48, 18), (62, 16)], [26, 24, 21, 18], t, "cuerpo")
    for k, y in enumerate(range(26, 74, 6)):
        c.linea((14 + (k % 2), y), (44 - k, y - 4), (116, 78, 72), "cuerpo")
    for (x, y) in [(20, 40), (26, 30), (36, 24), (18, 56)]: c.pon(x, y, (236, 200, 180), "_brillo")
    elipse(c, 66, 17, 13, 13, ((110, 44, 48), (80, 30, 36), (52, 18, 24)), "boca")
    for anillo, col in ((10, (236, 228, 206)), (6, (200, 190, 166))):
        for k in range(14):
            a = k * math.pi / 7
            c.pon(66 + anillo * math.cos(a), 17 + anillo * math.sin(a), col, "boca")
    elipse(c, 66, 17, 3, 3, ((30, 10, 14), (24, 8, 12), (18, 6, 10)), "garganta")
    for (x, y) in [(48, 6), (52, 4), (80, 6), (84, 10), (8, 70), (88, 70)]: c.pon(x, y, (196, 166, 112), "_arena")
    elipse(c, 40, s - 4, 22, 3, T["arena"], "duna_d")
    return c


# ================================================== GENEVIA
def pinzaro():
    """camarón colosal: cuerpo curvo, antenas largas"""
    c = lienzo(44, 40, "ambar")
    t = T["coral"]
    for i in range(5): miembro(c, [(12 + i * 4, 30), (11 + i * 4, S)], [1], tuple(tuple(int(v * 0.8) for v in col) for col in t), f"pl{i}")
    segs = [(8, 26), (13, 24), (18, 23), (23, 23), (28, 24)]
    for i, (x, y) in enumerate(segs): elipse(c, x, y, 4, 5, t, f"seg{i}")
    poli(c, [(4, 24), (0, 20), (1, 29)], t, "cola")
    elipse(c, 33, 25, 5, 4, t, "cabeza")
    ojo(c, 35, 23); miembro(c, [(37, 22), (42, 10), (40, 4)], [1, 1], t, "antena"); miembro(c, [(36, 22), (30, 8)], [1], t, "antena2")
    for i in range(5): miembro(c, [(14 + i * 4, 30), (15 + i * 4, S)], [1], t, f"pc{i}")
    return c


def tenazur():
    """cangrejo colosal: tenaza grande alzada"""
    c = lienzo(44, 40, "ambar")
    t = T["caparazon"]
    for i in range(3): miembro(c, [(14 + i * 3, 30), (8 + i * 3, 34), (6 + i * 3, S)], [2, 1], tuple(tuple(int(v * 0.8) for v in col) for col in t), f"pl{i}")
    elipse(c, 20, 28, 12, 7, t, "caparazon")
    for (x, y) in [(13, 25), (18, 23), (24, 24)]: c.pon(x, y, (220, 150, 120), "_brillo")
    for i in range(3): miembro(c, [(20 + i * 3, 31), (26 + i * 3, 34), (28 + i * 3, S)], [2, 1], t, f"pc{i}")
    miembro(c, [(26, 22), (28, 16)], [1], t, "ojo_t"); c.pon(28, 15, (30, 24, 28), "ojo_t")
    miembro(c, [(30, 26), (35, 20), (36, 14)], [3, 3], t, "brazo")
    poli(c, [(32, 13), (40, 8), (41, 14), (36, 17)], t, "tenaza"); poli(c, [(33, 15), (40, 16), (37, 19)], t, "tenaza2")
    return c


def escualopo():
    c = lienzo(44, 40, "blanco")
    t = T["escama_azul"]
    poli(c, [(4, 22), (14, 16), (30, 16), (40, 22), (30, 28), (14, 28)], t, "cuerpo")
    for x in range(14, 32): c.pon(x, 27, (196, 206, 210), "cuerpo")
    poli(c, [(4, 22), (0, 14), (2, 22), (0, 30)], t, "cola")
    poli(c, [(18, 16), (22, 8), (25, 16)], t, "aleta")
    poli(c, [(20, 27), (24, 33), (26, 27)], t, "aleta2")
    c.pon(34, 20, "o", "_ojo")
    for x in range(33, 39, 2): c.pon(x, 24, (236, 232, 220), "_diente")
    return c


def medusa_e():
    """medusa de Genevia: campana translúcida y filamentos"""
    c = lienzo(40, 40, "violeta")
    for i, x in enumerate(range(13, 28, 3)):
        miembro(c, [(x, 20), (x - 2 + i % 2 * 3, 28), (x + 1, 36)], [1, 1], T["medusa"], f"fil{i}")
    elipse(c, 20, 16, 9, 7, T["medusa"], "campana", corte=lambda x, y: y < 21)
    for (x, y) in [(16, 12), (17, 11), (22, 13)]: c.pon(x, y, (230, 214, 246), "_brillo")
    c.pon(18, 17, "o", "_ojo"); c.pon(22, 17, "o", "_ojo")
    return c


def hipocampo():
    c = lienzo(40, 40, "cian")
    t = ((110, 170, 160), (78, 132, 126), (50, 92, 90))
    miembro(c, [(18, 24), (14, 32), (18, 37), (24, 36)], [6, 4, 3], t, "cola")
    poli(c, [(24, 36), (28, 33), (28, 39)], t, "cola")
    elipse(c, 20, 19, 5, 6, t, "pecho")
    miembro(c, [(21, 14), (24, 8)], [5], t, "cuello")
    elipse(c, 26, 7, 4, 3, t, "cabeza")
    poli(c, [(28, 6), (33, 8), (32, 10), (28, 10)], t, "cabeza")
    c.pon(26, 6, "o", "_ojo")
    for (x, y) in [(22, 4), (21, 7), (20, 10), (19, 13)]: c.pon(x, y, (190, 230, 220), "_aleta")
    miembro(c, [(22, 22), (27, 26)], [2], t, "pata")
    return c


def kelpie():
    """caballo de agua: crines de alga y lengua de rana"""
    c = lienzo(48, 44, "cian")
    s = 43
    t = ((70, 104, 100), (50, 78, 76), (32, 54, 52))
    hx, hy = cuadrupedo(c, 8, s, 22, 16, t, pata=3, cola="larga", cuello=6, cabeza=(9, 6), hocico=3, postura=1)
    for (x, y) in [(hx - 2, hy - 3), (hx - 3, hy - 1), (hx - 4, hy + 2), (hx - 5, hy + 4), (hx - 6, hy + 6)]: c.pon(x, y, (92, 140, 80), "_alga")
    miembro(c, [(hx + 7, hy + 3), (hx + 11, hy + 6)], [1], ((200, 110, 120),) * 3, "lengua")
    for (x, y) in [(10, 42), (16, 43), (30, 42)]: c.pon(x, y, (110, 170, 180), "_agua")
    return c


def dentavela():
    c = lienzo(52, 40, "blanco")
    t = ((92, 106, 120), (64, 76, 90), (42, 50, 62))
    poli(c, [(4, 22), (16, 14), (36, 14), (50, 22), (36, 30), (16, 30)], t, "cuerpo")
    for x in range(16, 38): c.pon(x, 29, (196, 206, 210), "cuerpo")
    poli(c, [(4, 22), (0, 12), (3, 22), (0, 32)], t, "cola")
    for x0 in (18, 26, 33): poli(c, [(x0, 14), (x0 + 3, 6), (x0 + 5, 14)], t, f"aleta{x0}")
    c.pon(42, 19, "o", "_ojo")
    for x in range(40, 49, 2): c.pon(x, 25, (236, 232, 220), "_diente")
    c.linea((39, 25), (49, 24), (60, 30, 34), "_boca")
    return c


def algarraz():
    """un montón de algas que se mueve, con brazos espinosos"""
    c = lienzo(40, 40, "verde")
    t = ((92, 120, 72), (66, 90, 52), (44, 62, 36))
    for i, (x, h) in enumerate([(10, 16), (14, 22), (18, 26), (22, 24), (26, 20), (30, 14)]):
        miembro(c, [(x, S), (x + (i % 2) * 2 - 1, S - h // 2), (x + 1, S - h)], [4, 3], t, f"alga{i}")
    miembro(c, [(24, 24), (31, 20), (36, 24)], [2, 2], t, "brazo")
    for (x, y) in [(29, 19), (33, 20), (36, 23), (35, 26)]: c.pon(x, y, (220, 210, 180), "_espina")
    c.pon(18, 18, "o", "_ojo"); c.pon(21, 18, "o", "_ojo")
    return c


def rostrodonte():
    c = lienzo(52, 40, "blanco")
    t = ((100, 92, 110), (72, 66, 80), (48, 44, 54))
    poli(c, [(4, 22), (14, 15), (32, 15), (40, 20), (32, 28), (14, 28)], t, "cuerpo")
    for x in range(14, 34): c.pon(x, 27, (196, 196, 206), "cuerpo")
    poli(c, [(4, 22), (0, 13), (3, 22), (0, 31)], t, "cola")
    poli(c, [(19, 15), (23, 7), (26, 15)], t, "aleta")
    poli(c, [(38, 19), (51, 20), (38, 22)], ((220, 210, 190), (180, 170, 150), (130, 122, 104)), "rostro")
    for x in range(40, 50, 2): c.pon(x, 18, (236, 228, 206), "rostro"); c.pon(x + 1, 23, (236, 228, 206), "rostro")
    c.pon(34, 18, "o", "_ojo")
    return c


def tentabismo():
    c = lienzo(48, 44, "violeta")
    s = 43
    t = T["pulpo"]
    for i, (a, b) in enumerate([((18, 30), (6, s)), ((22, 31), (16, s)), ((26, 31), (30, s)), ((30, 30), (42, s - 2))]):
        miembro(c, [a, ((a[0] + b[0]) / 2 + (3 if i % 2 else -3), (a[1] + b[1]) / 2), b], [4, 2], t, f"tent{i}")
    elipse(c, 24, 18, 10, 13, t, "cuerpo")
    for (x, y) in [(20, 10), (26, 12), (22, 22)]: c.pon(x, y, (196, 130, 150), "_mancha")
    ojo(c, 27, 20, n=2)
    miembro(c, [(31, 24), (38, 18), (44, 22)], [3, 2], t, "garra")
    return c


def tentaculo():
    c = lienzo(40, 40, "violeta")
    t = T["pulpo"]
    elipse(c, 16, S - 1, 12, 2, ((58, 100, 110), (38, 70, 80), (26, 50, 58)), "agua_b")
    miembro(c, [(14, S - 1), (12, 28), (16, 18), (24, 12), (30, 14)], [7, 6, 5, 3], t, "brazo")
    for (x, y) in [(13, 30), (14, 24), (18, 18), (23, 14)]: c.pon(x + 2, y, (220, 180, 190), "_ventosa")
    elipse(c, 15, S - 1, 7, 1.5, ((84, 132, 140), (58, 100, 110), (38, 70, 80)), "agua_d")
    return c


def kraken():
    """EL KRAKEN (jefe, 96 × 80): la cabeza y los ojos asoman sobre el agua, los tentáculos se alzan"""
    c = lienzo(96, 80, "ambar")
    s = 79
    t = ((150, 84, 104), (112, 58, 78), (76, 38, 54))
    for i, pts in enumerate([[(20, 64), (10, 44), (14, 24), (6, 12)], [(30, 66), (26, 46), (34, 30), (30, 16)], [(70, 66), (78, 46), (74, 28), (84, 12)], [(80, 64), (90, 50), (92, 34)]]):
        miembro(c, pts, [8, 6, 4, 3][: len(pts) - 1], t, f"tent{i}")
        for (x, y) in pts[1:]: c.pon(x + 2, y, (220, 180, 190), f"tent{i}")
    elipse(c, 50, 52, 24, 20, t, "cabeza", corte=lambda x, y: y < 70)
    for (x, y) in [(40, 38), (46, 36), (56, 40), (60, 46)]: c.pon(x, y, (196, 130, 150), "_mancha")
    for ox in (40, 58):
        elipse(c, ox, 56, 5, 4, ((250, 220, 130), (226, 180, 80), (170, 120, 50)), f"ojo{ox}")
        c.linea((ox, 53), (ox, 59), (30, 14, 20), f"ojo{ox}")
    poli(c, [(0, 68), (96, 66), (96, 80), (0, 80)], ((84, 132, 140), (58, 100, 110), (38, 70, 80)), "mar")
    for x in range(2, 96, 6): c.pon(x, 67 + (x % 4 == 0), (170, 210, 214), "mar")
    return c


# ================================================== OSSES
def osteovoro():
    """carroñero de flagelos húmedos y lengua larga, bajo"""
    c = lienzo(40, 40, "verde")
    t = T["podrido"]
    elipse(c, 18, S - 6, 12, 6, t, "cuerpo")
    for x in range(8, 30, 3): miembro(c, [(x, S - 3), (x - 1, S)], [1], t, f"fl{x}")
    for x in range(9, 28, 4): c.pon(x, S - 11, (140, 150, 110), "_flagelo")
    elipse(c, 29, S - 8, 4, 3, t, "cabeza")
    c.pon(30, S - 9, "o", "_ojo"); c.pon(32, S - 9, "o", "_ojo")
    miembro(c, [(32, S - 6), (36, S - 4), (38, S - 1)], [1, 1], ((180, 100, 110),) * 3, "lengua")
    return c


def urzul():
    """quimera voladora cosida: alas de tejido y hueso"""
    c = lienzo(44, 40, "verde")
    t = T["hueso_viejo"]
    ala(c, (19, 17), (6, 4), 7, ((120, 110, 96), (92, 84, 72), (64, 58, 50)), "ala_t", plumas=3, hacia=-1)
    elipse(c, 20, 22, 7, 5, ((132, 120, 106), (100, 90, 80), (70, 62, 56)), "cuerpo")
    for x in range(15, 26, 2): c.pon(x, 22, (60, 40, 40), "_costura")
    elipse(c, 28, 18, 4, 3.5, t, "cabeza")
    c.pon(28, 17, "o", "_ojo"); c.pon(30, 17, "o", "_ojo")
    for x in range(27, 32): c.pon(x, 20, (60, 40, 40), "cabeza")
    ala(c, (22, 17), (34, 3), 8, ((140, 128, 112), (108, 98, 86), (76, 68, 60)), "ala_d", plumas=3)
    for (x, y) in [(12, 9), (30, 6)]: c.pon(x, y, (222, 214, 190), "_hueso")
    miembro(c, [(20, 26), (21, 32)], [2], t, "pata")
    return c


def carronabueso():
    """perro nigromántico: espinas de hueso en el lomo y lengua prensil"""
    c = lienzo(44, 40, "verde")
    t = ((120, 112, 96), (90, 84, 72), (60, 56, 48))
    hx, hy = cuadrupedo(c, 8, S, 20, 14, t, pata=2, cola="larga", cabeza=(8, 6), hocico=4, postura=1)
    for x in range(10, 28, 3): poli(c, [(x, S - 13), (x + 1, S - 17), (x + 2, S - 13)], T["hueso"], f"_esp{x}")
    for (x, y) in [(12, S - 8), (16, S - 8), (20, S - 8)]: c.linea((x, y), (x, y + 3), (222, 214, 190), "_costilla")
    miembro(c, [(hx + 6, hy + 2), (hx + 9, hy + 5)], [1], ((180, 100, 110),) * 3, "lengua")
    return c


def osarion():
    """no-muerto sin cabeza con manos-tenaza enormes"""
    c = lienzo(44, 44, "verde")
    s = 43
    t = T["hueso_viejo"]
    hl, hc, cu = humano(c, 20, s, ((110, 104, 92), (82, 78, 68), (56, 52, 46)), t, alto=26, ancho=14, separa=8)
    for y in range(cu[1] + 3, cu[1] + 14, 3): c.linea((cu[0] - 5, y), (cu[0] + 5, y), (222, 214, 190), "_costillas")
    poli(c, [(cu[0] - 5, cu[1] - 2), (cu[0] + 5, cu[1] - 2), (cu[0] + 3, cu[1] + 1), (cu[0] - 3, cu[1] + 1)], T["hueso"], "cuello")
    c.pon(cu[0] - 1, cu[1] - 1, "o", "_ojo"); c.pon(cu[0] + 1, cu[1] - 1, "o", "_ojo")
    for lado, (h, sx) in enumerate([(hl, -1), (hc, 1)]):
        miembro(c, [h, (h[0] + sx * 6, h[1] + 4), (h[0] + sx * 9, h[1] + 12)], [4, 4], t, f"brazo{lado}")
        poli(c, [(h[0] + sx * 7, h[1] + 12), (h[0] + sx * 13, h[1] + 14), (h[0] + sx * 11, h[1] + 20), (h[0] + sx * 8, h[1] + 16)], T["hueso"], f"tenaza{lado}")
    return c


def craniopinza():
    """crustáceo parásito metido en un cráneo"""
    c = lienzo(40, 40, "verde")
    t = ((150, 110, 90), (112, 80, 66), (76, 54, 44))
    for i in range(3): miembro(c, [(14 + i * 4, 32), (10 + i * 5, 36), (9 + i * 5, S)], [2, 1], t, f"pata{i}")
    elipse(c, 19, 27, 9, 7, T["hueso"], "craneo")
    for (x, y) in [(16, 26), (17, 26), (22, 26), (23, 26)]: c.pon(x, y, (30, 26, 28), "craneo")
    c.pon(16, 26, "o", "_ojo"); c.pon(22, 26, "o", "_ojo")
    for x in range(15, 25, 2): c.pon(x, 32, (176, 166, 140), "craneo")
    miembro(c, [(26, 24), (31, 18)], [2], t, "brazo"); poli(c, [(30, 14), (36, 15), (34, 19), (31, 18)], t, "pinza")
    return c


def longibrazo():
    """medio torso que flota, con brazos larguísimos"""
    c = lienzo(44, 40, "verde")
    t = T["podrido"]
    poli(c, [(14, 14), (24, 14), (23, 28), (15, 30)], t, "torso")
    for y in range(29, 35, 2): c.pon(17 + (y % 4), y, (80, 88, 62), "_jiron")
    cabeza(c, (19, 14), ["..kkkk..",
                        ".kOOOOk.",
                        "kOkOOkOk",
                        "kOoOOoOk",
                        ".kOOOOk.",
                        "..kkkk.."], baja=2)
    miembro(c, [(15, 16), (8, 22), (4, 32)], [3, 2], t, "brazo_t")
    miembro(c, [(23, 16), (31, 20), (39, 26), (42, 32)], [3, 2, 2], t, "brazo_d")
    return c


def susurromante():
    """masa oscura que flota como tela suelta, con ojos"""
    c = lienzo(40, 40, "violeta")
    t = ((70, 62, 84), (50, 44, 62), (32, 28, 42))
    poli(c, [(14, 6), (26, 6), (31, 20), (28, 34), (24, 30), (20, 36), (16, 30), (11, 34), (9, 20)], t, "tela")
    for (x, y) in [(17, 14), (23, 14)]: c.pon(x, y, "o", "_ojo"); c.pon(x + 1, y, "o", "_ojo")
    for (x, y) in [(6, 10), (33, 14), (5, 26), (35, 28)]: c.pon(x, y, (150, 120, 200), "_susurro")
    return c


def triturahuesos():
    """dracónido de placas óseas, mandíbula enorme"""
    c = lienzo(52, 44, "verde")
    s = 43
    t = T["hueso_viejo"]
    hx, hy = cuadrupedo(c, 8, s, 26, 18, t, pata=4, cola="larga", cuello=4, cabeza=(11, 8), hocico=6, orejas=None, postura=1)
    for x in range(10, 34, 4): poli(c, [(x, s - 18), (x + 2, s - 22), (x + 4, s - 18)], T["hueso"], f"_placa{x}")
    for x in range(int(hx) + 2, int(hx) + 11, 2): c.pon(x, hy + 3, (236, 228, 206), "_diente")
    return c


def sanguinario():
    """humanoide insectoide de las cuevas: mandíbulas curvas y garras"""
    c = lienzo(40, 40, "rojo")
    t = ((96, 50, 54), (70, 34, 40), (46, 22, 28))
    hl, hc, cu = humano(c, 18, S, t, T["quitina_negra"], alto=22, ancho=9, separa=7)
    cabeza(c, cu, ["..kkkk...",
                   ".kQQQQk..",
                   "kQQoQoQk.",
                   "kQQQQQQk.",
                   ".kQkkQk..",
                   ".kO..Ok..",
                   "..k..k..."], baja=3)
    miembro(c, [hl, (hl[0] - 4, hl[1] + 5), (hl[0] - 2, hl[1] + 10)], [3, 2], t, "brazo_t")
    miembro(c, [hc, (hc[0] + 5, hc[1] + 2), (hc[0] + 9, hc[1] - 2)], [3, 2], t, "brazo_d")
    for (x, y) in [(hc[0] + 10, hc[1] - 3), (hc[0] + 11, hc[1] - 4), (hc[0] + 10, hc[1] - 1)]: c.pon(x, y, (222, 214, 190), "garra")
    return c


def fulgurhueso():
    """felino esquelético recorrido por rayos"""
    c = lienzo(48, 40, "cian")
    t = T["hueso"]
    hx, hy = cuadrupedo(c, 8, S, 22, 14, ((70, 66, 80), (50, 46, 60), (32, 30, 40)), pata=2, cola="larga", cabeza=(8, 6), hocico=2, postura=3)
    for x in range(12, 28, 3): c.linea((x, S - 13), (x + 1, S - 8), t[0], f"_costilla{x}")
    c.linea((10, S - 14), (28, S - 14), t[1], "_espina")
    for (a, b) in [((8, 20), (12, 24)), ((30, 18), (34, 22)), ((20, 16), (22, 20))]: c.linea(a, b, (143, 232, 255), "_rayo")
    return c


def podredumbre():
    """EL DRAGÓN DE LA PODREDUMBRE (jefe, 96 × 80): pequeño dragón cubierto de carne podrida, círculos amarillos falsos en la cara"""
    c = lienzo(96, 80, "verde")
    s = 79
    t = ((110, 116, 80), (80, 86, 58), (54, 58, 40))
    ala(c, (40, 30), (12, 6), 16, ((96, 84, 70), (72, 62, 52), (48, 42, 36)), "ala_t", plumas=4, hacia=-1)
    miembro(c, [(28, 54), (14, 62), (4, 56)], [10, 6], t, "cola")
    hx, hy = 0, 0
    elipse(c, 42, 52, 20, 14, t, "cuerpo")
    for (x, y, r) in [(34, 46, 4), (46, 44, 5), (52, 56, 4), (38, 58, 3)]: elipse(c, x, y, r, r * 0.8, T["carne"], f"_bulto{x}")
    miembro(c, [(56, 44), (66, 32)], [10], t, "cuello")
    elipse(c, 72, 28, 10, 8, t, "cabeza")
    poli(c, [(76, 26), (90, 28), (88, 34), (76, 34)], t, "cabeza")
    for (ox, oy) in [(70, 26), (78, 25)]:
        elipse(c, ox, oy, 2.5, 2.5, ((250, 220, 90), (220, 180, 50), (170, 130, 30)), f"falso{ox}")
    c.pon(83, 29, (150, 236, 110), "_ojo"); c.pon(84, 29, (150, 236, 110), "_ojo")
    for x in range(79, 89, 2): c.pon(x, 33, (220, 210, 180), "_diente")
    for (x, y) in [(90, 24), (92, 20), (88, 18), (93, 26)]: c.pon(x, y, (160, 200, 100), "_vapor")
    for x0 in (32, 50):
        miembro(c, [(x0, 60), (x0 + 2, 70), (x0 + 4, s)], [7, 6], t, f"pata{x0}")
    ala(c, (46, 30), (64, 4), 16, ((116, 102, 86), (88, 76, 64), (60, 52, 44)), "ala_d", plumas=4)
    return c


FIGURAS = {
    "carapek": carapek, "zumbral": zumbral, "melkora": melkora, "customex": customex, "segantula": segantula, "latespina": latespina,
    "venatomex": venatomex, "toxocien": toxocien, "quelarion": quelarion, "voravermis": voravermis, "gusano": gusano, "cria_madre": cria_madre, "madre": madre,
    "pinzaro": pinzaro, "tenazur": tenazur, "escualopo": escualopo, "medusa_e": medusa_e, "hipocampo": hipocampo, "kelpie": kelpie,
    "dentavela": dentavela, "algarraz": algarraz, "rostrodonte": rostrodonte, "tentabismo": tentabismo, "tentaculo": tentaculo, "kraken": kraken,
    "osteovoro": osteovoro, "urzul": urzul, "carronabueso": carronabueso, "osarion": osarion, "craniopinza": craniopinza, "longibrazo": longibrazo,
    "susurromante": susurromante, "triturahuesos": triturahuesos, "sanguinario": sanguinario, "fulgurhueso": fulgurhueso, "podredumbre": podredumbre,
}

# Los jefes, redibujados según el bestiario (jefes.py)
import jefes  # noqa: E402
FIGURAS.update({"madre": jefes.madre, "kraken": jefes.kraken, "podredumbre": jefes.podredumbre})
