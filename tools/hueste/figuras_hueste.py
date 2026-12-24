"""Figuras de las unidades que salen de los dados del jugador (La Hueste de los Dados). Una función por unidad, con su pose.
Lienzo de 40 × 40 (las grandes, 48 × 44); miran a la derecha y apoyan en la última fila."""
from comun import T, lienzo, elipse, poli, miembro, ojo, cuadrupedo, ala, insecto, humano, cabeza

S = 39  # fila del suelo en un lienzo de 40


# ---------------- JURAMENTO ----------------
def legionario():
    """legionario de Balutia: escudo rectangular rojo delante, gladio corto alzado, casco con cimera"""
    c = lienzo(40, 40, "ambar")
    hl, hc, cu = humano(c, 18, S, T["tela_roja"], T["cuero"], alto=21, ancho=9, separa=6)
    poli(c, [(14, 22), (22, 22), (22, 26), (14, 26)], T["acero"], "_cinto")
    cabeza(c, cu, ["...kkk....",
                      "..kRRRk...",
                      ".kkkkkkk..",
                      "kSSSSSssk.",
                      "kSkkkkksk.",
                      "kSkffofsk.",
                      "kSkfffksk.",
                      ".kSSSssk..",
                      "..kkkkk..."], baja=2, dx=1)
    # gladio alzado detrás del escudo
    c.linea((25, 15), (31, 5), (200, 206, 214), "arma"); c.linea((26, 15), (32, 5), (140, 146, 158), "arma")
    c.rejilla(23, 15, ["GGGG"], "arma")
    miembro(c, [hc, (hc[0] + 4, hc[1] + 3), (24, 16)], [3, 3], T["tela_roja"], "brazo_d")
    # el escudo: un rectángulo curvo con su umbo
    poli(c, [(20, 14), (31, 15), (31, 33), (20, 34)], T["tela_roja"], "escudo")
    for y in range(15, 34): c.pon(31, y, (60, 22, 24), "escudo")
    for (x, y) in [(25, 23), (26, 23), (25, 24), (26, 24)]: c.pon(x, y, (214, 176, 96), "escudo")
    c.pon(25, 23, (240, 220, 160), "escudo")
    c.linea((21, 16), (30, 16), (204, 162, 66), "escudo"); c.linea((21, 32), (30, 32), (204, 162, 66), "escudo")
    return c


def peregrino():
    """peregrino del alba: túnica clara con capucha, cara en sombra, báculo con el disco del sol"""
    c = lienzo(40, 40, "ambar")
    poli(c, [(15, 16), (24, 16), (27, 30), (29, 39), (11, 39), (13, 28)], T["tela_blanca"], "tunica")
    for y in range(24, 39): c.pon(20, y, (150, 142, 124), "tunica")
    c.linea((13, 38), (28, 38), (132, 124, 110), "tunica")
    c.rejilla(14, 5, ["...kkkk...",
                      "..kPPPPk..",
                      ".kPPPPppk.",
                      ".kPpffffpk",
                      "kPpfofoffk",
                      "kPpfffffk.",
                      ".kPpfffk..",
                      ".kPPpppk..",
                      "..kkkkk..."], "cabeza")
    c.linea((28, 6), (28, 39), (140, 100, 62), "baston"); c.linea((29, 6), (29, 39), (100, 70, 42), "baston")
    elipse(c, 28.5, 5, 3, 3, ((250, 214, 120), (226, 172, 80), (176, 120, 56)), "sol")
    for (x, y) in [(28, 0), (24, 5), (33, 5), (25, 2), (32, 2), (25, 8), (32, 8)]: c.pon(x, y, (250, 230, 160), "_rayos")
    miembro(c, [(21, 18), (25, 21), (27, 20)], [3, 3], T["tela_blanca"], "brazo_d")
    c.pon(27, 20, (176, 132, 98), "mano"); c.pon(28, 21, (176, 132, 98), "mano")
    return c


def vigia():
    """vigía de la grieta: goliat de piel gris con manto de piel, escudo de piedra torre, escuchando"""
    c = lienzo(44, 44, "cian")
    s = 43
    hl, hc, cu = humano(c, 18, s, T["tela_oscura"], T["cuero"], alto=27, ancho=13, separa=7)
    poli(c, [(10, 15), (27, 15), (25, 22), (12, 22)], T["pardo"], "manto")
    for x in range(11, 27, 2): c.pon(x, 22, (76, 58, 40), "manto")
    cabeza(c, cu, ["...kkkkkk...",
                      "..kSSSSSsk..",
                      ".kSSSSSssdk.",
                      ".kSkkSSkksk.",
                      ".kSofSSofsk.",
                      ".kSSSSSssdk.",
                      ".kSSkkkksdk.",
                      "..kSSssssk..",
                      "...kkkkkk..."], baja=3)
    miembro(c, [hl, (hl[0] - 4, hl[1] + 6), (hl[0] - 3, hl[1] + 12)], [4, 4], ((150, 154, 160), (112, 116, 122), (76, 80, 86)), "brazo_t")
    # escudo torre de piedra, alto como él
    poli(c, [(24, 9), (36, 10), (37, 41), (23, 42)], T["piedra"], "escudo")
    for (a, b) in [((25, 18), (35, 19)), ((24, 28), (36, 28)), ((29, 11), (28, 18)), ((31, 20), (32, 27)), ((27, 29), (28, 40))]: c.linea(a, b, (76, 74, 70), "escudo")
    for (x, y) in [(30, 23), (31, 23)]: c.pon(x, y, (143, 232, 255), "_runa")
    miembro(c, [hc, (hc[0] + 4, hc[1] + 5), (25, 22)], [4, 4], ((150, 154, 160), (112, 116, 122), (76, 80, 86)), "brazo_d")
    return c


# ---------------- CACERÍA ----------------
def lobo():
    c = lienzo(40, 40, "ambar")
    hx, hy = cuadrupedo(c, 8, S, 18, 14, T["lobo"], pata=3, cola="larga", cabeza=(8, 6), hocico=4, postura=1)
    for (x, y) in [(hx + 5, hy + 2), (hx + 6, hy + 2)]: c.pon(x, y, (232, 226, 210), "_diente")
    return c


def halcon():
    """halcón linire en picado: alas alzadas, garras por delante"""
    c = lienzo(40, 40, "ambar")
    ala(c, (17, 18), (6, 3), 6, T["halcon"], "ala_t", hacia=-1)
    elipse(c, 20, 21, 7, 4, T["halcon"], "cuerpo")
    poli(c, [(13, 20), (6, 18), (5, 23), (12, 23)], T["halcon"], "cola")
    elipse(c, 27, 17, 3.5, 3, T["halcon"], "cabeza")
    c.pon(28, 16, "o", "_ojo"); poli(c, [(30, 16), (33, 18), (30, 19)], ((230, 200, 110), (204, 162, 66), (140, 104, 36)), "pico")
    for y in range(20, 24): c.pon(21, y, (222, 214, 196), "_pecho")
    ala(c, (20, 18), (31, 2), 7, T["halcon"], "ala_d")
    miembro(c, [(21, 25), (24, 30), (27, 31)], [2, 1], ((220, 190, 110), (180, 150, 70), (120, 96, 40)), "garra")
    for (x, y) in [(28, 31), (28, 32), (27, 32)]: c.pon(x, y, (40, 34, 30), "garra")
    return c


def colmillo():
    """colmillo gris: jabalí de patas largas, hocico de lobo y colmillos que rozan el suelo"""
    c = lienzo(44, 40, "rojo")
    hx, hy = cuadrupedo(c, 7, S, 20, 22, ((134, 132, 130), (96, 94, 94), (62, 60, 62)), pata=3, cola="corta", cuello=2, cabeza=(10, 8), hocico=6, orejas="punta", postura=2)
    for x in range(9, 26, 2): c.pon(x, S - 22 + (x % 4 == 1), (60, 58, 60), "_cerdas")
    miembro(c, [(hx + 5, hy + 3), (hx + 8, hy + 7), (hx + 12, hy + 6)], [2, 2], ((236, 228, 206), (200, 190, 166), (150, 140, 120)), "colmillo")
    return c


def hiena():
    c = lienzo(40, 40, "ambar")
    hx, hy = cuadrupedo(c, 9, S, 16, 13, T["hiena"], pata=2, cola="corta", cabeza=(7, 6), hocico=3, orejas="redonda", postura=1)
    for (x, y) in [(12, 29), (15, 31), (18, 28), (21, 30), (14, 27), (20, 32)]: c.pon(x, y, (92, 74, 48), "_manchas")
    for x in range(10, 22): c.pon(x, S - 14 + (x % 2), (92, 74, 48), "_crin")
    return c


def guiverno():
    """guiverno en vuelo, alas de membrana, cola con púa"""
    c = lienzo(48, 40, "ambar")
    t = ((150, 92, 66), (112, 64, 48), (74, 42, 34))
    ala(c, (22, 17), (8, 2), 9, ((132, 92, 80), (100, 66, 58), (68, 44, 40)), "ala_t", plumas=3, hacia=-1)
    miembro(c, [(17, 22), (9, 25), (3, 22)], [4, 2], t, "cola")
    poli(c, [(1, 20), (4, 22), (1, 24)], t, "cola")
    elipse(c, 22, 22, 8, 5, t, "cuerpo")
    miembro(c, [(28, 19), (33, 14)], [4], t, "cuello")
    elipse(c, 35, 13, 4, 3, t, "cabeza")
    poli(c, [(37, 12), (43, 13), (42, 15), (37, 15)], t, "cabeza")
    c.pon(36, 12, "o", "_ojo"); c.pon(35, 9, (230, 220, 190), "_cuerno"); c.pon(34, 10, (230, 220, 190), "_cuerno")
    ala(c, (24, 17), (38, 1), 10, ((176, 116, 90), (132, 84, 66), (90, 56, 46)), "ala_d", plumas=3)
    miembro(c, [(23, 26), (26, 31), (29, 31)], [3, 2], t, "pata")
    return c


# ---------------- CARNE ----------------
def kobold():
    """kobold: pequeño humanoide dracónico con lanza y hocico"""
    c = lienzo(40, 40, "ambar")
    hl, hc, cu = humano(c, 19, S, T["kobold"], T["kobold"], alto=14, ancho=7, separa=5)
    miembro(c, [(15, 31), (10, 33), (8, 37)], [3, 2], T["kobold"], "cola")
    cabeza(c, cu, ["..kk......",
                       ".kKKk.....",
                       "kKKKKkkk..",
                       "kKKoKKKKk.",
                       "kKKKKkkkk.",
                       ".kKKKk....",
                       "..kkk....."], baja=2, dx=2)
    poli(c, [(16, 25), (22, 25), (22, 28), (16, 28)], T["cuero"], "_peto")
    c.linea((13, 32), (31, 17), (140, 100, 62), "arma"); c.rejilla(30, 15, [".H", "HS"], "arma")
    miembro(c, [hc, (25, 25), (27, 22)], [2, 2], T["kobold"], "brazo_d")
    return c


def cubo():
    """cubo gelatinoso: translúcido, con huesos y una moneda flotando dentro"""
    c = lienzo(40, 40, "verde")
    poli(c, [(8, 14), (30, 12), (33, 37), (7, 38)], T["gelatina"], "cubo")
    for (a, b) in [((10, 15), (29, 13))]: c.linea(a, b, (196, 230, 196), "cubo")
    c.linea((13, 26), (20, 29), (222, 214, 190), "_hueso"); c.pon(12, 25, (222, 214, 190), "_hueso"); c.pon(21, 30, (222, 214, 190), "_hueso")
    elipse(c, 24, 21, 2.5, 2.5, ((222, 214, 190), (176, 166, 140), (124, 116, 96)), "_craneo")
    c.pon(23, 21, (66, 110, 78), "_craneo"); c.pon(25, 21, (66, 110, 78), "_craneo")
    c.pon(15, 33, (214, 176, 96), "_moneda"); c.pon(16, 33, (214, 176, 96), "_moneda")
    for (x, y) in [(18, 18), (27, 30), (11, 31)]: c.pon(x, y, (196, 230, 196), "_burbuja")
    ojo(c, 26, 18, n=1, color=(214, 250, 160))
    return c


def guillotina():
    """guillotina: gata enorme y gorda, agazapada para saltar"""
    c = lienzo(46, 40, "ambar")
    t = ((180, 150, 120), (140, 112, 86), (98, 76, 58))
    hx, hy = cuadrupedo(c, 6, S, 26, 18, t, pata=3, cola="larga", cabeza=(10, 9), hocico=1, orejas="punta", postura=0)
    elipse(c, 19, S - 7, 13, 6, t, "cuerpo")
    for x in range(10, 28, 4): c.linea((x, S - 17), (x + 1, S - 13), (98, 76, 58), "_rayas")
    for (x, y) in [(hx + 5, hy + 1), (hx + 7, hy + 1), (hx + 5, hy + 3), (hx + 7, hy + 3)]: c.pon(x, y, (230, 222, 200), "_bigote")
    return c


def dragarto():
    """dragarto: bestia dracónica de choque, cabeza baja como un ariete"""
    c = lienzo(48, 40, "rojo")
    t = T["ocre_reptil"]
    hx, hy = cuadrupedo(c, 8, S, 24, 16, t, pata=4, cola="larga", cuello=2, cabeza=(10, 7), hocico=5, orejas=None, postura=2)
    for x in range(10, 32, 3): poli(c, [(x, S - 16), (x + 1, S - 19), (x + 2, S - 16)], ((220, 196, 140), (176, 150, 100), (120, 100, 66)), "_pinchos")
    for (x, y) in [(hx + 6, hy + 2), (hx + 8, hy + 2)]: c.pon(x, y, (232, 226, 210), "_diente")
    return c


def hidra():
    """hidra: tres cuellos de serpiente sobre un cuerpo bajo"""
    c = lienzo(48, 44, "ambar")
    s = 43
    t = T["hidra"]
    miembro(c, [(14, 34), (6, 38), (2, 35)], [5, 3], t, "cola")
    for i, (bx, tx, ty) in enumerate([(20, 16, 10), (24, 30, 6), (27, 40, 14)]):
        p = f"cuello{i}"
        miembro(c, [(bx, 30), ((bx + tx) / 2 - 2, (30 + ty) / 2), (tx, ty)], [4, 3], t, p)
        elipse(c, tx + 1, ty - 1, 3.5, 2.5, t, p)
        poli(c, [(tx + 3, ty - 2), (tx + 7, ty - 1), (tx + 6, ty + 1), (tx + 3, ty + 1)], t, p)
        c.pon(tx + 1, ty - 2, "o", "_ojo" + str(i))
    elipse(c, 22, 34, 11, 7, t, "cuerpo")
    for (x, y) in [(15, 31), (19, 29), (24, 30), (28, 32), (20, 35)]: c.pon(x, y, (110, 150, 126), "_escama")
    for x0 in (13, 28):
        miembro(c, [(x0, 37), (x0 + 1, s)], [4], t, f"pata{x0}")
    return c


def ent():
    """ent mayor: tronco que camina, ramas con hojas, ojos de savia"""
    c = lienzo(44, 44, "verde")
    s = 43
    miembro(c, [(17, 32), (14, 38), (12, s)], [6, 5], T["ent"], "pierna_t")
    poli(c, [(14, 10), (28, 10), (30, 34), (12, 34)], T["ent"], "tronco")
    for x in (17, 21, 25): c.linea((x, 12), (x - 1, 33), (56, 44, 30), "tronco")
    miembro(c, [(26, 32), (29, 38), (31, s)], [6, 5], T["ent"], "pierna_d")
    miembro(c, [(14, 16), (7, 22), (4, 30)], [4, 3], T["ent"], "brazo_t")
    for (x, y, r) in [(15, 6, 6), (26, 5, 6), (21, 2, 5), (33, 9, 4), (8, 9, 4)]: elipse(c, x, y, r, r * 0.7, T["hoja"], "copa")
    c.pon(18, 17, "o", "_ojo"); c.pon(19, 17, "o", "_ojo"); c.pon(24, 17, "o", "_ojo"); c.pon(25, 17, "o", "_ojo")
    c.linea((19, 22), (24, 22), (40, 30, 20), "_boca")
    miembro(c, [(28, 15), (35, 19), (38, 26)], [4, 3], T["ent"], "brazo_d")
    for (x, y) in [(39, 27), (37, 28), (39, 25)]: c.pon(x, y, (78, 104, 54), "_hojita")
    return c


# ---------------- SOMBRA ----------------
def comadreja():
    """comadreja: cazarrecompensas menuda, embozada, agachada con dos dagas"""
    c = lienzo(40, 40, "ambar")
    miembro(c, [(17, 30), (12, 34), (10, S)], [3, 3], T["tela_oscura"], "pierna_t")
    poli(c, [(14, 20), (23, 19), (25, 29), (15, 31)], T["sombra"], "torso")
    miembro(c, [(21, 30), (26, 33), (27, S)], [3, 3], T["tela_oscura"], "pierna_d")
    c.rejilla(16, 11, ["..kkkk..",
                       ".kHHHhk.",
                       "kHHhhhhk",
                       "kHffofok",
                       "kRRRRRrk",
                       ".kRRrrk.",
                       "..kkkk.."], "cabeza")
    c.pon(16, 12, (150, 146, 140), "cabeza"); c.pon(23, 12, (150, 146, 140), "cabeza")   # orejas de comadreja
    miembro(c, [(16, 21), (11, 25), (9, 23)], [2, 2], T["sombra"], "brazo_t")
    c.linea((8, 22), (5, 18), (200, 206, 214), "daga_t")
    miembro(c, [(22, 21), (27, 24), (30, 23)], [2, 2], T["sombra"], "brazo_d")
    c.linea((31, 23), (35, 20), (200, 206, 214), "daga_d"); c.pon(36, 19, (240, 244, 248), "daga_d")
    return c


def mimico():
    """mímico: un cofre con dientes y una lengua"""
    c = lienzo(40, 40, "amarillo" if False else "ambar")
    poli(c, [(8, 26), (32, 26), (32, 39), (8, 39)], T["madera"], "caja")
    poli(c, [(8, 13), (32, 18), (32, 22), (8, 22)], T["madera"], "tapa")
    c.linea((8, 13), (32, 18), (100, 70, 42), "tapa")
    for (a, b) in [((8, 30), (32, 30)), ((8, 36), (32, 36))]: c.linea(a, b, (84, 88, 96), "caja")
    for (a, b) in [((8, 16), (32, 20))]: c.linea(a, b, (84, 88, 96), "tapa")
    poli(c, [(9, 22), (31, 22), (31, 26), (9, 26)], ((60, 20, 26), (40, 12, 18), (26, 8, 12)), "boca")
    for x in range(10, 31, 3):
        c.pon(x, 23, (232, 226, 210), "dientes"); c.pon(x + 1, 23, (232, 226, 210), "dientes")
        c.pon(x + 1, 25, (232, 226, 210), "dientes")
    miembro(c, [(24, 25), (30, 28), (35, 26)], [2, 2], ((200, 100, 110), (160, 70, 84), (110, 46, 58)), "lengua")
    c.pon(20, 33, (214, 176, 96), "_cerradura"); c.pon(20, 34, (170, 132, 64), "_cerradura")
    c.pon(13, 20, "o", "_ojo"); c.pon(26, 21, "o", "_ojo")
    return c


def cofrade():
    """cofrade del carbón: encapuchado tiznado, lanza frascos de veneno"""
    c = lienzo(40, 40, "verde")
    hl, hc, cu = humano(c, 18, S, T["harapo"], T["tela_oscura"], alto=20, ancho=9, separa=6)
    cabeza(c, cu, ["...kkkk...",
                      "..kZZZZk..",
                      ".kZZZZZZk.",
                      ".kZffffZk.",
                      "kZZfofofk.",
                      "kZZcccccck",
                      ".kZcccck..",
                      "..kkkkk..."], baja=2)
    miembro(c, [hl, (hl[0] - 3, hl[1] + 6)], [3], T["harapo"], "brazo_t")
    poli(c, [(11, 23), (15, 23), (15, 28), (11, 28)], T["cuero"], "_bolsa")
    miembro(c, [hc, (hc[0] + 4, hc[1] - 3), (hc[0] + 7, hc[1] - 6)], [3, 2], T["harapo"], "brazo_d")
    elipse(c, 28, 9, 2.5, 3, ((170, 210, 110), (120, 164, 70), (80, 116, 48)), "frasco")
    c.pon(28, 5, (100, 70, 42), "frasco"); c.pon(27, 7, (220, 240, 180), "frasco")
    for (x, y) in [(31, 6), (32, 4), (30, 3)]: c.pon(x, y, (150, 236, 110), "_humo")
    return c


def basilisco():
    """basilisco: serpiente colosal enroscada con la cabeza alzada; la mirada brilla"""
    c = lienzo(48, 40, "verde")
    t = T["basilisco"]
    elipse(c, 18, S - 5, 15, 5, t, "espiral")
    elipse(c, 20, S - 10, 11, 4, t, "espiral2")
    miembro(c, [(26, S - 12), (31, 18), (34, 11)], [6, 5], t, "cuello")
    elipse(c, 36, 9, 5, 4, t, "cabeza")
    poli(c, [(38, 7), (45, 9), (44, 12), (38, 12)], t, "cabeza")
    for (x, y) in [(33, 4), (35, 3), (37, 4)]: c.pon(x, y, (176, 150, 100), "_cresta")
    c.pon(38, 8, (150, 236, 110), "_ojo"); c.pon(39, 8, (230, 255, 200), "_ojo")
    for (x, y) in [(10, 33), (16, 31), (24, 32), (14, 36), (28, 35)]: c.pon(x, y, (126, 144, 110), "_escama")
    miembro(c, [(4, S - 5), (1, S - 2)], [3], t, "cola")
    return c


def medusa_s():
    """medusa: la mujer de cabellera de serpientes, de espaldas a la luz, mirada verde"""
    c = lienzo(40, 40, "verde")
    poli(c, [(14, 18), (23, 18), (26, 30), (28, 39), (10, 39), (12, 30)], T["tela_verde"], "tunica")
    c.linea((12, 38), (27, 38), (42, 54, 40), "tunica")
    c.rejilla(14, 7, ["..kkkkk...",
                      ".kPpppPk..",
                      "kpPppPPpk.",
                      "kpfofoPpk.",
                      "kppfffppk.",
                      ".kpppppk..",
                      "..kkkkk..."], "cabeza")
    for i, (a, b) in enumerate([((15, 8), (10, 3)), ((17, 7), (15, 1)), ((20, 7), (21, 1)), ((22, 8), (26, 3)), ((15, 11), (9, 12)), ((23, 11), (28, 11))]):
        miembro(c, [a, b], [2], T["verde_reptil"], f"serp{i}")
        c.pon(b[0], b[1], (52, 70, 42), f"serp{i}")
    miembro(c, [(22, 20), (27, 22), (31, 19)], [3, 2], T["piel"], "brazo_d")
    for (x, y) in [(32, 18), (33, 17), (34, 18)]: c.pon(x, y, (150, 236, 110), "_magia")
    return c


def eclivelo():
    """eclivelo: velo del Consejo del Eclipse, capa larga, máscara blanca y hoja curva"""
    c = lienzo(40, 40, "violeta")
    poli(c, [(13, 16), (24, 16), (29, 39), (8, 39)], T["tela_oscura"], "capa")
    for y in range(22, 39, 3): c.pon(9 + (y % 2), y, (30, 26, 36), "capa")
    c.rejilla(14, 5, ["...kkkk...",
                      "..kZZZZk..",
                      ".kZPPPPZk.",
                      ".kZPoPoPk.",
                      ".kZPPPPZk.",
                      "..kZPPZk..",
                      "...kkkk..."], "cabeza")
    poli(c, [(17, 13), (22, 13), (24, 26), (16, 26)], (( 40, 36, 50), (30, 26, 38), (20, 18, 26)), "pecho")
    c.pon(19, 17, (196, 150, 255), "_broche")
    miembro(c, [(22, 18), (27, 20), (30, 18)], [3, 2], T["tela_oscura"], "brazo_d")
    for (x, y) in [(31, 17), (32, 15), (33, 13), (33, 11), (32, 9)]: c.pon(x, y, (210, 214, 222), "hoja")
    for (x, y) in [(32, 17), (33, 15), (34, 13)]: c.pon(x, y, (140, 146, 158), "hoja")
    return c


def senora():
    """señora de la madriguera: jefa de las comadrejas, capa de piel, ballesta de mano"""
    c = lienzo(40, 40, "ambar")
    hl, hc, cu = humano(c, 18, S, T["cuero"], T["tela_oscura"], alto=21, ancho=9, separa=6)
    poli(c, [(cu[0] - 7, cu[1] + 1), (cu[0] + 7, cu[1] + 1), (cu[0] + 6, cu[1] + 6), (cu[0] - 6, cu[1] + 6)], T["lobo"], "capa")
    for x in range(int(cu[0]) - 6, int(cu[0]) + 7, 2): c.pon(x, cu[1] + 6, (70, 68, 66), "capa")
    cabeza(c, cu, [".kkkkkk..",
                      "kAAAAaaak",
                      "kkkkkkkkk",
                      ".kpPPPpk.",
                      ".kpofoPk.",
                      ".kpPPPpk.",
                      "..kpppk..",
                      "...kkk..."], baja=2)
    miembro(c, [hc, (hc[0] + 5, hc[1] + 2), (27, 17)], [3, 3], T["cuero"], "brazo_d")
    poli(c, [(27, 15), (34, 15), (34, 17), (27, 17)], T["madera"], "ballesta")
    c.linea((31, 12), (31, 20), (84, 88, 96), "ballesta"); c.pon(35, 16, (200, 206, 214), "ballesta")
    return c


# ---------------- ETERNIDAD ----------------
def gargola():
    """gárgola: estatua alada agazapada, con cadenas"""
    c = lienzo(40, 40, "cian")
    t = T["piedra"]
    ala(c, (17, 18), (5, 4), 8, t, "ala_t", plumas=3, hacia=-1)
    miembro(c, [(14, 30), (11, 35), (10, S)], [4, 3], t, "pierna_t")
    elipse(c, 19, 26, 7, 8, t, "cuerpo")
    miembro(c, [(22, 31), (25, 35), (26, S)], [4, 3], t, "pierna_d")
    c.rejilla(19, 10, [".k...k..",
                       "kSk.kSk.",
                       "kSSSSSk.",
                       "kSoSoSSk",
                       "kSSSSSSk",
                       ".kSkkSk.",
                       "..kkkk.."], "cabeza")
    ala(c, (21, 18), (33, 5), 8, t, "ala_d", plumas=3)
    miembro(c, [(23, 24), (28, 27), (30, 31)], [3, 2], t, "brazo_d")
    for i in range(5): c.pon(30 + (i % 2), 32 + i, (84, 88, 96), "_cadena")
    for (a, b) in [((15, 22), (18, 28)), ((21, 23), (20, 31))]: c.linea(a, b, (76, 74, 70), "cuerpo")
    return c


def fragmento():
    c = lienzo(40, 40, "cian")
    t = T["piedra"]
    poli(c, [(11, 24), (19, 18), (28, 22), (30, 39), (9, 39)], t, "bloque")
    for (a, b) in [((14, 24), (19, 32)), ((22, 22), (25, 34)), ((10, 33), (29, 31))]: c.linea(a, b, (76, 74, 70), "bloque")
    c.pon(19, 26, "o", "_ojo"); c.pon(23, 26, "o", "_ojo")
    for (x, y) in [(7, 38), (32, 37), (33, 38)]: c.pon(x, y, (112, 108, 102), "_esquirla")
    return c


def cuervo():
    c = lienzo(40, 40, "rojo")
    t = T["negro_pluma"]
    ala(c, (18, 21), (8, 10), 6, t, "ala_t", hacia=-1)
    elipse(c, 21, 24, 6, 4, t, "cuerpo")
    poli(c, [(15, 24), (8, 25), (9, 28), (15, 27)], t, "cola")
    elipse(c, 27, 20, 3, 3, t, "cabeza")
    poli(c, [(29, 20), (34, 21), (29, 22)], ((150, 146, 140), (108, 104, 100), (70, 68, 66)), "pico")
    c.pon(28, 19, "o", "_ojo")
    ala(c, (21, 21), (29, 9), 6, t, "ala_d")
    miembro(c, [(22, 28), (23, 33)], [1], ((120, 110, 100),) * 3, "pata")
    return c


def gelifante():
    """gelifante: herbívoro grande de coraza facial y trompa helada"""
    c = lienzo(52, 44, "cian")
    s = 43
    t = ((150, 132, 118), (112, 96, 86), (76, 64, 58))
    hx, hy = cuadrupedo(c, 6, s, 28, 22, t, pata=5, cola="corta", cuello=2, cabeza=(12, 12), hocico=0, orejas=None, postura=0)
    poli(c, [(hx - 3, hy - 6), (hx + 6, hy - 5), (hx + 7, hy + 3), (hx - 2, hy + 2)], T["hielo"], "coraza")
    miembro(c, [(hx + 5, hy + 3), (hx + 8, hy + 10), (hx + 11, hy + 12)], [4, 3], t, "trompa")
    miembro(c, [(hx + 3, hy + 4), (hx + 9, hy + 6), (hx + 12, hy + 3)], [2, 2], ((236, 232, 218), (200, 194, 176), (150, 144, 128)), "colmillo")
    for x in range(10, 32, 2): c.pon(x, s - 22 + (x % 3 == 0), (200, 214, 222), "_escarcha")
    return c


def protodraco():
    """protodraco: dragón joven de vuelo inestable, aliento a punto"""
    c = lienzo(44, 40, "ambar")
    t = ((156, 76, 60), (118, 54, 46), (80, 36, 34))
    ala(c, (20, 17), (7, 3), 8, ((140, 84, 70), (104, 60, 52), (70, 40, 36)), "ala_t", plumas=3, hacia=-1)
    miembro(c, [(15, 24), (7, 28), (2, 25)], [4, 2], t, "cola")
    elipse(c, 20, 23, 7, 5, t, "cuerpo")
    miembro(c, [(25, 20), (29, 15)], [4], t, "cuello")
    elipse(c, 31, 14, 4, 3, t, "cabeza")
    poli(c, [(33, 13), (38, 14), (37, 16), (33, 16)], t, "cabeza")
    c.pon(32, 13, "o", "_ojo"); c.pon(30, 10, (230, 220, 190), "_cuerno")
    for (x, y) in [(39, 15), (41, 14), (40, 17), (42, 16)]: c.pon(x, y, (250, 190, 90), "_chispa")
    ala(c, (22, 17), (34, 2), 9, ((176, 100, 80), (132, 72, 62), (90, 48, 44)), "ala_d", plumas=3)
    miembro(c, [(21, 27), (24, 32)], [3], t, "pata")
    return c


def fenix():
    c = lienzo(44, 40, "blanco")
    t = T["brasa"]
    ala(c, (19, 19), (4, 2), 9, T["fuego_claro"], "ala_t", hacia=-1)
    poli(c, [(14, 23), (4, 28), (6, 33), (3, 37), (12, 30), (16, 27)], T["brasa"], "cola")
    elipse(c, 21, 23, 7, 4, t, "cuerpo")
    elipse(c, 28, 18, 3.5, 3, t, "cabeza")
    poli(c, [(30, 17), (35, 19), (30, 20)], ((250, 230, 160), (230, 190, 100), (176, 130, 60)), "pico")
    for (x, y) in [(26, 14), (27, 13), (28, 14)]: c.pon(x, y, (250, 230, 160), "_cresta")
    c.pon(29, 17, "o", "_ojo")
    ala(c, (22, 19), (36, 3), 9, T["fuego_claro"], "ala_d")
    for (x, y) in [(10, 13), (36, 10), (24, 32), (7, 22), (39, 6)]: c.pon(x, y, (250, 220, 140), "_chispa")
    return c


# ---------------- ARCANO ----------------
def aeromanta():
    c = lienzo(44, 40, "cian")
    t = T["manta"]
    poli(c, [(6, 22), (20, 14), (34, 18), (40, 24), (24, 26), (12, 28)], t, "cuerpo")
    for (a, b) in [((12, 22), (32, 20)), ((18, 18), (26, 25))]: c.linea(a, b, (54, 64, 88), "cuerpo")
    miembro(c, [(8, 24), (2, 30), (1, 36)], [1, 1], t, "cola")
    c.pon(33, 20, "o", "_ojo"); c.pon(36, 22, (200, 214, 222), "_boca")
    for (x, y) in [(10, 31), (16, 33), (22, 31), (28, 34)]: c.pon(x, y, (180, 210, 230), "_viento")
    return c


def fulguepardo():
    c = lienzo(44, 40, "cian")
    hx, hy = cuadrupedo(c, 8, S, 22, 13, T["fulgu"], pata=2, cola="larga", cabeza=(7, 6), hocico=2, postura=3)
    for (x, y) in [(12, 30), (17, 28), (22, 31), (27, 29), (15, 33)]: c.pon(x, y, (190, 210, 250), "_marca")
    for (x, y) in [(4, 25), (5, 23), (3, 29), (40, 22)]: c.pon(x, y, (143, 232, 255), "_chispa")
    return c


def automata():
    """autómata de Nernib: caja de latón con remaches y un ojo"""
    c = lienzo(40, 40, "cian")
    miembro(c, [(16, 30), (15, S)], [3], T["hierro"], "pierna_t")
    poli(c, [(12, 17), (26, 17), (26, 31), (12, 31)], T["laton"], "caja")
    for (x, y) in [(13, 18), (25, 18), (13, 30), (25, 30)]: c.pon(x, y, (240, 220, 160), "caja")
    c.linea((12, 24), (26, 24), (100, 76, 40), "caja")
    miembro(c, [(22, 30), (23, S)], [3], T["hierro"], "pierna_d")
    poli(c, [(14, 10), (24, 10), (24, 17), (14, 17)], T["laton"], "cabeza")
    elipse(c, 20, 13.5, 2, 2, ((60, 64, 72), (40, 44, 50), (26, 28, 34)), "_visor")
    c.pon(20, 13, "o", "_ojo")
    c.linea((19, 10), (19, 6), (84, 88, 96), "_antena"); c.pon(19, 5, (250, 120, 80), "_antena")
    miembro(c, [(25, 20), (30, 23), (31, 27)], [2, 2], T["hierro"], "brazo_d")
    c.rejilla(30, 27, ["sS", "S."], "brazo_d")
    return c


def pegaso():
    c = lienzo(48, 44, "cian")
    s = 43
    ala(c, (20, 22), (8, 4), 8, T["pluma_clara"], "ala_t", hacia=-1)
    hx, hy = cuadrupedo(c, 8, s, 22, 16, T["blanco"], pata=3, cola="penacho", cuello=6, cabeza=(9, 6), hocico=3, postura=3)
    for (x, y) in [(hx - 2, hy - 3), (hx - 3, hy - 1), (hx - 4, hy + 1), (hx - 5, hy + 3)]: c.pon(x, y, (180, 190, 210), "_crin")
    ala(c, (22, 22), (36, 3), 9, T["pluma_clara"], "ala_d")
    return c


def kirin():
    c = lienzo(48, 44, "blanco")
    s = 43
    hx, hy = cuadrupedo(c, 8, s, 22, 16, T["kirin"], pata=2, cola="penacho", cuello=6, cabeza=(8, 6), hocico=3, postura=1)
    for (x, y) in [(hx - 1, hy - 5), (hx, hy - 7), (hx + 1, hy - 9), (hx + 2, hy - 10)]: c.pon(x, y, (236, 220, 170), "_cuerno")
    for x in range(10, 30, 3): c.pon(x, s - 13, (210, 230, 200), "_escama")
    for (x, y) in [(6, 41), (12, 42), (30, 42), (34, 41)]: c.pon(x, y, (200, 240, 210), "_luz")
    return c


def unicornio():
    c = lienzo(48, 44, "cian")
    s = 43
    hx, hy = cuadrupedo(c, 8, s, 22, 16, T["blanco"], pata=3, cola="penacho", cuello=6, cabeza=(9, 6), hocico=3, postura=0)
    c.linea((hx + 2, hy - 3), (hx + 6, hy - 11), (236, 220, 170), "_cuerno"); c.linea((hx + 3, hy - 3), (hx + 7, hy - 11), (204, 180, 120), "_cuerno")
    for (x, y) in [(hx - 2, hy - 3), (hx - 3, hy - 1), (hx - 4, hy + 1), (hx - 5, hy + 3)]: c.pon(x, y, (190, 170, 220), "_crin")
    return c


def engranaje():
    """primer engranaje: artificiera de Nernib con lentes y una llave enorme; ruedas dentadas a la espalda"""
    c = lienzo(40, 40, "cian")
    elipse(c, 12, 15, 5, 5, T["laton"], "rueda")
    for k in range(8):
        import math
        a = k * math.pi / 4
        c.pon(12 + 6 * math.cos(a), 15 + 6 * math.sin(a), (150, 118, 62), "rueda")
    c.pon(12, 15, (60, 44, 24), "rueda")
    hl, hc, cu = humano(c, 19, S, T["tela_oscura"], T["cuero"], alto=20, ancho=9, separa=6)
    poli(c, [(15, 19), (23, 19), (23, 29), (15, 29)], T["cuero"], "_delantal")
    cabeza(c, cu, ["..kkkkk...",
                      ".kWWWWWk..",
                      "kWkkkkkWk.",
                      "kppHoHopk.",
                      "kpkkpkkpk.",
                      ".kpppppk..",
                      "..kkkkk..."], baja=2)
    miembro(c, [hc, (hc[0] + 4, hc[1] + 3), (27, 19)], [3, 3], T["tela_oscura"], "brazo_d")
    c.linea((27, 20), (33, 8), (138, 146, 158), "llave"); c.rejilla(31, 5, ["SkS", "S.S", ".S."], "llave")
    return c


def dmagma():
    """dragón de magma: cuadrúpedo pesado, grietas de lava en el cuerpo"""
    c = lienzo(52, 44, "ambar")
    s = 43
    t = T["magma"]
    hx, hy = cuadrupedo(c, 8, s, 26, 18, t, pata=4, cola="larga", cuello=5, cabeza=(10, 8), hocico=5, orejas=None, postura=1)
    for (a, b) in [((12, s - 14), (16, s - 8)), ((20, s - 16), (22, s - 9)), ((27, s - 13), (31, s - 10)), ((hx - 3, hy), (hx + 2, hy + 3))]:
        c.linea(a, b, (236, 130, 56), "_lava")
    for (x, y) in [(hx - 2, hy - 5), (hx, hy - 6), (hx + 2, hy - 5)]: c.pon(x, y, (180, 170, 150), "_cuerno")
    for (x, y) in [(hx + 9, hy + 1), (hx + 10, hy + 3), (hx + 11, hy)]: c.pon(x, y, (250, 170, 80), "_humo")
    return c


def ddorado():
    c = lienzo(48, 40, "ambar")
    t = T["oro"]
    ala(c, (22, 17), (8, 2), 9, ((190, 150, 80), (150, 112, 56), (104, 76, 38)), "ala_t", plumas=3, hacia=-1)
    miembro(c, [(17, 23), (9, 27), (3, 24)], [4, 2], t, "cola")
    elipse(c, 22, 22, 8, 5, t, "cuerpo")
    miembro(c, [(28, 19), (32, 14)], [4], t, "cuello")
    elipse(c, 34, 13, 4, 3, t, "cabeza")
    poli(c, [(36, 12), (41, 13), (40, 15), (36, 15)], t, "cabeza")
    c.pon(35, 12, "o", "_ojo"); c.pon(33, 9, (240, 230, 200), "_cuerno"); c.pon(34, 8, (240, 230, 200), "_cuerno")
    ala(c, (24, 17), (38, 1), 10, ((226, 190, 110), (184, 144, 72), (130, 98, 46)), "ala_d", plumas=3)
    for (x, y) in [(20, 30), (24, 31), (17, 32)]: c.pon(x, y, (250, 220, 120), "_moneda")
    return c


FIGURAS = {
    "legionario": legionario, "peregrino": peregrino, "vigia": vigia,
    "lobo": lobo, "halcon": halcon, "colmillo": colmillo, "hiena": hiena, "guiverno": guiverno,
    "kobold": kobold, "cubo": cubo, "guillotina": guillotina, "dragarto": dragarto, "hidra": hidra, "ent": ent,
    "comadreja": comadreja, "mimico": mimico, "cofrade": cofrade, "basilisco": basilisco, "medusa_s": medusa_s, "eclivelo": eclivelo, "senora": senora,
    "gargola": gargola, "fragmento": fragmento, "cuervo": cuervo, "gelifante": gelifante, "protodraco": protodraco, "fenix": fenix,
    "aeromanta": aeromanta, "fulguepardo": fulguepardo, "automata": automata, "pegaso": pegaso, "kirin": kirin, "unicornio": unicornio,
    "engranaje": engranaje, "dmagma": dmagma, "ddorado": ddorado,
}
